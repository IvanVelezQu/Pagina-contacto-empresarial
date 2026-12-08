import { useState } from "react";
import { Leaf, Menu, X } from "lucide-react";
import { scrollToSection } from "../../utils/navigation";

const NAV_LINKS = [
  { id: "about", label: "Sobre mí", highlight: false },
  { id: "portfolio", label: "Portafolio", highlight: false },
  { id: "services", label: "Servicios", highlight: false },
  { id: "brands", label: "Marcas", highlight: false },
  { id: "blog", label: "Blog & Podcast", highlight: false },
  { id: "contact", label: "Contacto", highlight: true },
] as const;

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav className="fixed w-full z-50 bg-[#f5f2e8]/90 backdrop-blur-md border-b border-[#4a3728]/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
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
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => scrollToSection(e, link.id)}
                className={
                  link.highlight
                    ? "text-sm font-bold text-[#c4616a] hover:text-[#c4616a]/80 transition-colors"
                    : "text-sm font-medium text-[#4a3728]/70 hover:text-[#7a8c35] transition-colors"
                }
              >
                {link.label}
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
            className="md:hidden p-2 rounded-lg text-[#4a3728] hover:bg-[#d4e8a0]/40 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden pb-5 pt-2 border-t border-[#4a3728]/10 flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  scrollToSection(e, link.id);
                  setMobileMenuOpen(false);
                }}
                className={
                  link.highlight
                    ? "px-3 py-2.5 rounded-lg text-sm font-bold text-[#c4616a] hover:bg-[#c4616a]/10 transition-colors"
                    : "px-3 py-2.5 rounded-lg text-sm font-medium text-[#4a3728]/85 hover:bg-[#d4e8a0]/35 transition-colors"
                }
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
