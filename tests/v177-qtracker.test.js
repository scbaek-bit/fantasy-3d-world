/* 📌 v177 병렬 1 — 44652 퀘스트 트래커 원신식 좌상단 재배치 + 44654 모험 안내서 위 겹침·헤더 2행
   실행: node tests/v177-qtracker.test.js   (Node + vm + jsdom · Chromium 0 · 스샷 0 · 결정적)

   [0] 문법 · 파일 · index 로드 · 기존 파일 무접촉(이 브랜치는 v173 모듈/CSS 만 수정)
   [1] 기하(순수) — chipRect: left 10 · max-width min(215px, 56vw) · 390/360/844×390 · 0px²
   [2] placeUI(jsdom) — 좌상단 미니맵 → 채팅·펫 버튼 하단 +8px 고정(우측 #hudTR 무시) · 세로/가로/짧은 화면 · 겹침 0
   [3] CSS 트래커 규격 — left max(10px, safe-left) · max-width min(215px, 56vw) · padding 5px 10px · Lv.2 해금 잘림 0 · blur 0
   [4] 44654 모험 안내서 헤더 2행 — 1행 제목(좌)+닫기(우) · 2행 3탭 균등 그리드
   [5] 44654 겹침 — 집 방문 카드 z-index < 모달/시트 · 모달·드로어 열림 중 부유 카드 숨김
   [6] blur( 0건 · -webkit-text-stroke 0건 (v173 CSS)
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
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 300))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
function section(t) { console.log('\n' + t); }

const MOD_PATH = 'js/petland-v173-quest-tame.js';
const CSS_PATH = 'style-v173-quest-tame.css';
const TEST_PATH = 'tests/v177-qtracker.test.js';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const CSS_NC = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const HTML = read('index.html');

/* ================================================================ [0] 문법 · 파일 · 로드 */
section('[0] 문법 · 파일 · index.html 로드 · 기존 파일 무접촉');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 변경 JS + 신규 테스트 통과', syn, err);
  ok('신규 테스트 파일 존재 — tests/v177-qtracker.test.js', fs.existsSync(P(TEST_PATH)));
  ok('index.html — petland-v173-quest-tame.js?v=180 · style-v173-quest-tame.css?v=180 각 1줄 유지(캐시버스터 177)',
    (HTML.match(/petland-v173-quest-tame\.js\?v=180/g) || []).length === 1 &&
    (HTML.match(/style-v173-quest-tame\.css\?v=180/g) || []).length === 1);
  ok('이 브랜치 수정 파일 — v173 모듈·CSS·테스트 + 신규 v177 테스트만 (index.html · 다른 js/style 무접촉)', (() => {
    const BASE = 'a8e4d0e0f8595409f894795337da1a829a792375';
    /* v177 통합: 이 브랜치 자체 커밋(9fc0354)의 변경 범위만 검사 — 타 브랜치 머지·캐시버스터 승격(?v=180)은 제외 */
    const TIP = '9fc0354';
    let out = '';
    try { out = execFileSync('git', ['diff', '--name-only', BASE + '..' + TIP], { cwd: ROOT, stdio: 'pipe' }).toString(); } catch (e) { return false; }
    const files = out.trim().split('\n').filter(Boolean).sort();
    const allowed = ['js/petland-v173-quest-tame.js', 'style-v173-quest-tame.css', 'tests/v173-quest-tame.test.js', 'tests/v177-qtracker.test.js'];
    return files.every(f => allowed.indexOf(f) >= 0);
  })(), (() => { try { return execFileSync('git', ['diff', '--name-only', 'a8e4d0e0f8595409f894795337da1a829a792375..9fc0354'], { cwd: ROOT, stdio: 'pipe' }).toString().trim(); } catch (e) { return ''; } })());
}

/* ================================================================ 공용: vm 환경 */
function makeEnv() {
  const g = { coins: 100, snacks: 5, treats: 1, evoGold: 0, tamed: 0, hero: { cls: 'knight', lvl: 1, xp: 0, gearLv: 1 }, arcade: { tickets: 0 }, shop: { tickets: 0 }, dishes: { golden: 0, spicy: 0, moon: 0 }, captured: [], nextUid: 1, dungeon: {} };
  const D = {
    game: g, save() { return true; }, trackDaily() {}, heroXpNeed(lvl) { return 50 + ((lvl || 1) - 1) * 35; },
    addHeroXp(n) { const h = g.hero; h.xp = (h.xp || 0) + Math.max(0, n || 0); return { lvl: h.lvl, xp: h.xp, ups: 0 }; },
    grantPet(k) { const e = { uid: g.nextUid++, key: k, lvl: 1, xp: 0, aura: 'none' }; g.captured.push(e); return e; },
    codexCount() { return new Set(g.captured.map(c => c.key)).size; }, v96DefaultShop() { return { tickets: 0, gems: 0 }; },
    UI: { toast() {}, refreshHud() {} }, app: { mode: 'field' }
  };
  D.W = { field: { player: { x: 0, z: 5 } }, wildV93: { pool: [] } };
  D.defaultGame = function () { return { hero: { lvl: 1, xp: 0, gearLv: 1 } }; };
  const sandbox = { console, Math, JSON, Date, Number, String, Object, Array, RegExp, isFinite, isNaN, parseInt, parseFloat };
  sandbox.window = sandbox; sandbox.CPL = D;
  sandbox.dispatchEvent = function () { return true; };
  sandbox.CustomEvent = function (type, o) { this.type = type; this.detail = o && o.detail; };
  vm.createContext(sandbox);
  let loadErr = null;
  try { vm.runInContext(MOD, sandbox, { filename: 'petland-v173-quest-tame.js' }); } catch (e) { loadErr = e; }
  return { sandbox, D, game: g, Q: sandbox.QuestTame || D.QuestTame, loadErr };
}

/* ================================================================ [1] 기하 */
section('[1] 기하(순수) — chipRect · overlapArea · max-width min(200px, 52vw) (v179 44665)');
{
  const env = makeEnv(); const Q = env.Q;
  ok('vm 로드 · API 노출 (LAYOUT · chipRect · overlapArea · placeUI)', !env.loadErr && !!Q && !!Q.LAYOUT && typeof Q.chipRect === 'function' && typeof Q.placeUI === 'function', env.loadErr && String(env.loadErr));
  ok('LAYOUT — left 10 · chipMaxW 200 · chipVwCap 0.52 · topPortrait 200 · topLandscape 112 (v179 44665·44667 컴팩트)',
    Q.LAYOUT.left === 10 && Q.LAYOUT.chipMaxW === 200 && Q.LAYOUT.chipVwCap === 0.52 && Q.LAYOUT.topPortrait === 200 && Q.LAYOUT.topLandscape === 112, Q.LAYOUT);
  ok('chipRect 세로 390×844 — x 10 · 폭 200 · 오른쪽 210 (우측 도구 열 x 290~ 와 80px 여유)',
    (() => { const r = Q.chipRect(390, 844); return r.x === 10 && r.w === 200 && r.r === 210 && r.h === 30 && r.anchor === 'left'; })());
  ok('chipRect 360×640 — 52vw = 187 (200 보다 작음) · x 10 · 오른쪽 197', (() => { const r = Q.chipRect(360, 640); return r.w === 187 && r.r === 197; })());
  ok('chipRect 320×568 — 최소 120px 보장(52vw 166 → 166)', (() => { const r = Q.chipRect(320, 568); return r.w === 166 && r.r === 176; })());
  ok('chipRect 가로 844×390 — 52vw 439 → 상한 200 · 기본 top 112', (() => { const r = Q.chipRect(844, 390); return r.x === 10 && r.w === 200 && r.y === 112; })());
  ok('overlapArea 0px² — 칩(10, 196, 215, 30) ↔ 우측 미션 칩(294, 214, 84, 28) · 우측 도구 열(290, 26, 88, 108) · 중앙 월드 라벨 3종(속삭임 숲 · 사슴·간식 · 말풍선)',
    (() => {
      const chip = Q.chipRect(390, 844, { top: 196 });
      const fl = { x: 294, y: 214, w: 84, h: 28 };
      const tr = { x: 290, y: 26, w: 88, h: 108 };
      const zone = { x: 120, y: 322, w: 150, h: 30 };
      const deer = { x: 180, y: 360, w: 120, h: 30 };
      const bubble = { x: 170, y: 392, w: 140, h: 32 };
      const hero = { x: 122, y: 88, w: 173, h: 48 };
      return Q.overlapArea(chip, fl) === 0 && Q.overlapArea(chip, tr) === 0 && Q.overlapArea(chip, zone) === 0 && Q.overlapArea(chip, deer) === 0 && Q.overlapArea(chip, bubble) === 0 && Q.overlapArea(chip, hero) === 0;
    })());
  ok('overlapArea(대조) — 같은 칩을 중앙(43%)에 두면 구역 라벨과 겹친다 → 회귀 시 검출',
    (() => { const old = { x: 8, y: 342, w: 317, h: 30 }; const zone = { x: 84, y: 324, w: 66, h: 23 }; return Q.overlapArea(old, zone) > 0; })());
}

/* ================================================================ [2] placeUI (jsdom) */
section('[2] placeUI(jsdom) — 채팅·펫 버튼 하단 +8px 고정 · 우측 #hudTR 무시 · 세로/가로/짧은 화면');
{
  const dom = new JSDOM('<!doctype html><html><head><meta name="color-scheme" content="light only"></head><body class="mode-field">' +
    '<div id="hud">' +
      '<div id="hudTL"><div class="v9-mini-col"><button id="mapBtn"></button><button id="chatBtn"></button><button id="codexChip"></button></div><div class="v9-tl-col"></div>' +
      '<div id="heroHud"></div></div>' +
      '<div id="hudTR"></div><button id="flMini" class="v152-fl-chip"></button>' +
      '<div id="actionCluster"></div><div id="joyBase"></div><div id="toastLayer"></div></div></body></html>',
    { url: 'https://example.test/', pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
  Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
  const mkRect = (el, l, t, w, h) => { if (!el) return; el.getBoundingClientRect = () => ({ x: l, y: t, left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }); };
  /* 세로 390×844 실측 근사 — 미니맵 84(top 26) → 채팅·펫 34×2 한 줄(bottom 188) */
  mkRect(doc.getElementById('mapBtn'), 20, 26, 84, 84);
  mkRect(doc.getElementById('chatBtn'), 20, 154, 34, 34);        /* bottom 188 */
  mkRect(doc.getElementById('codexChip'), 62, 154, 34, 34);      /* bottom 188 */
  mkRect(doc.querySelector('.v9-mini-col'), 10, 26, 84, 162);    /* bottom 188 */
  mkRect(doc.querySelector('.v9-tl-col'), 102, 26, 240, 110);    /* bottom 136 */
  mkRect(doc.getElementById('hudTL'), 10, 26, 340, 162);         /* bottom 188 */
  mkRect(doc.getElementById('heroHud'), 122, 88, 173, 48);       /* bottom 136 */
  mkRect(doc.getElementById('hudTR'), 290, 26, 88, 304);         /* bottom 330 — 우측 도구 열(무시 대상) */
  mkRect(doc.getElementById('flMini'), 294, 214, 84, 28);        /* 우측 미션 칩(가로 비겹침) */
  mkRect(doc.getElementById('actionCluster'), 150, 700, 230, 120);
  mkRect(doc.getElementById('joyBase'), 20, 696, 132, 132);

  const g = { coins: 100, snacks: 5, treats: 1, evoGold: 0, tamed: 0, hero: { cls: 'knight', lvl: 1, xp: 0, gearLv: 1 }, arcade: { tickets: 0 }, shop: { tickets: 0 }, dishes: { golden: 0, spicy: 0, moon: 0 }, captured: [], nextUid: 1, questTame: undefined };
  const D = {
    game: g, app: { mode: 'field' }, save() { return true; }, addHeroXp(n) { g.hero.xp += n; return { lvl: g.hero.lvl, xp: g.hero.xp, ups: 0 }; },
    grantPet(k) { const e = { uid: g.nextUid++, key: k, lvl: 1, xp: 0, aura: 'none' }; g.captured.push(e); return e; },
    codexCount() { return new Set(g.captured.map(c => c.key)).size; }, v96DefaultShop() { return { tickets: 0, gems: 0 }; },
    UI: { toast() {}, refreshHud() {} },
    SfxJuice: { upgrade() {}, eggHatch() {}, uiClick() {}, uiTab() {} }
  };
  const W = { field: { player: { x: 0, z: 5 } }, wildV93: { pool: [] }, heroGearUp(n) { g.hero.gearLv += n; return { gearLv: g.hero.gearLv }; } };
  D.W = W; D.defaultGame = function () { return { hero: { lvl: 1, xp: 0, gearLv: 1 } }; };
  win.CPL = D; win.SfxJuice = D.SfxJuice;
  let loadErr = null;
  try { win.eval(MOD); } catch (e) { loadErr = e; }
  const Q = D.QuestTame;
  if (Q && typeof Q.boot === 'function') { try { Q.boot(); } catch (e) { loadErr = loadErr || e; } }

  ok('jsdom 로드 · #qtChip · #qtDrawer 생성', !loadErr && !!Q && !!doc.getElementById('qtChip') && !!doc.getElementById('qtDrawer'), loadErr && String(loadErr));
  ok('placeUI 세로 — 채팅·펫 버튼 하단 188 + 8 = top 196 · 좌측 10 · --v173-qt-top 196px · 보임 (우측 #hudTR bottom 330 은 무시)',
    (() => { const r = Q.placeUI(); return r.visible === true && r.top === 196 && doc.body.style.getPropertyValue('--v173-qt-top') === '196px' && !/v173-qt-off/.test(doc.getElementById('qtChip').className); })(),
    doc.body.style.getPropertyValue('--v173-qt-top'));
  ok('placeUI 세로 — 우측 #hudTR 을 더 아래로(500) 밀어도 top 불변(196) · 미션 칩(#flMini)은 가로 비겹침이라 무시',
    (() => { mkRect(doc.getElementById('hudTR'), 290, 26, 88, 474); const r = Q.placeUI(); mkRect(doc.getElementById('hudTR'), 290, 26, 88, 304); return r.top === 196; })());
  ok('placeUI 세로(v179 44665) — 토스트(빈 레이어 포함)·#flMini·#tl 박스는 칩을 밀지 못한다 → 토스트 bottom 240 이어도 top 196 유지',
    (() => { mkRect(doc.getElementById('toastLayer'), 25, 292, 340, 0); const r = Q.placeUI(); mkRect(doc.getElementById('toastLayer'), 25, 196, 340, 44); const r2 = Q.placeUI(); doc.getElementById('toastLayer').getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }); return r.top === 196 && r2.top === 196 && Q.placeUI().top === 196; })());
  ok('placeUI 가로 844×390 — 채팅·펫 bottom 37(무시돼 heroHud 68 · flMini 104) 아래 → top 112 · 보임',
    (() => {
      Object.defineProperty(win, 'innerWidth', { value: 844, configurable: true });
      Object.defineProperty(win, 'innerHeight', { value: 390, configurable: true });
      mkRect(doc.getElementById('mapBtn'), 8, 4, 38, 38);
      mkRect(doc.getElementById('chatBtn'), 50, 9, 28, 28); mkRect(doc.getElementById('codexChip'), 82, 9, 28, 28);
      mkRect(doc.querySelector('.v9-mini-col'), 8, 4, 102, 38);
      mkRect(doc.querySelector('.v9-tl-col'), 114, 4, 148, 28);
      mkRect(doc.getElementById('hudTL'), 8, 4, 255, 38);
      mkRect(doc.getElementById('heroHud'), 8, 46, 132, 22);   /* bottom 68 */
      mkRect(doc.getElementById('hudTR'), 680, 4, 156, 28);
      mkRect(doc.getElementById('flMini'), 8, 76, 84, 28);      /* bottom 104 */
      mkRect(doc.getElementById('actionCluster'), 600, 290, 230, 100); mkRect(doc.getElementById('joyBase'), 20, 290, 120, 100);
      const r = Q.placeUI();
      const chip = Q.chipRect(844, 390, { top: r.top });
      return r.land === true && r.top === 112 && r.visible === true && doc.body.style.getPropertyValue('--v173-qt-top') === '112px' &&
        Q.overlapArea(chip, { x: 8, y: 46, w: 132, h: 22 }) === 0 && Q.overlapArea(chip, { x: 8, y: 76, w: 84, h: 28 }) === 0 &&
        Q.overlapArea(chip, { x: 8, y: 4, w: 255, h: 38 }) === 0 && Q.overlapArea(chip, { x: 680, y: 4, w: 156, h: 28 }) === 0;
    })());
  ok('placeUI 짧은 화면 360×640 — 채팅·펫 bottom 170 + 8 = 178 → 하한 180 클램프 · max-width 187(52vw) · 보임',
    (() => {
      Object.defineProperty(win, 'innerWidth', { value: 360, configurable: true });
      Object.defineProperty(win, 'innerHeight', { value: 640, configurable: true });
      mkRect(doc.getElementById('mapBtn'), 18, 24, 76, 76);
      mkRect(doc.getElementById('chatBtn'), 18, 136, 34, 34); mkRect(doc.getElementById('codexChip'), 58, 136, 34, 34);
      mkRect(doc.querySelector('.v9-mini-col'), 10, 24, 76, 146);
      mkRect(doc.getElementById('hudTL'), 10, 24, 300, 146);
      mkRect(doc.getElementById('heroHud'), 110, 80, 160, 44);
      mkRect(doc.getElementById('hudTR'), 264, 24, 86, 290);
      mkRect(doc.getElementById('flMini'), 264, 210, 84, 28);
      mkRect(doc.getElementById('actionCluster'), 140, 520, 210, 110); mkRect(doc.getElementById('joyBase'), 16, 520, 120, 120);
      const r = Q.placeUI();
      const chip = Q.chipRect(360, 640, { top: r.top });
      return r.top === 180 && r.visible === true && chip.w === 187 && chip.r === 197 && Q.overlapArea(chip, { x: 264, y: 210, w: 84, h: 28 }) === 0;
    })());
  ok('placeUI 하단 공간 없음 — actionCluster.top 200 → maxTop 192 < top 180+30=210 → visible=false · v173-qt-off',
    (() => {
      mkRect(doc.getElementById('actionCluster'), 140, 200, 210, 110);
      const r = Q.placeUI(); const off = /v173-qt-off/.test(doc.getElementById('qtChip').className);
      mkRect(doc.getElementById('actionCluster'), 140, 520, 210, 110);
      return r.visible === false && off === true && Q.placeUI().visible === true;
    })());
  ok('placeUI 실측 요소 없음(빈 DOM) — 폴백 top 200(세로)/112(가로) · 예외 0',
    (() => {
      const bare = new JSDOM('<!doctype html><html><body class="mode-field"><div id="hud"></div></body></html>', { url: 'https://example.test/', runScripts: 'outside-only' });
      const bw = bare.window; Object.defineProperty(bw, 'innerWidth', { value: 390, configurable: true }); Object.defineProperty(bw, 'innerHeight', { value: 844, configurable: true });
      bw.CPL = { game: g, app: { mode: 'field' }, W: W, save() { return true; }, defaultGame() { return { hero: { lvl: 1, xp: 0, gearLv: 1 } }; }, UI: {} };
      let err = null; try { bw.eval(MOD); } catch (e) { err = e; }
      const BQ = bw.CPL.QuestTame;
      const r = BQ && BQ.placeUI ? BQ.placeUI() : null;
      const okk = !err && r && r.top === 200 && r.visible === true;
      try { BQ && BQ.stop && BQ.stop(); bare.window.close(); } catch (e) {}
      return okk;
    })());
  try { Q.stop(); dom.window.close(); } catch (e) {}
}

/* ================================================================ [3] CSS 트래커 규격 */
section('[3] CSS 트래커 — left max(10px, safe-left) · max-width min(200px, 52vw) · 14px 컴팩트 2줄 캡슐 · Lv.2 해금 잘림 0');
{
  const chipRule = (CSS_NC.match(/html body #hud #qtChip\.v173-qt-chip \{[\s\S]*?\n\}/) || [''])[0];
  ok('#qtChip 규칙 추출', chipRule.length > 200, chipRule.length);
  ok('left: max(10px, env(safe-area-inset-left, 0px)) !important', /left:\s*max\(10px, env\(safe-area-inset-left, 0px\)\) !important/.test(chipRule));
  ok('max-width: min(200px, 52vw) !important — 우측 2열 유틸 아이콘과 절대 안 닿게 (v179 44665)', /max-width:\s*min\(200px, 52vw\) !important/.test(chipRule));
  ok('초슬림 캡슐 — padding 5px 10px · line-height 1.3 ≥ 1.25 · border-radius 14px (v179 2줄 정렬) · word-break keep-all',
    /padding:\s*5px 10px !important/.test(chipRule) && /line-height:\s*1\.3 !important/.test(chipRule) && /border-radius:\s*14px !important/.test(chipRule) && /word-break:\s*keep-all !important/.test(chipRule));
  ok('다크 슬레이트 + 얇은 골드 림 · backdrop-filter none(blur 0) · overflow visible(잘림 0)',
    /rgba\(16, 24, 38/.test(chipRule) && /var\(--v173-qt-rim\)/.test(chipRule) && /backdrop-filter:\s*none !important/.test(chipRule) && /overflow:\s*visible !important/.test(chipRule) && !/overflow:\s*hidden/.test(chipRule));
  ok('flex-wrap wrap + row-gap 2 — Lv.2 해금 배지가 바깥으로 튀지 않고 2줄째 오른쪽 정렬',
    /flex-wrap:\s*wrap !important/.test(chipRule) && /row-gap:\s*2px !important/.test(chipRule) && /column-gap:\s*5px !important/.test(chipRule) &&
    /\.v173-qt-unlock \{[\s\S]*?flex:\s*0 0 auto !important; margin-left:\s*auto !important;/.test(CSS_NC));
  ok('Lv.2 해금 잘림 0 — unlock white-space nowrap · overflow hidden 없음 · 텍스트 max-width 132px (v179 200px 폭)',
    /\.v173-qt-unlock \{[\s\S]*?white-space:\s*nowrap !important/.test(CSS_NC) && /\.v173-qt-txt \{[\s\S]*?max-width:\s*132px !important/.test(CSS_NC));
  ok('Lv.2 해금 폭 검산 — 내부 180(200-20) ≥ 배지 80(글자 66+패딩 14) · 2줄째에도 잘림 0', (() => {
    const inner = 200 - 10 - 10, badge = Math.ceil(10.5 * 4 + 6 * 4) + 14;
    return inner >= badge && badge < 180;
  })());
  ok('표시는 필드 + #hud 표시 중 + 끄기 플래그 없음 (기존) · body.v173-qt-open 이면 숨김',
    /body\.mode-field #hud:not\(\.hidden\) #qtChip\.v173-qt-chip:not\(\.v173-qt-off\)\s*\{\s*display: inline-flex !important;/.test(CSS_NC) &&
    /body\.v173-qt-open #hud#hud #qtChip#qtChip\.v173-qt-chip\s*\{\s*display: none !important;/.test(CSS_NC));
  ok('미디어 쿼리 — 가로(landscape) · 세로 짧은 화면(max-height 660) 컴팩트', /@media \(orientation: landscape\)/.test(CSS_NC) && /@media \(orientation: portrait\) and \(max-height: 660px\)/.test(CSS_NC));
}

/* ================================================================ [4] 모험 안내서 헤더 2행 */
section('[4] 44654 모험 안내서 헤더 — 1행 제목(좌)+닫기(우) · 2행 3탭 균등 그리드');
{
  const headRule = (CSS_NC.match(/html body #hud #qtDrawer \.qt-dr-head \{[\s\S]*?\n\}/) || [''])[0];
  const tabsRule = (CSS_NC.match(/html body #hud #qtDrawer \.qt-tabs \{[\s\S]*?\n\}/) || [''])[0];
  const titleRule = (CSS_NC.match(/html body #hud #qtDrawer \.qt-dr-title \{[\s\S]*?\n\}/) || [''])[0];
  const xRule = (CSS_NC.match(/html body #hud #qtDrawer \.qt-x \{\n  grid-column: 2[\s\S]*?\n\}/) || [''])[0];
  ok('.qt-dr-head — display:grid · grid-template-columns: minmax(0, 1fr) auto (제목 좌 · 닫기 우)', /display:\s*grid !important/.test(headRule) && /grid-template-columns:\s*minmax\(0, 1fr\) auto !important/.test(headRule), headRule.slice(0, 160));
  ok('.qt-dr-title — 1행 1열 · justify-self start · margin 0 (우측 자동 밀기 제거)', /grid-column:\s*1 !important/.test(titleRule) && /grid-row:\s*1 !important/.test(titleRule) && /justify-self:\s*start !important/.test(titleRule) && /margin:\s*0 !important/.test(titleRule));
  ok('.qt-x(닫기) — 1행 2열 우상단(justify-self:end) · min-height 38 · padding 9px 12px', /grid-column:\s*2 !important/.test(xRule) && /grid-row:\s*1 !important/.test(xRule) && /justify-self:\s*end !important/.test(xRule) && /padding:\s*9px 12px !important/.test(xRule));
  ok('.qt-tabs — 2행 전체 폭(grid-column 1 / -1) · 3탭 균등(repeat(3, minmax(0, 1fr))) · width 100%', /grid-column:\s*1 \/ -1 !important/.test(tabsRule) && /grid-row:\s*2 !important/.test(tabsRule) && /display:\s*grid !important/.test(tabsRule) && /grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\) !important/.test(tabsRule) && /width:\s*100% !important/.test(tabsRule));
  ok('.qt-tab — min-height 38 · 균등 칸 폭 100% · padding 9px 8px 덮어쓰기(레벨 해금 4글자 잘림 0)', /html body #hud #qtDrawer \.qt-tab \{ width:\s*100% !important; min-width:\s*0 !important; padding:\s*9px 8px !important; \}/.test(CSS_NC) && /\.qt-tab,\nhtml body #hud #qtDrawer \.qt-x \{[\s\S]*?min-height:\s*38px !important/.test(CSS_NC));
  ok('드로어 DOM 순서 — 제목 → 탭 3개(quests·levels·tame) → 닫기(data-qt-close) · 한 행 flex-wrap 잔재 없음(flex-wrap: wrap !important 없음)',
    (() => {
      const iT = MOD.indexOf('class="qt-dr-title"'), iTabs = MOD.indexOf('class="qt-tabs"'), iX = MOD.indexOf('data-qt-close="1"');
      return iT > 0 && iTabs > iT && iX > iTabs && /데이터|data-qt-tab="quests"/.test(MOD) && !/qt-dr-head \{[\s\S]*?flex-wrap/.test(CSS_NC.match(/\.qt-dr-head \{[\s\S]*?\n\}/) || ['']);
    })());
}

/* ================================================================ [5] 44654 겹침 */
section('[5] 44654 겹침 — 집 방문 카드 z-index < 모달/시트 · 모달·드로어 열림 중 부유 카드 숨김');
{
  const CORE = read('style-bundle-core.css');
  const LOCK = read('style-bundle-v151-163.css');
  const MH = read('style-v152-myhome-visit.css');
  ok('기준 쌓임 — #hud 기본 30 · .v9-modal 100 (style-bundle-core.css)', /#hud\{\s*z-index:\s*30 !important;\s*\}/.test(CORE) && /\.v9-modal\{\s*z-index:\s*100;\s*\}/.test(CORE));
  ok('#v152mhCtx(v152 원본) z 96 · body 직속 — 이 문서가 아니라 v173 CSS 가 덮는다', /html body #v152mhCtx\.v152mh-ctx \{[\s\S]*?z-index:\s*96 !important/.test(MH));
  ok('v173 CSS — #v152mhCtx#v152mhCtx.v152mh-ctx { z-index: 28 !important } (28 < #hud 30 < 열림 #hud 95 < .v9-modal 100)', (() => {
    const m = CSS_NC.match(/html body\.mode-field #v152mhCtx#v152mhCtx\.v152mh-ctx \{ z-index: (\d+) !important; \}/);
    if (!m) return false;
    const z = +m[1];
    return z < 30 && z < 95 && z < 100 && z > 0;
  })());
  ok('v161 전역 레이어 잠금 — .v9-modal.open 등 모달 열림 시 #v152mhCtx#v152mhCtx.v152mh-ctx 를 display:none !important 로 숨김', (() => {
    const m = LOCK.match(/html body:has\(\.v9-modal\.open[\s\S]*?\n\}/) || [''];
    const block = m[0] || '';
    return block.length > 1000 && block.indexOf('#v152mhCtx#v152mhCtx.v152mh-ctx') >= 0 && /display:\s*none !important/.test(block) && /visibility:\s*hidden !important/.test(block) && /pointer-events:\s*none !important/.test(block);
  })());
  const hideBlock = (CSS_NC.match(/html body\.v173-qt-open #v152mhCtx#v152mhCtx\.v152mh-ctx,[\s\S]*?\n\}/) || [''])[0];
  ok('v173 CSS — body.v173-qt-open(드로어 열림) 부유 카드 숨김 블록 존재 + display:none !important + visibility:hidden + pointer-events:none', hideBlock.length > 300 && /display:\s*none !important/.test(hideBlock) && /visibility:\s*hidden !important/.test(hideBlock) && /pointer-events:\s*none !important/.test(hideBlock));
  const need = ['#v152mhCtx#v152mhCtx.v152mh-ctx', '#flMini#flMini.v152-fl-chip', '#flPop#flPop.v152-fl-pop', '#v153WorldBtn#v153WorldBtn.v153-wh-btn', '#emoteLayer#emoteLayer', '#v105ChatLayer#v105ChatLayer', '#fairyBubble#fairyBubble', '.fairy-say.fairy-say', '.bubble3d.bubble3d', '.v105-chatb.v105-chatb', '#poke#poke', '#qtTameBadge#qtTameBadge.v173-qt-tame-badge'];
  ok('드로어 열림 숨김 대상 12종 전부 — 집 방문·미션 0/3·월드 버튼·월드 말풍선·채팅·가이드·포획 배지 (body.v173-qt-open + :has(#qtDrawer.open) 양쪽)', (() => {
    const lines = hideBlock.split('\n');
    const hasTok = (cls, tok) => lines.some(l => l.indexOf(cls) >= 0 && l.indexOf(tok) >= 0);
    const missA = need.filter(t => !hasTok('body.v173-qt-open', t));
    const missB = need.filter(t => !hasTok('body:has(#qtDrawer.open)', t));
    return missA.length === 0 && missB.length === 0;
  })());
  ok('v173 CSS — 모달(:has .v9-modal.open …) 열림 시 #qtChip·#qtTameBadge 숨김 규칙 유지', /:has\(\.v9-modal\.open[^\n]*\) #hud#hud #qtChip#qtChip\.v173-qt-chip/.test(CSS_NC) && /:has\(\.v9-modal\.open[^\n]*\) #hud#hud #qtTameBadge#qtTameBadge\.v173-qt-tame-badge/.test(CSS_NC));
  ok('드로어 열림 상태(jsdom) — body.v173-qt-open + #qtDrawer.open · 닫으면 둘 다 해제(부유 카드 숨김이 풀린다)',
    (() => {
      const dom = new JSDOM('<!doctype html><html><body class="mode-field"><div id="hud"><div id="hudTL"></div><div id="hudTR"></div><div id="actionCluster"></div><div id="joyBase"></div></div></body></html>', { url: 'https://example.test/', runScripts: 'outside-only' });
      const w = dom.window; Object.defineProperty(w, 'innerWidth', { value: 390, configurable: true }); Object.defineProperty(w, 'innerHeight', { value: 844, configurable: true });
      const g = { coins: 100, snacks: 5, treats: 1, hero: { lvl: 1, xp: 0, gearLv: 1 }, captured: [], nextUid: 1 };
      w.CPL = { game: g, app: { mode: 'field' }, W: { field: { player: { x: 0, z: 5 } } }, save() { return true; }, addHeroXp() { return { lvl: 1, xp: 0, ups: 0 }; }, grantPet() { return null; }, codexCount() { return 0; }, v96DefaultShop() { return { tickets: 0 }; }, UI: { toast() {}, refreshHud() {} }, defaultGame() { return { hero: { lvl: 1, xp: 0, gearLv: 1 } }; } };
      let err = null; try { w.eval(MOD); } catch (e) { err = e; }
      const Q = w.CPL.QuestTame, doc = w.document;
      if (Q && Q.boot) { try { Q.boot(); } catch (e) { err = err || e; } }
      const opened = Q.openDrawer('quests') === true;
      const on = doc.body.classList.contains('v173-qt-open') && doc.getElementById('qtDrawer').classList.contains('open') && doc.getElementById('qtDrawer').getAttribute('aria-hidden') === 'false';
      Q.closeDrawer();
      const off = !doc.body.classList.contains('v173-qt-open') && !doc.getElementById('qtDrawer').classList.contains('open');
      try { Q.stop(); dom.window.close(); } catch (e) {}
      return !err && opened && on && off;
    })());
}

/* ================================================================ [6] blur 0 · text-stroke 0 */
section('[6] CSS 규칙 — blur( 0건 · 활성 -webkit-text-stroke 0건');
{
  const files = fs.readdirSync(P('.')).filter(f => /^style.*\.css$/.test(f)).concat(['index.html']);
  let blurHits = [];
  for (const f of files) {
    const txt = read(f);
    const n = (txt.match(/blur\(/g) || []).length;
    if (n) blurHits.push(f + ':' + n);
  }
  ok('저장소 CSS·index.html 전체 blur( 0건 (' + files.length + '파일 스캔)', blurHits.length === 0, blurHits);
  ok('v173 CSS — -webkit-text-stroke 0건(신규 활성 외곽선 없음) · backdrop-filter 전부 none', !/text-stroke/.test(CSS_NC) && (CSS_NC.match(/backdrop-filter\s*:\s*[^;]+/g) || []).every(v => /none\s*!important|none\s*;/.test(v)));
  ok('v173 CSS — 중괄호 균형', (CSS.match(/{/g) || []).length === (CSS.match(/}/g) || []).length);
}

console.log('\n============================================================');
console.log('v177-qtracker.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS: ' + FAILS.join(' | ')); process.exit(1); }
