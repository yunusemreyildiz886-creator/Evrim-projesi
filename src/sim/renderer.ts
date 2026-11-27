import { CONFIG } from './config';
import { traits, type Creature } from './creature';
import type { World, WorldEvent } from './world';
import { TAU } from '../shared/utils';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  ring: boolean;
}

const MAX_PARTICLES = 700;

function glowSprite(color: string, size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

/**
 * Dünyayı çizer. Kamera: yakınlaştırma (zoom), kaydırma (pan) ve seçili yaratığı takip.
 */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private fitScale = 1;
  zoom = 1;
  camX: number;
  camY: number;
  follow: Creature | null = null;
  private particles: Particle[] = [];
  private readonly foodGlow = glowSprite('rgba(74, 222, 128, 0.55)', 64);
  private readonly predatorGlow = glowSprite('rgba(248, 113, 113, 0.5)', 96);

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly world: World,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D desteklenmiyor');
    this.ctx = ctx;
    this.camX = world.width / 2;
    this.camY = world.height / 2;
    this.resize();
  }

  get scale(): number {
    return this.fitScale * this.zoom;
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = rect.width;
    this.h = rect.height;
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);
    this.fitScale = Math.min(rect.width / this.world.width, rect.height / this.world.height) || 1;
  }

  // ---------- Kamera ----------
  toWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.w / 2) / this.scale + this.camX,
      y: (clientY - rect.top - this.h / 2) / this.scale + this.camY,
    };
  }

  zoomAt(clientX: number, clientY: number, factor: number): void {
    const before = this.toWorld(clientX, clientY);
    this.zoom = Math.max(1, Math.min(8, this.zoom * factor));
    const after = this.toWorld(clientX, clientY);
    if (!this.follow) {
      this.camX += before.x - after.x;
      this.camY += before.y - after.y;
    }
    this.clampCamera();
  }

  pan(dxScreen: number, dyScreen: number): void {
    this.follow = null;
    this.camX -= dxScreen / this.scale;
    this.camY -= dyScreen / this.scale;
    this.clampCamera();
  }

  resetCamera(): void {
    this.zoom = 1;
    this.follow = null;
    this.camX = this.world.width / 2;
    this.camY = this.world.height / 2;
  }

  private clampCamera(): void {
    const hw = this.w / 2 / this.scale;
    const hh = this.h / 2 / this.scale;
    const W = this.world.width;
    const H = this.world.height;
    this.camX = hw * 2 >= W ? W / 2 : Math.max(hw, Math.min(W - hw, this.camX));
    this.camY = hh * 2 >= H ? H / 2 : Math.max(hh, Math.min(H - hh, this.camY));
  }

  // ---------- Parçacıklar ----------
  private consumeEvents(events: WorldEvent[]): void {
    for (const e of events) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const hue = `hsl(${e.hue.toFixed(0)} 90% 65%)`;
      switch (e.type) {
        case 'eat':
          for (let i = 0; i < 3; i++) this.spark(e.x, e.y, '#86efac', 0.8, 18);
          break;
        case 'birth':
          this.ringAt(e.x, e.y, hue, 26, 1.4);
          break;
        case 'death':
          this.ringAt(e.x, e.y, 'rgba(148, 163, 184, 0.9)', 30, 0.8);
          break;
        case 'kill':
          for (let i = 0; i < 12; i++) this.spark(e.x, e.y, i % 2 ? '#f87171' : '#fbbf24', 2.2, 30);
          this.ringAt(e.x, e.y, '#f87171', 22, 2.2);
          break;
      }
    }
    events.length = 0;
  }

  private spark(x: number, y: number, color: string, speed: number, life: number): void {
    const a = Math.random() * TAU;
    const v = speed * (0.4 + Math.random());
    this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, maxLife: life, color, size: 1.6, ring: false });
  }

  private ringAt(x: number, y: number, color: string, life: number, size: number): void {
    this.particles.push({ x, y, vx: 0, vy: 0, life, maxLife: life, color, size, ring: true });
  }

  // ---------- Çizim ----------
  draw(selected: Creature | null, simSpeed: number): void {
    const { ctx, world } = this;
    if (this.follow && !this.follow.dead) {
      this.camX += (this.follow.x - this.camX) * 0.12;
      this.camY += (this.follow.y - this.camY) * 0.12;
    }
    this.clampCamera();
    this.consumeEvents(world.events);

    const s = this.scale;
    const px = 1 / s;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#05080f';
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.setTransform(this.dpr * s, 0, 0, this.dpr * s, this.dpr * (this.w / 2 - this.camX * s), this.dpr * (this.h / 2 - this.camY * s));

    // Görünen alan (dışında kalanları çizme)
    const vx0 = this.camX - this.w / 2 / s - 40;
    const vx1 = this.camX + this.w / 2 / s + 40;
    const vy0 = this.camY - this.h / 2 / s - 40;
    const vy1 = this.camY + this.h / 2 / s + 40;
    const inView = (x: number, y: number) => x > vx0 && x < vx1 && y > vy0 && y < vy1;

    // Zemin
    const bg = ctx.createRadialGradient(world.width / 2, world.height / 2, 100, world.width / 2, world.height / 2, world.width * 0.7);
    bg.addColorStop(0, '#0f1a30');
    bg.addColorStop(1, '#0a1222');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, world.width, world.height);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
    ctx.lineWidth = px;
    ctx.beginPath();
    for (let x = 100; x < world.width; x += 100) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, world.height);
    }
    for (let y = 100; y < world.height; y += 100) {
      ctx.moveTo(0, y);
      ctx.lineTo(world.width, y);
    }
    ctx.stroke();

    // Verimli bölgeler
    for (const p of world.patches) {
      const r = CONFIG.foodPatchSpread * 2.3;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, 'rgba(74, 222, 128, 0.09)');
      g.addColorStop(1, 'rgba(74, 222, 128, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    }

    // Yemekler: parıltı + çekirdek
    const fr = Math.max(CONFIG.foodRadius, 1.5 * px);
    const gr = fr * 4.5;
    ctx.globalCompositeOperation = 'lighter';
    for (const f of world.food) if (inView(f.x, f.y)) ctx.drawImage(this.foodGlow, f.x - gr, f.y - gr, gr * 2, gr * 2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#bbf7d0';
    ctx.beginPath();
    for (const f of world.food) {
      if (!inView(f.x, f.y)) continue;
      ctx.moveTo(f.x + fr * 0.7, f.y);
      ctx.arc(f.x, f.y, fr * 0.7, 0, TAU);
    }
    ctx.fill();

    // İzler
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const c of world.creatures) {
      if (c.trailCount < 2 || !inView(c.x, c.y)) continue;
      ctx.strokeStyle = c.kind === 'predator' ? 'rgba(248, 113, 113, 0.22)' : `hsla(${c.hue.toFixed(0)}, 85%, 60%, 0.16)`;
      ctx.lineWidth = (c.kind === 'predator' ? 3 : 2) * Math.max(1, px * 1.2);
      ctx.beginPath();
      const n = c.trailCount;
      const L = CONFIG.trailLength;
      for (let i = 0; i < n; i++) {
        const idx = (c.trailHead - n + i + L) % L;
        const x = c.trail[idx * 2];
        const y = c.trail[idx * 2 + 1];
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }

    // Seçili yaratığın görüşü
    if (selected && !selected.dead) this.drawSelection(selected, px);

    // Yaratıklar
    for (const c of world.creatures) {
      if (!inView(c.x, c.y)) continue;
      if (c.kind === 'prey') this.drawPrey(c, px);
    }
    for (const c of world.creatures) {
      if (!inView(c.x, c.y)) continue;
      if (c.kind === 'predator') this.drawPredator(c, px);
    }

    // Parçacıklar
    const decay = Math.max(1, Math.min(4, simSpeed / 4));
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      p.life -= decay;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.92;
      p.vy *= 0.92;
      const k = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = k;
      if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * Math.max(1, px);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6 + (1 - k) * 22, 0, TAU);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(p.size, px * 1.5), 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    this.particles = this.particles.filter((p) => p.life > 0);

    if (selected && !selected.dead) {
      const r = traits(selected.kind).radius;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5 * px;
      ctx.beginPath();
      ctx.arc(selected.x, selected.y, Math.max(r + 6, 10 * px), 0, TAU);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1.5 * px;
    ctx.strokeRect(0, 0, world.width, world.height);
  }

  private drawSelection(c: Creature, px: number): void {
    const { ctx } = this;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.setLineDash([6 * px, 6 * px]);
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath();
    ctx.arc(c.x, c.y, traits(c.kind).vision, 0, TAU);
    ctx.stroke();
    if (c.threat) {
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.threat.x, c.threat.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    if (c.target) {
      ctx.strokeStyle = c.kind === 'prey' ? 'rgba(74, 222, 128, 0.9)' : 'rgba(251, 191, 36, 0.9)';
      ctx.lineWidth = 2 * px;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.target.x, c.target.y);
      ctx.stroke();
    }
  }

  /** Av: kuyruklu, yüzen küçük bir canlı. */
  private drawPrey(c: Creature, px: number): void {
    const { ctx } = this;
    const r = Math.max(CONFIG.creatureRadius, 2.6 * px);
    const e = Math.min(1, c.energy / CONFIG.reproduceAt);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);

    // Kuyruk
    const wag = Math.sin(c.phase) * r * 0.55;
    ctx.fillStyle = `hsl(${c.hue.toFixed(0)} 70% ${(30 + e * 18).toFixed(0)}%)`;
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, 0);
    ctx.lineTo(-r * 2.0, wag - r * 0.55);
    ctx.lineTo(-r * 1.75, wag);
    ctx.lineTo(-r * 2.0, wag + r * 0.55);
    ctx.closePath();
    ctx.fill();

    // Gövde
    ctx.fillStyle = `hsl(${c.hue.toFixed(0)} 85% ${(42 + e * 24).toFixed(0)}%)`;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.25, r * 0.85, 0, 0, TAU);
    ctx.fill();

    // Göz
    if (r / px > 4) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(r * 0.55, -r * 0.3, r * 0.26, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(r * 0.62, -r * 0.3, r * 0.13, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Avcı: iri, parlayan, köpekbalığı benzeri. */
  private drawPredator(c: Creature, px: number): void {
    const { ctx } = this;
    const r = Math.max(CONFIG.predatorRadius, 4 * px);
    const gr = r * 3.2;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.predatorGlow, c.x - gr, c.y - gr, gr * 2, gr * 2);
    ctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    const wag = Math.sin(c.phase * 0.7) * r * 0.35;
    const light = c.digest > 0 ? 62 : 50;
    ctx.fillStyle = `hsl(${c.hue.toFixed(0)} 80% ${light - 12}%)`;
    // Kuyruk yüzgeci
    ctx.beginPath();
    ctx.moveTo(-r * 1.2, 0);
    ctx.lineTo(-r * 2.1, wag - r * 0.9);
    ctx.lineTo(-r * 1.75, wag);
    ctx.lineTo(-r * 2.1, wag + r * 0.9);
    ctx.closePath();
    ctx.fill();
    // Yan yüzgeçler
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.5);
    ctx.lineTo(-r * 0.7, -r * 1.25);
    ctx.lineTo(-r * 0.5, -r * 0.4);
    ctx.moveTo(0, r * 0.5);
    ctx.lineTo(-r * 0.7, r * 1.25);
    ctx.lineTo(-r * 0.5, r * 0.4);
    ctx.fill();
    // Gövde: sivri burunlu
    ctx.fillStyle = `hsl(${c.hue.toFixed(0)} 85% ${light}%)`;
    ctx.beginPath();
    ctx.moveTo(r * 1.7, 0);
    ctx.quadraticCurveTo(r * 0.6, -r * 0.85, -r * 1.3, -r * 0.3);
    ctx.lineTo(-r * 1.3, r * 0.3);
    ctx.quadraticCurveTo(r * 0.6, r * 0.85, r * 1.7, 0);
    ctx.fill();
    // Göz
    if (r / px > 5) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(r * 0.75, -r * 0.22, r * 0.16, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}
