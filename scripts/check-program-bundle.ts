/** The standalone program pen stays independent of engines and model mechanisms; the assistant's script entries are measured beside it. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT, config, isMain, readJson, writeJson } from './release/common.ts';

/** Bundle one probe entry for the browser; `retained` lists inputs that reached the output, `all` every file the bundler parsed. */
export function measureEntryBundle({ directory, source, forbidden, scope, externalMermaid = false }: { directory: string, source: string, forbidden: RegExp, scope: 'retained' | 'all', externalMermaid?: boolean }) {
  const temporary = mkdtempSync(resolve(directory, '.bundle-probe-'));
  try {
    writeFileSync(resolve(temporary,'entry.js'), source);
    const external = externalMermaid ? ['--external=@jarenjs/mermaid/plugin'] : [];
    execFileSync('bun', ['build',resolve(temporary,'entry.js'),'--target=browser','--format=esm','--minify',...external,`--outfile=${resolve(temporary,'bundle.js')}`,`--metafile=${resolve(temporary,'meta.json')}`], {cwd:directory,stdio:['ignore','pipe','pipe']});
    const meta = JSON.parse(readFileSync(resolve(temporary,'meta.json'),'utf8'));
    const names = scope === 'all' ? Object.keys(meta.inputs)
      : Object.entries((Object.values(meta.outputs)[0] as {inputs:Record<string,{bytesInOutput:number}>}).inputs).filter(([,value]) => value.bytesInOutput > 0).map(([name])=>name);
    const inputs = names.map(name => name.replaceAll('\\','/'));
    return { bytes: readFileSync(resolve(temporary,'bundle.js')).length, inputs, forbidden: inputs.filter(name => forbidden.test(name)) };
  } finally { rmSync(temporary,{recursive:true,force:true}); }
}
export function measureProgramBundle(directory: string) {
  const { bytes, inputs, forbidden } = measureEntryBundle({ directory, scope: 'retained',
    source: "import { program } from '@tangleai/linq/program'; export const doc = program(['data']).stat('data', 'meta').answer('meta').schema;\n",
    forbidden: /(?:@jarenjs\/(?:json|db|app|flow|validate)|@tangleai\/(?:models|context|agents)|packages\/(?:models|context|agents))\/|linq\/src\/(?:chain|query)/ });
  assert.deepEqual(forbidden, [], 'Program pen imported runtime engines or model mechanisms');
  assert.ok(bytes > 0 && bytes <= 29000, `Program pen bundle is ${bytes} bytes (ceiling 29000)`);
  return { schemaVersion:1, bun:execFileSync('bun',['--version'],{encoding:'utf8'}).trim(), bytes, retainedModules:inputs.length, excludedEngineBytes:0 };
}
const MECHANISM = /(?:@tangleai|packages)\/(models|agents|context)\//;
/**
 * The view entry's first measurement (525,428 B) had about 14 % headroom; Jaren's own growth used it up by Jaren 0.247.0
 * (601,440 B), and again by Jaren 0.256.0 (626,581 B, no Tangle source of the view changed), so the ceiling is re-based
 * each time with about 4 %, rounded up to a whole thousand. Most of the view is Jaren's app runtime, its query engine
 * among it (through `@jarenjs/app`'s actions), Markdown and Mermaid.
 */
// Jaren 0.275.2 → 0.276.0 grew from 646,306 to 684,066 bytes. With the
// Mermaid plugin external both builds were byte-identical at 471,019.
// Apply the usual 4% to the complete entry and keep the previous margin
// of 5,694 bytes for everything outside the diagram implementation.
const VIEW_CEILING = 712000;
const VIEW_WITHOUT_MERMAID_CEILING = 471019 + (652000 - 646306);
/** Every parsed input counts for the assistant rows, so a mechanism module the bundler dropped is still reported. */
export function measureAssistantBundles(directory: string) {
  const entries = ['.', './component', './view'].map(entry => {
    const specifier = '@tangleai/assistant' + entry.slice(1);
    const { bytes, inputs, forbidden } = measureEntryBundle({ directory, scope: 'all', forbidden: MECHANISM,
      source: `import * as entry from ${JSON.stringify(specifier)}; export { entry };\n` });
    if (entry === './view') {
      assert.deepEqual(forbidden, [], 'The view entry parsed a model, agent or context module');
      assert.ok(bytes <= VIEW_CEILING, `The view entry bundle is ${bytes} bytes (ceiling ${VIEW_CEILING})`);
      const shell = measureEntryBundle({ directory, scope: 'all', forbidden: MECHANISM, externalMermaid: true,
        source: `import * as entry from ${JSON.stringify(specifier)}; export { entry };\n` });
      assert.ok(shell.bytes <= VIEW_WITHOUT_MERMAID_CEILING,
        `The view without Mermaid is ${shell.bytes} bytes (ceiling ${VIEW_WITHOUT_MERMAID_CEILING})`);
    }
    return { entry, bytes, inputModules: inputs.length, mechanisms: [...new Set(forbidden.map(name => '@tangleai/' + MECHANISM.exec(name)![1]))].sort() };
  });
  return { schemaVersion:1, bun:execFileSync('bun',['--version'],{encoding:'utf8'}).trim(), scope:'all', entries };
}
export function checkProgramBundle(directory: string, root = ROOT, write = false) {
  const result = measureProgramBundle(directory);
  assert.equal(result.bun,config(root).bun);
  const path = resolve(root,'jaren/program-bundle.json');
  if (write) writeJson(path,result);
  else assert.deepEqual(result,readJson(path),'Program bundle measurement changed; remeasure and review its documentation');
  console.log(`Program pen: ${result.bytes} bytes, ${result.retainedModules} retained modules, zero excluded engine bytes (Bun ${result.bun}).`);
  const assistant = measureAssistantBundles(directory), assistantPath = resolve(root,'jaren/assistant-bundles.json');
  if (write) writeJson(assistantPath,assistant);
  else assert.deepEqual(assistant,readJson(assistantPath),'Assistant bundle measurement changed; remeasure and review its documentation');
  for (const row of assistant.entries) console.log(`Assistant ${row.entry}: ${row.bytes} bytes, ${row.inputModules} parsed modules, mechanisms ${row.mechanisms.join(', ') || 'none'}.`);
  return result;
}
if (isMain(import.meta.url)) {
  assert.ok(process.argv.slice(2).every(arg => arg==='--write'));
  checkProgramBundle(ROOT,ROOT,process.argv.includes('--write'));
}
