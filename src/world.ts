import { CONFIG } from './config';
import { Creature, type Food } from './creature';
import { SpatialGrid } from './grid';
import type { NeuralNetwork } from './neural';
import { clamp, gaussian, rand, TAU, wrapAngle } from './utils';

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
  population: number;
  /** Yaratık başına 1000 adımda yenen yemek: evrimin "öğrenme eğrisi". */
  foodRate: number;
  /** Yemek gören yaratıkların ona doğru ilerleme isabeti: 0 = rastgele, 1 = dosdoğru yemeğe. */
  aim: number;
  avgGeneration: number;
}

export class World {
  readonly width = CONFIG.worldWidth;
  readonly height = CONFIG.worldHeight;

  creatures: Creature[] = [];
  food: Food[] = [];
  patches: Patch[] = [];
  history: HistoryPoint[] = [];

  tick = 0;
  births = 0;
  deaths = 0;
  maxGeneration = 0;

  private hallOfFame: FameEntry[] = [];
  private readonly foodGrid: SpatialGrid<Food>;
  private readonly creatureGrid: SpatialGrid<Creature>;
  private foodAccumulator = 0;
  private windowEaten = 0;
  private windowCreatureTicks = 0;
  private windowAim = 0;
  private windowAimSamples = 0;

  constructor() {
    this.foodGrid = new SpatialGrid(this.width, this.height, CONFIG.visionRange);
    this.creatureGrid = new SpatialGrid(this.width, this.height, CONFIG.visionRange);
    this.reset();
  }

  reset(): void {
    this.creatures = [];
    this.food = [];
    this.history = [];
    this.hallOfFame = [];
    this.tick = this.births = this.deaths = this.maxGeneration = 0;
    this.foodAccumulator = this.windowEaten = this.windowCreatureTicks = this.windowAim = this.windowAimSamples = 0;

    this.patches = Array.from({ length: CONFIG.foodPatchCount }, () => {
      const a = rand(0, TAU);
      return { x: rand(200, this.width - 200), y: rand(200, this.height - 200), vx: Math.cos(a) * 0.15, vy: Math.sin(a) * 0.15 };
    });

    for (let i = 0; i < CONFIG.maxFood * 0.7; i++) this.spawnFood();
    for (let i = 0; i < CONFIG.initialCreatures; i++) {
      this.creatures.push(Creature.random(rand(20, this.width - 20), rand(20, this.height - 20)));
    }
  }

  /** Simülasyonu bir adım ilerletir. */
  step(): void {
    this.tick++;
    this.updatePatches();
    this.growFood();

    this.foodGrid.clear();
    for (const f of this.food) this.foodGrid.insert(f);
    this.creatureGrid.clear();
    for (const c of this.creatures) this.creatureGrid.insert(c);

    for (const c of this.creatures) this.updateCreature(c);

    // Yenen yemekleri temizle
    this.food = this.food.filter((f) => !f.eaten);

    // Ölümler ve doğumlar
    const alive: Creature[] = [];
    const newborns: Creature[] = [];
    for (const c of this.creatures) {
      if (c.energy <= 0 || c.age > CONFIG.maxAge) {
        c.dead = true;
        this.deaths++;
        this.remember(c);
        continue;
      }
      alive.push(c);
      if (c.energy >= CONFIG.reproduceAt && alive.length + newborns.length < CONFIG.maxCreatures) {
        const child = c.reproduce();
        child.x = clamp(child.x, CONFIG.creatureRadius, this.width - CONFIG.creatureRadius);
        child.y = clamp(child.y, CONFIG.creatureRadius, this.height - CONFIG.creatureRadius);
        newborns.push(child);
        this.births++;
        if (child.generation > this.maxGeneration) this.maxGeneration = child.generation;
      }
    }
    this.creatures = alive.concat(newborns);

    this.keepPopulationAlive();

    this.windowCreatureTicks += this.creatures.length;
    if (this.tick % CONFIG.historyInterval === 0) this.recordHistory();
  }

  private updateCreature(c: Creature): void {
    const vr = CONFIG.visionRange;
    const vr2 = vr * vr;
    const r = CONFIG.creatureRadius;

    // --- 1) Algıla ---
    let nearestFood: Food | null = null;
    let foodD2 = vr2;
    this.foodGrid.forEachNear(c.x, c.y, vr, (f) => {
      if (f.eaten) return;
      const dx = f.x - c.x;
      const dy = f.y - c.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < foodD2) {
        foodD2 = d2;
        nearestFood = f;
      }
    });

    let nearestCreature: Creature | null = null;
    let creatureD2 = vr2;
    this.creatureGrid.forEachNear(c.x, c.y, vr, (o) => {
      if (o === c) return;
      const dx = o.x - c.x;
      const dy = o.y - c.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < creatureD2) {
        creatureD2 = d2;
        nearestCreature = o;
      }
    });

    const inp = c.inputs;
    const food = nearestFood as Food | null;
    const other = nearestCreature as Creature | null;
    inp[0] = food ? wrapAngle(Math.atan2(food.y - c.y, food.x - c.x) - c.angle) / Math.PI : 0;
    inp[1] = food ? 1 - Math.sqrt(foodD2) / vr : 0;
    inp[2] = other ? wrapAngle(Math.atan2(other.y - c.y, other.x - c.x) - c.angle) / Math.PI : 0;
    inp[3] = other ? 1 - Math.sqrt(creatureD2) / vr : 0;
    inp[4] = this.wallProximity(c);
    inp[5] = c.energy / CONFIG.maxEnergy;
    inp[6] = c.speed / CONFIG.maxSpeed;
    c.targetFood = food;

    // --- 2) Düşün ---
    const out = c.brain.forward(inp);

    // --- 3) Hareket et ---
    c.angle = wrapAngle(c.angle + out[0] * CONFIG.maxTurn);
    const targetSpeed = ((out[1] + 1) / 2) * CONFIG.maxSpeed;
    c.speed += (targetSpeed - c.speed) * CONFIG.acceleration;
    c.x = clamp(c.x + Math.cos(c.angle) * c.speed, r, this.width - r);
    c.y = clamp(c.y + Math.sin(c.angle) * c.speed, r, this.height - r);

    // Öğrenme ölçütü: yemeğe doğru mu gidiyor? (yön isabeti × hız)
    if (food) {
      const rel = wrapAngle(Math.atan2(food.y - c.y, food.x - c.x) - c.angle);
      this.windowAim += Math.cos(rel) * (c.speed / CONFIG.maxSpeed);
      this.windowAimSamples++;
    }

    c.energy -= CONFIG.baseMetabolism + CONFIG.moveCost * c.speed * c.speed;
    c.age++;

    // --- 4) Ye ---
    const reach = r + CONFIG.foodRadius;
    this.foodGrid.forEachNear(c.x, c.y, reach, (f) => {
      if (f.eaten) return;
      const dx = f.x - c.x;
      const dy = f.y - c.y;
      if (dx * dx + dy * dy <= reach * reach) {
        f.eaten = true;
        c.energy = Math.min(CONFIG.maxEnergy, c.energy + CONFIG.foodEnergy);
        c.foodEaten++;
        this.windowEaten++;
      }
    });
  }

  /** Baktığı yöndeki duvara ne kadar yakın? 1 = dibinde, 0 = görüş mesafesinin dışında. */
  private wallProximity(c: Creature): number {
    const cos = Math.cos(c.angle);
    const sin = Math.sin(c.angle);
    let t = Infinity;
    if (cos > 1e-6) t = Math.min(t, (this.width - c.x) / cos);
    else if (cos < -1e-6) t = Math.min(t, -c.x / cos);
    if (sin > 1e-6) t = Math.min(t, (this.height - c.y) / sin);
    else if (sin < -1e-6) t = Math.min(t, -c.y / sin);
    return t < CONFIG.visionRange ? 1 - t / CONFIG.visionRange : 0;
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
    const hof = this.hallOfFame;
    if (hof.length >= CONFIG.hallOfFameSize && c.foodEaten <= hof[hof.length - 1].score) return;
    hof.push({ brain: c.brain, hue: c.hue, generation: c.generation, score: c.foodEaten });
    hof.sort((a, b) => b.score - a.score);
    if (hof.length > CONFIG.hallOfFameSize) hof.pop();
  }

  /**
   * Popülasyon çok azalırsa yenilerini ekler: yarısı tamamen rastgele,
   * yarısı geçmişin en başarılı beyinlerinin mutasyonlu kopyaları.
   */
  private keepPopulationAlive(): void {
    while (this.creatures.length < CONFIG.minCreatures) {
      const x = rand(20, this.width - 20);
      const y = rand(20, this.height - 20);
      const hof = this.hallOfFame;
      if (hof.length > 0 && Math.random() < 0.5) {
        const e = hof[Math.floor(Math.random() * hof.length)];
        const brain = e.brain.clone();
        brain.mutate(CONFIG.mutationRate, CONFIG.mutationStrength);
        const c = new Creature(x, y, rand(0, TAU), brain, e.generation + 1, e.hue, CONFIG.startEnergy);
        this.creatures.push(c);
      } else {
        this.creatures.push(Creature.random(x, y));
      }
    }
  }

  private recordHistory(): void {
    const n = this.creatures.length;
    const avgGeneration = n > 0 ? this.creatures.reduce((s, c) => s + c.generation, 0) / n : 0;
    const foodRate = this.windowCreatureTicks > 0 ? (this.windowEaten / this.windowCreatureTicks) * 1000 : 0;
    const aim = this.windowAimSamples > 0 ? this.windowAim / this.windowAimSamples : 0;
    this.history.push({ tick: this.tick, population: n, foodRate, aim, avgGeneration });
    // Eski veriyi silmek yerine sıkıştır: evrimin başlangıcı grafikte hep görünsün
    if (this.history.length > CONFIG.historyLength) this.history = compress(this.history);
    this.windowEaten = 0;
    this.windowCreatureTicks = 0;
    this.windowAim = 0;
    this.windowAimSamples = 0;
  }

  /**
   * Hayattaki en başarılı yaratık: yaşına göre en çok yemek toplayan.
   * Yaşlılıktan ölmek üzere olanlar atlanır ki seçince hemen ölmesin.
   */
  best(): Creature | null {
    let best: Creature | null = null;
    let bestScore = -1;
    for (const c of this.creatures) {
      if (c.age < 300 || c.age > CONFIG.maxAge * 0.85) continue;
      const score = (c.foodEaten + c.children * 2) / c.age;
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best ?? this.creatures[0] ?? null;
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

  get averageGeneration(): number {
    const n = this.creatures.length;
    return n > 0 ? this.creatures.reduce((s, c) => s + c.generation, 0) / n : 0;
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
      population: (a.population + b.population) / 2,
      foodRate: (a.foodRate + b.foodRate) / 2,
      aim: (a.aim + b.aim) / 2,
      avgGeneration: (a.avgGeneration + b.avgGeneration) / 2,
    });
  }
  if (h.length % 2 === 1) out.push(h[h.length - 1]);
  return out;
}
