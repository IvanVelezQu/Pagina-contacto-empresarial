import { useEffect, useRef, useState } from "react";
import {
  Leaf,
  Mail,
  ArrowRight,
  Instagram,
  Linkedin,
  CheckCircle2,
  Sprout,
  AlertCircle,
  Loader2,
  MessageCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Volume2,
  X,
  Headphones,
  ExternalLink,
} from "lucide-react";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { CONTACT_LIMITS, contactSchema, type ContactFormData } from "../schemas/contactSchema";
import { sendContactMessage } from "../services/contactService";
import { fetchHeroVideos, getOrderedHeroVideos, type HeroVideo } from "../data/heroVideos";
import { buildWhatsAppUrl } from "../data/defaultSiteContent";
import { SiteContentProvider, useSiteContent } from "../context/SiteContentContext";
import {
  PORTFOLIO_CATEGORY_META,
  PORTFOLIO_CATEGORY_ORDER,
  type PortfolioCategoryId,
} from "../types/siteContent";
import AdminPage from "../pages/AdminPage";

const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
  e.preventDefault();
  const targetElement = document.getElementById(targetId);
  if (targetElement) {
    targetElement.scrollIntoView({ behavior: "smooth" });
  }
};

const SpotifyIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424a.623.623 0 0 1-.857.207c-2.348-1.435-5.304-1.76-8.785-.964a.623.623 0 1 1-.277-1.215c3.809-.87 7.076-.496 9.712 1.115a.624.624 0 0 1 .207.857zm1.224-2.722a.78.78 0 0 1-1.072.257c-2.687-1.652-6.785-2.131-9.965-1.166a.78.78 0 0 1-.973-.519.781.781 0 0 1 .519-.972c3.632-1.102 8.147-.568 11.234 1.328a.78.78 0 0 1 .257 1.072zm.105-2.835C14.692 8.95 9.375 8.775 6.297 9.71a.937.937 0 1 1-.543-1.793c3.532-1.072 9.404-.865 13.115 1.338a.937.937 0 0 1-.954 1.612z" />
  </svg>
);

const isHttpUrl = (url: string | undefined): url is string =>
  Boolean(url && /^https?:\/\//i.test(url.trim()));

const Navbar = () => {
  return (
    <nav className="fixed w-full z-50 bg-[#f5f2e8]/90 backdrop-blur-md border-b border-[#4a3728]/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
          >
            <Leaf className="h-6 w-6 text-[#7a8c35]" />
            <span className="font-['Fraunces',_serif] text-xl font-bold text-[#4a3728] tracking-tight">
              aleja_econsciente
            </span>
          </a>

          <div className="hidden md:flex space-x-8">
            <a
              href="#about"
              onClick={(e) => scrollToSection(e, "about")}
              className="text-sm font-medium text-[#4a3728]/70 hover:text-[#7a8c35] transition-colors"
            >
              Sobre mí
            </a>
            <a
              href="#portfolio"
              onClick={(e) => scrollToSection(e, "portfolio")}
              className="text-sm font-medium text-[#4a3728]/70 hover:text-[#7a8c35] transition-colors"
            >
              Portafolio
            </a>
            <a
              href="#services"
              onClick={(e) => scrollToSection(e, "services")}
              className="text-sm font-medium text-[#4a3728]/70 hover:text-[#7a8c35] transition-colors"
            >
              Servicios
            </a>
            <a
              href="#brands"
              onClick={(e) => scrollToSection(e, "brands")}
              className="text-sm font-medium text-[#4a3728]/70 hover:text-[#7a8c35] transition-colors"
            >
              Marcas
            </a>
            <a
              href="#blog"
              onClick={(e) => scrollToSection(e, "blog")}
              className="text-sm font-medium text-[#4a3728]/70 hover:text-[#7a8c35] transition-colors"
            >
              Blog & Podcast
            </a>
            <a
              href="#contact"
              onClick={(e) => scrollToSection(e, "contact")}
              className="text-sm font-bold text-[#c4616a] hover:text-[#c4616a]/80 transition-colors"
            >
              Contacto
            </a>
          </div>
        </div>
      </div>
    </nav>
  );
};

const Hero = () => {
  const [videos, setVideos] = useState<HeroVideo[]>(() => getOrderedHeroVideos());
  const [currentVideo, setCurrentVideo] = useState(0);
  const [modalVideoIndex, setModalVideoIndex] = useState<number | null>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  const isModalOpen = modalVideoIndex !== null;
  const activeModalVideo = isModalOpen ? videos[modalVideoIndex] ?? null : null;

  useEffect(() => {
    const controller = new AbortController();

    const loadHeroVideos = async () => {
      const result = await fetchHeroVideos(controller.signal);
      if (!controller.signal.aborted && result.videos.length > 0) {
        setVideos(result.videos);
        setCurrentVideo(0);
      }
    };

    void loadHeroVideos();
    return () => controller.abort();
  }, []);

  // Pausa el cambio automático del carrusel mientras el modal está abierto
  useEffect(() => {
    if (videos.length <= 1 || isModalOpen) return;
    const timer = setInterval(() => {
      setCurrentVideo((prev) => (prev + 1) % videos.length);
    }, 12000);
    return () => clearInterval(timer);
  }, [videos.length, isModalOpen]);

  // Pausa los videos de fondo al abrir el modal y los reanuda al cerrar
  useEffect(() => {
    if (isModalOpen) {
      videoRefs.current.forEach((el) => {
        if (el && !el.paused) {
          el.pause();
        }
      });
      return;
    }

    const activeBgVideo = videoRefs.current[currentVideo];
    if (activeBgVideo) {
      activeBgVideo.play().catch(() => {
        // Ignorar bloqueo de autoplay si el navegador lo restringe
      });
    }
  }, [isModalOpen, currentVideo]);

  useEffect(() => {
    if (isModalOpen) return;
    const activeVideo = videoRefs.current[currentVideo];
    if (activeVideo) {
      activeVideo.currentTime = 0;
    }
  }, [currentVideo, isModalOpen]);

  // Bloquear scroll del body y habilitar teclado (Escape / flechas) mientras el modal está abierto
  useEffect(() => {
    if (!isModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setModalVideoIndex(null);
      } else if (event.key === "ArrowLeft" && videos.length > 1) {
        setModalVideoIndex((prev) => {
          if (prev === null) return null;
          const next = (prev - 1 + videos.length) % videos.length;
          setCurrentVideo(next);
          return next;
        });
      } else if (event.key === "ArrowRight" && videos.length > 1) {
        setModalVideoIndex((prev) => {
          if (prev === null) return null;
          const next = (prev + 1) % videos.length;
          setCurrentVideo(next);
          return next;
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen, videos.length]);

  const closeModal = () => setModalVideoIndex(null);

  const navigateModalVideo = (direction: -1 | 1) => {
    if (videos.length <= 1) return;
    setModalVideoIndex((prev) => {
      if (prev === null) return null;
      const next = (prev + direction + videos.length) % videos.length;
      setCurrentVideo(next);
      return next;
    });
  };

  return (
    <section className="relative pt-32 pb-20 lg:pt-44 lg:pb-28 bg-[#f5f2e8] overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-sm font-medium mb-6">
              <Sprout className="w-4 h-4" />
              Creadora de Contenido Ambiental
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-['Fraunces',_serif] font-semibold text-[#4a3728] leading-tight mb-6">
              Las buenas historias también{" "}
              <span className="text-[#7a8c35] italic">cambian el mundo.</span>
            </h1>
            <p className="text-lg text-[#4a3728]/80 mb-8 max-w-lg leading-relaxed">
              Trabajo con organizaciones, marcas y proyectos que quieren comunicar su impacto a
              través de historias auténticas y cercanas.
            </p>
            <div className="flex flex-wrap gap-4">
              <a
                href="#contact"
                onClick={(e) => scrollToSection(e, "contact")}
                className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-[#f5f2e8] bg-[#7a8c35] hover:bg-[#7a8c35]/90 transition-colors"
              >
                Trabajemos juntos
                <ArrowRight className="ml-2 w-5 h-5" />
              </a>
              <a
                href="#portfolio"
                onClick={(e) => scrollToSection(e, "portfolio")}
                className="inline-flex items-center justify-center px-6 py-3 border border-[#4a3728]/20 text-base font-medium rounded-md text-[#4a3728] bg-transparent hover:bg-[#d4e8a0]/30 transition-colors"
              >
                Ver trabajos relacionados
              </a>
            </div>
          </div>

          {/* Carrusel de Videos desacoplado con apertura en Lightbox con audio */}
          <div>
            <p className="relative z-20 text-sm sm:text-base font-medium text-[#4a3728]/85 mb-8">
              Algunas historias que he tenido el privilegio de contar:
            </p>
            <div className="relative">
              <div className="absolute inset-0 bg-[#d4e8a0] rounded-[2rem] transform rotate-3 scale-105 transition-transform duration-500 hover:rotate-6"></div>

              <div
                onClick={() => setModalVideoIndex(currentVideo)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setModalVideoIndex(currentVideo);
                  }
                }}
                aria-label="Abrir video completo con audio"
                className="relative rounded-[2rem] overflow-hidden w-full h-[500px] shadow-xl z-10 bg-[#4a3728]/10 cursor-pointer group"
              >
                <div
                  className="flex h-full transition-transform duration-1000 ease-in-out"
                  style={{ transform: `translateX(-${currentVideo * 100}%)` }}
                >
                  {videos.map((vid, idx) => (
                    <video
                      key={vid.id}
                      src={vid.videoUrl}
                      poster={vid.posterUrl || undefined}
                      aria-label={vid.title}
                      className="w-full h-full object-contain flex-shrink-0 bg-[#4a3728]/5"
                      ref={(el) => {
                        videoRefs.current[idx] = el;
                      }}
                      autoPlay
                      loop
                      muted
                      playsInline
                    />
                  ))}
                </div>

                {/* Indicador flotante sutil para abrir el video con audio */}
                <div className="pointer-events-none absolute top-4 right-4 z-20 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#4a3728]/75 backdrop-blur-sm text-[#f5f2e8] text-xs font-medium shadow-md transition-transform duration-300 group-hover:scale-105">
                  <Volume2 className="w-3.5 h-3.5 text-[#d4e8a0]" aria-hidden="true" />
                  <span>Ver completo con audio</span>
                </div>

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
                      className={`h-2 rounded-full transition-all duration-500 cursor-pointer ${
                        currentVideo === idx ? "w-8 bg-white" : "w-2 bg-white/50 hover:bg-white/80"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Lightbox con audio activado */}
      {isModalOpen && activeModalVideo && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeModalVideo.title}
          onClick={closeModal}
        >
          <div
            className="relative flex flex-col items-center max-w-[94vw]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera del modal: título + botón cerrar */}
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
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-[#f5f2e8] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenedor del video + flechas discretas */}
            <div className="relative flex items-center justify-center">
              {videos.length > 1 && (
                <button
                  type="button"
                  onClick={() => navigateModalVideo(-1)}
                  aria-label="Video anterior"
                  className="hidden sm:flex items-center justify-center mr-3 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[#f5f2e8] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              <video
                key={activeModalVideo.id}
                src={activeModalVideo.videoUrl}
                poster={activeModalVideo.posterUrl || undefined}
                controls
                autoPlay
                muted={false}
                playsInline
                className="max-h-[85vh] w-auto max-w-[92vw] rounded-2xl shadow-2xl bg-black"
              />

              {videos.length > 1 && (
                <button
                  type="button"
                  onClick={() => navigateModalVideo(1)}
                  aria-label="Siguiente video"
                  className="hidden sm:flex items-center justify-center ml-3 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[#f5f2e8] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>

            {/* Navegación móvil discreta */}
            {videos.length > 1 && (
              <div className="flex sm:hidden items-center gap-4 mt-3">
                <button
                  type="button"
                  onClick={() => navigateModalVideo(-1)}
                  aria-label="Video anterior"
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#f5f2e8] text-xs font-medium cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Anterior
                </button>
                <button
                  type="button"
                  onClick={() => navigateModalVideo(1)}
                  aria-label="Siguiente video"
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#f5f2e8] text-xs font-medium cursor-pointer"
                >
                  Siguiente
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

const About = () => {
  const { content } = useSiteContent();
  const { photos, paragraphs } = content.about;
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  useEffect(() => {
    if (activePhotoIndex >= photos.length) {
      setActivePhotoIndex(0);
    }
  }, [photos.length, activePhotoIndex]);

  const activePhoto = photos[activePhotoIndex] ?? photos[0];

  return (
    <section id="about" className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 gap-16 items-center">
          {/* Galería adaptable para 1, 2 o múltiples fotografías de Aleja */}
          <div className="order-2 md:order-1">
            {photos.length === 1 && activePhoto ? (
              <div className="rounded-2xl overflow-hidden shadow-md bg-[#f5f2e8] border border-[#4a3728]/10 max-w-md mx-auto">
                <img
                  src={activePhoto.url}
                  alt={activePhoto.alt || "Aleja"}
                  className="w-full h-[420px] object-cover"
                />
              </div>
            ) : photos.length === 2 ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl overflow-hidden shadow-md bg-[#f5f2e8] border border-[#4a3728]/10">
                  <img
                    src={photos[0].url}
                    alt={photos[0].alt || "Aleja"}
                    className="h-72 object-cover w-full"
                  />
                </div>
                <div className="rounded-2xl overflow-hidden shadow-md bg-[#f5f2e8] border border-[#4a3728]/10 mt-8">
                  <img
                    src={photos[1].url}
                    alt={photos[1].alt || "Aleja"}
                    className="h-72 object-cover w-full"
                  />
                </div>
              </div>
            ) : activePhoto ? (
              <div className="space-y-4">
                <div className="relative rounded-2xl overflow-hidden shadow-md bg-[#f5f2e8] border border-[#4a3728]/10">
                  <img
                    src={activePhoto.url}
                    alt={activePhoto.alt || "Aleja"}
                    className="w-full h-80 sm:h-96 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIndex((prev) => (prev - 1 + photos.length) % photos.length)
                    }
                    aria-label="Foto anterior"
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/85 hover:bg-white text-[#4a3728] shadow-sm transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePhotoIndex((prev) => (prev + 1) % photos.length)}
                    aria-label="Siguiente foto"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/85 hover:bg-white text-[#4a3728] shadow-sm transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                  {photos.map((photo, idx) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      aria-label={`Ver fotografía ${idx + 1}`}
                      className={`rounded-xl overflow-hidden h-16 border-2 transition-all cursor-pointer ${
                        idx === activePhotoIndex
                          ? "border-[#7a8c35] opacity-100"
                          : "border-transparent opacity-65 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={photo.url}
                        alt={photo.alt || `Aleja ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="order-1 md:order-2">
            <h2 className="text-3xl sm:text-4xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-6">
              Sobre mí
            </h2>
            <div className="space-y-5 text-[#4a3728]/85 text-lg leading-relaxed">
              {paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const Portfolio = () => {
  const { content } = useSiteContent();
  const [selectedCategory, setSelectedCategory] = useState<PortfolioCategoryId | "all">("all");

  const filteredItems =
    selectedCategory === "all"
      ? content.portfolio
      : content.portfolio.filter((item) => item.category === selectedCategory);

  return (
    <section id="portfolio" className="py-20 bg-[#f5f2e8]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-4">
            Portafolio
          </h2>
          <p className="text-[#4a3728]/80 max-w-2xl mx-auto text-lg">
            Explora las cuatro líneas de contenido a través de las cuales acompaño a organizaciones,
            marcas y proyectos con propósito.
          </p>
        </div>

        {/* Filtro por las 4 categorías exactas */}
        <div className="flex flex-wrap justify-center gap-2.5 mb-8">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer ${
              selectedCategory === "all"
                ? "bg-[#7a8c35] text-[#f5f2e8]"
                : "bg-white text-[#4a3728] border border-[#4a3728]/15 hover:bg-[#d4e8a0]/40"
            }`}
          >
            Todas
          </button>
          {PORTFOLIO_CATEGORY_ORDER.map((categoryId) => (
            <button
              key={categoryId}
              type="button"
              onClick={() => setSelectedCategory(categoryId)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                selectedCategory === categoryId
                  ? "bg-[#7a8c35] text-[#f5f2e8]"
                  : "bg-white text-[#4a3728] border border-[#4a3728]/15 hover:bg-[#d4e8a0]/40"
              }`}
            >
              {PORTFOLIO_CATEGORY_META[categoryId].label}
            </button>
          ))}
        </div>

        {selectedCategory !== "all" && (
          <p className="text-center text-[#4a3728]/80 max-w-2xl mx-auto text-base mb-10">
            {PORTFOLIO_CATEGORY_META[selectedCategory].description}
          </p>
        )}

        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-[#4a3728]/10 text-[#4a3728]/70">
            Aún no hay elementos publicados en esta categoría.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-8">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-[#4a3728]/10 group flex flex-col"
              >
                <div className="relative h-60 overflow-hidden bg-[#4a3728]/5">
                  {item.mediaType === "video" ? (
                    <video
                      src={item.mediaUrl}
                      poster={item.posterUrl || undefined}
                      controls
                      muted
                      playsInline
                      className="w-full h-full object-contain bg-[#4a3728]/10"
                    />
                  ) : (
                    <img
                      src={item.mediaUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm text-xs font-medium text-[#7a8c35]">
                    {PORTFOLIO_CATEGORY_META[item.category].label}
                  </span>
                </div>

                <div className="p-7 flex flex-col flex-grow">
                  <h3 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-3">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="text-[#4a3728]/80 leading-relaxed">{item.description}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

const Services = () => {
  const { content } = useSiteContent();

  return (
    <section id="services" className="py-20 bg-[#4a3728] text-[#f5f2e8]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-['Fraunces',_serif] font-semibold mb-4">
            Servicios
          </h2>
          <p className="text-[#f5f2e8]/80 max-w-2xl mx-auto text-lg">
            Diseñamos contenidos y alianzas auténticas que reflejan la esencia de tu proyecto y
            conectan con personas conscientes.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {content.services.map((service) => (
            <article
              key={service.id}
              className="bg-white/5 border border-[#d4e8a0]/20 rounded-2xl overflow-hidden flex flex-col group"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-black/20">
                <img
                  src={service.imageUrl}
                  alt={service.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-8 flex flex-col flex-grow">
                <h3 className="text-xl sm:text-2xl font-['Fraunces',_serif] font-semibold text-[#f5f2e8] mb-3">
                  {service.title}
                </h3>
                <p className="text-[#f5f2e8]/80 leading-relaxed">{service.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

const Brands = () => {
  const { content } = useSiteContent();

  return (
    <section id="brands" className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <h2 className="text-3xl sm:text-4xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-4">
            Marcas con las que he trabajado
          </h2>
          <p className="text-[#4a3728]/75 max-w-2xl mx-auto text-base sm:text-lg">
            Empresas, organizaciones e iniciativas que han confiado en esta forma de contar
            historias.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {content.brands.map((brand) => {
            const cardInner = brand.logoUrl ? (
              <img
                src={brand.logoUrl}
                alt={brand.name}
                className="max-h-11 max-w-full w-auto object-contain"
              />
            ) : (
              <span className="font-['Fraunces',_serif] text-xs sm:text-sm font-semibold tracking-wider text-[#4a3728]">
                {brand.name}
              </span>
            );

            const cardClasses =
              "bg-[#f5f2e8] border border-[#4a3728]/12 rounded-xl px-4 py-5 flex items-center justify-center text-center min-h-[88px] hover:border-[#7a8c35]/50 transition-colors";

            if (brand.websiteUrl && /^https?:\/\//i.test(brand.websiteUrl)) {
              return (
                <a
                  key={brand.id}
                  href={brand.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={brand.name}
                  className={cardClasses}
                >
                  {cardInner}
                </a>
              );
            }

            return (
              <div key={brand.id} className={cardClasses}>
                {cardInner}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const Blog = () => {
  const { content } = useSiteContent();
  const { underConstruction, title, message } = content.blog;
  const { podcast } = content;
  const hasSpotifyLink = isHttpUrl(podcast.spotifyUrl);

  return (
    <section id="blog" className="py-20 bg-[#f5f2e8]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={
            podcast.enabled
              ? "grid md:grid-cols-2 gap-6 items-stretch"
              : "max-w-3xl mx-auto"
          }
        >
          {/* Tarjeta Podcast (Spotify) */}
          {podcast.enabled && (
            <article className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-[#4a3728]/10 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-sm font-medium mb-5">
                  <Headphones className="w-4 h-4 text-[#7a8c35]" aria-hidden="true" />
                  <span>Podcast · Spotify</span>
                </div>
                <h2 className="text-3xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-4">
                  {podcast.title}
                </h2>
                <p className="text-[#4a3728]/80 text-base sm:text-lg leading-relaxed mb-8">
                  {podcast.description}
                </p>
              </div>

              <div>
                {hasSpotifyLink ? (
                  <a
                    href={podcast.spotifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#7a8c35] hover:bg-[#7a8c35]/90 text-[#f5f2e8] font-medium text-base transition-colors"
                  >
                    <SpotifyIcon className="w-5 h-5" />
                    <span>Escuchar en Spotify</span>
                    <ExternalLink className="w-4 h-4 opacity-85" aria-hidden="true" />
                  </a>
                ) : (
                  <span
                    aria-disabled="true"
                    className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#f5f2e8] border border-[#4a3728]/15 text-[#4a3728]/60 font-medium text-base cursor-not-allowed select-none"
                  >
                    <SpotifyIcon className="w-5 h-5 text-[#7a8c35]/70" />
                    <span>Muy pronto en Spotify</span>
                  </span>
                )}
              </div>
            </article>
          )}

          {/* Tarjeta Blog */}
          <article className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-[#4a3728]/10 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-sm font-medium mb-5">
                <BookOpen className="w-4 h-4 text-[#7a8c35]" aria-hidden="true" />
                <span>
                  {underConstruction ? "Blog · En construcción" : "Historias y artículos"}
                </span>
              </div>
              <h2 className="text-3xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-4">
                {title}
              </h2>
              <p className="text-[#4a3728]/80 text-base sm:text-lg leading-relaxed">{message}</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};

const SILENT_SUCCESS_MESSAGE = "¡Mensaje enviado! Me pondré en contacto pronto contigo.";
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "";

const Contact = () => {
  const { content } = useSiteContent();
  const whatsappUrl = buildWhatsAppUrl(content.contact);

  const [submitFeedback, setSubmitFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const [turnstileError, setTurnstileError] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileInstance | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      brand: "",
      message: "",
      companyWebsite: "",
    },
  });

  const resetTurnstile = () => {
    setTurnstileToken("");
    turnstileRef.current?.reset();
  };

  const handleSilentBotSuccess = () => {
    clearErrors();
    reset();
    setTurnstileError(null);
    resetTurnstile();
    setSubmitFeedback({
      type: "success",
      message: SILENT_SUCCESS_MESSAGE,
    });
  };

  const onSubmit = async (data: ContactFormData) => {
    setSubmitFeedback(null);

    if (data.companyWebsite && data.companyWebsite.trim().length > 0) {
      handleSilentBotSuccess();
      return;
    }

    if (!turnstileToken) {
      setTurnstileError(
        "Por favor, completa la verificación de seguridad antes de enviar tu propuesta.",
      );
      return;
    }

    setTurnstileError(null);

    try {
      const result = await sendContactMessage(data, { turnstileToken });

      if (result.success) {
        reset();
        setSubmitFeedback({
          type: "success",
          message: result.message,
        });
        return;
      }

      setSubmitFeedback({
        type: "error",
        message: result.error,
      });
    } finally {
      resetTurnstile();
    }
  };

  const onInvalid = (formErrors: FieldErrors<ContactFormData>) => {
    const honeypotValue = getValues("companyWebsite");
    if (formErrors.companyWebsite || (honeypotValue && honeypotValue.trim().length > 0)) {
      handleSilentBotSuccess();
    }
  };

  const getFieldClasses = (hasError: boolean, extraClasses = "") =>
    `w-full px-4 py-3 rounded-lg border ${
      hasError
        ? "border-[#c4616a] focus:ring-[#c4616a]"
        : "border-[#4a3728]/20 focus:ring-[#7a8c35]"
    } focus:ring-2 focus:border-transparent outline-none transition-all bg-white ${extraClasses}`.trim();

  return (
    <section id="contact" className="py-20 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#f5f2e8] rounded-[2rem] p-8 md:p-12 shadow-sm border border-[#4a3728]/10">
          <div className="text-center mb-8">
            <Mail className="w-12 h-12 text-[#c4616a] mx-auto mb-4" />
            <h2 className="text-3xl sm:text-4xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-3">
              ¿Contamos una historia juntos?
            </h2>
            <p className="text-[#4a3728]/80 max-w-2xl mx-auto text-base sm:text-lg leading-relaxed">
              Si quieres que tu proyecto, producto o servicio sea contado, me encantará conocerlo y
              explorar cómo podemos trabajar juntos.
            </p>
          </div>

          {/* Botón principal de WhatsApp */}
          <div className="flex justify-center mb-10">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-lg bg-[#7a8c35] hover:bg-[#7a8c35]/90 text-[#f5f2e8] font-medium text-base shadow-sm transition-colors"
            >
              <MessageCircle className="w-5 h-5" aria-hidden="true" />
              Hablemos por WhatsApp
            </a>
          </div>

          <div className="relative flex items-center justify-center mb-8">
            <div className="w-full border-t border-[#4a3728]/15" aria-hidden="true"></div>
            <span className="px-4 bg-[#f5f2e8] text-sm font-medium text-[#4a3728]/75 whitespace-nowrap">
              ¿Prefieres escribir por correo?
            </span>
            <div className="w-full border-t border-[#4a3728]/15" aria-hidden="true"></div>
          </div>

          <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-6">
            {/* Campo honeypot oculto para atrapar bots automatizados */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="companyWebsite">Sitio web de la empresa</label>
              <input
                type="text"
                id="companyWebsite"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                {...register("companyWebsite")}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-[#4a3728] mb-2">
                  Nombre
                </label>
                <input
                  type="text"
                  id="name"
                  maxLength={CONTACT_LIMITS.nameMax}
                  aria-required="true"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "name-error" : undefined}
                  disabled={isSubmitting}
                  className={getFieldClasses(Boolean(errors.name))}
                  placeholder="Tu nombre completo"
                  {...register("name")}
                />
                {errors.name && (
                  <p id="name-error" role="alert" className="mt-1.5 text-sm text-[#c4616a]">
                    {errors.name.message}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-[#4a3728] mb-2">
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  maxLength={CONTACT_LIMITS.emailMax}
                  aria-required="true"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  disabled={isSubmitting}
                  className={getFieldClasses(Boolean(errors.email))}
                  placeholder="contacto@tuempresa.com"
                  {...register("email")}
                />
                {errors.email && (
                  <p id="email-error" role="alert" className="mt-1.5 text-sm text-[#c4616a]">
                    {errors.email.message}
                  </p>
                )}
              </div>
            </div>
            <div>
              <label htmlFor="brand" className="block text-sm font-medium text-[#4a3728] mb-2">
                Nombre de la marca / proyecto
              </label>
              <input
                type="text"
                id="brand"
                maxLength={CONTACT_LIMITS.brandMax}
                aria-required="true"
                aria-invalid={Boolean(errors.brand)}
                aria-describedby={errors.brand ? "brand-error" : undefined}
                disabled={isSubmitting}
                className={getFieldClasses(Boolean(errors.brand))}
                placeholder="Nombre de tu marca, organización o proyecto"
                {...register("brand")}
              />
              {errors.brand && (
                <p id="brand-error" role="alert" className="mt-1.5 text-sm text-[#c4616a]">
                  {errors.brand.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="message" className="block text-sm font-medium text-[#4a3728] mb-2">
                ¿Qué idea tienes en mente?
              </label>
              <textarea
                id="message"
                rows={4}
                maxLength={CONTACT_LIMITS.messageMax}
                aria-required="true"
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? "message-error" : undefined}
                disabled={isSubmitting}
                className={getFieldClasses(Boolean(errors.message), "resize-none")}
                placeholder="Cuéntame sobre tu proyecto, producto o la historia que quieres contar..."
                {...register("message")}
              ></textarea>
              {errors.message && (
                <p id="message-error" role="alert" className="mt-1.5 text-sm text-[#c4616a]">
                  {errors.message.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              {TURNSTILE_SITE_KEY ? (
                <Turnstile
                  ref={turnstileRef}
                  siteKey={TURNSTILE_SITE_KEY}
                  options={{ theme: "light", language: "es" }}
                  onSuccess={(token) => {
                    setTurnstileToken(token);
                    setTurnstileError(null);
                  }}
                  onExpire={() => {
                    setTurnstileToken("");
                    setTurnstileError(
                      "La verificación de seguridad expiró. Por favor, complétala nuevamente.",
                    );
                  }}
                  onError={() => {
                    setTurnstileToken("");
                    setTurnstileError(
                      "No se pudo completar la verificación de seguridad. Inténtalo nuevamente.",
                    );
                  }}
                />
              ) : (
                <p role="alert" className="text-sm text-[#c4616a]">
                  La verificación de seguridad no está configurada en este entorno.
                </p>
              )}
              {turnstileError && (
                <p role="alert" className="text-sm text-[#c4616a]">
                  {turnstileError}
                </p>
              )}
            </div>

            {submitFeedback && (
              <div
                role={submitFeedback.type === "success" ? "status" : "alert"}
                aria-live={submitFeedback.type === "success" ? "polite" : "assertive"}
                className={
                  submitFeedback.type === "success"
                    ? "flex items-start gap-3 p-4 rounded-lg bg-[#d4e8a0]/40 border border-[#7a8c35]/30 text-[#4a3728] text-sm"
                    : "flex items-start gap-3 p-4 rounded-lg bg-[#c4616a]/10 border border-[#c4616a]/30 text-[#4a3728] text-sm"
                }
              >
                {submitFeedback.type === "success" ? (
                  <CheckCircle2
                    className="w-5 h-5 text-[#7a8c35] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="w-5 h-5 text-[#c4616a] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <span>{submitFeedback.message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !turnstileToken}
              aria-busy={isSubmitting}
              className="w-full py-4 bg-[#7a8c35] hover:bg-[#7a8c35]/90 text-[#f5f2e8] font-medium rounded-lg transition-colors flex justify-center items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  Enviando mensaje...
                </>
              ) : (
                <>
                  Enviar mensaje
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};

const Footer = () => {
  const { content } = useSiteContent();
  const { social, podcast } = content;

  return (
    <footer className="bg-[#4a3728] text-[#f5f2e8] py-12 border-t border-black/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <Leaf className="h-6 w-6 text-[#d4e8a0]" />
            <span className="font-['Fraunces',_serif] text-xl font-bold text-[#f5f2e8] tracking-tight">
              aleja_econsciente
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            {isHttpUrl(social.instagramUrl) && (
              <a
                href={social.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Seguir en Instagram"
                aria-label="Instagram de aleja_econsciente"
                className="inline-flex items-center gap-2 text-sm text-[#f5f2e8]/90 hover:text-[#d4e8a0] transition-colors"
              >
                <Instagram className="w-5 h-5" aria-hidden="true" />
                <span>Instagram</span>
              </a>
            )}
            {isHttpUrl(social.linkedinUrl) && (
              <a
                href={social.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Conectar en LinkedIn"
                aria-label="LinkedIn de Mónica Alejandra Jiménez Ome"
                className="inline-flex items-center gap-2 text-sm text-[#f5f2e8]/90 hover:text-[#d4e8a0] transition-colors"
              >
                <Linkedin className="w-5 h-5" aria-hidden="true" />
                <span>LinkedIn</span>
              </a>
            )}
            {isHttpUrl(podcast.spotifyUrl) && (
              <a
                href={podcast.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Escuchar podcast en Spotify"
                aria-label="Podcast de aleja_econsciente en Spotify"
                className="inline-flex items-center gap-2 text-sm text-[#f5f2e8]/90 hover:text-[#d4e8a0] transition-colors"
              >
                <SpotifyIcon className="w-5 h-5" />
                <span>Spotify</span>
              </a>
            )}
          </div>
        </div>
        <div className="mt-8 pt-8 border-t border-[#f5f2e8]/10 text-center text-sm text-[#f5f2e8]/60">
          <p>
            &copy; {new Date().getFullYear()} aleja_econsciente. Vida consciente, bienestar y
            naturaleza.
          </p>
        </div>
      </div>
    </footer>
  );
};

const PortfolioPage = () => {
  const { content } = useSiteContent();

  return (
    <div className="min-h-screen bg-[#f5f2e8] text-[#4a3728] font-['Poppins',_sans-serif] p-4 md:p-12">
      <div className="max-w-6xl mx-auto">
        <header className="mb-16 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl md:text-5xl font-['Fraunces',_serif] font-bold text-[#4a3728] mb-2">
              Portafolio
            </h1>
            <p className="text-[#7a8c35] text-lg font-medium">
              Experiencias, proyectos con impacto, productos y fotografías
            </p>
          </div>
          <a
            href="/"
            className="inline-flex items-center justify-center px-6 py-3 border border-[#4a3728]/20 text-base font-medium rounded-md text-[#4a3728] hover:bg-[#d4e8a0]/30 transition-colors"
          >
            ← Volver al inicio
          </a>
        </header>

        <div className="grid md:grid-cols-2 gap-8">
          {content.portfolio.map((item) => (
            <article
              key={item.id}
              className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-[#4a3728]/10 p-6 flex flex-col"
            >
              <div className="aspect-video bg-[#4a3728]/5 rounded-xl overflow-hidden mb-6">
                {item.mediaType === "video" ? (
                  <video
                    src={item.mediaUrl}
                    poster={item.posterUrl || undefined}
                    controls
                    muted
                    playsInline
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <img
                    src={item.mediaUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <span className="inline-block self-start px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-xs font-medium mb-3">
                {PORTFOLIO_CATEGORY_META[item.category].label}
              </span>
              <h2 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-3">
                {item.title}
              </h2>
              <p className="text-[#4a3728]/75 leading-relaxed">{item.description}</p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const normalizedPath = window.location.pathname.replace(/\/+$/, "") || "/";

  if (normalizedPath === "/estudio-aleja") {
    return <AdminPage />;
  }

  if (normalizedPath === "/portafolio") {
    return (
      <SiteContentProvider>
        <PortfolioPage />
      </SiteContentProvider>
    );
  }

  return (
    <SiteContentProvider>
      <div className="min-h-screen bg-[#f5f2e8] selection:bg-[#d4e8a0] selection:text-[#4a3728] font-['Poppins',_sans-serif] text-[#4a3728]">
        <Navbar />
        <main>
          <Hero />
          <About />
          <Portfolio />
          <Services />
          <Brands />
          <Blog />
          <Contact />
        </main>
        <Footer />
      </div>
    </SiteContentProvider>
  );
}
