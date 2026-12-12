import { it } from 'node:test';
import assert from 'node:assert/strict';
import { mountCalculator } from '@tangleai/os/calculator';
import { StubDocument, StubElement, serialize } from '../assistant/dom.stub.ts';

class Element extends StubElement {
  readonly classes = new Set<string>();
  classList = {
    add: (...names: string[]) => names.forEach(name => this.classes.add(name)),
    remove: (...names: string[]) => names.forEach(name => this.classes.delete(name)),
  };
  append(child: StubElement) { this.appendChild(child); }
  remove() { this.parentNode?.removeChild(this); }
}
class Document extends StubDocument {
  createElement(tag: string) { return new Element(this, tag); }
}

for (const kind of ['calculator', 'converter'] as const) {
  it('mounts and disposes a host-owned offline ' + kind, async () => {
    const node = new Document().createElement('section');
    let locale;
    const close = mountCalculator(node as unknown as HTMLElement, kind, {
      locale: 'nl', offline: true,
      messagesFor(language) { locale = language; return undefined; },
      onError(error) { throw error; },
    });
    assert.equal(locale, 'nl');
    assert.ok(node.classes.has('tos-surface-' + kind));
    // The converter dispatches its initial mode through the application.
    await new Promise(resolve => setImmediate(resolve));
    const markup = serialize(node);
    assert.ok(markup.includes('calc-modes'));
    assert.equal(markup.includes('<select'), kind === 'converter');
    close();
    assert.equal(node.childNodes.length, 0);
    assert.equal(node.classes.size, 0);
  });
}
