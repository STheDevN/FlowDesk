import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: {
    appIsrStatus: false, // Hides the static/dynamic route indicator
    buildActivity: false, // Hides the compiling indicator
  },
};

export default nextConfig;
