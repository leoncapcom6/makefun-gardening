// render.js — the look: one job, drawing the whole garden on one canvas.
//
// A dawn-pastel garden at 1280x800: the beds are the hero, the calendar and the
// inventories sit in a sidebar, the tools and seed picker sit along the bottom.
// Every plant is drawn procedurally here — sprout, leaves, bush, then the ripe
// crop itself — so each crop is recognisable at every stage, even shrunk small.
// regions() lists every clickable rectangle, so input never guesses geometry.

import { CROPS, cropById, stageOf, isMature, daysLeft } from './crops.js';
import { COLS, ROWS, harvestCount, seedCount, ripeCount } from './garden.js';
import { SEASON_DAYS, featuredOf, weekOf, weekName } from './seasons.js';

export const W = 1280;
export const H = 800;

const PLOT_W = 196;
const PLOT_H = 166;
const PLOT_GAP = 14;
const GARDEN_X = 24;
const GARDEN_Y = 84;
const SIDE_X = 874;
const SIDE_W = 382;

/** The rectangle of plot `index` (0-11, row-major, 4 columns). */
export function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP),
    y: GARDEN_Y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

function toolRect(i) {
  return { x: 24 + i * 148, y: 628, w: 136, h: 52 };
}
function seedChipRect(i) {
  const col = i % 3;
  const row = Math.floor(i / 3);
  return { x: 470 + col * 164, y: 628 + row * 60, w: 156, h: 52 };
}
const SHOP_BTN = { x: 1140, y: 628, w: 116, h: 52 };
const SELL_BTN = { x: 1140, y: 688, w: 116, h: 52 };
const NEXT_BTN = { x: 980, y: 628, w: 148, h: 112 };

/** Every clickable rectangle on screen right now, in draw order. */
export function regions(state) {
  const list = [];
  const { garden } = state;
  for (let i = 0; i < garden.plots.length; i++) list.push({ kind: 'plot', index: i, ...plotRect(i) });
  for (let i = 0; i < 3; i++) list.push({ kind: 'tool', id: ['plant', 'water', 'harvest'][i], ...toolRect(i) });
  CROPS.forEach((crop, i) => list.push({ kind: 'seed', id: crop.id, ...seedChipRect(i) }));
  list.push({ kind: 'shop', ...SHOP_BTN });
  list.push({ kind: 'sell', ...SELL_BTN });
  list.push({ kind: 'nextday', ...NEXT_BTN });
  if (state.shopOpen) {
    CROPS.forEach((crop, i) => {
      list.push({ kind: 'buy', id: crop.id, x: 846, y: 226 + i * 62, w: 110, h: 40 });
    });
    list.push({ kind: 'closeShop', x: 918, y: 152, w: 40, h: 40 });
  }
  if (state.over) list.push({ kind: 'restart', x: 540, y: 470, w: 200, h: 56 });
  return list;
}

/** Find the region under a canvas point, topmost first. */
export function regionAt(state, x, y) {
  const list = regions(state);
  for (let i = list.length - 1; i >= 0; i--) {
    const r = list[i];
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r;
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw one crop at a growth stage, rooted at (x, soilY), scaled by s. */
export function drawPlant(ctx, crop, stage, x, soilY, s) {
  ctx.save();
  ctx.translate(x, soilY);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  if (stage === 0) {
    leaf(ctx, -6, -4, 22, -0.7, crop.leaf);
    leaf(ctx, 6, -4, 22, 0.7, crop.leaf);
    ctx.fillStyle = crop.stem;
    ctx.fillRect(-2, -8, 4, 10);
  } else if (stage === 1) {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
    leaf(ctx, 0, -12, 26, -0.9, crop.leaf);
    leaf(ctx, 0, -20, 26, 0.9, crop.leaf);
    leaf(ctx, 0, -30, 22, -0.2, crop.leaf);
  } else if (stage === 2) {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -44); ctx.stroke();
    leaf(ctx, -4, -16, 32, -1.0, crop.leaf);
    leaf(ctx, 4, -24, 32, 1.0, crop.leaf);
    leaf(ctx, 0, -38, 30, -0.3, crop.leaf);
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(-14, -40, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, -46, 7, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    drawRipe(ctx, crop);
  }
  ctx.restore();
}

/** The ripe crop itself — a different silhouette per crop, drawn procedurally. */
function drawRipe(ctx, crop) {
  if (crop.id === 'selada') {
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-16, -12, 16], [14, -14, 15], [0, -26, 18], [-6, -8, 14], [10, -8, 13]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(0, -22, 11, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'wortel') {
    leaf(ctx, 0, -26, 30, -0.6, crop.leaf);
    leaf(ctx, 0, -26, 30, 0.6, crop.leaf);
    leaf(ctx, 0, -30, 26, 0, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(-13, -6); ctx.lineTo(13, -6); ctx.lineTo(0, 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e07f2e';
    ctx.fillRect(-8, -2, 16, 4);
  } else if (crop.id === 'stroberi') {
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40); ctx.stroke();
    leaf(ctx, -6, -16, 30, -1.0, crop.leaf);
    leaf(ctx, 6, -22, 30, 1.0, crop.leaf);
    leaf(ctx, 0, -34, 26, -0.2, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-16, -30], [16, -36], [0, -48]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(dx - 3, dy - 3, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  } else if (crop.id === 'tomat') {
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -48); ctx.stroke();
    leaf(ctx, -4, -18, 30, -1.0, crop.leaf);
    leaf(ctx, 4, -28, 30, 1.0, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-15, -38], [15, -44], [0, -56]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(dx - 4, dy - 4, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  } else if (crop.id === 'labu') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(0, -22, 34, 27, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e07f2e'; ctx.lineWidth = 3;
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath(); ctx.ellipse(dx, -22, 8, 26, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    }
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, -46); ctx.quadraticCurveTo(6, -56, 12, -52); ctx.stroke();
    leaf(ctx, 0, -30, 24, -0.8, crop.leaf);
  } else if (crop.id === 'jagung') {
    ctx.strokeStyle = crop.stem; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -72); ctx.stroke();
    leaf(ctx, 0, -24, 40, -1.1, crop.leaf);
    leaf(ctx, 0, -40, 40, 1.1, crop.leaf);
    leaf(ctx, 0, -58, 34, -0.9, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(10, -46, 11, 20, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8b93b';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      ctx.beginPath(); ctx.arc(5 + c * 8, -58 + r * 11, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#cfe8a8';
    ctx.beginPath(); ctx.ellipse(10, -46, 13, 22, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(12, -46, 9, 19, 0.25, 0, Math.PI * 2); ctx.fill();
  }
}

/** A little watering can, drawn at (x, y) tilted, for the tool button and cursor. */
function drawCan(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(-0.15);
  ctx.fillStyle = '#5b8dd9';
  roundRect(ctx, -16, -12, 34, 24, 6); ctx.fill();
  ctx.fillStyle = '#4a7bc2';
  ctx.fillRect(-16, -16, 20, 6);
  ctx.strokeStyle = '#4a7bc2'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(18, -6); ctx.lineTo(34, 4); ctx.stroke();
  ctx.fillStyle = '#7fb3ec';
  ctx.beginPath(); ctx.arc(36, 6, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7fb3ec'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-20, 0, 9, Math.PI * 0.4, Math.PI * 1.6); ctx.stroke();
  ctx.restore();
}

function drawPlot(ctx, state, index) {
  const { garden } = state;
  const plot = garden.plots[index];
  const r = plotRect(index);
  const wet = plot.water > 0;
  ctx.fillStyle = wet ? '#6b4a2f' : '#8a5f3d';
  roundRect(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill();
  ctx.fillStyle = wet ? '#7d5a3a' : '#9c7049';
  roundRect(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 10); ctx.fill();
  // Furrows.
  ctx.strokeStyle = wet ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const y = r.y + (r.h / 4) * i;
    ctx.beginPath(); ctx.moveTo(r.x + 12, y); ctx.lineTo(r.x + r.w - 12, y); ctx.stroke();
  }
  if (wet) {
    ctx.fillStyle = 'rgba(120,180,255,0.35)';
    for (const [dx, dy] of [[30, 30], [150, 60], [80, 130], [170, 120]]) {
      ctx.beginPath(); ctx.ellipse(r.x + dx, r.y + dy, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (plot.crop) {
    const crop = cropById(plot.crop);
    const stage = stageOf(crop, plot.age);
    const mature = isMature(crop, plot.age);
    drawPlant(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 42, 1.15);
    if (mature) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ SIAP PANEN', r.x + r.w / 2, r.y + 22);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${crop.name} · ${daysLeft(crop, plot.age)} hari lagi`, r.x + r.w / 2, r.y + 22);
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Bedeng kosong', r.x + r.w / 2, r.y + r.h / 2 - 4);
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('pilih bibit, lalu Tanam', r.x + r.w / 2, r.y + r.h / 2 + 16);
  }
  // Moisture bar along the bottom of the bed.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, r.x + 12, r.y + r.h - 16, r.w - 24, 8, 4); ctx.fill();
  ctx.fillStyle = '#6db7ff';
  if (plot.water > 0) {
    roundRect(ctx, r.x + 12, r.y + r.h - 16, (r.w - 24) * (plot.water / 100), 8, 4); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(plot.water > 0 ? `Air ${Math.round(plot.water)}%` : 'kering', r.x + 12, r.y + r.h - 22);
}

function drawCalendar(ctx, day) {
  const x = SIDE_X;
  const y = 84;
  const w = SIDE_W;
  const h = 216;
  ctx.fillStyle = '#fff8ec';
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#e8cfa8'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.fillStyle = '#7a4a21';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Kalender Musim', x + 16, y + 30);
  const featured = cropById(featuredOf(day));
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = '#b3541e';
  ctx.fillText(`${weekName(weekOf(day))} · Unggulan: ${featured.name} 2× harga`, x + 16, y + 54);
  const cellW = 48;
  const cellH = 30;
  const ox = x + 16;
  const oy = y + 66;
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const cx = ox + col * (cellW + 3);
    const cy = oy + row * (cellH + 3);
    if (d === day) {
      ctx.fillStyle = '#ffd94d';
    } else if (d < day) {
      ctx.fillStyle = '#e8dcc8';
    } else {
      ctx.fillStyle = '#fdf1dc';
    }
    roundRect(ctx, cx, cy, cellW, cellH, 7); ctx.fill();
    ctx.fillStyle = d === day ? '#7a4a21' : '#8a6a45';
    ctx.font = d === day ? '700 15px system-ui, sans-serif' : '600 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), cx + cellW / 2, cy + 20);
  }
  ctx.fillStyle = '#8a6a45';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Hari ${day} dari ${SEASON_DAYS} · ${SEASON_DAYS - day} hari tersisa`, x + 16, y + h - 12);
}

function drawInventory(ctx, state) {
  const { garden } = state;
  const day = state.season.day;
  const x = SIDE_X;
  // Seeds box.
  let y = 312;
  const h1 = 140;
  ctx.fillStyle = '#fff8ec';
  roundRect(ctx, x, y, SIDE_W, h1, 14); ctx.fill();
  ctx.strokeStyle = '#e8cfa8'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, SIDE_W, h1, 14); ctx.stroke();
  ctx.fillStyle = '#7a4a21';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Inventaris Bibit (${seedCount(garden)})`, x + 16, y + 30);
  ctx.font = '600 14px system-ui, sans-serif';
  CROPS.forEach((crop, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = x + 16 + col * 122;
    const cy = y + 52 + row * 44;
    ctx.fillStyle = state.seed === crop.id ? '#ffe9a8' : '#fdf1dc';
    roundRect(ctx, cx, cy, 114, 36, 8); ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.arc(cx + 14, cy + 18, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name}`, cx + 26, cy + 15);
    ctx.fillStyle = '#8a6a45';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(`×${garden.seeds[crop.id] ?? 0} · ${crop.days} hari`, cx + 26, cy + 30);
  });
  // Harvest box.
  y = 464;
  const h2 = 146;
  ctx.fillStyle = '#fff8ec';
  roundRect(ctx, x, y, SIDE_W, h2, 14); ctx.fill();
  ctx.strokeStyle = '#e8cfa8'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, SIDE_W, h2, 14); ctx.stroke();
  ctx.fillStyle = '#7a4a21';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Hasil Panen (${harvestCount(garden)})`, x + 16, y + 30);
  const featured = featuredOf(day);
  ctx.font = '600 14px system-ui, sans-serif';
  let line = 0;
  let any = false;
  for (const crop of CROPS) {
    const n = garden.harvest[crop.id] ?? 0;
    if (n <= 0) continue;
    any = true;
    const price = crop.id === featured ? crop.sell * 2 : crop.sell;
    const col = line % 2;
    const row = Math.floor(line / 2);
    const cx = x + 16 + col * 186;
    const cy = y + 52 + row * 30;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(cx + 8, cy + 8, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name} ×${n} · ${price}${crop.id === featured ? ' ★2×' : ''}`, cx + 22, cy + 13);
    line++;
  }
  if (!any) {
    ctx.fillStyle = '#a08050';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('Belum ada panen — petik tanaman yang matang.', x + 16, y + 62);
  }
  if (ripeCount(garden) > 0 && line <= 4) {
    ctx.fillStyle = '#b3541e';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(`★ ${ripeCount(garden)} tanaman siap dipanen!`, x + 16, y + h2 - 12);
  }
}

function drawBottomBar(ctx, state) {
  const { garden } = state;
  // Tool buttons.
  const toolNames = { plant: 'Tanam', water: 'Siram', harvest: 'Panen' };
  const toolKeys = { plant: 'T', water: 'W', harvest: 'H' };
  for (let i = 0; i < 3; i++) {
    const id = ['plant', 'water', 'harvest'][i];
    const r = toolRect(i);
    const active = state.tool === id;
    ctx.fillStyle = active ? '#ffb347' : '#fff8ec';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.strokeStyle = active ? '#e07f2e' : '#e8cfa8'; ctx.lineWidth = 2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
    ctx.fillStyle = '#7a4a21';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(toolNames[id], r.x + r.w / 2, r.y + 24);
    ctx.fillStyle = '#a08050';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(`tombol ${toolKeys[id]}`, r.x + r.w / 2, r.y + 42);
    if (id === 'water') drawCan(ctx, r.x + 20, r.y + 18, 0.5);
  }
  // Seed picker chips.
  ctx.fillStyle = '#7a4a21';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BIBIT:', 470, 622);
  CROPS.forEach((crop, i) => {
    const r = seedChipRect(i);
    const active = state.seed === crop.id;
    const owned = (garden.seeds[crop.id] ?? 0) > 0;
    ctx.fillStyle = active ? '#ffe9a8' : owned ? '#fff8ec' : '#efe3cc';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = active ? '#e07f2e' : '#e8cfa8'; ctx.lineWidth = 2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.arc(r.x + 14, r.y + 16, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = owned ? '#5a3a1a' : '#a08050';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1} ${crop.name}`, r.x + 26, r.y + 16);
    ctx.fillStyle = '#8a6a45';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(`×${garden.seeds[crop.id] ?? 0} · bibit ${crop.seed}`, r.x + 26, r.y + 33);
    ctx.fillText(`jual ${crop.sell}`, r.x + 26, r.y + 46);
  });
  // Action buttons.
  const drawBtn = (r, label, sub, bg, fg) => {
    ctx.fillStyle = bg;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.fillStyle = fg;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, r.x + r.w / 2, r.y + (sub ? 30 : r.h / 2 + 6));
    if (sub) {
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillText(sub, r.x + r.w / 2, r.y + 50);
    }
  };
  drawBtn(SHOP_BTN, 'Toko Bibit', 'tombol B', '#8ecae6', '#123a52');
  drawBtn(SELL_BTN, 'Jual Panen', 'tombol S', '#ffd94d', '#7a4a21');
  drawBtn(NEXT_BTN, 'Ganti Hari ▶', 'Spasi / Enter', '#ff9d45', '#fff8ec');
}

function drawShop(ctx, state) {
  const { garden } = state;
  ctx.fillStyle = 'rgba(60,30,10,0.45)';
  ctx.fillRect(0, 0, W, H);
  const x = 300;
  const y = 130;
  const w = 680;
  const h = 520;
  ctx.fillStyle = '#fff8ec';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#e8cfa8'; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  ctx.fillStyle = '#7a4a21';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Toko Bibit — Pasar Pagi', x + 28, y + 44);
  ctx.fillStyle = '#a08050';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(`Koinmu: ${garden.coins} · klik Beli untuk menambah bibit`, x + 28, y + 70);
  ctx.fillStyle = '#e07f2e';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('×', x + w - 40, y + 44);
  const featured = featuredOf(state.season.day);
  CROPS.forEach((crop, i) => {
    const ry = y + 96 + i * 62;
    ctx.fillStyle = i % 2 === 0 ? '#fdf1dc' : '#fff8ec';
    roundRect(ctx, x + 24, ry, w - 48, 52, 10); ctx.fill();
    drawPlant(ctx, crop, 3, x + 62, ry + 46, 0.62);
    ctx.fillStyle = '#5a3a1a';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, x + 100, ry + 22);
    ctx.fillStyle = '#8a6a45';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(`${crop.blurb} · panen ${crop.days} hari · jual ${crop.sell}${crop.id === featured ? ' (2× minggu ini!)' : ''}`, x + 100, ry + 42);
    const afford = garden.coins >= crop.seed;
    ctx.fillStyle = afford ? '#5da24e' : '#c9b8a0';
    roundRect(ctx, x + w - 134, ry + 6, 110, 40, 10); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Beli · ${crop.seed}`, x + w - 79, ry + 32);
  });
  ctx.fillStyle = '#8a6a45';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Bibit unggulan minggu ini 2× harga — tanam sekarang, panen sebelum minggu berganti!', x + w / 2, y + h - 18);
}

function drawSeasonOver(ctx, state) {
  ctx.fillStyle = 'rgba(60,30,10,0.5)';
  ctx.fillRect(0, 0, W, H);
  const x = 390;
  const y = 180;
  const w = 500;
  const h = 360;
  ctx.fillStyle = '#fff8ec';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#e8cfa8'; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  ctx.fillStyle = '#7a4a21';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Musim Selesai!', x + w / 2, y + 56);
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillStyle = '#8a6a45';
  ctx.fillText('28 hari berlalu — kebunmu beristirahat.', x + w / 2, y + 92);
  ctx.fillStyle = '#5a3a1a';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(`Koin akhir: ${state.garden.coins}`, x + w / 2, y + 150);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#8a6a45';
  ctx.fillText(`Bibit tersisa: ${seedCount(state.garden)} · Panen belum dijual: ${harvestCount(state.garden)}`, x + w / 2, y + 182);
  const score = state.garden.coins + harvestCount(state.garden) * 5;
  ctx.fillStyle = '#b3541e';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(`Skor kebun: ${score}`, x + w / 2, y + 224);
  ctx.fillStyle = '#ff9d45';
  roundRect(ctx, x + 150, y + 290, 200, 56, 12); ctx.fill();
  ctx.fillStyle = '#fff8ec';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('Musim Baru (R)', x + w / 2, y + 326);
}

/** Draw the whole game for this frame. */
export function draw(ctx, state) {
  const { garden, season } = state;
  // Dawn sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#ffe9c9');
  sky.addColorStop(0.55, '#fdeeda');
  sky.addColorStop(1, '#f6e3c2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // A low morning sun behind the header.
  ctx.fillStyle = 'rgba(255, 214, 130, 0.55)';
  ctx.beginPath(); ctx.arc(640, 34, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 190, 90, 0.5)';
  ctx.beginPath(); ctx.arc(640, 34, 30, 0, Math.PI * 2); ctx.fill();

  // Header bar.
  ctx.fillStyle = '#fff3d9';
  roundRect(ctx, 16, 8, W - 32, 56, 14); ctx.fill();
  ctx.strokeStyle = '#e8cfa8'; ctx.lineWidth = 2;
  roundRect(ctx, 16, 8, W - 32, 56, 14); ctx.stroke();
  ctx.fillStyle = '#7a4a21';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Kebun Fajar', 32, 46);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#a08050';
  ctx.fillText('satu musim · dua belas bedeng', 250, 45);
  const featured = cropById(featuredOf(season.day));
  ctx.textAlign = 'right';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#7a4a21';
  ctx.fillText(`Hari ${season.day} / ${SEASON_DAYS}`, 760, 34);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#b3541e';
  ctx.fillText(`Unggulan: ${featured.name} 2×`, 760, 54);
  // Coins purse.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(800, 36, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e0a92e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(800, 36, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#7a4a21';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('¢', 800, 41);
  ctx.textAlign = 'left';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(`${garden.coins} koin`, 824, 44);

  for (let i = 0; i < garden.plots.length; i++) drawPlot(ctx, state, i);
  drawCalendar(ctx, season.day);
  drawInventory(ctx, state);
  drawBottomBar(ctx, state);

  // Water droplets in flight.
  for (const d of state.droplets) {
    ctx.fillStyle = 'rgba(90,160,255,0.85)';
    ctx.beginPath(); ctx.ellipse(d.x, d.y, 3, 5, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Status line.
  ctx.fillStyle = '#7a4a21';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const msg = state.message || 'Pilih alat, lalu klik bedeng. Tanam → siram → ganti hari → panen → jual.';
  ctx.fillText(msg, 24, 792);

  // The watering can follows the cursor while the water tool is armed.
  if (state.tool === 'water' && state.mouse.inside && !state.shopOpen && !state.over) {
    drawCan(ctx, state.mouse.x, state.mouse.y - 18, 0.9);
  }

  if (state.shopOpen) drawShop(ctx, state);
  if (state.over) drawSeasonOver(ctx, state);
}
