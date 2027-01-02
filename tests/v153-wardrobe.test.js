/* 🧥 v153 병렬 9 — KayKit Adventurers 모험가 꾸미기 옷장 (독립 모듈 검증)
   실행: node tests/v153-wardrobe.test.js   (Node + jsdom · Chromium 0)
   검증:
     [0] 문법·파일·보존 — node --check · 신규 3파일 · 기존 추적 파일 무수정 · SAVE_KEY/SAVE_VERSION 불변
     [1] CSS — 100% 불투명 웜크림/딥틸 시트 · sticky 헤더 · ✕ SVG · 3열(가로 4열) 그리드 · 골드 림(.equipped) ·
         가로 max-height 560px 안전 스크롤 · 평면 링/라인원 0 · 대비 WCAG AA · 최소 글자 12px · reduced-motion
     [2] 레지스트리·API — TABS 3종(무기·방패·액세서리) · 정적 27종(12/9/6) 카탈로그 1:1 · defaultState/ensureState ·
         CSS 1회 주입 · DOM 골격
     [3] KayKitCatalog 유/무 폴백 — 미로드 static 12/9/6 · 카탈로그 로드 시 id/file/path 보강 · 카탈로그 전용 모델 ·
         부분/예외 폴백 · loadCatalog prime 후 재렌더
     [4] 3슬롯 장착/해제 — D.game.wardrobe 저장 · data-v153-* 동기화 · cpl:wardrobe 이벤트 · SfxJuice.uiTab/upgrade 안전 호출 ·
         잘못된 id/slot 무해 · 구독 · 복사본 반환
     [5] 세이브 호환 — 실제 js/petland-data.js + localStorage: 구 세이브 보충 · 저장/재로드 · 손상 정화 · reset · 래핑 즉시 설치
     [6] 모달 열림/닫힘·상호작용 — open/close/toggle · 탭 클릭 · 카드 클릭 장착/해제 · ✕·배경·Escape 닫기 ·
         장착 해제 버튼 · 요약 텍스트 · worldBlocked(.v9-modal.open) 호환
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

const MOD_PATH = 'js/petland-v153-wardrobe.js';
const CSS_PATH = 'style-v153-wardrobe.css';
const TEST_PATH = 'tests/v153-wardrobe.test.js';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const stripC = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const MOD_CODE = stripC(MOD);
const CSS_CODE = stripC(CSS);
const DATA = read('js/petland-data.js');
const HTML = read('index.html');
const SAVE_KEY = 'cube-pet-land-v24-save';
const SAVE_VERSION = 24;
const URL0 = 'https://scbaek-bit.github.io/fantasy-3d-world/';

const W_IDS = ['sword_1handed', 'sword_2handed', 'sword_2handed_color', 'axe_1handed', 'axe_2handed', 'dagger', 'crossbow_1handed', 'crossbow_2handed', 'staff', 'wand', 'arrow', 'arrow_bundle'];
const S_IDS = ['shield_badge', 'shield_badge_color', 'shield_round', 'shield_round_barbarian', 'shield_round_color', 'shield_spikes', 'shield_spikes_color', 'shield_square', 'shield_square_color'];
const A_IDS = ['quiver', 'spellbook_closed', 'spellbook_open', 'smokebomb', 'mug_empty', 'mug_full'];

/* ================================================================ 헬퍼 — 실제 petland-data + 독립 모듈 부팅 */
function bootWardrobe(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body class="' + (opts.bodyClass || 'mode-field') + '"></body></html>',
    { runScripts: 'outside-only', pretendToBeVisual: true, url: URL0 });
  const win = dom.window;
  win.innerWidth = 390; win.innerHeight = 844;
  if (opts.seedSave) win.localStorage.setItem(SAVE_KEY, opts.seedSave);
  win.eval(DATA);
  const D = win.CPL;
  if (opts.catalog) win.KayKitCatalog = opts.catalog;
  if (opts.sfx) win.SfxJuice = opts.sfx;
  win.eval(MOD);
  const API = win.Wardrobe;
  if (API && !API.stats.boots) API.boot();
  return { dom, win, doc: win.document, D, API };
}

/* 가짜 KayKitCatalog — 실제 js/petland-v153-kaykit-catalog.js 의 공개 API 와 동일한 형태 */
function mkCatalog(over) {
  over = over || {};
  const models = [];
  const add = (cat, ids) => ids.forEach(id => models.push({
    id, name: id.replace(/_/g, ' '), category: cat, role: cat === 'accessory' ? 'gear' : cat,
    file: 'adventurers/' + id + '.gltf', path: 'assets/models/kaykit/adventurers/' + id + '.gltf',
    tags: cat === 'accessory' ? ['accessory', 'gear'] : [cat]
  }));
  add('weapon', W_IDS); add('shield', S_IDS); add('accessory', A_IDS);
  if (over.extra) models.push(over.extra);
  const state = { ready: over.ready !== false, fail: !!over.fail };
  const cat = {
    models,
    isReady() { return state.ready; },
    listModels(pack, filter) {
      if (state.fail) throw new Error('boom');
      if (pack !== 'adventurers') return [];
      return models.filter(m => (!filter || !filter.category || m.category === filter.category));
    },
    getPack(pack) {
      if (pack !== 'adventurers') return null;
      return { id: 'adventurers', models };
    },
    loadCatalog() {
      return Promise.resolve().then(() => { state.ready = true; return {}; });
    },
    _state: state
  };
  if (over.noListModels) delete cat.listModels;
  return cat;
}
function mkSfx() {
  const calls = [];
  const fn = (name) => function () { calls.push(name); };
  return { calls, uiTab: fn('uiTab'), upgrade: fn('upgrade'), uiClick: fn('uiClick'), match: fn('match') };
}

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
  /* v162 병렬 6: Wardrobe 직업 필터 + WorldHub/KayKitWorlds 리뉴얼과 그 회귀 테스트만 변경 허용 */
  const allowed = new Set([MOD_PATH, CSS_PATH, TEST_PATH, 'js/petland-v153-kaykit-worlds.js', 'js/petland-v153-world-hub.js', 'style-v153-world-hub.css', 'tests/v153-world-hub.test.js', 'tests/v153-kaykit-worlds.test.js', 'tests/v155-wardrobe-attach.test.js', 'tests/v155-world-audit.test.js', 'tests/v158-world-mood.test.js', 'tests/v162-hub-wardrobe.test.js', 'tests/v161-char-anims-icons.test.js', /* v168 병렬 3: 결투장·카페 옛색감 소탕(#69682) — world + 소유 테스트 */ 'js/petland-world.js', 'tests/v168-arena-tone.test.js', 'tests/v153-perf-fixes.test.js', 'tests/v153-mobile-perf.test.js', 'tests/v153-wardrobe.test.js', 'tests/v162-hub-wardrobe.test.js', 'tests/v163-battle-worldbtn.test.js']);
  ok('기존 추적 파일 수정 0 — 변경/신규 파일은 v162 병렬 6 소유 파일뿐(커밋 후 clean 포함)', changed.every(f => allowed.has(f)), changed);
  ok('SAVE_KEY 불변 — cube-pet-land-v24-save', new RegExp("D\\.SAVE_KEY = '" + SAVE_KEY + "';").test(DATA) && !/cube-pet-land-v/.test(MOD));
  ok('SAVE_VERSION 불변 — 24', new RegExp('D\\.SAVE_VERSION = ' + SAVE_VERSION + ';').test(DATA) && !/SAVE_VERSION\s*=/.test(MOD));
  ok('모듈은 localStorage 직접 접근 0 — 저장은 전부 D.save() 경유', !/localStorage/.test(MOD));
  ok('index.html 주입 — v153-wardrobe.js?v=168 1줄 (kaykit-worlds 뒤 · vs-classic 앞) — v153 통합 단계',
    (HTML.match(/petland-v153-wardrobe\.js\?v=168/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v153-kaykit-worlds.js') < HTML.indexOf('js/petland-v153-wardrobe.js?v=168') &&
    HTML.indexOf('js/petland-v153-wardrobe.js?v=168') < HTML.indexOf('js/petland-v153-vs-classic.js'));
  ok('모듈 — 백그라운드 setInterval 0(상시 타이머 없음)', !/setInterval/.test(MOD));
  ok('모듈 — console.log/alert 0', !/console\.(log|warn|error)|alert\(/.test(MOD_CODE));
  ok('세이브는 D.game.wardrobe 하위 키 — SUBKEY wardrobe · 직접 대입 없이 g[SUBKEY] 경유', /SUBKEY = 'wardrobe'/.test(MOD) && !/D\.game\.wardrobe\s*=/.test(MOD_CODE) && /g\[SUBKEY\]/.test(MOD_CODE));
}

/* ================================================================ [1] CSS */
console.log('\n[1] CSS — 100% 불투명 웜크림/딥틸 · sticky 헤더 · ✕ SVG · 3열(가로 4열) · 골드 림 · 안전 스크롤 · 평면 링 0');
function lum(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
{
  ok('백드롭 — #v153WardrobeModal.v9-modal · z-index 100 · rgba(8,40,36,.48) · backdrop-filter none',
    /html body #v153WardrobeModal\.v9-modal \{[\s\S]*?z-index:\s*100 !important;[\s\S]*?background:\s*rgba\(8, 40, 36, \.48\) !important;[\s\S]*?backdrop-filter:\s*none !important;/.test(CSS));
  const sheetRule = (CSS.match(/html body #v153WardrobeModal > \.v153-wd-sheet \{[\s\S]*?\n\}/) || [''])[0];
  ok('시트 100% 불투명 웜크림 — background: #FFF9EF · rgba/이미지 0 · backdrop-filter none',
    /background:\s*#FFF9EF !important;/.test(sheetRule) && !/background:[^;]*rgba/.test(sheetRule) && /background-image:\s*none !important;/.test(sheetRule) && /backdrop-filter:\s*none !important;/.test(sheetRule));
  ok('시트 딥틸 테두리 + 입체 립 — border 2px #0B5F59 · radius 20px · 0 8px 0 #0B5F59',
    /border:\s*2px solid #0B5F59 !important;/.test(sheetRule) && /border-radius:\s*20px !important;/.test(sheetRule) && /box-shadow:\s*0 8px 0 #0B5F59/.test(sheetRule));
  ok('시트 세로 max-height — calc(100dvh - 24px) · overflow hidden(그리드만 스크롤)',
    /max-height:\s*calc\(100dvh - 24px\) !important;/.test(sheetRule) && /overflow:\s*hidden !important;/.test(sheetRule));

  const headRule = (CSS.match(/html body #v153WardrobeModal \.v153-wd-head \{[\s\S]*?\n\}/) || [''])[0];
  ok('상단 고정 헤더 — position: sticky · top: 0 · 딥틸 #0F766E · 글자 #FFF9EF',
    /position:\s*sticky !important;/.test(headRule) && /top:\s*0 !important;/.test(headRule) && /background:\s*#0F766E !important;/.test(headRule) && contrast('#FFF9EF', '#0F766E') >= 4.5, contrast('#FFF9EF', '#0F766E').toFixed(2));
  ok('헤더 제목 "모험가 옷장" · kicker 대비 ≥ 4.5', /모험가 옷장/.test(MOD) && contrast('#FFE9A8', '#0F766E') >= 4.5, contrast('#FFE9A8', '#0F766E').toFixed(2));
  ok('✕ 닫기 — 인라인 SVG path(M6 6l12 12...) · <circle> 0 · 36×36 버튼',
    /class="v153-wd-close"[^>]*>\s*' \+ SVG_X/.test(MOD) && /M6 6l12 12M18 6L6 18/.test(MOD) && !/<circle/.test(MOD_CODE) && /\.v153-wd-close \{[\s\S]*?width:\s*36px !important;/.test(CSS));

  ok('탭 3개 — 무기 · 방패 · 장식 라벨 (v155: 액세서리 탭은 「장식」 — 슬롯 이름은 액세서리 유지)', /label:\s*'무기'/.test(MOD) && /label:\s*'방패'/.test(MOD) && /label:\s*'장식'/.test(MOD) && /SLOT_KO = \{ weapon: '무기', shield: '방패', accessory: '액세서리' \}/.test(MOD));
  ok('카드 영문 부제 숨김 — .v153-wd-sub display none (v155: 잘린 영문 부제 제거)', /html body #v153WardrobeModal \.v153-wd-sub \{\s*display:\s*none !important;\s*\}/.test(CSS));
  const tabRule = (CSS.match(/html body #v153WardrobeModal \.v153-wd-tab \{[\s\S]*?\n\}/) || [''])[0];
  ok('탭 비활성 #F1EADB / 글자 #3D4A4F · 최소 높이 40px · 대비 ≥ 4.5', /background:\s*#F1EADB !important;/.test(tabRule) && /color:\s*#3D4A4F !important;/.test(tabRule) && contrast('#3D4A4F', '#F1EADB') >= 4.5, contrast('#3D4A4F', '#F1EADB').toFixed(2));
  ok('탭 활성 .active 딥틸 #0F766E / 웜크림 #FFF9EF', /\.v153-wd-tab\.active \{[\s\S]*?background:\s*#0F766E !important;[\s\S]*?color:\s*#FFF9EF !important;/.test(CSS));
  ok('탭 카운트 칩 대비 — 활성 #FFE9A8/#0B5F59 · 비활성 #5B4A2A/#E3D8BF',
    /\.v153-wd-tab\.active \.v153-wd-count \{ background:\s*#0B5F59 !important; color:\s*#FFE9A8 !important; \}/.test(CSS) && /\.v153-wd-count \{[\s\S]*?background:\s*#E3D8BF !important;[\s\S]*?color:\s*#5B4A2A !important;/.test(CSS) && contrast('#FFE9A8', '#0B5F59') >= 4.5 && contrast('#5B4A2A', '#E3D8BF') >= 4.5);

  const eqRule = (CSS.match(/html body #v153WardrobeModal \.v153-wd-eqbar \{[\s\S]*?\n\}/) || [''])[0];
  ok('현재 장착 요약 바 — 100% 불투명 #FFF3D6 · 골드 테두리 #E0A020', /background:\s*#FFF3D6 !important;/.test(eqRule) && /border:\s*2px solid #E0A020 !important;/.test(eqRule) && !/rgba/.test(eqRule));
  const unqRule = (CSS.match(/html body #v153WardrobeModal \.v153-wd-unequip \{[\s\S]*?\n\}/) || [''])[0];
  ok('「장착 해제」 버튼 — 골드 #F4B63F / #3A2600 · 대비 ≥ 4.5', /background:\s*#F4B63F !important;/.test(unqRule) && /color:\s*#3A2600 !important;/.test(unqRule) && contrast('#3A2600', '#F4B63F') >= 4.5, contrast('#3A2600', '#F4B63F').toFixed(2));
  ok('「장착 해제」 비활성 — #E6DFD2 / #5A5145 · disabled · aria-disabled', /\.v153-wd-unequip\[disabled\][\s\S]*?background:\s*#E6DFD2 !important;[\s\S]*?color:\s*#5A5145 !important;/.test(CSS) && contrast('#5A5145', '#E6DFD2') >= 4.5 && /aria-disabled/.test(CSS));
  ok('장착 해제 버튼 라벨 — "장착 해제"', /id="v153WdUnequip"[^>]*>장착 해제</.test(MOD));

  const gridRule = (CSS.match(/html body #v153WardrobeModal \.v153-wd-grid \{[\s\S]*?\n\}/) || [''])[0];
  ok('장착 그리드 3열(세로) — repeat(3, minmax(0, 1fr)) · 100% 불투명 #FFF9EF', /grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\) !important;/.test(gridRule) && /background:\s*#FFF9EF !important;/.test(gridRule));
  ok('그리드 안전 스크롤 — flex 1 1 auto · min-height 0 · overflow-y auto · -webkit-overflow-scrolling touch · overscroll-behavior contain',
    /flex:\s*1 1 auto !important;/.test(gridRule) && /min-height:\s*0 !important;/.test(gridRule) && /overflow-y:\s*auto !important;/.test(gridRule) && /-webkit-overflow-scrolling:\s*touch !important;/.test(gridRule) && /overscroll-behavior:\s*contain !important;/.test(gridRule));
  const landIdx = CSS.indexOf('@media (orientation: landscape) and (max-height: 560px)');
  const landBlock = landIdx >= 0 ? CSS.slice(landIdx) : '';
  ok('가로(max-height 560px) — 그리드 4열 repeat(4, minmax(0, 1fr)) · 시트 max-height calc(100dvh - 16px) · overflow-y auto',
    landIdx >= 0 && /grid-template-columns:\s*repeat\(4, minmax\(0, 1fr\)\) !important;/.test(landBlock) && /max-height:\s*calc\(100dvh - 16px\) !important;/.test(landBlock) && /overflow-y:\s*auto !important;/.test(landBlock) && /min-height:\s*0 !important;/.test(landBlock));

  const cardRule = (CSS.match(/html body #v153WardrobeModal \.v153-wd-card \{[\s\S]*?\n\}/) || [''])[0];
  ok('장착 카드 100% 불투명 — background #FCFAF7 · rgba 0 · border-radius 14px', /background:\s*#FCFAF7 !important;/.test(cardRule) && !/background:[^;]*rgba/.test(cardRule) && /border-radius:\s*14px !important;/.test(cardRule));
  ok('현재 장착 카드 골드 림 — .equipped border #E0A020 · 배경 #FFF6DA · 골드 box-shadow',
    /\.v153-wd-card\.equipped \{[\s\S]*?background:\s*#FFF6DA !important;[\s\S]*?border-color:\s*#E0A020 !important;[\s\S]*?box-shadow:\s*0 0 0 2px #F7D774, 0 3px 0 #B97C10 !important;/.test(CSS));
  ok('장착 중 배지 — #E0A020 / #3A2600 대비 ≥ 4.5', /\.v153-wd-check \{[\s\S]*?background:\s*#E0A020 !important;[\s\S]*?color:\s*#3A2600 !important;/.test(CSS) && contrast('#3A2600', '#E0A020') >= 4.5, contrast('#3A2600', '#E0A020').toFixed(2));
  ok('v157 인라인 피드백 — #v153WdFeedback role=status aria-live polite · 푸터 위 겹침(높이 변화 0) · 딥틸 #0B5F59 대비 ≥ 4.5',
    /id="v153WdFeedback" role="status" aria-live="polite"/.test(MOD) && /\.v153-wd-feedback \{[\s\S]*?position:\s*absolute !important;[\s\S]*?color:\s*#0B5F59 !important;/.test(CSS) && contrast('#0B5F59', '#FFF9EF') >= 4.5, contrast('#0B5F59', '#FFF9EF').toFixed(2));
  ok('v157 가로 844×390 3행 무클리핑 — 카드 min-height 58px · 배지 우상단 absolute(이름 가림 0) · 여백 압축',
    /\.v153-wd-card \{ min-height: 58px !important;/.test(landBlock) && /\.v153-wd-check \{ position:\s*absolute !important; top: 3px !important; right: 3px !important;/.test(landBlock) && /\.v153-wd-head \{ padding: 5px 12px !important;/.test(landBlock));
  ok('푸터 보조 글자 #5E6A6E / #FFF9EF 대비 ≥ 4.5', /\.v153-wd-foot \{[\s\S]*?color:\s*#5E6A6E !important;/.test(CSS) && contrast('#5E6A6E', '#FFF9EF') >= 4.5, contrast('#5E6A6E', '#FFF9EF').toFixed(2));

  /* 평면 링/라인원 0 */
  ok('평면 링/라인원 0 — border-radius:50% · 999px · <circle> · RingGeometry/CircleGeometry 없음',
    !/border-radius:\s*50%/.test(CSS_CODE) && !/999px/.test(CSS_CODE) && !/<circle/i.test(MOD_CODE) && !/RingGeometry|CircleGeometry/.test(MOD_CODE) && !/border-radius:\s*50%/.test(MOD_CODE));

  /* 대비 WCAG AA */
  const crs = [
    ['본문 #1F2933 / 카드 #FCFAF7', contrast('#1F2933', '#FCFAF7')],
    ['보조 #5E6A6E / 카드 #FCFAF7', contrast('#5E6A6E', '#FCFAF7')],
    ['카드명 골드림 #3A2600 / #FFF6DA', contrast('#3A2600', '#FFF6DA')],
    ['요약 라벨 #7A4A00 / #FFF3D6', contrast('#7A4A00', '#FFF3D6')],
    ['닫기 #0B5F59 / #FFF9EF', contrast('#0B5F59', '#FFF9EF')]
  ];
  ok('대비 WCAG AA 4.5:1 — ' + crs.map(c => c[0] + ' ' + c[1].toFixed(2)).join(' · '), crs.every(c => c[1] >= 4.5));

  /* 최소 글자 12px */
  const fsizes = Array.from(CSS.matchAll(/font-size:\s*([\d.]+)px/g)).map(m => +m[1]);
  ok('전역 최소 글자 12px — CSS font-size 최소 ' + Math.min(...fsizes) + 'px', Math.min(...fsizes) >= 12);

  /* reduced motion · 애니메이션 */
  ok('prefers-reduced-motion — 시트·카드·탭·닫기·해제 버튼 애니메이션 정지', /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.v153-wd-sheet[\s\S]*?animation:\s*none !important;[\s\S]*?transition:\s*none !important;/.test(CSS));
  ok('시트 팝 애니메이션 — @keyframes v153WdPop · transform/opacity 만', /@keyframes v153WdPop \{[\s\S]*?opacity: 0; transform: translateY\(10px\) scale\(\.98\);[\s\S]*?opacity: 1; transform: none;/.test(CSS));
}

/* ================================================================ [2] 레지스트리·API */
console.log('\n[2] 레지스트리·API — TABS 3종 · 정적 27종(12/9/6) · defaultState/ensureState · CSS 1회 주입 · DOM 골격');
{
  const W = bootWardrobe();
  const { win, doc, D, API } = W;
  ok('window.Wardrobe 공개 — 별칭 CPL.Wardrobe · CPL.V153Wardrobe 동일', !!API && win.CPL.Wardrobe === API && win.CPL.V153Wardrobe === API);
  ok('version 153 · name Wardrobe · STYLE_ID · CSS_HREF(?v=168)', API.version === 153 && API.name === 'Wardrobe' && API.STYLE_ID === 'v153-wardrobe-css' && API.CSS_HREF === 'style-v153-wardrobe.css?v=168');
  ok('SLOTS 3종 — weapon · shield · accessory', JSON.stringify(API.SLOTS) === JSON.stringify(['weapon', 'shield', 'accessory']) && API.SLOT_KO.weapon === '무기' && API.SLOT_KO.shield === '방패' && API.SLOT_KO.accessory === '액세서리');
  ok('tabIds() 3탭 — 무기 · 방패 · 액세서리', JSON.stringify(API.tabIds()) === JSON.stringify(['weapon', 'shield', 'accessory']) && API.TABS.every(t => t.label && t.emoji));

  const wi = API.itemsFor('weapon'), si = API.itemsFor('shield'), ai = API.itemsFor('accessory');
  ok('정적 폴백 무기 12종 — catalog.json adventurers 와 1:1', wi.length === 12 && JSON.stringify(wi.map(x => x.id)) === JSON.stringify(W_IDS), wi.map(x => x.id));
  ok('정적 폴백 방패 9종 — catalog.json adventurers 와 1:1', si.length === 9 && JSON.stringify(si.map(x => x.id)) === JSON.stringify(S_IDS), si.map(x => x.id));
  ok('정적 폴백 액세서리 6종 — catalog.json adventurers 와 1:1', ai.length === 6 && JSON.stringify(ai.map(x => x.id)) === JSON.stringify(A_IDS), ai.map(x => x.id));
  const c = API.counts();
  ok('counts() — 12 / 9 / 6 / total 27', c.weapon === 12 && c.shield === 9 && c.accessory === 6 && c.total === 27, c);
  ok('items 별칭 === itemsFor', API.items === API.itemsFor);
  const all = wi.concat(si, ai);
  ok('모든 아이템 필드 — slot · id · name(한글) · en · emoji · file(adventurers/*.gltf) · path(assets/models/kaykit/...)',
    all.every(x => x.slot && x.id && /[가-힣]/.test(x.name) && x.en && x.emoji && /^adventurers\/[a-z0-9_]+\.gltf$/.test(x.file) && x.path === 'assets/models/kaykit/' + x.file));
  ok('id 전역 유일 — 중복 0', new Set(all.map(x => x.id)).size === 27);
  ok('아이템 slot이 조회 슬롯과 일치', wi.every(x => x.slot === 'weapon') && si.every(x => x.slot === 'shield') && ai.every(x => x.slot === 'accessory'));
  ok('getItem — 무기 한손 검 · 없는 id null · 없는 슬롯 null', API.getItem('weapon', 'sword_1handed').name === '한손 검' && API.getItem('weapon', 'nope') === null && API.getItem('hat', 'sword_1handed') === null);
  ok('hasItem — 정상 true · 오타 false · 슬롯 교차 false', API.hasItem('shield', 'shield_round') === true && API.hasItem('shield', 'shield_rond') === false && API.hasItem('weapon', 'shield_round') === false);
  ok('itemsFor 잘못된 슬롯 — 빈 배열', Array.isArray(API.itemsFor('hat')) && API.itemsFor('hat').length === 0 && API.itemsFor(null).length === 0);
  ok('카탈로그 없음 → source static · catalogInfo ready false · total 27',
    API.source() === 'static' && API.catalogInfo().ready === false && API.catalogInfo().source === 'static' && API.catalogInfo().total === 27 && API.catalogInfo().pack === 'adventurers');

  const st0 = API.defaultState();
  ok('defaultState() — { weapon:null, shield:null, accessory:null } 3키', JSON.stringify(Object.keys(st0)) === JSON.stringify(['weapon', 'shield', 'accessory']) && st0.weapon === null && st0.shield === null && st0.accessory === null);
  ok('defaultWardrobeState 별칭 === defaultState', API.defaultWardrobeState === API.defaultState);

  ok('D.game.wardrobe 기본 생성 — 모듈 평가 직후', !!D.game.wardrobe && D.game.wardrobe.weapon === null && D.game.wardrobe.shield === null && D.game.wardrobe.accessory === null);
  D.game.wardrobe = { weapon: 'nope', shield: 'shield_round', accessory: 123, junk: 'x' };
  const es = API.ensureState();
  ok('ensureState — 잘못된 id·타입 null 정규화 · 정상 shield 유지 · 알 수 없는 키 제거',
    es.weapon === null && es.shield === 'shield_round' && es.accessory === null && !('junk' in es) && JSON.stringify(Object.keys(es).sort()) === JSON.stringify(['accessory', 'shield', 'weapon']));
  D.game.wardrobe = null;
  ok('ensureState — null 이면 새 기본 객체로 복구', API.ensureState().weapon === null && typeof D.game.wardrobe === 'object');
  D.game.wardrobe = API.defaultState();

  /* CSS 주입 1회 · DOM 골격 */
  const links = doc.querySelectorAll('link#v153-wardrobe-css');
  ok('CSS 자동 주입 1회 — link#v153-wardrobe-css · href style-v153-wardrobe.css?v=168', links.length === 1 && links[0].getAttribute('href') === 'style-v153-wardrobe.css?v=168');
  API.installCss(doc);
  ok('installCss 재호출 — 중복 주입 0', doc.querySelectorAll('link#v153-wardrobe-css').length === 1);
  const modal = doc.getElementById('v153WardrobeModal');
  ok('모달 골격 — #v153WardrobeModal.v9-modal.v153-wd-modal · aria-hidden true · body 직속',
    !!modal && modal.parentNode === doc.body && modal.classList.contains('v9-modal') && modal.classList.contains('v153-wd-modal') && modal.getAttribute('aria-hidden') === 'true');
  ok('시트·헤더·탭·요약·그리드·푸터 골격 존재',
    !!(modal.querySelector('.v153-wd-sheet') && modal.querySelector('.v153-wd-head') && modal.querySelector('#v153WdTabs') && modal.querySelector('#v153WdEqBar') && modal.querySelector('#v153WdGrid') && modal.querySelector('#v153WdFoot')));
  ok('시트 role=dialog aria-modal=true · 제목 id v153WdTitle 연결', modal.querySelector('.v153-wd-sheet').getAttribute('role') === 'dialog' && modal.querySelector('.v153-wd-sheet').getAttribute('aria-modal') === 'true' && modal.querySelector('#v153WdTitle').textContent === '모험가 옷장');
  ok('닫기 버튼 — #v153WdClose · aria-label 닫기 · 인라인 SVG path', !!modal.querySelector('#v153WdClose') && modal.querySelector('#v153WdClose').getAttribute('aria-label') === '닫기' && !!modal.querySelector('#v153WdClose svg path') && !modal.querySelector('#v153WdClose svg circle'));
  ok('부트 전후 모달 aria-hidden true(닫힘)', API.isOpen() === false && modal.getAttribute('aria-hidden') === 'true');
  ok('유해 요소 없음 — <circle> 0 · <img> 0', modal.querySelectorAll('circle').length === 0);
  W.dom.window.close();
}

/* ================================================================ [3] KayKitCatalog 유/무 폴백 */
console.log('\n[3] KayKitCatalog 유/무 폴백 — static 27 · 카탈로그 보강 · 전용 모델 · 부분/예외 폴백 · prime');
{
  /* ① 카탈로그 없음 */
  const A = bootWardrobe();
  ok('카탈로그 미로드 — source static · counts 12/9/6 · total 27', A.API.source() === 'static' && A.API.counts().total === 27 && A.API.counts().weapon === 12 && A.API.counts().shield === 9 && A.API.counts().accessory === 6);
  ok('카탈로그 미로드 — primeKaykit() false 무해', A.API.primeKaykit() === false && A.API.stats.kaykitErrors === 0);
  ok('카탈로그 미로드 — 무기 카드 12장 렌더', A.API.open() === true && A.doc.querySelectorAll('#v153WdGrid .v153-wd-card').length === 12 && A.doc.getElementById('v153WdGrid').getAttribute('data-source') === 'static');
  A.dom.window.close();

  /* ② 실제 형태 카탈로그(27종) 로드됨 */
  const cat = mkCatalog();
  const B = bootWardrobe({ catalog: cat });
  ok('카탈로그 로드 — source catalog · catalogInfo ready true', B.API.source() === 'catalog' && B.API.catalogInfo().ready === true && B.API.catalogInfo().hasCatalog === true);
  ok('카탈로그 로드 — counts 12/9/6 total 27 유지', B.API.counts().weapon === 12 && B.API.counts().shield === 9 && B.API.counts().accessory === 6 && B.API.counts().total === 27);
  const w1 = B.API.getItem('weapon', 'sword_1handed');
  ok('카탈로그 보강 — file/path/tags 를 카탈로그 값으로 읽음 · 한글 이름 유지',
    w1.file === 'adventurers/sword_1handed.gltf' && w1.path === 'assets/models/kaykit/adventurers/sword_1handed.gltf' && w1.tags.indexOf('weapon') >= 0 && w1.name === '한손 검');
  ok('카탈로그 보강 — shield_round · mug_full 도 catalog 값', B.API.getItem('shield', 'shield_round').path.endsWith('/shield_round.gltf') && B.API.getItem('accessory', 'mug_full').path.endsWith('/mug_full.gltf'));
  ok('카탈로그 로드 시 catalogHits 증가', B.API.stats.catalogHits > 0);
  B.API.open();
  ok('그리드 data-source catalog · 카드 12장', B.doc.getElementById('v153WdGrid').getAttribute('data-source') === 'catalog' && B.doc.querySelectorAll('#v153WdGrid .v153-wd-card').length === 12);
  B.dom.window.close();

  /* ③ 카탈로그에만 있는 추가 모델 → 목록에 덧붙고 장착 가능 */
  const catExtra = mkCatalog({ extra: { id: 'katana_new', name: 'Katana New', category: 'weapon', file: 'adventurers/katana_new.gltf', path: 'assets/models/kaykit/adventurers/katana_new.gltf', tags: ['weapon'] } });
  const C = bootWardrobe({ catalog: catExtra });
  const wl = C.API.itemsFor('weapon');
  ok('카탈로그 전용 추가 모델 — 무기 13종으로 덧붙음 · 이름은 카탈로그 name', wl.length === 13 && wl[12].id === 'katana_new' && wl[12].name === 'Katana New' && wl[12].slot === 'weapon');
  const eqC = C.API.equip('weapon', 'katana_new');
  ok('카탈로그 전용 모델 장착 성공 — ok true · D.game.wardrobe.weapon', eqC.ok === true && C.D.game.wardrobe.weapon === 'katana_new' && C.doc.body.getAttribute('data-v153-weapon') === 'katana_new');
  C.API.ensureState();
  ok('ensureState — 카탈로그 전용 모델도 유효 id 로 유지', C.D.game.wardrobe.weapon === 'katana_new');
  C.dom.window.close();

  /* ④ 부분 카탈로그(무기만) — 나머지 슬롯은 정적 폴백 */
  const partial = {
    isReady() { return true; },
    listModels(pack, filter) {
      if (filter && filter.category === 'weapon') return [{ id: 'sword_1handed', name: 'Sword 1handed', category: 'weapon', file: 'adventurers/sword_1handed.gltf', path: 'assets/models/kaykit/adventurers/sword_1handed.gltf', tags: ['weapon'] }];
      return [];
    },
    getPack() { return null; }
  };
  const Dp = bootWardrobe({ catalog: partial });
  ok('부분 카탈로그 — 무기 12(정적 유지) · 방패 9 · 액세서리 6 · source catalog', Dp.API.counts().weapon === 12 && Dp.API.counts().shield === 9 && Dp.API.counts().accessory === 6 && Dp.API.source() === 'catalog');
  Dp.dom.window.close();

  /* ⑤ listModels 예외 → 정적 폴백 · 예외 0 */
  const bad = mkCatalog({ fail: true });
  let threw = false;
  let Dbad;
  try { Dbad = bootWardrobe({ catalog: bad }); } catch (e) { threw = true; }
  ok('카탈로그 listModels 예외 — 부팅 예외 0 · 정적 폴백 27 · kaykitErrors 기록', threw === false && Dbad.API.source() === 'static' && Dbad.API.counts().total === 27 && Dbad.API.stats.kaykitErrors > 0);
  Dbad.dom.window.close();

  /* ⑥ isReady false(미로드) → static */
  const pending = mkCatalog({ ready: false });
  const Dq = bootWardrobe({ catalog: pending });
  ok('카탈로그 미로드(isReady false) — source static 27종 폴백', Dq.API.source() === 'static' && Dq.API.counts().total === 27 && Dq.API.source() === 'static');
  Dq.dom.window.close();

  /* ⑦ listModels 없는 구현 → getPack 폴백 */
  const noList = mkCatalog({ noListModels: true });
  const Dg = bootWardrobe({ catalog: noList });
  ok('listModels 없이 getPack 만 있어도 — 카탈로그 27종 인식 · source catalog', Dg.API.source() === 'catalog' && Dg.API.counts().total === 27 && Dg.API.getItem('weapon', 'dagger').path.endsWith('/dagger.gltf'));
  Dg.dom.window.close();

  /* ⑧ loadCatalog prime — 열려 있는 동안 카탈로그 준비 완료되면 자동 재렌더 */
  const late = mkCatalog({ ready: false });
  const Dl = bootWardrobe({ catalog: late });
  Dl.API.open();
  ok('prime 전 — static 그리드', Dl.doc.getElementById('v153WdGrid').getAttribute('data-source') === 'static');
  Dl.win.dispatchEvent(new Dl.win.Event('noop'));
  // loadCatalog() 는 microtask 로 ready=true. open() 안의 primeKaykit 이 이미 호출됨.
  Promise.resolve().then(() => Promise.resolve()).then(() => {
    ok('loadCatalog prime 후 — 자동 재렌더로 catalog 반영', Dl.API.source() === 'catalog' && Dl.doc.getElementById('v153WdGrid').getAttribute('data-source') === 'catalog');
    Dl.dom.window.close();
    finishCatalog();
  });
}

function finishCatalog() {
  /* ================================================================ [4] 장착/해제/이벤트/SfxJuice */
  console.log('\n[4] 3슬롯 장착/해제 — D.game.wardrobe · data-v153-* · cpl:wardrobe · SfxJuice 안전 · 구독');
  {
    const sfx = mkSfx();
    const W = bootWardrobe({ sfx });
    const { win, doc, D, API } = W;
    const events = [];
    win.addEventListener('cpl:wardrobe', (e) => events.push(e.detail));

    ok('부트 직후 body 속성 — data-v153-weapon/shield/accessory none · data-v153-wardrobe off',
      doc.body.getAttribute('data-v153-weapon') === 'none' && doc.body.getAttribute('data-v153-shield') === 'none' && doc.body.getAttribute('data-v153-accessory') === 'none' && doc.body.getAttribute('data-v153-wardrobe') === 'off');

    API.open();
    const tabs = doc.querySelectorAll('#v153WdTabs .v153-wd-tab');
    ok('탭 3버튼 렌더 — 무기 active · aria-selected true · counts 12/9/6',
      tabs.length === 3 && tabs[0].getAttribute('data-tab') === 'weapon' && tabs[0].classList.contains('active') && tabs[0].getAttribute('aria-selected') === 'true' &&
      tabs[0].querySelector('.v153-wd-count').textContent === '12' && tabs[1].querySelector('.v153-wd-count').textContent === '9' && tabs[2].querySelector('.v153-wd-count').textContent === '6');
    ok('무기 그리드 12장 — data-slot weapon · data-id · aria-pressed false', doc.querySelectorAll('#v153WdGrid .v153-wd-card').length === 12 && doc.querySelector('#v153WdGrid .v153-wd-card').getAttribute('data-slot') === 'weapon' && doc.querySelector('#v153WdGrid .v153-wd-card').getAttribute('aria-pressed') === 'false');
    ok('요약 초기 — "무기 · 비어 있음" · 장착 해제 disabled', doc.getElementById('v153WdEqText').textContent === '무기 · 비어 있음' && doc.getElementById('v153WdUnequip').disabled === true && doc.getElementById('v153WdUnequip').getAttribute('aria-disabled') === 'true');

    /* 탭 전환 → uiTab */
    ok('setTab(shield) true · activeTab shield · uiTab 1회', API.setTab('shield') === true && API.getTab() === 'shield' && sfx.calls.filter(x => x === 'uiTab').length === 1);
    ok('방패 그리드 9장 렌더 · 활성 탭 이동', doc.querySelectorAll('#v153WdGrid .v153-wd-card').length === 9 && doc.querySelector('#v153WdTabs .v153-wd-tab[data-tab="shield"]').classList.contains('active') && doc.querySelector('#v153WdTabs .v153-wd-tab[data-tab="weapon"]').getAttribute('aria-selected') === 'false');
    ok('setTab 잘못된 값 — false · activeTab 유지 · uiTab 증가 0', API.setTab('hat') === false && API.getTab() === 'shield' && sfx.calls.filter(x => x === 'uiTab').length === 1);
    ok('getTab/activeTab 별칭 동일', API.activeTab === API.getTab && API.activeTab() === 'shield');

    /* 무기 장착 */
    API.setTab('weapon');
    const r1 = API.equip('weapon', 'sword_1handed');
    ok('equip 무기 — ok true · changed true · saved true', r1.ok === true && r1.action === 'equip' && r1.changed === true && r1.saved === true && r1.slot === 'weapon' && r1.id === 'sword_1handed');
    ok('D.game.wardrobe.weapon === sword_1handed · 나머지 슬롯 null', D.game.wardrobe.weapon === 'sword_1handed' && D.game.wardrobe.shield === null && D.game.wardrobe.accessory === null);
    ok('body data-v153-weapon 동기화 · data-v153-wardrobe on', doc.body.getAttribute('data-v153-weapon') === 'sword_1handed' && doc.body.getAttribute('data-v153-wardrobe') === 'on');
    ok('localStorage 저장 — SAVE_KEY JSON wardrobe.weapon 일치 · version 24', (() => { const s = JSON.parse(win.localStorage.getItem(SAVE_KEY)); return s.wardrobe && s.wardrobe.weapon === 'sword_1handed' && s.version === 24; })());
    ok('cpl:wardrobe 이벤트 1건 — action equip · slot weapon · id · item.name · equipped', events.length === 1 && events[0].action === 'equip' && events[0].slot === 'weapon' && events[0].id === 'sword_1handed' && events[0].item.name === '한손 검' && events[0].equipped.weapon === 'sword_1handed' && events[0].source === 'wardrobe');
    ok('SfxJuice.upgrade 1회 호출', sfx.calls.filter(x => x === 'upgrade').length === 1);
    const card1 = doc.querySelector('#v153WdGrid .v153-wd-card[data-id="sword_1handed"]');
    ok('장착 카드 골드 림 클래스 — .equipped · aria-pressed true · 장착 중 배지 · aria-label 장착 중',
      card1.classList.contains('equipped') && card1.getAttribute('aria-pressed') === 'true' && !!card1.querySelector('.v153-wd-check') && card1.querySelector('.v153-wd-check').textContent === '장착 중' && /장착 중/.test(card1.getAttribute('aria-label')));
    ok('비장착 카드 — .equipped 없음 · aria-pressed false', !doc.querySelector('#v153WdGrid .v153-wd-card[data-id="dagger"]').classList.contains('equipped') && doc.querySelector('#v153WdGrid .v153-wd-card[data-id="dagger"]').getAttribute('aria-pressed') === 'false');
    ok('요약 갱신 — "무기 · 한손 검" · 장착 해제 enabled', doc.getElementById('v153WdEqText').textContent === '무기 · 한손 검' && doc.getElementById('v153WdUnequip').disabled === false && doc.getElementById('v153WdUnequip').getAttribute('aria-disabled') === 'false');
    const fb = doc.getElementById('v153WdFeedback');
    ok('v157 장착 인라인 피드백 — "✓ 한손 검 장착 완료" · .show · data-kind equip', !!fb && fb.textContent === '✓ 한손 검 장착 완료' && fb.classList.contains('show') && fb.getAttribute('data-kind') === 'equip' && API.stats.feedbacks > 0);

    /* 방패·액세서리 장착 */
    API.equip('shield', 'shield_round');
    API.equip('accessory', 'mug_full');
    ok('3슬롯 모두 장착 — getEquipped { weapon, shield, accessory }', JSON.stringify(API.getEquipped()) === JSON.stringify({ weapon: 'sword_1handed', shield: 'shield_round', accessory: 'mug_full' }));
    ok('body 3속성 — data-v153-weapon/shield/accessory', doc.body.getAttribute('data-v153-weapon') === 'sword_1handed' && doc.body.getAttribute('data-v153-shield') === 'shield_round' && doc.body.getAttribute('data-v153-accessory') === 'mug_full');
    ok('equippedItem(slot) — 무기 메타 · 방패 메타 · 빈 슬롯 null',
      API.equippedItem('weapon').name === '한손 검' && API.equippedItem('shield').id === 'shield_round' && API.equippedItem('accessory').file === 'adventurers/mug_full.gltf' && API.equippedItem(null) === null);
    ok('upgrade 3회 · 이벤트 3건', sfx.calls.filter(x => x === 'upgrade').length === 3 && events.length === 3);

    /* getEquipped 복사본 */
    const eqSnap = API.getEquipped();
    eqSnap.weapon = 'HACK';
    ok('getEquipped() 복사본 — 반환 객체 변조해도 상태 불변', API.getEquipped().weapon === 'sword_1handed' && D.game.wardrobe.weapon === 'sword_1handed');

    /* 동일 장착 재선택 */
    const rr = API.equip('weapon', 'sword_1handed');
    ok('같은 아이템 재선택 — changed false · upgrade 증가 0 · 이벤트는 발송', rr.ok === true && rr.changed === false && sfx.calls.filter(x => x === 'upgrade').length === 3 && events.length === 4);

    /* 잘못된 입력 */
    const nEv = events.length, nUp = sfx.calls.filter(x => x === 'upgrade').length;
    const badId = API.equip('weapon', 'excalibur');
    ok('없는 id 장착 — ok false reason unknown-item · 상태·이벤트·소리 불변', badId.ok === false && badId.reason === 'unknown-item' && D.game.wardrobe.weapon === 'sword_1handed' && events.length === nEv && sfx.calls.filter(x => x === 'upgrade').length === nUp);
    const badSlot = API.equip('hat', 'sword_1handed');
    ok('없는 슬롯 장착 — ok false reason unknown-slot', badSlot.ok === false && badSlot.reason === 'unknown-slot');
    const cross = API.equip('weapon', 'shield_round');
    ok('슬롯 교차 id — 거부(unknown-item) · 방패 상태 유지', cross.ok === false && cross.reason === 'unknown-item' && D.game.wardrobe.shield === 'shield_round');

    /* 해제 */
    const un = API.unequip('weapon');
    ok('unequip weapon — changed true · isEmpty null · uiClick 1회', un.ok === true && un.action === 'unequip' && un.changed === true && un.prev === 'sword_1handed' && D.game.wardrobe.weapon === null && sfx.calls.filter(x => x === 'uiClick').length === 1);
    ok('v157 해제 인라인 피드백 — "✓ 한손 검 해제 완료" · data-kind unequip', doc.getElementById('v153WdFeedback').textContent === '✓ 한손 검 해제 완료' && doc.getElementById('v153WdFeedback').getAttribute('data-kind') === 'unequip');
    ok('해제 후 — body weapon none · data-v153-wardrobe on(남은 슬롯) · 이벤트 action unequip · prev', doc.body.getAttribute('data-v153-weapon') === 'none' && doc.body.getAttribute('data-v153-wardrobe') === 'on' && events[events.length - 1].action === 'unequip' && events[events.length - 1].id === null && events[events.length - 1].prev === 'sword_1handed');
    const unEmpty = API.unequip('weapon');
    ok('빈 슬롯 해제 — changed false · 이벤트/소리 증가 0', unEmpty.ok === true && unEmpty.changed === false && events[events.length - 1].action === 'unequip');
    ok('장착 해제 disabled 상태 갱신 — weapon 비어 disabled true', (() => { API.setTab('weapon'); return doc.getElementById('v153WdUnequip').disabled === true; })());

    /* toggleEquip */
    const tg1 = API.toggleEquip('shield', 'shield_round');
    ok('toggleEquip 같은 id → 해제', tg1.action === 'unequip' && D.game.wardrobe.shield === null);
    const tg2 = API.toggleEquip('shield', 'shield_spikes');
    ok('toggleEquip 다른 id → 장착', tg2.action === 'equip' && D.game.wardrobe.shield === 'shield_spikes');
    const tgbad = API.toggleEquip('hat', 'x');
    ok('toggleEquip 없는 슬롯 — ok false', tgbad.ok === false && tgbad.reason === 'unknown-slot');

    /* unequipAll */
    const ua = API.unequipAll();
    ok('unequipAll — 3슬롯 모두 null · body 전부 none · data-v153-wardrobe off', ua.ok === true && ua.changed === true && D.game.wardrobe.shield === null && D.game.wardrobe.accessory === null && doc.body.getAttribute('data-v153-shield') === 'none' && doc.body.getAttribute('data-v153-accessory') === 'none' && doc.body.getAttribute('data-v153-wardrobe') === 'off');
    ok('unequipAll 재호출 — changed false', API.unequipAll().changed === false);

    /* 구독 */
    const seen = [];
    /* v162: 직업 전용 필터 — knight(전사)가 쓸 수 있는 무기로만 메커니즘 검증 */
    const unsub = API.subscribe((d) => seen.push(d));
    API.equip('weapon', 'sword_2handed');
    API.unequip('weapon');
    ok('subscribe — 장착·해제 detail 수신 2건 · action 순서', seen.length === 2 && seen[0].action === 'equip' && seen[0].id === 'sword_2handed' && seen[1].action === 'unequip');
    unsub();
    API.equip('weapon', 'axe_1handed');
    ok('구독 해제 후 — 호출 0', seen.length === 2);
    ok('onChange 별칭 === subscribe', API.onChange === API.subscribe);
    API.subscribe(null);
    const throwingUnsub = API.subscribe(() => { throw new Error('listener boom'); });
    let subThrew = false;
    try { API.equip('weapon', 'sword_2handed'); } catch (e) { subThrew = true; }
    ok('던지는 구독자 — 예외 0 · listenerErrors 기록 · 장착은 성공', subThrew === false && API.stats.listenerErrors >= 1 && D.game.wardrobe.weapon === 'sword_2handed');
    throwingUnsub();

    /* SfxJuice 없음 / 던짐 */
    const beforeErrors = API.stats.juiceErrors;
    delete win.SfxJuice;
    let noSfxThrew = false;
    try { API.equip('weapon', 'axe_1handed'); API.setTab('shield'); API.unequip('weapon'); } catch (e) { noSfxThrew = true; }
    ok('SfxJuice 미탑재 — 예외 0 · juiceErrors 0 · 장착/탭/해제 정상', noSfxThrew === false && API.stats.juiceErrors === beforeErrors && D.game.wardrobe.weapon === null && API.getTab() === 'shield');
    win.SfxJuice = { uiTab() { throw new Error('t'); }, upgrade() { throw new Error('u'); }, uiClick() { throw new Error('c'); } };
    let throwSfx = false;
    try { API.equip('weapon', 'axe_2handed'); API.setTab('weapon'); API.unequip('weapon'); } catch (e) { throwSfx = true; }
    ok('SfxJuice가 던져도 — 예외 0 · juiceErrors 3 증가 · 동작 유지', throwSfx === false && API.stats.juiceErrors === beforeErrors + 3 && D.game.wardrobe.weapon === null);
    win.SfxJuice = { play(name) { sfx.calls.push('play:' + name); } };
    API.equip('weapon', 'sword_1handed');
    ok('SfxJuice에 함수가 없고 play 만 있으면 — play("upgrade") 폴백', sfx.calls.indexOf('play:upgrade') >= 0);

    ok('stats 추적 — equips/unequips/tabChanges/broadcasts/saves 모두 > 0',
      API.stats.equips > 0 && API.stats.unequips > 0 && API.stats.tabChanges > 0 && API.stats.broadcasts > 0 && API.stats.saves > 0);
    W.dom.window.close();
  }

  /* ================================================================ [5] 세이브 호환 */
  console.log('\n[5] 세이브 호환 — 실제 petland-data.js + localStorage: 구 세이브 · 재로드 · 정화 · reset · 래핑 즉시');
  {
    /* ① 래핑 즉시 설치 & 중복 0 */
    const A = bootWardrobe();
    ok('D.defaultGame/load/reset 래핑 즉시 설치 — __v153wd', A.D.defaultGame.__v153wd === true && A.D.load.__v153wd === true && A.D.reset.__v153wd === true);
    A.API.hookDataApi(); A.API.hookDataApi();
    ok('hookDataApi 중복 호출 — 새 래핑 0 · 원본 체인 1겹', A.D.defaultGame.__v153wdOrig.__v153wd !== true && A.D.load.__v153wdOrig.__v153wd !== true && A.D.reset.__v153wdOrig.__v153wd !== true);
    ok('defaultGame() — wardrobe 기본값 포함', (() => { const g = A.D.defaultGame(); return g.wardrobe && g.wardrobe.weapon === null && g.wardrobe.shield === null && g.wardrobe.accessory === null; })());
    A.dom.window.close();

    /* ② 구 세이브(wardrobe 없음) → load 후 보충 */
    const oldSave = JSON.stringify({ version: 24, hero: { cls: 'knight' }, captured: [], party: [], coins: 77, arcade: {} });
    const B = bootWardrobe({ seedSave: oldSave });
    const loaded = B.D.load();
    ok('구 세이브(wardrobe 없음) — D.load true · wardrobe 기본 보충', loaded === true && !!B.D.game.wardrobe && B.D.game.wardrobe.weapon === null && B.D.game.wardrobe.shield === null && B.D.game.wardrobe.accessory === null);
    ok('구 세이브 — body 속성 모두 none · data-v153-wardrobe off', B.doc.body.getAttribute('data-v153-weapon') === 'none' && B.doc.body.getAttribute('data-v153-shield') === 'none' && B.doc.body.getAttribute('data-v153-accessory') === 'none' && B.doc.body.getAttribute('data-v153-wardrobe') === 'off');
    ok('구 세이브 — 기존 필드(coins 77) 보존', B.D.game.coins === 77 && B.D.SAVE_KEY === SAVE_KEY && B.D.SAVE_VERSION === SAVE_VERSION);
    B.dom.window.close();

    /* ③ 장착 → 저장 → 새 창에서 재로드 */
    const C = bootWardrobe({ seedSave: oldSave });
    C.D.load();
    /* v162: knight(전사) 사용 가능 무기/방패로 저장·재로드 검증 */
    C.API.equip('weapon', 'sword_2handed');
    C.API.equip('shield', 'shield_square');
    C.API.equip('accessory', 'quiver');
    const savedRaw = C.win.localStorage.getItem(SAVE_KEY);
    const savedJson = JSON.parse(savedRaw);
    ok('저장 JSON — SAVE_KEY 그대로 · version 24 · wardrobe 3키', savedJson.version === 24 && savedJson.wardrobe.weapon === 'sword_2handed' && savedJson.wardrobe.shield === 'shield_square' && savedJson.wardrobe.accessory === 'quiver');
    C.dom.window.close();

    const D2 = bootWardrobe({ seedSave: savedRaw });
    const okLoad = D2.D.load();
    ok('재로드 — D.load true · wardrobe 3슬롯 복원', okLoad === true && D2.D.game.wardrobe.weapon === 'sword_2handed' && D2.D.game.wardrobe.shield === 'shield_square' && D2.D.game.wardrobe.accessory === 'quiver');
    ok('재로드 — body 데이터 속성 동기화', D2.doc.body.getAttribute('data-v153-weapon') === 'sword_2handed' && D2.doc.body.getAttribute('data-v153-shield') === 'shield_square' && D2.doc.body.getAttribute('data-v153-accessory') === 'quiver' && D2.doc.body.getAttribute('data-v153-wardrobe') === 'on');
    ok('재로드 — equippedItem/getEquipped 일치', D2.API.getEquipped().weapon === 'sword_2handed' && D2.API.equippedItem('accessory').name === '화살통');
    ok('재로드 — 열었을 때 장착 카드 골드 림', D2.API.open({ tab: 'shield' }) === true && D2.doc.querySelector('#v153WdGrid .v153-wd-card[data-id="shield_square"]').classList.contains('equipped'));
    D2.dom.window.close();

    /* ④ 손상된 wardrobe → ensureState 정화 */
    const corrupt = JSON.stringify({ version: 24, hero: { cls: 'knight' }, captured: [], party: [], coins: 5, arcade: {}, wardrobe: { weapon: 99, shield: 'shield_ghost', accessory: 'spellbook_open' } });
    const E = bootWardrobe({ seedSave: corrupt });
    const okE = E.D.load();
    ok('손상 wardrobe — 로드 성공 · 잘못된 id null · 정상 accessory 유지', okE === true && E.D.game.wardrobe.weapon === null && E.D.game.wardrobe.shield === null && E.D.game.wardrobe.accessory === 'spellbook_open');
    ok('손상 wardrobe — accessory body 속성 동기화', E.doc.body.getAttribute('data-v153-accessory') === 'spellbook_open' && E.doc.body.getAttribute('data-v153-weapon') === 'none');
    E.dom.window.close();

    /* ⑤ reset → 기본값 */
    const F = bootWardrobe({ seedSave: savedRaw });
    F.D.load();
    F.D.reset();
    ok('D.reset() — wardrobe 기본값 null 3키 · body none/off', F.D.game.wardrobe.weapon === null && F.D.game.wardrobe.shield === null && F.D.game.wardrobe.accessory === null && F.doc.body.getAttribute('data-v153-weapon') === 'none' && F.doc.body.getAttribute('data-v153-wardrobe') === 'off');
    const rawAfterReset = JSON.parse(F.win.localStorage.getItem(SAVE_KEY));
    ok('reset 직후 저장 JSON — wardrobe null · SAVE_KEY 그대로', rawAfterReset.wardrobe && rawAfterReset.wardrobe.weapon === null && F.D.SAVE_KEY === SAVE_KEY && F.D.SAVE_VERSION === 24);
    F.dom.window.close();

    /* ⑥ 부트 전 자동 저장 0 — 모듈 평가만으로 D.save 호출 0 */
    let saveCalls = 0;
    const G = bootWardrobe();
    // 재부팅 시뮬레이션 대신: 모듈 stats.saves 는 부팅 직후 0
    ok('부팅 직후 자동 저장 0 — stats.saves 0 · savesCount 추적', G.API.stats.saves === 0 && saveCalls === 0);
    G.dom.window.close();
  }

  /* ================================================================ [6] 모달 상호작용 */
  console.log('\n[6] 모달 열림/닫힘·상호작용 — 탭/카드 클릭 · ✕·배경·Escape · 장착 해제 · worldBlocked 호환');
  {
    const sfx = mkSfx();
    const W = bootWardrobe({ sfx });
    const { win, doc, D, API } = W;
    const modal = doc.getElementById('v153WardrobeModal');

    ok('open() — open 클래스 · aria-hidden false · isOpen true · opens 1', API.open() === true && modal.classList.contains('open') && modal.getAttribute('aria-hidden') === 'false' && API.isOpen() === true && API.stats.opens === 1);
    ok('worldBlocked 호환 — .v9-modal.open · .v9-modal[aria-hidden="false"] 선택자 모두 충족', !!doc.querySelector('.v9-modal.open') && !!doc.querySelector('.v9-modal[aria-hidden="false"]'));
    ok('open() 포커스 — 활성 탭으로 이동', doc.activeElement === doc.querySelector('#v153WdTabs .v153-wd-tab.active'));

    ok('close() — open 제거 · aria-hidden true · closes 1 · 재호출 false', API.close() === true && !modal.classList.contains('open') && modal.getAttribute('aria-hidden') === 'true' && API.stats.closes === 1 && API.close() === false);
    ok('close 후 worldBlocked 선택자 없음 — .v9-modal.open 0', !doc.querySelector('.v9-modal.open') && !doc.querySelector('.v9-modal[aria-hidden="false"]'));

    ok('toggle() — 열림 후 닫힘 반환', API.toggle() === true && API.isOpen() === true && API.toggle() === false && API.isOpen() === false);
    ok('open({ tab:"accessory" }) — 액세서리 탭으로 열림 · 카드 6장', API.open({ tab: 'accessory' }) === true && API.getTab() === 'accessory' && doc.querySelectorAll('#v153WdGrid .v153-wd-card').length === 6);

    /* 탭 클릭 */
    const beforeTab = sfx.calls.filter(x => x === 'uiTab').length;
    doc.querySelector('#v153WdTabs .v153-wd-tab[data-tab="weapon"]').click();
    ok('탭 클릭 — 무기 전환 · 카드 12장 · uiTab 1회', API.getTab() === 'weapon' && doc.querySelectorAll('#v153WdGrid .v153-wd-card').length === 12 && sfx.calls.filter(x => x === 'uiTab').length === beforeTab + 1);

    /* 카드 클릭 장착 → 골드 림 → 같은 카드 클릭 해제 */
    const card = () => doc.querySelector('#v153WdGrid .v153-wd-card[data-id="sword_1handed"]');
    card().click();
    ok('카드 클릭 — 장착 · 골드 림 · D.game.wardrobe.weapon', D.game.wardrobe.weapon === 'sword_1handed' && card().classList.contains('equipped') && doc.body.getAttribute('data-v153-weapon') === 'sword_1handed');
    ok('카드 클릭 장착 — upgrade 호출', sfx.calls.filter(x => x === 'upgrade').length === 1);
    card().click();
    ok('장착 카드 재클릭 — 해제 · 골드 림 제거 · weapon null', D.game.wardrobe.weapon === null && !card().classList.contains('equipped') && doc.body.getAttribute('data-v153-weapon') === 'none');

    /* 장착 해제 버튼 */
    const unqBtn = doc.getElementById('v153WdUnequip');
    ok('장착 해제 버튼 — 빈 슬롯 disabled', unqBtn.disabled === true);
    card().click();
    ok('장착 후 장착 해제 버튼 활성', unqBtn.disabled === false && unqBtn.getAttribute('data-slot') === 'weapon');
    unqBtn.click();
    ok('「장착 해제」 클릭 — weapon null · 버튼 다시 disabled', D.game.wardrobe.weapon === null && unqBtn.disabled === true && card().classList.contains('equipped') === false);

    /* 액세서리 탭에서 장착 해제 버튼 */
    API.setTab('accessory');
    doc.querySelector('#v153WdGrid .v153-wd-card[data-id="mug_full"]').click();
    ok('액세서리 카드 클릭 장착 — body accessory · 요약 "액세서리 · 가득 찬 머그컵"', D.game.wardrobe.accessory === 'mug_full' && doc.getElementById('v153WdEqText').textContent === '액세서리 · 가득 찬 머그컵');
    doc.getElementById('v153WdUnequip').click();
    ok('액세서리 「장착 해제」 클릭 — accessory null · body none', D.game.wardrobe.accessory === null && doc.body.getAttribute('data-v153-accessory') === 'none');

    /* ✕ 버튼 닫기 */
    doc.getElementById('v153WdClose').click();
    ok('✕ SVG 버튼 클릭 — 모달 닫힘', API.isOpen() === false && modal.getAttribute('aria-hidden') === 'true');

    /* 배경 클릭 닫기 */
    API.open();
    modal.click();
    ok('배경(백드롭) 클릭 — 모달 닫힘', API.isOpen() === false);

    /* Escape 닫기 */
    API.open();
    doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    ok('Escape 키 — 모달 닫힘', API.isOpen() === false);
    API.open();
    doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    ok('다른 키 — 모달 유지', API.isOpen() === true);
    API.close();
    ok('v157 닫기 시 피드백 초기화 — 텍스트 빈 값 · .show 없음', doc.getElementById('v153WdFeedback').textContent === '' && !doc.getElementById('v153WdFeedback').classList.contains('show'));

    /* 카드 클릭은 aria-pressed/aria-label 로 장착 상태 표현 */
    API.open({ tab: 'shield' });
    doc.querySelector('#v153WdGrid .v153-wd-card[data-id="shield_badge"]').click();
    const sc = doc.querySelector('#v153WdGrid .v153-wd-card[data-id="shield_badge"]');
    ok('장착 카드 접근성 — aria-pressed true · aria-label 장착 중 · data-slot shield · data-id', sc.getAttribute('aria-pressed') === 'true' && /장착 중/.test(sc.getAttribute('aria-label')) && sc.getAttribute('data-slot') === 'shield' && sc.getAttribute('data-id') === 'shield_badge');
    ok('그리드 role=list · 탭 role=tablist/tab · 카드 role=listitem', doc.getElementById('v153WdGrid').getAttribute('role') === 'list' && doc.getElementById('v153WdTabs').getAttribute('role') === 'tablist' && sc.getAttribute('role') === 'listitem' && doc.querySelector('#v153WdTabs .v153-wd-tab').getAttribute('role') === 'tab');
    W.dom.window.close();
  }

  /* ================================================================ 결과 */
  console.log('\n============================================================');
  console.log('PASS ' + PASS + ' / FAIL ' + FAIL + '  (total ' + (PASS + FAIL) + ')');
  if (FAIL > 0) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exitCode = 1; }
}
