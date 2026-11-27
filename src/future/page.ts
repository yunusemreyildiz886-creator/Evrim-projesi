import type { Page } from '../shared/page';
import { fitCanvas } from '../shared/canvas';
import { speciesById, type SkullParams } from '../history/data';
import { hexA } from '../history/map';
import { drawSkull, lerpSkull } from '../history/skull';

interface Scenario {
  id: string;
  icon: string;
  title: string;
  horizon: string;
  color: string;
  skull: SkullParams;
  implant?: boolean;
  summary: string;
  science: string[];
  speculation: string;
}

const TODAY = speciesById('sapiens').skull;

const SCENARIOS: Scenario[] = [
  {
    id: 'earth',
    icon: '🌍',
    title: 'Dünya\'da 100.000 yıl',
    horizon: '~100 bin yıl sonra',
    color: '#60a5fa',
    skull: { ...TODAY, jaw: 0.12, chin: 0.8, brow: 0.02, prog: 0 },
    summary: 'Son 10 bin yıldaki eğilimler sürerse: daha küçük çene, daha az diş, belki biraz daha küçük bir beden.',
    science: [
      'Tarımla birlikte besinler yumuşadı; insan çenesi son 10 bin yılda küçüldü ve dişlerimiz artık çenemize sığmakta zorlanıyor.',
      'Yirmilik dişleri hiç oluşmayan insanların oranı topluluktan topluluğa değişiyor ve bazı topluluklarda oldukça yüksek.',
      'Bazı araştırmalara göre ortalama beyin hacmimiz son ~10–20 bin yılda bir miktar küçüldü (bu konu hâlâ tartışmalı).',
    ],
    speculation: '100 bin yıl evrim için kısa bir süre: değişim muhtemelen bugün gözle zor fark edilecek kadar küçük olurdu.',
  },
  {
    id: 'mars',
    icon: '🔴',
    title: 'Mars kolonisi',
    horizon: 'Birkaç bin – on binlerce yıl',
    color: '#f97316',
    skull: { ...TODAY, jaw: 0.2, vault: 1, length: 0.6, brow: 0.02 },
    summary: 'Düşük yerçekimi, yüksek radyasyon ve Dünya\'dan izole küçük bir topluluk: evrim için çok farklı bir sahne.',
    science: [
      'Mars\'ta yerçekimi Dünya\'nınkinin yaklaşık %38\'i. Uzay istasyonundaki astronotlar, yük taşıyan kemiklerinde ayda yaklaşık %1–1,5 kemik yoğunluğu kaybediyor.',
      'Mars\'ın koruyucu bir manyetik alanı ve kalın atmosferi yok; yüzeydeki radyasyon Dünya\'dakinden çok daha yüksek.',
      'Küçük ve izole topluluklarda "genetik sürüklenme" hızlı işler: rastgele değişimler büyük topluluklara göre çok daha çabuk yayılır.',
    ],
    speculation:
      'Değişimin büyük kısmı kafatasında değil bedende olurdu (kemik, kas, dolaşım). Dünya ile gen alışverişi uzun süre kesilirse, çok uzak bir gelecekte ayrı bir insan soyu bile ortaya çıkabilir.',
  },
  {
    id: 'tech',
    icon: '🧬',
    title: 'Teknolojiyle birleşme',
    horizon: 'Önümüzdeki yüzyıllar',
    color: '#22d3ee',
    skull: TODAY,
    implant: true,
    summary: 'Doğal seçilimin yerini "yönlendirilmiş evrim" alabilir: genlerimizi ve beynimizi kendimiz değiştirirsek.',
    science: [
      'CRISPR gen düzenleme yöntemi 2012\'de tanımlandı ve bazı kalıtsal hastalıkların tedavisinde kullanılmaya başlandı.',
      'Beyin-bilgisayar arayüzleri insan denemelerinde: felçli hastalar düşünceyle bilgisayar imleci kontrol edebiliyor.',
      'Bu değişimler biyolojik evrimden binlerce kat hızlı, ama ciddi etik ve eşitlik soruları doğuruyor.',
    ],
    speculation:
      'Kafatası aynı kalabilir; değişen "içindeki" olur. Bu senaryoda insanı değiştiren şey milyonlarca yıllık seçilim değil, birkaç kuşaklık teknoloji olur.',
  },
  {
    id: 'stasis',
    icon: '⚖️',
    title: 'Hiçbir şey değişmez',
    horizon: 'Herhangi bir zaman',
    color: '#a3e635',
    skull: TODAY,
    summary: 'Belki de en olası senaryo: insan biyolojisi uzun süre bugünkü gibi kalır, değişen kültürümüz olur.',
    science: [
      'Modern tıp, gözlük, sezaryen gibi gelişmeler pek çok eski seçilim baskısını ortadan kaldırıyor.',
      'Küresel göç ve karışım toplulukları birbirine bağlıyor; bu gen akışı, toplulukların ayrı yönlere evrimleşmesini zorlaştırıyor.',
      'Kültürel evrim (bilgi, teknoloji, alışkanlıklar) tek bir insan ömründe bile dünyayı değiştirebiliyor; biyolojik evrim ise binlerce yıl istiyor.',
    ],
    speculation: 'Evrim durmaz, ama yavaşlayabilir. Gelecekteki insanı bizden ayıran şey büyük olasılıkla kafatası değil, bildikleri olacak.',
  },
];

const EVIDENCE = [
  {
    icon: '🥛',
    title: 'Süt içebilen yetişkinler',
    text: 'Süt hayvancılığı yapan topluluklarda, yetişkinlikte de süt sindirmeyi sağlayan "laktaz kalıcılığı" son ~10 bin yılda hızla yayıldı.',
  },
  {
    icon: '🏔️',
    title: 'Tibet\'in yüksek rakımı',
    text: 'Tibetlilerde az oksijenli havaya uyum sağlayan EPAS1 gen varyantı yaygın. Bu varyant, soyu tükenmiş Denisova insanlarından miras.',
  },
  {
    icon: '🤿',
    title: 'Deniz göçebeleri',
    text: 'Güneydoğu Asya\'daki Bajau halkında dalaklar ortalamadan büyük: nefes tutarak uzun süre dalmaya yardımcı olan bir uyum.',
  },
  {
    icon: '🦟',
    title: 'Sıtmaya karşı direnç',
    text: 'Sıtmanın yaygın olduğu bölgelerde, hastalığa karşı koruma sağlayan orak hücre özelliği gibi genetik varyantlar daha sık görülüyor.',
  },
];

export function createFuturePage(root: HTMLElement): Page {
  root.innerHTML = `
    <section class="hero card">
      <div class="hero-text">
        <p class="eyebrow">🔮 Gelecek</p>
        <h2>Bundan sonra ne olacak?</h2>
        <p class="lead">Evrimi kimse kesin olarak tahmin edemez. Aşağıdakiler, bugün bildiklerimize dayanan <b>olası senaryolar</b>.</p>
      </div>
      <div class="badge-warn">⚠️ Spekülatif senaryolar</div>
    </section>

    <div class="fx-grid">
      <div class="scenario-list" id="fx-list">
        ${SCENARIOS.map(
          (s) => `
          <button class="scenario" data-id="${s.id}" style="--c:${s.color}">
            <span class="s-icon">${s.icon}</span>
            <span><b>${s.title}</b><small>${s.horizon}</small></span>
          </button>`,
        ).join('')}
      </div>

      <section class="card fx-stage">
        <canvas id="fx-skull" aria-label="Senaryo kafatası"></canvas>
        <div class="skull-caption">
          <div class="skull-name" id="fx-name"></div>
          <div class="ghost-legend"><i></i>bugünkü insan</div>
        </div>
      </section>

      <section class="card fx-text" id="fx-text"></section>
    </div>

    <section class="evidence">
      <h3>🔬 Evrim bitmedi: bugün ölçülebilen örnekler</h3>
      <div class="evidence-grid">
        ${EVIDENCE.map((e) => `<div class="card ev"><span class="ev-icon">${e.icon}</span><b>${e.title}</b><p>${e.text}</p></div>`).join('')}
      </div>
    </section>
  `;

  const $ = <T extends HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const canvas = $<HTMLCanvasElement>('#fx-skull');
  let current = SCENARIOS[0];
  let skull: SkullParams = { ...TODAY };
  let morph = 0; // 0 = bugün, 1 = senaryo (dönüşüm animasyonu)
  let raf = 0;
  let last = 0;

  function select(id: string): void {
    current = SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
    morph = 0;
    root.querySelectorAll<HTMLButtonElement>('.scenario').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
    $('#fx-name').textContent = `${current.icon} ${current.title}`;
    $('#fx-name').style.color = current.color;
    $('#fx-text').innerHTML = `
      <h3>${current.title}</h3>
      <p class="lead small-lead">${current.summary}</p>
      <h4>📚 Bilimsel dayanak</h4>
      <ul class="facts">${current.science.map((x) => `<li>${x}</li>`).join('')}</ul>
      <h4>💭 Spekülasyon</h4>
      <p class="speculation">${current.speculation}</p>
    `;
  }

  root.querySelectorAll<HTMLButtonElement>('.scenario').forEach((b) => b.addEventListener('click', () => select(b.dataset.id as string)));

  function frame(now: number): void {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    morph = Math.min(1, morph + dt / 1.6);
    const k = morph * morph * (3 - 2 * morph);
    skull = lerpSkull(TODAY, current.skull, k);

    const { ctx, width, height } = fitCanvas(canvas);
    ctx.clearRect(0, 0, width, height);
    const size = Math.min(width * 0.7, height * 1.0);
    const cx = width / 2;
    const cy = height / 2 + 6;

    // Arka plan: senaryonun "gezegeni"
    const pr = size * 0.62;
    const g = ctx.createRadialGradient(cx - pr * 0.3, cy - pr * 0.35, pr * 0.1, cx, cy, pr);
    g.addColorStop(0, hexA(current.color, 0.28));
    g.addColorStop(0.75, hexA(current.color, 0.1));
    g.addColorStop(1, hexA(current.color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, pr * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Yıldızlar
    ctx.fillStyle = 'rgba(226, 232, 240, 0.5)';
    for (let i = 0; i < 40; i++) {
      const sx = (Math.sin(i * 91.7) * 0.5 + 0.5) * width;
      const sy = (Math.sin(i * 37.3 + 1) * 0.5 + 0.5) * height;
      const tw = 0.5 + 0.5 * Math.sin(now / 700 + i);
      ctx.globalAlpha = 0.2 + 0.5 * tw;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
    ctx.globalAlpha = 1;

    drawSkull(ctx, TODAY, cx, cy, size, { ghost: true });
    drawSkull(ctx, skull, cx, cy, size, { showBrain: true, accent: current.color, implant: current.implant && morph > 0.5 });
    raf = requestAnimationFrame(frame);
  }

  select(SCENARIOS[0].id);

  return {
    show() {
      last = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    hide() {
      cancelAnimationFrame(raf);
    },
  };
}
