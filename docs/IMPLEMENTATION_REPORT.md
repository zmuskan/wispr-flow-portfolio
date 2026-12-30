# Implementation report

Branch `portfolio/v2-redesign`. Nothing was pushed to `main` or deployed.

## What changed

| Area | Now |
|---|---|
| Home | New composition, headline and actions. Same desk film |
| Character | New layered character that looks towards the pointer, blinks and breathes |
| Story | Editorial spreads. The walking girl moves along a thread as you scroll |
| Toolkit | Six groups on a board, with yarn to the projects that prove each tool |
| Process | Seven steps for NIVAAS and ANSME, a live copy of ANSME's scoring rules, and the Wispr Flow log |
| Projects | Four full spreads with case studies, plus RelayOps and Mini RAG |
| Contact | Same sunset film and ripples, with a taped photo leading back to the desk |
| Navigation | Real addresses, working Back button, phone menu, corrected swipes |

## Kept from the first version

- All films, including `content2.mp4`, which no scene used before
- Falling leaves, envelope and birds, walking girl and footsteps (now off until asked)
- Waveform, typed text, phone chat, aunty clip, ripples, paper and tape

The large films were re-encoded with the same footage. The aunty GIF became a video. The walking girl is no longer a cursor. The originals are in Git history at `9779ddf`.

| Film | Before | After |
|---|---|---|
| NIVAAS | 57.5 MB | 3.4 MB |
| Desk | 3.8 MB | 448 KB |
| ANSME | 2.9 MB | 699 KB |
| Aunty | 7.5 MB GIF | MP4 |

## The character

There was no image or 3D generation tool available, so this is **not a 3D model**. It is a layered cut-out made from the supplied reference, with a depth map, a turning map for the head and separate eyes. A shader moves them in real time.

To rebuild it:

```bash
python tools/character/build_character.py REFERENCE.png frontend/public/assets/character
```

The reference photo is not in the repository. Without WebGL, or with reduced motion, visitors see the same artwork as a still image. A real 3D model could replace `DeskCharacter.jsx` later without touching the layout.

## Checks

| Check | Result |
|---|---|
| Frontend tests | 20 of 20 pass |
| Production build, warnings as errors | Passes |
| 1920, 1440, 1024, 768, 390, 360 px, all scenes and case studies | No console errors, failed requests or sideways scrolling |
| Automated accessibility check (axe), 1440 and 390 px | No violations in the scenes and two case studies tested |
| Keyboard, Back button, phone menu, reduced motion | Work |
| Backend | Not changed. It has no tests |

Lighthouse, run locally with compression on. These are lab numbers from one machine, not field data.

| | Before, phone | After, phone | Before, desktop | After, desktop |
|---|---|---|---|---|
| Performance | 87 | 86 to 90 over four runs | 99 | 99 |
| Accessibility | 95 | 100 | 95 | 100 |
| Best practices | 100 | 100 | 100 | 100 |
| Largest paint | 3.9 s | 3.3 to 3.7 s | 0.8 s | 0.8 s |
| Blocking time | 10 ms | 90 to 180 ms | 0 ms | 0 ms |
| First-page download | 4.2 MB | 1.1 MB | 4.3 MB | 1.1 MB |

Blocking time on phones went up because of the character's shader. The test machine draws it without a graphics card.

## Limits

- Tested in Chromium only. Safari, Firefox and real phones were not tested.
- The largest paint on a slow phone is about 3.4 s, above the 2.5 s target.
- The baseline is `main` built locally, not the live site.
- The résumé on the site leaves out the phone number, because the site and repository are public.
- `yarn install --frozen-lockfile` could not run in the build environment, because one package host was blocked. `package.json` and `yarn.lock` are unchanged.
- Old `.jpg` files replaced by `.webp`, and unused UI components, are still in the repository.
