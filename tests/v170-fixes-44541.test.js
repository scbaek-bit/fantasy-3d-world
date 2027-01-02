/* v170 2차-4 — 실기기 44541 · 44549 · 44551 (+ 44553/44555/44563/44565 · 70835 · 70875 · 70894) 수정 단위 테스트
   실행: node tests/v170-fixes-44541.test.js   (Node vm + repo 소스 · 브라우저 0 · 스샷 0 · 결정적)
   검증:
     [A] 문법 · 무접촉(index.html ?v=172 승격)
     [B] 44541 보이지 않는 벽 제거(정원 울타리 = 실제 가로대 구간만) + 점프 넘기(canWalk/pushOutSolid jy · height ≤ 1.1m · jumpY > 0.35)
     [C] 44549 몬스터 웨이브! 숲 잔디 광장 — 회색 납작 돌 조각 밀도/크기 대폭 감소
     [D] 44551 오션 — 수조 상단 그라디언트 · 숨음 내 물고기 0.62 하한 + 골드 하이라이트 · 부스트 READY 타이포
     [E] 44553/44555 기포·방패 돔·후광 축소 · 고화질 DPR(≤2×) · 초반 먹이/물고기 밀도 상향
     [F] 44563 좌측 칩 3개 실제 패널 연결(D.V59 = V59) · 토스트가 칩 비켜감 · CSS 터치 보장
     [G] 44565 내 이름표 줌아웃 최소 0.50× · 배경판 카메라 y 추적
     [H] 70875 라이벌 이름표(가로 화면에서도 표시)
     [I] 70894 먹이 폭주 카운트다운 — 단조 감소(00:20↔02:14 점프 0) · 1초당 1초 자연 감소
     [J] 70835 MP 스킬·ULT·회피 시전 효과음 — 종류/클래스별 차별 + 겹침 가드
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

const WORLD = read('js/petland-world.js');
const VE = read('js/petland-v152-village-expand.js');
const ARC = read('js/petland-arcade.js');
const A108 = read('js/petland-v108-aqua3d.js');
const A106 = read('js/petland-v106-games.js');
const ARCUI = read('js/petland-arcade-ui.js');
const V168R = read('js/petland-v168-aqua-roblox.js');
const TRAITS = read('js/petland-aqua-traits.js');
const SKILLS = read('js/petland-v143-skills.js');
const HERO = read('js/petland-hero.js');
const DGN = read('js/petland-dungeon.js');
const CSS169 = read('style-v169-aqua-genshin.css');
const HTML = read('index.html');

/* ================================================================ [A] 문법 · 무접촉 */
console.log('\n[A] 문법 · 무접촉');
{
  const files = ['js/petland-world.js', 'js/petland-v152-village-expand.js', 'js/petland-arcade.js', 'js/petland-v108-aqua3d.js', 'js/petland-v106-games.js',
    'js/petland-arcade-ui.js', 'js/petland-v168-aqua-roblox.js', 'js/petland-aqua-traits.js', 'js/petland-v143-skills.js', 'js/petland-hero.js', 'js/petland-dungeon.js'];
  const bad = [];
  for (const f of files) { try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { bad.push(f); } }
  ok('node --check — 수정 JS ' + files.length + '개 전부 통과', bad.length === 0, bad);
  ok('index.html — 캐시버스터 ?v=172 승격(169→170) · 170 이상', HTML.includes('js/petland-world.js?v=172') && (HTML.match(/\?v=172/g) || []).length >= 150);
  ok('style-v169-aqua-genshin.css — v170 섹션 13 추가(부스트 타이포 · 칩 터치)', CSS169.includes('v170(#44551·#44563)') && CSS169.includes('#aqV168 #aqV168Chips { pointer-events: auto !important; z-index: 60 !important; }'));
}

/* ================================================================ [B] 44541 점프 넘기 · 보이지 않는 벽 */
console.log('\n[B] 44541 — 점프로 낮은 물체 넘기 + 보이지 않는 정원 울타리 벽 제거');
{
  /* world.js 실제 판정 함수 추출(점프 포함) — fenceArc* + canWalk + pushOutSolid + JUMP 헬퍼 */
  const m = WORLD.match(/function fenceArcSpanHit\(arc, deg\) \{[\s\S]*?return \[px, pz\];\n\};(?=\n\/\* =+ v10\.6: 광장 3D 부스)/);
  ok('world.js — 점프 규칙 + fenceArc* + canWalk + pushOutSolid 실제 소스 추출', !!m && /function _jumpOverLow/.test(m[0]) && /W\.canWalk = function\(x, z, jy\)/.test(m[0]) && /W\.pushOutSolid = function\(x, z, rad, jy\)/.test(m[0]));
  const box = { Math, isFinite, D: { WORLD_BOUND: 100 }, TAU: Math.PI * 2, W: {}, F: null };
  vm.createContext(box);
  vm.runInContext(m[0], box);
  box.F = {
    FOUNTAIN: { x: 100, z: 100, r: 3 }, CAFE: { x: -100, z: -100 }, RUINS: { x: 100, z: -100 }, DUNGEON: { x: -100, z: 100 }, booths: [],
    solids: [{ x: 0, z: 0, r: 0.52, kind: 'planter', h: 0.66 }, { x: 0, z: 30, r: 1.1, kind: 'stall', h: 9 }],
    rocks: [{ x: 5, z: 0, r: 0.8, h: 0.688, alive: true }, { x: 8, z: 0, r: 1.2, h: 1.29, alive: true }],
    treeCols: [{ x: 12, z: 0, r: 0.35 }],
    fenceArcs: [{ tag: 'v170', kind: 'plotFence', x: 20, z: 0, r: 3, half: 0.1, h: 0.92, spans: [[0, 120]] }],
  };
  const cw = box.W.canWalk, po = box.W.pushOutSolid;
  ok('점프 규칙 상수 — JUMP_CLEAR_Y 0.35 · JUMP_CLEAR_H 1.1 · 낮은 소품(화단 0.66·벤치 0.95·통 1.0·자루 0.7)만 통과, 노점(9)·나무(항상)는 불가',
    box.W.JUMP_CLEAR_Y === 0.35 && box.W.JUMP_CLEAR_H === 1.1 && box.W.jumpOverLow(0.36, 0.66) === true && box.W.jumpOverLow(0.35, 0.66) === false && box.W.jumpOverLow(0.4, 1.1) === true && box.W.jumpOverLow(0.4, 1.11) === false && box.W.jumpOverLow(0.4, undefined) === false);
  ok('화단(solid r0.52 · h0.66) — 걷기: 막힘 / 점프(jy 0.4): 통과', cw(0.3, 0, 0) === false && cw(0.3, 0, 0.4) === true);
  ok('노점(solid h9) — 점프해도 막힘', cw(0, 30.5, 0.5) === false);
  ok('작은 돌(rock h0.688) — 걷기 막힘 / 점프 통과 · 큰 돌(h1.29) 은 점프해도 막힘', cw(5, 0.5, 0) === false && cw(5, 0.5, 0.4) === true && cw(8, 0.9, 0.4) === false);
  ok('나무 줄기 — 점프해도 막힘', cw(12, 0.2, 0.6) === false);
  ok('낮은 정원 울타리(h0.92) — 걷기 막힘(호 위 점) / 점프(jy 0.4) 통과', cw(20 + Math.cos(Math.PI / 3) * 3, Math.sin(Math.PI / 3) * 3, 0) === false && cw(20 + Math.cos(Math.PI / 3) * 3, Math.sin(Math.PI / 3) * 3, 0.4) === true);
  box.F.fenceArcs[0].h = 1.32;
  ok('높은 울타리(h1.32) — 점프해도 막힘', cw(20 + Math.cos(Math.PI / 3) * 3, Math.sin(Math.PI / 3) * 3, 0.4) === false);
  ok('분수(고정 원) — 점프해도 막힘', cw(100.5, 100, 0.6) === false);
  const p0 = po(0.1, 0, 0.42, 0), p1 = po(0.1, 0, 0.42, 0.4);
  ok('pushOutSolid — 걷기: 화단 밖(r*0.92+0.42=0.898)으로 밀려남 / 점프 중: 밀어내지 않음', Math.abs(p0[0] - (0.52 * 0.92 + 0.42)) < 0.01 && Math.abs(p1[0] - 0.1) < 1e-6, { walk: +p0[0].toFixed(3), jump: +p1[0].toFixed(3) });
  ok('world.js 배선 — updateField 가 p.y 를 canWalk/pushOutSolid 에 전달(점프 높이) · _comboStepIn 도 p.y', /canWalk\(nx, p\.z, p\.y\)/.test(WORLD) && /pushOutSolid\(p\.x, p\.z, 0\.42, p\.y\)/.test(WORLD) && /walk\(p\.x \+ dx, p\.z, p\.y\)/.test(HERO));
  ok('화단 solid 반경 축소 — 0.68 → 0.52 (낮은 화단보다 충돌원이 0.37m 컸던 것 제거)', /solid\(rx, rz, 0\.52, 'planter'\)/.test(WORLD) && !/solid\(rx, rz, 0\.68, 'planter'\)/.test(WORLD));
  ok('rock 에 h(높이) 부여 — rk.h = sc*0.86 · solid() 가 LOW_PROP_H 로 h 기록', /h: sc4 \* 0\.86/.test(WORLD) && /h: LOW_PROP_H\[k\] != null \? LOW_PROP_H\[k\] : 9/.test(WORLD));
  /* village-expand — 실제 가로대가 놓인 구간만 원호, h 부여 */
  ok('village-expand — 울타리 높이표 FENCE_H(정원·꽃길 0.92 · 외곽 1.32) · pushFenceArc 가 h 기록', /FENCE_H = \{ plotFence: 0\.92, flowerFence: 0\.92, outerFence: 1\.32 \}/.test(VE) && /h: hh, spans: spans/.test(VE));
  ok('정원 울타리 — 가로대 실제 구간(railSegs)만 스팬 (기둥 296° 통짜 원호 제거 → 보이지 않는 벽 0)', /railSegs\.push\(\[prev\.deg, fenceAngles\[fi\]\]\)/.test(VE) && !/fStart \+ 296/.test(VE) && /pushFenceArc\('plotFence', p\.x, p\.z, 3\.0, fSpans, FENCE_H\.plotFence\)/.test(VE));
  ok('꽃길 울타리 — 가로대 실제 구간(sRail)만 스팬 (가로대 없이 기둥만 선 자리의 보이지 않는 벽 0)', /sRail\.push\(\[prev\.deg, ad\]\)/.test(VE) && /for \(var rsi2 = 0; rsi2 < flRail\[fsi\]\.length; rsi2\+\+\) fsp\.push/.test(VE) && /pushFenceArc\('flowerFence', 0, 0, 22\.8, fsp, FENCE_H\.flowerFence\)/.test(VE));
  ok('외곽 울타리 — h 1.32 로 등록(점프로 못 넘음)', /pushFenceArc\('outerFence', 0, 0, OUTER_FENCE_R, circleSpansFromFlags\(valid, degs\), FENCE_H\.outerFence\)/.test(VE));
}

/* ================================================================ [C] 44549 몬스터 웨이브! 숲 잔디 광장 */
console.log('\n[C] 44549 — 몬스터 웨이브! 숲 잔디 바닥 회색 납작 돌 조각 정리');
{
  const i0 = ARC.indexOf('function svMakePlazaTex(key){');
  const seg = ARC.slice(i0, ARC.indexOf('/* v48: 광장으로 이어지는 흙길', i0));
  ok('숲 잔디 광장 — _sparse 모드 · 돌 조각 16% 만 남김(rng() > 0.16 continue)', /const _sparse = \(k === 'forest'\);/.test(seg) && /if \(_sparse && rng\(\) > 0\.16\) continue;/.test(seg));
  ok('숲 돌 조각 크기 — 0.52~0.67 셀 → 0.17~0.26 셀(≈1/3) 로 축소', /const _rK = _sparse \? \(0\.17 \+ rng\(\) \* 0\.09\) : \(0\.52 \+ rng\(\) \* 0\.15\);/.test(seg) && /const r = cell \* _rK/.test(seg));
  ok('숲 돌 색 — 회색 슬레이트(#454c5d…) → 이끼 낀 짙은 초록빛(#3f4c44…)', !/'#454c5d'/.test(seg) && /'#3f4c44', '#47554b'/.test(seg));
  ok('숲 돌 그림자 — 작은 돌 비례 축소(shk) + 농도 0.20 (다른 테마는 0.32 그대로)', /const shk = _sparse \? \(s\.r \/ \(cell \* 0\.60\)\) : 1;/.test(seg) && /\(_sparse \? 0\.20 : 0\.32\)/.test(seg));
}

/* ================================================================ [D] 44551 오션 — 수조 상단 · 숨음 물고기 · 부스트 READY */
console.log('\n[D] 44551 — 오션 먹방! 수조 상단 그라디언트 · 숨음 내 물고기 선명 · 부스트 READY 타이포');
{
  const i0 = A108.indexOf('function mkTankLobbyTex(){');
  const tk = A108.slice(i0, A108.indexOf('function mkSandTex', i0));
  ok('대기실 배경 — 흰 창문/천장 조명/카운터 제거 · 수중 에메랄드/하늘 블루 그라디언트(#35a8cc→#43bcd9→#1b6f9f)', !/#ffffff/i.test(tk) && !/d8f6ff/i.test(tk) && /#35a8cc/.test(tk) && /#43bcd9/.test(tk) && /#2f9ac4/.test(tk) && /#1b6f9f/.test(tk));
  ok('대기실 배경 — 흰 띠·직사각형 없이 빛줄기(rgba 186,244,255)와 옅은 입자만', /rgba\(186,244,255,\.22\)/.test(tk) && /rgba\(210,250,255,/.test(tk) && /fillRect\(0, 0, 1024, 512\)/.test(tk));
  ok('배경판 · 빛기둥 · 천장 등짐 — 투명·저채도 축소 (pil 0.42→0.20 · light 0.82→0.30 · 색 0xbdf2ff)', /opacity: 0\.20/.test(A108) && /color: 0xcdf4ff/.test(A108) && /color: 0xbdf2ff, transparent: true, opacity: 0\.30/.test(A108));
  ok('배경판이 카메라 y 를 따라감 — 수조 위로 올라가도 흰 띠 없이 같은 그라디언트', /A3\.diorama\.back\.position\.y = cy \+ shy;/.test(A108));
  ok('숨음 하한 상수 — HIDDEN_OPACITY 0.70 유지 + HIDDEN_OPACITY_MIN 0.62 · HIDDEN_GOLD_EM 0xFFC24A', /const HIDDEN_OPACITY = 0\.70;/.test(A108) && /const HIDDEN_OPACITY_MIN = 0\.62;/.test(A108) && /const HIDDEN_GOLD_EM = 0xFFC24A;/.test(A108));
  ok('숨음 진입 — opacity = HIDDEN_OPACITY(0.70) · 골드 자체발광 emissive 0xFFC24A(0.42) · 해제 시 원래 emissive 복원',
    /m\.emissive\.setHex\(HIDDEN_GOLD_EM\); m\.emissiveIntensity = 0\.42;/.test(A108) && /m\.emissive\.setHex\(m\.userData\._v170Em\); m\.emissiveIntensity = m\.userData\._v170EmI;/.test(A108) && /m\.userData\._v170Em = \(m\.emissive && m\.emissive\.getHex\)/.test(A108));
  ok('숨음 매 프레임 불변식 — 하한 Math.max(HIDDEN_OPACITY_MIN, HIDDEN_OPACITY) 로 0.62 아래로 못 내려감', /const _hidOp = _hidNow \? Math\.max\(HIDDEN_OPACITY_MIN, HIDDEN_OPACITY\) : 1;/.test(A108));
  ok('숨음 후광 — 골드 하이라이트(0xFFD45E · opacity 0.20+) 로 배경에 안 묻힘', /_HS\.material\.opacity = _hidNow \? \(0\.20 \+ 0\.04 \* Math\.sin\(t \* 5\.2\)\)/.test(A108) && /_HS\.material\.color\.setHex\(_hidNow \? 0xFFD45E/.test(A108));
  ok('CSS — 부스트 READY 원형 버튼 46px(가로 42px) · span 7.5px / b 6.5px · 자간·행간 정리(원형에 안 끼게)', CSS169.includes('v170(#44551·#44563)') && /\.v59-boost \{\s*width: 46px !important; height: 46px !important/.test(CSS169) && /\.v59-boost span \{\s*font-size: 7\.5px !important; line-height: 1\.12 !important; letter-spacing: \.1px !important;/.test(CSS169) && /\.v59-boost b \{\s*font-size: 6\.5px !important; line-height: 1\.12 !important; letter-spacing: \.4px !important;/.test(CSS169));
}

/* ================================================================ [E] 44553/44555 기하 축소 · 고화질 DPR · 초반 밀도 */
console.log('\n[E] 44553/44555 — 거대 회색 원 제거 · 고화질 DPR · 초반 먹이/물고기 밀도');
{
  ok('먹기 기포 — (b.r*S)*5.5 → 최대 0.20 world · opacity ≤ 0.55 (작은 유리 기포)', /const bsz = Math\.min\(0\.20, Math\.max\(0\.03, \(b\.r \* S\) \* 1\.25\)\);/.test(A108) && /useBubble\(W2X\(b\.x\), W2Y\(b\.y\) \+ u \* 1\.2, 0\.35, bsz, Math\.min\(0\.55, al \* 0\.55\)\);/.test(A108));
  ok('상승 기포 기둥 — 0.1~0.27 → 0.045~0.11 · opacity 0.82 → 0.46', /useBubble\(bx, -7\.4 \+ ph \* 14\.8, bz, 0\.045 \+ \(i % 4\) \* 0\.018 \+ ph \* 0\.010, Math\.sin\(ph \* Math\.PI\) \* 0\.46\);/.test(A108));
  ok('방패 보호막 — max(0.30, len*1.08) → max(0.18, len*0.80) · 셰이더 alpha 0.55/0.55 · 림 0.22→0.10', /Math\.max\(0\.18, len \* 0\.80\), \(G\.shieldN \|\| 0\) > 0, dt, t\)/.test(A108) && /clamp\(a, 0\.0, 0\.55\)/.test(A108) && /rimMat = new THREE\.MeshBasicMaterial\(\{ color: 0xB8FBFF, transparent: true, opacity: 0\.10/.test(A108));
  ok('내 물고기 후광 — max(0.7, len*1.9) → max(0.16, len*1.25) · 숨음 아닐 때 0.085 (거대 회색 원 0)', /_HS\.scale\.setScalar\(Math\.max\(0\.16, len \* 1\.25\)\);/.test(A108) && /\(0\.085 \+ 0\.02 \* Math\.sin\(t \* 3\.1\)\)/.test(A108));
  /* v171(#71092): 고화질 DPR 상한 2.0 → 1.5 (중간 1.25 · 저사양 1.0) · frame 하한 0.62×baseDpr */
  ok('고화질 DPR — _aquaHighQuality + _aquaDprQualityCap(상한 1.5 · 중간 1.25 · 저사양 1.0) · frame dpr 하한 0.62×baseDpr', /function _aquaHighQuality\(\)/.test(A108) && /var dev = Math\.min\(\(\+window\.devicePixelRatio \|\| 1\), 2\); return Math\.min\(Math\.max\(b, dev\), 1\.5\);/.test(A108) && /if \(mode === 'mid' \|\| tier === 'mid'\) return Math\.min\(b, 1\.25\);/.test(A108) && /if \(mode === 'low' \|\| tier === 'low'\) return Math\.min\(b, 1\.0\);/.test(A108) && /if \(_aquaHighQuality\(\)\) d0 = Math\.max\(baseDpr \* 0\.62, d0\);/.test(A108));
  /* v171(#44589): 시작 먹이도 화면 안 시야 사각형(aqViewSpawnPos)으로 — 밀도·cap·리필은 v170 유지 */
  ok('초반 먹이 — 시작 42(근거리 30 · v171 #44589 시야 안 고리 95~300) · 무리 18 시야 안 · 펠릿 14 시야 안 · cap 70/54/40 · 리필 0.12/0.22/0.40 · 펠릿 상한 16', /const _startN = 42, _nearN = 30;/.test(A106) && /aqViewSpawnPos\(G, 18, \{ minD: 95, topBias: 0\.62, rMin: 95, rMax: 300 \}\)/.test(A106) && /for \(let i = 0; i < 18; i\+\+\) \{ const t = \['shrimp', 'clown', 'blue_tang', 'shrimp'\]\[i % 4\]; const a = \(i \/ 18\)/.test(A106) && /for \(let i = 0; i < 14; i\+\+\) \{ const pf = aqSpawnSpecial\(G, 'pellet'\); if \(pf\)/.test(A106) && /const cap = G\.frenzy \? 70 : \(_early \? 54 : 40\)/.test(A106) && /G\.spawnT = G\.frenzy \? 0\.12 : \(_early \? 0\.22 : 0\.40\)/.test(A106) && /if \(pc < 16\) aqSpawnSpecial\(G, 'pellet'\)/.test(A106));
  ok('Lv.1 작은 먹이 가중치 — shrimp 34 · clown 27 · blue_tang 20 (초반 성장 가속)', /lvl <= 1|'shrimp', lv <= 1 \? 34 : 30\]/.test(A106) && /\['clown', lv <= 1 \? 27 : 23\]/.test(A106) && /\['blue_tang', lv <= 1 \? 20 : 18\]/.test(A106));
}

/* ================================================================ [F] 44563 좌측 칩 3개 · D.V59 */
console.log('\n[F] 44563 — 좌측 칩 3개(로그·상점·퀘스트) 실제 패널 연결 · 배너가 칩을 안 가림');
{
  ok('arcade-ui — D.V59 = V59 공유(openInfo/openMenu 살아 있음) + slim 유지', /D\.V59 = V59; D\.V59\.slim = true; AUI\.v59 = V59;/.test(ARCUI));
  /* v171(#71082·#71087): chipTap 재구성 — 열림을 실제로 확인하고 openInfo→openMenu 폴백 */
  ok('v168 칩 탭 — 상점·퀘스트 → V59.openInfo() 열림 확인 · 아니면 openMenu() 폴백 · 퀘스트는 openInfo 열리면 통과, 아니면 questToast', /if \(key === 'shop' \|\| key === 'quest'\) \{\s*if \(V59 && typeof V59\.openInfo === 'function'\) \{ try \{ V59\.openInfo\(\); \} catch \(e0\) \{\} \}/.test(V168R) && /if \(infoOn\(\)\) return key;/.test(V168R) && /if \(V59 && typeof V59\.openMenu === 'function'\) \{[\s\S]{0,200}dlg\.open \|\| dlg\.getAttribute\('open'\) != null\)\) return key;/.test(V168R) && /if \(key === 'quest'\) \{[\s\S]{0,160}v\.questToast\) \{ v\.questToast\(\); return 'toast'; \}/.test(V168R) && /chipDiag: chipDiag/.test(V168R));
  ok('v168 칩 탭 — 로그 → aquaRankToggle() (기존 유지)', /if \(key === 'log'\) \{ if \(api\(\)\.aquaRankToggle\) \{ api\(\)\.aquaRankToggle\(\); return 'log'; \} \}/.test(V168R));
  ok('배너 — 슬림 모드에서 좌측 칩 66 logical 비켜 중앙 정렬(_lkRes) · 긴 문구는 순위 박스 앞까지만', /_lkRes = \(D\.V59 && D\.V59\.slim\) \? 66 : 0;/.test(A106) && /let bx = _rkRes \? \(_lkRes \+ \(maxW - pillW\) \/ 2\)/.test(A106) && /if \(_lkRes\) \{ const _need = 26 \+ tw/.test(A106));
  ok('CSS — 칩 pointer-events: auto · z-index 60 · 터치 · 하단 알/보물 배지는 버튼만 auto(칩 영역을 안 덮음)', /#aqV168 #aqV168Chips \{ pointer-events: auto !important; z-index: 60 !important; \}/.test(CSS169) && /#aqV168 #aqV168Chips \.aqv168-chip \{ pointer-events: auto !important; touch-action: manipulation !important;/.test(CSS169) && /#aqV168 #aqChestTimer, html body #aqV168 #aqV168 #aqGoldEggBar \{ pointer-events: none !important; \}/.test(CSS169) && /#aqV168 #aqGoldEggBar #aqHatchBtn \{ pointer-events: auto !important; \}/.test(CSS169));
  /* vm: chipTap 이 실제로 V59.openInfo 를 호출하는지 */
  const vmBox = { window: null, console, Math, JSON, String, Number, Array, Object, setInterval: () => 1, clearInterval: () => {}, setTimeout: () => 1, Date };
  vmBox.window = vmBox; vmBox.CPL = { V106: {} };
  vm.createContext(vmBox);
  try { vm.runInContext(V168R, vmBox); } catch (e) {}
  const A168 = vmBox.CPL.AquaRoblox168;
  let opened = 0, ranked = 0, toasts = 0;
  vmBox.CPL.V59 = { openInfo() { opened++; this.info = { classList: { contains: (c) => c === 'on' } }; }, openMenu() {} };
  vmBox.CPL.V106 = { aquaRankToggle() { ranked++; }, aquaV168: { toast() { toasts++; return true; }, questToast() { toasts++; return true; } } };
  const diag = A168 ? A168.chipDiag('shop') : null;
  if (A168) { A168.chipTap('shop'); A168.chipTap('quest'); A168.chipTap('log'); }
  ok('vm chipTap — 상점=openInfo 호출 · 퀘스트=openInfo 열리면 토스트 0 · 로그=rankToggle · chipDiag 진단', !!A168 && opened === 2 && toasts === 0 && ranked === 1 && diag && diag.openInfo === true, { opened, toasts, ranked, diag });
}

/* ================================================================ [G] 44565 이름표 줌아웃 · 배경 */
console.log('\n[G] 44565 — 내 이름표 줌아웃 최소 0.50× · 흰 띠 없는 배경');
{
  ok('내 이름표 — fsRaw × clamp(0.5+0.5*zE, 0.50, 1) · 하한 AQ_LABEL_FS_PLAYER*0.70(=6.02px · v171 #44589)', /const fs = c\.isPlayer \? Math\.max\(AQ_LABEL_FS_PLAYER \* 0\.70, fsRaw \* clamp\(0\.5 \+ 0\.5 \* zE, 0\.50, 1\)\) : fsRaw;/.test(A106));
  ok('내 이름표 알약 높이 — 하한 10.5 · 1.55× (작아진 글씨에 뚱뚱한 알약 안 남음 · v171 #44589)', /const ph = c\.isPlayer \? Math\.max\(10\.5, fs \* 1\.55\)/.test(A106));
  ok('흰 띠 배경 제거 — mkTankLobbyTex 흰색(#ffffff / #d8f6ff / #f2fdff) 0 · 수조 조명 패널 색 0xbdf2ff', !/#ffffff|#d8f6ff|#f2fdff/i.test(A108.slice(A108.indexOf('function mkTankLobbyTex(){'), A108.indexOf('function mkSandTex'))) && /color: 0xbdf2ff/.test(A108));
}

/* ================================================================ [H] 70875 라이벌 이름표 */
console.log('\n[H] 70875 — 라이벌 이름표(이름 + 크기) 가로 화면에서도 표시');
{
  ok('가로 판별 _wideLbl(AQW/AQH > 1.15) · 라이벌 슬림 칩(높이 1.58× · 최소 7.4)', /const _wideLbl = \(AQW \/ AQH\) > 1\.15;/.test(A106) && /Math\.max\(_wideLbl \? 7\.4 : 8\.0, fs \* \(_wideLbl \? 1\.58 : 1\.74\)\)/.test(A106));
  ok('강제 배치 — HUD 여백에 막혀도 내 배지만 피해 가장 가까운 자리로(라이벌 이름표 누락 0 · v171 #44589: 세로에서도 적용)', /if \(ty2 == null && !c\.isPlayer\) \{/.test(A106) && /if \(_hitPl\(ty\)\) continue;/.test(A106) && /if \(ty2 == null\) \{ let ty = clamp\(ty0, 40, AQH - 10\); if \(_hitPl\(ty\)\) ty = clamp\(_pl\.b \+ ph \/ 2 \+ 4, 40, AQH - 10\);/.test(A106));
  ok('라벨 오프셋 확장 — 11단계(±110)로 빈자리 탐색', /const OFFS = \[0, -22, 22, -44, 44, -66, 66, -88, 88, -110, 110\];/.test(A106));
  ok('라이벌 이름표 텍스트 — 이름 + 크기(cm) 그대로 유지( · 먹이/ · 천적 접미 포함 · v171 프레임 재사용 캐시 r._nmTxt)', /r\._nmTxt = r\.name \+ ' ' \+ formatAqSize\(rel\.rCm\) \+ \(rel\.dangerous \? ' · 천적' : rel\.canEat \? ' · 먹이' : ''\)/.test(A106));
}

/* ================================================================ [I] 70894 먹이 폭주 카운트다운 */
console.log('\n[I] 70894 — 먹이 폭주 카운트다운 단조 감소(점프 0)');
{
  const m = TRAITS.match(/function fmtMMSS\(sec\) \{[\s\S]*?text: '먹이 폭주까지 남은 시간 ' \+ mmss, active: false, gauge: gauge, rate: \+rate\.toFixed\(2\) \};\n  \}/);
  const base = +(/var FRENZY_BASE_PER_SEC = ([\d.]+)/.exec(TRAITS) || [])[1] || 2.5;
  ok('frenzyCountdown · fmtMMSS 실제 소스 추출 + FRENZY_BASE_PER_SEC 2.5', !!m && base === 2.5);
  const box = { Math, isFinite, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), FRENZY_BASE_PER_SEC: base };
  vm.createContext(box);
  vm.runInContext(m[0] + '\nthis.FC = frenzyCountdown; this.FMT = fmtMMSS;', box);
  const FC = box.FC;
  /* 1) 기준값 — 게이지 0% → 00:40 */
  const c0 = FC({ frenzy: { active: false, cd: 0, gauge: 0, remain: 0 } }, 0.1, {});
  ok('기준 — 게이지 0% · 2.5/s → 00:40 · 문구 "먹이 폭주까지 남은 시간 00:40"', c0.mmss === '00:40' && c0.sec === 40 && c0.text === '먹이 폭주까지 남은 시간 00:40' && c0.active === false && c0.gauge === 0 && typeof c0.rate === 'number' && Object.keys(c0).sort().join(',') === 'active,gauge,mmss,rate,sec,text', c0);
  /* 2) 불규칙 버스트 — 3초간 8%/0.1s 폭주 → 2초 정지 → 다시 1%/0.1s: mmss 가 절대 뒤로(↑) 가지 않는다 */
  const mem = {}; let prev = null, up = 0, maxUp = 0, gauge = 0, tSec = 0;
  const seq = [];
  for (let i = 0; i < 30; i++) { gauge = Math.min(100, gauge + 0.8); seq.push(gauge); }
  for (let i = 0; i < 20; i++) seq.push(gauge);
  for (let i = 0; i < 20; i++) { gauge = Math.min(100, gauge + 0.12); seq.push(gauge); }
  for (const g of seq) {
    tSec += 0.1; const c = FC({ frenzy: { active: false, cd: 0, gauge: g, remain: 0 } }, 0.1, mem);
    if (prev != null && c.sec > prev + 0.05) { up++; maxUp = Math.max(maxUp, c.sec - prev); }
    prev = c.sec;
  }
  ok('불규칙 게이지(폭주 8%/0.1s → 2초 정지 → 1.2%/0.1s) — 표시 초가 한 번도 올라가지 않는다(점프 0)', up === 0 && maxUp === 0, { up, maxUp: +maxUp.toFixed(2), last: prev });
  /* 3) 자연 감소 — 게이지가 일정 속도(2.5%/s)로 차는 5초 동안 표시는 정확히 1초당 1초씩 줄어든다 */
  const mem2 = {}; let p2 = null, dSum = 0, n2 = 0, g2 = 20;
  { const c = FC({ frenzy: { active: false, cd: 0, gauge: g2, remain: 0 } }, 0.1, mem2); p2 = c.sec; }
  for (let i = 0; i < 50; i++) { g2 += 0.25; const c = FC({ frenzy: { active: false, cd: 0, gauge: g2, remain: 0 } }, 0.1, mem2); dSum += (p2 - c.sec); n2++; p2 = c.sec; }
  ok('일정 충전(2.5%/s) 5초 — 총 감소 ≈ 5.0초 (1초당 정확히 1초 · 상승 0)', n2 === 50 && Math.abs(dSum - 5.0) <= 0.15, { drop: +dSum.toFixed(2), last: p2 });
  /* 3-b) 게이지가 완전히 멈춰도 표시는 자연 감소(1초당 1초)하며 절대 올라가지 않는다 */
  { const mm = {}; let pp = null, upS = 0; const gA = 35;
    const cA0 = FC({ frenzy: { active: false, cd: 0, gauge: gA, remain: 0 } }, 0.1, mm); pp = cA0.sec;
    for (let i = 0; i < 30; i++) { const c = FC({ frenzy: { active: false, cd: 0, gauge: gA, remain: 0 } }, 0.1, mm); if (c.sec > pp + 0.05) upS++; pp = c.sec; }
    ok('게이지 정지 3초 — 상승 0회 · 하락폭 > 1.5초(천천히라도 줄어든다)', upS === 0 && (cA0.sec - pp) > 1.5, { up: upS, drop: +(cA0.sec - pp).toFixed(2) }); }
  /* 4) 광란 종료 후 재시작 — 새 사이클은 새 값으로 리셋(리셋 이벤트는 상승 허용) */
  const mem3 = {};
  FC({ frenzy: { active: true, cd: 0, gauge: 100, remain: 3.0 } }, 0.1, mem3);
  const cA = FC({ frenzy: { active: true, cd: 0, gauge: 100, remain: 2.9 } }, 0.1, mem3);
  const cB = FC({ frenzy: { active: false, cd: 12, gauge: 0, remain: 0 } }, 0.1, mem3);
  ok('광란 중 — "먹이 폭주!! 00:02" · 종료 직후 잠금(cd 12s) 새 사이클은 12 + 40 = 52초로 리셋', cA.text === '먹이 폭주!! 00:02' && cA.active === true && Math.abs(cB.sec - 52) < 0.01 && cB.mmss === '00:52', { a: cA.text, b: cB.sec });
  ok('게이지 급락(리셋) — 새 사이클로 추정 재계산(이전 est 무시)', (() => { const mm = { prevGauge: 70, rate: 3, est: 5 }; const c = FC({ frenzy: { active: false, cd: 0, gauge: 0, remain: 0 } }, 0.1, mm); return c.sec > 30; })(), (() => { const mm = { prevGauge: 70, rate: 3, est: 5 }; return FC({ frenzy: { active: false, cd: 0, gauge: 0, remain: 0 } }, 0.1, mm).sec; })());
  /* 5) 빠른 충전 — 10%/s 면 기준(40초)보다 크게 짧아진다(EMA 0.88 로 20스텝 후 > 4.5/s) */
  const m2 = { prevGauge: 0, rate: 2.5 }; let cR = null;
  for (let i = 1; i <= 20; i++) cR = FC({ frenzy: { active: false, cd: 0, gauge: i * 2.5, remain: 0 } }, 0.5, m2);
  ok('빠른 충전(5%/0.5s) — rate > 4.5 · 남은 시간 < 12초 (단조 가드와 함께 빠르게 내려감)', cR.rate > 4.5 && cR.sec < 12, { rate: cR.rate, sec: cR.sec });
}

/* ================================================================ [J] 70835 스킬 효과음 */
console.log('\n[J] 70835 — MP 스킬(①②③)·ULT·회피 시전 효과음 (종류·클래스별 차별 + 겹침 가드)');
{
  const s0 = SKILLS.indexOf('  const _sfxLastAt = {};');
  const s1 = SKILLS.indexOf('  const _wkOf =', s0);
  ok('v143-skills — skillSfx 실제 소스 추출(V143.skillSfx 노출)', s0 > 0 && s1 > s0 && /V143\.skillSfx = skillSfx;/.test(SKILLS));
  let T = 1000; const calls = [];
  const mkS = (n) => function () { calls.push(n); };
  const GameAudio = {}; ['unlock', 'thud', 'ult', 'spell', 'whoosh', 'roll', 'rest', 'clang', 'boom', 'bowShot', 'hit'].forEach((n) => { GameAudio[n] = mkS(n); });
  const J = {}; ['hit', 'ultBoom', 'upgrade'].forEach((n) => { J[n] = mkS('J.' + n); });
  const sandbox = { window: { GameAudio, SfxJuice: J }, performance: { now: () => T }, Sfx: () => GameAudio, Math, Date };
  vm.createContext(sandbox);
  vm.runInContext(SKILLS.slice(s0, s1) + '\nthis.S = skillSfx;', sandbox);
  const S = sandbox.S;
  const run = (k, cls, wk) => { calls.length = 0; T += 500; const r = S(k, cls, wk || 'sword'); return { r, calls: calls.slice() }; };
  const sigKnight = run('sig', 'knight', 'sword');
  ok('근접(sig·knight) — whoosh(2) + clang(방패) + J.hit', sigKnight.r === true && sigKnight.calls.join(',').includes('whoosh') && sigKnight.calls.includes('clang') && sigKnight.calls.includes('J.hit'), sigKnight.calls);
  const sigBarb = run('sig', 'barbarian', 'axe');
  ok('근접(sig·barbarian) — whoosh(2) + thud + J.hit (knight 와 다른 톤)', sigBarb.calls.includes('whoosh') && sigBarb.calls.includes('thud') && sigBarb.calls.includes('J.hit') && !sigBarb.calls.includes('clang'), sigBarb.calls);
  const sigMage = run('sig', 'mage', 'staff');
  ok('마법(sig·mage) — spell + boom (근접 whoosh 없음)', sigMage.calls.includes('spell') && sigMage.calls.includes('boom') && !sigMage.calls.includes('whoosh'), sigMage.calls);
  const sigRanger = run('sig', 'ranger', 'bow');
  ok('원거리(sig·ranger) — bowShot + whoosh(1) + J.hit', sigRanger.calls.includes('bowShot') && sigRanger.calls.includes('whoosh') && sigRanger.calls.includes('J.hit'), sigRanger.calls);
  const volRanger = run('volley', 'ranger', 'bow');
  ok('연사(volley·ranger) — bowShot + whoosh(2)', volRanger.calls.includes('bowShot') && volRanger.calls.includes('whoosh') && !volRanger.calls.includes('spell'), volRanger.calls);
  const novaMage = run('nova', 'mage', 'staff');
  ok('마법 폭발(nova·mage) — spell + boom + J.hit', novaMage.calls.includes('spell') && novaMage.calls.includes('boom') && novaMage.calls.includes('J.hit'), novaMage.calls);
  const novaKnight = run('nova', 'knight', 'sword');
  ok('수호의 함성(nova·knight) — clang + thud + J.hit (방패/버프)', novaKnight.calls.includes('clang') && novaKnight.calls.includes('thud') && novaKnight.calls.includes('J.hit'), novaKnight.calls);
  const dash = run('dash', 'rogue', 'dagger');
  ok('돌진(dash) — whoosh(2) + roll + J.hit', dash.calls.includes('whoosh') && dash.calls.includes('roll') && dash.calls.includes('J.hit'), dash.calls);
  const heal = run('heal', 'cleric', 'staff');
  ok('치유(heal) — rest + J.upgrade', heal.calls.includes('rest') && heal.calls.includes('J.upgrade') && !heal.calls.includes('whoosh'), heal.calls);
  const ult = run('ult', 'mage', 'staff');
  ok('ULT — thud + ult + spell + whoosh(2) + J.ultBoom (묵직한 폭발음)', ult.calls.includes('thud') && ult.calls.includes('ult') && ult.calls.includes('spell') && ult.calls.includes('whoosh') && ult.calls.includes('J.ultBoom'), ult.calls);
  const dodge = run('dodge', 'knight', 'sword');
  ok('회피(dodge) — roll + whoosh(1)', dodge.calls.includes('roll') && dodge.calls.includes('whoosh') && dodge.calls.filter((n) => n !== 'unlock').length === 2, dodge.calls);
  /* 겹침 가드 — 같은 kind 120ms 내 재호출은 무음(false, 호출 0) */
  calls.length = 0; const g1 = S('sig', 'mage', 'staff'); const c1 = calls.slice(); calls.length = 0; T += 60; const g2 = S('sig', 'mage', 'staff'); const c2 = calls.slice(); calls.length = 0; T += 200; const g3 = S('sig', 'mage', 'staff'); const c3 = calls.slice();
  ok('겹침 가드 — 같은 종류 60ms 뒤 재호출은 무음(false · 호출 0) · 260ms 뒤엔 다시 울림', g1 === true && c1.length > 0 && g2 === false && c2.length === 0 && g3 === true && c3.length > 0, { c1: c1.length, g2, c2: c2.length, g3 });
  ok('서로 다른 종류는 간섭 없음 — sig 직후 ult 는 그대로 울림', (() => { calls.length = 0; T += 500; S('sig', 'mage', 's'); calls.length = 0; T += 10; const r = S('ult', 'mage', 's'); return r === true && calls.includes('ult') && calls.includes('J.ultBoom'); })());
  ok('시전 배선 — 슬롯① castSlot0 · ②③ castExtra · ULT castUlt · 던전 castDungeon · 던전 ULT castDungeonUlt 모두 skillSfx 호출',
    /if \(r && r\.ok\) \{\s*try \{ skillSfx\(def\.kind, cls, _wkOf\(h\)\); \}/.test(SKILLS) && /try \{ skillSfx\(kind, cls, _wkOf\(h\)\); \} catch \(eS\) \{\}\s*\/\* v170\(#70835\): 보조 스킬/.test(SKILLS) && /try \{ skillSfx\('ult', cls, _wkOf\(h\)\); \} catch \(eS\) \{\}\s*\/\* v170\(#70835\): ULT/.test(SKILLS) && /if \(!isUlt\) \{ try \{ skillSfx\(def\.kind, cls, _wkOf\(h\)\); \} catch \(eS\) \{\} \}/.test(SKILLS) && /try \{ skillSfx\('ult', cls, _wkOf\(h\)\); \} catch \(eS\) \{\}\s*\/\* v170\(#70835\): 던전 ULT/.test(SKILLS));
  ok('회피 배선 — heroFieldDodge → D.V143S.skillSfx(\'dodge\') · dungeonDodge → CPL.V143S.skillSfx(\'dodge\') (폴백 GameAudio.roll)',
    /var _vs = D\.V143S && D\.V143S\.skillSfx; if \(_vs\) _vs\('dodge'/.test(HERO) && /window\.CPL\.V143S\) \? window\.CPL\.V143S\.skillSfx : null; if \(_vsd\) _vsd\('dodge'/.test(DGN));
  ok('SfxJuice.ultBoom · hit 실재 확인 — 디스패처 이름이 실제 exports 와 일치', (() => { const SJ = read('js/petland-v152-sfx-juice.js'); return /  ultBoom: ultBoom,/.test(SJ) && /  hit: hit,/.test(SJ) && /  upgrade: upgrade,/.test(SJ); })());
}

console.log('\n================================');
console.log((FAIL === 0 ? 'ALL PASS — ' : 'FAILED — ') + 'v170 2차-4 fixes: PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:'); FAILS.forEach((f) => console.log(' - ' + f)); process.exitCode = 1; }
