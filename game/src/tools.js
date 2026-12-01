// tools.js — the gardener's hands: one job, the three tools and what they do.
//
// Three tools, one at a time: Tanam (plant the selected seed), Siram (pour water
// with the can) and Panen (pick a ripe crop by hand). The tool decides what a click
// on a bed means; the seed picker decides which seed Tanam plants.

import { plantSeed, waterPlot, harvestPlot } from './garden.js';
import { cropById } from './crops.js';

export const TOOLS = [
  { id: 'plant',   name: 'Tanam',  key: 'T', blurb: 'Tanam bibit pilihan' },
  { id: 'water',   name: 'Siram',  key: 'W', blurb: 'Siram dengan gayung' },
  { id: 'harvest', name: 'Panen',  key: 'H', blurb: 'Petik yang sudah matang' },
];

export function toolById(id) {
  return TOOLS.find((t) => t.id === id);
}

/**
 * Use the active tool on a plot. Returns a short message for the status line, or
 * null when the tool did nothing (empty bed, unripe crop, no seed left).
 */
export function useTool(garden, toolId, seedId, index) {
  const plot = garden.plots[index];
  if (!plot) return null;
  if (toolId === 'plant') {
    if (plot.crop) return 'Bedeng sudah ditanami';
    const crop = cropById(seedId);
    if (!crop) return 'Pilih bibit dulu';
    if ((garden.seeds[seedId] ?? 0) <= 0) return `Tidak ada bibit ${crop.name}`;
    plantSeed(garden, index, seedId);
    return `${crop.name} ditanam — siram agar tumbuh`;
  }
  if (toolId === 'water') {
    waterPlot(garden, index);
    return plot.crop ? 'Disiram! Tanah basah, tanaman tumbuh besok' : 'Tanah disiram — siap ditanami';
  }
  if (toolId === 'harvest') {
    if (!plot.crop) return 'Bedeng kosong';
    const id = harvestPlot(garden, index);
    if (!id) return 'Belum matang — tunggu dan siram lagi';
    return `${cropById(id).name} dipanen! Jual di pasar`;
  }
  return null;
}
