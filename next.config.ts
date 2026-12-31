import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts"],
    ...(process.env.NODE_ENV === "development"
      ? {
          serverActions: {
            allowedOrigins: ["localhost:3000", "*.devtunnels.ms", "*.trycloudflare.com"],
          },
        }
      : {}),
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
};

export default nextConfig;
