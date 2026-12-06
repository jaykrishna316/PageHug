/* studio.html: Templates gallery by default; #home shows the old intro. */
(function () {
  'use strict';
  function showView() {
    var view = location.hash === '#home' ? 'home' : 'templates';
    if (document.body.getAttribute('data-view') !== view) { document.body.setAttribute('data-view', view); window.scrollTo(0, 0); }
  }
  window.addEventListener('hashchange', showView);
  showView();
})();
