import { ArrowRight, Sprout } from "lucide-react";
import { scrollToSection } from "../../utils/navigation";
import HeroVideoCarousel from "../HeroVideoCarousel";

export default function HeroSection() {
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

          <HeroVideoCarousel />
        </div>
      </div>
    </section>
  );
}
