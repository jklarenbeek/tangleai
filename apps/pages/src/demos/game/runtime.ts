/**
 * "The Unbearable Lightness of Being a Pirate" — the game's JS boundary.
 * The site page stays a stylesheet; JavaScript lives only here, at the
 * derivation (the page view model) and the resolver/AI effects.
 *
 * Scene navigation is the @jarenjs/flow engine, where `sceneApp()` bakes the
 * location-graph FSM into pure app actions (scene/go-<room>). The verb
 * resolver is a small effect that reads state.game and dispatches narration
 * + inventory patches — no game rule is hand-wired into the view. When the
 * player brings an OpenRouter key, the same NPCs answer live through
 * @tangleai/models, in the exact voice the content declares.
 */
import { createChatClient, createStructuredOutput } from '@tangleai/models';
import { createFormActions } from '@jarenjs/app';
import { buildFormModel, buildFormViewModel } from '@jarenjs/forms';
import { playCatalogs, LOCALES } from '../playground/validator.ts';
import { stringifyCsv } from '@jarenjs/josl/csv';
import { stringifyJsonx, parseJsonx } from '@jarenjs/josl/jsonx';
import { sceneApp } from './gameFsms.ts';
import { t, pagesLanguage } from '../../os/i18n.ts';
import {
  TITLE, GOAL, VERBS, STORY, NARRATION,
  LOCATIONS, CHARACTERS, ITEMS, SCENERY, PUZZLES, DIALOGUE, DUEL, INSULTS, GAGS,
} from './gameContent.ts';

const POISE_MAX = 3;
/** The name a provider shows the key's owner for these calls; not text on the page. */
const APP_NAME = 'Tangle adventure';

// The "name your pirate" form (@jarenjs/forms) with localized validation
// (@jarenjs/locales). Custom action names so it never collides with another
// surface's generated-form actions (the flowstudio inspector does the same).
// Its label and description are the desktop's language, so it is built once per language.
const nameModels = new Map<string, any>();
function nameModel() {
  const lang = pagesLanguage();
  if (!nameModels.has(lang)) nameModels.set(lang, buildFormModel({
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 3, maxLength: 24, title: t('game/pirate-name'), description: t('game/pirate-name-hint') },
    },
    required: ['name'],
  }));
  return nameModels.get(lang);
}
/** Each verb's label in the desktop's language. */
const verbLabel = (id: typeof VERBS[number]) => ({
  look: t('game/verb-look'), take: t('game/verb-take'), use: t('game/verb-use'), talk: t('game/verb-talk'), give: t('game/verb-give'),
})[id];
export const NAME_FORM_ACTIONS = {
  input: 'game/f-input', check: 'game/f-check', number: 'game/f-number',
  json: 'game/f-json', add: 'game/f-add', remove: 'game/f-remove',
};
// the forms catalogs the playground compiles once for the whole site ('en' is the built-in default);
// the game's own button order first, then any language a later pack adds, so a pack never lacks a button
const ORDER = ['en', 'nl', 'de', 'et', 'hu', 'fr', 'es', 'pt', 'ru', 'tr', 'hi', 'bn', 'ta', 'ar', 'ur', 'ja', 'ko', 'zh-tw'];
export const GAME_LOCALES = [...ORDER.filter((id) => LOCALES.includes(id)), ...LOCALES.filter((id) => !ORDER.includes(id))].map((id) => ({ id, label: id.toUpperCase() }));

const scene = sceneApp();   // { slice: { current }, actions: { 'scene/go-*' } }

/** Everything present in a room right now (items not yet taken, scenery, npcs). */
function roomThings(room: any, inv: any) {
  const items = Object.values(ITEMS).filter((i) => i.at === room && !inv.includes(i.id));
  const scenery = Object.values(SCENERY).filter((s) => s.at === room);
  const npcs = Object.values(CHARACTERS).filter((c) => c.at === room);
  return { items, scenery, npcs };
}

/** Look up any addressable thing by id (room item, held item, scenery, npc). */
function thing(id: any) {
  return ITEMS[id] ?? SCENERY[id] ?? CHARACTERS[id] ?? null;
}

// ------------------------------------------------------------------
// Actions (pure JSON) — scene navigation + the game's own verbs
// ------------------------------------------------------------------
export const GAME_ACTIONS = {
  ...scene.actions,

  'game/start': {
    patch: [
      { op: 'replace', path: '/game/started', value: true },
      { op: 'add', path: '/game/log/-', value: { kind: 'sys', text: STORY.start } },
    ],
  },
  // the "name your pirate" form writes through custom-namespaced form actions
  // (dataPointer /game/nameForm) so it never clashes with another surface's
  ...createFormActions({ dataPointer: '/game/nameForm', actions: NAME_FORM_ACTIONS }),
  'game/locale': { patch: [{ op: 'replace', path: '/game/locale', value: '$payload' }] },
  'game/verb': { patch: [{ op: 'replace', path: '/game/verb', value: '$payload' }] },
  'game/held': {
    patch: [{
      op: 'replace', path: '/game/held',
      value: { $if: [{ $eq: ['$.game.held', '$payload'] }, null, '$payload'] }
    }],
  },
  // navigation goes through the flow engine: this triggers the fsmToApp
  // scene/go-<room> action (guarded by the current room), so a bad exit is
  // simply a no-op — the scene graph enforces "no dead ends".
  'game/go': { effects: [{ run: 'game-move', with: { to: '$payload' } }] },
  // arm/combine an inventory item
  'game/inv': { effects: [{ run: 'game-inv', with: { id: '$payload' } }] },
  // click a hotspot (or an inventory item with a verb armed) → resolve
  'game/hotspot': { effects: [{ run: 'game-interact', with: { target: '$payload' } }] },
  // narration + world mutations the resolver dispatches
  'game/say': { patch: [{ op: 'add', path: '/game/log/-', value: '$payload' }] },
  'game/give': { patch: [{ op: 'add', path: '/game/inv/-', value: '$payload' }] },
  'game/consume': {
    patch: [{
      op: 'replace', path: '/game/inv',
      value: [{ $for: { x: '$.game.inv[*]' }, $where: { $ne: ['$x', '$payload'] }, $return: '$x' }]
    }],
  },
  'game/flag': { patch: [{ op: 'add', path: { $concat: ['/game/flags/', '$payload'] }, value: true }] },
  'game/clear-held': { patch: [{ op: 'replace', path: '/game/held', value: null }] },
  'game/won': {
    patch: [
      { op: 'replace', path: '/game/won', value: true },
      { op: 'add', path: '/game/log/-', value: '$payload' },
    ],
  },

  // dialogue
  'game/talk': { effects: [{ run: 'game-talk', with: { who: '$payload' } }] },
  'game/dialogue': { patch: [{ op: 'replace', path: '/game/dialogue', value: '$payload' }] },
  'game/say-pick': { effects: [{ run: 'game-dialogue-pick', with: { index: '$payload' } }] },
  'game/dialogue-close': { patch: [{ op: 'replace', path: '/game/dialogue', value: null }] },

  // the insult sword-fight (poise, not health — you never lose, only learn)
  'game/duel-start': { effects: [{ run: 'game-duel-start' }] },
  'game/duel': { patch: [{ op: 'replace', path: '/game/duel', value: '$payload' }] },
  'game/duel-say': { effects: [{ run: 'game-duel-say', with: { index: '$payload' } }] },
  'game/duel-learn': { effects: [{ run: 'game-duel-learn' }] },
  'game/duel-flee': {
    patch: [
      { op: 'replace', path: '/game/duel', value: null },
      { op: 'add', path: '/game/log/-', value: { kind: 'sys', text: STORY.stepBack } },
    ],
  },

  // the "admiralty forms in triplicate" running gag → exports to CSV
  'game/form': { patch: [{ op: 'add', path: '/game/forms/-', value: '$payload' }] },
  'game/export-forms': { effects: [{ run: 'game-export-forms' }] },

  // save / load the whole run (serialized with JSONX to localStorage)
  'game/save': { effects: [{ run: 'game-save' }] },
  'game/load': { effects: [{ run: 'game-load' }] },
  'game/restore': { patch: [{ op: 'replace', path: '/game', value: '$payload' }] },

  // the dynamic (keyed) tier: ask an NPC anything in free text
  'game/ask-draft': { patch: [{ op: 'replace', path: '/game/ask', value: '$event.value' }] },
  'game/ask-send': { effects: [{ run: 'game-ai-say' }] },
  'game/ai-reply': {
    patch: [
      { op: 'add', path: '/game/log/-', value: '$payload' },
      { op: 'replace', path: '/game/ask', value: '' },
      { op: 'replace', path: '/game/thinking', value: false },
    ],
  },
  'game/ai-thinking': { patch: [{ op: 'replace', path: '/game/thinking', value: '$payload' }] },
};

// ------------------------------------------------------------------
// The page view model (state.game → $.ui.game)
// ------------------------------------------------------------------
export function gamePageViewModel(game: any) {
  const room = LOCATIONS[game.room.current];
  const { items, scenery, npcs } = roomThings(game.room.current, game.inv);
  const dlg = game.dialogue;
  const npc = dlg ? CHARACTERS[dlg.who] : null;
  const node = dlg ? DIALOGUE[dlg.who]?.nodes[dlg.node] : null;
  return {
    // the controls' words, in the desktop's language when they are drawn
    labels: {
      namePirate: t('game/name-pirate'), validationLanguage: t('game/validation-language'), setSail: t('game/set-sail'), hint: t('game/hint'),
      // the story is English in every language: said in the desktop's own, and not in English itself
      storyEnglish: pagesLanguage() === 'en' ? '' : t('game/story-english'),
      endConversation: t('game/end-conversation'), askPlaceholder: t('game/ask-placeholder'), ask: t('game/ask'),
      stepBack: t('game/step-back'), poise: t('game/poise'), landed: t('game/landed'), learn: t('game/learn'), retortKnown: t('game/retort-known'),
      truce: t('game/truce'), exits: t('game/exits'), items: t('game/items'), scenery: t('game/scenery'), people: t('game/people'),
      inventory: t('game/inventory'), empty: t('game/empty'), map: t('game/map'), save: t('game/save'), load: t('game/load'),
      forms: t('game/forms', { count: game.forms.length }),
    },
    title: TITLE,
    goal: GOAL,
    started: game.started,
    pirate: game.nameForm.name,
    // the @jarenjs/forms name field, its validation localized (@jarenjs/locales)
    nameForm: buildFormViewModel(nameModel(), game.nameForm, { validateFields: true, catalog: playCatalogs.catalogFor(game.locale) }),
    locales: GAME_LOCALES.map((l) => ({ ...l, active: l.id === game.locale })),
    won: game.won,
    verb: game.verb,
    held: game.held,
    heldName: game.held ? (ITEMS[game.held]?.name ?? game.held) : null,
    verbs: VERBS.map((id) => ({ id, label: verbLabel(id), active: id === game.verb })),
    room: {
      id: room.id, name: room.name, icon: room.icon, look: room.look,
      exits: room.exits.map((id: any) => ({ id, name: LOCATIONS[id].name, event: `scene/go-${id}` })),
      items: items.map((i) => ({ id: i.id, name: i.name })),
      scenery: scenery.map((s) => ({ id: s.id, name: s.name })),
      npcs: npcs.map((c) => ({ id: c.id, name: c.name })),
    },
    inv: game.inv.map((id: any) => ({ id, name: ITEMS[id]?.name ?? id, held: game.held === id })),
    forms: game.forms.length,
    log: game.log,
    dialogue: dlg && node ? {
      who: npc!.name,
      text: node.text,
      options: (node.options ?? []).map((o: any, i: any) => ({ index: i, text: o.text })),
    } : null,
    duel: game.duel ? {
      who: CHARACTERS[DUEL.who].name,
      insult: INSULTS[game.duel.insult].insult,
      poiseText: '◆'.repeat(game.duel.poise) + '◇'.repeat(POISE_MAX - game.duel.poise),
      landed: game.duel.landed, win: DUEL.win,
      known: game.duel.known.map((i: any) => ({ index: i, text: INSULTS[i].comeback })),
      canLearn: !game.duel.known.includes(game.duel.insult),
      // the poise/score gauge as a @jarenjs/charts bar
      chart: {
        type: 'bar', title: t('game/duel-chart'), valLabel: '',
        categories: [t('game/poise'), t('game/landed')],
        series: [{ name: '', values: [game.duel.poise, game.duel.landed] }],
      },
    } : null,
    ask: game.ask ?? '',
    thinking: game.thinking ?? false,
    // the map is a mermaid projection of the scene graph, built in the runtime
    mapSource: sceneMermaid(game.room.current),
  };
}

/** The in-game map: the scene graph as a mermaid flowchart, current room
 * marked with a pin in its label (parser-safe — no classDef). */
function sceneMermaid(current: any) {
  const label = (id: any) => (id === current ? `📍 ${LOCATIONS[id].name}` : LOCATIONS[id].name);
  const lines = ['flowchart LR'];
  const seen = new Set();
  for (const from of Object.keys(LOCATIONS)) {
    for (const to of LOCATIONS[from].exits) {
      const key = [from, to].sort().join('~');
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push(`  ${from}[${label(from)}] --- ${to}[${label(to)}]`);
    }
  }
  return lines.join('\n');
}

// ------------------------------------------------------------------
// The runtime: the verb resolver + dialogue + the AI (keyed) effects
// ------------------------------------------------------------------
/** @param env */
export function createGameRuntime(env: {
  getApp: () => any;
  aiFetch?: typeof fetch;
  isConfigured?: (s: any) => boolean;
  download?: (name: string, text: string) => void;
  headers?: Record<string, string>;
  saveSlot?: {
    read: () => string | null;
    write: (s: string) => any;
  };
}) {
  let disposed = false;
  const lifetime = new AbortController();
  const say = (dispatch: any, text: any, kind = 'narrate') => dispatch('game/say', { kind, text });

  const rawEffects = {
    // navigation: dispatch the flow engine's generated scene action. A move
    // with no exit from here fails the FSM guard and changes nothing.
    'game-move': (props: any, dispatch: any) => {
      // dispatches from an effect are QUEUED (applied after this returns), so
      // decide validity from the content graph, not post-dispatch state.
      const g = env.getApp().getState().game;
      if (!LOCATIONS[g.room.current]?.exits.includes(props.to)) return;   // no exit → no-op
      dispatch(`scene/go-${props.to}`);   // the flow engine performs the move
      dispatch('game/dialogue-close');
      // running gags fire once, on first arrival (flags are still pre-move here)
      if (props.to === 'market' && !g.flags.gag_reginald) { dispatch('game/flag', 'gag_reginald'); say(dispatch, GAGS.reginald, 'sys'); }
      if (props.to === 'galleon' && !g.flags.gag_fourthwall) { dispatch('game/flag', 'gag_fourthwall'); say(dispatch, GAGS.fourthWall, 'sys'); }
    },

    // export the collected admiralty forms as a CSV download (@jarenjs/josl)
    'game-export-forms': (_props: any, dispatch: any) => {
      const forms = env.getApp().getState().game.forms;
      if (!forms.length) { say(dispatch, t('game/no-forms'), 'sys'); return; }
      const filed = t('game/csv-filed');
      const rows = forms.map((f: any, i: any) => ({ [t('game/csv-number')]: `${i + 1}/${i + 1}/${i + 1}`, [t('game/csv-item')]: f.item, [t('game/csv-recipient')]: f.to, [t('game/csv-status')]: filed }));
      env.download?.('admiralty-forms.csv', stringifyCsv(rows));
      say(dispatch, t('game/forms-filed', { count: forms.length }), 'sys');
    },

    // save / load the run, serialized with JSONX (@jarenjs/josl)
    'game-save': (_props: any, dispatch: any) => {
      try {
        if (!env.saveSlot || env.saveSlot.write(stringifyJsonx(env.getApp().getState().game)!) === false) throw new Error('Save unavailable');
        say(dispatch, t('game/saved'), 'sys');
      }
      catch { say(dispatch, t('game/save-failed'), 'sys'); }
    },
    'game-load': (_props: any, dispatch: any) => {
      const raw = env.saveSlot?.read();
      if (!raw) { say(dispatch, t('game/no-save'), 'sys'); return; }
      try { dispatch('game/restore', parseJsonx(raw)); say(dispatch, t('game/restored'), 'sys'); }
      catch { say(dispatch, t('game/unreadable'), 'sys'); }
    },

    // resolve the armed verb against a clicked target
    'game-interact': (props: any, dispatch: any) => {
      const g = env.getApp().getState().game;
      const id = props.target;
      const it = thing(id);
      if (it === null) return;
      const verb = g.verb;

      if (verb === 'look') { say(dispatch, NARRATION.examine(it.name, it.examine ?? ('look' in it ? it.look : undefined) ?? STORY.nothingRemarkable)); return; }

      if (verb === 'talk') {
        if (CHARACTERS[id]) dispatch('game/talk', id);
        else say(dispatch, NARRATION.talkToThing(it.name));
        return;
      }

      if (verb === 'take') {
        if (ITEMS[id] && ITEMS[id].at === g.room.current && ITEMS[id].portable && !g.inv.includes(id)) {
          dispatch('game/give', id);
          say(dispatch, NARRATION.pocket(it.name));
        } else if (CHARACTERS[id]) say(dispatch, NARRATION.declinesPocket(it.name));
        else say(dispatch, NARRATION.cannotTake(it.name));
        return;
      }

      if (verb === 'use') {
        const held = g.held;
        if (!held) { say(dispatch, t('game/use-needs-item')); return; }
        resolveUse(dispatch, g, held, id);
        return;
      }

      if (verb === 'give') {
        const held = g.held;
        if (!held) { say(dispatch, t('game/give-needs-item')); return; }
        if (!CHARACTERS[id]) { say(dispatch, NARRATION.noHands(it.name)); return; }
        resolveGive(dispatch, g, held, id);
        return;
      }
    },

    // arm/combine from the inventory: click one to arm, click another to combine
    'game-inv': (props: any, dispatch: any) => {
      const g = env.getApp().getState().game;
      const id = props.id;
      if (!g.held || g.held === id) { dispatch('game/held', id); return; }
      // both are inventory items → try a combine
      resolveUse(dispatch, g, g.held, id);
    },

    // open a dialogue tree at its root — but Finch demands a duel first
    'game-talk': (props: any, dispatch: any) => {
      if (props.who === DUEL.who) {
        const g = env.getApp().getState().game;
        if (!g.flags.solved_duel) { dispatch('game/duel-start'); return; }
        say(dispatch, NARRATION.duelDone(CHARACTERS[DUEL.who].name), 'npc');
        return;
      }
      const tree = DIALOGUE[props.who];
      if (!tree) { say(dispatch, NARRATION.nothingToSay(CHARACTERS[props.who]?.name)); return; }
      dispatch('game/dialogue', { who: props.who, node: tree.root });
    },

    // ---- the insult sword-fight ----
    'game-duel-start': (_props: any, dispatch: any) => {
      say(dispatch, DUEL.intro, 'npc');
      dispatch('game/duel', { poise: POISE_MAX, landed: 0, insult: 0, known: [] });
      say(dispatch, NARRATION.says(CHARACTERS[DUEL.who].name, INSULTS[0].insult), 'npc');
    },
    // answer with a known comeback: matching index lands it, else costs poise
    'game-duel-say': (props: any, dispatch: any) => {
      const d = env.getApp().getState().game.duel;
      if (!d || !d.known.includes(props.index)) return;
      if (props.index === d.insult) {
        const landed = d.landed + 1;
        say(dispatch, NARRATION.riposte(INSULTS[props.index].comeback), 'win');
        if (landed >= DUEL.win) {
          dispatch('game/duel', null);
          dispatch('game/flag', 'solved_duel');
          say(dispatch, DUEL.victory, 'win');
          return;
        }
        throwNext(dispatch, { poise: d.poise, landed, known: d.known }, d.insult);
      } else {
        let poise = d.poise - 1;
        say(dispatch, STORY.duelMiss);
        if (poise <= 0) { poise = 1; say(dispatch, STORY.duelReset, 'sys'); }
        dispatch('game/duel', { ...d, poise });
      }
    },
    // take the hit to learn the current comeback, then face the next insult
    'game-duel-learn': (_props: any, dispatch: any) => {
      const d = env.getApp().getState().game.duel;
      if (!d) return;
      if (d.known.includes(d.insult)) { say(dispatch, t('game/retort-known')); return; }
      say(dispatch, NARRATION.learn(INSULTS[d.insult].comeback), 'sys');
      const poise = Math.max(1, d.poise - 1);
      throwNext(dispatch, { poise, landed: d.landed, known: [...d.known, d.insult] }, d.insult);
    },

    // the dynamic tier: an NPC answers free text live, in-character
    // pick a dialogue option: apply its flag, advance or close
    'game-dialogue-pick': (props: any, dispatch: any) => {
      const g = env.getApp().getState().game;
      const dlg = g.dialogue; if (!dlg) return;
      const node = DIALOGUE[dlg.who].nodes[dlg.node];
      const opt = node.options[props.index]; if (!opt) return;
      if (opt.give) dispatch('game/flag', opt.give);
      if (opt.to === null || opt.to === undefined) { dispatch('game/dialogue-close'); return; }
      const next = DIALOGUE[dlg.who].nodes[opt.to];
      if (next?.give) dispatch('game/flag', next.give);
      dispatch('game/dialogue', { who: dlg.who, node: opt.to });
    },

    // the dynamic tier: an NPC answers free text live, in-character
    'game-ai-say': (props: any, dispatch: any) => {
      const state = env.getApp().getState();
      const g = state.game;
      const s = state.ai.settings;
      const who = g.dialogue?.who;
      const npc = who ? CHARACTERS[who] : null;
      if (!npc) return;
      const question = (g.ask ?? '').trim();
      if (!question) return;
      if (!env.isConfigured?.(s)) {
        say(dispatch, t('game/no-provider', { name: npc.name }), 'sys');
        return;
      }
      dispatch('game/ai-thinking', true);
      const client = createChatClient({
        provider: s.provider, baseUrl: s.baseUrl, apiKey: s.apiKey, model: s.model,
        fetch: env.aiFetch,
        headers: env.headers ?? { 'X-Title': APP_NAME },
      });
      const out = createStructuredOutput({
        client, name: 'npc_line', maxRepairs: 1,
        schema: { type: 'object', required: ['line'], properties: { line: { type: 'string' }, mood: { type: 'string' } } },
      });
      const sys = `You are ${npc.name}, a character in a comedy pirate adventure. VOICE (stay in it, always): ${npc.voice}. The player's goal: ${GOAL}. Keep replies to 1-2 sentences, in-character, funny, never breaking the game. Reply as JSON {"line": "...", "mood": "..."}.`;
      return out.generate([{ role: 'system', content: sys }, { role: 'user', content: question }], { signal: lifetime.signal })
        .then((r) => {
          const line = r.value?.line ?? STORY.lostThought;
          dispatch('game/ai-reply', { kind: 'npc', who: npc!.name, text: NARRATION.answers(npc.name, line) });
        })
        .catch((err: any) => dispatch('game/ai-reply', { kind: 'sys', text: t('game/speechless', { name: npc.name, reason: String(err.message ?? err).slice(0, 80) }) }));
    },
  };

  /** advance the duel to the next insult and announce it. */
  function throwNext(dispatch: any, base: any, from: any) {
    const next = (from + 1) % INSULTS.length;
    dispatch('game/duel', { ...base, insult: next });
    say(dispatch, NARRATION.says(CHARACTERS[DUEL.who].name, INSULTS[next].insult), 'npc');
  }

  /** use held item on target: combine, or solve a puzzle, else a funny miss. */
  function resolveUse(dispatch: any, g: any, held: any, targetId: any) {
    const combined = ITEMS[held]?.combine?.[targetId];
    if (combined) {
      dispatch('game/consume', held);
      if (ITEMS[targetId] && g.inv.includes(targetId)) dispatch('game/consume', targetId);
      dispatch('game/give', combined);
      dispatch('game/clear-held');
      say(dispatch, NARRATION.combine(ITEMS[held].name, thing(targetId)!.name, ITEMS[combined].name));
      return;
    }
    const puz = Object.values(PUZZLES).find((p) => p.solve.verb === 'use' && p.solve.item === held && p.solve.target === targetId && !g.flags[`solved_${p.id}`]);
    if (puz) {
      dispatch('game/flag', `solved_${puz.id}`);
      if (puz.reward && ITEMS[puz.reward]) dispatch('game/give', puz.reward);
      dispatch('game/clear-held');
      say(dispatch, puz.done, 'win');
      return;
    }
    say(dispatch, NARRATION.wave(ITEMS[held]?.name ?? held, thing(targetId)?.name ?? targetId));
  }

  /** give held item to an NPC: solve a give-puzzle, else a polite refusal. */
  function resolveGive(dispatch: any, g: any, held: any, npcId: any) {
    const puz = Object.values(PUZZLES).find((p) => p.solve.verb === 'give' && p.solve.item === held && p.solve.target === npcId && !g.flags[`solved_${p.id}`]);
    if (puz) {
      dispatch('game/consume', held);
      dispatch('game/flag', `solved_${puz.id}`);
      if (puz.reward && ITEMS[puz.reward]) dispatch('game/give', puz.reward);
      dispatch('game/clear-held');
      say(dispatch, puz.done, 'win');
      if (puz.reward === 'recipe') dispatch('game/won', { kind: 'win', text: STORY.won });
      return;
    }
    // the running gag: never consume the item (no soft-lock) — it comes back
    // with a form for the admiralty records
    say(dispatch, NARRATION.paperwork(CHARACTERS[npcId].name, ITEMS[held].name));
    dispatch('game/form', { item: ITEMS[held].name, to: CHARACTERS[npcId].name });
    dispatch('game/clear-held');
  }

  const effects = Object.fromEntries(Object.entries(rawEffects).map(([name, effect]) => [name, (props: any, dispatch: any) => {
    if (!disposed) return effect(props, (action: any, payload: any) => { if (!disposed) dispatch(action, payload); });
  }]));
  return { effects, dispose() { if (disposed) return; disposed = true; lifetime.abort(); } };
}

