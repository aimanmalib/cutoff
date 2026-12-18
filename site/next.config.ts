import type { NextConfig } from "next";

// BUILD_STANDALONE=1 is set by the Dockerfile only; `next start` (used by e2e) wants the default output.
const nextConfig: NextConfig = {
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  poweredByHeader: false,
  devIndicators: false,
  // content/ holds the judges' guide, the documents it links to (data/guide-docs.json) and the slides, read at request time (scripts/jana-laman.mjs copies them from docs/).
  outputFileTracingIncludes: {
    "/judges": ["./content/judges.md"],
    "/judges/[doc]": ["./content/*.md"],
    "/deck": ["./content/deck.pdf"],
  },
};

export default nextConfig;
