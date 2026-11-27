import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Linting is handled by the root ESLint flat config.
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
