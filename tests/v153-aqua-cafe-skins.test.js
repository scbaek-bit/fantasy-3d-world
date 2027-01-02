/* 🌊☕ v153 병렬 5 — 『오션 먹방!』(Fish Eat Fish) + 『카페』(타이쿤) 장르 정석 UI 스킨 (독립 모듈 검증)
   실행: node tests/v153-aqua-cafe-skins.test.js   (Node + jsdom + vm eval · Chromium 0)
   검증:
     [0] 문법 — node --check · 신규 3파일 존재 · 크기
     [1] CSS 정적 계약 — 오션/카페 스코프 100% 격리(비스코프 0·교차 0·타 게임 0) · 딥오션 #072C40/#28C5D6 · 우드 #5B3B22/#FFF8EC ·
         100% 불투명 · blur 0 · 평면 링 0 · 키프레임 v153 전용 · 좌표 잠금(v148 하단 4요소 · v151 카페) ·
         먹이 폭주 칩 · 1위 크라운 칩 · 행운/XP 두 줄 게이지 · VIP 어닝 · 대접! 허니골드 립 · 가구 트레이 우드 탭 ·
         가로모드 안전 가드 · reduced-motion
     [2] API · CSS 자동 주입(1회)
     [3] 오션 — 스코프 표식 · 행운 트랙 삽입(기존 #aqXpFill/#aqLuckVal 노드 불변) · % 동기화 · 멱등
     [4] 게임 전환 · 잔여물 0 (aqua → match3 → 숨김)
     [5] 카페 — 스코프 표식 · VIP 어닝 상태 동기화 · 우드 트레이 · 오션과 상호 배제
     [6] 빈 DOM · 예외 0 · shutdown
     [7] 보존 규칙 — SAVE_KEY/SAVE_VERSION 불변 · 저장/네트워크 0 · data-game 무간섭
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

const MOD_PATH = 'js/petland-v153-aqua-cafe-skins.js';
const CSS_PATH = 'style-v153-aqua-cafe-skins.css';
const TEST_PATH = 'tests/v153-aqua-cafe-skins.test.js';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const CSS_NC = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const DATA = read('js/petland-data.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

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
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄 · css ' + CSS.split('\n').length + '줄', MOD.split('\n').length > 150 && CSS.split('\n').length > 340);
}

/* ================================================================ [1] CSS 정적 계약 */
console.log('\n[1] CSS 정적 계약 — 스코프 격리 · 딥오션/우드크림 · 좌표 잠금 · 가로모드 가드');
const RULES = []; const KEYFRAMES = []; const STEPS = []; const MEDIAS = [];
{
  const src = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  const stack = []; let buf = '';
  for (let i = 0; i < src.length; i++) {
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
  const selOf = (r) => r.header.replace(/\s*\{$/, '');
  const propsOf = (decls) => { const o = []; const re = /(?:^|;)\s*([a-z-]+)\s*:/g; let m; while ((m = re.exec(decls))) o.push(m[1]); return o; };
  const GEOM = ['top', 'left', 'right', 'bottom', 'width', 'max-width', 'min-width', 'height', 'max-height', 'min-height', 'padding', 'padding-top', 'padding-left', 'padding-right', 'padding-bottom', 'margin', 'margin-top', 'margin-left', 'margin-right', 'margin-bottom', 'position', 'inset', 'font-size'];
  const GEOM_LOCK = GEOM.filter(p => p !== 'padding' && p !== 'padding-top' && p !== 'padding-left' && p !== 'padding-right' && p !== 'padding-bottom' && p !== 'font-size');
  const has = (r, re) => re.test(r.decls);

  ok('CSS 규칙 파싱 — 규칙 ' + RULES.length + ' · 키프레임 ' + KEYFRAMES.length + ' · 미디어 ' + MEDIAS.length,
    RULES.length > 90 && KEYFRAMES.length >= 2 && MEDIAS.length >= 2, RULES.length);
  const unscoped = RULES.filter(r => !/\[data-game="aqua"\]|#cafeUI|body\.mode-cafe/.test(r.header));
  ok('모든 CSS 규칙이 [data-game="aqua"] · #cafeUI · body.mode-cafe 로만 스코프 (비스코프 0)', unscoped.length === 0, unscoped.slice(0, 3).map(r => r.header.slice(0, 90)));
  const aquaRules = RULES.filter(r => /\[data-game="aqua"\]/.test(r.header));
  const cafeRules = RULES.filter(r => !/\[data-game="aqua"\]/.test(r.header) && /#cafeUI/.test(r.header) && /body\.mode-cafe/.test(r.header));
  ok('오션 규칙 ' + aquaRules.length + '개 (>50) · 카페 규칙 ' + cafeRules.length + '개 (>30)', aquaRules.length > 50 && cafeRules.length > 30);
  ok('오션 규칙에 #cafeUI 0 · 카페 규칙에 [data-game="aqua"] 0 (교차 오염 0)',
    aquaRules.every(r => !/#cafeUI/.test(r.header)) && cafeRules.every(r => !/\[data-game="aqua"\]/.test(r.header)));
  ok('aqua 규칙은 전부 #arcadePlay[v59] 또는 body:has(#arcadePlay.show[data-game="aqua"]) 경유',
    aquaRules.every(r => /#arcadePlay(\.v59)?(\[data-game="aqua"\]|\.show\[data-game="aqua"\])/.test(r.header) || /#v59Hud\[data-game="aqua"\]/.test(r.header)));
  ok('다른 게임 스코프(match3·rush·survival·tileking·petdoku·suika·mole) 규칙 0', !/\[data-game="(match3|rush|survival|tileking|petdoku|suika|mole)"/.test(CSS));
  ok('카페 규칙은 전부 html body.mode-cafe #cafeUI 경유', cafeRules.every(r => /^html body\.mode-cafe #cafeUI /.test(selOf(r))));
  ok('키프레임 이름 전부 v153 접두', KEYFRAMES.length >= 2 && KEYFRAMES.every(h => /^@keyframes v153/.test(h)), KEYFRAMES);
  ok('키프레임 단계는 transform·opacity·filter 만 애니메이션 (평면 페인트 0)',
    STEPS.length > 0 && STEPS.every(s => { const ps = propsOf(s.decls); return ps.length > 0 && ps.every(p => ['transform', 'opacity', 'filter'].includes(p)); }),
    STEPS.filter(s => !propsOf(s.decls).every(p => ['transform', 'opacity', 'filter'].includes(p))).slice(0, 2).map(s => s.header));
  const flatRings = RULES.filter(r => /border-radius:\s*50%/.test(r.decls) && /background(-image)?:\s*(transparent|none)/.test(r.decls));
  ok('평면 링/라인원 0 — border-radius:50% + 투명 배경 규칙 0', flatRings.length === 0, flatRings.map(r => r.header.slice(0, 70)));
  ok('blur 0 — backdrop-filter: blur 선언 없음 · 모든 backdrop-filter 는 none', !/backdrop-filter\s*:\s*blur/.test(CSS_NC) && !/backdrop-filter\s+blur/.test(CSS_NC) && (CSS_NC.match(/backdrop-filter\s*:[^;]*;/g) || []).every(x => /none/.test(x)), (CSS_NC.match(/backdrop-filter\s*:[^;]*;/g) || []).filter(x => !/none/.test(x)).slice(0, 2));
  ok('색 토큰 — 딥오션 #072C40 · 아쿠아 #28C5D6 · 골드 #FFE27A / 우드 #5B3B22 · 버터크림 #FFF8EC · 허니 #FFC93F',
    /#072C40/.test(CSS) && /#28C5D6/.test(CSS) && /#FFE27A/.test(CSS) && /#5B3B22/.test(CSS) && /#FFF8EC/.test(CSS) && /#FFC93F/.test(CSS));

  /* ---- 오션: 먹이 폭주 카운트다운 칩 ---- */
  const fc = RULES.find(r => /#aqTraitsFx \.aqfc\.on\s*\{$/.test(r.header));
  ok('먹이 폭주 카운트다운 칩(.aqfc.on) — 999px 칩 · 딥오션 그라데이션 · #28C5D6 inset 링 · 안여백 5/10 · line-height 1.25',
    !!fc && /border-radius:\s*999px/.test(fc.decls) && /linear-gradient\(180deg, #0D4C66 0%, #072C40 100%\)/.test(fc.decls) && /inset 0 0 0 1\.5px #28C5D6/.test(fc.decls) && /padding:\s*5px 10px/.test(fc.decls) && /line-height:\s*1\.25/.test(fc.decls));
  ok('카운트다운 칩 — top/left/right/bottom 불변 (좌표 잠금) · 골드 글자(#FFE9A6) + 시안 링(#28C5D6) 「골드/시안 칩」', !!fc && !/\b(top|left|right|bottom|width|max-width)\s*:/.test(fc.decls) && /color:\s*#FFE9A6/.test(fc.decls) && /#28C5D6/.test(fc.decls));
  const fcAct = RULES.find(r => /#aqTraitsFx \.aqfc\.on\.act\s*\{$/.test(r.header));
  ok('먹이 폭주 발동(.act) — 허니골드 그라데이션 + v153AqFrenzyPulse', !!fcAct && /linear-gradient\(180deg, #FFE98A 0%, #FFD04A 52%, #F5A81C 100%\)/.test(fcAct.decls) && /animation:\s*v153AqFrenzyPulse/.test(fcAct.decls), fcAct ? fcAct.decls.slice(0, 80) : null);

  /* ---- 오션: 접힌 1위 크라운 슬림 칩 ---- */
  const chipMain = RULES.find(r => /#aqTraitsFx #aqRankChip\s*\{$/.test(r.header));
  const chipOn = RULES.find(r => /#aqTraitsFx #aqRankChip\.on\s*\{$/.test(r.header));
  const crown = RULES.find(r => /#aqTraitsFx #aqRankChip::before\s*\{$/.test(r.header));
  ok('1위 슬림 칩(#aqRankChip.on) — 딥오션 그라데이션 + #28C5D6 inset 링', !!chipOn && /linear-gradient\(180deg, #0D4C66 0%, #072C40 100%\)/.test(chipOn.decls) && /inset 0 0 0 1\.5px #28C5D6/.test(chipOn.decls));
  ok('1위 칩 — right/top/height 불변 (좌표 잠금) · overflow visible 로 크라운 노출', !!chipMain && /overflow:\s*visible/.test(chipMain.decls) && chipMain && !/\b(top|left|right|bottom|width|height|max-width)\s*:/.test(chipMain.decls) && !!chipOn && !/\b(top|left|right|bottom|width|height|max-width|max-height)\s*:/.test(chipOn.decls));
  ok('크라운 ::before — crown_rank.png · position absolute · pointer-events none · v153AqCrownBob',
    !!crown && /content:\s*''/.test(crown.decls) && /position:\s*absolute/.test(crown.decls) && /url\('assets\/icons\/chibi\/128\/crown_rank\.png\?v=151'\)/.test(crown.decls) && /pointer-events:\s*none/.test(crown.decls) && /animation:\s*v153AqCrownBob/.test(crown.decls));
  ok('1위 칩 글자색 — 1위 골드 #FFD86B · cm 시안 #7FF3FF', RULES.some(r => /#aqRankChip > b\s*\{$/.test(r.header) && /#FFD86B/.test(r.decls)) && RULES.some(r => /#aqRankChip > em\s*\{$/.test(r.header) && /#7FF3FF/.test(r.decls)));

  /* ---- 오션: 행운 / XP 두 줄 컬러 게이지 바 (.aqsl) — v148 좌표 잠금 ---- */
  const slim = RULES.find(r => /#aqTraitsFx \.aqsl\s*\{$/.test(r.header));
  ok('슬림 바(.aqsl) 스킨 — 딥오션 그라데이션 · 아쿠아 border-color · blur 0', !!slim && /linear-gradient\(180deg, #0B4058 0%, #072C40 100%\)/.test(slim.decls) && /border-color:\s*rgba\(40, 197, 214, \.62\)/.test(slim.decls) && /backdrop-filter:\s*none/.test(slim.decls));
  const slimGeom = slim ? propsOf(slim.decls).filter(p => GEOM.includes(p)) : ['x'];
  ok('슬림 바 .aqsl 자체 규칙에 left/right/top/bottom/width/height/padding/margin/position 선언 0 (v148 right12·bottom92·width152 잠금)', slimGeom.length === 0, slimGeom);
  const aqslFamily = aquaRules.filter(r => /#aqTraitsFx \.aqsl\b/.test(selOf(r)));
  const ANCHOR = ['top', 'left', 'right', 'bottom', 'position', 'max-width', 'min-width'];
  const anchorBad = aqslFamily.flatMap(r => propsOf(r.decls).filter(p => ANCHOR.includes(p)));
  ok('슬림 바 일가족 전체에 top/left/right/bottom/position/max-width 선언 0 (앵커 불변)', anchorBad.length === 0, anchorBad);
  const trackDimBad = aqslFamily.filter(r => /\.aqsl \./.test(selOf(r))).flatMap(r => propsOf(r.decls).filter(p => p === 'width' || p === 'height' || p === 'max-height').map(p => p + ' @ ' + r.header.slice(-44))).filter(x => !/track/.test(x.split(' @ ')[1]));
  ok('슬림 바 자식 규칙의 width/height 는 트랙(.aqsl-track·.v153-aq-luck-track)에만 (컨테이너·행 높이 불변)', trackDimBad.length === 0, trackDimBad);
  ok('CSS 어디에도 bottom: calc(env(safe-area-inset-bottom…) 앵커 덮어쓰기 0', !/bottom:\s*calc\(env\(safe-area-inset-bottom/.test(CSS));
  ok('행운 값 = 민트/시안(#7FF3D6) · XP 배율 값 = 골드(#FFE27A) · XP 트랙 채움 = 허니골드 그라데이션',
    RULES.some(r => /#aqLuckVal\s*\{$/.test(r.header) && /#7FF3D6/.test(r.decls)) && RULES.some(r => /\.aqsl-row > b\s*\{$/.test(r.header) && /#FFE27A/.test(r.decls)) && RULES.some(r => /#aqXpFill\s*\{$/.test(r.header) && /linear-gradient\(90deg, #FFB020 0%, #FFE27A 100%\)/.test(r.decls)));
  ok('행운 트랙(.v153-aq-luck-track) — 시안→민트 그라데이션 채움 · 100% 폭 기준', RULES.some(r => /\.v153-aq-luck-track > b\s*\{$/.test(r.header) && /linear-gradient\(90deg, #28C5D6 0%, #7FF3D6 100%\)/.test(r.decls) && /width:\s*100%/.test(r.decls)) && RULES.some(r => /\.v153-aq-luck-track\s*\{$/.test(r.header) && /height:\s*4px/.test(r.decls)));

  /* ---- 오션: v59Hud 상단 HUD 스킨 + 부스트/알까기/방 좌표 잠금 ---- */
  const hudRules = aquaRules.filter(r => /#v59Hud\[data-game="aqua"\]/.test(r.header));
  ok('v59Hud[data-game="aqua"] 스킨 규칙 ' + hudRules.length + '개 (>20)', hudRules.length > 20);
  ok('v59Hud 스킨 규칙 전부 top/left/right/bottom/width/height/padding/margin/position/font-size 덮어쓰기 0 (좌표·크기 잠금)',
    hudRules.every(r => !propsOf(r.decls).some(p => GEOM.includes(p))), hudRules.flatMap(r => propsOf(r.decls).filter(p => GEOM.includes(p)).map(p => p + ' @ ' + r.header.slice(-50))).slice(0, 4));
  ok('상단 칩(.v59-chip · .v59-slot.buff) — 딥오션 그라데이션 + 아쿠아 inset 링 + blur 0',
    hudRules.some(r => /\.v59-chip,\s*html body #arcadePlay\.v59 #v59Hud\[data-game="aqua"\] \.v59-slot\.buff\s*\{$/.test(r.header) && /#072C40/.test(r.decls) && /inset 0 0 0 1\.5px rgba\(40, 197, 214, \.62\)/.test(r.decls) && /backdrop-filter:\s*none/.test(r.decls)));
  ok('FRENZY 바 — 딥오션 + 시안 트랙 + 발동(.on) 허니골드 그라데이션 + .on 글자 다크 복원',
    hudRules.some(r => /\.v59-fever\s*\{$/.test(r.header) && /#072C40/.test(r.decls)) && hudRules.some(r => /\.v59-fever \.v59-fever-track i\s*\{$/.test(r.header) && /#28C5D6 0%, #7FF3FF 100%/.test(r.decls)) && hudRules.some(r => /\.v59-fever\.on\s*\{$/.test(r.header) && /#8A5A00 0%, #FFB020 58%, #FFE066 100%/.test(r.decls)) && hudRules.some(r => /\.v59-fever\.on em,\s*html body #arcadePlay\.v59 #v59Hud\[data-game="aqua"\] \.v59-fever\.on b\s*\{$/.test(r.header) && /#3A1E00/.test(r.decls)));
  ok('부스트 원 ::before — 딥오션 원판 (#072C40) · 크기/위치 선언 0', hudRules.some(r => /\.v59-boost::before\s*\{$/.test(r.header) && /#072C40 74%/.test(r.decls) && !propsOf(r.decls).some(p => GEOM.includes(p))));
  const aqBtn = aquaRules.filter(r => /#aquaHud #aquaRoomBtn/.test(r.header));
  ok('알까기·친구 방 버튼 — 딥오션 그라데이션 + 아쿠아 inset 링 · padding/height/top/bottom 선언 0', aqBtn.length >= 1 && aqBtn.every(r => /linear-gradient\(180deg, #0B4159 0%, #072C40 100%\)/.test(r.decls) && /inset 0 0 0 1\.5px rgba\(40, 197, 214, \.6\)/.test(r.decls) && !propsOf(r.decls).some(p => GEOM.includes(p) || p === 'bottom')));
  ok('미니 리더보드(#aqRankMini) — 딥오션 그라데이션 · top/left/right/width 선언 0', aquaRules.some(r => /#aqRankMini\s*\{$/.test(r.header) && /#072C40/.test(r.decls) && !propsOf(r.decls).some(p => GEOM.includes(p))));

  /* ---- 카페: 우드 & 버터크림 ---- */
  const glass = RULES.find(r => /#cafeUI \.glass\s*\{$/.test(r.header));
  ok('카운터 보드 패널(.glass) — #FFF8EC 불투명 · #5B3B22 inset 링 · blur 0', !!glass && /background:\s*#FFF8EC !important/.test(glass.decls) && /inset 0 0 0 1\.5px #5B3B22/.test(glass.decls) && /backdrop-filter:\s*none/.test(glass.decls));
  const awning = RULES.find(r => /#cafeVip\.on::before\s*\{$/.test(r.header));
  ok('VIP 카드 어닝 스트라이프(::before) — repeating-linear-gradient(#F2B441/#FFF3D6) · absolute · height 6px · pointer-events none',
    !!awning && /repeating-linear-gradient\(90deg, #F2B441 0px, #F2B441 8px, #FFF3D6 8px, #FFF3D6 16px\)/.test(awning.decls) && /position:\s*absolute/.test(awning.decls) && /height:\s*6px/.test(awning.decls) && /pointer-events:\s*none/.test(awning.decls));
  const serve = RULES.find(r => /#vipServeBtn\.vip-serve\s*\{$/.test(r.header));
  ok('대접! 버튼 — 허니골드 그라데이션 + 0 3px 0 #A86A12 입체 립 + inset 하이라이트 · border-color #B9791A',
    !!serve && /linear-gradient\(180deg, #FFE889 0%, #FFC93F 52%, #F2A51F 100%\)/.test(serve.decls) && /0 3px 0 #A86A12/.test(serve.decls) && /inset 0 1px 0 rgba\(255, 255, 255, \.75\)/.test(serve.decls) && /border-color:\s*#B9791A/.test(serve.decls));
  ok('대접! 버튼 — padding/border 두께/위치 선언 0 (v137 안여백·v151 좌표 보존)', !!serve && !propsOf(serve.decls).some(p => GEOM.includes(p) || p === 'border'));
  const tray = RULES.find(r => /#cafeTray\.cafe-tray\s*\{$/.test(r.header));
  ok('가구 트레이 — #FFF8EC 100% 불투명 · border-color #5B3B22 · inset 우드 링 · blur 0', !!tray && /background:\s*#FFF8EC !important/.test(tray.decls) && /border-color:\s*#5B3B22/.test(tray.decls) && /inset 0 0 0 1\.5px #5B3B22/.test(tray.decls) && /backdrop-filter:\s*none/.test(tray.decls));
  const trayTab = RULES.find(r => /#cafeTray \.ct-head b\s*\{$/.test(r.header) && !r.media);
  ok('가구 트레이 우드 탭 강조(.ct-head b) — 우드 #5B3B22 바탕 + 크림 글자 #FFF8EC + 4px ring (padding 무변화)', !!trayTab && /background:\s*#5B3B22 !important/.test(trayTab.decls) && /color:\s*#FFF8EC !important/.test(trayTab.decls) && /box-shadow:\s*0 0 0 4px #5B3B22/.test(trayTab.decls));
  const top3bar = RULES.find(r => /#cafeTop3\.collapsed \.ct3-bar\s*\{$/.test(r.header));
  ok('펼침 카드(#cafeTop3:not(.collapsed)) 만 버터크림 바탕 · 접힘 래퍼(#cafeTop3.collapsed) 투명 보존 규칙에 배경 침범 0',
    cafeRules.some(r => /#cafeTop3:not\(\.collapsed\)\s*\{$/.test(r.header) && /#FFF8EC/.test(r.decls)) && !cafeRules.some(r => /#cafeTop3\s*\{$/.test(r.header) || /#cafeTop3\.collapsed\s*\{$/.test(r.header)));
  ok("인기 3 ⌄ 칩 — 버터크림 #FFF8EC + 우드 테두리/글자 · font-size/padding/height 선언 0", !!top3bar && /background:\s*#FFF8EC !important/.test(top3bar.decls) && /border-color:\s*#5B3B22/.test(top3bar.decls) && /color:\s*#5B3B22 !important/.test(top3bar.decls) && !propsOf(top3bar.decls).some(p => GEOM.includes(p)));
  ok('도구 3버튼(.cafe-tools .cp-btn) — 버터크림 + 우드 inset 링 · padding 선언 0', RULES.some(r => /\.cafe-tools \.cp-btn\s*\{$/.test(r.header) && /background:\s*#FFF8EC !important/.test(r.decls) && /inset 0 0 0 1\.5px #5B3B22/.test(r.decls) && !propsOf(r.decls).some(p => GEOM.includes(p))));
  ok('카페 통계 색 — 매력도 #B4520A · 팁 #B9791A', RULES.some(r => /#cafeCharm\s*\{$/.test(r.header) && /#B4520A/.test(r.decls)) && RULES.some(r => /#cafeTips\s*\{$/.test(r.header) && /#B9791A/.test(r.decls)));

  /* ---- 카페: 좌표·배치 잠금 (장식 ::before/::after 제외) — v151 0px² 불변 ---- */
  const cafeGeom = cafeRules.filter(r => !/::(before|after)/.test(r.header)).flatMap(r => propsOf(r.decls).filter(p => GEOM.includes(p)).map(p => p + ' @ ' + r.header.slice(20, 80)));
  ok('카페 일반 규칙 전부에 top/left/right/bottom/width/height/padding/margin/position/font-size 선언 0 (v151 0px² 좌표·배치 잠금)', cafeGeom.length === 0, cafeGeom.slice(0, 5));
  const cafePseudo = cafeRules.filter(r => !r.media && /::(before|after)/.test(r.header));
  ok('카페 의사요소 장식은 ::before 2개(.cafe-top 스트라이프 · #cafeVip 어닝)뿐 · pointer-events none', cafePseudo.length === 2 && cafePseudo.every(r => /pointer-events:\s*none/.test(r.decls)), cafePseudo.map(r => r.header.slice(-46)));

  /* ---- 가로모드 안전 가드 · reduced-motion ---- */
  const land = MEDIAS.find(m => /orientation:\s*landscape/.test(m) && /max-height:\s*560px/.test(m));
  ok('가로모드 max-height 560px 안전 가드 존재', !!land, land);
  const landRules = RULES.filter(r => /orientation:\s*landscape/.test(r.media) && /max-height:\s*560px/.test(r.media));
  ok('가로모드 — 카운트다운 칩 축소(padding 3/8 · 11px) · 크라운 15px · 어닝 4px · 트레이 탭 링 3px',
    landRules.some(r => /\.aqfc\.on\s*\{$/.test(r.header) && /padding:\s*3px 8px/.test(r.decls) && /font-size:\s*11px/.test(r.decls)) &&
    landRules.some(r => /#aqRankChip::before\s*\{$/.test(r.header) && /width:\s*15px/.test(r.decls)) &&
    landRules.some(r => /#cafeVip\.on::before\s*\{$/.test(r.header) && /height:\s*4px/.test(r.decls)) &&
    landRules.some(r => /\.ct-head b\s*\{$/.test(r.header) && /box-shadow:\s*0 0 0 3px #5B3B22/.test(r.decls)));
  ok('style-v152-landscape 충돌 0 — is-landscape 셀렉터·파일 참조 0', !/is-landscape/.test(CSS_NC) && !/style-v152/.test(CSS_NC));
  const rm = MEDIAS.find(m => /prefers-reduced-motion:\s*reduce/.test(m));
  ok('reduced-motion — 크라운 animation none · 폭주 펄스 animation-duration .01s', !!rm && RULES.some(r => /prefers-reduced-motion/.test(r.media) && /#aqRankChip::before\s*\{$/.test(r.header) && /animation:\s*none/.test(r.decls)) && RULES.some(r => /prefers-reduced-motion/.test(r.media) && /\.aqfc\.on\.act\s*\{$/.test(r.header) && /animation-duration:\s*\.01s/.test(r.decls)));
}

/* ================================================================ [2~7] jsdom 런타임 */
(async function main() {
  const HTML = `<!doctype html><html><head></head><body>
    <div id="arcadePlay" class="show v59" data-game="aqua">
      <div id="aquaHud" class="arc-hud on">
        <div id="aquaRoomBar"><button type="button" id="aquaRoomBtn">친구 방</button></div>
        <div id="aquaEggBar"><button type="button" id="aquaEggBtn">알까기 <em>3</em></button></div>
      </div>
      <div id="v59Hud" data-game="aqua">
        <i class="v59-bar"><b id="v59BarFill"></b></i>
        <span class="v59-lv" id="v59Lv">Lv.3</span>
        <div class="v59-chips"><span class="v59-chip"><em>랭킹</em><b>2위</b></span><span class="v59-chip"><em>크기</em><b>47cm</b></span></div>
        <div class="v59-center"><b id="v59Big">01:23</b><span id="v59Sub">1장 산호초</span></div>
        <button type="button" class="v59-back" id="v59Back"></button>
        <div class="v59-slots" id="v59Slots"><span class="v59-slot buff"><b>성장</b><i>Lv.1</i></span><span class="v59-slot buff"><b>속도</b><i>Lv.0</i></span><span class="v59-slot buff"><b>XP×</b><i>Lv.0</i></span><button type="button" class="v59-more"></button></div>
        <div class="v59-fever" id="v59Fever"><em id="v59FeverLabel">FRENZY</em><span class="v59-fever-track"><i id="v59FeverFill"></i></span><b id="v59FeverTxt">0%</b></div>
        <button type="button" class="v59-boost" id="v59Boost"><span>부스트</span><b id="v59BoostTxt">READY</b></button>
      </div>
    </div>
    <div id="aqTraitsFx" class="aqtfx">
      <div id="aqFrenzyCd" class="aqfc on">먹이 폭주까지 남은 시간 00:47</div>
      <button type="button" id="aqRankChip" class="aqrc-pill on"><b>1위</b><img class="aqrc-ic" alt=""><span class="aqrc-nm">상어</span><em>182cm</em><i class="aqrc-caret">⌄</i></button>
      <div id="aqRankMini"><div class="aqrm-head"><span class="aqrm-title">실시간 순위</span><span id="aqrmClose" class="aqrm-x">−</span></div><div class="aqrm-list" id="aqrmList"></div></div>
      <div id="aqSlimBar" class="aqsl on">
        <div class="aqsl-row"><span>행운</span><b id="aqLuckVal">100%</b></div>
        <i class="aqsl-track"><b id="aqXpFill" style="width:25%"></b></i>
        <div class="aqsl-row"><span>XP 배율</span><b id="aqXpMulVal">×1.0</b></div>
      </div>
    </div>
    <div id="cafeUI" class="v9-cafe">
      <div class="cafe-top glass"><button type="button" id="cafeExit" class="v9-back">광장으로</button><div class="cafe-stat"><small>매력도</small><b id="cafeCharm">14</b></div><div class="cafe-stat"><small>방문 손님</small><b id="cafeVisitors">1</b></div><div class="cafe-stat"><small>모은 팁</small><b id="cafeTips">0</b></div></div>
      <div id="cafeTop3" class="cafe-top3 collapsed"><button type="button" class="ct3-bar" id="cafeTop3More"><b>인기 3</b><span class="ct3-chev"></span></button></div>
      <div id="cafeNext" class="cafe-next glass"></div>
      <div id="cafeVip" class="cafe-vip glass"><img alt=""><div class="vip-info"><b>판다 <em>VIP</em></b><span>황금버거 1 / 3 · <i>24초</i></span><div class="vip-bar"><i style="width:33%"></i></div></div><button type="button" class="vip-serve" id="vipServeBtn">대접!</button></div>
      <div class="cafe-tools"><button type="button" id="cafeShopBtn" class="cp-btn">상점</button><button type="button" id="cafeEditBtn" class="cp-btn">꾸미기</button><button type="button" id="cafeFoodBtn" class="cp-btn">음식</button></div>
      <div id="cafeTray" class="cafe-tray" aria-hidden="true"><div class="ct-head"><b>가구 트레이</b><span id="cafeTrayHint">가구를 탭해 방에 놓으세요</span><button type="button" id="cafeTrayShop" class="ct-shop">+ 상점</button></div><div id="cafeTrayList" class="ct-list"></div><div class="ct-actions"><button type="button" id="cafeTrayRot" disabled>↺ 90° 회전</button><button type="button" id="cafeTrayStore" disabled>보관</button><button type="button" id="cafeTrayDone">완료</button></div></div>
    </div>
  </body></html>`;
  const dom = new JSDOM(HTML, { pretendToBeVisual: true, runScripts: 'outside-only', url: 'https://example.test/' });
  const win = dom.window, doc = win.document;
  win.__CPL_V153_AQCAFE_NO_AUTOBOOT = true;
  win.CPL = { W: {} };
  win.eval(MOD);
  const M = win.AquaCafeSkins;

  console.log('\n[2] API · CSS 자동 주입');
  ok('window.AquaCafeSkins 존재 · version 153', !!M && M.version === 153);
  ok('별칭 CPL.AquaCafeSkins · CPL.V153AquaCafeSkins 동일', win.CPL.AquaCafeSkins === M && win.CPL.V153AquaCafeSkins === M);
  ok('API 함수 전부 공개', ['installCss', 'boot', 'shutdown', 'tick', 'decorateAqua', 'decorateCafe', 'leaveAqua', 'leaveCafe', 'leaveGame', 'isAquaActive', 'isCafeActive', 'ensureAquaLuckTrack', 'syncLuckBar', 'parseLuckPct'].every(k => typeof M[k] === 'function'));
  ok('토큰 — AQUA #072C40/#28C5D6 · CAFE #5B3B22/#FFF8EC · CROWN crown_rank.png', M.AQUA_TOKENS.ocean === '#072C40' && M.AQUA_TOKENS.aqua === '#28C5D6' && M.CAFE_TOKENS.wood === '#5B3B22' && M.CAFE_TOKENS.cream === '#FFF8EC' && /crown_rank\.png/.test(M.CROWN_SRC));
  const l1 = M.installCss(doc);
  ok('installCss — <link id=v153-aqua-cafe-skins-css> 1회 주입 · href 일치', !!l1 && l1.id === 'v153-aqua-cafe-skins-css' && /style-v153-aqua-cafe-skins\.css\?v=175/.test(l1.getAttribute('href')) && doc.querySelectorAll('link[href*="style-v153-aqua-cafe-skins.css"]').length === 1);
  const l2 = M.installCss(doc);
  ok('installCss 중복 주입 0', l1 === l2 && doc.querySelectorAll('link[href*="style-v153-aqua-cafe-skins.css"]').length === 1);

  const body = doc.body, ap = doc.getElementById('arcadePlay');
  const bar = doc.getElementById('aqSlimBar');

  console.log('\n[3] 오션 먹방! — 스코프 표식 · 행운/XP 두 줄 컬러 게이지 · % 동기화');
  M.boot();
  ok('boot — aqua 표시 중: body.v153-aqua-on · #aqTraitsFx[data-v153-skin=aqua] · #v59Hud[data-v153-skin=aqua]',
    body.classList.contains('v153-aqua-on') && doc.getElementById('aqTraitsFx').getAttribute('data-v153-skin') === 'aqua' && doc.getElementById('v59Hud').getAttribute('data-v153-skin') === 'aqua');
  ok('모드 = aqua · stats.aquaOn 1 · cafe 표식 0', M._state().mode === 'aqua' && M._state().stats.aquaOn === 1 && !body.classList.contains('v153-cafe-on') && !doc.getElementById('cafeUI').hasAttribute('data-v153-skin'));
  const tr = doc.getElementById('v153AqLuckTrack');
  const kids = Array.from(bar.children).map(el => el.id || el.className);
  ok('행운 트랙 #v153AqLuckTrack 이 #aqSlimBar 안 첫 .aqsl-row 바로 뒤 (row → luckTrack → xpTrack → row)',
    !!tr && tr.parentNode === bar && kids.length === 4 && /aqsl-row/.test(kids[0]) && kids[1] === 'v153AqLuckTrack' && /aqsl-track/.test(kids[2]) && /aqsl-row/.test(kids[3]), kids);
  ok('행운 트랙 = <i class="aqsl-track v153-aq-luck-track"> > b#v153AqLuckFill · width 100% · data-v153-luck 100',
    tr.tagName === 'I' && tr.classList.contains('aqsl-track') && tr.classList.contains('v153-aq-luck-track') && !!doc.getElementById('v153AqLuckFill') && doc.getElementById('v153AqLuckFill').style.width === '100%' && tr.getAttribute('data-v153-luck') === '100');
  ok('기존 노드 불변 — #aqLuckVal(100%) · #aqXpFill(width 25%) · #aqXpMulVal(×1.0) 그대로 · innerHTML 재작성 0',
    doc.getElementById('aqLuckVal').textContent === '100%' && doc.getElementById('aqXpFill').style.width === '25%' && doc.getElementById('aqXpMulVal').textContent === '×1.0' && doc.getElementById('aqXpFill').parentNode === bar.children[2]);
  M.tick(); M.tick(); M.tick();
  ok('tick 반복 멱등 — 행운 트랙 1개 · luckTrackAdded 1 · aquaOn 1', doc.querySelectorAll('#v153AqLuckTrack').length === 1 && M._state().stats.luckTrackAdded === 1 && M._state().stats.aquaOn === 1);
  doc.getElementById('aqLuckVal').textContent = '62%';
  M.tick();
  ok('행운 62% — 트랙 채움 width 62% · data-v153-luck 62 · luckSync 증가', doc.getElementById('v153AqLuckFill').style.width === '62%' && tr.getAttribute('data-v153-luck') === '62' && M._state().stats.luckSync >= 2);
  doc.getElementById('aqLuckVal').textContent = '0%'; M.tick();
  ok('행운 0% — 채움 0%', doc.getElementById('v153AqLuckFill').style.width === '0%');
  doc.getElementById('aqLuckVal').textContent = '150%'; M.tick();
  ok('행운 150% — 100% 로 캡', doc.getElementById('v153AqLuckFill').style.width === '100%');
  doc.getElementById('aqLuckVal').textContent = '이상값';
  ok('이상값 — syncLuckBar 기본 100% · parseLuckPct(비수치)=100', M.syncLuckBar() === 100 && doc.getElementById('v153AqLuckFill').style.width === '100%');
  ok('parseLuckPct — "37 %"=37 · -5=0 · null=100 · "88%"=88', M.parseLuckPct('37 %') === 37 && M.parseLuckPct(-5) === 0 && M.parseLuckPct(null) === 100 && M.parseLuckPct('88%') === 88);
  ok('대상 선택자만 — .aqfc/aqRankChip 등 다른 오션 요소에 JS 가 손대지 않음 (#aqFrenzyCd · #aqRankChip 텍스트 불변)',
    doc.getElementById('aqFrenzyCd').textContent === '먹이 폭주까지 남은 시간 00:47' && doc.getElementById('aqRankChip').querySelector('.aqrc-nm').textContent === '상어');

  console.log('\n[4] 게임 전환 · 잔여물 0');
  ap.setAttribute('data-game', 'match3'); M.tick();
  ok('aqua → match3 — 표식·행운 트랙 전부 제거 · #aqSlimBar 원래 3자식 복원',
    !body.classList.contains('v153-aqua-on') && !doc.getElementById('aqTraitsFx').hasAttribute('data-v153-skin') && !doc.getElementById('v59Hud').hasAttribute('data-v153-skin') && !doc.getElementById('v153AqLuckTrack') && bar.children.length === 3 && M._state().mode === null);
  ok('stats.aquaOff 1 · 오류 0', M._state().stats.aquaOff === 1 && M._state().stats.errors === 0, M._state().stats);
  ap.setAttribute('data-game', 'aqua'); M.tick();
  ok('aqua 재진입 — 행운 트랙 재삽입 (1개) · luckTrackAdded 2', !!doc.getElementById('v153AqLuckTrack') && doc.querySelectorAll('#v153AqLuckTrack').length === 1 && M._state().stats.luckTrackAdded === 2);
  ap.classList.remove('show'); M.tick();
  ok('#arcadePlay 닫힘(.show 제거) — 자동 정리 (표식 0 · 트랙 0)', !body.classList.contains('v153-aqua-on') && !doc.getElementById('v153AqLuckTrack') && M._state().mode === null);
  ap.classList.add('show'); M.tick();

  console.log('\n[5] 카페 — 스코프 표식 · VIP 어닝 · 우드 트레이 · 오션과 상호 배제');
  ok('오션과 배타 — mode-cafe 여도 aqua 가 .show 면 aqua 우선', (() => { body.classList.add('mode-cafe'); M.tick(); return body.classList.contains('v153-aqua-on') && !body.classList.contains('v153-cafe-on') && M._state().mode === 'aqua'; })());
  ap.classList.remove('show'); M.tick();
  ok('카페 진입 — body.v153-cafe-on · #cafeUI[data-v153-skin=cafe] · #cafeTray[data-v153-wood=1] · #vipServeBtn[data-v153-honey=1]',
    body.classList.contains('v153-cafe-on') && doc.getElementById('cafeUI').getAttribute('data-v153-skin') === 'cafe' && doc.getElementById('cafeTray').getAttribute('data-v153-wood') === '1' && doc.getElementById('vipServeBtn').getAttribute('data-v153-honey') === '1' && M._state().mode === 'cafe');
  ok('오션 잔여물 0 — v153-aqua-on 없음 · 행운 트랙 없음', !body.classList.contains('v153-aqua-on') && !doc.getElementById('v153AqLuckTrack'));
  ok('VIP 카드 꺼짐 — #cafeVip[data-v153-awning=0]', doc.getElementById('cafeVip').getAttribute('data-v153-awning') === '0');
  doc.getElementById('cafeVip').classList.add('on'); M.tick();
  ok('VIP 카드 켜짐(.on) — data-v153-awning 1 · awningOn 1', doc.getElementById('cafeVip').getAttribute('data-v153-awning') === '1' && M._state().stats.awningOn === 1);
  M.tick(); M.tick();
  ok('tick 반복 — awningOn 1 유지 · cafeOn 1 유지', M._state().stats.awningOn === 1 && M._state().stats.cafeOn === 1);
  ok('isCafeActive true · isAquaActive false · decorateAqua 는 false (오션 장식 침투 0)', M.isCafeActive() === true && M.isAquaActive() === false && M.decorateAqua() === false && !body.classList.contains('v153-aqua-on'));
  ap.classList.add('show'); M.tick();
  ok('카페 → 오션 전환 — 카페 표식 전부 제거 (body class · cafeUI 속성 · awning · honey · wood)', !body.classList.contains('v153-cafe-on') && !doc.getElementById('cafeUI').hasAttribute('data-v153-skin') && !doc.getElementById('cafeVip').hasAttribute('data-v153-awning') && !doc.getElementById('vipServeBtn').hasAttribute('data-v153-honey') && !doc.getElementById('cafeTray').hasAttribute('data-v153-wood') && body.classList.contains('v153-aqua-on') && M._state().stats.cafeOff === 1);
  ap.classList.remove('show'); M.tick();
  ok('오션 닫힘 → 남은 mode-cafe 로 카페 복귀', body.classList.contains('v153-cafe-on') && M._state().mode === 'cafe');
  body.classList.remove('mode-cafe'); M.tick();
  ok('카페 종료 — body.v153-cafe-on 제거 · mode null', !body.classList.contains('v153-cafe-on') && M._state().mode === null);

  console.log('\n[6] 빈 DOM · 예외 0 · shutdown');
  {
    const dom2 = new JSDOM('<!doctype html><html><head></head><body></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only', url: 'https://example.test/' });
    const w2 = dom2.window;
    w2.__CPL_V153_AQCAFE_NO_AUTOBOOT = true; w2.CPL = { W: {} };
    let threw = false; let M2 = null;
    try { w2.eval(MOD); M2 = w2.AquaCafeSkins; M2.boot(); M2.tick(); M2.tick(); M2.boot(); } catch (e) { threw = true; }
    ok('빈 DOM — boot/tick 예외 0 · 오류 카운터 0 · 모드 null', !threw && !!M2 && M2._state().stats.errors === 0 && M2._state().mode === null);
    ok('빈 DOM — decorateAqua/decorateCafe 모두 false · syncLuckBar -1', M2.decorateAqua() === false && M2.decorateCafe() === false && M2.syncLuckBar() === -1);
    try { M2.shutdown(); } catch (e) { threw = true; }
    ok('빈 DOM shutdown 예외 0', !threw && M2._state().booted === false);
  }
  M.shutdown();
  ok('shutdown 후 — booted false · 표식 전부 정리', M._state().booted === false && !body.classList.contains('v153-aqua-on') && !body.classList.contains('v153-cafe-on') && !doc.getElementById('v153AqLuckTrack'));

  console.log('\n[7] 보존 규칙 — SAVE_KEY/SAVE_VERSION 불변 · 저장/네트워크 0');
  {
    ok('SAVE_KEY 불변 — cube-pet-land-v24-save', /D\.SAVE_KEY = 'cube-pet-land-v24-save';/.test(DATA));
    ok('SAVE_VERSION 불변 — 24', /D\.SAVE_VERSION = 24;/.test(DATA));
    const MOD_CODE = MOD.replace(/\/\*[\s\S]*?\*\//g, '');
    ok('모듈 — localStorage · SAVE_KEY · .save( 호출 0', !/localStorage/.test(MOD_CODE) && !/SAVE_KEY/.test(MOD_CODE) && !/\.save\s*\(/.test(MOD_CODE));
    ok('모듈 — 네트워크(fetch·XHR·WebSocket) 0', !/\bfetch\s*\(/.test(MOD) && !/XMLHttpRequest/.test(MOD) && !/WebSocket/.test(MOD));
    ok('모듈 — data-game 을 바꾸지 않음(게임 상태 무간섭)', !/setAttribute\(\s*['"]data-game['"]/.test(MOD) && !/removeAttribute\(\s*['"]data-game['"]/.test(MOD));
    ok('모듈 — innerHTML 재작성 0 (aqua-traits 캐시 노드 보존)', !/\.innerHTML\s*=/.test(MOD_CODE));
    ok('모듈 — index.html·기존 js/css 무접촉 (신규 3파일만)', !/index\.html/.test(MOD_CODE) && !/petland-aqua-traits|petland-cafe-3d|petland-life|arcade-play\.css/.test(MOD_CODE));
    ok('런타임 오류 카운터 0', M._state().stats.errors === 0, M._state().stats.errors);
  }

  console.log('\n====================================================');
  console.log('TOTAL PASS ' + PASS + ' · FAIL ' + FAIL);
  if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log(' - ' + f)); process.exitCode = 1; }
  else console.log('ALL PASS ✔');
})().catch(e => { console.error('TEST CRASH', e); process.exitCode = 1; });
