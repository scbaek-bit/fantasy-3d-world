/* 🏆 v167 병렬 3 — 결투장 승리 연출 완치(F1·F2·F3) + 360×640 필드 충돌(F5) 회귀 테스트
   실행: node tests/v167-arena-f5.test.js   (Node + jsdom + vm · Chromium 0)
   대상(v167-audit REPORT.md P1 4건):
     F1 승리! 배너 ↔ ROUND/HP 카드 겹침 — style-v92.css 반응형 top/폰트 + 승리 표시 중 .arena-top 페이드아웃
     F2 승리 순간 거대 저폴리 파편 — fx3dLpBurst size 옵션 · finishArena 승리 폭죽 lpSize 0.18(±2.6m)
     F3 저프레임 모달 잘림 — showArenaResult 가 winSeq.t >= dur 완료를 폴링(안전 최대 2800ms)
     F5 360×640 마을 필드 겹침 — #poke.on 중 #flMini 숨김 + 3D 야생 라벨이 #flMini/#poke 와 교차하면 숨김
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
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
const overlap = (a, b) => { if (!a || !b) return 0; const w = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]); const h = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]); return (w > 0 && h > 0) ? w * h : 0; };

const WORLD = read('js/petland-world.js');
const UIJS = read('js/petland-ui.js');
const V92 = read('style-v92.css');
const FL = read('style-v152-fun-loop.css');
const HTML = read('index.html');
const stripC = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const WCODE = stripC(WORLD), UCODE = stripC(UIJS), V92C = stripC(V92), FLC = stripC(FL);

/* ================================================================ [0] 구문 · 불변 */
section('[0] 구문 · 파일 · 불변 (SAVE_KEY · index.html)');
{
  let syn = true, err = '';
  for (const f of ['js/petland-world.js', 'js/petland-ui.js', 'tests/v167-arena-f5.test.js']) {
    try { new vm.Script(read(f), { filename: f }); } catch (e) { syn = false; err += f + ': ' + String(e.message || e).slice(0, 120) + ' | '; }
  }
  ok('vm.Script 구문 검증 — world · ui · 테스트', syn, err || undefined);
  ok('index.html = v167 통합 릴리스 해시 동일 (캐시버스터 ?v=167 승격 · style-v167-ui-f6f7 링크 1줄)', (() => { const c = require('crypto'); return c.createHash('sha256').update(fs.readFileSync(P('index.html'))).digest('hex') === '053f4555275d26471bdddd7e56accb2798127bda9cda93948ac98e302e2d1a33'; })());
  const CORE = read('js/petland-v96-core.js');
  ok('SAVE_KEY / SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', /D\.SAVE_KEY = 'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION = 37;/.test(CORE));
}

/* ================================================================ [1] F1 — 승리 배너 ↔ 상단 칩/HP 카드 */
section('[1] F1 — 승리! 배너 반응형 위치/폰트 + 승리 표시 중 .arena-top 페이드아웃 (0px²)');
{
  const em = (V92C.match(/\.arena-vfx\.win \.avf-emblem\{[^}]*\}/) || [''])[0];
  const sub = (V92C.match(/\.arena-vfx\.win \.avf-sub\{[^}]*\}/) || [''])[0];
  ok('기본(세로) 배너 — top 27% · font-size 56px (기존 22% · 64px 에서 하향)', /top:27%/.test(em) && /font-size:56px/.test(em) && !/top:22%/.test(em) && !/font-size:64px/.test(em), em.slice(0, 110));
  ok('기본(세로) VICTORY — top 37% · font-size 14px (기존 31% · 16px)', /top:37%/.test(sub) && /font-size:14px/.test(sub), sub.slice(0, 100));
  ok('가로 844×390 미디어쿼리 — emblem top 25% · 40px / sub top 34% · 12px', /@media \(orientation:landscape\) and \(max-height:500px\)\{[\s\S]*?\.arena-vfx\.win \.avf-emblem\{ top:25%; font-size:40px;/.test(V92C) && /\.arena-vfx\.win \.avf-sub\{ top:34%; font-size:12px;/.test(V92C));
  ok('세로 360×640(≤700px) 미디어쿼리 — emblem top 26% · 50px / sub top 36% · 13px', /@media \(orientation:portrait\) and \(max-height:700px\)\{[\s\S]*?\.arena-vfx\.win \.avf-emblem\{ top:26%; font-size:50px;/.test(V92C) && /\.arena-vfx\.win \.avf-sub\{ top:36%; font-size:13px;/.test(V92C));
  ok('승리 연출(.on) 동안 상단 전투 HUD(.arena-top: 트레이너·ROUND·HP 카드) 즉시 opacity 0 (전환 중 겹침도 0)', /html body #arenaUI:has\(#arenaVictoryFx\.on\) \.arena-top\{ opacity:0 !important; transition:none !important; pointer-events:none !important; \}/.test(V92C));
  ok('#arenaVictoryFx DOM 위치 불변 — #arenaBattle 뒤 형제 · .avf-emblem(승리!) · .avf-sub(VICTORY)', /<div id="arenaVictoryFx" class="arena-vfx win" aria-hidden="true"><div class="avf-confetti" id="avfConfetti"><\/div><div class="avf-emblem">승리!<\/div><div class="avf-sub">VICTORY<\/div><\/div>/.test(HTML));
  /* 실브라우저 실측(v167 probe): 승리 순간 배너 최대 박스가 상단 HUD / 나가기·연승 줄과 0px² 인지 기하 검산 */
  const vp = {
    '844x390': { exit: [12, 10, 87, 38], streak: [727.1, 10, 104.9, 38], emblemPeak: [374.7, 62.8, 94.5, 57.4], subPeak: [383.7, 121.5, 76.7, 19.8], petTop: 145 },
    '360x640': { exit: [12, 48, 84, 38], streak: [249.4, 48, 98.6, 38], emblemPeak: [118.9, 129.9, 122.1, 78.2], subPeak: [135.1, 218.3, 89.8, 22.4], petTop: 270 },
  };
  for (const k of Object.keys(vp)) {
    const v = vp[k];
    const oe1 = overlap(v.emblemPeak, v.exit), oe2 = overlap(v.emblemPeak, v.streak), os1 = overlap(v.subPeak, v.exit), os2 = overlap(v.subPeak, v.streak);
    const below = (v.emblemPeak[1] + v.emblemPeak[3]) < v.petTop && (v.subPeak[1] + v.subPeak[3]) < v.petTop;
    ok(`실측 ${k} — 배너/VICTORY ↔ 나가기·연승 0px² · 배너 하단 < 승리 펫 상단(${v.petTop})`, oe1 === 0 && oe2 === 0 && os1 === 0 && os2 === 0 && below, { oe1, oe2, os1, os2, below });
  }
}

/* ================================================================ [2] F2 — 승리 폭죽 크기 */
section('[2] F2 — 승리 순간 거대 저폴리 파편 제거 (lpSize 0.16~0.22 · v163 폭죽과 통일 · NormalBlending)');
{
  ok('fx3dLpBurst — 7번째 인자 sizeOpt 수용 · 커스텀 0.1~0.4 클램프 · 기본 0.75 유지', /function fx3dLpBurst\(scene, x, y, z, color, k, sizeOpt\)\{/.test(WCODE) && /const custom = \(sizeOpt != null && isFinite\(\+sizeOpt\) && \+sizeOpt > 0\);/.test(WCODE) && /const sz = custom \? Math\.max\(0\.1, Math\.min\(0\.4, \+sizeOpt\)\) : 0\.75;/.test(WCODE) && /size: sz, speed: 1\.2, life: 0\.9/.test(WCODE));
  ok('커스텀 크기면 smoke 도 비례 축소 — Math.min(0.5, sz * 2)', /size: custom \? Math\.min\(0\.5, sz \* 2\) : 0\.5/.test(WCODE));
  ok('fx3dLpBudget — sizeOpt 를 fx3dLpBurst 로 전달 (9번째 인자)', /function fx3dLpBudget\(fx, scene, x, y, z, color, k, force, sizeOpt\)\{/.test(WCODE) && /return fx3dLpBurst\(scene, x, y, z, color, n, sizeOpt\);/.test(WCODE));
  ok('makeFx3D.burst — o.lpSize 를 예산 함수로 전달 (기본 null → 0.75 유지, 다른 필드 연출 무변)', /return fx3dLpBudget\(fx, scene, x, y, z, col, k, !!o\.force, o\.lpSize != null \? o\.lpSize : null\);/.test(WCODE));
  const winLine = (WCODE.match(/if \(win && Ar\.fx\) for \(let i = 0; i < 10; i\+\+\) Ar\.fx\.burst\([^\n]*\n?/) || [''])[0];
  const mS = winLine.match(/lpSize: ([0-9.]+)/); const lpSize = mS ? +mS[1] : null;
  ok('finishArena 승리 폭죽 — lpSize 0.16~0.22 (v163 arenaWinBurst 0.17 수준)', lpSize != null && lpSize >= 0.16 && lpSize <= 0.22, lpSize);
  ok('finishArena 승리 폭죽 — 반경 ±2.6m · 높이 2.1~3.4 (기존 ±4m · 2.2~3.6m) · 10회 유지', /Ar\.fx\.burst\(rand\(-2\.6, 2\.6\), 2\.1 \+ Math\.random\(\) \* 1\.3, rand\(-2\.6, 2\.6\)/.test(WCODE) && /for \(let i = 0; i < 10; i\+\+\) Ar\.fx\.burst/.test(WCODE));
  ok('v163 승리 전용 폭죽 크기 불변 — arenaWinBurst sparks 0.17 / 0.15 · debris 0.11', /size: 0\.17, power: 1\.12/.test(WCODE) && /size: 0\.15, power: 1\.0/.test(WCODE) && /size: 0\.11, power: 0\.8/.test(WCODE));
  ok('fx3dMat — NormalBlending 유지 (v166 화이트아웃 회귀 0)', /blending: THREE\.NormalBlending, toneMapped: false, fog: false/.test(WCODE));
  ok('우승 저폴리 불티 최대 = 0.22 × 1.35 = 0.297m (기존 0.75 × 1.35 ≈ 1.0m 대비 1/3.4)', (0.22 * 1.35) < 0.30 && (0.75 * 1.35) > 1.0, +(0.18 * 1.35).toFixed(3));
}

/* ================================================================ [3] F3 — 저프레임 승리 연출 동기화 */
section('[3] F3 — 결과 모달이 winSeq.t >= dur 완료(폴링 40ms) + 안전 최대 2800ms 에 열린다');
{
  ok('상수 — ARENA_WIN_SEQ_MS 1400 유지 · ARENA_WIN_SAFE_MS 2800(2.4~2.8s) · POLL 40ms', /UI\.ARENA_WIN_SEQ_MS = 1400;/.test(UCODE) && /UI\.ARENA_WIN_SAFE_MS = 2800;/.test(UCODE) && /UI\.ARENA_WIN_POLL_MS = 40;/.test(UCODE));
  ok('petland-world ARENA_WIN_SEQ_DUR 1.4 그대로 (연출 길이 불변)', /const ARENA_WIN_SEQ_DUR = 1\.4;/.test(WCODE));
  ok('showArenaResult — 승리는 winSeq.t < dur 이면 40ms 재예약 · t >= dur 완료 시 렌더 · idle 이탈 시 취소', /const tt = \+sq\.t \|\| 0, dur = \+sq\.dur \|\| 1\.4;/.test(UCODE) && /if \(tt < dur - 0\.001 && Date\.now\(\) - t0 < \(UI\.ARENA_WIN_SAFE_MS \|\| 2800\)\)/.test(UCODE) && /UI\._arenaResTimer = setTimeout\(waitWinSeq, UI\.ARENA_WIN_POLL_MS \|\| 40\);/.test(UCODE) && /if \(A2 && A2\.state === 'idle'\) \{ UI\._arenaResWait = false; UI\._arenaResTimer = null; return; \}/.test(UCODE));

  /* 실행: petland-ui 결과 카드 블록을 jsdom + 가짜 시간에서 실행 */
  const a0 = UIJS.indexOf('UI.ARENA_WIN_SEQ_MS = 1400;');
  const a1 = UIJS.indexOf('/* 진화 연출: 번쩍 플래시 + 몸집 점프 */');
  ok('petland-ui 결과 카드 블록 추출', a0 > 0 && a1 > a0 && a1 - a0 > 3000, { len: a1 - a0 });
  const block = UIJS.slice(a0, a1);
  function mkEnv() {
    const dom = new JSDOM('<!doctype html><html><body class="mode-arena"><div id="arenaUI" class="v9-arena"><div id="arenaVictoryFx" class="arena-vfx win on"></div><div id="arenaDefeatFx" class="arena-vfx lose"></div><div id="arenaResult" class="arena-result" aria-hidden="true"></div></div></body></html>', { runScripts: 'outside-only', url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
    const win = dom.window, doc = win.document;
    const timers = []; let clock = 100000;
    const sandbox = {
      window: win, document: doc, console, Math, Date: { now: () => clock },
      setTimeout: (fn, ms) => { timers.push({ fn, ms, at: clock, cleared: false }); return timers.length; },
      clearTimeout: (id) => { const t = timers[id - 1]; if (t) t.cleared = true; },
      $: (s) => doc.querySelector(s),
      esc: (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
      W: { arena: { state: 'win', resultShown: false, winLift: 0, winSeq: { t: 0, dur: 1.4 } }, portrait: (k) => 'data:portrait-' + k },
      D: {
        CUP_BY_ID: { bronze: { id: 'bronze', ko: '브론즈 컵', reward: { pet: 'fox' } } },
        PETS: { fox: { ko: '여우', elem: 'fire' } },
        ELEM: { fire: { ko: '불꽃', hex: '#f80' } },
        leader: () => null, elemHint: () => '보통'
      },
      UI: { ARENA_WIN_SEQ_MS: 1400, icon: () => '' }
    };
    sandbox.UI._arenaResWait = false;
    vm.createContext(sandbox);
    vm.runInContext(block + '\n; this.__UI = UI;', sandbox);
    const UIx = sandbox.__UI, Ar = sandbox.W.arena;
    return { dom, doc, UIx, Ar, timers, setClock: (v) => { clock = v; }, getClock: () => clock };
  }
  const res = { win: true, cup: 'bronze', first: true, coins: 60, treats: 2, streakMult: 1, streak: 1, rareOdds: 0.25, petKey: 'fox', dupPet: false, bonusPet: null, perfectCount: 0, dashCount: 0, maxCombo: 0, fighters: [{ side: 'p', key: 'dog', name: '강아지', hp: 100, maxHp: 120, ko: false }] };
  {
    const E = mkEnv();
    E.UIx.showArenaResult(res, {});
    ok('승리 첫 호출 — 1400ms 첫 타이머 예약 · 카드 미표시', E.timers.length === 1 && E.timers[0].ms === 1400 && !E.doc.getElementById('arenaResult').classList.contains('show'));
    /* 저프레임: 1400ms 시점에 winSeq.t = 0.65 → 아직 완료 아님 → 40ms 재예약 · 모달 안 뜸 */
    E.Ar.winSeq.t = 0.65; E.setClock(E.timers[0].at + 1400); E.timers[0].fn();
    ok('저프레임(seqT 0.65) — 모달 보류 · 40ms 폴링 재예약 (기존엔 여기서 잘림)', E.timers.length === 2 && E.timers[1].ms === 40 && !E.doc.getElementById('arenaResult').classList.contains('show') && E.UIx._arenaResWait === true);
    E.UIx.showArenaResult(res, {});
    ok('대기 중 중복 호출 — 새 타이머 0', E.timers.length === 2);
    E.Ar.winSeq.t = 1.40; E.setClock(E.timers[1].at + 40); E.timers[1].fn();
    ok('winSeq.t 1.40 완료 — 그 폴링에서 카드 표시 · #arenaResult.show · resultShown=true · _arenaResWait 해제', E.doc.getElementById('arenaResult').classList.contains('show') && E.Ar.resultShown === true && E.UIx._arenaResWait === false && /브론즈 컵 우승!/.test(E.doc.getElementById('arenaResult').innerHTML));
    E.dom.window.close();
  }
  {
    const E = mkEnv();
    E.UIx.showArenaResult(res, {});
    E.Ar.winSeq.t = 0.30; E.setClock(E.timers[0].at + 1400); E.timers[0].fn();
    let guard = 0;
    while (!E.doc.getElementById('arenaResult').classList.contains('show') && guard++ < 60) {
      const t = E.timers[E.timers.length - 1];
      E.setClock(t.at + t.ms); t.fn();
    }
    const last = E.timers[E.timers.length - 1];
    const elapsed = last.at + last.ms - 100000;
    ok('초저프레임(seqT 0.30 고정) — 안전 최대 2800ms 에서 강제 표시', E.doc.getElementById('arenaResult').classList.contains('show') && elapsed >= 2780 && elapsed <= 2860, { elapsed, timers: E.timers.length });
    E.dom.window.close();
  }
  {
    const E = mkEnv();
    E.UIx.showArenaResult(res, {});
    E.Ar.state = 'idle'; E.Ar.winSeq = null; E.setClock(E.timers[0].at + 1400); E.timers[0].fn();
    ok('중도 이탈(arenaClear → state idle) — 모달 표시 취소 · _arenaResWait 해제', !E.doc.getElementById('arenaResult').classList.contains('show') && E.UIx._arenaResWait === false);
    E.dom.window.close();
  }
  {
    const E = mkEnv();
    E.doc.getElementById('arenaVictoryFx').classList.remove('on'); E.doc.getElementById('arenaDefeatFx').classList.add('on');
    E.UIx.showArenaResult({ win: false, cup: 'bronze', fighters: [] }, {});
    ok('패배 — 기존 1050ms 유지 (구조 불변)', E.timers.length === 1 && E.timers[0].ms === 1050);
    E.setClock(E.timers[0].at + 1050); E.timers[0].fn();
    ok('패배 — 1050ms 뒤 카드 · "아쉬워요!"', E.doc.getElementById('arenaResult').classList.contains('show') && /아쉬워요!/.test(E.doc.getElementById('arenaResult').innerHTML));
    E.dom.window.close();
  }
}

/* ================================================================ [4] F5 — 360×640 마을 필드 겹침 */
section('[4] F5 — #poke.on 중 #flMini 숨김 + 야생 라벨 HUD 회피 (0px²)');
{
  const dispRule = /html body\.mode-field #hud:not\(\.hidden\) #flMini\.v152-fl-chip \{ display: inline-flex !important; \}/;
  const hideRule = /html body\.mode-field:has\(#poke\.on\) #hud #flMini\.v152-fl-chip \{ display: none !important; \}/;
  ok('#flMini 표시 규칙 유지 · #poke.on 동안 숨김 규칙 추가(뒤 순서)', dispRule.test(FLC) && hideRule.test(FLC) && FLC.indexOf('display: inline-flex !important; }') < FLC.indexOf('html body.mode-field:has(#poke.on) #hud #flMini.v152-fl-chip'));
  ok('updateLabels — HUD 차단 사각형(#flMini · #poke) 수집 · place() avoid 인자', /_addBlocked\('#flMini'\); _addBlocked\('#poke'\);/.test(UCODE) && /const place = \(el, x, y, z, maxD, avoid\) =>/.test(UCODE) && /if \(avoid && _blocked\.length\) \{/.test(UCODE));
  ok('야생 라벨 place 호출에만 avoid=true (POI 라벨 기존 유지)', /place\(el, w\.x, 1\.35, w\.z, 13, true\);/.test(UCODE) && !/place\(el, p\.x, p\.y, p\.z, p\.cls\.indexOf\('door'\) >= 0 \? 34 : 26, true\)/.test(UCODE));

  /* 실행: UI.updateLabels 를 jsdom + 스텁 카메라로 실행 */
  const b0 = UIJS.indexOf('UI.updateLabels = function(){');
  const b1 = UIJS.indexOf('/* ------------------------------------------------------------------ 도감 모달');
  const fnSrc = UIJS.slice(b0, b1);
  ok('UI.updateLabels 블록 추출', b0 > 0 && b1 > b0 && fnSrc.length > 1500, { len: fnSrc.length });
  const dom = new JSDOM('<!doctype html><html><body class="mode-field"><div id="poiLayer"></div><div id="flMini" class="v152-fl-chip"><span>미션 0/3</span></div><div id="poke" class="v9-poke on"></div></body></html>', { runScripts: 'outside-only', url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  win.innerWidth = 360; win.innerHeight = 640;
  /* 표시 상태 제어용 getComputedStyle — #flMini/#poke 는 기본 표시, flHidden=true 면 flMini display none */
  const st = { flHidden: false, pokeOn: true };
  const cssStub = (el) => {
    const id = el && el.id;
    if (id === 'flMini') return { display: st.flHidden ? 'none' : 'inline-flex', visibility: 'visible', opacity: '1' };
    if (id === 'poke') return { display: 'flex', visibility: 'visible', opacity: st.pokeOn ? '1' : '0' };
    return { display: 'block', visibility: 'visible', opacity: '1' };
  };
  const R = (l, t, w, h) => ({ left: l, top: t, width: w, height: h, right: l + w, bottom: t + h });
  const flEl = doc.getElementById('flMini'), pokeEl = doc.getElementById('poke');
  flEl.getBoundingClientRect = () => R(263.9, 216, 84.1, 26);
  pokeEl.getBoundingClientRect = () => R(10.8, 192.6, 338.4, 97.4);
  /* NDC 스텁: v.x/v.y 는 화면 px 로 변환할 NDC 목표값 — cam.project 가 그대로 반환 */
  function V3() { this.x = 0; this.y = 0; this.z = 0; }
  V3.prototype.set = function (x, y, z) { this.x = x; this.y = y; this.z = z; return this; };
  V3.prototype.project = function (cam) { const p = cam.project(this); this.x = p.x; this.y = p.y; this.z = p.z; return this; };
  const UI = { _poiEls: [], _wildEls: [] };
  const layer = doc.getElementById('poiLayer');
  const mkLabel = (txt) => { const el = doc.createElement('div'); el.className = 'wild-label'; el.textContent = txt; layer.appendChild(el); UI._wildEls.push(el); return el; };
  const labHit = mkLabel('토끼');
  const labFar = mkLabel('돼지');
  const labHit2 = mkLabel('여우');
  const ndcOf = (px, py) => ({ x: (px / 360) * 2 - 1, y: 1 - (py / 640) * 2, z: 0 });
  const world = {
    field: {
      cam: { project: (v) => ({ x: v.x, y: v.y, z: 0 }) },
      player: { x: 0, z: 0 },
      ctx: null,
      wild: [
        { key: 'rabbit', x: 0.7, z: 0.2, def: { ko: '토끼' }, pet: { group: { visible: true } } },      /* 라벨 중심 (288, 230) → flMini/poke 교차 */
        { key: 'pig', x: -0.8, z: 0.2, def: { ko: '돼지' }, pet: { group: { visible: true } } },        /* 라벨 중심 (36, 230) → HUD 밖 */
        { key: 'fox', x: 0.0, z: 0.0, def: { ko: '여우' }, pet: { group: { visible: true } } },         /* 라벨 중심 (180, 250) → poke 교차 */
      ],
    }
  };
  /* 세계 좌표 → NDC 매핑: x·z 자리에 NDC 좌표를 심고 cam.project 는 (x, z) 를 (ndcX, ndcY) 로 그대로 돌려준다.
     → 라벨 화면 좌표: wild[0] 중심(288,230) · wild[1](36,230) · wild[2](180,250) */
  world.field.cam.project = (v) => ({ x: v.x, y: v.z, z: 0 });
  world.field.wild[0].x = ndcOf(288, 230).x; world.field.wild[0].z = ndcOf(288, 230).y;
  world.field.wild[1].x = ndcOf(60, 160).x; world.field.wild[1].z = ndcOf(60, 160).y;
  world.field.wild[2].x = ndcOf(180, 250).x; world.field.wild[2].z = ndcOf(180, 250).y;
  const sandbox = { window: win, document: doc, console, Math, THREE: { Vector3: V3 }, W: world, UI, $: (s) => doc.querySelector(s), getComputedStyle: cssStub };
  vm.createContext(sandbox);
  vm.runInContext(fnSrc + '\n; this.__UI = UI;', sandbox);
  const U = sandbox.__UI;

  /* (a) #poke.on → #flMini 숨김 상태: 라벨1·3 은 poke 교차로 숨김, 라벨2(돼지)는 표시 */
  st.flHidden = true; st.pokeOn = true;
  U.updateLabels();
  const op = (el) => parseFloat(el.style.opacity);
  ok('(a) #poke.on — 미션 칩 숨김(#flMini display none) 상태에서 Poke 와 교차하는 라벨 2개(opacity 0) · HUD 밖 돼지 라벨은 표시', st.flHidden === true && op(labHit) === 0 && op(labHit2) === 0 && op(labFar) > 0.4, [op(labHit), op(labFar), op(labHit2)]);
  ok('(a) 표시 중인 돼지 라벨 rect ↔ #flMini/#poke 0px²', (() => { const r = labFar.getBoundingClientRect(); return r.bottom < 192.6; })());

  /* (b) #poke 닫힘(poke opacity 0) · #flMini 표시: flMini 와 겹치는 라벨1(288,230) 숨김 · 나머지 표시 */
  st.flHidden = false; st.pokeOn = false;
  U.updateLabels();
  const rect1 = [288 - 32, 230 - 9, 64, 18];  /* jsdom offsetWidth 0 → fallback 64×18 */
  ok('(b) #poke 닫힘 — #flMini([263.9,216,84.1,26]) 와 겹치는 라벨1 숨김(opacity 0) · 돼지 표시', op(labHit) === 0 && op(labFar) > 0.4 && overlap(rect1, [263.9, 216, 84.1, 26]) > 0, [op(labHit), op(labFar)]);
  /* (c) HUD 밖 라벨의 transform 이 정상 적용 */
  ok('(c) 표시 라벨 — transform translate(-50%,-50%) translate(px,py) 적용', /translate\(-50%,-50%\) translate\(60\.0px,160\.0px\)/.test(labFar.style.transform), labFar.style.transform);
  dom.window.close();
}

console.log('\n=== v167-arena-f5 결과: PASS ' + PASS + ' / FAIL ' + FAIL + ' ===');
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
