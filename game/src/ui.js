// Emberfall Foundry — ui.js
// One job: the chrome around the canvas. It builds the material toolbar and
// tool buttons from the material table, wires the keyboard, and keeps the
// goal panel, progress bar and counters honest while the game runs.

import { PAINTABLE, MATERIAL_BY_ID, MATERIALS } from './materials.js';
import {
  TOOL_PAINT, TOOL_ERASE, TOOL_WIND, TOOL_IGNITE, TOOL_FREEZE,
} from './tools.js';

const TOOL_DEFS = [
  { id: TOOL_PAINT, label: 'Paint', key: 'P' },
  { id: TOOL_ERASE, label: 'Erase', key: 'E' },
  { id: TOOL_WIND, label: 'Wind', key: 'W' },
  { id: TOOL_IGNITE, label: 'Ignite', key: 'I' },
  { id: TOOL_FREEZE, label: 'Freeze', key: 'R' },
];

export class UI {
  constructor(game, els) {
    this.game = game;
    this.els = els;
    this.buildMaterialButtons();
    this.buildToolButtons();
    this.wireControls();
    this.wireKeyboard();
  }

  swatchStyle(id) {
    const mat = MATERIAL_BY_ID.get(id);
    const c = mat.colors[0];
    return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
  }

  buildMaterialButtons() {
    const bar = this.els.materials;
    bar.innerHTML = '';
    for (const { id, key } of PAINTABLE) {
      const mat = MATERIAL_BY_ID.get(id);
      const btn = document.createElement('button');
      btn.className = 'mat-btn';
      btn.dataset.id = String(id);
      btn.title = `${mat.name}  [${key}]`;
      btn.innerHTML = `<span class="swatch" style="background:${this.swatchStyle(id)}"></span>` +
        `<span class="mat-name">${mat.name}</span><span class="mat-key">${key}</span>`;
      btn.addEventListener('click', () => this.game.selectMaterial(id));
      bar.appendChild(btn);
    }
    this.refreshMaterialSelection();
  }

  buildToolButtons() {
    const bar = this.els.tools;
    bar.innerHTML = '';
    for (const def of TOOL_DEFS) {
      const btn = document.createElement('button');
      btn.className = 'tool-btn';
      btn.dataset.id = def.id;
      btn.title = `${def.label}  [${def.key}]`;
      btn.textContent = `${def.label} [${def.key}]`;
      btn.addEventListener('click', () => this.game.selectTool(def.id));
      bar.appendChild(btn);
    }
    this.refreshToolSelection();
  }

  wireControls() {
    const els = this.els;
    els.brush.addEventListener('input', () => {
      this.game.tools.brush = Number(els.brush.value);
      els.brushValue.textContent = `${els.brush.value} px`;
    });
    els.pauseBtn.addEventListener('click', () => this.game.togglePause());
    els.clearBtn.addEventListener('click', () => this.game.clearWorld());
    els.soundBtn.addEventListener('click', () => {
      this.game.sounds.enabled = !this.game.sounds.enabled;
      els.soundBtn.textContent = this.game.sounds.enabled ? 'Sound: on' : 'Sound: off';
    });
    els.trialSelect.addEventListener('change', () => {
      const value = els.trialSelect.value;
      if (value === 'free') this.game.startFreePlay();
      else this.game.startTrial(value);
    });
    els.freeBtn.addEventListener('click', () => {
      els.trialSelect.value = 'free';
      this.game.startFreePlay();
    });
  }

  wireKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const key = e.key.toUpperCase();
      for (const { id, key: k } of PAINTABLE) {
        if (key === k) { this.game.selectMaterial(id); return; }
      }
      for (const def of TOOL_DEFS) {
        if (key === def.key) { this.game.selectTool(def.id); return; }
      }
      if (e.code === 'Space') { e.preventDefault(); this.game.togglePause(); }
      else if (key === 'C') this.game.clearWorld();
      else if (key === '[') this.changeBrush(-1);
      else if (key === ']') this.changeBrush(1);
      else if (key === 'G') this.game.startFreePlay();
    });
  }

  changeBrush(delta) {
    const els = this.els;
    const next = Math.min(20, Math.max(1, Number(els.brush.value) + delta));
    els.brush.value = String(next);
    this.game.tools.brush = next;
    els.brushValue.textContent = `${next} px`;
  }

  refreshMaterialSelection() {
    for (const btn of this.els.materials.querySelectorAll('.mat-btn')) {
      btn.classList.toggle('active', Number(btn.dataset.id) === this.game.tools.material);
    }
  }

  refreshToolSelection() {
    for (const btn of this.els.tools.querySelectorAll('.tool-btn')) {
      btn.classList.toggle('active', btn.dataset.id === this.game.tools.tool);
    }
  }

  // Called every few frames: goal text, progress, counters.
  refreshHud() {
    const game = this.game;
    const els = this.els;
    if (game.trial) {
      els.goalTitle.textContent = game.trial.name;
      els.goalText.textContent = game.trial.goal;
      els.goalHint.textContent = game.trial.hint;
      const pct = Math.min(1, Math.max(0, game.progress));
      els.progressFill.style.width = `${Math.round(pct * 100)}%`;
      els.progressLabel.textContent = `${Math.round(pct * 100)}%`;
      els.stars.textContent = game.trialComplete
        ? '★'.repeat(game.stars) + '☆'.repeat(3 - game.stars)
        : '☆☆☆';
    } else {
      els.goalTitle.textContent = 'Free Play';
      els.goalText.textContent = 'No goal — build, burn and break whatever you like.';
      els.goalHint.textContent = 'Pick a trial above when you want a challenge.';
      els.progressFill.style.width = '0%';
      els.progressLabel.textContent = '—';
      els.stars.textContent = game.starsTotal > 0 ? `★ ${game.starsTotal} earned` : '☆☆☆';
    }
    els.statParticles.textContent = `${game.liveParticles.toLocaleString('en-US')} particles`;
    els.statSteps.textContent = `${game.sim.frame.toLocaleString('en-US')} steps`;
    els.statFps.textContent = `${game.fps} fps`;
    els.pauseBtn.textContent = game.paused ? 'Resume' : 'Pause';
  }
}
