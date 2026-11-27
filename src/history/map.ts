import { feature } from 'topojson-client';
import type { MultiPolygon, Polygon } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import landTopo from 'world-atlas/land-110m.json';
import { fitCanvas } from '../shared/canvas';
import { ROUTES, SITES, speciesById, type Route } from './data';

/** Haritanın sol kenarı: Afrika solda, Amerika sağda kalsın, Bering geçişi kesintisiz görünsün. */
const LON_MIN = -25;
const LON_SPAN = 360;
const LAT_MAX = 76;
const LAT_MIN = -56;
export const MAP_ASPECT = LON_SPAN / (LAT_MAX - LAT_MIN) / 1.15;

const ROUTE_COLORS: Record<Route['species'], string> = {
  erectus: '#f59e0b',
  sapiens: '#22d3ee',
};

function wrapLon(lon: number): number {
  while (lon < LON_MIN) lon += 360;
  while (lon >= LON_MIN + 360) lon -= 360;
  return lon;
}

/** Dünya haritası: kara parçaları, buluntu yerleri ve zamana göre ilerleyen göç okları. */
export class WorldMap {
  private land: number[][][] = [];
  private landCache: HTMLCanvasElement | null = null;
  private w = 0;
  private h = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const topo = landTopo as unknown as Topology<{ land: GeometryCollection }>;
    const geo = feature(topo, topo.objects.land);
    const features = 'features' in geo ? geo.features : [geo];
    for (const f of features) {
      const g = f.geometry as Polygon | MultiPolygon;
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
      for (const poly of polys) for (const ring of poly) this.land.push(ring as number[][]);
    }
  }

  private x(lon: number): number {
    return ((wrapLon(lon) - LON_MIN) / LON_SPAN) * this.w;
  }

  private y(lat: number): number {
    return ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * this.h;
  }

  private buildLandCache(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const c = document.createElement('canvas');
    c.width = Math.round(this.w * dpr);
    c.height = Math.round(this.h * dpr);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    const sx = this.w / LON_SPAN;

    ctx.fillStyle = '#1b2740';
    ctx.strokeStyle = '#2c3d5e';
    ctx.lineWidth = 0.8;
    for (const ring of this.land) {
      // Boylamı kesintisiz hale getir (halka harita kenarını aşabilir), sonra ±360 kopyalarını da çiz
      const pts: [number, number][] = [];
      let prev = wrapLon(ring[0][0]);
      for (const [lon, lat] of ring) {
        let l = lon;
        while (l - prev > 180) l -= 360;
        while (prev - l > 180) l += 360;
        pts.push([l, lat]);
        prev = l;
      }
      for (const shift of [-360, 0, 360]) {
        ctx.beginPath();
        pts.forEach(([lon, lat], i) => {
          const px = (lon + shift - LON_MIN) * sx;
          const py = this.y(lat);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    this.landCache = c;
  }

  draw(t: number, selectedId: string, now: number): void {
    const { ctx, width, height } = fitCanvas(this.canvas);
    if (width !== this.w || height !== this.h || !this.landCache) {
      this.w = width;
      this.h = height;
      this.buildLandCache();
    }

    ctx.fillStyle = '#0a1120';
    ctx.fillRect(0, 0, width, height);
    if (this.landCache) ctx.drawImage(this.landCache, 0, 0, width, height);

    // Göç yolları
    for (const r of ROUTES) {
      if (t > r.tStart) continue;
      const progress = Math.min(1, Math.log(r.tStart / t) / Math.log(r.tStart / r.tEnd));
      const alive = t >= speciesById(r.species).end;
      this.drawRoute(ctx, r, progress, alive ? 1 : 0.3);
    }

    // Buluntu yerleri
    const pulse = 0.5 + 0.5 * Math.sin(now / 400);
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    for (const site of SITES) {
      if (t > site.t) continue;
      const sp = speciesById(site.species);
      const alive = t <= sp.start && t >= sp.end;
      const px = this.x(site.lon);
      const py = this.y(site.lat);
      const selected = sp.id === selectedId;

      if (alive) {
        const g = ctx.createRadialGradient(px, py, 0, px, py, 22 + pulse * 6);
        g.addColorStop(0, hexA(sp.color, selected ? 0.55 : 0.3));
        g.addColorStop(1, hexA(sp.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, 28, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = alive ? sp.color : 'rgba(148, 163, 184, 0.45)';
      ctx.beginPath();
      ctx.arc(px, py, alive ? 3.6 : 2.4, 0, Math.PI * 2);
      ctx.fill();
      if (alive && (selected || width > 560)) {
        ctx.fillStyle = selected ? '#f8fafc' : 'rgba(226, 232, 240, 0.75)';
        ctx.textAlign = px > width - 90 ? 'right' : 'left';
        ctx.fillText(site.name, px + (ctx.textAlign === 'right' ? -7 : 7), py - 8);
      }
    }
  }

  private drawRoute(ctx: CanvasRenderingContext2D, r: Route, progress: number, alpha: number): void {
    const x0 = this.x(r.from[0]);
    const y0 = this.y(r.from[1]);
    let x1 = this.x(r.to[0]);
    const y1 = this.y(r.to[1]);
    if (Math.abs(x1 - x0) > this.w / 2) x1 += x1 < x0 ? this.w : -this.w;
    // Hafif kavisli yol
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const cx = mx - dy * 0.18;
    const cy = my + dx * 0.18;
    const at = (k: number): [number, number] => [
      (1 - k) * (1 - k) * x0 + 2 * (1 - k) * k * cx + k * k * x1,
      (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * cy + k * k * y1,
    ];

    const color = ROUTE_COLORS[r.species];
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    const steps = 30;
    for (let i = 0; i <= steps; i++) {
      const [px, py] = at((i / steps) * progress);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Ok ucu
    const [hx, hy] = at(progress);
    const [bx, by] = at(Math.max(0, progress - 0.04));
    const ang = Math.atan2(hy - by, hx - bx);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(ang) * 6, hy + Math.sin(ang) * 6);
    ctx.lineTo(hx + Math.cos(ang + 2.5) * 6, hy + Math.sin(ang + 2.5) * 6);
    ctx.lineTo(hx + Math.cos(ang - 2.5) * 6, hy + Math.sin(ang - 2.5) * 6);
    ctx.closePath();
    ctx.fill();
    if (progress < 1) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(hx, hy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function hexA(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
