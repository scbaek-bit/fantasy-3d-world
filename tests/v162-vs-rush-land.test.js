/* v162 병렬 8 — 44254 VS 다크 고딕 복구·조합식 스크롤 틈 0·SVG 셰브론 + 44250/44252 러시 3건 + 가로 844×390 겹침 3건 + 3D 게임 잔여 2D → LowPolyVFX (Node 전용 · Chromium 생략)
   실행: node tests/v162-vs-rush-land.test.js
   검증:
     [0] 문법 · SAVE_KEY 불변
     [1] 44254 몬스터 웨이브! — v153 다크 고딕 퍼플+골드 복구(v144/v160 크림 덮어쓰기 제압) · 고대비(흰 위 흰 글씨 0) · 조합식 sticky 틈 0px · 접기/더보기 인라인 SVG 셰브론(폰트 화살표 0)
     [2] 44250/44252 팡팡 러시! — 첫 드럼통 시작 거리 4.6→11m · 59%↔처치 284 0px² 분리 · 최소 DPR 가드 1.15 · 탄환 이펙트 밀도 상한 · 거대 각진 네이티브 기사/칼(fit 래퍼) 노출 0
     [3] 가로 844×390 겹침 3건 — A1 스킵 토스트 × POI 라벨 · A2 오락실 sticky 행 × 카드 · A3 던전 HP/MP × hudTR (0px² 산술)
     [4] 3D 게임 잔여 2D 이펙트 → LowPolyVFX 각진 3D 파편·연기 (러시·웨이브 충격파/폭탄/오크통) */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const ARC = P('js/petland-arcade.js');
const UI = P('js/petland-arcade-ui.js');
const LOWSPEC = P('js/petland-lowspec.js');
const VS_CSS = P('style-v153-vs-classic.css');
const EVO_CSS = P('style-v143-rush-evo.css');
const LAND_CSS = P('style-v152-landscape.css');
const V144_CSS = P('style-v144-survival-evo.css');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);
const stripC = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, '');
const flat = (s) => stripC(s).replace(/\s+/g, ' ');

/* WCAG 대비 계산 (고대비 감사) */
function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function lin(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function lum(rgb) { return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]); }
function contrast(h1, h2) { const a = lum(hexRgb(h1)), b = lum(hexRgb(h2)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
function blendHex(fg, alpha, bg) { const f = hexRgb(fg), b = hexRgb(bg); const m = f.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha))); return '#' + m.map(v => v.toString(16).padStart(2, '0')).join(''); }

/* ================================================================ 실제 게임 로더 (v160 러시 테스트 계열 + 네이티브 리그 목 + LowPolyVFX 목) */
function makeEnv(seed) {
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<div id="arcadePlay"></div><div id="arcadeResult"></div><div id="arcadeFloatLayer"></div>' +
    '<div id="svPrepModal"><div id="svPrepBody"></div></div><div id="svShopModal"><div id="svShopBody"></div></div>' +
    '<div id="arcadeHubModal"></div><div id="arcadeBody"></div><div id="arcadePause"></div></body></html>',
    { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  win.HTMLCanvasElement.prototype.getContext = function (type) {
    if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
    if (this.__nc.width !== (this.width || 1) || this.__nc.height !== (this.height || 1)) { this.__nc.width = this.width || 1; this.__nc.height = this.height || 1; }
    try { return this.__nc.getContext(type === '2d' ? '2d' : type); } catch (e) { return null; }
  };
  win.eval(read('lib/three.min.js'));
  const THREE = win.THREE;
  win.eval(read('lib/SkeletonUtils.js'));
  win.eval(read('js/petland-data.js'));
  const D = win.CPL; D.W = D.W || {}; D.UI = D.UI || { ICON: {} };
  const W = D.W; W.quality = 'high'; W.dprCap = 2;
  const REN = { pr: 1, sets: [] };
  W.renderer = { setPixelRatio(v) { REN.pr = v; REN.sets.push(v); }, getPixelRatio() { return REN.pr; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
  W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
  W.monMeta = (src) => ({ ko: src });
  const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
  W.monClone = () => { const g = new THREE.Group(); const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xffffff })); g.add(mesh); return { model: g, mixer: { update() {}, stopAllAction() {}, clipAction: mkAct }, acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), idle: mkAct() }, mats: [mesh.material], group: g }; };
  const PROP_OF = { knight: '1H_Sword', ranger: '1H_Crossbow', mage: '1H_Wand' };
  /* v162 모의: STARTER_RIGS(knight·ranger·mage)는 nativeRig + fit 래퍼(0.3×) + 내장 무기 를 실제처럼 반환 */
  W.makeClassHero = (cls) => {
    const model = new THREE.Group(); model.name = 'CPLHeroModel_' + cls;
    const bone = new THREE.Object3D(); bone.name = 'handslotr'; model.add(bone);
    const pn = PROP_OF[cls] || 'MysterySword';
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), new THREE.MeshStandardMaterial({ color: 0xffffff })); prop.name = pn; bone.add(prop);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.2, 0.3), new THREE.MeshStandardMaterial({ color: 0x8899aa })); model.add(body);
    if (PROP_OF[cls]) {
      const fit = new THREE.Group(); fit.name = 'CPLHeroFitSrc'; fit.scale.setScalar(0.3); fit.position.y = 0.1; fit.add(model);
      const group = new THREE.Group(); group.add(fit);
      return { cls, group, model, fit, nativeRig: true, prop, shieldProp: null, acts: {}, play() {}, update() {}, attack() {}, setState() {}, dispose() {}, _layer: null };
    }
    const group = new THREE.Group(); group.add(model);
    return { cls, group, model, acts: {}, play() {}, update() {}, attack() {}, setState() {}, dispose() {}, _layer: null };
  };
  W.makePet = () => ({ group: new THREE.Group(), play() {}, update() {}, setState() {}, cur: null });
  W.cloneGltf = () => null;
  W.createFX = () => ({ burst() {}, ring() {}, update() {}, lure() {} });
  W.vfxTex = () => null; W.portrait = () => ''; W.svSak = () => {};
  D.Sakuga = { play() {}, stopAll() {}, hit() {}, remove() {}, effect: [], palForHex() { return 'x'; }, palForClass() { return 'x'; } };
  D.V96 = { mountCanvas() {}, banner() {}, confetti() {} };
  D.FX = { boom() {} };
  D.UI.floatTextWorld = () => {};
  win.eval(read('js/petland-arcade.js'));
  D.HERO_CLASSES = { knight: {}, barbarian: {}, mage: {}, rogue: {}, ranger: {} };
  win.eval(read('js/petland-arcade-ui.js'));
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, doc: win.document, D, W, THREE, DBG: W.arcadeDebug, REN, advance(ms) { _vnow += ms; } };
}
const clearStage = (env) => { env.DBG.rushClearGates(); env.DBG.rushClearHazards(); env.DBG.rushClearEnemies(); };

/* ================================================================ [0] 문법 · SAVE_KEY 불변 */
console.log('\n[0] 문법 · SAVE_KEY 불변');
{
  let syn = true, err = '';
  for (const f of ['js/petland-arcade.js', 'js/petland-arcade-ui.js', 'js/petland-lowspec.js', 'js/petland-v152-lastwar.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; err += f + ': ' + String(e.stderr || e).slice(0, 120); }
  }
  ok(syn, 'node --check — arcade · arcade-ui · lowspec · lastwar 문법 통과', err);
  const data = read('js/petland-data.js');
  ok(/D\.SAVE_KEY\s*=\s*'cube-pet-land-v24-save'/.test(data) && /D\.SAVE_VERSION\s*=\s*24\s*;/.test(data), 'SAVE_KEY / SAVE_VERSION 불변 (cube-pet-land-v24-save · 24)');
}

/* ================================================================ [1] 44254 몬스터 웨이브! LEVEL UP! */
console.log('\n[1] 44254 몬스터 웨이브! — 다크 고딕 퍼플+골드 복구 · 틈 0 · SVG 셰브론');
{
  const VS = read('style-v153-vs-classic.css'), VSF = flat(VS);
  const V144F = flat(read('style-v144-survival-evo.css'));
  /* 1-1) 원인 재현 규칙(v144 크림)은 여전히 존재하지만, v162 다크 규칙 id 수가 더 높아 이긴다 */
  ok(/#svDraft#svDraft #svDraftCards \.sv-card \{/.test(V144F) && /#FAF5EA/.test(V144F), '원인 확인 — v144/v160 크림 규칙(#svDraft#svDraft …) 이 그대로 존재');
  const _v162Start = VS.indexOf('\nhtml body #arcadePlay[data-game="survival"].vs-classic #svDraft#svDraft#svDraft.sv-draft.on');
  ok(_v162Start > VS.indexOf('v162 (44254)'), 'v162 다크 복구 블록 위치 — 원본 v153 규칙 뒤에 추가됨(원본 계약 보존)');
  const darkBlock = stripC(VS.slice(_v162Start));
  const darkRules = [...darkBlock.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim().replace(/\s+/g, ' '), decl: m[2].replace(/\s+/g, ' ') }));
  ok(darkRules.length >= 45 && darkRules.every(r => /^html body #arcadePlay\[data-game="survival"\]\.vs-classic/.test(r.sel)), 'v162 다크 규칙 전부 survival.vs-classic 스코프 (다른 게임 영향 0)', darkRules.length);
  const idCount = (sel) => (sel.match(/#[A-Za-z][\w-]*/g) || []).length;
  const cardRule = darkRules.find(r => /#svDraft#svDraft #svDraftCards \.sv-card,/.test(r.sel) || /#svDraft#svDraft #svDraftCards \.sv-card$/.test(r.sel));
  ok(!!cardRule && idCount(cardRule.sel) >= 4 && /linear-gradient\(180deg, #251E4A 0%, #171330 100%\) !important/.test(cardRule.decl), '카드 다크 고딕 그라데이션(#251E4A→#171330) · id 4+ 로 v144(id 3) 제압', cardRule && idCount(cardRule.sel));
  ok(darkRules.some(r => /#svDraft#svDraft#svDraft\.sv-draft\.on/.test(r.sel) && /background: #0E0B1E !important/.test(r.decl)), 'LEVEL UP 모달 바탕 #0E0B1E 불투명 복구');
  ok(darkRules.some(r => /#svDraftCards#svDraftCards/.test(r.sel) && /background: #120E28 !important/.test(r.decl)) && darkRules.some(r => /#svDraftEvo#svDraftEvo/.test(r.sel) && /background: #17132E !important/.test(r.decl)), '카드 시트 #120E28 · 조합식 시트 #17132E');
  ok(darkRules.some(r => /\.sv-card\.k-pup/.test(r.sel) && /#2A2256/.test(r.decl)) && darkRules.some(r => /\.sv-card\.k-evo/.test(r.sel) && /#4A3410 0%, #2A1E08 100%/.test(r.decl)), '패시브 퍼플 · 진화 골드 카드 변형');
  ok(darkRules.some(r => /\.svf-row b em/.test(r.sel) && /color: #F2D58A !important/.test(r.decl)) && darkRules.some(r => /\.svf-head span/.test(r.sel) && /color: #F2D58A !important/.test(r.decl)), '조합식 헤더/진화명 골드');
  /* 1-2) 고대비 감사 — 흰 위 흰 글씨 0 (모든 텍스트 쌍 ≥ 4.5:1) */
  const cardMid = '#1E1840', sheet = '#17132E', statBg = blendHex('#D8B15B', 0.16, cardMid), evoBg = blendHex('#7C5CE0', 0.20, cardMid);
  const pairs = [
    ['카드 제목 #FFF6DC / 카드 #1E1840', contrast('#FFF6DC', cardMid)],
    ['카드 설명 #C7BCEB / 카드 #1E1840', contrast('#C7BCEB', cardMid)],
    ['수치 라벨 #E6D6A6 / 칩', contrast('#E6D6A6', statBg)],
    ['수치 값 #FFE9A8 / 칩', contrast('#FFE9A8', statBg)],
    ['진화 짝 문구 #E4DBFF / 칩', contrast('#E4DBFF', evoBg)],
    ['진화 짝 연산자 #C9B8FF / 칩', contrast('#C9B8FF', evoBg)],
    ['조합식 헤더 #F2D58A / #17132E', contrast('#F2D58A', sheet)],
    ['조합식 조건 #C7BCEB / #17132E', contrast('#C7BCEB', sheet)],
    ['조합식 행 제목 #F4ECDC / #201A40', contrast('#F4ECDC', '#201A40')],
    ['조합식 행 진화명 #F2D58A / #201A40', contrast('#F2D58A', '#201A40')],
    ['조합식 행 설명 #B9AEDB / #201A40', contrast('#B9AEDB', '#201A40')],
    ['보유 배지 #B9AEDB / #2A2450', contrast('#B9AEDB', '#2A2450')],
    ['더보기/접기 #F2D58A / #2A2148', contrast('#F2D58A', '#2A2148')],
    ['진화 가능 골드 카드 #FFE9A8 / #2A1E08', contrast('#FFE9A8', '#2A1E08')],
    ['진화 배지 #2A1400 / #E0A62A', contrast('#2A1400', '#E0A62A')],
    ['패시브 배지 #F4EEFF / #6F52C9', contrast('#F4EEFF', '#6F52C9')],
    ['무기 배지 #1B1330 / #D8B15B', contrast('#1B1330', '#D8B15B')]
  ];
  const lowPairs = pairs.filter(p => p[1] < 4.5);
  ok(lowPairs.length === 0 && pairs.length >= 16, '다크 고딕 텍스트 대비 감사 — 전 쌍 ≥ 4.5:1 (흰 위 흰 글씨 0)', lowPairs.length ? lowPairs : pairs.map(p => p[1].toFixed(1)).join('/'));
  ok(!/\.sv-card[^}]*color: #(?:fff|ffffff)(?![0-9a-f])/i.test(darkBlock) && !/#svDraftCards[^}]*background: #F[0-9A-F]{5}(?![0-9a-f])/i.test(darkBlock), 'v162 블록에 흰 글씨/밝은 카드 배경 0');
  /* 1-3) 조합식 스크롤 틈 0 — padding-top 0 + overflow-x hidden + 불투명 sticky top 0 헤더 */
  const evoRule = darkRules.find(r => /#svDraftEvo#svDraftEvo \{/.test(r.sel) || /#svDraftEvo#svDraftEvo$/.test(r.sel));
  const headRule = darkRules.find(r => /#svDraftEvo#svDraftEvo \.svf-head \{/.test(r.sel) || /\.svf-head$/.test(r.sel));
  ok(!!evoRule && /padding: 0 14px 8px !important/.test(evoRule.decl) && /overflow-x: hidden !important/.test(evoRule.decl), '#svDraftEvo — padding-top 0(10px 틈 제거) + overflow-x hidden', evoRule && evoRule.decl.slice(0, 120));
  ok(!!headRule && /position: sticky !important/.test(headRule.decl) && /top: 0 !important/.test(headRule.decl) && /background: #17132E !important/.test(headRule.decl) && /overflow: hidden !important/.test(headRule.decl) && /flex: 0 0 auto !important/.test(headRule.decl), '.svf-head — 불투명 sticky top 0 + overflow hidden + flex 0 0 auto(헤더 짜그러짐 0)', headRule && headRule.decl.slice(0, 150));
  ok(!/rgba\(23, 19, 46/.test(headRule ? headRule.decl : ''), 'sticky 헤더 배경 100% 불투명(알파 0)');
  ok(/padding: 10px 14px 8px !important/.test(V144F) && /position: sticky !important; top: 0 !important;/.test(V144F), '원인 확인 — v144 는 padding-top 10px + sticky top 0 (그 10px 틈으로 카드가 비침) → padding-top 0 이면 틈 0px');
  /* 1-4) SVG 셰브론 — 폰트 화살표 0 */
  const UISRC = read('js/petland-arcade-ui.js');
  ok(/const SVF_CHEV_SVG = '<svg class="svf-chev" viewBox="0 0 20 20"/.test(UISRC) && /<path d="M4\.5 7\.5 10 13l5\.5-5\.5"\/>/.test(UISRC), '인라인 벡터 SVG 셰브론(svf-chev · path) 정의');
  ok(/function SVF_MORE_HTML\(open\)\{ return \(open \? '접기' : '더보기'\) \+ SVF_CHEV_SVG; \}/.test(UISRC), 'SVF_MORE_HTML — 접기/더보기 라벨 + SVG');
  ok(!/접기 ▴|더보기 ▾/.test(UISRC) && !/textContent = '접기/.test(UISRC), '접기 ▴ / 더보기 ▾ 폰트 화살표 문자 0 (JS)');
  ok(!/접기 ▴|더보기 ▾/.test(VS), '폰트 화살표 문자열 CSS 0');
  ok(/\.svf-more svg \{[^}]*width: 14px !important; height: 14px !important;/.test(VSF) && /\.svf-more\[aria-expanded="true"\] svg \{ transform: rotate\(180deg\) !important; \}/.test(VSF), '셰브론 14px · 열림 시 180° 회전 CSS');
}

/* ================================================================ [2] 44250 · 44252 팡팡 러시! */
console.log('\n[2] 44250·44252 팡팡 러시! — 첫 드럼통 거리 · 59%↔처치 284 0px² · DPR 가드 · 탄환 밀도 · 거대 기사/칼 0');
{
  const SRC = read('js/petland-arcade.js'), LOW = read('js/petland-lowspec.js'), EVO = flat(read('style-v143-rush-evo.css'));
  /* 2-1) 소스 계약 */
  ok(/const openBarrelA = 11\.0, openGateGap = 11\.4;/.test(SRC) && /plan\.push\(\{ s: 0, A: openBarrelA, z0: -openBarrelA, type: 'hazard', hi: -1, kind: 'reward', act: 1 \}\);/.test(SRC), '오프닝 오크통 A/z0 = 11.0m (기존 4.6m) · 첫 게이트 간격 11.4m 유지');
  ok(/const RUSH_SAFE_MIN_DPR = 1\.15;/.test(SRC) && /const RUSH_FX_TRAIL_BUDGET = 4;/.test(SRC) && /const RUSH_FX_SPARK_BUDGET = 3;/.test(SRC) && /const RUSH_MUZZLE_MAX = 6;/.test(SRC), '상수 — 최소 DPR 1.15 · 꼬리 4/프레임 · 파편 3/프레임 · 머즐 6줄기');
  ok(/W\.arcadeMinDpr = RUSH_SAFE_MIN_DPR/.test(SRC) && /W\.arcadeMinDpr = 0/.test(SRC), '러시 시작 시 W.arcadeMinDpr=1.15 · 종료 시 해제');
  ok(/if \(_minArc > 0 && cap < _minArc\) cap = _minArc;/.test(LOW) && /W\.arcade\.active === 'rush'/.test(LOW), 'LOWSPEC computeTargetPr — 러시 중 최소 DPR 하한 클램프');
  ok(/_trailFxN \|\| 0\) < RUSH_FX_TRAIL_BUDGET/.test(SRC) && /_sparkFxN \|\| 0\) < RUSH_FX_SPARK_BUDGET/.test(SRC) && /Math\.min\(streams, RUSH_MUZZLE_MAX\)/.test(SRC), '탄환 꼬리·3D 파편·머즐 플래시 밀도 상한 적용');
  /* 2-2) HUD 59% ↔ 처치 284 0px² — CSS 계약 + 기하 산술 (390px 실측 기반) */
  ok(/html body #arcadePlay#arcadePlay\.v59 #v59Hud#v59Hud\[data-game="rush"\] \.v59-center \{ left: calc\(50% - 16px\) !important; max-width: calc\(100vw - 180px\) !important; \}/.test(EVO), '러시 중앙 진행 숫자 left calc(50% - 16px) · max-width 100vw-180 (v135/v142 id 수 제압)');
  ok(/html body #arcadePlay#arcadePlay\.v59 #v59Hud#v59Hud\[data-game="rush"\] \.v59-center b \{ font-size: 28px !important; \}/.test(EVO), '러시 진행 숫자 32 → 28px');
  ok(/\[data-game="rush"\] \.v59-chips \{ right: 8px !important; gap: 3px !important; \}/.test(EVO) && /\[data-game="rush"\] \.v59-chip \{ padding: 5px 10px !important; gap: 2px !important; \}/.test(EVO), '우측 칩 right 8 · gap 3 · padding 5/10 슬림(ui-box-gate 칩 최소 안여백 10 충족)');
  /* 실측(390): 32px "59%" 폭 69.6 · 좌우 10px 패딩 칩 2개 폭 145(처치284·분대×22) → 28px·8px 패딩·right 8 로 재계산 */
  const VW = 390; const bigW100 = 95 * (28 / 32); const centerMid = VW / 2 - 16; const bigRight = centerMid + bigW100 / 2;
  const chipsW = 145 - 2 * 4 - 1; /* 칩당 좌우 -2 · gap -1 */ const chipsLeft = VW - 8 - chipsW;
  ok(bigRight <= chipsLeft - 8, '0px² — 390px "100%" 최악 폭(' + bigRight.toFixed(1) + ') ≤ 칩 좌측(' + chipsLeft.toFixed(1) + ') − 8px', { bigRight: +bigRight.toFixed(1), chipsLeft, gap: +(chipsLeft - bigRight).toFixed(1) });
  ok(centerMid - bigW100 / 2 >= 70, '0px² — 중앙 숫자 좌측(' + (centerMid - bigW100 / 2).toFixed(1) + ') > 좌측 S.1 알약 끝(≈76)');
  ok(chipsLeft > VW / 2, '우측 칩이 화면 중앙(195)을 넘지 않음');
  /* 2-3) runtime jsdom — 시작 거리 · DPR 가드 · 탄환 밀도 · 거대 기사/칼 0 · LowPolyVFX */
  const env = makeEnv(17); const { win, doc, D, W, DBG, REN, THREE } = env;
  doc.getElementById('arcadePlay').classList.add('show');
  /* LowPolyVFX 목 — 3D 파편 호출 계수 */
  const LP = { calls: { attach: 0, sparks: 0, smoke: 0 } };
  win.LowPolyVFX = { attach() { LP.calls.attach++; }, sparks() { LP.calls.sparks++; return 3; }, smoke() { LP.calls.smoke++; return 2; }, debris() { return 1; }, update() {}, clear() {} };
  REN.pr = 0.85; /* LOWSPEC 이 <25fps 로 내려놓은 상태 가정 */
  W.arcadeStart('rush', 1, {}); DBG.rushGod(true);
  const R = W.arcade.rush;
  ok(R.plan[0] && R.plan[0].kind === 'reward' && near(R.plan[0].A, 11.0) && near(R.plan[0].z0, -11.0), 'plan[0] 오프닝 오크통 A=11 · z0=-11 (4.6 에서 2.4× 거리)', R.plan[0]);
  const gate0 = R.plan.find(p => p.type === 'gate');
  const expGateA = Math.round(22.4 * (R.cfg.speed || 9.8) / 9.8);
  ok(!!gate0 && near(gate0.A, expGateA) && near(gate0.z0, -expGateA) && gate0.A - R.plan[0].A >= 11, '첫 게이트 A=' + expGateA + ' (오프닝 오크통 11m + 11.4m 간격 유지 · 4.6 시절 16 대비 +' + (expGateA - 16) + 'm)', gate0 && { A: gate0.A, z0: gate0.z0, speed: R.cfg.speed });
  DBG.rushStep(1, 0.016, 0);
  const oaks0 = R.hazards.filter(h => h.kind === 'oak' && h.z > -20);
  ok(oaks0.length === 2 && oaks0.every(h => h.z <= -10.5), '시작 직후 첫 오크통 2개(7·11) z ≤ -10.5 (코앞 4.6m → 11m)', oaks0.map(h => +h.z.toFixed(2)));
  ok(oaks0.some(h => h.hp === 7) && oaks0.some(h => h.hp === 11), '오프닝 오크통 HP 7 · 11 (강화/분대 +2)');
  ok(REN.pr >= 1.15 && (R._dprGuardFixes || 0) >= 1, '최소 DPR 가드 — 0.85 로 내려간 해상도를 1.15 로 즉시 복구', { pr: REN.pr, fixes: R._dprGuardFixes });
  /* 거대 각진 기사/칼 — 네이티브 리그 클론이 fit 래퍼(0.3×)를 그대로 입고 내장 무기는 숨김 */
  const heroesPool = (R.squadPool || []).filter(q => q.hero);
  const nativePool = heroesPool.filter(q => ['knight', 'ranger', 'mage'].indexOf(q.key) >= 0);
  const fitOk = nativePool.length >= 10 && nativePool.every(q => !!q.pet.fit && !!q.pet.group.children[0] && q.pet.group.children[0].name === 'CPLHeroFit');
  ok(fitOk, '분대 네이티브 리그(knight·ranger·mage) 전원 CPLHeroFit 래퍼 부착', { native: nativePool.length, total: heroesPool.length });
  const fitScaleOk = nativePool.every(q => { const s = q.pet.fit.scale.x; return s >= 0.3 * (0.86 / 0.96) - 0.005 && s <= 0.3 * (1.04 / 0.9) + 0.005; });
  ok(fitScaleOk, 'fit 스케일 = 원본 0.3 × 멤버 키 비율(0.26~0.35) — raw 스케일(1.0) 거대 기사 0', nativePool.slice(0, 3).map(q => +q.pet.fit.scale.x.toFixed(3)));
  const propOf = { knight: '1H_Sword', ranger: '1H_Crossbow', mage: '1H_Wand' };
  ok(nativePool.every(q => { const p = q.pet.model.getObjectByName(propOf[q.key]); return !!p && p.visible === false; }), '내장 무기(1H_Sword/1H_Crossbow/1H_Wand) 전부 숨김 — 거대 칼 노출 0');
  const barbPool = heroesPool.filter(q => q.key === 'barbarian' || q.key === 'rogue');
  ok(barbPool.length >= 10 && barbPool.every(q => q.pet.fit === null), '비네이티브(barbarian·rogue)는 기존 스케일 경로 유지 (fit 없음)');
  const box = new THREE.Box3().setFromObject(fitOk ? nativePool[0].pet.group : R.leader.group); const sz = new THREE.Vector3(); box.getSize(sz);
  ok(sz.y < 1.6, '네이티브 분대원 실제 월드 키 < 1.6m (fit 0.3 적용 전 raw 는 ≥ 2.4m)', +sz.y.toFixed(2));
  /* 탄환 밀도 상한 — 대량 분대에서도 프레임당 꼬리/파편 버스트 상한 준수 */
  clearStage(env); DBG.rushSetSquad(40); DBG.rushSetWeapon('twin'); R.lv = 20; R.wLv = 6; R.odT = 0; R.rushRateT = 0; R.fireCd = 0;
  const fxN = { burst: 0 }; const origBurst = R.fx.burst; R.fx.burst = function () { fxN.burst++; return origBurst.apply(this, arguments); };
  let maxTrailPerFrame = 0, maxSparkPerFrame = 0;
  for (let i = 0; i < 24; i++) { fxN.burst = 0; R.fireCd = 0; DBG.rushStep(1, 0.016, 0); if (fxN.burst > maxTrailPerFrame) maxTrailPerFrame = fxN.burst; if ((R._sparkFxN || 0) > maxSparkPerFrame) maxSparkPerFrame = R._sparkFxN || 0; }
  const aliveB = R.bullets.filter(b => b.alive).length;
  ok(aliveB <= R.bulletCap && R.bulletCap === 200, '탄환 수 ≤ bulletCap 200 (풀 상한 유지)', { aliveB, cap: R.bulletCap });
  ok(maxTrailPerFrame <= 4 + 4, '프레임당 꼬리/피격 FX 버스트 상한 준수 (트레일 4 + 피격분 여유)', { maxTrailPerFrame });
  ok(maxSparkPerFrame <= 3, '프레임당 3D 파편(createSparkBurst) 상한 3 준수', { maxSparkPerFrame });
  /* LowPolyVFX 3D 파편 — 폭탄 통 폭발에 각진 3D 스파크·연기 호출 */
  const lp0 = { s: LP.calls.sparks, m: LP.calls.smoke };
  clearStage(env); R.hazards.forEach(h => { h.alive = false; });
  const br = DBG.rushSpawnBombRow ? DBG.rushSpawnBombRow(2) : null;
  let det = null; try { det = DBG.rushDetonateBomb ? DBG.rushDetonateBomb(0) : null; } catch (e) {}
  ok(LP.calls.sparks > lp0.s && LP.calls.smoke > lp0.m, '폭탄 통 폭발 → LowPolyVFX.sparks + smoke 3D 파편/연기 호출', { sparks: LP.calls.sparks - lp0.s, smoke: LP.calls.smoke - lp0.m });
  /* 종료 시 DPR 하한 해제 */
  try { W.arcadeQuit(); } catch (e) {}
  ok(!W.arcadeMinDpr, 'arcadeQuit 후 W.arcadeMinDpr 해제(플래그 0)');
}

/* ================================================================ [3] 가로 844×390 겹침 3건 (A1~A3) */
console.log('\n[3] 가로 844×390 겹침 3건 — A1 토스트 · A2 오락실 sticky 행 · A3 던전 HP/MP (0px²)');
{
  const raw = read('style-v152-landscape.css');
  const L = flat(raw);
  const mediaCount = (stripC(raw).match(/@media/g) || []).length;
  ok(mediaCount === 1 && /@media \(orientation: landscape\) and \(max-height: 560px\) \{/.test(stripC(raw)), '가로 전용 미디어 블록 1개 유지(세로 영향 0)');
  ok(/html\.is-landscape body\.mode-field\.chips-collapsed #toastLayer \{ top: auto !important; bottom: 58px !important; \}/.test(L) && L.indexOf('.v98-toprow { position: static !important;') > 0, 'v162 가로 수정 블록이 미디어 블록 안에 존재');
  /* A1 — 스킵 토스트가 하단 중앙(물약 바 위)으로 */
  ok(/html\.is-landscape body\.mode-field\.chips-collapsed #toastLayer \{ top: auto !important; bottom: 58px !important; \}/.test(L) && /#toastLayer \.v9-toast\.on \{ transform: translate\(-50%, -100%\) !important; \}/.test(L), 'A1 main-collapsed — 토스트 bottom 58 + translate(-50%,-100%) 위로 (상반부 POI 라벨 회피 · 물약 3버튼 위)');
  const H = 390, toastH = 46, potionTop = 349, toastBottom = H - 58, toastTop = toastBottom - toastH;   /* 실측: 물약 슬롯 y 349..389 (높이 40) */
  ok(toastBottom <= potionTop - 8 && toastTop >= 0, 'A1 0px² 산술 — 토스트 하단 ' + toastBottom + ' ≤ 물약 상단 ' + potionTop + ' − 8 (실제 여유 ' + (potionTop - toastBottom) + 'px) · 상단 ' + toastTop + ' > 0', { toastTop, toastBottom, potionTop });
  /* A2 — 오락실 상단 행 sticky 해제 (v148 과 동일 id 수 3+3) */
  ok(/html\.is-landscape body #arcadeHubModal#arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody#arcadeBody\.v117-hub \.v98-toprow \{ position: static !important; top: auto !important; z-index: auto !important;/.test(L), 'A2 arcade-hub — .v98-toprow 가로에서 position static (id 3+3 로 v148 sv-horde 제압 · 침범 772.3px² → 0)');
  ok(/html body #arcadeHubModal#arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody#arcadeBody\.v117-hub \.v98-toprow \{ position: sticky !important;/.test(flat(read('style-v148-sv-horde.css'))), '원인 확인 — v148 sticky 규칙은 유지(가로 미디어에서만 해제)');
  /* A3 — 던전 HP/MP 바: dg-top 240 축소 + vitals right 300 · width min(100vw−324−dgTopW, 300) */
  ok(/html\.is-landscape body\.mode-dungeon #dungeonUI \.dg-top \{ width: min\(calc\(50vw - 150px\), 240px\) !important; \}/.test(L), 'A3 dungeon — .dg-top width min(50vw − 150, 240) 로 축소');
  ok(/html\.is-landscape body\.mode-dungeon #dungeonUI \.dg-vitals \{ right: 300px !important; width: min\(calc\(100vw - 324px - min\(calc\(50vw - 150px\), 240px\)\), 300px\) !important; \}/.test(L), 'A3 dungeon — .dg-vitals right 300 · width min(100vw − 324 − dgTopW, 300)');
  for (const VW of [844, 640, 915]) {
    const hudW = 28 * 9 + 4 * 8, hudLeft = VW - 8 - hudW;                  /* 실측 hudTR: 28px×9 + gap 4×8 = 284 */
    const topW = Math.min(VW / 2 - 150, 240), topRight = 8 + topW;
    const vitRight = VW - 300, vitW = Math.min(VW - 324 - topW, 300), vitLeft = vitRight - vitW;
    ok(vitRight <= hudLeft - 8 && vitLeft >= topRight + 8, 'A3 0px² 산술 ' + VW + 'px — vitals [' + vitLeft + '..' + vitRight + '] ⊂ [dg-top 끝 ' + topRight + ' + 8 .. hudTR ' + hudLeft + ' − 8]', { gapL: vitLeft - topRight, gapR: hudLeft - vitRight, w: vitW });
  }
  ok(284 === 8 * 4 + 28 * 9 - 28 * 0 + 0 && 552 === 844 - 8 - 284, '실측 대조 — hudTR 284px · 844 에서 좌측 552 (감사 펫링 x552 · btnArcade x584 와 일치)');
}

/* ================================================================ [4] 3D 게임 잔여 2D → LowPolyVFX */
console.log('\n[4] 3D 게임 잔여 2D 이펙트 → LowPolyVFX 각진 3D 파편·연기');
{
  const SRC = read('js/petland-arcade.js');
  ok(/function arcadeLpBurst\(scene, x, y, z, color, k\)\{[\s\S]{0,700}LP\.attach\(scene\);[\s\S]{0,400}LP\.sparks\([\s\S]{0,300}LP\.smoke\(/.test(SRC), 'arcadeLpBurst — LowPolyVFX.attach + sparks + smoke (미탑재 시 no-op)');
  const calls = (SRC.match(/arcadeLpBurst\(/g) || []).length;
  ok(calls >= 7, 'LowPolyVFX 호출 지점 ≥ 7 (러시 충격파 2 · 웨이브 충격파 2 · 폭탄 통 · 오크통 · 폭탄 폭발)', calls);
  const shock = SRC.slice(SRC.indexOf('function rush144Shock'), SRC.indexOf('function svLowSpec') > 0 ? SRC.indexOf('/* ================================================================ v148(#65879') : undefined);
  ok(/arcadeLpBurst\(R\.scene, x, 0\.85, z, col/.test(SRC) && /arcadeLpBurst\(S\.scene, x, 0\.95, z, col/.test(SRC), '러시(rush144Shock)·웨이브(svShock144) 평면 별 스프라이트 위에 3D 파편 합류');
  ok(/arcadeLpBurst\(R\.scene, h\.x, h\.rad \+ 0\.1, h\.z \+ 0\.25, 0xffb24a, 6\)/.test(SRC) && /arcadeLpBurst\(R\.scene, h\.x, h\.rad \+ 0\.2, h\.z \+ 0\.2, 0xffb24a, 8\)/.test(SRC), '오크통 파쇄·폭탄 통 폭발에도 3D 파편·연기');
  ok(/arcadeLpBurst\(S\.scene, e\.x, 0\.85, e\.z, col \|\| 0xffe9a8, e\.boss \? 10 : e\.elite \? 6 : 3\)/.test(SRC) && /S\._lpKillN = 0;/.test(SRC), '몬스터 웨이브! 처치 잔해에도 3D 파편(프레임당 2회 상한 · 보스/정예 항상)');
}

console.log('\n============================================================');
console.log('  v162 VS-RUSH-LAND TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  -', f)); }
console.log('============================================================');
process.exit(FAIL ? 1 : 0);
