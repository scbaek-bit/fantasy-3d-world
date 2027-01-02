/* v135 병렬 4 — 3D 아쿠아 전면 수리 단위·시뮬 테스트 (실기기 43834·43836·43838·43840·43842 제보 12건)
   실행: node tests/v135-aqua-mega.test.js   (브라우저 0 · Node vm + repo lib/three.min.js 만 사용)
   검증: ① 문법(v106·v108·v96-meta·arcade-ui)
         ② 성장 정체 해제 — Lv.30 상한 0 · 130cm+ 끝없는 성장 · 끝없는 자동 줌아웃 · 커질수록 계속 느려지는 속도
         ③ 공정 생태계 — 하드코딩 시작 크기(133/85/58cm) 0 · 봇도 아기 크기 출발 · 20%/레벨 고무줄 급성장 0
         ④ 과도한 자석 제거 — 평소 자동 흡입 0 · 별가사리/FRENZY 일 때만 입앞 잠깐 흡입 · 자석 진주 폐지
         ⑤ 초록 원 제거 + '나' 이름표 등에 밀착 · 킬 피드('삼킴!') FRENZY 바 아래 안전 영역
         ⑥ 입장·사망 후 '물고기 선택' → 출발 (fishPick)
         ⑦ 알까기 모달 — 컴팩트 알 카드 + 하단 고정 1×·5×·전체 + 딥틸 '알 까기!' + '심해 알 N회 가능'
         ⑧ 실시간 순위 기본 접힘 · 랭킹 알약/✕ 토글 · 불투명 딥틸 배경
         ⑨ 은신처 — 거대 베이지 둔덕/공중 나무 상자 0 · 해저 바닥 산호·해초 클러스터만
         ⑩ '나' 물고기 사라짐 불변식 — 매 프레임 visible/opacity/scale/씬 소속 보장 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const S106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
const S108 = fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8');
const SMETA = fs.readFileSync(path.join(ROOT, 'js/petland-v96-meta.js'), 'utf8');
const SUI = fs.readFileSync(path.join(ROOT, 'js/petland-arcade-ui.js'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ---------------- 최소 DOM (v127·v134 테스트 하네스와 동일) ---------------- */
function makeList() { return { isConnected: true, innerHTML: '', scrollTop: 0, scrollHeight: 200, clientHeight: 150 }; }
function fakeEl(tag, doc, id0) {
  const el = {
    tagName: tag || 'div', id: id0 || '', className: '', textContent: '', hidden: false, isConnected: true,
    style: { setProperty() {}, removeProperty() {}, cssText: '', display: '' }, dataset: {}, children: [],
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute() {}, getAttribute() { return null; }, removeAttribute() {}, addEventListener() {}, removeEventListener() {},
    appendChild(c) { this.children.push(c); if (c && c.id) doc._els[c.id] = c; return c; },
    insertBefore(c) { this.children.unshift(c); if (c && c.id) doc._els[c.id] = c; return c; },
    remove() { if (this.id && doc._els[this.id] === this) delete doc._els[this.id]; },
    querySelector(sel) {
      if (sel === '#aqrmList') return this._list || (this._list = makeList(doc));
      if (sel === '#aqrmClose') return this._close || (this._close = fakeEl('button', doc));
      return null;
    },
    querySelectorAll() { return { length: 0, forEach() {} }; },
    closest() { return null; }, focus() {}, click() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 390, height: 844, bottom: 844, right: 390 }; },
    getContext() { return null; }, setPointerCapture() {}, releasePointerCapture() {}
  };
  let html = '';
  Object.defineProperty(el, 'innerHTML', {
    get() { return html; },
    set(v) { html = String(v); if (this.id === 'aqRankMini') { this._list = makeList(doc); } }
  });
  return el;
}
function makeContext(seed) {
  const els = {};
  const doc = {
    _els: els, body: null, documentElement: null,
    createElement(t) { return fakeEl(t, doc); },
    createElementNS(ns, t) { return fakeEl(t, doc); },
    getElementById(id) { return els[id] || null; },
    querySelector() { return null; },
    querySelectorAll() { return { length: 0, forEach() {} }; },
    addEventListener() {}, removeEventListener() {}, hidden: false
  };
  doc.body = fakeEl('body', doc); doc.documentElement = fakeEl('html', doc);
  const sandbox = {
    console, Math, JSON, Date, Number, String, Array, Object, Map, Set, Float32Array, Float64Array, Uint16Array, Uint32Array, Uint8Array, Int32Array, isFinite, isNaN,
    performance: { now: () => sandbox._now }, _now: 0,
    requestAnimationFrame(fn) { sandbox._raf = fn; return 1; }, cancelAnimationFrame() {}, setTimeout() { return 1; }, clearTimeout() {},
    Image: function () { return { complete: false, naturalWidth: 0, set src(v) {} }; },
    document: doc, devicePixelRatio: 2, innerWidth: 390, innerHeight: 844,
    addEventListener() {}, removeEventListener() {}, navigator: { userAgent: 'node' }
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const D = { W: {}, UI: { icon: function () { return '<svg></svg>'; }, toast() {} }, V96: null, NEW_GAME_DEFS: {}, ARCADE_GAMES: {}, NEW_GAME_ORDER: [], game: { arcade: {} }, save() {}, FX: { boom() {}, clearTag() {} }, ensureV96() {}, V106: {}, V108: {}, app: { keys: {} } };
  const root = fakeEl('div', doc, 'aquaHud');
  const canvas = fakeEl('canvas', doc); canvas.className = 'v96-cv';
  D.V96 = { visibleHud() {}, mkHud() { return root; }, mountCanvas() { return canvas; }, startLoop() {}, sfx() {}, haptic() {}, end() { return {}; }, rr() {}, api: {}, clearTag() {} };
  sandbox.CPL = D; D.W = { dprCap: 2 };
  const ctx = vm.createContext(sandbox);
  const s0 = (seed == null ? 13535 : seed) >>> 0;
  vm.runInContext('(function(){ let s = ' + s0 + '; Math.random = function(){ s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();', ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'lib/three.min.js'), 'utf8'), ctx, { filename: 'three.min.js' });
  D.THREE = sandbox.THREE;
  vm.runInContext(S106, ctx, { filename: 'petland-v106-games.js' });
  vm.runInContext(S108, ctx, { filename: 'petland-v108-aqua3d.js' });
  return { sandbox, D, doc, root, canvas };
}
function startGame(seed) {
  const h = makeContext(seed);
  h.D.W.startV96_aqua(1, { _fishPicked: true });
  const dbg = h.D.V106.aquaDebug;
  h.dbg = dbg; h.rel = h.D.V106.aquaRel; h.a3dDbg = h.D.V108.aquaDebug;
  h.step = (n, dt) => { const d = dt || 1 / 60; for (let i = 0; i < (n || 1); i++) { h.sandbox._now += d * 1000; dbg.step(1, d); } };
  h.state = () => h.D.W.aquaState();
  return h;
}

/* ================================================================ 0) 문법 */
console.log('\n[0] 문법 — v106 · v108 · v96-meta · arcade-ui');
{
  let syn = true, err = '';
  try {
    new vm.Script(S106, { filename: 'v106' });
    new vm.Script(S108, { filename: 'v108' });
    new vm.Script(SMETA, { filename: 'v96-meta' });
    new vm.Script(SUI, { filename: 'arcade-ui' });
  } catch (e) { syn = false; err = String(e && e.message || e); }
  ok('4개 파일 문법 오류 0', syn, err);
}

/* ================================================================ 1) 130cm+ 성장 정체 해제 · 끝없는 성장 · 줌아웃 · 감속 */
console.log('\n[1] 성장 정체 해제 — Lv.30 상한 0 · 끝없는 성장 · 끝없는 줌아웃 · 커질수록 느려짐');
{
  const g = startGame(101);
  const dbg = g.dbg;
  /* 크기 곡선: 1..60 레벨 단조 증가 · 레벨당 증가폭 ≥ 5.6(정체 0) · Lv.30 너머도 계속 */
  let mono = true, minStep = 1e9, stalled = false;
  for (let lv = 2; lv <= 60; lv++) {
    const d = dbg.sizeFor(lv) - dbg.sizeFor(lv - 1);
    if (!(d > 0)) mono = false;
    if (lv <= 30) minStep = Math.min(minStep, d);
    if (lv > 30 && d < 5.5) stalled = true;
  }
  ok('aqSizeFor 1~60레벨 단조 증가', mono);
  ok('Lv.1~30 레벨당 증가폭 ≥ 5.6px (2.4px 정체 제거)', minStep >= 5.59, { minStep: +minStep.toFixed(2) });
  ok('Lv.30 너머도 정체 없음 (Lv.31+ 증가폭 ≥ 5.6 · 계속 가속)', !stalled && dbg.sizeFor(60) - dbg.sizeFor(30) > 30 * 5.6, { s30: +dbg.sizeFor(30).toFixed(1), s60: +dbg.sizeFor(60).toFixed(1), s100: +dbg.sizeFor(100).toFixed(1) });
  ok('Lv.11(≈130cm) 이후에도 계속 큼 (Lv.11→Lv.40 크기 2배+)', dbg.sizeFor(40) > dbg.sizeFor(11) * 2, { s11: +dbg.sizeFor(11).toFixed(1), s40: +dbg.sizeFor(40).toFixed(1) });
  /* 필요 XP: Lv.1~15 기존 곡선 유지 · Lv.16+ 선형(끝없는 레벨업) · 단조 */
  let needMono = true, same = true;
  for (let lv = 1; lv <= 80; lv++) {
    if (lv >= 2 && !(dbg.need(lv) >= dbg.need(lv - 1))) needMono = false;
    if (lv <= 15) { const k = lv - 1; if (dbg.need(lv) !== Math.round(200 + 84 * k + 7.2 * k * k)) same = false; } /* v150(#66508): 초반 완화 */
    if (dbg.rivalNeed(lv) !== dbg.need(lv)) same = false;
  }
  ok('aqNeed 1~80레벨 단조 · 1~15 기존 곡선 유지 · aqRivalNeed == aqNeed', needMono && same, { n15: dbg.need(15), n30: dbg.need(30), n60: dbg.need(60) });
  ok('aqNeed Lv.16+ 2차 곡선 — 래level 당 증가폭이 점점 커진다(많이 커질수록 천천히)', (dbg.need(16) - dbg.need(15)) > 0 && (dbg.need(30) - dbg.need(29)) > (dbg.need(16) - dbg.need(15)) && (dbg.need(60) - dbg.need(59)) > (dbg.need(30) - dbg.need(29)) && dbg.need(30) === Math.round(2700 + 320 * 15 + 16 * 15 * 15), { d15: dbg.need(16) - dbg.need(15), d29: dbg.need(30) - dbg.need(29), d59: dbg.need(60) - dbg.need(59) });
  ok('레벨 상한(30) 제거 — 소스에 lv < 30 루프 0', !/G\.lv < 30/.test(S106) && !/r\.lv < 30/.test(S106) && /G\.lv < 999/.test(S106) && /r\.lv < 999/.test(S106));
  /* 실제 게임: XP 폭탄 → Lv.30 초과 · cm 계속 성장 */
  dbg.grantXp(400000);
  g.step(180, 1 / 60);
  const s1 = g.state();
  ok('실제 레벨업: Lv.30 돌파', s1.lv > 30, { lv: s1.lv, cm: s1.cm });
  ok('effTarget = aqSizeFor(lv)×growth + 한입 성장(eatEff) (종 visK 곱셈 제거 — 모든 종 같은 cm)', /const baseEffTarget = aqSizeFor\(G\.lv\) \* \(\(G\.stats && G\.stats\.growth\) \|\| 1\);/.test(S106) && /const effTarget = baseEffTarget \+ eatEffNow;/.test(S106) && !/aqSizeFor\(G\.lv\) \* \(\(G\.stats && G\.stats\.growth\) \|\| 1\) \* pvkNow/.test(S106));
  ok('시작 eff = aqSizeFor(1)×growth (아기 크기 출발 · 종 편차 0)', /G\.eff = aqSizeFor\(1\) \* \(\(G\.stats && G\.stats\.growth\) \|\| 1\);/.test(S106) && /G\.size = G\.eff \/ G\._pvk;/.test(S106));
  ok('Lv.30+ 에서도 cm 이 Lv.11(130cm) 의 2배 이상', s1.cm > 260 && Math.abs(s1.fx.effTarget - dbg.sizeFor(s1.lv) * (g.dbg.state().stats ? s1.stats.growth : 1)) < 0.2, { cm: s1.cm, effTarget: s1.fx.effTarget });
  /* 자동 줌아웃: 420 이후에도 계속 멀어짐(하한 0.14) */
  const z = [32, 200, 420, 840, 1680, 3360, 6720, 20000].map(e => dbg.autoZoomFor(e));
  let zMono = true; for (let i = 1; i < z.length; i++) if (!(z[i] < z[i - 1] + 1e-9)) zMono = false;
  ok('aqAutoZoomFor 단조 감소 · 기존 420 지점 0.46 유지', zMono && near(z[0], 1, 1e-9) && near(z[2], 0.46, 1e-6), z.map(v => +v.toFixed(3)));
  ok('eff 420 너머에도 줌아웃 계속 (840·1680 이 0.46 보다 작음 · 하한 0.14)', z[3] < 0.46 && z[4] < z[3] && z[5] < z[4] && z[7] >= 0.14 - 1e-9 && near(z[7], 0.14, 1e-6), { z840: +z[3].toFixed(3), z1680: +z[4].toFixed(3), z20000: +z[7].toFixed(3) });
  /* 커질수록 계속 느려지는 속도 커브 */
  const sp = [1, 5, 10, 20, 30, 50, 80, 120].map(lv => dbg.speedScale(lv));
  let spMono = true; for (let i = 1; i < sp.length; i++) if (!(sp[i] < sp[i - 1])) spMono = false;
  ok('aqSpeedScale — 레벨 오를수록 계속 감속 (Lv.30 이후에도)', spMono && sp[4] < 0.75 && sp[5] < sp[4] && sp[6] < sp[5], sp.map(v => +v.toFixed(3)));
  ok('aqSpeedScale 하한 0.34 (무한 감속 방지)', dbg.speedScale(1) === 1.22 && dbg.speedScale(400) >= 0.34 - 1e-9, { lv1: dbg.speedScale(1), lv400: +dbg.speedScale(400).toFixed(3) });
  ok('봇도 같은 감속 곡선(1/(1+0.024(lv-1)) · ×0.34 하한)을 적용', /const _rAgeK = Math\.max\(0\.34, 1 \/ \(1 \+ Math\.max\(0, \(r\.lv \|\| 1\) - 1\) \* 0\.024\)\);/.test(S106));
}

/* ================================================================ 2) 공정 생태계 — 하드코딩 시작 0 · 고무줄 성장 0 */
console.log('\n[2] 공정 생태계 — 봇도 아기 크기 출발 · 하드코딩 133/85/58cm 0 · 고무줄 급성장 0');
{
  const g = startGame(202);
  const s = g.state();
  const bots = s.rivals.filter(r => !r.intruder);
  const cms = bots.map(r => r.cm);
  ok('봇 9마리 시작 cm 전부 28~38cm (133·85·58·44·42·36 하드코딩 0)', bots.length === 9 && cms.every(c => c >= 28 && c <= 38), cms);
  ok('나(33cm)와 봇 시작 크기 비슷 (최대/최소 ≤ 1.35배)', Math.max(...cms) / Math.min(...cms) <= 1.35 && Math.abs(s.cm - 33) <= 2, { me: s.cm, min: Math.min(...cms), max: Math.max(...cms) });
  const rv = g.dbg.rivalGrow(26, 10);
  ok('aqRivalGrow(26, 10) === aqSizeFor(10) (봇도 나와 같은 성장 곡선)', g.dbg.state() && near(rv, g.dbg.sizeFor(10), 1e-6), { grow: +rv.toFixed(2), sizeFor10: +g.dbg.sizeFor(10).toFixed(2) });
  ok('20%/레벨 곱셈 급성장(rsize*(1+0.20*(lv-1))) 소스에서 제거', !/1 \+ 0\.20 \* \(lv - 1\)/.test(S106));
  ok('봇 startEff 저장(출발 eff 비율) · aqRivalTargetSize 가 startEff×aqSizeFor(lv)/visK', /startEff: startEff/.test(S106) && /const k = \(r\.startEff \|\| aqSizeFor\(1\)\) \/ aqSizeFor\(1\);/.test(S106));
  /* 봇 lv1 목표 크기 = 출발 크기 (화면 밖 저절로 커지지 않음) */
  const t0 = g.dbg.rivalTarget(0);
  const r0 = s.rivals[0];
  ok('Lv.1 봇 목표 크기 == 출발 크기 (아무것도 안 먹으면 성장 0)', near(t0, r0.size, 1e-3) || near(t0, 26 * ((r0.size * 1) / 26), 2.5), { target: t0 && +t0.toFixed(2), size: r0.size });
  /* sim: 30초 자율주행 — 봇 최대 크기가 레벨 곡선(고무줄 급성장 0) 안에 머무름 */
  let maxCm = 0, maxLv = 0, minCm = 1e9;
  for (let f = 0; f < 30 * 60; f++) {
    g.dbg.setKeys({});
    g.step(1, 1 / 60);
    const st = g.state(); if (!st || st.over) break;
    st.rivals.forEach(r => { if (r.intruder) return; maxCm = Math.max(maxCm, r.cm); maxLv = Math.max(maxLv, r.lv); });
  }
  const ss = g.state();
  ok('30초 자율 — 봇 최고 레벨 ≤ 12 · 최고 cm 이 aqSizeFor(레벨) 곱셈 급성장과 무관', maxLv <= 12, { maxLv, maxCm });
  const expectCap = 1.06 * 1.85 * g.dbg.sizeFor(Math.max(1, maxLv)) * 1.25 + 8;
  ok('봇 최고 cm 이 곡선 상한 이하 (고무줄 20%/레벨 폭주 0)', maxCm <= expectCap, { maxCm, cap: +expectCap.toFixed(1) });
}

/* ================================================================ 3) 과도한 자석 제거 */
console.log('\n[3] 과도한 자석 제거 — 평소 자동 흡입 0 · 별가사리/FRENZY 입앞 잠깐만');
{
  const g = startGame(303);
  const dbg = g.dbg;
  dbg.movePlayer(9000, 5000); g.step(5, 1 / 60);
  let p = g.state().player;
  /* 평소: 200px 앞 먹이를 끌어당기지 않는다 */
  dbg.spawnAt('shrimp', p.x + 220, p.y);
  g.step(1, 1 / 60);
  const f0 = g.dbg.world().foods.find(f => Math.abs(f.x - p.x - 220) < 3 && Math.abs(f.y - p.y) < 3);
  const d0 = f0 ? Math.hypot(f0.x - p.x, f0.y - p.y) : 999;
  for (let i = 0; i < 20; i++) { dbg.setKeys({}); g.step(1, 1 / 60); }
  p = g.state().player;
  const f1 = g.state().foods ? null : null;
  const w = dbg.world();
  const fAfter = w.foods.find(f => f.type === 'shrimp' && Math.hypot(f.x - p.x, f.y - p.y) < 400 && Math.hypot(f.x - (p.x + 220), f.y - p.y) < 90);
  const d1 = fAfter ? Math.hypot(fAfter.x - p.x, fAfter.y - p.y) : d0;
  ok('평소엔 자동 흡입 0 (200px 앞 먹이 20프레임 동안 끌려오지 않음)', d0 - d1 < 90 && d1 > 130, { d0: Math.round(d0), d1: Math.round(d1) });
  /* feverT(피버 먹방) 도 이제 흡입 없음 */
  dbg.giveItem('shell'); g.step(2, 1 / 60);
  ok('피버(feverT) 자동 흡입 제거 — 소스에 feverT > 0 흡입 분기 0', !/G\.feverT > 0 && dp < feverR/.test(S106) && /const feverR/.test(S106) === false, { feverT: +(g.state().feverT || 0).toFixed(2) });
  /* 별가사리: 입 바로 앞(먹기 반경×1.6 = 최소 110px)만 잠깐 흡입 */
  const sr = dbg.suckRadius(26, false), srf = dbg.suckRadius(26, true);
  ok('별가사리 흡입 반경 = max(110, 먹기반경×1.6) — Lv.1 110px (구 자석 480px 의 1/4)', sr === 110 && srf === Math.round(Math.max(110, 26 * 1.38 * 1.12 * 2.0)) && dbg.suckRadius(100, false) < 400 && !/AQ_MAGNET_R = 480.*&& dp < AQ_MAGNET_R/.test(S106) && !/G\.magnetT > 0 && dp < AQ_MAGNET_R/.test(S106), { s26: sr, fz26: srf, s100: dbg.suckRadius(100, false), s200: +dbg.suckRadius(200, false).toFixed(1) });
  g.step(2, 1 / 60); p = g.state().player;
  dbg.spawnAt('shrimp', p.x + 100, p.y); /* 110px 안쪽 — 흡입되지만 먹기 반경(≈60) 밖 */
  const eats0 = g.state().eats;
  for (let i = 0; i < 20; i++) { dbg.setKeys({}); g.step(1, 1 / 60); }
  const eats1 = g.state().eats;
  ok('별가사리 흡입 전 — 100px 먹이 안 먹힘(입질 손맛)', eats1 === eats0 || eats1 - eats0 <= 1, { eats0, eats1 });
  dbg.giveItem('star'); g.step(2, 1 / 60);
  p = g.state().player;
  dbg.spawnAt('shrimp', p.x + 100, p.y);
  for (let i = 0; i < 30; i++) { dbg.setKeys({}); g.step(1, 1 / 60); }
  ok('별가사리일 때만 입앞 먹이 흡입 → 삼킴 (starT>0)', g.state().buffs.starT > 0 && g.state().eats > eats1, { eats: eats1 + '→' + g.state().eats, starT: g.state().buffs.starT });
  /* 자석 진주 폐지: giveItem('magnet') → 별가사리로 대체(magnetT 0) · specOrder 에 magnet 0 */
  const res = dbg.giveItem('magnet');
  ok('자석 진주 폐지 — 먹으면 별가사리 흡입으로 대체 (magnetT 0 · starT>0)', res && res.buffs.magnetT === 0 && res.buffs.starT > 0, res && res.buffs);
  ok('특수 아이템 순환 = shield·star 만 (magnet 제거)', /specOrder: aqNickShuffle\(\['shield', 'star'\]\)/.test(S106) && !/aqNickShuffle\(\['magnet'/.test(S106));
  ok('FRENZY 흡입도 입앞만 (×2.0 · 반경 < 480)', dbg.suckRadius(100, true) < 480 && /aqSuckRadius\(pEff, G\.frenzy\)/.test(S106), { fz100: dbg.suckRadius(100, true) });
}

/* ================================================================ 4) 초록 원 제거 · 이름표 밀착 · 킬 피드 위치 */
console.log('\n[4] 초록 원 제거 + 이름표 등에 밀착 + 킬 피드 FRENZY 바 아래');
{
  ok('내 물고기 둘러싸던 거대한 원(방패 rr2·별가사리 rr1·자석 rr0) 드로잉 제거', !/rr2 = pr9 \* 1\.38/.test(S106) && !/rr1 = pr9 \* 1\.42/.test(S106) && !/rr0 = pr9 \* 2\.15/.test(S106) && !/x\.arc\(psc9\[0\], psc9\[1\]/.test(S106));
  ok('지속 효과는 이름표 표시로 — 방패·×2', /function aqPlayerLabelText\(G\)\{ return '나 · ' \+ formatAqSize\(G\.cm\) \+ \(G\.hidden \? ' · 숨음' : ''\) \+ \(\(G\.shieldN \|\| 0\) > 0 \? ' · 방패' : ''\) \+ \(\(G\.starT > 0\) \? ' · ×2' : ''\); \}/.test(S106));
  const g = startGame(404);
  const dbg = g.dbg;
  dbg.grantXp(4000); dbg.movePlayer(9000, 5000); g.step(240, 1 / 60);
  const lg = dbg.labelGeom();
  ok('나 이름표가 물고기 등 바로 위 (vr = 반지름×0.92 · 기존 0.60)', lg && lg.vrK === 0.92 && near(lg.gap, lg.pnr * 0.92 + lg.ph / 2 + 6, 0.2) && lg.gap < lg.pnr * 0.95 + lg.ph / 2 + 8 && /vr: pnr \* 0\.92/.test(S106), lg);
  ok('다른 물고기 이름표도 등에 밀착 (0.86 · 기존 0.60)', /vr: nr \* 0\.86/.test(S106) && /c\.nr \* 0\.86/.test(S106));
  dbg.giveItem('shield'); g.step(2, 1 / 60);
  ok('방패 효과 이름표에 표시 (원 없이)', /방패/.test(dbg.labelGeom().nm), dbg.labelGeom().nm);
  dbg.giveItem('star'); g.step(2, 1 / 60);
  ok('별가사리 효과 이름표에 표시 (원 없이)', /×2/.test(dbg.labelGeom().nm), dbg.labelGeom().nm);
  const sLv = g.state();
  /* 킬 피드: 라이벌이 라이벌을 삼키면 '삼킴!' 팝이 FRENZY 바 아래 안전 y 에 */
  const kfy = dbg.killFeedY();
  ok('킬 피드 안전 y = 배너 y + 30 (상단 HUD 168css 아래)', kfy > 140 && /function aqKillFeedY\(\)\{ return aqBannerY\(\) \+ 30; \}/.test(S106), { kfy: +kfy.toFixed(1), AQH: sLv.view.AQH });
  dbg.movePlayer(9000, 3000); g.step(2, 1 / 60);
  /* 카메라 위쪽(=화면 위, FRENZY 바 근처)에서 라이벌끼리 포식 발생 → 팝 y 가 안전 y 로 내려오는지 */
  const camX = g.state().view ? null : null;
  const st0 = g.state();
  const vh = st0.view.viewH, camY0 = st0.player.y;
  dbg.setRival(0, 9000, 5000 - vh * 0.36, 260); dbg.setRival(1, 9000, 5000 - vh * 0.36 + 12, 20);
  let ate = false;
  for (let i = 0; i < 30 && !ate; i++) { dbg.setRival(1, 9000, 5000 - vh * 0.36 + 12, 20); g.step(1, 1 / 60); const q = g.state().pops.find(p => /삼킴/.test(p.text || '')); if (q) { ate = true; ok('라이벌 포식 팝 — kill 플래그 · y ≥ 킬피드 안전 y', q.kill === true && q.y >= kfy - 0.01, { text: q.text, y: q.y, kfy: +kfy.toFixed(1) }); } }
  ok('라이벌끼리 삼킴 이벤트 발생', ate);
  ok('삼킴 팝 생성 시 y = max(화면 y-10, aqKillFeedY) · 드로잉도 kill 은 아래로', /y: Math\.max\(sc0\[1\] - 10, aqKillFeedY\(\)\), kill: true/.test(S106) && /q\.kill \? Math\.max\(aqKillFeedY\(\), q\.y - u \* 16\)/.test(S106));
}

/* ================================================================ 5) 입장·사망 후 '물고기 선택' → 출발 */
console.log('\n[5] 입장·사망 후 물고기 선택 → 출발 (fishPick)');
{
  ok('arcadeStart 가 aqua 에 opts.fishPick=true 전달 (입장·다시 도전 공통 경로)', /const _o = \(gameId === 'aqua'\) \? Object\.assign\(\{\}, opts \|\| \{\}, \{ fishPick: true \}\) : \(opts \|\| \{\}\);/.test(SMETA) && /W\['startV96_' \+ gameId\]\(Math\.max\(1, Math\.round\(stage \|\| 1\)\), _o\)/.test(SMETA));
  ok('결과 모달 "다시 도전" → enterArcade 경유 (사망 후에도 같은 fishPick 경로)', /closest\('\[data-res-again\]'\)/.test(SUI) && /D\.app\.enterArcade\(gid, res\.stage/.test(SUI));
  const h = makeContext(505);
  h.D.game.arcade.aquaSkins = ['clownfish_common', 'shark_rare', 'whale_shark_legendary'];
  h.D.game.arcade.aquaSkin = 'clownfish_common';
  h.D.W.startV96_aqua(1, { fishPick: true });
  const pick = h.D.V106.aquaFishPick;
  let noRunYet = false; try { h.D.W.aquaState(); noRunYet = true; } catch (e) { noRunYet = false; }
  ok('fishPick 진입 시 런은 아직 시작 전 · 선택 모달 열림', pick.state().open === true && noRunYet && pick.state().stage === 1);
  ok('선택 모달 DOM 생성 (#aquaFishPick.open)', !!h.doc._els['aquaFishPick'] && h.doc._els['aquaFishPick'].className === 'open');
  const html = pick.html('clownfish_common');
  ok('모달 HTML — 제목·보유 물고기 카드(3종)·출발 버튼', /어떤 물고기로 출발할까요\?/.test(html) && (html.match(/data-aqpk="/g) || []).length === 3 && /id="aqpkGo"/.test(html) && /내 물고기 3\/204/.test(html), (html.match(/data-aqpk="/g) || []).length);
  ok('기본 선택 = 현재 장착 물고기 (aria-pressed true 1개)', (html.match(/aria-pressed="true"/g) || []).length === 1 && /aqpk-card on" data-aqpk="clownfish_common"/.test(html));
  ok('선택 변경 → 저장(aquaSkin) · 출발 버튼 문구 갱신', pick.choose('shark_rare') === 'shark_rare' && h.D.game.arcade.aquaSkin === 'shark_rare' && /실버 상어 → 출발!/.test(pick.html('shark_rare')), h.D.game.arcade.aquaSkin);
  const started = pick.start();
  const st = h.D.W.aquaState();
  ok('출발 → 모달 닫힘 · Lv.1 게임 시작 · 고른 물고기로 출전', started === true && pick.state().open === false && st && st.lv === 1 && st.aquaSkin === 'shark_rare', { skin: st && st.aquaSkin, lv: st && st.lv });
  /* v141(#63419): fishPick 플래그 없이 불러도 이제는 반드시 물고기 선택이 먼저다 — 선택 전엔 전투 시작 0 */
  const h2 = makeContext(506);
  h2.D.W.startV96_aqua(1);
  ok('fishPick 없는 startV96_aqua(1) 도 바로 시작하지 않고 물고기 선택 먼저', h2.D.V106.aquaFishPick.state().open === true && h2.D.W.aquaState() === null);
  h2.D.V106.aquaFishPick.start();
  ok('선택 후 출발하면 Lv.1 · t=0 으로 시작', h2.D.W.aquaState().lv === 1 && h2.D.W.aquaState().t === 0);
}

/* ================================================================ 6) 알까기 모달 — 컴팩트 카드 + 하단 고정 액션 바 + 알 이름 */
console.log('\n[6] 알까기 모달 — 컴팩트 알 카드 · 하단 고정 1×/5×/전체 · 딥틸 알 까기! · "심해 알 N회 가능"');
{
  const g = startGame(606);
  const html = g.dbg.eggHtml() || '';
  ok('금액 버튼 표기 = 1× · 5× · 전체', /data-aeg-amt="1">1×<\/button>/.test(html) && /data-aeg-amt="5">5×<\/button>/.test(html) && /data-aeg-amt="max">전체<\/button>/.test(html));
  ok('액션 바(aeg-actions) 안에 1×/5×/전체 + 딥틸 알 까기! (#aegHatchBtn)', /class="aeg-actions" id="aegActions"/.test(html) && /class="aeg-actions" id="aegActions">[\s\S]*?data-aeg-amt="max">전체<\/button>[\s\S]*?<button type="button" class="aeg-hatch" id="aegHatchBtn">알 까기!<\/button>[\s\S]*?<\/div>/.test(html));
  ok('결과 영역은 액션 바 위로 이동(aeg-result 가 aeg-actions 앞)', html.indexOf('id="aegResult"') > 0 && html.indexOf('id="aegResult"') < html.indexOf('id="aegActions"'));
  ok('상단 정보 — 알 이름 라벨(id=aegCanLbl) + "N회 가능" 초기값', /<span id="aegCanLbl">일반 알<\/span><b id="aegCanN">0회 가능<\/b>/.test(html));
  ok('aqEggRender 가 선택한 알 이름 명시 — "심해 알 5회 가능"', /setT\('aegCanLbl', T\.ko \|\| '알'\); setT\('aegCanN', canN \+ '회 가능'\);/.test(S106));
  const css = g.D.V106.aquaCss || '';
  ok('CSS — 하단 고정(sticky bottom) 액션 바 · 딥틸(#0D7A70) 알 까기 버튼', /#aquaEggModal \.aeg-actions \{ position: sticky !important; bottom: 0 !important;/.test(css) && /#aquaEggModal \.aeg-actions \.aeg-hatch \{[^}]*background: #0D7A70 !important;/.test(css) && /#aquaEggModal \.aeg-actions \.aeg-amt button \{ height: 32px !important;/.test(css));
  ok('CSS — 알 카드 컴팩트(min-height 0 · egg 22px · small 10px) 2×2', /#aquaEggModal \.aeg-tier \{ min-height: 0 !important; padding: 5px 7px 6px !important;/.test(css) && /#aquaEggModal \.aeg-tier \.aeg-egg img \{ width: 22px !important; height: 22px !important; \}/.test(css) && /#aquaEggModal \.aeg-tier small \{ font-size: 10px !important;/.test(css) && /#aquaEggModal \.aeg-grid \{ grid-template-columns: 1fr 1fr !important; gap: 5px !important; \}/.test(css));
  ok('기존 알 8종·등급 확률·카드 구조 유지 (data-aeg-tier 8개)', (html.match(/data-aeg-tier="/g) || []).length === 8 && /aeg-egg">/.test(html));
}

/* ================================================================ 7) 실시간 순위 — 기본 접힘 · 토글 · 불투명 */
console.log('\n[7] 실시간 순위 — 기본 접힘 · 랭킹 알약/✕ 토글 · 불투명 딥틸');
{
  const g = startGame(707);
  g.step(2, 1 / 60);
  const st0 = g.state();
  ok('기본 접힘 (rankExpanded === false)', st0.rankExpanded === false);
  const el = g.doc._els['aqRankMini'];
  ok('미니 순위 박스는 접혀 있어도 행 동기화 유지 (v127 [6] 호환 · 행 수 = 순위 인원)', !!el && !!el._list && (el._list.innerHTML.match(/aqrm-row/g) || []).length === st0.rankCount, { rows: el && el._list && (el._list.innerHTML.match(/aqrm-row/g) || []).length, n: st0.rankCount });
  ok('헤더에 ✕ 닫기 버튼 (id=aqrmClose)', /class="aqrm-head"/.test((g.dbg.state(), el && (el.innerHTML || ''))) && /id="aqrmClose"/.test(el.innerHTML || '') && /✕/.test(el.innerHTML || ''));
  const v1 = g.dbg.rankToggle();
  const v2 = g.dbg.rankToggle();
  ok('토글: 접힘 → 펼침(true) → 접힘(false)', v1 === true && v2 === false && g.state().rankExpanded === false && v1 === true);
  ok('열기 API (rankOpen(true)) → rankExpanded true', g.dbg.rankOpen(true) === true && g.state().rankExpanded === true);
  const css = g.D.V106.aquaUi.rankMiniRows && g.D.V106.aquaCss;
  ok('CSS — 펼침 박스 불투명 딥틸(#0B2A38) · 기존 반투명 rgba(10,16,24,.52) 제거', /#aqRankMini \{[^}]*background: #0B2A38 !important;/.test(css) && !/rgba\(10, 16, 24, \.52\)/.test(css) && /#aqRankMini\.collapsed \{ display: none !important; \}/.test(css));
  ok('상단 랭킹 N위 알약 클릭 → 아쿠아는 실시간 순위 토글 (arcade-ui)', /\(hud\.getAttribute\('data-game'\) \|\| ''\) === 'aqua' && D\.V106 && D\.V106\.aquaRankToggle/.test(SUI) && /V106\.aquaRankToggle = aqRankToggle;/.test(S106));
  ok('QR/이름표 차단 영역도 접힘 기준으로 유지 (aqRanksExpanded)', /const rth = aqRanksExpanded\(G\) \? 164 : 58;/.test(S106));
}

/* ================================================================ 8) 은신처 — 거대 벽·공중 상자 제거, 바닥 산호·해초만 */
console.log('\n[8] 은신처 비주얼 — 거대 베이지 둔덕/공중 나무 상자 0 · 해저 바닥 산호·해초만');
{
  const g = startGame(808);
  const bc = g.a3dDbg.testBuildCovers();
  ok('은신처 58곳 전부 산호/해초/아치로 구성 (절차적 메시 0)', !bc.err && bc.coverCount === 58 && bc.meshes === 0 && bc.coverMeshLeft === 0, { coverCount: bc.coverCount, meshes: bc.meshes, reefs: bc.reefs });
  ok('모든 조각이 해저 바닥(BED_Y)에 착지 (공중 부양 0)', bc.airborne === 0, { airborne: bc.airborne, total: bc.reefs });
  ok('허용된 산호·해초·아치 종류만 사용 (나무 상자/판자·둔덕 0)', bc.unknownReefs && bc.unknownReefs.length === 0 && bc.reefKinds.indexOf('reef_arch') >= 0 && bc.reefKinds.indexOf('kelp') >= 0 && bc.reefKinds.indexOf('coral_branch') >= 0, bc.reefKinds);
  ok('buildCovers 에서 둔덕/나무 메시 생성 호출 제거', !/buildWreckGeo\(acc, gap\)/.test(S108.split('function buildCovers')[1].split('function pruneRivalEnts')[0]) && /AQ_LOW_CORAL/.test(S108) && /addReefQ\(nm, wx \+ Math\.cos\(ang\) \* rr, BED_Y, z, sc,/.test(S108));
  ok('해초 은신처도 낮춰 시야 개방 (kelp 1.38~1.68 · 기존 2.2~2.84)', !/2\.2 \+ \(k % 3\) \* 0\.32/.test(S108) && /1\.38 \+ \(k % 2\) \* 0\.3/.test(S108));
}

/* ================================================================ 9) '나' 물고기 사라짐 불변식 (43838) */
console.log('\n[9] 내 물고기 사라짐 불변식 — 매 프레임 visible/opacity/scale/씬 소속 보장');
{
  ok('매 프레임 씬 소속 복구 · root/bank/model visible 강제', /if \(pe\.root\.parent !== A3\.scene\) A3\.scene\.add\(pe\.root\);/.test(S108) && /if \(pe\.root\.visible !== true\) pe\.root\.visible = true;/.test(S108) && /if \(pe\.bank && pe\.bank\.visible !== true\) pe\.bank\.visible = true;/.test(S108) && /if \(pe\.model && pe\.model\.visible !== true\) pe\.model\.visible = true;/.test(S108));
  ok('매 프레임 재질 불변식 — opacity ≥ HIDDEN_OPACITY(0.70) 복구 · visible · depthWrite', /const _hidOp = _hidNow \? Math\.max\(HIDDEN_OPACITY_MIN, HIDDEN_OPACITY\) : 1; if \(pe\._fogMats\) pe\._fogMats\.forEach\(m => \{ if \(!m \|\| m\.name === 'Eyes'\) return; if \(m\.visible === false\) m\.visible = true; if \(!\(m\.opacity >= _hidOp - 0\.001\)\) m\.opacity = _hidOp; if \(m\.depthWrite === _hidNow\) m\.depthWrite = !_hidNow; \}\);/.test(S108));
  ok('은신 전환 라인 유지 (v127 회귀) · HIDDEN_OPACITY 0.70', /m\.opacity = _hidNow \? HIDDEN_OPACITY : 1/.test(S108) && /const HIDDEN_OPACITY = 0\.70/.test(S108));
  ok('새 엔티티 먼저 생성 → 성공했을 때만 교체 (실패 시 기존 유지 · pe null 창 0)', /let _ne = null;\s*try \{ _ne = buildFishEntity\(_tplNow, \{\}\); \} catch \(eN\) \{ _ne = null; \}\s*if \(_ne\) \{/.test(S108) && /if \(A3\.playerEnt\) \{ const old = A3\.playerEnt; A3\.playerEnt = null; try \{ disposeEnt\(old\)/.test(S108));
  ok('템플릿 객체 교체 감지 (늦게 로드된 전설 GLB 반영) · 템플릿 없으면 기존 유지', /A3\.playerEnt\.tpl !== _tplNow\) && _tplNow\)/.test(S108));
  ok('비정상 len(0/NaN) 방어 — 기본 26px 스케일로 복구', /if \(!\(_rawLen > 0\) \|\| !isFinite\(_rawLen\)\) _rawLen = fishLenOf\(26\);/.test(S108));
  const g = startGame(909);
  const pr = g.a3dDbg.playerProbe();
  ok('playerProbe 헬퍼 — 엔티티 없을 때 {ent:false} (3D 미로드 환경 안전)', pr && pr.ent === false, pr);
}

/* ================================================================ 10) 회귀 가드 */
console.log('\n[10] 회귀 가드 — v134 템포/은신/봇 수/필수 상수 보존');
{
  const g = startGame(1010);
  const s = g.state();
  const bots = s.rivals.filter(r => !r.intruder);
  ok('봇 9마리(혼자일 때 1+9=10) 유지', bots.length === 9);
  ok('aqHiddenOpacity 0.70 유지 · 은신 은신처(s-plank) hidden 판정 유지', g.rel.hiddenOpacity >= 0.65 && g.rel.hiddenOpacity === 0.70);
  ok('AQ_AUTOZOOM_MIN 0.46 · AQ_EFF_ZOOM_END 420 상수 유지', /AQ_AUTOZOOM_MIN = 0\.46/.test(S106) && /AQ_EFF_ZOOM_END = 420/.test(S106));
  ok('FRENZY 게이지·쿨다운·배너 상수 유지', /AQ_FRENZY_CD = 12/.test(S106) && /function aqBannerY\(\)/.test(S106));
  ok('플레이어 시작 cm 32.5 (모든 종 공통 아기 크기 · v160 소수점 1자리)', s.cm === 32.5 && near(s.eff, 26, 0.2), { cm: s.cm, eff: +s.eff.toFixed(1) });
}

console.log('\n==============================');
console.log('RESULT  PASS', PASS, ' FAIL', FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log(' -', f)); }
process.exit(FAIL ? 1 : 0);
