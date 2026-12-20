"use client";

import React, { useState } from "react";
import { enquirySchema, EnquiryFormValues } from "@/lib/validations/enquiry";
import { Button } from "@/components/ui/button";
import { CheckCircle2, LoaderCircle, Send } from "lucide-react";

interface EnquiryFormProps {
  defaultProjectSlug?: string;
  /** For company-supplied work that is not a published database project. */
  interestLabel?: string;
  className?: string;
  projects?: { slug: string; title: string }[];
}

export function EnquiryForm({
  defaultProjectSlug = "",
  interestLabel,
  className,
  projects = [],
}: EnquiryFormProps) {
  const [formData, setFormData] = useState<EnquiryFormValues>({
    name: "",
    email: "",
    phone: "",
    projectSlug: defaultProjectSlug,
    enquiryType: defaultProjectSlug ? "PROJECT" : "GENERAL",
    preferredContact: "EMAIL",
    message: "",
    consent: false,
    website: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = event.target;
    const checked = (event.target as HTMLInputElement).checked;
    setFormData((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: "" }));
    if (status) setStatus(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    const parsed = enquirySchema.safeParse(formData);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        if (issue.path[0]) nextErrors[issue.path[0].toString()] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      // Company-supplied works are not database projects, so the work name travels
      // with the message as a general enquiry (the existing API contract stays intact).
      const payload = interestLabel
        ? { ...parsed.data, message: `Enquiry about: ${interestLabel}\n\n${parsed.data.message}` }
        : parsed.data;
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "We could not send your enquiry. Please try again.");
      setStatus({ kind: "success", message: body.message || "Thank you. Your enquiry has been received." });
      setFormData({ name: "", email: "", phone: "", projectSlug: defaultProjectSlug, enquiryType: defaultProjectSlug ? "PROJECT" : "GENERAL", preferredContact: "EMAIL", message: "", consent: false, website: "" });
    } catch (error) {
      setStatus({ kind: "error", message: error instanceof Error ? error.message : "We could not send your enquiry. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass =
    "w-full rounded-none border border-[#cdc4b4] bg-white px-4 py-3.5 text-[15px] text-[var(--charcoal)] outline-none transition placeholder:text-[#8d887d] focus:border-[var(--bronze)] focus:ring-2 focus:ring-[var(--bronze)]/15 disabled:opacity-60";
  const labelClass = "block text-[10px] font-bold uppercase tracking-[0.18em] text-[#4e594f]";

  return (
    <form onSubmit={handleSubmit} className={`space-y-5 ${className || ""}`} noValidate>
      <div className="absolute -left-[10000px]" aria-hidden="true">
        <label htmlFor="website">Leave this field empty</label>
        <input id="website" name="website" value={formData.website || ""} onChange={handleChange} tabIndex={-1} autoComplete="off" />
      </div>

      {status && (
        <div
          role={status.kind === "error" ? "alert" : "status"}
          className={`flex items-start gap-3 rounded-lg border p-4 text-sm leading-6 ${
            status.kind === "success"
              ? "border-[#bcd2bf] bg-[#eef4ea] text-[#28543a]"
              : "border-[#e5beb4] bg-[#fff1ed] text-[#943e30]"
          }`}
        >
          {status.kind === "success" ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <Send size={18} className="mt-0.5 shrink-0" />}
          <span>{status.message}</span>
        </div>
      )}

      {interestLabel ? (
        <p className="flex items-center gap-3 rounded-lg border border-[var(--line)] bg-[var(--ivory)] px-4 py-3 text-sm font-semibold text-[var(--charcoal)]">
          <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-[var(--bronze)]">Enquiring about</span>
          {interestLabel}
        </p>
      ) : defaultProjectSlug ? (
        <p className="text-sm font-semibold">
          Project interest: {projects.find((project) => project.slug === defaultProjectSlug)?.title || defaultProjectSlug.replaceAll("-", " ")}
        </p>
      ) : (
        <div className="space-y-2">
          <label htmlFor="projectSlug" className={labelClass}>Project interest</label>
          <select id="projectSlug" name="projectSlug" value={formData.projectSlug} onChange={handleChange} className={fieldClass} aria-invalid={Boolean(errors.projectSlug)} aria-describedby={errors.projectSlug ? "enquiry-project-error" : undefined}>
            <option value="">General enquiry / help me choose</option>
            {projects.map((project) => (
              <option key={project.slug} value={project.slug}>{project.title}</option>
            ))}
          </select>
          {errors.projectSlug && <p id="enquiry-project-error" role="alert" className="text-xs text-[#a33d2c]">{errors.projectSlug}</p>}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="name" className={labelClass}>Full name <span className="text-[var(--bronze)]">*</span></label>
          <input id="name" name="name" type="text" autoComplete="name" required minLength={2} value={formData.name} onChange={handleChange} className={fieldClass} placeholder="Your full name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "enquiry-name-error" : undefined} />
          {errors.name && <p id="enquiry-name-error" className="text-xs text-[#a33d2c]">{errors.name}</p>}
        </div>
        <div className="space-y-2">
          <label htmlFor="email" className={labelClass}>Email address <span className="text-[var(--bronze)]">*</span></label>
          <input id="email" name="email" type="email" autoComplete="email" required value={formData.email} onChange={handleChange} className={fieldClass} placeholder="you@example.com" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "enquiry-email-error" : undefined} />
          {errors.email && <p id="enquiry-email-error" className="text-xs text-[#a33d2c]">{errors.email}</p>}
        </div>
        <div className="space-y-2">
          <label htmlFor="phone" className={labelClass}>Phone number <span className="text-[var(--bronze)]">*</span></label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" required value={formData.phone} onChange={handleChange} className={fieldClass} placeholder="+91 00000 00000" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "enquiry-phone-error" : undefined} />
          {errors.phone && <p id="enquiry-phone-error" className="text-xs text-[#a33d2c]">{errors.phone}</p>}
        </div>
        <div className="space-y-2">
          <label htmlFor="enquiryType" className={labelClass}>Enquiry type <span className="text-[var(--bronze)]">*</span></label>
          <select id="enquiryType" name="enquiryType" value={formData.enquiryType} onChange={handleChange} className={fieldClass}>
            <option value="GENERAL">General enquiry</option>
            {!interestLabel && <option value="PROJECT">Project specific</option>}
            <option value="SITE_VISIT">Request a site visit</option>
            <option value="PARTNERSHIP">Partnership / investor</option>
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="preferredContact" className={labelClass}>Preferred contact method <span className="text-[var(--bronze)]">*</span></label>
        <select id="preferredContact" name="preferredContact" value={formData.preferredContact} onChange={handleChange} className={fieldClass}>
          <option value="EMAIL">Email</option>
          <option value="PHONE">Phone call</option>
          <option value="WHATSAPP">WhatsApp</option>
        </select>
      </div>

      <div className="space-y-2">
        <label htmlFor="message" className={labelClass}>How can we help? <span className="text-[var(--bronze)]">*</span></label>
        <textarea id="message" name="message" rows={4} required minLength={10} value={formData.message} onChange={handleChange} className={`${fieldClass} resize-y`} placeholder="Tell us what you are looking for…" aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "enquiry-message-error" : undefined} />
        {errors.message && <p id="enquiry-message-error" className="text-xs text-[#a33d2c]">{errors.message}</p>}
      </div>

      <div className="flex items-start gap-3 border-t border-[var(--line)] pt-5">
        <input id="consent" name="consent" type="checkbox" required checked={formData.consent} onChange={handleChange} className="mt-1 h-4 w-4 shrink-0 accent-[var(--bronze)]" aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? "enquiry-consent-error" : undefined} />
        <div>
          <label htmlFor="consent" className="text-xs leading-5 text-[#655f55]">I consent to being contacted by Viruksham Estates regarding this enquiry.</label>
          {errors.consent && <p id="enquiry-consent-error" className="mt-1 text-xs text-[#a33d2c]">{errors.consent}</p>}
        </div>
      </div>

      <Button type="submit" variant="primary" disabled={submitting} className="group flex w-full items-center justify-center gap-3 rounded-full bg-[var(--charcoal)] py-4 text-sm font-semibold text-[var(--cream)] transition hover:bg-[var(--bronze)] disabled:cursor-not-allowed disabled:opacity-70">
        {submitting ? (
          <>
            <LoaderCircle size={16} className="animate-spin" /> Sending enquiry…
          </>
        ) : (
          <>
            Send enquiry <Send size={15} className="transition group-hover:translate-x-1" />
          </>
        )}
      </Button>
      <p className="text-center text-[10px] leading-5 text-[#655f55]">
        Your details are used to respond to this enquiry. Please do not include sensitive financial or identity information.
      </p>
    </form>
  );
}
