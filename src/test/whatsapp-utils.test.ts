import { describe, expect, it } from "vitest";
import { CONTACT_CONFIG } from "@/config/contactConfig";
import {
  buildGuruCoolWhatsAppUrl,
  buildWhatsAppUrl,
  formatContactWhatsAppMessage,
  formatWalkthroughWhatsAppMessage,
} from "@/utils/whatsappUtils";

describe("CONTACT_CONFIG", () => {
  it("stores verified GuruCool contact information", () => {
    expect(CONTACT_CONFIG.whatsappNumber).toBe("917058905200");
    expect(CONTACT_CONFIG.phones).toEqual([
      { display: "+91 70589 05200", href: "tel:+917058905200" },
      { display: "+91 86920 72767", href: "tel:+918692072767" },
      { display: "+91 93228 15434", href: "tel:+919322815434" },
    ]);
    expect(CONTACT_CONFIG.email).toEqual({
      address: "edu.gurucool@gmail.com",
      href: "mailto:edu.gurucool@gmail.com",
    });
    expect(CONTACT_CONFIG.location).toBe("Thane, Maharashtra, India");
    expect(CONTACT_CONFIG.responseTime).toBe("Usually within 2 hours");
    expect(CONTACT_CONFIG.partnerFormUrl).toBe("https://forms.gle/XR7p3yEcvzdZzZms9");
  });

  it("matches existing static WhatsApp greeting URLs for Contact Us and Book Demo", () => {
    expect(buildGuruCoolWhatsAppUrl(CONTACT_CONFIG.whatsappMessages.contact)).toBe(
      "https://wa.me/917058905200?text=Hello%20Team%20GuruCool%2C%20I%20would%20like%20to%20get%20in%20touch.",
    );
    expect(buildGuruCoolWhatsAppUrl(CONTACT_CONFIG.whatsappMessages.bookDemo)).toBe(
      "https://wa.me/917058905200?text=Hello%20Team%20GuruCool%2C%20I%20would%20like%20to%20book%20a%20structural%20walkthrough.",
    );
  });
});

describe("buildWhatsAppUrl", () => {
  it("generates a valid wa.me URL with phone number and encoded message", () => {
    const url = buildWhatsAppUrl("917058905200", "Hello Team GuruCool");
    expect(url).toBe("https://wa.me/917058905200?text=Hello%20Team%20GuruCool");
  });

  it("strips allowed destination formatting characters like +, spaces, and hyphens", () => {
    const url = buildWhatsAppUrl(" +91 70589-05200 ", "Hello");
    expect(url).toBe("https://wa.me/917058905200?text=Hello");
  });

  it("encodes spaces, special characters, and multiline messages properly", () => {
    const message = "Fees & Attendance + 100%? #1\nLine 2: Call back!";
    const url = buildWhatsAppUrl("917058905200", message);

    expect(url).toBe(
      "https://wa.me/917058905200?text=Fees%20%26%20Attendance%20%2B%20100%25%3F%20%231%0ALine%202%3A%20Call%20back!",
    );
    expect(decodeURIComponent(url.split("?text=")[1])).toBe(message);
  });

  it("omits the text query parameter when message is missing, empty, or whitespace-only", () => {
    expect(buildWhatsAppUrl("917058905200")).toBe("https://wa.me/917058905200");
    expect(buildWhatsAppUrl("917058905200", "")).toBe("https://wa.me/917058905200");
    expect(buildWhatsAppUrl("917058905200", "   \n\t  ")).toBe("https://wa.me/917058905200");
  });

  it("throws an error for missing, empty, or invalid destination phone numbers", () => {
    expect(() => buildWhatsAppUrl("")).toThrow("WhatsApp phone number is required.");
    expect(() => buildWhatsAppUrl("   ")).toThrow("WhatsApp phone number is required.");
    expect(() => buildWhatsAppUrl(undefined as unknown as string)).toThrow(
      "WhatsApp phone number is required.",
    );
    expect(() => buildWhatsAppUrl("abc1234567")).toThrow(
      "WhatsApp phone number contains invalid characters.",
    );
    expect(() => buildWhatsAppUrl("917058905200!")).toThrow(
      "WhatsApp phone number contains invalid characters.",
    );
    expect(() => buildWhatsAppUrl("12345")).toThrow(
      "WhatsApp phone number must contain between 7 and 15 digits.",
    );
    expect(() => buildWhatsAppUrl("1234567890123456")).toThrow(
      "WhatsApp phone number must contain between 7 and 15 digits.",
    );
  });
});

describe("buildGuruCoolWhatsAppUrl", () => {
  it("uses the centralized GuruCool WhatsApp destination number regardless of user message content", () => {
    const url = buildGuruCoolWhatsAppUrl("User Phone: +91 98765 43210");
    expect(url.startsWith(`https://wa.me/${CONTACT_CONFIG.whatsappNumber}?text=`)).toBe(true);
    expect(decodeURIComponent(url.split("?text=")[1])).toBe("User Phone: +91 98765 43210");
  });

  it("returns the base GuruCool WhatsApp URL when no message is provided", () => {
    expect(buildGuruCoolWhatsAppUrl()).toBe(`https://wa.me/${CONTACT_CONFIG.whatsappNumber}`);
  });
});

describe("formatContactWhatsAppMessage", () => {
  it("formats Contact Us enquiry fields with trimmed values and exact template", () => {
    const message = formatContactWhatsAppMessage({
      name: "  Ananya Sharma  ",
      phone: "  +91 98765 43210  ",
      school: "  Sunrise Public School  ",
      city: "  Thane  ",
      students: "300 - 800",
      priority: "Fees",
      notes: "Need fee tracking & WhatsApp alerts",
    });

    expect(message).toBe(
      [
        "Hello GuruCool Team,",
        "",
        "I would like to enquire about your services.",
        "",
        "Name: Ananya Sharma",
        "Phone / WhatsApp: +91 98765 43210",
        "School Name: Sunrise Public School",
        "City: Thane",
        "Number of Students: 300 - 800",
        "Priority Area: Fees",
        "Message: Need fee tracking & WhatsApp alerts",
        "",
        "Looking forward to hearing from you.",
        "",
        "Thank you!",
      ].join("\n"),
    );
  });

  it("applies exact fallback labels when optional Contact Us fields are omitted or blank", () => {
    const message = formatContactWhatsAppMessage({
      name: "Rohan Mehta",
      phone: "9876543210",
      school: "Green Valley High",
      city: "Pune",
      students: "   ",
      priority: "",
      notes: undefined,
    });

    expect(message).toContain("Number of Students: Not specified");
    expect(message).toContain("Priority Area: Not specified");
    expect(message).toContain("Message: Not provided");
  });
});

describe("formatWalkthroughWhatsAppMessage", () => {
  it("formats Book Demo walkthrough fields with exact template", () => {
    const message = formatWalkthroughWhatsAppMessage({
      firstName: "  Lokesh  ",
      lastName: "  Rahul  ",
      institution: "  Apex Junior College  ",
      email: "  rahul@institution.edu  ",
      phone: "  +91 98765 43210  ",
      message: "Fee collection tracking & attendance reports",
    });

    expect(message).toBe(
      [
        "*New Walkthrough Request - GuruCool*",
        "",
        "*Name:* Lokesh Rahul",
        "*Institution:* Apex Junior College",
        "*Email:* rahul@institution.edu",
        "*Phone:* +91 98765 43210",
        "*Biggest challenge:* Fee collection tracking & attendance reports",
      ].join("\n"),
    );
  });

  it("falls back to 'Not provided' when operational challenge is empty or omitted", () => {
    const message = formatWalkthroughWhatsAppMessage({
      firstName: "Lokesh",
      lastName: "Rahul",
      institution: "Apex Junior College",
      email: "rahul@institution.edu",
      phone: "9876543210",
      message: "   ",
    });

    expect(message).toContain("*Biggest challenge:* Not provided");
  });
});
