// Client-side attribution capture for Phase 4 Milestone 2
// Stores first-touch and latest-touch attribution in sessionStorage
// Works across internal navigation until session ends

export type AttributionSource =
  | "DIRECT"
  | "ORGANIC_SEARCH"
  | "PAID_SEARCH"
  | "SOCIAL"
  | "REFERRAL"
  | "CAMPAIGN"
  | "OTHER";

export interface AttributionTouch {
  source: AttributionSource;
  medium: string;
  campaign: string | null;
  content: string | null;
  term: string | null;
  landingPage: string;
  capturedAt: string;
}

export interface AttributionData {
  firstTouch: AttributionTouch;
  latestTouch: AttributionTouch;
  referringUrl: string | null;
}

const STORAGE_KEY = "viruksham_attribution";
const FIRST_TOUCH_KEY = "viruksham_first_touch";

function getCurrentPathname(): string {
  try {
    return window.location.pathname + window.location.search;
  } catch {
    return "/";
  }
}

function getReferrer(): string | null {
  try {
    return document.referrer || null;
  } catch {
    return null;
  }
}

function getUtmParams(): {
  source: string | null;
  medium: string | null;
  campaign: string | null;
  content: string | null;
  term: string | null;
} {
  const search = new URLSearchParams(window.location.search);
  return {
    source: search.get("utm_source") || null,
    medium: search.get("utm_medium") || null,
    campaign: search.get("utm_campaign") || null,
    content: search.get("utm_content") || null,
    term: search.get("utm_term") || null,
  };
}

function getSourceCategory(medium: string | null, referrer: string | null): AttributionSource {
  if (medium) {
    switch (medium.toLowerCase()) {
      case "organic":
        return "ORGANIC_SEARCH";
      case "paid":
      case "cpc":
      case "ppc":
        return "PAID_SEARCH";
      case "social":
        return "SOCIAL";
      case "referral":
        return "REFERRAL";
      case "direct":
        return "DIRECT";
      case "email":
        return "CAMPAIGN";
      default:
        return "OTHER";
    }
  }
  if (referrer) {
    try {
      const refHost = new URL(referrer).host;
      if (refHost.includes("google") || refHost.includes("bing") || refHost.includes("yahoo")) {
        return "ORGANIC_SEARCH";
      }
      if (refHost.includes("facebook") || refHost.includes("twitter") || refHost.includes("linkedin") || refHost.includes("instagram")) {
        return "SOCIAL";
      }
      if (refHost !== window.location.host) {
        return "REFERRAL";
      }
    } catch {
      // Ignore
    }
  }
  return "DIRECT";
}

export function updateLatestAttribution(): AttributionData {
  const referringUrl = getReferrer();
  const utm = getUtmParams();
  const currentPathname = getCurrentPathname();

  const source = getSourceCategory(utm.medium, referringUrl);
  const medium = utm.medium || (referringUrl ? "referral" : "direct");

  const newLatest: AttributionTouch = {
    source,
    medium,
    campaign: utm.campaign || null,
    content: utm.content || null,
    term: utm.term || null,
    landingPage: currentPathname,
    capturedAt: new Date().toISOString(),
  };

  const existing = loadExistingAttribution();
  let firstTouch: AttributionTouch;

  if (existing) {
    firstTouch = existing.firstTouch;
  } else {
    // Check if first touch was stored in a previous session
    try {
      const stored = sessionStorage.getItem(FIRST_TOUCH_KEY);
      firstTouch = stored ? JSON.parse(stored) : newLatest;
    } catch {
      firstTouch = newLatest;
    }
  }

  const data: AttributionData = {
    firstTouch,
    latestTouch: newLatest,
    referringUrl,
  };

  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    if (!sessionStorage.getItem(FIRST_TOUCH_KEY)) {
      sessionStorage.setItem(FIRST_TOUCH_KEY, JSON.stringify(firstTouch));
    }
  } catch {
    // SessionStorage not available
  }

  return data;
}

export function loadExistingAttribution(): AttributionData | null {
  try {
    const data = sessionStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export function getFirstTouch(): AttributionTouch | null {
  try {
    const data = sessionStorage.getItem(FIRST_TOUCH_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export function initializeAttribution(): void {
  updateLatestAttribution();

  if (!sessionStorage.getItem(FIRST_TOUCH_KEY)) {
    const utm = getUtmParams();
    const ref = getReferrer();
    const firstTouch: AttributionTouch = {
      source: getSourceCategory(utm.medium, ref),
      medium: utm.medium || (ref ? "referral" : "direct"),
      campaign: utm.campaign || null,
      content: utm.content || null,
      term: utm.term || null,
      landingPage: getCurrentPathname(),
      capturedAt: new Date().toISOString(),
    };
    sessionStorage.setItem(FIRST_TOUCH_KEY, JSON.stringify(firstTouch));
  }
}

// Get attribution data formatted for server submission
export function getAttributionForServer(): {
  first_landing_page: string;
  latest_landing_page: string;
  referring_url: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  source_category: AttributionSource | null;
} {
  const attribution = loadExistingAttribution() || updateLatestAttribution();
  const utm = getUtmParams();

  return {
    first_landing_page: attribution.firstTouch.landingPage,
    latest_landing_page: attribution.latestTouch.landingPage,
    referring_url: attribution.referringUrl,
    utm_source: utm.source,
    utm_medium: utm.medium,
    utm_campaign: utm.campaign,
    utm_content: utm.content,
    utm_term: utm.term,
    source_category: attribution.latestTouch.source,
  };
}
