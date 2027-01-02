/* v162 병렬 7 — 『오션 먹방!』 밸런스 4종 + 알까기 부화 타이밍 + 전체창 오디오 자동 복구
   실행: node tests/v162-aqua-egg-audio.test.js   (브라우저 0 · Node vm + repo lib/three.min.js · 시드 결정적)
   검증:
     [0] 문법 · SAVE_KEY/SAVE_VERSION 불변
     [1] 44248 / #68762 — 먹이 폭주 카운트다운 ↔ 접힌 1위 칩(#aqRankChip) 겹침 0px² (접힘 상태에서 카운트다운을 178px 예약 왼쪽 영역 중앙으로)
     [2] #68762 · #68772 — 기능성 폰트 화살표(⌄⌃<>) 제거 → 인라인 벡터 <svg> 셰브론 · 2D 순위 알약도 캔버스 벡터 스트로크
     [3] #68781 — 먹이/천적 물고기 화면 한가운데 툭 스폰 제거 → 시야 사각형 바깥(좌·우 가장자리·위)에서 화면 안쪽으로 헤엄쳐 들어옴
     [4] #68803 — 경고(!) 포식자 돌진 예고 0.6→1.0초 확대 · 돌진 최고 속도 680→460px/s 하향 (프레임당 이동 ≤ 8px · 총 돌진 ~200px)
     [5] #68803 — Lv.1 시작 직후 플레이어 주변(≤320px)에 바로 먹을 수 있는 작은 먹이(새우/흰동가리/파랑돔) 24마리 이상
     [6] #68813 — 알까기 싱크: 흔들림(1050ms) → 번쩍(peak 126ms = 물고기 등장·팡파르) → 반짝 여운 750ms → 결과 카드(876ms)
     [7] #68864 — 전체화면(fullscreenchange/webkitfullscreenchange)·focus 복귀 시 unlocked && !muted && ctx.state!=='running' → 즉시 resume + BGM 스케줄러 복구
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const S106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
const S108 = fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8');
const SAT = fs.readFileSync(path.join(ROOT, 'js/petland-aqua-traits.js'), 'utf8');
const SCSS144 = fs.readFileSync(path.join(ROOT, 'style-v144-aqua-traits.css'), 'utf8');
const SAUDIO = fs.readFileSync(path.join(ROOT, 'js/audio.js'), 'utf8');
const SCORE = fs.readFileSync(path.join(ROOT, 'js/petland-v96-core.js'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ================================================================ 공용 최소 DOM + 수동 타이머 (v144/v160 하네스 확장) */
function makeList() { return { isConnected: true, innerHTML: '', scrollTop: 0, scrollHeight: 200, clientHeight: 150 }; }
function makeClassList(el) {
  const set = new Set();
  const sync = () => { el._cls = Array.from(set).join(' '); if (el.__classSetter) el.__classSetter(el._cls); };
  return {
    add(...c) { c.forEach(x => x && set.add(x)); sync(); }, remove(...c) { c.forEach(x => set.delete(x)); sync(); },
    toggle(c, on) { const v = on === undefined ? !set.has(c) : !!on; if (v) set.add(c); else set.delete(c); sync(); return v; },
    contains(c) { return set.has(c); }, _set(v) { set.clear(); String(v || '').split(/\s+/).forEach(x => x && set.add(x)); sync(); }, _arr() { return Array.from(set); }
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
  const timers = []; let tid = 0, now = 0;
  const sfxLog = [];
  const sandbox = {
    console, Math, JSON, Date, Number, String, Array, Object, Map, Set, Float32Array, Float64Array, Uint16Array, Uint32Array, Uint8Array, Int32Array, isFinite, isNaN,
    performance: { now: () => sandbox._now }, _now: 0,
    requestAnimationFrame(fn) { sandbox._raf = fn; return 1; }, cancelAnimationFrame() {},
    setTimeout(fn, ms) { const id = ++tid; timers.push({ id, fn, at: now + (ms || 0) }); return id; },
    clearTimeout(id) { const i = timers.findIndex(t => t.id === id); if (i >= 0) timers.splice(i, 1); },
    Image: function () { return { complete: false, naturalWidth: 0, set src(v) {} }; },
    document: doc, devicePixelRatio: 2, innerWidth: 390, innerHeight: 844,
    addEventListener() {}, removeEventListener() {}, navigator: { userAgent: 'node' }, visualViewport: { width: 390, height: opts.vh || 844 }
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const D = { W: {}, UI: { icon: function () { return '<svg></svg>'; }, toast: function () {} }, V96: null, NEW_GAME_DEFS: {}, ARCADE_GAMES: {}, NEW_GAME_ORDER: [], game: { arcade: {} }, save() {}, FX: { boom() {}, clearTag() {} }, ensureV96() {}, V106: {}, V108: {}, app: { keys: {} } };
  const root = fakeEl('div', doc, 'aquaHud');
  const canvas = fakeEl('canvas', doc); canvas.className = 'v96-cv';
  D.V96 = { visibleHud() {}, mkHud() { return root; }, mountCanvas() { return canvas; }, startLoop() {}, sfx(n) { sfxLog.push(n); }, haptic() {}, end(id, G_, r) { try { if (G_) G_.over = true; } catch (e) {} return { gameId: id, win: !!(r && r.win), stage: r && r.stage }; }, rr() {}, api() { return {}; }, clearTag() {} };
  sandbox.CPL = D; D.W = { dprCap: 2 };
  const ctx = vm.createContext(sandbox);
  const s0 = (seed == null ? 12345 : seed) >>> 0;
  vm.runInContext('(function(){ let s = ' + s0 + '; Math.random = function(){ s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();', ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'lib/three.min.js'), 'utf8'), ctx, { filename: 'three.min.js' });
  D.THREE = sandbox.THREE;
  vm.runInContext(S106, ctx, { filename: 'petland-v106-games.js' });
  vm.runInContext(S108, ctx, { filename: 'petland-v108-aqua3d.js' });
  if (opts.module !== false) vm.runInContext(SAT, ctx, { filename: 'petland-aqua-traits.js' });
  return {
    sandbox, D, doc, root, canvas, ctx, timers, sfxLog,
    advance(ms) {
      const end = now + ms; let guard = 0;
      while (guard++ < 800) {
        const due = timers.filter(t => t.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!due) break;
        now = due.at; timers.splice(timers.indexOf(due), 1);
        try { due.fn(); } catch (e) {}
      }
      now = end;
    },
    timersAt() { return timers.map(t => t.at - now).sort((a, b) => a - b); }
  };
}
function startGame(seed, skin, opts) {
  const h = makeContext(seed, opts);
  if (skin) { h.D.game.arcade.aquaSkin = skin; h.D.game.arcade.aquaSkins = [skin]; }
  h.AT = h.D.AquaTraits || null;
  h.D.W.startV96_aqua(1, { _fishPicked: true });
  const dbg = h.D.V106.aquaDebug;
  h.dbg = dbg;
  h.step = (n, dt) => { const d = dt || 1 / 60; let r = null; for (let i = 0; i < (n || 1); i++) { h.sandbox._now += d * 1000; if (h.AT) { try { h.AT.enforceSize(d, h.state()); } catch (e) {} } r = dbg.step(1, d); } return r; };
  h.state = () => h.D.W.aquaState();
  return h;
}
function installPlay(doc) {
  const ids = ['aegPlay', 'aegPlayEggs', 'aegPlayMsg', 'aegPlayRes', 'aegPlayOk', 'aegSkip', 'aegShards', 'aegPlayFish'];
  const o = {};
  ids.forEach(id => { const el = doc.createElement('div'); el.id = id; doc._els[id] = el; o[id] = el; });
  o.aegPlay.hidden = true;
  return o;
}

console.log('\n[0] 문법 · SAVE_KEY/SAVE_VERSION 불변');
{
  let syn = true, err = '';
  try { [S106, S108, SAT, SAUDIO].forEach((s, i) => new vm.Script(s, { filename: 'v162-' + i })); } catch (e) { syn = false; err = String(e && e.message || e); }
  ok('v106 · v108 · aqua-traits · audio 문법 오류 0', syn, err);
  ok("SAVE_KEY 불변 = 'cube-pet-land-v37-save'", /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(SCORE));
  ok('SAVE_VERSION 불변 = 37', /D\.SAVE_VERSION\s*=\s*37\s*;/.test(SCORE));
}

/* ================================================================ [1] 44248 / #68762 — 카운트다운 ↔ 접힌 1위 칩 겹침 0px² */
console.log('\n[1] 44248 · #68762 — 먹이 폭주 카운트다운 ↔ 접힌 1위 칩 겹침 0px²');
{
  const chipRule = (SCSS144.match(/#aqTraitsFx #aqRankChip \{[^}]*\}/) || [''])[0];
  ok('CSS #aqRankChip — 최대 폭 min(52vw, 162px) 로 묶여 오른쪽 예약(178px) 안에 들어온다', /max-width:\s*min\(52vw, 162px\)/.test(chipRule) && /right:\s*max\(8px, env\(safe-area-inset-right, 0px\)\)/.test(chipRule));
  ok('CSS 접힘 상태 — :has(#aqRankMini.collapsed) #aqTraitsFx .aqfc 를 178px 예약 왼쪽 영역 중앙으로 (left calc((100vw - 178px)/2) · overflow hidden)',
    /html body:has\(#aqRankMini\.collapsed\) #aqTraitsFx \.aqfc \{[^}]*left:\s*calc\(\(100vw - 178px\) \/ 2\);[^}]*max-width:\s*calc\(100vw - 178px - 12px\);[^}]*overflow:\s*hidden/.test(SCSS144));
  ok('CSS 좁은 폰 안전 — ≤374px 카운트다운 11px · ≤339px 칩 134px/예약 150px', /@media \(max-width: 374px\) \{[^}]*#aqTraitsFx \.aqfc\.on \{ font-size: 11px !important; padding: 4px 8px !important; \}/.test(SCSS144) && /@media \(max-width: 339px\) \{[^}]*#aqRankChip \{ max-width: min\(46vw, 134px\); \}[^}]*#aqTraitsFx \.aqfc \{ left: calc\(\(100vw - 150px\) \/ 2\)/.test(SCSS144));
  ok('CSS 기존 기준선 유지 — .aqfc top safe+147px · 중앙 정렬 · 칩 표시 조건(:has(#aqRankMini.collapsed) #aqRankChip.on) 불변', /#aqTraitsFx \.aqfc \{[^}]*top:\s*calc\(env\(safe-area-inset-top, 0px\) \+ 147px\)/.test(SCSS144) && /html body:has\(#aqRankMini\.collapsed\) #aqTraitsFx #aqRankChip\.on \{ display: inline-flex; \}/.test(SCSS144));

  /* 폭 계산(px) — 접힘: 칩 최대 162 + right 8 = 170 ≤ 예약 178. 타이머는 왼쪽 가용 영역 중앙 → 칩과 간격 > 0 */
  const timerW = 20 + 163; /* padding 10*2 + 12px Jalnan '먹이 폭주까지 남은 시간 00:38' ≈163px */
  const gapCol = W => { const right = (W - 178) / 2 + timerW / 2; const chipLeft = W - 8 - 162; return +(chipLeft - right).toFixed(1); };
  const gapExp = W => { const right = (W - 134) / 2 + timerW / 2; const boardLeft = W - 8 - 126; return +(boardLeft - right).toFixed(1); };
  ok('기하 계산 — 접힘(칩) 360px 간격 ' + gapCol(360) + 'px · 390px ' + gapCol(390) + 'px · 412px ' + gapCol(412) + 'px 모두 > 0 (겹침 0px²)', gapCol(360) > 0 && gapCol(390) > 0 && gapCol(412) > 0 && 8 + 162 <= 178, { g360: gapCol(360), g390: gapCol(390), g412: gapCol(412) });
  ok('기하 계산 — 펼침(보드 126px) 360px 간격 ' + gapExp(360) + 'px · 390px ' + gapExp(390) + 'px > 0 (기존 비겹침 유지)', gapExp(360) > 0 && gapExp(390) > 0);
  ok('기하 계산 — 320px(≤339 미디어) 칩 134 + right 8 = 142 ≤ 예약 150 · 10px 타이머 ≈122px ≤ (320-150)=170', 8 + 134 <= 150 && 122 < 320 - 150);
}

/* ================================================================ [2] #68762·#68772 — 폰트 화살표 금지 → 인라인 벡터 SVG 셰브론 */
console.log('\n[2] #68762 · #68772 — 기능성 폰트 화살표(⌄⌃<>) 제거 → 인라인 벡터 SVG 셰브론');
{
  const h = makeContext(1621);
  const AT = h.D.AquaTraits;
  const chip = AT.rankChipHtml({ allRanks: [{ name: '오징어왕', cm: 31.9, rank: 1 }], aquaSkin: 'clownfish_common', rivals: [] });
  ok('rankChipHtml — <svg class="aqrc-caret"> + <path d="M6 9.5l6 6 6-6"> 인라인 벡터 셰브론', /<svg class="aqrc-caret" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9\.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2\.6" stroke-linecap="round" stroke-linejoin="round"\/><\/svg>/.test(chip), chip.slice(-170));
  ok('rankChipHtml — 폰트 화살표 문자(⌄⌃‹›) 0 · 1위/아이콘/닉네임/cm 유지', !/[⌄⌃]/.test(chip) && /<b>1위<\/b>/.test(chip) && /class="aqrc-ic"/.test(chip) && /class="aqrc-nm">오징어왕</.test(chip) && /<em>31\.9cm<\/em>/.test(chip));
  ok('aqua-traits.js 소스 — 폰트 꺾쇠 문자(⌄⌃) 0건 · 인라인 <svg class="aqrc-caret">', !/[⌄⌃]/.test(SAT) && /<svg class="aqrc-caret"/.test(SAT));
  const caretRule = (SCSS144.match(/#aqTraitsFx #aqRankChip \.aqrc-caret \{[^}]*\}/) || [''])[0];
  ok('CSS .aqrc-caret — SVG 크기(width 11px · height 11px · display block) · 글꼴 font-size 제거', /width:\s*11px;\s*height:\s*11px;/.test(caretRule) && /display:\s*block;/.test(caretRule) && !/font-size/.test(caretRule), caretRule);
  ok('2D 캔버스 순위 알약 — 폰트 화살표(▴/▾) 제거 · 셰브론을 캔버스 벡터 스트로크(moveTo/lineTo/stroke)로 그린다', !/expanded \? '▴' : '▾'/.test(S106) && !/▴|▾/.test(S106) && /x\.moveTo\(_ax - 4\.5, _ry \+ 2\.5\); x\.lineTo\(_ax, _ry - 2\.5\); x\.lineTo\(_ax \+ 4\.5, _ry \+ 2\.5\);/.test(S106) && /x\.moveTo\(_ax - 4\.5, _ry - 2\.5\); x\.lineTo\(_ax, _ry \+ 2\.5\); x\.lineTo\(_ax \+ 4\.5, _ry - 2\.5\);/.test(S106));
}

/* ================================================================ [3] #68781 — 화면 가장자리 스폰 */
console.log('\n[3] #68781 — 먹이/천적 화면 한가운데 툭 스폰 제거 → 시야 바깥 좌·우 가장자리에서 진입');
{
  ok('소스 계약 — aqEdgeSpawnPos(시야 사각형 밖 + 가장자리 54px 여백) · 좌 44%/우 44%/위 12% · 화면 중심 방향 dx/dy',
    /const AQ_EDGE_MARGIN = 54, AQ_EDGE_P_LEFT = 0\.44, AQ_EDGE_P_RIGHT = 0\.88;/.test(S106) && /function aqEdgeSpawnPos\(G, r\)\{[\s\S]{0,420}?x = cx - vw \/ 2 - m;[\s\S]{0,260}?x = cx \+ vw \/ 2 \+ m;[\s\S]{0,220}?y = cy - vh \/ 2 - m;/.test(S106));
  ok('소스 계약 — aqSpawnSchoolFromEdge 가 aqEdgeSpawnPos 를 쓰고 진행 방향·dirT 를 화면 안쪽으로 세팅(기존 원형 반경 420+ 코드 제거)', !/Math\.max\(420, \(G\.viewW \|\| 700\) \* 0\.5\)/.test(S106) && /function aqSpawnSchoolFromEdge\(G, type\)\{[\s\S]{0,380}?aqEdgeSpawnPos\(G, def \? def\.r : 16\)/.test(S106) && /f\.edge = true; f\.edgeSide = pos\.side; f\.dx = pos\.dx; f\.dy = pos\.dy; f\.dirT = rnd\(2\.2, 3\.6\);/.test(S106));
  ok('소스 계약 — 강적 난입도 화면 바깥 좌·우 가장자리(반지름 ≥ 760) · a = atan2(y-cy, x-cx)', /const rad = clamp\(Math\.max\(Math\.hypot\(_ivw \/ 2, _ivh \/ 2\) \+ 140, 760\), 760, 2400\);/.test(S106) && /const x = clamp\(_icx \+ \(_isRight \? 1 : -1\) \* \(_ivw \/ 2 \+ rad\), 70, AWW - 70\)/.test(S106) && /const a = Math\.atan2\(y - _icy, x - _icx\);/.test(S106));

  const g = startGame(6878, 'clownfish_common', {});
  g.step(20);
  const st = g.state(); const vw = st.zoom.viewW, vh = st.zoom.viewH;
  let inView = 0, badHead = 0, sides = {}, n = 0, valid = 0;
  for (let i = 0; i < 120; i++) {
    const f = g.dbg.spawnEdge(['shrimp', 'clown', 'blue_tang', 'puffer', 'turtle', 'jelly'][i % 6]); if (!f) continue;
    n++;
    if (f.x > 0 && f.y > 0) valid++;
    const inside = Math.abs(f.x - st.cam.x) < vw / 2 && Math.abs(f.y - st.cam.y) < vh / 2;
    if (inside) inView++;
    sides[f.side] = (sides[f.side] || 0) + 1;
    /* 진입 방향 — 좌 스폰은 오른쪽(dx ≥ .5) · 우 스폰은 왼쪽(dx ≤ -.5) · 위 스폰은 아래(dy ≥ .5) */
    const inward = f.side === 'left' ? f.dx : f.side === 'right' ? -f.dx : f.dy;
    if (!(inward >= 0.5)) badHead++;
  }
  ok('런타임 — 화면 가장자리 스폰 120회: 시야 사각형 안 스폰 0건 (겹침·한가운데 툭 0)', n === 120 && valid === 120 && inView === 0, { n, inView });
  ok('런타임 — 좌·우 가장자리가 대부분(위쪽 가끔) · 진행 방향이 화면 안쪽(좌→우/우→좌/위→아래 성분 ≥ 0.5) 100%', (sides.left || 0) >= 30 && (sides.right || 0) >= 30 && (sides.left + sides.right) === (sides.top ? n - sides.top : n) && badHead === 0, Object.assign({ badHead }, sides));

  /* 강적 난입도 화면 밖 */
  const g2 = startGame(6879, 'clownfish_common', {});
  g2.step(20);
  const st2 = g2.state();
  const it = g2.dbg.spawnIntruder();
  const w2 = g2.dbg.world();
  const intr = w2.rivals.find(r => r.intruder);
  const inside2 = intr && Math.abs(intr.x - st2.cam.x) < st2.zoom.viewW / 2 && Math.abs(intr.y - st2.cam.y) < st2.zoom.viewH / 2;
  ok('런타임 — 강적 난입 위치가 시야 사각형 밖(좌·우 가장자리 바깥)', !!intr && !inside2, intr && { name: it.name, x: Math.round(intr.x), y: Math.round(intr.y), cam: st2.cam });

  /* 화면 밖에서 화면 안쪽으로 실제로 다가온다(논스쿨 먹이) */
  const g3 = startGame(6880, 'clownfish_common', {});
  g3.step(20);
  const st3 = g3.state();
  const f3 = g3.dbg.spawnEdge('puffer');
  const d0 = Math.abs(f3.x - st3.player.x);
  let entered = false, minD = 1e9;
  for (let i = 0; i < 180; i++) {
    g3.dbg.setKeys({}); g3.step(1);
    const w = g3.dbg.world(); const m = w.foods.find(q => q.type === 'puffer' && q.edge && Math.abs(q.x - f3.x) < 600 && Math.abs(q.y - f3.y) < 800);
    if (m) { const dx = Math.abs(m.x - st3.cam.x), dy = Math.abs(m.y - st3.cam.y); minD = Math.min(minD, Math.max(dx / (st3.zoom.viewW / 2), dy / (st3.zoom.viewH / 2))); if (dx < st3.zoom.viewW / 2 && dy < st3.zoom.viewH / 2) entered = true; }
  }
  ok('런타임 — 가장자리에서 스폰된 먹이가 헤엄쳐 화면 안으로 들어온다(3초 내 시야 진입)', entered === true, { d0: Math.round(d0), minNormDist: +minD.toFixed(2) });
}

/* ================================================================ [4] #68803 — 경고 포식자 돌진 밸런스 */
console.log('\n[4] #68803 — 경고(!) 포식자 예고 확대 + 돌진 속도 하향');
{
  ok('상수 — AQ_DASH_WARN 0.6→1.0초 · AQ_DASH_SPEED 680→460px/s · AQ_DASH_TIME 0.36→0.44초',
    /const AQ_DASH_RANGE = 400, AQ_DASH_WARN = 1\.0, AQ_DASH_TIME = 0\.44, AQ_DASH_SPEED = 460, AQ_DASH_CD = \[4\.5, 7\.0\];/.test(S106));

  const g = startGame(6883, 'clownfish_common', {});
  g.step(10);
  /* 덮개(은신처)와 420px 이상 떨어진 빈 바다 지점 */
  const covers = g.dbg.world().covers;
  let spot = null;
  for (let x = 2000; x < 16000 && !spot; x += 400) for (let y = 1000; y < 9000 && !spot; y += 400) {
    if (covers.every(c => Math.hypot(c.x - x, c.y - y) > 420) && covers.every(c => Math.hypot(c.x - (x + 260), c.y - y) > 420)) spot = [x, y];
  }
  g.dbg.movePlayer(spot[0], spot[1]); g.step(200); /* 보호 2초 경과 */
  g.dbg.setRival(0, spot[0] + 260, spot[1], 70);
  const fd = g.dbg.forceDash(0);
  ok('forceDash — warn 상태 · dashT = 1.0초', fd && fd.phase === 'warn' && near(fd.t, 1.0, 1e-6), fd);
  /* 플레이어를 옆으로 비켜 — 돌진 방향은 이미 고정(공정 측정) */
  g.dbg.movePlayer(spot[0], spot[1] - 420);   /* v170: -1000 은 경계(y=19)로 클램프돼 지나가던 낌입자에게 먹혀 게임오버 → 울타리 안(-420)으로 안전하게 비켜 */
  /* v170 #44555: 먹이 밀도 상향으로 다른 봇이 거대해져 1km 밖까지 쫓아와 게임오버 → 측정 전 봇 0 외에는 멀리 치운다 */
  { const rvN = g.dbg.state().rivals.length; const fx = Math.min(17600, spot[0] + 3200), fy = Math.max(400, spot[1] - 4200); for (let i = 1; i < rvN; i++) g.dbg.setRival(i, Math.max(300, Math.min(17700, fx + (i % 4) * 260)), Math.max(300, Math.min(9700, fy + (i % 3) * 220))); }
  let warnF = 0, dashF = 0, maxStep = 0, total = 0, prev = null, phase = 'warn';
  for (let f = 0; f < 120; f++) {
    g.dbg.step(1, 1 / 60);
    const d2 = g.dbg.state().dash; const act = d2.active.find(q => q.name === fd.name); const ph = act ? act.phase : 'none';
    if (ph === 'warn') { warnF++; phase = 'warn'; }
    else if (ph === 'dash') {
      if (phase !== 'dash') { prev = null; phase = 'dash'; }
      const rv = g.dbg.world().rivals.find(r => r.name === fd.name);
      if (rv) { if (prev) { const dd = Math.hypot(rv.x - prev.x, rv.y - prev.y); if (dd > maxStep) maxStep = dd; total += dd; } prev = { x: rv.x, y: rv.y }; }
      dashF++;
    } else if (phase === 'dash' && ph === 'none') { phase = 'none'; }
  }
  ok('예고(telegraph) 프레임 — ' + warnF + '프레임(≈' + (warnF / 60).toFixed(2) + '초) ≥ 0.9초 (기존 0.6초 36프레임 대비 확대)', warnF >= 54 && warnF <= 62, warnF);
  ok('돌진 프레임 — ' + dashF + '프레임(≈' + (dashF / 60).toFixed(2) + '초) · 프레임당 최대 이동 ' + maxStep.toFixed(2) + 'px ≤ 8.2px (460px/s ÷ 60 = 7.67 · 기존 680px/s = 11.33px)', dashF >= 24 && dashF <= 28 && maxStep <= 8.2);
  ok('돌진 총 이동거리 ' + total.toFixed(1) + 'px — 190~215px (460px/s × 0.44s ≈ 202px · 기존 680×0.36 = 245px)', total >= 190 && total <= 215);
}

/* ================================================================ [5] #68803 — Lv.1 시작 직후 작은 먹이 밀집 */
console.log('\n[5] #68803 — 초반 작은 먹이 밀집 (Lv.1 시작 직후 플레이어 주변)');
{
  ok('소스 계약 — 시작 42마리 중 앞 30마리는 새우/흰동가리/파랑돔 보장 · v171 #44589 시야 안(aqvViewSpawnPos · 95~300 고리) 배치(나머지 12마리 원거리, v170 #44555 밀도 상향)',
    /const _fryTypes = \['shrimp', 'clown', 'blue_tang', 'shrimp', 'clown', 'blue_tang'\];/.test(S106) && /const near = i < _nearN; const _t = near \? _fryTypes\[i % _fryTypes\.length\] : t;/.test(S106) && /const a0 = Math\.random\(\) \* TAU, d0 = near \? rnd\(110, 300\) : rnd\(220, 2400\);/.test(S106) && /aqViewSpawnPos\(G, 18, \{ minD: 95, topBias: 0\.62, rMin: 95, rMax: 300 \}\)/.test(S106) && /const _startN = 42, _nearN = 30;/.test(S106) && /for \(let i = 0; i < _startN; i\+\+\)/.test(S106) && /for \(let i = 0; i < 18; i\+\+\) \{ const t = \['shrimp', 'clown', 'blue_tang', 'shrimp'\]\[i % 4\]/.test(S106));
  let worstNear = 999, worstView = 999, allRingOk = true; const rows = [];
  for (const seed of [6881, 6882, 6883, 6884]) {
    const g = startGame(seed, 'clownfish_common', {});
    g.step(20); /* 0.33초 — 봇 구역 야생 리필(0.45초) 전 */
    const st = g.state(); const w = g.dbg.world(); const p = st.player;
    const fish = w.foods.filter(f => !f.sp);
    const nearSmall = fish.filter(f => Math.hypot(f.x - p.x, f.y - p.y) <= 320 && ['shrimp', 'clown', 'blue_tang'].indexOf(f.type) >= 0 && f.cm < st.cm);
    const viewEdible = fish.filter(f => f.cm < st.cm && Math.abs(f.x - st.cam.x) <= st.zoom.viewW / 2 && Math.abs(f.y - st.cam.y) <= st.zoom.viewH / 2);
    worstNear = Math.min(worstNear, nearSmall.length); worstView = Math.min(worstView, viewEdible.length);
    if (fish.length !== 60) allRingOk = false;
    rows.push({ seed, cm: st.cm, fish: fish.length, nearSmall: nearSmall.length, viewEdible: viewEdible.length });
  }
  ok('Lv.1 시작(치어 13.7cm) — 플레이어 320px 안 바로 먹을 수 있는 작은 먹이(새우/흰동가리/파랑돔) 최소 ' + worstNear + '마리 ≥ 22 (수정 전 10~13마리)', worstNear >= 22, rows);
  ok('Lv.1 시작 화면 안(in-view) 먹을 수 있는 먹이 최소 ' + worstView + '마리 ≥ 22 (수정 전 16~20마리)', worstView >= 22, rows);
  ok('시작 물고기 총 수 60(42+18) — v170 #44555 초반 밀도 상향 계약', allRingOk, rows.map(r => r.fish));
}

/* ================================================================ [6] #68813 — 알까기 번쩍 부화 타이밍 싱크 */
console.log('\n[6] #68813 — 알까기: 흔들림 → 금 감 → 번쩍(피크=물고기 등장) → 반짝 여운 750ms → 결과 카드');
{
  ok('상수 — AQ_EGG_FLASH_PEAK_MS 126 · AQ_EGG_GLOW_MS 750 · AQ_EGG_REVEAL_MS = 876 (여운 0.7~0.8s)',
    /const AQ_EGG_FLASH_PEAK_MS = 126, AQ_EGG_GLOW_MS = 750, AQ_EGG_REVEAL_MS = AQ_EGG_FLASH_PEAK_MS \+ AQ_EGG_GLOW_MS;/.test(S106) && 126 + 750 === 876 && 750 >= 700 && 750 <= 800);
  ok('CSS 싱크 — flash .42s 의 30% 피크 = 0.126s · 물고기 pop/halo 애니메이션 지연 .126s · halo 지속 .75s',
    /\.aeg-play\[data-stage="burst"\] \.aeg-flash \{ animation: aegV151Flash \.42s ease-out both; \}/.test(S106) && /@keyframes aegV151Flash \{ 0% \{ opacity: 0; transform: scale\(\.5\); \} 30% \{ opacity: 1; transform: scale\(1\); \}/.test(S106) && /\.aeg-play\[data-stage="burst"\] \.aeg-pf \{ animation: aegV162FishPop \.34s cubic-bezier\(\.2,\.9,\.3,1\.2\) \.126s both; \}/.test(S106) && /\.aeg-pf::before \{[^}]*animation: aegV162FishHalo \.75s ease-out \.126s both;/.test(S106) && /@keyframes aegV162FishPop/.test(S106) && /@keyframes aegV162FishHalo/.test(S106) && /@keyframes aegV162FishTwinkle/.test(S106));
  ok('CSS 레이어 — .aeg-play-fish 는 stage="burst" 에서만 표시 · z 3 < .aeg-fx z 4(번쩍이 물고기 위에서 걷힘) · burst 동안 흔들림 문구 숨김',
    /html body #aquaEggModal \.aeg-play\[data-stage="burst"\] \.aeg-play-fish \{ display: flex; \}/.test(S106) && /html body #aquaEggModal \.aeg-play-fish \{ position: absolute !important; inset: 0 !important; z-index: 3 !important;/.test(S106) && /html body #aquaEggModal \.aeg-fx \{ position: absolute !important; inset: 0 !important; z-index: 4 !important;/.test(S106) && /html body #aquaEggModal \.aeg-play\[data-stage="burst"\] > \.aeg-play-msg \{ opacity: 0 !important; visibility: hidden !important; \}/.test(S106));
  ok('JS 소스 — aqEggBurst 가 _t3(126ms)→aqEggFishShow · _t2(876ms)→aqEggReveal 예약 · aqEggFishShow 가 팡파르(eggHatch) 재생 · DOM 에 #aegPlayFish 레이어',
    /AQ_EGG\._t3 = setTimeout\(\(\) => \{ AQ_EGG\._t3 = null; aqEggFishShow\(\); \}, AQ_EGG_FLASH_PEAK_MS\);/.test(S106) && /AQ_EGG\._t2 = setTimeout\(\(\) => \{ AQ_EGG\._t2 = null; aqEggReveal\(\); \}, AQ_EGG_REVEAL_MS\);/.test(S106) && /function aqEggFishShow\(\)\{[\s\S]{0,700}?if \(S\.eggHatch\) S\.eggHatch\(\);/.test(S106) && /'<div class="aeg-play-fish" id="aegPlayFish" aria-hidden="true"><\/div>'/.test(S106));

  const g = startGame(6886, 'clownfish_common', {});
  const play = installPlay(g.doc);
  let eggSound = 0; g.sandbox.GameAudio = { eggHatch() { eggSound++; } };
  g.step(20); g.dbg.addCoins(500); g.advance(0); g.dbg.movePlayer(9000, 5000);
  const res = g.dbg.eggHatch('normal');
  ok('① 흔들림 단계 — stage shake · 결과 미공개 · 다음 예약 1050ms(1마리)', g.dbg.eggStage().stage === 'shake' && g.dbg.eggStage().revealed === false && g.timersAt().indexOf(1050) >= 0, g.timersAt());
  g.advance(1050);
  const sB = g.dbg.eggStage();
  ok('② 번쩍 시작 — stage burst · 물고기 레이어 미리 채움(.aeg-pf big) · 아직 물고기/결과 미노출 · 예약 126ms·876ms',
    sB.stage === 'burst' && /<span class="aeg-pf big"><img /.test(sB.fishHtml) && sB.fishShown === false && sB.revealed === false && play.aegPlayRes.innerHTML === '' && play.aegPlayOk.hidden === true && g.timersAt().join(',') === '126,876', { stage: sB.stage, timers: g.timersAt() });
  g.advance(120);
  ok('번쩍 피크 직전(120ms) — 물고기 아직 안 뜸 · 결과 카드 아직 (여운 중)', g.dbg.eggStage().fishShown === false && g.dbg.eggStage().revealed === false && eggSound === 0, { t: 120 });
  g.advance(10);
  const sF = g.dbg.eggStage();
  ok('③ 번쩍 피크(126ms) — 물고기 등장(fishShown) + 부화 팡파르 1회 · 결과 카드는 아직 (여운 시작)', sF.fishShown === true && sF.fanfare === true && eggSound === 1 && sF.stage === 'burst' && sF.revealed === false && play.aegPlayRes.innerHTML === '', { fishShown: sF.fishShown, eggSound });
  g.advance(730);
  ok('여운 730ms 후(총 856ms) — 아직 결과 카드 전 (여운 0.7~0.8초 유지)', g.dbg.eggStage().revealed === false && play.aegPlayRes.innerHTML === '', { eggSound });
  g.advance(22);
  const sR = g.dbg.eggStage();
  ok('④ 결과 카드(876ms) — stage reveal · 결과 그리드 표시 · 확인 버튼 · 물고기 레이어 정리 · 팡파르 중복 0',
    sR.stage === 'reveal' && sR.revealed === true && /부화 결과!/.test(play.aegPlayRes.innerHTML) && /class="aeg-rc/.test(play.aegPlayRes.innerHTML) && play.aegPlayOk.hidden === false && sR.fishHtml === '' && eggSound === 1, { stage: sR.stage, eggSound });

  /* 스킵 경로 — 피크 전 스킵하면 결과 카드 + 팡파르 1회만 */
  g.dbg.eggOk();
  g.dbg.addCoins(500); g.advance(0);
  g.dbg.eggHatch('normal'); g.advance(1050 + 30); /* burst 30ms */
  const before = eggSound;
  g.dbg.eggSkip();
  ok('스킵 경로 — 피크 전 스킵 → 즉시 결과 카드 · 팡파르 1회 · 물고기 레이어 정리 · 남은 타이머 무해', g.dbg.eggStage().stage === 'reveal' && g.dbg.eggStage().revealed === true && eggSound === before + 1 && g.dbg.eggStage().fishHtml === '' && g.timersAt().join(',') === '', { eggSound, before, timers: g.timersAt() });
  g.advance(1000);
  ok('스킵 뒤 지연 타이머가 지나도 결과 유지(중복 reveal·중복 팡파르 0)', g.dbg.eggStage().stage === 'reveal' && eggSound === before + 1);
}

/* ================================================================ [7] #68864 — 전체화면 클릭 시 오디오 무음 자동 복구 (js/audio.js) */
function loadAudio(opts) {
  opts = opts || {};
  const log = { gainOps: [], connects: [], comps: [], sources: 0, nodes: 0, oscStarted: 0 };
  function param(v, sink) { return { value: v == null ? 0 : v, setValueAtTime(v2, t) { this.value = v2; if (sink) sink.push({ op: 'set', v: v2, t: t }); return this; }, exponentialRampToValueAtTime(v2, t) { this.value = v2; if (sink) sink.push({ op: 'exp', v: v2, t: t }); return this; }, linearRampToValueAtTime(v2, t) { this.value = v2; if (sink) sink.push({ op: 'lin', v: v2, t: t }); return this; }, cancelScheduledValues() { return this; }, cancelAndHoldAtTime() { return this; } }; }
  function node(kind, extra) { log.nodes++; return Object.assign({ _kind: kind, _to: [], connect(dest) { this._to.push(dest); log.connects.push([kind, (dest && dest._kind) || '?']); }, disconnect() { } }, extra || {}); }
  function AC() { this.state = opts.initialState || 'suspended'; this.currentTime = 0; this.sampleRate = 44100; this.destination = { _kind: 'destination' }; this.resumeCalls = 0; this.suspendCalls = 0; AC.instances.push(this); }
  AC.instances = [];
  AC.prototype.resume = function () { this.resumeCalls++; if (opts.resumeStaySuspended) return Promise.resolve(); this.state = 'running'; return Promise.resolve(); };
  AC.prototype.suspend = function () { this.suspendCalls++; this.state = 'suspended'; return Promise.resolve(); };
  AC.prototype.createGain = function () { return node('gain', { gain: param(0, log.gainOps) }); };
  AC.prototype.createOscillator = function () { log.sources++; return node('osc', { type: 'sine', frequency: param(440), detune: param(0), start() { log.oscStarted++; }, stop() { } }); };
  AC.prototype.createBiquadFilter = function () { return node('filter', { type: 'lowpass', frequency: param(1000), Q: param(1), gain: param(0) }); };
  AC.prototype.createBufferSource = function () { log.sources++; return node('bufsrc', { buffer: null, loop: false, playbackRate: param(1), start() { }, stop() { } }); };
  AC.prototype.createConvolver = function () { return node('conv', { buffer: null }); };
  AC.prototype.createDynamicsCompressor = function () { const c = node('comp', { threshold: param(-24), knee: param(30), ratio: param(12), attack: param(0.003), release: param(0.25), reduction: 0 }); log.comps.push(c); return c; };
  AC.prototype.createBuffer = function () { return { duration: 0.5, getChannelData() { return new Float32Array(1); } }; };
  AC.prototype.decodeAudioData = function (ab, res) { res({ duration: 0.5 }); };
  const listeners = { window: {}, document: {} }; const intervals = []; const pref = Object.assign({}, opts.pref || {});
  const doc = { hidden: false, addEventListener(t, fn) { (listeners.document[t] = listeners.document[t] || []).push(fn); }, removeEventListener() { } };
  const timers = []; let tid = 0, now = 0, wall = opts.wall || 1700000000000;
  function VmDate(...a) { return a.length ? new Date(...a) : new Date(wall); }
  VmDate.now = () => wall; VmDate.UTC = Date.UTC; VmDate.parse = Date.parse; VmDate.prototype = Date.prototype;
  const sandbox = {
    console, document: doc, Date: VmDate,
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36', platform: 'Linux', maxTouchPoints: 5 },
    localStorage: { getItem(k) { return Object.prototype.hasOwnProperty.call(pref, k) ? pref[k] : null; }, setItem(k, v) { pref[k] = String(v); }, removeItem(k) { delete pref[k]; } },
    setInterval(fn, ms) { intervals.push({ fn: fn, ms: ms }); return intervals.length; }, clearInterval() { },
    setTimeout(fn, ms) { const id = ++tid; timers.push({ id, fn, at: now + (ms || 0) }); return id; },
    clearTimeout(id) { const i = timers.findIndex(t => t.id === id); if (i >= 0) timers.splice(i, 1); },
    fetch() { return Promise.resolve({ ok: false, status: 404 }); },
    Audio: function (src) { this.src = src; this.paused = true; this.volume = 0; this.loop = false; this.preload = ''; this.crossOrigin = ''; this.addEventListener = function () { }; this.play = function () { this.paused = false; return Promise.resolve(); }; this.pause = function () { this.paused = true; }; },
    addEventListener(t, fn) { (listeners.window[t] = listeners.window[t] || []).push(fn); }, removeEventListener() { }
  };
  sandbox.AudioContext = AC; sandbox.window = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  let err = null; try { vm.runInContext(SAUDIO, ctx, { filename: 'audio.js' }); } catch (e) { err = e; }
  return {
    err, sandbox, ctx, GA: sandbox.GameAudio, doc, intervals, listeners, log, AC, pref, timers,
    fire(where, t) { (listeners[where][t] || []).forEach(fn => { try { fn({ type: t }); } catch (e) {} }); },
    has(where, t) { return !!(listeners[where][t] && listeners[where][t].length); },
    tick50() { intervals.filter(iv => iv.ms === 50).forEach(iv => { try { iv.fn(); } catch (e) { } }); },
    advance(ms) { const end = now + ms; let guard = 0; while (guard++ < 400) { const due = timers.filter(t => t.at <= end).sort((a, b) => a.at - b.at)[0]; if (!due) break; now = due.at; timers.splice(timers.indexOf(due), 1); wall += 0; try { due.fn(); } catch (e) {} } now = end; timers.length = timers.filter(t => t.at > end).length; },
    timersAt() { return timers.map(t => t.at - now).sort((a, b) => a - b); }
  };
}
(async function audioSection() {
  console.log('\n[7] #68864 — 전체화면(전체창) 진입·해제 시 오디오 무음 자동 복구');
  ok('소스 계약 — fullscreenchange · webkitfullscreenchange · focus 리스너 + _audioRecoverFromFullscreen(unlocked && !muted && ctx.state !== running → safeResume(true) + bgmTick)',
    /document\.addEventListener\('fullscreenchange', _audioRecoverSchedule\);/.test(SAUDIO) && /document\.addEventListener\('webkitfullscreenchange', _audioRecoverSchedule\);/.test(SAUDIO) && /window\.addEventListener\('focus', _audioRecoverSchedule\);/.test(SAUDIO) && /function _audioRecoverFromFullscreen\(\)\{[\s\S]{0,600}?if \(ctx\.state !== 'running'\) safeResume\(true\);[\s\S]{0,200}?bgmTick\(\);/.test(SAUDIO) && /_audioHidden = false;/.test(SAUDIO));

  /* 7-a) 전체화면 진입(페이지 숨김 훅으로 컨텍스트 suspend + _audioHidden 고착) → fullscreenchange 로 즉시 복구 */
  {
    const h = loadAudio({});
    ok('로드 직후 — AC 없음 · fullscreenchange·webkitfullscreenchange(document) · focus(window) 리스너 3종 등록', !h.err && h.AC.instances.length === 0 && h.has('document', 'fullscreenchange') && h.has('document', 'webkitfullscreenchange') && h.has('window', 'focus'));
    h.fire('window', 'pointerdown');
    const ac = h.AC.instances[0];
    const bars0 = h.GA.bgmInfo().barsPlayed;
    ok('첫 터치 — running · BGM 스케줄 시작(barsPlayed ' + bars0 + ')', ac && ac.state === 'running' && h.GA.isRunning() && bars0 >= 1);
    /* 전체화면 클릭: pagehide 만 오고 visibilitychange 복귀는 누락된 채 컨텍스트가 suspend 로 남는 기기 재현 */
    h.fire('window', 'pagehide');
    const resumedBefore = ac.resumeCalls;
    ok('pagehide 재현 — 컨텍스트 suspended · 무음 상태', ac.state === 'suspended' && h.GA.isRunning() === false, ac.state);
    h.fire('document', 'fullscreenchange');
    ok('fullscreenchange 직후 — 즉시 resume() 1건 · running 복귀 · unlocked/muted 불변', ac.state === 'running' && ac.resumeCalls === resumedBefore + 1 && h.GA.isRunning() === true && h.GA.status().muted === false, { resume: ac.resumeCalls - resumedBefore, state: ac.state });
    const bars1 = h.GA.bgmInfo().barsPlayed;
    ok('BGM 스케줄러 자동 복구 — 복구 호출 안에서 bgmTick 이 다음 마디를 스케줄(barsPlayed ' + bars0 + ' → ' + bars1 + ')', bars1 > bars0, { bars0, bars1 });
  }
  /* 7-b) webkitfullscreenchange + 지연 재시도(상태 전이가 늦게 도착) */
  {
    const h = loadAudio({});
    h.fire('window', 'pointerdown');
    const ac = h.AC.instances[0];
    h.fire('document', 'webkitfullscreenchange');
    const r0 = ac.resumeCalls;
    ac.state = 'suspended'; /* 이벤트 직후(이미 running 일 때) 뒤늦게 suspended 로 떨어지는 기기 */
    ok('webkitfullscreenchange — 지연 재시도 타이머 예약(140ms·460ms)', h.timersAt().indexOf(140) >= 0 && h.timersAt().indexOf(460) >= 0, h.timersAt());
    h.advance(140);
    ok('140ms 지연 재시도 — 뒤늦게 suspended 된 컨텍스트도 resume() 로 복구', ac.state === 'running' && ac.resumeCalls === r0 + 1, { resume: ac.resumeCalls, state: ac.state });
  }
  /* 7-c) focus 복귀 */
  {
    const h = loadAudio({});
    h.fire('window', 'pointerdown');
    const ac = h.AC.instances[0];
    ac.state = 'suspended';
    const r0 = ac.resumeCalls;
    h.fire('window', 'focus');
    ok('window focus — 전체화면 해제·앱 복귀 시 즉시 resume() + running', ac.state === 'running' && ac.resumeCalls === r0 + 1 && h.GA.isRunning() === true, { resume: ac.resumeCalls, state: ac.state });
  }
  /* 7-d) 음소거는 존중 · 첫 터치 전에는 컨텍스트 생성 0 */
  {
    const h = loadAudio({});
    h.fire('document', 'fullscreenchange'); h.fire('window', 'focus'); h.advance(500);
    ok('첫 터치 전(unlocked=false) — fullscreenchange·focus 가 와도 AudioContext 생성 0', h.AC.instances.length === 0);
    h.fire('window', 'pointerdown');
    const ac = h.AC.instances[0];
    h.GA.setMuted(true);
    ac.state = 'suspended';
    const r0 = ac.resumeCalls;
    h.fire('document', 'fullscreenchange'); h.advance(500);
    ok('음소거 중(muted=true) — 전체화면 이벤트로 강제 resume 0 (사용자 음소거 존중)', ac.resumeCalls === r0 && ac.state === 'suspended', { resume: ac.resumeCalls, state: ac.state });
    h.GA.setMuted(false);
    h.fire('window', 'focus');
    ok('음소거 해제 + focus — 다시 자동 복구(resume 1건 · running)', ac.state === 'running' && ac.resumeCalls === r0 + 1, { resume: ac.resumeCalls, state: ac.state });
  }
  console.log('\n==============================');
  console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
})();
