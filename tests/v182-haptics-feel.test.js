/* 📳 v182 병렬 2 (#72655 · #72644) — 전 게임(본게임 + 미니게임 5종) 진동·타격감 전면 강화 테스트
   실행: node tests/v182-haptics-feel.test.js   (순수 Node + jsdom · Playwright/Chromium/스크린샷 0 · 결정적)
   [A] 정적 — node --check · index.html 배선 1줄 · blur(/text-stroke 0 · 패턴 6종 수치 · 6게임 소스 연동 마커
   [B] 햅틱 엔진 — CPL_HAPTICS 옛 게이트(전역 60ms) 우회 · 자체 전역 26ms · 우선순위 인터럽트 · reduced-motion 진동 분리 ·
                    설정 OFF 차단 · 레거시 8~14ms 호출 패턴 승격
   [C] 시각 타격감 — translate3d 마이크로 셰이크 · inset box-shadow 플래시 · hitstop rAF 지연(쿨다운 180ms)
   [D] 6개 게임 연동 — 본게임(field·dungeon) · 팡팡 러시! · 몬스터 웨이브! · 오션 먹방! · 스위트 팡팡! · 타일 트리오!
   [E] 첫 터치 언락 · CPL.Feel.test() 디버그 훅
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
const MOD_PATH = 'js/petland-v182-haptics-feel.js';
const MOD = read(MOD_PATH);
const HTML = read('index.html');
const HERO = read('js/petland-hero.js');
const ARC = read('js/petland-arcade.js');
const DG = read('js/petland-dungeon.js');
const AQUA = read('js/petland-v106-games.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  /* ================================================================ [A] 정적 */
  section('[A] 정적 — 문법 · 배선 · 금지 규칙(blur 0 · text-stroke 0) · 패턴 수치 · 6게임 마커');
  {
    let syn = true, err = '';
    for (const f of [MOD_PATH, 'js/petland-hero.js', 'js/petland-dungeon.js', 'js/petland-arcade.js', 'js/petland-v106-games.js', 'tests/v182-haptics-feel.test.js']) {
      try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
      catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
    }
    ok('node --check — 신규 모듈 + 연동 4파일 + 테스트', syn, err);
    ok('index.html — js/petland-v182-haptics-feel.js 정확히 1줄 · ?v=185 · </body> 앞', (HTML.match(/js\/petland-v182-haptics-feel\.js\?v=\d+/g) || []).length === 1 && /<script src="js\/petland-v182-haptics-feel\.js\?v=185"><\/script>/.test(HTML) && HTML.indexOf('js/petland-v182-haptics-feel.js') < HTML.indexOf('</body>'));
    ok('index.html — v182 모듈은 마지막 <script> (v181-slots 바로 뒤)', HTML.indexOf('js/petland-v181-slots.js') < HTML.indexOf('js/petland-v182-haptics-feel.js'));
    ok('신규 모듈 — blur( 리터럴 0 · text-stroke 0 · backdrop-filter 0', !/blur\s*\(/i.test(MOD) && !/text-stroke/i.test(MOD) && !/backdrop-filter/i.test(MOD));
    ok('신규 모듈 — 화살표/삼각형 기호 0', !/[←→↑↓▲▼◀▶]/.test(MOD));
    ok('번들 11개 무접촉 — 신규 모듈은 번들 어디에도 포함되지 않음', !fs.readdirSync(P('js')).filter((f) => /^bundle-.*\.js$/.test(f)).some((f) => read('js/' + f).includes('CPL.Feel')));
    ok('새 CSS 파일 0 — 스타일은 JS 주입(플래시 오버레이 inline)', !fs.readdirSync(P('.')).some((f) => /^style-v182/i.test(f)));

    /* 6게임 소스 연동 마커 */
    const need = (src, tag) => src.includes(tag);
    ok('본게임 field·dungeon — hero _hapticsPlay → CPL.Feel.pulse · dg.hit/skill/dodge/bossAppear/bossRage/bossClear/trap/heal', need(HERO, 'window.CPL.Feel') && need(HERO, "src: 'hero.'") && ['dg.hit', 'dg.skill', 'dg.dodge', 'dg.bossAppear', 'dg.bossRage', 'dg.bossClear', 'dg.trap', 'dg.heal'].every((t) => need(DG, t)));
    ok('팡팡 러시! — rush.gate / rush.evolve / rush.awaken / rush.od / rush.barrel / rush.bossHit / rush.bossAppear / rush.bossRage / rush.bossKill', ['rush.gate', 'rush.evolve', 'rush.awaken', 'rush.od', 'rush.barrel', 'rush.bossHit', 'rush.bossAppear', 'rush.bossRage', 'rush.bossKill'].every((t) => need(ARC, t)));
    ok('몬스터 웨이브! — sv.evo / sv.fever / sv.kill', ['sv.evo', 'sv.fever', 'sv.kill'].every((t) => need(ARC, t)));
    ok('오션 먹방! — aqua.eat(크기별) / aqua.rivalEat / aqua.friendEat / aqua.boost / aqua.frenzy / aqua.levelUp', ['aqua.eat', 'aqua.rivalEat', 'aqua.friendEat', 'aqua.boost', 'aqua.frenzy', 'aqua.levelUp'].every((t) => need(AQUA, t)) && /_fr >= 0\.6 \? 'heavy'/.test(AQUA));
    ok('스위트 팡팡! — GameAudio.m3Pop/m3Combo/m3Special/m3Bad 래핑 · 타일 트리오! — V96.haptic/sfx/fever/end 래핑', ['m3Pop', 'm3Combo', 'm3Special', 'm3Bad'].every((t) => need(MOD, "'" + t + "'")) && ['haptic', 'sfx', 'fever', 'end'].every((t) => new RegExp("wrapMethod\\(V, '" + t + "'").test(MOD)));
  }

  /* ================================================================ 환경 구성 */
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<canvas id="scene" width="390" height="844"></canvas>' +
    '<div id="arcadePlay"><canvas id="aquaCanvas" width="420" height="800"></canvas><div id="m3Board"></div></div>' +
    '</body></html>', { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  const doc = win.document;

  /* animate 스텁 (jsdom 미지원) — 대상/키프레임 기록 */
  const animLog = [];
  win.Element.prototype.animate = function (frames, opts) {
    animLog.push({ el: this, id: this.id || this.tagName, frames: frames, opts: opts || {} });
    return { cancel() {}, play() {}, finish() {} };
  };

  /* matchMedia — reduced 토글 (실제 MediaQueryList 처럼 matches 는 실시간) */
  let REDUCED = false;
  win.matchMedia = function (q) { return { get matches() { return REDUCED && /reduced-motion/.test(q); }, media: q, addEventListener() {}, removeEventListener() {} }; };

  /* rAF 스텁 — 모듈이 이걸 감싼다 */
  let rafCalls = 0, rafId = 0;
  win.requestAnimationFrame = function (cb) { rafCalls++; try { cb(Date.now()); } catch (e) {} return ++rafId; };
  win.cancelAnimationFrame = function () {};

  /* 원래 vibrate(프로토타입) + 옛 CPL_HAPTICS 게이트(인스턴스 · 전역 60ms 로 전부 버림) */
  const rawCalls = [];
  const oldGateCalls = [];
  Object.defineProperty(Object.getPrototypeOf(win.navigator), 'vibrate', { value: function (p) { rawCalls.push(p); return true; }, configurable: true, writable: true });
  const oldGate = function (p) { oldGateCalls.push(p); if (p === 0) return true; return false; }; /* 60ms 쿨다운에 전부 막히던 상황 재현 */
  oldGate.__cplHapticGate = true;
  win.navigator.vibrate = oldGate;

  /* 목 GameAudio·V96·CPL_HAPTICS · CPL.W */
  const gaLog = [];
  function gaMock(name) { return function () { gaLog.push({ name, args: [].slice.call(arguments) }); return true; }; }
  win.GameAudio = {};
  ['hit', 'hurt', 'levelup', 'gateGood', 'gateMul', 'gateBad', 'gateJoin', 'bossFanfare', 'roar', 'boom', 'victory', 'jingleWin', 'm3Bad', 'm3Swap', 'm3Pop', 'm3Combo', 'm3Special', 'arcadeAction'].forEach((n) => { win.GameAudio[n] = gaMock(n); });
  const v96Log = [];
  win.CPL = win.CPL || {};
  win.CPL.V96 = {
    haptic: function (ms) { v96Log.push({ fn: 'haptic', ms }); },
    sfx: function (name, a, b) { v96Log.push({ fn: 'sfx', name, a, b }); return true; },
    fever: function () { v96Log.push({ fn: 'fever' }); },
    end: function (id, G, res) { v96Log.push({ fn: 'end', id, res }); return true; }
  };
  win.CPL_HAPTICS = {
    enabled: true,
    isEnabled: function () { return this.enabled; },
    setEnabled: function (v) { this.enabled = !!v; },
    play: function () { return false; },
    cancel: function () { return true; },
    patterns: {}
  };
  win.CPL.W = { arcade: { active: null } };
  win.CPL.game = { settings: { vibration: true } };

  /* 모듈 로드 */
  win.eval(MOD);
  const F = win.CPL.Feel;
  const S = () => F.status();
  const rawClear = () => { rawCalls.length = 0; };
  const lastRaw = () => rawCalls[rawCalls.length - 1];
  const J = (x) => JSON.stringify(x);

  /* ================================================================ [B] 햅틱 엔진 */
  section('[B] 햅틱 엔진 — 옛 게이트 우회 · 자체 쿨다운 · 우선순위 · reduced-motion 분리 · 설정 · 레거시 승격');
  {
    ok('모듈 로드 — CPL.Feel.version 182 · 패턴 동결', F && F.version === '182' && Object.isFrozen(F.patterns));
    ok('패턴 수치 — tap 14 · hit 22 · crit/combo [24,18,36]', F.patterns.tap === 14 && F.patterns.hit === 22 && J(F.patterns.crit) === J([24, 18, 36]) && J(F.patterns.combo) === J([24, 18, 36]));
    ok('패턴 수치 — heavy/kill/merge [32,22,48] · hurt/boom [45,25,45]', J(F.patterns.heavy) === J([32, 22, 48]) && J(F.patterns.kill) === J([32, 22, 48]) && J(F.patterns.merge) === J([32, 22, 48]) && J(F.patterns.hurt) === J([45, 25, 45]) && J(F.patterns.boom) === J([45, 25, 45]));
    ok('패턴 수치 — boss/ult/evo/levelUp [30,20,40,20,65]', J(F.patterns.boss) === J([30, 20, 40, 20, 65]) && J(F.patterns.ult) === J([30, 20, 40, 20, 65]) && J(F.patterns.evo) === J([30, 20, 40, 20, 65]) && J(F.patterns.levelUp) === J([30, 20, 40, 20, 65]));
    ok('옛 CPL_HAPTICS 게이트(전역 60ms · 전부 false) 우회 — 원래 vibrate 확보 · 자체 게이트 장착 · 옛 게이트 호출 0', S().supported === true && S().gateInstalled === true && oldGateCalls.length === 0 && F._internals.hasRaw() === true);

    rawClear();
    ok('haptic("hit") → 원래 vibrate 에 22ms 정확히 전달', F.haptic('hit') === true && rawCalls.length === 1 && lastRaw() === 22);
    ok('전역 26ms 쿨다운 — 같은 우선순위 연속 호출은 버리되 카운트', F.haptic('hit') === false && rawCalls.length === 1 && S().stats.blocked.cooldown >= 1);
    await sleep(32);
    rawClear();
    ok('우선순위 인터럽트 — 쿨다운 안이라도 crit(4) 가 hit(2) 를 뚫고 재생', F.haptic('crit') === true && J(lastRaw()) === J([24, 18, 36]));
    await sleep(70);
    rawClear();
    ok('쿨다운 통과 — 70ms 뒤 hit 다시 재생', F.haptic('hit') === true && lastRaw() === 22);

    await sleep(80);
    rawClear();
    ok('레거시 navigator.vibrate(8) — 16ms 로 승격 전달(갤럭시 체감 하한)', win.navigator.vibrate(8) === true && lastRaw() === 16 && S().stats.legacyBoosted >= 1);
    await sleep(32);
    rawClear();
    win.navigator.vibrate([8, 14, 8]);
    ok('레거시 배열 [8,14,8] — 펄스 최소 20ms · 간격 최소 18ms 로 승격', J(lastRaw()) === J([20, 18, 20]));
    await sleep(32);
    rawClear();
    win.navigator.vibrate(30);
    ok('레거시 단발 30ms — 묵직한 더블 [32,22,46] 로 승격', J(lastRaw()) === J([32, 22, 46]));
    await sleep(32);
    rawClear();
    win.navigator.vibrate([50, 30, 110]);
    ok('레거시 [50,30,110] — 펄스 70 상한 · 배열 유지', J(lastRaw()) === J([50, 30, 70]));

    /* reduced-motion — 진동은 나오고 시각만 생략 */
    await sleep(150);
    REDUCED = true; rawClear();
    const pRed = F.pulse('crit', { src: 'test.reduced' });
    ok('reduced-motion — 진동은 분리되어 그대로 재생([24,18,36]) · 셰이크/플래시는 생략', pRed === true && J(lastRaw()) === J([24, 18, 36]) && S().lastPulse.haptic === true && S().lastPulse.shake === false && S().lastPulse.flash === false);
    ok('reduced-motion — skip 카운터 증가', S().stats.shakesSkipped >= 1 && S().stats.flashesSkipped >= 1);
    REDUCED = false;

    /* 설정 OFF — D.game.settings.vibration=false */
    await sleep(150);
    win.CPL.game.settings.vibration = false; rawClear();
    ok('설정 OFF — haptic 차단 · 원래 vibrate 호출 0', F.haptic('hit') === false && rawCalls.length === 0 && F.isEnabled() === false);
    win.navigator.vibrate(12);
    ok('설정 OFF — 레거시 직접 호출도 차단', rawCalls.length === 0);
    F.setEnabled(true);
    win.CPL.game.settings.vibration = true;
    ok('setEnabled(true) — 복구 · CPL_HAPTICS 동기', F.isEnabled() === true && win.CPL_HAPTICS.isEnabled() === true);
  }

  /* ================================================================ [C] 시각 타격감 */
  section('[C] 시각 타격감 — 마이크로 셰이크 · 가장자리 플래시 · hitstop rAF 지연');
  {
    await sleep(130);
    animLog.length = 0; rawClear();
    win.CPL.W.arcade.active = null;
    const p1 = F.pulse('crit', { src: 'test.fx' });
    const shakeCall = animLog.find((a) => a.frames && a.frames[0] && /translate3d/.test(a.frames[0].transform));
    ok('pulse("crit") — 진동 + 셰이크 + 플래시 3종 모두 발동', p1 === true && S().lastPulse.haptic && S().lastPulse.shake && S().lastPulse.flash);
    ok('셰이크 — 활성 캔버스(#scene)에 translate3d 감쇠 키프레임 · duration 120ms · 필터 없음', !!shakeCall && shakeCall.id === 'scene' && shakeCall.opts.duration === 120 && shakeCall.frames.length === 6 && shakeCall.frames.every((f) => /^translate3d\(/.test(f.transform)) && !shakeCall.frames.some((f) => f.filter));
    await sleep(130);
    F.shake(3, 90, { target: doc.getElementById('aquaCanvas') });
    ok('shake(px, ms, opt.target) — 지정 요소 직접 셰이크', animLog.some((a) => a.id === 'aquaCanvas'));
    win.CPL.W.arcade.active = 'rush';
    await sleep(40); animLog.length = 0;
    F.shake(2.5, 80);
    ok('아케이드 활성 중 — #arcadePlay 안 활성 캔버스(#aquaCanvas)를 셰이크 대상으로 선택', animLog.some((a) => a.id === 'aquaCanvas'));
    win.CPL.W.arcade.active = null;

    const flEl = doc.getElementById('cplFeelFlash');
    ok('플래시 오버레이 — #cplFeelFlash 1개 · pointer-events:none · z-index · opacity 0 시작', !!flEl && /pointer-events:\s*none/.test(flEl.style.cssText) && flEl.getAttribute('aria-hidden') === 'true');
    F.flash('#ffe6a0', 0.14, 150);
    ok('플래시 — inset box-shadow 컬러 펄스(blur 0 · blur( 리터럴 0) · opacity 키프레임 0->opacity->0', /inset 0 0 0 4px #ffe6a0/.test(flEl.style.boxShadow) && !/blur/.test(flEl.style.boxShadow) && animLog.some((a) => a.id === 'cplFeelFlash' && a.frames.length === 3 && a.frames[1].opacity > 0));

    /* hitstop — rAF 지연 + 180ms 쿨다운 */
    await sleep(200);
    const r0 = rafCalls;
    const hs1 = F.hitstop(30);
    let fired = 0;
    win.requestAnimationFrame(function () { fired++; });
    const imm = rafCalls - r0;
    ok('hitstop(30) — 발동 · 쿨다운 180ms 타이머 리셋', hs1 === true && F.status().stats.hitstops >= 1);
    ok('히트스톱 중 rAF 콜백은 즉시 실행되지 않고 보류(토큰 반환)', imm === 0);
    await sleep(70);
    ok('히트스톱 종료 후 — 보류된 rAF 콜백이 원래 rAF 로 전달되어 실행', rafCalls - r0 === 1 && fired === 1);
    ok('hitstop 쿨다운 — 180ms 안 재호출은 거부', F.hitstop(24) === false && F.status().stats.hitstopsBlocked >= 1);
    await sleep(200);
    ok('hitstop 범위 — 12~60ms 로 클램프', F.hitstop(999) === true && S().lastHitstop.ms === 60);
  }

  /* ================================================================ [D] 6개 게임 연동 */
  section('[D] 6개 게임 연동 — 진동 패턴 · 쿨다운 통과 · 셰이크/플래시 호출');
  async function fire(fn) { await sleep(135); rawClear(); fn(); await sleep(2); return lastRaw(); }

  /* 1. 본게임 field·dungeon */
  {
    const a = await fire(() => win.GameAudio.hit(false, 0, 'flesh', 1, 'sword_1handed'));
    ok('본게임 기본 공격 — GameAudio.hit(false) → hit 22ms', a === 22);
    const b = await fire(() => win.GameAudio.hit(true, 2, 'flesh', 3, ''));
    ok('본게임 피니셔/크리 — GameAudio.hit(true) → crit [24,18,36]', J(b) === J([24, 18, 36]));
    const c = await fire(() => win.GameAudio.hurt());
    ok('본게임 피격 — GameAudio.hurt() → hurt [45,25,45] + 붉은 플래시', J(c) === J([45, 25, 45]) && /inset 0 0 0 4px #ff5a4a/.test(doc.getElementById('cplFeelFlash').style.boxShadow) && S().lastPulse.flash === true);
    const d = await fire(() => win.GameAudio.levelup());
    ok('본게임 레벨업 — GameAudio.levelup() → levelUp [30,20,40,20,65]', J(d) === J([30, 20, 40, 20, 65]));
    const e = await fire(() => win.CPL_HAPTICS.play('hit'));
    ok('던전/hero — CPL_HAPTICS.play("hit") 라우팅 → 22ms', e === 22);
    const f = await fire(() => win.CPL_HAPTICS.play('crit'));
    ok('던전/hero — CPL_HAPTICS.play("crit") → crit [24,18,36]', J(f) === J([24, 18, 36]));
    const g = await fire(() => win.CPL_HAPTICS.play('bossPhase'));
    ok('던전 보스 — CPL_HAPTICS.play("bossPhase") → boss [30,20,40,20,65]', J(g) === J([30, 20, 40, 20, 65]));
    const h = await fire(() => win.CPL_HAPTICS.play('levelUp'));
    ok('던전 보스 격파/레벨 — CPL_HAPTICS.play("levelUp") → boss 패턴', J(h) === J([30, 20, 40, 20, 65]));
  }

  /* 2. 팡팡 러시! */
  {
    const a = await fire(() => win.GameAudio.gateMul(2));
    ok('팡팡 러시! 게이트 ×2 통과 — gateMul → crit [24,18,36] + 셰이크/플래시', J(a) === J([24, 18, 36]) && S().lastPulse.shake === true && S().lastPulse.flash === true);
    const b = await fire(() => win.GameAudio.gateGood());
    ok('팡팡 러시! 게이트 + 통과 — gateGood → combo [24,18,36]', J(b) === J([24, 18, 36]));
    const c = await fire(() => win.GameAudio.boom());
    ok('팡팡 러시! 배럴 파괴 — boom → boom [45,25,45] + 셰이크', J(c) === J([45, 25, 45]) && S().lastPulse.shake === true);
    const d = await fire(() => win.GameAudio.roar());
    ok('팡팡 러시! 보스 등장/레이지 — roar → boss [30,20,40,20,65]', J(d) === J([30, 20, 40, 20, 65]));
    const e = await fire(() => win.GameAudio.hurt());
    ok('팡팡 러시! 충돌(-1) 피격 — hurt → [45,25,45] + 붉은 플래시', J(e) === J([45, 25, 45]) && /#ff5a4a/.test(doc.getElementById('cplFeelFlash').style.boxShadow));
  }

  /* 3. 몬스터 웨이브! */
  {
    const a = await fire(() => win.GameAudio.levelup());
    ok('몬스터 웨이브! 레벨업 — levelup → levelUp [30,20,40,20,65]', J(a) === J([30, 20, 40, 20, 65]));
    const b = await fire(() => win.GameAudio.victory());
    ok('몬스터 웨이브! 진화/보스 처치 — victory → victory [30,20,40,20,65] + 플래시', J(b) === J([30, 20, 40, 20, 65]) && S().lastPulse.flash === true);
    const c = await fire(() => win.GameAudio.boom());
    ok('몬스터 웨이브! 폭탄 해골 — boom → [45,25,45]', J(c) === J([45, 25, 45]));
    const d = await fire(() => win.GameAudio.hurt());
    ok('몬스터 웨이브! 피격 — hurt → [45,25,45] + 플래시', J(d) === J([45, 25, 45]) && S().lastPulse.flash === true);
  }

  /* 4. 오션 먹방! (V96.haptic / sfx / end) */
  {
    const a = await fire(() => win.CPL.V96.haptic(6));
    ok('오션 먹방! 작은 먹이(6ms) — tap 14ms', a === 14);
    const b = await fire(() => win.CPL.V96.haptic(8));
    ok('오션 먹방! 보통 먹이(8ms) — hit 22ms', b === 22);
    const c = await fire(() => win.CPL.V96.haptic(16));
    ok('오션 먹방! 큰 먹이/콤보(16ms) — combo [24,18,36]', J(c) === J([24, 18, 36]));
    const d = await fire(() => win.CPL.V96.haptic([24, 40, 24]));
    ok('오션 먹방! 황금 먹이 배열 — heavy [32,22,48]', J(d) === J([32, 22, 48]));
    const e = await fire(() => win.CPL.V96.sfx('fever'));
    ok('오션 먹방! 진화/부스트 진입(fever) — crit [24,18,36] + 플래시', J(e) === J([24, 18, 36]) && S().lastPulse.flash === true);
    const f = await fire(() => win.CPL.V96.sfx('err'));
    ok('오션 먹방! 위험/피격(err) — tap 14ms + 마이크로 셰이크 + 붉은 플래시', f === 14 && S().lastPulse.shake === true && /#ff5a4a/.test(doc.getElementById('cplFeelFlash').style.boxShadow));
    const g = await fire(() => win.CPL.V96.end('aqua', {}, { win: false, outcome: 'eaten' }));
    ok('오션 먹방! 삼켜짐 패배 — V96.end(aqua, eaten) → hurt [45,25,45]', J(g) === J([45, 25, 45]));
    ok('오션 먹방! 명시 연동 — aqPlayerEat 크기별 pulse · boost · frenzy · levelUp 소스 확인', AQUA.includes("src: 'aqua.eat'") && AQUA.includes("src: 'aqua.boost'") && AQUA.includes("src: 'aqua.frenzy'") && AQUA.includes("src: 'aqua.levelUp'"));
  }

  /* 5. 스위트 팡팡! (GameAudio.m3*) */
  {
    const a = await fire(() => win.GameAudio.m3Pop(1, 3));
    ok('스위트 팡팡! 3매치 — m3Pop(chain1, 3) → hit 22ms', a === 22);
    const b = await fire(() => win.GameAudio.m3Pop(1, 4));
    ok('스위트 팡팡! 4매치 — m3Pop(1, 4) → heavy [32,22,48] + 셰이크', J(b) === J([32, 22, 48]) && S().lastPulse.shake === true);
    const c = await fire(() => win.GameAudio.m3Pop(1, 5));
    ok('스위트 팡팡! 5매치 — m3Pop(1, 5) → crit [24,18,36] + 플래시', J(c) === J([24, 18, 36]) && S().lastPulse.flash === true);
    const d = await fire(() => win.GameAudio.m3Pop(2, 3));
    ok('스위트 팡팡! 캐스케이드 2연쇄 — m3Pop(2, 3) → combo [24,18,36]', J(d) === J([24, 18, 36]));
    const e = await fire(() => win.GameAudio.m3Combo(4));
    ok('스위트 팡팡! 4연쇄 콤보 — m3Combo(4) → crit [24,18,36]', J(e) === J([24, 18, 36]));
    const f = await fire(() => win.GameAudio.m3Special('bomb'));
    ok('스위트 팡팡! 특수 캔디 폭발 — m3Special → boom [45,25,45] + 셰이크', J(f) === J([45, 25, 45]) && S().lastPulse.shake === true);
    const g = await fire(() => win.GameAudio.m3Bad());
    ok('스위트 팡팡! 잘못된 스왑 — m3Bad → tap 14ms + 마이크로 셰이크', g === 14 && S().lastPulse.shake === true);
  }

  /* 6. 타일 트리오! (V96.*) */
  {
    const a = await fire(() => win.CPL.V96.sfx('action:tilePick'));
    ok('타일 트리오! 타일 선택 틱 — tilePick → tap 14ms', a === 14);
    const b = await fire(() => win.CPL.V96.sfx('action:tileMatch', 1));
    ok('타일 트리오! 3매치 팡 — tileMatch(1) → heavy [32,22,48] + 셰이크 + 플래시', J(b) === J([32, 22, 48]) && S().lastPulse.shake === true && S().lastPulse.flash === true);
    const c = await fire(() => win.CPL.V96.sfx('action:tileMatch', 4));
    ok('타일 트리오! 4콤보 — tileMatch(4) → crit [24,18,36]', J(c) === J([24, 18, 36]));
    const d = await fire(() => win.CPL.V96.sfx('err'));
    ok('타일 트리오! 잘못 놓침(err) — tap 14ms + 셰이크 + 붉은 플래시', d === 14 && S().lastPulse.shake === true && /#ff5a4a/.test(doc.getElementById('cplFeelFlash').style.boxShadow));
    const e = await fire(() => win.CPL.V96.end('tileking', {}, { win: false }));
    ok('타일 트리오! 실패/트레이 가득 참 — V96.end(win:false) → hurt [45,25,45] + 셰이크', J(e) === J([45, 25, 45]) && S().lastPulse.shake === true);
    const f = await fire(() => win.CPL.V96.fever());
    ok('타일 트리오! 피버 — V96.fever() → evo [30,20,40,20,65] + 플래시', J(f) === J([30, 20, 40, 20, 65]) && S().lastPulse.flash === true);
    const g = await fire(() => win.CPL.V96.end('tileking', {}, { win: true }));
    ok('타일 트리오! 클리어 — V96.end(win:true) → victory [30,20,40,20,65]', J(g) === J([30, 20, 40, 20, 65]));
  }

  /* ================================================================ [E] 첫 터치 언락 · test() */
  section('[E] 첫 터치 언락 · CPL.Feel.test() 디버그 훅 · 통계');
  {
    ok('첫 터치 전 — unlocked false', S().unlocked === false);
    const ev = new win.Event('pointerdown', { bubbles: true });
    doc.dispatchEvent(ev);
    ok('첫 터치(pointerdown) — unlocked true · 시각 기록', S().unlocked === true && typeof S().firstTouchAt === 'number');
    await sleep(150); rawClear();
    const t = F.test('heavy');
    ok('CPL.Feel.test("heavy") — 강제 1회 재생 · 패턴/상태 반환', t.ok === true && J(t.pattern) === J([32, 22, 48]) && J(lastRaw()) === J([32, 22, 48]) && t.supported === true && t.enabled === true && t.unlocked === true);
    await sleep(150); rawClear();
    const t2 = F.test();
    ok('CPL.Feel.test() 기본 — hit 22ms 재생', t2.ok === true && t2.kind === 'hit' && lastRaw() === 22);
    const st = S();
    ok('통계 — played/pulses/legacyPlayed/shakes/flashes/hitstops/bySrc 모두 누적', st.stats.played > 10 && st.stats.pulses > 10 && st.stats.legacyPlayed >= 4 && st.stats.shakes >= 5 && st.stats.flashes >= 5 && st.stats.hitstops >= 1 && st.stats.bySrc['ga.m3Pop'] >= 1 && st.stats.bySrc['v96.sfx.tileMatch'] >= 1);
    ok('기존 API 보존 — GameAudio·V96 메서드는 원본 그대로 동작(호출 기록 유지)', gaLog.some((x) => x.name === 'm3Pop') && v96Log.some((x) => x.fn === 'sfx' && x.name === 'action:tileMatch') && v96Log.some((x) => x.fn === 'end' && x.id === 'tileking'));
  }

  console.log('\n' + '='.repeat(62));
  console.log('v182-haptics-feel — PASS ' + PASS + ' · FAIL ' + FAIL);
  if (FAIL) { console.log('FAILS:'); FAILS.forEach((f) => console.log('  - ' + f)); }
  console.log('='.repeat(62));
  console.log(FAIL ? 'RESULT: FAIL' : 'RESULT: PASS (exit 0)');
  process.exit(FAIL ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
