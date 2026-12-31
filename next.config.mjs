// next.config.mjs - MODIFIEZ votre fichier existant
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  images: {
    domains: [
      "images.unsplash.com",
      "via.placeholder.com",
      "blob.vercel-storage.com",
      "63rj7xefobpbdvlx.public.blob.vercel-storage.com",
    ],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "63rj7xefobpbdvlx.public.blob.vercel-storage.com",
        pathname: "/**",
      },
    ],
  },
  // Configuration importante pour Tailwind
  transpilePackages: ["framer-motion", "motion-dom", "motion-utils"],
  eslint: {
    // Activer la validation ESLint pendant les builds pour assurer la qualité du code
    ignoreDuringBuilds: false,
    dirs: ["src/app", "src/lib", "src/components", "src/context"],
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
      };
    }
    return config;
  },
};

export default nextConfig;
