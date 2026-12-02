import { createFormView } from '@jarenjs/app';
import { NAME_FORM_ACTIONS } from './runtime.ts';
/**
 * The adventure page — mode 'game', dispatched with `$.ui.game` as the
 * current node (derived by boundaries/game.js). The whole point-and-click
 * interface is this stylesheet over the game slice: verbs arm, hotspots
 * resolve, the flow engine moves rooms. No hand-written DOM, no game rule
 * in the view — every gesture is an action.
 */

/**
 * The story's words (the script in gameContent.ts) are English in every language: each is
 * marked so, and isolated, so a right-to-left window keeps its punctuation where English puts it.
 */
const story = (text: string | object) => ['bdi', { lang: 'en' }, text];

const titleScreen =
  ['div', { class: 'game-title' },
    ['div', { class: 'game-title-card' },
      ['h1', {}, '🏴‍☠️ ', story('$.title')],
      ['p', { class: 'game-goal' }, '🥪 ', story('$.goal')],
      ['div', { class: 'game-name' },
        ['div', { class: 'game-name-head' },
          ['span', {}, '$.labels.namePirate'],
          ['div', { class: 'game-locales', title: '$.labels.validationLanguage' }, [{ $apply: '$.locales[*]' }]]],
        // a @jarenjs/forms field; its validation errors localize via the picker
        { $apply: ['$.nameForm', 'game'] }],
      ['button', { class: 'btn primary game-start', type: 'button', on: { click: 'game/start' } }, '$.labels.setSail'],
      ['p', { class: 'game-hint' }, '$.labels.hint'],
      ['p', { class: 'game-hint game-story-language' }, '$.labels.storyEnglish'],
    ],
  ];

const dialogueOverlay =
  ['div', { class: 'game-dialogue' },
    ['div', { class: 'gd-inner' },
      ['button', { class: 'gd-close', type: 'button', title: '$.labels.endConversation', on: { click: 'game/dialogue-close' } }, '✕'],
      ['h3', {}, story('$.dialogue.who')],
      ['div', { class: 'gd-text', lang: 'en', dir: 'auto' }, ['jaren-widget', { name: 'markdown', props: { source: '$.dialogue.text' } }]],
      ['div', { class: 'gd-options' }, [{ $apply: '$.dialogue.options[*]' }]],
      ['div', { class: 'gd-ask' },
        ['input', { type: 'text', value: '$.ask', placeholder: '$.labels.askPlaceholder', on: { input: 'game/ask-draft' } }],
        ['button', { class: 'btn', type: 'button', on: { click: 'game/ask-send' } },
          { $if: ['$.thinking', '…', '$.labels.ask'] }]],
    ],
  ];

const duelOverlay =
  ['div', { class: 'game-dialogue game-duel' },
    ['div', { class: 'gd-inner' },
      ['button', { class: 'gd-close', type: 'button', title: '$.labels.stepBack', on: { click: 'game/duel-flee' } }, '✕'],
      ['h3', {}, '⚔️ ', story('$.duel.who')],
      ['div', { class: 'duel-meters' },
        ['span', { class: 'duel-poise' }, '$.labels.poise', ' ', ['b', {}, '$.duel.poiseText']],
        ['span', { class: 'duel-landed' }, '$.labels.landed', ' ', ['b', {}, '$.duel.landed', ' / ', '$.duel.win']]],
      ['div', { class: 'duel-chart' },
        ['jaren-widget', { name: 'chart', props: { config: '$.duel.chart' } }]],
      ['p', { class: 'gd-text duel-insult' }, story({ $concat: ['“', '$.duel.insult', '”'] })],
      ['div', { class: 'gd-options' }, [{ $apply: '$.duel.known[*]' }]],
      ['div', { class: 'duel-controls' },
        {
          $if: ['$.duel.canLearn',
            ['button', { class: 'btn', type: 'button', on: { click: 'game/duel-learn' } }, '$.labels.learn'],
            ['span', { class: 'game-muted' }, '$.labels.retortKnown']]
        },
        ['button', { class: 'btn', type: 'button', on: { click: 'game/duel-flee' } }, '$.labels.stepBack']],
    ],
  ];

const hotGroup = (title: any, path: any) => { return { $if: [{ $exists: path }, ['div', { class: 'hs-group' }, ['h4', {}, title], ['div', { class: 'hs' }, [{ $apply: path }]]], ''] }; };

const playScreen =
  ['div', { class: 'game-play' },
    ['div', { class: 'game-goalbar' },
      ['strong', {}, '🥪 '], story('$.goal'),
      { $if: ['$.won', ['span', { class: 'game-won' }, ' ', '$.labels.truce'], ''] }],
    ['div', { class: 'game-stage' },
      ['section', { class: 'game-scene' },
        ['h2', {}, '$.room.icon', ' ', story('$.room.name')],
        ['div', { class: 'game-look', lang: 'en', dir: 'auto' }, ['jaren-widget', { name: 'markdown', props: { source: '$.room.look' } }]],
        ['div', { class: 'game-hotspots' },
          ['div', { class: 'hs-group' }, ['h4', {}, '$.labels.exits'], ['div', { class: 'hs' }, [{ $apply: '$.room.exits[*]' }]]],
          hotGroup('$.labels.items', '$.room.items[*]'),
          hotGroup('$.labels.scenery', '$.room.scenery[*]'),
          hotGroup('$.labels.people', '$.room.npcs[*]')],
      ],
      ['aside', { class: 'game-side' },
        ['h4', {}, { $if: ['$.held', ['span', {}, '✋ ', story('$.heldName')], '$.labels.inventory'] }],
        ['div', { class: 'game-inv' },
          { $if: [{ $exists: '$.inv[*]' }, [{ $apply: '$.inv[*]' }], ['p', { class: 'game-muted' }, '$.labels.empty']] }],
        ['h4', { class: 'game-maph' }, '$.labels.map'],
        ['div', { class: 'game-map' },
          ['jaren-widget', { name: 'mermaid', props: { source: '$.mapSource' } }]],
        ['div', { class: 'game-controls' },
          ['button', { class: 'btn', type: 'button', on: { click: 'game/save' } }, '$.labels.save'],
          ['button', { class: 'btn', type: 'button', on: { click: 'game/load' } }, '$.labels.load'],
          { $if: ['$.forms', ['button', { class: 'btn', type: 'button', on: { click: 'game/export-forms' } }, '$.labels.forms'], ''] }],
      ],
    ],
    ['div', { class: 'game-verbs' }, [{ $apply: '$.verbs[*]' }]],
    ['div', { class: 'game-log' }, [{ $apply: '$.log[*]' }]],
    { $if: ['$.dialogue', dialogueOverlay, ''] },
    { $if: ['$.duel', duelOverlay, ''] },
  ];

export const GAME_RULES = [
  {
    match: '$.ui.game', mode: 'game',
    body: ['div', { class: 'page container game' },
      { $if: ['$.started', playScreen, titleScreen] }],
  },
  // verbs
  {
    match: '$.ui.game.verbs[*]', mode: 'game',
    body: ['button', {
      type: 'button',
      class: { $if: ['$.active', 'game-verb on', 'game-verb'] },
      on: { click: { action: 'game/verb', with: '$.id' } },
    }, '$.label'],
  },
  // exits (navigation through the flow engine)
  {
    match: '$.ui.game.room.exits[*]', mode: 'game',
    body: ['button', {
      type: 'button', class: 'hs-btn exit',
      on: { click: { action: 'game/go', with: '$.id' } }
    }, story('$.name')],
  },
  // items / scenery / people — all resolve the armed verb
  {
    match: '$.ui.game.room.items[*]', mode: 'game',
    body: ['button', {
      type: 'button', class: 'hs-btn item',
      on: { click: { action: 'game/hotspot', with: '$.id' } }
    }, story('$.name')],
  },
  {
    match: '$.ui.game.room.scenery[*]', mode: 'game',
    body: ['button', {
      type: 'button', class: 'hs-btn scenery',
      on: { click: { action: 'game/hotspot', with: '$.id' } }
    }, story('$.name')],
  },
  {
    match: '$.ui.game.room.npcs[*]', mode: 'game',
    body: ['button', {
      type: 'button', class: 'hs-btn npc',
      on: { click: { action: 'game/hotspot', with: '$.id' } }
    }, '🗣 ', story('$.name')],
  },
  // inventory (click to arm / combine)
  {
    match: '$.ui.game.inv[*]', mode: 'game',
    body: ['button', {
      type: 'button',
      class: { $if: ['$.held', 'game-item armed', 'game-item'] },
      on: { click: { action: 'game/inv', with: '$.id' } },
    }, story('$.name')],
  },
  // narration feed
  {
    match: '$.ui.game.log[*]', mode: 'game',
    // a line is the story's English or the catalogue's sentence: each takes the direction of its own words
    body: ['p', { class: { $concat: ['game-line ', '$.kind'] }, dir: 'auto' }, '$.text'],
  },
  // dialogue options
  {
    match: '$.ui.game.dialogue.options[*]', mode: 'game',
    body: ['button', {
      type: 'button', class: 'gd-option',
      on: { click: { action: 'game/say-pick', with: '$.index' } }
    }, story('$.text')],
  },
  // learned comebacks in the insult duel
  {
    match: '$.ui.game.duel.known[*]', mode: 'game',
    body: ['button', {
      type: 'button', class: 'gd-option duel-comeback',
      on: { click: { action: 'game/duel-say', with: '$.index' } }
    }, story({ $concat: ['“', '$.text', '”'] })],
  },
  // the validation-language picker on the title card
  {
    match: '$.ui.game.locales[*]', mode: 'game',
    body: ['button', {
      type: 'button', class: { $if: ['$.active', 'game-loc on', 'game-loc'] },
      on: { click: { action: 'game/locale', with: '$.id' } }
    }, '$.label'],
  },
  // the @jarenjs/forms "name your pirate" field, rendered by the standard
  // forms stylesheet through the game/f-* actions (its own namespace)
  ...createFormView({ root: '$.ui.game.nameForm', actions: NAME_FORM_ACTIONS }).map((rule: any) => ({ ...rule, mode: 'game' })),
];
