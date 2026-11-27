import { fitCanvas } from '../shared/canvas';
import { SPECIES, type Species } from './data';
import { T_MIN, timeToUnit } from './timeline';

const MAX_CC = 1600;

/** Türlerin beyin hacmi – zaman grafiği (logaritmik zaman ekseni). */
export function drawBrainChart(canvas: HTMLCanvasElement, t: number, selectedId: string): void {
  const { ctx, width: w, height: h } = fitCanvas(canvas);
  ctx.clearRect(0, 0, w, h);
  const pad = { l: 44, r: 14, t: 12, b: 22 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const x = (yearsAgo: number) => pad.l + timeToUnit(yearsAgo) * iw;
  const y = (cc: number) => pad.t + ih * (1 - cc / MAX_CC);

  ctx.font = '10px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  for (const cc of [0, 400, 800, 1200, 1600]) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.beginPath();
    ctx.moveTo(pad.l, y(cc));
    ctx.lineTo(w - pad.r, y(cc));
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.fillText(`${cc}`, pad.l - 6, y(cc));
  }
  ctx.save();
  ctx.translate(10, pad.t + ih / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillText('beyin hacmi (cm³)', 0, 0);
  ctx.restore();

  // Ana hat eğrisi
  const mid = (s: Species) => Math.sqrt(s.start * Math.max(s.end, T_MIN * 30));
  const main = SPECIES.filter((s) => s.mainline);
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  main.forEach((s, i) => (i === 0 ? ctx.moveTo(x(mid(s)), y(s.brain)) : ctx.lineTo(x(mid(s)), y(s.brain))));
  ctx.stroke();
  ctx.setLineDash([]);

  // Türler: yaşadıkları dönem boyunca yatay çizgi + nokta
  for (const s of SPECIES) {
    const visible = t <= s.start;
    if (!visible) continue;
    const selected = s.id === selectedId;
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = selected ? 1 : 0.55;
    ctx.lineWidth = selected ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(x(s.start), y(s.brain));
    ctx.lineTo(x(Math.max(s.end, T_MIN)), y(s.brain));
    ctx.stroke();
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(x(mid(s)), y(s.brain), selected ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (selected) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = x(mid(s)) > w - 120 ? 'right' : 'left';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillText(`${s.brain} cm³`, x(mid(s)) + (ctx.textAlign === 'right' ? -10 : 10), y(s.brain) - 12);
      ctx.font = '10px system-ui, sans-serif';
    }
  }
  ctx.globalAlpha = 1;

  // Şu an
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x(t), pad.t);
  ctx.lineTo(x(t), pad.t + ih);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('7 milyon yıl önce', pad.l, h - 4);
  ctx.textAlign = 'right';
  ctx.fillText('bugün', w - pad.r, h - 4);
}
