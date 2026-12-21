/**
 * Wraps a Supabase request so it can never hang a login or admin route forever.
 * The timer is always cleared, and a later rejection of the original promise
 * cannot become an unhandled rejection because Promise.race holds a handler.
 */
export class RequestTimeoutError extends Error {
  constructor(message = "Request timed out") {
    super(message);
    this.name = "RequestTimeoutError";
  }
}

export function isTimeoutError(error: unknown): boolean {
  return (
    error instanceof RequestTimeoutError ||
    (error instanceof Error && error.name === "RequestTimeoutError")
  );
}

export async function withTimeout<T>(
  promise: PromiseLike<T>,
  timeoutMs: number,
  message = "Request timed out",
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race<T>([
      Promise.resolve(promise),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new RequestTimeoutError(message)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/** Default time limit for one authentication or profile request. */
export const AUTH_REQUEST_TIMEOUT_MS = 10_000;
