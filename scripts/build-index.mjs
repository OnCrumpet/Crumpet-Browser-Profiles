// Writes the two index files at the top of the repository (VERSIONING.md):
//
// - index.json, format 1, read by Crumpet Browser 0.5.0 and earlier: each
//   site's `profile.json` with the checksum of its file, plus the verified
//   sites. Its shape never changes, so those versions can always read it.
// - index-v2.json, format 2, read from 0.5.1: every file of every site's
//   folder that a version from 0.5.1 on is meant to use, each with the range
//   of versions it is for.
//
// Crumpet Browser downloads one of these, then the profiles it lists, and
// checks each against its checksum. With --check nothing is written: the
// script fails if either file is not what it would write, so a stale index
// cannot be merged.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { INDEXES, filesOf, rangeInV2, siteFolders } from './layout.mjs';

const root = new URL('..', import.meta.url).pathname;
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

const v1 = [];
const v2 = [];
for (const name of siteFolders(root)) {
  for (const f of filesOf(join(root, 'profiles', name))) {
    const path = `profiles/${name}/${f.file}`;
    const raw = readFileSync(join(root, path));
    const p = JSON.parse(raw.toString('utf8'));
    const about = { id: p.id, name: p.name, version: p.version, hosts: p.match.hosts };
    if (f.file === 'profile.json') v1.push({ ...about, path, sha256: sha256(raw) });
    const app = rangeInV2(f);
    if (app) v2.push({ ...about, app, path, sha256: sha256(raw) });
  }
}

const verified = JSON.parse(readFileSync(join(root, 'verified-sites.json'), 'utf8')).sites.map((s) => s.domain);
const outputs = [
  { file: 'index.json', index: { 'longboard-index': 1, profiles: v1, verifiedSites: verified } },
  { file: 'index-v2.json', index: { 'longboard-index': 2, profiles: v2, verifiedSites: verified } },
];

let stale = false;
for (const { file, index } of outputs) {
  const at = join(root, file);
  if (INDEXES.find((i) => i.file === file)?.frozen) {
    // Never written again: what it names must still be there, byte for byte.
    const frozen = JSON.parse(readFileSync(at, 'utf8'));
    for (const e of frozen.profiles) {
      const path = join(root, e.path);
      if (!existsSync(path) || sha256(readFileSync(path)) !== e.sha256) {
        console.error(`${file} is frozen, and ${e.path} has changed or gone. Put it back as it was.`);
        stale = true;
      }
    }
    if (!stale) console.log(`${file} is frozen, and every file it names is as it was.`);
    continue;
  }
  const text = `${JSON.stringify(index, null, 2)}\n`;
  const what = `${index.profiles.length} profile file(s), ${index.verifiedSites.length} verified site(s)`;
  if (process.argv.includes('--check')) {
    const current = existsSync(at) ? readFileSync(at, 'utf8') : '';
    if (current !== text) {
      console.error(`${file} is out of date. Run "npm run index" and commit the result.`);
      stale = true;
    } else console.log(`${file} is up to date: ${what}.`);
  } else {
    writeFileSync(at, text);
    console.log(`Wrote ${file}: ${what}.`);
  }
}
if (stale) process.exit(1);
