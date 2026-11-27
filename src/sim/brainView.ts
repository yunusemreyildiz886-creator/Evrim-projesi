import { INPUT_LABELS, OUTPUT_LABELS, type Creature } from './creature';
import { fitCanvas } from '../shared/canvas';

const POS = [45, 212, 191]; // turkuaz: pozitif sinyal
const NEG = [248, 113, 113]; // kırmızı: negatif sinyal

const rgba = (c: number[], a: number) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a.toFixed(3)})`;

/**
 * Seçili yaratığın sinir ağını canlı çizer.
 * Çizgi kalınlığı = ağırlığın büyüklüğü, parlaklık = o an akan sinyal,
 * renk = sinyalin işareti. Nöronlar o anki değerlerine göre yanar.
 */
export function drawBrain(canvas: HTMLCanvasElement, creature: Creature | null): void {
  const { ctx, width: w, height: h } = fitCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  if (!creature) {
    ctx.fillStyle = '#64748b';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Beynini görmek için bir yaratığa dokun 👆', w / 2, h / 2);
    return;
  }

  const net = creature.brain;
  const sizes = net.sizes;
  const left = 118;
  const right = 62;
  const top = 14;
  const bottom = 14;
  const layerX = sizes.map((_, l) => left + (l * (w - left - right)) / (sizes.length - 1));
  const neuronY = sizes.map((n) => Array.from({ length: n }, (_, i) => top + ((i + 0.5) * (h - top - bottom)) / n));

  // Bağlantılar
  for (let l = 0; l < sizes.length - 1; l++) {
    const acts = net.activations[l];
    for (let to = 0; to < sizes[l + 1]; to++) {
      for (let from = 0; from < sizes[l]; from++) {
        const wt = net.weight(l, from, to);
        const signal = wt * acts[from];
        const strength = Math.min(1, Math.abs(signal));
        ctx.strokeStyle = rgba(signal >= 0 ? POS : NEG, 0.06 + 0.85 * strength);
        ctx.lineWidth = 0.5 + 2.2 * Math.min(1, Math.abs(wt) / 2);
        ctx.beginPath();
        ctx.moveTo(layerX[l], neuronY[l][from]);
        ctx.lineTo(layerX[l + 1], neuronY[l + 1][to]);
        ctx.stroke();
      }
    }
  }

  // Nöronlar
  const radius = Math.min(9, (h - top - bottom) / (Math.max(...sizes) * 2.6));
  for (let l = 0; l < sizes.length; l++) {
    for (let i = 0; i < sizes[l]; i++) {
      const a = net.activations[l][i];
      const x = layerX[l];
      const y = neuronY[l][i];
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba(a >= 0 ? POS : NEG, Math.min(1, Math.abs(a)));
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Etiketler
  ctx.font = '11px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  INPUT_LABELS[creature.kind].forEach((label, i) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(label, layerX[0] - radius - 6, neuronY[0][i]);
  });
  ctx.textAlign = 'left';
  const last = sizes.length - 1;
  OUTPUT_LABELS.forEach((label, i) => {
    const v = net.activations[last][i];
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(label, layerX[last] + radius + 6, neuronY[last][i] - 7);
    ctx.fillStyle = v >= 0 ? rgba(POS, 1) : rgba(NEG, 1);
    ctx.fillText(v.toFixed(2), layerX[last] + radius + 6, neuronY[last][i] + 7);
  });
}
