#!/usr/bin/env node
'use strict';
/* ============================================================================
   v146 병렬 3 (#65237) — 오프닝 컷신 풀블리드(레터박스 제거) · 플로팅 알약 버튼 ·
   4px 얇은 진행선 · 허연 원 제거 · 햇살 왕국 배경/카메라 프레이밍 · 배지 비껴 배치
   정적(파일) + 기하(화면 투영) 테스트. 브라우저 불필요.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const CHILD = require('child_process');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const OK = []; let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; OK.push('  PASS ' + name + (detail !== undefined ? ' ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
  else { FAIL++; FAILS.push(name + ' → ' + (detail !== undefined ? JSON.stringify(detail) : '')); console.log('  FAIL ' + name + ' ' + (detail !== undefined ? JSON.stringify(detail) : '')); }
}
const HTML = read('index.html');
const CSS = read('style-v146-opening.css');
const JS = read('js/petland-v96-onboarding.js');
const WORLD = read('js/petland-world.js');
const CORE = read('js/petland-v96-core.js');

console.log('\n=== [A] 파일 · 문법 · 로드 순서 · 무접촉 ===');
{
  let okc = true, err = '';
  try { CHILD.execFileSync(process.execPath, ['--check', path.join(ROOT, 'js/petland-v96-onboarding.js')], { stdio: 'pipe' }); } catch (e) { okc = false; err = String(e.stderr || e).slice(0, 140); }
  ok('node --check js/petland-v96-onboarding.js', okc, okc ? undefined : err);
}
ok('style-v146-opening.css 존재 · index.html 마지막 CSS (v145-emblem-title 뒤 · head 안)',
  HTML.indexOf('style-v146-opening.css?v=157') > HTML.indexOf('style-v145-emblem-title.css?v=157') && HTML.indexOf('style-v146-opening.css?v=157') < HTML.indexOf('</head>'));
ok('index.html: style-v146-opening.css 링크 정확히 1회', (HTML.match(/style-v146-opening\.css/g) || []).length === 1);
ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', CORE.includes("D.SAVE_KEY = 'cube-pet-land-v37-save'") && CORE.includes('D.SAVE_VERSION = 37'));
ok('petland-world.js 무접촉 (타이틀 무대·카메라·바닥 코드 그대로 — 컷신 전용 오버라이드는 onboarding.js 안에서만)', !WORLD.includes('v146CutStage') && !WORLD.includes('v146-opening'));

console.log('\n=== [B] 위아래 레터박스 바 100% 제거 · 풀블리드 ===');
ok('컷신 DOM: cut-letterbox 요소 자체가 없다', !JS.includes('cut-letterbox'));
ok('CSS: .cut-letterbox display none !important (이중 안전망)', /html body #v96Cutscene \.cut-letterbox\{\s*display:\s*none !important;\s*\}/.test(CSS));
ok('CSS: 컷신 캔버스 100vw × 100dvh 풀블리드', /html body\.cutting #scene\{[\s\S]*?width:\s*100vw !important;[\s\S]*?height:\s*100dvh !important;/.test(CSS));
ok('CSS: 상단 알약 top: max(12px, env(safe-area-inset-top) + 10px)', CSS.includes('top: max(12px, calc(env(safe-area-inset-top, 0px) + 10px)) !important;'));
ok('CSS: 알약 반투명 배경 rgba(16, 46, 42, .44) · 38px · 배경 띠 없음 (topbar background none)', CSS.includes('background: rgba(16, 46, 42, .44) !important;') && CSS.includes('height: 38px !important;') && CSS.includes('background: none !important;'));
ok('CSS: 하단 진행선 bottom: max(12px, env(safe-area-inset-bottom) + 10px) · 4px 얇은 반투명 라인',
  CSS.includes('bottom: max(12px, calc(env(safe-area-inset-bottom, 0px) + 10px)) !important;') && CSS.includes('height: 4px !important;') && CSS.includes('background: rgba(16, 46, 42, .40) !important;'));
ok('CSS: 자막 카드 하단 여백 = 진행선 위로 (bottom: max(34px, safe-area + 32px)) · 딥틸 60% 글라스 유지',
  CSS.includes('bottom: max(34px, calc(env(safe-area-inset-bottom, 0px) + 32px)) !important;') && CSS.includes('background: rgba(20, 62, 56, .58) !important;'));

console.log('\n=== [C] 허연 원/플레어 제거 · 황금 뚜껑·스파크 ===');
ok('흰색 뚜껑 덮개(0xfff0c0) 삭제 → 황금 돔 뚜껑(0xffc23d) 교체', !JS.includes('0xfff0c0') && JS.includes('0xffc23d') && JS.includes('new THREE.CylinderGeometry(0.10, 0.38, 0.16, 20)'));
ok('가산광 플레어 스프라이트(THREE.Sprite · AdditiveBlending) 제거', !JS.includes('AdditiveBlending') && !JS.includes('THREE.Sprite'));
ok('뚜껑 팝: 4.7s~5.55s 사이 튀어 오르며 사라짐 (B.lid.visible = lidT < 1)', JS.includes('B.lid.visible = lidT < 1;') && JS.includes('B.lid.position.set(0, 0.52 + 0.55 * lidE, -0.54 - 1.35 * lidE);'));
ok('작고 따뜻한 황금 스파크 10개 (OctahedronGeometry) · 바구니 주위 반짝', JS.includes('const sparks = [];') && JS.includes('OctahedronGeometry(0.062, 0)') && JS.includes('0xfff0b0') && JS.includes('B.sparks'));

console.log('\n=== [D] 오프닝 카메라 · 햇살 왕국 배경 · 배지 ===');
ok('카메라: fov 40→46 · 거리 4.9/aspect · 뒤로/넓게', JS.includes('cam.fov = 46;') && JS.includes('Math.max(4.5, 4.9 / cam.aspect) - close * 0.30') && JS.includes('cam.position.set(0.45 - close * 0.15, 2.50 - close * 0.50, 2.15 + distance);') && JS.includes('cam.lookAt(0.30, 0.78 - close * 0.12, 2.15);'));
ok('컷신 전용 무대: 보도블록 숨김 · 잔디 디스크 · 축제 러그 · 꽃밭 500 + 꽃술 · 분수 숨김 · 오락실 간판 -1.6m', JS.includes('applyCutStage(T)') && JS.includes("g.name = 'v146CutStage'") && JS.includes("rTex.encoding = THREE.sRGBEncoding") && JS.includes('const fN = 500') && JS.includes('new THREE.CircleGeometry(2.75, 56)') && JS.includes('T.arcadeSign.position.x -= 1.6;'));
ok('종료 시 100% 원복: 숨김 되돌림 · 이동 복구 · 무대 그룹 제거 · CS.stage = null', JS.includes('h.o.visible = h.v;') && JS.includes('m.o.position.x = m.x;') && JS.includes('sc.remove(st.group);') && JS.includes('CS.stage = null;'));
ok('배지 비껴 배치: 냠냠! 배불러~ = (1.55, 1.68, 2.10) · 냠! = (0.55, 1.55, 2.30) · 함께! = (0.0, 2.05, 2.40)',
  JS.includes("cutPop('냠냠!', '배불러~', 'combo', 1.55, 1.68, 2.10)") && JS.includes("cutPop('냠!', '냠냠', 'levelup', 0.55, 1.55, 2.30)") && JS.includes("cutPop('함께!', '출발', 'dodge', 0.0, 2.05, 2.40)"));

console.log('\n=== [E] 390×844 · 360×640 화면 투영 — ARCADE 안 잘림 · 주인공/펫/배지 프레임 ===');
const TAN = (fov) => Math.tan(fov * Math.PI / 360);
function makeCam(W, H, close) {
  const asp = W / H, fov = 46, dist = Math.max(4.5, 4.9 / asp) - close * 0.30;
  return { cam: [0.45 - close * 0.15, 2.50 - close * 0.50, 2.15 + dist], look: [0.30, 0.78 - close * 0.12, 2.15], fov, asp };
}
function proj(p, C) {
  const f = [C.look[0] - C.cam[0], C.look[1] - C.cam[1], C.look[2] - C.cam[2]]; const fl = Math.hypot(...f); f.forEach((v, i) => f[i] = v / fl);
  const up = [0, 1, 0]; let r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]; const rl = Math.hypot(...r); r = r.map(v => v / rl);
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = [p[0] - C.cam[0], p[1] - C.cam[1], p[2] - C.cam[2]];
  const x = d[0] * r[0] + d[1] * r[1] + d[2] * r[2], y = d[0] * u[0] + d[1] * u[1] + d[2] * u[2], z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
  const t = TAN(C.fov);
  return { x: 0.5 + 0.5 * x / (z * t * C.asp), y: 0.5 - 0.5 * y / (z * t), z };
}
const SIGN_SHIFT = -1.6;
for (const [W, H] of [[390, 844], [360, 640]]) {
  for (const close of [0, 1]) {
    const C = makeCam(W, H, close);
    const sR = proj([6.274 + SIGN_SHIFT, 3.55, -15.18], C), sL = proj([2.326 + SIGN_SHIFT, 3.55, -15.82], C);
    ok(W + '×' + H + ' close=' + close + ': ARCADE 간판 오른쪽 끝 ' + sR.x.toFixed(3) + ' < 0.97 (잘림 0) · 왼쪽 ' + sL.x.toFixed(3) + ' > 0.03', sR.x < 0.97 && sL.x > 0.03);
    const wL = proj([-8.6, 3, -30], C), cT = proj([-2.6, 7.5, -46], C);
    ok(W + '×' + H + ' close=' + close + ': 풍차 왼쪽 ' + wL.x.toFixed(3) + ' ≥ -0.06 · 먼 성 top y=' + cT.y.toFixed(3) + ' > 0.06 (하늘·구름 여유)', wL.x >= -0.06 && cT.y > 0.06);
    const hH = proj([-0.88, 1.5, 2.0], C), hF = proj([-0.88, 0.03, 2.0], C), hL = proj([-1.35, 0.8, 2.0], C);
    const heroPx = (hF.y - hH.y) * H;
    ok(W + '×' + H + ' close=' + close + ': 주인공 화면 안 (왼쪽 ' + hL.x.toFixed(3) + ' > 0.02 · 키 ' + heroPx.toFixed(0) + 'px ≥ ' + (0.15 * H).toFixed(0) + ') · 발끝 y=' + hF.y.toFixed(3) + ' < 0.62',
      hL.x > 0.02 && heroPx >= 0.15 * H && hF.y < 0.62);
    const pS = proj([2.45, 0.5, 1.1], C);
    ok(W + '×' + H + ' close=' + close + ': 펫 시작 위치(오른쪽 끝 ' + pS.x.toFixed(3) + ') 첫 컷부터 화면 안', pS.x < 0.995);
  }
  /* 2막(close=1) — 냠냠! 배불러~ 배지가 펫 얼굴(머리 top)을 덮지 않는다 */
  const C = makeCam(W, H, 1);
  const petHead = proj([0.95, 0.95, 2.0], C), petC = proj([0.95, 0.45, 2.0], C);
  const pop = proj([1.55, 1.68, 2.10], C);
  ok(W + '×' + H + ': 배지 중심 y=' + (pop.y * H).toFixed(0) + 'px + 34px < 펫 머리 top ' + (petHead.y * H).toFixed(0) + 'px · 배지 x=' + (pop.x * W).toFixed(0) + 'px > 펫 중심 ' + (petC.x * W).toFixed(0) + 'px',
    pop.y * H + 34 < petHead.y * H && pop.x * W > petC.x * W + 10);
}

console.log('\n============================================================');
console.log('v146 opening fullbleed test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  - ' + f)); process.exit(1); }
console.log('ALL PASS');
