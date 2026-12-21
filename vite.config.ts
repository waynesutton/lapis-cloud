import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

// Share previews need absolute URLs. Set VITE_PUBLIC_SITE_URL to your site's
// origin to add a canonical link and absolute preview image URLs. Unset, the
// page keeps relative paths, so a fork never points at someone else's domain.
function siteUrlTags(origin: string | undefined): Plugin {
  const base = origin?.trim().replace(/\/+$/, '')
  return {
    name: 'lapis-site-url',
    transformIndexHtml(html) {
      if (!base) return html
      return html
        .replace(/content="\/lapis-sync-og\.png"/g, `content="${base}/lapis-sync-og.png"`)
        .replace(
          '<meta property="og:type"',
          `<link rel="canonical" href="${base}/" />\n    <meta property="og:url" content="${base}/" />\n    <meta property="og:type"`,
        )
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return { plugins: [react(), siteUrlTags(env.VITE_PUBLIC_SITE_URL)] }
})
