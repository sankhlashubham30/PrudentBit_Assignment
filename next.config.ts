import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    domains: ["randomuser.me"], // add allowed domains
  },
  reactStrictMode: true,
};

export default nextConfig;
