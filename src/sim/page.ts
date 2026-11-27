import type { Page } from '../shared/page';
import { drawBrain } from './brainView';
import { CHART_SERIES, drawChart } from './chart';
import { CONFIG } from './config';
import type { Creature } from './creature';
import { Renderer } from './renderer';
import { World } from './world';

export function createLabPage(root: HTMLElement): Page {
  root.innerHTML = `
    <section class="lab-head">
      <div>
        <h2>🧪 Evrim laboratuvarı</h2>
        <p class="muted">Rastgele beyinlerle doğan yaratıklar, hiçbir şey öğretilmeden yemek bulmayı, kaçmayı ve avlanmayı keşfediyor.</p>
      </div>
    </section>

    <div class="lab">
      <section class="stage-wrap">
        <div class="toolbar">
          <div class="seg" role="group" aria-label="Simülasyon hızı">
            <button data-speed="0" title="Duraklat (boşluk)">⏸</button>
            <button data-speed="1" class="active">1×</button>
            <button data-speed="4">4×</button>
            <button data-speed="15">15×</button>
            <button data-speed="40">40×</button>
          </div>
          <div class="seg">
            <button id="lab-follow" title="Seçili yaratığı takip et">🎥 Takip</button>
            <button id="lab-fit" title="Tüm dünyayı göster">⤢ Tümü</button>
          </div>
          <label class="toggle"><input type="checkbox" id="lab-predators" checked /> <span>🦈 Avcılar</span></label>
        </div>
        <div class="stage">
          <canvas id="lab-world" aria-label="Simülasyon dünyası"></canvas>
          <div class="hint" id="lab-hint">Bir yaratığa dokun → beynini izle · tekerlek / iki parmak: yakınlaştır</div>
        </div>
      </section>

      <aside class="panel">
        <div class="card">
          <div class="stats">
            <div class="stat"><span class="label">Zaman</span><span class="value" id="s-time">0</span></div>
            <div class="stat"><span class="label">Av / Avcı</span><span class="value" id="s-pop">0</span></div>
            <div class="stat"><span class="label">En ileri nesil</span><span class="value" id="s-gen">0</span></div>
            <div class="stat"><span class="label">Yemeğe isabet</span><span class="value c-aim" id="s-aim">–</span></div>
            <div class="stat"><span class="label">Avcıdan kaçış</span><span class="value c-flee" id="s-flee">–</span></div>
            <div class="stat"><span class="label">Ava kilitlenme</span><span class="value c-hunt" id="s-hunt">–</span></div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>🧠 Beyin</h3>
            <div class="btns">
              <button class="ghost" id="btn-best-prey">🏆 En iyi av</button>
              <button class="ghost" id="btn-best-pred">🦈 En iyi avcı</button>
            </div>
          </div>
          <canvas id="lab-brain" class="brain"></canvas>
          <div class="creature-info" id="creature-info"></div>
        </div>

        <div class="card">
          <div class="card-head"><h3>📈 Evrim</h3></div>
          <div class="legend wrap" id="lab-legend">
            ${CHART_SERIES.map((s) => `<span data-key="${s.key}"><i style="background:${s.color}"></i>${s.label}</span>`).join('')}
          </div>
          <canvas id="lab-chart" class="chart"></canvas>
        </div>

        <div class="card">
          <h3>⚙️ Dünya ayarları</h3>
          <label class="slider">
            <span>Yemek bolluğu <b id="v-food"></b></span>
            <input type="range" id="r-food" min="0.3" max="2" step="0.1" />
          </label>
          <label class="slider">
            <span>Mutasyon oranı <b id="v-mut"></b></span>
            <input type="range" id="r-mut" min="0.01" max="0.4" step="0.01" />
          </label>
          <button class="danger" id="btn-reset">↺ Dünyayı sıfırla</button>
        </div>

        <details class="card about">
          <summary>Nasıl çalışıyor?</summary>
          <ol>
            <li>Her yaratığın <b>7 duyusu</b> var: hedefinin (yemek ya da av) ve tehdidin (avcı ya da rakip) yönü ve uzaklığı, önündeki duvar, kendi enerjisi ve hızı.</li>
            <li>Bu duyular küçük bir <b>sinir ağına</b> girer; ağ ne kadar döneceğine ve ne kadar hızlanacağına karar verir.</li>
            <li>Hareket etmek <b>enerji</b> harcatır; avlar yemek yiyerek, avcılar avlanarak enerji kazanır. Enerjisi biten ölür.</li>
            <li>Yeterince enerji toplayan <b>çoğalır</b>: yavrusu beynini küçük rastgele değişikliklerle (mutasyon) miras alır.</li>
            <li>Avcılar daha hızlı ama daha hantal döner; avlar çevik. Bu yüzden ikisi arasında bir <b>evrimsel silahlanma yarışı</b> başlar.</li>
          </ol>
          <p class="muted small">Renkler soyları gösterir: yavrular ebeveynlerinin rengine yakın doğar.</p>
          <p class="muted small"><b>Evrim garanti değildir:</b> her dünya farklı bir yol izler. Bazı dünyalarda avcılar avlanmayı geç keşfeder,
          bazılarında hiç keşfedemez ve rastgele dolaşarak idare eder. Sonuç beğenmediysen dünyayı sıfırlayıp yeniden dene.</p>
        </details>
      </aside>
    </div>
  `;

  const $ = <T extends HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const world = new World();
  const worldCanvas = $<HTMLCanvasElement>('#lab-world');
  const brainCanvas = $<HTMLCanvasElement>('#lab-brain');
  const chartCanvas = $<HTMLCanvasElement>('#lab-chart');
  const renderer = new Renderer(worldCanvas, world);
  const followBtn = $<HTMLButtonElement>('#lab-follow');

  let selected: Creature | null = null;
  let selectedDied = false;
  let followNote = '';
  let speed = 1;
  let lastSpeed = 1;
  let frameNo = 0;
  let raf = 0;

  // ---------- Hız ----------
  const speedButtons = root.querySelectorAll<HTMLButtonElement>('[data-speed]');
  function setSpeed(s: number): void {
    if (s > 0) lastSpeed = s;
    speed = s;
    speedButtons.forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === s));
  }
  speedButtons.forEach((b) => b.addEventListener('click', () => setSpeed(Number(b.dataset.speed))));
  window.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.code === 'Space' && !(e.target instanceof HTMLInputElement)) {
      e.preventDefault();
      setSpeed(speed === 0 ? lastSpeed : 0);
    }
  });

  // ---------- Seçim ve kamera ----------
  function updateFollowButton(): void {
    followBtn.classList.toggle('active', !!renderer.follow);
  }

  function select(c: Creature | null, note = ''): void {
    const wasFollowing = !!renderer.follow;
    selected = c;
    selectedDied = false;
    followNote = note;
    if (wasFollowing) renderer.follow = c;
    $('#lab-hint').classList.add('hidden');
    drawBrain(brainCanvas, selected);
    updateCreatureInfo();
    updateFollowButton();
  }

  followBtn.addEventListener('click', () => {
    if (renderer.follow) renderer.follow = null;
    else {
      if (!selected || selected.dead) select(world.best('prey'));
      renderer.follow = selected;
      if (renderer.zoom < 2.5) renderer.zoom = 3;
    }
    updateFollowButton();
  });
  $('#lab-fit').addEventListener('click', () => {
    renderer.resetCamera();
    updateFollowButton();
  });
  $('#btn-best-prey').addEventListener('click', () => select(world.best('prey')));
  $('#btn-best-pred').addEventListener('click', () => select(world.best('predator')));

  // Dokunma / fare: dokun = seç, sürükle = kaydır, iki parmak = yakınlaştır
  const pointers = new Map<number, { x: number; y: number }>();
  let downAt: { x: number; y: number } | null = null;
  let moved = false;
  let pinchDist = 0;

  worldCanvas.addEventListener('pointerdown', (e) => {
    worldCanvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      downAt = { x: e.clientX, y: e.clientY };
      moved = false;
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      moved = true;
    }
  });
  worldCanvas.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, cur);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0) renderer.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinchDist);
      pinchDist = d;
      updateFollowButton();
      return;
    }
    if (downAt && Math.hypot(cur.x - downAt.x, cur.y - downAt.y) > 6) moved = true;
    if (moved && renderer.zoom > 1.01) {
      renderer.pan(cur.x - prev.x, cur.y - prev.y);
      updateFollowButton();
    }
  });
  const release = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchDist = 0;
    if (pointers.size === 0 && downAt && !moved) {
      const p = renderer.toWorld(e.clientX, e.clientY);
      const tolerance = (e.pointerType === 'touch' ? 26 : 16) / renderer.scale;
      const c = world.pick(p.x, p.y, tolerance);
      if (c) select(c);
    }
    if (pointers.size === 0) downAt = null;
  };
  worldCanvas.addEventListener('pointerup', release);
  worldCanvas.addEventListener('pointercancel', (e) => {
    pointers.delete(e.pointerId);
    downAt = null;
  });
  worldCanvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      renderer.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
    },
    { passive: false },
  );
  worldCanvas.addEventListener('dblclick', () => {
    renderer.resetCamera();
    updateFollowButton();
  });

  // ---------- Ayarlar ----------
  function bindSlider(id: string, labelId: string, key: 'foodPerTick' | 'mutationRate', format: (v: number) => string): void {
    const input = $<HTMLInputElement>(id);
    const label = $(labelId);
    input.value = String(CONFIG[key]);
    label.textContent = format(CONFIG[key]);
    input.addEventListener('input', () => {
      CONFIG[key] = Number(input.value);
      label.textContent = format(CONFIG[key]);
    });
  }
  bindSlider('#r-food', '#v-food', 'foodPerTick', (v) => `${v.toFixed(1)}×`);
  bindSlider('#r-mut', '#v-mut', 'mutationRate', (v) => `%${Math.round(v * 100)}`);

  const predToggle = $<HTMLInputElement>('#lab-predators');
  predToggle.addEventListener('change', () => {
    world.setPredators(predToggle.checked);
    if (selected?.dead) select(null);
    updateLegend();
  });

  function updateLegend(): void {
    root.querySelectorAll<HTMLElement>('#lab-legend span').forEach((el) => {
      const k = el.dataset.key;
      el.hidden = !CONFIG.predatorsEnabled && (k === 'flee' || k === 'hunt' || k === 'predators');
    });
    root.querySelectorAll<HTMLElement>('.c-flee, .c-hunt').forEach((el) => (el.closest('.stat') as HTMLElement).classList.toggle('dim', !CONFIG.predatorsEnabled));
  }

  $('#btn-reset').addEventListener('click', () => {
    world.reset();
    renderer.resetCamera();
    select(null);
    $('#lab-hint').classList.remove('hidden');
    drawChart(chartCanvas, world.history, CONFIG.predatorsEnabled);
    updateStats();
  });

  // ---------- Panel ----------
  const fmt = new Intl.NumberFormat('tr-TR');
  const pct = (v: number | undefined) => (v === undefined ? '–' : `%${Math.round(Math.max(0, v) * 100)}`);

  function updateStats(): void {
    const seconds = Math.floor(world.tick / 60);
    const m = Math.floor(seconds / 60);
    $('#s-time').textContent = m > 0 ? `${m}dk ${seconds % 60}sn` : `${seconds}sn`;
    $('#s-pop').textContent = `${fmt.format(world.preyCount)} / ${fmt.format(world.predatorCount)}`;
    $('#s-gen').textContent = fmt.format(world.maxGeneration);
    // Son birkaç ölçümün ortalaması (daha az titrek)
    const h = world.history.slice(-4);
    const avg = (k: 'aim' | 'flee' | 'hunt') => (h.length ? h.reduce((s, p) => s + p[k], 0) / h.length : undefined);
    $('#s-aim').textContent = pct(avg('aim'));
    $('#s-flee').textContent = CONFIG.predatorsEnabled ? pct(avg('flee')) : '–';
    $('#s-hunt').textContent = CONFIG.predatorsEnabled ? pct(avg('hunt')) : '–';
  }

  function updateCreatureInfo(): void {
    const el = $('#creature-info');
    if (!selected) {
      el.innerHTML = '';
      return;
    }
    const c = selected;
    const isPrey = c.kind === 'prey';
    const repro = isPrey ? CONFIG.reproduceAt : CONFIG.predatorReproduceAt;
    const energyPct = Math.max(0, Math.min(100, (c.energy / repro) * 100));
    el.innerHTML = `
      <div class="kind ${c.kind}">${isPrey ? '🐟 Av' : '🦈 Avcı'}</div>
      <div>Nesil<b>${c.generation}</b></div>
      <div>Yaş<b>${fmt.format(c.age)}</b></div>
      <div>${isPrey ? 'Yediği' : 'Avladığı'}<b>${c.foodEaten}</b></div>
      <div>Yavru<b>${c.children}</b></div>
      <div class="energy-bar" title="Enerji (dolunca çoğalır)"><div style="width:${energyPct.toFixed(0)}%"></div></div>
      ${selectedDied ? '<div class="dead">💀 Bu soy tükendi. Başka birini seç ya da 🏆 en iyisini bul.</div>' : ''}
      ${!selectedDied && followNote ? `<div class="note">${followNote}</div>` : ''}
    `;
  }

  // ---------- Ana döngü ----------
  function loop(): void {
    for (let i = 0; i < speed; i++) world.step();

    if (selected?.dead && !selectedDied) {
      let heir = selected.lastChild;
      while (heir && heir.dead) heir = heir.lastChild;
      if (heir) select(heir, `🧬 Ebeveyni öldü, artık yavrusunu (nesil ${heir.generation}) izliyorsun.`);
      else {
        selectedDied = true;
        if (renderer.follow) renderer.follow = null;
        updateFollowButton();
        updateCreatureInfo();
      }
    }

    renderer.draw(selected, speed);
    frameNo++;
    if (selected && !selectedDied) {
      drawBrain(brainCanvas, selected);
      if (frameNo % 6 === 0) updateCreatureInfo();
    }
    if (frameNo % 15 === 0) {
      updateStats();
      drawChart(chartCanvas, world.history, CONFIG.predatorsEnabled);
    }
    raf = requestAnimationFrame(loop);
  }

  new ResizeObserver(() => {
    renderer.resize();
    drawBrain(brainCanvas, selected);
    drawChart(chartCanvas, world.history, CONFIG.predatorsEnabled);
  }).observe(worldCanvas);

  drawBrain(brainCanvas, null);
  updateStats();
  updateLegend();

  return {
    show() {
      cancelAnimationFrame(raf);
      renderer.resize();
      drawBrain(brainCanvas, selected);
      drawChart(chartCanvas, world.history, CONFIG.predatorsEnabled);
      raf = requestAnimationFrame(loop);
    },
    hide() {
      cancelAnimationFrame(raf);
    },
  };
}
