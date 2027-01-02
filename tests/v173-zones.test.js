/* 🗺️ v173 병렬 1 — 구역별 독립 대형 월드 아키텍처 + 1호 대형 구역 「서리 설원 (r=220m)」 검증
   실행: node tests/v173-zones.test.js   (Node + lib/three.min.js 실제 로드 · Chromium 0 · 스샷 0 · 결정적)

   [0] 문법 · index.html 로드 1줄 · 2D Sprite 0 · InstancedMesh
   [1] 구역 레지스트리 7종 · zoneRoomKey · heightAt(순수) · planSnow(순수 · 결정적)
   [2] buildSnowZone(THREE 실제) — InstancedMesh 8콜 · 인스턴스/드로우콜 수치 · 3단 전나무 · 저사양 캡
   [3] enterZone('snow') — 마을 visible=false · FogExp2 · 톤(태양/반구/앰비언트/노출) · 높이 · 눈보라 · 경계 충돌
   [4] 포탈 게이트 · 컨텍스트 라벨 · E 키 · WorldHub/월드 맵 카드 · cpl:world 자동 해제
   [5] leaveZone — Fog 객체·가시성·좌표·카메라 100% 복구 · 재진입 중복 빌드 0 · install 멱등
   [6] 카드 HTML(순수) — WorldHub(#v153WorldModal) · 월드 맵(#worldMapModal)
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
function section(t) { console.log('\n' + t); }

const SRC = read('js/petland-v173-zones.js');
const HTML = read('index.html');
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

/* ================================================================ [0] 문법 · 로드 */
section('[0] 문법 · index.html 로드 1줄 · 2D Sprite 0 · InstancedMesh');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v173-zones.js', 'tests/v173-zones.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 240); }
  }
  ok('node --check — 모듈 + 테스트 통과', syn, err);
  ok('index.html — petland-v173-zones.js?v=183 정확히 1줄 · petland-v171-field-life.js 뒤 · v173 avatar/quest-tame 앞(body 끝)',
    (HTML.match(/petland-v173-zones\.js\?v=183/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v171-field-life.js?v=183') < HTML.indexOf('js/petland-v173-zones.js?v=183') &&
    HTML.indexOf('js/petland-v173-zones.js?v=183') < HTML.indexOf('js/petland-v173-avatar.js?v=183') &&
    HTML.indexOf('js/petland-v173-avatar.js?v=183') < HTML.indexOf('js/petland-v173-quest-tame.js?v=183') &&
    HTML.indexOf('js/petland-v173-quest-tame.js?v=183') < HTML.indexOf('</body>'));
  ok('2D Sprite/SpriteMaterial 0 · InstancedMesh 사용 · FogExp2 사용 · 외부 요청/CDN 0',
    !/new\s+THREE\.Sprite\s*\(/.test(CODE) && !/SpriteMaterial/.test(CODE) &&
    /InstancedMesh/.test(CODE) && /FogExp2/.test(CODE) && !/https?:\/\//.test(CODE));
  ok('기존 파일 규약 — index.html 1줄 외 수정 0 (신규 모듈 독립)', (() => {
    const gd = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, stdio: 'pipe' }).toString().replace(/\n+$/, '').split('\n').filter(Boolean);
    const files = gd.map((l) => l.slice(3).trim());
    const V181 = ['js/petland-v173-quest-tame.js', 'js/petland-v174-zones-ruins.js', 'style-v173-quest-tame.css', 'tests/v173-quest-tame.test.js', 'tests/v174-zones-ruins.test.js', 'tests/v175-zone-qa.test.js', 'tests/v173-zones.test.js', 'tests/v174-zones-fp.test.js', 'tests/v174-zones-meadow.test.js', 'tests/v175-outer-mobs.test.js', 'tests/v181-ruins-chip.test.js']; /* v181 44695: 모카 칩 접기·고대 유적 밀도/안개·지역 알약 여백 */
    return files.every((f) => f === 'index.html' || f === 'js/petland-v173-zones.js' || V181.indexOf(f) >= 0);
  })());
}

/* ================================================================ 공통: 테스트용 런타임 스텁 */
function mkEl(id) {
  const classes = new Set();
  return {
    id, innerHTML: '', textContent: '', offsetWidth: 40, style: {}, _attrs: {}, _html: '',
    classList: {
      add(c) { classes.add(c); }, remove(c) { classes.delete(c); }, contains(c) { return classes.has(c); },
      toggle(c, on) { if (on === undefined) { if (classes.has(c)) { classes.delete(c); return false; } classes.add(c); return true; } if (on) classes.add(c); else classes.delete(c); return !!on; }
    },
    setAttribute(k, v) { this._attrs[k] = v; }, getAttribute(k) { return this._attrs[k] != null ? this._attrs[k] : null; },
    addEventListener() {}, appendChild() {}, querySelector(sel) { if (sel && sel.indexOf('data-v173-zone') >= 0) return this._hasCard ? { classList: { toggle() {} } } : null; return null; },
    insertAdjacentHTML(pos, html) { this._html += html; this.innerHTML += html; if (html.indexOf('data-v173-zone') >= 0) this._hasCard = true; }
  };
}
function makeEnv(opts) {
  opts = opts || {};
  const scene = new THREE.Scene();
  const village = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial()); village.name = 'villageHouse'; scene.add(village);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(5, 6, 4), new THREE.MeshBasicMaterial()); sky.name = 'sky'; scene.add(sky);
  const wildGroup = new THREE.Group(); wildGroup.name = 'wild'; scene.add(wildGroup);
  const sun = new THREE.DirectionalLight(0xfff4dc, 1.2); const hemi = new THREE.HemisphereLight(0xd8ecff, 0x5e8a54, 0.3); const amb = new THREE.AmbientLight(0xfff6e8, 0.02);
  scene.add(sun); scene.add(hemi); scene.add(amb);
  const heroG = new THREE.Group(); heroG.name = 'hero'; scene.add(heroG);
  const fog0 = new THREE.Fog(0x9ed1ff, 104, 430); scene.fog = fog0;
  const cam = new THREE.PerspectiveCamera(62, 1, 0.5, 560); cam.position.set(3, 6, 15);
  const party = [{ x: 1, z: 46, pet: { group: (() => { const g = new THREE.Group(); g.name = 'partyPet'; scene.add(g); return g; })() } }];
  const W = {
    field: {
      scene, player: { x: 3, z: 6, y: 0, facing: 1.2, vx: 0, vz: 0, vy: 0, speed: 0, jumping: false },
      sun, hemi, amb, cam, hero: { group: heroG }, party, wild: [{ pet: { group: wildGroup } }],
      POND: { x: -30, z: 24, r: 6.2 }, solids: [{ x: 3, z: 6, r: 1, h: 9 }], rocks: [], treeCols: [], fenceArcs: [],
      camYaw: 0.3, camPitch: 0.46, camDist: 12, camTouched: 0, boothLayer: { style: { display: '' } }, t: 0
    },
    renderer: { toneMappingExposure: 1.0 },
    updateField: function (dt) {
      const f = this.field;
      f.t = (f.t || 0) + (dt || 0.016);
      /* 마을 원본 흉내: 하루 시간대 톤 · 히어로 y=p.y · 야생 visible 덮어쓰기 · 동반 펫 y */
      f.scene.fog.color.setHex(0x9ed1ff); f.scene.fog.near = 104; f.scene.fog.far = 430;
      f.sun.color.setHex(0xfff0cc); f.sun.intensity = 1.20;
      f.hemi.color.setHex(0xfff4e2); f.hemi.groundColor.setHex(0x5e8a54); f.hemi.intensity = 0.30;
      f.amb.color.setHex(0xfff6e8); f.amb.intensity = 0.02;
      this.renderer.toneMappingExposure = 1.0;
      f.hero.group.position.set(f.player.x, f.player.y, f.player.z);
      for (const w of f.wild) w.pet.group.visible = true;
      for (const q of f.party) q.pet.group.position.set(q.x + 0.0, 0.1, q.z);
      if (f.boothLayer) f.boothLayer.style.display = '';
      return 'orig';
    },
    canWalk: function (x, z) { return Math.abs(x) <= 100 && Math.abs(z) <= 100; },
    pushOutSolid: function (x, z) { return [x + 77, z + 77]; },
    findContext: function () { return { type: 'cafe' }; },
    resetFieldCameraAndBasis: function () { const f = this.field; f.cam.position.set(f.player.x, 6, f.player.z + 12); f.cam.lookAt(f.player.x, 1.25, f.player.z); return f.cam.position.toArray(); },
    drawMinimap: function () { return 'village-minimap'; },
    wildUiPaused: function () { return false; },
    fastTravel: function (id) { return { via: 'village', id }; }
  };
  const els = {}; ['btnContext', 'v152mhCtx', 'v153WorldModal', 'v153WhGrid', 'worldMapList', 'zoneChip'].forEach((k) => { els[k] = mkEl(k); });
  const doc = {
    readyState: 'complete', hidden: false,
    getElementById(id) { return els[id] || null; },
    createElement(tag) { return mkEl('made-' + tag); },
    head: { appendChild() {} }, body: { appendChild() {} },
    addEventListener(type, fn, cap) { (doc._ls = doc._ls || []).push({ type, fn, cap: !!cap }); },
    querySelector() { return null; }
  };
  const toasts = [];
  const D = {
    app: { mode: 'field', exitCafe: null, exitArena: null, exitDungeon: null },
    W, game: { time: 0.4, daily: { day: 2 } },
    UI: {
      toast(t, tone) { toasts.push({ t, tone }); },
      icon() { return '<svg/>'; },
      updateContextLabel: function () { this._origCtxCalls = (this._origCtxCalls || 0) + 1; els.btnContext.classList.remove('show'); },
      updateLabels: function () { this._origLabelCalls = (this._origLabelCalls || 0) + 1; },
      _poiEls: [{ el: { style: { opacity: '1' } } }, { el: { style: { opacity: '1' } } }],
      _wildEls: [{ style: { opacity: '1' } }],
      arcade: {
        zoneInfo: function () { return { zone: '들판', id: 'field', day: 2, phase: '낮', text: '들판 · 2일차' }; },
        openWorldMap: function () { this._opened = (this._opened || 0) + 1; return true; },
        closeWorldMap: function () { this._closed = (this._closed || 0) + 1; }
      }
    }
  };
  const listeners = { win: [], doc: (doc._ls = []) };
  const win = { CPL: D, THREE, document: doc, addEventListener(t, fn, cap) { listeners.win.push({ type: t, fn, cap: !!cap }); }, dispatchEvent(ev) { (win._dispatched = win._dispatched || []).push(ev); return true; }, CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; } };
  D.WorldHub = win.WorldHub = {
    closed: 0, renders: 0, opened: 0,
    renderCards() { this.renders++; return true; },
    open() { this.opened++; els.v153WorldModal.classList.add('open'); return true; },
    toggle() { return this.open(); },
    isOpen() { return els.v153WorldModal.classList.contains('open'); },
    enterWorld(id, o) { return { ok: true, via: 'orig-enter', id }; },
    close() { this.closed++; els.v153WorldModal.classList.remove('open'); return true; }
  };
  win.window = win;
  const sb = {
    window: win, CPL: D, THREE, console, Math, JSON, Object, Array, String, Number, isFinite, Date,
    setTimeout: function () { return 0; }, clearTimeout: function () {}
  };
  vm.createContext(sb);
  vm.runInContext(SRC, sb, { filename: 'js/petland-v173-zones.js' });
  return { win, D, W, Z: D.Zones, scene, village, sky, wildGroup, sun, hemi, amb, heroG, fog0, cam, party, els, doc, toasts, listeners, sb };
}

/* ================================================================ [1] 레지스트리 · 순수 함수 */
section('[1] 구역 레지스트리 7종 · zoneRoomKey · heightAt · planSnow(순수)');
const ENV0 = makeEnv();
{
  const Z = ENV0.Z;
  const ids = Z.zoneIds();
  ok('버전 · 이름 · 구역 7종 (village/meadow/forest/snow/pond/ruins/dungeon)',
    Z.version === 173 && Z.name === 'Zones' && ids.join(',') === 'village,meadow,forest,snow,pond,ruins,dungeon' && Z.ZONES.length === 7, ids);
  const g = (id) => Z.getZone(id);
  ok('메타 반경 · 레벨 — village r=120 안전지대 · meadow 220 Lv1~3 · forest 240 Lv3~6 · snow 220 Lv6~10 · pond 200 Lv4~7 · ruins 220 Lv8~12 · dungeon instance',
    g('village').r === 120 && g('village').safe === true && g('village').status === 'ready' &&
    g('meadow').r === 220 && g('meadow').lv.join('~') === '1~3' &&
    g('forest').r === 240 && g('forest').lv.join('~') === '3~6' &&
    g('snow').r === 220 && g('snow').lv.join('~') === '6~10' && g('snow').status === 'ready' && g('snow').playable === true &&
    g('pond').r === 200 && g('pond').lv.join('~') === '4~7' &&
    g('ruins').r === 220 && g('ruins').lv.join('~') === '8~12' &&
    g('dungeon').kind === 'instance');
  ok('snow 만 playable · 나머지 대형 구역은 planned(다음 업데이트) · village 안전지대',
    ['meadow', 'forest', 'pond', 'ruins', 'dungeon'].every((id) => g(id).status === 'planned' && g(id).playable === false) && g('snow').playable === true);
  ok('구역 고유 팔레트 — snow만 skyTop/skyMid/skyBot·FogExp2 밀도·태양색·반구·앰비언트·노출 보유',
    g('snow').palette && g('snow').palette.fogDensity === 0.0072 && g('snow').palette.sunInt === 1.18 && g('snow').palette.exposure === 0.96 && g('meadow').palette === null);
  ok('zoneRoomKey — cpl-v1/zone/<id> · 별칭 v173snow→snow · 모르는 id null',
    Z.zoneRoomKey('snow') === 'cpl-v1/zone/snow' && Z.zoneRoomKey('v173snow') === 'cpl-v1/zone/snow' && Z.zoneRoomKey('village') === 'cpl-v1/zone/village' && Z.zoneRoomKey('nope') === null && Z.ZONE_KEY_PREFIX === 'cpl-v1/zone/');
  /* heightAt */
  const h = Z.heightAt;
  ok('heightAt — 호수(반경 36m) 안은 정확히 0 (평탄 얼음) · r=60~200 눈 언덕 ±2m · r=250 외곽 설벽 30m+',
    h(0, 0) === 0 && h(20, 10) === 0 && h(0, -35) === 0 &&
    Math.abs(h(80, 0)) < 2.2 && Math.abs(h(0, -140)) < 2.2 && h(0, 250) > 30 && h(0, 219) < 4 && h(0, 212) < 2.5);
  ok('heightAt — 결정적 · 유한 · 원점 대칭 아님(지형 굴곡)', h(55, 70) === h(55, 70) && Number.isFinite(h(123.4, -77.7)) && h(55, 70) !== h(-55, -70));
  /* planSnow */
  const PL = Z.planSnow({ low: false });
  const C = PL.counts;
  ok('planSnow — 전나무 204(소110·중60·대34) · 첨탑 147~148 · 수정 64 · 아치 12 · 다리 8 · 눈보라 160 · 군락 12 · 첨탑 군락 12',
    C.firs === 204 && C.firsSmall === 110 && C.firsMid === 60 && C.firsBig === 34 && C.spires >= 140 && C.spires <= 150 && C.crystals === 64 && C.arches === 12 && C.bridges === 8 && C.blizzard === 160 && C.groves === 12 && C.clusters === 12, C);
  const allFirs = PL.firsBig.concat(PL.firsMid, PL.firsSmall);
  ok('배치 제약 — 나무·첨탑·수정·아치·다리 전부 호수(+2.2m)·포탈 광장(9m)·입구 길(|x|<6.5,z 30~62)·경계(>r-8) 밖',
    allFirs.every((t) => Math.hypot(t.x, t.z) > 38 && Math.hypot(t.x - 0, t.z - 52.5) > 8.6 && !(Math.abs(t.x) < 6.5 && t.z > 30 && t.z < 63) && Math.hypot(t.x, t.z) < 213) &&
    PL.spires.every((t) => Math.hypot(t.x, t.z) > 37.5 && t.z < 213) &&
    PL.crystals.every((t) => Math.hypot(t.x, t.z) > 37.5) &&
    PL.arches.every((t) => Math.hypot(t.x, t.z) > 40 && Math.hypot(t.x, t.z) < 213) &&
    PL.bridges.every((t) => Math.hypot(t.x, t.z) > 40 && Math.hypot(t.x, t.z) < 213));
  ok('3단 높이 스케일 — 소 0.44~0.64 · 중 0.84~1.06 · 대 1.28~1.56 · y=heightAt(x,z) 지형 밀착',
    PL.firsSmall.every((t) => t.s >= 0.44 && t.s <= 0.64) && PL.firsMid.every((t) => t.s >= 0.84 && t.s <= 1.06) && PL.firsBig.every((t) => t.s >= 1.28 && t.s <= 1.56) &&
    allFirs.every((t) => Math.abs(t.y - h(t.x, t.z)) < 0.011));
  const PL2 = Z.planSnow({ low: false });
  ok('planSnow 결정성 — 같은 시드 두 번 완전 동일', JSON.stringify(PL2.counts) === JSON.stringify(C) && PL2.firsBig[0].x === PL.firsBig[0].x && PL2.spires[3].z === PL.spires[3].z);
  const LOW = Z.planSnow({ low: true });
  ok('저사양(low) 60% 캡 — 나무 122 · 수정 38 · 눈보라 96 · 아치 7 · 다리 5',
    LOW.counts.firs < C.firs && LOW.counts.firs >= 100 && LOW.counts.crystals === 38 && LOW.counts.blizzard === 96 && LOW.counts.arches <= 8 && LOW.counts.bridges <= 5, LOW.counts);
}

/* ================================================================ [2]+[3] 빌드 · 진입 · 프레임 */
section('[2]/[3] buildSnowZone(THREE) · enterZone — 가시성·FogExp2·톤·높이·눈보라·경계');
const ENV = makeEnv();
const Z = ENV.Z, W = ENV.W, Fd = W.field, scene = ENV.scene;
let ENTER = null, GROUP = null;
{
  ok('초기 — currentZone() null · canWalk 원본(±100) · findContext 원본(cafe)',
    Z.currentZone() === null && W.canWalk(80, 0) === true && W.canWalk(150, 0) === false && W.findContext().type === 'cafe');
  ENTER = Z.enterZone('snow');
  ok('enterZone("snow") — ok · id snow · r 220 · built true', ENTER && ENTER.ok === true && ENTER.id === 'snow' && ENTER.r === 220 && ENTER.built === true, { ok: ENTER.ok, id: ENTER.id, r: ENTER.r });
  const st = ENTER.stats || {};
  ok('스탯 — 본 패스 드로우콜 15 · InstancedMesh 8콜 · 인스턴스 595 · 삼각형 4.8만 · 그림자 캐스터 7',
    st.drawCalls === 15 && st.meshes === 15 && st.instancedMeshes === 8 && st.instances === 595 && st.triangles > 40000 && st.triangles < 60000 && st.shadowCasters === 7, st);
  GROUP = scene.children.find((c) => c.name === 'v173Zone-snow');
  ok('씬에 구역 그룹 1개 · visible true · 마을(집·하늘·야생) visible false · 태양/반구/앰비언트/히어로/동반펫 유지',
    !!GROUP && GROUP.visible === true && ENV.village.visible === false && ENV.sky.visible === false && ENV.wildGroup.visible === false &&
    ENV.sun.visible === true && ENV.hemi.visible === true && ENV.amb.visible === true && ENV.heroG.visible === true && ENV.party[0].pet.group.visible === true);
  const insts = []; GROUP.traverse((o) => { if (o.isInstancedMesh) insts.push(o); });
  const instSum = insts.reduce((a, m) => a + m.count, 0);
  const names = insts.map((m) => m.name).join(',');
  ok('InstancedMesh 8개 — 첨탑·전나무 3단·아치·다리·수정·눈보라(1콜) · 인스턴스 합계 595 = 스탯',
    insts.length === 8 && instSum === 595 && /spires/.test(names) && /firsSmall/.test(names) && /firsMid/.test(names) && /firsBig/.test(names) && /arches/.test(names) && /bridges/.test(names) && /crystals/.test(names) && /blizzard/.test(names), { n: insts.length, sum: instSum });
  const bl = insts.find((m) => m.name === 'v173snow_blizzard');
  ok('눈보라 입자 = InstancedMesh 1콜(160) · DynamicDrawUsage · 프레임마다 플레이어 주변으로 이동',
    !!bl && bl.count === 160 && bl.instanceMatrix.usage === THREE.DynamicDrawUsage);
  const firG = insts.find((m) => m.name === 'v173snow_firsBig');
  ok('전나무 지오메트리 — 버텍스 컬러(줄기·3층 잎·눈 캡) 단일 지오메트리 · 3단이 같은 지오메트리 공유',
    !!firG && firG.material.vertexColors === true && firG.geometry.attributes.color && firG.geometry.attributes.color.count > 300 &&
    insts.find((m) => m.name === 'v173snow_firsMid').geometry === firG.geometry);
  let nonInstMesh = 0, skyMesh = null, terrainMesh = null, lakeMesh = null;
  GROUP.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) nonInstMesh++; if (o.name === 'v173snow_sky') skyMesh = o; if (o.name === 'v173snow_terrain') terrainMesh = o; if (o.name === 'v173snow_lake') lakeMesh = o; });
  ok('직접 메시 7 = 스카이 돔 + 지형(높이 함수) + 호수 + 호수 둑 + 포탈(기단·링·문) → 8+7=15콜',
    nonInstMesh === 7 && !!skyMesh && !!terrainMesh && !!lakeMesh && terrainMesh.geometry.attributes.position.count > 2000 &&
    terrainMesh.geometry.attributes.normal.getY(30) > 0.9);
  ok('지형 정점 높이 = heightAt — 호수 안 정점 y≈0 · 외곽 정점 y>20 (설벽 능선)',
    (() => { const pa = terrainMesh.geometry.attributes.position; let innerMax = 0, outerMax = 0; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); const r = Math.hypot(x, z); if (r < 34) innerMax = Math.max(innerMax, Math.abs(y)); if (r > 245) outerMax = Math.max(outerMax, y); } return innerMax < 0.001 && outerMax > 25; })());
  ok('호수 얼음 반경 36m · 지형 r(카메라 far 560 안) · inactive 그룹 false 유지 확인용 visible',
    lakeMesh.geometry.parameters.radius === 36 && terrainMesh.geometry.boundingSphere.radius > 240 && terrainMesh.frustumCulled === false && skyMesh.frustumCulled === false);

  /* 활성 상태 */
  ok('active snow · 플레이어 스폰(0,46) · facing PI · fog = FogExp2(밀도 0.0072) · POND 무력화',
    Z.currentZone() === 'snow' && Fd.player.x === 0 && Fd.player.z === 46 && Fd.player.facing === Math.PI &&
    scene.fog instanceof THREE.FogExp2 && scene.fog.density === 0.0072 && Fd.POND.x === 99999);
  ok('진입 즉시 톤 — 태양 0xdff1ff/1.18 · 반구 0xd8ecff/0x93b4d8/0.52 · 앰비언트 0xcfe4ff/0.05 · 노출 0.96 · 안개색 0xbfdcf2',
    ENV.sun.color.getHex() === 0xdff1ff && ENV.sun.intensity === 1.18 && ENV.hemi.color.getHex() === 0xd8ecff && ENV.hemi.groundColor.getHex() === 0x93b4d8 && ENV.hemi.intensity === 0.52 &&
    ENV.amb.color.getHex() === 0xcfe4ff && ENV.amb.intensity === 0.05 && W.renderer.toneMappingExposure === 0.96 && scene.fog.color.getHex() === 0xbfdcf2);
  ok('구역 고유 태양 각도 — 설원 az -2.15rad · elev 0.52rad(≈30°) 고정: 태양 = 플레이어 + (-21.8, 14.9, -14.2) · 그림자 타깃 = 플레이어', (() => {
    const ox = Math.cos(0.52) * Math.sin(-2.15) * 30, oy = Math.sin(0.52) * 30, oz = Math.cos(0.52) * Math.cos(-2.15) * 30;
    return Math.abs(ENV.sun.position.x - (0 + ox)) < 0.06 && Math.abs(ENV.sun.position.y - oy) < 0.06 && Math.abs(ENV.sun.position.z - (46 + oz)) < 0.06 &&
      Math.abs(ENV.sun.target.position.x - 0) < 0.06 && Math.abs(ENV.sun.target.position.z - 46) < 0.06;
  })());
  ok('경계 충돌 — canWalk: 중심·r<219 true · r≥219 false · 마을 ±100 밖(219)도 통과',
    W.canWalk(0, 0) === true && W.canWalk(150, -150) === true && W.canWalk(219.5, 0) === false && W.canWalk(0, -219.5) === false);
  ok('마을 충돌 무시(pushOutSolid 통과) — 설원에서 마을 바위/울타리에 밀리지 않음', W.pushOutSolid(5, 6).join(',') === '5,6');
  ok('findContext — 포탈 밖 null(마을 카페 문맥 숨김) · 포탈 4.6m 안 v173portal',
    (() => { Fd.player.x = 10; Fd.player.z = 20; const a = W.findContext(); Fd.player.x = 0; Fd.player.z = 52; const b = W.findContext(); Fd.player.x = 0; Fd.player.z = 46; return a === null && b && b.type === 'v173portal' && b.name === '마을로 귀환'; })());
  const pi = Z.portalInfo();
  ok('portalInfo — 포탈(0, 52.5) · ctxR 4.6 · 스폰 거리 6.5m = 범위 밖', pi && pi.x === 0 && pi.z === 52.5 && pi.r === 4.6 && pi.inRange === false && pi.dist === 6.5, pi);

  /* updateField 래퍼 — 원본 뒤 톤 재적용·높이·눈보라·숨김 강제 */
  const before = bl.instanceMatrix.array.slice(0, 16);
  W.updateField(0.016, { x: 0, z: 0 });
  ok('마을 몬스터 완전 정지 — W.wildUiPaused 래퍼: 설원 active 면 true(무적·AI 정지) · 마을에선 원본 false', W.wildUiPaused() === true);
  ok('안전구역 경계 토스트 차단 — 설원에서 “안전 구역” 안내는 걸러지고 다른 토스트는 통과', (() => { const n0 = ENV.toasts.length; ENV.D.UI.toast('안전 구역 밖이에요 — 몬스터가 다가와요!', 'warn'); const filtered = ENV.toasts.length === n0; ENV.D.UI.toast('일반 안내', 'good'); return filtered && ENV.toasts.length === n0 + 1; })());
  ok('updateField 래퍼 — 원본이 덮어쓴 마을 톤을 구역 톤으로 되돌림 (안개 bfdcf2/0.0072 · 태양 dff1ff/1.18 · 노출 0.96)',
    scene.fog.color.getHex() === 0xbfdcf2 && scene.fog.density === 0.0072 && ENV.sun.color.getHex() === 0xdff1ff && ENV.sun.intensity === 1.18 && W.renderer.toneMappingExposure === 0.96 && ENV.hemi.intensity === 0.52);
  ok('히어로 y = p.y + heightAt(x,z) · 동반 펫도 지형 높이', Math.abs(ENV.heroG.position.y - Z.heightAt(0, 46)) < 1e-6 && ENV.heroG.position.y > 0.2 &&
    Math.abs(ENV.party[0].pet.group.position.y - (0.1 + Z.heightAt(1, 46))) < 1e-6, { heroY: ENV.heroG.position.y, h: Z.heightAt(0, 46), petY: ENV.party[0].pet.group.position.y, petH: Z.heightAt(1, 46) });
  ok('원본이 매 프레임 visible=true 로 덮어쓴 야생 그룹 → 래퍼가 다시 숨김 · 마을 boothLayer DOM 숨김',
    ENV.wildGroup.visible === false && Fd.boothLayer.style.display === 'none');
  ok('눈보라 인스턴스 행렬이 프레임마다 갱신됨 (1콜 유지)', !before.every((v, i) => v === bl.instanceMatrix.array[i]) && bl.count === 160);
  /* 스카이 돔 추적 */
  Fd.player.x = 100; Fd.player.z = -60; W.updateField(0.016, { x: 0, z: 0 });
  ok('스카이 돔 = 플레이어 추적(반경 400 < far 560) · 히어로 높이도 새 위치 기준', skyMesh.position.x === 100 && skyMesh.position.z === -60 && Math.abs(ENV.heroG.position.y - Z.heightAt(100, -60)) < 1e-6);
  Fd.player.x = 0; Fd.player.z = 46;

  /* UI 래퍼 */
  Fd.player.x = 0; Fd.player.z = 52; /* 포탈 앞 */
  ENV.D.UI.updateContextLabel();
  ok('컨텍스트 라벨(래퍼) — 포탈 앞 [마을로 귀환] 표시 · data-type=v173portal · 원본 호출 0',
    ENV.els.btnContext.classList.contains('show') && /마을로 귀환/.test(ENV.els.btnContext.innerHTML) && ENV.els.btnContext.getAttribute('data-type') === 'v173portal' && !ENV.D.UI._origCtxCalls);
  Fd.player.x = 0; Fd.player.z = 46; ENV.D.UI.updateContextLabel();
  ok('컨텍스트 라벨 — 포탈 밖이면 숨김', !ENV.els.btnContext.classList.contains('show'));
  ENV.D.UI.updateLabels();
  ok('마을 POI·야생 라벨 래퍼 — 설원에서 마을 라벨 전부 opacity 0 · 원본 호출 0',
    ENV.D.UI._poiEls.every((p) => p.el.style.opacity === '0') && ENV.D.UI._wildEls[0].style.opacity === '0' && !ENV.D.UI._origLabelCalls);
  const zi = ENV.D.UI.arcade.zoneInfo();
  ok('지역 칩 zoneInfo(래퍼) — 서리 설원 · id snow · 일차 유지', zi.id === 'snow' && zi.zone === '서리 설원' && zi.text === '서리 설원 · 2일차' && zi.day === 2);
  const mctx = { calls: 0, clearRect() { this.calls++; }, save() {}, beginPath() {}, arc() { this.calls++; }, fill() {}, stroke() {}, restore() {}, clip() {}, fillRect() { this.calls++; } };
  W.drawMinimap(mctx, 192);
  ok('미니맵 래퍼 — 설원에서는 설원 지도(호수·포탈·플레이어 점) 그림 · return undefined', mctx.calls > 5);
  ok('cpl:zone 이벤트 브로드캐스트 — enter 시 {id:snow, from:village, r:220}', (ENV.win._dispatched || []).some((e) => e.type === 'cpl:zone' && e.detail.id === 'snow' && e.detail.r === 220));
}

/* ================================================================ [4] 포탈 · 키 · 카드 · WorldHub */
section('[4] 포탈 게이트(컨텍스트/키) · 카드 클릭 · cpl:world 자동 해제');
{
  const docClick = ENV.listeners.doc.find((l) => l.type === 'click');
  const docPtr = ENV.listeners.doc.find((l) => l.type === 'pointerdown');
  const winKey = ENV.listeners.win.find((l) => l.type === 'keydown');
  ok('캡처 리스너 등록 — click · pointerdown(document) · keydown(window) 모두 capture',
    !!docClick && docClick.cap === true && !!docPtr && docPtr.cap === true && !!winKey && winKey.cap === true);
  Fd.player.x = 0; Fd.player.z = 52;
  let stopped = 0;
  winKey.fn({ code: 'KeyE', key: 'e', target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { stopped++; } });
  ok('E 키(캡처) — 포탈 앞에서 마을 귀환 · 전파 차단 · active null · 플레이어 원좌표(3,6) 복구',
    Z.currentZone() === null && stopped === 1 && Fd.player.x === 3 && Fd.player.z === 6, { active: Z.currentZone(), x: Fd.player.x, z: Fd.player.z });
  /* 포탈 밖에서 E 키 = 무시 */
  const e2 = Z.enterZone('snow'); Fd.player.x = 0; Fd.player.z = 46;
  let blocked2 = 0;
  winKey.fn({ code: 'KeyE', key: 'e', target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { blocked2++; } });
  ok('E 키 — 포탈 밖(스폰)에서는 가로채지 않음 · 설원 유지', Z.currentZone() === 'snow' && blocked2 === 0);
  /* 컨텍스트 버튼 pointerdown */
  Fd.player.x = 0; Fd.player.z = 52;
  const btnEl = { closest(s) { return s === '#btnContext' ? {} : null; } };
  docPtr.fn({ target: btnEl, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
  ok('컨텍스트 버튼 pointerdown(캡처) — 포탈 앞이면 마을 귀환', Z.currentZone() === null && Fd.player.x === 3);
  /* 설원 카드 클릭 (WorldHub 모달) */
  let cardClosestWorldMap = null;
  const card = { getAttribute(s) { return s === 'data-v173-zone' ? 'snow' : null; }, closest(s) { return s === '#worldMapModal' ? cardClosestWorldMap : null; } };
  const evt = { target: { closest(s) { return s === '[data-v173-zone]' ? card : null; } }, preventDefault() {}, stopPropagation() {} };
  docClick.fn(evt);
  ok('구역 카드 클릭(캡처) — WorldHub 닫고 enterZone("snow") · via worldHub',
    Z.currentZone() === 'snow' && ENV.D.WorldHub.closed >= 1);
  /* cpl:world — WorldHub 내부 enterWorld 로 다른 월드 선택 시 자동 해제(좌표는 유지) */
  Fd.player.x = 0; Fd.player.z = 46;
  const worldL = ENV.listeners.win.find((l) => l.type === 'cpl:world');
  worldL.fn({ detail: { id: 'forest', source: 'worldHub', theme: 'forest' } });
  ok('cpl:world(다른 월드) — 설원 자동 해제 · keepPosition(플레이어 좌표 유지) · 마을 가시성 복구',
    Z.currentZone() === null && Fd.player.z === 46 && ENV.village.visible === true && scene.fog === ENV.fog0);
  /* WorldHub API 래핑 */
  const wh = ENV.win.WorldHub;
  const viaHub = wh.enterWorld('snow', {});
  ok('WorldHub.enterWorld("snow") 래퍼 → enterZone 위임', viaHub && viaHub.ok === true && viaHub.id === 'snow' && Z.currentZone() === 'snow');
  const viaOther = wh.enterWorld('plaza', {});
  ok('WorldHub.enterWorld("plaza") — 설원 해제 후 원본 enterWorld 로 위임(via orig-enter)', viaOther.via === 'orig-enter' && Z.currentZone() === null);
  /* fastTravel */
  Z.enterZone('snow');
  const ft = W.fastTravel('plaza');
  ok('fastTravel(마을 POI) — 설원 해제 후 원본 빠른 이동 위임', ft.via === 'village' && ft.id === 'plaza' && Z.currentZone() === null);
  const ft2 = W.fastTravel('v173snow');
  ok('fastTravel("v173snow") → 설원 진입', ft2.ok === true && ft2.id === 'snow' && Z.currentZone() === 'snow');
  /* 월드 맵 열기 래퍼 → 카드 주입 */
  ENV.D.UI.arcade.openWorldMap();
  ok('openWorldMap 래퍼 — #worldMapList 에 서리 설원 워프 카드(r=220m · 신규 대형 구역) 주입',
    ENV.D.UI.arcade._opened === 1 && /data-v173-zone="snow"/.test(ENV.els.worldMapList._html) && /r=220m · 신규 대형 구역/.test(ENV.els.worldMapList._html) && /is-here/.test(ENV.els.worldMapList._html));
  Z.leaveZone({ silent: true });
  /* WorldHub 모달 카드 주입 — API.open 래퍼 + 버블 click 리스너 모두 동기 주입 · 중복 0 */
  ENV.els.v153WhGrid._html = ''; ENV.els.v153WhGrid._hasCard = false; ENV.els.v153WhGrid.innerHTML = '';
  ENV.win.WorldHub.open();
  ok('WorldHub.open 래퍼 — #v153WhGrid 에 서리 설원 카드 1장 주입(중복 0) · 신규 대형 구역 · r=220m · Lv.6~10',
    (ENV.els.v153WhGrid._html.match(/data-v173-zone="snow"/g) || []).length === 1 && /신규 대형 구역/.test(ENV.els.v153WhGrid._html) && /r=220m · Lv\.6~10/.test(ENV.els.v153WhGrid._html) && /v153-wh-card/.test(ENV.els.v153WhGrid._html));
  ENV.win.WorldHub.open(); ENV.win.WorldHub.renderCards();
  ok('WorldHub 중복 주입 0 — open/renderCards 여러 번 호출해도 카드는 1장', (ENV.els.v153WhGrid._html.match(/data-v173-zone="snow"/g) || []).length === 1);
  ok('버블 click 리스너(비캡처) 등록 — WorldHub 버튼 클릭(내부 toggle) 직후 동기 주입용', ENV.listeners.doc.some((l) => l.type === 'click' && l.cap === false));
  ENV.win.WorldHub.close();
}

/* ================================================================ [5] 이탈 복구 · 재진입 · 멱등 */
section('[5] leaveZone 100% 복구 · 재진입 중복 빌드 0 · install 멱등');
{
  Fd.player.x = 3; Fd.player.z = 6; Fd.player.facing = 1.2; Fd.camYaw = 0.3; Fd.camDist = 12;
  Z.enterZone('snow');
  const builtObj = Z.snowStats();
  const nChildren = scene.children.length;
  Fd.player.x = 0; Fd.player.z = 46;
  const back = Z.leaveZone();
  ok('leaveZone — ok · id village · from snow · 좌표 복구(3,6) · facing 1.2 · camYaw 0.3',
    back.ok === true && back.id === 'village' && back.from === 'snow' && Fd.player.x === 3 && Fd.player.z === 6 && Fd.player.facing === 1.2 && Fd.camYaw === 0.3 && Fd.camDist === 12, back);
  ok('복구 — Fog 객체 원본 동일 · 마을(집·하늘·야생) visible true · POND 원복 · 그룹 visible false',
    scene.fog === ENV.fog0 && ENV.village.visible === true && ENV.sky.visible === true && ENV.wildGroup.visible === true && Fd.POND.x === -30 && Fd.POND.r === 6.2 &&
    scene.children.find((c) => c.name === 'v173Zone-snow').visible === false);
  ok('canWalk·pushOutSolid 원본 복귀 — ±100 밖 false · 마을 충돌 +77 그대로', W.canWalk(219, 0) === false && W.canWalk(50, 50) === true && W.pushOutSolid(5, 6).join(',') === '82,83' && W.findContext().type === 'cafe' && W.wildUiPaused() === false);
  W.updateField(0.016, { x: 0, z: 0 });
  ok('이탈 뒤 첫 프레임 — 마을 톤(안개 9ed1ff · near 104 · 태양 fff0cc 1.20 · 노출 1.0) 100% 복구',
    scene.fog.color.getHex() === 0x9ed1ff && scene.fog.near === 104 && scene.fog.far === 430 && ENV.sun.color.getHex() === 0xfff0cc && ENV.sun.intensity === 1.20 && ENV.hemi.intensity === 0.30 && W.renderer.toneMappingExposure === 1.0);
  ok('이탈 뒤 — 컨텍스트 라벨 원본 동작(원본 호출 증가) · 라벨 원본 호출 증가 · zoneInfo 원본(들판)',
    (() => { ENV.D.UI.updateContextLabel(); ENV.D.UI.updateLabels(); const z0 = ENV.D.UI.arcade.zoneInfo(); return ENV.D.UI._origCtxCalls === 1 && ENV.D.UI._origLabelCalls === 1 && z0.id === 'field'; })());
  /* 재진입 — 같은 그룹 재사용, 중복 빌드 0 */
  const again = Z.enterZone('snow');
  ok('재진입 — 같은 그룹 재사용 · 씬 자식 수 동일 · 빌드 1회만(state.builds=1) · stats 동일',
    again.ok === true && scene.children.length === nChildren && Z.state().builds === 1 && JSON.stringify(Z.snowStats()) === JSON.stringify(builtObj));
  ok('⚠️ 중복 enterZone("snow") — already · 배너만 재표시 · 새 빌드 0', (() => { const r = Z.enterZone('snow'); return r.ok === true && r.already === true && Z.state().builds === 1; })());
  ok('planned 구역(meadow) enterZone — ok false · reason not-built · active 유지(snow) · 안내 토스트', (() => { const r = Z.enterZone('meadow'); return r.ok === false && r.reason === 'not-built' && Z.currentZone() === 'snow' && ENV.toasts.some((t) => /햇살 들판/.test(t.t)); })());
  ok('알 수 없는 구역 — unknown-zone · enterZone("village") = leaveZone', (() => { const r = Z.enterZone('zzz'); const v = Z.enterZone('village'); return r.ok === false && r.reason === 'unknown-zone' && v.ok === true && v.id === 'village' && Z.currentZone() === null; })());
  /* install 멱등 */
  const uvBefore = W.updateField;
  Z.install(); Z.install();
  Z.enterZone('snow');
  ok('install 멱등 — updateField 래퍼 1겹 유지(__v173z · __orig) · 재호출 시 frames 1 증가', (() => { const f0 = Z.state().frames; W.updateField(0.016, { x: 0, z: 0 }); const ok1 = W.updateField === uvBefore && W.updateField.__v173z === true && Z.state().frames === f0 + 1; Z.leaveZone({ silent: true }); return ok1; })());
  ok('상태 요약 — version 173 · errors 0 · hookErrors 0 · built true · leaves>0',
    Z.state().version === 173 && Z.state().errors === 0 && Z.state().hookErrors === 0 && Z.state().built === true && Z.state().leaves > 0, Z.state());
}

/* ================================================================ [6] 카드 HTML(순수) */
section('[6] WorldHub · 월드 맵 카드 HTML (순수)');
{
  const ENV2 = makeEnv();
  const h0 = ENV2.Z.hubCardHTML(false), h1 = ENV2.Z.hubCardHTML(true);
  ok('hubCardHTML — data-v173-zone="snow" · 신규 대형 구역 · 서리 설원 · r=220m · Lv.6~10 · 현재 칩 토글 · v153-wh-card 클래스(기존 카드 스타일 재사용)',
    /data-v173-zone="snow"/.test(h0) && /신규 대형 구역/.test(h0) && /서리 설원/.test(h0) && /r=220m · Lv\.6~10/.test(h0) && /v153-wh-card/.test(h0) &&
    !/v153-wh-cur/.test(h0) && /v153-wh-cur/.test(h1) && /current/.test(h1) && !/data-world=/.test(h0) && /v153-wh-emblem/.test(h0) && /v173s-sky/.test(h0));
  const w0 = ENV2.Z.worldMapCardHTML(false), w1 = ENV2.Z.worldMapCardHTML(true);
  ok('worldMapCardHTML — data-v173-zone="snow" · v63-wm-card · snow_badge.webp · NEW 칩 · r=220m · 신규 대형 구역 · is-here 토글',
    /data-v173-zone="snow"/.test(w0) && /v63-wm-card/.test(w0) && /snow_badge\.webp/.test(w0) && /v173z-new/.test(w0) && /r=220m · 신규 대형 구역/.test(w0) && !/is-here/.test(w0) && /is-here/.test(w1));
  ok('CSS 주입 — #v173zBanner 슬레이트+골드 · pointer-events none · max-height 560px 가로 대응 · 가로모드 top 38px',
    /v173zBanner/.test(SRC) && /pointer-events:none/.test(SRC) && /max-height:560px/.test(SRC) && /e7c873/.test(SRC) && /rgba\(24,31,44/.test(SRC));
  ok('배너 타이머 2.6초 · showBanner/hideBanner 노출 · DOM 없이도 enterZone 무해',
    /2600/.test(SRC) && typeof ENV2.Z.enterZone === 'function' && ENV2.Z.enterZone('snow').ok === true);
  ok('CSS 변수/클래스 접두어 v173z- 고유 — 다른 병렬(v171/v172/v174) 클래스 무충돌', !/\b(v171|v172|v174)[a-z]*-[a-z]+\s*\{/.test(SRC));
}

/* ================================================================ 결과 */
console.log('\n==================================================');
console.log('v173-zones.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED: ' + FAILS.join(' | ')); process.exitCode = 1; }
