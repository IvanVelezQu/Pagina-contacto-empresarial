import { useSiteContent } from "../../context/SiteContentContext";
import { isHttpUrl } from "../../utils/navigation";

export default function BrandsSection() {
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
                loading="lazy"
                decoding="async"
                className="max-h-11 max-w-full w-auto object-contain"
              />
            ) : (
              <span className="font-['Fraunces',_serif] text-xs sm:text-sm font-semibold tracking-wider text-[#4a3728]">
                {brand.name}
              </span>
            );

            const cardClasses =
              "bg-[#f5f2e8] border border-[#4a3728]/12 rounded-xl px-4 py-5 flex items-center justify-center text-center min-h-[88px] hover:border-[#7a8c35]/50 transition-colors";

            if (isHttpUrl(brand.websiteUrl)) {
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
}
