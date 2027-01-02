/* 🏛️ v181 병렬 4 — 44695 고대 유적 풍성화·안개 제거 · #qtChip(모카) 접기/펼치기 · 상단 지역 알약 여백
   실행: node tests/v181-ruins-chip.test.js   (Node + THREE(lib) + jsdom · Chromium/스샷 0 · 결정적)

   [0] 문법 · 파일 · CSS 가드 (blur 0 · text-stroke 0 · backdrop-filter none · 중괄호 균형)
   [1] 고대 유적 — 뿌연 안개 완화: FogExp2 0.0062 → 0.0024 (≤ 절반) · 거리별 안개율 32%→5.6% / 79%→20.6%
   [2] 고대 유적 — 밀도·랜드마크 강화: 인스턴스 298 → 690(550~700) · 드로우콜 22(≤24) · 저사양 60% 캡
   [3] aFade 길이 = 인스턴스 수 · 버텍스 컬러 누락 0 (#44601 흰 줄기 재발 방지) · 인스턴스 컬러 일치
   [4] #qtChip 접기/펼치기(jsdom): 펼침 카드 → [접기] 토글(stopPropagation) → is-collapsed(v183 44721 알약 pill · height 34px · border-radius 999px · 아이콘+0/1 골드 숫자)
       1탭 → 펼침 · 펼침 본문 탭 → 드로어 · localStorage['ppw_qt_collapsed_v181'] 유지 · 유니코드 화살표 0
   [5] 상단 지역 알약(고대 유적 · 1일차) 우측 여백 — font 11.5px · padding 4px · toggle 26px · 간격 모델 3px → ≥ 23px
*/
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
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 500))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 500)); }
}
function section(t) { console.log('\n' + t); }

const RUINS_MOD = 'js/petland-v174-zones-ruins.js';
const QT_MOD = 'js/petland-v173-quest-tame.js';
const QT_CSS = 'style-v173-quest-tame.css';
const RSRC = read(RUINS_MOD);
const QSRC = read(QT_MOD);
const QCSS = read(QT_CSS);
const QCSS_NC = QCSS.replace(/\/\*[\s\S]*?\*\//g, '');
const RCODE = RSRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const ARROWS = /[▸▶►›→⌄⌃]/;

/* ================================================================ [0] 문법 · 파일 · CSS 가드 */
section('[0] 문법 · 파일 · CSS 가드');
{
  let syn = true, err = '';
  for (const f of [RUINS_MOD, QT_MOD, 'tests/v181-ruins-chip.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 유적 모듈 · 퀘스트 모듈 · 이 테스트', syn, err);
  const cssFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.css'));
  ok('루트 CSS 37장 유지(신규 CSS 0 — style-v173-quest-tame.css 확장만 · v181 slots 신규 1장 포함)', cssFiles.length === 37, cssFiles.length);
  ok('style-v173-quest-tame.css — blur( 0 · text-stroke 0 · backdrop-filter 전부 none · 중괄호 균형',
    !/blur\(/i.test(QCSS_NC) && !/text-stroke/.test(QCSS_NC) && (QCSS_NC.match(/backdrop-filter\s*:\s*[^;]+/g) || []).every((v) => /none\s*!important|none\s*;/.test(v)) &&
    (QCSS.match(/{/g) || []).length === (QCSS.match(/}/g) || []).length);
  ok('유적 모듈 — 2D Sprite 0 · RingGeometry 0 · 외부 요청 0 · FogExp2 유지', !/SpriteMaterial|new\s+THREE\.Sprite\s*\(/.test(RCODE) && !/RingGeometry/.test(RCODE) && !/https?:\/\//.test(RCODE) && /FogExp2/.test(RCODE));
  ok('새 CSS 블록(v181 6~7)에 유니코드 화살표/삼각형 0 (▸▶►›→⌄⌃)', (() => {
    const i6 = QCSS.indexOf('6) v181(44695)');
    const tail = i6 >= 0 ? QCSS.slice(i6) : '';
    return tail.length > 800 && !ARROWS.test(tail);
  })());
}

/* ================================================================ 공용: 유적 모듈 런타임 (THREE 실제) */
function makeRuinsEnv(opts) {
  opts = opts || {};
  const scene = new THREE.Scene();
  const village = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial()); village.name = 'villageHouse'; scene.add(village);
  const sun = new THREE.DirectionalLight(0xfff4dc, 1.2); const hemi = new THREE.HemisphereLight(0xd8ecff, 0x5e8a54, 0.3); const amb = new THREE.AmbientLight(0xfff6e8, 0.02);
  scene.add(sun); scene.add(hemi); scene.add(amb);
  const heroG = new THREE.Group(); heroG.name = 'hero'; scene.add(heroG);
  const fog0 = new THREE.Fog(0x9ed1ff, 104, 430); scene.fog = fog0;
  const cam = new THREE.PerspectiveCamera(62, 1, 0.5, 560); cam.position.set(3, 6, 15);
  const W = {
    field: {
      scene, player: { x: 3, z: 6, y: 0, facing: 1.2, vx: 0, vz: 0, vy: 0, speed: 0, jumping: false },
      sun, hemi, amb, cam, hero: { group: heroG }, party: [], wild: [], POND: { x: -30, z: 24, r: 6.2 }, solids: [],
      camYaw: 0.3, camPitch: 0.46, camDist: 12, camTouched: 0, boothLayer: { style: { display: '' } }, t: 0
    },
    renderer: { toneMappingExposure: 1.0 },
    wildV93: { pool: [] },
    updateField: function (dt) { return 'orig'; },
    canWalk: function () { return true; }, pushOutSolid: function (x, z) { return [x, z]; },
    findContext: function () { return null; }, resetFieldCameraAndBasis: function () { return true; },
    drawMinimap: function () {}, wildUiPaused: function () { return false; }, fastTravel: function () { return { via: 'village' }; }
  };
  if (opts.quality) W.quality = opts.quality;
  const D = {
    W, app: { mode: 'field' }, game: { time: 0.4, daily: { day: 1 } },
    UI: { toast: function () {}, icon: function () { return ''; }, refreshHud: function () {}, updateContextLabel: function () {}, updateLabels: function () {}, _poiEls: [], _wildEls: [], arcade: { zoneInfo: function () { return { text: '들판 · 1일차' }; }, openWorldMap: function () {}, closeWorldMap: function () {} } }
  };
  const listeners = [];
  const sb = {
    window: null, CPL: D, THREE, console, Math, JSON, Object, Array, String, Number, isFinite, isNaN, Date, RegExp, parseInt, parseFloat,
    setTimeout: function () { return 0; }, clearTimeout: function () {}, setInterval: function () { return 0; }, clearInterval: function () {}
  };
  sb.window = sb;
  sb.addEventListener = function (type, fn) { listeners.push({ type, fn }); };
  sb.dispatchEvent = function () { return true; };
  sb.CustomEvent = function (t, o) { this.type = t; this.detail = o && o.detail; };
  sb.document = null;
  vm.createContext(sb);
  /* v173 구역 레지스트리 대체 스텁 — ruins 레지스트리 항목 + 래핑 대상 함수만 제공 */
  const zone = { id: 'ruins', ko: '고대 유적', en: 'Ancient Ruins', r: 220, lv: [8, 12], status: 'planned', playable: false };
  D.Zones = {
    getZone: function (id) { return id === 'ruins' ? zone : { id: id, ko: id, playable: false }; },
    enterZone: function () { return { ok: false }; }, leaveZone: function () { return { ok: false }; },
    currentZone: function () { return null; }, portalInfo: function () { return null; }, isActive: function () { return false; },
    heightAt: function () { return 0; }, state: function () { return { enters: 0 }; }, zoneRoomKey: function (id) { return 'cpl-v1/zone/' + id; }
  };
  vm.runInContext(RSRC, sb, { filename: RUINS_MOD });
  return { sb, D, W, R: D.ZonesRuins, scene, village, sun, hemi, amb, heroG, fog0, zone, listeners };
}

/* ================================================================ [1] 안개 완화 */
section('[1] 고대 유적 — 뿌연 황혼 안개 대폭 완화 (FogExp2 0.0062 → 0.0024)');
const E1 = makeRuinsEnv();
{
  const R = E1.R, P0 = R.RUINS_PALETTE;
  ok('팔레트 — fogDensity 0.0024 (구 0.0062 의 39% ≤ 절반) · fog 색 0xe8b978 · 하늘/태양/노출 유지', P0.fogDensity === 0.0024 && P0.fogDensity <= 0.0062 / 2 && P0.fog === 0xe8b978 && P0.skyTop === 0x3a2350 && P0.skyMid === 0xc97a3a && P0.skyBot === 0xffd9a0 && P0.sunInt === 1.25 && P0.exposure === 1.02);
  const enter = R.enterRuins({ silent: true });
  ok('진입 — FogExp2 유지 · density 0.0024 · color 0xe8b978 · 마을 Fog 객체 교체', enter.ok === true && E1.scene.fog instanceof THREE.FogExp2 && E1.scene.fog.density === 0.0024 && E1.scene.fog.color.getHex() === 0xe8b978 && E1.scene.fog !== E1.fog0);
  const fogAt = (d, dens) => 1 - Math.exp(-Math.pow(dens * d, 2));
  const o100 = fogAt(100, 0.0062), n100 = fogAt(100, 0.0024), o200 = fogAt(200, 0.0062), n200 = fogAt(200, 0.0024);
  ok('거리별 안개율 — 100m ' + (o100 * 100).toFixed(1) + '% → ' + (n100 * 100).toFixed(1) + '% · 200m ' + (o200 * 100).toFixed(1) + '% → ' + (n200 * 100).toFixed(1) + '% (근·중거리 쨍함)',
    n100 < 0.08 && n200 < 0.25 && n100 < o100 / 4 && n200 < o200 / 3);
  const dust = (() => { let m = null; E1.scene.traverse((o) => { if (o.isInstancedMesh && o.name === 'v174r_dust') m = o; }); return m; })();
  ok('먼지 입자 — opacity 0.58(구 0.74) 로 뿌연 베일 추가 완화 · 160 유지 · 따뜻한 모래색', !!dust && dust.count === 160 && dust.material.opacity <= 0.6 && dust.material.color.getHex() === 0xffe0a8);
  ok('이탈 시 마을 안개 원복 — scene.fog === 원본 Fog', R.leaveRuins({ silent: true }).ok === true && E1.scene.fog === E1.fog0);
}

/* ================================================================ [2] 밀도 · 랜드마크 · 드로우콜 */
section('[2] 고대 유적 — 밀도/랜드마크 강화 (인스턴스 298 → 690 · 드로우콜 22 ≤ 24)');
const E2 = makeRuinsEnv();
{
  const R = E2.R;
  const N = R.RUINS.NOMINAL;
  ok('NOMINAL 상향 — pillars 108 · rubble 100 · arches 18 · runes 36 · drums 64 · obelisks 12 · rocks 52 · tiles 48 · shrubs 54 · glow 30 · dust 160',
    N.pillars === 108 && N.rubble === 100 && N.arches === 18 && N.runes === 36 && N.drums === 64 && N.obelisks === 12 && N.rocks === 52 && N.tiles === 48 && N.shrubs === 54 && N.glow === 30 && N.dust === 160);
  const PL = R.planRuins({ low: false }), C = PL.counts;
  const sum = C.pillars + C.rubble + C.arches + C.runes + C.dust + C.drums + C.obelisks + C.rocks + C.tiles + C.shrubs + C.glow + 8;
  ok('planRuins 인스턴스 합계 = 690 (298 → 690 · 550~700 밴드) · 결정적(두 번 동일)',
    sum === 690 && sum >= 550 && sum <= 700 && JSON.stringify(R.planRuins({ low: false }).counts) === JSON.stringify(C), { sum, C });
  /* 무너진 신전 열주 — 광장 둘레 20 + 외곽 방사형 클러스터 */
  const ringCol = PL.pillars.filter((t) => Math.abs(Math.hypot(t.x, t.z) - 43) < 0.8).length;
  const clCenters = []; for (let cl = 0; cl < 6; cl++) { const a = cl / 6 * Math.PI * 2 + 0.62, r = 78 + (cl % 3) * 26; clCenters.push({ x: Math.cos(a) * r, z: Math.sin(a) * r }); }
  const clPillars = PL.pillars.filter((t) => clCenters.some((c) => Math.hypot(t.x - c.x, t.z - c.z) < 12)).length;
  ok('무너진 신전 열주 — 광장 둘레 43m 링 20기 + 외곽 방사형 클러스터 6곳 ' + clPillars + '기(≥ 24) · 온전/부러진 혼재',
    C.colonnade === 20 && ringCol === 20 && clPillars >= 24 && PL.pillars.some((t) => t.h > 4.6) && PL.pillars.some((t) => t.h < 3.8), { ringCol, clPillars });
  /* 아치 — 광장 둘레 8 + 외곽 10 */
  const archRing = PL.arches.filter((t) => Math.abs(Math.hypot(t.x, t.z) - 52) < 0.6).length;
  const archOuter = PL.arches.filter((t) => Math.hypot(t.x, t.z) >= 78).length;
  ok('고대 아치 18기 — 광장 둘레 52m 링 8기 + 외곽 방사형 10기 · 전부 r<213', archRing === 8 && archOuter === 10 && PL.arches.length === 18, { archRing, archOuter });
  /* 오벨리스크 12기 — 대로 양쪽 6 + 외곽 6 */
  const obAve = PL.obelisks.filter((t) => Math.abs(Math.abs(t.x) - 8.6) < 0.1 && (Math.abs(Math.abs(t.z) - 40.5) < 0.1 || Math.abs(Math.abs(t.z) - 46.5) < 0.1)).length;
  const obOuter = PL.obelisks.filter((t) => Math.hypot(t.x, t.z) >= 90).length;
  ok('오벨리스크 12기 — 신전 대로 양쪽 6기(|x|=8.6, z=±40.5/46.5) + 외곽 8방향 랜드마크 6기(≥ 90m)', PL.obelisks.length === 12 && obAve === 6 && obOuter === 6, { obAve, obOuter });
  /* 계단식 돌바닥 타일 — 포탈 → 신전 대로(21) + 던전 대로(27) */
  const tMain = PL.tiles.filter((t) => t.z >= 40 && t.z <= 50), tDun = PL.tiles.filter((t) => t.z <= -40 && t.z >= -54);
  const tCols = new Set(PL.tiles.map((t) => t.x)).size;
  ok('계단식 돌바닥 타일 48장 — 마을 포탈→신전 대로 21장(z 40.5~49.5) · 던전 대로 27장(z -40.5~-52.5) · 3열(x -4.3/0/4.3) · 1.5m 간격 · y=ruinsHeightAt',
    PL.tiles.length === 48 && tMain.length === 21 && tDun.length === 27 && tCols === 3 && tMain.every((t) => Math.abs(t.y - R.ruinsHeightAt(t.x, t.z)) < 0.011) && tDun.every((t) => Math.abs(t.y - R.ruinsHeightAt(t.x, t.z)) < 0.011) && Math.abs(tMain[0].z - 40.5) < 1e-6 && Math.abs(tMain[tMain.length - 1].z - 49.5) < 1e-6, { main: tMain.length, dun: tDun.length, cols: tCols });
  /* 기둥 마디·바위·관목 */
  ok('쓰러진 기둥 마디(드럼) 64 · 이끼/사암 바위 군락 52 · 마른 관목/사막 풀 54 — 전부 통로·포탈·광장 계단 밖 유효 좌표',
    PL.drums.length === 64 && PL.rocks.length === 52 && PL.shrubs.length === 54 &&
    PL.drums.every((t) => Math.hypot(t.x, t.z) > 39) && PL.rocks.every((t) => Math.hypot(t.x, t.z) > 39) && PL.shrubs.every((t) => Math.hypot(t.x, t.z) > 39 && Math.hypot(t.x - 0, t.z - 52.5) > 9) &&
    PL.shrubs.every((t) => !(Math.abs(t.x) < 6.5 && t.z > 30 && t.z < 62) && !(Math.abs(t.x) < 6.5 && t.z < -40 && t.z > -64)));
  /* 룬 포인트 30 — 광장 8 + 오벨리스크 6 + 석비 16 */
  const glowPlaza = PL.glow.filter((g) => Math.abs(Math.hypot(g.x, g.z) - 24.2) < 0.2).length;
  ok('빛나는 룬 포인트 30개 — 광장 룬 링 8(y 1.38) + 오벨리스크 꼭대기 6 + 석비 꼭대기 16 · 시안/골드 교차(col 0/1)', PL.glow.length === 30 && glowPlaza === 8 && PL.glow.filter((g) => g.y > 5).length >= 6 && PL.glow.some((g) => g.col === 0) && PL.glow.some((g) => g.col === 1));
  /* 빌드 */
  const enter = R.enterRuins({ silent: true });
  const st = enter.stats;
  ok('빌드 스탯 — 드로우콜 22(≤24) · InstancedMesh 12콜 · 직접 메시 10콜 · 인스턴스 690 · 삼각형 < 60000 · 그림자 캐스터 ≥ 3',
    enter.ok === true && st.drawCalls === 22 && st.drawCalls <= 24 && st.instancedMeshes === 12 && st.instances === 690 && st.triangles > 8000 && st.triangles < 60000 && st.shadowCasters >= 3, { dc: st.drawCalls, im: st.instancedMeshes, inst: st.instances, tri: st.triangles, sh: st.shadowCasters });
  const names = st.perMesh && Object.keys(st.perMesh);
  ok('perMesh 12항목 — pillars·rubble·arches·runes·dust·mobs + drums·obelisks·rocks·tiles·shrubs·glow',
    names && ['pillars', 'rubble', 'arches', 'runes', 'dust', 'mobs', 'drums', 'obelisks', 'rocks', 'tiles', 'shrubs', 'glow'].every((k) => st.perMesh[k] > 0) && st.perMesh.glow === 30);
  const meshes = []; E2.scene.traverse((o) => { if (o.isInstancedMesh && /^v174r_|^v174ruins_mobs$/.test(o.name || '')) meshes.push(o); });
  const byName = {}; for (const m of meshes) byName[m.name] = m;
  ok('신규 InstancedMesh 6종 실재 — drums 64 · obelisks 12 · rocks 52 · tiles 48 · shrubs 54 · glow 30',
    !!byName.v174r_drums && byName.v174r_drums.count === 64 && !!byName.v174r_obelisks && byName.v174r_obelisks.count === 12 &&
    !!byName.v174r_rocks && byName.v174r_rocks.count === 52 && !!byName.v174r_tiles && byName.v174r_tiles.count === 48 &&
    !!byName.v174r_shrubs && byName.v174r_shrubs.count === 54 && !!byName.v174r_glow && byName.v174r_glow.count === 30, Object.keys(byName));
  /* 글로우 시안/골드 인스턴스 컬러 */
  const gl = byName.v174r_glow; let cyan = 0, gold = 0;
  if (gl && gl.instanceColor) for (let i = 0; i < gl.count; i++) { const r = gl.instanceColor.getX(i), g = gl.instanceColor.getY(i), b = gl.instanceColor.getZ(i); if (b > r && b > g * 0.8) cyan++; else if (r > b * 1.5) gold++; }
  ok('룬 글로우 — MeshBasicMaterial(발광 · fog off · transparent) · 인스턴스 컬러 시안 ' + cyan + ' / 골드 ' + gold + ' (둘 다 ≥ 8)',
    !!gl && gl.material.isMeshBasicMaterial && gl.material.transparent === true && gl.material.fog === false && cyan >= 8 && gold >= 8);
  ok('타일은 지면 위에 얹힘 — 바운딩 y 최소 ≥ 0 · 최대 ≤ 0.45(계단 높이) · 스케일 1 유지', (() => {
    const tl = byName.v174r_tiles; if (!tl) return false;
    tl.geometry.computeBoundingBox(); const bb = tl.geometry.boundingBox;
    return bb.min.y >= -0.001 && bb.max.y <= 0.45;
  })());
  R.leaveRuins({ silent: true });
  /* 저사양 */
  const E3 = makeRuinsEnv({ quality: 'low' });
  const r3 = E3.R.enterRuins({ silent: true });
  ok('저사양(low) — 드로우콜 22 유지 · 인스턴스 690 → 409(60% 캡) · 먼지 96 · 몹 5 · 신규 항목도 감소',
    r3.ok === true && r3.stats.drawCalls === 22 && r3.stats.instances < 690 && r3.stats.instances > 250 && r3.stats.counts.dust === 96 && r3.stats.counts.mobs === 5 &&
    r3.stats.counts.pillars < 108 && r3.stats.counts.drums < 64 && r3.stats.counts.tiles < 48 && r3.stats.counts.glow < 30, r3.stats && { inst: r3.stats.instances, c: r3.stats.counts });
}

/* ================================================================ [3] aFade · 버텍스 컬러 */
section('[3] aFade 길이 = 인스턴스 수 · 버텍스 컬러 누락 0 (#44601 흰 줄기 재발 방지)');
const E3b = makeRuinsEnv();
{
  E3b.R.enterRuins({ silent: true });
  const insts = []; E3b.scene.traverse((o) => { if (o.isInstancedMesh && /^v174r_|^v174ruins_mobs$/.test(o.name || '')) insts.push(o); });
  const bad = [];
  let vertexColored = 0, withFade = 0;
  for (const m of insts) {
    const g = m.geometry;
    if (g.attributes.aFade) { withFade++; if (g.attributes.aFade.count !== m.count) bad.push(m.name + ':aFade ' + g.attributes.aFade.count + '≠' + m.count); }
    if (m.material.vertexColors === true) {
      vertexColored++;
      if (!g.attributes.color) bad.push(m.name + ':color 없음');
      else if (g.attributes.color.count !== g.attributes.position.count) bad.push(m.name + ':color count');
    }
    if (!m.instanceColor) { if (m.name !== 'v174r_dust') bad.push(m.name + ':instanceColor 없음'); }
    else if (m.instanceColor.count !== m.count) bad.push(m.name + ':instanceColor count');
  }
  ok('InstancedMesh 12개 전수 — aFade 가 있으면 길이 = count · vertexColors 재질은 color 속성 길이 = position 길이 · 인스턴스 컬러 개수 일치(먼지 1종은 단색 재질이라 제외) — 문제 0',
    insts.length === 12 && bad.length === 0 && vertexColored === 10, { n: insts.length, vertexColored, withFade, bad });
  /* 흰 줄기(#44601) 재발 방지: vertexColors 재질의 color 속성이 전부 흰색(1,1,1)인 메시 0 */
  const white = [];
  for (const m of insts) {
    if (m.material.vertexColors !== true) continue;
    const c = m.geometry.attributes.color; if (!c) { white.push(m.name + ':color없음'); continue; }
    let lo = 9, hi = -9;
    for (let i = 0; i < c.count; i += Math.max(1, Math.floor(c.count / 400))) { lo = Math.min(lo, c.getX(i), c.getY(i), c.getZ(i)); hi = Math.max(hi, c.getX(i), c.getY(i), c.getZ(i)); }
    if (hi - lo < 0.05) white.push(m.name);
  }
  ok('#44601 흰 줄기 재발 0 — vertexColors 를 쓰는 모든 인스턴스(기둥·잔해·아치·석비·드럼·오벨리스크·바위·타일·관목·몹)가 단색 흰색이 아님(색 편차 ≥ 0.05) · 전 메시 색 편차 ' + white.length + '건', white.length === 0);
  ok('신규 6종 + 기존 잔해(rubble) 도 vertexColors 재질 + 버텍스 컬러 보유 — drums/obelisks/rocks/tiles/shrubs/rubble 는 stoneMat(vertexColors), glow 는 MeshBasic+instanceColor · rubble 은 v181 에서 color 속성 누락 구제',
    ['v174r_drums', 'v174r_obelisks', 'v174r_rocks', 'v174r_tiles', 'v174r_shrubs', 'v174r_rubble'].every((nm) => { const m = insts.find((x) => x.name === nm); return m && m.material.vertexColors === true && m.geometry.attributes.color && m.geometry.attributes.color.count === m.geometry.attributes.position.count; }) &&
    (() => { const m = insts.find((x) => x.name === 'v174r_glow'); return m && m.material.vertexColors !== true && m.instanceColor && m.instanceColor.count === m.count; })());
  ok('유적 모듈은 aFade 셰이더 훅을 쓰지 않음(정적 버텍스 컬러 InstancedMesh) — aFade 잔재 0 · 길이 불일치 원인 자체 없음', !/aFade/.test(RCODE) || withFade === 0);
  E3b.R.leaveRuins({ silent: true });
}

/* ================================================================ [4] #qtChip 접기/펼치기 (jsdom) */
section('[4] #qtChip 접기/펼치기 (jsdom) — 토글 · localStorage · stopPropagation · 초슬림 48×36');
function mkQtDom(preCollapse) {
  const dom = new JSDOM('<!doctype html><html><head><meta name="color-scheme" content="light only"></head><body class="mode-field">' +
    '<div id="hud"><div id="hudTL"><button id="chatBtn"></button><button id="codexChip"></button></div><div id="hudTR"></div>' +
    '<button id="flMini" class="v152-fl-chip"></button><div id="heroHud"></div><div id="actionCluster"></div><div id="joyBase"></div><div id="toastLayer"></div></div></body></html>',
    { url: 'https://example.test/', pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  Object.defineProperty(win, 'innerWidth', { value: 390, configurable: true });
  Object.defineProperty(win, 'innerHeight', { value: 844, configurable: true });
  if (preCollapse != null) { try { win.localStorage.setItem('ppw_qt_collapsed_v181', preCollapse); } catch (e) {} }
  const mkRect = (el, l, t, w, h) => { if (el) el.getBoundingClientRect = () => ({ x: l, y: t, left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }); };
  mkRect(doc.getElementById('hudTL'), 8, 26, 240, 180); mkRect(doc.getElementById('chatBtn'), 16, 154, 34, 34); mkRect(doc.getElementById('codexChip'), 58, 154, 34, 34);
  mkRect(doc.getElementById('hudTR'), 290, 26, 92, 108); mkRect(doc.getElementById('flMini'), 294, 214, 84, 28);
  mkRect(doc.getElementById('actionCluster'), 150, 700, 230, 120); mkRect(doc.getElementById('joyBase'), 20, 720, 120, 120);
  const g = { coins: 100, snacks: 5, treats: 1, evoGold: 0, tamed: 0, hero: { lvl: 1, xp: 0, gearLv: 1 }, arcade: { tickets: 0 }, shop: { tickets: 0 }, dishes: { golden: 0, spicy: 0, moon: 0 }, captured: [], nextUid: 1, questTame: undefined };
  const events = [];
  const D = {
    game: g, app: { mode: 'field' },
    save() { return true; }, addHeroXp(n) { g.hero.xp += n; return { lvl: g.hero.lvl, xp: g.hero.xp, ups: 0 }; },
    grantPet(k) { const e = { uid: g.nextUid++, key: k, lvl: 1, xp: 0, aura: 'none' }; g.captured.push(e); return e; },
    codexCount() { return 0; }, v96DefaultShop() { return { tickets: 0, gems: 0 }; },
    UI: { toast(t) { events.push('toast:' + t); }, refreshHud() {} },
    SfxJuice: { upgrade() { events.push('sfx:upgrade'); }, eggHatch() { events.push('sfx:eggHatch'); }, uiClick() { events.push('sfx:uiClick'); }, uiTab() { events.push('sfx:uiTab'); } }
  };
  const W = { field: { player: { x: 3, z: 6 }, cam: { projectionMatrix: {} } }, wildV93: { pool: [] }, heroGearUp(n) { g.hero.gearLv += n; return { gearLv: g.hero.gearLv }; } };
  D.W = W; D.defaultGame = function () { return { hero: { lvl: 1, xp: 0, gearLv: 1 } }; };
  win.CPL = D; win.SfxJuice = D.SfxJuice;
  let loadErr = null; try { win.eval(QSRC); } catch (e) { loadErr = e; }
  const Q = D.QuestTame;
  if (Q && typeof Q.boot === 'function') { try { Q.boot(); } catch (e) { loadErr = loadErr || e; } }
  return { dom, win, doc, D, Q, loadErr, events, g };
}
let QD = null;
{
  QD = mkQtDom(null);
  const { win, doc, Q, loadErr, D } = QD;
  ok('jsdom 로드 · boot — #qtChip 생성 · 기본은 펼침 상태(is-collapsed 없음) · data-qt-collapsed=0 · aria-expanded=true',
    !loadErr && !!Q && !!doc.getElementById('qtChip') && /v173-qt-chip/.test(doc.getElementById('qtChip').className) && !doc.getElementById('qtChip').classList.contains('is-collapsed') &&
    doc.getElementById('qtChip').getAttribute('data-qt-collapsed') === '0' && doc.getElementById('qtChip').getAttribute('aria-expanded') === 'true' && Q.isCollapsed() === false, loadErr && String(loadErr));
  const chip = doc.getElementById('qtChip');
  const h = chip.innerHTML;
  ok('펼침 카드 마크업 그대로 — 아이콘 + 목표 + 진행도 0/1 + Lv.2 해금 + 접기 토글(.v173-qt-fold[data-qt-fold] · i.v173-qt-fold-ico · role=button)',
    /v173-qt-ico/.test(h) && /모카 · 마을 상인 인사/.test(h) && /v173-qt-prog">0\/1</.test(h) && /v173-qt-unlock">Lv\.2 해금</.test(h) &&
    /class="v173-qt-fold" data-qt-fold="1" role="button" tabindex="0"/.test(h) && /v173-qt-fold-ico/.test(h));
  ok('토글 마크업에 유니코드 삼각형/화살표 0 (▸▶►›→⌄⌃) — CSS 보더 꺾쇠(i.v173-qt-fold-ico)만', !ARROWS.test(QD.Q && (() => { const m = /function foldToggleHTML\(\)\s*\{[\s\S]*?\n\}/.exec(QSRC); return m ? m[0] : ''; })()) && !ARROWS.test(h));
  /* 펼침 본문 탭 → 기존처럼 드로어 */
  chip.click();
  const opened = Q.isDrawerOpen() === true && doc.body.classList.contains('v173-qt-open');
  Q.closeDrawer();
  ok('펼침 상태에서 본문 탭 → 기존처럼 #qtDrawer 오픈(body.v173-qt-open) · 닫기 정상', opened && !Q.isDrawerOpen() && !doc.body.classList.contains('v173-qt-open'));
  /* 접기 토글 — stopPropagation + 드로어 오작동 0 */
  const fold = doc.querySelector('#qtChip [data-qt-fold]');
  let winClicks = 0; const winSpy = () => { winClicks++; }; win.addEventListener('click', winSpy);
  let stopped = 0;
  const ev = new win.MouseEvent('click', { bubbles: true, cancelable: true });
  const origStop = ev.stopPropagation.bind(ev); ev.stopPropagation = function () { stopped++; return origStop(); };
  fold.dispatchEvent(ev);
  win.removeEventListener('click', winSpy);
  ok('접기 토글 탭 — stopPropagation 호출(' + stopped + ') · window 버블 차단(' + winClicks + ') · 드로어 안 열림 · is-collapsed · data-qt-collapsed=1 · aria-expanded=false',
    stopped >= 1 && winClicks === 0 && Q.isDrawerOpen() === false && chip.classList.contains('is-collapsed') && chip.getAttribute('data-qt-collapsed') === '1' && chip.getAttribute('aria-expanded') === 'false' && Q.isCollapsed() === true,
    { stopped, winClicks, open: Q.isDrawerOpen(), cls: chip.className });
  ok('localStorage 유지 — ppw_qt_collapsed_v181 = "1" · Q.state().collapsed = true', win.localStorage.getItem('ppw_qt_collapsed_v181') === '1' && Q.state().collapsed === true && Q.COLLAPSE_KEY === 'ppw_qt_collapsed_v181');
  ok('접힘 상태 = 아이콘 + 0/1 골드 숫자만 (CSS .is-collapsed 가 .v173-qt-txt · .v173-qt-unlock · .v173-qt-fold 를 display none · .v173-qt-prog 는 골드 글씨)',
    /\.v173-qt-chip\.is-collapsed \.v173-qt-txt,[\s\S]*?\.v173-qt-chip\.is-collapsed \.v173-qt-unlock,[\s\S]*?\.v173-qt-chip\.is-collapsed \.v173-qt-fold \{ display: none !important; \}/.test(QCSS_NC) &&
    /\.v173-qt-chip\.is-collapsed \.v173-qt-prog \{[^}]*color: var\(--v173-qt-gold\) !important/.test(QCSS_NC));
  /* 접힘 상태에서 1탭 → 펼침 (드로어 아님) */
  chip.click();
  ok('접힘에서 칩 1탭 → 펼침(드로어 안 열림) · is-collapsed 제거 · data-qt-collapsed=0 · localStorage "0"',
    Q.isCollapsed() === false && !chip.classList.contains('is-collapsed') && chip.getAttribute('data-qt-collapsed') === '0' && Q.isDrawerOpen() === false && win.localStorage.getItem('ppw_qt_collapsed_v181') === '0' && Q.state().collapsed === false);
  /* 다시 펼침 → 본문 탭 드로어 */
  chip.click(); const reOpened = Q.isDrawerOpen() === true; Q.closeDrawer();
  ok('펼침 복귀 후 본문 탭 → 드로어 다시 정상 오픈', reOpened && !Q.isDrawerOpen());
  /* 키보드 Enter on fold */
  const fold2 = doc.querySelector('#qtChip [data-qt-fold]');
  const kev = new win.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
  let kStopped = 0; const kOrig = kev.stopPropagation.bind(kev); kev.stopPropagation = function () { kStopped++; return kOrig(); };
  fold2.dispatchEvent(kev);
  ok('접기 토글 키보드 Enter — stopPropagation(' + kStopped + ') 로 접힘 토글', Q.isCollapsed() === true && kStopped >= 1 && chip.classList.contains('is-collapsed'));
  /* API */
  Q.setCollapsed(false);
  const c1 = Q.isCollapsed();
  Q.toggleCollapsed();
  const c2 = Q.isCollapsed();
  Q.toggleCollapsed();
  const c3 = Q.isCollapsed();
  ok('공개 API — setCollapsed(false) → toggleCollapsed() → toggleCollapsed() 왕복 · D.QuestTame.V173QuestTame 노출', c1 === false && c2 === true && c3 === false && D.V173QuestTame === Q && typeof Q.setCollapsed === 'function' && typeof Q.applyCollapsed === 'function');
  try { Q.stop(); win.close(); } catch (e) {}

  /* CSS 규격 — v183(44721) 접힘 알약(pill): 가로 auto·최대 84px · 높이 34px · border-radius 999px · padding 4px 12px 4px 7px */
  const foldRule = (QCSS_NC.match(/html body #hud #qtChip\.v173-qt-chip \.v173-qt-fold \{[\s\S]*?\n\}/) || [''])[0];
  const foldIco = (QCSS_NC.match(/html body #hud #qtChip\.v173-qt-chip \.v173-qt-fold-ico \{[\s\S]*?\n\}/) || [''])[0];
  const colRule = (QCSS_NC.match(/html body #hud #qtChip\.v173-qt-chip\.is-collapsed \{[\s\S]*?\n\}/) || [''])[0];
  const colW = +( (/(?:^|\s)max-width:\s*var\(--v173-qt-fold-w,\s*(\d+)px\)/.exec(colRule) || [])[1] || 0 );
  const colH = +( (/(?:^|\s)height:\s*var\(--v173-qt-fold-h,\s*(\d+)px\)/.exec(colRule) || [])[1] || 0 );
  ok('CSS 접힘 칩(v183 알약) — width auto · max-width/height = var(--v173-qt-fold-w/h, ' + colW + '/' + colH + 'px) · JS COLLAPSE_W ' + Q.COLLAPSE_W + ' ≤ 96px · COLLAPSE_H ' + Q.COLLAPSE_H + ' = 34px · border-radius 999px · padding 4px 12px 4px 7px',
    colW >= 64 && colW <= 96 && colH === 34 && Q.COLLAPSE_W === colW && Q.COLLAPSE_H === colH && /width:\s*auto !important/.test(colRule) && /min-height:\s*var\(--v173-qt-fold-h, \d+px\) !important/.test(colRule) && /max-height:\s*var\(--v173-qt-fold-h, \d+px\) !important/.test(colRule) && /border-radius:\s*999px !important/.test(colRule) && /padding:\s*4px 12px 4px 7px !important/.test(colRule) && /column-gap:\s*5px !important/.test(colRule) && /flex-wrap:\s*nowrap !important/.test(colRule));
  ok('CSS 접기 토글 — 18×18 · CSS 보더 꺾쇠(border-left + border-top + rotate(45deg)) · 인라인 SVG 0 · border-radius: 50% 0',
    /width:\s*18px !important; height:\s*18px !important/.test(foldRule) && /border-left:\s*2px solid var\(--v173-qt-gold\) !important/.test(foldIco) && /border-top:\s*2px solid var\(--v173-qt-gold\) !important/.test(foldIco) && /transform:\s*rotate\(45deg\)/.test(foldIco) && !/<svg/i.test(QCSS) && !/border-radius:\s*50%/.test(QCSS_NC));
  ok('CSS — 접힘 숫자 .v173-qt-prog 11.5px/900 골드 글씨(별도 박스 0 · 대비 ≥ 7:1) · 접힘 시 .v173-qt-txt 최대폭 해제 않고 숨김', (() => {
    const pr = QCSS_NC.slice(QCSS_NC.indexOf('.v173-qt-chip.is-collapsed .v173-qt-prog'));
    const body = pr.slice(pr.indexOf('{') + 1, pr.indexOf('}'));
    const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const L1 = lum([0xFF, 0xE2, 0x7A]), L2 = lum([16, 24, 38]);
    return /font-size:\s*11\.5px !important/.test(body) && /font-weight:\s*900 !important/.test(body) && /white-space:\s*nowrap !important/.test(body) && /background-color:\s*transparent !important/.test(body) && /box-shadow:\s*none !important/.test(body) && (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05) >= 7;
  })());

  /* 새로고침 유지 — 저장된 "1" 로 시작하면 처음부터 접힘 */
  const QD2 = mkQtDom('1');
  const chip2 = QD2.doc.getElementById('qtChip');
  ok('저장값 "1" 로 재시작 — 첫 렌더부터 is-collapsed · data-qt-collapsed=1 · aria-expanded=false · isCollapsed true', QD2.Q.isCollapsed() === true && chip2.classList.contains('is-collapsed') && chip2.getAttribute('data-qt-collapsed') === '1' && chip2.getAttribute('aria-expanded') === 'false');
  chip2.click();
  ok('접힘으로 시작 → 칩 1탭으로 펼침 · localStorage "0" 저장 · 드로어는 안 열림', QD2.Q.isCollapsed() === false && QD2.Q.isDrawerOpen() === false && QD2.win.localStorage.getItem('ppw_qt_collapsed_v181') === '0');
  try { QD2.Q.stop(); QD2.win.close(); } catch (e) {}
  /* setCollapsed(persist:false) */
  const QD3 = mkQtDom('0');
  QD3.Q.setCollapsed(true, { persist: false });
  ok('setCollapsed(true, {persist:false}) — 화면은 접힘, 저장값은 그대로 "0"', QD3.Q.isCollapsed() === true && QD3.win.localStorage.getItem('ppw_qt_collapsed_v181') === '0');
  try { QD3.Q.stop(); QD3.win.close(); } catch (e) {}
}

/* ================================================================ [5] 상단 지역 알약 우측 여백 */
section('[5] 상단 지역 알약(고대 유적 · 1일차) 우측 여백 — 우측 버튼과 ≥ 6px');
{
  const MK = '@media (orientation: portrait), (min-height: 561px) {';
  const mi = QCSS_NC.lastIndexOf(MK);
  const blkNC = mi >= 0 ? QCSS_NC.slice(mi) : '';
  const SEL = 'html body:is(.mode-field,.mode-dungeon).chips-collapsed:not(.hud-edit):not(#v181ra):not(#v181rb):not(#v181rc) #hud#hud #hudTL#hudTL .v9-tl-col > .v9-chiprow';
  const ruleOf = (selPart) => { const m = new RegExp(selPart.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{[\\s\\S]*?\\n  \\}').exec(blkNC); return m ? m[0] : ''; };
  const chipRule = ruleOf('#zoneChip#zoneChip');
  const txRule = ruleOf('#zoneChip#zoneChip #zoneChipTx#zoneChipTx');
  const tgRule = ruleOf('#chipsToggle#chipsToggle');
  const rowRule = ruleOf('.v9-tl-col > .v9-chiprow');
  ok('v181 블록 존재 — @media (orientation: portrait), (min-height: 561px) 안 · field/dungeon chips-collapsed 한정(가로 컴팩트 무접촉) · 4규칙 모두 같은 셀렉터 접두어',
    mi >= 0 && blkNC.indexOf(SEL + ' {') >= 0 && blkNC.indexOf(SEL + ' #zoneChip#zoneChip {') >= 0 && blkNC.indexOf(SEL + ' #zoneChip#zoneChip #zoneChipTx#zoneChipTx {') >= 0 &&
    blkNC.indexOf(SEL + ' #chipsToggle#chipsToggle {') >= 0 && chipRule.length > 100 && rowRule.length > 60);
  ok('지역 알약 #zoneChip — font-size 11.5px · padding 0 4px · gap 5px · letter-spacing 0 · max-width calc(100vw - 252px)',
    /font-size:\s*11\.5px !important/.test(chipRule) && /padding:\s*0 4px !important/.test(chipRule) && /gap:\s*5px !important/.test(chipRule) && /letter-spacing:\s*0 !important/.test(chipRule) && /max-width:\s*calc\(100vw - 252px\) !important/.test(chipRule));
  ok('#zoneChipTx — font-size 11.5px · 줄바꿈 없음 + 넘치면 말줄임(아주 좁은 화면 안전망) · max-width 100%',
    /font-size:\s*11\.5px !important/.test(txRule) && /white-space:\s*nowrap !important/.test(txRule) && /overflow:\s*hidden !important/.test(txRule) && /text-overflow:\s*ellipsis !important/.test(txRule) && /max-width:\s*100% !important/.test(txRule));
  ok('꺾쇠 #chipsToggle — 26×26(flex 0 0 26px) 로 축소 · 칩 줄 .v9-chiprow gap 4px · max-width calc(100vw - 204px) · padding-right 0',
    /flex:\s*0 0 26px !important; width:\s*26px !important; height:\s*26px !important/.test(tgRule) && /gap:\s*4px !important/.test(rowRule) && /max-width:\s*calc\(100vw - 204px\) !important/.test(rowRule) && /padding-right:\s*0 !important/.test(rowRule));
  /* 간격 모델 — 44695 실기기 스샷(945px 폭 ÷ 약 2.54 = vw 372) 픽셀 실측 기반 */
  const vw = 372;
  const textBefore = 86.1;                 /* 13px 일 때 문구 "고대 유적 · 1일차" 실측 폭 */
  const capsuleBefore = 8 + 8 + 8 + 6 + textBefore;   /* pad 8+8 + 다이아 8 + gap 6 + 글씨 */
  const rowBefore = capsuleBefore + 5 + 30;           /* + 칩줄 gap 5 + 꺾쇠 30 */
  const rowLeft = 122;                                /* tl-col 좌측(미니맵 우측) 실측 */
  const hudTRLeft = 272.5;                            /* 아케이드 원형 버튼 좌측 실측 */
  const gapBefore = +(hudTRLeft - (rowLeft + rowBefore)).toFixed(1);
  const textAfter = textBefore * 11.5 / 13;
  const capsuleAfter = 4 + 4 + 8 + 5 + textAfter;
  const rowAfter = capsuleAfter + 4 + 26;
  const gapAfter = +(hudTRLeft - (rowLeft + rowAfter)).toFixed(1);
  ok('간격 모델 — 44695: 줄 폭 ' + rowBefore.toFixed(1) + 'px → ' + rowAfter.toFixed(1) + 'px (' + (rowBefore - rowAfter).toFixed(1) + 'px 절감) · 우측 버튼 간격 ' + gapBefore + 'px → ' + gapAfter + 'px (≥ 6px, ' + (gapAfter >= 6) + ')',
    gapBefore < 6 && rowBefore - rowAfter >= 20 && gapAfter >= 6);
  ok('좁은 화면 잘림 0 — 360·372·390px 모두 max-width 캡(' + [360, 372, 390].map((v) => (v - 252)).join('/') + ') ≥ 필요 캡슐 폭 ' + capsuleAfter.toFixed(1) + 'px · 칩 줄 캡(' + [360, 372, 390].map((v) => (v - 204)).join('/') + ') ≥ ' + rowAfter.toFixed(1) + 'px',
    [360, 372, 390].every((v) => (v - 252) >= capsuleAfter && (v - 204) >= rowAfter));
  ok('여백 규칙에 blur·text-stroke·저대비 없음 — blur( 0 · text-stroke 0 · 색은 상속(크림 #F8EFD9 유지)', !/blur\(/i.test(blkNC) && !/text-stroke/.test(blkNC) && !/(^|[;{\s])color\s*:/.test(blkNC));
  ok('기존 v167 규칙은 그대로(15px·13px 규칙 보존) — v181 은 뒤 로드 + 높은 특이도(:not(#v181ra..))로만 덮는다', /font-size:\s*15px !important/.test(read('style-bundle-v167-171.css')) && /:not\(#v181ra\):not\(#v181rb\):not\(#v181rc\)/.test(blkNC) && QCSS.indexOf('7) v181(44695)') > QCSS.indexOf('@media (orientation: landscape)'));
}

/* ================================================================ 결과 */
console.log('\n==================================================');
console.log('v181-ruins-chip.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED: ' + FAILS.join(' | ')); process.exitCode = 1; }
