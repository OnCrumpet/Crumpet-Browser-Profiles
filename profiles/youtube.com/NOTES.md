# YouTube on TV

Written on 2026-11-21 at the owner's request: the site has an app made for
TVs at its `/tv` address, and gives it only to devices that say they are a
TV. Crumpet Browser is a TV browser, so for those pages it says so.

Independent work. Not affiliated with, endorsed by or supported by Google or
YouTube. The site's name is used only to say which website this file is for.

## What it says

| In the profile | What it is for |
|---|---|
| `match.hosts`, `match.paths` | The site's `/tv` address and nothing else. These are the pages the TV statement and the remote hand-over apply to. Other sites of the same company (its music site, its sign-in pages) are other hosts and are not touched |
| `view.entry` | `/tv`: every address of the site is opened at the TV app instead of the ordinary site. Found necessary on the live site: told it is a TV, the ordinary addresses still serve the ordinary site |
| `view.carry` | `["v"]`: a link to one video keeps its video. Tried on the live site: the TV app opened at `/tv?v=<id>` plays it. No other parameter was tried, so no other is listed |
| `view.device` | `"tv"`: for these pages Crumpet Browser adds to its usual identity that it is Crumpet Browser running as a TV, and leaves the remote to the site's app (arrows, OK, media keys, and Back as Escape or Backspace) |

The words Crumpet Browser uses are set in Crumpet Browser, not here (its Hard rule 3).
From Crumpet Browser 0.3.24 it tells these pages what a TV says: the engine TV
apps run on, then itself as the device, `Longboard_TV_<chip>_<year>/<version>
(Crumpet Browser, <system>)`. That engine is not Crumpet Browser's; its owner decided on
2026-11-23 that Crumpet Browser may say so where it is measured to make the site
better, and here it was: the site serves its first tier instead of its
third, with page animation. Before 0.3.24 Crumpet Browser said its real engine
and `Longboard_TV/<version> (Crumpet Browser, <system>)`, and got the TV app
without previews or animation. No other maker's TV or console is named, and
the profile cannot change any of it.

Longboard became Crumpet Browser at 0.4.0, and the words changed with the name:
`CrumpetBrowser_TV_<chip>_<year>/<version> (CrumpetBrowser, <system>)`. [The site has
not been measured again with the new words.]

| `player.keys`, `player.seek` | `"preview"` with the remote's play, fast forward and rewind (1.3.0). The TV app seeks through a preview of its own: fast forward and rewind pause the video and move the preview 10 s a key after the first, which only opens it, and play takes the video there. Crumpet Browser's skips (the desktop's media keys, which KDE Plasma sends it over its media controls) then land and play, where before they did nothing and a held fast forward left the video paused. Needs a Crumpet Browser newer than 0.4.4: older ones refuse this profile whole. So 1.3.0 is `profile-from-0.5.1.json`, listed in `index-v2.json` for 0.5.1 and later, and `profile.json` stays at 1.2.0 for 0.5.0 and earlier (VERSIONING.md) |

## How to use it

Go to the site, by any address: it opens in the TV app. A link to one video
opens that video there. To have the ordinary site, switch the profile off
for it: the menu, "This page", "Use this site's profile".

Needs Crumpet Browser 0.3.15 or newer. Older versions refuse a profile with a key
they do not know and carry on without it.

## Evidence

`outline.txt`: the first lines of the TV app's first screen, signed out,
2026-11-21. The profile has no selectors to prove; the outline shows the page
served is the TV app.

## What was tested

By script, 2026-11-21, with Crumpet Browser 0.3.13's code:

- The TV app is served and starts, where without the profile the address
  gives a "not for this device" page.
- The page's scripts and its requests are told the same identity; the
  ordinary site in the same run is told the usual one.
- The arrows reach the app untouched and Crumpet Browser draws no highlight.
- The plain address, with and without `www`, lands on the TV app; a search
  address opens the ordinary search page with the usual identity (0.3.14's code).

- As a guest (the account screen's "Watch as guest", in a new data folder):
  a short link to a video lands on the TV app and that video plays; Back
  leaves the player for the app's start page; the arrows move among the
  videos there. A search address lands on the app's start (1.2.0, with
  Crumpet Browser 0.3.15's code).

- Back, 2026-11-25, as a guest, with the code that became Crumpet Browser
  0.3.29: with a remote's Back key, from a video to its list, to the side
  list, to the app's first screen, and once more out of the app to
  Crumpet Browser's Home. Before 0.3.29 a Back that was not the Escape or
  Backspace key went through the page's history, which the app adds to
  each time a video is left, and opened the videos watched again.

- Seeking, 2026-12-20, signed out, on Plasma Bigscreen (Kinoite 45) with
  the packaged branch `remote-seeking` of Crumpet Browser and this profile
  served from a local copy of the catalogue, keys from a virtual remote
  through KDE's media keys: ⏭ +10 s, landed 1.4 s after the key; fast
  forward held 1.6 s +40 s, landed 3.7 s after; rewind held 1.6 s −40 s;
  ⏮ −10 s; each played on. What the app answers was measured first over
  DevTools: keys by number (228, 227, 179), not by name.

**Not tested:** signing in (the app does it with a code on another device,
and a scripted run of Crumpet Browser never presses sign-up controls), the app's
search and its own keyboard, Back while signed in, and anything by a
person with a remote.

## Risk

The site's terms may reserve this interface for its own apps and certified
devices, and it may stop serving it to Crumpet Browser at any time. If it does,
the profile does nothing and the ordinary site is still there.
