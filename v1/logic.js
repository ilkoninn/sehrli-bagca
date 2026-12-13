// Sehrli Bağça: oyun məntiqi (UI-dan asılı deyil, node --test ilə yoxlanır).

export const COLS = 6;
export const ROWS = 7;
export const CELLS = COLS * ROWS;
export const MAX_LEVEL = 5;
export const ENERGY_REGEN_MS = 60_000;
export const AD_ENERGY = 15;
export const ADS_PER_DAY = 3;

export const CHAINS = {
  rose: { name: 'Qızılgül', flower: '🌹', color: '#ffd1dc' },
  tulip: { name: 'Lalə', flower: '🌷', color: '#ffe3b8' },
  daisy: { name: 'Çobanyastığı', flower: '🌼', color: '#d6ecff' },
};

const STAGE_ICONS = ['🌰', '🌱', '🌿', '🪴'];
const STAGE_NAMES = ['toxumu', 'cücərtisi', 'kolu', 'qönçəsi'];

export function itemIcon(item) {
  if (item.g) return '🧺';
  return item.l >= MAX_LEVEL ? CHAINS[item.c].flower : STAGE_ICONS[item.l - 1];
}

export function itemName(item) {
  const chain = CHAINS[item.g || item.c].name;
  if (item.g) return `${chain} kisəsi`;
  return item.l >= MAX_LEVEL ? chain : `${chain} ${STAGE_NAMES[item.l - 1]}`;
}

export const itemValue = (l) => 2 ** (l - 1);
export const xpNeeded = (level) => 8 + 6 * level;

export const SHOP = [
  { id: 'tulip', name: 'Lalə kisəsi', icon: '🌷', price: 60, minLevel: 1, desc: 'Yeni çiçək zənciri: lalə' },
  { id: 'storage', name: 'Enerji anbarı', icon: '⚡', price: 150, minLevel: 1, desc: 'Maksimum enerji +10' },
  { id: 'courier', name: 'Kuryer velosipedi', icon: '🚲', price: 250, minLevel: 2, desc: '4-cü onlayn sifariş yeri' },
  { id: 'daisy', name: 'Çobanyastığı kisəsi', icon: '🌼', price: 300, minLevel: 3, desc: 'Yeni çiçək zənciri: çobanyastığı' },
  { id: 'showcase', name: 'Vitrin', icon: '🪟', price: 450, minLevel: 4, desc: 'Sifariş qazancı +25%' },
];

export const GARDEN = [
  { id: 'path', name: 'Daş cığır', icon: '🪨', price: 120 },
  { id: 'fountain', name: 'Fəvvarə', icon: '⛲', price: 300 },
  { id: 'bench', name: 'Skamya', icon: '🪑', price: 500 },
  { id: 'gazebo', name: 'Çardaq', icon: '🏛️', price: 800 },
];

const CUSTOMERS = ['Leyla', 'Nərmin', 'Orxan', 'Aysel', 'Kamran', 'Günay', 'Rəşad', 'Səbinə', 'Tural', 'Nigar', 'Fərid', 'Lalə'];
const MESSAGES = [
  'Anama ad günü üçün', 'Sevgilimə sürpriz', 'Ofisə dekor', 'Müəllimimə təşəkkür', 'Nişan üçün',
  'Qonşuya xoş gəldin', 'Bacıma diplom hədiyyəsi', 'Nənəmə bayram təbriki', 'Xəstəxanaya ziyarət', 'Sadəcə xoşuma gəlir',
];

// Deterministik təsadüf (mulberry32): test və balans simulyasiyası üçün.
export function rand(state) {
  let t = (state.rng = (state.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const randInt = (s, a, b) => a + Math.floor(rand(s) * (b - a + 1));
const pick = (s, arr) => arr[Math.floor(rand(s) * arr.length)];

export function newGame(seed = Date.now(), now = Date.now()) {
  const state = {
    v: 1,
    rng: seed >>> 0,
    coins: 0,
    xp: 0,
    level: 1,
    energy: 30,
    maxEnergy: 30,
    energyTs: now,
    board: Array(CELLS).fill(null),
    orders: [],
    orderSlots: 3,
    unlocked: ['rose'],
    bought: {},
    garden: {},
    ads: { day: '', n: 0 },
    nextOrderId: 1,
    stats: { taps: 0, merges: 0, orders: 0, sold: 0 },
  };
  state.board[Math.floor(CELLS / 2) - Math.floor(COLS / 2)] = { g: 'rose' };
  // Başlanğıcda bir neçə toxum: ilk merge dərhal mümkün olsun.
  state.board[0] = { c: 'rose', l: 1 };
  state.board[1] = { c: 'rose', l: 1 };
  state.board[2] = { c: 'rose', l: 2 };
  fillOrders(state);
  return state;
}

export function makeOrder(state) {
  const lv = state.level;
  const count = lv <= 2 ? 1 : lv <= 5 ? randInt(state, 1, 2) : randInt(state, 2, 3);
  const maxL = lv <= 2 ? 3 : lv <= 5 ? 4 : 5;
  const minL = lv <= 1 ? 2 : maxL - 1;
  const items = [];
  for (let i = 0; i < count; i++) {
    items.push({ c: pick(state, state.unlocked), l: randInt(state, minL, maxL) });
  }
  items.sort((a, b) => b.l - a.l);
  const base = items.reduce((s, it) => s + itemValue(it.l), 0) * 3 + 2;
  const coins = Math.round(base * (state.bought.showcase ? 1.25 : 1));
  const xp = items.reduce((s, it) => s + it.l, 0);
  return { id: state.nextOrderId++, name: pick(state, CUSTOMERS), msg: pick(state, MESSAGES), items, coins, xp };
}

export function fillOrders(state) {
  while (state.orders.length < state.orderSlots) state.orders.push(makeOrder(state));
}

export function regenEnergy(state, now = Date.now()) {
  if (state.energy >= state.maxEnergy) {
    state.energyTs = now;
    return;
  }
  const gained = Math.floor((now - state.energyTs) / ENERGY_REGEN_MS);
  if (gained > 0) {
    state.energy = Math.min(state.maxEnergy, state.energy + gained);
    state.energyTs = state.energy >= state.maxEnergy ? now : state.energyTs + gained * ENERGY_REGEN_MS;
  }
}

export function msToNextEnergy(state, now = Date.now()) {
  if (state.energy >= state.maxEnergy) return 0;
  return Math.max(0, ENERGY_REGEN_MS - (now - state.energyTs));
}

const rc = (i) => [Math.floor(i / COLS), i % COLS];

export function nearestEmpty(state, from) {
  const [r0, c0] = rc(from);
  let best = -1;
  let bestD = Infinity;
  state.board.forEach((cell, i) => {
    if (cell) return;
    const [r, c] = rc(i);
    const d = Math.abs(r - r0) + Math.abs(c - c0) + i / 1000;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

export function tapGenerator(state, idx, now = Date.now()) {
  const gen = state.board[idx];
  if (!gen || !gen.g) return { ok: false, reason: 'not-generator' };
  regenEnergy(state, now);
  if (state.energy < 1) return { ok: false, reason: 'no-energy' };
  const spot = nearestEmpty(state, idx);
  if (spot < 0) return { ok: false, reason: 'board-full' };
  if (state.energy >= state.maxEnergy) state.energyTs = now;
  state.energy -= 1;
  state.board[spot] = { c: gen.g, l: 1 };
  state.stats.taps++;
  return { ok: true, spot };
}

export function moveItem(state, from, to) {
  if (from === to) return 'none';
  const a = state.board[from];
  const b = state.board[to];
  if (!a) return 'none';
  if (!b) {
    state.board[to] = a;
    state.board[from] = null;
    return 'move';
  }
  if (!a.g && !b.g && a.c === b.c && a.l === b.l && a.l < MAX_LEVEL) {
    state.board[to] = { c: a.c, l: a.l + 1 };
    state.board[from] = null;
    state.stats.merges++;
    return 'merge';
  }
  state.board[to] = a;
  state.board[from] = b;
  return 'swap';
}

export function sellItem(state, idx) {
  const it = state.board[idx];
  if (!it || it.g) return 0;
  const v = itemValue(it.l);
  state.coins += v;
  state.board[idx] = null;
  state.stats.sold++;
  return v;
}

// Sifarişi ödəyə biləcək xanaları qaytarır (yoxdursa null).
export function findOrderCells(state, order) {
  const used = new Set();
  const cells = [];
  for (const need of order.items) {
    const i = state.board.findIndex((it, k) => it && !used.has(k) && !it.g && it.c === need.c && it.l === need.l);
    if (i < 0) return null;
    used.add(i);
    cells.push(i);
  }
  return cells;
}

export function addXp(state, xp) {
  state.xp += xp;
  const ups = [];
  while (state.xp >= xpNeeded(state.level)) {
    state.xp -= xpNeeded(state.level);
    state.level++;
    state.energy += 10;
    state.coins += 5 * state.level;
    ups.push(state.level);
  }
  return ups;
}

export function fulfillOrder(state, orderIdx) {
  const order = state.orders[orderIdx];
  if (!order) return { ok: false };
  const cells = findOrderCells(state, order);
  if (!cells) return { ok: false };
  cells.forEach((i) => (state.board[i] = null));
  state.coins += order.coins;
  const levelUps = addXp(state, order.xp);
  state.orders.splice(orderIdx, 1);
  state.stats.orders++;
  fillOrders(state);
  return { ok: true, coins: order.coins, xp: order.xp, levelUps };
}

export function canBuy(state, id) {
  const item = SHOP.find((s) => s.id === id);
  if (!item || state.bought[id]) return false;
  return state.level >= item.minLevel && state.coins >= item.price;
}

export function buy(state, id) {
  const item = SHOP.find((s) => s.id === id);
  if (!item) return { ok: false, reason: 'unknown' };
  if (state.bought[id]) return { ok: false, reason: 'owned' };
  if (state.level < item.minLevel) return { ok: false, reason: 'level' };
  if (state.coins < item.price) return { ok: false, reason: 'coins' };
  if (id === 'tulip' || id === 'daisy') {
    const spot = nearestEmpty(state, CELLS - 1);
    if (spot < 0) return { ok: false, reason: 'board-full' };
    state.board[spot] = { g: id };
    state.unlocked.push(id);
  }
  if (id === 'storage') state.maxEnergy += 10;
  if (id === 'courier') {
    state.orderSlots = 4;
    fillOrders(state);
  }
  state.coins -= item.price;
  state.bought[id] = true;
  return { ok: true };
}

export function restore(state, id) {
  const g = GARDEN.find((x) => x.id === id);
  if (!g || state.garden[id]) return { ok: false };
  if (state.coins < g.price) return { ok: false, reason: 'coins' };
  state.coins -= g.price;
  state.garden[id] = true;
  return { ok: true };
}

export function gardenProgress(state) {
  return Math.round((GARDEN.filter((g) => state.garden[g.id]).length / GARDEN.length) * 100);
}

const dayKey = (now) => new Date(now).toISOString().slice(0, 10);

export function adsLeft(state, now = Date.now()) {
  return state.ads.day === dayKey(now) ? ADS_PER_DAY - state.ads.n : ADS_PER_DAY;
}

// Mükafatlı reklam: prototipdə əsl reklam yoxdur, yalnız mükafat verilir.
export function rewardAd(state, now = Date.now()) {
  if (adsLeft(state, now) <= 0) return false;
  const d = dayKey(now);
  if (state.ads.day !== d) state.ads = { day: d, n: 0 };
  state.ads.n++;
  regenEnergy(state, now);
  state.energy += AD_ENERGY;
  return true;
}

export function serialize(state) {
  return JSON.stringify(state);
}

export function deserialize(json) {
  try {
    const s = JSON.parse(json);
    if (!s || s.v !== 1 || !Array.isArray(s.board) || s.board.length !== CELLS) return null;
    return s;
  } catch {
    return null;
  }
}
