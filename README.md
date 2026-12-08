# Farid Tahmazli — SITE 1101 Portfolio

A three-page portfolio for Farid Tahmazli, a student at ADA University taking Principles of Information Systems 1 (SITE 1101). The site uses a bright pixel-art mountain setting, showcases course projects, and includes a small interactive ninja-cat game on the About page.

## Pages

- `index.html` — Introduction, profile avatar, and links to About and Projects.
- `about.html` — Education, skills, activities, and the kunai target game.
- `projects.html` — Three projects with illustrations and playable YouTube modals.

## About game

Guide the black-suited, orange-striped ninja cat through a scrolling pixel-art parkour course. Move with A/D or the left/right arrows, jump or double-jump with W, Up, or Space, fast-fall with S or Down, and aim and throw compact kunai by clicking or tapping. Reach raised perches to hit the targets; falling returns the cat to its last safe platform without losing discovery progress. Each target hit animates a discovery banner over the game and updates the saved detail panel below. Replay starts the course over. All About details remain visible on the page even if the visitor does not play.

The game and all page backgrounds use the local `assets/images/pixel-hills.svg` artwork. The game uses a full-resolution canvas backing store, integer-snapped pixel blocks, and nearest-neighbor display scaling for crisp scenery, platforms, character sprites, targets, and shatter effects. The in-game camera follows the cat across a multi-screen map with gaps, ledges, and checkpoints.

## Projects

1. **Constructing Logic Gates** — NOT, AND, and OR gates built and tested on a breadboard. [Watch the video](https://www.youtube.com/watch?v=xlB8bjCHlRU&t=39s).
2. **Hour of Code & Hour of AI** — Group 28's visit to Ağdam District Secondary School No. 102 to teach coding basics, algorithms, and AI. [Watch the video](https://www.youtube.com/watch?v=fPgjDA2SlWQ&t=5s).
3. **Robotics** — Group 28's line-following robot with color-sensor calibration, threshold calculation, proportional control (`KP`), `max_turn`, and an emergency stop. [Watch the video](https://www.youtube.com/watch?v=bM6X9_57TtU).

## Structure

- Shared responsive visual system: `css/style.css`
- Navigation and project video modal: `js/main.js`
- About-page game: `js/ninja-cat.js`
- Pixel-art scenery and profile avatar: `assets/images/pixel-hills.svg` and `assets/images/farid-profile-avatar.svg`
- Project illustrations: `assets/images/`

Video modals use YouTube embeds with strict referrer policy, preview thumbnails, and direct-video links. On `file://`, the modal skips embedding and offers the original YouTube video.
