import 'dotenv/config'
export default {
  devIndicators: false,
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination:
          (process.env.API_INTERNAL_URL || 'http://127.0.0.1:4101/api') +
          '/:path*',
      },
    ]
  },
}
