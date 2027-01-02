/* 🎨 v183 병렬 2 — 44715 인트로 버튼 위치·리디자인 + 44721 왼쪽 커피(0/1) 알약(pill) 모양
   v184(#73039) 갱신 — 시작/이어하기 버튼 미니멀·깔끔·플랫 톤 다운(과한 베벨·밑단 립·금속 그라디언트 제거)
   실행: node tests/v183-intro-pill.test.js   (Node + jsdom · Playwright/Chromium/스크린샷 0 · 결정적)

   [0] 문법 · 파일 · CSS 가드 (blur 0 · text-stroke 0 · 화살표 기호 0 · 중괄호 균형)
   [1] 44715+73039 인트로/타이틀 버튼 — 하단 캐릭터(하단 0~26%) 무접촉 위치(bottom 30%) · 플랫 크림-골드 메인(#fae396 → #efc85b
       + 1px 웜 브라운 헤어라인 + 다크 브라운 글씨 대비 ≥ 7:1 · radius 12px) · 반투명 헤어라인 세컨더리 · 최하단 2px 바
   [2] 44721 접힘 퀘스트 알약(#qtChip.is-collapsed) — border-radius 999px · height 34px · padding 4px 12px 4px 7px ·
       아이콘 20px + 0/1 골드 글씨(안쪽 박스 0) · JS COLLAPSE_W/H · jsdom 실측
   [3] jsdom — 인트로 모듈 부팅 시 버튼 DOM(.v178-intro-start / .v178-intro-new) 그대로 · 접힘 상태 클래스/변수 반영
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
  if (cond) { PASS++; console.log('  PASS ' + name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 500))); console.log('  FAIL ' + name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 500))); }
}
function section(t) { console.log('\n' + t); }

const INTRO_CSS_PATH = 'style-v178-intro.css';
const QT_CSS_PATH = 'style-v173-quest-tame.css';
const INTRO_MOD_PATH = 'js/petland-v178-intro.js';
const QT_MOD_PATH = 'js/petland-v173-quest-tame.js';
const INTRO_CSS = read(INTRO_CSS_PATH);
const QT_CSS = read(QT_CSS_PATH);
const INTRO_CSS_NC = INTRO_CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const QT_CSS_NC = QT_CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const INTRO_MOD = read(INTRO_MOD_PATH);
const QT_MOD = read(QT_MOD_PATH);
const HTML = read('index.html');
const ARROWS = /[\u25B8\u25B6\u25BA\u203A\u2192\u2304\u2303]/; /* ▸ ▶ ► › → ⌄ ⌃ */

/* WCAG 대비 */
const lumOf = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const contrast = (a, b) => { const l1 = lumOf(a), l2 = lumOf(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const over = (fg, a, bg) => [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a)];

/* ================================================================ [0] */
section('[0] 문법 · 파일 · CSS 가드');
{
  let syn = true, err = '';
  for (const f of [INTRO_MOD_PATH, QT_MOD_PATH, 'tests/v183-intro-pill.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 인트로 모듈 · 퀘스트 모듈 · 이 테스트', syn, err);
  ok('대상 파일 존재 — style-v178-intro.css · style-v173-quest-tame.css · js 2종 · 이 테스트',
    [INTRO_CSS_PATH, QT_CSS_PATH, INTRO_MOD_PATH, QT_MOD_PATH, 'tests/v183-intro-pill.test.js'].every((f) => fs.existsSync(P(f))));
  ok('index.html — style-v178-intro.css?v=183 1줄 · style-v173-quest-tame.css?v=183 1줄 (캐시버스터 승격 없음)',
    (HTML.match(/style-v178-intro\.css\?v=183/g) || []).length === 1 &&
    /<link rel="stylesheet" id="v178-in-css" href="style-v178-intro\.css\?v=183">/.test(HTML) &&
    (HTML.match(/style-v173-quest-tame\.css\?v=183/g) || []).length === 1 &&
    /style-v173-quest-tame\.css\?v=183/.test(HTML));
  const bal = (s) => (s.match(/{/g) || []).length === (s.match(/}/g) || []).length;
  ok('수정 CSS 2장 중괄호 균형', bal(INTRO_CSS_NC) && bal(QT_CSS_NC), [bal(INTRO_CSS_NC), bal(QT_CSS_NC)]);
  const activeBackdrop = (css) => { const out = []; for (const m of css.matchAll(/(-webkit-)?backdrop-filter\s*:\s*([^;}]+)/g)) { if (!/^none(\s*!\s*important)?$/.test(m[2].trim())) out.push(m[2].trim()); } return out; };
  ok('수정 CSS 2장 — blur( 0 · text-stroke 0 · backdrop-filter 활성 0',
    !/blur\(/i.test(INTRO_CSS_NC) && !/blur\(/i.test(QT_CSS_NC) &&
    !/text-stroke/i.test(INTRO_CSS_NC) && !/text-stroke/i.test(QT_CSS_NC) &&
    activeBackdrop(INTRO_CSS_NC).length === 0 && activeBackdrop(QT_CSS_NC).length === 0);
  ok('인트로 CSS — 유니코드 화살표/삼각형 기호 0', !ARROWS.test(INTRO_CSS_NC), (INTRO_CSS_NC.match(ARROWS) || []).slice(0, 3));
  /* 열린 신규 규칙(주석 제외) 안에만 화살표 0 — 접힘 알약 규칙·섹션 6~7 */
  const qtNewBlock = QT_CSS_NC.slice(QT_CSS_NC.indexOf('#qtChip.v173-qt-chip.is-collapsed'));
  ok('퀘스트 CSS 접힘 규칙 — 유니코드 화살표/삼각형 기호 0', !ARROWS.test(qtNewBlock));
  ok('JS 2종 — blur( 0 · text-stroke 0', !/blur\(/i.test(INTRO_MOD) && !/blur\(/i.test(QT_MOD) && !/text-stroke/i.test(INTRO_MOD) && !/text-stroke/i.test(QT_MOD));
}

/* ================================================================ [1] 44715 인트로 버튼 */
section('[1] 44715+73039 인트로/타이틀 버튼 — 위치(bottom 30%) · 플랫 크림-골드 · 가벼운 헤어라인 세컨더리 · 최하단 2px 바');
{
  const block = (css, re) => { const m = re.exec(css); return m ? m[0] : ''; };
  const actions = block(INTRO_CSS_NC, /#v178Intro \.v178-intro-actions\s*\{[^}]*\}/s);
  const start = block(INTRO_CSS_NC, /#v178Intro \.v178-intro-start\s*\{[^}]*\}/s);
  const startActive = block(INTRO_CSS_NC, /#v178Intro \.v178-intro-start:active\s*\{[^}]*\}/s);
  const sec = block(INTRO_CSS_NC, /#v178Intro \.v178-intro-new\s*\{[^}]*\}/s);
  const bar = block(INTRO_CSS_NC, /#v178Intro \.v178-intro-bar\s*\{[^}]*\}/s);

  ok('액션 컨테이너 — left 50% · bottom 30%(과거 safe+40px 폐기) · 폭 min(66vw, 310px) · 세로 스택 · gap 8px',
    /position:\s*absolute;/.test(actions) && /left:\s*50%;/.test(actions) && /bottom:\s*30%;/.test(actions) &&
    !/\+ 40px/.test(actions) && /width:\s*min\(66vw,\s*310px\);/.test(actions) && /max-width:\s*66vw;/.test(actions) &&
    /flex-direction:\s*column;/.test(actions) && /gap:\s*8px;/.test(actions) && /transform:\s*translateX\(-50%\);/.test(actions));

  ok('메인 버튼 — v184 플랫 크림-골드(미세 2톤 #fae396 0% → #efc85b 100% · 단색 #f5d97e) · 12px 라운드(알약 999px ✕)',
    /border-radius:\s*12px;/.test(start) && !/border-radius:\s*999px;/.test(start) &&
    /background-image:\s*linear-gradient\(180deg,\s*#fae396 0%,\s*#efc85b 100%\);/.test(start) &&
    /background:\s*#f5d97e;/.test(start));
  ok('메인 버튼 — 과한 베벨·밑단 립·이중 테두리·상단 하이라이트 전부 제거(1px 웜 브라운 헤어라인 rgba(120,82,20,.35) · 가벼운 자연 그림자 0 4px 12px rgba(15,23,42,.18))',
    /border:\s*1px solid rgba\(120, 82, 20, \.35\);/.test(start) && /box-shadow:\s*0 4px 12px rgba\(15, 23, 42, \.18\);/.test(start) &&
    !/0 0 0 1\.5px/.test(start) && !/0 5px 0/.test(start) && !/0 3px 0/.test(start) && !/inset/.test(start) && !/text-shadow/.test(start));
  ok('메인 버튼 — 다크 브라운 글씨 #2b2112 · 17px/800 · min-height 48px · width min(56vw, 240px) · pointer-events auto',
    /color:\s*#2b2112;/.test(start) && /font-size:\s*17px;/.test(start) && /font-weight:\s*800;/.test(start) &&
    /min-height:\s*48px;/.test(start) && /width:\s*min\(56vw,\s*240px\);/.test(start) && /max-width:\s*100%;/.test(start) && /pointer-events:\s*auto;/.test(start));
  const cStart = Math.min(
    contrast(hex('#2b2112'), hex('#fae396')),
    contrast(hex('#2b2112'), hex('#f5d97e')),
    contrast(hex('#2b2112'), hex('#efc85b'))
  );
  ok('메인 버튼 글씨 대비 — 최저 #efc85b 위 ' + cStart.toFixed(2) + ':1 (≥ 7:1)', cStart >= 7, +cStart.toFixed(2));
  ok('메인 버튼 :active — 1px 눌림 + 살짝 진한 톤(#f3d47c → #e7bd4b) + 가벼운 그림자(0 2px 6px)', /translateY\(1px\)/.test(startActive) && /linear-gradient\(180deg,\s*#f3d47c 0%,\s*#e7bd4b 100%\)/.test(startActive) && /box-shadow:\s*0 2px 6px rgba\(15, 23, 42, \.16\);/.test(startActive));

  ok('세컨더리 "처음부터" — v184 가벼운 헤어라인 버튼(반투명 다크 rgba(20,28,42,.52) + 1px 화이트 헤어라인 rgba(255,255,255,.35) + 크림 화이트 글씨 rgba(255,252,244,.95) · 10px · 13px/700 · 그림자 0)',
    /background:\s*rgba\(20, 28, 42, \.52\);/.test(sec) && /border:\s*1px solid rgba\(255, 255, 255, \.35\);/.test(sec) &&
    /color:\s*rgba\(255, 252, 244, \.95\);/.test(sec) && /border-radius:\s*10px;/.test(sec) && /font-size:\s*13px;/.test(sec) && /font-weight:\s*700;/.test(sec) &&
    /box-shadow:\s*none;/.test(sec) && !/background-image/.test(sec));
  ok('세컨더리 — 메인보다 확실히 작고 가벼운 위계(min-height 36 < 48 · 13px < 17px) · 알약 999px ✕ · [hidden] 숨김',
    /min-height:\s*36px;/.test(sec) && !/border-radius:\s*999px;/.test(sec) && /#v178Intro \.v178-intro-new\[hidden\]\s*\{\s*display:\s*none !important;\s*\}/.test(INTRO_CSS_NC));
  /* 최악 밝은 잔디(#9bd35a) 배경 위 반투명 다크 대비 */
  const cSec = contrast(over([255, 252, 244], 0.95, over([20, 28, 42], 0.52, [155, 211, 90])), over([20, 28, 42], 0.52, [155, 211, 90]));
  ok('세컨더리 글씨 대비 — 밝은 잔디 배경 위에서도 ' + cSec.toFixed(2) + ':1 (≥ 4.5:1)', cSec >= 4.5, +cSec.toFixed(2));

  /* v184 우상단 칩 — 얇은 반투명 다크 칩(금테·그림자 제거) */
  const chip = block(INTRO_CSS_NC, /#v178Intro \.v178-intro-chip\s*\{[^}]*\}/s);
  ok('우상단 칩 — v184 얇은 반투명 다크 칩(1px 화이트 헤어라인 rgba(255,255,255,.30) · rgba(14,22,36,.55) · 그림자 none · 금테 #d7a94a ✕)',
    /border:\s*1px solid rgba\(255, 255, 255, \.30\);/.test(chip) && /background:\s*rgba\(14, 22, 36, \.55\);/.test(chip) &&
    /color:\s*rgba\(255, 252, 244, \.95\);/.test(chip) && /box-shadow:\s*none;/.test(chip) && !/#d7a94a/.test(chip));
  const cChip = Math.min(
    contrast(over([255, 252, 244], 0.95, over([14, 22, 36], 0.55, [155, 211, 90])), over([14, 22, 36], 0.55, [155, 211, 90])),
    contrast(over([255, 252, 244], 0.95, over([14, 22, 36], 0.55, [108, 183, 234])), over([14, 22, 36], 0.55, [108, 183, 234]))
  );
  ok('칩 글씨 대비 — 밝은 잔디·하늘 배경 위 ' + cChip.toFixed(2) + ':1 (≥ 4.5:1)', cChip >= 4.5, +cChip.toFixed(2));

  ok('진행 바 — 화면 최하단 2px 슬림(safe-area + 2px · height 2px · width min(86vw, 560px)) · 캐릭터 얼굴 안 가림',
    /bottom:\s*calc\(env\(safe-area-inset-bottom, 0px\) \+ 2px\);/.test(bar) && /height:\s*2px;/.test(bar) && /width:\s*min\(86vw,\s*560px\);/.test(bar) && /pointer-events:\s*none;/.test(bar) && !/\+ 20px/.test(bar));

  /* 가로모드 — 우측 하단 여유 구역 */
  const land = (INTRO_CSS_NC.match(/@media\s*\(orientation:\s*landscape\)\s*\{\s*#v178Intro \.v178-intro-actions\s*\{[^}]*\}/s) || [''])[0];
  ok('가로모드 — 중앙 영상/캐릭터 무접촉 우측 하단(left auto · right safe+20px · bottom 8% · transform none · width min(32vw, 220px))',
    /left:\s*auto;/.test(land) && /right:\s*calc\(env\(safe-area-inset-right, 0px\) \+ 20px\);/.test(land) && /bottom:\s*8%;/.test(land) &&
    /transform:\s*none;/.test(land) && /width:\s*min\(32vw,\s*220px\);/.test(land), land.slice(0, 200));

  /* 기하 검증 — 세로 390×844 · 360×640 · 412×915 */
  const geom = (W, H) => {
    const emblemW = Math.min(0.74 * W, 310), emblemH = emblemW * 549 / 808, emblemTop = 54, emblemBottom = emblemTop + emblemH;
    const groupH = 48 + 8 + 36;                    /* v184: 메인 48 + gap 8 + 세컨더리 36 */
    const groupBottomY = H - 0.30 * H;             /* bottom: 30% */
    const groupTopY = groupBottomY - groupH;
    const charTopY = H * 0.74;                     /* 하단 캐릭터 시작 = 하단 26% */
    return { emblemBottom, groupTopY, groupBottomY, charTopY, gapLogo: groupTopY - emblemBottom, gapChar: charTopY - groupBottomY };
  };
  const g1 = geom(390, 844), g2 = geom(360, 640), g3 = geom(412, 915);
  ok('세로 390×844 — 버튼(y ' + g1.groupTopY.toFixed(0) + '~' + g1.groupBottomY.toFixed(0) + ') · 캐릭터 시작 y ' + g1.charTopY.toFixed(0) + ' → 여유 ' + g1.gapChar.toFixed(0) + 'px (≥ 0) · 로고 아래 여유 ' + g1.gapLogo.toFixed(0) + 'px',
    g1.gapChar >= 16 && g1.gapLogo >= 120);
  ok('세로 360×640 — 캐릭터 여유 ' + g2.gapChar.toFixed(0) + 'px (≥ 0) · 로고 아래 여유 ' + g2.gapLogo.toFixed(0) + 'px (≥ 60)',
    g2.gapChar >= 12 && g2.gapLogo >= 60);
  ok('세로 412×915 — 캐릭터 여유 ' + g3.gapChar.toFixed(0) + 'px (≥ 0) · 로고 아래 여유 ' + g3.gapLogo.toFixed(0) + 'px (≥ 120)',
    g3.gapChar >= 16 && g3.gapLogo >= 120);

  /* 가로 844×390 기하 — 우측 컬럼 vs 중앙 contain 영상(219px) vs 엠블럼(240px) */
  const W = 844, H = 390;
  const vidW = Math.min(W, H * 9 / 16), vidL = (W - vidW) / 2, vidR = vidL + vidW;
  const emblemWl = Math.min(0.38 * W, 240), embL = (W - emblemWl) / 2, embR = embL + emblemWl, embB = 54 + emblemWl * 549 / 808;
  const actW = Math.min(0.32 * W, 220), actL = W - 20 - actW, actR = W - 20;
  const actBottomY = H - 0.08 * H, actTopY = actBottomY - (42 + 8 + 32); /* v184 가로: 메인 42 + gap 8 + 세컨더리 32 */
  ok('가로 844×390 — 우측 컬럼 x ' + actL.toFixed(0) + '~' + actR.toFixed(0) + ' · 중앙 영상 우단 ' + vidR.toFixed(0) + ' → 영상 무접촉 ' + (actL - vidR).toFixed(0) + 'px · 엠블럼 우단 ' + embR.toFixed(0) + ' → ' + (actL - embR).toFixed(0) + 'px · y ' + actTopY.toFixed(0) + '~' + actBottomY.toFixed(0) + ' > 엠블럼 하단 ' + embB.toFixed(0),
    actL > vidR + 24 && actL > embR + 24 && actTopY > embB);
}

/* ================================================================ [2] 44721 커피 알약 */
section('[2] 44721 왼쪽 커피(0/1) 알약 — #qtChip.is-collapsed · border-radius 999px · height 34px · 아이콘 20px + 0/1 골드 글씨');
{
  const block = (css, re) => { const m = re.exec(css); return m ? m[0] : ''; };
  const col = block(QT_CSS_NC, /html body #hud #qtChip\.v173-qt-chip\.is-collapsed\s*\{[^}]*\}/s);
  const ico = block(QT_CSS_NC, /html body #hud #qtChip\.v173-qt-chip\.is-collapsed \.v173-qt-ico\s*\{[^}]*\}/s);
  const prog = block(QT_CSS_NC, /html body #hud #qtChip\.v173-qt-chip\.is-collapsed \.v173-qt-prog\s*\{[^}]*\}/s);
  ok('접힘 칩 — 가로 auto · max-width var(--v173-qt-fold-w, 84px) · height var(--v173-qt-fold-h, 34px) (32~38px 컴팩트)',
    /width:\s*auto !important;/.test(col) && /max-width:\s*var\(--v173-qt-fold-w,\s*84px\) !important;/.test(col) &&
    /height:\s*var\(--v173-qt-fold-h,\s*34px\) !important;/.test(col) && /min-height:\s*var\(--v173-qt-fold-h,\s*34px\) !important;/.test(col) &&
    /max-height:\s*var\(--v173-qt-fold-h,\s*34px\) !important;/.test(col));
  ok('접힘 칩 — border-radius: 999px(좌우 완전 둥근 알약 · 과거 12px 사각 카드 폐기) · overflow hidden',
    /border-radius:\s*999px !important;/.test(col) && !/border-radius:\s*12px/.test(col) && /overflow:\s*hidden !important;/.test(col));
  ok('접힘 칩 — inline-flex 정렬(justify-content center · align-items center · flex-wrap nowrap) · column-gap 5px · padding 4px 12px 4px 7px',
    /flex-wrap:\s*nowrap !important;/.test(col) && /justify-content:\s*center !important;/.test(col) && /align-items:\s*center !important;/.test(col) &&
    /column-gap:\s*5px !important;/.test(col) && /padding:\s*4px 12px 4px 7px !important;/.test(col));
  ok('접힘 아이콘 20px · 텍스트/해금배지/접기토글 숨김 유지',
    /width:\s*20px !important; height:\s*20px !important;/.test(ico) &&
    /#qtChip\.v173-qt-chip\.is-collapsed \.v173-qt-txt,\s*html body #hud #qtChip\.v173-qt-chip\.is-collapsed \.v173-qt-unlock,\s*html body #hud #qtChip\.v173-qt-chip\.is-collapsed \.v173-qt-fold \{ display: none !important; \}/.test(QT_CSS_NC));
  ok('접힘 숫자 .v173-qt-prog — 11.5px/900 골드 글씨 · padding 0 · 배경 투명 · box-shadow none(안쪽 네모 박스 0)',
    /display:\s*inline-flex !important;/.test(prog) && /padding:\s*0 !important;/.test(prog) && /border-radius:\s*0 !important;/.test(prog) &&
    /background-color:\s*transparent !important;/.test(prog) && /box-shadow:\s*none !important;/.test(prog) &&
    /color:\s*var\(--v173-qt-gold\) !important;/.test(prog) && /font-size:\s*11\.5px !important;/.test(prog) && /font-weight:\s*900 !important;/.test(prog));
  const chipBg = over([16, 24, 38], 0.94, [155, 211, 90]);
  const cGold = contrast(hex('#ffe27a'), chipBg);
  ok('0/1 골드 글씨 대비 — 잔디 배경 위 칩(rgba(16,24,38,.94))에서 ' + cGold.toFixed(2) + ':1 (≥ 7:1)', cGold >= 7);
  const estW = 7 + 12 + 20 + 5 + 3 * 11.5 * 0.62; /* padding + icon + gap + "0/1" 3글자 */
  ok('알약 폭 추정 ' + estW.toFixed(1) + 'px ≤ max-width 84px (0/1 잘림 0)', estW <= 84);

  ok('JS 상수 — COLLAPSE_W 84 · COLLAPSE_H 34 (applyCollapsed 가 --v173-qt-fold-w/h 로 기록)',
    /var COLLAPSE_W = 84, COLLAPSE_H = 34;/.test(QT_MOD) && /--v173-qt-fold-w/.test(QT_MOD) && /--v173-qt-fold-h/.test(QT_MOD));
}

/* ================================================================ [3] jsdom 실측 */
section('[3] jsdom — 인트로 버튼 DOM · 접힘 알약 클래스/변수');
function flush() { return new Promise((r) => setImmediate(r)); }
(async () => {
  /* 3-A 인트로 모듈 부팅 */
  {
    const MIN_HTML = '<!doctype html><html lang="ko"><head></head><body class="boot mode-title">' +
      '<div id="titleScr" class="gds-front gds-title"><div class="gds-title-main"><section class="gds-title-menu">' +
      '<button id="btnStart" class="gds-action title-start" type="button" disabled><span id="titleStartLabel">시작하기!</span></button>' +
      '<div class="gds-title-secondary"><button id="titleReplay" class="gds-text-action" type="button" hidden>오프닝 다시 보기</button></div>' +
      '</section></div></div></body></html>';
    const dom = new JSDOM(MIN_HTML, { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: false });
    const W = dom.window, doc = W.document;
    const proto = W.HTMLMediaElement.prototype;
    Object.defineProperty(proto, 'paused', { configurable: true, get() { return !this.__playing; } });
    Object.defineProperty(proto, 'duration', { configurable: true, get() { return 15.04; } });
    Object.defineProperty(proto, 'currentTime', { configurable: true, get() { return this.__ct || 0; }, set(v) { this.__ct = Number(v) || 0; } });
    proto.play = function () { this.__playing = true; return Promise.resolve(); };
    proto.pause = function () { this.__playing = false; };
    proto.load = function () {};
    let loadErr = null;
    try { vm.runInContext(INTRO_MOD, dom.getInternalVMContext(), { filename: INTRO_MOD_PATH }); } catch (e) { loadErr = e; }
    await flush();
    const ov = doc.getElementById('v178Intro');
    const start = doc.getElementById('v178StartBtn');
    const nw = doc.getElementById('v178NewBtn');
    ok('인트로 부팅 — 오버레이 #v178Intro · 시작 버튼 .v178-intro-start · 처음부터 .v178-intro-new 그대로',
      !loadErr && !!ov && !!start && !!nw && start.className === 'v178-intro-start' && nw.className === 'v178-intro-new', loadErr && String(loadErr));
    ok('버튼은 .v178-intro-actions 컨테이너 안 · 고정 좌표 인라인 스타일 없음(CSS 위치 제어)',
      start.parentElement && start.parentElement.className === 'v178-intro-actions' &&
      nw.parentElement === start.parentElement && !/position|bottom|top|left|right/.test(start.getAttribute('style') || ''),
      start.getAttribute('style'));
    ok('진행 바 .v178-intro-bar · 채움 .v178-intro-fill 존재 · 시작 라벨 텍스트 존재',
      !!doc.querySelector('#v178Intro .v178-intro-bar') && !!doc.querySelector('#v178Intro .v178-intro-fill') &&
      String(doc.getElementById('v178StartLabel').textContent || '').length > 0);
    try { dom.window.close(); } catch (e) {}
  }

  /* 3-B 퀘스트 접힘 알약 — jsdom 부팅 후 setCollapsed(true) */
  {
    const dom = new JSDOM('<!doctype html><html><head><meta name="color-scheme" content="light only"></head><body class="mode-field">' +
      '<div id="hud"><div id="hudTL"><button id="chatBtn"></button><button id="codexChip"></button></div><div id="hudTR"></div>' +
      '<button id="flMini" class="v152-fl-chip"></button><div id="heroHud"></div><div id="actionCluster"></div><div id="joyBase"></div><div id="toastLayer"></div></div></body></html>',
      { url: 'https://example.test/', pretendToBeVisual: true, runScripts: 'outside-only' });
    const win = dom.window, doc = win.document;
    Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
    Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
    const mkRect = (el, l, t, w, h) => { if (el) el.getBoundingClientRect = () => ({ x: l, y: t, left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }); };
    mkRect(doc.getElementById('hudTL'), 8, 26, 240, 180); mkRect(doc.getElementById('chatBtn'), 16, 154, 34, 34); mkRect(doc.getElementById('codexChip'), 58, 154, 34, 34);
    mkRect(doc.getElementById('hudTR'), 290, 26, 92, 108); mkRect(doc.getElementById('flMini'), 294, 214, 84, 28);
    mkRect(doc.getElementById('actionCluster'), 150, 700, 230, 120); mkRect(doc.getElementById('joyBase'), 20, 720, 120, 120);
    const g = { coins: 100, snacks: 5, treats: 1, evoGold: 0, tamed: 0, hero: { lvl: 1, xp: 0, gearLv: 1 }, arcade: { tickets: 0 }, shop: { tickets: 0 }, dishes: { golden: 0, spicy: 0, moon: 0 }, captured: [], nextUid: 1, questTame: undefined };
    const D = {
      game: g, app: { mode: 'field' }, save() { return true; },
      addHeroXp(n) { g.hero.xp += n; return { lvl: g.hero.lvl, xp: g.hero.xp, ups: 0 }; },
      grantPet(k) { const e = { uid: g.nextUid++, key: k, lvl: 1, xp: 0, aura: 'none' }; g.captured.push(e); return e; },
      codexCount() { return 0; }, v96DefaultShop() { return { tickets: 0, gems: 0 }; },
      UI: { toast() {}, refreshHud() {} }, SfxJuice: { uiClick() {} }
    };
    const W = { field: { player: { x: 3, z: 6 }, cam: { projectionMatrix: {} } }, wildV93: { pool: [] }, heroGearUp(n) { g.hero.gearLv += n; return { gearLv: g.hero.gearLv }; } };
    D.W = W; D.defaultGame = function () { return { hero: { lvl: 1, xp: 0, gearLv: 1 } }; };
    win.CPL = D; win.SfxJuice = D.SfxJuice;
    let loadErr = null; try { win.eval(QT_MOD); } catch (e) { loadErr = e; }
    const Q = D.QuestTame;
    if (Q && typeof Q.boot === 'function') { try { Q.boot(); } catch (e) { loadErr = loadErr || e; } }
    const chip = doc.getElementById('qtChip');
    Q.setCollapsed(true);
    ok('접힘 적용 — #qtChip.is-collapsed · data-qt-collapsed=1 · aria-expanded=false · aria-label "퀘스트 트래커 펼치기"',
      !loadErr && !!chip && chip.classList.contains('is-collapsed') && chip.getAttribute('data-qt-collapsed') === '1' &&
      chip.getAttribute('aria-expanded') === 'false' && chip.getAttribute('aria-label') === '퀘스트 트래커 펼치기', loadErr && String(loadErr));
    ok('#qtChip 인라인 변수 --v173-qt-fold-w=84px · --v173-qt-fold-h=34px (CSS 알약 max-width/height 와 1:1)',
      chip.style.getPropertyValue('--v173-qt-fold-w') === '84px' && chip.style.getPropertyValue('--v173-qt-fold-h') === '34px',
      [chip.style.getPropertyValue('--v173-qt-fold-w'), chip.style.getPropertyValue('--v173-qt-fold-h')]);
    ok('공개 상수 — Q.COLLAPSE_W 84 · Q.COLLAPSE_H 34 · isCollapsed() true',
      Q.COLLAPSE_W === 84 && Q.COLLAPSE_H === 34 && Q.isCollapsed() === true);
    Q.setCollapsed(false);
    ok('펼침 복귀 — is-collapsed 제거 · aria-expanded=true', !chip.classList.contains('is-collapsed') && chip.getAttribute('aria-expanded') === 'true');
    try { Q.stop(); win.close(); } catch (e) {}
  }

  console.log('\n==================================================');
  console.log('v183-intro-pill  PASS ' + PASS + '  FAIL ' + FAIL);
  if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
  console.log('RESULT: PASS (exit 0)');
  process.exit(0);
})();
