import {it} from 'node:test';
import assert from 'node:assert/strict';
import {gmplArtifacts,createGmplCatalog,gmplCatalogDocument,createGmplDomainBinding,gmplSchemaOf,validateGmplPromptArtifact} from '@tangleai/gmpl';
it('catalog admission is detached, immutable and identity checked',async()=>{
  const original=structuredClone(gmplArtifacts),outcome=await createGmplCatalog(original);assert.ok(outcome.valid);
  original.prompts[0].pack.system.content='changed';assert.notEqual(outcome.value.document.prompts[0].pack.system.content,'changed');
  assert.ok(Object.isFrozen(outcome.value.document.prompts[0].pack));
  assert.equal(outcome.value.prompt('unknown'),undefined);
  assert.ok(!(await createGmplCatalog(original)).valid);
  const domain=await createGmplDomainBinding({id:'unknown-stage',title:'Unknown',payloadSchema:gmplSchemaOf('gmplInput'),projection:{id:'text',version:'1',kind:'text',scale:null},rolePrompts:{review:'unknown'},requiredCapabilities:[]});assert.ok(domain.valid);
  const invalid=await createGmplCatalog(await gmplCatalogDocument({id:'unknown-stage',prompts:gmplArtifacts.prompts as never,domains:[domain.value],recipes:[]}));assert.ok(!invalid.valid);assert.equal(invalid.issues[0].code,'TGMPL1003');
});
it('an admitted catalog and its prompts are answered again without re-validation, and only they are', async () => {
  const outcome = await createGmplCatalog(structuredClone(gmplArtifacts)); assert.ok(outcome.valid);
  const catalog = outcome.value, prompt = catalog.document.prompts[0];
  // hosts pass catalog.document back on every step: the same admitted catalog answers
  const again = await createGmplCatalog(catalog.document); assert.ok(again.valid); assert.equal(again.value, catalog);
  const promptAgain = await validateGmplPromptArtifact(prompt); assert.ok(promptAgain.valid); assert.equal(promptAgain.value, prompt);
  // what the memo keys on cannot change: the admitted document is frozen all the way down
  assert.throws(() => { (prompt.pack.system as { content: string }).content = 'changed'; }, TypeError);
  // an equal copy that is not the admitted object is validated in full, and a changed copy still refuses
  const copy = structuredClone(catalog.document), fresh = await createGmplCatalog(copy);
  assert.ok(fresh.valid); assert.notEqual(fresh.value, catalog); assert.deepEqual(fresh.value.document, catalog.document);
  copy.prompts[0].pack.system.content = 'changed';
  assert.ok(!(await createGmplCatalog(copy)).valid);
  const changedPrompt = structuredClone(prompt); changedPrompt.pack.system.content = 'changed';
  assert.ok(!(await validateGmplPromptArtifact(changedPrompt)).valid);
});
