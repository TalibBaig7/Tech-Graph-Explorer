/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    // Lint is run separately in CI; don't fail Vercel builds on warnings.
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
