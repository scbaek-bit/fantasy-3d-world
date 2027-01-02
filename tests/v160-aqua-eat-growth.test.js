/* v160 병렬 8 — 『오션 먹방!』 즉시 성장(44180) · 크기 소수점 1자리(44178) · 못 먹는 검은/배경 물고기 정리 검증
   실행: node tests/v160-aqua-eat-growth.test.js   (브라우저 0 · Node vm + repo lib/three.min.js · 시드 결정적)
   검증:
     [0] 문법 — v106 · v108 · aqua-traits · arcade-ui
     [A] 한입 즉시 성장 — 물고기 1마리 먹을 때마다 cm 가 그 자리에서 +0.3~+0.8cm(종 비례) · eff(3D 몸집) 같은 프레임 증가 · 단조 증가
     [B] 성장 포화 곡선 — 100마리 연속 섭취 시 누적 한입 성장이 폭주하지 않는다(소프트 스케일) · 한입 성장은 계속 > 0
     [C] 소수점 1자리 표시 — 내/라이벌/친구 이름표 · 상단 HUD 칩 · 실시간 순위(보드·미니·1위 칩) · 결과 카드
     [D] AquaTraits enforceSize — 한입 성장분(eatEff)이 치어 크기 강제에 덮이지 않고 목표에 그대로 더해진다
     [E] 못 먹는 까만 물고기 정리 — AQ_FOOD_SKINS 에서 black_lion_fish · armored_catfish · humphead 제거(풀 길이 유지)
     [F] 원경 배경 분리 — 배경 크리처(z ≤ -5.8 · far:true · 물빛 반투명) · 군집 물고기 떼 z ≤ -8.8 · 작게 · 반투명
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const S106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
const S108 = fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8');
const SAT = fs.readFileSync(path.join(ROOT, 'js/petland-aqua-traits.js'), 'utf8');
const CSS144 = fs.readFileSync(path.join(ROOT, 'style-v144-aqua-traits.css'), 'utf8');
const CSS108 = fs.readFileSync(path.join(ROOT, 'style-v108.css'), 'utf8');
const SARC = fs.readFileSync(path.join(ROOT, 'js/petland-arcade-ui.js'), 'utf8');
const SDUN = fs.readFileSync(path.join(ROOT, 'js/petland-dungeon.js'), 'utf8');
const SWILD = fs.readFileSync(path.join(ROOT, 'js/petland-wild-v93.js'), 'utf8');
const SDATA = fs.readFileSync(path.join(ROOT, 'js/petland-data.js'), 'utf8');
const SMON = fs.readFileSync(path.join(ROOT, 'js/petland-v121-monsters.js'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ---------------- 최소 DOM (v144 하네스와 동일) ---------------- */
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
  /* opts.chick = true → 브라우저와 같은 순서: AquaTraits.enforceSize(치어 크기) → aqStep */
  h.step = (n, dt) => { const d = dt || 1 / 60; let r = null; for (let i = 0; i < (n || 1); i++) { h.sandbox._now += d * 1000; if (opts && opts.chick && h.AT) { try { h.AT.enforceSize(d, h.state()); } catch (e) {} } r = dbg.step(1, d); } return r; };
  h.state = () => h.D.W.aquaState();
  return h;
}

/* 스폰 보호가 끝날 때까지 빈 바다에서 대기 */
function waitProtect(h, maxFrames) {
  h.dbg.wipeFoods(); h.dbg.movePlayer(9000, 5000);
  for (let i = 0; i < (maxFrames || 200); i++) { h.step(1); h.dbg.wipeFoods(); const s = h.state(); if (s.protectT <= 0) return i + 1; }
  return -1;
}

console.log('\n[0] 문법');
{
  let okSyn = true, err = '';
  try { new vm.Script(S106); new vm.Script(S108); new vm.Script(SAT); if (typeof SARC !== 'undefined') new vm.Script(SARC); } catch (e) { okSyn = false; err = String(e && e.message || e); }
  ok('v106 · v108 · aqua-traits · arcade-ui 문법 오류 0', okSyn, err);
}

console.log('\n[A] 한입 즉시 성장 — 먹을 때마다 cm 소수점이 그 자리에서 오른다');
{
  const g = startGame(1601, null, { module: false });
  const dbg = g.dbg;
  waitProtect(g);
  const s0 = g.state();
  ok('출발 — Lv.1 · ' + s0.cm + 'cm(eff ' + s0.eff + ') · eatCm 0', s0.cm === 32.5 && s0.eatCm === 0 && s0.eff === 26, { cm: s0.cm, eff: s0.eff });
  const seq = [['shrimp', 0.30], ['clown', 0.35], ['blue_tang', 0.40], ['jelly', 0.45]];
  let prevCm = s0.cm, prevEff = s0.eff, allOk = true, rows = [];
  for (const [tp, want] of seq) {
    const p = g.state().player;
    dbg.spawnAt(tp, p.x + 3, p.y + 2);
    g.step(1); g.step(1); /* 먹은 프레임 + 성장 반영 프레임 */
    const s = g.state();
    const dCm = +(s.cm - prevCm).toFixed(1), dEff = +(s.eff - prevEff).toFixed(2);
    const okRow = Math.abs(dCm - want) < 0.11 && s.cm > prevCm && s.eff > prevEff && s.eatCm > 0;
    rows.push({ tp: tp, cm: s.cm, dCm: dCm, dEff: dEff, eatCm: s.eatCm });
    if (!okRow) allOk = false;
    prevCm = s.cm; prevEff = s.eff;
  }
  ok('한입마다 cm 즉시 증가 — 새우 +0.3 · 흰동가리 +0.35 · 파랑돔 +0.4 · 해파리 +0.45 (0.3~0.8cm 범위)', allOk, rows);
  const R = g.D.V106.aquaRel;
  const tbl = ['shrimp', 'clown', 'blue_tang', 'jelly', 'turtle', 'puffer', 'angler', 'shark', 'orca'].map(t => R.eatGrowCm({ type: t }));
  ok('공칭 한입 성장 표 0.3~0.8cm — ' + tbl.join(' · '), tbl[0] === 0.3 && tbl[8] === 0.8 && tbl.every(v => v >= 0.3 && v <= 0.8) && tbl.every((v, i) => i === 0 || v > tbl[i - 1]), { tbl: tbl });
  ok('특수 먹이 — 펠릿 +0.1 · 진주알/별가사리 +0.4 · 보물상자 +0.6 · 황금 보물조개 +0.8 · 황금 금붕어 +0.8', R.eatGrowCm({ sp: 'pellet' }) === 0.1 && R.eatGrowCm({ sp: 'egg' }) === 0.4 && R.eatGrowCm({ sp: 'star' }) === 0.4 && R.eatGrowCm({ sp: 'chest' }) === 0.6 && R.eatGrowCm({ sp: 'shell' }) === 0.8 && R.eatGrowCm({ gold: true }) === 0.8);
  const sA = g.state();
  ok('3D 몸집(eff)도 같은 프레임에 커진다 — eff ' + s0.eff + ' → ' + sA.eff + ' · eatEff = eatCm/1.25', sA.eff > s0.eff + 1 && Math.abs(sA.eatEff * 1.25 - sA.eatCm) < 0.08, { eff: sA.eff, eatCm: sA.eatCm, eatEff: sA.eatEff });
  ok('한입 성장 누적은 단조 증가(줄지 않음) · XP 진행도 유지', sA.eatCm > 1 && sA.cm > s0.cm && sA.xp > 0, { eatCm: sA.eatCm, xp: sA.xp, cm: sA.cm });
  ok('소스 계약 — aqEatGrowCm 종별 0.3~0.8 표 · aqAddEatGrow 즉시 eff 증가 · aqPlayerEat 에서 호출', /const AQ_EAT_GROW_CM = \{ shrimp: 0\.30, clown: 0\.35, blue_tang: 0\.40, jelly: 0\.45, turtle: 0\.50, puffer: 0\.55, angler: 0\.60, shark: 0\.70, orca: 0\.80 \};/.test(S106) && /function aqAddEatGrow\(G, cm\)\{[\s\S]{0,900}?G\.eff = \(G\.eff > 0 \? G\.eff : 0\) \+ add \/ AQ_CM_K;/.test(S106) && /const _growCm = aqAddEatGrow\(G, aqEatGrowCm\(f\)\);/.test(S106));
  ok('effTarget = 기본 목표 + eatEff(누적 한입 성장) — 레벨업 후에도 유지 · AQ_SEA_K 는 eatEff 를 빼고 계산', /const effTarget = baseEffTarget \+ eatEffNow;/.test(S106) && /const _seaBaseEff = G\.eff - eatEffNow; AQ_SEA_K = clamp/.test(S106));
}

console.log('\n[B] 성장 포화 곡선 — 연속 100마리에도 폭주하지 않는다');
{
  const g = startGame(1602, null, { module: false });
  const dbg = g.dbg; waitProtect(g);
  const c0 = g.state().cm; let n = 0;
  for (let i = 0; i < 100; i++) { const p = g.state().player; dbg.spawnAt('shrimp', p.x + 3, p.y + 2); g.step(1); n++; }
  const s = g.state();
  const eaten = s.eats || 0;
  ok('100마리 연속 섭취(eats ' + eaten + ') — 한입 성장 누적 ' + s.eatCm + 'cm(공칭 30cm 미만) · 한입당 성장은 계속 > 0', eaten >= 80 && s.eatCm > 10 && s.eatCm < 30 && s.cm > c0, { startCm: c0, cm: s.cm, eatCm: s.eatCm, eats: eaten });
  ok('소프트 스케일 상수 30 — dim = 1/(1 + eatCm/30)', /const AQ_EAT_GROW_SOFT = 30;/.test(S106) && /const dim = 1 \/ \(1 \+ G\.eatCm \/ AQ_EAT_GROW_SOFT\);/.test(S106));
}

console.log('\n[C] 소수점 1자리 표시 — 이름표 · HUD · 순위 전부 xx.xcm');
{
  const g = startGame(1603, 'clownfish_common', { chick: true });
  g.step(30);
  const s0 = g.state();
  const lbl0 = g.dbg.playerLabel();
  ok('치어 출발 이름표 — 「나 · ' + l0(lbl0) + '」 소수점 1자리(13.7cm)', /^나 · \d+\.\dcm/.test(lbl0) && lbl0.indexOf('나 · 13.7cm') === 0, { lbl: lbl0, cm: s0.cm });
  function l0(x){ return String(x || '').replace(/^나 · /, ''); }
  const p = s0.player; g.dbg.spawnAt('shrimp', p.x + 3, p.y + 2); g.step(2);
  const lbl1 = g.dbg.playerLabel(); const s1 = g.state();
  ok('한입 뒤 이름표 — 「' + lbl1 + '」 (cm ' + s0.cm + ' → ' + s1.cm + ')', lbl1 === '나 · 14.0cm', { lbl: lbl1, cm: s1.cm });
  ok('이름표 글자 폭 — 소수점 1자리(나 · 123.4cm) 그대로 · v168 은 formatAqSize(무한 성장: cm→m→k→M)', /function aqFmtCm\(cm\)\{ const v = \+cm; return \(isFinite\(v\) \? Math\.max\(0, v\) : 0\)\.toFixed\(1\); \}/.test(S106) && /function formatAqSize\(cm\)\{/.test(S106) && /function aqPlayerLabelText\(G\)\{ return '나 · ' \+ formatAqSize\(G\.cm\)/.test(S106));
  ok('라이벌·친구 이름표도 formatAqSize (같은 포맷 · v171 #44589 라이벌 이름 캐시 r._nmTxt)', /r\._nmTxt = r\.name \+ ' ' \+ formatAqSize\(rel\.rCm\)/.test(S106) && /nm: r\._nmTxt,/.test(S106) && /nm: \(fr\.name \|\| '친구'\) \+ ' ' \+ formatAqSize\(fcm\)/.test(S106));
  ok('상단 HUD 크기 칩 — arcade-ui 가 aqSizeText(cm) (무한 성장 포맷 · 100cm 미만은 소수점 1자리)', /aqSizeText\(a\.cm\)/.test(SARC) && /function aqSizeText\(cm\)/.test(SARC));
  ok('실시간 순위 — 보드·미니 행·1위 칩 모두 같은 표시 포맷(aquaState cm 은 0.1 단위 숫자 · cmTxt 동봉)', /aqrm-row[\s\S]{0,400}?formatAqSize\(r\.cm\) \+ '<\/em>/.test(S106) && /function fmtCm\(cm\) \{ var v = \+cm; return \(isFinite\(v\) \? Math\.max\(0, v\) : 0\)\.toFixed\(1\); \}/.test(SAT) && /function fmtSize\(cm\) \{ try \{ var r = api\(\)\.aquaRel/.test(SAT) && /'<em>' \+ fmtSize\(e\.cm\) \+ '<\/em>'/.test(SAT) && /cm: G\.cm, cmTxt: formatAqSize\(G\.cm\)/.test(S106));
  const rk = s1.allRanks || [];
  ok('순위 데이터 자체가 소수점 — 내 항목 cm ' + s1.cm + ' · 0.1 단위', rk.length > 0 && rk.some(r => r.isPlayer && r.cm === s1.cm) && Math.abs(s1.cm * 10 - Math.round(s1.cm * 10)) < 1e-6, { me: rk.find(r => r.isPlayer), cm: s1.cm });
  ok('결과 카드 cm 도 formatAqSize (무한 성장 포맷)', /formatAqSize\(meta\.cm\) \+ ' · ' \+ meta\.rank/.test(S106));
  ok('a9 compare/aqRelOf — 소수점 cm 비교(같은 값만 대등, 큰 쪽만 포식) — 33.2 vs 33.4 는 33.4 가 먹는다', (function(){ const R = g.D.V106.aquaRel; const r1 = R.relOf ? R.relOf(33.4 / 1.25, 33.2 / 1.25) : null; const r2 = R.relOf ? R.relOf(33.2 / 1.25, 33.4 / 1.25) : null; const r3 = R.relOf ? R.relOf(33.2 / 1.25, 33.2 / 1.25) : null; return !!r1 && r1.ownerCm === 33.4 && r1.otherCm === 33.2 && r1.canEat === true && r2.canEat === false && r2.dangerous === true && r3.equal === true && r3.canEat === false; })());
}

console.log('\n[D] AquaTraits enforceSize — 한입 성장분이 치어 크기 강제에 덮이지 않는다');
{
  const rtS = { sizeFor(lv) { return 26; }, setPlayerSize(size) { rtS.size = size; rtS.eff = size * rtS.vk; }, eff: 26, vk: 1 };
  const runFake = (eatEff, frames) => {
    const st = { active: true, over: false, lv: 1, stats: { growth: 1 }, pVisK: 1, cm: 0, eatEff: eatEff };
    const target = 26 + eatEff; const dt = 1 / 60;
    for (let i = 0; i < frames; i++) { RT.enforceSize(dt, st, rtS); const k = Math.min(1, dt * 1.8); rtS.eff += (target - rtS.eff) * k; }
    return rtS.eff;
  };
  const RT = (function(){ const h = makeContext(1604); return h.D.AquaTraits; })();
  rtS.eff = 10.92; const e0 = runFake(0, 120);
  rtS.eff = 10.92; const e1 = runFake(4, 120); /* 5cm 한입 성장(eff 4) */
  ok('enforceSize — eatEff 0 → eff ' + e0.toFixed(2) + '(10.92) · eatEff 4 → eff ' + e1.toFixed(2) + '(14.92) : 한입 성장분이 그대로 더해진다', near(e0, 10.92, 0.06) && near(e1, 14.92, 0.06) && near(e1 - e0, 4, 0.08), { e0: +e0.toFixed(3), e1: +e1.toFixed(3) });
  ok('enforceSize 소스 — rt.eatEff() 실시간 읽기 · target = 기본 목표 + eatEff · desired = 기본 목표×치어배율 + eatEff', /eatEff: function \(\) \{/.test(SAT) && /var eatEff = \+st\.eatEff \|\| 0;/.test(SAT) && /var target = s0 \* growth \+ eatEff;/.test(SAT) && /var desired = s0 \* growth \* scale \+ eatEff;/.test(SAT) && /eatEff\(\)\{ const G = AQ\.G; return G \? \+\(G\.eatEff \|\| 0\) : 0; \},/.test(S106));
}

console.log('\n[E] 못 먹는 까만 물고기 정리 — 먹이 스킨 풀에서 검정 모델 제거');
{
  const h = makeContext(1605); const pools = h.D.V106.aquaDebug.foodSkins();
  const all = Object.keys(pools).reduce((a, k) => a.concat(pools[k]), []);
  ok('AQ_FOOD_SKINS — black_lion_fish · armored_catfish · humphead 제거', all.indexOf('black_lion_fish') < 0 && all.indexOf('armored_catfish') < 0 && all.indexOf('humphead') < 0, { n: all.length });
  ok('먹이 스킨 풀 길이 유지(초반 순환 백 난수 소비 불변) — angler 7 · shark 4 · orca 3', pools.angler.length === 7 && pools.shark.length === 4 && pools.orca.length === 3 && pools.shrimp.length === 8 && pools.clown.length === 6, { angler: pools.angler, shark: pools.shark, orca: pools.orca });
  ok('컬렉션 종(SP_GLB)에서는 그대로 — 플레이어 물고기로는 고를 수 있다', /black_lion_fish: 'black_lion_fish'/.test(S108) && /armored_catfish: 'armored_catfish'/.test(S108) && /humphead: 'humphead'/.test(S108));
}

console.log('\n[F] 원경 배경 분리 — 깊은 쪽 물빛 반투명 실루엣(먹이 ≠ 배경)');
{
  ok('applyFarBgTint — 물빛(#3fa7d8) 혼합 + 반투명(0.6) + depthWrite false · 원본 템플릿 재질은 복제만', /const FAR_BG_TINT = \{ col: 0x3fa7d8, mix: 0\.5, opacity: 0\.6 \};/.test(S108) && /function applyFarBgTint\(root\)\{/.test(S108) && /c\.transparent = true; c\.opacity = Math\.min\(c\.opacity == null \? 1 : c\.opacity, FAR_BG_TINT\.opacity\); c\.depthWrite = false; c\.fog = true;/.test(S108));
  ok('배경 크리처(5-G) — 모든 항목 z ≤ -5.5 · far:true · 호출 시 opts.far → applyFarBgTint', (function(){ const i0 = S108.indexOf("['manta_ray', -4.6"); const i1 = S108.indexOf('].forEach(([nm, x, yo, z, sc2, ry, kind, amp], i) => addReef', i0); if (i0 < 0 || i1 < 0) return false; const blk = S108.slice(i0, i1); const zs = [...blk.matchAll(/\['([a-z_]+)', *-?[0-9.]+(?:, *-?[0-9.]+), *(-?[0-9.]+),/g)].map(x => ({ n: x[1], z: +x[2] })); const callOk = /addReef\(nm, x, GY \+ yo, z, sc2, \{ ry: ry, crit: kind, amp: amp, ph: i \* 0\.9, far: true \}\)/.test(S108.slice(i1, i1 + 200)); return zs.length >= 26 && zs.every(q => q.z <= -5.5) && callOk; })());
  ok('군집 물고기 떼 — z ≤ -8.8 · 작게(≤0.2) · applyFarBgTint 각각 적용', /e\.z = -9\.4 \+ rng\(\) \* 1\.0;/.test(S108) && /e\.z = -9\.8 \+ rng\(\) \* 0\.9;/.test(S108) && /e\.root\.scale\.setScalar\(0\.15 \+ \(i % 3\) \* 0\.02\);/.test(S108) && /e\.root\.position\.set\(e\.bx, e\.by, e\.z\); applyFarBgTint\(e\.root\); scene\.add\(e\.root\); school\.push\(e\)/.test(S108) && !/e\.z = -2\.4 \+ rng/.test(S108));
  ok('spawnCritter — opts.far 일 때만 배경 틴트(직접 호출 테스트·해마 발광 tint 불변)', /const farN = opts\.far \? applyFarBgTint\(ent\.root\) : 0;/.test(S108) && /tint: tintN, far: !!opts\.far, farMats: farN \};/.test(S108));
}

console.log('\n==============================');
console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
