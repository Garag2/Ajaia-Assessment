import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every route in this app is user-specific, so we use classic dynamic
  // rendering instead of Cache Components. This keeps auth reads simple and
  // avoids wrapping every authenticated page in a Suspense boundary.
  cacheComponents: false,
  partialPrefetching: false,
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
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
