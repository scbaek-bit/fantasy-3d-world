/* v127 병렬 5 — 히트/CRIT/COMBO 팝업 텍스트 웜톤 1톤 통일 (#61353) 단위 테스트
   실행: node tests/v127-pop-warm.test.js   (브라우저 0 · Node vm + 최소 fake DOM)
   검증: ① 팝업 소스 전체 색 토큰 = 웜톤 12색 화이트리스트 (순검정 #000·#18181b·순백·네온 형광 0)
         ② kind 팔레트 1:1 — hit 웜크림 · crit 허니골드 · combo 딥틸 · dodge 소프트민트 · boom 소프트코랄 · levelup 허니골드↔딥틸
         ③ ?v=123 회귀 0 — 자간 .08em · 3패스 레이어링(외곽선→내부링→채우기) · 360ms 쿨다운 · 수직 오프셋 겹침 방지
         ④ CSS 3패스: ::before .26em #5A4634(z-2) → ::after .12em #FFF8EC(z-1) → background-clip:text 그라데이션
         ⑤ Canvas: 글자별 .08em 트래킹 · 3패스 순서(전 글자 외곽선→전 글자 내부링→전 글자 채우기) · 별 스티커 웜톤 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const SRC_PATH = path.join(ROOT, 'js/petland-pop-text.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ---------------- 최소 fake DOM (pop 레이어 · 스타일 주입 · 좌표) ---------------- */
function fakeStyle() {
  const p = {};
  return {
    setProperty(k, v) { p[k] = String(v); },
    getPropertyValue(k) { return p[k] || ''; },
    removeProperty(k) { delete p[k]; },
    _props: p
  };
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
function makeContext() {
  const els = {};
  const doc = { _els: els, readyState: 'complete', head: null, body: null, documentElement: null,
    createElement(t) { return fakeEl(t, doc); },
    createElementNS(ns, t) { return fakeEl(t, doc); },
    getElementById(id) { return els[id] || null; },
    getElementsByTagName() { return [doc.head]; },
    addEventListener() {}, removeEventListener() {}, querySelector() { return null; }
  };
  doc.head = fakeEl('head', doc); doc.body = fakeEl('body', doc); doc.documentElement = fakeEl('html', doc);
  const timers = [];
  const sandbox = {
    console, Math, JSON, Date, Number, String, Array, Object, RegExp, isFinite, isNaN,
    performance: { now: () => sandbox._now }, _now: 1000,
    setTimeout(fn, ms) { timers.push({ fn, ms }); return timers.length; }, clearTimeout() {},
    document: doc, innerWidth: 390, innerHeight: 844
  };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  return { sandbox, doc, timers, ctx };
}
function loadPop() {
  const h = makeContext();
  vm.runInContext(fs.readFileSync(SRC_PATH, 'utf8'), h.ctx, { filename: 'petland-pop-text.js' });
  h.POP = h.sandbox.CPL_POP;
  h.css = (h.doc.getElementById('cplPopStyle') || {}).textContent || '';
  return h;
}
function allByClass(el, cls, out) {
  out = out || [];
  if (!el) return out;
  if (String(el.className || '').split(/\s+/).indexOf(cls) >= 0) out.push(el);
  const ch = el.children || [];
  for (let i = 0; i < ch.length; i++) allByClass(ch[i], cls, out);
  return out;
}

/* ================================================================ 0) 문법 + 색 화이트리스트 */
const src = fs.readFileSync(SRC_PATH, 'utf8');
const WHITELIST = ['#5A4634', '#4A3728', '#FFF8EC', '#FFFDF6', '#F3E3C8', '#FCD34D', '#F59E0B', '#14B8A6', '#0F766E', '#5EEAD4', '#FB7185', '#E05A47'];
const BANNED = ['#000000', '#18181B', '#FFFFFF', '#FFD43B', '#FFF6B0', '#38D9A9', '#B4F5E4', '#FF6B6B', '#FFC9C9', '#74C0FC', '#D0EBFF', '#A9E34B', '#F7FFA8', '#FFB01F', '#FF9CC4', '#FF3D86', '#FFD25E', '#FF8A1F', '#C4EE58', '#6FBF2A'];
function normHex(h) {
  let s = h.toUpperCase().slice(1);
  if (s.length === 3) s = s.split('').map(c => c + c).join('');
  return '#' + s;
}
console.log('\n[0] 문법 · 색 토큰 화이트리스트 (순검정·네온 0)');
{
  let syn = true, err = '';
  try { new vm.Script(src, { filename: 'petland-pop-text.js' }); } catch (e) { syn = false; err = String(e && e.message || e); }
  ok('petland-pop-text.js 문법 오류 0', syn, err);
  /* PR 참조(#60153 등 숫자만)는 색 토큰에서 제외 */
  const hexes = (src.match(/#[0-9A-Fa-f]{3,8}\b/g) || []).filter(t => !/^#\d{4,}$/.test(t)).map(normHex);
  const bad = Array.from(new Set(hexes.filter(h => WHITELIST.indexOf(h) < 0)));
  ok('모든 색 토큰이 웜톤 12색 화이트리스트 안 (총 ' + hexes.length + '개)', bad.length === 0, bad);
  ok('화이트리스트 12색 전부 실제 사용', WHITELIST.every(h => hexes.indexOf(h) >= 0), WHITELIST.filter(h => hexes.indexOf(h) < 0));
  const low = src.toLowerCase();
  const bannedHit = BANNED.filter(b => hexes.indexOf(b) >= 0 || low.indexOf(b.toLowerCase()) >= 0);
  ok('순검정 #000/#18181b · 순백 #fff · 구 네온 팔레트 0', bannedHit.length === 0, bannedHit);
  ok('순검정 rgba(0,0,0)·rgba(17,17,17) 그림자 0', !/rgba\(\s*0\s*,\s*0\s*,\s*0/.test(src) && !/rgba\(\s*17\s*,\s*17\s*,\s*17/.test(src));
  ok('3색 단축 hex(#fff/#000) 0', !/#[0-9a-fA-F]{3}\b/.test(src.replace(/#[0-9a-fA-F]{6}\b/g, '')));
}

/* ================================================================ 1) kind 팔레트 계약 */
const TABLE = {
  hit: ['#FFF8EC', '#F3E3C8'],
  crit: ['#FCD34D', '#F59E0B'],
  combo: ['#14B8A6', '#0F766E'],
  dodge: ['#5EEAD4', '#0F766E'],
  boom: ['#FB7185', '#E05A47'],
  levelup: ['#FCD34D', '#F59E0B']
};
console.log('\n[1] kind 팔레트 1:1 (브리프 HEX)');
{
  const h = loadPop();
  const K = h.POP && h.POP.KINDS || {};
  ok('공개 API CPL_POP.show/drawCanvas/KINDS/font', !!(h.POP && typeof h.POP.show === 'function' && typeof h.POP.drawCanvas === 'function' && K && typeof h.POP.font === 'string'));
  const keys = Object.keys(K).sort();
  ok('kind 6종 = hit·crit·combo·dodge·boom·levelup', JSON.stringify(keys) === JSON.stringify(Object.keys(TABLE).sort()), keys);
  for (const k of Object.keys(TABLE)) {
    const e = K[k] || {};
    ok('KIND.' + k + ' = ' + TABLE[k].join(' → '), String(e.hi).toUpperCase() === TABLE[k][0] && String(e.lo).toUpperCase() === TABLE[k][1], e);
  }
}

/* ================================================================ 2) CSS 3패스 · 자간 회귀 */
console.log('\n[2] CSS 3패스 레이어링 · 자간 · 웜톤 부제');
{
  const h = loadPop(); const css = h.css;
  ok('스타일 주입됨(#cplPopStyle)', css.length > 500, 'len=' + css.length);
  ok('.cplp-ch 자간 .08em 보존 (?v=123)', /#cplPopLayer \.cplp-ch\{[^}]*letter-spacing:\.08em/.test(css));
  ok('::before = 도톰한 웜브라운 외곽선 .26em #5A4634 · z-index:-2',
    /\.cplp-ch::before\{-webkit-text-stroke:\.26em #5A4634;z-index:-2;\}/.test(css));
  ok('::after = 웜크림 내부링 .12em #FFF8EC · z-index:-1',
    /\.cplp-ch::after\{-webkit-text-stroke:\.12em #FFF8EC;z-index:-1;\}/.test(css));
  ok('채우기 = background-clip:text + 세로 그라데이션(var(--g0)→var(--g1))',
    /background-image:linear-gradient\(180deg,var\(--g0,#FFF8EC\) 0%,var\(--g1,#F3E3C8\) 100%\)/.test(css) && /-webkit-background-clip:text/.test(css));
  ok('외곽선(.26em) > 내부링(.12em) 굵기 순서', .26 > .12 && css.indexOf('-webkit-text-stroke:.26em #5A4634') < css.indexOf('-webkit-text-stroke:.12em #FFF8EC'));
  ok('.cplp-sub = 웜크림 알약 + 웜브라운 글씨/테두리', /\.cplp-sub\{[^}]*background:#FFF8EC;color:#4A3728;border:2px solid #5A4634/.test(css));
  ok('.cplp-sub 구 순검정 배경/테두리 0', !/#18181b/i.test(css) && !/border:2px solid #fff\b/i.test(css));
  ok('별 스티커 그림자 웜브라운 rgba(74,55,40)', css.indexOf('rgba(74,55,40') >= 0);
  ok('글자 그림자도 웜브라운 drop-shadow', /\.cplp-main\{[^}]*filter:drop-shadow\(0 \.06em \.08em rgba\(74,55,40,\.30\)\)/.test(css));
  ok('글로스 = 웜 화이트 #FFFDF6', css.indexOf('.cplp-gloss{') >= 0 && /\.cplp-gloss\{[^}]*background:#FFFDF6/.test(css));
  ok('v123 팝 탄성 키프레임 0.6→1.25→0.94→1 보존', /cplpPop\{0%\{transform:scale\(\.6\);opacity:0\}45%\{transform:scale\(1\.25\);opacity:1\}72%\{transform:scale\(\.94\);opacity:1\}100%\{transform:scale\(1\);opacity:1\}\}/.test(css));
  ok('v123 상승 페이드 cplpRise -32px 보존', /cplpRise\{0%\{transform:translate\(-50%,-50%\);opacity:1\}100%\{transform:translate\(-50%,calc\(-50% - 32px\)\);opacity:0\}/.test(css));
}

/* ================================================================ 3) DOM show() 팔레트 · 쿨다운 · 수직 오프셋 */
console.log('\n[3] DOM show() — kind별 그라데이션 · 별 · 쿨다운 360ms · 수직 오프셋');
{
  const h = loadPop(); const POP = h.POP; const doc = h.doc;
  function pop(text, kind, now) { h.sandbox._now = now; return POP.show(text, '부제', kind, 200, 400); }
  function chars(el) { return allByClass(el, 'cplp-ch'); }

  /* crit — CRIT! */
  let el = pop('CRIT!', 'crit', 1000);
  const layer = doc.getElementById('cplPopLayer');
  ok('레이어 #cplPopLayer 생성', !!layer);
  let cs = chars(el);
  ok('CRIT! 글자 5개 · kind=crit', el && cs.length === 5 && el.getAttribute('data-kind') === 'crit', cs.length);
  ok('CRIT! 모든 글자 --g0 #FCD34D → --g1 #F59E0B', cs.every(c => c.style.getPropertyValue('--g0') === '#FCD34D' && c.style.getPropertyValue('--g1') === '#F59E0B' && c.style.getPropertyValue('--c') === '#FCD34D'));
  ok('CRIT! 부제 .cplp-sub 텍스트 연결', allByClass(el, 'cplp-sub').length === 1 && allByClass(el, 'cplp-sub')[0].textContent === '부제');
  const stars = allByClass(el, 'cplp-star');
  ok('별 스티커 3개 · 웜브라운 #5A4634 + 웜크림 #FFF8EC · 순검정/순백 0',
    stars.length === 3 && stars.every(s => s.innerHTML.indexOf('#5A4634') >= 0 && s.innerHTML.indexOf('#FFF8EC') >= 0 && !/#18181b|#fff\b|#ffffff/i.test(s.innerHTML)));
  ok('별 색 = 허니골드·소프트민트·소프트코랄', stars[0].innerHTML.indexOf('#FCD34D') >= 0 && stars[1].innerHTML.indexOf('#5EEAD4') >= 0 && stars[2].innerHTML.indexOf('#FB7185') >= 0);

  /* combo — 딥틸 */
  el = pop('COMBO', 'combo', 2000); cs = chars(el);
  ok('COMBO --g0 #14B8A6 → --g1 #0F766E', cs.every(c => c.style.getPropertyValue('--g0') === '#14B8A6' && c.style.getPropertyValue('--g1') === '#0F766E'));

  /* hit — 일반 데미지/히트 웜크림 */
  el = pop('12', 'hit', 3000); cs = chars(el);
  ok('hit(일반 데미지) --g0 #FFF8EC → --g1 #F3E3C8', cs.every(c => c.style.getPropertyValue('--g0') === '#FFF8EC' && c.style.getPropertyValue('--g1') === '#F3E3C8'));

  /* dodge — 회복/버프 소프트민트 */
  el = pop('회복', 'dodge', 4000); cs = chars(el);
  ok('dodge(회복/버프) --g0 #5EEAD4 → --g1 #0F766E', cs.every(c => c.style.getPropertyValue('--g0') === '#5EEAD4' && c.style.getPropertyValue('--g1') === '#0F766E'));

  /* boom — 피격/경고 소프트코랄 */
  el = pop('!', 'boom', 5000); cs = chars(el);
  ok('boom(피격/경고) --g0 #FB7185 → --g1 #E05A47', cs.every(c => c.style.getPropertyValue('--g0') === '#FB7185' && c.style.getPropertyValue('--g1') === '#E05A47'));

  /* levelup — 허니골드↔딥틸 교차 */
  el = pop('진화!!', 'levelup', 6000); cs = chars(el);
  ok('levelup 글자 교차 = 허니골드→딥틸→허니골드→딥틸',
    cs[0].style.getPropertyValue('--g0') === '#FCD34D' && cs[1].style.getPropertyValue('--g0') === '#14B8A6' && cs[2].style.getPropertyValue('--g0') === '#FCD34D' && cs[3].style.getPropertyValue('--g0') === '#14B8A6');

  /* 미지의 kind → 기본 hit 웜크림 (구 하늘색 combo 폴백 제거) */
  el = pop('?!', 'unknown-kind', 7000); cs = chars(el);
  ok('미지의 kind는 hit(웜크림)로 폴백', el.getAttribute('data-kind') === 'hit' && cs.every(c => c.style.getPropertyValue('--g0') === '#FFF8EC'));

  /* 공백은 cplp-sp */
  el = pop('A B', 'hit', 8000);
  ok('공백 = .cplp-sp 폭 스페이서', allByClass(el, 'cplp-sp').length === 1 && chars(el).length === 2);

  /* 360ms 쿨다운 — 같은 문구·같은 좌표 중복 스킵 */
  const before = layer.children.length;
  const dup = pop('CRIT!', 'crit', 1000 + 100); /* 100ms 뒤 동일 */
  ok('동일 문구 360ms 쿨다운: 새 팝업 추가 0 · 기존 요소 반환', layer.children.length === before && dup && dup.getAttribute('data-kind') === 'crit', 'children ' + before + '→' + layer.children.length);

  /* 쿨다운 경과 후 근접 좌표 다른 문구 → 수직 오프셋 분리 */
  h.sandbox._now = 20000;
  const first = POP.show('CRIT!', '', 'crit', 200, 400);
  h.sandbox._now = 20100;
  const second = POP.show('3연타!', '', 'crit', 200, 400);
  const y1 = parseFloat(first.style.top), y2 = parseFloat(second.style.top);
  ok('근접 좌표 다른 문구 → 수직 오프셋 분리(y2 < y1, x 동일)', isFinite(y1) && isFinite(y2) && y2 < y1 && Math.abs(parseFloat(second.style.left) - parseFloat(first.style.left)) < 0.01, { y1, y2 });
  ok('수직 오프셋 간격 = (h+hit.h)/2 * 0.94 + 4 = 49.1px', near(y2, Math.max(0, y1 - 49.12), 6), y1 + '→' + y2);

  /* 타이머 — 400ms 상승 페이드 · 860ms 제거 */
  const ms = h.timers.map(t => t.ms);
  ok('페이드 400ms · 제거 860ms 타이머 보존', ms.indexOf(400) >= 0 && ms.indexOf(860) >= 0);
}

/* ================================================================ 4) Canvas 3패스 · 트래킹 · 팔레트 */
function makeCtx() {
  const rec = { strokes: [], fills: [], stars: [], all: [] };
  const ctx = {
    globalAlpha: 1, lineWidth: 1, strokeStyle: '#', fillStyle: '#', font: '', textAlign: '', textBaseline: '', lineJoin: '', lineCap: '', miterLimit: 10,
    save() { rec.all.push('save'); }, restore() { rec.all.push('restore'); },
    translate(x, y) { rec.all.push(['translate', x, y]); }, scale(x, y) { rec.all.push(['scale', x, y]); }, rotate() {},
    measureText(t) { return { width: 24 }; },
    createLinearGradient(x0, y0, x1, y1) {
      const stops = []; const g = { grad: true, stops, addColorStop(o, c) { stops.push([o, c]); }, x0, y0, x1, y1 };
      rec.strokes.push && 0; return g;
    },
    strokeText(t, x, y) { rec.strokes.push({ t, x, y, lw: ctx.lineWidth, color: ctx.strokeStyle }); rec.all.push('strokeText'); },
    fillText(t, x, y) { rec.fills.push({ t, x, y, style: ctx.fillStyle }); rec.all.push('fillText'); },
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {},
    stroke() { rec.stars.push({ lw: ctx.lineWidth, color: typeof ctx.strokeStyle === 'string' ? ctx.strokeStyle : 'grad' }); rec.all.push('stroke'); },
    fill() { rec.all.push('fill'); },
    ellipse() {}, arc() {}
  };
  return { ctx, rec };
}

console.log('\n[4] Canvas drawCanvas() — 3패스 순서 · .08em 트래킹 · kind 그라데이션 · 별 스티커');
{
  const h = loadPop(); const POP = h.POP;

  /* crit 3패스 */
  let m = makeCtx();
  POP.drawCanvas(m.ctx, 'CRIT!', 100, 200, { kind: 'crit', size: 40, stars: false });
  let st = m.rec.strokes, fl = m.rec.fills;
  ok('CRIT! 3패스 = 외곽선 5 + 내부링 5 + 채우기 5', st.length === 10 && fl.length === 5, [st.length, fl.length]);
  ok('패스1 = 전 글자 웜브라운 .26em(#5A4634)', st.slice(0, 5).every(s => s.color === '#5A4634' && near(s.lw, 40 * 0.26, 1e-6)) && st.slice(0, 5).map(s => s.t).join('') === 'CRIT!');
  ok('패스2 = 전 글자 웜크림 .12em(#FFF8EC)', st.slice(5).every(s => s.color === '#FFF8EC' && near(s.lw, 40 * 0.12, 1e-6)) && st.slice(5).map(s => s.t).join('') === 'CRIT!');
  ok('패스 순서: 모든 외곽선 strokeText → 모든 내부링 strokeText → 모든 fillText',
    m.rec.all.indexOf('fillText') > m.rec.all.lastIndexOf('strokeText'));
  ok('패스3 그라데이션 = #FCD34D → #F59E0B', fl.every(f => f.style && f.style.grad && f.style.stops.length === 2 && f.style.stops[0][0] === 0 && f.style.stops[0][1] === '#FCD34D' && f.style.stops[1][0] === 1 && f.style.stops[1][1] === '#F59E0B'));
  ok('자간 .08em 트래킹 = 글자폭 24 + 40*.08 = 27.2px 간격', near(fl[1].x - fl[0].x, 27.2, 1e-6) && near(fl[4].x - fl[3].x, 27.2, 1e-6), (fl[1].x - fl[0].x).toFixed(3));
  ok('가운데 정렬 기준 = -(total/2) 에서 시작', near(fl[0].x, -(5 * 24 + 4 * 3.2) / 2, 1e-6), fl[0].x);
  ok('폰트 900 40px Jalnan 유지', /^900 40px /.test(m.ctx.font) && /Jalnan/.test(m.ctx.font));

  /* kind별 그라데이션 (levelup은 교차라 따로 검증) */
  for (const k of Object.keys(TABLE)) {
    if (k === 'levelup') continue;
    m = makeCtx();
    POP.drawCanvas(m.ctx, 'AB', 0, 0, { kind: k, size: 32, stars: false });
    const f0 = m.rec.fills[0].style.stops, f1 = m.rec.fills[1].style.stops;
    ok('Canvas ' + k + ' = ' + TABLE[k].join(' → '), f0[0][1] === TABLE[k][0] && f0[1][1] === TABLE[k][1] && f1[0][1] === TABLE[k][0] && f1[1][1] === TABLE[k][1], [f0[0][1], f0[1][1]]);
  }
  /* levelup 교차 */
  m = makeCtx();
  POP.drawCanvas(m.ctx, 'AB', 0, 0, { kind: 'levelup', size: 32, stars: false });
  ok('Canvas levelup 교차 = A 허니골드 · B 딥틸', m.rec.fills[0].style.stops[0][1] === '#FCD34D' && m.rec.fills[0].style.stops[1][1] === '#F59E0B' && m.rec.fills[1].style.stops[0][1] === '#14B8A6' && m.rec.fills[1].style.stops[1][1] === '#0F766E');

  /* 미지의 kind 폴백 hit */
  m = makeCtx();
  POP.drawCanvas(m.ctx, 'X', 0, 0, { kind: 'sky-blue-old', size: 32, stars: false });
  ok('Canvas 미지의 kind = hit 웜크림 폴백', m.rec.fills[0].style.stops[0][1] === '#FFF8EC' && m.rec.fills[0].style.stops[1][1] === '#F3E3C8');

  /* 부제 = combo 딥틸 */
  m = makeCtx();
  POP.drawCanvas(m.ctx, 'X', 0, 0, { kind: 'crit', size: 40, stars: false, sub: '강타' });
  const subFills = m.rec.fills.slice(-2);
  ok('Canvas 부제 = 딥틸(#14B8A6→#0F766E) 소형 글씨', subFills.every(f => f.style.stops[0][1] === '#14B8A6' && f.style.stops[1][1] === '#0F766E'));

  /* 별 스티커 */
  m = makeCtx();
  POP.drawCanvas(m.ctx, 'X', 0, 0, { kind: 'crit', size: 40 });
  const starStrokes = m.rec.stars;
  ok('별 스티커 3개 × 3패스(외곽선·내부링·채우기) = 9 stroke', starStrokes.length === 9, starStrokes.length);
  let starOk = true;
  for (let i = 0; i < 3; i++) {
    const a = starStrokes[i * 3], b = starStrokes[i * 3 + 1], c = starStrokes[i * 3 + 2];
    if (a.color !== '#5A4634' || b.color !== '#FFF8EC' || c.color !== 'grad') starOk = false;
  }
  ok('별 스티커 = 웜브라운 #5A4634 → 웜크림 #FFF8EC → 웜 그라데이션', starOk, starStrokes.map(s => s.color));
  ok('별 스티커 굵기 = R*.46 / R*.26 (첫 별 R = 40*.40*.56 = 8.96) 웜톤 비율 보존', near(starStrokes[0].lw, 16 * 0.56 * 0.46, 1e-6) && near(starStrokes[1].lw, 16 * 0.56 * 0.26, 1e-6), [starStrokes[0].lw, starStrokes[1].lw]);
  ok('Canvas 호출 전체에 순검정·순백 0', m.rec.strokes.concat(m.rec.fills).every(f => !['#18181B', '#FFFFFF', '#000000'].includes(String(f.color || (f.style && f.style.stops ? '' : '')))));
  ok('drawCanvas null ctx/text 안전', (() => { try { POP.drawCanvas(null, 'x', 0, 0); POP.drawCanvas(m.ctx, null, 0, 0); return true; } catch (e) { return false; } })());
}

/* ================================================================ 5) 소스 구조 회귀 (v123 보존) */
console.log('\n[5] 소스 구조 회귀 — 3패스 · 자간 · 쿨다운 · 오프셋 상수');
{
  ok('TRACK = 0.08 보존', /var TRACK = 0\.08;/.test(src));
  ok('strokeText 2패스 + fillText 1패스 = 3패스 구조', (src.match(/ctx\.strokeText\(/g) || []).length === 2 && (src.match(/ctx\.fillText\(/g) || []).length === 1);
  ok('DOM 페인트 순서 z-index -2 → -1 → 채우기', /::before\{-webkit-text-stroke:\.26em #5A4634;z-index:-2;\}/.test(src) && /::after\{-webkit-text-stroke:\.12em #FFF8EC;z-index:-1;\}/.test(src));
  ok('쿨다운 360ms · active 4개 상한 보존', src.indexOf('tnow - o._pop.t > 360') >= 0 && src.indexOf('active.length > 4') >= 0);
  ok('근접 수직 오프셋 상수 0.66 / 0.78 / 0.94 보존', src.indexOf('* 0.66') >= 0 && src.indexOf('* 0.78') >= 0 && src.indexOf('* 0.94 - 4') >= 0);
  ok('별 스티커 바깥 모서리 좌표(-.56/-.52/-.76) 보존', src.indexOf('st1{left:-.56em;top:-.44em') >= 0 && src.indexOf('st2{right:-.52em;top:-.42em') >= 0 && src.indexOf('st3{right:-.76em;bottom:-.42em') >= 0);
  ok('별 스티커 z-index -4 (글자 뒤) 보존', /\.cplp-star\{[^}]*z-index:-4/.test(src));
  ok('자간 .08em + 내부링 letter-spacing:0(겹침 0) 보존', /\.cplp-ch\{[^}]*letter-spacing:\.08em/.test(src) && /::before,#cplPopLayer \.cplp-ch::after\{[^}]*letter-spacing:0;/.test(src));
}

console.log('\n============================================================');
console.log('v127-pop-warm test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS: ' + FAILS.join(' | ')); process.exit(1); }
process.exit(0);
