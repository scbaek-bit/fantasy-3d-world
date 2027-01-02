/* v177 병렬 3 — 오션 먹방! · 팡팡 러시! · 몬스터 웨이브! 동작 속도·입력 반응성·스케일 전수 점검
   실행: node tests/v177-3d-speed.test.js  (순수 Node 정적 + 수치 시뮬레이션 · Playwright/Chromium/스크린샷 0)
   [0] 문법 — 수정 JS 3파일 node --check PASS
   [1] 오션 먹방! — 드래그/키/부스트 조향 계수(11/5.5/22 → 24/12/32) · 카메라 추종 5.5→8.5 · 초기 시야 +15% · 흡입 420/620
                   · 프레임 드랍 보정 래퍼 aqStepV177(실시간 추종 · 렌더 1회 · 히트스탑 직후 보정 0) · dt 클램프 0.05 보존
   [2] 팡팡 러시! — 좌우 추종 dt×13(τ77ms) → 1-exp(-dt×32)(τ31ms) · 드래그 0.022→0.030 · 연사 0.12→0.108/하한 0.08→0.06
                   · 게이트 통과 즉시 사격(fireCd=0) · 탄속 ×1.12 · 넉백/사망/카메라/게이트 스케일 · 프레임 드랍 보정 스텝
   [3] 몬스터 웨이브! — 자석 흡입 ×1.5/최고 32/pop 0.03 · 무기 쿨타임 ×0.90 · 투사체 ×1.20 · 넉백 0.36/감쇠 12 · 속도 5.6
                   · 초반 XP 16 · 프레임 드랍 보정 · v170 자석 계약 보존 · dt 클램프 0.05 보존
   [4] 최적화 보존 — updateRush/updateSurvival/updateRushInstances 매 프레임 new THREE.* 0 · 번들 무접촉(상수는 단독 JS 에만)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t); }

const SARC = read('js/petland-arcade.js');
const S106 = read('js/petland-v106-games.js');
const S108 = read('js/petland-v108-aqua3d.js');
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);
const num = (src, name) => { const m = new RegExp('const ' + name + ' = (-?[0-9.]+)').exec(src); return m ? +m[1] : NaN; };

/* ================================================================ [0] 문법 */
section('[0] 문법 — 수정 JS 3파일 node --check PASS');
for (const f of ['js/petland-arcade.js', 'js/petland-v106-games.js', 'js/petland-v108-aqua3d.js']) {
  let okc = true, msg = '';
  try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okc = false; msg = String(e && e.stderr || e).slice(0, 200); }
  ok('node --check ' + f, okc, msg);
}

/* ================================================================ [1] 오션 먹방! */
section('[1] 오션 먹방! — 조향·카메라·시야·흡입·프레임 드랍');
{
  ok('조향 계수 — AQ_TURN_DRAG_K 24 · AQ_TURN_KEY_K 12 · AQ_TURN_BOOST_K 32 (기존 11·5.5·22)',
    num(S106, 'AQ_TURN_DRAG_K') === 24 && num(S106, 'AQ_TURN_KEY_K') === 12 && num(S106, 'AQ_TURN_BOOST_K') === 32);
  ok('aqStep 가속 보간이 세 상수를 실제로 사용', /const acc = Math\.min\(1, dt \* \(G\.boostT > 0 \? AQ_TURN_BOOST_K : \(G\.dragging \? AQ_TURN_DRAG_K : AQ_TURN_KEY_K\) \* turnK\)\);/.test(S106));
  ok('카메라 추종 — AQ_CAM_FOLLOW_K 8.5 (기존 5.5) · ck 계산에 반영', num(S106, 'AQ_CAM_FOLLOW_K') === 8.5 && /const ck = Math\.min\(1, dt \* \(AQ_CAM_FOLLOW_K \+ 2\.5 \* _dgK2\)\);/.test(S106));
  ok('한입 스쿼시 복귀 — AQ_SQUASH_DECAY 6.5 (기존 4.2) · p.squash 감쇠에 반영', num(S106, 'AQ_SQUASH_DECAY') === 6.5 && /p\.squash = Math\.max\(0, p\.squash - dt \* AQ_SQUASH_DECAY\)/.test(S106));
  ok('별가사리·FRENZY 흡입 속도 — AQ_SUCK_SPD 300→420 · AQ_SUCK_SPD_FZ 420→620', /AQ_SUCK_R_K = 1\.6, AQ_SUCK_R_K_FZ = 2\.0, AQ_SUCK_SPD = 420, AQ_SUCK_SPD_FZ = 620;/.test(S106));
  ok('초기 시야 스케일 — AQ_START_ZOOM 1.15 · zoomMul/zoomTarget/scale 초기값에 반영', num(S106, 'AQ_START_ZOOM') === 1.15 &&
    /zoomMul: AQ_START_ZOOM, zoomTarget: AQ_START_ZOOM/.test(S106) && /scale: \(AQW \/ 700\) \* AQ_START_ZOOM/.test(S106));
  /* 수치: 1프레임(1/60s) 뒤 목표 속도의 도달률 — 기존 11 → 신규 24 */
  const dt = 1 / 60; const oldK = 11, newK = 24;
  const oldReach = 1 - (1 - Math.min(1, dt * oldK)) ** 1;
  const newReach = 1 - (1 - Math.min(1, dt * newK)) ** 1;
  ok('조향 1프레임 도달률 ' + (oldReach * 100).toFixed(1) + '% → ' + (newReach * 100).toFixed(1) + '% (×' + (newReach / oldReach).toFixed(2) + ' · 90% 정착 ' + (Math.log(0.1) / Math.log(1 - oldK / 60) / 60 * 1000).toFixed(0) + 'ms → ' + (Math.log(0.1) / Math.log(1 - newK / 60) / 60 * 1000).toFixed(0) + 'ms)',
    newReach > oldReach * 2.0 && newReach > 0.39);
  /* 3D 물고기 선회 반응 */
  ok('3D 선회 — SWIM_V177_MAX_TURN 15(기존 8.4) · yaw 20(14) · roll 14(8) · pitch 12(7)', /const SWIM_V177_MAX_TURN = 15, SWIM_V177_YAW_K = 20, SWIM_V177_ROLL_K = 14, SWIM_V177_PITCH_K = 12;/.test(S108) &&
    /const maxTurn = \(SWIM_V177_MAX_TURN \/ \(1 \+ Math\.max\(0, sizeK - 1\) \* 0\.35\)\) \* k;/.test(S108) &&
    /dy \* Math\.min\(1, dt \* SWIM_V177_YAW_K\)/.test(S108));
  const flipOld = Math.PI / 8.4, flipNew = Math.PI / 15;
  ok('좌우 반전(π) 최대 회전 시간 ' + flipOld.toFixed(2) + 's → ' + flipNew.toFixed(2) + 's (−' + ((1 - flipNew / flipOld) * 100).toFixed(0) + '%)', flipNew < flipOld * 0.6);
  ok('3D 꼬리짓 — 부스트·고속에서 믹서 배속(1.35× / 1.12×) · bank 진폭 0.042', /pe\.mixer\.update\(dt \* \(G\.boostT > 0 \? 1\.35 : \(spd > 170 \? 1\.12 : 1\)\)\)/.test(S108) && /SWIM_V177_BANK_W = 0\.042/.test(S108));
  /* dt 가드 보존 + 프레임 드랍 보정 래퍼 */
  ok('dt 클램프 0.05 보존(v150 계약) — aqStep 첫 줄 그대로', /if \(!\(dt > 0\) \|\| !isFinite\(dt\)\) dt = 1 \/ 60; else if \(dt > 0\.05\) dt = 0\.05;/.test(S106));
  ok('startLoop 가 aqStepV177 래퍼를 호출 · 3D 프레임은 _no3d 면 건너뜀(보정 스텝은 렌더 0)', /V96\.startLoop\('aqua', G, \(dt\) => aqStepV177\(dt\)\);/.test(S106) &&
    /if \(!G\._no3d && G\.a3d && G\.a3d\.ok && V106\.aqua3D\) V106\.aqua3D\.frame\(dt\);/.test(S106));
  ok('보정 상수 — TRIG 0.056 · MAX 0.10 · GAP 0.16', /AQ_CATCHUP_TRIG = 0\.056, AQ_CATCHUP_MAX = 0\.10, AQ_CATCHUP_GAP = 0\.16/.test(S106));

  /* aqStepV177 런타임 — 가짜 performance/acqStep 으로 프레임 페이싱 실측 */
  const a0 = S106.indexOf('function aqStepV177(dt){');
  const a1 = S106.indexOf('function aqStep(dt){', a0);
  ok('aqStepV177 추출', a0 > 0 && a1 > a0);
  const stepSrc = S106.slice(a0, a1);
  const mk = (tick) => {
    let now = 1000;
    const calls = []; const G = { active: true, t: 0 };
    const perf = { now: () => now };
    const aqStep = (d) => { calls.push(d); if (tick) tick(G, calls.length); };
    const fn = new Function('AQ', 'aqStep', 'performance', 'AQ_CATCHUP_TRIG', 'AQ_CATCHUP_MAX', 'AQ_CATCHUP_GAP', stepSrc + '\nreturn aqStepV177;')({ G: G }, aqStep, perf, 0.056, 0.10, 0.16);
    return { fn, calls, G, adv: (ms) => { now += ms; } };
  };
  {
    const M = mk(); M.fn(1 / 60); /* 첫 호출 = 기준 시각 기록 */
    for (let i = 0; i < 9; i++) { M.adv(1000 / 60); M.fn(1 / 60); }
    ok('60fps 10프레임 — 추가 보정 0회 · 스텝 수 10 · 합계 시간 0.167s', M.calls.length === 10 && Math.abs(M.calls.reduce((a, b) => a + b, 0) - 10 / 60) < 1e-6, M.calls.length);
  }
  {
    const M = mk(); M.fn(0.05);
    let sum = 0;
    for (let i = 0; i < 10; i++) { M.adv(62.5); const b = M.calls.length; M.fn(0.05); sum += M.calls.slice(b).reduce((a, c) => a + c, 0); }
    /* 16fps(62.5ms) — startLoop 가 dt 를 0.05 로 잘라도 보정 스텝으로 프레임 합계 ≈ 62.5ms */
    ok('16fps 10프레임 — 프레임당 시뮬레이션 합계 ≈ 62.5ms(0.0625±0.001) · 보정 스텝 10회(호출 1+2×10=21)', Math.abs(sum / 10 - 0.0625) < 0.001 && M.calls.length === 21, { avg: +(sum / 10).toFixed(4), calls: M.calls.length });
  }
  {
    const M = mk((G, n) => { if (n === 1) G.hitstopT = 0.04; });
    M.fn(0.0167); /* 1스텝에서 히트스탑 세팅 → _v177HsSkip */
    M.G.hitstopT = 0; /* 다음 프레임: startLoop 가 히트스탑을 소진했다고 가정 */
    M.adv(56); const b = M.calls.length; M.fn(0.0167);
    ok('히트스탑 직후 프레임 — 보정 0(의도적 정지 취소 0) · 본 스텝만 0.0167', M.calls.length === b + 1 && near(M.calls[b], 0.0167));
  }
  {
    const M = mk(); M.fn(0.05); M.adv(300); M.fn(0.05); /* 일시정지·백그라운드 복귀 300ms 점프 */
    ok('긴 공백(300ms > GAP 0.16) — 순간이동 보정 0', M.calls.length === 2 && M.calls[1] === 0.05);
  }
}

/* ================================================================ [2] 팡팡 러시! */
section('[2] 팡팡 러시! — 좌우 반응·연사·탄속·게이트 즉시성·넉백·스케일·프레임 드랍');
{
  ok('좌우 추종 계수 — RUSH_V177_STEER_K 32 · 1-exp(-dt×32) 1차 추종', num(SARC, 'RUSH_V177_STEER_K') === 32 &&
    /R\.squadX \+= \(R\.targetX - R\.squadX\) \* \(1 - Math\.exp\(-dt \* RUSH_V177_STEER_K\)\);/.test(SARC));
  ok('기존 느린 lerp 제거 — R.squadX = lerp(R.squadX, R.targetX, Math.min(1, dt * 13)) 0곳', !/R\.squadX = lerp\(R\.squadX, R\.targetX, Math\.min\(1, dt \* 13\)\)/.test(SARC));
  ok('드래그 감도 0.030 · 조이스틱 12.5 · 카메라 X 추종 8',
    num(SARC, 'RUSH_V177_DRAG_K') === 0.03 && num(SARC, 'RUSH_V177_INPUT_K') === 12.5 && num(SARC, 'RUSH_V177_CAM_X_K') === 8 &&
    /dx \* RUSH_V177_DRAG_K/.test(SARC) && /input\.x \* RUSH_V177_INPUT_K \* dt/.test(SARC) && /dt \* RUSH_V177_CAM_X_K/.test(SARC));
  /* 수치: 1프레임 도달률 · 90% 정착 시간 */
  const dt = 1 / 60;
  const oldK = Math.min(1, dt * 13), newK = 1 - Math.exp(-dt * 32);
  let so = 0, sn = 0, fo = 0, fn = 0;
  for (let i = 1; i <= 600; i++) { so += (1 - so) * oldK; sn += (1 - sn) * newK; if (!fo && so >= 0.9) fo = i; if (!fn && sn >= 0.9) fn = i; }
  ok('좌우 추종 1프레임 도달률 ' + (oldK * 100).toFixed(1) + '% → ' + (newK * 100).toFixed(1) + '% · 90% 정착 ' + (fo / 60 * 1000).toFixed(0) + 'ms → ' + (fn / 60 * 1000).toFixed(0) + 'ms (×' + (fo / fn).toFixed(2) + ' 빠름)',
    newK > oldK * 1.8 && fn <= 5 && fo >= 9);
  /* 연사 템포 */
  ok('연사 간격 — BASE_CD 0.108(0.12) · 게이트 펄스 0.66(0.72) · 하한 0.06(0.07/0.08)',
    num(SARC, 'RUSH_V177_BASE_CD') === 0.108 && num(SARC, 'RUSH_V177_RATE_PULSE_K') === 0.66 &&
    /const RUSH_FIRE_CD_FLOOR = 0\.06;/.test(SARC) && /const RUSH_V163_FIRE_CD_FLOOR = 0\.06;/.test(SARC) &&
    /const RUSH_RATE_PULSE_K = RUSH_V177_RATE_PULSE_K;/.test(SARC) &&
    /RUSH_V177_BASE_CD \* streamK \* pulseK/.test(SARC));
  {
    const sK = Math.sqrt(1 / 2.7), cdMul = 0.58;
    const oldCd = Math.max(0.07, 0.08, 0.12 * sK / (cdMul * 1));
    const newCd = Math.max(0.06, 0.06, 0.108 * sK / (cdMul * 1));
    ok('Lv.1 단검 연사 간격 ' + oldCd.toFixed(4) + 's → ' + newCd.toFixed(4) + 's (+' + ((oldCd / newCd - 1) * 100).toFixed(1) + '% 연사) · 최대 연사 하한 0.08→0.06 (+33%)',
      newCd < oldCd && near(newCd, 0.108 * sK / cdMul, 1e-9) && oldCd / newCd > 1.08);
  }
  ok('게이트 통과 즉시 일제사격 — fireCd = 0 (기존 0.02 관성 제거)', /R\.rushRateT = RUSH_RATE_PULSE_DUR \* \(hk === 'mul' \? 1 : 0\.6\); R\.fireCd = 0;/.test(SARC));
  ok('탄속 ×1.12 — b.spd = (vis.spd || 40) * extraSpd * RUSH_V177_BULLET_K', num(SARC, 'RUSH_V177_BULLET_K') === 1.12 &&
    /b\.spd = \(vis\.spd \|\| 40\) \* extraSpd \* RUSH_V177_BULLET_K;/.test(SARC));
  /* 적중·사망 피드백 */
  ok('적 넉백 — ×1.28(1.8→2.30) · 감쇠 dt×11(기존 7) · 사망 시체 0.36s(0.50) · 사망 애니 2.3배속(1.7)',
    /RUSH_V177_KB_K \* \(b\.kbK \|\| 1\)/.test(SARC) && /1 - dt \* RUSH_V177_KB_DECAY/.test(SARC) &&
    /pl\.dieT = RUSH_V177_DIE_T;/.test(SARC) && /svPlay\(pl, 'die', RUSH_V177_DIE_TS, true\);/.test(SARC) &&
    num(SARC, 'RUSH_V177_KB_K') === 1.28 && num(SARC, 'RUSH_V177_DIE_T') === 0.36 && num(SARC, 'RUSH_V177_DIE_TS') === 2.3);
  /* 게이트 스케일 */
  ok('게이트 숫자판 +9% — PlaneGeometry 2.86×3.22 · y 1.46 · 기둥 높이 3.22 · 캡 y 3.34',
    /const plateGeo = new THREE\.PlaneGeometry\(2\.86, 3\.22\);/.test(SARC) && /p1\.position\.set\(0, 1\.46, 0\.05\)/.test(SARC) && /p2\.position\.set\(0, 1\.46, 0\.05\)/.test(SARC) &&
    /new THREE\.BoxGeometry\(0\.26, 3\.22, 0\.32\)/.test(SARC) && /y: 3\.34, z: 0, col:/.test(SARC)); /* v181 병렬2: 기둥·캡 InstancedMesh(캡 y 3.34 인스턴스)로 계약 갱신 */
  /* 프레임 드랍 보정 (메인 루프 0.05 클램프 너머 실시간 추종) */
  const c0 = SARC.indexOf('function arcadeCatchupStep(kind, dt){');
  const c1 = SARC.indexOf('W.updateArcade = function', c0);
  ok('arcadeCatchupStep 추출 + updateArcade 가 rush/survival 모두 보정 스텝을 먼저 돌림', c0 > 0 && c1 > c0 &&
    /const _ex = arcadeCatchupStep\('rush', dt\); if \(_ex > 0\) updateRush\(_ex, _in\); updateRush\(dt, _in\);/.test(SARC) &&
    /const _ex = arcadeCatchupStep\('survival', dt\); if \(_ex > 0\) updateSurvival\(_ex, _in\); updateSurvival\(dt, _in\);/.test(SARC) &&
    /if \(!AR\.active \|\| AR\.paused\) \{ AR\._v177CatchT = 0; return; \}/.test(SARC));
  {
    let now = 5000; const AR = {}; const perf = { now: () => now };
    const fn = new Function('AR', 'performance', 'RUSH_V177_CATCHUP_MAX', SARC.slice(c0, c1) + '\nreturn arcadeCatchupStep;')(AR, perf, 0.05);
    const r0 = fn('rush', 1 / 60); now += 16.7; const r60 = fn('rush', 1 / 60);
    now += 62.5; const r16 = fn('rush', 0.05); now += 90; const r11 = fn('rush', 0.05);
    now += 200; const rBig = fn('rush', 0.05); now += 62.5; const rSw = fn('survival', 0.05); now += 62.5; const rSv = fn('survival', 0.05);
    ok('보정 판정 — 첫 호출 0 · 60fps 0 · 16fps +0.0125 · 11fps +0.04 · 200ms 공백 0 · 종목 전환 0 · survival 16fps +0.0125',
      r0 === 0 && r60 === 0 && Math.abs(r16 - 0.0125) < 0.001 && Math.abs(r11 - 0.04) < 0.001 && rBig === 0 && rSw === 0 && Math.abs(rSv - 0.0125) < 0.001,
      { r16: +r16.toFixed(4), r11: +r11.toFixed(4), rSv: +rSv.toFixed(4) });
    ok('보정 1회 상한 0.05s — 최대 total 0.10s(10fps 하한 · 기어가기 0)', /Math\.min\(RUSH_V177_CATCHUP_MAX, real - dt\)/.test(SARC) && num(SARC, 'RUSH_V177_CATCHUP_MAX') === 0.05);
  }
}

/* ================================================================ [3] 몬스터 웨이브! */
section('[3] 몬스터 웨이브! — 자석 흡입·공속·투사체·넉백/사망·이동·초반 레벨업');
{
  ok('자석 흡입 상수 — MAG_PULL_K 1.5 · VMAX 32 · POP_T 0.03', num(SARC, 'SV_V177_MAG_PULL_K') === 1.5 && num(SARC, 'SV_V177_MAG_PULL_VMAX') === 32 && num(SARC, 'SV_V177_MAG_POP_T') === 0.03);
  ok('v170 자석 계약 보존 — 기존 흡입 식 그대로 + v177 배율 줄이 바로 뒤에 붙음', /g\.pspd = g\.vac \? Math\.min\(SV_MAG_PULL_VMAX, \(g\.pspd \|\| 0\) \+ \(34 \+ Math\.min\(50, d \* 9\)\) \* dt\) : Math\.min\(22, \(g\.pspd \|\| 0\) \+ \(16 \+ Math\.min\(26, d \* 7\)\) \* dt\);/.test(SARC) &&
    /if \(!g\.vac\) g\.pspd = Math\.min\(SV_V177_MAG_PULL_VMAX, g\.pspd \* SV_V177_MAG_PULL_K\);/.test(SARC) &&
    /const SV_MAG_VAC_R = 12;/.test(SARC) && /const SV_MAG_PULL_V0 = 9;/.test(SARC) && /const SV_MAG_PULL_VMAX = 34;/.test(SARC));
  ok('자석 pop-out 0.08→0.03s · svPullGem 이 SV_V177_MAG_POP_T 사용', /g\.pullT = vac \? 0\.02 : SV_V177_MAG_POP_T;/.test(SARC));
  /* 수치: d=1.2m 젬이 0.55m 흡수 반경까지 들어오는 시간(60fps) — 기존 vs v177 */
  {
    const sim = (opt) => {
      let d = 1.2, pop = opt.pop, pspd = 0, t = 0; const dt = 1 / 60, target = 0.55;
      while (t < 8) {
        t += dt;
        if (pop > 0) { pop -= dt; d += 0.4 * dt; continue; }
        let sp = Math.min(opt.vmax, pspd + (16 + Math.min(26, d * 7)) * dt);
        if (opt.k) sp = Math.min(opt.vmax, sp * opt.k);
        pspd = sp; d -= pspd * dt;
        if (d <= target) break;
      }
      return t;
    };
    const tOld = sim({ pop: 0.08, vmax: 22, k: 1 }), tNew = sim({ pop: 0.03, vmax: 32, k: 1.5 });
    ok('1.2m 젬 흡입 시간 ' + tOld.toFixed(3) + 's → ' + tNew.toFixed(3) + 's (−' + ((1 - tNew / tOld) * 100).toFixed(0) + '%) · 최고 속도 22→32 m/s',
      tNew < tOld * 0.8 && tOld < 0.8 && tNew > 0.1);
  }
  ok('무기 쿨타임 ×0.90 — cdMul 앞에 SV_V177_CD_K', num(SARC, 'SV_V177_CD_K') === 0.9 && /const cdMul = SV_V177_CD_K \* \(1 - Math\.min\(0\.45, \(S\.passives\.swift \|\| 0\) \* 0\.09\)\)/.test(SARC));
  {
    const cdOld = 0.86, cdNew = 0.86 * 0.9;
    ok('성스러운 베기 Lv.1 쿨타임 ' + cdOld + 's → ' + cdNew.toFixed(3) + 's (+' + ((cdOld / cdNew - 1) * 100).toFixed(1) + '% 공속)', near(cdNew, 0.774, 1e-9));
  }
  const projHits = [
    ['bolt spd 17', /kind: 'bolt',[^}]*spd: 17 \* SV_V177_PROJ_K/],
    ['pet bolt spd 15', /target: near, spd: 15 \* SV_V177_PROJ_K/],
    ['ice 24', /sub: 'ice'[^}]*vx: Math\.sin\(a\) \* 24 \* SV_V177_PROJ_K, vz: Math\.cos\(a\) \* 24 \* SV_V177_PROJ_K/],
    ['dagger 22', /sub: 'dagger'[^}]*vx: Math\.sin\(a\) \* 22 \* SV_V177_PROJ_K, vz: Math\.cos\(a\) \* 22 \* SV_V177_PROJ_K/],
    ['arrow 27', /sub: 'arrow'[^}]*vx: Math\.sin\(a\) \* 27 \* SV_V177_PROJ_K, vz: Math\.cos\(a\) \* 27 \* SV_V177_PROJ_K/],
    ['boomerang dist 12', /p\.dist \+= 12 \* SV_V177_PROJ_K \* dt;/]
  ];
  ok('투사체 속도 ×1.20 — 6종 전부(bolt·pet·ice·dagger·arrow·boom) · PROJ_K 1.20', num(SARC, 'SV_V177_PROJ_K') === 1.2 && projHits.every((p) => p[1].test(SARC)),
    projHits.filter((p) => !p[1].test(SARC)).map((p) => p[0]));
  ok('유도 화살 선회 dt×5 → ×8', /p\.vx = lerp\(p\.vx, Math\.sin\(a\) \* sp, Math\.min\(1, dt \* 8\)\); p\.vz = lerp\(p\.vz, Math\.cos\(a\) \* sp, Math\.min\(1, dt \* 8\)\);/.test(SARC));
  ok('넉백 0.30→0.36 · 감쇠 dt×9→×12 · 사망 시체 0.55→0.40s · 사망 애니 1.7→2.2',
    num(SARC, 'SV_V177_KB') === 0.36 && num(SARC, 'SV_V177_KB_DECAY') === 12 && num(SARC, 'SV_V177_DIE_T') === 0.4 && num(SARC, 'SV_V177_DIE_TS') === 2.2 &&
    /kb = e\.boss \? 0\.10 : e\.elite \? 0\.17 : SV_V177_KB;/.test(SARC) && /1 - dt \* SV_V177_KB_DECAY/.test(SARC) &&
    /pl\.dieT = SV_V177_DIE_T;/.test(SARC) && /svPlay\(pl, 'die', SV_V177_DIE_TS, true\);/.test(SARC));
  ok('플레이어 기본 이동 5.2→5.6 m/s · 초반 XP 커브 Lv.1 18→16 (8+8L)', num(SARC, 'SV_V177_PLAYER_SPD') === 5.6 &&
    /speed: SV_V177_PLAYER_SPD/.test(SARC) && /let base = L <= 7 \? 8 \+ 8 \* L : 36 \+ 5 \* L;/.test(SARC) && (8 + 8 * 1) === 16);
  ok('서바이벌 dt 클램프 0.05 보존(updateSurvival)', /function updateSurvival\(dt, input\)\{[\s\S]{0,800}?if \(!\(dt > 0\)\) dt = 0; else if \(dt > 0\.05\) dt = 0\.05;/.test(SARC));
}

/* ================================================================ [4] 최적화 보존 */
section('[4] 최적화 보존 — v175 GC 0 · shadows/blur 무접촉 · 번들 미변경');
{
  const fns = ['function updateRushInstances(dt){', 'function updateSurvival(dt, input){', 'function updateRush(dt, input){'];
  for (const head of fns) {
    const i0 = SARC.indexOf(head);
    let i1 = SARC.indexOf('\nfunction ', i0 + head.length); if (i1 < 0) i1 = SARC.length;
    const body = SARC.slice(i0, i1);
    const allocs = body.match(/new THREE\.[A-Za-z0-9_]+/g) || [];
    ok(head.slice(9, 26) + ' 본문 — 매 프레임 new THREE.* 0개', i0 > 0 && allocs.length === 0, allocs.slice(0, 5));
  }
  ok('v175 그림자 페이싱 계약 유지 — 모바일 8프레임 needsUpdate · arArcadeShadow 2곳', /_sms0\.autoUpdate = !_isMob;/.test(S108) &&
    SARC.split('\n').filter((l) => l.indexOf('arArcadeShadow(rr, W.quality)') >= 0).length === 2);
  ok('aqua3d 적응형 DPR 블록 유지 — dprMul 0.5~1', /P\.dprMul = Math\.max\(0\.5, P\.dprMul \* 0\.78\)/.test(S108) && /P\.dprMul = Math\.min\(1, P\.dprMul \* 1\.1\)/.test(S108));
  const bundles = fs.readdirSync(P('js')).filter((n) => /^bundle-.*\.js$/.test(n));
  const leaked = bundles.filter((n) => /RUSH_V177_|SV_V177_|AQ_TURN_DRAG_K|AQ_START_ZOOM|SWIM_V177_/.test(read('js/' + n)));
  ok('번들 11개 무접촉 — v177 상수는 단독 JS 에만(번들 내 0건)', bundles.length === 11 && leaked.length === 0, leaked);
  ok('프레임 루프 내 캐치업 — updateRush/updateSurvival 본문에 새 THREE·배열 할당 없음', (() => {
    const i0 = SARC.indexOf('function arcadeCatchupStep(kind, dt){');
    const i1 = SARC.indexOf('W.updateArcade = function', i0);
    const s = SARC.slice(i0, i1) + SARC.slice(SARC.indexOf('W.updateArcade = function'), SARC.indexOf('W.arcadeHud = function'));
    return !/new THREE\./.test(s) && !/\[\]/.test(SARC.slice(i0, i1));
  })());
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log('  v177-3d-speed — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
