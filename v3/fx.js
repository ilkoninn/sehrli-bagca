// Effektlər: hissəciklər, uçan sikkələr, konfetti, rəqəm saydırma və Web Audio ilə sintez olunan səslər.
// Kitabxana yoxdur: Web Animations API (element.animate) və CSS.

const layer = () => document.getElementById('fx');
export const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const centerOf = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

function spawn(html, x, y, cls = '') {
  const d = document.createElement('div');
  d.className = `fx ${cls}`;
  d.innerHTML = html;
  d.style.left = `${x}px`;
  d.style.top = `${y}px`;
  layer().appendChild(d);
  return d;
}

// Merge partlayışı: yarpaq və parıltı hissəcikləri.
export function burst(el, colors = ['#8fd16a', '#ffd54f', '#ff9ec4'], n = 10) {
  if (!el || reduced()) return;
  const { x, y } = centerOf(el);
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.5;
    const dist = 28 + Math.random() * 30;
    const p = spawn('', x, y, i % 3 ? 'leaf' : 'spark');
    p.style.background = colors[i % colors.length];
    p.animate(
      [
        { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist}px)) scale(.3) rotate(${Math.random() * 360}deg)`, opacity: 0 },
      ],
      { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.2,.8,.3,1)' },
    ).onfinish = () => p.remove();
  }
}

// Parıltı halqası (çiçək açanda, dekor qoyulanda).
export function ring(el, color = '#ffe27a') {
  if (!el || reduced()) return;
  const { x, y } = centerOf(el);
  const p = spawn('', x, y, 'ring');
  p.style.borderColor = color;
  p.animate(
    [
      { transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 },
      { transform: 'translate(-50%,-50%) scale(2.4)', opacity: 0 },
    ],
    { duration: 650, easing: 'ease-out' },
  ).onfinish = () => p.remove();
}

// Bir elementdən digərinə qövs üzrə uçan şəkillər (sikkə, toxum, ulduz).
export function fly(fromEl, toEl, src, n = 6, onArrive) {
  if (!fromEl || !toEl) return onArrive?.();
  const a = centerOf(fromEl);
  const b = centerOf(toEl);
  if (reduced()) return onArrive?.();
  let left = n;
  for (let i = 0; i < n; i++) {
    const p = spawn(`<img src="${src}" alt="">`, a.x, a.y, 'flyer');
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const bend = (Math.random() - 0.5) * 120;
    const spreadX = (Math.random() - 0.5) * 50;
    const spreadY = (Math.random() - 0.5) * 30 - 20;
    p.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
        { transform: `translate(calc(-50% + ${spreadX}px), calc(-50% + ${spreadY}px)) scale(1.1)`, opacity: 1, offset: 0.25 },
        { transform: `translate(calc(-50% + ${dx * 0.5 + bend}px), calc(-50% + ${dy * 0.45 - 40}px)) scale(1)`, opacity: 1, offset: 0.6 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.5)`, opacity: 0.8 },
      ],
      { duration: 750 + i * 60, delay: i * 40, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'backwards' },
    ).onfinish = () => {
      p.remove();
      bump(toEl);
      if (--left === 0) onArrive?.();
    };
  }
}

// Toxumun kisədən xanaya uçması.
export function hop(fromEl, toEl) {
  if (!fromEl || !toEl || reduced()) return;
  const a = centerOf(fromEl);
  const b = centerOf(toEl);
  toEl.animate(
    [
      { transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(.4)` },
      { transform: `translate(${(a.x - b.x) / 2}px, ${(a.y - b.y) / 2 - 30}px) scale(.9)`, offset: 0.5 },
      { transform: 'translate(0,0) scale(1.15)', offset: 0.85 },
      { transform: 'translate(0,0) scale(1)' },
    ],
    { duration: 320, easing: 'ease-out' },
  );
}

export function bump(el) {
  el?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 220 });
}

export function squash(el) {
  el?.animate(
    [{ transform: 'scale(1,1)' }, { transform: 'scale(1.18,.82)' }, { transform: 'scale(.92,1.08)' }, { transform: 'scale(1,1)' }],
    { duration: 260, easing: 'ease-out' },
  );
}

export function floatText(el, text, color = '#fff') {
  if (!el) return;
  const { x, y } = centerOf(el);
  const p = spawn(text, x, y, 'float-text');
  p.style.color = color;
  p.animate(
    [
      { transform: 'translate(-50%,-50%) scale(.7)', opacity: 0 },
      { transform: 'translate(-50%,-120%) scale(1.1)', opacity: 1, offset: 0.3 },
      { transform: 'translate(-50%,-260%) scale(1)', opacity: 0 },
    ],
    { duration: 1100, easing: 'ease-out' },
  ).onfinish = () => p.remove();
}

export function confetti(n = 60) {
  if (reduced()) return;
  const colors = ['#ff6f91', '#ffc75f', '#8fd16a', '#5ec8ff', '#c39bff', '#fff'];
  const w = window.innerWidth;
  for (let i = 0; i < n; i++) {
    const p = spawn('', Math.random() * w, -10, 'confetti');
    p.style.background = colors[i % colors.length];
    const drift = (Math.random() - 0.5) * 160;
    p.animate(
      [
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${drift}px, ${window.innerHeight * (0.7 + Math.random() * 0.4)}px) rotate(${720 * Math.random()}deg)`, opacity: 0.9 },
      ],
      { duration: 1600 + Math.random() * 1200, delay: Math.random() * 400, easing: 'cubic-bezier(.3,.6,.5,1)' },
    ).onfinish = () => p.remove();
  }
}

// Rəqəmi hamar saydırmaq (pul sayğacı).
const tweens = new WeakMap();
export function countTo(el, to) {
  const from = Number(el.dataset.v ?? to);
  el.dataset.v = to;
  if (from === to || reduced()) {
    el.textContent = to;
    return;
  }
  cancelAnimationFrame(tweens.get(el));
  const t0 = performance.now();
  const dur = Math.min(900, 250 + Math.abs(to - from) * 8);
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - (1 - k) ** 3;
    el.textContent = Math.round(from + (to - from) * e);
    if (k < 1) tweens.set(el, requestAnimationFrame(step));
  };
  tweens.set(el, requestAnimationFrame(step));
}

// Dairəvi pərdə keçidi (bağdan bağa köç).
export function iris(midway) {
  const c = document.getElementById('curtain');
  if (reduced()) {
    midway();
    return;
  }
  c.classList.remove('hidden');
  c.animate([{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }], { duration: 550, easing: 'ease-in', fill: 'forwards' }).onfinish = () => {
    midway();
    setTimeout(() => {
      c.animate([{ clipPath: 'circle(75% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)' }], { duration: 650, easing: 'ease-out', fill: 'forwards' }).onfinish = () => c.classList.add('hidden');
    }, 350);
  };
}

// ---------- Səs (Web Audio sintez, fayl yoxdur) ----------
let ctx = null;
let enabled = true;
export function setSound(on) {
  enabled = on;
}
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, { at = 0, dur = 0.15, type = 'sine', vol = 0.18, slide = 0 } = {}) {
  if (!enabled || !ctx) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// Pentatonik pillə: merge səviyyəsi yüksəldikcə not da yüksəlir.
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
export const sfx = {
  tap: () => tone(420, { dur: 0.08, type: 'triangle', vol: 0.12, slide: 1.6 }),
  merge: (l) => {
    tone(PENTA[Math.min(PENTA.length - 1, l - 1)], { dur: 0.18, type: 'triangle', vol: 0.16 });
    tone(PENTA[Math.min(PENTA.length - 1, l)] * 2, { at: 0.06, dur: 0.12, vol: 0.06 });
  },
  bloom: () => [0, 2, 4, 6].forEach((k, i) => tone(PENTA[k], { at: i * 0.07, dur: 0.3, type: 'sine', vol: 0.12 })),
  coin: () => {
    tone(1318.5, { dur: 0.07, type: 'square', vol: 0.05 });
    tone(1975.5, { at: 0.07, dur: 0.18, type: 'square', vol: 0.05 });
  },
  levelup: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, { at: i * 0.1, dur: 0.35, type: 'triangle', vol: 0.13 })),
  place: () => {
    tone(140, { dur: 0.18, type: 'sine', vol: 0.25, slide: 0.5 });
    tone(880, { at: 0.12, dur: 0.25, vol: 0.08 });
    tone(1318.5, { at: 0.2, dur: 0.3, vol: 0.06 });
  },
  error: () => tone(220, { dur: 0.16, type: 'sawtooth', vol: 0.05, slide: 0.8 }),
  whoosh: () => tone(300, { dur: 0.45, type: 'sine', vol: 0.08, slide: 3 }),
  pop: () => tone(660, { dur: 0.06, type: 'sine', vol: 0.1, slide: 1.5 }),
};
