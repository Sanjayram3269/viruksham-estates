// Shared design tokens for the editorial luxury system.
// CSS custom properties in app/globals.css hold the runtime values;
// this module exposes the same palette to TypeScript consumers.

export const colors = {
  forestGreen: "#1d4934",
  deepForest: "#142f22",
  leafGreen: "#2f7d4f",
  warmIvory: "#f5f1e8",
  cream: "#fbf8f2",
  warmSand: "#e9e2d5",
  charcoal: "#1d221e",
  bronze: "#9c744a",
  champagne: "#dfc9a7",
  mutedStone: "#66655c",
  softBorder: "#d8d0c2",
} as const;

export const spacing = {
  section: {
    mobile: "py-20",
    tablet: "sm:py-24",
    desktop: "lg:py-32",
  },
  container: {
    padding: "px-5 sm:px-8 lg:px-12",
    maxWidth: "max-w-[1400px]",
  },
  contentGap: {
    small: "gap-4",
    medium: "gap-6",
    large: "gap-10",
  },
} as const;

export const radii = {
  small: "rounded-md",
  medium: "rounded-xl",
  large: "rounded-[1.4rem]",
  pill: "rounded-full",
} as const;

export const shadows = {
  subtle: "0 8px 22px rgba(24, 26, 22, 0.05)",
  elevated: "0 24px 54px rgba(24, 26, 22, 0.11)",
} as const;

export const typography = {
  display: "font-display display-serif",
  kicker: "editorial-kicker",
  lead: "type-lead",
} as const;

export const designTokens = {
  colors,
  spacing,
  radii,
  shadows,
  typography,
} as const;
