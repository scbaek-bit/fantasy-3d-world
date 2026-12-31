#!/usr/bin/env node
'use strict';
/* ============================================================================
   v149 긴급 핫픽스 — 실기기 44059
   ① 미니게임 → 광장 복귀 시 메인 HUD 전체 소실 (#hudTL · #hudTR · #heroHud · #actionCluster · 물약 3칸 #v105Quick)
      원인: 아쿠아를 나가도 #aquaHud.on 이 잔류 → style-v144-aqua-traits.css 의
            `html body:has(#aquaHud.on) #hudTL, #hudTR, #hudBottom, #heroHud, #v105Quick { display:none !important }`
            가 광장(mode-field)에서도 계속 매치(퇴장 경로가 게임 HUD 의 .on 을 아무도 내리지 않았다).
      수정: W.arcadeQuit → arcadeClearLeakedHud() — 게임 HUD(.arc-hud) 의 .on · body.cpl-aqua-on ·
            #arcadePlay 의 data-game/data-m3ch/data-tkch 를 퇴장 시 전부 제거.
   ② 돌발 레이드 배너 ↔ 토스트 세로 정면 겹침
      원인: chips-collapsed(필드 기본)에서 토스트 top 이 CSS 고정 162px, 배너 top 은 196px(·높이 33~34px).
      수정: petland-v125-hud.js placeFieldToast 가 접힘 상태도 계산(hudTL/hudTR bottom+12)하고
            배너가 on 이면 그 아래(배너 bottom+10 — 팝 scale 1.06 여유 포함 실간격 ≥ 8px)로 내린다.
            style-v144-title-hud.css 토스트 top = var(--v142-toast-top, …162px) · raidBannerApply 가 같은 프레임에 재계산 호출.
   실행: node tests/v149-hub-return-hud.test.js   (Node + jsdom · 브라우저 불필요)
   ※ 브라우저 실측(5종 복귀 후 #hudTL·#hudTR·#heroHud·#actionCluster·물약 3칸 visible + 배너/토스트 rect)은
      같은 판에서 Playwright 프로브로 별도 수행(결과는 완료 보고에 첨부).
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS ' + name + (detail !== undefined ? ' ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
  else { FAIL++; FAILS.push(name + (detail !== undefined ? ' → ' + JSON.stringify(detail) : '')); console.log('  FAIL ' + name + ' ' + (detail !== undefined ? JSON.stringify(detail) : '')); }
}

const HTML = read('index.html');
const ARC = read('js/petland-arcade.js');
const APP = read('js/petland.js');
const AUI = read('js/petland-arcade-ui.js');
const V125 = read('js/petland-v125-hud.js');
const WILD = read('js/petland-wild-v93.js');
const CSS_GUARD = read('style-v144-aqua-traits.css');
const CSS_TITLE = read('style-v144-title-hud.css');
const CSS_V142 = read('style-v142-combat-juice.css');
const CORE = read('js/petland-v96-core.js');

/* 같은 이름의 함수 선언을 중괄호 짝맞춤으로 잘라낸다(테스트가 실제 소스를 그대로 jsdom 에서 실행) */
function extractFn(src, decl) {
  const i = src.indexOf(decl); if (i < 0) return null;
  let depth = 0, started = false;
  for (let k = src.indexOf('{', i); k < src.length; k++) {
    const c = src[k];
    if (c === '{') { depth++; started = true; }
    else if (c === '}') { depth--; if (started && depth === 0) return src.slice(i, k + 1); }
  }
  return null;
}

console.log('\n=== [A] 불변 · 문법 ===');
{
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', CORE.includes("D.SAVE_KEY = 'cube-pet-land-v37-save'") && CORE.includes('D.SAVE_VERSION = 37'));
  let bad = '';
  for (const f of ['js/petland-arcade.js', 'js/petland-v125-hud.js', 'js/petland-wild-v93.js', 'js/petland.js', 'tests/v149-hub-return-hud.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { bad += f + ' '; }
  }
  ok('node --check 5파일 통과', bad === '', bad);
  ok('style-v144-title-hud.css 중괄호 균형', (CSS_TITLE.match(/\{/g) || []).length === (CSS_TITLE.match(/\}/g) || []).length, [(CSS_TITLE.match(/\{/g) || []).length, (CSS_TITLE.match(/\}/g) || []).length]);
  ok('index.html HUD 골격 id 실존 — hudTL·hudTR·hudBottom·actionCluster·heroHud·arcadePlay·arcadeResult', ['id="hud"', 'id="hudTL"', 'id="hudTR"', 'id="hudBottom"', 'id="actionCluster"', 'id="heroHud"', 'id="arcadePlay"', 'id="arcadeResult"'].every(s => HTML.includes(s)));
}

console.log('\n=== [B] 진짜 원인 — :has(#aquaHud.on) 가드와 퇴장 경로 ===');
{
  ok('가드는 그대로(플레이 중 HUD 누수 차단용) — html body:has(#aquaHud.on) #hudTL/#hudTR/#hudBottom/#heroHud/#v105Quick display:none !important', /html body:has\(#aquaHud\.on\) #v105Quick/.test(CSS_GUARD) && /html body:has\(#aquaHud\.on\) #hudTL, html body:has\(#aquaHud\.on\) #hudTR, html body:has\(#aquaHud\.on\) #hudBottom,/.test(CSS_GUARD) && /html body:has\(#aquaHud\.on\) #heroHud, html body:has\(#aquaHud\.on\) #heroHud\.glass/.test(CSS_GUARD));
  ok('아쿠아 시작 시 #aquaHud 에 .on 을 붙이는 주체 = V96.visibleHud(\'aquaHud\') (petland-v106-games.js) · stopV96_aqua 는 .on 을 내리지 않는다', read('js/petland-v106-games.js').includes("V96.visibleHud && V96.visibleHud('aquaHud');") && !read('js/petland-v106-games.js').slice(read('js/petland-v106-games.js').indexOf('W.stopV96_aqua = function()'), read('js/petland-v106-games.js').indexOf('W.stopV96_aqua = function()') + 1200).includes('aquaHud'));
  ok('모든 퇴장 경로가 W.arcadeQuit 을 지난다 — exitArcade(toHub)·exitGameToField·exitGameToHub', APP.includes("function exitArcade(toHub, fromNav){") && APP.includes('W.arcadeQuit && W.arcadeQuit();') && AUI.includes("if (D.app && D.app.exitArcade) D.app.exitArcade(false); else { W.arcadeQuit(); }") && AUI.includes("if (D.app && D.app.exitArcade) D.app.exitArcade(true); else { W.arcadeQuit(); }"));
  ok('뒤로가기 내비(exitArcade(true,true))·일시정지(leave)·결과창 data-res-home 모두 같은 퇴장 함수 사용', APP.includes("UI.nav.push('arcadePlay', () => exitArcade(true, true))") && APP.includes("UI.nav.replaceTop('arcadePlay', () => exitArcade(true, true))") && AUI.includes("else if (e.target.closest('[data-res-home]')) { AUI.hideResult(); AUI.exitGameToField(); }") && read('js/petland-v101.js').includes('else AUI.exitGameToHub();'));
  ok('exitArcade 는 여전히 #arcadePlay.show 제거 · aria-hidden true · setMode(\'field\') · #hud hidden 제거', APP.includes("p.classList.remove('show'); p.setAttribute('aria-hidden', 'true');") && APP.includes("setMode('field');") && APP.includes("const hud = $('#hud'); if (hud) hud.classList.remove('hidden');"));
  ok('arcadeClearLeakedHud 정의 + W.arcadeQuit 안에서 호출 + W 에 노출', !!extractFn(ARC, 'function arcadeClearLeakedHud(){') && ARC.includes('W.arcadeClearLeakedHud = arcadeClearLeakedHud;') && ARC.includes('try { arcadeClearLeakedHud(); } catch (e) {}'));
  ok('정리 항목 = .arc-hud.on 제거 · #arcadePlay data-game/data-m3ch/data-tkch 제거 · body.cpl-aqua-on 제거', ARC.includes("document.querySelectorAll('.arc-hud.on').forEach(e => { try { e.classList.remove('on'); } catch (e2) {} });") && ARC.includes("_ap.removeAttribute('data-game'); _ap.removeAttribute('data-m3ch'); _ap.removeAttribute('data-tkch');") && ARC.includes("document.body.classList.remove('cpl-aqua-on')"));
  ok('게임 HUD 5종이 모두 .arc-hud 를 가진다 — #aquaHud(v96-hud arc-hud) · #rushHud/#survivalHud/#match3Hud(index.html arc-hud) · #tileHud(v96-hud arc-hud)', HTML.includes('<div id="rushHud" class="arc-hud">') && HTML.includes('<div id="survivalHud" class="arc-hud">') && HTML.includes('<div id="match3Hud" class="arc-hud">') && read('js/petland-v96-games-a.js').includes("root.className = 'v96-hud arc-hud v96-theme-' + id") && /V96\.mkHud\('tileHud'|mkHud\('tileHud'/.test(read('js/petland-v96-games-b.js') + read('js/petland-v96-core.js') + read('js/petland-v106-games.js')));
}

/* ---------------------------------------------------------------- 공통 DOM (index.html 골격 축약) */
const HUDS = { aqua: 'aquaHud', rush: 'rushHud', survival: 'survivalHud', match3: 'match3Hud', tileking: 'tileHud' };
function buildDom(bodyCls) {
  const dom = new JSDOM('<!doctype html><html><head></head><body class="' + (bodyCls || 'mode-field tr-collapsed chips-collapsed') + '">' +
    '<div id="hud">' +
      '<div id="hudTL" class="hud-drag v9-tl"><div class="v9-tl-col"></div><div id="heroHud" class="v9-herohud glass"></div></div>' +
      '<div id="hudTR" class="hud-drag v9-tr"></div>' +
      '<div id="hudBottom" class="hud-drag v9-bottom"><div class="v9-acts" id="actionCluster"></div></div>' +
      '<div id="v105Quick" role="group"></div>' +
      '<div id="toastLayer"></div>' +
    '</div>' +
    '<div id="arcadePlay" aria-hidden="true">' +
      '<div id="aquaHud" class="v96-hud arc-hud v96-theme-aquaHud"></div>' +
      '<div id="rushHud" class="arc-hud"></div>' +
      '<div id="survivalHud" class="arc-hud"></div>' +
      '<div id="match3Hud" class="arc-hud"></div>' +
      '<div id="tileHud" class="v96-hud arc-hud v96-theme-tileHud"></div>' +
    '</div>' +
    '<div id="arcadeResult" class="arcade-result" aria-hidden="true"></div>' +
    '<div id="fieldRaidBanner" class="field-raid-banner"></div>' +
    '<div id="toastLayerOutside"></div>' +
    '</body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  return dom;
}

/* 가드 셀렉터 묶음 — style-v144-aqua-traits.css [E-5] 와 같은 모양 */
const GUARD_AQUA = 'html body:has(#aquaHud.on) #hudTL, html body:has(#aquaHud.on) #hudTR, html body:has(#aquaHud.on) #hudBottom, html body:has(#aquaHud.on) #heroHud, html body:has(#aquaHud.on) #v105Quick';
const GUARD_SHOW = 'html body:has(#arcadePlay.show) #hudTL, html body:has(#arcadePlay.show) #hudTR, html body:has(#arcadePlay.show) #hudBottom, html body:has(#arcadePlay.show) #heroHud, html body:has(#arcadePlay.show) #v105Quick';
const GUARD_MODE = 'html body.mode-arcade #hudTL, html body.mode-arcade #hudTR, html body.mode-arcade #hudBottom, html body.mode-arcade #heroHud, html body.mode-arcade #v105Quick';
const GUARD_AQUAON = 'html body.cpl-aqua-on #hudTL, html body.cpl-aqua-on #hudTR, html body.cpl-aqua-on #hudBottom, html body.cpl-aqua-on #heroHud, html body.cpl-aqua-on #v105Quick';

console.log('\n=== [C] arcadeClearLeakedHud — 5게임 퇴장 런타임(jsdom) ===');
{
  const fnSrc = extractFn(ARC, 'function arcadeClearLeakedHud(){');
  ok('소스에서 arcadeClearLeakedHud 추출', !!fnSrc && fnSrc.length > 100);
  for (const g of Object.keys(HUDS)) {
    const dom = buildDom();
    const win = dom.window, doc = win.document;
    const clear = win.eval('(' + fnSrc + ')');
    /* --- 게임 플레이 중 상태 재현 --- */
    doc.body.className = 'mode-arcade tr-collapsed chips-collapsed' + (g === 'aqua' ? ' cpl-aqua-on' : '');
    const ap = doc.getElementById('arcadePlay');
    ap.className = 'show'; ap.setAttribute('data-game', g); ap.setAttribute('data-m3ch', '3'); ap.setAttribute('data-tkch', '2'); ap.setAttribute('aria-hidden', 'false');
    const hud = doc.getElementById(HUDS[g]); hud.classList.add('on');
    doc.getElementById('arcadeResult').classList.add('on'); /* 다른 .on — 건드리면 안 됨 */
    doc.querySelector('#toastLayer').innerHTML = '<div class="v9-toast on">t</div>';
    const before = {
      show: doc.querySelectorAll(GUARD_SHOW).length, mode: doc.querySelectorAll(GUARD_MODE).length,
      aquaOn: g === 'aqua' ? doc.querySelectorAll(GUARD_AQUAON).length : null,
      aquaHud: g === 'aqua' ? doc.querySelectorAll(GUARD_AQUA).length : null,
    };
    /* --- 퇴장: exitArcade 가 하는 순서 그대로 (W.arcadeQuit → show 제거 → setMode('field')) --- */
    const ret = clear();
    ap.classList.remove('show'); ap.setAttribute('aria-hidden', 'true');
    doc.body.classList.remove('mode-arcade', 'cpl-aqua-on', 'mode-cafe', 'mode-arena', 'mode-dungeon', 'mode-title');
    doc.body.classList.add('mode-field');
    ok('[' + g + '] 플레이 중엔 가드가 본게임 HUD 5칸에 매치한다 (' + (GUARD_SHOW.split(',').length) + '칸)', before.show === 5 && before.mode === 5 && (g !== 'aqua' || (before.aquaHud === 5 && before.aquaOn === 5)), before);
    ok('[' + g + '] 퇴장 후 — .arc-hud.on 0개 · #aquaHud.on 없음 · :has 가드 4종 전부 0칸', ret === true && doc.querySelectorAll('.arc-hud.on').length === 0 && !doc.getElementById(HUDS[g]).classList.contains('on') && doc.querySelectorAll(GUARD_SHOW).length === 0 && doc.querySelectorAll(GUARD_MODE).length === 0 && doc.querySelectorAll(GUARD_AQUAON).length === 0 && doc.querySelectorAll(GUARD_AQUA).length === 0 && doc.body.matches(':has(#aquaHud.on)') === false, { onHuds: doc.querySelectorAll('.arc-hud.on').length });
    ok('[' + g + '] body.cpl-aqua-on 제거 · #arcadePlay data-game/data-m3ch/data-tkch 제거 · show 제거 · mode-field 복귀', !doc.body.classList.contains('cpl-aqua-on') && doc.body.classList.contains('mode-field') && !ap.hasAttribute('data-game') && !ap.hasAttribute('data-m3ch') && !ap.hasAttribute('data-tkch') && !ap.classList.contains('show'));
    ok('[' + g + '] 남의 .on 은 보존 — #arcadeResult.on · 토스트 .on · #hudTL/#hudTR/#heroHud/#actionCluster/#v105Quick 요소는 그대로', doc.getElementById('arcadeResult').classList.contains('on') && doc.querySelector('#toastLayer .v9-toast.on') !== null && ['hudTL', 'hudTR', 'heroHud', 'actionCluster', 'v105Quick'].every(id => !!doc.getElementById(id)));
  }
  /* 멱등 · 예외 안전 */
  const dom2 = buildDom(); const w2 = dom2.window; const clear2 = w2.eval('(' + fnSrc + ')');
  let r1, r2; try { r1 = clear2(); r2 = clear2(); } catch (e) { r1 = 'throw'; }
  ok('빈 상태에서도 호출 가능 · 두 번 불러도 안전(멱등)', r1 === true && r2 === true, [r1, r2]);
  /* v96-core 의 .arc-hud 가 아닌 HUD 가 없는지 — 게임 HUD 전부가 arc-hud 클래스 */
  ok('V96.ensureLayer 도 arc-hud 클래스를 쓴다(추가 게임 HUD 도 정리 대상)', CORE.includes("el.className = 'v96-hud arc-hud';"));
}

console.log('\n=== [D] placeFieldToast — 접힘/펼침 × 돌발 레이드 배너 on/off (jsdom) ===');
{
  const fnSrc = extractFn(V125, 'function placeFieldToast() {') || extractFn(V125, 'function placeFieldToast()');
  ok('소스에서 placeFieldToast 추출', !!fnSrc && fnSrc.length > 200, fnSrc ? fnSrc.length : null);
  const dom = buildDom('mode-field tr-collapsed chips-collapsed');
  const win = dom.window, doc = win.document;
  win.eval('var lastToastTop = "";\n' + fnSrc + '\nwindow.__pft = placeFieldToast;');
  const pft = () => win.__pft();
  const rect = (el, o) => { el.getBoundingClientRect = () => Object.assign({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 }, o); };
  const hudTL = doc.getElementById('hudTL'), hudTR = doc.getElementById('hudTR'), col = doc.querySelector('#hudTL .v9-tl-col'), bn = doc.getElementById('fieldRaidBanner');
  rect(hudTL, { top: 0, bottom: 150, height: 150, width: 214 });   /* 실측 390×844 접힘: hudTL bottom 150 */
  rect(hudTR, { top: 0, bottom: 134, height: 134, width: 73 });
  rect(col, { top: 22, bottom: 269, height: 247, width: 206 });   /* 펼친 카드 실측 bottom ≈ 269 */
  Object.defineProperty(bn, 'offsetHeight', { value: 34, configurable: true });
  const setBanner = (on, cssTop) => { bn.className = 'field-raid-banner' + (on ? ' on spawn' : ''); bn.style.top = cssTop + 'px'; rect(bn, { top: cssTop, bottom: cssTop + 34, height: 34, width: 278 }); };
  const varTop = () => doc.documentElement.style.getPropertyValue('--v142-toast-top');
  const px = (v) => parseFloat(v) || 0;

  /* 1) 접힘 + 배너 없음 → 150 + 12 = 162 (v144 CSS 기본값과 동일) */
  setBanner(false, 196); pft();
  ok('접힘·배너 없음 → --v142-toast-top 162px (hudTL bottom 150 + 12)', varTop() === '162px', varTop());

  /* 2) 접힘 + 배너 on → 배너 bottom(196+34=230) + 10 = 240 → 토스트가 배너보다 10px 아래 */
  setBanner(true, 196); pft();
  ok('접힘·배너 on → 240px = 배너 bottom 230 + 10 (실간격 10px ≥ 8px)', varTop() === '240px' && px(varTop()) - 230 >= 8, { v: varTop(), gap: px(varTop()) - 230 });

  /* 3) 펼침 + 배너 없음 → 카드 bottom 269 + 8 = 277 */
  doc.body.classList.remove('chips-collapsed'); setBanner(false, 196); pft();
  ok('펼침·배너 없음 → 277px (카드 bottom 269 + 8 · 기존 v142 공식 유지)', varTop() === '277px', varTop());

  /* 4) 펼침 + 배너 on (raidBannerPlace: max(196, hudTL/카드 bottom+8) = 277) → 배너 bottom 311 + 10 = 321 */
  setBanner(true, 277); pft();
  ok('펼침·배너 on → 321px = 배너 bottom 311 + 10 (실간격 10px ≥ 8px)', varTop() === '321px' && px(varTop()) - 311 >= 8, { v: varTop(), gap: px(varTop()) - 311 });

  /* 5) 배너가 사라지면 다음 계산에서 제자리로 */
  doc.body.classList.add('chips-collapsed'); setBanner(false, 196); pft();
  ok('배너 꺼짐 → 접힘 기본 162px 로 복귀', varTop() === '162px', varTop());

  /* 6) hudTL 이 숨겨진 경우(hudTR 만 보임) → hudTR bottom 134 + 12 = 146 · 예외 없음 */
  hudTL.style.display = 'none'; setBanner(false, 196); pft();
  ok('hudTL 숨김 → hudTR bottom 134 + 12 = 146px (숨은 열은 건너뛴다)', varTop() === '146px', varTop());
  hudTL.style.display = '';

  /* 7) 필드 밖(mode-arena)에선 계산하지 않는다 */
  doc.body.classList.remove('mode-field'); doc.body.classList.add('mode-arena'); setBanner(true, 196); pft();
  ok('mode-field 가 아니면 계산 안 함(값 유지)', varTop() === '146px', varTop());
}

console.log('\n=== [E] CSS · 배선 — 토스트가 JS 계산값을 쓰고, 배너가 뜨는 같은 프레임에 재계산 ===');
{
  ok('style-v144-title-hud.css: mode-field #toastLayer top = var(--v142-toast-top, calc(env(safe-area-inset-top, 0px) + 162px)) !important (접힘도 JS 값 사용)', CSS_TITLE.includes('top: var(--v142-toast-top, calc(env(safe-area-inset-top, 0px) + 162px)) !important;'));
  ok('펼침 규칙 유지 — mode-field:not(.chips-collapsed) #hud #toastLayer top = var(--v142-toast-top, 292px) !important', CSS_TITLE.includes('html body:is(.mode-field,.mode-dungeon):not(.chips-collapsed) #hud #toastLayer { top: var(--v142-toast-top, 292px) !important; }') && CSS_V142.includes('html body.mode-field:not(.chips-collapsed) #hud #toastLayer { top: var(--v142-toast-top, 292px) !important; }'));
  ok('v125-hud: 접힘 분기(hudTL/hudTR) · 배너 bottom 계산 · 10px 여유 · placeFieldToast 공개', V125.includes("body.classList.contains('chips-collapsed')") && V125.includes("['hudTL', 'hudTR'].forEach(function (id) {") && V125.includes('var bBot = Math.max(rb.bottom, (parseFloat(getComputedStyle(bn).top) || 0) + (bn.offsetHeight || 0));') && V125.includes('if (bBot > 1 && bBot + 10 > top) top = Math.round(bBot) + 10;') && V125.includes('placeFieldToast: placeFieldToast'));
  const iApply = WILD.indexOf('function raidBannerApply(){');
  const applySrc = iApply >= 0 ? WILD.slice(iApply, WILD.indexOf('\n', iApply)) : '';
  const nCalls = (applySrc.match(/placeFieldToast\) window\.CPL\.V125\.placeFieldToast\(\)/g) || []).length;
  ok('raidBannerApply — 배너를 켠 뒤 같은 프레임에 placeFieldToast 호출(숨김 분기 포함 2곳)', nCalls === 2 && applySrc.indexOf('raidBannerPlace(el); el.className = R.bannerCls') >= 0 && applySrc.lastIndexOf('placeFieldToast) window.CPL.V125.placeFieldToast()') > applySrc.indexOf('raidBannerPlace(el); el.className = R.bannerCls'), { nCalls, len: applySrc.length });
  ok('v142 기존 배선 유지 — #fieldRaidBanner top = var(--v142-frb-top, …196px) · raidBannerPlace 의 hudTL/hudTR bottom+8 그대로', CSS_V142.includes('html body #fieldRaidBanner { top: var(--v142-frb-top, calc(env(safe-area-inset-top, 0px) + 196px)) !important; }') && WILD.includes('function raidBannerPlace(el){') && WILD.includes("el.style.setProperty('--v142-frb-top', top + 'px');"));
  ok('배너 팝 애니메이션 frbPop scale 1→1.06 (10px 여유의 근거) 그대로', WILD.includes("raidBannerSet('on spawn'") && read('arcade-play.css').includes('@keyframes frbPop { from { transform: translate(-50%, 0) scale(1); } to { transform: translate(-50%, 0) scale(1.06); } }'));
}

console.log('\n============================================================');
console.log('v149-hub-return-hud test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS: ' + FAILS.join(' | ')); process.exit(1); }
process.exit(0);
