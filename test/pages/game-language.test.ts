/**
 * The Adventure game's own words come from the Pages catalogue: under the
 * sentinel pack every control and message renders as its key, and what is left
 * in English is the game's script (`gameContent.ts`: rooms, people, items,
 * dialogue, insults, and the narration around them). In German no English
 * sentence of the game's catalogue is left, and the name field's validation
 * starts in the host's language. The story's words are marked English and
 * isolated, so a right-to-left window keeps their punctuation.
 */
import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { renderToString } from '@jarenjs/view';
import { mountGame } from '../../apps/pages/src/demos/game/mount.ts';
import { GAME_LOCALES } from '../../apps/pages/src/demos/game/runtime.ts';
import * as script from '../../apps/pages/src/demos/game/gameContent.ts';
import { gameEn } from '../../apps/pages/src/os/messages/game.ts';
import { PAGES_PACKS } from '../../apps/pages/src/os/packs.ts';
import { setPagesLanguage, setPagesMessages } from '../../apps/pages/src/os/i18n.ts';
import { createStubHost } from '../assistant/dom.stub.ts';

const mount = (options: any = {}) => mountGame((createStubHost().container as any), { schedule: (f: any) => f(), onError: (error: any) => { throw error; }, ...options });

/** Every string the script holds, at any depth. */
function scriptStrings(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value === 'string') out.add(value.trim());
  else if (value && typeof value === 'object') for (const v of Object.values(value)) scriptStrings(v, out);
  return out;
}
const SCRIPT = scriptStrings(Object.fromEntries(Object.entries(script).filter(([, v]) => typeof v !== 'function')));

const decode = (text: string) => text.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** The page's text and its tooltips and placeholders, one piece per line. */
function pieces(html: string): string[] {
  const attributes = [...html.matchAll(/\s(?:title|placeholder|aria-label)="([^"]*)"/g)].map(m => m[1]);
  return [...html.replace(/<[^>]*>/g, '\n').split('\n'), ...attributes].map(s => decode(s).trim()).filter(Boolean);
}
/** The language buttons' codes (`EN`, `ZH-TW`): names of languages, the same in every one. */
const CODES = new Set(GAME_LOCALES.map(l => l.label));
/** A script line as the view frames it: behind an icon (a room's, the title's, the held hand) or inside quote marks. */
const unframed = (piece: string) => piece.replace(/^[^\p{L}"“]+/u, '').replace(/^“(.*)”$/su, '$1').trim();
/** What a render says that is neither a catalogue key, nor the script, nor a line the story wrote into the log.
 * The name field's validation message is Jaren's own pack (`@jarenjs/locales`), so it is left out here. */
function stray(app: any): string[] {
  const told = new Set<string>(app.read().log.map((line: any) => String(line.text).trim()));
  const html = renderToString(app.getVnode()).replace(/<p class="jaren-form-error"[^>]*>[^<]*<\/p>/g, '');
  return pieces(html)
    .map(piece => piece.replace(/⟦[^⟧]*⟧/g, '').trim())
    .filter(piece => /\p{L}/u.test(piece) && !CODES.has(piece) && !told.has(piece) && !SCRIPT.has(piece) && !SCRIPT.has(unframed(piece)));
}

/** Every screen: the title card, the scene with items and people, the inventory, a dialogue, the duel, the won goal bar. */
function tour(app: any) {
  const seen: string[][] = [stray(app)];
  app.dispatch('game/start');
  seen.push(stray(app));
  app.dispatch('game/verb', 'take'); app.dispatch('game/hotspot', 'compass');
  app.dispatch('game/inv', 'compass'); app.dispatch('game/save'); app.dispatch('game/load'); app.dispatch('game/export-forms');
  app.dispatch('game/verb', 'use'); app.dispatch('game/clear-held'); app.dispatch('game/hotspot', 'crate');
  app.dispatch('game/verb', 'give'); app.dispatch('game/hotspot', 'gullbert');
  seen.push(stray(app));
  app.dispatch('game/verb', 'talk'); app.dispatch('game/hotspot', 'gullbert');
  app.dispatch('game/ask-draft', null, { target: { value: 'Hello?' } }); app.dispatch('game/ask-send');
  seen.push(stray(app));
  app.dispatch('game/dialogue-close');
  app.dispatch('game/restore', { ...app.read(), room: { current: 'lighthouse' } });
  app.dispatch('game/hotspot', 'finch');
  app.dispatch('game/duel-learn'); app.dispatch('game/duel-say', 0);
  seen.push(stray(app));
  app.dispatch('game/duel-flee');
  app.dispatch('game/restore', { ...app.read(), won: true });
  seen.push(stray(app));
  return seen.flat();
}

describe('the Adventure game in the desktop\'s language', () => {
  afterEach(() => { setPagesMessages(); setPagesLanguage('en'); });

  it('renders every control and message from the catalogue; only the script is left', () => {
    setPagesMessages('sentinel');
    const app = mount();
    const left = tour(app);
    assert.deepEqual([...new Set(left)], []);
    assert.ok(app.read().log.some((line: any) => /⟦game\/[a-z-]+⟧/.test(line.text)), 'the log carries the catalogue\'s lines');
    app.dispose();
  });

  it('says nothing about the story\'s language in English', () => {
    const app = mount();
    assert.match(renderToString(app.getVnode()), /<p class="game-hint game-story-language"><\/p>/);
    app.dispose();
  });

  it('leaves no English sentence of its catalogue in German, and the name field validates in German', () => {
    setPagesMessages(PAGES_PACKS.de); setPagesLanguage('de');
    let saved: string | null = null;
    const app = mount({ state: { ...mountState(), locale: 'de' }, saveSlot: { read: () => saved, write: (text: string) => { saved = text; } } });
    const html = renderToString(app.getVnode());
    assert.match(html, /Benennen Sie Ihren Piraten/);
    assert.match(html, /Piratenname/);
    // the story stays English, and the title card says so in the desktop's language
    assert.match(html, /<p class="game-hint game-story-language">Die Geschichte wird auf Englisch erzählt\.<\/p>/);
    assert.match(html, /class="jaren-form-error"[^>]*>[^<]*\b3\b/, 'the name field says what it needs');
    assert.doesNotMatch(html, /Must be at least/, 'Jaren\'s own pack speaks German for the field');
    app.dispatch('game/start');
    const played = [renderToString(app.getVnode())];
    app.dispatch('game/save');
    played.push(renderToString(app.getVnode()));
    const english = Object.entries(gameEn).filter(([key, en]) => PAGES_PACKS.de[key as keyof typeof PAGES_PACKS.de] !== en).map(([, en]) => en.replace(/\{[a-z]+\}/g, ''));
    for (const page of [html, ...played]) for (const sentence of english) assert.ok(!decode(page).includes(sentence), `English left: ${sentence}`);
    assert.match(played[1], /Reise gespeichert/);
    // the story's words are marked English and isolated, so a right-to-left window keeps their punctuation; a log line takes its own words' direction
    assert.match(played[1], /<h2>⚓ <bdi lang="en">The Dock of Shame<\/bdi><\/h2>/);
    assert.match(played[1], /<p class="game-line sys" dir="auto">💾 Reise gespeichert\.<\/p>/);
    app.dispose();
  });
});

function mountState() {
  const app = mount();
  const state = app.read();
  app.dispose();
  return state;
}
