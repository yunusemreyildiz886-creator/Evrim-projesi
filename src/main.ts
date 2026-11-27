import './style.css';
import { drawBrain } from './brainView';
import { drawChart } from './chart';
import { CONFIG } from './config';
import type { Creature } from './creature';
import { Renderer } from './renderer';
import { World } from './world';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

const world = new World();
const worldCanvas = $<HTMLCanvasElement>('#world');
const brainCanvas = $<HTMLCanvasElement>('#brain');
const chartCanvas = $<HTMLCanvasElement>('#chart');
const renderer = new Renderer(worldCanvas, world);

let selected: Creature | null = null;
let selectedDied = false;
let followNote = '';
let speed = 1;
let frame = 0;

// ---------- Hız ----------
const speedButtons = document.querySelectorAll<HTMLButtonElement>('[data-speed]');
let lastSpeed = 1;
function setSpeed(s: number): void {
  if (s > 0) lastSpeed = s;
  speed = s;
  speedButtons.forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === s));
}
speedButtons.forEach((b) => b.addEventListener('click', () => setSpeed(Number(b.dataset.speed))));
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !(e.target instanceof HTMLInputElement)) {
    e.preventDefault();
    setSpeed(speed === 0 ? lastSpeed : 0);
  }
});

// ---------- Yaratık seçme ----------
function select(c: Creature | null, note = ''): void {
  selected = c;
  selectedDied = false;
  followNote = note;
  $('#hint').classList.add('hidden');
  drawBrain(brainCanvas, selected);
  updateCreatureInfo();
}

worldCanvas.addEventListener('pointerdown', (e) => {
  const p = renderer.toWorld(e.clientX, e.clientY);
  // Parmakla dokunurken daha geniş bir alanı kabul et
  const tolerance = (e.pointerType === 'touch' ? 28 : 16) / renderer.scale;
  const c = world.pick(p.x, p.y, tolerance);
  if (c) select(c);
});

$('#btn-best').addEventListener('click', () => select(world.best()));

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

$('#btn-reset').addEventListener('click', () => {
  world.reset();
  select(null);
  $('#hint').classList.remove('hidden');
  drawChart(chartCanvas, world.history);
  updateStats();
});

// ---------- Panel güncellemeleri ----------
const fmt = new Intl.NumberFormat('tr-TR');

function updateStats(): void {
  const seconds = Math.floor(world.tick / 60);
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  $('#s-time').textContent = m > 0 ? `${m}dk ${s}sn` : `${s}sn`;
  $('#s-pop').textContent = fmt.format(world.creatures.length);
  $('#s-gen').textContent = fmt.format(world.maxGeneration);
  $('#s-births').textContent = fmt.format(world.births);
  $('#s-deaths').textContent = fmt.format(world.deaths);
  const last = world.history[world.history.length - 1];
  $('#s-aim').textContent = last ? `%${Math.round(Math.max(0, last.aim) * 100)}` : '–';
}

function updateCreatureInfo(): void {
  const el = $('#creature-info');
  if (!selected) {
    el.innerHTML = '';
    return;
  }
  const c = selected;
  const energyPct = Math.max(0, Math.min(100, (c.energy / CONFIG.reproduceAt) * 100));
  el.innerHTML = `
    <div>Nesil<b>${c.generation}</b></div>
    <div>Yaş<b>${fmt.format(c.age)}</b></div>
    <div>Yediği<b>${c.foodEaten}</b></div>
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
    // Öldüyse soyunu takip et: hayattaki en yakın torununa geç
    let heir = selected.lastChild;
    while (heir && heir.dead) heir = heir.lastChild;
    if (heir) {
      select(heir, `🧬 Ebeveyni öldü, artık yavrusunu (nesil ${heir.generation}) izliyorsun.`);
    } else {
      selectedDied = true;
      updateCreatureInfo();
    }
  }

  renderer.draw(selected);
  frame++;

  if (selected && !selectedDied) {
    drawBrain(brainCanvas, selected);
    if (frame % 6 === 0) updateCreatureInfo();
  }
  if (frame % 15 === 0) {
    updateStats();
    drawChart(chartCanvas, world.history);
  }
  requestAnimationFrame(loop);
}

new ResizeObserver(() => {
  renderer.resize();
  renderer.draw(selected);
  drawBrain(brainCanvas, selected);
  drawChart(chartCanvas, world.history);
}).observe(worldCanvas);

drawBrain(brainCanvas, null);
drawChart(chartCanvas, world.history);
updateStats();
requestAnimationFrame(loop);
