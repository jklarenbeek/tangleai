/**
 * Walk every rule body of a stylesheet document, in either accepted
 * shape (a bare rule array, or the `{$jslt, rules}` envelope).
 */
export function rulesOf(doc: any): Array<{
  body: any;
  docPath: string;
}> {
  const rules = Array.isArray(doc) ? doc : doc?.rules;
  if (!Array.isArray(rules)) return [];
  const base = Array.isArray(doc) ? '' : '/rules';
  return rules.map((rule: any, i) => ({ body: rule?.body, docPath: `${base}/${i}/body` }));
}
