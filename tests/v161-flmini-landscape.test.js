/* 📐 v161 병렬 1 — 가로모드(844×390) #flMini ↔ 조이스틱 겹침(1,152px²) 1줄 수정 회귀
   실행: node tests/v161-flmini-landscape.test.js    (Node + jsdom · Chromium 0)
   원인: style-v152-fun-loop.css:16 이 --v152-fl-top / --v152-fl-pop-top 을 `html body` 에 선언하는데
         js/petland-v152-fun-loop.js placeUI() 가 documentElement(html) 에 setProperty → body 선언에 져
         칩 top 이 항상 216px (가로 의도값 76px 무시) → 조이스틱(28,224,88,88) 위 1,152px² 겹침.
   수정: placeUI() 가 doc.body 에 setProperty (2~3줄 최소 변경) → body 인라인 스타일이 CSS 선언을 이긴다.
   검증:
     [0] 문법 · 최소 변경 · CSS 기본 선언 불변
     [1] jsdom 가로 844×390 — body 에 --v152-fl-top/--v152-fl-pop-top = 76px · html 에는 없음 · 칩 ↔ 조이스틱 0px²
     [2] 세로 390×844 회귀 — top 298/216 정상 · body 에 반영
*/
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
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }

const MOD_PATH = 'js/petland-v152-fun-loop.js';
const CSS_PATH = 'style-v152-fun-loop.css';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);

section('[0] 문법 · 최소 변경 · CSS 기본 선언 불변');
{
  let syn = true, err = '';
  try { execFileSync(process.execPath, ['--check', P(MOD_PATH)], { stdio: 'pipe' }); } catch (e) { syn = false; err = String(e.stderr || e).slice(0, 200); }
  ok('node --check js/petland-v152-fun-loop.js', syn, err);
  const place = MOD.slice(MOD.indexOf('function placeUI()'), MOD.indexOf('/* ================================================================ 11) 이벤트'));
  ok('placeUI() 가 doc.body || doc.documentElement 에 setProperty', /var de = doc\.body \|\| doc\.documentElement;/.test(place) && /de\.style\.setProperty\('--v152-fl-top'/.test(place) && /de\.style\.setProperty\('--v152-fl-pop-top'/.test(place));
  ok('documentElement 에 직접 setProperty 잔존 0', !/doc\.documentElement\.style\.setProperty\('--v152-fl-(top|pop-top)'/.test(MOD) && !/documentElement;\s*$[\s\S]{0,80}--v152-fl-top/.test(place));
  ok('CSS 기본 선언은 그대로 (html body … 216px) — body 인라인 스타일이 이긴다', /html body \{\s*\n\s*--v152-fl-top: calc\(env\(safe-area-inset-top, 0px\) \+ 216px\);/.test(CSS));
  ok('변경 범위 최소 — placeUI 의 변수 설정 2줄 외 CSS_HREF/STYLE_ID/SAVE_KEY 무접촉', MOD.includes("var CSS_HREF = 'style-v152-fun-loop.css?v=164';") && !/D\.SAVE_KEY\s*=/.test(MOD));
}

section('[1] jsdom 가로 844×390 — body 변수 76px · 칩 ↔ 조이스틱 0px²');
{
  const dom = new JSDOM(`<!doctype html><html><head></head><body class="mode-field">
    <div id="hud">
      <div id="toastLayer"></div>
      <div id="fieldRaidBanner" class="field-raid-banner"></div>
      <div id="hudTL"></div>
      <div id="hudTR"></div>
      <div id="heroHud" class="v9-herohud glass"></div>
      <div id="actionCluster">
        <button type="button" id="btnUlt"></button>
        <button type="button" id="btnAttack"></button>
        <button type="button" id="btnContext" class="v9-act ctx"></button>
      </div>
      <div id="joyBase"></div>
      <div id="codexModal" class="v9-modal" aria-hidden="true"></div>
    </div>
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  win.innerWidth = 390; win.innerHeight = 844;
  const game = { coins: 100, snacks: 2, arcade: { tickets: 0 } };
  const CPL = { game, save() { return true; }, UI: { refreshHud() {} } };
  win.CPL = CPL;
  win.eval(MOD);
  const FL = CPL.FunLoop;
  FL._setClock(function () { return new Date(2026, 11, 31, 12, 0, 0).getTime(); });
  FL.boot(); FL.ensureState(); FL.updateUI(); FL.stop();
  const chip = doc.getElementById('flMini');
  const mkRect = (l, t, w, h) => ({ left: l, top: t, width: w, height: h, right: l + w, bottom: t + h, x: l, y: t });
  /* v160 감사 실측과 동일한 가로 844×390 배치 */
  win.innerWidth = 844; win.innerHeight = 390;
  doc.getElementById('hudTL').getBoundingClientRect = () => mkRect(8, 4, 102, 38);
  doc.getElementById('hudTR').getBoundingClientRect = () => mkRect(712, 4, 124, 28);
  doc.getElementById('heroHud').getBoundingClientRect = () => mkRect(8, 46, 132, 22);
  doc.getElementById('joyBase').getBoundingClientRect = () => mkRect(28, 224, 88, 88);
  doc.getElementById('actionCluster').getBoundingClientRect = () => mkRect(640, 101, 204, 289);
  doc.getElementById('btnUlt').getBoundingClientRect = () => mkRect(0, 0, 0, 0);
  doc.getElementById('toastLayer').getBoundingClientRect = () => mkRect(0, 0, 0, 0);
  const pl = FL.placeUI();
  ok('placeUI 가로 — land true · left 앵커 · top 76 (heroHud bottom 68+8)', pl.land === true && chip.classList.contains('v152-fl-left') && pl.top === 76 && pl.popTop === 76, pl);
  ok('body.style --v152-fl-top = 76px · --v152-fl-pop-top = 76px (CSS html body 선언을 이기는 위치)', doc.body.style.getPropertyValue('--v152-fl-top') === '76px' && doc.body.style.getPropertyValue('--v152-fl-pop-top') === '76px', [doc.body.style.getPropertyValue('--v152-fl-top'), doc.body.style.getPropertyValue('--v152-fl-pop-top')]);
  ok('documentElement(html) 에는 값 없음 — 수정 전 버그 재발 0', doc.documentElement.style.getPropertyValue('--v152-fl-top') === '' && doc.documentElement.style.getPropertyValue('--v152-fl-pop-top') === '');
  /* 칩 실측 사각형: left 8 · top 76 · 84×26 (CSS) ↔ 조이스틱 (28,224,88,88) */
  const chipRect = mkRect(8, pl.top, 84, 26), joyRect = mkRect(28, 224, 88, 88);
  const w = Math.min(chipRect.right, joyRect.right) - Math.max(chipRect.left, joyRect.left);
  const h = Math.min(chipRect.bottom, joyRect.bottom) - Math.max(chipRect.top, joyRect.top);
  const overlap = (w > 0 && h > 0) ? w * h : 0;
  ok('칩 ↔ 조이스틱 교차 0px² (수정 전 216px → 1,152px² 였음)', overlap === 0 && chipRect.bottom === 102 && chipRect.bottom < joyRect.top, { chipRect, joyRect, overlap });
}

section('[2] 세로 390×844 회귀 — 기존 배치 유지');
{
  const dom = new JSDOM(`<!doctype html><html><head></head><body class="mode-field">
    <div id="hud"><div id="toastLayer"></div><div id="fieldRaidBanner"></div><div id="hudTL"></div><div id="hudTR"></div><div id="heroHud"></div>
      <div id="actionCluster"><button id="btnUlt"></button><button id="btnAttack"></button><button id="btnContext"></button></div><div id="joyBase"></div></div>
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  win.innerWidth = 390; win.innerHeight = 844;
  const CPL = { game: { coins: 100, snacks: 2, arcade: { tickets: 0 } }, save() { return true; }, UI: { refreshHud() {} } };
  win.CPL = CPL;
  win.eval(MOD);
  const FL = CPL.FunLoop; FL._setClock(function () { return new Date(2026, 11, 31, 12, 0, 0).getTime(); });
  FL.boot(); FL.ensureState(); FL.updateUI(); FL.stop();
  const chip = doc.getElementById('flMini');
  const mkRect = (l, t, w, h) => ({ left: l, top: t, width: w, height: h, right: l + w, bottom: t + h, x: l, y: t });
  doc.getElementById('hudTL').getBoundingClientRect = () => mkRect(12, 36, 250, 254);
  doc.getElementById('hudTR').getBoundingClientRect = () => mkRect(291, 22, 87, 186);
  doc.getElementById('btnUlt').getBoundingClientRect = () => mkRect(274, 553, 46, 46);
  doc.getElementById('actionCluster').getBoundingClientRect = () => mkRect(150, 500, 240, 344);
  doc.getElementById('btnContext').getBoundingClientRect = () => mkRect(168, 428, 212, 62);
  doc.getElementById('joyBase').getBoundingClientRect = () => mkRect(18, 668, 108, 108);
  doc.getElementById('toastLayer').getBoundingClientRect = () => mkRect(0, 0, 0, 0);
  const pl = FL.placeUI();
  ok('세로 — left 앵커 없음 · top 298 (펼침 HUD 290+8) · popTop 298', pl.land === false && pl.visible === true && pl.top === 298 && pl.popTop === 298 && !chip.classList.contains('v152-fl-left'), pl);
  ok('body.style --v152-fl-top = 298px · --v152-fl-pop-top = 298px', doc.body.style.getPropertyValue('--v152-fl-top') === '298px' && doc.body.style.getPropertyValue('--v152-fl-pop-top') === '298px');
  ok('errors 0', FL.stats.errors === 0, FL.stats.errors);
}

console.log('\n=== v161-flmini-landscape 결과: PASS ' + PASS + ' / FAIL ' + FAIL + ' ===');
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
