import { CONFIG } from './config';
import { NeuralNetwork } from './neural';
import { gaussian, rand, TAU } from './utils';

export interface Food {
  x: number;
  y: number;
  eaten: boolean;
}

/** Beynin girdileri: yaratığın dünyayı nasıl "gördüğü". Hepsi [-1, 1] aralığında. */
export const INPUT_LABELS = [
  'Yemek yönü',
  'Yemek yakınlığı',
  'Komşu yönü',
  'Komşu yakınlığı',
  'Duvar yakınlığı',
  'Enerji',
  'Hız',
] as const;

/** Beynin çıktıları: yaratığın ne yapacağı. */
export const OUTPUT_LABELS = ['Dönüş', 'Gaz'] as const;

export const brainSizes = (): number[] => [INPUT_LABELS.length, CONFIG.hiddenSize, OUTPUT_LABELS.length];

let nextId = 1;

export class Creature {
  readonly id = nextId++;
  speed = 0;
  age = 0;
  foodEaten = 0;
  children = 0;
  dead = false;
  readonly inputs = new Float32Array(INPUT_LABELS.length);
  /** Şu an gördüğü en yakın yemek (seçili yaratığın görüş çizgisi için). */
  targetFood: Food | null = null;
  /** En son doğurduğu yavru — seçili yaratık ölünce soyunu takip etmek için. */
  lastChild: Creature | null = null;

  constructor(
    public x: number,
    public y: number,
    public angle: number,
    public brain: NeuralNetwork,
    public generation: number,
    public hue: number,
    public energy: number,
  ) {}

  /** Tamamen rastgele beyinli, 0. nesil bir yaratık. */
  static random(x: number, y: number): Creature {
    return new Creature(x, y, rand(0, TAU), new NeuralNetwork(brainSizes()), 0, rand(0, 360), CONFIG.startEnergy);
  }

  /** Çoğalma: beyin kopyalanır ve mutasyona uğrar, renk de hafifçe kayar (soylar renkten ayırt edilir). */
  reproduce(): Creature {
    const brain = this.brain.clone();
    brain.mutate(CONFIG.mutationRate, CONFIG.mutationStrength);
    const hue = (this.hue + gaussian() * 8 + 360) % 360;
    const a = rand(0, TAU);
    const d = CONFIG.creatureRadius * 2.5;
    const child = new Creature(
      this.x + Math.cos(a) * d,
      this.y + Math.sin(a) * d,
      rand(0, TAU),
      brain,
      this.generation + 1,
      hue,
      CONFIG.childEnergy,
    );
    this.energy -= CONFIG.reproduceCost;
    this.children++;
    this.lastChild = child;
    return child;
  }
}
