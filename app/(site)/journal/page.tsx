import { pageMetadata } from "@/lib/seo";
import React from "react";
import { JournalGrid } from "@/components/sections/journal-grid";

export const metadata = pageMetadata("Journal | Viruksham Estates", "Published perspectives on property, place and the company journey.", "/journal");

export default function JournalPage() {
  return <JournalGrid />;
}
