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
} from "lucide-react";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { CONTACT_LIMITS, contactSchema, type ContactFormData } from "../schemas/contactSchema";
import { sendContactMessage } from "../services/contactService";
import { fetchHeroVideos, getOrderedHeroVideos, type HeroVideo } from "../data/heroVideos";
import { BRANDS } from "../data/brands";
import AdminPage from "../pages/AdminPage";

const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
  e.preventDefault();
  const targetElement = document.getElementById(targetId);
  if (targetElement) {
    targetElement.scrollIntoView({ behavior: "smooth" });
  }
};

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
              Blog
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
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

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

  useEffect(() => {
    if (videos.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentVideo((prev) => (prev + 1) % videos.length);
    }, 12000);
    return () => clearInterval(timer);
  }, [videos.length]);

  useEffect(() => {
    const activeVideo = videoRefs.current[currentVideo];
    if (activeVideo) {
      activeVideo.currentTime = 0;
    }
  }, [currentVideo]);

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

          {/* Carrusel de Videos desacoplado */}
          <div>
            <p className="relative z-20 text-sm sm:text-base font-medium text-[#4a3728]/85 mb-8">
              Algunas historias que he tenido el privilegio de contar:
            </p>
            <div className="relative">
              <div className="absolute inset-0 bg-[#d4e8a0] rounded-[2rem] transform rotate-3 scale-105 transition-transform duration-500 hover:rotate-6"></div>

              <div className="relative rounded-[2rem] overflow-hidden w-full h-[500px] shadow-xl z-10 bg-[#4a3728]/10">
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

                <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-2">
                  {videos.map((vid, idx) => (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => setCurrentVideo(idx)}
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
    </section>
  );
};

const About = () => {
  return (
    <section id="about" className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 gap-16 items-center">
          {/* Galería preparada para las fotografías definitivas de Aleja */}
          <div className="order-2 md:order-1">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl overflow-hidden shadow-md bg-[#f5f2e8] border border-[#4a3728]/10">
                <img
                  src="https://images.unsplash.com/photo-1602580349314-855019c66b63?auto=format&fit=crop&q=80&w=600"
                  alt="Aleja conectando con la naturaleza — espacio preparado para retrato editorial"
                  className="h-72 object-cover w-full"
                />
              </div>
              <div className="rounded-2xl overflow-hidden shadow-md bg-[#f5f2e8] border border-[#4a3728]/10 mt-8">
                <img
                  src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=600"
                  alt="Aleja documentando historias ambientales — espacio preparado para fotografía personal"
                  className="h-72 object-cover w-full"
                />
              </div>
            </div>
          </div>

          <div className="order-1 md:order-2">
            <h2 className="text-3xl sm:text-4xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-6">
              Sobre mí
            </h2>
            <div className="space-y-5 text-[#4a3728]/85 text-lg leading-relaxed">
              <p>
                ¡Hola! Soy Aleja. Una mujer curiosa, enamorada de la naturaleza y a la que le
                encanta aprender cosas nuevas.
              </p>
              <p>
                Estudié periodismo porque creo en el poder de las historias y durante el camino
                entendí que quería usar mi voz para visibilizar iniciativas, organizaciones y
                experiencias que generan un impacto positivo en las personas y en el planeta.
              </p>
              <p>
                Te invito a descubrir algunos de los proyectos que he tenido el privilegio de
                acompañar, para que descubras si mi forma de comunicar es lo que estás buscando 🦋
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

interface PortfolioCategory {
  id: string;
  title: string;
  description: string;
  images: { src: string; alt: string }[];
}

const PORTFOLIO_CATEGORIES: PortfolioCategory[] = [
  {
    id: "experiencias",
    title: "Experiencias",
    description:
      "Historias que nacen al vivir un lugar. Lugares, restaurantes, turismo comunitario, naturaleza y experiencias que merecen ser contadas.",
    images: [
      {
        src: "https://images.unsplash.com/photo-1602580349314-855019c66b63?auto=format&fit=crop&q=80&w=800",
        alt: "Experiencias en naturaleza y turismo comunitario",
      },
    ],
  },
  {
    id: "proyectos-con-impacto",
    title: "Proyectos con impacto",
    description:
      "Contenido para organizaciones, empresas e iniciativas que están generando un impacto positivo.",
    images: [
      {
        src: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800",
        alt: "Proyectos ambientales y sociales con impacto positivo",
      },
    ],
  },
  {
    id: "productos-servicios",
    title: "Productos / Servicios",
    description:
      "Videos que conectan productos y servicios con las personas a través de historias cercanas.",
    images: [
      {
        src: "https://images.unsplash.com/photo-1563391506244-af91a410fcc9?auto=format&fit=crop&q=80&w=800",
        alt: "Productos y servicios sostenibles contados desde la cercanía",
      },
    ],
  },
  {
    id: "fotografias",
    title: "Fotografías",
    description:
      "Galería fotográfica con mirada humana y orgánica para territorios, experiencias y marcas con propósito.",
    images: [
      {
        src: "https://images.unsplash.com/photo-1650963764655-91902eedb9bd?auto=format&fit=crop&q=80&w=600",
        alt: "Fotografía editorial de producto sostenible",
      },
      {
        src: "https://images.unsplash.com/photo-1505376191244-556f18f57eba?auto=format&fit=crop&q=80&w=600",
        alt: "Fotografía documental en entornos naturales",
      },
      {
        src: "https://images.unsplash.com/photo-1602580349314-855019c66b63?auto=format&fit=crop&q=80&w=600",
        alt: "Fotografía de paisajes y biodiversidad",
      },
    ],
  },
];

const Portfolio = () => {
  return (
    <section id="portfolio" className="py-20 bg-[#f5f2e8]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-4">
            Portafolio
          </h2>
          <p className="text-[#4a3728]/80 max-w-2xl mx-auto text-lg">
            Explora las cuatro líneas de contenido a través de las cuales acompaño a organizaciones,
            marcas y proyectos con propósito.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {PORTFOLIO_CATEGORIES.map((category) => (
            <article
              key={category.id}
              className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-[#4a3728]/10 group flex flex-col"
            >
              {category.images.length > 1 ? (
                <div className="grid grid-cols-3 gap-1 h-56 overflow-hidden bg-[#f5f2e8]">
                  {category.images.map((img, idx) => (
                    <div key={idx} className="overflow-hidden h-full">
                      <img
                        src={img.src}
                        alt={img.alt}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="relative h-56 overflow-hidden bg-[#f5f2e8]">
                  <img
                    src={category.images[0].src}
                    alt={category.images[0].alt}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
              )}

              <div className="p-7 flex flex-col flex-grow">
                <h3 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-3">
                  {category.title}
                </h3>
                <p className="text-[#4a3728]/80 leading-relaxed">{category.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

interface ServiceItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
}

const SERVICES: ServiceItem[] = [
  {
    id: "colaboraciones-redes",
    title: "Colaboraciones para redes sociales",
    description:
      "Creación de contenido para mi comunidad en donde desarrollo historias auténticas que conectan tu marca con una audiencia interesada en sostenibilidad, bienestar y experiencias con propósito.",
    imageUrl:
      "https://images.unsplash.com/photo-1563391506244-af91a410fcc9?auto=format&fit=crop&q=80&w=800",
    imageAlt: "Fotografía de producto sostenible para colaboraciones en redes sociales",
  },
  {
    id: "contenido-ugc",
    title: "Contenido UGC",
    description:
      "Videos creados exclusivamente para los canales digitales de tu marca, pensados para conectar con tu audiencia desde la cercanía.",
    imageUrl:
      "https://images.unsplash.com/photo-1650963764655-91902eedb9bd?auto=format&fit=crop&q=80&w=800",
    imageAlt: "Fotografía cercana para creación de contenido UGC",
  },
  {
    id: "cobertura-fotografica-audiovisual",
    title: "Cobertura fotográfica y audiovisual",
    description:
      "Fotografía y video para experiencias, destinos, eventos, proyectos y marcas que buscan comunicar desde una mirada humana.",
    imageUrl:
      "https://images.unsplash.com/photo-1602580349314-855019c66b63?auto=format&fit=crop&q=80&w=800",
    imageAlt: "Fotografía de naturaleza y territorios para cobertura fotográfica y audiovisual",
  },
  {
    id: "embajadora-de-marca",
    title: "Embajadora de marca",
    description:
      "Colaboraciones a largo plazo con marcas y organizaciones cuyos valores resuenan con mi propósito y mi comunidad.",
    imageUrl:
      "https://images.unsplash.com/photo-1505376191244-556f18f57eba?auto=format&fit=crop&q=80&w=800",
    imageAlt: "Fotografía editorial de moda y estilo de vida consciente para embajadora de marca",
  },
];

const Services = () => {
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
          {SERVICES.map((service) => (
            <article
              key={service.id}
              className="bg-white/5 border border-[#d4e8a0]/20 rounded-2xl overflow-hidden flex flex-col group"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-black/20">
                <img
                  src={service.imageUrl}
                  alt={service.imageAlt}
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
          {BRANDS.map((brand) => (
            <div
              key={brand.id}
              className="bg-[#f5f2e8] border border-[#4a3728]/12 rounded-xl px-4 py-5 flex items-center justify-center text-center min-h-[84px] hover:border-[#7a8c35]/50 transition-colors"
            >
              {brand.logoUrl ? (
                <img
                  src={brand.logoUrl}
                  alt={brand.name}
                  className="max-h-10 w-auto object-contain"
                />
              ) : (
                <span className="font-['Fraunces',_serif] text-xs sm:text-sm font-semibold tracking-wider text-[#4a3728]">
                  {brand.name}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const Blog = () => {
  return (
    <section id="blog" className="py-20 bg-[#f5f2e8]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-[2rem] p-8 md:p-12 shadow-sm border border-[#4a3728]/10 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-sm font-medium mb-5">
            <BookOpen className="w-4 h-4" />
            Próximamente · En construcción
          </div>
          <h2 className="text-3xl sm:text-4xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-4">
            Blog
          </h2>
          <p className="text-[#4a3728]/80 max-w-xl mx-auto text-lg leading-relaxed">
            Estoy preparando este espacio para compartir historias, crónicas y artículos sobre
            naturaleza, sostenibilidad y proyectos con impacto positivo. ¡Muy pronto estará
            disponible!
          </p>
        </div>
      </div>
    </section>
  );
};

const SILENT_SUCCESS_MESSAGE = "¡Mensaje enviado! Me pondré en contacto pronto contigo.";
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "";
const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || "573000000000";
const WHATSAPP_MESSAGE =
  "Hola Aleja. Mi nombre es (dime tu nombre). Vi tu página web y me gustaría conversar sobre una posible colaboración.";
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

const Contact = () => {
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

    // Si el campo honeypot llega relleno, simulamos éxito sin enviar petición al servidor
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
      // Los tokens de Turnstile son de un solo uso: reiniciar tras cada intento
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
              href={WHATSAPP_URL}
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

          <div className="flex space-x-6">
            <a href="#contact" onClick={(e) => scrollToSection(e, "contact")} className="hover:text-[#d4e8a0] transition-colors">
              <span className="sr-only">Instagram</span>
              <Instagram className="w-6 h-6" />
            </a>
            <a href="#contact" onClick={(e) => scrollToSection(e, "contact")} className="hover:text-[#d4e8a0] transition-colors">
              <span className="sr-only">LinkedIn</span>
              <Linkedin className="w-6 h-6" />
            </a>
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
          {PORTFOLIO_CATEGORIES.map((category) => (
            <article
              key={category.id}
              className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-[#4a3728]/10 p-6 flex flex-col"
            >
              <div className="aspect-video bg-[#4a3728]/5 rounded-xl overflow-hidden mb-6">
                <img
                  src={category.images[0].src}
                  alt={category.images[0].alt}
                  className="w-full h-full object-cover"
                />
              </div>
              <h2 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-3">
                {category.title}
              </h2>
              <p className="text-[#4a3728]/75 leading-relaxed">{category.description}</p>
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
    return <PortfolioPage />;
  }

  return (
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
  );
}
