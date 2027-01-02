/* v183 병렬 3 — #44722 "숫자 뜨는것도 가독성 떨어지고 ㅠㅠ / 무슨 옛날 게임 느낌"
   플로팅 데미지 숫자 원신식 리디자인 검증
   실행: node tests/v183-dmg-num.test.js   (Node + jsdom + CSS 캐스케이드 해석 · Playwright/Chromium/스샷 0)
   [0] 문법 — 수정 JS 6 + 신규 테스트 1
   [1] 소스 계약 — ★/⭐ 제거 · 렌더러 등급 분류 · 부채꼴 분산 · 상한 18 · DOM 풀 · GPU 합성 속성만
   [2] CSS — 원신식 위계(화이트/골드/코랄/에메랄드) · 4방향 1.5px 외곽 + 하단 그림자 · 굵기 900 · tabular-nums · stroke 0 · 대비 ≥ 4.5:1
   [3] jsdom 실동작 — floatTextWorld 등급 클래스 · 별표 방어 제거 · 분산 표 · 상한/풀 · 스케일 팝 0.7→1.25→1.0 · 포물선 감속 · 페이드 아웃
   [4] CSS 캐스케이드 실측 — 필드 모드에서 실제로 이기는 규칙(색·크기·굵기·그림자·stroke)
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
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t); }

const LEGACY = read('js/bundle-v92-153-legacy.js');
const MINI = read('js/bundle-minigames-v92-151.js');
const HERO = read('js/petland-hero.js');
const SYS = read('js/bundle-v105-168-systems.js');
const FX = read('js/bundle-v134-163-fx.js');
const ARCADE = read('js/petland-arcade.js');
const V134 = read('style-bundle-v134-143.css');
const CSS_FILES = fs.readdirSync(ROOT).filter((f) => f.endsWith('.css')).sort();

/* ================================================================ [0] 문법 */
section('[0] 문법 — 수정 6 + 신규 1');
{
  for (const f of ['js/bundle-v92-153-legacy.js', 'js/bundle-minigames-v92-151.js', 'js/petland-hero.js', 'js/bundle-v105-168-systems.js', 'js/bundle-v134-163-fx.js', 'js/petland-arcade.js']) {
    let okc = true, msg = '';
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { okc = false; msg = String(e && e.stderr || e).slice(0, 160); }
    ok('node --check ' + f, okc, msg);
  }
}

/* ================================================================ [1] 소스 계약 */
section('[1] 소스 계약 — ★ 제거 · 등급 분류 · 부채꼴 · 상한/풀 · GPU 속성');
{
  const floatCallRe = /(?:floatAt|floatTxt|_heroFloat|floatTextWorld)\([^\n]*[★⭐]/g;
  const starSites = ['js/bundle-minigames-v92-151.js', 'js/petland-hero.js', 'js/bundle-v105-168-systems.js', 'js/bundle-v134-163-fx.js', 'js/petland-arcade.js', 'js/bundle-v92-153-legacy.js']
    .filter((f) => floatCallRe.test(read(f)));
  ok('플로팅 호출부에 ★/⭐ 잔존 0 (hitMob·raidHit·스킬명·생존 데미지·히어로)', starSites.length === 0, starSites);

  ok('hitMob — floatAt(String(dmg) … crit 플래그)', /floatAt\(String\(dmg\), M\.x, 1\.75, M\.z, crit \? '#FFE066' : '#FFFFFF', crit, crit\)/.test(MINI));
  ok('raidHit — floatAt(String(dmg) … crit 플래그)', /floatAt\(String\(dmg\), E\.x, 3\.5, E\.z, crit \? '#FFE066' : '#FFFFFF', crit, crit\)/.test(MINI));
  ok('히어로 일반/피니셔 — _heroFloat(String(dmg) … { crit: finisher, dur }', /_heroFloat\(String\(dmg\), finisher \? '#FFE066' : '#FFFFFF', \{ crit: finisher, dur: finisher \? 0\.9 : 0\.6 \}\)/.test(HERO));
  ok('_heroFloat — opt 전달(3번째 인자)', /function _heroFloat\(text, col, opt\)\{[\s\S]{0,220}W\.field\.cam, opt\)/.test(HERO));
  ok('필드 스킬명 — ★ 제거 + big/dur', HERO.indexOf("_heroFloat(g.skill+'!','#ffe033',{ big: true, dur: 1.0 })") >= 0 && HERO.indexOf("_heroFloat(g.skill + '!', '#ffe033', { big: true, dur: 1.0 })") >= 0);
  ok('네이티브 필드 스킬명 — ★ 제거', /UI\.floatTextWorld\(sk\.ko \+ '!', p\.x, 2\.2, p\.z, '#ffe033', Fd\.cam, \{ big: true, dur: 1\.0 \}\)/.test(SYS) && !/floatTextWorld\('★/.test(SYS));
  ok('던전 스킬명 2곳 — ★ 제거', (FX.match(/floatTxt\(def\.ko \+ '!', p\.x, 2\.2, p\.z, '#ffe033', true\)/g) || []).length === 2 && !/floatTxt\('★/.test(FX));
  ok('생존(서바이벌) 데미지 — ★ 제거 + crit 플래그', /D\.UI\.floatTextWorld\(String\(Math\.round\(dmg\)\),[^\n]*\{ dur: crit \? 0\.9 : 0\.55, big: crit, crit: crit \}/.test(ARCADE) && !/floatTextWorld\(\(crit \? '★'/.test(ARCADE));

  ok('렌더러 — ★/⭐ 방어 제거 정규식', /const FLOAT_STAR_RE = \/\^\[\\s\]\*\[★⭐\]\[\\s\]\*\//.test(LEGACY) && /label\.replace\(\/\[★⭐\]\\s\*\/g, ''\)/.test(LEGACY));
  ok('렌더러 — 등급 클래스 dmg / crit / hurt / heal / skill', /dmg \? ' dmg' : ''/.test(LEGACY) && /s0 === '\+' \? 'heal' : 'hurt'/.test(LEGACY) && /else if \(opt\.crit\) tier = ' crit';/.test(LEGACY) && /opt\.big && \/!\$\/\.test\(label\)\) tier = ' skill'/.test(LEGACY));
  ok('렌더러 — 부채꼴 분산 표(좌우 ±14~38px · 높이 스태거)', /const FLOAT_SPREAD = \[\[0, 0\], \[24, -10\], \[-24, -10\], \[38, -24\], \[-38, -24\], \[14, -38\], \[-14, -38\]\];/.test(LEGACY));
  ok('렌더러 — 동시 활성 상한 18 ≤ 16~20 · DOM 풀(_floatPool)', /const FLOAT_MAX = 18;/.test(LEGACY) && /UI\._floatPool = \[\];/.test(LEGACY) && /UI\._floatPool\.pop\(\)/.test(LEGACY) && /UI\._floatPool\.push\(f\.el\)/.test(LEGACY));
  ok('렌더러 — 스케일 팝 0.7 → 1.25 → 1.0 (crit 0.68 → 1.30 → 1.0)', /const lo = f\.crit \? 0\.68 : 0\.72, hi = f\.crit \? 1\.30 : 1\.24;/.test(LEGACY) && /if \(tf < 0\.07\)/.test(LEGACY) && /if \(tf < 0\.18\)/.test(LEGACY));
  ok('렌더러 — 포물선 감속 상승 1-(1-u)²', /const _ay = \(f\.crit \? 64 : 46\) \* \(2 \* u - u \* u\);/.test(LEGACY));
  ok('렌더러 — 스무스 페이드 아웃(마지막 ≤ 0.30s)', /const k = Math\.max\(0, _outT \/ _foDur\); _fo = Math\.min\(_fo, k \* k \* \(3 - 2 \* k\)\);/.test(LEGACY));

  /* GPU 합성 속성만 — 플로팅 구간에 top/left/filter 쓰기 0 */
  const a = LEGACY.indexOf('/* ====================================================================== 2) 월드 플로팅 텍스트');
  const b = LEGACY.indexOf('/* ====================================================================== 3) 모달/화면 열기');
  const SEC = LEGACY.slice(a, b);
  ok('플로팅 구간 — style.top / style.left / style.filter 쓰기 0', a > 0 && b > a && !/style\.top\s*=/.test(SEC) && !/style\.left\s*=/.test(SEC) && !/style\.filter\s*=/.test(SEC));
  ok('플로팅 구간 — transform/opacity 만 매 프레임 갱신', /f\.el\.style\.transform = 'translate\(-50%,-50%\) translate\('/.test(SEC) && /f\.el\.style\.opacity = \(v\.z < 1 \? _fo : 0\)\.toFixed\(2\);/.test(SEC));
  ok('렌더러 — 엘 재사용 시 인라인 스타일 초기화', /el\.style\.cssText = '';/.test(SEC));
}

/* ================================================================ [2] CSS 정적 */
section('[2] CSS — 원신식 위계 · 4방향 외곽 · 대비');
{
  const blockOf = (css, re) => { const m = re.exec(css); if (!m) return ''; const i = css.indexOf('{', m.index); const j = css.indexOf('}', i); return css.slice(i + 1, j); };
  const base = blockOf(V134, /html body:not\(#v91\) #emoteLayer \.float3d, html body:not\(#v91\) \.float3d \{/);
  const dmg = blockOf(V134, /html body:not\(#v91\) #emoteLayer \.float3d\.dmg, html body:not\(#v91\) \.float3d\.dmg \{/);
  const crit = blockOf(V134, /html body:not\(#v91\) #emoteLayer \.float3d\.crit, html body:not\(#v91\) \.float3d\.crit \{/);
  const skill = blockOf(V134, /html body:not\(#v91\) #emoteLayer \.float3d\.skill, html body:not\(#v91\) \.float3d\.skill \{/);
  const heal = blockOf(V134, /html body:not\(#v91\) #emoteLayer \.float3d\.heal, html body:not\(#v91\) \.float3d\.heal \{/);
  const hurt = blockOf(V134, /html body:not\(#v91\) #emoteLayer \.float3d\.hurt, html body:not\(#v91\) \.float3d\.hurt \{/);
  ok('기본 .float3d — 굵기 900 · tabular-nums · line-height 1 · stroke 0', /font-weight:\s*900\s*!important/.test(base) && /font-variant-numeric:\s*tabular-nums\s*!important/.test(base) && /line-height:\s*1\s*!important/.test(base) && /-webkit-text-stroke:\s*0\s*!important/.test(base));
  ok('일반 타격 .dmg — 20px · #FFFFFF · 4방향 #1E293B(1.5px) + 하단 그림자', /font-size:\s*20px\s*!important/.test(dmg) && /color:\s*#FFFFFF\s*!important/.test(dmg) && /-1\.5px 0 0 #1E293B, 1\.5px 0 0 #1E293B, 0 -1\.5px 0 #1E293B, 0 1\.5px 0 #1E293B, 0 2px 6px rgba\(0,0,0,\.55\)/.test(dmg));
  ok('치명타 .crit — 26px(1.30×) · #FFE066 · #3B1F0A 외곽 · stroke 0', /font-size:\s*26px\s*!important/.test(crit) && /color:\s*#FFE066\s*!important/.test(crit) && /-1\.5px 0 0 #3B1F0A, 1\.5px 0 0 #3B1F0A, 0 -1\.5px 0 #3B1F0A, 0 1\.5px 0 #3B1F0A, 0 2px 6px rgba\(0,0,0,\.55\)/.test(crit) && /-webkit-text-stroke:\s*0\s*!important/.test(crit));
  ok('치명타/일반 배율 1.30× (1.22~1.30 범위)', 26 / 20 >= 1.22 && 26 / 20 <= 1.3001, 26 / 20);
  ok('스킬명 .skill — 24px · #FFE066 · #3B1F0A', /font-size:\s*24px\s*!important/.test(skill) && /color:\s*#FFE066\s*!important/.test(skill) && /#3B1F0A/.test(skill));
  ok('회복 .heal — #4ADE80 · #0E3B22 외곽', /color:\s*#4ADE80\s*!important/.test(heal) && /#0E3B22/.test(heal));
  ok('피격 .hurt — #FB7185 · #3A0D1A 외곽', /color:\s*#FB7185\s*!important/.test(hurt) && /#3A0D1A/.test(hurt));
  ok('v183 블록 — filter/drop-shadow 0 · stroke 0 유지', !/filter\s*:/.test(dmg + crit + skill + heal + hurt + base) && !/-webkit-text-stroke:\s*[1-9]/.test(dmg + crit + skill + heal + hurt + base));

  /* 전 CSS — .float3d 규칙에 활성 stroke>0 / drop-shadow 없음 (타이틀 전용 규칙 제외) */
  let strokeBad = [], filterBad = [];
  for (const f of CSS_FILES) {
    const css = read(f);
    const re = /([^{}]*\.float3d[^{}]*)\{([^}]*)\}/g; let m;
    while ((m = re.exec(css))) {
      const sel = m[1].trim(), body = m[2];
      if (/-webkit-text-stroke\s*:\s*[1-9]/.test(body)) strokeBad.push(f + ' ' + sel.slice(0, 60));
      if (/filter\s*:\s*drop-shadow/.test(body) && !/mode-title/.test(sel)) filterBad.push(f + ' ' + sel.slice(0, 60));
    }
  }
  ok('전 CSS .float3d 활성 text-stroke > 0 규칙 0', strokeBad.length === 0, strokeBad);
  ok('전 CSS .float3d drop-shadow(필드·아케이드) 0', filterBad.length === 0, filterBad);

  /* WCAG 대비 — 채움색 vs 외곽선색 */
  const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const contrast = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const pairs = [['#FFFFFF', '#1E293B', '일반'], ['#FFE066', '#3B1F0A', '치명타'], ['#FB7185', '#3A0D1A', '피격'], ['#4ADE80', '#0E3B22', '회복']];
  const cs = pairs.map(([fg, bg]) => +contrast(hex(fg), hex(bg)).toFixed(2));
  ok('채움색 ↔ 외곽선 대비 4종 모두 ≥ 4.5:1', cs.every((c) => c >= 4.5), pairs.map((p, i) => p[2] + ' ' + cs[i]));
  /* 밝은 잔디(#7BC950) 위 흰 글씨 + #1E293B 외곽 — 외곽선이 잔디 대비 ≥ 4.5, 흰 글씨가 외곽 대비 ≥ 4.5 */
  ok('밝은 잔디 #7BC950 대비 — 외곽 #1E293B ≥ 4.5 (글씨 경계 또렷)', contrast(hex('#1E293B'), hex('#7BC950')) >= 4.5, +contrast(hex('#1E293B'), hex('#7BC950')).toFixed(2));
}

/* ================================================================ [3] jsdom 실동작 */
section('[3] jsdom 실동작 — floatTextWorld 등급 · 분산 · 상한/풀 · 팝/포물선/페이드');
let UI = null, doc = null, win = null, floats = null, updateEmotes = null;
{
  const dom = new JSDOM('<!doctype html><html><head></head><body><div id="emoteLayer" aria-hidden="true"></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  win = dom.window; doc = win.document;
  Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
  Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
  function FakeV() { this.x = 0; this.y = 0; this.z = 0; }
  FakeV.prototype.set = function (x, y, z) { this.x = x; this.y = y; this.z = z; return this; };
  FakeV.prototype.project = function () { this.x = this.x / 10; this.y = this.y / 10; this.z = 0.5; return this; };
  win.THREE = { Vector3: FakeV };
  UI = { updateEmotes: function () {}, _floats: [], _bubbles: [] };
  win.UI = UI; win.$ = function (sel) { return win.document.querySelector(sel); };
  const a = LEGACY.indexOf('/* ====================================================================== 2) 월드 플로팅 텍스트');
  const b = LEGACY.indexOf('/* ====================================================================== 3) 모달/화면 열기');
  win.eval(LEGACY.slice(a, b));
  floats = UI._floats;
  /* v183: updateEmotes 래퍼는 _origUpdateEmotes(빈 함수) 뒤에 플로팅 루프를 돈다 */
  const cam = { fake: true };
  const last = () => floats[floats.length - 1];
  const cls = (f) => f.el.className;

  /* (1) 등급 분류 */
  UI.floatTextWorld('14', 0, 0, 0, '#fff6cf', cam);
  ok('일반 타격 "14" → .float3d.dmg · 텍스트 14', cls(last()) === 'float3d dmg' && last().el.textContent === '14' && last().dmg === true, cls(last()));
  UI.floatTextWorld('★24', 0, 0, 0, '#FFB020', cam, { crit: true, big: true });
  ok('치명타 "★24" → ★ 제거 · .float3d.big.dmg.crit · 텍스트 24', cls(last()) === 'float3d big dmg crit' && last().el.textContent === '24' && last().crit === true, [cls(last()), last().el.textContent]);
  UI.floatTextWorld('★ 30', 0, 0, 0, '#ffe033', cam);
  ok('별표 방어 — "★ 30"(crit 없음) → 30 · .dmg(비치명타)', last().el.textContent === '30' && cls(last()) === 'float3d dmg', cls(last()));
  UI.floatTextWorld('⭐31', 0, 0, 0, '#ffe033', cam, { crit: true });
  ok('별표 방어 — "⭐31"(crit) → 31 · .dmg.crit', last().el.textContent === '31' && cls(last()) === 'float3d dmg crit', cls(last()));
  UI.floatTextWorld('-9', 0, 0, 0, '#ff8a7a', cam);
  ok('피격 "-9" → .float3d.dmg.hurt', cls(last()) === 'float3d dmg hurt' && last().el.textContent === '-9', cls(last()));
  UI.floatTextWorld('−12', 0, 0, 0, '#FF3B4E', cam, { big: true });
  ok('피격 "−12"(U+2212 · big) → .big.dmg.hurt', cls(last()) === 'float3d big dmg hurt' && last().el.textContent === '−12', cls(last()));
  UI.floatTextWorld('+25', 0, 0, 0, '#7CE86A', cam, { big: true });
  ok('회복 "+25" → .big.dmg.heal', cls(last()) === 'float3d big dmg heal' && last().el.textContent === '+25', cls(last()));
  UI.floatTextWorld('회전 베기!', 0, 0, 0, '#ffe033', cam, { big: true, dur: 1.0 });
  ok('스킬명 "회전 베기!" → .big.skill (dmg 아님)', cls(last()) === 'float3d big skill' && last().dmg === false, cls(last()));
  UI.floatTextWorld('+12 코인', 0, 0, 0, '#FFD45E', cam);
  ok('비데미지 "+12 코인" → 등급 클래스 0 (색·문구 보존)', cls(last()) === 'float3d' && last().el.textContent === '+12 코인' && last().el.style.color === 'rgb(255, 212, 94)', [cls(last()), last().el.style.color]);
  /* 호출자 인라인 색은 CSS !important 가 덮는다(채움색은 CSS 위계) */
  UI.floatTextWorld('14', 0, 0, 0, '#fff6cf', cam);
  ok('일반 타격 인라인 색과 무관 — dmg 클래스로 CSS 화이트 고정', last().el.classList.contains('dmg'));

  /* (2) 부채꼴 분산 */
  floats.length = 0; doc.getElementById('emoteLayer').innerHTML = '';
  UI.floatTextWorld('14', 0, 0, 0, '#ffffff', cam);
  UI.floatTextWorld('15', 0, 0, 0, '#ffffff', cam);
  UI.floatTextWorld('20', 0, 0, 0, '#ffffff', cam);
  UI.floatTextWorld('★26', 0, 0, 0, '#FFE066', cam, { crit: true });
  ok('연속 4팝 부채꼴 — [0,0] [24,-10] [-24,-10] [38,-24]', floats[0].spx === 0 && floats[0].spy === 0 && floats[1].spx === 24 && floats[1].spy === -10 && floats[2].spx === -24 && floats[2].spy === -10 && floats[3].spx === 38 && floats[3].spy === -24, floats.map((f) => [f.spx, f.spy]));
  ok('부채꼴 좌우 폭 ±38px 이내 · 높이 스태거 3단 · 좌우 짝 분산', floats.every((f) => Math.abs(f.spx) <= 38) && new Set(floats.map((f) => f.spy)).size === 3 && new Set(floats.map((f) => f.spx)).size === 4, floats.map((f) => [f.spx, f.spy]));

  /* (3) 상한 18 + DOM 풀 */
  floats.length = 0; UI._floatPool.length = 0; doc.getElementById('emoteLayer').innerHTML = '';
  let created = 0; const _ce = doc.createElement.bind(doc);
  doc.createElement = function (t) { if (t === 'div') created++; return _ce(t); };
  let maxKids = 0;
  for (let i = 0; i < 30; i++) { UI.floatTextWorld(String(10 + i), 0, 0, 0, '#fff', cam, { dur: 1 }); maxKids = Math.max(maxKids, doc.querySelectorAll('#emoteLayer .float3d').length); }
  doc.createElement = _ce;
  const kids = doc.querySelectorAll('#emoteLayer .float3d').length;
  ok('30연팝 → 동시 활성 상한 18 유지', floats.length === 18, floats.length);
  ok('DOM 자식은 전 과정 18 이하 (오래된 팝 즉시 제거)', kids === 18 && maxKids === 18, { kids, maxKids });
  ok('DOM 풀 — 30팝 동안 createElement 는 18개만 (나머지 12팝 재사용 · 생성 0)', created === 18, created);
  ok('상한 도달 시 초과 엘 잔존 0 (직접 재활용 · orphan 0)', UI._floatPool.length === 0 && doc.querySelectorAll('#emoteLayer .float3d').length === 18, [UI._floatPool.length]);
  UI.floatTextWorld('77', 0, 0, 0, '#fff', cam, { dur: 1 });
  ok('상한 유지 중 새 팝 — DOM 18 유지 · 가장 오래된 팝 자리 재사용', doc.querySelectorAll('#emoteLayer .float3d').length === 18 && floats.length === 18, [doc.querySelectorAll('#emoteLayer .float3d').length, floats.length]);
  ok('재활용 팝 — 이전 텍스트/클래스 초기화', floats[floats.length - 1].el.textContent === '77' && floats[floats.length - 1].el.className === 'float3d dmg');

  /* (4) 스케일 팝 0.7 → 1.25 → 1.0 · 포물선 감속 상승 · 페이드 아웃 */
  floats.length = 0; UI._floatPool.length = 0; doc.getElementById('emoteLayer').innerHTML = '';
  UI.floatTextWorld('20', 0, 0, 0, '#fff', cam, { dur: 0.6 });
  const f = floats[0];
  const parseT = (t) => { const m = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\) scale\(([\d.]+)\)/.exec(t); return m ? { x: +m[1], y: +m[2], s: +m[3] } : null; };
  const step = (dt) => { UI.updateEmotes(dt); return parseT(f.el.style.transform); };
  const s0 = step(0.001).s;                                  /* t=0.001 */
  const seq = []; let t = 0.001;
  for (const dt of [0.009, 0.02, 0.04, 0.06, 0.09, 0.12, 0.12, 0.1]) { t += dt; const p = step(dt); seq.push({ t: +t.toFixed(3), ...p, o: +f.el.style.opacity }); }
  const at07 = seq.find((q) => q.t >= 0.06 && q.t <= 0.08);
  ok('첫 프레임 스케일 ≈ 0.72 (0.7 시작 팝)', s0 >= 0.70 && s0 <= 0.78, s0);
  ok('피크 스케일 ≈ 1.24 (t 0.07 부근)', !!at07 && at07.s >= 1.15 && at07.s <= 1.26, at07);
  ok('정착 후 스케일 1.00', seq[seq.length - 1].s === 1, seq.map((q) => q.s));
  const ys = seq.map((q) => q.y), rise = ys.map((y) => 422 - y);
  const d1 = rise.slice(1).map((v, i) => v - rise[i]);
  const par = seq.map((q) => { const u = Math.min(1, q.t / 0.6); return 46 * (2 * u - u * u); });
  const parErr = rise.map((v, i) => Math.abs(v - par[i]));
  ok('포물선 감속 상승 — rise = 46·(2u − u²) 오차 ±1.5px · 후반 증가분 감소', parErr.every((e) => e <= 1.5) && d1[d1.length - 1] < d1[Math.floor(d1.length / 2)], { rise: rise.map((v) => +v.toFixed(1)), par: par.map((v) => +v.toFixed(1)) });
  const lastO = seq[seq.length - 1].o, midO = seq[2].o;
  ok('페이드 아웃 — 중반 opacity 1 → 종반 < 1 로 부드럽게 감소', midO === 1 && lastO < 1 && lastO > 0, { midO, lastO, tEnd: seq[seq.length - 1].t });
  ok('GPU 합성 속성만 — inline top/left/filter 0', !f.el.style.top && !f.el.style.left && !f.el.style.filter);
  floats.length = 0; UI._floatPool.length = 0; doc.getElementById('emoteLayer').innerHTML = '';
  UI.floatTextWorld('20', 0, 0, 0, '#fff', cam, { dur: 0.3 }); const f0 = UI._floats[0];
  UI.updateEmotes(0.01);
  ok('페이드 인 — 시작 0.05s 안에는 opacity < 1', +f0.el.style.opacity > 0 && +f0.el.style.opacity < 1, f0.el.style.opacity);
  ok('만료 팝은 제거 + 풀 회수', (() => { UI.updateEmotes(0.35); return UI._floats.length === 0 && UI._floatPool.length === 1 && doc.querySelectorAll('#emoteLayer .float3d').length === 0; })(), [UI._floats.length, UI._floatPool.length, doc.querySelectorAll('#emoteLayer .float3d').length]);
}

/* ================================================================ [4] CSS 캐스케이드 실측 */
(async function main() {
section('[4] CSS 캐스케이드 실측 — 필드 모드에서 실제로 이기는 규칙');
{
  const m = await import('file://' + path.join(ROOT, 'tools-fantasy3d/css-cascade-probe-v175.mjs').replace(/\\/g, '/'));
  const sheet = m.buildSheet(ROOT);
  const dom2 = new JSDOM('<!doctype html><html><head></head><body class="mode-field"><div id="emoteLayer">' +
    '<span class="float3d dmg">24</span><span class="float3d big dmg crit">26</span><span class="float3d dmg hurt">-9</span>' +
    '<span class="float3d heal">+20</span><span class="float3d skill">베기!</span><span class="float3d">+12 코인</span></div></body></html>');
  const w2 = dom2.window; const els = w2.document.querySelectorAll('#emoteLayer span');
  const pick = (el, key) => { const x = m.computeFor(sheet, w2, el).get(key); return x ? x.val + (x.imp ? ' !' : '') : null; };
  const g = (i, k) => pick(els[i], k);
  ok('일반 .dmg — color #FFFFFF ! · 20px ! · fw 900 ! · stroke 0 !', g(0, 'color') === '#FFFFFF !' && g(0, 'font-size') === '20px !' && g(0, 'font-weight') === '900 !' && /^0(\s|!)/.test(g(0, '-webkit-text-stroke') || ''), [g(0, 'color'), g(0, 'font-size'), g(0, 'font-weight'), g(0, '-webkit-text-stroke')]);
  ok('일반 .dmg — 4방향 #1E293B 외곽 + 0 2px 6px 하단 그림자', /^-1\.5px 0 0 #1E293B, 1\.5px 0 0 #1E293B, 0 -1\.5px 0 #1E293B, 0 1\.5px 0 #1E293B, 0 2px 6px rgba\(0,0,0,\.55\)/.test(g(0, 'text-shadow') || ''), g(0, 'text-shadow'));
  ok('치명타 .dmg.crit — #FFE066 ! · 26px ! · #3B1F0A 외곽', g(1, 'color') === '#FFE066 !' && g(1, 'font-size') === '26px !' && /#3B1F0A/.test(g(1, 'text-shadow') || ''), [g(1, 'color'), g(1, 'font-size'), g(1, 'text-shadow')]);
  ok('피격 .dmg.hurt — #FB7185 ! · #3A0D1A 외곽', g(2, 'color') === '#FB7185 !' && /#3A0D1A/.test(g(2, 'text-shadow') || ''), [g(2, 'color'), g(2, 'text-shadow')]);
  ok('회복 .heal — #4ADE80 ! · #0E3B22 외곽', g(3, 'color') === '#4ADE80 !' && /#0E3B22/.test(g(3, 'text-shadow') || ''), [g(3, 'color'), g(3, 'text-shadow')]);
  ok('스킬명 .skill — #FFE066 ! · 24px ! · #3B1F0A 외곽', g(4, 'color') === '#FFE066 !' && g(4, 'font-size') === '24px !' && /#3B1F0A/.test(g(4, 'text-shadow') || ''), [g(4, 'color'), g(4, 'font-size')]);
  ok('비데미지 기본 .float3d — fw 900 · 17px · tabular-nums · 색 강제 0', g(5, 'font-weight') === '900 !' && g(5, 'font-size') === '17px !' && g(5, 'font-variant-numeric') === 'tabular-nums !' && g(5, 'color') === '#FFE033', [g(5, 'font-weight'), g(5, 'font-size'), g(5, 'font-variant-numeric'), g(5, 'color')]);
  ok('필드·아케이드 .float3d.crit(fallback) — stroke 0 · 그림자 계약(0 2px 6px) 유지', (() => {
    const d3 = new JSDOM('<!doctype html><html><head></head><body class="mode-arcade"><div id="emoteLayer"><span class="float3d crit">치명타!</span></div></body></html>');
    const el = d3.window.document.querySelector('#emoteLayer .float3d.crit');
    const w = m.computeFor(sheet, d3.window, el);
    const st = w.get('-webkit-text-stroke'), sh = w.get('text-shadow'), col = w.get('color');
    return st && /^0(\s|$)/.test(st.val) && sh && sh.val.includes('0 2px 6px rgba(0,0,0,.55)') && col && col.val === '#FFE066';
  })());
}

console.log('\n============================================================');
console.log('  v183-dmg-num — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
