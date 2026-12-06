# Deploying PageHugg on Cloudflare Pages

This folder is the whole site. There is no build step.

## Option A: upload in the dashboard
1. Cloudflare dashboard > Workers & Pages > Create > Pages > Upload assets.
2. Name the project (for example `pagehugg`) and drag this folder in.
3. Deploy. The site is live at `https://pagehugg.pages.dev`.

## Option B: connect the GitHub repo
1. Put the contents of this folder at the root of the repo (or in a `site/` folder).
2. Workers & Pages > Create > Pages > Connect to Git > pick `jaykrishna316/PageHugg`.
3. Framework preset: None. Build command: leave empty. Build output directory: `/` (or `site`).
4. Every push to main redeploys.

## Option C: command line
    npx wrangler pages deploy . --project-name pagehugg

## Pages in this folder
- `index.html`: the storybook landing page (what PageHugg is, how it works, video comparison, the bear strip along the bottom, the template burst at the end, demos and templates carousels)
- `studio.html`: the scene gallery and builder
- `demos/*.html`: the four demo sites, and `demos/player.html?story=<id>` for any template
- `_headers`: cache rules for fonts, images and scripts

Note: for link previews on social sites, change `og:image` in index.html to a full URL once you know your domain.
