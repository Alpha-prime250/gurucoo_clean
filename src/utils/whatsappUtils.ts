import { CONTACT_CONFIG } from "@/config/contactConfig";

const WHATSAPP_BASE_URL = "https://wa.me";
const ALLOWED_DESTINATION_CHARS = /^\+?[\d\s-]+$/;
const MIN_E164_DIGITS = 7;
const MAX_E164_DIGITS = 15;

export interface ContactEnquiryData {
  name: string;
  phone: string;
  school: string;
  city: string;
  students?: string;
  priority?: string;
  notes?: string;
}

export interface WalkthroughRequestData {
  firstName: string;
  lastName?: string;
  institution: string;
  email: string;
  phone: string;
  message?: string;
}

/**
 * Validates a destination WhatsApp phone number minimally for wa.me URLs
 * without applying user-input country-specific validation rules.
 */
function sanitizeDestinationNumber(phoneNumber: string): string {
  if (typeof phoneNumber !== "string") {
    throw new Error("WhatsApp phone number is required.");
  }

  const trimmed = phoneNumber.trim();
  if (!trimmed) {
    throw new Error("WhatsApp phone number is required.");
  }

  if (!ALLOWED_DESTINATION_CHARS.test(trimmed)) {
    throw new Error("WhatsApp phone number contains invalid characters.");
  }

  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < MIN_E164_DIGITS || digits.length > MAX_E164_DIGITS) {
    throw new Error("WhatsApp phone number must contain between 7 and 15 digits.");
  }

  return digits;
}

/**
 * Builds a wa.me chat URL for the given destination phone number and optional message.
 */
export function buildWhatsAppUrl(phoneNumber: string, message?: string): string {
  const destinationDigits = sanitizeDestinationNumber(phoneNumber);
  const baseUrl = `${WHATSAPP_BASE_URL}/${destinationDigits}`;

  if (typeof message !== "string" || !message.trim()) {
    return baseUrl;
  }

  return `${baseUrl}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds a wa.me chat URL targeting GuruCool's centralized WhatsApp number.
 */
export function buildGuruCoolWhatsAppUrl(message?: string): string {
  return buildWhatsAppUrl(CONTACT_CONFIG.whatsappNumber, message);
}

/**
 * Formats the Contact Us enquiry form fields into the GuruCool WhatsApp message template.
 */
export function formatContactWhatsAppMessage(data: ContactEnquiryData): string {
  const name = (data.name ?? "").trim();
  const phone = (data.phone ?? "").trim();
  const school = (data.school ?? "").trim();
  const city = (data.city ?? "").trim();
  const students = (data.students ?? "").trim();
  const priority = (data.priority ?? "").trim();
  const notes = (data.notes ?? "").trim();

  return [
    "Hello GuruCool Team,",
    "",
    "I would like to enquire about your services.",
    "",
    `Name: ${name}`,
    `Phone / WhatsApp: ${phone}`,
    `School Name: ${school}`,
    `City: ${city}`,
    `Number of Students: ${students || "Not specified"}`,
    `Priority Area: ${priority || "Not specified"}`,
    `Message: ${notes || "Not provided"}`,
    "",
    "Looking forward to hearing from you.",
    "",
    "Thank you!",
  ].join("\n");
}

/**
 * Formats the Book Demo walkthrough form fields into the GuruCool WhatsApp message template.
 */
export function formatWalkthroughWhatsAppMessage(data: WalkthroughRequestData): string {
  const fullName = [(data.firstName ?? "").trim(), (data.lastName ?? "").trim()].filter(Boolean).join(" ");
  const institution = (data.institution ?? "").trim();
  const email = (data.email ?? "").trim();
  const phone = (data.phone ?? "").trim();
  const challenge = (data.message ?? "").trim();

  return [
    "*New Walkthrough Request - GuruCool*",
    "",
    `*Name:* ${fullName}`,
    `*Institution:* ${institution}`,
    `*Email:* ${email}`,
    `*Phone:* ${phone}`,
    `*Biggest challenge:* ${challenge || "Not provided"}`,
  ].join("\n");
}
