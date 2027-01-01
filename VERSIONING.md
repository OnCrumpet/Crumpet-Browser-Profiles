# Versions

Every copy of Crumpet Browser reads this catalogue, and not every copy is the
newest: the tar.gz and the Flatpak do not update themselves. This page says
how to change a profile so that each version gets one it can read. Why it
works this way, and what Crumpet Browser does with a profile it cannot read,
is in Crumpet Browser's
[docs/VERSIONING.md](https://github.com/OnCrumpet/Crumpet-Browser/blob/main/docs/VERSIONING.md).

## The two indexes

| File | Read by | Lists |
|---|---|---|
| `index.json` | Crumpet Browser 0.5.0 and earlier | Each site's `profile.json`. Its shape never changes |
| `index-v2.json` | Crumpet Browser 0.5.1 and later | Every profile file for a version from 0.5.1 on, each with `"app"`, the range of versions it is for |

Both are written by `npm run index`; never edit them by hand.

## Which file to edit

A site's folder holds `profile.json`, and may hold
`profile-from-<version>.json` files: the profile for that version of Crumpet
Browser and later. Each file is for the versions from its own up to the next
file's, so the ranges never overlap. For YouTube today:

| File | Profile version | In `index.json` | In `index-v2.json` |
|---|---|---|---|
| `profiles/youtube.com/profile.json` | 1.2.0 | yes | no (every version that reads it has a later file) |
| `profiles/youtube.com/profile-from-0.5.1.json` | 1.3.0 | no | `"app": ">=0.5.1"` |

- **A change every supported version can read** (a selector, a value they
  all know): edit the newest file of the folder. If that is `profile.json`,
  every version gets it.
- **A change only newer versions can read** (a key or value added to the
  format in a later release): copy the newest file to
  `profile-from-<the first version that reads it>.json`, raise its
  `version`, and make the change there. The older file stays as it is, for
  the older versions. A `profile-from-` file cannot start before 0.5.1, the
  first version that reads `index-v2.json`; everything older reads
  `profile.json`.
- **Withdrawing a profile:** delete the folder. Copies from 0.5.1 on remove
  a profile the index no longer lists; a profile they merely cannot read
  they keep as they had it.

All files of a folder are versions of one profile: the same `id`, each
`version` later than the one before, the one `outline.txt` and `NOTES.md`.
Say in `NOTES.md` which file needs which version and why.

## The checks

```
npm run index            # writes both indexes
npm run check            # every file against the newest format, and the indexes up to date
npm run check:releases   # both indexes with the real code of every supported release
```

`check:releases` takes each release listed in `releases.json` from the
Crumpet Browser repository at its tag, sees which index that release reads
(from its own code), reads the index with that release's own parser,
chooses entries as it does, and validates each chosen profile with that
release's own validator. It fails if any release would refuse a profile its
index promises it, or if an index has no supported release reading it. It
needs Node 24 or newer and a network connection the first time (it keeps a
copy of the browser's repository in `.cache/`, which is not committed).

To use a clone of Crumpet Browser already on the machine, or a branch not
yet released:

```
CRUMPET_BROWSER_REPO=~/src/Crumpet-Browser npm run check:releases
node scripts/check-releases.mjs --release v0.4.4 --release dir:../Crumpet-Browser@0.5.1
```

`dir:` reads a working folder as it is; `@0.5.1` checks it as that version,
since a branch says the version of the last release until it is released.

## Support window

The newest two minor versions of Crumpet Browser get profile updates (today
0.7 and 0.6). `releases.json` lists, for each, its newest release and its
last release before a change in which index it reads, plus Crumpet
Browser's `main`: today `v0.6.2`, `v0.7.0` and `main`. `v0.4.4`, `v0.5.0` and
`v0.5.3` are outside that window and still listed, until it is decided to take
0.4 and 0.5 out.

- **When a release is tagged,** add it to `releases.json`. It takes the place
  of the one before it in the same minor version, unless that one is the last
  before a change of index.
- **When a minor version leaves the window,** take its releases out.
- **When no release left in `releases.json` reads an index file,** set
  `frozen: true` for it in `scripts/layout.mjs`. It is then never written
  again, and `npm run check` fails if any file it names changes, so the old
  copies that still read it keep a list they can read. New versions of those
  files' profiles go into `profile-from-` files.

**The promise**, as Crumpet Browser's docs/VERSIONING.md gives it:

1. Every supported release goes on receiving profile updates through the
   index it reads, and that index stays one it can read.
2. Nothing is published to an index in a form that a supported release
   reading it would refuse: every change to either index or any profile is
   checked with the real validator of each supported release, taken from
   its tag.
3. A release that leaves the window keeps what it has. Once no supported
   release reads an index file, the file is frozen: it is never written
   again and every profile file it names keeps its checksum, so copies that
   read it keep getting the same, readable list.
4. A copy on an older patch release of a supported minor version reads the
   same index as the newest; it is not checked separately. From 0.5.1 on, a
   profile such a copy cannot read is skipped alone, and it keeps the copy it
   had.
