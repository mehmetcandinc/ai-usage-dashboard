import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// İçerik Güvenlik Politikası (CSP): sayfa yalnız kendi sitesine ve fiyat dosyasına bağlanabilir.
// Gerçek kullanım verisi tarayıcıda okunur; bu kural onun başka bir adrese gönderilmesini engeller.
// Yalnız derlenmiş sürüme eklenir (geliştirme sunucusunun anlık yenilemesi satır içi betik kullanır).
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self' https://raw.githubusercontent.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

const cspPlugin = (): Plugin => ({
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
  ],
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), cspPlugin()],
})
