// crops.js — the seed catalogue: one job, the plants and their schedules.
//
// Six original crops, each with its own harvest schedule and price, so the choice is
// real: fast and cheap now, or slow and dear before the 28-day season ends. Growth is
// measured in watered days (a plant only ages on a day its soil was wet), which is
// what makes watering a decision instead of a chore.

export const CROPS = [
  { id: 'selada',   name: 'Selada Fajar',   days: 3,  seed: 4,  sell: 7,  leaf: '#8ed081', fruit: '#b5e6a2', stem: '#5da24e', blurb: 'Cepat panen, untung kecil' },
  { id: 'wortel',   name: 'Wortel Jingga',  days: 4,  seed: 6,  sell: 11, leaf: '#6fae5f', fruit: '#ff9d45', stem: '#4c8a3f', blurb: 'Akar manis empat hari' },
  { id: 'stroberi', name: 'Stroberi Fajar', days: 6,  seed: 10, sell: 20, leaf: '#5da24e', fruit: '#ff5d73', stem: '#4c8a3f', blurb: 'Manis, enam hari' },
  { id: 'tomat',    name: 'Tomat Senja',    days: 7,  seed: 12, sell: 24, leaf: '#5da24e', fruit: '#ff6b4a', stem: '#4c8a3f', blurb: 'Merah merona seminggu' },
  { id: 'labu',     name: 'Labu Bulan',     days: 10, seed: 18, sell: 38, leaf: '#6fae5f', fruit: '#ffb347', stem: '#4c8a3f', blurb: 'Bulat besar, sepuluh hari' },
  { id: 'jagung',   name: 'Jagung Emas',    days: 13, seed: 25, sell: 55, leaf: '#7cb85a', fruit: '#ffd94d', stem: '#5da24e', blurb: 'Tertinggi, termahal' },
];

/** The crop with this id, or undefined. */
export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

/** Growth stage of a crop at this watered age: 0 sprout, 1 growing, 2 nearly ripe, 3 ripe. */
export function stageOf(crop, age) {
  if (age <= 0) return 0;
  const p = age / crop.days;
  if (p < 0.45) return 1;
  if (p < 1) return 2;
  return 3;
}

/** True once the crop has had enough watered days to harvest. */
export function isMature(crop, age) {
  return age >= crop.days;
}

/** Days of watering still needed before this crop is ripe. */
export function daysLeft(crop, age) {
  return Math.max(0, crop.days - age);
}
