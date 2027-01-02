/* v175 병렬 7 — 전 CSS text-stroke 뭉개짐 · 저대비 글씨 전수 완치 검증
   실행: node tests/v175-text-audit.test.js   (Node + jsdom · Playwright/Chromium/스크린샷 0)
   검증:
   A. 정적 스캔 — 31장 · 활성 -webkit-text-stroke 는 #openingScr 로고 레이어 2건만 · blur 0 · paint-order 잔재 0
   B. 44650 계약 — .v59-center b(이동 35) 흰 2px 외곽선 → 0 + 깔끔 그림자 + font-weight 800 (v134/v172)
   C. 플로팅/배너/HUD 그림자 통일 — 0 2px 6px rgba(0,0,0,.55) / 0 1px 2px rgba(0,0,0,.45) / 배너 2겹
   D. 저대비 완치 — 반투명 크림 α .68 이상 (AA ≥ 4.5:1) · 옛 저알파 잔재 0
   E. jsdom 캐스케이드 실측 — 게임 5종 HUD/플로팅에 실제로 이기는 stroke=0 · 깔끔 그림자
   F. 리포트 존재 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const CSS_FILES = fs.readdirSync(ROOT).filter((f) => f.endsWith('.css')).sort();
const allCss = CSS_FILES.map((f) => read(f)).join('\n');

/* 대비 계산 (WCAG) */
const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
const over = (fg, a, bg) => [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a)];

/* ================================================================ A) 정적 스캔 */
console.log('\n=== [A] 정적 스캔 — 37장(v178 intro·v180 rush-lwz·v181 slots 신규 각 1장 포함) · 활성 text-stroke · blur 0 · paint-order ===');
{
  ok('루트 CSS 37장 (v178 intro·v180 rush-lwz·v181 slots 신규 각 1장 포함)', CSS_FILES.length === 37, CSS_FILES.length);
  const tmp = path.join(os.tmpdir(), 'v175-text-audit-' + process.pid + '.json');
  execFileSync(process.execPath, [P('tools-fantasy3d/text-audit-v175.mjs'), '--json', tmp], { cwd: ROOT, stdio: 'pipe' });
  const scan = JSON.parse(fs.readFileSync(tmp, 'utf8'));
  try { fs.unlinkSync(tmp); } catch (e) { }

  ok('13,000+ 규칙 전수 파싱', scan.ruleCount >= 13000 && scan.files.length === 37, { rules: scan.ruleCount, files: scan.files.length });
  ok('활성 -webkit-text-stroke(>0) 는 정확히 2건 — #openingScr .pp-rim / .pp-wh (라틴 로고 외곽선 레이어)', scan.strokes.length === 2 && scan.strokes.every((s) => s.file === 'style-bundle-v134-143.css' && /#openingScr\s+\.pp-(rim|wh)\b/.test(s.selector)), scan.strokes.map((s) => s.selector));
  ok('로고 외 활성 text-stroke 0건 (한글·HUD·플로팅·배너 포함)', scan.strokes.filter((s) => !/pp-(rim|wh)/.test(s.selector)).length === 0);
  ok('≥ 2px 굵은 외곽선은 로고 9px/5.5px 뿐', scan.strokes.filter((s) => s.width >= 2 && !/pp-(rim|wh)/.test(s.selector)).length === 0, scan.strokes.map((s) => s.width));
  ok('backdrop-filter: blur( 0건 (스캐너 + 원문 재확인)', scan.blur === 0 && !/(?:^|[;{\s])(?:-webkit-)?backdrop-filter\s*:[^;}]*blur\(/i.test(allCss), { blur: scan.blur });
  const po = [];
  for (const f of CSS_FILES) {
    const s = read(f);
    const re = /paint-order\s*:\s*stroke\s+fill/gi; let m;
    while ((m = re.exec(s))) {
      const line = s.slice(0, m.index).split('\n').length;
      const lineTxt = s.split('\n')[line - 1].trim();
      if (/^\/\*|\*\//.test(lineTxt)) continue; /* 주석 제외 */
      po.push(f + ':' + line + ' ' + lineTxt);
    }
  }
  const poBad = po.filter((x) => !x.startsWith('style-bundle-v134-143.css') && !/res-stars .*svg path/.test(x));
  ok('paint-order: stroke fill 잔재 — 로고 레이어 2 + SVG 별 경로 1 만 (텍스트 0)', po.length === 3 && poBad.length === 0, po);
  /* 수정한 파일 중괄호 균형 (v153 스킨은 이번 판 무접촉 · 기존 파일) */
  const edited = ['arcade-play.css', 'style-bundle-core.css', 'style-bundle-v134-143.css', 'style-bundle-v144-148.css', 'style-bundle-v167-171.css', 'style-bundle-v54-125.css', 'style-bundle-v98-109.css', 'style-v144-aqua-traits.css', 'style-v172-cream-sweep.css', 'style-v172-light-sweep.css', 'style-v172-minigame-ui.css', 'style-v96.css'];
  const unbal = edited.filter((f) => { const s = read(f); return (s.match(/{/g) || []).length !== (s.match(/}/g) || []).length; });
  ok('손댄 CSS 12장 중괄호 균형', unbal.length === 0, unbal);
}

/* ================================================================ B) 44650 계약 */
console.log('\n=== [B] 44650 계약 — 이동 35 (.v59-center b) ===');
function blockOf(css, selectorRe) {
  const m = selectorRe.exec(css); if (!m) return '';
  const i = css.indexOf('{', m.index); const j = css.indexOf('}', i);
  return css.slice(i + 1, j);
}
{
  const v134 = read('style-bundle-v134-143.css');
  const b1 = blockOf(v134, /html body #arcadePlay\.v59 #v59Hud#v59Hud:is\(\[data-game="match3"\],\[data-game="survival"\],\[data-game="rush"\],\[data-game="tileking"\]\) \.v59-center b \{/);
  ok('v134 .v59-center b — 흰 2px 외곽선 제거(0) + paint-order normal + 깔끔 그림자', /-webkit-text-stroke:\s*0\s*!important/.test(b1) && /paint-order:\s*normal\s*!important/.test(b1) && /text-shadow:\s*0 1px 2px rgba\(0,0,0,\.45\)\s*!important/.test(b1), b1.trim().slice(0, 220));
  ok('v134 .v59-center b — 흰 글씨 그림자(255,255,255) 잔재 0', !/255,\s*255,\s*255/.test(b1));
  ok('v134 .v59-center b — 외곽선 2px rgba(255,255,255,.95) 규칙 소멸', v134.indexOf('2px rgba(255, 255, 255, .95)') < 0);

  const v172 = read('style-v172-minigame-ui.css');
  const b2 = blockOf(v172, /html body:not\(#v170ga\):not\(#v170gb\):not\(#v170gc\) #arcadePlay\.v59#arcadePlay\.v59 #v59Hud#v59Hud\[data-game="match3"\] \.v59-center b \{/);
  ok('v172 match3 .v59-center b — 다크 슬레이트 + 크림 + stroke 0 + paint-order normal + fw 800 + 0 1px 2px rgba(0,0,0,.45)', /background-color:\s*var\(--v172m-chip\)\s*!important/.test(b2) && /color:\s*var\(--v172m-cream\)\s*!important/.test(b2) && /-webkit-text-stroke:\s*0\s*!important/.test(b2) && /paint-order:\s*normal\s*!important/.test(b2) && /font-weight:\s*800\s*!important/.test(b2) && /text-shadow:\s*0 1px 2px rgba\(0,\s*0,\s*0,\s*\.45\)\s*!important/.test(b2), b2.trim().slice(0, 260));

  const b3 = blockOf(v172, /html body:not\(#v170ga\):not\(#v170gb\):not\(#v170gc\) #arcadePlay\.v59#arcadePlay\.v59 #v59Hud#v59Hud:is\(\[data-game="rush"\],\[data-game="match3"\],\[data-game="tileking"\],\[data-game="survival"\]\) \.v59-center b \{/);
  ok('v172 4게임 공통 .v59-center b — stroke 0 + fw 800 + 0 2px 6px rgba(0,0,0,.55) (밝은 3D 배경 위)', /-webkit-text-stroke:\s*0\s*!important/.test(b3) && /font-weight:\s*800\s*!important/.test(b3) && /text-shadow:\s*0 2px 6px rgba\(0,\s*0,\s*0,\s*\.55\)\s*!important/.test(b3), b3.trim().slice(0, 240));
  ok('v172 4게임 공통 .v59-center span — stroke 0 + 0 1px 2px rgba(0,0,0,.45)', /-webkit-text-stroke:\s*0\s*!important/.test(blockOf(v172, /\.v59-center span \{\n  color: #F3E7C9/)) && /0 1px 2px rgba\(0,\s*0,\s*0,\s*\.45\)/.test(blockOf(v172, /\.v59-center span \{\n  color: #F3E7C9/)));

  const v54 = read('style-bundle-v54-125.css');
  const t = blockOf(v54, /html body #arcadePlay\.v59 #v59Hud\[data-game="tileking"\] \.v59-center b \{/);
  ok('타일킹 .v59-center b — .5px stroke → 0 + 0 1px 2px rgba(0,0,0,.45)', /-webkit-text-stroke:\s*0\s*!important/.test(t) && /text-shadow:\s*0 1px 2px rgba\(0,0,0,\.45\)/.test(t), t.trim().slice(0, 180));
}

/* ================================================================ C) 그림자 통일 */
console.log('\n=== [C] 플로팅·배너·HUD 깔끔 그림자 통일 ===');
{
  const cnt = (re) => (allCss.match(re) || []).length;
  ok('3D 플로팅 숫자 그림자 0 2px 6px rgba(0,0,0,.55) 25곳 이상', cnt(/0 2px 6px rgba\(0,0,0,\.55\)/g) >= 25, cnt(/0 2px 6px rgba\(0,0,0,\.55\)/g));
  ok('HUD 캡슐 그림자 0 1px 2px rgba(0,0,0,.45) 14곳 이상', cnt(/0 1px 2px rgba\(0,0,0,\.45\)/g) >= 14, cnt(/0 1px 2px rgba\(0,0,0,\.45\)/g));
  ok('배너/타이틀 2겹 그림자 20곳 이상', cnt(/0 2px 0 rgba\(15,23,38,\.85\), 0 4px 14px rgba\(0,0,0,\.55\)/g) >= 20, cnt(/0 2px 0 rgba\(15,23,38,\.85\), 0 4px 14px rgba\(0,0,0,\.55\)/g));
  ok('style-v96 * { paint-order: normal; } · 공용 paint-order 정리', read('style-v96.css').includes('* { paint-order: normal; }') && !/paint-order:\s*stroke fill/.test(read('style-v96.css')));
  const core = read('style-bundle-core.css');
  ok('플로팅 .float3d(5px) 코믹 잉크 외곽선 → 0 !important + 깔끔 그림자', /\.float3d\{ font-family:'Jalnan','Lilita One','Jua',sans-serif !important; font-weight:900 !important; font-size:24px !important;[^}]*-webkit-text-stroke:\s*0 !important; paint-order: normal; text-shadow: 0 2px 6px rgba\(0,0,0,\.55\) !important/.test(core));
  ok('플로팅 .afx-float · #arcadeFloatLayer span · .float3d 모두 활성 stroke 0', !/\.afx-float\{[^}]*-webkit-text-stroke:\s*[1-9]/.test(core) && !/#arcadeFloatLayer span\{[^}]*-webkit-text-stroke:\s*[1-9]/.test(core) && !/\.float3d\{[^}]*-webkit-text-stroke:\s*[1-9]/.test(core));
  ok('.m3-banner / .mk-banner / .v96-banner 스트로크 0', !/\.m3-banner\{[^}]*-webkit-text-stroke:\s*[1-9]/.test(allCss) && !/\.mk-banner\{[^}]*-webkit-text-stroke:\s*[1-9]/.test(allCss) && !/\.v96-banner\s*\{[^}]*-webkit-text-stroke:\s*[1-9]/.test(allCss));
}

/* ================================================================ D) 저대비 완치 */
console.log('\n=== [D] 저대비 — 반투명 크림 α .68↑ (AA ≥ 4.5:1) ===');
{
  const sweep = ['style-bundle-v167-171.css', 'style-v172-cream-sweep.css', 'style-v172-light-sweep.css', 'style-v172-minigame-ui.css'];
  const lowRe = /rgba\(245, 236, 214, \.(?:[0-5][0-9]|6[0-7])\)/g;
  const left = [];
  for (const f of sweep) { const m = read(f).match(lowRe); if (m) left.push(f + ' ' + m.slice(0, 3).join(',')); }
  ok('크림 반투명 .42~.52 잔재 0 (4장 스윕)', left.length === 0, left);
  ok('--v170g-cream-faint / --v170a-cream-faint = .68', read('style-bundle-v167-171.css').includes('--v170g-cream-faint: rgba(245, 236, 214, .68)') && read('style-bundle-v167-171.css').includes('--v170a-cream-faint: rgba(245, 236, 214, .68)'));
  /* α .68 크림 on 다크 슬레이트 rgba(46,58,80,.90) → 4.5:1 이상 */
  const slate = over([46, 58, 80], 0.90, [15, 23, 38]);
  const fg = over([245, 236, 214], 0.68, slate);
  ok('α .68 크림 on 다크 슬레이트 대비 ≥ 4.5:1', contrast(fg, slate) >= 4.5, +contrast(fg, slate).toFixed(2));
  const fgOld = over([245, 236, 214], 0.46, slate);
  ok('(기준선) α .46 은 AA 미달 — 수정 근거', contrast(fgOld, slate) < 4.5, +contrast(fgOld, slate).toFixed(2));
  /* 옛 저알파 규칙이 실제로 .68 로 바뀌었는지 표본 */
  const v167 = read('style-bundle-v167-171.css');
  ok('v167 비활성 버튼 글씨 .68 (예: .v96-buy[disabled] / .vpr-rew button[disabled])', (v167.match(/color: rgba\(245, 236, 214, \.68\) !important/g) || []).length >= 15, (v167.match(/color: rgba\(245, 236, 214, \.68\) !important/g) || []).length);
}

/* ================================================================ E) jsdom 캐스케이드 실측 */
console.log('\n=== [E] jsdom 캐스케이드 실측 — 게임 5종 HUD/플로팅 ===');
{
  const out = execFileSync(process.execPath, [P('tools-fantasy3d/css-cascade-probe-v175.mjs')], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 8 * 1024 * 1024 }).toString();
  const probe = JSON.parse(out);
  const ZERO = (s) => typeof s === 'string' && /^0(\s|$|!)/.test(s.trim());
  for (const g of ['match3', 'rush', 'survival', 'tileking', 'aqua']) {
    const p = probe[g];
    ok(g + ' — .v59-center b / b.low / span stroke 0', ZERO(p['center b'].stroke) && ZERO(p['center b.low'].stroke) && ZERO(p['center span'].stroke), [p['center b'].stroke, p['center b.low'].stroke, p['center span'].stroke]);
  }
  ok('match3 — 이동 35: stroke 0 · fw 800 · 그림자 0 1px 2px rgba(0, 0, 0, .45)', ZERO(probe.match3['center b'].stroke) && probe.match3['center b'].fw === '800' && /0 1px 2px rgba\(0, 0, 0, \.45\)/.test(probe.match3['center b'].shadow || ''), probe.match3['center b']);
  ok('rush/survival/tileking — .v59-center b: stroke 0 · fw 800 · 0 2px 6px rgba(0, 0, 0, .55)', ['rush', 'survival', 'tileking'].every((g) => ZERO(probe[g]['center b'].stroke) && probe[g]['center b'].fw === '800' && /0 2px 6px rgba\(0, 0, 0, \.55\)/.test(probe[g]['center b'].shadow || '')), ['rush', 'survival', 'tileking'].map((g) => probe[g]['center b'].shadow));
  ok('5게임 공통 — .float3d.crit: stroke 0 · 그림자 0 2px 6px rgba(0,0,0,.55)', ['match3', 'rush', 'survival', 'tileking', 'aqua'].every((g) => ZERO(probe[g]['float3d crit'].stroke) && (probe[g]['float3d crit'].shadow || '').includes('0 2px 6px rgba(0,0,0,.55)')), probe.match3['float3d crit']);
  ok('타일킹·서바이벌·러시 center b 색 = #FFF7E4 (선명한 단색)', ['rush', 'survival', 'tileking'].every((g) => probe[g]['center b'].color === '#FFF7E4'));
  ok('match3 center b 색 = var(--v172m-cream) · 배경 var(--v172m-chip) (다크 슬레이트)', probe.match3['center b'].color === 'var(--v172m-cream)' && probe.match3['center b'].bg === 'var(--v172m-chip)');
}

/* ================================================================ F) 리포트 */
console.log('\n=== [F] 감사 리포트 ===');
{
  ok('docs/TEXT-CONTRAST-AUDIT-V175.md 존재 (44650 원인·전→후·건수)', fs.existsSync(P('docs/TEXT-CONTRAST-AUDIT-V175.md')) && read('docs/TEXT-CONTRAST-AUDIT-V175.md').includes('44650') && read('docs/TEXT-CONTRAST-AUDIT-V175.md').includes('이동 35'));
  ok('tools-fantasy3d 감사 도구 4종 존재', ['text-audit-v175.mjs', 'text-stroke-fix-v175.mjs', 'css-cascade-probe-v175.mjs', 'contrast-full-scan-v175.mjs'].every((f) => fs.existsSync(P('tools-fantasy3d/' + f))));
}

console.log(`\nRESULT  PASS ${PASS}  FAIL ${FAIL}`);
if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
