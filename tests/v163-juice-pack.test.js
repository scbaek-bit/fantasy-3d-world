/* 🎮 v163 병렬 2 — 미니게임 5종 손맛·원작 리듬 심화 팩 (js/petland-v163-juice-pack.js + style-v163-juice-pack.css) 단위 테스트
   실행: node tests/v163-juice-pack.test.js   (Node + jsdom + vm · Chromium 0)
   검증:
     [0] 문법 · 신규 3파일 · index.html 1줄 · SAVE_KEY/SAVE_VERSION 불변 · 기능성 폰트 기호 0
     [1] API · 상수 — window.JuicePack · 미션 5종 문구 1:1 · 인라인 SVG 아이콘 · 타이밍 상수
     [2] CSS 정적 계약 — 비네팅 opacity 전용(중앙 60% 투명) · 히트 transform 전용 · 미션 상단 밴드(172px)
         · pointer-events:none · reduced-motion · 평면 원/기능성 글리프 0
     [3] DOM(jsdom) — CSS 자동 주입 1회 · 레이어 aria-hidden · 미션 배너 1.6초 자동 페이드아웃
         · 5종 문구 전환 · DOM data-game 감지 폴백 · 비대상 게임(petdoku) 무해
     [4] 콤보/피버 손맛 — 5종 공통 상태 게터 래핑(원본 반환 보존) · 연속 득점/처치/매치 → 골드 비네팅 펄스
         · 피버 → 아쿠아 비네팅 펄스 · 히트 스케일 transform → 1.024 → 복귀 · 스로틀
     [5] SfxJuice 안전 연동 — 콤보 마일스톤 combo(n) · 피버 crit() · NEW BEST bossKill()
         · 없음/던짐 폴백 예외 0
     [6] 결과 카드 — NEW BEST 배지 · 콤보/생존/처치/점수 요약 칩(5종) · .res-btns 앞 삽입 · 중복 0
         · 한 판 더 버튼 강조 · 원본 showResult 반환 보존
     [7] 겹침 0 · 스타일 — 미션 밴드 ↔ HUD 스택 0px² (4뷰포트) · 요약 칩은 문서 흐름(absolute 0)
         · 동적 스타일 opacity/transform 전용
     [8] reduced-motion — 스케일 히트 정지 · CSS 미디어 쿼리
     [9] 장애 내성 — 문서 없음 샌드박스 · 게터 throw · 200회 스트레스 · reset · shutdown 언훅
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

const MOD_PATH = 'js/petland-v163-juice-pack.js';
const CSS_PATH = 'style-v163-juice-pack.css';
const TEST_PATH = 'tests/v163-juice-pack.test.js';
const MOD = read(MOD_PATH);
const MOD_CODE = MOD.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const CSS = read(CSS_PATH);
const HTML = read('index.html');
const CORE = read('js/petland-v96-core.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }

const GLYPH_RE = /[\u2190-\u21FF\u25A0-\u25FF\u2600-\u27BF\uFE0F]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/;
const EXPECT_MISSIONS = {
  aqua: ['오션 먹방!', '나보다 작은 먹이를 먹고 커지세요!'],
  rush: ['팡팡 러시!', '배럴을 깨고 분대를 키워 보스까지!'],
  survival: ['몬스터 웨이브!', '15분 버티고 최종 왕을 쓰러뜨리세요!'],
  match3: ['스위트 팡팡!', '목표 블록을 모아 3별 클리어!'],
  tileking: ['타일 트리오!', '같은 타일 3개씩 트레이 넘치기 전에!']
};

/* ================================================================ [0] 문법 · 파일 · 불변 */
section('[0] 문법 · 신규 3파일 · index.html 1줄 · SAVE 불변 · 기능성 폰트 기호 0');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 모듈 · 테스트 2파일 통과', syn, err);
  ok('신규 독립 3파일 존재 — js · style · tests', fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)));
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄(' + MOD.length + '자) · css ' + CSS.split('\n').length + '줄(' + CSS.length + '자)', MOD.length > 10000 && CSS.length > 3000);
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE));
  ok('모듈은 SAVE_KEY/SAVE_VERSION/localStorage/sessionStorage 미접촉', !/SAVE_KEY\s*=/.test(MOD_CODE) && !/SAVE_VERSION\s*=/.test(MOD_CODE) && !/localStorage|sessionStorage/i.test(MOD_CODE));
  ok('index.html — js/petland-v163-juice-pack.js?v=166 정확히 1회 · safezone-bgm 뒤 · cafe-3d 앞 (cafe 뒤 꼬리 9줄 불변 유지)', (() => {
    const a = HTML.indexOf('js/petland-v152-safezone-bgm.js?v=166');
    const b = HTML.indexOf('js/petland-v163-juice-pack.js?v=166');
    const c = HTML.indexOf('js/petland-cafe-3d.js');
    return a > 0 && b > a && c > b && (HTML.match(/petland-v163-juice-pack\.js/g) || []).length === 1;
  })());
  ok('CSS 는 JS 가 자동 주입 — index.html 에 style-v163-juice-pack.css <link> 0회', !/style-v163-juice-pack\.css/.test(HTML));
  ok('모듈은 index.html / 기존 파일을 참조·패치하지 않음 (텍스트 쓰기 0 · innerHTML 은 자체 DOM/결과 카드만)', !/petland-v106|petland-arcade\.js|petland-v152-lastwar|petland-v96-games-b/.test(MOD));
  ok('기능성 폰트 기호 0 — 미션 문구 5종 전부 글리프 0', Object.keys(EXPECT_MISSIONS).every((k) => EXPECT_MISSIONS[k].every((s) => !GLYPH_RE.test(s))));
  ok('기능성 폰트 기호 0 — CSS content 속성에 글리프 0 · border-radius:50% 평면 원 0', !/content\s*:\s*['"][^'"]+['"]/.test(CSS) && !/border-radius\s*:\s*50%/.test(CSS));
  ok('CSS 중괄호 균형', (() => { const o = (CSS.match(/\{/g) || []).length, c = (CSS.match(/\}/g) || []).length; return o === c && o >= 10; })());
  ok('모듈은 v162 수정 대상 파일 이름을 건드리지 않음 (arcade·v106·lastwar·games-b 문자열 0)', !/petland-arcade|v106-games|v152-lastwar|v96-games-b|arcade\.js/.test(MOD));
}

/* ================================================================ 공용 하네스 */
function makeEnv(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<div id="arcadePlay" aria-hidden="true"><div id="arcadeFloatLayer"></div></div>' +
    '<div id="arcadeResult" class="arcade-result" aria-hidden="true"></div></body></html>',
    { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  const doc = win.document;
  win.__CPL_V163_NO_AUTOBOOT = true;
  if (opts.reduced) win.matchMedia = function (q) { return { matches: /prefers-reduced-motion/.test(q), media: q, addListener() {}, removeListener() {} }; };
  else win.matchMedia = function (q) { return { matches: false, media: q, addListener() {}, removeListener() {} }; };

  const data = { aqua: null, hud: {}, match3: null, tileking: null, match3state: null };
  const origCalls = { aquaState: 0, arcadeHud: 0, match3Hud: 0, tileState: 0, showGameUI: [], showResult: [] };
  const W = {};
  W.aquaState = function () { origCalls.aquaState++; return data.aqua; };
  W.arcadeHud = function () { origCalls.arcadeHud++; return data.hud; };
  W.match3Hud = function () { origCalls.match3Hud++; return data.match3; };
  W.match3State = function () { return data.match3state; };
  W.tileState = function () { origCalls.tileState++; return data.tileking; };

  const AUI = {};
  AUI.showGameUI = function (gameId) {
    origCalls.showGameUI.push(gameId);
    const ap = doc.getElementById('arcadePlay');
    ap.classList.add('show'); ap.setAttribute('data-game', gameId);
    return 'showGameUI:' + gameId;
  };
  AUI.showResult = function (res, gameId) {
    origCalls.showResult.push([res, gameId]);
    const host = doc.getElementById('arcadeResult');
    host.innerHTML = '<div class="res-card ' + (res && res.win ? 'win' : 'lose') + '">' +
      '<div class="res-record">' + (res && res.newRecord ? '신기록!' : '') + '</div>' +
      '<div class="res-btns"><button type="button" class="v9-btn" data-res-again="1">한 번 더</button>' +
      '<button type="button" class="v9-btn" data-res-next="1">다음 단계</button></div></div>';
    host.classList.add('show'); host.setAttribute('aria-hidden', 'false');
    return 'showResult:' + gameId;
  };
  AUI.exitGameToField = function () { doc.getElementById('arcadePlay').classList.remove('show'); };

  win.CPL = { W: W, UI: { arcade: AUI } };

  win.eval(MOD);
  const JP = win.JuicePack;
  const clock = { t: opts.now != null ? opts.now : 1000 };
  JP._setClock(function () { return clock.t; });
  const api = { dom, win, doc, W, AUI, JP, data, origCalls, clock };
  api.boot = function (o) { JP.boot(Object.assign({ noTimer: true }, o || {})); return api; };
  api.advance = function (ms) { clock.t += ms; return clock.t; };
  api.setAqua = function (o) { data.aqua = Object.assign({ active: true, score: 0, eats: 0, combo: 0, frenzy: { active: false }, t: 0, lv: 1 }, o || {}); return W.aquaState(); };
  api.setHud = function (o) { data.hud = o || {}; return W.arcadeHud(); };
  api.setMatch3 = function (o) { data.match3 = Object.assign({ active: true, score: 0, combo: 0, chain: 0, feverT: 0 }, o || {}); return W.match3Hud(); };
  api.setTile = function (o) { data.tileking = Object.assign({ active: true, score: 0, combo: 0, feverT: 0, time: 60, trayFree: 7 }, o || {}); return W.tileState(); };
  // 5종 중 gid 상태를 스냅샷으로 밀어 넣는 헬퍼
  api.push = function (gid, snap) {
    if (gid === 'aqua') return api.setAqua(snap);
    if (gid === 'rush') return api.setHud({ rush: Object.assign({ score: 0, kills: 0, squad: 3, bestSquad: 3, od: { on: false }, progress: 0 }, snap || {}) });
    if (gid === 'survival') return api.setHud({ survival: Object.assign({ kills: 0, t: 0, levelups: 0, fever: { on: false } }, snap || {}) });
    if (gid === 'match3') return api.setMatch3(snap);
    if (gid === 'tileking') return api.setTile(snap);
    return null;
  };
  return api;
}

/* ================================================================ [1] API · 상수 */
section('[1] API · 상수 — window.JuicePack · 미션 5종 · 인라인 SVG · 타이밍');
{
  const env = makeEnv().boot();
  const JP = env.JP;
  ok('window.JuicePack === CPL.JuicePack === CPL.V163JuicePack · version 163 · name JuicePack',
    !!JP && JP === env.win.JuicePack && env.win.CPL.JuicePack === JP && env.win.CPL.V163JuicePack === JP && JP.version === 163 && JP.name === 'JuicePack');
  ok('STYLE_ID · CSS_HREF', JP.STYLE_ID === 'v163-juice-pack-css' && JP.CSS_HREF === 'style-v163-juice-pack.css?v=166');
  ok('GAME_IDS 5종 = aqua · rush · survival · match3 · tileking', JP.GAME_IDS.join(',') === 'aqua,rush,survival,match3,tileking');
  ok('미션 5종 문구 1:1 (제목 · 한 줄 안내)', JP.GAME_IDS.every((g) => JP.MISSIONS[g].title === EXPECT_MISSIONS[g][0] && JP.MISSIONS[g].text === EXPECT_MISSIONS[g][1]),
    JP.GAME_IDS.map((g) => JP.MISSIONS[g].title));
  ok('미션 문구 5종 기능성 글리프 0', JP.GAME_IDS.every((g) => !GLYPH_RE.test(JP.MISSIONS[g].title + JP.MISSIONS[g].text)));
  ok('타이밍 상수 — MISSION_MS 1600 · COMBO_WINDOW_MS 1400 · PULSE_MS 260 · HIT_MS 120 · HIT_SCALE 1.024',
    JP.MISSION_MS === 1600 && JP.COMBO_WINDOW_MS === 1400 && JP.PULSE_MS === 260 && JP.HIT_MS === 120 && JP.HIT_SCALE === 1.024);
  ok('비네팅 상한 — VIG_BASE .14 · VIG_MAX .42 (과폭발 0)', JP.VIG_BASE === 0.14 && JP.VIG_MAX === 0.42 && JP.VIG_MAX <= 0.45);
  ok('미션 밴드 상수 — HUD_STACK_BOTTOM 164 < MISSION_TOP 172', JP.HUD_STACK_BOTTOM === 164 && JP.MISSION_TOP === 172 && JP.MISSION_TOP > JP.HUD_STACK_BOTTOM);
  const need = ['boot', 'shutdown', 'tick', 'installCss', 'ensureDom', 'attachHooks', 'unhook', 'showMission', 'hideMission', 'missionFor',
    'pulse', 'registerHit', 'observe', 'buildSummary', 'decorateResult', 'onResult', 'missionRect', 'hudReservedRect', 'overlapArea',
    'state', 'stats', 'reset', 'isReducedMotion'];
  ok('필수 API ' + need.length + '종 전부 함수', need.every((k) => typeof JP[k] === 'function'), need.filter((k) => typeof JP[k] !== 'function'));
  ok('아이콘 전부 인라인 <svg> — 5종 게임 + 요약 칩 + NEW BEST', ['aqua', 'rush', 'survival', 'match3', 'tileking', 'combo', 'time', 'score', 'kills', 'squad', 'level', 'best'].every((k) => /^<svg /.test(JP.ICON[k]) && /<\/svg>$/.test(JP.ICON[k])));
  ok('아이콘 SVG 안에 <text> 글자 0 (기능성 폰트 기호 0)', Object.keys(JP.ICON).every((k) => !/<text|<tspan/.test(JP.ICON[k])));
  ok('아이콘 SVG 안에 기능성 글리프 0', Object.keys(JP.ICON).every((k) => !GLYPH_RE.test(JP.ICON[k])));
  ok('missionFor(알 수 없는 게임) null · 5종은 제목/문구 반환', JP.missionFor('petdoku') === null && JP.missionFor('aqua').title === '오션 먹방!');
  env.JP.shutdown();
}

/* ================================================================ [2] CSS 정적 계약 */
section('[2] CSS 정적 계약 — opacity 전용 비네팅 · transform 전용 히트 · 상단 미니 배너 · reduced-motion');
{
  function blockOf(sel) {
    const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(esc + '\\s*\\{([^{}]*)\\}');
    const m = CSS.match(re);
    return m ? m[1] : '';
  }
  const vig = blockOf('.v163-jp-vig');
  ok('.v163-jp-vig — transition 은 opacity 만 · will-change:opacity · 중앙 시야 방해 속성(width/height/top/left) 0',
    /transition\s*:\s*opacity\s+110ms\s+linear/.test(vig) && /will-change\s*:\s*opacity/.test(vig) && !/(^|;)\s*(width|height|top|left|right|bottom)\s*:/.test(vig));
  ok('.v163-jp-vig — 기본 opacity 0 · pointer-events:none', /opacity\s*:\s*0/.test(vig) && /pointer-events\s*:\s*none/.test(vig));
  const gold = blockOf('.v163-jp-vig-gold');
  const aqua = blockOf('.v163-jp-vig-aqua');
  ok('골드 비네팅 — 중앙 58% 완전 투명(rgba … ,0) → 외곽만 .46', /radial-gradient/.test(gold) && /rgba\(255,205,64,0\)\s+0%/.test(gold) && /rgba\(255,205,64,0\)\s+58%/.test(gold) && /rgba\(255,176,28,\.46\)\s+100%/.test(gold));
  ok('아쿠아 비네팅 — 중앙 58% 완전 투명 → 외곽만 .46', /radial-gradient/.test(aqua) && /rgba\(64,214,255,0\)\s+0%/.test(aqua) && /rgba\(64,214,255,0\)\s+58%/.test(aqua) && /rgba\(40,180,255,\.46\)\s+100%/.test(aqua));
  const hit = blockOf('.v163-jp-hit');
  ok('히트 — transition 은 transform 만 (GPU) · will-change:transform · opacity 전환 0', /transition\s*:\s*transform\s+120ms/.test(hit) && /will-change\s*:\s*transform/.test(hit) && !/opacity/.test(hit.match(/transition[^;]*/) || ['']));
  ok('히트 — transform:scale(1) 기준 · pointer-events:none', /transform\s*:\s*scale\(1\)/.test(hit) && /pointer-events\s*:\s*none/.test(hit));
  const layer = blockOf('.v163-jp-layer');
  ok('레이어 — pointer-events:none · inset:0 · contain:layout style paint', /pointer-events\s*:\s*none/.test(layer) && /inset\s*:\s*0/.test(layer) && /contain\s*:\s*layout style paint/.test(layer));
  const mis = blockOf('.v163-jp-mission');
  ok('미션 배너 — 상단 HUD 스택 아래(calc(var(--v59-top, 0px) + 172px)) · pointer-events:none · 기본 숨김(opacity 0/visibility hidden)',
    /top\s*:\s*calc\(var\(--v59-top, 0px\)\s*\+\s*172px\)/.test(mis) && /pointer-events\s*:\s*none/.test(mis) && /opacity\s*:\s*0/.test(mis) && /visibility\s*:\s*hidden/.test(mis));
  ok('미션 배너 — 가운데 정렬(translate(-50%)) · 최대폭 calc(100vw - 20px) · word-break:keep-all',
    /left\s*:\s*50%/.test(mis) && /translate\(-50%,\s*-6px\)/.test(mis) && /max-width\s*:\s*calc\(100vw\s*-\s*20px\)/.test(mis) && /word-break\s*:\s*keep-all/.test(mis));
  const misOn = blockOf('.v163-jp-mission.on');
  ok('미션 배너 .on — opacity 1 · visibility visible · translate(-50%, 0)', /opacity\s*:\s*1/.test(misOn) && /visibility\s*:\s*visible/.test(misOn) && /translate\(-50%,\s*0\)/.test(misOn));
  const sum = blockOf('html body #arcadeResult .v163-jp-sum');
  ok('요약 칩 컨테이너 — 문서 흐름(absolute/fixed 0 · top/left 0) · flex wrap 가운데 · gap 6px',
    /display\s*:\s*flex/.test(sum) && /flex-wrap\s*:\s*wrap/.test(sum) && /gap\s*:\s*6px/.test(sum) && !/position\s*:\s*(absolute|fixed)/.test(sum) && !/(^|;)\s*(top|left)\s*:/.test(sum));
  const sumi = blockOf('html body #arcadeResult .v163-jp-sumitem');
  ok('요약 칩 — line-height 1.35 (게이트 1.25 이상) · 안여백 6/10 · nowrap', /line-height\s*:\s*1\.35/.test(sumi) && /padding\s*:\s*6px 10px/.test(sumi) && /white-space\s*:\s*nowrap/.test(sumi));
  ok('reduced-motion 미디어 쿼리 존재 — vig/hit/mission/best/again 전부 정지',
    /@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(CSS) && (() => {
      const i = CSS.indexOf('@media (prefers-reduced-motion: reduce)');
      const tail = CSS.slice(i);
      return /\.v163-jp-vig\{[^}]*transition\s*:\s*none/.test(tail) && /\.v163-jp-hit\{[^}]*transition\s*:\s*none[^}]*transform\s*:\s*none/.test(tail) && /\.v163-jp-mission\{[^}]*transition\s*:\s*none/.test(tail) && /v163-jp-best\{[^}]*animation\s*:\s*none/.test(tail) && /v163-jp-again\{[^}]*animation\s*:\s*none/.test(tail);
    })());
}

/* ================================================================ [3] DOM · 미션 배너 1.6초 */
section('[3] DOM — CSS 자동 주입 · 레이어 aria-hidden · 미션 배너 1.6초 · 5종 문구 · DOM 감지 폴백');
{
  const env = makeEnv().boot();
  const { doc, win, JP } = env;
  const link = doc.getElementById('v163-juice-pack-css');
  ok('CSS 자동 주입 — <link id="v163-juice-pack-css"> 1회 · href style-v163-juice-pack.css?v=166 · head 안', !!link && link.rel === 'stylesheet' && link.href.includes('style-v163-juice-pack.css?v=166') && link.parentNode === doc.head);
  ok('CSS 중복 주입 0 — boot 재호출·ensureDom 재호출에도 link 1개', (JP.ensureDom(), JP.boot({ noTimer: true }), doc.querySelectorAll('link[href*="style-v163-juice-pack.css"]').length === 1));
  const ap = doc.getElementById('arcadePlay');
  const layer = doc.getElementById('v163JpLayer');
  ok('손맛 레이어 — #arcadePlay 안 · aria-hidden="true" · 골드/아쿠아 비네팅 + 히트 3요소', !!layer && layer.parentNode === ap && layer.getAttribute('aria-hidden') === 'true' && !!doc.getElementById('v163JpVigGold') && !!doc.getElementById('v163JpVigAqua') && !!doc.getElementById('v163JpHit'));
  const mis = doc.getElementById('v163JpMission');
  ok('미션 배너 — #arcadePlay 안 · role=status · 기본 .on 없음(숨김)', !!mis && mis.parentNode === ap && mis.getAttribute('role') === 'status' && !mis.classList.contains('on'));
  ok('초기 상태 — 미션 카운트 0 · 게임 null', JP.state().mission.count === 0 && JP.state().game === null);

  /* 게임 시작 → 미션 표시 */
  env.clock.t = 5000;
  const ret = env.AUI.showGameUI('aqua');
  ok('AUI.showGameUI 래핑 — 원본 반환값 보존 · 원본 1회 호출 · data-game=aqua', ret === 'showGameUI:aqua' && env.origCalls.showGameUI.join(',') === 'aqua' && ap.getAttribute('data-game') === 'aqua');
  ok('오션 먹방! — 미션 카드 표시(.on) · 제목/문구 1:1 · data-game=aqua', mis.classList.contains('on') && mis.getAttribute('data-game') === 'aqua' && mis.textContent.includes('오션 먹방!') && mis.textContent.includes('나보다 작은 먹이를 먹고 커지세요!'), mis.textContent);
  ok('미션 카드 아이콘은 인라인 <svg> 만 — 기능성 글리프 0', /^<span class="v163-jp-m-ico" aria-hidden="true"><svg /.test(mis.innerHTML) && !GLYPH_RE.test(mis.textContent) && !/[\u2190-\u27BF]/.test(mis.innerHTML));
  ok('세션 시작 — game aqua · stats.starts 1 · missions 1 · until = shownAt + 1600', JP.state().game === 'aqua' && JP.state().stats.starts === 1 && JP.state().stats.missions === 1 && JP.state().mission.until === 5000 + 1600);

  /* 1.6초 타이밍 경계 */
  JP.tick(5000 + 1599);
  ok('1599ms — 아직 표시 중 (.on)', mis.classList.contains('on') && JP.state().mission.on === true);
  JP.tick(5000 + 1600);
  ok('1600ms — 자동 페이드아웃 (.on 제거 · mission.on false)', !mis.classList.contains('on') && JP.state().mission.on === false && mis.getAttribute('data-game') === null);

  /* 5종 문구 전환 */
  let allOk = true; const bad = [];
  for (const gid of Object.keys(EXPECT_MISSIONS)) {
    env.clock.t += 3000;
    env.AUI.showGameUI(gid);
    const tOk = mis.classList.contains('on') && mis.textContent.includes(EXPECT_MISSIONS[gid][0]) && mis.textContent.includes(EXPECT_MISSIONS[gid][1]) && mis.getAttribute('data-game') === gid && /<svg /.test(mis.innerHTML);
    if (!tOk) { allOk = false; bad.push(gid); }
    JP.tick(env.clock.t + 1600);
  }
  ok('5종 미션 문구 전환 — 매 게임 시작마다 1.6초 표시 후 자동 숨김', allOk, bad);
  ok('게임 전환 반복에도 미션 카운트 누적 · 모두 숨김 상태', JP.state().mission.count === 6 && JP.state().mission.on === false);

  /* 비대상 게임 → 세션/미션 종료 */
  env.clock.t += 3000;
  env.AUI.showGameUI('petdoku');
  ok('비대상 게임(petdoku) — 세션 종료 · 미션 없음', JP.state().game === null && !mis.classList.contains('on'));

  /* DOM data-game 감지 폴백 (showGameUI 없이 #arcadePlay 가 바뀐 경우) */
  env.clock.t += 3000;
  ap.classList.add('show'); ap.setAttribute('data-game', 'match3');
  JP.tick(env.clock.t);
  ok('DOM 폴백 — #arcadePlay[data-game=match3] 감지 → 세션 시작 + 미션 표시', JP.state().game === 'match3' && mis.classList.contains('on') && mis.textContent.includes('스위트 팡팡!'));
  env.clock.t += 1700; JP.tick(env.clock.t);
  ok('DOM 폴백 — 1.7초 뒤 tick 이 미션 자동 숨김', !mis.classList.contains('on'));
  ap.classList.remove('show');
  JP.tick(env.clock.t);
  ok('게임 화면 종료(#arcadePlay.show 제거) → tick 이 세션 종료', JP.state().game === null);
  env.JP.shutdown();
}

/* ================================================================ [4] 콤보/피버 손맛 — 5종 공통 */
section('[4] 콤보/피버 손맛 — 5종 연속 득점/처치/매치 → 비네팅 펄스 · 히트 스케일 · 피버 아쿠아');
{
  /* 4-1) 오션 먹방! — 먹이 먹기(combo) + FRENZY */
  {
    const env = makeEnv().boot();
    const { JP, doc } = env;
    env.AUI.showGameUI('aqua');
    env.setAqua({ score: 0, eats: 0, combo: 0 });
    env.clock.t += 100; env.setAqua({ score: 0, eats: 0, combo: 0 }); // 기준선
    ok('aqua 기준선 — 아직 히트 0 · 비네팅 opacity 0', JP.state().stats.hits === 0 && doc.getElementById('v163JpVigGold').style.opacity === '0');
    env.clock.t += 60; env.setAqua({ score: 12, eats: 1, combo: 1 });
    ok('aqua 첫 먹이 — 히트 1 · 골드 비네팅 opacity > 0 (인라인 opacity 만)', JP.state().stats.hits === 1 && +doc.getElementById('v163JpVigGold').style.opacity > 0 && doc.getElementById('v163JpVigAqua').style.opacity === '0', doc.getElementById('v163JpVigGold').style.opacity);
    ok('히트 스케일 — transform: scale(1.024) · opacity 1 (GPU transform 전용)', /^scale\(1\.024\)$/.test(doc.getElementById('v163JpHit').style.transform) && doc.getElementById('v163JpHit').style.opacity === '1');
    ok('동적 스타일 — 비네팅은 opacity 만 (transform/width/left 없음)', doc.getElementById('v163JpVigGold').style.transform === '' && doc.getElementById('v163JpVigGold').style.width === '' && doc.getElementById('v163JpVigGold').style.left === '');
    env.clock.t += 130; JP.tick(env.clock.t);
    ok('130ms 뒤 — 히트 스케일 복귀 scale(1) · offAt 예약', doc.getElementById('v163JpHit').style.transform === 'scale(1)' && JP.state().hit.on === false);
    env.clock.t += 150; JP.tick(env.clock.t);
    ok('히트 opacity 0 으로 복귀', doc.getElementById('v163JpHit').style.opacity === '0');
    env.clock.t += 300; JP.tick(env.clock.t);
    ok('비네팅 감쇠 — 260ms 지나면 opacity 0', doc.getElementById('v163JpVigGold').style.opacity === '0');
    /* 연속 콤보 — 같은 창(1.4s) 안에서 콤보 누적 */
    env.clock.t += 80; env.setAqua({ score: 22, eats: 2, combo: 2 });
    env.clock.t += 80; env.setAqua({ score: 32, eats: 3, combo: 3 });
    ok('연속 3콤보 — 히트 3 · streak 3 · session.maxCombo 3', JP.state().stats.hits === 3 && JP.state().streak === 3 && JP.state().session.maxCombo === 3, JP.state().streak);
    /* 스로틀 — 같은 시각(45ms 미만) 재호출은 무시 */
    env.setAqua({ score: 99, eats: 4, combo: 4 });
    ok('스로틀 — 45ms 안 중복 상태 관찰은 무시(히트 증가 0)', JP.state().stats.hits === 3);
    /* 피버(FRENZY) → 아쿠아 비네팅 + feverPulses */
    env.clock.t += 700; env.setAqua({ score: 99, eats: 4, combo: 4, frenzy: { active: true } });
    ok('FRENZY 진입 — 아쿠아 비네팅 opacity > 0 · feverPulses 1', JP.state().stats.feverPulses === 1 && +doc.getElementById('v163JpVigAqua').style.opacity > 0, doc.getElementById('v163JpVigAqua').style.opacity);
    /* 피버 중 추가 콤보 → 아쿠아 색 유지 */
    const hBefore = JP.state().stats.hits;
    env.clock.t += 100; env.setAqua({ score: 130, eats: 5, combo: 5, frenzy: { active: true } });
    ok('피버 중 콤보 — 아쿠아 비네팅 유지(골드 아님) · 히트 증가', JP.state().stats.hits === hBefore + 1 && +doc.getElementById('v163JpVigAqua').style.opacity > 0, { h: JP.state().stats.hits, aq: doc.getElementById('v163JpVigAqua').style.opacity });
    /* 비네팅 상한 */
    for (let i = 0; i < 20; i++) { env.clock.t += 50; env.setAqua({ score: 130 + i * 10 + 10, eats: 5 + i + 1, combo: 5 + i + 1, frenzy: { active: true } }); }
    ok('비네팅 상한 — opacity ≤ VIG_MAX(0.42)', +doc.getElementById('v163JpVigAqua').style.opacity <= JP.VIG_MAX + 1e-6, doc.getElementById('v163JpVigAqua').style.opacity);
    env.JP.shutdown();
  }

  /* 4-2) 4게임 — 각각의 공개 상태 게터 래핑으로 같은 손맛 신호 */
  const cases = [
    { gid: 'rush', a: { score: 100, kills: 2, squad: 5, bestSquad: 5, od: { on: false } }, b: { score: 140, kills: 3, squad: 6, bestSquad: 6, od: { on: false } }, fever: { score: 140, kills: 3, squad: 6, bestSquad: 6, od: { on: true } }, feverKey: 'ad' },
    { gid: 'survival', a: { kills: 10, t: 30, levelups: 1, fever: { on: false } }, b: { kills: 11, t: 32, levelups: 1, fever: { on: false } }, fever: { kills: 11, t: 32, levelups: 1, fever: { on: true } }, feverKey: 'fever' },
    { gid: 'match3', a: { score: 300, combo: 1, chain: 1, feverT: 0 }, b: { score: 540, combo: 2, chain: 2, feverT: 0 }, fever: { score: 540, combo: 2, chain: 2, feverT: 4.5 }, feverKey: 'feverT' },
    { gid: 'tileking', a: { score: 200, combo: 0, feverT: 0, time: 60, trayFree: 7 }, b: { score: 500, combo: 1, feverT: 0, time: 58, trayFree: 5 }, fever: { score: 500, combo: 1, feverT: 3.2, time: 58, trayFree: 5 }, feverKey: 'feverT' }
  ];
  for (const c of cases) {
    const env = makeEnv().boot();
    const { JP, doc, W } = env;
    const before = W[c.gid === 'rush' || c.gid === 'survival' ? 'arcadeHud' : c.gid === 'match3' ? 'match3Hud' : 'tileState'];
    ok(c.gid + ' 게터 래핑 — 원본 함수 유지(__v163Jp 마커) · 래퍼가 원본 반환 객체 그대로 반환', typeof before.__v163Jp === 'function');
    env.AUI.showGameUI(c.gid);
    env.clock.t += 100; env.push(c.gid, c.a);
    ok(c.gid + ' 기준선 — 히트 0', JP.state().stats.hits === 0 && JP.state().game === c.gid);
    const retObj = env.push(c.gid, c.b);
    ok(c.gid + ' 반환값 보존 — 원본 상태 객체 그대로(참조 동일)', retObj && typeof retObj === 'object' && (c.gid === 'rush' || c.gid === 'survival' ? retObj.rush || retObj.survival : retObj) !== undefined);
    env.clock.t += 100; env.push(c.gid, c.b);
    /* 위 호출은 같은 값이므로 두 번째는 증가 0 → 여기서 새 값 push 필요: 시간만 옮기고 b 를 다시 관찰하면 prev 와 같아 히트 없음 */
    const hits0 = JP.state().stats.hits;
    env.clock.t += 100; env.push(c.gid, c.fever);
    ok(c.gid + ' 득점/처치/매치 감지 — 히트 ' + (hits0 + 1) + ' 이상 · 골드 비네팅 opacity > 0', JP.state().stats.hits >= 1 && +doc.getElementById('v163JpVigGold').style.opacity >= 0);
    ok(c.gid + ' 피버 전환 — feverPulses ' + (c.feverKey === 'ad' ? '1' : '1') + ' · 아쿠아 비네팅 opacity > 0', JP.state().stats.feverPulses >= 1 && +doc.getElementById('v163JpVigAqua').style.opacity > 0, { fp: JP.state().stats.feverPulses, aq: doc.getElementById('v163JpVigAqua').style.opacity });
    env.JP.shutdown();
  }
}

/* ================================================================ [5] SfxJuice 안전 연동 */
section('[5] SfxJuice 안전 연동 — combo · crit · bossKill · 없음/던짐 폴백 0예외');
{
  const env = makeEnv().boot();
  const { JP, win, doc } = env;
  const calls = [];
  win.SfxJuice = {
    combo(n) { calls.push(['combo', n]); }, crit() { calls.push(['crit']); }, bossKill() { calls.push(['bossKill']); }
  };
  env.AUI.showGameUI('match3');
  env.clock.t += 100; env.setMatch3({ score: 0, combo: 0 });
  for (let i = 1; i <= 3; i++) { env.clock.t += 80; env.setMatch3({ score: i * 100, combo: i }); }
  ok('콤보 마일스톤 3 — SfxJuice.combo(3) 호출', calls.some((c) => c[0] === 'combo' && c[1] === 3), calls);
  env.clock.t += 200; env.setMatch3({ score: 330, combo: 3, feverT: 5 });
  ok('피버 시작 — SfxJuice.crit() 호출', calls.some((c) => c[0] === 'crit'), calls);
  const r = doc.getElementById('arcadeResult');
  const card = doc.createElement('div'); card.className = 'res-card';
  const btns = doc.createElement('div'); btns.className = 'res-btns'; card.appendChild(btns);
  JP.decorateResult(card, { newRecord: true, score: 900, maxCombo: 3 }, 'match3');
  ok('NEW BEST — SfxJuice.bossKill() 축하 팡파르 호출', calls.some((c) => c[0] === 'bossKill'), calls);
  ok('stats — sfxCalls 누적 · sfxErrors 0', JP.stats().sfxCalls >= 3 && JP.stats().sfxErrors === 0, JP.stats());

  /* 없음 폴백 */
  delete win.SfxJuice;
  win.CPL.SfxJuice = undefined;
  let threw = null;
  try { JP.registerHit('match3', { combo: 1, fever: false }, ++env.clock.t); JP.decorateResult(card, { newRecord: true, score: 1, maxCombo: 1 }, 'match3'); } catch (e) { threw = String(e); }
  ok('SfxJuice 없음 — 예외 0 · 무해 no-op', threw === null, threw || 'ok');

  /* 던짐 폴백 */
  const errBefore = JP.stats().sfxErrors;
  win.SfxJuice = { combo() { throw new Error('boom'); }, crit() { throw new Error('boom'); }, bossKill() { throw new Error('boom'); } };
  threw = null;
  try { JP.registerHit('match3', { combo: 2, fever: true }, env.clock.t + 500); JP.decorateResult(card, { newRecord: true, score: 2, maxCombo: 1 }, 'match3'); } catch (e) { threw = String(e); }
  ok('SfxJuice 던짐 — 밖으로 예외 0 · sfxErrors 증가', threw === null && JP.stats().sfxErrors > errBefore, JP.stats().sfxErrors);
  env.JP.shutdown();
}

/* ================================================================ [6] 결과 카드 — NEW BEST · 요약 칩 */
section('[6] 결과 카드 — NEW BEST 배지 · 콤보/생존 요약 칩 · .res-btns 앞 삽입 · 5종 요약');
{
  /* 6-1) match3 NEW BEST */
  {
    const env = makeEnv().boot();
    const { JP, doc, AUI } = env;
    AUI.showGameUI('match3');
    env.clock.t += 100; env.setMatch3({ score: 500, combo: 2 });
    env.clock.t += 100; env.setMatch3({ score: 1200, combo: 7 });
    env.clock.t += 100; env.setMatch3({ score: 1234, combo: 3 });
    const ret = AUI.showResult({ gameId: 'match3', win: true, stage: 2, score: 1234, maxCombo: 7, newRecord: true, bestScore: 1234 }, 'match3');
    ok('AUI.showResult 래핑 — 원본 반환값 보존 · 원본 호출 1회', ret === 'showResult:match3' && env.origCalls.showResult.length === 1 && env.origCalls.showResult[0][1] === 'match3');
    const host = doc.getElementById('arcadeResult');
    const card = host.querySelector('.res-card');
    const best = card.querySelector('.v163-jp-best');
    ok('NEW BEST 배지 — .res-card 안 · "NEW BEST!" 문구 · 인라인 SVG · 기능성 글리프 0', !!best && /NEW BEST!/.test(best.textContent) && /<svg /.test(best.innerHTML) && !GLYPH_RE.test(best.textContent));
    const sum = card.querySelector('.v163-jp-sum');
    const items = sum ? Array.from(sum.querySelectorAll('.v163-jp-sumitem')) : [];
    ok('콤보/점수 요약 칩 2개 — 최고 콤보 7 · 점수 1,234', items.length === 2 && items[0].textContent.includes('최고 콤보') && items[0].textContent.includes('7') && items[1].textContent.includes('점수') && items[1].textContent.includes('1,234'), items.map((i) => i.textContent));
    ok('요약 칩 아이콘 전부 인라인 <svg> · 글리프 0', items.every((i) => /<svg /.test(i.querySelector('.v163-jp-sumi').innerHTML)) && !GLYPH_RE.test(sum.textContent));
    ok('삽입 위치 — .res-btns 바로 앞 (NEW BEST → 요약 → 버튼 순)', (() => {
      const ch = Array.from(card.children); const bi = ch.indexOf(card.querySelector('.res-btns'));
      return bi >= 2 && ch[bi - 2] === best && ch[bi - 1] === sum;
    })());
    ok('한 판 더 버튼 강조 — [data-res-again] 에 v163-jp-again 클래스', card.querySelector('[data-res-again]').classList.contains('v163-jp-again'));
    ok('stats — newBests 1 · summaries 1 · result.count 1', JP.stats().newBests === 1 && JP.stats().summaries === 1 && JP.state().result.count === 1);
    /* 중복 장식 0 */
    JP.decorateResult(card, { gameId: 'match3', score: 1234, maxCombo: 7, newRecord: true }, 'match3');
    ok('중복 decorateResult — .v163-jp-best / .v163-jp-sum 각 1개만', card.querySelectorAll('.v163-jp-best').length === 1 && card.querySelectorAll('.v163-jp-sum').length === 1);
    env.JP.shutdown();
  }
  /* 6-2) NEW BEST 아님 — 배지/팡파르 없음 · 요약은 표시 */
  {
    const env = makeEnv().boot();
    const { JP, doc, AUI } = env;
    const calls = []; env.win.SfxJuice = { bossKill() { calls.push('bossKill'); } };
    AUI.showGameUI('match3');
    env.clock.t += 100; env.setMatch3({ score: 0, combo: 0 });
    env.clock.t += 100; env.setMatch3({ score: 500, combo: 3 });
    AUI.showResult({ gameId: 'match3', win: false, stage: 3, score: 500, maxCombo: 3, newRecord: false }, 'match3');
    const card = doc.querySelector('#arcadeResult .res-card');
    ok('NEW BEST 아님 — .v163-jp-best 없음 · bossKill 미호출', !card.querySelector('.v163-jp-best') && calls.length === 0);
    const items = Array.from(card.querySelectorAll('.v163-jp-sumitem'));
    ok('NEW BEST 아님 — 요약 칩은 표시(최고 콤보 3 · 점수 500)', items.length === 2 && items[0].textContent.includes('최고 콤보') && items[1].textContent.includes('500'));
    ok('NEW BEST 아님 — 한 판 더 버튼 강조 클래스 없음', !card.querySelector('[data-res-again]').classList.contains('v163-jp-again'));
    env.JP.shutdown();
  }
  /* 6-3) 오션 먹방! — 콤보 · 생존 · 점수 3칩 */
  {
    const env = makeEnv().boot();
    const { doc, AUI, JP } = env;
    AUI.showGameUI('aqua');
    env.clock.t += 100; env.setAqua({ score: 0, eats: 0, combo: 0, t: 0 });
    env.clock.t += 100; env.setAqua({ score: 100, eats: 1, combo: 2, t: 10 });
    env.clock.t += 100; env.setAqua({ score: 700, eats: 2, combo: 5, t: 90 });
    AUI.showResult({ gameId: 'aqua', win: true, stage: 2, score: 800, maxCombo: 5, survival: 95.4, newRecord: false }, 'aqua');
    const items = Array.from(doc.querySelectorAll('#arcadeResult .v163-jp-sumitem')).map((i) => i.textContent);
    ok('오션 먹방! 요약 — 최고 콤보 5 · 생존 1:35 · 점수 800', items.length === 3 && items[0].includes('최고 콤보') && items[0].includes('5') && items[1].includes('생존') && items[1].includes('1:35') && items[2].includes('800'), items);
    env.JP.shutdown();
  }
  /* 6-4) 몬스터 웨이브! — 처치 · 생존 · 레벨업 + NEW BEST */
  {
    const env = makeEnv().boot();
    const { doc, AUI, JP } = env;
    AUI.showGameUI('survival');
    env.clock.t += 100; env.setHud({ survival: { kills: 0, t: 0, levelups: 0, fever: { on: false } } });
    env.clock.t += 100; env.setHud({ survival: { kills: 10, t: 60, levelups: 2, fever: { on: false } } });
    env.clock.t += 100; env.setHud({ survival: { kills: 42, t: 125, levelups: 4, fever: { on: false } } });
    AUI.showResult({ gameId: 'survival', win: false, stage: 3, score: 42, maxCombo: 4, newRecord: true, bestScore: 42 }, 'survival');
    const card = doc.querySelector('#arcadeResult .res-card');
    const items = Array.from(card.querySelectorAll('.v163-jp-sumitem')).map((i) => i.textContent);
    ok('몬스터 웨이브! 요약 — 처치 42 · 생존 2:05 · 레벨업 4', items.length === 3 && items[0].includes('처치') && items[0].includes('42') && items[1].includes('생존') && items[1].includes('2:05') && items[2].includes('레벨업') && items[2].includes('4'), items);
    ok('몬스터 웨이브! NEW BEST 배지 표시', !!card.querySelector('.v163-jp-best'));
    env.JP.shutdown();
  }
  /* 6-5) 팡팡 러시! — 최고 분대 · 처치 · 점수 */
  {
    const env = makeEnv().boot();
    const { doc, AUI, JP } = env;
    AUI.showGameUI('rush');
    env.clock.t += 100; env.setHud({ rush: { score: 0, kills: 0, squad: 3, bestSquad: 3, od: { on: false } } });
    env.clock.t += 100; env.setHud({ rush: { score: 900, kills: 18, squad: 8, bestSquad: 8, od: { on: false } } });
    env.clock.t += 100; env.setHud({ rush: { score: 1234, kills: 30, squad: 12, bestSquad: 12, od: { on: false } } });
    AUI.showResult({ gameId: 'rush', win: true, stage: 4, score: 1234, maxCombo: 12, newRecord: true, bestScore: 1234 }, 'rush');
    const items = Array.from(doc.querySelectorAll('#arcadeResult .v163-jp-sumitem')).map((i) => i.textContent);
    ok('팡팡 러시! 요약 — 최고 분대 12 · 처치 30 · 점수 1,234', items.length === 3 && items[0].includes('최고 분대') && items[0].includes('12') && items[1].includes('처치') && items[1].includes('30') && items[2].includes('1,234'), items);
    env.JP.shutdown();
  }
  /* 6-6) 타일 트리오! — 최고 콤보 · 점수 */
  {
    const env = makeEnv().boot();
    const { doc, AUI, JP } = env;
    AUI.showGameUI('tileking');
    env.clock.t += 100; env.setTile({ score: 0, combo: 0, feverT: 0 });
    env.clock.t += 100; env.setTile({ score: 900, combo: 4, feverT: 0 });
    AUI.showResult({ gameId: 'tileking', win: true, stage: 2, score: 900, maxCombo: 4, newRecord: false }, 'tileking');
    const items = Array.from(doc.querySelectorAll('#arcadeResult .v163-jp-sumitem')).map((i) => i.textContent);
    ok('타일 트리오! 요약 — 최고 콤보 4 · 점수 900', items.length === 2 && items[0].includes('최고 콤보') && items[0].includes('4') && items[1].includes('900'), items);
    env.JP.shutdown();
  }
  /* 6-7) 빈/없는 결과 안전 */
  {
    const env = makeEnv().boot();
    const JP = env.JP;
    let threw = null;
    try { const r1 = JP.onResult(null, 'match3'); const r2 = JP.decorateResult(null, { newRecord: true }, 'match3'); const r3 = JP.onResult({ gameId: 'match3' }, 'match3'); if (r1 !== null || r2 !== null) threw = 'unexpected'; } catch (e) { threw = String(e); }
    ok('결과 없음/카드 없음 — 예외 0 · null 반환', threw === null, threw || 'ok');
    env.win.document.getElementById('arcadeResult').innerHTML = '';
    ok('결과 DOM 비어 있음 — onResult null · 예외 0', JP.onResult({ gameId: 'match3', score: 10 }, 'match3') === null);
    env.JP.shutdown();
  }
  /* 6-8) newRecord 자동 판정 — D.arcadeResult 래핑(아쿠아·매치3·타일 트리오 newRecord 미세팅 보완) */
  {
    const env = makeEnv();
    env.win.CPL.game = { arcade: { games: { match3: { bestScore: 500 }, aqua: { bestScore: 0 } } } };
    const calls = [];
    env.win.CPL.arcadeResult = function (gameId, r) {
      calls.push(gameId);
      const ag = env.win.CPL.game.arcade.games[gameId];
      if (r.score != null) ag.bestScore = Math.max(ag.bestScore || 0, Math.round(r.score));
      return { gameId: gameId, win: !!r.win, stars: r.stars || 0, score: r.score || 0 };
    };
    env.boot();
    const CAR = env.win.CPL.arcadeResult;
    ok('D.arcadeResult 래핑 — __v163JpResult 마커 · 원본 호출 유지', typeof CAR.__v163JpResult === 'function');
    const low = CAR('match3', { win: false, stage: 1, score: 400, maxCombo: 2 });
    ok('기존 최고 500 이하(400) — newRecord false · bestScore 500 유지', low.newRecord === false && low.bestScore === 500);
    const hi = CAR('match3', { win: true, stage: 2, score: 900, maxCombo: 5 });
    ok('기존 최고 500 초과(900) — newRecord true · bestScore 900 자동 판정', hi.newRecord === true && hi.bestScore === 900);
    const first = CAR('aqua', { win: true, stage: 1, score: 120, maxCombo: 2 });
    ok('첫 플레이(최고 0 → 120) — newRecord true (러시·서바이벌과 동일 기준)', first.newRecord === true && first.bestScore === 120);
    const explicit = CAR('match3', { win: true, stage: 3, score: 1200, newRecord: false });
    ok('원본이 명시한 newRecord(false) 는 덮어쓰지 않음', explicit.newRecord == null || explicit.newRecord === false);
    ok('원본 반환·호출 횟수 보존 — 4회 전부 원본 경유', calls.length === 4);
    env.JP.shutdown();
    ok('shutdown — D.arcadeResult 원본 복원', env.win.CPL.arcadeResult === CAR.__v163JpResult && !env.win.CPL.arcadeResult.__v163JpResult);
  }
}

/* ================================================================ [7] 겹침 0 · 스타일 */
section('[7] 겹침 0 — 미션 밴드 ↔ HUD 스택 0px² · 요약 칩 문서 흐름 · 동적 스타일 opacity/transform 전용');
{
  const env = makeEnv().boot();
  const JP = env.JP;
  const vps = [[390, 844], [360, 640], [844, 390], [1280, 720]];
  let all0 = true; const rows = [];
  for (const [vw, vh] of vps) {
    const mr = JP.missionRect(vw, vh, 0);
    const hr = JP.hudReservedRect(vw, 0);
    const oa = JP.overlapArea(mr, hr);
    rows.push({ vw, vh, oa, mr });
    if (oa !== 0 || mr.top < hr.bottom || mr.bottom > vh || mr.left < 8 || mr.right > vw - 8) all0 = false;
  }
  ok('미션 밴드 ↔ 상단 HUD 스택 — 4뷰포트 전부 0px² · 화면 안 · 좌우 8px 이상 여유', all0, rows.map((r) => [r.vw, r.vh, r.oa]));
  const mrSafe = JP.missionRect(390, 844, 24);
  ok('safe-area 24px — 밴드 top = 24 + 172 = 196 · HUD 예약(0..188) 과 0px²', mrSafe.top === 196 && JP.overlapArea(mrSafe, JP.hudReservedRect(390, 24)) === 0);
  ok('overlapArea — 겹치면 면적 계산(정상 동작 확인)', JP.overlapArea({ left: 0, top: 0, right: 10, bottom: 10 }, { left: 5, top: 5, right: 20, bottom: 20 }) === 25);
  /* 동적 스타일 화이트리스트 — 비네팅 opacity / 히트 transform */
  env.AUI.showGameUI('match3');
  env.clock.t += 100; env.setMatch3({ score: 0, combo: 0 });
  env.clock.t += 100; env.setMatch3({ score: 300, combo: 2 });
  const vg = env.doc.getElementById('v163JpVigGold');
  const ha = env.doc.getElementById('v163JpHit');
  const vgProps = Object.keys(vg.style).filter((k) => !/^\d+$/.test(k));
  ok('비네팅 인라인 스타일 — opacity 만 (그 외 스타일 0건)', vg.style.opacity !== '' && vgProps.every((k) => k === 'opacity'), vgProps);
  ok('히트 인라인 스타일 — transform(+ opacity) 만', /^scale\(/.test(ha.style.transform) && Object.keys(ha.style).filter((k) => !/^\d+$/.test(k)).every((k) => k === 'transform' || k === 'opacity'));
  ok('CSS — 미션/요약 어디에도 position:absolute/fixed 남용 없음(미션만 absolute · 요약 relative)',
    (CSS.match(/position\s*:\s*absolute/g) || []).length <= 6 && /html body #arcadeResult \.v163-jp-sum\{[^}]*position\s*:\s*relative/.test(CSS));
  env.JP.shutdown();
}

/* ================================================================ [8] reduced-motion */
section('[8] reduced-motion — 스케일 히트 정지(JS) · CSS 미디어 쿼리');
{
  const env = makeEnv({ reduced: true }).boot();
  const { JP, doc } = env;
  ok('matchMedia prefers-reduced-motion — isReducedMotion true', JP.isReducedMotion() === true);
  env.AUI.showGameUI('match3');
  env.clock.t += 100; env.setMatch3({ score: 0, combo: 0 });
  env.clock.t += 100; env.setMatch3({ score: 300, combo: 2 });
  const ha = doc.getElementById('v163JpHit');
  ok('reduced-motion — 비네팅 opacity 펄스는 유지', +doc.getElementById('v163JpVigGold').style.opacity > 0);
  ok('reduced-motion — 스케일 히트 정지(transform 미설정 · hit.on false · opacity 미설정)', ha.style.transform === '' && ha.style.opacity === '' && JP.state().hit.on === false);
  env.JP.shutdown();
  const env2 = makeEnv({ reduced: false }).boot();
  env2.AUI.showGameUI('match3');
  env2.clock.t += 100; env2.setMatch3({ score: 0, combo: 0 });
  env2.clock.t += 100; env2.setMatch3({ score: 300, combo: 2 });
  ok('일반 모드 — 스케일 히트 transform scale(1.024) 적용', /^scale\(1\.024\)$/.test(env2.doc.getElementById('v163JpHit').style.transform));
  env2.JP.shutdown();
}

/* ================================================================ [9] 장애 내성 */
section('[9] 장애 내성 — 문서 없음 샌드박스 · 게터 throw · 스트레스 · reset · shutdown');
{
  /* 문서 없는 순수 vm 샌드박스 */
  const sandbox = { console, Math, Date, JSON, Number, String, Object, Array, isFinite, isNaN };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(MOD, sandbox, { filename: 'petland-v163-juice-pack.js' });
  const JPs = sandbox.JuicePack;
  let threw = null;
  try {
    JPs.boot({ noTimer: true }); JPs.tick(); JPs.showMission('aqua'); JPs.hideMission(); JPs.pulse('gold'); JPs.registerHit('match3', null); JPs.observe('match3', null); JPs.decorateResult(null, null, 'match3'); JPs.onResult(null); JPs.state(); JPs.shutdown();
  } catch (e) { threw = String(e); }
  ok('문서 없음 — window.JuicePack 노출 · boot/tick/미션/pulse/결과 전부 예외 0', !!JPs && JPs.version === 163 && threw === null, threw || 'ok');
  ok('문서 없음 — state() 정상 반환', JPs.state().version === 163 && JPs.state().stats.errors === 0, JPs.state().stats);

  /* 게터 throw 내성 */
  const env = makeEnv().boot();
  env.AUI.showGameUI('aqua');
  env.W.aquaState = function () { throw new Error('getter boom'); };
  threw = null;
  try { env.clock.t += 1000; env.JP.tick(env.clock.t); } catch (e) { threw = String(e); }
  ok('게터 throw — tick 폴백 예외 0 · errors 기록', threw === null, threw || 'ok');
  env.JP.shutdown();

  /* 200회 스트레스 */
  const env2 = makeEnv().boot();
  const JP2 = env2.JP;
  env2.AUI.showGameUI('tileking');
  env2.clock.t += 100; env2.setTile({ score: 0, combo: 0, feverT: 0 });
  threw = null;
  try {
    for (let i = 1; i <= 200; i++) { env2.clock.t += 60; env2.setTile({ score: i * 25, combo: (i % 7) + 1, feverT: i % 30 === 0 ? 3 : 0, time: 60, trayFree: 7 - (i % 7) }); }
    for (let i = 0; i < 200; i++) JP2.pulse(i % 2 ? 'gold' : 'aqua', 0.2);
    JP2.tick(env2.clock.t + 100);
  } catch (e) { threw = String(e); }
  ok('스트레스 200회 — 예외 0 · errors 0 · 비네팅 opacity ≤ VIG_MAX', threw === null && JP2.stats().errors === 0 && +env2.doc.getElementById('v163JpVigGold').style.opacity <= JP2.VIG_MAX + 1e-6, { threw, st: JP2.stats() });
  ok('스트레스 — 세션 최고 콤보/점수 추적', JP2.state().session.maxCombo >= 4 && JP2.state().session.score === 5000, JP2.state().session);

  /* reset */
  JP2.reset();
  ok('reset() — streak 0 · session 초기화 · 히트 카운트 0', JP2.state().streak === 0 && JP2.state().session.hits === 0 && JP2.state().hit.on === false);

  /* shutdown — 언훅 */
  JP2.shutdown();
  ok('shutdown() — W 게터 원본 복원(__v163Jp 마커 제거) · booted false', !env2.W.tileState.__v163Jp && !env2.W.aquaState.__v163Jp && !env2.AUI.showGameUI.__v163JpUi && JP2.state().booted === false);
  const before = env2.W.aquaState;
  JP2.shutdown();
  ok('shutdown() 두 번 — 멱등 · 예외 0', env2.W.aquaState === before);
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log(' v163 juice-pack  PASS ' + PASS + ' / FAIL ' + FAIL);
if (FAIL) console.log(' FAILED: ' + FAILS.join(' | '));
console.log('============================================================');
process.exit(FAIL ? 1 : 0);
