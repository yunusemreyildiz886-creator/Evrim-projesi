import type { SkullParams } from './data';

type Pt = [number, number];

export function lerpSkull(a: SkullParams, b: SkullParams, k: number): SkullParams {
  const out = {} as SkullParams;
  for (const key of Object.keys(a) as (keyof SkullParams)[]) out[key] = a[key] + (b[key] - a[key]) * k;
  return out;
}

/**
 * Kafatasının yandan görünüşü (sağa bakıyor).
 * Koordinatlar ~[-90, 110] × [-110, 75] birimlik bir kutuda; çizimde ölçeklenir.
 */
function cranium(p: SkullParams): Pt[] {
  const L = 0.82 + 0.38 * p.length;
  const V = p.vault;
  const F = p.forehead;
  const B = p.brow;
  const P = p.prog;
  return [
    [-28, 16], // kafa tabanı
    [-62 * L - 4, 2 - 6 * V], // arka çıkıntı
    [-60 * L, -30 - 26 * V], // arka üst
    [-38 * L, -52 - 36 * V], // tepeye doğru
    [-6, -58 - 42 * V - 9 * p.crest], // tepe
    [22 + 20 * F, -36 - 30 * V - 12 * F], // alın
    [40 + 8 * F + 6 * B, -28 - 4 * B - 4 * F], // kaş üstü
    [47 + 18 * B, -19 - 3 * B], // kaş çıkıntısı
    [42 + 3 * B, -11], // burun kökü
    [51 + 26 * P, 4], // burun kemiği
    [49 + 36 * P, 13], // burun altı
    [52 + 44 * P, 25], // üst dişler (ön)
    [22, 27], // üst dişler (arka)
    [-6, 19], // elmacık arkası
  ];
}

function mandible(p: SkullParams): Pt[] {
  const P = p.prog;
  const J = p.jaw;
  const C = p.chin;
  return [
    [-15, 14], // eklem
    [-12, 30],
    [-14 - 6 * J, 44 + 6 * J], // çene köşesi
    [6, 53 + 6 * J],
    [30 + 26 * P, 56 + 6 * J], // çene altı
    [42 + 32 * P + 9 * C, 48 + 4 * J - 2 * C], // çene ucu
    [50 + 41 * P, 31], // alt dişler (ön)
    [20, 31],
    [4, 16], // koronoid çıkıntı
    [-4, 24], // çentik
  ];
}

/** Kapalı Catmull-Rom eğrisi: noktalardan geçen yumuşak bir şekil. */
function smoothPath(ctx: CanvasRenderingContext2D, pts: Pt[], tension = 0.5): void {
  const n = pts.length;
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const t = tension / 3;
    ctx.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) * t,
      p1[1] + (p2[1] - p0[1]) * t,
      p2[0] - (p3[0] - p1[0]) * t,
      p2[1] - (p3[1] - p1[1]) * t,
      p2[0],
      p2[1],
    );
  }
  ctx.closePath();
}

export interface SkullStyle {
  /** Sadece kesikli çizgiyle hayalet görünüm (karşılaştırma için) */
  ghost?: boolean;
  ghostColor?: string;
  /** Kafatası içinde beyni göster */
  showBrain?: boolean;
  /** Vurgu rengi (beyin parıltısı) */
  accent?: string;
  /** Gelecek senaryosu: beyin-bilgisayar arayüzü */
  implant?: boolean;
}

/**
 * Kafatasını (cx, cy) merkezli, yaklaşık `size` piksel genişliğinde çizer.
 */
export function drawSkull(
  ctx: CanvasRenderingContext2D,
  p: SkullParams,
  cx: number,
  cy: number,
  size: number,
  style: SkullStyle = {},
): void {
  const s = size / 200;
  ctx.save();
  ctx.translate(cx - 8 * s, cy + 8 * s);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const cr = cranium(p);
  const md = mandible(p);

  if (style.ghost) {
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = style.ghostColor ?? 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 1.6 / s;
    ctx.beginPath();
    smoothPath(ctx, cr);
    ctx.stroke();
    ctx.beginPath();
    smoothPath(ctx, md);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Gölge
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 10;
  const bone = ctx.createLinearGradient(-60, -100, 60, 60);
  bone.addColorStop(0, '#f6ecd6');
  bone.addColorStop(0.55, '#dccaa6');
  bone.addColorStop(1, '#a8916b');
  ctx.fillStyle = bone;
  ctx.beginPath();
  smoothPath(ctx, md);
  ctx.fill();
  ctx.beginPath();
  smoothPath(ctx, cr);
  ctx.fill();
  ctx.restore();

  // Beyin (yarı saydam, kafatası içinde)
  if (style.showBrain) {
    ctx.save();
    ctx.beginPath();
    smoothPath(ctx, cr);
    ctx.clip();
    const L = 0.82 + 0.38 * p.length;
    const bx = -14 * L + 6;
    const by = -26 - 20 * p.vault;
    const rx = 44 * L + 8 * p.vault;
    const ry = 22 + 26 * p.vault;
    const g = ctx.createRadialGradient(bx, by, 4, bx, by, Math.max(rx, ry));
    const accent = style.accent ?? '#f472b6';
    g.addColorStop(0, hexA(accent, 0.55));
    g.addColorStop(0.7, hexA(accent, 0.18));
    g.addColorStop(1, hexA(accent, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Dış hatlar
  ctx.strokeStyle = '#6b5a40';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  smoothPath(ctx, md);
  ctx.stroke();
  ctx.beginPath();
  smoothPath(ctx, cr);
  ctx.stroke();

  const P = p.prog;
  const B = p.brow;

  // Göz çukuru
  ctx.fillStyle = '#2a2118';
  ctx.beginPath();
  ctx.ellipse(32 + 6 * P + 3 * B, -5 + 1 * B, 10, 9 - 1.5 * B, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Burun boşluğu
  ctx.beginPath();
  ctx.moveTo(43 + 20 * P, -1);
  ctx.quadraticCurveTo(49 + 30 * P, 6, 44 + 27 * P, 12);
  ctx.quadraticCurveTo(39 + 22 * P, 6, 43 + 20 * P, -1);
  ctx.fill();

  // Elmacık kemiği
  ctx.strokeStyle = 'rgba(107, 90, 64, 0.8)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(30 + 4 * P, 8);
  ctx.quadraticCurveTo(10, 14, -12, 9);
  ctx.stroke();

  // Şakak çizgisi
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(107, 90, 64, 0.45)';
  ctx.beginPath();
  ctx.moveTo(40 + 8 * B, -26);
  ctx.quadraticCurveTo(-10, -40 - 30 * p.vault, -40, -12);
  ctx.stroke();

  // Dişler
  const upFront: Pt = [52 + 44 * P, 25];
  const loFront: Pt = [50 + 41 * P, 31];
  ctx.fillStyle = '#fbf6ea';
  ctx.strokeStyle = '#7a6a4f';
  ctx.lineWidth = 0.8;
  const teeth = 6;
  for (let i = 0; i < teeth; i++) {
    const k = i / teeth;
    const ux = upFront[0] + (22 - upFront[0]) * k;
    const lx = loFront[0] + (20 - loFront[0]) * k;
    const w = (upFront[0] - 22) / teeth - 0.6;
    const big = 1 + p.jaw * 0.5 * k; // arka dişler irileşir
    ctx.beginPath();
    ctx.roundRect(ux - w, 24.5, w, 4 * big, 1);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(lx - w, 28.5, w, 3.5 * big, 1);
    ctx.fill();
    ctx.stroke();
  }

  // Beyin-bilgisayar arayüzü (gelecek senaryosu)
  if (style.implant) {
    ctx.save();
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-30, -84);
    ctx.lineTo(-10, -92);
    ctx.lineTo(8, -88);
    ctx.moveTo(-10, -92);
    ctx.lineTo(-14, -70);
    ctx.lineTo(-30, -60);
    ctx.moveTo(-14, -70);
    ctx.lineTo(4, -62);
    ctx.stroke();
    ctx.fillStyle = '#a5f3fc';
    for (const [x, y] of [
      [-30, -84],
      [8, -88],
      [-30, -60],
      [4, -62],
      [-10, -92],
    ] as Pt[]) {
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

function hexA(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
