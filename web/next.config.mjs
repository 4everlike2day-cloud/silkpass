/** @type {import('next').NextConfig} */
const nextConfig = {
  // Сайт собирается в статические файлы (папка out/) и публикуется на Cloudflare Pages.
  output: 'export',
  images: {unoptimized: true},
  // Общая страница 404: у английской, русской и узбекской версий свои корневые макеты (свой <html lang>).
  experimental: {globalNotFound: true},
}
export default nextConfig
