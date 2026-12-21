import { z } from "zod";

export const CONTENT_TYPES = [
  "team_members",
  "testimonials",
  "company_timeline",
  "construction_services",
] as const;

export type ContentType = (typeof CONTENT_TYPES)[number];

const displayOrder = z.number().int().min(0).max(10000).optional();
const published = z.union([z.boolean(), z.enum(["true", "false"])]).optional();
const optionalText = (max: number) => z.string().trim().max(max).optional().nullable();
const optionalAsset = z
  .union([
    z.literal(""),
    z
      .string()
      .trim()
      .max(2000)
      .regex(/^(https:\/\/[^\s]+|\/[^\s]*)$/, "Use an HTTPS URL or a site-relative path"),
  ])
  .optional();

export const contentSchemas = {
  team_members: z.object({
    name: z.string().trim().min(1).max(200),
    role: z.string().trim().min(1).max(200),
    bio: optionalText(5000),
    image_url: optionalAsset,
    display_order: displayOrder,
    is_published: published,
  }),
  testimonials: z.object({
    author: z.string().trim().min(1).max(200),
    role: optionalText(200),
    quote: z.string().trim().min(1).max(5000),
    project_title: optionalText(200),
    display_order: displayOrder,
    is_published: published,
  }),
  company_timeline: z.object({
    year: z.string().trim().min(1).max(30),
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().min(1).max(5000),
    display_order: displayOrder,
    is_published: published,
  }),
  construction_services: z.object({
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words with hyphens for the slug")
      .max(150),
    title: z.string().trim().min(1).max(200),
    service_type: z.enum([
      "TURNKEY_CONSTRUCTION",
      "ARCHITECTURAL_DESIGN",
      "INTERIOR_BUILD",
      "RENOVATION",
    ]),
    description: z.string().trim().min(1).max(10000),
    estimated_cost_per_sqft: optionalText(200),
    typical_timeline: optionalText(200),
    included_deliverables: z
      .union([z.string().max(5000), z.array(z.string().trim().max(200)).max(50)])
      .optional(),
    is_published: published,
    display_order: displayOrder,
  }),
} satisfies Record<ContentType, z.ZodType>;

export function isContentType(value: unknown): value is ContentType {
  return typeof value === "string" && (CONTENT_TYPES as readonly string[]).includes(value);
}

export function toBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

export function toStringList(value: unknown): string[] | undefined {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return undefined;
}
