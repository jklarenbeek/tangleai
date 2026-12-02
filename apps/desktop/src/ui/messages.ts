/**
 * Every sentence the compiled desktop app shows a person, keyed
 * `<area>/<name>` by where it renders, in English. A language pack is a
 * catalogue with the same keys (any subset: a missing key renders English);
 * `./i18n.ts` compiles it over this one. An entry is a template string with
 * `{name}` placeholders (`{{` for a literal brace) or, where the wording
 * depends on a number, a closure that takes the parameters and returns the
 * sentence.
 *
 * What stays as written in every language, because it is not a sentence of
 * this app: product, provider and model names; ids, hashes, paths and URLs;
 * a run's recorded values (status, kind, stage, node, mode, disposition,
 * lane, tier, verdict); and every text the host or an instrument produced
 * (issue codes and details, errors, limitations, descriptions, notes). Those
 * are the named owners the sentinel test leaves alone.
 *
 * The comment beside each key says where it appears and what it is.
 */

export const desktopMessagesEn = {
  // ── header ──────────────────────────────────────────────────────────────
  'nav/chat': 'Chat', // Header tab: the chat page
  'nav/grounding': 'Grounded session', // Header tab: the grounded session page
  'nav/loom': 'Loom', // Header tab: the loom page (the pipeline and its runs)
  'nav/memory': 'Memory', // Header tab: the memory page
  'nav/skills': 'Skills', // Header tab: the skill-evolution page
  'nav/documents': 'Documents', // Header tab: the web documents page
  'nav/research': 'Research', // Header tab: the research page
  'nav/reports': 'Reports', // Header tab: the reports page
  'nav/settings': 'Settings', // Header tab: the settings page
  'header/counts': '{live} live · {sources} sources · {runs} runs', // Header, right: live memories, document sources and runs stored

  // ── chat ────────────────────────────────────────────────────────────────
  'chat/empty-title': 'Ask your folder anything', // Chat, before the first message: heading
  'chat/empty-body': 'Point Tangle at a folder in Settings, sync it on the Loom page, and chat over the curated memory. Without a model configured, answers are grounded recall — memories, cited.', // Chat, before the first message: how to start
  'chat/thinking': '…thinking', // Chat: a reply is on its way and nothing has arrived yet
  'chat/answering': '…answering', // Chat: a reply is streaming in
  'chat/answering-chars': ' · {count} characters', // Chat, after "answering": how many characters arrived so far
  'chat/degraded': 'degraded: {reason}', // Chat: the run fell back; the reason is the run's own
  'chat/stop': 'stop', // Chat: button that stops the streaming reply
  'chat/grounded-on': 'grounded on', // Chat: heading over the memories the last answer cited
  'chat/document-sources': 'document sources', // Chat: heading over the documents the last answer cited
  'chat/cited': 'cited by the answer', // Chat: a cited memory this page does not hold, in place of its evidence
  'chat/page': ' · page {page}', // A citation's page number, after its title
  'chat/placeholder': 'ask the memory…', // Chat: the input's placeholder
  'chat/send': 'send', // Chat: send button
  'chat/via': 'via {provider}', // Chat: under a reply, the provider that answered
  'chat/thumb-up': 'this answered it', // Chat: tooltip of the thumbs-up button
  'chat/thumb-down': 'this did not', // Chat: tooltip of the thumbs-down button

  // ── feedback on a reply ─────────────────────────────────────────────────
  'feedback/recorded': 'recorded: {verdict}', // Feedback: the verdict that was recorded (the verdict is the run's word)
  'feedback/assertion': 'your assertion about this reply', // Feedback: what a recorded verdict is
  'feedback/changed': '{count} memory confidences changed', // Feedback: memories whose confidence the verdict changed
  'feedback/reason': 'what actually happened…', // Feedback: placeholder of the reason box
  'feedback/count': '{length}/{min} characters', // Feedback: characters typed of the minimum
  'feedback/no-evidence': 'this reply cited nothing; a typed note is the evidence', // Feedback: the reply cited nothing to choose from
  'feedback/note': 'a note, if what this is about is not listed…', // Feedback: placeholder of the note box
  'feedback/submit': 'record verdict', // Feedback: button that records the verdict
  'feedback/cancel': 'cancel', // Feedback: button that closes the form

  // ── loom ────────────────────────────────────────────────────────────────
  'loom/title': 'The loom', // Loom: page heading
  'loom/intro': 'This diagram is the executable jaren-dag document — the picture is the pipeline.', // Loom: under the heading
  'loom/sync': 'sync folder', // Loom: button that syncs the folder
  'loom/syncing': 'syncing…', // Loom: the sync button while a sync runs
  'loom/chart-growth': 'Live memories over runs', // Loom: chart title
  'loom/chart-series': 'live', // Loom: the growth chart's one series
  'loom/chart-stages': 'Run {run} — ms per stage', // Loom: chart title for one run's stage timings
  'loom/run-label': '+{admitted} admitted · {contradictions} contradictions · {merged} merged', // Loom: what a sync run changed
  'loom/no-changes': 'no changes', // Loom: a run that changed no memory
  'loom/history': 'run history', // Loom: heading over the runs table
  'loom/no-runs': 'No runs yet — set a folder in Settings and sync.', // Loom: no run is stored
  'loom/watch-off': 'This host watches no folder — sync runs when you click.', // Loom: the host runs no watcher
  'loom/watch-none': 'no folder set', // Loom: the watcher has no folder
  'loom/watching': 'watching {where} · {mode} · scans: {start} start, {change} change, {overflow} overflow, {tick} tick · {overflows} overflows', // Loom: what the folder watcher observed
  'loom/watch-error': 'last watch error: {error}', // Loom: the watcher's last error, as the host reported it
  'loom/identity-legacy': 'no configuration identity was recorded for this run', // Loom: a run older than recorded identities
  'loom/identity-missing': 'the configuration identity this run names is not stored', // Loom: a run whose identity row is gone
  'loom/asked-profile': 'profile {profile}', // Loom: the run asked for a named profile
  'loom/asked-tag': 'tag {tag}', // Loom: the run asked for a tag
  'loom/asked-settings': 'settings projection', // Loom: the run used the settings as they were
  'loom/identity': 'requested {kind} · {asked} · identity {id}…', // Loom: how a run's configuration was asked for, and its identity
  'loom/no-chat-wire': ' · no chat wire', // A configuration with no chat model
  'loom/chat-wire': ' · chat {provider}/{model}', // A configuration's chat model
  'loom/no-embedding': ' · no embedding identity', // A configuration with no embedding identity
  'loom/embedding': ' · embeddings {provider}/{model} @ {dims}', // A configuration's embedder and its width

  // ── memory ──────────────────────────────────────────────────────────────
  'memory/title': 'Memory', // Memory: page heading
  'memory/search': 'search text or evidence…', // Memory: search placeholder
  'memory/show-superseded': ' show superseded', // Memory: checkbox that also lists replaced memories
  'memory/empty': 'Nothing here yet — sync a folder on the Loom page.', // Memory: no memory is stored
  'memory/confidence-short': 'conf {value}', // Memory list: a memory's confidence
  'memory/superseded': 'superseded', // Memory list: tag on a replaced memory
  'memory/evidence': 'evidence', // Memory detail: field name
  'memory/kind': 'kind', // Memory detail: field name
  'memory/at': 'at', // Memory detail: field name, when it was recorded
  'memory/tags': 'tags', // Memory detail: field name
  'memory/confidence': 'confidence', // Memory detail: field name
  'memory/superseded-by': 'superseded by', // Memory detail: field name
  'memory/reason': 'reason', // Memory detail: field name, why it was replaced
  'memory/merged-from': 'merged from', // Memory detail: field name

  // ── skills ──────────────────────────────────────────────────────────────
  'skills/title': 'Skill directories', // Skills: heading
  'skills/refresh': 'refresh', // Skills: button that reloads the stored runs
  'skills/empty': 'No evolution run is stored. A run is driven outside this surface; this page shows what one did.', // Skills: no run is stored
  'skills/run': 'run {id}', // Skills: heading over one run
  'skills/close': 'close', // Skills: button that closes the run
  'skills/counts': '{rollouts} rollouts · {analyses} analyses · {patches} patches · {merges} merges · {candidates} candidates · {evaluations} evaluations', // Skills: what one run stored
  'skills/merge-tree': 'merge tree — {levels} level(s), {groups} group(s), {withheld} withheld', // Skills: heading over the merge tree
  'skills/merge-in': '{count} in', // Skills merge tree: patches into a node
  'skills/merge-unique': '{count} unique', // Skills merge tree: unique patches out of a node
  'skills/merge-withheld': '{count} withheld', // Skills merge tree: patches a node held back
  'skills/candidate': 'candidate {id}', // Skills: heading over the candidate directory
  'skills/diff': 'directory {bundle} · +{added} file(s), {changed} changed, +{lines} −{removed} line(s)', // Skills: what the candidate changes
  'skills/checks': 'structural {structural} · semantic {semantic}', // Skills: the candidate's two checks
  'skills/valid': 'valid', // Skills: a check passed
  'skills/refused': 'refused', // Skills: a check refused the candidate
  'skills/file': '{path} · {size} bytes', // Skills: one file of the candidate
  'skills/evaluation': 'held-out evaluation {id}', // Skills: heading over the held-out evaluation
  'skills/verdict': 'mean delta {delta} · eligible {eligible} · {failures} failed · {skips} skipped · {leakage} leakage', // Skills: the evaluation's own numbers
  'skills/head': 'active head {version} at revision {revision}', // Skills: the directory version in use
  'skills/head-none': 'none', // Skills: no version is active

  // ── documents ───────────────────────────────────────────────────────────
  'documents/title': 'Documents', // Documents: page heading
  'documents/checking': 'checking renderer…', // Documents: the page renderer is being checked
  'documents/url': 'https://example.org/document', // Documents: placeholder of the address to ingest (an example address)
  'documents/ingest': 'ingest', // Documents: button that fetches and stores one address
  'documents/ingesting': 'ingesting…', // Documents: an ingest is running
  'documents/discover': 'Discover with SearxNG', // Documents: heading over the web search
  'documents/web-placeholder': 'find documents on the web…', // Documents: web search placeholder
  'documents/search': 'search', // Documents: web search button
  'documents/searching': 'searching…', // Documents: a web search is running
  'documents/ingest-selected': 'ingest selected ({count})', // Documents: ingests the chosen results
  'documents/select': ' select', // Documents: checkbox beside a web result
  'documents/ingest-one': 'ingest one', // Documents: ingests one web result
  'documents/error': 'error', // Documents: an ingest with no status or code
  'documents/corpus': 'Search the corpus', // Documents: heading over the semantic search
  'documents/corpus-placeholder': 'semantic search…', // Documents: semantic search placeholder
  'documents/sources': 'Sources', // Documents: heading over the stored sources
  'documents/none': 'No web documents ingested yet.', // Documents: no source is stored

  // ── graph retrieval (Documents) ─────────────────────────────────────────
  'graph/title': 'Experimental: LightRAG retrieval', // Documents: heading of the graph retrieval panel
  'graph/refresh': 'refresh graph status', // Graph panel: reloads the graph's counts
  'graph/intro': 'Inspect graph evidence. Retrieval uses the configured model for keyword planning and the configured embedder.', // Graph panel: what it does
  'graph/counts': '{entities} entities · {relations} relations · {claims} claims', // Graph panel: the graph's size
  'graph/mode': 'Retrieval mode', // Graph panel: label of the mode choice
  'graph/placeholder': 'Ask the evidence graph…', // Graph panel: question placeholder
  'graph/retrieve': 'retrieve', // Graph panel: button
  'graph/retrieving': 'retrieving…', // Graph panel: a retrieval is running
  'graph/result': 'mode {mode} · graph revision {revision}', // Graph panel: which mode and revision answered
  'graph/spend': '{calls} calls · {tokens} tokens · {prune} pruned candidates', // Graph panel: what the retrieval spent
  'graph/chunks': 'Original chunks', // Graph panel: section heading
  'graph/entities': 'Entities', // Graph panel: section heading
  'graph/relations': 'Relations', // Graph panel: section heading
  'graph/chunks-omitted': 'Original chunk text omitted by this mode.', // Graph panel: the mode leaves out the chunks
  'graph/section-empty': 'No retained evidence in this section.', // Graph panel: an empty section
  'graph/failed': 'Graph retrieval failed.', // Graph panel: a retrieval failed without a message

  // ── reports ─────────────────────────────────────────────────────────────
  'reports/title': 'Reports', // Reports: page heading
  'reports/intro': 'An instrument’s numbers are that instrument’s claim. Two reports are comparable when their instrument and schema agree — nothing here says one is better.', // Reports: what a report is
  'reports/no-instruments': 'This build registers no instrument.', // Reports: nothing to run
  'reports/run': 'run', // Reports: button that runs an instrument
  'reports/running': 'running…', // Reports: an instrument is running
  'reports/receipt': 'run {run} · {stored} · exit {exit}', // Reports: what the last run returned
  'reports/stored': 'stored reports', // Reports: heading over the kept reports
  'reports/none': 'No report has been kept yet.', // Reports: no report is kept
  'reports/comparable': 'comparable', // Reports: a row comparable with the open one
  'reports/run-of': 'run {run}', // Reports detail: the run that produced it
  'reports/verified': 'identity verified against the stored bytes', // Reports detail: the stored bytes match the id
  'reports/mismatch': 'identity DOES NOT match the stored bytes — they hash to {hash}', // Reports detail: the stored bytes do not match
  'reports/spend-model': 'may spend: {model}, at most {ceiling} requests a run', // Reports: a spending instrument's pinned model and this host's ceiling
  'reports/spend-not-ready': 'cannot spend on this host: {reason}', // Reports: why a spending instrument cannot spend now ({reason} as the host states it)
  'reports/spend': 'run with spend…', // Reports: button that asks to run an instrument that calls a paid provider
  'reports/spend-calls': 'requests at most', // Reports: label of the field holding the most paid requests a run may make
  'reports/spend-confirm': 'This run may make up to {calls} paid requests to {model}, on the provider key this desktop was started with.', // Reports: what the person confirms before a spending run
  'reports/spend-go': 'spend and run', // Reports: button that confirms and starts a spending run
  'reports/spend-cancel': 'cancel', // Reports: button that drops a spending run before it starts
  'reports/spent': 'spent {calls} of {budget} requests on {model}', // Reports: what a budgeted run says it spent
  'reports/spent-unknown': 'spent an unknown number of requests, at most {budget}, on {model}', // Reports: a budgeted run that left no document says nothing of what it spent
  'reports/lines-dropped': '{count} further lines were not kept', // Reports: progress lines the run left out

  // ── settings ────────────────────────────────────────────────────────────
  'settings/loading': 'loading…', // Settings: the settings are being read
  'settings/title': 'Settings', // Settings: page heading
  'settings/none': '(none)', // A choice with nothing chosen
  'settings/secret-configured': '(configured — type to replace)', // A stored key's placeholder
  'settings/secret-missing': '(not configured)', // A missing key's placeholder
  'settings/secret-clear': ' clear the stored {label} on save', // Checkbox that removes a stored key
  'settings/configured': 'configured', // A key slot holds a value
  'settings/not-configured': 'not configured', // A key slot is empty
  'settings/profile': 'Profile', // Settings: heading of the profile group
  'settings/registry-profile': 'registry profile', // Settings: label of the profile choice
  'settings/profile-stale': '\'{name}\' names no profile in this registry — pick one below or clear the selection.', // Settings: the stored profile no longer exists
  'settings/profile-none': 'No profile selected — the wire settings below are projected into the request.', // Settings: no profile is chosen
  'settings/preview-ready': 'resolves', // Settings: the chosen profile resolves
  'settings/preview-provisional': 'provisional', // Settings: the chosen profile resolves provisionally
  'settings/preview-refused': 'refused; fix the items below, then save', // Settings: the chosen profile is refused
  'settings/identity': 'identity {id}…', // Settings: a configuration identity, shortened
  'settings/embedding': ' · embeddings {model} @ {dims}', // Settings: an identity's embedder and its width
  'settings/policies': ' · policies {id}', // Settings: an identity's policy set
  'settings/effective': 'Effective configuration', // Settings: heading of the resolved configuration
  'settings/registry': 'registry {revision}… · intents {intents} · request {request}', // Settings: the registry and what was requested
  'settings/resolved': 'resolved', // Settings: the configuration resolves
  'settings/provisional': 'provisional — the embedding width is unproven until a reply confirms it', // Settings: resolves until the embedder confirms its width
  'settings/refused': 'refused', // Settings: the configuration is refused
  'settings/slots': 'key slots — chat: {chat} · embeddings: {embed} · renderer: {renderer}. Values are write-only and never shown.', // Settings: which keys are stored
  'settings/slot-none': 'none', // Settings: a key slot is empty
  'settings/folder': 'Folder', // Settings: heading of the folder group
  'settings/path-placeholder': '/path/to/your/notes', // Settings: placeholder of the folder path
  'settings/folder-hint': 'The folder Tangle curates memory from. Sync happens on the Loom page; unchanged files are skipped by content hash.', // Settings: what the folder is for
  'settings/chat-model': 'Chat model', // Settings: heading of the chat model group
  'settings/provider': 'provider', // Settings: label of a provider choice
  'settings/base-url': 'base url', // Settings: label of a provider's address
  'settings/model': 'model', // Settings: label of a model name
  'settings/max-tokens': 'completion token limit', // Settings: label of the reply token limit
  'settings/max-tokens-default': 'provider default', // Settings: placeholder when the provider's own limit applies
  'settings/max-field': 'token limit field', // Settings: label of the request field the limit is sent in
  'settings/api-key': 'api key', // Settings: label of a provider key
  'settings/chat-hint': 'Optional. Without one, chat answers are grounded recall — cited memories, no generation.', // Settings: what happens without a chat model
  'settings/embeddings': 'Embeddings', // Settings: heading of the embedder group
  'settings/embed-hint': '`builtin` is @tangleai/models\'s deterministic hash-trigram embedder — lexical, demo-grade, zero setup. Configure a real model for semantic recall; memories synced under one embedder are only ever ranked by that embedder.', // Settings: the built-in embedder and its limits
  'settings/corpus': 'Document corpus', // Settings: heading of the document group
  'settings/chunker': 'chunker', // Settings: label of the chunking strategy
  'settings/max-chunk': 'maximum tokens', // Settings: label of a chunk's size limit
  'settings/overlap': 'overlap tokens', // Settings: label of the overlap between chunks
  'settings/corpus-hint': 'Recursive heading-aware chunking is the safe default. Semantic-boundary and corrected S2 remain measurable experiments.', // Settings: which chunker to choose
  'settings/fallback': 'Dynamic-page fallback', // Settings: heading of the rendering group
  'settings/mode': 'mode', // Settings: label of the rendering mode
  'settings/endpoint': 'remote endpoint', // Settings: label of the remote renderer's address
  'settings/renderer-token': 'renderer token', // Settings: label of the remote renderer's key
  'settings/unsafe-local': ' permit experimental local WebView for trusted pages', // Settings: checkbox for the local renderer
  'settings/fallback-hint': 'Static fetch always runs first. Use the remote Playwright service for untrusted dynamic pages; WebView cannot enforce the full subresource address policy.', // Settings: when each renderer is safe
  'settings/discovery': 'Web discovery', // Settings: heading of the web search group
  'settings/searxng': 'SearxNG URL', // Settings: label of the search service's address
  'settings/save': 'save', // Settings: save button
  'settings/probe-chat': 'probe chat provider', // Settings: checks that the chat provider answers
  'settings/probe-embed': 'probe embedder', // Settings: checks that the embedder answers
  'settings/saved': 'saved ✓', // Settings: the settings were saved
  'settings/probing': 'probing…', // Settings: a probe is running
  'settings/reachable': 'reachable — {count} models', // Settings: the chat provider answered
  'settings/unreachable': 'unreachable: {detail}', // Settings: the chat provider did not answer; the detail is the provider's
  'settings/embeds': 'embeds — {model} @ {dims} dims', // Settings: the embedder answered
  'settings/cannot-embed': 'cannot embed: {detail}', // Settings: the embedder did not answer; the detail is the provider's

  // ── grounded session ────────────────────────────────────────────────────
  'grounded/title': 'Grounded session', // Grounded session: page heading
  'grounded/intro': 'Ask a question within the registered service profile. Review the sources and any unresolved gaps.', // Grounded session: what to do
  'grounded/question': 'Your question', // Grounded session: label of the question
  'grounded/working': 'Working…', // Grounded session: a turn is running
  'grounded/start': 'Start session', // Grounded session: starts a session
  'grounded/continue': 'Continue session', // Grounded session: sends the answers to its questions
  'grounded/rules': 'Rules: {rules}', // Grounded session: the rules that applied
  'grounded/gaps': 'Unresolved gaps: {gaps}', // Grounded session: what the answer could not settle
  'grounded/spend': '{calls} calls · {tokens} tokens · {ms} ms · {searches} searches · {fetches} fetches · {denied} denied · {replayed} replayed stages observed here · {stop}', // Grounded session: what the turn spent and why it stopped
  'grounded/unused': '{count} unused candidates', // Grounded session: sources found but not cited
  'grounded/conflict-rules': '; rules: {rules}', // Grounded session: the rules behind a conflict decision
  'grounded/candidates': 'All retrieved candidates', // Grounded session: the list of every source found
  'grounded/cited': 'cited', // Grounded session: a source the answer cited
  'grounded/not-cited': 'unused', // Grounded session: a source the answer did not cite
  'grounded/check': 'Check progress', // Grounded session: reads a running session again
  'grounded/refresh-reason': 'Reason for refreshing', // Grounded session: label of the refresh reason
  'grounded/refresh': 'Refresh session', // Grounded session: refreshes the session's sources
  'grounded/history': 'Previous sessions', // Grounded session: the list of earlier sessions
  'grounded/history-row': '{at} · {disposition} · turn {turn}', // Grounded session: one earlier session
  'grounded/no-provenance': 'no dated provenance', // Grounded session: a source without dates
  'grounded/effective': 'effective {at}', // Grounded session: when a source takes effect
  'grounded/reviewed': 'reviewed {at}', // Grounded session: when a source was reviewed
  'grounded/published': 'published {at}', // Grounded session: when a source was published
  'grounded/expires': 'expires {at}', // Grounded session: when a source expires
  'grounded/provenance': 'provenance: {provenance}', // Grounded session: where a source's dates come from

  // ── research ────────────────────────────────────────────────────────────
  'research/title': 'Research', // Research: page heading
  'research/refresh': 'refresh', // Research: reloads the stored runs
  'research/intro': 'Stored runs and committed measurements. Eligibility is shown as recorded by the instrument.', // Research: what the page shows
  'research/empty': 'No research runs are stored.', // Research: no run is stored
  'research/no-records': 'No retained records.', // Research: an empty record table
  'research/unrecorded': 'unrecorded', // Research: a value the run did not record
  'research/cost': '{calls} calls · {tokens} tokens · {physical} executions · {ms} ms', // Research: what a run or step spent
  'research/close': 'close run', // Research: closes the open run
  'research/references': 'Record and report references', // Research: the list of record addresses
  'research/col-field': 'Field', // Research table column
  'research/col-record': 'Record', // Research table column
  'research/col-path': 'Path', // Research table column
  'research/col-project': 'Project', // Research table column
  'research/col-profile': 'Profile', // Research table column
  'research/col-state': 'State', // Research table column
  'research/col-stage': 'Stage', // Research table column
  'research/col-spend': 'Spend', // Research table column
  'research/col-identity': 'Identity', // Research table column
  'research/col-lesson-set': 'Lesson set', // Research table column
  'research/lineage': 'Retained lineage', // Research: heading over the run's diagram
  'research/states': 'States', // Research: table heading
  'research/col-revision': 'Revision', // Research table column
  'research/col-contract': 'Contract', // Research table column
  'research/col-plan': 'Plan', // Research table column
  'research/attempts': 'Attempts', // Research: table heading
  'research/col-stop': 'Stop reason', // Research table column
  'research/artifacts': 'Artifacts', // Research: table heading
  'research/col-admission': 'Admission', // Research table column
  'research/col-artifact': 'Artifact', // Research table column
  'research/col-verification': 'Verification', // Research table column
  'research/col-parents': 'Parents', // Research table column
  'research/branches': 'Branches', // Research: table heading
  'research/col-branch': 'Retained branch', // Research table column
  'research/timeline': 'Gate and intervention timeline', // Research: table heading
  'research/col-gate': 'Gate', // Research table column
  'research/col-actor': 'Actor', // Research table column
  'research/col-action': 'Action', // Research table column
  'research/col-classification': 'Classification', // Research table column
  'research/col-manifest': 'Reviewed manifest', // Research table column
  'research/substantive': 'substantive guidance', // Research: an intervention that guided the work
  'research/non-substantive': 'non-substantive', // Research: an intervention that did not
  'research/claims': 'Claims', // Research: table heading
  'research/col-claim': 'Claim', // Research table column
  'research/col-support': 'Support', // Research table column
  'research/col-observations': 'Observations', // Research table column
  'research/col-evidence': 'Evidence', // Research table column
  'research/failures': 'Verification failures', // Research: table heading
  'research/col-issues': 'Issues', // Research table column
  'research/injected': 'Injected lessons', // Research: table heading
  'research/col-activation': 'Activation', // Research table column
  'research/proposed': 'Proposed lessons', // Research: table heading
  'research/col-validation': 'Validation', // Research table column
  'research/col-origin': 'Origin', // Research table column
  'research/reproduction': 'Reproduction', // Research: heading over the commands that reproduce the run
  'research/execution': 'Recorded execution inputs', // Research: table heading
  'research/col-entrypoint': 'Entrypoint / program', // Research table column
  'research/col-seed': 'Seed', // Research table column
  'research/col-parameters': 'Parameters', // Research table column
  'research/frames': 'Run frames', // Research: table heading
  'research/col-sequence': 'Sequence', // Research table column
  'research/col-kind': 'Kind', // Research table column
  'research/col-frame': 'Stored frame', // Research table column
  'research/lessons': 'Lessons', // Research: table heading
  'research/col-corroboration': 'Corroboration', // Research table column
  'research/col-promotion': 'Promotion event', // Research table column
  'research/absent': 'absent', // Research: no corroboration is recorded
  'research/recorded': 'recorded', // Research: a corroboration is recorded
  'research/lesson': 'Retained lesson', // Research: heading over one lesson
  'research/validation-runs': 'Validation runs', // Research: heading
  'research/outcome-head': 'Stored outcome head', // Research: heading
  'research/ablation': 'Committed ablation report', // Research: heading over the committed report
  'research/report-of': 'Report {report} · Source {source}', // Research: the report and the file it was generated from (ids are drawn as code)
  'research/gates': 'Writeback eligible: {writeback} · Full auto eligible: {auto}', // Research: the report's two gates, as recorded
  'research/col-row': 'Row', // Research table column
  'research/col-scope': 'Scope', // Research table column
  'research/col-refusals': 'Refusals', // Research table column
  'research/col-pair': 'Pair', // Research table column
  'research/col-comparable': 'Comparable', // Research table column
  'research/col-delta': 'Delta', // Research table column
  'research/col-interval': 'Interval', // Research table column
  'research/col-losses': 'Losses', // Research table column
  'research/unavailable': 'unavailable', // Research: a value the report could not compute
  'research/audit': 'Independent artifact audit', // Research: table heading
  'research/col-run': 'Run', // Research table column
  'research/col-checked': 'Checked', // Research table column
  'research/col-resolved': 'Resolved', // Research table column
  'research/col-unresolved': 'Unresolved', // Research table column
  'research/col-fabricated': 'Fabricated', // Research table column
  'research/col-missing': 'Missing', // Research table column
  'research/col-disagreements': 'Disagreements', // Research table column
  'research/comparison': 'Recorded comparison', // Research: heading over one recorded pair
  'research/subscription-ended': 'The research frame subscription ended; refresh to reconnect.', // Research: the live frames stopped

  // ── the version check ───────────────────────────────────────────────────
  'version/mismatch': 'This page was built for desktop {client} and the server speaks {server}{accepting}. Reload to pick up the build this server ships.', // Shown when the page and the server are different builds
  'version/undeclared': 'an undeclared version', // In the mismatch sentence: the server named no version
  'version/accepting': ' (accepting {versions})', // In the mismatch sentence: the page versions the server accepts
  'version/no-answer': 'The desktop server did not answer the version check; continuing, and operations will report their own failures.', // The server did not answer the version check
  'version/foreign': 'The address answered something that is not this desktop contract; continuing, but nothing here will work against it.', // The address is not this desktop
  'version/refused': 'A host in front of the desktop server refused the version check; sign in or ask for access. Continuing, and operations will report their own refusals.', // A host in front of the server answered 401, 403 or 407
} as const;

export type DesktopMessageKey = keyof typeof desktopMessagesEn;
/** A language pack: any subset of the keys, each a template or a closure over the same parameters. */
export type DesktopCatalogue = Partial<Record<DesktopMessageKey, string | ((params: any) => string)>>;
