/* 🧹 v161 병렬 1 — 44182 필드 전투 2D 스티커 정리 · LowPolyVFX 3D 전환 · 공격 좌표 오차 수정
   실행: node tests/v161-field-vfx-clean.test.js    (Node + vm · Chromium 0)
   검증:
     [0] 문법 · SAVE_KEY/SAVE_VERSION 불변
     [1] 거대 2D 스티커 제거 — '3 HIT! / FINISH!' · '3연타! / 강타!' · '콤보 N!' 호출 0
     [2] LowPolyVFX 3D 불티 배선 — _lpVfx · hero/wild 타격점 coordinates · star_08 평면 별 버스트 제거 · 미탑재 no-op
     [3] 좌표 오차 수정 — _hitAnchor 순수 함수(뒤통수 적중 스냅 · 정면 유지 · 빈 스윙 폴백) · 검기/불티가 접촉 좌표(_ctX/_ctZ)에 터짐
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

const HERO_PATH = 'js/petland-hero.js', WILD_PATH = 'js/petland-wild-v93.js', TEST_PATH = 'tests/v161-field-vfx-clean.test.js';
const HERO = read(HERO_PATH), WILD = read(WILD_PATH);
const HERO_NC = stripComments(HERO);

section('[0] 문법 · 불변');
{
  let syn = true, err = '';
  for (const f of [HERO_PATH, WILD_PATH, TEST_PATH]) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — petland-hero.js · petland-wild-v93.js · 테스트', syn, err);
  const CORE = read('js/petland-v96-core.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE));
}

section('[1] 거대 2D 스티커 제거 — 3 HIT!/FINISH! · 3연타!/강타! · 콤보 N!');
{
  const sb = HERO.slice(HERO.indexOf('W.showComboBadge = function'), HERO.indexOf('/* ================================================================ v44'));
  ok('showComboBadge = 무해 no-op (DOM 생성/애니메이션 0 · return false · disabled 기록)', /return false;/.test(sb) && !/classList\.add\('go'\)/.test(sb) && !/innerHTML/.test(sb) && /disabled: true/.test(sb));
  ok('콤보 배지 스타일/함수 원문은 호환 유지 (v142 CSS 검증 통과용)', HERO.indexOf('#v108ComboBadge{') >= 0 && HERO.indexOf('#v108ComboBadge.fin{color:#FB7185;font-size:32px;') >= 0);
  ok('showComboBadge 호출 0 (필드·던전·레거시 전부)', (HERO_NC.match(/W\.showComboBadge\(/g) || []).length === 0, (HERO_NC.match(/W\.showComboBadge\(/g) || []).length);
  ok('_popWorld 호출 0 — 정의만 남음 (3연타!·강타!·필살기! CPL_POP 스티커 제거)', (HERO_NC.match(/_popWorld\(/g) || []).length === 1);
  ok("'3연타!' · '강타!' · '필살기' · '콤보 N!' 스티커 리터럴/호출 0", !/'3연타!'/.test(HERO_NC) && !/'강타!'/.test(HERO_NC) && !/'필살기'/.test(HERO_NC) && !/_heroFloat\('콤보/.test(HERO_NC) && !/'콤보 ' \+/.test(HERO_NC));
  const sfaStart = HERO_NC.indexOf('function starterFieldAction(Fd,h,g,skill){');
  const sfa = HERO_NC.slice(sfaStart, HERO_NC.indexOf('W.heroFieldAttack = function(){', sfaStart));
  ok('starterFieldAction — 콤보 스티커/배지 0', sfa.length > 500 && !/showComboBadge/.test(sfa) && !/콤보/.test(sfa));
  ok('작은 데미지 숫자는 유지 — wild hitMob floatAt · holdPath 작은 · float3d (제거 아님)', /floatAt\(/.test(WILD) && /UI\.floatTextWorld/.test(read('js/petland-v92.js')));
}

section('[2] LowPolyVFX 3D 불티 배선 · 평면 별 버스트(star_08) 제거');
{
  ok('_lpVfx 헬퍼 + 12직업 테마 매핑', /function _lpVfx\(scene, x, y, z, cls, strong\)/.test(HERO) && /var _LP_THEME = \{ knight: 'holy'/.test(HERO) && /ranger: 'earth', druid: 'earth'/.test(HERO));
  const jz = HERO.slice(HERO.indexOf('function _heroFinisherFieldJuice('), HERO.indexOf('function nativeRigHero('));
  ok('_heroFinisherFieldJuice — CPL_POP 스티커 → _lpVfx(strong) 타격점 3D 불티', /_lpVfx\(Fd\.scene, hx, 1\.05, hz, g \? g\.cls : 'knight', true\)/.test(jz) && !/_popWorld/.test(jz));
  const sfaStartH = HERO.indexOf('function starterFieldAction(Fd,h,g,skill){');
  const sfa = HERO.slice(sfaStartH, HERO.indexOf('W.heroFieldAttack = function(){', sfaStartH));
  ok('starterFieldAction — 일반 타격 _lpVfx(false) · 피니셔/스킬은 _heroFinisherFieldJuice(strong) · D.Sakuga.hit( 평면 별 플래시 0', /if \(!\(skill \|\| fin\)\) \{ try \{ _lpVfx\(Fd\.scene, _ctX, unarmed \? 1\.15 : 1\.05, _ctZ, g\.cls, false\)/.test(sfa) && !/D\.Sakuga\.hit\(/.test(sfa));
  ok('starterFieldAction — star_08 평면 별 스프라이트 버스트 0', !/star_08/.test(stripComments(sfa)) && !/Fd\.fx\.burst/.test(sfa));
  const dgs = HERO.slice(HERO.indexOf('W.heroDungeonStrike = function'), HERO.indexOf('/* ================================================================ v9.2: 필드 액션'));
  ok('heroDungeonStrike — 3연타!/강타! 스티커 → _lpVfx(strong)', /_lpVfx\(G\.scene, bx, 1\.05, bz, g\.cls, true\)/.test(dgs) && !/_popWorld/.test(dgs));
  const rsi = WILD.slice(WILD.indexOf('W.resolveStarterImpact=function'), WILD.indexOf('W.commitWildStrike ='));
  const rsiNC = stripComments(rsi);
  ok('wild resolveStarterImpact — star_08 평면 별 버스트 제거 → LowPolyVFX.sparks (타격점 o.x,o.z)', /star_08/.test(rsiNC) === false && /LPw\.attach\(Fd\.scene\)/.test(rsiNC) && /LPw\.sparks\(\{ x: o\.x, y: 1\.05, z: o\.z \}/.test(rsiNC) && !/Fd\.fx\?\.burst/.test(rsiNC));
  ok('wild — 데미지 숫자 floatAt 유지 · LowPolyVFX 없으면 no-op (LPw null 가드)', /function floatAt\(/.test(WILD) && /if \(LPw && Fd\.scene\)/.test(rsi));
  /* _lpVfx 런타임 — 미탑재 no-op · 탑재 시 좌표/클래스별 테마 */
  const hpIdx = HERO.indexOf('var _LP_THEME =');
  const hpEnd = HERO.indexOf('/* ---------- 히어로 로컬 VFX (v143:');
  const helperSrc = HERO.slice(hpIdx, hpEnd);
  const calls = [];
  function runHelper(LP) {
    const sb = { window: { LowPolyVFX: LP }, D: {}, W: {}, Math: Math, isFinite: isFinite };
    sb.window.window = sb.window;
    vm.runInNewContext(helperSrc, sb, { filename: 'hero-helper.js' });
    return { W: sb.W, sb };
  }
  const W0 = runHelper(null);
  ok('_hitAnchor 공개 · 헬퍼 추출 성공', typeof W0.W._hitAnchor === 'function' && typeof W0.sb._lpVfx === 'function');
  const fakeLP = { THEMES: { fire: { colors: [0xff9a7a, 0xffffff] }, holy: { colors: [0xbfe0ff, 0xffffff] } }, attach(s) { calls.push(['attach', s]); }, sparks(p, o) { calls.push(['sparks', p, o]); return o.count; }, smoke(p, o) { calls.push(['smoke', p, o]); return o.count; } };
  const W1 = runHelper(fakeLP);
  let noLp = -1; try { noLp = W0.sb._lpVfx('SCENE', 1, 1, 2, 'knight', true); } catch (e) { noLp = -999; }
  ok('LowPolyVFX 미탑재 시 예외 0 · 반환 0 (안전 no-op)', noLp === 0, noLp);
  const n1 = W1.sb._lpVfx('SCENE', 3.5, 1.05, -2.25, 'knight', false);
  ok('_lpVfx(false) — attach + sparks 만 (count 7 · holy 색) · smoke 0 · 반환 7', n1 === 7 && calls.some((c) => c[0] === 'attach' && c[1] === 'SCENE') && calls.filter((c) => c[0] === 'sparks').length === 1 && calls.filter((c) => c[0] === 'smoke').length === 0 && calls.find((c) => c[0] === 'sparks')[1].x === 3.5 && calls.find((c) => c[0] === 'sparks')[1].z === -2.25, calls.map((c) => c[0]));
  calls.length = 0;
  const n2 = W1.sb._lpVfx('SCENE', 1, 1.05, 2, 'barbarian', true);
  ok('_lpVfx(true, barbarian) — fire 색 · sparks 14 + smoke 3 = 17', n2 === 17 && calls.filter((c) => c[0] === 'sparks').length === 1 && calls.filter((c) => c[0] === 'smoke').length === 1 && JSON.stringify(calls.find((c) => c[0] === 'sparks')[2].colors) === JSON.stringify([0xff9a7a, 0xffffff]), n2);
  calls.length = 0;
  const n3 = W1.sb._lpVfx(null, 1, 1, 2, 'knight', true);
  ok('씬 없음 → 예외 0 · 반환 0', n3 === 0 && W1.sb._lpVfx('S', 1, 1, 2, 'knight', true) === 17);
}

section('[3] 좌표 오차 수정 — 적중 대상 기준 스냅 · 검기/불티 접촉 좌표');
{
  const hpIdx = HERO.indexOf('var _LP_THEME =');
  const hpEnd = HERO.indexOf('/* ---------- 히어로 로컬 VFX (v143:');
  const sb = { window: {}, D: {}, W: {}, Math: Math, isFinite: isFinite };
  vm.runInNewContext(HERO.slice(hpIdx, hpEnd), sb, { filename: 'hero-helper.js' });
  const HA = sb.W._hitAnchor;
  /* 44182 재현: 기사(0,0)가 오른쪽(+x, facing π/2)을 보고 있는데 실제 적은 왼쪽(-0.45, 0)에 붙어 있음 */
  const behind = HA(0, 0, Math.PI / 2, { x: -0.45, z: 0 });
  ok('뒤통수 적중 — 기준점 = 실제 적 좌표(-0.45, 0) · 각도 -π/2 로 스냅(허공 +x 아님)', near(behind.x, -0.45) && near(behind.z, 0) && near(behind.angle, -Math.PI / 2) && behind.snapped === true, behind);
  const front = HA(0, 0, 0.3, { x: Math.sin(0.3) * 1.4, z: Math.cos(0.3) * 1.4 });
  ok('정면 적중 — 각도 유지(facing 0.3) · snapped false', near(front.angle, 0.3, 1e-9) && front.snapped === false && near(front.x, Math.sin(0.3) * 1.4, 1e-9));
  const whiff = HA(1, 2, 0, null);
  ok('빈 스윙(contact 없음) — 기존 p + facing×1.2 폴백 · snapped false', near(whiff.x, 1) && near(whiff.z, 3.2) && whiff.snapped === false, whiff);
  const same = HA(2, 2, 1.1, { x: 2, z: 2 });
  ok('접촉 좌표 = 플레이어 좌표(초근접 0) — 각도 유지 · NaN 0', near(same.angle, 1.1) && same.snapped === false && isFinite(same.x) && isFinite(same.z));
  const sfaStart2 = HERO.indexOf('function starterFieldAction(Fd,h,g,skill){');
  const sfa = HERO.slice(sfaStart2, HERO.indexOf('W.heroFieldAttack = function(){', sfaStart2));
  ok('impact() — _hitAnchor(p.x,p.z,p.facing, contact) 로 접촉 좌표 계산 · 스냅 시 p.facing + h.group.rotation.y 둘 다 보정', /const _ct = _hitAnchor\(p\.x, p\.z, p\.facing, _cp0\);/.test(sfa) && /if \(_ct\.snapped\) \{ p\.facing = _ct\.angle; try \{ h\.group\.rotation\.y = _ct\.angle; \} catch \(e\) \{\} \}/.test(sfa));
  ok('검기 — p.x + _dx 방향이 아니라 적중 좌표 _ctX/_ctZ 에서 3D 로 터짐 (주 검기·강타·스킬 전부 · v168 _heroSak3D)', /_heroSak3D\(Fd\.scene, _k, \{ x: _ctX, y: 1\.15, z: _ctZ,/.test(sfa) && /'ground_slam' : 'slash_cross', \{ x: _ctX, y: skill \? 0\.9 : 1\.25, z: _ctZ,/.test(sfa) && /_heroSak3D\(Fd\.scene, g\.cls === 'mage' \? 'charge_aura' : 'thrust_pierce', \{ x: _ctX, y: 1\.2, z: _ctZ,/.test(sfa) && !/x: p\.x \+ _dx \* \(skill \? 1\.6 : 1\.0\)/.test(sfa));
  ok('강타·스킬 충격 임팩트 좌표 _rx/_rz = _ctX/_ctZ (허공 금지)', /const _rx = _ctX, _rz = _ctZ;/.test(sfa));
  /* 근접 사거리 안의 적을 조이스틱보다 우선해 바라본다 (검기 리본이 처음부터 적 방향) */
  const aimIdx = sfa.indexOf('meleeSnap: true'); const fneIdx = sfa.indexOf('if (!_aim) _aim = W.faceNearestEnemy');
  ok('스윙 전 조준 — 근접 사거리(+0.7m) 안의 적에게 _applyAim(meleeSnap) · 없을 때만 faceNearestEnemy(5.5)', aimIdx > 0 && fneIdx > aimIdx && /const _reachAim = \(g\.weaponOn === false \? Math\.min\(g\.range \|\| 2\.2, 2\.2\) : \(g\.range \|\| 2\.6\)\) \+ 0\.7;/.test(sfa) && /if \(_near && W\._applyAim\) \{ _aim = W\._applyAim\('field', p, _near, _nd, \{ locked: true, meleeSnap: true \}\); if \(W\.lockTarget\) W\.lockTarget\('field', _near\); \}/.test(sfa));
}

console.log('\n=== v161-field-vfx-clean 결과: PASS ' + PASS + ' / FAIL ' + FAIL + ' ===');
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
process.exit(0);
