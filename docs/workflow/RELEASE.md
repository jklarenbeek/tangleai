# Shipping Tangle

Tangle uses Changesets with one fixed group of public libraries. Every
workspace shares the release version, beginning at `0.20.0`; the private root,
applications and benchmark are never published. `release.config.json` is the
explicit publication inventory and dependency order. The major version remains
zero until an intentional, reviewed policy change enables a stable public API.

## Prepare before pushing

Documentation-only branch pushes can retain the current version. The shared
push policy allows only `README.md`, Markdown under `docs/`, PDFs under
`docs/refs/`, and PNG/JPEG/GIF/WebP images under `docs/`. Every changed path
must qualify, including both sides of a rename. Executable files, symlinks,
package documentation, changelogs, machine-readable receipts, patches, source,
toolchain/configuration files and release records require the full release flow.

For documentation-only work, commit the reviewed change after `npm run check`
passes, then use ordinary `git push`. The hook still requires a clean tree and
the current commit. It compares main with the actual remote main SHA supplied
by Git; topic branches compare their complete diff against `origin/main`.
Missing history, non-fast-forward history and empty diffs do not qualify.
CI uses the same policy, runs `npm run check` and builds Pages, and skips
release preparation/verification, packed consumers, the standalone binary and
release instruments. Pages deployment still waits for successful CI.

The exception never applies to tags or npm publication, and does not alter
release fingerprints or existing receipts. Publish from the verified release
commit; documentation commits after it do not become new package artifacts.
Any push containing code or toolchain changes follows the versioned flow below.

During a campaign, commit each implemented and green work order locally under
[CONVENTIONS.md §5](CONVENTIONS.md#5-work-order-commits-and-campaign-close-out).
These checkpoints retain the current development version and stay local. Run
the versioned release protocol below only after the complete campaign passes
its acceptance checks, final measurements, documentation and health review.
The release commit follows the work-order commits and the final push includes
them together. Authorization to close out when the campaign is complete covers
this sequence; npm publication remains a separate manual author action.

The checkout consumes Jaren as candidate artifacts: tarballs packed from the
committed `vendor/jarenjs` source, which npm does not serve. The active
`jaren/foundations.json` records each tarball's hashes,
member inventory and dependency edges, so `npm ci --ignore-scripts` requires the
bootstrap below first. Publication refuses candidate foundations; registry mode returns once the same
Jaren release is published and the lock is moved onto its registry archives.

Use the Node version in `.nvmrc`, npm from the root `packageManager`, and Bun from
`release.config.json`. CI reads those same pins. In candidate foundation mode,
initialize `vendor/jarenjs` and run `node scripts/jaren-artifacts.ts --bootstrap`
with the Node/npm pins in `jaren/foundations.json`, then
restore Tangle's toolchain before `npm ci --ignore-scripts`. CI performs these
steps in the same order, including its minimum-Node job. The source
patch is applied only in a disposable build checkout; no installed package is
patched. When the source state is `committed`, the gitlink names that exact
revision and the patch must be empty; bootstrap builds the commit directly.
Candidate artifact mode still means unpublished local tarballs, even when their
source is committed. In registry mode, install directly with `npm ci --ignore-scripts`.
Install the local
push check with `npm run release:install-hook`. Existing custom hooks are
preserved and require explicit integration.

An operator request for closeout includes committing the verified version,
creating its annotated tag and pushing both `main` and the tag to `origin`.
No separate tag/push approval is needed. An explicit local-only request ends
at the verified local commit. `release:prepare` by itself only prepares files;
it does not authorize or perform a Git release. npm publication remains a
separate manual author action.

1. Finish the change and update its documentation and relevant measurements.
2. Write a `.changeset/<name>.md` file recording the reason plus patch or minor
   impact (front matter `"@tangleai/<pkg>": patch|minor`, then the summary; see
   `.changeset/README.md`).
   Compatible fixes use patch. Features use minor. Breaking development changes
   use minor with migration notes. A major changeset is refused. Multiple records
   combine into one release at their highest impact.
   Two things consumers cannot see from the code are always named in the notes.
   When the desktop's English texts changed, the `@tangleai/os` changeset ends with the list that
   `node scripts/os-message-changes.ts` prints: hosts that carry their own catalogue translate from it.
   A changeset whose change asks something of a host says so in one sentence that starts
   `**What a host does:**` (or "nothing"): `release:prepare` copies that sentence into
   `releases/<version>.host.json`, the release's host notes as data (see below).
   When a file that consumers' vendor scripts read moves or is renamed (`jaren/foundations.json`,
   `releases/os/*`, a release record), that is a breaking change: name the old and new paths.
3. Run `npm run release:prepare`. Changesets calculates public versions and
   changelogs. It also writes `releases/<version>.host.json`
   ([`host-notes.ts`](../../scripts/release/host-notes.ts)): first a one-line
   `summary` (whether a host on the base release has a reason to move, and the
   Jaren the release stands on), then whether any published
   source changed since the base release, the Jaren versions before and after, per
   package the export subpaths added or removed, the English text keys added,
   changed or removed in `@tangleai/os` and `@tangleai/assistant`, the theme tokens
   added or removed, the members added, changed or removed in what a host passes
   or receives (`createKernel`, `mountDesktop`, a shipped module's context,
   `connectToOs` and its connection), whether every shipped language pack carries
   each new key, the store formats a changeset declares (`**Store:** <store> <from>
   → <to>`, "one way" when an older release can no longer open it), the Node and
   npm range that packs identical archives, and each changeset's host sentence. A
   suite's pin move reads it instead of the notes' prose. The wrapper synchronizes the root, private versions, every internal
   reference and the lockfile. Every workspace, public or private, depends on the
   others at the exact suite version, so one install never mixes two releases.
4. Review the generated change. If fixes are needed before committing, apply them
   and run `npm run release:prepare -- --refresh`. This refreshes the reviewed
   input fingerprint without advancing the version again. New changesets require
   a new plan; a tagged release or one accepted on main cannot be refreshed in place.
   Reviewed local fixes before the main push can retain the prepared version.
   Check the versioned inputs before rebuilding packages. The release suite
   reads both the evolution experiment and the research lifecycle fixture.
   Run `npm run benchmark:evolve -- --check` and
   `node --test test/research/replicate.test.ts` on the prepared version.
   If only the version or foundation changed, regenerate the affected records
   and inspect the changed hashes. For evolution run `npm run benchmark:evolve`.
   For research run `node benchmark/scripts/research-fixtures.ts` followed by
   `npm run benchmark:research` and `npm run benchmark:research:handoff`.
   Investigate changes in behavior independently. Recheck the affected cases,
   refresh the preparation and rebuild the archives before closeout.
5. Run `npm run release:closeout -- --message "Fix the affected behavior" --push`.
   The command runs `release:verify`, checks the diff and asset stub, and commits
   the complete versioned change as Joham directly on `main`, then pushes it.
   With `--push`, closeout fetches main, requires a fast-forward and checks
   version advancement before committing. It creates no pull request.
6. Create or verify the annotated tag for the committed version, then push that
   exact tag. The current helper does not tag; these commands complete closeout:

   ```sh
   node scripts/release/tag.ts
   release_tag="v$(node -p 'require("./package.json").version')"
   git push origin "refs/tags/$release_tag"
   ```

   Execute each command only after the previous one exits 0. The tag helper
   requires a clean, prepared release, uses Joham's identity, and refuses an
   existing lightweight tag or a tag pointing at a different commit. `main`
   is pushed first because the pre-push hook requires the tag's commit to
   already be on `origin/main`. Push only this version's tag, never `--tags`.
7. Verify the remote refs and local state:

   ```sh
   git rev-parse HEAD
   git ls-remote origin refs/heads/main "refs/tags/$release_tag" "refs/tags/$release_tag^{}"
   git status --porcelain
   ```

   Remote `main` and the peeled tag (`^{}`) must both identify the release
   commit; the tag object itself has its own hash. The working tree must be
   clean. Report any remote advancement or incomplete push explicitly instead
   of claiming matching refs. CI independently rejects stale versions,
   dependency/lock drift, modified inputs and failed consumers before Pages
   deployment. A successful push is not a completed CI or deployment result.

8. Attach the archives to the tag's GitHub release (npm publishing is not
   available; hosts install by address with the hash in their lock file):

   ```sh
   node scripts/release/github-release.ts --dry-run
   node scripts/release/github-release.ts
   ```

   It attaches every `.tgz` in `dist/release` with `artifacts.json` and
   `verification.json`, only when each archive matches the tag's own
   `releases/digests.json`, so a rebuild never reaches a release. The release's
   first line is the host notes' `summary`. An attached asset is never replaced
   or removed: a rerun skips what is there with the same bytes and refuses one
   with other bytes. A wrong archive gets a new version.

For an explicit **local-only closeout**, run step 5 without `--push`, skip
steps 6–8, and verify the local commit and clean tree. Local-only is an operator
choice expressed through this sequence; the current CLI has no `--local-only`
flag. A later request to finish the Git release resumes the push/tag steps at
the existing verified commit, without creating another release.

Except for the documentation-only branch changes above, the pre-push hook
requires the prepared version and a complete gate receipt for the exact source
and tarballs. The main ruleset prevents deletion and force
pushes; it deliberately has no PR or pre-push GitHub status requirement. Local
hooks can be bypassed, so CI remains the deployment backstop rather than a
main-branch admission gate. Keep the hook enabled throughout closeout.

For example, a patch after `0.20.0` produces `0.20.1`; a minor produces `0.21.0`.
A change to one library still advances every public package. Neither root
version edits alone nor a later automatic release PR on `main` satisfy this
protocol: the version must already be in the release commit.

An already committed local release may be followed by another release before
either is pushed. Preparation uses the commit carrying that prior release record
as its version base and retains the current HEAD as its preparation commit.
Ordinary draft commits with no version change still use remote main as their
base. A version edit without a committed release record cannot establish a base.

The starting version override, `release:prepare -- --initial`, is restricted to
the configured initial commit and old version. It establishes exactly `0.20.0`.
Ordinary releases must use the version computed from their Changesets records.

## Verify the published distribution

`npm run release:verify` runs the source gate with the release suite, release-record
checks, package build, packed consumers and Pages build.

**The release suite and the long-running set.** `npm test` runs every test file
except the long-running set: `test/benchmark/**`, which reproduces committed
measurements, and `test/trading/recovery*.test.ts`, which qualifies crash
recovery in six files of every sixth probe each. A measurement records the source it measured, so it goes stale
whenever that source moves (every Jaren pin and version bump) until the long
regeneration measures it again; it reports evidence, it does not decide a
release. `npm run test:long` runs that set alone and `npm run test:all` runs
both; CI runs it as the `long-running` job, which never blocks `release-ready`.
Read its failures before a regeneration: a stale receipt names its source,
anything else is a defect. A report that embeds another report's SHA-256 must be
regenerated after that report. The place and configuration conformance reports
embed the LoCoMo recall and QA reports' hashes, and the place report's source list
does not name them, so run `benchmark:place` and `benchmark:config` after the
LoCoMo reports. `release:build` emits ESM JavaScript and
TypeScript declarations into a staging directory, preserves public subpaths,
copies JSON schemas and compiled content artifacts, and creates the configured tarballs with package documentation,
license and changelog. Every package-owned Markdown guide must appear in npm's
actual archive inventory; a missing guide fails the build. Installed temporal
consumers also read the guide linked by the memory README. Workspace manifests continue to serve TypeScript during
development. Their lifecycle guards refuse direct source publication.

`release:build` also writes `releases/digests.json`: the version, the input hash
and every tarball's file name, size, SHA-256 and integrity. Committed with the
release, it lets anyone who builds the tag compare their bytes with the
release's, after CI's artifact has expired; `release:test` proves it equals the
fresh build.

`release:build` also writes the desktop package into the tree:
`releases/os/tangleai-os-<version>.tgz`, the one-file module side
`releases/os/tangle-os-module.js` and `releases/os/manifest.json`. Applications
that pull this repository in as a submodule depend on those files without a
registry. They are built from the release inputs, so the input hash leaves
them out; commit them with the release. `release:test` first proves they equal
a fresh build (`node scripts/release/os-artifacts.ts --check` after a build),
then installs the desktop tarball with only the Jaren tarballs and joins a
desktop under Node and Bun, through the package and through the single file.

`release:test` installs the tarballs in a temporary external project. It exercises
all declared exports in Node and Bun, schema imports, cited memory validation,
SQLite persistence and HTML extraction. A TypeScript consumer checks declarations
with `skipLibCheck: false`; a browser bundle exercises the supported core, memory
and pipeline surface. JSON import attributes are preserved in emitted declarations.
The active CI gate runs on Linux, with a separate minimum-supported Node 24
consumer job. Windows build and test jobs are disabled to control runtime and
CI cost. The [saved workflow](archives/ci-with-windows.yml) preserves the exact
configuration from before their removal; see the [restoration notes](archives/README.md)
when preparing the future 1.0.0 release. It is outside `.github/workflows/` and
cannot run as a GitHub Actions workflow. Current green CI does not qualify
Windows execution. Keep the portable runtime and cleanup behavior below intact.
Development prompt discovery normalizes native path separators before excluding
unsupported packs or selecting stage schemas. Artifact generation and GMPL
source receipts share that inventory; benchmark manifests hash canonical
repository paths independently of the host filesystem separator. Ownership
checks decode file URLs before reading native paths. The Node verification
parent uses `scripts/runtime-fixture.ts` to give each temporal backend, backup,
installed temporal/GMPL and native migration child its own temporary directory
through `TANGLE_FIXTURE_DIRECTORY`. The child closes its databases; the parent
waits for process exit before removing the directory, including failure and
timeout paths. Bounded filesystem retries tolerate transient Windows locks;
persistent cleanup errors remain gate failures. Lifetime tests verify late child
writes, Unicode paths, actual temporal disk reopen and final directory absence.
The temporal example also accepts an explicit database path for this installed
qualification; its standalone CLI keeps the temporary demonstration default.

The publisher requires these exact verified tarballs. A modified archive or stale
verification receipt is refused. Generated files remain uncommitted; the tracked
release record binds versions and release intent to a fingerprint of the source,
configuration, documentation, lockfile and submodule identities.

## Publish manually

Publishing npm packages is a manual author action. From the clean committed
release checkout, using the pinned Node/npm and Bun toolchains, run:

```sh
npm run publish -- --dry-run  # verify and inspect; no tag or upload
npm run publish              # verify artifacts/tag, upload and verify installation
```

The author authenticates to npm locally (for example with `npm login`) and must
have publish access to the `@tangleai` scope. npm may request account confirmation
or 2FA. The command uses the existing authenticated npm configuration; it does
not require GitHub Actions, OIDC or a special first-version bootstrap. Do not run
`npm publish --workspaces`: source workspaces are not the tested distributions.

The command checks the release record and clean tree first. It reuses a complete
gate only when both the source fingerprint and artifact commit match the current
HEAD; otherwise it runs `release:verify` to build and test the final committed
revision. Closeout verifies before committing, so the first publication check
normally rebuilds to bind its artifacts to that new commit. No version bump is
needed for this rebuild.

It preflights every public package, creates or verifies the exact annotated
local tag, publishes the tested archives in dependency order, then runs the
registry installation and consumer gate. It never publishes private workspaces
or pushes Git refs. A dry run may rebuild ignored artifacts but creates no tag
and uploads nothing. Published versions with matching bytes are skipped; an
existing version with different bytes or a newer `latest` is refused.

`npm run release:publish` remains the lower-level read-only preflight; it expects
already verified artifacts. `npm run release:publish -- --execute` only uploads
already verified, tagged artifacts from a clean local checkout. Prefer the
complete `npm run publish` workflow, including its registry verification.

### Changed release inputs

The fingerprint includes tracked examples and documentation, including
`.env.example`. A restored edit changes the working-tree fingerprint even when
the committed release is valid. Check `git status --short` before publishing.
If those edits belong to the release, review them and follow the existing
prepare/refresh and closeout protocol. If they are separate work, stash just
those paths or publish from a clean checkout of the release commit; restore the
edits afterward. Do not refresh a release merely to bypass unrelated changes.

For a checkout whose only separate edit is `.env.example`:

```sh
git stash push -m "Keep env example edits outside publication" -- .env.example
npm run publish
# After the command finishes (including failure), restore that saved entry:
git stash pop
```

Select the saved entry explicitly if other stashes were created in between.
Ignored `.env` credentials are not release inputs and are not copied into npm
archives. No workflow should stash, commit or discard the author's edits silently.

Candidate foundation mode still refuses publication. Publish and verify the
AI-free Jaren closure first, then switch Tangle's exact dependencies, source pin
and lock to that registry release and repeat the consumer gate. A Git tag or
local tarball does not establish npm availability.

An accepted upload can remain unavailable while npm scans it. The publisher
uploads the suite in dependency order, recording accepted uploads, then
`release:verify-registry` polls both full and install indexes for up to 20 minutes.
It checks versions, tarball integrity and `latest` in both formats before an
external consumer install. Matching upload receipts alone do not establish an
installable release. A longer npm hold fails with the unavailable package names;
retry at the same commit without changing the artifacts.

## Push and deploy

Pushing `main` runs `.github/workflows/release.yml`: CI verifies the prepared
release, packed consumers and instruments, then Pages independently builds,
deploys and verifies the accepted commit. CI does not publish npm packages,
create release tags or complete a GitHub package release. Publication remains
the author's separate local command. The closeout sequence above creates and
pushes the annotated version tag by default; the publication command verifies
that local tag (or creates it when absent) and does not push Git refs.

Pages builds local Tangle source with its recorded Jaren foundation mode. It
refuses published Tangle dependencies or Jaren source links. Its `build.json`
must identify the expected version, commit, complete package set and dependency
sources. Website deployment requires no npm publication or publishing credentials,
and a deployed website is not proof of package publication.

The website labels historical benchmarks with the version that produced them.
A version bump never rewrites old measurements to imply a fresh run.

## Recover without inventing a new release

Git closeout spans separate operations. A failed gate stops before commit,
tagging and pushing. If the local commit exists but a push failed, retain the
commit, inspect the remote refs, and retry only the missing steps after checking
the release and complete gate again. For a local-only release, fetch `origin/main`
and confirm it is an ancestor of HEAD before resuming. Push `main`, create or
verify the exact annotated tag, push that tag, and confirm both remote refs as
above. If `main` was pushed and tagging or the tag push failed, resume at that
step. Do not rerun closeout to create a duplicate commit, bypass a failed hook,
force-push, replace a tag, or advance the version solely to retry a transport
failure. A conflicting remote tag or divergent main requires reconciliation;
report the incomplete release until it is resolved.

A failed preparation restores its manifest, lockfile, changelog and changeset
writes. If the process was killed before cleanup, `release:prepare -- --recover`
restores its saved preparation snapshot; inspect current edits first. An identical
successful preparation is a no-op when rerun.

npm publication is not atomic across packages. Preflight checks the whole set
before the first publish, and a receipt records each accepted package. If a later
publish fails, rerun `npm run publish` at the same commit. Matching existing
versions are verified and skipped; missing ones are published in dependency order.
A version already present with different bytes is refused. Published defects need
a new patch version; never retag or overwrite a released artifact. Moving `latest`
backwards is refused.

Local artifacts and partial publication receipts remain in `dist/release/` after
failure. CI separately retains its verified distribution artifacts. An incomplete
npm publication does not block Pages. A failed Pages deployment can be retried
with the same checked source identity. Retries do not advance package versions.

This policy currently accepts numeric development releases on `latest`. A separate
prerelease channel or a future major release requires an explicit policy change;
raw Changesets prerelease mode is refused rather than silently bypassing the
shared version and verification rules.
