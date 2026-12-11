import type { AspectRatioOption } from "../utils/aspectRatio";

export type { AspectRatioOption };

export interface AboutPhoto {
  id: string;
  url: string;
  alt: string;
  aspectRatio?: AspectRatioOption;
  order: number;
}

export interface AboutContent {
  photos: AboutPhoto[];
  paragraphs: string[];
}

export type PortfolioCategoryId = "experiencias" | "impacto" | "productos" | "fotografias";

export type PortfolioMediaType = "image" | "video";

export interface PortfolioMediaItem {
  id: string;
  type: PortfolioMediaType;
  url: string;
  posterUrl?: string;
  alt?: string;
  aspectRatio?: AspectRatioOption;
  order: number;
}

export interface PortfolioItem {
  id: string;
  category: PortfolioCategoryId;
  title: string;
  description: string;
  mediaType: PortfolioMediaType;
  mediaUrl: string;
  posterUrl?: string;
  aspectRatio?: AspectRatioOption;
  mediaItems?: PortfolioMediaItem[];
  order: number;
}

export interface ServiceContentItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  aspectRatio?: AspectRatioOption;
  order: number;
}

export interface BrandItem {
  id: string;
  name: string;
  logoUrl: string;
  websiteUrl?: string;
  order: number;
}

export interface ContactSettings {
  whatsappNumber: string;
  whatsappMessage: string;
}

export interface BlogSettings {
  underConstruction: boolean;
  title: string;
  message: string;
}

export interface SocialSettings {
  instagramUrl: string;
  linkedinUrl: string;
}

export interface PodcastSettings {
  enabled: boolean;
  title: string;
  description: string;
  spotifyUrl: string;
}

export interface SiteContent {
  about: AboutContent;
  portfolio: PortfolioItem[];
  services: ServiceContentItem[];
  brands: BrandItem[];
  contact: ContactSettings;
  blog: BlogSettings;
  social: SocialSettings;
  podcast: PodcastSettings;
}

export const PORTFOLIO_CATEGORY_ORDER: PortfolioCategoryId[] = [
  "experiencias",
  "impacto",
  "productos",
  "fotografias",
];

export const PORTFOLIO_CATEGORY_META: Record<
  PortfolioCategoryId,
  { label: string; description: string }
> = {
  experiencias: {
    label: "Experiencias",
    description:
      "Historias que nacen al vivir un lugar. Lugares, restaurantes, turismo comunitario, naturaleza y experiencias que merecen ser contadas.",
  },
  impacto: {
    label: "Proyectos con impacto",
    description:
      "Contenido para organizaciones, empresas e iniciativas que están generando un impacto positivo.",
  },
  productos: {
    label: "Productos / Servicios",
    description:
      "Videos que conectan productos y servicios con las personas a través de historias cercanas.",
  },
  fotografias: {
    label: "Fotografías",
    description:
      "Galería fotográfica con mirada humana y orgánica para territorios, experiencias y marcas con propósito.",
  },
};
