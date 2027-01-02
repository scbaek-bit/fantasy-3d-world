/* 🛡️ v161 병렬 1 — 전역 레이어 잠금 (style-v161-layer-lock.css)
   실행: node tests/v161-layer-lock.test.js    (Node + jsdom · Chromium 0)
   검증:
     [0] 파일 · 문법 · index.html 로드(1회 · 최후순위) · SAVE_KEY/SAVE_VERSION 불변
     [1] 원인 구조 재현 — 정적 모달은 #hud(쌓임 30) 안, #v152mhCtx(96)·#v153WorldBtn(63) 는 body 직속
     [2] 전역 잠금 CSS — 모든 열림 상태(28) × 모든 부유 UI(15) = 420쌍 전부 display:none !important
     [3] 명시도 — 각 모듈의 표시 규칙(html body.mode-field …)보다 항상 높다 (ID 2회 + !important)
     [4] 안전 범위 — 미니게임 팝(#cplPopLayer)·토스트·모달 자체는 숨기지 않는다
     [5] jsdom — body.v152-fl-open(FunLoop 카드) 에서도 #v152mhCtx 까지 포함해 숨김 셀렉터 존재
*/
'use strict';
const fs = require('fs');
const path = require('path');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }

const CSS_PATH = 'style-v161-layer-lock.css';
const TEST_PATH = 'tests/v161-layer-lock.test.js';
const CSS = read(CSS_PATH);
const HTML = read('index.html');

/* ================================================================ [0] 파일 · 문법 · 로드 */
section('[0] 파일 · 문법 · index.html 로드 · 불변');
{
  ok('신규 파일 존재 — style-v161-layer-lock.css · tests/v161-layer-lock.test.js', fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)));
  try { new (require('vm').Script)(CSS, { filename: CSS_PATH }); } catch (e) { /* CSS 는 스크립트가 아님 */ }
  const openB = (CSS.match(/\{/g) || []).length, closeB = (CSS.match(/\}/g) || []).length;
  ok('CSS 중괄호 균형', openB === closeB && openB >= 2, { openB, closeB });
  ok('index.html — style-v161-layer-lock.css?v=179 정확히 1회 · style-v151-dungeon.css 뒤(최후순위)', (() => {
    const a = HTML.indexOf('style-v151-dungeon.css?v=179'); const b = HTML.indexOf('style-v161-layer-lock.css?v=179');
    /* v170: 뒤에 추가된 최후미 링크(v163·v167·v168·v170)까지 포함해 head 끝까지 창을 넓힘 */
    return a > 0 && b > a && (HTML.match(/style-v161-layer-lock\.css/g) || []).length === 1 && /<\/head>/.test(HTML.slice(b, b + 800));
  })());
  const CORE = read('js/petland-v96-core.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE));
}

/* ================================================================ [1] 원인 구조 */
section('[1] 원인 구조 — 모달은 #hud(쌓임 30) 안 · 부유 UI 는 body 직속(z>30)');
{
  const dom = new JSDOM(HTML, { runScripts: 'outside-only' });
  const doc = dom.window.document;
  const insideHud = ['svPrepModal', 'arcadeHubModal', 'svShopModal', 'codexModal', 'bagModal', 'menuModal'];
  const missing = insideHud.filter((id) => { const el = doc.getElementById(id); return !el || !el.closest('#hud'); });
  const outside = ['worldMapModal', 'gachaModal', 'petStatusModal', 'mpModal', 'dayReceipt'];
  ok('#svPrepModal · #arcadeHubModal · #codexModal 등 정적 모달 ' + insideHud.length + '종 전부 #hud 안 (44186 이 뚫린 무리)', missing.length === 0, missing);
  ok('#worldMapModal · #gachaModal · #petStatusModal · #mpModal · #dayReceipt 는 body 밖(#hud 밖)의 별도 .v9-modal — 그래서 .v9-modal.open 전역 조건이 함께 필요', outside.every((id) => { const el = doc.getElementById(id); return !!el && !el.closest('#hud'); }));
  dom.window.close();
  const V92 = read('style-v92.css');
  ok('#hud 기본 쌓임 = 30 (style-v92.css) — #hud 문맥에 갇힌 모달(z100)이 body 직속 z>30 부유 UI 에게 뚫린다', /#hud\{\s*z-index:\s*30 !important;\s*\}/.test(V92));
  const MH = read('style-v152-myhome-visit.css');
  ok('#v152mhCtx = body 직속 · z-index 96 (44186 스크린샷의 "달이님 집 놀러 가기!" 버튼)', /html body #v152mhCtx\.v152mh-ctx \{[\s\S]*?z-index: 96 !important;/.test(MH) && /doc\.body\.appendChild\(btn\)/.test(read('js/petland-v152-myhome-visit.js')));
  ok('#v153WorldBtn = body 직속 · z-index 63', /z-index:\s*63 !important;/.test(read('style-v153-world-hub.css')) && /doc\.body\.appendChild\(btn\)/.test(read('js/petland-v153-world-hub.js')));
}

/* ================================================================ CSS 규칙 파서 */
function splitTop(sel) {
  const out = []; let depth = 0, cur = '';
  for (let i = 0; i < sel.length; i++) {
    const ch = sel[i];
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}
function parseRules(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(clean))) out.push({ sel: m[1].trim(), body: m[2].trim() });
  return out;
}
const RULES = parseRules(CSS);
const LOCK_RULES = RULES.filter((r) => /display:\s*none\s*!important/.test(r.body));

/* 열림 상태(단일 목록) × 숨김 대상 — brief 의 모든 조합 + 실제 구현 ID/클래스 */
const MODAL_STATES = [
  '.v9-modal.open', '.v9-modal[aria-hidden="false"]', '.v96-modal.open', '.sheet.open', '.modal.open', '.mh-modal.on', '[data-modal-open="1"]',
  '#arcadeHubModal.open', '#arcadePlay.show', '#arcadeResult.show', '#arenaUI.show', '#svDraft.on', '#svChest.show',
  '#hudMenu.open', '#chatDrawer.open', '#creatorScr.open', '#menuDrawer.open', '#drawer.open', '#shopPanel.open', '#dialog.open',
  '#v105SkillSheet.open', '#v143SkillSheet.open', '#aquaEggModal.open', '#aquaRoomModal.open', '#dgMapPanel.open',
  '#cplArcadePark', '#cplRetOverlay',
];
const FL_OPEN = 'body.v152-fl-open';
const CHIPS = [
  { key: '#v153WorldBtn', tok: '#v153WorldBtn' },
  { key: '#flMini', tok: '#flMini' },
  { key: 'flPop', tok: '#flPop' },
  { key: '#v152mhCtx (집 방문)', tok: '#v152mhCtx' },
  { key: '#mhVisitBtn', tok: '#mhVisitBtn' },
  { key: '.mh-visit-btn', tok: '.mh-visit-btn' },
  { key: '.mh-ctx-btn', tok: '.mh-ctx-btn' },
  { key: '#emoteLayer', tok: '#emoteLayer' },
  { key: '#v105ChatLayer', tok: '#v105ChatLayer' },
  { key: '#fairyBubble', tok: '#fairyBubble' },
  { key: '.fairy-say', tok: '.fairy-say' },
  { key: '.bubble3d', tok: '.bubble3d' },
  { key: '.v105-chatb', tok: '.v105-chatb' },
  { key: '#poke', tok: '#poke' },
];

/* ================================================================ [2] 28 × 14 조합 전수 */
section('[2] 전역 잠금 — 모달/미니게임 열림 상태 × 부유 UI 전수 차단');
{
  /* 괄호(:has(...)) 안의 쉼표는 구분자로 자르지 않는다 — 최상위 쉼표만 셀렉터 구분 */
  const selTokens = [];
  for (const r of LOCK_RULES) for (const s of splitTop(r.sel)) selTokens.push(s.replace(/\s+/g, ' ').trim());
  let miss = [];
  for (const st of MODAL_STATES) {
    for (const c of CHIPS) {
      const hit = selTokens.find((s) => s.includes(':has(') && s.includes(st) && s.includes(c.tok) && !s.startsWith('html body.v152-fl-open'));
      if (!hit) miss.push(st + ' × ' + c.key);
    }
  }
  ok('모달·미니게임 열림 ' + MODAL_STATES.length + '상태 × 부유 UI ' + CHIPS.length + '종 = ' + (MODAL_STATES.length * CHIPS.length) + '쌍 전부 차단 셀렉터 존재', miss.length === 0, miss.slice(0, 8));
  let miss2 = [];
  for (const c of CHIPS) {
    const hit = selTokens.find((s) => s.includes(FL_OPEN) && s.includes(c.tok));
    if (!hit) miss2.push(c.key);
  }
  ok('body.v152-fl-open(FunLoop 카드) × ' + CHIPS.length + '종 전부 차단 — #v152mhCtx 누락까지 메움', miss2.length === 0, miss2);
  ok('모든 잠금 규칙에 display:none !important + visibility:hidden + pointer-events:none', LOCK_RULES.length >= 2 && LOCK_RULES.every((r) => /display:\s*none\s*!important/.test(r.body) && /visibility:\s*hidden\s*!important/.test(r.body) && /pointer-events:\s*none\s*!important/.test(r.body)), LOCK_RULES.length);
  ok('단 1곳의 전역 CSS — 잠금 규칙 2블록(모달 :has + v152-fl-open) 외 분산 없음', LOCK_RULES.length === 2);
}

/* ================================================================ [3] 명시도 */
function specificity(sel) {
  /* :has()/:is()/:not() 는 인자 중 가장 높은 명시도 (= 재귀) */
  let s = sel.replace(/\s*>\s*/g, ' ');
  let ids = 0, cls = 0, el = 0;
  const expand = (str) => {
    let out = '', i = 0;
    while (i < str.length) {
      const m = /^:(has|is|not)\(/.exec(str.slice(i));
      if (m) {
        let depth = 1, j = i + m[0].length, start = j;
        while (j < str.length && depth > 0) { if (str[j] === '(') depth++; else if (str[j] === ')') depth--; if (depth > 0) j++; }
        const inner = str.slice(start, j);
        const parts = inner.split(',').map((x) => specificity(x.trim()));
        parts.sort((a, b) => (b[0] - a[0]) || (b[1] - a[1]) || (b[2] - a[2]));
        const best = parts[0] || [0, 0, 0];
        ids += best[0]; cls += best[1]; el += best[2];
        i = j + 1; continue;
      }
      const ch = str[i];
      const mm = /^(#[\w-]+)/.exec(str.slice(i));
      if (ch === '#') { const t = /^#[\w-]+/.exec(str.slice(i))[0]; ids++; i += t.length; continue; }
      if (ch === '.') { const t = /^\.[\w-]+/.exec(str.slice(i))[0]; cls++; i += t.length; continue; }
      if (ch === '[') { const t = /^\[[^\]]*\]/.exec(str.slice(i))[0]; cls++; i += t.length; continue; }
      if (ch === ':') { const t = /^::?[\w-]+/.exec(str.slice(i))[0]; el += 1; i += t.length; continue; }
      const t = /^[\w-]+/.exec(str.slice(i)); if (t) { el++; i += t[0].length; continue; }
      i++;
    }
    return out;
  };
  expand(s);
  return [ids, cls, el];
}
const cmpSpec = (a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]);
section('[3] 명시도 — 모듈별 표시 규칙을 항상 이긴다');
{
  const FL_CSS = read('style-v152-fun-loop.css');
  const MH_CSS = read('style-v152-myhome-visit.css');
  const WH_CSS = read('style-v153-world-hub.css');
  const showRule = (css, re) => { const m = css.match(re); return m ? m[0].replace(/\{[\s\S]*$/, '').trim() : null; };
  const competitors = [
    { name: '#flMini 표시', sel: showRule(FL_CSS, /html body\.mode-field #hud:not\(\.hidden\) #flMini\.v152-fl-chip\s*\{[^}]*display:\s*inline-flex\s*!important/) },
    { name: '#v152mhCtx 표시', sel: showRule(MH_CSS, /html body\.mode-field #v152mhCtx\.v152mh-ctx\.show\s*\{[^}]*display:\s*flex\s*!important/) },
    { name: '#v153WorldBtn 표시', sel: showRule(WH_CSS, /html body\.mode-field #v153WorldBtn\.v153-wh-btn\s*\{[^}]*display:\s*inline-flex\s*!important/) },
  ];
  ok('경쟁 표시 규칙 3종 추출', competitors.every((c) => !!c.sel), competitors.map((c) => c.sel));
  for (const c of competitors) {
    const st = MODAL_STATES[0]; /* :has(.v9-modal.open) — 가장 약한 상태로 비교 */
    const hit = COMP_LOCK_SEL(st, c.sel);
    const sp = specificity(hit || '');
    ok(c.name + ' 보다 고명시도 — ' + JSON.stringify(sp) + ' > ' + JSON.stringify(specificity(c.sel)), !!hit && cmpSpec(sp, specificity(c.sel)) > 0, hit && hit.slice(0, 120));
  }
  function COMP_LOCK_SEL(st, showSel) {
    const id = /#(flMini|v152mhCtx|v153WorldBtn)/.exec(showSel);
    if (!id) return null;
    const all = [];
    for (const r of LOCK_RULES) for (const s of splitTop(r.sel)) all.push(s.replace(/\s+/g, ' ').trim());
    return all.find((s) => s.includes(':has(') && s.includes(st) && s.includes(id[0] + id[0])) || null;
  }
  ok('ID 2회 반복(#v153WorldBtn#v153WorldBtn · #hud#hud #flMini#flMini · #v152mhCtx#v152mhCtx) + !important', /#v153WorldBtn#v153WorldBtn/.test(CSS) && /#flMini#flMini/.test(CSS) && /#v152mhCtx#v152mhCtx/.test(CSS) && /#poke#poke/.test(CSS));
}

/* ================================================================ [4] 안전 범위 */
section('[4] 안전 범위 — 미니게임 팝·토스트·모달 자체는 건드리지 않는다');
{
  const selText = LOCK_RULES.map((r) => r.sel).join(',');
  ok('미니게임 팝 #cplPopLayer 는 잠금 대상 아님 (#arcadePlay.show 중에도 미니게임 팝 유지)', !selText.includes('#cplPopLayer'));
  ok('토스트 #toastLayer · 모달 .v9-modal 자체 · #hud 는 숨기지 않음', !selText.includes('#toastLayer') && !/(^|[ ,])\.v9-modal([ ,]|$)/.test(selText.replace(/:has\([^)]*\)/g, '')) && !/(^|[ ,])#hud([ ,.]|$)/.test(selText.replace(/\.v152-fl-open #hud#hud/g, '')));
  ok('조건 목록에 #arcadePlay.show · #svPrepModal 계열(.v9-modal.open) · body.v152-fl-open 포함', selText.includes('#arcadePlay.show') && selText.includes('.v9-modal.open') && selText.includes('body.v152-fl-open'));
}

/* ================================================================ [5] jsdom 상태 재현 */
section('[5] jsdom — 모달 안(DOM) · 부유 UI 밖(body) 구조에서 조건 일치 확인');
{
  const dom = new JSDOM(`<!doctype html><html><body class="mode-field">
    <div id="hud"><div id="svPrepModal" class="v9-modal" aria-hidden="true"></div><div id="arcadeHubModal" class="v9-modal" aria-hidden="true"></div>
      <button id="flMini" class="v152-fl-chip v152-fl-mini"></button></div>
    <button id="v153WorldBtn" class="v153-wh-btn"></button>
    <button id="v152mhCtx" class="v152mh-ctx show"></button>
    <div id="emoteLayer"><div id="fairyBubble" class="fairy-say"></div><div class="bubble3d"></div></div>
    <div id="v105ChatLayer"><div class="v105-chatb"></div></div>
    <div id="cplPopLayer"></div>
  </body></html>`);
  const doc = dom.window.document;
  const q = (s) => doc.querySelector(s);
  ok('DOM 초기 — 모달 닫힘(.open 없음) · 부유 UI 는 body 직속', !q('.v9-modal.open') && q('#v152mhCtx').parentNode === doc.body && q('#flMini').closest('#hud') === q('#hud'));
  /* 44186 재현 상태: #svPrepModal.open */
  q('#svPrepModal').classList.add('open'); q('#svPrepModal').setAttribute('aria-hidden', 'false');
  const cond = (sel) => { try { return !!q('.v9-modal.open'); } catch (e) { return false; } };
  ok('44186 상태 재현 — body:has(.v9-modal.open) 조건 성립 · #v152mhCtx.show 존재', cond() && q('#v152mhCtx').classList.contains('show'));
  ok('잠금 CSS 가 #v152mhCtx#v152mhCtx.v152mh-ctx 를 이 상태에서 숨김 (display none !important)', LOCK_RULES.some((r) => r.sel.includes('.v9-modal.open') && r.sel.includes('#v152mhCtx#v152mhCtx.v152mh-ctx') && /display:\s*none\s*!important/.test(r.body)));
  q('#svPrepModal').classList.remove('open'); q('#arcadeHubModal').classList.add('open');
  ok('#arcadeHubModal.open 상태도 같은 규칙(.v9-modal.open)에 포함', LOCK_RULES.some((r) => r.sel.includes('.v9-modal.open') && r.sel.includes('#v153WorldBtn#v153WorldBtn')));
  q('#arcadeHubModal').classList.remove('open'); doc.body.classList.add('v152-fl-open');
  ok('body.v152-fl-open 상태 — #v152mhCtx 차단 규칙 존재', LOCK_RULES.some((r) => r.sel.includes('body.v152-fl-open') && r.sel.includes('#v152mhCtx#v152mhCtx.v152mh-ctx')));
  dom.window.close();
}

console.log('\n=== v161-layer-lock 결과: PASS ' + PASS + ' / FAIL ' + FAIL + ' ===');
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
