import { isValidAspectRatio, type AspectRatioOption } from "../utils/aspectRatio";

export interface HeroVideo {
  id: string;
  title: string;
  videoUrl: string;
  posterUrl?: string;
  aspectRatio?: AspectRatioOption;
  order: number;
}

/**
 * Fuente por defecto de videos del carrusel del Hero.
 * Se utiliza como respaldo automático cuando `/api/videos` devuelve una lista vacía
 * o no está disponible.
 */
export const HERO_VIDEOS: HeroVideo[] = [
  {
    id: "hero-video-01",
    title: "Historia ambiental destacada 1",
    videoUrl: "/videos/01.mp4",
    posterUrl: "",
    order: 1,
  },
  {
    id: "hero-video-02",
    title: "Historia ambiental destacada 2",
    videoUrl: "/videos/02.mp4",
    posterUrl: "",
    order: 2,
  },
  {
    id: "hero-video-03",
    title: "Historia ambiental destacada 3",
    videoUrl: "/videos/03.mp4",
    posterUrl: "",
    order: 3,
  },
];

export function getOrderedHeroVideos(): HeroVideo[] {
  return [...HERO_VIDEOS].sort((a, b) => a.order - b.order);
}

interface VideosApiResponse {
  ok?: boolean;
  videos?: HeroVideo[];
}

export interface FetchHeroVideosResult {
  videos: HeroVideo[];
  source: "kv" | "fallback";
}

export interface FetchHeroVideosOptions {
  bypassCache?: boolean;
}

export async function fetchHeroVideos(
  signal?: AbortSignal,
  options?: FetchHeroVideosOptions,
): Promise<FetchHeroVideosResult> {
  try {
    const url = options?.bypassCache ? `/api/videos?t=${Date.now()}` : "/api/videos";
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: options?.bypassCache ? "no-store" : "default",
      signal,
    });

    if (!response.ok) {
      return { videos: getOrderedHeroVideos(), source: "fallback" };
    }

    const data = (await response.json()) as VideosApiResponse;
    if (Array.isArray(data.videos) && data.videos.length > 0) {
      const normalized = [...data.videos]
        .filter(
          (item): item is HeroVideo =>
            Boolean(item) &&
            typeof item.id === "string" &&
            typeof item.title === "string" &&
            typeof item.videoUrl === "string" &&
            item.videoUrl.trim().length > 0,
        )
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((video, index) => ({
          id: video.id,
          title: video.title,
          videoUrl: video.videoUrl,
          posterUrl: video.posterUrl ?? "",
          ...(isValidAspectRatio(video.aspectRatio) ? { aspectRatio: video.aspectRatio } : {}),
          order: index + 1,
        }));

      if (normalized.length > 0) {
        return { videos: normalized, source: "kv" };
      }
    }
  } catch {
    // Fallback silencioso a los videos locales por defecto
  }

  return { videos: getOrderedHeroVideos(), source: "fallback" };
}
