// Emberfall Foundry — shots.js
// One job: the deterministic scenes behind ?shot=start|play|end. A screenshot
// run picks one, the game builds that world, steps it a fixed number of
// times, then freezes it so the captured frame is the same every run.

import { WATER, FIRE, LAVA, SAND } from './materials.js';

export function applyShot(game, name, seed) {
  game.shotMode = true;
  const sim = game.sim;
  if (name === 'start') {
    // The free-play yard, settled just enough to read: lava falling, the
    // pond spread, the bridge standing.
    game.startFreePlay();
    sim.rng = game.freshRng(seed);
    for (let i = 0; i < 150; i++) sim.step();
    game.selectMaterial(WATER);
  } else if (name === 'play') {
    // The timber tower mid-burn: lit at the base, flames climbing, ash and
    // smoke rising, the roof starting to sag.
    game.startTrial('tower');
    sim.rng = game.freshRng(seed);
    game.tools.tool = 'ignite';
    game.tools.apply(141, 192);
    game.tools.apply(175, 192);
    for (let i = 0; i < 90; i++) sim.step();
    game.selectMaterial(FIRE);
  } else if (name === 'end') {
    // The cistern trial solved: the basin full of water, the goal banner
    // and three stars on screen.
    game.startTrial('cistern');
    sim.rng = game.freshRng(seed);
    sim.fillRect(256, 178, 308, 196, WATER);
    for (let i = 0; i < 20; i++) sim.step();
    game.trialSteps = 412;
    game.completeTrial();
    game.selectMaterial(SAND);
  } else {
    game.startFreePlay();
  }
  game.paused = true;
  // One update pass so the counters read the real world before the capture.
  game.update();
  game.ui.refreshHud();
  window.__shotReady = true;
}
