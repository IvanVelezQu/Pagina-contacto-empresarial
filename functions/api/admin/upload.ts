import type { Env } from "../../env";
import { jsonResponse, requireAdmin } from "../../utils/auth";

const MAX_VIDEO_BYTES = 30 * 1024 * 1024; // 30 MB
const MAX_POSTER_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_VIDEO_MIMES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
};

const ALLOWED_POSTER_MIMES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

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
        { ok: false, message: "El almacenamiento de medios R2 no está configurado en este entorno." },
        500,
      );
    }

    const contentTypeHeader = request.headers.get("Content-Type") ?? "";
    if (!contentTypeHeader.toLowerCase().includes("multipart/form-data")) {
      return jsonResponse(
        { ok: false, message: "Se requiere una solicitud multipart/form-data." },
        415,
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return jsonResponse({ ok: false, message: "No se pudo procesar el archivo enviado." }, 400);
    }

    const kindField = formData.get("kind");
    const kind = typeof kindField === "string" ? kindField.trim().toLowerCase() : "";
    if (kind !== "video" && kind !== "poster") {
      return jsonResponse(
        { ok: false, message: 'El campo "kind" debe ser "video" o "poster".' },
        400,
      );
    }

    const fileEntry = formData.get("file");
    if (!fileEntry || typeof fileEntry === "string") {
      return jsonResponse({ ok: false, message: "Debes adjuntar un archivo válido." }, 400);
    }

    const file = fileEntry as File;
    const contentType = (file.type || "").split(";")[0].trim().toLowerCase();

    if (kind === "video") {
      const ext = ALLOWED_VIDEO_MIMES[contentType];
      if (!ext) {
        return jsonResponse(
          { ok: false, message: "Formato de video no permitido. Solo se aceptan MP4 y WebM." },
          415,
        );
      }
      if (file.size <= 0 || file.size > MAX_VIDEO_BYTES) {
        return jsonResponse(
          { ok: false, message: "El video debe pesar entre 1 byte y máximo 30 MB." },
          413,
        );
      }

      const safeName = sanitizeFileName(file.name || "video", ext);
      const key = `hero/${Date.now()}-${safeName}`;
      const arrayBuffer = await file.arrayBuffer();
      if (arrayBuffer.byteLength > MAX_VIDEO_BYTES) {
        return jsonResponse({ ok: false, message: "El video excede el límite de 30 MB." }, 413);
      }

      await env.MEDIA_BUCKET.put(key, arrayBuffer, {
        httpMetadata: { contentType },
      });

      return jsonResponse(
        {
          ok: true,
          url: `${env.R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`,
        },
        200,
      );
    }

    // kind === "poster"
    const ext = ALLOWED_POSTER_MIMES[contentType];
    if (!ext) {
      return jsonResponse(
        {
          ok: false,
          message: "Formato de portada no permitido. Solo se aceptan JPG, PNG y WebP.",
        },
        415,
      );
    }
    if (file.size <= 0 || file.size > MAX_POSTER_BYTES) {
      return jsonResponse(
        { ok: false, message: "La imagen de portada debe pesar máximo 5 MB." },
        413,
      );
    }

    const safeName = sanitizeFileName(file.name || "poster", ext);
    const key = `hero/${Date.now()}-${safeName}`;
    const arrayBuffer = await file.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_POSTER_BYTES) {
      return jsonResponse(
        { ok: false, message: "La imagen de portada excede el límite de 5 MB." },
        413,
      );
    }

    await env.MEDIA_BUCKET.put(key, arrayBuffer, {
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
