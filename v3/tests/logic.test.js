import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../logic.js';
import { simulate } from './sim.js';

const T0 = Date.UTC(2026, 11, 13, 12, 0, 0);
const genIdx = (s, g = 'rose') => s.board.findIndex((it) => it && it.g === g);

test('yeni oyun: kisə, 3 sifariş, 40 enerji, mərhələ 1, bağ 0', () => {
  const s = G.newGame(1, T0, { name: 'İlkin', guest: false });
  assert.ok(genIdx(s) >= 0);
  assert.equal(s.orders.length, 3);
  assert.equal(s.energy, G.START_ENERGY);
  assert.equal(s.stage, 1);
  assert.equal(s.garden, 0);
  assert.equal(s.player.name, 'İlkin');
  for (const o of s.orders) for (const it of o.items) assert.equal(it.c, 'rose');
});

test('kisəyə toxunmaq enerji yeyir və toxum verir', () => {
  const s = G.newGame(1, T0);
  const r = G.tapGenerator(s, genIdx(s), T0);
  assert.ok(r.ok);
  assert.deepEqual(s.board[r.spot], { c: 'rose', l: 1 });
  assert.equal(s.energy, G.START_ENERGY - 1);
});

test('enerji: bitəndə toxunmaq olmur, vaxtla dolur, maksimumu keçmir', () => {
  const s = G.newGame(1, T0);
  s.energy = 0;
  s.energyTs = T0;
  assert.equal(G.tapGenerator(s, genIdx(s), T0).reason, 'no-energy');
  assert.ok(G.tapGenerator(s, genIdx(s), T0 + G.BASE_REGEN_MS).ok);
  G.regenEnergy(s, T0 + 999 * G.BASE_REGEN_MS);
  assert.equal(s.energy, G.maxEnergy(s));
  s.upg.greenhouse = 2;
  assert.equal(G.regenMs(s), G.BASE_REGEN_MS - 6000);
});

test('merge və çiçək açma sayğacı', () => {
  const s = G.newGame(1, T0);
  assert.equal(G.moveItem(s, 0, 1), 'merge');
  assert.deepEqual(s.board[1], { c: 'rose', l: 2 });
  s.board[5] = { c: 'tulip', l: 4 };
  s.board[6] = { c: 'tulip', l: 4 };
  assert.equal(G.moveItem(s, 5, 6), 'merge');
  assert.equal(s.sp.blooms.tulip, 1);
  s.board[7] = { c: 'tulip', l: 5 };
  assert.equal(G.moveItem(s, 6, 7), 'swap');
});

test('dəyər zəncirə görə artır', () => {
  assert.equal(G.itemValue({ c: 'rose', l: 3 }), 4);
  assert.ok(G.itemValue({ c: 'magic', l: 5 }) > G.itemValue({ c: 'orchid', l: 5 }));
  assert.ok(G.itemValue({ c: 'orchid', l: 5 }) > G.itemValue({ c: 'lily', l: 5 }));
});

test('sifariş: pul, XP, mərhələ sayğacı, yeni sifariş', () => {
  const s = G.newGame(1, T0);
  const order = s.orders[0];
  s.board.fill(null);
  assert.equal(G.findOrderCells(s, order), null);
  order.items.forEach((it, i) => (s.board[i] = { ...it }));
  const r = G.fulfillOrder(s, 0, T0);
  assert.ok(r.ok);
  assert.equal(s.coins, order.coins);
  assert.equal(s.sp.orders, 1);
  assert.equal(s.orders.length, 3);
});

test('xüsusi sifarişin vaxtı keçir, rədd etmək olur', () => {
  const s = G.newGame(1, T0);
  s.stage = 9;
  const vip = G.makeOrder(s, T0, 'vip');
  assert.ok(vip.expires > T0);
  s.orders[0] = vip;
  vip.items.forEach((it, i) => (s.board[30 + i] = { ...it }));
  assert.equal(G.fulfillOrder(s, 0, vip.expires + 1).reason, 'expired');
  const gone = G.expireOrders(s, vip.expires + 1);
  assert.equal(gone.length, 1);
  assert.equal(s.orders.length, 3);
  const id = s.orders[1].id;
  assert.ok(G.skipOrder(s, 1, T0));
  assert.ok(!s.orders.some((o) => o.id === id));
  assert.equal(s.orders.length, 3);
});

test('şöhrət artdıqca müştərilər varlanır və sifariş səviyyəsi qalxır', () => {
  const poor = G.newGame(3, T0);
  const rich = G.newGame(3, T0);
  rich.level = 14;
  rich.unlocked = [...G.CHAIN_ORDER];
  const kinds = (s) => Array.from({ length: 200 }, () => G.makeOrder(s, T0).kind);
  assert.ok(kinds(poor).every((k) => k === 'student' || k === 'neighbor'));
  const rk = kinds(rich);
  assert.ok(rk.includes('collector') && rk.includes('restaurant'));
  assert.equal(G.levelCap(poor), 3);
  assert.equal(G.levelCap(rich), 5);
  const avg = (s) => Array.from({ length: 100 }, () => G.makeOrder(s, T0).coins).reduce((a, b) => a + b) / 100;
  assert.ok(avg(rich) > avg(poor) * 5);
});

test('dükan: zəncir mərhələ ilə açılır, təkmilləşdirmə qiyməti artır', () => {
  const s = G.newGame(1, T0);
  s.coins = 10_000;
  assert.equal(G.buyChain(s, 'tulip').reason, 'stage');
  s.stage = 2;
  assert.ok(G.buyChain(s, 'tulip').ok);
  assert.ok(genIdx(s, 'tulip') >= 0);
  assert.equal(G.buyChain(s, 'tulip').reason, 'owned');
  const p0 = G.upgradePrice('storage', 0);
  assert.ok(G.buyUpgrade(s, 'storage').ok);
  assert.equal(G.maxEnergy(s), G.START_ENERGY + 5);
  assert.ok(G.upgradePrice('storage', 1) > p0);
  s.stage = 3;
  assert.ok(G.buyUpgrade(s, 'courier').ok);
  assert.equal(s.orders.length, 4);
});

test('bağ: dekor qoymaq, dəyişmək, gözəllik və bağın tamamlanması', () => {
  const s = G.newGame(1, T0);
  s.coins = 5000;
  const g = G.GARDENS[0];
  assert.equal(G.placeDecor(s, 1, 'seat', 'tapchan').reason, 'locked');
  assert.ok(G.placeDecor(s, 0, 'seat', 'bench').ok);
  assert.equal(G.placeDecor(s, 0, 'seat', 'bench').reason, 'placed');
  const b1 = G.beauty(s);
  assert.ok(G.placeDecor(s, 0, 'seat', 'swing').ok);
  assert.ok(G.beauty(s) > b1);
  const c = s.coins;
  assert.equal(G.decorPrice(s, 0, 'seat', 'bench'), 0);
  assert.ok(G.placeDecor(s, 0, 'seat', 'bench').ok);
  assert.equal(s.coins, c);
  for (const slot of g.slots) G.placeDecor(s, 0, slot.id, slot.opts[0].id);
  assert.ok(G.gardenDone(s, 0));
});

test('mərhələ: hədəf, mükafat, bağa köç', () => {
  const s = G.newGame(1, T0);
  assert.equal(G.claimStage(s).ok, s.sp.orders >= 2);
  s.sp.orders = 2;
  const c = s.coins;
  assert.ok(G.claimStage(s, T0).ok);
  assert.equal(s.stage, 2);
  assert.equal(s.coins, c + G.STAGES[0].reward.coins);
  assert.equal(s.sp.orders, 0);
  s.stage = 4;
  s.coins = 10_000;
  s.sp.blooms.rose = 2;
  assert.ok(!G.stageReady(s));
  for (const slot of G.GARDENS[0].slots) G.placeDecor(s, 0, slot.id, slot.opts[0].id);
  assert.ok(G.stageReady(s));
  const r = G.claimStage(s, T0);
  assert.ok(r.moved);
  assert.equal(s.garden, 1);
});

test('20 hekayə mərhələsi, sonra limitsiz', () => {
  assert.equal(G.STAGES.length, G.STORY_STAGES);
  for (const st of G.STAGES) for (const goal of st.goals) assert.ok(!G.goalText(goal).includes('?'));
  const a = G.stageDef(21);
  assert.ok(a.endless && a.goals.length === 2);
  assert.deepEqual(G.stageDef(33), G.stageDef(33));
  assert.ok(G.stageDef(25).festival);
  assert.ok(G.stageDef(40).reward.coins > G.stageDef(22).reward.coins);
});

test('mövsümlər real tarixə görə', () => {
  assert.equal(G.seasonOf(Date.UTC(2026, 2, 21)).id, 'novruz');
  assert.equal(G.seasonOf(Date.UTC(2027, 0, 3)).id, 'newyear');
  assert.equal(G.seasonOf(Date.UTC(2026, 11, 20)).id, 'newyear');
  assert.equal(G.seasonOf(Date.UTC(2026, 4, 10)), null);
});

test('mükafatlı reklam gündə 3 dəfə', () => {
  const s = G.newGame(1, T0);
  for (let i = 0; i < 3; i++) assert.ok(G.rewardAd(s, T0));
  assert.equal(G.rewardAd(s, T0), false);
  assert.ok(G.rewardAd(s, T0 + 86_400_000));
});

test('saxla və yüklə (v1 faylı qəbul olunmur)', () => {
  const s = G.newGame(7, T0);
  assert.deepEqual(G.deserialize(G.serialize(s)), s);
  assert.equal(G.deserialize('zibil'), null);
  assert.equal(G.deserialize(JSON.stringify({ ...s, v: 1 })), null);
});

test('dekor şəkilləri və bağ fonları mövcuddur', async () => {
  const { existsSync } = await import('node:fs');
  const root = new URL('../assets/', import.meta.url).pathname;
  for (const g of G.GARDENS) {
    assert.ok(existsSync(`${root}bg/${g.bg}.webp`), g.bg);
    for (const slot of g.slots) for (const o of slot.opts) assert.ok(existsSync(`${root}decor/${o.id}.webp`), o.id);
  }
});

test('balans: bot 20 mərhələni ilişmədən keçir, temp mişar dişi kimidir', () => {
  for (const seed of [1, 2, 3, 4]) {
    const r = simulate(seed, { maxStage: 26 });
    assert.equal(r.stuck, 0, `seed ${seed}: ilişdi`);
    assert.ok(r.stage > 26, `seed ${seed}: mərhələ ${r.stage}`);
    const story = r.stages.filter((x) => x.stage <= 20);
    const firstGarden = story.slice(0, 4).reduce((a, x) => a + x.taps, 0);
    const total = story.reduce((a, x) => a + x.taps, 0);
    // İlk bağ tez bitməlidir (birinci gün), hekayə isə çox tez bitməsin.
    assert.ok(firstGarden <= 450, `seed ${seed}: ilk bağ ${firstGarden} toxunuş`);
    assert.ok(total >= 2000 && total <= 6000, `seed ${seed}: hekayə ${total} toxunuş`);
    // Heç bir mərhələ 1200 toxunuşdan (~10 saat enerji) uzun olmasın.
    for (const x of r.stages) assert.ok(x.taps <= 1200, `seed ${seed}: mərhələ ${x.stage} ${x.taps} toxunuş`);
  }
});
