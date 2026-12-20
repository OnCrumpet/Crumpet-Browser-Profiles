// Which file of a site's folder each index lists, and for which versions of
// Crumpet Browser (VERSIONING.md). Shared by the index builder, the
// validator and the release check, so the three never disagree.
//
// A folder holds `profile.json` and, when a later version of Crumpet Browser
// can use something an older one cannot read, `profile-from-<version>.json`:
// the profile for that version and later. Each file is for the versions from
// its own up to the next file's, so the ranges never overlap.
import { readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The index files, oldest first. index.json is format 1 and is read by 0.5.0
 * and earlier: it lists only `profile.json` and must stay readable by them.
 * index-v2.json is format 2, read from 0.5.1, with a range of versions on
 * every entry. `frozen` is set once no supported release reads a file: it
 * is then never written again, and every file it names must keep its
 * checksum, so the copies that read it keep what they have (VERSIONING.md).
 */
export const INDEXES = [
  { file: 'index.json', frozen: false },
  { file: 'index-v2.json', frozen: false },
];
/** The first version that reads index-v2.json, and so the earliest a `profile-from-` file can start at. */
export const FIRST_V2 = [0, 5, 1];

export const VARIANT = /^profile-from-(\d{1,5})\.(\d{1,5})\.(\d{1,5})\.json$/;

export const versionText = (v) => v.join('.');
export const parseVersion = (text) => {
  const m = /^(\d{1,5})\.(\d{1,5})\.(\d{1,5})$/.exec(String(text));
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};
export const compare = (a, b) => {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
};

/**
 * The profile files of one site's folder, oldest first: `{ file, from, to }`,
 * where `from` is the first version the file is for (null: every version
 * before the next file) and `to` the first it is not for (null: no end).
 */
export function filesOf(folder) {
  const variants = readdirSync(folder)
    .map((name) => ({ name, m: VARIANT.exec(name) }))
    .filter((x) => x.m)
    .map((x) => ({ file: x.name, from: [Number(x.m[1]), Number(x.m[2]), Number(x.m[3])] }))
    .sort((a, b) => compare(a.from, b.from));
  const files = [];
  if (existsSync(join(folder, 'profile.json'))) files.push({ file: 'profile.json', from: null });
  files.push(...variants);
  return files.map((f, i) => ({ ...f, to: files[i + 1]?.from ?? null }));
}

/** The site folders under profiles/, sorted. */
export function siteFolders(root) {
  const dir = join(root, 'profiles');
  return readdirSync(dir)
    .sort()
    .filter((name) => statSync(join(dir, name)).isDirectory());
}

/**
 * The range a file has in index-v2.json, as text: its own range cut to the
 * versions that read that index. Null when nothing is left, so the file is
 * not listed there.
 */
export function rangeInV2({ from, to }) {
  const low = from && compare(from, FIRST_V2) > 0 ? from : FIRST_V2;
  if (to && compare(to, low) <= 0) return null;
  return to ? `>=${versionText(low)} <${versionText(to)}` : `>=${versionText(low)}`;
}
