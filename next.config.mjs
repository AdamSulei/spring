/** @type {import('next').NextConfig} */
const nextConfig = {
  // Output standalone for Vercel/Docker deployments
  output: "standalone",

  // Experimental features
  experimental: {
    // Optimize server components
    serverComponentsExternalPackages: ["@prisma/client", "prisma"],
  },

  // Image optimization
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
    ],
  },

  // Webpack configuration for ReactFlow SSR compatibility
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }
    return config;
  },

  // TypeScript - allow build even with type errors (for iterative development)
  typescript: {
    ignoreBuildErrors: false,
  },

  // ESLint - enforce during build
  eslint: {
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
