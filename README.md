# Farid Tahmazli — SITE 1101 Portfolio

A three-page portfolio for Farid Tahmazli, a freshman Computer Engineering student at ADA University. The site uses a bright pixel-art mountain setting, showcases practical projects and interests, and includes an interactive ninja-cat parkour game on the About page.

## Pages

- `index.html` — Introduction, profile avatar, and links to About and Projects.
- `about.html` — Education, skills, activities, and the kunai target game.
- `projects.html` — Three projects with project photos or artwork, a Logic Gates Lab, and direct YouTube watch links.

## About game

Guide the black-suited, orange-striped ninja cat through a scrolling pixel-art parkour course. Move with A/D or the left/right arrows, jump or double-jump with W, Up, or Space, fast-fall with S or Down, and aim and throw compact kunai by clicking or tapping. Reach raised perches to hit the targets; falling returns the cat to its last safe platform without losing discovery progress. Each target hit animates a discovery banner over the game and updates the saved detail panel below. Replay starts the course over. All About details remain visible on the page even if the visitor does not play.

The game and all page backgrounds use the local `assets/images/pixel-hills.svg` artwork. The game uses a full-resolution canvas backing store, integer-snapped pixel blocks, and nearest-neighbor display scaling for crisp scenery, platforms, character sprites, targets, and shatter effects. The in-game camera follows the cat across a multi-screen map with gaps, ledges, and checkpoints.

## Projects

1. **Constructing Logic Gates** — NOT, AND, and OR gates built and tested on a breadboard. Project 1 uses `assets/images/whatsapp-project-1-lab-2.jpeg`. An interactive Lab lets visitors toggle inputs and inspect each gate. [Watch the video in YouTube](https://www.youtube.com/watch?v=xlB8bjCHlRU).
2. **Hour of Code & Hour of AI** — Group 28's visit to Ağdam District Secondary School No. 102 to teach coding basics, algorithms, and AI. Project 2 uses `assets/images/whatsapp-project-2-hour-of-code.jpeg`. [Watch the video in YouTube](https://www.youtube.com/watch?v=fPgjDA2SlWQ).
3. **Robotics** — Group 28's line-following robot with color-sensor calibration, threshold calculation, proportional control (`KP`), `max_turn`, and an emergency stop. Project 3 uses `assets/images/whatsapp-project-3-robotics.jpeg`. [Watch the video in YouTube](https://www.youtube.com/watch?v=bM6X9_57TtU).

Principles of Information Systems 1 (SITE 1101) and Group 28 are part of the projects/coursework context. Robotics is also presented naturally in Farid's broader studies and interests.

The "Watch" buttons open the standard YouTube watch URLs directly in a new browser tab. They do not use an in-page video modal or `file://` embed fallback.

## Structure

- `index.html` — Home page
- `about.html` — About page and Ninja Cat parkour game
- `projects.html` — Project switcher and Logic Gates Lab
- `css/style.css` — Shared responsive visual system
- `js/main.js` — Shared navigation, reveal animations, and scroll progress
- `js/ninja-cat.js` — About-page Ninja Cat game
- `js/projects.js` — Project switching and Logic Gates Lab behavior
- `assets/images/` — Pixel-art scenery, avatar, project illustrations, and Project 1–3 photos
