import { clamp, gaussian } from '../shared/utils';

/**
 * Sıfırdan yazılmış küçük bir ileri beslemeli sinir ağı.
 *
 * Kütüphane yok, geri yayılım (backpropagation) yok: ağ hiçbir zaman "eğitilmez".
 * Ağırlıklar sadece yavrulara kopyalanırken rastgele mutasyona uğrar;
 * iyi ağırlıklar doğal seçilimle hayatta kalır.
 *
 * Katman l'nin ağırlıkları düz bir dizide tutulur:
 *   weights[l][j * (nIn + 1) + i]  → girdi i'den çıktı j'ye ağırlık
 *   weights[l][j * (nIn + 1) + nIn] → çıktı j'nin bias'ı
 */
export class NeuralNetwork {
  readonly sizes: number[];
  readonly weights: Float32Array[];
  /** Son forward() çağrısındaki her nöronun değeri — beyin görselleştirmesi için. */
  readonly activations: Float32Array[];

  constructor(sizes: number[], weights?: Float32Array[]) {
    this.sizes = sizes;
    this.weights =
      weights ??
      sizes.slice(0, -1).map((nIn, l) => {
        const w = new Float32Array((nIn + 1) * sizes[l + 1]);
        const scale = 1.5 / Math.sqrt(nIn + 1);
        for (let k = 0; k < w.length; k++) w[k] = gaussian() * scale;
        return w;
      });
    this.activations = sizes.map((n) => new Float32Array(n));
  }

  forward(input: ArrayLike<number>): Float32Array {
    const first = this.activations[0];
    for (let i = 0; i < first.length; i++) first[i] = input[i];

    for (let l = 0; l < this.weights.length; l++) {
      const inp = this.activations[l];
      const out = this.activations[l + 1];
      const w = this.weights[l];
      const nIn = inp.length;
      const stride = nIn + 1;
      for (let j = 0; j < out.length; j++) {
        const row = j * stride;
        let sum = w[row + nIn]; // bias
        for (let i = 0; i < nIn; i++) sum += w[row + i] * inp[i];
        out[j] = Math.tanh(sum);
      }
    }
    return this.activations[this.activations.length - 1];
  }

  /** Katman `layer`'da `from` nöronundan `to` nöronuna giden ağırlık. */
  weight(layer: number, from: number, to: number): number {
    return this.weights[layer][to * (this.sizes[layer] + 1) + from];
  }

  clone(): NeuralNetwork {
    return new NeuralNetwork(
      this.sizes,
      this.weights.map((w) => w.slice()),
    );
  }

  /**
   * Her ağırlık `rate` olasılıkla değişir: çoğunlukla küçük bir kayma,
   * nadiren de tamamen yeni bir değer (büyük sıçrama).
   */
  mutate(rate: number, strength: number): void {
    for (const w of this.weights) {
      for (let k = 0; k < w.length; k++) {
        if (Math.random() >= rate) continue;
        w[k] = Math.random() < 0.05 ? gaussian() : clamp(w[k] + gaussian() * strength, -4, 4);
      }
    }
  }
}
