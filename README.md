# Zaiba Muskan D.M. | Portfolio

An interactive portfolio in six scenes: software engineering, data and applied AI, told through a scrapbook.

Live site: https://wispr-flow-portfolio.netlify.app

## The six scenes

| Scene | Address | What it does |
|---|---|---|
| Home | `#home` | Who I am, the desk film, the character who looks where you point, the secret envelope |
| Story | `#story` | Chemical engineering to software. Scrolling walks the girl along the thread |
| Toolkit | `#toolkit` | Every tool, tied with yarn to the projects and files that prove it |
| Process | `#process` | Seven steps from problem to deployment, a working copy of ANSME's scoring rules, and how the first version was dictated with Wispr Flow |
| Projects | `#projects` | ANSME, NIVAAS, Kal-Kar and Specora. Case studies open at `#projects/<id>` |
| Contact | `#contact` | Email, LinkedIn, GitHub, résumé |

Navigate with the menu, the scroll wheel, a swipe, the arrow keys, or the browser's back button.

## Run it

```bash
cd frontend
yarn install
yarn start                              # http://localhost:3000
CI=true yarn test --watchAll=false      # tests
CI=true yarn build                      # production build, as Netlify runs it
```

## Change it

| To change | Edit |
|---|---|
| Name, copy, links, email, résumé address | `frontend/src/data/content.js` |
| Projects and case studies | `frontend/src/data/projects.js` |
| Tools, levels and their proof | `frontend/src/data/tools.js` |
| Photos and films | `frontend/src/data/media.js` |
| The résumé | replace `frontend/public/Zaiba-Muskan-Resume.pdf` |
| The character | `tools/character/build_character.py` |

## Stack

React 19, JavaScript, Framer Motion, a small hand-written WebGL shader, plain CSS on Tailwind's base. Hosted on Netlify.

`backend/` holds an earlier FastAPI assistant that uses Google Gemini (`uvicorn server:app --reload`, settings in `backend/.env.example`). The site does not call it.

## More

- [Audit of the first version](docs/PORTFOLIO_AUDIT.md)
- [Design direction](docs/DESIGN_DIRECTION_V2.md)
- [Where each fact comes from](docs/CONTENT_EVIDENCE.md)
- [Implementation report](docs/IMPLEMENTATION_REPORT.md)
