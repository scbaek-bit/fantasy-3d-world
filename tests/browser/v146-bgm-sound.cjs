// v146 병렬 4 — 음악(BGM) 무음 버그 근본 수정 실브라우저(headless Chromium) 검증 (#65250)
// 실행 (저장소 루트에서 로컬 정적 서버를 띄운 뒤):
//   python3 -m http.server 8794 >/dev/null 2>&1 &  SERVER_PID=$!
//   GAME_URL=http://127.0.0.1:8794/index.html node tests/browser/v146-bgm-sound.cjs ; kill $SERVER_PID
//
// 시나리오 A (재방문 세션 · 오프닝 스킵): sessionStorage 'pp-opening-seen-v143'=1 → startTitle 미호출 상태에서
//   타이틀 빈 곳을 한 번 탭(시작하기/소리 버튼 아님) → _wake 만으로 BGM 이 실제 스케줄(barsPlayed > 0)되고
//   AudioContext running · 버스 게인 > 0 · 시간 경과 후 barsPlayed 누적.
// 시나리오 B (첫 방문 · 오프닝 재생): 제스처 전 startTitle 이 만든 pending resume 락이 있어도
//   오프닝을 탭으로 건너뛰는 첫 제스처에서 running 복구 → BGM 재생 → 시작하기 탭 → 필드 진입 후에도 BGM 유지.
'use strict';
const fs = require('fs');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && fs.existsSync('/workspace/.pw-browsers')) process.env.PLAYWRIGHT_BROWSERS_PATH = '/workspace/.pw-browsers';
if (!process.env.LD_LIBRARY_PATH && fs.existsSync('/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu')) process.env.LD_LIBRARY_PATH = '/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu';
if (!process.env.TMPDIR && fs.existsSync('/workspace/tmp')) process.env.TMPDIR = '/workspace/tmp';
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('playwright-core')); }

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : JSON.stringify(detail)); }
  else { FAIL++; FAILS.push(name + ' ' + JSON.stringify(detail || '')); console.log('  FAIL', name, JSON.stringify(detail)); }
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const GAME_URL = process.env.GAME_URL || 'http://127.0.0.1:8794/index.html';
const ONLY = process.env.ONLY || '';
const T0 = Date.now(); const log = (...a) => console.log('  · [' + (((Date.now() - T0) / 1000).toFixed(1)) + 's]', ...a);

async function openPage(browser, preSeen) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, locale: 'ko-KR', colorScheme: 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' && !/WebGL|GPU stall|THREE\.WebGLProgram|VALIDATE_STATUS|Failed to load resource/i.test(m.text())) errors.push('CON ' + m.text().slice(0, 200)); });
  if (preSeen) await page.addInitScript(() => { try { sessionStorage.setItem('pp-opening-seen-v143', '1'); } catch (e) { } });
  await page.goto(GAME_URL, { waitUntil: 'domcontentloaded', timeout: 90000 });
  log('goto done · waiting ready…');
  await page.waitForFunction(() => !!(window.CPL && CPL.app && CPL.app.ready === true && document.getElementById('loading') && document.getElementById('loading').classList.contains('done')), null, { timeout: 150000 });
  log('ready + loading done');
  await sleep(400);
  return { ctx, page, errors };
}

async function audioState(page) {
  return page.evaluate(() => {
    const F = window.FANTASY; const s = F && F.state ? F.state() : {};
    const a = (window.GameAudio && window.GameAudio.status) ? window.GameAudio.status() : (s.audio || null);
    const bi = (window.GameAudio && window.GameAudio.bgmInfo) ? window.GameAudio.bgmInfo() : null;
    return { mode: CPL.app.mode, started: CPL.app.started, unlocked: a && a.unlocked, muted: a && a.muted, state: a && a.state, bgm: a && a.bgm, bi: bi, musicGain: a && a.musicGain, masterGain: a && a.masterGain, opening: !!(CPL.V143 && CPL.V143.opening && CPL.V143.opening.playing) };
  });
}

(async function main() {
  /* Playwright 기본 인자(--autoplay-policy=no-user-gesture-required)를 빼고 실제 모바일처럼 '제스처 전 자동재생 차단' 정책으로 띄운다 */
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, ignoreDefaultArgs: ['--autoplay-policy=no-user-gesture-required'], args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--disable-gpu-watchdog', '--disable-dev-shm-usage', '--mute-audio', '--autoplay-policy=document-user-activation-required'] });
  try {
    /* ---------------- 시나리오 A: 재방문 세션(오프닝 스킵) — 타이틀 빈 곳 한 번 탭만으로 BGM ---------------- */
    if (!ONLY || ONLY === 'A') {
    console.log('\n[A] 재방문 세션(오프닝 스킵) — startTitle 미호출 상태에서 타이틀 빈 곳 첫 탭 → BGM 재생');
    {
      const { ctx, page, errors } = await openPage(browser, true);
      const before = await audioState(page);
      ok('A0. 로드 직후(터치 전): 오프닝 스킵 상태 · BGM 스케줄 0 · unlocked false', before.opening === false && before.bi.started === false && before.bi.barsPlayed === 0 && before.bi.mood === null && before.unlocked === false, { opening: before.opening, started: before.bi.started, bars: before.bi.barsPlayed, unlocked: before.unlocked, state: before.state });
      // 타이틀 왼쪽 빈 곳(시작하기·소리·전체화면 버튼 아님)을 한 번 클릭 = 실제 유저 제스처(pointerdown→…→click)
      await page.mouse.click(18, 420);
      await sleep(250);
      const after = await audioState(page);
      ok('A1. 첫 탭(_wake): AudioContext running · unlocked · muted 아님', after.state === 'running' && after.unlocked === true && after.muted === false && after.mode === 'title', { state: after.state, unlocked: after.unlocked, muted: after.muted, mode: after.mode });
      ok('A2. startTitle 없이 bgmStarted=true · mood plaza · scheduled true · barsPlayed ≥ 1', after.bi.started === true && after.bi.mood === 'plaza' && after.bgm.scheduled === true && after.bi.barsPlayed >= 1, { started: after.bi.started, mood: after.bi.mood, name: after.bi.name, scheduled: after.bgm.scheduled, barsPlayed: after.bi.barsPlayed });
      const bars1 = after.bi.barsPlayed;
      await sleep(1700); /* 1.35초 페이드인 완료 대기 */
      const fade = await audioState(page);
      ok('A3. 페이드인 완료(1.7초): 버스 게인 > 0.1 · env 1 도달 · musicGain 0.6(설정값) · masterGain 0.92 (무음 아님)', fade.bgm.gain > 0.1 && fade.bgm.env === 1 && Math.abs(fade.musicGain - 0.6) < 0.02 && fade.masterGain === 0.92, { gain: fade.bgm.gain, env: fade.bgm.env, mg: fade.musicGain, master: fade.masterGain });
      await sleep(2200); /* plaza 1마디 = 2.93초 — 다음 마디가 실제로 이어 스케줄되는지 (총 4.15초) */
      const later = await audioState(page);
      ok('A4. 시간 경과 후에도 running · barsPlayed 누적 증가(≥ ' + (bars1 + 1) + ') · bar 진행', later.state === 'running' && later.bi.barsPlayed >= bars1 + 1 && later.bi.bar >= bars1 + 1, { before: bars1, after: later.bi.barsPlayed, bar: later.bi.bar, state: later.state });
      ok('A5. 페이지 오류 0', errors.length === 0, errors.slice(0, 3));
      await ctx.close();
    }
    }

    /* ---------------- 시나리오 B: 첫 방문(오프닝 재생) → 탭으로 건너뛰기 → 시작하기 → 필드 ---------------- */
    if (!ONLY || ONLY === 'B') {
    console.log('\n[B] 첫 방문(오프닝 재생) — 제스처 전 startTitle pending 락 → 오프닝 탭 건너뛰기 → 시작하기 → 필드 BGM');
    {
      const { ctx, page, errors } = await openPage(browser, false);
      await page.waitForFunction(() => !!(window.CPL && CPL.V143 && CPL.V143.opening && CPL.V143.opening.playing), null, { timeout: 15000 }).catch(() => { });
      await sleep(350);
      const before = await audioState(page);
      /* 참고: headless 셸은 모바일처럼 제스처 전 자동재생을 차단하지 않아 제스처 전에도 running 일 수 있다.
         '제스처 전 resume 이 묶인 채(suspended) 남는' 실기기 차단 시나리오는 Node 테스트 2-b·2-c 가 가짜 AC 로 검증한다. */
      ok('B0. 오프닝 재생 중: startTitle 이 bgmStarted=true (ctx 상태는 headless 정책에 따라 suspended|running)', before.opening === true && before.bi.started === true && (before.state === 'suspended' || before.state === 'running' || before.state === null), { opening: before.opening, started: before.bi.started, state: before.state, bars: before.bi.barsPlayed });
      await page.mouse.click(195, 300); /* 오프닝 아무 곳이나 탭 = 건너뛰기 + 첫 유저 제스처 */
      await sleep(350);
      const after = await audioState(page);
      ok('B1. 오프닝 탭 건너뛰기(_wake): running 복구 · unlocked · 오프닝 종료', after.state === 'running' && after.unlocked === true && after.opening === false && after.bi.barsPlayed >= 1 && after.bgm.scheduled === true, { state: after.state, unlocked: after.unlocked, opening: after.opening, bars: after.bi.barsPlayed, mood: after.bi.mood });
      ok('B2. 타이틀 BGM 게인 > 0.1 (실제 소리 버스 살아 있음)', after.bgm.gain > 0.1 && after.bgm.env === 1, { gain: after.bgm.gain, env: after.bgm.env });
      // 시작하기 탭 → 크리에이터 스킵(creatorDone) → beginField → 필드 BGM 유지
      await page.evaluate(() => { try { CPL.game.creatorDone = true; } catch (e) { } });
      await page.waitForFunction(() => { const b = document.getElementById('btnStart'); return !!(b && !b.disabled && b.getClientRects().length); }, null, { timeout: 10000 });
      await page.click('#btnStart', { force: true }); /* pp-pulse 애니메이션 중이라 stability 검사 건너뜀 — 실제 마우스 클릭 이벤트는 그대로 */
      await page.waitForFunction(() => window.CPL && CPL.app && CPL.app.mode === 'field', null, { timeout: 45000 });
      await sleep(900);
      const field = await audioState(page);
      ok('B3. 시작하기 → 필드 진입: mode field · running · BGM scheduled · barsPlayed ≥ 1', field.mode === 'field' && field.state === 'running' && field.bgm.scheduled === true && field.bi.barsPlayed >= 1 && field.bgm.gain > 0.1, { mode: field.mode, state: field.state, mood: field.bi.mood, name: field.bi.name, bars: field.bi.barsPlayed, gain: field.bgm.gain });
      ok('B4. 필드 BGM 무드가 유효 곡(plaza/forest/lake/citadel/dungeon/arena/arcade/night/snow/aqua…)', typeof field.bi.name === 'string' && field.bi.name.length > 0 && field.bi.mood !== 'silent', { mood: field.bi.mood, name: field.bi.name });
      await sleep(2500);
      const field2 = await audioState(page);
      ok('B5. 필드에서 2.5초 뒤에도 running · barsPlayed 정지 0', field2.state === 'running' && field2.bi.barsPlayed >= field.bi.barsPlayed && field2.bgm.scheduled === true, { before: field.bi.barsPlayed, after: field2.bi.barsPlayed, state: field2.state });
      ok('B6. 페이지 오류 0', errors.length === 0, errors.slice(0, 3));
      await ctx.close();
    }
    }
  } finally {
    await browser.close();
  }
  console.log('\n============================');
  console.log('v146-bgm-sound RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
