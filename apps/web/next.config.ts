import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Suppress turbopack/webpack conflict warning (next-pwa uses webpack config)
  turbopack: {},
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ];
  },
};

export default nextConfig;
