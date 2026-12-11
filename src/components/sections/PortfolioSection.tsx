import { useState } from "react";
import { useSiteContent } from "../../context/SiteContentContext";
import {
  PORTFOLIO_CATEGORY_META,
  PORTFOLIO_CATEGORY_ORDER,
  type PortfolioCategoryId,
} from "../../types/siteContent";
import PortfolioMediaGallery from "../PortfolioMediaGallery";

export default function PortfolioSection() {
  const { content, isLoading } = useSiteContent();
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
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border border-[#4a3728]/10 group flex flex-col self-start w-full"
              >
                <PortfolioMediaGallery
                  item={item}
                  categoryLabel={PORTFOLIO_CATEGORY_META[item.category].label}
                  isLoading={isLoading}
                />

                <div className="p-6 flex flex-col flex-grow">
                  <h3 className="text-xl font-['Fraunces',_serif] font-semibold text-[#4a3728] mb-2">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="text-sm sm:text-base text-[#4a3728]/80 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
