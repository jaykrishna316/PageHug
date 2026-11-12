# Fuse — notes for AI agents

Fuse is a vanilla HTML/CSS/JS scroll-story engine (no build step). **Page-huggers** live on an *edge* of the page,
never as full-height sections: a thin strip at the bottom, or a thin strip down the side. A scene is *config*;
scroll progress `p` (0..1) drives it; at `timing.finaleAt` (~0.965) the finale plays.
Serve with `python3 -m http.server 4180` and open http://localhost:4180.

## Where things live
| What | File |
|---|---|
| Config schema, 6 original scenes, `FUSE.propDefs`, `sceneToConfig` | `js/scenes.js` |
| The bottom strip engine: keyframes, `apply(p)`, particles, `celebrate()` | `js/stage.js` |
| Extra bottom-strip scenes (ants, gift, drain, timelines) + product pictures `FUSE.products` | `js/scenes-extra.js`, `css/scenes-extra.css` |
| **Vertical** huggers on the page side (monkey, parachute, spider) | `js/vertical.js`, `css/vertical.css` |
| **Order journeys** (phone → store → driver → door) | `js/journey.js`, `css/journey.css` |
| Finales that play in the strip (`ants`, `card`, `throw`) or take the page (`drain`) | `js/finale-extras.js`, `js/vertical.js` |
| **Story templates** (a whole story on one canvas): engine, hand-drawn template, storyboard | `js/story-strip.js`, `js/story-death-of-evil.js`, `stories/*.story.json`, `css/story-strip.css` |
| **Story Kit** (story → JSON spec → strip → export for any site): schema, renderer, cast, CLI | `js/story-kit-schema.js`, `js/story-kit.js`, `js/story-kit-actors.js`, `js/story-host.js`, `stories/*.spec.json`, `tools/fuse.js`, `docs/STORY-KIT.md` |
| **Career timelines** (dates → a person grows up and walks through school, college, jobs; finale at the end of the page): schema + renderer | `js/story-career-schema.js`, `js/story-career.js`, `stories/*.career.json` (`node tools/fuse.js career <id>`) |
| **Business templates** (bear / dog / cat / props, brand, background modes, full-page takeovers, 13 ready stories): cast, takeover engine, gallery page | `js/story-kit-animals.js`, `js/takeovers.js`, `business-templates.html`, `stories/{launch-dash,cat-pounce,timber-cascade,bear-hug-welcome,corner-shop,night-shop,grand-opening,coffee-cart,rocket-launch,balloon-party,sale-blast,piggy-coins,holiday-gifts}.spec.json` |
| Gallery shelves + "watch it play" | `js/main.js`, `css/shelves.css` |
| Builder drawer | `js/builder.js`, `js/builder-extras.js` |
| Website → suggestion logic (browser + Node) | `js/site-intel.js`, `js/site-tab.js`, `tools/site-to-scene.js` |

## Add a scene (the whole recipe)
1. **Prop** — add to `FUSE.propDefs` (`label`, `base` = key in `FUSE.art`, `anchor`, `action`, `copy: {run, action, warn, launch}`).
   Mark it `vertical: 'kind'` for a side strip or `journey: 'preset'` for an order journey; otherwise it is a normal bottom-strip prop.
2. **Art** — inline SVG strings in `FUSE.art[base]` (used for the gallery card) plus whatever the scene itself draws.
3. **Per-frame logic** — read `p` and set CSS custom properties / classes. Look at `Journey.update` or `Vertical.update`.
   The scene must be *scrubbable*: scrolling back must rewind it, so derive everything from `p`, never from timers.
4. **Finale** — `FUSE.Extras.register('name', ctx => { …; return { stop() {} }; })`, call `ctx.done()` when finished.
   Add the name to `FUSE.finaleTypes` and a label in `FUSE.labels.finales`. Hand the visitor pictures with `FUSE.products.list()` / `.tile()`.
5. **Scene entry** — `FUSE.scenes.push({ id, name, blurb, backdrop, prop, hero, action, finale, timing, journey?, chapters? })`.
   `group` is optional; the gallery infers the shelf from the prop/finale.
6. Register new files in `index.html` (script order matters: util → scenes → backdrops → characters → scenes-extra → vertical → journey → fireworks → stage → finale-extras → finale → builder …).

## Rules the owner cares about
* **Edge, not takeover.** Bottom strip or side strip, small footprint. Only the `drain` finale may take the whole page.
* The first six scenes are the reference for feel; don't break them.
* Product pictures must be the user's own (`FUSE.products`), never hard-coded.
* No brand logos or lookalike branding of real companies; use the visitor's name in generic art.

## Verify
```bash
python3 -m http.server 4180 &
NODE_PATH=$(npm root -g) node - <<'JS'
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:4180/index.html'); await p.waitForTimeout(800);
  await p.evaluate(id => fuseApp.apply(FUSE.sceneToConfig(FUSE.getScene(id))), 'YOUR-SCENE-ID');
  const max = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (const f of [0.1, 0.4, 0.7, 0.9, 0.975]) {
    await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), max * f); await p.waitForTimeout(600);
    await p.screenshot({ path: `/tmp/scene-${f}.png` });
  }
  console.log('errors:', errs); await b.close();
})();
JS
```
Look at the screenshots at 390px wide too. Scroll back up and confirm the scene rewinds.

## Embedding on a real site
`js/embed.js` (one script tag) puts a transparent, click-through iframe over the host page that loads `embed.html`
+ `js/embed-runtime.js`. The host script posts scroll progress; the iframe draws the scene and plays the finale.
Host CSS can't reach it and it can't reach the host. The `drain` finale needs the host DOM, so embeds play `card` instead.
Try it: `embed-demo.html` (a stand-in site). The builder's "</> Put it on my site" button generates the snippet.

## Story templates (a short story → a scroll-driven strip)
A *story template* tells a whole story in the bottom strip, one canvas, as a pure function of scroll `p`. First one: **Death of Evil**
(`js/story-death-of-evil.js`, the Diwali story: Ravana rises, Rama's single arrow, dawn and lamps).

**Default workflow: the Story Kit (a story becomes a JSON spec, no canvas code).** Read `docs/STORY-KIT.md` first; it is the format and the craft rules.
1. Write `stories/<id>.spec.json` from the user's story: beats (captions), a world (sky, landmark, ground, props, weather), 1-4 actors with keyframed `track`s, `events` (projectiles, shockwaves, lightning), and a `finale`.
   Or generate it: `node tools/fuse.js new "<story>" --id <id>` (uses `ANTHROPIC_API_KEY`; validates and repairs itself), or `--prompt-only` to get `stories/<id>.prompt.md` for any model.
2. `node tools/fuse.js validate <id>`. Errors name the field, the allowed words and a "did you mean". Fix them all, then read the warnings (they catch scripts that do not make sense, e.g. a shot from an actor who is hidden).
3. `node tools/fuse.js build` registers every spec in the gallery (`js/stories-generated.js`, already loaded by `index.html` and `embed.html`; it appears under Stories).
4. `node tools/fuse.js preview <id>` opens the Story lab. Saving the JSON reloads it live. Scrub it, check the 390px Phone preset, check it rewinds.
5. `node tools/fuse.js export <id>` writes `dist/<id>/`: `<id>.fuse.js` (one file, no dependencies), `demo.html`, `snippet.html`, `README.md`, `poster.svg`, `transcript.md`, `story.spec.json`. The paste-in code is one tag:
   `<script src="<id>.fuse.js" data-position="bottom" data-height="170" defer></script>`
   Options (`data-position/scroll/section/scroller/captions/banner/reserve/theme`) are in the exported README and the header of `js/story-host.js`.
   Hand-drawn templates export with the same command.
6. Do not hand-edit `js/stories-generated.js` or anything in `dist/`. Do not add words to the vocabulary without adding drawing code for them (`js/story-kit-schema.js` lists them; `node tools/fuse.js vocab` prints them).

Extending the kit: new sky/landmark/prop/weather = a word in `VOCAB` + `DOC` (schema) and a branch in `js/story-kit.js`. New creature or held item = a branch in `js/story-kit-actors.js`.
The look rules of the kit (rim light from the sky's light colour, breathing, wind-blown cloth, fire bowls, bloom, eased scroll) are shared, so new content inherits them.

**When a story needs something the kit cannot draw (a hand-drawn template, like Death of Evil)**
1. `node tools/story-to-template.js my-story.txt --id my-story --name "My Story"` splits the story into beats, gives each a slice of the scroll
   (longer sentences get more), writes `stories/my-story.story.json` and a runnable skeleton `js/story-my-story.js`.
2. Fill in the storyboard: for each beat write what is *seen* (who moves where, camera, light). Choose two palettes: where the story starts, where it ends.
3. Register the script in `index.html`, `embed.html` and `story-lab.html` (after `js/story-strip.js`).
4. Design `draw(g, S)`. Design rules that made Death of Evil work:
   * **Use the width.** The strip is ~10:1. Put the characters at opposite ends and make the empty middle the action's runway (an arrow, a chase, a thrown object).
   * **Beats own scroll ranges.** Compute every value from `S.p` (`S.seg(a,b)` gives 0..1 inside a range). Never use timers for story progress, or scrubbing back breaks. Use `S.time` only for flicker and drift.
   * **Keep it alive.** Breathing, cloth in wind, fire, birds and drifting particles run on `S.time`, so the scene never goes dead when the reader stops. `S.p` is already eased by the engine (`S.vel` is the glide speed), so never smooth it again.
   * **Camera is part of the story.** Zoom in for the decisive moment, pull out for the release, shake on impact. Anchor the zoom at the feet so characters stay on the ground.
   * **Size from `S.H`, not pixels** (characters use "units" x `L.k`), so the same art works from a 112px phone strip to a 210px desktop strip. On narrow screens zoom out to fit the duel and pan with the camera.
   * **Light tells the story.** One light source per act (blood moon -> dawn). Lerp the palette with a single "dawn" value derived from `p`.
   * **End on the payoff,** then let the finale (`finale.type: 'story'`, clock-driven, drawn inside the strip) celebrate. Reuse `S.celebrate` / `S.cT` for that.
5. Preview with `story-lab.html` (open it in a browser, scrub the slider, try 390px wide), then in the real page. Check scrolling back rewinds the scene.

Orientation: the engine does not care. The first template is horizontal (bottom strip). A vertical story would host the same canvas in a side strip like `js/vertical.js`; not built yet.
