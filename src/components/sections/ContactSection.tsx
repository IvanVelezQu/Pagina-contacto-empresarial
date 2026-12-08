import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Loader2, Mail, MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "../../data/defaultSiteContent";
import { useSiteContent } from "../../context/SiteContentContext";

const ContactForm = lazy(() => import("../ContactForm"));

interface ContactSectionProps {
  onOpenPrivacy: () => void;
}

export default function ContactSection({ onOpenPrivacy }: ContactSectionProps) {
  const { content } = useSiteContent();
  const whatsappUrl = buildWhatsAppUrl(content.contact);
  const [shouldLoadForm, setShouldLoadForm] = useState(
    () => typeof window !== "undefined" && window.location.hash === "#contact",
  );
  const contactSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (shouldLoadForm) return;
    const node = contactSectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShouldLoadForm(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoadForm(true);
          observer.disconnect();
        }
      },
      { rootMargin: "450px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoadForm]);

  return (
    <section id="contact" ref={contactSectionRef} className="py-20 bg-white">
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

          {shouldLoadForm ? (
            <Suspense
              fallback={
                <div className="py-12 flex items-center justify-center gap-3 text-sm text-[#4a3728]/70">
                  <Loader2 className="w-5 h-5 animate-spin text-[#7a8c35]" aria-hidden="true" />
                  <span>Cargando formulario de contacto...</span>
                </div>
              }
            >
              <ContactForm onOpenPrivacy={onOpenPrivacy} />
            </Suspense>
          ) : (
            <div className="space-y-4 min-h-[380px] animate-pulse" aria-hidden="true">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="h-12 rounded-lg bg-white/70" />
                <div className="h-12 rounded-lg bg-white/70" />
              </div>
              <div className="h-12 rounded-lg bg-white/70" />
              <div className="h-28 rounded-lg bg-white/70" />
              <div className="h-14 rounded-lg bg-[#7a8c35]/30" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
