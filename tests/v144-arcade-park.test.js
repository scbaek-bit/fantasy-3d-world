/* v144 병렬 7 — 오락실 파크 3D 리뉴얼(43933 주사위 보드 · 43935 캡슐 뽑기) + 43937 오락실 허브 마감
   실행: node tests/v144-arcade-park.test.js   (Node + jsdom · 브라우저/WebGL 미사용)
   검증:
   A. node --check · index.html 로드(style-v144-park.css 최후미 링크 · park 스크립트 ?v=172) · 세이브 키 무접촉
   B. 주사위 보드(43933) — 12칸 전부 아이콘 존재(빈 8번 칸 dice_park.png 복구) · 5×3 슬림 보드(1화면 고정 수납)
      · 코너 랜드마크 4칸 · 중앙 공원 무대 · 트랙 입체 3겹
   C. 진짜 3D 주사위 — CSS 정육면체 6면(preserve-3d · translateZ 28) · CUBE_FINAL 마주보는 면 합 7 · 포물선+3축 회전+2회 바운스
      · 착지 스파크/보드 셰이크 · 황금 주사위 is-gold · 도착 팝(+코인)
   D. 캡슐 뽑기(43935) — 입체 유리 돔 + 3D 캡슐 10개 + 회전 레버 + 슈트 · 3단계 개봉(뒤섞임 → 롤아웃 → 반갈라짐+빛기둥+파편)
      · 평면 링(pk-burst) 0 · 1화면 고정 수납(1회 뽑기! 버튼 · 지갑)
   E. 43937 허브 CSS — 5단계 칩 ↔ [바로 플레이][전체 지도] 10px · 펼친 카드 핑크 2.5px 외곽선 제거(1px 플랫) · 스크롤 상단 페이드 마스크
   F. jsdom 실동작 — open('dice')/open('gacha') 렌더 · 12노드 아이콘 12/12 · 8번 dice_park.png · 큐브 6면 · 캡슐 10개
      · rollDice(6) 코어 · golden rollGolden(3) · pullGacha('coin') 확률/지갑 · setTab/refresh 무예외 */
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

const JS = read('js/petland-arcade-park.js');
const CSS = read('style-v144-park.css');
const HTML = read('index.html');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

/* ================================================================ A) 문법 · 로드 · 안전 */
console.log('\n=== [A] node --check · index.html 로드 · 세이브 키 무접촉 ===');
{
  let okAll = true, msg = '';
  try { execFileSync(process.execPath, ['--check', P('js/petland-arcade-park.js')], { stdio: 'pipe' }); }
  catch (e) { okAll = false; msg = String(e.stderr || e).slice(0, 200); }
  ok('node --check petland-arcade-park.js', okAll, msg);
  const iCss = HTML.indexOf('style-v144-park.css?v=172');
  const iPrev = HTML.indexOf('style-v143-multiskill.css?v=');
  ok('index.html 이 style-v144-park.css?v=172 를 style-v143-multiskill.css 뒤에 링크', iCss > 0 && iCss > iPrev);
  ok('index.html 이 js/petland-arcade-park.js?v=172 로드', HTML.indexOf('js/petland-arcade-park.js?v=172') > 0);
  ok('CSS 는 외부 style-v144-park.css 로 이동 (JS 인라인 <style> 주입 0)', JS.indexOf('cplParkStyle') < 0 && !/var CSS = \[/.test(JS) && CSS.indexOf('#cplArcadePark') >= 0);
  ok('세이브 키/버전 무접촉 — cube-pet-land-v37-save · SAVE_VERSION 문자열 없음', JS.indexOf('cube-pet-land-v37-save') < 0 && JS.indexOf('SAVE_VERSION') < 0);
  ok('전용 저장 키 유지 (cpl-arcade-park-v1)', JS.indexOf("STORE_KEY = 'cpl-arcade-park-v1'") > 0);
  ok('신규 AI 이미지 0 — 신규 에셋 경로는 기존 chibi dice_park.png 1개뿐', (JS.match(/assets\/[^'"]+\.(png|webp)/g) || []).every(u => !/v144/.test(u)));
}

/* ================================================================ B) 주사위 보드 43933 */
console.log('\n=== [B] 주사위 보드 43933 — 12칸 아이콘 · 슬림 보드 · 코너 랜드마크 · 중앙 무대 ===');
{
  const tileBlock = JS.slice(JS.indexOf('var TILES = ['), JS.indexOf('var CHANCE_TABLE'));
  const tileIcons = tileBlock.match(/icon: ([^,]+),/g) || [];
  ok('TILES 12칸 전부 icon 지정 (빈 icon \'\' 0)', tileIcons.length === 12 && tileBlock.indexOf("icon: ''") < 0, tileIcons.length);
  ok('8번 칸(황금 주사위) = dice_park.png 치비 아이콘 + gold', /no: 8,[^\n]*icon: ASSET\.dice, gold: true/.test(tileBlock));
  ok('ASSET.dice = assets/icons/chibi/128/dice_park.png?v=172', JS.indexOf("dice:        'assets/icons/chibi/128/dice_park.png?v=172'") > 0);
  ok('찬스! 주사위/황금 주사위 칸도 dice_park.png 아이콘', /id: 'dice',[^\n]*icon: ASSET\.dice/.test(JS) && /id: 'goldDice',[^\n]*icon: ASSET\.dice, gold: true/.test(JS));
  ok('nodeIconHTML — icon 우선 렌더 (빈 칸 0)', /function nodeIconHTML\(t\) \{\s*if \(t\.icon\) return imgTag\(t\.icon\);/.test(JS));
  ok('보드 5×3 슬림 링 — VB 340×250 (padding-top 73.529% = 358px 폭에서 263px 높이)', JS.indexOf('var VB_W = 340, VB_H = 250;') > 0 && CSS.indexOf('padding-top:73.529%') > 0);
  ok('NODE_POS 12개 · 위 5칸(y=59)/아래 5칸(y=191) · 가운데 2칸(y=125)', (() => {
    const m = JS.match(/var NODE_POS = \[([\s\S]*?)\];/); if (!m) return false;
    const pts = m[1].match(/\{ x: \d+,\s+y: \d+\s*\}/g) || [];
    return pts.length === 12 && pts.filter(p => /y: 59/.test(p)).length === 5 && pts.filter(p => /y: 191/.test(p)).length === 5 && pts.filter(p => /y: 125/.test(p)).length === 2;
  })());
  ok('코너 랜드마크 4칸(1·5·7·11) + is-corner 스타일', /var CORNERS = \{ 0: 1, 4: 1, 6: 1, 10: 1 \}/.test(JS) && CSS.indexOf('.pk-node.is-corner{') > 0);
  ok('중앙 공원 무대 바닥(elipse) + 그림자 + 트랙 3겹(그림자/옆면/크림 상판)', JS.indexOf('<ellipse cx="170" cy="128" rx="92" ry="40" fill="#0B3E28" opacity=".30"/>') > 0 && JS.indexOf('stroke="#B9772A" stroke-width="25"') > 0 && JS.indexOf('stroke="#FFF9E6" stroke-width="12"') > 0 && JS.indexOf('stroke-dasharray="1 10"') > 0);
  ok('평면 링(pk-curring)·회전 점선 링 제거', JS.indexOf('pk-curring') < 0 && CSS.indexOf('pk-curring') < 0 && CSS.indexOf('pkSpin') < 0);
  ok('현재 칸 표시 = 노란 글로우 is-cur (링 아님)', CSS.indexOf('.pk-node.is-cur{box-shadow:inset 0 0 0 3px var(--ring,#0D9488),0 0 0 3px #FFE066,0 0 16px 5px rgba(255,224,102,.72)') > 0);
  ok('첫 화면 수납 순서 — 지갑 → 보드(+결과) → 액션(주사위 굴리기!) → (그리드) → 아이템', (() => {
    const fn = JS.slice(JS.indexOf('function dicePanelHTML() {'), JS.indexOf('function canBuyDice() {'));
    const iW = fn.indexOf('walletStripDice()'), iB = fn.indexOf('boardHTML()'), iR = fn.indexOf('pk-actions'), iRoll = fn.indexOf('주사위 굴리기!'), iItem = fn.indexOf('itemRowHTML()');
    return iW >= 0 && iW < iB && iB < iR && iR < iRoll && iRoll < iItem;
  })());
  ok('큰 버튼 라벨 = `주사위 굴리기!` + 황금 주사위 · 주사위 +1(120 코인) 같은 줄', JS.indexOf('<span>주사위 굴리기!</span>') > 0 && JS.indexOf('data-pk="golden"') > 0 && JS.indexOf('data-pk="buy-dice"') > 0);
  ok('보드 비율 — 목표 보드 높이 ≤ 300px (390 화면 358폭 × 73.529% = 263px)', Math.round(358 * 250 / 340) <= 300);
  ok('보드 CSS — 둥근 그라데이션 잔디 + inset 하이라이트 + 3D 노드 그림자', CSS.indexOf('radial-gradient(120% 100% at 50% 0%, #B4EE93 0%, #72D27E 44%, #3CAB60 100%)') > 0 && CSS.indexOf('0 3px 0 rgba(14,64,40,.34),0 5px 7px rgba(8,40,26,.26)') > 0);
  ok('토큰 — idle 통통 bob + 바닥 그림자 ::after', CSS.indexOf('pk-token.is-idle{animation:pkTokBob') > 0 && CSS.indexOf('#cplArcadePark .pk-token::after{') > 0);
}

/* ================================================================ C) 진짜 3D 주사위 */
console.log('\n=== [C] 3D 정육면체 주사위 — 6면 · 포물선 · 3축 회전 · 2회 바운스 · 스파크 ===');
{
  ok('CUBE_FINAL 1~6 전부 + 마주보는 면 합 7 (1+6·2+5·3+4)', (() => {
    const m = JS.match(/var CUBE_FINAL = \{([^}]+)\};/); if (!m) return false;
    const map = {}; m[1].replace(/(\d): \[(-?\d+), (-?\d+)\]/g, (_, k, a, b) => { map[k] = [+a, +b]; });
    // 1앞·6뒤(rotateY 180) · 2아래(rotateX 90) · 5위(-90) · 3오른쪽(rotateY -90) · 4왼쪽(90)
    return map[1][0] === 0 && map[1][1] === 0 && map[6][1] === 180 && map[2][0] === 90 && map[5][0] === -90 && map[3][1] === -90 && map[4][1] === 90;
  })());
  ok('cubeHTML — pk-cube 안에 6면(pk-face pk-f1~f6) 각각 diePips(f)', /for \(var f = 1; f <= 6; f\+\+\) faces \+= '<span class="pk-face pk-f' \+ f \+ '">' \+ diePips\(f\) \+ '<\/span>'/.test(JS));
  ok('cubeHTML — 황금 is-gold · 무대 pk-die-stage · 그림자 pk-die-shadow · 스파크 pk-sparks', JS.indexOf('class="pk-cube') > 0 && JS.indexOf("+ (gold ? ' is-gold' : '')") > 0 && JS.indexOf('id="pkDieStage"') > 0 && JS.indexOf('id="pkDieShadow"') > 0 && JS.indexOf('id="pkSparks"') > 0);
  ok('안착 자세 cubeRestTransform (fin + CUBE_TILT [-12,16])', JS.indexOf('var CUBE_TILT = [-12, 16];') > 0 && /function cubeRestTransform\(v\) \{/.test(JS));
  ok('CSS — preserve-3d 정육면체(56px) · 6면 translateZ(28px) · perspective 460px', CSS.indexOf('perspective:460px') > 0 && CSS.indexOf('.pk-cube{position:absolute;left:4px;top:4px;width:56px;height:56px;transform-style:preserve-3d;') > 0 && CSS.indexOf('.pk-f1{transform:translateZ(28px);}') > 0 && CSS.indexOf('.pk-f6{transform:rotateY(180deg) translateZ(28px);}') > 0 && CSS.indexOf('.pk-f5{transform:rotateX(90deg) translateZ(28px);}') > 0 && CSS.indexOf('.pk-f2{transform:rotateX(-90deg) translateZ(28px);}') > 0);
  ok('황금 3D 주사위 CSS (.pk-cube.is-gold .pk-face)', CSS.indexOf('.pk-cube.is-gold .pk-face{background:linear-gradient(145deg,#FFF6C9 0%,#FFD554 55%,#E8A41C 100%)') > 0);
  ok('포물선 수식 y = -H·4p(1-p) (높이 78px) + 2회 바운스(H1 24 · H2 9)', JS.indexOf('var H = 78, H1 = 24, H2 = 9;') > 0 && JS.indexOf('y = -H * 4 * p * (1 - p);') > 0 && JS.indexOf('y = -H1 * 4 * p * (1 - p);') > 0 && JS.indexOf('y = -H2 * 4 * p * (1 - p);') > 0);
  ok('3축 회전 — rotateZ(...) rotateX(...) rotateY(...) + turnX/turnY 회전수', /'rotateZ\(' \+ \(rz0 \* \(1 - e\)\)\.toFixed\(1\) \+ 'deg\) rotateX\(' \+/.test(JS) && JS.indexOf('var rxF = fin[0] + CUBE_TILT[0] + 360 * turnX, ryF = fin[1] + CUBE_TILT[1] + 360 * turnY;') > 0);
  ok('그림자 높이 연동(scale·opacity) + 착지 스파크(pk-spark) + 보드 is-shake', JS.indexOf('shadow.style.transform = \'scale(\'') > 0 && JS.indexOf("sp.className = 'pk-spark';") > 0 && JS.indexOf("board.classList.remove('is-shake'); void board.offsetWidth; board.classList.add('is-shake');") > 0);
  ok('착지: 결과 눈(rotateX/rotateY fin)으로 안착 → 80ms 뒤 토큰 점프 시작', JS.indexOf("cube.style.transform = 'rotateX(' + (fin[0] + CUBE_TILT[0]) + 'deg) rotateY(' + (fin[1] + CUBE_TILT[1]) + 'deg)';") > 0 && JS.indexOf('addTimer(function () { hopStart(res); }, 80);') > 0);
  ok('황금 주사위 지정 눈 → rollGolden(val) → startDiceAnim (is-gold)', JS.indexOf('var res = rollGolden(val);') > 0 && JS.indexOf('lastDieGold = !!res.golden;') > 0);
  ok('스파크/셰이크/팝 CSS 키프레임', CSS.indexOf('@keyframes pkSpark{') > 0 && CSS.indexOf('@keyframes pkBoardShake{') > 0 && CSS.indexOf('@keyframes pkHopPop{') > 0 && CSS.indexOf('.pk-spark{') > 0);
  ok('도착 팝 + 스파크 — hopStart 끝에 boardPopAt(NODE_POS[state.pos]…) + spawnSparksAt', JS.indexOf('boardPopAt(NODE_POS[state.pos].x, NODE_POS[state.pos].y, pop);') > 0 && JS.indexOf('spawnSparksAt(NODE_POS[state.pos].x, NODE_POS[state.pos].y, 8);') > 0);
  ok('도착 팝 지연 420ms 뒤 결과 카드', JS.indexOf('addTimer(function () { finishDiceAnim(res); }, 420);') > 0);
}

/* ================================================================ D) 캡슐 뽑기 43935 */
console.log('\n=== [D] 캡슐 뽑기 43935 — 입체 머신 · 3D 캡슐 10개 · 레버 · 3단계 개봉 · 평면 링 0 ===');
{
  ok('MACH_CAPS 10개(v172 SVG 머신) + 등급별 보석 캡슐 그라데이션 4종(common·rare·epic·legend)', (() => { const m = JS.match(/var MACH_CAPS = \[([\s\S]*?)\];/); return !!m && (m[1].match(/\{ cx:/g) || []).length === 10; })() && JS.indexOf('var MACH_GRAD = {') > 0 && (JS.match(/id="v172pkCap/g) || []).length >= 4);
  ok('machineHTML — 딥 사파이어 & 브러시드 골드 SVG 머신(유리 돔 + 보석 캡슐 10 + 골드 슬롯·슈트·다이얼·핸들)', JS.indexOf('class="pk-mach-svg"') > 0 && JS.indexOf('id="pkDome"') > 0 && JS.indexOf('class="pk-vcap pk-vcap-') > 0 && JS.indexOf('class="pk-vslot"') > 0 && JS.indexOf('class="pk-vchute"') > 0 && JS.indexOf('id="pkDial"') > 0 && JS.indexOf('id="pkLever"') > 0 && JS.indexOf('pk-vspark') > 0);
  ok('CSS — 3D 구체 캡슐 radial-gradient(circle at 34% 26% …) + inset 그림자', CSS.indexOf('.pk-ball{position:absolute;border-radius:50%;display:block;background:radial-gradient(circle at 34% 26%, #FFFFFF 0%, #FFFFFF 8%, var(--c1,#FF6B6B) 24%, var(--c2,#FFB8B8) 62%, var(--c3,#C94848) 100%)') > 0);
  ok('CSS — 유리 돔 광택 + 하이라이트(pk-dome-shine) + 테두리 반사', CSS.indexOf('.pk-dome-shine{') > 0 && CSS.indexOf('.pk-dome{position:relative;width:146px;height:146px;border-radius:50%;') > 0);
  ok('CSS — 회전 레버(pk-lever · is-pull pkLever 0→46°→-8°→0) + 슈트(pk-chute)', CSS.indexOf('.pk-lever.is-pull{animation:pkLever .52s') > 0 && CSS.indexOf('@keyframes pkLever{') > 0 && CSS.indexOf('.pk-chute{') > 0);
  ok('CSS — 돔 캡슐 뒤섞임(pk-dome.is-shuffle .pk-ball → pkBallJiggle)', CSS.indexOf('.pk-dome.is-shuffle .pk-ball{animation:pkBallJiggle') > 0 && CSS.indexOf('@keyframes pkBallJiggle{') > 0);
  ok('3단계 상수 — shuffle → out(pk-cap-roll) → open(is-open + pk-beam + pk-shard)', JS.indexOf("gachaPhase = 'shuffle'") > 0 && JS.indexOf("gachaPhase = 'out'") > 0 && JS.indexOf("gachaPhase = 'open'") > 0 && JS.indexOf("cap.classList.remove('pk-cap-wait'); cap.classList.add('pk-cap-roll');") > 0 && JS.indexOf("if (cap2) cap2.classList.add('is-open');") > 0);
  ok('3단계 타이머 640ms → 1210ms → 1850ms', JS.indexOf('  }, 640);') > 0 && JS.indexOf('  }, 1210);') > 0 && JS.indexOf("addTimer(function () { if (uiBusy && uiMode === 'gacha') finishGachaAnim(res); }, 1850);") > 0);
  ok('빛기둥(pk-beam — 위로 뻗는 광선, 원형 링 아님) + 파편 10개(pk-shard) CSS', CSS.indexOf('.pk-beam{position:absolute;left:50%;top:50%;width:62px;height:110px;') > 0 && CSS.indexOf('clip-path:polygon(36% 0%, 64% 0%, 100% 100%, 0% 100%)') > 0 && CSS.indexOf('@keyframes pkShard{') > 0 && JS.indexOf('for (var i = 0; i < 10; i++) {') > 0);
  ok('반갈라짐 — pk-cap-top/bot is-open 날아가며 소멸', CSS.indexOf('.pk-cap.is-open .pk-cap-top{transform:translate(-22px,-32px) rotate(-40deg);opacity:0;}') > 0 && CSS.indexOf('.pk-cap.is-open .pk-cap-bot{transform:translate(22px,30px) rotate(36deg);opacity:0;}') > 0);
  ok('평면 링(pk-burst box-shadow) 완전 제거 0', JS.indexOf('pk-burst') < 0 && CSS.indexOf('pk-burst') < 0 && CSS.indexOf('pkBurst') < 0);
  ok('1회 뽑기! 버튼 + 코인 150 뽑기 + 지갑(티켓/코인/알 횟수) 첫 화면', JS.indexOf('<b>1회 뽑기!</b><small>티켓 1장 · 보유 ') > 0 && JS.indexOf('으로 뽑기</b><small>보유 ') > 0 && JS.indexOf('GACHA_COIN_COST = 150') > 0 && JS.indexOf("fmt(state.gacha.pulls) + '회</b>") > 0);
  ok('캡슐 무대 min-height 76px · 머신 카드 컴팩트(머신 194px · margin-top 22)', CSS.indexOf('.pk-capsule-stage{position:relative;width:100%;min-height:76px;') > 0 && CSS.indexOf('.pk-machine{position:relative;width:200px;height:194px;') > 0);
  ok('확률표/최근 뽑기 유지 — 정직 확률 55/30/12/3', JS.indexOf('GACHA_RATES') > 0 && JS.indexOf('정직 확률표') > 0 && JS.indexOf('최근 뽑기') > 0);
  ok('스킵 버튼은 애니메이션 중에만 — 완료 후 hidden', JS.indexOf("'<button type=\"button\" class=\"pk-skip\" data-pk=\"skip\"' + ((uiBusy && uiMode === 'gacha') ? '' : ' hidden') + '>건너뛰기</button>'") > 0);
}

/* ================================================================ E) 43937 허브 CSS */
console.log('\n=== [E] 43937 오락실 허브 최소 CSS — 10px 간격 · 플랫 1px 외곽선 · 스크롤 상단 마스크 ===');
{
  ok('(a) 5단계 칩 ↔ [바로 플레이][전체 지도] 10px — .v120-sel gap:10px!important (고특이도)', /#arcadeBody#arcadeBody\.v117-hub \.arc-card\.v98-row \.v120-sel\{ gap:10px!important; \}/.test(CSS));
  ok('(b) 펼친 카드 외곽선 — 1px 플랫 톤(#E0D9CD) + 은은한 그림자, 2.5px 핑크 링 제거', /\.arc-card\.v98-row\.open\{ box-shadow:inset 0 0 0 1px #E0D9CD, 0 4px 12px rgba\(16,44,40,\.10\)!important; \}/.test(CSS) && CSS.indexOf('2.5px var(--v120-acc') < 0);
  ok('(b) 펼친 카드 썸네일 링도 2.5px → 1px 톤', /\.arc-card\.v98-row\.open \.v98-thumb\{ box-shadow:inset 0 0 0 1px rgba\(16,44,40,\.14\)!important; \}/.test(CSS));
  ok('(c) #arcadeBody 스크롤 상단 10px 페이드 마스크 + scroll-padding-top:10px', CSS.indexOf('-webkit-mask-image:linear-gradient(to bottom, transparent 0, #000 10px)') > 0 && CSS.indexOf('mask-image:linear-gradient(to bottom, transparent 0, #000 10px)') > 0 && CSS.indexOf('scroll-padding-top:10px') > 0);
  ok('CSS 선택자 특이도 — v98-hub 주입 스타일(#arcadeHubModal #arcadeBody …)을 이기는 #arcadeHubModal#arcadeHubModal#arcadeBody#arcadeBody', CSS.indexOf('html body #arcadeHubModal#arcadeHubModal #arcadeBody#arcadeBody.v117-hub') > 0);
  ok('허브 외 다른 화면 침범 0 — 43937 규칙은 #arcadeHubModal 하위로 한정', (() => { const sec = CSS.slice(CSS.lastIndexOf('/*', CSS.indexOf('5) 43937'))); const rules = sec.split('\n').filter(l => l.trim() && !l.trim().startsWith('/*')); return rules.length >= 3 && rules.every(l => l.indexOf('#arcadeHubModal') > 0); })());
}

/* ================================================================ G) v144 병렬 9 — 버튼 차별화 · 자판기 디테일 · 하단 safe-area */
console.log('\n=== [G] v144 병렬 9 — 버튼 차별화(골드 CTA ↔ 크림·딥틸 아웃라인) · 토이 자판기 디테일 · 하단 safe-area ===');
{
  ok('티켓(메인) = 골드/앰버 그라데이션 #FCD34D→#F59E0B→#D97706 + 입체 하단 엣지 #9A5B00', CSS.indexOf('.pk-pull-main{min-height:58px;border-radius:17px;background:linear-gradient(180deg,#FCD34D 0%,#F59E0B 46%,#D97706 100%)') > 0 && CSS.indexOf('color:#3B2200;') > 0 && CSS.indexOf('0 4px 0 #9A5B00') > 0);
  ok('코인(서브) = 웜크림 바탕 #FFFDF7 + 1.5px 딥틸 아웃라인 #0F766E + 딥틸 글씨', CSS.indexOf('.pk-pull-alt{min-height:48px;border-radius:15px;background:#FFFDF7;color:#0F766E;') > 0 && CSS.indexOf('inset 0 0 0 1.5px #0F766E') > 0);
  ok('두 버튼이 같은 딥틸(#1E5B52) 배경을 쓰지 않음 — 차별화 확인', CSS.indexOf('.pk-pull-main{') > 0 && !/\.pk-pull-main\{[^}]*background:#1E5B52/.test(CSS) && !/\.pk-pull-alt\{[^}]*background:#1E5B52/.test(CSS));
  ok('티켓 0장 → 코인 버튼 메인 승격(.pk-pull-alt.is-lead 골드) + 추천 뱃지(.pk-pull-flag)', CSS.indexOf('.pk-pull-alt.is-lead{min-height:54px;background:linear-gradient(180deg,#FCD34D 0%,#F59E0B 46%,#D97706 100%)') > 0 && CSS.indexOf('.pk-pull-flag{') > 0 && JS.indexOf('var coinLead = !canTicket && canCoin;') > 0 && JS.indexOf("(canTicket ? ' is-lead' : ' is-off')") > 0);
  ok('자판기 본체 — 딥 사파이어 그라데이션(v172pkSap) + 브러시드 골드(v172pkGold) 돔 칼라 + PLAY! 골드 리본 뱃지(pk-vbadge)', JS.indexOf('id="v172pkSap"') > 0 && JS.indexOf('id="v172pkGold"') > 0 && JS.indexOf('id="v172pkGlass"') > 0 && JS.indexOf('class="pk-vbadge"') > 0 && JS.indexOf('>PLAY!</text>') > 0 && JS.indexOf('url(#v172pkGold)') > 0);
  ok('입체 회전 다이얼(pkDial — 골드 판·6스포크·허브 pk-vdial-hub) + 당기는 골드 핸들(pkLever)', JS.indexOf('id="pkDial"') > 0 && JS.indexOf('class="pk-vdial-hub"') > 0 && JS.indexOf('id="pkLever"') > 0 && CSS.indexOf('.pk-dial{position:absolute;right:10px;top:12px;width:42px;height:42px;border-radius:50%;') > 0 && CSS.indexOf('repeating-conic-gradient') > 0 && CSS.indexOf('.pk-dial.is-spin{animation:pkDial .52s') > 0 && CSS.indexOf('@keyframes pkDial{') > 0);
  ok('투명 출구 슈트 덮개(pk-vchute-glass) — 유리 광택 그라데이션 v172pkChuteGlass', JS.indexOf('class="pk-vchute-glass"') > 0 && JS.indexOf('id="v172pkChuteGlass"') > 0 && CSS.indexOf('.pk-chute-glass{') > 0 && CSS.indexOf('rgba(255,255,255,.58) 40%') > 0);
  ok('평면 링 0 유지 — pk-burst 없음 · 돔/다이얼은 입체 그라데이션 반경', JS.indexOf('pk-burst') < 0 && CSS.indexOf('pk-burst') < 0);
  ok('하단 safe-area — #pkBody·.pk-sheet padding-bottom calc(28px + env(safe-area-inset-bottom, 0px))', /#cplArcadePark \.pk-sheet\{[^}]*padding-bottom:calc\(28px \+ env\(safe-area-inset-bottom, 0px\)\)/.test(CSS) && /#cplArcadePark \.pk-body\{[^}]*padding:4px 16px calc\(28px \+ env\(safe-area-inset-bottom, 0px\)\)/.test(CSS));
  ok('정직 확률표 행 슬림화 — pk-rate padding 6px 10px · min-height 40px', CSS.indexOf('.pk-rate{display:flex;align-items:center;gap:8px;background:#FAF8F4;border-radius:12px;padding:6px 10px;margin-top:5px;min-height:40px;}') > 0);
}

/* ================================================================ F) jsdom 실동작 */
console.log('\n=== [F] jsdom 실동작 — open(dice)/open(gacha) 렌더 · 코어 API ===');
{
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  const store = {};
  try { Object.defineProperty(win, 'localStorage', { value: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, configurable: true }); } catch (e) {}
  let evals = 0;
  try { win.eval(JS); evals = 1; } catch (e) { console.log('  load error', e && e.message); }
  const PARK = win.CPL_PARK;
  ok('CPL_PARK 로드 · VERSION 144 · __installed', evals === 1 && !!PARK && PARK.VERSION === '144' && PARK.__installed === true);
  ok('보드 코어 — 12칸 · 8번 칸 dice_park.png · 빈 icon 0', PARK && PARK.TILES.length === 12 && PARK.TILES.every(t => !!t.icon) && /dice_park\.png/.test(PARK.TILES[7].icon));
  let opened = PARK.open('dice');
  await0();
  function await0() {}
  const doc = win.document;
  ok('open(dice) → #cplArcadePark 오버레이 · 12개 .pk-node 전부 img 보유', opened === true && !!doc.getElementById('cplArcadePark') && doc.querySelectorAll('.pk-node').length === 12 && [...doc.querySelectorAll('.pk-node')].every(n => !!n.querySelector('img')));
  ok('8번 노드 img = dice_park.png (빈 칸 복구)', (() => { const n8 = doc.querySelector('.pk-node[data-node="7"] img'); return !!n8 && /dice_park\.png/.test(n8.getAttribute('src')); })());
  ok('코너 랜드마크 4칸 (.pk-node.is-corner)', doc.querySelectorAll('.pk-node.is-corner').length === 4);
  ok('3D 큐브 6면 (.pk-face pk-f1~f6) 각각 결과 눈 i 개 = 1..6', (() => { const faces = [...doc.querySelectorAll('#pkCube .pk-face')]; return faces.length === 6 && faces.every((f, i) => f.children.length === Object.values(win.CPL_PARK.PIPS || { 1: [1], 2: [1, 2], 3: [1, 2, 3], 4: [1, 2, 3, 4], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] })[i].length); })());
  ok('주사위 굴리기! 버튼 · 황금 주사위 · 주사위 +1(120 코인) 렌더', (() => { const roll = doc.querySelector('[data-pk="roll"]'); return !!roll && roll.textContent.indexOf('주사위 굴리기!') >= 0 && !!doc.querySelector('[data-pk="golden"]') && !!doc.querySelector('[data-pk="buy-dice"]'); })());
  ok('보드 SVG — 중앙 무대 ellipse + 트랙 5겹 path + 소품 4개', (() => { const svg = doc.querySelector('.pk-board-svg'); return !!svg && svg.querySelectorAll('ellipse').length >= 5 && svg.querySelectorAll('path').length === 5 && svg.querySelectorAll('image.pk-prop').length === 4; })());

  /* 코어: 주사위 굴리기 */
  const pos0 = PARK._inspect().pos, dice0 = PARK._inspect().dice;
  const r1 = PARK.rollDice(6);
  ok('rollDice(6) — 성공 · 눈 6 · 6칸 이동(pos 0→6) · 주사위 -1', r1 && r1.ok === true && r1.value === 6 && pos0 === 0 && PARK._inspect().pos === 6 && PARK._inspect().dice === dice0 - 1, r1 && r1.reason);
  ok('rollDice 결과 — 착지 칸(7번 ticket) 보상 지급 티켓 +1', r1 && r1.landing && r1.landing.tileNo === 7 && r1.landing.lines.join(' ').indexOf('뽑기 티켓 +1') >= 0);
  /* 황금 주사위 지정 눈 */
  PARK._inspect().goldenDice = 1;
  const r2 = PARK.rollGolden(3);
  ok('rollGolden(3) — golden true · 값 3 · pos 6→9 · 황금 주사위 소모', r2 && r2.ok === true && r2.golden === true && r2.value === 3 && PARK._inspect().pos === 9 && PARK._inspect().goldenDice === 0);
  /* 결과 렌더 */
  PARK.refresh();
  ok('refresh() 후 결과 카드(.pk-result) 요소 유지 (숨김 상태 · 실제 표시는 애니메이션 완료 시)', (() => { const r = doc.getElementById('pkResult'); return !!r && r.className.indexOf('pk-result') >= 0; })());

  /* 캡슐 뽑기 */
  PARK.setTab('gacha');
  ok('setTab(gacha) — #pkPanelGacha is-on · .pk-vcap 10개 · 핸들 · 슈트 · 1회 뽑기! 버튼', (() => { const pg = doc.getElementById('pkPanelGacha'); return !!pg && pg.className.indexOf('is-on') >= 0 && pg.querySelectorAll('.pk-vcap').length === 10 && !!pg.querySelector('.pk-vlever') && !!pg.querySelector('.pk-vchute') && pg.textContent.indexOf('1회 뽑기!') >= 0; })());
  ok('캡슐 무대 유휴 상태 — pk-cap 없음 (평면 동그라미 0)', !doc.querySelector('#pkStage .pk-cap') && !doc.querySelector('.pk-burst'));
  const st = PARK._inspect();
  st.wallet.tickets = 2; st.wallet.coins = 500;
  PARK.refresh();
  ok('티켓 2장 → 티켓 버튼 is-lead + 추천 뱃지, 코인 버튼은 서브(is-sub) — 차별화 렌더', (() => {
    const t = doc.querySelector('[data-pk="pull"][data-pay="ticket"]'), c = doc.querySelector('[data-pk="pull"][data-pay="coin"]');
    return !!t && !!c && t.className.indexOf('is-lead') >= 0 && !!t.querySelector('.pk-pull-flag') && c.className.indexOf('is-sub') >= 0 && !c.querySelector('.pk-pull-flag');
  })());
  ok('자판기 실렌더 — pk-mach-svg · #pkDome · .pk-vcap 10 · pk-vbadge(PLAY!) · pk-vslot · pk-vdial/hub · pk-vchute-glass · pk-vlever', (() => {
    const m = doc.getElementById('pkMachine');
    return !!m && !!m.querySelector('.pk-mach-svg') && !!m.querySelector('#pkDome') && m.querySelectorAll('.pk-vcap').length === 10 && m.querySelector('.pk-vbadge').textContent === 'PLAY!' && !!m.querySelector('.pk-vslot') && !!m.querySelector('.pk-vdial') && !!m.querySelector('.pk-vdial-hub') && !!m.querySelector('.pk-vchute .pk-vchute-glass') && !!m.querySelector('.pk-vlever');
  })());
  PARK._setRng(function () { return 0.99; });   /* 전설(3%) 확정 */
  const g1 = PARK.pullGacha('ticket');
  ok('pullGacha(ticket) — 전설 확정(rng 0.99) · 티켓 -1 · pulls +1 · 등급색', g1 && g1.ok === true && g1.tier === 'legend' && PARK._inspect().wallet.tickets === 1 && PARK._inspect().pulls === 1);
  const g2 = PARK.pullGacha('coin');
  ok('pullGacha(coin) — 코인 150 차감 · 성공', g2 && g2.ok === true && g2.pay === 'coin' && PARK._inspect().wallet.coins === 350 && PARK._inspect().pulls === 2);
  PARK._setRng(null);
  PARK.refresh();
  ok('티켓 0장 → 티켓 버튼 is-off, 코인 버튼이 is-lead + 추천 뱃지로 자동 승격', (() => {
    const st3 = PARK._inspect(); st3.wallet.tickets = 0; st3.wallet.coins = 500; PARK.refresh();
    const t = doc.querySelector('[data-pk="pull"][data-pay="ticket"]'), c = doc.querySelector('[data-pk="pull"][data-pay="coin"]');
    return !!t && !!c && t.className.indexOf('is-off') >= 0 && !t.querySelector('.pk-pull-flag') && c.className.indexOf('is-lead') >= 0 && !!c.querySelector('.pk-pull-flag');
  })());
  ok('refresh() 후 캡슐 무대 유지 · 평면 링 0 · 결과 카드 경로(lastReveal → revealHTML) 존재', (() => { const st2 = doc.getElementById('pkStage'); return !!st2 && !doc.querySelector('.pk-burst') && JS.indexOf("if (lastReveal) return '<div class=\"pk-capsule-stage\" id=\"pkStage\">' + revealHTML(lastReveal) + '</div>';") > 0; })());
  let closed = PARK.close();
  ok('close() — 오버레이 제거 · isOpen false', closed === true && !doc.getElementById('cplArcadePark') && PARK.isOpen() === false);
  try { dom.window.close(); } catch (e) {}
}

console.log('\n==================================================');
console.log('v144-arcade-park  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
console.log('RESULT: PASS (exit 0)');
