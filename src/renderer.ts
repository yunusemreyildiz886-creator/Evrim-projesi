import { CONFIG } from './config';
import type { Creature } from './creature';
import type { World } from './world';
import { TAU } from './utils';

/** Dünyayı canvas'a çizer; dünya koordinatlarını ekrana sığdırır. */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private cssWidth = 0;
  private cssHeight = 0;
  scale = 1;
  private ox = 0;
  private oy = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly world: World,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D desteklenmiyor');
    this.ctx = ctx;
    this.resize();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssWidth = rect.width;
    this.cssHeight = rect.height;
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);
    this.scale = Math.min(rect.width / this.world.width, rect.height / this.world.height);
    this.ox = (rect.width - this.world.width * this.scale) / 2;
    this.oy = (rect.height - this.world.height * this.scale) / 2;
  }

  /** Ekrandaki bir noktayı (clientX/Y) dünya koordinatına çevirir. */
  toWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.ox) / this.scale,
      y: (clientY - rect.top - this.oy) / this.scale,
    };
  }

  draw(selected: Creature | null): void {
    const { ctx, world } = this;
    const px = 1 / this.scale; // dünya biriminde 1 ekran pikseli

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#070b16';
    ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);

    ctx.translate(this.ox, this.oy);
    ctx.scale(this.scale, this.scale);

    // Zemin ve ızgara
    ctx.fillStyle = '#0c1324';
    ctx.fillRect(0, 0, world.width, world.height);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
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

    // Verimli bölgelerin hafif parıltısı
    for (const p of world.patches) {
      const r = CONFIG.foodPatchSpread * 2.2;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, 'rgba(74, 222, 128, 0.10)');
      g.addColorStop(1, 'rgba(74, 222, 128, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    }

    // Yemekler (tek path'te toplu çizim → hızlı)
    const fr = Math.max(CONFIG.foodRadius, 1.6 * px);
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    for (const f of world.food) {
      ctx.moveTo(f.x + fr, f.y);
      ctx.arc(f.x, f.y, fr, 0, TAU);
    }
    ctx.fill();

    // Seçili yaratığın görüş alanı
    if (selected && !selected.dead) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.setLineDash([6 * px, 6 * px]);
      ctx.lineWidth = 1.5 * px;
      ctx.beginPath();
      ctx.arc(selected.x, selected.y, CONFIG.visionRange, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      if (selected.targetFood) {
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.8)';
        ctx.beginPath();
        ctx.moveTo(selected.x, selected.y);
        ctx.lineTo(selected.targetFood.x, selected.targetFood.y);
        ctx.stroke();
      }
    }

    // Yaratıklar
    const r = Math.max(CONFIG.creatureRadius, 3 * px);
    for (const c of world.creatures) {
      const e = Math.min(1, c.energy / CONFIG.reproduceAt);
      const cos = Math.cos(c.angle);
      const sin = Math.sin(c.angle);

      ctx.fillStyle = `hsl(${c.hue.toFixed(0)} 85% ${(38 + e * 27).toFixed(0)}%)`;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, TAU);
      ctx.fill();

      // Burun: baktığı yön
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = Math.max(1.5, 1.2 * px);
      ctx.beginPath();
      ctx.moveTo(c.x + cos * r * 0.3, c.y + sin * r * 0.3);
      ctx.lineTo(c.x + cos * r * 1.7, c.y + sin * r * 1.7);
      ctx.stroke();
    }

    if (selected && !selected.dead) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5 * px;
      ctx.beginPath();
      ctx.arc(selected.x, selected.y, r + 5 * px, 0, TAU);
      ctx.stroke();
    }

    // Dünya sınırı
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.5 * px;
    ctx.strokeRect(0, 0, world.width, world.height);
  }
}
