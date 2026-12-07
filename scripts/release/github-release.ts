/**
 * Attach a pushed release's archives to its GitHub release: every `.tgz` in
 * `dist/release`, its `artifacts.json` and `verification.json`, exactly as the
 * release route built and verified them. Each archive must match the tag's own
 * `releases/digests.json` (size and sha256), so a rebuild never reaches a
 * release. An asset already attached is never replaced or removed: a name that
 * is there is skipped when its digest matches and refused when it differs (a
 * wrong archive gets a new version). The release's first line is the host
 * notes' summary.
 *
 *   node scripts/release/github-release.ts [--dry-run]
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT, git, isMain, sha256 } from './common.ts';

type Digests = { version: string, packages: Array<{ file: string, size: number, sha256: string }> };
type Local = { name: string, sha256: string, size: number };
type Remote = { name: string, digest?: string | null };

/** What to upload, from the tag's digests, the local files and the assets already attached; throws on any mismatch. */
export function plan(version: string, digests: Digests, local: Local[], remote: Remote[]): { upload: string[], kept: string[] } {
  assert.equal(digests.version, version, `releases/digests.json at v${version} names ${digests.version}`);
  const byName = new Map(local.map(file => [file.name, file]));
  for (const expected of digests.packages) {
    const file = byName.get(expected.file);
    assert.ok(file, `dist/release lacks ${expected.file}`);
    assert.equal(file.size, expected.size, `${expected.file} differs in size from the tag's digests: a rebuild never reaches a release`);
    assert.equal(file.sha256, expected.sha256, `${expected.file} differs from the tag's digests: a rebuild never reaches a release`);
  }
  const archives = local.filter(file => file.name.endsWith('.tgz')).map(file => file.name);
  const stray = archives.filter(name => !digests.packages.some(p => p.file === name));
  assert.deepEqual(stray, [], `dist/release holds archives the tag's digests do not list: ${stray.join(', ')}`);
  for (const name of ['artifacts.json', 'verification.json']) assert.ok(byName.has(name), `dist/release lacks ${name}`);
  const upload: string[] = [], kept: string[] = [];
  for (const file of local) {
    const there = remote.find(asset => asset.name === file.name);
    if (!there) { upload.push(file.name); continue; }
    // an attached asset stays: one with the same bytes is kept, one with others is a refusal, never a replacement
    if (there.digest) assert.equal(there.digest, `sha256:${file.sha256}`, `${file.name} is attached with other bytes; an asset is never replaced`);
    kept.push(file.name);
  }
  return { upload, kept };
}

if (isMain(import.meta.url)) {
  const dry = process.argv.includes('--dry-run');
  const version = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')).version as string;
  const tag = `v${version}`;
  // the tag must be on origin: a release names a pushed commit
  assert.ok(git(ROOT, 'ls-remote', 'origin', `refs/tags/${tag}`), `${tag} is not on origin; push it first`);
  const digests = JSON.parse(git(ROOT, 'show', `${tag}:releases/digests.json`)) as Digests;
  const directory = resolve(ROOT, 'dist/release');
  const local = readdirSync(directory).filter(name => name.endsWith('.tgz') || name === 'artifacts.json' || name === 'verification.json').sort()
    .map(name => { const bytes = readFileSync(resolve(directory, name)); return { name, size: bytes.length, sha256: sha256(bytes) }; });
  const gh = (...args: string[]) => execFileSync('gh', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  let remote: Remote[] = [], exists = true;
  try { remote = JSON.parse(gh('release', 'view', tag, '--json', 'assets')).assets.map((a: any) => ({ name: a.name, digest: a.digest ?? null })); }
  catch { exists = false; }
  const { upload, kept } = plan(version, digests, local, remote);
  const notesPath = resolve(ROOT, `releases/${version}.host.json`);
  const summary = existsSync(notesPath) ? JSON.parse(readFileSync(notesPath, 'utf8')).summary ?? '' : '';
  const body = `${summary}\n\nThe archives are the release route's own (\`npm run release:build\` + \`release:test\`), byte-identical to \`releases/digests.json\` in this tag; \`artifacts.json\` lists each one's integrity. Install by address with the hash in the lock file. Assets are never replaced: a wrong archive gets a new version.`.trim();
  console.log(`${tag}: ${upload.length} to attach, ${kept.length} already attached${exists ? '' : ' (new release)'}`);
  if (dry || !upload.length) process.exit(0);
  const paths = upload.map(name => resolve(directory, name));
  if (!exists) gh('release', 'create', tag, '--verify-tag', '--title', `Tangle ${version}`, '--notes', body, ...paths);
  else gh('release', 'upload', tag, ...paths);
  console.log(`${tag}: attached ${upload.length}`);
}
