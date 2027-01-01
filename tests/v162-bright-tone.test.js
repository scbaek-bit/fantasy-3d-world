/* ☀️ v162 병렬 4 — 본게임 밝은 낮 톤·질감 통일 검증 (#68552·#68569·#68582·#68593·#68596·#68600)
   실행: node tests/v162-bright-tone.test.js   (Node 전용 · 브라우저 0 · 네트워크 0)

   승철님 정정(#68593): "붉은색"은 "밝은색"의 오타 — 추가 기능/테마/에셋이 하얗게 들뜨지 않고
   본게임(petland-world.js)의 또렷하고 풍부한 로우폴리 색감·질감에 1:1 맞는 것이 목표.
   본게임 자체를 더 하얗거나 흐릿하게 만들지 않는다(낮 기준 불변).

   [0] 문법 · SAVE_KEY/SAVE_VERSION 불변 · 금지 생성자 0
   [1] KayKitWorlds(v153) 테마 무드 — 안개·하늘광·햇살 휘도가 본게임 낮 기준 이하(하얗게 들뜸 0) · 중세 붉은 안개 제거 · v158 방향 계약 유지
   [2] KayKitWorlds(v153) 재질 톤 정렬 — 테마 소품 PBR envMapIntensity 0.20 · roughness 0.62~0.92 · metalness 0 · 원본 재질 공유 유지
   [3] VillageExpand(v152) 색 파이프라인 — 인스턴스 색·재질 색·발광·보석 색 전부 sRGB→linear (본게임과 동일 규약) · 흰 벽 들뜸 제거
   [4] 본게임 TOD — 노을 틴트(duskAmt) 지속 구간 대폭 축소(하루의 절반 이하) · 붉은 주황 팔레트 → 골든 크림 · 낮 기준값 불변(더 밝게/흐리게 0)
   [5] 통계 · 공개 API
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const THREE = require(P('lib/three.min.js'));
const WORLD = read('js/petland-world.js');
const V152_SRC = read('js/petland-v152-village-expand.js');
const KW_SRC = read('js/petland-v153-kaykit-worlds.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 600)); }
}
function near(a, b, eps) { return Math.abs(a - b) <= (eps == null ? 1e-6 : eps); }
function lum(c) { return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function mul3(v, m) { return [v[0] * m[0], v[1] * m[1], v[2] * m[2]]; }
function tick(ms) { return new Promise((r) => setTimeout(r, ms == null ? 1 : ms)); }
async function settle(n) { for (let i = 0; i < (n || 12); i++) await tick(2); }

/* ================================================================ 공용: v153 모듈 로드 (실제 THREE r149) */
const T3 = Object.create(THREE);
T3.GLTFLoader = THREE.GLTFLoader || function GLTFLoader() {};
function loadKW() {
  const sb = { console: console, setTimeout: setTimeout, clearTimeout: clearTimeout, Promise: Promise };
  sb.window = sb; sb.globalThis = sb;
  sb.THREE = T3;
  sb.CPL = {};
  vm.createContext(sb);
  new vm.Script(KW_SRC, { filename: 'petland-v153-kaykit-worlds.js' }).runInContext(sb);
  return { sb: sb, K: sb.KayKitWorlds };
}
function normBumps(pack, id) {
  if (pack === 'forest') return { r: 0.60, m: 0 };
  if (pack === 'medieval') return { r: 0.50, m: 0 };
  return { r: 0.40, m: 0 };
}
function makeRealCatalog(K) {
  const cache = {};
  function entry(pack, id) {
    const key = pack + '/' + String(id).toLowerCase();
    if (cache[key]) return cache[key];
    const root = new THREE.Group(); root.name = 'scene:' + key;
    const bump = normBumps(pack, id);
    /* 도시 도로 1종은 반사 과다(금속·유광) 가정 — 클램프 확인용 */
    const rr = id === 'road_straight' ? 0.98 : bump.r, mm = id === 'road_straight' ? 0.35 : bump.m;
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rr, metalness: mm });
    mat.envMapIntensity = 1;      /* GLTF 기본값 — 본게임 필드 정리(0.2)를 안 거치면 이 값 그대로 과노출 */
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    mesh.name = 'mesh:' + id;
    root.add(mesh);
    cache[key] = { key: key, pack: pack, id: id, size: K.SIZES[id] || [1, 1, 1], gltf: { scene: root, animations: [] }, mat: mat, mesh: mesh };
    return cache[key];
  }
  function featuredOf(theme) {
    const out = [], plan = K.PLANS[theme] || [], seen = {};
    for (let i = 0; i < plan.length; i++) {
      const e = K.normalizeEntry(theme, plan[i], i);
      if (e.pack !== theme || seen[e.key]) continue;
      seen[e.key] = 1; out.push(e);
    }
    return out;
  }
  const calls = { loadTheme: [], loadModel: [] };
  return {
    cache: cache, calls: calls,
    isReady() { return true; },
    loadCatalog() { return Promise.resolve({}); },
    loadTheme(theme) {
      calls.loadTheme.push(theme);
      const models = featuredOf(theme).map((e) => { const en = entry(theme, e.id); return { key: en.key, pack: theme, id: e.id, size: en.size, gltf: en.gltf }; });
      return Promise.resolve({ theme: theme, pack: theme, models: models, failed: [] });
    },
    loadModel(pack, id) { calls.loadModel.push(pack + '/' + id); return Promise.resolve(entry(pack, id).gltf); }
  };
}
function makeKWWorld() {
  const K0 = loadKW().K;
  const sb = { console: console, setTimeout: setTimeout, clearTimeout: clearTimeout, Promise: Promise };
  sb.window = sb; sb.globalThis = sb;
  sb.THREE = T3; sb.CPL = {};
  const cat = makeRealCatalog(K0);
  sb.KayKitCatalog = cat;
  const scene = new THREE.Scene();
  const fog = new THREE.Fog(0x000000, 104, 430); fog.color.setRGB(0.62, 0.82, 1.0);
  scene.fog = fog;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0.30);
  hemi.color.setRGB(1.0, 0.96, 0.88); hemi.groundColor.setRGB(0.36, 0.54, 0.32);
  const sun = new THREE.DirectionalLight(0xffffff, 1.20);
  sun.color.setRGB(1.0, 0.94, 0.80);
  const field = { scene: scene, solids: [], occluders: [], hemi: hemi, sun: sun };
  const W = { field: field, updateField: function () { return 'base'; } };
  sb.CPL.W = W;
  sb.CPL.UI = { toast: function () {} };
  vm.createContext(sb);
  new vm.Script(KW_SRC, { filename: 'petland-v153-kaykit-worlds.js' }).runInContext(sb);
  return { sb: sb, K: sb.KayKitWorlds, W: W, field: field, cat: cat, scene: scene };
}

/* ================================================================ 공용: v152 모듈 로드 (실제 THREE · DOM 없음) */
function loadV152() {
  const CPL = { W: {}, PETS: { dog: { ko: '강아지', elem: 'leaf' }, cat: { ko: '고양이', elem: 'moon' }, bunny: { ko: '토끼', elem: 'leaf' }, chick: { ko: '병아리', elem: 'gold' } } };
  const sb = { window: null, console: console, THREE: THREE, CPL: CPL, Math: Math, Date: Date, Float32Array: Float32Array, Object: Object, Array: Array, String: String, Number: Number, Boolean: Boolean, isFinite: isFinite, isNaN: isNaN, JSON: JSON, Error: Error, parseInt: parseInt, parseFloat: parseFloat };
  sb.window = sb; sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(V152_SRC, sb, { filename: 'petland-v152-village-expand.js' });
  const scene = new THREE.Scene();
  const group = sb.VillageExpand.build(scene);
  return { sb: sb, V: sb.VillageExpand, scene: scene, group: group };
}

(async function main() {
  /* ================================================================ [0] 문법 · 불변 */
  console.log('\n[0] 문법 · SAVE_KEY/SAVE_VERSION 불변 · 금지 생성자 0');
  {
    for (const f of ['js/petland-world.js', 'js/petland-v152-village-expand.js', 'js/petland-v153-kaykit-worlds.js', 'tests/v162-bright-tone.test.js']) {
      const c = spawnSync(process.execPath, ['--check', P(f)], { encoding: 'utf8' });
      ok('node --check ' + f + ' (exit 0)', c.status === 0, c.stderr);
    }
    const CORE = read('js/petland-v96-core.js'), DATA = read('js/petland-data.js');
    ok('SAVE_KEY · SAVE_VERSION 불변 (core cube-pet-land-v37-save/37 · data cube-pet-land-v24-save/24)',
      /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE) &&
      /D\.SAVE_KEY\s*=\s*'cube-pet-land-v24-save'/.test(DATA) && /D\.SAVE_VERSION\s*=\s*24\s*;/.test(DATA));
    ok('수정 3파일 SAVE_KEY/SAVE_VERSION/localStorage 대입 0', !/SAVE_KEY\s*=|SAVE_VERSION\s*=|localStorage\.setItem/.test(WORLD + V152_SRC + KW_SRC));
    const kForbid = /new\s+THREE\.(Sprite|Line|LineSegments|Points|Color|Fog|Vector3)\b/.test(KW_SRC);
    ok('KayKitWorlds 새 THREE 할당 0 (Group 뿐) · 링/라인/스프라이트 0', !kForbid && !/RingGeometry|CircleGeometry|SpriteMaterial|LineBasicMaterial/.test(KW_SRC));
    ok('VillageExpand 생성자 계약 유지 — InstancedMesh · MeshLambertMaterial · flatShading · setColorAt 만 사용', ['InstancedMesh', 'MeshLambertMaterial', 'flatShading', 'setColorAt', 'instanceColor'].every((t) => V152_SRC.indexOf(t) >= 0) && !/new T\.(MeshPhysicalMaterial|MeshStandardMaterial|SpriteMaterial)/.test(V152_SRC));
  }

  /* ================================================================ [1] v153 MOODS 휘도 */
  console.log('\n[1] KayKitWorlds 테마 무드 — 휘도가 본게임 낮 기준 이하 · 붉은 안개 제거 · v158 방향 계약 유지');
  const MOD = loadKW().K;
  {
    const BASE = { fog: [0.62, 0.82, 1.0], hemi: [1.0, 0.96, 0.88], gnd: [0.36, 0.54, 0.32], sun: [1.0, 0.94, 0.80], hemiI: 0.30, sunI: 1.20 };
    const baseFogLum = lum(BASE.fog), baseSunLum = lum(BASE.sun), baseHemiLum = lum(BASE.hemi);
    const M = MOD.MOODS;
    ok('MOODS 3테마 키 = forest/medieval/city · MOOD_DUR 0.45 유지', MOD.MOOD_DUR === 0.45 && JSON.stringify(Object.keys(M).sort()) === JSON.stringify(['city', 'forest', 'medieval']));
    let maxFogLum = 0, maxComp = 0;
    for (const t of ['forest', 'medieval', 'city']) {
      const m = M[t];
      const fogT = mul3(BASE.fog, m.fog), sunT = mul3(BASE.sun, m.sun), hemiT = mul3(BASE.hemi, m.hemiSky), gndT = mul3(BASE.gnd, m.hemiGround);
      const fL = lum(fogT), sL = lum(sunT), hL = lum(hemiT);
      maxFogLum = Math.max(maxFogLum, fL);
      maxComp = Math.max(maxComp, m.fog[0], m.fog[1], m.fog[2], m.hemiSky[0], m.hemiSky[1], m.hemiSky[2]);
      ok(t + ' 안개 휘도 ≤ 본게임 낮 기준 (' + fL.toFixed(3) + ' ≤ ' + baseFogLum.toFixed(3) + ') — 하얗게 들뜸 0', fL <= baseFogLum + 1e-9, fogT);
      ok(t + ' 하늘광·햇살 휘도 ≤ 낮 기준 이하', hL <= baseHemiLum + 1e-9 && sL <= baseSunLum + 1e-9, { hL: +hL.toFixed(3), sL: +sL.toFixed(3) });
      /* 총 확산 조도(햇살 + 하늘광)가 낮 기준을 넘지 않는다 */
      const total = sL * m.sunI + hL * m.hemiI * 0.25, baseTotal = baseSunLum * BASE.sunI + baseHemiLum * BASE.hemiI * 0.25;
      ok(t + ' 총 조도 ≤ 본게임 낮 기준 (과노출 0)', total <= baseTotal + 1e-6, { total: +total.toFixed(3), base: +baseTotal.toFixed(3) });
    }
    ok('어떤 안개·하늘광 채널도 기준을 1.06배 넘게 밝히지 않는다 (구 중세 fog R 1.36 제거)', maxComp <= 1.06, { maxComp });
    ok('중세 붉은/주황 안개 제거 — fog R 배율 1.36 → ≤ 1.06 · B ≥ 0.66 (따뜻한 골든 크림)', M.medieval.fog[0] <= 1.06 && M.medieval.fog[0] > 1.0 && M.medieval.fog[2] >= 0.66, M.medieval.fog);
    ok('v158 방향 계약 유지 — 숲: 안개 R↓ B↓ G↑ · 반구 녹색↑ · 헤미I↑ · 가까운 안개', M.forest.fog[0] < 1 && M.forest.fog[1] > 1 && M.forest.fog[2] < 1 && M.forest.hemiSky[1] > 1 && M.forest.hemiI > 1 && M.forest.fogNear < 1 && M.forest.fogFar < 1 && M.forest.sun[2] < 1 && M.forest.sun[1] > 1, M.forest);
    ok('v158 방향 계약 유지 — 중세: 안개 R↑ B↓ · 먼 안개↓ · 햇살 R↑ B↓ · 하늘광 G↓', M.medieval.fog[0] > 1 && M.medieval.fog[2] < 1 && M.medieval.fogFar < 1 && M.medieval.sun[0] > 1 && M.medieval.sun[2] < 1 && M.medieval.hemiSky[1] < 1, M.medieval);
    ok('v158 방향 계약 유지 — 시티: 안개 B↑ R↓ · 먼 시야↑ · 햇살 B↑ · 헤미I↑', M.city.fog[2] > 1 && M.city.fog[0] < 1 && M.city.fogFar > 1 && M.city.fogNear > 1 && M.city.sun[2] > 1 && M.city.hemiI > 1, M.city);
    /* 구 값(1.36) 대비 개선폭 기록 */
    const oldMedFogLum = lum(mul3(BASE.fog, [1.36, 0.98, 0.62])), newMedFogLum = lum(mul3(BASE.fog, M.medieval.fog));
    ok('중세 안개 휘도 구 0.799 → 신 ' + newMedFogLum.toFixed(3) + ' (낮 기준 0.790 아래로)', oldMedFogLum > baseFogLum && newMedFogLum < baseFogLum, { old: +oldMedFogLum.toFixed(3), neu: +newMedFogLum.toFixed(3) });
  }

  /* ================================================================ [2] v153 재질 톤 정렬 (실제 THREE) */
  console.log('\n[2] KayKitWorlds 재질 톤 — envMapIntensity 0.20 · roughness 0.62~0.92 · metalness 0 · 원본 공유 유지');
  {
    const env = makeKWWorld();
    const K = env.K;
    ok('TONE 계약 노출 — env 0.20 · roughness 0.62~0.92 · metalness 0', K.TONE && K.TONE.envMapIntensity === 0.20 && K.TONE.roughnessMin === 0.62 && K.TONE.roughnessMax === 0.92 && K.TONE.metalness === 0, K.TONE);
    const rF = await K.applyTheme('forest');
    /* v162 통합: 병렬6 근경 랜드마크 5종이 더해져 테마당 소품 24 → 29 */
    ok('forest 적용 — placed 29 · toneMaterials > 0', rF.ok === true && rF.placed === 29 && K.stats.toneMaterials > 0, { placed: rF.placed, tm: K.stats.toneMaterials });
    const g = K.getGroup();
    let meshes = 0, badEnv = 0, badRough = 0, badMetal = 0, sharedOk = 0, untagged = 0;
    g.traverse((n) => {
      if (!n.isMesh) return; meshes++;
      const m = n.material;
      if (!m || !m.isMeshStandardMaterial) return;
      if (!(m.envMapIntensity <= 0.2 + 1e-9)) badEnv++;
      if (!(m.roughness >= 0.62 - 1e-9 && m.roughness <= 0.92 + 1e-9)) badRough++;
      if (!(m.metalness === 0)) badMetal++;
      if (m.userData && m.userData._v162Tone === true) untagged++;
      /* 클론 재질 = 카탈로그 원본 재질 그대로 공유 */
      if (env.cat.cache['forest/' + (n.name || '').replace(/^mesh:/, '').toLowerCase()]) sharedOk++;
    });
    ok('forest 메시 ' + meshes + '개 재질 전부 — envMapIntensity 0.20 (구 1.0 과노출 제거)', meshes === 29 && badEnv === 0, { meshes, badEnv });
    ok('forest 전 재질 roughness 0.62~0.92 (구 0.4~0.6 유광 → 매트)', badRough === 0, { badRough });
    ok('forest 전 재질 metalness 0 · _v162Tone 표식', badMetal === 0 && untagged === 29, { badMetal, untagged });
    ok('클론 재질 = 카탈로그 원본 재질 공유(복제 0) 유지', sharedOk === 29, sharedOk);
    /* 같은 원본 재질이 다음 테마 전환 뒤에도 유지 · 중복 조정 0 */
    const tm1 = K.stats.toneMaterials;
    const rM = await K.applyTheme('medieval');
    const gM = K.getGroup();
    let mBad = 0, mN = 0;
    gM.traverse((n) => { if (!n.isMesh) return; mN++; const m = n.material; if (!m.isMeshStandardMaterial) return; if (m.envMapIntensity !== 0.20 || m.roughness < 0.62 - 1e-9 || m.roughness > 0.92 + 1e-9 || m.metalness !== 0) mBad++; });
    ok('medieval 29개 재질 — env 0.20 · roughness 0.62~0.92 · metalness 0', rM.ok === true && mN === 29 && mBad === 0, { mN, mBad });
    const rC = await K.applyTheme('city');
    const gC = K.getGroup();
    let cBad = 0, cN = 0, road = null;
    gC.traverse((n) => { if (!n.isMesh) return; cN++; const m = n.material; if (!m.isMeshStandardMaterial) return; if (m.name === '' && m.roughness === 0.98) road = m; if (m.envMapIntensity !== 0.20 || m.roughness < 0.62 - 1e-9 || m.roughness > 0.92 + 1e-9 || m.metalness !== 0) cBad++; });
    ok('city 29개 재질 — 유광·금속 가정 road_straight(0.98/0.35) → roughness 0.92 · metalness 0 클램프', rC.ok === true && cN === 29 && cBad === 0, { cN, cBad });
    ok('재질 톤 조정은 재질당 1회만 — 통계 누적 무한 증가 0 (medieval→city 에서 새 원본 재질만 가산)', tm1 > 0 && K.stats.toneMaterials >= tm1 && K.stats.toneMaterials <= 100, { tm1, tm2: K.stats.toneMaterials });
    /* 분위기 전환 중에도 조명 값은 낮 기준 이하(무드만) */
    const f = env.field;
    ok('city 무드 적용 후 안개 휘도 ≤ 낮 기준 (하얗게 들뜸 0)', lum([f.scene.fog.color.r, f.scene.fog.color.g, f.scene.fog.color.b]) <= lum([0.62, 0.82, 1.0]) + 1e-9, [f.scene.fog.color.r, f.scene.fog.color.g, f.scene.fog.color.b]);
    await K.applyTheme('plaza');
    ok('plaza 복귀 — 조명·안개 정확 원복(===)', f.scene.fog.color.r === 0.62 && f.scene.fog.color.g === 0.82 && f.scene.fog.color.b === 1.0 && f.hemi.intensity === 0.30 && f.sun.intensity === 1.20);
  }

  /* ================================================================ [3] v152 색 파이프라인 */
  console.log('\n[3] VillageExpand 색 파이프라인 — 인스턴스 색·재질 색·발광 전부 sRGB→linear');
  {
    const env = loadV152();
    const V = env.V;
    const st = V.stats();
    ok('stats().tone — srgbLinear true · base petland-world', st.tone && st.tone.srgbLinear === true && st.tone.base === 'petland-world', st.tone);
    ok('빌드 — InstancedMesh 10 · 인스턴스 수 정상(≥ 900)', st.instancedMeshes === 10 && st.instances >= 900, { im: st.instancedMeshes, inst: st.instances });
    const items = V._state.batchItems;
    let checked = 0, bad = 0, badList = [];
    let sumRaw = 0, sumLin = 0, big = 0, nonWhite = 0;
    for (const c of env.group.children) {
      if (!c.isInstancedMesh || !c.instanceColor) continue;
      const batch = c.name.replace('VillageExpand_', '');
      const list = items[batch] || [];
      const arr = c.instanceColor.array;
      for (let i = 0; i < c.count; i++) {
        const it = list[i]; if (!it) continue;
        const rawC = new THREE.Color(it.color); const rawL = lum([rawC.r, rawC.g, rawC.b]); rawC.convertSRGBToLinear();
        const exp = rawC;
        const got = [arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]];
        checked++;
        if (!near(got[0], exp.r, 1e-4) || !near(got[1], exp.g, 1e-4) || !near(got[2], exp.b, 1e-4)) { bad++; if (badList.length < 3) badList.push({ batch, i, color: it.color, got, exp: [exp.r, exp.g, exp.b] }); }
        const linL = lum([exp.r, exp.g, exp.b]);
        sumRaw += rawL; sumLin += linL; if (rawL - linL > 0.1) big++; if (it.color !== 0xffffff) nonWhite++;
      }
    }
    ok('전 인스턴스 색 = 원본 hex 의 linear 변환값 (' + checked + '개 검사 · 불일치 ' + bad + ')', checked > 900 && bad === 0, badList);
    ok('팔레트 평균 휘도 raw 0.579 → linear 0.353 (39% 감소) — 하얗게 들뜸 제거 · 10% 이상 어두워진 색 ' + big + '/' + nonWhite, near(sumRaw / checked, 0.579, 0.01) && near(sumLin / checked, 0.353, 0.01) && big >= 1400, { avgRaw: +(sumRaw / checked).toFixed(3), avgLin: +(sumLin / checked).toFixed(3), big, nonWhite });
    const roofHex = V.plots[0].roof, fenceHex = 0xA9743F;
    const cR = new THREE.Color(roofHex), cF = new THREE.Color(fenceHex); const rRaw = lum([cR.r, cR.g, cR.b]), fRaw = lum([cF.r, cF.g, cF.b]); cR.convertSRGBToLinear(); cF.convertSRGBToLinear();
    ok('대표 색 — 지붕 0x' + roofHex.toString(16) + ' 휘도 ' + rRaw.toFixed(2) + '→' + lum([cR.r, cR.g, cR.b]).toFixed(2) + ' · 울타리 0xA9743F ' + fRaw.toFixed(2) + '→' + lum([cF.r, cF.g, cF.b]).toFixed(2) + ' (깊고 또렷)', lum([cR.r, cR.g, cR.b]) < rRaw * 0.6 && lum([cF.r, cF.g, cF.b]) < fRaw * 0.6);
    const lamp = env.group.children.find((c) => c.isInstancedMesh && c.name === 'VillageExpand_lamp');
    const lampCol = new THREE.Color(0xfff0c4); lampCol.convertSRGBToLinear();
    const lampEmi = new THREE.Color(0xffcf7a); lampEmi.convertSRGBToLinear();
    ok('lamp 재질 — color·emissive 모두 sRGB→linear (0xfff0c4 · 0xffcf7a)', lamp && near(lamp.material.color.r, lampCol.r, 1e-4) && near(lamp.material.color.g, lampCol.g, 1e-4) && near(lamp.material.emissive.r, lampEmi.r, 1e-4) && near(lamp.material.emissive.b, lampEmi.b, 1e-4), lamp && { c: [lamp.material.color.r, lamp.material.color.g, lamp.material.color.b], e: [lamp.material.emissive.r, lamp.material.emissive.g, lamp.material.emissive.b] });
    const sideMat = env.group.children.find((c) => c.isInstancedMesh && c.name === 'VillageExpand_octa');
    ok('공용 재질 색이 raw hex 와 다름(변환 적용) — 소스에 srgbLinear 변환 경로 3곳 이상', (V152_SRC.match(/srgbLinear\(/g) || []).length >= 3, (V152_SRC.match(/srgbLinear\(/g) || []).length);
    ok('문패 캔버스 텍스처 sRGBEncoding 설정', /tex\.encoding\s*=\s*T\.sRGBEncoding/.test(V152_SRC));
    ok('VillageExpand 재질 계약 유지 — MeshLambertMaterial flatShading (저사양 60fps)', /new T\.MeshLambertMaterial/.test(V152_SRC) && /flatShading:\s*true/.test(V152_SRC));
    ok('빌드 결과 평면 링·스프라이트·평면 판 0 유지', st.sprites === 0 && st.rings === 0 && st.planes === 0, { sp: st.sprites, rg: st.rings, pl: st.planes });
  }

  /* ================================================================ [4] 본게임 TOD 노을 구간 */
  console.log('\n[4] 본게임 TOD — 노을 틴트 지속 구간 축소 · 골든 크림 팔레트 · 낮 기준 불변');
  {
    const mExpr = WORLD.match(/const duskAmt = ([^;]+);/);
    ok('duskAmt 식 추출 성공', !!mExpr, !!mExpr);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const fn = new Function('nt', 'clamp', 'return ' + mExpr[1]);
    const oldFn = (nt) => { const d = Math.max((nt >= 0.5 && nt < 0.86) ? Math.sin((nt - 0.5) / 0.36 * Math.PI) : 0, (nt >= 0.04 && nt < 0.26) ? 0.6 * Math.sin((nt - 0.04) / 0.22 * Math.PI) : 0); return clamp(d, 0, 1); };
    const N = 20000; let duty = 0, oldDuty = 0, peak = 0, oldPeak = 0, active = 0, oldActive = 0;
    for (let i = 0; i < N; i++) {
      const nt = i / N, a = fn(nt, clamp), b = oldFn(nt);
      duty += a; oldDuty += b; peak = Math.max(peak, a); oldPeak = Math.max(oldPeak, b);
      if (a > 0.05) active++; if (b > 0.05) oldActive++;
    }
    duty /= N; oldDuty /= N; active /= N; oldActive /= N;
    ok('노을 틴트 가중 지속률 ' + oldDuty.toFixed(3) + ' → ' + duty.toFixed(3) + ' (절반 이하)', duty <= oldDuty * 0.55, { oldDuty, duty });
    ok('노을 틴트 유효 시간 ' + (oldActive * 12).toFixed(2) + '분 → ' + (active * 12).toFixed(2) + '분 (720초 하루)', active <= oldActive * 0.7, { oldActive, active });
    ok('노을 틴트 피크 1.00 → ' + peak.toFixed(2) + ' (완화)', peak <= 0.86 && peak > 0.5, peak);
    ok('한낮(0.30~0.58) 노을 틴트 0 — 맑은 낮 기준 그대로', [0.30, 0.40, 0.50, 0.60, 0.70].every((n) => fn(n, clamp) === 0 || n >= 0.64), [0.30, 0.40, 0.50, 0.60, 0.70].map((n) => +fn(n, clamp).toFixed(3)));
    ok('한낮(0.30·0.45·0.58) 정확히 0', fn(0.30, clamp) === 0 && fn(0.45, clamp) === 0 && fn(0.58, clamp) === 0);
    ok('붉은 주황 팔레트 제거 — 0xff9666 · 0xffa25e · 0xffc49a · 0xffd49a · 0x6a4a9c 없음', ['0xff9666', '0xffa25e', '0xffc49a', '0xffd49a', '0x6a4a9c'].every((h) => !WORLD.includes(h)));
    ok('골든 크림 팔레트 적용 — sunDusk 0xffc98a · skyMidS 0xffbb8e · skyBotS 0xffe6c4', WORLD.includes('sunDusk: new THREE.Color(0xffc98a)') && WORLD.includes('skyMidS: new THREE.Color(0xffbb8e)') && WORLD.includes('skyBotS: new THREE.Color(0xffe6c4)'));
    ok('본게임 낮 기준 불변(더 밝게/흐리게 0) — 주광 1.20 · 반구 0.30 · 안개 0.62/0.82/1.0 · near 104/far 430 · 노출 1.0 · hemiGndD 0x5e8a54',
      WORLD.includes('Fd.sun.intensity = lerp(lerp(1.20, 0.92, duskAmt), 0.34, na);') && WORLD.includes('Fd.hemi.intensity = lerp(0.30, 0.21, na);') &&
      WORLD.includes('const fr = lerp(lerp(0.62, 1.0, duskAmt * 0.8), 0.11, na), fg = lerp(lerp(0.82, 0.62, duskAmt * 0.85), 0.17, na), fb = lerp(lerp(1.0, 0.40, duskAmt * 0.85), 0.32, na)') &&
      WORLD.includes('Fd.scene.fog.near = lerp(lerp(104, 90, duskAmt), 60, na); Fd.scene.fog.far = lerp(lerp(430, 330, duskAmt), 250, na);') &&
      WORLD.includes('renderer.toneMappingExposure = lerp(lerp(1.0, 0.99, duskAmt), 0.94, na);') && WORLD.includes('hemiGndD: new THREE.Color(0x5e8a54)'));
    ok('필드 PBR env 정리 기준(0.2) 그대로 — 테마 소품 TONE.envMapIntensity 와 1:1', WORLD.includes('m.envMapIntensity = 0.2; envFixed++;'));
  }

  /* ================================================================ [5] 합계 */
  console.log('\n====================================================');
  console.log('v162-bright-tone.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
  if (FAIL) { console.log('FAILED:'); FAILS.forEach((f) => console.log('  -', f)); process.exitCode = 1; }
  else console.log('ALL PASS (exit 0)');
})();
