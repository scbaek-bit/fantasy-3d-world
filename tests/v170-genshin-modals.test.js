/* v170 2차-3 — 44525~44529 오락실 파크 · 경품 교환소 · 공통 모달 「원신 스타일」 대통일 + 주사위/캡슐 뽑기 "짜잔!" 연출
   실행: node tests/v170-genshin-modals.test.js   (Node + jsdom · Playwright/브라우저/스크린샷 미사용)
   검증:
   A. node --check(파크 · v96-meta) · 신규 CSS(style-v170-genshin-modals.css) 존재 · 중괄호 균형 · 외부 요청 0 · index.html 링크 1줄(v170 아쿠아 모달 CSS 앞)
      · 다크 슬레이트 rgba(16,24,38,.88~.94) + 얇은 골드 림 rgba(232,199,122,.48) + 크림 #F5ECD6 / 골드 #FFE27A · backdrop-filter: none
      · 모든 규칙이 `html body:not(#v170ga):not(#v170gb):not(#v170gc)` 특이도 접두사 사용
   B. 대상 모달 커버리지 — 경품 교환소(.v96-modal) · 오락실 허브 · 오락실 파크 · 상점 · 미니게임 보상 카드
   C. 44525 경품 교환소 — 닫기 × 안전 여백(우 16 · 상 15 · 40×40) · 스크롤바 4px 얇은 골드 · 오락실 티켓↔뽑기권 아이콘/라벨 분리
   D. 44527 주사위 보드 — 거대 주사위 축소(scale .64) · 단계 배지(pk-board-step) · 착지 반짝(is-land) · "짜잔!" 결과 카드/효과음
   E. 44529 캡슐 뽑기 — 다크 슬레이트 + 골드 글로우 쇼케이스 · 빛 번쩍(pk-flash) · "짜잔!" 리빌 카드(pk-tada) · 효과음 연결
   F. 유지 계약 — v144 파크 코어/타이밍 문자열 보존 · SAVE_KEY/SAVE_VERSION 무접촉
   G. jsdom 실동작 — open('dice')/open('gacha') · #pkStep · 지갑 라벨(뽑기권/코인) · rollDice/pullGacha 코어 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

const CSS_PATH = 'style-v170-genshin-modals.css';
const CSS = read(CSS_PATH);
const CSS144 = read('style-v144-park.css');
const PARK = read('js/petland-arcade-park.js');
const META = read('js/petland-v96-meta.js');
const HTML = read('index.html');
const PREFIX = 'html body:not(#v170ga):not(#v170gb):not(#v170gc)';

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function sha(r) { return crypto.createHash('sha256').update(fs.readFileSync(P(r))).digest('hex'); }

/* ================================================================ A) 문법 · 파일 · index 링크 · 토큰 */
console.log('\n=== [A] 문법 · style-v170-genshin-modals.css · index 링크 · 원신 토큰 ===');
{
  let syn = true, err = '';
  for (const f of ['js/petland-arcade-park.js', 'js/petland-v96-meta.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err += f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  try { new vm.Script(META, { filename: 'v96-meta' }); } catch (e) { syn = false; err += 'vm:' + e.message; }
  ok('node --check — petland-arcade-park.js · petland-v96-meta.js', syn, err || undefined);

  ok('신규 CSS 존재 — style-v170-genshin-modals.css', fs.existsSync(P(CSS_PATH)));
  const ob = (CSS.match(/\{/g) || []).length, cb = (CSS.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형 (250쌍 이상)', ob === cb && ob >= 250, { ob, cb });
  ok('CSS 외부 요청 0 — @import 0 · http(s) url() 0', !/@import/i.test(CSS) && !/url\(\s*["']?https?:/i.test(CSS) && !/fonts\./.test(CSS));
  ok('index.html — style-v170-genshin-modals.css?v=185 정확히 1회 · v169 아쿠아 HUD 링크 바로 다음 · v170 아쿠아 모달 CSS 바로 앞',
    (HTML.match(/style-v170-genshin-modals\.css/g) || []).length === 1 &&
    HTML.includes('<link rel="stylesheet" href="style-v169-aqua-genshin.css?v=185">\n<link rel="stylesheet" href="style-v170-genshin-modals.css?v=185">\n<link rel="stylesheet" href="style-v170-aqua-modals.css?v=185">\n<link rel="stylesheet" href="style-v171-hud-map.css?v=185">\n<link rel="stylesheet" href="style-v171-field-modals.css?v=185">\n<link rel="stylesheet" href="style-v171-aqua-root.css?v=185">\n<link rel="stylesheet" href="style-v172-cream-sweep.css?v=185">\n<link rel="stylesheet" href="style-v172-minigame-ui.css?v=185">\n<link rel="stylesheet" href="style-v172-light-sweep.css?v=185">\n</head>'));

  /* 승인 토큰 (#70579) */
  ok('다크 슬레이트 글래스 rgba(16, 24, 38, .94)', CSS.includes('rgba(16, 24, 38, .94)'));
  ok('얇은 골드 림 rgba(232, 199, 122, .48)', CSS.includes('--v170g-rim: rgba(232, 199, 122, .48)'));
  ok('크림 텍스트 #F5ECD6 · 골드 텍스트 #FFE27A', CSS.includes('--v170g-cream: #F5ECD6') && CSS.includes('--v170g-gold: #FFE27A'));
  ok('60fps 보호 — backdrop-filter: none !important 규칙 존재 · 이 파일에 backdrop-filter: blur 0', (CSS.match(/backdrop-filter:\s*none\s*!important/g) || []).length >= 6 && !/backdrop-filter:\s*blur/i.test(CSS));

  /* 특이도 규율: 모든 top-level 규칙이 PREFIX 로 시작 (기존 !important 규칙을 이기기 위함) */
  const ruleHeads = CSS.split('\n').filter((l) => /^html body/.test(l));
  const bad = ruleHeads.filter((l) => l.indexOf(PREFIX) !== 0);
  ok('모든 규칙 머리가 html body:not(#v170ga):not(#v170gb):not(#v170gc) 접두사', ruleHeads.length >= 60 && bad.length === 0, { heads: ruleHeads.length, bad: bad.slice(0, 2) });
  ok('신규 AI 이미지 0 — 이 파일에 배경 이미지 URL 0 (data: SVG 글리프 1개 제외)', (CSS.match(/url\(/g) || []).length <= 1 && !/assets\//.test(CSS));
}

/* ================================================================ B) 대상 모달 커버리지 */
console.log('\n=== [B] 대상 모달 — 교환소 · 오락실 허브 · 오락실 파크 · 상점 · 보상 카드 ===');
{
  for (const sel of [
    '.v96-modal .v96-sheet', '.v96-modal .v96-sheet > .sheet-head > .v96-x',
    '.v96-modal .v96-shop-top', '.v96-modal .v96-exitem', '.v96-modal .v96-buy',
    '.v96-modal .v96-loginday', '.v96-modal .v96-passbar', '.v96-modal .v96-starter .vs-art',
    '#arcadeHubModal#arcadeHubModal#arcadeHubModal.v9-modal > .v9-sheet',
    '#cplArcadePark .pk-sheet', '#cplArcadePark .pk-machine-card', '#cplArcadePark .pk-result',
    '#shopModal#shopModal#shopModal.v9-modal > .v9-sheet',
    '#arcadeResult#arcadeResult .res-card'
  ]) ok('커버리지 ' + sel, CSS.indexOf(sel) >= 0);
  ok('오락실 허브 — 다크 시트 + 골드 림/휠 (#arcadeClose · v96-hbtn · v98-play 포함)',
    CSS.includes('#arcadeClose#arcadeClose.v9-back::before') && CSS.includes('#v96HubBar .v96-hbtn') && CSS.includes('.arc-card.v98-row .v98-play'));
  ok('오락실 허브 — 카드·칩·단계·지도 버튼 톤 (v120-stg · v98-map-btn · v98-chip)',
    CSS.includes('.v120-stg.done') && CSS.includes('.v98-map-btn') && CSS.includes('.v98-chip.ch-best'));
  ok('상점 — 시트 · 탭 · 카드 · 플리마켓 · 입력 다크 슬레이트', CSS.includes('#shopModal#shopModal .shop-card') && CSS.includes('#shopModal#shopModal .flea-item') && CSS.includes('#shopModal#shopModal :is(select, input)'));
  ok('보상 카드 — res-card · vu-chip · res-btns solid 골드 CTA', CSS.includes('#arcadeResult#arcadeResult .v96-unified .vu-chip') && CSS.includes('#arcadeResult#arcadeResult .res-btns .v9-btn.solid'));
}

/* ================================================================ C) 44525 경품 교환소 — X 여백 · 스크롤바 · 티켓/뽑기권 분리 */
console.log('\n=== [C] 44525 경품 교환소 — 닫기 × 안전 여백 · 스크롤바 · 오락실 티켓↔뽑기권 분리 ===');
{
  const xBlock = CSS.slice(CSS.indexOf('.v96-modal .v96-sheet > .sheet-head > .v96-x {'), CSS.indexOf('.v96-modal .v96-sheet > .sheet-head > .v96-x:active'));
  ok('닫기 × — 우 16px · 상 15px 안전 여백 (우상단 잘림 방지)', /right:\s*16px\s*!important/.test(xBlock) && /top:\s*15px\s*!important/.test(xBlock));
  ok('닫기 × — 40×40 다크 글라스 + 골드 글리프·골드 림', /width:\s*40px\s*!important/.test(xBlock) && /height:\s*40px\s*!important/.test(xBlock) && /var\(--v170g-gold\)/.test(xBlock) && /var\(--v170g-rim\)/.test(xBlock));
  ok('닫기 × — sheet-head overflow visible (모서리 클리핑 방지)', /\.v96-modal \.v96-sheet > \.sheet-head\s*\{[\s\S]*?overflow:\s*visible\s*!important/.test(CSS));
  ok('스크롤바 — 4px 얇은 골드 썸 + 투명 트랙 + scrollbar-width thin', CSS.includes('width: 4px !important') && CSS.includes('background: rgba(232, 199, 122, .40) !important') && CSS.includes('scrollbar-width: thin !important'));

  ok('교환소 상단 — 오락실 티켓(결제) + 뽑기권(뽑기) 두 칩 분리 (vs-ticket · vs-gacha · vs-tag · vs-note)',
    META.includes('<span class="vs-ticket"><em class="vs-tag">결제</em>') && META.includes('<span class="vs-gacha"><em class="vs-tag">뽑기</em>') && META.includes('<span class="vs-note">') && CSS.includes('.v96-shop-top .vs-gacha'));
  ok('교환 버튼 — 아케이드 티켓 아이콘 + `N` + "티켓" 라벨 + aria-label (오락실 티켓 결제 명시)',
    META.includes("i3('arcade') + '<b>' + it.cost + '</b><span class=\"vbt-cur\">티켓</span>") &&
    META.includes('aria-label="오락실 티켓 \' + it.cost + \'장으로 '));
  ok('뽑기권 아이템 행 — is-gacha + 보라 뽑기권 아이콘 + "뽑기권 +1 지급" 배지', META.includes("const isGacha = it.id === 'gacha';") && META.includes("class=\"vex-gain\">' + i3('ticket') + '뽑기권 +1 지급</em>") && CSS.includes('.v96-exitem.is-gacha'));
  ok('뽑기권 desc — "오락실 티켓 4장 → 뽑기권 1장 (한정 10회)"', META.includes("desc: '오락실 티켓 4장 → 뽑기권 1장 (한정 10회)'"));
  ok('교환 완료 토스트 — "짜잔! ... 교환 완료!"', META.includes("UI.toast('짜잔! ' + it.ko + ' 교환 완료! ' + msg, 'good');"));
  ok('경품 교환소 부제 1줄 압축', META.includes("modal('v96ExchangeModal', '경품 교환소', '오락실 티켓으로 골드 · 장비 · 펫 알 · 가구 교환', body)"));
}

/* ================================================================ D) 44527 주사위 보드 개편 */
console.log('\n=== [D] 44527 주사위 보드 — 축소 · 단계 배지 · 착지 반짝 · "짜잔!" 카드/사운드 ===');
{
  ok('거대 주사위 축소 — .pk-die-stage transform: scale(.64) (64px → 약 41px)', /#cplArcadePark \.pk-die-stage\s*\{[\s\S]*?transform:\s*scale\(\.64\)\s*!important/.test(CSS));
  ok('기존 3D 큐브 CSS(perspective 460 · translateZ 28) 무접촉 보존', CSS144.includes('perspective:460px') && CSS144.includes('.pk-f1{transform:translateZ(28px);}') && !CSS.includes('perspective:'));
  ok('보드 단계 배지 — boardHTML 에 #pkStep(hidden) + CSS .pk-board-step (좌상단 · 골드)', PARK.includes('<div class="pk-board-step" id="pkStep" hidden></div>') && CSS.includes('#cplArcadePark .pk-board-step'));
  ok('단계 배지 문맥 — "주사위를 굴려요…" → "주사위 N! N칸 이동" → "k / n칸 · 칸!" → "짜잔! N번 칸"',
    PARK.includes("setBoardStep('주사위를 굴려요…', 'roll');") && PARK.includes("setBoardStep('주사위 ' + res.value + '! ' + q.length + '칸 이동', 'roll');") && PARK.includes("setBoardStep((idx) + ' / ' + q.length + '칸 · ' + (to + 1) + '번 칸!', 'roll');") && PARK.includes("setBoardStep(goodTone ? ('짜잔! ' + (ld.tileNo || (state.pos + 1)) + '번 칸')"));
  ok('setBoardStep 헬퍼 + is-tada/is-bad CSS + 키프레임', /function setBoardStep\(text, tone\) \{/.test(PARK) && CSS.includes('.pk-board-step.is-tada') && CSS.includes('.pk-board-step.is-bad') && CSS.includes('@keyframes v170PkStepTada'));
  ok('착지 칸 빛 반짝 — .pk-node.is-land → v170PkLandTada (밝기+골드 글로우+스케일)', CSS.includes('#cplArcadePark .pk-node.is-land') && CSS.includes('@keyframes v170PkLandTada') && CSS.includes('drop-shadow(0 0 12px #FFE27A)'));
  ok('착지 골드 스파크 추가(6) + 반짝 효과음 chime (good landing)', PARK.includes("if (goodTone) {") && PARK.includes("spawnSparksAt(NODE_POS[state.pos].x, NODE_POS[state.pos].y, 6, ['#FFE27A', '#FFF6C9', '#FFC94D']);") && PARK.includes("sfx('chime');"));
  ok('결과 카드 "짜잔!" — resultHTML 첫머리 .pk-result-tada (함정 앗! · 방어 방패!)', /var tadaWord = ld\.tone === 'bad' \? '앗!' : ld\.tone === 'blocked' \? '방패!' : '짜잔!';/.test(PARK) && PARK.includes("'<span class=\"pk-result-kicker\"><b class=\"pk-result-tada\">' + tadaWord + '</b>' + esc(kicker)"));
  ok('결과 카드 다크 슬레이트 + 골드 림 + .pk-result-tada 팝 애니메이션', CSS.includes('#cplArcadePark .pk-result {') && CSS.includes('.pk-result-tada') && CSS.includes('@keyframes v170PkTadaWord'));
  ok('주사위 굴리기 버튼 — 골드 CTA / 황금 주사위 눈 선택 / 아이템 · 안내 다크 톤', CSS.includes('#cplArcadePark .pk-roll {') && CSS.includes('#cplArcadePark .pk-goldnum {') && CSS.includes('#cplArcadePark .pk-item.is-has'));
}

/* ================================================================ E) 44529 캡슐 뽑기 "짜잔!" 연출 */
console.log('\n=== [E] 44529 캡슐 뽑기 — 다크 슬레이트 쇼케이스 · 빛 번쩍 · "짜잔!" 리빌 ===');
{
  ok('머신 카드 — 다크 슬레이트 + 골드 글로우 라디얼 쇼케이스', /#cplArcadePark \.pk-machine-card\s*\{[\s\S]*?rgba\(16, 24, 38, \.94\)/.test(CSS) && /#cplArcadePark \.pk-machine-card\s*\{[\s\S]*?rgba\(255, 226, 122, \.26\)/.test(CSS));
  ok('옛 크림 장식 원(::before/::after) → 골드/쿨 글로우로 교체', CSS.includes('#cplArcadePark .pk-machine-card::before') && CSS.includes('#cplArcadePark .pk-machine-card::after'));
  ok('리빌 카드(pk-reveal) · 등급(pk-reveal-tier) · 라벨 다크/골드/크림', CSS.includes('#cplArcadePark .pk-reveal {') && CSS.includes('#cplArcadePark .pk-reveal-tier') && CSS.includes('#cplArcadePark .pk-reveal-label'));
  ok('"짜잔!" 리빌 배지 — revealHTML 에 .pk-tada + CSS 팝 애니메이션', PARK.includes('<span class="pk-tada" aria-hidden="true">짜잔!</span>') && CSS.includes('#cplArcadePark .pk-tada {') && CSS.includes('@keyframes v170PkTada'));
  ok('빛 번쩍 — open 단계 fx 에 <i class="pk-flash"> + CSS v170PkFlash', PARK.includes("var fx = '<i class=\"pk-flash\"></i><i class=\"pk-beam\"") && CSS.includes('#cplArcadePark .pk-flash {') && CSS.includes('@keyframes v170PkFlash'));
  ok('효과음 연결 — 공개 순간 chime + 등급별 (legend casinoWin · epic fever · rare chime · common pop)', (PARK.match(/sfx\('chime'\)/g) || []).length >= 3 && PARK.includes("haptic('victory'); sfx('casinoWin', 3);") && PARK.includes("haptic('victory'); sfx('fever');"));
  ok('3단계 타이밍 계약 유지 — 640 / 1210 / 1850ms', PARK.includes('  }, 640);') && PARK.includes('  }, 1210);') && PARK.includes('addTimer(function () { if (uiBusy && uiMode === \'gacha\') finishGachaAnim(res); }, 1850);'));
  ok('확률표 · 최근 뽑기 · 빈 상태 다크 톤', CSS.includes('#cplArcadePark .pk-rate em') && CSS.includes('#cplArcadePark .pk-hrow b') && CSS.includes('#cplArcadePark .pk-empty'));
  ok('뽑기 버튼 — 티켓/코인 승격(is-lead) 골드 CTA · alt 슬레이트 · is-off 흐림', CSS.includes('#cplArcadePark .pk-pull-alt.is-lead {') && CSS.includes('#cplArcadePark .pk-pull-alt.is-off') && CSS.includes('#cplArcadePark .pk-pull-flag'));
  ok('캡슐 뽑기 지갑 — "뽑기권" · "코인" 라벨 (pk-wlbl) 로 아이콘 단독 혼동 제거', PARK.includes('<span class="pk-wlbl">뽑기권</span>') && PARK.includes('<span class="pk-wlbl">코인</span>') && CSS.includes('#cplArcadePark .pk-wlbl'));
  ok('오락실 파크 탭 · 지갑 · 헤더 다크 톤 (pk-tabs · pk-tab.is-on 골드 · pk-wchip)', CSS.includes('#cplArcadePark .pk-tab.is-on {') && CSS.includes('#cplArcadePark .pk-wchip {') && CSS.includes('#cplArcadePark .pk-title {'));
}

/* ================================================================ F) 유지 계약 */
console.log('\n=== [F] 유지 계약 — v144 파크 코어/타이밍 · 세이브 키 무접촉 ===');
{
  ok('3D 주사위 포물선 수식 보존 — H 78 · H1 24 · H2 9 · -H*4p(1-p)', PARK.includes('var H = 78, H1 = 24, H2 = 9;') && PARK.includes('y = -H * 4 * p * (1 - p);') && PARK.includes('y = -H1 * 4 * p * (1 - p);') && PARK.includes('y = -H2 * 4 * p * (1 - p);'));
  ok('안착 → hopStart 80ms · hopStart 끝 boardPopAt + spawnSparksAt(8) + 420ms 뒤 결과 카드', PARK.includes('addTimer(function () { hopStart(res); }, 80);') && PARK.includes('boardPopAt(NODE_POS[state.pos].x, NODE_POS[state.pos].y, pop);') && PARK.includes('spawnSparksAt(NODE_POS[state.pos].x, NODE_POS[state.pos].y, 8);') && PARK.includes('addTimer(function () { finishDiceAnim(res); }, 420);'));
  ok('lastReveal 경로 · 스킵 버튼 · 티켓/코인 승격 계약 보존', PARK.includes('if (lastReveal) return \'<div class="pk-capsule-stage" id="pkStage">\' + revealHTML(lastReveal) + \'</div>\';') && PARK.includes('>건너뛰기</button>') && PARK.includes('var coinLead = !canTicket && canCoin;') && PARK.includes("(canTicket ? ' is-lead' : ' is-off')"));
  ok('세이브 키/버전 무접촉 — cube-pet-land-v37-save · SAVE_VERSION 문자열 없음', PARK.indexOf('cube-pet-land-v37-save') < 0 && PARK.indexOf('SAVE_VERSION') < 0 && PARK.includes("STORE_KEY = 'cpl-arcade-park-v1'"));
  ok('v96 닫기 × SVG 계약 보존 (v162 테스트) — class="v9-back v96-x" data-v96-close="1" aria-label="닫기"><svg', META.includes('class="v9-back v96-x" data-v96-close="1" aria-label="닫기"><svg '));
  ok('index.html 다른 링크/스크립트 수정 0 — ?v=185 캐시버스터 승격', (HTML.match(/\?v=185/g) || []).length >= 150 && HTML.includes('style-v170-genshin-modals.css?v=185'));
}

/* ================================================================ G) jsdom 실동작 */
console.log('\n=== [G] jsdom 실동작 — 오락실 파크 open(dice)/open(gacha) · #pkStep · 지갑 라벨 · 코어 ===');
(async () => {
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  const store = {};
  try { Object.defineProperty(win, 'localStorage', { value: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, configurable: true }); } catch (e) {}
  let evals = 0;
  try { win.eval(PARK); evals = 1; } catch (e) { console.log('  load error', e && e.message); }
  const API = win.CPL_PARK, doc = win.document;
  ok('CPL_PARK 로드 · VERSION 144 · __installed', evals === 1 && !!API && API.VERSION === '144' && API.__installed === true);

  const opened = API.open('dice');
  ok('open(dice) — #cplArcadePark · 12노드 · 3D 큐브 6면 · .pk-die-stage', opened === true && !!doc.getElementById('cplArcadePark') && doc.querySelectorAll('.pk-node').length === 12 && doc.querySelectorAll('#pkCube .pk-face').length === 6 && !!doc.querySelector('.pk-die-stage'));
  const step0 = doc.getElementById('pkStep');
  ok('#pkStep 단계 배지 존재 · 초기 hidden (렌더 직후)', !!step0 && step0.hidden === true && step0.className.indexOf('pk-board-step') >= 0);
  ok('지갑 칩 4개(주사위 · 뽑기권 · 코인 · 방패) — 뽑기권 title 라벨', (() => { const w = doc.querySelector('.pk-wallet'); return !!w && w.querySelectorAll('.pk-wchip').length === 4 && /뽑기권/.test(w.querySelectorAll('.pk-wchip')[1].getAttribute('title') || ''); })());
  ok('주사위 굴리기! · 황금 주사위 · 주사위 +1 렌더', !!doc.querySelector('[data-pk="roll"]') && !!doc.querySelector('[data-pk="golden"]') && !!doc.querySelector('[data-pk="buy-dice"]'));

  const pos0 = API._inspect().pos, dice0 = API._inspect().dice;
  const r1 = API.rollDice(6);
  ok('rollDice(6) — 눈 6 · pos 0→6 · 주사위 -1 · 7번(ticket) 뽑기 티켓 +1', r1 && r1.ok === true && r1.value === 6 && pos0 === 0 && API._inspect().pos === 6 && API._inspect().dice === dice0 - 1 && r1.landing.tileNo === 7 && r1.landing.lines.join(' ').indexOf('뽑기 티켓 +1') >= 0);

  API.setTab('gacha');
  ok('setTab(gacha) — 캡슐 10개 · 머신(pk-vlever/pk-vchute/pk-vdial) · 1회 뽑기! 버튼', (() => { const pg = doc.getElementById('pkPanelGacha'); return !!pg && pg.className.indexOf('is-on') >= 0 && pg.querySelectorAll('.pk-vcap').length === 10 && !!pg.querySelector('.pk-vlever') && !!pg.querySelector('.pk-vchute') && !!pg.querySelector('.pk-vdial') && pg.textContent.indexOf('1회 뽑기!') >= 0; })());
  ok('캡슐 지갑 — 뽑기권 · 코인 라벨(.pk-wlbl) 렌더 · 3칩', (() => { const w = doc.querySelector('#pkPanelGacha .pk-wallet'); const ls = w ? [...w.querySelectorAll('.pk-wlbl')].map(n => n.textContent) : []; return !!w && w.querySelectorAll('.pk-wchip').length === 3 && ls.join('|') === '뽑기권|코인'; })());
  ok('캡슐 무대 유휴 — pk-cap 없음 · pk-tada 는 리빌 때만', !doc.querySelector('#pkStage .pk-cap') && !doc.querySelector('#pkStage .pk-tada'));

  const st = API._inspect(); st.wallet.tickets = 2; st.wallet.coins = 500; API.refresh();
  API._setRng(function () { return 0.99; });
  const g1 = API.pullGacha('ticket');
  ok('pullGacha(ticket) — 전설 확정 · 티켓 -1 · pulls +1', g1 && g1.ok === true && g1.tier === 'legend' && API._inspect().wallet.tickets === 1 && API._inspect().pulls === 1);
  API._setRng(null);
  ok('close() — 오버레이 제거 · isOpen false', API.close() === true && !doc.getElementById('cplArcadePark') && API.isOpen() === false);
  try { dom.window.close(); } catch (e) {}

  console.log('\n==================================================');
  console.log('v170-genshin-modals  PASS ' + PASS + '  FAIL ' + FAIL);
  if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
  console.log('RESULT: PASS (exit 0)');
})();
