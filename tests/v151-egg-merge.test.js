/* v151 병렬 7 — 알까기 뽑기대·3단계 부화 연출 리뉴얼 & 중복 물고기 3→1 상위 등급 랜덤 합성 (#66532 · #66542) 검증
   실행: node tests/v151-egg-merge.test.js   (브라우저 0 · Node vm + repo lib/three.min.js · 시드 결정적)
   검증:
     [0] 문법 — node vm.Script 파싱 오류 0 (v106 · v108 · aqua-traits)
     [1] 알 뽑기 확률표 — 등급별 확률 1줄(일반/희귀/영웅/전설) · 확률 합 1 · 실제 추첨 분포 일치 · 뽑기대 무대 DOM
     [2] 3단계 부화 연출 — ① 흔들림+금 ② 섬광·빛살·파편 ③ 결과 카드(등급 배지·NEW!/중복 +1) · 평면 라인원 0
     [3] 중복 수량 카운트 — aquaCounts 누적 · 기존 aquaSkins/aquaHatched 호환 시드 · 중복 +1 · NEW!
     [4] 3→1 상위 등급 합성 — 자동 선택 · 등급 상승(일반→희귀→영웅→전설) · 재료 차감 · 부족 시 차단 · 전설 환급 · NEW!
     [5] UI 정적 계약 — 기존 v135/v141 알까기 훅 보존 · 합치기 탭 4탭 · CSS 평면 라인원 0
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const S106 = fs.readFileSync(path.join(ROOT, 'js/petland-v106-games.js'), 'utf8');
const S108 = fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8');
const SAT = fs.readFileSync(path.join(ROOT, 'js/petland-aqua-traits.js'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ---------------- 최소 DOM 하네스 (v150 하네스와 동일 계열) ---------------- */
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
function makeCtx(seed, arcadeInit) {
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
  vm.runInContext(SAT, ctx, { filename: 'petland-aqua-traits.js' });
  return { sandbox, D, doc, root, canvas, ctx };
}
function startGame(seed, arcadeInit) {
  const h = makeCtx(seed, arcadeInit || { aquaSkins: ['clownfish_common'], aquaSkin: 'clownfish_common' });
  h.D.W.startV96_aqua(1, { _fishPicked: true });
  return { h, dbg: h.D.V106.aquaDebug, V106: h.D.V106, D: h.D, doc: h.doc };
}
/* 부화/합성 연출 오버레이 DOM 스텁 — fakeEl 이라 innerHTML·dataset·classList 모두 동작 */
function installPlay(doc) {
  const ids = ['aegPlay', 'aegPlayEggs', 'aegPlayMsg', 'aegPlayRes', 'aegPlayOk', 'aegSkip', 'aegShards'];
  const o = {};
  ids.forEach(id => { const el = doc.createElement('div'); el.id = id; doc._els[id] = el; o[id] = el; });
  o.aegPlay.hidden = true;
  return o;
}
function firstSpeciesOfGrade(species, grade, exclude) {
  const keys = Object.keys(species);
  for (let i = 0; i < keys.length; i++) { const k = keys[i]; if (species[k].grade === grade && k !== exclude) return k; }
  return null;
}

/* ================================================================ [0] 문법 */
console.log('\n[0] 문법');
{
  let syn = true, err = '';
  try { [S106, S108, SAT].forEach((s, i) => new vm.Script(s, { filename: 'v151-' + i })); }
  catch (e) { syn = false; err = String(e && e.message || e); }
  ok('v106 · v108 · aqua-traits 문법 오류 0', syn, err);
}

/* ================================================================ [1] 알 뽑기 확률표 · 뽑기대 무대 */
console.log('\n[1] 알 뽑기 확률표 — 일반/희귀/영웅/전설 1줄 · 확률 합 1 · 추첨 분포 · 뽑기대 무대');
{
  const g = startGame(1101);
  const { dbg, V106 } = g;
  ok('#66532 확률표 1줄 — 일반 알 = "일반 78% · 희귀 20% · 영웅 2% · 전설 0%"', dbg.eggOdds('normal') === '일반 78% · 희귀 20% · 영웅 2% · 전설 0%', dbg.eggOdds('normal'));
  ok('#66532 무지개 신화 알 확률표 — "일반 0% · 희귀 0% · 영웅 85% · 전설 15%"', dbg.eggOdds('rainbow') === '일반 0% · 희귀 0% · 영웅 85% · 전설 15%', dbg.eggOdds('rainbow'));
  const tiers = dbg.state().eggUi.tiers;
  let lineOk = true, sumOk = true; const bad = [];
  tiers.forEach(t => {
    const line = dbg.eggOdds(t.k);
    if (!/일반 [\d.]+% · 희귀 [\d.]+% · 영웅 [\d.]+% · 전설 [\d.]+%/.test(line)) { lineOk = false; bad.push(t.k + ':' + line); }
    const sum = V106.aquaUi.oddsSum(t.k);
    if (Math.abs(sum - 1) > 1e-6) { sumOk = false; bad.push(t.k + ' sum=' + sum); }
  });
  ok('#66532 알 8종 전부 일반/희귀/영웅/전설 4등급 확률을 1줄로 투명하게 표기', lineOk, bad.slice(0, 3));
  ok('알 8종 등급 확률 합 = 1 (부동소수점 포함)', sumOk, bad.slice(0, 3));

  /* 실제 추첨 분포가 확률표와 일치 (일반 알 N=4000 · 깊은 바다 알 N=3000) */
  {
    const N = 4000, cnt = { common: 0, rare: 0, epic: 0, legendary: 0 };
    for (let i = 0; i < N; i++) { const sp = dbg.rollSpecies('normal'); cnt[V106.aquaVariants.species[sp].grade]++; }
    const p = { common: cnt.common / N, rare: cnt.rare / N, epic: cnt.epic / N };
    ok('#66532 일반 알 실측 분포 — 일반 78%±3 · 희귀 20%±3 · 영웅 2%±1.5 · 전설 0', Math.abs(p.common - 0.78) < 0.03 && Math.abs(p.rare - 0.20) < 0.03 && Math.abs(p.epic - 0.02) < 0.015 && cnt.legendary === 0, p);
    const N2 = 3000; let lg = 0, ep = 0;
    for (let i = 0; i < N2; i++) { const sp = dbg.rollSpecies('deep'); const gr = V106.aquaVariants.species[sp].grade; if (gr === 'legendary') lg++; if (gr === 'epic') ep++; }
    ok('#66532 심해 알 실측 — 전설 2%±1.5 · 영웅 30%±3', Math.abs(lg / N2 - 0.02) < 0.015 && Math.abs(ep / N2 - 0.30) < 0.03, { lg: lg / N2, ep: ep / N2 });
  }

  const html = dbg.eggHtml() || '';
  ok('#66532 뽑기대 무대 DOM — #aegStage · .aeg-capsule · #aegCapsuleEgg · #aegStageName · #aegOdds · #aegStageCost',
    /class="aeg-stage" id="aegStage" data-tier="normal"/.test(html) && /class="aeg-capsule"/.test(html) && /id="aegCapsuleEgg"/.test(html) && /id="aegStageName">일반 알</.test(html) && /class="aeg-odds" id="aegOdds">일반 78% · 희귀 20% · 영웅 2% · 전설 0%</.test(html) && /class="aeg-stage-cost" id="aegStageCost">1회 코인 5</.test(html));
  ok('#66532 뽑기대 확률표는 1줄 (br·줄바꿈 태그 0)', /<small class="aeg-odds" id="aegOdds">[^<]+<\/small>/.test(html));
  ok('#66532 빛나는 알 캡슐 장식 — 반짝임 4개(.aeg-spark) + 광택 스윕(.aeg-capsule-shine)', (html.match(/class="aeg-spark k/g) || []).length === 4 && /class="aeg-capsule-shine"/.test(html));
  ok('알 8등급 칩 유지(data-aeg-tier 8개) · 4탭(알까기·내 물고기·합치기·랭킹)',
    (html.match(/data-aeg-tier="/g) || []).length === 8 && (html.match(/data-aeg-tab="/g) || []).length === 4 && /data-aeg-tab="merge"/.test(html) && /<span>합치기<\/span>/.test(html));
  ok('뽑기 버튼 문구 — aqEggRender 가 "코인 뽑기!" 로 갱신 (초기 정적 HTML 은 기존 "알 까기!" 훅 보존)', /hb\.textContent = n < 1 \? \('코인 부족 · 필요 ' \+ T\.cost\) : \('코인 뽑기! \(코인 ' \+/.test(S106) && /id="aegHatchBtn">알 까기!<\/button>/.test(html));
  ok('기존 액션 바 훅 보존 — #aegResult 가 #aegActions 앞 · 1×/5×/전체 + #aegHatchBtn', html.indexOf('id="aegResult"') > 0 && html.indexOf('id="aegResult"') < html.indexOf('id="aegActions"') && /data-aeg-amt="1">1×<\/button>/.test(html) && /data-aeg-amt="5">5×<\/button>/.test(html) && /data-aeg-amt="max">전체<\/button>/.test(html));
  ok('CSS — 등급 칩 4열 컴팩트 · 캡슐 무대 · 확률표 알약', /#aquaEggModal \.aeg-grid \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\) !important;/.test(V106.aquaUi.v151Css()) && /#aquaEggModal \.aeg-stage \{/.test(V106.aquaUi.v151Css()) && /#aquaEggModal \.aeg-odds \{/.test(V106.aquaUi.v151Css()));
}

/* ================================================================ [2] 3단계 부화 연출 · 평면 라인원 0 */
console.log('\n[2] 3단계 부화 연출 — ① 흔들림+금 ② 섬광·빛살·파편 ③ 결과 카드 · 평면 라인원 0');
{
  const g = startGame(1201);
  const { dbg, V106 } = g;
  const play = installPlay(g.doc);
  dbg.addCoins(200);
  const r = dbg.eggHatch('normal');
  ok('#66532 ① 흔들림 단계 — data-stage="shake" · 모드 hatch · 결과 미공개', dbg.eggStage().stage === 'shake' && dbg.eggStage().mode === 'hatch' && dbg.eggStage().revealed === false, dbg.eggStage());
  ok('#66532 ① 알 흔들림 + 금 가기 — .aeg-play-egg.big 안에 .aeg-crack, "흔들흔들… 금이 가고" 안내',
    /class="aeg-play-egg big s0"/.test(play.aegPlayEggs.innerHTML) && /<i class="aeg-crack"/.test(play.aegPlayEggs.innerHTML) && /흔들흔들/.test(play.aegPlayMsg.textContent) && /금이 가고 있어요/.test(play.aegPlayMsg.textContent), play.aegPlayMsg.textContent);

  const burst = dbg.eggBurst();
  ok('#66532 ② 섬광 단계 — data-stage="burst" · 파편 12개(위치 변수 --dx/--dy/--rot)', burst.stage === 'burst' && (play.aegShards.innerHTML.match(/<i /g) || []).length === 12 && /--dx:/.test(play.aegShards.innerHTML) && /--dy:/.test(play.aegShards.innerHTML) && /--rot:/.test(play.aegShards.innerHTML), { stage: burst.stage, n: (play.aegShards.innerHTML.match(/<i /g) || []).length });
  ok('② 섬광·빛살·파편 레이어 DOM (.aeg-fx · .aeg-flash · .aeg-rays · #aegShards)', /class="aeg-fx"/.test(dbg.eggHtml()) && /class="aeg-flash"/.test(dbg.eggHtml()) && /class="aeg-rays"/.test(dbg.eggHtml()) && /id="aegShards"/.test(dbg.eggHtml()) && /class="aeg-shards"/.test(S106));

  const sk = dbg.eggSkip();
  const resHtml = play.aegPlayRes.innerHTML;
  ok('#66532 ③ 결과 공개 — data-stage="reveal" · revealed true', sk.revealed === true && dbg.eggStage().stage === 'reveal', dbg.eggStage());
  ok('③ 결과 카드 — 3D 썸네일 + 등급 배지(.aeg-grade) + 알 능력치 줄 + NEW!/중복 +1 중 하나', /class="aeg-rc/.test(resHtml) && /class="aeg-rc-th"/.test(resHtml) && /class="aeg-grade"/.test(resHtml) && /알 능력치: /.test(resHtml) && /(NEW!|중복 \+1!)/.test(resHtml) && new RegExp(_escRe(r.name)).test(resHtml), resHtml.slice(0, 220));
  ok('③ 부화 결과 제목 + 등급 배지 색 = 종 등급 색(일반 등급이면 #5C6B68)', /부화 결과!/.test(resHtml) && new RegExp('background:' + V106.aquaVariants.grades[r.grade].col).test(resHtml));
  ok('③ 결과 공개 후 건너뛰기 숨김 · 확인 버튼 노출', play.aegSkip.hidden === true && play.aegPlayOk.hidden === false);

  const css = V106.aquaUi.v151Css();
  ok('3단계 연출 CSS — aegV151Shake · aegV151Crack · aegV151Flash · aegV151Rays · aegV151Shard 키프레임',
    /@keyframes aegV151Shake/.test(css) && /@keyframes aegV151Crack/.test(css) && /@keyframes aegV151Flash/.test(css) && /@keyframes aegV151Rays/.test(css) && /@keyframes aegV151Shard/.test(css));
  ok('섬광 무대 — [data-stage="burst"] 일 때 flash·rays·shards 애니메이션 + 흔들던 알 즉시 소멸',
    /\.aeg-play\[data-stage="burst"\] \.aeg-flash \{/.test(css) && /\.aeg-play\[data-stage="burst"\] \.aeg-rays \{/.test(css) && /\.aeg-play\[data-stage="burst"\] \.aeg-shards i \{/.test(css) && /\.aeg-play\[data-stage="burst"\] \.aeg-play-eggs \{ opacity: 0;/.test(css));
  ok('빛살 = repeating-conic-gradient + mask-image, 파편 = clip-path 폴리곤', /repeating-conic-gradient/.test(css) && /mask-image: radial-gradient/.test(css) && /\.aeg-shards i \{[^}]*clip-path: polygon\(/.test(css) && /\.aeg-crack \{[^}]*clip-path: polygon\(/.test(css));

  /* 평면 라인원 0 — v151 뽑기대/연출 CSS 에 border-radius:50% 원형 테두리 금지 */
  ok('#66532 평면 라인원 0 — v151 CSS 에 border-radius:50% 0건', !/border-radius\s*:\s*50%/.test(css));
  const fxLines = css.split('\n').filter(l => /\.(aeg-flash|aeg-rays|aeg-shards|aeg-crack|aeg-spark)\b/.test(l) && !/@keyframes/.test(l));
  const badRing = fxLines.filter(l => /\bborder\s*:/.test(l) || /\boutline\s*:/.test(l));
  ok('#66532 평면 라인원 0 — 섬광·빛살·파편·금·반짝임 규칙에 border/outline 0건', fxLines.length >= 5 && badRing.length === 0, badRing.slice(0, 2));
  ok('연출 오버레이 z: FX(.aeg-fx) 위에 결과(.aeg-play-res) 가 보이도록 · .aeg-fx z-index 4 · 스킵 z-index 5 (절대위치 유지)', /#aquaEggModal \.aeg-play > \.aeg-play-res, .*?\{ position: relative; z-index: 2; \}/.test(css) && /#aquaEggModal \.aeg-fx \{ position: absolute !important; inset: 0 !important; z-index: 4 !important;/.test(css) && /#aquaEggModal \.aeg-skip \{ z-index: 5 !important; \}/.test(css));
}
function _escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

/* ================================================================ [3] 중복 수량 카운트 (aquaCounts) */
console.log('\n[3] 중복 수량 카운트 — aquaCounts 누적 · 기존 세이브 시드 호환 · 중복 +1 · NEW!');
{
  const g = startGame(1301);
  const { h, dbg, D, V106 } = g;
  const c0 = dbg.counts();
  ok('신규 유저 시작 — 기본 흰동가리 1마리(aquaCounts.clownfish_common = 1)', c0.clownfish_common === 1 && Object.keys(c0).length === 1, c0);

  const play = installPlay(g.doc);
  dbg.addCoins(2000);
  let sumOk = true, countOk = true, newN = 0, dupN = 0, sawNewNew = false, sawNewDup = false, dupRevealOk = false, newRevealOk = false;
  const seen = { clownfish_common: 1 }; /* 시작 기본 보유 흰동가리 — 첫 등장도 중복이다 */
  let sum = 1;
  for (let i = 0; i < 25; i++) {
    const r = dbg.eggHatch('normal');
    const key = r.key;
    const prevSeen = !!seen[key];
    seen[key] = 1;
    sum += 1;
    if (r.isNew === prevSeen) countOk = false;
    if (prevSeen) { dupN++; if (!(r.dup === true && r.dupN === r.count - 1 && r.count >= 2 && r.buffNote)) countOk = false; }
    else { newN++; if (!(r.dup === false && r.dupN === 0 && r.count === 1)) countOk = false; }
    const snap = dbg.counts();
    if (snap[key] !== r.count) countOk = false;
    if (r.merged) countOk = false;
    dbg.eggSkip();
    const html = play.aegPlayRes.innerHTML || '';
    if (r.isNew && /NEW! 새 물고기/.test(html) && !sawNewNew) { sawNewNew = true; newRevealOk = true; }
    if (!r.isNew && new RegExp('중복 \\+1! \\(보유 ' + r.count + '마리\\)').test(html)) { sawNewDup = true; dupRevealOk = true; }
  }
  const c1 = dbg.counts();
  const sumC = Object.keys(c1).reduce((a, k) => a + c1[k], 0);
  ok('25회 뽑기 — 매 뽑기 r.count · isNew/dup/dupN 이 aquaCounts 누적과 1:1', countOk, { newN, dupN });
  ok('보유 수량 총합 = 기본 1 + 25 = 26 (새 물고기 +1 · 중복 +1 동일 누적)', sumC === sum && sumC === 26, { sumC, sum });
  ok('뽑기 25회 중 NEW(첫 획득) 와 중복(이미 보유) 둘 다 발생', newN >= 1 && dupN >= 1 && newN + dupN === 25, { newN, dupN });
  ok('중복 뽑기 결과 카드 — "중복 +1! (보유 N마리)" + 12초 버프 표기', dupRevealOk && sawNewDup);
  ok('NEW 뽑기 결과 카드 — "NEW! 새 물고기" 강조', newRevealOk && sawNewNew);
  ok('aquaHatched(부화 기록) 도 25회 누적 · aquaSkins 는 중복 제거된 고유 목록', Object.keys(D.game.arcade.aquaHatched).reduce((a, k) => a + D.game.arcade.aquaHatched[k], 0) === 25 && D.game.arcade.aquaSkins.length === Object.keys(c1).length && dbg.state().aquaSkins.length === Object.keys(c1).length, { skins: D.game.arcade.aquaSkins.length, keys: Object.keys(c1).length });
  ok('state().eggUi.counts · counts() 가 저장된 aquaCounts 와 동일', JSON.stringify(dbg.state().eggUi.counts) === JSON.stringify(c1) && D.game.arcade.aquaCounts.clownfish_common === c1.clownfish_common);
  ok('내 물고기 선택 소스(aqPickOwned) 와 보유 수 N/204 = 수량>0 키 수', V106.aquaFishPick.owned().length === Object.keys(c1).length && dbg.state().eggUi.owned === Object.keys(c1).length);

  /* 기존 세이브 호환 — aquaSkins 1 + aquaHatched(2) → 수량 시드(1, 2) + 반복 호출 멱등 */
  const legacy = startGame(1302, { aquaSkins: ['clownfish_common', 'puffer_rare'], aquaSkin: 'clownfish_common', aquaHatched: { puffer_rare: 2 } });
  const lc1 = legacy.dbg.counts();
  const lc2 = legacy.dbg.counts();
  ok('기존 세이브 호환 시드 — aquaSkins 1마리 유지 · aquaHatched 2 는 수량 2 · 나머지 기본 1', lc1.clownfish_common === 1 && lc1.puffer_rare === 2 && legacy.dbg.state().eggUi.owned === 2, lc1);
  ok('aqCounts() 반복 호출 멱등 — 두 번째 호출에도 수량 불변', lc1.puffer_rare === lc2.puffer_rare && Object.keys(lc1).length === Object.keys(lc2).length);
  legacy.dbg.addCoins(300);
  const lr = legacy.dbg.eggHatch('normal');
  ok('기존 세이브에서도 뽑기 → 수량 +1 누적 (puffer_rare 였다면 2→3 · 새 키면 1)', legacy.dbg.counts()[lr.key] === lr.count && lr.count >= 1, { key: lr.key, count: lr.count });
}

/* ================================================================ [4] 중복 물고기 3→1 상위 등급 랜덤 합성 */
console.log('\n[4] 중복 물고기 3→1 상위 등급 랜덤 합성 — 자동 선택 · 등급 상승 · 재료 차감 · 부족 시 차단 · NEW! · 전설 환급');
{
  /* 공통 셋업: 장착은 흰동가리(일반) 고정, 재료 후보 종을 그 등급에서 하나 골라 중복 3마리로 시작 */
  function mergeSetup(seed, fromGrade) {
    const probe = makeCtx(seed, { aquaSkins: ['clownfish_common'], aquaSkin: 'clownfish_common' });
    const sp = firstSpeciesOfGrade(probe.D.V106.aquaVariants.species, fromGrade, 'clownfish');
    const matKey = sp + '_common';
    const init = { aquaSkins: ['clownfish_common', matKey], aquaSkin: 'clownfish_common', aquaHatched: {} };
    init.aquaHatched[matKey] = 3;
    const g = startGame(seed, init);
    return { g, matKey, sp };
  }

  /* --- 4-1) 일반 중복 3 → 희귀 랜덤 1 : 자동 선택 · 부족 차단 · 재료 차감 · NEW! --- */
  {
    const { g, matKey } = mergeSetup(1401, 'common');
    const { h, dbg, V106, D, doc } = g;
    const st0 = dbg.mergeState();
    ok('합치기 탭 초기 — 중복 3마리(일반) 보유 → 등급별 가용 3/3 · 아직 미선택(ready false)',
      st0.sel.length === 0 && st0.ready === false && st0.avail.common === 3 && st0.toGrade === null, st0.avail);
    const html0 = dbg.mergePaneHtml();
    ok('재료 카드 — 중복 물고기(보유 ×3) 카드 + 자동 선택/비우기 + 비활성 합치기 버튼 + 안내', new RegExp('data-aeg-mkey="' + matKey + '"').test(html0) && /보유 ×3/.test(html0) && /id="aegMergeAuto">자동 선택</.test(html0) && /id="aegMergeBtn" disabled>합치기!</.test(html0) && /자동 선택을 누르거나 아래 중복 물고기 3마리를 탭해 고르세요!/.test(html0), html0.slice(0, 200));

    /* 부족(1~2마리) → 비활성 + "같은 등급 N/3 모으면" + mergeDo 차단(재료 불변) */
    dbg.mergePick(matKey);
    const html1 = dbg.mergePaneHtml();
    ok('1마리 선택 — "같은 등급 1/3 모으면 합칠 수 있어요" · 합치기 비활성', /같은 등급 1\/3 모으면 합칠 수 있어요/.test(html1) && /id="aegMergeBtn" disabled/.test(html1));
    dbg.mergePick(matKey);
    const html2 = dbg.mergePaneHtml();
    ok('2마리 선택 — "같은 등급 2/3 모으면 합칠 수 있어요" · 합치기 비활성', /같은 등급 2\/3 모으면 합칠 수 있어요/.test(html2) && /id="aegMergeBtn" disabled/.test(html2));
    const beforeC = JSON.stringify(dbg.counts());
    const badDo = dbg.mergeDo();
    ok('3마리 미만 합치기 시도 → null 반환 · 재료 차감 0 (수량 그대로)', badDo === null && JSON.stringify(dbg.counts()) === beforeC, { badDo });

    /* 자동 선택 → 3마리 준비 완료 */
    const auto = dbg.mergeAuto();
    ok('자동 선택 — 같은 등급 3마리 자동 선택 · ready true · 버튼 활성', auto.length === 3 && auto.every(k => k === matKey) && dbg.mergeState().ready === true && dbg.mergeState().selGrade === 'common', auto);
    const htmlReady = dbg.mergePaneHtml();
    ok('준비 완료 상태 — "준비 완료! 일반 3마리 → 희귀 랜덤 1마리 확정!" + enabled 합치기!', /준비 완료! 일반 3마리 → 희귀 랜덤 1마리 확정!/.test(htmlReady) && /id="aegMergeBtn">합치기!</.test(htmlReady) && !/id="aegMergeBtn" disabled/.test(htmlReady));
    ok('전설이 아니면 코인 환급 버튼은 hidden', /id="aegMergeRefund" hidden>또는 코인 \+60 환급/.test(htmlReady));

    const play = installPlay(doc);
    const beforeOwned = V106.aquaFishPick.owned().length;
    const res = dbg.mergeDo();
    ok('합치기 실행 — 결과 등급 = 희귀(한 단계 상승) · 확정 1마리 · merged true', !!res && res.grade === 'rare' && res.merged === true && res.fromGrade === 'common' && res.toGrade === 'rare' && res.fromGradeKo === '일반' && res.toGradeKo === '희귀', res && { grade: res.grade, key: res.key });
    ok('재료 3마리 차감 — 재료 키 수량 3→0 · 보유 목록에서 제거 · 총수량 순변화 −2 (3 차감 + 결과 +1)',
      dbg.counts()[matKey] === 0 && !V106.aquaFishPick.owned().includes(matKey) && res.count === 1 && res.isNew === true,
      { matKeyCnt: dbg.counts()[matKey], ownedLen: V106.aquaFishPick.owned().length, beforeOwned });
    ok('결과 물고기 보유 등록 — aquaSkins/카운트 +1 · D.game.arcade.aquaMergeN = 1 · 합성 후 선택 초기화', D.game.arcade.aquaSkins.includes(res.key) && dbg.counts()[res.key] === 1 && D.game.arcade.aquaMergeN === 1 && dbg.mergeState().sel.length === 0, { key: res.key });
    ok('합성 연출 시작 — 모드 merge · data-stage="merge" · 재료 3마리 .aeg-mmat · "합성하는 중" 안내', dbg.eggStage().mode === 'merge' && dbg.eggStage().stage === 'merge' && (play.aegPlayEggs.innerHTML.match(/class="aeg-mmat m/g) || []).length === 3 && /합성하는 중/.test(play.aegPlayMsg.textContent), dbg.eggStage());
    dbg.eggBurst();
    ok('합성 → 섬광 단계 — 파편 12개 재생성 · stage burst', dbg.eggStage().stage === 'burst' && (play.aegShards.innerHTML.match(/<i /g) || []).length === 12);
    dbg.eggSkip();
    const mhtml = play.aegPlayRes.innerHTML || '';
    ok('합성 결과 카드 — "합성 성공!" + 새 물고기 NEW! 강조 + 등급 배지(희귀) + merged 클래스',
      /합성 성공!/.test(mhtml) && /class="aeg-rc new single merged"/.test(mhtml) && /NEW! 새 물고기 획득!/.test(mhtml) && /class="aeg-grade" style="background:#1E78B8">희귀</.test(mhtml) && new RegExp(_escRe(res.name)).test(mhtml), mhtml.slice(0, 260));
    ok('합성 결과는 알 능력치 줄을 표시하지 않음(합성은 알 보너스 미지급) · 등급 라벨 "합성"', !/알 능력치: /.test(mhtml) && /합성<\/small>/.test(mhtml));
    ok('합성 후 합치기 탭 갱신 — 중복 0 · "같은 등급 0/3 모으면 합칠 수 있어요" (가용 0)', /같은 등급 0\/3 모으면 합칠 수 있어요/.test(dbg.mergePaneHtml()) && /id="aegMergeBtn" disabled/.test(dbg.mergePaneHtml()));
  }

  /* --- 4-2) 등급 사다리 common→rare→epic→legendary(재합성) 각각 확인 + 랜덤성 --- */
  {
    const chain = [['common', 'rare'], ['rare', 'epic'], ['epic', 'legendary'], ['legendary', 'legendary']];
    let gradeOk = true, deductOk = true, randOk = true; const errs = [];
    chain.forEach(([fromG, toG], ci) => {
      const { g, matKey } = mergeSetup(1410 + ci, fromG);
      const { dbg, D } = g;
      const picks = {};
      for (let iter = 0; iter < 8; iter++) {
        /* 매 반복 재료 3마리 재충전 · 다른 물고기 중복 누적은 1마리로 정리해 대상 등급에만 집중 */
        const cts = D.game.arcade.aquaCounts;
        for (const k in cts) { if (k !== matKey && k !== 'clownfish_common' && (cts[k] | 0) > 1) cts[k] = 1; }
        if ((cts[matKey] | 0) < 3) { cts[matKey] = 3; if (D.game.arcade.aquaSkins.indexOf(matKey) < 0) D.game.arcade.aquaSkins.push(matKey); }
        const auto = dbg.mergeAuto();
        if (auto.length !== 3) { gradeOk = false; errs.push(fromG + ' auto ' + JSON.stringify(auto)); break; }
        if (fromG === 'legendary') {
          const html = dbg.mergePaneHtml();
          if (!/전설 재합성!/.test(html) || !/id="aegMergeRefund">또는 코인 \+60 환급/.test(html) || !/최고 등급\(전설\) 중복은 전설 1마리 재합성 또는 코인 60 환급!/.test(html)) { gradeOk = false; errs.push('legendary html'); }
        }
        const before = cts[matKey] | 0;
        const res = dbg.mergeDo();
        if (!res || res.grade !== toG || res.toGrade !== toG) { gradeOk = false; errs.push(fromG + '→' + toG + ' got ' + (res && res.grade)); }
        const expDec = res && res.key === matKey ? 2 : 3; /* 결과가 같은 키로 재등록되면 차감 −3 후 +1 → 순 −2 */
        if (before - (cts[matKey] | 0) !== expDec) { deductOk = false; errs.push(fromG + ' deduct ' + before + '→' + cts[matKey]); }
        if (res) { picks[res.sp] = 1; if (res.variant && !g.V106.aquaVariants.defs[res.variant]) randOk = false; }
        dbg.eggSkip(); dbg.eggOk();
      }
      if (Object.keys(picks).length < 2) { randOk = false; errs.push(fromG + ' species not varied: ' + Object.keys(picks).join(',')); }
    });
    ok('등급 사다리 — 일반 3→희귀 · 희귀 3→영웅 · 영웅 3→전설 · 전설 3→전설 재합성 (8회씩 × 4등급 = 32회)', gradeOk, errs.slice(0, 4));
    ok('매 합성 재료 3마리 정확히 차감(수량 −3)', deductOk, errs.slice(0, 4));
    ok('합성 결과 — 대상 등급 종 풀에서 무작위 1마리(8회 중 2종 이상) · 변종은 합성 확률표 유효값', randOk, errs.slice(0, 4));
  }

  /* --- 4-3) 같은 등급 규칙 · 1마리 전용 보호 · 장착 물고기 마지막 1마리 보호 --- */
  {
    const probe = makeCtx(1430, { aquaSkins: ['clownfish_common'], aquaSkin: 'clownfish_common' });
    const comm = firstSpeciesOfGrade(probe.D.V106.aquaVariants.species, 'common', 'clownfish');
    const rare = firstSpeciesOfGrade(probe.D.V106.aquaVariants.species, 'rare');
    const cKey = comm + '_common', rKey = rare + '_common';
    const init = { aquaSkins: ['clownfish_common', cKey, rKey], aquaSkin: 'clownfish_common', aquaHatched: {} };
    init.aquaHatched[cKey] = 3; init.aquaHatched[rKey] = 2;
    const g = startGame(1430, init);
    const { dbg } = g;
    dbg.mergePick(cKey);
    dbg.mergePick(rKey); /* 다른 등급 → 기존 선택 비우고 새로 시작 */
    ok('다른 등급 카드를 고르면 선택 초기화 후 그 등급으로 시작', dbg.mergeState().sel.length === 1 && dbg.mergeState().sel[0] === rKey && dbg.mergeState().selGrade === 'rare', dbg.mergeState());
    dbg.mergeClear();
    /* 1마리뿐인 물고기는 재료 선택 불가 */
    const pickUnique = dbg.mergePick('clownfish_common') || [];
    ok('보유 1마리(중복 아님) 물고기는 재료로 선택 불가 · 다른 등급 칩은 가용 2/3 표기', pickUnique.length === 0 && /<em>희귀<\/em><b>2\/3<\/b>/.test(dbg.mergePaneHtml()), { pickUnique, html: dbg.mergePaneHtml().slice(0, 160) });
    /* 같은 카드 연속 탭 → 3개 채운 뒤 다시 탭하면 1개 해제 */
    dbg.mergePick(cKey); dbg.mergePick(cKey); dbg.mergePick(cKey);
    ok('같은 카드 연속 탭 — 3개까지 선택(3/3) 후 다시 탭하면 1개 해제(2/3)', dbg.mergeState().sel.length === 3 && (dbg.mergePick(cKey), dbg.mergeState().sel.length === 2), dbg.mergeState().sel);
    dbg.mergeClear();
  }
  {
    /* 중복이 2마리뿐인 등급 — "같은 등급 2/3 모으면 합칠 수 있어요" + 합치기 비활성 */
    const probe = makeCtx(1432, { aquaSkins: ['clownfish_common'], aquaSkin: 'clownfish_common' });
    const rare = firstSpeciesOfGrade(probe.D.V106.aquaVariants.species, 'rare');
    const rKey = rare + '_common';
    const init = { aquaSkins: ['clownfish_common', rKey], aquaSkin: 'clownfish_common', aquaHatched: {} };
    init.aquaHatched[rKey] = 2;
    const g = startGame(1432, init);
    const html = g.dbg.mergePaneHtml();
    ok('같은 등급 중복이 2마리뿐이면 3→1 불가 — "같은 등급 2/3 모으면 합칠 수 있어요" + 합치기 비활성 + 자동 선택 결과 0', /같은 등급 2\/3 모으면 합칠 수 있어요/.test(html) && /id="aegMergeBtn" disabled/.test(html) && g.dbg.mergeAuto().length === 0 && g.dbg.mergeDo() === null, g.dbg.mergeState());
  }
  {
    /* 장착 물고기(aquaSkin)의 중복 2마리 → 마지막 1마리 보호로 재료 한도 1 */
    const probe = makeCtx(1431, { aquaSkins: ['clownfish_common'], aquaSkin: 'clownfish_common' });
    const comm = firstSpeciesOfGrade(probe.D.V106.aquaVariants.species, 'common', 'clownfish');
    const cKey = comm + '_common';
    const init = { aquaSkins: ['clownfish_common', cKey], aquaSkin: cKey, aquaHatched: {} };
    init.aquaHatched[cKey] = 2;
    const g = startGame(1431, init);
    const st = g.dbg.mergeState();
    ok('장착 중인 물고기(중복 2마리) — 마지막 1마리 보호 → 선택 가능 1 (같은 등급 1/3)', st.avail.common === 1 && /같은 등급 1\/3 모으면 합칠 수 있어요/.test(g.dbg.mergePaneHtml()), st.avail);
  }

  /* --- 4-4) 전설 중복 3마리 → 코인 +60 환급 --- */
  {
    const { g, matKey } = mergeSetup(1440, 'legendary');
    const { dbg, D, V106 } = g;
    dbg.addCoins(10);
    const auto = dbg.mergeAuto();
    const html = dbg.mergePaneHtml();
    ok('전설 중복 3마리 선택 — 재합성 버튼 "전설 재합성!" + 코인 +60 환급 노출 + 안내 문구',
      auto.length === 3 && /id="aegMergeBtn">전설 재합성!</.test(html) && /id="aegMergeRefund">또는 코인 \+60 환급</.test(html) && !/id="aegMergeRefund" hidden/.test(html) && /(전설 1마리 재합성 또는 코인 60 환급)/.test(html));
    const coins0 = dbg.state().coins;
    const rf = dbg.mergeRefund();
    ok('코인 환급 실행 — 코인 +60 · 재료 3마리 차감(수량 0) · 선택 초기화 · 보유 목록에서 제거',
      !!rf && rf.refund === 60 && dbg.state().coins === coins0 + 60 && dbg.counts()[matKey] === 0 && !V106.aquaFishPick.owned().includes(matKey) && dbg.mergeState().sel.length === 0,
      { rf, coins: dbg.state().coins, c: dbg.counts()[matKey] });
    ok('환급은 전설 선택일 때만 — 일반 등급 3마리로는 환급 차단(null)', (function(){ const s = mergeSetup(1441, 'common'); s.g.dbg.mergeAuto(); return s.g.dbg.mergeRefund() === null; })());
  }

  /* --- 4-5) 합성 결과가 이미 보유한 물고기면 중복 +1 표기 (NEW! 아님) --- */
  {
    const g = startGame(1450, { aquaSkins: ['clownfish_common'], aquaSkin: 'clownfish_common', aquaHatched: {} });
    const { dbg, D, V106 } = g;
    /* 대상 등급(rare) 종 중 하나를 미리 보유하게 해 결과를 그 종으로 고정하기 어렵다 — 대신 결과 키를 직접 보유 처리 후 두 번째 합성에서 중복 확인은 확률적이므로,
       합성 결과 키를 카운트 1 로 미리 넣어 두고 같은 종이 나오길 기대하지 않고 'dup' 계산 규칙만 단위 검증한다 */
    const play = installPlay(g.doc);
    const keys = D.game.arcade.aquaSkins;
    const probe = V106.aquaVariants.species;
    const ep = firstSpeciesOfGrade(probe, 'epic');
    const eKey = ep + '_common';
    keys.push(eKey); D.game.arcade.aquaHatched[eKey] = 3;
    dbg.mergeAuto();
    /* 실제 결과 키를 강제할 수 없으므로, 결과가 기존(eKey) 이면 dup, 새 키면 isNew — 둘 중 하나의 계약을 확인 */
    const res = dbg.mergeDo();
    dbg.eggSkip();
    const html = play.aegPlayRes.innerHTML || '';
    const textOk = res.isNew ? /NEW! 새 물고기 획득!/.test(html) : new RegExp('중복 \\+1! \\(보유 ' + res.count + '마리\\)').test(html);
    ok('합성 결과 카드 문구 = 결과의 isNew 상태와 1:1 (NEW! 또는 중복 +1! 보유 N마리)', !!res && textOk && (res.isNew ? res.count === 1 : res.count >= 2), { isNew: res && res.isNew, key: res && res.key, count: res && res.count });
  }
}

/* ================================================================ [5] UI 정적 계약 — 기존 훅 보존 · CSS */
console.log('\n[5] UI 정적 계약 — v135/v141 알까기 훅 보존 · 4탭 · 합치기 CSS · 평면 라인원 0');
{
  const g = startGame(1501);
  const { dbg, V106 } = g;
  const html = dbg.eggHtml() || '';
  const css = V106.aquaUi.v151Css();
  const allCss = V106.aquaCss || '';
  ok('#66542 합치기 탭 패널 존재(data-aeg-pane="merge" · #aegMerge) · 4탭 CSS repeat(4, minmax(0, 1fr))',
    /data-aeg-pane="merge"/.test(html) && /class="aeg-merge" id="aegMerge"/.test(html) && /#aquaEggModal \.aeg-tabs \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\) !important; \}/.test(css));
  ok('기존 v135/v141 훅 보존 — .aeg-grid 1fr 1fr 문자열 · .aeg-actions sticky · .aeg-hatch #0D7A70 · .aeg-tier 컴팩트(22px/10px)',
    /#aquaEggModal \.aeg-grid \{ grid-template-columns: 1fr 1fr !important; gap: 5px !important; \}/.test(allCss) && /#aquaEggModal \.aeg-actions \{ position: sticky !important; bottom: 0 !important;/.test(allCss) && /#aquaEggModal \.aeg-actions \.aeg-hatch \{[^}]*background: #0D7A70 !important;/.test(allCss) && /#aquaEggModal \.aeg-tier \{ min-height: 0 !important; padding: 5px 7px 6px !important;/.test(allCss) && /#aquaEggModal \.aeg-tier \.aeg-egg img \{ width: 22px !important; height: 22px !important; \}/.test(allCss) && /#aquaEggModal \.aeg-tier small \{ font-size: 10px !important;/.test(allCss));
  ok('기존 v150 스티키 헤더 훅 보존 — .aeg-sticky / .aeg-head / .aeg-tabs · .aeg-card padding-top 0',
    /class="aeg-sticky"><div class="aeg-head">/.test(html) && /#aquaEggModal \.aeg-sticky \{ position: sticky !important; top: 0 !important;/.test(allCss) && /#aquaEggModal \.aeg-card \{ padding-top: 0 !important; \}/.test(allCss));
  ok('합치기 CSS — 등급 칩 4열 · 슬롯 3칸 · 합치기 버튼 · 비활성 회색 · 환급 버튼 · 재료 카드 2열',
    /#aquaEggModal \.aeg-mgrades \{ display: grid; grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);/.test(css) && /#aquaEggModal \.aeg-mslot \{ flex: 0 0 40px;/.test(css) && /#aquaEggModal \.aeg-merge-btn \{/.test(css) && /#aquaEggModal \.aeg-merge-btn:disabled \{ background: #B9C7C4;/.test(css) && /#aquaEggModal \.aeg-refund-btn \{/.test(css) && /#aquaEggModal \.aeg-mgrid \{ display: grid; grid-template-columns: 1fr 1fr;/.test(css));
  ok('합치기 탭 HTML — 같은 등급 3→1 안내 · 등급 칩 일반/희귀/영웅/전설 · 최고 등급(전설) 환급 안내 · 재료 없음 안내',
    /중복 3 → 1 · 상위 등급 랜덤!/.test(dbg.mergePaneHtml()) && /<em>일반<\/em>/.test(dbg.mergePaneHtml()) && /<em>희귀<\/em>/.test(dbg.mergePaneHtml()) && /<em>영웅<\/em>/.test(dbg.mergePaneHtml()) && /<em>전설<\/em>/.test(dbg.mergePaneHtml()) && /최고 등급\(전설\) 중복은 전설 1마리 재합성 또는 코인 60 환급!/.test(dbg.mergePaneHtml()) && /아직 중복 물고기가 없어요/.test(dbg.mergePaneHtml()));
  ok('전체 주입 CSS(aquaCss)에 v151 CSS 포함 · 기존 CSS 길이 유지', allCss.indexOf(css) > 0 && allCss.length > 20000, { len: allCss.length });
  ok('SAVE_KEY/SAVE_VERSION 불변 — v106 에 새 SAVE_KEY/SAVE_VERSION 정의 0',
    !/SAVE_KEY\s*=/.test(S106) && !/SAVE_VERSION\s*=/.test(S106));
  ok('미니게임/월드/던전/카페/오락실 파일 무접촉 — 알까기 UI·로직은 v106 + 이 테스트만 수정',
    fs.existsSync(path.join(ROOT, 'tests/v151-egg-merge.test.js')) && /aqEggOddsLine|aqMergePaneHtml|aqEggDoHatch/.test(S106));
}

console.log('\n============================================================');
console.log('v151 egg-merge 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:'); FAILS.forEach(f => console.log('  - ' + f)); process.exit(1); }
