import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {createServer} from 'node:http';
import {access, mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname, join, resolve, sep} from 'node:path';
import {promisify} from 'node:util';
import {JSDOM} from 'jsdom';

const exec = promisify(execFile);
const route = '/articles/why-retries-can-make-a-failing-system-even-worse/';
const widths = [320, 375, 768, 1348, 1920];
const types = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.webp':'image/webp', '.mp4':'video/mp4'};
const dist = resolve('dist');

async function findChrome() {
  const candidates = [
    process.env.CHROME_PATH, process.env.CHROME_BIN,
    ...(process.platform === 'win32'
      ? [join(process.env.PROGRAMFILES || 'C:/Program Files', 'Google/Chrome/Application/chrome.exe')]
      : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']),
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      await exec(candidate, ['--version'], {timeout: 5000});
      return candidate;
    } catch { /* Try the next installed executable. */ }
  }
}

test('the built retry article keeps all media inside the reading column at mobile and desktop widths', async t => {
  const chrome = await findChrome();
  if (!chrome) {
    assert.notEqual(process.env.GITHUB_ACTIONS, 'true', 'GitHub Actions must have Chrome for responsive article verification');
    t.skip('Chrome is not installed locally');
    return;
  }
  const profile = await mkdtemp(join(tmpdir(), 'article-layout-'));
  // The harness embeds the real built article at each CSS viewport width, rather
  // than approximating media queries or relying on Chrome's minimum window size.
  const harness = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>
    <pre id="result">pending</pre>
    <script>
      (async () => {
        try {
          const measurements = await Promise.all(${JSON.stringify(widths)}.map(width => new Promise((done, reject) => {
            const iframe = document.createElement('iframe');
            iframe.width = width;
            iframe.height = 900;
            iframe.style.border = '0';
            iframe.addEventListener('load', async () => {
              try {
                const doc = iframe.contentDocument;
                const column = doc.querySelector('.article-body');
                const cover = column.querySelector('.article-media img');
                await cover.decode();
                const bodyRect = column.getBoundingClientRect();
                const coverRect = cover.getBoundingClientRect();
                const media = [...column.querySelectorAll('.article-media img, .article-media video')];
                done({
                  width, viewportWidth: iframe.contentWindow.innerWidth,
                  documentWidth: doc.documentElement.scrollWidth,
                  clientWidth: doc.documentElement.clientWidth,
                  columnWidth: bodyRect.width,
                  coverWidth: coverRect.width,
                  mediaCount: media.length,
                  fits: media.every(el => {
                    const rect = el.getBoundingClientRect();
                    return rect.width > 0 && rect.left >= bodyRect.left - 1 && rect.right <= bodyRect.right + 1;
                  }),
                  ratioError: Math.abs(coverRect.width / coverRect.height - cover.naturalWidth / cover.naturalHeight)
                });
              } catch(error) { reject(error); }
            }, {once:true});
            iframe.src = ${JSON.stringify(route)};
            document.body.append(iframe);
          })));
          document.getElementById('result').textContent = JSON.stringify(measurements);
        } catch(error) { document.getElementById('result').textContent = JSON.stringify({error: String(error)}); }
      })();
    </script></body></html>`;
  const server = createServer(async (req, res) => {
    // The test serves only local static build output. Block third-party requests
    // from article HTML (including any production analytics integrations).
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; frame-src 'self'; connect-src 'self'");
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (pathname === '/layout-test') {
        res.setHeader('Content-Type', 'text/html');
        res.end(harness);
        return;
      }
      const file = resolve(dist, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
      assert.ok(file.startsWith(dist + sep));
      await access(file);
      res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
      res.end(await readFile(file));
    } catch {
      res.statusCode = 404;
      res.end('Not found');
    }
  });
  try {
    await new Promise((done, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', done);
    });
    const {port} = server.address();
    const {stdout} = await exec(chrome, [
      '--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
      '--no-first-run', '--disable-background-networking',
      `--user-data-dir=${profile}`, '--window-size=2000,1200',
      '--virtual-time-budget=20000', '--dump-dom', `http://127.0.0.1:${port}/layout-test`,
    ], {timeout: 60000, maxBuffer: 4 * 1024 * 1024});
    const raw = new JSDOM(stdout).window.document.querySelector('#result')?.textContent;
    assert.ok(raw && raw !== 'pending', 'Browser did not finish responsive layout measurements');
    const measurements = JSON.parse(raw);
    assert.ok(Array.isArray(measurements), raw);
    assert.deepEqual(measurements.map(m => m.viewportWidth), widths);
    for (const m of measurements) {
      t.diagnostic(JSON.stringify(m));
      assert.equal(m.mediaCount, 4, `Missing image or video at ${m.width}px`);
      assert.equal(m.documentWidth, m.clientWidth, `Horizontal page overflow at ${m.width}px`);
      assert.ok(m.fits, `Media overflow at ${m.width}px`);
      assert.ok(Math.abs(m.coverWidth - m.columnWidth) <= 1, `Cover misaligned at ${m.width}px`);
      assert.ok(m.ratioError < 0.02, `Distorted cover at ${m.width}px`);
    }
  } finally {
    server.closeAllConnections();
    await new Promise(done => server.close(done));
    await rm(profile, {recursive:true, force:true});
  }
});
