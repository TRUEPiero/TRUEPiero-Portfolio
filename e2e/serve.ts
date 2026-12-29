import { join } from 'node:path'

// Раздаём только файлы, которые попали в статическую сборку Nuxt.
const root = '.output/public'
const basePath = process.env.PLAYWRIGHT_BASE_PATH || '/'
const files = new Map<string, string>()
for (const name of new Bun.Glob('**/*').scanSync({ cwd: root, onlyFiles: true })) {
  files.set('/' + name.replaceAll('\\', '/'), join(root, name))
}

Bun.serve({
  hostname: '127.0.0.1',
  port: 4173,
  fetch(request) {
    const { pathname } = new URL(request.url)
    if (!pathname.startsWith(basePath)) {
      return new Response('Not found', { status: 404 })
    }

    const relativePath = pathname.slice(basePath.length) || 'index.html'
    const file = files.get('/' + relativePath)
    return file ? new Response(Bun.file(file)) : new Response('Not found', { status: 404 })
  },
})
