/* 🏠 v152 병렬 9 — 마이홈 놀러 가기 · 하트 · 간식 선물 · 방명록 + '합치기' 탭 위 여백 8px (독립 모듈 검증)
   실행: node tests/v152-myhome-visit.test.js   (Node + jsdom + vm · Chromium 0)
   검증:
     [0] 문법·파일·보존 — node --check · 신규 3파일 · 기존 파일 무접촉(index.html) · SAVE_KEY/SAVE_VERSION 불변
     [1] CSS — 웜크림 100% 불투명 · 딥틸 · 컨텍스트 버튼 기하(0px²) · 모달 헤더/✕ SVG · 대비 AA · 합성 전용 애니메이션
         · reduced-motion · '합치기' 탭 위 8px 여백(aeg-mhead · aeg-merge-head · aeg-tab-body · aeg-pane[data-aeg-pane=merge])
     [2] DOM · 근접 판정 — window.MyHomeVisit 공개 · CSS 자동 주입 1회 · #v152mhCtx.show 3분기(내 집/친구 집/빈 집)
         · VillageExpand.nearestPlot 연동 · updateField 래핑 · 0.08초 스로틀 · placeButton 겹침 가드 · Escape/배경 닫기
     [3] 모달 3분기 — 내 집(이름/인사말 편집·지붕/보석 스와치 8+8·오늘 방문 기록) / 친구·주민 집(하트·선물·방명록) / 빈 집 안내
         · 하트 하루 1회/집 중복 방어 · 선물 하루 1회/집 중복 방어 · 서로 코인/우정 보너스 · 방명록 길이 제한·이스케이프·10개 캡
     [4] 세이브 호환 — D.defaultGame/D.load/D.reset 래핑 · D.game.myhome 하위 키 · 재로드 보존 · __proto__ 안전
     [5] SfxJuice — uiClick · cafeBell · upgrade 호출/미존재 무해 no-op
     [6] 폴백 — VillageExpand 미로드·예외 시 내장 8채 좌표(PLOT_DEFS) 로 동작 · 문서 없는 vm 샌드박스 안전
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

const MOD_PATH = 'js/petland-v152-myhome-visit.js';
const CSS_PATH = 'style-v152-myhome-visit.css';
const TEST_PATH = 'tests/v152-myhome-visit.test.js';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const HTML = read('index.html');
const V96CORE = read('js/petland-v96-core.js');
const DATAJS = read('js/petland-data.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

/* ================================================================ [0] 문법·파일·보존 */
section('[0] 문법·파일·보존 — node --check · 신규 3파일 · 기존 파일 무접촉 · SAVE_KEY/SAVE_VERSION 불변');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 240); }
  }
  ok('node --check — 모듈·테스트 2파일 통과', syn, err);
  ok('신규 독립 모듈 3파일 존재 — js · style · tests',
    fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)));
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄 · css ' + CSS.split('\n').length + '줄', MOD.length > 12000 && CSS.length > 8000);

  /* 기존 파일 무접촉 — index.html 에 우리 모듈/스타일이 아직 없다(통합 단계에서 추가) */
  ok('통합 주입 — index.html 에 js/petland-v152-myhome-visit.js?v=156 1줄(village-expand 뒤 · lastwar 앞) · CSS <link> 미추가(자동 주입) · ?v=151 잔존 0',
    (() => { const a = HTML.indexOf('js/petland-v152-village-expand.js'), b = HTML.indexOf('js/petland-v152-myhome-visit.js?v=156'), c = HTML.indexOf('js/petland-v152-lastwar.js'); return a > 0 && b > a && c > b && (HTML.match(/petland-v152-myhome-visit\.js/g) || []).length === 1 && HTML.indexOf('style-v152-myhome-visit') < 0 && HTML.indexOf('?v=151') < 0; })());
  ok('SAVE_KEY 불변 — v96-core cube-pet-land-v37-save · SAVE_VERSION 37',
    /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(V96CORE) && /D\.SAVE_VERSION\s*=\s*37/.test(V96CORE) &&
    /D\.SAVE_KEY\s*=\s*'cube-pet-land-v24-save'/.test(DATAJS) && /D\.SAVE_VERSION\s*=\s*24/.test(DATAJS));
  ok('모듈이 SAVE_KEY/SAVE_VERSION 를 쓰지 않는다', !/SAVE_KEY\s*=/.test(MOD) && !/SAVE_VERSION\s*=/.test(MOD) && !/localStorage/.test(MOD));
  ok('저장은 D.game.myhome 하위 키만 — g.myhome/plots 사용 · 전용 키 신설 0', /g\.myhome\s*=/.test(MOD) && /\.plots/.test(MOD));
  ok('기존 #btnContext 요소 교체/수정 0 — getElementById("btnContext") 읽기(rect 측정)만', !/btnContext\.(innerHTML|classList|setAttribute|style)/.test(MOD) && /getElementById\('btnContext'\)/.test(MOD));
  ok('기존 파일 이름 참조만 — §③ 합치기 여백은 style-v152-myhome-visit.css 에서 #aquaEggModal 선택자로만', /#aquaEggModal/.test(CSS));
}

/* ================================================================ [1] CSS */
section('[1] CSS — 웜크림 100% 불투명 · 딥틸 · 0px² 기하 · 대비 AA · 합치기 탭 8px 여백');
function lum(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 7152 / 10000 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
function rule(sel) {
  const i = CSS.indexOf(sel); if (i < 0) return '';
  const j = CSS.indexOf('}', i); return j < 0 ? '' : CSS.slice(i, j + 1);
}
{
  const ctxRule = rule('html body #v152mhCtx.v152mh-ctx {');
  ok('컨텍스트 버튼 — position fixed · right 8px · bottom clamp(302px, calc(100vh - 356px), 356px)',
    /position:\s*fixed !important/.test(ctxRule) && /right:\s*8px !important/.test(ctxRule) &&
    /clamp\(302px, calc\(100vh - 356px\), 356px\)/.test(ctxRule) && /env\(safe-area-inset-bottom, 0px\)/.test(ctxRule));
  ok('컨텍스트 버튼 기하 — height 52px · max-width 232px · z-index 96 · display none 기본',
    /height:\s*52px !important/.test(ctxRule) && /max-width:\s*232px !important/.test(ctxRule) && /z-index:\s*96 !important/.test(ctxRule) && /display:\s*none;/.test(ctxRule));
  ok('컨텍스트 버튼 웜크림 100% 불투명 + 딥틸 글씨 — #FFF8EC / #0B5B53 · backdrop-filter none',
    /background-color:\s*#FFF8EC !important/.test(ctxRule) && /color:\s*#0B5B53 !important/.test(ctxRule) && /backdrop-filter:\s*none !important/.test(ctxRule));
  ok('컨텍스트 버튼은 필드 모드(.mode-field)에서만 .show 표시', /html body\.mode-field #v152mhCtx\.v152mh-ctx\.show\s*\{[^}]*display:\s*flex !important/.test(CSS));
  ok('#btnContext.show 동시 표시 시 48px 위로 — :has(#btnContext.show) bottom +350px', /:has\(#btnContext\.show\) #v152mhCtx\.v152mh-ctx\.show\s*\{[^}]*350px\) !important/.test(CSS));
  ok('손 반전 — body.hand-swap left 8px 미러', /body\.hand-swap #v152mhCtx\.v152mh-ctx\s*\{[^}]*left:\s*8px !important/.test(CSS));
  const pk1 = (CSS.match(/--guide-clearance:\s*(\d+)px !important/g) || []).map(s => +(s.match(/\d+/) || [0])[0]);
  ok('온보딩 말풍선 #poke 여유 — --guide-clearance ' + pk1.join(' / ') + 'px ≥ 버튼 상단 356+52+14=422',
    pk1.indexOf(424) >= 0 && pk1.indexOf(478) >= 0 && pk1.every(v => v >= 422));

  /* 모달 — 100% 불투명 웜크림 카드 */
  const modalRule = rule('html body #v152mhModal.v9-modal {');
  const cardRule = rule('html body #v152mhModal .v152mh-card {');
  const headRule = rule('html body #v152mhModal .v152mh-head {');
  const xRule = rule('html body #v152mhModal .v152mh-x {');
  ok('모달 오버레이 — v9-modal z-index 110 · 하단 정렬 · blur 0', /z-index:\s*110 !important/.test(modalRule) && /align-items:\s*flex-end !important/.test(modalRule) && /backdrop-filter:\s*none !important/.test(modalRule));
  ok('모달 카드 100% 불투명 웜크림 — background-color #FFF8EC (rgba 아님) · background-image none',
    /background-color:\s*#FFF8EC !important/.test(cardRule) && !/background(-color)?:\s*rgba/.test(cardRule) && /background-image:\s*none !important/.test(cardRule));
  ok('모달 카드 — flex column · 480px · max-height 100dvh-28px · radius 28px 28px 0 0 · overflow hidden',
    /display:\s*flex !important/.test(cardRule) && /flex-direction:\s*column !important/.test(cardRule) && /min\(100vw, 480px\)/.test(cardRule) &&
    /max-height:\s*calc\(100dvh - 28px - env\(safe-area-inset-top, 0px\)\) !important/.test(cardRule) && /border-radius:\s*28px 28px 0 0 !important/.test(cardRule) && /overflow:\s*hidden !important/.test(cardRule));
  ok('상단 고정 헤더 — flex 0 0 auto · 불투명 #FFF8EC · border-bottom · z-index 2', /flex:\s*0 0 auto !important/.test(headRule) && /background-color:\s*#FFF8EC !important/.test(headRule) && /border-bottom:\s*1px solid #ECE7DF !important/.test(headRule) && /z-index:\s*2 !important/.test(headRule));
  ok('✕ 닫기 버튼 — 36×36 원형 버튼(터치 타깃 36px) · svg 16px', /width:\s*36px !important/.test(xRule) && /height:\s*36px !important/.test(xRule) && /\.v152mh-x svg\s*\{[^}]*width:\s*16px !important/.test(CSS));
  ok('모달 본문만 스크롤 — .v152mh-body flex 1 1 auto · overflow-y auto · safe-area bottom 패딩',
    /\.v152mh-body\s*\{[^}]*flex:\s*1 1 auto !important/.test(CSS) && /\.v152mh-body\s*\{[^}]*overflow-y:\s*auto !important/.test(CSS) && /\.v152mh-body\s*\{[^}]*env\(safe-area-inset-bottom, 0px\)/.test(CSS));
  ok('모달 JS 마크업 — v9-modal open · ✕ 는 인라인 SVG(path) · 카드 role=dialog aria-modal', /'v9-modal v152mh-modal'/.test(MOD) && /M6\.2 6\.2l11\.6 11\.6M17\.8 6\.2L6\.2 17\.8/.test(MOD) && /role="dialog" aria-modal="true"/.test(MOD));

  /* 색 대비 AA */
  const c1 = contrast('#0B5B53', '#FFF8EC'), c2 = contrast('#6B5A3C', '#FFF8EC'), c3 = contrast('#FFFFFF', '#0D7A70'), c4 = contrast('#4A5254', '#FFFDF8'), c5 = contrast('#5C6B68', '#F3EFE8');
  ok('대비 AA — #0B5B53/웜크림 ' + c1.toFixed(1) + ':1 · #6B5A3C/웜크림 ' + c2.toFixed(1) + ':1 · 흰/딥틸 ' + c3.toFixed(1) + ':1 · #4A5254/배너 ' + c4.toFixed(1) + ':1 · #5C6B68/타일 ' + c5.toFixed(1) + ':1',
    c1 >= 4.5 && c2 >= 4.5 && c3 >= 4.5 && c4 >= 4.5 && c5 >= 4.5);

  /* 애니메이션 — 합성 전용 + reduced-motion */
  const kf1 = (CSS.match(/@keyframes v152mhCtxIn\s*\{[\s\S]*?\n\}/) || [''])[0];
  const kf2 = (CSS.match(/@keyframes v152mhSheetIn\s*\{[\s\S]*?\n\}/) || [''])[0];
  const animOnly = (k) => k.length > 20 && /opacity/.test(k) && /transform/.test(k) && !/(^|[^-])(left|top|width|height|box-shadow|background)\s*:/.test(k.replace(/\d+%[^}]*\}/g, ''));
  ok('키프레임 2종은 opacity·transform 만 변경', animOnly(kf1) && animOnly(kf2));
  ok('prefers-reduced-motion — 버튼·시트 애니메이션 정지', /@media \(prefers-reduced-motion: reduce\)[\s\S]*?v152mhCtx\.v152mh-ctx\.show \{ animation: none !important; \}[\s\S]*?\.v152mh-card \{ animation: none !important; \}/.test(CSS));
  ok('backdrop-filter blur 0 (모달·버튼) · color-scheme light only', !/backdrop-filter:\s*blur/.test(CSS) && (CSS.match(/color-scheme:\s*light only !important/g) || []).length >= 3);

  /* v151-live-egg-merge.png 눈검수 — 합치기 탭 위 8px 여백 */
  const mergeRule = (CSS.match(/html body #aquaEggModal \.aeg-pane\[data-aeg-pane="merge"\] > :first-child,[\s\S]*?margin-top:\s*8px !important;\s*\}/) || [''])[0];
  ok('합치기 탭 위 여백 8px — aeg-pane[data-aeg-pane=merge] > :first-child · aeg-merge > :first-child · aeg-mhead · aeg-merge-head · aeg-tab-body > :first-child',
    /\.aeg-pane\[data-aeg-pane="merge"\] > :first-child/.test(mergeRule) && /\.aeg-merge > :first-child/.test(mergeRule) &&
    /#aquaEggModal \.aeg-merge-head/.test(mergeRule) && /#aquaEggModal \.aeg-mhead/.test(mergeRule) &&
    /#aquaEggModal \.aeg-tab-body > :first-child/.test(mergeRule) && /margin-top:\s*8px !important/.test(mergeRule));
  /* 실제 v151 DOM 과 대조 — aeg-mhead 가 합치기 pane 첫 요소(.aeg-merge#aegMerge) 안에 있다 */
  const V106 = read('js/petland-v106-games.js');
  ok('실제 v151 DOM 대조 — 합치기 pane 안에 .aeg-mhead("중복 3 → 1 · 상위 등급 랜덤!") 존재 → 우리 8px 규칙이 직접 맞는다',
    /data-aeg-pane="merge" hidden>[\s\S]{0,140}aeg-merge/.test(V106) && /class="aeg-mhead"><b>중복 3 → 1 · 상위 등급 랜덤!<\/b>/.test(V106) && /\.aeg-mhead \{ display: flex; flex-direction: column; gap: 2px; margin: 4px 0 6px; \}/.test(V106));
}

/* ================================================================ 공용 jsdom 환경 */
function makeEnv(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body class="mode-field">' +
    '<div id="hud"><div id="actionCluster">' +
      '<button type="button" id="btnContext" class="v9-act ctx" aria-label="상황 동작"><span id="ctxLabel">간식 주기</span></button>' +
      '<button type="button" id="btnUlt" class="v9-act sub skill ult"></button>' +
    '</div></div>' +
    '<div id="poke" class="v9-poke"></div>' +
  '</body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  win.innerWidth = 390; win.innerHeight = 844;

  const sfx = { uiClick: 0, cafeBell: 0, upgrade: 0 };
  if (opts.sfx !== false) win.SfxJuice = { uiClick() { sfx.uiClick++; }, cafeBell() { sfx.cafeBell++; }, upgrade() { sfx.upgrade++; } };

  let updCalls = 0;
  const W = {
    updateField: function (dt, input) { updCalls++; },
    field: { player: { x: 0, z: 0 } }
  };
  const CPL = {
    W: W, app: { mode: 'field' },
    PETS: { dog: { ko: '강아지', elem: 'leaf' }, cat: { ko: '고양이', elem: 'moon' }, bunny: { ko: '토끼', elem: 'leaf' }, chick: { ko: '병아리', elem: 'gold' } },
    saveCalls: 0,
    save() { this.saveCalls++; return true; },
    defaultGame() { return { coins: 120, playerName: '승철', party: [1], captured: [{ uid: 1, key: 'dog' }], version: 37 }; },
    load() { this.game = this.defaultGame(); return true; },
    reset() { this.game = this.defaultGame(); return true; }
  };
  CPL.game = CPL.defaultGame();
  win.CPL = CPL;
  return { dom, win, doc, CPL, sfx, W, updCount: () => updCalls };
}

function doorByVE(x, z) {
  const yaw = Math.atan2(-x, -z);
  return { x: +(x + 1.45 * Math.sin(yaw)).toFixed(3), z: +(z + 1.45 * Math.cos(yaw)).toFixed(3) };
}
function makeVEStub() {
  const defs = [
    { id: 'home-1', ko: '해님 언덕',   x: 41,    z: 10.5, roof: 0xD9534F, accent: 0xFFD45E, kind: 'me',       name: '승철',   pet: 'dog',   petKo: '강아지' },
    { id: 'home-2', ko: '꽃바람 언덕', x: 15,    z: 26,   roof: 0x2E9E8F, accent: 0xFF9A5C, kind: 'peer',     name: '하늘',   pet: 'cat',   petKo: '고양이' },
    { id: 'home-3', ko: '노을 언덕',   x: 12.2,  z: 39.4, roof: 0x3F6FB5, accent: 0x8FD3FF, kind: 'peer',     name: '바다',   pet: 'bunny', petKo: '토끼' },
    { id: 'home-4', ko: '달빛 언덕',   x: -5.6,  z: 41,   roof: 0x6B4FA8, accent: 0xC8A2FF, kind: 'villager', name: '몽글이', pet: 'dog',   petKo: '강아지' },
    { id: 'home-5', ko: '솔바람 언덕', x: -23,   z: 13,   roof: 0x3E8E5A, accent: 0x9BE07A, kind: 'villager', name: '달이',   pet: 'cat',   petKo: '고양이' },
    { id: 'home-6', ko: '별빛 언덕',   x: -38.7, z: 11.7, roof: 0xE08A2E, accent: 0xFFD45E, kind: 'villager', name: '보리',   pet: 'bunny', petKo: '토끼' },
    { id: 'home-7', ko: '이끼 언덕',   x: -18,   z: -33,  roof: 0xB5527A, accent: 0xFF7FA8, kind: 'empty',    name: '',       pet: null,    petKo: '' },
    { id: 'home-8', ko: '구름 언덕',   x: 26,    z: -5,   roof: 0x4A9AC7, accent: 0x63C7F5, kind: 'empty',    name: '',       pet: null,    petKo: '' }
  ];
  const plots = defs.map((d, i) => {
    const door = doorByVE(d.x, d.z);
    const resident = d.kind === 'empty'
      ? { kind: 'empty', id: null, name: '빈 집', pet: null, petKo: '', label: '이사 오세요!' }
      : { kind: d.kind, id: d.kind === 'me' ? 'me' : ('u' + i), name: d.name, pet: d.pet, petKo: d.petKo, label: d.kind === 'me' ? '내 집' : (d.kind === 'peer' ? '친구 집' : '마을 주민') };
    return {
      index: i, id: d.id, ko: d.ko, x: d.x, z: d.z, wall: 0xFFF1D6, roof: d.roof, accent: d.accent,
      door: door, gate: { x: d.x, z: d.z }, resident: resident,
      nameplate: { text: resident.name, sub: '', occupied: d.kind !== 'empty', kind: d.kind }
    };
  });
  function nearestPlot(x, z, r) {
    const lim = (r == null) ? 3.4 : +r;
    let best = null, bd = Infinity;
    for (const p of plots) { const d = Math.hypot(x - p.door.x, z - p.door.z); if (d < bd) { bd = d; best = p; } }
    if (!best || bd > lim) return null;
    return {
      index: best.index, id: best.id, ko: best.ko, dist: +bd.toFixed(3), x: best.x, z: best.z,
      doorX: best.door.x, doorZ: best.door.z, gateX: best.gate.x, gateZ: best.gate.z,
      plot: best, resident: best.resident, name: best.resident ? best.resident.name : '', kind: best.resident ? best.resident.kind : 'empty'
    };
  }
  return { version: 152, name: 'VillageExpand', plots: plots, nearestPlot: nearestPlot };
}

function bootEnv(env) {
  env.win.eval(MOD);
  const API = env.CPL.MyHomeVisit;
  if (API && API.stats().booted === false && env.doc.readyState === 'loading') env.doc.dispatchEvent(new env.win.Event('DOMContentLoaded'));
  return API;
}

/* ================================================================ [2] DOM · 근접 판정 (jsdom) */
section('[2] DOM · 근접 판정 — window.MyHomeVisit · CSS 자동 주입 · 3분기 라벨 · 스로틀 · 겹침 가드');
{
  const env = makeEnv();
  const { win, doc, CPL, sfx, W } = env;
  const VE = makeVEStub();
  win.VillageExpand = VE; CPL.VillageExpand = VE;
  const API = bootEnv(env);

  ok('공개 API — window.MyHomeVisit · CPL.MyHomeVisit · CPL.V152MyHomeVisit · version 152 · name MyHomeVisit',
    !!API && win.MyHomeVisit === API && CPL.MyHomeVisit === API && CPL.V152MyHomeVisit === API && API.version === 152 && API.name === 'MyHomeVisit');
  ok('boot 완료 — 통계 booted/css/dom', API.stats().booted === true && API.stats().css === true && API.stats().dom === true);

  const links = doc.querySelectorAll('link[data-v152mh]');
  ok('CSS 자동 주입 — <link id="v152-myhome-visit-css"> style-v152-myhome-visit.css?v=156 · 중복 0',
    links.length === 1 && links[0].id === 'v152-myhome-visit-css' && /style-v152-myhome-visit\.css\?v=156$/.test(links[0].href) && links[0].rel === 'stylesheet');
  ok('installCss 멱등 — 두 번 불러도 link 1개', (API.installCss(), API.installCss(), doc.querySelectorAll('link[data-v152mh]').length === 1));

  const btn = doc.getElementById('v152mhCtx');
  const modal = doc.getElementById('v152mhModal');
  ok('컨텍스트 버튼 DOM — #v152mhCtx.v152mh-ctx · aria-hidden="true" · 처음엔 .show 없음', !!btn && btn.tagName === 'BUTTON' && btn.classList.contains('v152mh-ctx') && btn.getAttribute('aria-hidden') === 'true' && !btn.classList.contains('show'));
  ok('모달 DOM — #v152mhModal.v9-modal · aria-hidden="true" · .v152mh-card role=dialog · 상단 헤더 · 본문', !!modal && modal.classList.contains('v9-modal') && modal.getAttribute('aria-hidden') === 'true' && !!modal.querySelector('.v152mh-card[role="dialog"]') && !!modal.querySelector('.v152mh-head') && !!modal.querySelector('#v152mhBody'));
  ok('✕ 닫기 버튼 — #v152mhClose 안에 인라인 SVG (path stroke) · aria-label="닫기"',
    !!modal.querySelector('#v152mhClose svg path') && /^M6\.2 6\.2/.test(modal.querySelector('#v152mhClose svg path').getAttribute('d') || '') && modal.querySelector('#v152mhClose').getAttribute('aria-label') === '닫기');
  ok('ensureDom 멱등 — 다시 불러도 #v152mhCtx·#v152mhModal 각 1개', (API.ensureDom(), API.ensureDom(), doc.querySelectorAll('#v152mhCtx').length === 1 && doc.querySelectorAll('#v152mhModal').length === 1));
  ok('updateField 래핑 — __v152mh · 원본 보관 · 원본 호출 유지', W.updateField.__v152mh === true && typeof W.updateField.__v152mhOrig === 'function' && (W.updateField(0.001, { x: 0, z: 0 }), env.updCount() === 1));

  /* 내장 좌표 = VillageExpand 문 좌표식 검산 */
  const d1 = API.doorOf(41, 10.5);
  const e1 = doorByVE(41, 10.5);
  ok('doorOf 가 VillageExpand 문 좌표식(atan2(-x,-z) · rotXZ(0,1.45)) 과 일치', near(d1.x, e1.x, 0.001) && near(d1.z, e1.z, 0.001), d1);
  ok('PLOT_DEFS 8채 — id·좌표가 VillageExpand 실좌표와 같다', API.PLOT_DEFS.length === 8 && API.PLOT_DEFS[0].x === 41 && API.PLOT_DEFS[0].z === 10.5 && API.PLOT_DEFS[7].id === 'home-8' && API.PLOT_DEFS[7].x === 26 && API.PLOT_DEFS[7].z === -5);

  /* --- 내 집 문 앞 --- */
  const p0 = VE.plots[0].door;
  W.field.player.x = p0.x; W.field.player.z = p0.z;
  W.updateField(0.1, { x: 0, z: 0 });
  ok('내 집 문 앞 → 컨텍스트 버튼 표시 — .show · data-kind=me · data-plot=home-1',
    btn.classList.contains('show') && btn.getAttribute('data-kind') === 'me' && btn.getAttribute('data-plot') === 'home-1' && btn.getAttribute('aria-hidden') === 'false');
  ok('내 집 라벨 — "내 집 들어가기" · 서브 "해님 언덕" · aria-label · 치비 하우스 PNG 아이콘',
    btn.querySelector('.v152mh-ctx-title').textContent === '내 집 들어가기' && btn.querySelector('.v152mh-ctx-sub').textContent === '해님 언덕' &&
    btn.getAttribute('aria-label') === '내 집 들어가기 — 해님 언덕' && !!btn.querySelector('.v152mh-ctx-ico img[src*="home_plaza.png"]'));
  ok('stats().source = village (VillageExpand.nearestPlot 사용)', API.stats().source === 'village' && API.stats().near === 'home-1');

  /* 스로틀 — 0.08초 */
  const pr0 = API.stats().probes;
  for (let i = 0; i < 4; i++) API.update(0.016);
  const pr1 = API.stats().probes;
  API.update(0.016);
  ok('근접 판정 0.08초 스로틀 — 4×0.016=0.064초 동안 0회 · 5회째(0.08초) 1회', pr1 === pr0 && API.stats().probes === pr0 + 1, { pr0, pr1, pr2: API.stats().probes });

  /* --- 친구 집 문 앞 --- */
  const p1 = VE.plots[1].door;
  W.field.player.x = p1.x; W.field.player.z = p1.z;
  W.updateField(0.2, { x: 0, z: 0 });
  ok('친구 집 문 앞(하늘) → "{닉네임}님 집 놀러 가기!" · data-kind=peer · data-plot=home-2',
    btn.classList.contains('show') && btn.querySelector('.v152mh-ctx-title').textContent === '하늘님 집 놀러 가기!' &&
    btn.getAttribute('data-kind') === 'peer' && btn.getAttribute('data-plot') === 'home-2' && btn.querySelector('.v152mh-ctx-sub').textContent === '꽃바람 언덕');
  ok('내 집 → 친구 집 전환 시 아이콘 1개 유지(중복 innerHTML 0) — .v152mh-ctx-ico 1개', btn.querySelectorAll('.v152mh-ctx-ico').length === 1);

  /* --- 마을 주민 집 --- */
  const p3 = VE.plots[3].door;
  W.field.player.x = p3.x; W.field.player.z = p3.z;
  W.updateField(0.2, { x: 0, z: 0 });
  ok('마을 주민 집 문 앞(몽글이) → "몽글이님 집 놀러 가기!" · data-kind=villager',
    btn.querySelector('.v152mh-ctx-title').textContent === '몽글이님 집 놀러 가기!' && btn.getAttribute('data-kind') === 'villager' && btn.getAttribute('data-plot') === 'home-4');

  /* --- 빈 집 --- */
  const p6 = VE.plots[6].door;
  W.field.player.x = p6.x; W.field.player.z = p6.z;
  W.updateField(0.2, { x: 0, z: 0 });
  ok('빈 집 문 앞 → "빈 집 둘러보기" · data-kind=empty · data-plot=home-7',
    btn.querySelector('.v152mh-ctx-title').textContent === '빈 집 둘러보기' && btn.getAttribute('data-kind') === 'empty' && btn.getAttribute('data-plot') === 'home-7');

  /* --- 멀리 가면 숨김 --- */
  W.field.player.x = 0; W.field.player.z = 0;
  W.updateField(0.2, { x: 0, z: 0 });
  ok('집에서 멀어지면 숨김 — .show 제거 · aria-hidden true · stats().near null', !btn.classList.contains('show') && btn.getAttribute('aria-hidden') === 'true' && API.stats().near === null && API.stats().shown === false);

  /* --- probe 직접 호출 / 임계 반경 3.4 --- */
  const hit1 = API.probe(p1.x + 3.3, p1.z);
  ok('probe(x,z) — 반경 3.4 이내 hit {id,kind,name,source} 반환', !!hit1 && hit1.id === 'home-2' && hit1.kind === 'peer' && hit1.name === '하늘' && hit1.source === 'village');
  const ro = API.open(hit1);
  ok('open(hit 객체) — nearestPlot 반환 히트를 그대로 넘겨도 동작 · 제목 "하늘님의 집"', ro.ok === true && ro.id === 'home-2' && doc.getElementById('v152mhTitle').textContent === '하늘님의 집');
  API.close();
  const hit2 = API.probe(p1.x + 3.6, p1.z);
  ok('probe(x,z) — 반경 3.4 밖 null · 버튼 숨김', hit2 === null && !btn.classList.contains('show'));

  /* --- update() 모드 가드 --- */
  W.field.player.x = p1.x; W.field.player.z = p1.z;
  API.probe(p1.x, p1.z);   /* 버튼 표시 */
  CPL.app.mode = 'cafe';
  const u1 = API.update(0.2);
  ok('update(dt) — 필드 모드가 아니면(null) 버튼 숨김', u1 === null && !btn.classList.contains('show'));
  CPL.app.mode = 'field';
  API.update(0.2);
  ok('update(dt) — 필드 복귀 시 다시 표시', btn.classList.contains('show'));

  /* --- placeButton 실행 가드 (겹침 시 위로) --- */
  doc.getElementById('btnContext').classList.add('show');
  btn.getBoundingClientRect = () => ({ left: 150, top: 440, width: 232, height: 52, right: 382, bottom: 492 });
  doc.getElementById('btnContext').getBoundingClientRect = () => ({ left: 154, top: 470, width: 232, height: 36, right: 386, bottom: 506 });
  const n0 = API.stats().nudges;
  const n1 = API.placeButton();
  ok('placeButton — #btnContext.show 와 겹치면 bottom = 844 - 470 + 8 = 382px 로 밀어 올림', n1 === n0 + 1 && btn.style.getPropertyValue('bottom') === '382px', { n1, bottom: btn.style.getPropertyValue('bottom') });
  const ov = API.overlapArea({ left: 0, top: 0, width: 10, height: 10 }, { left: 5, top: 5, width: 10, height: 10 });
  const nov = API.overlapArea({ left: 0, top: 0, width: 10, height: 10 }, { left: 10, top: 0, width: 10, height: 10 });
  ok('overlapArea — 겹침 25 · 경계 접촉 0', ov === 25 && nov === 0);
  doc.getElementById('btnContext').classList.remove('show');
  btn.style.removeProperty('bottom');
  delete btn.getBoundingClientRect;
  delete doc.getElementById('btnContext').getBoundingClientRect;

  /* --- 클릭으로 모달 열기 · 닫기 --- */
  W.field.player.x = p0.x; W.field.player.z = p0.z;
  API.probe(p0.x, p0.z);
  const cb0 = sfx.cafeBell, uc0 = sfx.uiClick;
  btn.click();
  ok('컨텍스트 버튼 클릭 → 방문 모달 열림 — .open · aria-hidden false · isOpen()',
    modal.classList.contains('open') && modal.getAttribute('aria-hidden') === 'false' && API.isOpen() === true && API.stats().openId === 'home-1');
  ok('모달 열림 시 컨텍스트 버튼 숨김', !btn.classList.contains('show'));
  ok('SfxJuice — 클릭 uiClick · 집 초인종 cafeBell 호출', sfx.uiClick > uc0 && sfx.cafeBell > cb0, { uiClick: sfx.uiClick, cafeBell: sfx.cafeBell });
  ok('제목 — "해님 언덕 · 내 집"', doc.getElementById('v152mhTitle').textContent === '해님 언덕 · 내 집');

  /* 배경 클릭 닫기 */
  modal.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  ok('배경(오버레이) 클릭 → 닫힘', !modal.classList.contains('open') && modal.getAttribute('aria-hidden') === 'true' && API.isOpen() === false);
  /* ✕ SVG 닫기 */
  API.open('home-1');
  doc.querySelector('#v152mhClose').click();
  ok('✕ SVG 닫기 버튼 클릭 → 닫힘 · stats().closes 증가', !API.isOpen() && API.stats().closes >= 1);
  /* Escape */
  API.open('home-1');
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok('Escape 키 → 닫힘', !API.isOpen());
  API.close();
  ok('close() — 열려 있지 않아도 예외 0', API.close().ok === true && API.isOpen() === false);

  win.close();
}

/* ================================================================ [3] 모달 3분기 + 행동/중복 방어/이스케이프 (jsdom) */
section('[3] 모달 3분기 — 내 집 편집 · 친구/주민 집 하트/선물/방명록 · 빈 집 · 중복 방어 · 이스케이프');
{
  const env = makeEnv();
  const { win, doc, CPL, sfx, W } = env;
  const VE = makeVEStub();
  win.VillageExpand = VE; CPL.VillageExpand = VE;
  const API = bootEnv(env);
  API.setToday('2026-12-31');
  const body = () => doc.getElementById('v152mhBody');
  const click = (sel) => { const el = body().querySelector(sel); if (!el) throw new Error('no el ' + sel); el.click(); return el; };

  /* ---------- A. 내 집 ---------- */
  const r0 = API.open('home-1');
  ok('내 집 열림 — open() ok · kind me', r0.ok && r0.kind === 'me' && API.isOpen());
  const vMe0 = API.getView('home-1');
  ok('내 집 뷰 — editable true · 오늘 방문자 ≥2(주민 모의 1~4 + 나) · 방문 기록에 내 입장 1줄',
    vMe0.editable === true && vMe0.todayVisitors >= 2 && vMe0.log.length >= 1 && /님이 집에 들어왔어요/.test(vMe0.log[0].text) && /^\d{2}:\d{2}$/.test(vMe0.log[0].t));
  ok('내 집 배너 — 대표 펫(강아지 dog_happy.webp) · 집 색 테마(--v152mh-roof #D9534F · --v152mh-tint · --v152mh-wall) · 한 줄 소개',
    !!body().querySelector('.v152mh-banner[style*="--v152mh-roof:#D9534F"]') && !!body().querySelector('.v152mh-banner[style*="--v152mh-tint:#D9534F33"]') &&
    !!body().querySelector('.v152mh-avatar img[src*="dog_happy.webp"]') && body().querySelector('.v152mh-greet').textContent === vMe0.greeting);
  ok('배너 테마 CSS — border-top 이 var(--v152mh-roof) 를 쓴다(!important shorthand 가 인라인 색을 덮지 않게)',
    /\.v152mh-banner\s*\{[^}]*border-top:\s*6px solid var\(--v152mh-roof, #D9534F\) !important/.test(CSS) && /\.v152mh-banner\s*\{[^}]*var\(--v152mh-tint/.test(CSS) && /\.v152mh-avatar\s*\{[^}]*var\(--v152mh-wall/.test(CSS));
  ok('내 집 통계 2칸 — 오늘 방문자 · 받은 하트 (우정 칸 없음)', body().querySelectorAll('.v152mh-stat').length === 2 && /오늘 방문자/.test(body().querySelector('.v152mh-stat').textContent) && /받은 하트/.test(body().querySelectorAll('.v152mh-stat')[1].textContent));
  ok('내 집 ① 이름/인사말 — 입력 2개 + 저장 버튼 · 초기값 = 집 이름(해님 언덕)',
    doc.getElementById('v152mhName').value === '해님 언덕' && !!doc.getElementById('v152mhGreet').value && !!body().querySelector('[data-v152mh-act="save-home"]'));
  ok('내 집 ② 스와치 — 지붕 8색 + 문패 보석 8색 · 기본 선택 1개씩 aria-pressed=true',
    body().querySelectorAll('[data-v152mh-act="pick-roof"]').length === 8 && body().querySelectorAll('[data-v152mh-act="pick-gem"]').length === 8 &&
    body().querySelectorAll('[data-v152mh-act="pick-roof"][aria-pressed="true"]').length === 1 && body().querySelectorAll('[data-v152mh-act="pick-gem"][aria-pressed="true"]').length === 1);
  ok('내 집 ③ 오늘 방문 기록 — 로그 li 개수 = 오늘 방문 기록 · 시간 표시', body().querySelectorAll('.v152mh-log li').length === Math.min(12, vMe0.log.length) && !!body().querySelector('.v152mh-log li time'));
  ok('내 집에는 하트/선물/방명록 없음', !body().querySelector('[data-v152mh-act="like"]') && !body().querySelector('[data-v152mh-act="gift"]') && !doc.getElementById('v152mhNote'));

  /* 이름/인사말 저장 */
  doc.getElementById('v152mhName').value = '  승철의   아지트  ';
  doc.getElementById('v152mhGreet').value = '언제든 놀러 오세요! 따뜻한 차 준비!';
  const up0 = sfx.upgrade;
  click('[data-v152mh-act="save-home"]');
  const vMe1 = API.getView('home-1');
  ok('집 이름 저장 — 공백 정리 · 한글 그대로 · 뷰/배너 반영', vMe1.name === '승철의 아지트' && body().querySelector('.v152mh-hname').textContent === '승철의 아지트' && doc.getElementById('v152mhTitle').textContent === '승철의 아지트 · 내 집');
  ok('인사말 저장 — 배너 반영 · 상태 메시지 · upgrade SFX',
    body().querySelector('.v152mh-greet').textContent === '언제든 놀러 오세요! 따뜻한 차 준비!' && doc.getElementById('v152mhMsg').textContent === '집 이름과 인사말을 저장했어요!' && sfx.upgrade === up0 + 1);

  /* 길이 제한 */
  const longName = '가나다라마바사아자차카타파하추가';   /* 16자 */
  const rSave = API.saveHome(0, { name: longName, greeting: '1234567890'.repeat(5) });
  ok('집 이름 14자 · 인사말 40자 제한', rSave.ok && rSave.name.length === 14 && rSave.greeting.length === 40, { n: rSave.name.length, g: rSave.greeting.length });
  const rSaveBlank = API.saveHome(0, { name: '   ', greeting: '' });
  ok('빈 이름 → 기본 집 이름(해님 언덕) · 빈 인사말 → 기본 인사말', rSaveBlank.ok && rSaveBlank.name === '해님 언덕' && rSaveBlank.greeting === '우리 집에 놀러 와 주셔서 고마워요!');
  ok('다른 집 편집 거부 — not-mine', API.saveHome(1, { name: 'x' }).reason === 'not-mine' && API.saveHome(6, { name: 'x' }).reason === 'not-mine' && API.saveHome('nope', {}).reason === 'unknown');

  /* 색 선택 — 드래프트 보존 + 스와치 + 반영 */
  API.open('home-1');
  doc.getElementById('v152mhName').value = '임시 이름';
  doc.getElementById('v152mhName').dispatchEvent(new win.Event('input', { bubbles: true }));
  click('[data-v152mh-act="pick-roof"][data-v152mh-color="#3F6FB5"]');
  const vMe2 = API.getView('home-1');
  ok('지붕 색 선택 — #3F6FB5 반영 · 스와치 on/aria-pressed · 배너 테마 갱신',
    vMe2.roof === '#3F6FB5' && body().querySelector('[data-v152mh-act="pick-roof"][data-v152mh-color="#3F6FB5"]').classList.contains('on') &&
    body().querySelector('[data-v152mh-act="pick-roof"][data-v152mh-color="#3F6FB5"]').getAttribute('aria-pressed') === 'true' &&
    /#3F6FB5/.test(body().querySelector('.v152mh-banner').getAttribute('style')));
  ok('스와치 클릭 후에도 입력 중이던 이름 드래프트 보존', doc.getElementById('v152mhName').value === '임시 이름');
  click('[data-v152mh-act="pick-gem"][data-v152mh-color="#FF7FA8"]');
  ok('문패 보석 색 선택 — #FF7FA8 반영', API.getView('home-1').gem === '#FF7FA8' && body().querySelector('[data-v152mh-act="pick-gem"][data-v152mh-color="#FF7FA8"]').classList.contains('on'));
  ok('색 검증 — 팔레트 밖 값(#000000·red) 거부 · 부분 패치 허용 · 남의 집 거부',
    API.setColors(0, { roof: '#000000' }).reason === 'bad-color' && API.setColors(0, { roof: 'red' }).reason === 'bad-color' &&
    API.setColors(0, { gem: '#FFD45E' }).ok === true && API.setColors(1, { roof: '#3F6FB5' }).reason === 'not-mine' && API.setColors(9, { roof: '#3F6FB5' }).reason === 'unknown');
  ok('내 집 하트/선물/방명록 거부 — self', API.like(0).reason === 'self' && API.gift(0).reason === 'self' && API.addNote(0, 'hi').reason === 'self');
  API.close();

  /* ---------- B. 친구 집 ---------- */
  API.setToday('2026-12-31');
  API.open('home-2');
  const vP0 = API.getView('home-2');
  ok('친구 집 열림 — 제목 "하늘님의 집" · 배지 "친구 집" · kind chip', doc.getElementById('v152mhTitle').textContent === '하늘님의 집' && body().querySelector('.v152mh-kind').textContent === '친구 집' && body().querySelector('.v152mh-kind').classList.contains('k-peer'));
  ok('친구 집 통계 3칸 — 오늘 방문자(모의 1~5 + 내 방문 1) · 하트(기본 1) · 우정 0',
    body().querySelectorAll('.v152mh-stat').length === 3 && vP0.todayVisitors === 1 + 1 && vP0.likes === 1 && vP0.friendship === 0 && body().querySelectorAll('.v152mh-stat')[1].textContent.indexOf('1') >= 0,
    { tv: vP0.todayVisitors, likes: vP0.likes });
  ok('친구 집 배너 — 고양이(cat_happy.webp) · 한 줄 소개 기본값 · 테마 #2E9E8F', !!body().querySelector('.v152mh-avatar img[src*="cat_happy.webp"]') && vP0.greeting === '함께 노는 시간이 제일 좋아요!' && /#2E9E8F/.test(body().querySelector('.v152mh-banner').getAttribute('style')));
  ok('친구 집 3버튼 — 하트(활성) · 간식 선물(활성) · 방명록 입력 + 남기기',
    !!body().querySelector('[data-v152mh-act="like"]:not([disabled])') && !!body().querySelector('[data-v152mh-act="gift"]:not([disabled])') && !!doc.getElementById('v152mhNote') && !!body().querySelector('[data-v152mh-act="note-submit"]'));
  ok('하트 버튼 문구 — "하트 누르기" + "+1" · 선물 버튼 "간식 선물 주기" + "+10 코인"',
    /하트 누르기/.test(body().querySelector('[data-v152mh-act="like"]').textContent) && /\+1/.test(body().querySelector('[data-v152mh-act="like"]').textContent) &&
    /간식 선물 주기/.test(body().querySelector('[data-v152mh-act="gift"]').textContent) && /\+10 코인/.test(body().querySelector('[data-v152mh-act="gift"]').textContent));

  /* 하트 — 하루 1회/집 */
  const bell0 = sfx.cafeBell;
  click('[data-v152mh-act="like"]');
  const vP1 = API.getView('home-2');
  ok('하트 누르기 — +1 (1→2) · likedToday · 버튼 disabled "오늘 하트 완료" · 메시지',
    vP1.likedToday === true && vP1.likes === 2 && !!body().querySelector('[data-v152mh-act="like"][disabled]') && /오늘 하트 완료/.test(body().querySelector('[data-v152mh-act="like"]').textContent) &&
    doc.getElementById('v152mhMsg').textContent === '하트를 눌렀어요! ♥ 2' && sfx.cafeBell > bell0);
  const lk2 = API.like('home-2');
  ok('하트 중복 방어 — 같은 날 두 번째 already · 수 그대로 2', lk2.ok === false && lk2.reason === 'already' && lk2.likes === 2 && API.getView('home-2').likes === 2);
  click('[data-v152mh-act="like"]');   /* disabled 버튼 클릭 — 무동작 */
  ok('비활성 하트 버튼 클릭은 무동작 — 수 불변', API.getView('home-2').likes === 2);

  /* 선물 — 하루 1회/집 · 서로 코인/우정 */
  const coins0 = CPL.game.coins;
  const up1 = sfx.upgrade;
  click('[data-v152mh-act="gift"]');
  const vP2 = API.getView('home-2');
  ok('간식 선물 — 내 코인 +10 (120→130) · 우정 +2 · 집 코인 +10 · 버튼 disabled "오늘 선물 완료"',
    CPL.game.coins === coins0 + 10 && vP2.friendship === 2 && vP2.houseCoins === 10 && vP2.giftedToday === true &&
    !!body().querySelector('[data-v152mh-act="gift"][disabled]') && /오늘 선물 완료/.test(body().querySelector('[data-v152mh-act="gift"]').textContent) &&
    doc.getElementById('v152mhMsg').textContent === '간식을 선물했어요! 코인 +10 · 우정 +2' && sfx.upgrade > up1);
  const gf2 = API.gift('home-2');
  ok('선물 중복 방어 — 같은 날 두 번째 already · 코인/우정 불변', gf2.ok === false && gf2.reason === 'already' && CPL.game.coins === coins0 + 10 && API.getView('home-2').friendship === 2 && API.getView('home-2').houseCoins === 10);
  ok('하트/선물은 집마다 독립 — 다른 친구 집(바다)은 아직 가능', API.getView('home-3').likedToday === false && API.getView('home-3').giftedToday === false && API.like(2).ok === true && API.like(2).reason === 'already');
  ok('빈 집 하트/선물/방명록 거부 — empty', API.like(6).reason === 'empty' && API.gift(6).reason === 'empty' && API.addNote(6, 'hi').reason === 'empty' && API.like(7).reason === 'empty');

  /* 다음 날 — 다시 1회씩 */
  API.setToday('2027-01-01');
  const vP3 = API.getView('home-2');
  ok('날짜가 바뀌면 하트/선물 다시 가능 — likedToday/giftedToday false', vP3.likedToday === false && vP3.giftedToday === false && vP3.likes === 2);
  const lkN = API.like('home-2');
  const gfN = API.gift('home-2');
  ok('다음 날 하트 +1(2→3) · 선물 다시 코인 +10(130→140)·우정 2→4', lkN.ok === true && lkN.likes === 3 && gfN.ok === true && gfN.friendship === 4 && CPL.game.coins === 140 && API.getView('home-2').houseCoins === 20);
  API.close();

  /* ---------- C. 마을 주민 집 ---------- */
  API.open('home-4');
  const vV = API.getView('home-4');
  ok('마을 주민 집 — 제목 "몽글이님의 집" · 배지 "마을 주민" · 기본 하트 3(3 + index 3%3 = 3)',
    doc.getElementById('v152mhTitle').textContent === '몽글이님의 집' && body().querySelector('.v152mh-kind').textContent === '마을 주민' && body().querySelector('.v152mh-kind').classList.contains('k-villager') && vV.likes === 3 && !!body().querySelector('[data-v152mh-act="like"]') && !!body().querySelector('[data-v152mh-act="gift"]'));
  API.close();

  /* ---------- D. 빈 집 ---------- */
  API.open('home-7');
  const vE = API.getView('home-7');
  ok('빈 집 — 제목 "이끼 언덕 · 빈 집" · 배지 "빈 집" · 안내 문구 · 하트/선물/방명록 없음',
    doc.getElementById('v152mhTitle').textContent === '이끼 언덕 · 빈 집' && body().querySelector('.v152mh-kind').textContent === '빈 집' &&
    !!body().querySelector('.v152mh-empty') && /아직 주인이 없는 빈 집이에요/.test(body().querySelector('.v152mh-empty b').textContent) &&
    !body().querySelector('[data-v152mh-act="like"]') && !body().querySelector('[data-v152mh-act="gift"]') && !doc.getElementById('v152mhNote') && vE.kind === 'empty' && vE.todayVisitors === 0);
  API.close();

  /* ---------- E. 방명록 ---------- */
  API.open('home-2');
  /* 빈/공백 거부 */
  doc.getElementById('v152mhNote').value = '   ';
  click('[data-v152mh-act="note-submit"]');
  ok('빈 방명록 거부 — 메시지 "한 줄 내용을 적어 주세요." · 개수 0', doc.getElementById('v152mhMsg').textContent === '한 줄 내용을 적어 주세요.' && API.getView('home-2').notes.length === 0);
  ok('addNote 빈 문자열·null 거부 — empty-text', API.addNote('home-2', '').reason === 'empty-text' && API.addNote('home-2', '   \n\t ').reason === 'empty-text' && API.addNote('home-2', null).reason === 'empty-text');
  /* 정상 */
  doc.getElementById('v152mhNote').value = '안녕! 나중에 같이 놀아요';
  doc.getElementById('v152mhNote').dispatchEvent(new win.Event('input', { bubbles: true }));
  click('[data-v152mh-act="note-submit"]');
  const vN1 = API.getView('home-2');
  ok('방명록 남기기 — notes 1 · from 승철 · text 그대로 · 입력칸 비워짐 · 메시지',
    vN1.notes.length === 1 && vN1.notes[0].from === '승철' && vN1.notes[0].text === '안녕! 나중에 같이 놀아요' && doc.getElementById('v152mhNote').value === '' &&
    doc.getElementById('v152mhMsg').textContent === '방명록을 남겼어요!' && body().querySelectorAll('.v152mh-note').length === 1);
  /* 길이 제한 */
  const rLong = API.addNote('home-2', '가'.repeat(80));
  ok('방명록 길이 제한 — 80자 → 40자로 잘림', rLong.ok === true && rLong.entry.text.length === 40 && rLong.entry.text === '가'.repeat(40));
  /* 이스케이프 — 저장은 원문, 렌더는 텍스트 */
  const xss = '<img src=x onerror="window.__xss=1"><script>window.__xss=2<\/script>';
  const rX = API.addNote('home-2', xss);
  ok('방명록 이스케이프 ① 저장은 정제 원문(앞 40자)', rX.ok === true && rX.entry.text === xss.slice(0, 40), rX.entry.text);
  API.open('home-2');
  const xssNodes = body().querySelectorAll('.v152mh-notes img, .v152mh-notes script');
  const firstP = body().querySelector('.v152mh-note p');
  ok('방명록 이스케이프 ② 렌더 시 img/script 요소 생성 0 · textContent 로만 표시', xssNodes.length === 0 && firstP.textContent === rX.entry.text && !firstP.querySelector('img') && win.__xss === undefined);
  const rB = API.addNote('home-2', '<b>bold</b> & "quote" \'x\'');
  API.open('home-2');
  const p2 = body().querySelector('.v152mh-note p');
  ok('방명록 이스케이프 ③ <b> 태그도 요소가 아닌 글자로 · &와 따옴표 그대로', p2.textContent === '<b>bold</b> & "quote" \'x\'' && !p2.querySelector('b') && p2.innerHTML.indexOf('<b>') < 0 && rB.ok === true);
  /* 최신 우선 + 10개 캡 */
  API.setToday('2027-01-02');
  for (let i = 1; i <= 12; i++) API.addNote('home-2', '메시지 ' + i);
  const vN2 = API.getView('home-2');
  ok('방명록 최신 우선 · 10개 캡 — 12개 더해도 10개 · 맨 앞이 마지막 "메시지 12"', vN2.notes.length === 10 && vN2.notes[0].text === '메시지 12' && vN2.notes[9].text === '메시지 3', { n: vN2.notes.length, first: vN2.notes[0].text, last: vN2.notes[9].text });
  API.open('home-2');
  ok('방명록 목록 렌더 — 10개 · 최신 항목이 먼저 보인다', body().querySelectorAll('.v152mh-note').length === 10 && body().querySelector('.v152mh-note p').textContent === '메시지 12' && body().querySelector('.v152mh-sec-t em').textContent === '10개');
  API.close();

  /* ---------- F. 방문 기록/방문자 수 ---------- */
  API.setToday('2027-01-03');
  const vBefore = API.getView('home-3');
  const tv0 = vBefore.todayVisitors;
  API.open('home-3');
  const vAfter = API.getView('home-3');
  ok('친구 집 방문 시 오늘 방문자 +1 (방문할 때마다 누적)', vAfter.todayVisitors === tv0 + 1 && API.recordVisit('home-3') === tv0 + 2 && API.getView('home-3').todayVisitors === tv0 + 2, { tv0, after: vAfter.todayVisitors });
  ok('빈 집 recordVisit 은 null (기록 없음)', API.recordVisit('home-7') === null);
  API.close();

  /* ---------- G. 내 집 방문 기록 — 열면 1명 증가 ---------- */
  API.setToday('2027-01-04');
  API.open('home-1');
  const tvMe1 = API.getView('home-1').todayVisitors;
  API.close();
  API.open('home-1');
  const tvMe2 = API.getView('home-1').todayVisitors;
  ok('내 집 — 열 때마다 오늘 방문자 1명 증가 · 로그 맨 앞이 내 입장', tvMe2 === tvMe1 + 1 && API.getView('home-1').log[0].text === '승철님이 집에 들어왔어요' && API.getView('home-1').log[0].who === '승철');
  API.close();

  win.close();
}

/* ================================================================ [4] 세이브 호환 (D.game.myhome) */
section('[4] 세이브 호환 — D.defaultGame/D.load/D.reset 래핑 · myhome 하위 키 · 재로드 보존 · __proto__ 안전');
{
  /* 래핑 타이밍 — petland.js 의 DOMContentLoaded(D.load) 보다 먼저, 스크립트 실행 즉시 */
  const env0 = makeEnv();
  env0.win.eval(MOD);
  const pre = env0.CPL;
  ok('스크립트 실행 즉시 래핑 — DCL 이전에 defaultGame/load/reset __v152mh · game.myhome 생성',
    pre.defaultGame.__v152mh === true && pre.load.__v152mh === true && pre.reset.__v152mh === true &&
    !!pre.game.myhome && typeof pre.game.myhome.plots === 'object' && pre.MyHomeVisit.stats().booted === false);
  env0.doc.dispatchEvent(new env0.win.Event('DOMContentLoaded'));
  ok('DCL 후 boot — booted true · myhome 유지', pre.MyHomeVisit.stats().booted === true && !!pre.game.myhome);
  env0.win.close();

  const env = makeEnv();
  const { win, CPL } = env;
  const VE = makeVEStub();
  win.VillageExpand = VE; CPL.VillageExpand = VE;
  const API = bootEnv(env);
  API.setToday('2026-12-31');

  ok('D.defaultGame 래핑 — __v152mh · 원본 보관 · 반환값에 myhome { v:1, plots:{} }',
    CPL.defaultGame.__v152mh === true && typeof CPL.defaultGame.__v152mhOrig === 'function' &&
    (() => { const g = CPL.defaultGame(); return g && g.myhome && g.myhome.v === 1 && typeof g.myhome.plots === 'object'; })());
  ok('D.load 래핑 — __v152mh · 호출 후 game.myhome 보장', CPL.load.__v152mh === true && (CPL.load(), !!(CPL.game && CPL.game.myhome && typeof CPL.game.myhome.plots === 'object')));
  ok('D.reset 래핑 — __v152mh · 호출 후 game.myhome 보장', CPL.reset.__v152mh === true && (CPL.reset(), !!(CPL.game && CPL.game.myhome && typeof CPL.game.myhome.plots === 'object')));
  const origDG = CPL.defaultGame.__v152mhOrig;
  API.boot(); API.wrapSaveModel();
  ok('부팅 재호출 멱등 — defaultGame/load/reset 중복 래핑 0 (원본 참조 그대로)', CPL.defaultGame.__v152mhOrig === origDG && CPL.load.__v152mhOrig && CPL.reset.__v152mhOrig && Object.keys(CPL.defaultGame).length === 0 || CPL.defaultGame.__v152mhOrig === origDG);

  /* 데이터 쌓기 */
  API.like('home-2');
  API.gift('home-2');
  API.addNote('home-2', '재로드 후에도 남아 있어야 해');
  API.saveHome(0, { name: '재로드 집', greeting: '또 만나요' });
  API.setColors(0, { roof: '#6B4FA8', gem: '#9BE07A' });
  const snap = JSON.parse(JSON.stringify(CPL.game));
  ok('저장 스냅샷 — myhome.plots 안에만 기록(home-1·home-2) · SAVE_KEY 외 전용 키 없음',
    !!snap.myhome && !!snap.myhome.plots['home-1'] && snap.myhome.plots['home-1'].name === '재로드 집' && snap.myhome.plots['home-1'].roof === '#6B4FA8' &&
    snap.myhome.plots['home-2'].likes === 2 && snap.myhome.plots['home-2'].friendship === 2 && snap.myhome.plots['home-2'].notes[0].text === '재로드 후에도 남아 있어야 해');

  /* 실제 D.load 와 같은 방식으로 재구성: defaultGame() + 저장 키 복사 */
  CPL.game = CPL.defaultGame();
  Object.keys(CPL.game).forEach(k => { if (Object.prototype.hasOwnProperty.call(snap, k)) CPL.game[k] = snap[k]; });
  const v1 = API.getView('home-2');
  const v0 = API.getView('home-1');
  ok('재로드 후 복원 — 하트 2·likedToday·선물 우정 2·방명록·집 이름·색 모두 유지',
    v1.likes === 2 && v1.likedToday === true && v1.giftedToday === true && v1.friendship === 2 && v1.notes[0].text === '재로드 후에도 남아 있어야 해' &&
    v0.name === '재로드 집' && v0.greeting === '또 만나요' && v0.roof === '#6B4FA8' && v0.gem === '#9BE07A');
  ok('재로드 후 중복 방어 유지 — 같은 날 하트/선물 already', API.like('home-2').reason === 'already' && API.gift('home-2').reason === 'already');

  /* 구 세이브 호환 — myhome 키가 아예 없는 세이브에서도 기본값 */
  CPL.game = { coins: 5, playerName: '구세이브', party: [], captured: [], version: 37 };
  ok('구 세이브(myhome 없음) — getView 안전 · myhome 자동 생성 0(읽기 전용) 후 쓰기 시 생성',
    (() => { const g = API.getView('home-1'); return !!g && g.kind === 'me' && g.name === '해님 언덕' && CPL.game.myhome === undefined; })() &&
    (API.like('home-2'), !!CPL.game.myhome && CPL.game.myhome.plots['home-2'].likes === 2));
  /* 손상된 myhome */
  CPL.game.myhome = 'broken';
  API.ensureMyHome();
  ok('손상된 myhome(문자열) → 기본 구조로 복구', CPL.game.myhome && typeof CPL.game.myhome === 'object' && CPL.game.myhome.v === 1 && typeof CPL.game.myhome.plots === 'object');
  CPL.game.myhome = { v: 1, plots: { 'home-2': { likes: 'NaN', notes: 'nope', friendship: null } } };
  ok('손상 레코드 내성 — likes/notes/friendship 비정상값에도 예외 0', (() => { const v = API.getView('home-2'); return v && v.likes === 1 && Array.isArray(v.notes) && v.notes.length === 0 && v.friendship === 0; })());

  /* __proto__ 안전 */
  ok('__proto__/constructor 안전 — getView·like·addNote·saveHome 모두 무해',
    API.getView('__proto__') === null && API.getView('constructor') === null && API.like('__proto__').reason === 'unknown' && API.addNote('__proto__', 'x').reason === 'unknown' && API.saveHome('__proto__', { name: 'x' }).reason === 'unknown' && !({}).polluted);

  win.close();
}

/* ================================================================ [5] SfxJuice — 호출/미존재 무해 */
section('[5] SfxJuice — uiClick · cafeBell · upgrade 호출 · 미존재 시 무해 no-op');
{
  /* A. SfxJuice 있는 환경 */
  const env = makeEnv();
  const { win, doc, CPL } = env;
  const VE = makeVEStub(); win.VillageExpand = VE; CPL.VillageExpand = VE;
  const API = bootEnv(env);
  API.setToday('2026-12-31');
  const s0 = Object.assign({}, env.sfx);
  API.probe(VE.plots[0].door.x, VE.plots[0].door.z);
  doc.getElementById('v152mhCtx').click();               /* uiClick + cafeBell(open) */
  ok('open — context 클릭 uiClick + open 초인종 cafeBell 각 1회', env.sfx.cafeBell === s0.cafeBell + 1 && env.sfx.uiClick === s0.uiClick + 1, env.sfx);
  API.close();
  const s1 = Object.assign({}, env.sfx);
  doc.querySelector('#v152mhClose') || null;
  /* like → uiClick + cafeBell (버튼 클릭) */
  API.open('home-2');
  const s2 = Object.assign({}, env.sfx);
  doc.getElementById('v152mhBody').querySelector('[data-v152mh-act="like"]').click();
  ok('like 클릭 — cafeBell 호출', env.sfx.cafeBell === s2.cafeBell + 1);
  const s3 = Object.assign({}, env.sfx);
  doc.getElementById('v152mhBody').querySelector('[data-v152mh-act="gift"]').click();
  ok('gift 클릭 — upgrade 호출', env.sfx.upgrade === s3.upgrade + 1, env.sfx);
  API.close();
  ok('SfxJuice 카운터 최소 1씩 기록', env.sfx.uiClick > 0 && env.sfx.cafeBell > 0 && env.sfx.upgrade > 0 && s1.uiClick >= s0.uiClick);
  win.close();

  /* B. SfxJuice 없는 환경 — no-op · 예외 0 */
  const env2 = makeEnv({ sfx: false });
  const { win: win2, CPL: CPL2 } = env2;
  const VE2 = makeVEStub(); win2.VillageExpand = VE2; CPL2.VillageExpand = VE2;
  const API2 = bootEnv(env2);
  API2.setToday('2026-12-31');
  let thrown = false, r = {};
  try {
    r = Object.assign({}, API2.open('home-2'));
    r.like = API2.like('home-2'); r.gift = API2.gift('home-2'); r.note = API2.addNote('home-2', 'sfx 없이도');
    r.save = API2.saveHome(0, { name: '조용한 집' }); r.col = API2.setColors(0, { roof: '#2E9E8F' }); r.close = API2.close();
  } catch (e) { thrown = true; }
  ok('SfxJuice 없음 — 모든 동작 예외 0 · 정상 결과', thrown === false && r.like.ok === true && r.gift.ok === true && r.note.ok === true && r.save.ok === true && r.col.ok === true);
  ok('SfxJuice 없음 — stats().sfx === false', API2.stats().sfx === false);
  win2.close();
}

/* ================================================================ [6] 폴백 — VillageExpand 미로드/예외 · 문서 없는 샌드박스 */
section('[6] 폴백 — VillageExpand 미로드 · 예외 · 문서 없는 vm 샌드박스 안전');
{
  /* A. jsdom 에서 VillageExpand 삭제 */
  const env = makeEnv();
  const { win, doc, CPL, W } = env;
  const API = bootEnv(env);
  API.setToday('2026-12-31');
  ok('VillageExpand 없음 — stats().source = fallback · plotList 8채', API.stats().source === 'fallback' && API.plotList().length === 8);

  const fb = API.fallbackPlots ? API.fallbackPlots() : null;
  const d1 = API.doorOf(41, 10.5);
  const h0 = API.nearestAt(d1.x, d1.z);
  ok('폴백 근접 판정 — home-1 문 앞 → index 0 · kind me · name 승철 · source fallback', !!h0 && h0.index === 0 && h0.id === 'home-1' && h0.kind === 'me' && h0.name === '승철' && h0.source === 'fallback');

  const d2 = API.doorOf(15, 26);
  W.field.player.x = d2.x; W.field.player.z = d2.z;
  W.updateField(0.2, { x: 0, z: 0 });
  const btn = doc.getElementById('v152mhCtx');
  ok('폴백 컨텍스트 버튼 — home-2 문 앞 → "몽글이님 집 놀러 가기!" (마을 주민 1번)', btn.classList.contains('show') && btn.querySelector('.v152mh-ctx-title').textContent === '몽글이님 집 놀러 가기!' && btn.getAttribute('data-kind') === 'villager' && btn.getAttribute('data-plot') === 'home-2');

  const d5 = API.doorOf(-23, 13);   /* home-5 = index 4 → 폴백에선 빈 집 */
  API.probe(d5.x, d5.z);
  ok('폴백 빈 집 — home-5 문 앞 → "빈 집 둘러보기"', btn.querySelector('.v152mh-ctx-title').textContent === '빈 집 둘러보기' && btn.getAttribute('data-kind') === 'empty');

  /* 폴백으로 모달 열기 — 빈 집 → 안내 */
  btn.click();
  ok('폴백에서도 방문 모달 — 빈 집 안내 · 제목 "솔바람 언덕 · 빈 집"', API.isOpen() && doc.getElementById('v152mhTitle').textContent === '솔바람 언덕 · 빈 집' && !!doc.querySelector('#v152mhBody .v152mh-empty'));
  API.close();

  /* VillageExpand 가 예외를 던져도 폴백 */
  CPL.VillageExpand = { plots: [], nearestPlot() { throw new Error('boom'); } };
  const d3 = API.doorOf(12.2, 39.4);
  const hEx = API.nearestAt(d3.x, d3.z);
  ok('VillageExpand.nearestPlot 예외 → 크래시 없이 내장 좌표 폴백(index 2 달이)', !!hEx && hEx.index === 2 && hEx.kind === 'villager' && hEx.name === '달이' && hEx.source === 'fallback', hEx);
  ok('nearestPlot 이 함수가 아니어도 안전', (() => { CPL.VillageExpand = { plots: [] }; const h = API.nearestAt(d1.x, d1.z); return !!h && h.id === 'home-1'; })());
  win.close();

  /* B. 문서 없는 vm 샌드박스 — 부팅 없이 API·폴백만 안전 */
  const sandbox = {
    console, Math, JSON, Date, Number, String, Array, Object, isFinite, isNaN, parseInt, parseFloat, RegExp,
    CPL: { game: { coins: 50, playerName: '테스터', party: [], captured: [] }, save() { return true; } }
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  let vmThrown = false;
  try { vm.runInContext(MOD, ctx, { filename: 'petland-v152-myhome-visit.js' }); } catch (e) { vmThrown = true; console.log(String(e && e.stack || e)); }
  const VAPI = sandbox.CPL && sandbox.CPL.MyHomeVisit;
  ok('문서 없는 vm — 로드 예외 0 · MyHomeVisit 노출 · booted false', vmThrown === false && !!VAPI && VAPI.version === 152 && VAPI.stats().booted === false);
  const vd = VAPI.doorOf(15, 26);
  const vh = VAPI.nearestAt(vd.x, vd.z);
  ok('문서 없는 vm — nearestAt 폴백 동작 · getView 동작', !!vh && vh.id === 'home-2' && vh.kind === 'villager' && vh.name === '몽글이' && VAPI.getView('home-2').title === '몽글이님의 집');
  let vmAct = null;
  try { vmAct = VAPI.like('home-2'); } catch (e) { vmAct = null; }
  ok('문서 없는 vm — like/save() 안전 · D.game.myhome 기록', !!vmAct && vmAct.ok === true && sandbox.CPL.game.myhome.plots['home-2'].likes === 5);
  ok('문서 없는 vm — probe/ensureDom 은 문서 없이 false 반환(예외 0)', VAPI.probe(0, 0) === null && VAPI.ensureDom() === false && VAPI.installCss() === false);
  ok('문서 없는 vm — getView("__proto__") null · VILLAGERS 3명', VAPI.getView('__proto__') === null && VAPI.VILLAGERS.length === 3);
}

/* ================================================================ 결과 */
console.log('\n==============================');
console.log('v152 myhome-visit 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exitCode = 1; }
