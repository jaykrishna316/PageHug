# Fuse — a scroll-driven story engine

A kid runs along the bottom of the page while you scroll. Near the end he crouches,
lights the fuse on a bottle rocket, backs away — and when you hit the bottom of the
page the whole viewport goes up in fireworks.

Everything is vanilla HTML, CSS and JavaScript. No build step, no dependencies.

```
open index.html          # works straight from the filesystem
# or
python3 -m http.server 4173   # then visit http://localhost:4173
```

## What's here

| File | Role |
| --- | --- |
| `index.html` | The demo page, the pinned stage, the finale overlay and the builder panel |
| `css/style.css` | All styling: page, stage, character states, finale, builder |
| `js/characters.js` | Inline SVG rigs (kid, bottle, rocket, flame) |
| `js/stage.js` | Scroll → keyframes, actor build, fuse canvas, sparks/smoke |
| `js/fireworks.js` | Full-page particle system (`burst`, `trail`, `clear`) |
| `js/finale.js` | Rocket flight → airburst → shell show → replay controls |
| `js/builder.js` | The scene builder panel and live config edits |
| `js/main.js` | Wires scroll, stage, finale and builder together |

## How the scroll mapping works

`main.js` normalises the document scroll into `0…1` and pushes it into the stage:

```js
progress = scrollY / (document.scrollHeight - window.innerHeight);
stage.setProgress(progress);
```

The stage interpolates the kid's `x` between keyframes built from the config
(`lightStart`, `fuseBurn`, `finaleAt`), sets a `data-state` on the actor, and draws
the fuse on a canvas between two live DOM anchors (the kid's hand and the bottle).

States are CSS, not frames:

```css
[data-state="run"]    .kid__leg--front { animation: legA .46s infinite; }
[data-state="light"]  .kid__arm--front { transform: rotate(-52deg); }
[data-state="scared"] .kid__root       { animation: kidShiver .16s infinite; }
[data-state="cheer"]  .kid             { animation: kidCheerBody .7s infinite; }
```

Because the state is on an ancestor, the same rules animate the built-in kid, an
uploaded image or an emoji.

## The scene config

```js
{
  bottleX: 0.72,
  timing: { lightStart: 0.58, fuseBurn: 0.78, finaleAt: 0.965 },
  character: { kind: 'kid', emoji: '🧒', src: '', scale: 1, flip: false },
  finale: { word: 'BOOM', shells: 9, palette: 'amber', shake: true }
}
```

- `kind` is `kid` (built-in rig), `emoji`, or `image` (`src` can be a data/blob URL).
- `timing` values are scroll fractions. `fuseBurn` must stay after `lightStart`, and
  `finaleAt` after both — the stage clamps them defensively.
- `palette` is one of `amber`, `candy`, `ice`, `emerald` (see `js/fireworks.js`).

The builder writes this object live and can copy it as JSON. Uploaded images use
`URL.createObjectURL`, which is session-only — replace `src` with a hosted URL to ship it.

## Adding your own character art

Drop the SVG into `js/characters.js` and return it from a new key, then extend
`build()` in `js/stage.js` with a new actor entry. Keep the art bottom-anchored and
give the actor a height; the stage handles the rest. Rigged limbs are optional —
a flat PNG or GIF gets the bob/shiver/hop treatment automatically.

To add a new state, add a keyframe with `state: 'dance'` and a CSS rule:

```css
[data-state="dance"] .kid { animation: dance .8s infinite; }
```

## Finale internals

`Finale.play()` measures the stage rocket, clones it into a fixed full-page layer,
flies it to an apex while feeding the trail particles, then bursts and schedules
`shells` more shells. A CSS flash, a shockwave ring and a page shake sell the hit.
Scrolling back up past `finaleAt − 0.06` resets everything and re-arms the finale.

## Notes

- Scroll-linked, so stopping the scroll freezes the scene — it is not a video.
- `prefers-reduced-motion` is respected: shell counts drop, shakes and CSS loops stop.
- The stage uses `pointer-events: none`, so it never blocks the page underneath.

## Stories, timeline and reminders (added)

| Piece | Files | What it does |
| --- | --- | --- |
| Story host | `js/stories.js`, `css/stories.css` | One scroll loop drives every story. Tall section, sticky stage. |
| Ant hill | `#story-ants` | Kick the anthill; ants carry your product pictures out and march them across. |
| Wake-up & present | `js/stories-wakeup.js`, `css/wakeup.css` | Kid wakes, walks to the fireplace, opens a present; a card with your pictures rises out. |
| Sinkhole | `js/stories-sinkhole.js`, `css/sinkhole.css` | Kid opens a hole and every `[data-drain]` block on the page drains into it. Blank page with Reset. Scroll up to refill. |
| Timeline | `js/timeline.js`, `css/timeline.css` | 3 or 4 chapters. Each has text, a prop cut-out, and a background image confined to a small window. Presets: Life, A dog's life, Her journey, Brand story. |
| Story tools | `js/stories-ui.js`, `css/story-tools.css` | Upload product pictures (up to 6). Pick the hero: kid, dog, man, woman. |
| Reminders | `js/reminders.js`, `js/reminder-tab.js`, `css/reminders.css` | Every N minutes or hours. Card shows title, text and an optional GIF or image. Hide to a pill, or close until the next fire. |

### Reminders: persistence

- Settings save in this browser (localStorage) and survive reloads.
- **Move to another computer:** use *Download settings* in the Reminders tab, then *Import reminder settings* on the other machine. Or copy this whole folder, which carries the page; import the settings file there.
- Reminders only fire while the page is open in a browser tab. They are not OS-level notifications.

### Limits

- Uploaded pictures are stored in the browser, so the total is capped by browser storage (about 5 MB). Pictures are scaled down on upload. GIFs are kept animated and capped at 1.5 MB.
- The page is static: no build step, no dependencies.

## Story Kit: give it a story, get a strip for your site

```bash
node tools/fuse.js new "Your short story here..." --id my-story    # story -> stories/my-story.spec.json (Claude, if ANTHROPIC_API_KEY is set)
node tools/fuse.js new story.txt --id my-story --prompt-only        # or write the prompt for any model / coding agent
node tools/fuse.js preview my-story                                 # live lab: save the JSON and it updates
node tools/fuse.js export my-story                                  # dist/my-story/: one .js file + demo + snippet + README
```

Paste the snippet on any website, next to the uploaded `my-story.fuse.js`:

```html
<script src="my-story.fuse.js" data-position="bottom" data-height="170" defer></script>
```

The format and the craft rules are in `docs/STORY-KIT.md`. Two example stories ship in `stories/`:
`narakasura.spec.json` and `lantern-keeper.spec.json`. Needs Node 18+ only for the tool; the exported bundle needs nothing.

### Timelines, legends and sagas

- **Career / life timeline.** `node tools/fuse.js career my-journey`, then put your dates in `stories/my-journey.career.json` (born, school, college, jobs, promotions, moves, awards). A person grows up and walks through them as the page scrolls, with a year counter, a skyline that fills in, and a celebration at the end. `preview` and `export` work exactly like a story. Format: `docs/STORY-KIT.md`, "Career timelines".
- **Ready-made stories.** Beowulf, King Arthur, the Odyssey's Cyclops, Journey to the West and an original three-part saga (`ember-trilogy`) ship in `stories/` as examples to copy.

### Business templates with full-page endings

Thirteen stories for ordinary businesses (a dog that throws your product box so the products land all over the page, a bear that chops a tree that topples the next and the last one crashes onto your page, a convenience store, a café, a grand opening, a rocket launch, a sale, a bank, the holidays …). A bear mascot wears a shirt with **your brand name** on it. Open `business-templates.html` to try them, type your brand and pick a background (`clear` shows your page through the strip, `glass`, `scene`, `dark`, `light`). Add one to a site with `node tools/fuse.js export launch-dash`, then set `data-brand-name`, `data-brand-color`, `data-bg` and `data-brand-products` on the script tag. Fields and the list of endings: `docs/STORY-KIT.md`, "Brand, background and the full-page takeover".

## Page-huggers: where things are now
* Bottom strip, side strip (`js/vertical.js`: monkey, parachute, spider) and order journeys (`js/journey.js`).
* Gallery shelves with a "Watch it play" button; a "From a website" tab; `tools/site-to-scene.js` reads a real page on your machine.
* AI agents: see `AGENTS.md`.
* The desktop mascot (`desktop-mascot/`, `js/mascot-studio.js`) is a separate idea and lives in its own drawer.
