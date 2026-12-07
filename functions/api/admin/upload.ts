import type { Env } from "../../env";
import { jsonResponse, requireAdmin } from "../../utils/auth";

const MAX_VIDEO_BYTES = 95 * 1024 * 1024; // 95 MiB (~100 MB con margen para cabeceras HTTP)
const MAX_POSTER_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_VIDEO_MIMES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
};

const ALLOWED_POSTER_MIMES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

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

    // 1. Validar tipo de recurso (video o portada)
    const kind = (request.headers.get("X-File-Kind") ?? "").trim().toLowerCase();
    if (kind !== "video" && kind !== "poster") {
      return jsonResponse(
        { ok: false, message: 'La cabecera "X-File-Kind" debe ser "video" o "poster".' },
        400,
      );
    }

    // 2. Validar MIME type estricto
    const contentType = (request.headers.get("Content-Type") ?? "")
      .split(";")[0]
      .trim()
      .toLowerCase();

    const ext =
      kind === "video" ? ALLOWED_VIDEO_MIMES[contentType] : ALLOWED_POSTER_MIMES[contentType];

    if (!ext) {
      return jsonResponse(
        {
          ok: false,
          message:
            kind === "video"
              ? "Formato de video no permitido. Solo se aceptan MP4 y WebM."
              : "Formato de portada no permitido. Solo se aceptan JPG, PNG y WebP.",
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

    const maxBytes = kind === "video" ? MAX_VIDEO_BYTES : MAX_POSTER_BYTES;
    if (contentLength > maxBytes) {
      return jsonResponse(
        {
          ok: false,
          message:
            kind === "video"
              ? "El video excede el límite máximo permitido de 100 MB (95 MiB)."
              : "La imagen de portada excede el límite máximo permitido de 10 MB.",
        },
        413,
      );
    }

    if (!request.body) {
      return jsonResponse({ ok: false, message: "El cuerpo del archivo está vacío." }, 400);
    }

    // 4. Sanitizar nombre recibido en X-File-Name y subir por streaming directo a R2
    const decodedName = decodeFileNameHeader(request.headers.get("X-File-Name"));
    const safeName = sanitizeFileName(decodedName || kind, ext);
    const key = `hero/${Date.now()}-${safeName}`;

    await env.MEDIA_BUCKET.put(key, request.body, {
      httpMetadata: { contentType },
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
