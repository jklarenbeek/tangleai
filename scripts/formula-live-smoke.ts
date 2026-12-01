/**
 * A model writes three formulas for documents outside Studio, live: each is a
 * `$formula` document generated against `FORMULA_PROFILE` and gated by
 * `formulaGate` (Jaren's compiler, then every sample row against its expected
 * answer), with up to two repair rounds. At most nine requests.
 *
 *   node --env-file=.env scripts/formula-live-smoke.ts [--model anthropic/claude-haiku-5.5]
 */
import { createChatClient } from '@tangleai/models/client';
import { createStructuredOutput } from '@tangleai/models/structured';
import { FORMULA_INSTRUCTIONS, FORMULA_PROFILE, FORMULA_REFS, formulaGate, checkFormula } from '@tangleai/os/formula';
import { readAiEnv } from '../benchmark/lib/ai-env.ts';

const env = readAiEnv();
if (!env.live) throw new Error(env.reason ?? 'the live smoke needs a configured provider');
const at = process.argv.indexOf('--model');
const model = at > 0 ? process.argv[at + 1] : env.model;
const client = createChatClient({ provider: env.provider, model, baseUrl: env.baseUrl ?? undefined, apiKey: env.apiKey ?? undefined });

const TASKS = [
  { id: 'line-total', ask: 'The total of an order line: its price times its quantity.',
    rows: [{ price: 2.5, quantity: 4 }, { price: 1, quantity: 3 }, { price: 19.99, quantity: 0 }], expected: [10, 3, 0] },
  { id: 'bulk', ask: 'Whether an order line is a bulk order: true when its quantity is 10 or more, false otherwise.',
    rows: [{ quantity: 12 }, { quantity: 10 }, { quantity: 3 }], expected: [true, true, false] },
  { id: 'gross', ask: 'The gross price of a product: its net price plus its VAT, where vat is a fraction such as 0.21.',
    rows: [{ net: 100, vat: 0.21 }, { net: 50, vat: 0.09 }], expected: [121, 54.5] },
];

let calls = 0;
const results = [];
for (const task of TASKS) {
  const author = createStructuredOutput({
    client, schema: FORMULA_PROFILE, refs: FORMULA_REFS, name: 'jaren_formula', strict: false, stream: false, maxRepairs: 2,
    // the query grammar is recursive, which a json_schema tier refuses: JSON mode, the schema in the prompt, validated here
    tier: 'json',
    gate: formulaGate({ rows: task.rows, expected: task.expected }),
    onAttempt: () => { calls++; },
  });
  const started = Date.now();
  const result: any = await author.generate([
    { role: 'system', content: FORMULA_INSTRUCTIONS },
    { role: 'user', content: `${task.ask}\nid: ${task.id}\nSample rows: ${JSON.stringify(task.rows)}` },
  ]);
  const checked = result.ok ? checkFormula(result.value, { rows: task.rows, expected: task.expected }) : null;
  results.push({ id: task.id, ok: result.ok === true && checked?.valid === true, attempts: result.attempts, ms: Date.now() - started,
    expression: result.value?.expression ?? null, values: checked?.valid ? checked.values : null, errors: result.ok ? [] : result.errors?.slice(0, 2) });
}
console.log(JSON.stringify({ provider: env.provider, model, calls, results }, null, 2));
if (!results.every(r => r.ok)) process.exitCode = 1;
