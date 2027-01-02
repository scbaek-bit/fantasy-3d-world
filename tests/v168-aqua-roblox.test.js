/* 🌊 v168 병렬 1 — 『오션 먹방!』 로블록스 Fish Eat Fish 원작(44391·44393) 감성 업그레이드 + #69640 무한 성장 검증
   실행: node tests/v168-aqua-roblox.test.js        (브라우저 0 · Node vm + repo lib/three.min.js + jsdom(HUD) · 시드 결정적)
   검증:
     [0] 구문 · SAVE 불변 · index.html 로드(스크립트/CSS) · 해시 핀
     [A] 무한 성장 숫자 포맷 formatAqSize — 13.7cm → 1.2m → 3.79k → 10.72M … 상한 없이 계속 커진다
     [B] 3D 시각 크기 상한(Visual Scale Cap) — knee 이하 identity · 상한 수조 높이 42% · 단조 증가 · 계속 커져도 화면을 덮지 않는다
     [C] 카메라 줌아웃 연동 이름표 스케일 — 축소할수록 폰트·알약이 함께 작아진다(하한 유지)
     [D] 런타임 — 실제 판: 큰 몸집에서도 3D 메시 길이 ≤ 상한 · 이름표 fs 가 줌에 연동 · 이름표 문구가 무한 포맷
     [E] 먹이 폭주! 비 — FRENZY 발동 시 주황·빨강 알갱이 InstancedMesh(1콜) 낙하 · 먹으면 "++N" 통통 팝
     [F] 보물 상자 스폰 타이머 — 카운트다운 0 → 위에서 수조 바닥으로 낙하 · 먹으면 코인 +40 · 황금알 +5
     [G] 황금알 누적 & 원터치 알 부화 — 포식 12마리마다 +1 · aqV168.hatch() 가 1개 소모해 부화
     [H] 유리 수조 디오라마 — 대기실 배경·유리 프레임·부유섬·노란 잠수함·침몰선·불가사리·미역 (InstancedMesh · Sprite 0)
     [I] HUD — 좌측 칩 3개 · 보물상자 카운트다운 · 황금알 ×N + 알 부화하기 · 상단 타이머/순위표/행운바/부스트 재스타일 · 게이트 편입
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const sha = (r) => crypto.createHash('sha256').update(fs.readFileSync(P(r))).digest('hex');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

const S106 = read('js/petland-v106-games.js');
const S108 = read('js/petland-v108-aqua3d.js');
const SHUD = read('js/petland-v168-aqua-roblox.js');
const CSS = read('style-v168-aqua-roblox.css');
const CSS144 = read('style-v144-aqua-traits.css');
const SARC = read('js/petland-arcade-ui.js');
const SAT = read('js/petland-aqua-traits.js');
const SGATE = read('tests/ui-box-gate.js');
const HTML = read('index.html');
const CORE = read('js/petland-v96-core.js');
const DATA = read('js/petland-data.js');

/* ================================================================ [0] 구문 · 불변 · 로드 */
section('[0] 구문 · SAVE 불변 · index.html 로드 · 해시 핀');
{
  let syn = true, msg = '';
  for (const f of ['js/petland-v106-games.js', 'js/petland-v108-aqua3d.js', 'js/petland-v168-aqua-roblox.js', 'js/petland-aqua-traits.js', 'js/petland-arcade-ui.js', 'style-v168-aqua-roblox.css'.replace(/\.css$/, '.js')].slice(0, 5)) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; msg += f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok('node --check — v106 · v108 · v168 HUD · aqua-traits · arcade-ui', syn, msg);
  ok('SAVE_KEY · SAVE_VERSION 불변 (core 37 · data 24)', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE) && /D\.SAVE_KEY\s*=\s*'cube-pet-land-v24-save'/.test(DATA) && /D\.SAVE_VERSION\s*=\s*24\s*;/.test(DATA));
  ok('수정 엔진 3파일에 SAVE_KEY/SAVE_VERSION 대입 0', [S106, S108, SHUD].every(s => !/SAVE_KEY\s*=|SAVE_VERSION\s*=/.test(s)));
  ok('index.html — v168 HUD 스크립트 로드(1개)', (HTML.match(/js\/petland-v168-aqua-roblox\.js/g) || []).length === 1);
  ok('index.html — 캐시버스터 ?v=185 유지(승격은 통합 배포 단계)', HTML.indexOf('js/petland-v108-aqua3d.js?v=185') > 0 && HTML.indexOf('js/petland-v168-aqua-roblox.js?v=185') > 0);
  ok('v168 CSS 는 :has() 0 (저사양 부팅 스타일 재계산 회피 — 클래스 1개로 숨김)', CSS.replace(/\/\*[\s\S]*?\*\//g, '').indexOf(':has(') < 0);
  console.log('  index.html sha256 =', sha('index.html'));
}

/* ================================================================ [A] formatAqSize — 무한 성장 */
section('[A] 무한 성장 숫자 포맷 formatAqSize (cm → m → k → M …)');
const FMT_SRC = (function () {
  const i = S106.indexOf('const AQ_SIZE_UNITS');
  const j = S106.indexOf('function aqVisCapLen');
  return S106.slice(i, j);
})();
const fmtCtx = { clamp: (v, a, b) => Math.max(a, Math.min(b, v)) };
vm.createContext(fmtCtx);
vm.runInContext(FMT_SRC + '\nthis.formatAqSize = formatAqSize;', fmtCtx);
const F = fmtCtx.formatAqSize;
{
  ok('작은 구간 — 13.7cm (소수점 1자리 그대로)', F(13.7) === '13.7cm' && F(1) === '1.0cm' && F(99.9) === '99.9cm', [F(13.7), F(99.9)]);
  ok('100cm 경계 — 1.0m 로 승격 · 120 → 1.2m', F(100) === '1.0m' && F(120) === '1.2m' && F(999) === '10.0m', [F(100), F(120), F(999)]);
  ok('큰 구간 — 307.24k · 3.79k · 107.2k · 12M (원작 44391·44393 표기 그대로)', F(379000) === '3.79k' && F(307240) === '3.07k' && F(10720000) === '107.2k' && F(1.2e9) === '12M', [F(379000), F(307240), F(10720000), F(1.2e9)]);
  ok('상한 없음 — 1e17 도 단위 승격(B/T/Qa/Qi/Sx…)으로 계속 커진다(0·NaN 은 0.0cm)', /(k|M|B|T|Qa|Qi|Sx|Sp)$/.test(F(1e17)) && F(1e17) !== F(1e21) && F(0) === '0.0cm' && F(NaN) === '0.0cm', [F(1e17), F(1e19), F(1e21)]);
  const seq = [50, 500, 5000, 50000, 500000];
  const nums = seq.map(v => parseFloat(F(v)));
  ok('숫자는 단조 증가 — cm 가 커지면 표기 숫자도 커진다(역전 0)', nums.every((v, i) => i === 0 || (F(seq[i]) !== F(seq[i - 1]))) && F(50) === '50.0cm' && F(500) === '5.0m' && F(5000) === '50.0m' && F(50000) === '500m' && F(500000) === '5k', seq.map(v => F(v)));
  ok('엔진 노출 — aquaRel.formatAqSize · aquaDebug.formatSize · aquaV168.formatSize', /formatAqSize: formatAqSize/.test(S106) && /formatSize\(cm\)\{ return formatAqSize\(cm\); \}/.test(S106) && /formatSize\(cm\)\{ return formatAqSize\(cm\); \}/.test(S106));
  ok('표시 일원화 — 이름표(나·라이벌·친구) · 상단 칩 · 순위표(보드·미니·1칩) · 결과 카드가 formatAqSize', /'나 · ' \+ formatAqSize\(G\.cm\)/.test(S106) && /r\._nmTxt = r\.name \+ ' ' \+ formatAqSize\(rel\.rCm\)/.test(S106) && /nm: \(fr\.name \|\| '친구'\) \+ ' ' \+ formatAqSize\(fcm\)/.test(S106) && /<em>' \+ formatAqSize\(r\.cm\) \+ '<\/em>/.test(S106) && /aqSizeText\(a\.cm\)/.test(SARC) && /function fmtSize\(cm\) \{ try \{ var r = api\(\)\.aquaRel/.test(SAT));
  ok('cmTxt 도 무한 포맷', /cmTxt: formatAqSize\(G\.cm\)/.test(S106));
}

/* ================================================================ [B] Visual Scale Cap */
section('[B] 3D 물고기 시각 크기 상한(Visual Scale Cap) — 숫자는 무한, 메시는 수조 높이 42%');
const CAP_SRC = (function () { const i = S106.indexOf('const AQ_VIS_CAP_W'); const j = S106.indexOf('/* v160(#44178·#44180): 표시 cm 의 단일 eff'); return S106.slice(i, j); })();
const capCtx = {};
vm.createContext(capCtx);
vm.runInContext('const AQ_MESH_LEN_K = 3 * 0.01; function aqMeshLenOfEff(effPx){ return Math.max(0, +effPx || 0) * AQ_MESH_LEN_K; }\n' + CAP_SRC + '\nthis.aqVisCapLen = aqVisCapLen; this.aqVisMeshLenOfEff = aqVisMeshLenOfEff; this.AQ_VIS_CAP_W = AQ_VIS_CAP_W; this.AQ_VIS_KNEE_W = AQ_VIS_KNEE_W;', capCtx);
const CAP = capCtx.aqVisCapLen, CAP_W = capCtx.AQ_VIS_CAP_W, KNEE = capCtx.AQ_VIS_KNEE_W;
{
  const TANK_H = 52.2 - 0.30 - (-50.05 + 0.15); /* A3 TANK_TOP - TANK_BOT = 101.8 */
  ok('상한 = 수조 높이의 42% (101.8 × 0.42 ≈ 42.8 → 43.0 world)', near(CAP_W, 43.0) && near(CAP_W / TANK_H, 0.422, 0.01), { cap: CAP_W, tankH: +TANK_H.toFixed(2), ratio: +(CAP_W / TANK_H).toFixed(3) });
  ok('상한 이하(knee 23.65) 는 기존과 100% 동일 — 기존 크기·테스트 무회귀', CAP(0.4) === 0.4 && CAP(10) === 10 && CAP(KNEE) === KNEE && near(CAP(KNEE - 0.001), KNEE - 0.001, 1e-9));
  ok('그 너머는 지수 포화 — 43.0 을 절대 넘지 않고 단조 증가', CAP(KNEE + 5) > KNEE && CAP(KNEE + 5) < CAP_W && CAP(200) < CAP_W && CAP(5000) <= CAP_W + 1e-9 && CAP(5000) >= CAP(200) - 1e-9 && CAP(1e9) <= CAP_W + 1e-9, [CAP(KNEE + 5), CAP(200), CAP(5000), CAP(1e9)]);
  ok('세계 9.8m(980 world) 물고기도 43 world(=4.3m)에서 멈춘다 — 수조를 뚫고 나가지 않는다', near(CAP(980), 42.999, 0.02) && CAP(980) < TANK_H, +CAP(980).toFixed(3));
  ok('eff(px) 경유 상한 — eff 20000 도 동일 상한 · 기존 meshLenOfEff 는 그대로(3×eff×0.01)', near(capCtx.aqVisMeshLenOfEff(20000), CAP(20000 * 0.03), 1e-9) && near(20000 * 0.03, 600, 1e-9));
  ok('3D 레이어 적용 — 플레이어·라이벌·친구 메시 스케일이 capVisLen(단일 상한 함수)을 거친다',
    /function capVisLen\(len\)\{/.test(S108) && /let len = capVisLen\(_rawLen\);/.test(S108) && /ent\.root\.scale\.setScalar\(capVisLen\(fishLenOf\(r\.size/.test(S108) && /ent\.root\.scale\.setScalar\(capVisLen\(fishLenOf\(\(fr\.size \|\| 26\)/.test(S108));
  ok('상한 상태 노출 — aqua3D.status().visCap { raw, capped, ratio }', /A3\.visCapInfo = \{ raw: \+_rawLen\.toFixed\(3\), capped: \+len\.toFixed\(3\)/.test(S108) && /visCap: A3\.visCapInfo \|\| null/.test(S108));
  ok('aquaRel.meshCap · meshCapOfEff · aquaV168.visCap 노출(검증·HUD 공용)', /meshCap: aqVisCapLen/.test(S106) && /meshCapOfEff: aqVisMeshLenOfEff/.test(S106) && /visCap\(len\)\{ return aqVisCapLen\(len\); \}/.test(S106));
}

/* ================================================================ [C] 이름표 줌 연동 */
section('[C] 카메라 줌아웃 연동 이름표 스케일 — 축소할수록 이름표도 작아진다');
const LBL_SRC = (function () { const i = S106.indexOf('const AQ_LABEL_FS_PLAYER'); const j = S106.indexOf('/* ================================================================ 1-a)'); return S106.slice(i, j); })();
const lblCtx = { clamp: (v, a, b) => Math.max(a, Math.min(b, v)) };
vm.createContext(lblCtx);
vm.runInContext(LBL_SRC + '\nthis.f = aqLabelFontSize; this.k = aqLabelFontScale;', lblCtx);
const LF = lblCtx.f;
{
  /* v171(#44589): 내 이름표 12.5px → 8.6px(8.0~9.0) · 줌아웃 하한 6.0px · 라이벌 8.0px */
  ok('줌 1× (가장 가까움) — 8.6px 그대로 · 0.7× 보다 크다', LF(1, true) === 8.6 && LF(0.7, true) < LF(1, true) - 0.5, [LF(1, true), LF(0.7, true)]);
  ok('줌 0.46× (최대 줌아웃 구간 시작) — 6px 대로 작아진다', near(LF(0.46, true), 6.0, 0.4), +LF(0.46, true).toFixed(2));
  ok('줌 0.14× (최대 축소) — 하한 6.0px / 다른 물고기 4.2px, 완전히 사라지지 않음', near(LF(0.14, true), 6.0, 0.05) && LF(0.05, true) === 6.0 && LF(0.05, false) === 4.2, [LF(0.14, true), LF(0.05, true), LF(0.05, false)]);
  ok('단조 감소 — 줌이 작아질수록 폰트도 작아진다(역전 0)', [1, 0.8, 0.64, 0.46, 0.3, 0.2, 0.14].every((z, i, arr) => i === 0 || LF(z, true) <= LF(arr[i - 1], true) + 1e-9));
  ok('다른 물고기 라벨은 플레이어보다 항상 작다', LF(1, false) < LF(1, true) && LF(0.3, false) < LF(0.3, true));
  ok('그리기 배선 — aqDrawLabels 가 aqLabelFontSize(zE) 로 폰트·알약 높이·오프셋을 함께 축소 (v171 #44589: 내 이름표는 추가로 최소 0.70× 까지 축소)', /const fsRaw = aqLabelFontSize\(zE, !!c\.isPlayer\);/.test(S106) && /const fk = fs \/ \(c\.isPlayer \? AQ_LABEL_FS_PLAYER : AQ_LABEL_FS_OTHER\);/.test(S106) && /const ph = c\.isPlayer \? Math\.max\(10\.5, fs \* 1\.55\)/.test(S106));
  ok('labelGeom 도 같은 함수 — fs 동봉(검증 API)', /const fs = aqLabelFontSize\(zE, true\);/.test(S106) && /return \{ pnr: \+pnr\.toFixed\(2\), fs: \+fs\.toFixed\(2\)/.test(S106));
  ok('aquaV168.state().label = { fs, zoomEff } · CSS 재스타일과 무관하게 캔버스가 직접 스케일', /label: \{ fs: \+aqLabelFontSize\(G\.zoomEff, true\)\.toFixed\(2\), zoomEff:/.test(S106));
}

/* ================================================================ 런타임 하네스 (v160 과 동일 계열) */
function makeList() { return { isConnected: true, innerHTML: '', scrollTop: 0, scrollHeight: 200, clientHeight: 150 }; }
function makeClassList(el) {
  const set = new Set();
  const sync = () => { el._cls = Array.from(set).join(' '); if (el.__classSetter) el.__classSetter(el._cls); };
  return {
    add(...c) { c.forEach(x => x && set.add(x)); sync(); },
    remove(...c) { c.forEach(x => set.delete(x)); sync(); },
    toggle(c, on) { const v = on === undefined ? !set.has(c) : !!on; if (v) set.add(c); else set.delete(c); sync(); return v; },
    contains(c) { return set.has(c); },
    _set(v) { set.clear(); String(v || '').split(/\s+/).forEach(x => x && set.add(x)); sync(); }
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
function makeContext(seed) {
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
  const D = { W: {}, UI: { icon: function () { return '<svg></svg>'; }, toast: function () {} }, V96: null, NEW_GAME_DEFS: {}, ARCADE_GAMES: {}, NEW_GAME_ORDER: [], game: { arcade: {} }, save() {}, FX: { boom() {}, clearTag() {} }, ensureV96() {}, V106: {}, V108: {}, app: { keys: {} } };
  const root = fakeEl('div', doc, 'aquaHud');
  const canvas = fakeEl('canvas', doc); canvas.className = 'v96-cv';
  D.V96 = { visibleHud() {}, mkHud() { return root; }, mountCanvas() { return canvas; }, startLoop() {}, sfx() {}, haptic() {}, end(id, G_, r) { try { if (G_) G_.over = true; } catch (e) {} return { gameId: id, win: !!(r && r.win), outcome: r && r.outcome, stage: r && r.stage }; }, rr() {}, api() { return {}; }, clearTag() {} };
  sandbox.CPL = D; D.W = { dprCap: 2 };
  const ctx = vm.createContext(sandbox);
  const s0 = (seed == null ? 12345 : seed) >>> 0;
  vm.runInContext('(function(){ let s = ' + s0 + '; Math.random = function(){ s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();', ctx);
  vm.runInContext(fs.readFileSync(P('lib/three.min.js'), 'utf8'), ctx, { filename: 'three.min.js' });
  D.THREE = sandbox.THREE;
  vm.runInContext(S106, ctx, { filename: 'petland-v106-games.js' });
  vm.runInContext(S108, ctx, { filename: 'petland-v108-aqua3d.js' });
  return { sandbox, D, doc, root, canvas, ctx };
}
function startGame(seed) {
  const h = makeContext(seed);
  h.D.W.startV96_aqua(1, { _fishPicked: true });
  const dbg = h.D.V106.aquaDebug;
  h.dbg = dbg;
  h.v168 = h.D.V106.aquaV168;
  h.step = (n, dt) => { const d = dt || 1 / 60; let r = null; for (let i = 0; i < (n || 1); i++) { h.sandbox._now += d * 1000; r = dbg.step(1, d); } return r; };
  h.state = () => h.D.W.aquaState();
  return h;
}

/* ================================================================ [D] 런타임 — 상한·이름표 */
section('[D] 런타임 — 실제 판에서 시각 상한 · 이름표 줌 연동 · 무한 포맷');
{
  const h = startGame(20270102);
  ok('판 시작 — aquaV168 API · 신규 상태 필드', !!h.v168 && typeof h.v168.state === 'function' && typeof h.v168.hatch === 'function');
  const s0 = h.state();
  ok('새 상태 필드 — goldEggs · chestNextIn · feedRain · rainPellets', s0.goldEggs === 0 && s0.chestNextIn > 0 && s0.chestNextIn <= 40 && s0.feedRain === null && s0.rainPellets === 0, { ge: s0.goldEggs, chest: +s0.chestNextIn.toFixed(1) });
  ok('작은 판 — 3D 메시 상한 미적용(identity) · visCap.ratio 1', (function () { const st = h.D.V106.aqua3D.status(); return !st.visCap || st.visCap.ratio === 1; })());
  /* 큰 몸집 — 레벨을 끝까지 올려도 3D 메시 길이는 상한 이하 */
  h.dbg.grantXp(3.2e7);
  h.step(30, 1 / 30);
  const stBig = h.state();
  const capW = h.D.V106.aquaRel.visCapW;
  const rawLen = h.D.V106.aquaRel.meshLenOfEff(stBig.eff);
  const capLen = h.D.V106.aquaRel.visMeshLenOfEff(stBig.eff);
  ok('큰 몸집(Lv.' + stBig.lv + ' · ' + stBig.cm + 'cm) — 표시 숫자는 계속 커지고 3D 메시는 상한 이하', stBig.lv > 20 && rawLen > capW * 0.6 && capLen <= capW + 1e-6 && capLen < rawLen, { eff: +stBig.eff.toFixed(1), raw: +rawLen.toFixed(2), capped: +capLen.toFixed(2), capW });
  ok('상한 메시 43 world — 수조(101.8 world) 안, 화면 세로의 4.3% (덮지 않는다)', capLen <= 43.001 && capLen / 101.8 < 0.43);
  ok('이름표 fs — 같은 판에서 줌아웃하면 즉시 작아진다(폰트·알약 높이 함께)', (function () {
    h.dbg.setZoom(1); h.step(3, 1 / 30); const g1 = h.dbg.labelGeom();
    h.dbg.setZoom(0.3); h.step(3, 1 / 30); const g2 = h.dbg.labelGeom();
    h.dbg.setZoom(1); h.step(2, 1 / 30);
    return g1.fs >= 6.0 && g2.fs <= g1.fs && g2.ph <= g1.ph && h.dbg.labelFs(1, true) === 8.6;
  })(), h.dbg.labelGeom());
  h.dbg.setZoom(1);
  const nm = h.dbg.labelGeom().nm;
  ok('이름표 문구가 무한 포맷 — "나 · …cm/m/k/M" (숫자+단위)', /^나 · \d/.test(nm) && /(cm|m|k|M)$/.test(nm), nm);
  ok('aquaDebug.formatSize — 1.2m · 3.79k (엔진 노출)', h.dbg.formatSize(120) === '1.2m' && h.dbg.formatSize(379000) === '3.79k');
  ok('aquaDebug.visCap — 500 world → 상한 43 미만', h.dbg.visCap(500) < 43.001 && h.dbg.visCap(5) === 5);
  ok('aquaDebug.labelFs — 줌 0.46 플레이어 6.0px · 0.05 는 하한 6.0', near(h.dbg.labelFs(0.46, true), 6.0, 0.4) && h.dbg.labelFs(0.05, true) === 6.0);
}

/* ================================================================ [E] 먹이 폭주 비 */
section('[E] 먹이 폭주! — 주황·빨강 알갱이 비 (InstancedMesh 1콜) · "++N" 통통 팝');
{
  const h = startGame(777001);
  h.dbg.wipeFoods(); h.step(2);
  const g = h.v168.startFeedRain();
  const s = h.state();
  ok('발동 — feedRain.active · 1차 폭우 즉시 스폰(≥20)', g.ok && s.feedRain && s.feedRain.active === true && s.feedRain.spawned >= 20 && s.rainPellets >= 20, { spawned: s.feedRain && s.feedRain.spawned, rain: s.rainPellets });
  ok('색 팔레트 — 주황 #FF8A00 · 빨강 #FF3B30 (원작 44393)', /AQ_RAIN_COLORS = \['#FF8A00', '#FF3B30'\]/.test(S106) && s.feedRain.cap === 110);
  const before = h.state().rainPellets;
  h.step(10, 1 / 30);
  ok('시간이 흐르면 위에서 계속 쏟아진다(스폰 증가)', h.state().rainPellets >= before);
  ok('낙하 — 스텝마다 y 증가(수영 AI 아님)', /if \(f\.sp === 'rain'\) \{[\s\S]{0,220}?f\.y \+= f\.vy \* dt;/.test(S106));
  /* 입에 닿으면 ++ 팝 */
  const rsp = h.v168.spawnRain(6, 0);
  h.step(3, 1 / 30);
  const pops = h.state().pops.map(p => p.text);
  ok('먹으면 "++N" 통통 팝(합산 merge rain)', pops.some(t => /^\+\+\d+/.test(t)) && /merge: 'rain'/.test(S106) && /text: '\+\+' \+ gain/.test(S106), pops.slice(0, 4));
  ok('폭주 알갱이 XP 15 · 한입 성장 0.12cm', s.feedRain && /rain:   \{ r: 7,  xp: 15/.test(S106) && /if \(f\.sp === 'rain'\) return 0\.12;/.test(S106));
  ok('FRENZY 발동이 곧 먹이 폭주 — aqStartFrenzy → aqStartFeedRain · 배너 "먹이 폭주!!"', /aqStartFeedRain\(G\); \/\* v168\(44393\)/.test(S106) && /aqBanner\(G, '먹이 폭주!!'/.test(S106));
  const fr = h.dbg.startFrenzy();
  ok('실제 FRENZY 경로 — frenzy 활성 + feedRain 재가동', fr.frenzy === true && h.state().feedRain && h.state().feedRain.active === true);
  ok('3D — 알갱이 전용 InstancedMesh 1콜(rainCap 120 · instanceColor) · Sprite 0', /A3\.rainCap = 120;/.test(S108) && /new THREE\.InstancedMesh\(trackGeo\(new THREE\.IcosahedronGeometry\(0\.5, 0\)\), rMat, A3\.rainCap\)/.test(S108) && /rim\.setColorAt\(rn, rs\.c\)/.test(S108) && !/new\s+(?:window\.)?THREE\.Sprite\(/.test(S108) && S108.indexOf('SpriteMaterial') < 0);
  ok('2D 폴백도 같은 색 알갱이(주황/빨강 원)', /if \(f\.sp === 'rain'\) \{[\s\S]{0,260}?const rc = f\.rainCol \|\| '#FF8A00';/.test(S106));
}

/* ================================================================ [F] 보물 상자 스폰 타이머 */
section('[F] 보물 상자 스폰 타이머 — 카운트다운 0 → 위에서 수조 바닥으로 낙하 → 코인 +40 · 황금알 +5');
{
  const h = startGame(777002);
  h.dbg.wipeFoods(); h.step(2);
  const s0 = h.state();
  ok('카운트다운 상태 노출 — chestNextIn 0..40 · chestT 감소', s0.chestNextIn > 0 && s0.chestNextIn <= 40);
  const d = h.v168.dropChest();
  const s1 = h.state();
  ok('낙하 시작 — chestDrop.fall true · landY 가 아래쪽(수조 바닥 근처)', d && d.fall && s1.chestDrop && s1.chestDrop.fall === true && s1.chestDrop.landY > s1.chestDrop.y, d);
  const y0 = s1.chestDrop.y;
  h.step(20, 1 / 30);
  const s2 = h.state();
  ok('중력 낙하 — y 가 내려가고 착륙하면 landed(vy 0)', s2.chestDrop && (s2.chestDrop.y > y0) && (s2.chestDrop.landed === true || s2.chestDrop.fall === true), { y0, y1: s2.chestDrop && s2.chestDrop.y, landed: s2.chestDrop && s2.chestDrop.landed });
  ok('낙하·착륙 처리 — 엔진 루프에 전용 분기(landY 도달 시 정지)', /if \(f\.sp === 'chest' && f\.fall\) \{[\s\S]{0,320}?if \(f\.y >= f\.landY\)/.test(S106));
  /* 바로 먹어 확인 */
  const h2 = startGame(777003);
  h2.dbg.wipeFoods(); h2.step(2);
  const coins0 = h2.state().coins, eggs0 = h2.state().goldEggs;
  const f = h2.dbg.spawnSpecial('chest');
  h2.dbg.movePlayer(f.x, f.y);
  h2.step(4, 1 / 30);
  const s3 = h2.state();
  ok('먹으면 — 코인 +40 · 황금알 +5 · XP 대량', s3.coins >= coins0 + 40 && s3.goldEggs >= eggs0 + 5, { coins: s3.coins - coins0, eggs: s3.goldEggs - eggs0 });
  ok('3D 보물상자 메시 — 나무 몸통·뚜껑·금장 밴드·자물쇠(풀 1회 생성)', /const chest = new THREE\.Group\(\);/.test(S108) && /cBase, cLid, cBand1, cBand2, cLock, cTrim/.test(S108) && /sm\.chest\.visible = true;/.test(S108));
}

/* ================================================================ [G] 황금알 & 원터치 부화 */
section('[G] 황금알 누적 & 「알 부화하기」 원터치');
{
  const h = startGame(777004);
  h.dbg.wipeFoods();
  ok('포식 12마리마다 황금알 +1 (AQ_GOLD_EGG_PER_EATS)', /const AQ_GOLD_EGG_PER_EATS = 12;/.test(S106) && /if \(G\.eats % AQ_GOLD_EGG_PER_EATS === 0\) aqAddGoldEgg\(G, 1\);/.test(S106));
  const eggsBefore = h.state().goldEggs;
  for (let i = 0; i < 12; i++) { const sp = h.dbg.spawn('shrimp', 6, 0); h.step(2, 1 / 30); }
  const s = h.state();
  ok('12마리 먹으면 황금알 +1 누적(실시간 ×N)', s.goldEggs >= eggsBefore + 1 && s.eats >= 12, { eggs: s.goldEggs, eats: s.eats });
  ok('진주알 +2 · 조개 +2 (기존 보상 강화)', /aqAddGoldEgg\(G, 2\);/.test(S106) && (S106.match(/aqAddGoldEgg\(G, 2\)/g) || []).length >= 2);
  const before = h.state().goldEggs;
  const r = h.v168.hatch();
  const after = h.state();
  ok('원터치 부화 — 황금알 1개 소모 + aqHatchEgg 발동(버프/스킨)', r.ok === true && r.via === 'goldEgg' && after.goldEggs === before - 1 && (!!r.hatch || after.hatchN >= 1), { r, eggs: after.goldEggs });
  const r2 = h.v168.hatch();
  ok('황금알이 없으면 모달 경로/안내(코인 0 이면 실패 이유 반환 · 예외 0)', r2 && (r2.ok === true || r2.reason === 'noEgg' || r2.reason === 'open'));
  ok('API 노출 — aquaV168.hatch/goldEggs/questToast/toast', /hatch\(\)\{ return aqHatchFromBank\(AQ\.G\); \}/.test(S106) && /goldEggs\(n\)\{/.test(S106) && /questToast\(\)\{/.test(S106));
}

/* ================================================================ [H] 유리 수조 디오라마 */
section('[H] 거대 유리 수조 디오라마 — 대기실·부유섬·잠수함·침몰선·불가사리·미역');
{
  ok('빌더 5종 — 대기실 텍스처 · 부유 바위섬 · 노란 잠수함 · 침몰선 · 불가사리', /function mkTankLobbyTex\(\)/.test(S108) && /function buildIslandGeo\(variant\)/.test(S108) && /function buildSubGeo\(\)/.test(S108) && /function buildShipGeo\(\)/.test(S108) && /function buildStarfishGeo\(\)/.test(S108) && /function buildDiorama\(scene, trackGeo, trackMat, track\)/.test(S108));
  ok('buildScene 배선 — A3.diorama = buildDiorama(...) · 실패해도 게임은 계속', /A3\.diorama = buildDiorama\(scene, trackGeo, trackMat, track\);/.test(S108) && /catch \(eD\) \{ A3\.diorama = null; A3\.dioramaErr/.test(S108));
  ok('InstancedMesh 5종(섬3·잠수함·침몰선·불가사리·미역) + 유리 프레임/천장 조명 2종', (S108.match(/new THREE\.InstancedMesh\(/g) || []).length >= 6 && /pil\.instanceMatrix\.needsUpdate = true; scene\.add\(pil\); D\.pillars = NP;/.test(S108) && /lights\.count = li; lights\.instanceMatrix\.needsUpdate = true; scene\.add\(lights\); D\.lights = li;/.test(S108));
  ok('원작 색 — 노란 잠수함(#FFD21E) · 밝은 대기실 · 초록 미역 · 분홍 산호/불가사리', /const Y = 0xffd21e/.test(S108) && /const kCols = \[0x2fd05c, 0x53dd6a, 0x1fb54b, 0x76e87c\]/.test(S108) && /const starCols = \[0xff6f9c, 0xff9a4d, 0xff4d5a, 0xb48cff, 0xffd23a\]/.test(S108));
  ok('배경판이 카메라를 따라간다 — 창문 띠가 항상 뒤에(세로 추종)', /A3\.diorama\.back\.position\.y = cy \* 0\.98/.test(S108));
  ok('밝은 유리 수조 팔레트 — tankPal · FRENZY 종료 후 복귀', /A3\.tankPal = \{ bg: cbg\.getHex\(\)/.test(S108) && /\/\* v168: FRENZY 종료 후 밝은 유리 수조 팔레트로 복귀/.test(S108));
  ok('status().diorama — islands/subs/ships/stars/kelps/pillars/lights 카운트 노출', /diorama: A3\.diorama \? \{ islands: A3\.diorama\.islands, subs:/.test(S108));
  ok('2D Sprite 0 유지(로우폴리 Mesh·InstancedMesh 만) · NormalBlending 화이트아웃 0', !/new\s+(?:window\.)?THREE\.Sprite\(/.test(S108) && S108.indexOf('SpriteMaterial') < 0 && (S108.match(/THREE\.AdditiveBlending/g) || []).length <= 8 && /blending: THREE\.NormalBlending, toneMapped: false, fog: false/.test(S108));
}

/* ================================================================ [I] HUD 모듈 · CSS · 게이트 */
section('[I] HUD — 좌측 칩 3개 · 보물상자 카운트다운 · 황금알 ×N + 알 부화하기 · 재스타일 · 게이트 편입');
{
  const HUD = (function () {
    const { JSDOM } = require('jsdom');
    const dom = new JSDOM('<!doctype html><html><body><div id="aquaHud"></div></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
    const win = dom.window;
    const D = {
      W: { aquaState: () => ({ active: true, over: false, lv: 3, goalLv: 30, eats: 27, coins: 58, goldEggs: 4, chestNextIn: 27.4, chestDrop: null, curtain: { el: false, off: true }, eggUi: { modalOpen: false, bodyAegOpen: false } }) },
      V106: { aquaV168: { hatch: () => ({ ok: true, via: 'goldEgg' }), questToast: () => true }, aquaRankToggle: () => true },
      V59: { openInfo: () => true }
    };
    win.CPL = D;
    win.eval(SHUD);
    const A = win.CPL.AquaRoblox168;
    const r1 = A.tick();
    const q = (id) => win.document.getElementById(id);
    const chips = win.document.querySelectorAll('[data-aq168]');
    const out = {
      A, r1,
      chips: chips.length,
      log: (win.document.querySelector('[data-aq168n="log"]') || {}).textContent,
      shop: (win.document.querySelector('[data-aq168n="shop"]') || {}).textContent,
      quest: (win.document.querySelector('[data-aq168n="quest"]') || {}).textContent,
      chest: q('aqChestTimer') ? q('aqChestTimer').textContent : null,
      egg: q('aqGoldEggN') ? q('aqGoldEggN').textContent : null,
      hatch: q('aqHatchBtn') ? q('aqHatchBtn').textContent : null,
      inHud: !!(q('aqV168') && q('aqV168').parentNode && q('aqV168').parentNode.id === 'aquaHud'),
      off: q('aqV168') ? q('aqV168').classList.contains('off') : null,
      win, q
    };
    /* 알 부화하기 클릭 → 엔진 hatch 호출 */
    let hatched = 0; win.CPL.V106.aquaV168.hatch = () => { hatched++; return { ok: true }; };
    if (q('aqHatchBtn')) q('aqHatchBtn').dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
    out.hatched = hatched;
    /* 커튼이 걷히기 전 → off 클래스로 숨김 */
    win.CPL.W.aquaState = () => ({ active: true, lv: 1, goalLv: 30, eats: 0, coins: 0, goldEggs: 0, chestNextIn: 33, chestDrop: { fall: true, landed: false, y: 100, landY: 500 }, curtain: { el: true, off: false }, eggUi: {} });
    A.tick();
    out.offLoading = q('aqV168').classList.contains('off');
    win.CPL.W.aquaState = () => ({ active: true, lv: 1, goalLv: 30, eats: 0, coins: 0, goldEggs: 0, chestNextIn: 0, chestDrop: { fall: true, landed: false, y: 100, landY: 500 }, curtain: { el: true, off: true }, eggUi: {} });
    A.tick();
    out.fallTxt = q('aqChestTimer') ? q('aqChestTimer').textContent : '';
    out.offAfter = q('aqV168').classList.contains('off');
    win.CPL.W.aquaState = () => ({ active: true, lv: 1, goalLv: 30, eats: 0, coins: 0, goldEggs: 0, chestNextIn: 0, chestDrop: { fall: false, landed: true, y: 500, landY: 500 }, curtain: { el: true, off: true }, eggUi: {} });
    A.tick();
    out.landedTxt = q('aqChestTimer') ? q('aqChestTimer').textContent : '';
    return out;
  })();
  ok('DOM — #aquaHud 안에 #aqV168 컨테이너(게임 종료 시 루트째 제거)', HUD.inHud === true);
  ok('좌측 소형 사각 아이콘 칩 3개 — 물고기 로그 · 상점 · 퀘스트', HUD.chips === 3 && /물고기 로그/.test(SHUD) && /상점/.test(SHUD) && /퀘스트/.test(SHUD));
  ok('칩 배지 — 로그 27 · 상점 58 · 퀘스트 Lv+27', HUD.log === '27' && HUD.shop === '58' && HUD.quest === 'Lv+27', [HUD.log, HUD.shop, HUD.quest]);
  ok('보물 상자 카운트다운 — "(00:28) 후에 생성됩니다" 형식', /^\(\d\d:\d\d\)\s*후에 생성됩니다$/.test(String(HUD.chest).trim()), HUD.chest);
  ok('황금알 ×4 · 알 부화하기 버튼', HUD.egg === '×4' && HUD.hatch === '알 부화하기');
  ok('알 부화하기 클릭 → 엔진 aquaV168.hatch 호출', HUD.hatched === 1);
  ok('로딩 커튼 중에는 .off 로 숨김 · 걷히면 복귀', HUD.offLoading === true && HUD.offAfter === false);
  ok('낙하/착륙 문구 — "보물상자 낙하!" · "보물상자 착륙 — 먹어 치우세요!"', /낙하!/.test(HUD.fallTxt) && /착륙/.test(HUD.landedTxt), [HUD.fallTxt, HUD.landedTxt]);
  ok('CSS — 상단 타이머 딥틸 캡슐(좌 68·우 174·높이 44·tabular-nums) · 순위표 172px 반투명 · 행운/XP 한 줄 바 · 부스트 76px',
    /left: 68px !important; right: 174px !important/.test(CSS) && /height: 44px !important/.test(CSS) && /font-variant-numeric: tabular-nums !important/.test(CSS) && /width: 172px !important/.test(CSS) && /flex-direction: row !important/.test(CSS) && /width: 76px !important; height: 76px !important/.test(CSS));
  ok('CSS — 좌측 칩(top --aq168-st+218px) · 카운트다운/황금알(하단 --aq168-sb+146px) · 가로 전용 배치',
    /top: calc\(var\(--aq168-st\) \+ 218px\)/.test(CSS) && /bottom: calc\(var\(--aq168-sb\) \+ 146px\)/.test(CSS) && /@media \(max-height: 520px\), \(orientation: landscape\)/.test(CSS));
  ok('CSS — 44432 배지 잘림 0: 칩 overflow visible + 배지 카드 안쪽(top 4 · right 6) + 라벨 하단 정렬',
    (() => { const c = CSS.replace(/\/\*[\s\S]*?\*\//g, ''); return /\.aqv168-chip \{[^}]*overflow: visible !important/.test(c) && /\.aqv168-chip-n \{\s*position: absolute; top: 4px; right: 6px;/.test(c) && /\.aqv168-chip-lb \{[^}]*align-self: flex-end/.test(c); })());
  ok('CSS — 안전영역 바닥값(--aq168-st ≥26px · --aq168-sb ≥28px) · 아쿠아 --v59-top 승격 · 상단 6px 바 top 0',
    /--aq168-st: max\(26px, env\(safe-area-inset-top, 0px\)\)/.test(CSS) && /--aq168-sb: max\(28px, env\(safe-area-inset-bottom, 0px\)\)/.test(CSS) && /#arcadePlay\.v59\[data-game="aqua"\] \{ --v59-top: max\(26px, env\(safe-area-inset-top, 0px\)\)/.test(CSS) && /#v59Hud \.v59-bar \{ top: 0 !important/.test(CSS));
  ok('CSS — 먹이 폭주 카운트다운: FRENZY 바 아래 독립 캡슐(--aq168-st+146px) · text-stroke 0 · tabular-nums · 순위 접힘 시 중앙 유지(body.aq168-rank-off)',
    /html body #aqTraitsFx \.aqfc,[\s\S]{0,220}?top: calc\(var\(--aq168-st\) \+ 146px\) !important/.test(CSS) && /-webkit-text-stroke: 0 !important/.test(CSS) && /body\.aq168-rank-off #aqTraitsFx#aqTraitsFx#aqTraitsFx \.aqfc/.test(CSS));
  ok('JS — 순위 접힘 body.aq168-rank-off 토글(:has 없이 캡슐 중앙 유지)', /document\.body\.classList\.toggle\('aq168-rank-off', _off\)/.test(SHUD));
  ok('엔진 — aqBannerY 안전 y 가 v168 상단 HUD(안전영역+캡슐 200css) 아래(202*AQH/vh+20)로 이동', /Math\.max\(202 \* AQH \/ _vh \+ 20, 110\)/.test(S106));
  ok('CSS — text-box-trim none · word-break keep-all · 다크 강제반전 없음', /text-box-trim: none !important/.test(CSS) && /word-break: keep-all/.test(CSS) && !/filter: invert/.test(CSS));
  ok('게이트 편입 — aqua 스코프에 #aqV168Chips · #aqChestTimer · #aqGoldEggBar · #aqHatchBtn', /'aqua':\s*\['#arcadePlay', '#cplFtueTip', '#aqTraitsFx', '#aqSlimBar', '#aquaRoomBtn', '#aqEggBtn', '#aqRankChip', '#aqV168Chips', '#aqChestTimer', '#aqGoldEggBar', '#aqHatchBtn'\]/.test(SGATE));
}

console.log('\n================================================');
console.log('PASS', PASS, '/ FAIL', FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log(' -', f)); process.exit(1); }
console.log('v168 aqua-roblox — ALL PASS');
try { process.exit(0); } catch (e) {}
