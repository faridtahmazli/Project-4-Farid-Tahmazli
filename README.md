# Farid Tahmazli — SITE 1101 Portfolio

Portfolio for Farid Tahmazli, a student at ADA University taking Principles of Information Systems 1 (SITE 1101). The site pairs course projects with a Greco-Roman, playable 2D action-adventure arena.

## Portfolio pages

- `index.html` — Home and links to the portfolio portals.
- `about.html` — Background, coursework, strengths, and relic scrolls revealed by arena play.
- `projects.html` — Three course projects, custom SVG illustrations, and clickable YouTube video modals.
- `skill-tree.html` — Skill Arena canvas action game, combat HUD, touch controls, and the scroll drawer.

## Roman arena

Play as an Ancient Roman warrior in a side-scrolling HTML5 Canvas adventure. Progress from left to right with A/D or the arrow keys; jump with W or Up; crouch with C to duck high strikes; block with E; and strike with Space or a canvas click. Touch movement and action buttons are available on small screens. Roman guardians patrol and pursue, with a visible warning before their attacks. Defeating one drops physics-driven coins and a sparkling golden chest with an immediate arena notification; collect it to reveal its relic in the scroll drawer and update Health, Gold, XP, and checkpoints.

Six guardians unlock one About milestone and five skill relics: Digital Logic & Hardware, C/Python & Web Development, Algorithms & Problem Solving, Robotics & Sensor Calibration, and Teamwork & Presentation. Progress and the sound preference persist in browser `localStorage`; Reset / Replay clears arena progress. Short Web Audio effects can be muted. The About page reads the same saved relic state.

The arena blends the in-repository `assets/images/roman-colosseum-panorama.svg` into a parallax landscape of mountains, cypress trees, distant temples, torchlight, and a warm stone road. A low-resolution, nearest-neighbor canvas render gives the Colosseum, Roman warriors, and layered stone ground a crisp pixel/block texture. The hero wears a crimson-crested helmet, Roman armor, and carries a gladius and scutum; opposing guardians are ancient-era warriors. Characters, guardians, coins, and chests are rendered in code; no external runtime libraries are required.

## Projects and videos

1. **Constructing Logic Gates** — NOT, AND, and OR gates built and tested on a breadboard. [Watch the video](https://www.youtube.com/watch?v=xlB8bjCHlRU&t=39s).
2. **Hour of Code & Hour of AI** — Group 28's visit to Ağdam District Secondary School No. 102 to teach coding basics, algorithms, and AI. [Watch the video](https://www.youtube.com/watch?v=fPgjDA2SlWQ&t=5s).
3. **Robotics** — Group 28's line-following robot with color sensor calibration, threshold calculation, proportional control (`KP`), `max_turn`, and an emergency stop. [Watch the video](https://www.youtube.com/watch?v=bM6X9_57TtU).

## Structure

- Shared design system and responsive layout: `css/style.css`
- Shared navigation, About relic rendering, and project video modal: `js/main.js`
- Shared About/skill relic data: `js/relics.js`
- Canvas arena, input, combat, loot, persistence, HUD, and scroll drawer: `js/skill-tree.js`
- Project illustrations and the arena's Colosseum panorama: `assets/images/`

Project videos use YouTube embed URLs with strict referrer policy, matching origin on HTTP(S), a thumbnail preview, and a direct YouTube fallback. When opened from `file://`, the modal skips the unsupported embed and directs visitors to the original video.

Open `index.html` in a modern browser to explore the portfolio. YouTube thumbnails and videos need an internet connection.
