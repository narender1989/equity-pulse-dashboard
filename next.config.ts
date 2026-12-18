import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server build in .next/standalone (for Docker or any Node server)
  output: "standalone",
};

export default nextConfig;
