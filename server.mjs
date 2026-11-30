import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const routes = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/store.mjs', ['store.mjs', 'text/javascript; charset=utf-8']],
  ['/app.mjs', ['app.mjs', 'text/javascript; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
]);
const port = Number(process.env.PORT || 8080);
createServer(async (req, res) => {
  const route = routes.get(req.url?.split('?')[0]);
  if (!route || !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    const [file, type] = route;
    const content = await readFile(new URL('./public/' + file, import.meta.url));
    res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch {
    res.writeHead(500).end('Unable to load the app');
  }
}).listen(port, '0.0.0.0', () => console.log('KirAnalytics listening on port ' + port));
