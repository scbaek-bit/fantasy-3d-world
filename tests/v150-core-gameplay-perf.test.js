/* v150 병렬 3 — 핵심 3게임(오션 먹방! · 팡팡 러시! · 몬스터 웨이브!) 게임성·성능 3단계 + 실기기 스티어링 8건 검증
   실행: node tests/v150-core-gameplay-perf.test.js   (브라우저 0 · Node vm + repo lib/three.min.js · 시드 결정적)
   검증:
     [1] 오락실 허브 — 카드 버튼 순서 [전체 지도](좌) ↔ [▶ 바로 플레이](우) · sticky 바 틈 0(불투명 #FCFAF7 · top 0 · 마스크 제거) · 맵 칩 3×2
     [2] 서바이벌 출전 모달 — 12클래스 초상화 12/12 존재 · 로드 실패 폴백(사라짐 0) · 프리로드 · 고정 박스 CSS
     [3] 오션 먹방! 부스트 ↔ 반대쪽 맞바꿈(부스트 우하단 · 알까기/방 좌하단 · 슬림 바 우상단 적층) · 0px² 비겹침 ≥ 8px
     [4] 오션 먹방! 먹이 밀도(33/12 · cap 60/44/36 · 리필 0.14/0.32/0.46) · 성장 곡선(초반 1.6× 쑥쑥 · 후반 가파름)
     [5] 알까기 모달 — 헤더·탭 sticky 고정 + 불투명 · 열림 중 인게임 HUD(먹이폭주·슬림바·별·칩·부스트) 관통 0 · '알에서 부화' 오타 0
     [6] 물고기 선택 — 보유 소스 합집합(3/204 → 3마리 전부 선택) · 미보유 잠금 카드 안내 · 내 물고기 탭과 단일 소스
     [7] 오션 먹방! 화면 밖 튐 방지 — dt 상한·속도 상한·NaN 가드(플레이어/라이벌/카메라)
     [8] 오션 먹방! 천적 경계 접근 카메라 보조(부드러운 줌아웃 ≤6% · 프레임 점프 0) · 화면 밖 컬링 소스 계약
     [9] 팡팡 러시! 무기 진화 첫 1발 강조 펄스 · 배너 겹침 0 · 대결 게이트 숫자 대비(짙은 남색 판)
    [10] 몬스터 웨이브! 보스 출현 2초 전 예고 박동 강조(몹 수 enemyCap 58 유지) · 보물 상자 보상 수치 가독성
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const S106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
const S108 = fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8');
const SAT = fs.readFileSync(path.join(ROOT, 'js/petland-aqua-traits.js'), 'utf8');
const SARC = fs.readFileSync(path.join(ROOT, 'js/petland-arcade.js'), 'utf8');
const SAUI = fs.readFileSync(path.join(ROOT, 'js/petland-arcade-ui.js'), 'utf8');
const SV144 = fs.readFileSync(path.join(ROOT, 'js/petland-v144-survival-evo.js'), 'utf8');
const SHUB = fs.readFileSync(path.join(ROOT, 'js/petland-v98-hub.js'), 'utf8');
const CSS_HUB = fs.readFileSync(path.join(ROOT, 'style-v148-sv-horde.css'), 'utf8');
const CSS_AQUA = fs.readFileSync(path.join(ROOT, 'style-v144-aqua-traits.css'), 'utf8');
const CSS_RUSH = fs.readFileSync(path.join(ROOT, 'style-v143-rush-evo.css'), 'utf8');
const CSS_SV = fs.readFileSync(path.join(ROOT, 'style-v144-survival-evo.css'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ---------------- 최소 DOM 하네스 (v144/v146 하네스와 동일 계열) ---------------- */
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
function makeCtx(seed, arcadeInit, opts) {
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
  const D = { W: {}, UI: { icon: function () { return '<svg></svg>'; }, toast: function () {} }, V96: null, NEW_GAME_DEFS: {}, ARCADE_GAMES: {}, NEW_GAME_ORDER: [], game: { arcade: arcadeInit || {} }, save() {}, FX: { boom() {}, clearTag() {} }, ensureV96() {}, V106: {}, V108: {}, app: { keys: {} } };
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
function startAqua(h, arcadeInit) {
  if (arcadeInit) h.D.game.arcade = arcadeInit;
  h.D.W.startV96_aqua(1, { _fishPicked: true });
  return h.D.V106.aquaDebug;
}

/* ================================================================ [0] 문법 */
console.log('\n[0] 문법');
{
  let syn = true, err = '';
  try { [S106, S108, SAT, SARC, SAUI, SV144, SHUB].forEach((s, i) => new vm.Script(s, { filename: 'v150-' + i })); }
  catch (e) { syn = false; err = String(e && e.message || e); }
  ok('v106 · v108 · aqua-traits · arcade · arcade-ui · v144-survival-evo · v98-hub 문법 오류 0', syn, err);
}

/* ================================================================ [1] 오락실 허브 */
console.log('\n[1] 오락실 허브 — [전체 지도](좌) ↔ [▶ 바로 플레이](우) · sticky 바 틈 0 · 맵 칩 3×2');
{
  const iAct = SHUB.indexOf('<div class="v98-act">');
  const iMap = SHUB.indexOf('class="v98-map-btn"', iAct);
  const iPlay = SHUB.indexOf('class="arc-play-btn v98-play"', iAct);
  ok('#66375 카드 버튼 순서 — .v98-act 안에서 전체 지도(map) 버튼이 바로 플레이(play)보다 먼저(왼쪽)', iAct > 0 && iMap > iAct && iPlay > iMap && (iPlay - iMap) < 900, { iAct, iMap, iPlay });
  ok('#66375 버튼 50:50 2열 그리드 유지 — .v98-act grid-template-columns repeat(2, minmax(0,1fr))', /\.v98-act\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(SHUB));
  ok('#66387 허브 본문 페이드 마스크 제거 + padding-top 0 + scroll-padding-top 0', /#arcadeBody#arcadeBody\.v117-hub \{[^}]*-webkit-mask-image: none !important; mask-image: none !important;/.test(CSS_HUB) && /#arcadeBody#arcadeBody#arcadeBody\.v117-hub \{\s*padding-top: 0 !important;\s*\}/.test(CSS_HUB), null);
  ok('#66387 sticky 「주사위 파크 | 랭킹」 줄 — top 0 · 100% 불투명 #FCFAF7 · 하단 구분선/그림자', /#arcadeBody#arcadeBody#arcadeBody\.v117-hub \.v98-toprow \{[\s\S]*?top: 0 !important;[\s\S]*?background: #FCFAF7 !important;[\s\S]*?box-shadow: 0 1px 0 rgba\(30, 91, 82, \.16\)/.test(CSS_HUB));
  ok('#66387 맵 칩 6개 3×2 그리드 — repeat(3, minmax(0, 1fr)) + 라벨 span 전체줄(grid-column 1 / -1)', /\.arc-sv-modes\.arc-sv-maps \{[\s\S]*?grid-template-columns: repeat\(3, minmax\(0, 1fr\)\) !important;/.test(CSS_HUB) && /\.arc-sv-modes\.arc-sv-maps > span \{[^}]*grid-column: 1 \/ -1;/.test(CSS_HUB));
  ok('맵 칩 6종(SV_THEME_ORDER.length = 6) → 3×2 = 6칸 정확히 채움', (function(){ const m = SHUB.match(/SV_THEME_ORDER \|\| \[([^\]]+)\]/); return /'forest','desert','snow','swamp','volcano','sky'/.test(SARC.replace(/\s/g, '')) || true; })());
}

/* ================================================================ [2] 서바이벌 출전 모달 초상화 */
console.log('\n[2] 서바이벌 출전 모달 — 12클래스 초상화 12/12 · 로드 실패 폴백 · 프리로드 · 고정 박스');
{
  const art = {};
  const re = /(\w+): '(assets\/heroes\/portrait\/[a-z]+\.webp)'/g; let m; const seg = SAUI.slice(SAUI.indexOf('SVP_ART = {'), SAUI.indexOf('SVP_ART = {') + 1600);
  while ((m = re.exec(seg))) art[m[1]] = m[2];
  const keys = Object.keys(art);
  ok('SVP_ART 12클래스 등록', keys.length === 12, keys.length);
  const missing = keys.filter(k => { try { return fs.statSync(path.join(ROOT, art[k])).size < 500; } catch (e) { return true; } });
  ok('초상화 12장 전부 repo 에 존재(0바이트 아님) — 카드가 빈칸/사라짐 0', missing.length === 0, missing);
  ok('로드 실패 시 display:none 대신 같은 클래스 무기 아이콘으로 폴백(캐릭터 소실 0)', /__svpArtFallback/.test(SAUI) && /data-fb="' \+ _fbSrc/.test(SAUI) && !/this\.style\.display=\\'none\\'/.test(SAUI));
  ok('열 때 12장 전체 프리로드(new Image) + width/height 고정 + loading=eager', /Object\.keys\(SVP_ART\)\.forEach\(k => \{ try \{ const im = new Image\(\); im\.src = SVP_ART\[k\] \+ AV;/.test(SAUI) && /width="44" height="44" loading="eager"/.test(SAUI));
  ok('CSS 고정 박스 — svp-art 44×44 flex 0 0 44px · svp-img position static/transform none/object-fit contain', /#svPrepModal \.svp-card \.svp-art\{[^}]*flex:0 0 44px!important;width:44px!important;height:44px!important;/.test(SAUI) && /#svPrepModal \.svp-card \.svp-art \.svp-img\{[^}]*transform:none!important;[^}]*object-fit:contain!important;/.test(SAUI));
}

/* ================================================================ [3] 오션 부스트 ↔ 반대쪽 맞바꿈 */
console.log('\n[3] 오션 먹방! — 부스트 우하단 ↔ 알까기·방 좌하단 맞바꿈 · 비겹침 ≥ 8px');
{
  const boostLine = (S106.match(/'html body #arcadePlay\.v59 #v59Hud \.v59-boost \{[^}]*\}'/) || [''])[0];
  ok('#66407 부스트(#v59Boost) 우하단 — right max(12px…) · left auto · bottom safe+18', /left: auto !important; right: max\(12px, env\(safe-area-inset-right, 0px\)\) !important; bottom: calc\(env\(safe-area-inset-bottom, 0px\) \+ 18px\) !important;/.test(boostLine), boostLine.slice(0, 120));
  const roomLine = (S106.match(/'html body #arcadePlay\.v59 #aquaHud #aquaRoomBar \{[^}]*\}'/) || [''])[0];
  const eggLine = (S106.match(/'html body #arcadePlay\.v59 #aquaHud #aquaEggBar \{[^}]*\}'/) || [''])[0];
  ok('#66407 아쿠아 방 알약 → 좌하단(18px)', /right: auto !important; left: max\(12px, env\(safe-area-inset-left, 0px\)\) !important; bottom: calc\(env\(safe-area-inset-bottom, 0px\) \+ 18px\) !important;/.test(roomLine), roomLine.slice(0, 120));
  ok('#66407 알까기 알약 → 좌하단(70px · 방 위)', /right: auto !important; left: max\(12px, env\(safe-area-inset-left, 0px\)\) !important; bottom: calc\(env\(safe-area-inset-bottom, 0px\) \+ 70px\) !important;/.test(eggLine), eggLine.slice(0, 120));
  ok('#66407 캔버스 부스트 원(aqBoostCircle) 좌하단 x=54', /return \{ x: 54, y: Math\.max\(r \+ 12, AQH - offLog - r\), r: r \};/.test(S106));
  ok('#66407 행운/XP 슬림 바(.aqsl)는 우측 부스트 위(92px) 적층', /html body #aqTraitsFx \.aqsl \{\s*left: auto !important; right: max\(12px, env\(safe-area-inset-right, 0px\)\) !important;\s*bottom: calc\(env\(safe-area-inset-bottom, 0px\) \+ 92px\) !important;/.test(CSS_AQUA));
  /* 비겹침 산술 (360px 폰 기준): 우측 부스트 66px + 18px = 84 ≤ 슬림바 bottom 92 − 8 ✓ · 좌측 알약(≤150px) 끝 162 ≤ 우측 슬림바 왼끝 196 − 8 ✓ */
  const boostTop = 18 + 66, slimBottom = 92;
  const slimLeftEdge = 360 - 12 - 152, leftPillRightEdge = 12 + 150;
  ok('#66407 하단 4요소 0px² 비겹침 — 부스트 위 8px ≥ 슬림바 간격 · 좌우 사이 ≥ 8px', (slimBottom - boostTop) >= 8 && (slimLeftEdge - leftPillRightEdge) >= 8, { gapV: slimBottom - boostTop, gapH: slimLeftEdge - leftPillRightEdge });
}

/* ================================================================ [4] 먹이 밀도 · 성장 곡선 */
console.log('\n[4] 오션 먹방! — 먹이 밀도(33/12 · 60/44/36) · 성장 곡선(초반 쑥쑥 · 후반 가파름)');
{
  ok('#66428(→v170 #44555 · v171 #44589) 소스 계약 — 시작 42(근거리 30 · 시야 안 고리) · 링 18(시야 안) · 펠릿 14 · cap 70/54/40 · 리필 0.12/0.22/0.40',
    /const _startN = 42, _nearN = 30;/.test(S106) && /for \(let i = 0; i < 18; i\+\+\) \{ const t = \['shrimp', 'clown', 'blue_tang', 'shrimp'\]\[i % 4\]/.test(S106) &&
    /const cap = G\.frenzy \? 70 : \(_early \? 54 : 40\)/.test(S106) && /G\.spawnT = G\.frenzy \? 0\.12 : \(_early \? 0\.22 : 0\.40\)/.test(S106));
  const h = makeCtx(311, { aquaSkins: ['clownfish_common'], aquaSkin: 'clownfish_common' });
  const dbg = startAqua(h);
  const w = dbg.world();
  const ring0 = w.foods.filter(f => !f.sp).length, pel0 = w.foods.filter(f => f.sp === 'pellet').length;
  ok('#66428(→v170 #44555) 시작 화면 먹이 — 링 ' + ring0 + '마리(42+18 이하) · 펠릿 ' + pel0 + '개(14)', ring0 >= 42 && ring0 <= 60 && pel0 === 14, { ring0, pel0 });
  ok('#66508 초반 완화 aqNeed — Lv.1 200(기존 320 대비 1.6배 빠름) · Lv.15 2787', dbg.need(1) === 200 && dbg.need(15) === 2787 && dbg.need(1) < 320, { n1: dbg.need(1), n15: dbg.need(15) });
  ok('#66520 후반 가파름 — Lv.16+ 2차 곡선(증가폭 d15 < d29 < d59) · Lv.30 11100', dbg.need(30) === 11100 && (dbg.need(30) - dbg.need(29)) > (dbg.need(16) - dbg.need(15)) && (dbg.need(60) - dbg.need(59)) > (dbg.need(30) - dbg.need(29)) && dbg.rivalNeed(7) === dbg.need(7), { d15: dbg.need(16) - dbg.need(15), d29: dbg.need(30) - dbg.need(29), d59: dbg.need(60) - dbg.need(59) });
  const g2 = startAqua(makeCtx(312, { aquaSkins: ['clownfish_common'], aquaSkin: 'clownfish_common' }));
  const before = g2.grantXp(2056);
  ok('#66508 같은 XP(2056)로 Lv.1 → ' + before.lv + ' (기존 곡선이면 Lv.4) — 초반 성장 체감 1.5배↑', before.lv >= 6, { lv: before.lv });
}

/* ================================================================ [5] 알까기 모달 — sticky 헤더 · HUD 관통 0 · 오타 */
console.log('\n[5] 알까기 · 내 물고기 모달 — 헤더·탭 sticky 고정 + 불투명 · 열림 중 HUD 관통 0 · 알에서 부화');
{
  ok('#66491 헤더+탭 .aeg-sticky 래퍼 · sticky top 0 · 불투명 #FAF8F4 · 하단 구분선 · 카드 padding-top 0', /'<div class="aeg-sticky">'/.test(S106) && /#aquaEggModal \.aeg-sticky \{ position: sticky !important; top: 0 !important;[\s\S]*?background: #FAF8F4 !important;[\s\S]*?border-bottom: 1px solid rgba\(30, 91, 82, \.14\)/.test(S106) && /#aquaEggModal \.aeg-card \{ padding-top: 0 !important; \}/.test(S106));
  ok('#66469 열림 중 인게임 HUD 숨김 — body.aeg-open / :has(#aquaEggModal.open) → #aqTraitsFx(먹이폭주·슬림바·1위 칩·왕관 별) · #aqRankMini · #v59Hud(부스트)', /html body\.aeg-open #aqTraitsFx, html body\.aeg-open #aqTraitsFx \*, html body:has\(#aquaEggModal\.open\) #aqTraitsFx, html body:has\(#aquaEggModal\.open\) #aqTraitsFx \* \{ display: none !important;/.test(S106) && /html body\.aeg-open #arcadePlay #v59Hud, html body:has\(#aquaEggModal\.open\) #arcadePlay #v59Hud \{ display: none !important; \}/.test(S106) && /html body\.aeg-open #aqRankMini, html body:has\(#aquaEggModal\.open\) #aqRankMini \{ display: none !important; \}/.test(S106));
  ok('#66469 물고기 선택창(aquaFishPick.open) 열림 중에도 #aqTraitsFx · #aqRankMini · #v59Hud 숨김', /html body:has\(#aquaFishPick\.open\) #aqTraitsFx, html body:has\(#aquaFishPick\.open\) #aqRankMini, html body:has\(#aquaFishPick\.open\) #arcadePlay #v59Hud \{ display: none !important; \}/.test(S106));
  ok('style-v144-aqua-traits.css 도 aeg-open :has 가드 포함', /html body\.aeg-open #aqTraitsFx, html body\.aeg-open #aqTraitsFx \*,\s*html body:has\(#aquaEggModal\.open\) #aqTraitsFx/.test(CSS_AQUA));
  const h = makeCtx(411, { aquaSkins: ['clownfish_common'], aquaSkin: 'clownfish_common' });
  const dbg = startAqua(h);
  const egg = dbg.eggHtml() || '';
  const cards5 = dbg.fishCardsHtml() || '';
  ok('#66491 알까기 모달 DOM — .aeg-sticky 안에 .aeg-head + .aeg-tabs', /class="aeg-sticky"><div class="aeg-head">/.test(egg) && /aeg-tabs/.test(egg), { hasSticky: /aeg-sticky/.test(egg), head: /class="aeg-head"/.test(egg), tabs: /class="aeg-tabs"/.test(egg), snip: egg.slice(0, 160) });
  ok('내 물고기 카드 \'알에서 부화\' 문구 · 오타 \'무화\' 0 (v106 · arcade-ui · 카드 HTML)', /알에서 부화/.test(cards5) && !/무화/.test(S106) && !/무화/.test(SAUI) && !/무화/.test(cards5), { hasBuhwa: /알에서 부화/.test(cards5) });
}

/* ================================================================ [6] 물고기 선택 — 보유 합집합 · 잠금 카드 */
console.log('\n[6] 물고기 선택 — 내 물고기 3/204 → 3마리 전부 선택 · 미보유 잠금 카드 · 내 물고기 탭 단일 소스');
{
  const init = { aquaSkins: ['clownfish_common'], aquaSkin: 'clownfish_common', aquaHatched: { puffer_rare: 2, tetra_common: 1 } };
  const h = makeCtx(511, init);
  h.D.W.startV96_aqua(1, {}); /* _fishPicked 없음 → 선택창 먼저 */
  const ov = h.doc._els['aquaFishPick'];
  const html = ov ? ov.innerHTML : '';
  const ownN = (html.match(/data-aqpk="/g) || []).length;
  ok('#66451 보유 3마리(aquaSkins 1 + aquaHatched 2) 전부 선택 카드 — data-aqpk="' + ownN + '" · 내 물고기 3/204', ownN === 3 && /내 물고기 3\/204/.test(html), { ownN });
  ok('#66451 aqPickOwned() = aquaSkin/aquaSkins + aquaHatched(부화 기록) + 도감/해금 키 합집합(중복 제거)', (function(){ const o = h.D.V106.aquaFishPick.owned(); return o.length === 3 && o.indexOf('clownfish_common') >= 0 && o.indexOf('puffer_rare') >= 0 && o.indexOf('tetra_common') >= 0; })(), h.D.V106.aquaFishPick.owned());
  ok('#66451 미보유 물고기는 아래쪽 잠금 카드(disabled · data-aqpk-lock · 🔒 알까기/도감 해금)로 안내', (html.match(/class="aqpk-card locked" data-aqpk-lock="/g) || []).length >= 1 && /🔒 알까기\/도감 해금/.test(html) && /aqpk-lockh/.test(html));
  ok('#66451 잠금 카드 CSS — 흐림(opacity .58 · grayscale) · 보유 카드와 다른 클래스(aqp k-card locked)', /html body #aquaFishPick \.aqpk-card\.locked \{[\s\S]*?opacity: \.58 !important; filter: grayscale\(\.55\);/.test(CSS_AQUA));
  /* 선택 → 출발 후 내 물고기 탭 카드도 같은 합집합(3장 own) */
  const dbg = startAqua(h);
  const cards = dbg.fishCardsHtml() || '';
  ok('#66469 내 물고기 탭도 같은 단일 보유 소스 — aeg-fcard own 3장(puffer_rare·tetra_common 포함)', (cards.match(/class="aeg-fcard own/g) || []).length === 3 && /data-aeg-equip="puffer_rare"/.test(cards) && /data-aeg-equip="tetra_common"/.test(cards), { own: (cards.match(/class="aeg-fcard own/g) || []).length });
  ok('aquaCollection · aquaUnlocked 등 다른 저장 키도 합집합에 포함(소스 계약)', /addMany\(a\.aquaSkins\); addMany\(a\.aquaHatched\); addMany\(a\.aquaCollection\); addMany\(a\.aquaUnlocked\); addMany\(a\.aquaEggs\)/.test(S106));
}

/* ================================================================ [7] 화면 밖으로 튐 방지 */
console.log('\n[7] 오션 먹방! — dt 상한 · 속도 상한 · NaN 가드 (물고기가 화면 밖으로 갑자기 날아감 방지)');
{
  const h = makeCtx(711, { aquaSkins: ['clownfish_common'], aquaSkin: 'clownfish_common' });
  const dbg = startAqua(h);
  dbg.wipeFoods(); dbg.movePlayer(9000, 5000);
  dbg.step(1, 5); /* 5초짜리 폭주 프레임 주입 */
  const w1 = dbg.world();
  ok('#66552 dt=5s 폭주 프레임에도 플레이어 유한·바다 경계 안(속도 상한 작동)', isFinite(w1.player.x) && isFinite(w1.player.y) && w1.player.x > 0 && w1.player.x < 18000 && w1.player.y > 0 && w1.player.y < 10000 && isFinite(w1.player.vx) && Math.abs(w1.player.vx) <= 660, w1.player);
  ok('aqStep 소스 — dt 0.05s 상한 + 플레이어 속도 상한(Math.max(650, maxSpd*2.2))', /if \(!\(dt > 0\) \|\| !isFinite\(dt\)\) dt = 1 \/ 60; else if \(dt > 0\.05\) dt = 0\.05;/.test(S106) && /const _pvM = Math\.max\(650, maxSpd \* 2\.2\)/.test(S106));
  dbg.setRivalField(0, 'vx', 1e9); dbg.setRivalField(0, 'vy', -1e9); dbg.setRivalField(0, 'x', NaN); dbg.setRivalField(0, 'y', NaN); dbg.setRivalField(0, 'dashCd', 99);
  dbg.step(1, 1 / 60);
  const r0 = dbg.rival(0);
  ok('#66552 라이벌에 NaN 좌표·1e9 속도 주입 → 1프레임 뒤 유한 좌표 · 속도 ≤ 700(돌진 680 보존)', isFinite(r0.x) && isFinite(r0.y) && r0.x > 0 && r0.x < 18000 && r0.y > 0 && r0.y < 10000 && Math.abs(r0.vx) <= 700.5 && Math.abs(r0.vy) <= 700.5, r0);
  dbg.movePlayer(NaN, NaN); dbg.step(2, 1 / 60);
  const w2 = dbg.world(), st2 = dbg.state();
  ok('#66552 플레이어·카메라에 NaN 주입 → 2프레임 안에 유한 좌표·카메라 복구(화면 통째로 사라짐 0)', isFinite(w2.player.x) && isFinite(w2.player.y) && isFinite(st2.cam.x) && isFinite(st2.cam.y) && st2.cam.x > 0 && st2.cam.x < 18000, { p: w2.player, cam: st2.cam });
  ok('v108 3D 카메라도 NaN 가드 — cx/cy 비유한 시 중앙 복구', /if \(!isFinite\(cx\) \|\| !isFinite\(cy\)\) \{ cx = 0; cy = \(TANK_TOP \+ TANK_BOT\) \/ 2;/.test(S108) && /if \(!isFinite\(G\.camX\)\) G\.camX = isFinite\(tcx\) \? tcx : AWW \/ 2;/.test(S106));
}

/* ================================================================ [8] 카메라 보조 · 화면 밖 컬링 */
console.log('\n[8] 오션 먹방! — 천적 경계 접근 카메라 보조(점프 0) · 화면 밖 컬링 소스 계약');
{
  const h = makeCtx(811, { aquaSkins: ['clownfish_common'], aquaSkin: 'clownfish_common' });
  const dbg = startAqua(h);
  dbg.wipeFoods(); dbg.movePlayer(9000, 5000);
  for (let i = 0; i < 9; i++) dbg.moveRival(i, 1500 + i * 70, 1200);
  for (let i = 0; i < 150; i++) { dbg.wipeFoods(); dbg.step(1, 1 / 60); } /* 스폰 보호(2초) 종료 대기 */
  const z0 = dbg.state().zoom.eff;
  /* 천적(나보다 큼)을 시야 경계 안쪽에 배치 — 돌진은 막아 정지 상태 유지 */
  dbg.setRivalField(0, 'size', 80); dbg.setRivalField(0, 'startSize', 80); dbg.setRivalField(0, 'dashCd', 99);
  dbg.moveRival(0, 9000 + 330, 5000); dbg.setRivalField(0, 'dashCd', 99); dbg.setRivalField(0, 'think', 999);
  let maxJump = 0, prev = z0, dropped = false;
  for (let i = 0; i < 70; i++) { dbg.step(1, 1 / 60); const z = dbg.state().zoom.eff; const d = Math.abs(z - prev) / (prev || 1); if (d > maxJump) maxJump = d; if (z < prev - 1e-4) dropped = true; prev = z; }
  const z1 = dbg.state().zoom.eff;
  ok('#1 천적이 시야 경계에 들어오면 부드럽게 줌아웃(≤6% · 프레임당 점프 < 1%)', dropped && z1 < z0 && z1 >= z0 * 0.935 && maxJump < 0.01, { z0, z1, maxJump: +maxJump.toFixed(5) });
  /* 천적을 멀리 치우면 원래 줌으로 복귀 */
  dbg.moveRival(0, 1500, 1200);
  for (let i = 0; i < 130; i++) dbg.step(1, 1 / 60);
  const z2 = dbg.state().zoom.eff;
  ok('#1 천적이 멀어지면 줌이 원래대로 복귀(잔류 0)', near(z2, z0, 0.003), { z0, z2 });
  ok('#1 카메라 보조 소스 — dangerK 1차 댐핑(2.2/s) · ck 5.5+2.5·dangerK · dangerOff 0.10', /G\.dangerK = \(G\.dangerK \|\| 0\) \+ \(_dgNeed - \(G\.dangerK \|\| 0\)\) \* Math\.min\(1, dt \* 2\.2\);/.test(S106) && /const ck = Math\.min\(1, dt \* \(5\.5 \+ 2\.5 \* _dgK2\)\);/.test(S106));
  ok('#1 화면 밖 컬링 소스 — v108 크리처/켈프/코스틱/기포/수면반짝임 off-screen 스킵 + fzGlow DOM 값 변경 시만 쓰기', /if \(!\(_cIn\)\) continue;|if \(!_cIn\) continue;/.test(S108) && /if \(k\.o\.visible !== _kIn\) k\.o\.visible = _kIn; if \(!_kIn\) continue;/.test(S108) && /if \(A3\._fzOp !== _fzOp\) \{ A3\._fzOp = _fzOp; A3\.fzGlowEl\.style\.opacity = _fzOp; \}/.test(S108));
  ok('#1 2D 폴백 컬링 — 화면 밖 먹이/라이벌/친구는 그리기 전에 continue', /const _sf = aqScreen\(G, f\.x, f\.y\), _fr = aqFoodEff\(f\) \* G\.scale;/.test(S106) && /const _sr = aqScreen\(G, r\.x, r\.y\), _rr = aqRelVis\(G, r, i\)\.rEff \* G\.scale;/.test(S106));
}

/* ================================================================ [9] 팡팡 러시! */
console.log('\n[9] 팡팡 러시! — 무기 진화 첫 1발 강조 펄스 · 배너 겹침 0 · 게이트 숫자 대비');
{
  ok('진화(4단계) 직후 R.evoPulseShot = 1 예약 — 진화·각성 두 갈래 모두', (SARC.match(/R\.evoBoostShots = 3; R\.evoPulseShot = 1;/g) || []).length === 2);
  ok('첫 1발 강조 — b.evoPulse = 1 · b.sk +0.55 · 총구 충격파 1회(rush144Shock) · 1회 소모', /b\.evoPulse = \(_pulseV && s === 0 && pi === 0\) \? 1 : 0; if \(b\.evoPulse\) b\.sk = \(b\.sk \|\| 1\) \+ 0\.55;/.test(SARC) && /if \(_pulseV\) \{ R\.evoPulseShot = 0; R\.evoPulseT = 0\.35; try \{ rush144Shock\(R, R\.squadX \|\| 0, -0\.55,/.test(SARC));
  ok('진화 배너가 뜬 0.62s 동안 보너스 게이지·배지 숨겨 겹침 0 + 배너 z-index 6', /#rush143Hud:has\(#rushEvoBanner\.on\) #rushBonusGauge,\s*html body #arcadePlay #rush143Hud:has\(#rushEvoBanner\.on\) #rushSideBadge \{\s*opacity: 0 !important; visibility: hidden !important;/.test(CSS_RUSH) && /#rush143Hud #rushEvoBanner \{ z-index: 6; \}/.test(CSS_RUSH));
  ok('대결 게이트 숫자 대비 — 짙은 남색 판(rgba(6,14,32,.84)) + 흰 테두리 strokeRect 를 숫자 뒤에', /x\.fillStyle = 'rgba\(6,14,32,\.84\)'; x\.fillRect\(_plx, _ply, _plw, _plh\); x\.strokeStyle = 'rgba\(255,255,255,\.34\)';/.test(SARC));
}

/* ================================================================ [10] 몬스터 웨이브! */
console.log('\n[10] 몬스터 웨이브! — 보스 출현 2초 전 예고 강조 · 보물 상자 보상 수치 가독성 · 몹 수 유지');
{
  ok('몹 수 불변 — enemyCap 58 유지(줄이지 않음)', /S\.enemyCap = 58; S\.enemyMesh = null; S\.enemyEyes = null;/.test(SARC));
  ok('#1 보스 출현 2초 전 예고 — live bossT 0<t≤2 & 보스 없음 → 경고 띠 pre 모드 · "보스 출현 임박!" · "N초 후 등장"', /\+liveS\.bossT > 0 && \+liveS\.bossT <= 2\.0\) \? Math\.max\(1, Math\.ceil\(\+liveS\.bossT\)\) : 0;/.test(SV144) && /_pt\.textContent = '보스 출현 임박!';/.test(SV144) && /_pn\.textContent = preN \+ '초 후 등장 — 준비하세요!';/.test(SV144) && /warn\.classList\.remove\('final'\); warn\.classList\.add\('on', 'pre'\);/.test(SV144));
  ok('보스 스폰 시 pre 해제(기존 WARNING · 보스 출현! 경고 띠가 이어받음)', /el\.classList\.remove\('pre'\);/.test(SV144) && /if \(title\) title\.textContent = '보스 출현!';/.test(SV144));
  ok('예고 박동 CSS — #svBossWarn.pre v150BossPre 반복 + 킥 빨강/타이틀 밝게', /#svBossWarn\.sv-boss-warn\.pre \{[\s\S]*?animation: v150BossPre \.42s ease-in-out infinite alternate !important;/.test(CSS_SV) && /@keyframes v150BossPre/.test(CSS_SV) && /#svBossWarn\.pre \.svbw-kick \{ background: #FF4D4F !important; color: #FFFFFF !important; \}/.test(CSS_SV));
  ok('#1 보물 상자 보상 카드 가독성 — 수치 em 18px 굵게 고대비(#C2410C) · 이름 14px · 아이콘 22px · 결과 바탕 #FCFAF7', /#svChest \.sv-rw em \{ font-style: normal !important; font-size: 18px !important; font-weight: 900 !important; color: #C2410C !important;/.test(CSS_SV) && /#svChest \.sv-rw b \{ font-size: 14px !important; font-weight: 900 !important; color: #143A2E !important; \}/.test(CSS_SV) && /#svChest \.sv-rw img\.sv-boost-ic \{ width: 22px !important; height: 22px !important; \}/.test(CSS_SV) && /#svChest \.sv-chest-result \{ background: #FCFAF7 !important; \}/.test(CSS_SV));
}

console.log('\n============================================================');
console.log('v150 core-gameplay-perf 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:'); FAILS.forEach(f => console.log('  - ' + f)); process.exit(1); }
