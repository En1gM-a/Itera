import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
const port = Number(process.env.PORT || 5173)
const entry = new URL('../dist/index.html', import.meta.url)
async function serve(req, res) {
  if (req.url?.split('?')[0] !== '/' && req.url?.split('?')[0] !== '/index.html') {
    res.writeHead(404).end()
    return
  }
  try {
    const html = await readFile(entry)
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(html)
  } catch {
    res.writeHead(503).end('Run npm run build, then reload.')
  }
}
function start(candidate) {
  const server = createServer(serve)
  server.once('error', (e) => {
    if (e.code === 'EADDRINUSE' && candidate < port + 10) start(candidate + 1)
    else throw e
  })
  server.listen(candidate, '127.0.0.1', () => {
    const url = 'http://localhost:' + candidate
    createServer(serve)
      .on('error', (e) => console.warn('IPv6 unavailable', e.code))
      .listen(candidate, '::1')
    console.log('Itera is running at ' + url)
    if (process.platform === 'win32' && process.argv.includes('--open')) {
      spawn('explorer.exe', ['http://127.0.0.1:' + candidate], {
        windowsHide: true,
        stdio: 'ignore',
      }).unref()
    }
  })
}
start(port)
