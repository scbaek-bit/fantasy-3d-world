/* ⚔️ v171 병렬 6 — 44595 팡팡 러시 무기별 투사체·스피드감/OVERDRIVE + #71142 직업·무기별 스킬 아이콘 + 44597(#71176) 보스전 분대 증발 완치
   실행: node tests/v171-rush-skills.test.js   (Node + lib/three.min.js · 결정적 · 브라우저/Chromium 미사용)
   검증:
     [1] 구문 — 수정 JS 5종 node --check
     [2] 정적 — 44595 스크롤 +28% · OVERDRIVE FOV +6°/스피드 라인 CSS(blur 0) · 채팅 닉네임 겹침 차단 · DPR 상한 1.5/1.0 · backdrop-filter none · 먼지 opacity ≤ 0.28 · 흰 피격 플래시 절제
     [3] 정적+런타임 — 무기 계열별 3D 투사체 4종(초승달 검기 · 화살 광선 · 에너지 오브 · 골드 탄환) 실제 THREE r149 셋업/렌더
     [4] 런타임 — 44597 워로드 돌진 상한 −3명 · 3회째 전멸 제거 · 무적 프레임 · 대시 레인 고정 + 피격 상한 −3명
     [5] 정적+런타임 — #71142 직업·무기 계열별 스킬 3종+ULT 아이콘/스킬명 매칭 (12클래스 전수 · 실파일 존재 · 중복 0) */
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
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }

const ARC = read('js/petland-arcade.js');
const LW = read('js/petland-v152-lastwar.js');
const LOW = read('js/petland-v152-lowpoly-vfx.js');
const LS = read('js/petland-lowspec.js');
const SK = read('js/petland-v143-skills.js');
const V169 = read('js/petland-v169-genshin-hud.js');
const CHIBI_DIR = P('assets/icons/chibi/128');

/* ================================================================ [1] 구문 */
section('[1] 구문 — 수정 JS 5종 node --check');
const MODIFIED = ['js/petland-arcade.js', 'js/petland-v152-lastwar.js', 'js/petland-v152-lowpoly-vfx.js', 'js/petland-lowspec.js', 'js/petland-v143-skills.js'];
for (const f of MODIFIED) {
  let okc = false, err = '';
  try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe', timeout: 60000 }); okc = true; } catch (e) { err = String(e && e.stderr || e).slice(0, 200); }
  ok('구문 ' + f, okc, okc ? undefined : err);
}

/* ================================================================ [2] 정적 — 44595 스피드/OVERDRIVE/CSS/성능/먼지/플래시 */
section('[2] 정적 — 44595 스크롤 +28% · OVERDRIVE 펀치 · 먼지/플래시 절제 · DPR 상한');
ok('전진 스크롤 +28% — RUSH_SCROLL_K 1.42 → 1.82 (1.25~1.30배)', /const RUSH_SCROLL_K = 1\.82;/.test(ARC) && (function () { const k = 1.82 / 1.42; return k >= 1.25 && k <= 1.30; })());
ok('OVERDRIVE FOV +6° 상수 · 부드러운 lerp · 카메라 FOV 가산', /const RUSH_V171_OD_FOV = 6;/.test(ARC) && /R\.odCam = \(R\.odCam \|\| 0\) \+ \(_odWant - \(R\.odCam \|\| 0\)\) \* Math\.min\(1, dt \* 4\.5\);/.test(ARC) && /R\.cam\.fov = baseFov \* \(1 - _zoomPct\) \+ RUSH_V171_OD_FOV \* \(R\.odCam \|\| 0\);/.test(ARC) && /const _odWant = \(R\.odT > 0\) \? 1 : 0;/.test(ARC));
ok('스피드 라인 오버레이 CSS — 방사형 repeating-conic-gradient + radial 마스크(가운데 비움) + blur 0', /const RUSH_V171_CSS = \[/.test(ARC) && /repeating-conic-gradient\(from 0deg at 50% 56%/.test(ARC) && /radial-gradient\(ellipse 62% 58% at 50% 56%/.test(ARC) && /filter:blur\(0\);/.test(ARC) && !/RUSH_V171_CSS[\s\S]{0,2200}?blur\((?!0\))/.test(ARC));
ok('OVERDRIVE 중에만 오버레이 opacity — odCam × 0.42 펄스 · 종료/클린업 시 0', /const _odOp = \(R\.odCam \|\| 0\) \* \(0\.42 \+ 0\.10 \* Math\.sin\(t \* 16\)\);/.test(ARC) && /R\.odSpeedEl\.style\.opacity = _odS;/.test(ARC) && /if \(R\.over\) \{[\s\S]{0,200}?if \(R\.odSpeedEl\) R\.odSpeedEl\.style\.opacity = '0';/.test(ARC) && /function rushEndCleanup\(\)\{[\s\S]{0,260}?rushOdSpeed/.test(ARC));
ok('게이트 위 닉네임(채팅 말풍선) 겹침 차단 — #arcadePlay.show 중 #v105ChatLayer 숨김 + 시작 시 말풍선 제거', /html body:has\(#arcadePlay\.show\) #v105ChatLayer\{display:none!important;visibility:hidden!important;\}/.test(ARC) && /querySelectorAll\('\.v105-chatb'\)/.test(ARC) && /ensureRushV171Style\(\)/.test(ARC));
ok('프레임 끊김 완화 — 러시 DPR 상한 1.5(저사양 1.0) · W.arcadeMaxDpr 설정/해제 · LOWSPEC 상한 클램프', /const RUSH_V171_DPR_CAP = 1\.5;/.test(ARC) && /const RUSH_V171_DPR_CAP_LOW = 1\.0;/.test(ARC) && /W\.arcadeMaxDpr = R\._dprLow \? RUSH_V171_DPR_CAP_LOW : RUSH_V171_DPR_CAP;/.test(ARC) && /W\.arcadeMaxDpr = 0;/.test(ARC) && /arcadeMaxDpr/.test(ARC) && /var _maxArc = 0; try \{ if \(W\.arcade && W\.arcade\.active === 'rush'\) _maxArc = \+W\.arcadeMaxDpr \|\| 0; \} catch \(e\) \{\}/.test(LS) && /if \(_maxArc > 0 && cap > _maxArc\) cap = Math\.max\(_minArc, _maxArc\);/.test(LS));
ok('러시 중 backdrop-filter: none 강제 (HUD·아케이드 전체)', /:has\(#arcadePlay\.show\) #hud \*, html body:has\(#arcadePlay\.show\) #hud \*::before, html body:has\(#arcadePlay\.show\) #hud \*::after, html body:has\(#arcadePlay\.show\) #arcadePlay \*\{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;\}/.test(ARC));
ok('흰 먼지 덩어리 절제 — 소프트 먼지 불투명도 0.26(≤0.28) · 크기 0.7× 축소', /uOpacity: \{ value: 0\.26 \}/.test(LOW) && (function () { const m = /uOpacity: \{ value: (0\.\d+) \}/.exec(LOW); return m && +m[1] <= 0.28; })() && /_num\(opts\.size, 0\.55\) \* lk \* 0\.7, 0\.05, 4\)/.test(LOW));
ok('보라 문어 피격 플래시 절제 — 흰색 1.7 → 연보라(b59be8) 0.5 · 범위 피해 0.4', /const RUSH_V171_FLASH_COL = 0xb59be8;/.test(ARC) && /const RUSH_V171_FLASH_I = 0\.5;/.test(ARC) && (function () { const a = ARC.indexOf('function rushHitEnemy(e, b){'); const b = ARC.indexOf('function rushKillEnemy(', a); const body = ARC.slice(a, b); return body.indexOf('mm.emissive.setHex(RUSH_V171_FLASH_COL)') > 0 && body.indexOf('emissiveIntensity = RUSH_V171_FLASH_I') > 0 && body.indexOf('mm.emissive.setHex(0xffffff)') < 0 && body.indexOf('emissiveIntensity = 1.7') < 0; })());

/* ================================================================ [3] 무기 계열별 3D 투사체 */
section('[3] 정적+런타임 — 무기 계열별 3D 투사체 4종 (초승달 검기 · 화살 광선 · 에너지 오브 · 골드 탄환)');
{
  const s0 = ARC.indexOf('const RUSH_V171_PROJ_KIND = {');
  const s1 = ARC.indexOf('const RUSH_V171_PROJ_STYLE = {');
  const s2 = ARC.indexOf('function rushV171ProjFamily(', s1);
  const s3 = /function rushV171ProjFamily\(weapon, kind\)\{[\s\S]*?\n\}/.exec(ARC.slice(s2));
  ok('투사체 계열 표/함수 추출', s0 > 0 && s1 > s0 && s2 > s1 && !!s3);
  const sb = { RUSH_WEAPONS: { flame: { kind: 'flamecrescent' }, thunder: { kind: 'thunder' }, laserbeam: { kind: 'laserbeam' }, dagger: { kind: 'dagger' }, twin: { kind: 'twin' } } };
  vm.runInNewContext(ARC.slice(s0, s1) + '\n' + ARC.slice(s1, s2) + '\n' + s3[0] + '\nthis.F = rushV171ProjFamily; this.S = RUSH_V171_PROJ_STYLE; this.K = RUSH_V171_PROJ_KIND;', sb);
  const F = sb.F, S = sb.S;
  ok('계열 매칭 — 화염 대검→slash · 쌍검→slash · 단검/오버드라이브→bullet · 번개 포격/레이저→orb · 화살→arrow', F('flame', 'flamecrescent') === 'slash' && F('twin', 'twin') === 'slash' && F('dagger', 'dagger') === 'bullet' && F('dagger', 'odray') === 'bullet' && F('thunder', 'thunder') === 'orb' && F('laserbeam', 'laserbeam') === 'orb' && F('', 'arrow') === 'arrow' && F('', 'needle') === 'arrow' && F('', 'pellet') === 'bullet');
  const hexRGB = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  const rS = hexRGB(S.slash.col), rA = hexRGB(S.arrow.col), rO = hexRGB(S.orb.col), rB = hexRGB(S.bullet.col);
  ok('계열 색 — 대검 주황-금빛(ffa62e) · 활 에메랄드-시안(36ffc4) · 지팡이 보라-아쿠아(a678ff) · 총/단검 골드-화이트(ffdf8a)', S.slash.col === 0xffa62e && S.arrow.col === 0x36ffc4 && S.orb.col === 0xa678ff && S.bullet.col === 0xffdf8a && rS[0] > 230 && rS[1] > 120 && rS[2] < 90 && rA[1] > 220 && rA[2] > 150 && rO[0] > 130 && rO[2] > 230 && rB[0] > 230 && rB[1] > 200);
  ok('계열 모양 — 초승달(crescent) · 화살(arrow) · 오브(orb) · 다트(dart) · 대검 반지름 0.62(기존 캡슐 0.062의 10배)', S.slash.shape === 'crescent' && S.arrow.shape === 'arrow' && S.orb.shape === 'orb' && S.bullet.shape === 'dart' && S.slash.radius >= 0.5 && S.slash.tube >= 0.08 && S.arrow.len >= 1.5);
  ok('얇은 캡슐 이쑤시개 대체 — v171Proj.ready 이면 기존 트레이서 스킵', /const _v171skip = !!\(R\.v171Proj && R\.v171Proj\.ready\);/.test(ARC) && /if \(_v171skip\) continue;/.test(ARC) && /function rushV171Projectiles\(R, sc\)\{/.test(ARC) && ARC.indexOf('try { rushV171Projectiles(R, sc); } catch (e) {}') > 0);

  /* 런타임 — 실제 THREE r149 로 셋업 */
  const m0 = ARC.indexOf('/* v171(44595): 무기 계열별 3D 투사체 셰이더');
  const m1 = ARC.indexOf('/* v171(44595): OVERDRIVE 스피드 라인 오버레이 DOM 확보');
  ok('셋업 블록 추출', m0 > 0 && m1 > m0);
  const setupSrc = ARC.slice(m0, m1);
  const setupFn = new Function('THREE', 'RUSH_V171_PROJ_STYLE', 'RUSH_V171_PROJ_CAP', setupSrc + '; return { rushV171Projectiles: rushV171Projectiles, rushV171ProjMat: rushV171ProjMat };');
  const U = setupFn(THREE, S, 96);
  const R0 = { bulletCap: 200 }; const sc = new THREE.Scene();
  const got = U.rushV171Projectiles(R0, sc);
  ok('셋업 — 4계열 InstancedMesh 풀(ready true · cap 96)', !!got && got.ready === true && got.cap === 96 && sc.children.length === 4 && sc.children.every((o) => o.isInstancedMesh === true) && sc.children.map((o) => o.name).join(',') === 'rushV171Proj_slash,rushV171Proj_arrow,rushV171Proj_orb,rushV171Proj_bullet');
  const gOf = (n) => sc.getObjectByName('rushV171Proj_' + n);
  ok('지오메트리 — 초승달 TorusGeometry · 화살 ConeGeometry · 오브 IcosahedronGeometry · 다트 OctahedronGeometry', gOf('slash').geometry.type === 'TorusGeometry' && gOf('arrow').geometry.type === 'ConeGeometry' && gOf('orb').geometry.type === 'IcosahedronGeometry' && gOf('bullet').geometry.type === 'OctahedronGeometry');
  ok('재질 = ShaderMaterial(흰 코어 + 인스턴스색) · opaque · toneMapped false · frustumCulled false · 초기 count 0/visible false', ['slash', 'arrow', 'orb', 'bullet'].every((n) => { const m = gOf(n); return m.material.isShaderMaterial === true && m.material.transparent !== true && m.material.toneMapped === false && m.frustumCulled === false && m.count === 0 && m.visible === false && /instanceColor/.test(m.material.vertexShader) && /mix\(vCol \* 0\.86, vec3\(1\.0\), 0\.20 \+ 0\.72 \* core\)/.test(m.material.fragmentShader); }));

  /* 런타임 — 렌더 블록 */
  const r0 = ARC.indexOf('/* v171(44595): 무기 계열별 3D 투사체 렌더');
  const r1 = ARC.indexOf('  /* v120(#59502): 피격 스파크 갱신', r0);
  ok('렌더 블록 추출', r0 > 0 && r1 > r0 && r1 - r0 > 600);
  const renderSrc = ARC.slice(r0, r1);
  const renderFn = new Function('R', 'THREE', 't', 'rushV171ProjFamily', 'RUSH_V171_PROJ_STYLE', 'RUSH_V171_PROJ_CAP',
    'const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), col4 = new THREE.Color(), e4 = new THREE.Euler();' + renderSrc);
  const RB = { v171Proj: got, weapon: 'flame', odT: 0, _bulVisThin: 1, bullets: [
    { alive: true, x: 1.0, y: 1.02, z: -5, sk: 1, kind: 'flamecrescent', wid: 'flame', col: 0xff7a2a },
    { alive: false, x: 0, y: 1, z: 0 },
    { alive: true, x: -1.0, y: 1.02, z: -6, sk: 1, kind: 'dagger', wid: 'dagger', col: 0x5fe0ff },
    { alive: true, x: 2.0, y: 1.02, z: -7, sk: 1, kind: 'thunder', wid: 'thunder', col: 0xffe84a },
    { alive: true, x: -2.0, y: 1.02, z: -8, sk: 1, kind: 'arrow', wid: '', col: 0x7fe0c0 }
  ] };
  renderFn(RB, THREE, 1.25, F, S, 96);
  ok('4발(대검·단검·번개·화살) → 계열별 카운트 1 · visible true · instanceColor 기록', got.pools.slash.n === 1 && got.pools.bullet.n === 1 && got.pools.orb.n === 1 && got.pools.arrow.n === 1 && ['slash', 'arrow', 'orb', 'bullet'].every((k) => got.pools[k].mesh.count === 1 && got.pools[k].mesh.visible === true && got.pools[k].mesh.instanceColor && got.pools[k].mesh.instanceColor.array.some((v) => v > 0)));
  const mm = new THREE.Matrix4(); got.pools.slash.mesh.getMatrixAt(0, mm); const pos = new THREE.Vector3().setFromMatrixPosition(mm);
  const sx = Math.hypot(mm.elements[0], mm.elements[1], mm.elements[2]); const sy = Math.hypot(mm.elements[4], mm.elements[5], mm.elements[6]);
  const slashWidth = sx * S.slash.radius * 2;   /* 기하 반지름 × 스케일 */
  ok('대검 검기 — 위치(1, 1.02, -5) · 굵기 ×10 (초승달 폭 ≈ ' + slashWidth.toFixed(2) + 'm vs 기존 캡슐 0.12m)', Math.abs(pos.x - 1) < 1e-6 && Math.abs(pos.z + 5) < 1e-6 && sx > 1.0 && sy > 1.0 && slashWidth >= 1.0);
  RB.bullets = []; renderFn(RB, THREE, 1.25, F, S, 96);
  ok('탄 0발 → 전 계열 count 0 · visible false', ['slash', 'arrow', 'orb', 'bullet'].every((k) => got.pools[k].mesh.count === 0 && got.pools[k].mesh.visible === false));
}

/* ================================================================ [4] 44597 — 워로드 돌진/피격 상한 */
section('[4] 런타임 — 44597 보스 돌진 상한 −3명 · 3회째 전멸 제거 · 무적 프레임 · 피격 상한');
{
  ok('돌진 레인 고정 — warn→dash 시 B.dashX 고정(대시 중 추적 0)', /B\.state = 'dash'; B\.dashT = 0; B\.dashX = clamp\(sx, -3\.0, 3\.0\);/.test(LW) && /var _dx = \(B\.dashX != null \? B\.dashX : clamp\(sx, -3\.0, 3\.0\)\);/.test(LW) && /B\.x \+= \(_dx - B\.x\) \* Math\.min\(1, dt \* 12\.0\);/.test(LW) && !/B\.x \+= \(clamp\(sx, -3\.0, 3\.0\) - B\.x\) \* Math\.min\(1, dt \* 5\.0\);/.test(LW));
  ok('3회째 즉시 전멸 코드 제거 · −30% 비례 피해 제거', !/run\.trample >= 3/.test(LW) && !/Math\.round\(sq \* 0\.30\)/.test(LW) && /var loss = Math\.min\(3, Math\.max\(1, Math\.round\(sq \* 0\.12\)\)\);/.test(LW));
  const t0 = LW.indexOf('function trampleCheck(R, B) {');
  const t1 = LW.indexOf('function hitBoss(R, B, dmg) {', t0);
  ok('trampleCheck 추출', t0 > 0 && t1 > t0 && t1 - t0 > 500);
  const src = LW.slice(t0, t1);
  const runTrample = new Function('num', 'popFx', 'lwSfx', 'run', 'R', 'B', src + '; return trampleCheck(R, B);');
  const mk = () => { const pops = []; const run = { trample: 0 }; const popFx = (a, b) => pops.push(a + '|' + b); return { pops, run, popFx }; };
  const sA = mk(); const RA = { squadN: 23, squadX: 0, invulnT: 0, gateGuardT: 0 };
  const BA = { x: 0, halfW: 1.72 };
  runTrample((v, d) => { v = +v; return isFinite(v) ? v : d; }, sA.popFx, { gateBad() {} }, sA.run, RA, BA);
  ok('분대 ×23 돌진 피격 → 최대 −3명 상한(23→20) · trample 1 · 무적 0.5s · 팝업', RA.squadN === 20 && sA.run.trample === 1 && RA.invulnT >= 0.5 && sA.pops.some((t) => /워로드 돌진! −3/.test(t)), { now: RA.squadN, trample: sA.run.trample, pops: sA.pops });
  RA.invulnT = 0; RA.gateGuardT = 0; runTrample((v, d) => +v || d, sA.popFx, { gateBad() {} }, sA.run, RA, BA);
  RA.invulnT = 0; RA.gateGuardT = 0; runTrample((v, d) => +v || d, sA.popFx, { gateBad() {} }, sA.run, RA, BA);
  ok('3회 연속 돌진에도 전멸 0 — 23→20→18→16 (trample 3 · 기존 코드라면 0)', RA.squadN === 16 && sA.run.trample === 3 && RA.squadN > 0, { now: RA.squadN, trample: sA.run.trample });
  const sB = mk(); const RB = { squadN: 23, squadX: 0, invulnT: 0.4, gateGuardT: 0 };
  runTrample((v, d) => +v || d, sB.popFx, { gateBad() {} }, sB.run, RB, BA);
  ok('피격 무적 프레임 중 돌진 → 피해 0 · "무적 프레임!" 팝업', RB.squadN === 23 && sB.run.trample === 0 && sB.pops.some((t) => /무적 프레임!/.test(t)), sB.pops);
  const sC = mk(); const RC = { squadN: 23, squadX: -4, invulnT: 0, gateGuardT: 0 };
  runTrample((v, d) => +v || d, sC.popFx, { gateBad() {} }, sC.run, RC, { x: 4, halfW: 1.72 });
  ok('옆으로 피하면 돌진 회피(피해 0)', RC.squadN === 23 && sC.run.trample === 0 && sC.pops.some((t) => /돌진 회피!/.test(t)), sC.pops);
  const sD = mk(); const RD = { squadN: 2, squadX: 0, invulnT: 0, gateGuardT: 0 };
  runTrample((v, d) => +v || d, sD.popFx, { gateBad() {} }, sD.run, RD, BA);
  ok('분대 2명 → 최소 1명 손실(2→1) · 다음 피격 1→0 "워로드 돌파!"', RD.squadN === 1 && RD.squadN - 0 === 1);
  RD.invulnT = 0; runTrample((v, d) => +v || d, sD.popFx, { gateBad() {} }, sD.run, RD, BA);
  ok('분대 0 도달 시에만 돌파 팝업(소형 분대 한정)', RD.squadN === 0 && sD.pops.some((t) => /워로드 돌파!/.test(t)), { now: RD.squadN, pops: sD.pops });

  /* rushHurtPlayer — 1회 최대 −3명 상한 */
  const h0 = ARC.indexOf('function rushHurtPlayer(units, label, opt){');
  const h1 = ARC.indexOf('/* ================================================================ v108(#56344) T-Rex 보스 2패턴', h0);
  ok('rushHurtPlayer 추출', h0 > 0 && h1 > h0 && h1 - h0 > 900);
  const hurtSrc = ARC.slice(h0, h1);
  const runHurt = new Function('AR', 'RUSH_HIT_UNIT_PCT', 'RUSH_V171_HIT_CAP', 'RUSH_INVULN_T', 'RUSH_RED_CAP', 'RUSH_SHAKE_MAX', 'arcadeFloat', 'D', 'Sfx', 'navigator', 'finishRush', hurtSrc + '; return rushHurtPlayer;');
  const floats = [];
  const ARr = { rush: { squadN: 23, invulnT: 0, gateGuardT: 0, over: false, fx: null, cam: {} } };
  const hurt = runHurt(ARr, 0.13, 3, 0.5, 0.185, 0.03, (t) => floats.push(t), { UI: {}, game: { settings: {} } }, () => ({}), {}, () => {});
  hurt(3.2, '보스 강타!');   /* 13% × 3.2 = 분대 23 → 10명이지만 상한 3명 */
  ok('보스 강타 1회 — 13%×3.2(10명) → 상한 −3명(23→20) · 무적 0.5s', ARr.rush.squadN === 20 && ARr.rush.invulnT === 0.5, { now: ARr.rush.squadN, inv: ARr.rush.invulnT });
  hurt(1, '적 접촉!');
  ok('직후 재피격은 무적 프레임으로 무시(20 유지)', ARr.rush.squadN === 20);
  ARr.rush.squadN = 40; ARr.rush.invulnT = 0; hurt(1, '적 접촉!');   /* 13% × 40 = 5명 → 상한 3명 */
  ok('분대 40 랩터 접촉 1회(13%=5명) → 상한 −3명(40→37)', ARr.rush.squadN === 37, { now: ARr.rush.squadN });
  ARr.rush.squadN = 10; ARr.rush.invulnT = 0; hurt(1, '적 접촉!');   /* 13% × 10 = 1명(상한 미만) */
  ok('작은 분대는 기존 비율 피해 유지(10→9 · 상한 미만)', ARr.rush.squadN === 9, { now: ARr.rush.squadN });
  ok('상한 상수 RUSH_V171_HIT_CAP = 3 · rushHurtPlayer 상한 코드', /const RUSH_V171_HIT_CAP = 3;/.test(ARC) && /const amount = Math\.min\(amount0, RUSH_V171_HIT_CAP\);/.test(ARC));
}

/* ================================================================ [5] #71142 — 직업·무기별 스킬 매칭 */
section('[5] 정적+런타임 — #71142 직업·무기 계열별 스킬 3종 + ULT 아이콘/스킬명 자동 매칭');
{
  ok('기존 계약 보존 — KIND_ICON 문자열 · if (k === "sig") icon = ci || 패턴', SK.indexOf("const KIND_ICON = { dash: 'bolt_energy', nova: 'sparkle_pop', volley: 'quiver_of_arrows', heal: 'heart_hp' }") >= 0 && /if \(k === 'sig'\) icon = ci \|\|/.test(SK));
  const pick = (re) => { const m = SK.match(re); if (!m) return null; try { return new Function('return (' + m[1] + ')')(); } catch (e) { return null; } };
  const T = pick(/const CLASS_SKILLS = (\{[\s\S]*?\n  \});/);
  const CI = pick(/const CLASS_ICON = (\{[\s\S]*?\n  \});/);
  const LI = pick(/const LOADOUT_ICONS = (\{[\s\S]*?\n  \});/);
  const CLASSES = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
  ok('CLASS_SKILLS · CLASS_ICON · LOADOUT_ICONS 파싱(12클래스)', !!T && !!CI && !!LI && CLASSES.every((c) => T[c] && CI[c] && LI[c]));
  const FORBID = ['wing_boots', 'angel_ring', 'crystal_orb'];
  const FIXED = ['armored_boots', 'jump_spring', 'potion', 'snack', 'mp_potion'];
  const bad = [];
  for (const c of CLASSES) {
    const kinds = Object.keys(T[c]);
    for (const k of kinds) {
      const ic = LI[c][k];
      if (!ic) { bad.push(c + '.' + k + ':missing'); continue; }
      if (!fs.existsSync(path.join(CHIBI_DIR, ic + '.png'))) bad.push(c + '.' + k + ':file ' + ic);
      if (FORBID.indexOf(ic) >= 0) bad.push(c + '.' + k + ':forbid ' + ic);
      if (FIXED.indexOf(ic) >= 0) bad.push(c + '.' + k + ':fixed ' + ic);
    }
    const vals = kinds.map((k) => LI[c][k]);
    if (new Set(vals.concat(FIXED)).size !== vals.length + FIXED.length) bad.push(c + ':dup');
  }
  ok('12클래스 × 모든 슬롯 — 무기 계열 치비 PNG 실파일 · 금지/고정 아이콘 0 · 클래스 안 중복 0', bad.length === 0, bad.slice(0, 6));
  ok('44593 팔라딘(기사·망치) — 활/번개/별(thunder_bow·bolt_energy·star_gold) 제거 → warhammer·kite_shield·holy_hammer·gold_hammer', LI.paladin.sig === 'warhammer' && LI.paladin.dash === 'kite_shield' && LI.paladin.nova === 'holy_hammer' && LI.paladin.ult === 'gold_hammer' && !Object.values(LI.paladin).some((ic) => ['thunder_bow', 'bolt_energy', 'star_gold', 'sparkle_pop'].indexOf(ic) >= 0));
  ok('팔라딘 스킬명도 망치 계열로 — "성광 망치" · "심판의 망치" · "성스러운 돌진" · "천상의 심판"', T.paladin.sig.ko === '성광 망치' && T.paladin.nova.ko === '심판의 망치' && T.paladin.dash.ko === '성스러운 돌진' && T.paladin.ult.ko === '천상의 심판');
  ok('기사(knight) — 검·방패·망치 계열(kite_shield · wind_dagger · round_shield · holy_hammer)', LI.knight.sig === 'kite_shield' && LI.knight.dash === 'wind_dagger' && LI.knight.nova === 'round_shield' && LI.knight.ult === 'holy_hammer');
  ok('마법사(mage) — fire_staff · phoenix_staff · lightning_rod · star_wand / 궁수(ranger) — thunder_bow · quiver_of_arrows · bow', LI.mage.sig === 'fire_staff' && LI.mage.volley === 'phoenix_staff' && LI.mage.nova === 'lightning_rod' && LI.mage.ult === 'star_wand' && LI.ranger.sig === 'thunder_bow' && LI.ranger.volley === 'quiver_of_arrows' && LI.ranger.ult === 'bow');

  /* makeDef 런타임 — 장착 무기 계열 아이콘을 실제로 반환하는지 */
  const md0 = SK.indexOf('function makeDef(cls, kind, slot) {');
  const md1 = SK.indexOf('function slotDef(cls, i)', md0);
  ok('makeDef 블록 추출', md0 > 0 && md1 > md0);
  const makeDef = new Function('defsOf', 'KIND', 'CLASS_ICON', 'loadoutIcon', 'D', 'KIND_ICON', 'KIND_SHORT', SK.slice(md0, md1) + '; return makeDef;')(
    (c) => T[c] || T.knight,
    { sig: { mp: 20, cd: 8, mult: 3.84 }, dash: { mp: 25, cd: 5, mult: 2.2 }, nova: { mp: 40, cd: 7, mult: 2.2 }, volley: { mp: 30, cd: 6, mult: 1.5 }, heal: { mp: 35, cd: 12, mult: 0 }, ult: { mp: 60, cd: 12, mult: 8 } },
    CI, (cls, k) => (LI[cls] || LI.knight)[k] || null, { SKILL_ICON: {} },
    { dash: 'bolt_energy', nova: 'sparkle_pop', volley: 'quiver_of_arrows', heal: 'heart_hp' }, { sig: '강타', dash: '돌진', nova: '함성', volley: '연사', heal: '치유', ult: '심판' });
  let defBad = [];
  for (const c of CLASSES) for (const k of Object.keys(T[c])) {
    const d = makeDef(c, k, 0);
    if (!d || d.icon !== LI[c][k] || !fs.existsSync(path.join(CHIBI_DIR, d.icon + '.png'))) defBad.push(c + '.' + k + ':' + (d && d.icon));
    if (d && d.pal && ['azure_steel', 'crimson_fury', 'impact_amber', 'void_violet', 'stone_dust'].indexOf(d.pal) < 0) defBad.push(c + '.' + k + ':pal');
  }
  ok('makeDef — 12클래스 × 전 슬롯이 LOADOUT_ICONS 의 무기 계열 치비 아이콘 반환 + 실파일', defBad.length === 0, defBad.slice(0, 6));
  const pd = makeDef('paladin', 'sig', 0), pdN = makeDef('paladin', 'nova', 2), kd = makeDef('knight', 'sig', 0);
  ok('makeDef 팔라딘 sig = warhammer("성광 망치" · MP 20 · 금빛 impact_amber) · 기사 sig = kite_shield("방패 강타")', pd.icon === 'warhammer' && pd.ko === '성광 망치' && pd.mp === 20 && pd.pal === 'impact_amber' && pdN.icon === 'holy_hammer' && pdN.ko === '심판의 망치' && kd.icon === 'kite_shield' && kd.ko === '방패 강타', { pd: pd.icon + '/' + pd.ko, kd: kd.icon });

  /* weaponFamily 런타임 — 장착 무기(equip.weapon) 이름/아트 우선 · 없으면 직업 계열 */
  const w0 = SK.indexOf('const WEAPON_FAMILY_BY_CLASS = {');
  const w1 = SK.indexOf('/* v146(#65295', w0);
  ok('무기 계열 판정 블록 추출', w0 > 0 && w1 > w0);
  const sb = { D: { game: { hero: { cls: 'knight', equip: { weapon: 'knight_w0' } } }, EQUIPS_BY_ID: {}, equipIcon: () => '' }, W: {}, clsOf: () => 'knight' };
  vm.runInNewContext(SK.slice(w0, w1) + '\nthis.weaponFamily = weaponFamily; this.loadoutIcon = loadoutIcon;', sb);
  ok('장착 무기 이름으로 계열 판정 — 팔라딘 "성스러운 망치"→blade · 궁수 "천둥 활"→bow · 마법사 "낡은 마법봉"→staff · 로그 "곡도 단검"→dagger', (function () {
    sb.D.game.hero = { cls: 'paladin', equip: { weapon: 'paladin_w2' } }; sb.D.EQUIPS_BY_ID = { paladin_w2: { ko: '성스러운 망치' } }; sb.clsOf = () => 'paladin';
    const a = sb.weaponFamily('paladin');
    sb.D.game.hero = { cls: 'ranger', equip: { weapon: 'ranger_w2' } }; sb.D.EQUIPS_BY_ID = { ranger_w2: { ko: '천둥 활' } };
    const b = sb.weaponFamily('ranger');
    sb.D.game.hero = { cls: 'mage', equip: { weapon: 'mage_w0' } }; sb.D.EQUIPS_BY_ID = { mage_w0: { ko: '낡은 마법봉' } };
    const c = sb.weaponFamily('mage');
    sb.D.game.hero = { cls: 'rogue', equip: { weapon: 'rogue_w1' } }; sb.D.EQUIPS_BY_ID = { rogue_w1: { ko: '곡도 단검' } };
    const d = sb.weaponFamily('rogue');
    return a === 'blade' && b === 'bow' && c === 'staff' && d === 'dagger';
  })());
  ok('무기 계열이 직업과 다르면 장착 무기 우선 — 기사가 "천둥 활" 장착 → bow / 무기 없으면 직업 기본값', (function () {
    sb.D.game.hero = { cls: 'knight', equip: { weapon: 'knight_w9' } }; sb.D.EQUIPS_BY_ID = { knight_w9: { ko: '천둥 활' } };
    const a = sb.weaponFamily('knight');
    sb.D.game.hero = { cls: 'witch', equip: null }; sb.D.EQUIPS_BY_ID = {};
    const b = sb.weaponFamily('witch');
    return a === 'bow' && b === 'staff';
  })());
  ok('v169 HUD 가 slotDef(cls,i).icon 을 따라가므로 장착 무기 변경 시 자동 갱신', V169.indexOf('api.slotDef(cls, i)') > 0 && /const _li = loadoutIcon\(cls, k\);\n    if \(_li\) icon = _li;/.test(SK) && /V143\.weaponFamily = weaponFamily;/.test(SK));
}

console.log('\n============================================================');
console.log('v171 rush-skills test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS: ' + FAILS.join(' | ')); process.exit(1); }
