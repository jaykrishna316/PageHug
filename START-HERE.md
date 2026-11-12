# PageHugger update: business templates, mascot bear, takeovers

Unzip this over your project folder (`Default Project`). Every file keeps its path. Nothing here touches git.

New files: `js/story-kit-animals.js`, `js/takeovers.js`, `business-templates.html`, 13 files `stories/*.spec.json`.
Changed files: `js/story-kit.js`, `js/story-kit-schema.js`, `js/story-strip.js`, `js/story-host.js`, `js/stories-generated.js`, `stories/index.json`, `index.html`, `embed.html`, `story-lab.html`, `tools/fuse.js`, `docs/STORY-KIT.md`, `README.md`, `AGENTS.md`.

`README.md` and `AGENTS.md` are copies of the versions I last saw on your computer with one new section/row added. If you edited them since, merge by hand: add the "Business templates" row to AGENTS.md and the "Business templates with full-page endings" section to README.md.

Try it:

    python3 -m http.server 4181
    open http://localhost:4181/business-templates.html

Export one for any site:

    node tools/fuse.js export launch-dash
