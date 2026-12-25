// Notification library barrel exports for Phase 4

export * from "./types";
export * from "./events";
export * from "./orchestrator";
export * from "./templates";
export * from "./preferences";
export * from "./idempotency";

// Provider adapters
export { send as resendSend, verifyWebhookSignature as resendVerifySignature, parseWebhookEvent as resendParseWebhook, renderTemplate as resendRenderTemplate } from "./providers/resend-email";
export { send as whatsappSend, verifyWebhookSignature as whatsappVerifySignature, parseWebhookEvent as whatsappParseWebhook } from "./providers/whatsapp-cloud";

// Types are already re-exported via `export * from "./types"`

// Worker module
export * from "./worker";
