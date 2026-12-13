// Balans simulyasiyası: sadə bot oyunçu. `node tests/sim.js` ilə hesabat çıxarır.
import * as G from '../logic.js';

const PRIORITY = ['tulip', 'storage', 'courier', 'daisy', 'showcase'];

function neededKeys(s) {
  const need = new Map();
  for (const o of s.orders) for (const it of o.items) need.set(it.c, Math.max(need.get(it.c) || 0, it.l));
  return need;
}

function tryMerge(s, need) {
  // Ən aşağı səviyyəli cütü birləşdir, sifarişə lazım olan səviyyədən yuxarı qalxma.
  for (let l = 1; l < G.MAX_LEVEL; l++) {
    for (const [c, maxL] of need) {
      if (l >= maxL) continue;
      const idx = [];
      s.board.forEach((it, i) => it && !it.g && it.c === c && it.l === l && idx.push(i));
      if (idx.length >= 2) {
        G.moveItem(s, idx[0], idx[1]);
        return true;
      }
    }
  }
  return false;
}

export function simulate(seed, maxTaps = 600) {
  let now = Date.UTC(2026, 11, 13, 12, 0, 0);
  const s = G.newGame(seed, now);
  const tapsToLevel = {};
  const bought = {};
  let stuck = 0;
  let waitMs = 0;
  let guard = 0;
  while (s.stats.taps < maxTaps && guard++ < 50_000) {
    let acted = false;
    for (let i = 0; i < s.orders.length; i++) {
      if (G.findOrderCells(s, s.orders[i])) {
        const r = G.fulfillOrder(s, i);
        for (const l of r.levelUps) tapsToLevel[l] = s.stats.taps;
        acted = true;
        break;
      }
    }
    if (acted) continue;
    for (const id of PRIORITY) {
      if (G.canBuy(s, id)) {
        G.buy(s, id);
        bought[id] = s.stats.taps;
        acted = true;
        break;
      }
    }
    if (acted) continue;
    const g = G.GARDEN.find((x) => !s.garden[x.id] && s.coins >= x.price + 50);
    if (g && s.bought.daisy) {
      G.restore(s, g.id);
      bought[g.id] = s.stats.taps;
      continue;
    }
    const need = neededKeys(s);
    if (tryMerge(s, need)) continue;
    // Lazım olmayan əşyaları sat (yer aç).
    if (s.board.filter((x) => !x).length < 3) {
      const junk = s.board.findIndex((it) => it && !it.g && !need.has(it.c));
      const low = junk >= 0 ? junk : s.board.findIndex((it) => it && !it.g && it.l === 1);
      if (low >= 0) {
        G.sellItem(s, low);
        continue;
      }
    }
    // Ən çox lazım olan zəncirin kisəsinə toxun.
    const chain = [...need.keys()][Math.floor(G.rand(s) * need.size)];
    const gi = s.board.findIndex((it) => it && it.g === chain);
    const r = G.tapGenerator(s, gi, now);
    if (r.ok) continue;
    if (r.reason === 'no-energy') {
      now += G.ENERGY_REGEN_MS;
      waitMs += G.ENERGY_REGEN_MS;
      continue;
    }
    stuck++;
    break;
  }
  return {
    level: s.level, coins: s.coins, orders: s.stats.orders, taps: s.stats.taps,
    tapsToLevel, bought, stuck, waitMin: Math.round(waitMs / 60000),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const seed of [1, 2, 3]) console.log(seed, JSON.stringify(simulate(seed, 600)));
}
