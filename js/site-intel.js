// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-2aaf28d3
/* =========================================================================
   site-intel.js — turns "what is this website about?" into a page-hugger.
   Pure logic (works in the browser and in Node). It looks at the address, the
   title / description / visible text you give it, scores categories by
   keyword, and recommends scenes + the words to put in them.
   ========================================================================= */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FUSE = Object.assign(root.FUSE || {}, { SiteIntel: factory() });
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CATS = {
    delivery:  { label: 'Food & delivery',     glyph: '🍔', item: '🍕', words: 'doordash ubereats uber eats grubhub postmates delivery deliver order restaurant menu pizza burger takeout takeaway meal kitchen courier dasher driver instacart gopuff foodpanda swiggy zomato', picks: ['jr-food', 'jr-store', 'gift'] },
    store:     { label: 'Convenience & retail', glyph: '🏪', item: '🛒', words: '7-eleven 7eleven convenience store stores grocery groceries snacks fuel gas gasoline slurpee rewards essentials pharmacy supermarket mart walmart target kroger costco aldi', picks: ['jr-seven', 'jr-store', 'ants'] },
    shop:      { label: 'Online shop',          glyph: '🛍', item: '👟', words: 'shop shopping cart checkout sale deals fashion apparel clothing shoes sneakers beauty jewelry accessories collection buy store amazon etsy shopify ebay', picks: ['monkey', 'ants', 'gift'] },
    parcel:    { label: 'Shipping & logistics', glyph: '📦', item: '📦', words: 'shipping freight logistics courier parcel package tracking warehouse fulfillment cargo mail post fedex ups dhl supply chain', picks: ['jr-parcel', 'chute', 'jr-store'] },
    cafe:      { label: 'Cafe & bakery',        glyph: '☕', item: '🥐', words: 'coffee cafe café bakery espresso roastery tea brunch dessert cake donut starbucks', picks: ['gift', 'ants', 'birthday'] },
    kids:      { label: 'Kids & learning',      glyph: '🎒', item: '📚', words: 'kids children school learn learning education classroom teacher student course tutoring toys parents family baby', picks: ['rocket', 'timeline', 'gift'] },
    pets:      { label: 'Pets',                 glyph: '🐶', item: '🦴', words: 'pet pets dog dogs puppy cat cats vet grooming adoption leash treats', picks: ['dogs', 'ants', 'monkey'] },
    travel:    { label: 'Travel & hotels',      glyph: '✈️', item: '🌴', words: 'travel flights flight hotel hotels trip vacation booking resort tours airline cruise airbnb destination', picks: ['chute', 'roadtrip', 'timeline'] },
    finance:   { label: 'Finance & insurance',  glyph: '💳', item: '💰', words: 'bank banking invest investing loan mortgage insurance credit card savings wealth finance fintech payments', picks: ['timeline', 'chute', 'jr-parcel'] },
    health:    { label: 'Health & fitness',     glyph: '💪', item: '🥗', words: 'gym fitness workout yoga health wellness nutrition clinic doctor therapy supplements running', picks: ['rocket', 'timeline', 'monkey'] },
    home:      { label: 'Home & property',      glyph: '🏠', item: '🔑', words: 'real estate property homes house apartment rent mortgage realtor interior furniture decor garden', picks: ['timeline', 'gift', 'jr-parcel'] },
    tech:      { label: 'Software & tech',      glyph: '💻', item: '⚡', words: 'software saas platform api cloud developer developers app apps ai analytics automation dashboard startup open source github', picks: ['rocket', 'spider', 'timeline'] },
    events:    { label: 'Music & events',       glyph: '🎟', item: '🎶', words: 'tickets concert festival music events live tour band theatre nightlife party', picks: ['rocket', 'gift', 'ants'] }
  };

  var STOP = { www: 1, com: 1, net: 1, org: 1, co: 1, io: 1, app: 1, shop: 0, store: 0, the: 1, my: 1, get: 1, try: 1, go: 1 };

  function words(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9À-ɏ\-+ ]+/g, ' '); }

  function brandFrom(url, siteName) {
    if (siteName) return String(siteName).trim().slice(0, 16);
    var host = '';
    try { host = new URL(/^https?:/i.test(url) ? url : 'https://' + url).hostname; } catch (e) { host = String(url || '').replace(/^https?:\/\//, '').split('/')[0]; }
    var parts = host.split('.').filter(function (p) { return p && !STOP[p]; });
    var core = (parts[0] || host || 'Your Brand').replace(/[-_]+/g, ' ');
    return core.replace(/\b\w/g, function (c) { return c.toUpperCase(); }).slice(0, 16);
  }

  function suggest(input) {
    input = input || {};
    var urlText = words(input.url).replace(/-/g, ' ');
    var body = words([input.title, input.description, input.about, input.text].join(' '));
    var scores = {};
    Object.keys(CATS).forEach(function (k) {
      var hit = [], score = 0;
      CATS[k].words.split(' ').forEach(function (w) {
        if (!w) return;
        var re = new RegExp('(^|[^a-z0-9])' + w.replace(/[-+]/g, '\\$&') + '(?![a-z0-9])', 'g');
        var inUrl = urlText.replace(/\./g, ' ').indexOf(w) >= 0 || urlText.replace(/[ .]/g, '').indexOf(w.replace(/[ -]/g, '')) >= 0 && w.length > 4;
        var inBody = (body.match(re) || []).length;
        if (inUrl) { score += 5; hit.push(w); }
        if (inBody) { score += Math.min(4, inBody); if (hit.indexOf(w) < 0) hit.push(w); }
      });
      scores[k] = { score: score, hits: hit.slice(0, 5) };
    });
    var ranked = Object.keys(scores).sort(function (a, b) { return scores[b].score - scores[a].score; });
    var top = scores[ranked[0]].score > 0 ? ranked[0] : 'shop';
    var cat = CATS[top];
    var brand = brandFrom(input.url, input.siteName);
    var desc = String(input.description || input.about || '').replace(/\s+/g, ' ').trim();
    var note = desc ? (desc.length > 70 ? desc.slice(0, 67).replace(/\s+\S*$/, '') + '…' : desc) : 'Fresh picks from ' + brand;
    var second = ranked[1] && scores[ranked[1]].score > 0 ? ranked[1] : null;
    return {
      brand: brand,
      category: top,
      categoryLabel: cat.label,
      because: scores[top].hits,
      alsoLooksLike: second ? { category: second, label: CATS[second].label } : null,
      picks: cat.picks.slice(),
      journey: { store: brand, glyph: cat.glyph, item: cat.item },
      finale: { word: top === 'delivery' || top === 'store' ? 'Order up' : 'Fresh from ' + brand, note: note },
      palette: { delivery: 'candy', store: 'amber', shop: 'candy', parcel: 'ice', cafe: 'amber', kids: 'candy', pets: 'amber', travel: 'ice', finance: 'ice', health: 'emerald', home: 'amber', tech: 'ice', events: 'candy' }[top],
      themeColor: input.themeColor || null,
      image: input.image || null
    };
  }

  function brief(res, input, sceneIds) {
    var lines = [
      'You are working in the Fuse repo (a vanilla HTML/CSS/JS scroll-story engine). Read AGENTS.md first.',
      '',
      'Goal: build a NEW page-hugger scene for ' + (input.url || res.brand) + '.',
      '',
      'What I know about the site:',
      '- Brand: ' + res.brand,
      '- Looks like: ' + res.categoryLabel + (res.alsoLooksLike ? ' (also ' + res.alsoLooksLike.label + ')' : ''),
      input.title ? '- Title: ' + input.title : '',
      input.description || input.about ? '- About: ' + (input.description || input.about) : '',
      input.themeColor ? '- Brand colour: ' + input.themeColor : '',
      '',
      'Closest existing scenes to start from: ' + res.picks.join(', ') + '.',
      '',
      'Requirements:',
      '- It lives at the edge of the page, not a full-height section. Horizontal (bottom strip) or vertical (side strip).',
      '- Tell a tiny story that fits what this business does, driven by scroll progress, with a finale near 96.5%.',
      '- The finale hands the visitor the product pictures (FUSE.products), like the ants / card / throw finales.',
      '- Add it as config + art in a new js file, register it in index.html, and run the Playwright check in AGENTS.md.',
      '',
      'Start by sketching the 4-5 story beats against scroll progress (0 to 1), then build it.'
    ];
    return lines.filter(function (l) { return l !== ''  || true; }).join('\n').replace(/\n{3,}/g, '\n\n');
  }

  return { suggest: suggest, brief: brief, categories: CATS };
});
