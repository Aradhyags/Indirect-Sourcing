import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/query',
        destination: 'https://indsource.aradhya.gs/api/query',
      },
    ];
  },
};

export default nextConfig;
