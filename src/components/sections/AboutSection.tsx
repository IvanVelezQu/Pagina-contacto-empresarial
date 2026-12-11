import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useSiteContent } from "../../context/SiteContentContext";
import { getAspectRatioClass } from "../../utils/aspectRatio";

export default function AboutSection() {
  const { content, isLoading } = useSiteContent();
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
          <div className="order-2 md:order-1">
            {isLoading ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl h-72 bg-[#f5f2e8] animate-pulse" />
                <div className="rounded-2xl h-72 bg-[#f5f2e8] mt-8 animate-pulse" />
              </div>
            ) : photos.length === 1 && activePhoto ? (
              <div
                className={`rounded-2xl overflow-hidden shadow-md bg-[#f5f2e8] border border-[#4a3728]/10 max-w-md mx-auto ${
                  activePhoto.aspectRatio ? getAspectRatioClass(activePhoto.aspectRatio, "") : ""
                }`}
              >
                <img
                  src={activePhoto.url}
                  alt={activePhoto.alt || "Aleja"}
                  loading="lazy"
                  decoding="async"
                  className={`w-full object-cover ${
                    activePhoto.aspectRatio ? "h-full" : "h-[420px]"
                  }`}
                />
              </div>
            ) : photos.length === 2 ? (
              <div className="grid grid-cols-2 gap-4 items-start">
                <div
                  className={`rounded-2xl overflow-hidden shadow-md bg-[#f5f2e8] border border-[#4a3728]/10 ${
                    photos[0].aspectRatio ? getAspectRatioClass(photos[0].aspectRatio, "") : ""
                  }`}
                >
                  <img
                    src={photos[0].url}
                    alt={photos[0].alt || "Aleja"}
                    loading="lazy"
                    decoding="async"
                    className={`object-cover w-full ${
                      photos[0].aspectRatio ? "h-full" : "h-72"
                    }`}
                  />
                </div>
                <div
                  className={`rounded-2xl overflow-hidden shadow-md bg-[#f5f2e8] border border-[#4a3728]/10 mt-8 ${
                    photos[1].aspectRatio ? getAspectRatioClass(photos[1].aspectRatio, "") : ""
                  }`}
                >
                  <img
                    src={photos[1].url}
                    alt={photos[1].alt || "Aleja"}
                    loading="lazy"
                    decoding="async"
                    className={`object-cover w-full ${
                      photos[1].aspectRatio ? "h-full" : "h-72"
                    }`}
                  />
                </div>
              </div>
            ) : activePhoto ? (
              <div className="space-y-4">
                <div
                  className={`relative rounded-2xl overflow-hidden shadow-md bg-[#f5f2e8] border border-[#4a3728]/10 transition-all duration-300 ${
                    activePhoto.aspectRatio ? getAspectRatioClass(activePhoto.aspectRatio, "") : ""
                  }`}
                >
                  <img
                    src={activePhoto.url}
                    alt={activePhoto.alt || "Aleja"}
                    loading="lazy"
                    decoding="async"
                    className={`w-full object-cover ${
                      activePhoto.aspectRatio ? "h-full" : "h-80 sm:h-96"
                    }`}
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
                        loading="lazy"
                        decoding="async"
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
}
