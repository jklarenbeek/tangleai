/** The committed trading report validates by re-measurement and rebuilds to the committed bytes. */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildTradingReport, validateTradingReport, tradingSource, renderReport, renderDocument } from '../../benchmark/lib/trading-report.ts';
import type { Trading } from '../../benchmark/lib/trading.types.ts';

describe('the committed trading report', () => {
  it('the committed report validates, binds current owner bytes and rebuilds byte for byte', async () => {
    const committed = JSON.parse(await readFile('benchmark/results/trading.json', 'utf8')) as Trading;
    assert.equal((await validateTradingReport(committed)).valid, true);
    const current = await tradingSource(); assert.deepEqual(committed.source.files, current.files);
    const rebuilt = await buildTradingReport({ source: committed.source, suite: committed.suite });
    assert.equal(renderReport(rebuilt), await readFile('benchmark/results/trading.json', 'utf8'));
    assert.equal(renderDocument(rebuilt), await readFile('docs/TRADING_BENCHMARK.md', 'utf8'));
  });
});
