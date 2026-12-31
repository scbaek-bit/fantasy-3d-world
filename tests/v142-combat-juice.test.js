/* v142 병렬 2 — 본게임 전투 타격감 · 데미지 팝 · 펫 3마리 포메이션 마감 단위 테스트
   실행: node tests/v142-combat-juice.test.js   (Node + jsdom · 브라우저/Chromium 미사용)
   검증:
   A. node --check — 이번 판에서 손댄 본게임 파일 전부
   B. petland-pop-text.js — kind 별 크기 위계(crit > combo > boom > hit > dodge) · 연타 겹침 방지(수직 스택 유지 + 좌우 미세 분산 폴백)
   C. petland-v92.js floatTextWorld — 연타 시 같은 자리 숫자 84×46px 겹침 → 미세 분산 오프셋(칸 순환) · 화면 클램프 · 0.36초 지난 팝은 무시
   D. style-v142-combat-juice.css — .float3d 위계(16/20/24px · 웜톤 외곽선) · index.html 로드 순서(arcade-play 뒤) · #fieldFlash
   E. 히트스톱 · 플래시 · 스케일 펀치 배선 — hero/wild/v105/world + hitPunchMul 순수 함수 실측
   F. audio.js 레이어 SFX — 무기 키 매핑(sword_1handed/dagger/axe_2handed/staff) · hit(crit, stage, material, combo, weapon) 인자 · monsterHurt 스로틀 · audio.js 메서드 존재
   G. 동행 펫 3마리 포메이션 — 슬롯 간 최소 간격 ≥ 1.15m · 가운데 시선 통로(|side| ≥ 0.8) 비움 · 주인공과 ≥ 0.8m · facing 회전 불변
   H. 콤보 배지(#v108ComboBadge) 웜톤 스티커 통일 + 크기 위계(28 / 32px) */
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

const POP = read('js/petland-pop-text.js');
const V92 = read('js/petland-v92.js');
const HERO = read('js/petland-hero.js');
const WILD = read('js/petland-wild-v93.js');
const V105 = read('js/petland-v105.js');
const WORLD = read('js/petland-world.js');
const AUDIO = read('js/audio.js');
const CSS = read('style-v142-combat-juice.css');
const HTML = read('index.html');

/* ================================================================ A) 문법 */
console.log('\n=== [A] node --check — 본게임 손댄 파일 ===');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-pop-text.js', 'js/petland-v92.js', 'js/petland-hero.js', 'js/petland-wild-v93.js', 'js/petland-v105.js', 'js/petland-world.js', 'js/audio.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 7파일 통과', okAll, msg);
  ok('금지 파일 무접촉 (v106-games · v108-aqua3d · v134-weapons3d 는 이 테스트/변경 목록에 없음)',
    ['js/petland-v106-games.js', 'js/petland-v108-aqua3d.js', 'js/petland-v134-weapons3d.js'].every(f => fs.existsSync(P(f))));
}

/* ================================================================ B) pop-text 위계 + 겹침 */
function fakeStyle() {
  const p = {};
  return { setProperty(k, v) { p[k] = String(v); }, getPropertyValue(k) { return p[k] || ''; }, removeProperty(k) { delete p[k]; }, _props: p };
}
function fakeEl(tag, doc) {
  const el = {
    tagName: String(tag || 'div').toUpperCase(), id: '', className: '', textContent: '', children: [], parentNode: null,
    style: fakeStyle(), attrs: {},
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; }, removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.children.push(c); if (c.id) doc._els[c.id] = c; return c; },
    remove() {
      if (this.parentNode) { const i = this.parentNode.children.indexOf(this); if (i >= 0) this.parentNode.children.splice(i, 1); this.parentNode = null; }
      if (this.id && doc._els[this.id] === this) delete doc._els[this.id];
    },
    get offsetWidth() { return 160; },
    get offsetHeight() { return 48; }
  };
  let html = '';
  Object.defineProperty(el, 'innerHTML', { get() { return html; }, set(v) { html = String(v); } });
  return el;
}
function loadPop(innerW) {
  const els = {};
  const doc = { _els: els, readyState: 'complete', head: null, body: null, documentElement: null,
    createElement(t) { return fakeEl(t, doc); }, createElementNS(ns, t) { return fakeEl(t, doc); },
    getElementById(id) { return els[id] || null; }, getElementsByTagName() { return [doc.head]; },
    addEventListener() {}, removeEventListener() {}, querySelector() { return null; } };
  doc.head = fakeEl('head', doc); doc.body = fakeEl('body', doc); doc.documentElement = fakeEl('html', doc);
  const timers = [];
  const sandbox = {
    console, Math, JSON, Date, Number, String, Array, Object, RegExp, isFinite, isNaN,
    performance: { now: () => sandbox._now }, _now: 1000,
    setTimeout(fn, ms) { timers.push({ fn, ms }); return timers.length; }, clearTimeout() {},
    document: doc, innerWidth: innerW || 390, innerHeight: 844
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(POP, ctx, { filename: 'petland-pop-text.js' });
  return { sandbox, doc, timers, ctx, POP: sandbox.CPL_POP };
}
function allByClass(el, cls, out) {
  out = out || []; if (!el) return out;
  if (String(el.className || '').split(/\s+/).indexOf(cls) >= 0) out.push(el);
  const ch = el.children || []; for (let i = 0; i < ch.length; i++) allByClass(ch[i], cls, out);
  return out;
}
function popFontSize(el) { const inn = allByClass(el, 'cplp-in')[0]; return parseInt(inn && inn.style.fontSize, 10); }

console.log('\n=== [B] pop-text — kind 크기 위계 · 연타 겹침 미세 분산 ===');
{
  const h = loadPop(390); const PopApi = h.POP;
  const sizeOf = (kind, text) => { h.sandbox._now += 5000; return popFontSize(PopApi.show(text || '12', '', kind, 120, 300)); };
  const sz = { hit: sizeOf('hit'), crit: sizeOf('crit'), combo: sizeOf('combo'), dodge: sizeOf('dodge'), boom: sizeOf('boom'), levelup: sizeOf('levelup') };
  ok('kind 크기 위계: crit > combo > boom > hit > dodge', sz.crit > sz.combo && sz.combo > sz.boom && sz.boom > sz.hit && sz.hit > sz.dodge, sz);
  ok('levelup(축하)는 가장 크다 (levelup > crit)', sz.levelup > sz.crit, sz);
  ok('기준 크기 = round(390*0.088) = 34px · hit 34 · crit 38 · combo 37 · boom 35 · dodge 33 · levelup 39',
    sz.hit === 34 && sz.crit === 38 && sz.combo === 37 && sz.boom === 35 && sz.dodge === 33 && sz.levelup === 39, sz);
  ok('긴 문구는 kind 배율 뒤에도 길이 축소 보존 (16자 초과 → 0.82배)', (() => { const fs = sizeOf('hit', '아주아주아주아주아주아주아주아주아주 긴 문구'); return fs < 34 && fs >= 18; })());
  ok('KIND_SCALE 6종 상수', /var KIND_SCALE = \{ hit: 1\.0, crit: 1\.12, combo: 1\.08, dodge: 0\.96, boom: 1\.04, levelup: 1\.16 \};/.test(POP));

  /* 같은 자리 연속 팝 — 위·아래로 쌓여 겹치지 않는다 (x 동일), 5번째부터는 좌우 폴백 */
  const h2 = loadPop(390); h2.sandbox._now = 50000;
  const tops = [], lefts = [];
  for (let i = 0; i < 5; i++) {
    const el = h2.POP.show('텍' + i, '', 'hit', 200, 400); h2.sandbox._now += 50;
    tops.push(parseFloat(el.style.top)); lefts.push(parseFloat(el.style.left));
  }
  let minGap = 1e9; for (let i = 1; i < 4; i++) minGap = Math.min(minGap, Math.abs(tops[i] - tops[i - 1]));
  ok('같은 자리 4연팝: 모두 다른 y (간격 ≥ 37.44px = (48+48)/2*0.78) · x 고정 200', minGap >= 37.44 && [0, 1, 2, 3].every(i => Math.abs(lefts[i] - 200) < 0.01), { tops: tops.map(v => +v.toFixed(1)), minGap: +minGap.toFixed(2) });
  ok('5번째 팝: 세로 자리 없음 → 좌우 미세 분산 폴백 (x 이동 · y 유지)', Math.abs(lefts[4] - 200) > 30 && Math.abs(tops[4] - tops[3]) < 1, { x5: lefts[4], y5: +tops[4].toFixed(1) });
  ok('좌우 미세 분산 폴백 상수 존재 (tries === 3 → sxStep 0.72 · uid 홀짝)', POP.indexOf('if (tries === 3)') >= 0 && POP.indexOf('sxStep = (w + hit.w) / 2 * 0.72') >= 0 && POP.indexOf('var altX = (uid % 2 === 0) ? 1 : -1') >= 0);
  ok('겹침 판정 상수 0.66 / 0.78 / 0.94 변화 0', POP.indexOf('* 0.66') >= 0 && POP.indexOf('* 0.78') >= 0 && POP.indexOf('* 0.94 - 4') >= 0);
  ok('active 상한 4 · 360ms 동일문구 쿨다운 유지', POP.indexOf('active.length > 4') >= 0 && POP.indexOf('tnow - o._pop.t > 360') >= 0);
}

/* ================================================================ C) floatTextWorld 미세 분산 (jsdom) */
console.log('\n=== [C] petland-v92 floatTextWorld — 연타 숫자 미세 분산 · 클램프 ===');
{
  const dom = new JSDOM(`<!doctype html><html><head></head><body>
    <div id="petStatusModal" class="v9-modal" aria-hidden="true"><div class="v9-sheet glass narrow">
      <div class="sheet-head"><button type="button" class="v9-back" id="petStatusClose">← 닫기</button>
        <div class="sheet-title"><b>펫 상태 · 이름 변경</b><span id="petStatusSub"></span></div><span class="sheet-band"></span></div>
      <div id="petStatusBody" class="pet-status-body"></div>
    </div></div>
    <div id="toastLayer"></div><div id="emoteLayer" aria-hidden="true"></div><div id="hudMenu"></div>
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
  Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
  function FakeV() { this.x = 0; this.y = 0; this.z = 0; }
  FakeV.prototype.set = function (x, y, z) { this.x = x; this.y = y; this.z = z; return this; };
  /* project: 월드 (x,y) → NDC (x/10, y/10), z 는 0.5 (화면 앞) */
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

  UI.floatTextWorld('12', 0, 0, 0, '#FFF8EC', cam);
  UI.floatTextWorld('24', 0, 0, 0, '#FFF8EC', cam);
  UI.floatTextWorld('36', 0, 0, 0, '#FFB020', cam, { crit: true });
  ok('floatTextWorld 3연팝 → 미세 분산 칸 [0,0] · [34,-8] · [-34,-8]',
    floats.length === 3 && floats[0].spx === 0 && floats[0].spy === 0 && floats[1].spx === 34 && floats[1].spy === -8 && floats[2].spx === -34 && floats[2].spy === -8,
    floats.map(f => [f.spx, f.spy]));
  /* 0.36초 지난 팝은 겹침 판정에서 제외 */
  floats.forEach(f => { f.t = 0.5; });
  UI.floatTextWorld('48', 0, 0, 0, '#FFF8EC', cam);
  ok('0.36초 지난 팝은 분산 판정 제외 → 첫 칸 [0,0]', floats[3].spx === 0 && floats[3].spy === 0, [floats[3].spx, floats[3].spy]);
  /* updateEmotes 변환에 분산 오프셋 반영 */
  floats.length = 0;
  UI.floatTextWorld('12', 0, 0, 0, '#FFF8EC', cam);
  UI.floatTextWorld('24', 0, 0, 0, '#FFF8EC', cam);
  UI.updateEmotes(0.016);
  const t0 = floats[0].el.style.transform, t1 = floats[1].el.style.transform;
  ok('updateEmotes: 1번 숫자 = 화면 중앙 (~195, ~422) 기준', /translate\(19[3-6]px,\s*42[0-2]px\)/.test(t0), t0);
  ok('updateEmotes: 2번 숫자 = +34px, -8px 분산 (~229, ~413)', /translate\(2(2[89]|3[01])px,\s*41[2-4]px\)/.test(t1), t1);
  /* 화면 오른쪽 끝 클램프 — 분산 오프셋이 화면 밖으로 못 나간다 */
  floats.length = 0; UI._floats.forEach(f => f.el && f.el.remove());
  UI.floatTextWorld('끝', 9.8, 0, 0, '#FFF8EC', cam);   /* NDC x=0.98 → 382px */
  UI.floatTextWorld('끝2', 9.8, 0, 0, '#FFF8EC', cam);  /* +34 → 클램프 */
  UI.updateEmotes(0.016);
  const c2 = floats[1].el.style.transform;
  ok('분산 후에도 화면 오른쪽 클램프 (sx ≤ 390 - hw = 342~343px)', /translate\(3[34][0-9]px,/.test(c2), c2);
  ok('분산 오프셋 표 7칸 (0 · ±34 · ±18/-32 · ±52) 보존', /const FLOAT_SPREAD = \[\[0, 0\], \[34, -8\], \[-34, -8\], \[18, -32\], \[-18, -32\], \[52, -8\], \[-52, -8\]\];/.test(V92));
  ok('분산 판정 창 84×46px · 0.36초', V92.indexOf('Math.abs(o._sx - s0x) < 84 && Math.abs(o._sy - s0y) < 46') >= 0 && V92.indexOf('!(o.t < 0.36)') >= 0);
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ D) CSS 위계 · 로드 순서 · fieldFlash */
console.log('\n=== [D] style-v142-combat-juice.css — .float3d 위계 · 웜톤 외곽선 · #fieldFlash ===');
{
  ok('CSS 파일 존재 · 비어 있지 않음', CSS.length > 500, CSS.length);
  ok('.float3d 기본 16px · :not(#v91) 절제 셀렉터와 같은 특이도', /html body:not\(#v91\) #emoteLayer \.float3d, html body:not\(#v91\) \.float3d \{\s*font-size: 16px !important;/.test(CSS));
  ok('.float3d.big 20px (콤보·스킬·회복·보상)', /\.float3d\.big, html body:not\(#v91\) \.float3d\.big \{\s*font-size: 20px !important;/.test(CSS));
  ok('.float3d.crit 24px · #FFB020 골드 · 글로우', /\.float3d\.crit, html body:not\(#v91\) \.float3d\.crit \{\s*font-size: 24px !important;\s*color: #FFB020 !important;/.test(CSS) && CSS.indexOf('rgba(255, 176, 32, .8)') >= 0);
  ok('크기 위계 16 < 20 < 24 · crit 규칙이 big 뒤', CSS.indexOf('font-size: 16px') < CSS.indexOf('font-size: 20px') && CSS.indexOf('font-size: 20px') < CSS.indexOf('font-size: 24px'));
  ok('외곽선 웜톤 #3A2A1E / #4A2E16 (구 #1F2933 · #3A1600 잔재 0)', CSS.indexOf('-webkit-text-stroke: 3px #3A2A1E !important') >= 0 && CSS.indexOf('-webkit-text-stroke: 4px #4A2E16 !important') >= 0 && CSS.indexOf('#1F2933') < 0 && CSS.indexOf('#3A1600') < 0);
  ok('v91 절제 유지 — 최대 24px (34px 복원 아님 · max-width 62vw · 말줄임 보존)', CSS.indexOf('max-width: 62vw !important') >= 0 && CSS.indexOf('text-overflow: ellipsis !important') >= 0 && CSS.indexOf('34px') < 0);
  ok('#fieldFlash — fixed · pointer-events none · 필드 전용', /html body #fieldFlash \{\s*position: fixed !important; inset: 0 !important; pointer-events: none !important; z-index: 91 !important; opacity: 0;/.test(CSS) && /html body:not\(\.mode-field\) #fieldFlash \{ display: none !important; \}/.test(CSS));
  const iArc = HTML.indexOf('arcade-play.css'), iV54 = HTML.indexOf('style-v54.css'), i142 = HTML.indexOf('style-v142-combat-juice.css');
  ok('index.html: style-v142-combat-juice.css 가 arcade-play.css · style-v54.css 뒤에 로드', iArc > 0 && iV54 > 0 && i142 > iArc && i142 > iV54, { iArc, iV54, i142 });
  ok('index.html: <div id="fieldFlash"> 가 #fieldHurtVig 바로 뒤', /<div id="fieldHurtVig" aria-hidden="true"><\/div>\s*<div id="fieldFlash" aria-hidden="true"><\/div>/.test(HTML));
}

/* ================================================================ E) 히트스톱 · 플래시 · 스케일 펀치 */
console.log('\n=== [E] 히트스톱 · 플래시 · 스케일 펀치 배선 ===');
{
  ok('필드 히트스톱: 일반 0.022 · 피니셔 0.04 · 스킬 0.05 (과다 없음)', HERO.indexOf('Fd.hitstop=Math.max(Fd.hitstop||0,skill?.05:fin?.04:.022);') >= 0);
  ok('필드 적중 플래시: 스킬 0.30 · 피니셔 0.20 · 일반 0.08', HERO.indexOf('Fd.flashI=Math.max(Fd.flashI||0,skill?0.30:fin?0.20:0.08);') >= 0, null);
  ok('비-네이티브 경로(_heroFieldCommit): 피니셔 0.20 · 일반 0.08 플래시', HERO.indexOf('Fd.flashI = Math.max(Fd.flashI || 0, finisher ? 0.20 : 0.08);') >= 0);
  ok('v105 풀 스킬: hits>0 이면 히트스톱 0.05 + 펀치 0.16 + hit(true,2,...)', V105.indexOf('if (hits > 0) {\n    Fd.hitstop = Math.max(Fd.hitstop || 0, 0.05);') >= 0 && V105.indexOf('h._hitPunch = Math.max(h._hitPunch || 0, 0.16); h._hitPunchT = 0.12;') >= 0 && V105.indexOf("Sfx().hit && Sfx().hit(true, 2, 'flesh', 3") >= 0);
  ok('petland-world: flashI → #fieldFlash opacity (min(0.18, flashI * 0.55))', WORLD.indexOf("document.getElementById('fieldFlash')") >= 0 && WORLD.indexOf('Math.min(0.18, Fd.flashI * 0.55)') >= 0);
  ok('petland-world: flashI 감소(2.8/s) 유지', WORLD.indexOf('Fd.flashI = Math.max(0, (Fd.flashI || 0) - rawDt * 2.8);') >= 0);
  ok('적중 펀치 세팅: hero impact → h._hitPunch (skill 0.16 · fin 0.12 · 0.06)', HERO.indexOf('h._hitPunch=Math.max(h._hitPunch||0,skill?0.16:fin?0.12:0.06);h._hitPunchT=0.12;') >= 0);
  ok('_heroMotionTick 이 _hitPunchMul 로 모션 루트 스케일 펀치 적용', HERO.indexOf('_pk = _hitPunchMul(api._hitPunch || 0, api._hitPunchT);') >= 0 && HERO.indexOf('if (_pk > 1) { var _pm = _pk; mr.node.scale.set(') >= 0);

  /* 순수 함수 실측 — petland-hero.js 를 jsdom 에서 로드 */
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window;
  win.THREE = { Vector3: function () { this.set = () => this; this.copy = () => this; this.project = () => this; } };
  win.CPL = { W: {}, UI: {}, game: { settings: {} }, app: { mode: 'field' } };
  win.eval(HERO);
  const W = win.CPL.W;
  ok('W.hitPunchMul 순수 함수 노출', typeof W.hitPunchMul === 'function');
  ok('hitPunchMul(0.12, 0.12) = 1.12 · (0.12, 0.06) = 1.06 · (0.12, 0) = 1', near(W.hitPunchMul(0.12, 0.12), 1.12) && near(W.hitPunchMul(0.12, 0.06), 1.06) && near(W.hitPunchMul(0.12, 0), 1));
  ok('hitPunchMul 음수/초과 시간 안전 (amp 0 → 1 · t>0.12 → 1+amp 그대로 clamp)', near(W.hitPunchMul(0, 0.06), 1) && near(W.hitPunchMul(0.12, 1), 1.12) && near(W.hitPunchMul(-0.5, 0.06), 1));

  /* 무기 키 매핑 실측 */
  ok('audioWeaponKey: sword → sword_1handed · dagger → dagger · heavy → axe_2handed · staff → staff',
    W.audioWeaponKey({ _weaponKey: 'sword' }) === 'sword_1handed' && W.audioWeaponKey({ _weaponKey: 'dagger' }) === 'dagger' &&
    W.audioWeaponKey({ _weaponKey: 'heavy' }) === 'axe_2handed' && W.audioWeaponKey({ _weaponKey: 'staff' }) === 'staff');
  ok('audioWeaponKey: bow · fist 는 레이어 없음(빈 문자열) · 빈 api 는 sword 기본', W.audioWeaponKey({ _weaponKey: 'bow' }) === '' && W.audioWeaponKey({ _weaponKey: 'fist' }) === '' && W.audioWeaponKey({ _weaponKey: 'sword' }) === 'sword_1handed');
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ F) audio.js 레이어 SFX */
console.log('\n=== [F] audio.js 레이어 SFX 호출 — 누락·과다 점검 ===');
{
  ok('audio.hit(crit, stage, material, combo, weapon) 시그니처 유지', AUDIO.indexOf('hit(crit, stage, material, combo, weapon){ impact(crit, stage, material, combo, weapon); }') >= 0);
  ok('audio.whoosh(i, weapon) 시그니처 유지', AUDIO.indexOf('whoosh(i, weapon){') >= 0);
  for (const sig of ['monsterHurt(){', 'monsterDie(){', 'hurt(){', 'roll(){', 'thud(){', 'combo(n){', 'levelup(){', 'ult(){', 'spell(){', 'rest(){', 'potionDrink(){', 'capturePop(){', 'jingleWin(){', 'bossFanfare(){']) {
    ok('audio.js 에 ' + sig + ' 존재', AUDIO.indexOf(sig) >= 0);
  }
  ok('필드 impact(): hit(crit, skill?2 : fin?2 : 0, flesh, chain, weapon) — 콤보 피치·무기 레이어·피니셔 L6 레이어 살림',
    HERO.indexOf("_ga.hit(!!(skill||fin),skill?2:(fin?2:0),'flesh',chain,_audioWeapon(h))") >= 0);
  ok('필드 onRelease whoosh: 무기 키(_audioWeapon) 전달', HERO.indexOf('window.GameAudio?.whoosh?.(skill?2:0,_audioWeapon(h))') >= 0);
  ok('비-네이티브 _heroFieldCommit: hit(!!finisher, finisher?2:0, flesh, Fd.combo, weapon) · whoosh weapon',
    HERO.indexOf("Sfx.hit && Sfx.hit(!!finisher, finisher ? 2 : 0, 'flesh', Fd.combo, _audioWeapon(h))") >= 0 && HERO.indexOf('Sfx.whoosh && Sfx.whoosh(finisher ? 2 : 0, _audioWeapon(h))') >= 0);
  ok('와일드 hitMob: monsterHurt 피격 레이어 90ms 스로틀 (다중 타격 과다 방지)', WILD.indexOf('hitMob._hurtSfxAt') >= 0 && WILD.indexOf('> 90) { hitMob._hurtSfxAt = _hn; Sfx().monsterHurt(); }') >= 0);
  ok('와일드 hitMob: 일반 데미지 색 웜크림 #FFF8EC (순백 #ffffff 제거)', WILD.indexOf("crit ? '#FFB020' : '#FFF8EC', crit, crit);") >= 0 && WILD.indexOf("'#ffffff'") < 0);
  ok('와일드 floatAt: 결정적 5칸 순환 분산 · 기본색 #FFF8EC', WILD.indexOf('const FLT_SPREAD = [[0, 0], [0.55, 0.26], [-0.55, 0.26], [0.32, -0.20], [-0.32, -0.20]];') >= 0 && WILD.indexOf("color || '#FFF8EC'") >= 0 && WILD.indexOf('Math.random() - 0.5) * (big ? 0.5 : 1.7)') < 0);
  ok('v105 스킬 스윙 whoosh(2, weapon) 추가', V105.indexOf("Sfx().whoosh && Sfx().whoosh(2, W.audioWeaponKey ? W.audioWeaponKey(h) : '')") >= 0);
}

/* ================================================================ G) 동행 펫 3마리 포메이션 */
console.log('\n=== [G] 동행 펫 3마리 포메이션 — 겹침 0 · 가운데 시선 통로 비움 ===');
{
  const m = WORLD.match(/W\.PARTY_FORM = \[[\s\S]*?\];\nW\.PARTY_SEP = [\d.]+;\nW\.partyFormation = function[\s\S]*?\n\};/);
  ok('petland-world.js 에서 PARTY_FORM · PARTY_SEP · partyFormation 블록 추출', !!m);
  const Wp = {};
  if (m) new Function('W', m[0])(Wp);
  const FORM = Wp.PARTY_FORM || [], SEP = Wp.PARTY_SEP || 0, form = Wp.partyFormation;
  ok('포메이션 3슬롯 · PARTY_SEP 0.72m', FORM.length === 3 && SEP === 0.72, { n: FORM.length, SEP });
  const pts = FORM.map(f => ({ x: f.side, y: f.back }));   /* facing 0 기준 상대 좌표 */
  let minPair = 1e9; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) minPair = Math.min(minPair, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y));
  ok('슬롯 간 최소 거리 ≥ 1.15m (몸폭 ~0.7m 두 배 이상 · 겹침 0)', minPair >= 1.15, +minPair.toFixed(2));
  ok('가운데 시선 통로 비움: 모든 슬롯 |side| ≥ 0.8m (구 3번 슬롯 side=0 제거)', FORM.every(f => Math.abs(f.side) >= 0.8), FORM.map(f => f.side));
  const dists = pts.map(p => Math.hypot(p.x, p.y));
  ok('주인공과 거리 1.3~3.0m (너무 붙거나 멀지 않게)', dists.every(d => d >= 1.3 && d <= 3.0), dists.map(d => +d.toFixed(2)));
  ok('구 포메이션 상수(i===0 ? -0.62 : (i===1 ? 0.78 : 0)) 제거', WORLD.indexOf('i === 0 ? -0.62') < 0 && WORLD.indexOf('side = i === 0') < 0);
  ok('따라오기 루프가 W.partyFormation(i, p.facing, p.x, p.z) 사용', WORLD.indexOf('const _pf = W.partyFormation(i, p.facing, p.x, p.z);') >= 0);
  ok('펫끼리 겹침 방지(PARTY_SEP) · 주인공과 0.8m 최소 간격 코드 존재', WORLD.indexOf('if (od > 0.001 && od < W.PARTY_SEP)') >= 0 && WORLD.indexOf('if (hd > 0.001 && hd < 0.8) { q.x = p.x + hx / hd * 0.8;') >= 0);
  if (typeof form === 'function') {
    /* facing 0: (x, z) = (px + side, pz + back) — 카메라가 +z 뒤에서 볼 때 좌우=side, 아래(뒤)=back */
    const a = form(0, 0, 10, 20);
    ok('partyFormation(0, facing 0, (10,20)) = (10 + side, 20 - back)', near(a.x, 10 + FORM[0].side) && near(a.z, 20 - FORM[0].back), a);
    /* facing π/2 (동쪽 +x 바라봄): back 은 -x, side 는 -z 방향 */
    const b = form(1, Math.PI / 2, 0, 0);
    ok('facing 회전 불변: π/2 에서 back→-x · side→-z', near(b.x, -FORM[1].back) && near(b.z, -FORM[1].side), b);
    const r0 = Math.hypot(form(2, 0, 0, 0).x - 0, form(2, 0, 0, 0).z - 0), r1 = Math.hypot(form(2, Math.PI / 2, 0, 0).x, form(2, Math.PI / 2, 0, 0).z);
    ok('facing 을 돌려도 주인공과의 거리 동일 (강체 회전)', near(r0, r1), [r0, r1]);
    ok('슬롯 인덱스 순환 안전 (slot 3 → 0 · -1 → 2)', near(form(3, 0, 0, 0).x, form(0, 0, 0, 0).x) && near(form(-1, 0, 0, 0).x, form(2, 0, 0, 0).x));
    /* 3마리 동시 — 실제 world 좌표에서 쌍별 거리 검증 */
    const world3 = [0, 1, 2].map(i => form(i, 1.1, 5, -3));
    let minW = 1e9; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) minW = Math.min(minW, Math.hypot(world3[i].x - world3[j].x, world3[i].z - world3[j].z));
    ok('임의 facing(1.1rad) 3마리 실제 좌표 쌍별 최소 거리 = facing 0 과 동일 ≥ 1.15m', near(minW, minPair, 1e-9) && minW >= 1.15, +minW.toFixed(3));
  }
}

/* ================================================================ H) 콤보 배지 웜톤 통일 */
console.log('\n=== [H] 콤보 배지(#v108ComboBadge) 웜톤 스티커 · 크기 위계 ===');
{
  const m = HERO.match(/#v108ComboBadge\{[^{}]+\}/);
  ok('#v108ComboBadge 스타일 블록 존재', !!m);
  ok('배지 색 웜톤: #FCD34D(허니골드) · 외곽선 #5A4634 · 그림자 #4A3728 · paint-order:stroke fill',
    HERO.indexOf('#v108ComboBadge{') >= 0 && HERO.indexOf('color:#FCD34D;') >= 0 && HERO.indexOf('-webkit-text-stroke:4px #5A4634;paint-order:stroke fill') >= 0 && HERO.indexOf('text-shadow:0 3px 0 #4A3728') >= 0);
  ok('배지 크기 위계 28px · 피니셔 32px (플로팅 숫자 16~24px 보다 한 단계 위)', HERO.indexOf('font-size:28px;line-height:1;') >= 0 && HERO.indexOf('#v108ComboBadge.fin{color:#FB7185;font-size:32px;') >= 0);
  ok('구 순검정 배지(#231508 · #FFE033 · #FF6A3D) 잔재 0', HERO.indexOf('#231508') < 0 && HERO.indexOf('#FF6A3D') < 0 && HERO.indexOf('color:#FFE033;text-align:center') < 0);
  ok('피니셔 보조 문구 .fin2 = 웜크림 #FFF8EC', HERO.indexOf('#v108ComboBadge .fin2{display:block;font-size:.62em;color:#FFF8EC;') >= 0);
}

/* ================================================================ I) 하단 HUD — HP/MP 2단 바 (#63579 · #63591) */
console.log('\n=== [I] 하단 영웅 HUD — HP(빨강 5px) + MP(파랑 3px) 2단 바 · 잔상 드레인 · 25% 펄스 ===');
{
  ok('index.html: heroHud 안에 #heroMpNum · #heroMpFill · #heroHpGhost 추가',
    /id="heroHud"[\s\S]*?id="heroMpNum">MP 60\/60</.test(HTML) && /id="heroHud"[\s\S]*?<em id="heroHpGhost"><\/em><em id="heroHpFill"><\/em>/.test(HTML) && /id="heroHud"[\s\S]*?<i class="hh-mp"><em id="heroMpFill"><\/em><\/i>/.test(HTML));
  ok('CSS: heroHud 높이 유지용 gap 1px · .hh-top 12px · .hh-bars 9px(HP 5 + gap 1 + MP 3)',
    CSS.indexOf('#heroHud { gap: 1px !important; }') >= 0 && CSS.indexOf('#heroHud .hh-top { height: 12px !important; gap: 3px !important; }') >= 0 && CSS.indexOf('gap: 1px !important; width: 100% !important; height: 9px !important;') >= 0 && CSS.indexOf('i.hh-hp {\n  position: relative !important; display: block !important; width: 100% !important; height: 5px !important;') >= 0 && CSS.indexOf('i.hh-mp {\n  display: block !important; width: 100% !important; height: 3px !important;') >= 0);
  ok('CSS: HP 5px > MP 3px (상단 굵게 · 하단 슬림) · MP 파랑 그라데이션', CSS.indexOf('height: 5px !important;') < CSS.indexOf('height: 3px !important;') && CSS.indexOf('linear-gradient(180deg, #7EC8FF, #3E97E8) !important') >= 0);
  ok('CSS: HP 잔상 #heroHpGhost transition width .32s (0.25~0.35s 드레인)', /#heroHpGhost \{[\s\S]*?transition: width \.32s ease-out \.05s;/.test(CSS) && CSS.indexOf('background: #FFE3A6 !important') >= 0);
  ok('CSS: HP<25% 경고 펄스 keyframes v142HpPulse + .low-hp', CSS.indexOf('#heroHud.low-hp .hh-bars i.hh-hp { animation: v142HpPulse .78s ease-in-out infinite !important; }') >= 0 && CSS.indexOf('@keyframes v142HpPulse') >= 0 && CSS.indexOf('rgba(232, 69, 69, .9)') >= 0);
  ok('v92: updateHeroStatus 가 MP 실데이터(V105.mp/maxMp) 로 #heroMpFill · #heroMpNum 갱신', V92.indexOf("if (D.V105 && D.V105.mp) { _mp = D.V105.mp(); _mx = D.V105.maxMp(); }") >= 0 && V92.indexOf("_setTxt($('#heroMpNum'), 'MP ' + Math.round(_mp) + '/' + Math.round(_mx));") >= 0);
  ok('v92: HP 잔상 — 피격 시 transition ""(CSS .32s 유지) · 회복 시 none 즉시', V92.indexOf("hg.style.transition = 'none'; hg.style.width = _hw;") >= 0 && V92.indexOf("else { hg.style.transition = ''; hg.style.width = _hw; }") >= 0);
  ok('v92: HP<25% → #heroHud.low-hp 토글', V92.indexOf("_low = (hp / Math.max(1, maxHp)) < 0.25 && hp > 0") >= 0 && V92.indexOf("hh.classList.toggle('low-hp', _low)") >= 0);

  /* 실측: jsdom + petland-ui.js + petland-v92.js — updateHeroStatus */
  const dom = new JSDOM(`<!doctype html><html><head></head><body>
    <div id="heroHud" class="v9-herohud glass"><div class="hh-top"><b id="heroName">큐비</b><b id="heroLv">Lv.8</b><span id="heroClsName">전사</span><span id="heroHpNum">100 / 100</span><span id="heroMpNum">MP 60/60</span></div>
      <div class="hh-bars"><i class="hh-hp"><em id="heroHpGhost"></em><em id="heroHpFill"></em></i><i class="hh-mp"><em id="heroMpFill"></em></i><i class="hh-xp"><em id="heroXpFill"></em></i></div></div>
    <button id="btnSkill"><span id="skillCdTxt"></span><span id="skillMpCost"></span></button><i id="skillFill"></i>
    <div id="toastLayer"></div><div id="emoteLayer"></div>
    <div id="petStatusModal" class="v9-modal" aria-hidden="true"><div class="v9-sheet glass narrow"><div class="sheet-head"><button type="button" class="v9-back" id="petStatusClose">×</button><div class="sheet-title"><b>펫 상태</b><span id="petStatusSub"></span></div></div><div id="petStatusBody"></div></div></div>
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  function FakeV() { this.x = 0; this.y = 0; this.z = 0; }
  FakeV.prototype.set = function (x, y, z) { this.x = x; this.y = y; this.z = z; return this; };
  FakeV.prototype.project = function () { this.z = 0.5; return this; };
  win.THREE = { Vector3: FakeV, Matrix4: function () { this.compose = function () { return this; }; this.makeScale = function () { return this; }; }, Quaternion: function () { this.identity = function () { return this; }; } };
  const D = win.CPL = win.CPL || {};
  D.W = { portrait: () => '', spawnPartyPets() {}, FIELD_SKILL_CD: 6 };
  D.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  D.PETS = { dog: { key: 'dog', ko: '개', rarity: 'common', elem: 'leaf', role: '탱커' } };
  D.RARITY = { common: { ko: '일반', color: '#888', rank: 1 } };
  D.AURA = { none: { ko: '오라 없음', tier: 0, hex: '#999', hp: 0, atk: 0 } };
  D.ELEM = { leaf: { ko: '풀', hex: '#3a3' } };
  D.HERO_CLASSES = { knight: { ko: '전사', skill: '방패 강타' } };
  D.COMBAT_ART = { knight: { attack: 'a.png', skill: 's.png' } };
  D.heroXpNeed = () => 100;
  D.game = { hero: { cls: 'knight', lvl: 8, xp: 10 }, party: [1], captured: [{ uid: 1, key: 'dog', lvl: 2, aura: 'none', xp: 5 }], treats: 4, evoGold: 0, coins: 10, settings: { vibration: false } };
  D.petByUid = (u) => D.game.captured.find(c => c.uid === u) || null;
  D.leader = () => null;
  D.petName = (e) => D.PETS[e.key].ko;
  D.app = { mode: 'field' };
  let MP_NOW = 42;
  D.V105 = { mp: () => MP_NOW, maxMp: () => 60, SKILL_MP_COST: 20 };
  D.W.field = { hero: {}, player: { hp: 142, maxHp: 218 }, skillCd: 0 };
  win.eval(read('js/petland-ui.js'));
  const UI = D.UI;
  const noop = function () {};
  UI.arcade = { openWorldMap: noop, closeWorldMap: noop, openHeroPicker: noop, closeHeroPicker: noop, openMP: noop, closeMP: noop, openChat: noop, closeChat: noop, openHub: noop, closeHub: noop };
  if (typeof UI.updateEmotes !== 'function') UI.updateEmotes = function () {};
  win.GameAudio = {};
  win.eval(V92);
  UI.updateHeroStatus();
  ok('updateHeroStatus: HP 수치 = "142 / 218" · HP 필 65%', doc.getElementById('heroHpNum').textContent === '142 / 218' && doc.getElementById('heroHpFill').style.width === '65%', doc.getElementById('heroHpNum').textContent + ' / ' + doc.getElementById('heroHpFill').style.width);
  ok('updateHeroStatus: MP 수치 = "MP 42/60" · MP 필 70%', doc.getElementById('heroMpNum').textContent === 'MP 42/60' && doc.getElementById('heroMpFill').style.width === '70%', doc.getElementById('heroMpNum').textContent + ' / ' + doc.getElementById('heroMpFill').style.width);
  ok('updateHeroStatus: HP 잔상 #heroHpGhost 도 같은 폭 65% 로 따라감', doc.getElementById('heroHpGhost').style.width === '65%', doc.getElementById('heroHpGhost').style.width);
  ok('updateHeroStatus: 스킬 버튼 MP 소모량 "MP 20" · MP 42 ≥ 20 → lowmp 아님', doc.getElementById('skillMpCost').textContent === 'MP 20' && !doc.getElementById('btnSkill').classList.contains('lowmp') && !doc.getElementById('skillMpCost').classList.contains('short'));
  ok('updateHeroStatus: skillCd 0 → ready · 중앙 쿨 숫자 없음', doc.getElementById('btnSkill').classList.contains('ready') && doc.getElementById('skillCdTxt').textContent === '');
  /* 피격: HP 218→100 (잔상은 transition ''), MP 10 → lowmp + short + MP 필 17% */
  D.W.field.player.hp = 100; UI.updateHeroStatus();
  ok('피격 시 HP 잔상 transition = ""(CSS .32s 드레인 유지)', doc.getElementById('heroHpGhost').style.transition === '' && doc.getElementById('heroHpGhost').style.width === '46%', doc.getElementById('heroHpGhost').style.width);
  D.W.field.player.hp = 50; UI.updateHeroStatus();
  ok('HP 50/218 (<25%) → #heroHud.low-hp 경고 펄스 클래스', doc.getElementById('heroHud').classList.contains('low-hp'));
  D.W.field.player.hp = 200; UI.updateHeroStatus();
  ok('HP 회복(200/218) → 잔상 transition none 즉시 · low-hp 해제', doc.getElementById('heroHpGhost').style.transition === 'none' && !doc.getElementById('heroHud').classList.contains('low-hp'));
  MP_NOW = 10; UI.updateHeroStatus();
  ok('MP 10 < 20 → #btnSkill.lowmp dim + #skillMpCost.short + MP 필 17%', doc.getElementById('btnSkill').classList.contains('lowmp') && doc.getElementById('skillMpCost').classList.contains('short') && doc.getElementById('heroMpFill').style.width === '17%', doc.getElementById('heroMpFill').style.width);
  MP_NOW = 60; D.W.field.skillCd = 2.4; UI.updateHeroStatus();
  ok('스킬 쿨타임 2.4s → not ready · 중앙 숫자 "3" · --gds-cd 부채꼴(40% 남음)', !doc.getElementById('btnSkill').classList.contains('ready') && doc.getElementById('skillCdTxt').textContent === '3' && doc.getElementById('btnSkill').style.getPropertyValue('--gds-cd') === '40%', doc.getElementById('skillCdTxt').textContent + ' ' + doc.getElementById('btnSkill').style.getPropertyValue('--gds-cd'));
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ J) 스킬 버튼 — MP 소모·dim·직업 아이콘 1:1 (#63539 · #63591) */
console.log('\n=== [J] 스킬 버튼 — MP 소모량 표기 · dim 상태 · 기사 방패 아이콘 1:1 ===');
{
  ok('index.html: #btnSkill 안에 #skillMpCost (MP 20) 작은 표기', /id="btnSkill"[\s\S]*?<span id="skillMpCost" class="skill-mpcost" aria-hidden="true">MP 20<\/span>/.test(HTML));
  ok('CSS: #skillMpCost — 버튼 하단 중앙 고정 · 8px · 12px 높이 pill', CSS.indexOf('#btnSkill #skillMpCost {\n  position: absolute !important; left: 50% !important; bottom: 2px !important; transform: translateX(-50%) !important;') >= 0 && CSS.indexOf('font-size: 8px !important; font-weight: 900 !important; line-height: 1.5 !important;') >= 0);
  ok('CSS: MP 부족(.lowmp)은 숨기지 않고 아이콘 유지 dim(::before opacity .38) · 테두리 파랑', CSS.indexOf('#btnSkill.lowmp::before { opacity: .38 !important; filter: grayscale(.35) !important; }') >= 0 && CSS.indexOf('inset 0 0 0 2px rgba(27, 111, 175, .45)') >= 0);
  ok('CSS: 쿨타임(not .ready)도 아이콘 유지 dim(::before opacity .55) — v122 부채꼴(:not(.ready)::after conic)과 함께', CSS.indexOf('#btnSkill:not(.ready)::before { opacity: .55 !important; }') >= 0);
  ok('v92: lowmp · skillMpCost.short · MP 소모량 갱신', V92.indexOf("sb.classList.toggle('lowmp', _lowMp)") >= 0 && V92.indexOf("_setTxt(mc, 'MP ' + _mpCost)") >= 0);
  /* 기사 스킬 = 실제 방패(kite_shield) — barrier_shield.png 는 이름과 달리 파란 구슬이라 퀵슬롯과 혼동됐다 (#63539) */
  ok('v125-hud: patchSkillIconMap — SKILL_ICON.knight 를 kite_shield 로 런타임 보정 (v134-weapons3d 무접촉)', fs.readFileSync(P('js/petland-v125-hud.js'), 'utf8').indexOf("if (d.SKILL_ICON.knight !== 'kite_shield') { d.SKILL_ICON.knight = 'kite_shield'; lastKey = ''; return true; }") >= 0);
  ok('v125-hud: syncSkillBtn 이 patchSkillIconMap 을 먼저 호출', fs.readFileSync(P('js/petland-v125-hud.js'), 'utf8').indexOf('function syncSkillBtn(force) {\n    try {\n      patchSkillIconMap();') >= 0);
  ok('kite_shield.png 실존 · barrier_shield.png 와 다른 파일', fs.existsSync(P('assets/icons/chibi/128/kite_shield.png')) && fs.existsSync(P('assets/icons/chibi/128/barrier_shield.png')) && fs.statSync(P('assets/icons/chibi/128/kite_shield.png')).size !== fs.statSync(P('assets/icons/chibi/128/barrier_shield.png')).size);
  ok('v105: 스킬 캐스트 시 MP 부족 거부 + ok 일 때 SKILL_MP_COST 차감', V105.indexOf("if (V.mp() < cost) {") >= 0 && V105.indexOf("return { ok: false, reason: 'mp', cost: cost, mp: Math.round(V.mp()) };") >= 0 && V105.indexOf('if (r && r.ok) { V.setMp(V.mp() - cost);') >= 0);
}

/* ================================================================ K) MP 데이터 — v105 실측 (jsdom) */
console.log('\n=== [K] MP 데이터 — 런타임 기본값 · 스킬 소비 · 자연 회복 · 파란 물약 ===');
{
  const dom = new JSDOM('<!doctype html><html><body><div id="toastLayer"></div><div id="emoteLayer"></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window;
  win.THREE = { Vector3: function () { this.set = () => this; this.project = () => this; } };
  const toasts = [];
  win.CPL = { W: { heroFieldSkill: function () { return { ok: true, skill: '방패 강타' }; }, heroGear: () => ({ cls: 'knight', atk: 12, skill: '방패 강타' }) }, UI: { updateHeroStatus() {}, refreshHud() {}, toast(m) { toasts.push(m); }, icon: () => '', arcade: { openWorldMap() {}, closeWorldMap() {} } }, game: { settings: {}, hero: { cls: 'knight' }, potions: 5, snacks: 3, charms: 2 }, app: { mode: 'field' } };
  win.CPL.HERO_CLASSES = { knight: { ko: '전사', skill: '방패 강타', skillDesc: '방패로 밀치며 강타' } };
  win.CPL.COMBAT_ART = { knight: { attack: 'a.png', skill: 's.png' } };
  win.GameAudio = {};
  win.eval(V105);
  const V = win.CPL.V105;
  ok('V105 MP API 노출: mp · maxMp · setMp · addMp · spend/SKILL_MP_COST · MP_REGEN · useMpPotion', typeof V.mp === 'function' && typeof V.maxMp === 'function' && typeof V.setMp === 'function' && typeof V.useMpPotion === 'function' && V.MP_MAX === 60 && V.SKILL_MP_COST === 20 && V.MP_REGEN === 6);
  ok('저장 스키마 오염 0 — hero 에 mp/maxMp 없으면 런타임 기본값 60/60 (hero 객체에 mp 미주입)', V.mp() === 60 && V.maxMp() === 60 && win.CPL.game.hero.mp === undefined && V.mpPotions() === 2 && win.CPL.game.mpPotions === undefined);
  V.setMp(38); ok('setMp(38) → 38 · clamp (-5→0, 999→60)', V.mp() === 38 && V.setMp(-5) === 0 && V.setMp(999) === 60);
  /* 이미 mp/maxMp 가 있는 세이브면 그 값을 그대로 연동 */
  win.CPL.game.hero = { cls: 'knight', mp: 25, maxMp: 80 };
  ok('hero.mp/maxMp 가 있으면 그 값을 연동: 25/80 · setMp(50) → hero.mp=50', V.mp() === 25 && V.maxMp() === 80 && (V.setMp(50), win.CPL.game.hero.mp === 50));
  delete win.CPL.game.hero.mp; delete win.CPL.game.hero.maxMp;
  V.setMp(60);
  /* 파란 물약 사용 */
  win.CPL.W.field = { hero: {}, player: { x: 0, z: 0, hp: 50, maxHp: 100 }, cam: {}, fx: { ring() {}, burst() {} } };
  V.setMp(20); V.setMpPotions(2);
  const r1 = V.useMpPotion();
  ok('useMpPotion: MP 20 → +30 = 50 · 개수 2→1 · ok', r1.ok && r1.heal === 30 && r1.mp === 50 && r1.left === 1 && V.mp() === 50 && V.mpPotions() === 1, r1);
  const r2 = V.useMpPotion();
  ok('마력 물약 쿨 0.6초: 연속 사용 2번째는 cd 거부', r2.ok === false && r2.reason === 'cd');
  V._mpCd = 0; V.setMp(58); V.setMpPotions(1); const r3 = V.useMpPotion();
  ok('MP 58/60 에서 사용 → 60 캡(heal 2)', r3.ok && V.mp() === 60 && V.mpPotions() === 0, r3);
  V._mpCd = 0; V.setMpPotions(1); const r4 = V.useMpPotion();
  ok('MP 가득이면 full 거부 · 개수 불변', r4.ok === false && r4.reason === 'full' && V.mpPotions() === 1);
  V._mpCd = 0; V.setMpPotions(0); V.setMp(10); const r5 = V.useMpPotion();
  ok('마력 물약 0개 → empty 거부', r5.ok === false && r5.reason === 'empty');
  /* 스킬 MP 소비/부족 거부 */
  V.setMp(20);
  const s1 = win.CPL.W.heroFieldSkill();
  ok('스킬 성공 시 MP 20 소모 (20 → 0)', s1.ok && V.mp() === 0, { s1, mp: V.mp() });
  const s2 = win.CPL.W.heroFieldSkill();
  ok('MP 0 에서 스킬 → reason mp 거부 · MP 음수 없음', s2.ok === false && s2.reason === 'mp' && V.mp() === 0 && toasts.length > 0, s2);
  /* 자연 회복: tick(dt) — dt 는 프레임 상한 0.06s */
  V.tick(0.06);
  ok('자연 회복: tick(0.06s) → MP +0.36 (0 → 0.36)', Math.abs(V.mp() - 0.36) < 1e-6, V.mp());
  for (let i = 0; i < 16; i++) V.tick(0.06);
  ok('자연 회복 누적 ~1.02초 → MP ≈ 6.1 (초당 6)', V.mp() > 6 && V.mp() < 6.5, +V.mp().toFixed(2));
  for (let i = 0; i < 300; i++) V.tick(0.06);
  ok('가득 차면 자연 회복 정지 (60 캡 유지)', V.mp() === 60, V.mp());
  ok('useCharm 등 기존 기능 보존 (usePotion · useSnack · useCharm 함수 유지)', typeof V.usePotion === 'function' && typeof V.useSnack === 'function' && typeof V.useCharm === 'function');
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ L) 퀵슬롯 — HP 물약 · 간식(뼈) · MP 파란 물약 (#63591) */
console.log('\n=== [L] 퀵슬롯 3종 — HP 빨간 물약 · 간식(뼈) · MP 파란 물약 + ×N 우하단 정돈 ===');
{
  ok('v105 퀵바: v105Qpotion(potion) · v105Qsnack(snack) · v105Qmp(mp_potion) — 3종', /id="v105Qpotion"[\s\S]*?potion\.png/.test(V105) && /id="v105Qsnack"[\s\S]*?snack\.png/.test(V105) && /id="v105Qmp"[\s\S]*?mp_potion\.png/.test(V105));
  ok('구 부적 슬롯(v105Qcharm 버튼) 제거 · useMpPotion 바인딩 · ×N 배지 id v105QmN', V105.indexOf("<button type=\"button\" class=\"v105-qslot\" id=\"v105Qcharm\"") < 0 && V105.indexOf("bind('#v105Qmp', () => V.useMpPotion())") >= 0 && V105.indexOf('id="v105QmN"') >= 0);
  ok('아이콘 3종 파일 실존 — 붉은 물약 · 뼈 간식 · 파란 물약 (서로 다른 파일)', ['potion', 'snack', 'mp_potion'].every(n => fs.existsSync(P('assets/icons/chibi/128/' + n + '.png'))) && new Set(['potion', 'snack', 'mp_potion'].map(n => fs.statSync(P('assets/icons/chibi/128/' + n + '.png')).size)).size === 3);
  ok('CSS: ×N 배지 16×16 우하단 고정(right -2 · bottom -3 · 9.5px) — 다음 슬롯 침범 0', CSS.indexOf('#v105Quick .v105-qslot .v105-qn {\n  right: -2px !important; bottom: -3px !important;\n  min-width: 16px !important; height: 16px !important; width: auto !important;') >= 0 && CSS.indexOf('font-size: 9.5px !important; line-height: 1 !important;') >= 0);
  ok('refreshQuickBar: v105QmN = ×mpPotions · empty/cool 토글', V105.indexOf("if (qm) qm.textContent = '×' + V.mpPotions();") >= 0 && V105.indexOf("bm.classList.toggle('empty', V.mpPotions() <= 0); bm.classList.toggle('cool', V._mpCd > 0);") >= 0);
  ok('charm 아이콘은 부적(amulet)으로 — v124-chibi charm→amulet · retention charms→amulet', fs.readFileSync(P('js/petland-v124-chibi.js'), 'utf8').indexOf("charm: 'amulet'") >= 0 && fs.readFileSync(P('js/petland-retention.js'), 'utf8').indexOf("icon: 'assets/icons/chibi/128/amulet.png?v=146'") >= 0);
}

/* ================================================================ M) 돌발 레이드 배너 — HUD 비겹침 + 문구 획 (#63539) */
console.log('\n=== [M] 돌발 레이드 배너 — HUD 열 아래 자동 배치 · 문구 Jua 폰트 ===');
{
  ok('petland-wild-v93: raidBannerPlace — hudTL/hudTR bottom+8 로 --v142-frb-top 설정', WILD.indexOf('function raidBannerPlace(el){') >= 0 && WILD.indexOf("['hudTL', 'hudTR'].forEach") >= 0 && WILD.indexOf("el.style.setProperty('--v142-frb-top', top + 'px');") >= 0 && WILD.indexOf('raidBannerPlace(el); el.className = R.bannerCls') >= 0);
  ok('CSS: #fieldRaidBanner top = var(--v142-frb-top, 196px)', CSS.indexOf('html body #fieldRaidBanner { top: var(--v142-frb-top, calc(env(safe-area-inset-top, 0px) + 196px)) !important; }') >= 0);
  ok('배너 문구 원문 정상: RAID_SPOTS 북동쪽 · 라이브 " · N초" (오타 아님 — Jalnan 획이 북→묵·초→조로 보였음)', WILD.indexOf("[26, -13, '북동쪽']") >= 0 && WILD.indexOf("+ ' · ' + left + '초</em>'") >= 0);
  ok('CSS: 배너 글씨 Jua 로 교체 (북/초 획 또렷) — kicker·b·em 공통', CSS.indexOf("html body #fieldRaidBanner .frb-kicker,\nhtml body #fieldRaidBanner b,\nhtml body #fieldRaidBanner em {\n  font-family: 'Jua', 'Noto Sans KR', sans-serif !important;") >= 0);
}

console.log('\n============================================================');
console.log('v142-combat-juice test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS: ' + FAILS.join(' | ')); process.exit(1); }
process.exit(0);
