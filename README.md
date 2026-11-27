# 🧬 Evrim — Yapay Yaşam Simülasyonu

> Kimse onlara bir şey öğretmedi. Sadece en iyiler hayatta kalıyor.

Sinir ağı beyinli yaratıkların **doğal seçilimle** evrimleştiği, tamamen tarayıcıda çalışan bir yapay yaşam simülasyonu.
Başlangıçta yaratıkların beyinleri tamamen rastgele: anlamsızca dönüp duruyorlar. Birkaç dakika sonra yemeğe yönelmeyi,
verimli bölgelerde toplanmayı ve enerjilerini idareli kullanmayı **kendi kendilerine** keşfediyorlar.

**[▶ Canlı demo](https://yunusemreyildiz886-creator.github.io/Evrim-projesi/)** — indirme yok, kurulum yok, telefonda da çalışır.

![Simülasyon ekran görüntüsü](docs/screenshot.png)

---

## ✨ Özellikler

- **Sıfırdan yazılmış sinir ağı:** kütüphane yok, geri yayılım yok. Ağlar hiç eğitilmez, sadece evrimleşir.
- **Canlı beyin görüntüleyici:** bir yaratığa dokun, nöronlarının yanıp söndüğünü ve kararlarını anlık izle.
- **Soy takibi:** izlediğin yaratık ölünce kamera yavrusuna geçer, bir soyu nesiller boyunca takip edebilirsin.
- **Öğrenme eğrisi:** "yemeğe isabet" grafiği, popülasyonun zamanla nasıl akıllandığını ölçer.
- **Canlı ayarlar:** yemek bolluğunu ve mutasyon oranını değiştir, evrimin nasıl tepki verdiğini gör.
- **Hızlı:** uzamsal ızgara sayesinde yüzlerce yaratık 40× hızda akıcı çalışır.

## 🧠 Nasıl çalışıyor?

```
   Duyular (7 girdi)                 Beyin              Davranış (2 çıktı)
 ──────────────────────           ───────────          ────────────────────
  En yakın yemeğin yönü    ─┐
  En yakın yemeğin uzaklığı ─┤
  En yakın komşunun yönü   ─┤
  En yakın komşunun uzaklığı┼──►  7 → 6 → 2   ──►   Dönüş açısı
  Önündeki duvar           ─┤     (tanh)            Gaz (hız)
  Kendi enerjisi           ─┤
  Kendi hızı               ─┘
```

1. **Algıla:** Her yaratık her adımda çevresini 7 sayıyla algılar.
2. **Düşün:** Bu sayılar küçük bir sinir ağından geçer; ağ ne kadar döneceğine ve ne kadar hızlanacağına karar verir.
3. **Enerji:** Yaşamak ve hareket etmek enerji harcatır (hızlı koşmak hızın karesiyle pahalanır). Yemek enerji verir.
4. **Ölüm:** Enerjisi biten ya da çok yaşlanan yaratık ölür.
5. **Üreme:** Yeterince enerji toplayan yaratık çoğalır. Yavru, beynini **küçük rastgele değişikliklerle (mutasyon)**
   miras alır. Rengi de hafifçe kayar, böylece soylar renklerinden ayırt edilir.

Hiçbir yerde "yemeğe git" diye bir kural yok. Rastgele beyinlerden yemeğe doğru dönenler daha çok yer, daha çok çoğalır;
onların yavruları da bu beyni miras alır. Gerisini zaman halleder.

### Yemeğe isabet nedir?

Yemek gören her yaratık için `cos(yemeğe olan açı) × (hız / maksimum hız)` ölçülür ve ortalaması alınır.
Rastgele hareket eden bir popülasyonda bu değer **~0**, yemeğe tam hızla dosdoğru koşan bir popülasyonda **1** olur.
Tipik bir çalıştırmada birkaç bin adım içinde %0'dan %40–55'e yükselir.

## 🚀 Kendi bilgisayarında çalıştır

[Node.js](https://nodejs.org) 18 veya üstü gerekir.

```bash
git clone https://github.com/yunusemreyildiz886-creator/Evrim-projesi.git
cd Evrim-projesi
npm install
npm run dev
```

Ardından terminalde çıkan adresi (genelde `http://localhost:5173`) tarayıcıda aç.

| Komut             | Ne yapar                                   |
| ----------------- | ------------------------------------------ |
| `npm run dev`     | Geliştirme sunucusu (değişiklikler anında) |
| `npm run build`   | Tip kontrolü + `dist/` klasörüne derleme   |
| `npm run preview` | Derlenmiş sürümü önizleme                  |

## 🗂️ Proje yapısı

```
src/
├── main.ts        → Ana döngü, arayüz ve kontroller
├── world.ts       → Dünya: algılama, hareket, beslenme, ölüm, üreme, istatistik
├── creature.ts    → Yaratık: duyular, beyin, çoğalma
├── neural.ts      → Sıfırdan sinir ağı (ileri besleme + mutasyon)
├── grid.ts        → Uzamsal ızgara (hızlı "yakınımda ne var?" sorgusu)
├── renderer.ts    → Dünyanın canvas'a çizimi
├── brainView.ts   → Canlı beyin görselleştirmesi
├── chart.ts       → Evrim grafiği
└── config.ts      → Tüm simülasyon ayarları tek yerde
```

## 🛠️ Teknolojiler

TypeScript · Vite · HTML5 Canvas · GitHub Actions + GitHub Pages. Çalışma zamanında **sıfır bağımlılık**.

## 🗺️ Yol haritası

- [x] Dünya, yaratıklar, yemek
- [x] Sinir ağı, mutasyon, doğal seçilim
- [x] Canlı beyin görüntüleyici, evrim grafiği, soy takibi
- [ ] Avcılar: av ile avcı arasında evrimsel silahlanma yarışı
- [ ] Evrimleşen beden: boyut, hız ve görüş mesafesi de genlerde
- [ ] En iyi beyni kaydet / yükle / paylaş

## 📄 Lisans

[MIT](LICENSE)
