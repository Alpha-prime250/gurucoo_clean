import { act, fireEvent, render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import ContactPage from "@/pages/ContactPage";

const renderContact = () =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={["/contact"]}>
        <ContactPage />
      </MemoryRouter>
    </HelmetProvider>,
  );

const submitForm = () => fireEvent.click(screen.getByRole("button", { name: /Send via WhatsApp/i }));
const fill = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ContactPage", () => {
  it("validates required fields, whitespace, phone format, and clears errors on fix", () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    renderContact();

    submitForm();
    expect(screen.getAllByText("This field is required.")).toHaveLength(4);
    expect(openSpy).not.toHaveBeenCalled();

    fill(/^Name \*/i, "   ");
    submitForm();
    expect(screen.getAllByText("This field is required.")).toHaveLength(4);

    fill(/^Name \*/i, "Ananya Sharma");
    expect(screen.getAllByText("This field is required.")).toHaveLength(3);

    for (const badPhone of ["12345", "abcdef", "+91 12345"]) {
      fill(/Phone \/ WhatsApp \*/i, badPhone);
      submitForm();
      expect(screen.getByText("Please enter a valid phone number.")).toBeInTheDocument();
    }

    fill(/Phone \/ WhatsApp \*/i, "+91 98765 43210");
    expect(screen.queryByText("Please enter a valid phone number.")).not.toBeInTheDocument();
    expect(openSpy).not.toHaveBeenCalled();
  });

  it("formats WhatsApp message with trimmed inputs, prevents double submit, and shows send instruction", () => {
    vi.useFakeTimers();
    const fakeWin = { closed: false, opener: {} } as unknown as Window;
    const openSpy = vi.spyOn(window, "open").mockReturnValue(fakeWin);
    renderContact();

    fill(/^Name \*/i, "  Ananya Sharma  ");
    fill(/Phone \/ WhatsApp \*/i, "  +91 98765 43210  ");
    fill(/School Name \*/i, "  Sunrise Public School  ");
    fill(/City \*/i, "  Thane  ");

    submitForm();
    expect(screen.getByRole("button", { name: /Opening WhatsApp/i })).toBeDisabled();
    fireEvent.submit(screen.getByRole("form", { name: /Contact GuruCool/i }));
    expect(openSpy).toHaveBeenCalledTimes(1);

    const url = String(openSpy.mock.calls[0][0]);
    expect(url.startsWith("https://wa.me/917058905200?text=")).toBe(true);
    expect(decodeURIComponent(url.split("?text=")[1])).toBe(
      [
        "Hello GuruCool Team,",
        "",
        "I would like to enquire about your services.",
        "",
        "Name: Ananya Sharma",
        "Phone / WhatsApp: +91 98765 43210",
        "School Name: Sunrise Public School",
        "City: Thane",
        "Number of Students: Not specified",
        "Priority Area: Not specified",
        "Message: Not provided",
        "",
        "Looking forward to hearing from you.",
        "",
        "Thank you!",
      ].join("\n"),
    );

    act(() => {
      vi.advanceTimersByTime(450);
    });

    expect(screen.getByText("WhatsApp opened — please send your message")).toBeInTheDocument();
    expect(screen.getByText(/Please send the message on WhatsApp to complete your enquiry/i)).toBeInTheDocument();
    expect(screen.queryByText(/Enquiry submitted successfully/i)).not.toBeInTheDocument();
  });

  it("encodes special characters and shows fallback alert when popup is blocked", () => {
    vi.useFakeTimers();
    const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
    renderContact();

    fill(/^Name \*/i, "Rohan Mehta");
    fill(/Phone \/ WhatsApp \*/i, "9876543210");
    fill(/School Name \*/i, "Green Valley High");
    fill(/City \*/i, "Pune");
    fill(/Message \(optional\)/i, "Fees & Attendance + 100%?\nCall back");

    submitForm();
    const url = String(openSpy.mock.calls[0][0]);
    expect(url).toContain("Fees%20%26%20Attendance%20%2B%20100%25%3F%0ACall%20back");

    act(() => {
      vi.advanceTimersByTime(450);
    });

    expect(screen.getByText("Unable to open WhatsApp")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open WhatsApp directly/i })).toHaveAttribute("href", url);
  });

  it("accepts valid 10-digit numbers (any starting digit 0-9), unspaced +91, and spaced +91", () => {
    vi.useFakeTimers();
    const fakeWin = { closed: false, opener: {} } as unknown as Window;
    const openSpy = vi.spyOn(window, "open").mockReturnValue(fakeWin);
    renderContact();

    fill(/^Name \*/i, "Ananya Sharma");
    fill(/School Name \*/i, "Sunrise Public School");
    fill(/City \*/i, "Thane");

    const validPhones = [
      "9876543210",
      "1234567890",
      "0123456789",
      "98765 43210",
      "+919876543210",
      "+91 9876543210",
      "+91 98765 43210",
      "+91 01234 56789",
    ];

    validPhones.forEach((validPhone, index) => {
      fill(/Phone \/ WhatsApp \*/i, validPhone);
      expect((screen.getByLabelText(/Phone \/ WhatsApp \*/i) as HTMLInputElement).value).toBe(validPhone);

      submitForm();

      expect(screen.queryByText("Please enter a valid phone number.")).not.toBeInTheDocument();
      expect(openSpy).toHaveBeenCalledTimes(index + 1);

      const url = String(openSpy.mock.calls[index][0]);
      expect(url.startsWith("https://wa.me/917058905200?text=")).toBe(true);
      expect(decodeURIComponent(url.split("?text=")[1])).toContain(`Phone / WhatsApp: ${validPhone}`);

      act(() => {
        vi.advanceTimersByTime(450);
      });
    });
  });

  it("rejects short, long, non-+91 country code, alphabetic, and malformed phone inputs without opening WhatsApp", () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    renderContact();

    fill(/^Name \*/i, "Ananya Sharma");
    fill(/School Name \*/i, "Sunrise Public School");
    fill(/City \*/i, "Thane");

    const invalidPhones = [
      "123456789",       // shorter than 10 digits
      "+91 12345",       // shorter than 10 digits with +91
      "12345678901",     // longer than 10 digits
      "+9198765432101",  // longer than 10 digits with +91
      "+1 9876543210",   // another country code
      "+44 7911123456",  // another country code
      "abcdef",          // alphabetic characters
      "98765abc10",      // alphabetic characters mixed with digits
      "98765-43210",     // unsupported separator
      "(987) 654-3210",  // malformed input
    ];

    for (const badPhone of invalidPhones) {
      fill(/Phone \/ WhatsApp \*/i, badPhone);
      submitForm();

      expect((screen.getByLabelText(/Phone \/ WhatsApp \*/i) as HTMLInputElement).value).toBe(badPhone);
      expect(screen.getByText("Please enter a valid phone number.")).toBeInTheDocument();
      expect(openSpy).not.toHaveBeenCalled();
    }
  });
});
