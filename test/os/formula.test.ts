/**
 * Formula authoring for documents outside Studio: the gate compiles a
 * `$formula` document with Jaren's compiler and evaluates it against the
 * host's sample rows, so a structured-output author repairs what fails; the
 * formula reaches the host's document through the inbox, against the
 * revision the author read, and is refused when the document moved.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createKernel } from '@tangleai/os';
import { FORMULA_INSTRUCTIONS, FORMULA_PROFILE, FORMULA_REFS, FORMULA_PROPOSAL, checkFormula, formulaGate, formulaProposal, decideFormula } from '@tangleai/os/formula';
import { compileFormula, formulaDocument } from '@jarenjs/json/formula';
import { createStructuredOutput } from '@tangleai/models/structured';

const ROWS = [{ price: 2.5, quantity: 4 }, { price: 1, quantity: 3 }];
const total = (expression: unknown) => ({ $formula: '1', id: 'line-total', revision: '1', expression });

describe('the formula gate', () => {
  it('compiles a formula and evaluates it against every sample row', () => {
    const checked = checkFormula(total({ $mul: ['$.price', '$.quantity'] }), { rows: ROWS, expected: [10, 3] });
    assert.equal(checked.valid, true);
    assert.deepEqual(checked.valid && checked.values, [10, 3]);
  });

  it('says where and why a formula fails: an unknown operator, a row without a value, another answer', () => {
    const unknown = checkFormula(total({ $times: ['$.price', '$.quantity'] }), { rows: ROWS });
    assert.equal(unknown.valid, false);
    assert.ok(!unknown.valid && unknown.errors[0].docPath.startsWith('/expression'), JSON.stringify(unknown));
    const wrong = checkFormula(total({ $add: ['$.price', '$.quantity'] }), { rows: ROWS, expected: [10, 3] });
    assert.deepEqual(!wrong.valid && wrong.errors.map(e => e.code), ['OS0163', 'OS0163']);
    assert.match(!wrong.valid ? wrong.errors[0].message : '', /row 0 gives 6\.5, expected 10/);
    assert.throws(() => checkFormula(total({ $mul: [1, 2] }), { rows: [] }), /at least one sample row/);
    // a number is the expected one within floating point: 50 × 1.09 is 54.50000000000001
    const gross = { $formula: '1', id: 'gross', revision: '1', expression: { $mul: ['$.net', { $add: [1, '$.vat'] }] } };
    assert.equal(checkFormula(gross, { rows: [{ net: 50, vat: 0.09 }], expected: [54.5] }).valid, true);
  });

  it('names only operators Jaren compiles in its instruction, and its examples evaluate', () => {
    const named = [...FORMULA_INSTRUCTIONS.matchAll(/\{"(\$[a-z]+)":/g)].map(m => m[1]).filter(op => op !== '$formula');
    assert.ok(named.length >= 18, `the instruction names the operators: ${named.join(' ')}`);
    for (const op of new Set(named)) {
      const operands = op === '$not' ? true : op === '$if' ? [true, 1, 2] : op === '$concat' ? ['a', 'b'] : [6, 3];
      assert.doesNotThrow(() => compileFormula(formulaDocument(total({ [op]: operands }))), `${op} compiles`);
    }
    const example = FORMULA_INSTRUCTIONS.match(/Operators nest: (\{.*\})\./)![1];
    assert.deepEqual(compileFormula(formulaDocument(total(JSON.parse(example)))).evaluate({ start: 60, end: 180 }), { kind: 'value', value: 2 });
  });

  it("repairs a model's formula until it passes, through the structured-output author", async () => {
    const replies = [total({ $add: ['$.price', '$.quantity'] }), total({ $mul: ['$.price', '$.quantity'] })];
    const requests: any[] = [];
    const client = { endpoint: { provider: 'openrouter', structured: 'json_schema' as const }, complete: async (request: any) => { requests.push(request); return { message: { content: JSON.stringify(replies.shift()) } }; } };
    const author = createStructuredOutput({ client, schema: FORMULA_PROFILE, refs: FORMULA_REFS, name: 'jaren_formula', strict: false, stream: false, maxRepairs: 2, gate: formulaGate({ rows: ROWS, expected: [10, 3] }) });
    const result: any = await author.generate([{ role: 'user', content: 'The total of a line: its price times its quantity.' }]);
    assert.equal(result.ok, true, JSON.stringify(result.errors));
    assert.deepEqual(result.value.expression, { $mul: ['$.price', '$.quantity'] });
    assert.equal(requests.length, 2, 'one repair round');
    assert.match(JSON.stringify(requests[1].messages), /row 0 gives 6\.5, expected 10/, 'the repair names the row and the answer it missed');
  });
});

describe('placing a formula through the inbox', () => {
  const SHEET = { $module: '0.1', id: 'sheet', version: '1.0.0', title: { en: 'Sheet' }, host: { kind: 'shipped', mount: 'sheet' }, proposals: [{ kind: FORMULA_PROPOSAL, title: { en: 'A formula' } }] };

  it('places an accepted formula at its pointer, and refuses it once the document moved', async () => {
    const kernel = createKernel();
    assert.equal(kernel.install(SHEET, 'suite').ok, true);
    let current = { document: { columns: [{ id: 'price' }, { id: 'quantity' }, { id: 'total' }] } as any, revision: 'r1' };
    const check = { rows: ROWS, expected: [10, 3] };
    kernel.registerDecider('sheet', 'w1', (decision) => {
      const answer = decideFormula(decision, current, check);
      if ('refused' in answer) return { refused: answer.refused };
      if ('document' in answer) current = { document: answer.document, revision: 'r2' };
    });
    const filed = kernel.propose('sheet', formulaProposal({ id: 'total-formula', title: 'Total = price × quantity', pointer: '/columns/2/formula', formula: total({ $mul: ['$.price', '$.quantity'] }), revision: 'r1' }));
    assert.equal(filed.ok, true, JSON.stringify(filed));
    // someone else changed the sheet meanwhile: the proposal waits, refused with the reason
    current = { ...current, revision: 'r9' };
    const stale = await kernel.decide(kernel.mail()[0].id, 'accept');
    assert.equal(!stale.ok && stale.error.code, 'OS0112');
    assert.match(kernel.mail()[0].proposal!.reason!.message, /changed since revision r1/);
    // filed again against the revision now, it is placed
    kernel.propose('sheet', formulaProposal({ id: 'total-formula', title: 'Total = price × quantity', pointer: '/columns/2/formula', formula: total({ $mul: ['$.price', '$.quantity'] }), revision: 'r9' }));
    const accepted = await kernel.decide(kernel.mail()[0].id, 'accept');
    assert.equal(accepted.ok, true, JSON.stringify(accepted));
    assert.deepEqual(current.document.columns[2].formula.expression, { $mul: ['$.price', '$.quantity'] });
    assert.equal(current.revision, 'r2');
    assert.throws(() => formulaProposal({ id: 'x', title: 'x', pointer: 'columns', formula: total(1), revision: 'r1' }), /not a JSON pointer/);
  });
});
