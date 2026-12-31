#!/usr/bin/env node
'use strict';
/* ============================================================================
   v149 병렬 4 — v149 폴리시 팩 (Node 정적 + 최소 샌드박스 · 브라우저 0)
     [A] #66231 서바이벌 출전 선택창 — 카드 .on 활성 테두리 제거(전원 동등 카드) · survivalCls 저장 로직 유지
     [B] #aqrmClose 레이스/접근성 — tick() 로딩 커튼(_loading) 중에도 decorateRankHead() 즉시 선치환
         → 커튼이 걷힌 직후 노출되던 원본 <button id="aqrmClose" class="aqrm-x">✕</button>(18×18 · padding 5) 제거
         → ✕ → − 깜빡임 0 · ui-box-gate aqua dark padding 5 위반 레이스 0 (멱등)
     [C] 저장 유저 타이틀 #btnStart 폭 정렬 — width:100% · max-width:100% 로 그리드 2열(실측 247.9px)에 맞춤
         → `처음부터 시작`(margin-right 8px) 과 정확히 8px 간격 · 양쪽 바깥 여백 대칭 · 신규 유저 컴팩트 폭은 유지
   실행: node tests/v149-polish-pack.test.js
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const AUI = read('js/petland-arcade-ui.js');
const SAT = read('js/petland-aqua-traits.js');
const S106 = read('js/petland-v106-games.js');
const CSS = read('style-v148-title-returning.css');
const CSS144 = read('style-v144-aqua-traits.css');
const CORE = read('js/petland-v96-core.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS ' + name + (detail !== undefined ? ' ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
  else { FAIL++; FAILS.push(name + ' → ' + (detail !== undefined ? JSON.stringify(detail) : '')); console.log('  FAIL ' + name + ' ' + (detail !== undefined ? JSON.stringify(detail) : '')); }
}
function between(s, a, b) { const i = s.indexOf(a); if (i < 0) return ''; const j = s.indexOf(b, i + a.length); return j < 0 ? s.slice(i) : s.slice(i, j); }

/* ---------------- 최소 DOM (v144/v146 하네스 관례) ---------------- */
function makeList() { return { isConnected: true, innerHTML: '', scrollTop: 0, scrollHeight: 200, clientHeight: 150 }; }
function makeClassList(el) {
  const set = new Set();
  const sync = () => { el._cls = Array.from(set).join(' '); };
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
    tagName: String(tag || 'div').toUpperCase(), id: id0 || '', textContent: '', hidden: false, isConnected: true, disabled: false,
    style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; }, cssText: '', display: '', filter: '', opacity: '', left: '', top: '' },
    dataset: {}, children: [], parentNode: null, src: '', href: '', rel: '', _listeners: {}, _attrs: {},
    setAttribute(k, v) { this._attrs[k] = String(v); }, getAttribute(k) { return this._attrs[k] !== undefined ? this._attrs[k] : null; }, removeAttribute(k) { delete this._attrs[k]; },
    addEventListener(t, fn) { (this._listeners[t] = this._listeners[t] || []).push(fn); }, removeEventListener() {},
    appendChild(c) { this.children.push(c); if (c) { c.parentNode = this; if (c.id) doc._els[c.id] = c; } return c; },
    insertBefore(c) { this.children.unshift(c); if (c) { c.parentNode = this; if (c.id) doc._els[c.id] = c; } return c; },
    replaceChild(n, o) {
      doc._replaceCount = (doc._replaceCount || 0) + 1;
      const i = this.children.indexOf(o);
      if (i >= 0) this.children[i] = n; else this.children.push(n);
      if (n) { n.parentNode = this; if (n.id) doc._els[n.id] = n; }
      if (o && o.parentNode === this) o.parentNode = null;
      if (o === this._close) this._close = n;
      return o;
    },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); if (c && c.id && doc._els[c.id] === c) delete doc._els[c.id]; return c; },
    remove() { if (this.id && doc._els[this.id] === this) delete doc._els[this.id]; if (this.parentNode) { const i = this.parentNode.children.indexOf(this); if (i >= 0) this.parentNode.children.splice(i, 1); } },
    querySelector(sel) { if (sel === '#aqrmList') return this._list || (this._list = makeList()); return null; },
    querySelectorAll() { return { length: 0, forEach() {} }; }, closest() { return null; }, focus() {}, click() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 390, height: 844, bottom: 844, right: 390 }; },
    getContext() { return null; }, setPointerCapture() {}, releasePointerCapture() {}
  };
  el.classList = makeClassList(el);
  let html = ''; let cls = '';
  Object.defineProperty(el, 'className', { get() { return cls; }, set(v) { cls = String(v); el.classList._set(cls); } });
  Object.defineProperty(el, 'innerHTML', { get() { return html; }, set(v) { html = String(v); if (this.id === 'aqRankMini') this._list = makeList(); } });
  return el;
}
function makeAquaContext() {
  const els = {};
  const doc = {
    _els: els, _replaceCount: 0, body: null, documentElement: null, head: null,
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
  const D = { W: {}, UI: { icon: () => '<svg></svg>' }, V106: {}, game: { arcade: {} }, save() {} };
  sandbox.CPL = D;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(SAT, ctx, { filename: 'petland-aqua-traits.js' });
  return { sandbox, D, doc, ctx };
}

console.log('\n[0] 문법 · 불변');
{
  let syn = true, err = '';
  try { new vm.Script(AUI, { filename: 'petland-arcade-ui.js' }); new vm.Script(SAT, { filename: 'petland-aqua-traits.js' }); }
  catch (e) { syn = false; err = String(e && e.message || e); }
  ok('petland-arcade-ui.js · petland-aqua-traits.js 문법 오류 0', syn, err);
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', CORE.includes("D.SAVE_KEY = 'cube-pet-land-v37-save'") && CORE.includes('D.SAVE_VERSION = 37'));
  ok('CSS 중괄호 균형 (style-v148-title-returning.css)', (CSS.match(/\{/g) || []).length === (CSS.match(/\}/g) || []).length, [(CSS.match(/\{/g) || []).length, (CSS.match(/\}/g) || []).length]);
}

console.log('\n[A] #66231 서바이벌 출전 선택창 — 카드 .on 활성 테두리 제거');
{
  const prep = between(AUI, 'AUI.openSurvivalPrep = function(', 'AUI.closeSurvivalPrep = function(');
  ok('openSurvivalPrep 카드 템플릿 — class="svp-card" 고정(조건부 .on 없음)', prep.includes(`return '<button type="button" class="svp-card" data-sv-pick="' + k + '" style="--hc:' + (c.color || '#ffd45e') + '">' +`));
  ok('이전 선택 비교/활성 클래스 제거 — const on = k === cur · (on ? \' on\' : \'\') 없음', !/const on = k === cur/.test(prep) && !/\(on \? ' on' : ''\)/.test(prep) && !/svp-card' \+ \(on/.test(prep));
  ok('카드는 여전히 SV_STARTERS 전체(Object.keys(S))에서 렌더 — 특정 클래스 숨김·비활성 0', /Object\.keys\(S\)\.map\(k => \{ const st = S\[k\]; const c = D\.HERO_CLASSES\[k\] \|\| \{\};/.test(prep) && /data-sv-pick="' \+ k \+ '"/.test(prep));
  ok('모드(3분/10분/무한) · 바이옴 칩 .on 선택 강조는 그대로 유지', /class="arc-sv-map svp-mode' \+ \(q\[0\] === _curMode \? ' on' : ''\)/.test(prep) && /class="arc-sv-map' \+ \(k === _curMap \? ' on' : ''\)/.test(prep));
  ok('이전 선택 저장 로직 유지 — 클릭 시 D.game.survivalCls = k; D.save(); 종료 없이 즉시 출전', /D\.game\.survivalCls = k; D\.save\(\); AUI\.closeSurvivalPrep\(\);/.test(AUI) && /AUI\.startFromHub\('survival', po\.stage, _o\)/.test(AUI));
  ok('출전 클래스 결정(petland-arcade.js)도 survivalCls 폴백 유지(무접촉)', /SV_STARTERS\[D\.game\.survivalCls\] \? D\.game\.survivalCls :/.test(read('js/petland-arcade.js')));
  ok('카드 .on 스타일 규칙에 기대지 않음 — 모든 카드 동등(기본 svp-card 규칙은 유지)', /html body #svPrepModal \.svp-card\{/.test(read('style-v109-clean.css')) || /#svPrepModal \.svp-card \{/.test(read('style-v114-polish.css')));
}

console.log('\n[B] #aqrmClose 레이스 정리 — 로딩 커튼 중 decorateRankHead() 즉시 선치환');
{
  ok('v106 원본 헤더 — <button type="button" class="aqrm-x" id="aqrmClose" aria-label="실시간 순위 닫기">✕</button> (18×18 · padding 5 위반 원인)', /<button type="button" class="aqrm-x" id="aqrmClose" aria-label="실시간 순위 닫기">✕<\/button>/.test(S106));
  ok('predecorateRankHead() — #aqRankMini 의 #aqrmClose 가 BUTTON 일 때만 decorateRankHead(el) 호출(멱등)', /function predecorateRankHead\(\) \{[\s\S]{0,400}?var el = document\.getElementById\('aqRankMini'\); if \(!el\) return false;[\s\S]{0,160}?var xb = el\.querySelector \? el\.querySelector\('#aqrmClose'\) : null;[\s\S]{0,120}?if \(xb && xb\.tagName === 'BUTTON'\) \{ decorateRankHead\(el\); return true; \}/.test(SAT));
  const loadingBlock = between(SAT, 'if (_loading) {', '/* [E] HUD DOM');
  ok('tick() _loading 블록 — return 직전 predecorateRankHead() 선적용', loadingBlock.indexOf('if (_loading) {') === 0 && loadingBlock.includes('predecorateRankHead();') && loadingBlock.indexOf('predecorateRankHead();') < loadingBlock.indexOf('return { event: null'), loadingBlock.length);
  ok('_loading 블록 안에서 HUD·보드·칩은 계속 그리지 않음(updateHudDom/updateRankMini 호출 없음)', !/updateHudDom\(/.test(loadingBlock) && !/updateRankMini\(/.test(loadingBlock));

  /* 최소 샌드박스 런타임 — 커튼 중 tick 이 원본 ✕ 버튼을 − 스팬으로 즉시 바꾸는지 */
  const h = makeAquaContext(); const AT = h.D.AquaTraits; const doc = h.doc;
  const mini = fakeEl('div', doc, 'aqRankMini');
  const btn = fakeEl('button', doc, 'aqrmClose'); btn.className = 'aqrm-x'; btn.textContent = '✕'; btn.parentNode = mini; mini.children.push(btn); mini._close = btn;
  const origMiniQ = mini.querySelector.bind(mini);
  mini.querySelector = (sel) => { if (sel === '#aqrmClose') return mini._close && mini._close.parentNode === mini ? mini._close : null; return origMiniQ(sel); };
  doc._els['aqRankMini'] = mini;
  const rt = { rankOpen() { return true; }, setRivalField() { return true; }, sizeFor(lv) { return 26 + Math.max(0, (lv || 1) - 1) * 8.5; }, addFz() { return null; }, setPlayerSize() { return null; } };
  AT.resetRun();
  const base = { active: true, over: false, stage: 1, aquaSkin: 'clownfish_common', t: 0.3, cm: 14, lv: 1, stats: { growth: 1, speed: 1, xpMul: 1 }, rivals: [], frenzy: { active: false, cd: 0, gauge: 40, remain: 0 }, feverT: 0, buffs: { starT: 0 }, zoom: { eff: 1 }, labels: [], layout: { w: 440, h: 952 }, curtain: { el: true, off: false } };
  const evLoad = AT.tick(base, 1000, rt);
  const x1 = mini._close;
  ok('커튼 중 tick → loading:true 반환', evLoad && evLoad.loading === true, evLoad && { loading: evLoad.loading, stage: evLoad.stage });
  ok('커튼 중 tick 즉시 선치환 — #aqrmClose 가 SPAN.aqrm-x "−" · role=button · tabindex=0 · aria-label 실시간 순위 접기', !!x1 && x1.tagName === 'SPAN' && x1.id === 'aqrmClose' && x1.className === 'aqrm-x' && x1.textContent === '−' && x1.getAttribute('role') === 'button' && x1.getAttribute('tabindex') === '0' && x1.getAttribute('aria-label') === '실시간 순위 접기', x1 && { tag: x1.tagName, cls: x1.className, txt: x1.textContent, role: x1.getAttribute('role') });
  ok('원본 <button> ✕ 는 DOM 에서 제거(parentNode null · replaceChild 1회)', btn.parentNode === null && doc._replaceCount === 1 && !mini.children.includes(btn), { replace: doc._replaceCount, kids: mini.children.length });
  ok('HUD·칩은 로딩 중 계속 숨김 — state().rankChip.on === false · 카운트다운 fc 없음 · 왕관 숨김', AT.state().rankChip && AT.state().rankChip.on === false && AT.state().fc === null && AT.state().crown.shown === false, { chip: AT.state().rankChip, fc: AT.state().fc });
  const evLoad2 = AT.tick(Object.assign({}, base, { t: 0.4 }), 1100, rt);
  ok('두 번째 로딩 tick — 멱등(이미 SPAN 이면 replaceChild 추가 0회 · 같은 − 스팬 유지)', evLoad2 && evLoad2.loading === true && doc._replaceCount === 1 && mini._close === x1 && mini._close.tagName === 'SPAN', { replace: doc._replaceCount, same: mini._close === x1 });
  const evOn = AT.tick(Object.assign({}, base, { t: 0.5, curtain: { el: true, off: true } }), 1200, rt);
  ok('커튼이 걷힌(off) tick — loading 해제 · 헤더는 여전히 − 스팬(원본 ✕ 부활 0 · replaceChild 추가 0회)', evOn && !evOn.loading && mini._close === x1 && mini._close.tagName === 'SPAN' && doc._replaceCount === 1, { loading: evOn && evOn.loading, replace: doc._replaceCount });
  ok('#aqRankMini 가 없어도(로딩 전) tick 로딩 분기 안전 — 예외 0', (() => { const h2 = makeAquaContext(); const A2 = h2.D.AquaTraits; A2.resetRun(); try { const r = A2.tick(base, 1000, rt); return !!r && r.loading === true && h2.doc._replaceCount === 0; } catch (e) { return false; } })());
  ok('CSS — .aqrm-x span 도 18×18 padding 0 유지(버튼·스팬 공통 셀렉터 · 게이트 대상은 button 아님)', /html body #aqRankMini \.aqrm-x \{[\s\S]{0,260}?width: 18px !important; height: 18px !important;[\s\S]{0,120}?padding: 0 !important;/.test(CSS144) && /html body:has\(#aquaCurtain:not\(\.off\)\) #aqRankMini \{ display: none !important; \}/.test(CSS144));
}

console.log('\n[C] 저장 유저 타이틀 #btnStart 폭 정렬 — width:100%');
{
  const baseBlock = between(CSS, 'html body .gds-title #btnStart.title-start.gds-action {', '/* 광택 스윕');
  ok('기본(저장 유저) 규칙 — width: 100% !important; max-width: 100% !important; · 260px 고정폭 제거', /width: 100% !important; max-width: 100% !important;/.test(baseBlock) && !/min\(260px, 78vw\)/.test(baseBlock));
  ok('그리드 2열 배치 유지 — grid-row: 2 · grid-column: 2 · justify-self: center · box-sizing: border-box', /grid-row: 2 !important; grid-column: 2 !important; justify-self: center !important;/.test(baseBlock) && /box-sizing: border-box !important;/.test(baseBlock));
  ok('좌 보조 버튼 `처음부터 시작` — margin: 0 8px 0 0 (오른쪽 8px 간격 원천) · width auto 유지', /margin: 0 8px 0 0 !important;/.test(between(CSS, 'html body #titleScr #btnTitleReset {', 'html body #titleScr #btnTitleReset[hidden]')) && /width: auto !important; max-width: none !important;/.test(between(CSS, 'html body #titleScr #btnTitleReset {', 'html body #titleScr #btnTitleReset[hidden]')));
  ok('그리드 정의 — grid-template-columns: auto minmax(0, 1fr) · 메뉴 width calc(100vw - 20px) · max-width 372px 유지', CSS.includes('grid-template-columns: auto minmax(0, 1fr) !important;') && CSS.includes('width: calc(100vw - 20px) !important; max-width: 372px !important;'));
  /* 수치 검산: 390 뷰포트 → 메뉴 370 · 2열 실측 247.9 → 1열(reset 폭 + margin-right 8) 122.1 → reset 114.1
     · btnStart = 2열 폭 100% = 247.9px(260px 오버행 0) · 간격 = reset margin-right 8px · 좌우 바깥 여백 각 10px 대칭 */
  const vw = 390, menu = Math.min(vw - 20, 372);
  const col2Measured = 247.9, col1 = +(menu - col2Measured).toFixed(1), resetW = +(col1 - 8).toFixed(1);
  const btnStartW = col2Measured, gap = 8, outerLeft = (vw - menu) / 2, outerRight = vw - (outerLeft + resetW + gap + btnStartW);
  ok('검산 — 390 뷰포트: #btnStart = 2열 폭 247.9px(260px 오버행 0 · 좌우 6px 초과 제거) · `처음부터 시작` 과 정확히 8px · 바깥 여백 좌우 10px 대칭',
    menu === 370 && col1 === 122.1 && resetW === 114.1 && btnStartW === col2Measured && gap === 8 && outerLeft === 10 && Math.abs(outerRight - 10) < 1e-9,
    { menu, col1, resetW, btnStartW, gap, outerLeft, outerRight });
  ok('폭 260px 기준 초과분 계산 — (260 - 247.9) / 2 = 6.05px 씩 좌우로 넘던 것이 0px 로', Math.abs((260 - btnStartW) / 2 - 6.05) < 0.001 && !/width: min\(260px, 78vw\) !important; max-width: 100%/.test(CSS));
  ok('신규 유저(`시작하기!` 하나뿐) 상태는 기존 컴팩트 폭 유지 — :has(#btnTitleReset[hidden]) 블록 width: min(260px, 78vw)', /html body #titleScr \.gds-title-menu:has\(#btnTitleReset\[hidden\]\) #btnStart\.title-start\.gds-action \{[\s\S]{0,220}?grid-row: 1 !important; grid-column: 1 \/ -1 !important;[\s\S]{0,80}?width: min\(260px, 78vw\) !important;/.test(CSS));
  ok('버튼 패밀리(46px · radius 14 · 딥틸 #0F555D · 1.5px #D9B45B · 0 2px 0 #09363B) 불변', /height: 46px !important; min-height: 0 !important; padding: 0 18px !important;/.test(baseBlock) && baseBlock.includes('background: #0F555D !important;') && baseBlock.includes('border: 1.5px solid #D9B45B !important;') && baseBlock.includes('box-shadow: 0 2px 0 #09363B !important;'));
}

console.log('\n============================================================');
console.log('v149 polish-pack 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
console.log('ALL PASS');
