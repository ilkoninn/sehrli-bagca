import { PEOPLE } from './portraits.js';
// Sehrli Bağça v2: oyun məntiqi (UI-dan asılı deyil, node --test ilə yoxlanır).
// Döngü: kisəyə toxun → toxumları birləşdir → müştəri sifarişini göndər → pulla bağı bəzə →
// gözəllik + şöhrət → daha varlı müştərilər → 20 mərhələ (5 bağ) → limitsiz rejim.

export const COLS = 6;
export const ROWS = 7;
export const CELLS = COLS * ROWS;
export const MAX_LEVEL = 5;
export const BASE_REGEN_MS = 30_000;
export const START_ENERGY = 40;
export const AD_ENERGY = 15;
export const ADS_PER_DAY = 3;
export const STORY_STAGES = 20;

// ---------- Çiçək zəncirləri ----------
// mult: əşyanın dəyər əmsalı, cost: kisəyə bir toxunuşun enerji qiyməti.
export const CHAINS = {
  rose: { name: 'Qızılgül', color: '#ffd1dc', mult: 1, cost: 1, price: 0, stage: 1, tier: 1 },
  tulip: { name: 'Lalə', color: '#ffe3b8', mult: 1.2, cost: 1, price: 60, stage: 2, tier: 1 },
  daisy: { name: 'Çobanyastığı', color: '#e3f1ff', mult: 1.5, cost: 1, price: 300, stage: 6, tier: 1 },
  lily: { name: 'Zanbaq', color: '#ffe0f0', mult: 2.5, cost: 1, price: 900, stage: 10, tier: 2 },
  orchid: { name: 'Orxideya', color: '#ecdcff', mult: 4.5, cost: 2, price: 2500, stage: 14, tier: 3 },
  magic: { name: 'Sehrli gül', color: '#d8ecff', mult: 8, cost: 2, price: 6000, stage: 18, tier: 3 },
};
export const CHAIN_ORDER = Object.keys(CHAINS);
const STAGE_NAMES = ['toxumu', 'cücərtisi', 'fidanı', 'qönçəsi'];

export function itemName(item) {
  const chain = CHAINS[item.g || item.c].name;
  if (item.g) return `${chain} kisəsi`;
  return item.l >= MAX_LEVEL ? chain : `${chain} ${STAGE_NAMES[item.l - 1]}`;
}

export const itemValue = (it) => Math.max(1, Math.round(2 ** (it.l - 1) * CHAINS[it.c].mult));
export const xpNeeded = (level) => 8 + 6 * level;

// ---------- Təkmilləşdirmələr (səviyyəli, qiyməti artır) ----------
export const UPGRADES = {
  storage: { name: 'Enerji anbarı', icon: '⚡', desc: 'Maksimum enerji +5', base: 100, grow: 1.55, max: 15, stage: 2 },
  greenhouse: { name: 'Su çəni', icon: '💧', desc: 'Enerji 3 san tez dolur', base: 180, grow: 1.7, max: 5, stage: 3 },
  showcase: { name: 'Vitrin', icon: '🪟', desc: 'Sifariş qazancı +10%', base: 220, grow: 1.5, max: 20, stage: 4 },
  courier: { name: 'Kuryer', icon: '🚲', desc: 'Əlavə sifariş yeri', base: 300, grow: 3.5, max: 2, stage: 3 },
  luck: { name: 'Bərəkətli torpaq', icon: '🍀', desc: '5% şansla toxum yox, cücərti çıxır', base: 400, grow: 1.8, max: 5, stage: 7 },
};
export const upgradePrice = (id, lvl) => Math.round(UPGRADES[id].base * UPGRADES[id].grow ** lvl);

// ---------- Bağlar və dekor yerləri ----------
// x, y: dekorun alt-orta nöqtəsi (səhnənin %), w: eni (%). Seçimlər: qiymət və gözəllik xalı.
const O = (id, name, price, beauty) => ({ id, name, price, beauty });
export const GARDENS = [
  {
    id: 'heyet', name: 'Nənənin həyəti', bg: 'bg1',
    slots: [
      { id: 'beds', name: 'Çiçək ləki', x: 16, y: 97, w: 20, opts: [O('pots', 'Saxsı dibçəklər', 30, 3), O('raised_bed', 'Çiçək ləki', 50, 5)] },
      { id: 'seat', name: 'Oturacaq', x: 45, y: 74, w: 21, opts: [O('bench', 'Taxta skamya', 40, 4), O('swing', 'Yelləncək', 80, 6)] },
      { id: 'water', name: 'Su', x: 71, y: 88, w: 18, opts: [O('birdbath', 'Quş vannası', 50, 4), O('fountain_s', 'Kiçik fəvvarə', 90, 7)] },
      { id: 'focus', name: 'Fokus', x: 84, y: 60, w: 16, opts: [O('rose_arch', 'Gül tağı', 80, 7), O('pomegranate', 'Nar ağacı', 80, 7)] },
      { id: 'life', name: 'Canlılar', x: 30, y: 62, w: 10, opts: [O('birdhouse', 'Quş evi', 40, 4), O('butterfly_bush', 'Kəpənək kolu', 60, 5)] },
      { id: 'light', name: 'İşıq', x: 61, y: 56, w: 5, opts: [O('lantern', 'Fənər', 50, 4)] },
      { id: 'fence', name: 'Çəpər', x: 88, y: 99, w: 22, opts: [O('fence_wood', 'Taxta çəpər', 40, 3), O('picket', 'Ağ çəpər', 70, 5)] },
    ],
  },
  {
    id: 'absheron', name: 'Abşeron bağ evi', bg: 'bg2',
    slots: [
      { id: 'shade', name: 'Kölgəlik', x: 30, y: 62, w: 24, opts: [O('grape_pergola', 'Üzüm talvarı', 270, 12), O('umbrella', 'Çətirli masa', 200, 9)] },
      { id: 'seat', name: 'Oturacaq', x: 55, y: 80, w: 22, opts: [O('tapchan', 'Taxt və xalça', 230, 11), O('samovar', 'Samovarlı çay süfrəsi', 220, 10)] },
      { id: 'tree', name: 'Ağac', x: 86, y: 70, w: 20, opts: [O('fig', 'Əncir ağacı', 180, 8), O('pomegranate', 'Nar ağacı', 180, 8)] },
      { id: 'water', name: 'Su', x: 76, y: 95, w: 17, opts: [O('well', 'Daş quyu', 200, 9), O('jug_fountain', 'Mis səhəng fəvvarə', 250, 11)] },
      { id: 'light', name: 'İşıq', x: 50, y: 50, w: 22, opts: [O('string_lights', 'Girlyand', 160, 8), O('lantern', 'Fənər', 110, 5)] },
      { id: 'life', name: 'Canlılar', x: 18, y: 94, w: 15, opts: [O('cat', 'Yatan pişik', 140, 7), O('chickens', 'Toyuq hini', 180, 8)] },
      { id: 'wall', name: 'Hasar', x: 40, y: 100, w: 22, opts: [O('stone_wall', 'Daş hasar', 140, 6), O('fence_wood', 'Taxta çəpər', 110, 4)] },
    ],
  },
  {
    id: 'bagca', name: 'Çiçək bağçası', bg: 'bg3',
    slots: [
      { id: 'house', name: 'İstixana', x: 78, y: 58, w: 24, opts: [O('greenhouse', 'Şüşə istixana', 630, 18)] },
      { id: 'kiosk', name: 'Satış köşkü', x: 22, y: 70, w: 22, opts: [O('flower_cart', 'Gül arabası', 540, 16), O('baskets', 'Asma səbətlər', 400, 12)] },
      { id: 'seat', name: 'Oturacaq', x: 50, y: 70, w: 20, opts: [O('wicker', 'Hörmə kreslolar', 450, 13), O('bench', 'Taxta skamya', 270, 8)] },
      { id: 'water', name: 'Su', x: 66, y: 92, w: 24, opts: [O('pond', 'Gölməçə və balıq', 580, 17), O('footbridge', 'Taxta körpü', 450, 13)] },
      { id: 'bloom', name: 'Çiçəklik', x: 30, y: 98, w: 24, opts: [O('tulip_planter', 'Lalə ləki', 400, 12), O('lavender', 'Lavanda', 400, 12)] },
      { id: 'tall', name: 'Hündür bitki', x: 93, y: 92, w: 14, opts: [O('sunflowers', 'Günəbaxanlar', 320, 10)] },
      { id: 'life', name: 'Canlılar', x: 8, y: 92, w: 12, opts: [O('beehive', 'Arı pətəyi', 360, 11), O('birdhouse', 'Quş evi', 220, 7)] },
    ],
  },
  {
    id: 'malikane', name: 'Malikanə bağı', bg: 'bg4',
    slots: [
      { id: 'fountain', name: 'Fəvvarə', x: 50, y: 74, w: 24, opts: [O('fountain_grand', 'Mərmər fəvvarə', 1170, 30)] },
      { id: 'gate', name: 'Darvaza', x: 50, y: 100, w: 26, opts: [O('gate', 'Dəmir darvaza', 780, 20), O('hedge_arch', 'Yaşıl tağ', 720, 19)] },
      { id: 'statue', name: 'Heykəl', x: 20, y: 66, w: 11, opts: [O('statue', 'Mərmər heykəl', 840, 22), O('topiary', 'Spiral kollar', 650, 17)] },
      { id: 'gazebo', name: 'Çardaq', x: 82, y: 66, w: 22, opts: [O('gazebo', 'Ağ çardaq', 1040, 27)] },
      { id: 'seat', name: 'Oturacaq', x: 26, y: 92, w: 20, opts: [O('marble_bench', 'Mərmər skamya', 580, 15), O('wicker', 'Hörmə kreslolar', 520, 13)] },
      { id: 'pond', name: 'Hovuz', x: 78, y: 96, w: 26, opts: [O('pond_bridge', 'Körpülü hovuz', 980, 25)] },
      { id: 'life', name: 'Canlılar', x: 63, y: 90, w: 13, opts: [O('swans', 'Qu quşları', 650, 17), O('beehive', 'Arı pətəyi', 460, 12)] },
    ],
  },
  {
    id: 'sehrli', name: 'Sehrli bağ', bg: 'bg5',
    slots: [
      { id: 'fountain', name: 'Fəvvarə', x: 50, y: 76, w: 22, opts: [O('crystal_fountain', 'Kristal fəvvarə', 2980, 45)] },
      { id: 'tree', name: 'Ağac', x: 15, y: 70, w: 24, opts: [O('glow_tree', 'İşıq saçan ağac', 2550, 40)] },
      { id: 'gazebo', name: 'Çardaq', x: 84, y: 68, w: 22, opts: [O('moon_gazebo', 'Ay çardağı', 2720, 42)] },
      { id: 'arch', name: 'Tağ', x: 50, y: 56, w: 14, opts: [O('magic_arch', 'Sehrli tağ', 2120, 34), O('crystal_statue', 'Kristal çiçək', 2120, 34)] },
      { id: 'lake', name: 'Göl', x: 70, y: 97, w: 26, opts: [O('magic_lake', 'Lotus gölü', 2550, 40)] },
      { id: 'glow', name: 'İşıq', x: 30, y: 97, w: 18, opts: [O('mushrooms', 'İşıqlı göbələklər', 1700, 28), O('floating_lanterns', 'Uçan fənərlər', 1870, 30)] },
      { id: 'home', name: 'Pəri evi', x: 92, y: 98, w: 13, opts: [O('fairy_house', 'Pəri evi', 2040, 32)] },
    ],
  },
];


// Telefon (portret) görünüşü üçün dekor yerləri: fon 3:2 şəkildir və ortadan kəsilir, ona görə
// hər bağ üçün ayrıca [x, y, w] (səhnənin %-i, y: alt nöqtə). Arxa cərgə kiçik, ön cərgə böyükdür.
export const PORTRAIT_SLOTS = {
  heyet: { seat: [25, 46, 33], light: [44, 50, 7], life: [62, 47, 14], focus: [79, 64, 28], water: [50, 76, 27], beds: [21, 95, 34], fence: [84, 97, 28] },
  absheron: { shade: [28, 63, 36], light: [50, 49, 34], tree: [83, 60, 30], seat: [52, 78, 30], water: [83, 93, 22], life: [20, 90, 20], wall: [45, 100, 30] },
  bagca: { house: [74, 58, 38], kiosk: [26, 62, 34], seat: [47, 78, 30], water: [75, 93, 30], bloom: [20, 95, 30], tall: [90, 40, 15], life: [12, 42, 13] },
  malikane: { fountain: [50, 66, 34], gate: [32, 100, 32], statue: [16, 58, 16], gazebo: [82, 64, 34], seat: [22, 79, 26], pond: [79, 94, 32], life: [56, 84, 16] },
  sehrli: { fountain: [50, 70, 32], tree: [20, 68, 34], gazebo: [82, 64, 34], arch: [50, 50, 22], lake: [62, 96, 36], glow: [24, 94, 26], home: [91, 80, 18] },
};

// ---------- Müştərilər ----------
// minP: lazım olan şöhrət, n: əşya sayı, lv: səviyyə aralığı, pay: ödəniş əmsalı, pref: zəncir seçimi.
export const CUSTOMERS = {
  student: { name: 'Tələbə', icon: '🎒', minP: 0, n: [1, 1], lv: [2, 3], pay: 0.9, pref: 'low' },
  neighbor: { name: 'Qonşu', icon: '🏡', minP: 0, n: [1, 2], lv: [2, 4], pay: 1, pref: 'any' },
  office: { name: 'Ofis', icon: '💼', minP: 4, n: [2, 2], lv: [3, 4], pay: 1.1, pref: 'any' },
  restaurant: { name: 'Restoran', icon: '🍽️', minP: 7, n: [2, 3], lv: [3, 5], pay: 1.2, pref: 'any' },
  collector: { name: 'Kolleksiyaçı', icon: '🧐', minP: 10, n: [1, 1], lv: [5, 5], pay: 1.4, pref: 'high' },
  // Xüsusi hadisələr: vaxtı məhduddur, ikiqat XP.
  vip: { name: 'VIP müştəri', icon: '👑', special: true, stage: 5, n: [1, 2], lv: [4, 5], pay: 2, pref: 'high', mins: 6 },
  wedding: { name: 'Toy sifarişi', icon: '💍', special: true, stage: 9, n: [3, 4], lv: [3, 5], pay: 1.8, pref: 'any', mins: 12 },
  holiday: { name: 'Bayram tədbiri', icon: '🎉', special: true, stage: 3, n: [2, 3], lv: [3, 4], pay: 1.6, pref: 'any', mins: 9 },
};

const NAMES = PEOPLE.map(p => p.name);
const MSGS = {
  student: ['Müəllimimə təşəkkür', 'Qrup yoldaşımın ad günü', 'İmtahandan keçdim!', 'Yataqxanaya bir az rəng'],
  neighbor: ['Anama ad günü üçün', 'Qonşuya xoş gəldin', 'Nənəmə bayram təbriki', 'Sadəcə xoşuma gəlir', 'Xəstəxanaya ziyarət'],
  office: ['Ofisin qəbul masasına', 'İclas zalına dekor', 'Yeni müdirə təbrik', 'Şirkətin ad günü'],
  restaurant: ['Masalara təzə gül', 'Axşam ziyafəti üçün', 'Terrasa dekor', 'Yeni menyu açılışı'],
  collector: ['Nadir çiçək kolleksiyama', 'Sərgi üçün ən gözəli', 'Bu növü çoxdan axtarıram'],
  vip: ['Səfirlikdə qəbul var, tez lazımdır!', 'Konsert ulduzuna buket', 'Böyük şirkətin açılışı'],
  wedding: ['Gəlin buketi və masalar', 'Nişan mərasimi', 'Toy zalı üçün çiçəklər'],
  holiday: ['Bayram şənliyi üçün', 'Məktəb tədbiri', 'Şəhər festivalı'],
};

// ---------- Mövsümi tədbirlər (real tarixə görə) ----------
export const SEASONS = [
  { id: 'newyear', name: 'Yeni il', icon: '❄️', from: [12, 15], to: [1, 10], msg: 'Yeni il süfrəsinə' },
  { id: 'love', name: 'Sevgililər günü', icon: '💝', from: [2, 7], to: [2, 14], msg: 'Sevgilimə sürpriz' },
  { id: 'march8', name: '8 Mart', icon: '🌷', from: [3, 1], to: [3, 8], msg: 'Anama 8 Mart hədiyyəsi' },
  { id: 'novruz', name: 'Novruz', icon: '🔥', from: [3, 15], to: [3, 25], msg: 'Novruz xonçasına' },
  { id: 'summer', name: 'Yay festivalı', icon: '☀️', from: [7, 1], to: [7, 15], msg: 'Dəniz kənarında şənlik' },
  { id: 'school', name: 'Bilik günü', icon: '🎓', from: [9, 1], to: [9, 5], msg: 'Müəllimə 15 Sentyabr buketi' },
];

export function seasonOf(now = Date.now()) {
  const d = new Date(now);
  const md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  for (const s of SEASONS) {
    const a = s.from[0] * 100 + s.from[1];
    const b = s.to[0] * 100 + s.to[1];
    if (a <= b ? md >= a && md <= b : md >= a || md <= b) return s;
  }
  return null;
}

// ---------- Mərhələlər (hekayə) ----------
// Hədəf tipləri: orders, coins (mərhələdə qazanılan), bloom (c: zəncir və ya 'any'), special (k: tip və ya 'any'),
// decor (bu bağda yerləşdirilmiş dekor), garden (bağ tam), chain (zəncir açılıb), level, upgrade (cəmi səviyyə).
export const STAGES = [
  { g: 0, title: 'Nənənin məktubu', story: 'Nənən sənə köhnə həyətini və bir kisə qızılgül toxumu tapşırıb. Həyət baxımsızdır, amma torpaq canlıdır. Qonşular artıq gül soruşur!', goals: [{ t: 'orders', n: 2 }], reward: { coins: 30, energy: 10 } },
  { g: 0, title: 'İlk gözəllik', story: 'Pulun ilk dəfə cibində cingildəyir. Həyətə bir-iki gözəl şey qoy, bir də bazardan lalə toxumu al.', goals: [{ t: 'decor', n: 2 }, { t: 'chain', c: 'tulip' }], reward: { coins: 40, energy: 15 } },
  { g: 0, title: 'Qonşular gəlir', story: 'Həyət gözəlləşdikcə səni tanıyırlar. Gözəllik şöhrət gətirir, şöhrət isə daha səxavətli müştəri.', goals: [{ t: 'orders', n: 6 }, { t: 'decor', n: 4 }], reward: { coins: 60, energy: 20 } },
  { g: 0, title: 'Həyət çiçəkləndi', story: 'Bütün həyəti qaydaya sal. Deyirlər, Abşeronda bir bağ evinin sahibi səni axtarır...', goals: [{ t: 'garden' }, { t: 'bloom', c: 'any', n: 2 }], reward: { coins: 120, energy: 20 }, move: true },
  { g: 1, title: 'Abşeron bağı', story: 'Dəniz küləyi, qum, əncir qoxusu. Bağ evinin sahibi işi sənə tapşırdı. Bu yaxınlarda VIP müştərilər də gəlməyə başlayacaq: onların vaxtı azdır!', goals: [{ t: 'orders', n: 5 }, { t: 'special', k: 'vip', n: 1 }], reward: { coins: 150, energy: 25 } },
  { g: 1, title: 'Ağ ləçəklər', story: 'Çobanyastığı Abşeron günəşini sevir. Kisəni al və bağa bir neçə dekor qoy.', goals: [{ t: 'chain', c: 'daisy' }, { t: 'decor', n: 3 }], reward: { coins: 180, energy: 25 } },
  { g: 1, title: 'Çay süfrəsi', story: 'Qonaqlar talvarın altında çay içmək istəyir. İşi böyüt.', goals: [{ t: 'coins', n: 700 }, { t: 'decor', n: 5 }], reward: { coins: 220, energy: 25 } },
  { g: 1, title: 'Bağ evi hazırdır', story: 'Bağ evini tamamla. Şəhərdə bir çiçək bağçası satılır, sahibi sənin adını eşidib.', goals: [{ t: 'garden' }, { t: 'bloom', c: 'daisy', n: 2 }], reward: { coins: 300, energy: 30 }, move: true },
  { g: 2, title: 'Çiçək bağçası', story: 'İstixana, satış köşkü, arılar. Burada artıq toy sifarişləri də gəlir!', goals: [{ t: 'orders', n: 8 }, { t: 'special', k: 'wedding', n: 1 }], reward: { coins: 320, energy: 30 } },
  { g: 2, title: 'Zanbaq', story: 'Zanbaq bahalıdır və restoranlar onu çox sevir.', goals: [{ t: 'chain', c: 'lily' }, { t: 'decor', n: 3 }, { t: 'upgrade', n: 4 }], reward: { coins: 380, energy: 30 } },
  { g: 2, title: 'Böyük həftə', story: 'Şəhərdə tədbirlər bir-birini əvəz edir. Xüsusi sifarişləri qaçırma.', goals: [{ t: 'special', k: 'any', n: 2 }, { t: 'coins', n: 2000 }], reward: { coins: 450, energy: 30 } },
  { g: 2, title: 'Bağça tamamdır', story: 'Bağçanı tamamla. Malikanənin sahibi qapını döyür: "Bağımı sənə etibar edirəm."', goals: [{ t: 'garden' }, { t: 'bloom', c: 'lily', n: 3 }], reward: { coins: 600, energy: 35 }, move: true },
  { g: 3, title: 'Malikanəyə dəvət', story: 'Geniş çəmənlik, sərv ağacları və boş qalmış böyük meydança. Burada hər şey möhtəşəm olmalıdır.', goals: [{ t: 'orders', n: 10 }, { t: 'decor', n: 2 }], reward: { coins: 700, energy: 35 } },
  { g: 3, title: 'Orxideya', story: 'Kolleksiyaçılar orxideya üçün böyük pul verir. Kisəsi bahadır, amma dəyər.', goals: [{ t: 'chain', c: 'orchid' }, { t: 'decor', n: 4 }], reward: { coins: 800, energy: 35 } },
  { g: 3, title: 'Böyük toy', story: 'Malikanədə şəhərin ən böyük toyu olacaq. Bütün buketlər səndən!', goals: [{ t: 'special', k: 'wedding', n: 2 }, { t: 'coins', n: 6000 }], reward: { coins: 1000, energy: 40 } },
  { g: 3, title: 'Malikanə parlayır', story: 'Malikanəni tamamla. Köhnə bir xəritə tapdın: şəhərin kənarında unudulmuş sehrli bağ...', goals: [{ t: 'garden' }, { t: 'bloom', c: 'orchid', n: 1 }], reward: { coins: 1500, energy: 40 }, move: true },
  { g: 4, title: 'Sehrli bağ', story: 'Burada çiçəklər gecə işıq saçır. Bağı oyatmaq üçün çox iş var.', goals: [{ t: 'orders', n: 12 }, { t: 'special', k: 'vip', n: 2 }], reward: { coins: 1800, energy: 40 } },
  { g: 4, title: 'Sehrli toxum', story: 'Sehrli gülün toxumu ən bahalısıdır. Onu alanda bağın ürəyi döyünməyə başlayacaq.', goals: [{ t: 'chain', c: 'magic' }, { t: 'decor', n: 3 }], reward: { coins: 2000, energy: 40 } },
  { g: 4, title: 'Kolleksiya', story: 'Bütün şəhər sənin sehrli güllərindən danışır.', goals: [{ t: 'bloom', c: 'magic', n: 1 }, { t: 'coins', n: 15000 }], reward: { coins: 2500, energy: 50 } },
  { g: 4, title: 'Bağların ustası', story: 'Sehrli bağı tamamla. Bundan sonra yol sonsuzdur: hər mərhələ yeni hədəf, hər mövsüm yeni bayram!', goals: [{ t: 'garden' }, { t: 'orders', n: 15 }], reward: { coins: 4000, energy: 60 } },
];

// Limitsiz rejim (21+): mərhələnin nömrəsindən deterministik hədəflər.
export function stageDef(n) {
  if (n <= STORY_STAGES) return STAGES[n - 1];
  const k = n - STORY_STAGES;
  const s = { rng: (n * 2654435761) >>> 0 };
  const festival = k % 5 === 0;
  const pool = [
    { t: 'orders', n: Math.min(40, 10 + 2 * k) },
    { t: 'coins', n: Math.round(Math.min(400000, 8000 * 1.12 ** k) / 100) * 100 },
    { t: 'bloom', c: ['lily', 'orchid', 'magic'][Math.floor(rand(s) * 3)], n: 1 + Math.floor(k / 5) },
    { t: 'special', k: 'any', n: 1 + Math.floor(k / 6) },
  ];
  const a = Math.floor(rand(s) * pool.length);
  let b = Math.floor(rand(s) * (pool.length - 1));
  if (b >= a) b++;
  const goals = [pool[a], pool[b]];
  const mult = festival ? 2 : 1;
  return {
    g: GARDENS.length - 1,
    endless: true,
    festival,
    title: festival ? `🎉 Bayram mərhələsi ${n}` : `Mərhələ ${n}`,
    story: festival
      ? 'Bayram mərhələsi: xüsusi sifarişlər tez-tez gəlir, mükafat ikiqatdır!'
      : 'Limitsiz rejim: hər mərhələ bir az daha çətin, mükafat bir az daha böyük.',
    goals,
    reward: { coins: (2500 + 300 * k) * mult, energy: 40 + 5 * Math.min(k, 8) },
  };
}

// ---------- Təsadüf (mulberry32, deterministik) ----------
export function rand(state) {
  let t = (state.rng = (state.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const randInt = (s, a, b) => a + Math.floor(rand(s) * (b - a + 1));
const pick = (s, arr) => arr[Math.floor(rand(s) * arr.length)];

// ---------- Vəziyyət ----------
const freshProgress = () => ({ orders: 0, coins: 0, blooms: {}, special: {} });

export function newGame(seed = Date.now(), now = Date.now(), player = { name: 'Qonaq', guest: true }) {
  const state = {
    v: 3,
    daily: { day: "", streak: 0 },
    rng: seed >>> 0,
    player,
    coins: 0,
    xp: 0,
    level: 1,
    energy: START_ENERGY,
    energyTs: now,
    board: Array(CELLS).fill(null),
    orders: [],
    nextOrderId: 1,
    unlocked: ['rose'],
    upg: { storage: 0, greenhouse: 0, showcase: 0, courier: 0, luck: 0 },
    garden: 0,
    decor: {},
    owned: {},
    stage: 1,
    sp: freshProgress(),
    ads: { day: '', n: 0 },
    stats: { taps: 0, merges: 0, orders: 0, sold: 0, earned: 0, specials: 0, created: now },
    settings: { sound: true },
  };
  state.board[Math.floor(CELLS / 2) - Math.floor(COLS / 2)] = { g: 'rose' };
  state.board[0] = { c: 'rose', l: 1 };
  state.board[1] = { c: 'rose', l: 1 };
  state.board[2] = { c: 'rose', l: 2 };
  fillOrders(state, now);
  return state;
}

export const maxEnergy = (s) => START_ENERGY + 5 * s.upg.storage;
export const regenMs = (s) => BASE_REGEN_MS - 3000 * s.upg.greenhouse;
export const orderSlots = (s) => 3 + s.upg.courier;

export function beauty(state) {
  let b = 0;
  GARDENS.forEach((g) => {
    const d = state.decor[g.id] || {};
    for (const slot of g.slots) {
      const o = d[slot.id] && slot.opts.find((x) => x.id === d[slot.id]);
      if (o) b += o.beauty;
    }
  });
  return b;
}

// Şöhrət: səviyyə + bağların gözəlliyi. Müştəri keyfiyyətini və sifariş səviyyəsini təyin edir.
export const prestige = (s) => s.level + Math.floor(beauty(s) / 25);
export const levelCap = (s) => Math.min(MAX_LEVEL, Math.max(3, 2 + Math.floor(prestige(s) / 2)));
// Gözəllik bonusu: hər 50 gözəllik sifariş qazancına +5% (maks. +60%).
export const beautyBonus = (s) => Math.min(0.6, Math.floor(beauty(s) / 50) * 0.05);

function chainFor(state, pref) {
  const u = CHAIN_ORDER.filter((c) => state.unlocked.includes(c));
  if (pref === 'low') return pick(state, u.slice(0, 3));
  if (pref === 'high') return pick(state, u.slice(-2));
  // Yeni açılan bahalı zəncirlər bir az daha tez-tez istənsin.
  const w = u.map((c, i) => 1 + i * 0.35);
  let r = rand(state) * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < u.length; i++) if ((r -= w[i]) < 0) return u[i];
  return u[u.length - 1];
}

function pickKind(state, now) {
  const hasSpecial = state.orders.some((o) => CUSTOMERS[o.kind].special);
  const def = stageDef(state.stage);
  if (!hasSpecial) {
    const season = seasonOf(now);
    const r = rand(state);
    const boost = def.festival ? 2 : 1;
    if (state.stage >= CUSTOMERS.vip.stage && r < 0.1 * boost) return 'vip';
    if (state.stage >= CUSTOMERS.wedding.stage && r < 0.17 * boost) return 'wedding';
    if ((season || def.festival) && state.stage >= CUSTOMERS.holiday.stage && r < 0.27 * boost) return 'holiday';
    // Mərhələ xüsusi sifariş tələb edirsə, onu daha tez gətir.
    const want = def.goals.find((g) => g.t === 'special');
    if (want && r < 0.4) {
      if (want.k === 'any') return state.stage >= CUSTOMERS.wedding.stage && rand(state) < 0.5 ? 'wedding' : 'vip';
      if (state.stage >= CUSTOMERS[want.k].stage) return want.k;
    }
  }
  const p = prestige(state);
  const kinds = Object.entries(CUSTOMERS).filter(([, c]) => !c.special && p >= c.minP);
  const w = kinds.map(([id, c]) => (id === 'student' ? Math.max(0.3, 3 - p / 3) : 1.5 + Math.min(2, (p - c.minP) / 4)));
  let r = rand(state) * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < kinds.length; i++) if ((r -= w[i]) < 0) return kinds[i][0];
  return kinds[kinds.length - 1][0];
}

export function makeOrder(state, now = Date.now(), kind = pickKind(state, now)) {
  const c = CUSTOMERS[kind];
  const cap = levelCap(state);
  const count = randInt(state, c.n[0], c.n[1]);
  const items = [];
  for (let i = 0; i < count; i++) {
    const hi = Math.min(c.lv[1], cap);
    const lo = Math.min(c.lv[0], hi);
    items.push({ c: chainFor(state, c.pref), l: randInt(state, lo, hi) });
  }
  items.sort((a, b) => b.l - a.l);
  const base = items.reduce((s, it) => s + itemValue(it), 0) * 3 * c.pay + 2;
  const coins = Math.round(base * (1 + 0.1 * state.upg.showcase + beautyBonus(state)));
  const xp = items.reduce((s, it) => s + it.l, 0) * (c.special ? 2 : 1);
  const season = kind === 'holiday' ? seasonOf(now) : null;
  const msg = season ? season.msg : pick(state, MSGS[kind]);
  const order = { id: state.nextOrderId++, kind, name: pick(state, NAMES), msg, items, coins, xp };
  if (c.mins) order.expires = now + c.mins * 60_000;
  return order;
}

export function fillOrders(state, now = Date.now()) {
  while (state.orders.length < orderSlots(state)) state.orders.push(makeOrder(state, now));
}

// Vaxtı keçmiş xüsusi sifarişlər gedir (cəza yoxdur, sadəcə fürsət itir).
export function expireOrders(state, now = Date.now()) {
  const gone = state.orders.filter((o) => o.expires && o.expires <= now);
  if (!gone.length) return [];
  state.orders = state.orders.filter((o) => !(o.expires && o.expires <= now));
  fillOrders(state, now);
  return gone;
}

// Oyunçu istəmədiyi sifarişi rədd edə bilər: ilişib qalmasın.
export function skipOrder(state, idx, now = Date.now()) {
  if (!state.orders[idx]) return false;
  state.orders.splice(idx, 1);
  fillOrders(state, now);
  return true;
}

// ---------- Enerji ----------
export function regenEnergy(state, now = Date.now()) {
  const max = maxEnergy(state);
  if (state.energy >= max) {
    state.energyTs = now;
    return;
  }
  const ms = regenMs(state);
  const gained = Math.floor((now - state.energyTs) / ms);
  if (gained > 0) {
    state.energy = Math.min(max, state.energy + gained);
    state.energyTs = state.energy >= max ? now : state.energyTs + gained * ms;
  }
}

export function msToNextEnergy(state, now = Date.now()) {
  if (state.energy >= maxEnergy(state)) return 0;
  return Math.max(0, regenMs(state) - (now - state.energyTs));
}

// ---------- Lövhə ----------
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
  const cost = CHAINS[gen.g].cost;
  if (state.energy < cost) return { ok: false, reason: 'no-energy' };
  const spot = nearestEmpty(state, idx);
  if (spot < 0) return { ok: false, reason: 'board-full' };
  if (state.energy >= maxEnergy(state)) state.energyTs = now;
  state.energy -= cost;
  const lucky = rand(state) < 0.05 * state.upg.luck;
  state.board[spot] = { c: gen.g, l: lucky ? 2 : 1 };
  state.stats.taps++;
  return { ok: true, spot, lucky };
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
    const l = a.l + 1;
    state.board[to] = { c: a.c, l };
    state.board[from] = null;
    state.stats.merges++;
    if (l === MAX_LEVEL) state.sp.blooms[a.c] = (state.sp.blooms[a.c] || 0) + 1;
    return 'merge';
  }
  state.board[to] = a;
  state.board[from] = b;
  return 'swap';
}

export function earn(state, n) {
  state.coins += n;
  state.sp.coins += n;
  state.stats.earned += n;
}

export function sellItem(state, idx) {
  const it = state.board[idx];
  if (!it || it.g) return 0;
  const v = itemValue(it);
  earn(state, v);
  state.board[idx] = null;
  state.stats.sold++;
  return v;
}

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
    earn(state, 5 * state.level);
    ups.push(state.level);
  }
  return ups;
}

export function fulfillOrder(state, orderIdx, now = Date.now()) {
  const order = state.orders[orderIdx];
  if (!order) return { ok: false };
  if (order.expires && order.expires <= now) return { ok: false, reason: 'expired' };
  const cells = findOrderCells(state, order);
  if (!cells) return { ok: false };
  cells.forEach((i) => (state.board[i] = null));
  earn(state, order.coins);
  const levelUps = addXp(state, order.xp);
  state.orders.splice(orderIdx, 1);
  state.stats.orders++;
  state.sp.orders++;
  if (CUSTOMERS[order.kind].special) {
    state.sp.special[order.kind] = (state.sp.special[order.kind] || 0) + 1;
    state.stats.specials++;
  }
  fillOrders(state, now);
  return { ok: true, coins: order.coins, xp: order.xp, levelUps, cells, order };
}

// ---------- Dükan: zəncirlər və təkmilləşdirmələr ----------
export function buyChain(state, c) {
  const ch = CHAINS[c];
  if (!ch) return { ok: false, reason: 'unknown' };
  if (state.unlocked.includes(c)) return { ok: false, reason: 'owned' };
  if (state.stage < ch.stage) return { ok: false, reason: 'stage' };
  if (state.coins < ch.price) return { ok: false, reason: 'coins' };
  const spot = nearestEmpty(state, CELLS - 1);
  if (spot < 0) return { ok: false, reason: 'board-full' };
  state.board[spot] = { g: c };
  state.unlocked.push(c);
  state.coins -= ch.price;
  return { ok: true, spot };
}

export function buyUpgrade(state, id) {
  const u = UPGRADES[id];
  if (!u) return { ok: false, reason: 'unknown' };
  const lvl = state.upg[id];
  if (lvl >= u.max) return { ok: false, reason: 'max' };
  if (state.stage < u.stage) return { ok: false, reason: 'stage' };
  const price = upgradePrice(id, lvl);
  if (state.coins < price) return { ok: false, reason: 'coins' };
  state.coins -= price;
  state.upg[id]++;
  if (id === 'courier') fillOrders(state);
  return { ok: true };
}

// ---------- Bağ: dekor yerləşdirmək ----------
export const gardenFilled = (s, gi) => {
  const g = GARDENS[gi];
  const d = s.decor[g.id] || {};
  return g.slots.filter((x) => d[x.id]).length;
};
export const gardenDone = (s, gi) => gardenFilled(s, gi) === GARDENS[gi].slots.length;

// Seçimin qiyməti: əvvəl alınıbsa (bu yerdə), dəyişmək pulsuzdur.
export function decorPrice(state, gi, slotId, optId) {
  const g = GARDENS[gi];
  const slot = g.slots.find((x) => x.id === slotId);
  const opt = slot && slot.opts.find((o) => o.id === optId);
  if (!opt) return null;
  return state.owned[`${g.id}.${slotId}.${optId}`] ? 0 : opt.price;
}

export function placeDecor(state, gi, slotId, optId) {
  if (gi > state.garden || !GARDENS[gi]) return { ok: false, reason: 'locked' };
  const g = GARDENS[gi];
  const price = decorPrice(state, gi, slotId, optId);
  if (price === null) return { ok: false, reason: 'unknown' };
  const d = (state.decor[g.id] ||= {});
  if (d[slotId] === optId) return { ok: false, reason: 'placed' };
  if (state.coins < price) return { ok: false, reason: 'coins' };
  state.coins -= price;
  d[slotId] = optId;
  state.owned[`${g.id}.${slotId}.${optId}`] = true;
  return { ok: true, price, beauty: g.slots.find((x) => x.id === slotId).opts.find((o) => o.id === optId).beauty };
}

// ---------- Mərhələ hədəfləri ----------
export function goalProgress(state, goal) {
  const def = stageDef(state.stage);
  switch (goal.t) {
    case 'orders':
      return [state.sp.orders, goal.n];
    case 'coins':
      return [state.sp.coins, goal.n];
    case 'bloom': {
      const b = state.sp.blooms;
      const cur = goal.c === 'any' ? Object.values(b).reduce((x, y) => x + y, 0) : b[goal.c] || 0;
      return [cur, goal.n];
    }
    case 'special': {
      const sp = state.sp.special;
      const cur = goal.k === 'any' ? Object.values(sp).reduce((x, y) => x + y, 0) : sp[goal.k] || 0;
      return [cur, goal.n];
    }
    case 'decor':
      return [gardenFilled(state, def.g), goal.n];
    case 'garden':
      return [gardenFilled(state, def.g), GARDENS[def.g].slots.length];
    case 'chain':
      return [state.unlocked.includes(goal.c) ? 1 : 0, 1];
    case 'level':
      return [state.level, goal.n];
    case 'upgrade':
      return [Object.values(state.upg).reduce((a, b) => a + b, 0), goal.n];
    default:
      return [0, 1];
  }
}

export function goalText(goal) {
  const C = (c) => (c === 'any' ? 'istənilən çiçək' : CHAINS[c].name);
  switch (goal.t) {
    case 'orders': return `${goal.n} sifariş göndər`;
    case 'coins': return `Bu mərhələdə ${goal.n} 🪙 qazan`;
    case 'bloom': return `${goal.n} dəfə ${C(goal.c)} açdır (5-ci səviyyə)`;
    case 'special': return `${goal.n} ${goal.k === 'any' ? 'xüsusi sifariş' : CUSTOMERS[goal.k].name.toLowerCase()} tamamla`;
    case 'decor': return `Bağa ${goal.n} dekor qoy`;
    case 'garden': return 'Bağın bütün yerlərini bəzə';
    case 'chain': return `${C(goal.c)} kisəsini al`;
    case 'level': return `Şöhrət səviyyəsi ${goal.n}`;
    case 'upgrade': return `Dükanda ${goal.n} təkmilləşdirmə`;
    default: return '?';
  }
}

export function stageReady(state) {
  return stageDef(state.stage).goals.every((g) => {
    const [cur, need] = goalProgress(state, g);
    return cur >= need;
  });
}

export function claimStage(state, now = Date.now()) {
  if (!stageReady(state)) return { ok: false };
  const def = stageDef(state.stage);
  state.coins += def.reward.coins;
  state.stats.earned += def.reward.coins;
  state.energy += def.reward.energy;
  let moved = false;
  if (def.move && state.garden < GARDENS.length - 1) {
    state.garden++;
    moved = true;
  }
  state.stage++;
  state.sp = freshProgress();
  fillOrders(state, now);
  return { ok: true, reward: def.reward, moved, stage: state.stage };
}

// ---------- Mükafatlı reklam (prototipdə simulyasiya) ----------
const dayKey = (now) => new Date(now).toISOString().slice(0, 10);

export function adsLeft(state, now = Date.now()) {
  return state.ads.day === dayKey(now) ? ADS_PER_DAY - state.ads.n : ADS_PER_DAY;
}

export function rewardAd(state, now = Date.now()) {
  if (adsLeft(state, now) <= 0) return false;
  const d = dayKey(now);
  if (state.ads.day !== d) state.ads = { day: d, n: 0 };
  state.ads.n++;
  regenEnergy(state, now);
  state.energy += AD_ENERGY;
  return true;
}

// ---------- Saxlama ----------
export function serialize(state) {
  return JSON.stringify(state);
}

export function deserialize(json) {
  try {
    const s = JSON.parse(json);
    if (!s || ![2, 3].includes(s.v) || !Array.isArray(s.board) || s.board.length !== CELLS) return null;
    s.v = 3;
    s.daily ||= { day: "", streak: 0 };
    return s;
  } catch {
    return null;
  }
}

// UTC gün sərhədi: saatı geri çəkmək ikinci mükafat vermir.
export function claimDaily(state, now = Date.now()) {
  const day = dayKey(now);
  if (state.daily.day >= day) return { ok: false };
  const yesterday = dayKey(now - 86400000);
  state.daily.streak = state.daily.day === yesterday ? state.daily.streak % 7 + 1 : 1;
  state.daily.day = day;
  const coins = 20 + state.daily.streak * 5;
  state.coins += coins;
  state.energy += 5;
  return { ok: true, coins, energy: 5 };
}
export const dailyAvailable = (state, now = Date.now()) => state.daily.day < dayKey(now);
