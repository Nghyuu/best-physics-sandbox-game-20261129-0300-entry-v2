// Emberfall Foundry — materials.js
// One job: the material table. Every powder, liquid, gas and solid the
// sandbox knows, with the physical traits the simulation reads:
// density (heavier sinks through lighter), flammability, how hot it burns,
// what it melts into, and the palette the renderer draws from.

export const EMPTY = 0;
export const SAND = 1;
export const WATER = 2;
export const OIL = 3;
export const FIRE = 4;
export const STEAM = 5;
export const SMOKE = 6;
export const WOOD = 7;
export const STONE = 8;
export const METAL = 9;
export const LAVA = 10;
export const ACID = 11;
export const POWDER = 12;
export const ICE = 13;
export const SEED = 14;
export const VINE = 15;
export const ASH = 16;

// Phase tags the simulation uses to pick movement behaviour.
export const PHASE = { EMPTY: 0, POWDER: 1, LIQUID: 2, GAS: 3, SOLID: 4 };

export const MATERIALS = [
  { id: EMPTY, name: 'Empty', phase: PHASE.EMPTY, density: 0, colors: [[0, 0, 0]] },
  { id: SAND, name: 'Sand', phase: PHASE.POWDER, density: 3, colors: [[214, 186, 120], [226, 198, 132], [198, 170, 104], [238, 210, 148]] },
  { id: WATER, name: 'Water', phase: PHASE.LIQUID, density: 2, colors: [[52, 120, 220], [64, 134, 232], [40, 106, 204], [76, 148, 240]] },
  { id: OIL, name: 'Oil', phase: PHASE.LIQUID, density: 1, flammable: 0.10, colors: [[92, 62, 34], [104, 72, 42], [80, 52, 28], [116, 82, 50]] },
  { id: FIRE, name: 'Fire', phase: PHASE.GAS, density: -2, colors: [[255, 196, 64], [255, 140, 32], [255, 88, 24], [255, 224, 120]] },
  { id: STEAM, name: 'Steam', phase: PHASE.GAS, density: -1, colors: [[208, 216, 224], [192, 202, 212], [224, 230, 236], [176, 188, 200]] },
  { id: SMOKE, name: 'Smoke', phase: PHASE.GAS, density: -1, colors: [[96, 96, 104], [112, 112, 120], [80, 80, 88], [128, 128, 136]] },
  { id: WOOD, name: 'Timber', phase: PHASE.SOLID, density: 9, flammable: 0.045, colors: [[146, 98, 52], [158, 108, 60], [134, 88, 44], [170, 120, 68]] },
  { id: STONE, name: 'Stone', phase: PHASE.SOLID, density: 10, colors: [[128, 128, 136], [140, 140, 148], [116, 116, 124], [152, 152, 160]] },
  { id: METAL, name: 'Iron', phase: PHASE.SOLID, density: 10, colors: [[168, 176, 190], [180, 188, 202], [152, 160, 176], [196, 204, 216]] },
  { id: LAVA, name: 'Lava', phase: PHASE.LIQUID, density: 4, hot: true, colors: [[255, 96, 16], [255, 128, 32], [232, 64, 8], [255, 170, 48]] },
  { id: ACID, name: 'Acid', phase: PHASE.LIQUID, density: 2, colors: [[104, 220, 72], [120, 232, 88], [88, 204, 56], [140, 240, 104]] },
  { id: POWDER, name: 'Blast Powder', phase: PHASE.POWDER, density: 3, flammable: 1, explosive: true, colors: [[52, 52, 56], [64, 64, 70], [40, 40, 44], [76, 76, 82]] },
  { id: ICE, name: 'Ice', phase: PHASE.SOLID, density: 9, colors: [[178, 222, 240], [192, 232, 248], [164, 210, 232], [206, 240, 252]] },
  { id: SEED, name: 'Seed', phase: PHASE.POWDER, density: 3, colors: [[120, 168, 64], [132, 180, 76], [108, 156, 56], [144, 192, 88]] },
  { id: VINE, name: 'Vine', phase: PHASE.SOLID, density: 9, flammable: 0.06, colors: [[64, 148, 64], [76, 164, 72], [52, 132, 56], [92, 180, 88]] },
  { id: ASH, name: 'Ash', phase: PHASE.POWDER, density: 1, colors: [[168, 164, 156], [180, 176, 168], [156, 152, 144], [192, 188, 180]] },
];

export const MATERIAL_BY_ID = new Map(MATERIALS.map((m) => [m.id, m]));

// Materials the player can paint, in toolbar order, with hotkeys.
export const PAINTABLE = [
  { id: SAND, key: '1' }, { id: WATER, key: '2' }, { id: OIL, key: '3' },
  { id: WOOD, key: '4' }, { id: STONE, key: '5' }, { id: METAL, key: '6' },
  { id: LAVA, key: '7' }, { id: ACID, key: '8' }, { id: POWDER, key: '9' },
  { id: ICE, key: '0' }, { id: SEED, key: 'Q' }, { id: FIRE, key: 'F' },
];

// How far a liquid spreads sideways in one step.
export const LIQUID_SPREAD = 4;

// Chance a gas cell drifts sideways instead of straight up.
export const GAS_DRIFT = 0.5;
