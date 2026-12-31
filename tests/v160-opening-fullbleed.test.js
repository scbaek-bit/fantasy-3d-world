#!/usr/bin/env node
'use strict';
/* ============================================================================
   v160 병렬 3 (#44160) — 오프닝(건너뛰기 ▶) 사방 연한 테두리 완벽 제거 · 100vw×100dvh 풀블리드
   실기기 44160: 오프닝 화면 사방(상/하/좌/우)에 웜크림(#F5EFE4) 테두리가 보였다.
   원인 ① js/petland-v143-opening.js — 「팡!」 스쿼시 애니메이션을 delay + fill:'both' 로 걸어
          delay 구간(0~2.2s)에 0% 키프레임 scale(0.97) 이 먼저 적용 → 팬 애니메이션을 덮고
          오프닝 내내 #scene 이 97%(390×844 기준 좌우 5.85px · 상하 12.66px)로 축소돼
          html/body 배경(#F5EFE4)이 사방에 드러났다.
   원인 ② 같은 스쿼시 0% scale(0.97) / 꼬리 오버슈트(scale<1) · 팬 peak `scale(1.18) translateX(-8%)`
          는 scale 이 중심 기준이라 오른쪽 끝이 W/2 + s·(W/2 − pW) = 0.4956W < W (1.2~1.7px 틈).
   수정 ① 스쿼시는 setTimeout(TL.IMPACT0) 으로 임팩트 시점에 시작(뒤쪽 fill 0) · keyframe scale ≥ 1.0
          (1.0 → 1.045 → 1.0 · 오버슈트 없는 cubic-bezier(.2,.8,.3,1))
   수정 ② 팬 keyframe 1.06×(−2%) → 1.20×(−7%) → 1.00×(0%) — 전 구간 s·(0.5−p) ≥ 0.5
   수정 ③ style-v146-opening.css — 오프닝 컨테이너(#openingScr)/#scene 캔버스 fixed·inset 0·
          100vw×(100vh→100svh→100dvh)·margin/padding/border/radius/box-shadow 0 이중 안전망
   정적(파일) + 기하(커버리지) 테스트. 브라우저 불필요.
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
const OPEN = read('js/petland-v143-opening.js');
/* 주석을 뺸 실행 코드만으로 정적 검사 (주석의 "scale(0.97)" 원인 기록은 허용) */
const OPEN_CODE = OPEN.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const CSS146 = read('style-v146-opening.css');
const CSS143 = read('style-v143-opening.css');
const CORE = read('js/petland-v96-core.js');

console.log('\n=== [A] 파일 · 문법 · 불변 ===');
{
  let okc = true, err = '';
  try { CHILD.execFileSync(process.execPath, ['--check', path.join(ROOT, 'js/petland-v143-opening.js')], { stdio: 'pipe' }); } catch (e) { okc = false; err = String(e.stderr || e).slice(0, 140); }
  ok('node --check js/petland-v143-opening.js', okc, okc ? undefined : err);
}
ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', CORE.includes("D.SAVE_KEY = 'cube-pet-land-v37-save'") && CORE.includes('D.SAVE_VERSION = 37'));
ok('index.html: style-v146-opening.css 링크 1회 · head 안 그대로', (HTML.match(/style-v146-opening\.css/g) || []).length === 1 && HTML.indexOf('style-v146-opening.css') < HTML.indexOf('</head>'));

console.log('\n=== [B] 원인 ① — 팬을 덮던 delay+fill:both 스쿼시(scale 0.97) 제거 ===');
ok('JS: #scene 스쿼시에 scale(0.97) 없음 (scale < 1 금지)', !OPEN_CODE.includes('scale(0.97)') && !OPEN_CODE.includes('scale(.97)'));
ok('JS: 스쿼시 애니메이션에 delay: TL.IMPACT0 · fill: both 없음 (setTimeout 으로 시작)', !/anim\(scene,[\s\S]{0,400}?delay:\s*TL\.IMPACT0/.test(OPEN_CODE) && OPEN_CODE.includes('}, TL.IMPACT0));'));
ok('JS: 스쿼시는 setTimeout(TL.IMPACT0) 안에서 playing 가드 후 scale(1.0) → 1.045 → 1.0', /timers\.push\(setTimeout\(function\(\)\{\s*if \(!playing\) return;\s*anim\(scene, \[\s*\{ transform: 'scale\(1\.0\)', offset: 0 \},\s*\{ transform: 'scale\(1\.045\)', offset: \.55 \},\s*\{ transform: 'scale\(1\.0\)', offset: 1 \}\s*\], \{ duration: TL\.IMPACT1 - TL\.IMPACT0, easing: 'cubic-bezier\(\.2,\.8,\.3,1\)' \}\);\s*\}, TL\.IMPACT0\)\);/.test(OPEN_CODE));
ok('JS: #scene 애니메이션 easing 오버슈트 없음 (cubic-bezier(.2,1.4,.4,1) 미사용)', !/anim\(scene,[\s\S]{0,400}?cubic-bezier\(\.2,1\.4,\.4,1\)/.test(OPEN_CODE));
ok('JS: #scene 에 걸리는 모든 transform 키프레임 scale ≥ 1.0', (() => {
  const m = OPEN_CODE.match(/anim\(scene,\s*\[([\s\S]*?)\],\s*\{/g) || [];
  if (m.length < 2) return false;
  const scales = [];
  m.forEach(b => { (b.match(/scale\(([\d.]+)\)/g) || []).forEach(s => scales.push(parseFloat(/scale\(([\d.]+)\)/.exec(s)[1]))); });
  return scales.length >= 6 && scales.every(v => v >= 1.0);
})());
ok('JS: 타임라인 상수 유지 (IMPACT0: 2200 · IMPACT1: 2450 · END: 5400)', OPEN_CODE.includes('IMPACT0: 2200, IMPACT1: 2450') && OPEN_CODE.includes('END: 5400'));
ok('JS: v160 주석 — #44160 사방 테두리 원인 기록', OPEN.includes('#44160') && OPEN.includes('scale(0.97)') && OPEN.includes("fill:'both'"));

console.log('\n=== [C] 원인 ② — 팬 keyframe 커버리지 (1.06×−2% → 1.20×−7% → 1.00×0%) ===');
ok('JS: 팬 keyframe = scale(1.06) translateX(-2%) → scale(1.20) translateX(-7%) → scale(1.00) translateX(0%)',
  OPEN_CODE.includes("{ transform: 'scale(1.06) translateX(-2%)', offset: 0 }") && OPEN_CODE.includes("{ transform: 'scale(1.20) translateX(-7%)', offset: TL.PAN0 / TL.IMPACT0 }") && OPEN_CODE.includes("{ transform: 'scale(1.00) translateX(0%)', offset: 1 }"));
ok('JS: 기존 peak scale(1.18) translateX(-8%) 삭제', !OPEN_CODE.includes('scale(1.18) translateX(-8%)'));
/* 해석적 커버리지: transform: scale(s) translateX(-p%) (transform-origin 50% 50%) →
   왼쪽 끝 = W/2 + s(-W/2 - pW) ≤ 0 (항상), 오른쪽 끝 = W/2 + s(W/2 - pW) ≥ W ⇔ s(0.5 − p) ≥ 0.5.
   두 키프레임 사이는 s·p·offset 모두 선형 보간(WAAPI 기본)이라고 보고 0.001 간격으로 전 구간 검사. */
function coverage(W, keys) {
  let worstAt = null, minSP = 1e9;
  for (let i = 0; i < keys.length - 1; i++) {
    const [s0, p0] = keys[i], [s1, p1] = keys[i + 1];
    for (let k = 0; k <= 1000; k++) {
      const u = k / 1000;
      const s = s0 + (s1 - s0) * u, p = p0 + (p1 - p0) * u;
      const right = W / 2 + s * (W / 2 - p * W);
      const left = W / 2 + s * (-W / 2 - p * W);
      const g = Math.max(left, W - right);          /* > 0 이면 캔버스 밖 빈틈 */
      if (worstAt === null || g > worstAt.g) worstAt = { g, s: +s.toFixed(4), p: +p.toFixed(4) };
      minSP = Math.min(minSP, s * (0.5 - p));
    }
  }
  return { minMargin: minSP - 0.5, worstAt };
}
const PAN = [[1.06, 0.02, 0], [1.20, 0.07, 0.45 / 2.2], [1.00, 0.00, 1]];
for (const [W, H] of [[390, 844], [412, 915], [360, 640], [844, 390]]) {
  const c = coverage(W, PAN);
  ok(W + '×' + H + ': 팬 전 구간 s(0.5−p) ≥ 0.5 (최소 여유 ' + c.minMargin.toFixed(4) + ' · ' + (c.minMargin * W).toFixed(2) + 'px) — 사방 0px 틈 0', c.minMargin >= -1e-9 && c.worstAt.g <= 1e-9, c.worstAt);
}
const oldC = coverage(360, [[1.06, 0.02, 0], [1.18, 0.08, 0.45 / 2.2], [1.00, 0.00, 1]]);
ok('회귀 증명: 기존 peak(1.18×−8%) 는 360px 에서 오른쪽 ' + (-oldC.minMargin * 360).toFixed(2) + 'px 틈 (음수 여유)', oldC.minMargin < 0);

console.log('\n=== [D] CSS 이중 안전망 — 오프닝 컨테이너 · #scene 100vw×100dvh 풀블리드 ===');
const SCENE_CSS = (CSS146.match(/html body #scene\{[\s\S]*?\}/) || [''])[0];
ok('css: html body #scene 존재', SCENE_CSS.length > 0);
ok('css: #scene position: fixed !important · inset: 0 !important', /position:\s*fixed !important;/.test(SCENE_CSS) && /inset:\s*0 !important;/.test(SCENE_CSS));
ok('css: #scene width: 100vw !important', /width:\s*100vw !important;/.test(SCENE_CSS));
ok('css: #scene height 100vh → 100svh → 100dvh 폴백', /height:\s*100vh !important;\s*height:\s*100svh !important;\s*height:\s*100dvh !important;/.test(SCENE_CSS));
ok('css: #scene margin 0 · padding 0 · border 0 · border-radius 0 · box-shadow none', /margin:\s*0 !important;/.test(SCENE_CSS) && /padding:\s*0 !important;/.test(SCENE_CSS) && /border:\s*0 !important;/.test(SCENE_CSS) && /border-radius:\s*0 !important;/.test(SCENE_CSS) && /box-shadow:\s*none !important;/.test(SCENE_CSS));
ok('css: #scene max-width/height none · outline 0', /max-width:\s*none !important;\s*max-height:\s*none !important;/.test(SCENE_CSS) && /outline:\s*0 !important;/.test(SCENE_CSS));
const OV_CSS = (CSS146.match(/html body #titleScr #openingScr\{[\s\S]*?\}/) || [''])[0];
ok('css: 오프닝 컨테이너 #titleScr #openingScr absolute inset 0 · 100%×100% · 여백/테두리/그림자 0',
  /position:\s*absolute !important; inset:\s*0 !important;/.test(OV_CSS) && /width:\s*100% !important; height:\s*100% !important;/.test(OV_CSS) && /margin:\s*0 !important; padding:\s*0 !important; border:\s*0 !important; border-radius:\s*0 !important;/.test(OV_CSS) && /box-shadow:\s*none !important;/.test(OV_CSS));
ok('css: cutting #scene 풀블리드 유지 + 여백/테두리/그림자 0 (v146 테스트 정합)',
  /html body\.cutting #scene\{[\s\S]*?width:\s*100vw !important;[\s\S]*?height:\s*100svh !important; height:\s*100dvh !important;[\s\S]*?margin:\s*0 !important; padding:\s*0 !important; border:\s*0 !important; border-radius:\s*0 !important;[\s\S]*?box-shadow:\s*none !important;/.test(CSS146));
ok('css: v143 오프닝 오버레이 전체 화면 (position absolute inset 0 · padding 없음)', /#openingScr\{\s*position:\s*absolute;\s*inset:\s*0;/.test(CSS143));
ok('css: v148 웜크림 기본 바탕(#F5EFE4)은 유지 (로딩·타이틀 전환 배경 불변)', read('style-v148-title-returning.css').includes('background-color: #F5EFE4 !important;'));

console.log('\n============================================================');
console.log('v160 opening fullbleed test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  - ' + f)); process.exit(1); }
console.log('ALL PASS');
