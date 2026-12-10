/** Isolated real-browser desktop measurements; use --build-only before changing the shell to retain a baseline. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { cpus } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { once } from 'node:events';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
const { values } = parseArgs({ options: { samples: { type: 'string', default: '5' }, 'cpu-rate': { type: 'string', default: '1' },
  baseline: { type: 'string' }, output: { type: 'string' }, 'build-only': { type: 'boolean' } } });
const samples = Number(values.samples), cpuRate = Number(values['cpu-rate']);
assert.ok(Number.isInteger(samples) && samples >= 1 && samples <= 50);
assert.ok(Number.isFinite(cpuRate) && cpuRate >= 1 && cpuRate <= 8);
const output = path.resolve(values.output ?? path.join(root, `benchmark/results/desktop-${Date.now()}`));
const assets = path.join(output, 'web');
mkdirSync(assets, { recursive: true });
execFileSync(process.env.BUN ?? 'bun', ['build', path.join(root, 'benchmark/lib/desktop-browser.ts'), '--target=browser', '--format=esm', '--minify', `--outfile=${path.join(assets, 'main.js')}`], { cwd: root, stdio: 'pipe' });
copyFileSync(path.join(root, 'components/os/styles/os.css'), path.join(assets, 'os.css'));
writeFileSync(path.join(assets, 'index.html'), '<!doctype html><html lang="en"><meta charset="utf-8"><link rel="stylesheet" href="/os.css"><style>html,body{margin:0;width:100%;height:100%}#desktop{width:100%;height:100%}.tos-window{backdrop-filter:none}</style><body><main id="desktop"></main><script type="module" src="/main.js"></script>');
const identity = { bundleSha256: createHash('sha256').update(readFileSync(path.join(assets, 'main.js'))).digest('hex'), commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  diff: execFileSync('git', ['diff', '--stat'], { cwd: root, encoding: 'utf8' }).trim(), version: JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version };
writeFileSync(path.join(output, 'build.json'), JSON.stringify(identity, null, 2));
if (values['build-only']) { console.log(`Preserved desktop build: ${output}`); process.exit(0); }
const require = createRequire(process.env.PLAYWRIGHT_PACKAGE ?? path.join(root, 'vendor/jarenjs/package.json'));
const { chromium } = require('playwright');
const browser = await chromium.launch({ headless: true });
const variants: [string, string][] = [['current', output]];
if (values.baseline) variants.unshift(['baseline', path.resolve(values.baseline)]);
const observations: any[] = [];
const quantile = (rows: number[], fraction: number) => [...rows].sort((a, b) => a - b)[Math.min(rows.length - 1, Math.floor(rows.length * fraction))]!;
try {
  for (let sample = 0; sample < samples; sample++) {
    for (const [variant, build] of sample % 2 ? [...variants].reverse() : variants) {
      const files = new Map([['/', ['index.html', 'text/html']], ['/main.js', ['main.js', 'text/javascript']], ['/os.css', ['os.css', 'text/css']]]);
      const server = createServer((request, response) => {
        const file = files.get(new URL(request.url ?? '/', 'http://localhost').pathname);
        if (!file) { response.writeHead(404); response.end(); return; }
        response.writeHead(200, { 'content-type': file[1]! }); response.end(readFileSync(path.join(build, 'web', file[0]!)));
      });
      server.listen(0, '127.0.0.1'); await once(server, 'listening');
      const address = server.address(); assert.ok(address && typeof address !== 'string');
      try {
        for (const windows of [1, 5, 15]) {
          const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
          try {
            const page = await context.newPage(), errors: string[] = [];
            page.on('pageerror', (error: Error) => errors.push(error.message));
            await context.route('**/*', (route: any) => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
            const cdp = await context.newCDPSession(page);
            await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuRate }); await cdp.send('Performance.enable');
            await page.goto(`http://127.0.0.1:${address.port}/?windows=${windows}`);
            await page.waitForFunction(() => Boolean((window as any).desktopBenchmark));
            for (const kind of ['move', 'resize', 'focus']) {
              const counters = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((row: any) => [row.name, row.value * 1000])) as Record<string, number>;
              const before = await counters();
              const result = await page.evaluate((kind: string) => (window as any).desktopBenchmark.measure(kind), kind);
              const after = await counters();
              const taskMs = (after.TaskDuration! - before.TaskDuration!) / result.steps;
              const layoutMs = (after.LayoutDuration! - before.LayoutDuration!) / result.steps;
              const styleMs = (after.RecalcStyleDuration! - before.RecalcStyleDuration!) / result.steps;
              observations.push({ sample, variant, windows, ...result, taskMs, layoutMs, styleMs });
              console.log(JSON.stringify({ sample, variant, windows, kind, handlerMedian: quantile(result.handlerMs, .5), taskMs, unrelatedMutations: result.unrelatedMutations }));
            }
            await page.evaluate(() => (window as any).desktopBenchmark.dispose());
            assert.deepEqual(errors, []);
          } finally { await context.close(); }
        }
      } finally { server.closeAllConnections(); await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
    }
  }
  const metrics = Object.fromEntries(variants.flatMap(([variant]) => [1, 5, 15].flatMap(windows => ['move', 'resize', 'focus'].map(kind => {
    const rows = observations.filter(row => row.variant === variant && row.windows === windows && row.kind === kind), times = rows.flatMap(row => row.handlerMs);
    return [`${variant}-${windows}-${kind}`, { handlerMedianMs: quantile(times, .5), handlerP95Ms: quantile(times, .95), taskMedianMs: quantile(rows.map(row => row.taskMs), .5), unrelatedMutations: rows.map(row => row.unrelatedMutations) }];
  }))));
  writeFileSync(path.join(output, 'report.json'), JSON.stringify({ identity, baseline: values.baseline && JSON.parse(readFileSync(path.join(values.baseline, 'build.json'), 'utf8')), machine: { cpu: cpus()[0]?.model, node: process.version, browser: browser.version(), platform: process.platform }, cpuRate, samples, metrics, observations }, null, 2));
  console.log(`Desktop report: ${path.join(output, 'report.json')}`);
} finally { await browser.close(); }
