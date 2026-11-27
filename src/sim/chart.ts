import { fitCanvas } from '../shared/canvas';
import type { HistoryPoint } from './world';

export const CHART_SERIES = [
  { key: 'aim', label: 'Yemeğe isabet', color: '#38bdf8', width: 2.5, axis: 'skill' },
  { key: 'flee', label: 'Avcıdan kaçış', color: '#a78bfa', width: 2, axis: 'skill' },
  { key: 'hunt', label: 'Ava kilitlenme', color: '#f87171', width: 2, axis: 'skill' },
  { key: 'prey', label: 'Av sayısı', color: '#f59e0b', width: 1.2, axis: 'pop' },
  { key: 'predators', label: 'Avcı sayısı', color: '#fb7185', width: 1.2, axis: 'pop' },
] as const;

/**
 * Evrim grafiği: beceriler (0–1, sol eksen) ve popülasyonlar (sağ eksen) zamanla.
 */
export function drawChart(canvas: HTMLCanvasElement, history: HistoryPoint[], showPredators: boolean): void {
  const { ctx, width: w, height: h } = fitCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 30, r: 34, t: 10, b: 18 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;

  ctx.font = '10px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 4; i++) {
    const v = i / 4;
    const y = pad.t + ih * (1 - v);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(pad.l + iw, y);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'right';
    ctx.fillText(v.toFixed(2), pad.l - 5, y);
  }

  if (history.length < 2) {
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Veri toplanıyor…', pad.l + iw / 2, pad.t + ih / 2);
    return;
  }

  const maxPop = Math.max(10, ...history.map((p) => Math.max(p.prey, p.predators))) * 1.1;
  const lastTick = history[history.length - 1].tick;
  const x = (i: number) => pad.l + (history[i].tick / lastTick) * iw;

  for (const s of CHART_SERIES) {
    if (!showPredators && (s.key === 'flee' || s.key === 'hunt' || s.key === 'predators')) continue;
    const max = s.axis === 'pop' ? maxPop : 1;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.width;
    ctx.lineJoin = 'round';
    ctx.globalAlpha = s.axis === 'pop' ? 0.7 : 1;
    ctx.beginPath();
    history.forEach((p, i) => {
      const v = p[s.key];
      const y = pad.t + ih * (1 - Math.max(0, Math.min(1, v / max)));
      if (i === 0) ctx.moveTo(x(i), y);
      else ctx.lineTo(x(i), y);
    });
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#f59e0b';
  ctx.textAlign = 'left';
  ctx.fillText(String(Math.round(maxPop)), pad.l + iw + 5, pad.t);
  ctx.fillText('0', pad.l + iw + 5, pad.t + ih);

  ctx.fillStyle = '#64748b';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('0', pad.l, h - 4);
  ctx.textAlign = 'right';
  ctx.fillText(formatTicks(lastTick), pad.l + iw, h - 4);
}

function formatTicks(t: number): string {
  return t >= 1000 ? `${(t / 1000).toFixed(t >= 10000 ? 0 : 1)}k adım` : `${t} adım`;
}
