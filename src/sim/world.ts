import { CONFIG } from './config';
import { Creature, traits, type Food, type Kind } from './creature';
import { SpatialGrid } from './grid';
import type { NeuralNetwork } from './neural';
import { clamp, gaussian, rand, TAU, wrapAngle } from '../shared/utils';

interface Patch {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface FameEntry {
  brain: NeuralNetwork;
  hue: number;
  generation: number;
  score: number;
}

export interface HistoryPoint {
  tick: number;
  prey: number;
  predators: number;
  /** Yemek gören avların ona doğru ilerleme isabeti: 0 = rastgele, 1 = dosdoğru yemeğe. */
  aim: number;
  /** Avcı gören avların ona sırtını dönme oranı: 0 = rastgele, 1 = tam ters yöne kaçış. */
  flee: number;
  /** Av gören avcıların ona dönük olma oranı: 0 = rastgele, 1 = tam avına kilitli. */
  hunt: number;
}

/** Görsel efektler için olaylar (çizici her karede tüketir). */
export interface WorldEvent {
  type: 'eat' | 'birth' | 'death' | 'kill';
  x: number;
  y: number;
  hue: number;
  kind: Kind;
}

class Meter {
  sum = 0;
  n = 0;
  add(v: number): void {
    this.sum += v;
    this.n++;
  }
  take(): number {
    const v = this.n > 0 ? this.sum / this.n : 0;
    this.sum = this.n = 0;
    return v;
  }
}

export class World {
  readonly width = CONFIG.worldWidth;
  readonly height = CONFIG.worldHeight;

  creatures: Creature[] = [];
  food: Food[] = [];
  patches: Patch[] = [];
  history: HistoryPoint[] = [];
  events: WorldEvent[] = [];

  tick = 0;
  births = 0;
  deaths = 0;
  kills = 0;
  maxGeneration = 0;
  preyCount = 0;
  predatorCount = 0;

  private hallOfFame: Record<Kind, FameEntry[]> = { prey: [], predator: [] };
  private readonly foodGrid: SpatialGrid<Food>;
  private readonly preyGrid: SpatialGrid<Creature>;
  private readonly predatorGrid: SpatialGrid<Creature>;
  private foodAccumulator = 0;
  private aim = new Meter();
  private flee = new Meter();
  private hunt = new Meter();

  constructor() {
    const cell = Math.max(CONFIG.visionRange, CONFIG.predatorVision);
    this.foodGrid = new SpatialGrid(this.width, this.height, CONFIG.visionRange);
    this.preyGrid = new SpatialGrid(this.width, this.height, cell);
    this.predatorGrid = new SpatialGrid(this.width, this.height, cell);
    this.reset();
  }

  reset(): void {
    this.creatures = [];
    this.food = [];
    this.history = [];
    this.events = [];
    this.hallOfFame = { prey: [], predator: [] };
    this.tick = this.births = this.deaths = this.kills = this.maxGeneration = 0;
    this.foodAccumulator = 0;
    this.aim = new Meter();
    this.flee = new Meter();
    this.hunt = new Meter();

    this.patches = Array.from({ length: CONFIG.foodPatchCount }, () => {
      const a = rand(0, TAU);
      return { x: rand(200, this.width - 200), y: rand(200, this.height - 200), vx: Math.cos(a) * 0.15, vy: Math.sin(a) * 0.15 };
    });

    for (let i = 0; i < CONFIG.maxFood * 0.7; i++) this.spawnFood();
    for (let i = 0; i < CONFIG.initialCreatures; i++) this.creatures.push(Creature.random('prey', rand(20, this.width - 20), rand(20, this.height - 20)));
    if (CONFIG.predatorsEnabled) this.addPredators(CONFIG.initialPredators);
    this.count();
  }

  /** Avcıları aç/kapat. */
  setPredators(enabled: boolean): void {
    CONFIG.predatorsEnabled = enabled;
    if (enabled) {
      if (this.predatorCount === 0) this.addPredators(CONFIG.initialPredators);
    } else {
      for (const c of this.creatures) if (c.kind === 'predator') c.dead = true;
      this.creatures = this.creatures.filter((c) => c.kind !== 'predator');
    }
    this.count();
  }

  private addPredators(n: number): void {
    for (let i = 0; i < n; i++) this.creatures.push(this.spawn('predator'));
  }

  /** Simülasyonu bir adım ilerletir. */
  step(): void {
    this.tick++;
    this.updatePatches();
    this.growFood();

    this.foodGrid.clear();
    for (const f of this.food) this.foodGrid.insert(f);
    this.preyGrid.clear();
    this.predatorGrid.clear();
    for (const c of this.creatures) (c.kind === 'prey' ? this.preyGrid : this.predatorGrid).insert(c);

    for (const c of this.creatures) if (!c.dead) this.updateCreature(c);

    this.food = this.food.filter((f) => !f.eaten);

    // Ölümler ve doğumlar
    const alive: Creature[] = [];
    const newborns: Creature[] = [];
    let preyN = 0;
    let predN = 0;
    for (const c of this.creatures) {
      const tr = traits(c.kind);
      if (c.dead || c.energy <= 0 || c.age > tr.maxAge) {
        if (!c.dead) {
          c.dead = true;
          this.emit('death', c);
        }
        this.deaths++;
        this.remember(c);
        continue;
      }
      alive.push(c);
      if (c.kind === 'prey') preyN++;
      else predN++;
    }
    for (const c of alive) {
      const tr = traits(c.kind);
      const room = c.kind === 'prey' ? preyN < CONFIG.maxCreatures : predN < CONFIG.maxPredators;
      if (c.energy >= tr.reproduceAt && room) {
        const child = c.reproduce();
        child.x = clamp(child.x, tr.radius, this.width - tr.radius);
        child.y = clamp(child.y, tr.radius, this.height - tr.radius);
        newborns.push(child);
        this.births++;
        this.emit('birth', child);
        if (c.kind === 'prey') preyN++;
        else predN++;
        if (child.generation > this.maxGeneration) this.maxGeneration = child.generation;
      }
    }
    this.creatures = alive.concat(newborns);
    this.count();
    this.keepPopulationAlive();

    if (this.tick % CONFIG.historyInterval === 0) this.recordHistory();
    if (this.events.length > 600) this.events.splice(0, this.events.length - 600);
  }

  private count(): void {
    let p = 0;
    for (const c of this.creatures) if (c.kind === 'prey') p++;
    this.preyCount = p;
    this.predatorCount = this.creatures.length - p;
  }

  private nearest<T extends { x: number; y: number }>(
    grid: SpatialGrid<T>,
    c: Creature,
    range: number,
    skip: (item: T) => boolean,
  ): { item: T | null; d2: number } {
    let best: T | null = null;
    let bestD2 = range * range;
    grid.forEachNear(c.x, c.y, range, (o) => {
      if (skip(o)) return;
      const dx = o.x - c.x;
      const dy = o.y - c.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = o;
      }
    });
    return { item: best, d2: bestD2 };
  }

  private updateCreature(c: Creature): void {
    const tr = traits(c.kind);
    const vr = tr.vision;
    const isPrey = c.kind === 'prey';

    // --- 1) Algıla ---
    const target = isPrey
      ? this.nearest(this.foodGrid, c, vr, (f) => f.eaten)
      : this.nearest(this.preyGrid, c, vr, (o) => o.dead);
    const threat = isPrey
      ? this.nearest(this.predatorGrid, c, vr, (o) => o.dead)
      : this.nearest(this.predatorGrid, c, vr, (o) => o === c || o.dead);

    const tg = target.item as { x: number; y: number } | null;
    const th = threat.item as { x: number; y: number } | null;
    const inp = c.inputs;
    const tgRel = tg ? wrapAngle(Math.atan2(tg.y - c.y, tg.x - c.x) - c.angle) : 0;
    const thRel = th ? wrapAngle(Math.atan2(th.y - c.y, th.x - c.x) - c.angle) : 0;
    inp[0] = tgRel / Math.PI;
    inp[1] = tg ? 1 - Math.sqrt(target.d2) / vr : 0;
    inp[2] = thRel / Math.PI;
    inp[3] = th ? 1 - Math.sqrt(threat.d2) / vr : 0;
    inp[4] = this.wallProximity(c, vr);
    inp[5] = c.energy / tr.maxEnergy;
    inp[6] = c.speed / tr.maxSpeed;
    c.target = tg;
    c.threat = th;

    // --- 2) Düşün ---
    const out = c.brain.forward(inp);

    // --- 3) Hareket et ---
    c.angle = wrapAngle(c.angle + out[0] * tr.maxTurn);
    let targetSpeed = ((out[1] + 1) / 2) * tr.maxSpeed;
    if (c.digest > 0) {
      c.digest--;
      targetSpeed *= 0.5; // tok avcı yavaşlar
    }
    c.speed += (targetSpeed - c.speed) * CONFIG.acceleration;
    c.x = clamp(c.x + Math.cos(c.angle) * c.speed, tr.radius, this.width - tr.radius);
    c.y = clamp(c.y + Math.sin(c.angle) * c.speed, tr.radius, this.height - tr.radius);
    c.energy -= tr.metabolism + tr.moveCost * c.speed * c.speed;
    c.age++;
    c.phase += 0.15 + c.speed * 0.25;
    if (this.tick % 2 === 0) c.pushTrail();

    // Öğrenme ölçütleri (hareket sonrası yöne göre)
    // aim: yemeğe doğru ne kadar hızlı ilerliyor · hunt / flee: ava dönük mü, avcıya sırtını mı dönmüş
    if (tg) {
      const facing = Math.cos(wrapAngle(Math.atan2(tg.y - c.y, tg.x - c.x) - c.angle));
      if (isPrey) this.aim.add(facing * (c.speed / tr.maxSpeed));
      else this.hunt.add(facing);
    }
    if (isPrey && th) this.flee.add(-Math.cos(wrapAngle(Math.atan2(th.y - c.y, th.x - c.x) - c.angle)));

    // --- 4) Ye ---
    if (isPrey) {
      const reach = tr.radius + CONFIG.foodRadius;
      this.foodGrid.forEachNear(c.x, c.y, reach, (f) => {
        if (f.eaten) return;
        const dx = f.x - c.x;
        const dy = f.y - c.y;
        if (dx * dx + dy * dy <= reach * reach) {
          f.eaten = true;
          c.energy = Math.min(tr.maxEnergy, c.energy + CONFIG.foodEnergy);
          c.foodEaten++;
          if (Math.random() < 0.35) this.emit('eat', c, f.x, f.y);
        }
      });
    } else if (c.digest === 0) {
      const reach = tr.radius + CONFIG.creatureRadius;
      let caught: Creature | null = null;
      this.preyGrid.forEachNear(c.x, c.y, reach, (o) => {
        if (caught || o.dead) return;
        const dx = o.x - c.x;
        const dy = o.y - c.y;
        if (dx * dx + dy * dy <= reach * reach) caught = o;
      });
      const prey = caught as Creature | null;
      if (prey) {
        prey.dead = true;
        c.energy = Math.min(tr.maxEnergy, c.energy + CONFIG.predatorFeedBase + Math.max(0, prey.energy) * CONFIG.predatorFeedRatio);
        c.foodEaten++;
        c.digest = CONFIG.predatorDigestTicks;
        this.kills++;
        this.emit('kill', prey);
      }
    }
  }

  private emit(type: WorldEvent['type'], c: Creature, x = c.x, y = c.y): void {
    this.events.push({ type, x, y, hue: c.hue, kind: c.kind });
  }

  /** Baktığı yöndeki duvara ne kadar yakın? 1 = dibinde, 0 = görüş mesafesinin dışında. */
  private wallProximity(c: Creature, range: number): number {
    const cos = Math.cos(c.angle);
    const sin = Math.sin(c.angle);
    let t = Infinity;
    if (cos > 1e-6) t = Math.min(t, (this.width - c.x) / cos);
    else if (cos < -1e-6) t = Math.min(t, -c.x / cos);
    if (sin > 1e-6) t = Math.min(t, (this.height - c.y) / sin);
    else if (sin < -1e-6) t = Math.min(t, -c.y / sin);
    return t < range ? 1 - t / range : 0;
  }

  private updatePatches(): void {
    const m = 150;
    for (const p of this.patches) {
      if (Math.random() < 0.002) {
        const a = rand(0, TAU);
        p.vx = Math.cos(a) * 0.15;
        p.vy = Math.sin(a) * 0.15;
      }
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < m || p.x > this.width - m) p.vx *= -1;
      if (p.y < m || p.y > this.height - m) p.vy *= -1;
    }
  }

  private growFood(): void {
    this.foodAccumulator += CONFIG.foodPerTick;
    while (this.foodAccumulator >= 1) {
      this.foodAccumulator--;
      if (this.food.length < CONFIG.maxFood) this.spawnFood();
    }
  }

  private spawnFood(): void {
    const fr = CONFIG.foodRadius;
    let x: number;
    let y: number;
    if (Math.random() < CONFIG.foodPatchRatio && this.patches.length > 0) {
      const p = this.patches[Math.floor(Math.random() * this.patches.length)];
      x = p.x + gaussian() * CONFIG.foodPatchSpread;
      y = p.y + gaussian() * CONFIG.foodPatchSpread;
    } else {
      x = rand(0, this.width);
      y = rand(0, this.height);
    }
    this.food.push({ x: clamp(x, fr, this.width - fr), y: clamp(y, fr, this.height - fr), eaten: false });
  }

  /** Ölen yaratıklardan en başarılıların beyinlerini saklar (popülasyon çökerse buradan devam edilir). */
  private remember(c: Creature): void {
    if (c.foodEaten === 0) return;
    const hof = this.hallOfFame[c.kind];
    if (hof.length >= CONFIG.hallOfFameSize && c.foodEaten <= hof[hof.length - 1].score) return;
    hof.push({ brain: c.brain, hue: c.hue, generation: c.generation, score: c.foodEaten });
    hof.sort((a, b) => b.score - a.score);
    if (hof.length > CONFIG.hallOfFameSize) hof.pop();
  }

  /** Yarı yarıya: tamamen rastgele ya da geçmişin en başarılı beyinlerinin mutasyonlu kopyası. */
  private spawn(kind: Kind): Creature {
    const x = rand(20, this.width - 20);
    const y = rand(20, this.height - 20);
    const hof = this.hallOfFame[kind];
    if (hof.length > 0 && Math.random() < 0.5) {
      const e = hof[Math.floor(Math.random() * hof.length)];
      const brain = e.brain.clone();
      brain.mutate(CONFIG.mutationRate, CONFIG.mutationStrength);
      return new Creature(kind, x, y, rand(0, TAU), brain, e.generation + 1, e.hue, traits(kind).startEnergy);
    }
    return Creature.random(kind, x, y);
  }

  /** Popülasyon çok azalırsa yenilerini ekler (soy tükenmesin). */
  private keepPopulationAlive(): void {
    while (this.preyCount < CONFIG.minCreatures) {
      this.creatures.push(this.spawn('prey'));
      this.preyCount++;
    }
    if (CONFIG.predatorsEnabled) {
      while (this.predatorCount < CONFIG.minPredators) {
        this.creatures.push(this.spawn('predator'));
        this.predatorCount++;
      }
    }
  }

  private recordHistory(): void {
    this.history.push({
      tick: this.tick,
      prey: this.preyCount,
      predators: this.predatorCount,
      aim: this.aim.take(),
      flee: this.flee.take(),
      hunt: this.hunt.take(),
    });
    // Eski veriyi silmek yerine sıkıştır: evrimin başlangıcı grafikte hep görünsün
    if (this.history.length > CONFIG.historyLength) this.history = compress(this.history);
  }

  /**
   * Hayattaki en başarılı yaratık: yaşına göre en çok yiyen/avlayan.
   * Yaşlılıktan ölmek üzere olanlar atlanır ki seçince hemen ölmesin.
   */
  best(kind: Kind = 'prey'): Creature | null {
    let best: Creature | null = null;
    let bestScore = -1;
    for (const c of this.creatures) {
      if (c.kind !== kind) continue;
      const maxAge = traits(kind).maxAge;
      if (c.age < 300 || c.age > maxAge * 0.85) continue;
      const score = (c.foodEaten + c.children * 2) / c.age;
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best ?? this.creatures.find((c) => c.kind === kind) ?? null;
  }

  /** Verilen noktaya en yakın yaratık (dokunarak seçmek için). */
  pick(x: number, y: number, maxDist: number): Creature | null {
    let best: Creature | null = null;
    let bestD2 = maxDist * maxDist;
    for (const c of this.creatures) {
      const d2 = (c.x - x) ** 2 + (c.y - y) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = c;
      }
    }
    return best;
  }
}

/** Ardışık nokta çiftlerinin ortalamasını alarak geçmişi yarıya indirir. */
function compress(h: HistoryPoint[]): HistoryPoint[] {
  const out: HistoryPoint[] = [];
  for (let i = 0; i + 1 < h.length; i += 2) {
    const a = h[i];
    const b = h[i + 1];
    out.push({
      tick: b.tick,
      prey: (a.prey + b.prey) / 2,
      predators: (a.predators + b.predators) / 2,
      aim: (a.aim + b.aim) / 2,
      flee: (a.flee + b.flee) / 2,
      hunt: (a.hunt + b.hunt) / 2,
    });
  }
  if (h.length % 2 === 1) out.push(h[h.length - 1]);
  return out;
}
