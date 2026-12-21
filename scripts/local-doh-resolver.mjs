// Opt-in Node.js preload for local development on networks where UDP DNS
// returns loopback (127.0.0.1) for public hostnames.
//
// Usage:
//   node --import ./scripts/local-doh-resolver.mjs <script>
//   NODE_OPTIONS="--import ./scripts/local-doh-resolver.mjs" npm run check:supabase
//   npm run dev:local-dns
//
// How it works:
//   - The operating-system resolver is always tried first.
//   - Only when the system resolver returns loopback for a public domain name,
//     the lookup is retried through DNS-over-HTTPS (Cloudflare, then Google).
//   - No IP address is hardcoded or stored. Honest DNS answers are never changed.
//   - Applies only to Node processes that load this preload. The Windows DNS
//     configuration and the application code are not modified.

import dns from "node:dns";
import { promises as dnsPromises } from "node:dns";

const originalLookup = dns.lookup.bind(dns);
const originalPromisesLookup = dnsPromises.lookup.bind(dnsPromises);

const DOH_ENDPOINTS = [
  "https://cloudflare-dns.com/dns-query",
  "https://dns.google/resolve",
];
const cache = new Map();
let insideDohLookup = false;

function isLoopback(address) {
  return address === "127.0.0.1" || address === "::1" || address === "0.0.0.0";
}

function isPublicDomain(hostname) {
  if (!hostname || typeof hostname !== "string") return false;
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) return false;
  return host.includes(".");
}

async function resolveViaDoh(hostname) {
  const key = hostname.toLowerCase();
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.records;

  let wasInside = insideDohLookup;
  insideDohLookup = true;
  try {
    for (const endpoint of DOH_ENDPOINTS) {
      try {
        const response = await fetch(
          `${endpoint}?name=${encodeURIComponent(hostname)}&type=A`,
          {
            headers: { accept: "application/dns-json" },
            signal: AbortSignal.timeout(8000),
            redirect: "error",
          },
        );
        if (!response.ok) continue;
        const body = await response.json();
        const answers = Array.isArray(body?.Answer) ? body.Answer : [];
        const records = answers
          .filter((answer) => answer?.type === 1 && typeof answer.data === "string")
          .map((answer) => ({ address: answer.data, family: 4 }));
        if (records.length === 0) continue;
        const ttls = answers
          .map((answer) => (typeof answer.TTL === "number" ? answer.TTL : 60))
          .filter((ttl) => ttl > 0);
        const ttl = ttls.length > 0 ? Math.min(...ttls) : 60;
        cache.set(key, {
          expires: Date.now() + Math.max(30, Math.min(ttl, 300)) * 1000,
          records,
        });
        return records;
      } catch {
        // Try the next DNS-over-HTTPS endpoint.
      }
    }
    return null;
  } finally {
    insideDohLookup = wasInside;
  }
}

function normalizeOptions(options) {
  if (typeof options === "function") return { options: {}, callback: options };
  if (typeof options === "number") return { options: { family: options }, callback: null };
  return { options: options ?? {}, callback: null };
}

function formatRecords(records, options) {
  const family = typeof options.family === "number" ? options.family : 0;
  const allowed =
    family === 6 ? [] : family === 4 ? records : records;
  if (options.all) return allowed;
  return allowed[0] ?? null;
}

function originalLookupAsync(hostname, options) {
  return new Promise((resolve, reject) => {
    originalLookup(hostname, options, (error, address, family) => {
      if (error) reject(error);
      // With { all: true }, Node passes an array of { address, family }.
      else if (Array.isArray(address)) resolve(address);
      else resolve({ address, family });
    });
  });
}

function originalPromisesLookupAsync(hostname, options) {
  return originalPromisesLookup(hostname, options);
}

async function lookupWithDohFallback(hostname, options, runOriginal) {
  const original = await runOriginal(hostname, options);
  if (insideDohLookup || !isPublicDomain(hostname)) return original;
  const family = typeof options.family === "number" ? options.family : 0;
  if (family === 6) return original;

  const entries = Array.isArray(original)
    ? original
    : original
      ? [original]
      : [];
  const allLoopback =
    entries.length > 0 && entries.every((entry) => isLoopback(entry.address));

  if (!allLoopback) return original;

  const records = await resolveViaDoh(hostname);
  if (!records) return original;
  const formatted = formatRecords(records, options);
  return formatted ?? original;
}

// Patch the callback-style dns.lookup used by net.connect / undici fetch.
dns.lookup = function patchedLookup(hostname, options, callback) {
  const normalized = normalizeOptions(options);
  const cb = typeof callback === "function" ? callback : normalized.callback;
  const opts = typeof options === "function" ? {} : normalized.options;

  if (typeof cb !== "function") {
    return originalLookup(hostname, options, callback);
  }

  const host = typeof hostname === "string" ? hostname : hostname?.toString?.() ?? "";
  lookupWithDohFallback(host, opts, (name, lookupOptions) =>
    originalLookupAsync(name, lookupOptions),
  )
    .then((result) => {
      if (Array.isArray(result)) {
        cb(null, result.map((entry) => ({ ...entry })));
      } else if (result) {
        cb(null, result.address, result.family);
      } else {
        cb(null, undefined, undefined);
      }
    })
    .catch((error) => cb(error));
};

// Patch the promise API too, for code that imports node:dns/promises.
dnsPromises.lookup = function patchedPromisesLookup(hostname, options) {
  const host = typeof hostname === "string" ? hostname : String(hostname ?? "");
  const opts = normalizeOptions(options).options;
  return lookupWithDohFallback(host, opts, (name, lookupOptions) =>
    originalPromisesLookupAsync(name, lookupOptions),
  );
};
