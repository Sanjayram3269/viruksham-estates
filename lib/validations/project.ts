import { z } from "zod";
const textList = z
  .union([z.string().max(10000), z.array(z.string().trim().max(200)).max(50)])
  .optional();
export const projectPayload = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/)
    .max(180)
    .optional(),
  category: z.enum(["RESIDENTIAL", "PLOTS", "CONSTRUCTION", "COMMERCIAL"]),
  status: z.enum(["LIVE", "ONGOING", "COMPLETED", "UPCOMING", "SOLD_OUT"]),
  location: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(10000),
  subtitle: z.string().max(500).optional(),
  overview: z.string().max(20000).optional(),
  pricing: z.string().max(500).optional(),
  availability: z.string().max(500).optional(),
  highlights: textList,
  amenities: textList,
  is_published: z.union([z.boolean(), z.enum(["true", "false"])]).optional(),
  display_order: z.number().int().min(0).max(100000).optional(),
  coordinates: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    })
    .nullable()
    .optional(),
});
