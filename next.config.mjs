/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Hides the "N Issue" dev overlay badge — errors still visible in DevTools console
  devIndicators: false,
}

export default nextConfig
