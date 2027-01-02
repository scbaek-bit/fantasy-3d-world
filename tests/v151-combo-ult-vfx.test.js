/* v151 병렬 3 — 본게임 연속기 전진 타격(step-in) · 큰 동작 & ULT 이펙트 팩 총동원 단위 테스트
   실행: node tests/v151-combo-ult-vfx.test.js   (Node + jsdom + lib/three.min.js r149 · 브라우저/Chromium 미사용)
   검증:
   A. node --check — 이번 판에서 손댄 4파일 · 무접촉 파일 존재 · 평면 링 0 · SAVE_KEY/SAVE_VERSION 불변
   B. comboPose 순수 함수 — 3연타 '회피처럼 보이던' 공중 360° 회전/뒤로 젖힘 홉 제거 · 동작 크기 확대 · 연속성
   C. 연속기 전진(step-in) — 앞으로만 이동 · 벽에서 정지 · 원거리 0.25× · 미리보기/던전 분기
   D. 히트스톱(타수별 45/60/100/105ms) · _v143Slash 확대 2겹 아크 · 피니셔 임팩트 강화 배선
   E. CPL.V143VFX — 검기 아크 상한 확대(6.4/1.5) · 발광 셰이더 부스트 (실제 THREE r149)
   F. CPL.V144VFX — ULT 이펙트 팩 총동원(빛기둥 섬광·부유 룬·방사 스파크·유성/빛가루·3D 토러스·방사 빛살) 12직업 전수
   G. CPL.V148ULT — V143VFX 바닥 균열·추가 버스트/카메라 펀치 + 프레임 누적 방지(리셋 없는 월드 루프에서도 절대 포즈) */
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
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-4 : eps);
const CLASSES = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];

const HERO = read('js/petland-hero.js');
const ULT = read('js/petland-v148-ult-cinema.js');
const V144_SRC = read('js/petland-v144-true3d-vfx.js');
const V143_SRC = read('js/petland-v143-vfx.js');
const CORE = read('js/petland-v96-core.js');

/* ================================================================ A) 문법 · 불변 · 정적 게이트 */
console.log('\n=== [A] node --check · 불변 · 정적 게이트 ===');
{
  let syn = true, msg = '';
  for (const f of ['js/petland-hero.js', 'js/petland-v148-ult-cinema.js', 'js/petland-v144-true3d-vfx.js', 'js/petland-v143-vfx.js', 'tests/v151-combo-ult-vfx.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 5파일 통과', syn, msg);
  ok('충돌 방지 파일 존재(수정 안 함) — games-b · match3 · arcade-ui · aqua3d · v106-games', ['js/petland-v96-games-b.js', 'js/petland-match3.js', 'js/petland-arcade-ui.js', 'js/petland-v108-aqua3d.js', 'js/petland-v106-games.js'].every((f) => fs.existsSync(P(f))));
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', CORE.includes("D.SAVE_KEY = 'cube-pet-land-v37-save'") && CORE.includes('D.SAVE_VERSION = 37'));
  ok('v148: RingGeometry · fx.ring( · ctx.arc · FX.rings 0 · h.group.position.y += p.lift 라인 유지', ULT.indexOf('RingGeometry') < 0 && !/\.ring\s*\(/.test(ULT) && ULT.indexOf('ctx.arc') < 0 && ULT.indexOf('FX.rings') < 0 && ULT.indexOf('h.group.position.y += p.lift;') >= 0);
  ok('v144: RingGeometry · PlaneGeometry · ctx.arc 0', V144_SRC.indexOf('RingGeometry') < 0 && V144_SRC.indexOf('PlaneGeometry') < 0 && V144_SRC.indexOf('ctx.arc') < 0);
  ok('v143: RingGeometry · ctx.arc 0', V143_SRC.indexOf('RingGeometry') < 0 && V143_SRC.indexOf('ctx.arc') < 0);
  ok('hero: RingGeometry · fx.ring( 0', HERO.indexOf('RingGeometry') < 0 && !/fx\??\.ring\(/.test(HERO));
}

/* ================================================================ hero sandbox (jsdom) */
function loadHero() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window;
  win.THREE = { Vector3: function () { this.set = () => this; this.copy = () => this; this.project = () => this; } };
  win.CPL = { W: {}, UI: {}, game: { settings: {} }, app: { mode: 'field' } };
  win.eval(HERO);
  return { dom, win, W: win.CPL.W, D: win.CPL };
}

/* ================================================================ B) comboPose 순수 함수 */
console.log('\n=== [B] comboPose — 회피처럼 보이던 공중 회전/뒤로 젖힘 홉 제거 · 동작 확대 · 연속성 ===');
{
  const { dom, W } = loadHero();
  const comboPose = W.comboPose;
  ok('W.comboPose · W.comboStepDist · 상수 노출', typeof comboPose === 'function' && typeof W.comboStepDist === 'function' && !!W.ComboStepIn && !!W.ComboHitstop && !!W.ComboPoseBig);
  const N = 240;
  function sample(sw) { const out = []; for (let i = 0; i <= N; i++) out.push(comboPose(sw, i / N)); return out; }
  function stats(ps) {
    const f = { minYaw: 1e9, maxYaw: -1e9, minPitch: 1e9, maxPitch: -1e9, minRoll: 1e9, maxRoll: -1e9, minY: 1e9, maxY: -1e9, minSx: 1e9, maxSx: -1e9, minSy: 1e9, maxSy: -1e9, minSz: 1e9, maxSz: -1e9 };
    for (const p of ps) {
      f.minYaw = Math.min(f.minYaw, p.yaw); f.maxYaw = Math.max(f.maxYaw, p.yaw);
      f.minPitch = Math.min(f.minPitch, p.pitch); f.maxPitch = Math.max(f.maxPitch, p.pitch);
      f.minRoll = Math.min(f.minRoll, p.roll); f.maxRoll = Math.max(f.maxRoll, p.roll);
      f.minY = Math.min(f.minY, p.y); f.maxY = Math.max(f.maxY, p.y);
      f.minSx = Math.min(f.minSx, p.sx); f.maxSx = Math.max(f.maxSx, p.sx);
      f.minSy = Math.min(f.minSy, p.sy); f.maxSy = Math.max(f.maxSy, p.sy);
      f.minSz = Math.min(f.minSz, p.sz); f.maxSz = Math.max(f.maxSz, p.sz);
    }
    return f;
  }
  function restAt0and1(ps) { const a = ps[0], b = ps[N]; return [a, b].every(p => p.yaw === 0 && p.pitch === 0 && p.roll === 0 && p.y === 0 && p.sx === 1 && p.sy === 1 && p.sz === 1); }
  function maxStepDelta(ps) {
    let m = 0; for (let i = 1; i <= N; i++) { const a = ps[i - 1], b = ps[i]; m = Math.max(m, Math.abs(b.yaw - a.yaw), Math.abs(b.pitch - a.pitch) * 1.2, Math.abs(b.roll - a.roll), Math.abs(b.y - a.y) * 2.5, Math.abs(b.sy - a.sy) * 2.5, Math.abs(b.sx - a.sx) * 2.5); } return m;
  }
  /* 1타 가로베기 */
  const s1 = sample({ type: 'atk', step: 1, kind: 'melee', variant: 'slash' });
  const f1 = stats(s1);
  ok('1타: u=0·u=1 정지 포즈', restAt0and1(s1));
  ok('1타: 스윙 폭 확대 — |yaw| 최대 ≥ 1.8 rad (기존 0.98)', Math.max(Math.abs(f1.minYaw), Math.abs(f1.maxYaw)) >= 1.8, { min: +f1.minYaw.toFixed(2), max: +f1.maxYaw.toFixed(2) });
  ok('1타: 뒤로 젖힘 0 (pitch ≥ 0) · 위로 뜸 0 (y ≤ 0) · 스쿼시&스트레치 ≥ 0.15 (기존 0.07)', f1.minPitch >= -1e-9 && f1.maxY <= 1e-9 && (f1.maxSy - 1) >= 0.15, { minPitch: +f1.minPitch.toFixed(3), maxY: f1.maxY, maxSy: +f1.maxSy.toFixed(3) });
  /* 2타 올려베기 */
  const s2 = sample({ type: 'atk', step: 2, kind: 'melee', variant: 'slash' });
  const f2 = stats(s2);
  ok('2타: u=0·u=1 정지 포즈', restAt0and1(s2));
  ok('2타: 뒤로 젖힘(pitch<0) 0 · 공중 홉(y>0) 0 — 기존 pitch −0.30 · y +0.26 제거', f2.minPitch >= -1e-9 && f2.maxY <= 1e-9, { minPitch: +f2.minPitch.toFixed(3), maxY: +f2.maxY.toFixed(3) });
  ok('2타: |yaw| 최대 ≥ 1.4 rad (기존 0.58) · roll 폭 ≥ 0.5 rad', Math.max(Math.abs(f2.minYaw), Math.abs(f2.maxYaw)) >= 1.4 && (f2.maxRoll - f2.minRoll) >= 0.5, { yaw: [+f2.minYaw.toFixed(2), +f2.maxYaw.toFixed(2)], roll: +f2.maxRoll.toFixed(2) });
  /* 2타 찌르기(단검) */
  const s2t = sample({ type: 'atk', step: 2, kind: 'melee', variant: 'thrust' });
  const f2t = stats(s2t);
  ok('2타 찌르기: 뒤로 젖힘 0 · 홉 0 · 길이 스트레치(sz) ≥ 1.2', f2t.minPitch >= -1e-9 && f2t.maxY <= 1e-9 && f2t.maxSz >= 1.2, { minPitch: +f2t.minPitch.toFixed(3), maxY: +f2t.maxY.toFixed(3), maxSz: +f2t.maxSz.toFixed(3) });
  /* 3타 (비회전 클립) — 공중 360° 회전 제거 → 전진 내려꽂기 강타 */
  const s3 = sample({ type: 'atk', step: 3, kind: 'melee', variant: 'slash', spin: 1, spinClip: false, motion: '1H_Melee_Attack_Chop' });
  const f3 = stats(s3);
  ok('3타(비회전 클립): 공중 360° 회전 0 (|yaw| < π) · 공중 점프 0 (y ≤ 0) — 기존 2π·+0.62m 제거', Math.max(Math.abs(f3.minYaw), Math.abs(f3.maxYaw)) < Math.PI && f3.maxY <= 1e-9, { yaw: [+f3.minYaw.toFixed(2), +f3.maxYaw.toFixed(2)], maxY: +f3.maxY.toFixed(3) });
  ok('3타: v162(#68665) 몸통 앞숙임 억제 — pitch 0.12~0.25 rad(무기 바닥 꽂힘 0) · 스쿼시 ≤ 0.8', f3.maxPitch >= 0.12 && f3.maxPitch <= 0.25 && f3.minSy <= 0.8, { maxPitch: +f3.maxPitch.toFixed(3), minSy: +f3.minSy.toFixed(3) });
  ok('3타: u=0·u=1 정지 포즈', restAt0and1(s3));
  /* 3타 (실제 회전 클립) — 지상 회전 보강만: 추가 yaw 0 · 점프 0 */
  const s3s = sample({ type: 'atk', step: 3, kind: 'melee', variant: 'slash', spinClip: true, motion: '2H_Melee_Attack_Spin' });
  const f3s = stats(s3s);
  ok('3타(회전 클립): 추가 yaw 0 (클립이 회전) · 점프 0 · 몸통 앞숙임 억제 pitch 0.06~0.14 (v162 #68665)', Math.abs(f3s.minYaw) < 1e-9 && Math.abs(f3s.maxYaw) < 1e-9 && f3s.maxY <= 1e-9 && f3s.maxPitch >= 0.06 && f3s.maxPitch <= 0.14, { yaw: +f3s.maxYaw.toFixed(3), maxPitch: +f3s.maxPitch.toFixed(3) });
  /* 스킬 (type skill) — big 1.55 */
  const ssk = sample({ type: 'skill', step: 3, kind: 'melee', variant: 'slash', spinClip: false });
  const fsk = stats(ssk);
  ok('스킬: 배율 1.55 — 몸통 앞숙임 억제 pitch 0.18~0.30 (≥ 3타) · 회전 0 · y ≤ 0 · 정지 포즈 (v162 #68665)', fsk.maxPitch >= 0.18 && fsk.maxPitch <= 0.30 && fsk.maxPitch > f3.maxPitch && Math.max(Math.abs(fsk.minYaw), Math.abs(fsk.maxYaw)) < Math.PI && fsk.maxY <= 1e-9 && restAt0and1(ssk), { maxPitch: +fsk.maxPitch.toFixed(3), minSy: +fsk.minSy.toFixed(3) });
  /* 원거리 감쇠 */
  const sr = sample({ type: 'atk', step: 1, kind: 'magic', variant: 'slash' });
  const fr = stats(sr);
  ok('원거리(마법) 1타: yaw 진폭 = 근접 × 0.45', near(Math.abs(fr.minYaw), Math.abs(f1.minYaw) * 0.45, 0.02), { ranged: +fr.minYaw.toFixed(2), melee: +f1.minYaw.toFixed(2) });
  /* 연속성 — 어떤 설정도 프레임 간 순간이동(스냅) 없음 */
  const deltas = [s1, s2, s2t, s3, s3s, ssk, sr].map(maxStepDelta);
  ok('연속성: 모든 타수·스킬 Δu=1/240 최대 포즈 변화 < 0.45 (분기 경계 스냅 0)', deltas.every(d => d < 0.45), deltas.map(d => +d.toFixed(3)));
  /* 콤보 상수 */
  const HS = W.ComboHitstop, SI = W.ComboStepIn;
  ok('히트스톱 상수: 1타 0.045 · 2타 0.06 · 3타 0.10 · 스킬 0.105 (기존 0.022/0.04/0.05 대비 강화)', HS[1] === 0.045 && HS[2] === 0.06 && HS[3] === 0.10 && HS.skill === 0.105);
  ok('step-in 상수: 0.34 · 0.46 · 0.82 · skill 0.55 · rangedMul 0.25', SI[1] === 0.34 && SI[2] === 0.46 && SI[3] === 0.82 && SI.skill === 0.55 && SI.rangedMul === 0.25);
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ C) step-in 전진 */
console.log('\n=== [C] 연속기 전진(step-in) — 앞으로만 · 벽 정지 · 원거리 0.25× ===');
{
  const { dom, W, D } = loadHero();
  const stepIn = W._comboStepIn;
  ok('W._comboStepIn 노출', typeof stepIn === 'function');
  D.app.mode = 'field';
  const player = { x: 0, z: 0, facing: 0 };
  W.field = { player: player };
  W.canWalk = function () { return true; };
  const api = { group: { rotation: { y: 0 } }, _previewMode: false };
  /* 정면(+z)으로 3타 0.82m */
  const sw = { stepDist: 0.82, stepped: 0, impactAt: 0.62 };
  let prevZ = 0, mono = true, back = 0;
  for (let i = 1; i <= 200; i++) {
    const u = i / 200;
    stepIn(api, sw, u);
    if (player.z < prevZ - 1e-9) mono = false;
    back = Math.min(back, player.z - prevZ);
    prevZ = player.z;
  }
  ok('3타 전진: +z 로 단조 증가(뒤로 되돌림 0) · 최종 0.82m · x 불변', mono && back >= -1e-9 && near(player.z, 0.82, 0.002) && near(player.x, 0, 1e-9), { z: +player.z.toFixed(3), x: player.x });
  /* yaw = π/2 → +x 방향 */
  player.x = 0; player.z = 0; api.group.rotation.y = Math.PI / 2;
  const sw2 = { stepDist: 0.34, stepped: 0, impactAt: 0 };
  for (let i = 1; i <= 120; i++) stepIn(api, sw2, i / 120);
  ok('1타 전진(yaw 90°): +x 로 0.34m · z 불변', near(player.x, 0.34, 0.002) && near(player.z, 0, 0.002), { x: +player.x.toFixed(3), z: +player.z.toFixed(3) });
  /* 벽 정지 */
  player.x = 0; player.z = 0; api.group.rotation.y = 0;
  W.canWalk = function (x, z) { return z <= 0.5; };
  const sw3 = { stepDist: 0.82, stepped: 0, impactAt: 0.62 };
  let over = false;
  for (let i = 1; i <= 200; i++) { stepIn(api, sw3, i / 200); if (player.z > 0.5001) over = true; }
  ok('벽 정지: canWalk 가 막으면 0.5m 에서 멈춘다 (넘지 않음)', !over && near(player.z, 0.5, 0.002), { z: +player.z.toFixed(3) });
  /* 미리보기 모드에서는 안 움직임 */
  W.canWalk = function () { return true; };
  player.x = 0; player.z = 0;
  const apiPrev = { group: { rotation: { y: 0 } }, _previewMode: true };
  for (let i = 1; i <= 50; i++) stepIn(apiPrev, { stepDist: 0.82, stepped: 0, impactAt: 0.62 }, i / 50);
  ok('미리보기(_previewMode) 에서는 전진 0', player.z === 0 && player.x === 0);
  /* 원거리 stepDist 계산 */
  ok('comboStepDist: atk1 0.34 · atk2 0.46 · atk3 0.82 · skill 0.55 · 원거리(magic/bolt) ×0.25 · dash 0', W.comboStepDist('atk', 1, 'melee') === 0.34 && W.comboStepDist('atk', 2, 'melee') === 0.46 && W.comboStepDist('atk', 3, 'melee') === 0.82 && W.comboStepDist('skill', 3, 'melee') === 0.55 && near(W.comboStepDist('atk', 3, 'magic'), 0.205) && near(W.comboStepDist('atk', 1, 'bolt'), 0.085) && W.comboStepDist('dash', 1, 'melee') === 0);
  /* 던전 홀더 — G.canWalk 사용 */
  player.x = 0; player.z = 0;
  D.app.mode = 'dungeon';
  W.dungeon = { player: { x: 0, z: 0, facing: 0 }, canWalk: function () { return true; } };
  const swD = { stepDist: 0.34, stepped: 0, impactAt: 0 };
  for (let i = 1; i <= 120; i++) stepIn(api, swD, i / 120);
  ok('던전 모드: W.dungeon.player 가 0.34m 전진 (G.canWalk 사용)', near(W.dungeon.player.z, 0.34, 0.002), { z: +W.dungeon.player.z.toFixed(3) });
  D.app.mode = 'field';
  try { dom.window.close(); } catch (e) {}
}

/* ================================================================ D) 배선 확인 (hero 정적) */
console.log('\n=== [D] 배선 — 히트스톱 · 2겹 검기 아크 · 피니셔 임팩트 ===');
{
  ok('_heroMotionTick: 스윙 중 _comboStepIn 호출', HERO.indexOf('if (sw.stepDist > 0) _comboStepIn(api, sw, u);') >= 0);
  ok('_beginSwing: stepDist · spinClip 배선', HERO.indexOf('stepDist: (_swType === \'atk\' || _swType === \'skill\') ? comboStepDist(_swType, opt.step || 0, opt.kind || \'melee\') : 0,') >= 0 && HERO.indexOf('spinClip: /spin/i.test(String(opt.motion || \'\'))') >= 0);
  ok('히트스톱: 필드 커밋 · 스타터 액션 모두 COMBO_HITSTOP[3] 사용 (v142 원문 리터럴도 유지)', (HERO.match(/COMBO_HITSTOP\[3\]/g) || []).length >= 2 && HERO.indexOf('Fd.hitstop=Math.max(Fd.hitstop||0,skill?.05:fin?.04:.022);') >= 0);
  ok('_v143Slash: 아크 크기 확대(1.16×+가산) · 두께 0.30× · 2겹 아크 호출 2회', HERO.indexOf('range * 1.16 + (fin ? 0.9 : 0.2)') >= 0 && HERO.indexOf('width: Math.max(0.46, size * 0.30)') >= 0 && (HERO.match(/V\.slash\(scene, \{/g) || []).length === 2 && HERO.indexOf('V.slash(scene, { x: p.x + fx2 * ahead') >= 0);
  ok('_v143Slash: 기사 네이티브 리그 스킵 제거(네이티브 근접도 리본 표시)', HERO.indexOf('api.nativeRig && api.kind === \'melee\' && !fin') < 0);
  ok('_v143FinisherImpact: 균열 r 2.7 · 스파크 22/18 · 쉐이크 0.46/0.36 강화', HERO.indexOf("V.impact(scene, 'crack', ix, iz, { color: col, r: 2.7, pal: 'impact_amber', owner: api })") >= 0 && HERO.indexOf('count: big ? 22 : 18') >= 0 && HERO.indexOf('_startShake(api, big ? 0.46 : 0.36, big ? 0.22 : 0.17)') >= 0);
  ok('v143-3d-slash 테스트가 기대하는 원문 유지 (kind · life 리터럴 · impactDone 배선)', HERO.indexOf("var kind = fin ? 'cross' : (sw.step === 2 ? 'diag' : 'h');") >= 0 && HERO.indexOf('life: fin ? (sw.type === \'skill\' ? 0.30 : 0.26) : 0.18') >= 0 && HERO.indexOf('sw.impactDone = true; _v143FinisherImpact(api, sw);') >= 0);
}

/* ================================================================ E) CPL.V143VFX — 검기 확대 · 발광 */
console.log('\n=== [E] CPL.V143VFX — 아크 상한 확대 · 발광 셰이더 부스트 (실제 THREE r149) ===');
function makeV143() {
  const win = { THREE: THREE, CPL: { W: {} } };
  const sandbox = { window: win, console, Math, Date, Float32Array, Object, Array, String, Number, isFinite, isNaN, performance };
  vm.createContext(sandbox);
  vm.runInContext(V143_SRC, sandbox);
  return { win, D: win.CPL, W: win.CPL.W, V: win.CPL.V143VFX };
}
{
  const { W, V } = makeV143();
  const scene = new THREE.Scene();
  const mesh = V.slash(scene, { x: 0, y: 1.04, z: 0, facing: 0, kind: 'h', color: 0x8fd0ff, size: 5.2, width: 1.4, life: 0.3 });
  const pos = mesh.geometry.attributes.position;
  let radMax = 0; for (let i = 0; i < pos.count; i++) radMax = Math.max(radMax, Math.hypot(pos.getX(i), pos.getZ(i)));
  const wMid = Math.hypot(pos.getX(12) - pos.getX(13), pos.getY(12) - pos.getY(13), pos.getZ(12) - pos.getZ(13));
  ok('V.slash 상한 상향: size 5.2 그대로(기존 4.4 캡) · 두께 1.4 그대로(기존 0.95 캡)', radMax > 4.6 && wMid > 1.2 && wMid <= 1.401, { rad: +radMax.toFixed(2), wMid: +wMid.toFixed(3) });
  const fs2 = mesh.material.fragmentShader;
  ok('리본 셰이더 발광 부스트: 기존 mix 라인 유지 + 색광 가산 + 알파 ×1.2', /mix\(uColor \* 1\.45, vec3\(1\.0\), core\)/.test(fs2) && fs2.indexOf('col += uColor * (0.5 * pow(max(edge, 0.0), 2.0));') >= 0 && fs2.indexOf('a = clamp(a * 1.2 + 0.02, 0.0, 1.0);') >= 0);
  ok('V.slash 소스 상한: Math.min(6.4 · Math.min(1.5)', V143_SRC.indexOf('Math.min(6.4, +o.size') >= 0 && V143_SRC.indexOf('Math.min(1.5, o.width') >= 0);
  for (let i = 0; i < 10; i++) V.update(0.05);
  ok('아크 수명 종료 후 정리', V.ribbons.length === 0 && scene.children.length === 0);
}

/* ================================================================ F) CPL.V144VFX — ULT 이펙트 팩 총동원 */
console.log('\n=== [F] CPL.V144VFX — ULT 이펙트 팩 총동원 (12직업 전수) ===');
function makeV144() {
  const win = { THREE: THREE, CPL: { W: {} } };
  const sandbox = { window: win, console, Math, Date, Float32Array, Object, Array, String, Number, isFinite, isNaN, JSON, performance };
  vm.createContext(sandbox);
  vm.runInContext(V144_SRC, sandbox);
  return { win, D: win.CPL, W: win.CPL.W, V: win.CPL.V144VFX };
}
function geometryTypes(root) {
  const out = [];
  (function walk(o) { if (!o) return; if (o.geometry && o.geometry.type) out.push(o.geometry.type); (o.children || []).forEach(walk); })(root);
  return out;
}
{
  const { V, W, D } = makeV144();
  ok('API: V.tex · V._ultPack · V.TEX_NAMES · V.ULT_FX_PRESET 존재', typeof V.tex === 'function' && typeof V._ultPack === 'function' && Array.isArray(V.TEX_NAMES) && !!V.ULT_FX_PRESET);
  /* 텍스처 캐시 프리필(실브라우저 로드 흉내) — Vector/fake Texture */
  const texCount = V.TEX_NAMES.length;
  for (const nm of V.TEX_NAMES) V._texCache[nm] = new THREE.Texture();
  ok('이펙트 팩 텍스처 목록 27종 (Kenney particles/kenney webp + sakuga 외)', texCount >= 27, texCount);
  let presetOK = true; const badPreset = [];
  for (const cls of CLASSES) {
    const P = V.ULT_FX_PRESET[cls];
    if (!P) { presetOK = false; badPreset.push(cls + ':none'); continue; }
    const names = [P.trail, P.glow, P.flash].concat(P.runes, P.sparks, P.stars);
    if (!names.every((n) => V.TEX_NAMES.indexOf(n) >= 0)) { presetOK = false; badPreset.push(cls + ':' + names.filter((n) => V.TEX_NAMES.indexOf(n) < 0).join(',')); }
  }
  ok('프리셋 12직업 전수 · 모든 텍스처 이름이 실제 팩 목록에 존재', presetOK && Object.keys(V.ULT_FX_PRESET).length === 12, badPreset);
  /* 팩 사용률 — 프리셋 + v148 버스트가 참조하는 텍스처가 27종 중 24종 이상 (사실상 팩 전수) */
  { const used = new Set();
    for (const k of Object.keys(V.ULT_FX_PRESET)) { const P = V.ULT_FX_PRESET[k]; [P.trail, P.glow, P.flash].concat(P.runes, P.sparks, P.stars).forEach((n) => used.add(n)); }
    for (const m of ULT.matchAll(/tex:\s*'([a-z0-9_]+)'/g)) used.add(m[1]);
    const unused = V.TEX_NAMES.filter((n) => !used.has(n));
    ok('이펙트 팩 텍스처 사용률 ≥ 24/27 (Kenney particles PNG + vfx/kenney webp)', used.size >= 24, { used: used.size, total: V.TEX_NAMES.length, unused });
  }

  let allOK = true; const bad = []; const counts = {};
  for (const cls of CLASSES) {
    const sc = new THREE.Scene();
    const rec = V.ultimate(sc, { cls: cls, x: 1.5, z: -2, facing: 0, color: 0xffd45e, ko: cls, life: 0.78 });
    const parts = rec.parts;
    const sprites = parts.filter(p => p.isSprite);
    const torus = parts.filter(p => p.geometry && p.geometry.type === 'TorusGeometry');
    const rays = parts.filter(p => p.userData && p.userData.v144Part && p.userData.v144Part.role === 'ray');
    const roleOf = (role) => parts.filter(p => p.userData && p.userData.v144Part && p.userData.v144Part.role === role);
    /* v168: ULT 이펙트 팩은 각진 3D 팔면체(role 'orb3d')만 — 2D Sprite 0 */
    const orbs = parts.filter(p => p.userData && p.userData.v144Part && p.userData.v144Part.role === 'orb3d');
    const falls = orbs.filter(s => s.userData.v144Part.fall);
    const orbits = orbs.filter(s => s.userData.v144Part.orbit);
    const radials = orbs.filter(s => s.userData.v144Part.radial);
    const rises = orbs.filter(s => s.userData.v144Part.rise);
    const mapsOK = orbs.every(s => s.isMesh === true && !s.isSprite && s.material && s.material.blending === THREE.NormalBlending && s.material.transparent === true && s.material.depthWrite === false && s.material.opacity <= 0.55);
    const gt = geometryTypes(sc);
    const allHaveInfo = parts.every(p => p.userData && p.userData.v144Part);
    const rayCones = rays.length === 1 ? rays[0].children.length : 0;
    counts[cls] = { sprites: sprites.length, orbs: orbs.length, torus: torus.length, rays: rayCones, falls: falls.length, orbits: orbits.length, radials: radials.length, rises: rises.length, parts: parts.length };
    if (sprites.length !== 0 || orbs.length !== 38 || torus.length !== 3 || rayCones !== 12 || falls.length !== 10 || orbits.length !== 18 || radials.length !== 8 || rises.length < 1 || !mapsOK || !allHaveInfo || gt.indexOf('RingGeometry') >= 0 || roleOf('sprite').length !== 0) { allOK = false; bad.push(cls + ':' + JSON.stringify(counts[cls])); }
    /* 수명 진행 → 정리 */
    for (let i = 0; i < 3; i++) V.update(0.1);
    const aliveAt25 = rec.parts.filter(p => !(p.userData.v144Part && p.userData.v144Part.delay > 0.05)).every(p => p.visible !== false);
    const anyOpacity = (() => { let n = 0; for (const s of orbs) if (s.material.opacity > 0.01) n++; return n; })();
    for (let i = 0; i < 8; i++) V.update(0.1);
    if (!aliveAt25 || anyOpacity < 5 || V.ults.indexOf(rec) >= 0 || sc.children.length !== 0) { allOK = false; bad.push(cls + ':life alive25=' + aliveAt25 + ' op=' + anyOpacity + ' left=' + sc.children.length); }
  }
  ok('12직업 ULT: 2D Sprite 0 · 3D 팔면체 오브 38(룬 6·방사 8·유성 10·빛가루 12·코어 2) · 3D 토러스 3 · 방사 빛살 원뿔 12 · NormalBlending ≤0.55 · RingGeometry 0 · life 후 scene 0', allOK, bad.length ? bad.slice(0, 3) : counts.knight);
  /* 저사양 50% 캡 */
  W.lowspec = true;
  const sc2 = new THREE.Scene();
  const rec2 = V.ultimate(sc2, { cls: 'knight', x: 0, z: 0, facing: 0, color: 0xffd45e, ko: 'knight', life: 0.78 });
  const spLo = rec2.parts.filter(p => p.isSprite).length;
  const torLo = rec2.parts.filter(p => p.geometry && p.geometry.type === 'TorusGeometry').length;
  const rayLo = (rec2.parts.find(p => p.userData && p.userData.v144Part && p.userData.v144Part.role === 'ray') || { children: [] }).children.length;
  W.lowspec = false;
  const orbLo = rec2.parts.filter(p => p.userData && p.userData.v144Part && p.userData.v144Part.role === 'orb3d').length;
  ok('저사양(lowspec): 3D 오브·토러스·빛살 50% 캡 (오브 21 < 38 · 토러스 2 · 빛살 6 · Sprite 0)', spLo === 0 && orbLo === 21 && torLo === 2 && rayLo === 6, { spLo, orbLo, torLo, rayLo });
  V.clear(sc2);
  /* V.stats ultParts 가 팩 파츠 포함 */
  const st = V.stats();
  ok('stats().plays.ultPack ≥ 13 · ultParts 0 (정리 후)', st.plays.ultPack >= 13 && st.ultParts === 0, { ultPack: st.plays.ultPack, ultParts: st.ultParts });
  /* 텍스처 미로드(맵 null) 일 때도 스프라이트 생성 + visible 유지, opacity 0 */
  const V2 = makeV144().V;
  const sc3 = new THREE.Scene();
  const rec3 = V2.ultimate(sc3, { cls: 'knight', x: 0, z: 0, facing: 0, color: 0xffd45e, ko: 'knight', life: 0.78 });
  const sp3 = rec3.parts.filter(p => p.isSprite);
  const orb3 = rec3.parts.filter(p => p.userData && p.userData.v144Part && p.userData.v144Part.role === 'orb3d');
  ok('텍스처 미로드(Node/무문서) — v168 은 텍스처를 쓰지 않는다: Sprite 0 · 3D 오브 38 즉시 표시(opacity > 0)', sp3.length === 0 && orb3.length === 38 && orb3.every(s => s.material.opacity > 0 && s.material.map === null), orb3.length);
  V2.update(0.1);
  ok('텍스처 로드 전에도 update 무오류', V2.ults.length === 1);
  V2.clear(sc3);
  ok('clear(scene) → ULT 전부 정리 · scene 0', V2.ults.length === 0 && sc3.children.length === 0);
  try { void D; } catch (e) {}
}

/* ================================================================ G) CPL.V148ULT — 바닥 균열·버스트·카메라 펀치 + 누적 방지 */
console.log('\n=== [G] CPL.V148ULT — 이펙트 팩 연동 + 프레임 누적 방지 ===');
function fakeStyle() { const p = {}; return { setProperty(k, v) { p[k] = String(v); }, getPropertyValue(k) { return p[k] || ''; }, removeProperty(k) { delete p[k]; } }; }
function fakeEl(id) {
  const el = { id: id || '', textContent: '', _cls: new Set(), style: fakeStyle(),
    classList: { add(c) { el._cls.add(c); }, remove(c) { el._cls.delete(c); }, contains(c) { return el._cls.has(c); }, toggle(c, on) { if (on === undefined) on = !el._cls.has(c); if (on) el._cls.add(c); else el._cls.delete(c); return on; } } };
  return el;
}
function bootUlt(opts) {
  opts = opts || {};
  const els = { v143UltFx: fakeEl('v143UltFx'), v143UltName: fakeEl('v143UltName') };
  const doc = { readyState: 'complete', getElementById(id) { return els[id] || null; }, querySelector() { return null; }, createElement() { return fakeEl(''); }, addEventListener() {}, body: { classList: { contains() { return false; } } }, documentElement: { style: fakeStyle() } };
  const calls = { ult: [], crack: [], lightning: [], bursts: [], sak: [], later: [] };
  const v144 = {
    ultimate(scene, o) { calls.ult.push(o); return { kind: 'ultimate' }; },
    shockwave() { return {}; },
    createArcRibbon(o) { return { position: { set() {} }, rotation: { x: 0, y: 0, z: 0, set() {} }, scale: { setScalar() {} }, material: { uniforms: { uOpacity: { value: 1 }, uHead: { value: 1 } }, dispose() {} }, geometry: { dispose() {} }, parent: null }; },
    createSparkBurst() { return 1; },
    strike() { return {}; }, update() { return 1; }, clear() {}
  };
  const v143 = { impact(scene, type, x, z, o) { if (type === 'crack') calls.crack.push({ x, z, o }); else calls.lightning.push({ x, z, o }); return {}; }, sparks() {}, update() {}, clear() {} };
  const heroGroup = { position: { x: 2, y: 0, z: -1, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }, scale: { x: 1, y: 1, z: 1, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }, rotation: { x: 0, y: 0, z: 0 }, visible: true };
  const hero = { _atkT: 0, cur: 'Idle', acts: { Spellcast_Raise: {}, Block: {}, Cheer: {} }, group: heroGroup, play(n) { this.cur = n; } };
  const Fd = { hero, player: { x: 2, z: -1, facing: 0.4, hp: 80, maxHp: 120 }, camDist: 13.6, cam: null, scene: { add() {}, remove() {} }, fx: { burst() {} }, kick: 0, hitstop: 0, flashI: 0, slowmoT: 0, invulnT: 0, heroSquash: 0, heroSquashDir: 0 };
  const D = { V144VFX: v144, V143VFX: v143, app: { mode: 'field' }, W: {}, HERO_CLASSES: {}, Sakuga: { play() {} }, UI: {} };
  const W = D.W; W.field = Fd; W.heroGear = () => ({ range: 2.6 });
  /* hostLoop: reset=true 면 실제 월드처럼 매 프레임 그룹을 리셋, false 면 리셋하지 않는다(누적 방지 검증용) */
  const host = { reset: opts.reset !== false };
  W.updateField = function () {
    if (host.reset) { heroGroup.position.y = 0; heroGroup.scale.set(1, 1, 1); heroGroup.rotation.x = 0; }
    return 'field';
  };
  const GA = { unlock() {}, whoosh() {}, hit() {}, thud() {}, spell() {}, ult() {} };
  const sandbox = { console, Math, JSON, Date, Number, String, Array, Object, RegExp, isFinite, isNaN, parseInt, parseFloat, document: doc, setTimeout() { return 0; }, clearTimeout() {}, addEventListener() {}, matchMedia: () => ({ matches: false }), GameAudio: GA, innerWidth: 390, innerHeight: 844 };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox; sandbox.CPL = D;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(ULT, ctx, { filename: 'petland-v148-ult-cinema.js' });
  return { sandbox, D, W, Fd, hero, heroGroup, U: D.V148ULT, els, calls, host };
}
{
  const h = bootUlt({ reset: true });
  const U = h.U, Fd = h.Fd;
  const laterQ = [];
  const rec = U.begin({
    Fd: Fd, hero: h.hero, cls: 'knight', def: { ko: '성십자 심판' }, x: 2, z: -1, facing: 0.4, color: 0xffd23a, reduced: false,
    wave() {}, sak(opt) { h.calls.sak.push(opt.fx); },
    burst(fdx, x, y, z, o) { h.calls.bursts.push({ t: +U.active.t.toFixed(2), tex: o.tex, count: o.count }); },
    ultOverlay() {}, applyMotion() {}, later(dt, fn) { laterQ.push({ dt, fn }); }
  });
  ok('begin — 1.26s 시네마틱 시작 · V148ULT active', !!rec && U.status().active === true && U.status().phase === 'anticipation');
  /* 0.15s 전조 — 차징 팩 버스트(spark_04·twirl_01·magic_02) */
  U.update(0.05); U.update(0.05); U.update(0.05);
  ok('전조(0.15s): 이펙트 팩 차징 버스트 — spark_04 · twirl_01 · magic_02', ['spark_04', 'twirl_01', 'magic_02'].every(t => h.calls.bursts.some(b => b.tex === t)), h.calls.bursts.map(b => b.tex));
  /* 0.30s: 리셋 없는 루프에서 6프레임 호출 → 누적 0 검증 */
  U.update(0.05); U.update(0.05); U.update(0.05);
  const tNow = U.status().t, poseNow = U.poseAt(tNow, U.status().jumpH, false);
  h.host.reset = false;
  for (let i = 0; i < 6; i++) h.W.updateField(0.016, {});
  ok('리셋 없는 호스트 루프 6프레임: group.position.y == 기준 + lift (누적 ×6 아님) · scale.x == sx · rotation.x == lean',
    near(h.heroGroup.position.y, poseNow.lift, 1e-6) && near(h.heroGroup.scale.x, poseNow.sx, 1e-6) && near(h.heroGroup.scale.y, poseNow.sy, 1e-6) && near(h.heroGroup.rotation.x, poseNow.lean, 1e-6),
    { y: +h.heroGroup.position.y.toFixed(3), lift: +poseNow.lift.toFixed(3), sx: +h.heroGroup.scale.x.toFixed(3), lean: +h.heroGroup.rotation.x.toFixed(3) });
  ok('누적값이 0 이 아님(검증 의미 있음 — 위로 뜬 상태)', poseNow.lift > 1.0 && Math.abs(poseNow.sx - 1) > 0.01);
  /* 리셋하는 정상 월드 루프 — 한 프레임마다 정확히 한 번만 얹는다 */
  h.host.reset = true;
  h.W.updateField(0.016, {});
  ok('정상 월드 루프(매 프레임 리셋): y == lift · scale.x == sx · rotation.x == lean', near(h.heroGroup.position.y, poseNow.lift, 1e-6) && near(h.heroGroup.scale.x, poseNow.sx, 1e-6) && near(h.heroGroup.rotation.x, poseNow.lean, 1e-6));
  /* 0.40s 임팩트 */
  U.update(0.05); U.update(0.05);
  ok('임팩트(0.38s~): V144 ultimate 1회(life 0.78) · V143VFX 바닥 균열 crack + 성십자 낙뢰(lightning) 호출', h.calls.ult.length === 1 && h.calls.ult[0].life === 0.78 && h.calls.crack.length === 1 && h.calls.crack[0].o.r === 3.4 && h.calls.lightning.length === 1, { ult: h.calls.ult.length, crack: h.calls.crack.length, lightning: h.calls.lightning.length });
  ok('임팩트: 팩 버스트 flare_01 · magic_01 · spark_01 추가층 + 기존 star_01/star_06', ['flare_01', 'magic_01', 'spark_01', 'star_01', 'star_06'].every(t => h.calls.bursts.some(b => b.tex === t)), Array.from(new Set(h.calls.bursts.map(b => b.tex))));
  ok('임팩트 카메라 펀치: Fd.kick ≥ 1.15 · hitstop ≥ 0.08 · heroSquash', Fd.kick >= 1.15 && Fd.hitstop >= 0.08 && Fd.heroSquash > 0, { kick: Fd.kick, hitstop: Fd.hitstop });
  const kick0 = Fd.kick;
  Fd.kick = 0;
  const laterKicks = laterQ.filter(q => Math.abs(q.dt - 0.10) < 1e-9);
  for (const q of laterKicks) q.fn();
  ok('후속 카메라 펀치(0.10s 후): Fd.kick 0 → ≥ 0.65', Fd.kick >= 0.65, { kick0, after: Fd.kick, n: laterKicks.length });
  /* 여운 불티 4파 텍스처 다양화 */
  for (const q of laterQ.filter(q => q.dt > 0.5 && q.dt < 1.0)) q.fn();
  ok('여운 불티 4파: star_08 · star_05 · magic_02 · trace_01 다양화', ['star_08', 'star_05', 'magic_02', 'trace_01'].every(t => h.calls.bursts.some(b => b.tex === t)), Array.from(new Set(h.calls.bursts.map(b => b.tex))));
  /* 종료 */
  for (let i = 0; i < 20 && U.status().active; i++) U.update(0.05);
  ok('1.26s 종료 — active false · lastFinished 1.26s', U.status().active === false && near(U.lastFinished.t, 1.26, 0.001) && U.lastFinished.aborted === false, U.status());

  /* 12직업 모두 같은 팩 경로 (V143VFX crack r: 비기사 2.9) */
  let clsOK = true;
  for (const cls of CLASSES) {
    const h2 = bootUlt({ reset: true });
    h2.U.begin({ Fd: h2.Fd, hero: h2.hero, cls: cls, def: { ko: cls }, x: 0, z: 0, facing: 0, color: 0xffffff, reduced: false, wave() {}, sak() {}, burst() {}, ultOverlay() {}, applyMotion() {}, later() {} });
    for (let i = 0; i < 9; i++) h2.U.update(0.05);
    if (h2.calls.ult.length !== 1 || h2.calls.crack.length !== 1 || h2.calls.crack[0].o.r !== (cls === 'knight' || cls === 'paladin' ? 3.4 : 2.9)) clsOK = false;
  }
  ok('12직업 전수: V144 ultimate 1회 + V143VFX 바닥 균열 1회(기사/성기사 3.4 · 그 외 2.9)', clsOK);
}

console.log('\n============================================================');
console.log('v151-combo-ult-vfx test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('실패 목록:'); FAILS.forEach(f => console.log('  - ' + f)); }
process.exit(FAIL ? 1 : 0);
