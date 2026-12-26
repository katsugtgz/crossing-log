import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
const dir = resolve('public')
const types = {
  '.js': 'text/javascript',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.mp4': 'video/mp4',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
}
export const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    const file = resolve(
      dir,
      '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)),
    )
    if (!file.startsWith(dir + sep) || !types[extname(file)]) throw Error()
    const body = await readFile(file)
    res.writeHead(200, {
      'Content-Type': types[extname(file)],
      'Content-Length': body.length,
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(body)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
})
if (process.argv[1] === import.meta.filename)
  server.listen(Number(process.env.PORT || 4188), '127.0.0.1', () =>
    console.log('http://127.0.0.1:' + server.address().port),
  )
