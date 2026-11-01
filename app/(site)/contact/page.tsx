import { pageMetadata } from "@/lib/seo";
import React from "react";
import { ContactSection } from "@/components/sections/contact-section";

export const metadata = pageMetadata("Contact Viruksham Estates", "Speak with the team about a property, site visit or project enquiry.", "/contact");

export default function ContactPage() {
  return <ContactSection />;
}
