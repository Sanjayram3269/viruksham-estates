// Notification channel and consent preferences for Phase 4

import type { NotificationChannel, NotificationPriority, ConsentRecord, NotificationCategory } from "./types";

export interface UserChannelPreferences {
  in_app: boolean;
  timezone: string;
  preferred_channel?: NotificationChannel;
  sla_hours: number;
}

export interface ChannelPreferences {
  email_enabled: boolean;
  whatsapp_enabled: boolean;
  in_app_enabled: boolean;
  event_specific: Record<NotificationCategory, boolean>;
}

export function defaultUserPreferences(): UserChannelPreferences {
  return {
    in_app: true,
    timezone: "Asia/Kolkata",
    sla_hours: 24,
  };
}

export function defaultChannelPreferences(): ChannelPreferences {
  return {
    email_enabled: true,
    whatsapp_enabled: false,
    in_app_enabled: true,
    event_specific: {} as Record<NotificationCategory, boolean>,
  };
}

export function hasConsent(
  consent: ConsentRecord | null,
  channel: NotificationChannel,
  consentType: "TRANSACTIONAL" | "MARKETING"
): boolean {
  if (!consent) return false;
  if (consent.granted && !consent.revoked_at) {
    if (consent.channel === channel && consent.consent_type === consentType) {
      return true;
    }
  }
  return false;
}

export function isConsentExpired(consent: ConsentRecord | null): boolean {
  if (!consent) return true;
  if (consent.revoked_at) return true;
  // Consent has an implicit SLA check
  if (consent.granted_at) {
    const granted = new Date(consent.granted_at);
    const now = new Date();
    // Consent expires after 30 days if not renewed
    const diffDays = (now.getTime() - granted.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays > 30;
  }
  return false;
}
