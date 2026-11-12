# Story Kit: write a story, get a scroll-driven strip

A **story spec** is one JSON file. The renderer (`js/story-kit.js`) turns it into a short
animated scene that plays in a thin strip while the reader scrolls. Nobody writes canvas
code: you describe *who is where, doing what, when*.

```
story text ──▶ stories/<id>.spec.json ──▶ preview ──▶ export ──▶ <id>.fuse.js (any website)
   (you / a model)       (validated)       (live lab)    (one file + paste-in tag)
```

## The idea in one minute

- **Time is scroll.** `at` is scroll position from `0` (top) to `1` (bottom). Everything is keyframed on it.
- **The stage is a side view.** Characters stand on a ground line. `x` runs across the stage: `0` left edge, `1` right edge (slightly outside, `-0.1` or `1.1`, is just off screen).
- **Actors have a tracklist.** `{"at":0.30,"x":0.4,"do":"aim"}` means: by scroll 0.30, be at x 0.4 and be aiming. Between two keys the actor glides, and if `x` changes they walk or run by themselves.
- **Events are things that happen once:** a projectile flies, a shockwave spreads, lightning, a shake, a flash.
- **Beats are the captions** (the storyboard). The *finale* plays after `finale.at` (default `0.965`), driven by the clock instead of scroll.
- Everything is a pure function of scroll, so it scrubs backwards perfectly.

## Fields

```jsonc
{
  "kit": 1,
  "id": "narakasura",                     // kebab-case, used for file names
  "name": "Narakasura",                   // display title
  "tagline": "One line for the gallery.",

  "beats": [                              // 5 to 9. Each starts where the last ends.
    { "from": 0.00, "caption": "Present tense, under 60 characters" },
    { "from": 0.14, "caption": "..." }
  ],

  "world": {
    "sky": [ {"at":0,"t":"blood"}, {"at":0.86,"t":"night"}, {"at":0.965,"t":"dawn"} ],  // blends between keys
    "far": "mountains",                   // distant silhouette
    "mid": "fort", "midAt": 0.84,         // landmark cluster and where it stands (0..1)
    "ground": "stone",
    "props": ["braziers","flags"],        // planted things
    "weather": ["embers"],                // ambient life
    "birds": "bats",
    "moon": true, "stars": true,
    "accent": "#e0a43c",                  // gold/trim colour for buildings and flags
    "lightning": [0.05, 0.27]             // scroll positions of lightning
  },

  "actors": [ { "id":"hero", "kind":"human", "look":{...}, "track":[...] } ],  // 1 to 5

  "camera": [ {"at":0,"focus":"all","zoom":1} ],   // optional; "all" frames everyone visible

  "events": [ ... ],

  "finale": { "type":"lamps", "at":0.965, "word":"Light returns", "note":"One more line" }
}
```

### Actors

```jsonc
{ "id": "krishna", "kind": "human",       // human | giant | dragon | spirit
  "look": {
    "skin": "#3a6fb5", "cloth": "#e8b02c",  // cloth = skirt/dhoti/trousers
    "top": "#3a6fb5",                      // tunic (same as skin looks bare-chested)
    "accent": "#f2c64a",                   // crown, belt, trim
    "hair": "none|bun|long", "headgear": "none|crown|turban|hood|helmet|horns",
    "cape": "#5a0e1a",                     // optional colour
    "held": "none|bow|sword|staff|torch|spear|shield|lamp|mace|chakra",
    "build": "slim|average|strong", "scale": 1,
    "glow": "#9be8ff",                     // eyes + aura colour (casting, demons)
    "heads": 1, "arms": 2                  // giants only: up to 10 heads, 20 arms
  },
  "track": [
    { "at": 0.00, "x": -0.1, "do": "hidden" },
    { "at": 0.10, "x": -0.06, "do": "walk" },
    { "at": 0.29, "x": 0.38, "do": "idle" },
    { "at": 0.96, "x": 0.38, "do": "celebrate", "face": "auto" }   // face: left|right|auto (auto = toward the nearest other actor)
  ] }
```

`do` states: `hidden idle walk run aim draw attack cast hurt kneel fall dissolve celebrate roar`.
`walk`/`run` are shown automatically whenever `x` changes, so use `idle` when an actor stops.
For dragons `y` (0..1) is flying height; `roar` and `attack` breathe fire. Spirits are floating lights.

### Events

| `type` | fields | notes |
|---|---|---|
| `projectile` | `at`, `from`, `to`, `style`, `dur`, `color?`, `hit?` | `from`/`to` are actor ids (or an `x` number). It lands at `at + dur` and bursts. |
| `shockwave` | `at`, `from`, `dur`, `color?` | a ring of force along the ground |
| `burst` | `at`, `from`, `color?`, `count?` | sparks at an actor |
| `lightning` | `at`, `x?` | sky bolt + flash |
| `shake` | `at`, `amp`, `dur` | camera shake (projectile hits already shake a little) |
| `flash` | `at`, `dur`, `color?` | whole-screen flash |

### Finale types

`lamps` (rows of oil lamps light up outward from where the villain fell), `fireworks`, `petals`, `sunrise`, `stars`, `none`.

## Craft rules that make stories read well

1. **Five to nine beats**, each one idea. Captions are one short sentence, present tense.
2. **Heroes enter from the left, the subject of the story stands at the right.** Put the `mid` landmark at the villain's x (`midAt`).
3. **A story needs a turn and a payoff.** Build tension, show the hero act, show the result, then let the finale breathe.
4. **Time reactions.** If a shot lands at `at + dur`, set the target to `hurt` at about that moment.
5. **Archery:** `aim` → `draw` (hold at least 0.06) → fire the `arrow` event as the draw ends → back to `aim`. Throws: `attack` just before the projectile.
6. **A villain's end:** `hurt` → `kneel` → `fall` → `dissolve`, each 0.04 to 0.06 apart, finishing before `finale.at`.
7. **Sky tells the mood.** Evil: `blood`, `night`, `storm`. Hope: shift to `dawn` or `gold` across the last beat.
8. Leave the last 3.5% of scroll for the finale. Stay under 4 actors; the strip is small.
9. Use the weather, birds and props that suit the place, but don't add all of them.

## Commands

```bash
node tools/fuse.js new "<your story>" --id my-story    # generate (uses ANTHROPIC_API_KEY if set)
node tools/fuse.js new story.txt --id my-story --prompt-only   # write a prompt for any model / agent
node tools/fuse.js validate my-story                   # errors come with fixes
node tools/fuse.js preview my-story                    # live lab; saves in the JSON reload instantly
node tools/fuse.js build                               # add every spec to the Fuse gallery
node tools/fuse.js export my-story                     # dist/my-story/: bundle + demo + snippet + README
```

## Beyond the vocabulary

The kit covers a lot, but a one-of-a-kind scene (like `js/story-death-of-evil.js`, with its
ten-headed demon) can still be hand-drawn as a template: register `{id, label, beats, draw(g,S)}`
with `FUSE.Story.register`. Hand-drawn templates export with the same command.

---

## Career timelines (dates in, journey out)

For a portfolio, résumé page or "our story" page there is a second format that needs no
drawing at all: you give dates, a person walks through them as the page scrolls.

```
node tools/fuse.js career my-journey      # writes stories/my-journey.career.json
node tools/fuse.js preview my-journey     # live lab, reloads when you save
node tools/fuse.js export my-journey      # dist/my-journey/ with the one-file bundle
```

```json
{
  "career": 1, "id": "my-journey", "name": "My Journey",
  "person": { "name": "Alex", "hair": "short", "skin": "#c98a5e", "shirt": "#2f6a8a" },
  "scale": "time",
  "milestones": [
    { "kind": "born",    "from": "1993-06", "label": "Born", "place": "Austin, Texas" },
    { "kind": "school",  "from": "1998", "to": "2011", "label": "School years", "org": "Lincoln High" },
    { "kind": "college", "from": "2011", "to": "2015", "label": "B.S. Computer Science", "org": "State University" },
    { "kind": "job",     "from": "2015-07", "to": "2018-03", "label": "Software Engineer", "org": "Acme Labs" },
    { "kind": "job",     "from": "2018-06", "to": "present", "label": "Engineering Manager", "org": "Globex" }
  ],
  "finale": { "type": "fireworks", "word": "Today", "note": "and the best chapter is the next one" }
}
```

- **Dates** are `"YYYY"` or `"YYYY-MM"`. `"to"` is optional (a stage runs until the next one starts) and can be `"present"`. List stages in date order.
- **Kinds**: `born`, `school`, `college`, `job`, `promo`, `move`, `award`, `family`, `custom`. Each gets its own building or prop; every employer (`org`) gets its own colour.
- **`scale`**: `"time"` gives longer stages more scroll (a 13-year school stretch is longer than a 3-month move); `"even"` gives every stage the same share.
- **What you see**: a year counter and age along the top with a progress rail, a person who grows from a toddler to an adult, a skyline that fills in from rooftops to towers, a day that runs from sunrise to night, a graduation cap toss at the end of college, and a finale at the end of the page (`fireworks`, `confetti`, `stars`, `sunrise`, `none`) with the closing words.
- **Validation**: `node tools/fuse.js validate my-journey` names each mistake, lists allowed words and suggests the likely fix.
- **For an AI agent**: give it the person's résumé and the starter file; it only has to fill in `milestones`. Nothing else is needed to produce a good result.

Timelines export, embed and show up in the Fuse gallery exactly like story specs.

## The legends and sagas in `stories/`

Besides the Diwali stories, `stories/` ships with a Beowulf (`beowulf`), King Arthur (`excalibur`), the Cyclops episode of the Odyssey (`odyssey`), Journey to the West (`monkey-king`) and an original three-part saga (`ember-trilogy`). They are built only from public-domain myths and original characters, and are good worked examples of 3-actor fights, dragon cameos and multi-act sky changes. Copy one as a starting point.

## The mascot cast: bear, dog, cat and props

Two more actor kinds sit next to `human`, `giant`, `dragon` and `spirit`.

**`"kind": "animal"`** with `look.species`:

| species | what it is |
|---|---|
| `bear` | The PageHugger mascot, drawn front-on. It wears a shirt that says your brand (`look.label`, or `brand.name`) in `look.top` (or `brand.color`). Fur is `skin`, muzzle and belly `cloth`. |
| `dog` | Side-on quadruped with a bandana in `look.top`, floppy ear, wagging tail, run cycle. |
| `cat` | Side-on quadruped with a collar, pointed ears, whiskers, swishing tail. |

**`"kind": "prop"`** with `look.shape`: `tree`, `pine`, `box`, `stack`, `rocket`, `shop`, `sign`, `lamp`, `balloons`, `cup`, `present`, `snowman`, `piggy`, `plane`. A prop is a character that stands still. Its track `y` means "how much":

| shape | `y` (0..1) |
|---|---|
| `tree`, `pine` | chops taken. The notch grows. `do: "fall"` topples it in the direction it faces, leaving a stump. `do: "hurt"` shakes it |
| `box`, `present` | open (lid flaps / pops) |
| `rocket`, `balloons`, `plane` | altitude |
| `shop`, `lamp` | lit (the shop gets a neon OPEN sign and a glow) |
| `piggy` | coins dropping in |

New `do` states: `wave`, `open` (arms wide), `hug`, `sit`, `pounce`, `chop` (swings the held axe on a loop). New `held` items: `box`, `sign`, `axe`, `coffee`, `balloons`, `scissors`. A track keyframe can also carry its own `held`, so a dog can carry a box and then drop it: `{ "at": .9, "x": .86, "do": "celebrate", "held": "none" }`. Projectile styles `box` and `product` throw a carton or one of your products in a high arc.

Props that carry text (`shop`, `sign`, `box`) never mirror, whichever way they face.

## Brand, background and the full-page takeover

Three optional top-level fields turn a story into a product page ending.

```json
"brand": { "name": "Your Brand Here", "color": "#ff5a36", "accent": "#ffffff", "tagline": "New drop. Free shipping.",
           "cta": { "label": "Shop the drop", "url": "https://example.com/shop" },
           "products": [ { "name": "Sneakers", "emoji": "👟", "price": "$89", "img": "optional image URL", "color": "#ffd0c0" } ] },
"background": "clear",
"takeover": { "style": "scatter", "at": 0.94, "anchor": "crate", "headline": "Meet the new drop", "sub": "Free shipping", "count": 12 }
```

**`brand`** is the only thing a customer has to change. Its name and colour go on the bear's shirt, the box badge, the shop sign, the takeover and the button. Whoever embeds the bundle can override it per site with `data-brand-name`, `data-brand-color`, `data-brand-tagline`, `data-brand-cta`, `data-brand-url` and `data-brand-products` (JSON), or `FuseStory.mount({ brand: {…} })`, or live with `handle.setBrand({…})`.

**`background`** is how the strip sits on the page (visitors and sites can override it with `data-bg`, `handle.setBackground(mode)` or the tuner):

| mode | look |
|---|---|
| `scene` | the full painted sky (what the older stories use) |
| `clear` | no sky at all: the page shows through. Only the ground, the buildings, the actors and a faint hill line are solid. Vignette and grain are off. |
| `glass` | a frosted, half-see-through sky over a light tint |
| `dark` | a darkened sky over a dark base |
| `light` | a pale daytime sky over a light base |

Stories made before this existed get a soft top fade instead, so `clear` and `glass` work on every story. The strip height and opacity controls keep working on top of any mode.

**`takeover`** is the full-page ending. When the reader reaches `takeover.at` a transparent canvas covers the viewport (clicks pass through it), plays the ending, and shows a headline card with a real button and a close ×. Scrolling back up removes it. It starts from `anchor` (an actor id: the thing that "lands": a box, a tree, a shop, a rocket) or from `origin` (0..1 across the page). Reduced-motion visitors get the finished frame.

| style | what happens |
|---|---|
| `scatter` | products fly out of the anchor in arcs and land as cards across the page, then bob |
| `tree-crash` | the anchor tree falls out of the strip, grows toward the reader and crashes across the page: shake, dust, leaves. `dir` is `left`/`right` |
| `bear-hug` | two huge bear paws slide in and hug the page edges, hearts float up |
| `neon-open` | the page dims, a neon OPEN sign drops and flickers on |
| `ribbon` | scissors snip a ribbon across the page, the halves swing down, confetti cannons fire |
| `rocket` | the anchor rocket crosses the whole page with a smoke trail and fireworks |
| `balloons` | balloons rise through the page |
| `coins` | coins rain down and bounce |
| `sale` | a giant stamp slams onto the page (page shake, shock ring, price tags) |
| `gifts` | gift boxes drop in, bounce and pop open, products spring out |
| `confetti` | confetti in the brand colours |

Make the last tree, box or rocket in the strip `hidden` at the exact moment the takeover starts: the overlay draws it from there, so the handoff looks like one object. See `stories/timber-cascade.spec.json` (the last tree is hidden at 0.85 and `takeover.at` is 0.85).

## The business templates

Thirteen ready stories, all `"background": "clear"`, all with a full-page ending. Open `business-templates.html` to try them with your own brand name and colour.

| id | cast | ending |
|---|---|---|
| `launch-dash` | dog carries a box to the end of the page and throws it | `scatter`: the products land everywhere |
| `cat-pounce` | cat stalks a gift box and pounces | `gifts` |
| `timber-cascade` | bear chops one tree; it falls on the next… the last lands on your page | `tree-crash` |
| `bear-hug-welcome` | the PageHugger bear waves, opens its arms, hugs | `bear-hug` |
| `corner-shop` | bear opens a convenience store | `scatter` of snacks |
| `night-shop` | night street, lamp, shop | `neon-open` |
| `grand-opening` | bear cuts the ribbon with giant scissors | `ribbon` |
| `coffee-cart` | bear carries a coffee over | `scatter` of café items |
| `rocket-launch` | countdown and launch | `rocket` |
| `balloon-party` | bear with balloons | `balloons` |
| `sale-blast` | bear plants a sale sign | `sale` |
| `piggy-coins` | bear feeds a piggy bank | `coins` |
| `holiday-gifts` | snow, snowman, a gift | `gifts` |

To make your own, copy the closest spec, change `brand`, and swap the actors' tracks. `node tools/fuse.js validate` tells you what to fix, and `node tools/fuse.js export <id>` gives you the one-file bundle (it includes the takeover engine).
