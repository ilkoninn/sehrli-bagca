// Sehrli Bağça: ekran və toxunma (məntiq logic.js-dədir).
import * as G from './logic.js';

const SAVE_KEY = 'sehrli-bagca-v1';
const $ = (id) => document.getElementById(id);

let state = G.deserialize(localStorage.getItem(SAVE_KEY) || '') || G.newGame();
let selected = -1;
const fresh = new Set(); // yeni yaranan xanalar (animasiya üçün)

function save() {
  localStorage.setItem(SAVE_KEY, G.serialize(state));
}

function toast(text, ms = 1600) {
  const t = $('toast');
  t.textContent = text;
  t.classList.remove('hidden');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.add('hidden'), ms);
}

function buzz(ms = 15) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

// ---------- Ekranı çəkmək ----------
function renderTop() {
  G.regenEnergy(state);
  $('level').textContent = state.level;
  $('xpbar').style.width = `${Math.min(100, (state.xp / G.xpNeeded(state.level)) * 100)}%`;
  $('energy').textContent = state.energy;
  $('coins').textContent = state.coins;
  const ms = G.msToNextEnergy(state);
  $('energyTimer').textContent = ms ? `${Math.ceil(ms / 1000)}s` : '';
  $('energyPill').classList.toggle('empty', state.energy === 0);
  $('gardenPct').textContent = `${G.gardenProgress(state)}%`;
  $('gardenIcons').innerHTML = G.GARDEN.map(
    (g) => `<span class="${state.garden[g.id] ? 'done' : ''}" title="${g.name}">${g.icon}</span>`,
  ).join('');
}

function renderOrders() {
  $('orders').innerHTML = state.orders
    .map((o, i) => {
      const cells = G.findOrderCells(state, o);
      const used = new Set();
      const need = o.items
        .map((it) => {
          const k = state.board.findIndex(
            (b, j) => b && !used.has(j) && !b.g && b.c === it.c && b.l === it.l,
          );
          if (k >= 0) used.add(k);
          return `<span class="${k >= 0 ? 'have' : ''}" style="background:${G.CHAINS[it.c].color}" title="${G.itemName(it)}">${G.itemIcon(it)}</span>`;
        })
        .join('');
      return `<div class="order">
        <div class="who">📱 ${o.name}<span>🪙${o.coins}</span></div>
        <div class="msg">${o.msg}</div>
        <div class="need">${need}</div>
        <button data-order="${i}" class="${cells ? 'ready' : ''}">${cells ? 'Göndər' : 'Hazırlanır'}</button>
      </div>`;
    })
    .join('');
}

function renderBoard() {
  const html = state.board
    .map((it, i) => {
      if (!it) return `<div class="cell" data-i="${i}"></div>`;
      const cls = ['cell'];
      if (it.g) cls.push('gen');
      if (!it.g && it.l >= G.MAX_LEVEL) cls.push('max');
      if (i === selected) cls.push('sel');
      if (fresh.has(i)) cls.push('pop');
      const chain = G.CHAINS[it.g || it.c];
      const style = it.g ? '' : `style="background:${chain.color}"`;
      const lv = it.g ? '' : `<span class="lv">${it.l}</span>`;
      const badge = it.g || it.l < G.MAX_LEVEL ? `<span class="chain">${chain.flower}</span>` : '';
      return `<div class="${cls.join(' ')}" data-i="${i}" ${style}>${lv}<span>${G.itemIcon(it)}</span>${badge}</div>`;
    })
    .join('');
  $('board').innerHTML = html;
  fresh.clear();
}

function renderInfo() {
  const info = $('info');
  const it = state.board[selected];
  if (!it) {
    info.textContent =
      state.energy === 0
        ? 'Enerji bitdi ⚡ Bir az gözlə və ya 📺 Enerji düyməsinə bas.'
        : 'Kisəyə 🧺 toxun, eyni iki çiçəyi bir-birinin üstünə sürüşdür.';
    return;
  }
  if (it.g) {
    info.innerHTML = `<span><b>${G.itemName(it)}</b>: toxun, ⚡1 ilə toxum ver.</span>`;
    return;
  }
  const next = it.l < G.MAX_LEVEL ? `→ ${G.itemIcon({ c: it.c, l: it.l + 1 })}` : '✨';
  info.innerHTML = `<span><b>${G.itemName(it)}</b> ${next}</span>
    <button id="sellBtn">Sat +${G.itemValue(it.l)}🪙</button>`;
  $('sellBtn').onclick = () => {
    const v = G.sellItem(state, selected);
    selected = -1;
    toast(`+${v} 🪙`);
    update();
  };
}

function update() {
  renderTop();
  renderOrders();
  renderBoard();
  renderInfo();
  save();
}

// ---------- Hərəkətlər ----------
function onTapCell(i) {
  const it = state.board[i];
  if (it && it.g) {
    const r = G.tapGenerator(state, i);
    if (r.ok) {
      fresh.add(r.spot);
      buzz(8);
    } else if (r.reason === 'no-energy') {
      toast('Enerji bitdi ⚡');
      offerAd();
    } else if (r.reason === 'board-full') {
      toast('Lövhədə yer yoxdur: bir şey sat və ya birləşdir');
    }
    selected = i;
  } else {
    selected = it ? i : -1;
  }
  update();
}

function onDrop(from, to) {
  const before = state.board[to];
  const res = G.moveItem(state, from, to);
  if (res === 'merge') {
    fresh.add(to);
    buzz(25);
    const it = state.board[to];
    if (it.l === G.MAX_LEVEL) toast(`${G.itemIcon(it)} ${G.itemName(it)} çiçək açdı!`);
  }
  selected = res === 'none' ? selected : to;
  if (res === 'swap' && before && !before.g && !state.board[from].g && before.l === G.MAX_LEVEL) {
    toast('Ən yüksək səviyyə: daha birləşmir');
  }
  update();
}

function onOrder(i) {
  const o = state.orders[i];
  const r = G.fulfillOrder(state, i);
  if (!r.ok) {
    toast(`${o.name} gözləyir: çiçəklər hələ hazır deyil`);
    return;
  }
  buzz(40);
  toast(`📦 ${o.name} sifarişi göndərildi! +${r.coins}🪙 +${r.xp}⭐`);
  if (r.levelUps.length) {
    setTimeout(() => toast(`🎉 Səviyyə ${state.level}! +10⚡ +${5 * state.level}🪙`, 2200), 1300);
  }
  selected = -1;
  update();
}

// ---------- Sürüşdürmə (pointer events, telefon və siçan) ----------
let drag = null;
const board = $('board');
const ghost = $('ghost');

function cellAt(x, y) {
  const el = document.elementFromPoint(x, y);
  const cell = el && el.closest('.cell');
  return cell ? Number(cell.dataset.i) : -1;
}

board.addEventListener('pointerdown', (e) => {
  const cell = e.target.closest('.cell');
  if (!cell) return;
  const i = Number(cell.dataset.i);
  drag = { from: i, x: e.clientX, y: e.clientY, moving: false, over: -1 };
  board.setPointerCapture(e.pointerId);
});

board.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const it = state.board[drag.from];
  if (!it) return;
  if (!drag.moving && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) {
    drag.moving = true;
    ghost.textContent = G.itemIcon(it);
    ghost.classList.remove('hidden');
    board.querySelector(`[data-i="${drag.from}"]`)?.classList.add('dragging');
  }
  if (drag.moving) {
    ghost.style.left = `${e.clientX}px`;
    ghost.style.top = `${e.clientY}px`;
    const over = cellAt(e.clientX, e.clientY);
    if (over !== drag.over) {
      board.querySelector('.target')?.classList.remove('target');
      if (over >= 0 && over !== drag.from) board.querySelector(`[data-i="${over}"]`)?.classList.add('target');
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
  } else {
    onTapCell(d.from);
  }
}
board.addEventListener('pointerup', endDrag);
board.addEventListener('pointercancel', () => {
  drag = null;
  ghost.classList.add('hidden');
  update();
});

$('orders').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-order]');
  if (b) onOrder(Number(b.dataset.order));
});

// ---------- Panellər ----------
function openSheet(title, html, bind) {
  $('sheetTitle').textContent = title;
  $('sheetContent').innerHTML = html;
  $('sheet').classList.remove('hidden');
  bind?.();
}
function closeSheet() {
  $('sheet').classList.add('hidden');
}
$('sheetClose').onclick = closeSheet;
$('sheet').addEventListener('click', (e) => e.target.id === 'sheet' && closeSheet());

function showShop() {
  const rows = G.SHOP.map((s) => {
    const owned = state.bought[s.id];
    const locked = state.level < s.minLevel;
    const label = owned ? 'Alınıb ✓' : locked ? `Sev. ${s.minLevel}` : `${s.price} 🪙`;
    const dis = owned || locked || state.coins < s.price ? 'disabled' : '';
    return `<div class="row"><div class="ic">${s.icon}</div><div class="tx"><b>${s.name}</b>${s.desc}</div>
      <button data-buy="${s.id}" ${dis}>${label}</button></div>`;
  }).join('');
  openSheet('🏪 Gül dükanı', `${rows}<p class="note">Pulu onlayn sifarişlərdən qazanırsan. Satmaq da olar, amma sifariş ~3 qat sərfəlidir.</p>`, () => {
    $('sheetContent').querySelectorAll('[data-buy]').forEach((b) => {
      b.onclick = () => {
        const r = G.buy(state, b.dataset.buy);
        if (r.ok) toast('Alındı! 🎉');
        else if (r.reason === 'board-full') toast('Kisə üçün lövhədə yer aç');
        update();
        showShop();
      };
    });
  });
}

function showGarden() {
  const rows = G.GARDEN.map((g) => {
    const done = state.garden[g.id];
    const dis = done || state.coins < g.price ? 'disabled' : '';
    return `<div class="row"><div class="ic">${g.icon}</div><div class="tx"><b>${g.name}</b>${done ? 'Bərpa olunub' : 'Köhnə bağın bir hissəsi'}</div>
      <button data-restore="${g.id}" ${dis}>${done ? '✓' : `${g.price} 🪙`}</button></div>`;
  }).join('');
  openSheet(`⛲ Bağı bərpa et · ${G.gardenProgress(state)}%`, rows, () => {
    $('sheetContent').querySelectorAll('[data-restore]').forEach((b) => {
      b.onclick = () => {
        if (G.restore(state, b.dataset.restore).ok) toast('Bağ gözəlləşir 🌸');
        update();
        showGarden();
      };
    });
  });
}

function offerAd() {
  const left = G.adsLeft(state);
  openSheet(
    '📺 Pulsuz enerji',
    `<div class="row"><div class="ic">⚡</div><div class="tx"><b>+${G.AD_ENERGY} enerji</b>Qısa reklam bax (bu prototipdə əsl reklam yoxdur, 3 saniyə gözləmə simulyasiyadır). Bu gün qalıb: ${left}</div>
      <button id="adGo" ${left ? '' : 'disabled'}>Bax</button></div>
     <p class="note">Növbəti enerji: ${Math.ceil(G.msToNextEnergy(state) / 1000)} saniyə sonra. Hər dəqiqə +1 ⚡.</p>`,
    () => {
      const btn = $('adGo');
      if (!btn) return;
      btn.onclick = () => {
        let n = 3;
        btn.disabled = true;
        btn.textContent = `${n}...`;
        const t = setInterval(() => {
          n--;
          if (n > 0) {
            btn.textContent = `${n}...`;
            return;
          }
          clearInterval(t);
          G.rewardAd(state);
          closeSheet();
          toast(`+${G.AD_ENERGY} ⚡`);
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
    `<p>Sehrli Bağça · prototip v0.1</p>
     <p class="note">Toxunuş: ${s.taps} · Birləşmə: ${s.merges} · Sifariş: ${s.orders} · Satılan: ${s.sold}</p>
     <p class="note">Telefonda "Ana ekrana əlavə et" desən, tətbiq kimi açılır. Yaddaş bu cihazdadır.</p>
     <div class="row"><div class="ic">🔄</div><div class="tx"><b>Yenidən başla</b>Bütün irəliləyiş sıfırlanır</div><button id="resetBtn" style="background:#b0413e">Sıfırla</button></div>`,
    () => {
      $('resetBtn').onclick = () => {
        if (!confirm('Oyunu sıfırlayım?')) return;
        state = G.newGame();
        selected = -1;
        closeSheet();
        update();
      };
    },
  );
}

$('btnShop').onclick = showShop;
$('btnGarden').onclick = showGarden;
$('btnAd').onclick = offerAd;
$('btnMenu').onclick = showMenu;

// Enerji taymeri: hər saniyə yalnız üst zolaq.
setInterval(() => {
  const before = state.energy;
  renderTop();
  if (state.energy !== before) {
    renderInfo();
    save();
  }
}, 1000);

document.addEventListener('visibilitychange', () => document.hidden && save());
update();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
