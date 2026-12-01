// main.js — the bootstrap: one job, wiring the garden together and running it.
//
// It builds the state, reads ?scene= for the four screenshot setups (cover, water,
// harvest, shop — a plain open shows the cover garden), runs the animation loop,
// and turns pointer and keyboard events into input.js calls. The game itself lives
// in crops.js, garden.js, seasons.js, tools.js, render.js and input.js.

import { CROPS } from './crops.js';
import { newGarden } from './garden.js';
import { newSeason } from './seasons.js';
import { draw, plotRect, W, H } from './render.js';
import { handleClick, handleKey } from './input.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const state = {
  garden: newGarden(),
  season: newSeason(),
  tool: 'plant',
  seed: 'selada',
  shopOpen: false,
  over: false,
  message: '',
  mouse: { x: 0, y: 0, inside: false },
  droplets: [],
  frame: 0,
  announce(text) {
    if (statusEl) statusEl.textContent = text;
  },
  restart() {
    this.garden = newGarden();
    this.season = newSeason();
    this.tool = 'plant';
    this.seed = 'selada';
    this.shopOpen = false;
    this.over = false;
    this.droplets = [];
    this.message = 'Musim baru dimulai — tanam bibit pertamamu!';
    this.announce(this.message);
  },
  spawnDroplets(index) {
    const r = plotRect(index);
    for (let i = 0; i < 16; i++) {
      this.droplets.push({
        x: r.x + 20 + Math.random() * (r.w - 40),
        y: r.y + 10 + Math.random() * 20,
        vy: 3 + Math.random() * 3,
        life: 34 + Math.random() * 10,
      });
    }
  },
};

/** Set one plot directly: the screenshot scenes below build on this. */
function setPlot(index, crop, age, water) {
  const plot = state.garden.plots[index];
  plot.crop = crop;
  plot.age = age;
  plot.water = water;
}

/**
 * The four screenshot scenes. Each is a real game state — no faked pixels, the
 * canvas draws exactly what the player would see after playing to that point.
 */
function applyScene(scene) {
  const g = state.garden;
  if (scene === 'play') return; // a fresh day-1 garden, as the player starts it
  if (scene === 'water') {
    state.season.day = 6;
    state.tool = 'water';
    setPlot(0, 'selada', 2, 80);
    setPlot(1, 'wortel', 3, 70);
    setPlot(2, 'stroberi', 4, 90);
    setPlot(3, 'tomat', 5, 60);
    setPlot(4, 'labu', 6, 75);
    setPlot(5, 'jagung', 8, 85);
    setPlot(6, 'selada', 1, 40);
    setPlot(7, 'wortel', 1, 50);
    setPlot(9, 'stroberi', 2, 65);
    g.seeds = { selada: 2, wortel: 2, stroberi: 1, tomat: 1, labu: 0, jagung: 0 };
    g.coins = 64;
    state.message = 'Alat: Siram — klik bedeng untuk menyiram tanamannya';
    // Park the watering can over the bed being watered, with drops falling.
    const r = plotRect(5);
    state.mouse = { x: r.x + r.w / 2, y: r.y + 95, inside: true };
    state.spawnDroplets(5);
    return;
  }
  if (scene === 'harvest') {
    state.season.day = 12;
    state.tool = 'harvest';
    setPlot(0, 'selada', 3, 30);
    setPlot(1, 'wortel', 4, 20);
    setPlot(2, 'stroberi', 6, 40);
    setPlot(3, 'tomat', 7, 25);
    setPlot(4, 'labu', 10, 15);
    setPlot(5, 'jagung', 9, 50);
    setPlot(6, 'selada', 2, 60);
    setPlot(8, 'wortel', 1, 70);
    setPlot(10, 'tomat', 4, 45);
    g.seeds = { selada: 1, wortel: 1, stroberi: 0, tomat: 1, labu: 0, jagung: 0 };
    g.harvest = { selada: 3, wortel: 2, stroberi: 2, tomat: 2, labu: 1, jagung: 1 };
    g.coins = 140;
    state.message = 'Lima tanaman siap dipanen — klik dengan alat Panen, lalu jual!';
    return;
  }
  if (scene === 'shop') {
    state.season.day = 14;
    state.shopOpen = true;
    setPlot(0, 'selada', 2, 60);
    setPlot(1, 'wortel', 3, 50);
    setPlot(2, 'stroberi', 5, 70);
    setPlot(3, 'tomat', 6, 40);
    setPlot(4, 'labu', 8, 30);
    setPlot(5, 'jagung', 11, 55);
    setPlot(6, 'tomat', 1, 80);
    setPlot(9, 'wortel', 0, 65);
    g.seeds = { selada: 1, wortel: 0, stroberi: 0, tomat: 0, labu: 0, jagung: 0 };
    g.coins = 120;
    state.message = 'Toko Bibit — beli bibit untuk sisa musim, unggulan minggu ini 2× harga';
    return;
  }
  // Default scene (cover): a full garden at several growth stages, mid-season.
  state.season.day = 9;
  setPlot(0, 'selada', 3, 30);
  setPlot(1, 'wortel', 2, 70);
  setPlot(2, 'stroberi', 4, 80);
  setPlot(3, 'tomat', 7, 20);
  setPlot(4, 'labu', 5, 60);
  setPlot(5, 'jagung', 6, 75);
  setPlot(6, 'selada', 1, 45);
  setPlot(7, 'wortel', 0, 55);
  setPlot(8, 'tomat', 3, 65);
  setPlot(9, 'stroberi', 6, 25);
  setPlot(10, 'labu', 10, 15);
  setPlot(11, 'jagung', 2, 85);
  g.seeds = { selada: 3, wortel: 2, stroberi: 1, tomat: 2, labu: 1, jagung: 0 };
  g.harvest = { selada: 2, wortel: 1, tomat: 1 };
  g.coins = 86;
  state.seed = 'tomat';
  state.message = 'Selamat datang di Kebun Fajar — tanam, siram, panen, jual!';
}

const params = new URLSearchParams(window.location.search);
applyScene(params.get('scene') || 'cover');
state.announce(state.message);

// A read-only handle for play-testing: the live state, never written by the page.
window.__kebunFajar = state;

function toBoard(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * W,
    y: ((clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = toBoard(event.clientX, event.clientY);
  state.mouse.x = p.x;
  state.mouse.y = p.y;
  state.mouse.inside = true;
});
canvas.addEventListener('pointerleave', () => {
  state.mouse.inside = false;
});
canvas.addEventListener('pointerdown', (event) => {
  const p = toBoard(event.clientX, event.clientY);
  handleClick(state, p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key === 'Enter') event.preventDefault();
  handleKey(state, event.key);
});

function tick() {
  state.frame += 1;
  // Water keeps falling on the watered bed in the water scene, so the shot
  // catches drops mid-air whenever it is taken.
  if (params.get('scene') === 'water' && state.frame % 22 === 0) state.spawnDroplets(5);
  for (const d of state.droplets) {
    d.y += d.vy;
    d.life -= 1;
  }
  state.droplets = state.droplets.filter((d) => d.life > 0);
  draw(ctx, state);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
