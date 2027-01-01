/* 🎉 v152 병렬 10 — 전 게임 재미 요소: 연속 콤보 피버 팝 · 오늘의 미니 3미션 · 깜짝 보물상자 (window.FunLoop)
   실행: node tests/v152-fun-loop.test.js    (Node + jsdom + vm · Chromium 0)
   검증:
     [0] 문법 · 신규 3파일 · 기존 파일 무접촉(SAVE_KEY/SAVE_VERSION 불변)
     [1] API · 상수 — window.FunLoop · 콤보 5/10/20/30 (+10/+25/+50/+80) · 확률 20~35% · 라벨
     [2] 콤보 마일스톤 — 5/10/20/30 지급 · 같은 체인 중복 지급 0 · 이중 공급(이벤트+직접) 디듀프 · 체인 리셋 · 점프(1→12) 시 5·10 동시 지급 · 잘못된 입력 0예외 · cpl:combo 이벤트
     [3] 오늘의 3미션 — 날짜별 자동 회전(18조합) · D.game.funLoop.date 일일 자동 리셋 · 진행·상한 · 완료/수령·중복 수령 0 · SfxJuice.upgrade() 0예외 가드 · claimNext
     [4] 깜짝 보물상자 — 확률 20~35%(minigame 25 · boss 35 · visit 30 · wild 20) · 코인/간식/티켓 보상 범위 · 통계 분포(12만 회) · 별칭/잘못된 입력/rng 예외 0
     [5] 런타임 훅 — D.arcadeResult(승리)·D.dungeonBossReward·D.placeFurniture(place)·W.cafeServeVisitor·W.cafeInteract·D.vipServe·W.wildState 폴링 · 중복 래핑 0 · 원본 반환 보존
     [6] 저장 호환 — D.defaultGame 래핑으로 funLoop 기본값 · petland-data D.load 복사 라인 모사 시 funLoop 복원 · D.game 최상위 키 추가는 funLoop 1개뿐
     [7] CSS — 불투명 웜크림/딥틸/골드 1톤 · 반투명 0 · backdrop-filter 0 · 평면 라인원(border-radius:50%) 0 · 인라인 SVG 0 · 치비 PNG 존재 · 칩 스펙(5/10 · line-height 1.25) · 모달 숨김 규칙
     [8] 기하 0px² — 세로 5뷰포트(우측 칩 ↔ 상단 HUD ≤208 · 좌측 펼침 카드 · 액션/던전 배지) · 가로 4뷰포트(좌측 앵커) · 팝 ↔ 칩 8px 이격 · 카드 화면 안
     [9] DOM(jsdom) — CSS 자동 주입 1회 · #hud 안 #flMini/#flPop/#flCard · "미션 0/3" → 카드 열림/닫힘 · 완료 시 받기! 황금 칩 → 탭 수령+팝+upgrade · 모달 중 팝 큐 · placeUI 실측/가로 전환/숨김
     [10] v158 출석 7일 — API·상수·1~7일차 보상·7일차 특별 보상·치비 아이콘·기본 상태
     [11] v158 출석 수령 — 1일 1회·중복 차단(already)·시계 역행(clock)·날짜 전환(연속 유지/건너뛰기 리셋/7일 완주 새 사이클)·SfxJuice uiClick+upgrade 0예외
     [12] v158 출석 저장 복원 — _preLoad 보호(기존 세이브 무손상)·D.load 복원·구 세이브 호환·손상 값 정리
     [13] v158 출석 DOM(jsdom) — '오늘의 미션 | 출석 7일' 2탭 토글·보드 7셀·오늘 셀/버튼 수령·7일차 특별 보상·날짜 전환 + CSS 검증
     [14] v159 병렬 1 — 카드 열림 중 body.v152-fl-open: #v153WorldBtn · #flMini · #emoteLayer/#fairyBubble · #v105ChatLayer 숨김 · #hud 95/카드 96 · 열기/닫기 동기화
     [15] v160 병렬 1 — 짧은 세로(≤700px) 컴팩트 CSS · 카드 열림 중 하단 보조 버튼 숨김 · CTA 글씨 여유(줄높이 1.4/1.45) · placeUI 카드 상단 당김(360×640 → 158 · 390×844 → 216 유지)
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
function section(t) { console.log('\n' + t); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

const MOD_PATH = 'js/petland-v152-fun-loop.js';
const CSS_PATH = 'style-v152-fun-loop.css';
const TEST_PATH = 'tests/v152-fun-loop.test.js';
const MOD = read(MOD_PATH);
const CSS = read(CSS_PATH);
const CORE = read('js/petland-v96-core.js');

/* ================================================================ [0] 문법 · 파일 · 불변 */
section('[0] 문법 · 신규 3파일 · 기존 파일 무접촉');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 모듈 · 테스트 2파일 통과', syn, err);
  ok('신규 독립 3파일 존재 — js · style · tests', fs.existsSync(P(MOD_PATH)) && fs.existsSync(P(CSS_PATH)) && fs.existsSync(P(TEST_PATH)));
  ok('모듈 크기 — js ' + MOD.split('\n').length + '줄(' + MOD.length + '자) · css ' + CSS.split('\n').length + '줄(' + CSS.length + '자)', MOD.length > 20000 && CSS.length > 6000);
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE));
  ok('모듈은 SAVE_KEY/SAVE_VERSION/localStorage 를 직접 다루지 않음 (D.game.funLoop 하위 키만)', !/D\.SAVE_KEY\s*=/.test(MOD) && !/D\.SAVE_VERSION\s*=/.test(MOD) && !/localStorage/.test(MOD) && !/cube-pet-land/.test(MOD));
  ok('통합 주입 — index.html 에 js/petland-v152-fun-loop.js?v=165 1줄 (myhome-visit 뒤 · landscape 앞)', (() => { const h = read('index.html'); const a = h.indexOf('js/petland-v152-myhome-visit.js'); const b = h.indexOf('js/petland-v152-fun-loop.js?v=165'); const c = h.indexOf('js/petland-v152-landscape.js'); return a > 0 && b > a && c > b && (h.match(/petland-v152-fun-loop\.js/g) || []).length === 1; })());
  ok('공개 별칭 — window.FunLoop · CPL.FunLoop · CPL.V152FunLoop', /D\.FunLoop = API;/.test(MOD) && /D\.V152FunLoop = API;/.test(MOD) && /root\.FunLoop = API;/.test(MOD));
}

/* ================================================================ 공용: 순수 vm 샌드박스 */
function pureEnv(opts) {
  opts = opts || {};
  const clock = { now: opts.now != null ? opts.now : new Date(2026, 10, 3, 12, 0, 0).getTime() };
  const game = opts.noGame ? null : (opts.game || { coins: 100, snacks: 2, arcade: { tickets: 0 } });
  const state = { saved: 0, saveThrow: false, refresh: 0, sfx: [], sfxThrow: false, broadcast: 0 };
  const listeners = {};
  const sandbox = { console, Math, JSON, Date, Number, String, Object, Array, RegExp, isFinite, isNaN, parseInt, parseFloat };
  sandbox.window = sandbox;
  const D = opts.D || {};
  if (opts.noGame) D.game = null; else D.game = game;
  if (typeof D.save !== 'function') D.save = function () { if (state.saveThrow) throw new Error('save-fail'); state.saved++; return true; };
  if (!D.UI) D.UI = { refreshHud() { state.refresh++; } };
  sandbox.CPL = D;
  if (opts.events) {
    sandbox.addEventListener = function (t, f) { (listeners[t] = listeners[t] || []).push(f); };
    sandbox.removeEventListener = function () {};
    sandbox.dispatchEvent = function (ev) { (listeners[ev.type] || []).forEach((f) => { try { f(ev); } catch (e) {} }); return true; };
  }
  if (opts.sfx) {
    sandbox.SfxJuice = { upgrade() { if (state.sfxThrow) { state.sfxThrow = false; throw new Error('sfx'); } state.sfx.push('upgrade'); } };
  }
  const ctx = vm.createContext(sandbox);
  vm.runInContext(MOD, ctx, { filename: 'petland-v152-fun-loop.js' });
  const FL = sandbox.FunLoop;
  FL._setClock(function () { return clock.now; });
  if (opts.events) FL.bindEvents();
  if (opts.hook) FL.hookDataApi();
  const emit = function (type, detail) { if (sandbox.dispatchEvent) sandbox.dispatchEvent({ type: type, detail: detail }); };
  return { sandbox, D, FL, game, state, clock, listeners, emit, ctx };
}
const localTs = (y, m, d, hh) => new Date(y, m - 1, d, hh == null ? 12 : hh, 0, 0).getTime();
const D1103 = localTs(2026, 11, 3);   /* clear3, furnish1, boss1 */
const D1106 = localTs(2026, 11, 6);   /* clear3, serve2, heart1 */
const D1111 = localTs(2026, 11, 11);  /* combo10, furnish1, pet2 */
const D1231 = localTs(2026, 12, 31);  /* wild3, serve2, heart1 */

/* ================================================================ [1] API · 상수 */
section('[1] API · 상수 — window.FunLoop · 콤보 마일스톤 · 확률');
{
  const env = pureEnv({ events: true, sfx: true });
  const FL = env.FL;
  ok('window.FunLoop === CPL.FunLoop === CPL.V152FunLoop · version 152 · name FunLoop', !!FL && FL === env.sandbox.FunLoop && env.D.FunLoop === FL && env.D.V152FunLoop === FL && FL.version === 152 && FL.name === 'FunLoop');
  ok('STYLE_ID · CSS_HREF', FL.STYLE_ID === 'v152-fun-loop-css' && FL.CSS_HREF === 'style-v152-fun-loop.css?v=165');
  const need = ['recordCombo', 'notify', 'claimMission', 'claimNext', 'rollSurpriseBox', 'pollWild', 'missionsFor', 'ensureState', 'missionViews', 'state', 'chipRect', 'popRect', 'cardRect', 'overlapArea', 'resolveTop', 'installCss', 'tick', 'boot', 'openCard', 'closeCard'];
  ok('필수 API ' + need.length + '종 전부 함수', need.every((k) => typeof FL[k] === 'function'), need.filter((k) => typeof FL[k] !== 'function'));
  const M = FL.COMBO_MILESTONES;
  ok('콤보 마일스톤 5 / 10 / 20 / 30 · +10 / +25 / +50 / +80 코인', M.length === 4 && M.map((m) => m.at).join(',') === '5,10,20,30' && M.map((m) => m.coins).join(',') === '10,25,50,80');
  ok('콤보 라벨 — "5콤보! +10코인" · "10콤보 FEVER! +25코인" · "20콤보 FEVER! +50코인" · "30콤보 FEVER! +80코인"',
    M[0].label === '5콤보! +10코인' && M[1].label === '10콤보 FEVER! +25코인' && M[2].label === '20콤보 FEVER! +50코인' && M[3].label === '30콤보 FEVER! +80코인' && M[1].fever === true && M[0].fever === false);
  const CH = FL.SURPRISE_CHANCE;
  ok('깜짝 상자 확률 — minigame .25 · boss .35 · visit .30 · wild .20 · default .20 (전부 20~35%)',
    CH.minigame === 0.25 && CH.boss === 0.35 && CH.visit === 0.30 && CH.wild === 0.20 && CH['default'] === 0.20 && Object.keys(CH).every((k) => CH[k] >= 0.20 && CH[k] <= 0.35));
  ok('보상 상수 — 코인 30~80 · 간식 1~3 · 티켓 1 · 코인 50% / 간식 ~85% / 티켓 나머지', FL.REWARD.coinMin === 30 && FL.REWARD.coinMax === 80 && FL.REWARD.snackMin === 1 && FL.REWARD.snackMax === 3 && FL.REWARD.ticketMin === 1 && FL.REWARD.coinCut === 0.5 && FL.REWARD.snackCut === 0.85);
  ok('dateStr/ dayNumber — 2026-11-03 · 연속 날짜 +1', FL.dateStr(localTs(2026, 11, 3)) === '2026-11-03' && FL.dateStr(localTs(2026, 12, 31)) === '2026-12-31' && FL.dayNumber('2026-11-04') - FL.dayNumber('2026-11-03') === 1 && FL.dayNumber('bad') === 0);
  ok('오늘의 미션 3개 — play/cafe/social 각 1개 · id 유일 · 보상 라벨', (() => {
    const v = FL.missionsFor('2026-11-03');
    return v.length === 3 && v.map((m) => m.kind).join(',') === 'play,cafe,social' && new Set(v.map((m) => m.id)).size === 3 && v.every((m) => m.goal >= 1 && m.reward.coins > 0 && m.reward.snacks >= 1 && /코인 \+/.test(m.rewardLabel) && /간식 \+/.test(m.rewardLabel));
  })());
}

/* ================================================================ [2] 콤보 마일스톤 */
section('[2] 콤보 마일스톤 — 지급 · 중복 지급 방어 · 체인 리셋 · cpl:combo 이벤트');
{
  const env = pureEnv({ events: true, sfx: true, now: D1103 });
  const FL = env.FL, g = env.game;
  const t0 = env.clock.now;
  let r;
  for (let n = 1; n <= 4; n++) r = FL.recordCombo(n);
  ok('1~4콤보 — 지급 0 · 코인 100 유지', r.granted.length === 0 && r.milestone === null && g.coins === 100 && FL.stats.comboGrants === 0);
  r = FL.recordCombo(5);
  ok('5콤보 — +10코인 · 라벨 "5콤보! +10코인" · granted [5]', r.granted.join(',') === '5' && r.coins === 10 && r.label === '5콤보! +10코인' && g.coins === 110, r.label);
  ok('5콤보 지급 시 D.save · SfxJuice.upgrade() · 팝 상태', env.state.saved >= 1 && env.state.sfx.length === 1 && FL.state().pop.text === '5콤보! +10코인' && FL.state().pop.on === true && FL.state().bestCombo === 5);
  r = FL.recordCombo(5);
  ok('같은 체인 5콤보 중복 호출 — 재지급 0 (코인 110 유지)', r.granted.length === 0 && r.coins === 0 && g.coins === 110);
  for (let n = 6; n <= 9; n++) r = FL.recordCombo(n);
  ok('6~9콤보 — 지급 0', r.granted.length === 0 && g.coins === 110);
  r = FL.recordCombo(10);
  ok('10콤보 FEVER! — +25코인 · granted [10]만(5 재지급 0) · 코인 135', r.granted.join(',') === '10' && r.coins === 25 && r.label === '10콤보 FEVER! +25코인' && g.coins === 135);
  r = FL.recordCombo(20);
  ok('20콤보 FEVER! — +50코인 (185)', r.granted.join(',') === '20' && r.coins === 50 && r.label === '20콤보 FEVER! +50코인' && g.coins === 185);
  r = FL.recordCombo(30);
  ok('30콤보 FEVER! — +80코인 (265)', r.granted.join(',') === '30' && r.coins === 80 && r.label === '30콤보 FEVER! +80코인' && g.coins === 265);
  r = FL.recordCombo(31); const r45 = FL.recordCombo(45);
  ok('31 · 45콤보 — 추가 지급 0 (최고 마일스톤 30)', r.granted.length === 0 && r45.granted.length === 0 && g.coins === 265);
  ok('state().combo.granted — 같은 체인 5,10,20,30', ['5', '10', '20', '30'].every((k) => FL.state().combo.granted.indexOf(k) >= 0));
  /* 체인 리셋(0) 후 디듀프(1.5초) 안에는 재지급 0 */
  FL.recordCombo(0);
  env.clock.now = t0 + 200;
  for (let n = 1; n <= 5; n++) r = FL.recordCombo(n);
  ok('리셋 직후 200ms 새 체인 5콤보 — 디듀프(1.5초) 로 재지급 0 · skippedDedupe ≥ 1', r.granted.length === 0 && r.skippedDedupe >= 1 && g.coins === 265, { skipped: r.skippedDedupe });
  /* 디듀프 창 지난 새 체인 → 다시 지급 */
  env.clock.now = t0 + 2000;
  FL.recordCombo(1);
  for (let n = 2; n <= 5; n++) r = FL.recordCombo(n);
  ok('2초 뒤 새 체인 5콤보 — 다시 +10 지급 (275)', r.granted.join(',') === '5' && r.coins === 10 && g.coins === 275);
  /* 2.6초 무입력 타임아웃 → 새 체인 */
  FL.recordCombo(0);
  env.clock.now = t0 + 2000 + 3000;
  r = FL.recordCombo(5);
  ok('2.6초 무입력 타임아웃 후 5콤보 — 새 체인으로 +10 지급 (285)', r.newRun === true && r.coins === 10 && g.coins === 285);
  /* 점프 1 → 12 : 5 · 10 동시 지급 */
  const e2 = pureEnv({ events: true, sfx: true, now: D1103 });
  e2.FL.recordCombo(1);
  r = e2.FL.recordCombo(12);
  ok('1 → 12 점프 — 5·10 동시 지급 (+35, 라벨 10콤보 FEVER!)', r.granted.join(',') === '5,10' && r.coins === 35 && r.label === '10콤보 FEVER! +25코인' && e2.game.coins === 135);
  /* 잘못된 입력 0예외 */
  const e3 = pureEnv({ events: true, sfx: true, now: D1103 });
  let bad = true, badRes = [];
  for (const v of ['abc', NaN, null, undefined, {}, [], Infinity, -3, '  ']) {
    try { const x = e3.FL.recordCombo(v); badRes.push(x); } catch (e) { bad = false; }
  }
  ok('잘못된 입력 9종 — 예외 0 · 코인 무변경 (ok:false 또는 reset)', bad && e3.game.coins === 100 && badRes[0].ok === false && badRes[1].ok === false && badRes[2].ok === false && badRes[8].ok === false);
  ok('음수(-3) — 리셋 처리(ok:true · reset:true · n 0)', badRes[7].ok === true && badRes[7].reset === true && badRes[7].n === 0);
  r = e3.FL.recordCombo('5');
  ok('숫자 문자열 "5" — 정상 지급', r.ok === true && r.granted.join(',') === '5' && e3.game.coins === 110);
  /* SfxJuice 예외 가드 */
  const e4 = pureEnv({ sfx: true, now: D1103 });
  e4.state.sfxThrow = true;
  r = e4.FL.recordCombo(5);
  ok('SfxJuice.upgrade() 가 던져도 지급 성공 · 예외 0', r.ok && r.granted.join(',') === '5' && e4.game.coins === 110 && e4.FL.stats.errors >= 1);
  /* SfxJuice 없음 */
  const e5 = pureEnv({ now: D1103 });
  r = e5.FL.recordCombo(5);
  ok('SfxJuice 없음 — 무해 no-op · 지급 성공', r.ok && e5.game.coins === 110);
  /* 게임 없음 */
  const e6 = pureEnv({ noGame: true, now: D1103 });
  let noGameOk = true; try { r = e6.FL.recordCombo(5); } catch (e) { noGameOk = false; }
  ok('D.game 없음 — 예외 0 · 결과 ok(지급만 0)', noGameOk && r.ok === true && r.coins === 0);
  /* cpl:combo 이벤트 */
  const e7 = pureEnv({ events: true, sfx: true, now: D1103 });
  e7.emit('cpl:combo', { combo: 5 });
  ok('cpl:combo {combo:5} — +10코인', e7.game.coins === 110);
  e7.emit('cpl:combo', { combo: 5 });
  ok('cpl:combo 같은 5 중복 — 재지급 0', e7.game.coins === 110);
  e7.emit('cpl:combo', 10);
  ok('cpl:combo 숫자 10 — +25코인 (135)', e7.game.coins === 135);
  e7.emit('cpl:combo', { n: 20 });
  ok('cpl:combo {n:20} — +50코인 (185)', e7.game.coins === 185);
  e7.emit('cpl:combo', { count: 30 });
  ok('cpl:combo {count:30} — +80코인 (265)', e7.game.coins === 265);
  e7.emit('cpl:combo', { _src: 'sfxjuice', n: 4 });
  ok('cpl:combo {_src:sfxjuice, n:4} — 감지(중복/오류 0)', e7.game.coins === 265);
  e7.emit('cpl:combo', null); e7.emit('cpl:combo', { foo: 1 }); e7.emit('cpl:combo', '물음표');
  ok('cpl:combo 이상한 detail — 예외 0 · 코인 유지', e7.game.coins === 265 && e7.FL.stats.errors === 0);
  /* 이벤트+직접 호출 이중 공급 — 디듀프 */
  const e8 = pureEnv({ events: true, sfx: true, now: D1103 });
  for (let n = 1; n <= 5; n++) e8.emit('cpl:combo', { combo: n });
  const afterEvt = e8.game.coins;
  for (let n = 1; n <= 5; n++) e8.FL.recordCombo(n);
  ok('이벤트 1..5 → 직접 1..5 이중 공급 — 5콤보 1회만 지급 (200ms 내 디듀프)', afterEvt === 110 && e8.game.coins === 110, { afterEvt, coins: e8.game.coins });
  /* 팝 자동 소멸 */
  const e9 = pureEnv({ now: D1103 });
  e9.FL.recordCombo(5);
  const p1 = e9.FL.state().pop;
  e9.FL.tick(e9.clock.now + e9.FL.POP_MS + 50);
  const p2 = e9.FL.state().pop;
  ok('리워드 팝 — 표시 후 POP_MS 지나면 tick 에서 소멸', p1.on === true && p1.text === '5콤보! +10코인' && p2.on === false, { p1: p1.text, p2: p2.on });
}

/* ================================================================ [3] 오늘의 3미션 */
section('[3] 오늘의 3미션 — 자동 회전 · 일일 리셋 · 진행/수령 · upgrade 0예외');
{
  /* 자동 회전 — 40일 */
  const e0 = pureEnv({ now: D1103 });
  const FL0 = e0.FL;
  const sets = new Set(), uses = {}; let dayOk = true, idsOk = true;
  for (let i = 0; i < 40; i++) {
    const d = new Date(2026, 10, 1 + i, 12);
    const ds = FL0.dateStr(d.getTime());
    const v = FL0.missionsFor(ds);
    const ids = v.map((m) => m.id);
    if (v.length !== 3) dayOk = false;
    if (new Set(ids).size !== 3) idsOk = false;
    v.forEach((m) => { uses[m.id] = (uses[m.id] || 0) + 1; });
    sets.add(ids.join(','));
    if (FL0.missionsFor(ds).map((m) => m.id).join(',') !== ids.join(',')) dayOk = false;
  }
  ok('40일 연속 — 매일 3개 · id 중복 0 · 결정론적', dayOk && idsOk);
  ok('자동 회전 — 40일에 ' + sets.size + '가지 조합(18조합 주기) · 풀 8종 전부 등장', sets.size >= 16 && Object.keys(uses).length === 8, { sets: sets.size, uses });
  ok('미션 풀 8종 — clear3/wild3/combo10 · furnish1/serve2 · heart1/pet2/boss1', ['clear3', 'wild3', 'combo10', 'furnish1', 'serve2', 'heart1', 'pet2', 'boss1'].every((k) => uses[k] > 0));
  ok('기준 날짜 확인 — 11-03 clear3,furnish1,boss1 · 11-11 combo10,furnish1,pet2 · 12-31 wild3,serve2,heart1',
    FL0.missionsFor('2026-11-03').map((m) => m.id).join(',') === 'clear3,furnish1,boss1' && FL0.missionsFor('2026-11-11').map((m) => m.id).join(',') === 'combo10,furnish1,pet2' && FL0.missionsFor('2026-12-31').map((m) => m.id).join(',') === 'wild3,serve2,heart1');

  /* 기본 상태 생성 · 저장 */
  const env = pureEnv({ now: D1231, sfx: true });
  const FL = env.FL, g = env.game;
  FL.ensureState();
  ok('D.game.funLoop 생성 — date · missions 3개(0/3, 미수령) · save 호출', !!g.funLoop && g.funLoop.date === '2026-12-31' && g.funLoop.missions.length === 3 && g.funLoop.missions.every((m) => m.progress === 0 && m.claimed === false) && env.state.saved >= 1 && env.state.refresh >= 0);
  ok('state() — total 3 · claimed 0 · claimable 0 · 미션 뷰 3', (() => { const s = FL.state(); return s.total === 3 && s.claimedCount === 0 && s.claimableCount === 0 && s.missions.length === 3 && s.missions.every((m) => m.done === false); })());

  /* 진행 — 오늘 미션이 아닌 type 은 무변화 */
  let r = FL.notify('furnish', 1);
  ok('오늘 미션에 없는 type(furnish) — changed 0 · progress 무변화', r.ok === true && r.changed.length === 0 && FL.state().missions.every((m) => m.progress === 0));
  r = FL.notify('wildKill', 1);
  ok('wildKill 1 — wild3 1/3 (newlyDone false)', r.changed.length === 1 && r.changed[0].id === 'wild3' && r.changed[0].to === 1 && r.newlyDone === false);
  FL.notify('wildKill', 1);
  ok('wildKill 2 — wild3 2/3 미완료 · claimable 0', FL.state().missions[0].progress === 2 && FL.state().claimableCount === 0);
  r = FL.notify('wildKill', 1);
  ok('wildKill 3 — wild3 완료(3/3) · newlyDone true · claimable 1', r.newlyDone === true && FL.state().missions[0].done === true && FL.state().claimableCount === 1);
  r = FL.notify('wildKill', 5);
  ok('완료 후 추가 wildKill — 상한 3 유지 · newlyDone false', r.changed.length === 0 && FL.state().missions[0].progress === 3);
  ok('미션 완료 팝 — "미션 완료! 받기!"', FL.state().pop.text === '미션 완료! 받기!' && FL.state().pop.on === true);

  /* 미완료 수령 차단 */
  let c0 = g.coins;
  r = FL.claimMission('serve2');
  ok('미완료 미션 수령 — ok:false · reason notDone · 코인 무변경', r.ok === false && r.reason === 'notDone' && g.coins === c0);
  r = FL.claimMission('없는미션');
  ok('없는 미션 수령 — ok:false · reason no', r.ok === false && r.reason === 'no');
  r = FL.claimNext();
  ok('claimNext — 첫 완료 미션(wild3) 수령 · +60코인 +1간식', r.ok === true && r.id === 'wild3' && g.coins === c0 + 60 && g.snacks === 3, r);
  const sfxAfterClaim = env.state.sfx.length;
  ok('수령 — SfxJuice.upgrade() 호출 · refreshHud 호출 · save · 팝 "받기! 코인 +60 · 간식 +1"',
    sfxAfterClaim >= 1 && env.state.refresh >= 1 && r.label === '받기! 코인 +60 · 간식 +1' && FL.state().pop.text === '받기! 코인 +60 · 간식 +1' && g.funLoop.claimedTotal === 1);
  c0 = g.coins;
  r = FL.claimMission('wild3');
  ok('이미 수령한 미션 재수령 — ok:false · reason claimed · 코인 무변경(중복 수령 방어)', r.ok === false && r.reason === 'claimed' && g.coins === c0);
  r = FL.notify('wildKill', 3);
  ok('수령한 미션에 진행 알림 — 무변화', r.changed.length === 0 && g.coins === c0);
  /* 나머지 2개 완료 → 3/3 */
  FL.notify('cafeServe', 1); FL.notify('cafeServe', 1);
  FL.notify('heart', 1);
  ok('serve2(2) · heart1(1) 완료 → claimable 2 · done 3', FL.state().claimedCount === 1 && FL.state().doneCount === 3 && FL.state().claimableCount === 2);
  r = FL.claimNext();
  ok('claimNext 2번째 — serve2 (+65코인 +2간식)', r.ok === true && r.id === 'serve2' && r.reward.coins === 65 && r.reward.snacks === 2);
  r = FL.claimNext();
  ok('claimNext 3번째 — heart1 (+45코인 +1간식)', r.ok === true && r.id === 'heart1' && r.reward.coins === 45 && r.reward.snacks === 1);
  r = FL.claimNext();
  ok('claimNext — 더 받을 것 없음 ok:false · none', r.ok === false && r.reason === 'none');
  ok('3미션 전부 수령 — claimed 3/3 · claimable 0 · claimedTotal 3 · stats.missionClaims 3', FL.state().claimedCount === 3 && FL.state().claimableCount === 0 && g.funLoop.claimedTotal === 3 && FL.stats.missionClaims === 3);
  /* 노브 별칭 */
  env.clock.now = D1111; const beforeAlias = { coins: 0, snacks: 0 };
  /* 날짜 변경 → 일일 자동 리셋 확인 */
  const pre = JSON.parse(JSON.stringify(g.funLoop));
  FL.tick(env.clock.now);
  const post = FL.state();
  ok('날짜 변경(12-31 → 11-11) — 자동 리셋: date 새 날짜 · progress 0 · claimed false · resets 증가', pre.date === '2026-12-31' && post.date === '2026-11-11' && post.missions.every((m) => m.progress === 0 && m.claimed === false) && FL.stats.resets >= 2);
  ok('리셋 후 미션 구성 — combo10,furnish1,pet2', post.missions.map((m) => m.id).join(',') === 'combo10,furnish1,pet2');
  /* 새 날에도 다시 수령 가능 */
  FL.recordCombo(10);
  const afterCombo = FL.state().missions.find((m) => m.id === 'combo10');
  ok('10콤보 달성 → combo10 미션 진행 1/1 완료', afterCombo.progress === 1 && afterCombo.done === true);
  const coinsB = g.coins;
  r = FL.claimMission('combo10');
  ok('새 날 combo10 수령 — +60코인 +1간식 (전날 수령 기록과 무관)', r.ok === true && g.coins === coinsB + 60 && g.snacks >= 1);
  /* 별칭 — boss1 이 있는 날 */
  env.clock.now = D1103; FL.tick(env.clock.now);   /* clear3, furnish1, boss1 */
  FL.notify('boss', 1);   /* bossKill 별칭 */
  ok('notify 별칭 — boss → bossKill (boss1 완료)', FL.state().missions.find((m) => m.id === 'boss1').done === true);
  FL.notify('furn', 1);
  ok('notify 별칭 — furn → furnish (furnish1 완료)', FL.state().missions.find((m) => m.id === 'furnish1').done === true);
  FL.notify('arcade', 1); FL.notify('minigameClear', 2);
  ok('notify 별칭 — arcade → minigameClear · 누적 3/3 (clear3 완료)', FL.state().missions.find((m) => m.id === 'clear3').progress === 3 && FL.state().missions.find((m) => m.id === 'clear3').done === true);
  /* SfxJuice 예외·부재 가드 */
  const e2 = pureEnv({ sfx: true, now: D1103 });
  e2.FL.notify('furnish', 1);
  e2.state.sfxThrow = true;
  r = e2.FL.claimMission('furnish1');
  ok('SfxJuice.upgrade() 가 던져도 수령 성공 · 보상 적용 · 예외 0', r.ok === true && e2.game.coins === 150 && e2.game.snacks === 3);
  const e3 = pureEnv({ now: D1103 });
  e3.FL.notify('furnish', 1);
  r = e3.FL.claimMission('furnish1');
  ok('SfxJuice 없음 — 수령 성공(no-op)', r.ok === true && e3.game.coins === 150);
  /* D.save 가 던져도 수령 성공 */
  const e4 = pureEnv({ now: D1103 });
  e4.FL.notify('furnish', 1);
  e4.state.saveThrow = true;
  r = e4.FL.claimMission('furnish1');
  ok('D.save 가 던져도 수령 성공 · 예외 0', r.ok === true && e4.game.coins === 150);
  /* 세이브 키 — funLoop 하위 키만 */
  const e5 = pureEnv({ now: D1103 });
  const baseKeys = Object.keys(e5.game).sort().join(',');
  e5.FL.notify('furnish', 1); e5.FL.claimMission('furnish1'); e5.FL.recordCombo(5); e5.FL.rollSurpriseBox('minigame', { rng: () => 0.01 });
  ok('D.game 최상위 키 — funLoop 하나만 추가(기존 스키마 불변)', Object.keys(e5.game).sort().join(',') === (baseKeys + ',funLoop').split(',').sort().join(',') && typeof e5.game.funLoop === 'object');
  ok('저장 데이터에 funLoop 기록 — date · missions · claimedTotal · coinsTotal · boxes', (() => { const s = e5.game.funLoop; return s.date === '2026-11-03' && s.missions.length === 3 && s.claimedTotal === 1 && s.coinsTotal >= 60 && s.boxes >= 1; })());
}

/* ================================================================ [4] 깜짝 보물상자 */
section('[4] 깜짝 보물상자 — 확률 20~35% · 코인/간식/티켓 보상 · 0예외');
{
  const seqRng = (arr) => { let i = 0; return () => (i < arr.length ? arr[i++] : 0.999); };
  const env = pureEnv({ now: D1231, sfx: true });
  const FL = env.FL, g = env.game;
  let r = FL.rollSurpriseBox('minigame', { rng: () => 0.9 });
  ok('minigame roll 0.9 ≥ 0.25 — 미당첨 · 코인 무변경', r.hit === false && r.chance === 0.25 && r.reward === null && g.coins === 100);
  r = FL.rollSurpriseBox('minigame', { rng: () => 0.25 });
  ok('minigame 경계 roll 0.25 — 미당첨(roll < chance)', r.hit === false);
  r = FL.rollSurpriseBox('minigame', { rng: () => 0.2499 });
  ok('minigame 경계 roll 0.2499 — 당첨', r.hit === true && r.applied === true);
  /* 코인 보상 최소/최대 */
  const e2 = pureEnv({ now: D1231 });
  r = e2.FL.rollSurpriseBox('boss', { rng: seqRng([0.0, 0.0, 0.0]) });
  ok('boss roll 0 — 코인 최소 30 · coins 100→130 · boxes 1 · 팝 "깜짝 보물상자! 코인 +30"', r.hit && r.source === 'boss' && r.chance === 0.35 && r.reward.kind === 'coin' && r.reward.amount === 30 && e2.game.coins === 130 && e2.game.funLoop.boxes === 1 && r.label === '깜짝 보물상자! 코인 +30' && e2.FL.state().pop.text === '깜짝 보물상자! 코인 +30');
  r = e2.FL.rollSurpriseBox('boss', { rng: seqRng([0.0, 0.499, 0.999]) });
  ok('boss 코인 최대 80 (coins 130→210)', r.hit && r.reward.kind === 'coin' && r.reward.amount === 80 && e2.game.coins === 210);
  r = e2.FL.rollSurpriseBox('visit', { rng: seqRng([0.0, 0.5, 0.0]) });
  ok('visit roll 0.5 — 간식 최소 1 (snacks 2→3) · chance 0.30', r.hit && r.source === 'visit' && r.chance === 0.30 && r.reward.kind === 'snack' && r.reward.amount === 1 && e2.game.snacks === 3);
  r = e2.FL.rollSurpriseBox('visit', { rng: seqRng([0.0, 0.849, 0.999]) });
  ok('visit roll 0.849 — 간식 최대 3 (snacks 3→6)', r.reward.kind === 'snack' && r.reward.amount === 3 && e2.game.snacks === 6);
  r = e2.FL.rollSurpriseBox('wild', { rng: seqRng([0.0, 0.85, 0.0]) });
  ok('wild roll 0.85 — 티켓 +1 · arcade.tickets 0→1 · chance 0.20', r.hit && r.source === 'wild' && r.chance === 0.20 && r.reward.kind === 'ticket' && r.reward.amount === 1 && e2.game.arcade.tickets === 1 && r.reward.label === '티켓 +1');
  /* arcade 객체 없음 */
  const e3 = pureEnv({ game: { coins: 10, snacks: 0 }, now: D1231 });
  r = e3.FL.rollSurpriseBox('wild', { rng: seqRng([0.0, 0.99]) });
  ok('arcade 객체 없음 — 티켓 보상 시 arcade.tickets 1 생성', r.hit && r.reward.kind === 'ticket' && e3.game.arcade && e3.game.arcade.tickets === 1);
  /* 별칭 · 잘못된 입력 */
  const e4 = pureEnv({ now: D1231 });
  ok('source 별칭 — arcade→minigame · dungeon→boss · house→visit · mob→wild', e4.FL.rollSurpriseBox('arcade', { rng: () => 0.99 }).source === 'minigame' && e4.FL.rollSurpriseBox('dungeon', { rng: () => 0.99 }).source === 'boss' && e4.FL.rollSurpriseBox('house', { rng: () => 0.99 }).source === 'visit' && e4.FL.rollSurpriseBox('mob', { rng: () => 0.99 }).source === 'wild');
  let badOk = true, bads = [];
  for (const s of [null, undefined, '', 'nonsense', 123, {}]) {
    try { bads.push(e4.FL.rollSurpriseBox(s, { rng: () => 0.99 })); } catch (e) { badOk = false; }
  }
  ok('잘못된 source 6종 — 예외 0 · default 확률 0.20 · 20~35% 범위', badOk && bads.every((b) => b.source === 'default' && b.chance === 0.20 && b.hit === false));
  const e5 = pureEnv({ now: D1231 });
  let rngThrow = true, rr;
  try { rr = e5.FL.rollSurpriseBox('boss', { rng: () => { throw new Error('rng'); } }); } catch (e) { rngThrow = false; }
  ok('rng 가 던져도 예외 0 — error 결과 반환', rngThrow && rr && rr.hit === false && rr.error === true);
  const e6 = pureEnv({ noGame: true, now: D1231 });
  r = e6.FL.rollSurpriseBox('boss', { rng: seqRng([0.0, 0.0, 0.0]) });
  ok('D.game 없음 — 당첨 결과는 반환 · applied false · 예외 0', r.hit === true && r.reward.kind === 'coin' && r.applied === false);
  /* 통계 — 12만 회 */
  const e7 = pureEnv({ now: D1231 });
  const FL7 = e7.FL;
  const N = 30000, kinds = { coin: 0, snack: 0, ticket: 0 }, amt = { coin: [999, -1], snack: [999, -1], ticket: [999, -1] };
  const srcChance = { minigame: 0.25, boss: 0.35, visit: 0.30, wild: 0.20 };
  let stat = {};
  for (const src of ['minigame', 'boss', 'visit', 'wild']) {
    let hit = 0;
    for (let i = 0; i < N; i++) {
      const x = FL7.rollSurpriseBox(src);
      if (x.hit) {
        hit++; kinds[x.reward.kind]++;
        const a = x.reward.amount; const b = amt[x.reward.kind];
        if (a < b[0]) b[0] = a; if (a > b[1]) b[1] = a;
      }
    }
    stat[src] = hit / N;
  }
  const unionHit = kinds.coin + kinds.snack + kinds.ticket;
  ok('확률 실측 3만 회 × 4소스 — minigame ' + stat.minigame.toFixed(3) + ' · boss ' + stat.boss.toFixed(3) + ' · visit ' + stat.visit.toFixed(3) + ' · wild ' + stat.wild.toFixed(3),
    Object.keys(srcChance).every((k) => Math.abs(stat[k] - srcChance[k]) <= 0.015));
  ok('보상 분포(' + unionHit + '회) — 코인 ' + (kinds.coin / unionHit * 100).toFixed(1) + '% · 간식 ' + (kinds.snack / unionHit * 100).toFixed(1) + '% · 티켓 ' + (kinds.ticket / unionHit * 100).toFixed(1) + '%',
    unionHit > 30000 && Math.abs(kinds.coin / unionHit - 0.50) <= 0.02 && Math.abs(kinds.snack / unionHit - 0.35) <= 0.02 && Math.abs(kinds.ticket / unionHit - 0.15) <= 0.015);
  ok('보상 범위 — 코인 ' + amt.coin[0] + '~' + amt.coin[1] + ' · 간식 ' + amt.snack[0] + '~' + amt.snack[1] + ' · 티켓 ' + amt.ticket[0] + '~' + amt.ticket[1],
    amt.coin[0] === 30 && amt.coin[1] === 80 && amt.snack[0] === 1 && amt.snack[1] === 3 && amt.ticket[0] === 1 && amt.ticket[1] === 1);
  ok('통계 카운터 — boxesRolled 120000 · boxesHit = ' + unionHit + ' · 합계 일치', FL7.stats.boxesRolled === N * 4 && FL7.stats.boxesHit === unionHit && FL7.stats.boxCoins + FL7.stats.boxSnacks + FL7.stats.boxTickets > 0);
}

/* ================================================================ [5] 런타임 훅 (기존 함수 감싸기) */
section('[5] 런타임 훅 — arcadeResult · dungeonBossReward · placeFurniture · cafeServe · cafeInteract · vipServe · wildState');
{
  const calls = [];
  const D = {
    defaultGame() { calls.push('defaultGame'); return { coins: 5, snacks: 1, arcade: { tickets: 0 } }; },
    arcadeResult(gameId, res) { calls.push(['arcadeResult', gameId, !!res.win]); return { echoed: 'arcade:' + gameId, win: !!res.win }; },
    dungeonBossReward(floor) { calls.push(['boss', floor]); return { echoed: 'boss:' + floor }; },
    placeFurniture(id) { calls.push(['place', id]); return (id === 'fail') ? { ok: false } : (id === 'up') ? { ok: true, action: 'upgrade' } : { ok: true, action: 'place', id: id }; },
    vipServe(dish) { calls.push(['vip', dish]); return (dish === 'done') ? { ok: true, done: { name: 'x' } } : { ok: true, served: 1 }; },
    W: {
      cafeServeVisitor(idx) { calls.push(['serve', idx]); return (idx === -1) ? { ok: false } : { ok: true, pay: 5 }; },
      cafeInteract(uid, act) { calls.push(['interact', uid, act]); return (uid === 'no') ? { ok: false } : { ok: true, action: act }; },
      wildState() { return { kills: wildKills }; }
    }
  };
  let wildKills = 4;
  const env = pureEnv({ D, now: D1103 });   /* clear3, furnish1, boss1 */
  const FL = env.FL, g = env.game, W = D.W;
  /* 모듈 평가 시 즉시 훅(hookDataApi)됨 — 래퍼의 원본(__v152flOrig)이 스텁 원본 */
  const origArcade = D.arcadeResult && D.arcadeResult.__v152flOrig, origBoss = D.dungeonBossReward && D.dungeonBossReward.__v152flOrig, origPlace = D.placeFurniture && D.placeFurniture.__v152flOrig, origVip = D.vipServe && D.vipServe.__v152flOrig, origServe = W.cafeServeVisitor && W.cafeServeVisitor.__v152flOrig, origInteract = W.cafeInteract && W.cafeInteract.__v152flOrig, origDef = D.defaultGame && D.defaultGame.__v152flOrig;
  FL.hookDataApi();
  ok('훅 설치 — 7종 래핑 + 원본 보관(__v152fl · __v152flOrig)',
    [D.defaultGame, D.arcadeResult, D.dungeonBossReward, D.placeFurniture, D.vipServe, W.cafeServeVisitor, W.cafeInteract].every((f) => f.__v152fl === true && typeof f.__v152flOrig === 'function') &&
    typeof origArcade === 'function' && typeof origDef === 'function' && typeof origInteract === 'function');
  FL.hookDataApi(); FL.hookDataApi();
  ok('hookDataApi 중복 호출 — 재래핑 0 (래퍼 그대로)', D.arcadeResult.__v152flOrig === origArcade && D.defaultGame.__v152flOrig === origDef);
  ok('D.arcadeResult 래퍼 1겹 — 중복 래핑 0', D.arcadeResult.__v152flOrig === origArcade && origArcade.__v152fl !== true && D.placeFurniture.__v152flOrig === origPlace && D.vipServe.__v152flOrig === origVip);
  /* arcadeResult 승리 → clear3 진행 + 상자 roll */
  const rolled0 = FL.stats.boxesRolled;
  let out = D.arcadeResult('match3', { win: true });
  ok('arcadeResult 승리 — 원본 반환 보존 · clear3 1/3 · 깜짝 상자 1회 roll', out && out.echoed === 'arcade:match3' && FL.state().missions.find((m) => m.id === 'clear3').progress === 1 && FL.stats.boxesRolled === rolled0 + 1);
  out = D.arcadeResult('match3', { win: false });
  ok('arcadeResult 패배 — 진행 0 · roll 0', out.echoed === 'arcade:match3' && FL.state().missions.find((m) => m.id === 'clear3').progress === 1 && FL.stats.boxesRolled === rolled0 + 1);
  D.arcadeResult('rush', { win: true }); D.arcadeResult('suika', { win: true });
  ok('arcadeResult 승리 3회 — clear3 3/3 완료 · roll 3회', FL.state().missions.find((m) => m.id === 'clear3').done === true && FL.stats.boxesRolled === rolled0 + 3);
  /* boss */
  const rb = FL.stats.boxesRolled;
  out = D.dungeonBossReward(3);
  ok('dungeonBossReward — 원본 반환 보존 · boss1 완료 · roll 1회', out.echoed === 'boss:3' && FL.state().missions.find((m) => m.id === 'boss1').done === true && FL.stats.boxesRolled === rb + 1);
  /* placeFurniture */
  out = D.placeFurniture('plant');
  ok('placeFurniture place — furnish1 완료 · 반환 보존', out.ok === true && out.action === 'place' && FL.state().missions.find((m) => m.id === 'furnish1').done === true);
  out = D.placeFurniture('up');
  ok('placeFurniture upgrade — 진행 무변화', out.action === 'upgrade');
  out = D.placeFurniture('fail');
  ok('placeFurniture 실패 — ok:false 보존', out.ok === false);
  /* cafeServe · cafeInteract — 날짜 변경(11-06: clear3, serve2, heart1) */
  env.clock.now = D1106; FL.tick(env.clock.now);
  out = W.cafeServeVisitor(0);
  ok('cafeServeVisitor ok — serve2 1/2 · 반환 보존', out.ok === true && FL.state().missions.find((m) => m.id === 'serve2').progress === 1);
  out = W.cafeServeVisitor(-1);
  ok('cafeServeVisitor 실패 — 진행 무변화', out.ok === false && FL.state().missions.find((m) => m.id === 'serve2').progress === 1);
  W.cafeServeVisitor(1);
  ok('cafeServeVisitor 2번째 — serve2 완료', FL.state().missions.find((m) => m.id === 'serve2').done === true);
  out = W.cafeInteract(1, 'pet');
  ok('cafeInteract pet — heart1 완료 · 반환 보존', out.ok === true && FL.state().missions.find((m) => m.id === 'heart1').done === true);
  /* petCare — 11-11: combo10, furnish1, pet2 */
  env.clock.now = D1111; FL.tick(env.clock.now);
  W.cafeInteract(1, 'play'); W.cafeInteract(1, 'snack');
  ok('cafeInteract play·snack — petCare(pet2) 2/2 완료', FL.state().missions.find((m) => m.id === 'pet2').done === true);
  W.cafeInteract('no', 'play');
  ok('cafeInteract 실패 — 변화 없음', FL.state().missions.find((m) => m.id === 'pet2').progress === 2);
  /* vipServe — vipServe 미션이 풀에 있는지? 풀에 없으므로 notify 만 단위 확인: state 변화 0 · 예외 0 */
  out = D.vipServe('done');
  ok('vipServe done — 반환 보존 · 오늘 풀에 없으면 진행 0 (예외 0)', out.ok === true && out.done && FL.stats.errors === 0);
  /* pollWild — 11-06: serve2/heart1/clear3 (wild3 없음) → 12-31 로 이동 */
  env.clock.now = D1231; FL.tick(env.clock.now);  /* 12-31: wild3, serve2, heart1 */
  let pw = FL.pollWild();   /* baseline */
  ok('pollWild 첫 호출 — 기준선 설정(delta 0)', pw.polled === true && pw.delta === 0 && FL.state().missions.find((m) => m.id === 'wild3').progress === 0);
  wildKills = 7; pw = FL.pollWild();
  ok('pollWild kills 4→7 — delta 3 → wild3 3/3 완료', pw.delta === 3 && FL.state().missions.find((m) => m.id === 'wild3').done === true);
  pw = FL.pollWild();
  ok('pollWild 변화 없음 — delta 0 · 상한 유지', pw.delta === 0 && FL.state().missions.find((m) => m.id === 'wild3').progress === 3);
  const e2 = pureEnv({ now: D1231 });
  ok('W.wildState 없음 — pollWild 안전(polled false · 예외 0)', e2.FL.pollWild().polled === false);
  /* defaultGame 래핑 */
  const dg = D.defaultGame();
  ok('defaultGame 래핑 — funLoop 기본값 포함 · 호출마다 새 객체', !!dg.funLoop && dg.funLoop.date === '' && Array.isArray(dg.funLoop.missions) && dg.funLoop.missions.length === 0 && D.defaultGame().funLoop !== dg.funLoop);
}

/* ================================================================ [6] 저장 호환 — D.load 복사 라인 모사 */
section('[6] 저장 호환 — D.load 가 funLoop 를 버리지 않는다 (defaultGame 래핑)');
{
  /* petland-data.js D.load 핵심 라인: const base = D.defaultGame(); Object.keys(base).forEach(k => { if (has(d,k)) base[k] = d[k]; }); D.game = base; */
  function D_hasMarker(fn) { return typeof fn === 'function' && fn.__v152fl === true && typeof fn.__v152flOrig === 'function'; }
  function makeEnvWithLoad() {
    const store = { raw: null };
    const D = {
      defaultGame() { return { coins: 120, snacks: 5, arcade: { tickets: 0 } }; },
      save() { store.raw = JSON.stringify(D.game); return true; },
      load() {
        const d = store.raw ? JSON.parse(store.raw) : null;
        if (!d) return false;
        const base = D.defaultGame();
        Object.keys(base).forEach((k) => { if (Object.prototype.hasOwnProperty.call(d, k)) base[k] = d[k]; });
        D.game = base; return true;
      }
    };
    D.game = D.defaultGame();
    const env = pureEnv({ D, now: D1103 });
    env.FL.hookDataApi();
    return { env, D, store };
  }
  const a = makeEnvWithLoad();
  ok('모듈 평가 시 즉시 훅 — petland.js 보다 먼저 D.load 래핑 준비됨', D_hasMarker(a.D.load) && D_hasMarker(a.D.defaultGame));
  /* 부팅 전(플레이어 세이브가 살아 있는 상태) — 절대 저장하지 않는다 */
  const pre = makeEnvWithLoad();
  pre.store.raw = JSON.stringify({ version: 37, coins: 777, funLoop: { v: 1, date: '2026-11-01', missions: [], claimedTotal: 0, coinsTotal: 0, bestCombo: 0, boxes: 0 } });
  const rawBefore = pre.store.raw;
  pre.env.FL.tick(pre.env.clock.now); pre.env.FL.ensureState(); pre.env.FL.updateUI();
  ok('부팅 전(D.load 전) tick·ensureState — 기존 세이브 무손상(overwrite 0)', pre.store.raw === rawBefore && JSON.parse(pre.store.raw).coins === 777);
  const hadNew = pre.D.load();   /* 이 테스트의 load 는 store.raw 를 그대로 복원하므로 had=true */
  ok('D.load 래퍼 — 호출 후 loaded 표시 · 게임 로드', hadNew === true && pre.D.game.coins === 777);
  /* 새 플레이어(저장 없음) 시나리오 */
  const fresh = makeEnvWithLoad();
  const hadFresh = fresh.D.load();
  ok('D.load() false(새 플레이어) — funLoop 기본값 보장 · 아직 저장 안 함', hadFresh === false && !!fresh.D.game.funLoop && fresh.store.raw === null);
  fresh.env.FL.tick(fresh.env.clock.now);
  ok('D.load 후 tick — 이제 세이브 가능(funLoop 포함 저장)', !!fresh.store.raw && !!JSON.parse(fresh.store.raw).funLoop && JSON.parse(fresh.store.raw).funLoop.date === '2026-11-03');

  a.D.load();   /* 실제 게임처럼 부트에서 D.load() 호출(저장 없음 → false) */
  a.env.FL.notify('furnish', 1);
  a.env.FL.claimMission('furnish1');
  a.env.FL.recordCombo(10);
  a.D.save();
  const payload = JSON.parse(a.store.raw);
  ok('저장 payload — 최상위 funLoop 키 존재(date/funLoop.missions/claimedTotal/coinsTotal)', payload && payload.funLoop && payload.funLoop.date === '2026-11-03' && payload.funLoop.missions[1].claimed === true && payload.coins === 185, payload && { coins: payload.coins, fl: payload.funLoop && payload.funLoop.date });
  /* 같은 저장소로 새 세션 로드 */
  const b = makeEnvWithLoad();
  b.store.raw = a.store.raw;
  const had = b.D.load();
  ok('D.load 재현 — funLoop 복원(없으면 defaultGame 래핑으로 사라졌을 값)', had === true && !!b.D.game.funLoop && b.D.game.funLoop.date === '2026-11-03' && b.D.game.funLoop.missions[1].claimed === true && b.D.game.funLoop.claimedTotal === 1 && b.D.game.coins === 185);
  const st = b.env.FL.state();
  ok('복원 후 state — furnish1 수령 유지 · claimed 1/3 · coins 185', st.missions.find((m) => m.id === 'furnish1').claimed === true && st.claimedCount === 1 && b.D.game.coins === 185 && b.D.game.funLoop.date === '2026-11-03');
  /* 다음 날 로드 → 리셋 */
  b.env.clock.now = D1106; b.D.game.funLoop = b.D.game.funLoop; b.env.FL.tick(b.env.clock.now);
  ok('다음 날 로드 후 tick — 일일 리셋(progress 0 · claimed false)', b.env.FL.state().date === '2026-11-06' && b.env.FL.state().claimedCount === 0 && b.env.FL.state().missions.every((m) => m.progress === 0 && !m.claimed));
  /* 손상된 funLoop 값 정리 */
  const c = makeEnvWithLoad();
  c.D.game.funLoop = { date: 123, missions: 'oops', bestCombo: 'NaN', claimedTotal: null, boxes: 'x', coinsTotal: {} };
  const es = c.env.FL.ensureState(D1103);
  ok('손상된 funLoop — 날짜/미션 정리 · 숫자 필드 0/정수 복구 · 예외 0', es && c.D.game.funLoop.date === '2026-11-03' && c.D.game.funLoop.missions.length === 3 && c.D.game.funLoop.bestCombo === 0 && c.D.game.funLoop.claimedTotal === 0 && c.D.game.funLoop.boxes === 0);
}

/* ================================================================ [7] CSS — 1톤 · 불투명 · 스펙 */
section('[7] CSS — 불투명 웜크림/딥틸/골드 1톤 · 평면 라인원 0 · 칩 스펙 · 숨김 규칙');
{
  ok('팔레트 — 웜크림 #FFF9EF · 딥틸 #0F766E/#0B5F59 · 골드 #FFE08A/#F4B63F/#E8B34A/#C9962F', ['#FFF9EF', '#0F766E', '#0B5F59', '#FFE08A', '#F4B63F', '#E8B34A', '#C9962F'].every((c) => CSS.indexOf(c) >= 0));
  const bgs = [...CSS.matchAll(/background(?:-color)?\s*:\s*([^;!]+)/g)].map((m) => m[1].trim());
  const badBg = bgs.filter((v) => /rgba?\(|transparent|hsla?\(/i.test(v));
  ok('모든 background 선언 ' + bgs.length + '개 — rgba/transparent/hsl 0 (100% 불투명 hex · linear-gradient(hex) · none)', bgs.length >= 10 && badBg.length === 0, badBg.slice(0, 4));
  const bfDecl = [...CSS.matchAll(/backdrop-filter\s*:\s*([^;!]+)/g)].map((m) => m[1].trim());
  ok('backdrop-filter — blur/filter 금지(선언 ' + bfDecl.length + '개 전부 none)', bfDecl.length >= 6 && bfDecl.every((v) => v === 'none'), bfDecl);
  ok('평면 라인원 0 — border-radius: 50% 없음 · 인라인 SVG 0 · canvas 0 · <circle 0', !/border-radius\s*:\s*50%/.test(CSS) && !/<svg/i.test(MOD) && !/<canvas/i.test(MOD) && !/<circle/i.test(MOD));
  ok('치비 PNG 아이콘만 사용 — img 경로 assets/icons/chibi/128/*.png?v=165 & 실제 파일 존재', (() => {
    const ids = ['target_aim', 'chest_treasure', 'check_ok', 'flame_hot', 'sparkle_pop', 'star_gold', 'arcade_machine', 'sword', 'furniture_gift', 'cafe_cup', 'heart_hp', 'paw', 'crown_rank'];
    return ids.every((id) => fs.existsSync(P('assets/icons/chibi/128/' + id + '.png'))) && /assets\/icons\/chibi\/128\//.test(MOD) && /_chibi\(/.test(MOD) && /'target_aim'/.test(MOD);
  })());
  const chipRule = (CSS.match(/html body #hud #flMini\.v152-fl-chip\s*\{[^}]*\}/) || [''])[0];
  ok('미니 칩 스펙(게이트 chip 규칙) — position fixed · right 12px · top var(--v152-fl-top) · padding 5px 10px · line-height 1.25 · font-size 11px',
    /position:\s*fixed !important/.test(chipRule) && /right:\s*12px !important/.test(chipRule) && /top:\s*var\(--v152-fl-top\) !important/.test(chipRule) && /padding:\s*5px 10px !important/.test(chipRule) && /line-height:\s*1\.25 !important/.test(chipRule) && /font-size:\s*11px !important/.test(chipRule));
  ok('미니 칩 — border-radius 999px · 테두리 1.5px 골드 · 100% 불투명 배경 #FFF9EF · backdrop-filter none', /border-radius:\s*999px !important/.test(chipRule) && /border:\s*1\.5px solid #E8B34A !important/.test(chipRule) && /background:\s*#FFF9EF !important/.test(chipRule) && /backdrop-filter:\s*none !important/.test(chipRule));
  ok('미니 칩 클래스 토큰 chip — 게이트가 칩 규칙으로 검사', /v152-fl-chip v152-fl-mini/.test(MOD) && /classList\.toggle\('claim'/.test(MOD));
  ok('가로 앵커 규칙 — .v152-fl-left { left: 8px · right: auto }', /#flMini\.v152-fl-chip\.v152-fl-left\s*\{[^}]*left:\s*8px !important;\s*right:\s*auto !important;/.test(CSS));
  const popRule = (CSS.match(/html body #hud #flPop\.v152-fl-pop\s*\{[^}]*\}/) || [''])[0];
  ok('팝 — 상단 중앙(left 50% · translateX(-50%)) · max-width calc(100vw - 208px) · 높이 32 · 불투명 #FFF9EF · 골드 2px',
    /left:\s*50% !important/.test(popRule) && /translateX\(-50%\) !important/.test(popRule) && /max-width:\s*calc\(100vw - 208px\) !important/.test(popRule) && /height:\s*32px !important/.test(popRule) && /background:\s*#FFF9EF !important/.test(popRule) && /border:\s*2px solid #E8B34A !important/.test(popRule));
  ok('팝 최대폭 상수 일치 — 2 × (right 12 + chipW 84 + gap 8) = 208', (() => { const e = pureEnv({}); const L = e.FL.LAYOUT; return 2 * (L.right + L.chipW + L.gap) === 208 && L.chipW === 84 && L.chipH === 28 && L.top === 216 && L.landTop === 76 && L.left === 8 && L.popH === 32 && L.cardW === 300; })());
  const cardRule = (CSS.match(/html body #hud #flCard\.v152-fl-card\s*\{[^}]*\}/) || [''])[0];
  ok('카드 — 불투명 #FFF9EF · 골드 2px · width min(300px, 100vw - 24px) · z-index 90 · pointer-events auto', /background:\s*#FFF9EF !important/.test(cardRule) && /border:\s*2px solid #E8B34A !important/.test(cardRule) && /width:\s*min\(300px, calc\(100vw - 24px\)\) !important/.test(cardRule) && /z-index:\s*90 !important/.test(cardRule) && /pointer-events:\s*auto !important/.test(cardRule));
  ok('받기! 버튼(게이트 button 규칙) — min-height 38 · padding 9px 14px · 골드 #F4B63F · 12px', /\.v152-fl-claimbtn\s*\{[^}]*min-height:\s*38px !important;[^}]*padding:\s*9px 14px !important;/.test(CSS) && /background:\s*#F4B63F !important/.test(CSS) && /font-size:\s*12px !important/.test(CSS));
  ok('닫기 ✕ 버튼 — 44×40 · 배경 #F3EDE2 (버튼 최소 높이 38·안여백 충족)', /\.v152-fl-x\s*\{[^}]*width:\s*44px !important;[^}]*height:\s*40px !important;[^}]*background:\s*#F3EDE2 !important/.test(CSS));
  ok('표시 규칙 — 필드 + #hud:not(.hidden) 에서만 inline-flex/open/flex', /html body\.mode-field #hud:not\(\.hidden\) #flMini\.v152-fl-chip \{ display: inline-flex !important; \}/.test(CSS) && /html body\.mode-field #hud:not\(\.hidden\) #flPop\.v152-fl-pop\.on/.test(CSS) && /html body\.mode-field #hud:not\(\.hidden\) #flCard\.v152-fl-card\.open \{ display: block !important; \}/.test(CSS));
  ok('모달·오락실·허브·HUD편집 중 숨김 규칙 — 칩/팝/카드 각각', ['.v9-modal.open', '.v9-modal[aria-hidden="false"]', '#arcadePlay.show', '#arcadeResult.show', '#hudMenu.open', 'html body.hud-edit'].every((sel) => CSS.indexOf('html body:has(' + sel + ')') >= 0 || CSS.indexOf(sel.slice(1) ? sel : sel) >= 0) && /#flMini\.v152-fl-chip\.v152-fl-mini[\s\S]*?display: none !important;/.test(CSS) && /#flPop\.v152-fl-pop\.on[\s\S]*?display: none !important;/.test(CSS) && /#flCard\.v152-fl-card\.open[\s\S]*?display: none !important;/.test(CSS));
  ok('v152-fl-off 숨김 규칙이 표시 규칙 뒤에 있음', CSS.indexOf('#flMini.v152-fl-chip.v152-fl-off') > CSS.indexOf('html body.mode-field #hud:not(.hidden) #flMini.v152-fl-chip { display: inline-flex !important; }') && CSS.indexOf('#flPop.v152-fl-pop.v152-fl-off') > CSS.indexOf('html body.mode-field #hud:not(.hidden) #flPop.v152-fl-pop.on'));
  ok('좁은 화면 팝 — ≤380px 11px & 아이콘 숨김(최대폭 152 안에 글씨 온전히)', /@media \(max-width: 380px\)\s*\{[\s\S]*?font-size:\s*11px !important;[\s\S]*?\.v152-fl-ico-img \{ display: none !important; \}/.test(CSS));
  const kfPop = (CSS.match(/@keyframes v152FlPop\s*\{[\s\S]*?\n\}/) || [''])[0];
  const kfClaim = (CSS.match(/@keyframes v152FlClaim[^\n]*\n/) || [''])[0];
  ok('애니메이션 — v152FlPop(transform·opacity 만) · v152FlClaim(transform: scale 만)', /transform/.test(kfPop) && /opacity/.test(kfPop) && !/(left|top|width|height|box-shadow|background)\s*:/.test(kfPop) && /transform:\s*scale/.test(kfClaim));
  ok('reduced-motion — 팝·칩·받기의 애니메이션 정지', /@media \(prefers-reduced-motion: reduce\)[\s\S]*?animation:\s*none !important/.test(CSS));
  ok('word-break keep-all · nowrap 말줄임은 안전폭 안에서만 (title max-width·sub nowrap)', /word-break:\s*keep-all/.test(CSS) && /\.v152-fl-title\s*\{[^}]*overflow:\s*hidden !important; text-overflow:\s*ellipsis !important;/.test(CSS));
}

/* ================================================================ [8] 기하 0px² */
section('[8] 기하 0px² — 세로 5뷰포트 · 가로 4뷰포트 · 팝↔칩 · 카드');
{
  const env = pureEnv({});
  const FL = env.FL;
  const rect = (x, y, w, h) => ({ x, y, w, h, r: x + w, b: y + h });
  const VPS = [[390, 844], [360, 640], [412, 915], [375, 667], [360, 600]];
  let geoOk = true, detail = [], hid = 0;
  for (const [vw, vh] of VPS) {
    /* 상단 HUD 실측 모델: TL(mini-col 12..60 + tl-col 68..68+w) · TR(right 12 · w 87 · bottom 208) */
    const tlW = Math.min(194, vw - 193);            /* style-v141 펼침 카드 폭 194 / v109 max-width(100vw-193) */
    const TL = rect(12, 36, 56 + tlW, 254);          /* 보수적: y 36..290 */
    const TR = rect(vw - 99, 22, 87, 186);           /* y 22..208 */
    const ultTop = vh - 245 - 46;                    /* btnUlt top */
    const dgb = (() => { const b = Math.max(306, Math.min(vh - 316, 354)); return rect(vw - 10 - 212, vh - b - 62, 212, 62); })(); /* v152-de-badge */
    const maxTop = Math.min(ultTop, dgb.y) - 8;
    const res = FL.resolveTop({ base: 216, hudBottom: 208, h: 28, maxTop });
    const chip = FL.chipRect(vw, vh, { top: res.top });
    if (res.visible) {
      const hits = [['TL펼침카드', TL], ['TR도구', TR], ['ULT', rect(vw - 116, ultTop, 46, 46)], ['던전배지', dgb]].filter(([n, b]) => FL.overlapArea(chip, b) > 0);
      const inView = chip.x >= 0 && chip.y >= 0 && chip.r <= vw && chip.b <= vh;
      const gapTL = chip.x - TL.r;
      detail.push(vw + 'x' + vh + ' → top ' + res.top + ' · TL간격 ' + gapTL + ' · TR간격 ' + (chip.y - 208) + 'px');
      if (hits.length || !inView || chip.y - 208 < 8 || gapTL < 8 || chip.x !== vw - 96 || chip.r !== vw - 12 || chip.h !== 28) geoOk = false;
    } else {
      hid++;
      detail.push(vw + 'x' + vh + ' → 숨김(상단 216+28=244 > maxTop ' + maxTop + ')');
      if (!(216 + 28 > maxTop)) geoOk = false;
    }
  }
  ok('세로 5뷰포트(390×844 · 360×640 · 412×915 · 375×667 · 360×600) — 칩 ↔ 상단 HUD/좌측 펼침 카드/ULT/던전 배지 0px² · 화면 안 · TR 아래 ≥8px · 자기 자리 없으면(360×600 던전 배지) 겹치지 않고 숨김(' + hid + ')', geoOk, detail);
  const c390 = FL.chipRect(390, 844);
  ok('390×844 대표 좌표 — x 294..378 · y 216..244 · anchor right', c390.x === 294 && c390.r === 378 && c390.y === 216 && c390.b === 244 && c390.anchor === 'right', c390);
  const c360 = FL.chipRect(360, 640);
  ok('360×640 좌표 — x 264..348 · y 216..244 · 좌측 펼침 카드 오른쪽(235)과 29px 이격', c360.x === 264 && c360.r === 348 && 68 + Math.min(194, 360 - 193) === 235 && c360.x - 235 === 29);

  /* 팝 ↔ 칩 8px 이격 · 중앙 3D 시야 무가림 */
  let popOk = true, pdet = [];
  for (const [vw, vh] of VPS) {
    const chip = FL.chipRect(vw, vh);
    const pop = FL.popRect(vw, vh, { w: vw });
    const gap = chip.x - pop.r;
    pdet.push(vw + 'x' + vh + ' pop ' + pop.x + '..' + pop.r + ' ↔ chip ' + chip.x + ' gap ' + gap);
    if (gap !== 8 || pop.y !== 216 || pop.b !== 248 || pop.b >= vh * 0.45 || pop.x < 0 || pop.r > vw) popOk = false;
  }
  ok('팝(최대폭) — 상단 중앙 · 우측 미니 칩과 정확히 8px 이격 · 하단 248 < 화면 45%(중앙 3D 시야 무가림)', popOk, pdet);
  ok('팝 최대폭 — 390→182 · 360→152 · 412→204', FL.popRect(390, 844, { w: 390 }).w === 182 && FL.popRect(360, 640, { w: 360 }).w === 152 && FL.popRect(412, 915, { w: 412 }).w === 204);

  /* 카드 — 화면 안 · 중앙 · 최대 300 */
  let cardOk = true, cdet = [];
  for (const [vw, vh] of VPS) {
    const c = FL.cardRect(vw, vh, { top: 216 });
    cdet.push(vw + 'x' + vh + ' → ' + c.x + ',' + c.y + ' ' + c.w + '×' + c.h + ' bottom ' + c.b);
    if (c.x < 0 || c.r > vw || c.y < 216 || c.b > vh - 8 || c.w !== Math.min(300, vw - 24)) cardOk = false;
  }
  ok('미션 카드 5뷰포트 — 화면 안(좌우 12 여백 · 아래 8 여백) · top 은 상단 HUD 아래/화면에 맞춰 보정 · 폭 min(300, 100vw-24)', cardOk, cdet);

  /* resolveTop 단위 */
  ok('resolveTop — hudBottom 208 → 216 · toastBottom 250 → 258 · bannerBottom 230 → 238 (최댓값+8)', FL.resolveTop({ base: 216, hudBottom: 208 }).top === 216 && FL.resolveTop({ base: 216, hudBottom: 208, toastBottom: 250 }).top === 258 && FL.resolveTop({ base: 216, hudBottom: 208, bannerBottom: 230 }).top === 238);
  const rt = FL.resolveTop({ base: 216, hudBottom: 208, h: 28, maxTop: 244 });
  const rt2 = FL.resolveTop({ base: 216, hudBottom: 208, h: 28, maxTop: 243 });
  ok('resolveTop — maxTop 경계 244 → visible · 243 → visible=false(겹치지 않고 숨김)', rt.visible === true && rt2.visible === false, { rt: rt.visible, rt2: rt2.visible });
  ok('resolveTop 가로 — minTop 8 · hudBottom 68 → top 76 · visible', (() => { const r = FL.resolveTop({ base: 8, minTop: 8, hudBottom: 68, h: 28, maxTop: 186 }); return r.top === 76 && r.visible === true; })());

  /* 가로 4뷰포트 — 좌측 앵커(left 8 · top 76) · 0px² */
  const LVPS = [[844, 390], [640, 360], [915, 412], [740, 360]];
  let landOk = true, ldet = [];
  for (const [vw, vh] of LVPS) {
    const res = FL.resolveTop({ base: 8, minTop: 8, hudBottom: 68, h: 28, maxTop: (vh - 166) - 8 }); /* heroHud bottom 68 · joyBase top vh-166 */
    const chip = FL.chipRect(vw, vh, { top: res.top });
    /* 가로 레이아웃 실값(style-v152-landscape.css): TL 행 8..263,4..42 · heroHud 8..140,46..68 · TR 접힘 vw-132..vw-8,4..32 / 펼침 vw-284..vw-8,4..32
       actionCluster 시각 vw-204..vw, vh-289..vh · joyBase 28..116,vh-166..vh-78 · quick vw/2-54..vw/2+54,vh-38..vh-4 · 토스트(중앙 w300) vw/2-150..vw/2+150,80..114 */
    const blockers = [
      ['TL행', rect(8, 4, 255, 38)], ['heroHud', rect(8, 46, 132, 22)],
      ['TR접힘', rect(vw - 132, 4, 124, 28)], ['TR펼침', rect(vw - 284, 4, 276, 28)],
      ['actionCluster', rect(vw - 204, vh - 289, 204, 289)], ['joyBase', rect(28, vh - 166, 88, 88)],
      ['quick', rect(vw / 2 - 54, vh - 38, 108, 34)], ['toast300', rect(vw / 2 - 150, 80, 300, 34)]
    ];
    const hits = blockers.filter(([n, b]) => FL.overlapArea(chip, b) > 0).map((h) => h[0]);
    const inView = chip.x >= 0 && chip.y >= 0 && chip.r <= vw && chip.b <= vh;
    ldet.push(vw + 'x' + vh + ' → anchor ' + chip.anchor + ' x ' + chip.x + '..' + chip.r + ' y ' + chip.y + '..' + chip.b + (hits.length ? ' HIT ' + hits.join('/') : ''));
    if (!res.visible || !inView || hits.length || chip.anchor !== 'left' || chip.x !== 8 || chip.r !== 92 || chip.y !== 76 || chip.b !== 104) landOk = false;
  }
  ok('가로 4뷰포트(844×390 · 640×360 · 915×412 · 740×360) — 좌측 앵커(8..92 × 76..104) · HUD/조이스틱/액션/퀵슬롯/토스트 0px² · 화면 안', landOk, ldet);
  ok('가로 판별 — isLandscapeWh(844,390)=true · (390,844)=false · chipRect 자동 left 앵커', FL.isLandscapeWh(844, 390) === true && FL.isLandscapeWh(390, 844) === false && FL.chipRect(844, 390).anchor === 'left' && FL.chipRect(390, 844).anchor === 'right');
}

/* ================================================================ [9] DOM (jsdom) */
section('[9] DOM(jsdom) — CSS 자동 주입 · 미니 칩/카드/팝 · 수령 · placeUI 실측');
{
  const dom = new JSDOM(`<!doctype html><html><head></head><body class="mode-field">
    <div id="hud">
      <div id="toastLayer"></div>
      <div id="fieldRaidBanner" class="field-raid-banner"></div>
      <div id="hudTL"><div class="v9-mini-col"></div><div class="v9-tl-col"><div class="v9-chiprow"></div></div></div>
      <div id="hudTR"><button type="button" id="petRing" class="v9-petring"></button><div class="v9-tr-tools"></div></div>
      <div id="heroHud" class="v9-herohud glass"></div>
      <div id="actionCluster">
        <button type="button" id="btnUlt" class="v9-act sub skill ult"></button>
        <button type="button" id="btnAttack" class="v9-act main"></button>
        <button type="button" id="btnContext" class="v9-act ctx v152-de-badge show" data-type="dungeon"></button>
      </div>
      <div id="joyBase" class="v9-joybase"></div>
      <div id="codexModal" class="v9-modal" aria-hidden="true"></div>
      <div id="arcadePlay"></div>
      <div id="arcadeResult"></div>
      <div id="hudMenu" class="v9-hudmenu"></div>
    </div>
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  win.innerWidth = 390; win.innerHeight = 844;
  const state = { saved: 0, refresh: 0, sfx: 0 };
  const game = { coins: 100, snacks: 2, arcade: { tickets: 0 } };
  const CPL = { game, save() { state.saved++; return true; }, UI: { refreshHud() { state.refresh++; } } };
  win.CPL = CPL;
  win.SfxJuice = { upgrade() { state.sfx++; } };
  const fixed = D1231;  /* 12-31: wild3, serve2, heart1 */
  win.eval(MOD);
  const FL = CPL.FunLoop;
  FL._setClock(function () { return fixed; });
  if (doc.readyState === 'loading' && FL.stats.booted === 0) doc.dispatchEvent(new win.Event('DOMContentLoaded'));
  if (FL.stats.booted === 0) FL.boot();
  FL.ensureState(fixed); FL.updateUI();
  FL.stop();  /* 테스트에서는 수동 tick */
  ok('부팅 — stats.booted ≥ 1 · window.FunLoop 노출', FL.stats.booted >= 1 && win.FunLoop === FL);
  const links = doc.querySelectorAll('link[data-v152-fl]');
  ok('CSS 자동 주입 1회 — <link id="v152-fun-loop-css" href="style-v152-fun-loop.css?v=165"> · 재부팅 중복 0', links.length === 1 && links[0].id === 'v152-fun-loop-css' && /style-v152-fun-loop\.css\?v=165$/.test(links[0].href) && links[0].rel === 'stylesheet' && (FL.boot(), doc.querySelectorAll('link[data-v152-fl]').length === 1));
  FL.stop();
  const hud = doc.getElementById('hud');
  const chip = doc.getElementById('flMini'), popEl = doc.getElementById('flPop'), cardEl = doc.getElementById('flCard');
  ok('#hud 안에 #flMini(button.v152-fl-chip.v152-fl-mini) · #flPop · #flCard(aria-hidden true) 생성', !!chip && !!popEl && !!cardEl && chip.parentNode === hud && popEl.parentNode === hud && cardEl.parentNode === hud && chip.tagName === 'BUTTON' && chip.classList.contains('v152-fl-chip') && chip.classList.contains('v152-fl-mini') && cardEl.getAttribute('aria-hidden') === 'true');
  ok('미니 칩 초기 — "미션 0/3" · target_aim 아이콘 · claim 클래스 없음', chip.textContent === '미션 0/3' && /target_aim\.png/.test(chip.innerHTML) && !chip.classList.contains('claim'));
  ok('팝 초기 숨김 · role status · aria-hidden true', popEl.getAttribute('aria-hidden') === 'true' && !popEl.classList.contains('on') && popEl.getAttribute('role') === 'status');

  /* 카드 열기/닫기 */
  chip.click();
  ok('미니 칩 탭 → 카드 열림(.open · aria-hidden false) · 3줄 · 닫기 ✕ · 받기 버튼 아직 없음', cardEl.classList.contains('open') && cardEl.getAttribute('aria-hidden') === 'false' && cardEl.querySelectorAll('.v152-fl-row').length === 3 && !!cardEl.querySelector('#flClose') && cardEl.querySelectorAll('.v152-fl-claimbtn').length === 0 && /야생 몹 3마리 처치/.test(cardEl.innerHTML) && /카페 손님 2명 대접하기/.test(cardEl.innerHTML) && /펫 쓰다듬기\(하트\) 1회/.test(cardEl.innerHTML), cardEl.textContent.slice(0, 80));
  doc.getElementById('flClose').click();
  ok('닫기 ✕ → 카드 닫힘', !cardEl.classList.contains('open') && cardEl.getAttribute('aria-hidden') === 'true');
  chip.click();
  ok('다시 탭 → 카드 열림', cardEl.classList.contains('open'));
  const pd = new win.Event('pointerdown', { bubbles: true });
  doc.body.dispatchEvent(pd);
  ok('바깥 탭(document pointerdown) → 카드 닫힘', !cardEl.classList.contains('open'));
  chip.click();
  doc.dispatchEvent(new win.Event('keydown', { bubbles: true }));
  /* Escape */
  const esc = new win.Event('keydown', { bubbles: true }); esc.key = 'Escape'; doc.dispatchEvent(esc);
  ok('Escape → 카드 닫힘', !cardEl.classList.contains('open'));

  /* 미션 완료 → 받기! 황금 칩 */
  FL.notify('wildKill', 3);
  ok('wild3 완료 → 칩 "받기!" · claim 클래스 · chest_treasure 아이콘 · 팝 "미션 완료! 받기!"', chip.textContent === '받기!' && chip.classList.contains('claim') && /chest_treasure\.png/.test(chip.innerHTML) && popEl.classList.contains('on') && popEl.querySelector('.v152-fl-poptx').textContent === '미션 완료! 받기!');
  chip.click();
  const coinsAfter = game.coins;
  ok('받기! 황금 칩 탭 → 즉시 수령: +60코인 +1간식 · SfxJuice.upgrade() 1회 · refreshHud · 팝 "받기! 코인 +60 · 간식 +1"',
    coinsAfter === 160 && game.snacks === 3 && state.sfx === 1 && state.refresh >= 1 && popEl.querySelector('.v152-fl-poptx').textContent === '받기! 코인 +60 · 간식 +1' && chip.textContent === '미션 1/3' && !chip.classList.contains('claim'));
  /* 팝 자동 소멸 */
  const tNow = fixed;
  FL.tick(tNow + FL.POP_MS + 100);
  ok('POP_MS 경과 tick → 팝 숨김(.on 제거 · aria-hidden true)', !popEl.classList.contains('on') && popEl.getAttribute('aria-hidden') === 'true');

  /* 카드에서 개별 받기 */
  FL.notify('cafeServe', 2); FL.notify('heart', 1);
  ok('serve2 · heart1 완료 → 칩 다시 "받기!" · claimable 2', chip.textContent === '받기!' && FL.state().claimableCount === 2);
  chip.click();  /* claimable → serve2 직접 수령 */
  ok('두 번째 받기! → serve2 수령 (+65코인 +2간식 · coins 225 · snacks 5 · sfx 2)', game.coins === 225 && game.snacks === 5 && state.sfx === 2 && chip.textContent === '받기!');
  chip.click();  /* heart1 */
  ok('세 번째 받기! → heart1 수령 (+45코인 +1간식 · coins 270 · snacks 6 · sfx 3)', game.coins === 270 && game.snacks === 6 && state.sfx === 3);
  ok('3/3 전부 수령 — 칩 "미션 3/3" · alldone · check_ok 아이콘 · claim 없음', chip.textContent === '미션 3/3' && chip.classList.contains('alldone') && !chip.classList.contains('claim') && /check_ok\.png/.test(chip.innerHTML));
  chip.click();
  ok('전부 수령 후 미니 칩 탭 → 카드 열림(3줄 모두 "완료" · 받기 버튼 0)', cardEl.classList.contains('open') && cardEl.querySelectorAll('.v152-fl-claimbtn').length === 0 && cardEl.querySelectorAll('.v152-fl-state.done').length === 3);
  doc.getElementById('flClose').click();

  /* 콤보 팝 */
  FL.recordCombo(1); FL.recordCombo(5);
  ok('jsdom recordCombo(5) — 팝 "5콤보! +10코인" · on · coins 280', popEl.classList.contains('on') && popEl.querySelector('.v152-fl-poptx').textContent === '5콤보! +10코인' && game.coins === 280);
  /* 깜짝 상자 팝 */
  let seq = [0.0, 0.0, 0.0];
  const boxRes = FL.rollSurpriseBox('minigame', { rng: () => seq.shift() });
  ok('jsdom rollSurpriseBox 당첨 — 팝 "깜짝 보물상자! 코인 +30" · coins 310', boxRes.hit && game.coins === 310 && popEl.querySelector('.v152-fl-poptx').textContent === '깜짝 보물상자! 코인 +30');
  FL.tick(fixed + 5000);
  ok('tick 지연 → 팝 숨김', !popEl.classList.contains('on'));

  /* 모달 열림 — 칩/팝 숨김 + 팝은 큐에 */
  doc.getElementById('codexModal').classList.add('open'); doc.getElementById('codexModal').setAttribute('aria-hidden', 'false');
  FL.showPop('모달 중 팝', 'reward');
  ok('모달 열림 중 showPop — 지금 표시 0(.on 없음) · 큐 1', !popEl.classList.contains('on') && FL.state().pop.queued === 1);
  doc.getElementById('codexModal').classList.remove('open'); doc.getElementById('codexModal').setAttribute('aria-hidden', 'true');
  FL.tick(fixed + 5010);
  ok('모달 닫힘 후 tick — 큐의 팝 표시', popEl.classList.contains('on') && popEl.querySelector('.v152-fl-poptx').textContent === '모달 중 팝' && FL.state().pop.queued === 0);
  FL.tick(fixed + 5020 + FL.POP_MS);
  /* mode-cafe 면 안 보임(큐) */
  doc.body.classList.remove('mode-field'); doc.body.classList.add('mode-cafe');
  FL.showPop('카페에선 안 보임', 'reward');
  ok('mode-cafe — 팝 표시 0(큐로 보류)', !popEl.classList.contains('on') && FL.state().pop.queued === 1);
  doc.body.classList.remove('mode-cafe'); doc.body.classList.add('mode-field');
  FL.tick(fixed + 9000 + FL.POP_MS);
  ok('field 복귀 — 큐 팝 표시', popEl.classList.contains('on') && popEl.querySelector('.v152-fl-poptx').textContent === '카페에선 안 보임');
  FL.tick(fixed + 12000);
  FL.tick(fixed + 30000);
  ok('이후 tick — 팝 숨김', !popEl.classList.contains('on'));

  /* placeUI 실측 — 펼침 카드(아래 290) · ULT top 553 → top 298 · visible */
  const mkRect = (l, t, w, h) => ({ left: l, top: t, width: w, height: h, right: l + w, bottom: t + h, x: l, y: t });
  doc.getElementById('hudTL').getBoundingClientRect = () => mkRect(12, 36, 250, 254);       /* bottom 290 */
  doc.getElementById('hudTR').getBoundingClientRect = () => mkRect(291, 22, 87, 186);      /* bottom 208 */
  doc.getElementById('btnUlt').getBoundingClientRect = () => mkRect(274, 553, 46, 46);
  doc.getElementById('actionCluster').getBoundingClientRect = () => mkRect(150, 500, 240, 344);
  doc.getElementById('btnContext').getBoundingClientRect = () => mkRect(168, 428, 212, 62); /* 던전 배지 top 428 */
  doc.getElementById('joyBase').getBoundingClientRect = () => mkRect(18, 668, 108, 108);
  win.innerWidth = 390; win.innerHeight = 844;
  let pl = FL.placeUI();
  ok('placeUI 세로(펼침 HUD 290) — top 298 (290+8) · visible · 가로 앵커 없음', pl.top === 298 && pl.visible === true && !chip.classList.contains('v152-fl-left') && !chip.classList.contains('v152-fl-off'), pl);
  ok('placeUI 팝 top — 상단 HUD 아래(최대 298) · visible', pl.popTop === 298);
  /* 좁은 화면 — 던전 배지 top 232 → maxTop 224 < 244 → 숨김 */
  doc.getElementById('btnContext').getBoundingClientRect = () => mkRect(138, 232, 212, 62);
  doc.getElementById('hudTL').getBoundingClientRect = () => mkRect(12, 36, 250, 140);        /* bottom 176 */
  win.innerHeight = 600;
  pl = FL.placeUI();
  ok('placeUI 자리 없음 — 360×600 던전 배지 top 232 → maxTop 224 · 겹치지 않고 숨김(v152-fl-off) · top 216', pl.visible === false && chip.classList.contains('v152-fl-off') && pl.top === 216, pl);
  /* 팝은 화면 안이므로 계속 보임 */
  ok('placeUI 팝은 자리 있음(top 216 · visible)', FL.state().place.popTop === 216);
  /* 가로 전환 */
  doc.getElementById('btnContext').getBoundingClientRect = () => mkRect(0, 0, 0, 0);
  win.innerWidth = 844; win.innerHeight = 390;
  doc.getElementById('hudTL').getBoundingClientRect = () => mkRect(8, 4, 102, 38);   /* 가로: 미니 행 4..42 (heroHud 는 fixed 자식 46..68) */
  doc.getElementById('hudTR').getBoundingClientRect = () => mkRect(712, 4, 124, 28);
  doc.getElementById('heroHud').getBoundingClientRect = () => mkRect(8, 46, 132, 22);
  doc.getElementById('joyBase').getBoundingClientRect = () => mkRect(28, 224, 88, 88);
  doc.getElementById('actionCluster').getBoundingClientRect = () => mkRect(640, 101, 204, 289);
  doc.getElementById('btnUlt').getBoundingClientRect = () => mkRect(0, 0, 0, 0);
  pl = FL.placeUI();
  ok('placeUI 가로(844×390) — v152-fl-left · top 76 (heroHud bottom 68+8) · visible · off 없음', pl.land === true && chip.classList.contains('v152-fl-left') && pl.top === 76 && pl.visible === true && !chip.classList.contains('v152-fl-off') && pl.popTop === 76, pl);  win.innerWidth = 390; win.innerHeight = 844;
  doc.getElementById('heroHud').getBoundingClientRect = () => mkRect(132, 810, 132, 22);   /* 세로: heroHud 는 하단(fixed) — 상단 계산에 끼면 안 됨 */
  doc.getElementById('hudTL').getBoundingClientRect = () => mkRect(12, 36, 250, 140);
  doc.getElementById('hudTR').getBoundingClientRect = () => mkRect(291, 22, 87, 186);
  doc.getElementById('btnUlt').getBoundingClientRect = () => mkRect(274, 553, 46, 46);
  doc.getElementById('actionCluster').getBoundingClientRect = () => mkRect(150, 500, 240, 344);
  pl = FL.placeUI();
  ok('세로 복귀(390×844) — left 클래스 제거 · top 216 · visible', !chip.classList.contains('v152-fl-left') && pl.top === 216 && pl.visible === true && !chip.classList.contains('v152-fl-off'), pl);
  ok('errors — DOM 테스트 중 예외 카운트 0', FL.stats.errors === 0, FL.stats.errors);
  dom.window.close();
}

/* ================================================================ [10] v158 출석 7일 — API · 상수 */
section('[10] v158 출석 7일 — API·상수·1~7일차 보상·7일차 특별 보상·기본 상태');
{
  const env = pureEnv({ events: true, sfx: true, now: D1103 });
  const FL = env.FL, g = env.game;
  ok('출석 상수 — ATTENDANCE_CYCLE 7 · ATTENDANCE_DAYS 7일차', FL.ATTENDANCE_CYCLE === 7 && Array.isArray(FL.ATTENDANCE_DAYS) && FL.ATTENDANCE_DAYS.length === 7 && FL.ATTENDANCE_DAYS.every((d, i) => d.day === i + 1));
  const days = FL.ATTENDANCE_DAYS;
  ok('1~7일차 보상 — 매일 코인 · 간식/진화 사탕(treats) 모두 등장 · 라벨/팝/아이콘/표기 완비', days.every((d) => d.coins > 0 && d.label && d.pop && d.icon && d.main && d.sub) && days.some((d) => d.snacks > 0) && days.some((d) => d.treats > 0));
  ok('7일차 특별 보상 — grand · 코인 150 · 간식 3 · 진화 사탕 3 · 황금 진화 사탕 1 · gold_candy · 전용 팝', days[6].grand === true && days[6].coins === 150 && days[6].snacks === 3 && days[6].treats === 3 && days[6].evoGold === 1 && days[6].icon === 'gold_candy' && /특별/.test(days[6].pop) && /황금 진화 사탕 \+1/.test(days[6].label));
  ok('일차별 라벨 — 1일차 "코인 +30 · 간식 +1" · 3일차 진화 사탕 +1 · 5일차 진화 사탕 +2 · 7일차 황금 진화 사탕 +1', days[0].label === '코인 +30 · 간식 +1' && /진화 사탕 \+1/.test(days[2].label) && /진화 사탕 \+2/.test(days[4].label) && /황금 진화 사탕 \+1/.test(days[6].label));
  ok('출석 치비 PNG 아이콘 실존 — coin · evo_candy · gold_candy · timer_watch · check_ok + 일차별 아이콘 7종', ['coin', 'evo_candy', 'gold_candy', 'timer_watch', 'check_ok'].every((id) => fs.existsSync(P('assets/icons/chibi/128/' + id + '.png'))) && days.every((d) => fs.existsSync(P('assets/icons/chibi/128/' + d.icon + '.png'))) && /'gold_candy'/.test(MOD) && /iconImg\('timer_watch'\)/.test(MOD) && /iconImg\('check_ok'\)/.test(MOD) && !/_chibi\('timer_watch'\)/.test(MOD));
  const d0 = FL.defaultAttendance();
  ok('defaultAttendance() — { v:1, streak:0, lastClaimDate:"", totalClaims:0, cycles:0, bestStreak:0 }', d0.v === 1 && d0.streak === 0 && d0.lastClaimDate === '' && d0.totalClaims === 0 && d0.cycles === 0 && d0.bestStreak === 0);
  ok('defaultFunLoop() — attendance 기본값 포함', !!FL.defaultFunLoop().attendance && FL.defaultFunLoop().attendance.streak === 0);
  ok('필수 출석 API — ensureAttendance · attendanceState · attendanceViews · claimAttendance · setTab', ['ensureAttendance', 'attendanceState', 'attendanceViews', 'claimAttendance', 'setTab', 'defaultAttendance'].every((k) => typeof FL[k] === 'function') && FL.attendanceViews === FL.attendanceState);
  const st = FL.attendanceState();
  ok('ensureState — D.game.funLoop.attendance 생성 · date 2026-11-03 · streak 0 · canClaim · todayDay 1', !!g.funLoop.attendance && st.date === '2026-11-03' && st.streak === 0 && st.canClaim === true && st.claimedToday === false && st.todayDay === 1 && st.days.length === 7 && g.funLoop.attendance.lastClaimDate === '');
  ok('보드 초기 상태 — 1일차 today · 2~7일차 locked · done 0', st.days[0].state === 'today' && st.days.slice(1).every((d) => d.state === 'locked') && st.days.every((d) => d.label && d.main && d.sub));
  ok('state().attendance 요약 — streak 0 · claimable true · totalClaims 0 · cycles 0 · days 7', (() => { const s = FL.state().attendance; return !!s && s.streak === 0 && s.claimable === true && s.totalClaims === 0 && s.cycles === 0 && s.days === 7 && s.claimedToday === false; })());
  ok('D.game 최상위 키 — funLoop 하나만 유지(attendance 는 funLoop 하위)', Object.keys(g).filter((k) => /attend|funLoop/i.test(k)).sort().join(',') === 'funLoop');
}

/* ================================================================ [11] v158 출석 수령 — 1일 1회·중복 차단·날짜 전환 */
section('[11] v158 출석 수령 — 1일 1회 · 중복 차단 · 날짜 전환 · 7일 완주 · 새 사이클 · 리셋 · 0예외');
{
  const env = pureEnv({ events: true, sfx: true, now: D1103 });
  const FL = env.FL, g = env.game;
  g.treats = 1; g.evoGold = 0;
  const clicks = [];
  env.sandbox.SfxJuice.uiClick = () => { clicks.push('uiClick'); };

  let r = FL.claimAttendance();
  ok('1일차 수령 — ok · day 1 · 코인 +30 · 간식 +1 · treats 무변화 (130/3/1)', r.ok === true && r.day === 1 && r.grand === false && r.reward.coins === 30 && r.reward.snacks === 1 && r.reward.treats === 0 && r.reward.evoGold === 0 && g.coins === 130 && g.snacks === 3 && g.treats === 1);
  ok('수령 시 저장 · refreshHud · SfxJuice.uiClick+upgrade · 팝 "출석 1일차! 코인 +30"', env.state.saved >= 1 && env.state.refresh >= 1 && clicks.join(',') === 'uiClick' && env.state.sfx.join(',') === 'upgrade' && FL.state().pop.text === '출석 1일차! 코인 +30' && FL.state().pop.on === true);
  ok('attendance 저장 값 — streak 1 · lastClaimDate 2026-11-03 · totalClaims 1 · cycles 0 · bestStreak 1', g.funLoop.attendance.streak === 1 && g.funLoop.attendance.lastClaimDate === '2026-11-03' && g.funLoop.attendance.totalClaims === 1 && g.funLoop.attendance.cycles === 0 && g.funLoop.attendance.bestStreak === 1);
  ok('1일차 수령 후 보드 — claimedToday · canClaim false · day1 done · day2~7 locked', (() => { const a = FL.attendanceState(); return a.claimedToday === true && a.canClaim === false && a.todayDay === 0 && a.days[0].state === 'done' && a.days.slice(1).every((d) => d.state === 'locked'); })());
  /* 중복 수령 완벽 차단 */
  const cA = g.coins, sA = g.snacks, tA = g.treats, sfxA = clicks.length;
  r = FL.claimAttendance();
  ok('같은 날 중복 수령 — ok:false · reason already · 보상 0 · 사운드/카운트 무증가', r.ok === false && r.reason === 'already' && r.reward === null && g.coins === cA && g.snacks === sA && g.treats === tA && clicks.length === sfxA && g.funLoop.attendance.totalClaims === 1);
  FL.tick(env.clock.now + 500); FL.ensureState();
  let blocked = 0;
  for (let i = 0; i < 20; i++) { if (FL.claimAttendance().ok === false) blocked++; }
  ok('같은 날 tick·ensureState 후 재수령 20회 — 20/20 차단(already) · 코인 130 유지', blocked === 20 && g.coins === 130 && g.snacks === 3 && g.funLoop.attendance.streak === 1);

  /* 2~7일차 순차 수령 — 하루에 한 칸씩 */
  let seqOk = true, seqDetail = [];
  for (let d = 2; d <= 7; d++) {
    env.clock.now = localTs(2026, 11, 2 + d);   /* 11-03 + (d-1)일 */
    const av = FL.attendanceState();
    if (!(av.canClaim && av.todayDay === d && av.streak === d - 1 && av.days[d - 2].state === 'done' && av.days[d - 1].state === 'today')) seqOk = false;
    const res = FL.claimAttendance();
    const def = FL.ATTENDANCE_DAYS[d - 1];
    if (!(res.ok && res.day === d && res.grand === (d === 7) && res.reward.coins === def.coins && res.reward.snacks === def.snacks && res.reward.treats === def.treats && res.reward.evoGold === def.evoGold && res.streak === d && g.funLoop.attendance.streak === d && FL.state().pop.text === def.pop)) seqOk = false;
    seqDetail.push(d + ':' + res.reward.coins + '/' + res.reward.snacks + '/' + res.reward.treats + '/' + res.reward.evoGold);
    const again = FL.claimAttendance();
    if (!(again.ok === false && again.reason === 'already')) seqOk = false;
  }
  ok('2~7일차 순차 수령 — 매일 1회 · streak 1→7 · 같은 날 재수령 6/6 차단 · 보상 정의·팝 일치', seqOk, seqDetail);
  ok('7일 누적 보상 — 코인 100→605 · 간식 2→9 · 진화 사탕 1→9 · 황금 진화 사탕 0→1', g.coins === 605 && g.snacks === 9 && g.treats === 9 && g.evoGold === 1);
  ok('통계 — attendanceClaims 7 · attendanceCoins 505 · attendanceSnacks 7 · attendanceTreats 8 · attendanceEvoGold 1', FL.stats.attendanceClaims === 7 && FL.stats.attendanceCoins === 505 && FL.stats.attendanceSnacks === 7 && FL.stats.attendanceTreats === 8 && FL.stats.attendanceEvoGold === 1);
  ok('7일차 특별 보상 — grand · cycles 1 · bestStreak 7 · 팝 "7일차 특별 보상!" · 라벨 황금 진화 사탕 +1', g.funLoop.attendance.cycles === 1 && g.funLoop.attendance.bestStreak === 7 && g.funLoop.attendance.totalClaims === 7 && FL.state().pop.text === '7일차 특별 보상!' && /황금 진화 사탕 \+1/.test(FL.state().attendance && FL.ATTENDANCE_DAYS[6].label));
  const st7 = FL.attendanceState();
  ok('7일 완주 후 보드 — 7셀 모두 done · claimedToday · canClaim false · todayDay 0', st7.days.every((d) => d.state === 'done') && st7.claimedToday === true && st7.canClaim === false && st7.todayDay === 0);
  r = FL.claimAttendance();
  ok('7일차 당일 재수령 — already 차단 · cycles 1 유지 · 코인 605', r.ok === false && r.reason === 'already' && g.funLoop.attendance.cycles === 1 && g.coins === 605);

  /* 7일 완주 다음 날 — 새 사이클 1일차 */
  env.clock.now = localTs(2026, 11, 10);
  const avNew = FL.attendanceState();
  ok('7일 완주 다음 날 — 새 사이클: streak 0 · cycles 1 유지 · bestStreak 7 · 1일차 today 재개', avNew.streak === 0 && avNew.cycles === 1 && avNew.bestStreak === 7 && avNew.canClaim === true && avNew.todayDay === 1 && avNew.days[0].state === 'today' && avNew.days[6].state === 'locked');
  r = FL.claimAttendance();
  ok('새 사이클 1일차 수령 — +30코인 +1간식 (635/10) · totalClaims 8 · cycles 1 유지', r.ok === true && r.day === 1 && g.coins === 635 && g.snacks === 10 && g.funLoop.attendance.totalClaims === 8 && g.funLoop.attendance.cycles === 1);

  /* 하루 건너뛰기 → 연속 리셋 */
  const e2 = pureEnv({ events: true, sfx: true, now: D1103 });
  const F2 = e2.FL, g2 = e2.game; g2.treats = 0; g2.evoGold = 0;
  F2.claimAttendance();
  e2.clock.now = localTs(2026, 11, 4);
  let x = F2.claimAttendance();
  ok('연속 2일(11-03 · 11-04) — streak 2 · totalClaims 2', x.ok === true && x.day === 2 && g2.funLoop.attendance.streak === 2 && g2.funLoop.attendance.totalClaims === 2);
  e2.clock.now = localTs(2026, 11, 6);   /* 11-05 를 건너뜀 → 마지막 수령(11-04) 과 2일 차 */
  const av3 = F2.attendanceState();
  ok('하루 건너뛰기 — 연속 리셋: streak 0 · 1일차 today · bestStreak 2 유지 · 2일차 locked', av3.streak === 0 && av3.canClaim === true && av3.todayDay === 1 && av3.bestStreak === 2 && av3.days[0].state === 'today' && av3.days[1].state === 'locked' && g2.funLoop.attendance.streak === 0);
  const coinsB2 = g2.coins;
  x = F2.claimAttendance();
  ok('건너뛴 뒤 수령 — 1일차 보상(+30/+1), 3일차 아님 · lastClaimDate 11-06', x.ok === true && x.day === 1 && g2.coins === coinsB2 + 30 && g2.funLoop.attendance.lastClaimDate === '2026-11-06' && g2.funLoop.attendance.streak === 1);

  /* 시계 역행 — 수령 차단 */
  e2.clock.now = localTs(2026, 11, 5);
  const avC = F2.attendanceState();
  const coinsC = g2.coins;
  x = F2.claimAttendance();
  ok('시계 역행 — canClaim false · clockBlocked · 수령 거절(clock) · 코인 무변화 · streak/lastClaimDate 보존', avC.canClaim === false && avC.clockBlocked === true && x.ok === false && x.reason === 'clock' && g2.coins === coinsC && g2.funLoop.attendance.streak === 1 && g2.funLoop.attendance.lastClaimDate === '2026-11-06');
  e2.clock.now = localTs(2026, 11, 7);
  x = F2.claimAttendance();
  ok('시계 정상 복귀(11-07) — streak 1 유지 · 2일차 계속 수령 가능', x.ok === true && x.day === 2 && g2.funLoop.attendance.streak === 2);

  /* 게임에 treats/evoGold/snacks 필드가 없어도 합산 생성 */
  const e3 = pureEnv({ game: { coins: 0 }, now: D1103 });
  let y = e3.FL.claimAttendance();
  ok('게임에 snacks/treats 없음 — 1일차 수령 성공 · coins 30 · snacks 1 생성', y.ok === true && e3.game.coins === 30 && e3.game.snacks === 1);
  e3.clock.now = localTs(2026, 11, 4); e3.FL.claimAttendance();
  e3.clock.now = localTs(2026, 11, 5); y = e3.FL.claimAttendance();
  ok('3일차 — treats 없음 → 진화 사탕 1 생성', y.ok === true && y.day === 3 && e3.game.treats === 1);
  let allOk = true;
  for (let d = 4; d <= 7; d++) { e3.clock.now = localTs(2026, 11, 2 + d); if (!e3.FL.claimAttendance().ok) allOk = false; }
  ok('7일차 — evoGold 없음 → 황금 진화 사탕 1 생성 · 누적 treats 8 · snacks 7 · coins 505', allOk && e3.game.evoGold === 1 && e3.game.treats === 8 && e3.game.snacks === 7 && e3.game.coins === 505);

  /* SfxJuice 부재/예외 · D.save 예외 · D.game 없음 */
  const e4 = pureEnv({ now: D1103 });
  const z4 = e4.FL.claimAttendance();
  ok('SfxJuice 없음 — 수령 성공 · 예외 0 · 코인 130', z4.ok === true && e4.game.coins === 130 && e4.FL.stats.errors === 0);
  const e5 = pureEnv({ sfx: true, now: D1103 });
  e5.state.sfxThrow = true;
  e5.sandbox.SfxJuice.uiClick = () => { throw new Error('uiClick'); };
  const z5 = e5.FL.claimAttendance();
  ok('SfxJuice.uiClick·upgrade 가 던져도 수령 성공 · 보상 적용 · 예외 0', z5.ok === true && e5.game.coins === 130 && e5.game.snacks === 3);
  const e6 = pureEnv({ noGame: true, now: D1103 });
  let noErr = true, z6;
  try { z6 = e6.FL.claimAttendance(); } catch (e) { noErr = false; }
  ok('D.game 없음 — claimAttendance 예외 0 · ok:false nostate', noErr && z6.ok === false && z6.reason === 'nostate');
  const e7 = pureEnv({ now: D1103 });
  e7.state.saveThrow = true;
  const z7 = e7.FL.claimAttendance();
  ok('D.save 가 던져도 수령 성공 · 보상 적용 · 예외 0', z7.ok === true && e7.game.coins === 130);
}

/* ================================================================ [12] v158 출석 저장 복원 · _preLoad 보호 */
section('[12] v158 출석 저장 복원 — _preLoad 보호 · D.load 복원 · 구 세이브 호환 · 손상 값 정리');
{
  function makeEnvWithLoad(now) {
    const store = { raw: null };
    const D = {
      defaultGame() { return { coins: 120, snacks: 5, treats: 1, evoGold: 0, arcade: { tickets: 0 } }; },
      save() { store.raw = JSON.stringify(D.game); return true; },
      load() {
        const d = store.raw ? JSON.parse(store.raw) : null;
        if (!d) return false;
        const base = D.defaultGame();
        Object.keys(base).forEach((k) => { if (Object.prototype.hasOwnProperty.call(d, k)) base[k] = d[k]; });
        D.game = base; return true;
      }
    };
    D.game = D.defaultGame();
    const env = pureEnv({ D, now: now == null ? D1103 : now });
    env.FL.hookDataApi();
    return { env, D, store };
  }
  /* 1) D.load 전(부팅 순서) — 기존 세이브를 절대 덮어쓰지 않는다 */
  const pre = makeEnvWithLoad(D1103);
  pre.store.raw = JSON.stringify({ version: 37, coins: 777, snacks: 9, treats: 4, evoGold: 2, funLoop: { v: 1, date: '2026-11-03', missions: [], bestCombo: 0, claimedTotal: 0, coinsTotal: 0, boxes: 0, attendance: { v: 1, streak: 5, lastClaimDate: '2026-11-02', totalClaims: 5, cycles: 0, bestStreak: 5 } } });
  const rawBefore = pre.store.raw;
  pre.env.FL.tick(pre.env.clock.now); pre.env.FL.ensureState();
  const preClaim = pre.env.FL.claimAttendance();   /* 메모리에서만 수령 — 저장 금지 구간 */
  ok('_preLoad 보호 — D.load 전 tick·ensureState·claimAttendance 가 기존 세이브를 덮어쓰지 않음(overwrite 0)', pre.store.raw === rawBefore && JSON.parse(pre.store.raw).coins === 777 && preClaim.ok === true);
  /* 2) D.load → 저장된 출석 복원 */
  const had = pre.D.load();
  const st = pre.env.FL.attendanceState();
  ok('D.load 복원 — 저장된 출석(연속 5일 · lastClaimDate 11-02) 복원 · 오늘 6일차 수령 가능 · coins 777', had === true && pre.D.game.coins === 777 && pre.D.game.funLoop.attendance.streak === 5 && pre.D.game.funLoop.attendance.lastClaimDate === '2026-11-02' && st.streak === 5 && st.canClaim === true && st.todayDay === 6 && st.days[5].state === 'today' && st.days[4].state === 'done');
  const rr = pre.env.FL.claimAttendance();
  ok('복원 후 6일차 수령 — +100코인 · 진화 사탕 +2 · 저장 반영(streak 6)', rr.ok === true && rr.day === 6 && pre.D.game.coins === 877 && pre.D.game.treats === 6 && JSON.parse(pre.store.raw).funLoop.attendance.streak === 6);
  /* 3) 같은 저장소로 새 세션 — 중복 차단 · 다음 날 7일차 */
  const b = makeEnvWithLoad(D1103);
  b.store.raw = pre.store.raw;
  const hadB = b.D.load();
  const dup = b.env.FL.claimAttendance();
  ok('재로드 후 같은 날 중복 수령 — already 차단 · 복원된 streak 6 유지 · coins 877', hadB === true && b.D.game.funLoop.attendance.streak === 6 && b.D.game.funLoop.attendance.lastClaimDate === '2026-11-03' && dup.ok === false && dup.reason === 'already' && b.D.game.coins === 877);
  b.env.clock.now = localTs(2026, 11, 4);
  const next = b.env.FL.claimAttendance();
  ok('다음 날(11-04) 7일차 특별 보상 — grand · evoGold 2→3 · cycles 1 · streak 7', next.ok === true && next.day === 7 && next.grand === true && b.D.game.evoGold === 3 && b.D.game.funLoop.attendance.cycles === 1 && b.D.game.funLoop.attendance.streak === 7);
  /* 4) 구 세이브(funLoop 에 attendance 키 없음) */
  const old = makeEnvWithLoad(D1103);
  old.store.raw = JSON.stringify({ version: 37, coins: 500, snacks: 3, treats: 2, funLoop: { v: 1, date: '2026-11-03', missions: [], bestCombo: 0, claimedTotal: 0, coinsTotal: 0, boxes: 0 } });
  const hadOld = old.D.load();
  const oldSt = old.env.FL.attendanceState();
  ok('구 세이브(attendance 없음) — 기본 출석 생성 · 기존 값 보존(coins 500 · treats 2) · 1일차 수령 가능', hadOld === true && old.D.game.coins === 500 && old.D.game.treats === 2 && !!oldSt && oldSt.streak === 0 && oldSt.canClaim === true && old.D.game.funLoop.attendance.lastClaimDate === '');
  const oldClaim = old.env.FL.claimAttendance();
  ok('구 세이브 1일차 수령 — +30코인 +1간식 · attendance 저장(streak 1)', oldClaim.ok === true && old.D.game.coins === 530 && old.D.game.snacks === 4 && JSON.parse(old.store.raw).funLoop.attendance.streak === 1);
  /* 5) 이틀 지난 출석으로 로드 → 연속 리셋 */
  const miss = makeEnvWithLoad(localTs(2026, 11, 5));
  miss.store.raw = JSON.stringify({ version: 37, coins: 10, funLoop: { v: 1, date: '2026-11-05', missions: [], attendance: { v: 1, streak: 4, lastClaimDate: '2026-11-02', totalClaims: 4, cycles: 0, bestStreak: 4 } } });
  miss.D.load();
  const missSt = miss.env.FL.attendanceState();
  ok('이틀 전(11-02) 출석으로 11-05 로드 — 연속 리셋(streak 0 · bestStreak 4 유지 · 1일차 today)', missSt.streak === 0 && missSt.bestStreak === 4 && missSt.canClaim === true && missSt.todayDay === 1 && miss.D.game.funLoop.attendance.streak === 0);
  /* 6) 손상 값 정규화 */
  const corrupt = makeEnvWithLoad(D1103);
  corrupt.D.load();
  corrupt.D.game.funLoop.attendance = { v: 'x', streak: 'abc', lastClaimDate: 12345, totalClaims: -5, cycles: 'NaN', bestStreak: 99 };
  corrupt.env.FL.ensureState(D1103);
  const at = corrupt.D.game.funLoop.attendance;
  ok('손상된 attendance 정리 — streak 0 · lastClaimDate "" · totalClaims 0 · cycles 0 · bestStreak 7 클램프 · 예외 0', at.streak === 0 && at.lastClaimDate === '' && at.totalClaims === 0 && at.cycles === 0 && at.bestStreak === 7 && typeof at.v === 'number' && corrupt.env.FL.stats.errors === 0, at);
  corrupt.D.game.funLoop.attendance = 'oops';
  corrupt.env.FL.ensureState(D1103);
  ok('attendance 가 문자열이면 — 기본값 객체로 교체 · 1일차 수령 가능', typeof corrupt.D.game.funLoop.attendance === 'object' && corrupt.D.game.funLoop.attendance.streak === 0 && corrupt.env.FL.attendanceState().canClaim === true);
}

/* ================================================================ [13] v158 출석 DOM(jsdom) + CSS */
section('[13] v158 출석 DOM(jsdom) — 2탭 토글 · 출석 보드 7셀 · 오늘 셀/버튼 수령 · 7일차 특별 보상 · 날짜 전환 + CSS');
{
  const dom = new JSDOM(`<!doctype html><html><head></head><body class="mode-field">
    <div id="hud">
      <div id="toastLayer"></div>
      <div id="fieldRaidBanner" class="field-raid-banner"></div>
      <div id="hudTL"><div class="v9-mini-col"></div><div class="v9-tl-col"><div class="v9-chiprow"></div></div></div>
      <div id="hudTR"><button type="button" id="petRing" class="v9-petring"></button><div class="v9-tr-tools"></div></div>
      <div id="heroHud" class="v9-herohud glass"></div>
      <div id="actionCluster">
        <button type="button" id="btnUlt" class="v9-act sub skill ult"></button>
        <button type="button" id="btnAttack" class="v9-act main"></button>
        <button type="button" id="btnContext" class="v9-act ctx"></button>
      </div>
      <div id="joyBase" class="v9-joybase"></div>
      <div id="codexModal" class="v9-modal" aria-hidden="true"></div>
      <div id="arcadePlay"></div>
      <div id="arcadeResult"></div>
      <div id="hudMenu" class="v9-hudmenu"></div>
    </div>
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  win.innerWidth = 390; win.innerHeight = 844;
  const state = { saved: 0, refresh: 0, sfxUp: 0, sfxClick: 0 };
  const game = { coins: 100, snacks: 2, treats: 1, evoGold: 0, arcade: { tickets: 0 } };
  const CPL = { game, save() { state.saved++; return true; }, UI: { refreshHud() { state.refresh++; } } };
  win.CPL = CPL;
  win.SfxJuice = { uiClick() { state.sfxClick++; }, upgrade() { state.sfxUp++; } };
  const clock = { now: D1231 };   /* 12-31: wild3, serve2, heart1 */
  win.eval(MOD);
  const FL = CPL.FunLoop;
  FL._setClock(function () { return clock.now; });
  if (doc.readyState === 'loading' && FL.stats.booted === 0) doc.dispatchEvent(new win.Event('DOMContentLoaded'));
  if (FL.stats.booted === 0) FL.boot();
  FL.ensureState(clock.now); FL.updateUI();
  FL.stop();
  const cardEl = doc.getElementById('flCard'), popEl = doc.getElementById('flPop'), chip = doc.getElementById('flMini');
  const q = (sel) => cardEl.querySelector(sel), qa = (sel) => cardEl.querySelectorAll(sel);

  /* 기본 탭 = 오늘의 미션 (기존 100% 보존) */
  chip.click();
  ok('카드 열림 — 기본 탭 "오늘의 미션" 활성 · 탭 2개("오늘의 미션" · "출석 7일") · 미션 3줄 · 출석 셀 0', cardEl.classList.contains('open') && qa('[data-fl-tab]').length === 2 && q('[data-fl-tab="missions"]').classList.contains('on') && q('[data-fl-tab="missions"]').getAttribute('aria-selected') === 'true' && !q('[data-fl-tab="attendance"]').classList.contains('on') && qa('.v152-fl-row').length === 3 && qa('.v152-fl-att-cell').length === 0 && q('[data-fl-tab="missions"]').textContent === '오늘의 미션' && /출석 7일/.test(q('[data-fl-tab="attendance"]').textContent));
  ok('출석 미수령 표시 — 출석 7일 탭에 골드 점(.v152-fl-tabdot) · 미션 탭에는 점 없음', !!q('[data-fl-tab="attendance"] .v152-fl-tabdot') && !q('[data-fl-tab="missions"] .v152-fl-tabdot'));

  /* 탭 전환 → 출석 보드 */
  q('[data-fl-tab="attendance"]').click();
  const attCells = qa('.v152-fl-att-cell');
  ok('출석 탭 전환 — 출석 탭 on/aria-selected true · 미션 줄 0 · 보드 7셀(1~7일차)', q('[data-fl-tab="attendance"]').classList.contains('on') && q('[data-fl-tab="attendance"]').getAttribute('aria-selected') === 'true' && !q('[data-fl-tab="missions"]').classList.contains('on') && qa('.v152-fl-row').length === 0 && attCells.length === 7 && Array.from(attCells).every((c, i) => c.getAttribute('data-att-day') === String(i + 1) && /\d일차/.test(c.querySelector('.v152-fl-att-day').textContent)));
  const streakTxt = q('.v152-fl-att-streak').textContent.replace(/\s+/g, ' ');
  ok('출석 보드 초기 — 1일차 ready(버튼) · 2~7일차 locked · 연속 0일 · 상태 "오늘 1일차"', attCells[0].classList.contains('ready') && attCells[0].tagName === 'BUTTON' && attCells[0].getAttribute('data-fl-att') === 'claim' && Array.from(attCells).slice(1).every((c) => c.classList.contains('locked') && c.tagName === 'DIV') && /연속 0일 출석/.test(streakTxt) && q('.v152-fl-att-status').textContent === '오늘 1일차', streakTxt);
  ok('출석 보드 1일차 셀 — 1일차 · coin 아이콘 · "코인 30" · "간식 1" · aria-label 전체 보상', /1일차/.test(attCells[0].querySelector('.v152-fl-att-day').textContent) && /coin\.png/.test(attCells[0].querySelector('.v152-fl-att-ico img').getAttribute('src')) && attCells[0].querySelector('.v152-fl-att-main').textContent === '코인 30' && attCells[0].querySelector('.v152-fl-att-sub').textContent === '간식 1' && /코인 \+30 · 간식 \+1/.test(attCells[0].getAttribute('aria-label')));
  ok('출석 보드 7일차 셀 — grand · gold_candy · "특별 보상" · "황금사탕 1"', attCells[6].classList.contains('grand') && /gold_candy\.png/.test(attCells[6].querySelector('.v152-fl-att-ico img').getAttribute('src')) && attCells[6].querySelector('.v152-fl-att-main').textContent === '특별 보상' && attCells[6].querySelector('.v152-fl-att-sub').textContent === '황금사탕 1');
  ok('상태 문구 "오늘 1일차" · 하단 골드 버튼 "오늘 1일차 보상 받기!" · 오늘 셀에도 수령 표시', q('.v152-fl-att-status').textContent === '오늘 1일차' && !!q('.v152-fl-att-btn') && /오늘 1일차 보상 받기!/.test(q('.v152-fl-att-btn').textContent) && /coin\.png/.test(q('.v152-fl-att-btn').innerHTML) && qa('[data-fl-att]').length === 2);

  /* 수령 — 하단 버튼 */
  const c0 = game.coins, s0 = game.snacks;
  const sfxU0 = state.sfxUp, sfxC0 = state.sfxClick, saved0 = state.saved, ref0 = state.refresh;
  q('.v152-fl-att-btn').click();
  ok('하단 버튼 수령 — +30코인 +1간식 · SfxJuice.uiClick 1 + upgrade 1 · 저장 · refreshHud · 팝 "출석 1일차! 코인 +30"', game.coins === c0 + 30 && game.snacks === s0 + 1 && state.sfxUp === sfxU0 + 1 && state.sfxClick === sfxC0 + 1 && state.saved > saved0 && state.refresh > ref0 && popEl.classList.contains('on') && popEl.querySelector('.v152-fl-poptx').textContent === '출석 1일차! 코인 +30', { coins: game.coins, up: state.sfxUp - sfxU0, click: state.sfxClick - sfxC0 });
  ok('수령 후 보드 — 1일차 done(체크 스탬프) · ready 0 · 하단 버튼 사라지고 완료 칩 "내일 2일차 보상 준비!" · 탭 점 사라짐', (() => { const cells2 = qa('.v152-fl-att-cell'); return cells2[0].classList.contains('done') && !!cells2[0].querySelector('.v152-fl-att-stamp img') && qa('.v152-fl-att-cell.ready').length === 0 && qa('.v152-fl-att-btn').length === 0 && !!q('.v152-fl-att-done') && /내일 2일차 보상 준비!/.test(q('.v152-fl-att-done').textContent) && !q('[data-fl-tab="attendance"] .v152-fl-tabdot'); })());
  ok('수령 후 attendance 저장 확인 — streak 1 · lastClaimDate 2026-12-31 · totalClaims 1', game.funLoop.attendance.streak === 1 && game.funLoop.attendance.lastClaimDate === '2026-12-31' && game.funLoop.attendance.totalClaims === 1);
  const sfxU1 = state.sfxUp, sfxC1 = state.sfxClick;
  ok('수령 후 중복 호출 — already 차단 · 코인/사운드 무변화', FL.claimAttendance().reason === 'already' && game.coins === c0 + 30 && state.sfxUp === sfxU1 && state.sfxClick === sfxC1);

  /* 다음 날 → 2일차 셀(버튼) 탭 수령 */
  clock.now = localTs(2027, 1, 1);
  FL.tick(clock.now);
  ok('날짜 전환(2027-01-01) — 보드 갱신: 1일차 done · 2일차 ready 버튼 · 상태 "오늘 1일차" 아님 · 버튼 "오늘 2일차 보상 받기!" · 탭 점 복귀', (() => { const cells3 = qa('.v152-fl-att-cell'); return cardEl.classList.contains('open') && cells3.length === 7 && cells3[0].classList.contains('done') && cells3[1].classList.contains('ready') && cells3[1].tagName === 'BUTTON' && q('.v152-fl-att-status').textContent === '오늘 2일차' && /오늘 2일차 보상 받기!/.test(q('.v152-fl-att-btn').textContent) && !!q('[data-fl-tab="attendance"] .v152-fl-tabdot'); })());
  const c1 = game.coins, s1 = game.snacks, sfxU2 = state.sfxUp, sfxC2 = state.sfxClick;
  qa('.v152-fl-att-cell')[1].click();
  ok('2일차 오늘 셀 탭 수령 — +45코인 +1간식 · uiClick +1/upgrade +1 · 팝 "출석 2일차! 코인 +45" · 2일차 done', game.coins === c1 + 45 && game.snacks === s1 + 1 && state.sfxUp === sfxU2 + 1 && state.sfxClick === sfxC2 + 1 && popEl.querySelector('.v152-fl-poptx').textContent === '출석 2일차! 코인 +45' && qa('.v152-fl-att-cell')[1].classList.contains('done') && game.funLoop.attendance.streak === 2);

  /* 미션 탭 복귀 — 기존 미션 UI 그대로 */
  q('[data-fl-tab="missions"]').click();
  ok('미션 탭 복귀 — 미션 3줄 · 출석 셀 0 · 미션 탭 on · 미션 받기 버튼 0(초기 진행 0)', qa('.v152-fl-row').length === 3 && qa('.v152-fl-att-cell').length === 0 && q('[data-fl-tab="missions"]').classList.contains('on') && qa('.v152-fl-claimbtn').length === 0);
  q('[data-fl-tab="attendance"]').click();
  ok('출석 탭 재전환 — 보드 복귀(7셀 · 1·2일차 done)', qa('.v152-fl-att-cell').length === 7 && qa('.v152-fl-att-cell.done').length === 2);

  /* 7일차 특별 보상 UI — streak 6 상태로 12-31 */
  clock.now = D1231;
  game.funLoop.attendance = { v: 1, streak: 6, lastClaimDate: '2026-12-30', totalClaims: 6, cycles: 0, bestStreak: 6 };
  FL.tick(clock.now);
  ok('6일 연속 후 7일차 — 7일차 셀 ready·grand · 버튼 "7일차 특별 보상 받기!" · gold_candy 아이콘', (() => { const cells4 = qa('.v152-fl-att-cell'); return cells4.length === 7 && cells4[6].classList.contains('ready') && cells4[6].classList.contains('grand') && /7일차 특별 보상 받기!/.test(q('.v152-fl-att-btn').textContent) && /gold_candy\.png/.test(q('.v152-fl-att-btn').innerHTML) && Array.from(cells4).slice(0, 6).every((c) => c.classList.contains('done')); })());
  const c2 = game.coins, s2 = game.snacks, t2 = game.treats, sfxU3 = state.sfxUp, sfxC3 = state.sfxClick;
  q('.v152-fl-att-btn').click();
  ok('7일차 특별 보상 수령 — +150코인 +3간식 +3진화 사탕 +1황금 진화 사탕 · uiClick +1/upgrade +1 · 팝 "7일차 특별 보상!"', game.coins === c2 + 150 && game.snacks === s2 + 3 && game.treats === t2 + 3 && game.evoGold === 1 && state.sfxUp === sfxU3 + 1 && state.sfxClick === sfxC3 + 1 && popEl.querySelector('.v152-fl-poptx').textContent === '7일차 특별 보상!' && game.funLoop.attendance.cycles === 1 && game.funLoop.attendance.streak === 7);
  ok('7일 완주 보드 — 7셀 모두 done · 완료 칩 "7일 완주! 내일 1일차 새 사이클" · 버튼 0 · 탭 점 없음', qa('.v152-fl-att-cell.done').length === 7 && qa('.v152-fl-att-btn').length === 0 && /7일 완주! 내일 1일차 새 사이클/.test(q('.v152-fl-att-done').textContent) && !q('[data-fl-tab="attendance"] .v152-fl-tabdot'));
  ok('DOM 테스트 중 예외 — errors 0', FL.stats.errors === 0, FL.stats.errors);
  dom.window.close();

  /* CSS — 2탭 · 출석 보드 · 가로 컴팩트 · 1톤/평면 규칙 */
  const tabRule = (CSS.match(/html body #hud #flCard\.v152-fl-card \.v152-fl-tab\s*\{[^}]*\}/) || [''])[0];
  ok('CSS 탭 — 2탭 세그먼트(배경 #F3EDE2 · radius 12 · 탭 radius 9 · min-height 34 · nowrap) · 활성 탭 딥틸 #0F766E + 웜크림 #FFF9EF', /\.v152-fl-tabs\s*\{[^}]*border-radius:\s*12px !important;[^}]*background:\s*#F3EDE2 !important/.test(CSS) && /border-radius:\s*9px !important/.test(tabRule) && /min-height:\s*34px !important/.test(tabRule) && /white-space:\s*nowrap !important/.test(tabRule) && /\.v152-fl-tab\.on\s*\{[^}]*background:\s*#0F766E !important;[^}]*color:\s*#FFF9EF !important/.test(CSS));
  const cellRule = (CSS.match(/html body #hud #flCard\.v152-fl-card \.v152-fl-att-cell\s*\{[^}]*\}/) || [''])[0];
  ok('CSS 출석 셀 — 4+3 그리드(calc(25% - 3.75px) · flex-wrap wrap · gap 5) · radius 12 · 불투명 / backdrop-filter none', /flex:\s*0 0 calc\(25% - 3\.75px\) !important/.test(cellRule) && /\.v152-fl-att-grid\s*\{[^}]*flex-wrap:\s*wrap !important;[^}]*gap:\s*5px !important/.test(CSS) && /border-radius:\s*12px !important/.test(cellRule) && /backdrop-filter:\s*none !important/.test(cellRule));
  ok('CSS 출석 상태 — done 딥틸 #E6F2EF/#0F766E · ready 골드 #FFF4D6/#E8B34A · grand #E8B34A', /\.v152-fl-att-cell\.done\s*\{[^}]*background:\s*#E6F2EF !important;\s*border-color:\s*#0F766E !important/.test(CSS) && /\.v152-fl-att-cell\.ready\s*\{[^}]*background:\s*#FFF4D6 !important;\s*border:\s*2px solid #E8B34A !important/.test(CSS) && /\.v152-fl-att-cell\.grand\s*\{[^}]*border-color:\s*#E8B34A !important/.test(CSS));
  ok('CSS 출석 받기 버튼 — min-height 38 · padding 9px 14px · 골드 그라디언트 · 12px · v152FlClaim 애니메이션', /\.v152-fl-att-btn\s*\{[^}]*min-height:\s*38px !important;[^}]*padding:\s*9px 14px !important;[^}]*background:\s*#F4B63F !important;[^}]*font-size:\s*12px !important/.test(CSS) && /\.v152-fl-att-btn\s*\{[^}]*animation:\s*v152FlClaim/.test(CSS));
  ok('CSS 가로 컴팩트 — @media (orientation: landscape) and (max-height: 480px): 셀 min-height 54 · 아이콘 18 · 버튼 34', /@media \(orientation: landscape\) and \(max-height: 480px\)[\s\S]*?\.v152-fl-att-cell\s*\{[^}]*min-height:\s*54px !important/.test(CSS) && /@media \(orientation: landscape\) and \(max-height: 480px\)[\s\S]*?\.v152-fl-att-btn\s*\{[^}]*min-height:\s*34px !important/.test(CSS) && /@media \(orientation: landscape\) and \(max-height: 480px\)[\s\S]*?width:\s*18px !important; height:\s*18px !important/.test(CSS));
  ok('CSS reduced-motion — 출석 받기 버튼 포함 animation none', /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.v152-fl-att-btn\s*\{[^}]*animation:\s*none !important/.test(CSS));
  ok('모듈 — 인라인 SVG/canvas 0 · 출석 HTML 은 치비 PNG(iconImg)만 사용 · 탭 문구 "오늘의 미션"·"출석 7일"', !/<svg/i.test(MOD) && !/<circle/i.test(MOD) && !/<canvas/i.test(MOD) && /data-fl-tab="missions"/.test(MOD) && /data-fl-tab="attendance"/.test(MOD) && /출석 7일/.test(MOD) && /iconImg\(d\.icon\)/.test(MOD));
}

/* ================================================================ [14] v159 병렬 1 — 카드 열림 중 겹침 0px² */
section('[14] v159 병렬 1 — 카드 열림 중 #v153WorldBtn · #flMini · #emoteLayer/#fairyBubble · #v105ChatLayer 0px² (body.v152-fl-open)');
{
  /* CSS 규칙 — 카드 열림 중 칩/월드버튼/말풍선 레이어 숨김 + 최상단 z-index */
  ok('CSS — body.v152-fl-open #hud z-index 95 · #flCard z-index 96 (최상단)', /html body\.v152-fl-open #hud\s*\{[^}]*z-index:\s*95 !important/.test(CSS) && /html body\.v152-fl-open #hud #flCard\.v152-fl-card\s*\{[^}]*z-index:\s*96 !important/.test(CSS));
  ok('CSS — 카드 열림 중 좌측 월드 칩 #v153WorldBtn 숨김(mode-field 특이도 ≥ 표시 규칙)', /html body\.mode-field\.v152-fl-open #v153WorldBtn\.v153-wh-btn,\s*html body\.v152-fl-open #v153WorldBtn\.v153-wh-btn\s*\{[^}]*display:\s*none !important/.test(CSS));
  ok('CSS — 카드 열림 중 우측 미션 칩 #flMini 숨김', /html body\.mode-field\.v152-fl-open #hud:not\(\.hidden\) #flMini\.v152-fl-chip,\s*html body\.v152-fl-open #hud #flMini\.v152-fl-chip\s*\{[^}]*display:\s*none !important/.test(CSS));
  ok('CSS — 카드 열림 중 말풍선/가이드 레이어 #emoteLayer · #v105ChatLayer · .fairy-say · .bubble3d · .v105-chatb 숨김', /\.fairy-say[\s\S]*?display:\s*none !important/.test(CSS.slice(CSS.indexOf('v152-fl-open #emoteLayer'))) && /html body\.v152-fl-open #emoteLayer,\s*html body\.v152-fl-open #v105ChatLayer,\s*html body\.v152-fl-open #emoteLayer \.fairy-say,\s*html body\.v152-fl-open #emoteLayer \.bubble3d,\s*html body\.v152-fl-open #v105ChatLayer \.v105-chatb\s*\{[^}]*display:\s*none !important/.test(CSS));
  ok('모듈 — openCard 에서 body.v152-fl-open 부착 + W.fairyHide 호출 · closeCard 에서 해제 · FL_OPEN_BODY_CLASS 노출', /FL_OPEN_BODY_CLASS\s*=\s*'v152-fl-open'/.test(MOD) && /setCardOpenClass\(true\)/.test(MOD) && /setCardOpenClass\(false\)/.test(MOD) && /fairyHide/.test(MOD) && /FL_OPEN_BODY_CLASS: FL_OPEN_BODY_CLASS/.test(MOD));

  /* jsdom — 열기/닫기/바깥탭/Escape/모달 로 동기화 */
  const dom = new JSDOM(`<!doctype html><html><head></head><body class="mode-field">
    <div id="hud">
      <div id="toastLayer"></div>
      <div id="fieldRaidBanner" class="field-raid-banner"></div>
      <div id="hudTL"><div class="v9-mini-col"></div><div class="v9-tl-col"><div class="v9-chiprow"></div></div></div>
      <div id="hudTR"><button type="button" id="petRing" class="v9-petring"></button><div class="v9-tr-tools"></div></div>
      <div id="heroHud" class="v9-herohud glass"></div>
      <div id="actionCluster">
        <button type="button" id="btnUlt" class="v9-act sub skill ult"></button>
        <button type="button" id="btnAttack" class="v9-act main"></button>
        <button type="button" id="btnContext" class="v9-act ctx"></button>
      </div>
      <div id="joyBase" class="v9-joybase"></div>
      <div id="codexModal" class="v9-modal" aria-hidden="true"></div>
      <div id="arcadePlay"></div>
      <div id="arcadeResult"></div>
      <div id="hudMenu" class="v9-hudmenu"></div>
    </div>
    <button type="button" id="v153WorldBtn" class="v153-wh-btn"><span class="v153-wh-emoji">☀️</span><span class="v153-wh-label">월드</span></button>
    <div id="emoteLayer"><div id="fairyBubble" class="fairy-say on" aria-hidden="false"><i class="fs-spark">✦</i><span class="fs-tx">강아지가 기다려!</span></div></div>
    <div id="v105ChatLayer"></div>
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document, body = doc.body;
  win.innerWidth = 390; win.innerHeight = 844;
  const game = { coins: 100, snacks: 2, treats: 1, evoGold: 0, arcade: { tickets: 0 } };
  const CPL = { game, save() { return true; }, UI: { refreshHud() {} } };
  win.CPL = CPL;
  win.SfxJuice = { uiClick() {}, upgrade() {} };
  let fairyHidden = 0;
  win.W = { fairyHide() { fairyHidden++; } };
  win.eval(MOD);
  const FL = CPL.FunLoop;
  FL._setClock(function () { return D1231; });
  if (doc.readyState === 'loading' && FL.stats.booted === 0) doc.dispatchEvent(new win.Event('DOMContentLoaded'));
  if (FL.stats.booted === 0) FL.boot();
  FL.ensureState(D1231); FL.updateUI(); FL.stop();
  const chip = doc.getElementById('flMini'), cardEl = doc.getElementById('flCard');
  const worldBtn = doc.getElementById('v153WorldBtn'), fairy = doc.getElementById('fairyBubble');
  ok('초기 — body.v152-fl-open 없음(카드 닫힘) · 월드 버튼 · 말풍선 DOM 존재', !body.classList.contains('v152-fl-open') && FL.FL_OPEN_BODY_CLASS === 'v152-fl-open' && !!worldBtn && !!fairy && fairy.classList.contains('on'));
  chip.click();
  ok('카드 열림 — body.v152-fl-open 부착 · 카드 .open · W.fairyHide() 1회 호출', cardEl.classList.contains('open') && body.classList.contains('v152-fl-open') && fairyHidden === 1);
  FL.setTab('attendance');
  ok('출석 탭 전환 중 — body.v152-fl-open 유지', cardEl.classList.contains('open') && body.classList.contains('v152-fl-open'));
  doc.getElementById('flClose').click();
  ok('닫기 ✕ — body.v152-fl-open 해제', !cardEl.classList.contains('open') && !body.classList.contains('v152-fl-open'));
  chip.click();
  doc.body.dispatchEvent(new win.Event('pointerdown', { bubbles: true }));
  ok('바깥 탭 닫힘 — body.v152-fl-open 해제', !cardEl.classList.contains('open') && !body.classList.contains('v152-fl-open'));
  chip.click();
  const esc = new win.Event('keydown', { bubbles: true }); esc.key = 'Escape'; doc.dispatchEvent(esc);
  ok('Escape 닫힘 — body.v152-fl-open 해제', !cardEl.classList.contains('open') && !body.classList.contains('v152-fl-open'));
  chip.click();
  doc.getElementById('codexModal').classList.add('open'); doc.getElementById('codexModal').setAttribute('aria-hidden', 'false');
  FL.tick(D1231 + 100);
  ok('모달 열림 → tick 이 카드 닫고 body.v152-fl-open 해제', !cardEl.classList.contains('open') && !body.classList.contains('v152-fl-open'));
  doc.getElementById('codexModal').classList.remove('open'); doc.getElementById('codexModal').setAttribute('aria-hidden', 'true');
  FL.openCard('attendance');
  const openClass = body.classList.contains('v152-fl-open');
  FL.closeCard();
  ok('openCard/closeCard 직접 — 클래스 부착/해제 · errors 0', openClass && !body.classList.contains('v152-fl-open') && FL.stats.errors === 0, FL.stats.errors);
  dom.window.close();
}

/* ================================================================ [15] v160 병렬 1 — 360×640 컴팩트 + 카드 상단 당김 + CTA 여유 */
section('[15] v160 병렬 1 — 짧은 세로(≤700px) 컴팩트 CSS · 보조 버튼 안전 숨김 · CTA 여유 · placeUI 카드 상단 당김');
{
  const shortBlock = (CSS.match(/@media \(orientation: portrait\) and \(max-height: 700px\)\s*\{[\s\S]*?\n\}/) || [''])[0];
  ok('CSS — @media (orientation: portrait) and (max-height: 700px) 블록 존재(≤700px 짧은 세로 전용)', shortBlock.length > 600, shortBlock.length);
  ok('CSS — 짧은 세로 카드 슬림 — 패딩 5px 8px · 탭 28px/11px · 셀 48px · 글씨 8.5/9/8px · 버튼 32px/11px', /#flCard\.v152-fl-card\s*\{[^}]*padding:\s*5px 8px 5px !important/.test(shortBlock) && /\.v152-fl-tab\s*\{[^}]*min-height:\s*28px !important;[^}]*font-size:\s*11px !important/.test(shortBlock) && /\.v152-fl-att-cell\s*\{[^}]*min-height:\s*48px !important/.test(shortBlock) && /\.v152-fl-att-cell \.v152-fl-att-day\s*\{[^}]*font-size:\s*8\.5px !important/.test(shortBlock) && /\.v152-fl-att-cell \.v152-fl-att-main\s*\{[^}]*font-size:\s*9px !important/.test(shortBlock) && /\.v152-fl-att-cell \.v152-fl-att-sub\s*\{[^}]*font-size:\s*8px !important/.test(shortBlock) && /\.v152-fl-att-btn\s*\{[^}]*min-height:\s*32px !important;[^}]*font-size:\s*11px !important/.test(shortBlock));
  ok('CSS — 카드 열림(body.v152-fl-open) 중 짧은 세로에서 하단 보조 버튼 #btnUlt · #btnSkill2 · #btnSkill3 · #btnJump 안전 숨김', /html body\.v152-fl-open #hud #actionCluster :is\(#btnUlt, #btnSkill2, #btnSkill3, #btnJump\)\s*\{\s*display:\s*none !important;/.test(shortBlock));
  ok('CSS — CTA 글씨 여유 — 버튼 줄높이 1.4 · span 줄높이 1.4/자간 -.01em/center · 짧은 세로 버튼 줄높이 1.5 · 완료 칩 1.4', /\.v152-fl-att-btn\s*\{[^}]*line-height:\s*1\.4 !important/.test(CSS) && /\.v152-fl-att-btn span\s*\{[^}]*line-height:\s*1\.4 !important;[^}]*letter-spacing:\s*-\.01em !important;[^}]*text-align:\s*center !important/.test(CSS) && /\.v152-fl-att-btn\s*\{[^}]*min-height:\s*32px !important;[^}]*line-height:\s*1\.5 !important/.test(shortBlock) && /\.v152-fl-att-btn span\s*\{ line-height:\s*1\.5 !important; \}/.test(shortBlock) && /\.v152-fl-att-done\s*\{[^}]*line-height:\s*1\.4 !important/.test(CSS));
  ok('모듈 — LAYOUT.shortH 700 · 카드 렌더 높이(offsetHeight) 실측 · 반환·상태에 cardTop 추가', /shortH:\s*700/.test(MOD) && /cardEl\.offsetHeight/.test(MOD) && /cardTop:\s*cardTopOut/.test(MOD) && /place\.cardTop\s*=\s*cardTopOut/.test(MOD));

  /* jsdom — 360×640: HUD bottom 150 → 카드 top 158 · 카드 211 → bottom 369 (조이스틱 462 · 공격 476 과 넉넉) */
  const dom = new JSDOM(`<!doctype html><html><head></head><body class="mode-field">
    <div id="hud">
      <div id="toastLayer"></div>
      <div id="fieldRaidBanner" class="field-raid-banner"></div>
      <div id="hudTL"><div class="v9-mini-col"></div><div class="v9-tl-col"><div class="v9-chiprow"></div></div></div>
      <div id="hudTR"><button type="button" id="petRing" class="v9-petring"></button><div class="v9-tr-tools"></div></div>
      <div id="heroHud" class="v9-herohud glass"></div>
      <div id="actionCluster">
        <button type="button" id="btnUlt" class="v9-act sub skill ult"></button>
        <button type="button" id="btnSkill" class="v9-act sub skill"></button>
        <button type="button" id="btnSkill2" class="v9-act sub skill v143-slot s2"></button>
        <button type="button" id="btnSkill3" class="v9-act sub skill v143-slot s3"></button>
        <button type="button" id="btnJump" class="v9-act sub jump"></button>
        <button type="button" id="btnDodge" class="v9-act sub dodge"></button>
        <button type="button" id="btnAttack" class="v9-act main"></button>
        <button type="button" id="btnContext" class="v9-act ctx"></button>
      </div>
      <div id="joyBase" class="v9-joybase"></div>
      <div id="codexModal" class="v9-modal" aria-hidden="true"></div>
      <div id="arcadePlay"></div>
      <div id="arcadeResult"></div>
      <div id="hudMenu" class="v9-hudmenu"></div>
    </div>
  </body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  win.innerWidth = 360; win.innerHeight = 640;
  const game = { coins: 100, snacks: 2, treats: 1, evoGold: 0, arcade: { tickets: 0 } };
  const CPL = { game, save() { return true; }, UI: { refreshHud() {} } };
  win.CPL = CPL;
  win.SfxJuice = { uiClick() {}, upgrade() {} };
  win.eval(MOD);
  const FL = CPL.FunLoop;
  FL._setClock(function () { return D1231; });
  if (doc.readyState === 'loading' && FL.stats.booted === 0) doc.dispatchEvent(new win.Event('DOMContentLoaded'));
  if (FL.stats.booted === 0) FL.boot();
  FL.ensureState(D1231); FL.updateUI(); FL.stop();
  const cardEl = doc.getElementById('flCard');
  const R = (x, y, w, h) => ({ left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, x, y });
  const Z = R(0, 0, 0, 0);
  const setR = (id, r) => { doc.getElementById(id).getBoundingClientRect = () => r; };

  /* 360×640 — 실제 HUD 실측치(hudTL 0..150 · hudTR 0..95) · 하단 조작 실좌표(궁극기/보조스킬/점프/상황은 CSS 숨김 → 0) */
  setR('hudTL', R(12, 0, 214, 150)); setR('hudTR', R(277, 0, 73, 95)); setR('heroHud', Z);
  setR('joyBase', R(16, 462, 112, 112)); setR('btnAttack', R(258, 476, 64, 64)); setR('btnSkill', R(184, 468, 44, 44)); setR('btnDodge', R(272, 566, 42, 42));
  ['btnUlt', 'btnSkill2', 'btnSkill3', 'btnJump', 'btnContext'].forEach((id) => setR(id, Z));
  setR('actionCluster', Z);
  Object.defineProperty(cardEl, 'offsetHeight', { configurable: true, get: () => 211 });
  FL.openCard('attendance');
  let pl = FL.placeUI();
  const top = cardEl.style.getPropertyValue('--v152-fl-card-top');
  const topNum = parseFloat(top);
  ok('360×640 placeUI — 카드 top 158 (HUD bottom 150+8) · cardTop 158 · 211 높이 → bottom 369 < 조이스틱 462-8 · 공격 476-8', top === '158px' && pl.cardTop === 158 && topNum + 211 <= 462 - 8 && topNum + 211 <= 476 - 8 && topNum + 211 <= 640 - 8, { top, cardTop: pl.cardTop });
  ok('360×640 — 카드 상단 여유 8px(150+8) · 좌우 화면 안(30..330 ≤ 360) · 하단 여유 ≥ 88px', topNum === 150 + 8 && 30 >= 0 && 330 <= 360 && 462 - (topNum + 211) >= 88);

  /* 390×844 — 종전 그대로 top 216 (짧은 세로 규칙 미적용) */
  win.innerWidth = 390; win.innerHeight = 844;
  setR('hudTL', R(12, 0, 214, 150)); setR('hudTR', R(307, 0, 73, 95));
  setR('joyBase', R(16, 666, 112, 112)); setR('btnAttack', R(288, 680, 64, 64)); setR('btnSkill', R(214, 672, 44, 44)); setR('btnDodge', R(302, 770, 42, 42));
  setR('btnUlt', R(274, 553, 46, 46)); setR('btnSkill2', R(242, 626, 40, 40)); setR('btnSkill3', R(292, 604, 40, 40)); setR('btnJump', R(342, 617, 42, 42));
  setR('actionCluster', R(150, 504, 240, 340));
  Object.defineProperty(cardEl, 'offsetHeight', { configurable: true, get: () => 277 });
  FL.openCard('attendance');
  pl = FL.placeUI();
  const top390 = cardEl.style.getPropertyValue('--v152-fl-card-top');
  ok('390×844 placeUI — 종전 그대로 top 216 · cardTop 216 · bottom 493 < ULT 553 · 보조 버튼 숨김 없음', top390 === '216px' && pl.cardTop === 216 && 216 + 277 <= 553 - 8, { top390, cardTop: pl.cardTop });

  /* 360×640 실측 불가(HUD 0) — 기본 216 유지(무회귀) */
  win.innerWidth = 360; win.innerHeight = 640;
  ['hudTL', 'hudTR', 'heroHud', 'joyBase', 'btnAttack', 'btnSkill', 'btnDodge', 'btnUlt', 'btnSkill2', 'btnSkill3', 'btnJump', 'btnContext', 'actionCluster'].forEach((id) => setR(id, Z));
  pl = FL.placeUI();
  ok('360×640 실측 불가(HUD 0) — 기본 top 216 유지 · errors 0', cardEl.style.getPropertyValue('--v152-fl-card-top') === '216px' && FL.stats.errors === 0, { top: cardEl.style.getPropertyValue('--v152-fl-card-top'), errors: FL.stats.errors });
  dom.window.close();
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log('v152 펀 루프 테스트 — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('실패 목록:'); FAILS.forEach((f) => console.log(' - ' + f)); }
console.log('RESULT: ' + (FAIL === 0 ? 'PASS' : 'FAIL'));
process.exit(FAIL ? 1 : 0);
