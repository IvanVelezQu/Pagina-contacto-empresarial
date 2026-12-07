export interface HeroVideo {
  id: string;
  title: string;
  videoUrl: string;
  posterUrl?: string;
  order: number;
}

/**
 * Fuente inicial de videos del carrusel del Hero.
 * Estructura preparada para reemplazarse posteriormente por `fetch('/api/videos')`
 * gestionado desde un panel administrador.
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
