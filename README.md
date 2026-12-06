# 🎬 PageHugg

![PageHugg landing page: a bear builds the page in the story strip along the bottom](./assets/readme/landing.jpg)

**A scroll-driven storytelling engine for the web.** Create cinematic animations that play as users scroll — stories, product demos, brand narratives, timelines, journeys. Everything happens inline with page scroll. No video files, no autoplay, no dependencies.

## What You Can Build

### ✨ Team Assembly
Three people meet and walk together into an office building as you scroll. A "TEAM" banner rises at the end.


### ⚔️ Rama & Ravana (Epic Tales)
The hero's arrow flies and strikes the villain. Flames rise. The stage explodes in cinematic detail as you scroll.

![Death of Evil: Rama and Ravana in the bottom strip](./assets/tpl/death-of-evil.jpg)

### 🎪 Story Strips (50+ Examples)
- **Brand narratives:** A bear delivers your products across the page. A dog throws boxes. A store opens.
- **Career timelines:** Walk through your life — school, jobs, promotions — with a growing skyline.
- **Journeys & sagas:** Epic tales (Beowulf, Odyssey), original stories, business flows.
- **Vertical strips:** Monkeys swing down the side. Parachutes descend. Spiders rappel.

### 🎥 Video Demo
[Your video here — add a demo showing scroll interactions]

---

## The Core Idea

Scroll progress (0 to 1) drives **everything**:
- Character positions and animations
- Prop visibility and transformations
- Canvas drawings (fuses, flames, arrows, effects)
- Particle systems (fireworks, smoke, sparks)
- Page state changes

No frame timings. No autoplay. **Pure scroll linkage.**

---

## Quick Start

### Run It
```bash
open index.html                    # works from filesystem
# or
python3 -m http.server 4173       # visit http://localhost:4173
```

### Create a New Scene
1. **Write your scene config** (character, timing, props, actions)
2. **Define custom animations** in `update(progress)` or use built-in props
3. **Add it to the gallery**
4. **Test in the "Watch it play" panel**

### Add to Your Site
```html
<script src="pagehugger.fuse.js" 
  data-position="bottom"          <!-- or 'side', 'top' -->
  data-height="180"               
  data-scene="team-assembly"      <!-- pick your story -->
  defer></script>
```

---

## Core Engine Files

| File | Does What |
| --- | --- |
| `js/stage.js` | Scroll → keyframes. Actor build. Canvas. Particles. |
| `js/main.js` | Wires scroll, stage, finale, and builder. |
| `js/characters.js` | SVG rigs (kid, people, animals, props). |
| `js/fireworks.js` | Full-page particle systems. |

## Story Scenes

| File | Does What |
| --- | --- |
| `js/scenes-team.js` | **Team Assembly** — scroll-driven walk + banner rise |
| `js/scenes-fuse.js` | **Rama & Ravana** — epic tale with arrow, flames, effects |
| `js/scenes-extra.js` | 40+ ready-made scenes (business, fantasy, journeys) |
| `js/scenes-github.js` | GitHub contribution graph animation |
| `js/journey.js` | Order/delivery journey animations |
| `js/vertical.js` | Side-scrolling characters (monkeys, parachutes, spiders) |

---

## The Scene Config

Every scene is a simple JSON object:

```js
{
  id: 'team-assembly',
  name: 'Team Assembly',
  backdrop: 'yard',
  prop: 'team',
  propX: 0.5,
  
  timing: {
    lightStart: 0.35,   // when animation begins (0–1)
    fuseBurn: 0.7,      // when intensity peaks
    finaleAt: 0.965     // when finale triggers
  },
  
  character: { kind: 'kid', emoji: '👨‍💼' },
  finale: { word: 'TEAM', shells: 12, palette: 'amber' }
}
```

- **`timing`:** All values are scroll fractions (0 = top, 1 = bottom).
- **`character`:** Built-in rig, emoji, or custom SVG.
- **`finale`:** Optional full-page ending (fireworks, particles, text).

---

## Building Custom Scenes

### Pattern: Custom Animations with Hooks

Hook into the stage and write your own `update(p)`:

```js
function setupStageHook() {
  if (!window.fuseApp || !window.fuseApp.stage.apply) {
    setTimeout(setupStageHook, 50);  // wait for app to load
    return;
  }
  var origApply = window.fuseApp.stage.apply;
  window.fuseApp.stage.apply = function(p) {
    origApply.call(this, p);
    if (this.config.sceneId === 'my-scene') {
      update(p);  // your custom animation logic
    }
  };
}
setupStageHook();
```

---

## Advanced Features

### Scroll Mapping
Normalize scroll progress (0–1) and interpolate between keyframes:

```js
progress = scrollY / (document.scrollHeight - window.innerHeight);
```

### Canvas Effects
Draw custom shapes (fuses, flames, arrows) between DOM anchors using canvas.

### Particle Systems
Full-page fireworks, smoke, sparks, and custom trails.

### Prefers Reduced Motion
Respects `prefers-reduced-motion`: animations drop particles and CSS loops stop.

---

## Gallery & Builder

`index.html` is the landing page: a bear builds the page in its own strip, and every template bursts across the screen at the end.

![The finale: every template lands around the PageHugg name](./assets/readme/finale.jpg)

Open `studio.html` to:
- **Pick a scene** from the gallery (50+ ready-made stories)
- **Watch it play** — scroll to see the animation
- **Edit the config** live in the builder panel
- **Upload custom art** (images, GIFs, SVGs)
- **Export** as a single `.js` file to embed anywhere

---

## Docs & Examples

- **`docs/STORY-KIT.md`** — Full config guide, timing, animation types
- **`stories/`** — 50+ example scenes (careers, epics, brands, journeys)
- **`business-templates.html`** — 13 ready-to-customize business animations
- **`demos/`** — four complete demo sites (SwiftDrop, Orbit, The Milkweed Project, Five Days of Light), and `demos/player.html?story=<id>` for any template
- **`DEPLOY.md`** — host it free on Cloudflare Pages (no build step)

---

## No Build, No Dependencies

Everything runs in the browser with vanilla HTML, CSS, and JavaScript.

```bash
open index.html

# or run a local server
python3 -m http.server 4173
```

---

## Use Cases

✅ Product launches — Animate your hero moment  
✅ Brand storytelling — Your mascot does something epic  
✅ Career portfolios — Walk through your timeline interactively  
✅ Educational content — Stories that teach as they play  
✅ E-commerce — Show products in motion  
✅ Event recaps — Replay moments from your event  
✅ Presentations — Cinematic scroll transitions  

---

## The Author

**Jayakrishna Ichapurapu** — Sr. Software Engineering Manager.

[LinkedIn](https://www.linkedin.com/in/jayakrishnaichapurapu/) • [GitHub](https://github.com/jaykrishna316)

---

## License

MIT. Use it, remix it, ship it.

---

**Questions?** Open an issue or check the docs.

**Want to contribute?** Fork, test a new scene, and send a PR.


---

[![TrapR code fingerprinted notice](docs/assets/trapr-badge.png)](https://github.com/jaykrishna316/TrapR)
