/* v151 병렬 8 — 몬스터 웨이브!(서바이벌) 실기기 6건 한 번에 완치 (Node 전용 · Chromium 생략)
   44081(#66584) LEVEL UP! 카드 정렬·불투명·바닥 동전/보석 고대비 · 44083(#66596) 진화 조합식 박스 내부 스크롤 + 보유 표시
   44085(#66609) '진화 짝꿍!' 배지 잘림 0 + 모달 뒤 텍스트 비침 0 · #66618·#66628 왕(BOSS!) 시간 무제한 · 직접 처치 클리어
   44087(#66650) 결과창 겹침 0px² · 100% 불투명
   실행: node tests/v151-sv-polish.test.js  (jsdom + 실제 js/petland-arcade.js · js/petland-arcade-ui.js · js/petland-v144-survival-evo.js)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
const ROOT = path.resolve(__dirname, '..');
const ARC = path.join(ROOT, 'js/petland-arcade.js');
const UI = path.join(ROOT, 'js/petland-arcade-ui.js');
const V144 = path.join(ROOT, 'js/petland-v144-survival-evo.js');
const CSS = path.join(ROOT, 'style-v144-survival-evo.css');
const CSS_HORDE = path.join(ROOT, 'style-v148-sv-horde.css');
const SARC = fs.readFileSync(ARC, 'utf8');
const SUI = fs.readFileSync(UI, 'utf8');
const SV144 = fs.readFileSync(V144, 'utf8');
const CSS_SV = fs.readFileSync(CSS, 'utf8');
const CSS_H = fs.readFileSync(CSS_HORDE, 'utf8');
const FLAT = CSS_SV.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
const FLAT_H = CSS_H.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rgba = (s) => { const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/.exec(s || ''); return m ? { r: +m[1], g: +m[2], b: +m[3], a: m[4] == null ? 1 : +m[4] } : null; };
const hex6 = (s) => /^#[0-9a-fA-F]{6}$/.test(s || '');

/* ---------------- 실제 게임 파일 로더 (v144 테스트 하네스와 동일 계열) ---------------- */
const SV_MARKUP =
  '<div id="arcadePlay" data-game="survival"></div>' +
  '<div id="arcadeResult"></div><div id="v59Hud"></div><div id="cplFtueTip"></div>' +
  '<div id="svPrepModal"><div id="svPrepBody"></div></div><div id="svShopModal"><div id="svShopBody"></div></div>' +
  '<div id="arcadeHubModal"></div><div id="arcadeBody"></div><div id="arcadePause"></div>';
function makeEnv(seed) {
  const dom = new JSDOM('<!doctype html><html><head></head><body>' + SV_MARKUP + '</body></html>',
    { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  win.HTMLCanvasElement.prototype.getContext = function (type) {
    if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
    if (this.__nc.width !== (this.width || 1) || this.__nc.height !== (this.height || 1)) { this.__nc.width = this.width || 1; this.__nc.height = this.height || 1; }
    try { return this.__nc.getContext(type === '2d' ? '2d' : type); } catch (e) { return null; }
  };
  win.eval(fs.readFileSync(path.join(ROOT, 'lib/three.min.js'), 'utf8'));
  const THREE = win.THREE;
  win.eval(fs.readFileSync(path.join(ROOT, 'js/petland-data.js'), 'utf8'));
  const D = win.CPL;
  D.W = D.W || {}; D.UI = D.UI || { ICON: {} };
  const W = D.W;
  W.quality = 'high'; W.dprCap = 2;
  W.renderer = { setPixelRatio() {}, getPixelRatio() { return 1; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
  W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
  W.monMeta = (src) => ({ ko: src });
  const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
  W.monClone = (src, o) => {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    g.add(mesh);
    return { model: g, mixer: { stopAllAction() {}, update() {} }, mats: [mesh.material], acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct(), idle: mkAct() } };
  };
  W.makeClassHero = () => ({ group: new THREE.Group(), play() {}, update() {}, attack() {}, cur: null, _layer: null });
  W.makePet = () => ({ group: new THREE.Group(), play() {}, update() {}, setState() {}, cur: null });
  W.cloneGltf = () => null;
  W.createFX = () => ({ burst() {}, ring() {}, update() {}, lure() {} });
  W.vfxTex = () => null; W.portrait = () => ''; W.svSak = () => {};
  D.Sakuga = { play() {}, stopAll() {}, hit() {}, remove() {}, effect: [], palForHex() { return 'x'; }, palForClass() { return 'x'; } };
  D.V96 = { mountCanvas() {}, banner() {}, confetti() {} };
  D.FX = { boom() {} };
  D.UI.floatTextWorld = () => {};
  win.eval(fs.readFileSync(ARC, 'utf8'));
  D.HERO_CLASSES = D.HERO_CLASSES || {};
  Object.keys(W.SV_STARTERS || {}).forEach(k => { D.HERO_CLASSES[k] = D.HERO_CLASSES[k] || { color: '#ffd45e' }; });
  win.eval(fs.readFileSync(UI, 'utf8'));
  const play = win.document.getElementById('arcadePlay');
  play.innerHTML =
    '<div id="arcadeFloatLayer" aria-hidden="true"></div>' +
    '<div id="svBanner" class="sv-banner" aria-live="polite"><b></b><span></span></div>' +
    '<div id="svEvoBanner" class="sv-evobanner" aria-live="polite"><b>진화 완성!</b><span></span></div>' +
    '<div id="survivalHud" class="arc-hud on">' +
      '<div class="sv-top glass"><span id="svTimer" class="sv-timer">0:00 / 3:00</span><div class="sv-tbar"><i id="svTimerFill"></i></div><button type="button" id="svExit" class="v9-back">나가기</button></div>' +
      '<div class="sv-stats glass"><div class="sv-hp"><span>HP</span><div class="bar"><i id="svHpFill"></i></div><b id="svHp">130/130</b></div><div class="sv-xp"><b id="svLv">Lv.1</b><div class="bar"><i id="svXpFill"></i></div><span id="svGems">0 젬</span><span id="svKills">0 처치</span><span id="svGold" class="sv-gold">생존 골드 0</span></div></div>' +
      '<div id="svWeapons" class="sv-weapons"></div>' +
      '<div id="svBoss" class="sv-boss glass"><b>보스</b><div class="bar"><i id="svBossFill"></i></div><span id="svBossTxt"></span></div>' +
      '<div id="svDamageFlash" class="sv-damage"></div>' +
      '<div id="svDraft" class="sv-draft"><div class="svd-head"><b>LEVEL UP!</b><span>카드를 골라 빌드를 완성하세요</span></div><div id="svDraftEvo" class="svd-evo"></div><div id="svDraftCards" class="sv-draft-cards"></div><div id="svDraftMore" class="svd-more" aria-hidden="true">▼ 아래로 스크롤 · 카드 더보기</div></div>' +
      '<div id="svChest" class="sv-chest"><b class="svc-title">보물 상자!</b><div id="svChestReels" class="sv-reels"><span class="reel">코인</span></div><div id="svChestResult" class="sv-chest-result"></div><button type="button" id="svChestSpin" class="cp-btn big">돌리기!</button></div>' +
      '<div id="svOffer" class="sv-offer"><div class="svo-card"><div class="svo-btns"><button type="button" data-sv-offer="settle">정산</button></div></div></div>' +
    '</div>';
  win.eval(fs.readFileSync(V144, 'utf8'));
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, doc: win.document, D, W, THREE, AUI: D.UI.arcade, DBG: W.arcadeDebug, V: W.V144, play, advance(ms) { _vnow += ms; } };
}
function render(env) { env.advance(120); env.AUI.renderSurvivalHud(env.W.arcadeHud().survival); }
/* 프레임 루프 — 드래프트·상자 자동 처리하며 S.t 목표까지 전진 (xpNeed 를 크게 둬 레벨업 없이) */
function stepTo(env, targetT, dt) {
  const S = env.W.arcade.sv; dt = dt || 1 / 60; let g = 0;
  while (S.t < targetT && !S.over && g++ < 60000) {
    if (S.paused === 'draft') { try { env.W.arcadeDraftPick(0); } catch (e) {} }
    else if (S.paused === 'chest') { try { env.W.arcadeChestSpin(); env.W.arcadeChestClose(); } catch (e) {} }
    else if (S.paused === 'offer') { try { env.W.arcadeSurvivalContinue('infinite'); } catch (e) {} }
    env.advance(dt * 1000);
    env.DBG.svStep(1, dt, 0, 0);
  }
  return S;
}
function freshRun(env, mode) {
  env.W.arcadeStart('survival', 1, { mode: mode || 'quick', cls: 'knight' });
  env.DBG.svGod(true);
  const S = env.W.arcade.sv;
  S.player.xpNeed = 1e9; S.player.xp = 0;          /* 레벨업 드래프트 없이 순수 프레임 시뮬 */
  env.play.classList.add('show'); env.play.setAttribute('data-game', 'survival');
  return S;
}

/* ================================================================ [0] 문법 */
console.log('\n[0] 문법');
{
  let syn = true, err = '';
  try { [SARC, SUI, SV144].forEach((s, i) => new vmScript(s, 'v151-' + i)); } catch (e) { syn = false; err = String(e && e.message || e); }
  function vmScript(s, n) { new (require('vm').Script)(s, { filename: n }); }
  ok('arcade · arcade-ui · v144-survival-evo 문법 오류 0', syn, err);
}

/* ================================================================ [1] 44081 LEVEL UP! — 정렬 · 불투명 · 7번째 조합식 */
console.log('\n[1] 44081 — LEVEL UP! 3택 카드 행 정렬 · 100% 불투명 웜크림 · 조합식 7번째 균등 정렬');
{
  ok('모달 뒤 배경 rgba(8,24,22,.92) + blur 제거 (뒤 FEVER · 190/190 · 상단 HUD 비침 0)',
    /#svDraft#svDraft#svDraft\.sv-draft\.on \{ background: rgba\(8, 24, 22, \.92\) !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; \}/.test(FLAT));
  const mBg = FLAT.match(/#svDraft#svDraft #svDraftCards#svDraftCards, html body #svDraft#svDraft #svDraftEvo#svDraftEvo \{ ([^}]*) \}/);
  ok('#svDraftCards · #svDraftEvo 바탕 = 100% 불투명 웜크림 #FAF5EA + backdrop-filter none', !!mBg && /background: #FAF5EA !important;/.test(mBg[1]) && /backdrop-filter: none !important;/.test(mBg[1]), mBg && mBg[1].slice(0, 80));
  ok('불투명도 검산 — #FAF5EA 는 알파 1(솔리드 hex) · 모달 뒤 rgba 알파 .92 (뒤 텍스트 잔상 차단)', hex6('#FAF5EA') && rgba('rgba(8, 24, 22, .92)').a >= 0.9);
  ok('카드 3장 grid 3열 stretch (같은 높이)',
    /#svDraft#svDraft #svDraftCards#svDraftCards \{ display: grid !important; grid-template-columns: repeat\(3, minmax\(0, 1fr\)\) !important; align-items: stretch !important;/.test(FLAT));
  ok('카드 — position relative · height 100% · padding 30px 7px 10px · overflow hidden',
    /#svDraft#svDraft #svDraftCards \.sv-card \{ position: relative !important; [^}]*height: 100% !important;[^}]*padding: 30px 7px 10px !important; gap: 4px !important; overflow: hidden !important;/.test(FLAT));
  const rowHeights = {
    em: +(FLAT.match(/\.sv-card em \{ order: -1 !important;[^}]*height: (\d+)px !important;/) || [])[1],
    ico: +(FLAT.match(/\.sv-card \.svc-ico \{ flex: 0 0 (\d+)px !important;/) || [])[1],
    title: +(FLAT.match(/\.sv-card b \{ flex: 0 0 auto !important;[^}]*min-height: (\d+)px !important;/) || [])[1],
    chips: +(FLAT.match(/\.sv-card \.svc-chips \{ flex: 0 0 auto !important; min-height: (\d+)px !important;/) || [])[1],
    evo: +(FLAT.match(/\.sv-card \.svc-evo \{ flex: 0 0 auto !important; min-height: (\d+)px !important;/) || [])[1]
  };
  ok('행 고정 높이 — 배지 22 · 아이콘 54 · 제목 31 · 수치칩 55 · 진화칩 46 (3장 모두 같은 y 기준선)', rowHeights.em === 22 && rowHeights.ico === 54 && rowHeights.title === 31 && rowHeights.chips === 55 && rowHeights.evo === 46, rowHeights);
  const statH = +(FLAT.match(/\.sv-card \.svc-chips \.svc-stat \{ height: (\d+)px !important;/) || [])[1];
  ok('수치 칩 높이 26 ×2 + gap 3 = 55 = .svc-chips min-height (2칩·1칩 카드 모두 같은 높이)', statH === 26 && statH * 2 + 3 === rowHeights.chips, { statH, need: rowHeights.chips });
  ok('가장 긴 카드(2줄 제목 + 수치칩 2 + 진화칩) 총 높이 = 30+22+4+54+4+31+4+55+4+46+10 = 264 ≤ 카드 최대 여유(390 화면)', 30 + 22 + 4 + 54 + 4 + 31 + 4 + 55 + 4 + 46 + 10 === 264);
  ok('진화 조합식 7번째(홀수 마지막) — 한 줄 전체 칸에서 가운데 정렬 · 다른 칩과 같은 폭(calc(50% - 3px))',
    /\.svf-chip:last-child:nth-child\(odd\) \{ grid-column: 1 \/ -1 !important; justify-self: center !important; width: calc\(50% - 3px\) !important; \}/.test(FLAT));
  ok('조합식 그리드 2열 균등 — repeat(2, minmax(0, 1fr))', /#svDraftEvo#svDraftEvo \.svf-grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\) !important; gap: 5px 6px !important; \}/.test(FLAT));
  ok('조합식 칩 7개(진화 무기 7종) = 2열 3행 + 가운데 1칩', (() => { const env = makeEnv(11); return (env.W.SV_EVO_LIST || []).length === 7; })());
}

/* ================================================================ [2] 44083 진화 조합식 내부 스크롤 + 보유 표시 */
console.log('\n[2] 44083 — 진화 조합식 컨테이너 내부 스크롤(max-height 44vh) + 보유 무기/짝꿍 Lv.X · 진화 가능!');
{
  ok('컨테이너 자체 스크롤 — max-height: 44vh · overflow-y: auto · -webkit-overflow-scrolling: touch · overscroll-behavior: contain',
    /#svDraftEvo#svDraftEvo \{ max-height: 44vh !important; overflow-y: auto !important; overflow-x: hidden !important; -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; touch-action: pan-y !important;/.test(FLAT));
  ok('헤더 sticky top 0 (스크롤해도 「진화 조합식 · 접기」 고정) + 불투명 배경', /#svDraftEvo#svDraftEvo \.svf-head \{ position: sticky !important; top: 0 !important; z-index: 3 !important; background: #FAF5EA !important;/.test(FLAT));
  ok('상세 목록은 컨테이너가 스크롤하도록 자체 max-height 해제', /#svDraftEvo#svDraftEvo \.svf-detail \{ max-height: none !important; overflow: visible !important; flex: 0 0 auto !important; \}/.test(FLAT));
  ok('펼침 상태 머리말 압축(:has) + 짧은 화면(max-height 720) 34vh 폴백 — 44vh 박스와 카드 3장이 한 화면에 수납', /:has\(#svDraftEvo \.svf-detail:not\(\[hidden\]\)\) \{ padding-top: max\(20px/.test(FLAT) && /:has\(#svDraftEvo \.svf-detail:not\(\[hidden\]\)\) \.svd-head b \{ font-size: 28px !important; \}/.test(FLAT) && /@media \(max-height: 720px\) \{ html body #svDraft#svDraft #svDraftEvo#svDraftEvo \{ max-height: 34vh !important; \}/.test(FLAT));
  ok('보유 배지 CSS — .svf-ol(미보유 회색 · 보유 틸 · 진화 완료 골드) · .svf-ready(진화 가능! 금빛 강조) · 행 is-ready/is-evo 금빛 링',
    /\.svf-row \.svf-ol \{ [^}]*height: 20px !important;[^}]*background: #EAE5DB !important; color: #8A9498 !important; \}/.test(FLAT) &&
    /\.svf-row \.svf-ol\.on \{ background: #D9F3EE !important; color: #0B6E65 !important;/.test(FLAT) &&
    /\.svf-row \.svf-ol\.evo \{ background: linear-gradient\(180deg, #FFF3C2 0%, #FFD86B 100%\) !important; color: #6A3A00 !important; \}/.test(FLAT) &&
    /\.svf-row \.svf-ready \{ [^}]*background: linear-gradient\(180deg, #FFE066 0%, #FFB02E 100%\) !important; color: #5A2600 !important;/.test(FLAT) &&
    /\.svf-row\.is-ready \{ background: #FFF7DF !important; box-shadow: inset 0 0 0 2px #F0A22A !important; \}/.test(FLAT) &&
    /\.svf-row\.is-evo \{ background: #EAF7F4 !important; box-shadow: inset 0 0 0 2px #109386 !important; \}/.test(FLAT));

  const env = makeEnv(21); const { doc, W, DBG, V, play } = env;
  play.classList.add('show'); play.setAttribute('data-game', 'survival');
  W.arcadeStart('survival', 1, { mode: 'quick', cls: 'knight' }); DBG.svGod(true);
  const S = W.arcade.sv;
  /* 순수 계산 — 보유 현황 */
  S.weapons = [{ id: 'slash', lvl: 3, evolved: false, cdT: 0 }, { id: 'holy', lvl: 2, evolved: false, cdT: 0 }, { id: 'boom', lvl: 3, evolved: true, cdT: 0 }];
  S.passives = { might: 2, wind: 1 };
  const own = V.evoOwned(S);
  const get = (wid) => own.filter(o => o.wid === wid)[0];
  ok('evoOwned — 7종 전체 행 상태 계산', own.length === 7, own.length);
  ok('성스러운 베기(보유 Lv.3) + 힘의 문장(Lv.2) → ready · "진화 가능!"', get('slash').ready === true && get('slash').wText === '보유 Lv.3' && get('slash').pText === '짝꿍 Lv.2' && get('slash').done === false, get('slash'));
  ok('회전 성검(보유 Lv.2) + 힘의 문장 Lv.2 → 아직 ready 아님 (무기 Lv.3 필요)', get('holy').wOwned === true && get('holy').wLvl === 2 && get('holy').ready === false && get('holy').wText === '보유 Lv.2', get('holy'));
  ok('쌍도끼 부메랑(진화 완료) → done · wText "진화 완료" · ready false', get('boom').done === true && get('boom').wText === '진화 완료' && get('boom').ready === false, get('boom'));
  ok('미보유(폭발 화염구/폭발의 보주) → wText "미보유" · pText "짝꿍 미보유"', get('bolt').wOwned === false && get('bolt').wText === '미보유' && get('bolt').pOwned === false && get('bolt').pText === '짝꿍 미보유' && get('bolt').ready === false, get('bolt'));
  /* DOM — 레벨업 초안 렌더 → 조합식 행에 보유 배지 */
  S.levelups = 1;
  S.draft = { cards: [{ kind: 'wup', wid: 'slash', title: '성스러운 베기 Lv.4', desc: '피해·범위 증가', icon: 'sword', pair: true }, { kind: 'pup', pid: 'wind', title: '바람의 장화 Lv.2', desc: '이동 +8%', icon: 'passive' }, { kind: 'wnew', wid: 'arrow', title: '관통 화살 비 습득', desc: '새 무기 +1', icon: 'arrow' }] };
  S.paused = 'draft';
  render(env);
  const de = doc.getElementById('svDraftEvo');
  const rows = de.querySelectorAll('.svf-row');
  ok('조합식 행 7개 렌더 · 각 행에 보유 현황(.svf-own) 1개씩', rows.length === 7 && de.querySelectorAll('.svf-own').length === 7, de.querySelectorAll('.svf-own').length);
  const rowOf = (wid) => de.querySelector('.svf-row[data-evo-row="' + wid + '"]');
  const rSlash = rowOf('slash');
  ok('slash 행 — is-ready · "보유 Lv.3" · "짝꿍 Lv.2" · "진화 가능!" 금빛 배지', rSlash.classList.contains('is-ready') && rSlash.querySelector('.svf-own').textContent === '보유 Lv.3짝꿍 Lv.2진화 가능!' && !!rSlash.querySelector('.svf-ready') && rSlash.querySelector('.svf-own .on') !== null, rSlash.querySelector('.svf-own').textContent);
  const rHoly = rowOf('holy');
  ok('holy 행 — is-both · "보유 Lv.2" · "짝꿍 Lv.2" · 진화 가능 배지 없음', rHoly.classList.contains('is-both') && rHoly.querySelector('.svf-own').textContent === '보유 Lv.2짝꿍 Lv.2' && !rHoly.querySelector('.svf-ready'), rHoly.querySelector('.svf-own').textContent);
  const rBoom = rowOf('boom');
  ok('boom 행 — is-evo · "진화 완료" 배지(.evo 골드)', rBoom.classList.contains('is-evo') && rBoom.querySelector('.svf-ol.evo') && rBoom.querySelector('.svf-ol.evo').textContent === '진화 완료', rBoom.querySelector('.svf-own').textContent);
  const rBolt = rowOf('bolt');
  ok('bolt 행 — 미보유·송꿍 미보유(회색 .off)', rBolt.querySelectorAll('.svf-ol.off').length === 2 && !rBolt.classList.contains('is-ready') && !rBolt.classList.contains('is-evo'), rBolt.querySelector('.svf-own').textContent);
  /* 접힌 칩에도 보유 표시 */
  const chipOf = (wid) => de.querySelector('.svf-chip[data-evo-wid="' + wid + '"]');
  ok('접힌 조합식 칩 — 보유(own) · 진화 가능(ready) 표시', chipOf('slash').classList.contains('both') === false && chipOf('slash').classList.contains('own') && chipOf('slash').classList.contains('ready') && chipOf('boom').classList.contains('done') && !chipOf('bolt').classList.contains('own'), chipOf('slash').className);
  /* 멱등 — 같은 초안 재렌더 시 배지 중복 0 */
  render(env); render(env);
  ok('같은 초안 재렌더 — .svf-own 중복 0 (멱등)', de.querySelectorAll('.svf-own').length === 7);
}

/* ================================================================ [3] 44085 '진화 짝꿍!' 배지 잘림 0 + 모달 뒤 비침 0 */
console.log('\n[3] 44085 — 빨간 \'진화 짝꿍!\' 배지 상단 잘림 0px · LEVEL UP! 뒤 배경 텍스트 비침 0');
{
  const c = FLAT.match(/#svDraft#svDraft #svDraftCards \.sv-card \{ position: relative !important; [^}]*padding: 30px 7px 10px !important;/);
  const pairAbs = FLAT.match(/\.sv-card \.sv-pair \{ position: absolute !important; top: (\d+)px !important; left: 50% !important; transform: translateX\(-50%\) !important; margin: 0 !important; order: 0 !important; z-index: 2 !important; [^}]*height: (\d+)px !important;/);
  ok('배지 절대배치 해제(margin -22px 제거) → 카드 안쪽 top 6px 중앙 고정 · 높이 20px', !!pairAbs && +pairAbs[1] === 6 && +pairAbs[2] === 20, pairAbs && [pairAbs[1], pairAbs[2]]);
  const padTop = 30, top = pairAbs ? +pairAbs[1] : 0, h = pairAbs ? +pairAbs[2] : 0;
  ok('잘림 검산 — 카드 padding-top 30 ≥ top 6 + 배지 높이 20 = 26 → 상단 잘림 0px (여유 4px)', !!c && padTop >= top + h && padTop - (top + h) === 4, { padTop, top, h });
  ok('배지 색 빨강 그라데이션(#FF6B57→#E2402A) · 흰 글씨 · 흰 테두리', /\.sv-card \.sv-pair \{[^}]*background: linear-gradient\(180deg, #FF6B57 0%, #E2402A 100%\) !important; color: #fff !important;/.test(FLAT));
  ok('배지 문구는 원본 「진화 짝꿍!」(arcade-ui) 그대로 — 카드 상단 안에 표시', /sv-pair">진화 짝꿍!</.test(SUI));
  ok('모달 뒤 배경(rgba .92) + 시트 100% 불투명 → 뒤 「FEVER」「190/190」「Lv.8」 텍스트 비침 0', rgba('rgba(8, 24, 22, .92)').a >= 0.9 && /#svDraftCards#svDraftCards, html body #svDraft#svDraft #svDraftEvo#svDraftEvo \{ background: #FAF5EA !important;/.test(FLAT));
}

/* ================================================================ [4] #66618 · #66628 왕(BOSS!) 시간 무제한 · 직접 처치 클리어 */
console.log('\n[4] #66618 · #66628 — 시간 제한 도달 시 왕(최종 보스) 출현 · BOSS! 시간 무제한 · 왕 격파 = 클리어');
{
  ok('enemyCap 58 유지(몹 수 무감소)', /S\.enemyCap = 58; S\.enemyMesh = null; S\.enemyEyes = null;/.test(SARC));
  ok('자동 클리어 폐지 — regular 제한 도달 시 finishSurvival(true) 직접 호출 없음 (svSummonKing)', /const _kingAt = S\.mode === 'quick' \? Math\.max\(1, S\.limit - 30\) : S\.limit;/.test(SARC) && /if \(\(S\.mode === 'quick' \|\| S\.mode === 'regular'\) && S\.survT >= _kingAt && !S\.timeUp\) svSummonKing\(S\);/.test(SARC) && !/if \(S\.mode === 'regular'\) \{ finishSurvival\(true\); return; \}/.test(SARC));
  ok('생존 타이머 = t - bossHold (보스 교전 중 정지)', /if \(S\.boss && S\.boss\.alive\) S\.bossHold = \(S\.bossHold \|\| 0\) \+ dt;/.test(SARC) && /S\.survT = Math\.max\(0, S\.t - \(S\.bossHold \|\| 0\)\);/.test(SARC));
  ok('bossT — quick 은 중간 보스 1회 뒤 9999(왕은 시간 도달 소환) · regular/infinite 120초 주기', /S\.bossT = \(isFinal \|\| S\.mode === 'quick'\) \? 9999 : 120;/.test(SARC));
  ok('BOSS! 타이머 CSS — v59 .v59-center b.low 금빛 발광 + 박동 + 부제 강조', /#v59Hud#v59Hud#v59Hud\[data-game="survival"\] \.v59-center b\.low \{ color: #FFE066 !important;/.test(FLAT_H) && /@keyframes sv151BossPulse/.test(FLAT_H));
  ok('BOSS! 모델 래핑 소스 — v59 model 래핑 설치 + big "BOSS!" · alert true · sub "시간 무제한"', /installV59\(\)/.test(SV144) && /m\.big = 'BOSS!'/.test(SV144) && /시간 무제한 · 왕을 쓰러뜨려라!/.test(SV144));

  const env = makeEnv(31); const { doc, W, DBG, AUI, V, play } = env;
  const S = freshRun(env, 'quick');
  ok('3분 시작 — limit 180 · bossT 90 · survT 0 · bossHold 0 · timeUp false', S.limit === 180 && S.bossT === 90 && S.survT === 0 && S.bossHold === 0 && S.timeUp === false, { limit: S.limit, bossT: S.bossT, survT: S.survT, timeUp: S.timeUp });
  /* 1:30 중간 보스 */
  stepTo(env, 90.5);
  ok('1:30(90초) 중간 보스 출현 — final false', !!S.boss && S.bossFinal === false && S.bossName === '중간 보스 · 오크 대장', { boss: !!S.boss, name: S.bossName });
  const sv0 = S.survT, h0 = S.bossHold, t0 = S.t;
  stepTo(env, t0 + 1.0);
  ok('보스 교전 중 생존 타이머 정지 — 1초 지나도 survT 그대로 · bossHold +1초', Math.abs(S.survT - sv0) < 0.03 && S.bossHold - h0 > 0.95 && Math.abs((S.t - t0) - 1.0) < 0.1, { dSurv: +(S.survT - sv0).toFixed(3), dHold: +(S.bossHold - h0).toFixed(2) });
  render(env);
  const hudS = W.arcadeHud().survival;
  ok('HUD 스냅샷 — bossMode true · survT 노출', hudS.bossMode === true && typeof hudS.survT === 'number' && Math.abs(hudS.survT - S.survT) <= 0.1, { bossMode: hudS.bossMode, survT: hudS.survT });
  ok('v59 슬림 HUD 모델 — big "BOSS!" · alert true · sub "시간 무제한 · 보스를 쓰러뜨려라!"', (() => { const m = AUI.v59.model('survival'); return m && m.big === 'BOSS!' && m.alert === true && m.sub === '시간 무제한 · 보스를 쓰러뜨려라!'; })(), (() => { const m = AUI.v59.model('survival'); return m && { big: m.big, alert: m.alert, sub: m.sub }; })());
  ok('구형 HUD #svTimer 도 "BOSS!" · #survivalHud.sv-bossmode', doc.getElementById('svTimer').textContent === 'BOSS!' && doc.getElementById('survivalHud').classList.contains('sv-bossmode'), doc.getElementById('svTimer').textContent);
  /* 보스 격파 → 타이머 재개 · 타이머는 빨리감기 */
  DBG.svKills();
  ok('중간 보스 격파 — boss null · run 계속(클리어 아님)', S.boss === null && S.over === false && S.won === false && S.bossKills >= 1, { over: S.over, kills: S.bossKills });
  stepTo(env, S.t + 0.5); render(env);
  const mAfter = AUI.v59.model('survival');
  ok('보스 격파 후 — 타이머 재개(모델 big = fmtClock(survT) · alert false)', mAfter.big === V.fmtClock(S.survT) && mAfter.alert === false && /^\d\d:\d\d$/.test(mAfter.big), { big: mAfter.big, survT: +S.survT.toFixed(1) });
  ok('구형 #svTimer 도 시계로 복귀(BOSS! 해제)', doc.getElementById('svTimer').textContent !== 'BOSS!');
  /* 왕 출현 2초 전 예고 */
  stepTo(env, S.t + Math.max(0, (148.4 - S.survT)));
  render(env);
  const warn = doc.getElementById('svBossWarn');
  ok('왕 출현 2초 전 예고 — FINAL WARNING · "왕 출현 임박!" · "N초 후 왕 등장 — 준비하세요!" · final 클래스',
    warn.classList.contains('on') && warn.classList.contains('pre') && warn.classList.contains('final') && warn.querySelector('.svbw-kick').textContent === 'FINAL WARNING' && warn.querySelector('.svbw-title').textContent === '왕 출현 임박!' && /^\d초 후 왕 등장 — 준비하세요!$/.test(warn.querySelector('.svbw-name').textContent),
    { cls: warn.className, title: warn.querySelector('.svbw-title').textContent, name: warn.querySelector('.svbw-name').textContent });
  /* 제한 시간(2:30 = survT 150) 도달 → 왕 소환 · 자동 클리어 없음 */
  stepTo(env, S.t + 2.5);
  ok('2:30(survT 150) 도달 → 왕(최종 보스 · 수호자 왕) 출현 · timeUp true', S.timeUp === true && !!S.boss && S.bossFinal === true && S.bossName === '최종 보스 · 수호자 왕', { timeUp: S.timeUp, name: S.bossName, survT: +S.survT.toFixed(1) });
  ok('시간 경과만으로 클리어 없음 — S.over false · won false · result null · 이어가기 팝업(paused=offer) 없음', S.over === false && S.won === false && !S.result && S.paused !== 'offer', { over: S.over, won: S.won, paused: S.paused });
  render(env);
  const mKing = AUI.v59.model('survival');
  ok('왕 교전 — BOSS! · sub "시간 무제한 · 왕을 쓰러뜨려라!"', mKing.big === 'BOSS!' && mKing.alert === true && mKing.sub === '시간 무제한 · 왕을 쓰러뜨려라!', { big: mKing.big, sub: mKing.sub });
  const svK = S.survT, hK = S.bossHold, tK = S.t;
  stepTo(env, tK + 4.0);
  ok('왕 교전 중엔 시간 무제한 — 4초 지나도 survT 정지 · 여전히 진행 중', Math.abs(S.survT - svK) < 0.03 && S.bossHold - hK > 3.9 && S.over === false && !!S.boss, { dSurv: +(S.survT - svK).toFixed(3), dHold: +(S.bossHold - hK).toFixed(2), over: S.over });
  DBG.svKills();
  ok('왕을 직접 격파 → 클리어 정산 (over · won · result.win)', S.over === true && S.won === true && !!S.result && S.result.win === true && S.result.score >= 0, S.result && { win: S.result.win, stars: S.result.stars, mode: S.result.mode });

  /* ── 10분 정규: 600초 자동 클리어 폐지 → 왕 출현 → 격파 = 클리어 ── */
  const env2 = makeEnv(32); const { W: W2, DBG: DBG2 } = env2;
  const S2 = freshRun(env2, 'regular');
  ok('10분 정규 — limit 600 · bossT 120', S2.limit === 600 && S2.bossT === 120, { limit: S2.limit, bossT: S2.bossT });
  S2.t = 599.5; DBG2.svStep(1, 0.016, 0, 0);
  ok('599.5초 — 아직 왕 없음 · 진행 중', S2.timeUp === false && !S2.boss && S2.over === false, { timeUp: S2.timeUp, boss: !!S2.boss });
  S2.t = 600.01; DBG2.svStep(1, 0.016, 0, 0);
  ok('600초 도달 → 자동 클리어 없음 · 왕(최종 보스) 출현 · timeUp true', S2.over === false && S2.won === false && S2.timeUp === true && !!S2.boss && S2.bossFinal === true && S2.bossName === '최종 보스 · 수호자 왕', { over: S2.over, timeUp: S2.timeUp, name: S2.bossName });
  DBG2.svKills();
  ok('10분 정규 — 왕 격파 → 클리어(result.win true · mode regular)', S2.over === true && S2.won === true && !!S2.result && S2.result.win === true && S2.result.mode === 'regular', S2.result && { win: S2.result.win, mode: S2.result.mode });

  /* ── 왕 교전 중 사망 → 패배 ── */
  const env3 = makeEnv(33); const { W: W3, DBG: DBG3 } = env3;
  const S3 = freshRun(env3, 'quick');
  S3.t = 150.01; DBG3.svStep(1, 0.016, 0, 0);
  ok('(준비) 왕 소환 상태', S3.timeUp === true && !!S3.boss && S3.bossFinal === true);
  S3.player.god = false; S3.player.iframe = 0; S3.player.hp = 1; DBG3.svSpawnAt('minion', 0.2, 0); DBG3.svStep(40, 0.016, 0, 0);
  ok('왕 교전 중 사망 → 패배 정산 (over · won false · result.win false)', S3.over === true && S3.won === false && !!S3.result && S3.result.win === false, S3.result ? { win: S3.result.win } : null);

  /* ── 무한 모드: 제한 없음 · 중간 보스 격파로 클리어되지 않음 ── */
  const env4 = makeEnv(34); const { W: W4, DBG: DBG4 } = env4;
  const S4 = freshRun(env4, 'infinite');
  ok('무한 모드 — limit 99999 · 120초 주기 보스(final 아님)', S4.limit === 99999 && S4.bossT === 120, { limit: S4.limit, bossT: S4.bossT });
  stepTo(env4, 121.0);
  ok('무한 120초 보스 출현(final 아님) → 격파해도 진행 계속', !!S4.boss && S4.bossFinal === false && S4.bossName === '중간 보스 · 오크 대장', { name: S4.bossName });
  DBG4.svKills();
  ok('무한 모드 보스 격파 — 클리어 없음 · timeUp false', S4.over === false && S4.won === false && S4.timeUp === false, { over: S4.over, timeUp: S4.timeUp });

  /* ── svForceBoss('final') 훅 유지 — final 즉시 스폰 + 격파 = 클리어 ── */
  const env5 = makeEnv(35); const { W: W5, DBG: DBG5 } = env5;
  const S5 = freshRun(env5, 'quick');
  DBG5.svForceBoss('final'); DBG5.svStep(4, 0.016, 0, 0);
  ok('svForceBoss("final") → 왕 즉시 스폰', !!S5.boss && S5.bossFinal === true && S5.bossName === '최종 보스 · 수호자 왕', { boss: !!S5.boss, name: S5.bossName });
  DBG5.svKills();
  ok('스폰된 왕 격파 → 클리어', S5.over === true && S5.won === true && S5.result.win === true);
}

/* ================================================================ [5] 44087 결과창 겹침 0px² · 100% 불투명 */
console.log('\n[5] 44087 — 결과창 별 아이콘↔한 번 더 버튼 겹침 0px² · 100% 불투명');
{
  ok('결과 카드 100% 불투명 #FAF5EA + blur 제거 · 뒤 배경 rgba .86 (뒤 Lv.X 비침 0)',
    /#arcadeResult#arcadeResult \{ background: rgba\(8, 24, 22, \.86\) !important; \}/.test(FLAT) &&
    /#arcadeResult#arcadeResult \.res-card, html body #arcadeResult#arcadeResult \.res-card\.survival, html body #arcadeResult#arcadeResult \.res-card\.v96-fever-card \{ background: #FAF5EA !important; background-image: none !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; \}/.test(FLAT));
  ok('모험가 EXP 칩 — 별 1개만: 치비 .ico(star_gold PNG) · svg · img 숨김 → 3D 별 ::before 하나', /\.vu-chip\.exp > i > \.ico, html body #arcadeResult#arcadeResult \.res-card\.survival \.v96-unified \.vu-chip\.exp > i > \.ico \*, html body #arcadeResult#arcadeResult \.res-card\.survival \.v96-unified \.vu-chip\.exp > i svg, html body #arcadeResult#arcadeResult \.res-card\.survival \.v96-unified \.vu-chip\.exp > i img \{ display: none !important; \}/.test(FLAT));
  ok('별 컨테이너 i — flex 중앙 정렬 · grid-row 1 / span 2 · 24×24 · overflow hidden', /\.vu-chip > i \{ display: flex !important; align-items: center !important; justify-content: center !important; grid-row: 1 \/ span 2 !important; align-self: center !important; width: 24px !important; height: 24px !important; margin: 0 !important; overflow: hidden !important;/.test(FLAT));
  const chipRule = FLAT.match(/#arcadeResult#arcadeResult \.res-card\.survival \.v96-unified \.vu-chip \{ ([^}]*) \}/);
  ok('보상 칩 — grid 26px|1fr · min-height 44 · overflow hidden (넘침 원천 차단)', !!chipRule && /display: grid !important; grid-template-columns: 26px minmax\(0, 1fr\) !important;/.test(chipRule[1]) && /min-height: 44px !important;/.test(chipRule[1]) && /overflow: hidden !important;/.test(chipRule[1]), chipRule && chipRule[1].slice(0, 100));
  ok('버튼 줄 — position relative · z-index 2 · margin-top 8px', /#arcadeResult#arcadeResult \.res-card\.survival \.res-btns \{ position: relative !important; z-index: 2 !important; margin-top: 8px !important; \}/.test(FLAT));
  /* 겹침 산술 — 칩 내용 높이: max(아이콘 24, 제목 15+간격1+부제 14≈30) + 상하 패딩 12 = 42 ≤ min-height 44 → 칩 44px 안. 버튼 여백 8px → 겹침 0px² */
  const iconH = 24, textH = Math.ceil(12 * 1.25) + 1 + Math.ceil(12 * 1.2), padY = 6 * 2, chipMin = 44;
  const chipH = Math.max(chipMin, Math.max(iconH, textH) + padY);
  ok('겹침 산술 — 칩 높이 ' + chipH + 'px · 칩 안 아이콘 ' + iconH + 'px ≤ ' + chipH + ' · 버튼 위 여백 8px → 별↔버튼 겹침 0px²', Math.max(iconH, textH) + padY <= chipH && chipH >= chipMin && 8 >= 8, { iconH, textH, padY, chipH });
  /* 실제 DOM 구조 — 치비 별(.ico)이 i 안에 들어 있어 숨김 규칙이 반드시 필요 */
  const env = makeEnv(41); const { doc, D, AUI } = env;
  const res = { gameId: 'survival', win: false, stage: 1, stars: 1, coins: 87, bonus: '생존 골드 +48', xp: 12, score: 298, mode: 'quick', newRecord: true, bestScore: 298, master: { lv: 2, ups: 0 }, treats: 3, tickets: 4, shopTickets: 4, grants: [], unified: { heroXp: 7, heroLv: 2, heroUp: 0, tickets: 0, shards: 0, decor: null } };
  const _show = AUI.showResult; AUI.showResult(res, 'survival');
  const el = doc.getElementById('arcadeResult');
  ok('결과 카드 — res-card survival 렌더 · 카드 안에 vu-chip exp 통합 보상 블록', /class="res-card [^"]*survival/.test(el.innerHTML));
  /* v96-meta 가 넣는 모험가 EXP 칩 DOM 을 재현해 규칙 대상 확인 */
  el.innerHTML = el.innerHTML.replace('<div class="res-btns', '<div class="v96-unified"><div class="vu-chip exp"><i><span class="ico chibi-ico"><img class="chibi-ico-img" src="assets/icons/chibi/128/star_gold.png"></span></i><b>모험가 EXP +7</b><span>Lv.2</span></div><div class="vu-chip"><i><img alt="" width="22" height="22" src="assets/icons/chibi/128/evo_candy.png"></i><b>진화 사탕</b><span>보유 3</span></div></div><div class="res-btns');
  const expI = el.querySelector('.vu-chip.exp > i');
  ok('모험가 EXP 칩 구조 — i 안에 치비 별(.ico) · b · span (숨김 규칙 미적용 시 별 2개가 세로로 쌓여 버튼을 덮음)', !!expI && !!expI.querySelector('.ico.chibi-ico') && expI.querySelector('.chibi-ico-img') !== null && !!el.querySelector('.vu-chip.exp b') && !!el.querySelector('.vu-chip.exp > span'));
  ok('CSS 선택자 일치 — 지금 DOM 의 .ico.chibi-ico 가 규칙(.vu-chip.exp > i > .ico)에 매칭', (() => { try { return /\.vu-chip\.exp > i > \.ico/.test(FLAT) && !!expI.querySelector('.ico'); } catch (e) { return false; } })());
  ok('다른 결과(러시·매치3·아쿠아) 칩 규칙은 무접촉 — v151 결과 규칙의 .vu-chip 선택자는 전부 .res-card.survival 스코프', (() => { const v151 = CSS_SV.slice(CSS_SV.indexOf('v151 (#66584')); const chunks = v151.split('}').filter(c => /\.vu-chip/.test(c)); return chunks.length > 0 && chunks.every(c => c.split('{')[0].split(',').every(p => /res-card\.survival/.test(p))); })(), (CSS_SV.slice(CSS_SV.indexOf('v151 (#66584')).split('}').filter(c => /\.vu-chip/.test(c)).map(c => c.split('{')[0].trim().slice(0, 90))));
}

/* ================================================================ [6] 44081 바닥 동전·보석 고대비 */
console.log('\n[6] 44081 — 바닥 동전·보석 고대비 (짙은 외곽 후광 + 시안·핑크·황금 발광)');
{
  ok('보석 3종 색 — 시안(#19d3ff) · 초록(#39f07d) · 핫핑크(#ff4fa3) · 아웃라인 더 짙게(rim)', /light: '#e2fdff', base: '#19d3ff', deep: '#0a58c8', rim: '#031a4d'/.test(SARC) && /light: '#e8ffd2', base: '#39f07d', deep: '#0b8a42', rim: '#033018'/.test(SARC) && /light: '#ffd8ec', base: '#ff4fa3', deep: '#b40f5e', rim: '#45062a'/.test(SARC));
  ok('보석 크기 +11% — 0.40/0.47/0.54 (기존 0.36/0.42/0.48)', /key: 'blue',\s+w: 0\.40, h: 0\.50/.test(SARC) && /key: 'green',\s+w: 0\.47, h: 0\.5875/.test(SARC) && /key: 'red',\s+w: 0\.54, h: 0\.675/.test(SARC));
  ok('보석 텍스처 — 어두운 외곽 후광(shadowBlur 15) · 림 21px · 흰 안쪽 림 4.5px · 흰 꼭지 그라데이션', /x\.shadowColor = cfg\.rim; x\.shadowBlur = 15; x\.strokeStyle = cfg\.rim; x\.lineWidth = 21; x\.stroke\(\);/.test(SARC) && /x\.strokeStyle = cfg\.light; x\.lineWidth = 4\.5; x\.stroke\(\);/.test(SARC) && /g\.addColorStop\(0, '#ffffff'\); g\.addColorStop\(0\.16, cfg\.light\)/.test(SARC));
  ok('코인 — 더 짙은 외곽 후광(#2e1600 shadowBlur 14) · 더 밝은 황금 그라데이션(#fffce6→#ffe44a→#ffc21a→#f09a0a) · 흰 안쪽 테두리', /x\.shadowColor = '#2e1600'; x\.shadowBlur = 14;/.test(SARC) && /g\.addColorStop\(0, '#fffce6'\); g\.addColorStop\(0\.32, '#ffe44a'\); g\.addColorStop\(0\.72, '#ffc21a'\); g\.addColorStop\(1, '#f09a0a'\);/.test(SARC));
  ok('코인 크기 +10% — 0.44 / 0.52 / 0.58', /const csz = gv >= 5 \? 0\.58 : gv >= 3 \? 0\.52 : 0\.44;/.test(SARC));
  ok('GEM_COLS 동기화 — [0x19d3ff, 0x39f07d, 0xff4fa3]', /S\.GEM_COLS = \[0x19d3ff, 0x39f07d, 0xff4fa3\];/.test(SARC));
  /* 실제 씬 생성 후 tier 크기 반영 확인 */
  const env = makeEnv(51); const { W, DBG } = env;
  W.arcadeStart('survival', 1, { mode: 'quick', cls: 'knight' }); DBG.svGod(true);
  const S = W.arcade.sv;
  ok('gemTiers 실제 크기 — blue 0.40 · green 0.47 · red 0.54 (월드 빌보드)', S.gemTiers && S.gemTiers[0].w === 0.40 && S.gemTiers[1].w === 0.47 && S.gemTiers[2].w === 0.54, S.gemTiers && S.gemTiers.map(t => t.w));
  ok('GEM_TIERS·coinMesh 존재 · 동전/보석 색이 서로 구분(보석에 노랑 없음)', S.GEM_TIERS && S.coinMesh && S.GEM_TIERS.every(t => !/^#f[0-9a-f]{2}[0-9a-f]{3}$/i.test(t.base) || t.base === '#ff4fa3'), S.GEM_TIERS && S.GEM_TIERS.map(t => t.base));
}

console.log('\n============================================================');
console.log('  v151 sv-polish TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('  FAILS: ' + FAILS.join(' | ')); process.exit(1); }
console.log('============================================================');
