<p align="center">
  <img src="./assets/primeape94-mascot.svg" width="200" alt="Primeape94, a metal ape raising a fist: the signature of Jayakrishna Ichapurapu">
</p>

# 🎬 PageHugg

**A story strip for the edge of any website.** PageHugg adds a thin animated scene along the bottom (or down the side) of a web page. The scene is tied to the scroll bar: as the visitor reads down, the story moves forward; scroll back up and it rewinds; reach the end and it breaks out across the whole screen for a finale. No video files, no autoplay, no dependencies.

![PageHugg landing page: a bear builds the page in the story strip along the bottom](./assets/readme/landing.jpg)

---

## Watch it

**A template on a page.** The Corner Shop story plays along the bottom of an ordinary page as it scrolls: the bear opens the shop, the lights come on, and at the end the snacks fly out across the whole page.

[![Corner Shop: the strip plays as the page scrolls, then products scatter across the screen](./assets/readme/corner-shop-demo.gif)](./assets/readme/corner-shop-demo.mp4)

**The studio.** Browse the scene gallery while a strip plays along the bottom: here an order goes from a phone to the store to the door.

[![The studio: scrolling the scene gallery while the Order In strip plays](./assets/readme/studio-tour.gif)](./assets/readme/studio-tour.mp4)

Click either clip to open the full video.

---

## See it work

**Scroll down, the story moves forward.** On the landing page the strip is a bear who builds a small copy of the page, one block at a time. Every frame comes from how far down the page you are, so stopping freezes it and scrolling up rewinds it.

![Scrolling the landing page: the bear carries blocks and builds the page](./assets/readme/how-it-works.gif)

**Reach the end, the story takes over.** The strip finishes with a full-screen moment. On the landing page, every template bursts out of the bear's page and lands around the name; click one to play it.

![The finale: every template lands around the PageHugg name](./assets/readme/finale.jpg)

**Strips can run down the side, too.** Vertical PageHuggs live on the page's edge: a monkey on a rope, a parachutist, a spider on its thread.

![A vertical PageHugg: a monkey climbs down a rope along the right edge of the page](./assets/readme/vertical.jpg)

---

## On real-looking sites

Four complete websites for businesses that don't exist, each with its own strip. Open one from `demos/` and scroll to the end.

| | |
| --- | --- |
| [![The Milkweed Project](./assets/demos/monarch.jpg)](./demos/monarch.html) **The Milkweed Project**: a butterfly field guide. An egg becomes a caterpillar, a chrysalis and a monarch that flies off the page. | [![SwiftDrop](./assets/demos/swiftdrop.jpg)](./demos/swiftdrop.html) **SwiftDrop**: a delivery company. A dog runs the products to the end of the page and they scatter everywhere. |
| [![Orbit Halo One](./assets/demos/orbit.jpg)](./demos/orbit.html) **Orbit Halo One**: a headphone launch. A bear counts down and a rocket crosses the whole screen. | [![Five Days of Light](./assets/demos/diwali.jpg)](./demos/diwali.html) **Five Days of Light**: a Diwali guide. Rama and Ravana play out along the bottom as you read. |

---

## The template library

21 ready-made stories: legends and sagas, and business stories with a bear, dog or cat mascot wearing your brand name. A few of them:

| | |
| --- | --- |
| ![Death of Evil](./assets/tpl/death-of-evil.jpg) **Death of Evil**: Rama faces Ravana under a blood moon; one arrow crosses the strip and the lamps come on. | ![Journey to the West](./assets/tpl/monkey-king.jpg) **Journey to the West**: a monk on a pilgrimage, a clever monkey king and a bull demon on the mountain road. |
| ![Timber Cascade](./assets/tpl/timber-cascade.jpg) **Timber Cascade**: the bear chops a tree that topples the next, and the last one crashes onto the page. | ![Night Shop](./assets/tpl/night-shop.jpg) **Night Shop**: open all night; a neon OPEN sign drops over your page. |
| ![Rocket Launch](./assets/tpl/rocket-launch.jpg) **Rocket Launch**: a bear counts down and launches a rocket across the whole page. | ![Launch Dash](./assets/tpl/launch-dash.jpg) **Launch Dash**: a dog sprints to the end of the page with your product box, throws it, and the products land all over the screen. |

Play any template on a sample page with `demos/player.html?story=<id>`, for example `demos/player.html?story=timber-cascade`.

---

## Quick start

There is no build step. Open the files directly, or serve the folder:

```bash
python3 -m http.server 4173    # then visit http://localhost:4173
```

| Page | What it is |
| --- | --- |
| `index.html` | The landing page, with its own PageHugg |
| `studio.html` | The scene gallery and builder: pick a scene, watch it play, edit it live, upload your own art, export it |
| `demos/` | The four demo sites and the template player |
| `business-templates.html` | The business stories with your brand name, colour and background |
| `story-lab.html` | Scrub any story frame by frame |

## Add one to your site

A command-line tool bundles the engine and one story into a single file:

```bash
node tools/fuse.js export timber-cascade    # writes dist/timber-cascade/
```

Upload `timber-cascade.fuse.js` next to your page and add one tag:

```html
<script src="timber-cascade.fuse.js"
        data-position="bottom"
        data-height="170"
        data-brand-name="Your Brand"
        data-brand-color="#e5443a"
        defer></script>
```

Other options include `data-bg` (`scene`, `clear`, `glass`, `dark`, `light`), `data-brand-products` (JSON) and `data-takeover="false"` to turn the full-screen ending off. The full list is in [`docs/STORY-KIT.md`](./docs/STORY-KIT.md).

The engine is about 57 KB minified and gzipped, plus about 1 KB per story.

## Write your own story

A story is one JSON file of characters, beats and a setting, in `stories/`. You can write it by hand or let a model draft it:

```bash
node tools/fuse.js new "A lighthouse keeper's last night on duty" --id lighthouse   # uses ANTHROPIC_API_KEY if set
node tools/fuse.js new story.txt --id lighthouse --prompt-only                      # or get a prompt for any model
node tools/fuse.js validate lighthouse   # every mistake comes with a fix
node tools/fuse.js preview lighthouse    # live lab that reloads when you save
node tools/fuse.js export lighthouse     # one file for your site
```

Career timelines work the same way: `node tools/fuse.js career my-journey`, then fill in your dates.

---

## How it works

Scroll progress, from 0 at the top to 1 at the bottom, drives everything: character positions, poses, props, camera, weather, light and the finale.

```js
progress = scrollY / (document.documentElement.scrollHeight - innerHeight);
```

Because each frame is a pure function of that number, the story keeps pace with the reader, waits when they stop and rewinds when they go back. There are no frame timings and nothing autoplays. `prefers-reduced-motion` is respected.

| File | Does what |
| --- | --- |
| `js/story-kit.js` | Turns a story spec into a scroll-driven strip: world, camera, beats, finale |
| `js/story-kit-actors.js`, `js/story-kit-animals.js` | Character rigs: people, giants, dragons, spirits, bear, dog, cat, props |
| `js/takeovers.js` | The twelve full-screen endings |
| `js/story-host.js` | Mounts a strip on any page from a script tag |
| `js/stage.js`, `js/main.js` | The studio's stage and how it is wired to scroll |
| `js/vertical.js` | Side strips: monkey, parachute, spider |
| `js/journey.js` | Order journeys: phone, store, driver, door |
| `tools/fuse.js` | The command-line tool: new, validate, preview, build, export |

---

## Use cases

- **Product launches:** a countdown and a rocket for your big day
- **Brand storytelling:** your mascot, wearing your brand name, does something memorable
- **Shops and delivery:** products scatter across the page at the end
- **Portfolios:** a career timeline that grows up as the reader scrolls
- **Culture and education:** legends and festivals told as the reader learns about them

---

## The author

**Jayakrishna Ichapurapu**, Sr. Software Engineering Manager.

[LinkedIn](https://www.linkedin.com/in/jayakrishnaichapurapu/) • [GitHub](https://github.com/jaykrishna316)

## License

MIT. See [LICENSE](./LICENSE). Use it, remix it, ship it.

**Questions?** Open an issue. **Want to contribute?** Fork it, build a new story and send a pull request.

---

[![TrapR code fingerprinted notice](docs/assets/trapr-badge.png)](https://github.com/jaykrishna316/TrapR)
