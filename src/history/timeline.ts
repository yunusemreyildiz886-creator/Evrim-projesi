import { fitCanvas } from '../shared/canvas';
import { MILESTONES, SPECIES, formatYearsAgo } from './data';

export const T_MAX = 7_500_000;
export const T_MIN = 100;
const LOG_MAX = Math.log10(T_MAX);
const LOG_MIN = Math.log10(T_MIN);

/** Logaritmik zaman: 0 = 7,5 milyon yıl önce, 1 = bugün. */
export const timeToUnit = (t: number): number => (LOG_MAX - Math.log10(Math.max(T_MIN, Math.min(T_MAX, t)))) / (LOG_MAX - LOG_MIN);
export const unitToTime = (u: number): number => 10 ** (LOG_MAX - Math.max(0, Math.min(1, u)) * (LOG_MAX - LOG_MIN));

const AXIS_TICKS = [7_000_000, 3_000_000, 1_000_000, 300_000, 100_000, 30_000, 10_000, 3_000, 1_000, 100];

interface Layout {
  left: number;
  right: number;
  milestoneY: number;
  lanesTop: number;
  laneH: number;
  axisY: number;
}

/**
 * Türlerin yaşadığı dönemleri şerit olarak gösteren, sürüklenebilir zaman çizelgesi.
 */
export class Timeline {
  private layout: Layout = { left: 16, right: 16, milestoneY: 18, lanesTop: 40, laneH: 18, axisY: 0 };
  private dragging = false;
  private width = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onTime: (t: number) => void,
    private readonly onSpecies: (id: string) => void,
  ) {
    canvas.addEventListener('pointerdown', (e) => this.pointerDown(e));
    canvas.addEventListener('pointermove', (e) => {
      if (this.dragging) this.onTime(this.timeAt(e));
      else canvas.style.cursor = this.speciesAt(e) ? 'pointer' : 'ew-resize';
    });
    const end = () => (this.dragging = false);
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  private xOf(t: number): number {
    const { left, right } = this.layout;
    return left + timeToUnit(t) * (this.width - left - right);
  }

  private local(e: PointerEvent): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private timeAt(e: PointerEvent): number {
    const { left, right } = this.layout;
    const { x } = this.local(e);
    return unitToTime((x - left) / (this.width - left - right));
  }

  private speciesAt(e: PointerEvent): string | null {
    const { x, y } = this.local(e);
    const { lanesTop, laneH } = this.layout;
    const i = Math.floor((y - lanesTop) / laneH);
    const s = SPECIES[i];
    if (!s) return null;
    const x0 = this.xOf(s.start) - 6;
    const x1 = this.xOf(Math.max(s.end, T_MIN)) + 6;
    return x >= x0 && x <= x1 ? s.id : null;
  }

  private pointerDown(e: PointerEvent): void {
    const id = this.speciesAt(e);
    if (id) {
      this.onSpecies(id);
      return;
    }
    this.dragging = true;
    this.canvas.setPointerCapture(e.pointerId);
    this.onTime(this.timeAt(e));
  }

  draw(t: number, selectedId: string): void {
    const { ctx, width, height } = fitCanvas(this.canvas);
    this.width = width;
    const L = this.layout;
    L.laneH = Math.max(15, Math.min(20, (height - 70) / SPECIES.length));
    L.axisY = L.lanesTop + SPECIES.length * L.laneH + 8;
    ctx.clearRect(0, 0, width, height);

    // Dikey kılavuz çizgileri ve eksen
    ctx.font = '10px system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    for (const tick of AXIS_TICKS) {
      const x = this.xOf(tick);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, L.lanesTop - 4);
      ctx.lineTo(x, L.axisY);
      ctx.stroke();
      if (width < 520 && [3_000_000, 300_000, 30_000, 3_000].includes(tick)) continue;
      ctx.fillStyle = '#64748b';
      ctx.fillText(formatYearsAgo(tick, true), Math.min(width - 22, Math.max(18, x)), L.axisY + 4);
    }

    // Tür şeritleri
    SPECIES.forEach((s, i) => {
      const y = L.lanesTop + i * L.laneH;
      const x0 = this.xOf(s.start);
      const x1 = this.xOf(Math.max(s.end, T_MIN));
      const alive = t <= s.start && t >= s.end;
      const selected = s.id === selectedId;
      const barH = L.laneH - 6;

      ctx.fillStyle = hexA(s.color, selected ? 0.95 : alive ? 0.7 : 0.28);
      ctx.beginPath();
      ctx.roundRect(x0, y + 3, Math.max(4, x1 - x0), barH, barH / 2);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.font = `${selected ? 700 : 500} 11px system-ui, sans-serif`;
      ctx.textBaseline = 'middle';
      const label = s.mainline ? s.name : `${s.name} ⑂`;
      const tw = ctx.measureText(label).width;
      const cy = y + 3 + barH / 2;
      if (x1 - x0 > tw + 12) {
        ctx.fillStyle = alive || selected ? '#0b1220' : '#cbd5e1';
        ctx.textAlign = 'left';
        ctx.fillText(label, x0 + 7, cy);
      } else {
        ctx.fillStyle = alive || selected ? '#e2e8f0' : '#94a3b8';
        if (x1 + 6 + tw < width) {
          ctx.textAlign = 'left';
          ctx.fillText(label, x1 + 6, cy);
        } else {
          ctx.textAlign = 'right';
          ctx.fillText(label, x0 - 6, cy);
        }
      }
    });

    // Kilometre taşları
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '13px system-ui, sans-serif';
    let lastX = -100;
    for (const m of MILESTONES) {
      const x = this.xOf(m.t);
      const passed = t <= m.t;
      ctx.globalAlpha = passed ? 1 : 0.35;
      if (x - lastX < 15) continue; // çok sıkışanları atla
      ctx.fillText(m.icon, x, L.milestoneY);
      lastX = x;
    }
    ctx.globalAlpha = 1;

    // İmleç
    const cx = this.xOf(t);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, L.lanesTop - 6);
    ctx.lineTo(cx, L.axisY);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, L.lanesTop - 6, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function hexA(hex: string, a: number): string {
  const h = hex.replace('#', '');
  return `rgba(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}, ${a})`;
}
