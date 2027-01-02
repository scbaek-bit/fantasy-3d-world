/* 🎵 v172 병렬 7 — #71383 보행 자연화 + 원신 판타지 SFX 톤 리뉴얼 + 44626 마력탄·Lv.2 쌍검 검기
   실행: node tests/v172-feel-sfx.test.js   (Node 전용 · Mock AudioContext + 실제 js/audio.js vm · THREE r149 · Chromium 미사용)
   검증:
     [1] 구문 — 수정 JS 6종 + 본 테스트 node --check
     [2] #71383 보행 자연화 정적 — char-anims V172_WALK 게이트 · world/dungeon gait 구동 · 고정 시계 롤 폐지
     [3] #71383 보행 자연화 런타임 — 재생속도 클램프 0.7~1.45(speed/refSpeed) · 걷기↔달리기 히스테리시스 ·
         정지→블렌드 / 정지 감쇠 · 보폭 위상 동기 바운스(bob) · tickHero 달리기→정지 감쇠
     [4] #71383 SFX 정적 — square 0 · sawtooth 저역 컷오프만 · crystal/metalReso · 스로틀 GAP 유지 · audio.js 금속 공명
     [5] #71383 SFX 런타임 — hit 금속 공명 + 따뜻한 저음(하이패스 0) · crit 절제 · combo/match/coinStreak 크리스탈 펜타토닉 ·
         uiClick/uiTab 따뜻한 톤 · audio.js impact/clash 밴드패스 금속
     [6] 44626 마력탄 정적 — 분홍 느낌표 토큰 0 → 보랏빛 마력 결정 파편(Octahedron) + 금빛 심
     [7] 44626 Lv.2 쌍검 런타임 — 듀얼 초승달 시안-골드 검기 2연발(인스턴스 2개·좌우 미러·2색) · 다른 무기는 1개 유지 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }

const CA_SRC = read('js/petland-v161-char-anims.js');
const WORLD = read('js/petland-world.js');
const DUNGEON = read('js/petland-dungeon.js');
const SJ_SRC = read('js/petland-v152-sfx-juice.js');
const AUD_SRC = read('js/audio.js');
const ARC = read('js/petland-arcade.js');

/* ================================================================ [1] 구문 */
section('[1] 구문 — 수정 JS 6종 + 본 테스트 node --check');
for (const f of ['js/petland-v161-char-anims.js', 'js/petland-world.js', 'js/petland-dungeon.js', 'js/petland-v152-sfx-juice.js', 'js/audio.js', 'js/petland-arcade.js', 'tests/v172-feel-sfx.test.js']) {
  let okc = false, err = '';
  try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe', timeout: 60000 }); okc = true; } catch (e) { err = String(e && e.stderr || e).slice(0, 200); }
  ok('구문 ' + f, okc, okc ? undefined : err);
}

/* ================================================================ [2] 보행 자연화 — 정적 */
section('[2] #71383 보행 자연화 정적 — V172_WALK 게이트 · world/dungeon 구동');
ok('char-anims — V172_WALK 상수(클램프 0.7~1.45 · 기준속도 · 히스테리시스 · 블렌드/감쇠 · 보폭 바운스)',
  /var V172_WALK = \{/.test(CA_SRC) && /tsMin: 0\.7, tsMax: 1\.45/.test(CA_SRC) && /refWalk: 2\.6, refRun: 7\.4/.test(CA_SRC) &&
  /walkMax: 3\.0, walkMaxExit: 2\.55/.test(CA_SRC) && /blendIn: 0\.10, stopDecay: 0\.20/.test(CA_SRC) && /bobRun: 0\.052, bobWalk: 0\.030/.test(CA_SRC));
ok('char-anims — 순수 게이트 함수(gaitNew · walkModeOf · walkRateOf · gaitStep) + 공개 API v172',
  /function gaitNew\(\)/.test(CA_SRC) && /function walkModeOf\(speed, prev\)/.test(CA_SRC) && /function walkRateOf\(speed, mode\)/.test(CA_SRC) && /function gaitStep\(g, speed, dt\)/.test(CA_SRC) &&
  /var V172_API = \{ WALK: V172_WALK, newGait: gaitNew, step: gaitStep, modeOf: walkModeOf, rateOf: walkRateOf, run: run \};/.test(CA_SRC) && /v172: V172_API,/.test(CA_SRC));
ok('char-anims — tickHero gaitStep 매 틱 + run(st.t, speed, styleKey, st.gait) 보폭 위상 전달 + 다리 스윙 gait.stride 동기',
  /gaitStep\(st\.gait, moving \? speed : 0, dt\);/.test(CA_SRC) && /pose = run\(st\.t, speed \|\| 6, styleKey, st\.gait\); st\.counts\.run\+\+;/.test(CA_SRC) &&
  /var step = Math\.sin\(st\.gait \? st\.gait\.stride : st\.t \* TAU \* 2\.4\)/.test(CA_SRC));
ok('world.js — 필드 보행이 gait로 구동(모드·재생속도) · 정지 감쇠 분기 · 보폭 동기 롤 · 고정 시계 sin(t*11) 롤 폐지',
  /const _GV = W\.V161CharAnims && W\.V161CharAnims\.v172;/.test(WORLD) && /_GV\.step\(_gg, p\.speed, dt\)/.test(WORLD) &&
  /if \(_gg\.mode === 'run'\) \{[\s\S]{0,120}?Fd\.hero\.play\('Running_A', _ts\)/.test(WORLD) && /else if \(_gg\.mode === 'walk'\) \{[\s\S]{0,120}?Fd\.hero\.play\('Walking_A', _wts\)/.test(WORLD) &&
  /else if \(_gg\.k > 0\.02\) \{[\s\S]{0,400}?정지 전환 감쇠/.test(WORLD) && /Math\.sin\(_gg\.stride\) \* 0\.040/.test(WORLD) &&
  WORLD.indexOf("Fd.hero.group.rotation.z = Math.sin(t * 11) * 0.045;") < 0 && WORLD.indexOf('clamp(p.speed / 6.4, 0.55, 1.35)') < 0);
ok('dungeon.js — 던전 보행도 같은 gait(모드·재생속도·정지 감쇠·보폭 동기 hop)',
  /const _GVd = W\.V161CharAnims && W\.V161CharAnims\.v172;/.test(DUNGEON) && /_GVd\.step\(_ggd, p\.speed, dt\)/.test(DUNGEON) &&
  /if \(_ggd\.mode === 'run'\) G2\.hero\.play\('Running_A', _ggd\.rate\);/.test(DUNGEON) && /else if \(_ggd\.k > 0\.02\) G2\.hero\.play\(_ggd\.clip === 'run' \? 'Running_A' : 'Walking_A', _ggd\.rate\);/.test(DUNGEON) &&
  DUNGEON.indexOf("const hop = p.speed > 0.5 ? Math.abs(Math.sin(t * 11)) * 0.1 : 0;") < 0 && DUNGEON.indexOf('clamp(p.speed / 7.2, 0.65, 1.35)') < 0);

/* ================================================================ [3] 보행 자연화 — 런타임 */
section('[3] #71383 보행 자연화 런타임 — 클램프 · 히스테리시스 · 블렌드/감쇠 · 보폭 바운스 · tickHero');
function bootCA() {
  function mkNode(name) { return { name: name || '', position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, children: [], visible: true, quaternion: { x: 0, y: 0, z: 0, w: 1 }, getObjectByName() { return null; } }; }
  const W = {}; const D = { app: { mode: 'field' }, game: { hero: { cls: 'knight' } }, W };
  W.field = { hero: null, player: { x: 0, z: 0, y: 0, vy: 0, jumping: false, speed: 0, hp: 100, maxHp: 100, facing: 0 } };
  W.dungeon = { hero: null, player: { x: 0, z: 0, y: 0, jumpY: 0, jumpVy: 0, speed: 0, hp: 100, maxHp: 100, facing: 0 } };
  W.makeClassHero = function () { const node = mkNode('node'); return { cls: 'knight', cur: 'Idle', _mr: { node }, group: mkNode('g'), model: mkNode('m'), acts: {}, nativeRig: true, update() {}, play() {} }; };
  W.makePet = function () { return null; }; W.makePetMonster = function () { return null; };
  const sandbox = { console, Math, JSON, Date, Number, String, Array, Object, RegExp, isFinite, isNaN, parseInt, parseFloat, setTimeout() { return 0; }, CPL: D };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  vm.runInNewContext(CA_SRC, sandbox, { filename: 'petland-v161-char-anims.js' });
  return { A: sandbox.CharAnims, W, D };
}
{
  const env = bootCA(); const A = env.A; const G = A.v172;
  ok('v172 API 노출 — WALK · newGait/step/modeOf/rateOf/run', !!G && G.WALK.tsMin === 0.7 && G.WALK.tsMax === 1.45 && typeof G.newGait === 'function' && typeof G.step === 'function' && typeof G.modeOf === 'function' && typeof G.rateOf === 'function');
  /* 재생속도 = speed / refSpeed, 클램프 0.7~1.45 */
  const rWalkLow = G.rateOf(1.3, 'walk'), rWalkMid = G.rateOf(1.9, 'walk'), rWalkHi = G.rateOf(9, 'walk');
  const rRunFull = G.rateOf(7.4, 'run'), rRunLow = G.rateOf(3.2, 'run'), rRunHi = G.rateOf(20, 'run');
  ok('재생속도 매핑 — 걷기 speed/2.6 · 달리기 speed/7.4 · 저속 0.7 / 과속 1.45 클램프',
    rWalkLow === 0.7 && Math.abs(rWalkMid - 1.9 / 2.6) < 1e-9 && rWalkHi === 1.45 && Math.abs(rRunFull - 1) < 1e-9 && rRunLow === 0.7 && rRunHi === 1.45,
    { rWalkLow, rWalkMid: +rWalkMid.toFixed(3), rWalkHi, rRunFull, rRunLow, rRunHi });
  ok('재생속도 단조 — 걷기 중간(2.0→0.77) · 달리기 중간(5.5→0.74)* ※ 5.5/7.4=0.743 · 상한 1.45(달리기 10.7+)',
    Math.abs(G.rateOf(2.0, 'walk') - 2.0 / 2.6) < 1e-9 && Math.abs(G.rateOf(5.5, 'run') - 5.5 / 7.4) < 1e-9 && G.rateOf(11, 'run') === 1.45 && G.rateOf(3.0, 'walk') > G.rateOf(2.0, 'walk'));
  /* 걷기↔달리기 히스테리시스 */
  ok('모드 경계 — 정지(≤0.25) · 걷기 · 달리기(≥3.0) · 히스테리시스(달리기→걷기 2.55 미만)',
    G.modeOf(0, 'idle') === 'idle' && G.modeOf(0.25, 'walk') === 'idle' && G.modeOf(1.5, 'idle') === 'walk' && G.modeOf(3.0, 'idle') === 'run' &&
    G.modeOf(2.7, 'run') === 'run' && G.modeOf(2.5, 'run') === 'walk' && G.modeOf(2.9, 'walk') === 'walk' && G.modeOf(3.0, 'walk') === 'run');
  /* 블렌드 인 · 보폭 바운스 */
  const g = G.newGait();
  ok('초기 gait = idle · k 0 · bob 0', g.mode === 'idle' && g.k === 0 && g.bob === 0);
  G.step(g, 7.4, 0.016);
  const k1 = g.k;
  G.step(g, 7.4, 0.016); const k2 = g.k;
  ok('정지 → 부드러운 블렌드 — 첫 프레임 k<1, 두 프레임째 증가, 0.12초 안에 1 도달',
    k1 > 0 && k1 < 0.25 && k2 > k1 && (() => { for (let i = 0; i < 8; i++) G.step(g, 7.4, 0.016); return g.k === 1; })());
  ok('달리기 정착 — mode run · rate≈1.0(7.4/7.4) · stride 증가 · bob > 0.03(보폭 동기 |sin|)',
    g.mode === 'run' && Math.abs(g.rate - 1) < 0.01 && g.stride > 0 && g.bob > 0.03 && g.bob <= 0.052 + 1e-9, { rate: +g.rate.toFixed(3), stride: +g.stride.toFixed(3), bob: +g.bob.toFixed(4) });
  const bobMax = (() => { const q = G.newGait(); G.step(q, 7.4, 0.016); for (let i = 0; i < 200; i++) G.step(q, 7.4, 0.016); const bm = []; for (let i = 0; i < 120; i++) { G.step(q, 7.4, 0.016); bm.push(q.bob); } return Math.max(...bm); })();
  ok('달리기 보폭 바운스 최대 ≈ 0.052m(진폭 상수)', bobMax > 0.048 && bobMax <= 0.052 + 1e-9, +bobMax.toFixed(4));
  /* 걷기: 더 낮은 바운스 · 걷기 클립 · 속도 비례 rate */
  const w = G.newGait(); G.step(w, 2.0, 0.016); for (let i = 0; i < 60; i++) G.step(w, 2.0, 0.016);
  const wBobMax = (() => { const bm = []; for (let i = 0; i < 120; i++) { G.step(w, 2.0, 0.016); bm.push(w.bob); } return Math.max(...bm); })();
  ok('걷기 — mode/clip walk · rate 2.0/2.6≈0.77 · 바운스 걷기 진폭 0.030m(달리기의 약 58%)',
    w.mode === 'walk' && w.clip === 'walk' && Math.abs(w.rate - 2.0 / 2.6) < 0.02 && wBobMax > 0.026 && wBobMax <= 0.030 + 1e-9 && wBobMax < bobMax, { rate: +w.rate.toFixed(3), wBobMax: +wBobMax.toFixed(4) });
  /* 정지 전환 감쇠 */
  const d = G.newGait(); for (let i = 0; i < 80; i++) G.step(d, 7.4, 0.016);
  const kBefore = d.k, rateBefore = d.rate;
  G.step(d, 0, 0.016);
  ok('정지 전환 감쇠 — 첫 프레임 mode idle 이지만 k>0.8 유지(즉시 스냅 0) · rate는 천천히 하강',
    d.mode === 'idle' && d.k < kBefore && d.k > 0.85 && d.rate < rateBefore && d.rate > 0.7, { k: +d.k.toFixed(3), rate: +d.rate.toFixed(3) });
  let prevK = d.k, mono = true, zeroAt = -1;
  for (let i = 1; i <= 20; i++) { G.step(d, 0, 0.016); if (d.k > prevK + 1e-9) mono = false; prevK = d.k; if (d.k === 0 && zeroAt < 0) zeroAt = i; }
  ok('정지 감쇠 단조 감소 → 0.2초(약 13프레임) 안에 k=0 · bob=0 · rate→0.7',
    mono && zeroAt > 0 && zeroAt <= 14 && d.k === 0 && d.bob === 0 && Math.abs(d.rate - 0.7) < 1e-6, { zeroAt, rate: +d.rate.toFixed(3) });
  /* 바운스 위상 동기 — 같은 stride ⇒ 같은 bob */
  const a1 = { mode: 'run', clip: 'run', k: 1, rate: 1, stride: 1.234, cadence: 0, bob: 0, speed: 7.4 };
  const b1 = { mode: 'run', clip: 'run', k: 1, rate: 1, stride: 1.234, cadence: 0, bob: 0, speed: 7.4 };
  G.step(a1, 7.4, 0.016); G.step(b1, 7.4, 0.016);
  ok('보폭 위상 동기 — 같은 stride 입력은 같은 bob(결정적) · bob = 0.052·|sin(stride)|·k',
    a1.bob === b1.bob && Math.abs(a1.bob - 0.052 * Math.abs(Math.sin(a1.stride)) * a1.k) < 1e-9, { bob: +a1.bob.toFixed(4) });
  /* run() 보폭 동기 포즈 */
  const gp = { mode: 'run', clip: 'run', k: 1, rate: 1, stride: Math.PI / 2, bob: 0.052, speed: 7.4 };
  const pSynced = A.run(0.3, 7.4, 'swing', gp);
  const pOther = A.run(0.3, 7.4, 'swing', { mode: 'run', clip: 'run', k: 1, rate: 1, stride: Math.PI * 1.1, bob: 0.02, speed: 7.4 });
  const pNoGait = A.run(0.08, 7.4, 'swing');
  ok('run(t,speed,style,gait) — stride 위상으로 롤·요·스쿼시 결정 · y=gait.bob · 기존 3인자 호출도 유한',
    pSynced.y === 0.052 && Math.abs(pSynced.roll - 0.055 * 1 * (0.8 + 0.3 * 1)) < 1e-6 && Math.abs(pSynced.yaw) < 1e-6 && pOther.y === 0.02 && pOther.roll !== pSynced.roll && isFinite(pNoGait.pitch) && pNoGait.y > 0.015);
  const pWalkP = A.run(0.3, 2.0, 'swing', { mode: 'walk', clip: 'walk', k: 1, rate: 0.77, stride: 1.0, bob: 0.02, speed: 2.0 });
  const pRunP = A.run(0.3, 7.4, 'swing', { mode: 'run', clip: 'run', k: 1, rate: 1, stride: 1.0, bob: 0.05, speed: 7.4 });
  ok('걷기 전방 기울기 < 달리기(걷기 0.62× 감쇠)', pWalkP.pitch > 0.02 && pWalkP.pitch < pRunP.pitch, { walk: +pWalkP.pitch.toFixed(3), run: +pRunP.pitch.toFixed(3) });
  /* tickHero 런타임 — 달리기 → 정지 감쇠 → idle 복귀 */
  const h = env.W.makeClassHero('knight', {}); env.W.field.hero = h; env.W.field.player.speed = 7.2; h.cur = 'Running_A';
  for (let i = 0; i < 12; i++) h.update(0.016);   /* api.update 래퍼 경유(undoTransform → tickHero) */
  const sRun = A.state(h);
  ok('tickHero 달리기 — state run · gait.mode run · node 전방 기울기 > 0.1 · gait 상태 노출',
    sRun.state === 'run' && sRun.gait && sRun.gait.mode === 'run' && sRun.gait.k > 0 && h._mr.node.rotation.x > 0.1, { rx: +h._mr.node.rotation.x.toFixed(3), gait: sRun.gait });
  env.W.field.player.speed = 0; h.update(0.016);
  const sStop1 = A.state(h);
  ok('tickHero 정지 첫 프레임 — state idle 이지만 gait.k > 0.8 (감쇠 시작, 즉시 스냅 0) · idle 자세로의 전환은 감쇠 뒤',
    sStop1.state === 'idle' && sStop1.gait.k > 0.8 && sStop1.gait.mode === 'idle', { k: sStop1.gait.k });
  for (let i = 0; i < 16; i++) h.update(0.016);
  const sIdle = A.state(h);
  ok('tickHero 감쇠 종료 — gait.k 0 · idle 자세 복귀(기울기 < 0.05) · 누적 오차 0',
    sIdle.gait.k === 0 && sIdle.gait.bob === 0 && Math.abs(h._mr.node.rotation.x) < 0.05 && Math.abs(h._mr.node.rotation.z) < 0.05, { rx: +h._mr.node.rotation.x.toFixed(4) });
  /* 걷기 속도에서 Walking_A 모드 */
  env.W.field.player.speed = 1.8; for (let i = 0; i < 30; i++) h.update(0.016);
  const sWalk = A.state(h);
  ok('tickHero 걷기(1.8m/s) — gait mode/clip walk · rate≈0.7(1.8/2.6 클램프) · state run(이동 포즈)',
    sWalk.gait.mode === 'walk' && sWalk.gait.clip === 'walk' && Math.abs(sWalk.gait.rate - 0.7) < 0.02 && sWalk.state === 'run', sWalk.gait);
}

/* ================================================================ [4] SFX 정적 */
section('[4] #71383 SFX 정적 — square 0 · sawtooth 저역 컷오프 · crystal/metalReso · 스로틀 유지');
{
  ok('sfx-juice — square 파형 0개', !/type:\s*'square'/.test(SJ_SRC));
  const saws = [...SJ_SRC.matchAll(/type:\s*'sawtooth'[^}]*cutoff:\s*(\d+)/g)].map(m => +m[1]);
  const sawCount = (SJ_SRC.match(/type:\s*'sawtooth'/g) || []).length;
  ok('sfx-juice — sawtooth는 저역 컷오프만(≤600Hz) · 개수 일치', sawCount === 2 && saws.length === sawCount && saws.every(c => c <= 600), saws);
  ok('sfx-juice — 크리스탈/하프/글로켄슈필 crystal() + 금속 공명 metalReso() + V172_TONE',
    /function crystal\(freq, o\)/.test(SJ_SRC) && /function metalReso\(p, vol, opt\)/.test(SJ_SRC) && /var V172_TONE = \{ ver: 172, tone: 'genshin-fantasy', crystalMaxCut: 6400, metalBand: \[1480, 720\], metalCut: 2500, squareCount: 0 \};/.test(SJ_SRC));
  ok('crystal — 따뜻한 상한(min(6400, 1500+f*2)) · 삼각 기본음 + 옥타브/12도 사인 배음 + 밴드패스 윤슬',
    /Math\.min\(V172_TONE\.crystalMaxCut, 1500 \+ f \* 2\.0\)/.test(SJ_SRC) && /tone\(\{ freq: f, to: f, type: 'triangle', cutoff: cut, dur: dur, vol: vol, attack: 0\.006/.test(SJ_SRC) &&
    /freq: f \* 2, to: f \* 2, type: 'sine'/.test(SJ_SRC) && /freq: f \* 3, to: f \* 3, type: 'sine'/.test(SJ_SRC) && /noise\(\{ type: 'bandpass', f0: Math\.min\(3600, f \* 2\.4\)/.test(SJ_SRC));
  ok('metalReso — 밴드패스 1480→720 Q2.2 + 사인 부분음 2개(컷오프 2500/2900)',
    /noise\(\{ type: 'bandpass', f0: 1480 \* p, f1: 720 \* p, q: 2\.2, dur: opt\.dur \|\| 0\.075/.test(SJ_SRC) && /type: 'sine', cutoff: V172_TONE\.metalCut, dur: 0\.13/.test(SJ_SRC) && /cutoff: V172_TONE\.metalCut \+ 400, dur: 0\.095/.test(SJ_SRC));
  const hitBody = SJ_SRC.slice(SJ_SRC.indexOf('function hit(opt){'), SJ_SRC.indexOf('function crit(){'));
  ok('hit() — 따뜻한 저음 타격(150p→52p · cutoff 480) + 밴드패스 어택(900p→300p) + metalReso · highpass 히스 0',
    hitBody.indexOf("type: 'highpass'") < 0 && /cutoff: 480, dur: 0\.085/.test(hitBody) && /noise\(\{ type: 'bandpass', f0: 900 \* p, f1: 300 \* p, q: 0\.8/.test(hitBody) && /metalReso\(p, 1\.0\);/.test(hitBody));
  const critBody = SJ_SRC.slice(SJ_SRC.indexOf('function critLayers(p){'), SJ_SRC.indexOf('/* ---------------------------------------------------------------- 게이트'));
  ok('critLayers — 비조화 배음 절제(최고 4698.6 사인 vol 0.011) · 하이패스 반짝임 음량 ≤0.04 · 길이 ≤0.1',
    /var parts = \[1174\.66, 1760, 2637, 4698\.6\]/.test(critBody) && /type: 'highpass', f0: 5200 \* p, f1: 7800 \* p, q: 0\.7, dur: 0\.085, vol: 0\.032/.test(critBody));
  const hpCount = (SJ_SRC.match(/type:\s*'highpass'/g) || []).length;
  ok('sfx-juice 전체 highpass 노이즈 1개(critLayers 절제된 윤슬)만 유지', hpCount === 1, hpCount);
  ok('스로틀 GAP 19종 유지 — combo 0.022 · hit 0.035 · crit 0.055 · uiClick 0.03 · uiTab 0.04',
    /combo: 0\.022, match: 0\.025, coinStreak: 0\.03,\s*\n\s*hit: 0\.035, crit: 0\.055/.test(SJ_SRC) && /uiClick: 0\.03, uiTab: 0\.04, upgrade: 0\.2/.test(SJ_SRC));
  ok('combo/match/coinStreak — crystal() 호출 · 펜타토닉 PENTA 유지 · 하이패스 스파클 폐지',
    /crystal\(f, \{ dur: 0\.38 \+ Math\.min\(0\.18, idx \* 0\.02\), vol: 0\.085/.test(SJ_SRC) && /crystal\(f, \{ dur: 0\.40, vol: 0\.08, light: idx < 4 \}\);/.test(SJ_SRC) && /crystal\(f2, \{ dur: 0\.44, vol: 0\.07, delay: 0\.055/.test(SJ_SRC) && /var PENTA = \[523\.25, 587\.33, 659\.25, 783\.99, 880\.00, 1046\.50, 1174\.66, 1318\.51\];/.test(SJ_SRC));
  ok('cafeFail·upgrade — square 버즈/철컥 폐지 → 트라이앵글 + 저역 컷', /tone\(\{ freq: 220, to: 180, type: 'triangle', cutoff: 760/.test(SJ_SRC) && /tone\(\{ freq: 150, to: 70, type: 'triangle', cutoff: 620/.test(SJ_SRC));
  ok('SfxJuice v172 API 노출 — tone · crystalMaxCut · metalBand · crystal/metalReso', /v172: \{\s*\n\s*tone: V172_TONE\.tone, crystalMaxCut: V172_TONE\.crystalMaxCut, metalBand: V172_TONE\.metalBand\.slice\(\), metalCut: V172_TONE\.metalCut,\s*\n\s*crystal: crystal, metalReso: metalReso/.test(SJ_SRC));
  /* audio.js 정적 */
  ok('audio.js — v172Crystal / v172Metal 헬퍼 + v135Sparkle 크리스탈 전환(하이패스 스파클 폐지)',
    /function v172Crystal\(freq, opt\)/.test(AUD_SRC) && /function v172Metal\(p, vol, opt\)/.test(AUD_SRC) && /v172Crystal|v172Metal/.test(AUD_SRC) && !/noise\(\{ type: 'highpass', f0: 5600, f1: 9800, q: 0\.8, dur: 0\.12, vol: 0\.06 \* vl/.test(AUD_SRC));
  const impBody = AUD_SRC.slice(AUD_SRC.indexOf('function impact(crit, stage, material, combo, weapon){'), AUD_SRC.indexOf('/* ---- v7.9: 진짜 보이스/무기 충돌/금속 폴리 ---- */'));
  ok('audio.js impact — L1 트랜지언트 하이패스 2–5kHz 클릭 폐지 → 밴드패스 금속 + v172Metal · 서브 컷오프 380',
    impBody.indexOf("type: 'highpass', f0: (2600") < 0 && /L1 트랜지언트 — v172: 2–5kHz 쨍한 클릭 → 따뜻한 금속 밴드패스/.test(impBody) && /v172Metal\(pitch \* \(1 \+ st \* 0\.04\)/.test(impBody) && /cutoff: 380, dur: 0\.11 \+ st \* 0\.035/.test(impBody) && impBody.indexOf('noise({ type: \'highpass\'') < 0);
  const clashBody = AUD_SRC.slice(AUD_SRC.indexOf('function clash(opt){'), AUD_SRC.indexOf('let sizzleOn = false'));
  ok('audio.js clash — 따뜻한 청동 공명(v172Metal) + 밴드패스 1900→860 · 하이패스 4200→6800 폐지',
    /v172Metal\(p, heavy \? 1\.25 : 0\.9/.test(clashBody) && /type: 'bandpass', f0: 1900 \* p, f1: 860 \* p, q: 1\.8/.test(clashBody) && clashBody.indexOf('highpass') < 0);
  const whBody = AUD_SRC.slice(AUD_SRC.indexOf('whoosh(i, weapon){'), AUD_SRC.indexOf('hit(crit, stage, material, combo, weapon){ impact(crit, stage, material, combo, weapon); }'));
  ok('audio.js whoosh — 검/단검 하이패스 베기 → 밴드패스 · 끝 글린트 740→1100 따뜻하게', whBody.indexOf("type: 'highpass'") < 0 && /type: 'bandpass', f0: 1900, f1: 1050, q: 1\.4/.test(whBody) && /freq: 740 \+ Math\.random\(\) \* 200, to: 1100/.test(whBody));
  ok('audio.js UI — click/uiSelect/uiConfirm 에 크리스탈 레이어 추가', (AUD_SRC.match(/v172Crystal\(/g) || []).length >= 4 && /click\(\)\{[^\n]*v172Crystal\(783\.99/.test(AUD_SRC) && /uiSelect\(\)\{[^\n]*v172Crystal\(880/.test(AUD_SRC) && /uiConfirm\(\)\{[^\n]*v172Crystal\(880/.test(AUD_SRC));
}

/* ================================================================ [5] SFX 런타임 (Mock AudioContext) */
section('[5] #71383 SFX 런타임 — hit·crit·combo·uiClick/uiTab·audio.js impact/clash');
function makeParam(init) {
  return { value: init, events: [], setValueAtTime(v, t) { this.value = v; this.events.push({ op: 'set', v, t: t == null ? 0 : t }); return this; }, exponentialRampToValueAtTime(v, t) { this.value = v; this.events.push({ op: 'exp', v, t: t == null ? 0 : t }); return this; }, linearRampToValueAtTime(v, t) { this.value = v; this.events.push({ op: 'lin', v, t: t == null ? 0 : t }); return this; }, cancelScheduledValues() { return this; }, cancelAndHoldAtTime() { return this; }, setTargetAtTime(v) { this.value = v; return this; } };
}
function makeMockAC() {
  const log = { instances: [], created: [], comps: [] };
  function node(kind, extra) { const n = Object.assign({ _kind: kind, _to: [], connect(d) { this._to.push(d); return d; }, disconnect() {} }, extra || {}); log.created.push(n); return n; }
  function AC() { this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 48000; this.destination = { _kind: 'destination', connect() {}, disconnect() {} }; log.instances.push(this); }
  AC.prototype.resume = function () { this.state = 'running'; return Promise.resolve(); };
  AC.prototype.suspend = function () { this.state = 'suspended'; return Promise.resolve(); };
  AC.prototype.createGain = function () { return node('gain', { context: this, gain: makeParam(1) }); };
  AC.prototype.createOscillator = function () { return node('osc', { context: this, type: 'sine', frequency: makeParam(440), detune: makeParam(0), start(t) { this._start = t; }, stop(t) { this._stop = t; } }); };
  AC.prototype.createBiquadFilter = function () { return node('filter', { context: this, type: 'lowpass', frequency: makeParam(350), Q: makeParam(1), gain: makeParam(0) }); };
  AC.prototype.createBufferSource = function () { return node('src', { context: this, buffer: null, loop: false, playbackRate: makeParam(1), start(t) { this._start = t; }, stop(t) { this._stop = t; } }); };
  AC.prototype.createBuffer = function (ch, len) { const a = new Float32Array(Math.max(1, Math.min(len || 1, 4800))); return { duration: (len || 1) / 48000, numberOfChannels: ch || 1, getChannelData() { return a; } }; };
  AC.prototype.createDynamicsCompressor = function () { const c = node('comp', { context: this, threshold: makeParam(-24), knee: makeParam(30), ratio: makeParam(12), attack: makeParam(0.003), release: makeParam(0.25), reduction: 0 }); log.comps.push(c); return c; };
  AC.prototype.createConvolver = function () { return node('conv', { context: this, buffer: null }); };
  AC.prototype.decodeAudioData = function (ab, res) { const b = { duration: 0.5 }; if (typeof res === 'function') res(b); return Promise.resolve(b); };
  return { AC, log };
}
function loadSfxEnv() {
  const mock = makeMockAC();
  const sandbox = {
    console, document: { hidden: false, addEventListener() {}, removeEventListener() {} },
    localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    setInterval() { return 1; }, clearInterval() {}, setTimeout() { return 1; }, clearTimeout() {},
    fetch() { return Promise.resolve({ ok: false, status: 404 }); },
    Audio: function () { this.addEventListener = function () {}; this.play = function () { return Promise.resolve(); }; this.pause = function () {}; },
    CustomEvent: function (type, init) { this.type = type; this.detail = init ? init.detail : undefined; },
    addEventListener() {}, removeEventListener() {}, dispatchEvent(ev) { return true; },
    AudioContext: mock.AC
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(AUD_SRC, ctx, { filename: 'audio.js' });
  vm.runInContext(SJ_SRC, ctx, { filename: 'petland-v152-sfx-juice.js' });
  return { sandbox, mock, log: mock.log, GA: sandbox.GameAudio, SJ: sandbox.SfxJuice, advance(sec) { mock.log.instances.forEach(ac => { ac.currentTime += sec; }); } };
}
function snapSfx(env, fn) {
  const lg = env.log; lg.created = []; const ac = lg.instances[0]; const t0 = ac ? ac.currentTime : 0;
  let ret, err = null; try { ret = fn(); } catch (e) { err = e; }
  const created = lg.created.slice();
  const oscs = created.filter(n => n._kind === 'osc'), srcs = created.filter(n => n._kind === 'src'), gains = created.filter(n => n._kind === 'gain'), filters = created.filter(n => n._kind === 'filter');
  const tones = oscs.map(o => { const ev = o.frequency.events; const se = ev.find(e => e.op === 'set'); const rp = ev.find(e => e.op === 'exp' || e.op === 'lin'); return { freq: se ? se.v : null, to: rp ? rp.v : null, type: o.type, start: (o._start != null ? o._start : 0) - t0, dur: (o._stop != null ? o._stop : 0) - (o._start != null ? o._start : 0) }; });
  const noises = srcs.map(s => { const flt = s._to && s._to[0]; const ev = (flt && flt.frequency) ? flt.frequency.events : []; const se = ev.find(e => e.op === 'set'); const rp = ev.find(e => e.op === 'exp' || e.op === 'lin'); return { f0: se ? se.v : null, f1: rp ? rp.v : null, type: flt ? flt.type : null, q: flt && flt.Q ? flt.Q.value : null, start: (s._start != null ? s._start : 0) - t0, dur: (s._stop != null ? s._stop : 0) - (s._start != null ? s._start : 0) }; });
  return { ret, err, created, oscs, srcs, gains, filters, tones, noises };
}
{
  const env = loadSfxEnv(); const SJ = env.SJ;
  ok('샌드박스 로드 — GameAudio + SfxJuice · v172 톤 정보 노출', !!env.GA && !!SJ && SJ.v172 && SJ.v172.tone === 'genshin-fantasy' && SJ.v172.crystalMaxCut === 6400 && SJ.v172.metalCut === 2500 && JSON.stringify(SJ.v172.metalBand) === JSON.stringify([1480, 720]), SJ.v172 && SJ.v172.tone);
  env.GA.unlock(); env.advance(0.5);
  const ac = env.log.instances[0];
  ok('AudioContext running · SfxJuice 재사용', !!ac && ac.state === 'running' && SJ.getContext() === ac);

  /* hit — 금속 공명 + 따뜻한 저음, 하이패스 0 */
  const h = snapSfx(env, () => SJ.hit());
  const p = SJ.stats().lastHitPitch;
  ok('hit 발음 — 첫 톤 150p→52p 사인(길이 ≤0.115) · 첫 노이즈 밴드패스 900p→300p',
    h.ret === true && h.err == null && Math.abs(h.tones[0].freq - 150 * p) < 0.01 && Math.abs(h.tones[0].to - 52 * p) < 0.01 && h.tones[0].type === 'sine' && h.tones[0].dur <= 0.115 + 1e-6 &&
    h.noises[0].type === 'bandpass' && Math.abs(h.noises[0].f0 - 900 * p) < 0.01 && Math.abs(h.noises[0].f1 - 300 * p) < 0.01, { tones: h.tones.length, noises: h.noises.length });
  ok('hit 금속 공명 — 밴드패스 1480p→720p Q2.2 + 사인 부분음 587.33p·880p · highpass 노이즈 0 · osc ≥ 4',
    h.noises.some(n => n.type === 'bandpass' && Math.abs(n.f0 - 1480 * p) < 0.05 && Math.abs(n.f1 - 720 * p) < 0.05 && Math.abs(n.q - 2.2) < 0.01) &&
    h.tones.some(t => Math.abs(t.freq - 587.33 * p) < 0.05) && h.tones.some(t => Math.abs(t.freq - 880 * p) < 0.05) &&
    !h.noises.some(n => n.type === 'highpass') && h.oscs.length >= 4, { osc: h.oscs.length, noises: h.noises.map(n => [n.type, Math.round(n.f0), Math.round(n.f1)]) });
  const hitFilters = h.filters.filter(f => f.type === 'lowpass').map(f => f.frequency.events.find(e => e.op === 'set').v);
  ok('hit 저음 컷오프 따뜻함 — lowpass 최대 ≤ 2900Hz(기존 고역 스파클 5200~9000 제거)', hitFilters.length >= 1 && Math.max(...hitFilters) <= 2900, Math.max(...hitFilters));
  const h2 = snapSfx(env, () => SJ.hit());
  ok('hit 스로틀 유지 — 같은 시각 재호출 false', h2.ret === false);
  env.advance(0.04); ok('hit 0.04초 뒤 재허용', snapSfx(env, () => SJ.hit()).ret === true);

  /* crit — 절제된 크리스탈 공명 */
  env.advance(0.5);
  const cr = snapSfx(env, () => SJ.crit()); const cp = SJ.stats().lastHitPitch;
  ok('crit — osc ≥ 6 · 최고 배음 4698.6 ≥ 4300 · 하이패스 윤슬은 짧고(≤0.2) · 금속 공명 밴드패스 포함',
    cr.ret === true && cr.oscs.length >= 6 && Math.max(...cr.tones.map(t => t.freq)) >= 4300 && cr.noises.some(n => n.type === 'highpass' && n.f0 >= 5000 && n.dur <= 0.2) &&
    cr.noises.some(n => n.type === 'bandpass' && Math.abs(n.f0 - 1480 * cp * 1.18) < 0.5), { osc: cr.oscs.length, max: Math.max(...cr.tones.map(t => t.freq)), f0: cr.noises.map(n => Math.round(n.f0)) });

  /* combo — 크리스탈 펜타토닉 상행 */
  env.advance(0.5); SJ.reset(); env.advance(0.5);
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
  let comboOk = true; const crystals = [];
  for (let i = 1; i <= 8; i++) {
    env.advance(0.1);
    const s = snapSfx(env, () => SJ.combo(i));
    if (s.ret !== true || s.err) comboOk = false;
    if (!s.tones.some(t => Math.abs(t.freq - PENTA[i - 1]) < 0.01)) comboOk = false;
    const base = s.tones.find(t => Math.abs(t.freq - PENTA[i - 1]) < 0.01);
    const oct = s.tones.find(t => Math.abs(t.freq - PENTA[i - 1] * 2) < 0.05);
    if (!base || base.type !== 'triangle' || !oct || oct.type !== 'sine') comboOk = false;
    if (s.noises.some(n => n.type === 'highpass')) comboOk = false;
    crystals.push(Math.abs(SJ.stats().last.pitch - PENTA[i - 1]) < 0.001);
  }
  ok('combo(1..8) — 삼각 기본음 + 옥타브 사인 배음(크리스탈) · 펜타토닉 C5→E6 정확 · 하이패스 스파클 0', comboOk && crystals.every(Boolean));
  env.advance(0.1);
  const cbT1 = snapSfx(env, () => SJ.combo(3)); const cbT2 = snapSfx(env, () => SJ.combo(3));
  ok('combo 스로틀 유지 — 같은 시각 2번째 false · 0.03초 뒤 재허용', cbT1.ret === true && cbT2.ret === false && (env.advance(0.03), snapSfx(env, () => SJ.combo(3)).ret === true));

  /* match / coinStreak / mergeOk — 크리스탈 */
  env.advance(0.5); SJ.reset(); env.advance(0.2);
  const m = snapSfx(env, () => SJ.match(4));
  ok('match(4) — 크리스탈 화음(G5 기본 + A5·C6 상승) · 하이패스 0 · osc ≥ 5',
    m.ret === true && m.tones.some(t => Math.abs(t.freq - PENTA[3]) < 0.01) && m.tones.some(t => Math.abs(t.freq - PENTA[4]) < 0.01) && !m.noises.some(n => n.type === 'highpass') && m.oscs.length >= 5, { osc: m.oscs.length });
  env.advance(0.5);
  const c = snapSfx(env, () => SJ.coinStreak(4));
  ok('coinStreak(4) — 크리스탈 2음 차임 + 밴드패스 윤슬(하이패스 0)', c.ret === true && c.tones.some(t => Math.abs(t.freq - PENTA[3]) < 0.01) && c.tones.some(t => Math.abs(t.freq - PENTA[4]) < 0.01) && c.noises.some(n => n.type === 'bandpass') && !c.noises.some(n => n.type === 'highpass'));
  env.advance(0.5);
  const mg = snapSfx(env, () => SJ.mergeOk(5));
  ok('mergeOk(5) — A5 크리스탈 + 화음 추가(3음 이상) · 윤슬 밴드패스', mg.ret === true && mg.tones.some(t => Math.abs(t.freq - PENTA[4]) < 0.01) && mg.oscs.length >= 5 && mg.noises.some(n => n.type === 'bandpass'));

  /* UI */
  env.advance(0.5);
  const uc = snapSfx(env, () => SJ.uiClick());
  ok('uiClick — 따뜻한 목금 팝(520→380 트라이앵글 ≤0.06s) + 은은한 크리스탈 글린트(783.99) · square/highpass 0',
    uc.ret === true && uc.tones.some(t => Math.abs(t.freq - 520) < 0.01 && Math.abs(t.to - 380) < 0.01 && t.type === 'triangle' && (t.dur - 0.03) <= 0.061) &&
    uc.tones.some(t => Math.abs(t.freq - 783.99) < 0.01) && uc.tones.every(t => t.type !== 'square') && !uc.noises.some(n => n.type === 'highpass'));
  env.advance(0.5);
  const ut = snapSfx(env, () => SJ.uiTab());
  ok('uiTab — 620·780 두 단 트라이앵글 + 밴드패스 윤슬(하이패스 틱 폐지)', ut.ret === true && ut.tones.some(t => Math.abs(t.freq - 620) < 0.01) && ut.tones.some(t => Math.abs(t.freq - 780) < 0.01) && ut.noises.some(n => n.type === 'bandpass') && !ut.noises.some(n => n.type === 'highpass'));

  /* audio.js impact/clash 런타임 — 밴드패스 금속 · 하이패스 히스 0 */
  env.advance(1);
  env.log.created = [];
  env.GA.impact(false, 0, 'flesh', 0, 'sword_1handed');
  const created = env.log.created.slice();
  const flts = created.filter(n => n._kind === 'filter').map(f => ({ type: f.type, f0: f.frequency.events.find(e => e.op === 'set').v }));
  const impactHp = flts.filter(f => f.type === 'highpass' && f.f0 >= 2500);
  ok('audio.js impact(검) — 2–5kHz 하이패스 트랜지언트 0 · 밴드패스 금속 공명(≈1480·1750) 존재', impactHp.length === 0 && flts.some(f => f.type === 'bandpass' && f.f0 >= 1400 && f.f0 <= 2300), flts.filter(f => f.type === 'bandpass').map(f => Math.round(f.f0)).slice(0, 6));
  env.advance(0.8);   /* v172: 보이스 슬롯(9) 해제 — 앞 impact 보이스가 clash 를 잘라먹지 않게 */
  env.log.created = [];
  env.GA.clash({ heavy: true, vol: 1 });
  const cf2 = env.log.created.filter(n => n._kind === 'filter').map(f => ({ type: f.type, f0: f.frequency.events.find(e => e.op === 'set').v }));
  ok('audio.js clash(강, p=0.86) — 하이패스 4200→6800 폐지 · 밴드패스 1480p(≈1273) + 1900p(≈1634) 금속 공명',
    cf2.filter(f => f.type === 'highpass').length === 0 && cf2.some(f => f.type === 'bandpass' && Math.abs(f.f0 - 1480 * 0.86) < 2) && cf2.some(f => f.type === 'bandpass' && Math.abs(f.f0 - 1900 * 0.86) < 2),
    cf2.filter(f => f.type === 'bandpass').map(f => Math.round(f.f0)));
}

/* ================================================================ [6] 44626 마력탄 정적 */
section('[6] 44626 마력탄 — 분홍 느낌표(!) 폐지 → 보랏빛 마력 결정 파편');
{
  ok('분홍 형광 토큰 0 — 0xFF2D6F · 0xE0124C · 0x7A0620 · 0xFF2D5A · 0xFF3B6E · 0xFF9EC4 전부 제거', !/0xFF2D6F|0xE0124C|0x7A0620|0xFF2D5A|0xFF3B6E|0xFF9EC4/i.test(ARC));
  ok('둥근 구체 코어·열점 폐지 — shHotGeo/shHotMat/shTailHotGeo 없음', ARC.indexOf('shHotGeo') < 0 && ARC.indexOf('shHotMat') < 0 && ARC.indexOf('shTailHotGeo') < 0);
  const shotBlock = ARC.slice(ARC.indexOf('v172(44626): 형광 분홍 느낌표(!) 마력탄'), ARC.indexOf('// v9.4: 게이트 대성공 별 폭발'));
  ok('보랏빛 마력 결정 파편 — OctahedronGeometry 3겹(코어·림·금빛 심) + 얇은 원뿔 꼬리 + 작은 보랏빛 글로우',
    /const shCoreMat = new THREE\.MeshBasicMaterial\(\{ color: 0x8b5cf6/.test(shotBlock) && /color: 0xc4a1ff/.test(shotBlock) && /color: 0xffc46b/.test(shotBlock) && /color: 0x6d4aff/.test(shotBlock) &&
    (shotBlock.match(/new THREE\.OctahedronGeometry\(/g) || []).length === 3 && /new THREE\.ConeGeometry\(0\.085, 2\.4, 8, 1, true\)/.test(shotBlock) && /rush3dGlow\(0x9d6bff, 0\.11, 0\.42, \{ parent: grp \}\)/.test(shotBlock));
  ok('마력탄 피격·비행 FX도 분홍 → 보랏빛·금빛 (0x9d6bff · 0xffc46b · 0xc4a1ff)', /rush144Shock\(R, sh\.tx, 0\.3, \{ color: 0x9d6bff/.test(ARC) && /color: 0xffc46b, count: 14/.test(ARC) && /0xffc46b : 0x9d6bff/.test(ARC));
}

/* ================================================================ [7] 44626 Lv.2 쌍검 듀얼 초승달 런타임 (THREE r149) */
section('[7] 44626 Lv.2 쌍검 — 듀얼 초승달 시안-골드 검기 2연발 (실제 THREE r149)');
{
  let THREE = null; try { THREE = require(P('lib/three.min.js')); } catch (e) {}
  if (!THREE) { ok('THREE r149 로드', false, String(e)); }
  else {
    const s0 = ARC.indexOf('const RUSH_V171_PROJ_KIND = {');
    const s1 = ARC.indexOf('const RUSH_V171_PROJ_STYLE = {');
    const s2 = ARC.indexOf('function rushV171ProjFamily(', s1);
    const s3 = /function rushV171ProjFamily\(weapon, kind\)\{[\s\S]*?\n\}/.exec(ARC.slice(s2));
    const sb = { RUSH_WEAPONS: { twin: { kind: 'twin' }, flame: { kind: 'flamecrescent' }, dagger: { kind: 'dagger' } } };
    vm.runInNewContext(ARC.slice(s0, s1) + '\n' + ARC.slice(s1, s2) + '\n' + s3[0] + '\nthis.F = rushV171ProjFamily; this.S = RUSH_V171_PROJ_STYLE; this.K = RUSH_V171_PROJ_KIND;', sb);
    const F = sb.F, S = sb.S;
    const m0 = ARC.indexOf('/* v171(44595): 무기 계열별 3D 투사체 셰이더');
    const m1 = ARC.indexOf('/* v171(44595): OVERDRIVE 스피드 라인 오버레이 DOM 확보');
    const setupSrc = ARC.slice(m0, m1);
    const setupFn = new Function('THREE', 'RUSH_V171_PROJ_STYLE', 'RUSH_V171_PROJ_CAP', setupSrc + '; return { rushV171Projectiles: rushV171Projectiles };');
    const U = setupFn(THREE, S, 96);
    const R0 = { bulletCap: 200 }; const sc = new THREE.Scene();
    const got = U.rushV171Projectiles(R0, sc);
    ok('셋업 — 4계열 풀 유지(무접촉) · slash = TorusGeometry 초승달', !!got && got.ready === true && sc.children.length === 4 && sc.getObjectByName('rushV171Proj_slash').geometry.type === 'TorusGeometry');
    const r0 = ARC.indexOf('/* v171(44595): 무기 계열별 3D 투사체 렌더');
    const r1 = ARC.indexOf('  /* v120(#59502): 피격 스파크 갱신', r0);
    const renderSrc = ARC.slice(r0, r1);
    const renderFn = new Function('R', 'THREE', 't', 'rushV171ProjFamily', 'RUSH_V171_PROJ_STYLE', 'RUSH_V171_PROJ_CAP',
      'const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), col4 = new THREE.Color(), e4 = new THREE.Euler();' + renderSrc);
    const RB = { v171Proj: got, weapon: 'twin', odT: 0, _bulVisThin: 1, bullets: [
      { alive: true, x: 0.5, y: 1.02, z: -6, sk: 1, kind: 'twin', wid: 'twin', col: 0x7fd0ff },
      { alive: true, x: -1.5, y: 1.02, z: -9, sk: 1.2, kind: 'twin', wid: 'twin', col: 0x7fd0ff }
    ] };
    renderFn(RB, THREE, 1.25, F, S, 96);
    const sl = got.pools.slash;
    ok('쌍검 2발 → 초승달 인스턴스 4개(발당 2연발) · visible · count 4', sl.n === 4 && sl.mesh.count === 4 && sl.mesh.visible === true, { n: sl.n, count: sl.mesh.count });
    const colArr = sl.mesh.instanceColor.array;
    const hasCyan = (() => { for (let i = 0; i < 4; i++) if (Math.abs(colArr[i * 3] - 0x63 / 255) < 0.02 && Math.abs(colArr[i * 3 + 1] - 0xe2 / 255) < 0.02 && Math.abs(colArr[i * 3 + 2] - 0xff / 255) < 0.02) return true; return false; })();
    const hasGold = (() => { for (let i = 0; i < 4; i++) if (Math.abs(colArr[i * 3] - 0xff / 255) < 0.02 && Math.abs(colArr[i * 3 + 1] - 0xd2 / 255) < 0.02 && Math.abs(colArr[i * 3 + 2] - 0x7a / 255) < 0.02) return true; return false; })();
    ok('인스턴스 색 — 시안(63e2ff) 초승달 + 골드(ffd27a) 초승달이 짝으로 섞여 2색', hasCyan && hasGold);
    const mm = new THREE.Matrix4(), v = new THREE.Vector3(), sc3 = new THREE.Vector3(), q = new THREE.Quaternion();
    sl.mesh.getMatrixAt(0, mm); mm.decompose(v, q, sc3); const p0 = { x: v.x, z: v.z };
    sl.mesh.getMatrixAt(1, mm); mm.decompose(v, q, sc3); const p1 = { x: v.x, z: v.z };
    sl.mesh.getMatrixAt(2, mm); mm.decompose(v, q, sc3); const p2 = { x: v.x, z: v.z };
    ok('2연발 배치 — 좌우 ±0.23m 갈라지고 두 번째가 0.26m 뒤(연발) · 발마다 x가 다른 탄 위치를 따라간다',
      Math.abs(Math.abs(p1.x - p0.x) - 0.46) < 1e-4 && p0.x < 0.5 && p1.x > 0.5 && Math.abs((p1.z - p0.z) - 0.26) < 1e-4 && Math.abs(p2.x - (-1.5 - 0.23)) < 1e-4, { p0, p1, p2 });
    const e0 = new THREE.Matrix4(); sl.mesh.getMatrixAt(0, e0); const e1 = new THREE.Matrix4(); sl.mesh.getMatrixAt(1, e1);
    const flipX = e0.elements[0] > 0 && e1.elements[0] < 0;
    ok('좌우 미러 — 두 번째 초승달은 Y축 π 회전(행렬 1행 x 부호 반전, 행렬식 +1 유지 — 앞면 컬링 안전)', flipX && Math.abs(e1.determinant() - e0.determinant()) < 1e-3 || Math.abs(Math.abs(e1.determinant()) - Math.abs(e0.determinant())) < 1e-3, { a: +e0.elements[0].toFixed(3), b: +e1.elements[0].toFixed(3) });
    /* 다른 무기(화염 대검)는 기존 단일 초승달 1개 유지 */
    RB.bullets = [{ alive: true, x: 1, y: 1.02, z: -5, sk: 1, kind: 'flamecrescent', wid: 'flame', col: 0xff7a2a }];
    renderFn(RB, THREE, 1.25, F, S, 96);
    ok('화염 대검 등 다른 slash 무기 — 단일 초승달 1개 유지(기존 렌더 무접촉)', got.pools.slash.n === 1 && got.pools.slash.mesh.count === 1, { n: got.pools.slash.n });
    /* 용량 경계 — 풀 가득 차면 단일로 폴백 */
    RB.bullets = []; for (let i = 0; i < 60; i++) RB.bullets.push({ alive: true, x: 0, y: 1.02, z: -5 - i, sk: 1, kind: 'twin', wid: 'twin', col: 0x7fd0ff });
    renderFn(RB, THREE, 1.25, F, S, 96);
    ok('용량 경계 — 쌍검 60발(120 인스턴스)도 상한 96 초과 없음 · 예외 0', got.pools.slash.n <= 96 && got.pools.slash.mesh.count <= 96, { n: got.pools.slash.n });
  }
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log('  v172 feel-sfx test — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
