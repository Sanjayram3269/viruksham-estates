// Idempotency key generation and validation for Phase 4

import { createHash } from "crypto";

export function generateIdempotencyKey(
  event: string,
  entityId: string,
  recipientId: string,
  channel: string
): string {
  const input = `${event}:${entityId}:${recipientId}:${channel}`;
  return createHash("sha256").update(input).digest("hex");
}

export function validateIdempotencyKey(key: string): boolean {
  return /^[a-f0-9]{64}$/.test(key);
}

export function isDuplicateError(error: unknown): boolean {
  if (error instanceof Error) {
    return (
      error.message.includes("duplicate") ||
      error.message.includes("unique constraint") ||
      error.message.includes("already exists")
    );
  }
  return false;
}
