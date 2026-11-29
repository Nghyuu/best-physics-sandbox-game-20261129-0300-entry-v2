// Emberfall Foundry — simulation.js
// One job: the falling-sand world. A fixed grid of cells, each holding one
// material, stepped bottom-up so powders pile, liquids flow, gases rise and
// hot things burn, melt, dissolve and explode their neighbours. Nothing here
// touches the DOM; the renderer reads the grid and the tools write into it.

import {
  EMPTY, SAND, WATER, OIL, FIRE, STEAM, SMOKE, WOOD, STONE, METAL,
  LAVA, ACID, POWDER, ICE, SEED, VINE, ASH,
  MATERIALS, MATERIAL_BY_ID, PHASE, LIQUID_SPREAD, GAS_DRIFT,
} from './materials.js';
import { makeRng, randomSign } from './rng.js';

export const GRID_W = 320;
export const GRID_H = 200;

export class Simulation {
  constructor(seed = 1337) {
    this.w = GRID_W;
    this.h = GRID_H;
    this.type = new Uint8Array(this.w * this.h);
    this.shade = new Uint8Array(this.w * this.h);
    this.life = new Uint16Array(this.w * this.h);
    this.stamp = new Int32Array(this.w * this.h).fill(-1);
    this.frame = 0;
    this.rng = makeRng(seed);
    this.particlesPlaced = 0;
    this.burned = 0;
    this.explosions = 0;
  }

  index(x, y) { return y * this.w + x; }
  inBounds(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x, y) { return this.inBounds(x, y) ? this.type[this.index(x, y)] : STONE; }
  isEmpty(x, y) { return this.inBounds(x, y) && this.type[this.index(x, y)] === EMPTY; }

  set(x, y, id, life = 0) {
    if (!this.inBounds(x, y)) return;
    const i = this.index(x, y);
    this.type[i] = id;
    this.shade[i] = Math.floor(this.rng() * 4);
    this.life[i] = life;
    this.stamp[i] = this.frame;
  }

  clear() {
    this.type.fill(EMPTY);
    this.life.fill(0);
    this.stamp.fill(-1);
    this.frame = 0;
    this.particlesPlaced = 0;
    this.burned = 0;
    this.explosions = 0;
  }

  countInRect(id, x0, y0, x1, y1) {
    let n = 0;
    for (let y = Math.max(0, y0); y <= Math.min(this.h - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(this.w - 1, x1); x++) {
        if (this.type[this.index(x, y)] === id) n++;
      }
    }
    return n;
  }

  countType(id) {
    let n = 0;
    for (let i = 0; i < this.type.length; i++) if (this.type[i] === id) n++;
    return n;
  }

  swap(i, j) {
    const t = this.type[i]; this.type[i] = this.type[j]; this.type[j] = t;
    const s = this.shade[i]; this.shade[i] = this.shade[j]; this.shade[j] = s;
    const l = this.life[i]; this.life[i] = this.life[j]; this.life[j] = l;
    this.stamp[i] = this.frame; this.stamp[j] = this.frame;
  }

  // Move the cell at (x, y) into an empty or lighter neighbour, if allowed.
  tryMove(x, y, nx, ny, canSinkThrough) {
    if (!this.inBounds(nx, ny)) return false;
    const i = this.index(x, y);
    const j = this.index(nx, ny);
    const other = this.type[j];
    if (other === EMPTY) { this.swap(i, j); return true; }
    if (canSinkThrough) {
      const a = MATERIAL_BY_ID.get(this.type[i]);
      const b = MATERIAL_BY_ID.get(other);
      if (a.density > b.density && b.phase !== PHASE.SOLID) { this.swap(i, j); return true; }
    }
    return false;
  }

  // One full pass over the grid, bottom-up so falling things settle.
  step() {
    this.frame++;
    const rng = this.rng;
    for (let y = this.h - 1; y >= 0; y--) {
      const leftToRight = rng() < 0.5;
      for (let k = 0; k < this.w; k++) {
        const x = leftToRight ? k : this.w - 1 - k;
        const i = this.index(x, y);
        if (this.stamp[i] === this.frame) continue;
        const id = this.type[i];
        if (id === EMPTY) continue;
        this.stamp[i] = this.frame;
        this.stepCell(x, y, id);
      }
    }
  }

  stepCell(x, y, id) {
    switch (id) {
      case SAND: case POWDER: case ASH: case SEED:
        this.stepPowder(x, y, id); break;
      case WATER: case ACID:
        this.stepLiquid(x, y, id, false); break;
      case OIL:
        this.stepLiquid(x, y, id, true); break;
      case LAVA:
        this.stepLava(x, y); break;
      case FIRE:
        this.stepFire(x, y); break;
      case STEAM: case SMOKE:
        this.stepGas(x, y, id); break;
      case WOOD: case VINE:
        this.stepFlammable(x, y, id); break;
      case ICE:
        this.stepIce(x, y); break;
      default:
        break; // STONE, METAL: inert solids.
    }
  }

  stepPowder(x, y, id) {
    const rng = this.rng;
    // A seed touching water takes root and becomes a vine.
    if (id === SEED && this.touches(x, y, WATER)) {
      this.set(x, y, VINE);
      return;
    }
    const dir = randomSign(rng);
    if (this.tryMove(x, y, x, y + 1, true)) return;
    if (this.tryMove(x, y, x + dir, y + 1, true)) return;
    if (this.tryMove(x, y, x - dir, y + 1, true)) return;
    // Ash drifts sideways on the ground instead of piling straight.
    if (id === ASH && rng() < 0.3) this.tryMove(x, y, x + dir, y, false);
  }

  stepLiquid(x, y, id, floatsOnWater) {
    const rng = this.rng;
    const i = this.index(x, y);
    if (id === ACID) this.dissolveNeighbour(x, y);
    // Oil is lighter than water: it rises through it.
    if (floatsOnWater && this.get(x, y - 1) === WATER) {
      this.swap(i, this.index(x, y - 1));
      return;
    }
    const dir = randomSign(rng);
    if (this.tryMove(x, y, x, y + 1, true)) return;
    if (this.tryMove(x, y, x + dir, y + 1, true)) return;
    if (this.tryMove(x, y, x - dir, y + 1, true)) return;
    // Flow sideways, further when there is room.
    const spread = 1 + Math.floor(rng() * LIQUID_SPREAD);
    for (let s = 1; s <= spread; s++) {
      if (this.tryMove(x, y, x + dir * s, y, false)) return;
    }
    for (let s = 1; s <= spread; s++) {
      if (this.tryMove(x, y, x - dir * s, y, false)) return;
    }
  }

  stepLava(x, y) {
    const rng = this.rng;
    const i = this.index(x, y);
    // Water quenches lava into stone with a burst of steam — but only
    // sometimes, so a lava flow keeps melting for a while before it crusts.
    if (this.touches(x, y, WATER) && rng() < 0.3) {
      this.set(x, y, STONE);
      const above = this.index(x, y - 1);
      if (this.inBounds(x, y - 1) && this.type[above] === EMPTY) this.set(x, y - 1, STEAM, 40);
      return;
    }
    this.igniteNeighbours(x, y, 0.12);
    this.meltNeighbourIce(x, y);
    const dir = randomSign(rng);
    if (rng() < 0.7 && this.tryMove(x, y, x, y + 1, true)) return;
    if (rng() < 0.4 && this.tryMove(x, y, x + dir, y + 1, true)) return;
    if (rng() < 0.25) this.tryMove(x, y, x + dir, y, false);
  }

  stepFire(x, y) {
    const rng = this.rng;
    const i = this.index(x, y);
    if (this.life[i] <= 0) this.life[i] = 18 + Math.floor(rng() * 34);
    this.life[i]--;
    if (this.life[i] <= 0) {
      // A dying flame leaves smoke, or nothing at all.
      this.set(x, y, rng() < 0.25 ? SMOKE : EMPTY, rng() < 0.25 ? 60 : 0);
      return;
    }
    this.igniteNeighbours(x, y, 0.12);
    this.meltNeighbourIce(x, y);
    // Flames climb and waver.
    const dir = randomSign(rng);
    if (rng() < 0.55) this.tryMove(x, y, x, y - 1, false);
    else if (rng() < GAS_DRIFT) this.tryMove(x, y, x + dir, y - 1, false);
    else if (rng() < 0.3) this.tryMove(x, y, x + dir, y, false);
  }

  stepGas(x, y, id) {
    const rng = this.rng;
    const i = this.index(x, y);
    if (id === STEAM) {
      if (this.life[i] <= 0) this.life[i] = 90 + Math.floor(rng() * 120);
      this.life[i]--;
      if (this.life[i] <= 0) { this.set(x, y, WATER); return; }
    } else {
      if (this.life[i] <= 0) this.life[i] = 50 + Math.floor(rng() * 90);
      this.life[i]--;
      if (this.life[i] <= 0) { this.set(x, y, EMPTY); return; }
    }
    const dir = randomSign(rng);
    if (rng() < 0.6) this.tryMove(x, y, x, y - 1, false);
    else if (rng() < GAS_DRIFT) this.tryMove(x, y, x + dir, y - 1, false);
    else if (rng() < 0.35) this.tryMove(x, y, x + dir, y, false);
  }

  stepFlammable(x, y, id) {
    const rng = this.rng;
    // A rooted vine keeps climbing toward the sky on its own; water is
    // only needed to sprout the seed in the first place.
    if (id === VINE) {
      if (y - 1 >= 26 && this.isEmpty(x, y - 1) && rng() < 0.08) {
        this.set(x, y - 1, VINE);
      }
      // A vine still burns like any dry plant; fall through to the check.
    }
    // Timber beside flame catches, burns down to ash and embers.
    if (this.touches(x, y, FIRE) || this.touches(x, y, LAVA)) {
      if (rng() < 0.04) {
        this.burned++;
        const roll = rng();
        if (roll < 0.55) this.set(x, y, FIRE, 24);
        else if (roll < 0.8) this.set(x, y, ASH);
        else this.set(x, y, EMPTY);
      }
    }
  }

  stepIce(x, y) {
    // Heat melts ice from a couple of cells away, not only on contact.
    if (this.nearHeat(x, y, 2) && this.rng() < 0.3) this.set(x, y, WATER);
  }

  // Any fire or lava cell within radius r of (x, y)?
  nearHeat(x, y, radius) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const id = this.get(x + dx, y + dy);
        if (id === FIRE || id === LAVA) return true;
      }
    }
    return false;
  }

  // ---- neighbourhood helpers ----

  touches(x, y, id) {
    return this.get(x + 1, y) === id || this.get(x - 1, y) === id ||
      this.get(x, y + 1) === id || this.get(x, y - 1) === id;
  }

  nearWater(x, y, radius) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (this.get(x + dx, y + dy) === WATER) return true;
      }
    }
    return false;
  }

  meltNeighbourIce(x, y) {
    const spots = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    for (const [dx, dy] of spots) {
      if (this.get(x + dx, y + dy) === ICE && this.rng() < 0.35) {
        this.set(x + dx, y + dy, WATER);
      }
    }
  }

  igniteNeighbours(x, y, chance) {
    const rng = this.rng;
    const spots = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    for (const [dx, dy] of spots) {
      const nx = x + dx, ny = y + dy;
      if (!this.inBounds(nx, ny)) continue;
      const other = this.type[this.index(nx, ny)];
      const mat = MATERIAL_BY_ID.get(other);
      if (!mat || !mat.flammable) continue;
      if (mat.explosive) {
        if (rng() < chance) this.explode(nx, ny, 9);
        continue;
      }
      if (rng() < chance * mat.flammable * 20) {
        this.set(nx, ny, FIRE, 24);
      }
    }
  }

  dissolveNeighbour(x, y) {
    const rng = this.rng;
    const targets = [STONE, METAL, SAND, WOOD, ICE];
    const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of spots) {
      const nx = x + dx, ny = y + dy;
      if (!this.inBounds(nx, ny)) continue;
      if (targets.includes(this.type[this.index(nx, ny)]) && rng() < 0.12) {
        this.set(nx, ny, EMPTY);
        if (rng() < 0.15) this.set(x, y, EMPTY);
        return;
      }
    }
  }

  // A blast clears a disc, throws fire and smoke outwards, and shakes the
  // particles around it loose so structures crumble after the bang.
  explode(x, y, radius) {
    const rng = this.rng;
    this.explosions++;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const nx = x + dx, ny = y + dy;
        if (!this.inBounds(nx, ny)) continue;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const roll = rng();
        if (dist < radius * 0.4) {
          if (roll < 0.5) this.set(nx, ny, FIRE, 30);
          else if (roll < 0.7) this.set(nx, ny, SMOKE, 60);
          else this.set(nx, ny, EMPTY);
        } else if (roll < 0.35) {
          this.set(nx, ny, FIRE, 20);
        } else if (this.type[this.index(nx, ny)] === STONE && roll < 0.2) {
          this.set(nx, ny, SAND);
        }
      }
    }
  }

  // ---- painting helpers used by tools, trials and shot scenes ----

  fillRect(x0, y0, x1, y1, id) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) this.set(x, y, id);
    }
  }

  // A disc of one material, used for boulders, pools and the sun.
  fillDisc(cx, cy, r, id) {
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) this.set(x, y, id);
      }
    }
  }

  // A one-cell-thick line, used for walls, beams and ropes of timber.
  drawLine(x0, y0, x1, y1, id, thick = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(x0 + ((x1 - x0) * s) / steps);
      const y = Math.round(y0 + ((y1 - y0) * s) / steps);
      for (let dy = 0; dy < thick; dy++) {
        for (let dx = 0; dx < thick; dx++) this.set(x + dx, y + dy, id);
      }
    }
  }
}
