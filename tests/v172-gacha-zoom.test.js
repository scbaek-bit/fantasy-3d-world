/* v172 병렬 6 — 44605 오락실 파크 캡슐 뽑기 리뉴얼 + 44616 3D 집 실내 확대·축소(핀치/+/-/휠)
   실행: node tests/v172-gacha-zoom.test.js   (Node + jsdom · Playwright/Chromium/스크린샷 미사용)
   검증:
   A. node --check(petland-arcade-park.js · petland-v161-house-interior.js) · CSS 중괄호 균형 · 외부 요청 0
   B. 44605 CSS — 비활성 뽑기 버튼 고대비(실버 #D4DEEC · 크림 #A8B7CC + 얇은 골드 림 rgba(232,199,122,.22)) · WCAG AA ≥ 4.5:1 실계산
      · 머신 SVG 비율/조각 애니메이션(돔 뒤섞임 · 다이얼 회전 · 핸들 당김 · 스파클) · 등급별 빛 폭발 컬러 4종(실버·블루·퍼플·골드 무지개) · 리빌 등급 글로우
   C. 44605 JS — 딥 사파이어 & 브러시드 골드 SVG 머신(투명 유리 돔 · 하이라이트 반사 · 등급별 보석 캡슐 10 · 골드 코인 투입구 · 회전 다이얼/핸들)
      · 등급별 캡슐 색 · 빛 폭발 컬러 상수 · 실제 획득 보상/펫 치비 아이콘 1:1(GACHA_ICON) · 옛 초록-크림 마크업 0
   D. 44605 jsdom 실동작 — 보상별 아이콘 1:1(9종 풀 전수) · 3단계 개봉(뒤섞임 → 롤아웃 → 열림) · 등급별 빛 폭발(is-fx-rare · --bc · 파편 색) · "짜잔!" 리빌 · data-reward/아이콘 1:1
   E. 44616 실내 확대·축소 — +/− 버튼(.v161hi-cbtn 재사용) · zoomIn/zoomOut(1.18배) · 핀치(pointer 거리) · 휠 · 키보드 · 7.6~19.5 clamp · 한계 버튼 is-limit · 핀치→한 손가락 회전 인계 */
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
const exists = (r) => fs.existsSync(P(r));
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

const PARK = read('js/petland-arcade-park.js');
const HI_MOD = read('js/petland-v161-house-interior.js');
const CSS_MODALS = read('style-v170-genshin-modals.css');
const CSS_HI = read('style-v161-house-interior.css');
const HTML = read('index.html');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS ' + name); }
  else { FAIL++; FAILS.push(name + (detail !== undefined ? ' :: ' + JSON.stringify(detail) : '')); console.log('  FAIL ' + name + (detail !== undefined ? ' :: ' + JSON.stringify(detail) : '')); }
}
function section(t) { console.log('\n' + t); }
const near = (a, b, eps) => Math.abs(a - b) <= eps;

/* ---- WCAG 대비 실계산 ---- */
function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function lum(rgb) { return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]); }
function over(fg, a, bg) { return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)); }
function contrast(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
function hexRgb(h) { const s = h.replace('#', ''); return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; }

/* ================================================================ A) 문법 · CSS 기본 ================================================================ */
section('=== [A] node --check · CSS 중괄호 균형 · 외부 요청 0 · index 무접촉 ===');
{
  let syn = true, err = '';
  for (const f of ['js/petland-arcade-park.js', 'js/petland-v161-house-interior.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; err += f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok('node --check — js/petland-arcade-park.js · js/petland-v161-house-interior.js', syn, err || undefined);
  const bal = (s) => (s.match(/\{/g) || []).length === (s.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형 — style-v170-genshin-modals.css(8-B 추가) · style-v161-house-interior.css(v172 확대 버튼 추가)', bal(CSS_MODALS) && bal(CSS_HI), { modals: [(CSS_MODALS.match(/\{/g) || []).length, (CSS_MODALS.match(/\}/g) || []).length], hi: [(CSS_HI.match(/\{/g) || []).length, (CSS_HI.match(/\}/g) || []).length] });
  ok('index.html 무접촉 — ?v=182 캐시버스터 유지 · 병렬 6 신규 CSS 링크 0 (스타일은 기존 파일에 append)', HTML.includes('style-v170-genshin-modals.css?v=182') && !/style-v172-(gacha|park|arcade)[^"']*\.css/.test(HTML) && HTML.includes('js/petland-arcade-park.js?v=182'));
  ok('CSS 추가분에 외부 요청 없음 — 8-B 절에 @import·url( 0', (() => { const i = CSS_MODALS.indexOf('8-B) v172 병렬 6'); const part = CSS_MODALS.slice(i); return i > 0 && !/@import/i.test(part) && !/url\s*\(/i.test(part); })());
}

/* ================================================================ B) 44605 CSS ================================================================ */
section('=== [B] 44605 CSS — 비활성 버튼 고대비(실계산 ≥ 4.5:1) · 머신 SVG 모션 · 등급별 빛 폭발 ===');
{
  const i = CSS_MODALS.indexOf('8-B) v172 병렬 6');
  const part = CSS_MODALS.slice(i);
  ok('비활성 뽑기 버튼 — 다크 슬레이트 바탕 + 밝은 실버 글씨 #D4DEEC + 얇은 골드 림 rgba(232, 199, 122, .22)', /\.pk-pull-main\.is-off,\s*\n?html body:not\(#v170ga\):not\(#v170gb\):not\(#v170gc\) #cplArcadePark \.pk-pull-alt\.is-off \{[\s\S]*?background: rgba\(46, 58, 80, \.92\) !important;[\s\S]*?color: #D4DEEC !important;[\s\S]*?box-shadow: inset 0 0 0 1px rgba\(232, 199, 122, \.22\)/.test(part));
  ok('비활성 버튼 작은 안내(티켓 1장 · 보유 0) — 크림 실버 #A8B7CC (opacity 1)', /\.pk-pull-main\.is-off small,[\s\S]*?color: #A8B7CC !important;[\s\S]*?opacity: 1 !important;/.test(part) && /\.pk-pull-main\.is-off \.pk-pull-lbl b[\s\S]*?color: #D4DEEC !important;/.test(part));
  /* 실계산: 시트 rgba(16,24,38,.94) 위 카드(밝은 쪽 rgba(28,41,64,.96) ~ 어두운 쪽 rgba(10,16,28,.98)) 위 버튼 rgba(46,58,80,.92) */
  const page = [10, 16, 28];
  const sheet = over([16, 24, 38], 0.94, page);
  const cardLo = over([10, 16, 28], 0.98, sheet), cardHi = over([28, 41, 64], 0.96, sheet);
  const btnLo = over([46, 58, 80], 0.92, cardLo), btnHi = over([46, 58, 80], 0.92, cardHi);
  const cMain = Math.min(contrast(hexRgb('#D4DEEC'), btnLo), contrast(hexRgb('#D4DEEC'), btnHi));
  const cSub = Math.min(contrast(hexRgb('#A8B7CC'), btnLo), contrast(hexRgb('#A8B7CC'), btnHi));
  ok('WCAG 대비 실계산 — 주 라벨 #D4DEEC ≥ 4.5:1 (' + cMain.toFixed(2) + ':1) · 안내 #A8B7CC ≥ 4.5:1 (' + cSub.toFixed(2) + ':1)', cMain >= 4.5 && cSub >= 4.5, { cMain, cSub });
  ok('기존 v170 흐림 rgba(245,236,214,.46) 대비 — 약 3.9:1 로 AA 미달이었음(원인 기록)', contrast(over([245, 236, 214], 0.46, btnLo), btnLo) < 4.5);

  ok('머신 SVG — 비율(212px) · 카드 수납 높이 auto · overflow visible', /#cplArcadePark \.pk-machine \{[\s\S]*?width: 212px !important;[\s\S]*?height: auto !important;/.test(part) && /#cplArcadePark \.pk-mach-svg \{[\s\S]*?display: block !important;[\s\S]*?width: 212px !important;/.test(part));
  ok('SVG 모션 기준점 — 캡슐 fill-box center · 다이얼/핸들 view-box 171px 184px', /\.pk-vcap \{[\s\S]*?transform-box: fill-box;[\s\S]*?transform-origin: 50% 50%;/.test(part) && /\.pk-vdial,[\s\S]*?\.pk-vlever \{[\s\S]*?transform-box: view-box;[\s\S]*?transform-origin: 171px 184px;/.test(part));
  ok('돔 뒤섞임(is-shuffle → pkBallJiggle) · 다이얼 회전(is-spin → pkDial) · 핸들 당김(is-pull → pkLever) · 스파클 v172PkTwinkle', part.includes('.pk-vdome.is-shuffle .pk-vcap {') && part.includes('animation: pkBallJiggle .40s ease-in-out infinite;') && part.includes('.pk-vdial.is-spin {') && part.includes('animation: pkDial .52s cubic-bezier(.3,1.5,.5,1) both;') && part.includes('.pk-vlever.is-pull {') && part.includes('animation: pkLever .52s cubic-bezier(.3,1.5,.5,1) both;') && part.includes('@keyframes v172PkTwinkle'));
  ok('등급별 빛 폭발 컬러 — 일반 실버 rgba(208,216,232) · 희귀 블루 rgba(91,180,255) · 영웅 퍼플 rgba(192,126,255) · 전설 골드 rgba(255,226,122)+무지개 conic-gradient', part.includes('.is-fx-common .pk-flash') && part.includes('rgba(208, 216, 232, .76)') && part.includes('.is-fx-rare .pk-flash') && part.includes('rgba(91, 180, 255, .80)') && part.includes('.is-fx-epic .pk-flash') && part.includes('rgba(192, 126, 255, .82)') && part.includes('.is-fx-legend .pk-flash') && part.includes('rgba(255, 226, 122, .82)') && /\.is-fx-legend \.pk-flash \{[\s\S]*?conic-gradient\(from 0deg, rgba\(255, 107, 154/.test(part));
  ok('리빌 카드 등급 글로우(--rg) · 아이콘 1:1 강조(.pk-reward-ico 38px)', part.includes('0 0 20px var(--rg, rgba(255, 226, 122, .50)) !important;') && part.includes('var(--rglow, rgba(232, 199, 122, .42))') && part.includes('.pk-reveal-ico img.pk-reward-ico {'));
}

/* ================================================================ C) 44605 JS 계약 ================================================================ */
section('=== [C] 44605 JS — 딥 사파이어 & 골드 머신 SVG · 등급별 캡슐/빛 · 아이콘 1:1 매핑 테이블 ===');
{
  ok('등급별 빛 폭발 상수 — 일반 #D0D8E8 · 희귀 #5BB4FF · 영웅 #C07EFF · 전설 #FFE27A', PARK.includes("glow: '#D0D8E8'") && PARK.includes("glow: '#5BB4FF'") && PARK.includes("glow: '#C07EFF'") && PARK.includes("glow: '#FFE27A'") && PARK.includes('function tierGlow(tier)'));
  ok('등급별 보석 캡슐 색 — 일반 실버 #C9D4E6(기존 무작위 6색 null 제거) · 희귀 #4FA8FF · 영웅 #B477FF · 전설 #FFD75E', /var CAP_BY_TIER = \{\s*common: \['#C9D4E6', '#EEF3FB'\],\s*rare:   \['#4FA8FF', '#BFE3FF'\],\s*epic:   \['#B477FF', '#E6D1FF'\],\s*legend: \['#FFD75E', '#FFF2B8'\]\s*\};/.test(PARK));
  ok('SVG 그라데이션 defs — 딥 사파이어(v172pkSap) · 브러시드 골드(v172pkGold/GoldHi/GoldRad) · 유리(v172pkGlass/Shine/DomeFloor) · 보석 캡슐 4종(v172pkCap*) · 무지개(v172pkPrism) · 클립(v172pkDomeClip)', ['v172pkSap', 'v172pkSapHi', 'v172pkGold', 'v172pkGoldHi', 'v172pkGoldRad', 'v172pkGlass', 'v172pkShine', 'v172pkDomeFloor', 'v172pkChuteGlass', 'v172pkCapCommon', 'v172pkCapRare', 'v172pkCapEpic', 'v172pkCapLegend', 'v172pkPrism', 'v172pkDomeClip'].every((k) => PARK.includes('id="' + k + '"')));
  ok('유리 돔 — clipPath 안 보석 캡슐 10 + 하이라이트 반사(ellipse 86,52 shine · 75,68 · 우하단 아크) + 골드 꼭지', PARK.includes('<clipPath id="v172pkDomeClip"><circle cx="110" cy="78" r="55.2"/></clipPath>') && PARK.includes('id="pkDome"') && PARK.includes('<ellipse cx="86" cy="52" rx="22" ry="10" fill="url(#v172pkShine)" transform="rotate(-34 86 52)"/>') && PARK.includes('M151 50A58 58 0 0 1 163 84') && PARK.includes('<circle cx="110" cy="13" r="6" fill="url(#v172pkGoldRad)"/>') && (PARK.match(/class="pk-vcap pk-vcap-/g) || []).length >= 1);
  ok('골드 코인 투입구(pk-vslot — 코인 원 + 슬릿) · 투명 유리 슈트(pk-vchute-glass) · 글자 뱃지 PLAY!', PARK.includes('class="pk-vslot"') && PARK.includes('class="pk-vchute-glass"') && PARK.includes('>PLAY!</text>'));
  ok('회전 다이얼(pkDial 6스포크) + 당기는 골드 핸들(pkLever — 원형 손잡이) · 스파클 4개(pk-vspark)', PARK.includes('id="pkDial"') && PARK.includes("for (var k = 0; k < 6; k++) {") && PARK.includes('id="pkLever"') && PARK.includes('<circle cx="188" cy="158.5" r="9.6" fill="url(#v172pkGoldRad)"') && (PARK.match(/class="pk-vspark/g) || []).length === 4);
  ok('옛 초록-크림 마크업 잔재 0 — DOME_BALLS · BALL_COLORS · <span class="pk-ball" · pk-dome · pk-base · pk-roof 없음', PARK.indexOf('DOME_BALLS') < 0 && PARK.indexOf('BALL_COLORS') < 0 && PARK.indexOf('<span class="pk-ball"') < 0 && PARK.indexOf('class="pk-dome') < 0 && PARK.indexOf('class="pk-base"') < 0 && PARK.indexOf('class="pk-roof"') < 0);
  ok('보상 → 치비 아이콘 1:1 테이블 GACHA_ICON (coins·snacks·potions·treats·evoGold·charms=amulet·doubleCards·egg) + GACHA_ICONS 공개', /var GACHA_ICON = \{[\s\S]*?coins:\s+ASSET\.coin,[\s\S]*?snacks:\s+ASSET\.snack,[\s\S]*?potions:\s+ASSET\.potion,[\s\S]*?treats:\s+ASSET\.candy,[\s\S]*?evoGold:\s+ASSET\.evoGold,[\s\S]*?charms:\s+ASSET\.amulet,[\s\S]*?doubleCards:\s+ASSET\.double,[\s\S]*?egg:\s+ASSET\.egg[\s\S]*?\};/.test(PARK) && PARK.includes('GACHA_ICONS: GACHA_ICON'));
  ok('rollGachaTier — ASSET[pick.id] 오타 조회 제거 → GACHA_ICON[pick.id] (snack·potion·candy·amulet·double 로 1:1)', PARK.includes('else out.icon = GACHA_ICON[pick.id] || ASSET.coin;') && PARK.indexOf('out.icon = ASSET[pick.id]') < 0);
  ok('빛 폭발 코드 — 공개 순간 stage is-fx-<tier> + beam/파편 색 = tierGlow(res.tier)', PARK.includes("stage.className = 'pk-capsule-stage is-fx-' + res.tier;") && PARK.includes('var fxc = tierGlow(res.tier);') && PARK.includes('style="--bc:\' + fxc + \';"') && PARK.includes('--sc:\' + (i % 2 ? fxc : \'#FFFFFF\')'));
  ok('리빌 카드 — data-tier · data-reward · --rg(등급 글로우) + "짜잔!" 유지', PARK.includes('data-tier="\' + esc(res.tier)') && PARK.includes('data-reward="\' + esc(res.reward || res.id || \'\')') && PARK.includes('--rg:\' + tierGlowRgba(res.tier)') && PARK.includes('<span class="pk-tada" aria-hidden="true">짜잔!</span>'));
}

/* ================================================================ D) 44605 jsdom 실동작 ================================================================ */
(async () => {
  section('=== [D] 44605 jsdom 실동작 — 보상별 아이콘 1:1(전 풀) · 3단계 개봉 · 등급별 빛 폭발 · 리빌 ===');
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  const store = {};
  try { Object.defineProperty(win, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true }); } catch (e) {}
  let evals = 0;
  try { win.eval(PARK); evals = 1; } catch (e) { console.log('  load error', e && e.message); }
  const API = win.CPL_PARK, doc = win.document;
  ok('CPL_PARK 로드 · VERSION 144 · GACHA_ICONS/tierGlow 공개', evals === 1 && !!API && API.VERSION === '144' && !!API.GACHA_ICONS && typeof API.tierGlow === 'function' && API.tierGlow('legend') === '#FFE27A');

  /* 매핑 테이블 = 실제 파일 존재 · 치비/아트팩 경로 */
  const expectIcons = {
    coins: 'assets/icons/chibi/128/coin.png', snacks: 'assets/icons/chibi/128/snack.png', potions: 'assets/icons/chibi/128/potion.png',
    treats: 'assets/icons/chibi/128/evo_candy.png', evoGold: 'assets/icons/chibi/128/gold_candy.png', charms: 'assets/icons/chibi/128/amulet.png',
    doubleCards: 'assets/artpack/boosters-a/double_point.webp', egg: 'assets/icons/chibi/128/egg.png'
  };
  ok('GACHA_ICONS 8종 — 보상 id → 정확한 아이콘 경로 1:1 (파일 전부 존재)', Object.keys(expectIcons).every((k) => API.GACHA_ICONS[k] && API.GACHA_ICONS[k].split('?')[0] === expectIcons[k] && exists(expectIcons[k])), Object.keys(expectIcons).filter((k) => !API.GACHA_ICONS[k] || API.GACHA_ICONS[k].split('?')[0] !== expectIcons[k]));

  API.open('gacha');
  const pg = doc.getElementById('pkPanelGacha');
  const svg = pg.querySelector('.pk-mach-svg');
  ok('캡슐 뽑기 패널 — SVG 머신 렌더 · .pk-vcap 10개(등급 분포 common 3 · rare 3 · epic 3 · legend 1)', !!svg && svg.querySelectorAll('.pk-vcap').length === 10 && svg.querySelectorAll('.pk-vcap-common').length === 3 && svg.querySelectorAll('.pk-vcap-rare').length === 3 && svg.querySelectorAll('.pk-vcap-epic').length === 3 && svg.querySelectorAll('.pk-vcap-legend').length === 1);
  ok('SVG 안 그라데이션 15종(linear 6 · radial 9) + clipPath · 돔(#pkDome) · 다이얼(#pkDial) · 핸들(#pkLever) · 슬롯(.pk-vslot) · 슈트(.pk-vchute-glass) · 뱃지 PLAY!', svg.querySelectorAll('linearGradient').length === 6 && svg.querySelectorAll('radialGradient').length === 9 && !!svg.querySelector('clipPath') && !!svg.querySelector('#pkDome') && !!svg.querySelector('#pkDial') && !!svg.querySelector('#pkLever') && !!svg.querySelector('.pk-vslot') && !!svg.querySelector('.pk-vchute-glass') && svg.querySelector('.pk-vbadge').textContent === 'PLAY!' && svg.querySelectorAll('.pk-vspark').length === 4);
  ok('유휴 상태 — 돔 is-shuffle 없음 · 다이얼 is-spin 없음 · 핸들 is-pull 없음', !/is-shuffle/.test(svg.querySelector('#pkDome').getAttribute('class')) && !/is-spin/.test(svg.querySelector('#pkDial').getAttribute('class')) && !/is-pull/.test(svg.querySelector('#pkLever').getAttribute('class')));

  /* 보상별 강제 추첨 → res.reward · res.icon 1:1 · 라벨 정합 */
  const st = API._inspect();
  st.wallet.tickets = 40;
  const cases = [
    /* [rng 시퀀스(tier, pick, amount), 기대 등급, 기대 reward, 기대 라벨] */
    [[0.10, 0.10, 0.0], 'common', 'coins', '코인 +40'],
    [[0.10, 0.55, 0.0], 'common', 'snacks', '간식 +1'],
    [[0.10, 0.80, 0.0], 'common', 'potions', '물약 +1'],
    [[0.60, 0.30, 0.0], 'rare', 'treats', '진화 사탕 +1'],
    [[0.60, 0.80, 0.0], 'rare', 'charms', '부적 +1'],
    [[0.60, 0.95, 0.0], 'rare', 'doubleCards', '2배 카드 +1'],
    [[0.90, 0.10], 'epic', 'egg', null],
    [[0.90, 0.60, 0.0], 'epic', 'evoGold', '황금 진화 사탕 +1'],
    [[0.90, 0.78, 0.0], 'epic', 'charms', '부적 +3'],
    [[0.90, 0.95, 0.0], 'epic', 'goldenDice', null],
    [[0.99, 0.10], 'legend', 'egg', null],
    [[0.99, 0.70, 0.0], 'legend', 'evoGold', '황금 진화 사탕 +3'],
    [[0.99, 0.90, 0.0], 'legend', 'treats', '진화 사탕 +5']
  ];
  let mapBad = [], labelBad = [];
  for (const [seq, tier, reward, label] of cases) {
    const q = seq.slice();
    API._setRng(() => (q.length ? q.shift() : 0.0));
    const res = API.pullGacha('ticket');
    API._setRng(null);
    if (!res || !res.ok || res.tier !== tier || res.reward !== reward) { mapBad.push([tier, reward, res && res.tier, res && res.reward]); continue; }
    if (reward === 'goldenDice') { if (!(res.cssDie === true && res.icon === '')) mapBad.push([reward, 'cssDie', res.cssDie]); }
    else if (res.icon !== API.GACHA_ICONS[reward]) mapBad.push([reward, res.icon]);
    if (label && res.label !== label) labelBad.push([reward, res.label, label]);
    if (reward === 'egg' && !/^희귀 펫 알/.test(res.label)) labelBad.push([reward, res.label]);
  }
  ok('13회 강제 추첨 — 등급·reward id·실제 지급 라벨 전부 정합(일반 3 · 희귀 3 · 영웅 5 · 전설 3)', mapBad.length === 0 && labelBad.length === 0, { mapBad, labelBad });
  ok('아이콘 1:1 — snacks→snack.png · potions→potion.png · treats→evo_candy.png · charms→amulet.png · doubleCards→double_point.webp · evoGold→gold_candy.png (전부 코인으로 떨어지던 버그 0)', mapBad.length === 0);

  /* 3단계 개봉 — 클릭 → 뒤섞임 → 롤아웃 → 빛 폭발 + "짜잔!" 리빌 */
  API.refresh();
  const q = [0.60, 0.30, 0.0];           /* 희귀(블루 #5BB4FF) · 진화 사탕 */
  API._setRng(() => (q.length ? q.shift() : 0.0));
  const btn = doc.querySelector('#pkPanelGacha [data-pk="pull"][data-pay="ticket"]');
  ok('티켓 뽑기 버튼 is-lead 클릭 가능', !!btn && btn.className.indexOf('is-lead') >= 0);
  btn.click();
  API._setRng(null);
  const has = (sel) => !!doc.querySelector(sel);
  ok('① 뒤섞임 시작 — #pkCap(pk-cap-wait) · 돔 is-shuffle · 머신 is-shake · 다이얼 is-spin · 핸들 is-pull', has('#pkStage .pk-cap.pk-cap-wait') && /is-shuffle/.test(doc.querySelector('#pkDome').getAttribute('class')) && /is-shake/.test(doc.getElementById('pkMachine').className) && /is-spin/.test(doc.querySelector('#pkDial').getAttribute('class')) && /is-pull/.test(doc.querySelector('#pkLever').getAttribute('class')) && !doc.querySelector('#pkStage .pk-reveal'));
  await sleep(760);
  ok('② 롤아웃(640ms) — #pkCap pk-cap-roll · 돔 is-shuffle 해제 · 머신 is-shake 해제', has('#pkStage .pk-cap.pk-cap-roll') && !/is-shuffle/.test(doc.querySelector('#pkDome').getAttribute('class')) && !/is-shake/.test(doc.getElementById('pkMachine').className));
  await sleep(600);
  const stage = doc.getElementById('pkStage');
  const reveal = doc.querySelector('#pkStage .pk-reveal');
  ok('③ 열림(1210ms) — stage is-fx-rare · pk-flash · pk-beam(--bc #5BB4FF) · pk-shard 10(색 #5BB4FF/#FFFFFF)', /is-fx-rare/.test(stage.className) && !!stage.querySelector('.pk-flash') && !!stage.querySelector('.pk-beam') && /--bc: ?#5BB4FF/.test(stage.querySelector('.pk-beam').getAttribute('style') || '') && stage.querySelectorAll('.pk-shard').length === 10 && [...stage.querySelectorAll('.pk-shard')].every((s, i) => new RegExp('--sc: ?' + (i % 2 ? '#5BB4FF' : '#FFFFFF')).test(s.getAttribute('style') || '')));
  ok('"짜잔!" 리빌 카드 — data-tier=rare · data-reward=treats · 등급 글로우 --rg(91,180,255) · 라벨 "진화 사탕 +1"', !!reveal && reveal.getAttribute('data-tier') === 'rare' && reveal.getAttribute('data-reward') === 'treats' && /--rg:rgba\(91,180,255/.test(reveal.getAttribute('style') || '') && /진화 사탕 \+1/.test(reveal.textContent) && !!reveal.querySelector('.pk-tada') && reveal.querySelector('.pk-tada').textContent === '짜잔!');
  ok('리빌 아이콘 1:1 — img.pk-reward-ico src = evo_candy.png?v=182 (획득 보상 진화 사탕)', (() => { const img = reveal && reveal.querySelector('.pk-reveal-ico img.pk-reward-ico'); return !!img && /assets\/icons\/chibi\/128\/evo_candy\.png\?v=182$/.test(img.getAttribute('src')); })());
  await sleep(700);
  ok('1850ms 완료 — uiBusy 해제 · 리빌 카드 유지(마지막 결과) · 스킵 버튼 hidden', API.snapshot().busy === false && !!doc.querySelector('#pkStage .pk-reveal') && /evo_candy\.png/.test((doc.querySelector('#pkStage .pk-reveal-ico img') || {}).src || '') && doc.querySelector('#pkStage .pk-reveal').getAttribute('data-reward') === 'treats');
  API.close();
  try { dom.window.close(); } catch (e) {}

  /* ================================================================ E) 44616 실내 확대·축소 ================================================================ */
  section('=== [E] 44616 3D 집 실내 확대·축소 — +/− 버튼(같은 .v161hi-cbtn) · 핀치 · 휠 · 키보드 · clamp ===');
  {
    const i = CSS_HI.indexOf('v172 (44616) 확대');
    const part = CSS_HI.slice(i);
    ok('CSS — 확대·축소 컬럼 .v161hi-zoom (우하단 · 회전 버튼 줄 위 · safe-area env) · 기존 .v161hi-cbtn 스타일 재사용(별도 색상 정의 0)', i > 0 && /#v161HouseInterior \.v161hi-zoom \{[\s\S]*?position: absolute !important;[\s\S]*?right: 10px !important;[\s\S]*?flex-direction: column !important;[\s\S]*?gap: 8px !important;/.test(part) && part.includes('env(safe-area-inset-bottom, 0px)') && part.includes('.v161hi-cbtn.is-limit') && part.includes('.no-gl .v161hi-zoom { display: none !important; }') && !/background-color|background:/.test(part.replace(/\/\*[\s\S]*?\*\//g, '')));
    ok('JS — 버튼 마크업 zoom-in/zoom-out (v161hi-cbtn 공유) + 안내 문구 갱신', HI_MOD.includes("class=\"v161hi-cbtn v161hi-zoom-in\" data-v161hi-act=\"zoom-in\" aria-label=\"확대\">+</button>") && HI_MOD.includes("class=\"v161hi-cbtn v161hi-zoom-out\" data-v161hi-act=\"zoom-out\" aria-label=\"축소\">−</button>") && HI_MOD.includes('두 손가락·휠로 확대/축소'));

    const dom2 = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
    const w2 = dom2.window, d2 = w2.document;
    try { Object.defineProperty(w2, 'localStorage', { value: { getItem: () => null, setItem: () => {}, removeItem: () => {} }, configurable: true }); } catch (e) {}
    let ev = 0; try { w2.eval(HI_MOD); ev = 1; } catch (e) { console.log('  load error', e && e.message); }
    const HI = w2.HouseInterior;
    ok('HouseInterior 로드 · zoom API 공개(zoomIn/zoomOut/zoomFactor/ZOOM 7.6~19.5 · step 1.18)', ev === 1 && !!HI && typeof HI.zoomIn === 'function' && typeof HI.zoomOut === 'function' && typeof HI.zoomFactor === 'function' && HI.ZOOM && HI.ZOOM.min === 7.6 && HI.ZOOM.max === 19.5 && HI.ZOOM.step === 1.18);
    const opened = HI.open('home-2');
    const ov = d2.getElementById('v161HouseInterior');
    const canvas = d2.getElementById('v161hiCanvas');
    const zin = ov.querySelector('[data-v161hi-act="zoom-in"]'), zout = ov.querySelector('[data-v161hi-act="zoom-out"]');
    ok('열림(no-three 폴백) — 오버레이 · 확대/축소 버튼 2개(.v161hi-cbtn 공유) · 회전 버튼 2개 유지', opened && opened.ok === true && !!canvas && !!zin && !!zout && zin.classList.contains('v161hi-cbtn') && zout.classList.contains('v161hi-cbtn') && zin.textContent === '+' && zout.textContent === '−' && ov.querySelectorAll('[data-v161hi-act^="rot-"]').length === 2 && !!ov.querySelector('.v161hi-zoom'));
    const st0 = HI._state;
    ok('초기 거리 10.6 · 한계 상태 아님', near(st0.dist, 10.6, 1e-9) && !zin.classList.contains('is-limit') && !zout.classList.contains('is-limit'));

    zin.click();
    const d1 = st0.dist;
    ok('+ 버튼 → 1.18배 확대(dist 10.6 → ' + d1.toFixed(2) + ') · zooms 카운트', near(d1, 10.6 / 1.18, 1e-6) && HI.stats().zooms >= 1);
    zin.click(); zin.click();
    ok('+ 반복 → 최소 거리 7.6 clamp · 확대 버튼 is-limit', near(st0.dist, 7.6, 1e-9) && zin.classList.contains('is-limit') && !zout.classList.contains('is-limit'));
    zout.click();
    ok('− 버튼 → 7.6 × 1.18 = 8.97 로 축소 · is-limit 해제', near(st0.dist, 7.6 * 1.18, 1e-6) && !zin.classList.contains('is-limit'));
    for (let k = 0; k < 12; k++) zout.click();
    ok('− 반복 → 최대 거리 19.5 clamp · 축소 버튼 is-limit', near(st0.dist, 19.5, 1e-9) && zout.classList.contains('is-limit'));

    /* 마우스 휠 */
    HI.setOrbit(0.32, 0.92, 12);
    const w = new w2.Event('wheel', { bubbles: true, cancelable: true });
    w.deltaY = -300; w.ctrlKey = false;
    canvas.dispatchEvent(w);
    const dWheel = st0.dist;
    ok('마우스 휠(deltaY −300) → 확대(dist 12 → ' + dWheel.toFixed(2) + ')', near(dWheel, 12 + (-300) * 0.6 * 0.01, 1e-6));

    /* 두 손가락 핀치 */
    function pev(type, id, x, y) { const e = new w2.Event(type, { bubbles: true, cancelable: true }); e.pointerId = id; e.clientX = x; e.clientY = y; canvas.dispatchEvent(e); }
    HI.setOrbit(0.32, 0.92, 12);
    const az0 = st0.az, pin0 = st0.pinches;
    pev('pointerdown', 11, 100, 300);
    pev('pointerdown', 12, 300, 300);          /* 두 손가락 = 핀치 시작 (d0 200 · dist0 12) */
    ok('핀치 시작 — 두 손가락 pointerdown 이면 회전 드래그 해제 · pinches +1', st0.dragging === false && st0.pinches === pin0 + 1 && !!st0.pinch && near(st0.pinch.d0, 200, 1e-6));
    pev('pointermove', 12, 360, 300);          /* 거리 200 → 260 : 벌리면 가까이 */
    const dPinchIn = st0.dist;
    ok('핀치 벌리기(200→260px) → 확대 dist 12 × 200/260 = ' + (12 * 200 / 260).toFixed(3) + ' · 회전(az) 불변', near(dPinchIn, 12 * 200 / 260, 1e-4) && near(st0.az, az0, 1e-9));
    pev('pointermove', 12, 200, 300);          /* 거리 100 → 오므리면 멀리 */
    ok('핀치 오므리기(200→100px) → 축소 dist = 12 × 2 = 24 → 최대 19.5 clamp', near(st0.dist, 19.5, 1e-9));
    pev('pointermove', 12, 320, 300);          /* 220 → 12 × 200/220 */
    ok('핀치 미세 거리(220px) → dist ' + (12 * 200 / 220).toFixed(3) + ' (clamp 안)', near(st0.dist, 12 * 200 / 220, 1e-4));
    pev('pointerup', 12, 320, 300);            /* 한 손가락 남음 → 회전 인계 */
    const azBefore = st0.az;
    ok('핀치 중 한 손가락 lift → pinch 해제 · 남은 손가락으로 드래그 인계', st0.pinch === null && st0.dragging === true && st0.lastX === 100 && st0.lastY === 300);
    pev('pointermove', 11, 60, 300);           /* dx −40 → az +0.22 */
    ok('남은 손가락 드래그 → 회전 재개(az +0.22)', near(st0.az, azBefore + 40 * 0.0055, 1e-6));
    pev('pointerup', 11, 60, 300);
    ok('마지막 손가락 lift → dragging 해제 · 포인터 맵 비움', st0.dragging === false && Object.keys(st0.ptrs).length === 0);
    /* 핀치 최소 거리 clamp */
    HI.setOrbit(0.32, 0.92, 10);
    pev('pointerdown', 21, 100, 300); pev('pointerdown', 22, 300, 300);
    pev('pointermove', 22, 900, 300);
    ok('핀치 크게 벌리기 → 최소 7.6 clamp · 확대 버튼 is-limit', near(st0.dist, 7.6, 1e-9) && zin.classList.contains('is-limit'));
    pev('pointercancel', 22, 900, 300); pev('pointerup', 21, 100, 300);

    /* 키보드 + − */
    HI.setOrbit(0.32, 0.92, 12);
    d2.dispatchEvent(new w2.KeyboardEvent('keydown', { key: '+', bubbles: true }));
    const dKeyIn = st0.dist;
    d2.dispatchEvent(new w2.KeyboardEvent('keydown', { key: '-', bubbles: true }));
    ok('키보드 + → 확대(12 → ' + dKeyIn.toFixed(2) + ') · − → 복귀', near(dKeyIn, 12 / 1.18, 1e-6) && near(st0.dist, 12, 1e-6));
    ok('stats — pinches 누적(2) · zoomRange [7.6, 19.5]', HI.stats().pinches === 2 && HI.stats().zoomRange[0] === 7.6 && HI.stats().zoomRange[1] === 19.5, HI.stats().pinches);
    HI.close();
    try { dom2.window.close(); } catch (e) {}
  }

  console.log('\n==================================================');
  console.log('v172-gacha-zoom  PASS ' + PASS + '  FAIL ' + FAIL);
  if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
  console.log('RESULT: PASS (exit 0)');
})();
