/* 👥 v181 병렬 1 — 멀티 캐릭터 3슬롯 저장 + 타이틀 [이어하기 · 처음부터 · 건너뛰기] 통합 검증
   실행: node tests/v181-slots.test.js   (순수 Node + vm + jsdom · Playwright/Chromium/스크린샷 0 · 결정적)

   [0] 문법 · 파일 · index.html 1줄씩 · 번들 11개 무접촉(sha256) · 변경 범위
   [1] CSS 정적 — 모달 다크 슬레이트 + 골드 림 · 점선 빈 슬롯 · 세로 1열/가로 3열 · blur 0 · text-stroke 0 · 화살표 0
   [2] 순수 판정 — parseSave · isPlayableSave · formatAgo
   [3] 저장 마이그레이션 — 기존 단일 세이브 → 슬롯 1 자동 보존(유실 0) · D.save 미러링 · 멱등 · 빈 저장
   [4] 3슬롯 생성 · 전환 · 독립 보존 — 새 캐릭터(#creatorScr) → 슬롯 커밋 · 다른 슬롯 로드(새로고침 + 자동 시작 플래그) · 활성 슬롯 즉시 이어가기
   [5] 슬롯 선택 모달 — 3카드 · 삭제 2단계 확인 · 활성 슬롯 삭제 처리 · 빈 슬롯 '+ 새 캐릭터 만들기'
   [6] 타이틀 버튼 3종 — 이어하기(모달) · 처음부터(빈 슬롯 바로 / 꽉 차면 덮어쓸 슬롯 선택) · 시작하기(0명) · 건너뛰기
   [7] 새로고침 뒤 자동 본게임 진입 · ?nointro=1 폴백 호환
   [8] 전 CSS blur( 0 · backdrop-filter 활성 0 · 화살표 기호 0 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 300))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 900)); }
}
function section(t) { console.log('\n' + t); }

const MOD_PATH = 'js/petland-v181-slots.js';
const CSS_PATH = 'style-v181-slots.css';
const INTRO_PATH = 'js/petland-v178-intro.js';
const INTRO_CSS_PATH = 'style-v178-intro.css';
const TEST_PATH = 'tests/v181-slots.test.js';
const BASE = '0c6f1e9d5e1e80842f050e54ceb7c475d6438cfe'; /* ?v=185 릴리스 기준 */
const TIP = '9d10f8f0a61bd88519fb7f52815ae3cad7c3a0b3'; /* v181 슬롯 브랜치 자체 커밋 — 통합 릴리스에서는 BASE..TIP 범위만 검사 */
const MERGED_BUNDLE_TIP = 'a2804757f1dae2f6655844370a57f8233807b00e'; /* v181 global-jank(번들 5종+v180 field 번들 반영) */
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const HTML = read('index.html');
const DATA = read('js/petland-data.js');
const INTRO = read(INTRO_PATH);
const INTRO_CSS = read(INTRO_CSS_PATH);
const ARROW_ANY = /[\u25B8\u25B6\u25BA\u203A\u2192]/;

const gitOut = (args, opt) => { try { return execFileSync('git', args, Object.assign({ cwd: ROOT, stdio: 'pipe', maxBuffer: 64 * 1024 * 1024 }, opt || {})).toString(); } catch (e) { return ''; } };

/* ================================================================ [0] 문법 · 파일 · 불변 */
section('[0] 문법 · 파일 · index.html 1줄씩 · 번들 11개 무접촉(sha256 vs ' + BASE.slice(0, 7) + ')');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, INTRO_PATH, TEST_PATH, 'js/petland-data.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — v181 모듈 · v178 인트로 · 테스트 통과', syn, err);
  ok('독립 파일 존재 — js · css · tests', fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)));
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄(' + MOD.length + '자) · css ' + CSS.split('\n').length + '줄(' + CSS.length + '자)', MOD.length > 14000 && CSS.length > 5000);

  ok('index.html — style-v181-slots.css 링크 정확히 1줄 (id=v181-sl-css)', (HTML.match(/style-v181-slots\.css\?v=\d+/g) || []).length === 1 && /<link rel="stylesheet" id="v181-sl-css" href="style-v181-slots\.css\?v=\d+">/.test(HTML));
  ok('index.html — js/petland-v181-slots.js 스크립트 정확히 1줄 (v178 인트로 바로 뒤)', (HTML.match(/js\/petland-v181-slots\.js\?v=\d+/g) || []).length === 1 && /<script src="js\/petland-v178-intro\.js\?v=\d+"><\/script>\n<script src="js\/petland-v181-slots\.js\?v=\d+"><\/script>/.test(HTML));
  ok('index.html — 캐시버스터 전부 숫자 (?v=N) · 기존 91곳 + 신규 2줄 = 93곳 이상', (HTML.match(/\?v=\d+/g) || []).length >= 93 && !/\?v=(?!\d)/.test(HTML), (HTML.match(/\?v=\d+/g) || []).length);

  const bundles = fs.readdirSync(P('js')).filter((f) => /^bundle-.*\.js$/.test(f)).sort();
  ok('번들 수 11개', bundles.length === 11, bundles.length);
  let bad = [];
  for (const f of bundles) {
    const curBuf = fs.readFileSync(P('js/' + f));
    const curSha = sha256(curBuf);
    /* v181 통합 가드: 기준(v179)·v180 field(및 v181 global-jank 5종) 상태만 허용 — 슬롯 브랜치 자체의 번들 수정 0 확인 */
    /* v183 통합 가드: v183 병렬 3(데미지 숫자, 9aa4cd1)의 번들 4종 수정분 허용 · v184 병렬 1: field 번들 LayerLock 주입 CSS :has() 제거분 허용 */
    /* v185 통합 가드: v185 병렬 2(팡팡 러시! TTK·타격감, 5d8a05f)의 field 번들 수정분(장벽 피해 ×4 · 보스 붉은 피격 플래시) 허용 */
    const legit = [BASE, MERGED_BUNDLE_TIP, '9aa4cd1ab8066d006002f6cfbece5d3cddee18fa', '5d8a05ffffb6f14b9a79c2cee2fe0b58364eee52'].some((ref) => {
      const buf = Buffer.from(gitOut(['show', ref + ':js/' + f], { encoding: 'buffer' }));
      return buf.length && buf.length === curBuf.length && sha256(buf) === curSha;
    }) /* v182 통합 가드: field 번들의 동적 link 캐시버스터 1곳(style-v180-rush-lwz.css?v=180 → ?v=182)만 허용(이번 릴리스 CSS 무변경 → ?v=182 유지) */
      || (f === 'bundle-v152-163-field.js' && sha256(Buffer.from(gitOut(['show', MERGED_BUNDLE_TIP + ':js/' + f], { encoding: 'buffer' }).toString('utf8')
              .split('style-v180-rush-lwz.css?v=180').join('style-v180-rush-lwz.css?v=182')
              .split("  var states = LOCK_SELECTORS.join(', ');\n").join('')
              .split("'html body:has(' + states + ') #v163vlLayer#v163vlLayer,\\nhtml body.v152-fl-open #v163vlLayer#v163vlLayer,\\n' + modeSel.join(',\\n');").join("'html body:is(#v184none.v184-h-modal-open-27, .v184-h-modal-open-27) #v163vlLayer#v163vlLayer,\\nhtml body.v152-fl-open #v163vlLayer#v163vlLayer,\\n' + modeSel.join(',\\n');")
            , 'utf8')) === curSha)
      /* v185 병렬 1: 타일 트리오 베이크 광택(bundle-v96-mega.js) · 고화질 anisotropy 4(bundle-v121-perf.js) 2곳만 허용 */
      || (f === 'bundle-v96-mega.js' && curSha === 'ecc9e1aa0e80e5381a24d9acdaaf16032d9ed1237faf718b6084efdc7b8245f4')
      || (f === 'bundle-v121-perf.js' && curSha === 'f3ea8c460d3c61ad0916be246fb8732af7c2dcff4fe89e31e7727c973dfa9abc');
    if (!legit) bad.push(f);
  }
  ok('번들 11개 무접촉 — 기준 원본 그대로(sha256·바이트 일치 · v180/v181 global-jank 반영분 · v182 동적 CSS 캐시버스터 1곳만 허용)', bad.length === 0, bad);

  const allowed = [MOD_PATH, CSS_PATH, INTRO_PATH, INTRO_CSS_PATH, TEST_PATH, 'tests/v178-intro.test.js', 'index.html'].sort();
  const changed = gitOut(['diff', '--name-only', BASE + '..' + TIP]).split('\n').filter(Boolean).sort();
  const extra = changed.filter((f) => !allowed.includes(f));
  ok('변경 파일 = 신규 3(v181 모듈·CSS·테스트) + 연동(v178 모듈·CSS·테스트) + index.html 뿐', extra.length === 0, extra);
  ok('기존 JS/CSS 무접촉 — v173 아바타 · v175 econ-loop · petland-data · petland-ui 무변', ['js/petland-v173-avatar.js', 'js/petland-v175-econ-loop.js', 'js/petland-data.js', 'js/petland-ui.js'].every((f) => !changed.includes(f)));
}

/* ================================================================ [1] CSS 정적 */
section('[1] CSS 정적 — 다크 슬레이트 + 골드 림 · 점선 빈 슬롯 · 세로 1열/가로 3열 · blur 0 · text-stroke 0 · 화살표 0');
{
  const modalBlock = (CSS.match(/#v181SlotModal\.v181-modal\s*\{[^}]*\}/s) || [''])[0];
  ok('모달 — position: fixed · inset: 0 · z-index: 340(인트로 300 위) · flex 중앙', /position:\s*fixed;/.test(modalBlock) && /inset:\s*0;/.test(modalBlock) && /z-index:\s*340;/.test(modalBlock) && /display:\s*flex;/.test(modalBlock) && /align-items:\s*center;/.test(modalBlock) && /justify-content:\s*center;/.test(modalBlock), modalBlock.slice(0, 200));
  ok('모달 hidden — display: none !important', /#v181SlotModal\.v181-modal\[hidden\]\s*\{\s*display:\s*none !important;\s*\}/.test(CSS));
  const sheetBlock = (CSS.match(/#v181SlotModal \.v181-sheet\s*\{[^}]*\}/s) || [''])[0];
  ok('시트 — 원신 다크 슬레이트(#141f30 · 그라디언트 #1b2a40) + 얇은 골드 림(1.5px solid #d7a94a) · 크림 글씨', /background:\s*#141f30;/.test(sheetBlock) && /linear-gradient\(180deg,\s*#1b2a40/.test(sheetBlock) && /border:\s*1\.5px solid #d7a94a;/.test(sheetBlock) && /color:\s*#fff6dc;/.test(sheetBlock));
  ok('시트 — max-height 100vh 안 + 내부 스크롤(overflow: hidden) · max-width 94vw', /max-height:\s*calc\(100vh - env\(safe-area-inset-top, 0px\) - env\(safe-area-inset-bottom, 0px\) - 24px\);/.test(sheetBlock) && /overflow:\s*hidden;/.test(sheetBlock) && /width:\s*min\(94vw,\s*440px\);/.test(sheetBlock));

  const cardsBlock = (CSS.match(/#v181SlotModal \.v181-cards\s*\{[^}]*\}/s) || [''])[0];
  ok('세로 — 카드 목록 flex-direction: column (1열 3단) · overflow-y: auto', /flex-direction:\s*column;/.test(cardsBlock) && /overflow-y:\s*auto;/.test(cardsBlock) && /gap:\s*8px;/.test(cardsBlock));
  ok('가로(orientation: landscape) — 카드 목록 flex-direction: row (3열 나란히) · 카드 flex: 1 1 0', /@media\s*\(orientation:\s*landscape\)\s*\{[\s\S]*?#v181SlotModal \.v181-cards\s*\{[^}]*flex-direction:\s*row;/.test(CSS) && /@media\s*\(orientation:\s*landscape\)\s*\{[\s\S]*?#v181SlotModal \.v181-card\s*\{[^}]*flex:\s*1 1 0;[^}]*min-width:\s*0;/.test(CSS));
  ok('가로 — 시트 폭 min(92vw, 760px) · 카드 폰트/패딩 축소(잘림 0)', /@media\s*\(orientation:\s*landscape\)\s*\{[\s\S]*?#v181SlotModal \.v181-sheet\s*\{[^}]*width:\s*min\(92vw,\s*760px\);/.test(CSS) && /@media\s*\(orientation:\s*landscape\)\s*\{[\s\S]*?#v181SlotModal \.v181-name\s*\{\s*font-size:\s*16px;\s*\}/.test(CSS));

  const emptyBlock = (CSS.match(/#v181SlotModal \.v181-card\.is-empty\s*\{[^}]*\}/s) || [''])[0];
  ok('빈 슬롯 카드 — 점선 골드 림(border-style: dashed · #d7a94a) · 어두운 바탕', /border-style:\s*dashed;/.test(emptyBlock) && /border-color:\s*#d7a94a;/.test(emptyBlock) && /background:\s*#111b2a;/.test(emptyBlock));
  const goBlock = (CSS.match(/#v181SlotModal \.v181-go\s*\{[^}]*\}/s) || [''])[0];
  ok('카드 버튼 — 골드 림 2px solid #e9c46a + 남색 그라디언트 · pointer-events: auto · min-height 38px', /border:\s*2px solid #e9c46a;/.test(goBlock) && /linear-gradient\(180deg,\s*#2c3f60/.test(goBlock) && /pointer-events:\s*auto;/.test(goBlock) && /min-height:\s*38px;/.test(goBlock));
  ok('빈 슬롯 새 캐릭터 버튼 — 점선 골드 림(.v181-go.is-new border: 1.5px dashed #e9c46a)', /#v181SlotModal \.v181-go\.is-new\s*\{[^}]*border:\s*1\.5px dashed #e9c46a;/.test(CSS));
  ok('삭제 2단계 확인 — .is-confirm 일 때 기본 버튼 숨김 · 확인 문구/버튼 표시', /#v181SlotModal \.v181-card\.is-confirm \.v181-del,\s*#v181SlotModal \.v181-card\.is-confirm \.v181-go\s*\{\s*display:\s*none;\s*\}/.test(CSS) && /#v181SlotModal \.v181-confirm\s*\{/.test(CSS));
  ok('직업 칩 — 골드 배경(#e9c46a) + 진한 글씨(#14213a) · 카드 이름 17px 800', /#v181SlotModal \.v181-cls\s*\{[^}]*background:\s*#e9c46a;[^}]*color:\s*#14213a;/s.test(CSS) && /#v181SlotModal \.v181-name\s*\{[^}]*font-size:\s*17px;[^}]*font-weight:\s*800;/s.test(CSS));
  ok('줄바꿈 — word-break: keep-all · 이름 overflow-wrap: anywhere (긴 닉네임 잘림 0)', /word-break:\s*keep-all;/.test(CSS) && /overflow-wrap:\s*anywhere;/.test(CSS));

  ok('v181 CSS — blur( 0 · backdrop-filter 0 · text-stroke 0 · filter: 0 · 화살표/삼각형 기호 0', !/blur\(/i.test(CSS) && !/backdrop-filter/i.test(CSS) && !/text-stroke/i.test(CSS) && !/filter\s*:/i.test(CSS) && !ARROW_ANY.test(CSS));
  ok('v181 모듈 JS — blur( 0 · text-stroke 0 · 화살표/삼각형 기호 0', !/blur\(/i.test(MOD) && !/text-stroke/i.test(MOD) && !ARROW_ANY.test(MOD));
  ok('v181 CSS 중괄호 균형', (CSS.match(/{/g) || []).length === (CSS.match(/}/g) || []).length, [(CSS.match(/{/g) || []).length, (CSS.match(/}/g) || []).length]);
  ok('v178 CSS 연동 — v184(#73039) 하단 액션 컨테이너(.v178-intro-actions · bottom 30% 중앙 빈 길) + 처음부터 세컨더리(.v178-intro-new · 가벼운 헤어라인 rgba(255,255,255,.35) + 반투명 다크 rgba(20,28,42,.52) · 그림자 none) + [hidden] 숨김', /#v178Intro \.v178-intro-actions\s*\{[^}]*position:\s*absolute;[^}]*left:\s*50%;[^}]*bottom:\s*30%;[^}]*flex-direction:\s*column;/s.test(INTRO_CSS) && /#v178Intro \.v178-intro-new\s*\{[^}]*border:\s*1px solid rgba\(255, 255, 255, \.35\);[^}]*background:\s*rgba\(20, 28, 42, \.52\);/s.test(INTRO_CSS) && /#v178Intro \.v178-intro-new\[hidden\]\s*\{\s*display:\s*none !important;\s*\}/.test(INTRO_CSS));
  ok('v178 CSS — v184(#73039) 메인 플랫 크림-골드 버튼(border 1px solid rgba(120,82,20,.35) · 미세 2톤 #fae396 → #efc85b · 다크 브라운 #2b2112 · 17px · radius 12px · 가벼운 그림자) + 폴백(.is-legacy) 시 하단 액션 숨김', /#v178Intro \.v178-intro-start\s*\{[^}]*border:\s*1px solid rgba\(120, 82, 20, \.35\);[^}]*linear-gradient\(180deg,\s*#fae396 0%,\s*#efc85b 100%\)[^}]*font-size:\s*17px;/s.test(INTRO_CSS) && /#v178Intro \.v178-intro-start\s*\{[^}]*color:\s*#2b2112;/s.test(INTRO_CSS) && /#v178Intro \.v178-intro-start\s*\{[^}]*border-radius:\s*12px;/s.test(INTRO_CSS) && /#v178Intro \.v178-intro-start\s*\{[^}]*box-shadow:\s*0 4px 12px rgba\(15, 23, 42, \.18\);/s.test(INTRO_CSS) && /#v178Intro\.is-legacy \.v178-intro-emblem,\s*#v178Intro\.is-legacy \.v178-intro-actions\s*\{\s*display:\s*none !important;\s*\}/.test(INTRO_CSS));

  const cssFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.css'));
  let blurRaw = 0, badBackdrop = [], badStroke = [];
  for (const f of cssFiles) {
    const s = read(f);
    blurRaw += (s.match(/blur\((?!0\))/gi) || []).length;
    const sc = s.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of sc.matchAll(/(-webkit-)?backdrop-filter\s*:\s*([^;}]+)/g)) { const v = m[2].trim(); if (!/^none(\s*!\s*important)?$/.test(v)) badBackdrop.push(f + ': ' + v.slice(0, 40)); }
    for (const m of sc.matchAll(/-webkit-text-stroke\s*:\s*([^;}]+)/g)) { const w = parseFloat(m[1]); if (w > 0 && !/pp-(rim|wh)/.test(f)) badStroke.push(f + ': ' + m[1].slice(0, 24)); }
  }
  ok('전 CSS ' + cssFiles.length + '장 "blur(" 리터럴 0건', blurRaw === 0, blurRaw);
  ok('전 CSS backdrop-filter 활성 선언 0 (전부 none)', badBackdrop.length === 0, badBackdrop.slice(0, 5));
  ok('신규 CSS 에 활성 text-stroke 0 (v181 파일 자체 0)', badStroke.filter((x) => x.startsWith(CSS_PATH)).length === 0 && !/text-stroke/i.test(CSS));
}

/* ================================================================ jsdom 하니스 */
const MIN_HTML = `<!doctype html><html lang="ko"><head></head><body class="boot mode-title">
<div id="loading" class="gds-front gds-loading" aria-hidden="false"></div>
<div id="titleScr" class="gds-front gds-title" aria-hidden="true" inert>
  <div class="gds-title-main"><section class="gds-title-menu">
    <button id="btnStart" class="gds-action title-start" type="button" disabled><span id="titleStartLabel">시작하기!</span></button>
    <button id="btnTitleReset" class="title-reset" type="button" hidden>처음부터 시작</button>
    <div class="gds-title-secondary"><button id="titleReplay" class="gds-text-action" type="button" hidden>오프닝 다시 보기</button></div>
  </section></div>
  <div id="titleVersion" class="gds-version"></div>
</div>
<div id="creatorScr" class="gds-front gds-creator" role="dialog" aria-hidden="true" inert>
  <h2 id="crTitle">모험가 선택</h2><button id="crClose" type="button"></button><button id="crStart" type="button">모험 시작</button>
</div>
</body></html>`;

const flush = () => new Promise((r) => setImmediate(r));

function makeSave(W, over) {
  const g = W.CPL.defaultGame();
  g.creatorDone = true;
  g.playerName = '승철';
  g.hero = { cls: 'mage', gearLv: 2, lvl: 7, xp: 0, tint: 1 };
  g.daily.day = 4;
  g.coins = 777;
  g.avatar = { hair: 'a1', hat: 'h2', face: 'f3' };
  if (over) Object.keys(over).forEach((k) => { g[k] = over[k]; });
  return g;
}
function slotMeta(save, id, updatedAt, extra) {
  return Object.assign({
    id: id, name: save.playerName, cls: save.hero.cls, clsKo: '마법사', tint: save.hero.tint | 0,
    level: save.hero.lvl, zone: '광장', day: save.daily.day, avatar: save.avatar || null,
    createdAt: updatedAt, updatedAt: updatedAt, snapshot: JSON.stringify(save)
  }, extra || {});
}

function createEnv(opts) {
  opts = opts || {};
  const dom = new JSDOM(MIN_HTML, { url: 'https://scbaek-bit.github.io/fantasy-3d-world/' + (opts.search || ''), runScripts: 'outside-only', pretendToBeVisual: false });
  const W = dom.window;
  const doc = W.document;

  /* 가짜 시계 — 3초 로드 타임아웃 · 300ms 페이드아웃 · 120ms 준비 폴링 결정적 검증 */
  let now = 0, seq = 1; const timers = new Map();
  W.setTimeout = (fn, ms) => { const id = seq++; timers.set(id, { fn, at: now + (Number(ms) || 0) }); return id; };
  W.clearTimeout = (id) => { timers.delete(id); };
  const clock = {
    advance(ms) {
      const target = now + ms;
      for (;;) {
        let pick = null;
        for (const [id, t] of timers) { if (t.at <= target && (!pick || t.at < pick[1].at)) pick = [id, t]; }
        if (!pick) break;
        timers.delete(pick[0]); now = pick[1].at; pick[1].fn();
      }
      now = target;
    },
    now: () => now,
    pending: () => timers.size
  };

  /* HTMLMediaElement 스텁 (jsdom 미구현 메서드 대체) */
  const media = { playCalls: 0, pauseCalls: 0, loadCalls: 0 };
  let playImpl = opts.playImpl || function () { return Promise.resolve(); };
  const proto = W.HTMLMediaElement.prototype;
  Object.defineProperty(proto, 'paused', { configurable: true, get() { return !this.__playing; } });
  Object.defineProperty(proto, 'duration', { configurable: true, get() { return 15.04; } });
  Object.defineProperty(proto, 'currentTime', { configurable: true, get() { return this.__ct || 0; }, set(v) { this.__ct = Number(v) || 0; } });
  Object.defineProperty(proto, 'loop', { configurable: true, get() { return this.__loop === true; }, set(v) { this.__loop = !!v; if (v) this.setAttribute('loop', ''); else this.removeAttribute('loop'); } });
  proto.play = function () {
    media.playCalls++;
    let r;
    try { r = playImpl(this); } catch (e) { return Promise.reject(e); }
    if (r && typeof r.then === 'function') return r.then(() => { this.__playing = true; });
    this.__playing = true;
    return r;
  };
  proto.pause = function () { media.pauseCalls++; this.__playing = false; };
  proto.load = function () { media.loadCalls++; };

  const ctx = dom.getInternalVMContext();
  vm.runInContext(DATA, ctx, { filename: 'js/petland-data.js' });
  const D = W.CPL;
  D.app = { mode: 'title' };
  D.HERO_CLASSES = { knight: { ko: '전사' }, mage: { ko: '마법사' }, ninja: { ko: '닌자' } };
  D.UI = D.UI || {};
  let gameStarts = 0; const creatorCalls = [];
  D.UI.openCreator = function (o) {
    creatorCalls.push(o || {});
    doc.getElementById('creatorScr').classList.add('open');
    doc.getElementById('creatorScr').setAttribute('aria-hidden', 'false');
  };
  doc.getElementById('btnStart').addEventListener('click', function () {
    if (!D.game.creatorDone) { D.UI.openCreator({ mode: 'new', onDone: function () { gameStarts++; D.save(); } }); return; }
    gameStarts++; D.save();
  });
  D.Front = { state: opts.ready ? 'title' : 'loading' };
  if (opts.ready) doc.getElementById('btnStart').disabled = false;

  if (opts.save) W.localStorage.setItem(D.SAVE_KEY, JSON.stringify(opts.save));
  if (opts.store) W.localStorage.setItem('ppw_char_slots_v181', JSON.stringify(opts.store));
  if (opts.autostart) W.sessionStorage.setItem('ppw_v181_autostart', '1');
  if (opts.save || opts.store) { try { D.load(); } catch (e) {} }

  const reloads = { n: 0 };
  const run = (f, name) => vm.runInContext(read(f), ctx, { filename: name || f });
  run(INTRO_PATH);
  const intro = W.CPL.V178Intro;
  if (intro && !intro.stats().booted) intro.boot();
  run(MOD_PATH);
  const slots = W.CPL.V181Slots;
  slots.reloader = function () { reloads.n++; };
  if (slots && !slots.stats().booted) slots.boot();

  return {
    dom, W, doc, D, intro, slots, clock, media, reloads, creatorCalls,
    get gameStarts() { return gameStarts; },
    setReady(label) {
      doc.getElementById('btnStart').disabled = false;
      if (label) { const l = doc.getElementById('titleStartLabel'); if (l) l.textContent = label; }
      D.Front.state = 'title';
    },
    click(el) { el.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true })); },
    byId(id) { return doc.getElementById(id); },
    completeCreator(o) {
      o = o || {};
      doc.getElementById('creatorScr').classList.remove('open');
      D.game.creatorDone = true;
      D.game.playerName = o.name || '큐비';
      D.game.hero = { cls: o.cls || 'knight', gearLv: 1, lvl: o.lvl || 1, xp: 0, tint: 0 };
      if (o.day) D.game.daily.day = o.day;
      if (o.coins != null) D.game.coins = o.coins;
      D.save();
      const last = creatorCalls[creatorCalls.length - 1];
      if (last && typeof last.onDone === 'function') last.onDone();
    },
    reloadModel() { try { D.load(); } catch (e) {} },
    close() { try { dom.window.close(); } catch (e) {} }
  };
}

(async () => {

/* ================================================================ [2] 순수 판정 */
section('[2] 순수 판정 — parseSave · isPlayableSave · formatAgo · 슬롯 상수');
{
  const env = createEnv({ ready: true });
  const S = env.slots, A = env.intro;
  ok('상수 — STORAGE_KEY ppw_char_slots_v181 · AUTO_KEY · MAX_SLOTS 3 · MODAL_ID v181SlotModal', S.STORAGE_KEY === 'ppw_char_slots_v181' && S.AUTO_KEY === 'ppw_v181_autostart' && S.MAX_SLOTS === 3 && S.MODAL_ID === 'v181SlotModal');
  ok('parseSave — 정상 JSON 객체만 통과(배열·문자열·깨진 JSON null)', S.parseSave('{"a":1}') && S.parseSave('{"a":1}').a === 1 && S.parseSave('[1]') === null && S.parseSave('nope') === null && S.parseSave('"x"') === null && S.parseSave(null) === null);
  ok('isPlayableSave — creatorDone:true 만 캐릭터로 인정', S.isPlayableSave({ creatorDone: true }) === true && S.isPlayableSave({ creatorDone: false }) === false && S.isPlayableSave(null) === false && S.isPlayableSave({}) === false);
  const t0 = 1700000000000;
  ok('formatAgo — 방금 전 / N분 전 / N시간 전 / N일 전 / 날짜', S.formatAgo(t0 + 20000, t0) === '방금 전' && S.formatAgo(t0 - 5 * 60000, t0) === '5분 전' && S.formatAgo(t0 - 3 * 3600000, t0) === '3시간 전' && S.formatAgo(t0 - 2 * 86400000, t0) === '2일 전' && /월/.test(S.formatAgo(t0 - 30 * 86400000, t0)));
  ok('v178 연동 — V178Intro.NEW_ID = v178NewBtn · 시작 버튼 ID 유지(v178StartBtn)', A.NEW_ID === 'v178NewBtn' && A.START_ID === 'v178StartBtn');
  env.close();
}

/* ================================================================ [3] 마이그레이션 */
section('[3] 저장 마이그레이션 — 기존 단일 세이브 → 슬롯 1 자동 보존(유실 0) · D.save 미러링 · 멱등');
{
  /* (1) 기존 저장 있음 → 슬롯 0(화면 슬롯 1)으로 자동 보존 */
  const seed = createEnv({ ready: true });
  const s1 = makeSave(seed.W);
  const raw1 = JSON.stringify(s1);
  seed.close();

  const env2 = createEnv({ save: s1, ready: true });
  const S2 = env2.slots, st = S2.stats();
  ok('자동 마이그레이션 — migrated true · reason legacy · active 0 · count 1', st.migrated === true && st.migrateReason === 'legacy' && st.active === 0 && st.count === 1 && st.migrationSlot === 0, st);
  const list = S2.listSlots();
  ok('listSlots — 길이 3 · [0] 저장 · [1][2] 빈 슬롯', list.length === 3 && list[0].empty === false && list[1].empty === true && list[2].empty === true, list.map((x) => x.empty));
  const m = list[0];
  ok('메타 — name 승철 · cls mage · clsKo 마법사 · level 7 · day 4 · zone 광장 · avatar 보존', m.name === '승철' && m.cls === 'mage' && m.clsKo === '마법사' && m.level === 7 && m.day === 4 && m.zone === '광장' && m.avatar && m.avatar.hair === 'a1', m);
  ok('메타 — id 문자열 · updatedAt/createdAt 양수 · snapshot 은 메타에 노출되지 않음(가벼운 목록)', typeof m.id === 'string' && m.id.length > 3 && m.updatedAt > 0 && m.createdAt > 0 && !('snapshot' in m));
  const stored = JSON.parse(env2.W.localStorage.getItem('ppw_char_slots_v181'));
  ok('저장소 ppw_char_slots_v181 — v 1 · active 0 · migrated true · slots 3칸', stored.v === 1 && stored.active === 0 && stored.migrated === true && Array.isArray(stored.slots) && stored.slots.length === 3);
  ok('슬롯 0 snapshot — 전체 세이브 직렬화(coins 777 · playerName 승철 · creatorDone true)', JSON.parse(stored.slots[0].snapshot).coins === 777 && JSON.parse(stored.slots[0].snapshot).playerName === '승철' && JSON.parse(stored.slots[0].snapshot).creatorDone === true);
  ok('원본 SAVE_KEY 유지 — 절대 유실 0 (기존 키 그대로 존재 · 내용 동일)', env2.W.localStorage.getItem(env2.D.SAVE_KEY) === raw1);
  ok('멱등 — migrate() 재호출 reason done · 슬롯 중복 0', S2.migrate().reason === 'done' && S2.count() === 1 && S2.getActiveSlot() === 0);

  /* D.save() 미러링 */
  env2.D.game.coins = 999; env2.D.game.hero.lvl = 8; env2.D.save();
  const after = JSON.parse(env2.W.localStorage.getItem('ppw_char_slots_v181')).slots[0];
  ok('D.save() 훅 미러링 — 슬롯 0 snapshot coins 999 · level 8 로 갱신', JSON.parse(after.snapshot).coins === 999 && after.level === 8 && JSON.parse(env2.W.localStorage.getItem(env2.D.SAVE_KEY)).coins === 999);
  const before = env2.slots.stats().mirrors;
  env2.D.save();
  ok('같은 내용 3초 내 재저장 — 불필요한 재기록 0(스로틀)', env2.slots.stats().mirrors === before);
  ok('saveActiveSlot() — ok · 현재 활성 슬롯 0 반환', (() => { const r = S2.saveActiveSlot(); return r.ok === true && r.index === 0 && r.meta.name === '승철'; })());
  ok('빈 환경 — 활성 슬롯 없으면 saveActiveSlot() 거부(noactive)', (() => { const x = createEnv({ ready: true }); const r = x.slots.saveActiveSlot(); x.close(); return r.ok === false && r.reason === 'noactive'; })());
  env2.close();

  /* (2) 저장 없음 → 빈 마이그레이션 */
  const e3 = createEnv({ ready: true });
  const st3 = e3.slots.stats();
  const st3raw = JSON.parse(e3.W.localStorage.getItem('ppw_char_slots_v181'));
  ok('저장 없음 — reason nosave · count 0 · active null · 빈 저장소에 migrated true 기록(재마이그레이션 0)', st3.migrateReason === 'nosave' && st3.count === 0 && st3.active === null && st3raw && st3raw.migrated === true && st3raw.slots.every((x) => x === null), st3);
  e3.close();

  /* (3) creatorDone:false 인 미완성 저장 → 캐릭터로 옮기지 않음 */
  const fresh = (() => { const x = createEnv({ ready: true }); const g = x.D.defaultGame(); x.close(); return g; })();
  const e4 = createEnv({ save: fresh, ready: true });
  const st4 = e4.slots.stats();
  ok('미완성 저장(creatorDone false) — reason noplayer · count 0 (이어하기에 뜨지 않음)', st4.migrateReason === 'noplayer' && st4.count === 0 && st4.active === null, st4);
  e4.close();

  /* (4) 부팅 순서 역전(게임이 늦게 세이브를 불러온 경우) — D.save 훅이 슬롯 0으로 지연 보존 */
  const e5 = createEnv({ ready: true });
  ok('지연 마이그레이션 전 — count 0 · active null', e5.slots.count() === 0 && e5.slots.getActiveSlot() === null);
  const late = makeSave(e5.W, { playerName: '늦복구', coins: 4321 });
  e5.W.localStorage.setItem(e5.D.SAVE_KEY, JSON.stringify(late));
  e5.D.load(); e5.D.save();
  ok('지연 마이그레이션 — D.save 훅이 슬롯 0 자동 보존(늦복구 · coins 4321) · reason lazy · 원본 키 유지', e5.slots.count() === 1 && e5.slots.listSlots()[0].name === '늦복구' && e5.slots.getActiveSlot() === 0 && e5.slots.stats().migrateReason === 'lazy' && e5.W.localStorage.getItem(e5.D.SAVE_KEY) !== null, e5.slots.stats());
  e5.close();
}

/* ================================================================ [4] 3슬롯 생성 · 전환 · 독립 보존 */
section('[4] 3슬롯 생성 · 전환 · 독립 보존 — 새 캐릭터(#creatorScr) → 슬롯 커밋 · 다른 슬롯 로드 · 활성 슬롯 즉시 이어가기');
{
  const e = createEnv({ ready: true });
  const S = e.slots, A = e.intro;
  await flush();
  ok('0명 타이틀 — 라벨 "시작하기" · 처음부터 버튼 숨김', e.byId('v178StartLabel').textContent === '시작하기' && e.byId('v178NewBtn').hidden === true && A.startLabel() === '시작하기');

  /* 시작하기 → 슬롯 0 새 캐릭터 → #creatorScr */
  e.click(e.byId('v178StartBtn'));
  ok('시작하기 탭 — 활성 슬롯 0 준비(빈 슬롯) · 인트로 페이드 시작', S.getActiveSlot() === 0 && S.count() === 0 && A.stats().started === true);
  e.clock.advance(300);
  ok('300ms 뒤 — #btnStart 클릭 → #creatorScr 열림(mode new)', e.creatorCalls.length === 1 && e.creatorCalls[0].mode === 'new' && e.doc.getElementById('creatorScr').classList.contains('open'));
  e.completeCreator({ name: '큐비', cls: 'knight', lvl: 11, day: 1, coins: 500 });
  ok('캐릭터 확정 — 슬롯 0 커밋(count 1 · 큐비 · 전사 · Lv.11) · 본게임 진입(gameStarts 1)', S.count() === 1 && S.listSlots()[0].name === '큐비' && S.listSlots()[0].cls === 'knight' && S.listSlots()[0].clsKo === '전사' && S.listSlots()[0].level === 11 && e.gameStarts === 1, S.listSlots()[0]);

  /* 슬롯 0 스냅샷 독립값 */
  e.D.game.coins = 500; e.D.save();
  const snap0 = JSON.parse(e.W.localStorage.getItem('ppw_char_slots_v181')).slots[0].snapshot;

  /* 두 번째 캐릭터 — 빈 슬롯 1 */
  const r1 = S.createNewInSlot(1);
  ok('createNewInSlot(1) — ok · active 1 · 슬롯 0 보존 · 새 세이브(creatorDone false)', r1.ok && r1.index === 1 && S.getActiveSlot() === 1 && S.count() === 1 && e.D.game.creatorDone === false && JSON.parse(e.W.localStorage.getItem('ppw_char_slots_v181')).slots[0].snapshot === snap0);
  e.completeCreator({ name: '불꽃', cls: 'mage', lvl: 3, day: 2, coins: 42 });
  ok('두 번째 캐릭터 — 슬롯 1 커밋(불꽃 · 마법사 · Lv.3) · count 2', S.count() === 2 && S.listSlots()[1].name === '불꽃' && S.listSlots()[1].clsKo === '마법사' && S.listSlots()[1].level === 3);

  /* 세 번째 캐릭터 */
  S.createNewInSlot(2);
  e.completeCreator({ name: '별빛', cls: 'ninja', lvl: 2, day: 1, coins: 7 });
  const l3 = S.listSlots();
  ok('세 번째 캐릭터 — 슬롯 2 커밋(별빛 · 닌자) · count 3 · ids 서로 다름', S.count() === 3 && l3[2].name === '별빛' && l3[2].cls === 'ninja' && new Set(l3.map((x) => x.id)).size === 3, l3.map((x) => x.name));
  ok('꽉 찬 3슬롯 — 빈 슬롯 없음(firstEmpty 없음) · createNewInSlot(0) 는 덮어쓰기 성격', l3.every((x) => x.empty === false));

  /* 독립 보존 — 각 슬롯 스냅샷이 자기 값 유지 */
  const stored = JSON.parse(e.W.localStorage.getItem('ppw_char_slots_v181'));
  ok('독립 보존 — 슬롯0 coins 500 · 슬롯1 coins 42 · 슬롯2 coins 7 (서로 안 섞임)', JSON.parse(stored.slots[0].snapshot).coins === 500 && JSON.parse(stored.slots[1].snapshot).coins === 42 && JSON.parse(stored.slots[2].snapshot).coins === 7);
  ok('독립 보존 — 이름/직업도 각자 유지(큐비/전사 · 불꽃/마법사 · 별빛/닌자)', JSON.parse(stored.slots[0].snapshot).playerName === '큐비' && JSON.parse(stored.slots[1].snapshot).playerName === '불꽃' && JSON.parse(stored.slots[2].snapshot).playerName === '별빛');

  /* 다른 슬롯 로드 — 현재 활성(2) 보존 후 슬롯 0으로 전환 */
  e.D.game.coins = 1234; e.D.save(); /* 슬롯 2 최신값 */
  const rel0 = e.reloads.n;
  const lr = S.loadSlot(0);
  const stored2 = JSON.parse(e.W.localStorage.getItem('ppw_char_slots_v181'));
  ok('loadSlot(0) — ok · direct false · reloaded true · reloader 1회', lr.ok && lr.direct === false && lr.reloaded === true && e.reloads.n === rel0 + 1, lr);
  ok('전환 전 현재 활성(슬롯 2) 먼저 저장 — coins 1234 보존', JSON.parse(stored2.slots[2].snapshot).coins === 1234);
  ok('전환 결과 — active 0 · SAVE_KEY = 슬롯 0 스냅샷(coins 500) · 자동 시작 플래그 set', stored2.active === 0 && e.W.localStorage.getItem(e.D.SAVE_KEY) === stored2.slots[0].snapshot && e.W.sessionStorage.getItem('ppw_v181_autostart') === '1');
  /* 새로고침 재현 — D.load 로 SAVE_KEY 반영 */
  e.D.save = e.D.save; e.reloadModel();
  ok('새로고침 재현(D.load) — D.game 이 슬롯 0 캐릭터(큐비 · coins 500 · Lv.11)', e.D.game.playerName === '큐비' && e.D.game.coins === 500 && e.D.game.hero.lvl === 11, { n: e.D.game.playerName, c: e.D.game.coins, l: e.D.game.hero.lvl });

  /* 활성 슬롯 그대로면 새로고침 없이 바로 이어가기 */
  const rel1 = e.reloads.n;
  A.play({ replay: true }); /* 타이틀 상태 복귀 */
  const lr2 = S.loadSlot(0);
  ok('loadSlot(활성=0) — direct true · 새로고침 0 · 인트로가 시작 흐름 진입', lr2.ok && lr2.direct === true && lr2.reloaded === false && e.reloads.n === rel1 && A.stats().started === true, lr2);
  const gs = e.gameStarts;
  e.clock.advance(300);
  ok('300ms 뒤 — #btnStart 클릭 1회(이어하기 본게임 진입)', e.gameStarts === gs + 1);
  e.close();
}

/* ================================================================ [5] 슬롯 선택 모달 */
section('[5] 슬롯 선택 모달 — 3카드 · 삭제 2단계 확인 · 활성 슬롯 삭제 처리 · 빈 슬롯 "+ 새 캐릭터 만들기"');
{
  const e0 = createEnv({ ready: true });
  const W = e0.W;
  const s0 = makeSave(W, { playerName: '승철', coins: 111, hero: { cls: 'mage', gearLv: 2, lvl: 7, xp: 0, tint: 1 }, daily: { day: 4 }, avatar: { hair: 'a1', hat: 'h2' } });
  const s1 = makeSave(W, { playerName: '불꽃', coins: 222, hero: { cls: 'knight', gearLv: 1, lvl: 3, xp: 0, tint: 0 }, daily: { day: 2 }, avatar: { hair: 'b1' } });
  const s2 = makeSave(W, { playerName: '별빛', coins: 333, hero: { cls: 'ninja', gearLv: 1, lvl: 9, xp: 0, tint: 2 }, daily: { day: 6 }, avatar: { hair: 'c1' } });
  e0.close();
  const now = Date.now();
  const store3 = { v: 1, active: 0, migrated: true, slots: [
    slotMeta(s0, 'id-0', now - 2 * 3600000),
    slotMeta(s1, 'id-1', now - 25 * 60000),
    slotMeta(s2, 'id-2', now - 40 * 1000)
  ] };
  const e = createEnv({ ready: true, store: store3, save: s0 });
  const S = e.slots, A = e.intro;
  await flush();
  ok('3슬롯 부팅 — count 3 · active 0 · 라벨 "이어하기" · 처음부터 버튼 표시', S.count() === 3 && S.getActiveSlot() === 0 && e.byId('v178StartLabel').textContent === '이어하기' && e.byId('v178NewBtn').hidden === false);

  /* 이어하기 → 모달 */
  e.click(e.byId('v178StartBtn'));
  const modal = e.byId('v181SlotModal');
  ok('이어하기 탭 — #v181SlotModal 열림 · 인트로는 아직 시작 전', !!modal && modal.hidden === false && modal.getAttribute('aria-hidden') === 'false' && S.isPickerOpen() === true && A.stats().started === false);
  const cards = modal.querySelectorAll('.v181-card');
  ok('카드 3장 — 전부 저장 슬롯 · 순서 슬롯 1/2/3', cards.length === 3 && Array.from(cards).every((c) => c.classList.contains('is-filled')) && Array.from(cards).map((c) => c.getAttribute('data-slot')).join(',') === '0,1,2');
  const c0 = cards[0].textContent.replace(/\s+/g, ' ');
  ok('카드 1 — 닉네임 승철 · 직업 칩 마법사 · Lv.7 · 구역 광장 · 4일차 · 최근 플레이 · 이 캐릭터로 시작', /승철/.test(c0) && /마법사/.test(c0) && /Lv\.7/.test(c0) && /광장/.test(c0) && /4일차/.test(c0) && /최근 플레이/.test(c0) && /이 캐릭터로 시작/.test(c0), c0);
  ok('카드 1 — 최근 플레이 상대시간(2시간 전) · 삭제 버튼 존재', /2시간 전/.test(c0) && !!cards[0].querySelector('[data-v181-act="del"]'));
  ok('모달 — 제목 "캐릭터 선택" · 닫기 버튼 · 모든 버튼에 화살표/삼각형 기호 0', modal.querySelector('#v181Title').textContent === '캐릭터 선택' && !!modal.querySelector('#v181Close') && Array.from(modal.querySelectorAll('button')).every((b) => !ARROW_ANY.test(b.textContent) && !ARROW_ANY.test(b.innerHTML)));
  ok('모달 전체 innerHTML — 유니코드 화살표/삼각형 0건 · 제목 문구 "이어서 할 모험가를 골라 주세요"', !ARROW_ANY.test(modal.innerHTML) && /이어서 할 모험가를 골라 주세요/.test(modal.textContent));

  /* 닫기 */
  e.click(modal.querySelector('#v181Close'));
  ok('닫기 — 모달 hidden · pickerOpen false · 타이틀 복귀', modal.hidden === true && S.isPickerOpen() === false && modal.getAttribute('aria-hidden') === 'true');

  /* 다시 열고 삭제 2단계 */
  S.openPicker('pick');
  e.click(modal.querySelector('[data-v181-act="del"][data-slot="1"]'));
  ok('삭제 1탭 — 바로 지우지 않음 · 확인 단계(정말 삭제할까요?) · count 3 유지', S.count() === 3 && S.stats().confirm === 'del' && /정말 삭제할까요\?/.test(modal.querySelector('.v181-card[data-slot="1"]').textContent) && !!modal.querySelector('[data-v181-act="del-yes"][data-slot="1"]'));
  e.click(modal.querySelector('[data-v181-act="cancel"][data-slot="1"]'));
  ok('취소 — 확인 닫힘 · count 3 유지', S.count() === 3 && S.stats().confirm === null && !/정말 삭제할까요\?/.test(modal.textContent));

  e.click(modal.querySelector('[data-v181-act="del"][data-slot="1"]'));
  e.click(modal.querySelector('[data-v181-act="del-yes"][data-slot="1"]'));
  const lAfter = S.listSlots();
  ok('삭제 확정(비활성 슬롯 1) — count 2 · 슬롯 1 빈 카드(+ 새 캐릭터 만들기) · 새로고침 0 · active 0 유지', S.count() === 2 && lAfter[1].empty === true && modal.querySelector('.v181-card[data-slot="1"]').classList.contains('is-empty') && /\+ 새 캐릭터 만들기/.test(modal.querySelector('.v181-card[data-slot="1"]').textContent) && e.reloads.n === 0 && S.getActiveSlot() === 0);
  ok('삭제된 슬롯 스냅샷 제거 · 남은 슬롯 0·2 유지', JSON.parse(e.W.localStorage.getItem('ppw_char_slots_v181')).slots[1] === null && S.listSlots()[0].name === '승철' && S.listSlots()[2].name === '별빛');

  /* 활성 슬롯(0) 삭제 → 남은 슬롯(2)으로 SAVE_KEY 교체 + 새로고침 */
  const rel = e.reloads.n;
  e.click(modal.querySelector('[data-v181-act="del"][data-slot="0"]'));
  e.click(modal.querySelector('[data-v181-act="del-yes"][data-slot="0"]'));
  const storeAfter = JSON.parse(e.W.localStorage.getItem('ppw_char_slots_v181'));
  ok('활성 슬롯 삭제 — reloader 1회 · active 2(남은 슬롯) · SAVE_KEY = 별빛 스냅샷', e.reloads.n === rel + 1 && storeAfter.active === 2 && e.W.localStorage.getItem(e.D.SAVE_KEY) === storeAfter.slots[2].snapshot && S.count() === 1);
  e.close();

  /* 마지막 활성 슬롯 삭제 → active null · SAVE_KEY 제거 · 새로고침 */
  const store1 = { v: 1, active: 0, migrated: true, slots: [slotMeta(s0, 'id-0', now - 1000), null, null] };
  const e2 = createEnv({ ready: true, store: store1, save: s0 });
  e2.slots.openPicker('pick');
  const m2 = e2.byId('v181SlotModal');
  e2.click(m2.querySelector('[data-v181-act="del"][data-slot="0"]'));
  e2.click(m2.querySelector('[data-v181-act="del-yes"][data-slot="0"]'));
  const st2 = JSON.parse(e2.W.localStorage.getItem('ppw_char_slots_v181'));
  ok('마지막 캐릭터 삭제 — count 0 · active null · SAVE_KEY 제거 · reloader 1회', e2.slots.count() === 0 && st2.active === null && e2.W.localStorage.getItem(e2.D.SAVE_KEY) === null && e2.reloads.n === 1 && e2.slots.getActiveSlot() === null);
  e2.close();

  /* 빈 슬롯 카드에서 새 캐릭터 만들기 → #creatorScr */
  const storeEmpty = { v: 1, active: 0, migrated: true, slots: [slotMeta(s0, 'id-0', now - 1000), null, null] };
  const e3 = createEnv({ ready: true, store: storeEmpty, save: s0 });
  await flush();
  e3.slots.openPicker('pick');
  const m3 = e3.byId('v181SlotModal');
  ok('빈 슬롯 카드 — 점선(is-empty) · "+ 새 캐릭터 만들기" 버튼', m3.querySelector('.v181-card[data-slot="1"]').classList.contains('is-empty') && !!m3.querySelector('[data-v181-act="new"][data-slot="1"]'));
  e3.click(m3.querySelector('[data-v181-act="new"][data-slot="1"]'));
  ok('빈 슬롯 새 캐릭터 탭 — 모달 닫힘 · active 1 · 슬롯 0 보존 · 인트로 시작 흐름', m3.hidden === true && e3.slots.getActiveSlot() === 1 && e3.slots.count() === 1 && e3.slots.listSlots()[0].name === '승철' && e3.intro.stats().started === true);
  e3.clock.advance(300);
  ok('300ms 뒤 — #creatorScr 열림', e3.creatorCalls.length === 1 && e3.creatorCalls[0].mode === 'new');
  e3.completeCreator({ name: '새별', cls: 'ninja', lvl: 1, coins: 50 });
  ok('새 캐릭터 확정 — 슬롯 1 새별 · 슬롯 0 승철 그대로 · count 2', e3.slots.count() === 2 && e3.slots.listSlots()[1].name === '새별' && e3.slots.listSlots()[0].name === '승철');
  e3.close();
}

/* ================================================================ [6] 타이틀 버튼 3종 */
section('[6] 타이틀 버튼 3종 — 이어하기(모달) · 처음부터(빈 슬롯 바로 / 꽉 차면 덮어쓸 슬롯) · 시작하기(0명) · 건너뛰기');
{
  const e0 = createEnv({ ready: true });
  const W = e0.W;
  const s0 = makeSave(W, { playerName: '승철', coins: 111, hero: { cls: 'mage', gearLv: 2, lvl: 7, xp: 0, tint: 1 }, daily: { day: 4 }, avatar: { hair: 'a1' } });
  const s1 = makeSave(W, { playerName: '불꽃', coins: 222, hero: { cls: 'knight', gearLv: 1, lvl: 3, xp: 0, tint: 0 }, daily: { day: 2 }, avatar: { hair: 'b1' } });
  const s2 = makeSave(W, { playerName: '별빛', coins: 333, hero: { cls: 'ninja', gearLv: 1, lvl: 9, xp: 0, tint: 2 }, daily: { day: 6 }, avatar: { hair: 'c1' } });
  e0.close();
  const now = Date.now();

  /* (1) 저장 1개 — 버튼 구성 + 이어하기 → 모달 → 활성 캐릭터 즉시 시작 */
  const e1 = createEnv({ ready: true, save: s0 });
  await flush();
  const ov = e1.byId('v178Intro');
  ok('타이틀 버튼 — 우상단 소리 켜기 + 건너뛰기 · 하단 이어하기(골드) + 처음부터(세컨더리)', e1.byId('v178IntroSound').textContent === '소리 켜기' && e1.byId('v178IntroSkip').textContent === '건너뛰기' && e1.byId('v178StartLabel').textContent === '이어하기' && e1.byId('v178NewBtn').textContent === '처음부터' && e1.byId('v178NewBtn').hidden === false);
  ok('타이틀 버튼 — 이어하기 data-ready true(준비 완료) · aria-label 게임 이어하기', e1.byId('v178StartBtn').getAttribute('data-ready') === 'true' && e1.byId('v178StartBtn').getAttribute('aria-label') === '게임 이어하기');
  e1.click(e1.byId('v178StartBtn'));
  ok('이어하기 탭 — 3슬롯 모달 오픈(저장 1 + 빈 슬롯 2)', e1.slots.isPickerOpen() && e1.byId('v181SlotModal').querySelectorAll('.v181-card.is-filled').length === 1 && e1.byId('v181SlotModal').querySelectorAll('.v181-card.is-empty').length === 2);
  e1.click(e1.byId('v181SlotModal').querySelector('[data-v181-act="load"][data-slot="0"]'));
  ok('활성 캐릭터 선택 — 모달 닫힘 · 새로고침 없이 즉시 시작(direct)', e1.slots.isPickerOpen() === false && e1.reloads.n === 0 && e1.intro.stats().started === true);
  e1.clock.advance(300);
  ok('300ms 페이드 뒤 — #btnStart 클릭 · 본게임 진입(gameStarts 1)', e1.gameStarts === 1);
  e1.close();

  /* (2) 이어하기 → 다른 슬롯 선택 → SAVE_KEY 교체 + 새로고침 + 자동 시작 플래그 */
  const store2 = { v: 1, active: 0, migrated: true, slots: [slotMeta(s0, 'id-0', now - 5000), slotMeta(s1, 'id-1', now - 4000), null] };
  const e2 = createEnv({ ready: true, store: store2, save: s0 });
  await flush();
  e2.click(e2.byId('v178StartBtn'));
  e2.click(e2.byId('v181SlotModal').querySelector('[data-v181-act="load"][data-slot="1"]'));
  const json2 = JSON.parse(e2.W.localStorage.getItem('ppw_char_slots_v181'));
  ok('다른 슬롯(1) 선택 — active 1 · SAVE_KEY = 불꽃 스냅샷 · reloader 1회 · 자동 시작 플래그', json2.active === 1 && e2.W.localStorage.getItem(e2.D.SAVE_KEY) === json2.slots[1].snapshot && e2.reloads.n === 1 && e2.W.sessionStorage.getItem('ppw_v181_autostart') === '1');
  e2.close();

  /* (3) 처음부터 — 빈 슬롯 있으면 바로 새 캐릭터 생성 */
  const e3 = createEnv({ ready: true, save: s0 });
  await flush();
  e3.click(e3.byId('v178NewBtn'));
  ok('처음부터 탭(빈 슬롯) — 모달 없이 active 1 · 슬롯 0 보존 · 인트로 시작', e3.slots.isPickerOpen() === false && e3.slots.getActiveSlot() === 1 && e3.slots.count() === 1 && e3.slots.listSlots()[0].name === '승철' && e3.intro.stats().started === true);
  e3.clock.advance(300);
  ok('300ms 뒤 — #creatorScr 열림(새 캐릭터) · 기존 승철 슬롯 그대로', e3.creatorCalls.length === 1 && e3.doc.getElementById('creatorScr').classList.contains('open') && e3.slots.listSlots()[0].name === '승철');
  e3.completeCreator({ name: '새별', cls: 'ninja', lvl: 1 });
  e3.D.game.coins = 77; e3.D.save();
  ok('새 캐릭터 확정 — 슬롯 1 새별 · 슬롯 0 승철 coins 111 유지(유실 0)', e3.slots.count() === 2 && e3.slots.listSlots()[1].name === '새별' && JSON.parse(e3.W.localStorage.getItem('ppw_char_slots_v181')).slots[0].snapshot === JSON.stringify(s0));
  e3.close();

  /* (4) 처음부터 — 3슬롯 꽉 참 → 덮어쓸 슬롯 선택 모달 → 확인 → 새 캐릭터 */
  const store3 = { v: 1, active: 0, migrated: true, slots: [slotMeta(s0, 'id-0', now - 3000), slotMeta(s1, 'id-1', now - 2000), slotMeta(s2, 'id-2', now - 1000)] };
  const e4 = createEnv({ ready: true, store: store3, save: s0 });
  await flush();
  e4.click(e4.byId('v178NewBtn'));
  const m4 = e4.byId('v181SlotModal');
  ok('처음부터 탭(꽉 참) — 덮어쓰기 모달 오픈 · 제목 "새 캐릭터 만들기" · 카드 버튼 "이 슬롯에 새로 만들기"', m4.hidden === false && e4.slots.isPickerOpen() && /새 캐릭터 만들기/.test(m4.querySelector('#v181Title').textContent) && Array.from(m4.querySelectorAll('.v181-go')).every((b) => b.textContent === '이 슬롯에 새로 만들기'));
  ok('덮어쓰기 모달 — 아직 아무 슬롯도 지워지지 않음(count 3) · 인트로 시작 전', e4.slots.count() === 3 && e4.intro.stats().started === false);
  e4.click(m4.querySelector('[data-v181-act="overwrite"][data-slot="1"]'));
  ok('덮어쓸 슬롯 1 탭 — 확인 단계("이 캐릭터를 지우고 새로 만들까요?") · count 3 유지', /이 캐릭터를 지우고 새로 만들까요\?/.test(m4.querySelector('.v181-card[data-slot="1"]').textContent) && e4.slots.count() === 3);
  e4.click(m4.querySelector('[data-v181-act="cancel"][data-slot="1"]'));
  ok('취소 — 확인 닫힘 · count 3', e4.slots.stats().confirm === null && e4.slots.count() === 3);
  e4.click(m4.querySelector('[data-v181-act="overwrite"][data-slot="1"]'));
  e4.click(m4.querySelector('[data-v181-act="ow-yes"][data-slot="1"]'));
  ok('새로 만들기 확정 — 슬롯 1 비움 · active 1 · 슬롯 0·2 보존 · 인트로 시작', m4.hidden === true && e4.slots.getActiveSlot() === 1 && e4.slots.count() === 2 && e4.slots.listSlots()[0].name === '승철' && e4.slots.listSlots()[2].name === '별빛' && e4.intro.stats().started === true);
  e4.clock.advance(300);
  ok('300ms 뒤 — #creatorScr 열림', e4.creatorCalls.length === 1);
  e4.completeCreator({ name: '리본', cls: 'knight', lvl: 1 });
  ok('덮어쓴 슬롯 1 — 리본 · count 3 · 슬롯 0/2 유지', e4.slots.count() === 3 && e4.slots.listSlots()[1].name === '리본' && e4.slots.listSlots()[0].name === '승철' && e4.slots.listSlots()[2].name === '별빛');
  e4.close();

  /* (5) 건너뛰기 — 활성 캐릭터로 즉시 시작 */
  const e5 = createEnv({ ready: true, save: s0 });
  await flush();
  e5.click(e5.byId('v178IntroSkip'));
  ok('건너뛰기 탭 — reason skip · 페이드 시작', e5.intro.stats().reason === 'skip' && e5.intro.stats().started === true && e5.intro.stats().skips === 1);
  e5.clock.advance(300);
  ok('건너뛰기 300ms 뒤 — #btnStart 클릭 · 본게임 진입(gameStarts 1)', e5.gameStarts === 1 && e5.byId('v178Intro').hidden === true);
  e5.close();

  /* (6) 로딩 중 이어하기/처음부터 탭 — 준비되면 자동 진행 */
  const e6 = createEnv({});
  await flush();
  e6.click(e6.byId('v178NewBtn'));
  ok('로딩 중 처음부터 탭 — 아직 creator 안 열림 · 대기', e6.creatorCalls.length === 0 && e6.doc.getElementById('creatorScr').classList.contains('open') === false);
  e6.setReady('시작하기');
  e6.clock.advance(e6.slots.POLL_MS + 300);
  e6.clock.advance(300);
  ok('준비됨 — 폴링이 새 캐릭터 흐름 시작 · 300ms 페이드 뒤 #creatorScr', e6.creatorCalls.length === 1, { calls: e6.creatorCalls.length, state: e6.slots.stats() });
  e6.close();
}

/* ================================================================ [7] 자동 본게임 진입 · 폴백 호환 */
section('[7] 새로고침 뒤 자동 본게임 진입(autostart) · ?nointro=1 폴백 호환');
{
  const e0 = createEnv({ ready: true });
  const W = e0.W;
  const s0 = makeSave(W, { playerName: '승철', coins: 111, hero: { cls: 'mage', gearLv: 2, lvl: 7, xp: 0, tint: 1 }, daily: { day: 4 } });
  e0.close();
  const now = Date.now();
  const store1 = { v: 1, active: 0, migrated: true, slots: [slotMeta(s0, 'id-0', now - 1000), null, null] };

  /* loadSlot 으로 자동 시작 플래그가 선 뒤 새로고침된 상황 */
  const e = createEnv({ ready: true, store: store1, save: s0, autostart: true });
  await flush();
  const st = e.slots.stats();
  ok('autostart 부팅 — 소비(autostarts 1) · 세션 플래그 제거 · 인트로 활성', st.autostarts === 1 && e.W.sessionStorage.getItem('ppw_v181_autostart') === null && e.intro.stats().active === true, st);
  e.clock.advance(120);
  ok('준비 완료 폴링 — 인트로 시작 흐름 진입(started)', e.intro.stats().started === true);
  e.clock.advance(300);
  ok('300ms 뒤 — #btnStart 클릭 · 활성 캐릭터로 본게임 진입(gameStarts 1)', e.gameStarts === 1 && e.byId('v178Intro').hidden === true);
  e.close();

  /* 로딩이 늦어도 준비되는 즉시 자동 시작 */
  const e2 = createEnv({ store: store1, save: s0, autostart: true });
  await flush();
  e2.clock.advance(120);
  ok('로딩 중 — 아직 시작 안 함 · 계속 폴링 대기', e2.intro.stats().started === false && e2.gameStarts === 0);
  e2.setReady('이어하기');
  e2.clock.advance(120 + 300);
  ok('준비됨 — 폴링이 감지해 자동 시작 · 300ms 뒤 #btnStart 클릭', e2.intro.stats().started === true && e2.gameStarts === 1);
  e2.close();

  /* ?nointro=1 폴백 — v178 기존 동작 유지(모듈 공존 오류 0) */
  const e3 = createEnv({ search: '?nointro=1', ready: true, save: s0 });
  await flush();
  ok('?nointro=1 — 인트로 레거시 모드 · 오류 0 · 슬롯 마이그레이션은 정상', e3.intro.stats().legacy === true && e3.intro.stats().integrated === false && e3.slots.stats().errors === 0 && e3.slots.count() === 1);
  ok('?nointro=1 — 레거시 오버레이 .is-legacy · 새 버튼은 숨김 유지', e3.byId('v178Intro').classList.contains('is-legacy'));
  e3.close();
}

console.log('\n==================================================');
console.log('v181-slots  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:', FAILS); process.exit(1); }
console.log('RESULT: PASS (exit 0)');
})().catch((e) => { console.error('TEST CRASH', e); process.exit(1); });
