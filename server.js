const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  const reqUrl = (req.url || '/').split('?')[0];
  let filePath =
    reqUrl === '/'
      ? '/index.html'
      : reqUrl === '/ui' || reqUrl === '/ui/'
        ? '/ui.html'
        : reqUrl === '/mizzle' || reqUrl === '/mizzle/'
          ? '/mizzle.html'
          : reqUrl === '/harlow' || reqUrl === '/harlow/'
            ? '/harlow.html'
            : reqUrl === '/closet' || reqUrl === '/closet/'
              ? '/closet.html'
              : reqUrl === '/energy' || reqUrl === '/energy/'
                ? '/energy.html'
                : reqUrl === '/cache' || reqUrl === '/cache/'
                  ? '/cache.html'
                  : reqUrl === '/ui-directory' || reqUrl === '/ui-directory/'
                    ? '/ui-directory/index.html'
                    : reqUrl;
  const resolved = path.resolve(PUBLIC_DIR, '.' + filePath);

  // Prevent path traversal
  if (!resolved.startsWith(PUBLIC_DIR + path.sep) && resolved !== PUBLIC_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(resolved, (err, stats) => {
    if (err || !stats.isFile()) {
      const fallback = path.join(PUBLIC_DIR, 'index.html');
      fs.readFile(fallback, (fbErr, data) => {
        if (fbErr) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(data);
      });
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isCodeOrDoc = ['.html', '.css', '.js', '.json'].includes(ext);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': isCodeOrDoc ? 'no-cache' : 'public, max-age=86400',
    });
    fs.createReadStream(resolved).pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
