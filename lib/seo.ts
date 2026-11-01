// Canonical metadata is emitted only when the owner supplies a real public origin.
export function siteOrigin(): string | undefined {
  try {
    const value = process.env.NEXT_PUBLIC_SITE_URL;
    if (!value) return;
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return;
    return url.origin;
  } catch {
    return;
  }
}
export function pageMetadata(title: string, description: string, path: string) {
  const origin = siteOrigin();
  return {
    title,
    description,
    ...(origin ? { alternates: { canonical: `${origin}${path}` } } : {}),
    openGraph: {
      title,
      description,
      type: "website" as const,
      ...(origin ? { url: `${origin}${path}` } : {}),
    },
    twitter: { card: "summary_large_image" as const, title, description },
  };
}
