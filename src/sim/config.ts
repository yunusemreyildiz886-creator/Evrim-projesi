/**
 * Simülasyonun tüm ayarları tek yerde.
 * Bazıları (yemek miktarı, mutasyon oranı, avcılar) arayüzden canlı olarak değiştirilebilir.
 */
export const CONFIG = {
  // Dünya
  worldWidth: 2000,
  worldHeight: 1250,

  // Popülasyon
  initialCreatures: 80,
  minCreatures: 25, // bunun altına düşerse yeni yaratıklar eklenir (soy tükenmesin)
  maxCreatures: 450,

  // Yemek
  maxFood: 450,
  foodPerTick: 1.0, // her adımda doğan yemek miktarı (arayüzden ayarlanır)
  foodEnergy: 40,
  foodPatchCount: 4, // yemeğin yoğun olduğu, yavaşça kayan bölgeler
  foodPatchRatio: 0.55, // yemeklerin ne kadarı bu bölgelerde doğar
  foodPatchSpread: 130,

  // Beden (av)
  creatureRadius: 7,
  foodRadius: 3,
  visionRange: 170,
  maxSpeed: 2.8,
  maxTurn: 0.14, // radyan / adım
  acceleration: 0.2,

  // Enerji ekonomisi (av)
  startEnergy: 100,
  maxEnergy: 220,
  reproduceAt: 170, // bu enerjiye ulaşan yaratık çoğalır
  childEnergy: 70,
  reproduceCost: 85,
  baseMetabolism: 0.12, // yaşamanın sabit maliyeti
  moveCost: 0.03, // hız² ile çarpılır: hızlı koşmak pahalı
  maxAge: 5000,

  // Avcılar: daha hızlı ama daha hantal dönüyorlar → av çeviklikle kaçabilir
  predatorsEnabled: true,
  initialPredators: 8,
  minPredators: 4,
  maxPredators: 50,
  predatorRadius: 11,
  predatorVision: 260,
  predatorMaxSpeed: 3.0,
  predatorMaxTurn: 0.11,
  predatorStartEnergy: 160,
  predatorMaxEnergy: 320,
  predatorReproduceAt: 280,
  predatorChildEnergy: 120,
  predatorReproduceCost: 150,
  predatorMetabolism: 0.2,
  predatorMoveCost: 0.045,
  predatorMaxAge: 7000,
  /** Avladığı yaratığın enerjisinin ne kadarını alır (+ sabit kısım) */
  predatorFeedBase: 60,
  predatorFeedRatio: 0.5,
  /** Avcının bir avdan sonra sindirim süresi (adım) — art arda yiyip patlamasın */
  predatorDigestTicks: 90,

  // Beyin ve evrim
  hiddenSize: 6,
  mutationRate: 0.1, // her ağırlığın mutasyona uğrama olasılığı (arayüzden ayarlanır)
  mutationStrength: 0.25,
  hallOfFameSize: 12,

  // İstatistik
  historyInterval: 120,
  historyLength: 400,

  // Görsel
  trailLength: 10,
};
