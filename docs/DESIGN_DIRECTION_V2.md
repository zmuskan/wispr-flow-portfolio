# Design direction

**The idea:** a personal studio with real things in it. Every decorative object does a job: yarn shows evidence, the walking girl shows progress, torn paper turns the page.

## Principles

1. One job per scene.
2. The craft carries the engineering. Diagrams, scoring rules and file links are the interesting parts, so they get the space.
3. If it isn't proved, it isn't on the page.
4. Motion explains or responds. Nothing loops just to look busy.

## Colour

| Role | Value |
|---|---|
| Espresso, ground | `#1f110c` |
| Walnut, bark | `#2d1912`, `#46291c` |
| Paper | `#efdcbd` |
| Cream, text on dark | `#fff2db` |
| Dusty rose, main action and thread | `#e497a8` |
| Deep rose, accent on paper | `#97384f` |

Rose marks the action, the selected thing and the thread. Each project has its own ground and one accent taken from its interface.

## Type

- **Cormorant Garamond italic**: headlines, very large.
- **Manrope**: everything you read or press.
- **Caveat**: handwriting only.

All three are self-hosted under the Open Font License. Playfair Display was dropped.

## Layout

- **Home:** the headline crosses the edge of the film, and the character sits in front of it. On phones the film goes full width and the headline rises out of it.
- **Story:** a page of warm paper with uneven spreads.
- **Projects:** names at poster size, then one full spread per project, alternating sides.

## Motion

Framer Motion handles entrances and the page turn. CSS handles small loops. One WebGL shader draws the character. No Three.js or GSAP, because nothing here needed them.

**Signature interaction:** the girl at the desk looks where you point. Her eyes arrive first and her head follows late. When you stop, she goes back to her own thoughts.

## References

Read on 30 December 2026:

| Reference | What was worth adapting |
|---|---|
| [Awwwards, portfolio category](https://www.awwwards.com/websites/portfolio/) | The range of current work. Used as an index, not as a visual source |
| [Brittany Chiang](https://brittanychiang.com/) | Identity in one line, with direct links on the first screen |
| [Bruno Simon, case study](https://medium.com/@bruno_simon/bruno-simon-portfolio-case-study-960402cc259b) | Teach through the first interaction, fake expensive lighting, simplify on phones |
| [Arnaud Rocca, Codrops](https://tympanus.net/codrops/2026/03/31/arnaud-roccas-portfolio-from-a-gsap-powered-motion-system-to-fluid-webgl/) | A few reusable effects, and a plain replacement for WebGL under reduced motion |
| [Stas Bondar, Codrops](https://tympanus.net/codrops/2025/03/25/stas-bondar-25-the-code-techniques-behind-a-next-level-portfolio/) | Film as the hero, continuity from thumbnail to case study, one column on phones |
| [Adam Perlis](https://adamperlis.com) | Honest status labels on projects |

These were read as text and code write-ups, not watched in motion. https://www.sofiaossman.com/ could not be opened. Nothing was copied from any of them.
