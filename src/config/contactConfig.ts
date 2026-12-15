export interface ContactPhone {
  readonly display: string;
  readonly href: string;
}

export interface ContactEmail {
  readonly address: string;
  readonly href: string;
}

export interface ContactConfig {
  readonly whatsappNumber: string;
  readonly phones: readonly ContactPhone[];
  readonly email: ContactEmail;
  readonly location: string;
  readonly responseTime: string;
  readonly partnerFormUrl: string;
  readonly whatsappMessages: {
    readonly contact: string;
    readonly bookDemo: string;
  };
}

/**
 * Centralized GuruCool official contact configuration.
 * Values are sourced directly from verified existing site pages.
 */
export const CONTACT_CONFIG: ContactConfig = {
  whatsappNumber: "917058905200",
  phones: [
    {
      display: "+91 70589 05200",
      href: "tel:+917058905200",
    },
    {
      display: "+91 86920 72767",
      href: "tel:+918692072767",
    },
    {
      display: "+91 93228 15434",
      href: "tel:+919322815434",
    },
  ],
  email: {
    address: "edu.gurucool@gmail.com",
    href: "mailto:edu.gurucool@gmail.com",
  },
  location: "Thane, Maharashtra, India",
  responseTime: "Usually within 2 hours",
  partnerFormUrl: "https://forms.gle/XR7p3yEcvzdZzZms9",
  whatsappMessages: {
    contact: "Hello Team GuruCool, I would like to get in touch.",
    bookDemo: "Hello Team GuruCool, I would like to book a structural walkthrough.",
  },
} as const;
