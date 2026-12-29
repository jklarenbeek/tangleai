# @tangleai/os

A browser operating system for applications built on
[JarenJS](https://github.com/jklarenbeek/jarenjs) and Tangle. A module is a JSON
manifest plus the `@jarenjs/contract` operations it serves and needs. The
desktop gives it a window, one theme and language, a place in the dock, mail to
the person and to other modules, and a seat at one assistant that sees every
granted contract as tools.

Modules come in three host kinds:

| Kind | Runs | Reaches the desktop through |
|---|---|---|
| `shipped` | A component the host registered, in the desktop's page | A context object (`call`, `sendMail`, `setTitle`, `provide`) |
| `document` | A jaren-app document in a `sandbox="allow-scripts"` frame (opaque origin) | One granted effect, `os`, over a port |
| `origin` | An application's own page on its own origin | `connectToOs` from `@tangleai/os/module`, over ports |

Whatever a person or the assistant designs is a document: a manifest, a
jaren-app document, a stylesheet, a contract. Behaviour that needs script ships
as components. A document module cannot read the desktop's storage, keys or
DOM; an application on its own origin keeps its server, its keys and its
sign-in, and the desktop sees only its contracts.

## Entries

- `@tangleai/os`: headless and Node-safe. `validateManifest`,
  `MODULE_MANIFEST_SCHEMA`, `createKernel`, the window document
  (`openWindow`, `focusWindow`, `moveWindow`, …), `DEFAULT_THEMES`,
  `checkTheme`, the message catalogue.
- `@tangleai/os/shell`: `mountDesktop(node, { kernel, shipped, documentHost,
  theme, themeFor, onSchemeSwitch, locale, dir, messages })`. `themeFor(scheme)`
  gives the dock's light/dark switch the person's own variant of a theme, and
  `onSchemeSwitch` reports the switch so a host can keep the choice. A right
  click (or the menu key) on the desktop, a title bar or a dock item opens the
  shell's menu; inside a window's content the browser's own menu stays.
- `@tangleai/os/module`: `connectToOs({ origins, serve, context, onTheme,
  onLocale })` for an application page framed by a desktop.
- `@tangleai/os/module-host`: the document module host. A host bundles it once
  as a **classic** script (an opaque-origin frame cannot load a module script
  from a server without CORS headers) and serves it from a page whose root
  carries `data-tangle-os-module="auto"`.
- `@tangleai/os/messages/<lang>`: the chrome's sentences (the shell,
  Settings, Files, the install sheet, Applications and access) in every
  language `@jarenjs/locales` ships: `ar`, `bn`, `de`, `es`, `et`, `fr`, `hi`,
  `hu`, `ja`, `ko`, `nl`, `pt`, `ru`, `ta`, `tr`, `ur` and `zh-tw`, in the
  formal register of the assistant's packs (Estonian, Hungarian, Hindi,
  Bengali, Tamil and Urdu not yet reviewed by a native speaker). Pass one as
  `messages` to `mountDesktop`, `settingsModule` and `filesModule` (with
  `locale` too, so Settings and Files carry their names in it); Arabic or Urdu
  with `dir: 'rtl'` mirrors the desktop.

  ```ts
  import { de } from '@tangleai/os/messages/de';
  const settings = settingsModule({ kernel, shipped, locale: 'de', messages: de });
  mountDesktop(node, { kernel, shipped, locale: 'de', messages: de });
  ```
- `@tangleai/os/testing`: `checkSuite` and `createTestDesktop` for an
  application's own CI (see below).
- `@tangleai/os/schemas/module`, `@tangleai/os/styles/os.css`,
  `@tangleai/os/styles/module.css`.

## Hosting the desktop in your own page

An application can be the desktop: its page mounts the shell over its own
screens, each a `shipped` module.

```ts
import { createKernel } from '@tangleai/os';
import { mountDesktop } from '@tangleai/os/shell';
const desktop = mountDesktop(node, {
  kernel, shipped,
  compact: { below: 760 },                          // a phone: one maximized window at a time
  windows: { openMaximized: { from: 760, modules: (m) => m.startsWith('screen.') }, whole: true },
  tray: { mail: false, brand: { label: 'Example shop', src: '/logo.svg' } },
});
desktop.subscribe((event) => save(event));           // opened, focused, minimized, restored, maximized, moved, resized, retitled, closed, ready, failed
```

- **Compact.** Below `compact.below` pixels every window opens maximized,
  only the focused one is shown and windows offer no maximize; above it the
  windows the desktop maximized get their places back. At any width the dock
  stays on the desktop: its tiles shrink to fit, then it scrolls sideways,
  every tile reachable by pointer and keyboard.
- **Window rules.** `windows.openMaximized` opens a window of the modules it
  names (a list or a test) maximized on a desktop at least `from` pixels wide
  that is not compact; other windows, such as Settings, open at their own size,
  and a window opened at a remembered place keeps it. `windows.whole` keeps every
  restored window wholly on the desktop after each change: one larger than the
  desktop is maximized (it restores to its own size), any other is moved back
  until all of it shows. Without it a window may hang off by all but a grip.
- **Tray.** The mail tile and the light/dark switch are on by default
  (`tray.mail`, `tray.theme`); mail still reaches `kernel.mail()` without its
  tile. `tray.brand` puts a mark at the dock's start, an image (`src`) or a
  node the host renders, with an accessible name; it is not a module and
  takes no keyboard stop.
- **Interaction updates.** Moving or resizing a window updates only changed frame properties. Other windows retain their chrome and mounted content. Switching focus keeps the dock nodes when its contents have not changed; window events still arrive synchronously after each change. The [desktop benchmark](../../benchmark/README.md#desktop-interactions) measures these paths with 1, 5 and 15 windows.
- **Events.** `desktop.subscribe(listener)` reports every window change with
  the window's state after it, so a host that subscribes before the first
  `open` can rebuild `state()` from the events alone (to reopen windows after
  a reload, or to know which window is focused). `restored` is a window
  leaving minimized or maximized.
- **Lifecycle.** `ready` reports a module running in its window (a framed
  one once it has connected, and again after its page reloads, on fresh
  ports); `failed` one that could not start or did not answer within
  `connectTimeoutMs` (15 s by default). A window whose module did not answer
  says so and offers to try again, and the shell holds no port or listener
  for it meanwhile.
- **Transport.** The port transport a framed module talks over is a dynamic
  import, loaded when the first framed window opens: a host whose bundler
  splits chunks ships a desktop of in-page modules without it. A failed
  fetch fails that window, and its Retry fetches again.
- **Visibility.** A shipped module's context carries `visible` and
  `onVisibility(listener)`: a window is visible when it is not minimized, not
  under a maximized window and, on a compact desktop, focused; a module pauses
  its polling while hidden. A window under a maximized one is not painted.
- **Focus.** `focused` and `onFocus(listener)` say whether the window is the
  desktop's focused one, the one the person works in: a chat marks what it
  shows read while it is focused and the document is visible. A framed page
  reads `connection.focused` and `onFocus` in `connectToOs`; a page built
  before 0.82 is not told, and is not an error.
- **A page inside a shipped window.** A shipped module may put an `<iframe>`
  of its own (an existing web app, no `connectToOs`) into its window. A
  same-origin frame needs nothing: the desktop hears it once it loads, so a
  press or focus in it brings the window to the front and Ctrl/⌘+K goes to the
  dock, as in the window's own content. A cross-origin frame posts what a
  framed module's page does: `{ type: 'tangle-os.focus' }` on `pointerdown`
  and `{ type: 'tangle-os.key', key: 'ctrl+k' }` for the dock key. A drag or resize of the window
  covers every frame with a shield, so the mount sets nothing on the frame,
  and the window's node is never moved while it is open (minimized, covered
  or on a compact desktop it is hidden, not unmounted), so the frame does
  not reload until the window closes.
- **Opening at an address.** `desktop.open(module, screen)` opens a window
  that reads `screen` in its context and hears later ones at
  `onScreen(listener)` (a framed page at `module.screen`). A singleton already
  open comes to the front and hears the new screen, as from a launch entry,
  where before 0.84.2 it only came to the front. The desktop keeps no window
  across a reload; a host that reopens windows passes each one's screen again.
- **Restoring a layout.** `desktop.open(module, screen, place)` opens a new
  window where the host remembered it, in one step and so without a jump on
  reload: `place` is `{ x, y, width, height, maximized, minimized, focus }`,
  each optional; a maximized window restores to the remembered size, and
  `focus: false` leaves the window in front where it is. A running singleton
  ignores `place`. `desktop.setMaximized(id, maximized, { focus })` maximizes
  or restores whatever the window is now (twice is one change), where
  `desktop.maximize(id)` toggles; `focus: false` leaves the stacking, and a
  minimized window, as they are. `desktop.onRelayout(listener)` hears the
  desktop's state after it fitted the windows to a new area (the page resized,
  the dock left or came back), after its own fit, so a host that keeps windows
  in a narrower strip clamps them there.
- **Scoping styles.** A window's root carries `data-module="<id>"`, and so
  does the Settings pane while it shows a module's section, so a host scopes an
  application's stylesheet with `.tos-window[data-module="shop"] …` and
  `.tos-settings-pane[data-module="shop"] …`. A host's own section is mounted
  into the node the host's `mount` is handed.
- **The host's own notices.** `hostNotices(node)` from `@tangleai/os/notices`
  (opt-in: a desktop that does not import it carries none of it) shows a
  host's word over the whole desktop, such as an application that did not
  start or a session that ends soon:
  `notices.show({ tone: 'alert', title, body, actions: [{ label, run }], onClose })`.
  A quiet notice (`status`, the default) is read when the screen reader is
  free; an alert is read at once. Each has up to two actions and a Dismiss
  (`dismissible: false` leaves only its actions), Escape dismisses the one
  focused, and a quiet one may go after `timeoutMs`, never while the pointer
  or focus is on it. They stack newest first with the desktop's own notices
  in one column above the dock's strip, clear of every title bar and the dock,
  and take no focus. `show` returns `update({ title, body })` and `close()`;
  `onClose` hears `dismissed`, `action`, `timeout` or `host`.
- **Field edges.** Text fields, selects and text areas draw their edge in
  `--control-border`, set in every shipped theme at 3:1 or more against the
  surfaces a field sits on (WCAG 1.4.11). A host theme without it keeps
  `--border`; a host overrides that one variable to set its own.
- **Plain windows.** A host that wants opaque windows that open without
  motion sets three tokens: `--os-glass: none` (no blur behind windows,
  menus and toasts), an opaque `--os-window-bg`, and `--os-window-open: none`
  (no opening scale; a person who asked for reduced motion gets none
  anyway). A window under a maximized one is not painted at all.
- **Glyphs.** A manifest's `icon.glyph` names a mask the shell draws in the
  module's hue, in the dock, the title bar and the menus. The shell ships
  `app`, `mail`, `sun`, `moon`, `info`, `check`, `records`, `spark` and `gear`;
  a host adds its own with one rule, which is supported API:

  ```css
  .tos-glyph[data-glyph="tag"] { --glyph: url("data:image/svg+xml,…"); }
  ```

  The SVG is a mask: its shape counts, not its colours.

A window is a labelled `region` of the desktop, not a dialog; it keeps its
manifest's `minWidth` and `minHeight` when the person resizes it, and opens
wholly on the desktop, sized to it. Motion stops under
`prefers-reduced-motion`.

### When an application fails

One application failing leaves the rest of the desktop working; each way is
pinned by a browser test that finds the dock, the other windows and Settings
still working after it:

- **A manifest that does not validate.** `kernel.install` answers
  `{ ok: false, issues }` (each with a code and a JSON pointer) and installs
  nothing; it never throws.
- **A mount that throws.** The window says "… could not start", reports the
  error through `onError` and a `failed` event, and closes like any other.
- **A framed page that never says hello.** After `connectTimeoutMs` the window
  says so and offers to try again.
- **A provider whose port is refused.** The refusal is reported; the window
  and its other ports go on, and calls to that contract are refused.
- **A view that fails after it started.** A window drawn with Jaren's
  `createApp` keeps its last frame when a later render throws, and reports the
  error to `onError` (Jaren's APP-FORMAT §8.1, "A render that fails after
  boot"). Pass the window's
  `context.fail` as that `onError`. The window then says, under its title bar,
  that it could not update its view and that what it shows may be out of date.
  A document module does this by itself, from its frame (`window.failed`).

What runs before or around `mountDesktop` is the host's own code, and the
desktop cannot catch it. A host that loads an application bundle with
`import()` wraps that import, so a bundle that fails to load leaves the desktop
standing:

```ts
const shipped: Record<string, ShippedMount> = {};
try { Object.assign(shipped, (await import('./orders.js')).mounts); }
catch (error) { report(error); }   // the desktop starts without those screens
mountDesktop(node, { kernel, shipped });
```

A module whose mount is missing from `shipped` opens to a window that says it
could not start, like a mount that throws.

### Telling the person: badges and notices

A module tells the person something new even while its window is closed or
the dock is hidden. A module's code runs only while its window is open, so the
kernel keeps both, and the host sets them for a closed module (a message
arrived on its server, say):

```ts
kernel.setBadge('chat', 3);                       // a count on its dock tile; 'dot' for "something new"; null or 0 takes it away
kernel.notify('chat', { title: 'Ann wrote', body: 'Is the order ready?' });   // one standing notice; the next replaces it; null takes it away
```

An open window does the same through its context (`context.setBadge`,
`context.notify`) or, framed, its connection (`connection.setBadge`,
`connection.notify`). A badge is a whole number from 1, `'dot'` or `null`; a
notice is plain text, a title of up to 120 characters and a body of up to 500
(`OS0125` otherwise). A notice may name a `screen` (up to 200 characters, the
module's own address, as `desktop.open(module, screen)` takes it): its Open
button opens the module there, or, when a window of it runs, brings that
window to the front and shows it the screen. A host does this for a closed
module: `kernel.notify('print', { title: 'A print request is waiting', screen:
'incoming' })`.

- **The tile.** The count, or a dot while a notice stands, sits on the
  module's tile and its folder, and is in the tile's name for a screen reader
  ("Open Chat, 3 new"). Tile counts, unread mail and hidden icons use the
  desktop locale's digits. A tile caps its visible count at 99+ but announces
  the full number. The mail and hidden icon counts stay uncapped.
- **The toast.** A notice shows on arrival in the desktop's lower corner, above
  the dock's strip (so it covers no window's title bar and not the dock), in a
  polite live region, over the windows whether the dock is there or not, and
  across the screen's width on a phone. It goes after a few seconds (not while
  the pointer or focus is on it); the notice itself stands.
- **Until seen.** The mail panel lists the standing notices first, each with
  Open and Dismiss. Opening the module, from the toast, the panel or its own
  tile, counts its notice as seen. The badge is the module's own to clear.
- **The desktop's attention stays its own.** A notice never makes the mail
  tile ask for attention, and one module has one notice standing, replaced,
  never a stack. A module toasts at most once in ten seconds: a newer notice
  inside that time replaces the standing one quietly, on its tile and in the
  mail panel.

## Proposals: one inbox for what the person decides

An application, or the assistant working through it, often prepares
something a person must approve: a purchase draft, a print batch, a leave
request. The desktop's mail is the one inbox for all of them, so the person
does not visit each application's own review screen.

```jsonc
// the manifest declares the kinds it files
"proposals": [{ "kind": "purchase.draft", "title": { "en": "Purchase draft" } }]
```

```ts
const desktop = await connectToOs({
  origins: ['https://desk.example'],
  onDecision: async ({ id, decision, revision }) => {
    if (await stale(id, revision)) return { refused: 'the stock moved since this draft' };
    if (decision === 'accept') await placeOrder(id);
  },
});
await desktop.propose({ id: 'po-7', kind: 'purchase.draft', title: 'Reorder 12 oak tables',
  summary: 'Stock is 2, the reorder point 5.', evidence: [{ label: 'Stock report', href: 'https://shop.example/stock' }], revision: 'r3' });
```

- **The application keeps its proposals.** The inbox lives as long as the
  page; filing the same `id` again replaces it, and `withdraw(id)` takes one
  back, so an application refiles what is still open when it connects. A
  shipped module has the same `propose`, `withdraw` and `onDecision` in its
  context; `kernel.propose`, `kernel.decide` and the `mail` events serve a
  host that renders its own inbox.
- **Only the person decides.** The decision reaches the application over its
  own control channel, never as a contract operation, so neither the
  assistant nor another module can accept a proposal, whatever their grants.
- **One decision at a time, and honest about failure.** A double click makes
  one call. An application that is not running (`OS0110`), or that refuses
  (`OS0112`, for instance because the `revision` it expected moved), leaves
  the proposal pending with the reason shown.
- **Shown as text.** Titles and summaries are bounded text, evidence links go
  to http(s) pages only, and the application's name comes from its manifest.
  A proposal of a kind the manifest does not declare is refused (`OS0107`), as
  is one that does not match the schema (`OS0108`).
- **A preview the host draws.** The desktop draws a proposal as text; the host
  that knows its domain may draw what it would change (a flow as a diagram, a
  table as rows) under the summary, between the header and the evidence. The
  render is trusted host code, given an empty container and a frozen copy of
  the proposal, and the mail panel draws it in a disclosure labelled
  "Preview", open until the person folds it, reached by the keyboard like any
  other control. It answers something truthy when it drew (a function is kept
  as its disposer, called when the panel is drawn again), nothing when it has
  no preview, or a promise of either for one that reads first (the disclosure
  shows only once it drew). A render that throws, rejects or draws nothing
  leaves the item exactly as it is without one. A module's standing notice
  takes one the same way, in the mail panel and never in a toast. The
  desktop's own items are the shell's to draw: a preview for `desktop` is
  refused.

```ts
const release = kernel.previewProposal('purchasing', 'purchase.draft', (node, { proposal, locale }) => {
  node.append(draftTable(proposal!.payload, locale));  // the host's own drawing
  return true;
});
kernel.previewNotice('review', (node, { notice }) => drawProposal(node, notice!.screen));  // may return a promise
kernel.previewOf('purchasing', 'purchase.draft');  // the render, or undefined; without a kind, the notice's
```

**Who proposes, and proposals that ask.** A proposal says who it comes from
(`origin`: `human`, `rule`, `import` or `ai`), which the inbox shows. One that
asks the person something carries `answer: { schema, label? }`: the inbox draws
a form from the JSON Schema (a field per property of a flat object: text, a
number, a choice, a yes or no; one text for any other schema), the kernel
checks the answer against the schema before it leaves (`OS0124`, the proposal
stays pending), and the module that filed it receives `{ decision: 'answer',
response }` at `onDecision`. Only a proposal that asks takes an answer
(`OS0123`); a schema larger than 20,000 characters, or one asking for a
password or a write-only member, is refused when filed. As with accepting, no
operation reaches it: the assistant cannot answer. An older desktop refuses a
proposal with `origin` or `answer`, and an older page refuses an `answer`
decision; the protocol stays 1. A run of `@tangleai/mas` that pauses for a
person files such a proposal from the application's server with
`@tangleai/mas/inbox`.

## Capabilities: a domain declared once

A capability is what an application's domain offers the assistant and the
inbox, as one JSON document instead of hand-kept lists:

```json
{ "$capability": "0.1", "id": "purchasing", "title": { "en": "Purchasing", "nl": "Inkoop" },
  "contracts": [ { "$contract": "0.1", "id": "purchasing", "operations": { … } } ],
  "context": [ { "id": "open", "contract": "purchasing", "op": "orders.open" } ],
  "proposals": [ { "kind": "purchase.order", "title": { "en": "Purchase order" },
                   "review": { "origins": ["human", "ai"], "roles": ["buyer"] } } ],
  "prompts": { "en": { "system": "You help the buyer order stock.", "kinds": { "purchase.order": "One order per supplier." } },
               "nl": { "system": "Je helpt de inkoper voorraad te bestellen." } } }
```

- **The inbox.** The host installs capabilities (`kernel.installCapability(doc,
  'suite')`; never in the user layer, `OS0130`), and a module's manifest names
  the ones it files for (`"capabilities": ["purchasing"]`): every module of the
  domain then files its kinds, with no list of its own. A kind's review policy
  says which origins may file it, which the kernel enforces (`OS0133`), and
  which roles may decide it, which the inbox shows ("For: buyer") and hands to
  the module with the decision as `roles`: the application knows who the
  person is and checks before it applies.
- **The assistant.** `composeCapabilities(capabilities, { locale, tools,
  compile, client, call })` gives an assistant its system text (each
  capability's title, prompt and kinds in the person's language, English when
  the pack has none; deterministic text), a toolbox of the capabilities'
  contract operations through the host's tool builder and clients, and
  `context()`, which runs the declared reads (read operations of the
  capability's own contracts, `OS0131` otherwise) through the host's `call`.
  The capability module imports nothing of an agent runtime: a browser reads
  it with no model client, and a server composes from it.
- **Agreement.** `checkCapabilities(capabilities, manifests)` reports a named
  capability that is not installed and a kind declared twice (`OS0132`).

A run that pauses for a person is a proposal like any other: its application
files it with `origin: 'ai'` under a kind its capability declares, from its
server at boot or from its window.

## Settings: one place for every application

`@tangleai/os/settings` is the desktop's Settings. It is the one place a
person finds the settings of the desktop and of every application on it, so
an application declares its settings rather than building a screen of its own.

```ts
import { settingsModule } from '@tangleai/os/settings';
const settings = settingsModule({ kernel, shipped, sections: [{ id: 'general', title: { en: 'General' }, mount: (node) => drawGeneral(node) }] });
kernel.install(settings.manifest, 'shipped');
shipped.settings = settings.mount;                    // the host's own sections first, then each application's
```

An application's manifest says where its settings live:

| `settings.kind` | For | The person sees | Who keeps the values |
|---|---|---|---|
| `mount` | a `shipped` module | the host's settings screen (`shipped[mount]`) in the Settings pane | the application |
| `page` | an `origin` module | the application's settings page, framed from its own origin (refused otherwise, `OS0004`), joined for theme and language but given no contract ports | the application |
| `form` | a `document` module | a form from the module's JSON Schema, saved as the person types, checked against the schema | the desktop, through `createKernel({ settings })`; never a secret (`OS0004`) |

```json
"settings": { "kind": "page", "url": "https://records.example/settings", "keywords": ["printer", "labels"] }
```

An application's values stay where it keeps them today (its server, its
tenant, its database): the desktop is where the person finds them, not a
second store. Only a document module, with no server of its own, has the
desktop keep its values (`kernel.settings`, `kernel.setSettings`, and
`onSettings` on the module side when they change).

The person reaches an application's section three ways: in Settings itself
(with a search over titles and `keywords`), from the window and dock menus,
and from the application, which opens its own section over its own port with
no grant (`connection.openSettings()` from a framed page, `context.openSettings()`
in a shipped one). `desktop.openSettings(moduleId?)` opens it from the host.

Settings also has a section of the desktop's own, **Applications and
access** (`access`): every application with where it comes from, what it may
use and its recent calls from the ledger. For an application the person
added, each scope it asked for and the assistant's access are switches they
change at any time, and they can remove it; what the host installed is shown
as the host granted it.

A host with many sections gathers them in groups that open one at a time:

```ts
settingsModule({ kernel, shipped, sections, groupsFrom: 13, groups: [
  { id: 'mine', title: { en: 'For me', nl: 'Voor mij' }, sections: ['language', 'dock'] },
  { id: 'work', title: { en: 'Work', nl: 'Werk' }, sections: ['module:records', 'access'] },
] });
```

A section is named by its id, an application's as `module:<id>`, and stands
in the first group that names it. The group of the section shown opens by
itself, and a search goes through every group. A group without a section the
person has is not shown, and a section no group names stays below them. With
fewer sections than `groupsFrom` the list stays plain. Without `groups`
nothing changes.

### Appearance

Pass this section to `settingsModule` alongside the host's other sections.
Its controls use `@tangleai/os/styles/os.css`. The host reads and saves the
person's preferences, applies the theme, and reports changes from the dock.

```ts
import { composeTheme } from '@tangleai/os';
import { appearanceMount, cleanAppearance } from '@tangleai/os/appearance';

let choice = cleanAppearance(savedAppearance);
const appearance = {
  id: 'appearance', title: { en: 'Appearance', nl: 'Weergave' },
  mount: appearanceMount({
    locale, read: () => choice, subscribe: watchAppearance,
    write(patch) {
      choice = cleanAppearance({ ...choice, ...patch });
      const scheme = choice.scheme === 'system' ? systemScheme() : choice.scheme;
      desktop.setTheme(composeTheme(choice.kit, scheme, choice.custom));
      saveAppearance(choice);
    },
  }),
};
```

Update the in-memory choice synchronously. A `custom` patch replaces the
whole set of customisations so reset can clear them. For the dock switch,
use the same kit and customisations in `themeFor`, save the scheme in
`onSchemeSwitch`, then notify the listener registered with `subscribe`.
That callback returns a function to unsubscribe. English and Dutch are
included. Hosts can supply `translate`, a `languagePicker` or `resetDock`.

### Calendar and calculator

The calendar can be a desktop module or a view inside another application.
The host can mount an employee's published shifts as a read-only calendar,
or give the person a separate, editable calendar. Supply a source per
account and workspace. Revoke the old source and dispose the view when
access ends. A memory source starts empty unless given a document.

```ts
import { emptyCalendar, isoDate, weekRange } from '@tangleai/os/calendar';
import { mountCalendar, memoryCalendar } from '@tangleai/os/calendar-app';
import { mountCalculator } from '@tangleai/os/calculator';
import '@tangleai/os/styles/os.css';
import '@jarenjs/calc/styles/calc.css';

const source = memoryCalendar(emptyCalendar());
const week = weekRange(isoDate(new Date()));
const closeAgenda = mountCalendar(agenda, { source, readOnly: true, locale: 'nl' });
const closeUnits = mountCalculator(units, 'converter', { offline: true, locale: 'nl' });
```

Use the week bounds to load authorised events and replace the document
with `source.write?.(next)`. The read-only view omits editing, import, export,
free-time search and contract operations. Call both close functions when
the host closes. Use `'calculator'` for the standard calculator with its
mode selector. Offline mode uses bundled conversion rates. A desktop that
owns the windows can use `calendarModule` and `calcMount` instead.

Inside a window with its own header, call `calendarMount(options)(node, context)`
with `locale`, `setHeader`, `onHeader` and `fail` on the context. Keep the
returned function to dispose the view. The optional `provide` and `onOpen`
hooks let a writable calendar serve its contract and open files. The grid
uses the chosen locale for day numbers and counts in string templates,
while callable messages receive numbers for plural rules. The horizontal
arrow keys follow the grid's direction even when it differs from the
language. Tab enters the grid on the selected day while it is visible.
If you browse beyond that day, Tab reaches the first day of the displayed
month. Browsing preserves the agenda and any unsaved event. Dates in the
calendar document remain in ISO format.

## Adding applications: the install sheet

A link to a suite document installs nothing by itself. The host hands the
document to the shell, and the person sees an install sheet:

```ts
const response = await fetch(suiteUrl, { credentials: 'omit' });
const result = await desktop.join(await response.json(), { source: suiteUrl });
// { installed: ['catalogue'], declined: [], unchanged: [], refused: [] }
```

Each application in the sheet shows where its pages come from, the contracts
it offers, what it asks to use (each scope a choice, ticked) and whether the
assistant may use it (not ticked). Add installs what the person kept ticked
through `kernel.join`; Cancel and Escape install nothing. An application on
this device or the local network, offered on a desktop that is not, says
that the browser may ask the person whether the page may reach it, and a
window of one that did not answer says how to allow it and try again. The
next time the same suite is offered, an application joined before is updated
without asking, unless it now comes from another origin or asks for a scope
or contract the person was not shown; then the sheet asks again, with what
they allowed before still as they left it.

## Header bars: an application's items in its title bar

An application puts its toolbar in its window's title bar instead of in a row
of its own: buttons, toggles, menus, tabs that switch its view, and a search
field. It describes them as a JSON document; the desktop draws them. No
application paints its own bar, so every bar follows the theme and the writing
direction, works by keyboard and screen reader, fits a narrow window the same
way, and cannot show a false close button or a false desktop dialog. Every
item is plain data, so the assistant reads and uses the bar exactly as the
person does, under its grants and into the ledger.

```ts
const os = await connectToOs({ origins: ['https://desk.example'], onHeader: ({ item, value, by }) => {
  if (item === 'view') showView(value);              // by: 'person', 'assistant' or a module id
  if (item === 'more' && value === 'export') exportAll();
} });
await os.setHeader({
  start: [{ kind: 'button', id: 'back', label: 'Back', glyph: 'back' }],
  center: { kind: 'tabs', id: 'view', label: 'View', selected: 'inbox', items: [{ id: 'inbox', label: 'Inbox' }, { id: 'sent', label: 'Sent' }] },
  end: [
    { kind: 'search', id: 'find', label: 'Search mail' },
    { kind: 'button', id: 'compose', label: 'Compose', primary: true },
    { kind: 'menu', id: 'more', label: 'Mail menu', glyph: 'menu', entries: [{ id: 'export', label: 'Export…', shortcut: 'Ctrl+E' }, { separator: true }, { id: 'wipe', label: 'Delete all', assistant: false }] },
  ],
  subtitle: '3 unread',
});
```

A shipped module calls `context.setHeader(header)` and `context.onHeader(handler)`.

| Item | Uses it | `value` the application hears | The desktop keeps |
|---|---|---|---|
| `button` | a press | none | nothing |
| `toggle` | a press | `true` or `false` | `pressed` |
| `menu` | choosing an entry | the entry's id | nothing (an entry's `checked` is the application's) |
| `tabs` | choosing a tab (pointer, or arrow keys mirrored right to left) | the tab's id | `selected` |
| `search` | typing (a moment after it stops), Enter, Escape to clear | the text | `value` |

- **Layout.** `start` and `end` hold up to four items each; `center` holds tabs
  or a search, which take the title's place (the title stays the window's
  accessible name); `subtitle` sits under the title. A narrow window keeps what
  fits and moves the rest into one "More" menu: `primary` buttons stay longest,
  then the others in the order listed. Search fields and tabs shrink instead.
- **Bounded.** The header matches `HEADER_SCHEMA`; ids are unique across items,
  tabs and menu entries; glyphs come from the desktop's own set
  (`HEADER_GLYPHS`); every text is drawn as text. A header that does not match
  is refused with `OS0113`, with its code and reason on the module side.
- **State.** The application's document is the truth. The desktop shows a tab,
  a toggle or a search text as soon as it is used, and the application's next
  `setHeader` wins, except over the text the person is typing. A frame that
  reloads loses its bar until it sets it again.
- **Shortcuts** are hints shown in menus and tooltips. Keys pressed inside a
  framed application stay in that application, so it binds its own.
- **The assistant.** `tangle_os_header` is the kernel's own contract:
  `header.list` (every window's bar, with its state) and `header.activate`
  (`{ window, item, value? }`). A host grants it like any contract
  (`assistantGrants: ['tangle_os_header.*']`, or `'all'`), and then
  `kernel.tools()` and `kernel.operations()` include it. The person's own
  presses go through the same operation as the caller `shell`, so the ledger
  holds every use. An item or a menu entry with `assistant: false` is never
  listed to the assistant and cannot be used by it. What another caller used
  lights up in the bar, so the person sees what was done in their window.
- **Refusals.** `OS0114` no such item, `OS0115` disabled or kept from this
  caller, `OS0116` a value that does not fit the item, `OS0117` the application
  is not connected, `OS0118` the application refused (its reason). Items are
  disabled while the application is not connected.
- **Text.** The desktop adds one sentence of its own, `window/more`; a host's
  language pack translates it with the rest of its catalogue.

## Right-click menus: drawn by the desktop, chosen by the application

An application handles its own right-click, because only it knows what was
clicked, and lets the desktop draw the menu: above the window and outside
any frame, in the desktop's look, keyboard and direction. Items are text and
glyphs from the desktop's set, never markup, so a sandboxed page gets a
native menu without more access. Two ways, the same for a shipped module
(`context`) and a framed page (`connectToOs`'s connection):

```ts
// a default menu for the window: any right-click the page does not handle itself
context.setContextMenu([{ id: 'refresh', label: 'Refresh', hint: 'F5' }, 'separator',
  { id: 'sort', label: 'Sort by', items: [{ id: 'name', label: 'Name' }, { id: 'date', label: 'Date', checked: true }] }]);
context.onContextMenu((id) => { /* the chosen item */ });

// a menu for one target: the page handles the right-click and asks
row.addEventListener('contextmenu', async (event) => {
  event.preventDefault();
  const id = await context.menu([{ id: 'open', label: 'Open' }, { id: 'delete', label: 'Delete', glyph: 'check' }],
    { x: event.clientX, y: event.clientY });                 // the chosen id, or null when dismissed
});
```

A framed page gives a point in its own coordinates; the desktop places the
menu over the frame. A menu holds up to 40 entries and one level of submenus
(a submenu replaces its parent, with a way back); every id is used once. A
document that does not match `MENU_SCHEMA` is refused (`OS0170`): a thrown
error from a shipped module, a rejected promise from a framed page.

## The dock: the person's own arrangement

The dock is a JSON document the person owns: the order of its icons and
folders, and the icons they hid. Without one, the dock is every module in
install order, as before. It is kept with the rest of the desktop's state
(below); a recovery boot ignores it.

**Icons and launch entries.** A module is one icon. A module whose screens
live inside one page lists `entries`, and each entry is its own icon that
opens the module at that screen, or shows that screen in its open window:

```json
"entries": [
  { "id": "staff", "title": { "en": "Staff" }, "screen": "/staff", "folder": "people" },
  { "id": "rota", "title": { "en": "Rota" }, "screen": "/rota", "folder": "planning" }
],
"dock": { "folders": [{ "id": "people", "title": { "en": "People" } }, { "id": "planning", "title": { "en": "Planning" } }] }
```

A framed page reads the screen it opened with as `connection.screen` and
hears later ones at `onScreen(screen)`; a shipped module has `context.screen`
and `context.onScreen(listener)`. A suite of many modules shares folder ids:
each manifest says where its own icon goes (`dock.folder`) and may title the
folders; `dock.hidden: true` starts its icons among the hidden ones (a
utility a person rarely needs in view). A manifest places only its own icons, and only the first time they
appear: once the person moves one, their dock wins. Saving an empty layout
(`kernel.setDock(emptyDock())`) gives the person the default dock again; the
Pages desktop offers it in Settings → Appearance. A launch entry or folder
named twice in one manifest is refused (`OS0005`). An older desktop refuses
a manifest with `entries` or `dock`, because the manifest is closed.

**Editing.** "Edit the dock" in the dock's and the desktop's menus. The icons
show they can move (a gentle wiggle, an outline with reduced motion), and the
person:

- drags an icon to a new place, or onto another icon to make a folder, or
  onto a folder to put it in; out of an open folder onto the dock takes it out;
- hides an icon with its "−" badge and shows it again from "Hidden icons";
- opens a folder to rename it;
- does every one of those without a pointer: the tile's menu (Hide, Put in
  a folder, Make a folder with its neighbour, Take out, Move back or forward,
  Rename) and the keyboard (Alt with the arrow keys moves, Delete hides,
  Escape is done).

A tap in edit mode opens nothing. Every icon appears exactly once (shown, in a
folder, or hidden); a folder left with one icon becomes that icon. A hidden
module that is running keeps a tile while it runs, so its window stays
reachable, and the desktop menu still lists every module.

**The assistant.** `tangle_os_dock` is the kernel's own contract:
`dock.read` (the arrangement, every icon's title, the revision) and
`dock.suggest` (`{ layout }`). A suggestion never changes the dock: it waits in
the inbox as the desktop's proposal, showing what would change in the
desktop's own words, and the person accepts or rejects it. It is refused
then if the dock changed meanwhile; a caller has one suggestion pending at a
time. The ids `shell`, `person` and `desktop` belong to the desktop: no module
takes them (`OS0012`).

**Dock behaviour.** Settings → Dock offers three modes. Each uses the full
desktop, so dragging, resizing and recalling the dock leave window coordinates
and the maximized area unchanged. A desktop with no visible windows shows
the launcher. A maximized window hides it in all three modes. Scrolling
a long list into view moves the contents of the window while its title
bar and the dock handle stay within reach.

| Choice | Stored value | With restored windows |
| --- | --- | --- |
| On demand | `always` | Recall the dock when needed. |
| On overlap (default) | `overlap` | Move the dock away while any visible window intersects its resting bounds, including a window behind the focused one. Return as soon as those bounds are clear. |
| Floating | `maximized` | Keep the dock above the windows. The down arrow folds it temporarily. Recalling the dock or switching windows unfolds it. |

A screen that should start maximized (for example a cash register) can
request it in its manifest.

```json
"window": { "singleton": true, "fullscreen": true }
```

The window opens maximized (`desktop.maximize` toggles, so a host does not call it
after opening one). The person calls a hidden dock back with a tap or a swipe
up from the bottom handle, by resting the pointer on it, or with the
window's icon at the start of its title bar, which is a button while the dock is
away (Enter puts the focus on the first tile). Called back, the dock lies over
the window; it goes again when something opens or comes to the front, after a
tap back into the window, on Escape, or after four seconds unused.

A host turns the dock off while a tap on a tile would go unanswered (its start-up
is not done) with `kernel.setDockEnabled(false)`, and on again with `true`: the
dock is then inert and `aria-disabled`, a hidden dock is not called back, and
nothing the dock's hiding draws turns it on. It is the host's session state, not
the person's, and is not kept.

The choice is the person's `dock-hiding` document in the desktop state. It lasts
as long as the host's store keeps it. `kernel.dockHiding()` returns `overlap`
for an absent or unrecognized value and during recovery. An explicitly saved
`app` (reserve space except for a maximized fullscreen application) or `never`
(always reserve space) remains active and visible in Settings until replaced.
`kernel.setDockHiding(mode)` accepts all five wire values and returns `OS0119`
for an unknown mode. Preferences apply to every module on that desktop.

## Desktop state: in the browser, or in the application's database

Everything the desktop keeps for a person (their dock, the settings of each
application they set in the desktop's Settings) or for the whole application
is a keyed JSON document in one store the host chooses:

```ts
import { createKernel, webStorageStore, contractStore } from '@tangleai/os';
createKernel({ state: webStorageStore(localStorage) });          // a page with no server (the Pages desktop)
createKernel({ state: contractStore(httpClient) });              // a desktop page signed in to its own server
createKernel({ state: { module: 'suite' } });                    // the framed application that is signed in serves it
```

Without `state` the desktop keeps nothing: the person's dock arrangement,
the settings and the applications they joined last as long as the page, and
a reload starts again from the manifests' defaults.

The store is loaded once (`await kernel.ready()`), and every change shows at
once and is saved in the background: one save at a time per document, the
latest value winning, tried again (after 1, 2, 4 … 30 s) when the server
cannot be reached. Each document has a revision; a save made on an older one
is refused and the desktop takes the stored document, so another tab or
another device is never overwritten unseen (and a dock suggestion made before
goes stale). Until the state has loaded, nothing in it can change (`OS0121`):
a dock arranged before the person's own dock arrived would replace it. When it
cannot be loaded, or a change cannot be saved, the dock says so and offers to
try again. Leaving the page hands a store with `saveNow` every unsaved change at
once: the browser's storage writes them before the page goes, and a server's
client sends them with requests the browser keeps after the page
(`contractStore(client, { send })`, a `fetch` with `keepalive: true`). A save
still on its way is sent again, and the newer value behind it goes on both the
revision that save started from and the one it makes, so it is kept whether that
save lands first, later or never (save the one order in which the second copy
lands, then that save, then the first). A browser sends a page's `keepalive`
requests only while their bodies stay under 64 KiB together, so a large document
is not covered; the copy most likely kept goes first. A store without `saveNow`
only starts the saves, which the page may take with it.

A host keeps its own preferences there too, so they follow the person:
`kernel.setState('preferences', { scheme: 'dark' })`, `kernel.state('preferences')`,
with `scope: 'application'` for the whole application's (`OS0120` for a key
the desktop keeps itself). **Never a secret**: a provider key stays where the
host keeps it.

**The server side** is `@tangleai/os/state-server`, with no database driver of
its own. An application with a database (SQLite or PostgreSQL through
`@jarenjs/db`) opens a store from `DESKTOP_STATE_MODEL` with its own driver and
serves `tangle_os_state` with `serveDesktopState(dbStateRepository(store), owner)`.
A save compares and sets in one transaction holding the store's writer lock,
on SQLite and PostgreSQL alike. Any other storage implements a
`StateRepository` (`list(owner)`, `swap(owner, document, ifRevision)`, compare
and set in one step):

```ts
import { openStore } from '@jarenjs/db';
import { DESKTOP_STATE_MODEL, dbStateRepository, serveDesktopState } from '@tangleai/os/state-server';
const store = await openStore(DESKTOP_STATE_MODEL, { driver });   // nodeDriver(), postgresDriver(pool), …
const handlers = serveDesktopState(dbStateRepository(store), (ctx) => ({ person: ctx.session.userId, application: ctx.session.tenantId }));
```

A server says no with the contract's declared refusals: `owner` throws
`stateRefusal('signed-out')` when nobody is signed in, and a wrapper around the
repository throws `forbidden`, `too-large` or `full` (the person keeps as many
documents as the server allows). The caller hears that code, never a server
failure, and the desktop keeps the value without asking again by itself: the
person's next change to that document, or their retry, asks once
(`stateStatus().refused` names the code). `STATE_CONTRACT` comes from this
entry too, so a server imports the contract it serves without the desktop.

The owner always comes from the server's own session, never from the
request: a person reads their own documents and the application's, never
another person's. A desktop on its own origin that is not signed in itself
names the application that is (`{ module }`); that application serves the
contract from its framed page over its port (it declares
`STATE_CONTRACT` in its manifest's `provides`), and the desktop loads the
state when it connects. `createKernel({ settings })`, the earlier seam for a
host that keeps form settings itself, still works.

## Files: every application's documents in one place

`@tangleai/os/files` is the desktop's Files: one window for the person's own
files and every application's. An application shares its files by serving a
**file location**, a contract made from one template:

```ts
import { fileLocationContract, serveFileLocation } from '@tangleai/os';
const DOCS = fileLocationContract('records_files');
// manifest: provides: [DOCS], files: { contract: 'records_files', title: { en: 'Documents' } }
connectToOs({ origins, serve: [{ contract: DOCS, handlers: serveFileLocation({
  'files.info': () => ({ writable: false }),
  'files.list': ({ folder, cursor }) => listDocuments(folder, cursor),     // { entries, cursor? }
  'files.search': ({ query }) => searchDocuments(query),
  'files.read': ({ id }) => ({ entry, url: signedUrl(id) }),              // or { entry, data: base64 }, at most 10 MB
}) }] });
```

- **Entries** are `{ id, parent, name, kind, type?, size?, modified? }`, with
  opaque ids and a parent, never paths: a location whose files are rows
  serves them as they are. Lists and searches come a page at a time
  (`cursor`).
- **Reads** answer the bytes inline (base64, at most 10 MB) or an https
  address the location signed for a short while (http only for localhost).
- **Writing** (`files.write`, `files.mkdir`, `files.move`, `files.delete`) is
  a location's choice (`files.info` → `writable`); `serveFileLocation`
  answers the ones it leaves out as refused, and answers every refusal with
  its code and reason (`OS0601` missing, `OS0602` read-only, `OS0603` larger
  than 10 MB, `OS0604` a name taken, `OS0605` a folder into itself).
- **"This browser"** is the person's own files in the browser's private file
  system, offered only by a host that has no server for them:
  `filesModule({ kernel, browser: browserLocation(directory) })`, with a
  directory the host sets aside, never the file system's top (where the data
  studio keeps its databases).

The window has the locations on its side, a folder with clickable breadcrumbs,
back, forward, up, search, New folder and Upload in its header bar, and a
preview: an image only as an image, a PDF only as a PDF, text as text, and any
other type through a previewer the host passes (the Pages desktop draws
Markdown with `@jarenjs/md`, escaped). Nothing in a file ever runs as the
desktop's own markup. The person uploads (also by dropping files on the
window), makes folders, renames (F2), moves (by dragging onto a folder),
deletes after confirming in place, and downloads.

**Open with.** A module says which files it opens, as media types (a
subtype or type may be `*`): `"opens": [{ "type": "text/calendar" }]`. Files
offers "Open in …" for each application that opens the file's type, and
hands it the file: to its open window, or to a window it opens for it (the
file waits until the application has joined). A framed page takes it at
`onOpen(file)` (`{ name, type, data (base64) | url, source }`), a shipped
module at `context.onOpen(handler)`; either answers `{ refused: reason }` to
say why not, which Files shows. A shipped module hands a file to another one
with `context.openFile(module, file)`, and a host with `desktop.openFile`.
The Pages Calendar opens iCalendar files: their single, all-day and repeating
events join the month (`@jarenjs/josl/ical`), and what it cannot keep is
counted, never changed into something else.

**The assistant** reads files through the kernel's own `tangle_os_files`
contract: `files.locations`, `files.list`, `files.search` and `files.read`
(the first 6,000 characters of a text file; a binary file is described). It
never writes, moves or deletes: a location's own contract is never one of the
assistant's tools, whatever it is granted, and a location marked
`files: { assistant: false }` is not in `tangle_os_files` at all (`OS0122`).
Everything Files does goes through the location as the person's own hand, into
the ledger. A manifest whose `files.contract` is not one it provides is
refused (`OS0006`).

## Web pages: read through a host

A page in the browser cannot read most of the web, so a host serves the
`web_reader` contract (`WEB_READER_CONTRACT`) from its server and the desktop
calls it: `createKernel({ web: httpWebReader(address) })`. The Tangle
desktop's reader (`apps/desktop/src/web-reader.ts`) answers at
`/api/web-reader` to its own page, loopback pages and the published Pages
desktop only, with the private-network preflight so a public page may reach
`127.0.0.1`. Pages sets the address in Settings, Web access.

The assistant reads through `tangle_os_web` (`web.search`, `web.read`). Each
caller other than the shell has a rolling budget, by default 8 reads and 4
searches a minute (`webBudget`). A failed call counts, and a spent budget is
`OS0183`. The kernel has no turns, so the budget is a time window, not a
per-turn count.

## Authoring: the assistant writes an application

`@tangleai/os/authoring` is what a desktop gives an author model and what it
checks before a person sees what the model wrote. It is model-free.

```ts
import { authoringCrib, gateAuthoredApp, checkAuthoredApp, authoredManifest } from '@tangleai/os/authoring';
const system = `Author one @jarenjs/app document.\n\n${authoringCrib()}`;    // the rules, Jaren's operators, a working example
gateAuthoredApp(doc).problems;                  // lint, compile, first frame: what to send back for repair
await checkAuthoredApp(doc, [{ steps: [{ find: { role: 'field', name: 'amount' }, type: '100' }], expect: { text: ['110'] } }]);
const manifest = authoredManifest(doc, { id: 'bill-splitter', title: { en: 'Bill splitter' } });
```

- **The gate.** A document compiles and boots as Jaren runs it (an unknown
  operator is named with the nearest one), its first frame renders text, and
  no string carries another language's code or an object-shaped vnode.
- **Probes are data.** A probe uses the application as a person would: it
  finds a field, button, checkbox or select by its words (a wrapping label, a
  `<label for>`, its placeholder, accessible name or text), types or presses,
  and checks the text on screen, so it does not depend on the names an author
  chose.
- **An authored module asks for nothing.** `authoredManifest` makes a document
  module with no `requires`, `provides`, files or settings, so writing an
  application never grants the assistant anything.

- **On the desktop.** The kernel serves the desktop's own contract
  `tangle_os_apps` to a granted assistant: `apps.crib`, `apps.check` (the gate
  and the assistant's own probes, as often as it likes) and `apps.suggest`,
  which files the finished document in the person's inbox as the desktop's own
  proposal (`OS0160` when it does not pass the gate). The inbox says who wrote
  it and that it asks for nothing; when the person accepts, it joins their
  layer through `kernel.join` with no grants, opens, and runs in its sandboxed
  frame.
- **Only where the host asks for it.** A host lets the assistant write
  applications with `createKernel({ authoring: () =>
  import('@tangleai/os/authoring') })`; the kernel loads the module through
  that loader the first time the assistant uses it. Without it the kernel
  never names the module, so a host's bundle carries neither it nor Jaren's
  application runtime (about 283 KB minified, 93 KB gzip, of a desktop that
  can load everything). `apps.crib`, `apps.check`, `apps.suggest` and
  `apps.revise` are then not offered as tools and refuse (`OS0164`);
  `apps.read` still lists what the person was given.
- **Changing one.** `apps.read` gives an application written for the person
  with its revision (`OS0161` for any other module: a host's own is never the
  assistant's to change), and `apps.revise` offers a new version against that
  revision. It is refused when the application changed since (`OS0112`), both
  when it is offered and when the person accepts it; accepted, it replaces the
  application, still asking for nothing, and its windows start again on it.

Measured in [AUTHORING_BENCHMARK.md](../../docs/AUTHORING_BENCHMARK.md).

### Formulas for documents outside Studio

`@tangleai/os/formula` does the same for one formula: Jaren's `$formula`
document (`@jarenjs/json/formula`), a JSON Query expression with an id and a
revision, placed at a JSON pointer in a document the host keeps. Jaren's app,
form and flow formats have no formula slot of their own, so the host decides
where a formula lives and evaluates it there with `compileFormula`. It is
model-free too. The author runs where the host keeps a model client:

```ts
import { createStructuredOutput } from '@tangleai/models/structured';
import { FORMULA_INSTRUCTIONS, FORMULA_PROFILE, FORMULA_REFS, formulaGate, formulaProposal, decideFormula } from '@tangleai/os/formula';
const check = { rows: [{ price: 2.5, quantity: 4 }], expected: [10] };   // the host's sample rows
const author = createStructuredOutput({ client, schema: FORMULA_PROFILE, refs: FORMULA_REFS, tier: 'json', maxRepairs: 2, gate: formulaGate(check) });
const { value } = await author.generate([{ role: 'system', content: FORMULA_INSTRUCTIONS }, { role: 'user', content: 'The total of a line.' }]);
context.propose(formulaProposal({ id: 'total', title: 'Total = price × quantity', pointer: '/columns/2/formula', formula: value, revision }));
context.onDecision((decision) => { const answer = decideFormula(decision, { document, revision }, check); … });
```

- **The gate.** `formulaGate` compiles the document with Jaren's compiler and
  evaluates it on every sample row. A formula that does not compile names its
  place and code. A row that gives no value (`OS0162`) or another answer than
  expected (`OS0163`, numbers within a relative 1e-9) goes back to the model
  with the row and both answers, for its repair round.
- **The instruction.** `FORMULA_INSTRUCTIONS` names Jaren's `$` operators.
  Without it, a model may write an object of its own operators, such as
  JSON-Logic's `{"*": […]}`, which Jaren reads as a literal value; the gate
  refuses that, but only the instruction prevents it.
- **The tier.** The query grammar is recursive, and a provider's
  `json_schema` mode may refuse a recursive schema (Anthropic does). JSON mode
  (`tier: 'json'`) sends the schema in the prompt, and the local validator and
  the gate stay the authority.
- **Placing it.** A module files the formula as its own proposal
  (`formula.place`, listed in its manifest's `proposals`), against the
  revision of the document the author read. `decideFormula` places it at its
  JSON pointer when the person accepts it, and refuses it when the document
  moved since that revision, or when the formula no longer passes.

Measured live on 2026-12-01 with `scripts/formula-live-smoke.ts`: Claude
Haiku 5.5 wrote a line total, a bulk-order flag and a gross price, and each
passed the gate on its first attempt (three requests, under a second each).
An earlier run of the same three tasks, with a one-line instruction in place
of `FORMULA_INSTRUCTIONS`, needed a repair for the flag and did not pass the
gross price within its two repairs, writing JSON-Logic each time.

## The kernel

```ts
import { createKernel } from '@tangleai/os';
const kernel = createKernel();
kernel.install(manifest, 'shipped');           // or 'suite' or 'user'
kernel.patch('notes', [{ op: 'replace', path: '/title/en', value: 'Notes' }]);
kernel.undo();                                 // the person's last change
await kernel.call('labels', 'records', 'records.search', { query: 'oak' });
kernel.operations();                           // every granted operation, as plain data
```

`kernel.operations(caller)` lists what a caller may call as plain data (tool
name, contract, operation, kind, description, schemas), so an application with
its own agent runtime offers them as tools and calls back through
`kernel.call`. `kernel.tools(caller)` builds model tools with the host's tool
builder: `createKernel({ tools })`, where Tangle's `@tangleai/agents/toolbox`
fits as it is. The package itself depends on Jaren alone.

- **Layers.** A suite or a person changes a shipped module with an RFC 6902
  patch in a layer above it; the shipped document is never written. Every
  change of the person's is a journal entry with its inverse.
  `createKernel({ recovery: true })` boots without the person's layer.
- **The bus.** Every call between modules is a contract operation, checked
  against grants and written to a ledger. A shipped module, or a suite the host
  configured, is granted what its manifest `requires`. An application joined
  from a link (through the install sheet, `desktop.join`) is granted what the
  person allowed, and a module a person or the assistant made is granted
  nothing until the person grants it (`OS0101`).
  The assistant is granted nothing unless the host says so
  (`assistantGrants`).
- **What the assistant may change.** With `createKernel({ assistantConfirm:
  'commands' })` the person is asked before the assistant runs a module's
  `command` operation: the desktop shows a sheet that names the application, the
  operation's documented purpose and the input as fields its schema labels, with
  the keyboard on "Do not allow" (one sheet at a time). A "no", or no desktop to
  ask, refuses the call (`OS0126`, `OS0127`) with a sentence the model passes on
  rather than retries; reads, and calls of other modules or the shell, are not
  asked. A module's handler hears who called (`ctx.caller`: `assistant`, a
  module id, `shell`), so it can mark the assistant's requests to its own
  server; a mark, never a boundary. A framed page hears it too: the desktop
  hands it one port per caller, and the calls the desktop makes for itself
  come as `host` (a page or desktop before 0.84 hears no caller). `createKernel({ onCall })` hands the
  host every call as the ledger keeps it (`seq`, `at`, `caller`, `contract`,
  `op`, `ok`, `code`, `ms`; never input or result), for an audit of its own.
- **Joined applications.** An application a person joins (from a suite
  document a link names) is installed in their layer with their consent:
  `kernel.join(manifest, { scopes, assistant, source })` grants exactly the
  scopes they allowed out of what its manifest `requires` (`OS0140` for any
  other), and the assistant reaches what it provides, its header bar and its
  file location only when they said so, even on a desktop whose
  `assistantGrants` is `'all'`. The kernel keeps the joined applications in
  the person's state (key `apps`, refused to `setState` with `OS0120`), so
  they come back on the next visit and on another device, and a list another
  device kept wins over this one's. `kernel.consentNeeded(manifest)` says
  whether to ask again: only for another origin, or for a scope or contract
  the person was not shown. `kernel.setConsent(id, { scopes, assistant })`
  changes it later (`OS0141` for an application that was not joined), and
  `remove` and `undo` take the consent with the application. Joining waits
  for the state to load (`OS0121`).
- **One owner per contract.** Only the module whose manifest declares a
  contract may serve it, and a contract another module already declares is
  refused (`OS0011`), so a module cannot take over another's.
- **Own origin only.** An `origin` module on the desktop's own origin is
  refused (`OS0201`): framed with that origin's rights it could read the
  desktop's storage and keys.
- **Identity by port.** A framed module's calls arrive on the port it was
  handed, so a module cannot call or send mail as another.

## Joining a desktop from an application

```ts
import { connectToOs } from '@tangleai/os/module';
const desktop = await connectToOs({
  origins: ['https://desk.example'],
  serve: [{ contract: RECORDS, handlers: { 'records.search': ({ query }) => search(query) } }],
  context: () => ({ showing: 'catalogue' }),
});
await desktop.sendMail({ subject: '3 items out of stock' });
```

- **Bounded.** `connectTimeoutMs` bounds the wait for a desktop's answer and
  `signal` abandons it; either refuses with an `OsConnectError` (`OS0401` no
  answer in time, `OS0403` abandoned) and leaves no listener behind. A
  connected page keeps one `message` listener on its window for as long as
  the connection lives (it tells the desktop's callers apart), so a test that
  counts listeners sees one while connected and none after `close()`. A page
  that is not framed at all is refused at once (`OS0402`), so the same page
  runs on its own too. `timeoutMs` bounds each call once connected.
- **Presentation.** By default the desktop's theme tokens, colour scheme,
  language and direction land on the page's root. `presentation: 'none'`
  keeps the application's own look (it still hears `onTheme` and `onLocale`,
  and a press in the page still raises its window); `presentation: { root }`
  puts them on an element of the page's own.

The application lists its modules in a suite document the desktop reads:

```json
{ "$suite": "0.1", "id": "catalogue-suite",
  "modules": [{ "$module": "0.1", "id": "catalogue", "version": "1.0.0",
    "title": { "en": "Catalogue" },
    "host": { "kind": "origin", "url": "https://records.example/app" },
    "provides": [ { "$contract": "0.1", "id": "records", "operations": { … } } ] }] }
```

## Using the desktop from another repository

Every release keeps the package in this repository, so an application that
pulls it in as a git submodule needs no registry and no build of its own:

| File | What it is |
|---|---|
| `releases/os/tangleai-os-<version>.tgz` | The npm tarball the release build packed. It depends only on `@jarenjs/*` at the version the manifest names. |
| `releases/os/tangle-os-module.js` | The module side (`connectToOs`, `applyTheme`, `applyLocale`) as one self-contained ES module for the browser, for a page on any foundation or none. |
| `releases/os/manifest.json` | The version, the handshake protocol, each file's size, SHA-256 and integrity, and the Jaren foundation (version and commit). |

A release proves these files equal a fresh build, and installs the tarball
alone (with the Jaren tarballs, nothing else of Tangle) to join a desktop under
Node and Bun, through the package and through the single file.

```jsonc
// package.json of an application with this repository at vendor/tangleai
"dependencies": {
  "@tangleai/os": "file:vendor/tangleai/releases/os/tangleai-os-0.49.0.tgz"
}
```

A page that only joins a desktop can skip the install and import the single
file, from the submodule or from the desktop's own site, which serves the same
files under `os/`:

```ts
import { connectToOs } from './vendor/tangleai/releases/os/tangle-os-module.js';
```

The handshake names its protocol (`manifest.json` → `protocol`); a desktop and a
module that speak different protocols do not connect.

**A desktop on https, an application on the person's machine.** A desktop
served over https can install and frame an application on `http://127.0.0.1`.
Measured 2026-11-15 against the published desktop with a neutral application on
loopback: Firefox 151 joins with no prompt (suite read, framed, first call
answered in 259 ms); Chromium 149 refuses until the person allows the site to
reach their local network, then joins in 279 ms. The application's server must
let the desktop's origin read its suite document (CORS) and frame its page
(`Content-Security-Policy: frame-ancestors <desktop origin>`). Every project
page of one GitHub Pages account shares one origin, so an application that
allows a Pages desktop allows all of them; an application can also host the
desktop itself, since the shell is part of this package.

**Testing an application's suite in its own CI.** `@tangleai/os/testing` runs
the desktop without a browser:

```ts
import { checkSuite, createTestDesktop } from '@tangleai/os/testing';

assert.deepEqual(checkSuite(suite, { desktopOrigin: 'https://desk.example' }), []);
const desk = await createTestDesktop({
  suite,                                             // joined as a person's link would: with consent
  consent: { labels: { assistant: false } },         // narrow it per application
  serve: { records: { 'records.search': ({ query }) => search(query) } },
});
await desk.call('labels', 'records', 'records.search', { query: 'oak' });
desk.assistant.operations();                         // what the assistant is offered
desk.onDecision('catalogue');                        // proposals filed and decided through the inbox's path
```

`checkSuite` reports what keeps a suite from joining as errors (not a suite
`OS0150`, an id listed twice `OS0151`, a reserved id `OS0012`, a contract two
applications provide `OS0011`, a page on the desktop's origin `OS0201`, an
invalid manifest, capabilities that disagree) and what will not work as a
warning (a required contract nothing provides, `OS0152`).

## Measured

2026-11-14, Chromium (Playwright), Linux x64, a local static server without CORS
headers for the desktop and a second origin for the application. The median
over five page loads; the first load was cold and loads two to five had a warm
HTTP cache. "Open to connected" ends when the shell hands the ports to the
module, not at the module's first painted frame. Round trips are the median of
seven calls each.

| Host kind | Open to connected | One contract call |
|---|---|---|
| shipped | synchronous | in-page |
| document (sandboxed frame) | 54.9 ms | 0.3 ms (`module.context`) |
| origin (second origin) | 41.1 ms | 0.2 ms (`records.search`) |

| Bundle | Minified | gzip |
|---|---|---|
| Desktop page (`os.js`: shell, kernel, contracts, toolbox) | 503 KB | 159 KB |
| Document module host (classic script) | 537 KB | 170 KB |
| `os.css` + `module.css` | 13 KB | 3.8 KB |

The browser tests (`.e2e/migration/os-skeleton.spec.mjs`, Chromium and Firefox)
cover the three hosts, the contract bus, mail, assistant tools, the document
frame's isolation (origin `null`, storage refused, no access to the desktop's
DOM), raising a window by a press inside its frame, and dragging a window
across a frame.

## Working on the desktop

`node scripts/os-loop.ts` is the loop for a change to this package or the Pages
desktop: the typecheck, `test/os` and `test/pages`, the Pages build and every
`.e2e/migration/os-*.spec.mjs` in Chromium and Firefox on a private port,
about four minutes (`--unit` stops after the unit tests, under a minute;
`--browser chromium` and `--grep <title>` narrow the browser run). No benchmark
artifact hashes `components/os`, `apps/pages` or their tests, so an OS change
never needs a regeneration; the release gate runs once for a batch.
