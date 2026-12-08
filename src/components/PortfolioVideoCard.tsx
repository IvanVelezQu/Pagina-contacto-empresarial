import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";

interface PortfolioVideoCardProps {
  src: string;
  poster?: string;
  title: string;
  className?: string;
}

/**
 * Fachada ligera (click-to-play) para videos del portafolio:
 * - Si hay imagen de portada, descarga 0 bytes de video hasta que el visitante presiona Play.
 * - Si no hay portada, solo consulta metadatos (#t=0.1) cuando la tarjeta entra cerca del viewport.
 * - Al reproducir, el video inicia con audio activado porque fue una acción explícita del usuario.
 */
export default function PortfolioVideoCard({
  src,
  poster,
  title,
  className = "w-full h-full object-contain bg-[#4a3728]/10",
}: PortfolioVideoCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const normalizedPoster = poster?.trim() || "";

  useEffect(() => {
    if (normalizedPoster || isPlaying) return;
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [normalizedPoster, isPlaying]);

  useEffect(() => {
    if (!isPlaying) return;
    const el = videoRef.current;
    if (!el) return;
    el.muted = false;
    void el.play().catch(() => {
      // Si el navegador exige otro toque, los controles nativos permanecen visibles
    });
  }, [isPlaying]);

  if (isPlaying) {
    return (
      <video
        ref={videoRef}
        src={src}
        poster={normalizedPoster || undefined}
        aria-label={title}
        controls
        playsInline
        preload="auto"
        className={className}
      />
    );
  }

  const metadataPreviewSrc = src.includes("#") ? src : `${src}#t=0.1`;

  return (
    <div ref={wrapperRef} className="relative w-full h-full bg-[#4a3728]/10">
      <button
        type="button"
        onClick={() => setIsPlaying(true)}
        aria-label={`Reproducir video: ${title}`}
        className="relative w-full h-full flex items-center justify-center cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7a8c35]"
      >
        {normalizedPoster ? (
          <img
            src={normalizedPoster}
            alt={title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-contain bg-[#4a3728]/10 transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : isNearViewport ? (
          <video
            src={metadataPreviewSrc}
            aria-hidden="true"
            muted
            playsInline
            preload="metadata"
            tabIndex={-1}
            className="w-full h-full object-contain pointer-events-none"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#f5f2e8]/60 to-[#4a3728]/15" />
        )}

        <span
          aria-hidden="true"
          className="absolute inset-0 bg-black/15 group-hover:bg-black/25 transition-colors flex items-center justify-center"
        >
          <span className="w-14 h-14 rounded-full bg-[#4a3728]/85 group-hover:bg-[#7a8c35] text-[#f5f2e8] flex items-center justify-center shadow-lg transition-all duration-300 group-hover:scale-110">
            <Play className="w-6 h-6 ml-0.5 fill-current" />
          </span>
        </span>
      </button>
    </div>
  );
}
