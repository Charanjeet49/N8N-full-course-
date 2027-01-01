/** @type {import('next').NextConfig} */
const nextConfig = {
  // Hostinger Node.js hosting standalone server chalata hai; content + private files bundle mein shaamil rahein
  output: 'standalone',
  outputFileTracingIncludes: {
    '/**': ['./.content/**/*', './storage/**/*'],
  },
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false, turbopackPluginRuntimeStrategy: 'workerThreads' },
  serverExternalPackages: ['@prisma/adapter-mariadb', 'mariadb'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      { source: '/(css|js|img)/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
    ];
  },
  async redirects() {
    return [{ source: '/mentor', destination: '/day/1/class', permanent: true }];
  },
};

export default nextConfig;
