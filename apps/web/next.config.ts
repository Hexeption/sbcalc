import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["prismarine-nbt"],
  transpilePackages: ["@workspace/ui"],
};

export default nextConfig;
