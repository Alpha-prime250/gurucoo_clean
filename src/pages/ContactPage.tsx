import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { MessageCircle, Phone, Mail, MapPin, Clock, ExternalLink, AlertCircle, CheckCircle2, Info } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/layout/PageHeader";
import { SEO } from "@/components/SEO";

const FORM_URL = "https://forms.gle/XR7p3yEcvzdZzZms9";
const WHATSAPP_NUMBER = "917058905200";
const REDIRECT_FEEDBACK_DELAY_MS = 400;
const PHONE_NUMBER_PATTERN = /^(?:\+91 ?)?\d(?: ?\d){9}$/;

const studentOptions = ["Less than 300", "300 - 800", "800 - 1500", "More than 1500"];
const priorityOptions = ["Attendance", "Fees", "Exams/Reports", "Parent Communication", "Full ERP", "Other"];

interface ContactFormData {
  name: string;
  phone: string;
  school: string;
  city: string;
  students: string;
  priority: string;
  notes: string;
}

type ContactField = keyof ContactFormData;
type FormErrors = Partial<Record<ContactField, string>>;
type SubmissionStatus = "idle" | "redirecting" | "opened" | "error";

const INITIAL_FORM_DATA: ContactFormData = {
  name: "",
  phone: "",
  school: "",
  city: "",
  students: "",
  priority: "",
  notes: "",
};

function validateField(field: ContactField, rawValue: string): string | undefined {
  const value = rawValue.trim();

  switch (field) {
    case "name": {
      if (!value) return "This field is required.";
      if (value.length < 2) return "Name must be at least 2 characters.";
      if (value.length > 100) return "Name must be 100 characters or fewer.";
      if (!/\p{L}/u.test(value)) return "Please enter a valid name.";
      return undefined;
    }
    case "phone": {
      if (!value) return "This field is required.";
      if (!PHONE_NUMBER_PATTERN.test(value)) return "Please enter a valid phone number.";
      return undefined;
    }
    case "school": {
      if (!value) return "This field is required.";
      if (value.length < 2) return "School name must be at least 2 characters.";
      if (value.length > 150) return "School name must be 150 characters or fewer.";
      if (!/[\p{L}\p{N}]/u.test(value)) return "Please enter a valid school name.";
      return undefined;
    }
    case "city": {
      if (!value) return "This field is required.";
      if (value.length < 2) return "City must be at least 2 characters.";
      if (value.length > 100) return "City must be 100 characters or fewer.";
      if (!/\p{L}/u.test(value)) return "Please enter a valid city.";
      return undefined;
    }
    case "notes": {
      if (value.length > 1000) return "Message must be 1000 characters or fewer.";
      return undefined;
    }
    default:
      return undefined;
  }
}

function validateForm(data: ContactFormData): FormErrors {
  const errors: FormErrors = {};
  const fieldsToValidate: ContactField[] = ["name", "phone", "school", "city", "notes"];

  for (const field of fieldsToValidate) {
    const error = validateField(field, data[field]);
    if (error) {
      errors[field] = error;
    }
  }

  return errors;
}

function buildWhatsAppMessage(data: ContactFormData): string {
  const name = data.name.trim();
  const phone = data.phone.trim();
  const school = data.school.trim();
  const city = data.city.trim();
  const students = data.students.trim();
  const priority = data.priority.trim();
  const notes = data.notes.trim();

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

export default function ContactPage() {
  const [formData, setFormData] = useState<ContactFormData>(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submissionStatus, setSubmissionStatus] = useState<SubmissionStatus>("idle");
  const [fallbackWhatsAppUrl, setFallbackWhatsAppUrl] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleFieldChange = (field: ContactField, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    if (errors[field]) {
      const nextError = validateField(field, value);
      setErrors((prev) => {
        if (!nextError) {
          const { [field]: _removed, ...rest } = prev;
          return rest;
        }
        return { ...prev, [field]: nextError };
      });
    }

    if (submissionStatus === "opened" || submissionStatus === "error") {
      setSubmissionStatus("idle");
      setFallbackWhatsAppUrl(null);
    }
  };

  const handleFieldBlur = (field: ContactField) => {
    const value = formData[field];
    if (!errors[field] && !value.trim()) {
      return;
    }

    const nextError = validateField(field, value);
    setErrors((prev) => {
      if (!nextError) {
        if (!prev[field]) return prev;
        const { [field]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [field]: nextError };
    });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isSubmittingRef.current) {
      return;
    }

    const validationErrors = validateForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmissionStatus("idle");
      setFallbackWhatsAppUrl(null);

      const firstErrorField = (["name", "phone", "school", "city", "notes"] as ContactField[]).find(
        (field) => validationErrors[field],
      );
      if (firstErrorField) {
        const element = document.getElementById(firstErrorField);
        element?.focus();
      }
      return;
    }

    setErrors({});

    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }

    isSubmittingRef.current = true;
    setSubmissionStatus("redirecting");
    setFallbackWhatsAppUrl(null);

    const message = buildWhatsAppMessage(formData);
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodedMessage}`;

    let opened = false;
    try {
      const whatsappWindow = window.open(whatsappUrl, "_blank");
      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.opener = null;
        opened = true;
      }
    } catch {
      opened = false;
    }

    redirectTimerRef.current = window.setTimeout(() => {
      redirectTimerRef.current = null;
      isSubmittingRef.current = false;

      if (opened) {
        setSubmissionStatus("opened");
      } else {
        setFallbackWhatsAppUrl(whatsappUrl);
        setSubmissionStatus("error");
      }
    }, REDIRECT_FEEDBACK_DELAY_MS);
  };

  return (
    <div className="flex-1 flex flex-col bg-background">
      <SEO
        title="Contact GuruCool | Book a walkthrough"
        description="Book a walkthrough or contact GuruCool to discuss your institution's workflows and plans."
        canonical="/contact"
      />
      <PageHeader
        variant="conversion"
        title="Contact Us"
        subtitle="Ready to transform your school's operations? We'd love to hear from you."
      />

      {/* Contact Content */}
      <section className="py-12 sm:py-16">
        <div className="site-canvas">
          <div className="w-full">
            <div className="grid lg:grid-cols-3 gap-12">
              {/* Contact Info */}
              <div className="lg:col-span-1">
                <h2 className="text-heading-xl font-bold text-foreground mb-6">Get in Touch</h2>

                <div className="space-y-6">
                  <div>
                    <h3 className="text-body-sm text-muted-foreground mb-2">Call or WhatsApp</h3>
                    <div className="space-y-2">
                      <a
                        href="tel:+917058905200"
                        className="flex items-center gap-3 text-body-md text-foreground hover:text-primary transition-colors"
                      >
                        <Phone className="w-5 h-5 text-primary" />
                        +91 70589 05200
                      </a>
                      <a
                        href="tel:+918692072767"
                        className="flex items-center gap-3 text-body-md text-foreground hover:text-primary transition-colors"
                      >
                        <Phone className="w-5 h-5 text-primary" />
                        +91 86920 72767
                      </a>
                      <a
                        href="tel:+919322815434"
                        className="flex items-center gap-3 text-body-md text-foreground hover:text-primary transition-colors"
                      >
                        <Phone className="w-5 h-5 text-primary" />
                        +91 93228 15434
                      </a>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-body-sm text-muted-foreground mb-2">Email</h3>
                    <a
                      href="mailto:edu.gurucool@gmail.com"
                      className="flex items-center gap-3 text-body-md text-foreground hover:text-primary transition-colors"
                    >
                      <Mail className="w-5 h-5 text-primary" />
                      edu.gurucool@gmail.com
                    </a>
                  </div>

                  <div>
                    <h3 className="text-body-sm text-muted-foreground mb-2">Location</h3>
                    <div className="flex items-start gap-3 text-body-md text-foreground">
                      <MapPin className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                      Thane, Maharashtra, India
                    </div>
                  </div>

                  <div>
                    <h3 className="text-body-sm text-muted-foreground mb-2">Response Time</h3>
                    <div className="flex items-center gap-3 text-body-md text-foreground">
                      <Clock className="w-5 h-5 text-primary" />
                      Usually within 2 hours
                    </div>
                  </div>
                </div>

                <div className="mt-8">
                  <Button asChild size="lg" className="w-full gap-2 bg-whatsapp hover:bg-whatsapp-hover">
                    <a
                      href="https://wa.me/917058905200?text=Hello%20Team%20GuruCool%2C%20I%20would%20like%20to%20get%20in%20touch."
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="w-5 h-5" />
                      Open WhatsApp
                    </a>
                  </Button>
                </div>

                {/* Partner/Careers Form CTA */}
                <div className="mt-8 p-6 bg-muted/30 rounded-xl border border-border/50">
                  <h3 className="text-heading-md font-bold text-foreground mb-2">Want to partner with us or apply?</h3>
                  <p className="text-body-sm text-muted-foreground mb-4">Use our form and we'll respond shortly.</p>
                  <a
                    href={FORM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-body-sm font-medium text-primary hover:underline"
                  >
                    Open Form <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Contact Form */}
              <div className="lg:col-span-2">
                <div className="bg-card rounded-2xl border border-border/50 p-8 shadow-premium">
                  <h2 className="text-heading-xl font-bold text-foreground mb-2">Book a walkthrough or ask a question</h2>
                  <p className="text-body-md text-muted-foreground mb-8">
                    Fill out the form below and we'll reach out via WhatsApp
                  </p>

                  <form onSubmit={handleSubmit} noValidate className="space-y-6" aria-label="Contact GuruCool">
                    <div className="grid sm:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="name">Name *</Label>
                        <Input
                          id="name"
                          name="name"
                          autoComplete="name"
                          value={formData.name}
                          onChange={(e) => handleFieldChange("name", e.target.value)}
                          onBlur={() => handleFieldBlur("name")}
                          placeholder="Your full name"
                          required
                          aria-required="true"
                          aria-invalid={Boolean(errors.name)}
                          aria-describedby={errors.name ? "name-error" : undefined}
                          className={errors.name ? "border-destructive focus-visible:ring-destructive" : undefined}
                        />
                        {errors.name && (
                          <p id="name-error" role="alert" className="text-body-sm font-medium text-destructive">
                            {errors.name}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone / WhatsApp *</Label>
                        <Input
                          id="phone"
                          name="tel"
                          type="tel"
                          autoComplete="tel"
                          value={formData.phone}
                          onChange={(e) => handleFieldChange("phone", e.target.value)}
                          onBlur={() => handleFieldBlur("phone")}
                          placeholder="+91 XXXXX XXXXX"
                          required
                          aria-required="true"
                          aria-invalid={Boolean(errors.phone)}
                          aria-describedby={errors.phone ? "phone-error" : undefined}
                          className={errors.phone ? "border-destructive focus-visible:ring-destructive" : undefined}
                        />
                        {errors.phone && (
                          <p id="phone-error" role="alert" className="text-body-sm font-medium text-destructive">
                            {errors.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="school">School Name *</Label>
                        <Input
                          id="school"
                          name="organization"
                          autoComplete="organization"
                          value={formData.school}
                          onChange={(e) => handleFieldChange("school", e.target.value)}
                          onBlur={() => handleFieldBlur("school")}
                          placeholder="Your school's name"
                          required
                          aria-required="true"
                          aria-invalid={Boolean(errors.school)}
                          aria-describedby={errors.school ? "school-error" : undefined}
                          className={errors.school ? "border-destructive focus-visible:ring-destructive" : undefined}
                        />
                        {errors.school && (
                          <p id="school-error" role="alert" className="text-body-sm font-medium text-destructive">
                            {errors.school}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="city">City *</Label>
                        <Input
                          id="city"
                          name="address-level2"
                          autoComplete="address-level2"
                          value={formData.city}
                          onChange={(e) => handleFieldChange("city", e.target.value)}
                          onBlur={() => handleFieldBlur("city")}
                          placeholder="City, State"
                          required
                          aria-required="true"
                          aria-invalid={Boolean(errors.city)}
                          aria-describedby={errors.city ? "city-error" : undefined}
                          className={errors.city ? "border-destructive focus-visible:ring-destructive" : undefined}
                        />
                        {errors.city && (
                          <p id="city-error" role="alert" className="text-body-sm font-medium text-destructive">
                            {errors.city}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="students">Number of Students</Label>
                        <Select
                          value={formData.students}
                          onValueChange={(value) => handleFieldChange("students", value)}
                        >
                          <SelectTrigger id="students" className="bg-background">
                            <SelectValue placeholder="Select range" />
                          </SelectTrigger>
                          <SelectContent className="bg-background">
                            {studentOptions.map((option) => (
                              <SelectItem key={option} value={option}>
                                {option}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="priority">Priority Area</Label>
                        <Select
                          value={formData.priority}
                          onValueChange={(value) => handleFieldChange("priority", value)}
                        >
                          <SelectTrigger id="priority" className="bg-background">
                            <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                          <SelectContent className="bg-background">
                            {priorityOptions.map((option) => (
                              <SelectItem key={option} value={option}>
                                {option}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="notes">Message (optional)</Label>
                      <Textarea
                        id="notes"
                        name="message"
                        value={formData.notes}
                        onChange={(e) => handleFieldChange("notes", e.target.value)}
                        onBlur={() => handleFieldBlur("notes")}
                        placeholder="Tell us more about what you're looking for..."
                        rows={4}
                        aria-invalid={Boolean(errors.notes)}
                        aria-describedby={errors.notes ? "notes-error" : undefined}
                        className={errors.notes ? "border-destructive focus-visible:ring-destructive" : undefined}
                      />
                      {errors.notes && (
                        <p id="notes-error" role="alert" className="text-body-sm font-medium text-destructive">
                          {errors.notes}
                        </p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      disabled={submissionStatus === "redirecting"}
                      aria-busy={submissionStatus === "redirecting"}
                      className="w-full gap-2 bg-whatsapp hover:bg-whatsapp-hover"
                      size="lg"
                    >
                      <MessageCircle className="w-5 h-5" />
                      {submissionStatus === "redirecting" ? "Opening WhatsApp..." : "Send via WhatsApp"}
                    </Button>

                    {submissionStatus === "redirecting" && (
                      <Alert
                        role="status"
                        aria-live="polite"
                        className="border-primary/30 bg-muted/40 text-foreground [&>svg]:text-primary"
                      >
                        <Info className="h-4 w-4" aria-hidden="true" />
                        <AlertTitle>Opening WhatsApp...</AlertTitle>
                        <AlertDescription>
                          WhatsApp is opening with your enquiry details. Please review and send the message on WhatsApp to complete your enquiry.
                        </AlertDescription>
                      </Alert>
                    )}

                    {submissionStatus === "opened" && (
                      <Alert
                        role="status"
                        aria-live="polite"
                        className="border-whatsapp/40 bg-whatsapp/10 text-foreground [&>svg]:text-whatsapp-hover"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <AlertTitle>WhatsApp opened — please send your message</AlertTitle>
                        <AlertDescription>
                          WhatsApp is opening with your enquiry details. Please send the message on WhatsApp to complete your enquiry.
                        </AlertDescription>
                      </Alert>
                    )}

                    {submissionStatus === "error" && (
                      <Alert variant="destructive" role="alert" aria-live="assertive">
                        <AlertCircle className="h-4 w-4" aria-hidden="true" />
                        <AlertTitle>Unable to open WhatsApp</AlertTitle>
                        <AlertDescription>
                          WhatsApp could not be opened automatically. Please try again or use the link below to open WhatsApp and send your message manually.
                          {fallbackWhatsAppUrl && (
                            <>
                              {" "}
                              <a
                                href={fallbackWhatsAppUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline font-medium hover:opacity-80"
                              >
                                Open WhatsApp directly
                              </a>
                            </>
                          )}
                        </AlertDescription>
                      </Alert>
                    )}
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
