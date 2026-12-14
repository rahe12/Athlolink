/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable standalone output for Docker deployment
  output: 'standalone',

  // Allow images from common CDN and avatar domains
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.athlolink.com' },
      { protocol: 'https', hostname: '*.amazonaws.com' },
      { protocol: 'https', hostname: '*.r2.cloudflarestorage.com' },
      { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
    ],
  },

  // Suppress some common Next.js warnings in production logs
  logging: {
    fetches: {
      fullUrl: false,
    },
  },

  // Reduce static worker concurrency to prevent OOM crashes on Windows
  experimental: {
    workerThreads: false,
    cpus: 1,
  },
};

export default nextConfig;
