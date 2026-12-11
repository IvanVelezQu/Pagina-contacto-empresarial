import { BRANDS } from "./brands";
import { isValidAspectRatio } from "../utils/aspectRatio";
import type {
  ContactSettings,
  PortfolioCategoryId,
  PortfolioItem,
  PortfolioMediaItem,
  SiteContent,
} from "../types/siteContent";

export const DEFAULT_WHATSAPP_NUMBER =
  (import.meta.env.VITE_WHATSAPP_NUMBER || "573000000000").replace(/\D/g, "") || "573000000000";

export const DEFAULT_WHATSAPP_MESSAGE =
  "Hola Aleja. Mi nombre es (dime tu nombre). Vi tu página web y me gustaría conversar sobre una posible colaboración.";

export const DEFAULT_INSTAGRAM_URL = "https://www.instagram.com/aleja_econsciente/";
export const DEFAULT_LINKEDIN_URL =
  "https://www.linkedin.com/in/m%C3%B3nica-alejandra-jim%C3%A9nez-ome";

const VALID_PORTFOLIO_CATEGORIES = new Set<PortfolioCategoryId>([
  "experiencias",
  "impacto",
  "productos",
  "fotografias",
]);

export interface NormalizePortfolioOptions {
  /** Si es true (en el editor CMS), conserva elementos con URL vacía mientras se editan. */
  keepEmptyDrafts?: boolean;
}

/**
 * Normaliza un ítem de Portafolio garantizando compatibilidad retroactiva total:
 * - Si viene en el formato anterior (solo `mediaUrl` y `mediaType`, sin `mediaItems`),
 *   genera automáticamente `mediaItems` con 1 elemento sin perder datos.
 * - Si trae `mediaItems`, los ordena y sincroniza `mediaUrl` / `mediaType` / `posterUrl` / `aspectRatio`
 *   del nivel raíz con el primer elemento válido.
 */
export function normalizePortfolioItem(
  rawItem: Partial<PortfolioItem>,
  fallbackOrder = 1,
  options?: NormalizePortfolioOptions,
): PortfolioItem {
  const keepEmpty = Boolean(options?.keepEmptyDrafts);
  const id =
    typeof rawItem.id === "string" && rawItem.id.trim().length > 0
      ? rawItem.id.trim()
      : `portfolio-${fallbackOrder}`;
  const category: PortfolioCategoryId =
    rawItem.category && VALID_PORTFOLIO_CATEGORIES.has(rawItem.category)
      ? rawItem.category
      : "experiencias";
  const title = typeof rawItem.title === "string" ? rawItem.title.trim() : "";
  const description = typeof rawItem.description === "string" ? rawItem.description.trim() : "";
  const legacyType = rawItem.mediaType === "video" ? ("video" as const) : ("image" as const);
  const legacyUrl = typeof rawItem.mediaUrl === "string" ? rawItem.mediaUrl.trim() : "";
  const legacyPoster = typeof rawItem.posterUrl === "string" ? rawItem.posterUrl.trim() : "";
  const legacyAspectRatio = isValidAspectRatio(rawItem.aspectRatio)
    ? rawItem.aspectRatio
    : undefined;

  let normalizedMediaItems: PortfolioMediaItem[] = [];

  if (Array.isArray(rawItem.mediaItems) && rawItem.mediaItems.length > 0) {
    normalizedMediaItems = [...rawItem.mediaItems]
      .filter((m) => {
        if (!m || typeof m !== "object") return false;
        const url = typeof m.url === "string" ? m.url.trim() : "";
        return keepEmpty || url.length > 0;
      })
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((m, idx) => ({
        id:
          typeof m.id === "string" && m.id.trim().length > 0
            ? m.id.trim()
            : `${id}-media-${idx + 1}`,
        type: m.type === "video" ? ("video" as const) : ("image" as const),
        url: typeof m.url === "string" ? m.url.trim() : "",
        posterUrl: typeof m.posterUrl === "string" ? m.posterUrl.trim() : "",
        alt: typeof m.alt === "string" ? m.alt.trim() : "",
        ...(isValidAspectRatio(m.aspectRatio)
          ? { aspectRatio: m.aspectRatio }
          : legacyAspectRatio
            ? { aspectRatio: legacyAspectRatio }
            : {}),
        order: idx + 1,
      }));
  }

  // Fallback retrocompatible desde `mediaUrl` / `mediaType`
  if (normalizedMediaItems.length === 0 && (keepEmpty || legacyUrl.length > 0)) {
    normalizedMediaItems = [
      {
        id: `${id}-media-1`,
        type: legacyType,
        url: legacyUrl,
        posterUrl: legacyPoster,
        alt: title,
        ...(legacyAspectRatio ? { aspectRatio: legacyAspectRatio } : {}),
        order: 1,
      },
    ];
  }

  const primary = normalizedMediaItems[0];
  const resolvedAspectRatio = primary?.aspectRatio ?? legacyAspectRatio;

  return {
    id,
    category,
    title,
    description,
    mediaType: primary ? primary.type : legacyType,
    mediaUrl: primary ? primary.url : legacyUrl,
    posterUrl: primary ? (primary.posterUrl ?? "") : legacyPoster,
    ...(resolvedAspectRatio ? { aspectRatio: resolvedAspectRatio } : {}),
    mediaItems: normalizedMediaItems,
    order: fallbackOrder,
  };
}

export const defaultSiteContent: SiteContent = {
  about: {
    photos: [
      {
        id: "about-photo-1",
        url: "https://images.unsplash.com/photo-1602580349314-855019c66b63?auto=format&fit=crop&q=80&w=600",
        alt: "Aleja conectando con la naturaleza — retrato editorial",
        order: 1,
      },
      {
        id: "about-photo-2",
        url: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=600",
        alt: "Aleja documentando historias ambientales",
        order: 2,
      },
    ],
    paragraphs: [
      "¡Hola! Soy Aleja. Una mujer curiosa, enamorada de la naturaleza y a la que le encanta aprender cosas nuevas.",
      "Estudié periodismo porque creo en el poder de las historias y durante el camino entendí que quería usar mi voz para visibilizar iniciativas, organizaciones y experiencias que generan un impacto positivo en las personas y en el planeta.",
      "Te invito a descubrir algunos de los proyectos que he tenido el privilegio de acompañar, para que descubras si mi forma de comunicar es lo que estás buscando 🦋",
    ],
  },
  portfolio: [
    normalizePortfolioItem(
      {
        id: "portfolio-experiencias-1",
        category: "experiencias",
        title: "Experiencias",
        description:
          "Historias que nacen al vivir un lugar. Lugares, restaurantes, turismo comunitario, naturaleza y experiencias que merecen ser contadas.",
        mediaType: "image",
        mediaUrl:
          "https://images.unsplash.com/photo-1602580349314-855019c66b63?auto=format&fit=crop&q=80&w=800",
        posterUrl: "",
      },
      1,
    ),
    normalizePortfolioItem(
      {
        id: "portfolio-impacto-1",
        category: "impacto",
        title: "Proyectos con impacto",
        description:
          "Contenido para organizaciones, empresas e iniciativas que están generando un impacto positivo.",
        mediaType: "image",
        mediaUrl:
          "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800",
        posterUrl: "",
      },
      2,
    ),
    normalizePortfolioItem(
      {
        id: "portfolio-productos-1",
        category: "productos",
        title: "Productos / Servicios",
        description:
          "Videos que conectan productos y servicios con las personas a través de historias cercanas.",
        mediaType: "image",
        mediaUrl:
          "https://images.unsplash.com/photo-1563391506244-af91a410fcc9?auto=format&fit=crop&q=80&w=800",
        posterUrl: "",
      },
      3,
    ),
    normalizePortfolioItem(
      {
        id: "portfolio-fotografias-1",
        category: "fotografias",
        title: "Fotografías",
        description:
          "Galería fotográfica con mirada humana y orgánica para territorios, experiencias y marcas con propósito.",
        mediaType: "image",
        mediaUrl:
          "https://images.unsplash.com/photo-1650963764655-91902eedb9bd?auto=format&fit=crop&q=80&w=800",
        posterUrl: "",
      },
      4,
    ),
  ],
  services: [
    {
      id: "colaboraciones-redes",
      title: "Colaboraciones para redes sociales",
      description:
        "Creación de contenido para mi comunidad en donde desarrollo historias auténticas que conectan tu marca con una audiencia interesada en sostenibilidad, bienestar y experiencias con propósito.",
      imageUrl:
        "https://images.unsplash.com/photo-1563391506244-af91a410fcc9?auto=format&fit=crop&q=80&w=800",
      order: 1,
    },
    {
      id: "contenido-ugc",
      title: "Contenido UGC",
      description:
        "Videos creados exclusivamente para los canales digitales de tu marca, pensados para conectar con tu audiencia desde la cercanía.",
      imageUrl:
        "https://images.unsplash.com/photo-1650963764655-91902eedb9bd?auto=format&fit=crop&q=80&w=800",
      order: 2,
    },
    {
      id: "cobertura-fotografica-audiovisual",
      title: "Cobertura fotográfica y audiovisual",
      description:
        "Fotografía y video para experiencias, destinos, eventos, proyectos y marcas que buscan comunicar desde una mirada humana.",
      imageUrl:
        "https://images.unsplash.com/photo-1602580349314-855019c66b63?auto=format&fit=crop&q=80&w=800",
      order: 3,
    },
    {
      id: "embajadora-de-marca",
      title: "Embajadora de marca",
      description:
        "Colaboraciones a largo plazo con marcas y organizaciones cuyos valores resuenan con mi propósito y mi comunidad.",
      imageUrl:
        "https://images.unsplash.com/photo-1505376191244-556f18f57eba?auto=format&fit=crop&q=80&w=800",
      order: 4,
    },
  ],
  brands: BRANDS.map((brand, index) => ({
    id: brand.id,
    name: brand.name,
    logoUrl: brand.logoUrl ?? "",
    websiteUrl: "",
    order: index + 1,
  })),
  contact: {
    whatsappNumber: DEFAULT_WHATSAPP_NUMBER,
    whatsappMessage: DEFAULT_WHATSAPP_MESSAGE,
  },
  blog: {
    underConstruction: true,
    title: "Blog",
    message:
      "Estoy preparando este espacio para compartir historias, crónicas y artículos sobre naturaleza, sostenibilidad y proyectos con impacto positivo. ¡Muy pronto estará disponible!",
  },
  social: {
    instagramUrl: DEFAULT_INSTAGRAM_URL,
    linkedinUrl: DEFAULT_LINKEDIN_URL,
  },
  podcast: {
    enabled: true,
    title: "Escucha nuestras historias",
    description:
      "Conversaciones cercanas sobre sostenibilidad, naturaleza e iniciativas con impacto positivo.",
    spotifyUrl: "",
  },
};

export function mergeWithDefaultSiteContent(
  incoming: Partial<SiteContent> | null | undefined,
): SiteContent {
  if (!incoming || typeof incoming !== "object") {
    return structuredClone(defaultSiteContent);
  }

  const aboutPhotos =
    Array.isArray(incoming.about?.photos) && incoming.about.photos.length > 0
      ? [...incoming.about.photos]
          .filter((p) => p && typeof p.url === "string" && p.url.trim().length > 0)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((p, idx) => ({
            id: p.id || `about-photo-${idx + 1}`,
            url: p.url.trim(),
            alt: typeof p.alt === "string" ? p.alt.trim() : "Fotografía de Aleja",
            ...(isValidAspectRatio(p.aspectRatio) ? { aspectRatio: p.aspectRatio } : {}),
            order: idx + 1,
          }))
      : structuredClone(defaultSiteContent.about.photos);

  const aboutParagraphs =
    Array.isArray(incoming.about?.paragraphs) && incoming.about.paragraphs.length > 0
      ? incoming.about.paragraphs
          .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
          .map((p) => p.trim())
      : [...defaultSiteContent.about.paragraphs];

  const portfolio =
    Array.isArray(incoming.portfolio) && incoming.portfolio.length > 0
      ? [...incoming.portfolio]
          .filter((item) => item && typeof item.title === "string" && item.title.trim().length > 0)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((item, idx) => normalizePortfolioItem(item, idx + 1))
          .filter((item) => item.mediaUrl.length > 0)
          .map((item, idx) => ({ ...item, order: idx + 1 }))
      : structuredClone(defaultSiteContent.portfolio);

  const services =
    Array.isArray(incoming.services) && incoming.services.length > 0
      ? [...incoming.services]
          .filter((s) => s && typeof s.title === "string" && s.title.trim().length > 0)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((s, idx) => ({
            id: s.id || `service-${idx + 1}`,
            title: s.title.trim(),
            description: typeof s.description === "string" ? s.description.trim() : "",
            imageUrl:
              typeof s.imageUrl === "string" && s.imageUrl.trim().length > 0
                ? s.imageUrl.trim()
                : defaultSiteContent.services[idx % defaultSiteContent.services.length].imageUrl,
            ...(isValidAspectRatio(s.aspectRatio) ? { aspectRatio: s.aspectRatio } : {}),
            order: idx + 1,
          }))
      : structuredClone(defaultSiteContent.services);

  const brands =
    Array.isArray(incoming.brands) && incoming.brands.length > 0
      ? [...incoming.brands]
          .filter((b) => b && typeof b.name === "string" && b.name.trim().length > 0)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((b, idx) => ({
            id: b.id || `brand-${idx + 1}`,
            name: b.name.trim(),
            logoUrl: typeof b.logoUrl === "string" ? b.logoUrl.trim() : "",
            websiteUrl: typeof b.websiteUrl === "string" ? b.websiteUrl.trim() : "",
            order: idx + 1,
          }))
      : structuredClone(defaultSiteContent.brands);

  const cleanedNumber =
    typeof incoming.contact?.whatsappNumber === "string"
      ? incoming.contact.whatsappNumber.replace(/\D/g, "")
      : "";

  const contact: ContactSettings = {
    whatsappNumber: cleanedNumber || DEFAULT_WHATSAPP_NUMBER,
    whatsappMessage:
      typeof incoming.contact?.whatsappMessage === "string" &&
      incoming.contact.whatsappMessage.trim().length > 0
        ? incoming.contact.whatsappMessage.trim()
        : DEFAULT_WHATSAPP_MESSAGE,
  };

  const blog = {
    underConstruction:
      typeof incoming.blog?.underConstruction === "boolean"
        ? incoming.blog.underConstruction
        : defaultSiteContent.blog.underConstruction,
    title:
      typeof incoming.blog?.title === "string" && incoming.blog.title.trim().length > 0
        ? incoming.blog.title.trim()
        : defaultSiteContent.blog.title,
    message:
      typeof incoming.blog?.message === "string" && incoming.blog.message.trim().length > 0
        ? incoming.blog.message.trim()
        : defaultSiteContent.blog.message,
  };

  const social = {
    instagramUrl:
      typeof incoming.social?.instagramUrl === "string"
        ? incoming.social.instagramUrl.trim()
        : defaultSiteContent.social.instagramUrl,
    linkedinUrl:
      typeof incoming.social?.linkedinUrl === "string"
        ? incoming.social.linkedinUrl.trim()
        : defaultSiteContent.social.linkedinUrl,
  };

  const podcast = {
    enabled:
      typeof incoming.podcast?.enabled === "boolean"
        ? incoming.podcast.enabled
        : defaultSiteContent.podcast.enabled,
    title:
      typeof incoming.podcast?.title === "string" && incoming.podcast.title.trim().length > 0
        ? incoming.podcast.title.trim()
        : defaultSiteContent.podcast.title,
    description:
      typeof incoming.podcast?.description === "string" &&
      incoming.podcast.description.trim().length > 0
        ? incoming.podcast.description.trim()
        : defaultSiteContent.podcast.description,
    spotifyUrl:
      typeof incoming.podcast?.spotifyUrl === "string"
        ? incoming.podcast.spotifyUrl.trim()
        : defaultSiteContent.podcast.spotifyUrl,
  };

  return {
    about: {
      photos: aboutPhotos.length > 0 ? aboutPhotos : structuredClone(defaultSiteContent.about.photos),
      paragraphs:
        aboutParagraphs.length > 0 ? aboutParagraphs : [...defaultSiteContent.about.paragraphs],
    },
    portfolio: portfolio.length > 0 ? portfolio : structuredClone(defaultSiteContent.portfolio),
    services,
    brands,
    contact,
    blog,
    social,
    podcast,
  };
}

export function buildWhatsAppUrl(contact: ContactSettings): string {
  const digits = (contact.whatsappNumber || "").replace(/\D/g, "") || DEFAULT_WHATSAPP_NUMBER;
  const message = (contact.whatsappMessage || "").trim() || DEFAULT_WHATSAPP_MESSAGE;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
