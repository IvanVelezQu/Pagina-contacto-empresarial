import { ArrowDown, ArrowUp, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import type { BrandItem } from "../../types/siteContent";
import { generateItemId, type AdminUploadKind } from "../../services/adminUploadService";

interface BrandsTabProps {
  brands: BrandItem[];
  disabled: boolean;
  uploadingKey: string | null;
  onChange: (next: BrandItem[]) => void;
  onUpload: (
    uploadKey: string,
    kind: AdminUploadKind,
    file: File | undefined,
    onUrl: (url: string) => void,
  ) => void;
}

export default function BrandsTab({
  brands,
  disabled,
  uploadingKey,
  onChange,
  onUpload,
}: BrandsTabProps) {
  const updateBrand = (
    id: string,
    field: "name" | "logoUrl" | "websiteUrl",
    value: string,
  ) => {
    onChange(brands.map((brand) => (brand.id === id ? { ...brand, [field]: value } : brand)));
  };

  const moveBrand = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= brands.length) return;
    const next = [...brands];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next.map((b, idx) => ({ ...b, order: idx + 1 })));
  };

  const addBrand = () => {
    if (brands.length >= 50) return;
    onChange([
      ...brands,
      {
        id: generateItemId("brand"),
        name: "NUEVA MARCA",
        logoUrl: "",
        websiteUrl: "",
        order: brands.length + 1,
      },
    ]);
  };

  const removeBrand = (id: string) => {
    onChange(
      brands
        .filter((b) => b.id !== id)
        .map((b, idx) => ({ ...b, order: idx + 1 })),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728]">
            Marcas y Logos ({brands.length})
          </h2>
          <p className="text-sm text-[#4a3728]/70 mt-1">
            Sube logos en PNG o WebP con fondo transparente (máx. 5 MB; SVG no permitido). Si una
            marca no tiene logo, se mostrará su tarjeta tipográfica minimalista.
          </p>
        </div>

        <button
          type="button"
          onClick={addBrand}
          disabled={disabled || brands.length >= 50}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#7a8c35] text-[#7a8c35] hover:bg-[#7a8c35]/10 text-sm font-medium transition-colors disabled:opacity-40 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Agregar marca
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {brands.map((brand, index) => {
          const key = `brand-${brand.id}`;
          const isUploading = uploadingKey === key;

          return (
            <article
              key={brand.id}
              className="bg-white rounded-[1.5rem] p-5 shadow-sm border border-[#4a3728]/10 space-y-4"
            >
              {/* Barra superior */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#4a3728]/65">
                  Marca #{index + 1}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveBrand(index, -1)}
                    disabled={index === 0 || disabled}
                    aria-label={`Subir marca ${brand.name}`}
                    className="p-1.5 rounded-lg border border-[#4a3728]/15 hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBrand(index, 1)}
                    disabled={index === brands.length - 1 || disabled}
                    aria-label={`Bajar marca ${brand.name}`}
                    className="p-1.5 rounded-lg border border-[#4a3728]/15 hover:bg-[#f5f2e8] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBrand(brand.id)}
                    disabled={disabled || isUploading}
                    aria-label={`Eliminar marca ${brand.name}`}
                    className="p-1.5 rounded-lg border border-[#c4616a]/30 text-[#c4616a] hover:bg-[#c4616a]/10 disabled:opacity-35 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Vista previa exacta de cómo se verá en la página pública */}
              <div className="bg-[#f5f2e8] border border-[#4a3728]/12 rounded-xl px-4 py-5 flex items-center justify-center text-center min-h-[84px]">
                {brand.logoUrl.trim() ? (
                  <img
                    src={brand.logoUrl}
                    alt={brand.name}
                    loading="lazy"
                    decoding="async"
                    className="max-h-11 max-w-full w-auto object-contain"
                  />
                ) : (
                  <span className="font-['Fraunces',_serif] text-xs sm:text-sm font-semibold tracking-wider text-[#4a3728]">
                    {brand.name || "NOMBRE DE MARCA"}
                  </span>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[#4a3728]/80 mb-1">
                    Nombre de la marca
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    disabled={disabled}
                    value={brand.name}
                    onChange={(e) => updateBrand(brand.id, "name", e.target.value)}
                    placeholder="Ej. GARNIER"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4a3728]/80 mb-1">
                    Logo (PNG/WebP transparente recomendado)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <label
                      className={`flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#4a3728] text-[#f5f2e8] text-xs font-medium transition-colors ${
                        disabled || isUploading
                          ? "opacity-50 pointer-events-none"
                          : "hover:bg-[#4a3728]/90 cursor-pointer"
                      }`}
                    >
                      {isUploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{isUploading ? "Subiendo logo..." : "Subir logo"}</span>
                      <input
                        type="file"
                        accept="image/png,image/webp,image/jpeg"
                        className="hidden"
                        disabled={disabled || isUploading}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          onUpload(key, "brand", file, (url) =>
                            updateBrand(brand.id, "logoUrl", url),
                          );
                        }}
                      />
                    </label>
                    {brand.logoUrl.trim() && (
                      <button
                        type="button"
                        onClick={() => updateBrand(brand.id, "logoUrl", "")}
                        disabled={disabled || isUploading}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#c4616a]/30 text-[#c4616a] hover:bg-[#c4616a]/10 text-xs font-medium cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Quitar logo
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    disabled={disabled || isUploading}
                    value={brand.logoUrl}
                    onChange={(e) => updateBrand(brand.id, "logoUrl", e.target.value)}
                    placeholder="O pega URL directa del logo (opcional)"
                    className="mt-2 w-full px-3.5 py-2 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4a3728]/80 mb-1">
                    Sitio web de la marca (opcional)
                  </label>
                  <input
                    type="url"
                    disabled={disabled}
                    value={brand.websiteUrl ?? ""}
                    onChange={(e) => updateBrand(brand.id, "websiteUrl", e.target.value)}
                    placeholder="https://marca.com"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-xs"
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
