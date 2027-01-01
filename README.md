# Zaiba Muskan, portfolio

An eye opens onto a glass mind, the mind opens onto a hall, and the hall has four real engineering projects in it. There is also a door marked "Skip to the work", because recruiters are busy.

**Live site:** https://wispr-flow-portfolio.netlify.app

## The journey

| Place | What it is |
|---|---|
| The eye | My portrait, from a short film. The first scroll, swipe, key or click starts the approach. It takes under five seconds and speeds up if you keep scrolling |
| The mind | A glass brain, grown procedurally and cut into slabs that come apart. Six of them are labelled |
| NIVAAS | Bengaluru as a model city. Localities stand at their verified reference points, with listings and rents from the project's June 2021 file |
| ANSME | One product listing, held to the light. Each requirement is tied to the line that settles it, or to nothing |
| SPECORA | Five hundred phones in a theatre. Filters make the unsuitable ones sit down, using the counts from a recorded run |
| KAL-KAR | A clock for a floor, an auto for a minute hand, and a button that makes it tomorrow |

Each project opens into a page with its problem, solution, architecture, decisions, results, limits, stack and screenshots. Those claims come from the project repositories, and each results section links to its source.

Routes: `/` is the journey, followed by the portfolio. `/portfolio` is the portfolio alone. `/projects/:slug` is a project page.

## Running it

Needs Node 20.19 or later.

```bash
cd frontend
npm install
npm run dev        # http://localhost:3000
npm run build      # type-checks, then writes frontend/build
npm run lint
npm test           # content and timeline tests
npm run e2e        # walks the built site in Chromium; needs Playwright available
```

`?q=high`, `?q=low` and `?nowebgl` force a quality level or the version without 3D.

## How it is put together

- React 19, TypeScript, Vite, Three.js through React Three Fiber, GSAP with ScrollTrigger.
- `src/journey/timeline.ts` is the choreography. GSAP moves one plain object, `rig`, and the scene reads it every frame, so React doesn't re-render while you scroll.
- The eye loads first. The brain, hall and worlds are separate chunks, and a world mounts only as you approach it.
- Everything readable or clickable is ordinary HTML over the canvas.
- Reduced-motion settings, and browsers without WebGL, get a still version with the same content.
- `tools/` holds the scripts that prepared the portrait media, the brain and the city data.

## The backend

`backend/` is the FastAPI and Gemini assistant from the previous version of this site. The new frontend does not call it. It is kept so that it can come back.

## Author

[Zaiba Muskan](https://github.com/zmuskan)
