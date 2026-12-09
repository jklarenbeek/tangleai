/**
 * Several programs share one store file. While another process holds the write lock, this one
 * still opens the file, reads only what was committed, and its own write waits for the lock and
 * lands after the other program commits; no call answers with the file being locked. How long
 * the write waited, and how often this program's event loop ran meanwhile, are reported as
 * figures, not conditions.
 */
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { createRunLog, openTangleDb } from '@tangleai/store';

const now = () => '2026-12-09T00:00:00.000Z';
/** How long the other program keeps the lock, on its own clock, after this one's write has started. */
const HOLD_MS = 500;

it('a store opened, read and written while another process holds the write lock answers every call', { timeout: 60000 }, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'tangle-second-process-')), path = join(dir, 'shared.db');
  let child: ReturnType<typeof spawn> | undefined;
  try {
    const first = await openTangleDb({ path });
    const before = await createRunLog(first, { now }).startRun('before');
    await first.close();

    child = spawn(process.execPath, ['test/store/second-process-holder.ts', path, String(HOLD_MS)], { stdio: ['pipe', 'pipe', 'inherit'] });
    const exited = once(child, 'exit');
    const said: string[] = [];
    const held = new Promise<void>((resolve, reject) => {
      createInterface({ input: child!.stdout! }).on('line', line => { said.push(line); if (line === 'held') resolve(); });
      void exited.then(([code]) => reject(new Error(`the holder exited (${code}) before it held the lock`)));
    });
    await held;

    // The holder lets go only after the line sent when the write starts, so the open, the read and the write all begin while it holds.
    const events: string[] = ['held'];
    const db = await openTangleDb({ path });
    events.push('opened');
    try {
      const log = createRunLog(db, { now });
      assert.deepEqual((await log.listRuns()).map(run => run.id), [before.id], 'a read sees only what was committed');
      events.push('read');
      let ticks = 0;
      const ticker = setInterval(() => { ticks++; }, 10);
      child.stdin!.write('\n');
      events.push('write started');
      const started = performance.now();
      const during = await log.startRun('during').finally(() => clearInterval(ticker));
      const waited = performance.now(), landedAt = Date.now();
      events.push('write done');
      const [code] = await exited;
      assert.equal(code, 0);
      assert.equal(said.length, 2); assert.equal(said[0], 'held');
      const released = /^released (\d+)$/.exec(said[1]!);
      assert.ok(released, `the holder committed: ${said[1]}`);
      assert.deepEqual(events, ['held', 'opened', 'read', 'write started', 'write done']);
      assert.ok(landedAt >= Number(released[1]), 'the write landed only after the holder committed');
      assert.deepEqual((await log.listRuns()).map(run => run.id).sort(), [before.id, during.id, 'r-held'].sort());
      t.diagnostic(`write waited ${(waited - started).toFixed(0)} ms behind the holder (held ${HOLD_MS} ms after the write started); event loop ran ${ticks} times at 10 ms meanwhile`);
    } finally { await db.close(); }
  } finally {
    child?.kill();
    await rm(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 50 });
  }
});
