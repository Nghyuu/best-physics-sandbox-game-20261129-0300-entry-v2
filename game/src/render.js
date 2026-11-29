// Emberfall Foundry — render.js
// One job: turning the grid into a picture. Cells are painted into a small
// offscreen canvas one pixel per cell, then scaled up crisp; the main canvas
// adds the sky backdrop, trial markers, the brush ghost and the banners the
// player reads. Fire and lava flicker, steam shimmers, nothing is an image
// file — every colour comes from the material table.

import { MATERIALS, MATERIAL_BY_ID, FIRE, LAVA, STEAM, EMPTY } from './materials.js';

export class Renderer {
  constructor(sim, canvas) {
    this.sim = sim;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cell = canvas.width / sim.w;
    this.off = document.createElement('canvas');
    this.off.width = sim.w;
    this.off.height = sim.h;
    this.offCtx = this.off.getContext('2d');
    this.image = this.offCtx.createImageData(sim.w, sim.h);
    this.frame = 0;
  }

  draw(game) {
    this.frame++;
    const sim = this.sim;
    const data = this.image.data;
    const rng = sim.rng;
    for (let i = 0; i < sim.type.length; i++) {
      const id = sim.type[i];
      const o = i * 4;
      if (id === EMPTY) {
        data[o] = 0; data[o + 1] = 0; data[o + 2] = 0; data[o + 3] = 0;
        continue;
      }
      const mat = MATERIAL_BY_ID.get(id);
      let shade = sim.shade[i];
      // Living fire and lava flicker; steam shimmers as it rises.
      if (id === FIRE || id === LAVA) shade = Math.floor(rng() * 4);
      else if (id === STEAM && (this.frame + i) % 7 === 0) shade = (shade + 1) % 4;
      const c = mat.colors[shade % mat.colors.length];
      data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
    }
    this.offCtx.putImageData(this.image, 0, 0);

    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    // Dusk sky with a warm horizon, drawn behind the transparent cells.
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1b2340');
    sky.addColorStop(0.55, '#3a2b4d');
    sky.addColorStop(1, '#6b3a2e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // A low ember sun and a few far stars, for depth.
    ctx.fillStyle = 'rgba(255, 176, 96, 0.9)';
    ctx.beginPath();
    ctx.arc(W * 0.82, H * 0.16, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 214, 150, 0.55)';
    ctx.beginPath();
    ctx.arc(W * 0.82, H * 0.16, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    for (let s = 0; s < 40; s++) {
      const sx = (s * 97.3) % W;
      const sy = (s * 57.7) % (H * 0.4);
      ctx.fillRect(sx, sy, 2, 2);
    }

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.off, 0, 0, W, H);

    this.drawTrialMarkers(ctx, game);
    this.drawBrushGhost(ctx, game);
    this.drawBanners(ctx, game);
  }

  drawTrialMarkers(ctx, game) {
    const trial = game.trial;
    if (!trial || !trial.basin) return;
    const [x0, y0, x1, y1] = trial.basin;
    const cell = this.cell;
    ctx.save();
    ctx.strokeStyle = 'rgba(120, 220, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(x0 * cell, y0 * cell, (x1 - x0) * cell, (y1 - y0) * cell);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(120, 220, 255, 0.9)';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('GOAL ZONE', x0 * cell + 6, y0 * cell - 6);
    ctx.restore();
  }

  drawBrushGhost(ctx, game) {
    if (!game.mouse.inside || game.paused && game.shotMode) return;
    const cell = this.cell;
    const gx = game.mouse.gridX;
    const gy = game.mouse.gridY;
    if (gx < 0 || gy < 0 || gx >= this.sim.w || gy >= this.sim.h) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc((gx + 0.5) * cell, (gy + 0.5) * cell, game.tools.brush * cell, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawBanners(ctx, game) {
    const W = this.canvas.width;
    if (game.trialComplete) {
      ctx.save();
      ctx.fillStyle = 'rgba(10, 14, 24, 0.82)';
      const bw = 460;
      const bh = 132;
      const bx = (W - bw) / 2;
      const by = 84;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TRIAL COMPLETE', W / 2, by + 44);
      ctx.font = '34px system-ui, sans-serif';
      ctx.fillText('★'.repeat(game.stars) + '☆'.repeat(3 - game.stars), W / 2, by + 88);
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillStyle = '#e8ecf4';
      ctx.fillText(`${game.trial.name} — solved in ${game.trialSteps} steps`, W / 2, by + 114);
      ctx.restore();
    } else if (game.paused && !game.shotMode) {
      ctx.save();
      ctx.fillStyle = 'rgba(10, 14, 24, 0.6)';
      ctx.fillRect(0, 0, W, 44);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED — press Space to resume', W / 2, 28);
      ctx.restore();
    }
  }
}
