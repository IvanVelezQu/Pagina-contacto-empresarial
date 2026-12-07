import { useEffect, useRef, useState } from "react";
import { Leaf, Globe, Megaphone, Mail, ArrowRight, Instagram, Twitter, Linkedin, CheckCircle2, Sprout, Droplets, Recycle, AlertCircle, Loader2 } from 'lucide-react';
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { CONTACT_LIMITS, contactSchema, type ContactFormData } from "../schemas/contactSchema";
import { sendContactMessage } from "../services/contactService";

const Navbar = () => {
  // 1. NUEVA FUNCIÓN: Intercepta el clic y desliza suavemente hacia la sección indicada
  const handleScroll = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault(); // Evita el salto brusco predeterminado de HTML
    const targetElement = document.getElementById(targetId); // Busca la sección por su ID
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: 'smooth' }); // Ordena el deslizamiento suave
    }
  };

  return (
    <nav className="fixed w-full z-50 bg-[#f5f2e8]/90 backdrop-blur-md border-b border-[#4a3728]/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          
          {/* Logo (se mantiene igual, apuntando a la parte superior) */}
          <a href="#" onClick={(e) => { e.preventDefault(); window.scrollTo({top: 0, behavior: 'smooth'}); }} className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer">
            <Leaf className="h-6 w-6 text-[#7a8c35]" />
            <span className="font-['Fraunces',_serif] text-xl font-bold text-[#4a3728] tracking-tight">aleja_econsciente</span>
          </a>
          
          {/* Enlaces de navegación conectados a la nueva función */}
          <div className="hidden md:flex space-x-8">
            <a href="#about" onClick={(e) => handleScroll(e, 'about')} className="text-sm font-medium text-[#4a3728]/70 hover:text-[#7a8c35] transition-colors">Sobre Mí</a>
            <a href="/portafolio" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[#4a3728]/70 hover:text-[#7a8c35] transition-colors">Portafolio</a>
            <a href="#services" onClick={(e) => handleScroll(e, 'services')} className="text-sm font-medium text-[#4a3728]/70 hover:text-[#7a8c35] transition-colors">Servicios</a>
             <a href="/portafolio" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[#4a3728]/70 hover:text-[#7a8c35] transition-colors">Blog</a>
            <a href="#contact" onClick={(e) => handleScroll(e, 'contact')} className="text-sm font-bold text-[#c4616a] hover:text-[#c4616a]/80 transition-colors">Contacto</a>
          </div>
        </div>
      </div>
    </nav>
  );
};
const Hero = () => {
  // 1. Estado para controlar qué video se está mostrando
  const [currentVideo, setCurrentVideo] = useState(0);
  
  // (Ajuste para TypeScript) Creamos el array de referencias
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  // 2. Arreglo con los videos
  const videos = [
    "/videos/03.mov",
    "/videos/04.mov",
    "/videos/05.mov"
  ];

  // 3. Temporizador que avanza la posición del carrusel cada 12 segundos
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentVideo((prev) => (prev + 1) % videos.length);
    }, 12000); 
    return () => clearInterval(timer);
  }, [videos.length]);

  // 4. NUEVO: Rebobinar el video cada vez que pasa al frente
  useEffect(() => {
    if (videoRefs.current[currentVideo]) {
      videoRefs.current[currentVideo].currentTime = 0;
    }
  }, [currentVideo]);

  // ... (aquí sigue el return que ya tienes con tu diseño)


  return (
    <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 bg-[#f5f2e8] overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-sm font-medium mb-6">
              <Sprout className="w-4 h-4" />
              Creadora de Contenido Ambiental
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-['Fraunces',_serif] font-semibold text-[#4a3728] leading-tight mb-6">
              Dando voz a las marcas que <span className="text-[#7a8c35] italic">cuidan el planeta.</span>
            </h1>
            <p className="text-lg text-[#4a3728]/80 mb-8 max-w-lg leading-relaxed">
              Ayudo a marcas sostenibles a comunicar su impacto positivo, educar a la audiencia y crear una comunidad comprometida con el medio ambiente a través de contenido auténtico y estético.
            </p>
            <div className="flex flex-wrap gap-4">
              <a href="#contact" className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-[#f5f2e8] bg-[#7a8c35] hover:bg-[#7a8c35]/90 transition-colors">
                Trabajemos juntas
                <ArrowRight className="ml-2 w-5 h-5" />
              </a>
              <a href="#portfolio" className="inline-flex items-center justify-center px-6 py-3 border border-[#4a3728]/20 text-base font-medium rounded-md text-[#4a3728] bg-transparent hover:bg-[#d4e8a0]/30 transition-colors">
                Ver trabajos relacionados
              </a>
            </div>
          </div>
          
          {/* Nuevo Carrusel de Videos */}
          <div className="relative">
            <div className="absolute inset-0 bg-[#d4e8a0] rounded-[2rem] transform rotate-3 scale-105 transition-transform duration-500 hover:rotate-6"></div>
            
            {/* Ventana de visualización */}
            <div className="relative rounded-[2rem] overflow-hidden w-full h-[500px] shadow-xl z-10 bg-[#4a3728]/10">
              
              {/* Pista deslizante (Calcula su posición usando matemáticas basadas en el estado) */}
              <div 
                className="flex h-full transition-transform duration-1000 ease-in-out"
                style={{ transform: `translateX(-${currentVideo * 100}%)` }}
              >
                {videos.map((vid, idx) => (
                  <video 
                    key={idx}
                    src={vid} 
                    className="w-full h-full object-contain flex-shrink-0 bg-[#4a3728]/5"
                    ref={(el) => { videoRefs.current[idx] = el; }}
                    autoPlay 
                    loop 
                    muted 
                    playsInline
                  />
                ))}
              </div>
              
              {/* Puntos indicadores inferiores */}
              <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-2">
                {videos.map((_, idx) => (
                  <div 
                    key={idx} 
                    className={`h-2 rounded-full transition-all duration-500 ${currentVideo === idx ? 'w-8 bg-white' : 'w-2 bg-white/50'}`}
                  />
                ))}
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
          <div className="order-2 md:order-1">
            <div className="grid grid-cols-2 gap-4">
              <img src="https://images.unsplash.com/photo-1602580349314-855019c66b63?auto=format&fit=crop&q=80&w=600" alt="Naturaleza" className="rounded-2xl h-64 object-cover w-full shadow-md" />
              <img src="https://images.unsplash.com/photo-1563391506244-af91a410fcc9?auto=format&fit=crop&q=80&w=600" alt="Productos sostenibles" className="rounded-2xl h-64 object-cover w-full mt-8 shadow-md" />
            </div>
          </div>
          <div className="order-1 md:order-2">
            <h2 className="text-3xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-6">Mi Misión</h2>
            <p className="text-[#4a3728]/80 mb-6 text-lg leading-relaxed">
              Creo firmemente que la comunicación es la clave para la transición ecológica. Mi objetivo es traducir las prácticas sostenibles, la economía circular y la innovación ambiental en historias que resuenen, eduquen e inspiren a la acción.
            </p>
            <ul className="space-y-4">
              {[
                "Comunicación clara de valores ambientales",
                "Estética natural, minimalista y orgánica",
                "Comunidad activa de +50k personas conscientes",
                "Enfoque en greenwashing-free marketing"
              ].map((item, idx) => (
                <li key={idx} className="flex items-center text-[#4a3728]">
                  <CheckCircle2 className="w-5 h-5 text-[#c4616a] mr-3 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};

const Portfolio = () => {
  const projects = [
    {
      title: "Campaña 'Hogar Cero Residuos'",
      brand: "EcoPanda",
      image: "https://images.unsplash.com/photo-1563391506244-af91a410fcc9?auto=format&fit=crop&q=80&w=800",
      stats: "+120k visualizaciones"
    },
    {
      title: "Lanzamiento SkinCare Vegano",
      brand: "Aura Botanica",
      image: "https://images.unsplash.com/photo-1650963764655-91902eedb9bd?auto=format&fit=crop&q=80&w=800",
      stats: "Sold out en 48h"
    },
    {
      title: "Documental Moda Circular",
      brand: "ReWear",
      image: "https://images.unsplash.com/photo-1505376191244-556f18f57eba?auto=format&fit=crop&q=80&w=800",
      stats: "Premio Impacto Digital"
    }
  ];

  return (
    <section id="portfolio" className="py-20 bg-[#f5f2e8]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-4">Marcas con Propósito</h2>
          <p className="text-[#4a3728]/80 max-w-2xl mx-auto text-lg">
            He colaborado con empresas increíbles para llevar su mensaje de sostenibilidad más lejos. Estos son algunos de nuestros logros conjuntos.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {projects.map((project, idx) => (
            <div key={idx} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-[#4a3728]/10 group">
              <div className="relative h-48 overflow-hidden">
                <img src={project.image} alt={project.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-medium text-[#7a8c35]">
                  {project.brand}
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-[#4a3728] mb-2">{project.title}</h3>
                <p className="text-[#c4616a] font-medium flex items-center gap-2">
                  <Megaphone className="w-4 h-4" />
                  {project.stats}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const Services = () => {
  return (
    <section id="services" className="py-20 bg-[#4a3728] text-[#f5f2e8]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-['Fraunces',_serif] font-semibold mb-4">¿Cómo podemos colaborar?</h2>
          <p className="text-[#f5f2e8]/80 max-w-2xl mx-auto text-lg">
            Diseñamos estrategias de contenido que educan, inspiran y convierten, siempre respetando la identidad de tu marca y el planeta.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-white/5 border border-[#d4e8a0]/20 p-8 rounded-2xl">
            <Globe className="w-10 h-10 text-[#d4e8a0] mb-6" />
            <h3 className="text-xl font-bold mb-4">Campañas Integrales</h3>
            <p className="text-[#f5f2e8]/80 leading-relaxed">
              Desarrollo de campañas de concienciación multicanal. Desde la idea creativa hasta la ejecución en redes sociales.
            </p>
          </div>
          <div className="bg-white/5 border border-[#d4e8a0]/20 p-8 rounded-2xl">
            <Droplets className="w-10 h-10 text-[#d4e8a0] mb-6" />
            <h3 className="text-xl font-bold mb-4">Reseñas de Producto</h3>
            <p className="text-[#f5f2e8]/80 leading-relaxed">
              Análisis honesto y estético de productos sostenibles, destacando ingredientes, ciclo de vida y packaging.
            </p>
          </div>
          <div className="bg-white/5 border border-[#d4e8a0]/20 p-8 rounded-2xl">
            <Recycle className="w-10 h-10 text-[#d4e8a0] mb-6" />
            <h3 className="text-xl font-bold mb-4">Embajadora de Marca</h3>
            <p className="text-[#f5f2e8]/80 leading-relaxed">
              Relaciones a largo plazo para representar los valores ambientales de tu empresa frente a una audiencia fidelizada.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

const SILENT_SUCCESS_MESSAGE = "¡Mensaje enviado con éxito! Me pondré en contacto pronto.";
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "";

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
      setTurnstileError("Por favor, completa la verificación de seguridad antes de enviar tu propuesta.");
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
          <div className="text-center mb-10">
            <Mail className="w-12 h-12 text-[#c4616a] mx-auto mb-4" />
            <h2 className="text-3xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-2">Hagamos eco de tus ideas</h2>
            <p className="text-[#4a3728]/80">
              Si tu marca está cambiando el mundo, quiero ayudarte a contarlo.
            </p>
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
                <label htmlFor="name" className="block text-sm font-medium text-[#4a3728] mb-2">Tu Nombre</label>
                <input
                  type="text"
                  id="name"
                  maxLength={CONTACT_LIMITS.nameMax}
                  aria-required="true"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "name-error" : undefined}
                  disabled={isSubmitting}
                  className={getFieldClasses(Boolean(errors.name))}
                  placeholder="Iván Vélez"
                  {...register("name")}
                />
                {errors.name && (
                  <p id="name-error" role="alert" className="mt-1.5 text-sm text-[#c4616a]">
                    {errors.name.message}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-[#4a3728] mb-2">Email Profesional</label>
                <input
                  type="email"
                  id="email"
                  maxLength={CONTACT_LIMITS.emailMax}
                  aria-required="true"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  disabled={isSubmitting}
                  className={getFieldClasses(Boolean(errors.email))}
                  placeholder="ivanpapichulo@empresa.com"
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
              <label htmlFor="brand" className="block text-sm font-medium text-[#4a3728] mb-2">Nombre de la Marca / Empresa</label>
              <input
                type="text"
                id="brand"
                maxLength={CONTACT_LIMITS.brandMax}
                aria-required="true"
                aria-invalid={Boolean(errors.brand)}
                aria-describedby={errors.brand ? "brand-error" : undefined}
                disabled={isSubmitting}
                className={getFieldClasses(Boolean(errors.brand))}
                placeholder="Eco Life S.L."
                {...register("brand")}
              />
              {errors.brand && (
                <p id="brand-error" role="alert" className="mt-1.5 text-sm text-[#c4616a]">
                  {errors.brand.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="message" className="block text-sm font-medium text-[#4a3728] mb-2">¿De qué trata el proyecto?</label>
              <textarea
                id="message"
                rows={4}
                maxLength={CONTACT_LIMITS.messageMax}
                aria-required="true"
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? "message-error" : undefined}
                disabled={isSubmitting}
                className={getFieldClasses(Boolean(errors.message), "resize-none")}
                placeholder="Cuéntame sobre los valores de tu producto o campaña..."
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
                    setTurnstileError("La verificación de seguridad expiró. Por favor, complétala nuevamente.");
                  }}
                  onError={() => {
                    setTurnstileToken("");
                    setTurnstileError("No se pudo completar la verificación de seguridad. Inténtalo nuevamente.");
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
                  <CheckCircle2 className="w-5 h-5 text-[#7a8c35] shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-[#c4616a] shrink-0 mt-0.5" aria-hidden="true" />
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
                  Enviando propuesta...
                </>
              ) : (
                <>
                  Enviar Propuesta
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
            <span className="font-['Fraunces',_serif] text-xl font-bold text-[#f5f2e8] tracking-tight">aleja_econsciente</span>
          </div>
          
          <div className="flex space-x-6">
            <a href="#" className="hover:text-[#d4e8a0] transition-colors">
              <span className="sr-only">Instagram</span>
              <Instagram className="w-6 h-6" />
              
            </a>
            <a href="#" className="hover:text-[#d4e8a0] transition-colors">
              <span className="sr-only">LinkedIn</span>
              <Linkedin className="w-6 h-6" />
            </a>
          </div>
        </div>
        <div className="mt-8 pt-8 border-t border-[#f5f2e8]/10 text-center text-sm text-[#f5f2e8]/60">
          <p>&copy; {new Date().getFullYear()} aleja_econsciente. Vida consciente, bienestar y naturaleza.</p>
        </div>
      </div>
    </footer>
  );
};

const PortfolioPage = () => {
  return (
    <div className="min-h-screen bg-[#f5f2e8] text-[#4a3728] font-['Poppins',_sans-serif] p-4 md:p-12">
      <div className="max-w-6xl mx-auto">
        
        {/* Cabecera de la página */}
        <header className="mb-16 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl md:text-5xl font-['Fraunces',_serif] font-bold text-[#4a3728] mb-2">Mi Trabajo</h1>
            <p className="text-[#7a8c35] text-lg font-medium">Casos de éxito y campañas ambientales</p>
          </div>
          <a href="/" className="inline-flex items-center justify-center px-6 py-3 border border-[#4a3728]/20 text-base font-medium rounded-md text-[#4a3728] hover:bg-[#d4e8a0]/30 transition-colors">
            ← Volver al inicio
          </a>
        </header>

        {/* Rejilla para los proyectos */}
        <div className="grid md:grid-cols-2 gap-12">
          
          {/* PLANTILLA 1: Proyecto con Video */}
          <article className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-[#4a3728]/10 p-6 flex flex-col">
            <div className="aspect-[4/5] md:aspect-video bg-[#4a3728]/5 rounded-xl overflow-hidden mb-6 relative">
              {/* Nota: Aquí agregamos 'controls' para que el usuario pueda pausar/reproducir el video de tu trabajo */}
              <video src="/videos/01.mp4" className="w-full h-full object-cover" controls loop muted playsInline />
            </div>
            <h3 className="text-2xl font-bold text-[#4a3728] mb-3">Campaña de Reciclaje Creativo</h3>
            <p className="text-[#4a3728]/70 mb-6 flex-grow">
              Dirección de arte y creación de video cápsulas para redes sociales, enfocadas en educar sobre la correcta separación de residuos desde casa.
            </p>
            <div className="flex flex-wrap gap-2 mt-auto">
              <span className="px-4 py-1.5 bg-[#d4e8a0] text-[#4a3728] text-sm font-medium rounded-full">Video Reel</span>
              <span className="px-4 py-1.5 bg-[#f5f2e8] border border-[#4a3728]/20 text-[#4a3728] text-sm font-medium rounded-full">Dirección de Arte</span>
            </div>
          </article>

          {/* PLANTILLA 2: Proyecto con Fotografía */}
          <article className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-[#4a3728]/10 p-6 flex flex-col">
            <div className="aspect-[4/5] md:aspect-video bg-[#4a3728]/5 rounded-xl overflow-hidden mb-6 relative">
              <img src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800" alt="Fotografía de producto eco" className="w-full h-full object-cover" />
            </div>
            <h3 className="text-2xl font-bold text-[#4a3728] mb-3">Lanzamiento Skincare Vegano</h3>
            <p className="text-[#4a3728]/70 mb-6 flex-grow">
              Sesión fotográfica en exteriores naturales para resaltar los ingredientes orgánicos y el empaque compostable de la nueva línea de productos.
            </p>
            <div className="flex flex-wrap gap-2 mt-auto">
              <span className="px-4 py-1.5 bg-[#d4e8a0] text-[#4a3728] text-sm font-medium rounded-full">Fotografía</span>
              <span className="px-4 py-1.5 bg-[#f5f2e8] border border-[#4a3728]/20 text-[#4a3728] text-sm font-medium rounded-full">Styling</span>
            </div>
          </article>

        </div>
      </div>
    </div>
  );
};
export default function App() {
  // Leemos la URL actual de la ventana del navegador
  const currentPath = window.location.pathname;

  // Si la ruta es exactamente "/portafolio", mostramos solo el nuevo componente
  if (currentPath === "/portafolio") {
    return <PortfolioPage />;
  }

  // De lo contrario, mostramos la página de inicio normal
  return (
    <div className="min-h-screen bg-[#f5f2e8] selection:bg-[#d4e8a0] selection:text-[#4a3728] font-['Poppins',_sans-serif] text-[#4a3728]">
      <Navbar />
      <main>
        <Hero />
        <About />
        <Portfolio />
        <Services />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}