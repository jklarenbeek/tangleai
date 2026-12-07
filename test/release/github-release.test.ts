import assert from 'node:assert/strict';
import { it } from 'node:test';
import { plan } from '../../scripts/release/github-release.ts';

const digests = { version: '1.2.3', packages: [{ file: 'a-1.2.3.tgz', size: 3, sha256: 'aa' }, { file: 'b-1.2.3.tgz', size: 4, sha256: 'bb' }] };
const local = [
  { name: 'a-1.2.3.tgz', size: 3, sha256: 'aa' }, { name: 'b-1.2.3.tgz', size: 4, sha256: 'bb' },
  { name: 'artifacts.json', size: 9, sha256: 'cc' }, { name: 'verification.json', size: 9, sha256: 'dd' },
];

it('attaches every verified archive with its records to a new release', () => {
  assert.deepEqual(plan('1.2.3', digests, local, []), { upload: ['a-1.2.3.tgz', 'b-1.2.3.tgz', 'artifacts.json', 'verification.json'], kept: [] });
});

it('keeps what is attached with the same bytes and attaches only the rest', () => {
  assert.deepEqual(plan('1.2.3', digests, local, [{ name: 'a-1.2.3.tgz', digest: 'sha256:aa' }]),
    { upload: ['b-1.2.3.tgz', 'artifacts.json', 'verification.json'], kept: ['a-1.2.3.tgz'] });
});

it('never replaces an asset attached with other bytes', () => {
  assert.throws(() => plan('1.2.3', digests, local, [{ name: 'a-1.2.3.tgz', digest: 'sha256:ff' }]), /never replaced/);
});

it('refuses archives the tag does not record: a rebuild, a missing one, a stray one, another version', () => {
  assert.throws(() => plan('1.2.3', digests, local.map(f => f.name === 'b-1.2.3.tgz' ? { ...f, sha256: 'b2' } : f), []), /rebuild never reaches/);
  assert.throws(() => plan('1.2.3', digests, local.filter(f => f.name !== 'a-1.2.3.tgz'), []), /lacks a-1\.2\.3\.tgz/);
  assert.throws(() => plan('1.2.3', digests, [...local, { name: 'c-1.2.3.tgz', size: 1, sha256: 'ee' }], []), /do not list: c-1\.2\.3\.tgz/);
  assert.throws(() => plan('1.2.3', digests, local.filter(f => f.name !== 'verification.json'), []), /lacks verification\.json/);
  assert.throws(() => plan('1.2.4', digests, local, []), /names 1\.2\.3/);
});
