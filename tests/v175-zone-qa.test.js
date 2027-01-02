/* 🔍 v175 병렬 1 — 7/7 구역 전환·포탈·q1~q8 전수 체크 & 버그 수정 회귀 검증
   실행: node tests/v175-zone-qa.test.js   (Node + lib/three.min.js 실제 로드 · Chromium 0 · 스샷 0 · 결정적)

   실제 로드 순서(index.html 과 동일):
     js/petland-v173-zones.js → js/petland-v174-zones-fp.js → js/petland-v174-zones-meadow.js
     → js/petland-v173-quest-tame.js → js/petland-v174-zones-ruins.js

   [0] 문법 · index.html 로드 순서 · 수정 파일 규약(4구역 js + 신규 테스트)
   [1] 7대 구역 상호 전환 스트레스 (village·meadow·forest·pond·snow·ruins + dungeon 미개방)
       — 모든 쌍 × 20회: Z.enterZone / W.fastTravel / WorldHub.enterWorld / 카드 클릭
       — FogExp2 객체·색·밀도 / sun 색·세기·각도·타깃 / hemi·amb·exposure / 마을 visible / wildUiPaused / heightAt(누수 0) / 포탈
   [2] 포탈 E키·pointerdown · 미개방 안내 · cpl:world · 카드 중복 0 · 빌드 1회 · 씬 자식 고정 · occluder 정리 · install 멱등
   [3] 고유 톤·배너·UI 정합 — 배너 1개만 · 이전 배너 off · 컨텍스트 버튼 잔상 0(테이밍 시도 포함) · zoneInfo · minimap · labels · 안전구역 토스트
   [4] q1~q8 메인 퀘스트 완주 — 실제 모듈 경로 + 보상 정확(EXP/코인/간식/뽑기권/티켓/재료) + 해금 플래그 + localStorage 저장/불러오기 + q7 대체 경로 2종
   [5] 발견·수정한 버그 2건 회귀 — ① 카드 클릭 전환이 이전 구역 모듈을 정리하지 못하던 문제(단일 활성) ② 햇살 들판에서 미개방 dungeon enterZone 시 들판을 이탈하던 문제

   ※ 수정 파일: js/petland-v173-zones.js · js/petland-v174-zones-fp.js · js/petland-v174-zones-meadow.js · js/petland-v174-zones-ruins.js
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
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 400))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 700)); }
}
function section(t) { console.log('\n' + t); }

const FILES = {
  z173: 'js/petland-v173-zones.js',
  fp: 'js/petland-v174-zones-fp.js',
  meadow: 'js/petland-v174-zones-meadow.js',
  ruins: 'js/petland-v174-zones-ruins.js',
  qt: 'js/petland-v173-quest-tame.js'
};
const SRC = {
  z173: read(FILES.z173), fp: read(FILES.fp), meadow: read(FILES.meadow), ruins: read(FILES.ruins), qt: read(FILES.qt)
};
const HTML = read('index.html');

/* ================================================================ [0] 문법 · 로드 · 파일 규약 */
section('[0] 문법 · index.html 로드 순서 · 수정 파일 규약');
{
  let syn = true, err = '';
  for (const f of [FILES.z173, FILES.fp, FILES.meadow, FILES.ruins, FILES.qt, 'tests/v175-zone-qa.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 240); }
  }
  ok('node --check — 4구역 모듈 + QuestTame + 신규 테스트 통과', syn, err);
  const i173 = HTML.indexOf('js/petland-v173-zones.js?v=185');
  const ifp = HTML.indexOf('js/petland-v174-zones-fp.js?v=185');
  const imeadow = HTML.indexOf('js/petland-v174-zones-meadow.js?v=185');
  const iqt = HTML.indexOf('js/petland-v173-quest-tame.js?v=185');
  const iruins = HTML.indexOf('js/petland-v174-zones-ruins.js?v=185');
  ok('index.html — 5개 모듈 각 1줄 · 실제 로드 순서(v173 → fp → meadow → quest-tame → ruins) 유지 · 캐시버스터 그대로',
    i173 > 0 && ifp > i173 && imeadow > ifp && iqt > imeadow && iruins > iqt && iruins < HTML.indexOf('</body>') &&
    [FILES.z173, FILES.fp, FILES.meadow, FILES.qt, FILES.ruins].every((f) => (HTML.match(new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\?v=185', 'g')) || []).length === 1));
  ok('버그 수정 마커 — 3개 모듈 카드 클릭이 전체 디스패처(Z.enterZone / D.Zones.enterZone)로 위임 · meadow 미개방 유지 가드',
    /Zsnow\.enterZone\('snow'/.test(SRC.z173) && /Z\.enterZone\(id, \{ via: viaCard \}\)/.test(SRC.fp) &&
    /Z\.enterZone\('meadow', \{ via: viaMeadow \}\)/.test(SRC.meadow) && /Z\.enterZone\('ruins', \{ via: viaRuins \}\)/.test(SRC.ruins) &&
    /myActive === 'meadow' && z\.playable !== false/.test(SRC.meadow));
  ok('수정 파일 규약 — 기준 24a1b36 이후 변경은 4구역 js + 신규 테스트뿐 (index.html · QuestTame · CSS 무변경)', (() => {
    try {
      const BASE = '24a1b36';
      /* v176 통합: 이 브랜치 자체 커밋(507397a)의 변경 범위만 검사 — 타 브랜치 머지·캐시버스터 승격은 제외 */
      const TIP = '507397a';
      const allowed = new Set([FILES.z173, FILES.fp, FILES.meadow, FILES.ruins, 'tests/v175-zone-qa.test.js']);
      const committed = execFileSync('git', ['diff', '--name-only', BASE + '..' + TIP], { cwd: ROOT, stdio: 'pipe' }).toString().replace(/\n+$/, '').split('\n').filter(Boolean);
      const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], { cwd: ROOT, stdio: 'pipe' }).toString().replace(/\n+$/, '').split('\n').filter(Boolean);
      /* v181 44695: 모카 칩 접기(quest-tame js/css) · 고대 유적 밀도/안개(ruins js) · 지역 알약 여백 · 가드 테스트 갱신 */
      const V181 = ['js/petland-v173-quest-tame.js', 'js/petland-v174-zones-ruins.js', 'style-v173-quest-tame.css', 'tests/v173-quest-tame.test.js', 'tests/v174-zones-ruins.test.js', 'tests/v175-zone-qa.test.js', 'tests/v173-zones.test.js', 'tests/v174-zones-fp.test.js', 'tests/v174-zones-meadow.test.js', 'tests/v175-outer-mobs.test.js', 'tests/v181-ruins-chip.test.js'];
      for (const f of V181) allowed.add(f);
      const files = Array.from(new Set(committed.concat(untracked)));
      return files.length > 0 && files.every((f) => allowed.has(f));
    } catch (e) { return false; }
  })());
}

/* ================================================================ 공통 하네스 — 4구역 모듈 + QuestTame 실제 로드 */
function mkEl(id) {
  const classes = new Set();
  return {
    id, innerHTML: '', textContent: '', offsetWidth: 40, _attrs: {}, _html: '', style: {},
    classList: {
      add(c) { classes.add(c); }, remove(c) { classes.delete(c); }, contains(c) { return classes.has(c); },
      toggle(c, on) { if (on === undefined) { if (classes.has(c)) { classes.delete(c); return false; } classes.add(c); return true; } if (on) classes.add(c); else classes.delete(c); return !!on; }
    },
    setAttribute(k, v) { this._attrs[k] = v; }, getAttribute(k) { return this._attrs[k] != null ? this._attrs[k] : null; },
    addEventListener() {}, appendChild() {},
    querySelector(sel) {
      const m = /^\[([a-z0-9-]+)(?:="([^"]*)")?\]$/.exec(sel || '');
      if (!m) return null;
      const attr = m[1], val = m[2];
      const re = val != null ? new RegExp(attr + '="' + val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"') : new RegExp(attr + '=');
      return re.test(this._html) ? { classList: { toggle() {} } } : null;
    },
    insertAdjacentHTML(pos, html) { this._html += html; this.innerHTML += html; }
  };
}
function makeStorage(seed) { const store = Object.assign({}, seed || {}); return { store, getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } }; }

function makeEnv(opts) {
  opts = opts || {};
  const storage = opts.storage || makeStorage();
  const SAVE_KEY = 'cube-pet-land-v37-save';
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

  const st = { enterDungeonCalls: 0, exitDungeonCalls: 0, saves: 0, loads: 0, xpGrants: [], gearUps: 0 };

  const W = {
    field: {
      scene, player: { x: 3, z: 6, y: 0, facing: 1.2, vx: 0, vz: 0, vy: 0, speed: 0, jumping: false },
      sun, hemi, amb, cam, hero: { group: heroG }, party, wild: [{ pet: { group: wildGroup } }],
      POND: { x: -30, z: 24, r: 6.2 }, solids: [{ x: 3, z: 6, r: 1, h: 9 }], rocks: [], treeCols: [], fenceArcs: [],
      camYaw: 0.3, camPitch: 0.46, camDist: 12, camTouched: 0, boothLayer: { style: { display: '' } }, t: 0, occluders: []
    },
    renderer: { toneMappingExposure: 1.0 },
    wildV93: { pool: [], wildState() { return { kills: 0, landmarks: { snowfield: { x: 46, z: -74, r: 18 } } }; } },
    /* 마을 updateField 원본 흉내: 하루 시간대 톤 · 히어로 y=p.y · 야생 visible 덮어쓰기 · 동반 펫 y */
    updateField: function (dt) {
      const f = this.field;
      f.t = (f.t || 0) + (dt || 0.016);
      if (f.scene.fog && !f.scene.fog.isFogExp2) { f.scene.fog.color.setHex(0x9ed1ff); f.scene.fog.near = 104; f.scene.fog.far = 430; }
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
    enterDungeon: function (floor) { st.enterDungeonCalls++; D.app.mode = 'dungeon'; return { ok: true, floor: floor || 1 }; },
    heroGearUp: function (n) { st.gearUps += (n || 0); D.game.hero.gearLv = (D.game.hero.gearLv || 1) + (n || 0); return { gearLv: D.game.hero.gearLv }; }
  };
  const els = {};
  ['btnContext', 'v152mhCtx', 'v153WorldModal', 'v153WhGrid', 'worldMapList', 'zoneChip', 'v173zBanner', 'v174zBanner', 'v174rBanner'].forEach((k) => { els[k] = mkEl(k); });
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
    app: {
      mode: 'field', exitCafe: null, exitArena: null,
      enterDungeon: function () { st.enterDungeonCalls++; this.mode = 'dungeon'; return { ok: true }; },
      exitDungeon: function () { st.exitDungeonCalls++; this.mode = 'field'; return true; }
    },
    W, game: {
      time: 0.4, daily: { day: 2 }, coins: 0, snacks: 10, treats: 0, evoGold: 0, tamed: 0,
      hero: { lvl: 1, xp: 0, gearLv: 1 }, captured: [], nextUid: 1, arcade: { tickets: 0 }, shop: { tickets: 0 },
      dishes: { golden: 0, spicy: 0, moon: 0 }, dungeon: {}
    },
    save: function () { st.saves++; try { storage.setItem(SAVE_KEY, JSON.stringify(this.game)); return true; } catch (e) { return false; } },
    load: function () {
      st.loads++;
      const raw = storage.getItem(SAVE_KEY); if (!raw) return false;
      try {
        const g = JSON.parse(raw);
        Object.keys(g).forEach((k) => { this.game[k] = g[k]; });
        return true;
      } catch (e) { return false; }
    },
    defaultGame: function () { return { hero: { lvl: 1, xp: 0, gearLv: 1 }, coins: 0, snacks: 10, captured: [], arcade: { tickets: 0 }, shop: { tickets: 0 }, dishes: { golden: 0, spicy: 0, moon: 0 } }; },
    heroXpNeed(lvl) { return 50 + ((lvl || 1) - 1) * 35; },
    addHeroXp: function (n) {
      st.xpGrants.push(n);
      const h = this.game.hero; h.xp = (h.xp || 0) + Math.max(0, n || 0); let ups = 0;
      while (h.xp >= this.heroXpNeed(h.lvl)) { h.xp -= this.heroXpNeed(h.lvl); h.lvl++; ups++; }
      return { lvl: h.lvl, xp: h.xp, ups: ups };
    },
    grantPet: function (key, o) {
      if (!key) return null; const g = this.game;
      const has = g.captured.some((c) => c.key === key);
      if (has && !(o && o.allowDup)) { g.treats = (g.treats || 0) + 1; return { dup: true, key }; }
      const ent = { uid: g.nextUid++, key, lvl: 1, xp: 0, aura: 'none' }; g.captured.push(ent); return ent;
    },
    codexCount() { return new Set(this.game.captured.map((c) => c.key)).size; },
    trackDaily() {}, v96DefaultShop() { return { tickets: 0, gems: 0 }; },
    arcadeResult: function (gameId, res) { return { ok: true, gameId, win: !!(res && res.win) }; },
    dungeonBossReward: function (floor) { return { ok: true, floor }; },
    UI: {
      toast(t, tone) { toasts.push({ t, tone }); },
      icon() { return '<svg/>'; }, refreshHud() {},
      updateContextLabel: function () { this._origCtxCalls = (this._origCtxCalls || 0) + 1; els.btnContext.classList.remove('show'); },
      updateLabels: function () { this._origLabelCalls = (this._origLabelCalls || 0) + 1; this._poiEls.forEach((p) => { p.el.style.opacity = '1'; }); this._wildEls.forEach((w) => { w.style.opacity = '1'; }); },
      _poiEls: [{ el: { style: { opacity: '1' } } }, { el: { style: { opacity: '1' } } }],
      _wildEls: [{ style: { opacity: '1' } }],
      arcade: {
        zoneInfo: function () { return { zone: '들판', id: 'field', day: 2, phase: '낮', text: '들판 · 2일차' }; },
        openWorldMap: function () { this._opened = (this._opened || 0) + 1; return true; },
        closeWorldMap: function () { this._closed = (this._closed || 0) + 1; }
      }
    }
  };
  D.W = W;
  D.VillageLife = { walkersInfo() { return [{ kind: 'villager', name: '모카', x: 3.2, z: 6.1 }, { kind: 'pet', name: '초코', x: 3.0, z: 6.0 }]; } };
  const listeners = { win: [], doc: (doc._ls = []) };
  const win = {
    CPL: D, THREE, document: doc,
    addEventListener(t, fn, cap) { listeners.win.push({ type: t, fn, cap: !!cap }); },
    dispatchEvent(ev) { (win._dispatched = win._dispatched || []).push(ev); return true; },
    CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; }
  };
  D.WorldHub = win.WorldHub = {
    closed: 0, renders: 0, opened: 0,
    renderCards() { this.renders++; els.v153WhGrid._html = '<button class="v153-wh-card" data-world="plaza">plaza</button>'; els.v153WhGrid.innerHTML = els.v153WhGrid._html; return true; },
    open() { this.opened++; els.v153WorldModal.classList.add('open'); return true; },
    toggle() { return this.open(); },
    isOpen() { return els.v153WorldModal.classList.contains('open'); },
    enterWorld(id, o) { return { ok: true, via: 'orig-enter', id }; },
    close() { this.closed++; els.v153WorldModal.classList.remove('open'); return true; }
  };
  win.window = win;
  const sb = {
    window: win, CPL: D, THREE, console, Math, JSON, Object, Array, String, Number, isFinite, isNaN, Date, RegExp, parseInt, parseFloat,
    setTimeout: function () { return 0; }, clearTimeout: function () {}
  };
  vm.createContext(sb);
  vm.runInContext(SRC.z173, sb, { filename: FILES.z173 });
  vm.runInContext(SRC.fp, sb, { filename: FILES.fp });
  vm.runInContext(SRC.meadow, sb, { filename: FILES.meadow });
  /* QuestTame — DOM 없는 별도 샌드박스(부팅 생략, API·훅만) · 같은 D/W 공유 */
  const sb2 = {
    console, Math, JSON, Object, Array, String, Number, isFinite, isNaN, Date, RegExp, parseInt, parseFloat,
    CPL: D, W, setTimeout: function () { return 0; }, clearTimeout: function () {}, setInterval: function () { return 0; }, clearInterval: function () {}
  };
  sb2.window = sb2; sb2.CPL = D;
  vm.createContext(sb2);
  vm.runInContext(SRC.qt, sb2, { filename: FILES.qt });
  const QTAPI = D.QuestTame;
  win.QuestTame = QTAPI;
  vm.runInContext(SRC.ruins, sb, { filename: FILES.ruins });
  return { win, D, W, Z: D.Zones, F: D.V174Zones, M: D.V174ZonesMeadow, R: D.ZonesRuins, QT: QTAPI, scene, village, sky, wildGroup, sun, hemi, amb, heroG, fog0, cam, party, els, doc, toasts, listeners, sb, sb2, storage, st };
}

/* ---- DOM 이벤트 디스패치(실제 브라우저 순서 흉내: window 캡처 → doc 캡처 → doc 버블, 전파 차단 반영) ---- */
function makeCard(attr, val) {
  const card = {
    getAttribute(k) { return k === attr ? val : null; },
    closest(s) {
      if (s === '[' + attr + ']' || s === '[' + attr + '="' + val + '"]') return card;
      return null;
    }
  };
  return card;
}
function dispatchCardClick(E, zone) {
  const attr = zone === 'snow' ? 'data-v173-zone' : (zone === 'ruins' ? 'data-v174-ruins' : 'data-v174-zone');
  const card = makeCard(attr, zone);
  let stopped = false;
  const ev = {
    target: card, preventDefault() {},
    stopPropagation() { stopped = true; }, stopImmediatePropagation() { stopped = true; }
  };
  const phases = [
    E.listeners.win.filter((l) => l.type === 'click' && l.cap),
    E.listeners.doc.filter((l) => l.type === 'click' && l.cap),
    E.listeners.doc.filter((l) => l.type === 'click' && !l.cap)
  ];
  for (const list of phases) for (const l of list) { if (stopped) return; l.fn(ev); }
}
function dispatchKeyE(E, target) {
  let stopped = false, imm = 0;
  const ev = {
    code: 'KeyE', key: 'e', target: target || {},
    preventDefault() {}, stopPropagation() { stopped = true; },
    stopImmediatePropagation() { stopped = true; imm++; }
  };
  for (const l of E.listeners.win.filter((x) => x.type === 'keydown' && x.cap)) { if (stopped) break; l.fn(ev); }
  return { stopped, imm };
}
function dispatchContextPointer(E) {
  let stopped = false, imm = 0;
  const ev = {
    target: { closest(s) { return s === '#btnContext' ? {} : null; } },
    preventDefault() {}, stopPropagation() { stopped = true; },
    stopImmediatePropagation() { stopped = true; imm++; }
  };
  for (const l of E.listeners.doc.filter((x) => x.type === 'pointerdown' && x.cap)) { if (stopped) break; l.fn(ev); }
  return { stopped, imm };
}
function dispatchCplWorld(E, id) {
  const ev = { type: 'cpl:world', detail: { id: id, source: 'worldHub', theme: id } };
  for (const l of E.listeners.win.filter((x) => x.type === 'cpl:world')) l.fn(ev);
}

/* ---- 구역 계약(팔레트·스폰·포탈) ---- */
const ZONES = ['meadow', 'forest', 'pond', 'snow', 'ruins'];
const PAL = {
  meadow: { ko: '햇살 들판', fog: 0xd2ecb4, density: 0.0052, sun: 0xfff1c4, sunInt: 1.34, az: 0.72, el: 0.78, hemi: 0xe4f5ff, hemiGnd: 0x8cbe66, hemiInt: 0.64, amb: 0xfff3d4, ambInt: 0.06, exposure: 1.02, portal: { x: 0, z: 52.5 }, spawn: { x: 0, z: 46 }, phase: '맑음' },
  forest: { ko: '속삭임 숲', fog: 0x9fd9b4, density: 0.0066, sun: 0xf5ffd6, sunInt: 1.06, az: 0.95, el: 0.62, hemi: 0xd9f7d8, hemiGnd: 0x4a7a52, hemiInt: 0.56, amb: 0xcff0d0, ambInt: 0.06, exposure: 1.0, portal: { x: 0, z: 52.5 }, spawn: { x: 0, z: 46 }, phase: '숲' },
  pond: { ko: '달빛 연못', fog: 0x7f9cd2, density: 0.0060, sun: 0xcfe0ff, sunInt: 0.98, az: 2.35, el: 0.7, hemi: 0xbfd2ff, hemiGnd: 0x2a3a62, hemiInt: 0.52, amb: 0xb8c8ff, ambInt: 0.07, exposure: 0.93, portal: { x: 0, z: 86.5 }, spawn: { x: 0, z: 80 }, phase: '달빛' },
  snow: { ko: '서리 설원', fog: 0xbfdcf2, density: 0.0072, sun: 0xdff1ff, sunInt: 1.18, az: -2.15, el: 0.52, hemi: 0xd8ecff, hemiGnd: 0x93b4d8, hemiInt: 0.52, amb: 0xcfe4ff, ambInt: 0.05, exposure: 0.96, portal: { x: 0, z: 52.5 }, spawn: { x: 0, z: 46 }, phase: '한파' },
  ruins: { ko: '고대 유적', fog: 0xe8b978, density: 0.0024, sun: 0xffc27a, sunInt: 1.25, az: 2.4, el: 0.38, hemi: 0xffd9a8, hemiGnd: 0xa47a4a, hemiInt: 0.55, amb: 0xffe4c0, ambInt: 0.06, exposure: 1.02, portal: { x: 0, z: 52.5 }, spawn: { x: 0, z: 46 }, phase: '황혼' }
};
const GROUP_NAME = { snow: 'v173Zone-snow', forest: 'v174Zone-forest', pond: 'v174Zone-pond', meadow: 'v174Zone-meadow', ruins: 'v174Zone-ruins' };
const BANNER = { snow: 'v173zBanner', forest: 'v174zBanner', pond: 'v174zBanner', meadow: 'v174zBanner', ruins: 'v174rBanner' };
const BANNER_IDS = ['v173zBanner', 'v174zBanner', 'v174rBanner'];   /* 숲·연못·들판은 v174zBanner 1개를 공유 */
const FAST_ID = { meadow: 'v174meadow', forest: 'v174forest', pond: 'v174pond', snow: 'v173snow', ruins: 'v174ruins' };
const HUB_ID = { meadow: 'v174meadow', forest: 'v174forest', pond: 'v174pond', snow: 'snow', ruins: 'v174ruins' };

function activeZones(Z) { return ZONES.filter((id) => { try { return Z.isActive(id); } catch (e) { return false; } }); }

/* 전환 1회 검증 — env, 방금 향한 상태(t: 'village' | zone) */
function verifyState(E, t) {
  const Z = E.Z, W = E.W, Fd = W.field;
  const fail = [];
  const cur = Z.currentZone();
  const act = activeZones(Z);
  if (t === 'village') {
    if (cur !== null) fail.push('currentZone=' + cur);
    if (act.length !== 0) fail.push('active=' + act.join('+'));
  } else {
    if (cur !== t) fail.push('currentZone=' + cur);
    if (act.join(',') !== t) fail.push('active=' + act.join('+'));
  }
  W.updateField(0.016, { x: 0, z: 0 });
  if (t === 'village') {
    if (E.scene.fog !== E.fog0) fail.push('fog identity not restored');
    if (E.sun.color.getHex() !== 0xfff0cc || E.sun.intensity !== 1.20) fail.push('village sun');
    if (E.hemi.color.getHex() !== 0xfff4e2 || E.hemi.groundColor.getHex() !== 0x5e8a54 || E.hemi.intensity !== 0.30) fail.push('village hemi');
    if (E.amb.color.getHex() !== 0xfff6e8 || E.amb.intensity !== 0.02) fail.push('village amb');
    if (W.renderer.toneMappingExposure !== 1.0) fail.push('village exposure');
    if (!E.village.visible || !E.sky.visible || !E.wildGroup.visible) fail.push('village mesh hidden');
    if (W.wildUiPaused() !== false) fail.push('wildUiPaused true');
    if (W.pushOutSolid(5, 6).join(',') !== '82,83') fail.push('pushOutSolid not original');
    if (W.canWalk(80, 0) !== true || W.canWalk(150, 0) !== false) fail.push('canWalk not original');
    if (E.D.UI.arcade.zoneInfo().id !== 'field') fail.push('zoneInfo not original');
  } else {
    const p = PAL[t];
    if (!E.scene.fog || !E.scene.fog.isFogExp2) fail.push('fog not FogExp2');
    else if (E.scene.fog.color.getHex() !== p.fog || E.scene.fog.density !== p.density) fail.push('fog ' + E.scene.fog.color.getHex().toString(16) + '/' + E.scene.fog.density);
    if (E.sun.color.getHex() !== p.sun || E.sun.intensity !== p.sunInt) fail.push('sun ' + E.sun.color.getHex().toString(16) + '/' + E.sun.intensity);
    const ox = Math.cos(p.el) * Math.sin(p.az) * 30, oy = Math.sin(p.el) * 30, oz = Math.cos(p.el) * Math.cos(p.az) * 30;
    if (Math.abs(E.sun.position.x - (Fd.player.x + ox)) > 0.06 || Math.abs(E.sun.position.y - oy) > 0.06 || Math.abs(E.sun.position.z - (Fd.player.z + oz)) > 0.06) fail.push('sun angle/pos');
    if (!E.sun.target || Math.abs(E.sun.target.position.x - Fd.player.x) > 0.05 || Math.abs(E.sun.target.position.z - Fd.player.z) > 0.05) fail.push('sun target');
    if (E.hemi.color.getHex() !== p.hemi || E.hemi.groundColor.getHex() !== p.hemiGnd || E.hemi.intensity !== p.hemiInt) fail.push('hemi');
    if (E.amb.color.getHex() !== p.amb || E.amb.intensity !== p.ambInt) fail.push('amb');
    if (W.renderer.toneMappingExposure !== p.exposure) fail.push('exposure ' + W.renderer.toneMappingExposure);
    if (E.village.visible || E.sky.visible || E.wildGroup.visible) fail.push('village/sky/wild visible');
    if (W.wildUiPaused() !== true) fail.push('wildUiPaused false');
    if (W.pushOutSolid(5, 6).join(',') !== '5,6') fail.push('pushOutSolid');
    for (const id of ZONES) {
      const g = E.scene.children.find((c) => c.name === GROUP_NAME[id]);
      if (g && g.visible !== (id === t)) fail.push('group ' + id + ' visible=' + g.visible);
    }
    if (Fd.player.x !== p.spawn.x || Fd.player.z !== p.spawn.z) fail.push('spawn ' + Fd.player.x + ',' + Fd.player.z);
    /* heightAt — 대상 구역 함수와 1:1 · NaN 0 · 이전 구역 값 누수 0 */
    const h = Z.heightAt(55, 70);
    const expectH = t === 'meadow' ? E.M.heightAt(55, 70) : t === 'forest' ? E.F.heightAtForest(55, 70) : t === 'pond' ? E.F.heightAtPond(55, 70) : t === 'ruins' ? E.R.ruinsHeightAt(55, 70) : null;
    if (!Number.isFinite(h)) fail.push('heightAt NaN');
    if (expectH != null && h !== expectH) fail.push('heightAt ' + h + ' != ' + expectH);
    if (!Number.isFinite(Z.heightAt(123.4, -77.7))) fail.push('heightAt far NaN');
    /* hero y — 지형 높이 반영 · NaN 0 */
    if (!Number.isFinite(E.heroG.position.y)) fail.push('hero y NaN');
    /* 포탈 정보 */
    const pi = Z.portalInfo();
    if (!pi || pi.zone !== t) fail.push('portalInfo');
    /* 배너 — 대상 배너만 on · 문구는 대상 구역 (숲·연못·들판은 v174zBanner 1개 공유) */
    for (const bid of BANNER_IDS) {
      const b = E.els[bid];
      if (bid === BANNER[t]) { if (!b.classList.contains('on') || b.innerHTML.indexOf(p.ko) < 0) fail.push('target banner'); }
      else if (b.classList.contains('on')) fail.push('stale banner ' + bid);
    }
    /* 경계 */
    if (W.canWalk(0, 0) !== true) fail.push('canWalk center');
    if (W.canWalk(300, 0) !== false) fail.push('canWalk outer');
  }
  if (t === 'village') for (const bid of BANNER_IDS) if (E.els[bid].classList.contains('on')) fail.push('village stale banner ' + bid);
  return { fail, cur, act };
}

/* ================================================================ [1] 7대 구역 상호 전환 스트레스 */
section('[1] 7대 구역 상호 전환 스트레스 — 모든 쌍 × 20회 (enterZone · fastTravel · WorldHub.enterWorld · 카드 클릭)');
{
  const ALL = ['village', ...ZONES];
  const pairs = [];
  for (const a of ALL) for (const b of ALL) if (a !== b) pairs.push([a, b]);

  function stress(mode) {
    const E = makeEnv();
    const Z = E.Z, W = E.W;
    const fails = [];
    let count = 0;
    for (const [a, b] of pairs) {
      for (let rep = 0; rep < 20; rep++) {
        /* 직전 상태로 이동 */
        if (a !== 'village') { const ra = Z.enterZone(a); if (!ra || ra.ok !== true) { fails.push(a + ':enter fail'); break; } }
        else if (Z.currentZone() !== null) Z.leaveZone({ silent: true });
        /* 대상으로 전환 */
        if (mode === 'enter') { if (b === 'village') Z.leaveZone({ silent: true }); else Z.enterZone(b); }
        else if (mode === 'fast') W.fastTravel(b === 'village' ? 'plaza' : FAST_ID[b]);
        else if (mode === 'hub') E.win.WorldHub.enterWorld(b === 'village' ? 'plaza' : HUB_ID[b]);
        else if (mode === 'card') { if (b === 'village') Z.leaveZone({ silent: true }); else dispatchCardClick(E, b); }
        const v = verifyState(E, b);
        if (v.fail.length) { fails.push(a + '→' + b + ' rep' + rep + ': ' + v.fail.join(', ')); break; }
        count++;
      }
      if (fails.length >= 6) break;
    }
    return { fails, count, E };
  }
  for (const mode of ['enter', 'fast', 'hub', 'card']) {
    const res = stress(mode);
    ok(`스트레스 [${mode}] — ${pairs.length}쌍 × 20회 = ${res.count}회 전환 전수 PASS (톤/Fog/sun 각도/마을 visible/wildUiPaused/heightAt/포탈/배너)`,
      res.fails.length === 0 && res.count >= pairs.length * 20, res.fails.slice(0, 5));
    const E = res.E;
    ok(`스트레스 [${mode}] — 종료 상태 무결 (errors 0 · 씬 자식 13 고정 · 구역 빌드 각 1회)`,
      E.Z.state().errors === 0 && E.R.state().errors === 0 && E.M.state().errors === 0 && E.F.state().errors === 0 &&
      E.scene.children.length === 13 && E.F.state().builds === 2 && E.M.state().meadow.builds === 1 && E.R.state().builds === 1,
      { children: E.scene.children.length, fb: E.F.state().builds, mb: E.M.state().meadow.builds, rb: E.R.state().builds });
  }

  /* dungeon(인스턴스·미개방) 쌍 — 어떤 구역에서 시도해도 현재 구역 유지 + not-built 안내 */
  {
    const E = makeEnv();
    const Z = E.Z;
    let allOk = true; const det = [];
    for (const a of ZONES) {
      Z.enterZone(a);
      const r = Z.enterZone('dungeon');
      const kept = Z.currentZone() === a && activeZones(Z).join(',') === a && r.ok === false && r.reason === 'not-built';
      if (!kept) { allOk = false; det.push(a + '→' + JSON.stringify({ r: r.reason, cur: Z.currentZone(), act: activeZones(Z) })); }
    }
    ok('dungeon 미개방 전환 — 5개 구역 어디서든 ok:false not-built · 현재 구역 유지 · 토스트 안내', allOk && E.toasts.some((t) => /고대 던전/.test(t.t)), det);
    Z.leaveZone({ silent: true });
    ok('dungeon 시도 뒤 마을 복귀 — currentZone null · 씬 자식 13 고정', Z.currentZone() === null && E.scene.children.length === 13, E.scene.children.length);
  }
  /* v173 원래 계약 — 마을(비활성) heightAt 은 v173 설원 함수 그대로(이전 구역 누수 0) */
  {
    const E = makeEnv();
    const Z = E.Z;
    const base = Z.heightAt(55, 70);
    const leak = [];
    for (const z of ZONES) {
      Z.enterZone(z);
      const hz = Z.heightAt(55, 70);
      Z.leaveZone({ silent: true });
      const hv = Z.heightAt(55, 70);
      if (hv !== base) leak.push(z + ':village ' + hv + '!=' + base);
      if (z === 'meadow' || z === 'forest' || z === 'pond' || z === 'ruins') { if (hz === base) leak.push(z + ':zone height equals village'); }
    }
    ok('heightAt 마을 복귀 — 구역을 떠나면 즉시 v173 기준값으로 복귀(직전 구역 높이 누수 0) · NaN 0', leak.length === 0, leak);
    ok('heightAt 비정상 입력(NaN/undefined) 안전 — 유한값', Number.isFinite(Z.heightAt(NaN, undefined)) && Number.isFinite(E.M.heightAt(NaN, NaN)) && Number.isFinite(E.F.heightAtForest(NaN, NaN)) && Number.isFinite(E.F.heightAtPond(NaN, NaN)) && Number.isFinite(E.R.ruinsHeightAt(NaN, NaN)));
  }
}

/* ================================================================ [2] 포탈·키·미개방·이벤트·중복·빌드·누수 */
section('[2] 포탈 E키·pointerdown · cpl:world · 카드 중복 0 · 빌드 1회 · occluder 정리 · install 멱등');
{
  const E = makeEnv();
  const Z = E.Z, W = E.W, Fd = W.field;

  /* 각 구역 포탈 E키 — 정확히 한 모듈만 반응 · 전파 차단 1회 · 마을 복귀 */
  const eRes = {};
  for (const z of ZONES) {
    Z.enterZone(z);
    const pi = Z.portalInfo();
    Fd.player.x = pi.x; Fd.player.z = pi.z;
    const r = dispatchKeyE(E);
    eRes[z] = { zone: Z.currentZone(), act: activeZones(Z).join(','), stopped: r.stopped, imm: r.imm, px: Fd.player.x, pz: Fd.player.z, fog: E.scene.fog === E.fog0 };
  }
  ok('E 키 포탈(5구역) — 각각 1회만 반응(imm 1) · 마을 복귀 · 플레이어 원좌표(3,6) · Fog 원본 동일',
    ZONES.every((z) => eRes[z].zone === null && eRes[z].act === '' && eRes[z].stopped === true && eRes[z].imm === 1 && eRes[z].px === 3 && eRes[z].pz === 6 && eRes[z].fog === true), eRes);

  /* 각 구역 포탈 pointerdown([마을로 귀환]) */
  const pRes = {};
  for (const z of ZONES) {
    Z.enterZone(z);
    const pi = Z.portalInfo();
    Fd.player.x = pi.x; Fd.player.z = pi.z;
    E.D.UI.updateContextLabel();
    const shown = E.els.btnContext.classList.contains('show') && /마을로 귀환/.test(E.els.btnContext.innerHTML);
    const r = dispatchContextPointer(E);
    pRes[z] = { shown, zone: Z.currentZone(), imm: r.imm, stopped: r.stopped };
  }
  ok('컨텍스트 버튼 [마을로 귀환] pointerdown(5구역) — 표시 확인 · 1회 반응 · 마을 복귀',
    ZONES.every((z) => pRes[z].shown && pRes[z].zone === null && pRes[z].imm === 1 && pRes[z].stopped), pRes);

  /* 포탈 밖에서는 E 키를 가로채지 않음 · 유적 던전 포탈 */
  {
    Z.enterZone('ruins');
    Fd.player.x = 55; Fd.player.z = 70;
    const r = dispatchKeyE(E);
    ok('E 키 — 포탈 밖(필드)에서는 가로채지 않음 · 유적 유지', r.stopped === false && Z.currentZone() === 'ruins');
    Fd.player.x = 0; Fd.player.z = -57;
    E.D.UI.updateContextLabel();
    const dctx = /고대 던전 입장/.test(E.els.btnContext.innerHTML) && E.els.btnContext.classList.contains('show');
    const r2 = dispatchKeyE(E);
    ok('유적 던전 포탈 E — D.app.enterDungeon · mode dungeon · 유적 active 유지 · 전파 차단', dctx && r2.imm === 1 && E.st.enterDungeonCalls === 1 && E.D.app.mode === 'dungeon' && Z.currentZone() === 'ruins');
    E.D.app.exitDungeon();
    ok('던전 종료(exitDungeon) — mode field · 던전 포탈 앞(0,-53) 복귀 · 유적 active 유지', E.D.app.mode === 'field' && Fd.player.x === 0 && Fd.player.z === -53 && Z.currentZone() === 'ruins');
    Z.leaveZone({ silent: true });
  }

  /* 서리 설원 몹 테이밍(E 키)이 포탈 이탈과 충돌하지 않음 */
  {
    const EQ = makeEnv();
    const Zq = EQ.Z, Fdq = EQ.W.field;
    EQ.D.load(); EQ.QT.ensureState();
    Zq.enterZone('snow');
    EQ.W.updateField(0.016, { x: 0, z: 0 });
    const mobs = EQ.R.snowMobs();
    ok('snow 진입 → 설원 몹 6마리 준비(지연 생성)', mobs.length === 6 && Zq.currentZone() === 'snow', mobs.length);
    const m = mobs[0];
    m.hp = Math.ceil(m.maxHp * 0.3);
    Fdq.player.x = m.x; Fdq.player.z = m.z;
    EQ.D.UI.updateContextLabel();
    const ctxOk = EQ.els.btnContext.classList.contains('show') && /테이밍 시도/.test(EQ.els.btnContext.innerHTML) && EQ.els.btnContext.getAttribute('data-type') === 'v174tame';
    const r = dispatchKeyE(EQ);
    ok('snow 테이밍 컨텍스트 [테이밍 시도] + E — 포탈 이탈 대신 테이밍 성공 · 설원 유지', ctxOk && r.imm === 1 && !!EQ.D.game.questTame.tameDex[m.src] && Zq.currentZone() === 'snow', { ctx: EQ.els.btnContext.innerHTML, r, zone: Zq.currentZone() });
  }

  /* cpl:world(WorldHub 테마 선택) · fastTravel(마을 POI) → 구역 자동 해제 */
  {
    const E2 = makeEnv();
    let allOk = true;
    for (const z of ZONES) {
      E2.Z.enterZone(z);
      dispatchCplWorld(E2, 'plaza');
      if (E2.Z.currentZone() !== null || !E2.village.visible || E2.scene.fog !== E2.fog0) allOk = false;
      E2.Z.enterZone(z);
      const ft = E2.W.fastTravel('plaza');
      if (E2.Z.currentZone() !== null || !ft || ft.id !== 'plaza') allOk = false;
    }
    ok('cpl:world(WorldHub 테마)·fastTravel(마을 POI) — 5구역 어디서든 자동 해제 · 마을 가시성/Fog 복구', allOk);
    E2.Z.enterZone('ruins');
    const viaOther = E2.win.WorldHub.enterWorld('plaza', {});
    ok('WorldHub.enterWorld("plaza") — 유적 해제 후 원본 위임', viaOther.via === 'orig-enter' && E2.Z.currentZone() === null);
  }

  /* 카드 중복 주입 0 · 클릭 이벤트 중복 0 */
  {
    const E3 = makeEnv();
    for (let i = 0; i < 5; i++) { E3.win.WorldHub.open(); E3.win.WorldHub.renderCards(); E3.win.WorldHub.close(); E3.D.UI.arcade.openWorldMap(); }
    const grid = E3.els.v153WhGrid._html, list = E3.els.worldMapList._html;
    const cnt = (h, s) => h.split(s).length - 1;
    const gridCounts = { snow: cnt(grid, 'data-v173-zone="snow"'), forest: cnt(grid, 'data-v174-zone="forest"'), pond: cnt(grid, 'data-v174-zone="pond"'), meadow: cnt(grid, 'data-v174-zone="meadow"'), ruins: cnt(grid, 'data-v174-ruins="ruins"') };
    const listCounts = { snow: cnt(list, 'data-v173-zone="snow"'), forest: cnt(list, 'data-v174-zone="forest"'), pond: cnt(list, 'data-v174-zone="pond"'), meadow: cnt(list, 'data-v174-zone="meadow"'), ruins: cnt(list, 'data-v174-ruins="ruins"') };
    ok('WorldHub(#v153WhGrid) 카드 — 5구역 각 정확히 1장(중복 0) · 5회 open/renderCards 반복에도 그대로', Object.values(gridCounts).every((n) => n === 1), gridCounts);
    ok('월드 맵(#worldMapList) 카드 — 5구역 각 정확히 1장(중복 0) · 5회 openWorldMap 반복에도 그대로', Object.values(listCounts).every((n) => n === 1), listCounts);

    /* 각 카드 1클릭 = 정확히 1회 전환(이중 진입 0) · 모달 닫힘 */
    const E4 = makeEnv();
    let single = true; const det = [];
    for (const target of ZONES) {
      E4.win.WorldHub.open();
      const before = E4.D.WorldHub.closed;
      dispatchCardClick(E4, target);
      const v = verifyState(E4, target);
      const closed = E4.D.WorldHub.closed > before;
      const z2 = E4.Z.currentZone();
      if (v.fail.length || z2 !== target || activeZones(E4.Z).join(',') !== target || !closed) { single = false; det.push(target + ':' + v.fail.join(',') + ' cur=' + z2); }
      E4.Z.leaveZone({ silent: true });
    }
    ok('카드 1클릭 = 1회 전환 — 5구역 각각 정확히 한 번만 진입 · 모달 닫힘 · 이전 구역 없음', single, det);
  }

  /* 빌드 1회 · 씬 자식 고정 · occluder(들판) 누수 0 · install 멱등 */
  {
    const E5 = makeEnv();
    const Z = E5.Z, W = E5.W;
    Z.enterZone('meadow');
    const occIn = W.field.occluders.filter((o) => o && o._v174zMeadow).length;
    Z.enterZone('forest');
    const occAfter = W.field.occluders.filter((o) => o && o._v174zMeadow).length;
    Z.enterZone('meadow'); Z.leaveZone({ silent: true });
    const occEnd = W.field.occluders.filter((o) => o && o._v174zMeadow).length;
    ok('들판 진입 → occluder 등록(>0) · 다른 구역/이탈 시 즉시 제거(0) — 누수 0', occIn > 0 && occAfter === 0 && occEnd === 0, { occIn, occAfter, occEnd });
    for (let k = 0; k < 3; k++) for (const z of ZONES) Z.enterZone(z);
    for (let k = 0; k < 3; k++) Z.leaveZone({ silent: true });
    ok('반복 전환 15회 뒤 — 씬 자식 수 고정(마을 8 + 구역 그룹 5 = 13) · 구역 빌드 각 1회(숲+연못 2 · 들판 1 · 유적 1) · 설원 snowStats 존재',
      E5.scene.children.length === 13 && E5.F.state().builds === 2 && E5.M.state().meadow.builds === 1 && E5.R.state().builds === 1 && !!Z.snowStats(), { children: E5.scene.children.length, f: E5.F.state().builds, m: E5.M.state().meadow.builds, r: E5.R.state().builds });
    const counts = { win: E5.listeners.win.length, doc: E5.listeners.doc.length };
    try { Z.install(); } catch (e) {}
    ok('install 멱등 — 재호출에도 리스너 수 증가 0', E5.listeners.win.length === counts.win && E5.listeners.doc.length === counts.doc, { before: counts, after: { win: E5.listeners.win.length, doc: E5.listeners.doc.length } });
  }
}

/* ================================================================ [3] 고유 톤·배너·컨텍스트 버튼·UI 정합 */
section('[3] 고유 톤·배너·컨텍스트 버튼 잔상 0 · zoneInfo · minimap · labels · 안전구역 토스트');
{
  const E = makeEnv();
  const Z = E.Z, W = E.W, Fd = W.field;
  Fd.player.x = 0; Fd.player.z = 6;
  E.D.UI.updateContextLabel();
  const baseCtxCalls = E.D.UI._origCtxCalls || 0;
  let okCtx = true, okInfo = true, okMap = true, okLabels = true; const det = [];
  for (const z of ZONES) {
    Z.enterZone(z);
    const p = PAL[z];
    Fd.player.x = p.portal.x; Fd.player.z = p.portal.z;
    E.D.UI.updateContextLabel();
    const btn = E.els.btnContext;
    if (!(btn.classList.contains('show') && /마을로 귀환/.test(btn.innerHTML) && (btn.getAttribute('data-type') === 'v174portal' || (z === 'snow' && btn.getAttribute('data-type') === 'v173portal')) && (E.D.UI._origCtxCalls || 0) === baseCtxCalls)) { okCtx = false; det.push(z + ':ctx'); }
    Fd.player.x = 55; Fd.player.z = 70; E.D.UI.updateContextLabel();
    if (btn.classList.contains('show')) { okCtx = false; det.push(z + ':ctx-away'); }
    const zi = E.D.UI.arcade.zoneInfo();
    if (!(zi.id === z && zi.zone === p.ko && zi.phase === p.phase && zi.day === 2 && zi.text === p.ko + ' · 2일차')) { okInfo = false; det.push(z + ':' + JSON.stringify(zi)); }
    let calls = 0;
    const mctx = { clearRect() { calls++; }, save() {}, beginPath() {}, arc() { calls++; }, fill() {}, stroke() {}, restore() {}, clip() {}, fillRect() { calls++; }, moveTo() {}, lineTo() {} };
    W.drawMinimap(mctx, 192);
    if (calls < 8) { okMap = false; det.push(z + ':map ' + calls); }
    E.D.UI.updateLabels();
    if (!(E.D.UI._poiEls.every((x) => x.el.style.opacity === '0') && E.D.UI._wildEls.every((x) => x.style.opacity === '0'))) { okLabels = false; det.push(z + ':labels'); }
  }
  ok('컨텍스트 라벨(5구역) — 포탈 앞 [마을로 귀환](data-type v173portal(snow)/v174portal) · 포탈 밖 숨김 · 원본 호출 0', okCtx, det);
  ok('지역 칩 zoneInfo(5구역) — id·한글명·고유 phase(맑음/숲/달빛/한파/황혼)·일차·문구', okInfo, det);
  ok('미니맵 래퍼(5구역) — 구역별 지도 그리기', okMap, det);
  ok('마을 POI·야생 라벨 래퍼 — 구역 안에서 전부 opacity 0', okLabels, det);
  Z.leaveZone({ silent: true });
  E.D.UI.updateLabels();
  ok('마을 복귀 — POI 라벨 원복(opacity 1) · zoneInfo 원본(들판)', E.D.UI._poiEls.every((x) => x.el.style.opacity === '1') && E.D.UI.arcade.zoneInfo().id === 'field');

  /* 안전구역 토스트 — 구역 안에서는 억제 · 마을에서는 표시 */
  {
    const n0 = E.toasts.length;
    E.D.UI.toast('안전 구역 밖이에요 — 몬스터가 다가와요!', 'warn');
    const villageCount = E.toasts.length - n0;
    Z.enterZone('ruins');
    const n1 = E.toasts.length;   /* 입장 토스트 이후 기준 */
    E.D.UI.toast('안전 구역 밖이에요 — 몬스터가 다가와요!', 'warn');
    const zoneCount = E.toasts.length - n1;
    E.D.UI.toast('일반 안내', 'good');
    const normalCount = E.toasts.length - n1 - zoneCount;
    Z.leaveZone({ silent: true });
    ok('안전구역 경계 토스트 — 마을 1회 표시 · 구역 안 0회 억제 · 일반 토스트는 통과', villageCount === 1 && zoneCount === 0 && normalCount === 1, { villageCount, zoneCount, normalCount });
  }

  /* 이전 구역 배너가 남지 않음 — 카드 클릭으로 바로 건너뛰어도 1개만 */
  {
    const E2 = makeEnv();
    const seen = [];
    for (const z of ZONES) {
      dispatchCardClick(E2, z);
      const on = BANNER_IDS.filter((bid) => E2.els[bid].classList.contains('on'));
      seen.push(z + ':' + on.length + (on.length === 1 && on[0] === BANNER[z] && E2.els[on[0]].innerHTML.indexOf(PAL[z].ko) >= 0 ? '' : '!'));
    }
    ok('카드 클릭 5구역 연속 — 매번 배너 정확히 1개(대상 구역 문구) · 이전 배너 off', seen.every((s) => /:[1]$/.test(s)), seen);
  }

  /* 유적 테이밍 컨텍스트 [테이밍 시도] 잔상 — 구역 전환 뒤 다음 UI 갱신에서 즉시 사라짐 */
  {
    const E3 = makeEnv();
    const Z3 = E3.Z, Fd3 = E3.W.field;
    Z3.enterZone('ruins');
    const mobs = E3.R.ruinsMobs();
    const m = mobs.find((x) => x.active && !x.dying);
    m.hp = Math.ceil(m.maxHp * 0.3);
    Fd3.player.x = m.x; Fd3.player.z = m.z;
    E3.D.UI.updateContextLabel();
    const tameShown = E3.els.btnContext.classList.contains('show') && /테이밍 시도/.test(E3.els.btnContext.innerHTML) && E3.els.btnContext.getAttribute('data-type') === 'v174tame';
    dispatchCardClick(E3, 'forest');
    E3.W.updateField(0.016, { x: 0, z: 0 }); E3.D.UI.updateContextLabel(); E3.D.UI.updateLabels();
    const cleared = !E3.els.btnContext.classList.contains('show') && E3.els.btnContext._ctxKey === null;
    ok('유적 [테이밍 시도] 컨텍스트 — 카드로 숲 전환 뒤 잔상 0(숨김) · 자동 해제', tameShown && cleared && Z3.currentZone() === 'forest', { tameShown, cleared, cur: Z3.currentZone() });
  }
}

/* ================================================================ [4] q1~q8 메인 퀘스트 완주 + 저장/불러오기 */
section('[4] q1~q8 메인 퀘스트 완주 — 실제 모듈 경로 · 보상 정확 · 해금 플래그 · localStorage 저장/불러오기');
{
  const storage = makeStorage();
  const A = makeEnv({ storage });
  A.D.load();                                  /* 게임 부팅 로드(세이브 없음) → _loaded true */
  const QA = A.QT, gA = A.D.game, sA = QA.ensureState();
  ok('A 부팅 — 게임 상태 초기(퀘스트 q1 · stage 1 · 저장 차단 해제)', sA.stage === 1 && QA.currentQuest().id === 'q1' && QA.stats().savesBlocked === 0);

  /* q1 — 마을 인사(pollEnvironment 근접) + 카페 메뉴(app.mode=cafe) */
  const pA = A.W.field.player; pA.x = 3; pA.z = 6;
  QA.pollEnvironment();
  A.D.app.mode = 'cafe';
  const coins1 = gA.coins, snacks1 = gA.snacks;
  QA.pollEnvironment();
  A.D.app.mode = 'field';
  ok('q1 완료 — 인사+카페 → 코인 +80 · 간식 +2 · EXP +30 · stage 2',
    sA.stage === 2 && gA.coins === coins1 + 80 && gA.snacks === snacks1 + 2 && A.st.xpGrants.join(',') === '30' && gA.hero.lvl === 1 && gA.hero.xp === 30,
    { stage: sA.stage, coins: gA.coins, snacks: gA.snacks, hero: gA.hero, xp: A.st.xpGrants });

  /* q2 — 고대 유적 몬스터 3마리 처치(실제 defeatMob → notify wildKill) */
  const er = A.Z.enterZone('ruins');
  const rm = A.R.ruinsMobs();
  for (let i = 0; i < 3; i++) A.R.defeatMob(rm[i]);
  ok('q2 완료 — 유적 몹 3마리 처치 → 강화석 2·무기 강화 2·EXP +40 → Lv.2 · 해금 enhance · stage 3',
    er.ok === true && sA.stage === 3 && sA.materials.enhanceStone === 2 && A.st.gearUps === 2 && A.st.xpGrants.join(',') === '30,40' &&
    gA.hero.lvl === 2 && sA.unlocked.enhance === true && QA.isUnlocked('enhance') === true,
    { stage: sA.stage, mats: sA.materials, hero: gA.hero, unlocks: sA.unlocked, gearUps: A.st.gearUps });

  /* q3 — 유적 몹 테이밍(E 키 컨텍스트 → tryTameNearest, 선호 간식 확정) */
  const m3 = rm.find((x) => x.active && !x.dying);
  m3.hp = Math.ceil(m3.maxHp * 0.3);
  pA.x = m3.x; pA.z = m3.z;
  A.D.UI.updateContextLabel();
  const tameCtx = A.els.btnContext.classList.contains('show') && /테이밍 시도/.test(A.els.btnContext.innerHTML);
  const snacksBeforeTame = gA.snacks;
  const e3 = dispatchKeyE(A);
  ok('q3 완료 — E키 테이밍 성공 → 포획 간식 +3 · 해금 capture · EXP +40 · stage 4 · 펫 합류',
    tameCtx && e3.imm === 1 && sA.stage === 4 && sA.materials.captureSnack === 3 && sA.unlocked.capture === true && !!sA.tameDex[m3.src] &&
    gA.captured.length >= 1 && gA.snacks === snacksBeforeTame - 1 && A.st.xpGrants.join(',') === '30,40,40',
    { stage: sA.stage, mats: sA.materials, cap: gA.captured, tameDex: Object.keys(sA.tameDex), snacks: gA.snacks });
  A.Z.leaveZone({ silent: true });
  const savedAfter3 = JSON.parse(storage.getItem('cube-pet-land-v37-save'));
  ok('q3 완료 시점 localStorage 저장 — questTame stage 4 · done q1~q3 · materials/unlocked/진행 보존',
    savedAfter3 && savedAfter3.questTame && savedAfter3.questTame.stage === 4 && Object.keys(savedAfter3.questTame.done).length === 3 && savedAfter3.questTame.unlocked.capture === true, savedAfter3 && savedAfter3.questTame && { stage: savedAfter3.questTame.stage, done: Object.keys(savedAfter3.questTame.done) });

  /* 저장 → 새 환경(재접속) 불러오기 */
  const B = makeEnv({ storage });
  B.D.load();
  const QB = B.QT, gB = B.D.game, sB = QB.ensureState();
  ok('재접속 불러오기 — stage 4 · done q1~q3 · captureSnack 3 · 해금/코인/펫/레벨 그대로 · 진행 막힘 0',
    sB.stage === 4 && Object.keys(sB.done).length === 3 && sB.materials.captureSnack === 3 && sB.unlocked.capture === true &&
    gB.coins === gA.coins && gB.hero.lvl === gA.hero.lvl && gB.captured.length === gA.captured.length, { stage: sB.stage, done: Object.keys(sB.done), coins: gB.coins, hero: gB.hero });

  /* q4 — 스위트 팡팡!(match3) 1판 (D.arcadeResult 훅 경유) */
  const tickets0 = gB.shop.tickets;
  B.D.arcadeResult('match3', { win: false });
  ok('q4 완료 — 스위트 팡팡!(match3) → 오락실 티켓 +3 · 카페 재료(황금/매콤/달빛 각 +1) · EXP +30 → Lv.3 · stage 5',
    sB.stage === 5 && gB.shop.tickets === tickets0 + 3 && gB.dishes.golden === 1 && gB.dishes.spicy === 1 && gB.dishes.moon === 1 &&
    gB.hero.lvl === 3 && sB.unlocked.capture === true, { stage: sB.stage, shop: gB.shop, dishes: gB.dishes, hero: gB.hero });

  /* q5 — 오션 먹방!(aqua) 1판 */
  const treats0 = gB.treats;
  B.D.arcadeResult('aqua', { win: true });
  ok('q5 완료 — 오션 먹방!(aqua) → 진화 사탕 +2 · 해금 snowfield(Lv.5) · EXP +50 · stage 6',
    sB.stage === 6 && gB.treats === treats0 + 2 && sB.unlocked.snowfield === true && B.st.xpGrants.join(',') === '30,50', { stage: sB.stage, treats: gB.treats, unlocks: sB.unlocked, xp: B.st.xpGrants });

  /* q6 — 팡팡 러시!(rush) 1판 */
  const coins6 = gB.coins;
  B.D.arcadeResult('rush', { win: true });
  ok('q6 완료 — 팡팡 러시!(rush) → 스킬북 +1 · 코인 +150 · EXP +50 · stage 7',
    sB.stage === 7 && sB.materials.skillBook === 1 && gB.coins === coins6 + 150 && B.st.xpGrants.join(',') === '30,50,50', { stage: sB.stage, mats: sB.materials, coins: gB.coins, xp: B.st.xpGrants });

  /* q7 — Lv.6 달성(D.addHeroXp 훅 → syncLevel) + 탐험(enterZone('snow')) */
  let need = 0; for (let l = 3; l < 6; l++) need += B.D.heroXpNeed(l);   /* Lv.3 → 6 */
  need -= gB.hero.xp;
  B.D.addHeroXp(need);
  ok('q7 1단계 — Lv.6 달성(실제 addHeroXp 경로) → hero lvl 6 · q7 lv 6/6 · stage 7 유지',
    gB.hero.lvl === 6 && QB.progressOf('q7').lv === 6 && sB.stage === 7 && sB.unlocked.snowfield === true && sB.unlocked.dungeon === false, { hero: gB.hero, prog: QB.progressOf('q7'), unlocks: sB.unlocked });
  const erB = B.Z.enterZone('snow');
  const snowGrp = B.scene.children.find((c) => c.name === 'v173Zone-snow');
  ok('q7 완료 — 서리 설원 진입(실제 enterZone) → 희귀 포획 간식 +1 · 전설 뽑기권 +1(arcade.tickets) · EXP +80 · visits.snow · stage 8',
    erB.ok === true && sB.stage === 8 && sB.materials.rareSnack === 1 && gB.arcade.tickets === 1 && sB.visits.snow === true && !!snowGrp && snowGrp.visible === true && B.st.xpGrants[B.st.xpGrants.length - 1] === 80,
    { stage: sB.stage, mats: sB.materials, gacha: gB.arcade.tickets, visits: sB.visits });

  /* q8 — 펫 3종 보유 + 고대 던전 도전(유적 던전 포탈 E) */
  const cap0 = new Set(gB.captured.map((c) => c.key)).size;
  ['dog', 'cat', 'bunny', 'chick'].slice(0, Math.max(0, 3 - cap0)).forEach((k) => B.D.grantPet(k));
  QB.pollEnvironment();
  const petsOk = QB.progressOf('q8').pets === 3 && sB.stage === 8;
  const coinsBeforeQ8 = gB.coins;
  const erR = B.Z.enterZone('ruins');
  B.W.field.player.x = 0; B.W.field.player.z = -57;
  B.D.UI.updateContextLabel();
  const dCtx = /고대 던전 입장/.test(B.els.btnContext.innerHTML);
  const eD = dispatchKeyE(B);
  const modeD = B.D.app.mode === 'dungeon';
  QB.pollEnvironment();
  ok('q8 완료 — 펫 3종 + 유적 던전 포탈 E(고대 던전 입장) → 칭호 「팡팡 마스터」 · 코인 +500 · 황금알 +1 · EXP +100 · stage 9(완주)',
    petsOk && erR.ok === true && dCtx && eD.imm === 1 && modeD && sB.stage === 9 && sB.title === '팡팡 마스터' &&
    gB.evoGold === 1 && sB.materials.goldenEgg === 1 && gB.coins === coinsBeforeQ8 + 500 && B.D.app.mode === 'dungeon' && B.st.xpGrants[B.st.xpGrants.length - 1] === 100,
    { stage: sB.stage, title: sB.title, evoGold: gB.evoGold, mats: sB.materials, coins: gB.coins });
  const tr = QB.trackerInfo();
  ok('완주 확인 — trackerInfo allDone 8/8 · currentQuest null · done q1~q8 8개', tr.allDone === true && tr.progressText === '8/8' && QB.currentQuest() === null && Object.keys(sB.done).length === 8, { stage: sB.stage, done: Object.keys(sB.done) });

  /* 던전 종료 훅 — 유적 던전 포탈 앞 복귀 */
  B.D.app.exitDungeon();
  ok('exitDungeon — field 복귀 · 플레이어 (0,-53) 던전 포탈 앞 · 유적 active 유지', B.D.app.mode === 'field' && B.W.field.player.x === 0 && B.W.field.player.z === -53 && B.Z.currentZone() === 'ruins');

  /* 레벨 해금 로드맵 — Lv.12 까지 올리면 dungeon·ruins 해금 플래그까지 모두 열림 */
  let need12 = 0; for (let l = gB.hero.lvl; l < 12; l++) need12 += B.D.heroXpNeed(l);
  need12 -= gB.hero.xp;
  B.D.addHeroXp(Math.max(0, need12));
  ok('레벨 해금 플래그 — Lv.12 달성 시 enhance·capture·snowfield·dungeon·ruins 모두 true', gB.hero.lvl >= 12 && ['village', 'enhance', 'capture', 'snowfield', 'dungeon', 'ruins'].every((k) => sB.unlocked[k] === true), { lvl: gB.hero.lvl, unlocked: sB.unlocked });

  /* 최종 저장 → 재접속 재확인 */
  const finalSave = JSON.parse(storage.getItem('cube-pet-land-v37-save'));
  const C = makeEnv({ storage });
  C.D.load();
  const sC = C.QT.ensureState();
  ok('완주 저장/불러오기 — 새 환경에서도 stage 9 · 칭호 · done 8/8 · 해금 플래그 보존 · errors 0',
    finalSave.questTame.stage === 9 && sC.stage === 9 && sC.title === '팡팡 마스터' && Object.keys(sC.done).length === 8 && sC.unlocked.ruins === true && C.QT.stats().errors === 0,
    { stage: sC.stage, title: sC.title, done: Object.keys(sC.done).length });
  const dbl = makeEnv({ storage: makeStorage() });
  dbl.D.load(); dbl.QT.ensureState();
  ok('빈 세이브 부팅 — savesBlocked 0 · QuestTame errors 0 · q1부터 정상 시작', dbl.QT.stats().savesBlocked === 0 && dbl.QT.currentQuest().id === 'q1');
  ok('A·B QuestTame errors 0 · localStorage 저장/로드 실제 동작(saves>0)', QA.stats().errors === 0 && QB.stats().errors === 0 && A.st.saves > 0 && B.st.saves > 0, { a: QA.stats(), b: QB.stats() });
}

/* ---- q7 대체 경로 2종: ① 유적 프레임 재확인(90프레임 주기) ② v173 내부 fastTravel("v173snow") 경로 ---- */
{
  const E = makeEnv(); E.D.load(); E.QT.ensureState();
  const Q = E.QT, s = Q.ensureState();
  s.stage = 6; s.progress = { q6: { play: 0 }, q7: { lv: 6 } }; E.D.game.hero.lvl = 6;
  E.Z.enterZone('ruins');                 /* q6 진행 중 입장 → q7 탐험 미완 */
  const before = s.stage;
  E.D.arcadeResult('rush', { win: true }); /* 유적 안에서 q6 완료 → stage 7 */
  let done = false;
  for (let i = 0; i < 120 && !done; i++) { E.W.updateField(0.016, { x: 0, z: 0 }); if (s.stage === 8) done = true; }
  ok('q7 대체 경로① — 유적에 먼저 들어가 q6를 완료해도 90프레임 재확인으로 q7 탐험 자동 완료', before === 6 && done && s.stage === 8 && Q.progressOf('q7').explore === 1, { before, stage: s.stage });
}
{
  const E = makeEnv(); E.D.load(); E.QT.ensureState();
  const Q = E.QT, s = Q.ensureState();
  s.stage = 7; s.progress = { q7: { lv: 6 } }; E.D.game.hero.lvl = 6;
  const ft = E.W.fastTravel('v173snow');   /* v173 내부 경로 → 프레임 포착으로 탐험 판정 */
  let done = false;
  for (let i = 0; i < 10 && !done; i++) { E.W.updateField(0.016, { x: 0, z: 0 }); if (s.stage === 8) done = true; }
  ok('q7 대체 경로② — fastTravel("v173snow") 우회 진입도 프레임 포착으로 q7 탐험 자동 완료 · 설원 몹 생성', !!ft && ft.ok === true && done && s.stage === 8 && s.visits.snow === true && E.R.state().mobs.snow === 6, { stage: s.stage, mobs: E.R.state().mobs.snow });
}

/* ================================================================ [5] 발견·수정한 버그 회귀 */
section('[5] 수정 버그 회귀 — ① 카드 클릭 이전 구역 미정리 ② 들판에서 미개방 dungeon enterZone 시 들판 이탈');
{
  /* ① 모든 활성→대상 카드 쌍(마을 포함) — 새 환경에서 단일 활성 · currentZone 일치 · 이전 모듈 active 0 */
  const ALL = ['village', ...ZONES];
  let bad = []; let n = 0;
  for (const from of ALL) {
    for (const to of ZONES) {
      if (from === to) continue;
      const E = makeEnv();
      if (from !== 'village') E.Z.enterZone(from);
      dispatchCardClick(E, to);
      const act = activeZones(E.Z);
      const cur = E.Z.currentZone();
      if (cur !== to || act.length !== 1 || act[0] !== to) bad.push(from + '→' + to + ' cur=' + cur + ' act=' + act.join('+'));
      const v = verifyState(E, to);
      if (v.fail.length) bad.push(from + '→' + to + ': ' + v.fail.join(','));
      n++;
    }
  }
  ok(`회귀① 카드 클릭 전환 매트릭스 ${n}쌍 — 모듈 간(들판→숲/연못, 숲/연못→설원, 유적→들판/숲/연못/설원) 포함 전 쌍 단일 활성·톤 복구 PASS`, bad.length === 0, bad.slice(0, 6));

  /* 수정 전 실패했던 대표 조합 — 명시 확인 */
  const E = makeEnv();
  E.Z.enterZone('ruins');
  dispatchCardClick(E, 'forest');
  ok('회귀① 대표 — 유적 → 숲 카드 클릭: 유적 activeRuins false · fp active forest · 단일 활성 · Fog 숲(9fd9b4) · 유적 배너 off',
    E.Z.currentZone() === 'forest' && E.R.state().activeRuins === false && E.F.state().active === 'forest' && E.M.state().active === null &&
    E.scene.fog.isFogExp2 && E.scene.fog.color.getHex() === 0x9fd9b4 && !E.els.v174rBanner.classList.contains('on') && E.els.v174zBanner.classList.contains('on'));

  /* ② 들판에서 dungeon enterZone — 들판 유지 */
  const E2 = makeEnv();
  E2.Z.enterZone('meadow');
  const r = E2.Z.enterZone('dungeon');
  ok('회귀② 들판에서 enterZone("dungeon") — ok:false not-built · 들판(meadow) 유지 · 마을로 튕기지 않음',
    r.ok === false && r.reason === 'not-built' && E2.Z.currentZone() === 'meadow' && E2.Z.isActive('meadow') === true && E2.M.state().meadow.active === true && E2.village.visible === false, { r, cur: E2.Z.currentZone() });
  const r2 = E2.Z.enterZone('snow');
  ok('회귀② 뒤 정상 전환 — 들판 → 설원 enterZone 정상(들판 해제 · 설원 단일 활성)', r2.ok === true && E2.Z.currentZone() === 'snow' && activeZones(E2.Z).join(',') === 'snow');
}

/* ================================================================ 결과 */
console.log('\n==================================================');
console.log('v175-zone-qa.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED: ' + FAILS.join(' | ')); process.exitCode = 1; }
