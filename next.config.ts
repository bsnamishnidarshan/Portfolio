import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: "/resume/Namish_Resume.pdf",
        destination: "/resume/Namish_Resume_Master.pdf",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
