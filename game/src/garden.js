// garden.js — the beds and the day loop: one job, the state of every plot.
//
// A plot holds a crop (or nothing), how many watered days it has grown, and its soil
// moisture from 0 to 100. Moisture is the memory of the garden: water a plot and the
// wet soil carries into the next day, so a plant grows on the day after watering
// even if you forget it — but dry soil grows nothing, and moisture drains a little
// every night.

import { cropById, isMature } from './crops.js';

export const COLS = 4;
export const ROWS = 3;
export const PLOT_COUNT = COLS * ROWS;
export const WATER_PER_POUR = 60;
export const WATER_DRAIN_PER_NIGHT = 35;
export const START_COINS = 40;
export const START_SEEDS = { selada: 2, wortel: 1, stroberi: 0, tomat: 0, labu: 0, jagung: 0 };

/** A fresh garden: empty beds, a starter purse and a few starter seeds. */
export function newGarden() {
  const seeds = {};
  for (const id of Object.keys(START_SEEDS)) seeds[id] = START_SEEDS[id];
  return {
    plots: Array.from({ length: PLOT_COUNT }, () => ({ crop: null, age: 0, water: 0 })),
    seeds,
    harvest: {},
    coins: START_COINS,
  };
}

/** Plant one seed of this crop on an empty plot. Returns false when it cannot. */
export function plantSeed(garden, index, cropId) {
  const plot = garden.plots[index];
  if (!plot || plot.crop) return false;
  if ((garden.seeds[cropId] ?? 0) <= 0) return false;
  garden.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.age = 0;
  return true;
}

/** Pour water on a plot: moisture rises, capped at 100. Always works on any plot. */
export function waterPlot(garden, index) {
  const plot = garden.plots[index];
  if (!plot) return false;
  plot.water = Math.min(100, plot.water + WATER_PER_POUR);
  return true;
}

/** Harvest a ripe plot into the harvest basket. Returns the crop id or null. */
export function harvestPlot(garden, index) {
  const plot = garden.plots[index];
  if (!plot || !plot.crop) return null;
  const crop = cropById(plot.crop);
  if (!isMature(crop, plot.age)) return null;
  garden.harvest[plot.crop] = (garden.harvest[plot.crop] ?? 0) + 1;
  plot.crop = null;
  plot.age = 0;
  return crop.id;
}

/** Buy one seed of this crop when the purse allows. Returns false when it cannot. */
export function buySeed(garden, cropId) {
  const crop = cropById(cropId);
  if (!crop || garden.coins < crop.seed) return false;
  garden.coins -= crop.seed;
  garden.seeds[cropId] = (garden.seeds[cropId] ?? 0) + 1;
  return true;
}

/**
 * End the day: every planted crop on wet soil grows one watered day, then every
 * plot's moisture drains. Returns how many crops grew, for the day summary.
 */
export function advanceDay(garden) {
  let grew = 0;
  for (const plot of garden.plots) {
    if (plot.crop && plot.water > 0) {
      plot.age += 1;
      grew += 1;
    }
    plot.water = Math.max(0, plot.water - WATER_DRAIN_PER_NIGHT);
  }
  return grew;
}

/** Sell the whole harvest basket. The featured crop pays double. Returns coins earned. */
export function sellAll(garden, featuredId) {
  let earned = 0;
  for (const [id, count] of Object.entries(garden.harvest)) {
    const crop = cropById(id);
    if (!crop || count <= 0) continue;
    const price = id === featuredId ? crop.sell * 2 : crop.sell;
    earned += price * count;
    garden.harvest[id] = 0;
  }
  garden.coins += earned;
  return earned;
}

/** How many harvested items sit in the basket. */
export function harvestCount(garden) {
  return Object.values(garden.harvest).reduce((sum, n) => sum + n, 0);
}

/** How many seeds of every kind the gardener holds. */
export function seedCount(garden) {
  return Object.values(garden.seeds).reduce((sum, n) => sum + n, 0);
}

/** How many plots hold a ripe crop right now. */
export function ripeCount(garden) {
  return garden.plots.filter((p) => p.crop && isMature(cropById(p.crop), p.age)).length;
}
