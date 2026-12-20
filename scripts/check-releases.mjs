// Checks both index files with the real code of every supported release of
// Crumpet Browser (releases.json; VERSIONING.md). For each release it takes
// that release's own `src/shared` at its tag, finds which index the release
// reads (from its own catalogue address), reads that index with the
// release's own parser, chooses entries as the release does, and validates
// each chosen profile with the release's own validator. It fails when a
// release would refuse any profile its index promises it, or when an index
// has no supported release reading it.
//
//   node scripts/check-releases.mjs
//       the releases in releases.json, fetched from GitHub
//   CRUMPET_BROWSER_REPO=~/src/Crumpet-Browser node scripts/check-releases.mjs
//       the same, from a clone already on this machine
//   node scripts/check-releases.mjs --release v0.4.4 --release dir:../Crumpet-Browser@0.5.1
//       other releases instead: a ref, or a working folder ("dir:"),
//       optionally checked as the version after "@" (a branch not yet
//       released still says the last release's version)
//
// Needs Node 24 or newer, which runs TypeScript as it is.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { INDEXES } from './layout.mjs';

const root = new URL('..', import.meta.url).pathname;
const cache = join(root, '.cache', 'releases');
const REMOTE = 'https://github.com/OnCrumpet/Crumpet-Browser.git';

// The browser's sources import each other without a file extension, as its bundler allows.
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (err) {
      if (specifier.startsWith('.') && !/\.[a-z]+$/.test(specifier)) return next(`${specifier}.ts`, context);
      throw err;
    }
  },
});

const git = (args, opts = {}) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });

/** A bare copy of the browser's repository, or the clone CRUMPET_BROWSER_REPO names. */
function repository() {
  if (process.env.CRUMPET_BROWSER_REPO) return { gitDir: git(['-C', process.env.CRUMPET_BROWSER_REPO, 'rev-parse', '--absolute-git-dir']).trim() };
  const bare = join(root, '.cache', 'browser.git');
  if (!existsSync(bare)) git(['clone', '--quiet', '--bare', '--filter=blob:none', REMOTE, bare]);
  else git(['--git-dir', bare, 'fetch', '--quiet', '--tags', '--force', 'origin', '+refs/heads/*:refs/heads/*']);
  return { gitDir: bare };
}

/** A folder holding the release's `src/shared` and `package.json`, and its version. */
function obtain(spec) {
  const [where, as] = spec.split('@');
  let dir;
  let label;
  if (where.startsWith('dir:')) {
    const from = resolve(where.slice(4));
    label = `${basename(from)} (working folder)`;
    dir = join(cache, `dir-${createHash('sha256').update(from).digest('hex').slice(0, 12)}`);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    cpSync(join(from, 'src', 'shared'), join(dir, 'src', 'shared'), { recursive: true });
    cpSync(join(from, 'package.json'), join(dir, 'package.json'));
  } else {
    const { gitDir } = repo();
    const commit = git(['--git-dir', gitDir, 'rev-parse', '--verify', `${where}^{commit}`]).trim();
    label = `${where} (${commit.slice(0, 7)})`;
    dir = join(cache, commit);
    if (!existsSync(join(dir, 'package.json'))) {
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });
      const tar = execFileSync('git', ['--git-dir', gitDir, 'archive', '--format=tar', commit, 'src/shared', 'package.json']);
      execFileSync('tar', ['-x', '-C', dir], { input: tar });
    }
  }
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  // The sources are ES modules; the browser's own package.json does not say so, its bundler does not need it to.
  writeFileSync(join(dir, 'src', 'package.json'), '{"type":"module"}\n');
  return { dir, label, version: as ?? pkg.version };
}
let repoCache = null;
const repo = () => (repoCache ??= repository());

const args = process.argv.slice(2);
const given = args.flatMap((a, i) => (a === '--release' ? [args[i + 1]] : []));
const specs = given.length ? given : JSON.parse(readFileSync(join(root, 'releases.json'), 'utf8')).releases;

const problems = [];
const readersOf = new Map(INDEXES.map((i) => [i.file, []]));
for (const spec of specs) {
  let release;
  try {
    release = obtain(spec);
  } catch (err) {
    problems.push(`${spec}: could not get its code (${String(err.stderr ?? err.message).trim().split('\n')[0]})`);
    continue;
  }
  const shared = (name) => import(pathToFileURL(join(release.dir, 'src', 'shared', `${name}.ts`)).href);
  const catalogue = await shared('catalogue');
  const { validateProfile } = await shared('profile');
  const reads = basename(new URL(catalogue.DEFAULT_INDEX_URL).pathname);
  const who = `${release.label}, as ${release.version}, reading ${reads}`;
  if (!readersOf.has(reads)) {
    problems.push(`${who}: this repository publishes no such index`);
    continue;
  }
  readersOf.get(reads).push(release.label);
  const raw = JSON.parse(readFileSync(join(root, reads), 'utf8'));
  const index = catalogue.parseIndex(raw);
  if (!index) {
    problems.push(`${who}: refuses the whole index`);
    continue;
  }
  // Every entry must survive the release's own reading: one it drops as malformed is a promise broken silently.
  const key = (e) => `${e.id} ${e.version} ${e.path}`;
  const kept = new Set(index.profiles.map(key));
  for (const e of raw.profiles) if (!kept.has(key(e))) problems.push(`${who}: drops the entry for ${e.path} as one it cannot read`);
  if (index.verifiedSites.length !== new Set(raw.verifiedSites).size) problems.push(`${who}: drops some of the verified sites`);
  // A release with ranges chooses one entry per profile; an older one takes them all.
  const taken = catalogue.entriesFor ? catalogue.entriesFor(index, release.version).take : index.profiles;
  // Nothing taken from a full index checks nothing: most likely a branch that still says the last release's version.
  if (taken.length === 0 && index.profiles.length > 0)
    problems.push(`${who}: takes none of the ${index.profiles.length} entries, so nothing was checked (give its version with @)`);
  for (const e of taken) {
    const file = join(root, e.path);
    if (!existsSync(file)) {
      problems.push(`${who}: ${e.path} is listed but does not exist`);
      continue;
    }
    const bytes = readFileSync(file);
    if (createHash('sha256').update(bytes).digest('hex') !== e.sha256) problems.push(`${who}: ${e.path} does not match its checksum`);
    // Strict, as the release reads a profile at its strictest: nothing a promised profile says may be left out.
    const { profile, problems: why } = validateProfile(JSON.parse(bytes.toString('utf8')));
    if (!profile) problems.push(`${who}: refuses ${e.path} (${why.slice(0, 3).join('; ')})`);
    else if (profile.id !== e.id) problems.push(`${who}: ${e.path} has id "${profile.id}", the index says "${e.id}"`);
  }
  console.log(`${who}: ${taken.length} profile(s) read`);
}
for (const [file, readers] of readersOf)
  if (readers.length === 0 && !INDEXES.find((i) => i.file === file)?.frozen) problems.push(`${file}: no release checked here reads it, so nothing it promises was checked`);

if (problems.length) {
  console.error(problems.map((p) => `  - ${p}`).join('\n'));
  console.error(`\n${problems.length} problem(s).`);
  process.exit(1);
}
console.log('Every release reads every profile its index promises it.');
