// Sehrli Bağça v4: ekranlar, toxunma və effektlər (məntiq logic.js-dədir).
import * as G from './logic.js';
import { portrait } from './portraits.js';
import * as FX from './fx.js';
import { renderScene, dropIn } from './scene.js';

const $ = (id) => document.getElementById(id);
const PROFILES_KEY = 'sb2-profiles';
const LAST_KEY = 'sb2-last';
const V1_KEY = 'sehrli-bagca-v1';
const saveKey = (id) => `sb2-save-${id}`;

const EMOJI = { rose: '🌹', tulip: '🌷', daisy: '🌼', lily: '🪷', orchid: '🌸', magic: '💠' };
const itemSrc = (it) => (it.g ? `assets/items/bag_${it.g}.webp` : `assets/items/${it.c}_${it.l}.webp`);
const itemImg = (it, cls = '') => `<img class="${cls}" src="${itemSrc(it)}" alt="${G.itemName(it)}" draggable="false" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${EMOJI[it.g || it.c]}'}))">`;
const COIN = 'assets/items/coin.webp';
const coinIcon = `<img class="coin-icon" src="${COIN}" alt="sikkə">`;

let profileId = null;
let state = null;
let selected = -1;
let skipArm = -1;
const fresh = new Set();

// ---------- Profillər (yalnız bu cihazda) ----------
const readProfiles = () => {
  try {
    return JSON.parse(localStorage.getItem(PROFILES_KEY) || '[]');
  } catch {
    return [];
  }
};
const writeProfiles = (list) => localStorage.setItem(PROFILES_KEY, JSON.stringify(list));
const loadSave = (id) => {
  const raw = localStorage.getItem(saveKey(id)) || '';
  const loaded = G.deserialize(raw);
  if (loaded && JSON.parse(raw).v === 2 && !localStorage.getItem(`sb2-backup-${id}`)) {
    localStorage.setItem(`sb2-backup-${id}`, raw);
  }
  return loaded;
};

function save() {
  if (!state || !profileId) return;
  localStorage.setItem(saveKey(profileId), G.serialize(state));
  const list = readProfiles();
  const p = list.find((x) => x.id === profileId);
  if (p) {
    p.ts = Date.now();
    p.stage = state.stage;
    writeProfiles(list);
  }
}

function toast(text, ms = 1700) {
  const t = $('toast');
  t.innerHTML = text;
  t.classList.remove('hidden');
  t.animate([{ transform: 'translateX(-50%) scale(.8)', opacity: 0 }, { transform: 'translateX(-50%) scale(1)', opacity: 1 }], { duration: 180 });
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.add('hidden'), ms);
}

const buzz = (ms = 15) => navigator.vibrate && navigator.vibrate(ms);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- Giriş ekranı ----------
function demoState() {
  // Yeni oyunçu üçün: nənənin həyəti, bir neçə dekorla (necə olacağını göstərir).
  const s = G.newGame(1);
  s.decor.heyet = { seat: 'bench', focus: 'rose_arch', light: 'lantern', beds: 'pots' };
  return s;
}

function showLogin() {
  const list = readProfiles().sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const last = list.find((p) => p.id === localStorage.getItem(LAST_KEY)) || list[0];
  const lastState = last && loadSave(last.id);
  const st = lastState || demoState();
  renderScene($('loginScene'), st, st.garden);
  $('profiles').innerHTML = list
    .slice(0, 4)
    .map((p) => {
      const s = loadSave(p.id);
      const where = s ? `${G.GARDENS[s.garden].name} · mərhələ ${s.stage}` : 'yeni';
      return `<button class="btn profile" data-id="${esc(p.id)}"><b>${p.guest ? '🙂' : '🌷'} ${esc(p.name)}</b><small>${where}</small></button>`;
    })
    .join('');
  $('login').classList.remove('hidden');
  $('app').classList.add('hidden');
}

function startProfile(id) {
  profileId = id;
  localStorage.setItem(LAST_KEY, id);
  const p = readProfiles().find((x) => x.id === id);
  state = loadSave(id);
  let gift = false;
  if (!state) {
    state = G.newGame(Date.now(), Date.now(), { name: p?.name || 'Qonaq', guest: !!p?.guest });
    // v1-də oynayıbsa, kiçik hədiyyə.
    if (localStorage.getItem(V1_KEY) && !localStorage.getItem('sb2-v1gift')) {
      state.coins += 100;
      localStorage.setItem('sb2-v1gift', '1');
      gift = true;
    }
  }
  if (new URLSearchParams(location.search).has('test')) {
    // Test rejimi: bütün bağlar açıq, yüksək səviyyə, bütün zəncirlər və təkmilləşdirmələr açıq.
    state.coins = Math.max(state.coins, 999999);
    state.energy = Math.max(state.energy, 999);
    state.level = Math.max(state.level, 30);
    state.garden = G.GARDENS.length - 1;
    state.unlocked = [...G.CHAIN_ORDER];
    for (const k of Object.keys(state.upg)) state.upg[k] = Math.max(state.upg[k], 3);
  }
  FX.setSound(state.settings.sound);
  selected = -1;
  FX.iris(() => {
    $('login').classList.add('hidden');
    $('app').classList.remove('hidden');
    renderStrip();
    update();
    if (state.stats.taps === 0 && state.stage === 1) setTimeout(showStory, 500);
    if (gift) setTimeout(() => toast(`🎁 v1-də oynadığın üçün +100 ${coinIcon}`), 1600);
  });
}

$('loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  FX.unlockAudio();
  const name = $('nameInput').value.trim().slice(0, 16);
  if (!name) {
    $('nameInput').focus();
    FX.squash($('nameInput'));
    return;
  }
  const list = readProfiles();
  let p = list.find((x) => !x.guest && x.name.toLowerCase() === name.toLowerCase());
  if (!p) {
    p = { id: `p${Date.now().toString(36)}`, name, guest: false, ts: Date.now() };
    list.push(p);
    writeProfiles(list);
  }
  startProfile(p.id);
});

$('guestBtn').onclick = () => {
  FX.unlockAudio();
  const list = readProfiles();
  if (!list.find((x) => x.id === 'guest')) {
    list.push({ id: 'guest', name: 'Qonaq', guest: true, ts: Date.now() });
    writeProfiles(list);
  }
  startProfile('guest');
};

$('profiles').addEventListener('click', (e) => {
  const b = e.target.closest('[data-id]');
  if (!b) return;
  FX.unlockAudio();
  startProfile(b.dataset.id);
});

// ---------- Oyun ekranı ----------
function renderTop() {
  G.regenEnergy(state);
  $('level').textContent = state.level;
  $('xpbar').style.width = `${Math.min(100, (state.xp / G.xpNeeded(state.level)) * 100)}%`;
  $('energy').textContent = state.energy;
  FX.countTo($('coins'), state.coins);
  const ms = G.msToNextEnergy(state);
  $('energyTimer').textContent = ms ? `${Math.ceil(ms / 1000)}s` : '';
  $('energyPill').classList.toggle('empty', state.energy === 0);
}

function renderStrip() {
  const g = G.GARDENS[state.garden];
  renderScene($('stripScene'), state, state.garden, { small: true });
  $('stripName').textContent = `${g.name} · ${G.gardenFilled(state, state.garden)}/${g.slots.length}`;
  renderStagePill();
  const season = G.seasonOf(Date.now());
  const fest = G.stageDef(state.stage).festival;
  $('season').classList.toggle('hidden', !season && !fest);
  if (season) $('season').textContent = `${season.icon} ${season.name}: bayram sifarişləri`;
  else if (fest) $('season').textContent = '🎉 Bayram mərhələsi';
}

function renderStagePill() {
  const def = G.stageDef(state.stage);
  const done = def.goals.filter((g) => {
    const [c, n] = G.goalProgress(state, g);
    return c >= n;
  }).length;
  const ready = G.stageReady(state);
  const pill = $('stagePill');
  pill.classList.toggle('ready', ready);
  pill.innerHTML = ready ? `🎁 Mərhələ ${state.stage}: mükafatı al!` : `📜 ${state.stage}. ${esc(def.title)} · ${done}/${def.goals.length}`;
}

function timeLeft(o) {
  const s = Math.max(0, Math.ceil((o.expires - Date.now()) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function renderOrders() {
  $('orders').innerHTML = state.orders
    .map((o, i) => {
      const cells = G.findOrderCells(state, o);
      const used = new Set();
      const cust = G.CUSTOMERS[o.kind];
      const need = o.items
        .map((it) => {
          const k = state.board.findIndex((b, j) => b && !used.has(j) && !b.g && b.c === it.c && b.l === it.l);
          if (k >= 0) used.add(k);
          return `<span class="${k >= 0 ? 'have' : ''}" style="background:${G.CHAINS[it.c].color}">${itemImg(it)}</span>`;
        })
        .join('');
      return `<div class="order k-${o.kind}${cells ? ' can' : ''}" data-oid="${o.id}">
        ${portrait(o)}<div class="bubble"><div class="who"><span>${esc(o.name)} <small>${cust.name}</small></span>${o.expires ? `<em class="timer" data-exp="${o.expires}">${timeLeft(o)}</em>` : ''}<button class="skip${skipArm === o.id ? ' armed' : ''}" data-skip="${i}" aria-label="Rədd et">✕</button></div>
        <div class="msg">${cust.special ? `<b>${cust.name}</b> · ` : ''}${esc(o.msg)}</div>
        <div class="order-bottom"><div class="need">${need}</div>
        <button data-order="${i}" class="send ${cells ? 'ready' : ''}"><img src="${COIN}" alt="">${o.coins} <small>${cells ? "Göndər" : "Hazırla"}</small></button></div></div>
      </div>`;
    })
    .join('');
}

function renderBoard() {
  const hint = state.stats.taps < 3 && state.stage === 1;
  $('board').innerHTML = state.board
    .map((it, i) => {
      if (!it) return `<div class="cell" data-i="${i}"></div>`;
      const cls = ['cell'];
      if (it.g) cls.push('gen');
      if (it.g && hint) cls.push('hint');
      if (!it.g && it.l >= G.MAX_LEVEL) cls.push('max');
      if (i === selected) cls.push('sel');
      if (fresh.has(i)) cls.push('pop');
      const chain = G.CHAINS[it.g || it.c];
      const style = it.g ? '' : `style="--cc:${chain.color}"`;
      const lv = it.g ? '' : `<span class="lv">${it.l}</span>`;
      return `<div class="${cls.join(' ')}" data-i="${i}" ${style}>${lv}${itemImg(it, 'it')}</div>`;
    })
    .join('');
  fresh.clear();
}

function renderInfo() {
  const info = $('info');
  const it = state.board[selected];
  if (!it) {
    if (state.energy < 1) info.innerHTML = 'Enerji bitdi ⚡ Bir az gözlə və ya <b>📺 Enerji</b> düyməsinə bas.';
    else if (state.stats.taps < 3) info.innerHTML = '👆 Toxum kisəsinə toxun, sonra eyni iki toxumu bir-birinin üstünə sürüşdür.';
    else if (G.stageReady(state)) info.innerHTML = '🎁 Mərhələ tamamdır! Yuxarıdakı düyməyə bas.';
    else info.innerHTML = 'Sifarişlərə bax: ✓ olan çiçək hazırdır. Pulla <b>🏡 Bağ</b>ı bəzə.';
    return;
  }
  if (it.g) {
    info.innerHTML = `<span><b>${G.itemName(it)}</b>: toxun, ⚡${G.CHAINS[it.g].cost} ilə toxum ver.</span>`;
    return;
  }
  const next = it.l < G.MAX_LEVEL ? `→ ${itemImg({ c: it.c, l: it.l + 1 }, 'mini')}` : '✨ ən yüksək';
  info.innerHTML = `<span class="iname"><b>${G.itemName(it)}</b> ${next}</span>
    <button id="sellBtn">Sat +${G.itemValue(it)} ${coinIcon}</button>`;
  $('sellBtn').onclick = () => {
    const cell = document.querySelector(`.cell[data-i="${selected}"]`);
    const v = G.sellItem(state, selected);
    FX.fly(cell, $('coinPill'), COIN, 3, () => FX.sfx.coin());
    selected = -1;
    update();
    FX.floatText($('coinPill'), `+${v}`, '#ffe27a');
  };
}

function update() {
  renderTop();
  renderOrders();
  renderBoard();
  renderInfo();
  renderStagePill();
  renderTutorial();
  $("dailyBtn").classList.toggle("claimed", !G.dailyAvailable(state));
  save();
}

// ---------- Hərəkətlər ----------
const cellEl = (i) => document.querySelector(`.cell[data-i="${i}"]`);

function onTapCell(i) {
  const it = state.board[i];
  if (it && it.g) {
    const r = G.tapGenerator(state, i);
    if (r.ok) {
      fresh.add(r.spot);
      buzz(8);
      FX.sfx.tap();
      selected = i;
      update();
      FX.squash(cellEl(i));
      FX.hop(cellEl(i), cellEl(r.spot));
      if (r.lucky) FX.floatText(cellEl(r.spot), '🍀', '#fff');
      return;
    }
    FX.sfx.error();
    if (r.reason === 'no-energy') {
      toast('Enerji bitdi ⚡');
      offerAd();
    } else if (r.reason === 'board-full') toast('Lövhədə yer yoxdur: bir şey sat və ya birləşdir');
    selected = i;
  } else {
    selected = it ? i : -1;
    if (it) FX.sfx.pop();
  }
  update();
}

function onDrop(from, to) {
  const res = G.moveItem(state, from, to);
  if (res === 'merge') {
    fresh.add(to);
    buzz(25);
    const it = state.board[to];
    selected = to;
    update();
    const el = cellEl(to);
    FX.burst(el, [G.CHAINS[it.c].color, '#8fd16a', '#fff3a8']);
    FX.sfx.merge(it.l);
    if (it.l === G.MAX_LEVEL) {
      FX.ring(el);
      FX.sfx.bloom();
      toast(`${itemImg(it, 'tmini')} ${G.itemName(it)} çiçək açdı!`);
    }
    return;
  }
  if (res === 'swap') {
    const a = state.board[from];
    const b = state.board[to];
    if (a && b && !a.g && !b.g && a.c === b.c && a.l === b.l && a.l >= G.MAX_LEVEL) toast('Ən yüksək səviyyə: daha birləşmir');
  }
  selected = res === 'none' ? selected : to;
  update();
}

function onOrder(i) {
  const o = state.orders[i];
  const card = document.querySelector(`.order[data-oid="${o.id}"]`);
  const r = G.fulfillOrder(state, i);
  if (!r.ok) {
    FX.sfx.error();
    FX.squash(card);
    toast(r.reason === 'expired' ? 'Gecikdin, müştəri getdi 😔' : `${esc(o.name)} gözləyir: çiçəklər hələ hazır deyil`);
    return;
  }
  r.cells.forEach((c) => FX.burst(cellEl(c), ['#fff3a8', '#ffd54f'], 6));
  buzz(40);
  const special = G.CUSTOMERS[o.kind].special;
  FX.fly(card, $('coinPill'), COIN, special ? 10 : 6, () => FX.sfx.coin());
  FX.floatText(card, `+${r.coins} sikkə  +${r.xp} ⭐`, '#fff');
  if (special) FX.confetti(30);
  selected = -1;
  setTimeout(() => {
    update();
    renderStrip();
    if (r.levelUps.length) {
      FX.sfx.levelup();
      FX.ring($('lvlPill'), '#9be7ff');
      FX.fly($('lvlPill'), $('coinPill'), COIN, 6, () => FX.sfx.coin());
      toast(`⭐ Şöhrət ${state.level}! +10⚡ +${5 * state.level}${coinIcon}<br><small>Daha varlı müştərilər gəlir</small>`, 2400);
    }
  }, 60);
}

// ---------- Sürüşdürmə ----------
let drag = null;
const board = $('board');
const ghost = $('ghost');

function cellAt(x, y) {
  const el = document.elementFromPoint(x, y);
  const cell = el && el.closest('.cell');
  return cell ? Number(cell.dataset.i) : -1;
}

board.addEventListener('pointerdown', (e) => {
  FX.unlockAudio();
  const cell = e.target.closest('.cell');
  if (!cell) return;
  drag = { from: Number(cell.dataset.i), x: e.clientX, y: e.clientY, moving: false, over: -1 };
  board.setPointerCapture(e.pointerId);
});

board.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const it = state.board[drag.from];
  if (!it) return;
  if (!drag.moving && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) {
    drag.moving = true;
    ghost.innerHTML = itemImg(it);
    ghost.classList.remove('hidden');
    cellEl(drag.from)?.classList.add('dragging');
  }
  if (drag.moving) {
    ghost.style.transform = `translate3d(${e.clientX - 32}px, ${e.clientY - 40}px, 0) scale(1.1)`;
    const over = cellAt(e.clientX, e.clientY);
    if (over !== drag.over) {
      board.querySelector('.target')?.classList.remove('target', 'match');
      if (over >= 0 && over !== drag.from) {
        const b = state.board[over];
        const match = b && !b.g && !it.g && b.c === it.c && b.l === it.l && it.l < G.MAX_LEVEL;
        cellEl(over)?.classList.add('target', ...(match ? ['match'] : []));
      }
      drag.over = over;
    }
  }
});

function endDrag(e) {
  if (!drag) return;
  const d = drag;
  drag = null;
  ghost.classList.add('hidden');
  if (d.moving) {
    const to = cellAt(e.clientX, e.clientY);
    if (to >= 0 && to !== d.from) onDrop(d.from, to);
    else update();
  } else onTapCell(d.from);
}
board.addEventListener('pointerup', endDrag);
board.addEventListener('pointercancel', () => {
  drag = null;
  ghost.classList.add('hidden');
  update();
});

$('orders').addEventListener('click', (e) => {
  FX.unlockAudio();
  const sk = e.target.closest('[data-skip]');
  if (sk) {
    const i = Number(sk.dataset.skip);
    const o = state.orders[i];
    if (skipArm === o.id) {
      skipArm = -1;
      const card = sk.closest('.order');
      card.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-30px)', opacity: 0 }], { duration: 220 }).onfinish = () => {
        G.skipOrder(state, i);
        update();
      };
    } else {
      skipArm = o.id;
      toast('Rədd etmək üçün ✕-a bir də bas');
      renderOrders();
      setTimeout(() => {
        if (skipArm === o.id) {
          skipArm = -1;
          renderOrders();
        }
      }, 2500);
    }
    return;
  }
  const b = e.target.closest('button[data-order]');
  if (b) onOrder(Number(b.dataset.order));
});

// ---------- Panellər ----------
let sheetClosing = false;
let sheetAnims = [];
function openSheet(title, html, bind) {
  $('sheetTitle').innerHTML = title;
  $('sheetContent').innerHTML = html;
  const sh = $('sheet');
  const body = sh.querySelector('.sheet-body');
  const wasOpen = !sh.classList.contains('hidden') && !sheetClosing;
  sheetAnims.forEach((a) => a.cancel());
  sheetAnims = [];
  sheetClosing = false;
  sh.classList.remove('hidden');
  body.style.transform = '';
  sh.style.background = '';
  if (!wasOpen) {
    body.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 340, easing: 'cubic-bezier(.22,1,.36,1)' });
    sh.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
  }
  bind?.();
}
// Panel aşağı sürüşərək, hamar animasiya ilə bağlanır (from: cari yerdəyişmə, px).
function closeSheet(from = 0) {
  const sh = $('sheet');
  if (sh.classList.contains('hidden') || sheetClosing) return;
  const body = sh.querySelector('.sheet-body');
  sheetClosing = true;
  const dur = Math.max(180, Math.min(300, 300 - from * 0.2));
  const a = body.animate([{ transform: `translateY(${from}px)` }, { transform: 'translateY(105%)' }], { duration: dur, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' });
  const b = sh.animate([{ opacity: from ? Math.max(0.2, 1 - from / 500) : 1 }, { opacity: 0 }], { duration: dur, easing: 'linear', fill: 'forwards' });
  sheetAnims = [a, b];
  a.onfinish = () => {
    if (!sheetClosing) return;
    sheetClosing = false;
    sh.classList.add('hidden');
    sheetAnims.forEach((x) => x.cancel());
    sheetAnims = [];
    body.style.transform = '';
    sh.style.background = '';
  };
}
$('sheet').addEventListener('click', (e) => e.target.id === 'sheet' && closeSheet());

function showShop() {
  const chains = G.CHAIN_ORDER.filter((c) => c !== 'rose')
    .map((c) => {
      const ch = G.CHAINS[c];
      const owned = state.unlocked.includes(c);
      const locked = state.stage < ch.stage;
      const label = owned ? 'Var ✓' : locked ? `Mərhələ ${ch.stage}` : `${ch.price} ${coinIcon}`;
      const dis = owned || locked || state.coins < ch.price ? 'disabled' : '';
      const desc = `Dəyər ×${ch.mult}${ch.cost > 1 ? `, toxunuş ⚡${ch.cost}` : ''}`;
      return `<div class="row${locked ? ' locked' : ''}"><div class="ic">${itemImg({ g: c })}</div><div class="tx"><b>${ch.name} kisəsi</b>${desc}</div>
        <button data-chain="${c}" ${dis}>${label}</button></div>`;
    })
    .join('');
  const ups = Object.entries(G.UPGRADES)
    .map(([id, u]) => {
      const lvl = state.upg[id];
      const max = lvl >= u.max;
      const locked = state.stage < u.stage;
      const price = G.upgradePrice(id, lvl);
      const label = max ? 'Maks.' : locked ? `Mərhələ ${u.stage}` : `${price} ${coinIcon}`;
      const dis = max || locked || state.coins < price ? 'disabled' : '';
      return `<div class="row${locked ? ' locked' : ''}"><div class="ic">${u.icon}</div><div class="tx"><b>${u.name} <small>${lvl}/${u.max}</small></b>${u.desc}</div>
        <button data-up="${id}" ${dis}>${label}</button></div>`;
    })
    .join('');
  openSheet('🏪 Gül dükanı', `<h3>Toxum kisələri</h3>${chains}<h3>Təkmilləşdirmələr</h3>${ups}`, () => {
    $('sheetContent').querySelectorAll('[data-chain]').forEach((b) => {
      b.onclick = () => {
        const r = G.buyChain(state, b.dataset.chain);
        if (r.ok) {
          FX.sfx.levelup();
          closeSheet();
          fresh.add(r.spot);
          update();
          FX.ring(cellEl(r.spot), '#ffd54f');
          toast(`${G.CHAINS[b.dataset.chain].name} kisəsi lövhədə! 🎉`);
          renderStrip();
          return;
        }
        if (r.reason === 'board-full') toast('Kisə üçün lövhədə yer aç');
        FX.sfx.error();
      };
    });
    $('sheetContent').querySelectorAll('[data-up]').forEach((b) => {
      b.onclick = () => {
        if (G.buyUpgrade(state, b.dataset.up).ok) {
          FX.sfx.place();
          toast('Təkmilləşdi! ✨');
        }
        update();
        renderStrip();
        showShop();
      };
    });
  });
}

// ---------- Bağ görünüşü ----------
let gvIndex = 0;
function openGarden(gi = state.garden) {
  gvIndex = gi;
  $('gardenView').classList.remove('hidden');
  renderGarden();
  FX.sfx.whoosh();
}

function renderGarden(dir = 0) {
  const g = G.GARDENS[gvIndex];
  const locked = gvIndex > state.garden;
  renderScene($('gvScene'), state, gvIndex, { slots: !locked, portrait: true });
  $('gvScene').classList.toggle('locked', locked);
  $('gvName').textContent = `${locked ? '🔒 ' : ''}${g.name}`;
  $('gvStats').textContent = locked
    ? 'Hələ bağlıdır'
    : `${G.gardenFilled(state, gvIndex)}/${g.slots.length} yer · Gözəllik ${G.beauty(state)} · Şöhrət ${G.prestige(state)}`;
  $('gvDots').innerHTML = G.GARDENS.map((_, i) => `<i class="${i === gvIndex ? 'on' : i > state.garden ? 'lock' : ''}"></i>`).join('');
  $('gvPrev').disabled = gvIndex === 0;
  $('gvNext').disabled = gvIndex >= G.GARDENS.length - 1;
  $('gvCoins').textContent = state.coins;
  const empty = g.slots.length - G.gardenFilled(state, gvIndex);
  $('gvHint').textContent = locked
    ? '🔒 Əvvəlki bağı tamamla və mərhələni bitir, bu bağ açılacaq.'
    : empty ? '✨ Parlayan "+" yerlərə toxun və dekor seç. Gözəllik şöhrəti, şöhrət isə qazancı artırır.' : '🌸 Bu bağ tamamdır! Dekora toxunub başqası ilə əvəz edə bilərsən.';
  if (dir) $('gvScene').animate([{ opacity: 0, transform: `translateX(${dir * 36}px) scale(.98)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' });
}

function gardenGo(step) {
  const n = gvIndex + step;
  if (n < 0 || n >= G.GARDENS.length) return;
  gvIndex = n;
  FX.sfx.whoosh();
  renderGarden(step);
}
$('gvPrev').onclick = () => gardenGo(-1);
$('gvNext').onclick = () => gardenGo(1);
// Bağlar arasında yana sürüşdürmə.
{
  const wrap = document.querySelector('.gv-wrap');
  let s = null;
  wrap.addEventListener('touchstart', (e) => { s = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  wrap.addEventListener('touchend', (e) => {
    if (!s) return;
    const dx = e.changedTouches[0].clientX - s.x;
    const dy = e.changedTouches[0].clientY - s.y;
    s = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) gardenGo(dx < 0 ? 1 : -1);
  });
}
$('gvClose').onclick = () => {
  $('gardenView').classList.add('hidden');
  renderStrip();
  update();
};
$('gvScene').addEventListener('click', (e) => {
  const b = e.target.closest('[data-slot]');
  if (b) showSlot(b.dataset.slot);
});

function showSlot(slotId) {
  const g = G.GARDENS[gvIndex];
  const slot = g.slots.find((x) => x.id === slotId);
  const cur = (state.decor[g.id] || {})[slotId];
  const rows = slot.opts
    .map((o) => {
      const price = G.decorPrice(state, gvIndex, slotId, o.id);
      const placed = cur === o.id;
      const label = placed ? 'Qoyulub ✓' : price === 0 ? 'Pulsuz' : `${price} ${coinIcon}`;
      const dis = placed || state.coins < price ? 'disabled' : '';
      return `<div class="row decor-row"><div class="ic big"><img src="assets/decor/${o.id}.webp" alt=""></div><div class="tx"><b>${o.name}</b>Gözəllik +${o.beauty}</div>
        <button data-opt="${o.id}" ${dis}>${label}</button></div>`;
    })
    .join('');
  openSheet(`${g.name}: ${slot.name}`, rows + '<p class="note">Bağ dizaynında hər yerin rolu var: sərhəd, cığır, oturacaq, su, fokus, işıq və canlılar.</p>', () => {
    $('sheetContent').querySelectorAll('[data-opt]').forEach((b) => {
      b.onclick = () => {
        const r = G.placeDecor(state, gvIndex, slotId, b.dataset.opt);
        if (!r.ok) {
          FX.sfx.error();
          return;
        }
        closeSheet();
        renderGarden();
        const d = dropIn($('gvScene'), slotId);
        setTimeout(() => {
          FX.sfx.place();
          FX.burst(d, ['#e8d3b0', '#cdb68f', '#fff'], 12);
          FX.floatText(d, `+${r.beauty} 🌸`, '#fff');
        }, 330);
        save();
        if (G.gardenDone(state, gvIndex)) {
          setTimeout(() => {
            FX.confetti(70);
            FX.sfx.levelup();
            toast(`🌸 ${g.name} tamamdır!`, 2200);
          }, 700);
        }
      };
    });
  });
}

// ---------- Mərhələ və hekayə ----------
function goalIcon(done) {
  return `<svg class="goal-icon" viewBox="0 0 24 24" role="img" aria-label="${done ? 'Tamamlandı' : 'Davam edir'}"><circle cx="12" cy="12" r="10" fill="${done ? '#41834d' : '#fff2cd'}" stroke="#729363" stroke-width="2"/>${done ? '<path d="m6 12 4 4 8-8" fill="none" stroke="white" stroke-width="2"/>' : '<path d="M12 6v6l4 2" fill="none" stroke="#8d7139" stroke-width="2"/>'}</svg>`;
}

function goalsHtml() {
  return G.stageDef(state.stage)
    .goals.map((g) => {
      const [c, n] = G.goalProgress(state, g);
      const ok = c >= n;
      const pct = Math.min(100, (c / n) * 100);
      return `<div class="goal${ok ? ' ok' : ''}"><span>${goalIcon(ok)} ${G.goalText(g)}</span><small>${Math.min(c, n)}/${n}</small><div class="gbar"><i style="width:${pct}%"></i></div></div>`;
    })
    .join('');
}

function showStory() {
  const def = G.stageDef(state.stage);
  const ready = G.stageReady(state);
  const rw = def.reward;
  const total = G.STORY_STAGES;
  const prog = state.stage <= total ? `<div class="stage-track">${Array.from({ length: total }, (_, i) => `<i class="${i + 1 < state.stage ? 'done' : i + 1 === state.stage ? 'cur' : ''}${(i + 1) % 4 === 0 ? ' gate' : ''}"></i>`).join('')}</div>` : '<p class="note">♾️ Limitsiz rejim</p>';
  openSheet(
    `📜 Mərhələ ${state.stage}: ${esc(def.title)}`,
    `${prog}<p class="story">${esc(def.story)}</p>${goalsHtml()}
     <div class="reward">Mükafat: <b>${rw.coins} ${coinIcon}</b> · <b>${rw.energy} ⚡</b>${def.move ? ' · <b>🚚 yeni bağ</b>' : ''}</div>
     <button class="btn primary wide" id="claimBtn" ${ready ? '' : 'disabled'}>${ready ? 'Mükafatı al 🎁' : 'Hədəfləri tamamla'}</button>`,
    () => {
      $('claimBtn').onclick = claim;
    },
  );
}

function claim() {
  const before = state.garden;
  const r = G.claimStage(state);
  if (!r.ok) return;
  closeSheet();
  FX.confetti(80);
  FX.sfx.levelup();
  FX.fly($('stagePill'), $('coinPill'), COIN, 10, () => FX.sfx.coin());
  toast(`🎉 Mərhələ ${r.stage - 1} tamam! +${r.reward.coins}${coinIcon} +${r.reward.energy}⚡`, 2400);
  update();
  if (r.moved) {
    setTimeout(() => {
      FX.sfx.whoosh();
      FX.iris(() => {
        renderStrip();
        openGarden(state.garden);
        toast(`🚚 Yeni bağ: ${G.GARDENS[state.garden].name}`, 2600);
      });
    }, 1400);
  } else {
    renderStrip();
    setTimeout(showStory, 1500);
  }
  if (state.stage === G.STORY_STAGES + 1 && before === G.GARDENS.length - 1) setTimeout(() => toast('♾️ Limitsiz rejim açıldı!', 2600), 3200);
}

function offerAd() {
  const left = G.adsLeft(state);
  openSheet(
    '📺 Pulsuz enerji',
    `<div class="row"><div class="ic"><img src="assets/items/energy.webp" alt=""></div><div class="tx"><b>+${G.AD_ENERGY} enerji</b>Qısa reklam (prototipdə əsl reklam yoxdur, 3 saniyəlik simulyasiya). Bu gün qalıb: ${left}</div>
      <button id="adGo" ${left ? '' : 'disabled'}>Bax</button></div>
     <p class="note">Hər ${G.regenMs(state) / 1000} saniyədə +1 ⚡. Maksimum: ${G.maxEnergy(state)}.</p>`,
    () => {
      const btn = $('adGo');
      if (!btn) return;
      btn.onclick = () => {
        let n = 3;
        btn.disabled = true;
        btn.textContent = `${n}...`;
        const t = setInterval(() => {
          if (--n > 0) {
            btn.textContent = `${n}...`;
            return;
          }
          clearInterval(t);
          G.rewardAd(state);
          closeSheet();
          FX.fly($('btnAd'), $('energyPill'), 'assets/items/energy.webp', 6, () => FX.sfx.pop());
          update();
        }, 1000);
      };
    },
  );
}

function showMenu() {
  const s = state.stats;
  openSheet(
    '⚙️ Menyu',
    `<p><b>${esc(state.player.name)}</b> · Sehrli Bağça v3</p>
     <p class="note">Toxunuş: ${s.taps} · Birləşmə: ${s.merges} · Sifariş: ${s.orders} · Xüsusi: ${s.specials} · Qazanc: ${s.earned} ${coinIcon}</p>
     <div class="row"><div class="ic">🔊</div><div class="tx"><b>Səs</b>Effekt səsləri</div><button id="sndBtn">${state.settings.sound ? 'Açıq' : 'Bağlı'}</button></div>
     <div class="row"><div class="ic">👤</div><div class="tx"><b>Oyunçunu dəyiş</b>Giriş ekranına qayıt</div><button id="outBtn">Çıx</button></div>
     <div class="row"><div class="ic">🔄</div><div class="tx"><b>Yenidən başla</b>Bu oyunçunun irəliləyişi sıfırlanır</div><button id="resetBtn" class="danger">Sıfırla</button></div>
     <p class="note">Telefonda "Ana ekrana əlavə et" desən, tətbiq kimi açılır. <a href="v2/">Köhnə versiya (v2)</a></p>`,
    () => {
      $('sndBtn').onclick = () => {
        state.settings.sound = !state.settings.sound;
        FX.setSound(state.settings.sound);
        save();
        showMenu();
      };
      $('outBtn').onclick = () => {
        save();
        closeSheet();
        FX.iris(showLogin);
      };
      $('resetBtn').onclick = () => {
        if (!confirm('Bu oyunçunun irəliləyişini sıfırlayım?')) return;
        state = G.newGame(Date.now(), Date.now(), state.player);
        selected = -1;
        closeSheet();
        update();
        renderStrip();
      };
    },
  );
}

$('btnShop').onclick = showShop;
$('btnGarden').onclick = () => openGarden();
$('strip').addEventListener('click', (e) => {
  if (e.target.closest('#stagePill')) return;
  openGarden();
});
$('stagePill').onclick = showStory;
$('btnStage').onclick = showStory;
$('btnAd').onclick = offerAd;
$('energyPill').onclick = offerAd;
$('btnMenu').onclick = showMenu;

// Taymer: enerji, xüsusi sifarişlərin vaxtı.
setInterval(() => {
  if (!state || $('app').classList.contains('hidden')) return;
  const before = state.energy;
  renderTop();
  document.querySelectorAll('.timer[data-exp]').forEach((t) => {
    const s = Math.max(0, Math.ceil((Number(t.dataset.exp) - Date.now()) / 1000));
    t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    t.classList.toggle('hurry', s < 60);
  });
  const gone = G.expireOrders(state);
  if (gone.length) {
    toast(`${G.CUSTOMERS[gone[0].kind].icon} ${esc(gone[0].name)} gözləyə bilmədi və getdi`);
    update();
  } else if (state.energy !== before) {
    renderInfo();
    save();
  }
}, 1000);

document.addEventListener('visibilitychange', () => document.hidden && save());

// Başlanğıc: giriş ekranı.
showLogin();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// Panel: tutacaqdan, başlıqdan və ya yuxarıda olanda məzmundan aşağı çək. Barmağı izləyir, buraxanda sürətə görə bağlanır.
{
  const sheet = $('sheet');
  const body = sheet.querySelector('.sheet-body');
  const handle = $('sheetHandle');
  let st = null;
  let moved = false;
  body.addEventListener('touchstart', (e) => {
    if (sheetClosing || e.touches.length !== 1) return;
    const grab = !!e.target.closest('#sheetHandle, .sheet-head');
    st = { y: e.touches[0].clientY, t: performance.now(), last: e.touches[0].clientY, lt: performance.now(), v: 0, grab, active: false };
    moved = false;
  }, { passive: true });
  body.addEventListener('touchmove', (e) => {
    if (!st) return;
    const y = e.touches[0].clientY;
    const dy = y - st.y;
    if (!st.active) {
      if (dy > 6 && (st.grab || body.scrollTop <= 0)) st.active = true;
      else if (Math.abs(dy) > 6) { st = null; return; }
      else return;
    }
    e.preventDefault();
    moved = true;
    const now = performance.now();
    st.v = (y - st.last) / Math.max(1, now - st.lt);
    st.last = y;
    st.lt = now;
    const off = Math.max(0, dy - 6);
    body.style.transform = `translateY(${off}px)`;
    sheet.style.background = `rgba(0,0,0,${0.4 * Math.max(0, 1 - off / 420)})`;
  }, { passive: false });
  const release = () => {
    if (!st) return;
    const s = st;
    st = null;
    if (!s.active) return;
    const off = Math.max(0, s.last - s.y - 6);
    if (off > 70 || s.v > 0.6) {
      sheet.style.background = '';
      closeSheet(off);
    } else {
      body.style.transform = '';
      sheet.style.background = '';
      body.animate([{ transform: `translateY(${off}px)` }, { transform: 'translateY(0)' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
  };
  body.addEventListener('touchend', release);
  body.addEventListener('touchcancel', release);
  handle.onclick = () => { if (!moved) closeSheet(); moved = false; };
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
$('dailyBtn').onclick = () => {
  const available = G.dailyAvailable(state);
  openSheet('Hər gün bir az sehr', `<div class="daily-art"><img src="assets/items/bag_magic.webp" alt="Hədiyyə kisəsi"></div><p class="story">7 günlük bağça hədiyyəsi. Ardıcıl gəldikcə sikkə mükafatı artır! Gün UTC vaxtı ilə dəyişir.</p><div class="daily-track">${Array.from({length:7}, (_,i)=>`<span class="${i < state.daily.streak ? 'done' : ''}">${i+1}<small>${25+i*5} ${coinIcon}</small></span>`).join('')}</div><button id="dailyClaim" class="btn primary wide" ${available ? '' : 'disabled'}>${available ? 'Hədiyyəni al · +5 enerji' : 'Bu gün alınıb · sabah görüşərik'}</button>`, () => {
    $('dailyClaim').onclick = () => {
      const r = G.claimDaily(state);
      if (!r.ok) return;
      closeSheet(); FX.confetti(32); FX.sfx.levelup(); buzz(30);
      FX.fly($('dailyBtn'), $('coinPill'), COIN, 8, () => FX.sfx.coin());
      update();
      toast(`Günün hədiyyəsi: +${r.coins} sikkə · +5 enerji`);
    };
  });
};
function renderTutorial() {
  if (state.stats.merges > 0) return;
  const gen = document.querySelector('.cell.gen');
  if (gen && state.stats.taps < 2) gen.classList.add('tutorial-target');
  else {
    const pair = state.board.findIndex((a,i)=>a && !a.g && state.board.some((b,j)=>j!==i && b && !b.g && a.c===b.c && a.l===b.l && a.l<G.MAX_LEVEL));
    if (pair >= 0) cellEl(pair)?.classList.add('tutorial-merge');
  }
}
// Mövcud çəkilmiş şəkillər alt naviqasiyanı da zənginləşdirir.
for (const [id, src] of Object.entries({btnGarden:'decor/fairy_house', btnShop:'decor/flower_cart',btnStage:'items/star',btnAd:'items/energy',btnMenu:'decor/lantern'})) {
  const b = $(id); const label = b.querySelector('span').outerHTML;
  b.innerHTML = `<img src="assets/${src}.webp" alt="">${label}`;
}

// iPhone-da lövhədə aşağı sürüşdürəndə səhifənin yenilənməsinin (pull-to-refresh) qarşısını al.
document.addEventListener('touchmove', (e) => {
  if (!e.target.closest('.sheet-body, .orders')) e.preventDefault();
}, { passive: false });
