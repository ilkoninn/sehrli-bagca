// Balans simulyasiyası: sadə bot oyunçu 20 mərhələni və limitsiz rejimi oynayır.
// `node tests/sim.js` hesabat çıxarır (mərhələ başına toxunuş və enerji saatı).
import * as G from '../logic.js';

const UPG_ORDER = ['courier', 'storage', 'showcase', 'greenhouse', 'luck'];

function needs(s) {
  // Hər zəncir üçün lazım olan maksimum səviyyə (sifarişlər + çiçək açdırma hədəfi).
  const need = new Map();
  const add = (c, l) => need.set(c, Math.max(need.get(c) || 0, l));
  for (const o of s.orders) for (const it of o.items) add(it.c, it.l);
  for (const g of G.stageDef(s.stage).goals) {
    if (g.t !== 'bloom') continue;
    const [cur, n] = G.goalProgress(s, g);
    if (cur >= n) continue;
    add(g.c === 'any' ? s.unlocked[0] : g.c, G.MAX_LEVEL);
  }
  return need;
}

function tryMerge(s, need) {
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

function cheapestDecor(s) {
  const gi = s.garden;
  const g = G.GARDENS[gi];
  const d = s.decor[g.id] || {};
  let best = null;
  for (const slot of g.slots) {
    if (d[slot.id]) continue;
    for (const o of slot.opts) if (!best || o.price < best.price) best = { slot: slot.id, opt: o.id, price: o.price };
  }
  return best;
}

function remainingDecor(s) {
  const g = G.GARDENS[s.garden];
  const d = s.decor[g.id] || {};
  return g.slots.filter((x) => !d[x.id]).reduce((a, x) => a + Math.min(...x.opts.map((o) => o.price)), 0);
}

export function simulate(seed, { maxStage = 30, maxTaps = 40_000, ads = false } = {}) {
  let now = Date.UTC(2026, 11, 13, 9, 0, 0);
  const t0 = now;
  const s = G.newGame(seed, now);
  const stages = []; // hər mərhələ: {stage, taps, min, level, coins}
  let stuck = 0;
  let guard = 0;
  let lastClaim = { taps: 0, now };
  const age = new Map(); // sifariş id → ilk görüldüyü toxunuş
  let missedSpecial = 0;
  let maxBoardFull = 0;

  while (s.stage <= maxStage && s.stats.taps < maxTaps && guard++ < 400_000) {
    now += 3000;
    missedSpecial += G.expireOrders(s, now).length;
    if (G.stageReady(s)) {
      const st = s.stage;
      G.claimStage(s, now);
      stages.push({ stage: st, taps: s.stats.taps - lastClaim.taps, min: Math.round((now - lastClaim.now) / 60000), level: s.level, coins: s.coins });
      lastClaim = { taps: s.stats.taps, now };
      continue;
    }
    let acted = false;
    // Çiçək açdırma hədəfi varsa, 4-cü səviyyə cütlərini əvvəl birləşdir (sifarişə vermə).
    for (const g of G.stageDef(s.stage).goals) {
      if (g.t !== 'bloom' || G.goalProgress(s, g)[0] >= g.n) continue;
      const idx = [];
      s.board.forEach((it, i) => it && !it.g && (g.c === 'any' || it.c === g.c) && it.l === G.MAX_LEVEL - 1 && idx.push(i));
      const pair = idx.find((i) => idx.some((j) => j !== i && s.board[j].c === s.board[i].c));
      if (pair !== undefined) {
        const j = idx.find((k) => k !== pair && s.board[k].c === s.board[pair].c);
        G.moveItem(s, pair, j);
        acted = true;
        break;
      }
    }
    if (acted) continue;
    // Xüsusi sifarişlər əvvəl.
    const order = [...s.orders.keys()].sort((a, b) => (s.orders[b].expires ? 1 : 0) - (s.orders[a].expires ? 1 : 0));
    for (const i of order) {
      if (G.findOrderCells(s, s.orders[i])) {
        G.fulfillOrder(s, i, now);
        acted = true;
        break;
      }
    }
    if (acted) continue;
    const def = G.stageDef(s.stage);
    const chainGoal = def.goals.find((g) => g.t === 'chain' && !s.unlocked.includes(g.c));
    if (chainGoal) {
      const r = G.buyChain(s, chainGoal.c);
      if (r.ok) continue;
    }
    const upGoal = def.goals.find((g) => g.t === 'upgrade');
    const dec = cheapestDecor(s);
    const decorWanted = def.goals.some((g) => (g.t === 'decor' || g.t === 'garden') && G.goalProgress(s, g)[0] < G.goalProgress(s, g)[1]);
    if (dec && (decorWanted || !chainGoal) && s.coins >= dec.price && !(chainGoal && s.coins - dec.price < G.CHAINS[chainGoal.c].price && !decorWanted)) {
      G.placeDecor(s, s.garden, dec.slot, dec.opt);
      continue;
    }
    // Bağ hədəfi aktivdirsə, qalan bütün dekorların pulunu saxla (fokuslu oyunçu).
    const gardenGoal = def.goals.some((g) => g.t === 'garden');
    const reserve = (gardenGoal ? remainingDecor(s) : dec ? dec.price : 0) + (chainGoal ? G.CHAINS[chainGoal.c].price : 0);
    for (const id of UPG_ORDER) {
      const lvl = s.upg[id];
      if (lvl >= G.UPGRADES[id].max || s.stage < G.UPGRADES[id].stage) continue;
      const p = G.upgradePrice(id, lvl);
      const needUp = upGoal && G.goalProgress(s, upGoal)[0] < upGoal.n;
      if (s.coins >= p && (needUp || s.coins - p >= reserve * 1.2)) {
        G.buyUpgrade(s, id);
        acted = true;
        break;
      }
    }
    if (acted) continue;
    // Çox gözləyən adi sifarişi rədd et.
    for (let i = 0; i < s.orders.length; i++) {
      const o = s.orders[i];
      if (!age.has(o.id)) age.set(o.id, s.stats.taps);
      if (s.stats.taps - age.get(o.id) > 150) {
        G.skipOrder(s, i, now);
        acted = true;
        break;
      }
    }
    if (acted) continue;
    const need = needs(s);
    if (tryMerge(s, need)) continue;
    const empty = s.board.filter((x) => !x).length;
    if (empty < 3) {
      maxBoardFull++;
      const junk = s.board.findIndex((it) => it && !it.g && (!need.has(it.c) || it.l > need.get(it.c)));
      const low = junk >= 0 ? junk : s.board.findIndex((it) => it && !it.g && it.l === 1);
      if (low >= 0) {
        G.sellItem(s, low);
        continue;
      }
    }
    const chains = [...need.keys()];
    const chain = chains[Math.floor(G.rand(s) * chains.length)];
    const gi = s.board.findIndex((it) => it && it.g === chain);
    const r = G.tapGenerator(s, gi, now);
    if (r.ok) continue;
    if (r.reason === 'no-energy') {
      if (ads && G.rewardAd(s, now)) continue;
      const wait = Math.max(1000, G.msToNextEnergy(s, now));
      now += wait;
      continue;
    }
    stuck++;
    if (stuck > 50) break;
    G.skipOrder(s, 0, now);
  }
  return {
    stage: s.stage, level: s.level, coins: s.coins, taps: s.stats.taps, orders: s.stats.orders,
    specials: s.stats.specials, missedSpecial, stuck, beauty: G.beauty(s), upg: s.upg,
    hours: Math.round((now - t0) / 360000) / 10, stages, boardPressure: maxBoardFull,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const seed of [1, 2, 3]) {
    const r = simulate(seed, { maxStage: 30 });
    console.log(`seed ${seed}: mərhələ ${r.stage}, səviyyə ${r.level}, ${r.taps} toxunuş, ${r.hours} saat, sifariş ${r.orders}, xüsusi ${r.specials} (qaçan ${r.missedSpecial}), gözəllik ${r.beauty}, stuck ${r.stuck}`);
    console.log('  upg', JSON.stringify(r.upg));
    console.log('  ' + r.stages.map((x) => `${x.stage}:${x.taps}t/${x.min}m`).join(' '));
  }
}
