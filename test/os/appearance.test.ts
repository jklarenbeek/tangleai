import { it } from 'node:test';
import assert from 'node:assert/strict';
import { appearanceMessagesEn, appearanceMessagesNl, appearanceMount, cleanAppearance } from '@tangleai/os/appearance';
import { StubDocument, StubElement, fire, serialize } from '../assistant/dom.stub.ts';

class Element extends StubElement {
  style = { background: '', backgroundColor: '' };
  append(child: StubElement | string) {
    this.appendChild(typeof child === 'string' ? this.ownerDocument.createTextNode(child) : child);
  }
  replaceChildren() { this.textContent = ''; }
}
class Document extends StubDocument {
  createElement(tag: string) { return new Element(this, tag); }
}

function elements(root: StubElement): StubElement[] {
  return [root, ...root.childNodes.flatMap(child => child instanceof StubElement ? elements(child) : [])];
}

it('retains only the supported scheme, kit, colours and wallpaper values', () => {
  const custom = { accent: '#aA731F', knot: '#123456', seed: 0, pattern: 'moire', corners: 'round', spacing: 'compact', density: 1.4, glass: 0 };
  assert.deepEqual(cleanAppearance({ kit: 'tide', scheme: 'dark', custom: { ...custom, password: 'x' }, other: 'ignored' }),
    { kit: 'tide', scheme: 'dark', custom });
  assert.deepEqual(cleanAppearance({ kit: 'unknown', scheme: 'other', custom: { accent: 'red', knot: 'url(other)',
    pattern: 'constructor', seed: 2 ** 31, density: 0.1, glass: NaN, corners: 'x', spacing: 'y' } }),
    { scheme: 'system', kit: 'loom', custom: {} });
  assert.deepEqual(cleanAppearance(), cleanAppearance(null));
});

it('keeps the keys and placeholders of the default catalogues aligned', () => {
  const placeholders = (value: string) => value.match(/\{[a-z]+\}/g)?.sort() ?? [];
  assert.deepEqual(Object.keys(appearanceMessagesEn).sort(), Object.keys(appearanceMessagesNl).sort());
  for (const key of Object.keys(appearanceMessagesEn) as (keyof typeof appearanceMessagesEn)[])
    assert.deepEqual(placeholders(appearanceMessagesEn[key]), placeholders(appearanceMessagesNl[key]), key);
});

it('edits host preferences, follows the dock, preserves slider drags and ignores late imports after disposal', async () => {
  const pane = new Document().createElement('section');
  let state = cleanAppearance({ scheme: 'light', custom: { glass: 0 } });
  let refresh = () => {}, stopped = 0;
  const close = appearanceMount({
    locale: 'nl-NL',
    read: () => state,
    write(patch) { state = { ...state, ...patch }; refresh(); },
    subscribe(update) { refresh = update; return () => { stopped++; }; },
    resetDock: () => true,
  })(pane as unknown as HTMLElement);
  const get = (attribute: string, value: string) => {
    const element = elements(pane).find(el => el.getAttribute(attribute) === value);
    assert.ok(element, attribute + '=' + value);
    return element;
  };
  assert.equal(serialize(pane.childNodes[0]), '<h2>Weergave</h2>');
  fire(get('data-kit', 'tide'), 'click');
  assert.deepEqual(state.custom, {});
  assert.equal(state.kit, 'tide');
  const slider = get('type', 'range');
  slider.value = '1.7';
  fire(slider, 'input');
  assert.equal(slider, get('type', 'range'));
  const swatch = get('aria-label', '#b81c5c') as Element;
  assert.equal(swatch.style.backgroundColor, '#b81c5c');
  assert.equal(swatch.attributes.has('style'), false);
  fire(swatch, 'click');
  assert.deepEqual(state.custom, { density: 1.7, accent: '#b81c5c' });
  state.scheme = 'dark';
  refresh();
  assert.ok(get('value', 'dark').attributes.has('checked'));
  fire(get('id', 'tos-dock-reset'), 'click');
  assert.ok(serialize(get('role', 'status')).includes(appearanceMessagesNl['appearance/dock-reset-done']));

  const pick = (kit: string) => {
    const input = get('type', 'file');
    const text = async () => JSON.stringify({ $tangletheme: '0.1', kit, scheme: 'unknown', custom: { accent: '#123456', pattern: 'url(x)' }, other: true });
    Object.defineProperty(input, 'files', { configurable: true, value: [{ text }] });
    fire(input, 'change');
  };
  pick('invalid');
  await Promise.resolve();
  assert.ok(serialize(get('role', 'status')).includes(appearanceMessagesNl['appearance/not-a-theme']));
  pick('topograph');
  await Promise.resolve();
  assert.deepEqual(state, { scheme: 'dark', kit: 'topograph', custom: { accent: '#123456' } });
  pick('loom');
  close();
  close();
  await Promise.resolve();
  assert.equal(state.kit, 'topograph');
  refresh();
  assert.equal(stopped, 1);
  assert.equal(pane.childNodes.length, 0);
});
