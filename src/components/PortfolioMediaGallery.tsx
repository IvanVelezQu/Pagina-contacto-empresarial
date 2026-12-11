import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Maximize2, Play, Volume2, X } from "lucide-react";
import { normalizePortfolioItem } from "../data/defaultSiteContent";
import { useMediaPreferences } from "../hooks/useMediaPreferences";
import type { PortfolioItem } from "../types/siteContent";
import { getAspectRatioClass } from "../utils/aspectRatio";

interface PortfolioMediaGalleryProps {
  item: PortfolioItem;
  categoryLabel?: string;
  isLoading?: boolean;
}

const SWIPE_THRESHOLD_PX = 40;

export default function PortfolioMediaGallery({
  item,
  categoryLabel,
  isLoading = false,
}: PortfolioMediaGalleryProps) {
  const mediaItems = useMemo(() => {
    const normalized = normalizePortfolioItem(item);
    return normalized.mediaItems ?? [];
  }, [item]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [modalIndex, setModalIndex] = useState<number | null>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === "undefined" ? true : document.visibilityState === "visible",
  );

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const didSwipeRef = useRef(false);

  const { prefersReducedMotion, saveData } = useMediaPreferences();
  const isPowerOrDataConstrained = prefersReducedMotion || saveData;

  const total = mediaItems.length;
  const safeIndex = total > 0 ? Math.min(activeIndex, total - 1) : 0;
  const activeMedia = mediaItems[safeIndex] ?? null;
  const isModalOpen = modalIndex !== null;
  const activeModalMedia = isModalOpen && total > 0 ? (mediaItems[modalIndex] ?? null) : null;

  useEffect(() => {
    if (activeIndex >= total && total > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, total]);

  useEffect(() => {
    videoRefs.current.length = total;
  }, [total]);

  // 1. Proximidad al viewport para carga diferida de videos
  useEffect(() => {
    if (isNearViewport) return;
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
      { rootMargin: "250px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isNearViewport]);

  // 2. Visibilidad en pantalla para reproducir solo cuando está visible
  useEffect(() => {
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.5 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // 3. Visibilidad de pestaña del navegador
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(document.visibilityState === "visible");
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  const canAutoPlayActiveVideo =
    !isLoading &&
    activeMedia?.type === "video" &&
    isInView &&
    isTabVisible &&
    !isModalOpen &&
    !isPowerOrDataConstrained;

  const canAutoPlayRef = useRef(canAutoPlayActiveVideo);
  canAutoPlayRef.current = canAutoPlayActiveVideo;

  // 4. Pausar todos los videos inactivos y reproducir únicamente el slide activo si aplica
  useEffect(() => {
    videoRefs.current.forEach((el, idx) => {
      if (!el) return;
      if (idx !== safeIndex || !canAutoPlayActiveVideo) {
        if (!el.paused) {
          el.pause();
        }
        return;
      }

      el.defaultMuted = true;
      el.muted = true;
      void el.play().catch(() => {});
    });
  }, [safeIndex, canAutoPlayActiveVideo, total]);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      if (total <= 1) return;
      const wrapped = ((nextIdx % total) + total) % total;
      setActiveIndex(wrapped);
    },
    [total],
  );

  const openModalAt = useCallback(
    (idx: number) => {
      if (total === 0) return;
      videoRefs.current.forEach((el) => {
        if (el && !el.paused) {
          el.pause();
        }
      });
      setModalIndex(idx);
    },
    [total],
  );

  const closeModal = useCallback(() => {
    setModalIndex(null);
  }, []);

  const navigateModal = useCallback(
    (direction: -1 | 1) => {
      if (total <= 1 || modalIndex === null) return;
      const next = (modalIndex + direction + total) % total;
      setModalIndex(next);
      setActiveIndex(next);
    },
    [total, modalIndex],
  );

  // 5. Bloqueo de scroll y teclado en el Lightbox
  useEffect(() => {
    if (!isModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModal();
      } else if (event.key === "ArrowLeft") {
        navigateModal(-1);
      } else if (event.key === "ArrowRight") {
        navigateModal(1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen, closeModal, navigateModal]);

  // Reproducir video con audio al abrir o cambiar slide en el Lightbox
  useEffect(() => {
    if (!isModalOpen || activeModalMedia?.type !== "video") return;
    const modalEl = modalVideoRef.current;
    if (!modalEl) return;
    modalEl.muted = false;
    void modalEl.play().catch(() => {});
  }, [isModalOpen, activeModalMedia]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    didSwipeRef.current = false;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent, inModal = false) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || total <= 1) return;

    const touch = e.changedTouches[0];
    if (!touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.2) {
      didSwipeRef.current = true;
      const direction = dx < 0 ? 1 : -1;
      if (inModal) {
        navigateModal(direction);
      } else {
        goToSlide(safeIndex + direction);
      }
    }
  };

  const aspectClass = getAspectRatioClass(
    activeMedia?.aspectRatio ?? item.aspectRatio,
    "aspect-[9/16]",
  );

  return (
    <div
      ref={wrapperRef}
      className={`relative w-full overflow-hidden bg-[#4a3728]/5 transition-all duration-300 ${aspectClass}`}
    >
      {isLoading || !activeMedia ? (
        <div className="w-full h-full bg-[#4a3728]/10 animate-pulse" />
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (didSwipeRef.current) {
              didSwipeRef.current = false;
              return;
            }
            openModalAt(safeIndex);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openModalAt(safeIndex);
            }
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={(e) => handleTouchEnd(e, false)}
          aria-label={
            activeMedia.type === "video"
              ? `Ver video completo con audio: ${item.title}`
              : `Ampliar fotografía: ${activeMedia.alt || item.title}`
          }
          className="relative w-full h-full cursor-pointer group/media focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7a8c35]"
        >
          {/* Pista deslizante de la galería */}
          <div
            className="flex w-full h-full transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${safeIndex * 100}%)` }}
          >
            {mediaItems.map((media, idx) => {
              const isSlideActive = idx === safeIndex;
              const isAdjacent = Math.abs(idx - safeIndex) <= 1;
              const poster = media.posterUrl?.trim() || "";
              const shouldMountVideo =
                media.type === "video" &&
                isNearViewport &&
                (isSlideActive || isAdjacent) &&
                (!isPowerOrDataConstrained || !poster);

              return (
                <div
                  key={media.id}
                  className="w-full h-full flex-shrink-0 relative overflow-hidden bg-[#4a3728]/10"
                >
                  {media.type === "video" ? (
                    shouldMountVideo ? (
                      <video
                        ref={(el) => {
                          videoRefs.current[idx] = el;
                          if (el) {
                            el.defaultMuted = true;
                            el.muted = true;
                          }
                        }}
                        src={media.url}
                        poster={poster || undefined}
                        aria-label={media.alt || item.title}
                        preload={
                          isSlideActive && isInView && !isPowerOrDataConstrained
                            ? "auto"
                            : "metadata"
                        }
                        loop
                        muted
                        playsInline
                        disablePictureInPicture
                        disableRemotePlayback
                        onLoadedData={(e) => {
                          if (
                            idx === safeIndex &&
                            canAutoPlayRef.current &&
                            e.currentTarget.paused
                          ) {
                            void e.currentTarget.play().catch(() => {});
                          }
                        }}
                        className="w-full h-full object-cover"
                      />
                    ) : poster ? (
                      <img
                        src={poster}
                        alt={media.alt || item.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover/media:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#f5f2e8]/60 to-[#4a3728]/15" />
                    )
                  ) : (
                    <img
                      src={media.url}
                      alt={media.alt || item.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover/media:scale-105"
                    />
                  )}

                  {media.type === "video" && isPowerOrDataConstrained && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-black/15 flex items-center justify-center"
                    >
                      <span className="w-14 h-14 rounded-full bg-[#4a3728]/85 text-[#f5f2e8] flex items-center justify-center shadow-lg">
                        <Play className="w-6 h-6 ml-0.5 fill-current" />
                      </span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Insignias superiores derecha: contador 1/N e indicador de acción */}
          <div className="pointer-events-none absolute top-3 right-3 z-10 flex items-center gap-1.5">
            {total > 1 && (
              <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-[#f5f2e8] text-xs font-medium shadow-sm">
                {safeIndex + 1} / {total}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#4a3728]/75 backdrop-blur-sm text-[#f5f2e8] text-xs font-medium shadow-md transition-transform duration-300 group-hover/media:scale-105">
              {activeMedia.type === "video" ? (
                isPowerOrDataConstrained ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-[#d4e8a0]" aria-hidden="true" />
                    <span>Reproducir</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#d4e8a0]" aria-hidden="true" />
                    <span>Con audio</span>
                  </>
                )
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-[#d4e8a0]" aria-hidden="true" />
              )}
            </span>
          </div>

          {/* Flechas e indicadores cuando el panel tiene 2 o más elementos */}
          {total > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goToSlide(safeIndex - 1);
                }}
                aria-label="Elemento anterior de la galería"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-full bg-white/85 hover:bg-white text-[#4a3728] shadow-md transition-all opacity-90 sm:opacity-0 sm:group-hover/media:opacity-100 focus:opacity-100 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goToSlide(safeIndex + 1);
                }}
                aria-label="Siguiente elemento de la galería"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-full bg-white/85 hover:bg-white text-[#4a3728] shadow-md transition-all opacity-90 sm:opacity-0 sm:group-hover/media:opacity-100 focus:opacity-100 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div
                className="absolute bottom-3 left-0 right-0 z-20 flex justify-center gap-1.5 px-3"
                onClick={(e) => e.stopPropagation()}
              >
                {mediaItems.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveIndex(idx);
                    }}
                    aria-label={`Ver elemento ${idx + 1} de ${total}`}
                    aria-current={idx === safeIndex ? "true" : undefined}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer shadow-xs ${
                      idx === safeIndex
                        ? "w-6 bg-white"
                        : "w-1.5 bg-white/60 hover:bg-white/90"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {categoryLabel && (
        <span className="pointer-events-none absolute top-3 left-3 z-10 px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm text-xs font-medium text-[#7a8c35]">
          {categoryLabel}
        </span>
      )}

      {/* Lightbox en portal con proporción completa original (object-contain) y navegación de galería */}
      {isModalOpen &&
        activeModalMedia &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={item.title}
            onClick={closeModal}
            onTouchStart={handleTouchStart}
            onTouchEnd={(e) => handleTouchEnd(e, true)}
          >
            <div
              className="relative flex flex-col items-center max-w-[94vw]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex items-center justify-between gap-4 mb-3 px-1 text-[#f5f2e8]">
                <div className="min-w-0">
                  <p className="font-['Fraunces',_serif] text-base sm:text-lg font-semibold truncate">
                    {item.title}
                  </p>
                  {total > 1 && (
                    <p className="text-xs text-[#f5f2e8]/65">
                      {(modalIndex ?? 0) + 1} de {total}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Cerrar vista ampliada"
                  className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-[#f5f2e8] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative flex items-center justify-center">
                {total > 1 && (
                  <button
                    type="button"
                    onClick={() => navigateModal(-1)}
                    aria-label="Anterior en la galería"
                    className="hidden sm:flex items-center justify-center mr-3 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-[#f5f2e8] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                )}

                {activeModalMedia.type === "video" ? (
                  <video
                    ref={modalVideoRef}
                    key={activeModalMedia.id}
                    src={activeModalMedia.url}
                    poster={activeModalMedia.posterUrl?.trim() || undefined}
                    controls
                    playsInline
                    preload="auto"
                    className="max-h-[82vh] w-auto max-w-[92vw] object-contain rounded-2xl shadow-2xl bg-black"
                  />
                ) : (
                  <img
                    key={activeModalMedia.id}
                    src={activeModalMedia.url}
                    alt={activeModalMedia.alt || item.title}
                    className="max-h-[82vh] w-auto max-w-[92vw] object-contain rounded-2xl shadow-2xl"
                  />
                )}

                {total > 1 && (
                  <button
                    type="button"
                    onClick={() => navigateModal(1)}
                    aria-label="Siguiente en la galería"
                    className="hidden sm:flex items-center justify-center ml-3 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-[#f5f2e8] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                )}
              </div>

              {total > 1 && (
                <div className="flex sm:hidden items-center gap-4 mt-3">
                  <button
                    type="button"
                    onClick={() => navigateModal(-1)}
                    aria-label="Anterior en la galería"
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-[#f5f2e8] text-xs font-medium cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateModal(1)}
                    aria-label="Siguiente en la galería"
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-[#f5f2e8] text-xs font-medium cursor-pointer"
                  >
                    Siguiente
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
