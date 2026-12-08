import { useRef, useState } from "react";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { CONTACT_LIMITS, contactSchema, type ContactFormData } from "../schemas/contactSchema";
import { sendContactMessage } from "../services/contactService";

const SILENT_SUCCESS_MESSAGE = "¡Mensaje enviado! Me pondré en contacto pronto contigo.";
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "";

interface ContactFormProps {
  onOpenPrivacy: () => void;
}

export default function ContactForm({ onOpenPrivacy }: ContactFormProps) {
  const [submitFeedback, setSubmitFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string>("");
  const [turnstileError, setTurnstileError] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileInstance | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      brand: "",
      message: "",
      companyWebsite: "",
      acceptPrivacy: false,
    },
  });

  const resetTurnstile = () => {
    setTurnstileToken("");
    turnstileRef.current?.reset();
  };

  const handleSilentBotSuccess = () => {
    clearErrors();
    reset();
    setTurnstileError(null);
    resetTurnstile();
    setSubmitFeedback({
      type: "success",
      message: SILENT_SUCCESS_MESSAGE,
    });
  };

  const onSubmit = async (data: ContactFormData) => {
    setSubmitFeedback(null);

    if (data.companyWebsite && data.companyWebsite.trim().length > 0) {
      handleSilentBotSuccess();
      return;
    }

    if (!turnstileToken) {
      setTurnstileError(
        "Por favor, completa la verificación de seguridad antes de enviar tu propuesta.",
      );
      return;
    }

    setTurnstileError(null);

    try {
      const result = await sendContactMessage(data, { turnstileToken });

      if (result.success) {
        reset();
        setSubmitFeedback({
          type: "success",
          message: result.message,
        });
        return;
      }

      setSubmitFeedback({
        type: "error",
        message: result.error,
      });
    } finally {
      resetTurnstile();
    }
  };

  const onInvalid = (formErrors: FieldErrors<ContactFormData>) => {
    const honeypotValue = getValues("companyWebsite");
    if (formErrors.companyWebsite || (honeypotValue && honeypotValue.trim().length > 0)) {
      handleSilentBotSuccess();
    }
  };

  const getFieldClasses = (hasError: boolean, extraClasses = "") =>
    `w-full px-4 py-3 rounded-lg border ${
      hasError
        ? "border-[#c4616a] focus:ring-[#c4616a]"
        : "border-[#4a3728]/20 focus:ring-[#7a8c35]"
    } focus:ring-2 focus:border-transparent outline-none transition-all bg-white ${extraClasses}`.trim();

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-6">
      {/* Campo honeypot oculto para atrapar bots automatizados */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="companyWebsite">Sitio web de la empresa</label>
        <input
          type="text"
          id="companyWebsite"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          {...register("companyWebsite")}
        />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-[#4a3728] mb-2">
            Nombre
          </label>
          <input
            type="text"
            id="name"
            maxLength={CONTACT_LIMITS.nameMax}
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "name-error" : undefined}
            disabled={isSubmitting}
            className={getFieldClasses(Boolean(errors.name))}
            placeholder="Tu nombre completo"
            {...register("name")}
          />
          {errors.name && (
            <p id="name-error" role="alert" className="mt-1.5 text-sm text-[#c4616a]">
              {errors.name.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-[#4a3728] mb-2">
            Email
          </label>
          <input
            type="email"
            id="email"
            maxLength={CONTACT_LIMITS.emailMax}
            aria-required="true"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            disabled={isSubmitting}
            className={getFieldClasses(Boolean(errors.email))}
            placeholder="contacto@tuempresa.com"
            {...register("email")}
          />
          {errors.email && (
            <p id="email-error" role="alert" className="mt-1.5 text-sm text-[#c4616a]">
              {errors.email.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="brand" className="block text-sm font-medium text-[#4a3728] mb-2">
          Nombre de la marca / proyecto
        </label>
        <input
          type="text"
          id="brand"
          maxLength={CONTACT_LIMITS.brandMax}
          aria-required="true"
          aria-invalid={Boolean(errors.brand)}
          aria-describedby={errors.brand ? "brand-error" : undefined}
          disabled={isSubmitting}
          className={getFieldClasses(Boolean(errors.brand))}
          placeholder="Nombre de tu marca, organización o proyecto"
          {...register("brand")}
        />
        {errors.brand && (
          <p id="brand-error" role="alert" className="mt-1.5 text-sm text-[#c4616a]">
            {errors.brand.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="message" className="block text-sm font-medium text-[#4a3728] mb-2">
          ¿Qué idea tienes en mente?
        </label>
        <textarea
          id="message"
          rows={4}
          maxLength={CONTACT_LIMITS.messageMax}
          aria-required="true"
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "message-error" : undefined}
          disabled={isSubmitting}
          className={getFieldClasses(Boolean(errors.message), "resize-none")}
          placeholder="Cuéntame sobre tu proyecto, producto o la historia que quieres contar..."
          {...register("message")}
        ></textarea>
        {errors.message && (
          <p id="message-error" role="alert" className="mt-1.5 text-sm text-[#c4616a]">
            {errors.message.message}
          </p>
        )}
      </div>

      <div>
        <label className="flex items-start gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            id="acceptPrivacy"
            aria-required="true"
            aria-invalid={Boolean(errors.acceptPrivacy)}
            aria-describedby={errors.acceptPrivacy ? "privacy-error" : undefined}
            disabled={isSubmitting}
            className="mt-1 h-4 w-4 rounded border-[#4a3728]/30 accent-[#7a8c35] cursor-pointer shrink-0"
            {...register("acceptPrivacy")}
          />
          <span className="text-sm text-[#4a3728]/85 leading-relaxed">
            Autorizo el tratamiento de mis datos personales para responder esta solicitud conforme a
            la{" "}
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="text-[#7a8c35] font-medium underline underline-offset-2 hover:text-[#4a3728] transition-colors cursor-pointer"
            >
              Política de Privacidad (Ley 1581 de 2012)
            </button>
            .
          </span>
        </label>
        {errors.acceptPrivacy && (
          <p id="privacy-error" role="alert" className="mt-1.5 text-sm text-[#c4616a]">
            {errors.acceptPrivacy.message}
          </p>
        )}
      </div>

      <div className="space-y-2 min-h-[65px]">
        {TURNSTILE_SITE_KEY ? (
          <Turnstile
            ref={turnstileRef}
            siteKey={TURNSTILE_SITE_KEY}
            options={{ theme: "light", language: "es" }}
            onSuccess={(token) => {
              setTurnstileToken(token);
              setTurnstileError(null);
            }}
            onExpire={() => {
              setTurnstileToken("");
              setTurnstileError(
                "La verificación de seguridad expiró. Por favor, complétala nuevamente.",
              );
            }}
            onError={() => {
              setTurnstileToken("");
              setTurnstileError(
                "No se pudo completar la verificación de seguridad. Inténtalo nuevamente.",
              );
            }}
          />
        ) : (
          <p role="alert" className="text-sm text-[#c4616a]">
            La verificación de seguridad no está configurada en este entorno.
          </p>
        )}
        {turnstileError && (
          <p role="alert" className="text-sm text-[#c4616a]">
            {turnstileError}
          </p>
        )}
      </div>

      {submitFeedback && (
        <div
          role={submitFeedback.type === "success" ? "status" : "alert"}
          aria-live={submitFeedback.type === "success" ? "polite" : "assertive"}
          className={
            submitFeedback.type === "success"
              ? "flex items-start gap-3 p-4 rounded-lg bg-[#d4e8a0]/40 border border-[#7a8c35]/30 text-[#4a3728] text-sm"
              : "flex items-start gap-3 p-4 rounded-lg bg-[#c4616a]/10 border border-[#c4616a]/30 text-[#4a3728] text-sm"
          }
        >
          {submitFeedback.type === "success" ? (
            <CheckCircle2
              className="w-5 h-5 text-[#7a8c35] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <AlertCircle
              className="w-5 h-5 text-[#c4616a] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          )}
          <span>{submitFeedback.message}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting || !turnstileToken}
        aria-busy={isSubmitting}
        className="w-full py-4 bg-[#7a8c35] hover:bg-[#7a8c35]/90 text-[#f5f2e8] font-medium rounded-lg transition-colors flex justify-center items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            Enviando mensaje...
          </>
        ) : (
          <>
            Enviar mensaje
            <ArrowRight className="w-5 h-5" />
          </>
        )}
      </button>
    </form>
  );
}
