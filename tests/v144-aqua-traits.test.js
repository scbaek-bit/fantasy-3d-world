/* v144 병렬 3 — 『오션 먹방!』 물고기 고유 특성 · 몸집 성장 배지 검증
   실행: /workspace/.tools/node/bin/node tests/v144-aqua-traits.test.js   (브라우저 0 · Node vm + repo lib/three.min.js · 시드 결정적)
   검증:
     [0] 문법 — petland-aqua-traits.js · petland-v108-aqua3d.js 부트스트랩 · index.html/v106 무접촉
     [A] 고유 특성 51종 전원 배정(6종 · 수치 8~12%) · 실제 종 보너스 1회만 가산 · 희귀종 차별화 유지
     [B] 실게임 반영 — 성장 +10%(blue_tang) · 빠른 대시 +10%(clownfish · maxSpd) · XP +12%(tetra) · 광란 충전↑ +10%(piranha 실제 게이지)
     [C] 물고기 선택 모달 — 카드별 특성 칩 1줄 · 선택 카드 #0F766E+✓ · 시작하기! 버튼 · 선택→출발 흐름
     [D] 몸집 단계 치어→성장기(60)→포식자(100)→바다의 왕(160) · 축하 배지 "진화! 100cm 돌파" · 왕관/별 추적 · 이름표 8px 간격 불변
     [E] CSS/에셋 규격 — 안여백(칩 5/10·버튼 9/14·keep-all) · 기존 치비 아이콘만 재사용(신규 이미지 0)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const S106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
const S108 = fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8');
const SAT = fs.readFileSync(path.join(ROOT, 'js/petland-aqua-traits.js'), 'utf8');
const CSS = fs.readFileSync(path.join(ROOT, 'style-v144-aqua-traits.css'), 'utf8');
const INDEX = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = []; const NOTES = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function note(name, data) { NOTES.push({ name, data }); console.log('  NOTE', name, JSON.stringify(data)); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);
/* aqApplyEggStats 의 소프트 캡 — 트레이트 실제 반영 기대값 계산용 (v111 공식 그대로) */
const soft = (m, span) => { const e = Math.max(0, (m || 1) - 1); return 1 + span * e / (e + span); };

/* ---------------- 최소 DOM (v142 하네스와 동일) ---------------- */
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
  let html = '';
  let cls = '';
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
  if (opts.ctx2d) {
    sandbox._ctxCalls = [];
    sandbox.CanvasRenderingContext2D = function () {};
    sandbox.CanvasRenderingContext2D.prototype.fillText = function (t, x, y) { sandbox._ctxCalls.push({ op: 'fill', t: String(t), x: x, y: y }); };
    sandbox.CanvasRenderingContext2D.prototype.strokeText = function (t, x, y) { sandbox._ctxCalls.push({ op: 'stroke', t: String(t), x: x, y: y }); };
  }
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
  return { sandbox, D, doc, root, canvas, ctx, canvasEl: canvas };
}
function startGame(seed, skin, opts) {
  const h = makeContext(seed, opts);
  if (skin) { h.D.game.arcade.aquaSkin = skin; h.D.game.arcade.aquaSkins = [skin]; }
  h.AT = h.D.AquaTraits;
  h.D.W.startV96_aqua(1, { _fishPicked: true });
  const dbg = h.D.V106.aquaDebug;
  h.dbg = dbg;
  /* 브라우저와 같은 순서: 우리 rAF(치어 크기 적용) → 게임 aqStep */
  h.step = (n, dt) => { const d = dt || 1 / 60; let r = null; for (let i = 0; i < (n || 1); i++) { h.sandbox._now += d * 1000; try { h.AT.enforceSize(d, h.state()); } catch (e) {} r = dbg.step(1, d); } return r; };
  h.state = () => h.D.W.aquaState();
  return h;
}

/* ================================================================ [0] 문법 · 무접촉 확인 */
console.log('\n[0] 문법 · 부트스트랩 · 무접촉 경계');
{
  let syn = true, err = '';
  try { new vm.Script(SAT, { filename: 'aqua-traits' }); new vm.Script(S108, { filename: 'v108' }); }
  catch (e) { syn = false; err = String(e && e.message || e); }
  ok('petland-aqua-traits.js · petland-v108-aqua3d.js 문법 오류 0', syn, err);
  ok('aqua3d 부트스트랩이 새 모듈·CSS 를 자동 주입 (js/petland-aqua-traits.js · style-v144-aqua-traits.css)',
    /petland-aqua-traits\.js\?v=182/.test(S108) && /style-v144-aqua-traits\.css\?v=182/.test(S108) && /data-aqua-traits/.test(S108));
  ok('index.html 무접촉 — aqua-traits 참조 없음(로드는 aqua3d 부트스트랩이 단독 담당)', !/aqua-traits/.test(INDEX));
  ok('v106 무접촉 — 이름표 밀착 간격 8px 로직 그대로(gapLog: 8 * css2logY · topY - _gapLog)',
    /gapLog: 8 \* css2logY/.test(S106) && /topY != null\) \? \(c\.topY - _gapLog - ph \/ 2\)/.test(S106));
  const SAT_CODE = SAT.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  ok('새 모듈은 이름표를 다시 그리거나 움직이지 않는다 (코드에 캔버스 fillText·aqDrawLabels·G._labels 대입 없음)',
    !/fillText\s*\(/.test(SAT_CODE) && !/aqDrawLabels/.test(SAT_CODE) && !/_labels\s*=/.test(SAT_CODE));
}

/* ================================================================ [A] 특성 51종 · 실제 종 보너스 반영 */
console.log('\n[A] 고유 특성 51종 — 전 종 배정 · ±8~12% 실제 채널만 · 1회만 가산 · 희귀종 차별화 유지');
{
  const h = makeContext(11);
  const AT = h.D.AquaTraits; const vv = h.D.V106.aquaVariants; const sp = vv.species; const ids = Object.keys(sp);
  ok('CPL.AquaTraits 자동 초기화 · applyTraits 1회 완료', !!AT && AT.__v144 === true && AT.applied() === true, { n: ids.length });
  ok('물고기 51종 전원 특성 배정 (SPECIES_TRAIT = AQ_FISH_SPECIES 키와 1:1)', ids.length === 51 && ids.every(id => typeof AT.SPECIES_TRAIT[id] === 'string' && AT.TRAITS[AT.SPECIES_TRAIT[id]]), { missing: ids.filter(id => !AT.SPECIES_TRAIT[id]) });
  ok('모든 특성 키가 6종 정의 중 하나 · 최소 5종 특성이 실제 사용됨(고유성)', Object.values(AT.SPECIES_TRAIT).every(k => !!AT.TRAITS[k]) && new Set(Object.values(AT.SPECIES_TRAIT)).size >= 5, Object.values(AT.SPECIES_TRAIT).reduce((m, k) => { m[k] = (m[k] || 0) + 1; return m; }, {}));
  const chOk = ['speed', 'growth', 'xpMul', 'frenzy'];
  ok('모든 특성 수치 8~12% 범위 · 채널은 실제 작동하는 speed/growth/xpMul/frenzy 만', Object.values(AT.TRAITS).every(t =>
    t.pct >= 8 && t.pct <= 12 && Object.keys(t.mod).every(ch => chOk.indexOf(ch) >= 0 && t.mod[ch] >= 8 && t.mod[ch] <= 12)));
  ok('특성 라벨 1줄 문구(예: 빠른 대시 +10% · 성장 +10% · XP +12% · 광란 충전↑ +10%)', AT.TRAITS.dash.label === '빠른 대시 +10%' && AT.TRAITS.growth.label === '성장 +10%' && AT.TRAITS.xp.label === 'XP +12%' && AT.TRAITS.frenzy.label === '광란 충전↑ +10%' && AT.TRAITS.hunter.label === '속도·XP +8%' && AT.TRAITS.feaster.label === '성장·XP +8%');
  ok('실제 종 보너스에 특성 수치 반영 — 흰동가리 속도 4+10=14 · 블루탱 성장 4+10=14 · 네온테트라 XP 4+12=16 · 광란(piranha)은 능력치가 아니라 게이지로',
    sp.clownfish.bonus.speed === 14 && sp.blue_tang.bonus.growth === 14 && sp.tetra.bonus.xpMul === 16 && sp.piranha.bonus.xpMul === 4 && sp.piranha.bonus.speed === 7 && sp.piranha.__v144trait.key === 'frenzy',
    { clown: sp.clownfish.bonus, blue: sp.blue_tang.bonus, tetra: sp.tetra.bonus, piranha: sp.piranha.bonus });
  ok('사냥꾼(shark) = 속도 14+8=22 · XP 6+8=14', sp.shark.bonus.speed === 22 && sp.shark.bonus.xpMul === 14, sp.shark.bonus);
  ok('applyTraits 재호출 멱등 — 두 번 불러도 가산 0', AT.applyTraits() === false && sp.blue_tang.bonus.growth === 14 && sp.clownfish.bonus.speed === 14);
  const byGrade = (g) => ids.filter(id => sp[id].grade === g).map(id => Object.keys(sp[id].bonus).reduce((s, k) => s + (sp[id].bonus[k] || 0), 0));
  const avg = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
  ok('희귀종 차별화 유지(기존 등급 보너스 + 특성) — 전설 평균 능력치 합 > 일반 평균', avg(byGrade('legendary')) > avg(byGrade('common')) + 10, { common: +avg(byGrade('common')).toFixed(1), legendary: +avg(byGrade('legendary')).toFixed(1) });
  ok('알 수 없는 종은 실제 보너스 최댓값 채널로 자동 파생 (growth 우세 → growth)', AT.traitOf('unknown_fish_x').key === 'dash' && (() => { sp.unknown_zz = { ko: 'x', grade: 'common', bonus: { growth: 9 } }; return AT.traitOf('unknown_zz').key === 'growth'; })(), AT.traitOf('unknown_zz').key);
  ok('traitForKey(fishId_variant) — 컬렉션 키에서 종 특성 조회 · modOf 는 복사본', AT.traitForKey('blue_tang_legendary').key === 'growth' && AT.modOf('blue_tang').growth === 10 && AT.traitOf('shark').key === 'hunter');
}

/* ================================================================ [B] 실게임 반영 — 성장·속도·XP·광란 */
console.log('\n[B] 실게임 반영 — 능력치·최고 속도·XP·광란 게이지가 정말 달라진다');
{
  /* 성장 +10% (blue_tang: 기존 4 + 특성 10 = 14%) */
  const gh = startGame(21, 'blue_tang_common');
  const stH = gh.state();
  const expG = soft(1 + 14 / 100, 0.85), baseG = soft(1 + 4 / 100, 0.85);
  ok('성장 특성(블루탱) — G.stats.growth = 소프트캡(1.14) ' + expG.toFixed(4) + ' (특성 없는 4% 기준 ' + baseG.toFixed(4) + ' 대비 뚜렷↑)',
    near(stH.stats.growth, expG, 0.002) && stH.stats.growth > baseG + 0.05, { stats: stH.stats.growth, base: +baseG.toFixed(4), variantBonus: stH.variant && stH.variant.bonusPct });
  ok('시작 몸집 — 치어 ×0.42: 성장 특성(블루탱 1.1202)이어도 eff = 26 × 1.1202 × 0.42 ≈ 12.2px → 약 15cm (12~16cm 치어 범위)',
    (() => { gh.step(1); const s = gh.state(); return near(s.eff, 26 * expG * 0.42, 0.4) && s.cm >= 12 && s.cm <= 16; })(), { eff: gh.state().eff, cm: gh.state().cm });

  /* 빠른 대시 +10% (clownfish: 4+10=14%) → 최고 이동 속도(maxSpd) 실측 */
  const gs = startGame(22, 'clownfish_common');
  const stS = gs.state();
  const expS = soft(1 + 14 / 100, 0.55), baseS = soft(1 + 4 / 100, 0.55);
  gs.dbg.setKeys({ ArrowRight: true }); gs.step(30); gs.dbg.setKeys({});
  const spSt = gs.state();
  ok('빠른 대시(흰동가리) — stats.speed = 소프트캡(1.14) ' + expS.toFixed(4) + ' · 실측 maxSpd ' + spSt.speed.maxSpd + ' (특성 없는 4% 기준 ' + (244 * 1.22 * baseS).toFixed(1) + ' 대비 ↑)',
    near(stS.stats.speed, expS, 0.002) && spSt.speed.maxSpd > 320 && spSt.speed.maxSpd < 340 && spSt.speed.maxSpd > 244 * 1.22 * baseS + 15,
    { speed: stS.stats.speed, maxSpd: spSt.speed.maxSpd, vx: spSt.player.vx });

  /* XP +12% (tetra: 4+12=16%) */
  const gx = startGame(23, 'tetra_common');
  const stX = gx.state();
  const expX = soft(1 + 16 / 100, 1.0), baseX = soft(1 + 4 / 100, 1.0);
  ok('XP 특성(네온테트라) — stats.xpMul = 소프트캡(1.16) ' + expX.toFixed(4) + ' (기준 ' + baseX.toFixed(4) + ' 대비 ↑)', near(stX.stats.xpMul, expX, 0.002) && stX.stats.xpMul > baseX + 0.08, { xpMul: stX.stats.xpMul, base: +baseX.toFixed(4) });

  /* 광란 충전↑ +10% (piranha) — 먹이 없는 바다에서 10초 → 게이지 +2.5 (기준 2.5/s × 10%) */
  const gf = startGame(24, 'piranha_common'); const ATf = gf.AT;
  const st0 = gf.state(); ATf.tick(st0, 0);
  let now = 0;
  for (let f = 0; f < 10 * 60; f++) { gf.dbg.setKeys({}); gf.dbg.wipeFoods(); gf.step(1); if (f % 6 === 5) { now += 100; ATf.tick(gf.state(), now); } }
  const sf = gf.state(); const atf = ATf.state();
  ok('광란 특성(피라냐) — 10초 자율 시 FRENZY 게이지가 실제로 충전됨 (+' + atf.frenzyAdded.toFixed(2) + ' ≈ 2.5)', atf.frenzyAdded > 2.1 && atf.frenzyAdded < 2.9 && sf.frenzy.gauge >= 2 && sf.frenzy.gauge <= 4, { added: atf.frenzyAdded, gauge: sf.frenzy.gauge });

  /* 대조군 — 광란 특성 없는 shark(hunter) 는 같은 조건에서 게이지 0 */
  const gn = startGame(24, 'shark_common'); const ATn = gn.AT;
  ATn.tick(gn.state(), 0); now = 0;
  for (let f = 0; f < 10 * 60; f++) { gn.dbg.setKeys({}); gn.dbg.wipeFoods(); gn.step(1); if (f % 6 === 5) { now += 100; ATn.tick(gn.state(), now); } }
  ok('대조군(상어·사냥꾼 특성) — 같은 10초에 광란 게이지 충전 0', ATn.state().frenzyAdded === 0 && gn.state().frenzy.gauge === 0, { gauge: gn.state().frenzy.gauge });

  /* 광란 규칙 가드 — 광란 중·종료 후 잠금(fzCd>0)·비광란 종은 addFz 호출 0 (순수 tick) */
  const gp = startGame(25, 'piranha_common'); const ATp = gp.AT; ATp.resetRun();
  const calls = []; const rt = { addFz(n) { calls.push(+n.toFixed(4)); return {}; } };
  const mk = (t, cm, fz) => ({ active: true, over: false, stage: 1, aquaSkin: 'piranha_common', t: t, cm: cm, frenzy: fz || { active: false, cd: 0, gauge: 0 }, zoom: { eff: 1 }, labels: [], layout: { w: 440, h: 952 } });
  ATp.tick(mk(0, 33), 1000, rt);
  ATp.tick(mk(1, 33), 2000, rt); const after1 = calls.reduce((s, v) => s + v, 0);
  ATp.tick(mk(2, 33, { active: true, cd: 0, gauge: 0 }), 3000, rt); const after2 = calls.reduce((s, v) => s + v, 0);
  ATp.tick(mk(3, 33, { active: false, cd: 5, gauge: 0 }), 4000, rt); const after3 = calls.reduce((s, v) => s + v, 0);
  ok('광란 충전 가드 — 일반 1초 +0.25 · 광란 중 0 · 종료 직후 12초 잠금(fzCd>0) 0', near(after1, 0.25, 0.02) && after2 === after1 && after3 === after2, { after1, after2, after3 });
  ATp.resetRun();
  ATp.tick(mk(0, 33), 1000, rt); ATp.tick(mk(0, 33), 1100, rt); calls.length = 0;
  ATp.tick({ active: true, over: false, stage: 1, aquaSkin: 'shark_common', t: 1, cm: 33, frenzy: { active: false, cd: 0, gauge: 0 }, zoom: { eff: 1 }, labels: [], layout: { w: 440, h: 952 } }, 1200, rt);
  ok('광란 특성 없는 물고기(shark_common) — tick 이 addFz 를 부르지 않는다', calls.length === 0);
}

/* ================================================================ [C] 물고기 선택 모달 */
console.log('\n[C] 물고기 선택 모달 — 특성 칩 1줄 · 선택 카드 강조+체크 · 시작하기! 버튼 · 선택→출발');
{
  const h = makeContext(31);
  const AT = h.D.AquaTraits; const pk = h.D.V106.aquaFishPick;
  h.D.game.arcade.aquaSkins = ['clownfish_common', 'blue_tang_common', 'piranha_rare', 'tetra_rare'];
  h.D.game.arcade.aquaSkin = 'clownfish_common';
  h.D.W.startV96_aqua(1, {});
  const ov = h.doc._els['aquaFishPick'];
  const html = ov ? ov.innerHTML : '';
  ok('선택창 먼저 열림(전투 전) · #aquaFishPick.open DOM 이 강화 HTML 로 교체됨', pk.state().open === true && h.D.W.aquaState() === null && /data-v144="1"/.test(html));
  ok('카드 4장 = 내 물고기 4마리 · data-aqpk 4개 · 내 물고기 4/204', (html.match(/data-aqpk="/g) || []).length === 4 && /내 물고기 4\/204/.test(html));
  ok('카드마다 1줄 고유 특성 칩 — 빠른 대시 +10% / 성장 +10% / 광란 충전↑ +10% / XP +12%', (html.match(/class="aqpk-tr"/g) || []).length === 4 && /빠른 대시 \+10%/.test(html) && /성장 \+10%/.test(html) && /광란 충전↑ \+10%/.test(html) && /XP \+12%/.test(html), { chips: (html.match(/class="aqpk-tr"/g) || []).length });
  ok('특성 칩 안에 기존 치비 아이콘(신규 이미지 0) · data-trait 로 종 특성 노출', /aqpk-tr-ic" src="assets\/icons\/chibi\/128\/armored_boots\.png/.test(html) && /data-trait="frenzy"/.test(html) && /data-trait="dash"/.test(html));
  ok('기본 선택 = 장착 물고기 — aria-pressed true 1개 · on 카드에만 ✓ 체크(.aqpk-ck)', (html.match(/aria-pressed="true"/g) || []).length === 1 && /aqpk-card on" data-aqpk="clownfish_common" data-v144="1"/.test(html) && (html.match(/class="aqpk-ck"/g) || []).length === 1);
  ok('시작 버튼 — id="aqpkGo" · 문구 "시작하기! · 흰동가리" (항상 그리드 밖 고정)', /id="aqpkGo">시작하기! · 흰동가리<\/button>/.test(html));
  ok('카드 능력치 줄은 특성 반영 실제 보너스(블루탱 성장 +14%)', /성장 \+14%/.test(html));

  /* 선택 → 재렌더(내부 aqFishPickChoose 가 원본 HTML 로 다시 그린 뒤) → 다시 강화 */
  pk.choose('blue_tang_common');
  const html2 = ov.innerHTML;
  ok('다른 카드 선택(블루탱) — sel 갱신 + 강화 HTML 재적용 · on/✓ 는 새 카드에만', pk.state().sel === 'blue_tang_common' && /aqpk-card on" data-aqpk="blue_tang_common"/.test(html2) && !/aqpk-card on" data-aqpk="clownfish_common"/.test(html2) && (html2.match(/aria-pressed="true"/g) || []).length === 1 && (html2.match(/class="aqpk-ck"/g) || []).length === 1 && /data-v144="1"/.test(html2));
  ok('시작 버튼 문구도 선택 물고기로 갱신 — "시작하기! · 블루탱"', /id="aqpkGo">시작하기! · 블루탱<\/button>/.test(html2));

  /* 출발 → 실제 그 물고기로 시작 */
  pk.start();
  const st = h.D.W.aquaState();
  ok('출발! → 블루탱으로 게임 시작 · 선택창 닫힘 · 성장 특성(+10%) 반영', !!st && pk.state().open === false && st.aquaSkin === 'blue_tang_common' && near(st.stats.growth, soft(1.14, 0.85), 0.002), st && { skin: st.aquaSkin, growth: st.stats.growth });

  /* 원본 공개 html() 래퍼도 강화 HTML 반환 */
  ok('V106.aquaFishPick.html() 래퍼 = 강화 HTML(특성 칩·시작하기! 포함)', /aqpk-tr/.test(pk.html('tetra_rare')) && /시작하기! · 실버 네온테트라/.test(pk.html('tetra_rare')));
}

/* ================================================================ [D] 몸집 단계 · 배지 · 왕관 */
console.log('\n[D] 몸집 단계 치어→성장기(30)→사냥꾼(60)→포식자(100)→바다의 왕(160) · 축하 배지 · 이름표 위 왕관/별');
{
  const h = makeContext(41);
  const AT = h.D.AquaTraits;
  ok('단계 경계 — 29 치어 · 30 성장기 · 59 성장기 · 60 사냥꾼 · 99 사냥꾼 · 100 포식자 · 159 포식자 · 160 바다의 왕 · 500 바다의 왕',
    AT.stageIndex(14) === 0 && AT.stageIndex(29) === 0 && AT.stageIndex(30) === 1 && AT.stageIndex(59) === 1 && AT.stageIndex(60) === 2 && AT.stageIndex(99) === 2 && AT.stageIndex(100) === 3 && AT.stageIndex(159) === 3 && AT.stageIndex(160) === 4 && AT.stageIndex(500) === 4,
    [14, 29, 30, 59, 60, 99, 100, 159, 160, 500].map(c => AT.stageIndex(c)));
  ok('단계 이름 = 치어 → 성장기 → 사냥꾼 → 포식자 → 바다의 왕 (30/60/100/160cm)', AT.STAGES.map(s => s.ko).join('>') === '치어>성장기>사냥꾼>포식자>바다의 왕' && AT.STAGES.map(s => s.minCm).join(',') === '0,30,60,100,160');
  ok('축하 배지 문구 — 30 성장기 · 60 사냥꾼 · 100 포식자 · 160 바다의 왕',
    AT.badgeOf(1).text === '진화! 30cm 돌파' && AT.badgeOf(1).sub === '성장기 진입!' && AT.badgeOf(2).text === '진화! 60cm 돌파' && AT.badgeOf(2).sub === '사냥꾼 진입!' && AT.badgeOf(3).text === '진화! 100cm 돌파' && AT.badgeOf(3).sub === '포식자 진입!' && AT.badgeOf(4).text === '진화! 160cm 돌파' && AT.badgeOf(4).sub === '바다의 왕 등극!' && AT.badgeOf(0) === null);
  ok('왕관/별 아이콘 — 치어 없음 · 성장기 별(star_gold) · 사냥꾼 왕관(crown_rank) · 포식자/바다의 왕 왕관(royal_crown_helm)',
    AT.STAGES[0].icon === null && AT.STAGES[1].icon === 'star_gold' && AT.STAGES[2].icon === 'crown_rank' && AT.STAGES[3].icon === 'royal_crown_helm' && AT.STAGES[4].icon === 'royal_crown_helm');

  /* 순수 tick 전환 — 가짜 상태로 정확히 한 번씩만 */
  AT.resetRun();
  const mk = (cm, t, over) => ({ active: true, over: !!over, stage: 1, aquaSkin: 'clownfish_common', t: t, cm: cm, frenzy: { active: false, cd: 0, gauge: 0 }, zoom: { eff: 1 }, labels: [], layout: { w: 440, h: 952 } });
  const ev1 = AT.tick(mk(14, 0), 100);
  ok('시작(14cm 치어) — 배지 없음 · 왕관 숨김', ev1.event === null && AT.state().stage === 'fry' && AT.state().crown.shown === false);
  ok('24cm — 아직 치어, 배지 없음', AT.tick(mk(24, 1), 200).event === null);
  const ev30 = AT.tick(mk(31, 2), 300);
  ok('30cm 돌파 — 배지 "진화! 30cm 돌파" / "성장기 진입!" · 왕관(별) 표시', !!ev30.event && ev30.event.text === '진화! 30cm 돌파' && ev30.event.sub === '성장기 진입!' && AT.state().crown.shown === true && AT.state().crown.icon === 'star_gold', ev30.event);
  const badgeEl = h.doc._els['aqStageBadge'];
  ok('배지 DOM(#aqStageBadge) — show 클래스 + 문구 + 성장기 아이콘(star_gold · s1)', !!badgeEl && /show/.test(badgeEl.className) && /진화! 30cm 돌파/.test(badgeEl.innerHTML) && /성장기 진입!/.test(badgeEl.innerHTML) && /star_gold\.png/.test(badgeEl.innerHTML) && /s1/.test(badgeEl.className));
  ok('45cm — 이미 성장기, 중복 배지 없음', AT.tick(mk(45, 3), 400).event === null);
  const ev60 = AT.tick(mk(65, 4), 500);
  ok('60cm 돌파 — 배지 "진화! 60cm 돌파" / "사냥꾼 진입!" · 왕관(crown_rank · s2)', !!ev60.event && ev60.event.text === '진화! 60cm 돌파' && ev60.event.sub === '사냥꾼 진입!' && AT.state().crown.icon === 'crown_rank' && /s2/.test(badgeEl.className) && /crown_rank\.png/.test(badgeEl.innerHTML), ev60.event);
  ok('80cm — 이미 사냥꾼, 중복 배지 없음', AT.tick(mk(80, 5), 600).event === null);
  const ev100 = AT.tick(mk(101, 6), 700);
  ok('100cm 돌파 — 배지 "진화! 100cm 돌파" / "포식자 진입!" · 왕관(royal_crown_helm · s3)', !!ev100.event && ev100.event.text === '진화! 100cm 돌파' && ev100.event.sub === '포식자 진입!' && AT.state().crown.icon === 'royal_crown_helm' && /s3/.test(badgeEl.className) && /royal_crown_helm\.png/.test(badgeEl.innerHTML), ev100.event);
  const ev160 = AT.tick(mk(165, 7), 800);
  ok('160cm 돌파 — 배지 "진화! 160cm 돌파" / "바다의 왕 등극!" · 왕관 s4(같은 왕관이라도 단계 클래스 갱신)', !!ev160.event && ev160.event.text === '진화! 160cm 돌파' && ev160.event.sub === '바다의 왕 등극!' && /s4/.test(badgeEl.className) && /s4/.test(h.doc._els['aqStageCrown'].className), ev160.event);
  ok('cm 이 줄어도(가짜 50cm) 단계 역행·재배지 없음', AT.tick(mk(50, 8), 900).event === null && AT.state().crown.icon === 'royal_crown_helm' && AT.state().stageIdx === 4);
  const evNew = AT.tick(mk(14, 0), 1000);
  ok('새 판(탕 0 리셋) — 시작 시 배지 없음 · 치어로 초기화 · 왕관 숨김', evNew.event === null && AT.state().stage === 'fry' && AT.state().crown.shown === false);
  const evJump = AT.tick(mk(170, 1), 1100);
  ok('한 번에 14→170cm 급성장 — 최고 단계 배지 하나만("진화! 160cm 돌파")', evJump.event && evJump.event.text === '진화! 160cm 돌파');
  const evOver = AT.tick(mk(170, 2, true), 1200);
  ok('게임 종료(over) — 왕관 숨김 · running false', evOver.running === false && AT.state().crown.shown === false);

  /* 실제 게임 통합 — 치어(≈15cm)로 시작 → XP 급증으로 Lv.13(≈110cm) → 100cm 돌파 배지 */
  const gg = startGame(43, 'blue_tang_common'); const ATg = gg.AT;
  ATg.resetRun();
  gg.dbg.movePlayer(9000, 5000);
  for (let i = 0; i < 9; i++) gg.dbg.moveRival(i, 1500 + i * 70, 1200);
  gg.dbg.wipeFoods(); gg.step(2);
  ATg.tick(gg.state(), 0);
  const sStart = gg.state();
  ok('실게임 시작 — 블루탱 치어 ' + sStart.cm + 'cm (12~16cm) · Lv.1', sStart.lv === 1 && sStart.cm >= 12 && sStart.cm <= 16, { cm: sStart.cm, eff: sStart.eff });
  gg.dbg.grantXp(16000);
  let lastEv = null, seen = [];
  for (let f = 0; f < 240; f++) {
    gg.dbg.wipeFoods(); gg.step(1);
    if (f % 6 === 5) { const ev = ATg.tick(gg.state(), gg.sandbox._now); if (ev.event) { lastEv = ev.event; seen.push(ev.event.text); } }
  }
  const sg = gg.state();
  ok('실게임: 블루탱 Lv.' + sg.lv + ' · ' + sg.cm + 'cm → 100cm 돌파 배지 "진화! 100cm 돌파" · 포식자 왕관(royal_crown_helm)',
    sg.lv === 14 && sg.cm >= 100 && sg.cm < 160 && !!lastEv && lastEv.text === '진화! 100cm 돌파' && ATg.state().crown.icon === 'royal_crown_helm',
    { cm: sg.cm, lv: sg.lv, badge: lastEv && lastEv.text, seen });

  /* 단계별 쑥쑥 성장 — 같은 판에서 XP 를 더 주면 30 → 60 → 100cm 단계를 차례로 넘는다 */
  const g2 = startGame(45, 'blue_tang_common'); const AT2 = g2.AT; AT2.resetRun();
  g2.dbg.movePlayer(9000, 5000); for (let i = 0; i < 9; i++) g2.dbg.moveRival(i, 1500 + i * 70, 1200);
  g2.dbg.wipeFoods(); g2.step(2); AT2.tick(g2.state(), 0);
  const marks = [];
  (function () { let ev = null; const s0 = g2.state(); marks.push({ lv: s0.lv, cm: s0.cm, stage: AT2.stageOf(s0.cm).ko }); })();
  g2.dbg.grantXp(2200); /* → Lv.5 */
  for (let f = 0; f < 60; f++) { g2.dbg.wipeFoods(); g2.step(1); if (f % 6 === 5) { const ev = AT2.tick(g2.state(), g2.sandbox._now); if (ev.event) marks.push({ ev: ev.event.text, cm: g2.state().cm, lv: g2.state().lv }); } }
  const m5 = g2.state(); marks.push({ lv: m5.lv, cm: m5.cm, stage: AT2.stageOf(m5.cm).ko });
  g2.dbg.grantXp(4800); /* 누적 7000 → Lv.9 (60cm 사냥꾼) */
  for (let f = 0; f < 60; f++) { g2.dbg.wipeFoods(); g2.step(1); if (f % 6 === 5) { const ev = AT2.tick(g2.state(), g2.sandbox._now); if (ev.event) marks.push({ ev: ev.event.text, cm: g2.state().cm, lv: g2.state().lv }); } }
  const m9 = g2.state(); marks.push({ lv: m9.lv, cm: m9.cm, stage: AT2.stageOf(m9.cm).ko });
  g2.dbg.grantXp(11000); /* 누적 18000 → Lv.14 (100cm 포식자) */
  for (let f = 0; f < 60; f++) { g2.dbg.wipeFoods(); g2.step(1); if (f % 6 === 5) { const ev = AT2.tick(g2.state(), g2.sandbox._now); if (ev.event) marks.push({ ev: ev.event.text, cm: g2.state().cm, lv: g2.state().lv }); } }
  const m14 = g2.state(); marks.push({ lv: m14.lv, cm: m14.cm, stage: AT2.stageOf(m14.cm).ko });
  ok('쑥쑥 성장 곡선 — Lv.1 ' + marks[0].cm + 'cm(' + marks[0].stage + ') → Lv.' + m5.lv + ' ' + m5.cm + 'cm(' + AT2.stageOf(m5.cm).ko + ') → Lv.' + m9.lv + ' ' + m9.cm + 'cm(' + AT2.stageOf(m9.cm).ko + ') → Lv.' + m14.lv + ' ' + m14.cm + 'cm(' + AT2.stageOf(m14.cm).ko + ')',
    marks[0].cm <= 16 && m5.cm >= 30 && m5.cm < 60 && AT2.stageOf(m5.cm).ko === '성장기' && m9.cm >= 60 && m9.cm < 100 && AT2.stageOf(m9.cm).ko === '사냥꾼' && m14.cm >= 100 && m14.cm < 160 && AT2.stageOf(m14.cm).ko === '포식자' && marks.some(x => x.ev === '진화! 30cm 돌파') && marks.some(x => x.ev === '진화! 60cm 돌파') && marks.some(x => x.ev === '진화! 100cm 돌파'),
    { marks });

  /* 이름표 8px 밀착 간격 불변 + 왕관 위치 계산 */
  const lf1 = AT.labelFont(1), lf0 = AT.labelFont(0.12);
  ok('이름표 폰트·높이 공식이 v106 과 1:1 (줌 1.0 → fs 12.5 · ph 22 / 최소줌 → fs 10.5 · ph 18.5)', lf1.fs === 12.5 && lf1.ph === 22 && lf0.fs === 10.5 && lf0.ph === 18.5, { lf1, lf0 });
  const k = 844 / 952;
  const g = AT.crownGeometry(430, 1, k);
  ok('왕관 배치 — 이름표 위 1px (crownBottom = tagTop-1) · 머리 꼭대기에서 이름표까지 간격은 8px 그대로 (' + g.tagTop.toFixed(2) + 'px)', near(g.tagTop, 430 - 8 - 22 * k, 1e-9) && near(g.crownBottom, g.tagTop - 1, 1e-9) && g.gapPx === 8 && g.crownBottom < g.tagTop);
  ok('간격 상수 TAG_GAP_CSS = 8 (v106 aqDrawLabels 의 8 과 동일 · 7.5~8.2px 밀착 유지)', AT.TAG_GAP_CSS === 8);

  /* 실기기 좌표 흐름: 이름표 박스(state.labels) + 3D 앵커(anchors) → 폴링 보정 → 매 프레임 왕관 추적 */
  const hh = startGame(44, 'clownfish_common'); const ATh = hh.AT; ATh.resetRun();
  hh.dbg.movePlayer(9000, 5200); hh.dbg.wipeFoods(); hh.dbg.setKeys({}); hh.step(120);
  hh.dbg.grantXp(13000); for (let f = 0; f < 200; f++) { hh.dbg.wipeFoods(); hh.step(1); }
  ATh.tick(hh.state(), hh.sandbox._now);
  hh.dbg.labelLayout(); /* G._labels 채움(브라우저에선 매 프레임 aqDraw 가 함) */
  const sh = hh.state();
  const pl = (sh.labels || []).find(l => l.player);
  ok('이름표 배치 존재(플레이어) · 단계 ≥ 성장기(' + sh.cm + 'cm)', !!pl && ATh.stageIndex(sh.cm) >= 1, pl && { x: pl.x, y: pl.y, w: pl.w, h: pl.h });
  /* 2D 캔버스 박스(390×844) 를 측정 가능하게 만들고 3D 앵커 스텁 주입 */
  const rc2d = { left: 0, top: 0, right: 390, bottom: 844, width: 390, height: 844 };
  hh.canvasEl.getBoundingClientRect = () => rc2d;
  hh.doc.querySelector = (sel) => (/canvas/.test(String(sel)) ? hh.canvasEl : null);
  const anchorsStub = { rect: rc2d, player: { x: 200, y: 470, topY: 430, halfH: 1 }, rivals: [] };
  hh.D.V106.aquaDebug.anchors = () => anchorsStub;
  ATh.resetRun();
  const evH = ATh.tick(sh, 1000);
  const expCx = pl.x / sh.layout.w * 390, expTop = (pl.y - pl.h / 2) / sh.layout.h * 844;
  const kH = 844 / sh.layout.h;
  const ph = ATh.labelFont(sh.zoom.eff).ph;
  const derivedTop = 430 - 8 - ph * kH;
  const stA = ATh.state();
  ok('폴링: 2D 이름표 박스 → CSS 좌표 환산 + 3D 앵커 보정값 (dx ' + stA.corr.dx + ' · dy ' + stA.corr.dy + ')', !!stA.poll && near(stA.poll.cx, expCx, 0.2) && near(stA.poll.top, expTop, 0.2) && near(stA.corr.dx, expCx - 200, 0.2) && near(stA.corr.dy, expTop - derivedTop, 0.2), { poll: stA.poll, corr: stA.corr, expCx: +expCx.toFixed(1), expTop: +expTop.toFixed(1) });
  const placed = ATh.placeCrown();
  const stC = ATh.state();
  ok('매 프레임 왕관 추적 — 앵커 x/y + 보정 → 실제 이름표 바로 위(1px)에 고정 (left ' + stC.crown.left + ' · top ' + stC.crown.top + ')', placed === true && Math.abs(parseFloat(stC.crown.left) - expCx) <= 1.5 && Math.abs(parseFloat(stC.crown.top) - (expTop - 1)) <= 1.5, { left: stC.crown.left, top: stC.crown.top, expCx: +expCx.toFixed(1), expTop: +expTop.toFixed(1) });
  ok('왕관 표시 상태 — 아이콘 src + 표시 on(block)', stC.crown.shown === true && !!stC.crown.src && !!hh.doc._els['aqStageCrown'] && hh.doc._els['aqStageCrown'].style.display === 'block', stC.crown);

  /* 앵커가 없을 때(2D 폴백·로딩 중)는 이름표 박스 그대로 */
  hh.D.V106.aquaDebug.anchors = () => null;
  ATh.tick(hh.state(), 1100);
  ATh.placeCrown();
  const stB = ATh.state();
  ok('3D 앵커 없을 때(로딩·폴백) — 이름표 박스 기준으로 왕관 위치 유지', near(parseFloat(stB.crown.left), expCx, 1.5) && near(parseFloat(stB.crown.top), expTop - 1, 1.5), { left: stB.crown.left, top: stB.crown.top });
  ok('왕관·배지 오버레이 DOM — body 직속 #aqTraitsFx(포인터 차단 0 · aria-hidden) 안에 배치', !!h.doc._els['aqTraitsFx'] && h.doc._els['aqTraitsFx'].parentNode === h.doc.body && !!h.doc._els['aqStageCrown'] && /pointer-events:\s*none/.test(CSS) && /#aqTraitsFx\s*\{[^}]*z-index:\s*89/.test(CSS));
}

/* ================================================================ [E] CSS 규격 · 에셋 재사용 · 모듈 로드가 이름표를 바꾸지 않음 */
console.log('\n[E] CSS 규격(안여백·keep-all·#0F766E) · 3D 썸네일 규격 · 치비 커버 종 교체');
{
  ok('선택 카드 강조 — #0F766E 테두리(!important · 전역 button border:0 리셋을 이김) + 배경 · 체크(.aqpk-ck) #0F766E', /#aquaFishPick \.aqpk-card\.on\s*\{\s*border-color:\s*#0F766E\s*!important/.test(CSS) && /#aquaFishPick \.aqpk-card\s*\{[^}]*border:\s*2px solid rgba\(13, 122, 112, \.16\)\s*!important/.test(CSS) && /style-v109-clean\.css/.test(INDEX) && /\.aqpk-ck\s*\{[^}]*background:\s*#0F766E/.test(CSS));
  ok('시작 버튼 고정 수납 — 카드 flex column + 그리드만 overflow-y auto + 버튼 flex 0 0 auto', /\.aqpk-card-w\s*\{[^}]*display:\s*flex;\s*flex-direction:\s*column/.test(CSS) && /\.aqpk-grid\s*\{[^}]*flex:\s*1 1 auto;\s*min-height:\s*0;\s*overflow-y:\s*auto/.test(CSS) && /\.aqpk-go\s*\{[^}]*flex:\s*0 0 auto/.test(CSS));
  ok('안여백 규격 — 칩 padding 5px 10px · line-height 1.25 · 버튼 9px 14px(min-height 50) · 카드 10px 12px · 패널 14px 16px', /\.aqpk-tr\s*\{[^}]*padding:\s*5px 10px/.test(CSS) && /\.aqpk-tr\s*\{[^}]*line-height:\s*1\.25/.test(CSS) && /\.aqpk-go\s*\{[^}]*min-height:\s*50px;\s*padding:\s*9px 14px/.test(CSS) && /\.aqpk-card\s*\{[^}]*padding:\s*10px 12px/.test(CSS) && /\.aqpk-card-w\s*\{[^}]*padding:\s*14px 16px 14px/.test(CSS));
  ok('줄바꿈 규격 word-break: keep-all (모달 카드·팁·리더보드·배지)', (CSS.match(/word-break:\s*keep-all/g) || []).length >= 5);
  ok('전용 특성 칩 1줄 고정(nowrap+ellipsis) · 버튼 문구 1줄', /\.aqpk-tr\s*\{[^}]*white-space:\s*nowrap/.test(CSS) && /\.aqpk-go\s*\{[^}]*white-space:\s*nowrap/.test(CSS));
  /* 기존 치비 아이콘만 사용(신규 이미지 0) */
  const used = new Set();
  const h = makeContext(51); const AT = h.D.AquaTraits;
  Object.values(AT.TRAITS).forEach(t => used.add(t.icon)); AT.STAGES.forEach(s => { if (s.icon) used.add(s.icon); });
  const missing = Array.from(used).filter(id => !fs.existsSync(path.join(ROOT, 'assets/icons/chibi/128/' + id + '.png')));
  ok('특성·단계 아이콘 전부 기존 치비 PNG 재사용 (신규 AI 이미지 0 · 누락 0) — ' + Array.from(used).join(', '), missing.length === 0 && used.size === 8, { used: Array.from(used), missing });
  ok('새 파일에 ?v=142 잔재 없음(캐시버스터 v144 · v143 배포 일괄치환과 충돌 없음)', !/\?v=142/.test(SAT) && !/\?v=142/.test(CSS) && /\?v=182/.test(SAT));

  /* 모듈 로드 전후 이름표 배치·기하 완전 동일 */
  const h0 = makeContext(52, { module: false });
  h0.D.game.arcade.aquaSkin = 'clownfish_common';
  h0.D.W.startV96_aqua(1, { _fishPicked: true });
  h0.dbg = h0.D.V106.aquaDebug;
  h0.sandbox._now += 1000; h0.dbg.step(1, 1 / 60); for (let i = 0; i < 100; i++) { h0.sandbox._now += 1000 / 60; h0.dbg.step(1, 1 / 60); }
  const geom0 = JSON.stringify(h0.dbg.labelGeom());
  const lay0 = JSON.stringify(h0.dbg.labelLayout());
  const sp0g = h0.D.V106.aquaVariants.species.blue_tang.bonus.growth;
  vm.runInContext(SAT, h0.ctx, { filename: 'petland-aqua-traits.js' });
  const geom1 = JSON.stringify(h0.dbg.labelGeom());
  const lay1 = JSON.stringify(h0.dbg.labelLayout());
  ok('모듈 로드 전후 이름표 기하·배치(labelGeom · labelLayout) 완전 동일 — 밀착 간격 로직 무변화', geom0 === geom1 && lay0 === lay1 && /"vrK":0\.92/.test(geom0));
  ok('모듈 로드 즉시 종 보너스 반영(로드 전 4 → 로드 후 14) · 기존 진행 중 판의 stats 는 건드리지 않음', sp0g === 4 && h0.D.V106.aquaVariants.species.blue_tang.bonus.growth === 14);
}

/* ================================================================ [F] 선택 모달 — 3D 썸네일 100% · 등급 1줄 · in-place 선택(스크롤 점프 0) */
console.log('\n[F] 물고기 선택 모달 v2 — 3D 물고기 렌더 100% · 부제 등급 1개 · 카드 탭 in-place(재렌더 0)');
{
  const h = makeContext(61);
  const AT = h.D.AquaTraits; const vv = h.D.V106.aquaVariants; const pk = h.D.V106.aquaFishPick;
  /* 치비로 덮여 있던 종 + 3D 종 + 변종 혼합 20종 */
  const skins = ['clownfish_common', 'turtle_rare', 'puffer_legendary', 'jelly_common', 'shark_mythic', 'whale_shark_common', 'seahorse_common',
    'blue_tang_common', 'tetra_rare', 'angler_common', 'orca_legendary', 'humphead_common', 'butterfly_common', 'cowfish_common', 'parrot_legendary'];
  h.D.game.arcade.aquaSkins = skins; h.D.game.arcade.aquaSkin = 'clownfish_common';
  h.D.W.startV96_aqua(1, {});
  const ov = h.doc._els['aquaFishPick'];
  const html = ov ? ov.innerHTML : '';
  const thBlocks = html.match(/<span class="aqpk-th"[^>]*>[\s\S]*?<\/span>/g) || [];
  const thImgs = (html.match(/<img class="aq-th3d" src="([^"]+)"/g) || []).map(s => (s.match(/src="([^"]+)"/) || [])[1]);
  ok('카드 15장 전부 3D 물고기 렌더(webp) 썸네일 — ' + thImgs.length + '개 · 전부 assets/artpack/survival-aqua/fish-*.webp', thImgs.length === 15 && thImgs.every(u => /^assets\/artpack\/survival-aqua\/fish-[a-z_]+\.webp\?v=182$/.test(u)), { n: thImgs.length });
  ok('#aquaFishPick 카드에 2D 치비 물고기 그림 0개 — aq-cb 클래스 0 · 썸네일 영역(.aqpk-th)에 assets/icons/chibi 0', (html.match(/aq-cb/g) || []).length === 0 && thBlocks.length === 15 && thBlocks.every(b => !/assets\/icons\/chibi/.test(b)));
  const covered = ['clownfish', 'turtle', 'puffer', 'jelly', 'shark', 'whale_shark', 'seahorse'];
  ok('기존 2D 치비로 덮여 있던 7종도 3D 렌더로 교체 — 흰동가리=fish-clownfish · 바다거북=fish-turtle · 복어=fish-puffer · 해파리=fish-jelly · 상어=fish-shark · 고래상어=fish-shark · 해마=fish-butterfly',
    /fish-clownfish\.webp/.test(html) && /fish-turtle\.webp/.test(html) && /fish-puffer\.webp/.test(html) && /fish-jelly\.webp/.test(html) && /fish-shark\.webp/.test(html) && /fish-butterfly\.webp/.test(html) && covered.every(id => /\.webp/.test(AT.fish3dSrc(id))));
  ok('v106 원본 thumbHtml 은 여전히 치비를 반환하지만(다른 UI 보존) 카드 썸네일은 모듈 thumbHtml3d 가 3D 로 그린다', /assets\/icons\/chibi\/128\/fish_clown\.png/.test(vv.thumbHtml('clownfish', { variant: 'common' })) && /aq-th3d/.test(AT.thumbHtml3d('clownfish', 'common')));
  const smalls = (html.match(/<small[^>]*>([^<]*)<\/small>/g) || []).map(s => s.replace(/<[^>]+>/g, ''));
  ok('부제 정돈 — "일반 · 일반" / "일반 · 전설" 같은 중복 제거, 등급 1개(일반/희귀/영웅/전설)만 · " · " 포함 부제 0', smalls.length === 15 && smalls.every(s => ['일반', '희귀', '영웅', '전설'].indexOf(s) >= 0) && smalls.every(s => s.indexOf('·') < 0) && !/일반 · /.test(html), { smalls: Array.from(new Set(smalls)), first: smalls.slice(0, 6) });
  ok('변종 이름은 이름(접두어)에 그대로 — "실버 바다거북"·"황금 복어"·"무지개 상어" 카드 문구와 등급 부제(희귀=바다거북, 전설=복어, 전설=상어)', /<b>실버 바다거북<\/b>/.test(html) && /<b>황금 복어<\/b>/.test(html) && /<b>무지개 상어<\/b>/.test(html));
  ok('특성 칩 1줄은 그대로 — 카드 15장 전부 .aqpk-tr 포함', (html.match(/class="aqpk-tr"/g) || []).length === 15);
  ok('특성 칩 아이콘은 기존 치비 UI 아이콘 유지(어장 아이콘 통일 · 물고기 그림만 3D)', /aqpk-tr-ic" src="assets\/icons\/chibi\/128\/armored_boots\.png/.test(html));

  /* in-place 선택 — 스크롤·DOM 유지(재렌더 0) */
  const calls = { html: 0 };
  const grid = { scrollTop: 302 };
  const fakeOv = { innerHTML: html, querySelector(sel) { if (sel === '#aqpkGrid') return grid; return null; }, querySelectorAll() { return { length: 0, forEach() {} }; } };
  const st0 = pk.state();
  const okIn1 = AT.selectInPlace('blue_tang_common', fakeOv);
  const st1 = pk.state();
  ok('카드 탭 in-place — pk.state().sel 즉시 변경(블루탱) · DOM innerHTML 재대입 0(같은 문자열 그대로) · 그리드 scrollTop 302 유지', okIn1 === true && st1.open === true && st1.sel === 'blue_tang_common' && fakeOv.innerHTML === html && grid.scrollTop === 302, { sel: st1.sel, same: fakeOv.innerHTML === html });
  ok('같은 카드 다시 탭 — 변화 없음(재렌더·DOM 조작 0)', AT.selectInPlace('blue_tang_common', fakeOv) === false && pk.state().sel === 'blue_tang_common');
  /* 시작 버튼 탭(캡처 핸들러) → 우리 선택으로 출발 (내부 choose 로 sel 확정 후 start) */
  let pd = 0, sp = 0;
  const goEv = { target: { closest(s) { return s === '#aqpkGo' ? {} : null; } }, preventDefault() { pd++; }, stopPropagation() { sp++; } };
  const goRes = AT.pickClick(goEv, fakeOv);
  const st2 = h.D.W.aquaState();
  ok('시작하기! 캡처 처리 — 선택한 블루탱으로 출발 · 이벤트 전파 차단(preventDefault/stopPropagation) · 선택창 닫힘 · 성장 +10% 반영',
    goRes === true && pd === 1 && sp === 1 && !!st2 && pk.state().open === false && st2.aquaSkin === 'blue_tang_common' && near(st2.stats.growth, soft(1.14, 0.85), 0.002), st2 && { skin: st2.aquaSkin, growth: st2.stats.growth });
  ok('V106.aquaFishPick.html() 래퍼 = 강화 HTML(특성 칩·3D 썸네일·시작하기! 포함)', /aqpk-tr/.test(pk.html('tetra_rare')) && /aq-th3d/.test(pk.html('tetra_rare')) && /시작하기! · 실버 네온테트라/.test(pk.html('tetra_rare')));
}

/* ================================================================ [G] HUD 보강 — 리더보드 · 먹이 폭주 카운트다운 · 위험 감지 · 슬림 바 · 숨김 가드 · 팝 Y 분리 */
console.log('\n[G] HUD 보강 — 미니 리더보드(3D 아이콘 5행+스크롤) · 먹이 폭주 카운트다운 · 위험 감지 펄스/화살표 · 하단 슬림 바 · 물약바 숨김 · 삼켜졌다 팝 분리');
{
  const h = makeContext(71);
  const AT = h.D.AquaTraits;

  /* --- 먹이 폭주 카운트다운 (FRENZY 게이지 연동) --- */
  const mem = { prevGauge: null, rate: null };
  let c0 = AT.frenzyCountdown({ frenzy: { active: false, cd: 0, gauge: 0, remain: 0 } }, 0.1, mem);
  ok('카운트다운 문구 형식 — "먹이 폭주까지 남은 시간 MM:SS" (게이지 0% → 기준 2.5/s → 00:40)', /^먹이 폭주까지 남은 시간 \d\d:\d\d$/.test(c0.text) && c0.mmss === '00:40' && c0.sec === 40, c0);
  /* 게이지가 빠르게 차면 남은 시간이 줄어든다(연동) */
  let m2 = { prevGauge: 0, rate: 2.5 };
  for (let i = 1; i <= 20; i++) c0 = AT.frenzyCountdown({ frenzy: { active: false, cd: 0, gauge: i * 2.5, remain: 0 } }, 0.5, m2); /* 5%/0.5s=10/s */
  ok('게이지 연동 — 10%/s 로 빨리 차면 추정 속도 ↑ · 남은 시간이 기준(14초)보다 크게 짧아진다', c0.rate > 4.5 && c0.sec < 12, { rate: c0.rate, sec: c0.sec, mmss: c0.mmss });
  const cAct = AT.frenzyCountdown({ frenzy: { active: true, cd: 0, gauge: 100, remain: 5.4 } }, 0.1, { prevGauge: 100, rate: 3 });
  ok('광란 중에는 남은 광란 시간 카운트다운 — "먹이 폭주!! 00:05"', cAct.active === true && cAct.text === '먹이 폭주!! 00:05' && cAct.mmss === '00:05', cAct);
  let m3 = { prevGauge: 60, rate: 3 };
  const cCd = AT.frenzyCountdown({ frenzy: { active: false, cd: 12, gauge: 0, remain: 0 } }, 0.1, m3);
  ok('광란 종료 잠금(fzCd 12초) 중에도 잠금+충전 시간을 합산해 표시', cCd.sec > 12 && cCd.mmss > '00:12', cCd);
  ok('fmtMMSS — 0→00:00 · 47→00:47 · 65→01:05 · 5999→99:59', AT.fmtMMSS(0) === '00:00' && AT.fmtMMSS(47) === '00:47' && AT.fmtMMSS(65) === '01:05' && AT.fmtMMSS(5999) === '99:59');

  /* --- 위험 감지 --- */
  const stD = { active: true, over: false, cm: 15, player: { x: 1000, y: 1000 }, rivals: [
    { name: '조개구이', alive: true, cm: 39, x: 1260, y: 1000, intruder: false },
    { name: '작은친구', alive: true, cm: 12, x: 1050, y: 1000, intruder: false },
    { name: '먼포식자', alive: true, cm: 80, x: 1000, y: 1700, intruder: true },
    { name: '죽은포식자', alive: false, cm: 90, x: 1010, y: 1000, intruder: false }
  ] };
  const di = AT.dangerInfo(stD);
  ok('위험 감지 — 나보다 크고 470px 안(조개구이 39cm · 260px · 오른쪽)만 잡는다 · 작은 물고기/먼 물고기/죽은 물고기 제외', di.threat === true && di.count === 1 && di.nearest.name === '조개구이' && di.nearest.dist === 260 && di.nearest.deg === 0, di.nearest);
  const ap = AT.arrowPos(di.nearest.deg, 390, 844, 30);
  ok('방향 `!` 화살표 위치 — 오른쪽(0°) 위협은 화면 오른쪽 가장자리(390-30=360, 가운데 y=422) · 회전 0°', ap.x === 360 && ap.y === 422 && ap.deg === 0, ap);
  const apL = AT.arrowPos(-90, 390, 844, 30); const apD = AT.arrowPos(180, 390, 844, 30);
  ok('위협 방향별 가장자리 배치 — 위(-90°)는 위쪽(422-30=392? y=30) · 왼쪽(180°)은 왼쪽(30,422)', apL.x === 195 && apL.y === 30 && apD.x === 30 && apD.y === 422, { apL, apD });
  const diGone = AT.dangerInfo({ active: true, over: false, cm: 60, player: { x: 1000, y: 1000 }, rivals: [{ name: '조개구이', alive: true, cm: 39, x: 1100, y: 1000 }] });
  ok('피하면 즉시 사라짐 — 내가 더 커졌거나(60>39) 위협이 반경 밖이면 threat false', diGone.threat === false && diGone.count === 0);
  const diFar = AT.dangerInfo({ active: true, over: false, cm: 15, player: { x: 1000, y: 1000 }, rivals: [{ name: '멀리', alive: true, cm: 99, x: 1500, y: 1000 }] });
  ok('반경 470px 밖(500px)은 위험 아님', diFar.threat === false);
  const diEnd = AT.dangerInfo({ active: false, over: true, cm: 15, player: { x: 0, y: 0 }, rivals: [] });
  ok('게임 종료·비활성 상태면 위험 false', diEnd.threat === false);

  /* --- 미니 리더보드 행 (3D 물고기 + 닉네임 + 크기 · 내 행 강조) --- */
  const stR = { active: true, over: false, aquaSkin: 'orca_legendary', allRanks: [
    { rank: 1, name: '동글동글', isPlayer: false, cm: 41 }, { rank: 2, name: '나', isPlayer: true, cm: 33 }, { rank: 3, name: '상어조아', isPlayer: false, cm: 30 }
  ], rivals: [{ name: '동글동글', art: 'blue_tang' }, { name: '상어조아', art: 'shark' }] };
  const rh = AT.rankRowsHtml(stR);
  ok('리더보드 행 HTML — 행마다 3D 물고기 아이콘(webp) + 순위 + 닉네임 + cm · 내 행 .me + 내 물고기(범고래=fish-shark)', (rh.match(/class="aqrm-row/g) || []).length === 3 && /<img class="aqrm-ic" src="assets\/artpack\/survival-aqua\/fish-blue_tang\.webp\?v=182"/.test(rh) && /fish-shark\.webp/.test(rh) && /class="aqrm-row me"[^]*?<span>나<\/span>[^]*?<em>33.0cm<\/em>/.test(rh) && /aqrm-ic/.test(rh) && !/assets\/icons\/chibi/.test(rh), { sample: rh.slice(0, 230) });
  ok('리더보드에 2D 치비 이미지 0개 — 전부 3D 렌더 webp', !/chibi/.test(rh) && (rh.match(/\.webp/g) || []).length === 3);

  /* --- 리더보드 CSS — 반투명 rgba(15,23,42,.48) · 폭 126px · 우측 8px · 5행 높이 100px 내부 스크롤 · own 행 강조 · text-box-trim none --- */
  ok('리더보드 CSS — rgba(15, 23, 42, 0.48) 반투명 · right 8px · width 126px · FRENZY 바 아래 top safe+144px · 5행 × 20px = max-height 100px + overflow-y auto(6~10위 스크롤)',
    /html body #aqRankMini \{[^}]*background:\s*rgba\(15, 23, 42, 0\.48\)\s*!important/.test(CSS) && /#aqRankMini \{[^}]*right:\s*8px\s*!important/.test(CSS) && /#aqRankMini \{[^}]*width:\s*126px\s*!important/.test(CSS) && /#aqRankMini \{[^}]*top:\s*calc\(env\(safe-area-inset-top, 0px\) \+ 144px\)\s*!important/.test(CSS) && /\.aqrm-list \{[^}]*max-height:\s*100px\s*!important[^}]*overflow-y:\s*auto\s*!important/.test(CSS) && /\.aqrm-row \{[^}]*height:\s*20px\s*!important/.test(CSS));
  ok('리더보드 글씨 10~11px 흰색 · 내 행 노랑 강조 · 접기(−) 스팬 · text-box-trim: none(요소·자식 전부)',
    /\.aqrm-row \{[^}]*font-size:\s*10px\s*!important/.test(CSS) && /\.aqrm-title \{[^}]*font-size:\s*10px\s*!important/.test(CSS) && /\.aqrm-row\.me \{[^}]*background:\s*rgba\(255, 224, 102, \.24\)\s*!important/.test(CSS) && /\.aqrm-x \{[^}]*width:\s*18px\s*!important/.test(CSS) && /#aqRankMini \{[\s\S]*?text-box-trim:\s*none\s*!important/.test(CSS) && /#aqRankMini \* \{ text-box-trim:\s*none\s*!important/.test(CSS));
  ok('리더보드 기본 5행 · 접힘 클래스 유지(#aqRankMini.collapsed display none) · 상단 랭킹 알약 토글(aquariumRankToggle) 그대로', AT.RANK_ROWS_VISIBLE === 5 && /#aqRankMini\.collapsed \{ display:\s*none\s*!important/.test(CSS));

  /* --- tick 통합: 새 판에서 리더보드 기본 열기 · 봇 치어 스케일 · HUD 상태 --- */
  const calls = { rankOpen: [], riv: {}, addFz: [] };
  const rt = { rankOpen(o) { calls.rankOpen.push(o); return true; }, setRivalField(i, k, v) { calls.riv[i + ':' + k] = v; return true; }, sizeFor(lv) { return 26 + Math.max(0, lv - 1) * 10; }, addFz(n) { calls.addFz.push(n); }, setPlayerSize() {} };
  AT.resetRun();
  const stT = { active: true, over: false, stage: 1, aquaSkin: 'blue_tang_common', t: 0.2, cm: 15, lv: 1, stats: { growth: 1.12, speed: 1, xpMul: 1 },
    rivals: [{ name: 'A봇', alive: true, cm: 15, lv: 1, intruder: false }, { name: 'B봇', alive: true, cm: 15, lv: 4, intruder: false }, { name: '난입', alive: true, cm: 33, lv: 1, intruder: true }, { name: 'C봇', alive: false, cm: 15, lv: 1, intruder: false }],
    frenzy: { active: false, cd: 0, gauge: 0, remain: 0 }, feverT: 0, buffs: { starT: 0 }, zoom: { eff: 1 }, labels: [], layout: { w: 440, h: 952 } };
  const evT = AT.tick(stT, 1000, rt);
  ok('새 판 tick — 리더보드 자동 펼침 rankOpen(true) 1회 · 델타 0(첫 폴링은 광란 충전 0)', calls.rankOpen.length === 1 && calls.rankOpen[0] === true && evT.added === 0);
  const wantA = 26 * 1.12 * AT.botStartK(0) * AT.sizeScaleAt(1); const wantB = 26 * 1.12 * AT.botStartK(1) * AT.sizeScaleAt(4);
  ok('봇도 같은 치어 스케일 — lv1 봇 startEff = 26×성장×startK×0.42 ≈ ' + wantA.toFixed(2) + ' / lv4 봇은 배율 ↑ · 난입 강적·죽은 봇은 건드리지 않음',
    Math.abs(calls.riv['0:startEff'] - wantA) < 0.02 && Math.abs(calls.riv['1:startEff'] - wantB) < 0.02 && calls.riv['2:startEff'] === undefined && calls.riv['3:startEff'] === undefined, calls.riv);
  const stT2 = Object.assign({}, stT, { t: 1.2, frenzy: { active: false, cd: 0, gauge: 10, remain: 0 } });
  AT.tick(stT2, 1200, rt);
  ok('같은 판 다음 폴링 — rankOpen 재호출 0(사용자가 접어도 다시 열지 않음) · 카운트다운/HUD 상태 갱신', calls.rankOpen.length === 1 && AT.state().fc && /^먹이 폭주까지 남은 시간/.test(AT.state().fc.text), AT.state().fc);

  /* --- 하단 슬림 바 · 위험 DOM 펄스/화살표 상태 (tick → state) --- */
  const stD2 = Object.assign({}, stT, { t: 1.4, cm: 15, player: { x: 1000, y: 1000 }, rivals: [{ name: '조개구이', alive: true, cm: 39, x: 1200, y: 1000, intruder: false }] });
  AT.tick(stD2, 1400, rt);
  const stDanger = AT.state().danger;
  ok('tick 위험 상태 — 큰 물고기 근접 시 danger.threat true · count 1 · nearest 조개구이', stDanger && stDanger.threat === true && stDanger.count === 1 && stDanger.nearest.name === '조개구이', stDanger);
  const stSafe = Object.assign({}, stD2, { t: 1.6, rivals: [{ name: '조개구이', alive: true, cm: 39, x: 1900, y: 1000, intruder: false }] });
  AT.tick(stSafe, 1600, rt);
  ok('위험이 사라지면 tick 즉시 danger.threat false (펄스·화살표 off)', AT.state().danger && AT.state().danger.threat === false);

  /* --- CSS: 위험 펄스/화살표 · 카운트다운 흰 외곽선 · 슬림 바 --- */
  ok('CSS 위험 펄스 — inset 붉은/주황 box-shadow + 깜빡임 애니메이션 · ! 화살표(삼각형 + 원형 !) + 회전 --deg · 반대회전으로 ! 글자는 upright', /#aqTraitsFx \.aqdp \{[^}]*box-shadow:\s*inset 0 0 46px 12px rgba\(255, 92, 44, \.58\)/.test(CSS) && /#aqTraitsFx \.aqdp\.on \{[^}]*animation:\s*aqdPulse/.test(CSS) && /#aqTraitsFx \.aqda \{[^}]*rotate\(var\(--deg, 0deg\)\)/.test(CSS) && /#aqTraitsFx \.aqda b \{[^}]*rotate\(calc\(-1 \* var\(--deg, 0deg\)\)\)/.test(CSS) && /\.aqda-tri \{[^}]*border-left:\s*14px solid #FF6A3A/.test(CSS));
  ok('CSS 먹이 폭주 카운트다운 — 상단 중앙 왼쪽 영역(top safe+147px) · 흰 글씨 + v175 외곽선 0 + 얇은 그림자(0 2px 6px rgba(0,0,0,.55))', /#aqTraitsFx \.aqfc \{[^}]*top:\s*calc\(env\(safe-area-inset-top, 0px\) \+ 147px\)/.test(CSS) && /#aqTraitsFx \.aqfc \{[^}]*color:\s*#FFFFFF[^}]*-webkit-text-stroke:\s*0;/.test(CSS) && /#aqTraitsFx \.aqfc \{[^}]*text-shadow:\s*0 2px 6px rgba\(0,0,0,\.55\)/.test(CSS));
  ok('CSS 하단 슬림 바 — v148(#44008): 부스트 원(좌하단 66px · bottom safe+18) 바로 위 8px 세로 적층 — left max(12px…) · bottom safe+92px · width 152px · 반투명 rgba(15,23,42,0.48) · 360px 폰에서도 오른쪽 끝 164px < 아쿠아 방 알약 시작(~228px)', /#aqTraitsFx \.aqsl \{[^}]*left:\s*max\(12px, env\(safe-area-inset-left, 0px\)\)[^}]*bottom:\s*calc\(env\(safe-area-inset-bottom, 0px\) \+ 92px\)[^}]*width:\s*152px/.test(CSS) && /#aqTraitsFx \.aqsl \{[^}]*background:\s*rgba\(15, 23, 42, 0\.48\)/.test(CSS) && 18 + 66 + 8 === 92 && 12 + 152 === 164 && 164 + 8 <= 228);

  /* --- 본게임 물약 퀵바 · #heroHud 100% 숨김 가드 (실기기 43947) --- */
  ok('숨김 가드 CSS — body.mode-arcade / body.cpl-aqua-on / :has(#arcadePlay.show) / :has(#aquaHud.on) 어느 경우든 #v105Quick·#heroHud·#hudTL/TR/Bottom display: none !important (+ visibility hidden · pointer-events none) · v125 의 #hud #hudTL #heroHud 보다 높은 특이도(#heroHud.glass)',
    /html body\.mode-arcade #v105Quick[\s\S]{0,4000}display:\s*none\s*!important;\s*visibility:\s*hidden\s*!important;\s*opacity:\s*0\s*!important;\s*pointer-events:\s*none\s*!important/.test(CSS) && /body\.cpl-aqua-on #v105Quick/.test(CSS) && /body:has\(#arcadePlay\.show\) #v105Quick/.test(CSS) && /body:has\(#aquaHud\.on\) #v105Quick/.test(CSS) && /body:has\(#arcadePlay\[data-game="aqua"\]\.show\) #v105Quick/.test(CSS) && /body\.cpl-aqua-on #heroHud\.glass/.test(CSS) && /body\.cpl-aqua-on #hud #hudTL #heroHud\.glass/.test(CSS) && /body:has\(#aquaHud\.on\) #heroHud\.glass/.test(CSS) && /body\.cpl-aqua-on #v105Quick\[role="group"\]/.test(CSS));
  ok('숨김 가드 JS — 아쿠아 실행 중 body 에 .cpl-aqua-on 클래스 부여 · 종료 시 제거', /classList\.toggle\(\x27cpl-aqua-on\x27,\s*!!on\)/.test(SAT));
  const hb = makeContext(72);
  const stB1 = { active: true, over: false, stage: 1, aquaSkin: 'clownfish_common', t: 0.2, cm: 14, lv: 1, stats: { growth: 1, speed: 1, xpMul: 1 }, rivals: [], frenzy: { active: false, cd: 0, gauge: 0 }, zoom: { eff: 1 }, labels: [], layout: { w: 440, h: 952 } };
  hb.D.AquaTraits.tick(stB1, 100, { rankOpen() {}, setRivalField() {}, sizeFor() { return 26; }, addFz() {}, setPlayerSize() {} });
  const on1 = hb.doc.body.classList.contains('cpl-aqua-on');
  hb.D.AquaTraits.tick(Object.assign({}, stB1, { active: false }), 200, {});
  const on2 = hb.doc.body.classList.contains('cpl-aqua-on');
  ok('body.cpl-aqua-on — 판 시작 tick 에서 붙고, 종료 tick 에서 떨어짐', on1 === true && on2 === false);

  /* --- "…에게 삼켜졌다!" 팝 Y 분리 훅 (직전 회피/XP 팝과 같은 Y 겹침 0) --- */
  const hc = makeContext(73, { ctx2d: true });
  const calls2 = hc.sandbox._ctxCalls; const P = hc.sandbox.CanvasRenderingContext2D.prototype;
  P.fillText('조개구이에게 삼켜졌다!', 220, 400); P.strokeText('조개구이에게 삼켜졌다!', 220, 400);
  P.fillText('회피! +14 XP · +2 코인', 220, 400); P.fillText('나 · 14cm', 220, 400); P.fillText('+12', 220, 300);
  const eatenCalls = calls2.filter(c => /삼켜졌다/.test(c.t)); const other = calls2.filter(c => !/삼켜졌다/.test(c.t));
  ok('삼켜졌다 팝 — fill·stroke 모두 Y +34 아래로 분리(400 → 434) · 다른 팝/이름표/숫자 텍스트는 원위치 그대로', eatenCalls.length === 2 && eatenCalls.every(c => c.y === 400 + AT.EATEN_POP_SHIFT) && eatenCalls[0].op === 'fill' && eatenCalls[1].op === 'stroke' && other.every(c => (c.t === '+12' ? c.y === 300 : c.y === 400)), { eaten: eatenCalls });
  ok('EATEN_POP_SHIFT = 34 (직전 회피 팝과의 Y 겹침 여유 ≥ 30px) · 패치는 1회만(멱등)', AT.EATEN_POP_SHIFT === 34 && P.__v144EatenShift === true && AT.patchCanvasEatenText() === false);

  /* --- 치어 출발 수학 검증 (engine 감쇠 시뮬레이션) --- */
  const rtS = { sizeFor(lv) { return lv === 13 ? 116 : 26 * Math.pow(1.09, lv - 1); }, setPlayerSize(size) { rtS.size = size; rtS.eff = size * rtS.vk; }, eff: 26, vk: 1 };
  const runFake = (lv, growth, frames) => {
    const st = { active: true, over: false, lv: lv, stats: { growth: growth }, pVisK: rtS.vk, cm: 0 };
    const target = rtS.sizeFor(lv) * growth; const dt = 1 / 60;
    for (let i = 0; i < frames; i++) { AT.enforceSize(dt, st, rtS); const k = Math.min(1, dt * 1.8); rtS.eff += (target - rtS.eff) * k; }
    return { eff: rtS.eff, cm: Math.round(rtS.eff * 1.25), desired: target * AT.sizeScaleAt(lv) };
  };
  rtS.eff = 32; const r1 = runFake(1, 1, 90);
  ok('enforceSize(치어) — Lv.1 에서 엔진 감쇠 후 eff 가 목표(26×0.42=10.92 → 14cm)에 정확히 착지', Math.abs(r1.eff - r1.desired) < 0.05 && r1.cm >= 12 && r1.cm <= 16, { eff: +r1.eff.toFixed(3), desired: +r1.desired.toFixed(3), cm: r1.cm });
  rtS.eff = 10.92; const r13 = runFake(13, 1.1202, 90);
  ok('enforceSize(성장 후) — Lv.13 이면 배율 0.68 → eff ' + r13.eff.toFixed(1) + 'px ≈ ' + r13.cm + 'cm (100cm 포식자 구간)', r13.cm >= 100 && r13.cm < 160 && Math.abs(r13.eff - r13.desired) < 0.05, { cm: r13.cm, scale: +AT.sizeScaleAt(13).toFixed(3) });
  ok('sizeScaleAt — 1→0.42 · 5→0.47 · 9→0.56 · 14→0.71 · 19→0.86 · 22→0.95 · 26→1.0 · 40→1.0 (단조 증가 · 1.0 상한)', AT.sizeScaleAt(1) === 0.42 && AT.sizeScaleAt(5) === 0.47 && AT.sizeScaleAt(9) === 0.56 && AT.sizeScaleAt(14) === 0.71 && AT.sizeScaleAt(19) === 0.86 && AT.sizeScaleAt(22) === 0.95 && AT.sizeScaleAt(26) === 1 && AT.sizeScaleAt(40) === 1 && AT.sizeScaleAt(11) > AT.sizeScaleAt(10));
  /* visK 불일치 자가 보정 — state.pVisK(2) 와 엔진 내부 visK(1) 가 다른 순간에도 1~2폴링에 수렴 */
  const rtM = { sizeFor(lv) { return 26; }, setPlayerSize(size) { rtM.size = size; rtM.eff = size * 1; }, eff: 26, size: 0 };
  AT.resetRun();
  const stM = { active: true, over: false, stage: 1, aquaSkin: 'clownfish_common', t: 0.1, cm: 33, lv: 1, eff: 26, pVisK: 2, stats: { growth: 1 }, rivals: [], frenzy: { active: false, cd: 0, gauge: 0, remain: 0 }, zoom: { eff: 1 }, labels: [], layout: { w: 440, h: 952 }, feverT: 0, buffs: { starT: 0 } };
  const rtNoop = { rankOpen() {}, setRivalField() {}, sizeFor() { return 26; }, addFz() {}, setPlayerSize() {} };
  for (let i = 0; i < 150; i++) {
    stM.t += 1 / 60; AT.enforceSize(1 / 60, stM, rtM);
    rtM.eff += (26 - rtM.eff) * Math.min(1, (1 / 60) * 1.8); stM.eff = rtM.eff; stM.cm = Math.round(rtM.eff * 1.25);
    if (i % 6 === 5) AT.tick(stM, i, rtNoop);
  }
  ok('enforceSize visK 자가 보정 — pVisK 2 vs 내부 visK 1 불일치에도 잠시 뒤 eff ' + stM.eff.toFixed(2) + ' ≈ 10.92 (약 ' + stM.cm + 'cm) 로 수렴', near(stM.eff, 10.92, 0.6) && stM.cm >= 12 && stM.cm <= 16 && near(AT.state().sizeApplied.vkUsed, 1, 0.08), { eff: +stM.eff.toFixed(2), cm: stM.cm, vkUsed: +AT.state().sizeApplied.vkUsed.toFixed(3) });
  ok('물고기 선택 그리드 — 20장 이상일 때 행이 눌리지 않도록 grid-auto-rows: max-content · align-content: start (스크롤 정상)', /grid-auto-rows:\s*max-content/.test(CSS) && /align-content:\s*start/.test(CSS));
  const rEgg = (function () { const st = { active: true, over: false, lv: 3, stats: { growth: 1 }, pVisK: 1, eggUi: { modalOpen: true, bodyAegOpen: false } }; return AT.enforceSize(1 / 60, st, rtS); })();
  ok('알까기 모달 일시정지 중에는 크기 강제 0 (enforceSize null)', rEgg === null);
}

console.log('\n==============================');
console.log('NOTES (summary):');
NOTES.forEach(n => console.log('  · ' + n.name + ' → ' + JSON.stringify(n.data)));
console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
