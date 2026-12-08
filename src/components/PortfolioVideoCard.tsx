import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Play, Volume2, X } from "lucide-react";
import { useMediaPreferences } from "../hooks/useMediaPreferences";

interface PortfolioVideoCardProps {
  src: string;
  poster?: string;
  title: string;
  className?: string;
}

/**
 * Reproductor vertical 9:16 para tarjetas del Portafolio:
 * - No descarga bytes de video hasta estar a <=250px del viewport.
 * - Reproduce automáticamente (en silencio e inline) al entrar en la zona visible (>=55%)
 *   y se pausa en cuanto sale del viewport o se oculta la pestaña.
 * - Respeta ahorro de datos (saveData/2G) y prefers-reduced-motion.
 * - Al hacer clic abre un Lightbox en portal con audio activado y controles completos.
 */
export default function PortfolioVideoCard({
  src,
  poster,
  title,
  className = "w-full h-full object-cover",
}: PortfolioVideoCardProps) {
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === "undefined" ? true : document.visibilityState === "visible",
  );

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);

  const { prefersReducedMotion, saveData } = useMediaPreferences();
  const isPowerOrDataConstrained = prefersReducedMotion || saveData;
  const normalizedPoster = poster?.trim() || "";

  const canAutoPlay =
    isInView && isTabVisible && !isModalOpen && !isPowerOrDataConstrained;
  const canAutoPlayRef = useRef(canAutoPlay);
  canAutoPlayRef.current = canAutoPlay;

  // 1. Observador de proximidad: solo monta el <video src> cuando se acerca al viewport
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

  // 2. Observador de visibilidad real: reproduce al entrar (>=55%) y pausa al salir
  useEffect(() => {
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.55 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // 3. Pausar si la pestaña pasa a segundo plano
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(document.visibilityState === "visible");
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  // 4. Sincronizar play/pause de la tarjeta con visibilidad y modal
  useEffect(() => {
    const el = previewVideoRef.current;
    if (!el) return;

    el.defaultMuted = true;
    el.muted = true;

    if (canAutoPlay) {
      void el.play().catch(() => {
        // Ignorar si el navegador bloquea autoplay (ej. Modo Bajo Consumo en iOS)
      });
    } else if (!el.paused) {
      el.pause();
    }
  }, [canAutoPlay, isNearViewport, src]);

  const openModal = useCallback(() => {
    const el = previewVideoRef.current;
    if (el && !el.paused) {
      el.pause();
    }
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  // Bloquear scroll del body y cerrar con Escape mientras el modal está abierto
  useEffect(() => {
    if (!isModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen, closeModal]);

  // Iniciar reproducción con audio al abrir el modal
  useEffect(() => {
    if (!isModalOpen) return;
    const modalEl = modalVideoRef.current;
    if (!modalEl) return;
    modalEl.muted = false;
    void modalEl.play().catch(() => {
      // Si el navegador exige un toque extra para audio, los controles nativos quedan listos
    });
  }, [isModalOpen]);

  const shouldRenderVideo =
    isNearViewport && (!isPowerOrDataConstrained || !normalizedPoster);

  return (
    <div ref={wrapperRef} className="relative w-full h-full bg-[#4a3728]/10">
      <div
        role="button"
        tabIndex={0}
        onClick={openModal}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openModal();
          }
        }}
        aria-label={`Ver video completo con audio: ${title}`}
        className="relative w-full h-full cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7a8c35]"
      >
        {shouldRenderVideo ? (
          <video
            ref={(el) => {
              previewVideoRef.current = el;
              if (el) {
                el.defaultMuted = true;
                el.muted = true;
              }
            }}
            src={src}
            poster={normalizedPoster || undefined}
            aria-label={title}
            preload={isInView && !isPowerOrDataConstrained ? "auto" : "metadata"}
            loop
            muted
            playsInline
            disablePictureInPicture
            disableRemotePlayback
            onLoadedData={(e) => {
              if (canAutoPlayRef.current && e.currentTarget.paused) {
                void e.currentTarget.play().catch(() => {});
              }
            }}
            className={className}
          />
        ) : normalizedPoster ? (
          <img
            src={normalizedPoster}
            alt={title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#f5f2e8]/60 to-[#4a3728]/15" />
        )}

        {/* Indicador flotante sutil para abrir con audio */}
        <div className="pointer-events-none absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#4a3728]/75 backdrop-blur-sm text-[#f5f2e8] text-xs font-medium shadow-md transition-transform duration-300 group-hover:scale-105">
          {isPowerOrDataConstrained ? (
            <>
              <Play className="w-3.5 h-3.5 text-[#d4e8a0]" aria-hidden="true" />
              <span>Reproducir</span>
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5 text-[#d4e8a0]" aria-hidden="true" />
              <span>Con audio</span>
            </>
          )}
        </div>

        {/* Botón Play central solo cuando ahorro de datos o movimiento reducido impide autoplay */}
        {isPowerOrDataConstrained && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-black/15 flex items-center justify-center"
          >
            <span className="w-14 h-14 rounded-full bg-[#4a3728]/85 text-[#f5f2e8] flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110">
              <Play className="w-6 h-6 ml-0.5 fill-current" />
            </span>
          </span>
        )}
      </div>

      {/* Modal Lightbox con audio activado */}
      {isModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={closeModal}
          >
            <div
              className="relative flex flex-col items-center max-w-[94vw]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex items-center justify-between gap-4 mb-3 px-1 text-[#f5f2e8]">
                <p className="font-['Fraunces',_serif] text-base sm:text-lg font-semibold truncate">
                  {title}
                </p>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Cerrar video"
                  className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-[#f5f2e8] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <video
                ref={modalVideoRef}
                src={src}
                poster={normalizedPoster || undefined}
                controls
                playsInline
                preload="auto"
                className="max-h-[82vh] w-auto max-w-[92vw] rounded-2xl shadow-2xl bg-black"
              />
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
