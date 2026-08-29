/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  optimizeFonts: false,
  eslint: {
    // Lint is run separately in CI; don't fail Vercel builds on warnings.
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
