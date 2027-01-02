/* 🔥 v170 병렬 1 — 44476 캡슐 트레이서 · 소프트 먼지 · 본게임 보행 완치 + 44508/#70417 레벨 비례 VFX · 담백한 기본 공격
   실행: node tests/v170-vfx-walk.test.js   (Node + jsdom + lib/three.min.js + @napi-rs/canvas · 결정적)
   검증:
     [1] 구문 — 수정 JS 8종 node --check
     [2] 정적 — 팡팡 러시! 캡슐 트레이서(InstancedMesh 1콜) · 별 폭발/GLB 탄 렌더 폐지 · arcadeLpBurst = 소프트 먼지
     [3] 정적 — LowPolyVFX 소프트 빌보드 먼지(셰이더·depthWrite false·NormalBlending·aFade) · 불투명 Icosahedron 먼지 0 · levelK
     [4] 정적 — 기본 공격 담백(plain) · 레벨 비례 VFX(W._vfxLevelK · v143/skills · v144 ULT) · 보행 3단계 + 워치독 + 다리 스윙 + 점프 클립
     [5] 런타임 — LowPolyVFX 소프트 먼지 빌보드(실제 THREE r149 + 캔버스 텍스처): 1드로우콜 · 페이드아웃 · 레벨 스케일
     [6] 런타임 — 러시 캡슐 트레이서 셋업/렌더(실제 THREE r149): CapsuleGeometry · ShaderMaterial · 200 풀 · 1드로우콜
     [7] 런타임 — 레벨 비례 스케일 곡선 · _heroSak3D plain/leveled · _v143FinisherImpact · _aliasAct · arcadeLpBurst */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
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
const LOW = read('js/petland-v152-lowpoly-vfx.js');
const HERO = read('js/petland-hero.js');
const WORLD = read('js/petland-world.js');
const CA = read('js/petland-v161-char-anims.js');
const SK = read('js/petland-v143-skills.js');
const V144 = read('js/petland-v144-true3d-vfx.js');
const PET = read('js/petland.js');
const LW = read('js/petland-v152-lastwar.js');
const HTML = read('index.html');

const MODIFIED = ['js/petland-arcade.js', 'js/petland-v152-lowpoly-vfx.js', 'js/petland-hero.js', 'js/petland-world.js', 'js/petland-v161-char-anims.js', 'js/petland-v143-skills.js', 'js/petland-v144-true3d-vfx.js', 'js/petland.js', 'js/petland-v152-lastwar.js'];

/* ================================================================ [1] 구문 */
section('[1] 구문 — 수정 JS 9종 node --check');
for (const f of MODIFIED) {
  let okc = false, err = '';
  for (let tryI = 0; tryI < 3 && !okc; tryI++) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe', timeout: 60000 }); okc = true; } catch (e) { err = String(e && e.stderr || e).slice(0, 200); }
  }
  ok('구문 ' + f, okc, okc ? undefined : err);
}

/* ================================================================ [2] 정적 — 러시 */
section('[2] 정적 — 팡팡 러시! 캡슐 트레이서 · 소프트 먼지 · 별 폭발 폐지');
ok('arcadeLpBurst = 소프트 먼지(LP.smoke)만 · LP.sparks 제거', /function arcadeLpBurst\(scene, x, y, z, color, k, lvK\)\{[\s\S]*?LP\.smoke\(\{[\s\S]*?\}\);\s*return made \|\| 0;\s*\} catch \(e\) \{ return 0; \}/.test(ARC) && /function arcadeLpBurst[\s\S]{0,900}?\/\* v170\(44476\): 별 가시\(Octahedron\) 파편·회색 돌덩이\(Icosahedron\) 폐지/.test(ARC));
{
  const i0 = ARC.indexOf('function arcadeLpBurst('), i1 = ARC.indexOf('/* ================================================================ v165 — 팡팡 러시!');
  const body = ARC.slice(i0, i1);
  ok('arcadeLpBurst 본문에 LP.sparks 없음', body.indexOf('LP.sparks') < 0 && body.indexOf('LP.smoke') > 0);
}
ok('캡슐 트레이서 셋업 — CapsuleGeometry + InstancedMesh + ShaderMaterial + frustumCulled=false', /new THREE\.CapsuleGeometry\(0\.062, 0\.66, 3, 6\)/.test(ARC) && /const tm = new THREE\.InstancedMesh\(cg, tMat, R\.bulletCap\)/.test(ARC) && /tm\.frustumCulled = false/.test(ARC) && /R\.tracerMesh = tm;/.test(ARC) && /cg\.rotateX\(Math\.PI \/ 2\)/.test(ARC));
ok('트레이서 셰이더 — 흰 코어 + 무기색 셰이프(USE_INSTANCING_COLOR)', /smoothstep\(0\.10, 0\.86, ndv\)/.test(ARC) && /mix\(vCol \* 0\.72, vec3\(1\.0\), 0\.32 \+ 0\.68 \* core\)/.test(ARC) && /USE_INSTANCING_COLOR/.test(ARC) && /toneMapped: false/.test(ARC));
ok('탄 렌더 = 단일 트레이서 루프(기존 3층 bulletLayers 렌더 루프 폐지)', ARC.indexOf('if (R.tracerMesh) {\n    let ti = 0;') > 0 && ARC.indexOf('const idx = R._bCounts[kind]++; if (idx >= R.bulletCap) continue;') < 0 && ARC.indexOf('if (R.bulletLayers) {') < 0);
ok('탄 헤일로·무기 GLB 렌더 호출 폐지(updateRushInstances)', (() => { const a = ARC.indexOf('function updateRushInstances'); const b = ARC.indexOf('\nfunction ', a + 10); const body = ARC.slice(a, b > 0 ? b : a + 40000); return body.indexOf('R.bulletHalo') < 0 && body.indexOf('rush144RenderProjectiles(R') < 0; })());
ok('게이트 통과 거대 별 폭발(starPool) 폐지', ARC.indexOf('if (R.starPool) { for (let si = 0; si < (_mul ? 3 : 1); si++)') < 0 && /게이트 통과 거대 별 폭발\(Octahedron 7\.5×\) 폐지/.test(ARC));
ok('머즐 별 섬광 폐지 — m.sp opacity 0 · scale 0.01', /m\.sp\.material\.opacity = 0; m\.sp\.scale\.setScalar\(0\.01\);/.test(ARC) && /m\.sp\.scale\.setScalar\(0\.01\); m\.sp\.material\.opacity = 0; \/\* v170: 머즐 별 섬광 폐지/.test(ARC));
ok('게이트 트윙클 축소(0.26+0.22·반투명 0.10~0.40)', /tw\.sp\.material\.opacity = \(0\.10 \+ 0\.30 \* pp\)/.test(ARC) && /tw\.sp\.scale\.setScalar\(tw\.s \* \(0\.26 \+ 0\.22 \* pp\)/.test(ARC));
ok('탄 꼬리 먼지 버스트 폐지 · 성장 게이트 탄당 충격파 폐지', /탄 꼬리 스프라이트\/먼지 버스트 폐지/.test(ARC) && /탄마다 충격파·별 폭발 → 작은 소프트 먼지 1회만/.test(ARC));
ok('피격 흰 십자 섬광 축소(0.6→1.45 ⇒ 0.26→0.58) · 착탄 2중 버스트 → 1퍼프', /s0: 0\.26, s1: 0\.58/.test(ARC) && /착탄마다 2중 별 폭발 → 작은 소프트 먼지 1퍼프/.test(ARC) && /처치마다 4중 버스트 → 소프트 먼지 1퍼프/.test(ARC));

/* ================================================================ [3] 정적 — LowPolyVFX 소프트 먼지 */
section('[3] 정적 — LowPolyVFX 소프트 빌보드 먼지 · 레벨 스케일');
ok('소프트 빌보드 셰이더(_SOFT_VS/_SOFT_FS) — aFade · instanceColor · 라디얼 알파 텍스처', /var _SOFT_VS = \[/.test(LOW) && /attribute float aFade;/.test(LOW) && /vUv = uv;/.test(LOW) && /vCol = instanceColor;/.test(LOW) && /vFade = aFade;/.test(LOW) && /float a = texture2D\(uMap, vUv\)\.a \* uOpacity \* vFade;/.test(LOW));
ok('소프트 먼지 재질 — transparent · depthWrite false · NormalBlending · DoubleSide · PlaneGeometry(1,1)', /var geo = new T\.PlaneGeometry\(1, 1\);/.test(LOW) && /transparent: true, depthWrite: false, depthTest: true, blending: T\.NormalBlending, toneMapped: false, side: T\.DoubleSide/.test(LOW));
ok('smoke 풀 = _mkSoftPool(\'smoke\') — 불투명 _mkPool(\'smoke\'…) 폐지', /smoke: _mkSoftPool\('smoke', V\.POOL_CAPS\.smoke\)/.test(LOW) && !/smoke: _mkPool\('smoke'/.test(LOW) && /_softDustTexture/.test(LOW) && /createRadialGradient\(32, 32, 0, 32, 32, 32\)/.test(LOW));
ok('라디얼 그라디언트 알파 — 중심 0.95 → 0.35 0.62 → 0.68 0.20 → 1.0 0', /g\.addColorStop\(0\.0, 'rgba\(255,255,255,0\.95\)'\)/.test(LOW) && /g\.addColorStop\(1\.0, 'rgba\(255,255,255,0\)'\)/.test(LOW));
ok('smoke 업데이트 = smoothstep 부풀림 + 끝 페이드아웃(pr.fade)', /var swell = _smooth\(Math\.min\(1, u \/ 0\.42\)\);/.test(LOW) && /var fade = 1 - _smooth\(\(u - 0\.38\) \/ 0\.62\);/.test(LOW) && /pr\.fade = fade;/.test(LOW));
ok('V.levelK — Lv1~2 0.52 · Lv3 0.75 · Lv4 0.80 · Lv5 0.88 · Lv6 1.0 · 6+ 0.05씩 1.25 상한', /if \(lv <= 2\) return 0\.52;/.test(LOW) && /if \(lv <= 3\) return 0\.75;/.test(LOW) && /if \(lv <= 4\) return 0\.80;/.test(LOW) && /if \(lv <= 5\) return 0\.88;/.test(LOW) && /return Math\.min\(1\.25, 1\.0 \+ \(lv - 6\) \* 0\.05\);/.test(LOW));
ok('smoke/sparks/burst 가 opts.levelK 로 크기·개수 스케일', /var lk = _clamp\(_num\(opts\.levelK, 1\), 0\.3, 1\.3\);   \/\* v170: 레벨 비례 VFX 스케일/.test(LOW) && /_oSmoke\.levelK = lvK;/.test(LOW) && /_oSparks\.levelK = lvK;/.test(LOW));
ok('world fx3dLpBurst — 소프트 먼지(LP.smoke)만 · 0.75 별 파편 폐지', /const made = LP\.smoke\(/.test(WORLD.slice(WORLD.indexOf('function fx3dLpBurst'), WORLD.indexOf('function fx3dLpBudget'))) && WORLD.slice(WORLD.indexOf('function fx3dLpBurst'), WORLD.indexOf('function fx3dLpBudget')).indexOf('LP.sparks') < 0);

/* ================================================================ [4] 정적 — 기본 공격 담백 · 레벨 스케일 · 보행 */
section('[4] 정적 — 기본 공격 담백(#70417) · 레벨 비례(44508) · 보행 완치(44476)');
ok('hero W._vfxLevelK 곡선(0.52 · 0.75 · 0.80 · 0.88 · 1.0→1.25)', /W\._vfxLevelK = function \(lv\) \{[\s\S]*?if \(lv <= 2\) return 0\.52;[\s\S]*?return Math\.min\(1\.25, 1\.0 \+ \(lv - 6\) \* 0\.05\);/.test(HERO) && /W\._vfxLevelScale = function \(\) \{ return W\._vfxLevelK\(W\._vfxLevelNow\(\)\); \};/.test(HERO));
ok('_heroSak3D plain 모드 — 얇은 단일 리본(width 0.13 · arc 1.85 · life 0.15) + 작은 스파크 2', /if \(plain\) \{[\s\S]{0,400}?width: 0\.13, arc: 1\.85, life: 0\.15[\s\S]{0,260}?count: 2, size: 0\.075/.test(HERO));
ok('_heroSak3D 스킬 = levelK 기본 자동 적용(W._vfxLevelScale)', /var lk = plain \? 0\.5 : \(o\.levelK != null[\s\S]{0,140}?W\._vfxLevelScale\(\) : 1\)\);/.test(HERO) && /radius: Math\.max\(0\.5, Math\.min\(4\.5, size \* 0\.42 \* lk\)\)/.test(HERO));
ok('필드 기본 공격 — plain: !skill · 십자/그라운드 슬램/균열/별 폭발 제거', /plain: !skill \}\);/.test(HERO) && /size: _stepSize, dir: p\.facing, plain: !skill \}\);/.test(HERO) && /if \(skill\) _heroSak3D\(Fd\.scene, 'ground_slam'/.test(HERO) && HERO.indexOf("if (finisher) _heroSak3D(Fd.scene, 'slash_cross'") < 0);
ok('필드 기본 공격 — 화면 섬광 0(skill만 0.30·레벨 비례) · 가벼운 펀치/흔들림', /Fd\.flashI=Math\.max\(Fd\.flashI\|\|0,skill\?0\.30\*\(W\._vfxLevelScale\?W\._vfxLevelScale\(\):1\):0\);/.test(HERO) && /기본 3타 피니시 = 적 넉백 바운스만/.test(HERO) && /_startShake\(h, 0\.10, 0\.05\)/.test(HERO));
ok('_v143Slash 기본 = 단일 얇은 아크(width 0.18 · life 0.15) · 스킬만 2겹·레벨 비례', /if \(!isSkill\) \{[\s\S]{0,520}?kind: sw\.step === 2 \? 'diag' : 'h', color: col0, size: psize, width: 0\.18, life: 0\.15/.test(HERO) && /var size = Math\.max\(1\.8, Math\.min\(5\.2, \(range \* 1\.16 \+ 0\.9\) \* lk\)\);/.test(HERO));
ok('_v143FinisherImpact 기본 = 스파크 3 + 약한 흔들림(0.10) · 스킬만 impact(레벨 비례)', /if \(!big\) \{[\s\S]{0,420}?count: 3, color: col, dirX: dx, dirZ: dz, up: 1\.3[\s\S]{0,120}?_startShake\(api, 0\.10, 0\.05\);/.test(HERO) && /r: 3\.2 \* lk/.test(HERO));
ok('_lpVfx plain — 불티 3개(size 0.075)', /if \(plain\) \{ try \{ n \+= LP\.sparks\(\{ x: x, y: y != null \? y : 1\.05, z: z \}, \{ count: 3, size: 0\.075/.test(HERO));
ok('던전 기본 공격도 plain(십자·슬램·불기둥 제거 · 맨손/바바리안도 작은 불티만)', /던전 기본 공격.*담백한 단일 얇은 아크/.test(HERO) && HERO.indexOf("if (_stp === 2) { _heroSak3D(G.scene, 'slash_cross'") < 0 && HERO.indexOf("_heroSak3D(G.scene, 'hit_spark_light', { x: _hbx, y: 1.35, z: _hbz, pal: 'impact_amber', size: 1.0, plain: true })") > 0 && HERO.indexOf('v170(#70417): 기본 공격 — 불기둥/큰 별 폭발 없이 작은 소프트 불티 3개만') > 0);
ok('보행 별칭 폴백 _aliasAct(Running_A→Run→Walking_A→Walk→Idle)', /function _aliasAct\(n, acts\) \{[\s\S]*?if \(n === 'Running_A'\) return acts\.Run \? 'Run' : \(acts\.Walking_A \? 'Walking_A' : \(acts\.Walk \? 'Walk' : 'Idle'\)\);/.test(HERO) && (HERO.match(/_aliasAct\(n,\s*acts\)/g) || []).length >= 3);
ok('필드 보행 3단계 — Running_A(>0.8) / Walking_A(>0.25) / Idle + 속도 비례 재생속도 (v172: gait 모드·재생속도로 구동)', /if \(_gg\.mode === 'run'\) \{[\s\S]{0,120}?Fd\.hero\.play\('Running_A', _ts\)/.test(WORLD) && /else if \(_gg\.mode === 'walk'\) \{[\s\S]{0,120}?Fd\.hero\.play\('Walking_A', _wts\)/.test(WORLD) && /W\.V161CharAnims\.v172/.test(WORLD) && /_GV\.step\(_gg, p\.speed, dt\)/.test(WORLD));
ok('보행 워치독 — 클립 정지/가중치 0 이면 강제 재시작(__re)', /_ra\.getEffectiveWeight\(\) < 0\.05 \|\| _ra\.paused\)\) \{ try \{ Fd\.hero\.cur = '__re'; Fd\.hero\.play\('Running_A', _ts\);/.test(WORLD));
ok('char-anims — 다리 뼈 등록 + run 절차 스윙(upperLeg ±0.34 · lowerLeg · 팔 0.22)', /upperLegR: \['upperlegr', 'upperleg\.r'/.test(CA) && /lowerLegL: \['lowerlegl', 'lowerleg\.l'/.test(CA) && /put\('upperLegR', 1, 0, 0, -0\.34 \* step\);/.test(CA) && /put\('upperLegL', 1, 0, 0, 0\.34 \* step\);/.test(CA) && /put\('upperR', 1, 0, 0, 0\.22 \* step\);/.test(CA) && /moving = speed > 0\.25;/.test(CA));
ok('야생 펫 제자리 배회 = walk 클립(서서 미끄러짐 제거)', /v170\(44476\): 제자리 원형 배회 — idle 포즈로 미끄러지지 않게 걷기 클립 재생 \*\/\n      w\.pet\.setState\('walk'\);/.test(WORLD));
ok('필드 점프 Jump 클립 재생', /_h\.play\('Jump', 1\.35, true\)/.test(PET));
ok('v143-skills vfxK — sak3d/burst/ultVfx/ULT shockwave 레벨 비례', /function vfxK\(\) \{ try \{ return \(W && W\._vfxLevelScale\) \? W\._vfxLevelScale\(\) : 1; \} catch \(e\) \{ return 1; \} \}/.test(SK) && /const size = Math\.max\(0\.4, \(\+opt\.size \|\| 3\) \* lk\);/.test(SK) && /levelK: vfxK\(\)/.test(SK) && /r1: 5\.2 \* vfxK\(\)/.test(SK) && /o\.levelK = lk; Fd\.fx\.burst\(x, y, z, o\);/.test(SK));
ok('v144 V.levelK + V.ultimate scaleK(빔·아크·십자·오브·스프라이트·토러스·빔살)', /V\.levelK = function \(lv\) \{/.test(V144) && /scaleK: _ulk \};/.test(V144) && /var _ulk = ul\.scaleK != null \? ul\.scaleK : 1;/.test(V144) && /bs\[2\] \* grow \* _ulk\);/.test(V144) && /p\.scale\.set\(rs \* _ulk, 1, rs \* _ulk\);/.test(V144));
ok('index.html — 캐시버스터 ?v=172 승격(169→170) · SAVE_KEY/SAVE_VERSION 불변', /petland-hero\.js\?v=172/.test(HTML) && (HTML.match(/\?v=172/g) || []).length >= 150 && !/\?v=169/.test(HTML));

/* ================================================================ [5] 런타임 — LowPolyVFX 소프트 먼지 */
section('[5] 런타임 — LowPolyVFX 소프트 빌보드 먼지 (실제 THREE r149 + 캔버스)');
function makeWin() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  win.HTMLCanvasElement.prototype.getContext = function (type) {
    if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
    if (this.__nc.width !== (this.width || 1) || this.__nc.height !== (this.height || 1)) { this.__nc.width = this.width || 1; this.__nc.height = this.height || 1; }
    try { return this.__nc.getContext(type === '2d' ? '2d' : type); } catch (e) { return null; }
  };
  win.eval(read('lib/three.min.js'));
  win.CPL = win.CPL || {}; win.CPL.W = { quality: 'high' };
  win.eval(LOW);
  return win;
}
{
  const win = makeWin(); const T = win.THREE; const LP = win.LowPolyVFX;
  const sc = new T.Scene(); LP.attach(sc);
  const grp = sc.getObjectByName('LowPolyVFX');
  const smokeMesh = grp && grp.getObjectByName('LowPolyVFX_smoke');
  ok('smoke = InstancedMesh(PlaneGeometry) 1개(1드로우콜)', !!smokeMesh && smokeMesh.isInstancedMesh === true && smokeMesh.geometry.type === 'PlaneGeometry' && smokeMesh.count === 0 && smokeMesh.visible === false);
  ok('smoke 재질 = ShaderMaterial · transparent · depthWrite false · NormalBlending · toneMapped false · map 텍스처 존재', smokeMesh.material.isShaderMaterial === true && smokeMesh.material.transparent === true && smokeMesh.material.depthWrite === false && smokeMesh.material.blending === T.NormalBlending && smokeMesh.material.toneMapped === false && !!smokeMesh.material.uniforms.uMap.value && smokeMesh.material.uniforms.uMap.value.isCanvasTexture === true);
  ok('smoke 지오메트리에 aFade InstancedBufferAttribute', !!smokeMesh.geometry.attributes.aFade && smokeMesh.geometry.attributes.aFade.isInstancedBufferAttribute === true && smokeMesh.geometry.attributes.aFade.count === LP.POOL_CAPS.smoke);
  ok('LowPolyVFX 그룹에 불투명 Icosahedron 먼지 메시 0', (() => { let hard = 0; grp.traverse(o => { if (o.isInstancedMesh && o !== smokeMesh && o.geometry && o.geometry.type === 'IcosahedronGeometry') hard++; }); return hard === 0; })());
  const n = LP.smoke({ x: 0, y: 0.3, z: 0 }, { count: 5, size: 0.4, colors: [0x99aabb] });
  LP.update(0.016);
  ok('smoke() 5개 생성 → update 후 count 5 · visible true · instanceColor 기록', n === 5 && smokeMesh.count === 5 && smokeMesh.visible === true && !!smokeMesh.instanceColor && smokeMesh.instanceColor.array[0] > 0);
  ok('aFade 0..1 기록(부드럽게 커지는 중 — 첫 프레임 1 세팅)', smokeMesh.geometry.attributes.aFade.array[0] > 0 && smokeMesh.geometry.attributes.aFade.array[0] <= 1, smokeMesh.geometry.attributes.aFade.array[0]);
  for (let i = 0; i < 80; i++) LP.update(0.05);
  ok('수명 종료 → count 0 · visible false (GC 0 · 풀 회수)', smokeMesh.count === 0 && smokeMesh.visible === false && LP.stats().pools.smoke.alive === 0);
  /* 레벨 비례 — levelK 0.52 vs 1.0 */
  LP.clear(); LP.update(0.016);
  const nLow = LP.sparks({ x: 0, y: 1, z: 0 }, { count: 12, size: 0.2, levelK: 0.52 });
  const nFull = LP.sparks({ x: 0, y: 1, z: 0 }, { count: 12, size: 0.2, levelK: 1.0 });
  ok('sparks levelK 0.52 → 개수 절제(9) < 풀(12)', nLow === 9 && nFull === 12, [nLow, nFull]);
  ok('LowPolyVFX.levelK 곡선', LP.levelK(1) === 0.52 && LP.levelK(2) === 0.52 && LP.levelK(3) === 0.75 && LP.levelK(4) === 0.8 && LP.levelK(5) === 0.88 && LP.levelK(6) === 1.0 && Math.abs(LP.levelK(8) - 1.1) < 1e-9 && LP.levelK(30) === 1.25);
  ok('V.SOFT_DUST 플래그', LP.SOFT_DUST === true);
}

/* ================================================================ [6] 런타임 — 캡슐 트레이서 셋업/렌더 */
section('[6] 런타임 — 러시 캡슐 트레이서 (실제 THREE r149)');
{
  const a = ARC.indexOf('  R.tracerMesh = null; R._tracerN = 0; R.tracerDrawCalls = 1;');
  const b = ARC.indexOf('  /* v120(#59502): 피격 스파크 인스턴스 풀');
  ok('트레이서 셋업 블록 추출', a > 0 && b > a && b - a > 1200);
  const setupSrc = ARC.slice(a, b);
  const R = { bulletCap: 200 }; const sc = new THREE.Scene();
  const fn = new Function('R', 'sc', 'THREE', setupSrc);
  fn(R, sc, THREE);
  const tm = R.tracerMesh;
  ok('tracerMesh = InstancedMesh(CapsuleGeometry · 200 풀) 1개', !!tm && tm.isInstancedMesh === true && tm.geometry.type === 'CapsuleGeometry' && tm.instanceMatrix.count === 200 && tm.count === 0 && tm.visible === false && tm.frustumCulled === false, tm && tm.geometry && tm.geometry.type);
  ok('tracerMesh 재질 = ShaderMaterial · 흰 코어/무기색 셰이프 · opaque(transparent 없음)', tm.material.isShaderMaterial === true && tm.material.transparent !== true && /smoothstep\(0\.10, 0\.86, ndv\)/.test(tm.material.fragmentShader) && /vCol = instanceColor;/.test(tm.material.vertexShader));
  ok('트레이서 = 씬에 추가된 유일한 트레이서 메시(1드로우콜)', sc.children.filter(o => o.isInstancedMesh).length === 1 && sc.children[0] === tm && R.tracerDrawCalls === 1);
  const cap = tm.geometry.parameters; ok('캡슐 치수 — 반지름 0.062 · 길이 0.66(얇고 날렵)', Math.abs(cap.radius - 0.062) < 1e-9 && Math.abs((cap.length != null ? cap.length : cap.height) - 0.66) < 1e-9, cap);
  /* 무기별 스타일 표(rushTracerStyle) 추출 */
  const st0 = ARC.indexOf('const RUSH_TRACER_STYLE = {');
  const st1 = ARC.indexOf('function rushStageTension(stage)');
  const st1e = ARC.indexOf('\n', st1);
  const sbS = { Math: Math }; vm.runInNewContext(ARC.slice(st0, st1e), sbS);
  const styleOf = sbS.rushTracerStyle;
  ok('무기별 트레이서 스타일 표 — 단검<레이저 길이 · 단검<화염 굵기 · 산탄>레이저 분산 · 색상 구분', !!styleOf && styleOf('laserbeam').len > styleOf('dagger').len && styleOf('flame').girth > styleOf('dagger').girth && styleOf('shotgun').spread > styleOf('laserbeam').spread && styleOf('dagger').col !== styleOf('flame').col && styleOf('thunder').col !== styleOf('laserbeam').col && styleOf('weapon-unknown').len === styleOf('', 'kind-unknown').len);
  /* 렌더 블록 추출 실행 */
  const r0 = ARC.indexOf('  /* v170(44476): 캡슐 트레이서 렌더');
  const m = /  const m4 = new THREE\.Matrix4[\s\S]*?\n  if \(R\.tracerMesh\) \{[\s\S]*?\n  \}\n/.exec(ARC.slice(r0, r0 + 3000));
  ok('트레이서 렌더 블록 추출', !!m && m[0].length > 400, m && m[0].length);
  R.weapon = 'flame';
  R.bullets = [{ alive: true, x: 1, y: 1.0, z: -5, col: 0xff7a2a, sk: 1, kind: 'flamecrescent', wid: 'flame' }, { alive: false, x: 0, y: 1, z: 0, col: 0xffffff }, { alive: true, x: -1, y: 1.0, z: -8, col: 0x5fe0ff, sk: 1, kind: 'dagger', wid: 'dagger' }, { alive: true, x: 2, y: 1.0, z: -9, col: 0xc77dff, sk: 1.6, kind: 'laserbeam', wid: 'laserbeam' }];
  R._bulVisThin = 1; R._tracerN = 0;
  const renderSrc = m[0];
  const runRender = new Function('R', 'THREE', 'rushTracerStyle', renderSrc);
  runRender(R, THREE, styleOf);
  ok('살아있는 탄 3발 → count 3 · visible true · instanceColor 반영', tm.count === 3 && tm.visible === true && R._tracerN === 3 && tm.instanceColor.array[0] > 0.3);
  const mm = new THREE.Matrix4(); tm.getMatrixAt(0, mm); const p = new THREE.Vector3().setFromMatrixPosition(mm);
  const colLen = (m4x, c) => Math.hypot(m4x.elements[c], m4x.elements[c + 1], m4x.elements[c + 2]);
  const gFlame = styleOf('flame').girth * (0.94 + 0.06 * 1), lFlame = styleOf('flame').len * 0.94;
  ok('화염 탄 — 위치 (1, 1.0, -5) · 굵기 1.22×1.00 · 길이 1.06×0.94 (스타일 반영)', Math.abs(p.x - 1) < 1e-6 && Math.abs(p.z + 5) < 1e-6 && Math.abs(colLen(mm, 0) - gFlame) < 1e-5 && Math.abs(colLen(mm, 8) - lFlame) < 1e-5, [colLen(mm, 0), gFlame, colLen(mm, 8), lFlame]);
  const md = new THREE.Matrix4(); tm.getMatrixAt(1, md); const ml = new THREE.Matrix4(); tm.getMatrixAt(2, ml);
  ok('탄마다 무기별 길이·굵기·분산 각도가 다르다(벽 → 부채꼴)', colLen(md, 0) < colLen(mm, 0) * 0.7 && colLen(ml, 8) > colLen(mm, 8) * 1.2 && Math.abs(mm.elements[1]) + Math.abs(md.elements[1]) + Math.abs(ml.elements[1]) > 1e-4 && Math.abs(md.elements[1] - mm.elements[1]) > 1e-5, [mm.elements[1], md.elements[1], ml.elements[1]]);
  R.bullets = []; runRender(R, THREE, styleOf);
  ok('탄 0발 → count 0 · visible false', tm.count === 0 && tm.visible === false && R._tracerN === 0);
  ok('S.2+ 긴장감 계수 — S.1 = 1.0(기존 공식 유지) · S.2 = 1.16 · 상한 1.6', sbS.rushStageTension(1) === 1 && Math.abs(sbS.rushStageTension(2) - 1.16) < 1e-9 && Math.abs(sbS.rushStageTension(3) - 1.32) < 1e-9 && sbS.rushStageTension(20) === 1.6 && /const _ten = rushStageTension\(R\.stage\);\n  if \(_ten > 1\) \{ e\.maxHp = Math\.max\(1, Math\.round\(e\.maxHp \* _ten\)\); e\.spd \*= 1 \+ Math\.min\(0\.32, \(R\.stage - 1\) \* 0\.07\); \}/.test(ARC));
}

/* ================================================================ [7] 런타임 — 레벨 스케일 · 담백 기본 공격 · 별칭 · arcadeLpBurst */
section('[7] 런타임 — 레벨 비례 스케일 · 기본 공격 담백 · 보행 별칭');
{
  /* 7-a) W._vfxLevelK */
  const ls = HERO.indexOf('W._vfxLevelK = function (lv) {'), le = HERO.indexOf('W._vfxLevelScale = function () { return W._vfxLevelK(W._vfxLevelNow()); };') + 'W._vfxLevelScale = function () { return W._vfxLevelK(W._vfxLevelNow()); };'.length;
  const sbL = { W: {}, D: { game: { hero: { lvl: 1 } } }, Math: Math };
  vm.runInNewContext(HERO.slice(ls, le), sbL);
  const K = sbL.W._vfxLevelK;
  ok('W._vfxLevelK — Lv1·2 = 0.52 (0.45~0.6) · Lv3~5 = 0.75/0.80/0.88 (0.75~0.9)', K(1) === 0.52 && K(2) === 0.52 && K(3) === 0.75 && K(4) === 0.8 && K(5) === 0.88);
  ok('W._vfxLevelK — Lv6 = 1.0 · Lv8 = 1.10 · Lv12+ = 1.25 상한 (단조 증가)', K(6) === 1.0 && Math.abs(K(8) - 1.1) < 1e-9 && K(12) === 1.25 && K(50) === 1.25 && K(1) < K(3) && K(3) < K(6) && K(6) < K(8));
  sbL.D.game.hero.lvl = 9; ok('W._vfxLevelScale = 현재 레벨 반영(Lv9 → 1.15)', Math.abs(sbL.W._vfxLevelScale() - 1.15) < 1e-9);
  /* v144 V.levelK 곡선 동일 */
  const vs = V144.indexOf('V.levelK = function (lv) {'), ve = V144.indexOf('function _heroLvNow()');
  const sbV = { V: {}, Math: Math }; vm.runInNewContext(V144.slice(vs, ve), sbV);
  ok('V144VFX.levelK — LowPolyVFX.levelK 와 동일 곡선', [1, 2, 3, 4, 5, 6, 8, 20].every(l => sbV.V.levelK(l) === K(l)));
  /* 7-b) _heroSak3D plain vs leveled */
  const hs = HERO.indexOf('/* v170(44508·#70417) — 레벨 비례 VFX 스케일 + 기본 공격 담백 규칙');
  const he = HERO.indexOf('W._heroSak3D = _heroSak3D;');
  const calls = { ribbon: [], sparks: [], shock: 0 };
  const fakeLP = { attach() { return this; }, slashRibbon(p, d, o) { calls.ribbon.push(o); return {}; }, sparks(p, o) { calls.sparks.push(o); return o.count || 1; }, smoke(p, o) { return o.count || 1; } };
  const sb = { W: sbL.W, D: { game: { hero: { lvl: 1 } }, V144VFX: { shockwave() { calls.shock++; return {}; } } }, Math: Math, _heroLp3d: () => fakeLP };
  vm.runInNewContext(HERO.slice(HERO.indexOf('var _DG_SAK3D_COL'), he) + ';W._heroSak3D = _heroSak3D;', sb);
  sb._heroLp3d = () => fakeLP;   /* 파일 내 _heroLp3d(window.LowPolyVFX 조회) → 가짜 LP 주입 */
  const scene = {};
  sb.W._heroSak3D(scene, 'slash_horizontal', { x: 0, y: 1.1, z: 0, pal: 'azure_steel', size: 3.0, dir: 0, plain: true });
  const pr = calls.ribbon.pop(), ps = calls.sparks.pop();
  ok('기본 공격 plain — 얇은 단일 아크(width 0.13 · arc 1.85 · life 0.15 · radius ≤ 1.30) + 스파크 2개(0.075)', pr.width === 0.13 && pr.arc === 1.85 && pr.life === 0.15 && pr.radius <= 1.30 && pr.radius >= 0.42 && ps.count === 2 && ps.size === 0.075, [pr.radius, pr.width, ps.count, ps.size]);
  sb.W._heroSak3D(scene, 'slash_horizontal', { x: 0, y: 1.1, z: 0, pal: 'azure_steel', size: 3.0, dir: 0, plain: true });
  ok('기본 공격 plain — levelK 와 무관하게 항상 동일(레벨 올라도 담백)', calls.ribbon[0].radius === pr.radius && calls.ribbon[0].width === 0.13);
  calls.ribbon.length = 0; calls.sparks.length = 0;
  sb.W._heroSak3D(scene, 'slash_spin', { x: 0, y: 1.1, z: 0, pal: 'impact_amber', size: 5.2, dir: 0 });   /* Lv1 → lk 0.52 */
  const rLv1 = calls.ribbon[0].radius, sLv1 = calls.sparks[0].count;
  sb.D.game.hero.lvl = 8;   /* lk 1.10 */
  calls.ribbon.length = 0; calls.sparks.length = 0;
  sb.W._heroSak3D(scene, 'slash_spin', { x: 0, y: 1.1, z: 0, pal: 'impact_amber', size: 5.2, dir: 0 });
  const rLv8 = calls.ribbon[0].radius, sLv8 = calls.sparks[0].count;
  ok('스킬 아크 — 레벨 비례(radius Lv8 > Lv1 · sparks 개수 Lv8 > Lv1)', rLv8 > rLv1 && sLv8 > sLv1, [rLv1, rLv8, sLv1, sLv8]);
  calls.sparks.length = 0;
  sb.W._heroSak3D(scene, 'hit_spark_light', { x: 0, y: 1.1, z: 0, pal: 'impact_amber', size: 1.0, plain: true });
  ok('기본 공격 적중 스파크 plain — 3개 · 0.08', calls.sparks[0].count === 3 && calls.sparks[0].size === 0.08);
  calls.shock = 0; sb.W._heroSak3D(scene, 'ground_slam', { x: 0, y: 0.85, z: 0, pal: 'impact_amber', size: 3.6, plain: true });
  ok('기본 공격 plain ground_slam → 충격파 0 (no-op)', calls.shock === 0);
  /* 7-c) _v143FinisherImpact */
  const fs0 = HERO.indexOf('function _v143FinisherImpact(api, sw) {'), fe0 = HERO.indexOf('function _tickHeroFx(api, dt) {');
  const st = { impact: [], sparks: [], shake: [] };
  const sbF = { W: sbL.W, D: { V143VFX: { impact(scene, k, x, z, o) { st.impact.push({ k, o }); return true; }, sparks(scene, x, y, z, o) { st.sparks.push(o); } } }, Math: Math,
    _v143Scene: () => ({}), _v143SlashColor: () => 0x8fd0ff, _v143Pal: () => 'azure_steel', _startShake: (api, a, b) => st.shake.push([a, b]), _spawnSparks: () => {}, THREE: THREE };
  vm.runInNewContext(HERO.slice(fs0, fe0), sbF);
  sbF.D.game = { hero: { lvl: 1 } }; sbF.W._vfxLevelScale = sbL.W._vfxLevelScale;
  const api = { cls: 'knight', group: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } } };
  sbF._v143FinisherImpact(api, { type: 'atk', step: 3 });
  ok('기본 공격 3타 임팩트 — impact(균열) 0 · sparks 3 · 약한 흔들림(0.10, 0.05)', st.impact.length === 0 && st.sparks.length === 1 && st.sparks[0].count === 3 && st.shake[0][0] === 0.10, [st.impact.length, st.sparks[0] && st.sparks[0].count, st.shake[0]]);
  st.impact.length = 0; st.sparks.length = 0; st.shake.length = 0; sb.D.game.hero.lvl = 1;
  sbF._v143FinisherImpact(api, { type: 'skill', step: 3 });
  const rSkillLv1 = st.impact[0] && st.impact[0].o.r;
  st.impact.length = 0; sb.D.game.hero.lvl = 8;
  sbF._v143FinisherImpact(api, { type: 'skill', step: 3 });
  const rSkillLv8 = st.impact[0] && st.impact[0].o.r;
  ok('스킬 임팩트 — impact 호출 · 레벨 비례(r Lv8 > Lv1 · Lv1 ≈ 3.2×0.52)', st.impact.length === 1 && rSkillLv8 > rSkillLv1 && Math.abs(rSkillLv1 - 3.2 * 0.52) < 1e-6, [rSkillLv1, rSkillLv8]);
  /* 7-d) _aliasAct */
  const as0 = HERO.indexOf('function _aliasAct(n, acts) {'), ae0 = HERO.indexOf('function nativeRigHero(cls,opt,g,gear){');
  const sbA = {}; vm.runInNewContext(HERO.slice(as0, ae0), sbA);
  const al = sbA._aliasAct;
  ok('_aliasAct — Running_A 없음 → Run → Walking_A → Walk → Idle 순 폴백 · 있는 클립은 그대로', al('Running_A', { Idle: 1, Run: 2, Walking_A: 3 }) === 'Run' && al('Running_A', { Idle: 1, Walking_A: 3 }) === 'Walking_A' && al('Running_A', { Idle: 1, Walk: 4 }) === 'Walk' && al('Running_A', { Idle: 1 }) === 'Idle' && al('Walking_A', { Idle: 1, Running_A: 2 }) === 'Running_A' && al('Running_A', { Running_A: 9, Idle: 1 }) === 'Running_A' && al('Attack', { Attack: 1 }) === 'Attack');
  /* 7-e) arcadeLpBurst */
  const b0 = ARC.indexOf('function arcadeLpBurst('), b1 = ARC.indexOf('/* ================================================================ v165 — 팡팡 러시!');
  const c = { smoke: 0, sparks: 0, last: null };
  const fLP = { attach() { return this; }, smoke(p, o) { c.smoke++; c.last = o; return o.count || 1; }, sparks() { c.sparks++; return 1; } };
  const sbB = { window: { LowPolyVFX: fLP }, D: {}, Math: Math, isFinite: isFinite };
  vm.runInNewContext(ARC.slice(b0, b1), sbB);
  const made = sbB.arcadeLpBurst({}, 0, 1, 0, 0xffe08a, 4, 0.52);
  ok('arcadeLpBurst — LP.smoke 만 호출 · LP.sparks 0 · size 0.30 · levelK 전달', c.smoke === 1 && c.sparks === 0 && c.last.size === 0.30 && Math.abs(c.last.levelK - 0.52) < 1e-9 && made === 4, c);
  sbB.arcadeLpBurst({}, 0, 1, 0, 0xffe08a, 99);
  ok('arcadeLpBurst — 개수 상한 6 (오버드로우 억제)', c.last.count === 6 && c.last.levelK === 1, c.last);
}

/* ================================================================ [8] 정적 — 44523 보스전 HUD 정리 */
section('[8] 정적 — 44523 보스전 작은 상단 HP 바 + 짧은 1줄 경고 · 중앙 팝업 금지');
ok('lastwar popFx — 보스 생존 중 중앙 팝업 금지(VICTORY 예외) → 1줄 showBossLine', /function bossAliveNow\(\) \{ return !!\(run && run\.boss && !run\.boss\.dead\); \}/.test(LW) && /if \(bossAliveNow\(\) && kind !== 'victory'\) \{[\s\S]{0,400}?showBossLine\(text\);\s*return;/.test(LW) && /t\.length > 16\) t = t\.slice\(0, 15\) \+ '…'/.test(LW));
ok('보스 바 컴팩트 — 타이틀 숨김 · 경고는 경고 중에만(평소 빈칸) · 1줄 칩', /bb\.innerHTML = '<div class="lw-boss-head"><b>워로드<\/b><em class="lw-boss-warn"><\/em><\/div>'/.test(LW) && LW.indexOf('압박 돌진 대기') < 0 && /w === 'warn' \? \(B\.state === 'dash' \? '돌진!' : '돌진 경고!'\) : ''/.test(LW));
ok('오버라이드 CSS 주입(#lwV170Css) — 상단 10px 바 · lw-bossline 상단 1줄 · 중앙 시야 확보', /st\.id = 'lwV170Css'/.test(LW) && /#lwBossBar\{top:calc\(var\(--safe,8px\) \+ 8px\)!important;width:min\(58vw,214px\)!important/.test(LW) && /#lwBossBar \.lw-boss-bar\{height:10px!important/.test(LW) && /\.lw-pop\.lw-bossline\{[\s\S]{0,400}?top:calc\(var\(--safe,8px\) \+ 46px\)!important/.test(LW) && /\.lw-pop\.lw-bossline\.on\{display:flex!important;\}/.test(LW));
ok('보스전 큰 문구 금지 — arcadeFloat 보스 생존 중 big=false · 18자 절단', /const _bossOn = !!\(AR\.rush && AR\.rush\.boss && AR\.rush\.boss\.alive\);/.test(ARC) && /if \(_bossOn\) \{ big = false; if \(_t\.length > 18\) _t = _t\.slice\(0, 17\) \+ '…'; \}/.test(ARC));
ok('rushBossWarnPop — 보스전엔 중앙 CPL_POP 대신 상단 1줄', /if \(R && R\.boss && R\.boss\.alive\) \{ try \{ arcadeFloat\('! ' \+ _short, '#ff8a5a', false\); \} catch \(e0\) \{\} return; \}/.test(ARC));
ok('node --check js/petland-v152-lastwar.js (구문)', (() => { try { execFileSync(process.execPath, ['--check', P('js/petland-v152-lastwar.js')], { stdio: 'pipe', timeout: 60000 }); return true; } catch (e) { return false; } })());

console.log('\n================================================');
console.log(FAIL ? `FAIL ${FAIL} / PASS ${PASS}` : `ALL PASS (${PASS})`);
if (FAIL) { console.log('FAILED: ' + FAILS.join(' | ')); process.exit(1); }
