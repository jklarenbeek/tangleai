/**
 * Formula authoring for documents outside Studio. A formula is Jaren's
 * `$formula` document (`@jarenjs/json/formula`): a JSON Query expression with
 * an id and a revision. This module gives an author what it needs and a host
 * what it checks:
 *
 * - `FORMULA_PROFILE` and `FORMULA_REFS`, the schema a structured-output
 *   author generates against (`createStructuredOutput` of `@tangleai/models`);
 * - `formulaGate(check)`, the gate that compiles the document with Jaren's own
 *   compiler and evaluates it against the host's sample rows: a formula that
 *   does not compile, errs on a row or misses an expected answer goes back to
 *   the author with the place and the reason, for its repair loop;
 * - `formulaProposal` and `decideFormula`, the inbox round trip that places a
 *   checked formula at a JSON pointer in a document the host keeps (Jaren's
 *   app, form and flow formats have no formula slot, so the host decides where
 *   a formula lives), against the revision the author read: the person accepts
 *   it, and it is refused then if the document moved.
 *
 * No model client lives here: the author runs where the host keeps one.
 */
import queryProfile from '@jarenjs/json/schemas/jaren-query.llm-profile.schema.json' with { type: 'json' };
import { compileFormula, formulaDocument } from '@jarenjs/json/formula';
import { canonicalizeJson } from '@jarenjs/json/canonical';

/** The `$formula` document a model writes: an id, a revision and a JSON Query expression. */
export const FORMULA_PROFILE = {
  $id: 'https://tangleai.dev/schemas/os/formula.llm-profile.json',
  type: 'object', additionalProperties: false,
  required: ['$formula', 'id', 'revision', 'expression'],
  properties: {
    $formula: { const: '1' },
    id: { type: 'string', minLength: 1, maxLength: 256 },
    revision: { type: 'string', minLength: 1, maxLength: 256 },
    expression: { $ref: (queryProfile as { $id: string }).$id },
  },
} as const;

/**
 * The author's system instruction. The profile alone lets a model write an
 * object of its own operators (`{"*": [...]}`), which Jaren reads as a
 * literal: the instruction names the `$` operators and the row's fields.
 */
export const FORMULA_INSTRUCTIONS = [
  'Write one Jaren formula document: {"$formula":"1","id":"<id>","revision":"1","expression":<expression>}. Return only the JSON.',
  'The expression is a Jaren JSON Query expression evaluated over one row: "$.price" reads the field price of the row.',
  'Operators are objects with one key that starts with "$", whose value is the list of operands:',
  '{"$add":[a,b]}, {"$sub":[a,b]}, {"$mul":[a,b]}, {"$div":[a,b]}, {"$mod":[a,b]}, {"$round":[a,digits]}, {"$gt":[a,b]}, {"$ge":[a,b]}, {"$lt":[a,b]}, {"$le":[a,b]}, {"$eq":[a,b]}, {"$ne":[a,b]},',
  '{"$and":[a,b]}, {"$or":[a,b]}, {"$not":a}, {"$if":[condition,then,else]}, {"$concat":[a,b]}. Operators nest: {"$div":[{"$sub":["$.end","$.start"]},60]}.',
  'An object whose key does not start with "$" is a literal value, never an operator.',
].join('\n');

/** The schemas `FORMULA_PROFILE` refers to, for the author's validator. */
export const FORMULA_REFS: unknown[] = [queryProfile];

/** What a formula is checked against: sample rows, optionally the answer each must give, and Jaren's compile options. */
export type FormulaCheck = {
  rows: unknown[];
  /** The value each row must give (by position); a row without one only has to give a value. */
  expected?: unknown[];
  /** Passed to `compileFormula`: packs, helpers, schemas, locale data. */
  options?: Record<string, unknown>;
};
export type FormulaProblem = { code: string, docPath: string, message: string };
export type FormulaChecked =
  | { valid: true, formula: ReturnType<typeof compileFormula>, values: unknown[] }
  | { valid: false, errors: FormulaProblem[] };

/** Compile a formula document and evaluate it against every sample row. */
export function checkFormula(document: unknown, check: FormulaCheck): FormulaChecked {
  if (!Array.isArray(check?.rows) || check.rows.length === 0) throw new TypeError('a formula is checked against at least one sample row');
  let formula: ReturnType<typeof compileFormula>;
  try { formula = compileFormula(formulaDocument(document), check.options ?? {}); }
  catch (error: any) { return { valid: false, errors: [problem(error, '')] }; }
  const values: unknown[] = [], errors: FormulaProblem[] = [];
  check.rows.forEach((row, index) => {
    let outcome: any;
    try { outcome = formula.evaluate(row); }
    catch (error: any) { errors.push(problem(error, `row ${index}: `)); return; }
    if (outcome?.kind !== 'value') { errors.push({ code: 'OS0162', docPath: '/expression', message: `row ${index} gives no value (${outcome?.kind ?? 'nothing'})` }); return; }
    if (check.expected && index < check.expected.length && check.expected[index] !== undefined && !same(outcome.value, check.expected[index]))
      errors.push({ code: 'OS0163', docPath: '/expression', message: `row ${index} gives ${JSON.stringify(outcome.value)}, expected ${JSON.stringify(check.expected[index])}` });
    values.push(outcome.value);
  });
  return errors.length ? { valid: false, errors: errors.slice(0, 8) } : { valid: true, formula, values };
}

/** The gate for a structured-output author: `true`, or the problems its repair round sends back. */
export function formulaGate(check: FormulaCheck) {
  return (document: unknown) => {
    const checked = checkFormula(document, check);
    return checked.valid ? true : { valid: false as const, errors: checked.errors };
  };
}

/** Equal answers: numbers within a relative 1e-9 (50 × 1.09 is 54.50000000000001), anything else as canonical JSON. */
function same(actual: unknown, expected: unknown): boolean {
  if (typeof actual === 'number' && typeof expected === 'number') return Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(actual), Math.abs(expected));
  return canonicalizeJson(actual) === canonicalizeJson(expected);
}

function problem(error: any, prefix: string): FormulaProblem {
  return { code: String(error?.code ?? 'JQ0001'), docPath: String(error?.docPath ?? error?.path ?? ''), message: `${prefix}${error?.reason ?? error?.message ?? String(error)}` };
}

/** The proposal kind a module files to place a formula; its manifest lists it under `proposals`. */
export const FORMULA_PROPOSAL = 'formula.place';

/**
 * A proposal that places `formula` in the module's document at `pointer`,
 * made against the `revision` the author read. File it with the module's
 * `propose` (a shipped window's context, or a framed page's connection).
 */
export function formulaProposal(input: { id: string, title: string, pointer: string, formula: unknown, revision: string, summary?: string, origin?: 'human' | 'rule' | 'import' | 'ai' }) {
  if (!/^(\/([^~/]|~[01])*)+$/.test(input.pointer)) throw new TypeError(`'${input.pointer}' is not a JSON pointer into the document`);
  return {
    id: input.id, kind: FORMULA_PROPOSAL, title: input.title,
    ...(input.summary ? { summary: input.summary } : {}),
    payload: { pointer: input.pointer, formula: formulaDocument(input.formula) },
    revision: input.revision, origin: input.origin ?? 'ai',
  };
}

/**
 * The module's answer to the person's decision on a formula proposal: on
 * accept, the document with the formula placed (checked again against the
 * rows), or `{ refused }` when the document moved since the author read it
 * or the formula no longer passes. A reject changes nothing.
 */
export function decideFormula(decision: { decision: string, revision?: string, payload?: any }, current: { document: unknown, revision: string }, check: FormulaCheck):
  { document: unknown } | { refused: string } | { unchanged: true } {
  if (decision.decision !== 'accept') return { unchanged: true };
  if (decision.revision !== current.revision) return { refused: `the document changed since revision ${decision.revision}; ask for the formula again` };
  const checked = checkFormula(decision.payload?.formula, check);
  if (!checked.valid) return { refused: `the formula does not pass: ${checked.errors.map(e => e.message).join('; ')}` };
  return { document: placeAt(current.document, String(decision.payload?.pointer ?? ''), decision.payload.formula) };
}

/** A copy of `document` with `value` at `pointer`; the parent must exist. */
function placeAt(document: unknown, pointer: string, value: unknown): unknown {
  const copy = JSON.parse(JSON.stringify(document ?? null));
  const keys = pointer.split('/').slice(1).map(k => k.replace(/~1/g, '/').replace(/~0/g, '~'));
  if (keys.length === 0) return JSON.parse(JSON.stringify(value));
  let at: any = copy;
  for (const key of keys.slice(0, -1)) {
    if (at === null || typeof at !== 'object' || !(key in at)) throw new TypeError(`'${pointer}' does not lead into the document`);
    at = at[key];
  }
  if (at === null || typeof at !== 'object') throw new TypeError(`'${pointer}' does not lead into the document`);
  const last = keys[keys.length - 1];
  if (Array.isArray(at) && last === '-') at.push(JSON.parse(JSON.stringify(value)));
  else at[last] = JSON.parse(JSON.stringify(value));
  return copy;
}
