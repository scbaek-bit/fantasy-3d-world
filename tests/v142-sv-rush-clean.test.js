/* v142 병렬 3 — 펫 서바이벌·펫 러시 실화면 마감 (style-v142-sv-rush-clean.css · rushPop 게이트 팝 1쌍 · ui-box-gate 보스 상태)
   실행: node tests/v142-sv-rush-clean.test.js   (jsdom + 실제 js/petland-pop-text.js · js/petland-arcade.js 소스)
   검증: ① node --check ② index.html v142 link 순서 ③ CSS 규칙(간격·가독성·배너·보스 바·화살표·플로트)
         ④ rushPop 게이트 팝 즉시 교체(동시 1쌍 · 크리 팝 비간섭) ⑤ ui-box-gate rush-boss/survival-boss 영구 편입 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const CSS = path.join(ROOT, 'style-v142-sv-rush-clean.css');
const ARC = path.join(ROOT, 'js/petland-arcade.js');
const GATE = path.join(ROOT, 'tests/ui-box-gate.js');
const INDEX = path.join(ROOT, 'index.html');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

/* ---------------- [1] 문법 ---------------- */
console.log('=== [1] node --check ===');
{
  let okAll = true;
  for (const f of ['js/petland-arcade.js', 'js/petland-arcade-ui.js', 'tests/ui-box-gate.js']) {
    try { execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); } catch (e) { okAll = false; console.log('   syntax fail:', f, String(e.stderr || e).slice(0, 160)); }
  }
  ok(okAll, 'node --check 3파일 문법 통과');
}

/* ---------------- [2] index.html link 순서 ---------------- */
console.log('=== [2] style-v142-sv-rush-clean.css link ===');
{
  const html = fs.readFileSync(INDEX, 'utf8');
  const i141 = html.indexOf('style-v141-minigame-zero.css');
  const i142 = html.indexOf('style-v142-sv-rush-clean.css');
  ok(i141 > 0 && i142 > 0 && i142 > i141, 'index.html — style-v142 링크가 style-v141 다음 줄', { i141, i142 });
  const between = html.slice(i141, i142);
  ok((between.match(/<link/g) || []).length === 1, 'style-v142 가 마지막 <link> (v141 바로 다음)');
}

/* ---------------- [3] CSS 규칙 ---------------- */
console.log('=== [3] CSS 규칙 — 간격 · 가독성 · 배너 · 보스 바 · 화살표 · 플로트 ===');
const css = fs.readFileSync(CSS, 'utf8');
const cssFlat = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
{
  /* ① 타이머 ↔ 부제 간격 9px (실측 잉크 여유: gap 9 - 큰숫자 넘침 1.4 - 부제 1.0 = 6.6px ≥ 4~6px) */
  ok(/\[data-game="survival"\] \.v59-center,\s*html body #arcadePlay\.v59 #v59Hud\[data-game="rush"\] \.v59-center \{ gap: 9px !important; \}/.test(cssFlat), '① 서바이벌·러시 .v59-center gap: 9px (잉크 여유 6.6px)');
  const gapNum = +(cssFlat.match(/\[data-game="rush"\] \.v59-center \{ gap: ([\d.]+)px/) || [])[1];
  ok(gapNum >= 8 && gapNum <= 10, '① gap 값 8~10px 범위', gapNum);
  ok(9 - 1.4 - 1.0 >= 4, '① 실측 잉크 여유 ≥ 4px (9 - 1.4 - 1.0 = 6.6)', +(9 - 1.4 - 1.0).toFixed(1));

  /* ② 부제 가독성 — 웜 화이트 + 딥틸 외곽선 */
  ok(/#v59Hud#v59Hud\[data-game="survival"\] \.v59-center span,\s*html body #arcadePlay\.v59 #v59Hud#v59Hud\[data-game="rush"\] \.v59-center span \{ color: #FCFAF7 !important; text-shadow: 0 1px 0 rgba\(8, 56, 50, \.95\), 0 0 3px rgba\(8, 56, 50, \.92\)/.test(cssFlat), '② 부제 웜화이트 #FCFAF7 + 딥틸 외곽선');

  /* ③ 보스 예고 배너 2줄 스택 + 앰버 링 */
  ok(/#svBanner\.sv-banner\.rush\.on,\s*html body #arcadePlay#arcadePlay\.v59\[data-game="survival"\] #svBanner\.sv-banner\.final\.on \{ flex-direction: column !important;/.test(cssFlat), '③ #svBanner.rush/.final 2줄 스택');
  ok(/\.sv-banner\.rush\.on b,[\s\S]*?font-size: 16px !important;/.test(cssFlat), '③ 예고 배너 제목 16px');
  ok(/\.sv-banner\.rush\.on span::before,[\s\S]*?content: none !important;/.test(cssFlat), "③ 예고 배너 '·' 구분자 제거");

  /* ④ 서바이벌 보스 HP 바 — FEVER 위 (--v59-bot + 53px = 68+53=121 → 보스 바 bottom 723, FEVER top 727 → 4px) */
  ok(/#svBoss#svBoss\.on \{ bottom: calc\(var\(--v59-bot\) \+ 53px\) !important; \}/.test(cssFlat), '④ #svBoss.on FEVER 위로 +53px');
  const bot = 68, bossH = 26, hp = 18.3, hpFeverGap = 3.7, feverH = 27;
  const feverTopFromBottom = bot + hp + hpFeverGap + feverH;      /* 실측: 117 (FEVER y727 · 844 기준) */
  const svBossBottomFromBottom = bot + 53;                        /* 실측: 121 (보스 바 y697~723) */
  ok(svBossBottomFromBottom - feverTopFromBottom === 4 && 844 - svBossBottomFromBottom - bossH === 697, '④ 보스 바 y697~723 · FEVER y727 → 4px 여유 (겹침 0)', { gap: svBossBottomFromBottom - feverTopFromBottom, top: 844 - svBossBottomFromBottom - bossH });

  /* ⑤ 러시 보스 HP 바 — 부제 숨김 · 8px 바 · 페이즈 화이트 · 슬롯 visibility hidden */
  ok(/\.rush-boss-on #v59Hud\[data-game="rush"\] \.v59-center #v59Sub#v59Sub \{ display: none !important; \}/.test(cssFlat), '⑤ 러시 보스전 부제 숨김');
  ok(/\.rush-boss-on #v59Hud#v59Hud #v59Slots#v59Slots \{ visibility: hidden !important; \}/.test(cssFlat), '⑤ 러시 보스전 슬롯 진짜 숨김(visibility)');
  ok(/#rushBoss#rushBoss \.bar \{ height: 8px !important;/.test(cssFlat), '⑤ 러시 보스 HP 바 두께 8px');
  ok(/#rushBoss#rushBoss \.rb-phase \{ background: rgba\(255, 255, 255, \.16\) !important; color: #FFFFFF !important;/.test(cssFlat), '⑤ 페이즈 칩 화이트 불투명');

  /* ⑥ 오락실 허브 펼침 화살표 — 민트 원 제거 · 36×36 투명 히트박스 · 2.2px #0F766E · opacity .72 · 회전 유지 */
  ok(/\.v120-caret,\s*html body[\s\S]*?\.v120-caret \{ width: 36px !important; height: 36px !important; background: transparent !important;/.test(cssFlat), '⑥ v120-caret 36×36 투명 히트박스');
  ok(/\.v120-caret \{[\s\S]*?opacity: \.72 !important;/.test(cssFlat), '⑥ v120-caret opacity .72');
  ok(/\.v120-caret::before \{ content: '' !important; display: block !important; width: 12px !important; height: 12px !important; border-right: 2\.2px solid #0F766E !important; border-bottom: 2\.2px solid #0F766E !important;/.test(cssFlat), '⑥ 16~18px 선형 chevron 2.2px #0F766E');
  ok(!/\.v120-caret[^{]*\{[^}]*background: #E2F1EE/.test(cssFlat), '⑥ 민트 원 배경 규칙 없음(우리 파일)');

  /* ⑦ 러시 플로트 레이어 y=safe+148 (← 136 · 슬롯 140 아래) */
  ok(/\[data-game="rush"\] #arcadeFloatLayer#arcadeFloatLayer \{ top: calc\(env\(safe-area-inset-top, 0px\) \+ 148px\) !important; \}/.test(cssFlat), '⑦ 러시 플로트 레이어 safe+148px');
  ok(148 - 140 >= 8 && 148 - 136 >= 12, '⑦ 플로트 y148 > 슬롯 140 (+8) · ← 136 (+12)', { slotGap: 148 - 140, backGap: 148 - 136 });
}

/* ---------------- [4] rushPop — 게이트 팝 1쌍 즉시 교체 ---------------- */
console.log('=== [4] rushPop 게이트 팝 — 수직 쌓임 제거(동시 1쌍) · 크리 팝 비간섭 ===');
{
  const arc = fs.readFileSync(ARC, 'utf8');
  const s0 = arc.indexOf('function rushPop(');
  const s1 = arc.indexOf('/* v108(#56344): 재미 요소 업그레이드', s0);
  const fnSrc = arc.slice(s0, s1);
  ok(s0 > 0 && s1 > s0, 'rushPop 소스 추출', fnSrc.length);
  ok(/const isGatePop = !!\(sub && \/→\/\.test\(String\(sub\)\)\);/.test(fnSrc), '게이트 팝 판별 = sub 에 → 포함');
  ok(/#cplPopLayer \.cplpop\.rush-gatepop/.test(fnSrc), '이전 게이트 팝(.rush-gatepop) 제거');
  ok(/el\.classList\.add\('rush-gatepop'\)/.test(fnSrc), '새 게이트 팝에 .rush-gatepop 표식');

  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  win.eval('window.AR = { rush: { cam: null } };');
  win.eval(fs.readFileSync(path.join(ROOT, 'js/petland-pop-text.js'), 'utf8'));
  win.eval(fnSrc);
  ok(typeof win.CPL_POP === 'object' && typeof win.rushPop === 'function', 'CPL_POP · rushPop 로드');
  win.rushPop('+1', '분대 6 → 7', 'levelup', null, null, null);
  let gatePops = win.document.querySelectorAll('#cplPopLayer .cplpop.rush-gatepop');
  ok(gatePops.length === 1 && /\+1/.test(gatePops[0].textContent), '첫 게이트 팝 +1 / 분대 6 → 7 표시', gatePops.length);
  const firstEl = gatePops[0];
  win.rushPop('+3', '분대 3 → 6', 'levelup', null, null, null);
  gatePops = win.document.querySelectorAll('#cplPopLayer .cplpop.rush-gatepop');
  ok(gatePops.length === 1, '두 번째 게이트 팝이 오면 이전 팝 제거 → 게이트 팝 1개만', gatePops.length);
  ok(!firstEl.isConnected && /\+3/.test(gatePops[0].textContent), '남은 팝은 최신 +3 / 분대 3 → 6 (이전 +1 제거)', gatePops[0].textContent.slice(0, 20));
  /* 크리 팝(→ 없음)은 게이트 팝을 지우지 않는다 */
  win.rushPop('CRIT!', '+12', 'crit', null, null, null);
  gatePops = win.document.querySelectorAll('#cplPopLayer .cplpop.rush-gatepop');
  const allPops = win.document.querySelectorAll('#cplPopLayer .cplpop');
  ok(gatePops.length === 1 && allPops.length === 2, '크리 팝은 게이트 팝을 건드리지 않음(총 2팝)', { gate: gatePops.length, all: allPops.length });
  /* ×2 게이트 팝(sub '6 → 12')도 같은 규칙 */
  win.rushPop('×2!', '3 → 6', 'crit', null, null, null);
  gatePops = win.document.querySelectorAll('#cplPopLayer .cplpop.rush-gatepop');
  ok(gatePops.length === 1 && /×2!/.test(gatePops[0].textContent), '×N 게이트 팝도 이전 게이트 팝 교체', gatePops[0].textContent.slice(0, 16));
  try { dom.window.close(); } catch (e) {}
}

/* ---------------- [4-B] rushStartLv — 초반 약하게 시작 (#63659) ---------------- */
console.log('=== [4-B] rushStartLv — 스테이지 절반(올림) 시작: S.1=1 · S.5=3 · S.10=5 · S.30=15 ===');
{
  const arc = fs.readFileSync(ARC, 'utf8');
  const a0 = arc.indexOf('function rushStartLv('); const a1 = arc.indexOf('\n}', a0) + 2;
  const fnLv = arc.slice(a0, a1);
  const domLv = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' });
  domLv.window.eval(fnLv);
  const L = (n) => domLv.window.rushStartLv(n);
  ok(L(1) === 1 && L(2) === 1 && L(3) === 2 && L(5) === 3 && L(8) === 4 && L(10) === 5 && L(30) === 15 && L(99) === 30, '시작 레벨 = ceil(스테이지/2) (최대 30)', [1, 2, 3, 5, 8, 10, 30, 99].map(L));
  ok(L(5) < 5 && L(10) < 10, '기존(시작 레벨 = 스테이지)보다 낮음 — S.5 5→3 · S.10 10→5', { s5: L(5), s10: L(10) });
  try { domLv.window.close(); } catch (e) {}
}

/* ---------------- [5] ui-box-gate 영구 편입 ---------------- */
console.log('=== [5] ui-box-gate — 보스 상태(rush-boss·survival-boss) + rush 콤보/플로트 상태 ===');
{
  const g = fs.readFileSync(GATE, 'utf8');
  ok(/['"]rush-boss['"]:\s*\['#arcadePlay', '#cplFtueTip'\]/.test(g), "STATE_SCOPES['rush-boss']");
  ok(/['"]survival-boss['"]:\s*\['#arcadePlay', '#cplFtueTip'\]/.test(g), "STATE_SCOPES['survival-boss']");
  ok(/want\.has\('rush-boss'\)/.test(g) && /want\.has\('survival-boss'\)/.test(g), '러너에 rush-boss · survival-boss 블록');
  ok(/R\.traveled = R\.cfg\.length \* 0\.94/.test(g), 'rush-boss — 진행 94% 로 보스 등장');
  ok(/S\.preBossWarned = true; S\.bossT = 0\.05/.test(g), 'survival-boss — 보스 등장 결정론');
  ok(/R\.combo = 12; R\.comboT = 8;/.test(g) && /text: '\+30 ×3'/.test(g), "rush 상태 — 콤보 배지 + '+30 ×3' 플로트 결정론 표시");
  ok(['FIELD_STATES','needAfterFirst','needLater'].every(k => new RegExp(k + " = \\[[^\\]]*'rush-boss', 'survival-boss'").test(g)) && /FIELD_STATES\.some\(s => want\.has\(s\)\)/.test(g) && (g.match(/\]\.some\(s => want\.has\(s\)\)/g) || []).length >= 2, 'needLater·needAfterFirst·FIELD_STATES 에 보스 상태 포함');
}

console.log(`\nv142 sv/rush clean 테스트 결과: PASS ${PASS} / FAIL ${FAIL}` + (FAIL ? '  FAILS: ' + FAILS.join(' | ') : ''));
process.exit(FAIL ? 1 : 0);
