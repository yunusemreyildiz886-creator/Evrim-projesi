/**
 * İnsan evrimi verileri.
 *
 * Tarihler "yıl önce" cinsindendir ve yaklaşıktır; yeni fosiller buldukça bilim insanları
 * bu aralıkları güncelliyor. Kaynaklar: Smithsonian Human Origins Program, Natural History
 * Museum (Londra) ve ilgili hakemli yayınların özetleri.
 */

/** Kafatası profilini belirleyen parametreler (hepsi 0–1). */
export interface SkullParams {
  /** Kafatası kubbesinin yüksekliği (beyin hacmiyle ilişkili) */
  vault: number;
  /** Kafatasının ön-arka uzunluğu */
  length: number;
  /** Alnın dikliği: 0 = geriye yatık, 1 = dik */
  forehead: number;
  /** Kaş çıkıntısı */
  brow: number;
  /** Yüzün öne çıkıklığı (prognatizm) */
  prog: number;
  /** Çene kemiğinin iriliği */
  jaw: number;
  /** Belirgin çene ucu (sadece Homo sapiens'te) */
  chin: number;
  /** Kafatası tepesindeki kemik sırtı (güçlü çiğneme kasları için) */
  crest: number;
}

export interface Species {
  id: string;
  name: string;
  latin: string;
  nickname?: string;
  /** Ortaya çıkış (yıl önce) */
  start: number;
  /** Yok oluş (yıl önce); 0 = hâlâ yaşıyor */
  end: number;
  /** Ortalama beyin hacmi (cm³) */
  brain: number;
  height: string;
  region: string;
  /** Bizim soyumuza giden ana hat üzerinde mi (yoksa yan dal mı)? */
  mainline: boolean;
  color: string;
  skull: SkullParams;
  facts: string[];
}

export const SPECIES: Species[] = [
  {
    id: 'sahelanthropus',
    name: 'Sahelanthropus',
    latin: 'Sahelanthropus tchadensis',
    nickname: 'Toumaï',
    start: 7_000_000,
    end: 6_000_000,
    brain: 360,
    height: 'bilinmiyor',
    region: 'Çad (Orta Afrika)',
    mainline: true,
    color: '#a78bfa',
    skull: { vault: 0.12, length: 0.55, forehead: 0, brow: 1, prog: 0.75, jaw: 0.7, chin: 0, crest: 0.2 },
    facts: [
      'Bilinen en eski insan akrabası adaylarından biri; adı yerel dilde "yaşam umudu" demek.',
      'Kafatasının omurgaya bağlandığı delik, iki ayak üzerinde yürümüş olabileceğini düşündürüyor.',
      'Beyni bir şempanzeninki kadardı.',
    ],
  },
  {
    id: 'ardipithecus',
    name: 'Ardipithecus',
    latin: 'Ardipithecus ramidus',
    nickname: 'Ardi',
    start: 4_500_000,
    end: 4_300_000,
    brain: 325,
    height: '~1,2 m',
    region: 'Etiyopya',
    mainline: true,
    color: '#818cf8',
    skull: { vault: 0.12, length: 0.5, forehead: 0.05, brow: 0.7, prog: 0.7, jaw: 0.55, chin: 0, crest: 0 },
    facts: [
      'Hem ağaçta tırmanabiliyor hem de yerde iki ayak üzerinde yürüyebiliyordu.',
      'Ayağında, dal kavramaya yarayan karşıt bir başparmak vardı.',
      '"Ardi" iskeleti 1994\'te bulundu, tam olarak incelenmesi 15 yıl sürdü.',
    ],
  },
  {
    id: 'afarensis',
    name: 'Australopithecus afarensis',
    latin: 'Australopithecus afarensis',
    nickname: 'Lucy',
    start: 3_900_000,
    end: 2_900_000,
    brain: 450,
    height: '1,0 – 1,5 m',
    region: 'Doğu Afrika',
    mainline: true,
    color: '#60a5fa',
    skull: { vault: 0.2, length: 0.55, forehead: 0.05, brow: 0.6, prog: 1, jaw: 0.75, chin: 0, crest: 0.15 },
    facts: [
      'En ünlü fosil "Lucy" 1974\'te Etiyopya\'da bulundu ve 3,2 milyon yaşında.',
      'Tanzanya\'daki Laetoli ayak izleri (3,66 milyon yıl) dik yürüdüklerini kanıtlıyor.',
      'Bu tür yaklaşık 900.000 yıl yaşadı. Homo sapiens henüz 300.000 yaşında.',
    ],
  },
  {
    id: 'paranthropus',
    name: 'Paranthropus boisei',
    latin: 'Paranthropus boisei',
    nickname: 'Fındıkkıran Adam',
    start: 2_300_000,
    end: 1_200_000,
    brain: 510,
    height: '1,2 – 1,4 m',
    region: 'Doğu Afrika',
    mainline: false,
    color: '#94a3b8',
    skull: { vault: 0.22, length: 0.6, forehead: 0.05, brow: 0.85, prog: 0.55, jaw: 1, chin: 0, crest: 1 },
    facts: [
      'Bizim atamız değil, soyu tükenmiş bir yan dal: evrim düz bir çizgi değil, dallı bir ağaç.',
      'Dev azı dişleri ve kafatası tepesindeki kemik sırtı, çok güçlü çiğneme kaslarını taşıyordu.',
      'Yaklaşık 1 milyon yıl boyunca Homo türleriyle aynı dönemde yaşadı.',
    ],
  },
  {
    id: 'habilis',
    name: 'Homo habilis',
    latin: 'Homo habilis',
    nickname: 'Becerikli İnsan',
    start: 2_400_000,
    end: 1_400_000,
    brain: 610,
    height: '1,0 – 1,35 m',
    region: 'Doğu ve Güney Afrika',
    mainline: true,
    color: '#38bdf8',
    skull: { vault: 0.38, length: 0.55, forehead: 0.2, brow: 0.5, prog: 0.55, jaw: 0.55, chin: 0, crest: 0 },
    facts: [
      'Homo cinsinin bilinen ilk üyelerinden; beyni Australopithecus\'lardan belirgin şekilde büyük.',
      'Olduvai tipi basit taş aletlerle eti kemikten ayırıyor, kemikleri kırıp iliğini yiyordu.',
      'Adı, taş alet yapımıyla ilişkilendirildiği için "becerikli insan" anlamına geliyor.',
    ],
  },
  {
    id: 'erectus',
    name: 'Homo erectus',
    latin: 'Homo erectus',
    nickname: 'Dik Duran İnsan',
    start: 1_900_000,
    end: 110_000,
    brain: 900,
    height: '1,45 – 1,85 m',
    region: 'Afrika ve Asya',
    mainline: true,
    color: '#f59e0b',
    skull: { vault: 0.52, length: 0.85, forehead: 0.15, brow: 0.85, prog: 0.35, jaw: 0.6, chin: 0, crest: 0.1 },
    facts: [
      'Afrika\'dan çıktığı kesin olarak bilinen ilk insan türü: 1,8 milyon yıl önce Gürcistan\'a (Dmanisi), sonra Java ve Çin\'e ulaştı.',
      'Vücut oranları bizimkine çok benziyordu: uzun bacaklar, uzun mesafe yürüyüşe uygun beden.',
      'Simetrik el baltaları yaptı; ateşi kontrollü kullandığına dair en eski kanıtlar bu türle ilişkili.',
      'Neredeyse 2 milyon yıl yaşadı: bugüne kadarki en uzun ömürlü insan türlerinden.',
    ],
  },
  {
    id: 'heidelbergensis',
    name: 'Homo heidelbergensis',
    latin: 'Homo heidelbergensis',
    start: 700_000,
    end: 200_000,
    brain: 1250,
    height: '1,55 – 1,75 m',
    region: 'Afrika ve Avrupa',
    mainline: true,
    color: '#fb923c',
    skull: { vault: 0.72, length: 0.85, forehead: 0.35, brow: 0.8, prog: 0.25, jaw: 0.6, chin: 0, crest: 0 },
    facts: [
      'Neandertallerin ve muhtemelen bizim türümüzün ortak atası olabilecek tür.',
      'Almanya\'daki Schöningen ahşap mızrakları (~200–300 bin yıl), bu dönemde büyük hayvanların organize şekilde avlandığını gösteriyor.',
      'Soğuk iklimlere uyum sağlayan ilk türlerden; basit barınaklar inşa etmiş olabilir.',
    ],
  },
  {
    id: 'neanderthal',
    name: 'Neandertal İnsanı',
    latin: 'Homo neanderthalensis',
    start: 400_000,
    end: 40_000,
    brain: 1410,
    height: '1,5 – 1,75 m',
    region: 'Avrupa, Batı ve Orta Asya',
    mainline: false,
    color: '#f472b6',
    skull: { vault: 0.8, length: 1, forehead: 0.3, brow: 0.7, prog: 0.3, jaw: 0.55, chin: 0.1, crest: 0 },
    facts: [
      'Ortalama beyin hacmi bizimkinden biraz büyüktü, ama kafatası uzun ve basıktı.',
      'Ölülerini gömdüler, takı yaptılar, ateş ve gelişmiş taş aletler kullandılar.',
      'Bizim türümüzle çiftleştiler: Afrika dışı kökenli insanların DNA\'sının yaklaşık %1–2\'si Neandertal mirası.',
      'Yaklaşık 40.000 yıl önce ortadan kayboldular; nedeni hâlâ tartışılıyor.',
    ],
  },
  {
    id: 'floresiensis',
    name: 'Homo floresiensis',
    latin: 'Homo floresiensis',
    nickname: 'Hobbit',
    start: 100_000,
    end: 50_000,
    brain: 400,
    height: '~1,06 m',
    region: 'Flores Adası (Endonezya)',
    mainline: false,
    color: '#4ade80',
    skull: { vault: 0.25, length: 0.45, forehead: 0.25, brow: 0.55, prog: 0.3, jaw: 0.45, chin: 0, crest: 0 },
    facts: [
      '2003\'te bulundu; yaklaşık 1 metre boyuyla "Hobbit" lakabını aldı.',
      'Beyni şempanze kadar küçük olmasına rağmen taş aletler kullandı.',
      'Ada yaşamının bedenleri zamanla küçültmesine (ada cüceliği) güzel bir örnek olabilir.',
    ],
  },
  {
    id: 'sapiens',
    name: 'Homo sapiens',
    latin: 'Homo sapiens',
    nickname: 'Biz',
    start: 300_000,
    end: 0,
    brain: 1350,
    height: '1,5 – 1,9 m',
    region: 'Tüm dünya',
    mainline: true,
    color: '#22d3ee',
    skull: { vault: 1, length: 0.55, forehead: 1, brow: 0.08, prog: 0.02, jaw: 0.3, chin: 1, crest: 0 },
    facts: [
      'Bilinen en eski fosiller Fas\'taki Jebel Irhoud\'da bulundu: yaklaşık 300.000 yıllık.',
      'Yuvarlak (küresel) kafatası, dik alın ve belirgin çene ucu sadece bize özgü.',
      'Yaklaşık 60–70 bin yıl önce Afrika\'dan çıkıp tüm kıtalara yayıldık.',
      'Bugün hayatta kalan tek insan türüyüz. Yakın zamana kadar böyle değildi.',
    ],
  },
];

export const speciesById = (id: string): Species => {
  const s = SPECIES.find((x) => x.id === id);
  if (!s) throw new Error(`Bilinmeyen tür: ${id}`);
  return s;
};

/**
 * Kaydırıcı sürüklenirken kafatasının dönüştüğü ana hat (anahtar kareler).
 * Erken Homo sapiens'in kafatası henüz bugünkü kadar yuvarlak değildi.
 */
export const MAINLINE_KEYFRAMES: { t: number; skull: SkullParams }[] = [
  { t: 6_500_000, skull: speciesById('sahelanthropus').skull },
  { t: 4_400_000, skull: speciesById('ardipithecus').skull },
  { t: 3_200_000, skull: speciesById('afarensis').skull },
  { t: 1_900_000, skull: speciesById('habilis').skull },
  { t: 1_000_000, skull: speciesById('erectus').skull },
  { t: 450_000, skull: speciesById('heidelbergensis').skull },
  { t: 280_000, skull: { vault: 0.85, length: 0.8, forehead: 0.65, brow: 0.4, prog: 0.12, jaw: 0.45, chin: 0.6, crest: 0 } },
  { t: 40_000, skull: speciesById('sapiens').skull },
];

export interface Milestone {
  t: number;
  icon: string;
  title: string;
  text: string;
}

export const MILESTONES: Milestone[] = [
  {
    t: 7_000_000,
    icon: '🌿',
    title: 'Yollar ayrılıyor',
    text: 'İnsanların ve şempanzelerin ortak atası iki soya ayrıldı. İnsan maymundan gelmedi; ortak bir atayı paylaşıyoruz.',
  },
  { t: 3_660_000, icon: '👣', title: 'Laetoli ayak izleri', text: 'Volkan külüne basılmış ayak izleri, atalarımızın iki ayak üzerinde yürüdüğünü kanıtlıyor.' },
  { t: 3_300_000, icon: '🪨', title: 'İlk taş aletler', text: 'Kenya\'daki Lomekwi\'de bulunan en eski taş aletler, Homo cinsinden bile eski.' },
  { t: 1_800_000, icon: '🌍', title: 'Afrika\'dan ilk çıkış', text: 'Homo erectus Asya\'ya yayıldı. Gürcistan\'daki Dmanisi fosilleri ~1,8 milyon yaşında.' },
  { t: 1_000_000, icon: '🔥', title: 'Ateş', text: 'Güney Afrika\'daki Wonderwerk Mağarası\'nda kontrollü ateş kullanımına dair en eski kanıtlardan biri.' },
  { t: 300_000, icon: '🧠', title: 'Homo sapiens', text: 'Türümüzün bilinen en eski fosilleri: Jebel Irhoud, Fas.' },
  { t: 65_000, icon: '🚶', title: 'Büyük göç', text: 'Homo sapiens Afrika\'dan çıkıp kısa sürede Asya, Avustralya ve Avrupa\'ya yayıldı.' },
  { t: 45_000, icon: '🎨', title: 'Mağara sanatı', text: 'Endonezya\'nın Sulawesi adasında bilinen en eski figüratif mağara resimlerinden biri.' },
  { t: 40_000, icon: '🕯️', title: 'Neandertallerin sonu', text: 'Son Neandertaller ortadan kayboldu. Genleri bugün bizde yaşıyor.' },
  { t: 20_000, icon: '🧊', title: 'Amerika kıtası', text: 'Buzul çağında Beringia üzerinden Amerika\'ya geçiş başladı.' },
  { t: 11_600, icon: '🏛️', title: 'Göbeklitepe', text: 'Şanlıurfa\'daki anıtsal tapınak yapıları, tarımdan bile önce inşa edildi.' },
  { t: 10_500, icon: '🌾', title: 'Tarım', text: 'Bereketli Hilal\'de buğday ve arpa evcilleştirildi; yerleşik hayat başladı.' },
  { t: 9_000, icon: '🏘️', title: 'Çatalhöyük', text: 'Konya\'daki Çatalhöyük, dünyanın bilinen en eski büyük yerleşimlerinden biri.' },
  { t: 5_200, icon: '✍️', title: 'Yazı', text: 'Mezopotamya\'da Sümerler çivi yazısını geliştirdi; tarih yazılmaya başladı.' },
  { t: 260, icon: '⚙️', title: 'Sanayi Devrimi', text: 'Buhar makinesiyle başlayan dönüşüm, dünya nüfusunu kısa sürede katlayarak büyüttü.' },
  { t: 100, icon: '🌐', title: 'Bugün', text: '8 milyardan fazla insan. Hepimiz aynı türün, Homo sapiens\'in üyeleriyiz.' },
];

/** Haritadaki önemli buluntu yerleri. */
export interface Site {
  name: string;
  lon: number;
  lat: number;
  t: number;
  species: string;
}

export const SITES: Site[] = [
  { name: 'Toumaï (Çad)', lon: 17.8, lat: 16.2, t: 7_000_000, species: 'sahelanthropus' },
  { name: 'Aramis (Ardi)', lon: 40.5, lat: 10.5, t: 4_400_000, species: 'ardipithecus' },
  { name: 'Laetoli', lon: 35.2, lat: -3.2, t: 3_660_000, species: 'afarensis' },
  { name: 'Hadar (Lucy)', lon: 40.6, lat: 11.1, t: 3_200_000, species: 'afarensis' },
  { name: 'Olduvai', lon: 35.35, lat: -2.99, t: 1_900_000, species: 'habilis' },
  { name: 'Turkana', lon: 36.0, lat: 3.6, t: 1_800_000, species: 'paranthropus' },
  { name: 'Dmanisi', lon: 44.3, lat: 41.3, t: 1_800_000, species: 'erectus' },
  { name: 'Sangiran (Java)', lon: 110.8, lat: -7.4, t: 1_500_000, species: 'erectus' },
  { name: 'Zhoukoudian', lon: 115.9, lat: 39.7, t: 780_000, species: 'erectus' },
  { name: 'Schöningen', lon: 10.95, lat: 52.1, t: 250_000, species: 'heidelbergensis' },
  { name: 'Atapuerca', lon: -3.5, lat: 42.35, t: 430_000, species: 'neanderthal' },
  { name: 'Neander Vadisi', lon: 6.95, lat: 51.23, t: 40_000, species: 'neanderthal' },
  { name: 'Şanidar (Irak)', lon: 44.2, lat: 36.8, t: 60_000, species: 'neanderthal' },
  { name: 'Jebel Irhoud', lon: -8.87, lat: 31.86, t: 300_000, species: 'sapiens' },
  { name: 'Omo Kibish', lon: 35.95, lat: 5.4, t: 233_000, species: 'sapiens' },
  { name: 'Liang Bua (Flores)', lon: 120.44, lat: -8.53, t: 60_000, species: 'floresiensis' },
  { name: 'Bacho Kiro', lon: 25.4, lat: 42.95, t: 45_000, species: 'sapiens' },
  { name: 'Mungo Gölü', lon: 143.0, lat: -33.7, t: 42_000, species: 'sapiens' },
  { name: 'White Sands', lon: -106.3, lat: 32.8, t: 22_000, species: 'sapiens' },
  { name: 'Monte Verde', lon: -73.2, lat: -41.5, t: 14_500, species: 'sapiens' },
  { name: 'Göbeklitepe', lon: 38.92, lat: 37.22, t: 11_600, species: 'sapiens' },
  { name: 'Çatalhöyük', lon: 32.83, lat: 37.67, t: 9_000, species: 'sapiens' },
];

/** Göç yolları: zaman `from` anından `to` anına ilerledikçe ok çizilir. */
export interface Route {
  from: [number, number];
  to: [number, number];
  tStart: number;
  tEnd: number;
  species: 'erectus' | 'sapiens';
}

const EAST_AFRICA: [number, number] = [36, 2];
const LEVANT: [number, number] = [36, 32];
const INDIA: [number, number] = [78, 22];
const SE_ASIA: [number, number] = [103, 12];
const EAST_ASIA: [number, number] = [116, 38];
const BERINGIA: [number, number] = [-170, 64];

export const ROUTES: Route[] = [
  // Homo erectus
  { from: EAST_AFRICA, to: [44.3, 41.3], tStart: 1_950_000, tEnd: 1_800_000, species: 'erectus' },
  { from: [44.3, 41.3], to: [110.8, -7.4], tStart: 1_800_000, tEnd: 1_500_000, species: 'erectus' },
  { from: [110.8, -7.4], to: [115.9, 39.7], tStart: 1_500_000, tEnd: 780_000, species: 'erectus' },
  // Homo sapiens
  { from: [-8.87, 31.86], to: EAST_AFRICA, tStart: 300_000, tEnd: 200_000, species: 'sapiens' },
  { from: EAST_AFRICA, to: LEVANT, tStart: 75_000, tEnd: 65_000, species: 'sapiens' },
  { from: LEVANT, to: INDIA, tStart: 65_000, tEnd: 58_000, species: 'sapiens' },
  { from: INDIA, to: SE_ASIA, tStart: 58_000, tEnd: 54_000, species: 'sapiens' },
  { from: SE_ASIA, to: [133, -25], tStart: 54_000, tEnd: 48_000, species: 'sapiens' },
  { from: LEVANT, to: [25.4, 42.95], tStart: 55_000, tEnd: 45_000, species: 'sapiens' },
  { from: [25.4, 42.95], to: [2, 47], tStart: 45_000, tEnd: 40_000, species: 'sapiens' },
  { from: SE_ASIA, to: EAST_ASIA, tStart: 50_000, tEnd: 40_000, species: 'sapiens' },
  { from: EAST_ASIA, to: BERINGIA, tStart: 40_000, tEnd: 25_000, species: 'sapiens' },
  { from: BERINGIA, to: [-106.3, 32.8], tStart: 25_000, tEnd: 20_000, species: 'sapiens' },
  { from: [-106.3, 32.8], to: [-73.2, -41.5], tStart: 20_000, tEnd: 14_500, species: 'sapiens' },
];

/** "3,2 milyon yıl önce" / "45 bin yıl önce" / "bugün" biçiminde yazar. */
export function formatYearsAgo(t: number, short = false): string {
  if (t <= 150) return 'bugün';
  if (t >= 1_000_000) {
    const v = t / 1_000_000;
    const s = v.toLocaleString('tr-TR', { maximumFractionDigits: v >= 2 ? 1 : 2 });
    return short ? `${s} myö` : `${s} milyon yıl önce`;
  }
  if (t >= 10_000) {
    const s = Math.round(t / 1000).toLocaleString('tr-TR');
    return short ? `${s} bin yö` : `${s} bin yıl önce`;
  }
  const s = Math.round(t).toLocaleString('tr-TR');
  return short ? `${s} yö` : `${s} yıl önce`;
}

export function formatRange(s: Species): string {
  if (s.end === 0) return `${formatYearsAgo(s.start).replace(' önce', '')} önce – bugün`;
  const a = formatYearsAgo(s.start).replace(' yıl önce', '');
  const b = formatYearsAgo(s.end);
  return `${a} – ${b}`;
}
