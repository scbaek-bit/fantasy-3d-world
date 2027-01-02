/* v147 병렬 1 — 『팡팡 러시!』 데미지 팝 ↔ 상단 HUD 비겹침 + 『오션 먹방!』 포식 손맛·천적 경고·이름표 마감 검증
   실행: node tests/v147-aqua-rush-polish.test.js   (Node + jsdom + vm · 브라우저 0 · 시드 결정적)
   검증:
     [0] 문법 — 수정 파일 전부 node --check
     [A] 팡팡 러시! 데미지 팝 ↔ #rushWpnChip 비겹침 (jsdom) — 팝 레이어 z-index 는 그대로, 화면 좌표가 HUD 박스(+8px)에
         걸리면 아래로 클램프 · 아래가 막히면 안쪽(왼쪽)으로 클램프 · 러시 밖(필드 등)에서는 기존 좌표 그대로
     [B] 오션 먹방! 포식 히트스탑 — aqHitstop 25~40ms · V96.startLoop 가 G.hitstopT>0 동안 월드 스텝·G.t 를 건너뛴다 ·
         기포/스파크 버스트는 전용 배열(G.eatB/G.eatS)에만 쌓여 기존 RNG/풀을 건드리지 않는다 · 성장 펄스 강화
     [C] 큰 천적 경고 — 시야(viewW×viewH) 안에 들어온 otherCm > ownerCm 는 470px 밖이어도 dangerInfo.threat ·
         시야 밖+470px 밖은 false · 3D 붉은 오라도 시야 기준( nearP<560 제한 제거 )
     [D] 먹이/천적 한눈 구분 — 라이벌·친구 이름표에 ' · 천적' / ' · 먹이' 접미 배지 (색은 그대로 초록·빨강·노랑)
     [E] 보존 규칙 — 평면 링 추가 0 · SAVE_KEY/SAVE_VERSION 불변 · blob/ninja 제외 유지
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

const V92 = read('js/petland-v92.js');
const S106 = read('js/petland-v106-games.js');
const S108 = read('js/petland-v108-aqua3d.js');
const SAT = read('js/petland-aqua-traits.js');
const SGA = read('js/petland-v96-games-a.js');
const SDATA = read('js/petland-data.js');
const SCORE = read('js/petland-v96-core.js');
const stripC = (t) => String(t).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

/* ================================================================ [0] 문법 */
console.log('\n[0] 문법');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v92.js', 'js/petland-v106-games.js', 'js/petland-v108-aqua3d.js', 'js/petland-aqua-traits.js', 'js/petland-v96-games-a.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 5파일 통과', syn, err);
}

/* ================================================================ [A] 러시 데미지 팝 ↔ #rushWpnChip 비겹침 (jsdom) */
console.log('\n[A] 팡팡 러시! 데미지 팝 — 상단 HUD(#rushWpnChip rect+8px)에 걸리면 아래/안쪽으로 클램프');
{
  ok('소스 계약 — POP_HUD_PAD = 8 · 블로커 목록에 #rushWpnChip 포함 · 팝 레이어 z-index 를 건드리지 않는다',
    /const POP_HUD_PAD = 8;/.test(V92) && /POP_HUD_SEL = \[[^\]]*'#rushWpnChip'/.test(V92) && V92.indexOf('zIndex') < 0 && !/emoteLayer[^'"]*z-index/.test(V92));
  ok('소스 계약 — arcadePlay.show + data-game="rush" 일 때만 · 상단 55% 안쪽 HUD 박스만 블로커(하단 바는 기존 클램프)',
    /ap\.classList\.contains\('show'\) && ap\.getAttribute\('data-game'\) === 'rush'/.test(V92) && /r\.top > Hd0 \* 0\.55/.test(V92));

  const dom = new JSDOM(`<!doctype html><html><head></head><body>
    <div id="petStatusModal" class="v9-modal" aria-hidden="true"><div class="v9-sheet glass narrow">
      <div class="sheet-head"><button type="button" class="v9-back" id="petStatusClose">← 닫기</button>
        <div class="sheet-title"><b>펫 상태 · 이름 변경</b><span id="petStatusSub"></span></div><span class="sheet-band"></span></div>
      <div id="petStatusBody" class="pet-status-body"></div>
    </div></div>
    <div id="toastLayer"></div><div id="emoteLayer" aria-hidden="true"></div><div id="hudMenu"></div>
    <div id="arcadePlay" class="show" data-game="rush"><div id="rushWpnChip"></div></div>
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
  Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
  function FakeV() { this.x = 0; this.y = 0; this.z = 0; }
  FakeV.prototype.set = function (x, y, z) { this.x = x; this.y = y; this.z = z; return this; };
  FakeV.prototype.project = function () { this.x = this.x / 10; this.y = this.y / 10; this.z = 0.5; return this; };
  win.THREE = { Vector3: FakeV, Matrix4: function () { this.compose = function () { return this; }; this.makeScale = function () { return this; }; }, Quaternion: function () { this.identity = function () { return this; }; } };
  const D = win.CPL = win.CPL || {};
  D.W = { portrait: () => '', spawnPartyPets() {} };
  D.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  D.PETS = { dog: { key: 'dog', ko: '개', rarity: 'common', elem: 'leaf', role: '탱커' } };
  D.RARITY = { common: { ko: '일반', color: '#888', rank: 1 } };
  D.AURA = { none: { ko: '오라 없음', tier: 0, hex: '#999', hp: 0, atk: 0 } };
  D.ELEM = { leaf: { ko: '풀', hex: '#3a3' } };
  D.game = { party: [1], captured: [{ uid: 1, key: 'dog', lvl: 2, aura: 'none', xp: 5 }], treats: 4, evoGold: 0, coins: 10, settings: { vibration: false } };
  D.petByUid = (u) => D.game.captured.find(c => c.uid === u) || null;
  D.leader = () => D.game.captured[0];
  D.petName = (e) => D.PETS[e.key].ko;
  D.petAtk = () => 12; D.petMaxHp = () => 120; D.petSpeed = () => 1; D.petTierOf = () => 0; D.xpNeed = () => 30;
  D.signatureOf = () => ({ name: 'x', unlocked: false, mult: 1 });
  D.setLeader = () => true; D.toggleParty = () => true; D.save = () => {}; D.useTreat = () => ({ ok: false }); D.renamePet = (u, n) => ({ name: n }); D.advanceStory = () => {};
  D.app = { mode: 'field' };
  win.eval(read('js/petland-ui.js'));
  const UI = D.UI;
  const noop = function () {};
  UI.arcade = { openWorldMap: noop, closeWorldMap: noop, openHeroPicker: noop, closeHeroPicker: noop, openMP: noop, closeMP: noop, openChat: noop, closeChat: noop, openHub: noop, closeHub: noop };
  if (typeof UI.updateEmotes !== 'function') UI.updateEmotes = function () {};
  win.GameAudio = {};
  win.eval(V92);
  const cam = { fake: true };
  const floats = UI._floats;
  const chip = doc.getElementById('rushWpnChip');
  const parseXY = (t) => { const m = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(t || ''); return m ? [+m[1], +m[2]] : null; };
  /* v149: flaky 안정화 — 데미지 팝 좌우 랜덤 드리프트(dx ∈ [-1,1) × 14px × sin(uπ)) 로 첫 프레임 x 가 ±1.76px 흔들려
     단언이 가끔 299 vs 301 로 실패했다. (1) Math.random 을 고정 시드로 고정하고 (2) 아래 x 단언은 ±2px 허용한다. */
  let _seed = 20261231 >>> 0;
  win.Math.random = () => { _seed = (_seed * 1664525 + 1013904223) >>> 0; return _seed / 4294967296; };
  /* 칩 중심(301,278) 으로 투영되는 월드 좌표 — NDC x=0.5436 · y=0.3412 */
  const WX = 5.436, WY = 3.412;
  const CHIP = { left: 222, top: 254, right: 380, bottom: 302, width: 158, height: 48 };
  chip.getBoundingClientRect = () => CHIP;
  UI._popHudBlkReset();

  const blks = UI._popHudBlockers();
  ok('블로커 수집 — 러시 화면에서 #rushWpnChip rect 1개', blks.length === 1 && blks[0].l === 222 && blks[0].r === 380 && blks[0].t === 254 && blks[0].b === 302, blks);

  UI.floatTextWorld('-1', WX, WY, 0, '#fff3c4', cam, { dur: 0.4 });
  const f0 = floats[floats.length - 1];
  UI.updateEmotes(0.016);
  const p0 = parseXY(f0.el.style.transform);
  const hh0 = f0._hh, hw0 = f0._hw;
  ok('칩 위로 투영된 -1 팝 → 아래로 클램프 (팝 중심 y = 칩 bottom 302 + 8 + hh ' + hh0 + ' = ' + (302 + 8 + hh0) + ')',
    !!p0 && near(p0[1], 302 + 8 + hh0, 1) && !(p0[1] - 0 <= CHIP.bottom), { xy: p0, hh: hh0 });
  ok('클램프 후 팝 사각형 ↔ 칩 rect(+8px) 교차 면적 0 · x 는 칩 위 중심 유지',
    p0 && (p0[1] - hh0) >= CHIP.bottom + 8 - 0.5 && p0[0] > CHIP.left && p0[0] < CHIP.right, { xy: p0, top: p0 && (p0[1] - hh0) });
  /* 프레임이 흘러도(포물선 상승 포함) 매 프레임 칩을 침범하지 않는다 */
  let clean = true, any = null;
  for (let i = 0; i < 12; i++) {
    UI.updateEmotes(0.016);
    const p = parseXY(f0.el.style.transform);
    if (!p || (p[1] - hh0) < CHIP.bottom + 8 - 0.5) { clean = false; any = p; break; }
  }
  ok('12프레임 연속 — 상승 중에도 팝 윗변은 칩 bottom+8 아래 유지', clean, any);

  /* 아래가 막히면(칩이 화면 하단 가까이) 안쪽(왼쪽)으로 클램프 */
  UI._popHudBlkReset();
  chip.getBoundingClientRect = () => ({ left: 222, top: 254, right: 380, bottom: 800, width: 158, height: 546 });
  floats.length = 0; for (const el of doc.querySelectorAll('#emoteLayer .float3d')) el.remove();
  UI.floatTextWorld('-1', WX, WY, 0, '#fff3c4', cam, { dur: 0.4 });
  const f1 = floats[floats.length - 1];
  UI.updateEmotes(0.016);
  const p1 = parseXY(f1.el.style.transform);
  ok('아래로 내릴 자리가 없으면 안쪽(왼쪽)으로 — 팝 오른변이 칩 left 222 - 8 보다 왼쪽 (x=' + (p1 && p1[0]) + ')',
    !!p1 && (p1[0] + f1._hw) <= 222 - 8 + 0.5, { xy: p1, hw: f1._hw });

  /* 러시 밖(필드)에서는 기존 좌표 그대로 — 다른 게임/모드 영향 0 */
  UI._popHudBlkReset();
  chip.getBoundingClientRect = () => CHIP;
  doc.getElementById('arcadePlay').remove();
  floats.length = 0; for (const el of doc.querySelectorAll('#emoteLayer .float3d')) el.remove();
  UI.floatTextWorld('-1', WX, WY, 0, '#fff3c4', cam, { dur: 0.4 });
  const f2 = floats[floats.length - 1];
  UI.updateEmotes(0.016);
  const p2 = parseXY(f2.el.style.transform);
  ok('러시 화면이 아니면(arcadePlay 없음) 클램프 0 — 팝이 투영 지점 그대로(≈278, 첫 프레임 상승분만 · 좌우 랜덤 드리프트 ±2px 허용)',
    !!p2 && p2[1] > 270 && p2[1] <= 280 && near(p2[0], 301, 2), p2);
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ 공용 DOM 하네스 (v144/v146 테스트와 동일) */
function makeList() { return { isConnected: true, innerHTML: '', scrollTop: 0, scrollHeight: 200, clientHeight: 150 }; }
function makeClassList(el) {
  const set = new Set();
  const sync = () => { el._cls = Array.from(set).join(' '); };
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
  Object.defineProperty(el, 'className', { get() { return cls; }, set(v) { cls = String(v); el.classList._set(cls); } });
  Object.defineProperty(el, 'innerHTML', { get() { return html; }, set(v) { html = String(v); if (this.id === 'aqRankMini') { this._list = makeList(doc); } } });
  return el;
}
function makeContext(seed, opts) {
  opts = opts || {};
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
    addEventListener() {}, removeEventListener() {}, navigator: { userAgent: 'node' }, visualViewport: { width: 390, height: opts.vh || 844 }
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
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'lib/three.min.js'), 'utf8'), ctx, { filename: 'three.min.js' });
  D.THREE = sandbox.THREE;
  vm.runInContext(S106, ctx, { filename: 'petland-v106-games.js' });
  vm.runInContext(S108, ctx, { filename: 'petland-v108-aqua3d.js' });
  if (opts.module !== false) vm.runInContext(SAT, ctx, { filename: 'petland-aqua-traits.js' });
  return { sandbox, D, doc, root, canvas, ctx };
}
function startGame(seed, skin, opts) {
  const h = makeContext(seed, opts);
  if (skin) { h.D.game.arcade.aquaSkin = skin; h.D.game.arcade.aquaSkins = [skin]; }
  h.AT = h.D.AquaTraits || null;
  h.D.W.startV96_aqua(1, { _fishPicked: true });
  const dbg = h.D.V106.aquaDebug;
  h.dbg = dbg;
  h.step = (n, dt) => { const d = dt || 1 / 60; let r = null; for (let i = 0; i < (n || 1); i++) { h.sandbox._now += d * 1000; r = dbg.step(1, d); } return r; };
  h.state = () => h.D.W.aquaState();
  return h;
}
function waitProtect(h, maxFrames) {
  h.dbg.wipeFoods(); h.dbg.movePlayer(9000, 5000);
  for (let i = 0; i < (maxFrames || 200); i++) { h.step(1); h.dbg.wipeFoods(); const s = h.state(); if (s.protectT <= 0) return i + 1; }
  return -1;
}

/* ================================================================ [B] 포식 히트스탑 · 기포/스파크 버스트 · 성장 펄스 */
console.log('\n[B] 오션 먹방! 포식 성공 손맛 — 히트스탑 25~40ms + 기포/스파크 버스트 + 성장 펄스');
{
  ok('소스 계약 — AQ_HITSTOP_MIN 0.025 · MAX 0.04 · aqHitstop 이 [MIN,MAX] 로 클램프',
    /const AQ_HITSTOP_MIN = 0\.025, AQ_HITSTOP_MAX = 0\.04;/.test(S106) && /const s = Math\.min\(AQ_HITSTOP_MAX, Math\.max\(AQ_HITSTOP_MIN, \+sec \|\| 0\)\);/.test(S106));
  const burstBody = stripC(S106.slice(S106.indexOf('function aqEatBurst('), S106.indexOf('/* v111(#57337): 버스트/링/스파크 VFX 쿨다운')));
  ok('버스트 격리 — aqEatBurst 는 전용 배열(G.eatB · G.eatS)만 쓰고 G.bubbles/G.parts/Math.random/G.trails 를 건드리지 않는다',
    /G\.eatB/.test(burstBody) && /G\.eatS/.test(burstBody) && burstBody.indexOf('G.bubbles') < 0 && burstBody.indexOf('G.parts') < 0 && burstBody.indexOf('Math.random') < 0 && burstBody.indexOf('G.trails') < 0 && /Math\.imul/.test(burstBody));

  const g = startGame(731, null, { module: false });
  const dbg = g.dbg;
  waitProtect(g);
  const s0 = g.state();
  ok('시작 상태 — 히트스탑 0 · min 0.025 · max 0.04 · 성장 펄스 0', s0.hitstop.t === 0 && s0.hitstop.n === 0 && s0.hitstop.min === 0.025 && s0.hitstop.max === 0.04 && s0.growPop.amp === 0, s0.hitstop);
  const p = s0.player;
  dbg.spawnAt('clown', p.x + 4, p.y);
  g.step(1);
  const s1 = g.state();
  ok('물고기 포식 성공 → 히트스탑 발동(peak 25~40ms) · eatB/eatS 버스트 · 성장 펄스(why=fish · amp ≥ 0.10)',
    s1.eats === 1 && s1.hitstop.n === 1 && s1.hitstop.peak >= 0.025 - 1e-6 && s1.hitstop.peak <= 0.04 + 1e-6 && s1.fx.eatB > 0 && s1.fx.eatS > 0 && s1.growPop.amp >= 0.10 && s1.growPop.why === 'fish',
    { eats: s1.eats, hit: s1.hitstop, fx: { eatB: s1.fx.eatB, eatS: s1.fx.eatS }, grow: s1.growPop });
  ok('성장 펄스 3D 배율 — 섭식 직후 growPop.factor > 1 (3D 메시가 탄성 있게 커졌다 복원)',
    s1.growPop.factor > 1.0 && s1.growPop.factor <= 1.34, s1.growPop);
  const s0b = s1;
  dbg.spawnAt('blue_tang', p.x + 4, p.y);
  g.step(1);
  const s2 = g.state();
  ok('더 큰 먹이(파랑돔) → 히트스탑이 더 길다 (peak ' + s2.hitstop.peak + ' ≥ ' + s1.hitstop.peak + ') · 상한 0.04 유지',
    s2.eats === 2 && s2.hitstop.n === 2 && s2.hitstop.peak >= s1.hitstop.peak && s2.hitstop.peak <= 0.04 + 1e-6, { prev: s1.hitstop.peak, now: s2.hitstop.peak });
  /* 버스트는 시간이 지나면 사라진다 (전용 배열 정리) */
  for (let i = 0; i < 60; i++) { dbg.wipeFoods(); g.step(1); }
  const s3 = g.state();
  ok('버스트 전용 배열 수명 — 1초 뒤 eatB/eatS 0 (누수 0)', s3.fx.eatB === 0 && s3.fx.eatS === 0, { eatB: s3.fx.eatB, eatS: s3.fx.eatS });
  /* 라이벌 흡수도 히트스탑 최대치 */
  const s4 = g.state();
  dbg.setRival(0, s4.player.x + 2, s4.player.y, null);
  const rr = g.state().rivals[0];
  dbg.setRivalField(0, 'size', Math.max(4, (s4.size || 26) * 0.4));
  g.step(1); g.step(1);
  const s5 = g.state();
  ok('라이벌 흡수(냠냠!) → 히트스탑 최대 0.04 · eatB/eatS 버스트', s5.rivalEats >= 1 && s5.hitstop.peak >= 0.04 - 1e-6 && near(s5.hitstop.peak, 0.04, 1e-6) && s5.fx.eatB > 0, { rivalEats: s5.rivalEats, hit: s5.hitstop });

  /* 실제 프레임 루프(V96.startLoop) — G.hitstopT>0 이면 월드 스텝·G.t 를 건너뛴다 */
  const i0 = SGA.indexOf('V96.startLoop = function('), i1 = SGA.indexOf('V96.end = function(');
  ok('startLoop 소스 — paused 가드 바로 뒤 · G.t += dt 앞에 hitstop 가드',
    i0 > 0 && i1 > i0 && /if \(W\.arcade\.paused\) \{ G\._raf = requestAnimationFrame\(frame\); return; \}\s*\/\* v147[^*]*\*\/\s*if \(G\.hitstopT > 0\) \{ G\.hitstopT = Math\.max\(0, G\.hitstopT - dt\); G\._raf = requestAnimationFrame\(frame\); return; \}\s*G\.t \+= dt;/.test(SGA));
  {
    const loopSrc = SGA.slice(i0, i1);
    const sb = { console, Math, Object, isFinite, performance: { now: () => 0 }, requestAnimationFrame(fn) { sb._raf = fn; return 1; }, cancelAnimationFrame() {} };
    sb.window = sb; sb.self = sb; sb.W = { arcade: { active: 'aqua', paused: false } }; sb.RT = {}; sb.V96 = {}; sb.D = {};
    vm.createContext(sb);
    vm.runInContext(loopSrc + '\n;this.__startLoop = V96.startLoop;', sb);
    let steps = 0; const G = { active: true, t: 0, hitstopT: 0 };
    sb.__startLoop('aqua', G, function () { steps++; });
    const pump = (ts) => { const f = sb._raf; sb._raf = null; if (f) f(ts); };
    pump(16.7);
    const st1 = steps, t1 = G.t;
    G.hitstopT = 0.03;
    pump(33.4);
    const st2 = steps, t2 = G.t, h2 = G.hitstopT;
    pump(50.1);
    const st3 = steps, t3 = G.t, h3 = G.hitstopT;
    pump(66.8);
    const st4 = steps, t4 = G.t;
    ok('startLoop 실측 — hitstopT 0.03: 프레임 2회 연속 스텝 0 · G.t 고정 (G.t ' + t1.toFixed(3) + ' → ' + t3.toFixed(3) + ') · hitstopT 0.03→' + h3.toFixed(3),
      st1 === 1 && st2 === 1 && st3 === 1 && near(t2, t1, 1e-9) && near(t3, t1, 1e-9) && h2 > 0 && h3 === 0 && near(h2, 0.0133, 0.001), { steps: [st1, st2, st3], h: [h2, h3], t: [t1, t2, t3] });
    ok('히트스탑 종료 뒤 다음 프레임부터 정상 스텝 재개 (steps ' + st4 + ' · G.t ' + t4.toFixed(3) + ')', st4 === 2 && t4 > t3 + 0.01, { steps: st4, t: t4 });
    ok('히트스탑은 2프레임(≈33ms) 만 정지 — 3프레임 이상 얼지 않는다', st4 === 2 && st3 === 1);
  }
}

/* ================================================================ [C] 큰 천적 경고 펄스 — 시야 기준 */
console.log('\n[C] 큰 천적 경고 — 시야 안에 들어오면 470px 밖이어도 dangerInfo.threat (시야 밖은 제외)');
{
  const h = makeContext(741);
  const AT = h.D.AquaTraits;
  const mkSt = (over) => Object.assign({
    active: true, over: false, cm: 20, player: { x: 1000, y: 1000 },
    zoom: { viewW: 700, viewH: 1515 }, cam: { x: 1000, y: 1000 },
    rivals: [
      { name: '천적위', alive: true, cm: 60, x: 1000, y: 1000 - 620 },     /* 620 logical 위 — 470 밖이지만 시야 안 */
      { name: '천적밖', alive: true, cm: 60, x: 1000, y: 1000 - 3000 },    /* 시야 밖 + 470 밖 */
      { name: '먹이', alive: true, cm: 8, x: 1010, y: 1000 }
    ]
  }, over || {});
  const di = AT.dangerInfo(mkSt());
  ok('시야(700×1515) 안 큰 천적 620px 위 → threat true · count 1 · nearest 천적위 · inView true',
    di.threat === true && di.count === 1 && di.nearest.name === '천적위' && di.nearest.inView === true && di.nearest.dist === 620, di.nearest);
  const st2 = mkSt(); st2.rivals[0].y = 1000 - 3000;
  const di2 = AT.dangerInfo(st2);
  ok('시야 밖(3000px 위) + 470px 밖 → threat false', di2.threat === false && di2.count === 0, di2);
  const st3 = mkSt(); st3.rivals[0].cm = 20; /* 같은 cm = 대등, 나보다 크지 않음 */
  const di3 = AT.dangerInfo(st3);
  ok('otherCm === ownerCm(대등)는 천적 아님 · 먹이(8cm)도 천적 아님', di3.threat === false && di3.count === 0, di3);
  const st4 = mkSt(); st4.zoom = null; st4.cam = null;
  const di4 = AT.dangerInfo(st4);
  ok('zoom·cam 없는 입력(기존 호출)은 470px 반경 규칙 그대로 — 620px 위는 false', di4.threat === false && di4.count === 0, di4);
  const st5 = mkSt(); st5.zoom = null; st5.cam = null; st5.rivals[0].y = 1000 - 260;
  const di5 = AT.dangerInfo(st5);
  ok('반경 규칙 유지 — 470px 안(260px)은 true', di5.threat === true && di5.nearest.name === '천적위' && di5.nearest.dist === 260, di5.nearest);
  const st6 = mkSt(); st6.zoom = { viewW: 300, viewH: 500 }; st6.cam = { x: 1000, y: 1000 }; st6.rivals[0].y = 1000 - 600;
  const di6 = AT.dangerInfo(st6);
  ok('좁은 시야(300×500)에서는 같은 600px 위가 시야 밖+470 밖 → false', di6.threat === false, di6);
  ok('소스 계약 — dangerInfo 가 st.zoom.viewW/viewH + st.cam 시야 사각형(|dx| ≤ viewW/2+36 · |dy| ≤ viewH/2+36)으로 판정',
    /var inView = \(vw > 0 && vh > 0\) \? \(Math\.abs\(\(\+r\.x \|\| 0\) - cx\) <= vw \/ 2 \+ 36 && Math\.abs\(\(\+r\.y \|\| 0\) - cy\) <= vh \/ 2 \+ 36\) : false;/.test(SAT) && /if \(!\(d <= R\) && !inView\) continue;/.test(SAT));
  ok('3D 붉은 오라 — 시야에 보이는 큰 천적이면 거리 제한(nearP<560) 없이 펄스 (v166 화이트아웃 제거: 0.14+0.04·sin(t·7+i) 틴트)',
    /rec\.aura\.material\.opacity = bigger \? \(0\.14 \+ 0\.04 \* Math\.sin\(t \* 7 \+ i\)\) : 0;/.test(S108) && !/bigger && nearP < 560/.test(S108));
  /* 실게임 state 로도 확인 — 큰 라이벌을 시야 안/밖으로 옮겨 dangerInfo */
  const g = startGame(742);
  const d = g.dbg; d.wipeFoods(); d.movePlayer(9000, 5000);
  const sA = g.state();
  for (let i = 0; i < sA.rivals.length; i++) d.setRival(i, 9000 + 4000 + i * 40, 3000, 20);
  d.setRivalField(0, 'size', 200);
  d.moveRival(0, sA.player.x, sA.player.y - 620);
  const sB = g.state();
  const dB1 = AT.dangerInfo(sB);
  const stIn = sB.rivals[0];
  ok('실게임 state(zoom·cam 포함) — 620 logical 위 큰 천적(실 cm ' + stIn.cm + ' > 내 ' + sB.cm + ') → threat true',
    sB.zoom.viewH > 1200 && stIn.cm > sB.cm && dB1.threat === true && dB1.nearest && dB1.nearest.inView === true, { cm: stIn.cm, me: sB.cm, viewH: sB.zoom.viewH, di: dB1.nearest });
}

/* ================================================================ [D] 먹이/천적 이름표 접미 배지 */
console.log('\n[D] 먹이/천적 한눈 구분 — 이름표에 \' · 천적\' / \' · 먹이\' 접미 배지 (색 규칙 그대로)');
{
  const g = startGame(743);
  const d = g.dbg; d.wipeFoods(); d.movePlayer(9000, 5000);
  let s = g.state();
  for (let i = 0; i < s.rivals.length; i++) d.setRival(i, 9000 + 3000 + i * 30, 3000, 20);
  d.setRivalField(0, 'size', 200);   /* 큰 천적 */
  d.setRivalField(1, 'size', 4);     /* 작은 먹이 */
  d.moveRival(0, s.player.x + 150, s.player.y);
  d.moveRival(1, s.player.x - 150, s.player.y);
  d.moveRival(2, s.player.x, s.player.y + 160);
  d.setRivalField(2, 'size', s.size); /* 대등 */
  const st = g.state();
  const r0 = st.rivals[0], r1 = st.rivals[1], r2 = st.rivals[2];
  const labs = d.labelLayout() || [];
  const l0 = labs.find(l => !l.player && l.nm.indexOf(r0.name) === 0);
  const l1 = labs.find(l => !l.player && l.nm.indexOf(r1.name) === 0);
  const l2 = labs.find(l => !l.player && l.nm.indexOf(r2.name) === 0);
  ok('큰 라이벌(' + r0.cm + 'cm) 이름표 = 「이름 cm · 천적」 빨강(#FF4D4F)', !!l0 && / · 천적$/.test(l0.nm) && l0.col === '#FF4D4F', l0);
  ok('작은 라이벌(' + r1.cm + 'cm) 이름표 = 「이름 cm · 먹이」 초록(#2CE574)', !!l1 && / · 먹이$/.test(l1.nm) && l1.col === '#2CE574', l1);
  ok('대등 라이벌(' + r2.cm + 'cm) 이름표 = 접미 배지 없음 · 노랑(#FFE169)', !!l2 && !/ · (천적|먹이)$/.test(l2.nm) && l2.col === '#FFE169', l2);
  ok('이름표는 여전히 이름으로 시작(v141 앵커 테스트 호환) · 크기 표기 규칙 유지(v168 무한 포맷)', !!l0 && l0.nm.indexOf(r0.name + ' ') === 0 && !!l1 && l1.nm.indexOf(r1.name + ' ') === 0 && /(cm|m|k|M)$/.test(l0.nm.replace(/ · .*$/, '')));
  ok('소스 계약 — 라이벌·친구 이름표에만 접미 배지 추가(내 이름표 aqPlayerLabelText 불변) · v160 cm 소수점 1자리 · v171 #44589 라이벌 이름 캐시(r._nmTxt)',
    /r\._nmTxt = r\.name \+ ' ' \+ formatAqSize\(rel\.rCm\) \+ \(rel\.dangerous \? ' · 천적' : rel\.canEat \? ' · 먹이' : ''\)/.test(S106) &&
    /nm: \(fr\.name \|\| '친구'\) \+ ' ' \+ formatAqSize\(fcm\) \+ \(frel === 'danger' \? ' · 천적' : frel === 'eat' \? ' · 먹이' : ''\)/.test(S106) &&
    /function aqPlayerLabelText\(G\)\{ return '나 · ' \+ formatAqSize\(G\.cm\)/.test(S106));
}

/* ================================================================ [E] 보존 규칙 */
console.log('\n[E] 보존 — 평면 링 추가 0 · SAVE_KEY/SAVE_VERSION 불변 · blob/ninja 제외 유지');
{
  ok('SAVE_KEY · SAVE_VERSION 불변 — cube-pet-land-v37-save · 37', /D\.SAVE_KEY = 'cube-pet-land-v37-save';/.test(SCORE) && /D\.SAVE_VERSION = 37;/.test(SCORE));
  ok('blob/ninja 영구 제외 유지 (v146) — v121-monsters.js MON_BANNED', /blob\/ninja/.test(read('js/petland-v121-monsters.js')));
  const burstBody = stripC(S106.slice(S106.indexOf('function aqEatBurst('), S106.indexOf('/* v111(#57337): 버스트/링/스파크 VFX 쿨다운')));
  ok('평면 링 추가 0 — 포식 버스트는 기포·스파크만 (G.trails/링 추가 없음) · 플레이어 발광 링 코드 0', burstBody.indexOf('G.trails') < 0 && /A3\.playerRing = null;/.test(S108));
  ok('아쿠아 플레이 중 1줄 TIP(#cplFtueTip) 숨김 CSS — 상단 생장/속도/XP 슬롯(66~106)과 겹침 0 (ui-box-gate rush,aqua PASS)',
    /html body:has\(#arcadePlay\.show\[data-game="aqua"\]\) #cplFtueTip,[\s\S]{0,80}display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important;/.test(read('style-v144-aqua-traits.css')));
  ok('아쿠아 로딩 커튼(#aquaCurtain:not(.off)) 중에는 우상단 실시간 순위 박스(#aqRankMini) 숨김 — 360×640 게이트 padding 5건(✕ 18px) 회귀 차단',
    /html body:has\(#aquaCurtain:not\(\.off\)\) #aqRankMini \{ display: none !important; \}/.test(read('style-v144-aqua-traits.css')));
  ok('hitstop 이 dbg.step(aqStep) 안에 없음 — 시드 시뮬(v141/v142/v146) 타이밍 계약 불변(프레임 루프에서만 정지)', !/if \(G\.hitstopT > 0\)/.test(S106) && /if \(G\.hitstopT > 0\) \{ G\.hitstopT = Math\.max\(0, G\.hitstopT - dt\); G\._raf = requestAnimationFrame\(frame\); return; \}/.test(SGA));
}

console.log('\n==============================');
console.log('v147 aqua · rush polish 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
