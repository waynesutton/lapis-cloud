import { readFileSync, readdirSync } from 'node:fs'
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
        .replace(/content="\/lapis-cloud-og\.png"/g, `content="${base}/lapis-cloud-og.png"`)
        .replace(
          '<meta property="og:type"',
          `<link rel="canonical" href="${base}/" />\n    <meta property="og:url" content="${base}/" />\n    <meta property="og:type"`,
        )
    },
  }
}

// Only the public guides get raw URLs. The other project notes stay out of dist.
function markdownPages(): Plugin {
  const pages = () => readdirSync('docs/cloud').filter(name => name.endsWith('.md'))
  const source = (name: string) => readFileSync('docs/cloud/' + name, 'utf8')
  return {
    name: 'cloud-docs',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0]
        const name = path === '/docs.md' ? 'index.md' : path?.match(/^\/docs\/([a-z0-9-]+\.md)$/)?.[1]
        if (!name || !pages().includes(name)) return next()
        res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
        res.end(source(name))
      })
    },
    generateBundle() {
      for (const name of pages()) {
        this.emitFile({ type: 'asset', fileName: 'docs/' + name, source: source(name) })
      }
      this.emitFile({ type: 'asset', fileName: 'docs.md', source: source('index.md') })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return { plugins: [react(), markdownPages(), siteUrlTags(env.VITE_PUBLIC_SITE_URL)] }
})
