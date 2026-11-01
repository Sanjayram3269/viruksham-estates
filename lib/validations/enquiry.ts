import { z } from "zod";

export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address").max(254),
  phone: z.string().trim().transform(value => value.replace(/[\s()-]/g, "")).refine(value => /^\+?[1-9]\d{9,14}$/.test(value) && !/^(\+?)(\d)\2+$/.test(value), "Enter a valid phone number with country code, for example +91 98765 43210"),
  projectSlug: z.string().optional(),
  enquiryType: z.enum(["GENERAL", "PROJECT", "SITE_VISIT", "PARTNERSHIP"]),
  preferredContact: z.enum(["PHONE", "EMAIL", "WHATSAPP"]),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(5000),
  website: z.string().max(200).optional(),
  consent: z.boolean().refine((val) => val === true, {
    message: "You must consent to be contacted regarding your enquiry",
  }),
}).superRefine((value, context) => {
  if (value.enquiryType === "PROJECT" && !value.projectSlug?.trim()) context.addIssue({ code: "custom", path: ["projectSlug"], message: "Select a published project, or choose a general enquiry." });
});

export type EnquiryFormValues = z.infer<typeof enquirySchema>;
