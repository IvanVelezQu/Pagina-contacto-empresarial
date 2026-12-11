import { useSiteContent } from "../../context/SiteContentContext";
import { getAspectRatioClass } from "../../utils/aspectRatio";

export default function ServicesSection() {
  const { content, isLoading } = useSiteContent();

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
              <div
                className={`${getAspectRatioClass(
                  service.aspectRatio,
                  "aspect-[16/10]",
                )} w-full overflow-hidden bg-black/20`}
              >
                {isLoading ? (
                  <div className="w-full h-full bg-white/10 animate-pulse" />
                ) : (
                  <img
                    src={service.imageUrl}
                    alt={service.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                )}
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
}
