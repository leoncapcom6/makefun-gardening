// seasons.js — the season: one job, the 28-day calendar and its weekly reward.
//
// One season is 28 days, four weeks of seven. Each week the market features one
// crop that sells for double — the season's reward, shown on the calendar — so the
// choice is never only "what grows fastest" but "what does this week pay for".
// Plant the featured crop early and it ripens while the price is still doubled.

export const SEASON_DAYS = 28;
export const DAYS_PER_WEEK = 7;

/** The featured crop id of each week, in order. */
export const FEATURED_BY_WEEK = ['selada', 'stroberi', 'tomat', 'labu'];

/** A fresh season, starting on day 1. */
export function newSeason() {
  return { day: 1 };
}

/** Which week (1-4) this day falls in. */
export function weekOf(day) {
  return Math.min(4, Math.ceil(day / DAYS_PER_WEEK));
}

/** The featured crop id of the week this day falls in. */
export function featuredOf(day) {
  return FEATURED_BY_WEEK[weekOf(day) - 1];
}

/** Days left in the season after today, not counting today. */
export function daysLeft(day) {
  return Math.max(0, SEASON_DAYS - day);
}

/** True once the last day has ended. */
export function seasonOver(day) {
  return day > SEASON_DAYS;
}

/** The dawn-pastel name of a week, for the calendar header. */
export function weekName(week) {
  return ['Minggu Fajar', 'Minggu Embun', 'Minggu Senja', 'Minggu Panen'][week - 1];
}
