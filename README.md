# Zaiba Muskan, portfolio

An eye opens onto a glass mind, the mind opens onto a hall, and the hall has four real engineering projects in it. A plain menu stays at the top throughout, because recruiters are busy.

**Live site:** https://wispr-flow-portfolio.netlify.app

## The journey

| Place | What it is |
|---|---|
| The eye | My portrait, from a short film, standing in front of my name. Scrolling moves towards the eye. Stop halfway and it finishes the approach for you |
| The mind | A glass brain, grown procedurally and cut into slabs that come apart. Six of them are labelled |
| NIVAAS | Bengaluru as a model city. Localities stand at their verified reference points, with listings and rents from the project's June 2021 file |
| ANSME | One product listing, held to the light. Each requirement is tied to the line that settles it, or to nothing |
| SPECORA | Five hundred phones in a theatre. Filters make the unsuitable ones sit down, using the counts from a recorded run |
| KAL-KAR | A clock for a floor, an auto for a minute hand, and a button that makes it tomorrow |

Each project opens into a page with its problem, solution, architecture, decisions, results, limits, stack and screenshots. Those claims come from the project repositories, and each results section links to its source.

Getting around: the journey is an ordinary tall page, and the camera follows the scrollbar. Wheel, trackpad, touch and keyboard all work the way they do on any page. Arrow keys, space and Page Up or Down go stop to stop, Enter goes into a project, Escape comes out, and so does scrolling on.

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
- The signs use the projects' own logo files. SPECORA has no logo file, so its sign repeats the S tile and name its app draws in code, in this site's copper.
- The sofa and plant in KAL-KAR's world come from the KAL-KAR repository (Poly Haven, CC0).
- `tools/` holds the scripts that prepared the portrait media, the brain and the city data.

## The backend

`backend/` is the FastAPI and Gemini assistant from the previous version of this site. The new frontend does not call it. It is kept so that it can come back.

## Author

[Zaiba Muskan](https://github.com/zmuskan)
