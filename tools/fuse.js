#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-aed951c3
/* =========================================================================
   fuse.js — the Story Kit command line.  Zero dependencies (Node 18+).

     node tools/fuse.js new "<story text>" --id my-story      story -> spec (calls Claude if a key is set)
     node tools/fuse.js new story.txt --id my-story --prompt-only
                                                             write the prompt for ANY model / coding agent
     node tools/fuse.js validate my-story                      check a spec, with fix-it hints
     node tools/fuse.js build                                  register every spec in the Fuse gallery
     node tools/fuse.js preview [my-story]                     live lab: edit the JSON, see it update
     node tools/fuse.js export my-story [--out dist/my-story]  a bundle you can drop into any website
     node tools/fuse.js career my-journey                      a career/life timeline from dates (edit stories/my-journey.career.json)
     node tools/fuse.js list                                   stories in this repo
     node tools/fuse.js vocab                                  every allowed word, with meanings

   Environment: ANTHROPIC_API_KEY (to generate), FUSE_MODEL (default claude-sonnet-5-5),
                ANTHROPIC_BASE_URL (optional proxy / test server).
   ========================================================================= */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
const Schema = require(path.join(ROOT, 'js', 'story-kit-schema.js'));
const CareerSchema = require(path.join(ROOT, 'js', 'story-career-schema.js'));
const args = process.argv.slice(2);
const cmd = args[0];
const flag = n => args.includes('--' + n);
const opt = n => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : null; };
const positional = args.slice(1).filter((a, i, arr) => !a.startsWith('--') && !(i > 0 && arr[i - 1].startsWith('--') && ['id', 'name', 'out', 'model', 'port', 'tries', 'position', 'height'].includes(arr[i - 1].slice(2))));
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const specPath = id => path.join(ROOT, 'stories', id + '.spec.json');
const careerPath = id => path.join(ROOT, 'stories', id + '.career.json');
const C = { dim: s => '\x1b[2m' + s + '\x1b[0m', ok: s => '\x1b[32m' + s + '\x1b[0m', bad: s => '\x1b[31m' + s + '\x1b[0m', warn: s => '\x1b[33m' + s + '\x1b[0m', b: s => '\x1b[1m' + s + '\x1b[0m' };
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function die(msg) { console.error(C.bad('✖ ') + msg); process.exit(1); }

/* ---------- vocabulary / prompt ------------------------------------------------ */
function vocabText() {
  const V = Schema.VOCAB, D = Schema.DOC, out = [];
  Object.keys(V).forEach(k => {
    out.push('### ' + k);
    V[k].forEach(w => out.push('- `' + w + '`' + (D[k] && D[k][w] ? ' — ' + D[k][w] : '')));
    out.push('');
  });
  return out.join('\n');
}
function buildPrompt(storyText, id, name) {
  const doc = rd('docs/STORY-KIT.md');
  const example = rd('stories/narakasura.spec.json');
  const system = [
    'You are the story director for the Fuse Story Kit. You turn a short story into a **story spec**: one JSON object that a renderer plays, as the reader scrolls, in a thin side-view strip (about 170px tall, 1300px wide).',
    '',
    'Reply with ONLY the JSON object. No prose, no markdown fences.',
    '',
    doc,
    '',
    '## Every allowed word',
    '',
    vocabText(),
    '## A complete, valid example',
    '',
    '```json',
    example.trim(),
    '```'
  ].join('\n');
  const user = [
    'Make a story spec.',
    'id: ' + id,
    name ? 'name: ' + name : 'name: (choose a short, evocative title)',
    '',
    'THE STORY:',
    storyText.trim()
  ].join('\n');
  return { system, user };
}
function extractJSON(text) {
  let t = String(text).trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('no JSON object found in the reply');
  return JSON.parse(t.slice(a, b + 1));
}

/* extra checks the schema cannot do: does the script make sense? */
function lint(spec) {
  const notes = [];
  const actor = id => spec.actors.find(a => a.id === id);
  function stateAt(a, p) { let k = a.track[0]; a.track.forEach(t => { if (t.at <= p) k = t; }); return k; }
  spec.events.forEach((e, i) => {
    if (e.type === 'projectile' || e.type === 'shockwave' || e.type === 'burst') {
      const from = typeof e.from === 'string' ? actor(e.from) : null;
      if (from && stateAt(from, e.at).do === 'hidden') notes.push('events[' + i + ']: "' + from.id + '" is hidden at ' + e.at + ', so the ' + e.type + ' starts from nowhere. Make it enter earlier.');
      if (e.type === 'projectile' && typeof e.to === 'string') { const to = actor(e.to); if (to && stateAt(to, e.at + e.dur).do === 'hidden') notes.push('events[' + i + ']: the target "' + to.id + '" is hidden when the shot lands.'); }
    }
    if (e.type === 'projectile' && typeof e.from === 'string') {
      const from = actor(e.from), s = from && stateAt(from, e.at - 0.004);
      if (from && from.look.held === 'bow' && e.style === 'arrow' && s && !['draw', 'aim', 'attack'].includes(s.do)) notes.push('events[' + i + ']: "' + from.id + '" fires an arrow without a "draw" key just before ' + e.at + '. Add {"at":' + (e.at - 0.05).toFixed(3) + ',"do":"draw"}.');
    }
  });
  spec.actors.forEach(a => {
    const moves = a.track.some((k, i) => i && Math.abs(k.x - a.track[i - 1].x) > 0.02);
    if (!moves && a.track.every(k => k.do === 'hidden')) notes.push('actor "' + a.id + '" is never visible.');
  });
  const last = spec.beats[spec.beats.length - 1];
  const anyEnd = spec.actors.some(a => a.track.some(k => k.at > last.from - 0.2 && ['dissolve', 'fall', 'celebrate', 'kneel'].includes(k.do)));
  if (!anyEnd) notes.push('nothing visibly resolves near the end (no fall / dissolve / celebrate). Stories read best when the last beat shows the payoff.');
  return notes;
}
function report(v, extra) {
  v.errors.forEach(e => console.log(C.bad('  ✖ ') + e));
  v.warnings.forEach(e => console.log(C.warn('  ! ') + e));
  (extra || []).forEach(e => console.log(C.warn('  ~ ') + e));
}

/* ---------- commands -------------------------------------------------------------- */
async function cmdNew() {
  const src = positional[0];
  if (!src) die('usage: node tools/fuse.js new "<story text>" | story.txt --id my-story [--name "My Story"] [--prompt-only]');
  const text = fs.existsSync(src) && fs.statSync(src).isFile() ? fs.readFileSync(src, 'utf8') : src;
  if (text.trim().split(/\s+/).length < 12) die('the story is very short. Give it a few sentences: who, what they face, how it ends.');
  const id = slug(opt('id') || ''); if (!id) die('--id is required (a short kebab-case name, e.g. --id festival-of-lamps).');
  const name = opt('name');
  const prompt = buildPrompt(text, id, name);
  const key = process.env.ANTHROPIC_API_KEY;
  if (flag('prompt-only') || !key) {
    const out = path.join(ROOT, 'stories', id + '.prompt.md');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, '# Prompt for story "' + id + '"\n\nPaste everything under **SYSTEM** as the system prompt (or the first message) and **USER** as the next message.\nSave the reply as `stories/' + id + '.spec.json`, then run `node tools/fuse.js validate ' + id + '`.\n\n## SYSTEM\n\n' + prompt.system + '\n\n## USER\n\n' + prompt.user + '\n');
    console.log(C.ok('✔ ') + 'wrote ' + C.b('stories/' + id + '.prompt.md') + (key ? '' : C.dim('  (no ANTHROPIC_API_KEY set, so nothing was sent)')));
    console.log('\nNext:\n  1. Give that file to any model, or to a coding agent: ' + C.dim('"read stories/' + id + '.prompt.md and write stories/' + id + '.spec.json"') + '\n  2. node tools/fuse.js validate ' + id + '\n  3. node tools/fuse.js preview ' + id);
    return;
  }
  const model = opt('model') || process.env.FUSE_MODEL || 'claude-sonnet-5-5', tries = +(opt('tries') || 3);
  const base = (process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/$/, '');
  const messages = [{ role: 'user', content: prompt.user }];
  console.log(C.dim('asking ' + model + ' to direct "' + id + '" …'));
  let spec = null;
  for (let attempt = 1; attempt <= tries; attempt++) {
    const res = await fetch(base + '/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 8000, system: prompt.system, messages })
    });
    if (!res.ok) die('API error ' + res.status + ': ' + (await res.text()).slice(0, 400));
    const data = await res.json();
    const reply = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    let obj, problems = [];
    try { obj = extractJSON(reply); } catch (e) { problems = ['the reply was not valid JSON (' + e.message + '). Reply with only the JSON object.']; }
    if (obj) {
      obj.id = id; if (name) obj.name = name;
      const v = Schema.validate(obj);
      if (v.ok) { const notes = lint(v.spec); if (notes.length && attempt < tries) problems = notes.map(n => 'Script problem: ' + n); else { spec = obj; report(v, notes); break; } }
      else problems = v.errors;
    }
    console.log(C.warn('  attempt ' + attempt + ' needs fixes:') + '\n' + problems.map(p => '    - ' + p).join('\n'));
    messages.push({ role: 'assistant', content: reply });
    messages.push({ role: 'user', content: 'That spec has problems. Fix every one and reply with the complete corrected JSON object only:\n- ' + problems.join('\n- ') });
  }
  if (!spec) die('could not get a valid spec after ' + tries + ' tries. Run with --prompt-only and use another model, or edit the JSON by hand.');
  fs.mkdirSync(path.join(ROOT, 'stories'), { recursive: true });
  fs.writeFileSync(specPath(id), JSON.stringify(spec, null, 2) + '\n');
  console.log(C.ok('✔ ') + 'wrote ' + C.b('stories/' + id + '.spec.json'));
  cmdBuild(true);
  console.log('\nNext:\n  node tools/fuse.js preview ' + id + '\n  node tools/fuse.js export ' + id);
}

function loadSpec(id) {
  const p = specPath(id);
  if (!fs.existsSync(p)) die('no spec at stories/' + id + '.spec.json. Existing: ' + listSpecs().join(', '));
  let raw; try { raw = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { die('stories/' + id + '.spec.json is not valid JSON: ' + e.message); }
  return raw;
}
function listCareers() { return fs.existsSync(path.join(ROOT, 'stories')) ? fs.readdirSync(path.join(ROOT, 'stories')).filter(f => f.endsWith('.career.json')).map(f => f.replace('.career.json', '')) : []; }
function loadCareer(id) {
  const p = careerPath(id);
  if (!fs.existsSync(p)) die('no timeline at stories/' + id + '.career.json. Existing: ' + listCareers().join(', '));
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { die('stories/' + id + '.career.json is not valid JSON: ' + e.message); }
}
function cmdCareer() {
  const id = slug(positional[0] || ''); if (!id) die('usage: node tools/fuse.js career <id> [--name "My Journey"]   (then edit stories/<id>.career.json)');
  if (fs.existsSync(careerPath(id)) && !flag('force')) die('stories/' + id + '.career.json already exists (use --force to overwrite).');
  const c = JSON.parse(JSON.stringify(CareerSchema.STARTER)); c.id = id; c.name = opt('name') || id.replace(/-/g, ' ').replace(/\b\w/g, m => m.toUpperCase());
  fs.mkdirSync(path.join(ROOT, 'stories'), { recursive: true });
  fs.writeFileSync(careerPath(id), JSON.stringify(c, null, 2) + '\n');
  console.log(C.ok('✔ ') + 'wrote ' + C.b('stories/' + id + '.career.json') + C.dim('  (starter dates: replace them with yours)'));
  cmdBuild(true);
  console.log('\nNext:\n  edit the dates and places in stories/' + id + '.career.json\n  node tools/fuse.js preview ' + id + '\n  node tools/fuse.js export ' + id);
}
function listSpecs() { return fs.existsSync(path.join(ROOT, 'stories')) ? fs.readdirSync(path.join(ROOT, 'stories')).filter(f => f.endsWith('.spec.json')).map(f => f.replace('.spec.json', '')) : []; }

function cmdValidate() {
  const ids = positional.length ? positional : listSpecs().concat(listCareers());
  if (!ids.length) die('nothing to validate.');
  let bad = 0;
  ids.forEach(id => {
    if (listCareers().includes(id) && !listSpecs().includes(id)) {
      const v = CareerSchema.validate(loadCareer(id));
      console.log((v.ok ? C.ok('✔ ') : C.bad('✖ ')) + C.b(id) + C.dim(v.ok ? '  timeline, ' + v.spec.milestones.length + ' stages' : ''));
      report(v, []); if (!v.ok) bad++; return;
    }
    const raw = loadSpec(id), v = Schema.validate(raw);
    const notes = v.ok ? lint(v.spec) : [];
    console.log((v.ok ? C.ok('✔ ') : C.bad('✖ ')) + C.b(id) + C.dim(v.ok ? '  ' + v.spec.beats.length + ' beats, ' + v.spec.actors.length + ' actors, ' + v.spec.events.length + ' events' : ''));
    report(v, notes);
    if (!v.ok) bad++;
  });
  if (bad) process.exit(1);
}

function cmdBuild(quiet) {
  const ids = listSpecs(), specs = [], careers = [];
  ids.forEach(id => { const v = Schema.validate(loadSpec(id)); if (!v.ok) { console.log(C.warn('skipping ' + id + ' (invalid): run validate')); return; } specs.push(v.spec); });
  listCareers().forEach(id => { const v = CareerSchema.validate(loadCareer(id)); if (!v.ok) { console.log(C.warn('skipping ' + id + ' (invalid timeline): run validate')); return; } careers.push(JSON.parse(fs.readFileSync(careerPath(id), 'utf8'))); });
  const out = '/* generated by tools/fuse.js build — do not edit. Source: stories/*.spec.json and stories/*.career.json */\n(function () {\n  var specs = ' + JSON.stringify(specs) + ';\n  specs.forEach(function (s) { FUSE.StoryKit.register(s); });\n  var careers = ' + JSON.stringify(careers) + ';\n  if (FUSE.Career) careers.forEach(function (c) { FUSE.Career.register(c); });\n})();\n';
  fs.writeFileSync(path.join(ROOT, 'js', 'stories-generated.js'), out);
  fs.writeFileSync(path.join(ROOT, 'stories', 'index.json'), JSON.stringify(specs.map(s => s.id)) + '\n');
  fs.writeFileSync(path.join(ROOT, 'stories', 'careers.json'), JSON.stringify(careers.map(c => c.id)) + '\n');
  const total = specs.length + careers.length, names = specs.map(s => s.id).concat(careers.map(c => c.id));
  if (!quiet) console.log(C.ok('✔ ') + 'js/stories-generated.js — ' + total + ' stor' + (total === 1 ? 'y' : 'ies') + ' registered for the Fuse gallery: ' + names.join(', '));
  else console.log(C.ok('✔ ') + 'added to the gallery (js/stories-generated.js)');
}

function cmdList() {
  console.log(C.b('Spec stories') + C.dim(' (stories/*.spec.json)'));
  listSpecs().forEach(id => { const r = loadSpec(id); console.log('  ' + id + C.dim('  ' + (r.name || ''))); });
  console.log(C.b('Career timelines') + C.dim(' (stories/*.career.json)'));
  listCareers().forEach(id => { const r = loadCareer(id); console.log('  ' + id + C.dim('  ' + (r.name || ''))); });
  const hand = fs.readdirSync(path.join(ROOT, 'js')).filter(f => /^story-(?!kit|strip|host|career)[a-z0-9-]+\.js$/.test(f)).map(f => f.slice(6, -3));
  console.log(C.b('Hand-coded templates') + C.dim(' (js/story-<id>.js)'));
  hand.forEach(id => console.log('  ' + id));
}

function cmdVocab() { console.log(vocabText()); }

function mime(f) { return { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.md': 'text/markdown' }[path.extname(f)] || 'application/octet-stream'; }
function cmdPreview() {
  const id = positional[0], port = +(opt('port') || 4180);
  if (id && !listSpecs().includes(id) && !listCareers().includes(id) && !fs.existsSync(path.join(ROOT, 'js', 'story-' + id + '.js'))) die('unknown story "' + id + '". See: node tools/fuse.js list');
  cmdBuild(true);
  const server = http.createServer((req, res) => {
    let u = decodeURIComponent(req.url.split('?')[0]); if (u === '/') u = '/story-lab.html';
    const f = path.join(ROOT, path.normalize(u).replace(/^(\.\.[/\\])+/, ''));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': mime(f) + '; charset=utf-8', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res);
  });
  server.on('error', e => { if (e.code === 'EADDRINUSE') die('port ' + port + ' is busy. Try: --port ' + (port + 1)); die(e.message); });
  server.listen(port, () => {
    const url = 'http://localhost:' + port + '/story-lab.html' + (id ? '?story=' + id : '');
    console.log(C.ok('✔ ') + 'Story lab: ' + C.b(url) + C.dim('\n  Edit stories/' + (id || '<id>') + '.spec.json and save: the lab reloads it on its own. Ctrl+C to stop.'));
    const open = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start ""' : 'xdg-open';
    if (!flag('no-open')) { try { require('child_process').exec(open + ' "' + url + '"'); } catch (e) { /* ignore */ } }
  });
}

/* run the browser files in a sandbox so the tool can ask them for a poster image */
function sandbox(files) {
  const win = { FUSE: { propDefs: {}, scenes: [], art: {}, util: { esc: s => s } }, console, setTimeout, clearTimeout };
  win.window = win; win.self = win; win.document = { createElement: () => ({ getContext: () => ({}) }) };
  vm.createContext(win);
  files.forEach(f => vm.runInContext(rd(f), win, { filename: f }));
  return win;
}

function cmdExport() {
  const id = positional[0];
  if (!id) die('usage: node tools/fuse.js export <story-id> [--out dist/<id>] [--position bottom|top|inline] [--height 170]');
  const isCareer = listCareers().includes(id) && !listSpecs().includes(id), isSpec = listSpecs().includes(id), handFile = 'js/story-' + id + '.js';
  if (!isSpec && !isCareer && !fs.existsSync(path.join(ROOT, handFile))) die('unknown story "' + id + '". See: node tools/fuse.js list');
  let spec = null, label = id, finale = { word: '', note: '', at: 0.965 }, beats = [];
  const parts = [];
  parts.push('/* prelude: a tiny namespace so the bundle needs nothing from the page */\n(function(w){w.FUSE=w.FUSE||{};var F=w.FUSE;F.propDefs=F.propDefs||{};F.scenes=F.scenes||[];F.art=F.art||{};F.util=F.util||{esc:function(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",\'"\':"&quot;"}[c]})}};})(window);');
  parts.push(rd('js/story-strip.js'));
  if (isSpec) {
    const v = Schema.validate(loadSpec(id));
    if (!v.ok) { report(v); die('the spec is invalid; fix it first (node tools/fuse.js validate ' + id + ').'); }
    spec = v.spec; label = spec.name; finale = spec.finale; beats = spec.beats;
    parts.push(rd('js/story-kit-schema.js'), rd('js/story-kit-actors.js'), rd('js/story-kit.js'), rd('js/story-kit-animals.js'), rd('js/takeovers.js'));
    parts.push('/* the story */\nFUSE.StoryKit.register(' + JSON.stringify(spec) + ', { standalone: true });');
  } else if (isCareer) {
    const v = CareerSchema.validate(loadCareer(id));
    if (!v.ok) { report(v); die('the timeline is invalid; fix it first (node tools/fuse.js validate ' + id + ').'); }
    spec = v.spec; label = spec.name; finale = spec.finale;
    const sb0 = sandbox(['js/story-strip.js', 'js/story-kit-schema.js', 'js/story-kit-actors.js', 'js/story-kit.js', 'js/story-kit-animals.js', 'js/takeovers.js', 'js/story-career-schema.js', 'js/story-career.js']);
    beats = sb0.FUSE.Career.compile(spec).beats;
    parts.push(rd('js/story-kit-schema.js'), rd('js/story-kit-actors.js'), rd('js/story-kit.js'), rd('js/story-kit-animals.js'), rd('js/takeovers.js'), rd('js/story-career-schema.js'), rd('js/story-career.js'));
    parts.push('/* the timeline */\nFUSE.Career.register(' + JSON.stringify(JSON.parse(fs.readFileSync(careerPath(id), 'utf8'))) + ', { standalone: true });');
  } else {
    parts.push(rd(handFile));
    const sb = sandbox(['js/story-strip.js', handFile]), t = sb.FUSE.Story.templates[id];
    if (!t) die(handFile + ' did not register a story named "' + id + '".');
    label = t.label || id; beats = t.beats || [];
    const sc = sb.FUSE.scenes.find(s => s.id === id); if (sc && sc.finale) finale = { word: sc.finale.word || '', note: sc.finale.note || '', at: (sc.timing && sc.timing.finaleAt) || 0.965 };
  }
  parts.push(rd('js/story-host.js'));
  const header = '/*! Fuse story bundle: "' + label + '" (' + id + ')\n * One file. Add it to any page:\n *   <script src="' + id + '.fuse.js" data-position="bottom" data-height="170" defer></script>\n * Options (see README.md): data-position, data-height, data-scroll, data-section, data-scroller, data-captions, data-banner, data-reserve, data-theme\n * Built with Fuse Story Kit. */\n';
  const code = header + parts.join('\n\n;\n\n') + '\n';

  const out = path.resolve(ROOT, opt('out') || path.join('dist', id));
  fs.mkdirSync(out, { recursive: true });
  const bundleName = id + '.fuse.js';
  fs.writeFileSync(path.join(out, bundleName), code);

  /* poster */
  let poster = '';
  try {
    if (isSpec) { const sb = sandbox(['js/story-strip.js', 'js/story-kit-schema.js', 'js/story-kit-actors.js', 'js/story-kit.js', 'js/story-kit-animals.js', 'js/takeovers.js']); poster = sb.FUSE.StoryKit.thumb(spec); }
    else if (isCareer) { const sb = sandbox(['js/story-strip.js', 'js/story-kit-schema.js', 'js/story-kit-actors.js', 'js/story-kit.js', 'js/story-kit-animals.js', 'js/takeovers.js', 'js/story-career-schema.js', 'js/story-career.js']); poster = sb.FUSE.Career.thumb(spec); }
    else { const sb = sandbox(['js/story-strip.js', handFile]), key = Object.keys(sb.FUSE.art)[0]; poster = key ? sb.FUSE.art[key] : ''; }
  } catch (e) { poster = ''; }
  if (poster) fs.writeFileSync(path.join(out, 'poster.svg'), poster);

  const position = opt('position') || 'bottom', height = opt('height') || '170';
  const tag = '<script src="' + bundleName + '" data-position="' + position + '" data-height="' + height + '" defer></script>';
  fs.writeFileSync(path.join(out, 'snippet.html'), '<!-- Fuse story: ' + label + '. Paste before </body> and upload ' + bundleName + ' next to your page. -->\n' + tag + '\n');
  fs.writeFileSync(path.join(out, 'transcript.md'), '# ' + label + '\n\n' + (spec && spec.tagline ? spec.tagline + '\n\n' : '') + beats.map((b, i) => (i + 1) + '. ' + b.caption).join('\n') + '\n' + (finale.word ? '\n**' + finale.word + '**' + (finale.note ? ' — ' + finale.note : '') + '\n' : ''));
  if (isSpec) fs.writeFileSync(path.join(out, 'story.spec.json'), JSON.stringify(spec, null, 2) + '\n');
  if (isCareer) fs.writeFileSync(path.join(out, 'timeline.career.json'), fs.readFileSync(careerPath(id), 'utf8'));

  const lorem = ['The page you are reading is ordinary content. The strip at the bottom is the story, and it moves only when you scroll.', 'Nothing here is video. It is drawn live from a small script, so it stays sharp at any size and scrubs backward as smoothly as it plays forward.', 'Your own page keeps its layout: the bundle adds one fixed strip and reserves room for it, so footers and buttons are never covered.', 'Put it at the top instead, inline inside a section, or tie it to a single section instead of the whole page. See the README for every option.', 'Keep scrolling. The ending is worth it.'];
  const demo = '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + label + ' — Fuse story demo</title>\n<style>body{margin:0;font:18px/1.65 Georgia,"Times New Roman",serif;color:#2a2230;background:#faf6ee}main{max-width:660px;margin:0 auto;padding:12vh 22px 20vh}h1{font:700 clamp(34px,6vw,56px)/1.05 system-ui,sans-serif;margin:0 0 .4em}p{margin:0 0 1.6em}.k{font:600 12px system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#a07a2a;margin-bottom:.8em}section{min-height:60vh}</style></head>\n<body><main><div class="k">Fuse story · demo page</div><h1>' + label + '</h1>\n' + lorem.map((t, i) => '<section><p>' + t + '</p>' + (i === 0 ? '<p><em>Scroll down.</em></p>' : '') + '</section>').join('\n') + '\n</main>\n' + tag + '\n</body></html>\n';
  fs.writeFileSync(path.join(out, 'demo.html'), demo);

  const readme = [
    '# ' + label + ' — Fuse story bundle', '',
    'A short story that plays in a thin strip on your page as people scroll. One JavaScript file, no dependencies, no build step.', '',
    '## 1. Add it', '',
    '1. Upload **`' + bundleName + '`** to your site (same folder as the page is simplest).',
    '2. Paste this just before `</body>`:', '', '```html', tag, '```', '',
    'Open `demo.html` in a browser to see it working before you touch your site.', '',
    '## 2. Where to paste it', '',
    '| Site type | Where |', '|---|---|',
    '| Plain HTML | before `</body>` in each page that should show it |',
    '| WordPress | Appearance → Theme File Editor → `footer.php`, or a plugin like "Insert Headers and Footers" (footer box). Upload the `.js` in Media and use its URL as `src` |',
    '| Shopify | Online Store → Themes → Edit code → `theme.liquid`, before `</body>`. Upload the `.js` under Assets and use `{{ \'' + bundleName + '\' | asset_url }}` |',
    '| Webflow / Squarespace / Wix | Site settings → Custom code → Footer. Host the `.js` (Webflow assets, a CDN, or your server) and use its URL |',
    '| React / Next.js / Vue | load once on the client: `useEffect(() => { const s = document.createElement("script"); s.src = "/' + bundleName + '"; s.dataset.position = "bottom"; document.body.appendChild(s); return () => s.remove(); }, [])` |', '',
    '## 3. Options', '',
    'Set them as `data-*` attributes on the script tag (or pass the same names to `FuseStory.mount({...})`).', '',
    '| Attribute | Values | Default | What it does |', '|---|---|---|---|',
    '| `data-position` | `bottom`, `top`, `inline` | `bottom` | fixed strip along an edge, or inside an element |',
    '| `data-target` | CSS selector | — | where an `inline` strip goes, e.g. `#story-here` |',
    '| `data-height` | pixels | `170` (`130` on phones) | strip height |',
    '| `data-scroll` | `page`, `section`, `horizontal`, `manual` | `page` | what drives the story |',
    '| `data-section` | CSS selector | — | for `section`: the story plays while this element crosses the screen |',
    '| `data-scroller` | CSS selector | the page | for `horizontal`: the element that scrolls sideways |',
    '| `data-captions` | `true`/`false` | `true` | the one-line caption for each beat |',
    '| `data-banner` | `true`/`false` | `true` | the closing words at the end |',
    '| `data-reserve` | `true`/`false` | `true` | adds page padding so the strip never covers content |',
    '| `data-theme` | `dark`, `light` | `dark` | caption pill colours |',
    '| `data-bg` | `scene`, `clear`, `glass`, `dark`, `light` | the story\'s own | how the strip sits on the page: `clear` = transparent sky, only the ground and scene objects are solid; `glass` = frosted |',
    '| `data-opacity` | `0.2` to `1` | `1` | fade the whole strip |',
    '| `data-brand-name`, `data-brand-color`, `data-brand-tagline`, `data-brand-cta`, `data-brand-url` | text / hex colour / URL | from the story | your brand: it goes on the bear\'s shirt, the takeover colours and the button |',
    '| `data-brand-products` | JSON, e.g. `[{"name":"Latte","emoji":"☕","price":"$4"}]` | the story\'s | the products that fly out in a scatter ending (`img` can be an image URL) |',
    '| `data-takeover` | `false` | on | turns the full-page ending off |',
    '| `data-controls` | `true` | off | a small tuner on the strip: background, height, opacity, brand name and colour, replay |',
    '| `data-auto` | `false` | — | do not mount automatically; call `FuseStory.mount()` yourself |', '',
    '### From your own code', '', '```js', 'const story = FuseStory.mount({ story: "' + id + '", position: "inline", target: "#story-here", scroll: "section", section: "#chapter-2" });', 'story.setProgress(0.5); // only with scroll: "manual"', 'story.destroy();', '```', '',
    '## Good to know', '',
    '- **Accessibility.** The strip is decorative (`aria-hidden` canvas with a descriptive label); `transcript.md` has the story as plain text for a visible or hidden text version. Visitors who prefer reduced motion get a still, non-flickering version.',
    '- **Performance.** One canvas, drawn only while the tab is visible; it lowers its own pixel density if a device struggles.',
    '- **Clicks.** The strip ignores the mouse, so it never blocks buttons underneath.',
    '- **Content-Security-Policy.** Needs nothing but permission to load the one script. No network calls, no cookies, no tracking.',
    '- **Name clashes.** The bundle uses two globals, `FUSE` and `FuseStory`.', '',
    '## Files', '',
    '- `' + bundleName + '` — the whole thing (' + (Buffer.byteLength(code) / 1024).toFixed(0) + ' KB, ' + (zlib.gzipSync(code).length / 1024).toFixed(0) + ' KB gzipped)',
    '- `demo.html` — try it',
    '- `snippet.html` — the paste-in tag',
    poster ? '- `poster.svg` — a still image for link previews and galleries' : '',
    '- `transcript.md` — the story as text' + (isSpec ? '\n- `story.spec.json` — the editable story: change it in the Fuse repo and export again' : '') + (isCareer ? '\n- `timeline.career.json` — your dates and places: edit them in the Fuse repo and export again' : ''), '',
    '*Made with Fuse Story Kit.*', ''
  ].filter(l => l !== null).join('\n');
  fs.writeFileSync(path.join(out, 'README.md'), readme);

  console.log(C.ok('✔ ') + 'exported ' + C.b(label) + ' → ' + path.relative(process.cwd(), out));
  fs.readdirSync(out).forEach(f => console.log('    ' + f.padEnd(22) + C.dim((fs.statSync(path.join(out, f)).size / 1024).toFixed(1) + ' KB')));
  console.log('\nPaste this on any site (with ' + bundleName + ' uploaded next to the page):\n\n  ' + C.b(tag) + '\n');
}

(async () => {
  try {
    switch (cmd) {
      case 'new': await cmdNew(); break;
      case 'career': cmdCareer(); break;
      case 'validate': cmdValidate(); break;
      case 'build': cmdBuild(); break;
      case 'preview': cmdPreview(); break;
      case 'export': cmdExport(); break;
      case 'list': cmdList(); break;
      case 'vocab': cmdVocab(); break;
      default:
        console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 18).join('\n').replace(/^   /gm, ''));
    }
  } catch (e) { die(e && e.stack || String(e)); }
})();
