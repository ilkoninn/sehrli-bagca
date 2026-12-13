import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../logic.js';
import * as V2 from '../../v2/logic.js';
const now = Date.UTC(2026,11,13,12);
test('v2 save migrasiyası irəliləyişi saxlayır', () => {
 const old = V2.newGame(42,now); old.coins=987; old.stage=7;
 const s=G.deserialize(V2.serialize(old));
 assert.equal(s.v,3); assert.equal(s.coins,987); assert.equal(s.stage,7);
 for (const key of Object.keys(old).filter(k=>k!=='v')) assert.deepEqual(s[key],old[key]);
 assert.deepEqual(G.deserialize(G.serialize(s)),s);
});
test('gündəlik mükafat təkrar və geri tarixdə verilmir, streak davam edir və sıfırlanır',()=>{
 const s=G.newGame(1,now); const coins=s.coins;
 assert.equal(G.claimDaily(s,now).coins,25);
 assert.equal(s.coins,coins+25);
 assert.equal(G.claimDaily(s,now+1000).ok,false);
 assert.equal(G.claimDaily(s,now-86400000).ok,false);
 assert.equal(G.claimDaily(s,now+86400000).coins,30);
 assert.equal(G.claimDaily(s,now+3*86400000).coins,25);
 for(let i=4;i<=10;i++) G.claimDaily(s,now+i*86400000);
 assert.equal(s.daily.streak,1);
});
