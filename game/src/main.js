// Emberfall Foundry — main.js
// One job: booting the game and running it. It owns the Game object — the
// simulation, tools, renderer, sounds and UI — the animation loop, the mouse
// and the trial lifecycle, and the ?shot= scenes the screenshots are taken
// from. Everything else lives in its own file.

import { Simulation } from './simulation.js';
import { Tools, TOOL_PAINT } from './tools.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { UI } from './ui.js';
import { TRIALS, buildFreePlayScene, starsForSteps } from './trials.js';
import { applyShot } from './shots.js';
import { makeRng } from './rng.js';
import { SAND, WATER, FIRE } from './materials.js';

export class Game {
  constructor(canvas, els) {
    this.canvas = canvas;
    this.els = els;
    this.sim = new Simulation(20261129);
    this.tools = new Tools(this.sim);
    this.renderer = new Renderer(this.sim, canvas);
    this.sounds = new SoundBank();
    this.ui = new UI(this, els);
    this.trial = null;
    this.trialStartFrame = 0;
    this.trialSteps = 0;
    this.trialComplete = false;
    this.progress = 0;
    this.stars = 0;
    this.starsTotal = 0;
    this.paused = false;
    this.shotMode = false;
    this.painting = false;
    this.mouse = { inside: false, gridX: -1, gridY: -1 };
    this.fps = 0;
    this.liveParticles = 0;
    this.lastFpsTime = performance.now();
    this.framesSinceFps = 0;
    this.explosionsSeen = 0;
    this.fillTrialSelect();
    this.wirePointer();
    this.startFreePlay();
  }

  freshRng(seed) {
    return makeRng(seed);
  }

  fillTrialSelect() {
    const select = this.els.trialSelect;
    select.innerHTML = '';
    const free = document.createElement('option');
    free.value = 'free';
    free.textContent = 'Free Play — no goal';
    select.appendChild(free);
    for (const trial of TRIALS) {
      const opt = document.createElement('option');
      opt.value = trial.id;
      opt.textContent = `Trial: ${trial.name}`;
      select.appendChild(opt);
    }
  }

  startTrial(id) {
    const trial = TRIALS.find((t) => t.id === id);
    if (!trial) return this.startFreePlay();
    this.sim.clear();
    this.trial = trial;
    this.trialComplete = false;
    this.progress = 0;
    this.stars = 0;
    this.trialSteps = 0;
    this.trialStartFrame = this.sim.frame;
    trial.setup(this.sim);
    this.els.trialSelect.value = id;
    this.ui.refreshHud();
  }

  startFreePlay() {
    this.sim.clear();
    this.trial = null;
    this.trialComplete = false;
    this.progress = 0;
    this.stars = 0;
    buildFreePlayScene(this.sim);
    this.els.trialSelect.value = 'free';
    this.ui.refreshHud();
  }

  clearWorld() {
    this.sim.clear();
    if (this.trial) this.trial.setup(this.sim);
    else buildFreePlayScene(this.sim);
    this.trialComplete = false;
    this.progress = 0;
    this.stars = 0;
    this.trialStartFrame = this.sim.frame;
    this.ui.refreshHud();
  }

  selectMaterial(id) {
    this.tools.material = id;
    this.tools.tool = TOOL_PAINT;
    this.ui.refreshMaterialSelection();
    this.ui.refreshToolSelection();
  }

  selectTool(id) {
    this.tools.tool = id;
    this.ui.refreshToolSelection();
  }

  togglePause() {
    this.paused = !this.paused;
    this.ui.refreshHud();
  }

  completeTrial() {
    if (!this.trial || this.trialComplete) return;
    this.trialComplete = true;
    this.stars = starsForSteps(this.trialSteps);
    this.starsTotal += this.stars;
    this.sounds.chime();
    this.ui.refreshHud();
  }

  wirePointer() {
    const canvas = this.canvas;
    const toGrid = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: Math.floor(((e.clientX - rect.left) / rect.width) * this.sim.w),
        y: Math.floor(((e.clientY - rect.top) / rect.height) * this.sim.h),
      };
    };
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.sounds.ensure();
      canvas.setPointerCapture(e.pointerId);
      const { x, y } = toGrid(e);
      this.painting = true;
      this.mouse.inside = true;
      this.mouse.gridX = x;
      this.mouse.gridY = y;
      this.applyAt(x, y);
    });
    canvas.addEventListener('pointermove', (e) => {
      const { x, y } = toGrid(e);
      this.mouse.inside = true;
      this.mouse.gridX = x;
      this.mouse.gridY = y;
      if (this.tools.tool === 'wind') this.tools.noteWindDirection(x);
      if (this.painting) this.applyAt(x, y);
    });
    const stop = () => { this.painting = false; };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    canvas.addEventListener('pointerleave', () => { this.mouse.inside = false; });
  }

  applyAt(x, y) {
    const changed = this.tools.apply(x, y);
    if (changed > 0) {
      if (this.tools.material === WATER) this.sounds.splash();
      else if (this.tools.material === FIRE) this.sounds.crackle();
      else this.sounds.tick();
    }
    if (this.sim.explosions > this.explosionsSeen) {
      this.explosionsSeen = this.sim.explosions;
      this.sounds.boom();
    }
  }

  update() {
    if (!this.paused) {
      // Two simulation steps per frame keeps falls and flows lively.
      this.sim.step();
      this.sim.step();
    }
    if (this.trial && !this.trialComplete) {
      this.trialSteps = this.sim.frame - this.trialStartFrame;
      this.progress = Math.min(1, this.trial.progress(this.sim));
      if (this.progress >= 1) this.completeTrial();
    }
    let live = 0;
    for (let i = 0; i < this.sim.type.length; i++) {
      if (this.sim.type[i] !== 0) live++;
    }
    this.liveParticles = live;
  }

  loop() {
    this.update();
    this.renderer.draw(this);
    this.framesSinceFps++;
    const now = performance.now();
    if (now - this.lastFpsTime >= 1000) {
      this.fps = this.framesSinceFps;
      this.framesSinceFps = 0;
      this.lastFpsTime = now;
      this.ui.refreshHud();
    }
    requestAnimationFrame(() => this.loop());
  }

  boot() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    const seed = Number(params.get('seed') || 7);
    if (shot) {
      applyShot(this, shot, seed);
    }
    window.__game = this;
    window.__gameReady = true;
    this.loop();
  }
}

// The page's own boot: one Game, bound to the canvas and the panel ids.
window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  const els = {
    materials: document.getElementById('materials'),
    tools: document.getElementById('tools'),
    brush: document.getElementById('brush'),
    brushValue: document.getElementById('brush-value'),
    pauseBtn: document.getElementById('pause-btn'),
    clearBtn: document.getElementById('clear-btn'),
    soundBtn: document.getElementById('sound-btn'),
    trialSelect: document.getElementById('trial-select'),
    freeBtn: document.getElementById('free-btn'),
    goalTitle: document.getElementById('goal-title'),
    goalText: document.getElementById('goal-text'),
    goalHint: document.getElementById('goal-hint'),
    progressFill: document.getElementById('progress-fill'),
    progressLabel: document.getElementById('progress-label'),
    stars: document.getElementById('stars'),
    statParticles: document.getElementById('stat-particles'),
    statSteps: document.getElementById('stat-steps'),
    statFps: document.getElementById('stat-fps'),
  };
  const game = new Game(canvas, els);
  game.boot();
});
