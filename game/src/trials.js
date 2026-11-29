// Emberfall Foundry — trials.js
// One job: the goals beyond free play. Each trial paints a starting scene,
// names what the player must achieve, and measures progress from 0 to 1 by
// counting particles in the world. Completing one earns stars by how few
// simulation steps it took — a tidy build beats a messy one.

import {
  EMPTY, SAND, WATER, OIL, FIRE, WOOD, STONE, METAL, LAVA, ACID,
  POWDER, ICE, SEED, VINE,
} from './materials.js';

// Basin rectangles are [x0, y0, x1, y1] in grid cells.
export const TRIALS = [
  {
    id: 'cistern',
    name: 'Fill the Cistern',
    goal: 'Pour at least 600 drops of water into the stone cistern, bottom right.',
    hint: 'Paint water (2) above the funnel. Stone walls hold it; oil floats, water sinks.',
    basin: [252, 168, 312, 196],
    target: 600,
    setup(sim) {
      // Stone cistern with a funnel mouth.
      sim.drawLine(250, 170, 250, 198, STONE, 2);
      sim.drawLine(314, 170, 314, 198, STONE, 2);
      sim.drawLine(250, 198, 314, 198, STONE, 2);
      sim.drawLine(252, 168, 268, 168, STONE, 2);
      sim.drawLine(298, 168, 312, 168, STONE, 2);
      // A little starter pool so the shape reads at a glance.
      sim.fillRect(256, 190, 308, 196, WATER);
    },
    progress(sim) {
      return sim.countInRect(WATER, 252, 168, 312, 196) / this.target;
    },
  },
  {
    id: 'glacier',
    name: 'Melt the Glacier',
    goal: 'Melt the hanging glacier so 400 drops of water land in the basin below.',
    hint: 'Paint fire (F) against the ice — it melts fast and the meltwater runs off. Lava (7) works too, but it crusts to stone in the meltwater.',
    basin: [120, 178, 200, 196],
    target: 400,
    setup(sim) {
      sim.fillRect(128, 60, 192, 96, ICE);
      sim.fillDisc(160, 96, 10, ICE);
      sim.drawLine(118, 178, 118, 198, STONE, 2);
      sim.drawLine(202, 178, 202, 198, STONE, 2);
      sim.drawLine(118, 198, 202, 198, STONE, 2);
    },
    progress(sim) {
      return sim.countInRect(WATER, 120, 178, 200, 196) / this.target;
    },
  },
  {
    id: 'tower',
    name: 'Torch the Timber Tower',
    goal: 'Burn at least 85% of the timber tower — but keep the iron flagpole standing.',
    hint: 'Ignite the base with the spark tool, or paint fire. The flagpole is iron and will not burn.',
    target: 0.85,
    setup(sim) {
      // A timber tower: two legs, three floors, a peaked roof.
      sim.drawLine(140, 120, 140, 196, WOOD, 3);
      sim.drawLine(176, 120, 176, 196, WOOD, 3);
      sim.drawLine(138, 168, 180, 168, WOOD, 3);
      sim.drawLine(138, 144, 180, 144, WOOD, 3);
      sim.drawLine(138, 120, 180, 120, WOOD, 3);
      sim.drawLine(138, 120, 158, 104, WOOD, 3);
      sim.drawLine(180, 120, 158, 104, WOOD, 3);
      sim.fillRect(156, 96, 160, 104, WOOD);
      // Iron flagpole with a sand pennant, planted on the roof.
      sim.drawLine(158, 60, 158, 96, METAL, 2);
      sim.fillRect(160, 62, 176, 70, SAND);
      this._woodStart = sim.countType(WOOD);
      this._metalStart = sim.countType(METAL);
    },
    progress(sim) {
      const woodLeft = sim.countType(WOOD);
      const burned = 1 - woodLeft / Math.max(1, this._woodStart);
      const poleIntact = sim.countType(METAL) >= this._metalStart * 0.9;
      if (!poleIntact) return Math.min(burned, 0.5);
      return burned / this.target;
    },
  },
  {
    id: 'skyvine',
    name: 'Grow the Skyvine',
    goal: 'Grow a living vine from the soil bed all the way up to the sky beacon.',
    hint: 'Plant seeds (Q) in the soil, then water (2) them. Once a seed sprouts, its vine climbs on its own — plant several for a thicker climb.',
    beaconY: 34,
    target: 1,
    setup(sim) {
      sim.fillRect(60, 186, 260, 198, SAND);
      sim.fillRect(60, 186, 260, 190, WOOD);
      // The beacon: a floating iron ring the vine must reach.
      sim.drawLine(150, 30, 170, 30, METAL, 2);
      sim.drawLine(150, 30, 150, 38, METAL, 2);
      sim.drawLine(170, 30, 170, 38, METAL, 2);
      sim.drawLine(150, 38, 170, 38, METAL, 2);
      // Starter seeds so the first sprout is one click away.
      sim.fillRect(120, 184, 200, 186, SEED);
    },
    progress(sim) {
      let top = Infinity;
      for (let y = 0; y < sim.h; y++) {
        for (let x = 0; x < sim.w; x++) {
          if (sim.type[sim.index(x, y)] === VINE) { top = y; break; }
        }
        if (top !== Infinity) break;
      }
      if (top === Infinity) return 0;
      return Math.min(1, (186 - top) / (186 - this.beaconY));
    },
  },
  {
    id: 'vault',
    name: 'Break the Vault',
    goal: 'Dissolve the stone vault wall with acid so 300 drops of reservoir water reach the drain.',
    hint: 'Paint acid (8) on the wall. Acid eats stone, iron and sand — but it dissolves itself too, so be patient.',
    basin: [238, 176, 306, 196],
    target: 300,
    setup(sim) {
      // Reservoir on the left, pre-filled with water pressing right up
      // against the vault wall.
      sim.fillRect(20, 120, 148, 178, WATER);
      sim.drawLine(20, 178, 20, 198, STONE, 2);
      sim.drawLine(20, 198, 148, 198, STONE, 2);
      // The vault wall the player must eat through.
      sim.fillRect(150, 100, 155, 198, STONE);
      // Drain basin on the right.
      sim.drawLine(236, 176, 236, 198, STONE, 2);
      sim.drawLine(308, 176, 308, 198, STONE, 2);
      sim.drawLine(236, 198, 308, 198, STONE, 2);
      // A powder keg wedged against the wall for the impatient.
      sim.fillRect(162, 190, 170, 196, POWDER);
    },
    progress(sim) {
      return sim.countInRect(WATER, 238, 176, 306, 196) / this.target;
    },
  },
];

// The free-play yard: a little built world to knock about in, no goal.
export function buildFreePlayScene(sim) {
  // A stone keep on a sand dune, a timber bridge, a lava fall and a pond.
  sim.fillRect(0, 190, 319, 199, SAND);
  sim.fillRect(40, 150, 110, 190, STONE);
  sim.fillRect(48, 138, 102, 150, STONE);
  sim.fillRect(56, 126, 94, 138, STONE);
  sim.drawLine(110, 168, 170, 168, WOOD, 3);
  sim.drawLine(170, 168, 170, 190, WOOD, 3);
  sim.fillDisc(230, 60, 8, LAVA);
  sim.fillRect(228, 68, 232, 120, LAVA);
  sim.fillRect(200, 182, 280, 189, WATER);
  sim.fillRect(120, 182, 150, 189, OIL);
  sim.fillRect(150, 176, 170, 181, POWDER);
  sim.fillRect(250, 150, 290, 158, ICE);
}

// Stars by steps taken: a quick, tidy solution earns three.
export function starsForSteps(steps) {
  if (steps <= 900) return 3;
  if (steps <= 2400) return 2;
  return 1;
}
