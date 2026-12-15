import { origin } from './share'
export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/mcp'] },
    sitemap: origin + '/sitemap.xml',
  }
}
