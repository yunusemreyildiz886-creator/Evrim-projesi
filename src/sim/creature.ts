import { CONFIG } from './config';
import { NeuralNetwork } from './neural';
import { gaussian, rand, TAU } from '../shared/utils';

export interface Food {
  x: number;
  y: number;
  eaten: boolean;
}

export type Kind = 'prey' | 'predator';

/**
 * Beynin girdileri: yaratığın dünyayı nasıl "gördüğü". Hepsi [-1, 1] aralığında.
 * Av ve avcı aynı beyin yapısını kullanır; sadece "hedef" ve "tehdit"in ne olduğu farklıdır.
 */
export const INPUT_LABELS: Record<Kind, readonly string[]> = {
  prey: ['Yemek yönü', 'Yemek yakınlığı', 'Avcı yönü', 'Avcı yakınlığı', 'Duvar yakınlığı', 'Enerji', 'Hız'],
  predator: ['Av yönü', 'Av yakınlığı', 'Rakip yönü', 'Rakip yakınlığı', 'Duvar yakınlığı', 'Enerji', 'Hız'],
};

/** Beynin çıktıları: yaratığın ne yapacağı. */
export const OUTPUT_LABELS = ['Dönüş', 'Gaz'] as const;

export const brainSizes = (): number[] => [INPUT_LABELS.prey.length, CONFIG.hiddenSize, OUTPUT_LABELS.length];

/** Türe göre beden özellikleri. */
export function traits(kind: Kind) {
  return kind === 'prey'
    ? {
        radius: CONFIG.creatureRadius,
        vision: CONFIG.visionRange,
        maxSpeed: CONFIG.maxSpeed,
        maxTurn: CONFIG.maxTurn,
        startEnergy: CONFIG.startEnergy,
        maxEnergy: CONFIG.maxEnergy,
        reproduceAt: CONFIG.reproduceAt,
        childEnergy: CONFIG.childEnergy,
        reproduceCost: CONFIG.reproduceCost,
        metabolism: CONFIG.baseMetabolism,
        moveCost: CONFIG.moveCost,
        maxAge: CONFIG.maxAge,
      }
    : {
        radius: CONFIG.predatorRadius,
        vision: CONFIG.predatorVision,
        maxSpeed: CONFIG.predatorMaxSpeed,
        maxTurn: CONFIG.predatorMaxTurn,
        startEnergy: CONFIG.predatorStartEnergy,
        maxEnergy: CONFIG.predatorMaxEnergy,
        reproduceAt: CONFIG.predatorReproduceAt,
        childEnergy: CONFIG.predatorChildEnergy,
        reproduceCost: CONFIG.predatorReproduceCost,
        metabolism: CONFIG.predatorMetabolism,
        moveCost: CONFIG.predatorMoveCost,
        maxAge: CONFIG.predatorMaxAge,
      };
}

/** Avlar kırmızı tonlarından kaçınır, avcılar kırmızı-turuncu aralığında kalır: türler renkten ayırt edilir. */
export function randomHue(kind: Kind): number {
  return kind === 'prey' ? rand(70, 300) : rand(-15, 30);
}

function mutateHue(kind: Kind, hue: number): number {
  const h = hue + gaussian() * 6;
  return kind === 'prey' ? Math.max(70, Math.min(300, h)) : Math.max(-15, Math.min(30, h));
}

let nextId = 1;

export class Creature {
  readonly id = nextId++;
  speed = 0;
  age = 0;
  foodEaten = 0;
  children = 0;
  dead = false;
  /** Avcının sindirim sayacı (0 olunca tekrar avlanabilir) */
  digest = 0;
  readonly inputs = new Float32Array(INPUT_LABELS.prey.length);
  /** Şu an gördüğü hedef (yemek ya da av) — seçili yaratığın görüş çizgisi için. */
  target: { x: number; y: number } | null = null;
  /** Şu an gördüğü tehdit (avcı ya da rakip). */
  threat: { x: number; y: number } | null = null;
  /** En son doğurduğu yavru — seçili yaratık ölünce soyunu takip etmek için. */
  lastChild: Creature | null = null;
  /** Hareket izi (x, y çiftleri, halka tampon) */
  readonly trail = new Float32Array(CONFIG.trailLength * 2);
  trailHead = 0;
  trailCount = 0;
  /** Kuyruk dalgalanması için faz */
  phase = Math.random() * TAU;

  constructor(
    readonly kind: Kind,
    public x: number,
    public y: number,
    public angle: number,
    public brain: NeuralNetwork,
    public generation: number,
    public hue: number,
    public energy: number,
  ) {}

  static random(kind: Kind, x: number, y: number): Creature {
    return new Creature(kind, x, y, rand(0, TAU), new NeuralNetwork(brainSizes()), 0, randomHue(kind), traits(kind).startEnergy);
  }

  pushTrail(): void {
    this.trail[this.trailHead * 2] = this.x;
    this.trail[this.trailHead * 2 + 1] = this.y;
    this.trailHead = (this.trailHead + 1) % CONFIG.trailLength;
    if (this.trailCount < CONFIG.trailLength) this.trailCount++;
  }

  /** Çoğalma: beyin kopyalanır ve mutasyona uğrar, renk de hafifçe kayar (soylar renkten ayırt edilir). */
  reproduce(): Creature {
    const tr = traits(this.kind);
    const brain = this.brain.clone();
    brain.mutate(CONFIG.mutationRate, CONFIG.mutationStrength);
    const a = rand(0, TAU);
    const d = tr.radius * 2.5;
    const child = new Creature(
      this.kind,
      this.x + Math.cos(a) * d,
      this.y + Math.sin(a) * d,
      rand(0, TAU),
      brain,
      this.generation + 1,
      mutateHue(this.kind, this.hue),
      tr.childEnergy,
    );
    this.energy -= tr.reproduceCost;
    this.children++;
    this.lastChild = child;
    return child;
  }
}
