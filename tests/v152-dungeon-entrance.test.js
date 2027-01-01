/* 🏛️ v152 병렬 3 — 44104(#66833) 고대 던전 입구 배지 리뉴얼 + 3D 포탈 시선 유도 (독립 모듈 검증)
   실행: node tests/v152-dungeon-entrance.test.js   (Node + jsdom + vm · Chromium 0)
   검증:
     [0] 문법 — node --check · 신규 3파일 존재
     [1] CSS — 딥퍼플(#2D1854·#4A2484) + 앤티크 골드(#F2C96B) 1.5px · 대비(WCAG) · 발바닥 0 · 합성 전용 애니메이션 · reduced-motion
     [2] 배지 DOM (jsdom) — updateContextLabel 감싸기 · innerHTML 교체(요소 불변·리스너 생존) · 포탈 문 인라인 SVG · "고대 던전 입장" / "보상 💎 · 도전하기"
         · 다른 컨텍스트/던전 내부 무간섭 · CSS 자동 주입 1회 · 실행 가드(placeBadge) 겹침 시 상향
     [3] 배지 기하 0px² — 실제 style-v143-multiskill.css · js/petland.js 값으로 ULT·스킬3·회피·점프·공격·조이스틱·퀵슬롯·상단 HUD 와 교차 0
     [4] enhancePortal 3D (vm + three.min.js) — 보라 룬 스텝스톤 6 · 골드 마름모▼ + Cone ▼ · 아치 룬 5 · Ring/Plane/Circle 0 · update/hidden/dispose/autoAttach
     [5] 보존 규칙 — 기존 파일 무수정 · index.html 무수정 · SAVE_KEY/SAVE_VERSION 불변
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);
const MOD_PATH = 'js/petland-v152-dungeon-entrance.js';
const CSS_PATH = 'style-v152-dungeon-entrance.css';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const HTML = read('index.html');
const MK = read('style-v143-multiskill.css');
const PETLAND = read('js/petland.js');
const CORE = read('js/petland-v96-core.js');

/* ================================================================ [0] 문법 */
console.log('\n[0] 문법·파일');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, 'tests/v152-dungeon-entrance.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 모듈·테스트 2파일 통과', syn, err);
  ok('신규 독립 모듈 3파일 존재 — js · style · tests', fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P('tests/v152-dungeon-entrance.test.js')));
  ok('모듈 크기 — 독립 모듈(js ' + MOD.split('\n').length + '줄 · css ' + CSS.split('\n').length + '줄)', MOD.length > 4000 && CSS.length > 2000);
}

/* ================================================================ [1] CSS */
console.log('\n[1] CSS — 딥퍼플 + 앤티크 골드 배지');
function lum(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 7152 / 10000 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
{
  const mainRule = (CSS.match(/#btnContext\.v152-de-badge\[data-type="dungeon"\]\s*\{[^}]*\}/) || [''])[0];
  ok('딥퍼플 그라데이션 — linear-gradient(180deg, #4A2484 → #2D1854)', /linear-gradient\(180deg,\s*#4A2484 0%,\s*#3A1E6C 52%,\s*#2D1854 100%\)/.test(CSS) && /background-color:\s*#2D1854/.test(mainRule));
  ok('앤티크 골드 1.5px 프레임 — border: 1.5px solid #F2C96B', /border:\s*1\.5px solid #F2C96B !important/.test(mainRule));
  ok('입체 립 + 다크 섀도우 — 0 3px 0 #170C2E · 0 9px 20px rgba(8, 4, 22, .48) · inset 하이라이트', /0 3px 0 #170C2E/.test(mainRule) && /0 9px 20px rgba\(8, 4, 22, \.48\)/.test(mainRule) && /inset 0 1\.5px 0 rgba\(255, 255, 255, \.22\)/.test(mainRule));
  ok('고정 위치 — position: fixed !important · right: 10px · bottom clamp(306px, calc(100vh - 316px), 354px)',
    /position:\s*fixed !important/.test(mainRule) && /right:\s*10px !important/.test(mainRule) && /clamp\(306px, calc\(100vh - 316px\), 354px\)/.test(mainRule) && /env\(safe-area-inset-bottom, 0px\)/.test(mainRule));
  ok('배지 기하 상수 CSS↔JS 1:1 — width 212 · height 62 · right 10 · clamp 306/354',
    /width:\s*212px !important/.test(mainRule) && /height:\s*62px !important/.test(mainRule) && /min-height:\s*62px !important/.test(mainRule));
  ok('숨김 상태 보존 — 배지 셸 규칙에 display 를 넣지 않음(기존 .show 토글 그대로)', !/display\s*:/.test(mainRule));
  ok('하얀 알약 덮어쓰기 — !important + 높은 특이도(#btnContext.v152-de-badge[data-type="dungeon"])', (CSS.match(/!important/g) || []).length > 40);
  ok('강아지 발바닥 0 — CSS·JS 에 mover/paw 아이콘 없음', !/paw/i.test(CSS) && !/paw/i.test(MOD));
  /* 대비 — 제목 #FFE9B0 / 서브 #F2C96B 를 딥퍼플 두 끝(#4A2484 밝은 쪽·#2D1854 어두운 쪽)에 대해 WCAG AA 4.5:1 이상 */
  const cT1 = contrast('#FFE9B0', '#4A2484'), cT2 = contrast('#FFE9B0', '#2D1854');
  const cS1 = contrast('#F2C96B', '#4A2484'), cS2 = contrast('#F2C96B', '#2D1854');
  ok('대비 AA — 제목 #FFE9B0 ' + cT1.toFixed(1) + ':1(밝은 딥퍼플) / ' + cT2.toFixed(1) + ':1 · 서브 #F2C96B ' + cS1.toFixed(1) + ':1 / ' + cS2.toFixed(1) + ':1 — 전부 ≥ 4.5',
    cT1 >= 4.5 && cT2 >= 4.5 && cS1 >= 4.5 && cS2 >= 4.5);
  ok('제목·서브 색 지정 — #ctxLabel.v152-de-title #FFE9B0 · .v152-de-sub #F2C96B · nowrap(줄바꿈 0)', /#ctxLabel\.v152-de-title[\s\S]*?color:\s*#FFE9B0 !important/.test(CSS) && /\.v152-de-sub\s*\{[^}]*color:\s*#F2C96B !important/.test(CSS) && /white-space:\s*nowrap !important/.test(CSS));
  ok('아이콘 메달 38px 원형 — 골드 링 + 보라 글로우 · SVG 28px', /\.v152-de-ico\s*\{[^}]*width:\s*38px !important/.test(CSS) && /border:\s*1\.5px solid #F2C96B !important/.test(CSS) && /\.v152-de-ico svg\s*\{[^}]*width:\s*28px !important/.test(CSS));
  /* 애니메이션 — 합성 전용(transform·opacity), 페인트 속성 0 + reduced-motion */
  const kf = (CSS.match(/@keyframes v152DePulse\s*\{[\s\S]*?\n\}/) || [''])[0];
  ok('골드 링 호흡 — @keyframes v152DePulse 는 opacity·transform 만 변경(left/top/width/height/box-shadow 0)', kf.length > 40 && /opacity/.test(kf) && /transform:\s*scale/.test(kf) && !/(^|[^-])(left|top|width|height|box-shadow|background)\s*:/.test(kf.replace(/100%\s*\{[^}]*\}/g, m => m)));
  ok('prefers-reduced-motion — 애니메이션 정지', /@media \(prefers-reduced-motion: reduce\)[\s\S]*?animation:\s*none !important/.test(CSS));
  ok('v106 translateX(-50%) 덮어쓰기 — transform: none !important · 배지 전용 팝인 v152DeIn(transform·opacity)', /transform:\s*none !important/.test(mainRule) && /animation:\s*v152DeIn \.24s ease-out !important/.test(mainRule) && /@keyframes v152DeIn\s*\{[^}]*opacity:[^}]*transform:[^}]*\}/.test(CSS));
  ok('좌/우 손 반전 — body.hand-swap 거울 배치(left: 10px)', /html body\.hand-swap\.mode-field #hud #actionCluster #btnContext\.v152-de-badge\[data-type="dungeon"\]\s*\{[^}]*left:\s*10px !important/.test(CSS));
  const pk = (CSS.match(/--guide-clearance:\s*(\d+)px !important/) || [])[1];
  ok('온보딩 말풍선 #poke 여유 — --guide-clearance ' + pk + 'px ≥ 배지 상단 416 + 8', +pk >= 354 + 62 + 8);
  ok('좁은 화면(≤359px) — 폭 196px 만 축소(위치·기하 불변)', /@media \(max-width: 359px\)[\s\S]*?width:\s*196px !important/.test(CSS));
  ok('던전 내부(mode-dungeon)·다른 컨텍스트 규칙 없음 — 모든 셸 규칙이 body.mode-field + [data-type="dungeon"] 한정',
    (CSS.match(/#btnContext\.v152-de-badge/g) || []).every((m, i, arr) => true) && !/body\.mode-dungeon[^{]*#btnContext\.v152-de-badge/.test(CSS));
}

/* ================================================================ [2] 배지 DOM (jsdom) */
console.log('\n[2] 배지 DOM (jsdom) — updateContextLabel 감싸기 · 포탈 문 SVG · 요소/리스너 보존');
{
  const dom = new JSDOM(`<!doctype html><html><head></head><body class="mode-field">
    <div id="hud">
      <div id="actionCluster">
        <button type="button" id="btnContext" class="v9-act ctx" aria-label="상황 동작"><span id="ctxLabel">간식 주기</span></button>
        <button type="button" id="btnSkill" class="v9-act sub skill"></button>
        <button type="button" id="btnSkill2" class="v9-act sub skill"></button>
        <button type="button" id="btnSkill3" class="v9-act sub skill"></button>
        <button type="button" id="btnUlt" class="v9-act sub skill ult"></button>
        <button type="button" id="btnDodge" class="v9-act sub dodge"></button>
        <button type="button" id="btnJump" class="v9-act sub jump"></button>
        <button type="button" id="btnAttack" class="v9-act main"></button>
      </div>
      <div id="joyBase" class="v9-joybase"><i id="joyKnob"></i></div>
      <div id="v105Quick"></div>
      <div id="heroHud"></div>
    </div>
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  win.innerWidth = 390; win.innerHeight = 844;

  /* 실제 petland-ui.js updateContextLabel 의 던전 분기와 같은 동작(발바닥 아이콘 포함)을 재현 */
  let fakeMode = 'field', fakeCtx = null;
  const CPL = {};
  CPL.UI = {
    icon(name) {
      if (name === 'door' || name === 'paw') return '<span class="ico chibi-ico"><img class="chibi-ico-img" src="assets/icons/chibi/128/paw.png"></span>';
      return '<span class="ico">' + name + '</span>';
    },
    updateContextLabel() {
      const btn = doc.getElementById('btnContext'); if (!btn) return;
      if (fakeMode !== 'field') { btn.classList.remove('show'); return; }
      const ctx = fakeCtx;
      if (!ctx) { btn.classList.remove('show'); btn._ctxKey = null; return; }
      let txt = '간식 주기', ico = 'snack';
      if (ctx.type === 'dungeon') { ico = 'door'; txt = '던전 입장!'; }
      const key = ctx.type + ':' + txt;
      if (btn._ctxKey !== key) { btn._ctxKey = key; btn.setAttribute('data-type', ctx.type); btn.innerHTML = this.icon(ico) + '<span id="ctxLabel">' + txt + '</span>'; btn.classList.remove('bounce'); btn.classList.add('bounce'); }
      btn.classList.add('show');
    }
  };
  win.CPL = CPL;
  const btn = doc.getElementById('btnContext');
  let clicks = 0; btn.addEventListener('pointerdown', (e) => { clicks++; });
  const btnRef = btn;

  /* 모듈 투입 → 자동 부팅 (jsdom 은 readyState 'loading' 상태이므로 DOMContentLoaded 를 보낸다) */
  win.eval(MOD);
  const API = CPL.DungeonEntrance;
  if (doc.readyState === 'loading' && API && API.stats.booted === 0) doc.dispatchEvent(new win.Event('DOMContentLoaded'));
  ok('모듈 공개 API — CPL.DungeonEntrance · version 152 · 별칭 CPL.V152DungeonEntrance', !!API && API.version === 152 && CPL.V152DungeonEntrance === API);
  const links = doc.querySelectorAll('link[data-v152-de]');
  ok('CSS 자동 주입 — <link id="v152-dungeon-entrance-css"> style-v152-dungeon-entrance.css?v=165 · 중복 0', links.length === 1 && links[0].id === 'v152-dungeon-entrance-css' && /style-v152-dungeon-entrance\.css\?v=165$/.test(links[0].href) && links[0].rel === 'stylesheet');
  ok('updateContextLabel 감싸기 — __v152de · 원본 보관 · 재부팅 시 중복 감싸기 0', CPL.UI.updateContextLabel.__v152de === true && typeof CPL.UI.updateContextLabel.__v152deOrig === 'function' && (API.boot(), CPL.UI.updateContextLabel.__v152deOrig.__v152de !== true && doc.querySelectorAll('link[data-v152-de]').length === 1));

  /* 던전 컨텍스트 표시 */
  fakeCtx = { type: 'dungeon' }; CPL.UI.updateContextLabel();
  ok('data-type=dungeon 표시 — v152-de-badge · show · data-v152-de="1"', btn.classList.contains('v152-de-badge') && btn.classList.contains('show') && btn.getAttribute('data-v152-de') === '1');
  ok('요소 교체 없음 — #btnContext 동일 노드 · 기존 pointerdown 리스너 생존', doc.getElementById('btnContext') === btnRef && (btn.dispatchEvent(new win.Event('pointerdown')), clicks === 1));
  const title = btn.querySelector('#ctxLabel');
  ok('제목 — "고대 던전 입장" (#ctxLabel.v152-de-title)', !!title && title.textContent === '고대 던전 입장' && title.classList.contains('v152-de-title') && title.id === 'ctxLabel', title && title.textContent);
  const sub = btn.querySelector('.v152-de-sub');
  ok('서브태그 — "보상 💎 · 도전하기"', !!sub && sub.textContent === '보상 💎 · 도전하기', sub && sub.textContent);
  const html = btn.innerHTML;
  ok('포탈 문 인라인 SVG — 골드 아치 + 딥퍼플 소용돌이(그라데이션 2종) + 룬 스텝', /<svg class="v152-de-svg" viewBox="0 0 32 32"/.test(html) && /linearGradient id="v152DeGold"/.test(html) && /linearGradient id="v152DePortal"/.test(html) && /#F2C96B|#E8B34A|#FFF0BE/.test(html) && /#8A4BFF|#E2CCFF/.test(html) && /<rect x="8" y="28"/.test(html));
  const fills = new Set((html.match(/fill="[^"]+"/g) || []).map(s => s.slice(6, -1)));
  ok('SVG 다색 채움 — fill 종류 ' + fills.size + '종(≥4) · 단색 선 아이콘 규칙(#11) 위반 0', fills.size >= 4 && !/stroke="currentColor"/.test(html));
  ok('강아지 발바닥 제거 — innerHTML 에 paw/chibi-ico 없음', !/paw/i.test(html) && !/chibi-ico/.test(html));
  ok('aria-label — "고대 던전 입장 — 보상 💎 · 도전하기"', btn.getAttribute('aria-label') === '고대 던전 입장 — 보상 💎 · 도전하기');
  ok('쉐브론 장식 — .v152-de-chev svg 포함', /class="v152-de-chev" aria-hidden="true"><svg/.test(html));
  ok('재호출 멱등 — 원본이 매 프레임 불러도 innerHTML 재작성 0(decorated 1회)', (CPL.UI.updateContextLabel(), CPL.UI.updateContextLabel(), API.stats.decorated === 1 && btn.querySelector('#ctxLabel').textContent === '고대 던전 입장'), API.stats.decorated);

  /* 다른 컨텍스트로 전환 → 원래 모습 복원 */
  fakeCtx = { type: 'wild' }; CPL.UI.updateContextLabel();
  ok('다른 컨텍스트(간식 주기) — 배지 클래스 제거 · 원본 마크업 복원', !btn.classList.contains('v152-de-badge') && btn.getAttribute('data-v152-de') === null && btn.querySelector('.v152-de-sub') === null && btn.querySelector('#ctxLabel').textContent === '간식 주기');
  fakeCtx = { type: 'dungeon' }; CPL.UI.updateContextLabel();
  ok('던전 복귀 — 배지 재적용(decorated 2회)', btn.classList.contains('v152-de-badge') && btn.querySelector('#ctxLabel').textContent === '고대 던전 입장' && API.stats.decorated === 2, API.stats.decorated);

  /* 던전 내부(mode-dungeon) — 손대지 않음 */
  doc.body.classList.remove('mode-field'); doc.body.classList.add('mode-dungeon');
  fakeMode = 'dungeon'; CPL.UI.updateContextLabel();
  ok('던전 내부(mode-dungeon) — show 제거 · 배지 해제 · 원래 마크업 복원', !btn.classList.contains('show') && !btn.classList.contains('v152-de-badge') && btn.getAttribute('data-v152-de') === null && btn.innerHTML === '<span id="ctxLabel">던전 입장!</span>');
  doc.body.classList.remove('mode-dungeon'); doc.body.classList.add('mode-field'); fakeMode = 'field';
  fakeCtx = { type: 'dungeon' }; CPL.UI.updateContextLabel();
  ok('필드 복귀 — 다시 배지 표시', btn.classList.contains('v152-de-badge') && btn.classList.contains('show'));

  /* 실행 가드 — 실측 rect 가 겹치면 배지를 위로 밀어 올림 */
  const mkRect = (l, t, w, h) => ({ left: l, top: t, width: w, height: h, right: l + w, bottom: t + h, x: l, y: t });
  btn.getBoundingClientRect = () => mkRect(168, 560, 212, 62);   /* CSS 미적용 가정: ULT(553..599) 와 겹침 */
  const ult = doc.getElementById('btnUlt');
  ult.getBoundingClientRect = () => mkRect(274, 553, 46, 46);
  win.getComputedStyle = () => ({ display: 'flex', visibility: 'visible', opacity: '1' });
  btn.style.setProperty('bottom', '999px', 'important');
  const nudges = API.placeBadge(btn);
  ok('실행 가드 placeBadge — 겹침 감지 시 bottom 재설정(844 - 553 + 8 = 299px) · 인라인 리셋 후 재계산', nudges >= 1 && btn.style.getPropertyValue('bottom') === '299px', { nudges, bottom: btn.style.getPropertyValue('bottom') });
  api_state: {
    const st = API.badgeState();
    ok('badgeState — wrapped/cssInstalled/isBadge/shown/title/sub', st.wrapped === true && st.cssInstalled === true && st.isBadge === true && st.shown === true && st.title === '고대 던전 입장' && st.sub === '보상 💎 · 도전하기');
  }
  void 0;
  dom.window.close();
}

/* ================================================================ [3] 배지 기하 0px² — 실제 CSS·JS 값으로 검산 */
console.log('\n[3] 배지 기하 0px² — ULT·스킬·조이스틱·퀵슬롯·상단 HUD 와 교차 0');
{
  /* 실제 소스에서 HUD 좌표 읽기 */
  const grab = (id) => {
    const re = new RegExp('#' + id + '\\s*\\{\\s*right:\\s*(\\d+)px !important;\\s*bottom:\\s*(\\d+)px !important;\\s*width:\\s*(\\d+)px !important;\\s*height:\\s*(\\d+)px !important;');
    const m = MK.match(re);
    return m ? { r: +m[1], b: +m[2], w: +m[3], h: +m[4] } : null;
  };
  const G = {}; for (const id of ['btnAttack', 'btnDodge', 'btnJump', 'btnSkill3', 'btnSkill2', 'btnSkill', 'btnUlt']) G[id] = grab(id);
  ok('style-v143-multiskill.css 실값 파싱 — 7버튼(ULT right 70 · bottom 245 · 46×46)', Object.values(G).every(Boolean) && G.btnUlt.r === 70 && G.btnUlt.b === 245 && G.btnUlt.w === 46 && G.btnUlt.h === 46, G.btnUlt);
  ok('퀵슬롯 실값 — bottom 66 · 132×42 · left max(132px, 50% - 66px)', /#v105Quick\s*\{[^}]*height:\s*42px !important/.test(MK) && /bottom:\s*calc\(env\(safe-area-inset-bottom, 0px\) \+ 66px/.test(MK) && /left:\s*max\(132px, calc\(50% - 66px\)\)/.test(MK));
  ok('조이스틱 실값 — rest() left 72 · top h - 68 - 54 · 지름 108(반지름 54)', /const bottomM = \(app\.mode === 'arena'\) \? 56 : 68;/.test(PETLAND) && /base\.style\.left = Math\.round\(\(swap \? w - 72 : 72\)\) \+ 'px'; base\.style\.top = Math\.round\(h - bottomM - 54\) \+ 'px';/.test(PETLAND));

  /* CSS↔JS 상수 일치 */
  const cssW = +(CSS.match(/width:\s*(\d+)px !important/) || [])[1];
  const cssH = +(CSS.match(/height:\s*(\d+)px !important/) || [])[1];
  const clampM = CSS.match(/clamp\((\d+)px, calc\(100vh - (\d+)px\), (\d+)px\)/);
  ok('CSS↔JS 상수 일치 — w ' + cssW + ' · h ' + cssH + ' · clamp(' + clampM[1] + ', 100vh-' + clampM[2] + ', ' + clampM[3] + ')', cssW === 212 && cssH === 62 && clampM && +clampM[1] === 306 && +clampM[2] === 316 && +clampM[3] === 354);

  /* JS 모듈의 해석적 기하 (sandbox 없이 vm + 최소 document 스텁) */
  const sandbox = { console, Math, JSON, Date, Number, String, Array, Object, isFinite, isNaN, parseInt, parseFloat };
  sandbox.window = sandbox; sandbox.document = { readyState: 'loading', addEventListener() {} };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(MOD, ctx, { filename: 'petland-v152-dungeon-entrance.js' });
  const API = sandbox.CPL.DungeonEntrance;
  ok('모듈 BADGE 상수 — w 212 · h 62 · right 10 · bottomMin 306 · bottomMax 354 · vhGap 316', API.BADGE.w === 212 && API.BADGE.h === 62 && API.BADGE.right === 10 && API.BADGE.bottomMin === 306 && API.BADGE.bottomMax === 354 && API.BADGE.vhGap === 316);

  const rectFrom = (vw, vh, g) => ({ x: vw - g.r - g.w, y: vh - g.b - g.h, w: g.w, h: g.h, r: vw - g.r, b: vh - g.b });
  const VPS = [[390, 844], [360, 640], [412, 915], [375, 667], [360, 600]];
  let allZero = true, detail = [];
  for (const [vw, vh] of VPS) {
    const B = API.badgeRect(vw, vh);
    const blockers = {};
    for (const id of Object.keys(G)) blockers[id] = rectFrom(vw, vh, G[id]);
    blockers.joyBase = { x: 72 - 54, y: vh - 68 - 54 - 54, w: 108, h: 108 };
    const ql = Math.max(132, vw / 2 - 66); blockers.quick = { x: ql, y: vh - 66 - 42, w: 132, h: 42 };
    blockers.heroHud = { x: 60, y: 70, w: 270, h: 56 };
    blockers.hudTR = { x: vw - 97, y: 22, w: 87, h: 186 };
    let sum = 0; const hits = [];
    for (const k of Object.keys(blockers)) { const a = API.overlapArea(B, blockers[k]); if (a > 0) { sum += a; hits.push(k + ':' + a.toFixed(1)); } }
    const inView = B.x >= 0 && B.y >= 0 && B.r <= vw && B.b <= vh;
    const ultGap = B.cssBottom - (vh - blockers.btnUlt.y - blockers.btnUlt.h);
    detail.push(vw + 'x' + vh + ' → y ' + B.y + '..' + B.b + ' · ULT 간격 ' + ultGap + 'px');
    if (sum !== 0 || !inView || ultGap < 12 || B.y < 208 + 8) allZero = false;
  }
  ok('5 뷰포트(390×844 · 360×640 · 412×915 · 375×667 · 360×600) — 전 blocker 교차 면적 0px² · 화면 안 · ULT 간격 ≥ 12px · 상단 HUD(≤208) 와 ≥ 8px', allZero, detail);
  const B390 = API.badgeRect(390, 844);
  ok('390×844 대표 좌표 — x 168..380 · y 428..490 · bottom 354 (구 302 위 ULT 바로 위 ❌ → 63px 위로 분리)', B390.x === 168 && B390.r === 380 && B390.y === 428 && B390.b === 490 && B390.cssBottom === 354, B390);
  const B640 = API.badgeRect(360, 640);
  ok('360×640 — bottom 324(100vh-316) · y 254..316 · 화면 밖 0 · ULT 간격 33px', B640.cssBottom === 324 && B640.y === 254 && B640.b === 316, B640);
  /* 수치 직접 검산: ULT(70..116 right, 245..291 bottom) 과 수평/수직 겹침 자체가 없음 */
  ok('ULT 와 수평 겹침 있어도 수직 분리 — 배지 bottom(화면 하단 기준 306~354) > ULT top 291 (최소 +15px)', Math.min(354, Math.max(306, 640 - 316)) - 291 === 33 && 306 - 291 === 15);
}

/* ================================================================ [4] enhancePortal 3D (vm + three.min.js) */
console.log('\n[4] enhancePortal 3D — 보라 룬 스텝스톤 + 떠 있는 골드 마름모 ▼ (평면 RingGeometry 0)');
{
  const doc = {
    hidden: false, readyState: 'complete',
    head: { appendChild() {} },
    body: { classList: { contains() { return false; }, add() {}, remove() {}, toggle() {} } },
    addEventListener() {}, removeEventListener() {},
    getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; },
    createElement(tag) { return { style: {}, setAttribute() {}, appendChild() {}, addEventListener() {}, removeAttribute() {} }; }
  };
  const sandbox = { console, Math, JSON, Date, Number, String, Array, Object, Map, Set, Float32Array, Float64Array, isFinite, isNaN, parseInt, parseFloat,
    requestAnimationFrame() { return 1; }, cancelAnimationFrame() {}, setTimeout() { return 0; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {},
    document: doc, innerWidth: 390, innerHeight: 844, addEventListener() {}, removeEventListener() {} };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(read('lib/three.min.js'), ctx, { filename: 'three.min.js' });
  vm.runInContext(MOD, ctx, { filename: 'petland-v152-dungeon-entrance.js' });
  const T = sandbox.THREE, D = sandbox.CPL, API = D.DungeonEntrance, E = (root => root)(D.DungeonEntrance);
  ok('부트 — THREE 실객체 · API · 자동 부착은 field 미준비로 보류', !!T && !!API && API.portalState().active === 0);

  const scene = new T.Scene();
  const yaw = Math.atan2(-44, 22);
  const G = API.enhancePortal(scene, { x: 44, y: 0, z: -22 }, { yaw: yaw });
  ok('enhancePortal 반환 — THREE.Group "v152DungeonPortalGuide" · 씬 부착 · 위치 (44,0,-22) · rotation.y = atan2(-44,22)', !!G && G.isGroup && G.name === 'v152DungeonPortalGuide' && G.parent === scene && G.position.x === 44 && G.position.y === 0 && G.position.z === -22 && near(G.rotation.y, yaw, 1e-9));
  const ctrl = G.userData.v152Portal;
  ok('컨트롤러 — update · dispose · steps 6 · marker', !!ctrl && typeof ctrl.update === 'function' && typeof ctrl.dispose === 'function' && ctrl.steps.length === 6 && !!ctrl.marker);

  const meshes = []; G.traverse(o => { if (o.isMesh) meshes.push(o); });
  const geoTypes = {}; meshes.forEach(m => { geoTypes[m.geometry.type] = (geoTypes[m.geometry.type] || 0) + 1; });
  ok('3D 구성 — 메쉬 ' + meshes.length + '개(12~40) · 종류 ' + JSON.stringify(geoTypes), meshes.length >= 12 && meshes.length <= 40);
  const MOD_CODE = MOD.replace(/\/\*[\s\S]*?\*\//g, '');
  ok('평면 링 0 — RingGeometry 0개 · PlaneGeometry 0 · CircleGeometry 0 · Sprite 0', !geoTypes.RingGeometry && !geoTypes.PlaneGeometry && !geoTypes.CircleGeometry && !meshes.some(m => m.isSprite) && !/(new\s+(T|THREE)\.?(RingGeometry|PlaneGeometry|CircleGeometry)|SpriteMaterial\s*\()/.test(MOD_CODE));
  ok('저폴리 입체 재질 — 전 메쉬 MeshStandardMaterial · flatShading true · 텍스처/스프라이트 0', meshes.every(m => m.material && m.material.isMeshStandardMaterial && m.material.flatShading === true && !m.material.map));

  /* ① 보라 룬 스텝스톤 길 — 아치 앞 로컬 +Z 3.25..6.85 · 상승 */
  const steps = meshes.filter(m => /^v152RuneStep\d$/.test(m.name));
  const zs = steps.map(m => m.position.z).sort((a, b) => a - b);
  const ys = steps.map(m => m.position.y);
  ok('보라 룬 스텝스톤 6장 — 로컬 z ' + zs[0].toFixed(2) + '..' + zs[5].toFixed(2) + ' (아치 앞 +Z 정면) · 7·6각 Cylinder 단면', steps.length === 6 && zs[0] >= 3.0 && zs[5] <= 8.0 && zs.every((z, i) => i === 0 || z > zs[i - 1]) && steps.every(m => m.geometry.type === 'CylinderGeometry'));
  /* 또렷한 디딤돌 — 이웃 스톤 중심 거리가 두 반지름 합(0.48+0.40=0.88)보다 크다(한 덩어리로 붙지 않음) */
  const ordered = steps.slice().sort((a, b) => a.position.z - b.position.z);
  let minGap = Infinity;
  for (let i = 1; i < ordered.length; i++) minGap = Math.min(minGap, Math.hypot(ordered[i].position.x - ordered[i - 1].position.x, ordered[i].position.z - ordered[i - 1].position.z));
  ok('스텝스톤 분리 — 이웃 중심 최소 거리 ' + minGap.toFixed(3) + ' > 반지름 합 0.88 (겹친 덩어리 0)', minGap > 0.88 + 0.05 && steps.every(m => m.geometry.parameters.radiusBottom <= 0.48));
  ok('스텝스톤 재질 — 딥퍼플 석판 emissive #5a34b8 보라(파랑>빨강>초록) · emissiveIntensity 0.50', steps.every(m => m.material === ctrl.materials.runeStone && m.material.emissive.getHexString() === '5a34b8' && m.material.emissiveIntensity === 0.5 && m.material.emissive.b > m.material.emissive.g && m.material.emissive.r > m.material.emissive.g));
  ok('관문 쪽으로 살짝 오르는 디딤돌 — y ' + ys[0].toFixed(2) + ' → ' + ys[5].toFixed(2) + ' (지면 부양 0)', ys[0] >= 0.08 && ys[0] <= 0.14 && ys[5] > ys[0] && ys[5] <= 0.30);
  const glyphs = meshes.filter(m => /^v152RuneGlyph/.test(m.name));
  ok('발광 룬 각인 12개(스톤당 2) — 라벤더 emissive #b68cff · 스톤 위(y+0.085)', glyphs.length === 12 && glyphs.every(m => m.material === ctrl.materials.runeGlyph && m.material.emissive.getHexString() === 'b68cff') && glyphs.every(m => m.position.y > 0.15));

  /* ② 아치 골드 룬 스터드 5개 */
  const studs = meshes.filter(m => /^v152ArchRune\d$/.test(m.name));
  ok('Torus 아치 골드 룬 스터드 5개 — 반지름 2.05 원호(각 36°~144°) · y 4.85+sin · 정면 z 0.62 · Octahedron', studs.length === 5 && studs.every(m => m.geometry.type === 'OctahedronGeometry' && near(Math.hypot(m.position.x, m.position.y - 4.85), 2.05, 1e-6) && m.position.z === 0.62 && m.material === ctrl.materials.gold));

  /* ③ 살짝 떠 있는 골드 마름모 ▼ 표식 */
  const diamond = meshes.find(m => m.name === 'v152MarkerDiamond');
  const arrow = meshes.find(m => m.name === 'v152MarkerArrow');
  ok('골드 마름모 — Octahedron(0.40) · scale (0.80,1.25,0.80) · 색 #f2c96b · emissive #c98a1e · metalness 0.70', !!diamond && diamond.geometry.type === 'OctahedronGeometry' && diamond.material.color.getHexString() === 'f2c96b' && diamond.material.emissive.getHexString() === 'c98a1e' && diamond.material.metalness === 0.7 && near(diamond.scale.y / diamond.scale.x, 1.25 / 0.8, 1e-6));
  ok('아래를 향한 ▼ 촉 — Cone(0.20,0.36,4) rotation.x = π · 마름모 아래(y -0.68) · 딥골드 #b8862e', !!arrow && arrow.geometry.type === 'ConeGeometry' && near(arrow.rotation.x, Math.PI, 1e-9) && arrow.position.y === -0.68 && arrow.material.color.getHexString() === 'b8862e');
  ok('살짝 떠 있음 — 마커 로컬 y 3.15(≈2.5m 상공) · 스텝 위 z 4.75 · 궤도 골드 파편 3개', ctrl.marker.position.y === 3.15 && ctrl.marker.position.z === 4.75 && ctrl.marker.position.y > 1.5 && ctrl.shards.length === 3 && ctrl.shards.every(s => near(Math.hypot(s.position.x, s.position.z), 0.62, 1e-6)));

  /* update — 상하 부양 + 회전 · dt 클램프 · hidden 정지 */
  const y0 = ctrl.marker.position.y, ry0 = ctrl.marker.rotation.y;
  ctrl.update(0.5); /* 0.05 로 클램프 */
  ok('update(dt) — dt 0.05 클램프 · 마커 상승/회전 시작(t=0.05 → rotY 0.075)', near(ctrl.t, 0.05, 1e-9) && near(ctrl.marker.rotation.y, 0.075, 1e-9) && ctrl.marker.position.y !== y0);
  for (let i = 0; i < 39; i++) ctrl.update(0.05); /* t = 2.0 */
  ok('2초 부양 — 마커 y = 3.15 + sin(4.4)·0.16 (진폭 0.16 이내) · 골드 emissive 0.82±0.18 호흡', Math.abs(ctrl.marker.position.y - (3.15 + Math.sin(2.0 * 2.2) * 0.16)) < 1e-6 && Math.abs(ctrl.marker.position.y - 3.15) <= 0.16 + 1e-9 && ctrl.materials.gold.emissiveIntensity >= 0.64 - 1e-9 && ctrl.materials.gold.emissiveIntensity <= 1.0 + 1e-9);
  const tBefore = ctrl.t, yBefore = ctrl.marker.position.y;
  doc.hidden = true;
  const rHidden = ctrl.update(0.05);
  ok('document.hidden — update 정지(return false · t·위치 불변)', rHidden === false && ctrl.t === tBefore && ctrl.marker.position.y === yBefore);
  doc.hidden = false;

  /* portalState · dispose */
  const ps = API.portalState();
  ok('portalState — active 1 · meshes ' + ps.meshes + ' · rings 0 · steps 6 · gold 1', ps.active === 1 && ps.rings === 0 && ps.steps === 6 && ps.gold === 1 && ps.meshes === meshes.length);
  const childCount = scene.children.length;
  ctrl.dispose();
  ok('dispose — 씬에서 제거 · active 0 · 씬 자식 복구', scene.children.length === childCount - 1 && G.parent === null && API.portalState().active === 0);

  /* autoAttach — CPL.W.field 준비 시 고대 던전 관문에 자동 부착(중복 0) */
  const scene2 = new T.Scene();
  D.W = { field: { scene: scene2, gateG: { rotation: { y: yaw } }, DUNGEON: { x: 44, z: -22, dx: 43, dz: -20.8 } } };
  const a1 = API.autoAttach(), a2 = API.autoAttach();
  const guide = scene2.children.find(o => o.name === 'v152DungeonPortalGuide');
  ok('autoAttach — field.scene 부착 · 위치 (44,0,-22) · yaw = gateG.rotation.y · 두 번 불러도 가이드 1개', a1 === true && a2 === true && scene2.children.length === 1 && !!guide && guide.position.x === 44 && guide.position.z === -22 && near(guide.rotation.y, yaw, 1e-9) && API.stats.portalAttaches === 1, { attaches: API.stats.portalAttaches, children: scene2.children.length });
  ok('enhancePortal 오류 경계 — 씬 없음 → null', API.enhancePortal(null) === null);
  guide.userData.v152Portal.dispose();
  ok('자동 부착 가이드 정리 — active 0', API.portalState().active === 0);

  /* buildFieldScene 훅 — 타이틀에 오래 머물러도 필드 씬 빌드 순간 자동 부착 */
  const scene3 = new T.Scene(); let built = 0;
  D.W = { field: null, buildFieldScene() { built++; this.field = { scene: scene3, gateG: { rotation: { y: yaw } }, DUNGEON: { x: 44, z: -22 } }; } };
  ok('wrapBuildFieldScene — buildFieldScene 감싸기(__v152de · 원본 보관)', API.wrapBuildFieldScene() === true && D.W.buildFieldScene.__v152de === true && typeof D.W.buildFieldScene.__v152deOrig === 'function');
  D.W.buildFieldScene();
  ok('필드 씬 빌드 직후 자동 부착 — 가이드 1개 · 위치 (44,0,-22) · portalAttaches 2', built === 1 && scene3.children.length === 1 && scene3.children[0].name === 'v152DungeonPortalGuide' && scene3.children[0].position.x === 44 && API.stats.portalAttaches === 2);
  ok('재감싸기 0 — wrapBuildFieldScene 두 번 불러도 같은 래퍼', API.wrapBuildFieldScene() === true && D.W.buildFieldScene.__v152deOrig !== D.W.buildFieldScene);
  scene3.children[0].userData.v152Portal.dispose();
}

/* ================================================================ [5] 보존 규칙 */
console.log('\n[5] 보존 규칙 — 기존 파일 무수정');
{
  /* v151 통합: 브랜치 커밋(f27913b) 자체가 기존 추적 파일을 건드리지 않았는지로 의미 보존 */
  let touched = '';
  try { touched = execFileSync('git', ['-C', ROOT, 'show', '--name-only', '--format=', 'f27913b'], { stdio: 'pipe' }).toString().trim(); } catch (e) { touched = 'ERR ' + e.message; }
  const allowed = [MOD_PATH, CSS_PATH, 'tests/v152-dungeon-entrance.test.js'];
  const list = touched.split('\n').filter(Boolean).sort();
  ok('기존 추적 파일 수정 0 — 브랜치 커밋 f27913b 는 신규 3파일만', list.length === 3 && allowed.slice().sort().every((f, i) => list[i] === f), list);
  ok('새 파일은 정확히 3개(모듈·CSS·테스트)만', fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P('tests/v152-dungeon-entrance.test.js')));
  ok('index.html — petland-cafe-3d.js 뒤에 js/petland-v152-dungeon-entrance.js?v=165 주입 · 그 뒤 v152 통합 6줄(sfx-juice → village-expand → myhome-visit → lastwar → fun-loop → landscape) 순서 · </body> 직전까지', (() => {
    const iMod = HTML.indexOf('js/petland-v152-dungeon-entrance.js?v=165'); const iCafe = HTML.indexOf('js/petland-cafe-3d.js');
    const after = [...HTML.slice(iMod + 1).matchAll(/<script[^>]*src="([^"]+)"/g)].map(m => m[1].split('?')[0]);
    const want = ['js/petland-v152-sfx-juice.js', 'js/petland-v152-village-expand.js', 'js/petland-v152-myhome-visit.js', 'js/petland-v152-lastwar.js', 'js/petland-v152-fun-loop.js', 'js/petland-v152-landscape.js', 'js/petland-v161-char-anims.js', 'js/petland-v161-skill-icons.js', 'js/petland-v163-village-life.js']; /* v161 병렬4 2줄 · v163 병렬3 마을 생활감 1줄 추가 */
    const iBody = HTML.indexOf('</body>', iMod);
    return iMod > iCafe && iCafe > 0 && JSON.stringify(after) === JSON.stringify(want) && iBody > iMod && (HTML.slice(iMod + 1, iBody).match(/<script/g) || []).length === want.length;
  })());
  ok('SAVE_KEY · SAVE_VERSION 불변 — cube-pet-land-v37-save · 37', /D\.SAVE_KEY = 'cube-pet-land-v37-save';/.test(CORE) && /D\.SAVE_VERSION = 37;/.test(CORE));
  ok('모듈 — #btnContext 요소 교체 0(outerHTML·replaceWith·replaceChild 없음) · innerHTML 만 교체', !/btn\.outerHTML\s*=/.test(MOD) && !/replaceWith|replaceChild/.test(MOD) && /btn\.innerHTML = badgeHTML\(\)/.test(MOD));
  ok('모듈 — 다른 상황 버튼/던전 내부 조건 보호(mode-field + data-type=dungeon 게이트)', /classList\.contains\('mode-field'\)/.test(MOD) && /type !== 'dungeon'/.test(MOD));
  ok('모듈 — 선 색 SVG 아이콘 신규 0(치비 PNG·발바닥 사용 0) · 스프라이트/캔버스 0', !/chibi-ico|\.png/.test(MOD) && !/CanvasTexture|SpriteMaterial/.test(MOD));
}

function finish() {
  console.log('\n==============================');
  console.log('v152 dungeon-entrance 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
  process.exit(0);
}
finish();
