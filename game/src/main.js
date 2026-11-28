// Boot the classic-script game and optionally replay a deterministic screenshot scene.
'use strict';
(function bootBarnyard() {
  const params = new URLSearchParams(location.search);
  const game = new GB.Game(document.getElementById('game'));
  const seed = Number(params.get('seed'));
  if (Number.isFinite(seed) && params.has('seed'))
    game.seed = seed;
  window.game = game;
  const shot = params.get('shot');
  if (['title', 'play1', 'play2', 'end'].includes(shot))
    window.shotResult = game.stageShot(shot);
  window.gameReady = true;
  requestAnimationFrame(game.frame);
})();
