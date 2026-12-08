import type { Env } from "../../env";
import { jsonResponse, requireAdmin } from "../../utils/auth";

const MAX_VIDEO_BYTES = 95 * 1024 * 1024; // 95 MiB (~100 MB)
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_BRAND_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_VIDEO_MIMES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
};

// Nota de seguridad: image/svg+xml queda explícitamente excluido para prevenir XSS
const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

type UploadKind =
  | "video"
  | "poster"
  | "about"
  | "service"
  | "brand"
  | "portfolio-image"
  | "portfolio-video";

interface UploadKindConfig {
  prefix: "hero" | "about" | "services" | "brands" | "portfolio";
  mediaCategory: "video" | "image";
  maxBytes: number;
  maxLabel: string;
}

const UPLOAD_KIND_CONFIG: Record<UploadKind, UploadKindConfig> = {
  video: {
    prefix: "hero",
    mediaCategory: "video",
    maxBytes: MAX_VIDEO_BYTES,
    maxLabel: "100 MB (95 MiB)",
  },
  poster: {
    prefix: "hero",
    mediaCategory: "image",
    maxBytes: MAX_IMAGE_BYTES,
    maxLabel: "10 MB",
  },
  about: {
    prefix: "about",
    mediaCategory: "image",
    maxBytes: MAX_IMAGE_BYTES,
    maxLabel: "10 MB",
  },
  service: {
    prefix: "services",
    mediaCategory: "image",
    maxBytes: MAX_IMAGE_BYTES,
    maxLabel: "10 MB",
  },
  brand: {
    prefix: "brands",
    mediaCategory: "image",
    maxBytes: MAX_BRAND_BYTES,
    maxLabel: "5 MB",
  },
  "portfolio-image": {
    prefix: "portfolio",
    mediaCategory: "image",
    maxBytes: MAX_IMAGE_BYTES,
    maxLabel: "10 MB",
  },
  "portfolio-video": {
    prefix: "portfolio",
    mediaCategory: "video",
    maxBytes: MAX_VIDEO_BYTES,
    maxLabel: "100 MB (95 MiB)",
  },
};

function isUploadKind(value: string): value is UploadKind {
  return Object.prototype.hasOwnProperty.call(UPLOAD_KIND_CONFIG, value);
}

function decodeFileNameHeader(rawHeader: string | null): string {
  if (!rawHeader) {
    return "";
  }
  try {
    return decodeURIComponent(rawHeader);
  } catch {
    return rawHeader;
  }
}

function sanitizeFileName(rawName: string, fallbackExt: string): string {
  const baseName = rawName.split(/[\\/]/).pop() ?? "";
  const withoutExt = baseName.replace(/\.[^.]+$/, "");
  const cleaned = withoutExt
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-_]+|[-_]+$/g, "")
    .slice(0, 60);

  return `${cleaned || "media"}.${fallbackExt}`;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const session = await requireAdmin(request, env);
    if (!session) {
      return jsonResponse({ ok: false, message: "No autorizado" }, 401);
    }

    if (!env.MEDIA_BUCKET || !env.R2_PUBLIC_URL) {
      console.error("MEDIA_BUCKET or R2_PUBLIC_URL is not configured.");
      return jsonResponse(
        {
          ok: false,
          message: "El almacenamiento de medios R2 no está configurado en este entorno.",
        },
        500,
      );
    }

    // 1. Validar X-File-Kind
    const rawKind = (request.headers.get("X-File-Kind") ?? "").trim().toLowerCase();
    if (!isUploadKind(rawKind)) {
      return jsonResponse(
        {
          ok: false,
          message:
            'Cabecera "X-File-Kind" inválida. Valores permitidos: video, poster, about, service, brand, portfolio-image, portfolio-video.',
        },
        400,
      );
    }

    const config = UPLOAD_KIND_CONFIG[rawKind];

    // 2. Validar MIME type estricto (nunca permitir image/svg+xml)
    const contentType = (request.headers.get("Content-Type") ?? "")
      .split(";")[0]
      .trim()
      .toLowerCase();

    const ext =
      config.mediaCategory === "video"
        ? ALLOWED_VIDEO_MIMES[contentType]
        : ALLOWED_IMAGE_MIMES[contentType];

    if (!ext) {
      return jsonResponse(
        {
          ok: false,
          message:
            config.mediaCategory === "video"
              ? "Formato de video no permitido. Solo se aceptan MP4 y WebM."
              : "Formato de imagen no permitido. Solo se aceptan PNG, WebP y JPG (SVG no permitido).",
        },
        415,
      );
    }

    // 3. Validar tamaño mediante Content-Length antes de transmitir el stream a R2
    const contentLengthHeader = request.headers.get("Content-Length");
    const contentLength = contentLengthHeader !== null ? Number(contentLengthHeader) : NaN;
    if (!Number.isInteger(contentLength) || contentLength <= 0) {
      return jsonResponse(
        { ok: false, message: "No se pudo determinar un tamaño válido del archivo." },
        400,
      );
    }

    if (contentLength > config.maxBytes) {
      return jsonResponse(
        {
          ok: false,
          message: `El archivo excede el límite máximo permitido de ${config.maxLabel}.`,
        },
        413,
      );
    }

    if (!request.body) {
      return jsonResponse({ ok: false, message: "El cuerpo del archivo está vacío." }, 400);
    }

    // 4. Sanitizar nombre recibido en X-File-Name y subir por streaming directo a R2
    const decodedName = decodeFileNameHeader(request.headers.get("X-File-Name"));
    const safeName = sanitizeFileName(decodedName || rawKind, ext);
    const key = `${config.prefix}/${Date.now()}-${safeName}`;

    await env.MEDIA_BUCKET.put(key, request.body, {
      httpMetadata: {
        contentType,
        // Las claves incluyen timestamp único; inmutable permite caché óptima en CDN y móviles
        cacheControl: "public, max-age=31536000, immutable",
      },
    });

    return jsonResponse(
      {
        ok: true,
        url: `${env.R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`,
      },
      200,
    );
  } catch (error: unknown) {
    console.error("Unhandled error in POST /api/admin/upload:", error);
    return jsonResponse(
      { ok: false, message: "No fue posible subir el archivo en este momento." },
      500,
    );
  }
};
