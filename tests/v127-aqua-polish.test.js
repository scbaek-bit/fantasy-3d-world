/* v127 병렬 1 — 3D 아쿠아 초반 종 다양화 · 부화/성장 손맛 · 은신/시야/순위 박스 마감 단위·시뮬 테스트
   실행: node tests/v127-aqua-polish.test.js   (브라우저 0 · Node vm + repo lib/three.min.js 만 사용)
   검증: ① 초반 60초 고유 종 수 ≥ 10 + 타입별 순환 백 1바퀴 무중복 + cm 밸런스 불변
         ② 포식 성장 scale 팝(탄성) · 파티클 · 성장 곡선 단조
         ③ 알 8종 카드 표기 ↔ 실제 능력치/확률 1:1 (누적 pct·stats 공식·표본 분포)
         ④ 은신 투명도 ≥ 0.65 · 은신 중에도 인식/공격 가능 (숨어도 보여야 공격)
         ⑤ 최소 축소에서도 해저 바닥 상시 노출 (floorBand ≥ 0.15) · 3D/2D 클램프 1:1
         ⑥ 실시간 미니 순위 스크롤 박스 동기화 + 스크롤 위치 유지 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ---------------- 최소 DOM (미니 순위 박스 scroll/innerHTML 만 실제처럼 동작) ---------------- */
function makeList(doc) {
  return { isConnected: true, innerHTML: '', scrollTop: 0, scrollHeight: 200, clientHeight: 150 };
}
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
    _els: els,
    body: null, documentElement: null,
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
  const D = { W: {}, UI: {}, V96: null, NEW_GAME_DEFS: {}, ARCADE_GAMES: {}, NEW_GAME_ORDER: [], game: { arcade: {} }, save() {}, FX: { boom() {}, clearTag() {} }, ensureV96() {}, V106: {}, V108: {}, app: { keys: {} } };
  const root = fakeEl('div', doc, 'aquaHud');
  const canvas = fakeEl('canvas', doc); canvas.className = 'v96-cv';
  D.V96 = {
    visibleHud() {}, mkHud() { return root; }, mountCanvas() { return canvas; }, startLoop() {}, sfx() {}, haptic() {}, end() { return {}; }, rr() {}, api: {}, clearTag() {}
  };
  sandbox.CPL = D; D.W = { dprCap: 2 };
  const ctx = vm.createContext(sandbox);
  const s0 = (seed == null ? 12345 : seed) >>> 0;
  vm.runInContext('(function(){ let s = ' + s0 + '; Math.random = function(){ s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();', ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'lib/three.min.js'), 'utf8'), ctx, { filename: 'three.min.js' });
  D.THREE = sandbox.THREE;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8'), ctx, { filename: 'petland-v106-games.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8'), ctx, { filename: 'petland-v108-aqua3d.js' });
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
function keysFor(h, dx, dy) {
  const k = {}; const th = 0.32;
  if (dx > th) k.ArrowRight = true; else if (dx < -th) k.ArrowLeft = true;
  if (dy > th) k.ArrowDown = true; else if (dy < -th) k.ArrowUp = true;
  return k;
}

/* ================================================================ 0) 문법 */
console.log('\n[0] 문법 (vm compile)');
{
  let syn = true, err = '';
  try {
    new vm.Script(fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8'), { filename: 'v106' });
    new vm.Script(fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8'), { filename: 'v108' });
  } catch (e) { syn = false; err = String(e && e.message || e); }
  ok('v106·v108 문법 오류 0', syn, err);
}

/* ================================================================ 1) 초반 종 다양화 (#59620) */
console.log('\n[1] 초반 종 다양화 — Lv.1~5 순환 백 · 60초 고유 종');
{
  const h = startGame(77);
  const pools = h.dbg.foodSkins();
  ok('AQ_FOOD_SKINS 7+ 타입 · 종 풀 존재', pools && Object.keys(pools).length >= 7, Object.keys(pools || {}));
  let poolOk = true, dupErr = '';
  for (const type of Object.keys(pools)) {
    const pool = pools[type];
    const g = { lv: 1 };
    const seq = [];
    for (let i = 0; i < pool.length; i++) seq.push(h.dbg.pickSkin(type, g));
    const uniq = new Set(seq);
    if (uniq.size !== pool.length) { poolOk = false; dupErr = type + ' first cycle dup ' + JSON.stringify(seq); break; }
    for (let i = 1; i < seq.length; i++) if (seq[i] === seq[i - 1]) { poolOk = false; dupErr = type + ' consecutive repeat at ' + i; break; }
  }
  ok('타입별 순환 백: 첫 바퀴에 풀 전체 1회씩 · 연속 중복 0', poolOk, dupErr);
  /* 연속 중복 차단 — 바퀴 경계 넘어도 직전 종과 같지 않음 */
  let boundaryDup = 0;
  for (const type of Object.keys(pools)) {
    const g = { lv: 1 }; let last = null;
    for (let i = 0; i < pools[type].length * 4; i++) { const sk = h.dbg.pickSkin(type, g); if (sk === last) boundaryDup++; last = sk; }
  }
  ok('바퀴 경계 포함 연속 같은 종 0', boundaryDup === 0, 'dup=' + boundaryDup);

  /* 60초 자동 플레이 시뮬 — 고유 종 수 ≥ 10 (Lv.1~5 초반 포함) */
  for (const seed of [7, 42, 77]) {
    const g = startGame(seed);
    const seen = new Set(); const seenAtLv5 = new Set(); let maxLv = 1;
    const dt = 1 / 60;
    for (let i = 0; i < 60 * 60; i++) {
      const w = g.dbg.world();
      let best = null, bd = 1e9;
      for (const f of w.foods) { if (f.sp) continue; if (f.cm < w.cm) { const d = Math.hypot(f.x - w.player.x, f.y - w.player.y); if (d < bd) { bd = d; best = f; } } }
      g.dbg.setKeys(best ? keysFor(g, best.x - w.player.x, best.y - w.player.y) : {});
      g.dbg.step(1, dt);
      const w2 = g.dbg.world(); if (!w2) break;
      if (w2.lv > maxLv) maxLv = w2.lv;
      for (const f of w2.foods) { if (f.sk) { seen.add(f.sk); if (w2.lv <= 5) seenAtLv5.add(f.sk); } }
      if (w2.lv >= 5) break; /* Lv.5 도달 전까지(초반 구간)만 측정 */
    }
    ok('seed ' + seed + ' 초반(Lv.≤5) 고유 종 ≥ 10', seen.size >= 10, 'unique=' + seen.size + ' maxLv=' + maxLv);
  }
  /* cm·eff 밸런스 불변 — 같은 type 이면 sk 가 달라도 cm/eff 동일 */
  const g2 = startGame(11);
  const foods = g2.dbg.world().foods.filter(f => !f.sp);
  const byType = {};
  for (const f of foods) { (byType[f.type] = byType[f.type] || []).push(f); }
  let balanceOk = true, varSk = 0; const bErr = [];
  for (const t of Object.keys(byType)) {
    const arr = byType[t]; const effs = new Set(arr.map(f => f.eff)); const cms = new Set(arr.map(f => f.cm));
    if (effs.size !== 1 || cms.size !== 1) { balanceOk = false; bErr.push(t + ' eff=' + [...effs] + ' cm=' + [...cms]); }
    const sks = new Set(arr.map(f => f.sk).filter(Boolean)); if (sks.size >= 2) varSk++;
  }
  ok('같은 type → sk 가 달라도 eff/cm 1:1 불변 (밸런스·포식 범위 유지)', balanceOk, bErr.join(' | '));
  ok('초기 화면에서도 한 type 안에 여러 종 혼재', varSk >= 2, 'multiSkinTypes=' + varSk);
}

/* ================================================================ 2) 성장 손맛 — scale 팝 + 파티클 + 성장 곡선 */
console.log('\n[2] 포식 성장 손맛 — 3D scale 팝 · 파티클 · 성장 곡선');
{
  const g = startGame(5);
  const dbg = g.dbg;
  const f0 = dbg.growPopFactor(0, 0), fTiny = dbg.growPopFactor(0.34, 0.065), fEnd = dbg.growPopFactor(0.34, 0.6);
  let peak = 1; for (let t = 0; t <= 0.6; t += 0.005) peak = Math.max(peak, dbg.growPopFactor(0.34, t));
  ok('scale 팝 곡선: t=0 → 1', f0 === 1, f0);
  ok('scale 팝 곡선: 최대 탄성 ≥ +10% (실측 ' + ((peak - 1) * 100).toFixed(1) + '%)', peak >= 1.10, +peak.toFixed(4));
  ok('scale 팝 곡선: 0.6초 뒤 1 로 복원', near(fEnd, 1, 1e-4), fEnd);
  ok('amp 상한 0.34 클램프', near(dbg.growPopFactor(5, 0.065), fTiny, 1e-9), { big: dbg.growPopFactor(5, 0.065), cap: fTiny });

  /* 실제 섭식 → growPop 발동 → 0.6초 뒤 소멸 */
  const s0 = dbg.state();
  dbg.spawnAt('shrimp', s0.player.x + 5, s0.player.y);
  g.step(1, 1 / 60);
  const s1 = dbg.state();
  ok('먹이 포식 → growPop 발동', s1.eats >= 1 && s1.growPop.amp > 0 && s1.growPop.n >= 1, s1.growPop);
  g.step(4, 1 / 60);
  const s2 = dbg.state();
  ok('섭식 0.08초 뒤 3D scale factor > 1', s2.growPop.factor > 1.0, s2.growPop);
  const partsAfterEat = s2.fx.parts;
  ok('섭식 파티클 생성', partsAfterEat > 0, 'parts=' + partsAfterEat);
  g.step(45, 1 / 60);
  const s3 = dbg.state();
  ok('0.8초 뒤 scale 팝 소멸(factor 1)', s3.growPop.amp === 0 && s3.growPop.factor === 1, s3.growPop);

  /* 레벨업 → 가장 큰 팝 + 파티클 12 + 링 */
  const need = dbg.need(s3.lv);
  const beforeLv = s3.lv;
  dbg.grantXp(need + 1);
  const s4 = dbg.state();
  ok('레벨업 → growPop amp 0.34 (최대) · why=level', s4.lv === beforeLv + 1 && near(s4.growPop.amp, 0.34, 1e-6) && s4.growPop.why === 'level', s4.growPop);
  ok('레벨업 파티클 ≥ 12', s4.fx.parts >= 12, 'parts=' + s4.fx.parts);
  ok('레벨업 성장 곡선 effTarget 증가', s4.fx.effTarget > s3.fx.effTarget, { before: s3.fx.effTarget, after: s4.fx.effTarget });

  /* 3D 메시 스케일 벡터 — popF 를 실제로 곱하는지 */
  const sc1 = g.a3dDbg.fishScaleVec(1.5, 0, 1);
  const sc2 = g.a3dDbg.fishScaleVec(1.5, 0, 1.15);
  ok('3D fishScaleVec: popF=1 → 기존 크기 그대로', near(sc1[0], 1.5) && near(sc1[1], 1.5) && near(sc1[2], 1.5), sc1);
  ok('3D fishScaleVec: popF=1.15 → x/y/z 모두 1.15× 확대', near(sc2[0], 1.725) && near(sc2[1], 1.725) && near(sc2[2], 1.725), sc2);

  /* 성장 곡선 단조 */
  let mono = true; for (let lv = 1; lv < 30; lv++) { if (!(dbg.sizeFor(lv + 1) > dbg.sizeFor(lv)) || !(dbg.need(lv + 1) >= dbg.need(lv))) mono = false; }
  ok('포식 성장 곡선(크기·필요 XP) 단조 증가', mono, { s1: dbg.sizeFor(1), s5: dbg.sizeFor(5), s30: dbg.sizeFor(30) });
}

/* ================================================================ 3) 알까기(부화) 능력치·희귀도 1:1 */
console.log('\n[3] 알 8종 — 카드 표기 ↔ 실제 능력치/확률 1:1');
{
  const probe = startGame(11);
  const tiers = probe.dbg.state().eggUi.tiers;
  const soft = (m, span) => { const e = Math.max(0, (m || 1) - 1); return 1 + span * e / (e + span); };
  let descOk = true; const descErr = [];
  for (const t of tiers) {
    const mStat = String(t.desc).match(/(전체|1종) \+(\d+)%/);
    if (!mStat || mStat[1] !== (t.stat.all ? '전체' : '1종') || +mStat[2] !== t.stat.pct) { descOk = false; descErr.push(t.k + ' stat desc mismatch ' + t.desc); }
    const checks = [['희귀', 'rare'], ['전설', 'legendary'], ['신화', 'mythic']];
    for (const [ko, key] of checks) {
      const m = String(t.desc).match(new RegExp(ko + ' (\\d+(?:\\.\\d+)?)%'));
      if (m) { const shown = +m[1]; const actual = (t.vodds[key] || 0) * 100; if (Math.abs(shown - actual) > 1e-6) { descOk = false; descErr.push(t.k + ' ' + ko + ' desc ' + shown + ' ≠ ' + actual); } }
    }
    const oSum = Object.values(t.odds).reduce((a, b) => a + b, 0), vSum = Object.values(t.vodds).reduce((a, b) => a + b, 0);
    if (Math.abs(oSum - 1) > 1e-6 || Math.abs(vSum - 1) > 1e-6) { descOk = false; descErr.push(t.k + ' odds sum ' + oSum + '/' + vSum); }
  }
  ok('카드 문구의 능력치 % · 변종 확률 % = 실제 stat/vodds 와 1:1, 확률 합 1', descOk, descErr.join(' | '));

  let statOk = true; const statErr = [];
  for (const t of tiers) {
    const g = startGame(31);
    const dbg = g.dbg;
    dbg.addCoins(5000);
    const before = dbg.eggStats();
    /* 부화 연출 DOM — 결과 카드 HTML 에 알 능력치 줄이 실제로 렌더되는지 확인하기 위해 미리 등록 */
    g.doc._els['aegPlay'] = { hidden: false, classList: { add() {}, remove() {} } };
    g.doc._els['aegPlayRes'] = { innerHTML: '' };
    const r = dbg.eggHatch(t.k);
    const after = dbg.eggStats();
    if (!r) { statOk = false; statErr.push(t.k + ' hatch null'); continue; }
    const dPct = {}; for (const k of ['growth', 'speed', 'xpMul']) dPct[k] = after.pct[k] - before.pct[k];
    const changed = ['growth', 'speed', 'xpMul'].filter(k => dPct[k] !== 0);
    if (t.stat.all) {
      if (changed.length !== 3 || !changed.every(k => dPct[k] === t.stat.pct)) { statOk = false; statErr.push(t.k + ' all stats expected +' + t.stat.pct + ' got ' + JSON.stringify(dPct)); }
    } else {
      if (changed.length !== 1 || dPct[changed[0]] !== t.stat.pct) { statOk = false; statErr.push(t.k + ' single stat expected +' + t.stat.pct + ' got ' + JSON.stringify(dPct)); }
      if (r.statKeys.length !== 1 || r.statKeys[0] !== changed[0]) { statOk = false; statErr.push(t.k + ' result statKeys ' + JSON.stringify(r.statKeys) + ' vs ' + changed); }
    }
    if (after.tierN[t.k] !== 1) { statOk = false; statErr.push(t.k + ' tierN=' + after.tierN[t.k]); }
    if (r.statPct !== t.stat.pct) { statOk = false; statErr.push(t.k + ' result statPct=' + r.statPct); }
    /* v146(#65465): 표시 능력치(종+변종) ↔ 실제 G.stats 공식 1:1 — 이번 판 출전 물고기(runSkin, 고정)의 보너스 기준 */
    const bt = g.D.V106.aquaVariants.bonus(dbg.state().aquaSkin);
    const expG = +soft(1 * (1 + after.pct.growth / 100) * (1 + bt.growth / 100), 0.85).toFixed(4);
    const expS = +soft(1 * (1 + after.pct.speed / 100) * (1 + bt.speed / 100), 0.55).toFixed(4);
    const expX = +soft(1 * (1 + after.pct.xpMul / 100) * (1 + bt.xpMul / 100), 1.0).toFixed(4);
    if (!near(after.stats.growth, expG, 1e-4) || !near(after.stats.speed, expS, 1e-4) || !near(after.stats.xpMul, expX, 1e-4)) {
      statOk = false; statErr.push(t.k + ' stats ' + JSON.stringify(after.stats) + ' expected ' + JSON.stringify({ growth: expG, speed: expS, xpMul: expX }));
    }
    /* v146(#65465): 부화 결과는 보유 목록에만 추가 — 이번 판 출전 물고기(runSkin)는 끝까지 고정(변신 0) */
    const vKey = r.key;
    if (dbg.state().aquaSkin !== 'clownfish_common') { statOk = false; statErr.push(t.k + ' run fish changed ' + dbg.state().aquaSkin + ' ≠ clownfish_common'); }
    if (dbg.state().aquaSkins.indexOf(vKey) < 0) { statOk = false; statErr.push(t.k + ' hatched fish not owned ' + vKey); }
    const vi = dbg.state().variant;
    if (!vi || vi.bonusPct.speed !== bt.speed || vi.bonusPct.growth !== bt.growth || vi.bonusPct.xpMul !== bt.xpMul) { statOk = false; statErr.push(t.k + ' variantInfo mismatch ' + JSON.stringify(vi && vi.bonusPct) + ' vs ' + JSON.stringify(bt)); }
    /* 부화 결과 카드 HTML 에 알 능력치 줄이 실제로 렌더되는지 */
    dbg.eggSkip();
    const html = g.doc._els['aegPlayRes'].innerHTML || '';
    if (html.indexOf('알 능력치: ') < 0 || html.indexOf(r.statLine) < 0) { statOk = false; statErr.push(t.k + ' reveal html missing statLine: ' + r.statLine); }
    /* 연속 부화: 누적 pct 가 같은 값만큼 정확히 증가 */
    const b2 = dbg.eggStats(); const r2 = dbg.eggHatch(t.k); const a2 = dbg.eggStats();
    const d2 = { growth: a2.pct.growth - b2.pct.growth, speed: a2.pct.speed - b2.pct.speed, xpMul: a2.pct.xpMul - b2.pct.xpMul };
    const exp2 = t.stat.all ? { growth: t.stat.pct, speed: t.stat.pct, xpMul: t.stat.pct } : null;
    if (exp2 ? !(d2.growth === exp2.growth && d2.speed === exp2.speed && d2.xpMul === exp2.xpMul) : (Object.values(d2).filter(v => v === t.stat.pct).length !== 1 || Object.values(d2).filter(v => v !== 0).length !== 1)) {
      statOk = false; statErr.push(t.k + ' second hatch delta ' + JSON.stringify(d2));
    }
    if (r2 && r2.statPct !== t.stat.pct) { statOk = false; statErr.push(t.k + ' second statPct ' + r2.statPct); }
  }
  ok('알 8종 × (능력치 누적 pct · tierN · stats 공식 · 착용 bonusPct · 결과 카드 statLine) 1:1', statOk, statErr.slice(0, 4).join(' | '));

  /* 희귀도(등급·변종) 표본 분포 = 카드 확률 (N=4000, 허용 ±3%p) */
  const g = startGame(101);
  const VAR = g.D.V106.aquaVariants;
  let distOk = true; const distErr = [];
  for (const t of tiers) {
    const N = 4000; const vc = {}, gc = {};
    for (let i = 0; i < N; i++) {
      const v = g.dbg.rollVariant(t.k); vc[v] = (vc[v] || 0) + 1;
      const sp = g.dbg.rollSpecies(t.k); const grade = VAR.species[sp].grade; gc[grade] = (gc[grade] || 0) + 1;
    }
    for (const [k, p] of Object.entries(t.vodds)) { const obs = (vc[k] || 0) / N; if (Math.abs(obs - p) > 0.03) { distOk = false; distErr.push(t.k + ' variant ' + k + ' obs ' + obs.toFixed(3) + ' vs ' + p); } }
    for (const [k, p] of Object.entries(t.odds)) { const obs = (gc[k] || 0) / N; if (Math.abs(obs - p) > 0.03) { distOk = false; distErr.push(t.k + ' grade ' + k + ' obs ' + obs.toFixed(3) + ' vs ' + p); } }
  }
  ok('알 8종 변종·종 등급 표본 분포 = 카드 확률 (N=4000, ±3%p)', distOk, distErr.slice(0, 4).join(' | '));
}

/* ================================================================ 4) 은신처 — 투명도 ≥0.65 · 공격 가능 상태 유지 */
console.log('\n[4] 은신처 — 완전 사라짐 0(≥0.65) · 숨어도 공격 가능');
{
  const g = startGame(5);
  const ho = g.rel.hiddenOpacity, ho3 = g.a3dDbg.hiddenOpacity();
  ok('은신 최소 투명도 0.65 이상 (v106)', ho >= 0.65, ho);
  ok('v106·v108 은신 투명도 1:1', ho === ho3, { v106: ho, v108: ho3 });
  { const s108 = fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8'); const s106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
    ok('3D 은신 재질: opacity = HIDDEN_OPACITY(0) 전환 · 0.65 미만 없음', /m\.opacity = _hidNow \? HIDDEN_OPACITY : 1/.test(s108) && /const HIDDEN_OPACITY = 0\.70/.test(s108));
    ok('2D 폴백도 은신 중 globalAlpha = AQ_HIDDEN_OPACITY(0.70)', /x\.globalAlpha = G\.hidden \? AQ_HIDDEN_OPACITY : 1/.test(s106)); }
  ok('aqPerceives: 은신 중이어도 인식/포식 가능 (항상 true)', g.rel.perceives(null, true, 's-plank') === true && g.rel.perceives('s-plank', true, null) === true && g.dbg.perceives('a', true, 'b') === true);

  /* 은신 상태 진입 + 은신 중 공격(먹이 섭식) 가능 */
  const dbg = g.dbg;
  dbg.movePlayer(8760, 9510); g.step(2, 1 / 60);
  const s0 = dbg.state();
  ok('은신처(s-plank) 안 → hidden=true', s0.hidden === true && s0.hideId === 's-plank', { hidden: s0.hidden, hideId: s0.hideId });
  dbg.spawnAt('shrimp', s0.player.x + 4, s0.player.y); g.step(2, 1 / 60);
  const s1 = dbg.state();
  ok('은신 중에도 공격(섭식) 가능 — eats 증가', s1.eats > s0.eats && s1.hidden === true, { eats: s0.eats + '→' + s1.eats, hidden: s1.hidden });

  /* 은신 중인 플레이어도 밖의 큰 포식자가 먹을 수 있다 (숨어도 보여야 공격) */
  const cx = 8760, cy = 9510, rr = 136;
  dbg.setRival(0, cx, cy - rr - 5, 260);
  dbg.movePlayer(cx, cy - rr + 20);
  g.step(1, 1 / 60);
  const s2 = dbg.state();
  ok('은신 중 플레이어 = 큰 포식자 공격 가능 상태', s2.hidden === true && s2.rivals[0].cm > s2.cm, { hidden: s2.hidden, pCm: s2.cm, rCm: s2.rivals[0].cm });
  let eaten = false;
  for (let i = 0; i < 240 && !eaten; i++) {
    dbg.setRival(0, cx, cy - rr - 5, 260); dbg.movePlayer(cx, cy - rr + 20); g.step(1, 1 / 60);
    const st = dbg.state(); if (!st) break;
    if (st.outcome === 'eaten' || st.endReason && String(st.endReason).indexOf('eaten') === 0) eaten = true;
  }
  ok('은신 중에도 큰 포식자가 실제로 삼킴(보호 무적 0)', eaten, 'eaten=' + eaten);
}

/* ================================================================ 5) 시야 — 최소 축소에서도 바닥 상시 노출 */
console.log('\n[5] 최소 축소 시야 — 해저 바닥 상시 노출 (2D·3D 1:1)');
{
  const g = startGame(7);
  const dbg = g.dbg;
  const s0 = dbg.state();
  ok('기본 시야에서도 바닥 띠 > 0 (시작 화면)', s0.view.floorBand > 0.05, s0.view);
  dbg.setZoom(0.08);
  let bands = [], minBand = 1, maxVh = 0;
  for (const y of [120, 3000, 5000, 8000, 9800]) {
    dbg.movePlayer(9000, y);
    g.step(200, 1 / 60);
    const s = dbg.state();
    bands.push({ y: y, floorBand: s.view.floorBand, playerY: Math.round(s.view.playerScreenY), viewH: s.view.viewH });
    minBand = Math.min(minBand, s.view.floorBand); maxVh = Math.max(maxVh, s.view.viewH);
  }
  ok('최소 축소 시야 상한 = AQ_VIEW_MAX_LOG 이하', maxVh <= s0.view.viewMaxLog + 2, { maxVh: maxVh, viewMaxLog: s0.view.viewMaxLog });
  ok('최소 축소에서 어느 위치든 바닥 띠 ≥ 0.15 (상시 노출)', minBand >= 0.15, bands);
  ok('최소 축소에서도 플레이어 화면 안(0~AQH)', bands.every(b => b.playerY > 0 && b.playerY < s0.view.AQH), bands.map(b => b.playerY));

  /* 3D 카메라 클램프도 같은 시야 상한·바닥 띠 */
  const vmax = g.rel.viewMaxW, vmax3 = g.a3dDbg.viewMaxW();
  ok('v106·v108 최대 시야 상한 1:1', near(vmax, vmax3, 1e-6), { v106: +vmax.toFixed(4), v108: +vmax3.toFixed(4) });
  const cc = g.a3dDbg.camClamp(vmax3, -100);
  ok('3D 최대 시야: 카메라 상·하한 고정(span≈0) · 중간 고정', cc.span < 1e-6 && near(cc.y, cc.lo, 1e-6), cc);
  const bot = (-(10000 / 2) * 0.01 - 0.2) + 0.15; /* BED_Y + 0.15 = -50.05 (v108 TANK_BOT) */
  const floorLineW = bot - 0.17; /* 보수적으로 TANK_BOT 아래 0.17 world 에 바닥 메시 */
  const band3 = 1 - ((cc.y - floorLineW) / vmax3 + 0.5);
  ok('3D 최대 시야 바닥 띠 ≥ 0.15', band3 >= 0.15, +band3.toFixed(4));

  /* viewMath 경계값: 최대 시야에서 상·하한 동일(고정) */
  const vm = dbg.viewMath(g.rel.viewMaxLog, 9000);
  ok('v106 viewMath 최대 시야: 고정·바닥 띠 ≈0.159', near(vm.min, vm.max, 1e-3) && vm.floorBand >= 0.15, vm);
}

/* ================================================================ 6) 실시간 미니 순위 박스 동기화 · 스크롤 유지 */
console.log('\n[6] 실시간 미니 순위 스크롤 박스 — 동기화 · 스크롤 위치 유지');
{
  const g = startGame(13);
  const dbg = g.dbg;
  g.step(2, 1 / 60);
  const el = g.doc._els['aqRankMini'];
  ok('미니 순위 박스 DOM 생성', !!el && !!el._list, !!el);
  const list = el && el._list;
  const st0 = dbg.state();
  const html0 = list ? list.innerHTML : '';
  ok('첫 동기화: 미니 박스 행 수 = 실시간 순위 인원', st0.rankMini.rows === st0.rankCount && (html0.match(/aqrm-row/g) || []).length === st0.rankCount, { rows: st0.rankMini.rows, rankCount: st0.rankCount, htmlRows: (html0.match(/aqrm-row/g) || []).length });
  ok('내 행 포함 · cm 내림차순 정렬', /aqrm-row me/.test(html0) && st0.allRanks.every((r, i, a) => i === 0 || a[i - 1].cm >= r.cm), st0.allRanks.slice(0, 4));
  /* 스크롤 위치 유지 + 라이벌 cm 변경 시 즉시 동기화 */
  list.scrollTop = 37;
  dbg.setRival(0, 100, 100, 400);
  g.step(2, 1 / 60);
  const st1 = dbg.state();
  ok('순위 변동 후 미니 박스 HTML 갱신', list.innerHTML !== html0 && list.innerHTML === dbg.rankMiniHtml(), { changed: list.innerHTML !== html0, synced: list.innerHTML === dbg.rankMiniHtml() });
  ok('갱신 중에도 스크롤 위치 유지(37)', list.scrollTop === 37, list.scrollTop);
  ok('갱신 후 행 수·내 행 cm = 실시간 순위', st1.rankMini.rows === st1.rankCount && st1.rankMini.meRow.cm === st1.cm, { me: st1.rankMini.meRow, cm: st1.cm });
  /* 0.35초 주기 갱신과도 동기화 유지 */
  dbg.setRival(1, 100, 100, 380); g.step(30, 1 / 60);
  const st2 = dbg.state();
  ok('0.35초 주기 갱신 후에도 HTML = aqRankMiniHtml · 스크롤 유지', list.innerHTML === dbg.rankMiniHtml() && list.scrollTop === 37, { synced: list.innerHTML === dbg.rankMiniHtml(), scroll: list.scrollTop, me: st2.rankMini.meRow });
  ok('순위 박스 표시 값 = 실제 aqRanking(cm)', st2.allRanks.length === st2.rankMini.rows && st2.top5[0].cm === st2.allRanks[0].cm, { top: st2.top5[0], rank0: st2.allRanks[0] });
}

console.log('\n============================');
console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
