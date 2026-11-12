// Temporary debug script
(function() {
  var count = 0;
  setInterval(function() {
    count++;
    if (count > 30) return; // Stop after 15 seconds
    
    var hasFUSE = !!window.FUSE;
    var hasFUSEStage = !!(window.FUSE && window.FUSE.Stage);
    var hasFuseApp = !!window.fuseApp;
    var hasFuseAppApply = !!(window.fuseApp && window.fuseApp.apply);
    
    console.log('Debug #' + count + ':', {
      hasFUSE: hasFUSE,
      hasFUSEStage: hasFUSEStage, 
      hasFuseApp: hasFuseApp,
      hasFuseAppApply: hasFuseAppApply,
      scenesList: (window.FUSE && window.FUSE.scenes) ? window.FUSE.scenes.length : 0
    });
  }, 500);
})();
