import { useEffect } from "react";
import { ShieldCheck, X } from "lucide-react";

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PrivacyPolicyModal({ isOpen, onClose }: PrivacyPolicyModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-policy-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[1.75rem] max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-[#4a3728]/15 text-[#4a3728]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-[#4a3728]/10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#d4e8a0] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#4a3728]" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="privacy-policy-title"
                className="text-xl sm:text-2xl font-['Fraunces',_serif] font-semibold text-[#4a3728]"
              >
                Política de Tratamiento de Datos Personales
              </h2>
              <p className="text-xs text-[#4a3728]/65">
                Cumplimiento Ley 1581 de 2012 y Decreto 1377 de 2013 (Colombia)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar política de privacidad"
            className="p-2 rounded-full hover:bg-[#f5f2e8] text-[#4a3728]/75 hover:text-[#4a3728] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm sm:text-base text-[#4a3728]/85 leading-relaxed">
          <p>
            <strong>Responsable del tratamiento:</strong> Mónica Alejandra Jiménez Ome (
            <strong>aleja_econsciente</strong>), titular del sitio web{" "}
            <span className="font-medium">alejaeconsciente.com</span>.
          </p>

          <div>
            <h3 className="font-semibold text-[#4a3728] mb-1">1. Datos recolectados y finalidad</h3>
            <p>
              Los datos ingresados voluntariamente en el formulario de contacto (nombre, correo
              electrónico, marca o proyecto y mensaje) se utilizan exclusivamente para responder tu
              solicitud, evaluar propuestas de colaboración comercial o editorial y dar seguimiento
              a la conversación iniciada por ti. No vendemos, alquilamos ni cedemos tus datos a
              terceros con fines publicitarios.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#4a3728] mb-1">
              2. Proveedores tecnológicos y seguridad
            </h3>
            <p>
              Este sitio emplea <strong>Cloudflare</strong> (seguridad perimetral y verificación
              antispam Turnstile) y <strong>Resend</strong> (envío transaccional de correo) bajo
              comunicaciones cifradas HTTPS. No utilizamos cookies de rastreo publicitario en el
              sitio público.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#4a3728] mb-1">
              3. Derechos del titular (Habeas Data)
            </h3>
            <p>
              De conformidad con la Ley 1581 de 2012, puedes conocer, actualizar, rectificar o
              solicitar la supresión de tus datos personales, así como revocar la autorización
              otorgada, escribiendo a{" "}
              <a
                href="mailto:contacto@alejaeconsciente.com"
                className="text-[#7a8c35] font-medium underline underline-offset-2"
              >
                contacto@alejaeconsciente.com
              </a>
              .
            </p>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-[#4a3728]/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg bg-[#7a8c35] hover:bg-[#7a8c35]/90 text-[#f5f2e8] text-sm font-medium transition-colors cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
