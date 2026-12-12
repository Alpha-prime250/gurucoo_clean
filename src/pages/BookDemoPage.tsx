import { SEO } from "@/components/SEO";
import { PageHeader } from "@/components/layout/PageHeader";
import { SectionContainer } from "@/components/layout/SectionContainer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

const WHATSAPP_NUMBER = "917058905200";
const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}?text=Hello%20Team%20GuruCool%2C%20I%20would%20like%20to%20book%20a%20structural%20walkthrough.`;

type FieldName = "firstName" | "lastName" | "institution" | "email" | "phone" | "message";
type FormValues = Record<FieldName, string>;
type FormErrors = Partial<Record<FieldName, string>>;

const EMPTY_FORM: FormValues = { firstName: "", lastName: "", institution: "", email: "", phone: "", message: "" };

// Character limits
const MAX = { firstName: 50, lastName: 50, institution: 100, email: 254, message: 500 };

const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}\s.'-]*$/u;
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const PHONE_RE = /^[6-9]\d{9}$/; // Indian mobile: 10 digits, starts with 6-9

/**
 * Returns the 10-digit mobile number, or null if the entry is malformed.
 * Accepts: 9876543210, +919876543210, +91 98765 43210, 91-98765-43210
 * Spaces and hyphens are allowed as separators. Nothing is dropped silently:
 * letters, extra digits, wrong prefixes etc. make the entry invalid.
 */
function parseIndianMobile(raw: string): string | null {
  const input = raw.trim();
  if (!/^\+?[\d\s-]+$/.test(input)) return null; // only digits, spaces, hyphens, optional leading +
  const hasPlus = input.startsWith("+");
  const digits = input.replace(/\D/g, "");

  let national: string;
  if (hasPlus) {
    if (!digits.startsWith("91") || digits.length !== 12) return null; // +91 + 10 digits
    national = digits.slice(2);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    national = digits.slice(2);
  } else if (digits.length === 10) {
    national = digits;
  } else {
    return null;
  }
  return PHONE_RE.test(national) ? national : null;
}

function validate(v: FormValues): FormErrors {
  const e: FormErrors = {};
  const first = v.firstName.trim();
  const last = v.lastName.trim();
  const inst = v.institution.trim();
  const email = v.email.trim();

  if (!first) e.firstName = "First name is required.";
  else if (first.length < 2) e.firstName = "First name must be at least 2 characters.";
  else if (!NAME_RE.test(first)) e.firstName = "Use letters only.";

  // Last name is optional
  if (last && !NAME_RE.test(last)) e.lastName = "Use letters only.";

  if (!inst) e.institution = "Institution name is required.";
  else if (inst.length < 2) e.institution = "Institution name must be at least 2 characters.";

  if (!email) e.email = "Work email is required.";
  else if (!EMAIL_RE.test(email)) e.email = "Enter a valid email, e.g. rahul@institution.edu";

  if (!v.phone.trim()) e.phone = "Phone number is required.";
  else if (!parseIndianMobile(v.phone)) e.phone = "Invalid mobile number.";

  if (v.message.length > MAX.message) e.message = `Please keep this under ${MAX.message} characters.`;

  return e;
}

function buildWhatsAppMessage(v: FormValues): string {
  return [
    "*New Walkthrough Request - GuruCool*",
    "",
    `*Name:* ${[v.firstName.trim(), v.lastName.trim()].filter(Boolean).join(" ")}`,
    `*Institution:* ${v.institution.trim()}`,
    `*Email:* ${v.email.trim()}`,
    `*Phone:* +91 ${parseIndianMobile(v.phone) ?? v.phone.trim()}`,
    `*Biggest challenge:* ${v.message.trim() || "Not provided"}`,
  ].join("\n");
}

export default function BookDemoPage() {
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [waStatus, setWaStatus] = useState<"idle" | "opened" | "blocked">("idle");
  const [waUrl, setWaUrl] = useState("");

  const setField = (name: FieldName, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setWaStatus("idle");
  };

  const handleText = (name: FieldName) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setField(name, e.target.value);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const firstBad = (Object.keys(found) as FieldName[])[0];
      document.getElementById(firstBad)?.focus();
      return;
    }
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildWhatsAppMessage(values))}`;
    setWaUrl(url);
    // Opening WhatsApp does not mean the enquiry was sent: the user must tap Send there.
  
    const win = window.open(url, "_blank");
    if (win) {
      win.opener = null;
      setWaStatus("opened");
    } else {
      setWaStatus("blocked");
    }
  };

  const err = (name: FieldName) =>
    errors[name] ? (
      <p id={`${name}-error`} role="alert" className="text-sm text-destructive">{errors[name]}</p>
    ) : null;

  const inputClass = (name: FieldName) =>
    `bg-background ${errors[name] ? "border-destructive focus-visible:ring-destructive" : ""}`;

  return (
    <>
      <SEO
        title="Book a Structural Walkthrough | GuruCool"
      description="See how GuruCool fits your institution's workflow. Book a walkthrough."
        canonicalPath="/book-demo"
      />
      <PageHeader
        variant="conversion"
        title="Book a Structural Walkthrough"
        description="Let's map GuruCool to your institution's actual operations."
      />

      <SectionContainer>
        <div className="max-w-[1240px] mx-auto py-12">
          <div className="grid lg:grid-cols-2 gap-16">

            {/* Left Column: Trust and Details */}
            <div>
              <h2 className="text-2xl font-bold mb-6 text-foreground">What this walkthrough covers</h2>
              <ul className="space-y-4 mb-10">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-primary flex-shrink-0" />
                  <span className="text-muted-foreground">A live look at the identity, finance, and academic workflows.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-primary flex-shrink-0" />
                  <span className="text-muted-foreground">A discussion on staged rollout and how to avoid change fatigue.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-primary flex-shrink-0" />
                  <span className="text-muted-foreground">Pricing mapping based on your institution's operational maturity.</span>
                </li>
              </ul>

              <div className="bg-muted/30 border border-border p-6 mb-10">
                <h3 className="font-bold mb-2">Who should attend?</h3>
                <p className="text-sm text-muted-foreground mb-4">This session is designed for Principals, Directors, Trustees, and Head Administrators who make operational decisions.</p>

                <h3 className="font-bold mb-2">What happens after?</h3>
                <p className="text-sm text-muted-foreground">We will share a customized rollout timeline and a clear pricing proposal. No aggressive follow-ups.</p>
              </div>

              <div className="border-t border-border pt-8">
                <p className="text-sm text-muted-foreground mb-4">Prefer to talk right now?</p>
                <Button asChild variant="outline" className="gap-2 bg-whatsapp/10 border-whatsapp/20 text-whatsapp-hover hover:bg-whatsapp hover:text-white transition-colors">
                  <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="w-5 h-5" />
                    Connect on WhatsApp
                  </a>
                </Button>
              </div>
            </div>

            {/* Right Column: Form */}
            <div className="bg-card border border-border p-5 sm:p-8 shadow-sm min-w-0">
              <h3 className="text-xl font-bold mb-6">Schedule your session</h3>
              <form noValidate className="space-y-6" aria-label="Request a GuruCool walkthrough" onSubmit={handleSubmit}>
                <div className="grid sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input id="firstName" name="given-name" value={values.firstName} onChange={handleText("firstName")} maxLength={MAX.firstName} autoComplete="given-name" placeholder="Lokesh" className={inputClass("firstName")} aria-invalid={!!errors.firstName} aria-describedby={errors.firstName ? "firstName-error" : undefined} />
                    {err("firstName")}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name (Optional)</Label>
                    <Input id="lastName" name="family-name" value={values.lastName} onChange={handleText("lastName")} maxLength={MAX.lastName} autoComplete="family-name" placeholder="Rahul" className={inputClass("lastName")} aria-invalid={!!errors.lastName} aria-describedby={errors.lastName ? "lastName-error" : undefined} />
                    {err("lastName")}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="institution">Institution Name</Label>
                  <Input id="institution" name="organization" value={values.institution} onChange={handleText("institution")} maxLength={MAX.institution} autoComplete="organization" placeholder="Your School or College" className={inputClass("institution")} aria-invalid={!!errors.institution} aria-describedby={errors.institution ? "institution-error" : undefined} />
                  {err("institution")}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Work Email</Label>
                  <Input id="email" name="email" type="email" inputMode="email" value={values.email} onChange={handleText("email")} maxLength={MAX.email} autoComplete="email" placeholder="rahul@institution.edu" className={inputClass("email")} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} />
                  {err("email")}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" name="tel" type="tel" inputMode="tel" value={values.phone} onChange={handleText("phone")} autoComplete="tel" placeholder="+91 98765 43210" className={inputClass("phone")} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-error" : undefined} />
                  {err("phone")}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">What is your biggest operational challenge right now? (Optional)</Label>
                  <Textarea id="message" name="message" rows={4} value={values.message} onChange={handleText("message")} maxLength={MAX.message} className={inputClass("message")} placeholder="e.g. Fee collection tracking is completely manual..." />
                  <div className="flex justify-between gap-4">
                    {err("message")}
                    <span className="ml-auto text-xs text-muted-foreground">{values.message.length}/{MAX.message}</span>
                  </div>
                </div>

                <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90 text-lg py-6">
                  Request Walkthrough
                </Button>
                <p className="text-sm text-center text-muted-foreground">
                  This opens WhatsApp with your details filled in. Tap <strong>Send</strong> in WhatsApp to complete your enquiry.
                </p>

                <div aria-live="polite">
                  {waStatus === "opened" && (
                    <div role="status" className="border border-primary/30 bg-primary/5 p-3 text-sm text-foreground">
                      WhatsApp has opened with your message. Your enquiry is complete only after you tap <strong>Send</strong> there.
                    </div>
                  )}
                  {waStatus === "blocked" && (
                    <div role="alert" className="border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                      We could not open WhatsApp, so your enquiry has not been sent.{" "}
                      <a href={waUrl} target="_blank" rel="noopener noreferrer" className="underline font-medium">Open WhatsApp manually</a>, then tap Send.
                    </div>
                  )}
                </div>

                <p className="text-xs text-center text-muted-foreground mt-4">
                  By submitting this form, you agree to our privacy policy.
                </p>
              </form>
            </div>
          </div>
        </div>
      </SectionContainer>
    </>
  );
}