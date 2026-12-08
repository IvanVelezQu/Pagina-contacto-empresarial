import { useSiteContent } from "../context/SiteContentContext";
import { PORTFOLIO_CATEGORY_META } from "../types/siteContent";
import PortfolioVideoCard from "../components/PortfolioVideoCard";

export default function PortfolioPage() {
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

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {content.portfolio.map((item) => (
            <article
              key={item.id}
              className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-[#4a3728]/10 p-5 flex flex-col"
            >
              <div className="relative aspect-[9/16] bg-[#4a3728]/5 rounded-xl overflow-hidden mb-5">
                {item.mediaType === "video" ? (
                  <PortfolioVideoCard
                    src={item.mediaUrl}
                    poster={item.posterUrl}
                    title={item.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={item.mediaUrl}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <span className="inline-block self-start px-3 py-1 rounded-full bg-[#d4e8a0] text-[#4a3728] text-xs font-medium mb-3">
                {PORTFOLIO_CATEGORY_META[item.category].label}
              </span>
              <h2 className="text-xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-2">
                {item.title}
              </h2>
              <p className="text-sm sm:text-base text-[#4a3728]/75 leading-relaxed">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
