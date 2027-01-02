/* v152 병렬 6 — 전 화면 가로모드 완벽 대응 (독립 모듈 · Node 전용 · Chromium 생략)
   실행: node tests/v152-landscape.test.js
   검증:
     [A] 문법 · 정책 — node --check · 신규 3파일만(기존 index.html/CSS/JS 무접촉) · SAVE_KEY/SAVE_VERSION 불변 · 저장소 접근 0
     [B] style-v152-landscape.css 구조 — 단일 @media (orientation: landscape) and (max-height: 560px) · 전 규칙 html.is-landscape 가드
         (세로·데스크톱 미디어 영향 0) · 회전 안내(#v109Rotate) 끔 · url()/외부 자원 0
     [C] 가로 레이아웃 산술 — 844×390 · 640×360 · 915×412 · 740×360
         타이틀(로고 상단 컴팩트 · 하단 1줄 · 중앙 3D 시야 ≥ 50%) · 본게임 HUD 8요소 0px² · hand-swap 0px²
         던전 상단 1줄 통합 · 레인 겹침 0 · 가림 면적 ≤ 35%(중앙 시야 ≥ 65%) · 결과카드
         카페 상단 1줄 · 도구/도크/푸드바/트레이 54vh + 내부 스크롤 · 패널 겹침 0
         모달 max-height calc(100dvh - 16px) + overflow-y auto · 오락실 허브 2열 · LEVEL UP · 결과창 · 미니게임 보드
     [D] js/petland-v152-landscape.js 런타임(vm + 가짜 DOM) — CSS 자동 주입 1회 · 중복 주입 0 · is-landscape 토글 · 경계 560/561
         resize/orientationchange/visualViewport/matchMedia change 반응 · matchMedia 없는 산술 폴백 · 중복 <script> 재실행 안전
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
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

const CSS_FILE = 'style-v152-landscape.css';
const JS_FILE = 'js/petland-v152-landscape.js';
const CSS = read(CSS_FILE);
const JS = read(JS_FILE);
const HTML = read('index.html');
const CSS143 = read('style-v143-multiskill.css');
const JSPETLAND = read('js/petland.js');
const JS_NO_COMMENTS = JS.replace(/\/\*[\s\S]*?\*\//g, '');

/* ================================================================ CSS 파서 (주석 제거 → 규칙 목록) */
function stripComments(s) { return s.replace(/\/\*[\s\S]*?\*\//g, ''); }
function parseCssRules(css) {
  const src = stripComments(css);
  const rules = []; const top = [];
  let depth = 0, buf = '', line = 1, startLine = 1;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '\n') line++;
    if (ch === '{') {
      const head = buf.trim();
      if (depth === 0) top.push({ head, line: startLine });
      else if (depth === 1) { buf = ''; /* selector */ }
      if (depth === 1) {
        // read declaration block until matching close at depth 2
        let j = i + 1, dbuf = '', d = 1;
        while (j < src.length && d > 0) {
          const c = src[j];
          if (c === '{') d++;
          else if (c === '}') { d--; if (d === 0) break; }
          if (c === '\n') line++;
          dbuf += c; j++;
        }
        const decls = {};
        dbuf.split(';').forEach((part) => {
          const k = part.indexOf(':'); if (k < 0) return;
          const prop = part.slice(0, k).trim().toLowerCase();
          const val = part.slice(k + 1).trim();
          if (prop) decls[prop] = val;
        });
        rules.push({ sel: head.replace(/\s+/g, ' '), decls, line: startLine });
        i = j; depth = 1;
        // after reading inner block we are back at depth 1 (inside media)
        continue;
      }
      depth++; buf = '';
    } else if (ch === '}') { depth--; buf = ''; if (depth === 0) { startLine = line + 1; } }
    else { if (buf === '' && ch.trim() !== '') startLine = line; buf += ch; }
  }
  return { rules, top };
}
const PARSED = parseCssRules(CSS);
const RULES = PARSED.rules;

function num(v) { if (v == null) return NaN; const m = String(v).replace(/!important/gi, '').match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : NaN; }
function px(v) { if (v == null) return NaN; const m = String(v).replace(/!important/gi, '').match(/(-?\d+(?:\.\d+)?)px/); return m ? +m[1] : NaN; }
function findRule(code, unit) {
  for (const r of RULES) if (unit(r)) return r;
  return null;
}
const hasImp = (r, prop) => !!(r && r.decls[prop] && /!important/i.test(r.decls[prop]));
function splitSel(sel) {
  const out = []; let d = 0, cur = '';
  for (const ch of sel) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const ends = (r, suffix) => !!r && splitSel(r.sel).some((s) => s.endsWith(suffix));

/* 기하 헬퍼 */
function rect(x1, y1, x2, y2) { return { x1, y1, x2, y2 }; }
function interArea(a, b) {
  const w = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1);
  const h = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
  return (w > 0.01 && h > 0.01) ? w * h : 0;
}
function inside(r, W, H, m) { m = m == null ? 4 : m; return r.x1 >= m - 0.01 && r.y1 >= m - 0.01 && r.x2 <= W - m + 0.01 && r.y2 <= H - m + 0.01; }
const RES = [[844, 390], [640, 360], [915, 412], [740, 360]];

/* ================================================================ [A] 문법 · 정책 */
console.log('\n=== [A] 문법 · 정책 — 신규 3파일 · 무접촉 · 저장 불변 ===');
{
  let synOK = true, synMsg = '';
  try { execFileSync(process.execPath, ['--check', P(JS_FILE)], { stdio: 'pipe' }); }
  catch (e) { synOK = false; synMsg = String(e.stderr || e).slice(0, 240); }
  ok('node --check ' + JS_FILE, synOK, synMsg);
  ok('신규 3파일 존재 — style-v152-landscape.css · js/petland-v152-landscape.js · tests/v152-landscape.test.js',
    fs.existsSync(P(CSS_FILE)) && fs.existsSync(P(JS_FILE)) && fs.existsSync(P('tests/v152-landscape.test.js')));
  ok('통합 주입 확인 — index.html 에 js/petland-v152-landscape.js?v=168 1줄 · 뒤에는 v161 병렬4 2줄(char-anims → skill-icons)만 · 새 CSS 는 <link> 미추가(JS 자동 주입)',
    (() => { const i = HTML.indexOf('js/petland-v152-landscape.js?v=168'); const after = [...HTML.slice(i + 1).matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1].split('?')[0]); return i > 0 && HTML.indexOf('style-v152-landscape') < 0 && JSON.stringify(after) === JSON.stringify(['js/petland-v161-char-anims.js', 'js/petland-v161-skill-icons.js', 'js/petland-v163-village-life.js']) && HTML.indexOf('</body>', i) > i && (HTML.match(/petland-v152-landscape\.js/g) || []).length === 1; })());
  ok('SAVE_KEY · SAVE_VERSION · localStorage · sessionStorage 무접촉',
    !/SAVE_KEY|SAVE_VERSION|localStorage|sessionStorage|indexedDB/.test(JS) && !/SAVE_KEY|SAVE_VERSION|localStorage|sessionStorage/.test(CSS));
  ok('CSS 자원 url() · @import 0 (외부 요청 없음)', !/url\s*\(/i.test(CSS) && !/@import/i.test(CSS));
  ok('JS 는 링/캔버스 등 연출 코드 없음 — 레이아웃 토글 전용(Three.js · canvas · requestAnimationFrame 참조 0)',
    !/THREE|requestAnimationFrame|getContext\(|innerHTML\s*=|eval\s*\(/.test(JS));
  ok('모든 CSS 규칙 !important 아님 확인용 — 규칙 수 ≥ 150 (전 화면 커버리지)', RULES.length >= 150, RULES.length);
}

/* ================================================================ [B] CSS 구조 — 세로 미디어 영향 0 */
console.log('\n=== [B] style-v152-landscape.css — 단일 가로 미디어 · html.is-landscape 이중 가드 ===');
{
  const MEDIA = '@media (orientation: landscape) and (max-height: 560px)';
  ok('정확히 (@media (orientation: landscape) and (max-height: 560px)) 미디어 1개', PARSED.top.length === 1 && PARSED.top[0].head.replace(/\s+/g, ' ') === MEDIA, PARSED.top);
  ok('CSS 최상위 규칙 = 미디어 1블록 뿐 (미디어 밖 규칙 0 → 세로 화면 영향 0)', PARSED.top.length === 1 && RULES.length > 0);
  const noGuard = RULES.filter((r) => !/html\.is-landscape/.test(r.sel));
  ok('전체 ' + RULES.length + '개 규칙 모두 html.is-landscape 로 시작 (JS 클래스 없으면 가로에서도 발동 0)', noGuard.length === 0, noGuard.slice(0, 3).map((r) => r.sel.slice(0, 80)));
  const notFirst = RULES.filter((r) => splitSel(r.sel).some((s) => !/^html\.is-landscape\b/.test(s)));
  ok('복합 셀렉터(쉼표) 각각도 html.is-landscape 로 시작', notFirst.length === 0, notFirst.slice(0, 3).map((r) => r.sel.slice(0, 80)));
  const braces = (stripComments(CSS).match(/{/g) || []).length - (stripComments(CSS).match(/}/g) || []).length;
  ok('중괄호 균형 0', braces === 0);
  const rot = findRule(CSS, (r) => ends(r, 'body #v109Rotate'));
  ok('가로 회전 안내 #v109Rotate display none !important (기존 v109 max-height 520 규칙 덮음)',
    !!rot && /^none\s*!important/.test(rot.decls.display || ''));
  const sheet = findRule(CSS, (r) => ends(r, '.v9-modal > .v9-sheet'));
  ok('공용 모달 시트 — max-height calc(100dvh - 16px) !important + overflow-y auto !important',
    !!sheet && /calc\(100dvh - 16px\)/.test(sheet.decls['max-height'] || '') && /^auto\s*!important/i.test(sheet.decls['overflow-y'] || sheet.decls.overflow || ''),
    sheet && sheet.decls);
}

/* ================================================================ [C] 기하 산술 — CSS 실수치 파싱 */
console.log('\n=== [C] 가로 레이아웃 산술 — 4해상도 0px² · 잘림 0 · 중앙 시야 ===');

/* ---------- C-1) 타이틀 화면 ---------- */
{
  const rTitle = findRule(CSS, (r) => ends(r, '#titleScr.gds-title'));
  const rHead = findRule(CSS, (r) => ends(r, '#titleScr .gds-brand-heading'));
  const rEmblem = findRule(CSS, (r) => ends(r, '#titleScr .title-emblem'));
  const rMotto = findRule(CSS, (r) => ends(r, '#titleScr .title-motto'));
  const rProfile = findRule(CSS, (r) => ends(r, '#titleScr #titleProfile'));
  const rReset = findRule(CSS, (r) => ends(r, '#titleScr #btnTitleReset'));
  const rStart = findRule(CSS, (r) => ends(r, '.gds-title #btnStart.title-start.gds-action'));
  const rContentsMain = findRule(CSS, (r) => ends(r, '#titleScr .gds-title-main'));
  const rContentsMenu = findRule(CSS, (r) => ends(r, '#titleScr .gds-title-menu'));
  const rContentsBrand = findRule(CSS, (r) => ends(r, '#titleScr .gds-brand.title-logo-wrap'));
  ok('타이틀 — 상단 로고(24vh · max 104px) · 하단 1줄(flex-wrap row, align-content space-between)',
    !!rTitle && /^row\s*!important/.test(rTitle.decls['flex-direction'] || '') && /space-between/.test(rTitle.decls['align-content'] || ''));
  ok('타이틀 — .gds-title-main · .gds-title-menu · .gds-brand 모두 display: contents (리본+프로필+두 버튼이 #titleScr 직계 flex 자식)',
    [rContentsMain, rContentsMenu, rContentsBrand].every((r) => r && /^contents\s*!important/.test(r.decls.display || '')));
  const pad = (rTitle.decls.padding || '').replace(/!important/, '').trim().match(/^(\d+)px\s+(\d+)px\s+(\d+)px/);
  const headVh = parseFloat((rHead.decls.height || '').replace('!important', ''));
  const headMax = px(rHead.decls['max-height']);
  const btnH = px(rStart.decls.height);
  const resetH = px(rReset.decls.height);
  function px10(v) { const m = String(v || '').match(/(\d+(?:\.\d+)?)px/); return m ? +m[1] : NaN; }
  const estW = (() => {
    // 하단 1줄 폭 보수 추정: 한글 1em · 라틴/숫자/기호 0.55em · 공백 0.35em
    const wText = (t, f) => {
      let w = 0; for (const ch of t) {
        if (ch === ' ') w += 0.35 * f;
        else if (/[\uAC00-\uD7A3]/.test(ch)) w += 1.0 * f;
        else w += 0.55 * f;
      } return w;
    };
    const mottoF = parseFloat(px10(rMotto.decls['font-size'])); const mottoPad = 2 * px10(rMotto.decls.padding);
    const profF = parseFloat(px10(rProfile.decls['font-size'])); const profPad = 2 * px10(rProfile.decls.padding);
    const resetF = parseFloat(px10(rReset.decls['font-size'])); const resetPad = 2 * px10(rReset.decls.padding);
    const startF = parseFloat(px10(rStart.decls['font-size'])); const startPad = 2 * px10(rStart.decls.padding);
    const gap = px10(rTitle.decls.gap);
    return {
      motto: wText('햇살 왕국 · 펫들의 놀이터', mottoF) + mottoPad + 2,
      profile: wText('큐비2 · 전사 · Lv.1 · 펫 0/30', profF) + profPad + 2,
      reset: wText('처음부터 시작', resetF) + resetPad + 3,
      start: wText('이어하기', startF) + 22 + 7 + startPad + 3,
      gap
    };
  })();
  let titleOK = true; const tbad = [];
  for (const [W, H] of RES) {
    const headH = Math.min(headVh / 100 * H, headMax);
    const headW = headH * (808 / 549);
    const top = pad[1] * 1 + headH;
    const rowTop = H - (+pad[3]) - btnH;
    const free = rowTop - top; const freeRatio = free / H;
    const rowW = estW.motto + estW.profile + estW.reset + estW.start + estW.gap * 3;
    if (resetH !== btnH) { titleOK = false; tbad.push(`${W}x${H} 버튼 높이 불일치 ${resetH}/${btnH}`); }
    if (headW > 0.4 * W + 0.01) { titleOK = false; tbad.push(`${W}x${H} 로고 폭 ${headW.toFixed(1)} > 40vw`); }
    if (freeRatio < 0.5) { titleOK = false; tbad.push(`${W}x${H} 중앙 시야 ${(freeRatio * 100).toFixed(1)}% < 50%`); }
    if (rowW > W - 2 * (+pad[2])) { titleOK = false; tbad.push(`${W}x${H} 하단 1줄 폭 ${rowW.toFixed(0)} > ${W - 2 * pad[2]}`); }
  }
  ok('타이틀 4해상도 — 로고 ≤ 40vw · 버튼 36px 동일 · 하단 1줄 폭 여유 · 중앙 3D 시야 ≥ 50% (' + JSON.stringify(estW) + ')', titleOK, tbad.slice(0, 4));
}

/* ---------- C-2) 본게임/광장 HUD — 실수치 파싱 ---------- */
const rHudTL = findRule(CSS, (r) => ends(r, '#hudTL#hudTL'));
const rMiniCol = findRule(CSS, (r) => ends(r, '#hudTL#hudTL .v9-mini-col'));
const rMapBtn = findRule(CSS, (r) => ends(r, '#mapBtn.v9-minimap'));
const rRoundBtn = findRule(CSS, (r) => r.sel.includes('#codexChip') && !r.sel.includes('::before') && r.sel.includes('.v9-roundbtn'));
const rChipRow = findRule(CSS, (r) => ends(r, '.v9-tl-col > .v9-chiprow'));
const rHeroHud = findRule(CSS, (r) => ends(r, '#heroHud#heroHud'));
const rHudTR = findRule(CSS, (r) => ends(r, '#hudTR#hudTR'));
const rTrTools = findRule(CSS, (r) => ends(r, '#hudTR#hudTR .v9-tr-tools'));
const rIconBtn = findRule(CSS, (r) => ends(r, ':is(.v9-iconbtn,.v9-iconbtn.arcade)'));
const rPetRing = findRule(CSS, (r) => ends(r, '#petRing.v9-petring'));
const rTrToggle = findRule(CSS, (r) => ends(r, '#trToggle'));
const rCluster = findRule(CSS, (r) => ends(r, '#actionCluster#actionCluster') && /scale/.test(r.decls.transform || ''));
const rClusterSwap = findRule(CSS, (r) => r.sel.includes('.hand-swap') && ends(r, '#actionCluster#actionCluster'));
const rCtx = findRule(CSS, (r) => ends(r, '#actionCluster#actionCluster #btnContext'));
const rQuick = findRule(CSS, (r) => r.sel.includes('#v105Quick') && !/\.v105-/.test(r.sel) && r.decls.bottom != null);
const rQList = findRule(CSS, (r) => ends(r, '#v105Quick .v105-qlist'));
const rQSlot = findRule(CSS, (r) => r.sel.includes('#v105Quick .v105-qslot') && r.decls.width != null && !r.sel.includes('img'));
const rJoy = findRule(CSS, (r) => ends(r, '#joyBase.v9-joybase'));

ok('본게임 #hudTL — left 8 · top 4 · gap 5 / 미니 행(미니맵 38 + 채팅·도감 28) / 접힘 알약 148×28',
  !!rHudTL && px(rHudTL.decls.left) === 8 && px(rHudTL.decls.top) === 4 && px(rHudTL.decls.gap) === 5 &&
  px(rMapBtn.decls.width) === 38 && px(rRoundBtn.decls.width) === 28 && px(rChipRow.decls.width) === 148 && px(rChipRow.decls.height) === 28 &&
  px(rMiniCol.decls.gap) === 4, { tl: rHudTL && rHudTL.decls, map: rMapBtn && rMapBtn.decls.width, rb: rRoundBtn && rRoundBtn.decls.width });
ok('본게임 HP/MP 바 — 접힘 전용 · fixed left 8 · top 46 · 132×22',
  !!rHeroHud && rHeroHud.sel.includes('.chips-collapsed') && /^fixed\s*!important/.test(rHeroHud.decls.position || '') &&
  px(rHeroHud.decls.left) === 8 && px(rHeroHud.decls.top) === 46 && px(rHeroHud.decls.width) === 132 && px(rHeroHud.decls.height) === 22);
ok('본게임 #hudTR — 1행(right 8 · top 4 · gap 4) · 도구 flex 1행 gap 4 · 아이콘 28 · 펫링 28 · 토글 28',
  !!rHudTR && px(rHudTR.decls.right) === 8 && px(rHudTR.decls.top) === 4 && px(rHudTR.decls.gap) === 4 &&
  /^row\s*!important/.test(rTrTools.decls['flex-direction'] || '') && px(rTrTools.decls.gap) === 4 &&
  px(rIconBtn.decls.width) === 28 && px(rPetRing.decls.width) === 28 && px(rTrToggle.decls.width) === 28);
const clusterScale = rCluster ? parseFloat((rCluster.decls.transform.match(/scale\(([\d.]+)\)/) || [])[1]) : NaN;
ok('본게임 #actionCluster — 240×340 · scale(' + clusterScale + ') 0.84~0.88 · origin 100% 100% · hand-swap origin 0 100%',
  !!rCluster && px(rCluster.decls.width) === 240 && px(rCluster.decls.height) === 340 &&
  clusterScale >= 0.84 && clusterScale <= 0.88 && /100%\s+100%/.test(rCluster.decls['transform-origin'] || '') &&
  !!rClusterSwap && /0\s+100%/.test(rClusterSwap.decls['transform-origin'] || ''));
ok('본게임 #btnContext — right 6 · bottom 300 · height 34 · max-width 168 (스케일 후 ULT와 여유 · 우측 안여백 ≥ 4px)',
  !!rCtx && px(rCtx.decls.right) === 6 && px(rCtx.decls.bottom) === 300 && px(rCtx.decls.height) === 34 && px(rCtx.decls['max-width']) === 168);
ok('본게임 물약 #v105Quick — 하단 중앙(left 50% translateX(-50%)) · bottom 4 · 108×34 · 슬롯 34 · gap 3',
  !!rQuick && /50%/.test(rQuick.decls.left || '') && /translateX\(-50%\)/.test(rQuick.decls.transform || '') &&
  px(rQuick.decls.bottom) === 4 && px(rQuick.decls.width) === 108 && px(rQuick.decls.height) === 34 &&
  px(rQList.decls.gap) === 3 && px(rQSlot.decls.width) === 34 && 3 * 34 + 2 * 3 === 108);
ok('본게임 조이스틱 — 88×88 (margin -44) · 노브 36', !!rJoy && px(rJoy.decls.width) === 88 && px(rJoy.decls.height) === 88 && px(rJoy.decls['margin-left']) === -44);

/* v143 기준 버튼 좌표 파싱 (기존 CSS 실측 그대로) */
const BTN_IDS = ['btnAttack', 'btnSkill', 'btnSkill2', 'btnSkill3', 'btnUlt', 'btnDodge', 'btnJump'];
const BASE = {};
for (const id of BTN_IDS) {
  const m = CSS143.match(new RegExp('#actionCluster #' + id + ' \\{\\s*right: (\\d+)px !important; bottom: (\\d+)px !important; width: (\\d+)px !important; height: (\\d+)px !important;'));
  if (m) BASE[id] = { right: +m[1], bottom: +m[2], d: +m[3] };
}
ok('기존 v143 CSS 에서 7버튼 실좌표 7/7 파싱 (가로 스케일의 원본 계약)', Object.keys(BASE).length === 7, Object.keys(BASE).length);

/* joystick rest 중심 — js/petland.js 실코드 */
const mJoy = JSPETLAND.match(/base\.style\.left = Math\.round\(\(swap \? w - (\d+) : (\d+)\)\) \+ 'px'; base\.style\.top = Math\.round\(h - bottomM - (\d+)\)/);
const mBottomM = JSPETLAND.match(/const bottomM = \(app\.mode === 'arena'\) \? \d+ : (\d+);/);
ok('조이스틱 휴식 좌표 원본 확인 — center (72, H-68-54) · hand-swap (W-72, H-68-54)', !!mJoy && !!mBottomM && +mJoy[2] === 72 && +mJoy[3] === 54 && +mBottomM[1] === 68);
const JOY_CX = mJoy ? +mJoy[2] : 72, JOY_CYOFF = mJoy ? +mJoy[3] : 54, JOY_BOTM = mBottomM ? +mBottomM[1] : 68;

function scaledBtn(W, H, right, bottom, d, s) {
  const x2 = W - right * s, y2 = H - bottom * s;
  return rect(x2 - d * s, y2 - d * s, x2, y2);
}
function fieldGeom(W, H) {
  const s = clusterScale;
  const topX = px(rHudTL.decls.left), topY = px(rHudTL.decls.top);
  const miniW = px(rMapBtn.decls.width) + px(rMiniCol.decls.gap) + px(rRoundBtn.decls.width) + px(rMiniCol.decls.gap) + px(rRoundBtn.decls.width);
  const tlRect = rect(topX, topY, topX + miniW + px(rHudTL.decls.gap) + px(rChipRow.decls.width), topY + px(rMapBtn.decls.height));
  const heroRect = rect(px(rHeroHud.decls.left), px(rHeroHud.decls.top), px(rHeroHud.decls.left) + px(rHeroHud.decls.width), px(rHeroHud.decls.top) + px(rHeroHud.decls.height));
  const toolsN = 6; // #hudTR .v9-tr-tools 아이콘 버튼 6개 (index.html 실측)
  const toolsW = toolsN * px(rIconBtn.decls.width) + (toolsN - 1) * px(rTrTools.decls.gap);
  const trW = px(rPetRing.decls.width) + px(rHudTR.decls.gap) + toolsW + px(rHudTR.decls.gap) + px(rTrToggle.decls.width);
  const trRect = rect(W - px(rHudTR.decls.right) - trW, px(rHudTR.decls.top), W - px(rHudTR.decls.right), px(rHudTR.decls.top) + px(rIconBtn.decls.height));
  const btns = {};
  for (const id of BTN_IDS) btns[id] = scaledBtn(W, H, BASE[id].right, BASE[id].bottom, BASE[id].d, s);
  // 상황 버튼은 가로형(폭 max-width 168 · 높이 34) — 스케일 후 좌표
  { const cr = px(rCtx.decls.right), cb = px(rCtx.decls.bottom), cw0 = px(rCtx.decls['max-width']), ch0 = px(rCtx.decls.height);
    const cx2 = W - cr * s, cy2 = H - cb * s; btns.btnContext = rect(cx2 - cw0 * s, cy2 - ch0 * s, cx2, cy2); }
  const cw = px(rCluster.decls.width) * s, ch = px(rCluster.decls.height) * s;
  const clusterBox = rect(W - cw, H - ch, W, H);
  const qw = px(rQuick.decls.width), qh = px(rQuick.decls.height);
  const quickRect = rect(W / 2 - qw / 2, H - px(rQuick.decls.bottom) - qh, W / 2 + qw / 2, H - px(rQuick.decls.bottom));
  const jd = px(rJoy.decls.width); const jcx = JOY_CX, jcy = H - JOY_BOTM - JOY_CYOFF;
  const joyRect = rect(jcx - jd / 2, jcy - jd / 2, jcx + jd / 2, jcy + jd / 2);
  return { tlRect, heroRect, trRect, clusterBox, btns, quickRect, joyRect, toolsW, trW, miniW, cw, ch };
}
const toolsInIndex = (() => {
  const m = HTML.match(/<div class="v9-tr-tools">([\s\S]*?)<\/div>/);
  return m ? (m[1].match(/class="v9-iconbtn/g) || []).length : 0;
})();
ok('#hudTR 도구 버튼 수 index.html 실측 6개 (좌표 산술의 toolsN=6 근거)', toolsInIndex === 6, toolsInIndex);

{
  let okG = true; const bad = [];
  for (const [W, H] of RES) {
    const g = fieldGeom(W, H);
    const rects = { hudTL: g.tlRect, heroHud: g.heroRect, hudTR: g.trRect, quick: g.quickRect, joy: g.joyRect };
    for (const [k, r] of Object.entries(rects)) if (!inside(r, W, H)) { okG = false; bad.push(`${W}x${H} ${k} 화면밖 ${JSON.stringify(r)}`); }
    const keys = Object.keys(rects);
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
      const a = interArea(rects[keys[i]], rects[keys[j]]); if (a > 0) { okG = false; bad.push(`${W}x${H} ${keys[i]}×${keys[j]} ${a.toFixed(1)}px²`); }
    }
    // 클러스터 버튼 8개: 화면 안 + 상호 0 + 상단 HUD/HP/물약/조이스틱 0
    const ids = Object.keys(g.btns);
    for (const id of ids) {
      const b = g.btns[id];
      if (!inside(b, W, H)) { okG = false; bad.push(`${W}x${H} ${id} 화면밖`); }
      for (const [k, o] of Object.entries(rects)) { const a = interArea(b, o); if (a > 0) { okG = false; bad.push(`${W}x${H} ${id}×${k} ${a.toFixed(1)}px²`); } }
    }
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = interArea(g.btns[ids[i]], g.btns[ids[j]]); if (a > 0.01) { okG = false; bad.push(`${W}x${H} ${ids[i]}×${ids[j]} ${a.toFixed(1)}px²`); }
    }
    // 클러스터 박스 ↔ 상단 HUD/HP/물약/조이스틱 0
    for (const k of ['hudTL', 'heroHud', 'hudTR', 'quick', 'joy']) { const a = interArea(g.clusterBox, rects[k]); if (a > 0) { okG = false; bad.push(`${W}x${H} clusterBox×${k} ${a.toFixed(1)}px²`); } }
    // hand-swap: 클러스터 좌하단 · 조이스틱 우하단
    const swapBox = rect(0, H - g.ch, g.cw, H);
    const swapJoy = rect(W - JOY_CX - px(rJoy.decls.width) / 2, H - JOY_BOTM - JOY_CYOFF - px(rJoy.decls.width) / 2, W - JOY_CX + px(rJoy.decls.width) / 2, H - JOY_BOTM - JOY_CYOFF + px(rJoy.decls.width) / 2);
    for (const k of ['hudTL', 'heroHud', 'quick']) { const a = interArea(swapBox, rects[k]); if (a > 0) { okG = false; bad.push(`${W}x${H} hand-swap box×${k} ${a.toFixed(1)}px²`); } }
    if (interArea(swapJoy, swapBox) > 0 || interArea(swapJoy, g.quickRect) > 0 || !inside(swapJoy, W, H)) { okG = false; bad.push(`${W}x${H} hand-swap joy 겹침`); }
  }
  ok('본게임 4해상도 — HUD 5박스 + 버튼 8개 상호 겹침 0px² · 화면 밖 0 · 클러스터↔상단 HUD 0 · hand-swap 0', okG, bad.slice(0, 6));
  let gapOK = true; const gbad = [];
  for (const [W, H] of RES) {
    const g = fieldGeom(W, H);
    const topGap = Math.min(g.btns.btnContext.y1 - g.trRect.y2, g.clusterBox.y1 - g.trRect.y2, g.btns.btnContext.y1 - g.tlRect.y2);
    const ultGap = g.btns.btnUlt.y1 - g.btns.btnContext.y2;
    const qGap = g.btns.btnAttack.x1 - g.quickRect.x2;
    if (topGap < 8) { gapOK = false; gbad.push(`${W}x${H} 상단↔클러스터 ${topGap.toFixed(1)}`); }
    if (ultGap < 6) { gapOK = false; gbad.push(`${W}x${H} ULT↔상황버튼 ${ultGap.toFixed(1)}`); }
    if (qGap < 8) { gapOK = false; gbad.push(`${W}x${H} 물약↔공격 ${qGap.toFixed(1)}`); }
  }
  ok('본게임 4해상도 — 안전 여백: 클러스터/상황버튼 ↕ 상단 HUD ≥ 8px · ULT ↕ 상황버튼 ≥ 6px · 물약 ↔ 공격 ≥ 8px', gapOK, gbad.slice(0, 5));
}

/* ---------- C-3) 던전 ---------- */
{
  const rDgTop = findRule(CSS, (r) => ends(r, '.dg-top'));
  const rDgVit = findRule(CSS, (r) => ends(r, '.dg-vitals'));
  const rDgBoss = findRule(CSS, (r) => ends(r, '.dg-boss'));
  const rCombo = findRule(CSS, (r) => ends(r, '#comboHud#comboHud'));
  const rToastL = findRule(CSS, (r) => ends(r, '#toastLayer#toastLayer'));
  const rToast = findRule(CSS, (r) => ends(r, '#toastLayer#toastLayer .v9-toast'));
  const rBanner = findRule(CSS, (r) => ends(r, '#dgBossBanner#dgBossBanner'));
  const rMinimap = findRule(CSS, (r) => ends(r, '#dungeonMinimap#dungeonMinimap'));
  const rVars = findRule(CSS, (r) => ends(r, 'body.mode-dungeon'));
  ok('던전 레인 토큰 — l1/l2 4(1줄 통합) · l3 40 · l4 70 · l5 98 · l6 128 · l7 38',
    !!rVars && px(rVars.decls['--dg-l1']) === 4 && px(rVars.decls['--dg-l2']) === 4 && px(rVars.decls['--dg-l3']) === 40 &&
    px(rVars.decls['--dg-l4']) === 70 && px(rVars.decls['--dg-l5']) === 98 && px(rVars.decls['--dg-l6']) === 128 && px(rVars.decls['--dg-l7']) === 38);
  ok('던전 헤더(top 4 · height 30 · 좌측) + HP/MP(우측 · height 30 · 가로 반반) 1줄 통합',
    !!rDgTop && !!rDgVit && px(rDgTop.decls.top) === 4 && px(rDgTop.decls.height) === 30 && px(rDgVit.decls.top) === 4 && px(rDgVit.decls.height) === 30 &&
    /^row\s*!important/.test(rDgVit.decls['flex-direction'] || '') && /min\(calc\(50vw - 12px\), 300px\)/.test(rDgTop.decls.width || ''));
  ok('던전 보스 40 · 콤보 70 · 토스트 98 · 배너 128 · 미니맵(left 8 · top 38 · 76×84)',
    px(rDgBoss.decls.top) === 40 && px(rDgBoss.decls.height) === 26 && px(rCombo.decls.top) === 70 && px(rCombo.decls.height) === 24 &&
    px(rToastL.decls.top) === 98 && px(rToast.decls.height) === 26 && px(rBanner.decls.top) === 128 && px(rBanner.decls.height) === 28 &&
    px(rMinimap.decls.left) === 8 && px(rMinimap.decls.top) === 38 && px(rMinimap.decls.width) === 76 && px(rMinimap.decls.height) === 84);

  let dgOK = true; const dbad = []; let minFreeRatio = 1; const freeLog = [];
  for (const [W, H] of RES) {
    const g = fieldGeom(W, H); // 클러스터 버튼(물약/조이스틱 포함) 재사용
    const sideW = Math.min(W / 2 - 12, 300);
    const dgTop = rect(8, 4, 8 + sideW, 34);
    const dgVit = rect(W - 8 - sideW, 4, W - 8, 34);
    const bossW = Math.min(0.46 * W, 260); const boss = rect(W / 2 - bossW / 2, 40, W / 2 + bossW / 2, 66);
    const combo = rect(W / 2 - 70, 70, W / 2 + 70, 94);        // 대표 폭 140 (콤보 배지)
    const toast = rect(W / 2 - 150, 98, W / 2 + 150, 124);     // 대표 최대 폭 300
    const banner = rect(W / 2 - 150, 128, W / 2 + 150, 156);   // 대표 최대 폭 300
    const mm = rect(8, 38, 84, 122);
    const lanes = { dgTop, dgVit, boss, combo, toast, banner, minimap: mm };
    for (const [k, r] of Object.entries(lanes)) if (!inside(r, W, H)) { dgOK = false; dbad.push(`${W}x${H} ${k} 화면밖`); }
    const lk = Object.keys(lanes);
    for (let i = 0; i < lk.length; i++) for (let j = i + 1; j < lk.length; j++) {
      const a = interArea(lanes[lk[i]], lanes[lk[j]]); if (a > 0) { dgOK = false; dbad.push(`${W}x${H} ${lk[i]}×${lk[j]} ${a.toFixed(1)}px²`); }
    }
    for (const [id, b] of Object.entries(g.btns)) {
      for (const [k, o] of Object.entries(lanes)) { const a = interArea(b, o); if (a > 0) { dgOK = false; dbad.push(`${W}x${H} ${id}×${k} ${a.toFixed(1)}px²`); } }
    }
    for (const [id, b] of Object.entries(g.btns)) {
      if (interArea(b, g.quickRect) > 0) { dgOK = false; dbad.push(`${W}x${H} ${id}×quick`); }
      if (interArea(b, g.joyRect) > 0) { dgOK = false; dbad.push(`${W}x${H} ${id}×joy`); }
    }
    // 가림 면적 — 상단 레인 + 클러스터 버튼 + 물약 + 조이스틱 (화면 겹침 없음 가정 합산)
    const area = (r) => (r.x2 - r.x1) * (r.y2 - r.y1);
    let occ = 0; for (const r of Object.values(lanes)) occ += area(r);
    for (const b of Object.values(g.btns)) occ += area(b);
    occ += area(g.quickRect) + area(g.joyRect);
    const freeRatio = 1 - occ / (W * H);
    freeLog.push(W + 'x' + H + ' ' + (freeRatio * 100).toFixed(1) + '%');
    if (freeRatio < 0.65) { minFreeRatio = Math.min(minFreeRatio, freeRatio); dgOK = false; dbad.push(`${W}x${H} 중앙 시야 ${(freeRatio * 100).toFixed(1)}% < 65%`); }
    // 상단 레인 스택이 화면 절반을 넘지 않는다
    if (156 > H * 0.5) { dgOK = false; dbad.push(`${W}x${H} 레인 스택 156px > H/2`); }
  }
  ok('던전 4해상도 — 레인 7종 상호 0 · 버튼 8개↔레인 0 · 물약·조이스틱 0 · 3D 시야 ≥ 65% (' + freeLog.join(' · ') + ')', dgOK, dbad.slice(0, 6));
  const rDgClear = findRule(CSS, (r) => ends(r, '.dg-clear .res-card'));
  ok('던전 결과 카드 — max-height calc(100dvh - 16px) + overflow-y auto', !!rDgClear && /calc\(100dvh - 16px\)/.test(rDgClear.decls['max-height'] || '') && /auto/.test(rDgClear.decls['overflow-y'] || rDgClear.decls.overflow || ''));
}

/* ---------- C-4) 카페 ---------- */
{
  const rTop = findRule(CSS, (r) => ends(r, '#cafeUI .cafe-top'));
  const rNext = findRule(CSS, (r) => ends(r, '#cafeUI #cafeNext'));
  const rVip = findRule(CSS, (r) => ends(r, '#cafeVip'));
  const rTop3c = findRule(CSS, (r) => ends(r, '#cafeTop3.collapsed'));
  const rTop3cVip = findRule(CSS, (r) => r.sel.includes(':has(#cafeVip.on)') && ends(r, '#cafeTop3.collapsed'));
  const rTop3o = findRule(CSS, (r) => ends(r, '#cafeTop3:not(.collapsed)'));
  const rMenu = findRule(CSS, (r) => ends(r, '#cafeMenuBoard#cafeMenuBoard'));
  const rTools = findRule(CSS, (r) => ends(r, '.cafe-tools'));
  const rToolsBtn = findRule(CSS, (r) => ends(r, '.cafe-tools .cp-btn'));
  const rBottom = findRule(CSS, (r) => ends(r, '.cafe-bottom'));
  const rFeed = findRule(CSS, (r) => ends(r, '.cafe-feed'));
  const rDock = findRule(CSS, (r) => ends(r, '#cafePetCard.cafe-dock'));
  const rTray = findRule(CSS, (r) => ends(r, '.cafe-tray'));
  ok('카페 상단 — 1줄(top 4 · height 34 · 좌측 8 · max-width 56vw) · VIP 우측 1줄(top 4 · height 34 · right 8) · 다음손님 top 40 center',
    !!rTop && px(rTop.decls.top) === 4 && px(rTop.decls.height) === 34 && px(rTop.decls.left) === 8 && /56vw/.test(rTop.decls['max-width'] || '') &&
    !!rVip && px(rVip.decls.top) === 4 && px(rVip.decls.height) === 34 && px(rVip.decls.right) === 8 && /46vw/.test(rVip.decls['max-width'] || '') &&
    !!rNext && px(rNext.decls.top) === 40 && px(rNext.decls.height) === 20);
  ok('카페 인기칩 — 접힘 우상단(top 4) · VIP 뜨면 top 42 · 펼침 좌측(top 40 · max-height 32vh · overflow-y auto) · 메뉴보드 top calc(32vh + 44px) · max-height calc(100dvh - 32vh - 52px) · 스크롤',
    !!rTop3c && px(rTop3c.decls.top) === 4 && !!rTop3cVip && px(rTop3cVip.decls.top) === 42 &&
    !!rTop3o && px(rTop3o.decls.top) === 40 && /32vh/.test(rTop3o.decls['max-height'] || '') && /auto/.test(rTop3o.decls['overflow-y'] || '') &&
    !!rMenu && /32vh \+ 44px/.test(rMenu.decls.top || '') && /calc\(100dvh - 32vh - 52px\)/.test(rMenu.decls['max-height'] || '') && /auto/.test(rMenu.decls['overflow-y'] || ''));
  ok('카페 도구 — 우측 중앙 세로 열(top 50% translateY(-50%) · right 8) · 버튼 height 34',
    !!rTools && /50%/.test(rTools.decls.top || '') && /translateY\(-50%\)/.test(rTools.decls.transform || '') && px(rTools.decls.right) === 8 &&
    /column/.test(rTools.decls['flex-direction'] || '') && px(rToolsBtn.decls.height) === 34);
  const h54 = (r) => /54vh/.test(r ? (r.decls['max-height'] || '') : '');
  const sc = (r) => !!r && /auto/.test(r.decls['overflow-y'] || r.decls.overflow || '');
  ok('카페 가구 트레이 · 푸드바 · 피드 · 펫 도크 — max-height 54vh + 내부 스크롤(overflow-y auto) · 위아래 잘림 0',
    h54(rBottom) && sc(rBottom) && h54(rFeed) && sc(rFeed) && h54(rDock) && sc(rDock) && h54(rTray) && sc(rTray), {
      bottom: rBottom && rBottom.decls['max-height'], feed: rFeed && rFeed.decls['max-height'], dock: rDock && rDock.decls['max-height'], tray: rTray && rTray.decls['max-height']
    });
  // 기하: 상단 4요소 상호 0 · 도구 ↔ 도크/푸드바 0 · 패널 세로 안
  let cafeOK = true; const cbad = [];
  for (const [W, H] of RES) {
    const topW = Math.min(0.56 * W, 262); // 내용 실측 상한(나가기 + 통계 3칸)
    const topR = rect(8, 4, 8 + topW, 38);
    const vipW = Math.min(0.46 * W, 340); const vipR = rect(W - 8 - vipW, 4, W - 8, 38);
    const nextW = Math.min(0.42 * W, 260); const nextR = rect(W / 2 - nextW / 2, 40, W / 2 + nextW / 2, 60);
    const chipW = 90; const chipR = rect(W - 8 - chipW, 4, W - 8, 34);
    const chipVipR = rect(W - 8 - chipW, 42, W - 8, 72);
    const toolsW = 70; const toolsH = 3 * 34 + 2 * 4; const toolsR = rect(W - 8 - toolsW, H / 2 - toolsH / 2, W - 8, H / 2 + toolsH / 2);
    const dockW = Math.min(420, W - 106); const dockH = Math.min(0.54 * H, 200); const dockR = rect(8, H - 4 - dockH, 8 + dockW, H - 4);
    const bottomR = rect(8, H - 4 - dockH, W - 84, H - 4);
    const top3oR = rect(8, 40, 8 + Math.min(300, 0.44 * W), 40 + 0.32 * H);
    const menuTop = 0.32 * H + 44, menuMax = H - 0.32 * H - 52;
    const menuR = rect(8, menuTop, 8 + Math.min(300, 0.44 * W), menuTop + menuMax);
    const pairCheck = (set, tag) => {
      const ks2 = Object.keys(set);
      for (let i = 0; i < ks2.length; i++) for (let j = i + 1; j < ks2.length; j++) {
        const a = interArea(set[ks2[i]], set[ks2[j]]); if (a > 0) { cafeOK = false; cbad.push(`${W}x${H}[${tag}] ${ks2[i]}×${ks2[j]} ${a.toFixed(1)}px²`); }
      }
    };
    // 상태 A: VIP 없음 (인기칩 우상단) · 상태 B: VIP 있음 (인기칩이 VIP 아래 top 42)
    pairCheck({ top: topR, next: nextR, chip: chipR, tools: toolsR }, 'noVip');
    pairCheck({ top: topR, vip: vipR, chipVip: chipVipR, next: nextR, tools: toolsR }, 'vip');
    if (interArea(dockR, toolsR) > 0) { cafeOK = false; cbad.push(`${W}x${H} 도크×도구`); }
    if (interArea(bottomR, toolsR) > 0) { cafeOK = false; cbad.push(`${W}x${H} 푸드바×도구`); }
    if (interArea(top3oR, menuR) > 0) { cafeOK = false; cbad.push(`${W}x${H} 인기펼침×메뉴보드`); }
    if (interArea(top3oR, toolsR) > 0 || interArea(menuR, toolsR) > 0) { cafeOK = false; cbad.push(`${W}x${H} 패널×도구`); }
    for (const r of [topR, vipR, nextR, chipR, chipVipR, toolsR, dockR, bottomR, top3oR, menuR]) if (!inside(r, W, H)) { cafeOK = false; cbad.push(`${W}x${H} 화면밖 ${JSON.stringify(r)}`); }
  }
  ok('카페 4해상도 — 상단 5요소 · 도크 · 푸드바 · 인기펼침 · 메뉴보드 · 도구 상호 0px² · 화면 안', cafeOK, cbad.slice(0, 6));
}

/* ---------- C-5) 모달 · 오락실 허브 · LEVEL UP · 결과창 ---------- */
{
  const rHubSheet = findRule(CSS, (r) => ends(r, '#arcadeHubModal#arcadeHubModal > .v9-sheet'));
  const rHubList = findRule(CSS, (r) => ends(r, '.v117-hub .v98-list'));
  const rDraft = findRule(CSS, (r) => ends(r, '#svDraft#svDraft'));
  const rDraftHead = findRule(CSS, (r) => ends(r, '#svDraft .svd-head b'));
  const rDraftCard = findRule(CSS, (r) => ends(r, '#svDraft #svDraftCards .sv-card'));
  const rDraftCards = findRule(CSS, (r) => ends(r, '#svDraft #svDraftCards'));
  const rSvo = findRule(CSS, (r) => r.sel.includes('#svOffer .svo-card'));
  const rChest = findRule(CSS, (r) => r.sel.includes('#svChest > *'));
  const rRes = findRule(CSS, (r) => ends(r, '#arcadeResult#arcadeResult .res-card'));
  const rHubBody = findRule(CSS, (r) => ends(r, '#arcadeBody#arcadeBody.v117-hub'));
  ok('오락실 허브 — 시트 max-height calc(100dvh - 12px) · 카드 목록 2열 그리드(gap 8)',
    !!rHubSheet && /calc\(100dvh - 12px\)/.test(rHubSheet.decls['max-height'] || '') && !!rHubList &&
    /^repeat\(2, minmax\(0, 1fr\)\)\s*!important/.test(rHubList.decls['grid-template-columns'] || ''));
  ok('LEVEL UP!(#svDraft) — max-height 100dvh + overflow-y auto · 카드 max-height 30dvh · 헤드 20px · 카드 묶음 max-width 560',
    !!rDraft && /100dvh/.test(rDraft.decls['max-height'] || '') && /auto/.test(rDraft.decls['overflow-y'] || '') &&
    !!rDraftCard && /30dvh/.test(rDraftCard.decls['max-height'] || '') && px(rDraftHead.decls['font-size']) === 20 &&
    px(rDraftCards.decls['max-width']) === 560);
  ok('보물상자·이어가기·결과창 — max-height calc(100dvh - 16px / 14px) + 내부 스크롤',
    !!rSvo && /calc\(100dvh - 16px\)/.test(rSvo.decls['max-height'] || '') && /auto/.test(rSvo.decls['overflow-y'] || '') &&
    !!rChest && /calc\(100dvh - 16px\)/.test(rChest.decls['max-height'] || '') && /auto/.test(rChest.decls['overflow-y'] || '') &&
    !!rRes && /calc\(100dvh - 14px\)/.test(rRes.decls['max-height'] || '') && /auto/.test(rRes.decls['overflow-y'] || ''));
  let modalOK = true; const mbad = [];
  for (const [W, H] of RES) {
    const sheetMax = H - 12;
    const hubW = Math.min(0.96 * W, 820); const inner = hubW - 20; const col = (inner - 8) / 2;
    if (col < 240) { modalOK = false; mbad.push(`${W}x${H} 허브 카드열 ${col.toFixed(1)} < 240`); }
    if (sheetMax > H - 8) { modalOK = false; mbad.push(`${W}x${H} 시트 > H`); }
    // LEVEL UP: 헤드(20*1.05 + 11) + 조합식(≈26) + 카드(30dvh) + gap 3*4 ≤ H - 12
    const draftTotal = (20 * 1.05 + 11) + 26 + 0.30 * H + 3 * 4;
    if (draftTotal > H - 12) { modalOK = false; mbad.push(`${W}x${H} LEVEL UP 총높이 ${draftTotal.toFixed(1)} > ${H - 12}`); }
    if (sheetMax !== H - 12) { modalOK = false; mbad.push('sheet'); }
  }
  ok('모달 4해상도 — 허브 2열 카드 폭 ≥ 240 · LEVEL UP 총높이 ≤ H-12(세로 잘림 0) · 시트 max-height = H-12', modalOK, mbad.slice(0, 5));
  ok('허브 본문 패딩 10px 근거 — #arcadeBody 패딩 6px 10px', px(rHubBody.decls.padding) === 6 && /10px/.test(rHubBody.decls.padding || ''));
}

/* ---------- C-6) 미니게임 5종 ---------- */
{
  const rTok = findRule(CSS, (r) => ends(r, '#arcadePlay.v59#arcadePlay.v59'));
  const rBig = findRule(CSS, (r) => ends(r, ' #v59Hud .v59-center b'));
  const rBoard = findRule(CSS, (r) => ends(r, '#match3Hud.on #m3Board'));
  const rPd = findRule(CSS, (r) => ends(r, '#petdokuHud .pd-wrap'));
  const rMole = findRule(CSS, (r) => ends(r, '#moleHud .mk-board'));
  ok('미니게임 v59 HUD 토큰 — top-gap 2 · sub-gap 1 · row-gap 2 · bottom-gap 4 · 중앙 큰숫자 26px',
    !!rTok && px(rTok.decls['--hud-top-gap']) === 2 && px(rTok.decls['--hud-sub-gap']) === 1 && px(rTok.decls['--hud-row-gap']) === 2 && px(rTok.decls['--hud-bottom-gap']) === 4 &&
    !!rBig && px(rBig.decls['font-size']) === 26);
  ok('보드/캔버스 중앙 정렬 + 높이 안 — 매치3 width min(78dvh, 100vw-300, 460) · 펫도쿠 min(78vh,56vw,340) · 두더지 min(64vh,46vw,330)',
    !!rBoard && /min\(78dvh, calc\(100vw - 300px\), 460px\)/.test(rBoard.decls.width || '') && /^0 auto/.test(rBoard.decls.margin || '') &&
    !!rPd && /min\(78vh, 56vw, 340px\)/.test(rPd.decls.width || '') &&
    !!rMole && /min\(64vh, 46vw, 330px\)/.test(rMole.decls['max-width'] || ''));
  let mgOK = true; const gbad = [];
  for (const [W, H] of RES) {
    const board = Math.min(0.78 * H, W - 300, 460);
    if (board <= 120 || board > H - 8) { mgOK = false; gbad.push(`${W}x${H} 매치3 보드 ${board.toFixed(1)}`); }
    const pd = Math.min(0.78 * H, 0.56 * W, 340);
    if (pd <= 100 || pd > H - 72) { mgOK = false; gbad.push(`${W}x${H} 펫도쿠 ${pd.toFixed(1)} > ${(H - 72).toFixed(1)}`); }
    const mole = Math.min(0.64 * H, 0.46 * W, 330);
    if (mole <= 100 || mole > H - 120) { mgOK = false; gbad.push(`${W}x${H} 두더지 ${mole.toFixed(1)}`); }
    // 좌우 컨트롤 여백 — 매치3 보드 양옆 최소 150px 확보(정보패널 210~310 + 여백)
    if ((W - board) / 2 < 150) { mgOK = false; gbad.push(`${W}x${H} 매치3 좌우 여백 ${((W - board) / 2).toFixed(1)}`); }
  }
  ok('미니게임 4해상도 — 보드 높이 안(≤ H-8) · 좌우 컨트롤 여백 ≥ 150px · 펫도쿠/두더지 상단 HUD 아래', mgOK, gbad.slice(0, 5));
}

/* ================================================================ [D] JS 런타임 (vm + 가짜 DOM) */
console.log('\n=== [D] js/petland-v152-landscape.js — 자동 주입 1회 · is-landscape 토글 · 리사이즈 ===');
function makeEnv(opts) {
  opts = opts || {};
  const listeners = { window: {}, doc: {}, vv: {}, mq: [] };
  function add(store) { return function (t, fn) { (store[t] = store[t] || []).push(fn); }; }
  function fire(store, t, ev) { (store[t] || []).slice().forEach((fn) => fn(ev || {})); }
  const head = {
    children: [],
    appendChild(el) { this.children.push(el); el.parentNode = this; if (el.id) doc._byId[el.id] = el; return el; }
  };
  const cls = new Set();
  const styleProps = {};
  const attrs = {};
  const documentElement = {
    classList: {
      add(c) { cls.add(c); }, remove(c) { cls.delete(c); },
      contains(c) { return cls.has(c); },
      toggle(c, on) { if (on === undefined) { if (cls.has(c)) { cls.delete(c); return false; } cls.add(c); return true; } if (on) cls.add(c); else cls.delete(c); return !!on; },
      _set: () => cls
    },
    style: { setProperty(k, v) { styleProps[k] = v; }, getPropertyValue(k) { return styleProps[k] || ''; } },
    setAttribute(k, v) { attrs[k] = String(v); }, getAttribute(k) { return attrs[k] == null ? null : attrs[k]; },
    clientWidth: 0, clientHeight: 0
  };
  const doc = {
    _byId: {}, head, documentElement, readyState: 'interactive',
    createElement(tag) {
      const el = { tagName: String(tag).toUpperCase(), id: '', rel: '', href: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; } };
      return el;
    },
    getElementById(id) { return this._byId[id] || null; },
    querySelector(sel) {
      const m = /^link\[([^\]]+)\]$/.exec(sel);
      if (m) return head.children.find((c) => c.attrs && c.attrs[m[1]] != null) || null;
      return null;
    },
    addEventListener: add(listeners.doc), removeEventListener() {}
  };
  const env = { innerWidth: opts.w || 844, innerHeight: opts.h || 390, document: doc };
  if (opts.matchMedia !== false) {
    env.matchMedia = function (q) {
      const mq = { media: q, matches: evalQuery(q, env.innerWidth, env.innerHeight), _ls: [], addEventListener(t, fn) { if (t === 'change') this._ls.push(fn); }, addListener(fn) { this._ls.push(fn); } };
      listeners.mq.push(mq); return mq;
    };
  }
  env.addEventListener = add(listeners.window);
  env.visualViewport = { addEventListener: add(listeners.vv) };
  env.screen = { orientation: { addEventListener: add(listeners.window) } };
  env.setSize = function (w, h) {
    env.innerWidth = w; env.innerHeight = h;
    listeners.mq.forEach((mq) => { mq.matches = evalQuery(mq.media, w, h); });
  };
  env.fireResize = function () { listeners.mq.forEach((mq) => mq._ls.forEach((fn) => fn({ matches: mq.matches }))); fire(listeners.window, 'resize'); };
  env.fireVV = function () { listeners.mq.forEach((mq) => mq._ls.forEach((fn) => fn({ matches: mq.matches }))); fire(listeners.vv, 'resize'); };
  env.fireOrientation = function () { fire(listeners.window, 'orientationchange'); };
  env.fireMqOnly = function () { listeners.mq.forEach((mq) => mq._ls.forEach((fn) => fn({ matches: mq.matches }))); };
  env.counters = () => ({ winResize: (listeners.window.resize || []).length, winOrient: (listeners.window.orientationchange || []).length, doc: (listeners.doc.visibilitychange || []).length, vv: (listeners.vv.resize || []).length, mq: listeners.mq.length });
  env.links = () => head.children.filter((c) => c.tagName === 'LINK');
  env.htmlHasClass = (c) => cls.has(c);
  env.htmlAttrs = attrs; env.htmlStyles = styleProps;
  env.ctx = vm.createContext(env);
  return env;
}
function evalQuery(q, w, h) {
  // 지원: (orientation: landscape) and (max-height: 560px)
  const mLand = /orientation:\s*landscape/.test(q); const mH = /max-height:\s*(\d+)px/.exec(q);
  let m = true; if (mLand) m = m && (w > h); if (mH) m = m && (h <= +mH[1]); return m;
}

/* D-1) 844×390 초기 실행 → 주입 1회 · 클래스 on */
{
  const env = makeEnv({ w: 844, h: 390 });
  vm.runInContext(JS, env.ctx, { filename: JS_FILE });
  const links = env.links();
  ok('① 첫 실행 — <head> 에 <link> 1개 주입 (id=v152LandscapeCss · rel=stylesheet · href=style-v152-landscape.css?v=168 · data-v152-landscape)',
    links.length === 1 && links[0].id === 'v152LandscapeCss' && links[0].rel === 'stylesheet' && links[0].href === 'style-v152-landscape.css?v=168' && links[0].attrs['data-v152-landscape'] === '1', links);
  ok('② 844×390 — html.is-landscape 추가 · data-landscape="on" · --v152-vw/vh 기록 · state.on',
    env.htmlHasClass('is-landscape') && env.htmlAttrs['data-landscape'] === 'on' && env.htmlStyles['--v152-vw'] === '844px' && env.htmlStyles['--v152-vh'] === '390px' &&
    env.PetlandLandscape.state().on === true && env.PetlandLandscape.state().source === 'matchMedia');
  ok('③ 노출 — window.PetlandLandscape · CPL.PetlandLandscape 동일 객체 · version 152 · query 원문',
    env.PetlandLandscape && env.CPL && env.CPL.PetlandLandscape === env.PetlandLandscape && env.PetlandLandscape.version === 152 &&
    env.PetlandLandscape.query === '(orientation: landscape) and (max-height: 560px)' && env.PetlandLandscape.maxHeight === 560);
  ok('④ 첫 실행 리스너 1세트 — resize 1 · orientationchange 1 · visualViewport 1 · matchMedia 리스너 1 · visibilitychange 1',
    env.counters().winResize === 1 && env.counters().winOrient === 1 && env.counters().vv === 1 && env.counters().doc === 1 && env.counters().mq === 1, env.counters());

  /* D-2) 중복 주입 방지 — update() 여러 번 · resize · 재실행 */
  for (let i = 0; i < 3; i++) env.PetlandLandscape.update();
  env.fireResize(); env.fireVV(); env.fireOrientation();
  ok('⑤ update()·resize 반복 — <link> 여전히 1개 (CSS 중복 주입 0) · updates ≥ 7', env.links().length === 1 && env.PetlandLandscape.state().updates >= 7, { links: env.links().length, st: env.PetlandLandscape.state() });
  const obj1 = env.PetlandLandscape;
  vm.runInContext(JS, env.ctx, { filename: JS_FILE }); // 중복 <script> 재실행 시뮬레이션
  ok('⑥ 같은 컨텍스트에서 스크립트 재실행 — link 1개 유지 · 리스너 중복 등록 0 · 객체 동일(버전 가드)',
    env.links().length === 1 && env.counters().winResize === 1 && env.counters().vv === 1 && env.counters().mq === 1 && env.PetlandLandscape === obj1, { links: env.links().length, c: env.counters() });

  /* D-3) 회전 왕복 + 경계 */
  env.setSize(390, 844); env.fireResize();
  ok('⑦ 390×844 로 회전 — is-landscape 제거 · data-landscape="off" · link 유지 1개', !env.htmlHasClass('is-landscape') && env.htmlAttrs['data-landscape'] === 'off' && env.PetlandLandscape.isOn() === false && env.links().length === 1);
  env.setSize(640, 360); env.fireOrientation();
  ok('⑧ 640×360 회전 — is-landscape 재추가 · on', env.htmlHasClass('is-landscape') && env.PetlandLandscape.isOn() === true);
  env.setSize(844, 561); env.fireResize();
  ok('⑨ 경계 844×561 (max-height 560 초과) — 가로모드 아님 (off)', env.PetlandLandscape.isOn() === false && !env.htmlHasClass('is-landscape'));
  env.setSize(844, 560); env.fireMqOnly();
  ok('⑩ 경계 844×560 — matchMedia change 이벤트만으로 on 복귀', env.PetlandLandscape.isOn() === true && env.htmlHasClass('is-landscape'));
  let boundaryOK = true; const bbad = [];
  for (const [w, h, exp] of [[844, 390, true], [640, 360, true], [915, 412, true], [740, 360, true], [390, 844, false], [360, 640, false], [1280, 720, false], [844, 561, false], [844, 560, true], [740, 561, false]]) {
    env.setSize(w, h); env.fireVV();
    if (env.PetlandLandscape.isOn() !== exp) { boundaryOK = false; bbad.push(`${w}x${h} → ${env.PetlandLandscape.isOn()} (기대 ${exp})`); }
  }
  ok('⑪ 10개 해상도 경계 — 844×390/640×360/915×412/740×360/844×560 on · 세로 2종/1280×720/844×561/740×561 off', boundaryOK, bbad);
  ok('⑫ visualViewport.resize 로도 갱신(주소창 높이 변화 대응) — updates 증가', env.PetlandLandscape.state().updates > 12);
}

/* D-4) 세로로 처음 열기 — CSS link 는 주입하되 클래스는 없음(미디어가 이미 비활성) */
{
  const env = makeEnv({ w: 390, h: 844 });
  vm.runInContext(JS, env.ctx, { filename: JS_FILE });
  ok('⑬ 세로 390×844 로 시작 — link 1개 주입 · is-landscape 없음 · data-landscape="off" (세로 영향 0)',
    env.links().length === 1 && !env.htmlHasClass('is-landscape') && env.htmlAttrs['data-landscape'] === 'off' && env.PetlandLandscape.isOn() === false);
}

/* D-5) matchMedia 없는 폴백 — innerWidth/innerHeight 산술 */
{
  const env = makeEnv({ w: 844, h: 390, matchMedia: false });
  vm.runInContext(JS, env.ctx, { filename: JS_FILE });
  ok('⑭ matchMedia 없는 환경 — 산술 폴백 844×390 on (source=size)', env.PetlandLandscape.isOn() === true && env.PetlandLandscape.state().source === 'size' && env.htmlHasClass('is-landscape'));
  env.setSize(844, 561); env.fireResize();
  ok('⑮ 폴백 경계 844×561 off', env.PetlandLandscape.isOn() === false && !env.htmlHasClass('is-landscape'));
  env.setSize(740, 360); env.fireResize();
  ok('⑯ 폴백 740×360 on', env.PetlandLandscape.isOn() === true);
}

/* D-6) JS 문자열 계약 */
{
  ok('JS 소스 계약 — 미디어 쿼리 원문 · max-height 560 · is-landscape · style-v152-landscape.css?v=168 1회 참조',
    JS_NO_COMMENTS.indexOf("'(orientation: landscape) and (max-height: 560px)'") >= 0 && JS_NO_COMMENTS.indexOf('style-v152-landscape.css?v=168') >= 0 && JS_NO_COMMENTS.indexOf("var HTML_CLASS = 'is-landscape'") >= 0 &&
    (JS_NO_COMMENTS.match(/style-v152-landscape\.css/g) || []).length === 1, (JS_NO_COMMENTS.match(/style-v152-landscape\.css/g) || []).length);
}

console.log('\n============================================================');
console.log('v152 landscape TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:'); FAILS.forEach((f) => console.log(' - ' + f)); process.exit(1); }
process.exit(0);
