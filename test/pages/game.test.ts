/**
 * The adventure game (#/game) as node tests: boot the real site app headlessly
 * over the stub DOM and drive it through actions — the same surface the browser
 * uses. Proves navigation runs on the flow engine, the puzzle chain is winnable
 * (no soft-lock), dialogue advances, and the dynamic tier degrades gracefully
 * without a key. Mirrors the browser e2e (packages/website/e2e/game-smoke.spec.js).
 */
import { describe, it } from 'node:test';
import * as assert from 'node:assert';

import { renderToString } from '@jarenjs/view';
import { mountGame as createGameHost } from '../../apps/pages/src/demos/game/mount.ts';
import { createGameRuntime, GAME_LOCALES } from '../../apps/pages/src/demos/game/runtime.ts';
import {
  PUZZLES, ITEMS, SCENERY, CHARACTERS, DIALOGUE,
} from '../../apps/pages/src/demos/game/gameContent.ts';
import { createStubHost } from '../assistant/dom.stub.ts';

/** A headless site parked on #/game. */
function mountGame() {
  const { container } = createStubHost();
  return createGameHost((container as any), { schedule: (f: any) => f(), onError: (error: any) => { throw error; } });
}

describe('website — the adventure game', function () {
  it('renders the title card, then the opening scene', function () {
    const app = mountGame();
    assert.match(renderToString(app.getVnode()), /Name your pirate/);
    app.dispatch('game/start');
    assert.strictEqual(app.getState().game.started, true);
    assert.match(renderToString(app.getVnode()), /The Dock of Shame/);
  });

  it('point-and-click: look, take, and flow-engine navigation', function () {
    const app = mountGame();
    app.dispatch('game/start');
    // LOOK at the crate
    app.dispatch('game/verb', 'look');
    app.dispatch('game/hotspot', 'crate');
    assert.match(JSON.stringify(app.getState().game.log), /padlock/i);
    // TAKE the compass
    app.dispatch('game/verb', 'take');
    app.dispatch('game/hotspot', 'compass');
    assert.ok(app.getState().game.inv.includes('compass'));
    // NAVIGATE through the fsmToApp scene action
    app.dispatch('game/go', 'market');
    assert.strictEqual(app.getState().game.room.current, 'market');
    // a bad exit (no edge from market to lighthouse) is a safe no-op
    app.dispatch('game/go', 'lighthouse');
    assert.strictEqual(app.getState().game.room.current, 'market');
  });

  it('is winnable with no soft-lock: brine the biscuits, plate the sandwich', function () {
    const app = mountGame();
    app.dispatch('game/start');
    const g = () => app.getState().game;
    // wharf: fill the bottle at the tide pool
    app.dispatch('game/verb', 'take'); app.dispatch('game/hotspot', 'bottle');
    app.dispatch('game/verb', 'use'); app.dispatch('game/inv', 'bottle'); app.dispatch('game/hotspot', 'tidepool');
    assert.ok(g().inv.includes('seawater'), 'bottle + tide pool → seawater');
    // diner: combine seawater with the biscuits
    app.dispatch('game/go', 'diner');
    assert.strictEqual(g().room.current, 'diner');
    app.dispatch('game/verb', 'take'); app.dispatch('game/hotspot', 'crackers');
    app.dispatch('game/inv', 'seawater'); app.dispatch('game/inv', 'crackers');
    assert.ok(g().inv.includes('brineglaze'), 'seawater + crackers → brine-glaze');
    // give them to Miles → the recipe → the win
    app.dispatch('game/verb', 'give'); app.dispatch('game/inv', 'brineglaze'); app.dispatch('game/hotspot', 'miles');
    assert.ok(g().inv.includes('recipe'), 'Miles rewards the recipe');
    assert.strictEqual(g().won, true, 'the adventure completes');
  });

  it('the megaphone chain pays off: pepper on the megaphone solves the signposted puzzle', function () {
    // regression: Marina's clue and the crate note both
    // pointed at the megaphone, but no puzzle targeted it — a dead end
    // against the header's "no dead ends"
    const app = mountGame();
    app.dispatch('game/start');
    const g = () => app.getState().game;
    app.dispatch('game/go', 'market');
    app.dispatch('game/verb', 'take'); app.dispatch('game/hotspot', 'pepper');
    assert.ok(g().inv.includes('pepper'), 'the pepper the crate note points at');
    app.dispatch('game/go', 'galleon');
    app.dispatch('game/verb', 'use'); app.dispatch('game/inv', 'pepper'); app.dispatch('game/hotspot', 'megaphone');
    assert.strictEqual(g().flags.solved_megaphone, true, 'the megaphone puzzle solves');
    assert.match(JSON.stringify(g().log), /clarity/, 'the done line pays the gag off');
  });

  it('the content vocabulary is honest by enumeration: no dead ends, no phantom rewards', function () {
    // regression: crate.reward was 'pepper_hint' (not
    // an ITEMS key — silently dropped by both consumers) and ITEMS.form
    // was obtainable by nothing (the gag counts /game/forms, not inventory)
    for (const p of Object.values(PUZZLES)) {
      assert.ok(ITEMS[p.solve.item], `${p.id}: the solve item exists`);
      assert.ok(SCENERY[p.solve.target] || CHARACTERS[p.solve.target] || ITEMS[p.solve.target],
        `${p.id}: the solve target exists`);
      if (p.reward !== undefined) {
        assert.ok(ITEMS[p.reward], `${p.id}: reward '${p.reward}' is an ITEMS key (the honest vocabulary)`);
      }
    }
    // every dialogue clue walks to a puzzle that exists (clue_<puzzle id>)
    let clues = 0;
    for (const tree of Object.values(DIALOGUE)) {
      for (const node of Object.values(tree.nodes)) {
        if (typeof node.give === 'string' && node.give.startsWith('clue_')) {
          clues += 1;
          assert.ok(PUZZLES[node.give.slice('clue_'.length)] !== undefined,
            `${node.give} signposts a puzzle that exists`);
        }
      }
    }
    assert.ok(clues >= 3, 'the crate, glaze and megaphone clues are all walked');
    // every item is obtainable: placed in the world, a combine result, or a reward
    const rewards = new Set(Object.values(PUZZLES).map((p) => p.reward));
    const combined = new Set(Object.values(ITEMS).flatMap((i) => Object.values(i.combine ?? {})));
    for (const item of Object.values(ITEMS)) {
      assert.ok(item.at !== undefined || combined.has(item.id) || rewards.has(item.id),
        `${item.id} is obtainable by something`);
    }
    assert.ok(!('form' in ITEMS), 'the unobtainable form item is gone');
  });

  it('dialogue opens a tree and an option reveals the crate clue', function () {
    const app = mountGame();
    app.dispatch('game/start');
    app.dispatch('game/verb', 'talk'); app.dispatch('game/hotspot', 'gullbert');
    assert.strictEqual(app.getState().game.dialogue.who, 'gullbert');
    app.dispatch('game/say-pick', 0);          // "Any advice about that crate?"
    assert.strictEqual(app.getState().game.flags.clue_crate, true);
    app.dispatch('game/dialogue-close');
    assert.strictEqual(app.getState().game.dialogue, null);
  });

  it('the insult sword-fight: learn by losing, then win — never a soft-lock', function () {
    const app = mountGame();
    app.dispatch('game/start');
    const g = () => app.getState().game;
    // reach the lighthouse and provoke Finch
    app.dispatch('game/go', 'diner'); app.dispatch('game/go', 'lighthouse');
    assert.strictEqual(g().room.current, 'lighthouse');
    app.dispatch('game/verb', 'talk'); app.dispatch('game/hotspot', 'finch');
    assert.ok(g().duel, 'talking to Finch starts the duel');
    // learn all three retorts by taking the hits (poise floors, never drops you)
    app.dispatch('game/duel-learn');
    app.dispatch('game/duel-learn');
    app.dispatch('game/duel-learn');
    assert.strictEqual(g().duel.known.length, 3, 'learned every retort');
    assert.ok(g().duel.poise >= 1, 'poise never reaches zero — no soft-lock');
    // now land the three matching comebacks (the insult cycles)
    app.dispatch('game/duel-say', g().duel.insult);
    app.dispatch('game/duel-say', g().duel.insult);
    app.dispatch('game/duel-say', g().duel.insult);
    assert.strictEqual(g().duel, null, 'the duel is won');
    assert.strictEqual(g().flags.solved_duel, true);
  });

  it('the duel can always be fled and is safe to re-enter', function () {
    const app = mountGame();
    app.dispatch('game/start');
    app.dispatch('game/go', 'diner'); app.dispatch('game/go', 'lighthouse');
    app.dispatch('game/verb', 'talk'); app.dispatch('game/hotspot', 'finch');
    assert.ok(app.getState().game.duel);
    app.dispatch('game/duel-flee');
    assert.strictEqual(app.getState().game.duel, null);
    // re-provoking starts a fresh duel
    app.dispatch('game/hotspot', 'finch');
    assert.ok(app.getState().game.duel);
  });

  it('running gags fire once, and giving an item never soft-locks', function () {
    const app = mountGame();
    app.dispatch('game/start');
    const g = () => app.getState().game;
    // give the compass to Gullbert (not a puzzle) — it is handed back
    app.dispatch('game/verb', 'take'); app.dispatch('game/hotspot', 'compass');
    app.dispatch('game/verb', 'give'); app.dispatch('game/inv', 'compass'); app.dispatch('game/hotspot', 'gullbert');
    assert.ok(g().inv.includes('compass'), 'the item comes back — no soft-lock');
    assert.strictEqual(g().forms.length, 1, 'an admiralty form is filed');
    // Reginald on first market arrival; the fourth-wall gag on the galleon
    app.dispatch('game/go', 'market');
    assert.match(JSON.stringify(g().log), /Reginald/);
    app.dispatch('game/go', 'galleon');
    assert.match(JSON.stringify(g().log), /pixel bleed/i);
  });

  it('exports the admiralty forms to CSV and round-trips a save via JSONX', function () {
    let saved: any = null; const downloads: any[] = [];
    const state = { game: { room: { current: 'wharf' }, forms: [{ item: 'magnetized compass', to: 'Gullbert the Gull' }], inv: ['compass'] } };
    const rt = createGameRuntime({
      getApp: () => ({ getState: () => state }),
      download: (name, text) => downloads.push({ name, text }),
      saveSlot: { read: () => saved, write: (s) => { saved = s; } },
    });
    const calls: any[] = [];
    const dispatch = (a: any, p: any) => calls.push({ a, p });
    // CSV export (@jarenjs/josl)
    rt.effects['game-export-forms']({}, dispatch);
    assert.strictEqual(downloads.length, 1);
    assert.match(downloads[0].name, /\.csv$/);
    assert.match(downloads[0].text, /Item surrendered|magnetized compass/);
    // JSONX save → load round-trip
    rt.effects['game-save']({}, dispatch);
    assert.ok(saved && saved.includes('wharf'), 'save writes a JSONX string');
    rt.effects['game-load']({}, dispatch);
    const restore = calls.find((c: any) => c.a === 'game/restore');
    assert.ok(restore, 'load dispatches game/restore');
    assert.strictEqual(restore.p.room.current, 'wharf');
  });

  it('the name form renders and the locale switch re-localizes it (forms + locales)', function () {
    const app = mountGame();
    assert.match(renderToString(app.getVnode()), /Pirate name/, 'the @jarenjs/forms field renders on the title card');
    app.dispatch('game/locale', 'nl');
    assert.strictEqual(app.getState().game.locale, 'nl');
    // re-derives buildFormViewModel with the compiled Dutch catalog
    assert.match(renderToString(app.getVnode()), /Pirate name/);
  });

  it('the locale switch offers English and every pack @jarenjs/locales ships', function () {
    assert.deepStrictEqual(GAME_LOCALES.map((l) => l.id), ['en', 'nl', 'de', 'et', 'hu', 'fr', 'es', 'pt', 'ru', 'tr', 'hi', 'bn', 'ta', 'ar', 'ur', 'ja', 'ko', 'zh-tw']);
    const app = mountGame();
    app.dispatch('game/locale', 'zh-tw');
    assert.strictEqual(app.getState().game.locale, 'zh-tw');
    assert.match(renderToString(app.getVnode()), />ZH-TW</);
  });

  it('the dynamic tier degrades gracefully without a key', function () {
    const calls: any[] = [];
    const state = {
      game: { dialogue: { who: 'gullbert' }, ask: 'what is a sandwich?' },
      ai: { settings: { provider: 'openrouter', apiKey: '', model: '' } },
    };
    const rt = createGameRuntime({
      getApp: () => ({ getState: () => state }),
      isConfigured: (s: any) => s.provider === 'openrouter' && s.apiKey.trim() !== '',
    });
    rt.effects['game-ai-say']({}, (action: any, payload: any) => calls.push({ action, payload }));
    assert.match(JSON.stringify(calls), /would answer live/i);
  });
});

describe('received structured character dialogue', () => {
  const settings = { provider: 'openrouter', model: 'scripted', baseUrl: 'https://fixture.invalid/v1', apiKey: 'scripted-fixture' };
  const response = (value: any) => new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: JSON.stringify(value) } }] }), { headers: { 'content-type': 'application/json' } });
  const begin = (app: any) => { app.dispatch('game/start'); app.dispatch('game/verb', 'talk'); app.dispatch('game/hotspot', 'gullbert'); app.dispatch('game/ask-draft', null, { target: { value: 'What is a receipt?' } }); app.dispatch('game/ask-send'); };
  const settle = async (app: any) => { for (let i = 0; i < 50 && app.read().thinking; i++) await new Promise(resolve => setTimeout(resolve, 1)); };
  it('uses the npc_line schema and renders a scripted reply', async t => {
    let request;
    const { container } = createStubHost();
    const app = createGameHost((container as any), { schedule: (fn: any) => fn(), settings: () => settings, aiFetch: async (_url: any, init: any) => { request = JSON.parse(init.body); return response({ line: 'A receipt keeps the gull honest.', mood: 'wry' }); } });
    t.after(() => app.dispose()); begin(app); await settle(app);
    assert.strictEqual(request!.response_format.json_schema.name, 'npc_line');
    assert.match(JSON.stringify(app.read().log), /A receipt keeps the gull honest/); assert.strictEqual(app.read().thinking, false);
  });
  it('keeps provider failures visible without changing the game position', async t => {
    const { container } = createStubHost();
    const app = createGameHost((container as any), { schedule: (fn: any) => fn(), settings: () => settings, aiFetch: async () => new Response('{"error":{"message":"scripted refusal"}}', { status: 400 }) });
    t.after(() => app.dispose()); begin(app); await settle(app);
    assert.match(JSON.stringify(app.read().log), /briefly speechless/); assert.strictEqual(app.read().room.current, 'wharf'); assert.strictEqual(app.read().thinking, false);
  });
  it('aborts disposal, ignores a late reply, and a remount clears transient thinking state', async () => {
    let release, signal;
    const pending = new Promise(resolve => { release = resolve; });
    const { container } = createStubHost();
    const app = createGameHost((container as any), { schedule: (fn: any) => fn(), settings: () => settings, aiFetch: (_url: any, init: any) => { signal = init.signal; return pending; } });
    begin(app); await Promise.resolve(); const snapshot = app.read(); app.dispose(); app.dispose();
    assert.strictEqual(signal!.aborted, true); release!(response({ line: 'must not land' })); await new Promise(resolve => setTimeout(resolve, 10));
    assert.deepStrictEqual(app.read(), snapshot);
    const resumed = createGameHost((container as any), { schedule: (fn: any) => fn(), state: snapshot });
    assert.strictEqual(resumed.read().thinking, false); assert.strictEqual(resumed.read().room.current, snapshot.room.current); resumed.dispose();
  });
});
