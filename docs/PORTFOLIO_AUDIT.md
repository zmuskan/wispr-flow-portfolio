# Audit of the first version

State of `main` at `9779ddf`, the production commit when this work began (30 December 2026).

## Scenes

| Scene | Purpose | Motion and interaction |
|---|---|---|
| Home | Intro, desk film | Falling leaves, slow zoom, envelope with flying birds |
| Story | Nine story cards | Card hover, looping clips |
| Toolkit | Tools, certificates, hobbies | Card hover |
| Wispr Flow | The hiring-challenge story | Waveform, typed text, before/after, scripted phone chat, hidden aunty GIF |
| Build | Project cards | Looping clips |
| Next | Closing film | Pointer ripples on a canvas |

Across all scenes: a fade with a 26px slide between scenes, a walking-girl cursor with synthesised footsteps, and wheel, key and swipe navigation.

## Media

| Asset | Size | Where it was used |
|---|---|---|
| `vids.bne/hero.wispr.mp4` | 3.8 MB | Home |
| `vids.bne/lastpageedit.mp4` | 761 KB | Next |
| `projects/nivas.mp4` | 57.5 MB | Build |
| `projects/ansmevid.mp4` | 2.9 MB | Build |
| `auntyvid.gif` | 7.5 MB, stored twice | Wispr Flow |
| Story clips and photos | mixed | Story, Toolkit |
| `story/content2.mp4` | | Not used by any scene |

## Problems found

**Usability**
- Swipes moved the wrong way.
- Scenes had no address, so Back left the site and nothing could be linked.
- After each wheel turn, navigation clicks were ignored for 750 ms.
- The menu wrapped on phones, and the aunty card covered content.
- Footsteps played by default.

**Performance**
- The NIVAAS clip alone was 57.5 MB.
- Google Fonts loaded through a CSS `@import`, which blocks the first paint.

**Content**
- The README listed a placeholder email and LinkedIn address.
- It described an AI assistant in the interface. The FastAPI service exists, but no scene calls it.

**Code**
- About 45 shadcn components, plus Recharts and React Router, are installed and not used by any scene.
- `tests/` held one empty file.
- In `backend/server.py`, `if not db` is used on a Motor database object, which can raise an error. Not changed here.

## Deployment

- `frontend/netlify.toml` publishes `build` with a single-page redirect. Production follows `main`.
- Pushing another branch can create a preview at most. It does not publish the live site.
- Two dev packages come from `assets.emergent.sh`. The craco config carries on without them.
