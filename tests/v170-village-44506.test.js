/* 🏡 v170 병렬 2 — 실기기 제보 44506 + 44508 통합 검증 (최소 테스트)
   실행: node tests/v170-village-44506.test.js   (Node + lib/three.min.js 실제 로드 · Chromium 0 · 네트워크 0)

   44506 ① 마을 안 큰나무 정리 — world.js 수목 96·76·34·관목 120 이 마을(r<49m) 안에 0, 카페 입구 5.5m 비움,
            village-expand 가장자리 나무 34그루가 울타리 가장자리 고리(41.5~46.4m)로만 · 꽃밭 14 유지
   44506 ② 삿갓 모자 임시 도형 NPC 전량 삭제 — v163-village-life.js 에 원기둥 몸통·원뿔 삿갓 생성 코드 0
   44506 ③ KayKit GLB 상인·주민 10명 — assets/heroes GLB 5종 × 2명 · 고정 상인 5 + 순찰·산책 5 + 펫 3
   44508 ④ 울타리 슬라이딩 충돌 — 외곽 47.2m 원호(대문 6곳·자연 개구부 열림) · 집 정원 3.0m(출입구 열림) · 꽃길 22.8m(길 열림)
            world.js canWalk · pushOutSolid 가 Fd.fenceArcs 를 실제로 판정하는지 추출 실행 검증 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const VL = fs.readFileSync(P('js/petland-v163-village-life.js'), 'utf8');
const VE = fs.readFileSync(P('js/petland-v152-village-expand.js'), 'utf8');
const WORLD = fs.readFileSync(P('js/petland-world.js'), 'utf8');
const HTML = fs.readFileSync(P('index.html'), 'utf8');
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
function section(t) { console.log('\n' + t); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-3 : eps);
const stripC = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

/* ================================================================ [0] 문법 · 범위 */
section('[0] node --check · index.html 무접촉 · 수정 파일');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v163-village-life.js', 'js/petland-v152-village-expand.js', 'js/petland-world.js', 'tests/v170-village-44506.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 220); }
  }
  ok('node --check — 모듈 3 + 테스트 1 통과', syn, err);
  ok('index.html 무접촉 — ?v=184 유지 · v163-village-life script 1줄 유지',
    (HTML.match(/petland-v163-village-life\.js\?v=184/g) || []).length === 1 && HTML.includes('petland-v152-village-expand.js?v=184') && HTML.includes('petland-world.js?v=184'));
}

/* ================================================================ [1] 44506 ② 삿갓 도형 NPC 전량 삭제 + ③ KayKit 상인·주민 10명 */
section('[1] 44506 ② — 임시 도형(삿갓) NPC 생성 코드 0 · ③ KayKit GLB 상인·주민 10명');
let VLM = null;
{
  const CODE = stripC(VL);
  ok('삿갓 도형 주민 생성 코드 전량 삭제 — makeVillager · 몸통 원기둥(0.24,0.36,0.86) · 원뿔 삿갓(0.36,0.30,7) · 팔 막대(0.11,0.42) 0',
    !/function makeVillager/.test(CODE) && VL.indexOf('CylinderGeometry(0.24, 0.36, 0.86') < 0 && VL.indexOf('ConeGeometry(0.36, 0.30, 7)') < 0 &&
    VL.indexOf('BoxGeometry(0.11, 0.42, 0.11)') < 0 && !/A\.geo\.(?:hat|body|head|arm)\b/.test(CODE) && !/A\.mat\.(?:skin|cloth|hat)\b/.test(CODE));
  ok('v163-village-life.js — KayKit GLB 로드/복제 배선 (HERO_FILES · W.ASSETS.heroes · SkeletonUtils.clone · AnimationMixer · GLTFLoader 폴백)',
    /assets\/heroes\/knight\.glb/.test(VL) && /assets\/heroes\/barbarian\.glb/.test(VL) && /assets\/heroes\/mage\.glb/.test(VL) &&
    /assets\/heroes\/rogue_hooded\.glb/.test(VL) && /assets\/heroes\/rogue\.glb/.test(VL) &&
    VL.includes('A.heroes && A.heroes[key]') && VL.includes('skel.clone(gltf.scene)') && VL.includes('new T.AnimationMixer(model)') && VL.includes('new T.GLTFLoader()'));
  ok('LayerLock 이중 잠금 100% 보존 — NON_FIELD_BODY_CLASSES 6종·isLayerLocked·:has CSS·mode-* CSS',
    VL.includes("var NON_FIELD_BODY_CLASSES = ['mode-dungeon', 'mode-arcade', 'mode-cafe', 'mode-arena', 'mode-title', 'mode-boot'];") &&
    VL.includes('function isLayerLocked(doc)') && VL.includes(':has(') && VL.includes('html body.\' + NON_FIELD_BODY_CLASSES[mi]'));
  /* 모듈을 최소 환경에서 실제 로드 — 정의 테이블 검증 */
  const bare = { console, Math, isFinite, JSON }; bare.window = bare; vm.createContext(bare);
  new vm.Script(VL, { filename: 'petland-v163-village-life.js' }).runInContext(bare);
  VLM = bare.VillageLife;
  const D = VLM.WALKER_DEFS;
  const humans = D.filter((d) => d.kind === 'villager'), pets = D.filter((d) => d.kind === 'pet');
  ok('WALKER_DEFS — 상인·주민 10명 + 동네 펫 3마리 = 13 (기존 도형 주민 3명 대체 + 신규 7명)',
    !!VLM && humans.length === 10 && pets.length === 3 && D.length === 13, { humans: humans.length, pets: pets.length });
  ok('상인 5명(고정 자리) — 카페 바리스타 모카 · 장비 상인 무쇠 · 잡화 상인 루미 · 빵집 상인 밀리 · 펫 돌보미 하늘',
    humans.filter((d) => d.fixed).length === 5 &&
    humans.filter((d) => d.fixed).map((d) => d.name).join(',') === '모카,무쇠,루미,밀리,하늘' &&
    humans.filter((d) => d.fixed).every((d) => d.route == null && isFinite(d.fixed.x) && isFinite(d.fixed.z) && Math.hypot(d.fixed.x, d.fixed.z) <= 46));
  ok('순찰·산책 5명 — 순찰 기사 아엘(광장 loop) · 주민 몽글이·달이·보리·콩이(cafe/pond/home/arena 슬롯 0·1·2·3)',
    humans.filter((d) => !d.fixed).length === 5 &&
    humans.filter((d) => !d.fixed)[0].name === '아엘' && humans.filter((d) => !d.fixed)[0].loop === true &&
    humans.filter((d) => !d.fixed).slice(1).map((d) => d.route + ':' + d.slot).join(',') === 'cafe:0,pond:1,home:2,arena:3' &&
    ['plaza', 'cafe', 'pond', 'home', 'arena'].every((r) => humans.some((d) => d.route === r)));
  const byModel = {}; humans.forEach((d) => { byModel[d.model] = (byModel[d.model] || 0) + 1; });
  ok('모델 5종(knight·barbarian·mage·rogue·ranger) 각 2명씩 · HERO_FILES 키와 1:1 · 틴트로 구분',
    VLM.NPC_MODELS.join(',') === 'knight,barbarian,mage,rogue,ranger' && VLM.NPC_MODELS.every((m) => byModel[m] === 2 && VLM.HERO_FILES[m]) &&
    humans.filter((d) => d.tint != null).length === 9 && humans.filter((d) => d.tint == null).length === 1, byModel);
  ok('애니메이션 클립 — Idle · Walking_A · Walking_B · Cheer · Interact · 거리 컬링 30m · 저사양 그림자 0',
    VLM.NPC_CLIPS.join(',') === 'Idle,Walking_A,Walking_B,Cheer,Interact' && VLM.NPC_CULL_DIST === 30 &&
    VL.includes("clip = 'Cheer'") && VL.includes("clip = 'Interact'") && VL.includes("clip = 'Walking_A'") && VL.includes('o.castShadow = !low'));
  ok('정원 밖 펫 3마리 유지(초코·루나·솜이) · 로우폴리 펫 지오 4종만 생성', pets.map((p) => p.name).join(',') === '초코,루나,솜이' && VL.includes('petBody') && VL.includes('petHead'));
  ok('공개 API 보존 — attach·dispose·tick·walkersInfo·bubbleInfo·stats·lockCss', ['attach', 'dispose', 'tick', 'walkersInfo', 'bubbleInfo', 'stats', 'lockCss'].every((k) => typeof VLM[k] === 'function') && /^v170-village-life-/.test(VLM.version));
}

/* ================================================================ [2] 44506 ① 마을 큰나무 정리 */
section('[2] 44506 ① — world.js 마을 안(r<49m) 거대 수목 0 · 카페 입구 5.5m 비움 · village-expand 가장자리 재배치');
{
  ok('world.js — 마을 수목 제외 구역(inVillageTreeZone r<49) 이 소나무·활엽수·열매·관목 4개 배치 루프 모두에 적용',
    /const inVillageTreeZone = \(x, z\) => Math\.hypot\(x, z\) < 49\.0;/.test(WORLD) && (WORLD.match(/if \(inVillageTreeZone\(x, z\)\) continue;/g) || []).length === 4);
  ok('world.js — 내 카페 입구 5.5m 확보(blocked) · 시야 통로 보정 후 마을 안 나무 재이탈 0(49.4m 클램프)',
    WORLD.includes('if (Math.hypot(x - Fd.CAFE.doorX, z - Fd.CAFE.doorZ) < 5.5 + b) return true;') &&
    WORLD.includes('if (rr < 49.4) { const k = 49.4 / Math.max(rr, 0.01); sp[0] *= k; sp[1] *= k; }'));
  ok('world.js — 마을 안 고정 나무 제거: (-36,18) → 울타리 밖 (-45,20.5) 이동 · (-30,-29) 거대 나무 제거',
    !WORLD.includes("put('tree_single_a', -36.0, 18.0") && WORLD.includes("put('tree_single_a', -45.0, 20.5") && !WORLD.includes('[-30, -29, 4.8]'));
  ok('village-expand.js — 가장자리 나무 고리(41.5~46.4m · 대문 회랑 5° 비움) · 꽃밭·가로등 먼저 배치 · 카페 입구 5.2m 비움',
    VE.includes('sampleRimRing(41.5, 46.4, 5.0)') && VE.includes('genOuterBedsAndLamps(low);') && VE.indexOf('genOuterBedsAndLamps(low);') < VE.indexOf('genBorder(low);') &&
    VE.includes('var ENTRANCE_CLEAR = [{ x: -13.1, z: -5.3, r: 5.2 }];'));
}

/* ================================================================ [3] 44508 ④ 울타리 충돌 — village-expand 실제 빌드 + world.js 헬퍼 추출 실행 */
section('[3] 44508 ④ — 울타리 원호 충돌(외곽·집 정원·꽃길) · 대문 6곳·출입구 열림 · 슬라이딩 밀어내기');
let FENCE = null, FIELD = null, V = null;
{
  /* world.js 순수 충돌 함수 3종을 소스에서 그대로 추출해 실행 (실제 판정 코드와 1:1) */
  const m = WORLD.match(/function fenceArcSpanHit\([\s\S]*?\n}\n(?=W\.fenceArcSpanHit =)/);
  ok('world.js — fenceArcSpanHit · fenceArcBlocked · fenceArcResolve 실제 소스 추출',
    !!m && /function fenceArcBlocked/.test(m[0]) && /function fenceArcResolve/.test(m[0]));
  const box = { Math, isFinite }; vm.createContext(box);
  vm.runInContext(m[0] + '\nthis.B = fenceArcBlocked; this.R = fenceArcResolve;', box);
  const arcBlocked = box.B, arcResolve = box.R;
  /* v170(#44541): fenceArcBlocked/Resolve 는 점프 높이(jy) 인자를 받고 canWalk·pushOutSolid 가 점프 중엔 낮은(≤1.1m) 원호를 건너뛴다 */
  ok('world.js 배선 — Fd.fenceArcs 초기화 · canWalk 원호 차단 · pushOutSolid 원호 밀어내기 · W.fenceArc* 노출',
    WORLD.includes('Fd.fenceArcs = [];') && WORLD.includes('fenceArcBlocked(Fd.fenceArcs, x, z, 0.28, _jy)') &&
    WORLD.includes('fenceArcResolve(Fd.fenceArcs, px, pz, rad, _jy)') && WORLD.includes('W.fenceArcBlocked = function') && WORLD.includes('W.fenceArcResolve = function'));

  /* village-expand 실제 빌드 (실제 THREE · 가짜 필드) */
  const grab = (re) => { const q = WORLD.match(re); return q ? q.slice(1).map(Number) : null; };
  const POND = grab(/POND:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*r:\s*([\d.]+)\s*\}/);
  const CAFE = grab(/CAFE:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*doorX:\s*(-?[\d.]+),\s*doorZ:\s*(-?[\d.]+)\s*\}/);
  const FOUNTAIN = grab(/FOUNTAIN:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*r:\s*([\d.]+)\s*\}/);
  const DOCK = grab(/DOCK:\s*\{\s*x1:\s*(-?[\d.]+),\s*z1:\s*(-?[\d.]+),\s*x2:\s*(-?[\d.]+),\s*z2:\s*(-?[\d.]+)\s*\}/);
  const RUINS = grab(/RUINS:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+)\s*\}/);
  const DUNGEON = grab(/DUNGEON:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*dx:\s*(-?[\d.]+),\s*dz:\s*(-?[\d.]+)\s*\}/);
  const ARCADE = grab(/ARCADE:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*dx:\s*(-?[\d.]+),\s*dz:\s*(-?[\d.]+)\s*\}/);
  const ARENA = grab(/ARENA:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*dx:\s*(-?[\d.]+),\s*dz:\s*(-?[\d.]+)\s*\}/);
  const SNOW = grab(/SNOW:\s*\{\s*x:\s*(-?[\d.]+),\s*z:\s*(-?[\d.]+),\s*r:\s*([\d.]+)\s*\}/);
  const scene = new THREE.Scene();
  const field = {
    POND: { x: POND[0], z: POND[1], r: POND[2] }, CAFE: { x: CAFE[0], z: CAFE[1], doorX: CAFE[2], doorZ: CAFE[3] },
    FOUNTAIN: { x: FOUNTAIN[0], z: FOUNTAIN[1], r: FOUNTAIN[2] }, DOCK: { x1: DOCK[0], z1: DOCK[1], x2: DOCK[2], z2: DOCK[3] },
    RUINS: { x: RUINS[0], z: RUINS[1] }, DUNGEON: { x: DUNGEON[0], z: DUNGEON[1], dx: DUNGEON[2], dz: DUNGEON[3] },
    ARCADE: { x: ARCADE[0], z: ARCADE[1], dx: ARCADE[2], dz: ARCADE[3] }, ARENA: { x: ARENA[0], z: ARENA[1], dx: ARENA[2], dz: ARENA[3] },
    SNOW: { x: SNOW[0], z: SNOW[1], r: SNOW[2] }, solids: [], booths: [], rocks: [], treeCols: [], occluders: [], v58Props: [[-15.8, 10.6, 2.4]], scene: scene, fenceArcs: []
  };
  const W = { field: field };
  const CPL = { W: W };
  const win = { THREE: THREE, CPL: CPL };
  const sandbox = { window: win, console, Math, Date, Float32Array, Uint32Array, Object, Array, String, Number, Boolean, isFinite, isNaN, JSON, Error, parseInt, parseFloat };
  vm.createContext(sandbox);
  vm.runInContext(VE, sandbox, { filename: 'petland-v152-village-expand.js' });
  V = win.VillageExpand;
  const group = V.build(scene);
  FIELD = field;
  FENCE = V.fenceCollision();
  const st = V.stats();
  ok('VillageExpand.build — 기존 계약 유지 (InstancedMesh 10 · houses 8 · 1900± 인스턴스)', !!group && st.instancedMeshes === 10 && st.houses === 8 && st.instances >= 1400 && st.instances <= 2000, st.instances);
  /* 44506 ① 가장자리 나무 실측 */
  const trunks = V._state.batchItems.cyl.filter((it) => it.kind === 'trunk').map((it) => Math.hypot(it.x, it.z));
  ok('44506 ① 가장자리 나무 34그루 전부 r 41.5~46.4m 고리 (마을 안쪽 r<41.5 거대 나무 0) · 꽃밭 14 유지',
    trunks.length === 34 && trunks.every((r) => r >= 41.49 && r <= 46.41) && V._state.batchItems.box.filter((it) => it.kind === 'vFlowerBed').length === 14,
    { n: trunks.length, min: +Math.min.apply(null, trunks).toFixed(2), max: +Math.max.apply(null, trunks).toFixed(2) });
  /* 44508 충돌 원호 등록 */
  const kinds = FENCE.map((a) => a.kind);
  const outer = FENCE.filter((a) => a.kind === 'outerFence'), plotsA = FENCE.filter((a) => a.kind === 'plotFence'), flowerA = FENCE.filter((a) => a.kind === 'flowerFence');
  ok('충돌 원호 구성 — 외곽 47.2m 1 + 집 정원 3.0m 8 + 꽃길 22.8m 2 = 11개 · 필드(Fd.fenceArcs)에 11개 등록 · half 0.10',
    outer.length === 1 && plotsA.length === 8 && flowerA.length === 2 && FENCE.length === 11 && field.fenceArcs.length === 11 && FENCE.every((a) => a.half === 0.1) && outer[0].r === 47.2,
    { kinds: kinds.length, reg: field.fenceArcs.length });
  ok('build 재호출 멱등 — Fd.fenceArcs 중복 등록 0 (11개 유지)', V.build(scene) === group && field.fenceArcs.length === 11);
  /* 외곽 울타리 — 대문 6곳 열림 · 스팬 구간 차단 */
  const GATES = [270, 14, 82, 187, 208, 300];
  const at = (r, deg) => { const a = deg * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const gateOpen = GATES.every((g) => [47.2, 46.1, 48.3].every((r) => { const p = at(r, g); return arcBlocked(outer, p[0], p[1], 0.28) === false; }));
  ok('외곽 울타리 — 6곳 대문 통로(울타리 선·안쪽 1.1m·바깥쪽 1.1m) 전부 열림(통과 가능)', gateOpen);
  ok('외곽 울타리 — 대문 밖 6곳 대문 각도(270·14·82·187·208·300) 는 스팬에서 제외됨',
    GATES.every((g) => outer[0].spans.every((s) => { const d = ((g - s[0]) % 360 + 360) % 360; return !(d >= 0 && d <= s[1] - s[0]); })));
  const spans = outer[0].spans;
  const mids = spans.map((s) => { const len = s[1] - s[0]; const d = (s[0] + len * 0.5) % 360; return d; });
  const blockedMids = mids.every((d) => { const p = at(47.2, d); return arcBlocked(outer, p[0], p[1], 0.28) === true; });
  ok('외곽 울타리 — 실제 선 구간(스팬 ' + spans.length + '개) 중앙각 전부 차단(통과 불가)', blockedMids && spans.length >= 8, { spans: spans.length });
  /* pushOutSolid 원호 밀어내기 — 안쪽에서 부딪히면 안쪽으로, 바깥쪽에서 부딪히면 바깥쪽으로 (관통 0) */
  const midDeg = mids[Math.floor(mids.length / 2)];
  const pin = at(47.2 - 0.2, midDeg), pout = at(47.2 + 0.2, midDeg);
  const rin = arcResolve(outer, pin[0], pin[1], 0.42), rout = arcResolve(outer, pout[0], pout[1], 0.42);
  ok('슬라이딩 밀어내기 — 안쪽(47.0m) → 46.68m 로 밀림 · 바깥쪽(47.4m) → 47.72m 로 밀림 (밴드 half+0.42=0.52)',
    near(Math.hypot(rin[0], rin[1]), 47.2 - 0.52, 0.02) && near(Math.hypot(rout[0], rout[1]), 47.2 + 0.52, 0.02), { in: +Math.hypot(rin[0], rin[1]).toFixed(2), out: +Math.hypot(rout[0], rout[1]).toFixed(2) });
  /* 슬라이딩 시뮬레이션 — 축 분할 이동 + canWalk 판정: 벽에 비스듬히 밀고 들어가면 반지름은 유지, 접선으로 미끄러진다 */
  {
    /* 가장 긴 스팬 중앙에서 그 스팬 안에 머물도록 탄젠트 비스듬히 밀고 들어간다 */
    let best = spans[0];
    spans.forEach((s) => { if (s[1] - s[0] > best[1] - best[0]) best = s; });
    const midD = ((best[0] + best[1]) / 2) % 360, rad0 = midD * Math.PI / 180;
    let px = Math.cos(rad0) * 46.2, pz = Math.sin(rad0) * 46.2, tang = 0;
    const tx = -Math.sin(rad0), tz = Math.cos(rad0);
    const steps = Math.max(20, Math.min(70, Math.round(((best[1] - best[0]) * 0.3) * Math.PI / 180 * 46.5 / 0.055)));
    for (let s = 0; s < steps; s++) {
      const nx = px + (Math.cos(rad0) * 0.5 + tx) * 0.055, nz = pz + (Math.sin(rad0) * 0.5 + tz) * 0.055;
      if (!arcBlocked(outer, nx, pz, 0.28)) px = nx;
      if (!arcBlocked(outer, px, nz, 0.28)) pz = nz;
      const po = arcResolve(outer, px, pz, 0.42); px = po[0]; pz = po[1];
    }
    tang = (px * tx + pz * tz) - (Math.cos(rad0) * 46.2 * tx + Math.sin(rad0) * 46.2 * tz);
    const rrEnd = Math.hypot(px, pz);
    ok('슬라이딩 — 벽에 비스듬히 ' + steps + '스텝 밀고 들어가도 반지름 46.68m 유지(관통 0) · 접선으로 ' + tang.toFixed(2) + 'm 미끄러짐',
      rrEnd <= 46.7 && rrEnd >= 46.5 && tang > 1.5, { rr: +rrEnd.toFixed(2), tang: +tang.toFixed(2), spanLen: +(best[1] - best[0]).toFixed(1) });
  }
  /* 대문 통과 시뮬레이션 — 대문 중앙으로 걸어 들어가면 바깥(48m+)까지 통과 */
  {
    const g = 270 * Math.PI / 180, ux = Math.cos(g), uz = Math.sin(g);
    let px = ux * 45.5, pz = uz * 45.5, reached = false;
    for (let s = 0; s < 160; s++) {
      const nx = px + ux * 0.06, nz = pz + uz * 0.06;
      if (!arcBlocked(outer, nx, pz, 0.28)) px = nx;
      if (!arcBlocked(outer, px, nz, 0.28)) pz = nz;
      const po = arcResolve(outer, px, pz, 0.42); px = po[0]; pz = po[1];
      if (Math.hypot(px, pz) > 48.4) { reached = true; break; }
    }
    ok('대문(270°) 통과 — 45.5m 안쪽에서 출발해 울타리 47.2m 를 지나 48.4m 바깥까지 막힘 없이 통과', reached, { r: +Math.hypot(px, pz).toFixed(2) });
  }
  /* 집 정원 울타리 — v170(#44541): 가로대가 실제로 놓인 구간만 차단(보이지 않는 벽 0) · 문 방향 출입구 열림 · 밀어내기 */
  let plotGateOpenAll = true, plotSideBlockedAll = true, plotResolveOk = true, plotOpening = 0, plotCov = [];
  for (const arc of plotsA) {
    /* 스팬은 실제 가로대 구간 여러 개 — 가장 큰 빈 구간(문 출입구)의 중앙을 계산 */
    const ss = arc.spans.map((s) => [((s[0] % 360) + 360) % 360, s[1] - s[0]]).sort((a, b) => a[0] - b[0]);
    let gap0 = 0, gapLen = 0;
    for (let q = 0; q < ss.length; q++) { const a0 = ss[q][0] + ss[q][1]; const a1 = q + 1 < ss.length ? ss[q + 1][0] : ss[0][0] + 360; const g = a1 - a0; if (g > gapLen) { gapLen = g; gap0 = a0; } }
    const doorMid = ((gap0 + gapLen / 2) % 360 + 360) % 360;          /* 가장 큰 틈의 중앙 = 문 방향 출입구 */
    const midBlock = ((ss[0][0] + ss[0][1] / 2) % 360 + 360) % 360;     /* 막힌 원호(가로대)의 중앙 */
    const sp = [arc.x + Math.cos(midBlock * Math.PI / 180) * 3.0, arc.z + Math.sin(midBlock * Math.PI / 180) * 3.0];
    const inP = [arc.x + Math.cos(midBlock * Math.PI / 180) * 2.8, arc.z + Math.sin(midBlock * Math.PI / 180) * 2.8];
    for (const dd of [doorMid, (doorMid + 24) % 360, (doorMid + 336) % 360]) { const q = [arc.x + Math.cos(dd * Math.PI / 180) * 3.0, arc.z + Math.sin(dd * Math.PI / 180) * 3.0]; if (arcBlocked([arc], q[0], q[1], 0.28) !== false) plotGateOpenAll = false; }
    if (arcBlocked([arc], sp[0], sp[1], 0.28) !== true) plotSideBlockedAll = false;
    const rp = arcResolve([arc], inP[0], inP[1], 0.42);
    if (!near(Math.hypot(rp[0] - arc.x, rp[1] - arc.z), 3.0 - 0.52, 0.02)) plotResolveOk = false;
    let cov = 0; for (const s of arc.spans) cov += s[1] - s[0]; plotCov.push(+cov.toFixed(1));
    if (arc.spans.length >= 2 && cov >= 250 && cov <= 310 && gapLen >= 55 && gapLen <= 65) plotOpening++;
  }
  ok('집 정원 울타리 8채 — 가로대 선 구간만 차단(스팬 2+ · 합 ≒270°) · 문 방향 출입구 열림 · 안쪽에서 부딪히면 2.48m 로 밀려남', plotGateOpenAll && plotSideBlockedAll && plotResolveOk && plotOpening === 8,
    { gateOpen: plotGateOpenAll, sideBlocked: plotSideBlockedAll, resolve: plotResolveOk, cov: plotCov });
  /* 문 방향 정합 — 각 집 문(door) 방향 ±25° 는 열리고 ±45° 는 막힌다(문 = 가로대가 없는 자리) */
  {
    let okDoor = true;
    for (let i = 0; i < V.plots.length; i++) {
      const p = V.plots[i], arc = plotsA.filter((a) => a.x === +p.x.toFixed(2) && a.z === +p.z.toFixed(2))[0];
      if (!arc) { okDoor = false; break; }
      const doorDeg = ((Math.atan2(p.door.z - p.z, p.door.x - p.x) * 180 / Math.PI) % 360 + 360) % 360;
      const dq = (dd) => { const q = [p.x + Math.cos(dd * Math.PI / 180) * 3.0, p.z + Math.sin(dd * Math.PI / 180) * 3.0]; return arcBlocked([arc], q[0], q[1], 0.28); };
      if (dq(doorDeg) !== false || dq((doorDeg + 25) % 360) !== false || dq((doorDeg + 335) % 360) !== false || dq((doorDeg + 45) % 360) !== true) { okDoor = false; break; }
    }
    ok('집 정원 출입구 정합 — 8채 모두 문(door) 방향 ±25° 열림 · ±45° 가로대 차단', okDoor);
  }
  /* 꽃길 울타리 — 실제 선 구간 차단 · 길(북쪽 대문 270° · 호수 길 교차 132.9° · 집 7 출입구 241.4°) 열림 */
  ok('꽃길 목재 울타리(22.8m, 2구간) — 실제 선 스팬 존재 · 북쪽 대문 270° 통로 열림 · 호수 길(≈133°)·집 출입구(≈241°) 열림',
    flowerA.length === 2 && flowerA.every((a) => a.r === 22.8 && a.spans.length >= 2) && flowerA.reduce((n, a) => n + a.spans.length, 0) >= 4 &&
    flowerA.every((a) => arcBlocked([a], ...at(22.8, 270), 0.28) === false) &&
    flowerA.every((a) => arcBlocked([a], ...at(22.8, 132.9), 0.28) === false) &&
    flowerA.every((a) => arcBlocked([a], ...at(22.8, 241.4), 0.28) === false),
    { n: flowerA.length, spans: flowerA.map((a) => a.spans.length) });
  {
    let flBlocked = true, tested = 0;
    for (const a of flowerA) for (const s of a.spans) { const d = ((s[0] + s[1]) / 2) % 360; const p = at(22.8, d); if (arcBlocked([a], p[0], p[1], 0.28) !== true) flBlocked = false; tested++; }
    ok('꽃길 울타리 — 실제 선 구간(스팬 ' + tested + '개) 중앙각 전부 차단', flBlocked && tested >= 4);
  }
  /* dispose — 필드에서 충돌 원호 제거(유령 벽 0) */
  V.dispose();
  ok('dispose — Fd.fenceArcs 에서 v170 충돌 원호 전량 제거(유령 벽 0)', field.fenceArcs.length === 0);
}

/* ================================================================ 결과 */
console.log('\n================================');
console.log('v170 village 44506+44508: PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED:'); FAILS.forEach((f) => console.log(' - ' + f)); process.exitCode = 1; } else { console.log('ALL PASS'); }
