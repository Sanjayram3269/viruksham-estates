// Per-instance protection; use a trusted proxy and shared store before scaling replicas.
const windows = new Map<string, { count: number; expires: number }>();
export function consumeEnquiryLimit(key: string, now = Date.now()) {
  for (const [id, entry] of windows) if (entry.expires <= now) windows.delete(id);
  const entry = windows.get(key) ?? { count: 0, expires: now + 15 * 60_000 };
  entry.count++;
  windows.set(key, entry);
  return entry.count <= 5;
}
