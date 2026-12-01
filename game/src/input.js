// input.js — the hands: one job, turning mouse and keyboard into game actions.
//
// Clicks are hit-tested against the rectangles render.js draws, so a button never
// drifts away from what the player sees. Keys mirror the buttons: 1-6 pick a seed,
// T/W/H pick a tool, B opens the seed shop, S sells the harvest, Space or Enter
// ends the day, R starts a new season, Esc closes the shop.

import { regionAt } from './render.js';
import { CROPS } from './crops.js';
import { useTool } from './tools.js';
import { buySeed, sellAll, advanceDay } from './garden.js';
import { featuredOf, seasonOver } from './seasons.js';

/** Handle a click at canvas coordinates (already scaled to the 1280x800 board). */
export function handleClick(state, x, y) {
  const region = regionAt(state, x, y);
  if (!region) return;
  if (state.over) {
    if (region.kind === 'restart') state.restart();
    return;
  }
  if (state.shopOpen) {
    if (region.kind === 'buy') {
      const ok = buySeed(state.garden, region.id);
      state.message = ok ? `Bibit dibeli — bibitmu bertambah` : 'Koin tidak cukup untuk bibit itu';
      state.announce(state.message);
    } else if (region.kind === 'closeShop') {
      state.shopOpen = false;
    }
    return;
  }
  switch (region.kind) {
    case 'plot': {
      const msg = useTool(state.garden, state.tool, state.seed, region.index);
      if (msg) {
        state.message = msg;
        state.announce(msg);
      }
      if (state.tool === 'water') state.spawnDroplets(region.index);
      break;
    }
    case 'tool':
      state.tool = region.id;
      state.message = `Alat: ${region.id === 'plant' ? 'Tanam' : region.id === 'water' ? 'Siram' : 'Panen'}`;
      break;
    case 'seed':
      state.seed = region.id;
      state.tool = 'plant';
      state.message = `Bibit dipilih — klik bedeng kosong untuk menanam`;
      break;
    case 'shop':
      state.shopOpen = true;
      break;
    case 'sell': {
      const earned = sellAll(state.garden, featuredOf(state.season.day));
      state.message = earned > 0 ? `Panen terjual! +${earned} koin` : 'Keranjang panen masih kosong';
      state.announce(state.message);
      break;
    }
    case 'nextday':
      endDay(state);
      break;
    default:
      break;
  }
}

/** End the day: grow what was watered, drain the soil, and show the summary. */
export function endDay(state) {
  const grew = advanceDay(state.garden);
  state.season.day += 1;
  if (seasonOver(state.season.day)) {
    state.over = true;
    state.message = 'Musim selesai — lihat skor kebunmu!';
  } else {
    state.message = `Hari ${state.season.day}: ${grew} tanaman tumbuh, tanah sedikit mengering.`;
  }
  state.announce(state.message);
}

/** Handle a key press. `key` is the KeyboardEvent key, lowercased where it helps. */
export function handleKey(state, key) {
  const k = key.toLowerCase();
  if (state.over) {
    if (k === 'r') state.restart();
    return;
  }
  if (k === 'escape') {
    state.shopOpen = false;
    return;
  }
  if (state.shopOpen) {
    if (k === 'b') state.shopOpen = false;
    return;
  }
  const seedIndex = ['1', '2', '3', '4', '5', '6'].indexOf(k);
  if (seedIndex >= 0) {
    state.seed = CROPS[seedIndex].id;
    state.tool = 'plant';
    state.message = `Bibit dipilih — klik bedeng kosong untuk menanam`;
    return;
  }
  if (k === 't') state.tool = 'plant';
  else if (k === 'w') state.tool = 'water';
  else if (k === 'h') state.tool = 'harvest';
  else if (k === 'b') state.shopOpen = true;
  else if (k === 's') {
    const earned = sellAll(state.garden, featuredOf(state.season.day));
    state.message = earned > 0 ? `Panen terjual! +${earned} koin` : 'Keranjang panen masih kosong';
    state.announce(state.message);
  } else if (k === ' ' || k === 'enter') {
    endDay(state);
  }
}
