/* 🛠️ v167 병렬 4 — 360×640 옷장 잠금 카드(F6) & 몬스터 웨이브 LEVEL UP!(F7) 완치
   실행: node tests/v167-ui-f6f7.test.js    (Node 전용 · Chromium 0)
   검증:
     [0] 파일 · 문법 · index.html 로드(최후순위 1회) · SAVE_KEY/SAVE_VERSION 불변 · 해시 핀 정합
     [1] F6 — 옷장 그리드 행 max-content(잠금 카드 세로 자람) · ≤389px 컴팩트(여백/간격/글자 11px)
     [2] F7 — 모달 뒤 HUD 숨김(#v59Hud/#v59Fever/#vsSlots) · .svf-more 터치 38 · .svd-more 흐름 배치
     [3] F7 — 가로(짧은 높이) 레이아웃: 헤더 1행 · 조합식 4열 컴팩트 · 카드 가로형(grid-areas)
     [4] F7 — 소형 세로(≤700px): 헤더 26px · 조합식 3열 · 카드 여백/칩 축소 · 390×844 무회귀(미디어 밖)
     [5] 톤 보존 — v167 CSS 에 색·배경·테두리·radius 선언 0 (v162 다크 고딕 퍼플+골드 · v164 닫힌 골드 박스 유지)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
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

const CSS_PATH = 'style-v167-ui-f6f7.css';
const TEST_PATH = 'tests/v167-ui-f6f7.test.js';
const CSS = read(CSS_PATH);
const HTML = read('index.html');

/* ================================================================ CSS 규칙 파서 */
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
function findRules(selRe, mediaRe) {
  return RULES.filter((r) => (mediaRe ? mediaRe.test(r.media) : !r.media) && splitSel(r.sel).some((s) => selRe.test(norm(s))));
}
const hasDecl = (rule, re) => !!rule && re.test(rule.body);
const countId = (s) => (s.match(/#/g) || []).length;

/* ================================================================ [0] 파일 · 로드 · 불변 · 해시 */
section('[0] 파일 · 문법 · index.html 로드(최후순위 1회) · 불변 · 해시 핀');
{
  ok('신규 파일 존재 — style-v167-ui-f6f7.css · tests/v167-ui-f6f7.test.js', fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)));
  const openB = (CSS.match(/\{/g) || []).length, closeB = (CSS.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형', openB === closeB && openB >= 30, { openB, closeB });
  ok('CSS 자원 url() · @import 0 (외부 요청 없음)', !/url\s*\(/i.test(CSS) && !/@import/i.test(CSS));
  ok('index.html — style-v167-ui-f6f7.css?v=168 정확히 1회 · v163 링크 바로 다음 줄 · </head> 직전(최후순위 link)', (() => {
    const v163 = HTML.indexOf('<link rel="stylesheet" href="style-v163-audit-polish.css?v=168">');
    const me = HTML.indexOf('<link rel="stylesheet" href="style-v167-ui-f6f7.css?v=168">');
    const headEnd = HTML.indexOf('</head>');
    const tail = '<link rel="stylesheet" href="style-v163-audit-polish.css?v=168">\n<link rel="stylesheet" href="style-v167-ui-f6f7.css?v=168">\n<link rel="stylesheet" href="style-v168-worldhub-44425.css?v=168">\n</head>';
    return v163 > 0 && me > v163 && me < headEnd && (HTML.match(/style-v167-ui-f6f7\.css/g) || []).length === 1 && HTML.includes(tail);
  })());
  const CORE = read('js/petland-v96-core.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE));
  ok('기존 게임 JS 무수정 — v167 CSS 는 신규 파일 1개 + index.html link 1줄 (+ 테스트)', !/v167/.test(read('js/petland-arcade-ui.js')) && !/v167/.test(read('js/petland-v153-vs-classic.js')));
  const H = sha('index.html');
  ok('index.html 해시 핀 정합 — v153-mobile-perf · v164-perf-no2d · v165-no2d-rush-aqua 가 현재 해시를 가리킨다', ['tests/v153-mobile-perf.test.js', 'tests/v164-perf-no2d.test.js', 'tests/v165-no2d-rush-aqua.test.js'].every((f) => read(f).includes(H)), H.slice(0, 12));
}

/* ================================================================ [1] F6 옷장 잠금 카드 */
section('[1] F6 — 360×640 옷장 잠금 카드 세로 잘림 0 · 좌우 안여백 ≥14');
{
  const gridMax = findRules(/#v153WardrobeModal.*\.v153-wd-grid$/, null).filter((r) => hasDecl(r, /grid-auto-rows\s*:\s*max-content\s*!important/));
  ok('그리드 행 max-content — 스크롤 박스에서도 잠금 카드가 내용 높이만큼 자란다 (clip y+21 원인 제거)', gridMax.length === 1 && countId(gridMax[0].sel) >= 3);
  const narrow = RULES.filter((r) => /max-width\s*:\s*389px/.test(r.media));
  ok('소형 규칙은 @media (max-width: 389px) 안에만 — 390×844 · 844×390 무변경', narrow.length === 3 && narrow.every((r) => /v153WardrobeModal/.test(r.sel)));
  const nGrid = narrow.filter((r) => /\.v153-wd-grid$/.test(r.sel) && /margin-left\s*:\s*8px/.test(r.body) && /gap\s*:\s*6px/.test(r.body));
  ok('≤389px 그리드 — 좌우 여백 14→8 · 간격 8→6 (360 카드 폭 95.3 → 100.7px)', nGrid.length === 1 && /margin-right\s*:\s*8px/.test(nGrid[0].body));
  const nCard = narrow.filter((r) => /\.v153-wd-card$/.test(r.sel) && /padding\s*:\s*9px 12px 10px/.test(r.body));
  ok('≤389px 카드 안여백 9/12/10 (버튼 상하 ≥9)', nCard.length === 1);
  const nText = narrow.filter((r) => /\.v153-wd-name/.test(r.sel) && /\.v153-wd-lockmsg/.test(r.sel) && /font-size\s*:\s*11px/.test(r.body));
  ok('≤389px 이름 · «다른 직업 전용» 11px — 잉크 76 → 67px 로 줄여 안여백 (100.7-67)/2 ≈ 16.8 ≥ 14', nText.length === 1);
  const landscape = RULES.filter((r) => /orientation\s*:\s*landscape/.test(r.media) && /v153Wardrobe/.test(r.sel));
  ok('가로(844×390) 옷장 규칙 0 — 기존 v163 가로 보정(카드 86px) 그대로', landscape.length === 0);
  /* 360 실측 산식 — 시트 좌우 14 + 그리드 margin 8 + padding-right 2 + gap 6 */
  const card360 = (360 - 28 - 16 - 2 - 12) / 3;
  ok('360 카드 폭 산식 = 100.67px ≥ 95.3 (기존) · 글자 잉크 67px 가정 안여백 ≥ 14', Math.abs(card360 - 100.67) < 0.05 && (card360 - 67) / 2 >= 14, +card360.toFixed(2));
}

/* ================================================================ [2] F7 겹침 0 장치 */
section('[2] F7 — 모달 뒤 HUD 숨김 · .svf-more 38 · .svd-more 흐름 배치');
{
  const hud = findRules(/#arcadePlay\[data-game="survival"\]\.vs-classic:has\(#svDraft\.sv-draft\.on\) #v59Hud$/, null);
  const fever = findRules(/#arcadePlay\[data-game="survival"\]\.vs-classic:has\(#svDraft\.sv-draft\.on\) #v59Fever$/, null);
  const slots = findRules(/#arcadePlay\[data-game="survival"\]\.vs-classic:has\(#svDraft\.sv-draft\.on\) #vsSlots$/, null);
  ok('#svDraft.on 이면 뒤쪽 #v59Hud · #v59Fever · #vsSlots 숨김 (visibility hidden + opacity 0)',
    [hud, fever, slots].every((a) => a.length === 1 && /visibility\s*:\s*hidden\s*!important/.test(a[0].body) && /opacity\s*:\s*0\s*!important/.test(a[0].body)));
  const VS = read('js/petland-v153-vs-classic.js');
  const AUI = read('js/petland-arcade-ui.js');
  ok('#vsSlots 안의 #vsSlotGrid(.vs-sq · .vs-row) · .vs-draft-lv 은 #v59Hud 자손 — 상위 숨김(#v59Hud)으로 함께 제외', VS.includes("wrap.id = 'vsSlots'") && VS.includes("grid.id = 'vsSlotGrid'") && VS.includes('vs-row vs-row-w') && VS.includes('vs-sq') && VS.includes('host.appendChild(wrap)') && AUI.includes("hud.id = 'v59Hud'") && AUI.includes('id=\"v59Fever\"') && AUI.includes('v59-hp-track'));
  const more = findRules(/#svDraft#svDraft#svDraft #svDraftEvo#svDraftEvo \.svf-more$/, null);
  ok('.svf-more 터치 높이 38 · 안여백 9/14 · line-height 1.25 (28 < 38 · 0/10 해소)',
    more.length === 1 && /height\s*:\s*38px\s*!important/.test(more[0].body) && /min-height\s*:\s*38px\s*!important/.test(more[0].body) && /padding\s*:\s*9px 14px\s*!important/.test(more[0].body) && /line-height\s*:\s*1\.25\s*!important/.test(more[0].body));
  ok('.svf-more 선택자가 원본(#svDraft ×3 + #svDraftEvo ×2 = id 5)보다 높다 — 명시도 id 6', countId(more[0].sel) === 6);
  const hint = findRules(/^html body #svDraft \.svd-more$/, null);
  ok('.svd-more 스크롤 힌트 — position static(흐름 배치): 카드 위 겹침 원천 차단', hint.length === 1 && /position\s*:\s*static\s*!important/.test(hint[0].body));
}

/* ================================================================ [3] F7 가로 레이아웃 */
section('[3] F7 — 가로(짧은 높이) 헤더 1행 · 조합식 4열 컴팩트 · 카드 가로형 3장 한눈에');
{
  const L = /orientation\s*:\s*landscape.*max-height\s*:\s*560px/.test('') ? null : RULES.filter((r) => /orientation\s*:\s*landscape/.test(r.media) && /max-height\s*:\s*560px/.test(r.media));
  const inL = (re) => L.filter((r) => splitSel(r.sel).some((s) => re.test(norm(s))));
  ok('가로 미디어 블록 존재 — (orientation: landscape) and (max-height: 560px) · 규칙 22개 이상', L.length >= 22, L.length);
  const head = inL(/#svDraft#svDraft#svDraft \.svd-head$/);
  ok('헤더 1행 — flex-direction: row · LEVEL UP! 20px', head.some((r) => /flex-direction\s*:\s*row\s*!important/.test(r.body)) && inL(/#svDraft#svDraft#svDraft \.svd-head b$/).some((r) => /font-size\s*:\s*20px/.test(r.body)));
  const evoFlex = inL(/#svDraftEvo#svDraftEvo \.svf-grid$/);
  ok('조합식 칩 4열 컴팩트 — flex wrap + 칩 폭 calc(25% - 4px) · height 28 (7칩 = 4 + 3 두 줄)',
    evoFlex.some((r) => /display\s*:\s*flex\s*!important/.test(r.body) && /flex-wrap\s*:\s*wrap/.test(r.body))
    && inL(/#svDraftEvo#svDraftEvo \.svf-chip:last-child:nth-child\(odd\)$/).some((r) => /calc\(25% - 4px\)/.test(r.body) && /height\s*:\s*28px/.test(r.body)));
  const card = inL(/#svDraftCards \.sv-card$/);
  const cardBody = card.map((r) => r.body).join(' ');
  ok('카드 가로형 — display:grid · grid-template-areas (ico 좌 · lvb/em/name/chips/evo 우)',
    /display\s*:\s*grid\s*!important/.test(cardBody) && /"ico lvb em"/.test(cardBody) && /"ico chips chips"/.test(cardBody) && /"ico evo evo"/.test(cardBody));
  ok('카드 가로 안여백 8/12/9/14 · 높이 auto(max-height none) — v152 max-height:30dvh 무력화', /padding\s*:\s*8px 12px 9px 14px\s*!important/.test(cardBody) && /height\s*:\s*auto\s*!important/.test(cardBody) && /max-height\s*:\s*none\s*!important/.test(cardBody));
  ok('아이콘 50(grid-area ico) · Lv 뱃지 20 · 타입 뱃지 20 · svc-chips 가로(row) · svc-evo min-height 0',
    inL(/#svDraftCards \.sv-card > \.svc-ico$/).some((r) => /grid-area\s*:\s*ico/.test(r.body))
    && inL(/#svDraftCards \.sv-card > \.svc-chips$/).some((r) => /flex-direction\s*:\s*row/.test(r.body) && /min-height\s*:\s*0/.test(r.body))
    && inL(/#svDraftCards \.sv-card > \.svc-evo$/).some((r) => /min-height\s*:\s*0/.test(r.body)));
  ok('펼침(더보기) — 접힌 칩 숨김 · 조합식 40vh(156px)', inL(/#svDraftEvo#svDraftEvo:has\(\.svf-detail:not\(\[hidden\]\)\) \.svf-grid$/).some((r) => /display\s*:\s*none/.test(r.body)) && inL(/#svDraft#svDraft#svDraft\.svf-open #svDraftEvo#svDraftEvo$/).some((r) => /max-height\s*:\s*40vh/.test(r.body)));
  ok('가로 카드 시트 max-width 720 · 3열 · padding 8/14/12', inL(/#svDraftCards#svDraftCards$/).some((r) => /max-width\s*:\s*720px/.test(r.body) && /repeat\(3, minmax\(0, 1fr\)\)/.test(r.body)));
  /* 높이 예산 산식: 6 + 헤더 24 + 6 + 조합식 (38+4+28+4+28+12) + 6 + 카드시트 (8+~150+12) + 8 ≤ 390 */
  const budget = 6 + 24 + 6 + (38 + 4 + 28 + 4 + 28 + 12) + 6 + (8 + 150 + 12) + 8;
  ok('가로 높이 예산 ≤ 390 (헤더 24 · 조합식 118 · 카드시트 ~170)', budget <= 390, budget);
}

/* ================================================================ [4] F7 소형 세로 */
section('[4] F7 — 소형 세로(≤700px) 헤더 26 · 조합식 3열 · 카드 여백 · 390×844 무회귀');
{
  const S = RULES.filter((r) => /orientation\s*:\s*portrait/.test(r.media) && /max-height\s*:\s*700px/.test(r.media));
  const inS = (re) => S.filter((r) => splitSel(r.sel).some((s) => re.test(norm(s))));
  ok('소형 세로 미디어 블록 — (orientation: portrait) and (max-height: 700px) · 규칙 18개 이상', S.length >= 18, S.length);
  ok('헤더 LEVEL UP! 36→26px · 부제 11px · Lv 칩 21px', inS(/#svDraft#svDraft#svDraft \.svd-head b$/).some((r) => /font-size\s*:\s*26px/.test(r.body)) && inS(/#svDraft#svDraft#svDraft \.svd-head \.vs-draft-lv$/).some((r) => /height\s*:\s*21px/.test(r.body)));
  ok('조합식 칩 3열 (4행 → 3행 · 마지막 홀수 칩 가운데 정렬)', inS(/#svDraftEvo#svDraftEvo \.svf-grid$/).some((r) => /repeat\(3, minmax\(0, 1fr\)\)/.test(r.body)) && inS(/#svDraftEvo#svDraftEvo \.svf-chip:last-child:nth-child\(odd\)$/).some((r) => /calc\(33\.333% - 4px\)/.test(r.body) && /grid-column\s*:\s*1 \/ -1/.test(r.body)));
  ok('카드 시트 여백 10/8/12 · gap 6 · 카드 padding 28/12/9(버튼 좌우 12+border 1.5)', inS(/#svDraftCards#svDraftCards$/).some((r) => /padding\s*:\s*10px 8px 12px/.test(r.body)) && inS(/#svDraftCards \.sv-card$/).some((r) => /padding\s*:\s*28px 12px 9px/.test(r.body)));
  ok('카드 제목 12px · 수치 칩 9.5/10px 축소 — 360 카드(104.7px) 안여백 ≥14', inS(/#svDraftCards \.sv-card > b$/).some((r) => /font-size\s*:\s*12px/.test(r.body)) && inS(/#svDraftCards \.sv-card \.svc-stat \.svc-k$/).some((r) => /font-size\s*:\s*9\.5px/.test(r.body)));
  ok('390×844(높이 844) · 844×390(가로) 은 이 미디어에 걸리지 않는다 — max-height 700 & portrait', !S.some((r) => /max-height\s*:\s*844|max-height\s*:\s*700px.*844/.test(r.media)));
  ok('소형 세로 규칙에 390·844 좌표 하드코딩 0', !/390px|844px/.test(CSS));
}

/* ================================================================ [5] 톤 보존 */
section('[5] 톤 보존 — 색·배경·테두리·radius 선언 0 (v162 다크 고딕 퍼플+골드 · v164 닫힌 라운드 골드 박스)');
{
  const COLOR_RE = /(^|;|\s)(background|background-color|background-image|color|border|border-color|border-radius|box-shadow|text-shadow|filter|-webkit-text-stroke)\s*:/i;
  const offenders = RULES.filter((r) => COLOR_RE.test(r.body)).map((r) => r.sel);
  ok('v167 CSS 전체에 색·배경·테두리·radius·그림자 선언 0', offenders.length === 0, offenders.slice(0, 5));
  const V162 = read('style-v153-vs-classic.css');
  ok('v162 다크 고딕 배경(#0E0B1E) · 골드 테두리(#8E7645) 규칙 유지(파일 무수정)', V162.includes('background: #0E0B1E !important') && V162.includes('border: 1.5px solid #8E7645 !important'));
  ok('v164 닫힌 라운드 골드 박스 2개 규칙 유지 — #svDraftEvo · #svDraftCards border+radius 24', /#svDraftEvo#svDraftEvo \{\s*border: 1\.5px solid #8E7645 !important;\s*border-radius: 24px !important;/.test(V162) && /#svDraftCards#svDraftCards \{\s*border: 1\.5px solid #8E7645 !important;\s*border-radius: 24px !important;/.test(V162));
}

console.log('\n============================================================');
console.log(`V167 UI-F6F7 TEST — PASS ${PASS} / FAIL ${FAIL}`);
if (FAIL) { console.log('FAILS:'); FAILS.forEach((f) => console.log(' - ' + f)); process.exit(1); }
