/* 🌲 v174 병렬 1 — 속삭임 숲(r=240m) + 달빛 연못(r=200m) 검증
   실행: node tests/v174-zones-fp.test.js   (Node + lib/three.min.js 실제 로드 · Chromium 0 · 스샷 0 · 결정적)

   [0] 문법 · index.html 로드 1줄 · 2D Sprite 0 · 기존 파일 규약
   [1] 레지스트리 승격(forest·pond playable) · heightAtForest/heightAtPond(순수) · planForest/planPond(순수·결정적)
   [2] buildForestZone + enterZone('forest') — 드로우콜 15(≤18) · 인스턴스 606 · 톤/높이/반딧불이/경계/포탈
   [3] buildPondZone + enterZone('pond') — 드로우콜 15(≤18) · 인스턴스 392 · 호수 r=68 · 징검다리 보행 · 달빛 톤
   [4] WorldHub/월드 맵 카드 · fastTravel/enterWorld 위임 · cpl:world · 글자/클릭/E 키 · 이탈 100% 복구 · v173 snow 호환
   [5] 카드 HTML(순수) · CSS 접두어 · 배너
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
const SRC = read('js/petland-v174-zones-fp.js');
const HTML = read('index.html');
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

/* ================================================================ [0] 문법 · 로드 */
section('[0] 문법 · index.html 로드 1줄 · 2D Sprite 0 · 기존 파일 규약');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v174-zones-fp.js', 'tests/v174-zones-fp.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 240); }
  }
  ok('node --check — 모듈 + 테스트 통과', syn, err);
  ok('index.html — petland-v174-zones-fp.js?v=184 정확히 1줄 · petland-v173-zones.js 뒤 · petland-v173-avatar.js 앞',
    (HTML.match(/petland-v174-zones-fp\.js\?v=184/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v173-zones.js?v=184') < HTML.indexOf('js/petland-v174-zones-fp.js?v=184') &&
    HTML.indexOf('js/petland-v174-zones-fp.js?v=184') < HTML.indexOf('js/petland-v173-avatar.js?v=184') &&
    HTML.indexOf('js/petland-v174-zones-fp.js?v=184') < HTML.indexOf('</body>'));
  ok('2D Sprite/SpriteMaterial 0 · InstancedMesh 사용 · FogExp2 사용 · 외부 요청/CDN 0',
    !/new\s+THREE\.Sprite\s*\(/.test(CODE) && !/SpriteMaterial/.test(CODE) &&
    /InstancedMesh/.test(CODE) && /FogExp2/.test(CODE) && !/https?:\/\//.test(CODE));
  ok('기존 파일 규약 — index.html 1줄 외 수정 0 (신규 모듈 독립)', (() => {
    const gd = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, stdio: 'pipe' }).toString().replace(/\n+$/, '').split('\n').filter(Boolean);
    const files = gd.map((l) => l.slice(3).trim());
    const V181 = ['js/petland-v173-quest-tame.js', 'js/petland-v174-zones-ruins.js', 'style-v173-quest-tame.css', 'tests/v173-quest-tame.test.js', 'tests/v174-zones-ruins.test.js', 'tests/v175-zone-qa.test.js', 'tests/v173-zones.test.js', 'tests/v174-zones-fp.test.js', 'tests/v174-zones-meadow.test.js', 'tests/v175-outer-mobs.test.js', 'tests/v181-ruins-chip.test.js']; /* v181 44695: 모카 칩 접기·고대 유적 밀도/안개·지역 알약 여백 */
    return files.every((f) => f === 'index.html' || f === 'js/petland-v174-zones-fp.js' || V181.indexOf(f) >= 0);
  })());
  ok('v173 원본 무수정 — D.Zones 를 확장(디스패처 교체)하고 snow/village 는 원본 위임', /Z\.enterZone\s*=\s*dispatchEnter/.test(SRC) && /origEnter\.apply/.test(SRC));
}

/* ================================================================ 공통: 테스트용 런타임 스텁 (v173 + v174 동시 로드) */
function mkEl(id) {
  const classes = new Set();
  return {
    id, innerHTML: '', textContent: '', offsetWidth: 40, style: {}, _attrs: {}, _html: '',
    classList: {
      add(c) { classes.add(c); }, remove(c) { classes.delete(c); }, contains(c) { return classes.has(c); },
      toggle(c, on) { if (on === undefined) { if (classes.has(c)) { classes.delete(c); return false; } classes.add(c); return true; } if (on) classes.add(c); else classes.delete(c); return !!on; }
    },
    setAttribute(k, v) { this._attrs[k] = v; }, getAttribute(k) { return this._attrs[k] != null ? this._attrs[k] : null; },
    addEventListener() {}, appendChild() {},
    querySelector(sel) {
      const m = /\[data-v174-zone="(\w+)"\]/.exec(sel || '');
      if (m) return this._html.indexOf('data-v174-zone="' + m[1] + '"') >= 0 ? { classList: { toggle() {} } } : null;
      const m2 = /\[data-v173-zone="(\w+)"\]/.exec(sel || '');
      if (m2) return this._html.indexOf('data-v173-zone="' + m2[1] + '"') >= 0 ? { classList: { toggle() {} } } : null;
      return null;
    },
    insertAdjacentHTML(pos, html) { this._html += html; this.innerHTML += html; }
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
  vm.runInContext(SRC173, sb, { filename: 'js/petland-v173-zones.js' });
  vm.runInContext(SRC, sb, { filename: 'js/petland-v174-zones-fp.js' });
  return { win, D, W, Z: D.Zones, V: D.Zones.V174, scene, village, sky, wildGroup, sun, hemi, amb, heroG, fog0, cam, party, els, doc, toasts, listeners, sb };
}

/* ================================================================ [1] 레지스트리 · 순수 함수 */
section('[1] 레지스트리 승격 · heightAtForest/heightAtPond · planForest/planPond (순수)');
const ENV0 = makeEnv();
{
  const Z = ENV0.Z, V = ENV0.V;
  const f = Z.getZone('forest'), p = Z.getZone('pond');
  ok('레지스트리 승격 — forest · pond status playable · playable true · r 240/200 · Lv 3~6 / 4~7',
    f.status === 'playable' && f.playable === true && f.r === 240 && f.lv.join('~') === '3~6' &&
    p.status === 'playable' && p.playable === true && p.r === 200 && p.lv.join('~') === '4~7');
  ok('spawn · portal — 숲 (0,46)/(0,52.5) ctxR 4.6 · 연못 (0,80)/(0,86.5) ctxR 4.6 · 라벨 마을로 귀환',
    f.spawn.x === 0 && f.spawn.z === 46 && f.spawn.facing === Math.PI && f.portal.x === 0 && f.portal.z === 52.5 && f.portal.ctxR === 4.6 && f.portal.ko === '마을로 귀환' &&
    p.spawn.x === 0 && p.spawn.z === 80 && p.spawn.facing === Math.PI && p.portal.x === 0 && p.portal.z === 86.5 && p.portal.ctxR === 4.6 && p.portal.ko === '마을로 귀환');
  ok('고유 팔레트 — 숲 에메랄드 안개(FogExp2 0.0066 · 하늘 1c5e46→6fc08e→dff5d0 · 햇살 f5ffd6) · 연못 남색 달빛(0.0060 · 080f2c→22386c→93a9dc · 은청 안개 7f9cd2)',
    f.palette && f.palette.fogDensity === 0.0066 && f.palette.skyTop === 0x1c5e46 && f.palette.skyMid === 0x6fc08e && f.palette.skyBot === 0xdff5d0 && f.palette.sun === 0xf5ffd6 &&
    p.palette && p.palette.fogDensity === 0.0060 && p.palette.skyTop === 0x080f2c && p.palette.skyMid === 0x22386c && p.palette.skyBot === 0x93a9dc && p.palette.fog === 0x7f9cd2);
  ok('다른 구역 보존 — snow ready · meadow/ruins planned 유지 · v173 API 는 Z.V174 로 확장(version 174)',
    Z.getZone('snow').status === 'ready' && Z.getZone('meadow').status === 'planned' && Z.getZone('ruins').playable === false && V.version === 174 && Z.V174 === V && ENV0.win.V174Zones === V);
  /* heightAtForest */
  const hf = V.heightAtForest;
  ok('heightAtForest — 스폰·포탈 광장 평탄(0) · 개울 중심이 둑보다 1m+ 낮음 · r>232 외곽 숲벽 20m+ · 결정적·유한',
    hf(0, 46) === 0 && hf(0, 52) === 0 && hf(60, V.streamZ(60)) < hf(60, V.streamZ(60) + 9) - 1.0 && hf(0, 260) > 18 && hf(0, 232) < 3 &&
    hf(55, 70) === hf(55, 70) && Number.isFinite(hf(123.4, -77.7)));
  /* heightAtPond */
  const hp = V.heightAtPond;
  ok('heightAtPond — 중앙 달빛 섬 1.35m · 호수 바닥 0 · 호숫가 완만(±1.5) · r>190 외곽 밤 숲벽 15m+ · 스폰 평탄',
    hp(0, 0) === 1.35 && hp(30, 30) === 0 && hp(0, -60) === 0 && Math.abs(hp(0, 75)) < 1.6 && hp(0, 220) > 15 && Math.abs(hp(0, 80)) < 0.05 && hp(30, -30) === hp(30, -30));
  /* planForest */
  const PL = V.planForest({ low: false });
  const C = PL.counts;
  ok('planForest — 고목 260(소150·중80·대30) · 이끼 바위 70 · 버섯 등불 56 · 고목 14 · 나무 아치 10 · 반딧불 140 · 군락 14',
    C.trees === 260 && C.treesSmall === 150 && C.treesMid === 80 && C.treesBig === 30 && C.rocks === 70 && C.mushrooms === 56 && C.logs === 14 && C.arches === 10 && C.fireflies === 140 && C.groves === 14, C);
  const allTrees = PL.treesBig.concat(PL.treesMid, PL.treesSmall);
  const ds = (t) => Math.abs(t.z - V.streamZ(t.x));
  ok('배치 제약 — 나무 전부 스폰 개활지(18m+)·개울(+7m)·경계(r<233) 밖 · y=heightAtForest 지형 밀착',
    allTrees.every((t) => Math.hypot(t.x, t.z - 46) >= 19 && ds(t) >= 7.9 && Math.hypot(t.x, t.z) <= 231.01) &&
    allTrees.every((t) => Math.abs(t.y - hf(t.x, t.z)) < 0.011));
  ok('고목 3단 스케일 — 소 0.48~0.68 · 중 0.86~1.12 · 대 1.32~1.7 · 고목 y 도 heightAtForest', (() => {
    const cs = allTrees.concat(PL.rocks, PL.mushrooms, PL.logs).every((t) => Math.abs(t.y - hf(t.x, t.z)) < 0.011);
    return PL.treesSmall.every((t) => t.s >= 0.48 && t.s <= 0.68) && PL.treesMid.every((t) => t.s >= 0.86 && t.s <= 1.12) && PL.treesBig.every((t) => t.s >= 1.32 && t.s <= 1.7) && cs;
  })());
  const PL2 = V.planForest({ low: false });
  ok('planForest 결정성 — 같은 시드 두 번 완전 동일', JSON.stringify(PL2.counts) === JSON.stringify(C) && PL2.treesBig[0].x === PL.treesBig[0].x && PL2.mushrooms[5].z === PL.mushrooms[5].z);
  const LOWF = V.planForest({ low: true });
  ok('planForest 저사양(low) 60% 캡 — 고목 156 · 바위 42 · 버섯 34 · 고목 8 · 아치 6 · 반딧불 96 · 군락 9',
    LOWF.counts.trees === 156 && LOWF.counts.rocks === 42 && LOWF.counts.mushrooms === 34 && LOWF.counts.logs === 8 && LOWF.counts.arches === 6 && LOWF.counts.fireflies === 96 && LOWF.counts.groves === 9, LOWF.counts);
  /* planPond */
  const PP = V.planPond({ low: false });
  const PC = PP.counts;
  ok('planPond — 징검다리 돌 24 · 연꽃/수련 72 · 버드나무 44 · 밤 등불 19 · 갈대 64 · 별가루 150',
    PC.stones === 24 && PC.lotus === 72 && PC.willows === 44 && PC.lanterns === 19 && PC.reeds === 64 && PC.stardust === 150, PC);
  ok('징검다리 돌 — 남쪽 호숫가 z=70 → z=12.5 (2.5m 간격) · x=stoneLineX(z) 위 · 2.4m 보행 회랑 안',
    PP.stones.length === 24 && PP.stones[0].z === 70 && PP.stones[23].z === 12.5 &&
    PP.stones.every((s) => Math.abs(s.x - V.stoneLineX(s.z)) < 0.011 && s.s >= 0.86 && s.s <= 1.06));
  ok('연꽃 군락 — 호수 안(r 11~65) · 징검다리 회랑(±3.6m) 회피 · y 수면 0.1', PP.lotus.every((l) => { const r = Math.hypot(l.x, l.z); return r >= 10.5 && r <= 65 && Math.abs(l.x - V.stoneLineX(l.z)) >= 3.55 && l.y === 0.1; }));
  ok('버드나무 — 호숫가 밖(r>72.5) · 입구 진입로(|x|<9,z>58) 회피 · 경계 안(r≤188) · y=heightAtPond', PP.willows.every((w) => Math.hypot(w.x, w.z) > 72.5 && Math.hypot(w.x, w.z) <= 188 && !(Math.abs(w.x) < 9 && w.z > 58) && Math.abs(w.y - hp(w.x, w.z)) < 0.011));
  ok('밤 등불 관문 — 호수 둘레 13 + 입구 길 양쪽 6(±4.6 · z 70/76/82) · 포탈 기단 5.2m 밖', (() => {
    const path = PP.lanterns.filter((l) => Math.abs(Math.abs(l.x) - 4.6) < 0.001);
    return PP.lanterns.length === 19 && path.length === 6 && path.every((l) => [70, 76, 82].indexOf(l.z) >= 0) &&
      PP.lanterns.every((l) => Math.hypot(l.x - 0, l.z - 86.5) >= 5.2);
  })());
  ok('갈대 — 호숫가 얕은 둑(r 68.4~72.2) · 입구 진입로 회피', PP.reeds.every((r) => { const rr = Math.hypot(r.x, r.z); return rr >= 68.3 && rr <= 72.3 && !(Math.abs(r.x) < 6 && r.z > 62); }));
  const PP2 = V.planPond({ low: false });
  ok('planPond 결정성 — 같은 시드 두 번 완전 동일', JSON.stringify(PP2.counts) === JSON.stringify(PC) && PP2.stones[5].x === PP.stones[5].x && PP2.lotus[9].z === PP.lotus[9].z);
  const LOWP = V.planPond({ low: true });
  ok('planPond 저사양(low) — 징검다리 돌 24 유지(보행 필수) · 연꽃 43 · 버드나무 26 · 갈대 38 · 별가루 96 · 등불 19 유지',
    LOWP.counts.stones === 24 && LOWP.counts.lanterns === 19 && LOWP.counts.lotus === 43 && LOWP.counts.willows === 26 && LOWP.counts.reeds === 38 && LOWP.counts.stardust === 96, LOWP.counts);
}

/* ================================================================ [2] 속삭임 숲 */
section('[2] buildForestZone + enterZone("forest") — 드로우콜 15(≤18) · 인스턴스 606 · 톤/높이/반딧불이/경계/포탈');
const ENV = makeEnv();
const Z = ENV.Z, V = ENV.V, W = ENV.W, Fd = W.field, scene = ENV.scene;
let FOREST_GROUP = null, FOREST_STATS = null;
{
  ok('초기 — currentZone() null · canWalk 원본(±100) · findContext 원본(cafe)', Z.currentZone() === null && W.canWalk(80, 0) === true && W.canWalk(150, 0) === false && W.findContext().type === 'cafe');
  const ENTER = V.enterZone('forest');
  ok('enterZone("forest") — ok · id forest · r 240 · built true · stats 반환', ENTER && ENTER.ok === true && ENTER.id === 'forest' && ENTER.r === 240 && ENTER.built === true && !!ENTER.stats, { ok: ENTER.ok, id: ENTER.id, r: ENTER.r });
  const st = ENTER.stats || {}; FOREST_STATS = st;
  ok('스탯 — 본 패스 드로우콜 15(≤18) · InstancedMesh 9콜 · 인스턴스 606 · 삼각형 5만대 · 그림자 캐스터 7',
    st.drawCalls === 15 && st.drawCalls <= 18 && st.meshes === 15 && st.instancedMeshes === 9 && st.instances === 606 && st.triangles > 40000 && st.triangles < 80000 && st.shadowCasters === 7, { dc: st.drawCalls, im: st.instancedMeshes, inst: st.instances, tris: st.triangles, sc: st.shadowCasters });
  ok('스탯 perMesh — treesSmall 150 · treesMid 80 · treesBig 30 · rocks 70 · logs 14 · arches 10 · mushrooms 56 · fireflies 140',
    st.perMesh.treesSmall === 150 && st.perMesh.treesMid === 80 && st.perMesh.treesBig === 30 && st.perMesh.rocks === 70 && st.perMesh.logs === 14 && st.perMesh.arches === 10 && st.perMesh.mushrooms === 56 && st.perMesh.fireflies === 140 && st.playRadius === 239 && st.radius === 240);
  FOREST_GROUP = scene.children.find((c) => c.name === 'v174Zone-forest');
  ok('씬에 구역 그룹 1개 · visible true · 마을(집·하늘·야생) visible false · 태양/반구/앰비언트/히어로/동반펫 유지',
    !!FOREST_GROUP && FOREST_GROUP.visible === true && ENV.village.visible === false && ENV.sky.visible === false && ENV.wildGroup.visible === false &&
    ENV.sun.visible === true && ENV.hemi.visible === true && ENV.amb.visible === true && ENV.heroG.visible === true && ENV.party[0].pet.group.visible === true);
  const insts = []; FOREST_GROUP.traverse((o) => { if (o.isInstancedMesh) insts.push(o); });
  const instSum = insts.reduce((a, m) => a + m.count, 0);
  const names = insts.map((m) => m.name).join(',');
  ok('InstancedMesh 9개 — 고목 3단·이끼바위·고목·관문아치·버섯줄기·버섯갓·반딧불이 · 인스턴스 합계 606 = 스탯',
    insts.length === 9 && instSum === 606 && /treesSmall/.test(names) && /treesMid/.test(names) && /treesBig/.test(names) && /rocks/.test(names) && /logs/.test(names) && /arches/.test(names) && /mushStems/.test(names) && /mushCaps/.test(names) && /fireflies/.test(names), { n: insts.length, sum: instSum });
  const ff = insts.find((m) => m.name === 'v174forest_fireflies');
  ok('반딧불이 입자 1콜(140) · DynamicDrawUsage · 발광 갓(버섯 등불)은 인스턴스 컬러(호박/녹금)',
    !!ff && ff.count === 140 && ff.instanceMatrix.usage === THREE.DynamicDrawUsage &&
    !!insts.find((m) => m.name === 'v174forest_mushCaps') && !!insts.find((m) => m.name === 'v174forest_mushCaps').instanceColor);
  const bigT = insts.find((m) => m.name === 'v174forest_treesBig');
  ok('거대 고목 지오메트리 — 버텍스 컬러(뿌리·줄기·수관 5덩이) 단일 지오메트리 · 3단 공유 · 높이 9m+', (() => {
    const pa = bigT && bigT.geometry.attributes.position; let maxY = 0;
    if (pa) for (let i = 0; i < pa.count; i++) maxY = Math.max(maxY, pa.getY(i));
    return !!bigT && bigT.material.vertexColors === true && bigT.geometry.attributes.color && bigT.geometry.attributes.color.count > 400 && maxY > 9 &&
      insts.find((m) => m.name === 'v174forest_treesMid').geometry === bigT.geometry && insts.find((m) => m.name === 'v174forest_treesSmall').geometry === bigT.geometry;
  })());
  let nonInst = 0, skyMesh = null, terrainMesh = null, streamMesh = null, portalMeshes = [];
  FOREST_GROUP.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh) nonInst++;
    if (o.name === 'v174forest_sky') skyMesh = o;
    if (o.name === 'v174forest_terrain') terrainMesh = o;
    if (o.name === 'v174forest_stream') streamMesh = o;
    if (/_portal(Base|Ring|Disc)$/.test(o.name || '')) portalMeshes.push(o.name);
  });
  ok('직접 메시 6 = 스카이 돔 + 지형(버텍스 컬러) + 숲속 개울 + 포탈(기단·링·문) → 9+6=15콜',
    nonInst === 6 && !!skyMesh && !!terrainMesh && !!streamMesh && portalMeshes.length === 3);
  ok('지형 정점 높이 = heightAtForest — 스폰 정점 0 · 개울 바닥 음수 · 외곽(r>260) +20 이상 · 노멀 위쪽(+y)', (() => {
    const pa = terrainMesh.geometry.attributes.position; let okH = true, inner0 = false, streamMin = 0, outerMax = 0;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
      if (Math.abs(y - V.heightAtForest(x, z)) > 1e-3) okH = false;
      if (x === 0 && z === 0) inner0 = true;
      streamMin = Math.min(streamMin, y);
      if (Math.hypot(x, z) > 262) outerMax = Math.max(outerMax, y);
    }
    return okH && inner0 && streamMin < -1.0 && outerMax > 20 && terrainMesh.geometry.attributes.normal.getY(30) > 0.7 && !!terrainMesh.geometry.attributes.color;
  })());
  ok('숲속 개울 리본 — 정점 130(65단×2) · 지형 개울 중심선 위 · 반투명 물 재질', streamMesh.geometry.attributes.position.count === 130 && streamMesh.material.transparent === true && streamMesh.material.opacity > 0.7 && streamMesh.geometry.boundingSphere.radius > 150);
  ok('스카이 돔 반경 400 < 카메라 far 560 · frustumCulled false · 전용 셰이더', skyMesh.geometry.parameters.radius === 400 && skyMesh.frustumCulled === false && skyMesh.material.uniforms && skyMesh.material.uniforms.top.value.getHex() === 0x1c5e46);

  /* 활성 상태 */
  ok('active forest · 플레이어 스폰(0,46) · facing PI · fog = FogExp2(0x9fd9b4 · 0.0066) · POND 무력화',
    Z.currentZone() === 'forest' && V.currentZone() === 'forest' && Z.isActive('forest') === true && Z.isActive('pond') === false &&
    Fd.player.x === 0 && Fd.player.z === 46 && Fd.player.facing === Math.PI && scene.fog instanceof THREE.FogExp2 && scene.fog.density === 0.0066 && scene.fog.color.getHex() === 0x9fd9b4 && Fd.POND.x === 99999);
  ok('진입 즉시 톤 — 태양 0xf5ffd6/1.06 · 반구 0xd9f7d8/0x4a7a52/0.56 · 앰비언트 0xcff0d0/0.06 · 노출 1.0',
    ENV.sun.color.getHex() === 0xf5ffd6 && ENV.sun.intensity === 1.06 && ENV.hemi.color.getHex() === 0xd9f7d8 && ENV.hemi.groundColor.getHex() === 0x4a7a52 && ENV.hemi.intensity === 0.56 &&
    ENV.amb.color.getHex() === 0xcff0d0 && ENV.amb.intensity === 0.06 && W.renderer.toneMappingExposure === 1.0);
  ok('구역 고유 태양 각도 — 숲 az 0.95rad · elev 0.62rad 고정: 태양 = 플레이어 + (16.8, 17.4, 16.8) 근사 · 그림자 타깃 = 플레이어', (() => {
    const ox = Math.cos(0.62) * Math.sin(0.95) * 30, oy = Math.sin(0.62) * 30, oz = Math.cos(0.62) * Math.cos(0.95) * 30;
    return Math.abs(ENV.sun.position.x - (0 + ox)) < 0.06 && Math.abs(ENV.sun.position.y - oy) < 0.06 && Math.abs(ENV.sun.position.z - (46 + oz)) < 0.06 &&
      Math.abs(ENV.sun.target.position.x - 0) < 0.06 && Math.abs(ENV.sun.target.position.z - 46) < 0.06;
  })());
  ok('경계 충돌 — canWalk: 중심·r<239 true · r≥239 false · 마을 ±100 밖(200)도 통과',
    W.canWalk(0, 0) === true && W.canWalk(200, -100) === true && W.canWalk(239.5, 0) === false && W.canWalk(0, -239.5) === false);
  ok('마을 충돌 무시(pushOutSolid 통과) — 숲에서 마을 바위/울타리에 밀리지 않음', W.pushOutSolid(5, 6).join(',') === '5,6');
  ok('findContext — 포탈 밖 null(마을 카페 문맥 숨김) · 포탈 4.6m 안 v174portal [마을로 귀환]', (() => {
    Fd.player.x = 10; Fd.player.z = 20; const a = W.findContext();
    Fd.player.x = 0; Fd.player.z = 52; const b = W.findContext();
    Fd.player.x = 0; Fd.player.z = 46;
    return a === null && b && b.type === 'v174portal' && b.zone === 'forest' && b.name === '마을로 귀환';
  })());
  const pi = Z.portalInfo();
  ok('portalInfo — 포탈(0, 52.5) · ctxR 4.6 · 스폰 거리 6.5m = 범위 밖', pi && pi.zone === 'forest' && pi.x === 0 && pi.z === 52.5 && pi.r === 4.6 && pi.inRange === false && pi.dist === 6.5, pi);

  /* updateField 래퍼 */
  const before = ff.instanceMatrix.array.slice(0, 16);
  W.updateField(0.016, { x: 0, z: 0 });
  ok('마을 몬스터 완전 정지 — W.wildUiPaused 래퍼: 숲 active 면 true', W.wildUiPaused() === true);
  ok('안전구역 경계 토스트 차단 — 숲에서는 “안전 구역” 안내는 걸러지고 다른 토스트는 통과', (() => {
    const n0 = ENV.toasts.length; ENV.D.UI.toast('안전 구역 밖이에요 — 몬스터가 다가와요!', 'warn'); const filtered = ENV.toasts.length === n0;
    ENV.D.UI.toast('일반 안내', 'good'); return filtered && ENV.toasts.length === n0 + 1;
  })());
  ok('updateField 래퍼 — 원본이 덮어쓴 마을 톤을 숲 톤으로 되돌림 (안개 9fd9b4/0.0066 · 태양 f5ffd6/1.06 · 노출 1.0)',
    scene.fog.color.getHex() === 0x9fd9b4 && scene.fog.density === 0.0066 && ENV.sun.color.getHex() === 0xf5ffd6 && ENV.sun.intensity === 1.06 && W.renderer.toneMappingExposure === 1.0 && ENV.hemi.intensity === 0.56);
  Fd.player.x = 60; Fd.player.z = 100;
  W.updateField(0.016, { x: 0, z: 0 });
  ok('히어로 y = p.y + heightAtForest(x,z) · 동반 펫도 숲 지형 높이 (60,100)',
    Math.abs(ENV.heroG.position.y - V.heightAtForest(60, 100)) < 1e-6 && Math.abs(V.heightAtForest(60, 100)) > 0.2 &&
    Math.abs(ENV.party[0].pet.group.position.y - (0.1 + V.heightAtForest(1, 46))) < 1e-6, { heroY: ENV.heroG.position.y, h: V.heightAtForest(60, 100) });
  ok('원본이 매 프레임 visible=true 로 덮어쓴 야생 그룹 → 래퍼가 다시 숨김 · 마을 boothLayer DOM 숨김', ENV.wildGroup.visible === false && Fd.boothLayer.style.display === 'none');
  ok('반딧불이 인스턴스 행렬이 프레임마다 갱신됨 (1콜 유지)', !before.every((v, i) => v === ff.instanceMatrix.array[i]) && ff.count === 140);
  ok('스카이 돔 = 플레이어 추적(반경 400 < far 560) · 히어로 높이도 새 위치 기준', skyMesh.position.x === 60 && skyMesh.position.z === 100 && Math.abs(ENV.heroG.position.y - V.heightAtForest(60, 100)) < 1e-6);
  Fd.player.x = 0; Fd.player.z = 46; W.updateField(0.016, { x: 0, z: 0 });

  /* UI 래퍼 */
  Fd.player.x = 0; Fd.player.z = 52;
  ENV.D.UI.updateContextLabel();
  ok('컨텍스트 라벨(래퍼) — 포탈 앞 [마을로 귀환] 표시 · data-type=v174portal · 원본 호출 0',
    ENV.els.btnContext.classList.contains('show') && /마을로 귀환/.test(ENV.els.btnContext.innerHTML) && ENV.els.btnContext.getAttribute('data-type') === 'v174portal' && !ENV.D.UI._origCtxCalls);
  Fd.player.x = 0; Fd.player.z = 46; ENV.D.UI.updateContextLabel();
  ok('컨텍스트 라벨 — 포탈 밖이면 숨김', !ENV.els.btnContext.classList.contains('show'));
  ENV.D.UI.updateLabels();
  ok('마을 POI·야생 라벨 래퍼 — 숲에서 마을 라벨 전부 opacity 0 · 원본 호출 0',
    ENV.D.UI._poiEls.every((q) => q.el.style.opacity === '0') && ENV.D.UI._wildEls[0].style.opacity === '0' && !ENV.D.UI._origLabelCalls);
  const zi = ENV.D.UI.arcade.zoneInfo();
  ok('지역 칩 zoneInfo(래퍼) — 속삭임 숲 · id forest · 일차 유지', zi.id === 'forest' && zi.zone === '속삭임 숲' && zi.text === '속삭임 숲 · 2일차' && zi.day === 2);
  const mctx = { calls: 0, clearRect() { this.calls++; }, save() {}, beginPath() {}, arc() { this.calls++; }, fill() {}, stroke() {}, restore() {}, clip() {}, fillRect() { this.calls++; }, moveTo() {}, lineTo() {} };
  W.drawMinimap(mctx, 192);
  ok('미니맵 래퍼 — 숲에서는 숲 지도(개울·군락·포탈·플레이어 점) 그림 · return undefined', mctx.calls > 8);
  ok('cpl:zone 이벤트 브로드캐스트 — enter 시 {id:forest, from:village, r:240}', (ENV.win._dispatched || []).some((e) => e.type === 'cpl:zone' && e.detail.id === 'forest' && e.detail.r === 240 && e.detail.from === 'village' && e.detail.source === 'v174zones'));
}

/* ================================================================ [3] 달빛 연못 */
section('[3] buildPondZone + enterZone("pond") — 드로우콜 15(≤18) · 인스턴스 392 · 호수 r=68 · 징검다리 보행 · 달빛 톤');
let POND_GROUP = null, POND_STATS = null;
{
  const ENTER = V.enterZone('pond');
  ok('enterZone("pond") — 숲에서 바로 전환 ok · id pond · r 200 · built true', ENTER && ENTER.ok === true && ENTER.id === 'pond' && ENTER.r === 200 && ENTER.built === true, { ok: ENTER.ok, id: ENTER.id });
  const st = ENTER.stats || {}; POND_STATS = st;
  ok('스탯 — 본 패스 드로우콜 15(≤18) · InstancedMesh 7콜 · 인스턴스 392 · 삼각형 2만대 · 그림자 캐스터 4',
    st.drawCalls === 15 && st.drawCalls <= 18 && st.meshes === 15 && st.instancedMeshes === 7 && st.instances === 392 && st.triangles > 15000 && st.triangles < 45000 && st.shadowCasters === 4, { dc: st.drawCalls, im: st.instancedMeshes, inst: st.instances, tris: st.triangles, sc: st.shadowCasters });
  ok('스탯 perMesh — stones 24 · lotus 72 · willows 44 · lanterns 19 · reeds 64 · stardust 150 · lakeRadius 68', st.perMesh.stones === 24 && st.perMesh.lotus === 72 && st.perMesh.willows === 44 && st.perMesh.lanterns === 19 && st.perMesh.reeds === 64 && st.perMesh.stardust === 150 && st.lakeRadius === 68 && st.playRadius === 199);
  POND_GROUP = scene.children.find((c) => c.name === 'v174Zone-pond');
  ok('씬에 연못 그룹 visible true · 숲 그룹 visible false · 마을(집·하늘·야생) false · 태양/히어로/동반펫 유지',
    !!POND_GROUP && POND_GROUP.visible === true && FOREST_GROUP.visible === false && ENV.village.visible === false && ENV.sun.visible === true && ENV.heroG.visible === true);
  const insts = []; POND_GROUP.traverse((o) => { if (o.isInstancedMesh) insts.push(o); });
  const instSum = insts.reduce((a, m) => a + m.count, 0);
  const names = insts.map((m) => m.name).join(',');
  ok('InstancedMesh 7개 — 징검다리 돌·연꽃·버드나무·등불기둥·등불구슬·갈대·별가루 · 인스턴스 합계 392 = 스탯',
    insts.length === 7 && instSum === 392 && /stones/.test(names) && /lotus/.test(names) && /willows/.test(names) && /lanternPosts/.test(names) && /lanternOrbs/.test(names) && /reeds/.test(names) && /stardust/.test(names), { n: insts.length, sum: instSum });
  const sd = insts.find((m) => m.name === 'v174pond_stardust');
  ok('별가루/반딧불 입자 1콜(150) · DynamicDrawUsage · 등불 구슬은 골드 인스턴스 컬러',
    !!sd && sd.count === 150 && sd.instanceMatrix.usage === THREE.DynamicDrawUsage &&
    !!insts.find((m) => m.name === 'v174pond_lanternOrbs') && !!insts.find((m) => m.name === 'v174pond_lanternOrbs').instanceColor);
  let nonInst = 0, skyMesh = null, terrainMesh = null, waterMesh = null, moonMesh = null, rimMesh = null, portalMeshes = [];
  POND_GROUP.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh) nonInst++;
    if (o.name === 'v174pond_sky') skyMesh = o;
    if (o.name === 'v174pond_terrain') terrainMesh = o;
    if (o.name === 'v174pond_water') waterMesh = o;
    if (o.name === 'v174pond_moonReflect') moonMesh = o;
    if (o.name === 'v174pond_shallowRim') rimMesh = o;
    if (/_portal(Base|Ring|Disc)$/.test(o.name || '')) portalMeshes.push(o.name);
  });
  ok('직접 메시 8 = 스카이 돔 + 지형 + 월광 호수(r=68) + 얕은 둑 + 달빛 반사 + 포탈 3 → 7+8=15콜',
    nonInst === 8 && !!skyMesh && !!terrainMesh && !!waterMesh && !!moonMesh && !!rimMesh && portalMeshes.length === 3);
  ok('중앙 월광 호수 반경 68m · 지형 정점 높이 = heightAtPond(호수 0 · 중앙 섬 1.35 · 외곽 +15) · 노멀 +y', (() => {
    const pa = terrainMesh.geometry.attributes.position; let okH = true, isletTop = 0;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
      if (Math.abs(y - V.heightAtPond(x, z)) > 1e-3) okH = false;
      if (Math.hypot(x, z) < 6) isletTop = Math.max(isletTop, y);
    }
    return waterMesh.geometry.parameters.radius === 68 && okH && isletTop > 1.3 && terrainMesh.geometry.attributes.normal.getY(30) > 0.7 && !!terrainMesh.geometry.attributes.color;
  })());
  ok('스카이 돔 = 깊은 남색 달빛 하늘(0x080f2c 정점부) · 반경 400', skyMesh.geometry.parameters.radius === 400 && skyMesh.material.uniforms.top.value.getHex() === 0x080f2c);

  ok('active pond · 스폰 (0,80) facing PI · fog = FogExp2(0x7f9cd2 · 0.0060) · POND 무력화',
    Z.currentZone() === 'pond' && Fd.player.x === 0 && Fd.player.z === 80 && Fd.player.facing === Math.PI && scene.fog instanceof THREE.FogExp2 && scene.fog.density === 0.006 && scene.fog.color.getHex() === 0x7f9cd2 && Fd.POND.x === 99999);
  ok('진입 즉시 톤 — 달빛 태양 0xcfe0ff/0.98 · 반구 0xbfd2ff/0x2a3a62/0.52 · 앰비언트 0xb8c8ff/0.07 · 노출 0.93',
    ENV.sun.color.getHex() === 0xcfe0ff && ENV.sun.intensity === 0.98 && ENV.hemi.color.getHex() === 0xbfd2ff && ENV.hemi.groundColor.getHex() === 0x2a3a62 && ENV.hemi.intensity === 0.52 &&
    ENV.amb.color.getHex() === 0xb8c8ff && ENV.amb.intensity === 0.07 && W.renderer.toneMappingExposure === 0.93);
  ok('보행 판정 — 호숫가·외곽 땅 true · 호수 물(30,30) false · 징검다리 회랑(0,40) true · 달빛 섬(0,5) true · 경계 r≥199 false',
    W.canWalk(0, 80) === true && W.canWalk(30, 30) === false && W.canWalk(25, 20) === false && W.canWalk(0, 40) === true && W.canWalk(0, 5) === true && W.canWalk(0, 150) === true && W.canWalk(0, 199.5) === false && W.canWalk(0, -199.5) === false);
  ok('마을 충돌 무시 · findContext — 포탈 앞(0,86) v174portal [마을로 귀환] · 멀리 null', (() => {
    const p0 = W.pushOutSolid(5, 6).join(',') === '5,6';
    Fd.player.x = 0; Fd.player.z = 86; const a = W.findContext();
    Fd.player.x = 40; Fd.player.z = 120; const b = W.findContext();
    return p0 && a && a.type === 'v174portal' && a.zone === 'pond' && a.name === '마을로 귀환' && b === null;
  })());
  Fd.player.x = 0; Fd.player.z = 80;
  const pi = Z.portalInfo();
  ok('portalInfo — 포탈(0, 86.5) · 스폰 거리 6.5m = 범위 밖', pi && pi.zone === 'pond' && pi.x === 0 && pi.z === 86.5 && pi.r === 4.6 && pi.inRange === false && pi.dist === 6.5, pi);

  const before = sd.instanceMatrix.array.slice(0, 16);
  Fd.player.x = 0; Fd.player.z = 80; W.updateField(0.016, { x: 0, z: 0 });
  ok('updateField 래퍼 — 연못 톤 유지(0x7f9cd2/0.0060 · 태양 cfe0ff/0.98 · 노출 0.93) · 히어로 y=heightAtPond(0,80)', scene.fog.color.getHex() === 0x7f9cd2 && scene.fog.density === 0.006 && ENV.sun.color.getHex() === 0xcfe0ff && ENV.sun.intensity === 0.98 && W.renderer.toneMappingExposure === 0.93 && Math.abs(ENV.heroG.position.y - V.heightAtPond(0, 80)) < 1e-6);
  ok('별가루 인스턴스 행렬 프레임마다 갱신 · 달빛 반사 opacity 맥동 · 원본 야생 visible 덮어쓰기 다시 숨김', !before.every((v, i) => v === sd.instanceMatrix.array[i]) && ENV.wildGroup.visible === false);
  const sx = V.stoneLineX(40);
  Fd.player.x = sx; Fd.player.z = 40; W.updateField(0.016, { x: 0, z: 0 });
  ok('징검다리 돌 위 — 히어로 y=0.5 (수면 위 돌 높이)', Math.abs(ENV.heroG.position.y - 0.5) < 1e-6, ENV.heroG.position.y);
  Fd.player.x = 0; Fd.player.z = 0; W.updateField(0.016, { x: 0, z: 0 });
  ok('중앙 달빛 섬 — 히어로 y=1.35', Math.abs(ENV.heroG.position.y - 1.35) < 1e-6, ENV.heroG.position.y);
  Fd.player.x = 0; Fd.player.z = 100; W.updateField(0.016, { x: 0, z: 0 });
  ok('호숫가 언덕 — 히어로 y=heightAtPond(0,100)', Math.abs(ENV.heroG.position.y - V.heightAtPond(0, 100)) < 1e-6 && Math.abs(V.heightAtPond(0, 100)) > 0.05);
  const zi = ENV.D.UI.arcade.zoneInfo();
  ok('지역 칩 zoneInfo — 달빛 연못 · id pond · phase 달빛', zi.id === 'pond' && zi.zone === '달빛 연못' && zi.phase === '달빛' && zi.text === '달빛 연못 · 2일차');
  const mctx = { calls: 0, clearRect() { this.calls++; }, save() {}, beginPath() {}, arc() { this.calls++; }, fill() {}, stroke() {}, restore() {}, clip() {}, fillRect() { this.calls++; }, moveTo() {}, lineTo() {} };
  W.drawMinimap(mctx, 192);
  ok('미니맵 래퍼 — 연못에서는 호수·달빛 섬·징검다리·포탈·플레이어 점 그림', mctx.calls > 30);
  ok('cpl:zone 브로드캐스트 — pond r=200 · from forest', (ENV.win._dispatched || []).some((e) => e.type === 'cpl:zone' && e.detail.id === 'pond' && e.detail.r === 200 && e.detail.from === 'forest'));
}

/* ================================================================ [4] 카드 · 위임 · 이탈 복구 · v173 호환 */
section('[4] WorldHub/월드 맵 카드 · fastTravel/enterWorld 위임 · cpl:world · 클릭/E 키 · 이탈 100% 복구 · v173 snow 호환');
{
  /* 현재 ENV 는 pond active. 이탈 복구 검증 */
  Fd.player.x = 3; Fd.player.z = 6; Fd.player.facing = 1.2; Fd.camYaw = 0.3; Fd.camDist = 12;
  const beforeLeaves = V.state().leaves;
  const back = Z.leaveZone();
  ok('leaveZone(pond) — ok · id village · from pond · 좌표(3,6)·facing 1.2·camYaw 0.3·camDist 12 복구',
    back.ok === true && back.id === 'village' && back.from === 'pond' && back.ko === '달빛 연못' && Fd.player.x === 3 && Fd.player.z === 6 && Fd.player.facing === 1.2 && Fd.camYaw === 0.3 && Fd.camDist === 12 && V.state().leaves === beforeLeaves + 1, back);
  ok('복구 — Fog 객체 원본 동일 · 마을(집·하늘·야생) visible true · POND 원복 · 숲·연못 그룹 visible false',
    scene.fog === ENV.fog0 && ENV.village.visible === true && ENV.sky.visible === true && ENV.wildGroup.visible === true && Fd.POND.x === -30 && Fd.POND.r === 6.2 &&
    FOREST_GROUP.visible === false && POND_GROUP.visible === false);
  ok('canWalk·pushOutSolid 원본 복귀 — ±100 밖 false · 마을 충돌 +77 그대로 · findContext cafe · wildUiPaused false',
    W.canWalk(219, 0) === false && W.canWalk(50, 50) === true && W.pushOutSolid(5, 6).join(',') === '82,83' && W.findContext().type === 'cafe' && W.wildUiPaused() === false);
  W.updateField(0.016, { x: 0, z: 0 });
  ok('이탈 뒤 첫 프레임 — 마을 톤(안개 9ed1ff · near 104 · 태양 fff0cc 1.20 · 노출 1.0) 100% 복구',
    scene.fog.color.getHex() === 0x9ed1ff && scene.fog.near === 104 && scene.fog.far === 430 && ENV.sun.color.getHex() === 0xfff0cc && ENV.sun.intensity === 1.20 && ENV.hemi.intensity === 0.30 && W.renderer.toneMappingExposure === 1.0);
  ok('이탈 뒤 — 컨텍스트 라벨·라벨·zoneInfo 원본 동작 복귀', (() => {
    const c0 = ENV.D.UI._origCtxCalls || 0, l0 = ENV.D.UI._origLabelCalls || 0;
    ENV.D.UI.updateContextLabel(); ENV.D.UI.updateLabels(); const z0 = ENV.D.UI.arcade.zoneInfo();
    return ENV.D.UI._origCtxCalls === c0 + 1 && ENV.D.UI._origLabelCalls === l0 + 1 && z0.id === 'field';
  })());

  /* 재진입 — 같은 그룹 재사용, 중복 빌드 0 */
  const nChildren = scene.children.length, b0 = V.state().builds;
  const again = V.enterZone('forest');
  ok('재진입 — 같은 그룹 재사용 · 씬 자식 수 동일 · 새 빌드 0 · stats 동일',
    again.ok === true && scene.children.length === nChildren && V.state().builds === b0 && JSON.stringify(V.forestStats()) === JSON.stringify(FOREST_STATS) && JSON.stringify(V.pondStats()) === JSON.stringify(POND_STATS));
  ok('⚠️ 중복 enterZone("forest") — already · 배너만 재표시 · 새 빌드 0', (() => { const r = V.enterZone('forest'); return r.ok === true && r.already === true && V.state().builds === b0; })());
  ok('planned 구역(meadow) enterZone — ok false · reason not-built · active 유지(forest) · 안내 토스트', (() => {
    const r = Z.enterZone('meadow');
    return r.ok === false && r.reason === 'not-built' && Z.currentZone() === 'forest' && ENV.toasts.some((t) => /햇살 들판/.test(t.t));
  })());
  ok('알 수 없는 구역 — unknown-zone · enterZone("village") = leaveZone', (() => {
    const r = Z.enterZone('zzz'); const v = Z.enterZone('village');
    return r.ok === false && r.reason === 'unknown-zone' && v.ok === true && v.id === 'village' && Z.currentZone() === null;
  })());

  /* v173 snow 호환 — 디스패처가 v173 으로 위임 */
  const s1 = Z.enterZone('snow');
  ok('v173 snow 호환 — Z.enterZone("snow") → v173 위임 ok · currentZone snow · isActive(snow) · snowStats 드로우콜 15',
    s1.ok === true && s1.id === 'snow' && Z.currentZone() === 'snow' && Z.isActive('snow') === true && Z.isActive('forest') === false && Z.snowStats() && Z.snowStats().drawCalls === 15, { ok: s1.ok, id: s1.id });
  W.updateField(0.016, { x: 0, z: 0 });
  ok('snow 활성 중 updateField — v173 설원 톤(안개 bfdcf2/0.0072) 유지 · 우리 zoneFrame 은 개입하지 않음', scene.fog.color.getHex() === 0xbfdcf2 && scene.fog.density === 0.0072);
  const s2 = V.enterZone('pond');
  ok('snow → pond 바로 전환 — ok · currentZone pond · 설원 복구 후 연못 진입 · v173 currentZone null', s2.ok === true && Z.currentZone() === 'pond' && Z.isActive('snow') === false && Z.isActive('pond') === true);
  W.updateField(0.016, { x: 0, z: 0 });
  ok('전환 뒤 첫 프레임 — 연못 톤 유지 · 설원 그룹 visible false', scene.fog.color.getHex() === 0x7f9cd2 && scene.fog.density === 0.006 && scene.children.find((c) => c.name === 'v173Zone-snow').visible === false);
  Z.leaveZone({ silent: true });
  ok('연못 → 마을 복구 — 좌표(3,6) · Fog 원본 · 마을 visible true', Fd.player.x === 3 && Fd.player.z === 6 && scene.fog === ENV.fog0 && ENV.village.visible === true);

  /* enterZone 별칭 */
  ok('별칭 — v174forest / v174-forest / v174pond / v174-pond 모두 진입', (() => {
    const a = Z.enterZone('v174forest'); const okA = a.ok === true && a.id === 'forest';
    Z.leaveZone({ silent: true });
    const b = Z.enterZone('v174-pond'); const okB = b.ok === true && b.id === 'pond';
    Z.leaveZone({ silent: true });
    return okA && okB;
  })());
  ok('cafe 모드에서 enterZone — not-field 반환', (() => {
    ENV.D.app.mode = 'cafe'; const r = V.enterZone('forest'); ENV.D.app.mode = 'field';
    return r.ok === false && r.reason === 'not-field';
  })());

  /* 이벤트: 리스너 등록 */
  const capClicks = ENV.listeners.doc.filter((l) => l.type === 'click' && l.cap === true);
  const docClick = capClicks[capClicks.length - 1];                 /* v173 다음에 등록된 v174 캡처 리스너 */
  const bubClicks = ENV.listeners.doc.filter((l) => l.type === 'click' && l.cap === false);
  const docBubble = bubClicks[bubClicks.length - 1];
  const ptrs = ENV.listeners.doc.filter((l) => l.type === 'pointerdown');
  const docPtr = ptrs[ptrs.length - 1];
  const keys = ENV.listeners.win.filter((l) => l.type === 'keydown');
  const winKey = keys[keys.length - 1];
  ok('캡처 리스너 등록 — click · pointerdown(document) · keydown(window) · 버블 click(WorldHub 동기 주입)', !!docClick && docClick.cap === true && !!docPtr && docPtr.cap === true && !!winKey && winKey.cap === true && !!docBubble && docBubble.cap === false);

  /* WorldHub 카드 주입 (v173 snow 카드 + 우리 2장) */
  ENV.els.v153WhGrid._html = ''; ENV.els.v153WhGrid.innerHTML = '';
  ENV.win.WorldHub.open();
  ok('WorldHub.open — #v153WhGrid 에 속삭임 숲·달빛 연못 카드 각 1장(v173 snow 카드도 1장) · v153-wh-card · r=240m · Lv.3~6',
    (ENV.els.v153WhGrid._html.match(/data-v174-zone="forest"/g) || []).length === 1 && (ENV.els.v153WhGrid._html.match(/data-v174-zone="pond"/g) || []).length === 1 &&
    (ENV.els.v153WhGrid._html.match(/data-v173-zone="snow"/g) || []).length === 1 && /v153-wh-card/.test(ENV.els.v153WhGrid._html) && /r=240m · Lv\.3~6/.test(ENV.els.v153WhGrid._html) && /r=200m · Lv\.4~7/.test(ENV.els.v153WhGrid._html));
  ENV.win.WorldHub.open(); ENV.win.WorldHub.renderCards();
  ok('WorldHub 중복 주입 0 — open/renderCards 여러 번 호출해도 카드 각 1장', (ENV.els.v153WhGrid._html.match(/data-v174-zone="forest"/g) || []).length === 1 && (ENV.els.v153WhGrid._html.match(/data-v174-zone="pond"/g) || []).length === 1);
  ENV.win.WorldHub.close();

  /* 월드 맵 카드 주입 */
  ENV.D.UI.arcade.openWorldMap();
  ok('openWorldMap 래퍼 — #worldMapList 에 숲·연못 워프 카드 주입(forest_badge.webp · moonflower.webp · v174z-new · 신규 대형 구역)',
    ENV.D.UI.arcade._opened === 1 && /data-v174-zone="forest"/.test(ENV.els.worldMapList._html) && /data-v174-zone="pond"/.test(ENV.els.worldMapList._html) &&
    /forest_badge\.webp/.test(ENV.els.worldMapList._html) && /moonflower\.webp/.test(ENV.els.worldMapList._html) && /v174z-new/.test(ENV.els.worldMapList._html) && /r=200m · 신규 대형 구역/.test(ENV.els.worldMapList._html));
  ENV.D.UI.arcade.openWorldMap();
  ok('월드 맵 카드 중복 주입 0', (ENV.els.worldMapList._html.match(/data-v174-zone="forest"/g) || []).length === 1 && (ENV.els.worldMapList._html.match(/data-v174-zone="pond"/g) || []).length === 1);

  /* 카드 클릭(캡처) → 즉시 워프 */
  let inWorldMap = false;
  const card = { getAttribute(s) { return s === 'data-v174-zone' ? 'pond' : null; }, closest(s) { return s === '#worldMapModal' ? (inWorldMap ? card : null) : null; } };
  const evt = { target: { closest(s) { return s === '[data-v174-zone]' ? card : null; } }, preventDefault() {}, stopPropagation() {} };
  docClick.fn(evt);
  ok('구역 카드 클릭(캡처) — WorldHub 닫고 enterZone("pond") · currentZone pond', Z.currentZone() === 'pond' && ENV.D.WorldHub.closed >= 1);
  /* v173 snow 카드 클릭은 우리 핸들러가 가로채지 않음 */
  const cardSnow = { getAttribute(s) { return s === 'data-v174-zone' ? 'snow' : null; }, closest() { return null; } };
  docClick.fn({ target: { closest(s) { return s === '[data-v174-zone]' ? cardSnow : null; } }, preventDefault() {}, stopPropagation() {} });
  ok('v174 핸들러 — 알 수 없는 카드 id(snow)는 무시 · pond 유지', Z.currentZone() === 'pond');

  /* E 키 · 포인터 */
  Fd.player.x = 0; Fd.player.z = 86;
  let stopped = 0;
  winKey.fn({ code: 'KeyE', key: 'e', target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { stopped++; } });
  ok('E 키(캡처) — 연못 포탈 앞에서 마을 귀환 · 전파 차단 · active null · 플레이어 원좌표(3,6) 복구', Z.currentZone() === null && stopped === 1 && Fd.player.x === 3 && Fd.player.z === 6, { active: Z.currentZone(), x: Fd.player.x, z: Fd.player.z });
  V.enterZone('forest'); Fd.player.x = 0; Fd.player.z = 46;
  let blocked = 0;
  winKey.fn({ code: 'KeyE', key: 'e', target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { blocked++; } });
  ok('E 키 — 포탈 밖(스폰)에서는 가로채지 않음 · 숲 유지', Z.currentZone() === 'forest' && blocked === 0);
  Fd.player.x = 0; Fd.player.z = 52;
  const btnEl = { closest(s) { return s === '#btnContext' ? {} : null; } };
  docPtr.fn({ target: btnEl, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
  ok('컨텍스트 버튼 pointerdown(캡처) — 숲 포탈 앞이면 마을 귀환', Z.currentZone() === null && Fd.player.x === 3);
  Fd.player.x = 30; Fd.player.z = 10;
  docPtr.fn({ target: btnEl, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
  ok('컨텍스트 버튼 pointerdown — 포탈 밖이면 무시(마을에 그대로)', Z.currentZone() === null);

  /* cpl:world — WorldHub 다른 월드(테마 forest 포함) 선택 시 구역 자동 해제 */
  V.enterZone('forest');
  Fd.player.x = 0; Fd.player.z = 46;
  const worldL = ENV.listeners.win.find((l) => l.type === 'cpl:world' && l.fn.toString().indexOf('cpl:world') >= 0) || ENV.listeners.win.filter((l) => l.type === 'cpl:world').pop();
  worldL.fn({ detail: { id: 'forest', source: 'worldHub', theme: 'forest' } });
  ok('cpl:world(WorldHub 테마 forest = 에메랄드 숲) — 우리 구역 자동 해제 · keepPosition(좌표 유지) · 마을 가시성 복구',
    Z.currentZone() === null && Fd.player.z === 46 && ENV.village.visible === true && scene.fog === ENV.fog0, { active: Z.currentZone(), z: Fd.player.z });

  /* fastTravel 위임 */
  const ft = W.fastTravel('v174forest');
  ok('fastTravel("v174forest") → 숲 진입', ft.ok === true && ft.id === 'forest' && Z.currentZone() === 'forest');
  const ft2 = W.fastTravel('forest');
  ok('fastTravel("forest") = 마을 POI — 우리 구역 해제 후 원본 마을 빠른 이동 위임(via village)', ft2.via === 'village' && ft2.id === 'forest' && Z.currentZone() === null);
  const ft3 = W.fastTravel('v174pond');
  ok('fastTravel("v174pond") → 연못 진입', ft3.ok === true && ft3.id === 'pond' && Z.currentZone() === 'pond');
  const ft4 = W.fastTravel('pond');
  ok('fastTravel("pond") = 마을 POI — 우리 구역 해제 후 원본 위임', ft4.via === 'village' && ft4.id === 'pond' && Z.currentZone() === null);
  const fs = W.fastTravel('v173snow');
  ok('fastTravel("v173snow") → v173 설원 진입(디스패처 체인)', fs.ok === true && fs.id === 'snow' && Z.currentZone() === 'snow');
  Z.leaveZone({ silent: true });

  /* WorldHub.enterWorld 위임 — 기존 테마 월드 'forest' 는 건드리지 않음 */
  const viaOurs = ENV.win.WorldHub.enterWorld('v174pond', {});
  ok('WorldHub.enterWorld("v174pond") → 연못 진입', viaOurs && viaOurs.ok === true && viaOurs.id === 'pond' && Z.currentZone() === 'pond');
  const viaTheme = ENV.win.WorldHub.enterWorld('forest', {});
  ok('WorldHub.enterWorld("forest") — 에메랄드 숲 테마 전환은 원본으로 위임(via orig-enter) · 우리 구역 해제', viaTheme.via === 'orig-enter' && viaTheme.id === 'forest' && Z.currentZone() === null);
  const viaSnow = ENV.win.WorldHub.enterWorld('snow', {});
  ok('WorldHub.enterWorld("snow") → v173 설원 위임', viaSnow && viaSnow.ok === true && viaSnow.id === 'snow' && Z.currentZone() === 'snow');
  Z.leaveZone({ silent: true });
  ENV.win.WorldHub.go('v174forest', {});
  ok('WorldHub.go("v174forest") → 숲 진입', Z.currentZone() === 'forest');
  Z.leaveZone({ silent: true });

  /* install 멱등 */
  const uvBefore = W.updateField;
  V.install(); V.install();
  V.enterZone('forest');
  ok('install 멱등 — updateField 래퍼 1겹 유지(__v174z · __orig.__v173z) · 재호출 시 frames 1 증가', (() => {
    const f0 = V.state().frames; W.updateField(0.016, { x: 0, z: 0 });
    const ok1 = W.updateField === uvBefore && W.updateField.__v174z === true && W.updateField.__orig && W.updateField.__orig.__v173z === true && V.state().frames === f0 + 1;
    Z.leaveZone({ silent: true });
    return ok1;
  })());
  ok('상태 요약 — version 174 · errors 0 · hookErrors 0 · built forest/pond true · leaves>0',
    V.state().version === 174 && V.state().errors === 0 && V.state().hookErrors === 0 && V.state().built.forest === true && V.state().built.pond === true && V.state().leaves > 0, V.state());
}

/* ================================================================ [5] 카드 HTML(순수) · CSS */
section('[5] 카드 HTML(순수) · CSS 접두어 · 배너');
{
  const ENV2 = makeEnv();
  const V2 = ENV2.V;
  const hf0 = V2.forestHubCardHTML(false), hf1 = V2.forestHubCardHTML(true);
  const hp0 = V2.pondHubCardHTML(false), hp1 = V2.pondHubCardHTML(true);
  ok('forestHubCardHTML — data-v174-zone="forest" · 속삭임 숲 · r=240m · Lv.3~6 · v153-wh-card · 현재 칩 토글 · data-world 없음',
    /data-v174-zone="forest"/.test(hf0) && /속삭임 숲/.test(hf0) && /r=240m · Lv\.3~6/.test(hf0) && /v153-wh-card/.test(hf0) && !/v153-wh-cur/.test(hf0) && /v153-wh-cur/.test(hf1) && /current/.test(hf1) && !/data-world=/.test(hf0) && /v153-wh-emblem/.test(hf0) && /v174f-sky/.test(hf0));
  ok('pondHubCardHTML — data-v174-zone="pond" · 달빛 연못 · r=200m · Lv.4~7 · 현재 칩 토글 · v174p-sky', /data-v174-zone="pond"/.test(hp0) && /달빛 연못/.test(hp0) && /r=200m · Lv\.4~7/.test(hp0) && /v153-wh-card/.test(hp0) && !/v153-wh-cur/.test(hp0) && /v153-wh-cur/.test(hp1) && /current/.test(hp1) && /v174p-sky/.test(hp0));
  const wf0 = V2.forestWorldMapCardHTML(false), wf1 = V2.forestWorldMapCardHTML(true);
  const wp0 = V2.pondWorldMapCardHTML(false), wp1 = V2.pondWorldMapCardHTML(true);
  ok('forestWorldMapCardHTML — v63-wm-card · data-v174-zone="forest" · forest_badge.webp · v174z-new · 신규 대형 구역 · is-here 토글',
    /data-v174-zone="forest"/.test(wf0) && /v63-wm-card/.test(wf0) && /forest_badge\.webp/.test(wf0) && /v174z-new/.test(wf0) && /r=240m · 신규 대형 구역/.test(wf0) && !/is-here/.test(wf0) && /is-here/.test(wf1));
  ok('pondWorldMapCardHTML — v63-wm-card · data-v174-zone="pond" · moonflower.webp · v174z-new · r=200m · 신규 대형 구역 · is-here 토글',
    /data-v174-zone="pond"/.test(wp0) && /v63-wm-card/.test(wp0) && /moonflower\.webp/.test(wp0) && /v174z-new/.test(wp0) && /r=200m · 신규 대형 구역/.test(wp0) && !/is-here/.test(wp0) && /is-here/.test(wp1));
  ok('hubCardsHTML / worldMapCardsHTML — 현재 구역 카드에만 current / is-here', (V2.hubCardsHTML('pond').match(/v153-wh-cur/g) || []).length === 1 && (V2.hubCardsHTML(null).match(/v153-wh-cur/g) || []).length === 0 &&
    /data-v174-zone="forest"/.test(V2.hubCardsHTML('pond')) && /data-v174-zone="pond"/.test(V2.hubCardsHTML('pond')) &&
    (V2.worldMapCardsHTML('forest').match(/is-here/g) || []).length === 1 && (V2.worldMapCardsHTML(null).match(/is-here/g) || []).length === 0);
  ok('CSS 주입 — #v174zBanner 슬레이트+골드 · pointer-events none · max-height 560px 가로 대응 · 2.6초 배너 · v174z- 접두어 전용',
    /v174zBanner/.test(SRC) && /pointer-events:none/.test(SRC) && /max-height:560px/.test(SRC) && /e7c873/.test(SRC) && /2600/.test(SRC) && !/\b(v171|v172|v173|v175)[a-z]*-[a-z]+\s*\{/.test(SRC));
  ok('배너 — DOM 없이도 enterZone 무해 · CSS 주입 상태 true (state.css)', V2.state().css === true && V2.enterZone('pond').ok === true && V2.state().banners >= 1);
}

/* ================================================================ 결과 */
console.log('\n==================================================');
console.log('v174-zones-fp.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED: ' + FAILS.join(' | ')); process.exitCode = 1; }
