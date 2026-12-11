import { z } from "zod";
import type { Env } from "../../env";
import { jsonResponse, requireAdmin } from "../../utils/auth";
import { cleanupRemovedR2Objects } from "../../utils/r2Cleanup";

const HERO_VIDEOS_KV_KEY = "hero_videos";
const SITE_CONTENT_KV_KEY = "site_content";
const MAX_PAYLOAD_BYTES = 32 * 1024; // 32 KB

const aspectRatioSchema = z.enum([
  "16:9",
  "4:3",
  "3:2",
  "4:5",
  "9:16",
  "3:4",
  "2:3",
  "1:1",
]);

function isSafeMediaUrl(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) {
    return true;
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

const heroVideoSchema = z.object({
  id: z.string().trim().min(1, "ID requerido").max(80),
  title: z.string().trim().min(1, "El título es obligatorio").max(160),
  videoUrl: z
    .string()
    .trim()
    .min(1, "La URL del video es obligatoria")
    .max(2048)
    .refine(isSafeMediaUrl, "La URL del video debe usar HTTPS/HTTP o una ruta relativa válida."),
  posterUrl: z
    .string()
    .trim()
    .max(2048)
    .optional()
    .default("")
    .refine(
      (val) => val === "" || isSafeMediaUrl(val),
      "La URL de portada debe usar HTTPS/HTTP o una ruta relativa válida.",
    ),
  aspectRatio: aspectRatioSchema.optional(),
  order: z.number().int().min(1).max(100),
});

const videosListSchema = z
  .array(heroVideoSchema)
  .min(1, "Debe haber al menos 1 video en el carrusel.")
  .max(6, "No puedes configurar más de 6 videos en el carrusel.");

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const session = await requireAdmin(request, env);
    if (!session) {
      return jsonResponse({ ok: false, message: "No autorizado" }, 401);
    }

    const contentType = request.headers.get("Content-Type") ?? "";
    const mediaType = contentType.split(";")[0]?.trim().toLowerCase();
    if (mediaType !== "application/json") {
      return jsonResponse(
        { ok: false, message: "Tipo de contenido no soportado. Se requiere application/json." },
        415,
      );
    }

    const rawBuffer = await request.arrayBuffer();
    if (rawBuffer.byteLength > MAX_PAYLOAD_BYTES) {
      return jsonResponse({ ok: false, message: "El tamaño de la solicitud excede el límite." }, 413);
    }

    let rawBody: unknown;
    try {
      rawBody = JSON.parse(
        new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(rawBuffer),
      );
    } catch {
      return jsonResponse({ ok: false, message: "El cuerpo JSON no es válido." }, 400);
    }

    const candidateVideos =
      Array.isArray(rawBody)
        ? rawBody
        : rawBody && typeof rawBody === "object" && "videos" in rawBody
          ? (rawBody as { videos: unknown }).videos
          : null;

    const parsed = videosListSchema.safeParse(candidateVideos);
    if (!parsed.success) {
      return jsonResponse(
        {
          ok: false,
          message: "Revisa los videos ingresados: debe haber entre 1 y 6 videos con título y URL válida.",
        },
        400,
      );
    }

    if (!env.HERO_VIDEOS_KV) {
      console.error("HERO_VIDEOS_KV binding is not configured.");
      return jsonResponse(
        { ok: false, message: "El almacenamiento KV no está configurado en este entorno." },
        500,
      );
    }

    const orderedVideos = [...parsed.data]
      .sort((a, b) => a.order - b.order)
      .map((video, idx) => ({
        id: video.id,
        title: video.title,
        videoUrl: video.videoUrl,
        posterUrl: video.posterUrl ?? "",
        ...(video.aspectRatio ? { aspectRatio: video.aspectRatio } : {}),
        order: idx + 1,
      }));

    const previousRaw = await env.HERO_VIDEOS_KV.get(HERO_VIDEOS_KV_KEY);
    let previousVideos: unknown = null;
    if (previousRaw) {
      try {
        previousVideos = JSON.parse(previousRaw);
      } catch {
        previousVideos = null;
      }
    }

    await env.HERO_VIDEOS_KV.put(HERO_VIDEOS_KV_KEY, JSON.stringify(orderedVideos));
    await cleanupRemovedR2Objects(env, previousVideos, orderedVideos, SITE_CONTENT_KV_KEY);

    return jsonResponse(
      {
        ok: true,
        videos: orderedVideos,
        message: "Cambios guardados y publicados en el sitio.",
      },
      200,
    );
  } catch (error: unknown) {
    console.error("Unhandled error in PUT /api/admin/videos:", error);
    return jsonResponse(
      { ok: false, message: "No fue posible guardar los videos en este momento." },
      500,
    );
  }
};
