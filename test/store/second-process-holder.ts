/**
 * A second program on one store file (run by second-process.test.ts): it opens the file, takes the
 * write lock with an immediate transaction holding one written row and says `held`. When a line
 * arrives on stdin (the parent's write is starting) it keeps the lock the given milliseconds more
 * on its own clock, commits, and says `released <epoch ms of the commit>`; then it closes.
 */
import { createInterface } from 'node:readline';
import { openTangleDb, type RunRecord } from '@tangleai/store';

const [path, holdArg] = process.argv.slice(2);
const holdMs = Number(holdArg);
if (!path || !Number.isSafeInteger(holdMs) || holdMs < 0) throw new TypeError('arguments: <store file> <hold ms>');
// A hard limit: a holder nobody signals ends as a failure, not a wait.
setTimeout(() => { process.stderr.write('holder: never signalled\n'); process.exit(2); }, 30000).unref();
const lines = createInterface({ input: process.stdin });
const signalled = new Promise<void>(resolve => lines.once('line', () => resolve()));
const db = await openTangleDb({ path });
try {
  await db.transaction(async tx => {
    const row: RunRecord = { id: 'r-held', kind: 'held', startedAt: '2026-12-09T00:00:00.000Z', finishedAt: null, status: 'running', summary: null };
    await tx.collection<RunRecord>('runs').put(row);
    process.stdout.write('held\n');
    await signalled;
    await new Promise(resolve => setTimeout(resolve, holdMs));
  }, { mode: 'immediate' });
  process.stdout.write(`released ${Date.now()}\n`);
} finally { lines.close(); await db.close(); }
