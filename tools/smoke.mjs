// Headless smoke test: serves dist/ (run `npm run build` first, or use `npm run smoke`),
// loads the page in Chromium, fails on console/page errors, saves a screenshot.
// Usage: node tools/smoke.mjs [pagePath=index.html] [out=/tmp/pamelot-smoke.png] [--keys=Enter,ArrowRight:600,Space]
// Keys: comma list; "Name" taps the key, "Name:ms" holds it for ms.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); // preinstalled globally in Claude cloud sessions

const args = process.argv.slice(2);
const keysArg = args.find(a => a.startsWith('--keys='))?.slice(7);
const [page = 'index.html', out = '/tmp/pamelot-smoke.png'] = args.filter(a => !a.startsWith('--'));
const port = 4173 + Math.floor(Math.random() * 500);

const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
const stop = () => server.kill();
process.on('exit', stop);

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const tab = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
tab.on('pageerror', e => errors.push(String(e)));
tab.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

for (let i = 0; i < 40; i++) { // wait for the server
  try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch {}
  await new Promise(r => setTimeout(r, 250));
}
await tab.goto(`http://localhost:${port}/${page === 'index.html' ? '' : page}`);
await tab.waitForTimeout(1500);
for (const k of (keysArg ?? '').split(',').filter(Boolean)) {
  const [key, ms] = k.split(':');
  if (ms) { await tab.keyboard.down(key); await tab.waitForTimeout(+ms); await tab.keyboard.up(key); }
  else { await tab.keyboard.press(key); await tab.waitForTimeout(400); }
}
await tab.waitForTimeout(500);
await tab.screenshot({ path: out });
await browser.close();
stop();
console.log(`screenshot: ${out}`);
if (errors.length) { console.error('ERRORS:\n' + errors.join('\n')); process.exit(1); }
console.log('no console errors');
