import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../logic.js';
import { simulate } from './sim.js';

const T0 = Date.UTC(2026, 11, 13, 12, 0, 0);
const genIdx = (s, g = 'rose') => s.board.findIndex((it) => it && it.g === g);

test('yeni oyun: kisə, 3 sifariş, 30 enerji', () => {
  const s = G.newGame(1, T0);
  assert.ok(genIdx(s) >= 0);
  assert.equal(s.orders.length, 3);
  assert.equal(s.energy, 30);
  for (const o of s.orders) for (const it of o.items) assert.equal(it.c, 'rose');
});

test('kisəyə toxunmaq enerji yeyir və toxum verir', () => {
  const s = G.newGame(1, T0);
  const r = G.tapGenerator(s, genIdx(s), T0);
  assert.ok(r.ok);
  assert.deepEqual(s.board[r.spot], { c: 'rose', l: 1 });
  assert.equal(s.energy, 29);
});

test('enerji bitəndə toxunmaq olmur, 60 san sonra 1 gəlir', () => {
  const s = G.newGame(1, T0);
  s.energy = 0;
  s.energyTs = T0;
  assert.equal(G.tapGenerator(s, genIdx(s), T0).reason, 'no-energy');
  assert.ok(G.tapGenerator(s, genIdx(s), T0 + G.ENERGY_REGEN_MS).ok);
  assert.equal(s.energy, 0);
});

test('enerji maksimumdan çox dolmur, oflayn yenilənir', () => {
  const s = G.newGame(1, T0);
  s.energy = 5;
  s.energyTs = T0;
  G.regenEnergy(s, T0 + 10 * G.ENERGY_REGEN_MS + 500);
  assert.equal(s.energy, 15);
  G.regenEnergy(s, T0 + 999 * G.ENERGY_REGEN_MS);
  assert.equal(s.energy, s.maxEnergy);
});

test('merge: eyni iki əşya bir üst səviyyə olur', () => {
  const s = G.newGame(1, T0);
  assert.equal(G.moveItem(s, 0, 1), 'merge');
  assert.deepEqual(s.board[1], { c: 'rose', l: 2 });
  assert.equal(s.board[0], null);
  assert.equal(G.moveItem(s, 1, 2), 'merge');
  assert.deepEqual(s.board[2], { c: 'rose', l: 3 });
});

test('fərqli əşyalar yerini dəyişir, boş xanaya köçür, max səviyyə birləşmir', () => {
  const s = G.newGame(1, T0);
  s.board[3] = { c: 'tulip', l: 2 };
  assert.equal(G.moveItem(s, 2, 3), 'swap');
  assert.deepEqual(s.board[2], { c: 'tulip', l: 2 });
  assert.equal(G.moveItem(s, 2, 10), 'move');
  s.board[4] = { c: 'rose', l: 5 };
  s.board[5] = { c: 'rose', l: 5 };
  assert.equal(G.moveItem(s, 4, 5), 'swap');
  s.board[6] = { g: 'tulip' };
  s.board[7] = { g: 'tulip' };
  assert.equal(G.moveItem(s, 6, 7), 'swap');
});

test('sifariş: əşyalar götürülür, pul və XP verilir, yeni sifariş gəlir', () => {
  const s = G.newGame(1, T0);
  const order = s.orders[0];
  s.board.fill(null);
  assert.equal(G.findOrderCells(s, order), null);
  order.items.forEach((it, i) => (s.board[i] = { ...it }));
  const r = G.fulfillOrder(s, 0);
  assert.ok(r.ok);
  assert.equal(s.coins, order.coins);
  assert.equal(s.orders.length, 3);
  assert.ok(!s.orders.some((o) => o.id === order.id));
  assert.ok(order.items.every((_, i) => s.board[i] === null));
});

test('səviyyə qalxır, enerji və pul hədiyyəsi', () => {
  const s = G.newGame(1, T0);
  const ups = G.addXp(s, G.xpNeeded(1));
  assert.deepEqual(ups, [2]);
  assert.equal(s.energy, 40);
  assert.equal(s.coins, 10);
});

test('dükan: lalə kisəsi alınır, sifarişlərə lalə düşə bilir', () => {
  const s = G.newGame(1, T0);
  assert.equal(G.buy(s, 'tulip').reason, 'coins');
  s.coins = 100;
  assert.ok(G.buy(s, 'tulip').ok);
  assert.equal(s.coins, 40);
  assert.ok(genIdx(s, 'tulip') >= 0);
  assert.equal(G.buy(s, 'tulip').reason, 'owned');
  assert.ok(s.unlocked.includes('tulip'));
  s.coins = 1000;
  assert.equal(G.buy(s, 'daisy').reason, 'level');
  assert.ok(G.buy(s, 'courier').reason === 'level');
  s.level = 3;
  assert.ok(G.buy(s, 'courier').ok);
  assert.equal(s.orders.length, 4);
});

test('satış və bağ bərpası', () => {
  const s = G.newGame(1, T0);
  assert.equal(G.sellItem(s, 2), 2);
  assert.equal(G.sellItem(s, genIdx(s)), 0);
  s.coins = 120;
  assert.ok(G.restore(s, 'path').ok);
  assert.equal(G.gardenProgress(s), 25);
});

test('mükafatlı reklam gündə 3 dəfə', () => {
  const s = G.newGame(1, T0);
  for (let i = 0; i < 3; i++) assert.ok(G.rewardAd(s, T0));
  assert.equal(G.rewardAd(s, T0), false);
  assert.ok(G.rewardAd(s, T0 + 86_400_000));
});

test('saxla və yüklə', () => {
  const s = G.newGame(7, T0);
  const back = G.deserialize(G.serialize(s));
  assert.deepEqual(back, s);
  assert.equal(G.deserialize('zibil'), null);
});

test('balans: bot oyunçu hədəf aralığında irəliləyir', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const r = simulate(seed, 600);
    // İlk səviyyə tez gəlməlidir (öyrətmə hissi).
    assert.ok(r.tapsToLevel[2] <= 30, `seed ${seed}: sev.2 ${r.tapsToLevel[2]} toxunuş`);
    // Lalə kisəsi ilk ~100 toxunuşda alınmalıdır.
    assert.ok(r.bought.tulip && r.bought.tulip <= 120, `seed ${seed}: lalə ${r.bought.tulip}`);
    // 600 toxunuşda (~10 saat enerji) ən az 5-ci səviyyə, amma oyun çox tez bitməsin.
    assert.ok(r.level >= 5 && r.level <= 14, `seed ${seed}: səviyyə ${r.level}`);
    assert.equal(r.stuck, 0, `seed ${seed}: lövhə ilişdi`);
  }
});
