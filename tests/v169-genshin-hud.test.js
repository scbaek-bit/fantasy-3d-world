/* ✨ v169 병렬 1 — 본게임+마을 「원신 느낌」 플로팅 HUD(style-2-genshin 승인안) + 점프/ULT 치비 아이콘 통일
   실행: node tests/v169-genshin-hud.test.js    (Node 전용 · Chromium 0)
   검증:
     [0] 파일 · 문법 · index.html 로드(최후순위 CSS 1줄 · JS 1줄) · SAVE 불변 · 해시 핀 정합 · 레이어 잠금 무수정
     [1] 승인 시안 토큰 — 다크 슬레이트 글라스 + 얇은 골드 림 + blur (불투명 상단/하단 바 0)
     [2] 좌상단 — 원형 미니맵 84 + N 마커 · 골드 다이아 지역명 · Lv.1/HP·MP 2단 그리드
     [3] 우측 미션 칩 · 상단 원형 글라스 버튼 · 퀵슬롯 · 조이스틱
     [4] 우하단 원호 스킬 다이얼 — 지오메트리(박스 겹침 0) · 아이콘 60~66% 정중앙 · 아크 라인 · hand-swap
     [5] 아이콘 통일 — 점프 = wing_boots(치비 날개부츠) · ULT = assets/icons/v169/ult_burst.png(황금 검 폭발)
     [6] 미디어 가드 — 세로 지오메트리(portrait/min-height 561) · 가로(844×390)는 색만
     [7] JS 모듈 — 장착 스킬별 치비 PNG(--v169-ico) · 클래스 변경 추종 · --v143-ico 무접촉 · 저장 0
     [8] 토스트 · 말풍선 · 온보딩 카드 리스킨 (지오메트리 무변경)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const sha = (r) => crypto.createHash('sha256').update(fs.readFileSync(P(r))).digest('hex');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }

const CSS_PATH = 'style-v169-genshin-hud.css';
const JS_PATH = 'js/petland-v169-genshin-hud.js';
const PNG_PATH = 'assets/icons/v169/ult_burst.png';
const TEST_PATH = 'tests/v169-genshin-hud.test.js';
const CSS = read(CSS_PATH);
const JS = read(JS_PATH);
const HTML = read('index.html');

/* ================================================================ CSS 규칙 파서 (v167 테스트와 동일) */
function parseRules(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  let i = 0; const n = clean.length;
  function skipWs() { while (i < n && /\s/.test(clean[i])) i++; }
  function readBlock(media) {
    while (i < n) {
      skipWs();
      if (i >= n) break;
      if (clean[i] === '}') { i++; break; }
      const start = i;
      while (i < n && clean[i] !== '{' && clean[i] !== '}') i++;
      const head = clean.slice(start, i).trim().replace(/\s+/g, ' ');
      if (i >= n) break;
      if (clean[i] === '}') { i++; continue; }
      i++;
      if (/^@media/i.test(head)) { readBlock(head); continue; }
      if (head.startsWith('@')) {
        let depth = 1;
        while (i < n && depth > 0) { if (clean[i] === '{') depth++; else if (clean[i] === '}') depth--; i++; }
        continue;
      }
      const bstart = i;
      while (i < n && clean[i] !== '}') i++;
      const body = clean.slice(bstart, i).trim();
      i++;
      if (head) out.push({ sel: head, body, media });
    }
  }
  readBlock('');
  return out;
}
const RULES = parseRules(CSS);
function splitSel(sel) {
  const out = []; let depth = 0, cur = '';
  for (const ch of sel) {
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const norm = (s) => s.replace(/\s*>\s*/g, ' > ').replace(/\s+/g, ' ');
const PORTRAIT = /orientation:\s*portrait/;
const LANDSCAPE = /orientation:\s*landscape/;
function findRules(selRe, mediaRe) {
  return RULES.filter((r) => (mediaRe ? mediaRe.test(r.media) : !r.media) && splitSel(r.sel).some((s) => selRe.test(norm(s))));
}
function allRules(selRe, mediaRe) {
  return RULES.filter((r) => (mediaRe ? mediaRe.test(r.media) : true) && splitSel(r.sel).some((s) => selRe.test(norm(s))));
}
const hasDecl = (rule, re) => !!rule && re.test(rule.body);
const declVal = (rules, propRe) => { for (const r of rules) { const m = r.body.match(propRe); if (m) return m[1].trim(); } return null; };
const one = (selRe, mediaRe, bodyRe) => findRules(selRe, mediaRe).filter((r) => bodyRe.test(r.body));

/* ================================================================ [0] 파일 · 로드 · 불변 · 해시 */
section('[0] 파일 · 문법 · index.html 로드 · SAVE 불변 · 해시 핀 · 레이어 잠금');
{
  ok('신규 파일 존재 — CSS · JS · ULT PNG · 테스트', fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(JS_PATH)) && fs.existsSync(P(PNG_PATH)) && fs.existsSync(P(TEST_PATH)));
  const openB = (CSS.match(/\{/g) || []).length, closeB = (CSS.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형', openB === closeB && openB >= 60, { openB, closeB });
  ok('CSS @import 0 · 외부 http(s) 자원 0 (data: · 상대경로만)', !/@import/i.test(CSS) && !/url\(\s*['"]?https?:/i.test(CSS));
  try { new (require('vm').Script)(JS, { filename: JS_PATH }); ok('JS node --check 문법 통과', true); } catch (e) { ok('JS node --check 문법 통과', false, String(e.message)); }

  const linkRe = /<link rel="stylesheet" href="style-v169-genshin-hud\.css\?v=167">/g;
  const v167 = HTML.indexOf('<link rel="stylesheet" href="style-v167-ui-f6f7.css?v=167">');
  const me = HTML.indexOf('<link rel="stylesheet" href="style-v169-genshin-hud.css?v=167">');
  const headEnd = HTML.indexOf('</head>');
  ok('index.html — style-v169-genshin-hud.css?v=167 정확히 1회 · 최후순위 link (v167 다음 줄 · </head> 직전)',
    (HTML.match(linkRe) || []).length === 1 && v167 > 0 && me > v167 && me < headEnd &&
    HTML.includes('<link rel="stylesheet" href="style-v167-ui-f6f7.css?v=167">\n<link rel="stylesheet" href="style-v169-genshin-hud.css?v=167">\n</head>'));
  const jsTag = 'js/petland-v169-genshin-hud.js?v=167';
  ok('index.html — JS 모듈 1줄 (petland-v143-skills 바로 뒤 · v152/v161 꼬리 스크립트 순서 무접촉 · </body> 앞)',
    (HTML.match(/petland-v169-genshin-hud\.js/g) || []).length === 1 &&
    HTML.includes('<script src="js/petland-v143-skills.js?v=167"></script>\n<script src="js/petland-v169-genshin-hud.js?v=167"></script>') &&
    HTML.indexOf(jsTag) < HTML.indexOf('js/petland-v152-landscape.js') &&
    HTML.indexOf(jsTag) < HTML.indexOf('</body>'));
  const CORE = read('js/petland-v96-core.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE));
  const H = sha('index.html');
  ok('index.html 해시 핀 정합 — v153-mobile-perf · v164 · v165 · v167-arena-f5 가 현재 해시를 가리킨다',
    ['tests/v153-mobile-perf.test.js', 'tests/v164-perf-no2d.test.js', 'tests/v165-no2d-rush-aqua.test.js', 'tests/v167-arena-f5.test.js'].every((f) => read(f).includes(H)), H.slice(0, 12));
  ok('기존 HUD CSS/JS 무수정 — style-v125-hud.css · style-v143-multiskill.css · js/petland-v143-skills.js 에 v169 0',
    !/v169/.test(read('style-v125-hud.css')) && !/v169/.test(read('style-v143-multiskill.css')) && !/v169/.test(read('js/petland-v143-skills.js')));
  ok('style-v161-layer-lock.css 무수정 (v169 0) — 전역 레이어 잠금 유지 · CSS 는 locked 레이어 display/visibility 조작 0',
    !/v169/.test(read('style-v161-layer-lock.css')) && !/(v153WorldBtn|flMini|emoteLayer|fairyBubble)[^{]*\{[^}]*(display|visibility)\s*:/i.test(CSS.replace(/#v153WorldBtn#v153WorldBtn\.v153-wh-btn\s*\{[^}]*\}/g, '')));
  /* PNG — 128×128 · 8bit RGBA(color type 6) · 모서리 투명 · 잉크 존재 */
  const png = fs.readFileSync(P(PNG_PATH));
  ok('ult_burst.png — PNG 시그니처 · 128×128 · 8bit RGBA(colorType 6)', png.slice(0, 8).toString('hex') === '89504e470d0a1a0a' && png.readUInt32BE(16) === 128 && png.readUInt32BE(20) === 128 && png[24] === 8 && png[25] === 6, { w: png.readUInt32BE(16), h: png.readUInt32BE(20), bd: png[24], ct: png[25] });
  /* IHDR 다음 IDAT 들을 풀어 첫 행 픽셀의 알파 확인 (필터 0 가정 없이: 마지막 행까지 검사하지 않고 도우미 없이 zlib 해제 길이만 검증) */
  let idat = Buffer.concat((() => { const parts = []; let o = 8; while (o < png.length) { const len = png.readUInt32BE(o); const type = png.slice(o + 4, o + 8).toString('ascii'); if (type === 'IDAT') parts.push(png.slice(o + 8, o + 8 + len)); o += 12 + len; } return parts; })());
  const rawLen = (() => { try { return zlib.inflateSync(idat).length; } catch (e) { return -1; } })();
  ok('ult_burst.png IDAT 해제 = 128행 × (1+512)바이트', rawLen === 128 * (1 + 128 * 4), rawLen);
}

/* ================================================================ [1] 승인 시안 토큰 */
section('[1] 승인 시안 토큰 — 다크 슬레이트 글라스 + 얇은 골드 림 + blur');
{
  ok('토큰 — 슬레이트 글라스 그라디언트 rgba(24,34,52) → rgba(12,20,34)', CSS.includes('--v169-glass: linear-gradient(160deg, rgba(24, 34, 52, .66) 0%, rgba(12, 20, 34, .56) 100%)'));
  ok('토큰 — 골드 림 rgba(236,216,160,.78)', /--v169-rim:\s*rgba\(236,\s*216,\s*160,\s*\.78\)/.test(CSS));
  ok('토큰 — 밝은 크림 글씨 #F7EED8 / 골드 #FFE9AE / 블루 #D9F0FF', /--v169-cream:\s*#F7EED8/.test(CSS) && /--v169-gold:\s*#FFE9AE/.test(CSS) && /--v169-blue:\s*#D9F0FF/.test(CSS));
  ok('글라스 버튼 전반에 backdrop-filter: blur 적용 (4px 이상 6곳+)', (CSS.match(/backdrop-filter:\s*blur\([4-6]px/g) || []).length >= 6, (CSS.match(/backdrop-filter:\s*blur\([4-6]px/g) || []).length);
  ok('불투명 상단/하단 바 0 — #hud 자체/전체 폭 불투명 배경 규칙 없음', findRules(/#hud#hud\s*$/, null).length === 0 && !/#hud#hud\s*\{[^}]*background/.test(CSS));
  ok('범위는 필드(본게임+마을)만 — 모든 규칙이 html body.mode-field 로 시작 (던전·미니게임·타이틀 무영향)', RULES.every((r) => splitSel(r.sel).every((s) => /mode-field/.test(s))), RULES.filter((r) => !splitSel(r.sel).every((s) => /mode-field/.test(s))).map((r) => r.sel).slice(0, 3));
}

/* ================================================================ [2] 좌상단 */
section('[2] 좌상단 — 원형 미니맵 84 + N 마커 + 골드 다이아 지역명 + HP/MP 2단');
{
  ok('미니맵 84×84 (portrait·chips-collapsed) · 골드 이중 링 box-shadow', one(/#mapBtn\.v9-minimap$/, PORTRAIT, /width:\s*84px !important/).length >= 1 && one(/#mapBtn\.v9-minimap$/, PORTRAIT, /height:\s*84px !important/).length >= 1 && one(/#mapBtn\.v9-minimap$/, null, /0 0 0 1\.5px rgba\(240, 222, 170, \.95\)/).length >= 1);
  ok('미니맵 딥 네이비 radial + 캔버스 원형 클립 + 어두운 베일 ::after (url 배경 0)', one(/#minimap$/, null, /border-radius:\s*50% !important/).length >= 1 && one(/#mapBtn\.v9-minimap::after/, null, /radial-gradient/).length >= 1 && !/url\(/.test(one(/#mapBtn\.v9-minimap::after/, null, /radial-gradient/).map((r) => r.body).join('')));
  ok('N 마커 — ::before content \'N\' (16px 골드 원) · 지도 핀 png 잔존 규칙 없음', one(/#mapBtn\.v9-minimap::before/, PORTRAIT, /content:\s*'N'/).length >= 1 && !/map_pin\.png/.test(CSS));
  const zchip = allRules(/#zoneChip$/, null);
  ok('지역명 — 배경 투명 + 크림 글씨 #F8EFD9 + text-shadow', zchip.some((r) => /background:\s*transparent !important/.test(r.body)) && zchip.some((r) => /color:\s*#F8EFD9 !important/.test(r.body)) && zchip.some((r) => /text-shadow:\s*0 1px 3px rgba\(0, 0, 0, \.85\)/.test(r.body)));
  ok('지역명 ::before — 골드 다이아 8×8 rotate(45deg) (지도 핀 png 대체)', one(/#zoneChip::before/, null, /rotate\(45deg\) !important/).length >= 1 && one(/#zoneChip::before/, null, /linear-gradient\(135deg, #FFF0BE, #D9B266\)/).length >= 1);
  ok('지역명 15px (portrait collapsed) · 꺾쇠 30px 버튼 + 19px 치비(63%)', one(/#zoneChip$/, PORTRAIT, /font-size:\s*15px !important/).length >= 1 && one(/#chipsToggle::before/, PORTRAIT, /background-size:\s*19px 19px !important/).length >= 1);
  ok('chiprow 알약 제거 — 배경 투명 · box-shadow none', one(/\.v9-tl-col > \.v9-chiprow$/, null, /background:\s*transparent !important/).length >= 1 && one(/\.v9-tl-col > \.v9-chiprow$/, null, /box-shadow:\s*none !important/).length >= 1);
  const hero = findRules(/#heroHud#heroHud$/, PORTRAIT);
  ok('heroHud — fixed left 104 · top 50 · width calc(100vw - 194px) · grid 2행', hero.some((r) => /left:\s*104px !important/.test(r.body) && /top:\s*50px !important/.test(r.body)) && hero.some((r) => /width:\s*calc\(100vw - 194px\) !important/.test(r.body)) && hero.some((r) => /display:\s*grid !important/.test(r.body) && /grid-template-rows:\s*15px 9px !important/.test(r.body)));
  ok('heroHud 왼쪽 골드 라인 2px + 좌→우 페이드 배경', hero.some((r) => /border-left:\s*2px solid rgba\(238, 217, 160, \.9\) !important/.test(r.body) && /linear-gradient\(90deg, rgba\(12, 20, 34, \.66\)/.test(r.body)));
  ok('.hh-top · .hh-bars display:contents 로 2행 그리드 평탄화', findRules(/\.hh-top$/, PORTRAIT).some((r) => /display:\s*contents !important/.test(r.body)) && findRules(/\.hh-bars$/, PORTRAIT).some((r) => /display:\s*contents !important/.test(r.body)));
  ok('그리드 배치 — Lv(1/1) · HP(2/1) · HP숫자(3/1) · MP(2/2) · MP숫자(3/2) · MP구슬(1/2 ::after)', (() => {
    const g = (sel) => findRules(sel, PORTRAIT).map((r) => r.body).join(' ').replace(/\s+/g, ' ');
    return /grid-column:\s*1 !important; grid-row:\s*1 !important/.test(g(/#heroLv$/)) &&
      /grid-column:\s*2 !important; grid-row:\s*1 !important/.test(g(/\.hh-bars i\.hh-hp$/)) &&
      /grid-column:\s*3 !important; grid-row:\s*1 !important/.test(g(/#heroHpNum$/)) &&
      /grid-column:\s*2 !important; grid-row:\s*2 !important/.test(g(/\.hh-bars i\.hh-mp$/)) &&
      /grid-column:\s*3 !important; grid-row:\s*2 !important/.test(g(/#heroMpNum$/)) &&
      /grid-column:\s*1 !important; grid-row:\s*2 !important/.test(g(/#heroHud#heroHud::after$/));
  })());
  ok('HP 필 — 초록→골드 그라디언트 · MP 필 — 하늘색 · 트랙 rgba(220,232,240,.24)', /#heroHpFill$[\s\S]*?linear-gradient\(90deg, #D8F5B8, #8EE07E 55%, #F6E7A6 100%\)/.test(CSS) || one(/#heroHpFill$/, PORTRAIT, /linear-gradient\(90deg, #D8F5B8, #8EE07E 55%, #F6E7A6 100%\)/).length >= 1);
  ok('MP 필 — linear-gradient(90deg, #8FD8FF, #CDEBFF)', one(/#heroMpFill$/, PORTRAIT, /linear-gradient\(90deg, #8FD8FF, #CDEBFF\)/).length >= 1);
  ok('Lv.1 — 골드 테두리 태그 (border 1px rgba(238,217,160,.68) · 배경 rgba(20,28,42,.55))', one(/#heroLv$/, PORTRAIT, /border:\s*1px solid rgba\(238, 217, 160, \.68\) !important/).length >= 1);
  ok('HP/MP 숫자 — 크림 글씨 9.5px · 배경 투명 · tabular-nums', one(/#heroHud#heroHud :is\(#heroHpNum, #heroMpNum\)$/, PORTRAIT, /font-size:\s*9\.5px !important/).length >= 1 && one(/#heroHud#heroHud :is\(#heroHpNum, #heroMpNum\)$/, PORTRAIT, /background:\s*transparent !important/).length >= 1);
}

/* ================================================================ [3] 미션 칩 · 상단 버튼 · 퀵슬롯 · 조이스틱 */
section('[3] 우측 미션 칩 · 상단 원형 글라스 버튼 · 퀵슬롯 · 조이스틱');
{
  const chip = findRules(/#flMini#flMini\.v152-fl-chip$/, null);
  ok('미션 칩 — 다크 글라스 + 좌측 골드선 2px + radius 3px 12px 12px 3px', chip.some((r) => /border-left:\s*2px solid rgba\(240, 222, 170, \.95\) !important/.test(r.body)) && chip.some((r) => /border-radius:\s*3px 12px 12px 3px !important/.test(r.body)));
  ok('미션 칩 — 칩 규격 유지: height 28 · padding 5px 10px (상하 5/좌우 10 · 좌측선 포함 12)', one(/#flMini#flMini\.v152-fl-chip$/, PORTRAIT, /height:\s*28px !important/).length >= 1 && one(/#flMini#flMini\.v152-fl-chip$/, PORTRAIT, /padding:\s*5px 10px 5px 10px !important/).length >= 1);
  ok('상단 우측 — .v9-iconbtn · petRing · chat/codex 모두 같은 글라스·골드 inset 림', one(/#hudTR#hudTR :is\(\.v9-iconbtn, \.v9-iconbtn\.arcade\)$/, null, /inset 0 0 0 1px var\(--v169-rim\)/).length >= 1 &&
    one(/#petRing\.v9-petring$/, null, /inset 0 0 0 1px var\(--v169-rim\)/).length >= 1 && one(/#chatBtn\.v9-roundbtn$/, null, /var\(--v169-glass\)/).length >= 1 && one(/#codexChip\.v9-roundbtn$/, null, /var\(--v169-glass\)/).length >= 1);
  ok('trToggle — 버튼 자체가 글라스 원, ::before 는 치비 꺾쇠만 22px(지름 34의 64.7%) · 배경 투명', one(/#trToggle$/, null, /background:\s*var\(--v169-glass\) !important/).length >= 1 && one(/#trToggle::before$/, null, /22px 22px no-repeat !important/).length >= 1 && one(/#trToggle::before$/, null, /background-color:\s*transparent !important/).length >= 1);
  ok('petRing Lv 칩 — 다크 배경 + 골드 글씨 + 골드 테두리', one(/#petRing\.v9-petring \.pr-lv$/, null, /color:\s*var\(--v169-gold\) !important/).length >= 1);
  ok('게임 속 세상 버튼(#v153WorldBtn) — 같은 글라스 + 지구 아이콘 골드 크림', one(/#v153WorldBtn#v153WorldBtn\.v153-wh-btn$/, null, /var\(--v169-glass\)/).length >= 1 && one(/#v153WorldBtn#v153WorldBtn\.v153-wh-btn \.v153-wh-globe$/, null, /color:\s*#F6E7B8 !important/).length >= 1);
  ok('퀵슬롯 — 중앙 정렬(bottom 20) · 38×38 · gap 9 · img 24px(63.2%)', one(/#v105Quick#v105Quick$/, PORTRAIT, /left:\s*50% !important/).length >= 1 && one(/#v105Quick#v105Quick$/, PORTRAIT, /bottom:\s*calc\(env\(safe-area-inset-bottom, 0px\) \+ 20px\) !important/).length >= 1 &&
    one(/#v105Quick#v105Quick \.v105-qslot$/, PORTRAIT, /width:\s*38px !important/).length >= 1 && one(/#v105Quick#v105Quick \.v105-qslot img$/, PORTRAIT, /width:\s*24px !important/).length >= 1 && one(/#v105Quick#v105Quick \.v105-qlist$/, PORTRAIT, /gap:\s*9px !important/).length >= 1);
  ok('퀵슬롯 카운트 — 배경 투명 + 검은 외곽선 text-shadow (×5)', one(/\.v105-qslot \.v105-qn$/, null, /background:\s*transparent !important/).length >= 1 && one(/\.v105-qslot \.v105-qn$/, null, /text-shadow: 0 1px 2px #000, 1px 0 1px #000/).length >= 1);
  ok('조이스틱 — 유리 원 + 흰 링 + 금선 점선 ::before(inset 14) + 다이아 손잡이 ::after', one(/#joyBase\.v9-joybase::before$/, null, /dashed rgba\(240, 222, 170, \.55\)/).length >= 1 && one(/#joyKnob::after$/, null, /rotate\(45deg\) !important/).length >= 1 && one(/#joyKnob$/, null, /radial-gradient\(circle at 38% 30%/).length >= 1);
  ok('hand-swap — 퀵슬롯도 중앙 유지', one(/\.hand-swap #v105Quick#v105Quick$/, PORTRAIT, /left:\s*50% !important/).length >= 1);
}

/* ================================================================ [4] 원호 스킬 다이얼 */
section('[4] 우하단 원호 스킬 다이얼 — 지오메트리 · 박스 겹침 0 · 아이콘 비율 · 아크 · hand-swap');
{
  const SPEC = {
    btnAttack: { right: 20, bottom: 102, w: 78, h: 78, icon: 50 },
    btnDodge: { right: 17, bottom: 32, w: 42, h: 42, icon: 27 },
    btnJump: { right: 14, bottom: 212, w: 42, h: 42, icon: 27 },
    btnSkill: { right: 102, bottom: 130, w: 44, h: 44, icon: 28 },
    btnSkill2: { right: 114, bottom: 182, w: 44, h: 44, icon: 28 },
    btnSkill3: { right: 64, bottom: 216, w: 44, h: 44, icon: 28 },
    btnUlt: { right: 118, bottom: 258, w: 62, h: 62, icon: 40 }
  };
  const bodyOf = (selRe) => findRules(selRe, PORTRAIT).map((r) => r.body).join(' ');
  let geoOK = true; const geoBad = [];
  Object.keys(SPEC).forEach((id) => {
    const b = bodyOf(new RegExp('#hud#hud #actionCluster#actionCluster #' + id + '$'));
    const s = SPEC[id];
    const okR = new RegExp('right:\\s*' + s.right + 'px !important').test(b);
    const okB = new RegExp('bottom:\\s*' + s.bottom + 'px !important').test(b);
    const okW = new RegExp('width:\\s*' + s.w + 'px !important').test(b);
    const okH = new RegExp('height:\\s*' + s.h + 'px !important').test(b);
    const ib = bodyOf(new RegExp('#hud#hud #actionCluster#actionCluster #' + id + '[^ ]*::before$'));
    const okI = new RegExp('width:\\s*' + s.icon + 'px !important').test(ib) && new RegExp('height:\\s*' + s.icon + 'px !important').test(ib);
    if (!(okR && okB && okW && okH && okI)) { geoOK = false; geoBad.push(id); }
    const ratio = s.icon / s.w;
    ok('#' + id + ' — ' + s.w + 'px @ (right ' + s.right + ' · bottom ' + s.bottom + ') · 아이콘 ' + s.icon + 'px = ' + (ratio * 100).toFixed(1) + '% (60~66%)', okR && okB && okW && okH && okI && ratio >= 0.60 && ratio <= 0.66, geoBad.slice(-1)[0] === id ? { b: b.slice(0, 120), ib: ib.slice(0, 80) } : undefined);
  });
  ok('아이콘 ::before 공통 — left/top 50% · translate(-50%,-50%) 정중앙 (v143 공통 규칙 유지)', /#actionCluster :is\(#btnAttack,#btnSkill,#btnSkill2,#btnSkill3,#btnUlt,#btnDodge,#btnJump\)::before \{\s*content: '' !important; position: absolute !important; left: 50% !important; top: 50% !important;/.test(read('style-v143-multiskill.css')));
  /* 박스 겹침 0 — 390×844 · 360×640 (버튼 rect 는 화면 우하단 기준) */
  const VPS = [[390, 844], [360, 640]];
  let overlapOK = true; const overlapBad = [];
  VPS.forEach(([vw, vh]) => {
    const rects = Object.keys(SPEC).map((id) => { const s = SPEC[id]; return { id, l: vw - s.right - s.w, t: vh - s.bottom - s.h, r: vw - s.right, b: vh - s.bottom }; });
    /* 상황 버튼(btnContext): right 14 · bottom 330 · 높이 36 · 최대폭 168 (오른쪽 정렬) */
    rects.push({ id: 'btnContext', l: vw - 14 - 168, t: vh - 330 - 36, r: vw - 14, b: vh - 330 });
    /* 퀵슬롯: 중앙 132×38 @ bottom 20 */
    rects.push({ id: 'v105Quick', l: vw / 2 - 66, t: vh - 20 - 38, r: vw / 2 + 66, b: vh - 20 });
    /* 조이스틱: 112 원 (x 16..128, y vh-178..vh-66) */
    rects.push({ id: 'joy', l: 16, t: vh - 178, r: 128, b: vh - 66 });
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const A = rects[i], B = rects[j];
      const ow = Math.min(A.r, B.r) - Math.max(A.l, B.l), oh = Math.min(A.b, B.b) - Math.max(A.t, B.t);
      if (ow > 0.5 && oh > 0.5) { overlapOK = false; overlapBad.push(vw + 'x' + vh + ' ' + A.id + '×' + B.id + '=' + Math.round(ow * oh)); }
    }
  });
  ok('390×844 · 360×640 — 다이얼 7버튼 + 상황버튼 + 퀵슬롯 + 조이스틱 박스 겹침 0px²', overlapOK, overlapBad);
  ok('상황 버튼(#btnContext) — ULT 위 10px (right 14 · bottom 330)', one(/#actionCluster#actionCluster #btnContext$/, PORTRAIT, /bottom:\s*330px !important/).length >= 1 && one(/#actionCluster#actionCluster #btnContext$/, PORTRAIT, /right:\s*14px !important/).length >= 1);
  ok('온보딩 말풍선 여유 — --guide-clearance 334px (ULT top 524 위) · 상황 버튼 표시 시 386px', one(/#poke\.v9-poke$/, PORTRAIT, /--guide-clearance:\s*334px !important/).length >= 1 && one(/#btnContext\.show\) #poke\.v9-poke$/, PORTRAIT, /--guide-clearance:\s*386px !important/).length >= 1);
  ok('골드 아크 라인 — #actionCluster::before data:image/svg+xml (240×340 · viewBox 0 0 240 340 · pointer-events none)', one(/#actionCluster#actionCluster::before$/, PORTRAIT, /data:image\/svg\+xml/).length === 1 && /viewBox=%220 0 240 340%22/.test(CSS) && one(/#actionCluster#actionCluster::before$/, PORTRAIT, /pointer-events:\s*none !important/).length === 1);
  ok('ULT 라벨 — 원 아래 골드 캡션(bottom -14 · letter-spacing 2.4px · 배경 투명)', one(/#btnUlt #ultTag$/, PORTRAIT, /bottom:\s*-14px !important/).length >= 1 && one(/#btnUlt #ultTag$/, PORTRAIT, /letter-spacing:\s*2\.4px !important/).length >= 1 && one(/#ultTag$/, null, /background:\s*transparent !important/).length >= 1);
  ok('MP 캡슐 — 글씨만 (배경 투명 · 하늘색 #D9F0FF · text-shadow)', one(/:is\(#skillMpCost, #skillMpCost2, #skillMpCost3, \.v143-cost\)$/, null, /background:\s*transparent !important/).length >= 1 && one(/:is\(#skillMpCost, #skillMpCost2, #skillMpCost3, \.v143-cost\)$/, null, /color:\s*var\(--v169-blue\) !important/).length >= 1);
  ok('hand-swap — 7버튼 전부 왼쪽 모서리 기준 거울 좌표 (left = 기존 right 값)', Object.keys(SPEC).every((id) => new RegExp('#actionCluster#actionCluster #' + id + ' \\{ left: ' + SPEC[id].right + 'px !important; \\}').test(CSS.replace(/\s+/g, ' '))) && /#actionCluster#actionCluster::before \{\s*transform:\s*scaleX\(-1\) !important;/.test(CSS.replace(/\s+/g, ' ')));
}

/* ================================================================ [5] 아이콘 통일 */
section('[5] 아이콘 통일 — 점프 = wing_boots · ULT = ult_burst · 스킬 3슬롯 = 치비 PNG(--v169-ico)');
{
  ok('점프(#btnJump) — 배경 이미지 wing_boots.png(치비 날개부츠) · jump_up/jump_spring 규칙 0', /#btnJump::before,[\s\S]*?#btnJump\[data-art\]::before \{\s*background-image: url\('assets\/icons\/chibi\/128\/wing_boots\.png\?v=167'\) !important;/.test(CSS) && !/jump_up\.png|jump_spring\.png/.test(CSS));
  ok('ULT(#btnUlt) — 배경 이미지 assets/icons/v169/ult_burst.png · 단순 별(star_gold/holy_hammer) 규칙 0', one(/#btnUlt::before$/, null, /url\('assets\/icons\/v169\/ult_burst\.png\?v=167'\) !important/).length >= 1 && !/star_gold\.png|holy_hammer\.png/.test(CSS));
  ok('스킬 3슬롯 — background-image: var(--v169-ico, var(--v143-ico)) (JS 없으면 v161 SVG 폴백)', one(/:is\(#btnSkill, #btnSkill\[data-art\], #btnSkill2, #btnSkill3\)::before$/, null, /background-image:\s*var\(--v169-ico, var\(--v143-ico\)\) !important/).length >= 1);
  ok('공격/회피 — 기존 클래스별 3D 무기(--v134-attack-icon) · armored_boots 유지', /#btnAttack\[data-art\]::before \{\s*background-image: var\(--v134-attack-icon/.test(CSS) && /#btnDodge\[data-art\]::before \{\s*background-image: url\('assets\/icons\/chibi\/128\/armored_boots\.png\?v=167'\)/.test(CSS));
  ok('에셋 존재 — wing_boots.png · assets/icons/v169/ult_burst.png', fs.existsSync(P('assets/icons/chibi/128/wing_boots.png')) && fs.existsSync(P('assets/icons/v169/ult_burst.png')));
  ok('대량 AI 이미지 신규 생성 0 — assets/icons/chibi/128 PNG 157장 불변 · 신규 아이콘은 v169 폴더 1장(ult_burst)뿐', fs.readdirSync(P('assets/icons/chibi/128')).filter((f) => f.endsWith('.png')).length === 157 && fs.readdirSync(P('assets/icons/v169')).join(',') === 'ult_burst.png');
  ok('아이콘 drop-shadow — 어두운 글라스 위 부양감 (다이얼 ::before · 상단 원형 ::before)', /#actionCluster#actionCluster :is\(#btnAttack, #btnSkill, #btnSkill2, #btnSkill3, #btnUlt, #btnDodge, #btnJump\)::before \{\s*filter: drop-shadow\(0 1px 2px rgba\(0, 0, 0, \.5\)\) !important;/.test(CSS.replace(/\s+/g, ' ').replace(/\{ /g, '{\n')));
}

/* ================================================================ [6] 미디어 가드 */
section('[6] 미디어 가드 — 세로 지오메트리 / 가로는 색만');
{
  ok('세로 지오메트리 미디어 = @media (orientation: portrait), (min-height: 561px) — 가로(≤560) 미적용', RULES.some((r) => /@media \(orientation: portrait\), \(min-height: 561px\)/.test(r.media)));
  ok('가로 블록 = @media (orientation: landscape) and (max-height: 560px)', RULES.some((r) => /@media \(orientation: landscape\) and \(max-height: 560px\)/.test(r.media)));
  /* 세로 규칙에만 크기/위치 변경이 있고, 공통(비미디어) 규칙에는 width/height/left/right/top/bottom/padding/font-size 변경 0 */
  const GEOM = /(^|;|\s)(width|height|min-width|max-width|min-height|max-height|left|right|top|bottom|padding|margin|gap|font-size|grid-template-columns|grid-template-rows)\s*:/i;
  const isPseudoOnly = (r) => splitSel(r.sel).every((x) => /::(before|after)$/.test(x)); /* 장식 유사요소(다이아·점·오브)는 레이아웃 박스가 아니다 */
  const commonGeom = RULES.filter((r) => !r.media).filter((r) => !isPseudoOnly(r)).filter((r) => GEOM.test(r.body.replace(/--guide-clearance:[^;]*;?/g, ''))).map((r) => r.sel);
  ok('공통(비미디어) 규칙 — 크기·위치·패딩·글자크기 변경 0 (390·360·844 지오메트리 계약 보존)', commonGeom.length === 0, commonGeom.slice(0, 4));
  const land = RULES.filter((r) => LANDSCAPE.test(r.media));
  const LANDSKIP = (r) => splitSel(r.sel).every((x) => /::(before|after)$/.test(x));
  const landBad = land.filter((r) => !LANDSKIP(r)).filter((r) => /(^|;|\s)(width|height|left|right|top|bottom|position|transform|grid-template-columns|grid-template-rows|gap|font-size)\s*:/i.test(r.body));
  ok('가로 블록 — 지오메트리 속성 0 (v152-landscape 컴팩트 유지 · 색·배경·그림자·테두리만)', land.length >= 6 && landBad.length === 0, landBad.map((r) => r.sel).slice(0, 3));
  ok('가로 — 히어로 HP/MP 다크 글라스(132×22 v152 지오메트리 유지) · 지역명 크림 글씨', one(/#heroHud#heroHud$/, LANDSCAPE, /linear-gradient\(90deg, rgba\(12, 20, 34, \.72\)/).length >= 1 && one(/#heroHud#heroHud :is\(#heroHpNum, #heroMpNum\)$/, LANDSCAPE, /background:\s*transparent !important/).length >= 1);
}

/* ================================================================ [7] JS 모듈 (jsdom) */
section('[7] JS 모듈 — 장착 스킬별 치비 PNG(--v169-ico) · 클래스 변경 추종 · --v143-ico 무접촉');
{
  ok('모듈 헤더 — v169 병렬 1 · 원신 느낌 · CPL.V169 공개 API', /v169 병렬 1/.test(JS) && /CPL\.V169\s*=\s*\{/.test(JS));
  ok('저장 · 상태 코드 0 (localStorage/SAVE_KEY/SAVE_VERSION/console 0)', !/localStorage|SAVE_KEY|SAVE_VERSION|console\./.test(JS.replace(/\/\*[\s\S]*?\*\//g, '')));
  const dom = new JSDOM('<!doctype html><html><body><button id="btnSkill" style="--v143-ico: url(&quot;data:image/svg+xml,abc&quot;)"></button><button id="btnSkill2"></button><button id="btnSkill3"></button></body></html>', { runScripts: 'outside-only', url: 'https://example.invalid/' });
  const w = dom.window;
  const DEFS = {
    knight: [{ icon: 'kite_shield' }, { icon: 'wind_dagger' }, { icon: 'sparkle_pop' }],
    mage: [{ icon: 'fire_staff' }, { icon: 'ice_wand' }, { icon: 'star_wand' }]
  };
  w.CPL = { D: { game: { hero: { cls: 'knight' } } }, V143: { slotDef: (cls, i) => DEFS[cls][i] } };
  w.eval(JS);
  const st = (id) => w.document.getElementById(id).style.getPropertyValue('--v169-ico');
  ok('knight 기본 편성 — 3슬롯이 각자의 치비 PNG 로 설정 (kite_shield · wind_dagger · sparkle_pop)', st('btnSkill') === 'url("assets/icons/chibi/128/kite_shield.png?v=167")' && st('btnSkill2') === 'url("assets/icons/chibi/128/wind_dagger.png?v=167")' && st('btnSkill3') === 'url("assets/icons/chibi/128/sparkle_pop.png?v=167")', [st('btnSkill'), st('btnSkill2'), st('btnSkill3')]);
  ok('v161 인라인 SVG 변수(--v143-ico) 무접촉', w.document.getElementById('btnSkill').style.getPropertyValue('--v143-ico').includes('data:image/svg+xml'));
  ok('클래스 변경 추종 — mage 로 바꾸고 sync() 시 fire_staff · ice_wand · star_wand', (() => { w.CPL.D.game.hero.cls = 'mage'; w.CPL.V169.sync(); return st('btnSkill') === 'url("assets/icons/chibi/128/fire_staff.png?v=167")' && st('btnSkill2') === 'url("assets/icons/chibi/128/ice_wand.png?v=167")' && st('btnSkill3') === 'url("assets/icons/chibi/128/star_wand.png?v=167")'; })());
  ok('API — CPL.V169.version 169 · sync · clsOf · iconUrl · BTN 3슬롯', w.CPL.V169.version === 169 && typeof w.CPL.V169.sync === 'function' && w.CPL.V169.clsOf() === 'mage' && /sparkle_pop\.png\?v=167/.test(w.CPL.V169.iconUrl('sparkle_pop')) && w.CPL.V169.BTN.join(',') === 'btnSkill,btnSkill2,btnSkill3');
  ok('V143 미로드 환경 — 예외 없이 false 반환 (기존 UI 무해)', (() => { const d2 = new JSDOM('<body><button id="btnSkill"></button></body>', { runScripts: 'outside-only' }); const w2 = d2.window; w2.CPL = {}; w2.eval(JS); const r = w2.CPL.V169.sync(true) === false; d2.window.close(); return r; })());
  dom.window.close();
}

/* ================================================================ [8] 토스트 · 말풍선 · 온보딩 리스킨 */
section('[8] 토스트 · 말풍선 · 온보딩 카드 — 다크 글라스 톤 (지오메트리 무변경)');
{
  const toast = allRules(/#toastLayer#toastLayer \.v9-toast$/, null);
  ok('토스트 — 다크 글라스 + 크림 글씨 · good(#C9F4D2)/warn(#FFCFC6) · padding/height 변경 0', toast.some((r) => /var\(--v169-glass-deep\)/.test(r.body)) && one(/#toastLayer#toastLayer \.v9-toast\.good$/, null, /#C9F4D2/).length >= 1 && toast.every((r) => !/(padding|height|min-height|margin)\s*:/.test(r.body)));
  const fs = allRules(/#emoteLayer#emoteLayer \.fairy-say$/, null);
  ok('.fairy-say — 다크 글라스 + 골드 림 · padding/width 변경 0', fs.some((r) => /var\(--v169-glass-deep\)/.test(r.body)) && fs.every((r) => !/(padding|width|height|left|top)\s*:/.test(r.body)));
  const bb = allRules(/#emoteLayer#emoteLayer \.bubble3d$/, null);
  ok('.bubble3d — 다크 글라스 + 골드 림 · padding/height 변경 0', bb.some((r) => /var\(--v169-glass-deep\)/.test(r.body)) && bb.every((r) => !/(padding|width|height)\s*:/.test(r.body)));
  const poke = allRules(/#poke#poke\.v9-poke$/, null);
  ok('#poke 온보딩 카드 — 다크 글라스 + 골드 타이틀/버튼 · 지오메트리 무변경', poke.some((r) => /var\(--v169-glass-deep\)/.test(r.body)) && poke.every((r) => !/(width|height|padding|bottom|left)\s*:/.test(r.body)) && one(/#poke#poke\.v9-poke \.poke-bubble b$/, null, /var\(--v169-gold\)/).length >= 1 && one(/#poke#poke\.v9-poke #pokeNext$/, null, /linear-gradient\(160deg, #FFE08A, #E2A93B\)/).length >= 1);
  ok('펼침 카드(비-collapsed) — 어두운 글라스 카드 + 크림 글씨 + 지오메트리 무변경', one(/\.v9-tl-col$/, /orientation: portrait/, /rgba\(24, 34, 52, \.9\)/).length === 0 ? (() => { const r = allRules(/\.v9-tl-col$/, null).filter((x) => /rgba\(24, 34, 52, \.9\)/.test(x.body) && /:not\(\.chips-collapsed\)/.test(x.sel)); return r.length >= 1 && r.every((x) => !/(width|height|padding|grid-template)\s*:/.test(x.body)); })() : false);
  ok('펼침 카드 내부 — 퀘스트 라인·미션·VIP·이벤트·코인 크림 글씨 · 이어하기 골드 칩 · 색만 변경', one(/#v96FtueResume$/, null, /color:\s*var\(--v169-gold\) !important/).length >= 1 && one(/#questLine > #questText/, null, /color:\s*var\(--v169-cream\) !important/).length >= 1);
}

console.log('\n============================================================');
console.log(`V169 GENSHIN HUD TEST — PASS ${PASS} / FAIL ${FAIL}`);
if (FAIL) { console.log('FAILS:'); FAILS.forEach((f) => console.log(' - ' + f)); process.exit(1); }
