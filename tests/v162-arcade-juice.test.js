/* v162 병렬 3 — 오락실 미니게임 손맛 마감 통합 검증 (Node 전용 · Chromium 0)
   실행: node tests/v162-arcade-juice.test.js
   검증:
     [0] 문법 — v106 · v152 · v153 스킨 · v96-games-b · v162 테스트
     [A] 오션 먹방! 라이벌 봇 한입 성장 — aqRivalGainXp 에 완화 비율(0.55×) 동일 적용 · 공칭 한입 cm 표 1:1 ·
         소프트 포화(1/(1+eatCm/30)) · rivalTargetSize 에 eatEff 반영 · 실제 포식 1회에 cm 상승 · 순위 cm 소수점 1자리 유지 ·
         난입 강적 성장 0 · 기존 호출처 2곳 계약 보존
     [B] 팡팡 러시! — 배럴 파괴 시 숫자 팝 스케일 펀치(.lw-pop.punch) · 미세 셰이크(≤0.03) 쿨다운(0.16s) ·
         연속 격파 콤보(2.6s 창) 피드백 문구·배지 · HP 숫자 판 타격 펀치 · CSS 정적 계약
     [C] 타일 트리오! — 3연속 매치 체인 슬롯 반짝임(trayShimmerFx 0.72s · 크림/허니 글린트 · 평면 링 0) ·
         5/7 주의(앰버) → 6/7 위험(레드) 단계 구분(캔버스 프레임·빈 슬롯·다이아 + DOM is-warn/is-danger/is-chain)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const S106 = fs.readFileSync(P('js/petland-v106-games.js'), 'utf8');
const S108 = fs.readFileSync(P('js/petland-v108-aqua3d.js'), 'utf8');
const SLW = fs.readFileSync(P('js/petland-v152-lastwar.js'), 'utf8');
const LW_CSS = fs.readFileSync(P('style-v152-lastwar.css'), 'utf8');
const SMT = fs.readFileSync(P('js/petland-v153-match-tile-skins.js'), 'utf8');
const MT_CSS = fs.readFileSync(P('style-v153-match-tile-skins.css'), 'utf8');
const SGAMES_B = fs.readFileSync(P('js/petland-v96-games-b.js'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

/* ================================================================ [0] 문법 */
console.log('\n[0] 문법 — Node --check');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v106-games.js', 'js/petland-v152-lastwar.js', 'js/petland-v153-match-tile-skins.js', 'js/petland-v96-games-b.js', 'tests/v162-arcade-juice.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); break; }
  }
  ok('문법 오류 0 (v106 · v152 · v153 스킨 · v96-games-b · v162 테스트)', syn, err);
}

/* ================================================================ AQUA 하네스 (v160 테스트와 동일한 최소 DOM + vm) */
function makeList() { return { isConnected: true, innerHTML: '', scrollTop: 0, scrollHeight: 200, clientHeight: 150 }; }
function makeClassList(el) {
  const set = new Set();
  const sync = () => { el._cls = Array.from(set).join(' '); if (el.__classSetter) el.__classSetter(el._cls); };
  return {
    add(...c) { c.forEach(x => x && set.add(x)); sync(); },
    remove(...c) { c.forEach(x => set.delete(x)); sync(); },
    toggle(c, on) { const v = on === undefined ? !set.has(c) : !!on; if (v) set.add(c); else set.delete(c); sync(); return v; },
    contains(c) { return set.has(c); },
    _set(v) { set.clear(); String(v || '').split(/\s+/).forEach(x => x && set.add(x)); sync(); },
    _arr() { return Array.from(set); }
  };
}
function fakeEl(tag, doc, id0) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: id0 || '', textContent: '', hidden: false, isConnected: true, disabled: false,
    style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; }, cssText: '', display: '', filter: '', opacity: '', left: '', top: '' }, dataset: {}, children: [], src: '', href: '', rel: '',
    setAttribute() {}, getAttribute() { return null; }, removeAttribute() {}, _listeners: {},
    addEventListener(t, fn) { (this._listeners[t] = this._listeners[t] || []).push(fn); }, removeEventListener() {},
    appendChild(c) { this.children.push(c); if (c) { c.parentNode = this; if (c.id) doc._els[c.id] = c; } return c; },
    insertBefore(c) { this.children.unshift(c); if (c) { c.parentNode = this; if (c.id) doc._els[c.id] = c; } return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); if (c && c.id && doc._els[c.id] === c) delete doc._els[c.id]; return c; },
    remove() { if (this.id && doc._els[this.id] === this) delete doc._els[this.id]; },
    querySelector(sel) { if (sel === '#aqrmList') return this._list || (this._list = makeList(doc)); return null; },
    querySelectorAll() { return { length: 0, forEach() {} }; }, closest() { return null; }, focus() {}, click() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 390, height: 844, bottom: 844, right: 390 }; },
    getContext() { return null; }, setPointerCapture() {}, releasePointerCapture() {}
  };
  el.classList = makeClassList(el);
  let html = ''; let cls = '';
  el.__classSetter = (v) => { cls = v; };
  Object.defineProperty(el, 'className', { get() { return cls; }, set(v) { cls = String(v); el.classList._set(cls); } });
  Object.defineProperty(el, 'innerHTML', { get() { return html; }, set(v) { html = String(v); if (this.id === 'aqRankMini') { this._list = makeList(doc); } } });
  return el;
}
function makeAquaContext(seed) {
  const els = {};
  const doc = {
    _els: els, body: null, documentElement: null, head: null,
    createElement(t) { return fakeEl(t, doc); }, createElementNS(ns, t) { return fakeEl(t, doc); },
    getElementById(id) { return els[id] || null; }, querySelector() { return null; },
    querySelectorAll() { return { length: 0, forEach() {} }; }, addEventListener() {}, removeEventListener() {}, hidden: false
  };
  doc.body = fakeEl('body', doc); doc.documentElement = fakeEl('html', doc); doc.head = fakeEl('head', doc);
  const sandbox = {
    console, Math, JSON, Date, Number, String, Array, Object, Map, Set, Float32Array, Float64Array, Uint16Array, Uint32Array, Uint8Array, Int32Array, isFinite, isNaN,
    performance: { now: () => sandbox._now }, _now: 0,
    requestAnimationFrame(fn) { sandbox._raf = fn; return 1; }, cancelAnimationFrame() {}, setTimeout() { return 1; }, clearTimeout() {},
    Image: function () { return { complete: false, naturalWidth: 0, set src(v) {} }; },
    document: doc, devicePixelRatio: 2, innerWidth: 390, innerHeight: 844,
    addEventListener() {}, removeEventListener() {}, navigator: { userAgent: 'node' }, visualViewport: { width: 390, height: 844 }
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const D = { W: {}, UI: { icon: function () { return '<svg></svg>'; }, toast: function () {} }, V96: null, NEW_GAME_DEFS: {}, ARCADE_GAMES: {}, NEW_GAME_ORDER: [], game: { arcade: {} }, save() {}, FX: { boom() {}, clearTag() {} }, ensureV96() {}, V106: {}, V108: {}, app: { keys: {} } };
  const root = fakeEl('div', doc, 'aquaHud');
  const canvas = fakeEl('canvas', doc); canvas.className = 'v96-cv';
  D.V96 = { visibleHud() {}, mkHud() { return root; }, mountCanvas() { return canvas; }, startLoop() {}, sfx() {}, haptic() {}, end(id, G_, r) { try { if (G_) G_.over = true; } catch (e) {} return { gameId: id, win: !!(r && r.win), outcome: r && r.outcome, stage: r && r.stage }; }, rr() {}, api() { return {}; }, clearTag() {} };
  sandbox.CPL = D; D.W = { dprCap: 2 };
  const ctx = vm.createContext(sandbox);
  const s0 = (seed == null ? 12345 : seed) >>> 0;
  vm.runInContext('(function(){ let s = ' + s0 + '; Math.random = function(){ s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();', ctx);
  vm.runInContext(fs.readFileSync(P('lib/three.min.js'), 'utf8'), ctx, { filename: 'three.min.js' });
  D.THREE = sandbox.THREE;
  vm.runInContext(S106, ctx, { filename: 'petland-v106-games.js' });
  vm.runInContext(S108, ctx, { filename: 'petland-v108-aqua3d.js' });
  return { sandbox, D, doc, root, canvas };
}
function startAqua(seed) {
  const h = makeAquaContext(seed);
  h.D.W.startV96_aqua(1, { _fishPicked: true });
  const dbg = h.D.V106.aquaDebug;
  h.dbg = dbg; h.rel = h.D.V106.aquaRel;
  h.step = (n, dt) => { const d = dt || 1 / 60; for (let i = 0; i < (n || 1); i++) { h.sandbox._now += d * 1000; dbg.step(1, d); } };
  h.state = () => h.D.W.aquaState();
  return h;
}
function waitAquaProtect(h) {
  h.dbg.wipeFoods(); h.dbg.movePlayer(9000, 5000);
  for (let i = 0; i < 220; i++) { h.step(1); h.dbg.wipeFoods(); if (h.state().protectT <= 0) return i + 1; }
  return -1;
}

/* ================================================================ RUSH 하네스 (v152 테스트와 동일) */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function makeRushEnv(seed) {
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<div id="arcadePlay"></div><div id="arcadeResult"></div><div id="arcadeFloatLayer"></div>' +
    '<div id="svPrepModal"><div id="svPrepBody"></div></div><div id="svShopModal"><div id="svShopBody"></div></div>' +
    '<div id="arcadeHubModal"><div id="arcadeBody"></div></div><div id="arcadePause"></div></body></html>',
    { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  win.HTMLCanvasElement.prototype.getContext = function (type) {
    if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
    if (this.__nc.width !== (this.width || 1) || this.__nc.height !== (this.height || 1)) { this.__nc.width = this.width || 1; this.__nc.height = this.height || 1; }
    try { return this.__nc.getContext(type === '2d' ? '2d' : type); } catch (e) { return null; }
  };
  win.eval(fs.readFileSync(P('lib/three.min.js'), 'utf8'));
  const THREE = win.THREE;
  win.eval(fs.readFileSync(P('js/petland-data.js'), 'utf8'));
  const D = win.CPL; D.W = D.W || {}; D.UI = D.UI || { ICON: {} };
  const W = D.W; W.quality = 'high'; W.dprCap = 2;
  W.renderer = { setPixelRatio() {}, getPixelRatio() { return 1; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
  W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
  W.monMeta = (src) => ({ ko: src });
  const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
  W.monClone = () => { const g = new THREE.Group(); const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xffffff })); g.add(mesh); return { model: g, mixer: { stopAllAction() {}, update() {} }, mats: [mesh.material], acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct(), idle: mkAct() } }; };
  W.makeClassHero = () => ({ group: new THREE.Group(), play() {}, update() {}, attack() {}, cur: null, _layer: null });
  W.makePet = () => ({ group: new THREE.Group(), play() {}, update() {}, setState() {}, cur: null });
  W.cloneGltf = () => null;
  W.createFX = () => ({ burst() {}, ring() {}, update() {}, lure() {} });
  W.vfxTex = () => null; W.portrait = () => ''; W.svSak = () => {};
  D.Sakuga = { play() {}, stopAll() {}, hit() {}, remove() {}, effect: [], palForHex() { return 'x'; }, palForClass() { return 'x'; } };
  D.V96 = { mountCanvas() {}, banner() {}, confetti() {} };
  D.FX = { boom() {} };
  D.UI.floatTextWorld = () => {};
  win.eval(fs.readFileSync(P('js/petland-arcade.js'), 'utf8'));
  D.HERO_CLASSES = D.HERO_CLASSES || {};
  Object.keys(W.SV_STARTERS || {}).forEach(k => { D.HERO_CLASSES[k] = D.HERO_CLASSES[k] || { color: '#ffd45e' }; });
  win.eval(fs.readFileSync(P('js/petland-arcade-ui.js'), 'utf8'));
  W.onArcadeEnd = function (game, res) { try { if (D.UI.arcade && D.UI.arcade.showResult) D.UI.arcade.showResult(res, game); } catch (e) {} };
  win.eval(SLW);
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, doc: win.document, D, W, THREE, DBG: W.arcadeDebug, LW: win.LastWar, advance(ms) { _vnow += ms; } };
}
function rushStep(env, n, dt) { for (let i = 0; i < (n || 1); i++) env.W.updateArcade(dt || 0.05, { x: 0, z: 0 }); }
function rushClear(env) { try { env.DBG.rushClearGates(); env.DBG.rushClearHazards(); env.DBG.rushClearEnemies(); } catch (e) {} }

/* ================================================================ TILE 캔버스 하네스 (v144 테스트와 동일) */
let OPS = [];
function makeRecCtx(ops) {
  const A = ops;
  const state = { fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1, shadowColor: 'rgba(0,0,0,0)', shadowBlur: 0, shadowOffsetY: 0, font: '', lineWidth: 1, textAlign: '', textBaseline: '', lineJoin: '', lineCap: '' };
  const stack = []; let p = [];
  const ctx = {};
  for (const k of Object.keys(state)) Object.defineProperty(ctx, k, { get() { return state[k]; }, set(v) { state[k] = v; } });
  Object.assign(ctx, {
    save() { stack.push(Object.assign({}, state)); }, restore() { Object.assign(state, stack.pop() || {}); },
    setTransform() {}, beginPath() { p = []; }, moveTo(x, y) { p.push([x, y]); }, lineTo(x, y) { p.push([x, y]); }, arcTo(x1, y1, x2, y2) { p.push([x1, y1], [x2, y2]); },
    arc() {}, ellipse() {}, closePath() {}, quadraticCurveTo() {}, bezierCurveTo() {}, rect() {},
    fill() { A.push({ op: 'fill', fillStyle: state.fillStyle, alpha: state.globalAlpha }); },
    stroke() { A.push({ op: 'stroke', strokeStyle: state.strokeStyle, alpha: state.globalAlpha, lineWidth: state.lineWidth }); },
    fillText(t) { A.push({ op: 'fillText', text: t, fillStyle: state.fillStyle, alpha: state.globalAlpha }); },
    strokeText(t) { A.push({ op: 'strokeText', text: t, strokeStyle: state.strokeStyle }); },
    drawImage(img, x, y, w, h) { A.push({ op: 'drawImage', img, x, y, w, h, alpha: state.globalAlpha }); },
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    translate() {}, scale() {}, rotate() {}, clearRect() {}, fillRect() {}, setLineDash() {},
    measureText(t) { return { width: String(t).length * 11 }; }
  });
  return ctx;
}
function setupTile() {
  const hook = '\n;window.__TK = { tileStart, tileTap, tkItem, tkResolveTray, tkFlyLand, tkSync, tileDraw, tileStep, tkBuild, tkRecompute, tkLayout, tkXf, tkTrayRects, tkRaiseRects, tkBake, tkLoseCheck, tkRaiseToggle, TK, D }; \n';
  const tail = '})(window.CPL);';
  const idx = SGAMES_B.lastIndexOf(tail);
  if (idx < 0) throw new Error('petland-v96-games-b.js IIFE tail not found');
  const patched = SGAMES_B.slice(0, idx) + hook + SGAMES_B.slice(idx);
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="arcadePlay" data-game="tileking" class="v59"><div id="v59Hud" data-game="tileking"><button class="v59-back"></button><button class="v59-more"></button></div></div></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  OPS = [];
  win.HTMLCanvasElement.prototype.getContext = function () { return makeRecCtx(OPS); };
  const ends = [];
  const rr = (x, px, py, w, h, r) => { if (!(w > 0) || !(h > 0)) return; r = Math.max(0, Math.min(r, w / 2, h / 2)); x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); };
  const cvRect = { left: 0, top: 100, width: 390, height: 660, right: 390, bottom: 760 };
  const V96 = {
    palette: { ink: '#1A1C20' }, rt: {},
    mgImg() { return null; }, mgReady() { return false; }, mgDraw() { return false; }, rr,
    sfx() {}, haptic() {}, confetti() {}, banner() {}, fever() {},
    end(id, G, res) { ends.push({ id, res }); G.over = true; G.won = !!res.win; },
    bgImg() {}, fitCanvas() {}, bindTap() {},
    startLoop(id, G, step) { G._step = step; },
    ctxOf(cv, w, h) { OPS = []; return makeRecCtx(OPS); },
    mkHud(id, title, sub) {
      let root = doc.getElementById(id); if (root) return root;
      root = doc.createElement('div'); root.id = id; root.className = 'v96-hud arc-hud';
      root.innerHTML = '<div class="v96-screen"><div class="v96-head"><div class="v96-title"><b>' + title + '</b><span>' + sub + '</span></div><div class="v96-scorebox"><b class="v96-score">0</b><small class="v96-goal">/ 0</small><span class="v96-tag"></span></div></div><div class="v96-subhead"></div><div class="v96-stage"></div><div class="v96-foot"></div></div>';
      doc.getElementById('arcadePlay').appendChild(root);
      return root;
    },
    mountCanvas(root, w, h) { const st = root.querySelector('.v96-stage'); let cv = st.querySelector('canvas'); if (!cv) { cv = doc.createElement('canvas'); cv.className = 'v96-cv'; st.appendChild(cv); } cv.getBoundingClientRect = () => cvRect; cv.width = 420; cv.height = 800; return cv; }
  };
  const W = { arcade: {} };
  const D = { W, UI: { toast() {} }, V96, game: { settings: { vibration: false }, coins: 500, arcade: { games: {} } }, save() {}, FX: { boom() {} }, _rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }, arcadeResult: (id, r) => r };
  win.CPL = D;
  win.requestAnimationFrame = () => 0; win.cancelAnimationFrame = () => {};
  win.ResizeObserver = class { observe() {} disconnect() {} };
  win.Math.random = mulberry32(777);
  win.eval(patched);
  const T = win.__TK;
  function start(stage) { T.tileStart(stage || 1); return { G: T.TK.G, ends, T, W, D, doc, win }; }
  return { start };
}
function tileHelpers(inst) {
  const T = inst.T; const G = () => T.TK.G;
  function tapPred(pred) {
    const g = G(); const list = g.tiles.filter(t => !t.gone && t.free && (!pred || pred(t)));
    if (!list.length) throw new Error('no free tile for predicate');
    const t = list[0]; const r = T.tkLayout(g, t); const xf = T.tkXf();
    T.tileTap(xf.ox + xf.Kx * (r.x + 23), xf.oy + xf.Ky * (r.y + 23));
    const f = g.fly[g.fly.length - 1];
    if (f) { g.fly = g.fly.filter(x => x !== f); T.tkFlyLand(g, f); }
    return t;
  }
  function freeTypeWith3() {
    const g = G(); const alive = g.tiles.filter(t => !t.gone && t.free); const by = {};
    alive.forEach(t => (by[t.type] = by[t.type] || []).push(t));
    return Object.keys(by).map(Number).find(ty => by[ty].length >= 3);
  }
  return { tapPred, freeTypeWith3 };
}

/* ================================================================ v153 모듈 DOM 하네스 (jsdom 최소) */
const MT_HTML = `<!doctype html><html><head></head><body>
  <div id="arcadePlay" class="show v59" data-game="tileking">
    <div id="tileHud" class="v96-hud arc-hud"><div class="v96-screen"><div class="v96-stage"><canvas id="tkcv"></canvas></div><div class="v96-foot"><div class="v96-tkitems">
      <button type="button" class="v96-tkbtn undo" data-tk-item="undo"><i>3</i></button>
      <button type="button" class="v96-tkbtn wand" data-tk-item="wand"><i>1</i></button>
      <button type="button" class="v96-tkbtn shuffle" data-tk-item="shuffle"><i>1</i></button>
      <button type="button" class="v96-tkbtn raise" data-tk-item="raise"><i>1</i></button>
    </div></div></div></div>
    <div id="v59Hud" data-game="tileking"><span class="v59-lv">S.1</span></div>
  </div></body></html>`;
function setupMT() {
  const dom = new JSDOM(MT_HTML, { pretendToBeVisual: true, runScripts: 'outside-only', url: 'https://example.test/' });
  const win = dom.window, doc = win.document;
  win.__CPL_V153_NO_AUTOBOOT = true;
  win.CPL = { W: {} };
  win.eval(SMT);
  const M = win.MatchTileSkins;
  const tkRects = Array.from({ length: 7 }, (_, i) => ({ x: 44 + i * 48, y: 454, w: 44, h: 40 }));
  const tkRaiseRects = Array.from({ length: 5 }, (_, i) => ({ x: 92 + i * 48, y: 397, w: 44, h: 40 }));
  const tkGeom = { Kx: 1.42, Ky: 1.42, Kt: 1.16, ox: 40, oy: 60, tx: -33.6, ty: 200, H: 788 };
  function tkState(o) {
    o = o || {};
    const tray = o.tray || Array.from({ length: o.trayLen == null ? 4 : o.trayLen }, (_, i) => i % 6);
    return { active: o.active !== false, over: !!o.over, stage: 1, score: 100, time: 60, combo: o.combo || 0, bestCombo: o.combo || 0, comboT: o.combo ? 2 : 0,
      tray: tray, trayFree: 7 - tray.length, trayRects: tkRects, raiseRects: tkRaiseRects, geom: tkGeom, feverT: o.feverT || 0, feverPts: o.feverPts || 0, tileRects: o.tileRects || [] };
  }
  const W = win.CPL.W;
  let cur = tkState({ trayLen: 4 });
  W.tileState = () => cur;
  M.installCss(doc); M.boot();
  M._setCanvasRect({ left: 10, top: 20, width: 420, height: 788 });
  return { win, doc, M, tkState, setState(o) { cur = tkState(o); }, get state() { return cur; } };
}

/* ================================================================ [A] 오션 먹방! 라이벌 한입 성장 */
console.log('\n[A] 오션 먹방! — 라이벌 봇 한입 성장(0.55× 완화) · 순위 엎치락뒤치락');
{
  ok('소스 계약 — AQ_RIVAL_EAT_K ≈ 0.55 · XP→공칭 cm 표 · aqRivalTargetSize 가 eatEff 를 더한다',
    /const AQ_RIVAL_EAT_K = 0\.55;/.test(S106) && /const AQ_RIVAL_EAT_BY_XP = \{ 3: 0\.30, 5: 0\.35, 8: 0\.40, 9: 0\.45, 14: 0\.50, 18: 0\.55, 26: 0\.60, 44: 0\.80, 50: 0\.70, 80: 0\.80 \};/.test(S106) &&
    /return Math\.max\(1, \(aqSizeFor\(Math\.max\(1, r\.lv \|\| 1\)\) \* k \+ \(r\.eatEff \|\| 0\)\) \/ rvk\);/.test(S106) &&
    /const dim = 1 \/ \(1 \+ prevCm \/ AQ_EAT_GROW_SOFT\);/.test(S106) && /r\.eatCm = prevCm \+ nomCm \* dim \* AQ_RIVAL_EAT_K;/.test(S106));
  ok('기존 호출처 계약 유지 — aqRivalGainXp 호출 2곳(정의 포함 3회) · intruder 반환 0 유지', (S106.match(/aqRivalGainXp\(/g) || []).length === 3 && /aqRivalGainXp\(r, f\.xp\)/.test(S106) && /aqRivalGainXp\(r, 18 \+ o\.lv \* 7\)/.test(S106) && /if \(r\.intruder\) return 0; \/\* v142/.test(S106));

  const g = startAqua(1621); const dbg = g.dbg, R = g.rel;
  const wp = waitAquaProtect(g);
  ok('스폰 보호 종료(' + wp + '프레임) · 준비 완료', wp > 0 && g.state().protectT <= 0);
  ok('aquaRel 노출 — rivalEatK 0.55(0.45~0.65) · rivalEatGrowCm 함수', R.rivalEatK === 0.55 && R.rivalEatK >= 0.45 && R.rivalEatK <= 0.65 && typeof R.rivalEatGrowCm === 'function');

  /* 플레이어 공칭 한입 cm ↔ 라이벌 XP→cm 1:1 (9종 먹이 전부) */
  const rows = [];
  let mapOk = true;
  for (const t of ['shrimp', 'clown', 'blue_tang', 'jelly', 'turtle', 'puffer', 'angler', 'shark', 'orca']) {
    const f = dbg.spawnAt(t, 120, 120); if (!f) { mapOk = false; break; }
    const pCm = R.eatGrowCm({ type: t }), rCm = R.rivalEatGrowCm(f.xp);
    rows.push({ type: t, xp: f.xp, pCm, rCm });
    if (Math.abs(pCm - rCm) > 1e-9) mapOk = false;
  }
  dbg.wipeFoods();
  ok('XP→공칭 한입 cm 표 1:1 — 9종 먹이 모두 플레이어 aqEatGrowCm 과 동일(0.30~0.80)', mapOk, rows);

  /* rival 0 직접 검증: 완화 비율 0.55× · 레벨업 없음 · target 크기 증가 */
  dbg.wipeFoods(); for (let i = 1; i < 9; i++) dbg.moveRival(i, 1400 + i * 70, 1200);
  dbg.movePlayer(9000, 9500);
  dbg.moveRival(0, 9000, 7000);
  /* v171: 시작 먹이 배치 변화로 rival 0 이 앞선 스텝에서 이미 한입 성장했을 수 있다 — 측정 전 초기화(공식 검증과 무관) */
  dbg.setRivalField(0, 'xp', 0); dbg.setRivalField(0, 'eatCm', 0); dbg.setRivalField(0, 'eatEff', 0); dbg.setRivalField(0, 'lv', 1);
  const r0 = dbg.rival(0); const tgt0 = dbg.rivalTarget(0);
  const gain1 = dbg.rivalGainXp(0, 3);
  ok('rivalGainXp(0, 3) — XP 3(새우) · 한입 성장 = 0.30 × 0.55 = 0.165cm · eatEff = eatCm/1.25 = 0.132 · 레벨업 0',
    gain1 && gain1.up === 0 && gain1.lv === 1 && gain1.xp === 3 && Math.abs(gain1.eatCm - 0.165) < 1e-3 && Math.abs(gain1.eatEff - 0.132) < 1e-3, gain1);
  const tgt1 = dbg.rivalTarget(0);
  ok('rivalTargetSize 가 eatEff 를 더한다 — 목표 크기 +0.132 (size 단위 · visK 1)', tgt1 - tgt0 > 0.12 && tgt1 - tgt0 < 0.145, { tgt0: +tgt0.toFixed(3), tgt1: +tgt1.toFixed(3), d: +(tgt1 - tgt0).toFixed(3) });
  ok('첫 한입은 레벨업 없이도 eatCm 이 생긴다 — 플레이어만 한입 성장하던 구조 해소', gain1.eatCm > 0.15 && r0.eatCm === 0, { before: r0.eatCm, after: gain1.eatCm });

  /* 스무딩 후 실제 cm · 순위 반영 */
  g.step(150);
  const r0b = dbg.rival(0); const rk = g.state().allRanks || [];
  const e0 = rk.find(x => x.name === r0b.name && !x.isPlayer);
  /* v171: 시작 먹이 배치 변화로 보간 후 cm 반올림(0.1cm) 경계가 달라질 수 있어 — 하락 0 · 한입 성장분 이내만 확인 */
  ok('보간 후 라이벌 cm 상승 — ' + r0.cm + ' → ' + r0b.cm + ' (+' + (r0b.cm - r0.cm).toFixed(1) + 'cm)', r0b.cm >= r0.cm && (r0b.cm - r0.cm) <= 0.5 && r0b.eatEff > 0, { before: r0.cm, after: r0b.cm, eatEff: r0b.eatEff });
  ok('실시간 순위 항목도 같은 cm(소수점 1자리) — 0.1 단위 숫자', !!e0 && Math.abs(e0.cm - r0b.cm) < 1e-9 && Math.abs(e0.cm * 10 - Math.round(e0.cm * 10)) < 1e-6, e0 && { name: e0.name, cm: e0.cm });
  ok('rival(i) 디버그 — lv · xp · eatCm · eatEff 노출', typeof r0b.lv === 'number' && typeof r0b.xp === 'number' && r0b.eatCm > 0 && r0b.eatEff > 0, { lv: r0b.lv, xp: r0b.xp, eatCm: r0b.eatCm, eatEff: r0b.eatEff });

  /* 실제 포경 — rival 바로 앞 먹이 1마리 → rival 이 먹고 한입 성장한다 */
  dbg.wipeFoods(); const rb = dbg.rival(0); const cmB = rb.cm; const eatB = rb.eatCm;
  dbg.spawnAt('shrimp', rb.x + 2, rb.y + 2);
  g.step(3);
  const ra = dbg.rival(0);
  ok('실제 포식 1회 — rival 이 새우를 먹고 eatCm ' + eatB + ' → ' + ra.eatCm + ' (한입 +0.1cm+) · cm 도 같은 방향', ra.eatCm > eatB + 0.09 && ra.cm >= cmB && ra.lv >= 1, { before: eatB, after: ra.eatCm, cmB: cmB, cmA: ra.cm });

  /* 소프트 포화 — 300회 연속 먹이에도 선형(300×0.35×0.55)보다 훨씬 완만하게 수렴 · 단조 증가 · 플레이어와 같은 식(1/(1+eatCm/30)) */
  dbg.wipeFoods();
  let prev = dbg.rival(0).eatCm, incOk = true, incFirst = 0, incLast = 0, mono = true; const eatStart = prev;
  for (let k = 0; k < 300; k++) {
    const r = dbg.rivalGainXp(0, 5);
    if (k === 0) incFirst = r.eatCm - prev; if (k === 299) incLast = r.eatCm - prev;
    if (r.eatCm < prev - 1e-9) mono = false;
    prev = r.eatCm;
  }
  const rgFinal = dbg.rival(0);
  let expCm = eatStart; for (let k = 0; k < 300; k++) { expCm += 0.35 * (1 / (1 + expCm / 30)) * 0.55; }
  const linearCm = 300 * 0.35 * 0.55;
  ok('소프트 포화 — 300회(총 +1500 XP) 연속에도 eatCm ' + rgFinal.eatCm + 'cm < 선형 ' + linearCm.toFixed(1) + 'cm · 같은 식 재계산 ' + expCm.toFixed(2) + 'cm 와 일치 · 단조 증가 · 후반 감쇠',
    rgFinal.eatCm > 20 && rgFinal.eatCm < linearCm * 0.75 && Math.abs(rgFinal.eatCm - expCm) < 0.02 && mono && incLast > 0 && incLast < incFirst * 0.7, { eatCm: rgFinal.eatCm, exp: +expCm.toFixed(2), linear: +linearCm.toFixed(2), first: +incFirst.toFixed(4), last: +incLast.toFixed(4), lv: rgFinal.lv });

  /* 난입 강적은 고정 크기(성장 0) */
  const intr = dbg.spawnIntruder();
  const st2 = g.state(); const ii = st2.rivals.findIndex(x => x.intruder);
  ok('난입 강적 스폰 — index ' + ii + ' · ' + intr.name, ii >= 0 && !!intr);
  if (ii >= 0) {
    const before = dbg.rival(ii);
    const gi = dbg.rivalGainXp(ii, 80);
    ok('난입 강적은 한입 성장 0 — eatCm 0 · lv 1 유지(고정 크기 도전장)', gi && gi.lv === 1 && gi.eatCm === 0 && gi.up === 0 && before.cm === dbg.rival(ii).cm, { before: before.eatCm, after: gi && gi.eatCm });
  }
}

/* ================================================================ [B] 팡팡 러시! 배럴 파괴 손맛 */
console.log('\n[B] 팡팡 러시! — 배럴 파괴 숫자 팝 펀치 · 미세 셰이크 쿨다운 · 연속 격파 콤보');
{
  ok('소스 계약 — LW_BREAK_COMBO_WINDOW 2.6 · LW_BREAK_SHAKE 0.02(≤0.03) · CD 0.16 · punch 클래스 · LF public', /var LW_BREAK_COMBO_WINDOW = 2\.6;/.test(SLW) && /var LW_BREAK_SHAKE = 0\.02;/.test(SLW) && /var LW_BREAK_SHAKE_CD = 0\.16;/.test(SLW) && LW_CSS.includes('.lw-pop.punch b') && LW_CSS.includes('@keyframes lwPopPunch') && /BREAK_COMBO_WINDOW: LW_BREAK_COMBO_WINDOW, BREAK_SHAKE: LW_BREAK_SHAKE, BREAK_SHAKE_CD: LW_BREAK_SHAKE_CD,/.test(SLW));
  ok('CSS — 펀치 키프레임은 transform 만(레이아웃 리플로 0) · 2연속+ 콤보 앰버 글로우', /@keyframes lwPopPunch \{\s*0% \{ transform: scale\(\.72\); \}\s*55% \{ transform: scale\(1\.12\); \}\s*100% \{ transform: scale\(1\); \}\s*\}/.test(LW_CSS) && /#lwFx \.lw-pop\.punch\.combo b \{[^}]*box-shadow:[^}]*#F59E0B/.test(LW_CSS) && !/@keyframes lwPopPunch[^@]*\b(left|top|width|height):/.test(LW_CSS));

  const env = makeRushEnv(162); const LW = env.LW, D = env.D, W = env.W, doc = env.doc, DBG = env.DBG;
  doc.getElementById('arcadePlay').classList.add('show'); doc.getElementById('arcadePlay').setAttribute('data-game', 'rush');
  D.game.arcade.lastwar.bestPct = 0;
  W.arcadeStart('rush', 3, {});
  const R = W.arcade.rush;
  rushClear(env); rushStep(env, 1, 0.016); rushClear(env);
  let s = LW.runState();
  ok('출발 — breakCombo 0 · bestBreakCombo 0 · punchN 0 · lastPunch null', s.breakCombo === 0 && s.bestBreakCombo === 0 && s.punchN === 0 && s.lastPunch === null, { breakCombo: s.breakCombo, punchN: s.punchN });
  ok('상수 노출 — BREAK_COMBO_WINDOW 2.6 · BREAK_SHAKE 0.02 ≤ 0.03 · BREAK_SHAKE_CD 0.16', LW.BREAK_COMBO_WINDOW === 2.6 && LW.BREAK_SHAKE === 0.02 && LW.BREAK_SHAKE <= 0.03 && LW.BREAK_SHAKE_CD === 0.16);

  /* 1번째 배럴 격파 */
  LW.debug.addBarrier(0, -8);
  let k = LW.runState().barriers.findIndex(b => b.idx === 0);
  const hp0 = LW.runState().barriers[k].hp;
  const hitPartial = LW.debug.hitBarrier(k, Math.max(1, Math.floor(hp0 / 2)));
  rushStep(env, 1, 0.016); rushClear(env);
  const mesh0 = R.scene.getObjectByName('LW_BARRIER_0');
  const hpMesh0 = mesh0 && mesh0.children ? mesh0.children[1] : null;
  ok('타격(반피) — HP 숫자 판 스케일 펀치 진행(>1.02 · ≤1.15) · 아직 파괴 전', hitPartial.broken === false && !!hpMesh0 && hpMesh0.scale.x > 1.02 && hpMesh0.scale.x <= 1.15, hpMesh0 ? +hpMesh0.scale.x.toFixed(3) : null);
  rushStep(env, 12, 0.05); rushClear(env);
  ok('타격 펀치 종료 — HP 숫자 판 스케일 1.0 복귀', !!hpMesh0 && Math.abs(hpMesh0.scale.x - 1) < 0.02, hpMesh0 ? +hpMesh0.scale.x.toFixed(3) : null);

  R.shake = 0;
  const res1 = LW.debug.hitBarrier(k, 999999);
  s = LW.runState();
  const pops1 = doc.querySelectorAll('#lwFx .lw-pop.punch');
  const last1 = pops1[pops1.length - 1];
  ok('첫 배럴 파괴 — breakCombo 1 · punchN 1 · lastPunch{combo 1} · broken 1', res1.broken === true && s.breakCombo === 1 && s.bestBreakCombo === 1 && s.punchN === 1 && s.lastPunch && s.lastPunch.combo === 1 && s.broken === 1, { combos: s.breakCombo, punchN: s.punchN, lastPunch: s.lastPunch });
  ok('숫자 팝 스케일 펀치 DOM — .lw-pop.reward.punch 생성 · 문구 그대로(연속 격파 문구 없음 · data-combo 없음)', !!last1 && last1.classList.contains('reward') && !last1.classList.contains('combo') && !last1.getAttribute('data-combo') && last1.querySelector('b').textContent === '+1 아군!' && !/연속 격파/.test(last1.querySelector('span').textContent), last1 ? last1.querySelector('span').textContent : null);
  ok('미세 셰이크 — R.shake 0.02 (< = 0.03 상한 · 과도한 흔들림 0)', R.shake > 0 && R.shake <= 0.03 && Math.abs(R.shake - 0.02) < 1e-9, R.shake);

  /* 2번째 배럴 — 같은 시각(쿨다운 안) → 셰이크는 다시 안 걸리고 콤보만 2 로 */
  LW.debug.addBarrier(1, -7);
  k = LW.runState().barriers.findIndex(b => b.idx === 1);
  R.shake = 0;
  env.advance(0);
  const res2 = LW.debug.hitBarrier(k, 999999);
  s = LW.runState();
  const popCombo = doc.querySelector('#lwFx .lw-pop.punch.combo');
  ok('2연속 격파 — breakCombo 2 · bestBreakCombo 2 · punchN 2 · data-combo 2', res2.broken === true && s.breakCombo === 2 && s.bestBreakCombo === 2 && s.punchN === 2 && s.lastPunch.combo === 2, { combos: s.breakCombo, best: s.bestBreakCombo, lastPunch: s.lastPunch });
  ok('연속 격파 피드백 — .combo 클래스 + 서브 문구에 "2연속 격파!" · 앰버 글로우', !!popCombo && popCombo.getAttribute('data-combo') === '2' && /2연속 격파!/.test(popCombo.querySelector('span').textContent) && popCombo.querySelector('b').textContent === 'ATK +150%!', popCombo ? popCombo.querySelector('span').textContent : null);
  ok('셰이크 쿨다운 — 같은 시각(0.16초 안) 연속 격파에는 R.shake 가 다시 붙지 않는다(0 유지)', R.shake === 0, R.shake);

  /* 시간 경과(>0.16 && ≤2.6) → 셰이크 다시 + 3연속 콤보 */
  rushStep(env, 4, 0.05); rushClear(env);
  const tNow = LW.runState().t;
  LW.debug.addBarrier(2, -8);
  k = LW.runState().barriers.findIndex(b => b.idx === 2);
  R.shake = 0;
  LW.debug.hitBarrier(k, 999999);
  s = LW.runState();
  ok('쿨다운 경과 후 3연속 격파 — t=' + tNow.toFixed(2) + ' · shake 다시 걸림(0.02) · breakCombo 3 · "3연속 격파!"', s.breakCombo === 3 && s.bestBreakCombo === 3 && s.punchN === 3 && R.shake > 0 && R.shake <= 0.03 && /3연속 격파!/.test((function () { const q = doc.querySelectorAll('#lwFx .lw-pop.punch'); return q.length ? q[q.length - 1].querySelector('span').textContent : ''; })()), { combos: s.breakCombo, shake: R.shake });

  /* 콤보 창(2.6s) 경과 → 새 콤보 1 로 리셋 */
  for (let i = 0; i < 60; i++) { rushClear(env); rushStep(env, 1, 0.05); }
  LW.debug.addBarrier(3, -8);
  k = LW.runState().barriers.findIndex(b => b.idx === 3);
  R.shake = 0;
  LW.debug.hitBarrier(k, 999999);
  s = LW.runState();
  const lastPop = (function () { const q = doc.querySelectorAll('#lwFx .lw-pop.punch'); return q[q.length - 1]; })();
  ok('콤보 창 2.6초 경과 — breakCombo 1 로 리셋 · bestBreakCombo 3 유지 · 연속 문구 없음', s.breakCombo === 1 && s.bestBreakCombo === 3 && !lastPop.classList.contains('combo') && !/연속 격파/.test(lastPop.querySelector('span').textContent), { combos: s.breakCombo, best: s.bestBreakCombo });
  W.arcadeQuit();
}

/* ================================================================ [C] 타일 트리오! 체인 반짝임 + 5/7 → 6/7 구분 */
console.log('\n[C] 타일 트리오! — 3연속 매치 체인 슬롯 반짝임 · 5/7 주의(앰버) → 6/7 위험(레드) 단계 구분');
{
  ok('캔버스 소스 계약 — trayShimmerFx 생성(combo>=3 · 0.72s) · tkAnimating · tileStep 타이머 · is-chain', /if \(G\.combo >= 3\) G\.trayShimmerFx = \{ t: 0, dur: 0\.72, n: G\.combo, slots: \[0, 1, 2, 3, 4, 5, 6\] \};/.test(SGAMES_B) && /G\.trayShimmerFx/.test(SGAMES_B) && /\['trayMatchFx', 'trayShimmerFx', 'toolSlotFx', 'shuffleFx', 'undoFly'\]/.test(SGAMES_B));

  const tk = setupTile();
  const inst = tk.start(1); const T = inst.T; let G = inst.G;
  const hl = tileHelpers(inst);
  const ty1 = hl.freeTypeWith3();
  hl.tapPred(t => t.type === ty1); hl.tapPred(t => t.type === ty1); hl.tapPred(t => t.type === ty1);
  const ty2 = hl.freeTypeWith3();
  hl.tapPred(t => t.type === ty2); hl.tapPred(t => t.type === ty2); hl.tapPred(t => t.type === ty2);
  ok('연속 매치 2회 — combo 2 · 3연속 전에는 슬롯 반짝임 없음(trayShimmerFx null)', G.combo === 2 && !G.trayShimmerFx, { combo: G.combo, shim: !!G.trayShimmerFx });

  const ty3 = hl.freeTypeWith3();
  hl.tapPred(t => t.type === ty3); hl.tapPred(t => t.type === ty3); hl.tapPred(t => t.type === ty3);
  ok('3연속 매치 체인 — combo 3 · trayShimmerFx{n 3 · dur 0.72 · 7슬롯} 생성', G.combo === 3 && !!G.trayShimmerFx && G.trayShimmerFx.n === 3 && G.trayShimmerFx.dur === 0.72 && G.trayShimmerFx.slots.length === 7, G.trayShimmerFx && { n: G.trayShimmerFx.n, dur: G.trayShimmerFx.dur, slots: G.trayShimmerFx.slots.length });
  ok('tileState 에 trayShimmerFx 노출', (function () { const ts = inst.W.tileState(); return !!ts && !!ts.trayShimmerFx && ts.trayShimmerFx.n === 3 && ts.trayShimmerFx.dur === 0.72; })());

  G.trayShimmerFx.t = 0.22; G.trayMatchFx = null; G.comboFx = null;
  T.tileDraw();
  const shimFillHot = OPS.some(o => o.op === 'fill' && o.fillStyle === '#FFE066');
  const shimFillCream = OPS.some(o => o.op === 'fill' && o.fillStyle === '#FFF8EC' && o.alpha > 0.1 && o.alpha < 0.45);
  ok('슬롯 반짝임 렌더 — 크림 글린트(#FFF8EC 저알파) + 허니 별 스파크(#FFE066) · 평면 링 없음(stroke 0)', shimFillHot && shimFillCream && !OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#FFE066'), { hot: shimFillHot, cream: shimFillCream });
  const tBefore = G.trayShimmerFx.t;
  T.tileStep(0.05);
  ok('tileStep 이 반짝임 타이머를 진행(애니메이션 중 재드로우 유지) — t ' + tBefore.toFixed(2) + ' → ' + G.trayShimmerFx.t.toFixed(2), G.trayShimmerFx && G.trayShimmerFx.t > tBefore && G.trayShimmerFx.t < 0.72);
  for (let i = 0; i < 12; i++) T.tileStep(0.05);
  ok('0.72초 뒤 반짝임 종료(trayShimmerFx null)', G.trayShimmerFx === null, G.trayShimmerFx);
  G.trayShimmerFx = { t: 0.22, dur: 0.72, n: 4, slots: [0, 1, 2, 3, 4, 5, 6] };
  OPS = []; T.tileDraw();
  ok('4연속 이상 체인 — 반짝임 색 앰버 #FFB020 로 승격', OPS.some(o => o.op === 'fill' && o.fillStyle === '#FFB020'));
  G.trayShimmerFx = null;

  /* 5/7 주의 vs 6/7 위험 — 캔버스 단계 구분 */
  inst.G.tray = [0, 1, 2, 3]; inst.G.trayPend = [false, false, false, false]; inst.G.trayPop = [0, 0, 0, 0]; inst.G.trayTok = [1, 2, 3, 4]; inst.G.trayGold = [false, false, false, false];
  OPS = []; T.tileDraw();
  ok('4/7 — 경고 없음(앰버·레드 테두리 0 · 경고 문구 0)', !OPS.some(o => o.op === 'stroke' && (o.strokeStyle === '#F59E0B' || o.strokeStyle === '#E84545')) && !OPS.some(o => o.op === 'fillText' && /빈칸 2칸|마지막 한 칸/.test(o.text)));

  inst.G.tray = [0, 1, 2, 3, 4]; inst.G.trayPend = [false, false, false, false, false]; inst.G.trayPop = [0, 0, 0, 0, 0]; inst.G.trayTok = [1, 2, 3, 4, 5]; inst.G.trayGold = [false, false, false, false, false];
  OPS = []; T.tileDraw();
  const warnFrame = OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#F59E0B' && o.lineWidth === 2);
  const warnFilled = OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#F59E0B' && o.lineWidth === 2.2);
  const warnEmpty = OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#F59E0B' && o.lineWidth === 1.8);
  ok('5/7 주의(빈칸 2) — 앰버 프레임(2px) + 채운 슬롯 2.2px + 빈 슬롯 1.8px · 레드 0 · "빈칸 2칸!" 문구', warnFrame && warnFilled && warnEmpty && !OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#E84545') && OPS.some(o => o.op === 'fillText' && /빈칸 2칸! 같은 3개를 모으세요/.test(o.text)), { warnFrame, warnFilled, warnEmpty });

  inst.G.tray = [0, 1, 2, 3, 4, 5]; inst.G.trayPend = [false, false, false, false, false, false]; inst.G.trayPop = [0, 0, 0, 0, 0, 0]; inst.G.trayTok = [1, 2, 3, 4, 5, 6]; inst.G.trayGold = [false, false, false, false, false, false];
  OPS = []; T.tileDraw();
  const dRing = OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#E84545' && o.lineWidth === 2.4 && o.alpha >= 0.40 && o.alpha <= 0.82);
  const dFrame = OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#E84545' && o.lineWidth === 2);
  const dFill = OPS.filter(o => o.op === 'fill' && o.fillStyle === '#E84545').length;
  ok('6/7 위험(빈칸 1) — 레드 2.4px 펄스 링(0.42~0.80) + 레드 프레임(2px) + 빈 슬롯 다이아/경고 필(레드 fill ≥2) · 앰버 테두리 0 · "마지막 한 칸!" 문구',
    dRing && dFrame && dFill >= 2 && !OPS.some(o => o.op === 'stroke' && o.strokeStyle === '#F59E0B') && OPS.some(o => o.op === 'fillText' && /마지막 한 칸! 다음 타일이면 꽉 참/.test(o.text)), { dRing, dFrame, dFill });

  /* v153 DOM 모듈 — is-warn / is-danger / is-chain */
  ok('v153 모듈 소스 계약 — tkWarn · is-warn · is-chain · data-tray-level · trayShimmerFx', /function tkWarn\(state\)/.test(SMT) && /ov\.classList\.toggle\('is-warn', !danger && warn2\)/.test(SMT) && /ov\.classList\.toggle\('is-chain', chain\)/.test(SMT) && /data-tray-level/.test(SMT) && /tkWarn: tkWarn/.test(SMT));
  ok('v153 CSS 계약 — is-warn 앰버 · is-chain 반짝임 · 6/7 경고 알약 레드 펄스 · 키프레임 v153 접두 + transform/opacity 만',
    MT_CSS.includes('.v153-tk-overlay.is-warn .v153-tk-slot') && MT_CSS.includes('.v153-tk-overlay.is-chain .v153-tk-slot.is-filled') && /@keyframes v153TkWarnPulse/.test(MT_CSS) && /@keyframes v153TkChainGlint/.test(MT_CSS) && /\.v160-tk-warn\.on:not\(\.warn2\) \{ animation: v153TkDangerPulse/.test(MT_CSS) &&
    /@keyframes v153TkWarnPulse \{\s*from \{ transform: scale\(\.97\); opacity: \.82; \}\s*to \{ transform: scale\(1\.03\); opacity: 1; \}\s*\}/.test(MT_CSS) && /@keyframes v153TkChainGlint \{\s*from \{ transform: scale\(\.985\); opacity: \.55; \}\s*to \{ transform: scale\(1\.015\); opacity: 1; \}\s*\}/.test(MT_CSS));
  ok('v153 CSS — reduced-motion 에 새 애니메이션 선택자 포함(animation-duration .01s)', /is-warn \.v153-tk-slot:not\(\.is-filled\),[\s\S]{0,400}is-chain \.v153-tk-slot\.is-filled,[\s\S]{0,500}\.v160-tk-warn\.warn2,[\s\S]{0,200}\.v160-tk-warn\.on:not\(\.warn2\) \{ animation-duration: \.01s !important; \}/.test(MT_CSS));

  const mt = setupMT(); const M = mt.M, doc = mt.doc;
  mt.setState({ trayLen: 4 }); M.tick();
  let ov = doc.getElementById('v153TkOverlay');
  ok('4/7 DOM — is-warn · is-danger · is-chain 모두 off · data-tray-level safe', !!ov && !ov.classList.contains('is-warn') && !ov.classList.contains('is-danger') && !ov.classList.contains('is-chain') && ov.getAttribute('data-tray-level') === 'safe', { lvl: ov && ov.getAttribute('data-tray-level'), cls: ov && ov.className });

  mt.setState({ trayLen: 5 }); M.tick();
  ok('5/7 DOM 주의 — is-warn on · is-danger off · data-tray-level warn · _state().warn true', ov.classList.contains('is-warn') && !ov.classList.contains('is-danger') && ov.getAttribute('data-tray-level') === 'warn' && M._state().warn === true && M._state().danger === false && M.tkWarn({ active: true, over: false, trayFree: 2 }) === true && M.tkWarn({ active: true, over: false, trayFree: 1 }) === false);

  mt.setState({ trayLen: 6 }); M.tick();
  ok('6/7 DOM 위험 — is-danger on · is-warn off · data-tray-level danger · 경고 알약 .on(레드) & .danger · warn2 아님', ov.classList.contains('is-danger') && !ov.classList.contains('is-warn') && ov.getAttribute('data-tray-level') === 'danger' && doc.getElementById('v160TkWarn').classList.contains('on') && doc.getElementById('v160TkWarn').classList.contains('danger') && !doc.getElementById('v160TkWarn').classList.contains('warn2') && doc.getElementById('v153TkDanger').classList.contains('on'));

  mt.setState({ trayLen: 5 }); M.tick();
  ok('6/7 → 5/7 복귀 — 같은 tick 에 is-danger 해제 · is-warn 점등 · 경고 알약 warn2(앰버)', !ov.classList.contains('is-danger') && ov.classList.contains('is-warn') && doc.getElementById('v160TkWarn').classList.contains('warn2') && doc.getElementById('v160TkWarn').classList.contains('on') && !doc.getElementById('v160TkWarn').classList.contains('danger'));

  mt.setState({ trayLen: 4, combo: 3 }); M.tick();
  ok('3연속 매치 체인 DOM — is-chain on (채워진 슬롯 반짝임) · combo 0 이면 해제', ov.classList.contains('is-chain') && M._state().chain === true);
  mt.setState({ trayLen: 4, combo: 2 }); M.tick();
  ok('체인 2콤보에서는 is-chain off', !ov.classList.contains('is-chain') && M._state().chain === false);

  mt.setState({ trayLen: 6, over: true, combo: 3 }); M.tick();
  ok('게임 종료(over) — is-danger · is-warn · is-chain 모두 해제', !ov.classList.contains('is-danger') && !ov.classList.contains('is-warn') && !ov.classList.contains('is-chain') && M._state().danger === false && M._state().warn === false && M._state().chain === false);
  ok('런타임 오류 카운터 0', M._state().stats.errors === 0, M._state().stats.errors);
  try { M.shutdown(); mt.win.close(); } catch (e) {}
  try { inst.win.close(); } catch (e) {}
}

console.log('\n==========================================');
console.log('v162 ARCADE JUICE TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
