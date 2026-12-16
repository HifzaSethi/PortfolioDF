import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

/**
 * Optional pre-render snapshotter when Playwright is installed in the environment.
 * Usage: node scripts/snapshot-ssr.mjs
 * Safely exits cleanly if Playwright is not installed so standard builds never fail.
 */
async function main() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.log('[snapshot-ssr] Playwright not installed; skipping optional full-DOM pre-render.');
    return;
  }

  const distDir = path.join(process.cwd(), 'dist');
  const routesJson = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'src/config/routes-data.json'), 'utf8')
  );

  const server = http.createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
    let filePath = path.join(distDir, reqPath === '/' ? 'index.html' : reqPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!fs.existsSync(filePath)) {
      filePath = path.join(distDir, 'index.html');
    }
    const ext = path.extname(filePath);
    const mime =
      ext === '.html'
        ? 'text/html; charset=utf-8'
        : ext === '.js'
          ? 'application/javascript'
          : ext === '.css'
            ? 'text/css'
            : ext === '.svg'
              ? 'image/svg+xml'
              : ext === '.webp'
                ? 'image/webp'
                : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const browser = await playwright.chromium.launch({ headless: true });

  try {
    const context = await browser.newContext();
    await context.addInitScript(() => {
      window.sessionStorage.setItem('df-intro-seen', '1');
    });
    const page = await context.newPage();

    for (const entry of routesJson.routes) {
      await page.goto(`${baseUrl}${entry.path}`, { waitUntil: 'networkidle' });
      const html = await page.content();
      const targetFile =
        entry.path === '/'
          ? path.join(distDir, 'index.html')
          : path.join(distDir, entry.path.replace(/^\/+/, ''), 'index.html');
      fs.writeFileSync(targetFile, html, 'utf8');
    }
    console.log(`[snapshot-ssr] Snapshotted ${routesJson.routes.length} routes.`);
  } finally {
    await browser.close();
    server.close();
  }
}

void main();
