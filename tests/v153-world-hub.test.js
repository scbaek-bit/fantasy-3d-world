/* 🗺️ v153 병렬 7 — 로블록스식 「게임 속 세상」 월드 포탈 허브 (독립 모듈 검증)
   실행: node tests/v153-world-hub.test.js   (Node + jsdom · Chromium 0)
   검증:
     [0] 문법·파일·보존 — node --check · 신규 3파일 · 기존 추적 파일 무수정 · SAVE_KEY/SAVE_VERSION 불변
     [1] CSS — 100% 불투명 웜크림/딥틸 시트 · sticky 헤더 · 2열(가로 3열) · ✕ SVG · 버튼 표시/숨김 규칙 ·
         v163(#69073) 원형 지구 아이콘 버튼(상단 동그라미와 1:1) · 장식용 평면 링/라인원 0 · 틴트 alpha ≤ .16 ·
         대비 WCAG AA · 최소 글자 12px · reduced-motion · CSS↔JS 상수 1:1
     [2] 레지스트리·API·데이터 훅 — WORLDS 6종 필드 · defaultGame/load/reset 안전 래핑(중복 0) · CSS 1회 주입 · DOM 골격
     [3] KayKitCatalog 유/무 폴백 — static 105/159/41 · catalog counts.total 우선 · models.length 폴백 · 예외 무해
     [4] 6종 월드 전환 — plaza/forest/medieval/city 광장 복귀·테마 저장 · arcade→오락실 허브 · aqua→오션 먹방! ·
         다른 모드(arcade/cafe/arena/dungeon) 탈출 · 실패 경로 무해 폴백 · cpl:world 이벤트 · FunLoop.notify('visit')
     [5] 세이브 호환 — 실제 js/petland-data.js + localStorage: 구 세이브 보충 · 저장/재로드 · reset · 부트 전 저장 0
     [6] 모달 열림/닫힘·버튼 — open/close/toggle · 카드 6장 · 현재 테마 표시 · ✕·배경·Escape 닫기 · 카드 클릭 이동 · syncButton
     [7] 기하 0px² — #hudTR · #v152mhCtx · #v152FunChip 모델과 간격 ≥8px · 뷰포트 매트릭스 · 슬롯 폴백 · placeUI 실측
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

const MOD_PATH = 'js/petland-v153-world-hub.js';
const CSS_PATH = 'style-v153-world-hub.css';
const TEST_PATH = 'tests/v153-world-hub.test.js';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const stripC = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');   /* 주석 제외 코드만 검사 */
const MOD_CODE = stripC(MOD), CSS_CODE = stripC(CSS);
const DATA = read('js/petland-data.js');
const HTML = read('index.html');
const SAVE_KEY = 'cube-pet-land-v24-save';
const SAVE_VERSION = 24;
const URL0 = 'https://scbaek-bit.github.io/fantasy-3d-world/';

/* ================================================================ 헬퍼 — 실제 petland-data + 독립 모듈 부팅 */
function bootWorld(opts) {
  opts = opts || {};
  const html = '<!doctype html><html><head></head><body class="' + (opts.bodyClass || 'mode-field') + '">' +
    '<div id="hud"><div id="hudTR"></div><div id="hudTL"></div></div>' + (opts.extraHtml || '') + '</body></html>';
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: URL0 });
  const win = dom.window;
  win.innerWidth = opts.vw || 390; win.innerHeight = opts.vh || 844;
  if (opts.seedSave) win.localStorage.setItem(SAVE_KEY, opts.seedSave);
  win.eval(DATA);
  const D = win.CPL; D.D = D;
  D.__calls = []; D.__toasts = []; D.__resetCam = 0;
  D.W = {
    field: { player: { x: 10, z: 20, y: 0, vx: 1, vz: 2, vy: 0, facing: 0 } },
    resetFieldCameraAndBasis() { D.__resetCam++; }
  };
  D.UI = { toast(m, k) { D.__toasts.push([m, k]); } };
  if (opts.ui) for (const k of Object.keys(opts.ui)) D.UI[k] = opts.ui[k];
  D.app = { mode: 'field', started: true };
  if (opts.catalog) win.KayKitCatalog = opts.catalog;
  if (opts.funLoop) win.FunLoop = opts.funLoop;
  if (opts.arcade) D.UI.arcade = opts.arcade;
  win.eval(MOD);
  const API = win.WorldHub;
  if (win.document.readyState === 'loading') win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
  if (API && !API.stats.boots) API.boot();
  return { dom, win, doc: win.document, D, API };
}
function mkRect(l, t, w, h) { return { left: l, top: t, width: w, height: h, right: l + w, bottom: t + h, x: l, y: t }; }

/* ================================================================ [0] 문법·파일·보존 */
console.log('\n[0] 문법·파일·보존');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 모듈·테스트 2파일 통과', syn, err);
  ok('신규 독립 모듈 3파일 존재 — js · style · tests', fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)));
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄 · css ' + CSS.split('\n').length + '줄', MOD.length > 15000 && CSS.length > 8000, { js: MOD.length, css: CSS.length });

  let st = '';
  try { st = execFileSync('git', ['-C', ROOT, 'status', '--porcelain'], { stdio: 'pipe' }).toString(); }
  catch (e) { st = 'ERR ' + e.message; }
  const changed = st.split('\n').filter(Boolean).map(l => l.replace(/^\s*\S+\s+/, '').trim()).filter(Boolean);
  /* v162 병렬 6: WorldHub 카드 리뉴얼 + KayKitWorlds 근경 랜드마크 + Wardrobe 직업 필터 회귀 테스트
     v163(#44259 · #69073): 펫 전투 승리 연출(petland-world/ui) · 필드 토스트(petland-v125-hud) · 원형 월드 버튼 + 신규 v163 테스트 허용 */
  const allowed = new Set([MOD_PATH, CSS_PATH, TEST_PATH,
    'js/petland-v153-kaykit-worlds.js', 'js/petland-v153-wardrobe.js', 'style-v153-wardrobe.css',
    'tests/v153-wardrobe.test.js', 'tests/v153-kaykit-worlds.test.js', 'tests/v155-wardrobe-attach.test.js', 'tests/v155-world-audit.test.js',
    'tests/v158-world-mood.test.js', 'tests/v162-hub-wardrobe.test.js', 'tests/v161-char-anims-icons.test.js',
    'js/petland-world.js', 'js/petland-ui.js', 'js/petland.js', 'js/petland-arcade-ui.js', 'tests/v163-battle-worldbtn.test.js',
    /* v168 병렬 3(#69682): 결투장·카페 옛색감 소탕 — world + 소유 테스트 */ 'tests/v168-arena-tone.test.js', 'tests/v153-perf-fixes.test.js', 'tests/v153-mobile-perf.test.js', 'tests/v153-wardrobe.test.js', 'tests/v162-hub-wardrobe.test.js',
    /* v168 병렬 4(#44425): 「게임 속 세상」 카드 전면 리뉴얼(풀블리드 월드 일러스트 · 배지 겹침 0 · 옷장 벡터) + 신규 CSS/테스트 */
    'style-v168-worldhub-44425.css', 'tests/v168-worldhub-44425.test.js', 'docs/V168-WORLDHUB-44425.md', 'shots/', 'index.html',
    /* v168 해시 핀 재계산 — index.html sha 를 물고 있는 기존 테스트들 */
    'tests/v163-audit-polish.test.js', 'tests/v163-battle-worldbtn.test.js', 'tests/v164-perf-no2d.test.js', 'tests/v165-no2d-rush-aqua.test.js', 'tests/v167-arena-f5.test.js', 'tests/v148-sv-horde-60fps.test.js']);
  ok('기존 추적 파일 수정 0 — 변경/신규 파일은 v162 병렬 6 · v163 병렬 4 소유 파일뿐', changed.every(f => allowed.has(f)), changed);
  ok('SAVE_KEY 불변 — cube-pet-land-v24-save', new RegExp("D\\.SAVE_KEY = '" + SAVE_KEY + "';").test(DATA) && !/cube-pet-land-v/.test(MOD));
  ok('SAVE_VERSION 불변 — 24', new RegExp('D\\.SAVE_VERSION = ' + SAVE_VERSION + ';').test(DATA) && !/SAVE_VERSION\s*=/.test(MOD));
  ok('모듈은 localStorage 직접 접근 0 — 저장은 전부 D.save() 경유', !/localStorage/.test(MOD));
  ok('index.html 주입 — v153-world-hub.js?v=167 1줄 (kaykit-catalog 뒤 · kaykit-worlds 앞) — v153 통합 단계',
    (HTML.match(/petland-v153-world-hub\.js\?v=167/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v153-kaykit-catalog.js') < HTML.indexOf('js/petland-v153-world-hub.js?v=167') &&
    HTML.indexOf('js/petland-v153-world-hub.js?v=167') < HTML.indexOf('js/petland-v153-kaykit-worlds.js'));
  ok('모듈 — 백그라운드 setInterval 0(상시 타이머 없음)', !/setInterval/.test(MOD));
}

/* ================================================================ [1] CSS */
console.log('\n[1] CSS — 100% 불투명 웜크림/딥틸 카드 · sticky 헤더 · ✕ SVG · 버튼 표시/숨김 · 0px² 규칙');
function lum(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
{
  const sheetRule = (CSS.match(/html body #v153WorldModal > \.v153-wh-sheet \{[\s\S]*?\n\}/) || [''])[0];
  ok('시트 100% 불투명 웜크림 — background: #FFF9EF · 배경 rgba/이미지 0 · backdrop-filter none', /background:\s*#FFF9EF !important;/.test(sheetRule) && !/background:[^;]*rgba/.test(sheetRule) && /background-image:\s*none !important;/.test(sheetRule) && /backdrop-filter:\s*none !important;/.test(sheetRule));
  ok('시트 딥틸 테두리 + 입체 립 — border 2px #0B5F59 · radius 20px · 0 8px 0 #0B5F59', /border:\s*2px solid #0B5F59 !important;/.test(sheetRule) && /border-radius:\s*20px !important;/.test(sheetRule) && /box-shadow:\s*0 8px 0 #0B5F59/.test(sheetRule));
  const headRule = (CSS.match(/html body #v153WorldModal \.v153-wh-head \{[\s\S]*?\n\}/) || [''])[0];
  ok('상단 고정 헤더 — position: sticky · top: 0 · 딥틸 #0F766E · 글자 #FFF9EF', /position:\s*sticky !important;/.test(headRule) && /top:\s*0 !important;/.test(headRule) && /background:\s*#0F766E !important;/.test(headRule) && contrast('#FFF9EF', '#0F766E') >= 4.5, contrast('#FFF9EF', '#0F766E').toFixed(2));
  ok('헤더 제목 "게임 속 세상" · kicker 색 대비 ≥ 4.5', /게임 속 세상/.test(MOD) && contrast('#FFF0CC', '#0F766E') >= 4.5, contrast('#FFF0CC', '#0F766E').toFixed(2));
  ok('✕ 닫기 — 인라인 SVG path(M6 6l12 12...) · <circle> 0 · 36×36 버튼', /class="v153-wh-close"[^>]*>\s*' \+ SVG_X/.test(MOD) && /M6 6l12 12M18 6L6 18/.test(MOD) && !/<circle/.test(MOD_CODE) && /\.v153-wh-close \{[\s\S]*?width:\s*36px !important;/.test(CSS));

  const gridRule = (CSS.match(/html body #v153WorldModal \.v153-wh-grid \{[\s\S]*?\n\}/) || [''])[0];
  ok('월드 카드 2열 그리드(세로) — repeat(2, minmax(0, 1fr)) · 100% 불투명 #FFF9EF', /grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\) !important;/.test(gridRule) && /background:\s*#FFF9EF !important;/.test(gridRule));
  const landIdx = CSS.indexOf('@media (orientation: landscape) and (max-height: 560px)');
  const landBlock = landIdx >= 0 ? CSS.slice(landIdx) : '';
  ok('가로(max-height 560px) — 카드 3열 repeat(3, minmax(0, 1fr)) · 시트 max-height 100dvh-16px', landIdx >= 0 && /grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\) !important;/.test(landBlock) && /max-height:\s*calc\(100dvh - 16px\) !important;/.test(landBlock));
  const cardRule = (CSS.match(/html body #v153WorldModal \.v153-wh-card \{[\s\S]*?\n\}/) || [''])[0];
  ok('월드 카드 100% 불투명 — background #FCFAF7 · rgba 0 · border-radius 16px', /background:\s*#FCFAF7 !important;/.test(cardRule) && !/background:[^;]*rgba/.test(cardRule) && /border-radius:\s*16px !important;/.test(cardRule));
  ok('현재 테마 카드 강조 — .current 딥틸 테두리 #0F766E · #E6F5F3', /\.v153-wh-card\.current \{[\s\S]*?border-color:\s*#0F766E !important;[\s\S]*?background:\s*#E6F5F3 !important;/.test(CSS));

  /* 버튼 표시/숨김 */
  ok('버튼 — body.mode-field 일 때만 표시(display: inline-flex)', /html body\.mode-field #v153WorldBtn\.v153-wh-btn \{ display: inline-flex !important; \}/.test(CSS));
  ok('버튼 — 다른 모드 숨김(body:not(.mode-field))', /html body:not\(\.mode-field\) #v153WorldBtn\.v153-wh-btn,/.test(CSS));
  ok('버튼 — 모달 열림 자동 숨김(:has(.v9-modal.open) · [aria-hidden="false"])', /body\.mode-field:has\(\.v9-modal\.open\) #v153WorldBtn\.v153-wh-btn/.test(CSS) && /body\.mode-field:has\(\.v9-modal\[aria-hidden="false"\]\) #v153WorldBtn\.v153-wh-btn/.test(CSS));
  ok('버튼 — 미니게임 열림 자동 숨김(#arcadePlay.show · #arcadeResult.show · #arcadeHubModal.open · #svDraft.on)', /:has\(#arcadePlay\.show\) #v153WorldBtn/.test(CSS) && /:has\(#arcadeResult\.show\) #v153WorldBtn/.test(CSS) && /:has\(#arcadeHubModal\.open\) #v153WorldBtn/.test(CSS) && /:has\(#svDraft\.on\) #v153WorldBtn/.test(CSS));
  ok('버튼 — HUD 편집·오프·슬롯없음 숨김(.hud-edit · .v153-wh-off · .v153-wh-noslot)', /body\.hud-edit #v153WorldBtn/.test(CSS) && /\.v153-wh-btn\.v153-wh-off/.test(CSS) && /\.v153-wh-btn\.v153-wh-noslot/.test(CSS));

  /* 평면 링/라인원 0 */
  /* v163(#69073): 월드 버튼만 상단 동그라미(#hudTR .v9-iconbtn)와 같은 원형(border-radius:50%) — 장식 링/라인원·<circle>·999px 는 여전히 0 */
  const br50 = (CSS_CODE.match(/border-radius:\s*50%/g) || []);
  const br50OutsideBtn = CSS_CODE.split('}').filter(ch => /border-radius:\s*50%/.test(ch) && !/#v153WorldBtn\.v153-wh-btn/.test(ch)).length;
  ok('장식용 평면 링/라인원 0 — 999px · <circle> · RingGeometry/CircleGeometry 없음 · border-radius:50% 는 원형 월드 버튼 규칙에만',
    !/999px/.test(CSS_CODE) && !/<circle/i.test(MOD_CODE) && !/RingGeometry|CircleGeometry/.test(MOD_CODE) && !/border-radius:\s*50%/.test(MOD_CODE) && br50.length >= 1 && br50OutsideBtn === 0, { br50: br50.length, br50OutsideBtn });

  /* 틴트 — mode-field 전용 · alpha ≤ .16 */
  const tintBlock = CSS.slice(CSS.indexOf('② 테마 배경 색감'), CSS.indexOf('③ 「게임 속 세상」'));
  const alphas = Array.from(tintBlock.matchAll(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([.\d]+)\s*\)/g)).map(m => +m[1]);
  ok('테마 틴트 3종(forest·medieval·city) — alpha 최대 ' + Math.max(...alphas) + ' ≤ .16 · pointer-events none · z-index 4',
    alphas.length >= 6 && Math.max(...alphas) <= 0.16 && alphas.filter(a => a === 0).length >= 3 && /pointer-events:\s*none !important;/.test(tintBlock) && /z-index:\s*4 !important;/.test(tintBlock) && /data-world="forest"/.test(tintBlock) && /data-world="medieval"/.test(tintBlock) && /data-world="city"/.test(tintBlock), { alphas });
  ok('테마 틴트는 body.mode-field 에서만 표시(다른 모드 0)', (tintBlock.match(/[^\n]*#v153WorldTint[^\n]*\{/g) || []).filter(s => /display:\s*block/.test(tintBlock.slice(tintBlock.indexOf(s), tintBlock.indexOf(s) + 260))).every(s => /body\.mode-field/.test(s)));

  /* 대비 WCAG AA */
  const crs = [
    ['본문 #1F2933 / 카드 #FCFAF7', contrast('#1F2933', '#FCFAF7')],
    ['보조 #5E6A6E / 카드 #FCFAF7', contrast('#5E6A6E', '#FCFAF7')],
    ['태그 preview #7A4A00 / #FFEFC2', contrast('#7A4A00', '#FFEFC2')],
    ['태그 ready·kk #0B5F59 / #E6F5F3', contrast('#0B5F59', '#E6F5F3')],
    ['버튼 글씨 #0B5F59 / #FFF9EF', contrast('#0B5F59', '#FFF9EF')]
  ];
  ok('대비 WCAG AA 4.5:1 — ' + crs.map(c => c[0] + ' ' + c[1].toFixed(2)).join(' · '), crs.every(c => c[1] >= 4.5));

  /* 최소 글자 12px */
  const fsizes = Array.from(CSS.matchAll(/font-size:\s*([\d.]+)px/g)).map(m => +m[1]);
  ok('전역 최소 글자 12px — CSS font-size 최소 ' + Math.min(...fsizes) + 'px', Math.min(...fsizes) >= 12);

  /* reduced motion · 애니메이션 */
  ok('prefers-reduced-motion — 버튼·시트·카드·틴트 애니메이션 정지', /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?#v153WorldBtn\.v153-wh-btn[\s\S]*?animation:\s*none !important;[\s\S]*?transition:\s*none !important;/.test(CSS));
  ok('!important 규칙 충분 — ' + (CSS.match(/!important/g) || []).length + '개(기존 대시보드/모달 스타일 덮어쓰기)', (CSS.match(/!important/g) || []).length > 180);

  /* CSS↔JS 상수 1:1 */
  /* v163(#69073): 상단 동그라미와 1:1 원형 — 세로 34×34 · right 10 · top 139(#hudTR bottom 134 + 5) · 아이콘 22px(65%)
     가로 28×28 · right 8 · top 36(#hudTR bottom 32 + 4) · 아이콘 17px(61%) */
  ok('CSS↔JS 원형 버튼 상수 1:1 — 세로 right 10 · top 100(그리드 맨 아래 오른쪽 칸) · 34×34 · 지구 아이콘 22px(65%) · 웜크림/그림자/무테두리 · radius 50%',
    /right:\s*10px !important;/.test(CSS) && /top:\s*100px !important;/.test(CSS) && /width:\s*34px !important;/.test(CSS) && /height:\s*34px !important;/.test(CSS) &&
    /width:\s*22px !important;/.test(CSS) && /height:\s*22px !important;/.test(CSS) && /border-radius:\s*50% !important;/.test(CSS) && /var\(--v125-cream/.test(CSS) && /var\(--v125-sh/.test(CSS) && /border:\s*0 !important;/.test(CSS));
  ok('CSS↔JS 가로 상수 1:1 — right 8 · top 36 · 28×28 · 지구 아이콘 17px(61%)', /right:\s*8px !important;/.test(CSS) && /top:\s*36px !important;/.test(CSS) && /width:\s*28px !important;/.test(CSS) && /height:\s*28px !important;/.test(CSS) && /width:\s*17px !important;/.test(CSS));
}

/* ================================================================ [2] 레지스트리·API·데이터 훅 */
console.log('\n[2] 레지스트리·API·데이터 훅');
const W1 = bootWorld({});
const E1 = W1.API, D1 = W1.D, win1 = W1.win, doc1 = W1.doc;
{
  ok('공개 API — window.WorldHub · CPL.WorldHub · CPL.V153WorldHub 동일 · version 153', !!E1 && win1.WorldHub === E1 && D1.WorldHub === E1 && D1.V153WorldHub === E1 && E1.version === 153 && E1.name === 'WorldHub');
  ok('CSS 자동 주입 1회 — <link id="v153-world-hub-css"> style-v153-world-hub.css?v=167', (() => {
    const links = doc1.querySelectorAll('link[data-v153-wh]');
    return links.length === 1 && links[0].id === 'v153-world-hub-css' && links[0].rel === 'stylesheet' && /style-v153-world-hub\.css\?v=167$/.test(links[0].href);
  })());
  E1.boot(); E1.boot();
  ok('재부팅 멱등 — CSS 링크 1개 · 버튼/모달/틴트 각 1개', doc1.querySelectorAll('link[data-v153-wh]').length === 1 && doc1.querySelectorAll('#v153WorldBtn').length === 1 && doc1.querySelectorAll('#v153WorldModal').length === 1 && doc1.querySelectorAll('#v153WorldTint').length === 1);

  /* WORLDS 6종 */
  ok('WORLDS 6종 — 순서 plaza·forest·medieval·city·arcade·aqua', E1.WORLDS.length === 6 && E1.worldIds().join(',') === 'plaza,forest,medieval,city,arcade,aqua' && E1.worldIds().join(',') === Object.keys(E1.WORLD_BY_ID).join(','));
  const W = {}; for (const w of E1.WORLDS) W[w.id] = w;
  ok('월드 이름 — 햇살 광장 · 에메랄드 숲 · 중세 왕국 · 모던 시티 · 오락실 파크 · 오션 먹방', W.plaza.name === '햇살 광장' && W.forest.name === '에메랄드 숲' && W.medieval.name === '중세 왕국' && W.city.name === '모던 시티' && W.arcade.name === '오락실 파크' && W.aqua.name === '오션 먹방');
  const fieldsOK = E1.WORLDS.every(w => w.id && w.name && w.emoji && /^#[0-9A-F]{6}$/i.test(w.accentColor) && w.desc && ('kaykitTheme' in w) && (w.status === 'ready' || w.status === 'preview') && typeof w.enter === 'function');
  ok('각 월드 필수 필드 — id·name·emoji·accentColor·desc·kaykitTheme·status(ready|preview)·enter()', fieldsOK, E1.WORLDS.map(w => w.id + ':' + w.status));
  ok('KayKit 테마 매핑 — forest 105 · medieval 159 · city 41 · plaza/arcade/aqua null', W.forest.kaykitTheme === 'forest' && W.forest.kaykitCount === 105 && W.medieval.kaykitTheme === 'medieval' && W.medieval.kaykitCount === 159 && W.city.kaykitTheme === 'city' && W.city.kaykitCount === 41 && W.plaza.kaykitTheme === null && W.arcade.kaykitTheme === null && W.aqua.kaykitTheme === null);
  ok('status — plaza/arcade/aqua ready · forest/medieval/city preview', W.plaza.status === 'ready' && W.arcade.status === 'ready' && W.aqua.status === 'ready' && W.forest.status === 'preview' && W.medieval.status === 'preview' && W.city.status === 'preview');
  ok('accentColor 6종 서로 다름(구분 가능)', new Set(E1.WORLDS.map(w => w.accentColor)).size === 6);
  ok('getWorld — 미지 id 는 null (예외 0)', E1.getWorld('nope') === null && E1.getWorld('forest') === W.forest && E1.getWorld(null) === null);

  /* 데이터 훅 */
  ok('데이터 훅 — defaultGame · load · reset 래핑(__v153whHooked) · 원본 보관(__v153whOrig)', D1.defaultGame.__v153whHooked === true && typeof D1.defaultGame.__v153whOrig === 'function' && D1.load.__v153whHooked === true && D1.reset.__v153whHooked === true);
  const g1 = D1.defaultGame(), g2 = D1.defaultGame();
  ok('defaultGame 래퍼 — worldHub 기본값 포함 · 호출마다 독립 객체', g1.worldHub && g1.worldHub.theme === 'plaza' && g1.worldHub.lastWorld === 'plaza' && Array.isArray(g1.worldHub.visited) && g1.worldHub.visited.length === 0 && g1.worldHub.lastAt === 0 && g1.worldHub.v === 1 && g1.worldHub !== g2.worldHub);
  const origDef = D1.defaultGame.__v153whOrig, origLoad = D1.load.__v153whOrig;
  E1.boot(); E1.hookDataApi();
  ok('재부팅 중복 래핑 0 — defaultGame/load 원본 그대로', D1.defaultGame.__v153whOrig === origDef && D1.load.__v153whOrig === origLoad && D1.defaultGame.__v153whOrig.__v153whHooked !== true);

  /* DOM 골격 */
  const btn = doc1.getElementById('v153WorldBtn');
  ok('#v153WorldBtn — body 직속 <button> · #hudTR/#hud 안 아님 · aria-haspopup=dialog', !!btn && btn.tagName === 'BUTTON' && btn.parentNode === doc1.body && !doc1.getElementById('hudTR').contains(btn) && btn.closest('#hud') === null && btn.getAttribute('aria-haspopup') === 'dialog');
  ok('버튼 내용 — v163 원형 지구 SVG(22px · <circle> 없이 path·ellipse) + aria-label="월드" · 글자 라벨/이모지 0 · 필드에서 표시(off 아님)',
    (() => {
      const svg = btn.querySelector('svg.v153-wh-globe');
      return !!svg && svg.getAttribute('width') === '22' && svg.getAttribute('height') === '22' && svg.querySelectorAll('path').length >= 2 && svg.querySelectorAll('ellipse').length === 1 &&
        btn.getAttribute('aria-label') === '월드' && !btn.querySelector('.v153-wh-emoji') && !btn.querySelector('.v153-wh-label') && (btn.textContent || '').trim() === '' && btn.classList.contains('v153-wh-off') === false;
    })());
  const modal = doc1.getElementById('v153WorldModal');
  ok('#v153WorldModal — v9-modal v153-wh-modal · aria-hidden=true 로 시작 · .v153-wh-sheet · close 버튼', modal.classList.contains('v9-modal') && modal.classList.contains('v153-wh-modal') && modal.getAttribute('aria-hidden') === 'true' && !!modal.querySelector('.v153-wh-sheet') && !!modal.querySelector('#v153WhClose'));
  ok('#v153WorldTint — fixed 틴트 레이어 · aria-hidden · data-world', !!doc1.getElementById('v153WorldTint') && doc1.getElementById('v153WorldTint').getAttribute('aria-hidden') === 'true');

  /* ensureState 정화 */
  D1.game.worldHub = { theme: 'arcade', lastWorld: 5, visited: ['x', 'forest', 3, 'forest', 'aqua'], lastAt: 'nope', v: 'bad' };
  const st = E1.ensureState();
  ok('ensureState 정화 — 테마는 필드 월드만(arcade→plaza) · lastWorld 보정 · visited 중복/불량 제거 · lastAt/v 숫자', st.theme === 'plaza' && st.lastWorld === 'plaza' && st.visited.join(',') === 'forest,aqua' && st.lastAt === 0 && st.v === 1, st);
  D1.game.worldHub = 'broken';
  ok('ensureState — 손상된 worldHub(문자열) 기본값 복구', E1.ensureState().theme === 'plaza');
  D1.load();
  ok('D.load 래퍼 — 로드 후 D.game.worldHub 보장 · theme plaza 적용', !!D1.game.worldHub && D1.game.worldHub.theme === 'plaza' && doc1.body.getAttribute('data-v153-world') === 'plaza' && E1.getTheme() === 'plaza');
}

/* ================================================================ [3] KayKitCatalog 유/무 폴백 */
console.log('\n[3] KayKitCatalog 유/무 폴백 — "3D 에셋 105종 준비됨"');
{
  const Wf = E1.getWorld('forest'), Wm = E1.getWorld('medieval'), Wc = E1.getWorld('city');
  /* 3-1) KayKitCatalog 없음 → 정적 상수 폴백 */
  delete win1.KayKitCatalog;
  const iF = E1.kaykitInfo(Wf), iM = E1.kaykitInfo(Wm), iC = E1.kaykitInfo(Wc);
  ok('카탈로그 없음 — static 폴백 105/159/41 · v162 개발자 문구 삭제(text 빈 문자열)', iF.source === 'static' && iF.count === 105 && iF.text === '' && iM.text === '' && iC.text === '' && iF.ready === true);
  ok('KayKit 없는 월드 — text "" · note 기본 홈/미니게임 5종/심해 아쿠아', E1.kaykitInfo(E1.getWorld('plaza')).text === '' && E1.kaykitInfo(E1.getWorld('plaza')).note === '기본 홈' && E1.kaykitInfo(E1.getWorld('arcade')).note === '미니게임 5종' && E1.kaykitInfo(E1.getWorld('aqua')).note === '심해 아쿠아');
  ok('kaykitCount(theme) — 105/159/41 · 미지 테마 0', E1.kaykitCount('forest') === 105 && E1.kaykitCount('medieval') === 159 && E1.kaykitCount('city') === 41 && E1.kaykitCount('nope') === 0);

  /* 3-2) KayKitCatalog 있음(catalog 로드됨) → counts.total 우선 */
  win1.KayKitCatalog = {
    __cat: true,
    isReady() { return true; },
    getTheme(id) { return id === 'forest' ? { id: 'forest', counts: { total: 107, featured: 17 } } : null; },
    loadCatalog() { return null; }
  };
  const cF = E1.kaykitInfo(Wf);
  ok('카탈로그 연동 — forest counts.total 107 우선 · source catalog · text 빈 문자열', cF.source === 'catalog' && cF.count === 107 && cF.text === '', cF);
  ok('카탈로그에 없는 테마는 정적 폴백 — medieval 159 · city 41', E1.kaykitInfo(Wm).source === 'static' && E1.kaykitInfo(Wm).count === 159 && E1.kaykitInfo(Wc).count === 41);

  /* 3-3) counts 없이 models 배열만 → models.length */
  win1.KayKitCatalog = { isReady() { return true; }, getTheme(id) { return id === 'medieval' ? { models: new Array(161) } : null; }, loadCatalog() { return null; } };
  ok('models.length 폴백 — medieval 161 · text 빈 문자열', E1.kaykitInfo(Wm).source === 'catalog' && E1.kaykitInfo(Wm).count === 161 && E1.kaykitInfo(Wm).text === '');

  /* 3-4) KayKitCatalog 가 던져도 무해 폴백 */
  const errBefore = E1.stats.kaykitErrors;
  win1.KayKitCatalog = { isReady() { throw new Error('boom'); }, getTheme() { throw new Error('boom'); }, loadCatalog() { throw new Error('boom'); } };
  let threw = false, cThrow = null;
  try { cThrow = E1.kaykitInfo(Wf); E1.primeKaykit(); } catch (e) { threw = true; }
  ok('KayKitCatalog 예외 — 던지지 않고 정적 폴백(forest 105) · kaykitErrors 증가', threw === false && cThrow.source === 'static' && cThrow.count === 105 && E1.stats.kaykitErrors > errBefore);

  /* 3-5) 카탈로그 미로드 → loadCatalog prime 1회 호출 · thenable 안전 */
  let loadCalls = 0, thenCalls = 0;
  win1.KayKitCatalog = {
    isReady() { return false; },
    getTheme() { return null; },
    loadCatalog() { loadCalls++; return { then(okFn, errFn) { thenCalls++; return this; } }; }
  };
  const p1 = E1.primeKaykit();
  ok('카탈로그 미로드 — primeKaykit() 가 loadCatalog() 1회 호출 · then 등록(동기 thenable) · 반환 false', p1 === false && loadCalls === 1 && thenCalls === 1);
  ok('미로드 상태 정보 — source catalog-pending · count 는 정적 105 · text 빈 문자열', E1.kaykitInfo(Wf).source === 'catalog-pending' && E1.kaykitInfo(Wf).count === 105 && E1.kaykitInfo(Wf).text === '');
  delete win1.KayKitCatalog;
}

/* ================================================================ [4] 6종 월드 전환 */
console.log('\n[4] 6종 월드 전환 — 광장 복귀 · 오락실 허브 · 오션 먹방! · cpl:world · FunLoop');
{
  D1.app.mode = 'field';
  const events = []; win1.addEventListener('cpl:world', e => events.push(e.detail));
  const notes = []; win1.FunLoop = { notify(...a) { notes.push(a); } };
  const reset0 = D1.__resetCam, toast0 = D1.__toasts.length;

  /* 4-1) plaza */
  const rP = E1.WORLDS[0].enter();
  const pl = D1.W.field.player;
  ok('plaza enter() — ok · action plaza · 광장 스폰(0, 5.6) · 속도/시선 초기화 · 카메라 재정렬', rP.ok === true && rP.id === 'plaza' && rP.action === 'plaza' && rP.moved === true && pl.x === 0 && pl.z === 5.6 && pl.y === 0 && pl.vx === 0 && pl.vz === 0 && pl.vy === 0 && pl.facing === Math.PI && near(pl.facing, Math.PI) && D1.__resetCam > reset0);
  ok('plaza — D.game.worldHub.theme/lastWorld/visited/lastAt 저장', D1.game.worldHub.theme === 'plaza' && D1.game.worldHub.lastWorld === 'plaza' && D1.game.worldHub.visited.indexOf('plaza') >= 0 && D1.game.worldHub.lastAt > 0);
  const saved1 = JSON.parse(win1.localStorage.getItem(SAVE_KEY));
  ok('plaza — localStorage 저장(SAVE_KEY 그대로 · version 24 · worldHub.theme plaza)', win1.localStorage.getItem(SAVE_KEY) != null && saved1.version === SAVE_VERSION && saved1.worldHub.theme === 'plaza' && D1.SAVE_KEY === SAVE_KEY);
  ok('plaza — body data-v153-world=plaza · 틴트 data-world=plaza · 버튼 이모지 🌞', doc1.body.getAttribute('data-v153-world') === 'plaza' && doc1.getElementById('v153WorldTint').getAttribute('data-world') === 'plaza' && doc1.getElementById('v153WorldBtn').getAttribute('data-world') === 'plaza' && doc1.getElementById('v153WorldBtn').getAttribute('aria-label') === '월드');
  ok('plaza — cpl:world 이벤트 detail(id·theme·action·emoji·source)', events.length === 1 && events[0].id === 'plaza' && events[0].theme === 'plaza' && events[0].action === 'plaza' && events[0].emoji === '🌞' && events[0].source === 'worldHub' && events[0].mode === 'field');
  ok('plaza — FunLoop.notify("visit", 1, { world, via }) 호출', notes.length === 1 && notes[0][0] === 'visit' && notes[0][2] && notes[0][2].world === 'plaza' && notes[0][2].via === 'worldHub', notes[0]);

  /* 4-2) forest · medieval · city — 광장 복귀 + 테마 색감 */
  D1.W.field.player.x = 33; D1.W.field.player.z = -12;
  const rF = E1.WORLDS[1].enter();
  ok('forest enter() — 테마 forest · 스폰 복귀 · accent #2F8F5B · body/tint 반영', rF.ok && rF.theme === 'forest' && rF.action === 'plaza' && D1.W.field.player.x === 0 && D1.W.field.player.z === 5.6 && D1.game.worldHub.theme === 'forest' && doc1.body.getAttribute('data-v153-world') === 'forest' && doc1.getElementById('v153WorldTint').getAttribute('data-world') === 'forest' && doc1.documentElement.style.getPropertyValue('--v153-world-accent') === '#2F8F5B' && doc1.getElementById('v153WorldBtn').getAttribute('data-world') === 'forest' && /지금 에메랄드 숲/.test(doc1.getElementById('v153WorldBtn').title || ''));
  ok('forest — 이벤트 detail(kaykitTheme forest · status preview · accent) · toast "테마 적용"', events[1].id === 'forest' && events[1].theme === 'forest' && events[1].kaykitTheme === 'forest' && events[1].status === 'preview' && events[1].accent === '#2F8F5B' && D1.__toasts.length > toast0 && /테마 적용/.test(D1.__toasts[D1.__toasts.length - 1][0]));
  const rM = E1.WORLDS[2].enter();
  ok('medieval enter() — 테마 medieval · accent #6B4FA8 · 저장', rM.ok && D1.game.worldHub.theme === 'medieval' && doc1.documentElement.style.getPropertyValue('--v153-world-accent') === '#6B4FA8' && JSON.parse(win1.localStorage.getItem(SAVE_KEY)).worldHub.theme === 'medieval');
  const rC = E1.WORLDS[3].enter();
  ok('city enter() — 테마 city · accent #3B7DD8 · 저장', rC.ok && D1.game.worldHub.theme === 'city' && doc1.documentElement.style.getPropertyValue('--v153-world-accent') === '#3B7DD8' && JSON.parse(win1.localStorage.getItem(SAVE_KEY)).worldHub.theme === 'city');
  ok('visited 누적 — plaza·forest·medieval·city 순서(중복 0)', D1.game.worldHub.visited.join(',') === 'plaza,forest,medieval,city', D1.game.worldHub.visited);

  /* 4-3) arcade → 오락실 허브 */
  let opened = 0; D1.UI.arcade = { openHub() { opened++; } };
  const evN = events.length;
  const rA = E1.WORLDS[4].enter();
  ok('arcade enter() — UI.arcade.openHub() 1회 · action arcadeHub · via openHub', rA.ok === true && rA.id === 'arcade' && rA.action === 'arcadeHub' && rA.via === 'openHub' && opened === 1);
  ok('arcade — lastWorld arcade · 필드 테마(city) 유지 · visited 포함 · 이벤트 id arcade/theme city', D1.game.worldHub.lastWorld === 'arcade' && D1.game.worldHub.theme === 'city' && D1.game.worldHub.visited.indexOf('arcade') >= 0 && events.length === evN + 1 && events[events.length - 1].id === 'arcade' && events[events.length - 1].theme === 'city' && events[events.length - 1].action === 'arcadeHub');
  ok('arcade — FunLoop notify visit 호출·저장됨', notes[notes.length - 1][0] === 'visit' && notes[notes.length - 1][2].world === 'arcade' && JSON.parse(win1.localStorage.getItem(SAVE_KEY)).worldHub.lastWorld === 'arcade');

  /* 4-4) aqua → 오션 먹방! */
  const aquaCalls = [];
  D1.game.arcade.games.aqua = { best: 7, stars: {} };
  D1.UI.arcade = { hubMode: { hotMode: false }, openHub() { opened++; }, startFromHub(...a) { aquaCalls.push(a); } };
  const rQ = E1.WORLDS[5].enter();
  ok('aqua enter() — startFromHub("aqua", 7, {mode:"quick", hot:false}) · action aqua · via startFromHub', rQ.ok === true && rQ.id === 'aqua' && rQ.action === 'aqua' && rQ.via === 'startFromHub' && rQ.stage === 7 && aquaCalls.length === 1 && aquaCalls[0][0] === 'aqua' && aquaCalls[0][1] === 7 && aquaCalls[0][2].mode === 'quick' && aquaCalls[0][2].hot === false, aquaCalls);
  ok('aqua — lastWorld aqua · theme city 유지 · 이벤트 id aqua/action aqua', D1.game.worldHub.lastWorld === 'aqua' && D1.game.worldHub.theme === 'city' && events[events.length - 1].id === 'aqua' && events[events.length - 1].action === 'aqua' && events[events.length - 1].via === 'startFromHub');

  /* 4-5) aqua 폴백 3단계 + 실패 */
  D1.UI.arcade = { hubMode: { hotMode: true }, openHub() { opened++; } }; /* startFromHub 없음 */
  D1.ARCADE_GAMES.aqua = { id: 'aqua' };
  let eaCalls = 0; D1.app.enterArcade = function () { eaCalls++; };
  const rQ2 = E1.enterWorld('aqua');
  ok('aqua 폴백① — startFromHub 없으면 D.app.enterArcade("aqua", stage) · via enterArcade', rQ2.ok === true && rQ2.via === 'enterArcade' && eaCalls === 1);
  delete D1.app.enterArcade;
  const openedBefore = opened;
  const rQ3 = E1.enterWorld('aqua');
  ok('aqua 폴백② — openHub 만 있으면 오락실 허브 폴백(via hub-fallback · action arcadeHub)', rQ3.ok === true && rQ3.via === 'hub-fallback' && rQ3.action === 'arcadeHub' && opened === openedBefore + 1);
  D1.UI.arcade = {};
  D1.game.worldHub.visited = ['plaza'];
  const evBefore = events.length, noteBefore = notes.length;
  const rQ4 = E1.enterWorld('aqua');
  ok('aqua 실패 — ok false · reason aqua-unavailable · 저장/이벤트/notify 없음', rQ4.ok === false && rQ4.reason === 'aqua-unavailable' && events.length === evBefore && notes.length === noteBefore && D1.game.worldHub.visited.join(',') === 'plaza');

  /* 4-6) arcade 폴백·실패 */
  const btnArcade = doc1.createElement('button'); btnArcade.id = 'btnArcade'; let bc = 0; btnArcade.addEventListener('click', () => { bc++; }); doc1.body.appendChild(btnArcade);
  const rA2 = E1.enterWorld('arcade');
  ok('arcade 폴백 — UI.arcade.openHub 없으면 #btnArcade 클릭(via button)', rA2.ok === true && rA2.via === 'button' && bc === 1);
  btnArcade.remove();
  const evBefore3 = events.length;
  const rA3 = E1.enterWorld('arcade');
  ok('arcade 실패 — ok false · reason arcade-unavailable · 이벤트 없음', rA3.ok === false && rA3.reason === 'arcade-unavailable' && events.length === evBefore3);
  const rU = E1.enterWorld('nope');
  ok('알 수 없는 월드 — ok false · reason unknown-world', rU.ok === false && rU.reason === 'unknown-world');

  /* 4-7) 다른 모드에서 들어와도 안전 복귀 */
  const calls = [];
  D1.app.mode = 'arcade'; D1.app.exitArcade = function (toHub) { calls.push(['exitArcade', toHub]); D1.app.mode = 'field'; };
  D1.UI.arcade = { closeHub(s) { calls.push(['closeHub', s]); }, openHub() {} };
  const rL1 = E1.enterWorld('plaza');
  ok('arcade 모드에서 plaza — closeHub(true) + exitArcade(false) → field · leftMode arcade', rL1.ok && rL1.leftMode === 'arcade' && D1.app.mode === 'field' && calls.some(c => c[0] === 'closeHub' && c[1] === true) && calls.some(c => c[0] === 'exitArcade' && c[1] === false));
  const c2 = [];
  D1.app.mode = 'cafe'; D1.app.exitCafe = function (v) { c2.push(['exitCafe', v]); D1.app.mode = 'field'; };
  const rL2 = E1.enterWorld('forest');
  ok('cafe 모드에서 forest — exitCafe(true) → field', rL2.ok && rL2.leftMode === 'cafe' && D1.app.mode === 'field' && c2[0][0] === 'exitCafe' && c2[0][1] === true);
  D1.app.mode = 'arena'; D1.app.exitArena = function (v) { c2.push(['exitArena', v]); D1.app.mode = 'field'; };
  const rL3 = E1.enterWorld('city');
  ok('arena 모드에서 city — exitArena(true) → field', rL3.ok && rL3.leftMode === 'arena' && D1.app.mode === 'field' && c2.some(c => c[0] === 'exitArena' && c[1] === true));
  D1.app.mode = 'dungeon'; D1.app.exitDungeon = function (v) { c2.push(['exitDungeon', v]); D1.app.mode = 'field'; };
  const rL4 = E1.enterWorld('medieval');
  ok('dungeon 모드에서 medieval — exitDungeon(true) → field', rL4.ok && rL4.leftMode === 'dungeon' && D1.app.mode === 'field' && c2.some(c => c[0] === 'exitDungeon' && c[1] === true));

  /* 4-8) FunLoop 없음 → 무해 no-op */
  delete win1.FunLoop; delete D1.FunLoop;
  let noThrow = true;
  try { E1.enterWorld('plaza', { silent: true }); } catch (e) { noThrow = false; }
  ok('FunLoop 없음 — notify 생략 무해 no-op(예외 0) · silent 시 toast 생략', noThrow === true && D1.game.worldHub.theme === 'plaza');

  /* 4-9) 이벤트 detail 필드 완비 + go 별칭 */
  const lastDetail = events[events.length - 1];
  const needKeys = ['id', 'world', 'theme', 'name', 'emoji', 'accent', 'kaykitTheme', 'status', 'action', 'via', 'mode', 'at', 'source'];
  ok('cpl:world detail 필드 완비 — ' + needKeys.join('·'), needKeys.every(k => k in lastDetail), lastDetail);
  ok('go() 별칭 — enterWorld 와 동일 동작', E1.go === E1.enterWorld || (E1.go('city').id === 'city' && D1.game.worldHub.theme === 'city'));
  win1.FunLoop = { notify(...a) { notes.push(a); } };
}

/* ================================================================ [5] 세이브 호환 (실제 petland-data · localStorage) */
console.log('\n[5] 세이브 호환 — 구 세이브 보충 · 저장/재로드 · reset · 부트 전 저장 0');
{
  /* 구 세이브 생성 — worldHub 키가 전혀 없는 v24 저장본 */
  const tmp = bootWorld({});
  const oldG = tmp.D.defaultGame.__v153whOrig ? tmp.D.defaultGame.__v153whOrig() : tmp.D.defaultGame();
  delete oldG.worldHub;
  oldG.coins = 4321; oldG.snacks = 77; oldG.playerName = '승철'; oldG.creatorDone = true;
  const oldSave = JSON.stringify(oldG);
  tmp.dom.window.close();
  ok('구 세이브 픽스처 — worldHub 키 없음 · coins 4321', !('worldHub' in JSON.parse(oldSave)) && JSON.parse(oldSave).coins === 4321);

  const B = bootWorld({ seedSave: oldSave });
  const DB = B.D, EB = B.API;
  const loaded = DB.load();
  ok('구 세이브 D.load() — worldHub 없이도 정상 로드 · coins 4321 보존', loaded === true && DB.game.coins === 4321 && DB.game.snacks === 77 && DB.game.playerName === '승철');
  ok('worldHub 기본값 자동 보충 — theme/lastWorld plaza · visited [] · lastAt 0 · v 1', DB.game.worldHub && DB.game.worldHub.theme === 'plaza' && DB.game.worldHub.lastWorld === 'plaza' && Array.isArray(DB.game.worldHub.visited) && DB.game.worldHub.visited.length === 0 && DB.game.worldHub.lastAt === 0 && DB.game.worldHub.v === 1);
  ok('로드 직후 테마 적용 — body data-v153-world=plaza · 버튼 data-world=plaza', B.doc.body.getAttribute('data-v153-world') === 'plaza' && B.doc.getElementById('v153WorldBtn').getAttribute('data-world') === 'plaza');

  const r = EB.enterWorld('forest');
  const rawAfter = B.win.localStorage.getItem(SAVE_KEY);
  const parsed = JSON.parse(rawAfter);
  ok('forest 저장 — 같은 SAVE_KEY·version 24·worldHub.theme forest·기존 데이터(coins 4321) 그대로', r.saved === true && rawAfter != null && parsed.version === SAVE_VERSION && parsed.worldHub.theme === 'forest' && parsed.coins === 4321 && parsed.snacks === 77 && parsed.playerName === '승철' && DB.game.version === SAVE_VERSION);
  ok('저장 키 목록 — SAVE_KEY 하나만(새 키 생성 0)', B.win.localStorage.length === 1 && B.win.localStorage.key(0) === SAVE_KEY, { len: B.win.localStorage.length });

  /* 재로드 — 새 세션에서 forest 테마 복원 */
  B.dom.window.close();
  const C = bootWorld({ seedSave: rawAfter });
  const CC = C.D, EC = C.API;
  const okLoad = CC.load();
  ok('재로드 — theme forest 복원 · body data-v153-world forest · tint forest · 버튼 data-world=forest', okLoad === true && CC.game.worldHub.theme === 'forest' && EC.getTheme() === 'forest' && C.doc.body.getAttribute('data-v153-world') === 'forest' && C.doc.getElementById('v153WorldTint').getAttribute('data-world') === 'forest' && C.doc.getElementById('v153WorldBtn').getAttribute('data-world') === 'forest');
  ok('재로드 — 기존 증가 데이터 보존(coins 4321 · visited forest)', CC.game.coins === 4321 && CC.game.worldHub.visited.indexOf('forest') >= 0);

  /* reset — 테마 plaza 로 초기화 */
  CC.reset();
  const afterReset = JSON.parse(C.win.localStorage.getItem(SAVE_KEY));
  ok('D.reset() — worldHub 기본값(plaza) · body data-v153-world plaza · 저장본도 plaza', CC.game.worldHub.theme === 'plaza' && C.doc.body.getAttribute('data-v153-world') === 'plaza' && afterReset.worldHub.theme === 'plaza');
  C.dom.window.close();

  /* 부트 전(D.load 호출 전)에는 절대 저장하지 않는다 */
  const P1 = bootWorld({});
  const origSave = P1.D.save; let saveCalls = 0;
  P1.D.save = function () { saveCalls++; return origSave.apply(this, arguments); };
  const pre = P1.API.enterWorld('forest');
  ok('부트 전(load 전) enterWorld — 저장 0(localStorage null) · res.saved false · 테마는 DOM 에만 적용', saveCalls === 0 && P1.win.localStorage.getItem(SAVE_KEY) === null && pre.saved === false && pre.ok === true && P1.doc.body.getAttribute('data-v153-world') === 'forest');
  P1.D.load();
  const post = P1.API.enterWorld('forest');
  ok('D.load 후 enterWorld — 저장 1회 · localStorage 생성', saveCalls === 1 && post.saved === true && P1.win.localStorage.getItem(SAVE_KEY) != null);
  P1.dom.window.close();
}

/* ================================================================ [6] 모달 열림/닫힘 · 버튼 */
console.log('\n[6] 모달 열림/닫힘 · 카드 6장 · ✕/배경/Escape · 카드 클릭 이동 · syncButton');
{
  const notes = [];
  const E = bootWorld({ funLoop: { notify(...a) { notes.push(a); } } });
  const EE = E.API, DE = E.D, wE = E.win, dE = E.doc;
  DE.load();
  const btn = dE.getElementById('v153WorldBtn'), modal = dE.getElementById('v153WorldModal');
  const events = []; wE.addEventListener('cpl:world', e => events.push(e.detail));

  ok('open() — modal.open · aria-hidden false · 카드 6장(순서 일치)', EE.open() === true && modal.classList.contains('open') && modal.getAttribute('aria-hidden') === 'false' && (() => {
    const cards = Array.from(modal.querySelectorAll('.v153-wh-card'));
    return cards.length === 6 && cards.map(c => c.getAttribute('data-world')).join(',') === 'plaza,forest,medieval,city,arcade,aqua';
  })());
  ok('헤더 — "게임 속 세상" · kicker GAME WORLD HUB · ✕ 버튼 SVG', modal.querySelector('#v153WhTitle').textContent === '게임 속 세상' && modal.querySelector('.v153-wh-kicker').textContent === 'GAME WORLD HUB' && !!modal.querySelector('#v153WhClose svg path'));
  ok('현재 테마(plaza) 카드 — .current · aria-current="true" (1장만)', (() => {
    const cur = modal.querySelectorAll('.v153-wh-card.current');
    return cur.length === 1 && cur[0].getAttribute('data-world') === 'plaza' && cur[0].getAttribute('aria-current') === 'true';
  })());
  const cardOf = (id) => modal.querySelector('.v153-wh-card[data-world="' + id + '"]');
  /* v162 카드 리뉴얼 — 개발자 문구 삭제 · 이모지/좌측 색띠 삭제 · 16:10 썸네일 엠블럼 · 상태 배지 딱 1개 */
  ok('v162 카드 — 개발자 문구 0 (3D 에셋·KayKit·CC0·미리보기 텍스트 없음)', ['forest', 'medieval', 'city', 'plaza', 'arcade', 'aqua'].every(id => { const t = cardOf(id).textContent; return !/3D 에셋|KayKit|CC0|미리보기/.test(t); }) && !modal.querySelector('.v153-wh-kk'));
  ok('v162 카드 — 16:10 썸네일(.v153-wh-thumb) + 실루엣 엠블럼(.v153-wh-emblem svg) · 이모지 .v153-wh-ico 없음', ['plaza', 'forest', 'medieval', 'city', 'arcade', 'aqua'].every(id => !!cardOf(id).querySelector('.v153-wh-thumb .v153-wh-emblem') && cardOf(id).querySelector('.v153-wh-emblem').tagName.toLowerCase() === 'svg') && !modal.querySelector('.v153-wh-ico'));
  ok('v162 카드 — 상태 배지 딱 1개: 기본 홈/숲 테마/중세 테마/도시 테마/미니게임 허브/심해 아쿠아', ['plaza', 'forest', 'medieval', 'city', 'arcade', 'aqua'].every(id => cardOf(id).querySelectorAll('.v153-wh-tag').length === 1) && cardOf('plaza').querySelector('.v153-wh-tag').textContent === '기본 홈' && cardOf('forest').querySelector('.v153-wh-tag.preview').textContent === '숲 테마' && cardOf('medieval').querySelector('.v153-wh-tag.preview').textContent === '중세 테마' && cardOf('city').querySelector('.v153-wh-tag.preview').textContent === '도시 테마' && cardOf('arcade').querySelector('.v153-wh-tag.ready').textContent === '미니게임 허브' && cardOf('aqua').querySelector('.v153-wh-tag.ready').textContent === '심해 아쿠아');
  ok('v162 카드 — 배지 중복 0(기본 홈·심해 아쿠아 각 1회) · 이름/소개 한 줄', (() => { const badges = Array.from(modal.querySelectorAll('.v153-wh-tag')).map(b => b.textContent); return badges.length === 6 && badges.filter(x => x === '기본 홈').length === 1 && badges.filter(x => x === '심해 아쿠아').length === 1 && badges.filter(x => x === '미니게임 허브').length === 1 && !!cardOf('forest').querySelector('.v153-wh-name') && !!cardOf('forest').querySelector('.v153-wh-desc') && !/미리보기|KayKit|CC0|3D 에셋/.test(modal.textContent); })());
  ok('v162 푸터 — "월드를 고르면 바로 이동해요" (개발자 문구 0)', modal.querySelector('#v153WhFoot').textContent === '월드를 고르면 바로 이동해요');
  ok('카드 강조색 변수 — --v153-c·--v153-g1·--v153-g2 인라인 지정(6종)', cardOf('forest').getAttribute('style').indexOf('--v153-c:#2F8F5B') >= 0 && cardOf('medieval').getAttribute('style').indexOf('#6B4FA8') >= 0 && /--v153-g1:#/.test(cardOf('city').getAttribute('style')) && /--v153-g2:#/.test(cardOf('city').getAttribute('style')));
  ok('모달 열림 동안 버튼 숨김 상태 — syncButton 이 v153-wh-off', btn.classList.contains('v153-wh-off') === true && EE.syncButton() === false);

  ok('close() — open 제거 · aria-hidden true · 버튼 복귀(off 해제)', EE.close() === true && !modal.classList.contains('open') && modal.getAttribute('aria-hidden') === 'true' && EE.syncButton() === true && btn.classList.contains('v153-wh-off') === false);
  ok('isOpen/toggle — toggle 열림→닫힘', EE.isOpen() === false && EE.toggle() === true && EE.isOpen() === true && EE.toggle() === false && EE.isOpen() === false);
  ok('close() 멱등 — 이미 닫혀 있으면 false', EE.close() === false);

  /* ✕ 버튼 · 배경 클릭 · Escape */
  EE.open(); dE.getElementById('v153WhClose').click();
  ok('✕ 버튼 클릭 — 모달 닫힘', EE.isOpen() === false);
  /* v154: 헤더 「🧥 옷장」 진입 버튼 → Wardrobe.open() */
  ok('v154 헤더 「🧥 옷장」 버튼 — #v153WhWardrobe · .v153-wh-wardrobe · 헤더 안', (() => {
    const wb = modal.querySelector('#v153WhWardrobe');
    return !!wb && wb.classList.contains('v153-wh-wardrobe') && wb.textContent.indexOf('옷장') >= 0 && /옷장/.test(wb.getAttribute('aria-label') || '') && !!wb.closest('.v153-wh-head');
  })());
  ok('v154 옷장 버튼 클릭 — 월드 허브 닫힘 + Wardrobe.open() 1회 호출', (() => {
    let opens = 0;
    wE.Wardrobe = { open() { opens++; } };
    EE.open(); dE.getElementById('v153WhWardrobe').click();
    const res = EE.isOpen() === false && opens === 1;
    delete wE.Wardrobe;
    return res;
  })());
  EE.open(); modal.dispatchEvent(new wE.MouseEvent('click', { bubbles: true }));
  ok('배경(모달 바깥) 클릭 — 닫힘', EE.isOpen() === false);
  EE.open(); modal.querySelector('.v153-wh-sheet').dispatchEvent(new wE.MouseEvent('click', { bubbles: true }));
  ok('시트 내부 클릭 — 닫히지 않음', EE.isOpen() === true);
  dE.dispatchEvent(new wE.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok('Escape 키 — 모달 닫힘', EE.isOpen() === false);

  /* 카드 클릭 → 이동 */
  EE.open();
  cardOf('medieval').click();
  ok('카드 클릭 — 모달 닫힘 · medieval 이동 · 테마 medieval 저장', EE.isOpen() === false && DE.game.worldHub.theme === 'medieval' && DE.game.worldHub.lastWorld === 'medieval' && dE.body.getAttribute('data-v153-world') === 'medieval');
  ok('카드 클릭 — cpl:world detail(id medieval · action plaza) · FunLoop visit', events.length === 1 && events[0].id === 'medieval' && events[0].action === 'plaza' && notes.length === 1 && notes[0][0] === 'visit');
  EE.open();
  ok('다시 열기 — 현재 테마 medieval 카드가 current · 버튼 data-world=medieval', (() => {
    const cur = modal.querySelectorAll('.v153-wh-card.current');
    return cur.length === 1 && cur[0].getAttribute('data-world') === 'medieval' && btn.getAttribute('data-world') === 'medieval';
  })());
  EE.close();

  /* 버튼 클릭 → open/close */
  btn.click();
  ok('버튼 클릭 — 모달 열림(토글)', EE.isOpen() === true);
  btn.click();
  ok('버튼 재클릭 — 모달 닫힘', EE.isOpen() === false);

  /* shouldShow 매트릭스 */
  ok('shouldShow — field + 클린 상태만 true', EE.shouldShow({ mode: 'field' }) === true && EE.shouldShow({ mode: 'field', modalOpen: false, arcadePlay: false, arcadeResult: false, hudMenuOpen: false, hudEdit: false }) === true);
  ok('shouldShow — 다른 모드 전부 false', ['arcade', 'cafe', 'arena', 'dungeon', 'title', 'boot', ''].every(m => EE.shouldShow({ mode: m }) === false));
  ok('shouldShow — 모달·미니게임·HUD 편집 false', EE.shouldShow({ mode: 'field', modalOpen: true }) === false && EE.shouldShow({ mode: 'field', arcadePlay: true }) === false && EE.shouldShow({ mode: 'field', arcadeResult: true }) === false && EE.shouldShow({ mode: 'field', hudMenuOpen: true }) === false && EE.shouldShow({ mode: 'field', hudEdit: true }) === false);

  /* syncButton — 실제 모드/모달/미니게임 상태 반영 */
  DE.app.mode = 'arcade'; EE.syncButton();
  ok('syncButton — mode arcade → 숨김(v153-wh-off)', btn.classList.contains('v153-wh-off') === true);
  DE.app.mode = 'field';
  const fakePlay = dE.createElement('div'); fakePlay.id = 'arcadePlay'; fakePlay.className = 'show'; dE.body.appendChild(fakePlay);
  EE.syncButton();
  ok('syncButton — #arcadePlay.show 열림 → 숨김', btn.classList.contains('v153-wh-off') === true);
  fakePlay.className = ''; EE.syncButton();
  ok('syncButton — 미니게임 닫힘 → 다시 표시', btn.classList.contains('v153-wh-off') === false);
  const fakeRes = dE.createElement('div'); fakeRes.id = 'arcadeResult'; fakeRes.className = 'show'; dE.body.appendChild(fakeRes);
  EE.syncButton();
  ok('syncButton — #arcadeResult.show → 숨김', btn.classList.contains('v153-wh-off') === true);
  fakeRes.remove(); EE.syncButton();

  /* aria-label 갱신 */
  EE.enterWorld('forest');
  ok('버튼 aria-label="월드"(v163) · title 에 현재 월드 이름("지금 에메랄드 숲") · data-world=forest', btn.getAttribute('aria-label') === '월드' && /지금 에메랄드 숲/.test(btn.title || '') && btn.getAttribute('data-world') === 'forest');

  /* boot/title 모드 — JS off 클래스 강제 0 (CSS body:not(.mode-field) 에 맡김 → 훅 누락 시에도 필드에서 보임) */
  DE.app.mode = 'boot'; EE.syncButton();
  ok('syncButton — boot 모드는 v153-wh-off 강제 0 (CSS 에 맡김)', btn.classList.contains('v153-wh-off') === false);
  DE.app.mode = 'title'; EE.syncButton();
  ok('syncButton — title 모드도 off 강제 0', btn.classList.contains('v153-wh-off') === false);
  DE.app.mode = 'field';
  ok('syncButton — field 복귀 시 표시', EE.syncButton() === true && btn.classList.contains('v153-wh-off') === false);
  wE.close();
}

/* ================================================================ [7] 기하 0px² — v163 원형 버튼: #hudTR 그리드 «맨 아래 오른쪽 칸» · 실측 placeUI */
console.log('\n[7] 기하 0px² — v163 원형 월드 버튼(#hudTR 그리드 맨 아래 오른쪽 칸 · 가로는 바로 아래 줄) · 모델 · 뷰포트 · placeUI 실측');
{
  const A = W1.API;
  ok('LAYOUT 상수(v163) — pW 34 · pH 34 · pRight 10 · pGap 5 · lW 28 · lH 28 · lRight 8 · lTop 36 · lGap 4 · GAP 8',
    A.LAYOUT.pW === 34 && A.LAYOUT.pH === 34 && A.LAYOUT.pRight === 10 && A.LAYOUT.pGap === 5 &&
    A.LAYOUT.lW === 28 && A.LAYOUT.lH === 28 && A.LAYOUT.lRight === 8 && A.LAYOUT.lTop === 36 && A.LAYOUT.lGap === 4 && A.GAP === 8);
  ok('LAYOUT HUD 실측 모델(v163) — 세로 #hudTR right 10 · top 22 · 73×112(bottom 134) · 가로 156×28(right 8 · top 4 · bottom 32)',
    A.LAYOUT.hudTR.right === 10 && A.LAYOUT.hudTR.top === 22 && A.LAYOUT.hudTR.w === 73 && A.LAYOUT.hudTR.h === 112 &&
    A.LAYOUT.landHudTR.right === 8 && A.LAYOUT.landHudTR.top === 4 && A.LAYOUT.landHudTR.w === 156 && A.LAYOUT.landHudTR.h === 28);
  ok('layoutMode — 세로 390×844 portrait · 가로 844×390 landscape · 1024×600(>560) portrait · 568×320 landscape', A.layoutMode(390, 844) === 'portrait' && A.layoutMode(844, 390) === 'landscape' && A.layoutMode(1024, 600) === 'portrait' && A.layoutMode(568, 320) === 'landscape');
  ok('overlapArea — 겹침 2×3=6 · 경계 접촉 0 · 분리 0 · inflate 1px 씩', A.overlapArea({ x: 0, y: 0, w: 10, h: 10 }, { x: 8, y: 7, w: 10, h: 10 }) === 6 && A.overlapArea({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 }) === 0 && A.overlapArea({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 20, w: 5, h: 5 }) === 0 && (() => { const r = A.inflate({ x: 5, y: 5, w: 10, h: 10 }, 4); return r.x === 1 && r.y === 1 && r.w === 18 && r.h === 18; })());

  /* 모델 장애물 — 실측(390×844) 대조 */
  const obs390 = A.modelObstacles(390, 844);
  const gridBase = obs390.length;
  const byName = (arr, n) => arr.find(o => o.name === n);
  ok('세로 390×844 모델 — #hudTR(x307..380 · y22..134) · hudBtn 5칸(접힘: 오른쪽 열 오락실·더보기 / 왼쪽 열 오락실·가방·접기) · #v152FunChip(294,216,84×28) · #v152mhCtx(150,436,232×52)', (() => {
    const h = byName(obs390, 'hudTR'), f = byName(obs390, 'v152FunChip'), m = byName(obs390, 'v152mhCtx');
    const cells = obs390.filter(o => o.name === 'hudBtn');
    const has = (x, y) => cells.some(c => c.x === x && c.y === y && c.w === 34 && c.h === 34 && c.tight === true);
    return h && h.x === 307 && h.y === 22 && h.w === 73 && h.h === 112 && f && f.x === 294 && f.y === 216 && f.w === 84 && f.h === 28 && m && m.x === 150 && m.y === 436 && m.w === 232 && m.h === 52 && cells.length === 5 && has(307, 22) && has(346, 22) && has(307, 61) && has(346, 61) && has(307, 100);
  })());
  ok('세로 390×844 버튼 — p-grid-cell x346..380 · y100..134 (그리드 맨 아래 오른쪽 빈 칸 · 오른쪽 열 346..380 과 같은 수직선 · 상단 버튼과 5px 간격)', (() => {
    const r = A.btnRect(390, 844); return r && r.x === 346 && r.y === 100 && r.w === 34 && r.h === 34 && r.x + r.w === 380 && r.y + r.h === 134;
  })());
  ok('가로 844×390 버튼(집 문맥 버튼 없는 기본) — l-under-hud x808..836 · y36..64 (#hudTR bottom 32 + 4 · right 836)', (() => {
    const r = A.btnRect(844, 390, { mhCtx: false }); return r && r.x === 808 && r.y === 36 && r.w === 28 && r.h === 28 && r.x + r.w === 836;
  })());

  /* 핵심 뷰포트 — 버튼 ↔ 장애물 겹침 0 (tight 장애물은 정확히 0 · 나머지는 8px 간격까지) · 화면 안 */
  const KEY = [[390, 844, 'p-grid-cell'], [360, 640, 'p-grid-cell'], [412, 915, 'p-grid-cell'], [375, 667, 'p-grid-cell'], [768, 1024, 'p-grid-cell'], [1280, 720, 'p-grid-cell'], [844, 390, 'l-left'], [740, 360, 'l-left'], [667, 375, 'l-left']];
  let keyOk = true; const keyDet = [];
  for (const [vw, vh, wantId] of KEY) {
    const obs = A.modelObstacles(vw, vh);
    const c = A.chooseSlot(vw, vh, obs);
    if (!c || c.id !== wantId) { keyOk = false; keyDet.push(vw + 'x' + vh + ' slot=' + (c && c.id)); continue; }
    const anchorSlot = /under-hud|grid-cell/.test(c.id);
    let ov = 0, ov8 = 0;
    for (const o of obs) {
      if (anchorSlot && o.name === 'hudTR') continue;   /* 붙는 기준(그리드 bbox / 1행) — 겹침 검사 제외 */
      ov += A.overlapArea(c.rect, o);
      if (o.tight) { if (A.overlapArea(c.rect, o) > 0) ov8 += 1; continue; }
      ov8 += A.overlapArea(c.rect, A.inflate(o, 8));
    }
    const inView = c.rect.x >= 0 && c.rect.y >= 0 && c.rect.x + c.rect.w <= vw && c.rect.y + c.rect.h <= vh;
    keyDet.push(vw + 'x' + vh + '→' + c.id + ' (' + c.rect.x + ',' + c.rect.y + ')');
    if (ov !== 0 || ov8 > 0.5 || !inView) keyOk = false;
  }
  ok('핵심 9 뷰포트 — 전 장애물 겹침 0px²(상단 버튼 정확히 0 · 나머지 8px 간격) · 화면 안 · 슬롯 일치', keyOk, keyDet.join(' · '));

  /* 세로 5뷰포트 — 그리드 맨 아래 오른쪽 칸 규칙(오른쪽 끝 = #hudTR 오른쪽 끝 · 아래 = #hudTR 아래 · 34×34) */
  let underOk = true; const underDet = [];
  for (const [vw, vh] of [[390, 844], [360, 640], [412, 915], [375, 667], [1280, 720]]) {
    const r = A.btnRect(vw, vh), obs = A.modelObstacles(vw, vh);
    const h = obs.find(o => o.name === 'hudTR'), f = obs.find(o => o.name === 'v152FunChip'), tl = obs.find(o => o.name === 'hudTL');
    if (!r || !h) { underOk = false; continue; }
    if (!(r.x + r.w === h.x + h.w && r.y + r.h === h.y + h.h && r.w === 34 && r.h === 34)) underOk = false;
    if (obs.filter(o => o.tight).some(o => A.overlapArea(r, o) > 0)) underOk = false;
    if (f && (A.overlapArea(r, f) !== 0 || A.overlapArea(r, A.inflate(f, 8)) > 0.5)) underOk = false;
    if (tl && (A.overlapArea(r, tl) !== 0 || A.overlapArea(r, A.inflate(tl, 8)) > 0.5)) underOk = false;
    underDet.push(vw + 'x' + vh + ' (' + r.x + ',' + r.y + ')');
  }
  ok('세로 5뷰포트 — 그리드 맨 아래 오른쪽 칸 · 상단 버튼 겹침 0(5px 줄 간격) · #hudTL/#v152FunChip 과 8px 이상', underOk, underDet.join(' · '));

  /* 대체 슬롯 — 칸이 막히면 그리드 바로 아래 줄 → 그것도 막히면 숨김 */
  const gridObs = A.modelObstacles(390, 844);
  const cellBlocked = gridObs.concat([{ name: 'hudBtn', tight: true, x: 346, y: 100, w: 34, h: 34 }]);
  ok('대체① — 그리드 빈 칸이 막히면(그 자리에 버튼) → p-below-block(346,139) 그리드 바로 아래 줄', (() => { const c = A.chooseSlot(390, 844, cellBlocked); return !!c && c.id === 'p-below-block' && c.rect.x === 346 && c.rect.y === 139; })());
  const bothBlocked = cellBlocked.concat([{ name: 'hudBtn', tight: true, x: 346, y: 145, w: 34, h: 34 }]);
  ok('대체② — 아래 줄도 막히면 → null(숨김 · 겹쳐서 표시 안 함)', A.chooseSlot(390, 844, bothBlocked) === null);
  const chipThere = cellBlocked.concat([{ name: 'v152FunChip', x: 300, y: 150, w: 80, h: 28 }]);
  ok('대체③ — 칸이 막힌 상태에서 아래 줄에 FunLoop 칩이 있으면 → null(아래 줄은 8px 간격 검사)', A.chooseSlot(390, 844, chipThere) === null);
  ok('가로 대체 — 오른쪽 자리 막히면 왼쪽 열(680,36) → 좌측 상단 아래(8,112)', (() => {
    const c1 = A.chooseSlot(844, 390, [{ name: 'hudTR', x: 680, y: 4, w: 156, h: 28 }, { name: 'x', x: 800, y: 30, w: 40, h: 40 }]);
    const c2 = A.chooseSlot(844, 390, [{ name: 'hudTR', x: 680, y: 4, w: 156, h: 28 }, { name: 'x', x: 800, y: 30, w: 40, h: 40 }, { name: 'y', x: 670, y: 30, w: 50, h: 40 }]);
    return !!c1 && c1.id === 'l-under-hud-left' && c1.rect.x === 680 && c1.rect.y === 36 && !!c2 && c2.id === 'l-left' && c2.rect.x === 8 && c2.rect.y === 112;
  })());
  ok('present 플래그 — modelObstacles(390,844,{hudTR:false}) hudTR 제외 · (390,844,{hudBtn:false}) hudBtn 5칸 제외', !A.modelObstacles(390, 844, { hudTR: false }).some(o => o.name === 'hudTR') && A.modelObstacles(390, 844, { hudTR: false }).length === gridBase - 1 && !A.modelObstacles(390, 844, { hudBtn: false }).some(o => o.name === 'hudBtn') && A.modelObstacles(390, 844, { hudBtn: false }).length === gridBase - 5, gridBase);

  /* placeUI — jsdom(레이아웃 없음): CSS 기본 슬롯 유지 · placed 0 */
  const Z = bootWorld({});
  const zb = Z.doc.getElementById('v153WorldBtn');
  ok('placeUI jsdom — 레이아웃 없음(rect 0) → null 반환 · 인라인 스타일 0 · 슬롯 클래스 없음 · 실패 취급 안 함', Z.API.placeUI() === null && zb.style.getPropertyValue('left') === '' && zb.getAttribute('data-slot') === null && !zb.classList.contains('v153-wh-noslot') && Z.API.stats.placed === 0 && Z.API.stats.slotHidden === 0);
  Z.win.close();

  /* placeUI — 실측 레이아웃 모사 (390×844 접힘 실측: #hudTR 307,22 73×112 · 원형 5칸 · flMini 294,216 84×28) */
  const L = bootWorld({ vw: 390, vh: 844 });
  const lb = L.doc.getElementById('v153WorldBtn');
  const hudTRel = L.doc.getElementById('hudTR');
  hudTRel.getBoundingClientRect = () => mkRect(307, 22, 73, 112);
  const mkBtn = (id, cls, l, t, w, h2) => { const b = L.doc.createElement('button'); b.id = id; b.className = cls; b.getBoundingClientRect = () => mkRect(l, t, w, h2); hudTRel.appendChild(b); return b; };
  mkBtn('petRing', 'v9-petring', 346, 22, 34, 34);
  mkBtn('btnArcade', 'v9-iconbtn', 307, 22, 34, 34);
  mkBtn('btnBag', 'v9-iconbtn', 307, 61, 34, 34);
  mkBtn('btnHudMenu', 'v9-iconbtn', 346, 61, 34, 34);
  const trT = mkBtn('trToggle', 'v9-iconbtn tr-toggle', 307, 100, 34, 34);
  const mh = L.doc.createElement('div'); mh.id = 'v152mhCtx'; mh.className = 'show';
  mh.getBoundingClientRect = () => mkRect(150, 436, 232, 52); L.doc.body.appendChild(mh);
  const fl = L.doc.createElement('div'); fl.id = 'flMini'; fl.className = 'v152-fl-chip';
  fl.getBoundingClientRect = () => mkRect(300.7, 216, 77.3, 26); L.doc.body.appendChild(fl);
  const meas = L.API.measureObstacles(L.doc);
  ok('measureObstacles — 실측 rect(이름): hudTR · v152mhCtx · funChip + 원형 버튼 5칸 hudBtn(tight)', Array.isArray(meas) && meas.some(r => r.name === 'hudTR' && r.x === 307 && r.y === 22 && r.w === 73 && r.h === 112) && meas.some(r => r.name === 'v152mhCtx' && r.x === 150 && r.y === 436) && meas.some(r => r.name === 'funChip' && r.x === 300.7 && r.y === 216) && meas.filter(r => r.name === 'hudBtn' && r.tight === true).length === 5, meas.map(r => r.name));
  const choice = L.API.placeUI();
  ok('placeUI 실측 — 그리드 맨 아래 오른쪽 빈 칸 p-grid-cell · left 346px/top 100px !important · right/bottom auto · data-slot', choice && choice.id === 'p-grid-cell' && lb.style.getPropertyValue('left') === '346px' && lb.style.getPropertyValue('top') === '100px' && lb.style.getPropertyValue('right') === 'auto' && lb.style.getPropertyValue('bottom') === 'auto' && lb.getAttribute('data-slot') === 'p-grid-cell' && L.API.stats.placed === 1);
  ok('placeUI — 실측 겹침 0px² (버튼 rect 346,100,34,34 은 #hudTR bbox 안 빈 칸 · 상단 원형 5칸·mhCtx·flMini 와 0 · 토스트 162 보다 위)', (() => {
    const r = { x: 346, y: 100, w: 34, h: 34 };
    return meas.every(o => o.name === 'hudTR' ? L.API.overlapArea(r, o) === 34 * 34 : L.API.overlapArea(r, o) === 0) && r.y + r.h === 134 && 134 < 216 - 8 && 134 < 162;
  })());

  /* 펼침(9칸 · #hudTR bottom 212 · 실측 flMini 232): 그리드 맨 아래 오른쪽 칸 = (346,178) */
  fl.getBoundingClientRect = () => mkRect(300.7, 232, 77.3, 26);
  hudTRel.getBoundingClientRect = () => mkRect(307, 22, 73, 190);
  const exp = L.API.placeUI();
  ok('placeUI 실측 — 도구 펼침(#hudTR bottom 212 · 9칸) → 그리드 맨 아래 오른쪽 칸 p-grid-cell(346,178) · 겹침 0', exp && exp.id === 'p-grid-cell' && exp.rect.x === 346 && exp.rect.y === 178 && lb.style.getPropertyValue('top') === '178px' && meas.every(o => o.name === 'hudTR' ? true : L.API.overlapArea(exp.rect, o) === 0), exp);
  /* 펼침인데 그 칸이 버튼으로 차 있으면 → 아래 줄(346,217) 로 피한다(FunLoop 칩이 내려와 있으면 겹치므로 숨김) */
  const extraBtn = mkBtn('btnMenu', 'v9-iconbtn', 346, 178, 34, 34);
  const blocked = L.API.placeUI();
  ok('placeUI 실측 — 펼침 칸이 버튼으로 차 있고 FunLoop 칩(232)도 있으면 → null(겹쳐서 표시 안 함)', blocked === null && lb.classList.contains('v153-wh-noslot') === true && lb.getAttribute('data-slot') === null && L.API.stats.slotHidden === 1, blocked);
  fl.getBoundingClientRect = () => mkRect(300.7, 292, 77.3, 26);   /* 칩이 아래(토스트 밑)로 내려간 경우 */
  const below = L.API.placeUI();
  ok('placeUI 실측 — 칸이 차고 칩이 아래로 내려가 있으면 → p-below-block(346,217) 그리드 바로 아래 줄(겹침 0)', below && below.id === 'p-below-block' && below.rect.x === 346 && below.rect.y === 217 && lb.style.getPropertyValue('top') === '217px', below);
  extraBtn.remove();
  fl.getBoundingClientRect = () => mkRect(300.7, 232, 77.3, 26);
  const exp2 = L.API.placeUI();
  ok('placeUI 실측 — 칸이 비면 다시 p-grid-cell(346,178)', exp2 && exp2.id === 'p-grid-cell' && exp2.rect.y === 178 && lb.classList.contains('v153-wh-noslot') === false, exp2);
  /* 실측 장애물이 모든 슬롯을 막으면 숨김(noslot) */
  const hiddenBefore = L.API.stats.slotHidden;
  hudTRel.getBoundingClientRect = () => mkRect(0, 0, 390, 844);
  const none = L.API.placeUI();
  ok('placeUI 실측 — 모든 슬롯 막히면 null · v153-wh-noslot · slotHidden 증가(겹쳐서 표시 안 함)', none === null && lb.classList.contains('v153-wh-noslot') === true && lb.getAttribute('data-slot') === null && L.API.stats.slotHidden === hiddenBefore + 1 && lb.classList.contains('v153-wh-off') === true, { hiddenBefore, now: L.API.stats.slotHidden });
  hudTRel.getBoundingClientRect = () => mkRect(307, 22, 73, 112);
  fl.getBoundingClientRect = () => mkRect(300.7, 216, 77.3, 26);
  const back = L.API.placeUI();
  ok('placeUI 실측 — 장애물 해소 시 슬롯 복귀 · noslot 해제', back && back.id === 'p-grid-cell' && back.rect.x === 346 && back.rect.y === 100 && lb.classList.contains('v153-wh-noslot') === false && lb.getAttribute('data-slot') === 'p-grid-cell');
  L.win.close();

  /* UI 훅 — refreshHud(필드 진입·모드 전환) · updateContextLabel(#v152mhCtx.show 변화) 스로틀 재배치 */
  const U = bootWorld({ vw: 390, vh: 844, ui: { refreshHud() { U.D.__rh = (U.D.__rh || 0) + 1; }, updateContextLabel() {} } });
  ok('UI 훅 — refreshHud · updateContextLabel 래핑(__v153whHooked) · 원본 보관', U.D.UI.refreshHud.__v153whHooked === true && typeof U.D.UI.refreshHud.__v153whOrig === 'function' && U.D.UI.updateContextLabel.__v153whHooked === true && typeof U.D.UI.updateContextLabel.__v153whOrig === 'function');
  const ub = U.doc.getElementById('v153WorldBtn');
  U.doc.getElementById('hudTR').getBoundingClientRect = () => mkRect(307, 22, 73, 112);
  U.D.UI.refreshHud();
  ok('refreshHud 훅 → placeUI 실행 — data-slot p-grid-cell · left 346px · 원본 호출됨', ub.getAttribute('data-slot') === 'p-grid-cell' && ub.style.getPropertyValue('left') === '346px' && U.D.__rh === 1 && U.API.stats.placed === 1);
  const mhEl = U.doc.createElement('div'); mhEl.id = 'v152mhCtx'; mhEl.className = 'v152mhCtx show';
  mhEl.getBoundingClientRect = () => mkRect(0, 0, 390, 844); U.doc.body.appendChild(mhEl);
  U.D.UI.updateContextLabel();
  ok('updateContextLabel 훅 — #v152mhCtx.show 등장 감지 → placeUI 재배치(전 슬롯 막힘 → noslot)', ub.classList.contains('v153-wh-noslot') === true && U.API.stats.slotHidden === 1);
  U.win.close();
}

/* ================================================================ 결과 */
function finish() {
  console.log('\n==============================');
  console.log('v153 world-hub 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
  process.exit(0);
}
finish();
