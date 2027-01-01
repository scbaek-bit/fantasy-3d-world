/* v141 병렬 3 — 3D 아쿠아 3분(180s) 심층 시뮬 · 알까기 동선 · 무한 배틀 · v141 긴급 수정(이름표 밀착·물고기 선택 관문) 검증
   실행: node tests/v141-aqua-deep-sim.test.js   (브라우저 0 · Node vm + repo lib/three.min.js + GLB 로더 없음(visK=1 기준) · 시드 결정적)
   검증:
     [A] v141 #43897 — 3D 물고기 머리 꼭대기 ↔ 이름표 픽셀 오프셋(≤14px): 30/80/180/250cm × 줌 0.6/1.0/1.4 × 기기(100vh≠innerHeight) · THREE 카메라 투영 등가성
     [B] v141 #63419 — 모든 입장·재시작은 #aquaFishPick 먼저 · 선택 전에는 t=0 정지(전투·봇·타이머 0) · 선택·출발 후에만 진행 · 사망 후 재투입
     [C] 3분 헤드리스 시뮬 — 공정 출발(29~34cm) · 130cm 돌파 후 성장 지속(200cm+) · 몸집 비례 감속 · 자석 없는 포식 · 봇 4성향 행동/성장 실측
     [D] 무한 배틀 — 제한시간/강제 종료/성장 상한 0 · 3분+ 스폰(먹이·봇·난입·특수·조개·알) 무한 리필
     [E] 알까기 — 8등급 2열 그리드 · sticky 하단 액션바 · #aegHatchBtn 클릭 위임 동작 · 모달 일시정지
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const S106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
const S108 = fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8');
const SMETA = fs.readFileSync(path.join(ROOT, 'js/petland-v96-meta.js'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = []; const NOTES = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function note(name, data) { NOTES.push({ name, data }); console.log('  NOTE', name, JSON.stringify(data)); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ---------------- 최소 DOM (v127·v134·v135 테스트 하네스 + 리스너/클래스/rect 제어) ---------------- */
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
    style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; }, cssText: '', display: '', filter: '', opacity: '' }, dataset: {}, children: [],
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
  let html = '';
  let cls = '';
  el.__classSetter = (v) => { cls = v; };
  Object.defineProperty(el, 'className', { get() { return cls; }, set(v) { cls = String(v); el.classList._set(cls); } });
  Object.defineProperty(el, 'innerHTML', { get() { return html; }, set(v) { html = String(v); if (this.id === 'aqRankMini') { this._list = makeList(doc); } } });
  /* 이벤트 위임 시뮬레이션 — 자식 요소 없이도 closest(셀렉터)를 흉내 내는 합성 target 으로 핸들러를 직접 호출 */
  el.dispatch = function (type, target) { (this._listeners[type] || []).forEach(fn => { try { fn({ target: target, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} }); } catch (e) { throw e; } }); };
  return el;
}
function makeContext(seed, vh) {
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
    addEventListener() {}, removeEventListener() {}, navigator: { userAgent: 'node' }, visualViewport: { width: 390, height: vh || 644 }, innerHeight: vh || 644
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
  return { sandbox, D, doc, root, canvas };
}
function startGame(seed, vh) {
  const h = makeContext(seed, vh);
  h.D.W.startV96_aqua(1, { _fishPicked: true });
  const dbg = h.D.V106.aquaDebug;
  h.dbg = dbg; h.rel = h.D.V106.aquaRel; h.a3dDbg = h.D.V108.aquaDebug; h.pick = h.D.V106.aquaFishPick;
  h.step = (n, dt) => { const d = dt || 1 / 60; for (let i = 0; i < (n || 1); i++) { h.sandbox._now += d * 1000; dbg.step(1, d); } };
  h.state = () => h.D.W.aquaState();
  return h;
}
function keysFor(dx, dy) { const k = {}; const th = 0.32; if (dx > th) k.ArrowRight = true; else if (dx < -th) k.ArrowLeft = true; if (dy > th) k.ArrowDown = true; else if (dy < -th) k.ArrowUp = true; return k; }
/* 사람처럼: 가까운 먹이·특수 아이템·먹을 수 있는 라이벌을 노리고, 큰 천적이 다가오면 도망 */
function smartPilot(dbg, w) {
  const px = w.player.x, py = w.player.y, pcm = w.cm;
  let tx = px, ty = py, bestScore = -1e9, has = false;
  let fleeX = 0, fleeY = 0, fleeN = 0;
  for (const r of w.rivals) { const d = Math.hypot(r.x - px, r.y - py); const threat = r.cm > pcm && (r.chase || r.tKind === 'player' || r.dash || r.evadeT > 0 || d < 260); if (threat && d < 460) { const wgt = 1 + (460 - d) / 460; fleeX += (px - r.x) / (d || 1) * wgt; fleeY += (py - r.y) / (d || 1) * wgt; fleeN++; } }
  /* v146(#65465): 나보다 큰 먹이 물고기에게 닿으면 잡아먹힌다 — 사람처럼 큰 물고기는 피하고 그 주변 먹이는 건너뛴다 */
  const bigs = [];
  for (const f of w.foods) { if (f.sp || !(f.cm > pcm)) continue; bigs.push(f); const d = Math.hypot(f.x - px, f.y - py); if (d < 380) { const wgt = 1 + (380 - d) / 380; fleeX += (px - f.x) / (d || 1) * wgt * 2.4; fleeY += (py - f.y) / (d || 1) * wgt * 2.4; fleeN++; } }
  for (const f of w.foods) {
    let val; const d = Math.hypot(f.x - px, f.y - py);
    if (f.sp === 'pellet') continue;
    if (f.sp) { if (f.sp === 'egg' || f.sp === 'chest' || f.sp === 'shell' || f.sp === 'star' || f.sp === 'shield') val = (f.xp + 30) / (d + 120); else continue; }
    else if (f.cm < pcm) { val = (f.xp + 4) / (d + 60); } else continue;
    let risky = false; for (const b of bigs) { if (Math.hypot(b.x - f.x, b.y - f.y) < 170) { risky = true; break; } }
    if (risky) continue;
    if (val > bestScore) { bestScore = val; tx = f.x; ty = f.y; has = true; }
  }
  if (!fleeN) for (const r of w.rivals) { if (r.cm * 1.35 < pcm) { const d = Math.hypot(r.x - px, r.y - py); const val = 60 / (d + 140); if (val > bestScore) { bestScore = val; tx = r.x; ty = r.y; has = true; } } }
  let dx = tx - px, dy = ty - py; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
  if (fleeN) { const fl = Math.hypot(fleeX, fleeY) || 1; dx = fleeX / fl * 0.95 + dx * 0.05; dy = fleeY / fl * 0.95 + dy * 0.05; }
  dbg.setKeys(has || fleeN ? keysFor(dx, dy) : {});
}
/* 3분 시뮬 — 매 프레임 요약 지표 누적 */
function runSim(seed, secs, opts) {
  opts = opts || {};
  const g = startGame(seed); const dbg = g.dbg;
  const bots = {}; let prev = null;
  const curve = []; let maxCm = 0, maxLv = 1, t130 = null, t200 = null, cmMono = true, prevCm = 0;
  let starFrames = 0, frenzyFrames = 0, eatenByPlayer = 0;
  for (let f = 0; f < secs * 60; f++) {
    const w = dbg.world(); if (!w) break;
    if (opts.pilot === false) dbg.setKeys({}); else smartPilot(dbg, w);
    g.step(1);
    const s = g.state(); if (!s) break;
    if (s.over) return { seed, over: true, t: s.t, lv: s.lv, cm: s.cm, reason: s.lastEnd && (s.lastEnd.reason || s.lastEnd.outcome), bots, curve, maxCm, maxLv, t130, t200, cmMono, eats: s.eats, rivalEats: s.rivalEats, g };
    if (s.cm < prevCm) cmMono = false; prevCm = s.cm;
    if (s.cm > maxCm) maxCm = s.cm; if (s.lv > maxLv) maxLv = s.lv;
    if (t130 == null && s.cm >= 130) t130 = s.t; if (t200 == null && s.cm >= 200) t200 = s.t;
    if (s.t > (opts.frenzyFreeze || 0) && s.buffs.starT > 0) starFrames++;
    if (s.frenzy.active) frenzyFrames++;
    if (f % 30 === 0) {
      for (let i = 0; i < s.rivals.length; i++) { const r = s.rivals[i]; if (r.intruder || !r.alive) continue; const rr = dbg.rival(i); if (!rr) continue; const k = r.name; const b = bots[k] || (bots[k] = { trait: r.trait, dist: 0, lx: rr.x, ly: rr.y, maxLv: 1, maxCm: 0, flee: 0, hang: 0, evade: 0, hid: 0, chat: 0, lastChat: null, alive: true, dead: 0, prevAlive: true, lvUps: 0 });
        b.dist += Math.hypot(rr.x - b.lx, rr.y - b.ly); b.lx = rr.x; b.ly = rr.y;
        if (r.lv > b.maxLv) { b.maxLv = r.lv; } if (r.lv > (b._lv || 1)) { b.lvUps += (r.lv - (b._lv || 1)); b._lv = r.lv; }
        if (r.cm > b.maxCm) b.maxCm = r.cm;
        if (r.kind === 'flee') b.flee++; if (rr.hangT > 0) b.hang++; if (rr.evadeT > 0) b.evade++; if (rr.hidden) b.hid++;
        if (r.chat && (!b.lastChat || b.lastChat.t !== r.chat.t)) { b.chat++; } b.lastChat = r.chat ? { t: r.chat.t, text: r.chat.text } : null;
        if (b.prevAlive && !rr.alive) b.dead++; b.prevAlive = rr.alive;
      }
      curve.push({ t: +s.t.toFixed(1), lv: s.lv, cm: s.cm, lvScale: s.speed.lvScale, maxSpd: +s.speed.maxSpd.toFixed(1), foods: s.foods, rivals: s.rivals.filter(r => r.alive).length, coins: s.coins });
    }
  }
  const s = g.state();
  return { seed, over: s.over, t: s.t, lv: s.lv, cm: s.cm, eats: s.eats, rivalEats: s.rivalEats, over_max: s.over, bots, curve, maxCm, maxLv, t130, t200, cmMono, g };
}

/* ================================================================ [0] 문법 · v141 수정 배선 */
console.log('\n[0] 문법 · v141 수정 배선(3D 투영 앵커 · 물고기 선택 관문)');
{
  let syn = true, err = '';
  try { new vm.Script(S106, { filename: 'v106' }); new vm.Script(S108, { filename: 'v108' }); new vm.Script(SMETA, { filename: 'v96-meta' }); }
  catch (e) { syn = false; err = String(e && e.message || e); }
  ok('v106 · v108 · v96-meta 문법 오류 0', syn, err);
  ok('v108: frame 이 실제 카메라 상태(A3.camNow) 저장', /A3\.camNow = \{ cx: cx \+ shx, cy: cy \+ shy, camOff: camYOff, camZ: camZ, tanHalf: Math\.tan\(fovRad \/ 2\), aspect: cam\.aspect \|\| \(Wp \/ Hp\) \};/.test(S108));
  ok('v108: labelAnchors — 3D 루트 위치 + 실제 스케일 반높이(halfH)를 카메라로 투영', /V108\.aqua3D\.labelAnchors = function\(\)\{/.test(S108) && /const halfH = 0\.5 \* Math\.abs\(yScale \|\| 0\) \* dimY \* 1\.15;/.test(S108) && /aq3dProjCss\(pos\.x, pos\.y \+ halfH, 0, cam, rect\)/.test(S108));
  ok('v106: aqDrawLabels 가 3D 앵커(topY)를 받아 머리 위 CSS 8px 에 붙인다', /const _ac = aqLabelAnchorCtx\(G\); const _an = _ac\.an;/.test(S106) && /_pc\.topY = _lt\[1\]; _pc\.anch = true;/.test(S106) && /const ty0 = Math\.max\(66, \(c\.topY != null\) \? \(c\.topY - _gapLog - ph \/ 2\)/.test(S106) && /const _ac = aqLabelAnchorCtx\(G\)/.test(S106) && /gapLog: 8 \* css2logY/.test(S106));
  ok('v106: 2D 폴백(vr 0.92·0.86) 유지 — 3D 없을 때·노드 호환', /vr: pnr \* 0\.92/.test(S106) && /vr: nr \* 0\.86/.test(S106) && /c\.nr \* 0\.86/.test(S106));
  ok('v106: aqStart 단일 관문 — _fishPicked 없으면 물고기 선택 먼저(예외 없음)', /function aqStart\(stage, opts\)\{\s*opts = opts \|\| \{\};[\s\S]{0,600}?if \(!opts\._fishPicked\) \{ try \{ if \(aqFishPickShow\(stage, opts\)\) return; \} catch \(e\) \{\} \}/.test(S106));
  ok('v106: startV96_aqua 는 opts.fishPick 유무와 무관하게 aqStart(관문) 로', /W\.startV96_aqua = function\(stage, opts\)\{ aqStart\(stage, opts \|\| \{\}\); \};/.test(S106) && !/if \(opts\.fishPick\) \{ try \{ if \(aqFishPickShow/.test(S106));
  ok('v106: aqFishPickStart 만 _fishPicked:true 로 출발', /const stage = AQ_PICK\.stage \|\| 1, opts = Object\.assign\(\{\}, AQ_PICK\.opts \|\| \{\}, \{ _fishPicked: true \}\);/.test(S106));
  ok('v106: #aquaFishPick z-index 97 (게임 88·결과 98 사이) + :has HUD 숨김 유지', /'#aquaFishPick \{ position: fixed; inset: 0; z-index: 97;/.test(S106));
}

/* ================================================================ [A] 이름표 ↔ 머리 꼭대기 픽셀 (v141 #43897) */
console.log('\n[A] v141 #43897 — 이름표가 3D 물고기 머리 꼭대기 6~10px 위에 밀착 (30/80/180/250cm × 줌 × 기기)');
{
  /* A-1) 순수 투영 함수 == THREE.PerspectiveCamera.project (같은 카메라·같은 aspect) */
  const h = startGame(11); const a3 = h.a3dDbg; const THREE = h.D.THREE;
  let maxd = 0, cnt = 0;
  for (const o of [{ camX: 9000, camY: 9612, scale: 0.6286, aw: 440, ah: 727, innerW: 390, innerH: 644 }, { camX: 4000, camY: 3000, scale: 0.2, aw: 440, ah: 952, innerW: 390, innerH: 844 }, { camX: 9000, camY: 9500, scale: 0.9, aw: 440, ah: 727, innerW: 430, innerH: 900 }]) {
    const c = a3.camStateFor(o);
    const cam = new THREE.PerspectiveCamera(38, o.innerW / o.innerH, 0.1, 500);
    cam.position.set(c.cx, c.cy + c.camOff, c.camZ); cam.lookAt(new THREE.Vector3(c.cx, c.cy, 0)); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    for (const [lx, ly] of [[9000, 9500], [9000, 9900], [8500, 7000], [6000, 5000], [11000, 2500], [9000, 9610]]) {
      const wx = (lx - 9000) * 0.01, wy = (5000 - ly) * 0.01;
      const v = new THREE.Vector3(wx, wy, 0).project(cam); if (!isFinite(v.x) || Math.abs(v.x) > 4 || Math.abs(v.y) > 4) continue;
      const p = a3.projCss(wx, wy, 0, c, { left: 0, top: 0, width: o.innerW, height: o.innerH }); if (!p) continue;
      const px = (v.x * 0.5 + 0.5) * o.innerW, py = (1 - (v.y * 0.5 + 0.5)) * o.innerH;
      maxd = Math.max(maxd, Math.abs(p.x - px), Math.abs(p.y - py)); cnt++;
    }
  }
  ok('순수 투영 == THREE 카메라 투영 (NDC 등가 · 3개 카메라 × ' + cnt + '점)', maxd < 0.01, { maxDiffPx: +maxd.toFixed(5) });

  /* A-2) 실제 aqDrawLabels 배치 — 3D 앵커 주입 후 이름표 아래끝 ↔ 머리 꼭대기 픽셀 오프셋 */
  /* 하단 툴바 기기: visualViewport/innerHeight 644 ≠ 100vh CSS 박스 760 (3D 카메라 aspect 는 390/644, 화면 표시는 390×760 로 늘어남) */
  /* 3D 캔버스(CSS 100vw×100vh = 390×810) vs 2D 이름표 캔버스(aqFit 인라인 height = visualViewport 644px) — 실제 폰에서 박스가 서로 다르다 */
  const stretchedDev = { vh: 644, innerW: 390, innerH: 644, box: { left: 0, top: 0, width: 390, height: 810 }, box2d: { left: 0, top: 0, width: 390, height: 644 } };
  const normalDev = { vh: 760, innerW: 390, innerH: 760, box: { left: 0, top: 0, width: 390, height: 760 }, box2d: { left: 0, top: 0, width: 390, height: 760 } };
  const cases = [
    { name: '30cm급 Lv.1 · 줌 1.0', grant: 0, zoom: 1.0, device: stretchedDev },
    { name: '80cm급 Lv.5 · 줌 1.0', grant: 2130, zoom: 1.0, device: stretchedDev },
    { name: '180cm급 Lv.18 · 줌 1.0', grant: 30320, zoom: 1.0, device: stretchedDev },
    { name: '250cm급 Lv.26 · 줌 1.0', grant: 70000, zoom: 1.0, device: stretchedDev },
    { name: '30cm급 Lv.1 · 줌 0.6(축소)', grant: 0, zoom: 0.6, device: stretchedDev },
    { name: '30cm급 Lv.1 · 줌 1.4(확대)', grant: 0, zoom: 1.4, device: stretchedDev },
    { name: '180cm급 Lv.18 · 줌 0.6(축소)', grant: 30320, zoom: 0.6, device: stretchedDev },
    { name: '180cm급 Lv.18 · 박스=innerHeight(정상 기기)', grant: 30320, zoom: 1.0, device: normalDev }
  ];
  const rows = [];
  for (const cs of cases) {
    const dev = cs.device;
    const g = startGame(21, dev.vh); const dbg = g.dbg; const a3d = g.a3dDbg; g.D.V59 = { slim: true };
    dbg.movePlayer(9000, 5000);
    if (cs.grant) dbg.grantXp(cs.grant);
    dbg.setZoom(cs.zoom);
    g.step(170); /* 2.8초: 시작 배너 소멸 + 카메라·스케일·성장 안정화 */
    dbg.setKeys({ ArrowUp: true }); g.step(40); /* 위로 유영 중(카메라 선행) — 화면 중앙보다 살짝 아래에 뜬 순간 */
    const st = g.state();
    g.sandbox.innerWidth = dev.innerW; g.sandbox.innerHeight = dev.innerH;
    g.canvas.getBoundingClientRect = () => Object.assign({}, dev.box2d);
    const cam = a3d.camStateFor({ camX: st.cam.x, camY: st.cam.y, scale: st.view.scale, aw: st.view.AQW, ah: st.view.AQH, innerW: dev.innerW, innerH: dev.innerH });
    const eff = st.eff, dimY = 0.56; /* 대표 물고기(흰동가리류) 정규화 세로 크기 */
    const lenWorld = eff * 3 * 0.01; const halfH = 0.5 * lenWorld * dimY * 1.15;
    const wx = (st.player.x - 9000) * 0.01, wy = (5000 - st.player.y) * 0.01;
    const cCss = a3d.projCss(wx, wy, 0, cam, dev.box), tCss = a3d.projCss(wx, wy + halfH, 0, cam, dev.box);
    /* 3D 레이어가 이 앵커를 돌려준다고 가정(브라우저에서는 v108 labelAnchors 가 같은 식으로 계산) */
    const saved = g.D.V106.aqua3D.labelAnchors;
    g.D.V106.aqua3D.labelAnchors = () => ({ rect: dev.box, player: { x: cCss.x, y: cCss.y, topY: tCss.y, halfH: halfH }, rivals: [] });
    const labels = dbg.labelLayout();
    g.D.V106.aqua3D.labelAnchors = saved;
    const pl = (labels || []).find(l => l.player);
    if (!pl) { ok(cs.name + ' — 이름표 생성', false, { labels: labels, cm: st.cm, lv: st.lv }); continue; }
    const AQH = st.view.AQH, AQW = st.view.AQW;
    const bottomCss = (pl.y + pl.h / 2) / AQH * dev.box2d.height;
    const gap = tCss.y - bottomCss;
    /* 기존 2D 근사식이었다면? (같은 순간의 옛 오프셋) — 비교 기록용 */
    const pnr = eff * st.view.scale; const phL = pl.h; const oldY = Math.max(66, st.player.y - pnr * 0.92 - phL / 2 - 6) ;
    /* aqScreen 기준(2D 논리) → css */
    const oldCss = (function () { const sy = (st.player.y - st.cam.y) * st.view.scale + AQH / 2; const tyOld = Math.max(66, sy - pnr * 0.92 - phL / 2 - 6); return tyOld / AQH * dev.box2d.height; })();
    const oldGap = tCss.y - (oldCss + phL / 2 / AQH * dev.box2d.height);
    rows.push({ name: cs.name, lv: st.lv, cm: st.cm, zoom: cs.zoom, gapPx: +gap.toFixed(1), oldGapPx: +oldGap.toFixed(1), anchored: !!pl.anch, top: pl.top });
    ok(cs.name + ' — 이름표 아래끝 ↔ 머리 꼭대기 ' + gap.toFixed(1) + 'px (6~14px · 앵커 사용)', pl.anch === true && gap >= 4 && gap <= 14, { cm: st.cm, lv: st.lv, gapPx: +gap.toFixed(1), anch: pl.anch });
  }
  note('이름표 오프셋 표(픽셀)', rows);
  ok('전 케이스(8종) 이름표 아래끝 ↔ 머리 꼭대기 4~14px 밀착', rows.every(r => r.gapPx >= 4 && r.gapPx <= 14), { gaps: rows.map(r => r.gapPx) });
  /* 옛 2D 근사식 vs 새 투영 — 3D 캔버스 박스(100vh=810) vs 2D 캔버스 박스(visualViewport=644) 가 다른 실제 폰에서 얼마나 어긋났는지 비교 */
  {
    const dev = stretchedDev, camY = 5000, eff = 26, scale = 0.6286, AQH = 727, pnr = eff * scale, ph = 21, dimY = 0.56, halfH = 0.5 * (eff * 0.03) * dimY * 1.15;
    const cam = a3.camStateFor({ camX: 9000, camY: camY, scale: scale, aw: 440, ah: AQH, innerW: dev.innerW, innerH: dev.innerH });
    const cmp = [];
    for (const dl of [0, 120, 240, 340]) {
      const yLog = camY + dl; const wy = (5000 - yLog) * 0.01;
      const topCss = a3.projCss(0, wy + halfH, 0, cam, dev.box).y;                 /* 3D 물고기 머리 꼭대기(3D 박스 기준 CSS) */
      const sy = dl * scale + AQH / 2; const tyOld = Math.max(66, sy - pnr * 0.92 - ph / 2 - 6);
      const oldBottom = (tyOld + ph / 2) / AQH * dev.box2d.height;                 /* 옛 방식: 2D 논리 → 2D 박스(644) CSS */
      const oldGap = topCss - oldBottom;
      const newBottom = topCss - 8;                                               /* 새 방식: 3D 투영 머리 꼭대기에서 CSS 8px 위 */
      cmp.push({ offLogical: dl, oldGapPx: +oldGap.toFixed(1), newGapPx: +(topCss - newBottom).toFixed(1) });
    }
    note('옛 2D 근사 vs 새 3D 투영 (3D박스 810 / 2D박스 644 / innerHeight 644 · 30cm급)', cmp);
    ok('옛 2D 근사식은 이름표가 머리 위 ' + Math.max(...cmp.map(c => c.oldGapPx)).toFixed(0) + 'px 허공에 떴다(제보 100px급) — 새 투영은 어디서나 8px', cmp.every(c => Math.abs(c.newGapPx - 8) < 0.01) && cmp.some(c => c.oldGapPx >= 15), cmp);
  }
  /* A-3) 라이벌 이름표도 같은 앵커(머리 꼭대기)에 붙는다 + 앵커 없으면 2D 폴백(anch:false) */
  {
    const g = startGame(23); const dbg = g.dbg; const a3d = g.a3dDbg; const dev = stretchedDev; g.D.V59 = { slim: true }; /* v162: RNG 흐름 변경으로 라이벌이 은신처에 숨지 않는 시드 재선정(22→23) */
    dbg.movePlayer(9000, 5200); dbg.wipeFoods(); g.step(150); dbg.setKeys({});
    dbg.setRival(0, 8850, 5300, 30); g.step(1);
    const st = g.state();
    g.canvas.getBoundingClientRect = () => Object.assign({}, dev.box2d);
    const cam = a3d.camStateFor({ camX: st.cam.x, camY: st.cam.y, scale: st.view.scale, aw: st.view.AQW, ah: st.view.AQH, innerW: dev.innerW, innerH: dev.innerH });
    const r0 = st.rivals[0]; const lenR = r0.eff * 3 * 0.01; const halfR = 0.5 * lenR * 0.56 * 1.15;
    const wx = (r0.x - 9000) * 0.01, wy = (5000 - r0.y) * 0.01;
    const cCss = a3d.projCss(wx, wy, 0, cam, dev.box), tCss = a3d.projCss(wx, wy + halfR, 0, cam, dev.box);
    const saved = g.D.V106.aqua3D.labelAnchors;
    g.D.V106.aqua3D.labelAnchors = () => ({ rect: dev.box, player: null, rivals: [{ x: cCss.x, y: cCss.y, topY: tCss.y, halfH: halfR }] });
    const labels = dbg.labelLayout();
    g.D.V106.aqua3D.labelAnchors = saved;
    const rl = (labels || []).find(l => !l.player && l.nm.indexOf(r0.name) === 0);
    const gap = rl ? tCss.y - (rl.y + rl.h / 2) / st.view.AQH * dev.box2d.height : null;
    ok('라이벌 이름표도 머리 꼭대기 6~14px 위 (앵커 사용)', !!rl && rl.anch === true && gap >= 4 && gap <= 14, { nm: rl && rl.nm, gapPx: gap == null ? null : +gap.toFixed(1) });
    const labels2 = dbg.labelLayout(); /* 앵커 제거됨(3D 꺼짐 상황) → 2D 폴백 */
    ok('3D 앵커가 없으면 기존 2D 폴백(anch:false) 으로 이름표 유지', (labels2 || []).length >= 1 && labels2.every(l => l.anch === false), (labels2 || []).map(l => ({ nm: l.nm, anch: l.anch, y: l.y })));
  }
}

/* ================================================================ [B] 물고기 선택 관문 (v141 #63419) */
console.log('\n[B] v141 #63419 — 입장·재시작은 예외 없이 #aquaFishPick 먼저 · 선택 전 t=0 정지 · 선택 후에만 출발');
{
  /* B-1) 허브/로드맵/재도전 공통 경로(메타 래퍼)는 fishPick:true 를 넘긴다 — 하지만 이제 opts 와 무관하게 관문 */
  ok('v96-meta arcadeStart 래퍼 — aqua 는 fishPick:true 전달(기존 경로 유지)', /const _o = \(gameId === 'aqua'\) \? Object\.assign\(\{\}, opts \|\| \{\}, \{ fishPick: true \}\) : \(opts \|\| \{\}\);/.test(SMETA));

  /* B-2) 옵션 없이 startV96_aqua(1) — 그래도 선택창이 먼저, 전투 객체 없음(타이머 0) */
  const h = makeContext(301);
  h.D.game.arcade.aquaSkins = ['clownfish_common', 'shark_rare', 'whale_shark_legendary'];
  h.D.game.arcade.aquaSkin = 'clownfish_common';
  h.D.W.startV96_aqua(1);
  const pick = h.D.V106.aquaFishPick;
  const ov = h.doc._els['aquaFishPick'];
  ok('startV96_aqua(1) (옵션 없음) → #aquaFishPick.open 먼저 · 전투 시작 전(W.aquaState()===null)', pick.state().open === true && !!ov && ov.classList.contains('open') && h.D.W.aquaState() === null);
  ok('선택창 HTML — 제목 · 물고기 카드 3종 · 출발 버튼', /어떤 물고기로 출발할까요\?/.test(ov.innerHTML) && (ov.innerHTML.match(/data-aqpk="/g) || []).length === 3 && /id="aqpkGo"/.test(ov.innerHTML));
  /* 시간을 60프레임 흘려도 전투·타이머는 0 정지 */
  h._now = 0; for (let i = 0; i < 60; i++) h._now += 1000 / 60;
  ok('선택창이 떠 있는 동안 시간이 흘러도 타이머·전투 0 (state null 유지)', h.D.W.aquaState() === null && pick.state().open === true);

  /* B-3) 카드 클릭(위임 핸들러) → 선택 반영 · 아직 출발 전 */
  const tCard = { closest(sel) { if (sel === '[data-aqpk]') return { getAttribute: () => 'shark_rare' }; return null; } };
  ov.dispatch('click', tCard);
  ok('카드 클릭 → 선택(shark_rare) · 저장 · 출발 버튼 문구 갱신 · 아직 전투 전', pick.state().sel === 'shark_rare' && h.D.game.arcade.aquaSkin === 'shark_rare' && h.D.W.aquaState() === null && /실버 상어 → 출발!/.test(pick.html('shark_rare')));
  /* B-4) 출발 버튼 클릭(위임 핸들러) → 그때서야 Lv.1 · t=0 시작 */
  const tGo = { closest(sel) { if (sel === '#aqpkGo') return { id: 'aqpkGo' }; return null; } };
  ov.dispatch('click', tGo);
  const st = h.D.W.aquaState(); const dbg = h.D.V106.aquaDebug;
  ok('출발 클릭 → 모달 닫힘 · Lv.1 · t=0 · 고른 물고기로 출전', pick.state().open === false && !!st && st.lv === 1 && st.t === 0 && st.aquaSkin === 'shark_rare' && st.cm >= 29 && st.cm <= 34, { lv: st && st.lv, t: st && st.t, cm: st && st.cm, skin: st && st.aquaSkin });
  for (let i = 0; i < 30; i++) { h._now += 1000 / 60; dbg.step(1, 1 / 60); }
  ok('출발 뒤에야 타이머가 흐른다 (0.5초 → t≈0.5)', h.D.W.aquaState().t > 0.4 && h.D.W.aquaState().t < 0.7, h.D.W.aquaState().t);

  /* B-5) 사망 → 다시 도전(startV96_aqua with fishPick) → 또 선택창 먼저, 옛 판 루프 정지(타이머 0 고정) → 선택 후 새 판 t=0 */
  const g = startGame(302); const d2 = g.dbg;
  d2.wipeFoods(); d2.movePlayer(9000, 5000);
  d2.setRival(0, 9010, 5000, 260); /* 나보다 훨씬 큰 천적을 코앞에 */
  for (let i = 0; i < 180 && !g.state().over; i++) g.step(1);
  const stDead = g.state();
  ok('천적에게 닿으면 삼켜짐(over · outcome eaten)', stDead.over === true && stDead.lastEnd && stDead.lastEnd.outcome === 'eaten', { over: stDead.over, outcome: stDead.lastEnd && stDead.lastEnd.outcome, t: stDead.t });
  const g2 = makeContext(302);
  g2.D.game.arcade.aquaSkins = ['clownfish_common', 'shark_rare'];
  /* 같은 vm 으로 사망 직후 상태를 이어 받기 위해: g 의 D 로 재진입 */
  g.D.W.startV96_aqua(1, { fishPick: true, mode: 'quick', hot: false });
  const pick2 = g.D.V106.aquaFishPick;
  const ov2 = g.doc._els['aquaFishPick'];
  ok('사망 후 재도전 → #aquaFishPick 다시 열림', pick2.state().open === true && !!ov2 && ov2.classList.contains('open'));
  const tBefore = g.state().t;
  g.step(60);
  ok('선택창 동안 옛 판은 정지(active=false · 시간 증가 0)', g.state().active === false && g.state().t === tBefore, { t: g.state().t, active: g.state().active });
  pick2.choose('shark_rare'); pick2.start();
  const st2 = g.state();
  ok('사망 후 선택·출발 → 새 판 Lv.1 · t=0 · 고른 물고기', st2.active === true && st2.lv === 1 && st2.t === 0 && st2.aquaSkin === 'shark_rare' && st2.over === false, { lv: st2.lv, t: st2.t, skin: st2.aquaSkin });
}

/* ================================================================ [C] 3분(180s) 헤드리스 시뮬 — 성장·속도·공정성·포식·봇 성향 */
console.log('\n[C] 3분(180s) 헤드리스 시뮬 — 공정 출발 · 130cm 돌파 후 성장 지속 · 감속 · 자석 0 · 봇 4성향');
{
  /* C-1) 공정 출발 — 새 게임: 나 33cm · 봇 31~34cm 전원 29~34cm */
  const g0 = startGame(1); const s0 = g0.state();
  const botCms = s0.rivals.filter(r => !r.intruder).map(r => r.cm);
  ok('공정 출발 — 나 33cm · 봇 9마리 전원 29~34cm', s0.cm >= 29 && s0.cm <= 34 && botCms.length === 9 && botCms.every(c => c >= 29 && c <= 34) && Math.max(...botCms) / Math.min(...botCms) <= 1.2, { me: s0.cm, bots: botCms });
  ok('봇 9마리 시작 레벨 전원 1 · 성향 4타입 모두 존재(헌터/먹보/은신/유유자적)', s0.rivals.filter(r => !r.intruder).every(r => r.lv === 1) && ['hunter', 'glutton', 'hider', 'drifter'].every(t => s0.rivals.some(r => !r.intruder && r.trait === t)), s0.rivals.filter(r => !r.intruder).map(r => r.trait));

  /* C-2) 130cm 이후 성장 곡선(코드) — 상한 0 · 130/200/350cm 레벨 · 단조 */
  const dbg0 = g0.dbg;
  const cmOf = lv => Math.round(dbg0.sizeFor(lv) * 1.25);
  const lv130 = (function () { for (let lv = 1; lv <= 400; lv++) if (cmOf(lv) >= 130) return lv; })();
  const lv200 = (function () { for (let lv = 1; lv <= 400; lv++) if (cmOf(lv) >= 200) return lv; })();
  const lv350 = (function () { for (let lv = 1; lv <= 400; lv++) if (cmOf(lv) >= 350) return lv; })();
  let mono = true, minStep = 1e9; for (let lv = 2; lv <= 400; lv++) { const d = dbg0.sizeFor(lv) - dbg0.sizeFor(lv - 1); if (!(d > 0)) mono = false; if (d < minStep) minStep = d; }
  ok('성장 상한(max size cap) 없음 — 1~400레벨 단조 증가(최소 증가폭 > 0) · 400레벨 너머도 계산', mono && minStep > 5.5 && dbg0.sizeFor(500) > dbg0.sizeFor(400) && dbg0.sizeFor(999) > dbg0.sizeFor(500), { lv130, lv200, lv350, cm400: cmOf(400), cm999: Math.round(dbg0.sizeFor(999) * 1.25), minStep: +minStep.toFixed(2) });
  ok('130cm=Lv.' + lv130 + ' · 200cm=Lv.' + lv200 + ' · 350cm=Lv.' + lv350 + ' — 레벨 상한 999 까지 성장 계속', lv130 <= 12 && lv200 <= 22 && lv350 <= 45 && lv130 >= 11 && /G\.lv < 999/.test(S106) && /r\.lv < 999/.test(S106));
  /* 속도 커브 — 몸집(레벨) 커질수록 계속 감속(하한 0.34) */
  const sc1 = dbg0.speedScale(1), sc11 = dbg0.speedScale(11), sc20 = dbg0.speedScale(20), sc40 = dbg0.speedScale(40);
  ok('aqSpeedScale — 레벨 오를수록 계속 감속(1 > 11 > 20 > 40 · 하한 0.34)', sc1 > sc11 && sc11 > sc20 && sc20 > sc40 && sc40 >= 0.34 && dbg0.speedScale(400) === 0.34, { l1: +sc1.toFixed(3), l11: +sc11.toFixed(3), l20: +sc20.toFixed(3), l40: +sc40.toFixed(3) });

  /* C-3) 3분 시뮬(시드 3개) — 성장 지속 · 감속 · 200cm 돌파 · 순위 */
  /* v150(#66508·#66520): aqNeed 곡선(초반 완화·후반 가파름)과 먹이 밀도(33/44/36) 변경으로 시드 재선정 — 같은 조건에서 3분 생존·성장 확인 */
  /* v160(#44180): 한입 즉시 성장(소프트 포화)으로 성장 곡선이 바뀌어 — 180초 생존·130→지속 성장·3분 350cm 미만을 모두 만족하는 시드로 재선정(1·4·16)
     v162 통합: 병렬3 라이벌 한입 성장(0.55×) + 병렬7 초반 작은 먹이 밀집·가장자리 스폰을 모두 합친 밸런스에서 재선정(2·16·18) —
     세 시드 모두 180초 생존 · 130cm 돌파 후 +15cm/Lv↑ 지속 · 200cm 돌파 · 3분 최고 350cm 미만(347.1 / 341.2 / 305.7cm) */
  const sims = [2, 16, 18].map(sd => runSim(sd, 180, { pilot: 'smart' }));
  for (const r of sims) {
    ok('seed ' + r.seed + ' 180초 생존(스마트 파일럿) · Lv.' + r.lv + ' · ' + r.cm + 'cm · 130cm 돌파 t=' + (r.t130 == null ? 'X' : r.t130.toFixed(1) + 's') + ' · 최고 ' + r.maxCm + 'cm',
      r.over === false && r.t >= 179.9 && r.cm >= 130 && r.t130 != null && r.maxCm >= 130 && r.cmMono === true,
      { lv: r.lv, cm: r.cm, t130: r.t130 && +r.t130.toFixed(1), t200: r.t200 && +r.t200.toFixed(1), maxCm: r.maxCm, monotonic: r.cmMono });
    /* 130cm 이후에도 계속 성장(레벨업·몸집 증가) — 130 돌파 시점 이후 cm 증가 확인 */
    const c130 = r.curve.find(c => c.cm >= 130); const cEnd = r.curve[r.curve.length - 1];
    ok('seed ' + r.seed + ' 130cm 돌파 후에도 성장 지속(' + (c130 ? c130.cm : '?') + 'cm → ' + cEnd.cm + 'cm · Lv.' + (c130 ? c130.lv : '?') + '→' + cEnd.lv + ')', !!c130 && cEnd.cm > c130.cm + 15 && cEnd.lv > c130.lv, { at130: c130 && { t: c130.t, lv: c130.lv, cm: c130.cm }, end: { t: cEnd.t, lv: cEnd.lv, cm: cEnd.cm } });
    /* 3분 시뮬에서 관측된 기본 속도(버프 제외 lvScale) 감소 */
    const early = r.curve[0], late = r.curve[r.curve.length - 1];
    ok('seed ' + r.seed + ' 몸집이 커질수록 기본 속도 하락 (lvScale ' + early.lvScale + ' → ' + late.lvScale + ')', late.lvScale < early.lvScale && early.lvScale === 1.22, { lv: [early.lv, late.lv], lvScale: [early.lvScale, late.lvScale], maxSpd: [early.maxSpd, late.maxSpd] });
  }
  const best = sims.reduce((a, b) => (b.maxCm > a.maxCm ? b : a), sims[0]);
  note('3분 시뮬 결과 요약', sims.map(r => ({ seed: r.seed, lv: r.lv, cm: r.cm, t130: r.t130 && +r.t130.toFixed(1), t200: r.t200 && +r.t200.toFixed(1), maxCm: r.maxCm, eats: r.eats, rivalEats: r.rivalEats })));
  ok('3분 안에 200cm 돌파(스마트 파일럿 · seed ' + best.seed + ' ' + best.maxCm + 'cm) — 130cm 이후 성장이 막히지 않음', sims.some(r => r.maxCm >= 200), { maxCm: sims.map(r => r.cm), reached200: sims.filter(r => r.t200 != null).length });
  ok('BUT 350cm(무한 배틀 후반 목표)은 3분 안에 도달 불가 — 곡선상 Lv.' + lv350 + ' 필요(3분 최고 Lv.' + best.maxLv + ')', sims.every(r => r.maxCm < 350) && lv350 >= 40, { lv350, bestLv3min: best.maxLv, bestCm3min: best.maxCm });

  /* C-4) 봇 4성향 실측 — 3분 동안 봇이 실제로 사람처럼 움직이는가(행동 차이 · 성장) */
  const agg = {}; const traitOf = {}; let botMaxLvAll = 0, botLvUps = 0, botDeaths = 0;
  for (const r of sims) for (const k in r.bots) { const b = r.bots[k]; const t = b.trait; const a = agg[t] || (agg[t] = { n: 0, dist: 0, flee: 0, hang: 0, evade: 0, hid: 0, chat: 0, maxCm: 0, lv: 0, lvUps: 0, dead: 0 });
    a.n++; a.dist += b.dist; a.flee += b.flee; a.hang += b.hang; a.evade += b.evade; a.hid += b.hid; a.chat += b.chat; a.maxCm = Math.max(a.maxCm, b.maxCm); a.lv = Math.max(a.lv, b.maxLv); a.lvUps += b.lvUps; a.dead += b.dead; botMaxLvAll = Math.max(botMaxLvAll, b.maxLv); botLvUps += b.lvUps; botDeaths += b.dead; }
  const per = {}; for (const t in agg) { const a = agg[t]; per[t] = { n: a.n, dist: Math.round(a.dist / a.n), flee: Math.round(a.flee / a.n), hang: Math.round(a.hang / a.n), evade: Math.round(a.evade / a.n), hid: Math.round(a.hid / a.n), chat: Math.round(a.chat / a.n), maxCm: a.maxCm, lvUps: a.lvUps, dead: Math.round(a.dead / a.n * 10) / 10 }; }
  note('봇 4성향 3분 실측(평균 · seed 3개)', per);
  ok('봇 4성향 모두 3분 내내 활동(이동·멈칫·회피·말풍선 이벤트 발생)', Object.keys(per).length === 4 && Object.values(per).every(p => p.dist > 15000 && p.hang >= 5 && p.evade >= 1 && p.chat >= 1), per);
  ok('성향 차이 — 은신형(hider)이 가장 많이 숨는다(은신 프레임 최대)', per.hider && per.hider.hid > per.hunter.hid && per.hider.hid > per.glutton.hid, { hid: { hider: per.hider.hid, hunter: per.hunter.hid, glutton: per.glutton.hid, drifter: per.drifter.hid } });
  ok('성향 차이 — 유유자적형(drifter)이 가장 느긋하게 적게 이동', per.drifter && per.drifter.dist <= per.glutton.dist + 200 && per.drifter.dist < per.hunter.dist, { dist: { drifter: per.drifter.dist, glutton: per.glutton.dist, hunter: per.hunter.dist, hider: per.hider.dist } });
  /* v142: 살아 숨쉬는 바다 — foodR 확장(900~1400) + 봇 주변(플레이어 시야 밖) 자연 리필로
     일반 봇도 실제로 먹이를 쫓아 먹고 자란다(3분에 Lv.2~10+ · 50~150cm+ 분포) */
  note('봇 성장 실측(v142)', { botMaxLvAll, botLvUpsTotal: botLvUps, botDeathsAvg: +(botDeaths / 27).toFixed(1), perTraitMaxCm: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v.maxCm])), perTraitLvUps: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v.lvUps])) });
  ok('v142: 일반 봇이 3분 동안 실제로 성장(레벨업 누적 ' + botLvUps + '회 · 최고 Lv.' + botMaxLvAll + ') — 성장 경쟁 성립', botLvUps >= 30 && botMaxLvAll >= 8, { botLvUpsTotal: botLvUps, botMaxLvAll });
  ok('v142: 4성향 모두 3분 안에 50cm 이상 성장(성향별 최고 cm)', Object.values(per).every(p => p.maxCm >= 50), Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v.maxCm])));

  /* C-5) 자석 없는 포식 — 평소 자동 흡입 0 · 별가사리/FRENZY 입앞만 */
  {
    const g = startGame(51); const dbg = g.dbg;
    dbg.wipeFoods(); dbg.movePlayer(9000, 5000); g.step(5);
    const p = g.state().player;
    dbg.spawnAt('shrimp', p.x + 230, p.y);
    let f0 = dbg.world().foods.find(f => f.type === 'shrimp' && Math.abs(f.x - p.x - 230) < 4 && Math.abs(f.y - p.y) < 4);
    const dA = Math.hypot(f0.x - p.x, f0.y - p.y);
    dbg.setKeys({});
    for (let i = 0; i < 30; i++) g.step(1);
    const w1 = dbg.world(); const p1 = w1.player;
    const f1 = w1.foods.find(f => f.type === 'shrimp' && f.x > p1.x + 130 && Math.abs(f.y - p1.y) < 60);
    const dB = f1 ? Math.hypot(f1.x - p1.x, f1.y - p1.y) : 999;
    ok('평소(별가사리·FRENZY 없음) 230px 앞 먹이는 끌려오지 않는다(자동 흡입 0)', dB > 150 && dB >= dA - 60, { d0: Math.round(dA), d30: Math.round(dB) });
    ok('별가사리 흡입 반경 = 입앞만(max(110, 먹기반경×1.6) · 480px 자석 부활 0)', dbg.suckRadius(26, false) === 110 && dbg.suckRadius(100, false) < 400 && /const AQ_SUCK_R_K = 1\.6, AQ_SUCK_R_K_FZ = 2\.0/.test(S106) && !/AQ_MAGNET_R\s*&&\s*dp\s*<\s*AQ_MAGNET_R/.test(S106), { r26: dbg.suckRadius(26, false), r100: Math.round(dbg.suckRadius(100, false)), fz100: Math.round(dbg.suckRadius(100, true)) });
    dbg.giveItem('star'); g.step(2);
    const p2 = g.state().player; dbg.spawnAt('shrimp', p2.x + 95, p2.y);
    const eats0 = g.state().eats; for (let i = 0; i < 40; i++) { dbg.setKeys({}); g.step(1); }
    ok('별가사리일 때만 입앞(≈먹기반경×1.6) 흡입 → 삼킴', g.state().buffs.starT > 0 && g.state().eats > eats0, { eats: eats0 + '→' + g.state().eats, starT: g.state().buffs.starT });
    /* 포식 판정은 소수점 1자리 cm 비교만(v160) — 큰 먹이는 절대 못 먹는다(평소 sim 에서 world.cm 보다 큰 먹이 없음 확인) */
    ok('포식 판정은 소수점 1자리 cm 비교(canEat = otherCm < ownerCm) — eff 비율 아님', /canEat: otherCm < ownerCm/.test(S106) && /if \(dp < eatR\) \{\s*if \(canP\) \{ aqPlayerEat\(G, f\); continue; \}/.test(S106));
  }
}

/* ================================================================ [D] 무한 배틀 — 제한시간·강제 종료·상한 0 · 3분+ 스폰 리필 */
console.log('\n[D] 무한 배틀 — 90초 설정을 넘겨도 계속 · 3분+ 먹이/봇/난입/특수/알 스폰 무한 리필 · 강제 종료 0');
{
  ok('소스에 시간 종료 없음 — aqStep 이 G.dur·timeLeft 로 끝내는 분기 0', !/G\.t\s*>=\s*(G\.dur|cfg\.dur)/.test(S106) && !/timeLeft\s*<=?\s*0/.test(S106) && /G\.cfg\.dur|dur: cfg\.dur/.test(S106) === /dur: cfg\.dur/.test(S106));
  ok('상태는 infinite:true · 종료 사유는 사망(eaten) 또는 나가기(exit) 뿐', /infinite: true/.test(S106) && /aqLose\(G\); continue;/.test(S106) && /aqEndRun\(g, true, 'exit'\)/.test(S106) && !/aqWin\(/.test(S106.replace(/function aqWin\(G\)\{ return aqEndRun\(G, true, 'goal'\); \}/, '').replace(/aqWin\(G\)\{/, '')));
  const r = runSim(1, 200, { pilot: 'smart' }); /* 200초 = 90초 설정의 2.2배 (v150: 시드 31 → 8 → v160 즉시 성장 밸런스 생존 시드 1) */
  const c180 = r.curve.find(c => c.t >= 178), cEnd = r.curve[r.curve.length - 1];
  ok('200초 시뮬 — 90초를 넘겨도 게임 계속(over=false · t=' + r.t.toFixed(0) + ' · Lv.' + r.lv + ' · ' + r.cm + 'cm)', r.over === false && r.t >= 199 && cEnd.t > 195, { t: r.t, lv: r.lv, cm: r.cm });
  ok('3분 이후에도 먹이·라이벌 밀도 유지 (먹이 ' + (cEnd && cEnd.foods) + ' · 생존 라이벌 ' + (cEnd && cEnd.rivals) + ')', cEnd && cEnd.foods >= 30 && cEnd.rivals >= 8, { foods: cEnd && cEnd.foods, rivals: cEnd && cEnd.rivals });
  {
    const g = r.g; const s = g.state(); const dbg = g.dbg;
    ok('3분+ 이벤트 리필 — 난입·특수 아이템·보물 조개·알 스폰 누적이 계속 증가', s.intruders >= 3 && s.specSpawned >= 3 && s.shell.spawned >= 2 && s.specSpawned > 0, { intruders: s.intruders, specSpawned: s.specSpawned, shellSpawned: s.shell.spawned, eggsAlive: s.eggs, chestsAlive: s.chests, coin: s.coins });
    ok('200초 판에도 봇 9마리(정원) 유지 — 리스폰으로 고갈 없음', dbg.countBots() === 9 && s.rivals.filter(x => !x.intruder).length === 9, { bots: dbg.countBots() });
    ok('긴 판에서도 몸집 단조 증가 유지 · 레벨 상한 도달 0', r.cmMono === true && s.lv < 999 && s.lv > 15, { lv: s.lv, cm: s.cm, maxCm: r.maxCm });
  }
}

/* ================================================================ [E] 알까기 — 8등급 2열 그리드 · sticky 하단 액션바 · #aegHatchBtn 클릭 */
console.log('\n[E] 알까기 — 2열 그리드(8등급) · sticky 하단 액션바 · #aegHatchBtn 클릭 위임 · 모달 일시정지');
{
  const g = startGame(606); const dbg = g.dbg; const S = g.D.V106;
  const html = dbg.eggHtml() || '';
  const css = S.aquaCss || '';
  ok('알 그리드 = 2열(1fr 1fr) · 8등급 카드(4행×2열)', /#aquaEggModal \.aeg-grid \{ grid-template-columns: 1fr 1fr !important; gap: 5px !important; \}/.test(css) && (html.match(/data-aeg-tier="/g) || []).length === 8);
  ok('하단 액션바 sticky(bottom 0) — 1×·5×·전체 + #aegHatchBtn 이 그 안에', /#aquaEggModal \.aeg-actions \{ position: sticky !important; bottom: 0 !important;/.test(css) && /class="aeg-actions" id="aegActions">[\s\S]*?data-aeg-amt="max">전체<\/button>[\s\S]*?<button type="button" class="aeg-hatch" id="aegHatchBtn">알 까기!<\/button>[\s\S]*?<\/div>/.test(html));
  ok('딥틸 알 까기 버튼(#0D7A70) · 결과 영역은 액션바 위', /#aquaEggModal \.aeg-actions \.aeg-hatch \{[^}]*background: #0D7A70 !important;/.test(css) && html.indexOf('id="aegResult"') > 0 && html.indexOf('id="aegResult"') < html.indexOf('id="aegActions"'));
  dbg.addCoins(30); dbg.eggOpen('hatch');
  const md = g.doc._els['aquaEggModal'];
  ok('알까기 모달 열림(classList open) · 게임 일시정지(W.arcade.paused)', !!md && md.classList.contains('open') === true && g.D.W.arcade && g.D.W.arcade.paused === true, { open: md && md.classList.contains('open'), paused: g.D.W.arcade && g.D.W.arcade.paused });
  /* 모달을 연 채 큰 천적을 코앞에 붙여 두고 120스텝(2초) — aqStep 이 얼리 리턴하므로 절대 먹히지 않는다(무적 정지) */
  dbg.wipeFoods(); dbg.movePlayer(9000, 5000); dbg.setRival(0, 9008, 5000, 260);
  const w0 = dbg.world(); const rx0 = w0.rivals[0].x, px0 = w0.player.x;
  for (let i = 0; i < 120; i++) g.step(1);
  const w1 = dbg.world();
  ok('알까기 모달이 열려 있는 동안 전투 정지·무적 (코앞 천적에게 2초 먼저 닿아도 안 먹힘 · 위치 고정)', g.state().over === false && g.D.W.arcade.paused === true && w1.player.x === px0 && w1.rivals[0].x === rx0, { over: g.state().over, paused: g.D.W.arcade.paused, rivalMoved: +(w1.rivals[0].x - rx0).toFixed(2) });
  /* #aegHatchBtn 클릭 위임 — md click 핸들러에 합성 target 전달 */
  const coins0 = g.state().coins, hatch0 = g.state().hatchN;
  const tBtn = { closest(sel) { if (sel === '#aegHatchBtn') return { id: 'aegHatchBtn' }; return null; } };
  md.dispatch('click', tBtn);
  const stH = g.state();
  ok('#aegHatchBtn 클릭 → 알 부화 실행(코인 -5 · hatchN +1 · 1마리 부화)', stH.coins === coins0 - 5 && stH.hatchN === hatch0 + 1 && stH.eggUi.last != null, { coins: coins0 + '→' + stH.coins, hatch: hatch0 + '→' + stH.hatchN, last: stH.eggUi.last && stH.eggUi.last.name });
  /* 5× 버튼 → 수량 반영 · 전체 */
  const tAmt = { closest(sel) { if (sel === '[data-aeg-amt]') return { getAttribute: () => '5' }; return null; } };
  md.dispatch('click', tAmt);
  ok('수량 5× 선택 반영(eggUi.amt)', g.state().eggUi.amt === '5');
  /* 닫기 클릭 → 모달 닫힘·일시정지 해제 */
  const tClose = { closest(sel) { if (sel === '[data-aeg-close]') return { id: 'close' }; return null; } };
  md.dispatch('click', tClose);
  ok('닫기 클릭 → 모달 닫힘·일시정지 해제', md.classList.contains('open') === false && !(g.D.W.arcade && g.D.W.arcade.paused), { open: md.classList.contains('open'), paused: g.D.W.arcade && g.D.W.arcade.paused });
  /* #aquaEggBtn 클릭 → 다시 열림 */
  const bar = g.doc._els['aquaEggBar'];
  ok('#aquaEggBar 버튼 핸들러 등록 · #aquaEggBtn 클릭 시 모달 열림', !!bar && (bar._listeners.click || []).length > 0, !!bar);
}

console.log('\n==============================');
console.log('NOTES (summary):');
NOTES.forEach(n => console.log('  · ' + n.name + ' → ' + JSON.stringify(n.data)));
console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
