/**
 * Simülasyonun tüm ayarları tek yerde.
 * Bazıları (yemek miktarı, mutasyon oranı) arayüzden canlı olarak değiştirilebilir.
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

  // Beden
  creatureRadius: 7,
  foodRadius: 3,
  visionRange: 170,
  maxSpeed: 2.8,
  maxTurn: 0.14, // radyan / adım
  acceleration: 0.2,

  // Enerji ekonomisi
  startEnergy: 100,
  maxEnergy: 220,
  reproduceAt: 170, // bu enerjiye ulaşan yaratık çoğalır
  childEnergy: 70,
  reproduceCost: 85,
  baseMetabolism: 0.12, // yaşamanın sabit maliyeti
  moveCost: 0.03, // hız² ile çarpılır: hızlı koşmak pahalı
  maxAge: 5000,

  // Beyin ve evrim
  hiddenSize: 6,
  mutationRate: 0.1, // her ağırlığın mutasyona uğrama olasılığı (arayüzden ayarlanır)
  mutationStrength: 0.25,
  hallOfFameSize: 12,

  // İstatistik
  historyInterval: 120,
  historyLength: 400,
};
