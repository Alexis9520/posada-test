const apiUrl = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "")

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Proxy para evitar CORS del backend
  async rewrites() {
    if (!apiUrl) return []
    return [
      {
        source: '/api-proxy/:path*',
        destination: `${apiUrl}/:path*`,
      },
    ]
  },
  allowedDevOrigins: ['*'],
}

export default nextConfig
