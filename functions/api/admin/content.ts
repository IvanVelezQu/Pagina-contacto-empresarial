import { z } from "zod";
import type { Env } from "../../env";
import { jsonResponse, requireAdmin } from "../../utils/auth";
import { cleanupRemovedR2Objects } from "../../utils/r2Cleanup";

const SITE_CONTENT_KV_KEY = "site_content";
const HERO_VIDEOS_KV_KEY = "hero_videos";
const MAX_PAYLOAD_BYTES = 256 * 1024; // 256 KB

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

function isSafeUrl(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function isSafeExternalUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

const safeMediaUrlSchema = z
  .string()
  .trim()
  .min(1, "La URL es obligatoria.")
  .max(2048)
  .refine(isSafeUrl, "La URL multimedia debe usar https:// o una ruta relativa válida.");

const optionalSafeMediaUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .optional()
  .default("")
  .refine(
    (val) => val === "" || isSafeUrl(val),
    "La URL multimedia debe usar https:// o una ruta relativa válida.",
  );

const optionalSafeExternalUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .optional()
  .default("")
  .refine(
    (val) => val === "" || isSafeExternalUrl(val),
    "El enlace externo debe comenzar con http:// o https://.",
  );

const aboutPhotoSchema = z.object({
  id: z.string().trim().min(1).max(80),
  url: safeMediaUrlSchema,
  alt: z.string().trim().max(240).default("Fotografía de Aleja"),
  aspectRatio: aspectRatioSchema.optional(),
  order: z.number().int().min(1).max(100),
});

const portfolioMediaItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.enum(["image", "video"]),
  url: safeMediaUrlSchema,
  posterUrl: optionalSafeMediaUrlSchema,
  alt: z.string().trim().max(240).optional().default(""),
  aspectRatio: aspectRatioSchema.optional(),
  order: z.number().int().min(1).max(200),
});

const portfolioItemSchema = z
  .object({
    id: z.string().trim().min(1).max(80),
    category: z.enum(["experiencias", "impacto", "productos", "fotografias"]),
    title: z.string().trim().min(1, "El título es obligatorio.").max(160),
    description: z.string().trim().max(1200).default(""),
    mediaType: z.enum(["image", "video"]).optional().default("image"),
    mediaUrl: optionalSafeMediaUrlSchema,
    posterUrl: optionalSafeMediaUrlSchema,
    aspectRatio: aspectRatioSchema.optional(),
    mediaItems: z
      .array(portfolioMediaItemSchema)
      .max(20, "Máximo 20 archivos por panel del portafolio.")
      .optional(),
    order: z.number().int().min(1).max(200),
  })
  .refine(
    (item) =>
      (Array.isArray(item.mediaItems) && item.mediaItems.length > 0) ||
      item.mediaUrl.length > 0,
    {
      message: "Cada panel del portafolio debe tener al menos una foto o video con URL válida.",
    },
  );

const serviceItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1, "El título del servicio es obligatorio.").max(160),
  description: z.string().trim().min(1, "La descripción del servicio es obligatoria.").max(1200),
  imageUrl: safeMediaUrlSchema,
  aspectRatio: aspectRatioSchema.optional(),
  order: z.number().int().min(1).max(50),
});

const brandItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1, "El nombre de la marca es obligatorio.").max(120),
  logoUrl: optionalSafeMediaUrlSchema,
  websiteUrl: optionalSafeExternalUrlSchema,
  order: z.number().int().min(1).max(200),
});

const siteContentSchema = z.object({
  about: z.object({
    photos: z.array(aboutPhotoSchema).max(12, "Máximo 12 fotos en Sobre mí."),
    paragraphs: z
      .array(z.string().trim().min(1, "Los párrafos no pueden estar vacíos.").max(1500))
      .min(1, "Debe haber al menos 1 párrafo en Sobre mí.")
      .max(10, "Máximo 10 párrafos en Sobre mí."),
  }),
  portfolio: z.array(portfolioItemSchema).max(60, "Máximo 60 ítems en el portafolio."),
  services: z
    .array(serviceItemSchema)
    .min(1, "Debe haber al menos 1 servicio.")
    .max(8, "Máximo 8 servicios."),
  brands: z.array(brandItemSchema).max(50, "Máximo 50 marcas."),
  contact: z.object({
    whatsappNumber: z
      .string()
      .trim()
      .transform((val) => val.replace(/\D/g, ""))
      .refine(
        (digits) => digits === "" || (digits.length >= 7 && digits.length <= 20),
        "Ingresa un número de WhatsApp válido (solo dígitos con código de país, 7 a 20 dígitos).",
      ),
    whatsappMessage: z
      .string()
      .trim()
      .min(1, "El mensaje de WhatsApp es obligatorio.")
      .max(500, "El mensaje de WhatsApp no puede superar los 500 caracteres."),
  }),
  blog: z.object({
    underConstruction: z.boolean(),
    title: z.string().trim().min(1, "El título del blog es obligatorio.").max(120),
    message: z.string().trim().min(1, "El mensaje del blog es obligatorio.").max(1500),
  }),
  social: z
    .object({
      instagramUrl: optionalSafeExternalUrlSchema,
      linkedinUrl: optionalSafeExternalUrlSchema,
    })
    .optional(),
  podcast: z
    .object({
      enabled: z.boolean(),
      title: z.string().trim().min(1, "El título del podcast es obligatorio.").max(140),
      description: z.string().trim().max(600).default(""),
      spotifyUrl: optionalSafeExternalUrlSchema,
    })
    .optional(),
});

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
      return jsonResponse(
        { ok: false, message: "El contenido excede el tamaño máximo permitido." },
        413,
      );
    }

    let rawBody: unknown;
    try {
      rawBody = JSON.parse(
        new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(rawBuffer),
      );
    } catch {
      return jsonResponse({ ok: false, message: "El cuerpo JSON no es válido." }, 400);
    }

    const candidateContent =
      rawBody && typeof rawBody === "object" && "content" in rawBody
        ? (rawBody as { content: unknown }).content
        : rawBody;

    const parsed = siteContentSchema.safeParse(candidateContent);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message;
      return jsonResponse(
        {
          ok: false,
          message:
            firstIssue ||
            "Revisa los campos del contenido: verifica títulos, párrafos y URLs válidas.",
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

    const data = parsed.data;
    const normalized = {
      about: {
        photos: [...data.about.photos]
          .sort((a, b) => a.order - b.order)
          .map((p, idx) => ({
            id: p.id,
            url: p.url,
            alt: p.alt,
            ...(p.aspectRatio ? { aspectRatio: p.aspectRatio } : {}),
            order: idx + 1,
          })),
        paragraphs: data.about.paragraphs,
      },
      portfolio: [...data.portfolio]
        .sort((a, b) => a.order - b.order)
        .map((item, idx) => {
          const normalizedMediaItems =
            item.mediaItems && item.mediaItems.length > 0
              ? [...item.mediaItems]
                  .sort((a, b) => a.order - b.order)
                  .map((m, mediaIdx) => ({
                    id: m.id,
                    type: m.type,
                    url: m.url,
                    posterUrl: m.posterUrl ?? "",
                    ...(m.alt ? { alt: m.alt } : {}),
                    ...(m.aspectRatio ? { aspectRatio: m.aspectRatio } : {}),
                    order: mediaIdx + 1,
                  }))
              : [
                  {
                    id: `${item.id}-media-1`,
                    type: item.mediaType,
                    url: item.mediaUrl,
                    posterUrl: item.posterUrl ?? "",
                    alt: item.title,
                    ...(item.aspectRatio ? { aspectRatio: item.aspectRatio } : {}),
                    order: 1,
                  },
                ];

          const primary = normalizedMediaItems[0];

          return {
            id: item.id,
            category: item.category,
            title: item.title,
            description: item.description,
            mediaType: primary.type,
            mediaUrl: primary.url,
            posterUrl: primary.posterUrl ?? "",
            ...(primary.aspectRatio
              ? { aspectRatio: primary.aspectRatio }
              : item.aspectRatio
                ? { aspectRatio: item.aspectRatio }
                : {}),
            mediaItems: normalizedMediaItems,
            order: idx + 1,
          };
        }),
      services: [...data.services]
        .sort((a, b) => a.order - b.order)
        .map((service, idx) => ({
          id: service.id,
          title: service.title,
          description: service.description,
          imageUrl: service.imageUrl,
          ...(service.aspectRatio ? { aspectRatio: service.aspectRatio } : {}),
          order: idx + 1,
        })),
      brands: [...data.brands]
        .sort((a, b) => a.order - b.order)
        .map((brand, idx) => ({
          ...brand,
          logoUrl: brand.logoUrl ?? "",
          websiteUrl: brand.websiteUrl ?? "",
          order: idx + 1,
        })),
      contact: data.contact,
      blog: data.blog,
      ...(data.social
        ? {
            social: {
              instagramUrl: data.social.instagramUrl ?? "",
              linkedinUrl: data.social.linkedinUrl ?? "",
            },
          }
        : {}),
      ...(data.podcast
        ? {
            podcast: {
              enabled: data.podcast.enabled,
              title: data.podcast.title,
              description: data.podcast.description ?? "",
              spotifyUrl: data.podcast.spotifyUrl ?? "",
            },
          }
        : {}),
    };

    const previousRaw = await env.HERO_VIDEOS_KV.get(SITE_CONTENT_KV_KEY);
    let previousContent: unknown = null;
    if (previousRaw) {
      try {
        previousContent = JSON.parse(previousRaw);
      } catch {
        previousContent = null;
      }
    }

    await env.HERO_VIDEOS_KV.put(SITE_CONTENT_KV_KEY, JSON.stringify(normalized));
    await cleanupRemovedR2Objects(env, previousContent, normalized, HERO_VIDEOS_KV_KEY);

    return jsonResponse(
      {
        ok: true,
        content: normalized,
        message: "Contenido del sitio guardado y publicado correctamente.",
      },
      200,
    );
  } catch (error: unknown) {
    console.error("Unhandled error in PUT /api/admin/content:", error);
    return jsonResponse(
      { ok: false, message: "No fue posible guardar el contenido en este momento." },
      500,
    );
  }
};
