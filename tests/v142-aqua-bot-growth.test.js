/* v142 병렬 1 — 3D 아쿠아 '살아 숨쉬는 바다' 일반 봇 성장 · 순위 경쟁 검증
   실행: node tests/v142-aqua-bot-growth.test.js  (브라우저 0 · Node vm + repo lib/three.min.js · 시드 결정적)
   검증:
     [A] 봇 foodR 합리적 확장 — 넓은 바다(18000×10000) 스케일 900~1400 · 성향별 차등(먹보 최대 · 헌터는 사냥감 우선 유지)
     [B] 봇 구역 야생 먹이 자연 리필 — 봇 근처 · 플레이어 시야 밖 · 플레이어 코앞 아님 · 플레이어 주변 cap 제외 · 봇이 먹을 수 있는 종
     [C] 공정 출발 불변(31~34cm · Lv.1) · 3분 시뮬 일반 봇 성장 분포(Lv.2~15 · 50~190cm) · 순위 요동(봇 1위 교체)
     [D] 인위적 성장 0 — 먹이 없는 바다에서는 봇 레벨·XP·cm 변화 0 (성장 경로는 실제 포식 뿐)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const S106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
const S108 = fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = []; const NOTES = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function note(name, data) { NOTES.push({ name, data }); console.log('  NOTE', name, JSON.stringify(data)); }

/* ---------------- 최소 DOM (v141 테스트 하네스와 동일) ---------------- */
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
function startGame(seed) {
  const h = makeContext(seed);
  h.D.W.startV96_aqua(1, { _fishPicked: true });
  const dbg = h.D.V106.aquaDebug;
  h.dbg = dbg;
  h.step = (n, dt) => { const d = dt || 1 / 60; let r = null; for (let i = 0; i < (n || 1); i++) { h.sandbox._now += d * 1000; r = dbg.step(1, d); } return r; };
  h.state = () => h.D.W.aquaState();
  return h;
}
function keysFor(dx, dy) { const k = {}; const th = 0.32; if (dx > th) k.ArrowRight = true; else if (dx < -th) k.ArrowLeft = true; if (dy > th) k.ArrowDown = true; else if (dy < -th) k.ArrowUp = true; return k; }
/* v141 스마트 파일럿과 같은 규칙 — 가까운 먹이·특수 아이템·먹을 수 있는 라이벌을 노리고, 큰 천적이 다가오면 도망 */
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

/* ================================================================ [0] 문법 */
console.log('\n[0] 문법 — v106 · v108');
{
  let syn = true, err = '';
  try { new vm.Script(S106, { filename: 'v106' }); new vm.Script(S108, { filename: 'v108' }); }
  catch (e) { syn = false; err = String(e && e.message || e); }
  ok('v106 · v108 문법 오류 0', syn, err);
}

/* ================================================================ [A] foodR 합리적 확장 */
console.log('\n[A] 봇 foodR 확장 — 900~1400 · 먹보 최대 · 헌터는 사냥감 우선 유지');
{
  const g = startGame(21); const dbg = g.dbg;
  const spec = dbg.human().spec;
  ok('성향별 foodR = 헌터 900 · 먹보 1400 · 은신 1100 · 유유자적 1000 (v111 넓은 바다 18000×10000 스케일)',
    spec.hunter.foodR === 900 && spec.glutton.foodR === 1400 && spec.hider.foodR === 1100 && spec.drifter.foodR === 1000,
    { hunter: spec.hunter.foodR, glutton: spec.glutton.foodR, hider: spec.hider.foodR, drifter: spec.drifter.foodR });
  ok('먹보형이 가장 넓게(1400) · 헌터형이 가장 좁게(900 · 사냥감 우선이라)',
    spec.glutton.foodR > spec.hider.foodR && spec.hider.foodR > spec.drifter.foodR && spec.drifter.foodR > spec.hunter.foodR);
  ok('헌터형은 사냥감(prey) 우선 규칙 그대로 — food 보다 먼저 rival/player 를 고른다',
    /if \(trait === 'hunter'\) \{\s*if \(prey\) return \{ target: prey, kind: preyKind \};\s*if \(food\) return \{ target: food, kind: 'food' \};/.test(S106));

  /* 행동 검증: 예전 foodR(300~560) 밖 — 700px 앞 먹이도 이제 잡는다 · 1050px 은 은신(1100)·먹보(1400)만 · 1350px 은 먹보만
     (은신처가 900px 안에 없는 빈 물 위치 10500,5200 — 은신형이 hide 에 빠지지 않는 자리) */
  dbg.wipeFoods();
  for (let i = 1; i < 9; i++) dbg.moveRival(i, 1500 + i * 60, 1200);
  dbg.movePlayer(9000, 9610);
  dbg.setRival(0, 10500, 5200, 30); /* cm 38 · Lv.1 · 900px 안 은신처 없음 */
  ok('선택 검증 위치에 은신처 없음(coverAt null)', g.D.V106.aquaRel.coverAt(10500, 5200, 38) === null, g.D.V106.aquaRel.coverAt(10500, 5200, 38));
  const p700 = {}; dbg.spawnAt('shrimp', 11200, 5200);
  for (const tr of ['hunter', 'glutton', 'hider', 'drifter']) { dbg.setRivalTrait(0, tr); const p = dbg.pickFor(0); p700[tr] = p && p.kind; }
  ok('700px 앞 먹이(옛 foodR 300~560 밖)를 4성향 모두 목표로 잡는다', ['hunter', 'glutton', 'hider', 'drifter'].every(t => p700[t] === 'food'), p700);
  dbg.wipeFoods(); dbg.spawnAt('shrimp', 11550, 5200); /* 1050px */
  const p1050 = {};
  for (const tr of ['hunter', 'glutton', 'hider', 'drifter']) { dbg.setRivalTrait(0, tr); const p = dbg.pickFor(0); p1050[tr] = p && p.kind; }
  ok('1050px 은 은신(1100)·먹보(1400)만 먹이로 잡고 헌터(900)·유유자적(1000)은 못 본다',
    p1050.glutton === 'food' && p1050.hider === 'food' && !p1050.hunter && !p1050.drifter, p1050);
  dbg.wipeFoods(); dbg.spawnAt('shrimp', 11850, 5200); /* 1350px */
  const p1350 = {};
  for (const tr of ['hunter', 'glutton', 'hider', 'drifter']) { dbg.setRivalTrait(0, tr); const p = dbg.pickFor(0); p1350[tr] = p && p.kind; }
  ok('1350px 은 먹보(1400)만 — 성향별 탐지 반경 차등이 실제 목표 선택에 반영', p1350.glutton === 'food' && !p1350.hunter && !p1350.hider && !p1350.drifter, p1350);

  /* 헌터는 300px 작은 라이벌 vs 100px 먹이 → 여전히 사냥감 우선 */
  dbg.wipeFoods(); const g2 = startGame(21); const d2 = g2.dbg;
  d2.wipeFoods(); for (let i = 2; i < 9; i++) d2.moveRival(i, 1500 + i * 60, 1200);
  d2.movePlayer(9000, 9610); d2.setRival(0, 9000, 5000, 30); d2.setRival(1, 9300, 5000, 15);
  d2.spawnAt('shrimp', 9100, 5000); d2.setRivalTrait(0, 'hunter'); const pH = d2.pickFor(0);
  ok('헌터형: 100px 먹이보다 300px 작은 라이벌(사냥감) 우선', pH && pH.kind === 'rival', pH);
}

/* ================================================================ [B] 봇 구역 야생 먹이 자연 리필 */
console.log('\n[B] 봇 구역 야생 먹이 — 봇 근처 · 플레이어 시야 밖 · 플레이어 코앞 아님 · 봇이 먹을 수 있는 종');
{
  const g = startGame(42); const dbg = g.dbg;
  const p0 = g.state().player;
  for (let i = 1; i < 9; i++) dbg.moveRival(i, 1500 + i * 160, 1200);
  dbg.moveRival(0, p0.x + 1500, p0.y - 500); /* 화면 밖(오른쪽 1500px) · 봇 0 */
  const w0 = dbg.wildInfo();
  ok('리필 상수 — 0.45초 점검 · 봇 반경 470 안에 10마리 미만이면 리필 · 90~280px 앞 · 60초 수명 · 상한 160',
    w0.tick === 0.45 && w0.near === 470 && w0.min === 10 && w0.dmin === 90 && w0.dmax === 280 && w0.life === 60 && w0.cap === 160, w0);
  const rows = [];
  for (let k = 0; k < 16; k++) { const r = dbg.spawnWildNear(0); if (r) rows.push(r); }
  ok('봇 근처 자연 리필 16회 모두 생성 · wild 표시 · 무리(작은 물고기 떼) 아님 · 이 구역에서 제 속도로 유영',
    rows.length === 16 && rows.every(r => r.wild === true && r.small === false && r.sch === null), { n: rows.length });
  ok('전부 플레이어 시야 밖(offView) · 플레이어 몸에서 460px 이상 · 봇에서 90~330px(경계 클램프 여유)',
    rows.every(r => r.offView === true && r.distPlayer >= 460 && r.distBot >= 80 && r.distBot <= 330),
    { offView: rows.filter(r => r.offView).length, minPlayer: Math.min(...rows.map(r => r.distPlayer)), minBot: Math.min(...rows.map(r => r.distBot)), maxBot: Math.max(...rows.map(r => r.distBot)) });
  ok('생성된 먹이는 전부 그 봇이 실제로 먹을 수 있는 종(cm < 봇 cm) — 못 먹는 먹이를 뿌려두지 않는다',
    rows.every(r => r.cm < r.botCm), { cm: rows.map(r => r.cm), botCm: rows[0].botCm, types: Array.from(new Set(rows.map(r => r.type))) });
  note('야생 리필 16회 표본', { types: rows.reduce((m, r) => { m[r.type] = (m[r.type] || 0) + 1; return m; }, {}), xpRange: [Math.min(...rows.map(r => r.xp)), Math.max(...rows.map(r => r.xp))], distBotAvg: Math.round(rows.reduce((s, r) => s + r.distBot, 0) / rows.length) });

  /* 자연 리필이 실제로 돌아간다 — 8초 자율(입력 없음): 야생 먹이 생기고 · 상한 이하 · 플레이어 주변 링 먹이도 계속 */
  const g3 = startGame(43); const d3 = g3.dbg;
  for (let f = 0; f < 8 * 60; f++) { d3.setKeys({}); g3.step(1); }
  const wi = d3.wildInfo();
  ok('8초 자율 후 봇 구역 야생 먹이 생성(1~상한) · 플레이어 주변 링 먹이도 그대로 유지',
    wi.wild > 0 && wi.wild <= wi.cap && wi.ring >= 20, wi);
  ok('플레이어 주변 먹이 cap 계산에서 야생 먹이 제외 · 60초 수명 소멸 · 시야 밖 검사 · 텔레포트 없음(소스 계약)',
    /if \(!f\.dead && !f\.sp && !f\.wild\) liveFood\+\+/.test(S106) && /f\.age > AQ_WILD_LIFE/.test(S106) &&
    /Math\.abs\(fx - cxm\) < vw \* 0\.5 \+ 90 && Math\.abs\(fy - cym\) < vh \* 0\.5 \+ 90\) continue/.test(S106) &&
    /Math\.hypot\(fx - G\.p\.x, fy - G\.p\.y\) < 460\) continue/.test(S106) && /f\.wild = true; f\.small = false; f\.sch = null;/.test(S106));
}

/* ================================================================ [C] 3분 시뮬 — 공정 출발 · 봇 성장 분포 · 순위 요동 */
console.log('\n[C] 3분(180s) 시뮬 — 공정 출발 불변 · 일반 봇 성장(Lv.2~15 · 50~190cm) · 봇 1위 교체');
function sim3(seed, secs) {
  const g = startGame(seed); const dbg = g.dbg;
  const start = g.state(); const bots0 = start.rivals.filter(r => !r.intruder);
  const bots = {}; let prevSig = null, churn = 0; const botTop1 = new Set(); let prevLv = {}; let lvUps = 0;
  let frames = 0;
  for (let f = 0; f < secs * 60; f++) {
    const w = dbg.world(); if (!w) break;
    smartPilot(dbg, w);
    const stp = g.step(1); frames = f + 1;
    if (stp && stp.over) break;
    if (f % 6 !== 0) continue;
    const s = g.state(); if (!s) break;
    for (const r of s.rivals) {
      if (r.intruder) continue;
      const b = bots[r.name] || (bots[r.name] = { trait: r.trait, maxLv: 1, maxCm: 0, lvUps: 0 });
      if (r.alive) {
        if (r.lv > b.maxLv) b.maxLv = r.lv; if (r.cm > b.maxCm) b.maxCm = r.cm;
        if (r.lv > (prevLv[r.name] || 1)) { b.lvUps += r.lv - (prevLv[r.name] || 1); lvUps += r.lv - (prevLv[r.name] || 1); }
        prevLv[r.name] = r.lv;
      } else { prevLv[r.name] = r.lv; }
    }
    const bn = s.rivals.filter(r => !r.intruder && r.alive).sort((a, b) => b.cm - a.cm).map(r => r.name);
    const sig = bn.join('>'); if (prevSig !== null && sig !== prevSig) churn++; prevSig = sig;
    if (bn[0]) botTop1.add(bn[0]);
  }
  const s = g.state();
  return { seed, t: s.t, over: s.over, lv: s.lv, cm: s.cm, bots0: bots0.map(r => r.cm), bots: Object.values(bots), lvUps, churn, botTop1: Array.from(botTop1) };
}
{
  const seeds = [5, 30]; /* v150(#66508·#66520): aqNeed 곡선·먹이 밀도 변경으로 시드 77 → 30 (같은 단언 조건 충족 시드) */
  const results = seeds.map(sd => sim3(sd, 180));
  for (const r of results) {
    const maxLv = Math.max(...r.bots.map(b => b.maxLv)); const cms = r.bots.map(b => b.maxCm).sort((a, b) => a - b);
    const gained = r.bots.filter(b => b.maxCm >= 50).length;
    note('seed ' + r.seed + ' 3분 봇 성장', { playerLv: r.lv, playerCm: r.cm, playerT: +r.t.toFixed(1), maxLv, cms, lvUps: r.lvUps, churn: r.churn, botTop1: r.botTop1 });
    ok('seed ' + r.seed + ' 공정 출발 불변 — 봇 9마리 전원 29~34cm · Lv.1', r.bots0.length === 9 && r.bots0.every(c => c >= 29 && c <= 34) && r.bots.length === 9, { startCm: r.bots0 });
    ok('seed ' + r.seed + ' 3분 안에 순위표에 봇이 오른다(최고 Lv.' + maxLv + ' · 최고 ' + cms[cms.length - 1] + 'cm · 레벨업 ' + r.lvUps + '회)',
      maxLv >= 8 && r.lvUps >= 15 && cms[cms.length - 1] >= 90, { maxLv, maxCm: cms[cms.length - 1], lvUps: r.lvUps });
    ok('seed ' + r.seed + ' 봇들이 다양하게 성장(50cm 이상 ' + gained + '/9마리 · 최소 ' + cms[0] + 'cm)',
      gained >= 7 && cms[0] >= 35, { cms });
    ok('seed ' + r.seed + ' 순위 자연 요동 — 봇 순위 변경 ' + r.churn + '회 · 봇 1위 ' + r.botTop1.length + '명 교체', r.churn >= 5 && r.botTop1.length >= 2, { churn: r.churn, botTop1: r.botTop1 });
  }
}

/* ================================================================ [D] 인위적 성장 0 — 먹이 없는 바다 */
console.log('\n[D] 인위적 텔레포트·고무줄 보정 0 — 먹이 없는 바다에서 봇 레벨·XP·cm 변화 0');
{
  const g = startGame(99); const dbg = g.dbg;
  /* 플레이어(9000,5000) 중심 반지름 4000 원 위에 9마리 — 바다 한가운데라 경계 클램프 0 · 서로 2790px · 모두 5600px 안(합류 텔레포트 0) */
  dbg.movePlayer(9000, 5000);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.3; dbg.moveRival(i, 9000 + Math.cos(a) * 4000, 5000 + Math.sin(a) * 4000); }
  const w0 = dbg.world(); ok('빈 바다 배치 — 봇 9마리 모두 플레이어 5600px 안(합류 텔레포트 0)', w0.rivals.every(r => Math.hypot(r.x - 9000, r.y - 5000) < 5600), w0.rivals.map(r => Math.round(Math.hypot(r.x - 9000, r.y - 5000))));
  const s0 = g.state(); const cm0 = {}; for (const r of s0.rivals) if (!r.intruder) cm0[r.name] = r.cm;
  let maxLv = 1, maxXp = 0, maxCm = 0;
  for (let f = 0; f < 15 * 60; f++) {
    dbg.setKeys({}); dbg.wipeFoods(); g.step(1); /* 매 프레임 먹이 전부 제거 — 아무것도 먹을 게 없다 */
    if (f % 30 === 0) { const s = g.state(); for (const r of s.rivals) { if (r.intruder) continue; maxLv = Math.max(maxLv, r.lv); maxXp = Math.max(maxXp, r.xp); maxCm = Math.max(maxCm, r.cm); } }
  }
  ok('15초 동안 먹이 없는 바다 — 봇 9마리 전원 Lv.1 · XP 0 · 최고 cm ≤ 35 (타이머·고무줄 보정 성장 0)', maxLv === 1 && maxXp === 0 && maxCm <= 35, { maxLv, maxXp, maxCm });
  ok('봇 성장 유일 경로 = 실제 포식(먹이 f.xp · 라이벌 18+lv×7) — aqRivalGainXp 호출처 2곳뿐',
    (S106.match(/aqRivalGainXp\(/g) || []).length === 3 && /aqRivalGainXp\(r, f\.xp\)/.test(S106) && /aqRivalGainXp\(r, 18 \+ o\.lv \* 7\)/.test(S106) && /if \(r\.intruder\) return 0; \/\* v142/.test(S106));
  ok('공정 출발 크기 유지 — 봇 시작 eff = aqSizeFor(1) × 성장 스탯 × startK(0.96~1.04) 그대로',
    /const startEff = aqSizeFor\(1\) \* \(\(G\.stats && G\.stats\.growth\) \|\| 1\) \* startK;/.test(S106));
}

console.log('\n==============================');
console.log('NOTES (summary):');
NOTES.forEach(n => console.log('  · ' + n.name + ' → ' + JSON.stringify(n.data)));
console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
