import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Play, Volume2, X } from "lucide-react";
import { fetchHeroVideos, type HeroVideo } from "../data/heroVideos";
import { useMediaPreferences } from "../hooks/useMediaPreferences";
import { getHeroFrameClasses } from "../utils/aspectRatio";

const AUTO_ADVANCE_MS = 12_000;

export default function HeroVideoCarousel() {
  const [videos, setVideos] = useState<HeroVideo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentVideo, setCurrentVideo] = useState(0);
  const [modalVideoIndex, setModalVideoIndex] = useState<number | null>(null);
  const [isInView, setIsInView] = useState(true);
  const [hasEnteredView, setHasEnteredView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === "undefined" ? true : document.visibilityState === "visible",
  );
  const [activeSlideReady, setActiveSlideReady] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);
  const prevSlideRef = useRef<number>(-1);

  const { prefersReducedMotion, saveData } = useMediaPreferences();

  const isModalOpen = modalVideoIndex !== null;
  const activeModalVideo = isModalOpen ? (videos[modalVideoIndex] ?? null) : null;
  const canAutoPlay =
    !isLoading &&
    videos.length > 0 &&
    isInView &&
    isTabVisible &&
    !isModalOpen &&
    !prefersReducedMotion &&
    !saveData;

  const canAutoPlayRef = useRef(canAutoPlay);
  canAutoPlayRef.current = canAutoPlay;

  // 1. Cargar lista desde /api/videos antes de montar <video src>, evitando doble descarga
  useEffect(() => {
    const controller = new AbortController();

    const loadHeroVideos = async () => {
      const result = await fetchHeroVideos(controller.signal);
      if (!controller.signal.aborted) {
        setVideos(result.videos);
        setCurrentVideo(0);
        setIsLoading(false);
      }
    };

    void loadHeroVideos();
    return () => controller.abort();
  }, []);

  // Limpiar referencias obsoletas si cambia la cantidad de videos
  useEffect(() => {
    videoRefs.current.length = videos.length;
  }, [videos.length]);

  // 2. Observar visibilidad en viewport para pausar decodificación fuera de pantalla
  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const visible = entry.isIntersecting;
        setIsInView(visible);
        if (visible) {
          setHasEnteredView(true);
        }
      },
      { threshold: 0.25, rootMargin: "80px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // 3. Pausar cuando el usuario cambia de pestaña o minimiza el navegador
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(document.visibilityState === "visible");
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  // Reiniciar estado de carga del slide activo al cambiar de video
  useEffect(() => {
    const activeEl = videoRefs.current[currentVideo];
    setActiveSlideReady(Boolean(activeEl && activeEl.readyState >= 2));
  }, [currentVideo, videos]);

  // 4. Reproducción exclusiva: solo el slide activo reproduce; todos los demás se pausan
  useEffect(() => {
    const slideChanged = prevSlideRef.current !== currentVideo;
    prevSlideRef.current = currentVideo;

    videoRefs.current.forEach((el, idx) => {
      if (!el) return;

      if (idx !== currentVideo) {
        if (!el.paused) {
          el.pause();
        }
        return;
      }

      // Garantizar muted en propiedad DOM para autoplay inline confiable en iOS Safari
      el.defaultMuted = true;
      el.muted = true;

      if (canAutoPlay) {
        if (slideChanged && el.readyState >= 1) {
          try {
            el.currentTime = 0;
          } catch {
            // Ignorar si el navegador aún no permite seek
          }
        }
        void el.play().catch(() => {
          // Ignorar bloqueo de autoplay (ej. Modo Bajo Consumo en iOS)
        });
      } else if (!el.paused) {
        el.pause();
      }
    });
  }, [currentVideo, canAutoPlay, videos]);

  // 5. Temporizador con reinicio limpio tras interacción manual o cierre del modal
  useEffect(() => {
    if (videos.length <= 1 || !canAutoPlay) return;
    const timer = window.setTimeout(() => {
      setCurrentVideo((prev) => (prev + 1) % videos.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [currentVideo, videos.length, canAutoPlay]);

  const pauseAllBackgroundVideos = useCallback(() => {
    videoRefs.current.forEach((el) => {
      if (el && !el.paused) {
        el.pause();
      }
    });
  }, []);

  const openModal = useCallback(
    (index: number) => {
      if (videos.length === 0) return;
      pauseAllBackgroundVideos();
      setModalVideoIndex(index);
    },
    [videos.length, pauseAllBackgroundVideos],
  );

  const closeModal = useCallback(() => {
    setModalVideoIndex(null);
  }, []);

  const navigateModalVideo = useCallback(
    (direction: -1 | 1) => {
      if (videos.length <= 1 || modalVideoIndex === null) return;
      const next = (modalVideoIndex + direction + videos.length) % videos.length;
      setModalVideoIndex(next);
      setCurrentVideo(next);
    },
    [videos.length, modalVideoIndex],
  );

  // 6. Bloquear scroll del body y habilitar teclado mientras el modal está abierto
  useEffect(() => {
    if (!isModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModal();
      } else if (event.key === "ArrowLeft") {
        navigateModalVideo(-1);
      } else if (event.key === "ArrowRight") {
        navigateModalVideo(1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen, closeModal, navigateModalVideo]);

  // Intentar iniciar reproducción con audio en el modal de forma segura
  useEffect(() => {
    if (!isModalOpen || !activeModalVideo) return;
    const modalEl = modalVideoRef.current;
    if (!modalEl) return;
    modalEl.muted = false;
    void modalEl.play().catch(() => {
      // Si el navegador bloquea reproducción con audio, los controles nativos quedan disponibles
    });
  }, [isModalOpen, activeModalVideo]);

  const nextVideoIndex = videos.length > 1 ? (currentVideo + 1) % videos.length : -1;
  const isPowerOrDataConstrained = prefersReducedMotion || saveData;
  const activeHeroVideo = videos[currentVideo] ?? null;
  const heroFrameClasses = getHeroFrameClasses(activeHeroVideo?.aspectRatio);

  return (
    <div ref={containerRef}>
      <p className="relative z-20 text-sm sm:text-base font-medium text-[#4a3728]/85 mb-8">
        Algunas historias que he tenido el privilegio de contar:
      </p>
      <div className={`relative transition-all duration-500 ${heroFrameClasses}`}>
        <div className="absolute inset-0 bg-[#d4e8a0] rounded-[2rem] transform rotate-3 scale-105 transition-transform duration-500 hover:rotate-6"></div>

        <div
          onClick={() => openModal(currentVideo)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openModal(currentVideo);
            }
          }}
          aria-label="Abrir video completo con audio"
          className="relative rounded-[2rem] overflow-hidden w-full h-full shadow-xl z-10 bg-[#4a3728]/10 cursor-pointer group"
        >
          {isLoading || videos.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#f5f2e8] via-[#d4e8a0]/30 to-[#4a3728]/10 animate-pulse">
              <div className="w-14 h-14 rounded-full bg-[#4a3728]/15 flex items-center justify-center">
                <Play className="w-6 h-6 text-[#4a3728]/45 ml-0.5" aria-hidden="true" />
              </div>
            </div>
          ) : (
            <div
              className="flex h-full transition-transform duration-700 ease-in-out"
              style={{ transform: `translateX(-${currentVideo * 100}%)` }}
            >
              {videos.map((vid, idx) => {
                const isActive = idx === currentVideo;
                const isNext = idx === nextVideoIndex;
                // Solo asignamos src al video activo y (cuando el activo ya cargó) metadatos del siguiente
                const shouldAttachSrc =
                  (isActive && (isInView || hasEnteredView)) ||
                  (isNext && !isPowerOrDataConstrained && activeSlideReady && isInView);

                return (
                  <div
                    key={vid.id}
                    className="w-full h-full flex-shrink-0 relative bg-[#4a3728]/5 flex items-center justify-center"
                  >
                    {shouldAttachSrc ? (
                      <video
                        ref={(el) => {
                          videoRefs.current[idx] = el;
                          if (el) {
                            el.defaultMuted = true;
                            el.muted = true;
                          }
                        }}
                        src={vid.videoUrl}
                        poster={vid.posterUrl || undefined}
                        aria-label={vid.title}
                        preload={
                          isActive
                            ? isPowerOrDataConstrained
                              ? "metadata"
                              : "auto"
                            : "metadata"
                        }
                        loop
                        muted
                        playsInline
                        disablePictureInPicture
                        disableRemotePlayback
                        onLoadedData={(e) => {
                          if (isActive) {
                            setActiveSlideReady(true);
                            if (canAutoPlayRef.current && e.currentTarget.paused) {
                              void e.currentTarget.play().catch(() => {});
                            }
                          }
                        }}
                        className={`w-full h-full ${
                          vid.aspectRatio ? "object-cover" : "object-contain"
                        } bg-[#4a3728]/5`}
                      />
                    ) : vid.posterUrl ? (
                      <img
                        src={vid.posterUrl}
                        alt={vid.title}
                        loading="lazy"
                        decoding="async"
                        className={`w-full h-full ${
                          vid.aspectRatio ? "object-cover" : "object-contain"
                        } bg-[#4a3728]/5`}
                      />
                    ) : (
                      <div
                        aria-label={vid.title}
                        className="w-full h-full bg-gradient-to-br from-[#f5f2e8]/60 to-[#4a3728]/10"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Indicador flotante sutil para abrir el video con audio */}
          {!isLoading && videos.length > 0 && (
            <div className="pointer-events-none absolute top-4 right-4 z-20 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#4a3728]/75 backdrop-blur-sm text-[#f5f2e8] text-xs font-medium shadow-md transition-transform duration-300 group-hover:scale-105">
              {isPowerOrDataConstrained ? (
                <>
                  <Play className="w-3.5 h-3.5 text-[#d4e8a0]" aria-hidden="true" />
                  <span>Reproducir con audio</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-[#d4e8a0]" aria-hidden="true" />
                  <span>Ver completo con audio</span>
                </>
              )}
            </div>
          )}

          {/* Botón central visible si el usuario activó ahorro de datos o movimiento reducido */}
          {!isLoading && videos.length > 0 && isPowerOrDataConstrained && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <span className="w-16 h-16 rounded-full bg-[#4a3728]/80 text-[#f5f2e8] flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110">
                <Play className="w-7 h-7 ml-1 fill-current" aria-hidden="true" />
              </span>
            </div>
          )}

          {videos.length > 1 && (
            <div
              className="absolute bottom-6 left-0 right-0 flex justify-center gap-2 z-20"
              onClick={(e) => e.stopPropagation()}
            >
              {videos.map((vid, idx) => (
                <button
                  key={vid.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentVideo(idx);
                  }}
                  aria-label={`Ver ${vid.title}`}
                  aria-current={currentVideo === idx ? "true" : undefined}
                  className={`h-2 rounded-full transition-all duration-500 cursor-pointer ${
                    currentVideo === idx ? "w-8 bg-white" : "w-2 bg-white/50 hover:bg-white/80"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal Lightbox con audio activado (renderizado en portal sobre el Navbar) */}
      {isModalOpen &&
        activeModalVideo &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={activeModalVideo.title}
            onClick={closeModal}
          >
            <div
              className="relative flex flex-col items-center max-w-[94vw]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex items-center justify-between gap-4 mb-3 px-1 text-[#f5f2e8]">
                <div className="min-w-0">
                  <p className="font-['Fraunces',_serif] text-base sm:text-lg font-semibold truncate">
                    {activeModalVideo.title}
                  </p>
                  {videos.length > 1 && (
                    <p className="text-xs text-[#f5f2e8]/65">
                      Video {(modalVideoIndex ?? 0) + 1} de {videos.length}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Cerrar video"
                  className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-[#f5f2e8] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative flex items-center justify-center">
                {videos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => navigateModalVideo(-1)}
                    aria-label="Video anterior"
                    className="hidden sm:flex items-center justify-center mr-3 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-[#f5f2e8] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                )}

                <video
                  ref={modalVideoRef}
                  key={activeModalVideo.id}
                  src={activeModalVideo.videoUrl}
                  poster={activeModalVideo.posterUrl || undefined}
                  controls
                  playsInline
                  preload="auto"
                  className="max-h-[82vh] w-auto max-w-[92vw] rounded-2xl shadow-2xl bg-black"
                />

                {videos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => navigateModalVideo(1)}
                    aria-label="Siguiente video"
                    className="hidden sm:flex items-center justify-center ml-3 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-[#f5f2e8] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                )}
              </div>

              {videos.length > 1 && (
                <div className="flex sm:hidden items-center gap-4 mt-3">
                  <button
                    type="button"
                    onClick={() => navigateModalVideo(-1)}
                    aria-label="Video anterior"
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-[#f5f2e8] text-xs font-medium cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateModalVideo(1)}
                    aria-label="Siguiente video"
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
