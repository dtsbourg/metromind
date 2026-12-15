const data = [
  './server/schema.sql',
  './sim/world.mjs',
  './sim/calibration.json',
  './sim/routes.bin',
  './sim/scenarios/*.bin',
  './public/rail.bin',
  './public/strategies.json',
  './public/tournament/*.json',
]
export default {
  devIndicators: false,
  async redirects() {
    return ['', '/fr'].map((prefix) => ({
      source: prefix + '/map',
      has: [{ type: 'query', key: 'players', value: '(?<seed>11|29|47)' }],
      destination: prefix + '/leaderboard?case=:seed',
      permanent: false,
    }))
  },
  reactStrictMode: true,
  serverExternalPackages: [
    '@modelcontextprotocol/sdk',
    'pg',
    '@napi-rs/canvas',
  ],
  outputFileTracingIncludes: {
    '/api/commute-card': [
      ...data,
      './node_modules/@fontsource/source-sans-3/files/source-sans-3-latin-800-normal.woff2',
    ],
    '/posters/**': [
      ...data,
      './public/ground12.webp',
      './node_modules/@fontsource/source-sans-3/files/source-sans-3-latin-{600,800,900}-normal.woff2',
    ],
    ...Object.fromEntries(
      [
        '/gallery',
        '/fr/gallery',
        '/map',
        '/fr/map',
        '/leaderboard',
        '/fr/leaderboard',
        '/api/standings',
        '/api/operate',
        '/api/game',
        '/api/agent',
        '/mcp',
      ].map((r) => [r, data]),
    ),
  },
}
