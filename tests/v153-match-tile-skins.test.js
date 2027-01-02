/* 👑 v153 병렬 2 — 스위트 팡팡!(Royal Match) + 타일 트리오!(Tile Master) 장르 정석 UI 스킨 (독립 모듈 검증)
   실행: node tests/v153-match-tile-skins.test.js   (Node + jsdom + vm eval · Chromium 0)
   검증:
     [0] 문법 — node --check · 신규 3파일 존재
     [1] CSS 정적 계약 — 두 게임 스코프 격리 · 로열 딥블루/앤티크 골드 · 100% 불투명 우드/골드 보드 프레임 ·
         평면 링/라인원 0 · 3D 부스터 독 · 타일 트리오 우드/아이보리 · 6/7 위험 펄스 · 가로모드 max-height 가드 ·
         애니메이션 합성 전용(reduced-motion)
     [2] API · CSS 자동 주입(1회)
     [3] 스코프 격리 (match3 ↔ tileking ↔ 다른 게임) — DOM 장식 상호 배제
     [4] 스위트 팡팡! 별 1/2/3 진행 게이지
     [5] showM3Combo — 팝 배지 · 쓰로틀 · SfxJuice 유/무/예외 0
     [6] 부스터 독 — 망치/가로 로켓/세로 로켓/미러볼 실제 제거 Set · busy/over/충전 가드 · 독 탭→보드 탭
     [7] 타일 트리오 — 7슬롯 우드 홈 % 정렬 · trayFree 1(6/7) 위험 토글/즉시 해제 · 오버레이 rect
     [8] 타일 트리오 힌트 — 완성/쌍/3개/아무거나 우선순위 · 황금 마크 % 정렬 · 토글/자동 해제
     [9] 보존 규칙 — 기존 파일 무수정 · SAVE_KEY/SAVE_VERSION 불변 · 네트워크/저장 호출 0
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

const MOD_PATH = 'js/petland-v153-match-tile-skins.js';
const CSS_PATH = 'style-v153-match-tile-skins.css';
const TEST_PATH = 'tests/v153-match-tile-skins.test.js';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const DATA = read('js/petland-data.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 0.02 : eps);

/* ================================================================ [0] 문법·파일 */
console.log('\n[0] 문법·파일');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 240); }
  }
  ok('node --check — 모듈·테스트 2파일 통과', syn, err);
  ok('신규 독립 모듈 3파일 존재 — js · style · tests', fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)));
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄 · css ' + CSS.split('\n').length + '줄', MOD.length > 9000 && CSS.length > 7000);
}

/* ================================================================ [1] CSS 정적 계약 */
console.log('\n[1] CSS 정적 계약 — 스코프 격리 · Royal Match / Tile Master 정석 · 가로모드 가드');
const RULES = []; const KEYFRAMES = []; const STEPS = []; const MEDIAS = [];
{
  const src = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  let i = 0, buf = ''; const stack = [];
  for (i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '{') {
      const header = buf.trim().replace(/\s+/g, ' ') + ' {'; buf = '';
      const top = stack[stack.length - 1];
      let kind = 'rule';
      if (/^@keyframes\b/.test(header)) kind = 'keyframes';
      else if (/^@media\b/.test(header)) kind = 'media';
      else if (/^@supports\b/.test(header)) kind = 'media';
      else if (top && top.kind === 'keyframes') kind = 'step';
      const node = { kind, header, decls: '', media: stack.filter(n => n.kind === 'media').map(n => n.header).join(' && ') };
      if (kind === 'rule') RULES.push(node);
      if (kind === 'keyframes') KEYFRAMES.push(header);
      if (kind === 'step') STEPS.push(node);
      if (kind === 'media') MEDIAS.push(header);
      stack.push(node);
    } else if (ch === '}') {
      const node = stack.pop();
      if (node && (node.kind === 'rule' || node.kind === 'step')) node.decls = buf;
      buf = '';
    } else buf += ch;
  }
  ok('CSS 규칙 파싱 — 규칙 ' + RULES.length + ' · 키프레임 ' + KEYFRAMES.length + ' · 미디어 ' + MEDIAS.length,
    RULES.length > 80 && KEYFRAMES.length >= 5 && MEDIAS.length >= 2);

  /* 두 게임 스코프 100% 격리 — 모든 규칙 셀렉터가 data-game match3 또는 tileking 포함 */
  const unscoped = RULES.filter(r => !/\[data-game="(match3|tileking)"\]/.test(r.header));
  ok('모든 CSS 규칙이 [data-game="match3"|"tileking"] 로만 스코프 (비스코프 0)', unscoped.length === 0, unscoped.slice(0, 3).map(r => r.header.slice(0, 80)));
  const m3Only = RULES.filter(r => /\[data-game="match3"\]/.test(r.header) && !/\[data-game="tileking"\]/.test(r.header));
  const tkOnly = RULES.filter(r => /\[data-game="tileking"\]/.test(r.header) && !/\[data-game="match3"\]/.test(r.header));
  const bothScope = RULES.filter(r => /\[data-game="match3"\]/.test(r.header) && /\[data-game="tileking"\]/.test(r.header));
  ok('스코프 상호 배타 — match3 전용 ' + m3Only.length + ' · tileking 전용 ' + tkOnly.length + ' · 공용(혼합 셀렉터) ' + bothScope.length,
    m3Only.length > 35 && tkOnly.length > 25 && bothScope.every(r => /prefers-reduced-motion/.test(r.media) && /animation-duration/.test(r.decls)));
  ok('다른 게임 스코프(aqua·rush·survival 등) 규칙 0', !/\[data-game="(aqua|rush|survival|tileHud|suika|mole)"/.test(CSS));
  ok('키프레임 이름 전부 v153 접두', KEYFRAMES.length >= 5 && KEYFRAMES.every(h => /^@keyframes v153/.test(h)), KEYFRAMES);
  ok('키프레임 단계는 transform·opacity·filter 만 애니메이션 (평면 링/페인트 0)',
    STEPS.length > 0 && STEPS.every(s => {
      const props = (s.decls.match(/(?:^|;)\s*([a-z-]+)\s*:/g) || []).map(x => x.replace(/[;:\s]/g, '').replace(':', ''));
      return props.length > 0 && props.every(p => ['transform', 'opacity', 'filter'].includes(p));
    }), STEPS.filter(s => !(s.decls.match(/(?:^|;)\s*([a-z-]+)\s*:/g) || []).every(x => /transform|opacity|filter/.test(x))).slice(0, 2).map(s => s.header));

  /* 평면 링/라인원 0 — border-radius:50% + 투명 배경 + 테두리 조합 금지 */
  const flatRings = RULES.filter(r => /border-radius:\s*50%/.test(r.decls) && /background(-image)?:\s*(transparent|none)/.test(r.decls));
  ok('평면 링/라인원 0 — border-radius:50% + 투명 배경 규칙 0', flatRings.length === 0, flatRings.map(r => r.header.slice(0, 70)));

  /* v160 모던 캔디 — 밝은 웜크림/화이트 카드 + 파스텔 포인트 1톤(#FF7B9C) · 짙은 남색/금테/우드 전부 제거 */
  ok('v160 모던 캔디 토큰 — 웜 화이트 #FFFFFF/#FFFDF9 + 파스텔 포인트 #FF7B9C (옛 딥블루·금테·우드 0)',
    /#FF7B9C/.test(CSS) && /#FFFDF9/.test(CSS) && !/#142B6B|#1E3F9E|#C9A34E|#5A3418|#3A2210|#8A5A2E|#D9B45C/.test(CSS));
  const ribbon = RULES.find(r => /\.v153-m3-ribbon\s*\{/.test(r.header));
  ok('상단 헤더 — 밝은 웜크림 페이드 밴드(빗금·금테·딥블루 0) + ::before/::after 제거',
    !!ribbon && /linear-gradient\(180deg, rgba\(255, 252, 247, \.96\) 0%/.test(ribbon.decls) && /border-bottom: 0 !important/.test(ribbon.decls) && /box-shadow: none !important/.test(ribbon.decls) && RULES.some(r => /\.v153-m3-ribbon::before/.test(r.header) && /content: none/.test(r.decls)));
  const moves = RULES.find(r => /\.v59-center b\s*\{/.test(r.header) && /v59Hud#v59Hud\[data-game="match3"\]/.test(r.header));
  ok('남은 이동수 알약 — 웜 화이트 카드 + 코코아 글자 + 얇은 1.5px 라운드 테두리 + 36px 높이', !!moves && /background-color: #FFFFFF !important/.test(moves.decls) && /color: #5A3E2B !important/.test(moves.decls) && /border: 1.5px solid #FFD8CA !important/.test(moves.decls) && /min-height: 36px/.test(moves.decls) && /font-size: var\(--m3c-fs, 26px\)/.test(moves.decls));
  ok('남은 이동수 경고(.low) — 스트로베리 채움 #FF7B9C + 흰 글자', RULES.some(r => /\.v59-center b\.low\s*\{/.test(r.header) && /background-color: #FF7B9C !important/.test(r.decls) && /color: #FFFFFF !important/.test(r.decls)));
  const stars = RULES.find(r => /\.v153-m3-stars\s*\{/.test(r.header));
  ok('별 1/2/3 진행 게이지 — 파스텔 트랙(#FFEFE4) + 스트로베리 채움(#FF7B9C) + 별 3개(on) (+v154: STAGE 1 아래 7px 간격)', !!stars && /left: var\(--m3c-l, 60px\)/.test(stars.decls) && /top: calc\(var\(--hud-r1, 16px\) \+ 75px\)/.test(stars.decls) && RULES.some(r => /\.v153-m3-star\.on/.test(r.header) && /#FF7B9C/.test(r.decls)) && RULES.some(r => /\.v153-m3-star-track\s*\{/.test(r.header) && /#FFEFE4/.test(r.decls) && /border: 1px solid #FFDCCB/.test(r.decls)) && RULES.some(r => /\.v153-m3-star-track i\s*\{/.test(r.header) && /#FF7B9C 100%/.test(r.decls)));

  /* 보드 프레임 — 얇은 라운드 웜 화이트 카드 (우드·금테·3중 립 0) */
  const wrap = RULES.find(r => /\.m3-wrap\.m3-wrap\s*\{/.test(r.header));
  ok('보드 프레임 — 밝은 웜 화이트 카드(#FFFDF9 + 그라데이션) · 1.5px 얇은 라운드 테두리 · backdrop-filter none · opacity 1', !!wrap && /background-color: #FFFDF9 !important/.test(wrap.decls) && /linear-gradient\(180deg, #FFFFFF 0%, #FFF7EE 100%\)/.test(wrap.decls) && /border: 1\.5px solid #FFEEE0 !important/.test(wrap.decls) && /backdrop-filter: none !important/.test(wrap.decls) && /opacity: 1 !important/.test(wrap.decls) && !/background(-color)?:\s*transparent/.test(wrap.decls));
  ok('보드 프레임에 평면 링/라인원 0 — border-radius 26px · outline 0 · rgba 반투명 배경 0', !!wrap && /border-radius: 26px !important/.test(wrap.decls) && !/border-radius:\s*50%/.test(wrap.decls) && !/outline\s*:/.test(wrap.decls) && !/background(-color)?:\s*rgba/.test(wrap.decls) && !/transparent/.test(wrap.decls));
  const board = RULES.find(r => /#m3Board#m3Board\s*\{/.test(r.header));
  ok('보드 안쪽 — 소프트 크림(#FFF3E4) + 테두리 0 + inset 그림자', !!board && /background-color: #FFF3E4 !important/.test(board.decls) && /border: 0 !important/.test(board.decls) && /border-radius: 18px !important/.test(board.decls) && /inset 0 2px 5px rgba\(186, 132, 100, \.18\)/.test(board.decls));
  ok('체커 칸 — 웜 화이트/크림 2톤(#FFFFFF·#FFF7EC) + 얇은 테두리(#FFEFE2) + 빈칸(#FFF9F1)', RULES.some(r => /\.m3-cell\.m3-cell\s*\{/.test(r.header) && /background-color: #FFFFFF !important/.test(r.decls) && /border: 1px solid #FFEFE2 !important/.test(r.decls)) && RULES.some(r => /\.m3-cell\.m3-cell:nth-child\(16n \+ 1\)/.test(r.header) && /#FFF7EC/.test(r.decls)) && RULES.some(r => /\.m3-cell\.m3-cell\.empty/.test(r.header) && /#FFF9F1/.test(r.decls)));
  ok('선택/힌트 칸 — 스트로베리 3px 아웃라인 #FF7B9C + 흰 inset', RULES.some(r => /\.m3-cell\.m3-cell:is\(\.sel, \.suggested\)\s*\{/.test(r.header) && /outline: 3px solid #FF7B9C !important/.test(r.decls) && /#FFF1F5/.test(r.decls)));
  /* v160 60fps 모션 — 타일의 무거운 drop-shadow 필터(매 프레임 재래스터) 제거 · transform 전용 */
  ok('타일 모션 — 무거운 drop-shadow 필터 제거(filter none) · transition none · will-change transform', RULES.some(r => /\.m3-cell \.m3-tile\s*\{/.test(r.header) && /filter: none !important/.test(r.decls) && /will-change: transform !important/.test(r.decls) && /transition: none !important/.test(r.decls)) && RULES.some(r => /\.m3-candy-img\s*\{/.test(r.header) && /filter: none !important/.test(r.decls)) && !RULES.some(r => /\.m3-cell \.m3-tile\s*\{/.test(r.header) && /drop-shadow/.test(r.decls)));

  /* 부스터 독 — 정돈된 웜 화이트 캡슐 + 말랑 버튼 */
  const dock = RULES.find(r => /\.v153-m3-dock\s*\{/.test(r.header));
  const booster = RULES.find(r => /\.v153-m3-booster\s*\{/.test(r.header));
  ok('하단 부스터 독 — 웜 화이트 캡슐(999px) · 60px 높이 · 얇은 1px 테두리 · 3D 립/딥블루 0', !!dock && /border-radius: 999px/.test(dock.decls) && /background-color: #FFFDF9 !important/.test(dock.decls) && /border: 1px solid #FFE8DA !important/.test(dock.decls) && /height: 60px !important/.test(dock.decls) && !/radial-gradient/.test(dock.decls) && !/#142B6B/.test(dock.decls));
  ok('말랑 부스터 버튼 — 46px 원 · 웜 화이트 그라데이션 + 1.5px 얇은 테두리 (radial 3D·금테 0)', !!booster && /border-radius: 50%/.test(booster.decls) && /linear-gradient\(180deg, #FFFFFF 0%, #FFF1E6 100%\)/.test(booster.decls) && /border: 1\.5px solid #FFE1D2 !important/.test(booster.decls) && /46px/.test(booster.decls) && !/radial-gradient/.test(booster.decls));
  ok('부스터 4종 — 망치 · 가로 로켓 · 세로 로켓 · 미러볼 (실제 3D WebP 4종)', /puzzle_hammer\.webp/.test(MOD) && /row_rocket\.webp/.test(MOD) && /column_rocket\.webp/.test(MOD) && /rainbow_gem\.webp/.test(MOD) && /kind: 'hammer'/.test(MOD) && /kind: 'row'/.test(MOD) && /kind: 'col'/.test(MOD) && /kind: 'mirror'/.test(MOD));
  for (const asset of ['assets/artpack/boosters-a/puzzle_hammer.webp', 'assets/artpack/boosters-a/row_rocket.webp', 'assets/artpack/boosters-a/column_rocket.webp', 'assets/artpack/boosters-a/rainbow_gem.webp', 'assets/artpack/boosters-b/tidy_hint.webp']) {
    ok('에셋 실재 — ' + asset, fs.existsSync(P(asset)) && fs.statSync(P(asset)).size > 500);
  }
  ok('부스터 수량 배지 — 스트로베리 #FF7B9C + 흰 글자 + 흰 테두리', RULES.some(r => /\.v153-m3-bs-count\s*\{/.test(r.header) && /background-color: #FF7B9C !important/.test(r.decls) && /color: #FFFFFF !important/.test(r.decls) && /border: 1\.5px solid #FFFFFF !important/.test(r.decls)));

  /* 콤보 팝 배지 */
  ok('콤보 팝 배지 — 웜 화이트 999px + 스트로베리 글자 · 등장/퇴장 키프레임 v153M3ComboPop', RULES.some(r => /\.v153-m3-combo\s*\{/.test(r.header) && /border: 1\.5px solid #FFB8CB !important/.test(r.decls) && /color: #D24E74 !important/.test(r.decls) && /v153M3ComboPop/.test(r.decls)) && KEYFRAMES.some(k => /@keyframes v153M3ComboPop/.test(k)));

  /* Tile Master — 클린 웜크림 + 딥틸 1톤 */
  ok('타일 트리오 — 밝은 웜크림 배경(#FBF5EA·#FFFEFB) + 라디얼 (#E9D9BC·#E8D5B5 옛 베이지 0)', RULES.some(r => /\[data-game="tileking"\]\.v153-tk\s*\{/.test(r.header) && /#FBF5EA/.test(r.decls) && /radial-gradient/.test(r.decls)) && RULES.some(r => /\.v96-screen\s*\{/.test(r.header) && /#FFFEFB 0%, #FDF6EA 52%, #F9EEDD 100%/.test(r.decls)) && !/#E9D9BC|#E8D5B5/.test(CSS));
  const tkBtn = RULES.find(r => /\.v96-tkbtn\.v96-tkbtn\s*\{/.test(r.header) && /#tileHud#tileHud#tileHud#tileHud/.test(r.header));
  ok('하단 부스터 버튼 — 웜크림/화이트 플랫 라운드(16px·48px) + 1px 얇은 테두리 (원형 베벨·우드 그라데이션 0)', !!tkBtn && /background-color: #FFFFFF !important/.test(tkBtn.decls) && /linear-gradient\(180deg, #FFFFFF 0%, #FFF7EC 100%\)/.test(tkBtn.decls) && /border: 1px solid #F0E1CD !important/.test(tkBtn.decls) && /border-radius: 16px !important/.test(tkBtn.decls) && /48px/.test(tkBtn.decls) && !/linear-gradient\(180deg, #D6A56A/.test(tkBtn.decls));
  ok('버튼 특이도 — v151 3중 ID 규칙을 이기는 4중 ID+attr', /#arcadePlay#arcadePlay#arcadePlay#arcadePlay\[data-game="tileking"\] #tileHud#tileHud#tileHud#tileHud \.v96-tkbtn\.v96-tkbtn/.test(CSS));
  ok('상단 스테이지/칩 — 흰 칩(#FFFFFF) + 딥틸 배지(#1E5B52) + 딥틸 글자', RULES.some(r => /v59Hud#v59Hud\[data-game="tileking"\] \.v59-lv\s*\{/.test(r.header) && /#1E5B52/.test(r.decls) && /#FFFFFF !important/.test(r.decls)) && RULES.some(r => /v59Hud#v59Hud\[data-game="tileking"\] \.v59-chip\s*\{/.test(r.header) && /background-color: #FFFFFF !important/.test(r.decls) && /border: 1px solid #EADBC8 !important/.test(r.decls)));
  const slot = RULES.find(r => /\.v153-tk-overlay \.v153-tk-slot\s*\{/.test(r.header));
  ok('7슬롯 트레이 홈 — 옅은 딥틸 라인(1.5px) + 투명 중앙 + 옅은 inset', !!slot && /border: 1\.5px solid rgba\(30, 91, 82, \.30\) !important/.test(slot.decls) && /background: transparent !important/.test(slot.decls) && /border-radius: 11px !important/.test(slot.decls) && /inset 0 1px 2px rgba\(120, 90, 60, \.10\)/.test(slot.decls));
  const dangerSlot = RULES.find(r => /\.v153-tk-overlay\.is-danger \.v153-tk-slot\s*\{/.test(r.header));
  ok('6/7 위험 — 빨간 테두리(#E84545) + 펄스 v153TkDangerPulse', !!dangerSlot && /border-color: #E84545 !important/.test(dangerSlot.decls) && /animation: v153TkDangerPulse/.test(dangerSlot.decls) && KEYFRAMES.some(k => /v153TkDangerPulse/.test(k)));
  const dangerBadge = RULES.find(r => /\.v153-tk-overlay \.v153-tk-danger\s*\{/.test(r.header));
  ok('위험 미니 배지 — #E84545 빨강 + 흰 글자 + 24px 필 + 기본 숨김, .on 일 때 표시', !!dangerBadge && /background-color: #E84545 !important/.test(dangerBadge.decls) && /color: #FFFFFF !important/.test(dangerBadge.decls) && /border: 1\.5px solid #FFFFFF !important/.test(dangerBadge.decls) && /display: none !important/.test(dangerBadge.decls) && RULES.some(r => /\.v153-tk-danger\.on\s*\{/.test(r.header) && /display: inline-flex !important/.test(r.decls)));
  ok('위험 배지 문구 "위험! 1칸 남음" (모듈 상수 · DANGER_TEXT)', /var DANGER_TEXT = '위험! 1칸 남음'/.test(MOD));
  ok('힌트 강조 마크 — 황금 사각 글로우(#FFC24B) + 펄스 v153TkHintPulse', RULES.some(r => /\.v153-tk-hint-mark\s*\{/.test(r.header) && /border: 2\.5px solid #FFC24B !important/.test(r.decls) && /v153TkHintPulse/.test(r.decls)) && KEYFRAMES.some(k => /v153TkHintPulse/.test(k)));

  /* v160 44172 — 타일 트리오 상단 3줄 고정: 타이머 ↔ FEVER 바 ↔ 점수 칩 완전 분리 */
  ok('타일 트리오 상단 3줄 — row1 S.1·칩 safe+14 · row2 ←/▾ safe+50 · 타이머 safe+46 · 밴드 safe+110(고정 52px)',
    RULES.some(r => /\.v59-lv/.test(r.header) && /top: calc\(var\(--v59-top\) \+ 14px\) !important/.test(r.decls))
    && RULES.some(r => /\.v59-back/.test(r.header) && /top: calc\(var\(--v59-top\) \+ 50px\) !important/.test(r.decls))
    && RULES.some(r => /\.v59-center\s*\{/.test(r.header) && /top: calc\(var\(--v59-top\) \+ 46px\) !important/.test(r.decls))
    && RULES.some(r => /#v160TkTop\s*\{/.test(r.header) && /top: calc\(var\(--v59-top\) \+ 110px\) !important/.test(r.decls) && /height: 52px !important/.test(r.decls)));
  ok('v160 상단 밴드 — FEVER 필(172×20) + 경고 알약(24px, .on 표시) · 가로모드 숨김', RULES.some(r => /\.v160-tk-fever\s*\{/.test(r.header) && /width: 172px !important/.test(r.decls) && /height: 20px !important/.test(r.decls)) && RULES.some(r => /\.v160-tk-warn\s*\{/.test(r.header) && /display: none !important/.test(r.decls)) && RULES.some(r => /\.v160-tk-warn\.on\s*\{/.test(r.header) && /display: inline-flex !important/.test(r.decls)) && RULES.some(r => /orientation:\s*landscape/.test(r.media) && /#v160TkTop/.test(r.header) && /display: none !important/.test(r.decls)));
  ok('v160 빈칸 N DOM 필 — 흰 필 24px · translate(-100%,-50%) · 경고/위험 색', RULES.some(r => /\.v160-tk-free\s*\{/.test(r.header) && /transform: translate\(-100%, -50%\) !important/.test(r.decls) && /height: 24px !important/.test(r.decls) && /background-color: #FFFFFF !important/.test(r.decls)) && RULES.some(r => /\.v160-tk-free\.danger\s*\{/.test(r.header) && /#E84545/.test(r.decls)));

  /* v160 44174 — 상세 정보 모달: 100% 불투명 카드 · 내부 스크롤 · 계속하기 하단 고정 */
  const sheet = RULES.find(r => /#v59InfoDrawer \.v59-info-sheet\s*\{/.test(r.header));
  ok('상세 정보 모달 — 100% 불투명 카드(#FFFFFF→#FFF7EE · alpha<1 배경 0) · opacity 1', !!sheet && /background-color: #FFFDF9 !important/.test(sheet.decls) && /linear-gradient\(180deg, #FFFFFF 0%, #FFF7EE 100%\) !important/.test(sheet.decls) && /opacity: 1 !important/.test(sheet.decls) && !/rgba\(24, 30, 42/.test(sheet.decls) && !/rgba\(10, 14, 20/.test(sheet.decls));
  ok('상세 정보 모달 — 내부 스크롤(overflow-y:auto · overscroll-behavior:contain · touch-action:pan-y)', RULES.some(r => /#v59InfoDrawer \.v59-info-body\s*\{/.test(r.header) && /overflow-y: auto !important/.test(r.decls) && /overscroll-behavior: contain !important/.test(r.decls) && /touch-action: pan-y !important/.test(r.decls) && /min-height: 0 !important/.test(r.decls)));
  ok('상세 정보 모달 — 계속하기 하단 고정(foot flex 0 0 auto · 본문 flex 1 1 auto) + 딥틸 버튼', RULES.some(r => /#v59InfoDrawer \.v59-info-foot\s*\{/.test(r.header) && /flex: 0 0 auto !important/.test(r.decls)) && RULES.some(r => /#v59InfoDrawer \.v59-info-body\s*\{/.test(r.header) && /flex: 1 1 auto !important/.test(r.decls)) && RULES.some(r => /#v59InfoDrawer \.v59-info-resume\s*\{/.test(r.header) && /#1E7A6B 100%\) !important/.test(r.decls)));
  /* v160 캔버스 스킵 스위치 — 모듈이 켜고 게임 캔버스가 확인 */
  const GAMES_B = read('js/petland-v96-games-b.js');
  ok('v160 캔버스 스위치 — 모듈이 __TK_V160_DOM_TOP/DOM_FREE 세우고 games-b 가 확인(캔버스 상단 밴드·빈칸 배지 스킵)', /__TK_V160_DOM_TOP/.test(MOD) && /__TK_V160_DOM_FREE/.test(MOD) && /!window\.__TK_V160_DOM_TOP/.test(GAMES_B) && /!window\.__TK_V160_DOM_FREE/.test(GAMES_B) && /#v160TkTop'\); const rt = qt && qt\.getBoundingClientRect/.test(GAMES_B));
  ok('v160 match3 모션 — 낙하 대기 = 실제 애니메이션 길이(m3FallDur) · 스왑/무효 스왑 탄성 슬라이드(m3SlideTiles)', /function m3FallDur\(rows, combo\)/.test(read('js/petland-match3.js')) && /const fallWait = \(maxFall > 0 \? m3FallDur\(maxFall, M3\.chain\) : 230\) \+ 16;/.test(read('js/petland-match3.js')) && /function m3SlideTiles\(/.test(read('js/petland-match3.js')) && /m3SlideTiles\(\[\[a, bc - ac, br - ar\], \[b, ac - bc, ar - br\]\], sz, 205/.test(read('js/petland-match3.js')));

  /* 가로모드 안전 가드 */
  const land = MEDIAS.find(m => /orientation:\s*landscape/.test(m) && /max-height:\s*660px/.test(m));
  ok('가로모드 max-height 660px 안전 가드 존재', !!land, land);
  const landRules = RULES.filter(r => /orientation:\s*landscape/.test(r.media) && /max-height:\s*660px/.test(r.media));
  ok('가로모드에서 장식 리본·부스터 독·별 게이지 숨김 (display:none)', landRules.some(r => /\.v153-m3-ribbon\s*\{/.test(r.header) && /display: none/.test(r.decls)) && landRules.some(r => /\.v153-m3-dock\s*\{/.test(r.header) && /display: none/.test(r.decls)) && landRules.some(r => /\.v153-m3-stars\s*\{/.test(r.header) && /display: none/.test(r.decls)));
  ok('가로모드 max-height 안전 가드 — m3-wrap / v96-screen / 오버레이 / 위험 배지', landRules.some(r => /\.m3-wrap\.m3-wrap\s*\{/.test(r.header) && /max-height: calc\(100dvh - 12px\)/.test(r.decls)) && landRules.some(r => /\.v96-screen\s*\{/.test(r.header) && /max-height: 100dvh/.test(r.decls)) && landRules.some(r => /\.v153-tk-overlay\s*\{/.test(r.header) && /max-height: 100dvh/.test(r.decls)) && landRules.some(r => /\.v153-tk-danger\s*\{/.test(r.header) && /max-height: 20px/.test(r.decls)));
  const landAny = RULES.filter(r => /orientation:\s*landscape/.test(r.media) && !/max-height/.test(r.media));
  ok('가로 전 높이·데스크톱(min-width 850) 가드 — 리본·별 게이지 숨김', landAny.some(r => /\.v153-m3-ribbon\s*\{/.test(r.header) && /display: none/.test(r.decls)) && landAny.some(r => /\.v153-m3-stars\s*\{/.test(r.header) && /display: none/.test(r.decls)) && landAny.some(r => /min-width:\s*850px/.test(r.media)));
  ok('style-v152-landscape 와 충돌 0 — is-landscape 셀렉터 미사용', !/is-landscape/.test(CSS));
  /* v154: 세로 STAGE 1↔별 게이지 간격 · 가로 보드/HUD 분리 */
  ok('v154 세로 — 별 게이지 +75px · 목표 칩/뒤로가기 줄 +18px (portrait)', RULES.some(r => /orientation:\s*portrait/.test(r.media) && /\.v59-slots/.test(r.header) && /top: calc\(var\(--hud-r2\) \+ 18px\)/.test(r.decls)) && RULES.some(r => /orientation:\s*portrait/.test(r.media) && /\.v59-back/.test(r.header) && /top: calc\(var\(--hud-r2\) \+ 18px\)/.test(r.decls)));
  ok('v154 가로 — 보드 오른쪽 열 · 힌트/버튼 왼쪽 열(겹침 0 규칙)', landRules.some(r => /#match3Hud#match3Hud\.on/.test(r.header) && /grid-template-columns: minmax\(0, 1fr\) auto/.test(r.decls)) && landRules.some(r => /#m3Hint\.m3-hint/.test(r.header) && /position: static/.test(r.decls)) && landRules.some(r => /#m3HintBtn/.test(r.header) && /position: static/.test(r.decls)));
  ok('reduced-motion — 애니메이션 즉시 종료 규칙', MEDIAS.some(m => /prefers-reduced-motion:\s*reduce/.test(m)) && RULES.some(r => /prefers-reduced-motion/.test(r.media) && /animation-duration:\s*\.01s/.test(r.decls)));
}

/* ================================================================ [2~9] jsdom 런타임 */
(async function main() {
  const HTML = `<!doctype html><html><head></head><body>
    <div id="arcadePlay" class="show v59" data-game="match3">
      <div id="match3Hud" class="arc-hud on">
        <div class="m3-top glass"><span id="m3Stage">STAGE 1</span><span id="m3Moves">이동 24</span></div>
        <div class="m3-goalrow" id="m3Goals"></div>
        <div class="m3-scorebar glass"><b id="m3Score">0</b><span>점</span><span id="m3Combo"></span></div>
        <div class="m3-wrap"><div id="m3Board" class="m3-board"><button type="button" class="m3-cell" data-idx="0"></button><button type="button" class="m3-cell" data-idx="1"></button></div><div id="m3Float"></div></div>
        <div id="m3Hint" class="m3-hint"></div>
        <div id="m3Actions"><button type="button" id="m3HintBtn">힌트 보기</button><button type="button" id="m3HelpBtn">?</button></div>
      </div>
      <div id="tileHud" class="v96-hud arc-hud">
        <div class="v96-screen">
          <div class="v96-head"></div>
          <div class="v96-stage"><canvas id="tkcv"></canvas></div>
          <div class="v96-foot"><div class="v96-tkitems">
            <button type="button" class="v96-tkbtn undo" data-tk-item="undo"><i>3</i></button>
            <button type="button" class="v96-tkbtn wand" data-tk-item="wand"><i>1</i></button>
            <button type="button" class="v96-tkbtn shuffle" data-tk-item="shuffle"><i>1</i></button>
            <button type="button" class="v96-tkbtn raise" data-tk-item="raise"><i>1</i></button>
          </div></div>
        </div>
      </div>
      <div id="v59Hud" data-game="match3">
        <i class="v59-bar"><b id="v59BarFill"></b></i>
        <span class="v59-lv" id="v59Lv">S.1</span>
        <div class="v59-chips"><span class="v59-chip"><em>점수</em><b>0</b></span></div>
        <div class="v59-center"><b id="v59Big">이동 24</b><span id="v59Sub">STAGE 1</span></div>
        <button type="button" class="v59-back" id="v59Back"></button>
        <div class="v59-slots" id="v59Slots"></div>
      </div>
    </div>
  </body></html>`;
  const dom = new JSDOM(HTML, { pretendToBeVisual: true, runScripts: 'outside-only', url: 'https://example.test/' });
  const win = dom.window, doc = win.document;
  win.__CPL_V153_NO_AUTOBOOT = true;
  win.CPL = { W: {} };
  win.eval(MOD);
  const M = win.MatchTileSkins;

  console.log('\n[2] API · CSS 자동 주입');
  ok('window.MatchTileSkins 존재 · version 153', !!M && M.version === 153);
  ok('별칭 CPL.MatchTileSkins · CPL.V153MatchTileSkins 동일', win.CPL.MatchTileSkins === M && win.CPL.V153MatchTileSkins === M);
  ok('API 함수 전부 공개', ['installCss', 'boot', 'shutdown', 'tick', 'decorateMatch3', 'decorateTileking', 'leaveGame', 'showM3Combo', 'clearM3Combo', 'computeM3Stars', 'armM3Booster', 'fireM3Booster', 'boosterCells', 'getM3Charges', 'resetM3Charges', 'traySlotsPct', 'dangerAnchorPct', 'tkDanger', 'tkHintSet', 'toggleTilekingHint', 'clearTilekingHint'].every(k => typeof M[k] === 'function'));
  ok('DANGER_TEXT = "위험! 1칸 남음"', M.DANGER_TEXT === '위험! 1칸 남음');
  ok('부스터 4종 정의 — hammer/row/col/mirror (3/2/2/1)', M.M3_BOOSTERS.map(b => b.kind).join(',') === 'hammer,row,col,mirror' && M.M3_BOOSTERS.map(b => b.charges).join(',') === '3,2,2,1');
  const l1 = M.installCss(doc);
  ok('installCss — <link id=v153-match-tile-skins-css> 1회 주입 · href 일치', !!l1 && l1.id === 'v153-match-tile-skins-css' && /style-v153-match-tile-skins\.css\?v=183/.test(l1.getAttribute('href')) && doc.querySelectorAll('link[href*="style-v153-match-tile-skins.css"]').length === 1);
  const l2 = M.installCss(doc);
  ok('installCss 중복 주입 0', l1 === l2 && doc.querySelectorAll('link[href*="style-v153-match-tile-skins.css"]').length === 1);

  /* ---- 공용 스텁 ---- */
  const W = win.CPL.W;
  const cellTypes = []; for (let i = 0; i < 64; i++) cellTypes.push((i * 7 + Math.floor(i / 8)) % 6);
  const m3 = W.arcade = { m3: { active: true, over: false, busy: false, runId: 7, stage: 1, score: 0, moves: 24, grid: cellTypes.map(t => ({ t, sp: 0 })) } };
  const resolves = []; let renders = 0;
  W.match3State = () => ({ active: m3.m3.active, stage: 1, score: m3.m3.score, star2: 1150, star3: 1550, star1: 1000, moves: 24, over: m3.m3.over });
  W.match3Debug = {
    resolve: (set) => { resolves.push(Array.from(set)); return Promise.resolve(); },
    render: () => { renders++; },
    stageCfg: () => ({ star1: 1000, star2: 1150, star3: 1550 })
  };
  const tkRects = Array.from({ length: 7 }, (_, i) => ({ x: 44 + i * 48, y: 454, w: 44, h: 40 }));
  const tkRaiseRects = Array.from({ length: 5 }, (_, i) => ({ x: 92 + i * 48, y: 397, w: 44, h: 40 }));
  const tkGeom = { Kx: 1.42, Ky: 1.42, Kt: 1.16, ox: 40, oy: 60, tx: -33.6, ty: 200, H: 788 };
  function tkState(o) {
    o = o || {};
    const tray = o.tray || Array.from({ length: o.trayLen == null ? 4 : o.trayLen }, (_, i) => i % 6);
    return {
      active: o.active !== false, over: !!o.over, stage: 1, score: 100, time: 60,
      tray: tray, trayFree: 7 - tray.length, trayRects: tkRects, raiseRects: tkRaiseRects, geom: tkGeom,
      feverT: o.feverT || 0, feverPts: o.feverPts || 0,
      tileRects: o.tileRects || []
    };
  }
  const ap = doc.getElementById('arcadePlay');

  /* ================================================================ [3] 매치3 장식 + 격리 */
  console.log('\n[3] 스코프 격리 — match3 장식');
  M.boot(); M.tick();
  ok('boot — 아케이드 표시 중 match3: ap.v153-m3 · v153-tk 아님', ap.classList.contains('v153-m3') && !ap.classList.contains('v153-tk'));
  ok('로열 리본 #v153M3Ribbon 이 #arcadePlay 안에', !!doc.getElementById('v153M3Ribbon') && doc.getElementById('v153M3Ribbon').parentNode === ap);
  ok('별 게이지 #v153M3Stars 가 #v59Hud 안 — 별 3개 + 트랙', (() => { const s = doc.getElementById('v153M3Stars'); return !!s && s.parentNode === doc.getElementById('v59Hud') && s.querySelectorAll('.v153-m3-star').length === 3 && !!s.querySelector('.v153-m3-star-track i'); })());
  const dock = doc.getElementById('v153M3Dock');
  ok('부스터 독 #v153M3Dock 이 #match3Hud 안 — 4버튼 [hammer,row,col,mirror]', !!dock && dock.parentNode === doc.getElementById('match3Hud') && Array.from(dock.querySelectorAll('[data-m3-booster]')).map(b => b.getAttribute('data-m3-booster')).join(',') === 'hammer,row,col,mirror');
  ok('부스터 독 초기 수량 3/2/2/1 + 3D WebP 아이콘 4장', Array.from(dock.querySelectorAll('.v153-m3-bs-count')).map(c => c.textContent).join(',') === '3,2,2,1' && dock.querySelectorAll('.v153-m3-bs-ico img').length === 4 && /puzzle_hammer\.webp/.test(dock.innerHTML));
  ok('match3 활성 중 타일 트리오 장식 0 — #v153TkOverlay · #v153TkHint 없음', !doc.getElementById('v153TkOverlay') && !doc.getElementById('v153TkHint'));
  ok('tick 반복해도 리본·독·게이지 1개 (중복 생성 0)', (M.tick(), M.tick(), doc.querySelectorAll('#v153M3Ribbon').length === 1 && doc.querySelectorAll('#v153M3Dock').length === 1 && doc.querySelectorAll('#v153M3Stars').length === 1));

  /* ================================================================ [4] 별 게이지 */
  console.log('\n[4] 스위트 팡팡! 별 1/2/3 진행 게이지');
  {
    const s0 = M.computeM3Stars(0, 1000, 1150, 1550);
    const s1 = M.computeM3Stars(1000, 1000, 1150, 1550);
    const s2 = M.computeM3Stars(1150, 1000, 1150, 1550);
    const s3 = M.computeM3Stars(1550, 1000, 1150, 1550);
    const s4 = M.computeM3Stars(99999, 1000, 1150, 1550);
    ok('computeM3Stars — 0점 0별 0% · star1 1별 65% · star2 2별 74% · star3 3별 100% · 초과 100% 캡',
      s0.earned === 0 && s0.pct === 0 && s1.earned === 1 && s1.pct === 65 && s2.earned === 2 && s2.pct === 74 && s3.earned === 3 && s3.pct === 100 && s4.earned === 3 && s4.pct === 100);
    m3.m3.score = 800; M.tick();
    const st = doc.getElementById('v153M3Stars');
    ok('800점 — data-stars 0 · data-pct 52 · 채움 52% · on 별 0', st.getAttribute('data-stars') === '0' && st.getAttribute('data-pct') === '52' && st.querySelector('.v153-m3-star-track i').style.width === '52%' && st.querySelectorAll('.v153-m3-star.on').length === 0);
    m3.m3.score = 1200; M.tick();
    ok('1200점 — data-stars 2 · data-pct 77 · on 별 2개 · aria 라벨', st.getAttribute('data-stars') === '2' && st.getAttribute('data-pct') === '77' && st.querySelectorAll('.v153-m3-star.on').length === 2 && /별 2\/3/.test(st.getAttribute('aria-label')));
    m3.m3.score = 1600; M.tick();
    ok('1600점 — 3별 전부 on · 100%', st.getAttribute('data-stars') === '3' && st.querySelectorAll('.v153-m3-star.on').length === 3 && st.querySelector('.v153-m3-star-track i').style.width === '100%');
    m3.m3.score = 0; M.tick();
  }

  /* ================================================================ [5] showM3Combo + SfxJuice */
  console.log('\n[5] showM3Combo — 콤보 팝 배지 · SfxJuice 안전 연동');
  {
    delete win.SfxJuice;
    const before = M._state().stats.errors;
    const e3 = M.showM3Combo(3, { duration: 0 });
    ok('SfxJuice 없음 — 예외 0 · 팝 배지 생성(.v153-m3-combo-c3 · "콤보 ×3" · "연쇄 폭발!")', !!e3 && e3.classList.contains('v153-m3-combo') && e3.classList.contains('v153-m3-combo-c3') && /콤보 ×3/.test(e3.textContent) && /연쇄 폭발!/.test(e3.textContent) && M._state().stats.errors === before);
    ok('팝 배지 레이어 #match3Hud 안 · role=status · data-chain', e3.getAttribute('role') === 'status' && e3.getAttribute('data-chain') === '3' && e3.parentNode.classList.contains('v153-m3-combo-layer') && e3.parentNode.parentNode === doc.getElementById('match3Hud'));
    const e3b = M.showM3Combo(3, { duration: 0 });
    ok('같은 chain 140ms 내 재호출 쓰로틀 — null', e3b === null);
    const sfx = [];
    win.SfxJuice = { match: (c) => { sfx.push(c); } };
    const e4 = M.showM3Combo(4, { duration: 0 });
    ok('SfxJuice.match(chain) 연동 — 4 전달 · 팝 배지 생성', sfx.length === 1 && sfx[0] === 4 && !!e4 && e4.classList.contains('v153-m3-combo-c4'));
    const e5 = M.showM3Combo(5, { duration: 0 });
    ok('chain 5 — "콤보 ×5" + "로열 버스트!"', !!e5 && /콤보 ×5/.test(e5.textContent) && /로열 버스트!/.test(e5.textContent));
    win.SfxJuice = { match: () => { throw new Error('sfx boom'); } };
    let threw = false, e6 = null;
    try { e6 = M.showM3Combo(6, { duration: 0 }); } catch (e) { threw = true; }
    ok('SfxJuice.match 가 던져도 예외 0 — 배지·콤보 카운트 진행', !threw && !!e6 && M._state().stats.errors === before && M._state().stats.sfxErrors >= 1);
    win.SfxJuice = { match: 'not-a-function' };
    threw = false; try { M.showM3Combo(2, { duration: 0 }); } catch (e) { threw = true; }
    ok('SfxJuice.match 가 함수가 아니어도 예외 0', !threw);
    win.SfxJuice = null;
    threw = false; try { M.showM3Combo(1, { duration: 0 }); } catch (e) { threw = true; }
    ok('SfxJuice null — 예외 0 · chain 1 = "매치!"', !threw && /매치!/.test(doc.querySelector('.v153-m3-combo').textContent));
    /* duration 0 — 비동기 자동 제거 */
    await new Promise(r => setTimeout(r, 25));
    ok('팝 배지 자동 제거 (duration 0 → 타이머) · 빈 레이어 제거', !doc.querySelector('.v153-m3-combo') && !doc.querySelector('.v153-m3-combo-layer'));
    win.SfxJuice = { match: () => {} };
    const ex = M.showM3Combo(3, { x: 120, y: 240, duration: 3000 });
    ok('위치 옵션(x,y) — 절대 좌표 반영', !!ex && ex.style.left === '120px' && ex.style.top === '240px');
    M.clearM3Combo();
    ok('clearM3Combo — 레이어 제거', !doc.querySelector('.v153-m3-combo-layer'));
    delete win.SfxJuice;
    ok('콤보 호출 누적 — combos ≥ 6', M._state().stats.combos >= 6, M._state().stats.combos);
  }

  /* ================================================================ [6] 부스터 독 */
  console.log('\n[6] 부스터 독 — 망치 · 가로 로켓 · 세로 로켓 · 미러볼');
  {
    /* 순수 boosterCells */
    ok('boosterCells hammer — 1칸', JSON.stringify(M.boosterCells('hammer', 12, m3.m3)) === '[12]');
    const row = M.boosterCells('row', 27, m3.m3);
    ok('boosterCells row — idx 27(3행) → 24..31 8칸', JSON.stringify(row) === JSON.stringify([24, 25, 26, 27, 28, 29, 30, 31]));
    const col = M.boosterCells('col', 10, m3.m3);
    ok('boosterCells col — idx 10(2열) → 2,10,...,58 8칸', JSON.stringify(col) === JSON.stringify([2, 10, 18, 26, 34, 42, 50, 58]));
    const t5 = cellTypes[5];
    const mirror = M.boosterCells('mirror', 5, m3.m3);
    const expMirror = cellTypes.map((t, i) => t === t5 ? i : -1).filter(i => i >= 0);
    ok('boosterCells mirror — idx 5 와 같은 간식(type ' + t5 + ') 전부 ' + expMirror.length + '칸', JSON.stringify(mirror) === JSON.stringify(expMirror) && mirror.length >= 8);
    ok('boosterCells — 알 수 없는 kind/빈 칸 → []', M.boosterCells('nope', 5, m3.m3).length === 0 && M.boosterCells('hammer', 99, m3.m3).length === 0);

    /* 독 탭 → 보드 탭 → resolve(Set) */
    const rowBtn = dock.querySelector('[data-m3-booster="row"]');
    rowBtn.click();
    ok('독 버튼 탭 — armed=row · 버튼 .armed · aria-pressed true · 독 .armed', M._state().armed === 'row' && rowBtn.classList.contains('armed') && rowBtn.getAttribute('aria-pressed') === 'true' && dock.classList.contains('armed'));
    const cell1 = doc.querySelector('.m3-cell[data-idx="1"]');
    cell1.dispatchEvent(new win.MouseEvent('pointerdown', { bubbles: true, cancelable: true }));
    ok('보드 칸 탭(pointerdown) — idx 1(0행) → resolve(Set) 0~7 8칸 · armed 해제', resolves.length === 1 && JSON.stringify(resolves[0]) === JSON.stringify([0, 1, 2, 3, 4, 5, 6, 7]) && M._state().armed === null && !rowBtn.classList.contains('armed'));
    ok('resolve 직후 busy=true (연쇄 진행 잠금)', m3.m3.busy === true);
    await Promise.resolve(); await Promise.resolve();
    ok('resolve 완료 — busy=false · render() 호출', m3.m3.busy === false && renders >= 1);
    ok('수량 차감 — row 2→1 · 독 배지 갱신', M.getM3Charges().row === 1 && rowBtn.querySelector('.v153-m3-bs-count').textContent === '1');

    /* fireM3Booster 직접 — hammer / col / mirror */
    resolves.length = 0;
    ok('fireM3Booster hammer idx 12 → [12]', M.fireM3Booster('hammer', 12) === true && JSON.stringify(resolves[0]) === '[12]');
    await Promise.resolve(); await Promise.resolve();
    M.fireM3Booster('col', 10);
    await Promise.resolve(); await Promise.resolve();
    ok('fireM3Booster col idx 10 → 2열 8칸 · busy 해제', (() => { const r = resolves[resolves.length - 1]; return r.length === 8 && r[0] === 2 && r[7] === 58 && m3.m3.busy === false; })());
    M.fireM3Booster('mirror', 5);
    await Promise.resolve(); await Promise.resolve();
    ok('fireM3Booster mirror idx 5 → 같은 간식 전부', JSON.stringify(resolves[resolves.length - 1]) === JSON.stringify(expMirror));
    ok('충전 소진 확인 — hammer 3→2 · row 1 · col 2→1 · mirror 1→0', M.getM3Charges().hammer === 2 && M.getM3Charges().row === 1 && M.getM3Charges().col === 1 && M.getM3Charges().mirror === 0);

    /* 수량 0 / busy / over 가드 */
    resolves.length = 0;
    ok('mirror 수량 0 — fire false · resolve 미호출 · 버튼 empty+disabled', M.fireM3Booster('mirror', 3) === false && resolves.length === 0 && dock.querySelector('[data-m3-booster="mirror"]').classList.contains('empty') && dock.querySelector('[data-m3-booster="mirror"]').disabled === true);
    M.armM3Booster('mirror');
    ok('수량 0 부스터는 arm 불가', M._state().armed === null);
    m3.m3.busy = true;
    ok('busy 중 fire false · arm 불가', M.fireM3Booster('hammer', 3) === false && resolves.length === 0 && M.armM3Booster('hammer') === null);
    m3.m3.busy = false;
    m3.m3.over = true;
    ok('over 중 fire false · arm 불가', M.fireM3Booster('hammer', 3) === false && M.armM3Booster('hammer') === null);
    m3.m3.over = false;
    /* 해머 3회 소진 → 4번째 거부 */
    M.resetM3Charges(); M.tick();
    resolves.length = 0;
    M.fireM3Booster('hammer', 0); await Promise.resolve(); await Promise.resolve();
    M.fireM3Booster('hammer', 1); await Promise.resolve(); await Promise.resolve();
    M.fireM3Booster('hammer', 2); await Promise.resolve(); await Promise.resolve();
    ok('해머 3회 사용 후 수량 0 · 4번째 false', M.getM3Charges().hammer === 0 && M.fireM3Booster('hammer', 3) === false && resolves.length === 3);
    /* 같은 버튼 다시 누르면 disarm */
    rowBtn.click();
    ok('독 버튼 탭 → armed=row', M._state().armed === 'row' && rowBtn.classList.contains('armed'));
    rowBtn.click();
    ok('같은 독 버튼 두 번 → armed 해제', M._state().armed === null && !rowBtn.classList.contains('armed'));
    /* 스테이지 변경 → 충전 리셋 */
    const oldStageCfg = W.match3State;
    W.match3State = () => ({ active: true, stage: 2, score: 0, star2: 1150, star3: 1550 });
    M.tick();
    ok('스테이지 2 시작 — 부스터 충전 리셋(3/2/2/1) · 배지 복구', M.getM3Charges().hammer === 3 && M.getM3Charges().row === 2 && M.getM3Charges().mirror === 1 && dock.querySelector('[data-m3-booster="mirror"] .v153-m3-bs-count').textContent === '1' && dock.querySelector('[data-m3-booster="mirror"]').disabled === false);
    W.match3State = oldStageCfg;
    M.tick();

    /* 부스터로 목표를 다 채웠을 때 — 게임 자신의 승리 판정 경로로 교환 핸드오프 */
    let swapped = null;
    W.match3State = () => ({ active: true, stage: 1, score: 0, star2: 1150, star3: 1550, goalsDone: true, over: false, busy: false });
    W.match3FindMove = () => [4, 5];
    const oldSwapPair = W.match3Debug.swapPair;
    W.match3Debug.swapPair = (a, b) => { swapped = [a, b]; return Promise.resolve(); };
    M.resetM3Charges(); M.tick();
    M.fireM3Booster('hammer', 4);
    await Promise.resolve(); await Promise.resolve();
    ok('부스터로 목표 완성(goalsDone) → match3FindMove→swapPair 승리 판정 핸드오프', !!swapped && swapped[0] === 4 && swapped[1] === 5 && M._state().stats.winHandoffs === 1);
    W.match3Debug.swapPair = oldSwapPair; W.match3State = oldStageCfg; delete W.match3FindMove;
    M.tick();
  }

  /* ================================================================ [7] 타일 트리오 — 우드 홈 · 6/7 위험 */
  console.log('\n[7] 타일 트리오 — 7슬롯 우드 트레이 홈 · 6/7 위험 토글/즉시 해제');
  {
    let tk = tkState({ trayLen: 4, tileRects: [] });
    W.tileState = () => tk;
    ap.setAttribute('data-game', 'tileking');
    doc.getElementById('v59Hud').setAttribute('data-game', 'tileking');
    M._setCanvasRect({ left: 10, top: 20, width: 420, height: 788 });
    M.tick();
    const ov = doc.getElementById('v153TkOverlay');
    ok('타일 트리오 전환 — ap.v153-tk · v153-m3 해제 · match3 장식 전부 제거', ap.classList.contains('v153-tk') && !ap.classList.contains('v153-m3') && !doc.getElementById('v153M3Ribbon') && !doc.getElementById('v153M3Stars') && !doc.getElementById('v153M3Dock'));
    ok('우드 트레이 오버레이 #v153TkOverlay — 7슬롯 + 힌트레이어 + 위험 배지', !!ov && ov.parentNode === ap && ov.querySelectorAll('.v153-tk-slot').length === 7 && !!ov.querySelector('.v153-tk-hintlayer') && !!ov.querySelector('.v153-tk-danger'));
    ok('위험 배지 문구 "위험! 1칸 남음" · 초기 숨김(off) · is-danger 아님', doc.getElementById('v153TkDanger').textContent === '위험! 1칸 남음' && !doc.getElementById('v153TkDanger').classList.contains('on') && !ov.classList.contains('is-danger') && M._state().danger === false);
    ok('오버레이 rect — 캔버스에 1:1 고정(10,20,420×788)', ov.style.left === '10px' && ov.style.top === '20px' && ov.style.width === '420px' && ov.style.height === '788px');
    const slots = M.traySlotsPct(tk, 788);
    ok('traySlotsPct — 7개 · 0번 left 4.15% top 92.21% w 12.15% h 5.89%',
      slots.length === 7 && near(slots[0].left, 4.15) && near(slots[0].top, 92.21) && near(slots[0].width, 12.15) && near(slots[0].height, 5.89), slots[0]);
    ok('traySlotsPct — 6번 left 83.7% (우측 끝 95.85%)', near(slots[6].left, 83.7) && near(slots[6].left + slots[6].width, 95.85, 0.03), slots[6]);
    const slotEls = ov.querySelectorAll('.v153-tk-slot');
    ok('슬롯 DOM 인라인 % 반영 — 0번(4.15%·92.21%·12.15%·5.89%) · 6번(83.7%)', slotEls[0].style.left === '4.15%' && slotEls[0].style.top === '92.21%' && slotEls[0].style.width === '12.15%' && slotEls[0].style.height === '5.89%' && slotEls[6].style.left === '83.7%');
    ok('힌트 버튼 #v153TkHint — .v96-tkitems 마지막 · 우드 버튼 클래스 · 3D 힌트 WebP', (() => { const b = doc.getElementById('v153TkHint'); return !!b && b.parentNode === doc.querySelector('.v96-tkitems') && b.classList.contains('v96-tkbtn') && /tidy_hint\.webp/.test(b.innerHTML) && b.getAttribute('aria-label') === '힌트'; })());
    ok('기존 도구 4종 유지 — undo/wand/shuffle/raise', ['undo', 'wand', 'shuffle', 'raise'].every(k => !!doc.querySelector('.v96-tkbtn.' + k)));
    ok('tick 반복해도 힌트 버튼 1개 · 오버레이 1개', (M.tick(), M.tick(), doc.querySelectorAll('#v153TkHint').length === 1 && doc.querySelectorAll('#v153TkOverlay').length === 1));

    /* ---- v160 44172: 상단 FEVER 바·경고 알약 DOM 밴드 + `빈칸 N` 필 ---- */
    ok('#v160TkTop 이 #v59Hud 안 — FEVER/경고 두 자식 · 초기 FEVER hidden · 경고 off', (() => { const t = doc.getElementById('v160TkTop'); const fv = doc.getElementById('v160TkFever'), wn = doc.getElementById('v160TkWarn'); return !!t && t.parentNode === doc.getElementById('v59Hud') && !!fv && !!wn && fv.hidden === true && !wn.classList.contains('on'); })());
    ok('캔버스 스위치 — 타일 트리오(세로)에서 __TK_V160_DOM_TOP true · __TK_V160_DOM_FREE true', win.__TK_V160_DOM_TOP === true && win.__TK_V160_DOM_FREE === true);
    tk = tkState({ trayLen: 4, feverPts: 74, tileRects: [] }); M.tick();
    ok('FEVER 74% — 밴드 FEVER 표시 · 채움 74% · 문구 "74%" · 경고 off', doc.getElementById('v160TkFever').hidden === false && doc.getElementById('v160TkFeverFill').style.width === '74%' && doc.getElementById('v160TkFeverTxt').textContent === '74%' && !doc.getElementById('v160TkWarn').classList.contains('on'));
    tk = tkState({ trayLen: 6, feverPts: 74, tileRects: [] }); M.tick();
    ok('빈칸 1 — 경고 알약 on("마지막 한 칸! 다음 타일이면 꽉 참") · 빈칸 필 "빈칸 1" · danger', doc.getElementById('v160TkWarn').classList.contains('on') && doc.getElementById('v160TkWarn').textContent === '마지막 한 칸! 다음 타일이면 꽉 참' && doc.getElementById('v160TkFree').textContent === '빈칸 1' && doc.getElementById('v160TkFree').classList.contains('danger'));
    ok('빈칸 필 위치 — 임시 5칸 왼쪽 행 중앙 (left 15.81% · top 86.77%)', doc.getElementById('v160TkFree').style.left === '15.81%' && doc.getElementById('v160TkFree').style.top === '86.77%', [doc.getElementById('v160TkFree').style.left, doc.getElementById('v160TkFree').style.top]);
    tk = tkState({ trayLen: 5, tileRects: [] }); M.tick();
    ok('빈칸 2 — 경고 .warn2 · 빈칸 필 "빈칸 2" warn2 (danger 아님)', doc.getElementById('v160TkWarn').classList.contains('on') && doc.getElementById('v160TkWarn').classList.contains('warn2') && doc.getElementById('v160TkWarn').textContent === '빈칸 2칸! 같은 3개를 모으세요' && doc.getElementById('v160TkFree').textContent === '빈칸 2' && doc.getElementById('v160TkFree').classList.contains('warn2') && !doc.getElementById('v160TkFree').classList.contains('danger'));
    tk = tkState({ trayLen: 4, tileRects: [] }); M.tick();
    ok('빈칸 3 — 경고 off · 빈칸 필 "빈칸 3" 평상복', !doc.getElementById('v160TkWarn').classList.contains('on') && doc.getElementById('v160TkFree').textContent === '빈칸 3' && !doc.getElementById('v160TkFree').classList.contains('danger') && !doc.getElementById('v160TkFree').classList.contains('warn2'));
    tk = tkState({ trayLen: 4, feverT: 3, tileRects: [] }); M.tick();
    ok('FEVER TIME — .on · 문구 "×2 · 3.0초" · 채움 60%', doc.getElementById('v160TkFever').classList.contains('on') && doc.getElementById('v160TkFeverTxt').textContent === '×2 · 3.0초' && doc.getElementById('v160TkFeverFill').style.width === '60%');
    tk = tkState({ trayLen: 4, tileRects: [] }); M.tick();
    ok('FEVER 0 — 밴드 FEVER 다시 hidden', doc.getElementById('v160TkFever').hidden === true);

    /* 위험 상태: 6/7 (trayFree 1) */
    tk = tkState({ trayLen: 6, tileRects: [] });
    M.tick();
    const badge = doc.getElementById('v153TkDanger');
    ok('6/7 사용(trayFree 1) — .is-danger · 배지 on · data-tray-free 1 · _state().danger true', ov.classList.contains('is-danger') && badge.classList.contains('on') && ov.getAttribute('data-tray-free') === '1' && M._state().danger === true);
    ok('채워진 슬롯 6개 .is-filled · 빈 슬롯 1개', ov.querySelectorAll('.v153-tk-slot.is-filled').length === 6);
    ok('배지 앵커 — left 50% · top 92.21%', badge.style.left === '50%' && badge.style.top === '92.21%');
    const anchor = M.dangerAnchorPct(tk, 788);
    ok('dangerAnchorPct — 50% / 92.21% (트레이 블록 중앙 상단)', near(anchor.left, 50) && near(anchor.top, 92.21));
    ok('tkDanger — free 1 만 true · free 0/2/over false', M.tkDanger({ active: true, over: false, trayFree: 1 }) === true && M.tkDanger({ active: true, over: false, trayFree: 2 }) === false && M.tkDanger({ active: true, over: false, trayFree: 0 }) === false && M.tkDanger({ active: true, over: true, trayFree: 1 }) === false && M.tkDanger(null) === false);
    /* 즉시 해제: 5칸(free 2) */
    tk = tkState({ trayLen: 5, tileRects: [] });
    M.tick();
    ok('5/7(trayFree 2) — 같은 tick 에서 즉시 해제 (.is-danger off · 배지 off · danger false)', !ov.classList.contains('is-danger') && !badge.classList.contains('on') && M._state().danger === false && ov.querySelectorAll('.v153-tk-slot.is-filled').length === 5);
    tk = tkState({ trayLen: 3, tileRects: [] }); M.tick();
    ok('3/7 — 위험 아님 유지', !ov.classList.contains('is-danger') && !badge.classList.contains('on'));
    /* 다시 6/7 → 재점등, 7/7 over → 해제 */
    tk = tkState({ trayLen: 6, tileRects: [] }); M.tick();
    ok('6/7 재진입 — 다시 위험 점등', ov.classList.contains('is-danger') && badge.classList.contains('on'));
    tk = tkState({ trayLen: 6, over: true, tileRects: [] }); M.tick();
    ok('게임 종료(over) — 위험·배지 해제', !ov.classList.contains('is-danger') && !badge.classList.contains('on') && M._state().danger === false);
    tk = tkState({ trayLen: 4, tileRects: [] }); M.tick();
    ok('재시작 상태 복귀 — 오버레이 표시 재개(block) · 채워진 슬롯 4', ov.style.display === 'block' && ov.querySelectorAll('.v153-tk-slot.is-filled').length === 4);

    /* ================================================================ [8] 힌트 */
    console.log('\n[8] 타일 트리오 힌트 — 우선순위 · 황금 마크 · 토글/자동 해제');
    const h1 = M.tkHintSet({ tray: [1, 1], tileRects: [{ id: 5, type: 1, x: 23, y: 23 }, { id: 6, type: 2, x: 100, y: 60 }] });
    ok('힌트 ① 트레이 2개 같은 종류 → 남은 1개 완성 후보 (complete · id 5)', h1 && h1.reason === 'complete' && h1.type === 1 && JSON.stringify(h1.ids) === '[5]');
    const h2 = M.tkHintSet({ tray: [2], tileRects: [{ id: 7, type: 2, x: 23, y: 23 }, { id: 8, type: 2, x: 71, y: 23 }, { id: 9, type: 3, x: 119, y: 23 }] });
    ok('힌트 ② 트레이 1개 + 무료 2개 → 두 개 모으기 (pair · ids 7,8)', h2 && h2.reason === 'pair' && JSON.stringify(h2.ids) === '[7,8]');
    const h3 = M.tkHintSet({ tray: [], tileRects: [{ id: 10, type: 3, x: 23, y: 23 }, { id: 11, type: 4, x: 71, y: 23 }, { id: 12, type: 3, x: 119, y: 23 }, { id: 13, type: 3, x: 167, y: 23 }] });
    ok('힌트 ③ 트레이 없음 + 무료 3개 같은 종류 → triple (ids 10,12,13 — type 3)', h3 && h3.reason === 'triple' && JSON.stringify(h3.ids) === '[10,12,13]');
    const h4 = M.tkHintSet({ tray: [], tileRects: [{ id: 20, type: 0, x: 23, y: 23 }, { id: 21, type: 1, x: 71, y: 23 }] });
    ok('힌트 ④ 후보 없음 → 아무 무료 타일 1개 (any · id 20)', h4 && h4.reason === 'any' && JSON.stringify(h4.ids) === '[20]');
    ok('힌트 — 무료 타일 0 → null', M.tkHintSet({ tray: [1], tileRects: [] }) === null);

    /* DOM 통합 — 완성 후보 1개를 황금 사각 마크로 */
    tk = tkState({ tray: [1, 1, 0, 3], tileRects: [{ id: 5, type: 1, x: 23, y: 23 }, { id: 6, type: 2, x: 100, y: 60 }] });
    const hb = doc.getElementById('v153TkHint');
    hb.click();
    const marks = ov.querySelectorAll('.v153-tk-hint-mark');
    ok('힌트 버튼 탭 — hintOn · 버튼 .on · 마크 1개', M._state().hintOn === true && hb.classList.contains('on') && marks.length === 1 && M._state().hintIds.join(',') === '5');
    ok('힌트 마크 % 정렬 — left 9.52% · top 7.61% · w 15.55% · h 8.29%', marks.length === 1 && marks[0].style.left === '9.52%' && marks[0].style.top === '7.61%' && marks[0].style.width === '15.55%' && marks[0].style.height === '8.29%', marks.length ? [marks[0].style.left, marks[0].style.top, marks[0].style.width, marks[0].style.height] : null);
    M.tick();
    ok('tick 후 마크 유지 (재렌더 없음 · 1개)', ov.querySelectorAll('.v153-tk-hint-mark').length === 1);
    hb.click();
    ok('힌트 버튼 다시 탭 — 해제(hintOn false · 마크 0 · 버튼 .on 제거)', M._state().hintOn === false && ov.querySelectorAll('.v153-tk-hint-mark').length === 0 && !hb.classList.contains('on'));
    /* 자동 해제 */
    M.toggleTilekingHint(8);
    ok('toggleTilekingHint(8ms) — 힌트 점등', M._state().hintOn === true && ov.querySelectorAll('.v153-tk-hint-mark').length === 1);
    await new Promise(r => setTimeout(r, 25));
    M.tick();
    ok('2초(테스트 8ms) 경과 — tick 에서 자동 해제', M._state().hintOn === false && ov.querySelectorAll('.v153-tk-hint-mark').length === 0 && !hb.classList.contains('on'));
    /* game over 중에는 힌트 불가 */
    tk = tkState({ tray: [1, 1], over: true, tileRects: [{ id: 5, type: 1, x: 23, y: 23 }] });
    ok('게임 종료 중 힌트 탭 → 불가(false)', M.toggleTilekingHint() === false && M._state().hintOn === false);
  }

  /* ================================================================ [3-b] 다른 게임 전환 — 잔여물 0 */
  console.log('\n[3-b] 다른 게임 전환 — 잔여 장식 0');
  {
    ap.setAttribute('data-game', 'aqua'); M.tick();
    ok('aqua 전환 — v153-m3/v153-tk 해제 · 모든 장식 제거(#v160TkTop 포함 · 캔버스 스위치 off)', !ap.classList.contains('v153-m3') && !ap.classList.contains('v153-tk') && !doc.getElementById('v153TkOverlay') && !doc.getElementById('v153TkHint') && !doc.getElementById('v153M3Ribbon') && !doc.getElementById('v153M3Dock') && !doc.getElementById('v153M3Stars') && !doc.getElementById('v160TkTop') && win.__TK_V160_DOM_TOP === false && win.__TK_V160_DOM_FREE === false && M._state().game === null);
    /* match3 아닐 때 showM3Combo 배지 없음 · 예외 0 */
    const sfx2 = []; win.SfxJuice = { match: (c) => sfx2.push(c) };
    const noneEl = M.showM3Combo(3, { duration: 0 });
    ok('다른 게임 중 showM3Combo — 배지 null · SfxJuice 만 호출 · 예외 0', noneEl === null && sfx2.length === 1 && sfx2[0] === 3);
    delete win.SfxJuice;
    /* arcadePlay 숨김 → 자동 정리 */
    ap.setAttribute('data-game', 'match3'); M.tick();
    ok('match3 재진입 — 다시 장식', !!doc.getElementById('v153M3Dock') && ap.classList.contains('v153-m3'));
    ap.classList.remove('show'); M.tick();
    ok('아케이드 닫힘(show 제거) — 자동 정리', !doc.getElementById('v153M3Dock') && !ap.classList.contains('v153-m3') && M._state().game === null);
  }

  /* ================================================================ [9] 보존 규칙 */
  console.log('\n[9] 보존 규칙 — SAVE_KEY/SAVE_VERSION 불변 · 저장/네트워크 0');
  {
    ok('SAVE_KEY 불변 — cube-pet-land-v24-save', /D\.SAVE_KEY = 'cube-pet-land-v24-save';/.test(DATA));
    ok('SAVE_VERSION 불변 — 24', /D\.SAVE_VERSION = 24;/.test(DATA));
    const MOD_CODE = MOD.replace(/\/\*[\s\S]*?\*\//g, '');
    ok('모듈 — localStorage · SAVE_KEY · .save( 호출 0', !/localStorage/.test(MOD_CODE) && !/SAVE_KEY/.test(MOD_CODE) && !/\.save\s*\(/.test(MOD_CODE));
    ok('모듈 — 네트워크(fetch·XHR·WebSocket) 0', !/\bfetch\s*\(/.test(MOD) && !/XMLHttpRequest/.test(MOD) && !/WebSocket/.test(MOD));
    ok('모듈 — data-game 을 바꾸지 않음(게임 상태 무간섭)', !/setAttribute\(\s*['"]data-game['"]/.test(MOD) && !/removeAttribute\(\s*['"]data-game['"]/.test(MOD));
    ok('모듈 — match3 상태는 읽기 + 공식 W.match3Debug.resolve 만 사용 (M3.moves/score 직접 쓰기 0)', !/\.moves\s*[+-]?=/.test(MOD) && !/\.score\s*[+-]?=/.test(MOD) && /W\.match3Debug|\.match3Debug/.test(MOD));
    ok('모듈 — index.html / 기존 js / css 파일명 무접촉 (신규 3파일만 작성)', !/index\.html/.test(MOD.replace(/\/\*[\s\S]*?\*\//g, '')) && !/petland-match3\.js|petland-v96-games|arcade-play\.css/.test(MOD.replace(/\/\*[\s\S]*?\*\//g, '')));
    ok('런타임 오류 카운터 0', M._state().stats.errors === 0, M._state().stats.errors);
  }

  M.shutdown();
  console.log('\n====================================================');
  console.log('TOTAL PASS ' + PASS + ' · FAIL ' + FAIL);
  if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log(' - ' + f)); process.exitCode = 1; }
  else console.log('ALL PASS ✔');
})().catch(e => { console.error('TEST CRASH', e); process.exitCode = 1; });
