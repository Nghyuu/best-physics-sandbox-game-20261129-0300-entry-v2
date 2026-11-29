// Emberfall Foundry — tools.js
// One job: what the mouse does. Brushes paint discs of material, the eraser
// clears, wind shoves loose particles sideways, ignite sparks a flame and
// freeze turns water to ice and lava to stone. Each tool reports what it did
// so the UI can play the right sound and count the player's work.

import {
  EMPTY, WATER, ICE, STONE, FIRE, LAVA, SAND, VINE, SEED,
  MATERIAL_BY_ID, PHASE,
} from './materials.js';
import { randomSign } from './rng.js';

export const TOOL_PAINT = 'paint';
export const TOOL_ERASE = 'erase';
export const TOOL_WIND = 'wind';
export const TOOL_IGNITE = 'ignite';
export const TOOL_FREEZE = 'freeze';

export class Tools {
  constructor(sim) {
    this.sim = sim;
    this.tool = TOOL_PAINT;
    this.material = SAND;
    this.brush = 6; // radius in cells
    this.windDirection = 1;
    this.lastWindX = -1;
  }

  // Paint a disc of the current material at grid cell (cx, cy).
  // Returns how many cells changed.
  apply(cx, cy) {
    switch (this.tool) {
      case TOOL_PAINT: return this.paintDisc(cx, cy, this.material);
      case TOOL_ERASE: return this.paintDisc(cx, cy, EMPTY);
      case TOOL_WIND: return this.blowWind(cx, cy);
      case TOOL_IGNITE: return this.ignite(cx, cy);
      case TOOL_FREEZE: return this.freeze(cx, cy);
      default: return 0;
    }
  }

  paintDisc(cx, cy, id) {
    const sim = this.sim;
    const r = this.brush;
    let changed = 0;
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > r * r) continue;
        if (!sim.inBounds(x, y)) continue;
        const current = sim.get(x, y);
        if (id === EMPTY) {
          if (current !== EMPTY) { sim.set(x, y, EMPTY); changed++; }
          continue;
        }
        // Painting never overwrites solid structures unless the brush is
        // a liquid or gas, which flows around them; powders and solids
        // only fill empty space so builds stay deliberate.
        const mat = MATERIAL_BY_ID.get(id);
        if (current === EMPTY || mat.phase === PHASE.LIQUID || mat.phase === PHASE.GAS) {
          if (current !== id) { sim.set(x, y, id); changed++; }
        }
      }
    }
    sim.particlesPlaced += changed;
    return changed;
  }

  // Shove every loose particle near the cursor sideways, in the direction
  // the mouse is travelling. Great for toppling a tower you built.
  blowWind(cx, cy) {
    const sim = this.sim;
    const r = this.brush + 8;
    const dir = this.windDirection;
    let moved = 0;
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > r * r) continue;
        if (!sim.inBounds(x, y)) continue;
        const id = sim.get(x, y);
        const mat = MATERIAL_BY_ID.get(id);
        if (!mat || mat.phase === PHASE.SOLID) continue;
        const nx = x + dir * (1 + Math.floor(sim.rng() * 2));
        if (sim.isEmpty(nx, y) && sim.rng() < 0.6) {
          sim.swap(sim.index(x, y), sim.index(nx, y));
          moved++;
        }
      }
    }
    return moved;
  }

  noteWindDirection(x) {
    if (this.lastWindX >= 0 && x !== this.lastWindX) {
      this.windDirection = x > this.lastWindX ? 1 : -1;
    }
    this.lastWindX = x;
  }

  ignite(cx, cy) {
    const sim = this.sim;
    let lit = 0;
    for (let y = cy - 2; y <= cy + 2; y++) {
      for (let x = cx - 2; x <= cx + 2; x++) {
        if (!sim.inBounds(x, y)) continue;
        const id = sim.get(x, y);
        if (id === EMPTY) {
          sim.set(x, y, FIRE, 24);
          lit++;
        } else {
          const mat = MATERIAL_BY_ID.get(id);
          if (mat && mat.explosive) sim.explode(x, y, 9);
          else if (mat && mat.flammable) sim.set(x, y, FIRE, 24);
        }
      }
    }
    return lit;
  }

  freeze(cx, cy) {
    const sim = this.sim;
    const r = this.brush;
    let changed = 0;
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > r * r) continue;
        if (!sim.inBounds(x, y)) continue;
        const id = sim.get(x, y);
        if (id === WATER) { sim.set(x, y, ICE); changed++; }
        else if (id === LAVA) { sim.set(x, y, STONE); changed++; }
        else if (id === FIRE || id === STEAM) { sim.set(x, y, EMPTY); changed++; }
      }
    }
    return changed;
  }
}
