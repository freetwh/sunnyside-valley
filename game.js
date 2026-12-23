'use strict';
/* ============================================================================
   晨露谷 · Sunnyside Valley
   A cozy pixel farming sim built on the Sunnyside World asset packs.
   ========================================================================== */

// ------------------------------------------------------------------ utilities
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const dist = (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ------------------------------------------------------------------ constants
const WORLD_W = 960, WORLD_H = 640, VIEW_W = 640, VIEW_H = 360, SCALE = 2;
const SAVE_KEY = 'sunnyside_valley_save_v1';
const TIME_START = 360, TIME_END = 1560, MIN_PER_SEC = 2.2;
const FARM = { c0: 12, c1: 26, r0: 15, r1: 22 };
const POND = { x: 710, y: 336, rx: 88, ry: 58 };
const DIRV = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const SEED_ORDER = ['parsnip', 'radish', 'carrot', 'wheat', 'kale', 'beetroot', 'potato', 'cabbage', 'cauliflower', 'sunflower', 'pumpkin'];

const CROPS = {
  parsnip:     { name: '防风草',   days: 3, seedPrice: 20, price: 40,  desc: '清甜细嫩，新手农夫的骄傲。' },
  radish:      { name: '樱桃萝卜', days: 3, seedPrice: 25, price: 55,  desc: '红彤彤的小萝卜，脆生生的。' },
  carrot:      { name: '胡萝卜',   days: 4, seedPrice: 30, price: 55,  desc: '又甜又脆，兔子看了都走不动路。' },
  wheat:       { name: '小麦',     days: 4, seedPrice: 20, price: 45,  desc: '金灿灿的麦穗，风一吹就沙沙响。' },
  kale:        { name: '羽衣甘蓝', days: 4, seedPrice: 35, price: 70,  desc: '叶子卷卷的，营养满满。' },
  beetroot:    { name: '甜菜根',   days: 4, seedPrice: 40, price: 85,  desc: '紫红色的宝藏，越煮越甜。' },
  potato:      { name: '土豆',     days: 5, seedPrice: 40, price: 80,  desc: '朴实无华，却是餐桌上的主角。' },
  cabbage:     { name: '卷心菜',   days: 5, seedPrice: 50, price: 100, desc: '圆滚滚、沉甸甸的一颗。' },
  cauliflower: { name: '花椰菜',   days: 5, seedPrice: 55, price: 110, desc: '雪白的花球，像一朵落在田里的云。' },
  sunflower:   { name: '向日葵',   days: 5, seedPrice: 55, price: 120, desc: '永远朝着太阳笑的黄色大花。' },
  pumpkin:     { name: '南瓜',     days: 6, seedPrice: 80, price: 170, desc: '慢工出细活，能长成沉甸甸的大南瓜。' },
};

const ITEMS = {
  fish:  { name: '溪流鲜鱼', price: 45, icon: 'assets/items/fish.png',  desc: '池塘里现钓的河鲜，肉质紧实。' },
  egg:   { name: '土鸡蛋',   price: 25, icon: 'assets/items/egg.png',   desc: '鸡舍清晨的馈赠，圆滚滚的。' },
  milk:  { name: '鲜牛奶',   price: 60, icon: 'assets/items/milk.png',  desc: '奶牛今天心情不错，奶香浓郁。' },
  wood:  { name: '木材',     price: 8,  icon: 'assets/items/wood.png',  desc: '砍树得到的木料，可以卖点零花钱。' },
  stone: { name: '石块',     price: 5,  icon: 'assets/items/rock.png',  desc: '敲碎田里的石头得到，沉甸甸的。' },
};
const ITEM_ICON = {};
SEED_ORDER.forEach((t) => { ITEM_ICON[t] = `assets/crops/${t}_05.png`; });
Object.keys(ITEMS).forEach((k) => { ITEM_ICON[k] = ITEMS[k].icon; });

const TOOLS = [
  { id: 'hoe',      name: '锄头', key: '1', icon: 'assets/ui/shovel.png' },
  { id: 'watering', name: '水壶', key: '2', icon: 'assets/ui/water.png' },
  { id: 'seeds',    name: '种子', key: '3', icon: null },
  { id: 'axe',      name: '斧头', key: '4', icon: 'assets/ui/axe.png' },
  { id: 'pickaxe',  name: '镐子', key: '5', icon: 'assets/ui/pickaxe.png' },
  { id: 'fishing',  name: '钓竿', key: '6', icon: 'assets/ui/rod.png' },
];
const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]));

const EGG_SPOTS = [{ x: 122, y: 449 }, { x: 140, y: 457 }, { x: 156, y: 434 }];
const LAMPS = [[244, 188], [320, 228], [448, 226], [508, 230], [640, 228], [812, 228], [890, 226], [572, 360], [730, 274], [96, 374], [92, 198]];
const LIGHTS = [
  { x: 160, y: 146, r: 55, s: 1.0 }, { x: 574, y: 170, r: 48, s: 0.9 }, { x: 736, y: 160, r: 48, s: 0.9 },
  ...LAMPS.map(([x, y]) => ({ x, y: y - 24, r: 42, s: 0.9 })),
];

// static colliders (baked buildings / props)
const RECTS = [
  { x: 92, y: 76, w: 136, h: 82 },     // farmhouse
  { x: 522, y: 90, w: 100, h: 94 },    // guest house
  { x: 696, y: 84, w: 80, h: 84 },     // general store
  { x: 830, y: 98, w: 64, h: 48 },     // market stall
  { x: 262, y: 152, w: 26, h: 22 },    // shipping bin
  { x: 64, y: 150, w: 14, h: 20 },     // mailbox
  { x: 638, y: 170, w: 20, h: 24 },    // notice board
  { x: 58, y: 396, w: 44, h: 42 },     // coop
  { x: 44, y: 382, w: 60, h: 12 },     // pen fence: top-left
  { x: 124, y: 382, w: 56, h: 12 },    // pen fence: top-right
  { x: 44, y: 482, w: 136, h: 12 },    // pen fence: bottom
  { x: 41, y: 382, w: 10, h: 112 },    // pen fence: left
  { x: 170, y: 382, w: 11, h: 112 },   // pen fence: right
];
const CIRCLES = [
  { x: 858, y: 183, r: 13 }, { x: 442, y: 260, r: 5 },
  ...LAMPS.map(([x, y]) => ({ x, y: y - 1, r: 3.5 })),
];

// ------------------------------------------------------------------ DOM refs
const canvas = $('game');
const ctx = canvas.getContext('2d');
const UI = {
  hud: $('hud'), dateText: $('dateText'), weekdayText: $('weekdayText'), clockText: $('clockText'),
  weatherChip: $('weatherChip'), dayProgress: $('dayProgress'), goldText: $('goldText'),
  energyFill: $('energyFill'), energyText: $('energyText'), waterFill: $('waterFill'), waterText: $('waterText'),
  goalList: $('goalList'), trackerCount: $('trackerCount'), trackerNote: $('trackerNote'),
  contextHint: $('contextHint'), hotbar: $('hotbar'), seedLine: $('seedLine'),
  btnBag: $('btnBag'), btnSound: $('btnSound'), btnMenu: $('btnMenu'),
  fishing: $('fishing'), fishZone: $('fishZone'), fishTarget: $('fishTarget'), fishProgress: $('fishProgress'),
  fishPct: $('fishPct'), fishCancel: $('fishCancel'), fishTitle: $('fishTitle'),
  dialogue: $('dialogue'), dialogueBox: $('dialogueBox'), dialogueName: $('dialogueName'), dialogueRole: $('dialogueRole'),
  dialogueText: $('dialogueText'), dialogueNext: $('dialogueNext'), portraitCanvas: $('portraitCanvas'),
  modalLayer: $('modalLayer'), modalBackdrop: $('modalBackdrop'), modalPanel: $('modalPanel'),
  fade: $('fade'), toasts: $('toasts'),
  title: $('titleScreen'), btnNew: $('btnNew'), btnContinue: $('btnContinue'), btnHelp: $('btnHelp'),
  continueInfo: $('continueInfo'), titleLoading: $('titleLoading'),
  touchControls: $('touchControls'), touchAction: $('touchAction'), touchRun: $('touchRun'),
};
const input = { keys: new Set(), touch: { up: false, down: false, left: false, right: false, run: false } };

// ------------------------------------------------------------------ game runtime
const G = {
  loaded: false, mode: 'title', state: null, returnMode: 'title', modalType: null, modalClosable: true,
  time: 0, cam: { x: 150, y: 122 }, camDraw: { x: 150, y: 122 },
  trees: [], obstacles: [], npcs: [], animals: null,
  particles: [], floats: [], rainDrops: [], info: null, hintKey: '',
  fishing: null, dialogue: null, confirmRestart: false, lastSummary: null,
  goalsSig: '', prevGoalsDone: new Set(), autosaveT: 0, saveT: null, lastSaveAt: 0,
  pendingToasts: [], modalOpenedAt: 0,
};

// ------------------------------------------------------------------ audio
const MUSIC_MELODY = [
  76, null, 79, 81, 79, null, 76, 74, 72, null, 74, 76, 79, null, 76, null,
  74, null, 76, 79, 76, null, 74, 72, 69, null, 72, 74, 76, null, 72, null,
  72, null, 76, 79, 81, null, 79, 76, 74, null, 72, 74, 76, null, 74, null,
  74, null, 71, 74, 79, null, 76, 74, 72, null, 74, 76, 72, null, null, null,
];
const MUSIC_CHORDS = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]];

const AudioBank = {
  muted: false, ctx: null, master: null, musicGain: null, rainGain: null,
  step: 0, nextStepTime: 0, timer: null, ready: false,
  files: {
    select: 'assets/audio/select.ogg', open: 'assets/audio/open.ogg', close: 'assets/audio/close.ogg',
    confirm: 'assets/audio/confirm.ogg', error: 'assets/audio/error.ogg',
    drop1: 'assets/audio/drop1.ogg', drop2: 'assets/audio/drop2.ogg', drop3: 'assets/audio/drop3.ogg', drop4: 'assets/audio/drop4.ogg',
    coin: 'assets/audio/coin.ogg', coin2: 'assets/audio/coin2.ogg', chop: 'assets/audio/chop.ogg', door: 'assets/audio/door.ogg', creak: 'assets/audio/creak.ogg',
    pluck: 'assets/audio/pluck.ogg', question: 'assets/audio/question.ogg',
    j_harvest: 'assets/audio/j_harvest.ogg', j_catch: 'assets/audio/j_catch.ogg', j_dialog: 'assets/audio/j_dialog.ogg',
    j_quest: 'assets/audio/j_quest.ogg', j_day: 'assets/audio/j_day.ogg', j_sleep: 'assets/audio/j_sleep.ogg', j_fail: 'assets/audio/j_fail.ogg',
    step0: 'assets/audio/step0.ogg', step1: 'assets/audio/step1.ogg', step2: 'assets/audio/step2.ogg', step3: 'assets/audio/step3.ogg', step4: 'assets/audio/step4.ogg',
    mine0: 'assets/audio/mine0.ogg', mine1: 'assets/audio/mine1.ogg', mine2: 'assets/audio/mine2.ogg',
    wood0: 'assets/audio/wood0.ogg', wood1: 'assets/audio/wood1.ogg', wood2: 'assets/audio/wood2.ogg',
    soft0: 'assets/audio/soft0.ogg', soft1: 'assets/audio/soft1.ogg', soft2: 'assets/audio/soft2.ogg',
  },
  init() {
    if (this.ready) { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    this.ready = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);
      // dreamy music bus with a soft feedback delay
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.9;
      this.musicGain.connect(this.master);
      const delay = this.ctx.createDelay(0.6); delay.delayTime.value = 0.33;
      const fb = this.ctx.createGain(); fb.gain.value = 0.24;
      const wet = this.ctx.createGain(); wet.gain.value = 0.26;
      this.musicGain.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(this.master);
      // rain noise bed
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.4;
      this.rainGain = this.ctx.createGain(); this.rainGain.gain.value = 0;
      src.connect(lp); lp.connect(this.rainGain); this.rainGain.connect(this.master);
      src.start();
      this.nextStepTime = this.ctx.currentTime + 0.4;
      this.timer = setInterval(() => this.schedule(), 180);
    } catch (e) { this.ctx = null; }
  },
  play(name, opts = {}) {
    if (this.muted) return;
    const url = this.files[name];
    if (!url) return;
    try {
      const a = new Audio(url);
      a.volume = clamp(opts.vol === undefined ? 0.6 : opts.vol, 0, 1);
      if (opts.rate) a.playbackRate.value = opts.rate;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* ignore */ }
  },
  tone(midi, t, dur, type, vol, cutoff, attack = 0.012) {
    const c = this.ctx; if (!c) return;
    const osc = c.createOscillator(); osc.type = type;
    osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(f); f.connect(g); g.connect(this.musicGain);
    osc.start(t); osc.stop(t + dur + 0.06);
  },
  schedule() {
    if (!this.ctx || this.muted || document.hidden) { if (this.ctx) this.nextStepTime = Math.max(this.nextStepTime, this.ctx.currentTime + 0.1); return; }
    const now = this.ctx.currentTime;
    if (this.nextStepTime < now - 0.5) this.nextStepTime = now + 0.08;
    const stepDur = 60 / 78 / 2; // eighth notes at 78 bpm
    while (this.nextStepTime < now + 0.32) {
      const i = this.step, t = this.nextStepTime, bar = Math.floor(i / 16);
      const note = MUSIC_MELODY[i];
      if (note !== null && note !== undefined) {
        const night = G.state && G.state.timeAbs > 1200;
        this.tone(note - (night ? 12 : 0), t, 0.7, 'triangle', 0.05, 1500);
      }
      if (i % 8 === 0) {
        const chord = MUSIC_CHORDS[bar];
        chord.forEach((n, k) => this.tone(n, t + k * 0.035, 2.6, 'sine', 0.023, 720, 0.35));
        this.tone(chord[0] - 12, t, 2.2, 'sine', 0.055, 380, 0.04);
      }
      if (i % 4 === 2) this.tone(MUSIC_CHORDS[bar][2] + 12, t, 0.34, 'sine', 0.012, 1800, 0.01);
      this.step = (i + 1) % 64;
      this.nextStepTime += stepDur;
    }
  },
  setRain(on) {
    if (this.rainGain && this.ctx) {
      const t = this.ctx.currentTime;
      this.rainGain.gain.cancelScheduledValues(t);
      this.rainGain.gain.setTargetAtTime(on && !this.muted ? 0.045 : 0, t, 0.35);
    }
  },
  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.04);
    if (this.rainGain && this.ctx) {
      const on = !this.muted && G.mode !== 'title' && G.state && G.state.weather === 'rain';
      this.rainGain.gain.setTargetAtTime(on ? 0.045 : 0, this.ctx.currentTime, 0.15);
    }
    return this.muted;
  },
};

// ------------------------------------------------------------------ asset loading
const IMAGES = {};
const MANIFEST = {};
function addImg(key, path) { MANIFEST[key] = path; }
function buildManifest() {
  addImg('bg', 'assets/world/ground.png');
  for (const act of ['idle', 'walk', 'run', 'dig', 'watering', 'axe', 'mining', 'reeling', 'caught', 'doing']) addImg('player_' + act, `assets/characters/player_${act}.png`);
  for (const npc of [['mei', 'mei'], ['man', 'man'], ['mu', 'mu']]) for (const act of ['idle', 'walk']) addImg(`char_${npc[0]}_${act}`, `assets/characters/${npc[0]}_${act}.png`);
  for (const t of SEED_ORDER) {
    for (let s = 0; s < 6; s++) addImg(`crop_${t}_${s}`, `assets/crops/${t}_${String(s).padStart(2, '0')}.png`);
  }
  addImg('soil0', 'assets/items/soil_00.png'); addImg('soil1', 'assets/items/soil_01.png');
  addImg('soil3', 'assets/items/soil_03.png'); addImg('soil4', 'assets/items/soil_04.png');
  addImg('treeRound', 'assets/trees/spr_deco_tree_01_strip4.png');
  addImg('treePine', 'assets/trees/spr_deco_tree_02_strip4.png');
  addImg('boulder', 'assets/trees/boulder.png'); addImg('boulderOre', 'assets/trees/boulder_ore.png');
  addImg('weed', 'assets/trees/weed.png'); addImg('stump', 'assets/trees/stump.png');
  addImg('chicken', 'assets/animals/spr_deco_chicken_01_strip4.png');
  addImg('cow', 'assets/animals/spr_deco_cow_strip4.png');
  addImg('sheep', 'assets/animals/spr_deco_sheep_01_strip4.png');
  addImg('duck', 'assets/animals/spr_deco_duck_01_strip4.png');
  addImg('item_fish', 'assets/items/fish.png'); addImg('item_egg', 'assets/items/egg.png');
  addImg('item_milk', 'assets/items/milk.png'); addImg('item_wood', 'assets/items/wood.png'); addImg('item_rock', 'assets/items/rock.png');
}
function preloadImages(done) {
  buildManifest();
  const keys = Object.keys(MANIFEST);
  let left = keys.length;
  if (!left) { done(); return; }
  keys.forEach((key) => {
    const img = new Image();
    img.onload = () => { IMAGES[key] = img; if (--left === 0) done(); };
    img.onerror = () => { console.warn('图片加载失败：', MANIFEST[key]); if (--left === 0) done(); };
    img.src = MANIFEST[key];
  });
}

// ------------------------------------------------------------------ world data
function createTreeBase() {
  const arr = [];
  const add = (x, y, type) => arr.push({ id: 't' + arr.length, x, y, type });
  for (let x = 20; x < 490; x += 31) add(x, 29 + (((x / 31) | 0) % 3) * 2, ((x / 31) | 0) % 2 ? 'pine' : 'round');
  for (let y = 74; y < 600; y += 34) {
    add(14, y, (((y / 34) | 0) % 2) ? 'round' : 'pine');
    add(946, y + 8, (((y / 34) | 0) % 2) ? 'pine' : 'round');
  }
  for (let x = 18; x < 946; x += 30) add(x, 622 + (((x / 30) | 0) % 3) * 2, ((x / 30) | 0) % 2 ? 'round' : 'pine');
  for (let x = 30; x < 930; x += 42) add(x, 601 + (((x / 42) | 0) % 2) * 4, ((x / 42) | 0) % 2 ? 'round' : 'pine');
  const manual = [
    [34, 118, 'round'], [58, 104, 'pine'], [36, 176, 'round'], [40, 300, 'pine'], [64, 326, 'round'], [40, 356, 'pine'],
    [238, 456, 'round'], [278, 446, 'pine'], [316, 468, 'round'], [358, 448, 'pine'], [400, 466, 'round'],
    [246, 512, 'pine'], [292, 530, 'round'], [338, 514, 'pine'], [392, 534, 'round'], [446, 516, 'pine'], [494, 546, 'round'],
    [260, 576, 'pine'], [332, 584, 'round'], [406, 580, 'pine'], [474, 588, 'round'], [540, 566, 'pine'], [590, 590, 'round'],
    [640, 566, 'pine'], [690, 588, 'round'],
    [476, 64, 'round'], [478, 112, 'pine'], [470, 160, 'round'],
    [832, 276, 'round'], [878, 290, 'pine'], [908, 322, 'round'], [846, 410, 'pine'], [902, 424, 'round'], [574, 404, 'pine'],
  ];
  manual.forEach(([x, y, t]) => add(x, y, t));
  return arr;
}
const TREE_BASE = createTreeBase();

function createObstacleBase() {
  const arr = [];
  const fieldObs = [
    [14, 15, 'rock'], [18, 15, 'weed'], [24, 15, 'weed'], [16, 17, 'rock'], [21, 17, 'weed'], [25, 18, 'stump'],
    [13, 20, 'weed'], [18, 20, 'rock'], [23, 20, 'weed'], [15, 22, 'weed'], [21, 22, 'stump'], [25, 22, 'rock'],
  ];
  fieldObs.forEach(([c, r, kind], i) => arr.push({ id: 'o' + i, kind, c, r, x: c * 16 + 8, y: r * 16 + 12 }));
  arr.push({ id: 'o20', kind: 'rock', c: null, r: null, x: 524, y: 468 });
  arr.push({ id: 'o21', kind: 'rock', c: null, r: null, x: 884, y: 478 });
  arr.push({ id: 'o22', kind: 'stump', c: null, r: null, x: 592, y: 474 });
  arr.push({ id: 'o23', kind: 'rock', c: null, r: null, x: 490, y: 428 });
  return arr;
}
const OBSTACLE_BASE = createObstacleBase();

function makeNpcs() {
  return [
    { id: 'mei', name: '梅姨', role: '阿禾杂货铺 · 店主', sprite: 'mei', x: 752, y: 202, homeX: 752, range: null, speed: 0, dir: 'left', walking: false, walkT: 0, vx: 0 },
    { id: 'xiaoman', name: '小满', role: '白鹭茶屋的小帮手', sprite: 'man', x: 590, y: 202, homeX: 590, range: [566, 614], speed: 15, dir: 'right', walking: true, walkT: 0, vx: 15 },
    { id: 'laomu', name: '老木', role: '池塘边的老渔夫', sprite: 'mu', x: 536, y: 296, homeX: 536, range: null, speed: 0, dir: 'right', walking: false, walkT: 0, vx: 0 },
  ];
}
function makeAnimals() {
  return {
    chickens: [
      { x: 116, y: 426, tx: 116, ty: 426, t: 0.5, anim: 0, moving: false },
      { x: 144, y: 438, tx: 144, ty: 438, t: 1.4, anim: 0, moving: false },
      { x: 126, y: 448, tx: 126, ty: 448, t: 2.2, anim: 0, moving: false },
    ],
    cow: { x: 86, y: 478 },
    sheep: { x: 150, y: 478 },
    duck: { angle: 0.8, x: 712, y: 344 },
  };
}

// ------------------------------------------------------------------ state
function getWeather(day) { return (day >= 3 && day % 4 === 3) ? 'rain' : 'sunny'; }
function weekdayName(day) { return WEEKDAYS[(day - 1) % 7]; }
function weatherName(w) { return w === 'rain' ? '小雨' : '晴朗'; }

function newState() {
  const st = {
    v: 1, started: true, day: 1, timeAbs: TIME_START, weather: getWeather(1),
    gold: 120, energy: 100, maxEnergy: 100, water: 30, maxWater: 30,
    selectedTool: 'hoe', selectedSeed: 'parsnip',
    seeds: { parsnip: 8, radish: 4 },
    inventory: {},
    soil: {}, crops: {},
    stats: { tilled: 0, planted: 0, watered: 0, harvested: 0, sold: 0, earned: 0, fish: 0, chopped: 0, mined: 0, todayEarned: 0, todayHarvested: 0, days: 1 },
    flags: { talkedMei: false, talkedMu: false, talkedMan: false, mailbox: false, notice: false, tea: false },
    removed: {}, animals: { eggs: [false, false, false], milk: false },
    player: { x: 160, y: 200, dir: 'down', action: null, moveT: 0, stepT: 0, reeling: false },
  };
  return st;
}

// ------------------------------------------------------------------ helpers: items, goals, toasts
function itemInfo(id) {
  if (CROPS[id]) return { name: CROPS[id].name, price: CROPS[id].price, icon: ITEM_ICON[id], desc: CROPS[id].desc };
  if (ITEMS[id]) return ITEMS[id];
  return { name: id, price: 0, icon: '', desc: '' };
}
function addItem(id, n = 1) {
  const inv = G.state.inventory;
  inv[id] = (inv[id] || 0) + n;
}
function invTotal() { return Object.values(G.state.inventory).reduce((a, b) => a + b, 0); }
function sellableIds() { return [...SEED_ORDER, ...Object.keys(ITEMS)]; }
function formatClock(mins) {
  const m = Math.floor(mins);
  const h = Math.floor(m / 60) % 24, mm = m % 60;
  return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}
function formatG(n) { return Number(n).toLocaleString('en-US'); }

function getGoals() {
  const s = G.state.stats, f = G.state.flags;
  return [
    { id: 'till', t: '开垦 3 块土地', cur: Math.min(s.tilled, 3), max: 3 },
    { id: 'plant', t: '种下 3 颗种子', cur: Math.min(s.planted, 3), max: 3 },
    { id: 'water', t: '给作物浇 3 次水', cur: Math.min(s.watered, 3), max: 3 },
    { id: 'harvest', t: '收获第一份作物', cur: Math.min(s.harvested, 1), max: 1 },
    { id: 'sell', t: '在出货箱卖出农产品', cur: Math.min(s.sold, 1), max: 1 },
    { id: 'talk', t: '去镇上和梅姨聊聊', cur: f.talkedMei ? 1 : 0, max: 1 },
  ];
}
function refreshGoals(announce = true) {
  const st = G.state; if (!st) return;
  const goals = getGoals();
  const doneIds = new Set(goals.filter((g) => g.cur >= g.max).map((g) => g.id));
  if (announce) {
    const fresh = goals.filter((g) => g.cur >= g.max && !G.prevGoalsDone.has(g.id));
    if (fresh.length) {
      fresh.forEach((g) => showToast('手记完成：' + g.t, 'success'));
      AudioBank.play('j_quest', { vol: 0.55 });
      if (doneIds.size === goals.length && G.prevGoalsDone.size < goals.length) {
        setTimeout(() => { if (G.state === st) showToast('农场手记全部完成！接下来按自己的节奏慢慢经营吧 ✦', 'gold'); }, 650);
      }
    }
  }
  G.prevGoalsDone = doneIds;
  const sig = goals.map((g) => g.cur).join(',');
  if (sig === G.goalsSig) return;
  G.goalsSig = sig;
  let html = '';
  goals.forEach((g) => {
    const done = g.cur >= g.max;
    html += `<li class="${done ? 'done' : ''}"><span class="gcheck">${done ? '✓' : ''}</span><span class="gtext">${g.t}</span><span class="gnum">${g.cur}/${g.max}</span></li>`;
  });
  UI.goalList.innerHTML = html;
  UI.trackerCount.textContent = `${doneIds.size} / ${goals.length}`;
  UI.trackerNote.classList.toggle('hidden', doneIds.size < goals.length);
}

function isCompactTouch() {
  return window.matchMedia('(pointer: coarse), (max-width: 760px)').matches;
}
function showToast(text, type = 'info', ms = 2600) {
  // On phones, don't stack toasts on top of an open modal: queue them and show after the panel closes.
  if (G.mode === 'modal' && isCompactTouch()) {
    G.pendingToasts.push({ text, type, ms });
    if (G.pendingToasts.length > 3) G.pendingToasts.shift();
    return;
  }
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = text;
  UI.toasts.appendChild(el);
  while (UI.toasts.children.length > 4) UI.toasts.removeChild(UI.toasts.firstChild);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
  }, ms);
}

// particles & floating feedback
function floatText(x, y, text, color = '#fff4d8') { G.floats.push({ x, y, text, color, life: 1.25, max: 1.25 }); }
function spawnParticles(x, y, n, opt) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), sp = rand(opt.speedMin || 12, opt.speedMax || 42);
    G.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opt.up || 14),
      life: rand(0.35, opt.life || 0.75), max: 0.8, size: opt.size || rand(1, 2.4),
      color: opt.color || '#fff4d8', gravity: opt.gravity === undefined ? 60 : opt.gravity,
    });
  }
}
function spawnDust(x, y, n = 6, color = '#e8c18b') { spawnParticles(x, y, n, { color, speedMin: 8, speedMax: 26, up: 10, gravity: 20, size: 2, life: 0.55 }); }
function spawnSparkles(x, y, n = 8, color = '#ffe27a') { spawnParticles(x, y, n, { color, speedMin: 10, speedMax: 38, up: 26, gravity: -18, size: 1.7, life: 0.9 }); }
function spawnChips(x, y, n = 7, color = '#c48a55') { spawnParticles(x, y, n, { color, speedMin: 18, speedMax: 54, up: 34, gravity: 140, size: 2, life: 0.6 }); }
function spawnLeaves(x, y, n = 6) { spawnParticles(x, y, n, { color: pick(['#8ed56e', '#62b95e', '#b2e07c']), speedMin: 14, speedMax: 40, up: 24, gravity: 55, size: 2.2, life: 0.65 }); }

// hint
function updateHint() {
  const info = G.info;
  if (!info || G.mode !== 'playing' || !info.label) {
    if (G.hintKey !== '') { G.hintKey = ''; UI.contextHint.classList.add('hidden'); }
    return;
  }
  const key = (info.valid ? 'v|' : 'i|') + info.label;
  if (key === G.hintKey) return;
  G.hintKey = key;
  UI.contextHint.classList.remove('hidden');
  UI.contextHint.classList.toggle('invalid', !info.valid);
  if (info.valid) UI.contextHint.innerHTML = `<span class="hint-key">E</span><span>${info.label}</span>`;
  else UI.contextHint.innerHTML = `<span>${info.label}</span>`;
}
function hideHint() { if (G.hintKey !== '') { G.hintKey = ''; UI.contextHint.classList.add('hidden'); } }

// ------------------------------------------------------------------ HUD refresh
function refreshHud() {
  const st = G.state; if (!st) return;
  UI.dateText.textContent = `春 · 第 ${st.day} 天`;
  UI.weekdayText.textContent = weekdayName(st.day);
  UI.clockText.textContent = formatClock(st.timeAbs);
  UI.weatherChip.textContent = st.weather === 'rain' ? '☂ 小雨' : '☀ 晴朗';
  UI.weatherChip.classList.toggle('rain', st.weather === 'rain');
  const dot = UI.dateText.previousElementSibling;
  if (dot) dot.classList.toggle('rain', st.weather === 'rain');
  UI.dayProgress.style.width = clamp((st.timeAbs - TIME_START) / (TIME_END - TIME_START) * 100, 0, 100) + '%';
  UI.goldText.textContent = formatG(st.gold);
  const ep = clamp(st.energy / st.maxEnergy * 100, 0, 100);
  UI.energyFill.style.width = ep + '%';
  UI.energyFill.classList.toggle('low', ep <= 25);
  UI.energyText.textContent = Math.ceil(st.energy);
  UI.waterFill.style.width = clamp(st.water / st.maxWater * 100, 0, 100) + '%';
  UI.waterFill.classList.toggle('empty', st.water <= 0);
  UI.waterText.textContent = Math.ceil(st.water);
}
function refreshHotbar() {
  const st = G.state; if (!st) return;
  let html = '';
  TOOLS.forEach((t) => {
    const sel = st.selectedTool === t.id;
    let icon = t.icon;
    let countHtml = '', iconCls = '';
    if (t.id === 'seeds') {
      icon = ITEM_ICON[st.selectedSeed];
      countHtml = `<span class="slot-count">${st.seeds[st.selectedSeed] || 0}</span>`;
      iconCls = ' seed-icon-slot';
    }
    const tip = t.id === 'seeds' ? '种子 (3) · 再次点击更换种子' : `${t.name} (${t.key})`;
    html += `<button class="slot${sel ? ' selected' : ''}${iconCls}" data-tool="${t.id}" title="${tip}" aria-label="${t.name}">
      <span class="slot-key">${t.key}</span>${countHtml}<img src="${icon}" alt=""><span class="slot-name">${t.name}</span></button>`;
  });
  UI.hotbar.innerHTML = html;
  const sd = CROPS[st.selectedSeed];
  UI.seedLine.innerHTML = `种子：<b>${sd.name}</b> × ${st.seeds[st.selectedSeed] || 0} · 点击更换`;
}
function selectTool(id) {
  if (!G.state || G.mode !== 'playing') return;
  if (G.state.selectedTool === id) return;
  G.state.selectedTool = id;
  AudioBank.play('select', { vol: 0.35 });
  refreshHotbar();
  const info = getActionInfo(); G.info = info; updateHint();
}

// ------------------------------------------------------------------ collision & world helpers
function pointInWater(x, y) {
  const dx = (x - POND.x) / (POND.rx * 1.07), dy = (y - POND.y) / (POND.ry * 1.07);
  return dx * dx + dy * dy < 1;
}
function onDock(x, y) { return x >= 582 && x <= 654 && y >= 326 && y <= 352; }
function pondEdgeDist(x, y) {
  const dx = (x - POND.x) / (POND.rx * 1.07), dy = (y - POND.y) / (POND.ry * 1.07);
  const k = Math.sqrt(dx * dx + dy * dy);
  return Math.abs(k - 1) * Math.min(POND.rx, POND.ry);
}
function circleRectHit(x, y, r, rc) {
  const nx = clamp(x, rc.x, rc.x + rc.w), ny = clamp(y, rc.y, rc.y + rc.h);
  return (x - nx) * (x - nx) + (y - ny) * (y - ny) < r * r;
}
function blockedAt(x, y, r = 5.2) {
  if (x < 17 + r || x > WORLD_W - 17 - r || y < 26 + r || y > WORLD_H - 12 - r) return true;
  if (pointInWater(x, y) && !onDock(x, y)) return true;
  for (const rc of RECTS) if (circleRectHit(x, y, r, rc)) return true;
  for (const c of CIRCLES) if (dist(x, y, c.x, c.y) < r + c.r) return true;
  for (const t of G.trees) if (t.alive && dist(x, y, t.x, t.y - 4) < r + 5.2) return true;
  for (const o of G.obstacles) {
    if (!o.alive) continue;
    const rad = o.kind === 'rock' ? 6.5 : 5;
    if (dist(x, y, o.x, o.y - 4) < r + rad) return true;
  }
  for (const n of G.npcs) if (dist(x, y, n.x, n.y - 1) < r + 6) return true;
  if (G.animals) {
    if (dist(x, y, G.animals.cow.x, G.animals.cow.y - 3) < r + 7) return true;
    if (dist(x, y, G.animals.sheep.x, G.animals.sheep.y - 3) < r + 7) return true;
  }
  return false;
}
function moveWithCollision(p, dx, dy) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2.4));
  const sx = dx / steps, sy = dy / steps;
  for (let i = 0; i < steps; i++) {
    if (sx !== 0 && !blockedAt(p.x + sx, p.y)) p.x += sx;
    if (sy !== 0 && !blockedAt(p.x, p.y + sy)) p.y += sy;
  }
}

// ------------------------------------------------------------------ actions
function startAction(name, dur, hitTime, onHit) {
  const p = G.state.player;
  p.action = { name, t: 0, dur, hitTime, hit: false, onHit };
  p.moveT = 0;
}
function spendEnergy(n) { const st = G.state; st.energy = Math.max(0, st.energy - n); }
function makeInteract(label, run) { return { type: 'interact', valid: true, label, run, hl: null }; }
function makeToolAction(label, valid, run, opts = {}) { return { type: 'tool', valid, label, run: run || null, hl: opts.hl || null, hint: opts.hint || null }; }
function lowEnergy(hl) { return makeToolAction('体力不够了 · 回家睡一觉吧', false, null, { hl, hint: '体力不够了，回家睡一觉就能恢复。' }); }
function obstacleHl(o) {
  if (o.kind === 'rock') return { x: o.x - 12, y: o.y - 24, w: 24, h: 22 };
  if (o.kind === 'stump') return { x: o.x - 10, y: o.y - 16, w: 20, h: 16 };
  return { x: o.x - 8, y: o.y - 15, w: 16, h: 15 };
}

function getActionInfo() {
  const st = G.state, p = st.player; if (!st) return null;
  const dv = DIRV[p.dir], dx = dv.x, dy = dv.y;
  // --- nearby interactions (highest priority)
  for (const n of G.npcs) if (dist(p.x, p.y, n.x, n.y - 2) < 27) return makeInteract(`和${n.name}聊天`, () => talkTo(n));
  for (let i = 0; i < EGG_SPOTS.length; i++) {
    if (!st.animals.eggs[i] && dist(p.x, p.y, EGG_SPOTS[i].x, EGG_SPOTS[i].y - 4) < 17) return makeInteract('捡鸡蛋', () => collectEgg(i));
  }
  if (G.animals && !st.animals.milk && dist(p.x, p.y, G.animals.cow.x, G.animals.cow.y - 4) < 28) return makeInteract('给奶牛挤奶', () => collectMilk());
  if (dist(p.x, p.y, 160, 174) < 27) return makeInteract('回家睡觉', () => openSleepModal());
  if (dist(p.x, p.y, 736, 181) < 25) return makeInteract('逛逛阿禾杂货铺', () => openShop());
  if (dist(p.x, p.y, 574, 190) < 24) return makeInteract('看看白鹭茶屋', () => openTeaHouse());
  if (dist(p.x, p.y, 275, 166) < 24) return makeInteract('打开出货箱', () => openSell());
  if (dist(p.x, p.y, 72, 166) < 21) return makeInteract('查看信箱', () => openMailbox());
  if (dist(p.x, p.y, 648, 188) < 23) return makeInteract('查看公告栏', () => openNotice());
  if (dist(p.x, p.y, 80, 442) < 20) return makeInteract('看看鸡舍', () => { AudioBank.play('select', { vol: 0.4 }); showToast('鸡舍里暖烘烘的，每天早上记得来捡鸡蛋。', 'info'); });

  // --- tool target
  const front = { x: p.x + dx * 20, y: p.y + dy * 16 - 2 };
  const c = Math.floor(front.x / 16), r = Math.floor(front.y / 16), key = c + ',' + r;
  const inField = c >= FARM.c0 && c <= FARM.c1 && r >= FARM.r0 && r <= FARM.r1;
  const tool = st.selectedTool;

  // obstacles near the target (field obstacles or loose rocks/stumps)
  let ob = null, best = 15.5;
  for (const o of G.obstacles) {
    if (!o.alive) continue;
    const d = dist(front.x, front.y, o.x, o.y - 4);
    if (d < best) { ob = o; best = d; }
  }
  if (inField) {
    for (const o of G.obstacles) if (o.alive && o.c === c && o.r === r) { ob = o; break; }
  }
  // trees
  let tree = null, tb = 16;
  for (const t of G.trees) {
    if (!t.alive) continue;
    const d = dist(front.x, front.y, t.x, t.y - 5);
    if (d < tb) { tree = t; tb = d; }
  }
  if (tree && (!ob || tb < best + 3)) {
    const hl = { x: tree.x - 10, y: tree.y - 12, w: 20, h: 14 };
    if (tool === 'axe') return axeTreeAction(tree, hl);
    return makeToolAction('需要斧头 · 砍树', false, null, { hl, hint: '这棵树得用斧头才能砍（按 4 切换）。' });
  }
  if (ob) {
    const hl = obstacleHl(ob);
    if (ob.kind === 'rock') {
      if (tool === 'pickaxe') return rockAction(ob, hl);
      return makeToolAction('需要镐子 · 敲碎石块', false, null, { hl, hint: '这块石头要用镐子才能敲碎（按 5 切换）。' });
    }
    if (ob.kind === 'stump') {
      if (tool === 'axe') return stumpAction(ob, hl);
      return makeToolAction('需要斧头 · 清理树桩', false, null, { hl, hint: '树桩要用斧头才能清理（按 4 切换）。' });
    }
    if (ob.kind === 'weed') {
      if (tool === 'hoe' || tool === 'axe') return weedAction(ob, hl, tool);
      return makeToolAction('需要锄头 · 清除杂草', false, null, { hl, hint: '用锄头或斧头可以清除杂草（按 1 或 4）。' });
    }
  }

  // field cells
  if (inField) {
    const hl = { x: c * 16, y: r * 16, w: 16, h: 16 };
    const soil = st.soil[key], crop = st.crops[key];
    if (crop) {
      const info = CROPS[crop.type];
      if (crop.growth >= info.days) return harvestAction(key, hl);
      if (tool === 'watering') {
        if (soil && soil.watered) return makeToolAction(`${info.name}今天喝饱水啦`, false, null, { hl, hint: `${info.name}今天已经浇过水了，明天再来看看吧。` });
        if (st.water <= 0) return makeToolAction('水壶空了 · 去池塘边补水', false, null, { hl, hint: '水壶空了，去池塘边面向水面按 E 补水。' });
        if (st.energy < 1) return lowEnergy(hl);
        return waterAction(key, hl, true);
      }
      if (tool === 'seeds') return makeToolAction(`这里已经种着${info.name}`, false, null, { hl, hint: `这里已经种着${info.name}啦，记得每天浇水。` });
      if (tool === 'hoe') return makeToolAction(`${info.name}正在生长`, false, null, { hl, hint: `${info.name}正在努力生长，别用锄头伤到它。` });
      if (tool === 'axe' || tool === 'pickaxe') return makeToolAction(`小心别伤到${info.name}`, false, null, { hl, hint: `这块田里种着${info.name}，换个工具吧。` });
    }
    if (!soil) {
      if (tool === 'hoe') {
        if (st.energy < 2) return lowEnergy(hl);
        return hoeAction(c, r, hl);
      }
      if (tool === 'seeds') return makeToolAction('先用锄头开垦这块地', false, null, { hl, hint: '先用锄头（按 1）把地翻松，再播种。' });
      if (tool === 'watering') return makeToolAction('这里还没有开垦', false, null, { hl, hint: '用锄头开垦过的土地才需要浇水。' });
      if (tool === 'axe' || tool === 'pickaxe') return makeToolAction('田里现在没有障碍物', false, null, { hl, hint: '这块地很干净，用锄头开垦它吧。' });
    } else {
      if (tool === 'seeds') {
        const cnt = st.seeds[st.selectedSeed] || 0, seedName = CROPS[st.selectedSeed].name;
        if (cnt <= 0) return makeToolAction(`${seedName}种子用完了`, false, null, { hl, hint: `${seedName}种子用完了，去镇上阿禾杂货铺买一些吧。` });
        if (st.energy < 1) return lowEnergy(hl);
        return plantAction(key, hl);
      }
      if (tool === 'watering') {
        if (soil.watered) return makeToolAction('今天已经浇过水了', false, null, { hl, hint: '这块地今天已经浇过水了，明天再来吧。' });
        if (st.water <= 0) return makeToolAction('水壶空了 · 去池塘边补水', false, null, { hl, hint: '水壶空了，去池塘边面向水面按 E 补水。' });
        if (st.energy < 1) return lowEnergy(hl);
        return waterAction(key, hl, false);
      }
      if (tool === 'hoe') return makeToolAction('这块地已经翻松了', false, null, { hl, hint: '松软的土地可以直接播种（按 3 切换种子）。' });
      if (tool === 'axe' || tool === 'pickaxe') return makeToolAction('这里没有需要清理的东西', false, null, { hl, hint: '松软的土地不需要用这个工具。' });
    }
  }

  // fishing rod
  if (tool === 'fishing') {
    const wt = { x: p.x + dx * 38, y: p.y + dy * 32 - 2 };
    if (pointInWater(wt.x, wt.y)) {
      if (st.energy < 5) return lowEnergy(null);
      return makeToolAction('抛竿钓鱼', true, () => startFishing(), {});
    }
    return makeToolAction('面向池塘水面再抛竿', false, null, { hl: null, hint: '走到池塘边或木栈桥尽头，面向水面按 E 抛竿。' });
  }
  // refill at pond
  if (tool === 'watering') {
    if (pointInWater(p.x + dx * 24, p.y + dy * 20 - 2) || pondEdgeDist(p.x, p.y) < 30) return refillAction();
    return makeToolAction('这里不需要浇水', false, null, { hint: '去田里给作物浇水，或者到池塘边补水。' });
  }
  if (tool === 'seeds') return makeToolAction('要种在开垦好的土地上', false, null, { hint: '走到农田旁，面向用锄头翻松的土地再播种。' });
  if (tool === 'hoe') return makeToolAction('这里不能开垦', false, null, { hint: '只有农场中间那块浅褐色的田地可以开垦。' });
  if (tool === 'axe') return makeToolAction('附近没有可砍的树木', false, null, { hint: '靠近树干、面向树木再挥斧。' });
  if (tool === 'pickaxe') return makeToolAction('附近没有可敲的石头', false, null, { hint: '靠近石块、面向它再挥镐。' });
  return makeToolAction('', false, null, {});
}

function tryAction() {
  if (G.mode !== 'playing' || !G.state) return;
  const p = G.state.player;
  if (p.action || p.reeling) return;
  if (!G.info) { G.info = getActionInfo(); updateHint(); }
  const info = G.info;
  if (!info || !info.label) return;
  if (!info.valid) {
    AudioBank.play('error', { vol: 0.28 });
    showToast(info.hint || info.label, 'warn', 2200);
    return;
  }
  info.run();
  G.info = getActionInfo(); updateHint();
}

// --- concrete tool actions
function hoeAction(c, r, hl) {
  return makeToolAction('开垦土地', true, () => {
    const key = c + ',' + r;
    startAction('dig', 0.6, 0.3, () => {
      const st = G.state;
      if (!st.soil[key]) {
        st.soil[key] = { watered: st.weather === 'rain' };
        st.stats.tilled++;
        if (st.weather === 'rain') spawnDust(c * 16 + 8, r * 16 + 9, 6, '#8fd0e6');
      }
      spendEnergy(2);
      AudioBank.play('soft2', { vol: 0.55, rate: 0.85 });
      AudioBank.play('soft0', { vol: 0.22, rate: 1.4 });
      spawnDust(c * 16 + 8, r * 16 + 9, 8, '#d7a66b');
      floatText(c * 16 + 8, r * 16 - 2, '+1 开垦', '#fff2c8');
      refreshGoals(); scheduleSave();
    });
  }, { hl });
}
function plantAction(key, hl) {
  return makeToolAction(`播种 · ${CROPS[G.state.selectedSeed].name}`, true, () => {
    const type = G.state.selectedSeed;
    startAction('doing', 0.36, 0.14, () => {
      const st = G.state;
      if (!st.soil[key] || st.crops[key]) return;
      if ((st.seeds[type] || 0) <= 0) return;
      st.seeds[type]--;
      st.crops[key] = { type, growth: 0 };
      st.stats.planted++;
      spendEnergy(1);
      AudioBank.play('drop1', { vol: 0.55, rate: 1.15 });
      AudioBank.play('soft1', { vol: 0.2, rate: 1.6 });
      const [c, r] = key.split(',').map(Number);
      spawnDust(c * 16 + 8, r * 16 + 10, 4, '#e6bd87');
      floatText(c * 16 + 8, r * 16 - 2, `种下${CROPS[type].name}`, '#d9f5b3');
      refreshHotbar(); refreshGoals(); scheduleSave();
    });
  }, { hl });
}
function waterAction(key, hl, hasCrop) {
  return makeToolAction(hasCrop ? '给作物浇水' : '给土地浇水', true, () => {
    startAction('watering', 0.44, 0.17, () => {
      const st = G.state;
      const soil = st.soil[key];
      if (!soil || soil.watered) return;
      if (st.water <= 0) { showToast('水壶空了，去池塘边补水吧。', 'warn'); return; }
      st.water--;
      soil.watered = true;
      if (st.crops[key]) st.stats.watered++;
      spendEnergy(1);
      const [c, r] = key.split(',').map(Number);
      AudioBank.play('drop3', { vol: 0.5, rate: 1.25 });
      AudioBank.play('soft0', { vol: 0.2, rate: 1.7 });
      spawnParticles(c * 16 + 8, r * 16 + 8, 7, { color: '#8fdcf1', speedMin: 10, speedMax: 30, up: 26, gravity: 80, size: 1.8, life: 0.5 });
      floatText(c * 16 + 8, r * 16 - 2, '浇水完成', '#a8e9ff');
      refreshHud(); refreshGoals(); scheduleSave();
    });
  }, { hl });
}
function harvestAction(key, hl) {
  return makeToolAction('收获作物', true, () => {
    startAction('doing', 0.34, 0.12, () => {
      const st = G.state, crop = st.crops[key];
      if (!crop) return;
      const info = CROPS[crop.type];
      if (crop.growth < info.days) return;
      const [c, r] = key.split(',').map(Number);
      const qty = Math.random() < 0.22 ? 2 : 1;
      delete st.crops[key];
      addItem(crop.type, qty);
      st.stats.harvested += qty; st.stats.todayHarvested += qty;
      AudioBank.play('j_harvest', { vol: 0.55 });
      AudioBank.play('pluck', { vol: 0.35, rate: 1.35 });
      spawnSparkles(c * 16 + 8, r * 16 + 5, 9, '#ffe27a');
      floatText(c * 16 + 8, r * 16 - 4, `+${qty} ${info.name}`, '#ffe27a');
      refreshHotbar(); refreshGoals(); scheduleSave();
    });
  }, { hl });
}
function refillAction() {
  return makeToolAction('给水壶补水', true, () => {
    startAction('watering', 0.42, 0.16, () => {
      const st = G.state;
      st.water = st.maxWater;
      AudioBank.play('drop2', { vol: 0.55, rate: 0.95 });
      AudioBank.play('drop4', { vol: 0.45, rate: 0.85 });
      floatText(st.player.x, st.player.y - 26, '水壶已加满', '#a8e9ff');
      refreshHud();
    });
  }, {});
}
function axeTreeAction(tree, hl) {
  return makeToolAction('砍树', true, () => {
    startAction('axe', 0.56, 0.25, () => {
      const st = G.state, t = tree;
      if (!t.alive) return;
      t.hp--; t.flash = 0.22; spendEnergy(3);
      AudioBank.play(pick(['wood0', 'wood1', 'wood2']), { vol: 0.55, rate: rand(0.9, 1.1) });
      spawnChips(t.x, t.y - 14, 7, '#b87b4a'); spawnLeaves(t.x, t.y - 22, 4);
      if (t.hp <= 0) {
        t.alive = false; st.removed[t.id] = true; st.stats.chopped++;
        addItem('wood', 2);
        AudioBank.play('chop', { vol: 0.5 });
        spawnChips(t.x, t.y - 16, 10, '#b87b4a'); spawnLeaves(t.x, t.y - 24, 8);
        floatText(t.x, t.y - 24, '+2 木材', '#ffd48c');
        refreshHotbar(); refreshGoals(); scheduleSave();
      } else {
        floatText(t.x, t.y - 26, '咚！', '#fff2c8');
      }
    });
  }, { hl });
}
function rockAction(ob, hl) {
  return makeToolAction('敲碎石块', true, () => {
    startAction('mining', 0.56, 0.26, () => {
      const st = G.state;
      if (!ob.alive) return;
      ob.hp--; ob.flash = 0.22; spendEnergy(2);
      AudioBank.play(pick(['mine0', 'mine1', 'mine2']), { vol: 0.5, rate: rand(0.9, 1.1) });
      spawnChips(ob.x, ob.y - 10, 6, '#aeb8c8');
      if (ob.hp <= 0) {
        ob.alive = false; st.removed[ob.id] = true; st.stats.mined++;
        addItem('stone', 2);
        AudioBank.play('mine1', { vol: 0.4, rate: 0.8 });
        spawnChips(ob.x, ob.y - 12, 10, '#aeb8c8');
        floatText(ob.x, ob.y - 22, '+2 石块', '#dfe7f2');
        refreshHotbar(); refreshGoals(); scheduleSave();
      } else {
        floatText(ob.x, ob.y - 22, '铛！', '#fff2c8');
      }
    });
  }, { hl });
}
function stumpAction(ob, hl) {
  return makeToolAction('清理树桩', true, () => {
    startAction('axe', 0.56, 0.25, () => {
      const st = G.state;
      if (!ob.alive) return;
      ob.hp--; ob.flash = 0.22; spendEnergy(3);
      AudioBank.play(pick(['wood0', 'wood1', 'wood2']), { vol: 0.5, rate: rand(0.9, 1.1) });
      spawnChips(ob.x, ob.y - 8, 6, '#b87b4a');
      if (ob.hp <= 0) {
        ob.alive = false; st.removed[ob.id] = true; st.stats.chopped++;
        addItem('wood', 2);
        AudioBank.play('chop', { vol: 0.45 });
        floatText(ob.x, ob.y - 22, '+2 木材', '#ffd48c');
        refreshHotbar(); refreshGoals(); scheduleSave();
      }
    });
  }, { hl });
}
function weedAction(ob, hl, tool) {
  return makeToolAction('清除杂草', true, () => {
    const anim = tool === 'hoe' ? 'dig' : 'axe';
    startAction(anim, tool === 'hoe' ? 0.6 : 0.5, 0.25, () => {
      const st = G.state;
      if (!ob.alive) return;
      ob.hp--; ob.flash = 0.2; spendEnergy(1);
      spawnLeaves(ob.x, ob.y - 8, 8);
      AudioBank.play('soft0', { vol: 0.4, rate: 1.3 });
      if (ob.hp <= 0) {
        ob.alive = false; st.removed[ob.id] = true;
        floatText(ob.x, ob.y - 20, '清理干净', '#d9f5b3');
        scheduleSave();
      }
    });
  }, { hl });
}

// --- animal interactions
function collectEgg(i) {
  const st = G.state;
  if (st.animals.eggs[i]) return;
  const e = EGG_SPOTS[i];
  st.animals.eggs[i] = true; addItem('egg', 1);
  AudioBank.play('pluck', { vol: 0.42, rate: 1.25 });
  spawnSparkles(e.x, e.y - 8, 6, '#ffe9a8');
  floatText(e.x, e.y - 20, '+1 土鸡蛋', '#ffe9a8');
  refreshHotbar(); refreshGoals(); scheduleSave();
}
function collectMilk() {
  const st = G.state;
  if (st.animals.milk) return;
  st.animals.milk = true; addItem('milk', 1);
  AudioBank.play('soft1', { vol: 0.45, rate: 0.9 });
  const cow = G.animals.cow;
  spawnSparkles(cow.x, cow.y - 12, 6, '#fff2d0');
  floatText(cow.x, cow.y - 24, '+1 鲜牛奶', '#fff2d0');
  refreshHotbar(); refreshGoals(); scheduleSave();
}

// ------------------------------------------------------------------ dialogue
function getNpcLines(id) {
  const st = G.state, d = st.day;
  if (id === 'mei') {
    if (!st.flags.talkedMei) return [
      '哎呀，你就是新搬来晨露谷的农场主吧？我是梅姨，杂货铺的店主。',
      '第一次种田的话，试试防风草和樱桃萝卜吧，三四天就能收获。',
      '种子和工具我都替你备好了——来，看看今天想种点什么？',
    ];
    const lines = [
      '今天想种点什么？',
      '小提示：下雨天土地会自动湿透，可以偷个懒啦。',
      '种出来的作物可以拿去农场边的木箱卖掉换金币，攒够了就多买些种子。',
      '每天给作物浇水，它们过一夜就会悄悄长大。',
    ];
    return [lines[d % lines.length]];
  }
  if (id === 'xiaoman') {
    if (!st.flags.talkedMu) return [
      '你就是新来的农场主吗？我是小满，住在白鹭茶屋！',
      '听说池塘里住着一条金色的大鱼，我每天都想去看。',
      '对了，这 2 包樱桃萝卜种子送给你，是我攒下来的！',
      '种下去之后记得每天浇水，三天就能收获啦。',
    ];
    const lines = [
      '池塘木栈桥的尽头鱼最多，老木爷爷说的！',
      '梅姨的杂货铺里有向日葵种子，开出花来金灿灿的，能卖好多金币。',
      '下雨的时候我喜歡趴在窗边听雨声，田地也会自己喝饱水呢。',
    ];
    return [lines[d % lines.length]];
  }
  if (id === 'laomu') {
    if (!st.flags.talkedMan) return [
      '年轻人，这片池塘我守了三十年，鱼最多的位置就在木栈桥尽头。',
      '拿上钓竿（按 6），面向水面按 E 抛竿。等鱼咬钩了，按住空格让绿区罩住小鱼。',
      '砍树要用斧头（按 4），敲石头要用镐子（按 5），别拿锄头跟它们较劲。',
      '每天给土地浇水，作物才会长大；下雨天就不用操心啦。',
    ];
    const lines = [
      '钓鱼急不得。绿区罩住小鱼，收线进度就会一点点涨上来。',
      '砍下来的树桩也能用斧头清理，能多攒点木材。',
      '水壶空了就来池塘边，面向水按 E 就能加满。',
    ];
    return [lines[d % lines.length]];
  }
  return ['今天天气真好。'];
}

function talkTo(npc) {
  const st = G.state;
  const lines = getNpcLines(npc.id);
  let onEnd = null;
  if (npc.id === 'mei') {
    onEnd = () => {
      if (!st.flags.talkedMei) { st.flags.talkedMei = true; refreshGoals(); }
      openShop();
    };
  } else if (npc.id === 'xiaoman') {
    onEnd = () => {
      if (!st.flags.talkedMu) {
        st.flags.talkedMu = true;
        st.seeds.radish = (st.seeds.radish || 0) + 2;
        refreshHotbar(); refreshGoals();
        AudioBank.play('j_quest', { vol: 0.5 });
        showToast('小满送了你 2 包樱桃萝卜种子！', 'success');
        scheduleSave();
      }
    };
  } else if (npc.id === 'laomu') {
    onEnd = () => { if (!st.flags.talkedMan) { st.flags.talkedMan = true; scheduleSave(); } };
  }
  openDialogue({ name: npc.name, role: npc.role, sprite: npc.sprite }, lines, onEnd);
}

function openDialogue(speaker, lines, onEnd) {
  G.dialogue = { speaker, lines: lines.slice(), idx: 0, chars: 0, lineLen: lines[0].length, onEnd: onEnd || null, lastTick: 0 };
  G.mode = 'dialogue';
  hideHint();
  UI.dialogueName.textContent = speaker.name;
  UI.dialogueRole.textContent = speaker.role || '';
  UI.dialogueText.textContent = '';
  UI.dialogue.classList.remove('hidden');
  UI.hud.classList.add('dialogue-open');
  AudioBank.play('j_dialog', { vol: 0.45 });
  drawPortrait(speaker.sprite);
  updateDialogueIndicator();
}
function drawPortrait(sprite) {
  const c = UI.portraitCanvas, x = c.getContext('2d');
  if (!c.width) { c.width = 160; c.height = 160; }
  x.imageSmoothingEnabled = false;
  const g = x.createLinearGradient(0, 0, 0, 160);
  g.addColorStop(0, '#a6da8e'); g.addColorStop(0.65, '#6cb87a'); g.addColorStop(1, '#3f8158');
  x.fillStyle = g; x.fillRect(0, 0, 160, 160);
  x.fillStyle = 'rgba(255, 248, 214, .2)'; x.beginPath(); x.arc(124, 30, 42, 0, Math.PI * 2); x.fill();
  x.fillStyle = 'rgba(38, 96, 62, .28)'; x.fillRect(0, 126, 160, 34);
  x.fillStyle = 'rgba(255, 255, 255, .12)';
  for (let i = 0; i < 5; i++) x.fillRect(12 + i * 31, 136 + (i % 2) * 5, 14, 2);
  const img = IMAGES[`char_${sprite}_idle`];
  if (img) {
    const n = Math.max(1, Math.floor(img.width / 96));
    const frame = Math.floor(G.time * 4) % n;
    x.drawImage(img, frame * 96 + 28, 10, 40, 40, 20, 20, 120, 120);
  }
}
function updateDialogueIndicator() {
  const d = G.dialogue; if (!d) return;
  UI.dialogueNext.innerHTML = d.chars >= d.lineLen ? `继续 <kbd>E</kbd> ▸` : `跳过 <kbd>E</kbd>`;
}
function advanceDialogue() {
  const d = G.dialogue; if (!d) return;
  const line = d.lines[d.idx];
  if (d.chars < line.length) { d.chars = line.length; UI.dialogueText.textContent = line; updateDialogueIndicator(); return; }
  d.idx++;
  AudioBank.play('select', { vol: 0.3 });
  if (d.idx >= d.lines.length) {
    const cb = d.onEnd;
    closeDialogue(true);
    if (cb) cb();
    return;
  }
  d.chars = 0; d.lineLen = d.lines[d.idx].length;
  UI.dialogueText.textContent = '';
  updateDialogueIndicator();
}
function closeDialogue(silent = false) {
  G.dialogue = null;
  UI.dialogue.classList.add('hidden');
  UI.hud.classList.remove('dialogue-open');
  if (G.mode === 'dialogue') G.mode = 'playing';
  if (!silent) AudioBank.play('close', { vol: 0.35 });
}

// ------------------------------------------------------------------ fishing
function startFishing() {
  const st = G.state; if (!st) return;
  if (st.energy < 5) { showToast('体力不够了，回家睡一觉吧。', 'warn'); return; }
  st.energy -= 5;
  st.player.reeling = true;
  G.fishing = { zoneY: 55, fishY: 12, progress: 42, hold: false, t: 0, dur: 0 };
  G.mode = 'fishing';
  hideHint();
  UI.fishing.classList.remove('hidden');
  UI.fishTarget.classList.remove('locked');
  AudioBank.play('drop1', { vol: 0.65, rate: 0.8 });
  AudioBank.play('j_dialog', { vol: 0.3 });
  refreshHud();
  updateFishingDom();
}
function updateFishing(dt) {
  const f = G.fishing; if (!f) return;
  f.t += dt;
  const zoneH = 25;
  f.zoneY += (f.hold ? -92 : 78) * dt;
  f.zoneY = clamp(f.zoneY, 0, 100 - zoneH);
  const fc = clamp(50 + 30 * Math.sin(f.t * 1.65) + 8 * Math.sin(f.t * 3.7 + 1), 5, 95);
  f.fishY = fc;
  const zc = f.zoneY + zoneH / 2;
  const inZone = Math.abs(zc - fc) <= zoneH / 2 + 5;
  f.progress += (inZone ? 40 : -26) * dt;
  f.progress = clamp(f.progress, 0, 100);
  f.inZone = inZone;
  updateFishingDom();
  if (f.progress >= 100) finishFishing(true);
  else if (f.progress <= 0 || f.t > 26) finishFishing(false);
}
function updateFishingDom() {
  const f = G.fishing; if (!f) return;
  UI.fishZone.style.top = f.zoneY + '%';
  UI.fishTarget.style.top = f.fishY + '%';
  UI.fishTarget.classList.toggle('locked', !!f.inZone);
  UI.fishProgress.style.width = f.progress + '%';
  UI.fishProgress.classList.toggle('danger', f.progress < 28 || !f.inZone);
  UI.fishPct.textContent = Math.round(f.progress) + '%';
  UI.fishTitle.textContent = f.progress > 78 ? '就差一点点，稳住！' : (f.inZone ? '鱼儿被绿区罩住啦！' : '稳住鱼线，把小鱼收上来');
}
function finishFishing(win) {
  const f = G.fishing; if (!f) return;
  const st = G.state;
  G.fishing = null;
  st.player.reeling = false;
  G.mode = 'playing';
  UI.fishing.classList.add('hidden');
  if (win) {
    const qty = Math.random() < 0.22 ? 2 : 1;
    addItem('fish', qty); st.stats.fish += qty;
    AudioBank.play('j_catch', { vol: 0.6 });
    floatText(st.player.x, st.player.y - 30, `+${qty} 溪流鲜鱼`, '#9be7ff');
    spawnSparkles(st.player.x, st.player.y - 12, 10, '#9be7ff');
    showToast(`钓到了 ${qty} 条溪流鲜鱼！拿去出货箱能卖个好价钱。`, 'success');
  } else {
    AudioBank.play('j_fail', { vol: 0.45 });
    showToast(f.t > 26 ? '鱼儿等得不耐烦，游走了…' : '鱼儿摆摆尾巴溜走了…下次让绿区稳稳罩住它！', 'warn');
  }
  refreshHotbar(); refreshHud(); refreshGoals(); scheduleSave();
  G.info = getActionInfo(); updateHint();
}
function cancelFishing() {
  if (!G.fishing) return;
  G.fishing = null;
  G.state.player.reeling = false;
  G.mode = 'playing';
  UI.fishing.classList.add('hidden');
  AudioBank.play('close', { vol: 0.35 });
  G.info = getActionInfo(); updateHint();
}

// ------------------------------------------------------------------ modals
function openModal(type, html, opts = {}) {
  if (G.mode === 'title') G.returnMode = 'title';
  else if (G.mode === 'playing') G.returnMode = 'playing';
  G.modalType = type;
  G.modalClosable = opts.closable !== false;
  G.mode = 'modal';
  UI.modalPanel.className = 'modal-panel ' + type;
  UI.modalPanel.innerHTML = html;
  UI.modalPanel.scrollTop = 0;
  G.modalOpenedAt = performance.now();
  UI.toasts.innerHTML = '';
  UI.modalLayer.classList.remove('hidden');
  UI.toasts.classList.add('modal-open');
  hideHint();
  if (!opts.silent) AudioBank.play('open', { vol: 0.45 });
  setTimeout(() => {
    const c = UI.modalPanel.querySelector('.modal-close');
    if (c && G.mode === 'modal') c.focus({ preventScroll: true });
  }, 30);
}
function closeModal(silent = false) {
  if (G.mode !== 'modal') return;
  UI.modalLayer.classList.add('hidden');
  UI.toasts.classList.remove('modal-open');
  G.modalType = null;
  const back = G.returnMode || 'playing';
  G.mode = back;
  G.returnMode = back === 'title' ? 'title' : 'playing';
  if (back === 'playing') {
    G.returnMode = 'playing';
    refreshHotbar(); refreshHud(); refreshGoals(false);
    G.info = getActionInfo(); updateHint();
  }
  if (!silent) AudioBank.play('close', { vol: 0.4 });
  const pending = G.pendingToasts.splice(0);
  if (pending.length) {
    setTimeout(() => {
      pending.forEach((t, i) => setTimeout(() => {
        if (G.mode !== 'modal') showToast(t.text, t.type, t.ms);
      }, i * 140));
    }, 200);
  }
}

function modalHeader(eyebrow, title, desc = '', closable = true) {
  return `<header class="modal-head"><span class="eyebrow">${eyebrow}</span><h2>${title}</h2>${desc ? `<p>${desc}</p>` : ''}${closable ? '<button class="modal-close" data-action="close" aria-label="关闭">×</button>' : ''}</header>`;
}

function openShop() {
  if (!G.state) return;
  if (G.mode === 'dialogue') closeDialogue(true);
  openModal('shop', buildShopHTML());
}
function buildShopHTML() {
  const st = G.state;
  const cards = SEED_ORDER.map((type) => {
    const c = CROPS[type], own = st.seeds[type] || 0;
    return `<div class="seed-card">
      <div class="seed-top"><div class="seed-icon"><img src="assets/crops/${type}_05.png" alt=""></div>
        <div class="seed-info"><div class="seed-name">${c.name}种子</div><div class="seed-meta">${c.days} 天成熟 · 收获售价 ${c.price} G</div></div></div>
      <div class="seed-bottom"><span class="owned">已有 <b>${own}</b> 包</span><button class="btn green buy-btn" data-buy="${type}" ${st.gold < c.seedPrice ? 'disabled' : ''}><span class="coin-sm"></span>${c.seedPrice} G 购买</button></div>
    </div>`;
  }).join('');
  return `${modalHeader('阿禾杂货铺 · 种子与农具', '今天想种点什么？', '梅姨把每一包种子都包得整整齐齐。买来的种子会放进背包，按 3 切换种子工具，到田里播种。')}
    <div class="shop-bar"><span class="tip">☀ 小提示：<b>${st.weather === 'rain' ? '今天下雨，不用浇水' : '每天浇水的作物，过夜就会长大'}</b></span><span>持有金币 <b id="shopGold">${formatG(st.gold)} G</b></span></div>
    <div class="shop-grid">${cards}</div>
    <div class="modal-foot"><span class="note">按 Esc 或点击右上角关闭 · 种子不会过期</span><span class="note">当前选中的种子：<b>${CROPS[st.selectedSeed].name}</b></span></div>`;
}

function buySeed(type) {
  const st = G.state, c = CROPS[type]; if (!c || G.modalType !== 'shop') return;
  if (st.gold < c.seedPrice) { AudioBank.play('error', { vol: 0.35 }); showToast('金币不够啦，先卖些农产品吧。', 'warn'); return; }
  st.gold -= c.seedPrice;
  st.seeds[type] = (st.seeds[type] || 0) + 1;
  AudioBank.play('coin', { vol: 0.35 });
  AudioBank.play('confirm', { vol: 0.25 });
  updateShopDom();
  refreshHud(); refreshHotbar(); scheduleSave();
}
function updateShopDom() {
  const st = G.state;
  const goldEl = $('shopGold'); if (goldEl) goldEl.textContent = formatG(st.gold) + ' G';
  SEED_ORDER.forEach((type) => {
    const btn = UI.modalPanel.querySelector(`[data-buy="${type}"]`); if (!btn) return;
    const card = btn.closest('.seed-card'); const own = card && card.querySelector('.owned b');
    if (own) own.textContent = st.seeds[type] || 0;
    btn.disabled = st.gold < CROPS[type].seedPrice;
  });
}

function openSell() {
  if (!G.state) return;
  openModal('sell', buildSellHTML());
}
function buildSellHTML() {
  const st = G.state, inv = st.inventory;
  const rows = [];
  let total = 0, count = 0;
  sellableIds().forEach((id) => {
    const qty = inv[id] || 0; if (qty <= 0) return;
    const info = itemInfo(id); total += info.price * qty; count += qty;
    rows.push(`<div class="sell-row">
      <div class="sell-icon"><img src="${info.icon}" alt=""></div>
      <div class="sell-info"><b>${info.name}</b><small>${CROPS[id] ? '新鲜作物' : info.desc} · 单价 ${info.price} G</small></div>
      <div class="sell-actions"><span class="sell-qty">×${qty}</span>
        <button class="btn small ghost-brown" data-sell="${id}" data-qty="1">卖 1</button>
        <button class="btn small brown" data-sell="${id}" data-qty="all">全卖</button></div>
    </div>`);
  });
  const body = rows.length
    ? `<div class="sell-list">${rows.join('')}</div>
       <div class="sell-footer"><span class="sell-total">全部卖出可得<b>${formatG(total)} G</b>（共 ${count} 件）</span><button class="btn primary" data-sellall="1">全部出售</button></div>`
    : `<div class="empty-state"><b>出货箱里空空的</b>收获作物、钓鱼、捡鸡蛋或挤牛奶之后，就能拿来这里换金币啦。</div>`;
  return `${modalHeader('农场边的木制出货箱', '把今天的收获换成金币', '卖出的农产品会被镇上的小货车带走，金币立刻到账。')}
    <div class="shop-bar"><span class="tip">当前持有 <b>${formatG(st.gold)} G</b></span><span>背包里可出售 <b>${count}</b> 件</span></div>${body}`;
}
function sellItem(id, qtyMode) {
  const st = G.state, inv = st.inventory; if (G.modalType !== 'sell') return;
  const have = inv[id] || 0; if (have <= 0) return;
  const take = qtyMode === 'all' ? have : Math.min(have, parseInt(qtyMode, 10) || 1);
  const info = itemInfo(id), gain = info.price * take;
  inv[id] = have - take; if (inv[id] <= 0) delete inv[id];
  st.gold += gain; st.stats.sold += take; st.stats.earned += gain; st.stats.todayEarned += gain;
  AudioBank.play('coin2', { vol: 0.45 });
  const scroll = UI.modalPanel.scrollTop;
  UI.modalPanel.innerHTML = buildSellHTML();
  UI.modalPanel.scrollTop = scroll;
  refreshHud(); refreshHotbar(); refreshGoals(); scheduleSave();
  showToast(`售出 ${info.name} ×${take}，收入 +${gain} G`, 'gold', 2000);
}
function sellAll() {
  const st = G.state, inv = st.inventory; if (G.modalType !== 'sell') return;
  let total = 0, count = 0;
  sellableIds().forEach((id) => {
    const qty = inv[id] || 0; if (qty <= 0) return;
    total += itemInfo(id).price * qty; count += qty;
    delete inv[id];
  });
  if (!count) return;
  st.gold += total; st.stats.sold += count; st.stats.earned += total; st.stats.todayEarned += total;
  AudioBank.play('coin2', { vol: 0.55 });
  const scroll = UI.modalPanel.scrollTop;
  UI.modalPanel.innerHTML = buildSellHTML();
  UI.modalPanel.scrollTop = scroll;
  refreshHud(); refreshHotbar(); refreshGoals(); scheduleSave();
  showToast(`全部售出 ${count} 件，收入 +${total} G`, 'gold', 2400);
}

function openBag() {
  if (!G.state) return;
  if (G.mode === 'modal' && G.modalType === 'bag') { closeModal(); return; }
  if (G.mode !== 'playing') return;
  openModal('bag', buildBagHTML());
}
function buildBagHTML() {
  const st = G.state, inv = st.inventory;
  const seedsHtml = SEED_ORDER.map((type) => {
    const cnt = st.seeds[type] || 0, selected = st.selectedSeed === type;
    return `<button class="bag-item${selected ? ' selected' : ''}" data-seed="${type}" ${cnt <= 0 ? 'disabled' : ''}>
      <img src="assets/crops/${type}_05.png" alt=""><span class="bi-text"><span class="bi-name">${CROPS[type].name}种子</span><span class="bi-count">×${cnt} · 点击选用</span></span>${selected ? '<span class="bi-tag">当前</span>' : ''}</button>`;
  }).join('');
  const items = sellableIds().filter((id) => (inv[id] || 0) > 0);
  let bagHtml = '';
  if (items.length) {
    bagHtml = items.map((id) => {
      const info = itemInfo(id);
      return `<div class="bag-item"><img src="${info.icon}" alt=""><span class="bi-text"><span class="bi-name">${info.name}</span><span class="bi-count">×${inv[id]} · ${info.price} G</span></span></div>`;
    }).join('');
  } else {
    bagHtml = '<div class="bag-empty">背包里还没有农产品。去田里收获，或者到池塘边钓钓鱼吧。</div>';
  }
  return `${modalHeader('背包', '种子袋与今天的收获', '点击有库存的种子即可设为当前种子，并自动切换到播种工具。')}
    <div class="bag-section"><h3>种子袋 <small>点击设为当前种子 · 按 3 使用</small></h3><div class="bag-grid">${seedsHtml}</div></div>
    <div class="bag-section"><h3>农产品与材料 <small>可以拿到出货箱出售</small></h3><div class="bag-grid">${bagHtml}</div></div>
    <div class="bag-footer"><b>随身工具：</b>锄头（1）· 水壶（2）· 种子（3）· 斧头（4）· 镐子（5）· 钓竿（6）<br>金币：<b>${formatG(st.gold)} G</b> · 体力：<b>${Math.ceil(st.energy)}/${st.maxEnergy}</b> · 水壶：<b>${st.water}/${st.maxWater}</b></div>`;
}
function chooseSeedFromBag(type) {
  const st = G.state; if (!st || (st.seeds[type] || 0) <= 0) return;
  st.selectedSeed = type; st.selectedTool = 'seeds';
  AudioBank.play('select', { vol: 0.35 });
  closeModal(true);
  refreshHotbar();
  showToast(`已选择 ${CROPS[type].name}种子 ×${st.seeds[type]}，去田里播种吧。`, 'info', 2200);
  scheduleSave();
}

function openSleepModal() {
  if (!G.state) return;
  openModal('sleep', buildSleepHTML());
}
function buildSleepHTML() {
  const st = G.state, nextWeather = getWeather(st.day + 1);
  return `${modalHeader('回家休息', '要休息到明天早上吗？', '', true)}
    <div class="sleep-facts">
      <div class="fact"><small>现在时间</small><b>${formatClock(st.timeAbs)}</b></div>
      <div class="fact"><small>当前体力</small><b>${Math.ceil(st.energy)} / ${st.maxEnergy}</b></div>
      <div class="fact"><small>水壶水量</small><b>${st.water} / ${st.maxWater}</b></div>
      <div class="fact"><small>田里作物</small><b>${Object.keys(st.crops).length} 株</b></div>
    </div>
    <p style="margin:12px 0 0;font-size:12.5px;line-height:1.7;color:#705a43;">好好睡一觉，体力会完全恢复。浇过水的作物会在夜里悄悄长大。<br>明天：<b style="color:${nextWeather === 'rain' ? '#3f7c9a' : '#9a642e'}">${weatherName(nextWeather)}</b>${nextWeather === 'rain' ? '，雨水会替你浇灌土地。' : '，记得给作物浇水。'}</p>
    <div class="modal-actions"><button class="btn ghost-brown" data-action="sleep-cancel">再逛逛</button><button class="btn primary" data-action="sleep-confirm">睡到明天</button></div>`;
}

function showSummaryModal() {
  openModal('summary', buildSummaryHTML(), { closable: false, silent: true });
}
function buildSummaryHTML() {
  const s = G.lastSummary, st = G.state;
  const wtext = s.weather === 'rain' ? '今天有小雨，土地会自动保持湿润，不用浇水。' : '今天阳光很好，记得给田里的作物浇水。';
  return `${modalHeader(`${s.weekday} · ${s.weather === 'rain' ? '小雨' : '晴朗'}`, s.passOut ? `昨晚累得在路边睡着了……` : `早安，第 ${s.day} 天`, s.passOut ? '下次记得早点回家休息，体力只恢复了一部分。' : '新的一天开始了，农场在晨光里等着你。', false)}
    <div class="summary-grid">
      <div class="summary-tile"><img src="assets/crops/parsnip_05.png" alt=""><b>${s.harvested}</b><small>昨日收获</small></div>
      <div class="summary-tile"><img src="assets/ui/happiness_02.png" alt=""><b>${formatG(s.earned)}</b><small>昨日收入 (G)</small></div>
      <div class="summary-tile"><img src="assets/crops/sunflower_04.png" alt=""><b>${s.crops}</b><small>田里作物</small></div>
    </div>
    <div class="weather-note"><span style="font-size:18px">${s.weather === 'rain' ? '☂' : '☀'}</span><span>${wtext}${st ? ` 背包里有 ${invTotal()} 件收获，金币 ${formatG(st.gold)} G。` : ''}</span></div>
    <div class="modal-actions"><button class="btn primary" data-action="summary-close">开始新的一天</button></div>`;
}

function openControls() {
  const fromTitle = G.mode === 'title';
  openModal('controls', buildControlsHTML(true), { closable: true, silent: false });
  G.returnMode = fromTitle ? 'title' : 'playing';
}
function controlsBodyHtml() {
  return `<div class="ctrl-grid">
      <div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / 方向键</div><div>在农场和镇子上走动</div>
      <div><kbd>Shift</kbd> + 移动</div><div>小跑（不消耗体力）</div>
      <div><kbd>E</kbd> / <kbd>空格</kbd> / 鼠标左键</div><div>使用当前工具，或和身边的人、建筑互动</div>
      <div><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> <kbd>5</kbd> <kbd>6</kbd></div><div>锄头 / 水壶 / 种子 / 斧头 / 镐子 / 钓竿</div>
      <div><kbd>B</kbd></div><div>打开背包，更换当前种子</div>
      <div><kbd>M</kbd></div><div>开关音乐与音效</div>
      <div><kbd>Esc</kbd></div><div>关闭窗口 / 打开菜单</div>
      <div>钓鱼时</div><div>按住 <kbd>空格</kbd> 或鼠标左键抬升绿区，罩住小鱼直到进度满</div>
    </div>
    <div class="ctrl-section"><b>一天的节奏：</b>用锄头开垦农田 → 播种 → 每天浇水 → 成熟后收获 → 拿到农场旁的出货箱卖掉。<br><b>别忘了：</b>去镇上杂货铺买新种子，到池塘木栈桥钓鱼，和梅姨、小满、老木聊聊天。累了就回家睡觉，凌晨 2 点会累倒在路边哦。</div>`;
}
function buildControlsHTML(withFooter = true) {
  return `${modalHeader('农场主手册', '怎么在晨露谷过日子', '不用着急，这里没有倒计时，也没有会失败的关卡。按自己的节奏慢慢来。')}
    ${controlsBodyHtml()}
    ${withFooter ? '<div class="modal-actions"><button class="btn green" data-action="close">知道啦，去种田</button></div>' : ''}`;
}

function openPause() {
  if (!G.state || G.mode !== 'playing') return;
  G.confirmRestart = false;
  openModal('pause', buildPauseHTML(), { closable: true });
}
function buildPauseHTML() {
  const st = G.state;
  const restartLabel = G.confirmRestart ? '再点一次，确认重新开始' : '重新开始';
  return `${modalHeader('暂停', '歇一会儿，喝口茶', '进度会自动保存，也可以现在手动保存。', true)}
    <div class="pause-facts">
      <span>第 <b>${st.day}</b> 天 · ${weekdayName(st.day)}</span><span>金币 <b>${formatG(st.gold)}</b> G</span>
      <span>收获 <b>${st.stats.harvested}</b></span><span>钓鱼 <b>${st.stats.fish}</b></span><span>砍树 <b>${st.stats.chopped}</b></span>
    </div>
    <div style="margin-top:12px">${controlsBodyHtml()}</div>
    <div class="modal-actions">
      <button class="btn danger" data-action="restart">${restartLabel}</button>
      <span style="flex:1"></span>
      <button class="btn ghost-brown" data-action="title">回到标题</button>
      <button class="btn brown" data-action="save">保存进度</button>
      <button class="btn primary" data-action="resume">继续游戏</button>
    </div>`;
}

// simple letter-like modals for mailbox, notice board, tea house
function openLetterModal(eyebrow, title, html) {
  if (!G.state) return;
  openModal('letter', `${modalHeader(eyebrow, title, '', true)}${html}<div class="modal-actions"><button class="btn green" data-action="close">收好啦</button></div>`);
}
function openMailbox() {
  const st = G.state;
  let extra = '';
  if (!st.flags.mailbox) {
    st.flags.mailbox = true; st.gold += 30;
    extra = `<p style="margin:10px 0 0;padding:9px 12px;border-radius:12px;background:rgba(255,209,102,.2);border:1px solid rgba(198,146,68,.4);font-size:13px;color:#7b5628;">信封里还夹着 <b>30 G</b> 的新农人礼金，已经放进你的钱包啦。</p>`;
    AudioBank.play('coin', { vol: 0.4 }); AudioBank.play('confirm', { vol: 0.3 });
    refreshHud(); scheduleSave();
  }
  openLetterModal('农场的红色信箱', '一封带着麦香的信', `<p style="margin:0;font-family:var(--font-display);font-size:16px;line-height:1.95;color:#4a3929;">亲爱的农场主：<br>欢迎来到晨露谷！我是隔壁杂货铺的梅姨。田里已经替你留好了种子，记得每天浇水；镇上的小满和老木都是热心肠，有空去和他们聊聊天吧。<br><span style="display:block;text-align:right;margin-top:6px">—— 梅姨</span></p>${extra}`);
}
function openNotice() {
  const st = G.state; st.flags.notice = true;
  openLetterModal('镇中心的木制公告栏', '晨露谷本周小报', `<div style="font-size:13.5px;line-height:1.95;color:#4a3929">
    <p style="margin:0 0 6px"><b>☂ 天气：</b>每四天里大约会下一场雨，雨天土地会自动湿透，不用浇水。</p>
    <p style="margin:0 0 6px"><b>🎣 钓鱼：</b>木栈桥尽头鱼儿最多。抛竿后按住空格抬升绿区，稳稳罩住小鱼直到进度满。</p>
    <p style="margin:0 0 6px"><b>🌱 耕种：</b>锄头开垦 → 种子播种 → 每天浇水 → 成熟收获 → 出货箱出售。不同作物成熟天数和售价都不一样。</p>
    <p style="margin:0"><b>🏡 休息：</b>回家门口按 E 可以睡觉，恢复体力并进入第二天；凌晨 2 点会累倒在路边。</p></div>`);
}
function openTeaHouse() {
  const st = G.state; st.flags.tea = true;
  openLetterModal('白鹭茶屋', '窗边飘来烤苹果的香气', `<p style="margin:0;font-size:13.5px;line-height:1.95;color:#4a3929">茶屋今天没有营业，小满把刚烤好的苹果派放在窗台上晾着。门口的牌子上写着：<br><br><b style="font-family:var(--font-display);font-size:17px;color:#6d4a29">“今日特供：蜂蜜苹果茶。农场主免费续杯。”</b><br><br>小满这会儿大概正在镇中心的广场上玩吧。</p>`);
}

// modal action delegation
function handleModalAction(action) {
  const st = G.state;
  switch (action) {
    case 'close': closeModal(); break;
    case 'sleep-cancel': closeModal(); break;
    case 'sleep-confirm': sleepToNextDay(false); break;
    case 'summary-close':
      closeModal(true); G.mode = 'playing'; G.returnMode = 'playing';
      AudioBank.play('confirm', { vol: 0.35 });
      showToast(G.lastSummary && G.lastSummary.weather === 'rain' ? '今天下雨啦，土地会自动浇湿，不用浇水哦。' : '新的一天开始啦，去田里看看吧。', 'info', 2800);
      refreshAll(false);
      break;
    case 'resume': closeModal(); break;
    case 'save':
      if (saveGame(true)) { showToast('进度已保存', 'success', 1800); AudioBank.play('confirm', { vol: 0.35 }); }
      else showToast('保存失败：浏览器不允许写入本地存储。', 'warn');
      break;
    case 'title':
      saveGame(); closeModal(true); G.returnMode = 'playing'; showTitle();
      break;
    case 'restart':
      if (!G.confirmRestart) {
        G.confirmRestart = true;
        const scroll = UI.modalPanel.scrollTop;
        UI.modalPanel.innerHTML = buildPauseHTML(); UI.modalPanel.scrollTop = scroll;
      } else {
        G.confirmRestart = false;
        try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
        closeModal(true); G.returnMode = 'playing';
        startNewGame();
      }
      break;
    default: break;
  }
}

// ------------------------------------------------------------------ save / title / day flow
function saveGame() {
  const st = G.state; if (!st || !st.started) return false;
  try {
    const data = JSON.parse(JSON.stringify(st));
    data.savedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    G.lastSaveAt = Date.now();
    return true;
  } catch (e) { return false; }
}
function scheduleSave() {
  if (G.saveT) clearTimeout(G.saveT);
  G.saveT = setTimeout(() => { G.saveT = null; if (G.state) saveGame(); }, 450);
}
function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || s.v !== 1 || !s.started) return null;
    return s;
  } catch (e) { return null; }
}

function refreshTitleButtons() {
  const save = readSave();
  if (!G.loaded) {
    UI.btnNew.disabled = true; UI.btnContinue.disabled = true; UI.btnHelp.disabled = true;
    UI.titleLoading.classList.remove('hidden');
    return;
  }
  UI.titleLoading.classList.add('hidden');
  UI.btnNew.disabled = false; UI.btnContinue.disabled = false; UI.btnHelp.disabled = false;
  if (save) {
    UI.btnContinue.classList.remove('hidden');
    UI.btnContinue.className = 'btn primary big';
    UI.btnNew.className = 'btn secondary big';
    UI.btnContinue.querySelector('span').textContent = '继续旅程';
    UI.continueInfo.textContent = `第 ${save.day} 天 · ${formatG(save.gold)} G · ${weatherName(save.weather || 'sunny')}`;
  } else {
    UI.btnContinue.classList.add('hidden');
    UI.btnNew.className = 'btn primary big';
  }
}

function showTitle() {
  G.mode = 'title'; G.state = null; G.returnMode = 'title';
  G.fishing = null; G.dialogue = null; G.modalType = null;
  UI.hud.classList.add('hidden');
  UI.hud.classList.remove('dialogue-open');
  UI.modalLayer.classList.add('hidden');
  UI.fishing.classList.add('hidden');
  UI.dialogue.classList.add('hidden');
  UI.title.classList.remove('hidden');
  UI.fade.classList.remove('show');
  UI.toasts.innerHTML = '';
  UI.toasts.classList.remove('modal-open');
  G.pendingToasts = [];
  hideHint();
  G.particles = []; G.floats = [];
  G.trees = TREE_BASE.map((t) => ({ ...t, alive: true, hp: 2, flash: 0 }));
  G.obstacles = []; G.npcs = makeNpcs(); G.animals = makeAnimals();
  G.cam.x = 150; G.cam.y = 122;
  AudioBank.setRain(false);
  refreshTitleButtons();
}

function startNewGame() {
  G.state = newState();
  initRuntime();
  beginPlaying('欢迎来到晨露谷！先挥起锄头，在屋前的田里开垦几块土地吧。');
  saveGame();
}
function continueGame() {
  const s = readSave();
  if (!s) { refreshTitleButtons(); return; }
  if (!s.stats) s.stats = newState().stats;
  if (!s.flags) s.flags = newState().flags;
  if (!s.seeds) s.seeds = {};
  if (!s.inventory) s.inventory = {};
  if (!s.soil) s.soil = {};
  if (!s.crops) s.crops = {};
  if (!s.removed) s.removed = {};
  if (!s.animals) s.animals = { eggs: [false, false, false], milk: false };
  if (!s.selectedSeed || !CROPS[s.selectedSeed]) s.selectedSeed = 'parsnip';
  if (!s.selectedTool || !TOOL_BY_ID[s.selectedTool]) s.selectedTool = 'hoe';
  if (!s.weather) s.weather = getWeather(s.day);
  G.state = s;
  initRuntime();
  beginPlaying(`欢迎回来！今天是第 ${s.day} 天，${weekdayName(s.day)}。`, true);
}
function beginPlaying(welcome, resumed = false) {
  UI.title.classList.add('hidden');
  UI.hud.classList.remove('hidden');
  UI.fade.classList.remove('show');
  G.mode = 'playing'; G.returnMode = 'playing';
  UI.toasts.innerHTML = '';
  UI.toasts.classList.remove('modal-open');
  G.pendingToasts = [];
  AudioBank.init();
  AudioBank.setRain(G.state.weather === 'rain');
  G.autosaveT = 0;
  refreshAll(false);
  G.info = getActionInfo(); updateHint();
  if (welcome) setTimeout(() => { if (G.state && G.mode === 'playing') showToast(welcome, resumed ? 'success' : 'gold', 3200); }, 380);
}
function refreshAll(announce = true) {
  refreshHud(); refreshHotbar(); refreshGoals(announce);
  if (G.mode === 'playing') { G.info = getActionInfo(); updateHint(); }
}

function initRuntime() {
  const st = G.state;
  st.player.action = null; st.player.moveT = 0; st.player.stepT = 0; st.player.reeling = false;
  st.player.x = clamp(st.player.x, 30, 930); st.player.y = clamp(st.player.y, 40, 620);
  G.trees = TREE_BASE.map((t) => ({ ...t, alive: !st.removed[t.id], hp: 2, flash: 0 }));
  G.obstacles = OBSTACLE_BASE.map((o) => ({ ...o, alive: !st.removed[o.id], hp: o.kind === 'weed' ? 1 : 2, flash: 0 }));
  G.npcs = makeNpcs();
  G.animals = makeAnimals();
  G.particles = []; G.floats = [];
  G.dialogue = null; G.fishing = null; G.modalType = null; G.confirmRestart = false;
  G.info = null; G.hintKey = ''; G.goalsSig = '';
  G.cam.x = clamp(st.player.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  G.cam.y = clamp(st.player.y - VIEW_H / 2 + 12, 0, WORLD_H - VIEW_H);
  G.camDraw = { x: Math.round(G.cam.x), y: Math.round(G.cam.y) };
  G.prevGoalsDone = new Set(getGoals().filter((g) => g.cur >= g.max).map((g) => g.id));
  G.goalsSig = '';
  refreshGoals(false);
  refreshTitleButtons();
}

function advanceDay(passOut) {
  const st = G.state;
  const prevRain = st.weather === 'rain';
  const nextDay = st.day + 1, nextWeather = getWeather(nextDay);
  // grow crops overnight if they were watered today (or rain did it)
  Object.keys(st.crops).forEach((k) => {
    const crop = st.crops[k]; if (!crop) return;
    const info = CROPS[crop.type]; if (!info) return;
    const watered = (st.soil[k] && st.soil[k].watered) || prevRain;
    if (watered && crop.growth < info.days) crop.growth = Math.min(info.days, crop.growth + 1);
  });
  // next day's rain waters everything for the day ahead
  Object.keys(st.soil).forEach((k) => { st.soil[k].watered = nextWeather === 'rain'; });
  G.lastSummary = {
    day: nextDay, weekday: weekdayName(nextDay), weather: nextWeather,
    harvested: st.stats.todayHarvested || 0, earned: st.stats.todayEarned || 0,
    crops: Object.keys(st.crops).length, passOut: !!passOut,
  };
  st.day = nextDay; st.weather = nextWeather; st.timeAbs = TIME_START;
  st.energy = passOut ? Math.round(st.maxEnergy * 0.75) : st.maxEnergy;
  st.water = st.maxWater;
  st.animals.eggs = [false, false, false]; st.animals.milk = false;
  st.stats.todayEarned = 0; st.stats.todayHarvested = 0; st.stats.days = nextDay;
  st.player.x = 160; st.player.y = 198; st.player.dir = 'down';
  st.player.action = null; st.player.reeling = false; st.player.moveT = 0; st.player.stepT = 0;
  G.particles = []; G.floats = []; G.fishing = null; G.dialogue = null;
  G.cam.x = clamp(st.player.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  G.cam.y = clamp(st.player.y - VIEW_H / 2 + 12, 0, WORLD_H - VIEW_H);
  AudioBank.setRain(nextWeather === 'rain');
  AudioBank.play('j_day', { vol: 0.5 });
  refreshHotbar(); refreshHud(); refreshGoals(false);
  G.prevGoalsDone = new Set(getGoals().filter((g) => g.cur >= g.max).map((g) => g.id));
  saveGame();
}

function sleepToNextDay(passOut) {
  if (!G.state || G.mode === 'transition') return;
  closeModal(true);
  G.mode = 'transition';
  hideHint();
  UI.fade.classList.add('show');
  AudioBank.play('j_sleep', { vol: 0.55 });
  G.transitionT = 0;
  setTimeout(() => {
    if (!G.state) return;
    advanceDay(passOut);
    G.returnMode = 'playing';
    showSummaryModal();
    UI.fade.classList.remove('show');
  }, 640);
}
function passOut() {
  if (G.mode !== 'playing') return;
  showToast('你累得在路边睡着了……下次记得早点回家。', 'warn', 2400);
  sleepToNextDay(true);
}

// ------------------------------------------------------------------ input & UI events
function toggleSound() {
  AudioBank.init();
  const muted = AudioBank.toggleMute();
  UI.btnSound.classList.toggle('muted', muted);
  UI.btnSound.textContent = muted ? '静' : '♪';
  UI.btnSound.title = muted ? '开启声音 (M)' : '关闭声音 (M)';
  if (!muted) AudioBank.play('select', { vol: 0.3 });
}

function keyDownHandler(e) {
  const code = e.code;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
  if (e.repeat) {
    if (G.mode === 'fishing' && (code === 'Space' || code === 'Enter' || code === 'KeyE')) G.fishing.hold = true;
    return;
  }
  input.keys.add(code);
  if (G.mode === 'title') {
    if (code === 'Enter') { e.preventDefault(); const b = readSave() ? UI.btnContinue : UI.btnNew; if (G.loaded) b.click(); }
    return;
  }
  if (G.mode === 'fishing') {
    if (code === 'Space' || code === 'Enter' || code === 'KeyE') G.fishing.hold = true;
    else if (code === 'Escape') cancelFishing();
    return;
  }
  if (G.mode === 'dialogue') {
    if (code === 'KeyE' || code === 'Space' || code === 'Enter') { e.preventDefault(); advanceDialogue(); }
    return;
  }
  if (G.mode === 'modal') {
    if (code === 'Escape' && G.modalClosable) closeModal();
    return;
  }
  if (G.mode === 'transition') return;
  if (G.mode !== 'playing') return;
  if (code === 'Escape') { openPause(); return; }
  if (code === 'KeyB' || code === 'KeyI') { openBag(); return; }
  if (code === 'KeyM') { toggleSound(); return; }
  if (code === 'KeyE' || code === 'Space' || code === 'KeyF') { e.preventDefault(); tryAction(); return; }
  const dm = code.match(/^Digit([1-6])$/);
  if (dm) selectTool(TOOLS[Number(dm[1]) - 1].id);
}
function keyUpHandler(e) {
  input.keys.delete(e.code);
  if (G.mode === 'fishing' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE')) G.fishing.hold = false;
}

function bindUI() {
  window.addEventListener('keydown', keyDownHandler);
  window.addEventListener('keyup', keyUpHandler);
  window.addEventListener('blur', () => { input.keys.clear(); if (G.fishing) G.fishing.hold = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { input.keys.clear(); if (G.fishing) G.fishing.hold = false; } });
  window.addEventListener('beforeunload', () => { if (G.state && G.state.started && G.mode !== 'title') saveGame(); });

  UI.btnNew.addEventListener('click', () => { if (G.loaded) startNewGame(); });
  UI.btnContinue.addEventListener('click', () => { if (G.loaded) continueGame(); });
  UI.btnHelp.addEventListener('click', () => { if (G.loaded) openControls(); });

  UI.btnBag.addEventListener('click', () => { if (G.mode === 'playing') openBag(); });
  UI.btnSound.addEventListener('click', toggleSound);
  UI.btnMenu.addEventListener('click', () => { if (G.mode === 'playing') openPause(); else if (G.mode === 'modal' && G.modalClosable) closeModal(); });
  UI.seedLine.addEventListener('click', () => { if (G.mode === 'playing') openBag(); });
  UI.contextHint.addEventListener('click', () => { if (G.mode === 'playing') tryAction(); });

  UI.hotbar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tool]'); if (!b || G.mode !== 'playing') return;
    const tool = b.dataset.tool;
    // Tapping the seeds slot again opens the bag so the active seed can be swapped (handy on touch screens).
    if (tool === 'seeds' && G.state.selectedTool === 'seeds') { openBag(); return; }
    selectTool(tool);
  });
  canvas.addEventListener('pointerdown', (e) => {
    // Mouse/pen can act directly on the world; touch players use the dedicated 「用」 button
    // (or tap the action hint) so taps around the HUD never trigger tools by accident.
    if (G.mode === 'playing' && e.pointerType !== 'touch') { e.preventDefault(); tryAction(); }
  });

  // modal events
  UI.modalBackdrop.addEventListener('click', () => {
    if (G.mode === 'modal' && G.modalClosable && performance.now() - (G.modalOpenedAt || 0) > 280) closeModal();
  });
  UI.modalPanel.addEventListener('click', (e) => {
    const el = e.target.closest('[data-buy],[data-sell],[data-sellall],[data-seed],[data-action]');
    if (!el) return;
    if (el.dataset.buy) buySeed(el.dataset.buy);
    else if (el.dataset.sell) sellItem(el.dataset.sell, el.dataset.qty);
    else if (el.dataset.sellall) sellAll();
    else if (el.dataset.seed) chooseSeedFromBag(el.dataset.seed);
    else if (el.dataset.action) handleModalAction(el.dataset.action);
  });

  // dialogue events
  UI.dialogueBox.addEventListener('click', () => { if (G.mode === 'dialogue') advanceDialogue(); });

  // fishing events
  UI.fishing.addEventListener('pointerdown', (e) => {
    if (G.mode !== 'fishing' || !G.fishing) return;
    if (e.target.closest('#fishCancel')) return;
    e.preventDefault(); G.fishing.hold = true;
  });
  window.addEventListener('pointerup', () => { if (G.fishing) G.fishing.hold = false; });
  window.addEventListener('pointercancel', () => { if (G.fishing) G.fishing.hold = false; });
  UI.fishCancel.addEventListener('click', (e) => { e.stopPropagation(); cancelFishing(); });

  // touch controls
  UI.touchControls.querySelectorAll('.dpad-btn').forEach((btn) => {
    const dir = btn.dataset.dir;
    const down = (e) => { e.preventDefault(); input.touch[dir] = true; btn.classList.add('pressed'); };
    const up = (e) => { input.touch[dir] = false; btn.classList.remove('pressed'); };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  });
  // Use click (not pointerdown) so the tap that opens a small modal cannot ghost-click the backdrop and close it.
  UI.touchAction.addEventListener('click', (e) => { e.preventDefault(); if (G.mode === 'playing') tryAction(); });
  UI.touchRun.addEventListener('click', () => {
    input.touch.run = !input.touch.run;
    UI.touchRun.classList.toggle('on', input.touch.run);
  });
}

// ------------------------------------------------------------------ update
function updateParticles(dt) {
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt;
    if (p.life <= 0) G.particles.splice(i, 1);
  }
  for (let i = G.floats.length - 1; i >= 0; i--) {
    const f = G.floats[i];
    f.life -= dt; f.y -= 14 * dt;
    if (f.life <= 0) G.floats.splice(i, 1);
  }
  for (const d of G.rainDrops) {
    d.y += d.speed * dt; d.x -= d.speed * 0.32 * dt;
    if (d.y > 370) { d.y = -rand(4, 30); d.x = rand(0, 720); }
    if (d.x < -20) d.x += 670;
  }
}
function updateTitleCamera(dt) {
  const tx = 150 + Math.sin(G.time * 0.055) * 28, ty = 120 + Math.sin(G.time * 0.08 + 1) * 12;
  const k = Math.min(1, dt * 1.5);
  G.cam.x = lerp(G.cam.x, tx, k); G.cam.y = lerp(G.cam.y, ty, k);
}

function updatePlaying(dt) {
  const st = G.state, p = st.player;
  // clock
  st.timeAbs += dt * MIN_PER_SEC;
  if (st.timeAbs >= TIME_END) { st.timeAbs = TIME_END; refreshHud(); passOut(); return; }

  // player movement & action
  if (p.action) {
    const a = p.action; a.t += dt;
    if (!a.hit && a.t >= a.hitTime) { a.hit = true; a.onHit(); }
    if (p.action && a.t >= a.dur) { p.action = null; }
  } else {
    let dx = 0, dy = 0;
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft') || input.touch.left) dx -= 1;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight') || input.touch.right) dx += 1;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp') || input.touch.up) dy -= 1;
    if (input.keys.has('KeyS') || input.keys.has('ArrowDown') || input.touch.down) dy += 1;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy); dx /= len; dy /= len;
      if (Math.abs(dx) > Math.abs(dy)) p.dir = dx > 0 ? 'right' : 'left';
      else if (dy !== 0) p.dir = dy > 0 ? 'down' : 'up';
      const running = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || input.keys.has('KeyR') || input.touch.run;
      const speed = running ? 118 : 76;
      moveWithCollision(p, dx * speed * dt, dy * speed * dt);
      p.moveT += dt;
      p.stepT -= dt * (running ? 1.45 : 1);
      if (p.stepT <= 0) {
        p.stepT = 0.33;
        AudioBank.play('step' + randInt(0, 4), { vol: 0.16, rate: rand(0.92, 1.1) });
      }
      if (running && Math.random() < dt * 7) spawnDust(p.x, p.y - 1, 1, '#e3d3a2');
    } else {
      p.moveT = 0;
    }
  }

  // NPCs
  for (const n of G.npcs) {
    if (n.range) {
      n.x += n.vx * dt; n.walkT += dt; n.walking = true;
      if (n.x >= n.range[1]) { n.x = n.range[1]; n.vx = -n.speed; n.dir = 'left'; }
      if (n.x <= n.range[0]) { n.x = n.range[0]; n.vx = n.speed; n.dir = 'right'; }
    } else n.walking = false;
  }
  // chickens & duck
  const A = G.animals;
  for (const ch of A.chickens) {
    ch.t -= dt;
    if (ch.t <= 0) { ch.t = rand(1.6, 4.2); ch.tx = rand(108, 164); ch.ty = rand(404, 452); }
    const ddx = ch.tx - ch.x, ddy = ch.ty - ch.y, dd = Math.hypot(ddx, ddy);
    if (dd > 1.5) { ch.x += ddx / dd * 15 * dt; ch.y += ddy / dd * 15 * dt; ch.moving = true; ch.anim += dt * 7; }
    else ch.moving = false;
  }
  A.duck.angle += dt * 0.32;
  A.duck.x = 710 + Math.cos(A.duck.angle) * 44;
  A.duck.y = 338 + Math.sin(A.duck.angle) * 25;

  // flashes
  for (const t of G.trees) if (t.flash > 0) t.flash -= dt;
  for (const o of G.obstacles) if (o.flash > 0) o.flash -= dt;

  // camera
  const tx = clamp(p.x - VIEW_W / 2 + (p.dir === 'left' ? -6 : p.dir === 'right' ? 6 : 0), 0, WORLD_W - VIEW_W);
  const ty = clamp(p.y - VIEW_H / 2 + 14, 0, WORLD_H - VIEW_H);
  const k = Math.min(1, dt * 5.5);
  G.cam.x = lerp(G.cam.x, tx, k); G.cam.y = lerp(G.cam.y, ty, k);

  // hint & HUD
  G.info = getActionInfo(); updateHint();
  refreshHud();

  // passive autosave
  G.autosaveT += dt;
  if (G.autosaveT > 25) { G.autosaveT = 0; saveGame(); }
}

function update(dt) {
  G.time += dt;
  updateParticles(dt);
  if (G.mode === 'title') { updateTitleCamera(dt); return; }
  if (G.mode === 'transition') { return; }
  if (G.mode === 'modal') { return; }
  if (G.mode === 'dialogue') {
    const d = G.dialogue; if (!d) return;
    if (d.chars < d.lineLen) {
      d.chars = Math.min(d.lineLen, d.chars + dt * 42);
      UI.dialogueText.textContent = d.lines[d.idx].slice(0, Math.floor(d.chars));
      updateDialogueIndicator();
    }
    return;
  }
  if (G.mode === 'fishing') { updateFishing(dt); return; }
  if (G.mode === 'playing') updatePlaying(dt);
}

// ------------------------------------------------------------------ rendering
function drawTree(t) {
  const img = IMAGES[t.type === 'pine' ? 'treePine' : 'treeRound']; if (!img) return;
  const fw = t.type === 'pine' ? 28 : 32, fh = t.type === 'pine' ? 43 : 34;
  const frames = Math.max(1, Math.floor(img.width / fw));
  const frame = Math.floor(G.time * 1.15 + (t.x + t.y) * 0.045) % frames;
  const shake = t.flash > 0 ? Math.sin(G.time * 70) * 2 : 0;
  const dx = t.x - fw / 2 + shake, dy = t.type === 'pine' ? t.y - 39 : t.y - 30;
  if (t.flash > 0) { ctx.save(); ctx.globalAlpha = 0.65; ctx.drawImage(img, frame * fw, 0, fw, fh, dx, dy, fw, fh); ctx.restore(); }
  ctx.drawImage(img, frame * fw, 0, fw, fh, Math.round(dx), Math.round(dy), fw, fh);
}
function drawObstacle(o) {
  let img, dx, dy;
  if (o.kind === 'rock') { img = IMAGES.boulder; dx = o.x - 18; dy = o.y - 28; }
  else if (o.kind === 'stump') { img = IMAGES.stump; dx = o.x - 11; dy = o.y - 17; }
  else { img = IMAGES.weed; dx = o.x - 9; dy = o.y - 14; }
  if (!img) return;
  const shake = o.flash > 0 ? Math.sin(G.time * 70) * 1.6 : 0;
  ctx.drawImage(img, Math.round(dx + shake), Math.round(dy), img.width, img.height);
}
function drawShadow(x, y, rx, ry) {
  ctx.fillStyle = 'rgba(28, 62, 40, .26)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function drawCharacterFrame(img, frames, frame, x, y, flip) {
  if (!img) return;
  const f = ((Math.floor(frame) % frames) + frames) % frames;
  if (flip) {
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(-1, 1);
    ctx.drawImage(img, f * 96, 0, 96, 64, -48, 0, 96, 64);
    ctx.restore();
  } else {
    ctx.drawImage(img, f * 96, 0, 96, 64, Math.round(x - 48), Math.round(y), 96, 64);
  }
}
function drawNpc(n) {
  drawShadow(n.x, n.y - 1, 7, 2.4);
  const act = n.walking ? 'walk' : 'idle';
  const img = IMAGES[`char_${n.sprite}_${act}`]; if (!img) return;
  const frames = Math.max(1, Math.floor(img.width / 96));
  const frame = n.walking ? n.walkT * 9 : G.time * 4 + n.x * 0.03;
  // face the walking direction; when standing still face the player if close
  let dir = n.dir;
  if (!n.range && G.state) {
    const p = G.state.player;
    if (dist(p.x, p.y, n.x, n.y) < 44) dir = Math.abs(p.x - n.x) > Math.abs(p.y - n.y) * 0.7 ? (p.x < n.x ? 'left' : 'right') : 'down';
  }
  drawCharacterFrame(img, frames, frame, n.x, n.y - 40, dir === 'left');
}
function drawPlayer() {
  const st = G.state, p = st.player; if (!p) return;
  drawShadow(p.x, p.y - 1, 7, 2.5);
  let img, frames, frame, flip = p.dir === 'left';
  if (G.mode === 'fishing' || p.reeling) {
    img = IMAGES.player_reeling; frames = Math.max(1, Math.floor(img.width / 96));
    frame = G.time * 10;
  } else if (p.action) {
    img = IMAGES['player_' + p.action.name]; frames = Math.max(1, Math.floor(img.width / 96));
    frame = Math.min(frames - 1, (p.action.t / p.action.dur) * frames);
  } else {
    let moving = false; // use moveT (reset to 0 while idle)
    if (p.moveT > 0) {
      moving = true;
      const running = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || input.keys.has('KeyR') || input.touch.run;
      img = IMAGES[running ? 'player_run' : 'player_walk']; frames = Math.max(1, Math.floor(img.width / 96));
      frame = p.moveT * (running ? 14 : 10);
    } else {
      img = IMAGES.player_idle; frames = Math.max(1, Math.floor(img.width / 96));
      frame = G.time * 4;
    }
    void moving;
  }
  drawCharacterFrame(img, frames, frame, p.x, p.y - 40, flip);
}
function drawChicken(ch) {
  const img = IMAGES.chicken; if (!img) return;
  const fw = img.width / 4, fh = img.height;
  const frame = ch.moving ? Math.floor(ch.anim) % 4 : 0;
  drawShadow(ch.x, ch.y - 3, 6, 2);
  // face travel direction
  const flip = ch.tx < ch.x;
  if (flip) {
    ctx.save(); ctx.translate(Math.round(ch.x), Math.round(ch.y - fh + 4)); ctx.scale(-1, 1);
    ctx.drawImage(img, frame * fw, 0, fw, fh, -fw / 2, 0, fw, fh); ctx.restore();
  } else ctx.drawImage(img, frame * fw, 0, fw, fh, Math.round(ch.x - fw / 2), Math.round(ch.y - fh + 4), fw, fh);
}
function drawAnimal(key, x, y, scale = 1) {
  const img = IMAGES[key]; if (!img) return;
  const fw = img.width / 4, fh = img.height;
  const frame = Math.floor(G.time * 2.2 + x * 0.05) % 4;
  drawShadow(x, y - 2, fw * 0.34, 2.5);
  ctx.drawImage(img, frame * fw, 0, fw, fh, Math.round(x - fw / 2), Math.round(y - fh + 4), fw, fh);
}
function drawDuck(d) {
  const img = IMAGES.duck; if (!img) return;
  const fw = img.width / 4, fh = img.height;
  const frame = Math.floor(G.time * 4) % 4;
  ctx.save(); ctx.globalAlpha = 0.9;
  ctx.strokeStyle = 'rgba(220, 248, 255, .55)'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.ellipse(d.x + 2, d.y + 1, 11, 3.6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(d.x - 2, d.y + 2, 7, 2.4, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  const bob = Math.sin(G.time * 2.5 + d.angle) * 1;
  ctx.drawImage(img, frame * fw, 0, fw, fh, Math.round(d.x - fw / 2), Math.round(d.y - fh + 2 + bob), fw, fh);
}
function drawEggSparkle(e) {
  const bob = Math.sin(G.time * 3 + e.x) * 1.2;
  const g = ctx.createRadialGradient(e.x, e.y - 5, 0, e.x, e.y - 5, 11);
  g.addColorStop(0, 'rgba(255, 232, 150, .45)'); g.addColorStop(1, 'rgba(255, 232, 150, 0)');
  ctx.fillStyle = g; ctx.fillRect(e.x - 12, e.y - 17, 24, 24);
  const img = IMAGES.item_egg;
  if (img) ctx.drawImage(img, Math.round(e.x - img.width / 2), Math.round(e.y - img.height - 1 + bob), img.width, img.height);
}
function drawMilkSparkle(cow) {
  const bob = Math.sin(G.time * 3) * 1.2;
  const x = cow.x + 15, y = cow.y - 20;
  const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
  g.addColorStop(0, 'rgba(255, 250, 230, .5)'); g.addColorStop(1, 'rgba(255, 250, 230, 0)');
  ctx.fillStyle = g; ctx.fillRect(x - 10, y - 10, 20, 20);
  ctx.fillStyle = '#fffdf2'; ctx.fillRect(x - 1, y - 4 + bob, 2, 2); ctx.fillRect(x - 4, y - 1 + bob, 2, 2); ctx.fillRect(x + 2, y - 1 + bob, 2, 2); ctx.fillRect(x - 1, y + 2 + bob, 2, 2);
}
function drawCropsField() {
  const st = G.state; if (!st) return;
  for (const k in st.soil) {
    const [c, r] = k.split(',').map(Number);
    const img = IMAGES[st.soil[k].watered ? 'soil3' : 'soil1']; if (!img) continue;
    ctx.drawImage(img, c * 16, r * 16, 16, 16);
  }
  for (const k in st.crops) {
    const [c, r] = k.split(',').map(Number);
    const crop = st.crops[k], def = CROPS[crop.type]; if (!def) continue;
    const mature = crop.growth >= def.days;
    let stage;
    if (mature) stage = 4;
    else if (crop.growth <= 0) stage = 0;
    else stage = clamp(1 + Math.floor((crop.growth - 1) / Math.max(1, def.days - 1) * 3), 1, 3);
    const img = IMAGES[`crop_${crop.type}_${stage}`]; if (!img) continue;
    const dx = Math.round(c * 16 + 8 - img.width / 2), dy = r * 16 + 15 - img.height;
    ctx.drawImage(img, dx, dy, img.width, img.height);
    if (mature) {
      const tw = 0.55 + 0.45 * Math.sin(G.time * 4 + c * 1.3 + r * 0.7);
      ctx.save(); ctx.globalAlpha = tw;
      ctx.fillStyle = '#fff5bf';
      const sx = c * 16 + 12, sy = r * 16 + 2 + Math.sin(G.time * 3 + c) * 1;
      ctx.fillRect(sx, sy - 2, 1.4, 5); ctx.fillRect(sx - 1.8, sy, 5, 1.4);
      ctx.restore();
    }
  }
}
function drawHighlight() {
  const info = G.info; if (!info || !info.hl || G.mode !== 'playing') return;
  const hl = info.hl;
  const pulse = 0.55 + 0.35 * Math.sin(G.time * 6);
  ctx.save();
  ctx.fillStyle = info.valid ? `rgba(255, 240, 170, ${0.14 + pulse * 0.1})` : `rgba(255, 120, 100, ${0.08 + pulse * 0.05})`;
  ctx.strokeStyle = info.valid ? `rgba(255, 244, 196, ${0.75 + pulse * 0.25})` : `rgba(255, 150, 130, ${0.6 + pulse * 0.2})`;
  ctx.lineWidth = 1.3;
  ctx.fillRect(hl.x, hl.y, hl.w, hl.h);
  ctx.strokeRect(hl.x + 0.5, hl.y + 0.5, hl.w - 1, hl.h - 1);
  ctx.restore();
}
function drawEntities() {
  const list = [];
  for (const t of G.trees) if (t.alive) list.push({ y: t.y, draw: () => drawTree(t) });
  for (const o of G.obstacles) if (o.alive) list.push({ y: o.y, draw: () => drawObstacle(o) });
  for (const n of G.npcs) list.push({ y: n.y, draw: () => drawNpc(n) });
  const A = G.animals;
  if (A) {
    for (const ch of A.chickens) list.push({ y: ch.y, draw: () => drawChicken(ch) });
    list.push({ y: A.cow.y, draw: () => drawAnimal('cow', A.cow.x, A.cow.y) });
    list.push({ y: A.sheep.y, draw: () => drawAnimal('sheep', A.sheep.x, A.sheep.y) });
    list.push({ y: A.duck.y + (G.state ? 0 : 6), draw: () => drawDuck(A.duck) });
  }
  if (G.state) {
    for (let i = 0; i < EGG_SPOTS.length; i++) if (!G.state.animals.eggs[i]) {
      const e = EGG_SPOTS[i]; list.push({ y: e.y, draw: () => drawEggSparkle(e) });
    }
    if (!G.state.animals.milk) list.push({ y: A.cow.y - 1, draw: () => drawMilkSparkle(A.cow) });
    list.push({ y: G.state.player.y, draw: drawPlayer });
  }
  list.sort((a, b) => a.y - b.y);
  for (const e of list) e.draw();
}
function drawParticles() {
  for (const p of G.particles) {
    ctx.globalAlpha = clamp(p.life / (p.max || 0.75), 0, 1);
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(p.size), Math.ceil(p.size));
  }
  ctx.globalAlpha = 1;
  for (const f of G.floats) {
    const a = clamp(f.life / 0.35, 0, 1);
    ctx.globalAlpha = a;
    ctx.font = '700 9px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(25, 38, 27, .9)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
function drawAmbientMotes() {
  if (G.state && G.state.weather === 'rain') return;
  for (let i = 0; i < 12; i++) {
    const bx = (i * 173 + G.time * (5 + (i % 3) * 2) + Math.sin(G.time * 0.7 + i) * 30) % WORLD_W;
    const by = 80 + ((i * 97) % 470) + Math.sin(G.time * 1.6 + i * 2.1) * 14;
    const nearCam = bx > G.camDraw.x - 10 && bx < G.camDraw.x + VIEW_W + 10 && by > G.camDraw.y - 10 && by < G.camDraw.y + VIEW_H + 10;
    if (!nearCam) continue;
    ctx.globalAlpha = 0.45 + 0.3 * Math.sin(G.time * 3 + i);
    ctx.fillStyle = i % 3 === 0 ? '#fff3b0' : '#fffdf0';
    ctx.fillRect(Math.round(bx), Math.round(by), 1.5, 1.5);
  }
  ctx.globalAlpha = 1;
}
function drawLighting() {
  const st = G.state; if (!st) return;
  const t = st.timeAbs;
  let warm = 0, night = 0;
  if (t > 1020 && t < 1140) warm = ((t - 1020) / 120) * 0.17;
  else if (t >= 1140) {
    night = 0.08 + clamp((t - 1140) / 180, 0, 1) * 0.22;
    night = Math.min(0.46, night + clamp((t - 1320) / 240, 0, 1) * 0.16);
  }
  if (st.weather === 'rain') night = Math.max(night, 0.1);
  const cx = G.camDraw.x, cy = G.camDraw.y;
  if (warm > 0) { ctx.fillStyle = `rgba(255, 138, 62, ${warm})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  if (night > 0) { ctx.fillStyle = `rgba(16, 28, 76, ${night})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  const glow = Math.max(warm > 0 ? 0.45 : 0, clamp(night / 0.25, 0, 1));
  if (glow > 0.04) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const l of LIGHTS) {
      const x = l.x - cx, y = l.y - cy;
      if (x < -l.r || x > VIEW_W + l.r || y < -l.r || y > VIEW_H + l.r) continue;
      const g = ctx.createRadialGradient(x, y, 0, x, y, l.r);
      g.addColorStop(0, `rgba(255, 206, 118, ${0.42 * glow * l.s})`);
      g.addColorStop(0.45, `rgba(255, 176, 92, ${0.2 * glow * l.s})`);
      g.addColorStop(1, 'rgba(255, 160, 80, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, l.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
function drawRain() {
  const st = G.state; if (!st || st.weather !== 'rain') return;
  ctx.save();
  ctx.strokeStyle = 'rgba(206, 235, 252, .38)'; ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (const d of G.rainDrops) {
    ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.len * 0.34, d.y + d.len);
  }
  ctx.stroke();
  ctx.restore();
}
function render() {
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  G.camDraw = { x: Math.round(G.cam.x), y: Math.round(G.cam.y) };
  const cx = G.camDraw.x, cy = G.camDraw.y;
  ctx.save();
  ctx.translate(-cx, -cy);
  const bg = IMAGES.bg;
  if (bg) ctx.drawImage(bg, 0, 0, WORLD_W, WORLD_H);
  if (G.state && G.mode !== 'title') { drawCropsField(); drawHighlight(); }
  drawEntities();
  drawAmbientMotes();
  drawParticles();
  ctx.restore();
  drawLighting();
  if (G.state && G.state.weather === 'rain') drawRain();
}

// ------------------------------------------------------------------ main loop
let lastFrame = 0;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000 || 0));
  lastFrame = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------------ boot
function boot() {
  // seed some rain drops for the weather system
  for (let i = 0; i < 150; i++) G.rainDrops.push({ x: rand(0, 690), y: rand(-20, 370), len: rand(5, 9), speed: rand(260, 360) });
  G.trees = TREE_BASE.map((t) => ({ ...t, alive: true, hp: 2, flash: 0 }));
  G.obstacles = []; G.npcs = makeNpcs(); G.animals = makeAnimals();
  UI.fade.classList.remove('show');
  UI.modalLayer.classList.add('hidden');
  refreshTitleButtons();
  bindUI();
  preloadImages(() => {
    G.loaded = true;
    refreshTitleButtons();
    lastFrame = performance.now();
  });
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', boot);
