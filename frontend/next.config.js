/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Configure environment variables
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
    NEXT_PUBLIC_API_PATH: process.env.NEXT_PUBLIC_API_PATH || '/api/v1',
  },

  // Configure image domains
  images: {
    domains: ['localhost', 's3.amazonaws.com'],
  },
  
  // Configure webpack
  webpack: (config, { isServer }) => {
    // Emotion package fixes
    const emotionVendors = [
      '@emotion/react',
      '@emotion/styled',
      '@chakra-ui/react'
    ];
    
    config.watchOptions = {
      poll: 1000,
      aggregateTimeout: 300,
    };
    
    config.resolve.extensionAlias = {
      '.js': ['.js', '.ts', '.tsx'],
    };
    
    // Optimize emotion packages to reduce chunk size
    config.resolve.alias = {
      ...config.resolve.alias,
      '@emotion/core': '@emotion/react',
      'emotion-theming': '@emotion/react',
    };
    
    return config;
  },
  // Configure API routes
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: 'http://localhost:8000/api/v1/:path*',
      }
    ];
  },

  // Performance optimizations
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
    emotion: true, // Add emotion support for Chakra UI
  },

  // Security headers
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; connect-src 'self' https://*.supabase.co http://localhost:* http://127.0.0.1:*; img-src 'self' https: data:; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline';",
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
        ],
      },
    ];
  }
}

module.exports = nextConfig;
