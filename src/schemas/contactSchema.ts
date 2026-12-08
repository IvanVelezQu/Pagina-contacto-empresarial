import { z } from "zod";

export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 254,
  brandMin: 2,
  brandMax: 120,
  messageMin: 10,
  messageMax: 2000,
} as const;

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(CONTACT_LIMITS.nameMin, `Ingresa tu nombre (mínimo ${CONTACT_LIMITS.nameMin} caracteres).`)
    .max(CONTACT_LIMITS.nameMax, `El nombre no puede superar los ${CONTACT_LIMITS.nameMax} caracteres.`),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Ingresa tu correo electrónico profesional.")
    .max(CONTACT_LIMITS.emailMax, `El correo no puede superar los ${CONTACT_LIMITS.emailMax} caracteres.`)
    .email("Ingresa un correo electrónico válido."),
  brand: z
    .string()
    .trim()
    .min(CONTACT_LIMITS.brandMin, `Ingresa el nombre de tu marca o empresa (mínimo ${CONTACT_LIMITS.brandMin} caracteres).`)
    .max(CONTACT_LIMITS.brandMax, `El nombre de la marca no puede superar los ${CONTACT_LIMITS.brandMax} caracteres.`),
  message: z
    .string()
    .trim()
    .min(CONTACT_LIMITS.messageMin, `Cuéntame un poco más sobre tu proyecto (mínimo ${CONTACT_LIMITS.messageMin} caracteres).`)
    .max(CONTACT_LIMITS.messageMax, `El mensaje no puede superar los ${CONTACT_LIMITS.messageMax} caracteres.`),
  companyWebsite: z.string().max(0, "Campo no permitido.").optional(),
  acceptPrivacy: z
    .boolean()
    .refine(
      (val) => val === true,
      "Debes aceptar la Política de Privacidad (Ley 1581 de 2012) para enviar tu mensaje.",
    ),
});

export type ContactFormData = z.infer<typeof contactSchema>;
