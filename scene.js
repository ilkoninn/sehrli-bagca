// Bağ səhnəsi: fon + yerləşdirilmiş dekorlar + canlı mühit (kəpənək, yırğalanma, su parıltısı, gecə işıqları).
import { GARDENS, PORTRAIT_SLOTS } from './logic.js';

const SWAY = new Set(['rose_arch', 'pomegranate', 'butterfly_bush', 'fig', 'grape_pergola', 'sunflowers', 'lavender', 'tulip_planter', 'raised_bed', 'pots', 'glow_tree', 'topiary', 'baskets', 'mushrooms']);
const WATER = new Set(['birdbath', 'fountain_s', 'jug_fountain', 'pond', 'fountain_grand', 'pond_bridge', 'crystal_fountain', 'magic_lake', 'well', 'footbridge']);
const LIGHT = new Set(['lantern', 'string_lights', 'floating_lanterns', 'glow_tree', 'mushrooms', 'magic_arch', 'moon_gazebo', 'crystal_fountain', 'fairy_house', 'crystal_statue']);
const LIFE = new Set(['birdhouse', 'butterfly_bush', 'beehive', 'swans', 'cat', 'chickens', 'fairy_house']);

const BUTTERFLY = (c1, c2) => `<svg viewBox="0 0 40 30" class="bfly"><g class="wl"><path d="M20 15 C10 0 0 4 4 14 C0 22 12 26 20 16Z" fill="${c1}"/></g><g class="wr"><path d="M20 15 C30 0 40 4 36 14 C40 22 28 26 20 16Z" fill="${c2}"/></g><rect x="19" y="8" width="2" height="15" rx="1" fill="#4a3020"/></svg>`;
const BF_COLORS = [['#ffb3d9', '#ff8cc6'], ['#ffe17a', '#ffc94d'], ['#a8dcff', '#7cc4ff'], ['#d6b8ff', '#b993ff']];

export const isNight = (d = new Date()) => d.getHours() >= 19 || d.getHours() < 6;

// state: oyun vəziyyəti; gi: bağın indeksi; opts: { slots: dekor yerlərini göstər, ambient: canlılar }.
export function renderScene(el, state, gi, opts = {}) {
  const g = GARDENS[gi];
  const decor = (state && state.decor[g.id]) || {};
  const night = opts.night ?? isNight();
  const parts = [`<img class="bg" src="assets/bg/${g.bg}.webp" alt="${g.name}" draggable="false">`];
  let filled = 0;
  let lifeCount = 0;
  const pl = opts.portrait ? PORTRAIT_SLOTS[g.id] : null;
  for (const base of g.slots) {
    const p = pl && pl[base.id];
    const slot = p ? { ...base, x: p[0], y: p[1], w: p[2] } : base;
    const optId = decor[slot.id];
    const z = Math.round(slot.y * 10);
    if (optId) {
      filled++;
      const cls = ['decor'];
      if (SWAY.has(optId)) cls.push('sway');
      if (LIGHT.has(optId)) cls.push('light');
      if (LIFE.has(optId)) lifeCount++;
      const delay = ((slot.x * 37) % 30) / 10;
      parts.push(
        `<div class="${cls.join(' ')}" data-slot="${slot.id}" style="left:${slot.x}%;top:${slot.y}%;width:${slot.w}%;z-index:${z};--d:-${delay}s">` +
          `<i class="shadow"></i><img src="assets/decor/${optId}.webp" alt="" draggable="false">` +
          (WATER.has(optId) ? '<b class="glint"></b><b class="glint g2"></b>' : '') +
          '</div>',
      );
    }
    if (opts.slots) {
      parts.push(
        `<button class="slot ${optId ? 'filled' : 'empty'}" data-slot="${slot.id}" style="left:${slot.x}%;top:${slot.y - (p ? slot.w * 0.3 : optId ? 4 : 6)}%;z-index:${optId ? 1100 : 1150}" aria-label="${slot.name}">${optId ? '✎' : '+'}</button>`,
      );
    }
  }
  if (opts.ambient !== false) {
    const n = Math.min(5, Math.floor(filled / 2) + lifeCount);
    for (let i = 0; i < n; i++) {
      const [a, b] = BF_COLORS[i % BF_COLORS.length];
      const top = 35 + ((i * 17) % 45);
      parts.push(`<div class="bf-path p${i % 3}" style="top:${top}%;--dur:${14 + i * 3}s;--del:-${i * 4}s">${BUTTERFLY(a, b)}</div>`);
    }
    if (night) for (let i = 0; i < 8; i++) parts.push(`<i class="firefly" style="left:${(i * 29) % 95}%;top:${40 + ((i * 23) % 55)}%;--del:-${i * 0.7}s"></i>`);
  }
  el.className = `scene${night ? ' night' : ''}${opts.small ? ' small' : ''}`;
  el.innerHTML = parts.join('');
}

// Yeni qoyulmuş dekorun "düşmə" animasiyası.
export function dropIn(el, slotId) {
  const d = el.querySelector(`.decor[data-slot="${slotId}"]`);
  if (!d) return null;
  d.animate(
    [
      { transform: 'translate(-50%,-100%) translateY(-90px) scale(.5)', opacity: 0 },
      { transform: 'translate(-50%,-100%) translateY(0) scale(1.08,.9)', opacity: 1, offset: 0.6 },
      { transform: 'translate(-50%,-100%) scale(.96,1.05)', offset: 0.8 },
      { transform: 'translate(-50%,-100%) scale(1)' },
    ],
    { duration: 700, easing: 'cubic-bezier(.3,.7,.4,1)' },
  );
  return d;
}
