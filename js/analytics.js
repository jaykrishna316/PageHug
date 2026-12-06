// PageHugg site analytics (PostHog). Paste your project token below; while it is empty this file does nothing.
(function () {
  var TOKEN = 'phc_AodmPrMcz8QGPYuTJKxKBzME3x3C4HFbbBPaEF8g9sSz';                              // phc_... from PostHog > Project settings
  var HOST  = 'https://us.i.posthog.com';      // EU projects: https://eu.i.posthog.com
  if (!TOKEN || location.hostname === 'localhost' || location.hostname === '127.0.0.1') return;

  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset identify setPersonProperties group alias get_distinct_id get_property".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

  posthog.init(TOKEN, { api_host: HOST, defaults: '2026-08-30', person_profiles: 'identified_only' });

  // Landing: how far people read the story, and what they open.
  var hit = {};
  addEventListener('scroll', function () {
    var max = document.documentElement.scrollHeight - innerHeight;
    if (max <= 0) return;
    var pct = Math.round(scrollY / max * 100);
    [25, 50, 75, 100].forEach(function (m) {
      if (pct >= m && !hit[m]) { hit[m] = 1; posthog.capture('story_scrolled', { percent: m, page: location.pathname }); }
    });
  }, { passive: true });

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href], button');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/player\.html|demos\/|templates|studio|story-lab/.test(href))
      posthog.capture('story_opened', { href: href, label: (a.textContent || '').trim().slice(0, 60) });
    else if (a.id === 'copySnippet')
      posthog.capture('snippet_copied');
  });
})();
