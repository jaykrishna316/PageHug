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
