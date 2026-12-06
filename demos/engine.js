/* Loads the story engine for a demo page, in order. Demo pages live in /demos, the engine in /js. */
(function () {
  var files = ['fuse-util', 'scenes', 'story-strip', 'story-kit-schema', 'story-kit-actors', 'story-kit', 'story-kit-animals',
    'takeovers', 'story-career-schema', 'story-career', 'stories-generated', 'story-death-of-evil'];
  files.forEach(function (f) { document.write('<script src="../js/' + f + '.js"><\/script>'); });
  document.write('<script src="../js/story-host.js" data-auto="false"><\/script>');
})();
