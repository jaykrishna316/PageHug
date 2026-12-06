#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-080b9837
/* Reads a real web page (from YOUR machine, so no browser limits) and prints what the
   Fuse "From a website" tab needs.   Usage:  node tools/site-to-scene.js https://example.com
   Node 18+ (uses the built-in fetch). Paste the printed JSON into the tab's "Paste the script result" box. */
const fs = require('fs'), path = require('path');
const { suggest, brief } = require('../js/site-intel.js');

const url = process.argv[2];
if (!url) { console.error('Usage: node tools/site-to-scene.js <url|file.html>'); process.exit(1); }

const meta = (html, re) => { const m = html.match(re); return m ? decode(m[1]).trim() : ''; };
const decode = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const pick = (html, name) => meta(html, new RegExp('<meta[^>]+(?:name|property)=["\']' + name + '["\'][^>]*content=["\']([^"\']*)["\']', 'i')) ||
                             meta(html, new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:name|property)=["\']' + name + '["\']', 'i'));

(async () => {
  let html;
  if (fs.existsSync(url)) html = fs.readFileSync(url, 'utf8');
  else {
    const res = await fetch(/^https?:/i.test(url) ? url : 'https://' + url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; FuseSceneReader/1.0)' }, redirect: 'follow' });
    if (!res.ok) throw new Error('The site answered ' + res.status);
    html = await res.text();
  }
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<(h1|h2|h3|title|p|li|a|button)[^>]*>/gi, ' | ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const input = {
    url,
    title: meta(html, /<title[^>]*>([^<]*)<\/title>/i),
    description: pick(html, 'description') || pick(html, 'og:description'),
    siteName: pick(html, 'og:site_name'),
    themeColor: pick(html, 'theme-color'),
    image: pick(html, 'og:image'),
    text: decode(text).slice(0, 6000)
  };
  const result = suggest(input);
  const out = { input, result, brief: brief(result, input) };
  const dir = path.join(__dirname, '..', 'scenes-from-sites');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, result.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.json');
  fs.writeFileSync(file, JSON.stringify(out, null, 2));
  console.error('Looks like: ' + result.categoryLabel + '  (spotted: ' + result.because.join(', ') + ')');
  console.error('Best scenes to start from: ' + result.picks.join(', '));
  console.error('Saved ' + file + '\nPaste the JSON below into the tab, or hand the "brief" field to your AI agent.\n');
  console.log(JSON.stringify(out.input.text ? { ...out, input: { ...input, text: input.text.slice(0, 1500) } } : out, null, 2));
})().catch(e => { console.error('Could not read that page: ' + e.message); process.exit(1); });
