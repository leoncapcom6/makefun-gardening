# makefun-gardening

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/leoncapcom6/makefun-gardening/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/leoncapcom6/makefun-gardening/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Kebun Fajar** — a dawn-pastel gardening game: one 28-day season, twelve beds, six original crops. Plant, water, end the day, harvest, sell, buy seeds. Soil moisture carries between days, and each week the market features one crop that sells for double — plant the featured crop early and it ripens while the price is still doubled.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network: plain static files under `game/`.

## How to play

- **Tanam (T)** — pick a seed (keys 1–6) and click an empty bed.
- **Siram (W)** — water a bed with the can; wet soil grows the plant the next day, and moisture carries over.
- **Panen (H)** — pick a ripe crop into the harvest basket.
- **Jual Panen (S)** — sell the whole basket; the week's featured crop pays double.
- **Ganti Hari (Space)** — end the day: watered crops grow one day, soil dries a little.
- **Toko Bibit (B)** — buy more seeds with your coins.

Six crops, six schedules: Selada Fajar (3 days), Wortel Jingga (4), Stroberi Fajar (6), Tomat Senja (7), Labu Bulan (10), Jagung Emas (13). Fast and cheap now, or slow and dear before the season ends on day 28.

---

<sub>Entered on [make.fun](https://make.fun/?ref=v8prcc99&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
