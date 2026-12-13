import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PEOPLE, appearance, portrait } from '../portraits.js';
import * as G from '../logic.js';
import * as V3 from '../v3/logic.js';
test('v3 save bütün irəliləyişlə dəyişmədən açılır', () => {
  const s = V3.newGame(42, 1780000000000);
  s.coins = 1234; s.decor.heyet = {light:'lantern'};
  assert.deepEqual(G.deserialize(V3.serialize(s)), s);
});
test('ad-cins uyğunluğu və sifarişdən asılı olmayan sabit portretlər', () => {
  assert.equal(appearance({name:'Murad'}).gender, 'kişi');
  assert.equal(appearance({name:'Leyla'}).gender, 'qadın');
  for (const p of PEOPLE) {
    assert.equal(portrait({...p,id:1}), portrait({...p,id:999}));
  }
  assert.equal(new Set(PEOPLE.map(p=>portrait(p))).size, PEOPLE.length);
});
