import { fitCanvas } from './canvas';
import type { HistoryPoint } from './world';

export const CHART_COLORS = {
  aim: '#38bdf8',
  population: '#f59e0b',
};

/**
 * Evrim grafiği: yemeğe yönelme isabeti (öğrenme eğrisi, 0–1)
 * ve popülasyon (kendi ölçeğinde) zamanla.
 */
export function drawChart(canvas: HTMLCanvasElement, history: HistoryPoint[]): void {
  const { ctx, width: w, height: h } = fitCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const pad = { l: 30, r: 34, t: 10, b: 18 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;

  // Yatay kılavuz çizgileri (isabet ekseni)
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
    ctx.fillStyle = CHART_COLORS.aim;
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

  const maxPop = Math.max(10, ...history.map((p) => p.population)) * 1.1;
  const lastTick = history[history.length - 1].tick;
  const x = (i: number) => pad.l + (history[i].tick / lastTick) * iw;

  const line = (values: number[], max: number, color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    values.forEach((v, i) => {
      const y = pad.t + ih * (1 - Math.max(0, Math.min(1, v / max)));
      if (i === 0) ctx.moveTo(x(i), y);
      else ctx.lineTo(x(i), y);
    });
    ctx.stroke();
  };

  line(history.map((p) => p.population), maxPop, CHART_COLORS.population, 1.5);
  line(history.map((p) => p.aim), 1, CHART_COLORS.aim, 2.5);

  // Popülasyon ekseni (sağ)
  ctx.fillStyle = CHART_COLORS.population;
  ctx.textAlign = 'left';
  ctx.fillText(String(Math.round(maxPop)), pad.l + iw + 5, pad.t);
  ctx.fillText('0', pad.l + iw + 5, pad.t + ih);

  // Zaman ekseni
  ctx.fillStyle = '#64748b';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('0', pad.l, h - 4);
  ctx.textAlign = 'right';
  ctx.fillText(formatTicks(history[history.length - 1].tick), pad.l + iw, h - 4);
}

function formatTicks(t: number): string {
  return t >= 1000 ? `${(t / 1000).toFixed(t >= 10000 ? 0 : 1)}k adım` : `${t} adım`;
}
