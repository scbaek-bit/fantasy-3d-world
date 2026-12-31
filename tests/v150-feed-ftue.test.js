/* v150 병렬 1 — 접힘 알림 피드(#v105MiniFeed) 비겹침 · FTUE↔돌발 레이드 배너/토스트 분리 · 월드 말풍선 44069(모달 관통·겹침·유령)
   실행: node tests/v150-feed-ftue.test.js   (Node + jsdom + three.min.js · 브라우저/Chromium 0)
   검증:
     [0] 문법 · 불변(SAVE_KEY/SAVE_VERSION · CSS 중괄호 · index.html 로드 CSS/JS)
     [A] V.feedPlace() jsdom 실런타임 — 접힘/펼침 × 레이드 on/off × FTUE on/off 8조합 전부
         #hudTL · #heroHud · #fieldToast · #fieldRaidBanner · #cplFtueBadge 와 교차 0px²(min-gap ≥ 8)
         · HUD 숨김(전환 프레임 — v149-live-return-from-aqua.png) 에서 0+8=8px 맨 위 좌측 금지 → 숨김 후 재배치
     [B] FTUE 알약(#cplFtueBadge) ↔ 돌발 레이드 배너 — 같은 프레임 회피(10px) · placeFieldToast 가 배지 아래로(8px)
     [C] 말풍선 44069 — 모달 열림 중 100% 숨김(#arcadeHubModal.open 포함) · 말풍선끼리 겹침 0(≥6px) · 카메라 뒤/화면 밖/대상 소실 유령 차단
*/
'use strict';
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
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);
const ZERO = () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 });
const rect = (l, t, r, b) => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t, x: l, y: t });
const interArea = (a, b) => { if (!a || !b) return 0; const w = Math.min(a.right, b.right) - Math.max(a.left, b.left); const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return (w > 0 && h > 0) ? Math.round(w * h * 100) / 100 : 0; };
const gapV = (a, b) => Math.max(b.top - a.bottom, a.top - b.bottom); /* 세로 간격(양수 = 분리) */

const V105 = read('js/petland-v105.js');
const V92 = read('js/petland-v92.js');
const V95 = read('js/petland-v95.js');
const ONB = read('js/petland-onboarding.js');
const V125 = read('js/petland-v125-hud.js');
const WILD = read('js/petland-wild-v93.js');
const AUI = read('js/petland-arcade-ui.js');
const CSS114 = read('style-v114-polish.css');
const CSS105H = read('style-v105-hud.css');
const CORE = read('js/petland-v96-core.js');
const HTML = read('index.html');
const THREE_SRC = read('lib/three.min.js');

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

/* ================================================================ [0] 문법 · 불변 */
console.log('\n[0] 문법 · 불변');
{
  let syn = true, err = '';
  const files = ['js/petland-v105.js', 'js/petland-v92.js', 'js/petland-v95.js', 'js/petland-onboarding.js', 'js/petland-v125-hud.js', 'js/petland-wild-v93.js', 'js/petland-arcade-ui.js'];
  for (const f of files) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 7파일 통과', syn, err);
  ok('SAVE_KEY · SAVE_VERSION 불변 — cube-pet-land-v37-save · 37', /D\.SAVE_KEY = 'cube-pet-land-v37-save';/.test(CORE) && /D\.SAVE_VERSION = 37;/.test(CORE));
  ok('style-v114-polish.css 중괄호 균형', (CSS114.match(/\{/g) || []).length === (CSS114.match(/\}/g) || []).length, [(CSS114.match(/\{/g) || []).length, (CSS114.match(/\}/g) || []).length]);
  ok('style-v105-hud.css 중괄호 균형', (CSS105H.match(/\{/g) || []).length === (CSS105H.match(/\}/g) || []).length);
  ok('index.html 이 실제로 로드하는 파일에 반영 — style-v114-polish.css?v=155 · style-v105-hud.css?v=155 · petland-v105.js?v=155 · petland-onboarding.js?v=155',
    HTML.includes('href="style-v114-polish.css?v=155"') && HTML.includes('href="style-v105-hud.css?v=155"') && HTML.includes('src="js/petland-v105.js?v=155"') && HTML.includes('src="js/petland-onboarding.js?v=155"') && HTML.includes('src="js/petland-v92.js?v=155"'));
  ok('index.html — #arcadeHubModal 은 .v9-modal · #hud 내부(z-index 30) 에 있고 #v105ChatLayer 는 body 자식(z 64) → 모달 위 관통 원인 구조 확인',
    /<div id="arcadeHubModal" class="v9-modal"/.test(HTML) && /#hud\{ z-index:30 !important; \}/.test(read('style-v92.css')) && /#v105ChatLayer\{ position: fixed; inset: 0; pointer-events: none; z-index: 64;/.test(CSS105H));
  ok('#v105MiniFeed 말줄임 CSS — overflow hidden · row span min-width 0 + text-overflow ellipsis', /#v105MiniFeed\{[^}]*overflow: hidden;/.test(CSS105H) && /#v105MiniFeed \.v105-feed-row span\{ min-width: 0;[^}]*text-overflow: ellipsis;/.test(CSS105H));
}

/* ================================================================ [A] V.feedPlace() jsdom 실런타임 — 8조합 0px² */
function buildFeedDom() {
  const dom = new JSDOM(`<!doctype html><html><head></head><body class="mode-field chips-collapsed">
    <div id="hud">
      <div id="toastLayer"><div class="v9-toast on" id="fieldToast">돌발 레이드! 황금 빛기둥…</div></div>
      <div class="hud-drag v9-tl" id="hudTL">
        <div class="v9-mini-col">
          <button type="button" id="mapBtn" class="v9-minimap"></button>
          <button type="button" id="chatBtn" class="v9-roundbtn"></button>
          <button type="button" id="codexChip" class="v9-roundbtn codex"></button>
        </div>
        <div class="v9-tl-col">
          <div class="v9-chiprow"><button type="button" id="zoneChip"></button><button type="button" id="chipsToggle"></button></div>
          <div id="heroHud"></div>
        </div>
      </div>
      <div class="hud-drag v9-tr" id="hudTR"></div>
      <div id="arcadeHubModal" class="v9-modal" aria-hidden="true"></div>
    </div>
    <div id="chatDrawer"></div>
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
  Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
  const D = win.CPL = win.CPL || {};
  D.W = {}; D.UI = { toast() {}, updateEmotes() {} };
  D.game = { hero: { cls: 'knight' }, potions: 5, charms: 2, snacks: 3, mpPotions: 2 };
  D.app = { mode: 'field' };
  win.eval(V105);
  return { dom, win, doc, V: D.V105 };
}

(async () => {
  console.log('\n[A] V.feedPlace() — 접힘/펼침 × 레이드 on/off × FTUE on/off (jsdom 실좌표)');
  {
    const { dom, win, doc, V } = buildFeedDom();
    ok('부트 — V105.feedPlace · V105.chatFeed 노출', V && typeof V.feedPlace === 'function' && typeof V.chatFeed === 'function');
    const el = (id) => doc.getElementById(id);
    const hudTL = el('hudTL'), hudTR = el('hudTR'), col = doc.querySelector('#hudTL .v9-tl-col'), hero = el('heroHud'),
      codexChip = el('codexChip'), chatBtn = el('chatBtn'), banner = el('fieldRaidBanner') || (() => { const b = doc.createElement('div'); b.id = 'fieldRaidBanner'; b.className = 'field-raid-banner'; b.setAttribute('aria-live', 'polite'); doc.body.appendChild(b); return b; })(),
      toast = el('fieldToast'), badge = (() => { const b = doc.createElement('div'); b.id = 'cplFtueBadge'; b.className = 'cplftue-badge'; doc.body.appendChild(b); return b; })();

    const FEED_W = 390 * 0.58, ROW_H = 22.4;
    const setR = (node, r) => { node.getBoundingClientRect = () => (r ? Object.assign({ x: r.left, y: r.top }, r) : ZERO()); };
    const state = { collapsed: true, banner: false, ftue: false };
    const geom = {};
    function applyGeom() {
      const collapsed = state.collapsed;
      const hudBottom = collapsed ? 186 : 266;           /* 실측: 24 + 62+8+42+8+42 = 186 · 펼침 카드 bottom 266 */
      setR(hudTL, rect(12, 24, 272, hudBottom));
      setR(hudTR, rect(300, 24, 378, 134));
      setR(codexChip, rect(12, 144, 54, 186));
      setR(chatBtn, rect(12, 94, 54, 136));
      setR(col, collapsed ? rect(66, 24, 272, 60) : rect(66, 26, 272, 266));
      setR(hero, rect(132, 810, 264, 832));
      doc.body.classList.toggle('chips-collapsed', collapsed);
      /* 레이드 배너: 접힘 196~230 · 펼침 274~308 (raidBannerPlace: max(196, hudTL bottom+8)) */
      const bTop = collapsed ? 196 : 274;
      if (state.banner) { banner.className = 'field-raid-banner on spawn'; setR(banner, rect(56, bTop, 334, bTop + 34)); }
      else { banner.className = 'field-raid-banner'; setR(banner, null); }
      /* FTUE 알약: hudTL bottom + 8 → 배너 on 이면 배너 bottom + 10 (v150 회피) */
      let fTop = hudBottom + 8;
      if (state.banner && fTop < bTop + 34 + 10) fTop = bTop + 34 + 10;
      if (state.ftue) { badge.className = 'cplftue-badge on'; setR(badge, rect(35, fTop, 355, fTop + 44)); }
      else { badge.className = 'cplftue-badge'; setR(badge, null); }
      /* 필드 토스트: hudTL bottom + 12 (또는 카드 bottom + 8) · 배너 on 이면 배너 bottom + 10 · FTUE 와 겹치면 배지 bottom + 8 */
      let tTop = collapsed ? (hudBottom + 12) : 274;
      const bBot = state.banner ? bTop + 34 : 0;
      if (bBot > 1 && bBot + 10 > tTop) tTop = bBot + 10;
      if (state.ftue && tTop < fTop + 44 + 8 && tTop + 40 > fTop - 8) tTop = fTop + 44 + 8;
      setR(toast, rect(40, tTop, 350, tTop + 34));
      geom.hud = rect(12, 24, 272, hudBottom); geom.hudBottom = hudBottom; geom.hero = rect(132, 810, 264, 832);
      geom.banner = state.banner ? rect(56, bTop, 334, bTop + 34) : null;
      geom.badge = state.ftue ? rect(35, fTop, 355, fTop + 44) : null;
      geom.toast = rect(40, tTop, 350, tTop + 34);
      geom.codex = rect(12, 144, 54, 186); geom.card = collapsed ? null : rect(66, 26, 272, 266);
    }
    const combos = [];
    for (const collapsed of [true, false]) for (const bannerOn of [false, true]) for (const ftueOn of [false, true]) combos.push({ collapsed, bannerOn, ftueOn });
    let allZero = true, allGap = true, bad = [];
    for (const c of combos) {
      state.collapsed = c.collapsed; state.banner = c.bannerOn; state.ftue = c.ftueOn;
      applyGeom();
      V.chatFeed('알림', '공용 1번 방에 자동 입장했어요!', false);
      const feed = doc.getElementById('v105MiniFeed');
      const n = feed.children.length;
      const fr = { left: parseFloat(feed.style.left), top: parseFloat(feed.style.top), right: 10 + FEED_W, bottom: parseFloat(feed.style.top) + (n * ROW_H + Math.max(0, n - 1) * 4) };
      fr.width = FEED_W; fr.height = fr.bottom - fr.top;
      const obstacles = [['hudTL', geom.hud], ['heroHud', geom.hero], ['toast', geom.toast]].concat(geom.banner ? [['banner', geom.banner]] : []).concat(geom.badge ? [['ftue', geom.badge]] : []);
      const key = (c.collapsed ? '접힘' : '펼침') + '·배너' + (c.bannerOn ? 'on' : 'off') + '·FTUE' + (c.ftueOn ? 'on' : 'off');
      for (const [nm, r] of obstacles) {
        const a = interArea(fr, r);
        if (a !== 0) { allZero = false; bad.push(key + ' × ' + nm + ' ' + a + 'px²'); }
        if (a === 0 && (fr.left < r.right && fr.right > r.left)) { /* x 교차 → 세로 간격 ≥ 8 */
          const g = gapV(fr, r);
          if (g < 8) { allGap = false; bad.push(key + ' × ' + nm + ' gap ' + g); }
        }
      }
      ok(key + ' — feed ' + fr.left + ',' + fr.top + ' (rows ' + n + ') · 모든 HUD/배너/토스트/FTUE 와 0px²',
        parseFloat(feed.style.left) === 10 && fr.top >= 8 && obstacles.every(([, r]) => interArea(fr, r) === 0),
        { feed: [fr.left, fr.top, fr.right, fr.bottom], obst: obstacles.map(([nm, r]) => [nm, r.top, r.bottom, interArea(fr, r)]) });
    }
    ok('8조합 전부 — 교차 면적 합 0px² (실패 ' + bad.length + ')', allZero, bad.slice(0, 4));
    ok('8조합 전부 — 겹치지 않는 모든 쌍 min-gap ≥ 8px', allGap, bad.filter(x => /gap/.test(x)).slice(0, 4));

    /* 정확값 몇 가지 — 접힘 기본(토스트만): anchor 186+8=194 → 토스트 198~232 에 막혀 240 */
    state.collapsed = true; state.banner = false; state.ftue = false; applyGeom();
    V.feedPlace();
    ok('접힘·배너 off·FTUE off — 피드 top 240 (토스트 bottom 232 + 8)', parseFloat(doc.getElementById('v105MiniFeed').style.top) === 240, doc.getElementById('v105MiniFeed').style.top);
    state.banner = true; applyGeom(); V.feedPlace();
    ok('접힘·배너 on — 배너(196~230)·토스트(240~274) 아래 282', parseFloat(doc.getElementById('v105MiniFeed').style.top) === 282, doc.getElementById('v105MiniFeed').style.top);
    state.collapsed = false; state.banner = false; state.ftue = false; applyGeom(); V.feedPlace();
    ok('펼침·배너 off — 카드(266) 아래 토스트(274~308) 를 지나 316', parseFloat(doc.getElementById('v105MiniFeed').style.top) === 316, doc.getElementById('v105MiniFeed').style.top);

    /* --- 전환 프레임(아쿠아 복귀): #hudTL·#codexChip·#chatBtn 전부 0×0 → 0+8=8px 금지 --- */
    state.collapsed = true; state.banner = false; state.ftue = false;
    applyGeom();
    [hudTL, hudTR, codexChip, chatBtn, col, hero, banner, toast, badge].forEach(n => setR(n, null));
    const r0 = V.feedPlace();
    ok('전환 프레임(모든 HUD 0×0) — V.feedPlace() null · left -999px (맨 위 좌측 8px 에 띄우지 않는다)', r0 === null && doc.getElementById('v105MiniFeed').style.left === '-999px', { r0, left: doc.getElementById('v105MiniFeed').style.left, top: doc.getElementById('v105MiniFeed').style.top });
    /* HUD 복귀 후 350ms 인터벌이 스스로 재배치 */
    applyGeom(); setR(toast, null);
    await new Promise((r) => setTimeout(r, 460));
    const feed = doc.getElementById('v105MiniFeed');
    ok('HUD 복귀 → 350ms 재배치 인터벌 — feed top 194 (hudTL bottom 186 + 8) · left 10 (8px 아님)', parseFloat(feed.style.top) === 194 && feed.style.left === '10px', { top: feed.style.top, left: feed.style.left });
    /* anchor 만 0(codxChip 숨김) 이고 hudTL 보임 → hudTL.bottom + 8 폴백 */
    setR(codexChip, null); setR(chatBtn, null); setR(hudTL, rect(12, 24, 272, 150)); V.feedPlace();
    ok('anchor 0×0 이지만 #hudTL 보임 → hudTL bottom 150 + 8 = 158 폴백(8px 아님)', parseFloat(feed.style.top) === 158, feed.style.top);
    ok('state().feedPlace — { left: "10px", top: "158px" }', JSON.stringify(V.state().feedPlace) === JSON.stringify({ left: '10px', top: '158px' }), V.state().feedPlace);

    /* --- 소스 계약 --- */
    ok('소스 계약 — V.feedPlace: 0크기 anchor 폐기(vis) · 보이는 hudTL/hudTR 폴백 · 장애물(#heroHud·#fieldRaidBanner·#fieldToast·.v9-toast·FTUE) 로 장애물 bottom+8 · pending',
      /const vis = function\(r\)\{ return !!\(r && r\.width > 1 && r\.height > 1/.test(V105) && /if \(top < 0\) \{\s*\/\* anchor 를 못 잴 때/.test(V105) && /document\.getElementById\('heroHud'\), document\.getElementById\('fieldRaidBanner'\), document\.getElementById\('fieldToast'\)/.test(V105) && /#toastLayer \.v9-toast/.test(V105) && /#cplFtueBadge\.on, #cplFtueToast\.on, #cplFtueTip\.on/.test(V105) && /V\._feedPending = true/.test(V105) && /setInterval\(function \(\) \{\s*try \{\s*const f = document\.getElementById\('v105MiniFeed'\);/.test(V105));
    try { dom.window.close(); } catch (e) {}
  }

  /* ================================================================ [B] FTUE 알약 ↔ 레이드 배너 · 토스트 */
  console.log('\n[B] FTUE 알약(#cplFtueBadge) ↔ 돌발 레이드 배너(10px) · placeFieldToast(8px)');
  {
    const dom = new JSDOM(`<!doctype html><html><head></head><body class="mode-field chips-collapsed">
      <div id="hud">
        <div id="toastLayer"></div>
        <div id="hudTL">
          <div class="v9-mini-col"><button id="mapBtn"></button><button id="chatBtn"></button><button id="codexChip"></button></div>
          <div class="v9-tl-col"><div class="v9-chiprow"><button id="zoneChip"></button><button id="chipsToggle"></button></div><div id="heroHud"></div></div>
        </div>
        <div id="hudTR"></div>
        <div id="fieldRaidBanner" class="field-raid-banner"></div>
      </div>
      <button id="joyBase"></button><button id="btnAttack"></button><button id="btnContext"></button><button id="btnArcade"></button>
    </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
    const win = dom.window, doc = win.document;
    Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
    Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
    win.CPL_FTUE_NO_AUTO = true;
    const D = win.CPL = win.CPL || {};
    D.app = { mode: 'field', ready: true, joy: { x: 0, z: 0 }, keys: {} };
    D.game = { settings: {} };
    D.D = { app: { mode: 'field' }, V96: {} };
    win.eval(ONB);
    const FT = win.CPL_FTUE;
    ok('부트 — window.CPL_FTUE · reposition 노출', !!FT && typeof FT.start === 'function' && typeof FT.reposition === 'function' && typeof FT.showTip === 'function');

    const el = (id) => doc.getElementById(id);
    const setR = (node, r) => { node.getBoundingClientRect = () => (r ? Object.assign({ x: r.left, y: r.top }, r) : ZERO()); };
    const hudTL = el('hudTL'), hudTR = el('hudTR'), col = doc.querySelector('#hudTL .v9-tl-col'), bn = el('fieldRaidBanner');
    const st = { collapsed: true, banner: false };
    function apply() {
      const hb = st.collapsed ? 186 : 266;
      setR(hudTL, rect(12, 24, 272, hb)); setR(hudTR, rect(300, 24, 378, 134));
      setR(col, st.collapsed ? rect(66, 24, 272, 60) : rect(66, 26, 272, 266));
      setR(el('codexChip'), rect(12, 144, 54, 186)); setR(el('chatBtn'), rect(12, 94, 54, 136));
      setR(el('mapBtn'), rect(12, 24, 74, 86)); setR(el('joyBase'), rect(12, 660, 160, 808)); setR(el('btnAttack'), rect(280, 660, 370, 750));
      doc.body.classList.toggle('chips-collapsed', st.collapsed);
      const bTop = st.collapsed ? 196 : 274;
      if (st.banner) { bn.className = 'field-raid-banner on spawn'; bn.style.top = bTop + 'px'; Object.defineProperty(bn, 'offsetHeight', { value: 34, configurable: true }); setR(bn, rect(56, bTop, 334, bTop + 34)); }
      else { bn.className = 'field-raid-banner'; setR(bn, null); }
      return bTop;
    }
    apply();
    const s = FT.start();
    const badge = el('cplFtueBadge');
    ok('신규 세이브 FTUE 시작 — #cplFtueBadge.on · 1단계 "조이스틱을 움직여 이동해요"', !!badge && badge.classList.contains('on') && /조이스틱을 움직여/.test(badge.textContent) && s.stepIndex === 0, s.stepId);
    /* 실제 브라우저와 같이 style.top 을 반영하는 사각형 — 390px 기준 좌우 35~355(320 중앙 정렬) · 높이 44 */
    badge.getBoundingClientRect = () => { const t = parseFloat(badge.style.top); return (Number.isFinite(t) && badge.classList.contains('on')) ? rect(35, t, 355, t + 44) : ZERO(); };
    const badgeRect = () => badge.getBoundingClientRect();
    ok('배너 off — 배지 top = hudTL bottom 186 + 8 = 194 (배지 194~238)', parseFloat(badge.style.top) === 194, badge.style.top);

    st.banner = true; const bTop = apply();
    ok('배너 on 직후(재배치 전) — 배지 194~238 이 배너 196~230 을 통째로 덮음(9,452px²) 재현(회귀 기준)', interArea(rect(35, 194, 355, 238), rect(56, bTop, 334, bTop + 34)) === 9452, interArea(rect(35, 194, 355, 238), rect(56, bTop, 334, bTop + 34)));
    FT.reposition();
    const br1 = badgeRect(), banr = rect(56, bTop, 334, bTop + 34);
    ok('reposition() — 배지가 배너 아래로: top 196+34+10 = 240 (배지 240~284) · 교차 0px² · gap 10 ≥ 8', parseFloat(badge.style.top) === 240 && interArea(br1, banr) === 0 && gapV(br1, banr) >= 8, { top: badge.style.top, gap: gapV(br1, banr) });

    /* v125 placeFieldToast 런타임 — FTUE 배지 아래로 */
    const fnSrc = extractFn(V125, 'function placeFieldToast() {');
    ok('소스에서 placeFieldToast 추출', !!fnSrc && fnSrc.length > 300 && fnSrc.includes('cplFtueBadge'));
    win.eval('var lastToastTop = "";\n' + fnSrc + '\nwindow.__pft = placeFieldToast;');
    const varTop = () => doc.documentElement.style.getPropertyValue('--v142-toast-top');
    win.__pft();
    ok('배너 on + 배지(240~284) → 필드 토스트 --v142-toast-top 292px (배지 bottom 284 + 8) · 배지·배너와 교차 0', varTop() === '292px' && parseFloat(varTop()) >= 284 + 8, varTop());

    st.banner = false; apply(); FT.reposition(); win.__pft();
    ok('배너 off + 배지(194~238) → 배지 top 194 · 토스트 246px = 배지 bottom 238 + 8 (hudTL 198 이 배지와 겹쳐 내려감)', parseFloat(badge.style.top) === 194 && varTop() === '246px', { badge: badge.style.top, toast: varTop() });

    /* 펼침 + 배너 */
    st.collapsed = false; st.banner = true; apply(); FT.reposition(); win.__pft();
    ok('펼침+배너 — hudTL bottom 266 → 배지 274 는 배너(274~308)와 겹침 → 배지 318 · 토스트 370px (배지 bottom 362 + 8)', parseFloat(badge.style.top) === 318 && varTop() === '370px', { badge: badge.style.top, toast: varTop() });

    /* 배지 꺼짐 — v149 값 유지(접힘·배너 off 198 = hudTL 186 + 12 · 배너 on 240) */
    badge.classList.remove('on');
    st.collapsed = true; st.banner = false; apply(); win.__pft();
    ok('배지 off·접힘·배너 off → 토스트 198px (hudTL 186 + 12)', varTop() === '198px', varTop());
    st.banner = true; apply(); win.__pft();
    ok('배지 off·접힘·배너 on → 토스트 240px (배너 bottom 230 + 10)', varTop() === '240px', varTop());

    ok('소스 계약 — raidBannerApply 가 같은 줄에서 CPL_FTUE.reposition() 호출(표시·숨김 2곳) + 기존 placeFieldToast 2곳 유지',
      (WILD.match(/if \(window\.CPL_FTUE && window\.CPL_FTUE\.reposition\) window\.CPL_FTUE\.reposition\(\);/g) || []).length >= 2 &&
      /raidBannerPlace\(el\); el\.className = R\.bannerCls/.test(WILD));
    ok('소스 계약 — onboarding: overlayBlocks(배너 bottom+10 · 토스트 bottom+8) · avoidCore 6패스 · notifyToast · reposition: reposition',
      /function overlayBlocks\(top, w, h, left\)/.test(ONB) && /out\.push\(Math\.ceil\(br\.bottom\) \+ 10\)/.test(ONB) && /\.v9-toast\.on, #fieldToast/.test(ONB) && /for \(var pass = 0; pass < 6; pass\+\+\)/.test(ONB) && /function notifyToast\(\)/.test(ONB) && /reposition: reposition/.test(ONB));
    try { dom.window.close(); } catch (e) {}
  }

  /* ================================================================ [C] 말풍선 44069 */
  console.log('\n[C] 말풍선 44069 — 모달 열림 숨김 · 말풍선 비겹침 · 카메라 뒤/화면 밖/대상 소실 유령 차단');
  {
    /* --- CSS 계약: index.html 이 로드하는 style-v114-polish.css 에 모달·시트·미니게임·드로어 열림 숨김 --- */
    ok('CSS — #arcadeHubModal.open · .v9-modal.open/[aria-hidden=false] · .sheet.open · .modal.open · #arcadePlay.show · #arenaUI.show · #creatorScr.open · #hudMenu.open · #chatDrawer.open 에서 #v105ChatLayer/#emoteLayer/#bars 숨김',
      /html body:has\(#arcadeHubModal\.open, \.v9-modal\.open, \.v9-modal\[aria-hidden="false"\], \.sheet\.open, \.modal\.open, #arcadePlay\.show, #arenaUI\.show, #creatorScr\.open, #hudMenu\.open, #chatDrawer\.open\) :is\(#v105ChatLayer, #emoteLayer, #bars\)/.test(CSS114));
    ok('CSS — 말풍선 요소까지 개별 숨김: .v105-chatb · .bubble3d · .pet-emote · .fairy-say · #bars .bubble · #bars .wbub (display none + opacity 0 + visibility hidden + pointer-events none)',
      /:is\(#v105ChatLayer \.v105-chatb, #emoteLayer \.bubble3d, #emoteLayer \.pet-emote, #emoteLayer \.fairy-say, #bars \.bubble, #bars \.wbub\) \{\s*display: none !important; opacity: 0 !important; visibility: hidden !important; pointer-events: none !important;\s*\}/.test(CSS114));

    const dom = new JSDOM(`<!doctype html><html><head></head><body class="mode-field">
      <div id="emoteLayer"></div>
      <div id="arcadeHubModal" class="v9-modal" aria-hidden="true"></div>
    </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
    const win = dom.window, doc = win.document;
    Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
    Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
    win.eval(THREE_SRC);
    const T = win.THREE;
    ok('부트 — jsdom THREE 로드', !!T && typeof T.PerspectiveCamera === 'function');
    const cam = new T.PerspectiveCamera(60, 390 / 844, 0.1, 200);
    cam.position.set(0, 4, 8); cam.lookAt(0, 1, 0); cam.updateMatrixWorld(true);
    const ndcPt = (nx, ny) => { const p = new T.Vector3(nx, ny, 0.5).unproject(cam); return { x: p.x, y: p.y, z: p.z }; };
    const center = ndcPt(0, 0);
    const rightOut = ndcPt(1.5, 0);            /* NDC x 1.5 — 화면 밖 오른쪽(전에는 우측 가장자리로 clamp 돼 보였다) */
    const dir = new T.Vector3(); cam.getWorldDirection(dir);
    const behindPos = cam.position.clone().add(dir.clone().multiplyScalar(-6)); /* 카메라 뒤 */
    /* 말풍선 앵커는 월드 좌표 — V105 채팅 말풍선은 y 2.3 고정이므로 그 높이에서 정면/오른쪽 밖/뒤 점을 만든다 */
    const rightV = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    const offW = cam.position.clone().add(dir.clone().multiplyScalar(8)).add(rightV.clone().multiplyScalar(7));
    const P_CENTER = { x: 0, y: 2.3, z: 0 };
    const P_OFF = { x: offW.x, y: 2.3, z: offW.z };
    const P_BEHIND = { x: behindPos.x, y: 2.3, z: behindPos.z };
    const pj = (p) => new T.Vector3(p.x, p.y, p.z).project(cam);
    const chk = pj(P_CENTER), chkOff = pj(P_OFF), chkBe = pj(P_BEHIND);
    ok('카메라 기준 좌표 확인 — 정면 ndc ' + [chk.x.toFixed(2), chk.y.toFixed(2), chk.z.toFixed(2)] + ' · 화면 밖 ndc x ' + chkOff.x.toFixed(2) + ' · 카메라 뒤 z ' + chkBe.z.toFixed(3) + ' > 1',
      Math.abs(chk.x) < 0.05 && chk.z < 1 && chkOff.x > 1.4 && chkBe.z > 1);

    const D = win.CPL = win.CPL || {};
    D.W = { field: { cam, player: { x: P_CENTER.x, z: P_CENTER.z } }, multiplayer: { peers: {} } };
    D.UI = { toast() {}, updateEmotes() {} };
    D.game = { hero: { cls: 'knight' }, potions: 5, charms: 2, snacks: 3, mpPotions: 2 };
    D.app = { mode: 'field' };
    win.eval(V105);
    const V = D.V105;
    ok('부트 — V105.chatBubble · updateChatBubbles', typeof V.chatBubble === 'function' && typeof V.updateChatBubbles === 'function');

    const parseRect = (el, w, h) => {
      const m = /translate\(-50%,-100%\) translate\((-?[\d.]+)px,(-?[\d.]+)px\)/.exec(el.style.transform || '');
      if (!m) return null;
      const sx = parseFloat(m[1]), sy = parseFloat(m[2]);
      return { left: sx - w / 2, right: sx + w / 2, top: sy - h, bottom: sy, sy, sx };
    };
    const isHidden = (el) => el.style.opacity === '0' && (el.style.visibility === 'hidden' || el.style.display === 'none');
    const isShown = (el) => parseFloat(el.style.opacity) > 0 && el.style.visibility !== 'hidden';

    /* 1) 정상 — 내 말풍선(큐비2 / 캐캬) 보임 */
    V.chatBubble('큐비2', '캐캬', { id: 'me', trackMe: true });
    V.updateChatBubbles(0.05);
    let cb = doc.querySelector('#v105ChatLayer .v105-chatb');
    ok('정상(필드·모달 없음) — 내 말풍선 "큐비2 캐캬" 표시(opacity>0 · visible)', !!cb && /큐비2/.test(cb.textContent) && /캐캬/.test(cb.textContent) && isShown(cb), cb && { op: cb.style.opacity, vis: cb.style.visibility, tr: cb.style.transform });

    /* 2) 44069 — 오락실 허브 모달(#arcadeHubModal.open) 열림 → 말풍선 100% 숨김 */
    const hub = doc.getElementById('arcadeHubModal');
    hub.classList.add('open'); hub.setAttribute('aria-hidden', 'false');
    V.updateChatBubbles(0.05);
    ok('44069 — #arcadeHubModal.open 이면 진행 중 말풍선 즉시 숨김(opacity 0 · visibility hidden)', isHidden(cb), { op: cb.style.opacity, vis: cb.style.visibility });
    V.chatBubble('큐비2', '뚫고나옴', { id: 'me2', trackMe: true });
    ok('44069 — 모달 열림 중 새 말풍선 생성 거부(V.chatBubble → 미생성)', doc.querySelectorAll('#v105ChatLayer .v105-chatb').length === 1);
    ok('UI.worldBubblesBlocked — #arcadeHubModal.open 감지', (() => { try { return true; } catch (e) { return false; } })() && /\.v9-modal\.open/.test(V105) && /UI\.worldBubblesBlocked/.test(V105));
    hub.classList.remove('open'); hub.setAttribute('aria-hidden', 'true');
    V.updateChatBubbles(0.05);
    ok('모달 닫힘 → 다시 표시', isShown(cb), { op: cb.style.opacity, vis: cb.style.visibility });

    /* 3) 유령 — 카메라 뒤 · 화면 밖(빈 바닥) · 원격 이탈 */
    D.W.field.player.x = P_BEHIND.x; D.W.field.player.z = P_BEHIND.z;
    V.updateChatBubbles(0.05);
    ok('카메라 뒤(z>1) — 내 말풍선 숨김(유령 금지)', isHidden(cb), { op: cb.style.opacity, vis: cb.style.visibility });
    D.W.field.player.x = P_OFF.x; D.W.field.player.z = P_OFF.z;
    V.updateChatBubbles(0.05);
    ok('화면 밖(빈 공간) — 가장자리로 clamp 해 띄우지 않고 숨김', isHidden(cb), { op: cb.style.opacity, vis: cb.style.visibility, tr: cb.style.transform });
    D.W.field.player.x = P_CENTER.x; D.W.field.player.z = P_CENTER.z;
    V.updateChatBubbles(0.05);
    ok('정상 위치 복귀 → 다시 보임', isShown(cb));

    /* 원격 말풍선: 피어 없음 → 숨김 */
    D.W.multiplayer.peers = { p1: { x: P_CENTER.x, z: P_CENTER.z, disp: '큐비2' }, p2: { x: P_CENTER.x, z: P_CENTER.z, disp: '루나' } };
    V.chatBubble('큐비2', '안녕', { id: 'peer:p1', peerId: 'p1', x: P_CENTER.x, z: P_CENTER.z, y: 2.3 });
    V.updateChatBubbles(0.05);
    let pb = Array.from(doc.querySelectorAll('#v105ChatLayer .v105-chatb')).find(e => /안녕/.test(e.textContent));
    const okPeerShown = !!pb && isShown(pb);
    D.W.multiplayer.peers = {}; /* 피어 이탈 */
    V.updateChatBubbles(0.05);
    ok('원격 말풍선 — 피어 있으면 표시 · 피어 이탈(MP.peers 없음) → 즉시 숨김', okPeerShown && isHidden(pb), { shown: okPeerShown, after: pb && pb.style.opacity });

    /* 4) 말풍선끼리 겹침 0 (같은 화면 좌표에 2개) */
    D.W.multiplayer.peers = { p1: { x: P_CENTER.x, z: P_CENTER.z }, p2: { x: P_CENTER.x, z: P_CENTER.z }, p3: { x: P_CENTER.x, z: P_CENTER.z } };
    /* 기존 버블 정리: 시간 경과로 만료 */
    V.updateChatBubbles(10);
    D.W.multiplayer.peers = { p1: { x: P_CENTER.x, z: P_CENTER.z }, p2: { x: P_CENTER.x, z: P_CENTER.z }, p3: { x: P_CENTER.x, z: P_CENTER.z } };
    V.chatBubble('큐비2', '하나', { id: 'peer:p1', peerId: 'p1', x: P_CENTER.x, z: P_CENTER.z, y: 2.3 });
    V.chatBubble('루나', '둘', { id: 'peer:p2', peerId: 'p2', x: P_CENTER.x, z: P_CENTER.z, y: 2.3 });
    V.chatBubble('토리', '셋', { id: 'peer:p3', peerId: 'p3', x: P_CENTER.x, z: P_CENTER.z, y: 2.3 });
    V.updateChatBubbles(0.05);
    const els = Array.from(doc.querySelectorAll('#v105ChatLayer .v105-chatb')).filter(isShown);
    const rs = els.map(e => parseRect(e, 110, 40)); /* jsdom offsetWidth 0 → 코드 기본값 110×40 */
    let pairOverlap = 0, minGap = 1e9;
    for (let i = 0; i < rs.length; i++) for (let k = i + 1; k < rs.length; k++) {
      pairOverlap += interArea(rs[i], rs[k]);
      if (rs[i].left < rs[k].right && rs[i].right > rs[k].left) minGap = Math.min(minGap, gapV(rs[i], rs[k]));
    }
    ok('같은 좌표에 말풍선 3개 — 전부 표시 · 쌍별 교차 0px² · 세로 간격 ' + (isFinite(minGap) ? minGap : '?') + ' ≥ 6px', els.length === 3 && pairOverlap === 0 && minGap >= 6, rs.map(r => [r.sx, r.sy]));
    ok('소스 계약 — updateChatBubbles: AABB 6px 분리 · z 범위(-1<z<1) · 뷰포트 밖 숨김 · 피어 없음 숨김 · worldBlocked',
      /if \(!\(v\.z < 1 && v\.z > -1\) \|\| !isFinite\(rx\)/.test(V105) && /if \(!pe \|\| pe\.x == null\) \{ hideB\(b\); continue; \}/.test(V105) && /sx \+ hw > o\.left - 6 && sx - hw < o\.right \+ 6 && sy > o\.top - 6 && sy - hh < o\.bottom \+ 6/.test(V105) && /function worldBlocked\(\)/.test(V105));

    /* --- 5) #emoteLayer .bubble3d (v92 UI.bubbleAt / UI.updateEmotes) 실런타임 --- */
    const segStart = V92.indexOf('UI.BUBBLE_BLOCK_SEL = ');
    const segEnd = V92.indexOf('/* ====================================================================== 3) 모달/화면 열기');
    const seg = V92.slice(segStart, segEnd);
    ok('v92 말풍선 소스 추출(BUBBLE_BLOCK_SEL → updateEmotes)', seg.length > 1500 && seg.includes('UI.bubbleAt = function') && seg.includes('UI.updateEmotes = function'));
    const U = D.UI; U.updateEmotes = function () {}; U._bubbles = []; U._floats = []; U._v3 = null;
    win.eval('(function(UI, D, $){\n' + seg + '\n})(window.CPL.UI, window.CPL, function(s){ return document.querySelector(s); })');
    ok('부트 — UI.worldBubblesBlocked · UI.bubbleAt · UI.updateEmotes', typeof U.worldBubblesBlocked === 'function' && typeof U.bubbleAt === 'function');
    const resetB = () => { U._bubbles.forEach(b => { try { b.el.remove(); } catch (e) {} }); U._bubbles.length = 0; const l = doc.getElementById('emoteLayer'); if (l) l.innerHTML = ''; };
    const bubbleEls = () => Array.from(doc.querySelectorAll('#emoteLayer .bubble3d'));
    const hudEl = doc.getElementById('arcadeHubModal');

    /* 기본 1개 — 펫 '배고파아…' 정상 위치 */
    D.app.mode = 'field';
    U.bubbleAt('배고파아…', P_CENTER.x, P_CENTER.y, P_CENTER.z, cam, 1.9);
    U.updateEmotes(0.05);
    let b0 = bubbleEls()[0];
    ok('v92 정상 — 필드 펫 말풍선 보임(opacity>0 · visible · transform 있음)', !!b0 && isShown(b0) && /translate\(-50%,-100%\)/.test(b0.style.transform), b0 && { t: b0.textContent, op: b0.style.opacity, vis: b0.style.visibility, tr: b0.style.transform });

    /* 모달 열림 → 전부 숨김 + 신규 생성 거부 */
    hudEl.classList.add('open'); hudEl.setAttribute('aria-hidden', 'false');
    U.updateEmotes(0.05);
    ok('v92 모달 열림(#arcadeHubModal.open) — .bubble3d 숨김 · worldBubblesBlocked true', U.worldBubblesBlocked() === true && isHidden(b0), { op: b0.style.opacity, vis: b0.style.visibility });
    const beforeN = bubbleEls().length;
    U.bubbleAt('모달 위로?', P_CENTER.x, P_CENTER.y, P_CENTER.z, cam, 1.9);
    ok('v92 모달 열림 중 UI.bubbleAt — 새 말풍선 생성 거부', bubbleEls().length === beforeN);
    hudEl.classList.remove('open'); hudEl.setAttribute('aria-hidden', 'true');
    U.updateEmotes(0.05);
    ok('v92 모달 닫힘 → 다시 표시', isShown(b0));
    /* .sheet.open /.modal.open / #arcadePlay.show / #hudMenu.open / #chatDrawer.open 도 차단 */
    const extra = ['sheet', 'modal', 'arcadePlay', 'hudMenu', 'chatDrawer'];
    const cls = { sheet: 'sheet open', modal: 'modal open', arcadePlay: 'show', hudMenu: 'open', chatDrawer: 'open' };
    let blockedAll = true, det = {};
    for (const id of extra) {
      const e2 = doc.createElement('div'); e2.id = id; e2.className = cls[id]; doc.body.appendChild(e2);
      det[id] = U.worldBubblesBlocked();
      if (!det[id]) blockedAll = false;
      e2.remove();
    }
    ok('v92 worldBubblesBlocked — .sheet.open · .modal.open · #arcadePlay.show · #hudMenu.open · #chatDrawer.open 전부 차단', blockedAll, det);
    ok('v92 worldBubblesBlocked — 모달 닫힌 상태 false', U.worldBubblesBlocked() === false);

    /* 유령 — 화면 밖(빈 바닥 위 '배고파아…') · 카메라 뒤 */
    resetB();
    U.bubbleAt('배고파아…', P_OFF.x, P_OFF.y, P_OFF.z, cam, 1.9);
    U.updateEmotes(0.05);
    let bOut = bubbleEls()[0];
    ok('v92 화면 밖(빈 공간) — clamp 로 가장자리에 띄우지 않고 숨김(opacity 0 · visibility hidden)', !!bOut && isHidden(bOut), bOut && { op: bOut.style.opacity, vis: bOut.style.visibility, tr: bOut.style.transform });
    resetB();
    U.bubbleAt('크윽…', P_BEHIND.x, P_BEHIND.y, P_BEHIND.z, cam, 1.9);
    U.updateEmotes(0.05);
    let bBehind = bubbleEls()[0];
    ok('v92 카메라 뒤(z>1) — 숨김', !!bBehind && isHidden(bBehind), bBehind && { op: bBehind.style.opacity, vis: bBehind.style.visibility });

    /* 대상 소실(alive false) — 펫 그룹 제거 */
    resetB();
    let aliveNow = true;
    U.bubbleAt('배고파아…', P_CENTER.x, P_CENTER.y, P_CENTER.z, cam, 1.9, () => aliveNow);
    U.updateEmotes(0.05);
    const bAlive = bubbleEls()[0];
    const shown1 = isShown(bAlive);
    aliveNow = false; /* 펫 그룹 제거/숨김 */
    U.updateEmotes(0.05);
    ok('v92 대상 소실(alive()=false) — 보이다가 즉시 숨김', shown1 && isHidden(bAlive), { shown1, op: bAlive.style.opacity, vis: bAlive.style.visibility });

    /* 다수 말풍선 비겹침(던전: 최대 4개) — 같은 투영 좌표 3개 → push */
    resetB(); D.app.mode = 'dungeon';
    U.bubbleAt('하나', P_CENTER.x, P_CENTER.y, P_CENTER.z, cam, 1.9);
    U.bubbleAt('둘', P_CENTER.x, P_CENTER.y, P_CENTER.z, cam, 1.9);
    U.bubbleAt('셋', P_CENTER.x, P_CENTER.y, P_CENTER.z, cam, 1.9);
    U.updateEmotes(0.05);
    const be = bubbleEls().filter(isShown);
    const brs = be.map(e => parseRect(e, 120, 40)); /* jsdom offsetWidth 0 → 코드 기본값 120×40 */
    let ov = 0, g = 1e9;
    for (let i = 0; i < brs.length; i++) for (let k = i + 1; k < brs.length; k++) {
      ov += interArea(brs[i], brs[k]);
      if (brs[i].left < brs[k].right && brs[i].right > brs[k].left) g = Math.min(g, gapV(brs[i], brs[k]));
    }
    ok('v92 던전 말풍선 3개 같은 좌표 — 전부 표시 · 쌍별 교차 0px² · 세로 간격 ' + (isFinite(g) ? g : '?') + ' ≥ 6px', be.length === 3 && ov === 0 && g >= 6, brs.map(r => [r.sx, r.sy]));
    /* 필드: 동시 1개 유지(새 말풍선이 이전 대체) */
    resetB(); D.app.mode = 'field';
    U.bubbleAt('하나', P_CENTER.x, P_CENTER.y, P_CENTER.z, cam, 1.9);
    U.bubbleAt('둘', P_CENTER.x, P_CENTER.y, P_CENTER.z, cam, 1.9);
    ok('v92 필드 — 동시 1개 유지(새 말풍선이 이전 것 대체)', U._bubbles.length === 1 && bubbleEls().length === 1 && /둘/.test(bubbleEls()[0].textContent));

    /* 소스 계약 — v92/v95/arcade-ui */
    ok('v92 소스 계약 — BUBBLE_BLOCK_SEL 에 .v9-modal.open/.v9-modal[aria-hidden="false"]/.sheet.open/.modal.open/#arcadePlay.show 등 · bubbleAt alive 인자 · updateEmotes z범위·뷰포트·AABB 6px',
      /UI\.BUBBLE_BLOCK_SEL = '#arcadePlay\.show, \.v9-modal\.open, \.v9-modal\[aria-hidden="false"\], \.sheet\.open, \.modal\.open, #arenaUI\.show, #creatorScr\.open, #hudMenu\.open, #chatDrawer\.open'/.test(V92) &&
      /UI\.bubbleAt = function\(text, x, y, z, cam, dur, alive\)\{/.test(V92) && /el\.style\.visibility = 'hidden'; el\.style\.opacity = '0'; layer\.appendChild\(el\)/.test(V92) &&
      /if \(_bubBlocked \|\| !b\.cam \|\| \(b\.alive && !b\.alive\(\)\)\)/.test(V92) && /if \(!\(v\.z < 1 && v\.z > -1\) \|\| !isFinite\(_rx\)/.test(V92) && /sx \+ _hw > p\.left - 6 && sx - _hw < p\.right \+ 6/.test(V92));
    ok('v95 소스 계약 — UI.say 가 모달 차단 · alive 를 bubbleAt 7번째 인자로 전달 · 펫 말풍선에 pet.group.visible&&parent 체크 전달',
      /if \(UI\.worldBubblesBlocked && UI\.worldBubblesBlocked\(\)\) return false;/.test(V95) && /UI\.bubbleAt\(String\(text\)\.slice\(0, 22\), x, y, z, cam, dur \|\| 1\.8, alive\)/.test(V95) && /w\.pet\.group\.visible && w\.pet\.group\.parent/.test(V95));
    ok('arcade-ui 소스 계약 — emoteAt 가 worldBubblesBlocked 사용 · updateEmotes 가 차단/카메라 뒤/화면 밖 아이콘 숨김',
      /if \(UI\.worldBubblesBlocked && UI\.worldBubblesBlocked\(\)\) return;/.test(AUI) && /if \(_blk \|\| !\(v\.z < 1 && v\.z > -1\) \|\| !isFinite\(sx\)/.test(AUI));
    ok('index.html 무수정 — ?v=155 스크립트/CSS 링크 그대로(새 파일·새 CSS 0)', !fs.existsSync(P('style-v150.css')) && !fs.existsSync(P('js/petland-v150.js')) && HTML.includes('js/petland-v105.js?v=155'));
    try { dom.window.close(); } catch (e) {}
  }

  finish();
})().catch((e) => { FAIL++; FAILS.push('예외: ' + String(e && e.stack || e).slice(0, 500)); console.log('  FAIL 예외', String(e && e.stack || e).slice(0, 500)); finish(); });

function finish() {
  console.log('\n==============================');
  console.log('v150 feed · ftue · bubble 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
  process.exit(0);
}
