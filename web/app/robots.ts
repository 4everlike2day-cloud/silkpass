import type {MetadataRoute} from 'next'

// welcome2.uz/robots.txt: всё открыто для поисковиков, кроме служебных адресов.
export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{userAgent: '*', allow: '/', disallow: ['/api/', '/cart', '/ru/cart', '/uz/cart']}],
    sitemap: 'https://welcome2.uz/sitemap.xml',
    host: 'https://welcome2.uz',
  }
}
