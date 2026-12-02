import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["pepper-tires-comparisons-isp.trycloudflare.com"],
  devIndicators: false,
  async rewrites() {
    return [
      {
        source: "/api/webapp/:path*",
        destination: "http://localhost:8000/api/webapp/:path*",
      },
      {
        source: "/static/:path*",
        destination: "http://localhost:8000/static/:path*",
      },
    ];
  },
};

export default nextConfig;