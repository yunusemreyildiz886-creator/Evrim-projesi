# 🧬 Evrim — 7 Milyon Yıl ve Ötesi

İnsan evriminin **7 milyon yıllık interaktif hikâyesi**, geleceğe dair **bilimsel senaryolar** ve sinir ağı beyinli
yaratıklarla çalışan **canlı bir evrim laboratuvarı**: hepsi tek bir tarayıcı uygulamasında, kurulumsuz ve telefonda da çalışır.

Uygulama üç bölümden oluşuyor:

| 🦴 Hikâye | 🔮 Gelecek | 🧪 Laboratuvar |
| --- | --- | --- |
| Geçmiş: insan nasıl insan oldu? | Gelecek: bundan sonra ne olabilir? | Mekanizma: evrim gerçekten nasıl çalışır? |

---

## 🦴 İnsanın Hikâyesi

![İnsanın hikâyesi](docs/hikaye.png)

Zaman çizelgesini sürükle ya da **▶ Oynat**'a bas, 7 milyon yıl önceden bugüne ilerle:

- **Türden türe dönüşen kafatası:** Sahelanthropus'tan Homo sapiens'e kadar kafatası şekli canlı olarak değişir.
  Kesikli çizgi, karşılaştırma için bugünkü insanın kafatasını gösterir.
- **Göç haritası:** Homo erectus'un Afrika'dan ilk çıkışı ve Homo sapiens'in tüm kıtalara yayılışı zamanla çizilir.
  Toumaï'den Göbeklitepe ve Çatalhöyük'e kadar önemli buluntu yerleri haritada belirir.
- **10 tür, 16 kilometre taşı:** her tür için beyin hacmi, boy, yaşadığı bölge ve ilginç bilgiler. Ayrıca aynı dönemde
  yaşayan türler de gösterilir, çünkü çoğu zaman yeryüzünde birden fazla insan türü vardı.
- **Beyin hacmi grafiği:** ~350 cm³'ten ~1.350 cm³'e uzanan yolculuk.
- **"İnsan maymundan mı geldi?"** sorusuna kısa ve doğru bir cevap.

Zaman çizelgesi **logaritmik**: aksi hâlde son 10 bin yıl (tarım, yazı, şehirler) tek bir piksele sığardı.

## 🔮 Gelecek

![Gelecek senaryoları](docs/gelecek.png)

Evrimi kimse kesin olarak tahmin edemez. Bu bölüm, bugün bildiklerimize dayanan **açıkça spekülatif** dört senaryo sunar:
Dünya'da 100 bin yıl, Mars kolonisi, teknolojiyle birleşme ve hiçbir şeyin değişmemesi. Her senaryoda **bilimsel dayanak**
ile **spekülasyon** ayrı ayrı yazılır.

Altında, evrimin bugün de sürdüğünü gösteren **ölçülmüş gerçek örnekler** yer alır: laktaz kalıcılığı, Tibetlilerin
Denisova insanlarından gelen yüksek irtifa geni, Bajau halkının büyük dalakları, sıtmaya karşı direnç.

## 🧪 Evrim Laboratuvarı

![Evrim laboratuvarı](docs/laboratuvar.png)

Rastgele beyinlerle doğan yaratıklar, **hiçbir şey öğretilmeden** yemek bulmayı, avcılardan kaçmayı ve avlanmayı keşfeder.

- **Sıfırdan yazılmış sinir ağı:** kütüphane yok, geri yayılım yok. Ağlar hiç eğitilmez, sadece evrimleşir.
- **Avcı ve av:** avcılar daha hızlı ama daha hantal döner, avlar çeviktir. İkisi arasında evrimsel bir silahlanma yarışı başlar.
- **Canlı beyin görüntüleyici:** bir yaratığa dokun, nöronlarının yanıp söndüğünü ve kararlarını anlık izle.
- **Takip kamerası:** yakınlaştır (tekerlek ya da iki parmak), sürükleyerek gez, seçtiğin yaratığı takip et. İzlediğin yaratık
  ölünce kamera yavrusuna geçer.
- **Öğrenme eğrileri:** yemeğe isabet, avcıdan kaçış ve ava kilitlenme zamanla nasıl gelişiyor?

### Nasıl çalışıyor?

```
   Duyular (7 girdi)                    Beyin              Davranış (2 çıktı)
 ─────────────────────────           ───────────          ────────────────────
  Hedefin yönü / yakınlığı    ─┐       (yemek ya da av)
  Tehdidin yönü / yakınlığı   ─┼──►   7 → 6 → 2   ──►    Dönüş açısı
  Önündeki duvar              ─┤       (tanh)            Gaz (hız)
  Kendi enerjisi ve hızı      ─┘
```

1. **Algıla → Düşün → Hareket et:** her yaratık her adımda çevresini 7 sayıyla algılar, küçük sinir ağı da
   ne kadar döneceğine ve hızlanacağına karar verir.
2. **Enerji:** yaşamak ve hareket etmek enerji harcatır. Avlar yemek yiyerek, avcılar avlanarak enerji kazanır.
3. **Ölüm ve üreme:** enerjisi biten ölür. Yeterince enerji toplayan çoğalır ve yavrusu beynini **küçük rastgele
   değişikliklerle (mutasyon)** miras alır.

Hiçbir yerde "yemeğe git" ya da "avcıdan kaç" diye bir kural yok. İyi davranan beyinler daha çok çoğalır, gerisini zaman halleder.

**Evrim garanti değildir:** her çalıştırma farklı bir yol izler. Testlerde avcılar çoğu dünyada avlanmayı belirgin şekilde
öğreniyor, bazılarında ise "rastgele dolaş, çarptığını ye" stratejisinde takılı kalıyor. Bu da doğadaki yerel optimumlara güzel bir örnek.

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
├── main.ts            → Sekmeler arası yönlendirme
├── style.css          → Tüm tasarım
├── history/           → 🦴 Hikâye
│   ├── data.ts        → Türler, kilometre taşları, buluntu yerleri, göç yolları
│   ├── skull.ts       → Parametrik kafatası çizimi ve türler arası dönüşüm
│   ├── map.ts         → Dünya haritası ve göç okları
│   ├── timeline.ts    → Logaritmik, sürüklenebilir zaman çizelgesi
│   ├── brainChart.ts  → Beyin hacmi grafiği
│   └── page.ts
├── future/page.ts     → 🔮 Gelecek senaryoları
├── sim/               → 🧪 Laboratuvar
│   ├── neural.ts      → Sıfırdan sinir ağı (ileri besleme + mutasyon)
│   ├── creature.ts    → Av ve avcı: duyular, beden, çoğalma
│   ├── world.ts       → Algılama, hareket, beslenme, avlanma, ölüm, üreme, istatistik
│   ├── grid.ts        → Uzamsal ızgara (hızlı "yakınımda ne var?" sorgusu)
│   ├── renderer.ts    → Kamera, gövde çizimleri, izler, parçacık efektleri
│   ├── brainView.ts   → Canlı beyin görselleştirmesi
│   ├── chart.ts       → Evrim grafiği
│   ├── config.ts      → Tüm simülasyon ayarları
│   └── page.ts
└── shared/            → Ortak yardımcılar
```

## 🛠️ Teknolojiler

TypeScript · Vite · HTML5 Canvas. Harita verisi: [world-atlas](https://github.com/topojson/world-atlas) (Natural Earth).
Grafik ya da oyun motoru kütüphanesi yok; tüm çizimler Canvas ile elle yapıldı.

## 📚 Bilimsel not

Tarihler ve ölçüler yaklaşıktır ve yeni buluntularla güncellenebilir. Veriler Smithsonian Human Origins Program,
Natural History Museum (Londra) ve ilgili hakemli yayınların özetlerine dayanır. Kafatası çizimleri gerçek fosillerin birebir
kopyası değil; türler arasındaki temel farkları (beyin hacmi, alın, kaş çıkıntısı, yüz ve çene) gösteren **stilize** çizimlerdir.

## 📄 Lisans

[MIT](LICENSE)
