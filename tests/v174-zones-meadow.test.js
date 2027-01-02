/* 🌾 v174 병렬 4 — 독립 초대형 구역 5호 「햇살 들판 (meadow, r=220m · Lv.1~3)」 playable 승격 검증
   실행: node tests/v174-zones-meadow.test.js   (Node + lib/three.min.js 실제 로드 · Chromium 0 · 스샷 0 · 결정적)

   [0] 문법 · index.html 로드 1줄 · 2D Sprite 0 · 파일 규약
   [1] 레지스트리 승격(meadow ready/playable) · meadowHeightAt(순수) · planMeadow(순수 · 결정적)
   [2] buildMeadowZone(THREE 실제) — 본 패스 15콜 ≤ 18 · 인스턴스/삼각형 · 나무 3단 돔/aFade 일치 · 입자 1콜
   [3] enterZone('meadow') — 가시성 · FogExp2 · 톤 · 높이 · 입자 · 풍차 날개 · 경계 충돌 · UI 래퍼
   [4] 포탈 · E 키 · pointerdown · WorldHub/월드 맵 카드 · cpl:world · 서리 설원과 병행
   [5] leaveZone 100% 복구 · 재진입 중복 빌드 0 · install 멱등
   [6] 카드 HTML(순수) · 배너 CSS · aFade 폴백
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

const SRC173 = read('js/petland-v173-zones.js');
const SRC = read('js/petland-v174-zones-meadow.js');
const HTML = read('index.html');
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

/* ================================================================ [0] 문법 · 로드 */
section('[0] 문법 · index.html 로드 1줄 · 2D Sprite 0 · 파일 규약');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v174-zones-meadow.js', 'tests/v174-zones-meadow.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 240); }
  }
  ok('node --check — 모듈 + 테스트 통과', syn, err);
  ok('index.html — petland-v174-zones-meadow.js?v=182 정확히 1줄 · v173 zones 뒤 · avatar 앞',
    (HTML.match(/petland-v174-zones-meadow\.js\?v=182/g) || []).length === 1 &&
    (HTML.match(/petland-v173-zones\.js\?v=182/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v173-zones.js?v=182') < HTML.indexOf('js/petland-v174-zones-meadow.js?v=182') &&
    HTML.indexOf('js/petland-v174-zones-meadow.js?v=182') < HTML.indexOf('js/petland-v173-avatar.js?v=182'));
  ok('2D Sprite/SpriteMaterial 0 · InstancedMesh 사용 · FogExp2 사용 · 외부 요청/CDN 0',
    !/new\s+THREE\.Sprite\s*\(/.test(CODE) && !/SpriteMaterial/.test(CODE) &&
    /InstancedMesh/.test(CODE) && /FogExp2/.test(CODE) && !/https?:\/\//.test(CODE));
  ok('v173 원본 무수정 — git status 파일은 index.html · js/petland-v174-zones-meadow.js · tests/v174-zones-meadow.test.js 뿐', (() => {
    const gd = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, stdio: 'pipe' }).toString().replace(/\n+$/, '').split('\n').filter(Boolean);
    const files = gd.map((l) => l.slice(3).trim());
    const V181 = ['js/petland-v173-quest-tame.js', 'js/petland-v174-zones-ruins.js', 'style-v173-quest-tame.css', 'tests/v173-quest-tame.test.js', 'tests/v174-zones-ruins.test.js', 'tests/v175-zone-qa.test.js', 'tests/v173-zones.test.js', 'tests/v174-zones-fp.test.js', 'tests/v174-zones-meadow.test.js', 'tests/v175-outer-mobs.test.js', 'tests/v181-ruins-chip.test.js']; /* v181 44695: 모카 칩 접기·고대 유적 밀도/안개·지역 알약 여백 */
    return files.every((f) => f === 'index.html' || f === 'js/petland-v174-zones-meadow.js' || V181.indexOf(f) >= 0);
  })());
}

/* ================================================================ 공통: 테스트용 런타임 스텁 */
function mkEl(id) {
  const classes = new Set();
  return {
    id, innerHTML: '', textContent: '', offsetWidth: 40, style: {}, _attrs: {}, _html: '',
    _hasSnow: false, _hasMeadow: false, _hasWMeadow: false,
    classList: {
      add(c) { classes.add(c); }, remove(c) { classes.delete(c); }, contains(c) { return classes.has(c); },
      toggle(c, on) { if (on === undefined) { if (classes.has(c)) { classes.delete(c); return false; } classes.add(c); return true; } if (on) classes.add(c); else classes.delete(c); return !!on; }
    },
    setAttribute(k, v) { this._attrs[k] = v; }, getAttribute(k) { return this._attrs[k] != null ? this._attrs[k] : null; },
    addEventListener() {}, appendChild() {},
    querySelector(sel) {
      if (sel && sel.indexOf('data-v174-zone') >= 0) return this._hasMeadow ? { classList: { toggle() {} } } : null;
      if (sel && sel.indexOf('data-v173-zone') >= 0) return this._hasSnow ? { classList: { toggle() {} } } : null;
      return null;
    },
    insertAdjacentHTML(pos, html) {
      this._html += html; this.innerHTML += html;
      if (html.indexOf('data-v173-zone') >= 0) this._hasSnow = true;
      if (html.indexOf('data-v174-zone') >= 0) this._hasMeadow = true;
    }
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
      camYaw: 0.3, camPitch: 0.46, camDist: 12, camTouched: 0, boothLayer: { style: { display: '' } }, t: 0, occluders: []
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
    fastTravel: function (id) { return { via: 'village', id }; },
    /* 실제 world.js 의 _mkInstFade 와 동일 계약: 지정 count 길이의 aFade InstancedBufferAttribute */
    _mkInstFade: opts.noFadeStub ? undefined : function (mesh, count) {
      const arr = new Float32Array(count); arr.fill(1);
      const attr = new THREE.InstancedBufferAttribute(arr, 1); attr.setUsage(THREE.DynamicDrawUsage);
      mesh.geometry.setAttribute('aFade', attr);
      mesh.material.transparent = true;
      return attr;
    }
  };
  const els = {};
  ['btnContext', 'v152mhCtx', 'v153WorldModal', 'v153WhGrid', 'worldMapList', 'zoneChip'].forEach((k) => { els[k] = mkEl(k); });
  const created = [];
  const doc = {
    readyState: 'complete', hidden: false, _created: created,
    getElementById(id) { return els[id] || null; },
    createElement(tag) { const e = mkEl('made-' + tag); created.push(e); return e; },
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
  const sb = { window: win, CPL: D, THREE, console, Math, JSON, Object, Array, String, Number, isFinite, Date, setTimeout: function () { return 0; }, clearTimeout: function () {} };
  vm.createContext(sb);
  vm.runInContext(SRC173, sb, { filename: 'js/petland-v173-zones.js' });
  vm.runInContext(SRC, sb, { filename: 'js/petland-v174-zones-meadow.js' });
  return { win, D, W, Z: D.Zones, M: D.V174ZonesMeadow, scene, village, sky, wildGroup, sun, hemi, amb, heroG, fog0, cam, party, els, doc, created, toasts, listeners, sb };
}

/* ================================================================ [1] 레지스트리 · 순수 함수 */
section('[1] 레지스트리 승격 · meadowHeightAt(순수) · planMeadow(순수 · 결정적)');
const ENV0 = makeEnv();
{
  const Z = ENV0.Z, M = ENV0.M;
  ok('버전 — D.Zones.version 174 · baseVersion 173 · V174ZonesMeadow.version 174 · name ZonesMeadow',
    Z.version === 174 && Z.baseVersion === 173 && M && M.version === 174 && M.name === 'ZonesMeadow' && /petland-v173-zones/.test(Z.module) && /petland-v174-zones-meadow/.test(Z.meadowModule));
  const g = (id) => Z.getZone(id);
  const m = g('meadow');
  ok('meadow 승격 — status ready · playable true · r 220 · Lv.1~3 · badge Lv.1~3 · desc 대형 들판',
    m.status === 'ready' && m.playable === true && m.r === 220 && m.lv.join('~') === '1~3' && m.badge === 'Lv.1~3' && /r=220m · Lv\.1~3 대형 들판/.test(m.desc) && m.id === 'meadow' && m.ko === '햇살 들판' && m.en === 'SUNLIT MEADOW');
  ok('meadow 고유 팔레트 — 맑은 하늘색 skyTop 0x2e7fd8 · 연두 안개 0xd2ecb4/0.0052 · 따뜻한 햇살 0xfff1c4/1.34 · 노출 1.02',
    m.palette && m.palette.skyTop === 0x2e7fd8 && m.palette.skyMid === 0x86c4f2 && m.palette.skyBot === 0xf3f9dd &&
    m.palette.fog === 0xd2ecb4 && m.palette.fogDensity === 0.0052 && m.palette.sun === 0xfff1c4 && m.palette.sunInt === 1.34 &&
    m.palette.sunAz === 0.72 && m.palette.sunElev === 0.78 && m.palette.exposure === 1.02 && m.palette.hemiInt === 0.64 && m.palette.ambInt === 0.06);
  ok('meadow 스폰(0,46,π) · 포탈(0,52.5 · 4.6m · 마을로 귀환)', m.spawn && m.spawn.x === 0 && m.spawn.z === 46 && m.spawn.facing === Math.PI && m.portal && m.portal.x === 0 && m.portal.z === 52.5 && m.portal.ctxR === 4.6 && m.portal.ko === '마을로 귀환');
  ok('다른 구역 무변경 — snow ready/playable 유지 · forest/pond/ruins/dungeon 은 planned · village 안전지대 · 7종 순서 유지',
    g('snow').status === 'ready' && g('snow').playable === true && g('snow').palette.fogDensity === 0.0072 &&
    ['forest', 'pond', 'ruins', 'dungeon'].every((id) => g(id).status === 'planned' && g(id).playable === false) &&
    g('village').safe === true && Z.zoneIds().join(',') === 'village,meadow,forest,snow,pond,ruins,dungeon');
  ok('zoneRoomKey — cpl-v1/zone/meadow · 별칭 유지', Z.zoneRoomKey('meadow') === 'cpl-v1/zone/meadow' && Z.zoneRoomKey('v174meadow') === 'cpl-v1/zone/meadow' && Z.zoneRoomKey('snow') === 'cpl-v1/zone/snow');
  /* meadowHeightAt */
  const h = Z.meadowHeightAt;
  ok('meadowHeightAt — 중심·스폰·포탈·입구 길 평탄 0 (h(0,0)=h(0,46)=h(0,52.5)=h(3,50)=0)',
    h(0, 0) === 0 && h(0, 46) === 0 && h(0, 52.5) === 0 && h(3, 50) === 0 && h(-4, 40) === 0 && typeof M.heightAt === 'function' && M.heightAt === h);
  ok('meadowHeightAt — 구릉 ±2.8m (h(55,70)>1 · |h(80,0)|<3) · r=219 경계 <3m · r=250 외곽 능선 >20m',
    h(55, 70) > 1 && Math.abs(h(80, 0)) < 3 && Math.abs(h(0, -140)) < 3 && Math.abs(h(0, 219)) < 3 && h(0, 250) > 20);
  ok('meadowHeightAt — 결정적 · 유한 · 원점 대칭 아님', h(55, 70) === h(55, 70) && Number.isFinite(h(123.4, -77.7)) && h(55, 70) !== h(-55, -70));
  /* planMeadow */
  const PL = Z.planMeadow({ low: false });
  const C = PL.counts;
  ok('planMeadow — 나무 198(소108·중58·대32) · 군락 12 · 풀 640 · 들꽃 360 · 바위 68(큰14·작54) · 야생화 패치 10 · 나비 48 · 홀씨 80 · 입자 128',
    C.trees === 198 && C.treesSmall === 108 && C.treesMid === 58 && C.treesBig === 32 && C.groves === 12 &&
    C.grass === 640 && C.flowers === 360 && C.rocks === 68 && C.rockBig === 14 && C.rockSmall === 54 && C.patches === 10 &&
    C.butterflies === 48 && C.seeds === 80 && C.particles === 128, C);
  const allTrees = PL.treesBig.concat(PL.treesMid, PL.treesSmall);
  ok('배치 제약 — 나무는 경계(>R-8)·포탈 광장(9m)·입구 길(|x|<6.5, z 30~62)·풍차(12m)·이정표(5m) 밖',
    allTrees.every((t) => Math.hypot(t.x, t.z) < 213 && Math.hypot(t.x - 0, t.z - 52.5) > 9.4 && !(Math.abs(t.x) < 6.4 && t.z > 30.5 && t.z < 61.5) &&
      Math.hypot(t.x - PL.windmill.x, t.z - PL.windmill.z) > 12.4 && Math.hypot(t.x - PL.signpost.x, t.z - PL.signpost.z) > 5.4));
  ok('들꽃/풀 벨트 — 길 중앙(|x|<5.4, z 31~62) 비움 · 포탈 기단(4.2m) 밖 · 경계 r<217 · 풀·꽃 모두 배치',
    PL.grass.every((t) => Math.hypot(t.x, t.z) < 217.5 && Math.hypot(t.x, t.z - 52.5) >= 4.0 && !(Math.abs(t.x) < 5.3 && t.z > 31.5 && t.z < 61.5)) &&
    PL.flowers.every((t) => Math.hypot(t.x, t.z) < 217.5 && Math.hypot(t.x, t.z - 52.5) >= 4.0 && !(Math.abs(t.x) < 5.3 && t.z > 31.5 && t.z < 61.5)) &&
    PL.grass.every((t) => Math.abs(t.y - h(t.x, t.z)) < 0.011) && PL.flowers.every((t) => Math.abs(t.y - h(t.x, t.z)) < 0.011));
  ok('3단 높이 스케일 — 소 0.44~0.64 · 중 0.84~1.06 · 대 1.28~1.56 · y=heightAt 지형 밀착',
    PL.treesSmall.every((t) => t.s >= 0.44 && t.s <= 0.64) && PL.treesMid.every((t) => t.s >= 0.84 && t.s <= 1.06) && PL.treesBig.every((t) => t.s >= 1.28 && t.s <= 1.56) &&
    allTrees.every((t) => Math.abs(t.y - h(t.x, t.z)) < 0.011));
  ok('랜드마크 — 풍차(64,-46) 중심을 향한 ry · 이정표(-11,33) y=heightAt', PL.windmill.x === 64 && PL.windmill.z === -46 && Math.abs(PL.windmill.ry - Math.atan2(-64, 46)) < 0.002 && PL.signpost.x === -11 && PL.signpost.z === 33 && Math.abs(PL.signpost.y - h(-11, 33)) < 0.011);
  const PL2 = Z.planMeadow({ low: false });
  ok('planMeadow 결정성 — 같은 시드 두 번 완전 동일', JSON.stringify(PL2.counts) === JSON.stringify(C) && PL2.treesBig[0].x === PL.treesBig[0].x && PL2.grass[7].z === PL.grass[7].z);
  const LOW = Z.planMeadow({ low: true });
  ok('저사양(low) 60% 캡 — 나무 119 · 풀 384 · 들꽃 216 · 바위 40 · 입자 77',
    LOW.counts.trees === 119 && LOW.counts.grass === 384 && LOW.counts.flowers === 216 && LOW.counts.rocks === 40 && LOW.counts.particles === 77 && LOW.counts.groves === 8, LOW.counts);
}

/* ================================================================ [2]+[3] 빌드 · 진입 · 프레임 */
section('[2]/[3] buildMeadowZone(THREE) · enterZone — 가시성·FogExp2·톤·높이·입자·경계');
const ENV = makeEnv();
const Z = ENV.Z, W = ENV.W, Fd = W.field, scene = ENV.scene;
let GROUP = null, ENTER = null;
{
  ok('초기 — currentZone() null · canWalk 원본(±100) · findContext 원본(cafe)', Z.currentZone() === null && W.canWalk(80, 0) === true && W.canWalk(150, 0) === false && W.findContext().type === 'cafe');
  ENTER = Z.enterZone('meadow');
  ok('enterZone("meadow") — ok · id meadow · r 220 · built true', ENTER && ENTER.ok === true && ENTER.id === 'meadow' && ENTER.r === 220 && ENTER.built === true, { ok: ENTER.ok, id: ENTER.id, r: ENTER.r });
  const st = ENTER.stats || {};
  ok('스탯 — 본 패스 드로우콜 15(≤18) · InstancedMesh 7콜 · 인스턴스 1394 · 삼각형 8~10만 · 그림자 캐스터 8 · occluders 198',
    st.drawCalls === 15 && st.drawCalls <= 18 && st.meshes === 15 && st.instancedMeshes === 7 && st.instances === 1394 && st.triangles > 80000 && st.triangles < 100000 && st.shadowCasters === 8 && st.occluders === 198, { drawCalls: st.drawCalls, inst: st.instances, tris: st.triangles, sc: st.shadowCasters });
  GROUP = scene.children.find((c) => c.name === 'v174Zone-meadow');
  ok('씬에 구역 그룹 1개 · visible true · 마을(집·하늘·야생) visible false · 태양/반구/앰비언트/히어로/동반펫 유지',
    !!GROUP && GROUP.visible === true && ENV.village.visible === false && ENV.sky.visible === false && ENV.wildGroup.visible === false &&
    ENV.sun.visible === true && ENV.hemi.visible === true && ENV.amb.visible === true && ENV.heroG.visible === true && ENV.party[0].pet.group.visible === true);
  const insts = []; GROUP.traverse((o) => { if (o.isInstancedMesh) insts.push(o); });
  const instSum = insts.reduce((a, m) => a + m.count, 0);
  const names = insts.map((m) => m.name).join(',');
  ok('InstancedMesh 7개 — 나무 3단·풀·들꽃·바위·입자 · 인스턴스 합계 1394 = 스탯',
    insts.length === 7 && instSum === 1394 && /treesSmall/.test(names) && /treesMid/.test(names) && /treesBig/.test(names) && /grass/.test(names) && /flowers/.test(names) && /rocks/.test(names) && /particles/.test(names), { n: insts.length, sum: instSum });
  const byName = (nm) => insts.find((m) => m.name === 'v174meadow_' + nm);
  const tS = byName('treesSmall'), tM = byName('treesMid'), tB = byName('treesBig');
  ok('나무 3단 — 각 티어 지오메트리 분리(aFade 덮어쓰기 방지) · aFade.count === mesh.count 일치 · 인스턴스 컬러 존재',
    !!tS && !!tM && !!tB && tS.geometry !== tM.geometry && tM.geometry !== tB.geometry && tS.geometry !== tB.geometry &&
    [tS, tM, tB].every((m) => m.geometry.getAttribute('aFade') && m.geometry.getAttribute('aFade').count === m.count && m.instanceColor && m.instanceColor.count === m.count),
    { fade: [tS, tM, tB].map((m) => m.geometry.getAttribute('aFade').count), counts: [tS.count, tM.count, tB.count] });
  const tg = tB.geometry;
  ok('나무 #44601 재발 금지 — 버텍스 컬러에 초록 잎(g>r,g>b)·갈색 줄기(r>g>b) 모두 존재 · 흰색(1,1,1) 정점 < 10% · 재질 vertexColors true',
    (() => {
      if (!tg.attributes.color) return false;
      const pa = tg.attributes.position, ca = tg.attributes.color; let green = 0, brown = 0, white = 0, maxY = 0, minY = 99;
      for (let i = 0; i < ca.count; i++) {
        const r = ca.getX(i), g = ca.getY(i), b = ca.getZ(i);
        if (g > r * 1.6 && g > b * 1.6 && g > 0.05) green++;
        if (r > g * 1.15 && g > b * 1.4 && r > 0.05) brown++;
        if (Math.abs(r - 1) < 1e-4 && Math.abs(g - 1) < 1e-4 && Math.abs(b - 1) < 1e-4) white++;
        const y = pa.getY(i); if (y > maxY) maxY = y; if (y < minY) minY = y;
      }
      return green > ca.count * 0.5 && brown > ca.count * 0.03 && white < ca.count * 0.1 && maxY > 6.0 && maxY < 6.6 && minY > -0.1 && tB.material.vertexColors === true;
    })(), { verts: tg.attributes.color.count });
  ok('나무 3단 돔 구도 — 잎 돔 3층(중심 y 3.35·4.55·5.5)이 지상 1.8~6.4m 사이에 겹쳐 쌓임', (() => {
    const pa = tg.attributes.position; let lowLeaf = 0, midLeaf = 0, topLeaf = 0;
    for (let i = 0; i < pa.count; i++) {
      const y = pa.getY(i), c = tg.attributes.color, g = c.getY(i), r = c.getX(i);
      if (g > r * 1.6) { if (y > 2.2 && y <= 4.0) lowLeaf++; else if (y > 4.0 && y <= 5.2) midLeaf++; else if (y > 5.2) topLeaf++; }
    }
    return lowLeaf > 100 && midLeaf > 100 && topLeaf > 100;
  })());
  const gr = byName('grass'), fl = byName('flowers'), rk = byName('rocks'), pt = byName('particles');
  ok('풀숲(640)·들꽃(360)·바위(68) — 인스턴스 컬러 count === mesh.count · 들꽃 재질 vertexColors(흰 꽃잎·노랑 꽃심·초록 줄기)',
    gr.count === 640 && fl.count === 360 && rk.count === 68 &&
    gr.instanceColor.count === 640 && fl.instanceColor.count === 360 && rk.instanceColor.count === 68 &&
    fl.material.vertexColors === true && gr.material.vertexColors !== true &&
    (() => { const c = fl.geometry.attributes.color; if (!c) return false; let white = 0, yellow = 0, greenStem = 0; for (let i = 0; i < c.count; i++) { const r = c.getX(i), g = c.getY(i), b = c.getZ(i); if (r > 0.9 && g > 0.9 && b > 0.9) white++; if (r > 0.8 && g > 0.5 && b < 0.3) yellow++; if (g > r * 1.5 && g > b * 1.5) greenStem++; } return white > 10 && yellow > 5 && greenStem > 5; })());
  ok('나비/민들레 홀씨 입자 = InstancedMesh 1콜(128 = 나비48+홀씨80) · DynamicDrawUsage · 인스턴스 컬러',
    !!pt && pt.count === 128 && pt.instanceMatrix.usage === THREE.DynamicDrawUsage && pt.instanceColor && pt.instanceColor.count === 128);
  let nonInst = 0, skyMesh = null, terrainMesh = null, wmTower = null, wmBlades = null, signMesh = null, portalBase = null, portalRing = null, portalDisc = null;
  GROUP.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh) nonInst++;
    if (o.name === 'v174meadow_sky') skyMesh = o; if (o.name === 'v174meadow_terrain') terrainMesh = o;
    if (o.name === 'v174meadow_windmillTower') wmTower = o; if (o.name === 'v174meadow_windmillBlades') wmBlades = o;
    if (o.name === 'v174meadow_signpost') signMesh = o;
    if (o.name === 'v174meadow_portalBase') portalBase = o; if (o.name === 'v174meadow_portalRing') portalRing = o; if (o.name === 'v174meadow_portalDisc') portalDisc = o;
  });
  ok('직접 메시 8 = 스카이 돔 + 지형 + 풍차 타워/날개 + 이정표 + 포탈 3 → 7+8=15콜',
    nonInst === 8 && !!skyMesh && !!terrainMesh && !!wmTower && !!wmBlades && !!signMesh && !!portalBase && !!portalRing && !!portalDisc);
  ok('스카이 돔 — 반경 400(카메라 far 560 안) · 하늘 그라디언트 셰이더(top 0x2e7fd8·mid 0x86c4f2·bot 0xf3f9dd) · frustumCulled false',
    skyMesh.geometry.parameters.radius === 400 && skyMesh.material.uniforms && skyMesh.material.uniforms.top.value.getHex() === 0x2e7fd8 &&
    skyMesh.material.uniforms.mid.value.getHex() === 0x86c4f2 && skyMesh.material.uniforms.bot.value.getHex() === 0xf3f9dd && skyMesh.frustumCulled === false);
  ok('지형 — 정점 2000+ · 정점 높이 = meadowHeightAt (중심 r<18 정점 y≈0 · 외곽 r>245 y>18) · 노멀 +y · boundingSphere > 240',
    terrainMesh.geometry.attributes.position.count > 2000 && terrainMesh.geometry.boundingSphere.radius > 240 && terrainMesh.frustumCulled === false &&
    terrainMesh.geometry.attributes.normal.getY(30) > 0.9 &&
    (() => { const pa = terrainMesh.geometry.attributes.position; let innerMax = 0, outerMax = 0; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); const rr = Math.hypot(x, z); if (rr < 18) innerMax = Math.max(innerMax, Math.abs(y)); if (rr > 245) outerMax = Math.max(outerMax, y); if (rr > 60 && rr < 200 && Math.abs(y - Z.meadowHeightAt(x, z)) > 0.001) return false; } return innerMax < 0.001 && outerMax > 18; })());
  ok('랜드마크 배치 — 풍차 타워/날개 y 6.55·z 3.2 · 그룹 위치 (64, h, -46) ry atan2 · 이정표 (-11, h, 33)',
    wmTower.parent.position.x === 64 && wmTower.parent.position.z === -46 && Math.abs(wmTower.parent.position.y - Z.meadowHeightAt(64, -46)) < 0.011 &&
    Math.abs(wmTower.parent.rotation.y - Math.atan2(-64, 46)) < 0.002 && wmBlades.position.y === 6.55 && wmBlades.position.z === 3.2 &&
    signMesh.position.x === -11 && signMesh.position.z === 33 && Math.abs(signMesh.position.y - Z.meadowHeightAt(-11, 33)) < 0.011);
  ok('포탈 메시 — 기단 vertexColors · 골드 링 TorusGeometry(2.75, 0.24) · 디스크 CircleGeometry(2.52) · 포탈 위치 (0, 0, 52.5)',
    portalBase.material.vertexColors === true && portalRing.geometry.parameters.radius === 2.75 && portalDisc.geometry.parameters.radius === 2.52 &&
    portalBase.parent.position.x === 0 && portalBase.parent.position.z === 52.5 && Math.abs(portalBase.parent.position.y - Z.meadowHeightAt(0, 52.5)) < 0.011);

  /* 활성 상태 */
  ok('active meadow · 플레이어 스폰(0,46) · facing PI · fog = FogExp2(0.0052 · 0xd2ecb4) · POND 무력화',
    Z.currentZone() === 'meadow' && Fd.player.x === 0 && Fd.player.z === 46 && Fd.player.facing === Math.PI &&
    scene.fog instanceof THREE.FogExp2 && scene.fog.density === 0.0052 && scene.fog.color.getHex() === 0xd2ecb4 && Fd.POND.x === 99999);
  ok('진입 즉시 톤 — 태양 0xfff1c4/1.34 · 반구 0xe4f5ff/0x8cbe66/0.64 · 앰비언트 0xfff3d4/0.06 · 노출 1.02',
    ENV.sun.color.getHex() === 0xfff1c4 && ENV.sun.intensity === 1.34 && ENV.hemi.color.getHex() === 0xe4f5ff && ENV.hemi.groundColor.getHex() === 0x8cbe66 && ENV.hemi.intensity === 0.64 &&
    ENV.amb.color.getHex() === 0xfff3d4 && ENV.amb.intensity === 0.06 && W.renderer.toneMappingExposure === 1.02);
  ok('구역 고유 태양 각도 — az 0.72rad · elev 0.78rad 고정: 태양 = 플레이어 + (14.06, 21.10, 16.03) · 그림자 타깃 = 플레이어', (() => {
    const ox = Math.cos(0.78) * Math.sin(0.72) * 30, oy = Math.sin(0.78) * 30, oz = Math.cos(0.78) * Math.cos(0.72) * 30;
    return Math.abs(ENV.sun.position.x - ox) < 0.06 && Math.abs(ENV.sun.position.y - oy) < 0.06 && Math.abs(ENV.sun.position.z - (46 + oz)) < 0.06 &&
      Math.abs(ENV.sun.target.position.x - 0) < 0.06 && Math.abs(ENV.sun.target.position.z - 46) < 0.06;
  })());
  ok('경계 충돌 — canWalk: r<219 true · r≥219 false · 마을 ±100 밖(150,-150)도 통과',
    W.canWalk(0, 0) === true && W.canWalk(150, -150) === true && W.canWalk(219.5, 0) === false && W.canWalk(0, -219.5) === false);
  ok('마을 충돌 무시(pushOutSolid 통과) · wildUiPaused true', W.pushOutSolid(5, 6).join(',') === '5,6' && W.wildUiPaused() === true);
  ok('안전구역 경계 토스트 차단 — meadow 에서 “안전 구역” 안내는 걸러지고 다른 토스트는 통과', (() => { const n0 = ENV.toasts.length; ENV.D.UI.toast('안전 구역 밖이에요 — 몬스터가 다가와요!', 'warn'); const filtered = ENV.toasts.length === n0; ENV.D.UI.toast('일반 안내', 'good'); return filtered && ENV.toasts.length === n0 + 1; })());
  ok('findContext — 포탈 밖 null(마을 카페 문맥 숨김) · 포탈 4.6m 안 v174portal', (() => { Fd.player.x = 10; Fd.player.z = 20; const a = W.findContext(); Fd.player.x = 0; Fd.player.z = 52; const b = W.findContext(); Fd.player.x = 0; Fd.player.z = 46; return a === null && b && b.type === 'v174portal' && b.name === '마을로 귀환' && b.zone === 'meadow'; })());
  const pi = Z.portalInfo();
  ok('portalInfo — 포탈(0, 52.5) · ctxR 4.6 · 스폰 거리 6.5m = 범위 밖', pi && pi.zone === 'meadow' && pi.x === 0 && pi.z === 52.5 && pi.r === 4.6 && pi.inRange === false && pi.dist === 6.5, pi);
  ok('heightAt API — meadow active 면 meadowHeightAt (h(55,70)≈1.467) · 명시 zoneId=meadow 도 동일', Math.abs(Z.heightAt(55, 70) - Z.meadowHeightAt(55, 70)) < 1e-9 && Math.abs(Z.heightAt(55, 70, 'meadow') - 1.4670164921545488) < 1e-9);

  /* updateField 래퍼 — 원본 뒤 톤 재적용·높이·입자·날개 */
  const mArr = pt.instanceMatrix.array;
  const pBefore = Array.from(mArr.slice(0, 32));
  Fd.player.x = 55; Fd.player.z = 70; Fd.player.y = 0;
  ENV.party[0].x = 55; ENV.party[0].z = 70;
  ENV.els.v152mhCtx.classList.add('show');
  W.updateField(0.016, { x: 0, z: 0 });
  ok('updateField 래퍼 — 원본이 덮어쓴 마을 톤을 구역 톤으로 되돌림 (안개 d2ecb4/0.0052 · 태양 fff1c4/1.34 · 반구 0.64 · 노출 1.02)',
    scene.fog.color.getHex() === 0xd2ecb4 && scene.fog.density === 0.0052 && ENV.sun.color.getHex() === 0xfff1c4 && ENV.sun.intensity === 1.34 && W.renderer.toneMappingExposure === 1.02 && ENV.hemi.intensity === 0.64 && ENV.amb.intensity === 0.06);
  ok('히어로 y = p.y + meadowHeightAt(55,70) · 동반 펫 y = 0.1 + meadowHeightAt(55,70)',
    Math.abs(ENV.heroG.position.y - 1.4670164921545488) < 1e-6 && Math.abs(ENV.party[0].pet.group.position.y - (0.1 + 1.4670164921545488)) < 1e-6,
    { heroY: ENV.heroG.position.y, petY: ENV.party[0].pet.group.position.y });
  ok('스카이 돔 = 플레이어 추적 · 원본이 visible=true 로 덮어쓴 야생 그룹 다시 숨김 · boothLayer DOM 숨김 · v152mhCtx show 제거',
    skyMesh.position.x === 55 && skyMesh.position.z === 70 && ENV.wildGroup.visible === false && Fd.boothLayer.style.display === 'none' && !ENV.els.v152mhCtx.classList.contains('show'));
  ok('나비/홀씨 인스턴스 행렬이 프레임마다 갱신됨 (1콜 유지)', !pBefore.every((v, i) => v === mArr[i]) && pt.count === 128);
  ok('풍차 날개 회전 — rotation.z 0 → 0.0168 (dt*1.05)', Math.abs(wmBlades.rotation.z - 0.0168) < 1e-6, wmBlades.rotation.z);
  ENV.party[0].x = 1; ENV.party[0].z = 46;
  Fd.player.x = 0; Fd.player.z = 46; W.updateField(0.016, { x: 0, z: 0 });
  ok('스폰(0,46) 평탄 지형 — 히어로 y = 0 유지', ENV.heroG.position.y === 0, ENV.heroG.position.y);

  /* UI 래퍼 */
  Fd.player.x = 0; Fd.player.z = 52;
  ENV.D.UI.updateContextLabel();
  ok('컨텍스트 라벨(래퍼) — 포탈 앞 [마을로 귀환] · data-type=v174portal · 원본 호출 0',
    ENV.els.btnContext.classList.contains('show') && /마을로 귀환/.test(ENV.els.btnContext.innerHTML) && ENV.els.btnContext.getAttribute('data-type') === 'v174portal' && !ENV.D.UI._origCtxCalls);
  Fd.player.x = 0; Fd.player.z = 46; ENV.D.UI.updateContextLabel();
  ok('컨텍스트 라벨 — 포탈 밖이면 숨김', !ENV.els.btnContext.classList.contains('show'));
  ENV.D.UI.updateLabels();
  ok('마을 POI·야생 라벨 래퍼 — meadow 에서 전부 opacity 0 · 원본 호출 0',
    ENV.D.UI._poiEls.every((p) => p.el.style.opacity === '0') && ENV.D.UI._wildEls[0].style.opacity === '0' && !ENV.D.UI._origLabelCalls);
  const zi = ENV.D.UI.arcade.zoneInfo();
  ok('지역 칩 zoneInfo(래퍼) — 햇살 들판 · id meadow · phase 맑음 · 일차 유지', zi.id === 'meadow' && zi.zone === '햇살 들판' && zi.phase === '맑음' && zi.text === '햇살 들판 · 2일차' && zi.day === 2);
  const mctx = { calls: 0, clearRect() { this.calls++; }, save() {}, beginPath() {}, arc() { this.calls++; }, fill() {}, stroke() {}, restore() {}, clip() {}, fillRect() { this.calls++; } };
  W.drawMinimap(mctx, 192);
  ok('미니맵 래퍼 — meadow 지도(구역 원·군락·풍차·이정표·포탈·플레이어 점) 그림', mctx.calls > 5);
  ok('cpl:zone 이벤트 브로드캐스트 — enter 시 {id:meadow, from:village, r:220, source:v174zonesMeadow}',
    (ENV.win._dispatched || []).some((e) => e.type === 'cpl:zone' && e.detail.id === 'meadow' && e.detail.from === 'village' && e.detail.r === 220 && e.detail.source === 'v174zonesMeadow'));
  const s3 = Z.state();
  ok('상태 — version 174 · errors 0 · hookErrors 0 · meadow 훅 전부 true · built true · enters 1 · builds 1',
    s3.version === 174 && s3.errors === 0 && s3.hookErrors === 0 && s3.built === true && s3.active === 'meadow' && s3.zone === '햇살 들판' && s3.meadow.enters === 1 && s3.meadow.builds === 1 &&
    Object.keys(s3.meadow.hooked).every((k) => s3.meadow.hooked[k] === true), s3.meadow.hooked);
}

/* ================================================================ [4] 포탈 · 키 · 카드 · WorldHub */
section('[4] 포탈 게이트(컨텍스트/키) · 카드 클릭 · WorldHub/월드 맵 · 서리 설원 병행');
{
  const winClick = ENV.listeners.win.find((l) => l.type === 'click');
  const docClick = ENV.listeners.doc.find((l) => l.type === 'click' && l.cap === true);
  const docClickBubble = ENV.listeners.doc.filter((l) => l.type === 'click' && l.cap === false).pop();
  const docPtr = ENV.listeners.doc.filter((l) => l.type === 'pointerdown').pop();
  const winKey = ENV.listeners.win.filter((l) => l.type === 'keydown').pop();
  ok('캡처 리스너 등록 — window click(cap) · pointerdown(document,cap) · keydown(window,cap) · 버블 doc click',
    !!winClick && winClick.cap === true && !!docClick && docClick.cap === true && !!docPtr && docPtr.cap === true && !!winKey && winKey.cap === true && !!docClickBubble && docClickBubble.cap === false);
  Fd.player.x = 0; Fd.player.z = 52;
  let stopped = 0;
  winKey.fn({ code: 'KeyE', key: 'e', target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { stopped++; } });
  ok('E 키(캡처) — 포탈 앞에서 마을 귀환 · 전파 차단 · active null · 플레이어 원좌표(3,6) 복구',
    Z.currentZone() === null && stopped === 1 && Fd.player.x === 3 && Fd.player.z === 6, { active: Z.currentZone(), x: Fd.player.x, z: Fd.player.z });
  Z.enterZone('meadow'); Fd.player.x = 0; Fd.player.z = 46;
  let blocked2 = 0;
  winKey.fn({ code: 'KeyE', key: 'e', target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { blocked2++; } });
  ok('E 키 — 포탈 밖(스폰)에서는 가로채지 않음 · meadow 유지', Z.currentZone() === 'meadow' && blocked2 === 0);
  Fd.player.x = 0; Fd.player.z = 52;
  const btnEl = { closest(s) { return s === '#btnContext' ? {} : null; } };
  docPtr.fn({ target: btnEl, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
  ok('컨텍스트 버튼 pointerdown(캡처) — 포탈 앞이면 마을 귀환', Z.currentZone() === null && Fd.player.x === 3);
  /* meadow 카드 클릭 (window 캡처) */
  const card = { getAttribute(s) { return s === 'data-v174-zone' ? 'meadow' : null; }, closest(s) { return s === '#worldMapModal' ? card : null; } };
  let stoppedC = 0;
  winClick.fn({ target: { closest(s) { return s === '[data-v174-zone="meadow"]' ? card : null; } }, preventDefault() {}, stopPropagation() { stoppedC++; } });
  ok('meadow 카드 클릭(캡처) — WorldHub 닫고 enterZone("meadow") · 전파 차단', Z.currentZone() === 'meadow' && ENV.D.WorldHub.closed >= 1 && stoppedC === 1);
  /* cpl:world — WorldHub 내부 enterWorld 로 다른 월드 선택 시 자동 해제(좌표는 유지) */
  Fd.player.x = 0; Fd.player.z = 46;
  const worldL = ENV.listeners.win.filter((l) => l.type === 'cpl:world').pop();
  worldL.fn({ detail: { id: 'forest', source: 'worldHub', theme: 'forest' } });
  ok('cpl:world(다른 월드) — meadow 자동 해제 · keepPosition(플레이어 좌표 유지) · 마을 가시성 복구 · meadow 그룹 hidden',
    Z.currentZone() === null && Fd.player.z === 46 && ENV.village.visible === true && scene.fog === ENV.fog0 && GROUP.visible === false && Fd.occluders.length === 0);
  /* WorldHub API 래핑 */
  const wh = ENV.win.WorldHub;
  const viaHub = wh.enterWorld('meadow', {});
  ok('WorldHub.enterWorld("meadow") 래퍼 → enterZone 위임', viaHub && viaHub.ok === true && viaHub.id === 'meadow' && Z.currentZone() === 'meadow');
  const viaOther = wh.enterWorld('plaza', {});
  ok('WorldHub.enterWorld("plaza") — meadow 해제 후 원본 enterWorld 로 위임(via orig-enter)', viaOther.via === 'orig-enter' && Z.currentZone() === null && ENV.village.visible === true);
  /* fastTravel */
  Z.enterZone('meadow');
  const ft = W.fastTravel('plaza');
  ok('fastTravel(마을 POI) — meadow 해제 후 원본 빠른 이동 위임', ft.via === 'village' && ft.id === 'plaza' && Z.currentZone() === null);
  const ft2 = W.fastTravel('meadow');
  ok('fastTravel("meadow") → 햇살 들판 진입', ft2.ok === true && ft2.id === 'meadow' && Z.currentZone() === 'meadow');
  const ft3 = W.fastTravel('v174meadow');
  ok('fastTravel("v174meadow") 별칭 → already 재진입(빌드 0)', ft3.ok === true && ft3.id === 'meadow' && ft3.already === true && Z.state().meadow.builds === 1);
  /* 월드 맵 열기 래퍼 → 카드 주입 */
  ENV.D.UI.arcade.openWorldMap();
  ok('openWorldMap 래퍼 — #worldMapList 에 햇살 들판 워프 카드 주입(data-v174-zone · harvest_basket.webp · r=220m · 대형 들판 · is-here)',
    ENV.D.UI.arcade._opened === 1 && /data-v174-zone="meadow"/.test(ENV.els.worldMapList._html) && /v63-wm-card/.test(ENV.els.worldMapList._html) &&
    /harvest_basket\.webp/.test(ENV.els.worldMapList._html) && /r=220m · 대형 들판/.test(ENV.els.worldMapList._html) && /is-here/.test(ENV.els.worldMapList._html) && /v174z-new/.test(ENV.els.worldMapList._html));
  /* snow 클릭 캡처 시 meadow 먼저 해제 */
  const snowCard = { getAttribute(s) { return s === 'data-v173-zone' ? 'snow' : null; } };
  winClick.fn({ target: { closest(s) { return s === '[data-v173-zone]' ? snowCard : null; } }, preventDefault() {}, stopPropagation() {} });
  ok('서리 카드 클릭 전(window 캡처) — meadow 활성이면 먼저 해제(스냅샷 정합) · 마을 복구', Z.currentZone() === null && ENV.village.visible === true && scene.fog === ENV.fog0 && GROUP.visible === false);
  /* v173 서리 설원과 병행 */
  const snowR = Z.enterZone('snow');
  ok('병행 ① — enterZone("snow") → 서리 설원 active · meadow 그룹 hidden', snowR.ok === true && snowR.id === 'snow' && Z.currentZone() === 'snow' && !GROUP.visible);
  const backM = Z.enterZone('meadow');
  ok('병행 ② — 서리 active 중 enterZone("meadow") → 서리 자동 이탈 후 햇살 들판(서리 그룹 hidden)',
    backM.ok === true && backM.id === 'meadow' && Z.currentZone() === 'meadow' && GROUP.visible === true &&
    scene.children.find((c) => c.name === 'v173Zone-snow').visible === false && scene.fog.density === 0.0052);
  const vOut = Z.enterZone('village');
  ok('병행 ③ — enterZone("village") = meadow 이탈 · 마을 복구', vOut.ok === true && vOut.id === 'village' && vOut.from === 'meadow' && Z.currentZone() === null && ENV.village.visible === true);
  /* v173 snow 카드 doc 캡처는 meadow 가 없을 때만 snow 로 진입 */
  Z.enterZone('snow');
  ok('병행 ④ — v173 서리 API 정상 동작 유지 (snowStats 존재 · snow active)', Z.snowStats() && Z.snowStats().drawCalls === 15 && Z.currentZone() === 'snow');
  Z.leaveZone({ silent: true });
  ok('병행 ⑤ — 서리 leaveZone 후 마을 복구 · meadow 상태 오염 0', Z.currentZone() === null && ENV.village.visible === true && Z.state().meadow.errors === 0 && scene.fog === ENV.fog0);
  /* 월드허브 카드 주입 */
  ENV.els.v153WhGrid._html = ''; ENV.els.v153WhGrid.innerHTML = ''; ENV.els.v153WhGrid._hasMeadow = false; ENV.els.v153WhGrid._hasSnow = false;
  wh.open();
  ok('WorldHub.open 래퍼 — #v153WhGrid 에 햇살 들판 카드 1장 주입 · 신규 대형 들판 · r=220m · Lv.1~3 · v153-wh-card',
    (ENV.els.v153WhGrid._html.match(/data-v174-zone="meadow"/g) || []).length === 1 && /v153-wh-card/.test(ENV.els.v153WhGrid._html) && /r=220m · Lv\.1~3/.test(ENV.els.v153WhGrid._html) && /햇살 들판/.test(ENV.els.v153WhGrid._html));
  wh.open(); wh.renderCards();
  ok('WorldHub 중복 주입 0 — open/renderCards 여러 번 호출해도 meadow 카드 1장', (ENV.els.v153WhGrid._html.match(/data-v174-zone="meadow"/g) || []).length === 1);
  wh.close();
  winKey.fn({ code: 'KeyE', key: 'e', target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
  ok('포탈 밖 E 키(비활성) — 아무 일 없음', Z.currentZone() === null);
}

/* ================================================================ [5] 이탈 복구 · 재진입 · 멱등 */
section('[5] leaveZone 100% 복구 · 재진입 중복 빌드 0 · install 멱등');
{
  Fd.player.x = 3; Fd.player.z = 6; Fd.player.facing = 1.2; Fd.camYaw = 0.3; Fd.camDist = 12;
  Z.enterZone('meadow');
  const builtObj = Z.meadowStats();
  const nChildren = scene.children.length;
  Fd.player.x = 55; Fd.player.z = 70;
  const back = Z.leaveZone();
  ok('leaveZone — ok · id village · from meadow · 좌표 복구(3,6) · facing 1.2 · camYaw 0.3 · camDist 12',
    back.ok === true && back.id === 'village' && back.from === 'meadow' && Fd.player.x === 3 && Fd.player.z === 6 && Fd.player.facing === 1.2 && Fd.camYaw === 0.3 && Fd.camDist === 12, back);
  ok('복구 — Fog 객체 원본 동일 · 마을(집·하늘·야생) visible true · POND 원복 · 그룹 visible false · occluders 0',
    scene.fog === ENV.fog0 && ENV.village.visible === true && ENV.sky.visible === true && ENV.wildGroup.visible === true &&
    Fd.POND.x === -30 && Fd.POND.r === 6.2 && GROUP.visible === false && Fd.occluders.length === 0);
  ok('canWalk·pushOutSolid·findContext·wildUiPaused 원본 복귀 — ±100 밖 false · 마을 충돌 +77 · cafe · false',
    W.canWalk(219, 0) === false && W.canWalk(50, 50) === true && W.pushOutSolid(5, 6).join(',') === '82,83' && W.findContext().type === 'cafe' && W.wildUiPaused() === false);
  W.updateField(0.016, { x: 0, z: 0 });
  ok('이탈 뒤 첫 프레임 — 마을 톤(안개 9ed1ff · near 104 · far 430 · 태양 fff0cc 1.20 · 반구 0.30 · 노출 1.0) 100% 복구',
    scene.fog.color.getHex() === 0x9ed1ff && scene.fog.near === 104 && scene.fog.far === 430 && ENV.sun.color.getHex() === 0xfff0cc && ENV.sun.intensity === 1.20 && ENV.hemi.intensity === 0.30 && W.renderer.toneMappingExposure === 1.0);
  ok('이탈 뒤 — 컨텍스트 라벨·라벨·zoneInfo·미니맵 원본 동작(원본 호출 증가)', (() => {
    const c0 = ENV.D.UI._origCtxCalls || 0, l0 = ENV.D.UI._origLabelCalls || 0;
    ENV.D.UI.updateContextLabel(); ENV.D.UI.updateLabels();
    const z0 = ENV.D.UI.arcade.zoneInfo();
    return ENV.D.UI._origCtxCalls === c0 + 1 && ENV.D.UI._origLabelCalls === l0 + 1 && z0.id === 'field' && W.drawMinimap({}, 100) === 'village-minimap';
  })());
  /* 재진입 — 같은 그룹 재사용, 중복 빌드 0 */
  const again = Z.enterZone('meadow');
  ok('재진입 — 같은 그룹 재사용 · 씬 자식 수 동일 · 빌드 1회만 · stats 동일 · occluders 재등록 198',
    again.ok === true && scene.children.length === nChildren && Z.state().meadow.builds === 1 && JSON.stringify(Z.meadowStats()) === JSON.stringify(builtObj) && Fd.occluders.length === 198);
  ok('⚠️ 중복 enterZone("meadow") — already · 배너만 재표시 · 새 빌드 0', (() => { const r = Z.enterZone('meadow'); return r.ok === true && r.already === true && Z.state().meadow.builds === 1; })());
  ok('알 수 없는 구역 — unknown-zone · enterZone("village") = leaveZone', (() => { const r = Z.enterZone('zzz'); const v = Z.enterZone('village'); return r.ok === false && r.reason === 'unknown-zone' && v.ok === true && v.id === 'village' && Z.currentZone() === null; })());
  ok('포탈 밖 village enterZone — already-village', (() => { const r = Z.enterZone('village'); return r.ok === false && r.reason === 'already-village'; })());
  /* install 멱등 */
  const uvBefore = W.updateField;
  Z.install(); Z.install();
  Z.enterZone('meadow');
  ok('install 멱등 — updateField 래퍼 1겹 유지(__v174zm · __orig) · 재호출 시 frames 1 증가', (() => { const f0 = Z.state().meadow.frames; W.updateField(0.016, { x: 0, z: 0 }); const ok1 = W.updateField === uvBefore && W.updateField.__v174zm === true && Z.state().meadow.frames === f0 + 1; Z.leaveZone({ silent: true }); return ok1; })());
  const sf = Z.state();
  ok('상태 요약 — version 174 · errors 0 · hookErrors 0 · meadow.built true · leaves>0 · enters>0 · banners>0 · css true',
    sf.version === 174 && sf.errors === 0 && sf.hookErrors === 0 && sf.built === true && sf.meadow.built === true && sf.meadow.leaves > 0 && sf.meadow.enters > 0 && sf.meadow.banners > 0 && sf.css === true, { enters: sf.meadow.enters, leaves: sf.meadow.leaves, builds: sf.meadow.builds });
}

/* ================================================================ [6] 카드 HTML(순수) · CSS · aFade 폴백 */
section('[6] WorldHub · 월드 맵 카드 HTML(순수) · 배너 CSS · aFade 폴백');
{
  const ENV2 = makeEnv();
  const M2 = ENV2.M;
  const h0 = M2.hubCardHTML(false), h1 = M2.hubCardHTML(true);
  ok('hubCardHTML — data-v174-zone="meadow" · v153-wh-card · tag ready Lv.1~3 · 햇살 들판 · r=220m · Lv.1~3 · 현재 칩 토글 · v174m-sky 엠블럼 · data-world 없음',
    /data-v174-zone="meadow"/.test(h0) && /v153-wh-card/.test(h0) && /v153-wh-tag ready">Lv\.1~3</.test(h0) && /햇살 들판/.test(h0) && /r=220m · Lv\.1~3/.test(h0) &&
    !/v153-wh-cur/.test(h0) && /v153-wh-cur/.test(h1) && /current/.test(h1) && !/data-world=/.test(h0) && /v174m-sky/.test(h0) && /v153-wh-emblem/.test(h0));
  const w0 = M2.worldMapCardHTML(false), w1 = M2.worldMapCardHTML(true);
  ok('worldMapCardHTML — data-v174-zone="meadow" · v63-wm-card · harvest_basket.webp · v174z-new · r=220m · 대형 들판 · is-here 토글',
    /data-v174-zone="meadow"/.test(w0) && /v63-wm-card/.test(w0) && /harvest_basket\.webp/.test(w0) && /v174z-new/.test(w0) && /r=220m · 대형 들판/.test(w0) && !/is-here/.test(w0) && /is-here/.test(w1));
  ok('CSS 주입 — #v174zBanner 초록·골드 배너 · pointer-events none · max-height 560px 가로 대응 · v174z-new 칩',
    /v174zBanner/.test(SRC) && /pointer-events:none/.test(SRC) && /max-height:560px/.test(SRC) && /ffa28a|ffe28a/.test(SRC) && /v174z-new\{/.test(SRC) && ENV2.Z.state().css === true);
  ok('배너 — meadow 진입 시 햇살 들판 배너 innerHTML · 타이머 2.6초 · DOM 없이도 enterZone 무해',
    /2600/.test(SRC) && ENV2.Z.enterZone('meadow').ok === true && ENV2.Z.state().meadow.banners >= 1 &&
    ENV2.created.some((e) => /v174z-ban-name/.test(e.innerHTML) && /햇살 들판/.test(e.innerHTML) && /NEW ZONE · Lv\.1–3/.test(e.innerHTML)));
  /* aFade 폴백 — W._mkInstFade 가 없는 환경에서도 aFade 길이 === mesh.count */
  const ENV3 = makeEnv({ noFadeStub: true });
  const e3 = ENV3.Z.enterZone('meadow');
  let okF = !!e3 && e3.ok === true;
  const g3 = ENV3.scene.children.find((c) => c.name === 'v174Zone-meadow');
  if (g3) {
    let n = 0;
    g3.traverse((o) => {
      if (o.isInstancedMesh && /trees/.test(o.name)) {
        n++;
        const a = o.geometry.getAttribute('aFade');
        if (!a || a.count !== o.count || o.material.transparent !== true || typeof o.material.onBeforeCompile !== 'function') okF = false;
      }
    });
    okF = okF && n === 3;
  } else okF = false;
  ok('aFade 폴백 — W._mkInstFade 없이도 3단 나무 지오메트리에 aFade 생성(길이 === count) · 재질 transparent + onBeforeCompile', okF);
  ok('CSS 변수/클래스 접두어 v174z- 고유 — v173(z)- v171/z- v172/z- 클래스 무충돌', !/\b(v171|v172|v173)[a-z]*-\s*[a-z-]+\s*\{/.test(SRC.replace(/v174z/g, 'V174Z').replace(/v173zBanner|v173zone|v173/gi, 'X')));
}

/* ================================================================ 결과 */
console.log('\n==================================================');
console.log('v174-zones-meadow.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED: ' + FAILS.join(' | ')); process.exitCode = 1; }
