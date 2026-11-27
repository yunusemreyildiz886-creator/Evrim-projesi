import type { Page } from '../shared/page';
import { fitCanvas } from '../shared/canvas';
import { drawBrainChart } from './brainChart';
import {
  MAINLINE_KEYFRAMES,
  MILESTONES,
  SPECIES,
  formatRange,
  formatYearsAgo,
  speciesById,
  type SkullParams,
  type Species,
} from './data';
import { hexA, WorldMap } from './map';
import { drawSkull, lerpSkull } from './skull';
import { T_MAX, T_MIN, Timeline, timeToUnit, unitToTime } from './timeline';

/** Her anahtar karenin hangi türe ait olduğu (kart ve vurgu için). */
const KEYFRAME_SPECIES = ['sahelanthropus', 'ardipithecus', 'afarensis', 'habilis', 'erectus', 'heidelbergensis', 'sapiens', 'sapiens'];
const PLAY_SECONDS = 45;

const smoothstep = (k: number) => k * k * (3 - 2 * k);

/** Ana hat üzerinde t anındaki kafatası (anahtar kareler arasında log-zamanda yumuşak geçiş). */
function mainlineAt(t: number): { skull: SkullParams; speciesId: string } {
  const kf = MAINLINE_KEYFRAMES;
  if (t >= kf[0].t) return { skull: kf[0].skull, speciesId: KEYFRAME_SPECIES[0] };
  for (let i = 0; i < kf.length - 1; i++) {
    const a = kf[i];
    const b = kf[i + 1];
    if (t <= a.t && t >= b.t) {
      const k = Math.log(a.t / t) / Math.log(a.t / b.t);
      return {
        skull: lerpSkull(a.skull, b.skull, smoothstep(k)),
        speciesId: KEYFRAME_SPECIES[k < 0.5 ? i : i + 1],
      };
    }
  }
  return { skull: kf[kf.length - 1].skull, speciesId: 'sapiens' };
}

export function createHistoryPage(root: HTMLElement): Page {
  root.innerHTML = `
    <section class="hero card">
      <div class="hero-text">
        <p class="eyebrow">🦴 İnsanın hikâyesi</p>
        <h2>7 milyon yıllık yolculuk</h2>
        <p class="lead">Zaman çizelgesini sürükle ya da oynat: kafatası türden türe dönüşsün, atalarımız haritada dünyaya yayılsın.</p>
      </div>
      <div class="hero-clock">
        <div class="clock" id="hx-time">–</div>
        <button class="play" id="hx-play">▶ Oynat</button>
      </div>
      <div class="milestone" id="hx-milestone"></div>
    </section>

    <div class="hx-grid">
      <section class="card hx-timeline">
        <div class="card-head">
          <h3>⏳ Zaman çizelgesi</h3>
          <span class="muted small">logaritmik ölçek · ⑂ = soyu tükenmiş yan dal · bir türe dokun</span>
        </div>
        <canvas id="hx-timeline" aria-label="Zaman çizelgesi"></canvas>
      </section>

      <section class="card hx-skull">
        <canvas id="hx-skull" aria-label="Kafatası"></canvas>
        <div class="skull-caption">
          <div>
            <div class="skull-name" id="hx-name"></div>
            <div class="skull-latin" id="hx-latin"></div>
          </div>
          <div class="ghost-legend"><i></i>bugünkü insan</div>
        </div>
      </section>

      <section class="card hx-map">
        <div class="card-head">
          <h3>🌍 Göç haritası</h3>
          <div class="legend">
            <span><i style="background:#f59e0b"></i>Homo erectus</span>
            <span><i style="background:#22d3ee"></i>Homo sapiens</span>
          </div>
        </div>
        <canvas id="hx-map" aria-label="Göç haritası"></canvas>
      </section>

      <section class="card hx-info" id="hx-info"></section>

      <section class="card hx-brain">
        <div class="card-head"><h3>🧠 Beyin hacmi</h3><span class="muted small">kesikli çizgi: bizim soyumuz</span></div>
        <canvas id="hx-brain" aria-label="Beyin hacmi grafiği"></canvas>
      </section>
    </div>

    <section class="card myth">
      <h3>🐒 "İnsan maymundan mı geldi?"</h3>
      <p>
        Hayır. İnsanlar ve şempanzeler <b>yaklaşık 6–7 milyon yıl önce yaşamış ortak bir atayı</b> paylaşıyor; iki soy o
        noktadan sonra ayrı yollarda evrimleşti. Bugünkü şempanzeler de bizim kadar "modern". Ayrıca evrim düz bir merdiven
        değil, dallı bir ağaç: çoğu zaman <b>aynı anda birden fazla insan türü</b> yaşadı. Bugün tek başımıza olmamız,
        insanlık tarihinde aslında istisnai bir durum.
      </p>
    </section>
  `;

  const $ = <T extends HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const skullCanvas = $<HTMLCanvasElement>('#hx-skull');
  const mapCanvas = $<HTMLCanvasElement>('#hx-map');
  const brainCanvas = $<HTMLCanvasElement>('#hx-brain');
  const playBtn = $<HTMLButtonElement>('#hx-play');

  const map = new WorldMap(mapCanvas);
  const timeline = new Timeline(
    $<HTMLCanvasElement>('#hx-timeline'),
    (t) => {
      stopPlay();
      setTime(t);
    },
    (id) => {
      stopPlay();
      selectSpecies(id);
    },
  );

  let t = T_MAX;
  let selected: Species = speciesById('sahelanthropus');
  let skullTarget: SkullParams = selected.skull;
  let skull: SkullParams = { ...skullTarget };
  let playing = false;
  let lastFrame = 0;
  let raf = 0;
  let dirty = true;
  let renderedInfoFor = '';
  let renderedInfoT = -1;

  function setTime(nt: number): void {
    t = Math.max(T_MIN, Math.min(T_MAX, nt));
    const m = mainlineAt(t);
    skullTarget = m.skull;
    selected = speciesById(m.speciesId);
    dirty = true;
  }

  function selectSpecies(id: string): void {
    selected = speciesById(id);
    skullTarget = selected.skull;
    // Zamanı türün yaşadığı döneme taşı
    if (t > selected.start || t < Math.max(selected.end, T_MIN)) {
      t = Math.sqrt(selected.start * Math.max(selected.end, T_MIN * 50));
    }
    dirty = true;
  }

  function startPlay(): void {
    if (t <= T_MIN * 1.01) t = T_MAX;
    playing = true;
    playBtn.textContent = '⏸ Durdur';
    playBtn.classList.add('active');
  }

  function stopPlay(): void {
    playing = false;
    playBtn.textContent = '▶ Oynat';
    playBtn.classList.remove('active');
  }

  playBtn.addEventListener('click', () => (playing ? stopPlay() : startPlay()));

  function renderInfo(): void {
    const s = selected;
    const alive = SPECIES.filter((x) => t <= x.start && t >= x.end);
    const key = `${s.id}|${alive.map((a) => a.id).join(',')}`;
    if (key === renderedInfoFor && Math.abs(t - renderedInfoT) < 1) return;
    renderedInfoFor = key;
    renderedInfoT = t;
    const info = $('#hx-info');
    info.style.setProperty('--accent-color', s.color);
    info.innerHTML = `
      <div class="info-head">
        <span class="dot" style="background:${s.color}"></span>
        <div>
          <h3>${s.name}${s.nickname ? ` <span class="nick">“${s.nickname}”</span>` : ''}</h3>
          <div class="muted small">${formatRange(s)} · ${s.mainline ? 'bizim soyumuz' : 'soyu tükenmiş yan dal'}</div>
        </div>
      </div>
      <div class="info-stats">
        <div><span>Beyin</span><b>${s.brain.toLocaleString('tr-TR')} cm³</b></div>
        <div><span>Boy</span><b>${s.height}</b></div>
        <div><span>Bölge</span><b>${s.region}</b></div>
      </div>
      <div class="brain-meter" title="Bugünkü insanın beyni ≈ 1.350 cm³">
        <div class="fill" style="width:${((s.brain / 1600) * 100).toFixed(1)}%; background:${s.color}"></div>
        <div class="mark" style="left:${((1350 / 1600) * 100).toFixed(1)}%"><span>biz</span></div>
      </div>
      <ul class="facts">${s.facts.map((f) => `<li>${f}</li>`).join('')}</ul>
      <div class="coexist">
        <span class="muted small">Bu dönemde yaşayan türler (${alive.length}):</span>
        <div class="chips">
          ${
            alive.length
              ? alive
                  .map(
                    (a) =>
                      `<button class="chip${a.id === s.id ? ' on' : ''}" data-id="${a.id}" style="--c:${a.color}">${a.name}</button>`,
                  )
                  .join('')
              : '<span class="muted small">Bu döneme ait fosil kaydı yok</span>'
          }
        </div>
      </div>
    `;
    info.querySelectorAll<HTMLButtonElement>('.chip').forEach((b) =>
      b.addEventListener('click', () => {
        stopPlay();
        selectSpecies(b.dataset.id as string);
      }),
    );
  }

  function renderHeader(): void {
    $('#hx-time').textContent = formatYearsAgo(t);
    let m = MILESTONES[0];
    for (const x of MILESTONES) if (t <= x.t * 1.0001) m = x;
    $('#hx-milestone').innerHTML = `<span class="m-icon">${m.icon}</span><div><b>${m.title}</b> <span class="muted">· ${formatYearsAgo(m.t)}</span><p>${m.text}</p></div>`;
  }

  function drawSkullView(now: number): void {
    const { ctx, width, height } = fitCanvas(skullCanvas);
    ctx.clearRect(0, 0, width, height);
    const size = Math.min(width * 0.78, height * 1.05);
    const cx = width / 2;
    const cy = height / 2 + 4;
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.75);
    g.addColorStop(0, hexA(selected.color, 0.22 + 0.04 * Math.sin(now / 600)));
    g.addColorStop(1, hexA(selected.color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    if (selected.id !== 'sapiens' || t > 60_000) {
      drawSkull(ctx, speciesById('sapiens').skull, cx, cy, size, { ghost: true });
    }
    drawSkull(ctx, skull, cx, cy, size, { showBrain: true, accent: selected.color });
  }

  function frame(now: number): void {
    const dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0;
    lastFrame = now;

    if (playing) {
      const u = timeToUnit(t) + dt / PLAY_SECONDS;
      setTime(unitToTime(u));
      if (u >= 1) stopPlay();
    }

    // Kafatasını hedefe doğru yumuşakça dönüştür
    let moving = false;
    for (const k of Object.keys(skull) as (keyof SkullParams)[]) {
      const d = skullTarget[k] - skull[k];
      if (Math.abs(d) > 0.0005) moving = true;
      skull[k] += d * Math.min(1, dt * 7);
    }

    drawSkullView(now);
    map.draw(t, selected.id, now);
    if (dirty || moving) {
      timeline.draw(t, selected.id);
      drawBrainChart(brainCanvas, t, selected.id);
      $('#hx-name').textContent = selected.name;
      $('#hx-name').style.color = selected.color;
      $('#hx-latin').textContent = `${selected.latin} · ${selected.brain.toLocaleString('tr-TR')} cm³`;
      renderHeader();
      renderInfo();
      dirty = false;
    }
    raf = requestAnimationFrame(frame);
  }

  new ResizeObserver(() => (dirty = true)).observe(root);
  setTime(T_MAX);

  return {
    show() {
      lastFrame = 0;
      dirty = true;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    hide() {
      stopPlay();
      cancelAnimationFrame(raf);
    },
  };
}
