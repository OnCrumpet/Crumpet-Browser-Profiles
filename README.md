# Crumpet Browser Profiles

Shared website profiles for [Crumpet Browser](https://github.com/OnCrumpet/Crumpet-Browser),
the web browser for TVs, plus the list of verified sites.

Part of [Crumpet](https://github.com/OnCrumpet). Crumpet Browser was called Longboard until
0.4.0, and this repository moved here from `AndrewGBest/Longboard-Profiles`; a Longboard
still in use reads the list at the old address, which GitHub sends on here.

**Status: early.** A handful of profiles so far (see `profiles/`), each
written from an outline of the live site. Crumpet Browser is released and fetches
this catalogue at most once a day, so what is merged here reaches people's
TVs within a day. The format (version 1) may still gain keys; how each
version of Crumpet Browser gets a profile it can read is in
[VERSIONING.md](VERSIONING.md).

Most sites need no profile: Crumpet Browser's generic mode drives them as they
are. A profile is for the finishing touches.

## What is here

| Path | What |
|---|---|
| `profiles/<domain>/` | One folder per website: `profile.json`, `outline.txt` (the evidence), `NOTES.md` (what was tested), and `profile-from-<version>.json` where a later version of Crumpet Browser gets a profile an older one cannot read ([VERSIONING.md](VERSIONING.md)) |
| `index.json`, `index-v2.json` | Built from the above by `npm run index`: every profile with the checksum of its file, plus the verified sites. Crumpet Browser 0.5.0 and earlier download `index.json`, 0.5.1 and later `index-v2.json`, at most once a day; each then fetches the profiles listed for it and checks them against their checksums |
| `releases.json` | The versions of Crumpet Browser the catalogue still promises profiles to; `npm run check:releases` checks both indexes with each one's own code |
| `verified-sites.json` | Websites a person has reviewed and found to carry non-malicious advertising. Crumpet Browser starts with ad blocking off on these; the person can still switch it on |
| `template/profile.json` | Copy this to start a profile |
| `scripts/` | The checks that run on every pull request, and the index builder |

A profile is data, not a program. It says where things are on one website so
Crumpet Browser's highlight moves sensibly. It cannot run code. The format is
described in
[PROFILES.md](https://github.com/OnCrumpet/Crumpet-Browser/blob/main/docs/PROFILES.md).

## Adding or fixing something

See [CONTRIBUTING.md](CONTRIBUTING.md). In short: one folder per site, open a
pull request, the checks must pass, a maintainer reviews it.

Run the checks yourself, and rebuild the indexes after changing a profile
or the verified list:

```
npm run index
npm run check            # Node 22 or newer
npm run check:releases   # Node 24 or newer: both indexes with each supported release's own code
```

The check fails if an index is out of date. A profile that needs a newer
version of Crumpet Browser goes in a file of its own beside the old one, so
older copies keep theirs: see [VERSIONING.md](VERSIONING.md), which also
says which versions are supported.

## Licence

Everything here is released under CC0-1.0: free for anyone to reuse, for any
purpose, with no conditions.

This project is independent. It is not affiliated with any website listed
here. Site names are used only to say which website a file is for.
