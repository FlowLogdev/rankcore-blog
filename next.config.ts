import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Nearly every page reads the login session, so use the classic dynamic model.
  cacheComponents: false,
  experimental: {
    // Long posts (20k+ characters) are submitted through server actions.
    serverActions: { bodySizeLimit: "4mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [{
      source: "/:refundPath(refund|refunds|refund\\.html|refunds\\.html)",
      destination: "/refund-policy",
      permanent: true,
    }, {
      source: "/courses/rag-from-your-first-search-to-production-ai",
      destination: "/courses/rag",
      permanent: true,
    }, {
      // Signup and password recovery email callbacks are registered on the blog origin.
      source: "/:authPath(signup|forgot-password)",
      has: [{ type: "host", value: "linux\\.simulator\\.rankcore\\.ai" }],
      destination: "https://blog.rankcore.ai/:authPath",
      permanent: false,
    }];
  },
  async rewrites() {
    return {
      beforeFiles: [{
        source: "/",
        has: [{ type: "host", value: "linux\\.simulator\\.rankcore\\.ai" }],
        destination: "/linux-simulator",
      }],
      afterFiles: [
        { source: "/feed.xml", destination: "/rss.xml" },
        { source: "/feed", destination: "/rss.xml" },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
