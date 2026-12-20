import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // No external image hosts are needed: all public imagery is company-supplied and local.
    remotePatterns: [],
  },
  experimental: {
    agentFeedback: true,
  },
  partialPrefetching: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
