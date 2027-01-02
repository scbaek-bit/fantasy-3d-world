/* 🐾 v175 병렬 2 — 들판·숲·연못 야생 몬스터(InstancedMesh 1콜) · 테이밍 완성 검증
   실행: node tests/v175-outer-mobs.test.js   (Node + lib/three.min.js 실제 로드 · Chromium 0 · 스샷 0 · 결정적)

   [0] 문법 · index.html 1줄(ruins 바로 뒤) · 2D Sprite 0 · 기존 파일 규약
   [1] planOuterMobs(순수·결정적) — 들판 8(4/2/2) · 숲 8(4/2/2) · 연못 6(3/2/1) · low 5씩 · 배치 제약 · roam 5~10
   [2] 햇살 들판 — 구역 그룹 자식 InstancedMesh 1콜 · 지형 heightAt 정확 착지 · 배회/바운스 · 이탈 자동 숨김 · 재진입
   [3] 속삭임 숲 — 메시 1콜 8마리 · 개울/스폰 광장 제외 · 부유(밤부엉이) · 홈 반경 유지
   [4] 달빛 연못 — 메시 1콜 6마리 · 호수 밖 착지/배회 · 물방울 정령 부유
   [5] QuestTame 연동 — 종족 등록 · canTame/offerSnack/tryTame · 컨텍스트 [테이밍 시도 · 종명] · E 키 ·
       updateTameBadge 풀 주입/원복 · defeatMob → wildKill(q2 들판 3마리 완료) · dying 연출 · 재진입 리스폰
   [6] 저사양(low) — 구역마다 5마리 자동 축소 · 드로우콜 1 유지
   [7] install 멱등 · 공개 API · state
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
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 800)); }
}
function section(t) { console.log('\n' + t); }

const MOD_PATH = 'js/petland-v175-outer-mobs.js';
const SRC = read(MOD_PATH);
const ZSRC = read('js/petland-v173-zones.js');
const FPSRC = read('js/petland-v174-zones-fp.js');
const MSRC = read('js/petland-v174-zones-meadow.js');
const QSRC = read('js/petland-v173-quest-tame.js');
const RSRC = read('js/petland-v174-zones-ruins.js');
const DATA_SRC = read('js/petland-data.js');
const HTML = read('index.html');
const PET_BLOCK = DATA_SRC.slice(DATA_SRC.indexOf('D.PETS = {'), DATA_SRC.indexOf('D.PET_KEYS'));
const PET_KEYS = new Set([...PET_BLOCK.matchAll(/^\s{2}(\w+):\s*\{ ko:/gm)].map((m) => m[1]));
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

/* ================================================================ [0] 문법 · 로드 */
section('[0] 문법 · index.html 로드 1줄(ruins 바로 뒤) · 2D Sprite 0 · 신규 파일만');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, 'tests/v175-outer-mobs.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 300); }
  }
  ok('node --check — 모듈 + 테스트 통과', syn, err);
  ok('index.html — petland-v175-outer-mobs.js?v=185 정확히 1줄 · ruins 바로 뒤 · </body> 앞',
    (HTML.match(/petland-v175-outer-mobs\.js\?v=185/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v174-zones-ruins.js?v=185') < HTML.indexOf('js/petland-v175-outer-mobs.js?v=185') &&
    HTML.indexOf('js/petland-v175-outer-mobs.js?v=185') < HTML.indexOf('</body>') &&
    HTML.indexOf('js/petland-v174-zones-ruins.js?v=185') > 0 &&
    /petland-v174-zones-ruins\.js\?v=185"><\/script>\s*<script src="js\/petland-v175-outer-mobs\.js\?v=185">/.test(HTML));
  ok('2D Sprite/SpriteMaterial 0 · InstancedMesh + DynamicDrawUsage 사용 · 외부 요청/CDN 0',
    !/new\s+THREE\.Sprite\s*\(/.test(CODE) && !/SpriteMaterial/.test(CODE) && /InstancedMesh/.test(CODE) &&
    /DynamicDrawUsage/.test(CODE) && !/https?:\/\//.test(CODE));
  ok('기존 파일 규약 — index.html 1줄 외 수정 0 (신규 모듈·테스트 독립)', (() => {
    const gd = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, stdio: 'pipe' }).toString().replace(/\n+$/, '').split('\n').filter(Boolean);
    const files = gd.map((l) => l.slice(3).trim());
    const V181 = ['js/petland-v173-quest-tame.js', 'js/petland-v174-zones-ruins.js', 'style-v173-quest-tame.css', 'tests/v173-quest-tame.test.js', 'tests/v174-zones-ruins.test.js', 'tests/v175-zone-qa.test.js', 'tests/v173-zones.test.js', 'tests/v174-zones-fp.test.js', 'tests/v174-zones-meadow.test.js', 'tests/v175-outer-mobs.test.js', 'tests/v181-ruins-chip.test.js']; /* v181 44695: 모카 칩 접기·고대 유적 밀도/안개·지역 알약 여백 */
    return files.every((f) => f === 'index.html' || f === MOD_PATH || V181.indexOf(f) >= 0);
  })());
  ok('공개 별칭 — D.OuterMobs · D.V175OuterMobs · window.V175OuterMobs · module.exports', /D\.OuterMobs = API/.test(SRC) && /D\.V175OuterMobs = API/.test(SRC) && /root\.V175OuterMobs = API/.test(SRC) && /module\.exports = API/.test(SRC));
  ok('v174 구역 모듈 무수정 — 원본 위에 래핑만 (wrapOnce · __v175om) · 3구역 상수 일치(v174Zone-meadow/forest/pond)',
    /function wrapOnce/.test(SRC) && /__v175om/.test(SRC) && /v174Zone-meadow/.test(SRC) && /v174Zone-forest/.test(SRC) && /v174Zone-pond/.test(SRC));
}

/* ================================================================ 공통: 테스트용 런타임 스텁 (v173 + v174 fp/meadow/ruins + v175 + QuestTame 동시 로드) */
function mkEl(id) {
  const classes = new Set();
  return {
    id, innerHTML: '', textContent: '', offsetWidth: 40, _attrs: {}, _html: '', _seen: {},
    style: { setProperty() {}, display: '' },
    classList: {
      add(c) { classes.add(c); }, remove(c) { classes.delete(c); }, contains(c) { return classes.has(c); },
      toggle(c, on) { if (on === undefined) { if (classes.has(c)) { classes.delete(c); return false; } classes.add(c); return true; } if (on) classes.add(c); else classes.delete(c); return !!on; }
    },
    setAttribute(k, v) { this._attrs[k] = v; }, getAttribute(k) { return this._attrs[k] != null ? this._attrs[k] : null; },
    addEventListener() {}, appendChild() {},
    querySelector(sel) {
      const m = /\[([a-z0-9-]+)(?:="([^"]*)")?\]/.exec(sel || '');
      if (!m) return null;
      const attr = m[1], val = m[2];
      const hit = val != null ? this._html.indexOf(attr + '="' + val + '"') >= 0 : this._html.indexOf(attr) >= 0;
      return hit ? { classList: { toggle() {} } } : null;
    },
    insertAdjacentHTML(pos, html) {
      this._html += html; this.innerHTML += html;
      if (html.indexOf('data-v174-zone="') >= 0) this._seen['data-v174-zone'] = true;
      if (html.indexOf('data-v174-ruins=') >= 0) this._seen['data-v174-ruins'] = true;
      if (html.indexOf('data-v173-zone=') >= 0) this._seen['data-v173-zone'] = true;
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
  const st = { enterDungeonCalls: 0, exitDungeonCalls: 0 };
  const W = {
    field: {
      scene, player: { x: 3, z: 6, y: 0, facing: 1.2, vx: 0, vz: 0, vy: 0, speed: 0, jumping: false },
      sun, hemi, amb, cam, hero: { group: heroG }, party, wild: [{ pet: { group: wildGroup } }],
      POND: { x: -30, z: 24, r: 6.2 }, solids: [{ x: 3, z: 6, r: 1, h: 9 }], rocks: [], treeCols: [], fenceArcs: [], occluders: [],
      camYaw: 0.3, camPitch: 0.46, camDist: 12, camTouched: 0, boothLayer: { style: { display: '' } }, t: 0
    },
    renderer: { toneMappingExposure: 1.0 },
    wildV93: { pool: [], wildState() { return { kills: 0, landmarks: { snowfield: { x: 46, z: -74, r: 18 } } }; } },
    updateField: function (dt) {
      const f = this.field;
      f.t = (f.t || 0) + (dt || 0.016);
      /* 마을 원본 흉내: 하루 시간대 톤 · 히어로 y=p.y · 야생 visible 덮어쓰기 · 동반 펫 y */
      f.scene.fog.color.setHex(0x9ed1ff);
      if (f.scene.fog.isFogExp2) { f.scene.fog.density = f.scene.fog.density; } else { f.scene.fog.near = 104; f.scene.fog.far = 430; }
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
    _mkInstFade: function (mesh, count) {
      const arr = new Float32Array(count); arr.fill(1);
      const attr = new THREE.InstancedBufferAttribute(arr, 1); attr.setUsage(THREE.DynamicDrawUsage);
      mesh.geometry.setAttribute('aFade', attr);
      mesh.material.transparent = true;
      return attr;
    }
  };
  const els = {}; ['btnContext', 'v152mhCtx', 'v153WorldModal', 'v153WhGrid', 'worldMapList', 'zoneChip'].forEach((k) => { els[k] = mkEl(k); });
  const created = [];
  const doc = {
    readyState: 'complete', hidden: false, _created: created,
    getElementById(id) { if (els[id]) return els[id]; for (const e of created) if (e.id === id) return e; return null; },
    createElement(tag) { const e = mkEl('made-' + tag); created.push(e); return e; },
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
    W,
    game: { time: 0.4, daily: { day: 2 }, coins: 0, snacks: 5, hero: { lvl: 6, xp: 0, gearLv: 1 }, captured: [], nextUid: 1, arcade: { tickets: 0 }, shop: { tickets: 0 }, dishes: { golden: 0, spicy: 0, moon: 0 } },
    save: function () { return true; },
    UI: {
      toast(t, tone) { toasts.push({ t, tone }); },
      icon() { return '<svg/>'; },
      refreshHud() {},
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
    window: win, CPL: D, THREE, console, Math, JSON, Object, Array, String, Number, isFinite, Date, RegExp, parseInt, parseFloat,
    setTimeout: function () { return 0; }, clearTimeout: function () {}, setInterval: function () { return 0; }, clearInterval: function () {}
  };
  vm.createContext(sb);
  vm.runInContext(ZSRC, sb, { filename: 'js/petland-v173-zones.js' });
  vm.runInContext(FPSRC, sb, { filename: 'js/petland-v174-zones-fp.js' });
  vm.runInContext(MSRC, sb, { filename: 'js/petland-v174-zones-meadow.js' });
  /* 실제 QuestTame 모듈 — 문서 없는 별도 샌드박스(부팅 생략, API 만) — 같은 D/W 공유 */
  let QT = null;
  if (opts.withQT) {
    const sb2 = {
      console, Math, JSON, Object, Array, String, Number, isFinite, isNaN, Date, RegExp, parseInt, parseFloat,
      CPL: D, W, setTimeout: function () { return 0; }, clearTimeout: function () {}, setInterval: function () { return 0; }, clearInterval: function () {}
    };
    sb2.window = sb2; sb2.CPL = D;
    vm.createContext(sb2);
    vm.runInContext(QSRC, sb2, { filename: 'js/petland-v173-quest-tame.js' });
    QT = D.QuestTame;
    win.QuestTame = QT;
  }
  vm.runInContext(RSRC, sb, { filename: 'js/petland-v174-zones-ruins.js' });
  vm.runInContext(SRC, sb, { filename: MOD_PATH });
  if (opts.quality) W.quality = opts.quality;
  return { win, D, W, Z: D.Zones, O: D.OuterMobs, QT, scene, village, sky, wildGroup, sun, hemi, amb, heroG, fog0, cam, party, els, doc, created, toasts, listeners, sb, st };
}
const ZONE_GROUP = (env, zone) => env.scene.children.find((c) => c.name === 'v174Zone-' + zone) || null;
const MOB_MESH = (env, zone) => { const g = ZONE_GROUP(env, zone); if (!g) return null; return g.children.find((c) => c.name === 'v175' + zone + '_mobs') || null; };
const frames = (env, n, dt) => { for (let i = 0; i < n; i++) env.W.updateField(dt); };
const mScale = (mesh, i) => { const a = mesh.instanceMatrix.array, o = i * 16; return Math.hypot(a[o], a[o + 1], a[o + 2]); };   /* Y회전과 무관한 x 스케일(열 길이) */
const mScaleY = (mesh, i) => { const a = mesh.instanceMatrix.array, o = i * 16; return Math.hypot(a[o + 4], a[o + 5], a[o + 6]); };
const mY = (mesh, i) => mesh.instanceMatrix.array[i * 16 + 13];
const mX = (mesh, i) => mesh.instanceMatrix.array[i * 16 + 12];
const mZ = (mesh, i) => mesh.instanceMatrix.array[i * 16 + 14];

/* ================================================================ [1] 순수 계획 */
section('[1] planOuterMobs(순수·결정적) — 구성 · low · 배치 제약 · roam');
const ENV0 = makeEnv();
{
  const O = ENV0.O, Z = ENV0.Z, W = ENV0.W, FZ = ENV0.D.V174Zones;
  ok('모듈 로드 — D.OuterMobs.version 175 · name OuterMobs · window.V175OuterMobs 연결 · hookErrors 0',
    !!O && O.version === 175 && O.name === 'OuterMobs' && ENV0.win.V175OuterMobs === O && O.state().hookErrors === 0 && O.state().errors === 0);
  const PM = O.planOuterMobs('meadow'), PF = O.planOuterMobs('forest'), PP = O.planOuterMobs('pond');
  const cnt = (arr, src) => arr.filter((m) => m.src === src).length;
  ok('햇살 들판 8마리 — 초록 슬라임×4 · 들토끼×2 · 꼬마 들소×2 (≤8)', PM.length === 8 && cnt(PM, 'blob/green_blob') === 4 && cnt(PM, 'big/bunny') === 2 && cnt(PM, 'big/little_bison') === 2, PM.map((m) => m.ko));
  ok('속삭임 숲 8마리 — 숲 버섯×4 · 꼬마 늑대×2 · 밤부엉이×2 (≤8)', PF.length === 8 && cnt(PF, 'blob/forest_shroom') === 4 && cnt(PF, 'big/little_wolf') === 2 && cnt(PF, 'flying/night_owl') === 2, PF.map((m) => m.ko));
  ok('달빛 연못 6마리 — 물방울 정령×3 · 달빛 개구리×2 · 꼬마 거북×1', PP.length === 6 && cnt(PP, 'flying/water_wisp') === 3 && cnt(PP, 'blob/moon_frog') === 2 && cnt(PP, 'blob/little_turtle') === 1, PP.map((m) => m.ko));
  const all = PM.concat(PF, PP);
  ok('종족 이름(ko) 정확 — 초록 슬라임·들토끼·꼬마 들소·숲 버섯·꼬마 늑대·밤부엉이·물방울 정령·달빛 개구리·꼬마 거북',
    ['초록 슬라임', '들토끼', '꼬마 들소', '숲 버섯', '꼬마 늑대', '밤부엉이', '물방울 정령', '달빛 개구리', '꼬마 거북'].every((ko) => all.some((m) => m.ko === ko)));
  ok('런타임 계약 필드 — src·ko·hp·maxHp(=hp>0)·roam 5~10·결정적(같은 시드 두 번 동일)',
    all.every((m) => m.src && m.ko && m.maxHp > 0 && m.hp === m.maxHp && m.roam >= 5 && m.roam <= 10 && Number.isFinite(m.x) && Number.isFinite(m.z) && Number.isFinite(m.phase)) &&
    JSON.stringify(O.planOuterMobs('meadow')) === JSON.stringify(PM) && JSON.stringify(O.planOuterMobs('pond')) === JSON.stringify(PP) && JSON.stringify(O.planOuterMobs('forest')) === JSON.stringify(PF));
  ok('배치 제약 — 전부 zonePassable(여유 2.4m) · 서로 14m 이상 · 경계/포탈/스폰 광장 밖', (() => {
    for (const [zone, arr] of [['meadow', PM], ['forest', PF], ['pond', PP]]) {
      for (let i = 0; i < arr.length; i++) {
        if (!O.zonePassable(zone, arr[i].x, arr[i].z, 2.4)) return false;
        for (let j = i + 1; j < arr.length; j++) if (Math.hypot(arr[i].x - arr[j].x, arr[i].z - arr[j].z) < 13.9) return false;
      }
    }
    return true;
  })());
  ok('구역별 지형 제약 — 들판 풍차(64,-46)·이정표(-11,33)·입구 길 밖 · 숲 개울(|z-streamZ|≥12.4) 밖 · 연못 호수(r≥73) 밖',
    PM.every((m) => Math.hypot(m.x - 64, m.z + 46) >= 13 && Math.hypot(m.x + 11, m.z - 33) >= 8 && !(Math.abs(m.x) < 9 && m.z > 26 && m.z < 66)) &&
    PF.every((m) => Math.abs(m.z - FZ.streamZ(m.x)) >= 12.4 && Math.hypot(m.x, m.z - 46) >= 26) &&
    PP.every((m) => Math.hypot(m.x, m.z) >= 73 && Math.hypot(m.x, m.z) <= 187 && !(Math.abs(m.x) < 10 && m.z > 54)));
  const L = { meadow: O.planOuterMobs('meadow', { low: true }), forest: O.planOuterMobs('forest', { low: true }), pond: O.planOuterMobs('pond', { low: true }) };
  ok('저사양(low) — 구역마다 5마리로 축소 · 비율 유지(들판 2/2/1 · 숲 2/2/1 · 연못 2/2/1)',
    L.meadow.length === 5 && cnt(L.meadow, 'blob/green_blob') === 2 && cnt(L.meadow, 'big/bunny') === 2 && cnt(L.meadow, 'big/little_bison') === 1 &&
    L.forest.length === 5 && cnt(L.forest, 'blob/forest_shroom') === 2 && cnt(L.forest, 'big/little_wolf') === 2 && cnt(L.forest, 'flying/night_owl') === 1 &&
    L.pond.length === 5 && cnt(L.pond, 'flying/water_wisp') === 2 && cnt(L.pond, 'blob/moon_frog') === 2 && cnt(L.pond, 'blob/little_turtle') === 1);
  ok('groundAt(순수) — meadow=Z.meadowHeightAt · forest=Z.heightAtForest · pond=Z.heightAtPond 와 동일(연못 중앙 섬 1.35m 포함)',
    O.groundAt('meadow', 55, 70) === Z.meadowHeightAt(55, 70) && O.groundAt('forest', 70, -20) === Z.heightAtForest(70, -20) && O.groundAt('pond', 90, 20) === Z.heightAtPond(90, 20) &&
    O.groundAt('pond', 0, 0) === Z.heightAtPond(0, 0) && O.groundAt('pond', 0, 0) > 0.5 && Number.isFinite(O.groundAt('forest', -90, -90)));
  ok('아직 미진입 — packs 없음 · currentZone null · updateField 원본만 동작 (frames 0)', O.state().frames === 0 && O.state().active === null && O.mobsOf('meadow').length === 0 && ENV0.W.findContext().type === 'cafe');
}

/* ================================================================ [2] 햇살 들판 런타임 */
section('[2] 햇살 들판 — 구역 그룹 자식 InstancedMesh 1콜 · 지형 착지 · 배회/바운스 · 이탈 자동 숨김 · 재진입');
const ENV = makeEnv({ withQT: true });
{
  const O = ENV.O, Z = ENV.Z, W = ENV.W, Fd = W.field;
  const ent = Z.enterZone('meadow');
  ok('D.Zones.enterZone("meadow") — ok · id meadow · built true', ent && ent.ok === true && ent.id === 'meadow' && ent.built === true && Z.currentZone() === 'meadow', { id: ent && ent.id });
  ok('진입 직후 프레임 전 — 아직 몹 팩 없음(frames 0)', O.state().frames === 0 && !!ZONE_GROUP(ENV, 'meadow'));
  W.updateField(0.016);
  const grp = ZONE_GROUP(ENV, 'meadow');
  const mesh = MOB_MESH(ENV, 'meadow');
  const mm = O.meadowMobs();
  ok('첫 프레임 — 구역 그룹(v174Zone-meadow)의 자식으로 몹 InstancedMesh 1개 부착 · 이름 v175meadow_mobs',
    !!mesh && mesh.parent === grp && mesh.isInstancedMesh === true && grp.visible === true && grp.children.filter((c) => /_mobs$/.test(c.name)).length === 1);
  ok('드로우콜 기여 1콜 · InstancedMesh 1 · 인스턴스 8 · DynamicDrawUsage · 버텍스 컬러 + 인스턴스 컬러',
    mesh.count === 8 && mesh.instanceMatrix.usage === THREE.DynamicDrawUsage && mesh.material.vertexColors === true && !!mesh.instanceColor &&
    O.meadowMobsStats().drawCalls === 1 && O.meadowMobsStats().instancedMeshes === 1 && O.meadowMobsStats().instances === 8 && O.meadowMobsStats().low === false, O.meadowMobsStats());
  ok('로우폴리 합성 지오메트리 — 들판 테마(≈120~420삼각형 · 버텍스 컬러 · 원점 발 y=0)',
    O.meadowMobsStats().triangles >= 120 && O.meadowMobsStats().triangles <= 420 && O.meadowMobsStats().vertices === O.meadowMobsStats().triangles * 3 && !!mesh.geometry.attributes.color && mesh.geometry.boundingBox === null);
  ok('몹 8마리(4/2/2) — 런타임 필드 src·ko·hp·maxHp·active·dying·x·z·_v173Tamed 보유 · 마을 풀 영구 등록 0',
    mm.length === 8 && mm.filter((m) => m.src === 'blob/green_blob').length === 4 && mm.filter((m) => m.src === 'big/bunny').length === 2 && mm.filter((m) => m.src === 'big/little_bison').length === 2 &&
    mm.every((m) => m.src && m.ko && m.maxHp > 0 && m.hp === m.maxHp && m.active === true && m.dying === false && m._v173Tamed === false && Number.isFinite(m.x) && Number.isFinite(m.z)) &&
    W.wildV93.pool.length === 0 && O.state().builds === 1 && O.state().frames === 1);
  ok('지형 정확 착지 — 모든 몹 y === meadowHeightAt(x,z) · 인스턴스 행렬 = 위치(x,z) + y오프셋(±바운스)',
    mm.every((m, i) => m.y === Z.meadowHeightAt(m.x, m.z)) && mm.every((m, i) => Math.abs(mY(mesh, i) - m.y) <= m.hover + Math.max(m.hop, m.bob) + 0.001) &&
    mm.every((m, i) => Math.abs(mX(mesh, i) - m.x) < 0.001 && Math.abs(mZ(mesh, i) - m.z) < 0.001));
  ok('홈 반경 5~10m — 모든 몹 roam 5~10 · 초기 위치 = 홈', mm.every((m) => m.roam >= 5 && m.roam <= 10 && m.x === m.homeX && m.z === m.homeZ));

  /* ---- 배회 · 바운스 ---- */
  const start = mm.map((m) => ({ x: m.x, z: m.z }));
  const yOffSamples = mm.map(() => []);
  const mat0 = mesh.instanceMatrix.array.slice();
  for (let f = 0; f < 80; f++) {
    W.updateField(0.1);
    for (let i = 0; i < mm.length; i++) yOffSamples[i].push(mY(mesh, i) - mm[i].y);
  }
  const movedAny = mm.some((m, i) => Math.hypot(m.x - start[i].x, m.z - start[i].z) > 0.25 || m.traveled > 0.25);
  ok('배회 AI — 80프레임(0.1s×80) 뒤 이동(위치 변화·traveled>0) · 모두 홈 반경(roam+0.3m) 안',
    movedAny && mm.every((m) => Math.hypot(m.x - m.homeX, m.z - m.homeZ) <= m.roam + 0.3) && mm.every((m) => Number.isFinite(m.ry)));
  ok('배회 중에도 지형 착지 유지 — y === meadowHeightAt(x,z) · 모든 몹 zonePassable(여유 0.3)',
    mm.every((m) => m.y === Z.meadowHeightAt(m.x, m.z)) && mm.every((m) => O.zonePassable('meadow', m.x, m.z, 0.3)));
  ok('인스턴스 행렬 DynamicDrawUsage 실갱신 — 80프레임 뒤 행렬 변화(위치·바운스)', !mat0.every((v, i) => v === mesh.instanceMatrix.array[i]) && mesh.instanceMatrix.usage === THREE.DynamicDrawUsage);
  const slime = mm.find((m) => m.src === 'blob/green_blob'); const si = slime.idx;
  const bunny = mm.find((m) => m.src === 'big/bunny'); const bi = bunny.idx;
  const bison = mm.find((m) => m.src === 'big/little_bison'); const ci = bison.idx;
  const range = (a) => Math.max.apply(null, a) - Math.min.apply(null, a);
  ok('바운스/호흡 애니메이션 — 슬라임 y오프셋 진폭>0.05(±0.14) · 들토끼 깡충 y오프셋 0~0.36(진폭>0.15) · 들소 완만(진폭>0.03)',
    range(yOffSamples[si]) > 0.05 && Math.max.apply(null, yOffSamples[si]) <= 0.15 + 1e-6 &&
    range(yOffSamples[bi]) > 0.15 && Math.max.apply(null, yOffSamples[bi]) <= 0.37 + 1e-6 && Math.min.apply(null, yOffSamples[bi]) >= -1e-6 &&
    range(yOffSamples[ci]) > 0.03 && Math.max.apply(null, yOffSamples[ci]) <= 0.08 + 1e-6);
  ok('들토끼 스쿼시&스트레치 — 인스턴스 y 스케일이 프레임마다 미세 변형(0.94~1.06 × size)', (() => {
    const sx = []; for (let i = 0; i < 24; i++) { W.updateField(0.1); sx.push(mScaleY(mesh, bi)); }
    return range(sx) > 0.01 && sx.every((v) => v >= bunny.size * 0.94 - 1e-3 && v <= bunny.size * 1.06 + 1e-3);
  })());

  /* ---- 이탈 → 자동 숨김(0 드로우콜) ---- */
  const frBefore = O.state().frames;
  const lv = Z.leaveZone();
  W.updateField(0.016);
  ok('이탈 — currentZone null · 들판 그룹 visible false → 몹 메시도 그룹 자식이라 자동 숨김(0 드로우콜) · 프레임 정지',
    lv.ok === true && Z.currentZone() === null && grp.visible === false && mesh.parent === grp && O.state().frames === frBefore && grp.children.filter((c) => c.name === 'v175meadow_mobs').length === 1);
  ok('마을 프레임 — 몹 갱신 없음(frames 그대로) · 기존 야생 풀 0 유지 · findContext 원본(cafe)', W.findContext().type === 'cafe' && W.wildV93.pool.length === 0);

  /* ---- 재진입 — 중복 빌드 0 ---- */
  const childrenBefore = grp.children.length;
  const ent2 = Z.enterZone('meadow'); W.updateField(0.016);
  ok('재진입 — 같은 그룹 재사용 · 몹 메시 중복 0 · builds 1 유지 · respawns 1 · 그룹 visible true',
    ent2.ok === true && grp.visible === true && grp.children.length === childrenBefore && O.state().builds === 1 && O.state().respawns === 1 &&
    grp.children.filter((c) => c.name === 'v175meadow_mobs').length === 1 && MOB_MESH(ENV, 'meadow') === mesh);
}

/* ================================================================ [3] 속삭임 숲 런타임 */
section('[3] 속삭임 숲 — 1콜 8마리 · 개울/스폰 광장 제외 · 밤부엉이 부유 · 홈 반경 유지');
{
  const O = ENV.O, Z = ENV.Z, W = ENV.W, Fd = W.field, FZ = ENV.D.V174Zones;
  const ent = Z.enterZone('forest');
  ok('D.Zones.enterZone("forest") — 들판에서 전환 성공 · currentZone forest · 들판 그룹 hidden',
    ent.ok === true && ent.id === 'forest' && Z.currentZone() === 'forest' && ZONE_GROUP(ENV, 'meadow').visible === false);
  W.updateField(0.016);
  const grp = ZONE_GROUP(ENV, 'forest'); const mesh = MOB_MESH(ENV, 'forest'); const mm = O.forestMobs();
  ok('속삭임 숲 몹 — 구역 그룹(v174Zone-forest) 자식 v175forest_mobs 1콜(8 인스턴스) · DynamicDrawUsage · stats drawCalls 1',
    !!mesh && mesh.parent === grp && mesh.isInstancedMesh === true && mesh.count === 8 && mesh.instanceMatrix.usage === THREE.DynamicDrawUsage &&
    O.forestMobsStats().drawCalls === 1 && O.forestMobsStats().instances === 8 && O.state().builds === 2 && O.state().respawns === 1);
  ok('구성 — 숲 버섯×4 · 꼬마 늑대×2 · 밤부엉이×2 · 지형 착지 y === heightAtForest(x,z)',
    mm.length === 8 && mm.filter((m) => m.src === 'blob/forest_shroom').length === 4 && mm.filter((m) => m.src === 'big/little_wolf').length === 2 && mm.filter((m) => m.src === 'flying/night_owl').length === 2 &&
    mm.every((m) => m.y === Z.heightAtForest(m.x, m.z)));
  ok('배치 — 개울(|z-streamZ|≥12.4) 밖 · 스폰 개활지(중심 0,46 · 26m) 밖 · 경계 r≤227 안 · 포탈/스폰 광장 밖',
    mm.every((m) => Math.abs(m.z - FZ.streamZ(m.x)) >= 12.4 && Math.hypot(m.x, m.z - 46) >= 26 && Math.hypot(m.x, m.z) <= 220 && O.zonePassable('forest', m.x, m.z, 2.4)) === true);
  const owl = mm.find((m) => m.src === 'flying/night_owl'); const oi = owl.idx;
  const wolf = mm.find((m) => m.src === 'big/little_wolf'); const wi = wolf.idx;
  const owlOff = [], wolfOff = [];
  const start = mm.map((m) => ({ x: m.x, z: m.z }));
  for (let f = 0; f < 80; f++) {
    W.updateField(0.1);
    owlOff.push(mY(mesh, oi) - owl.y); wolfOff.push(mY(mesh, wi) - wolf.y);
  }
  ok('배회 — 숲에서도 이동 · 홈 반경(roam+0.3) 유지 · 지형 착지 유지 · 개울/경계 침범 0',
    mm.some((m, i) => Math.hypot(m.x - start[i].x, m.z - start[i].z) > 0.2 || m.traveled > 0.2) &&
    mm.every((m) => Math.hypot(m.x - m.homeX, m.z - m.homeZ) <= m.roam + 0.3 && m.y === Z.heightAtForest(m.x, m.z)) &&
    mm.every((m) => Math.abs(m.z - FZ.streamZ(m.x)) >= 10.3 && O.zonePassable('forest', m.x, m.z, 0.3)));
  const range = (a) => Math.max.apply(null, a) - Math.min.apply(null, a);
  ok('밤부엉이 부유 — 지면 위 1.25m 호버 ±0.20 흔들림(오프셋 1.03~1.47 · 진폭>0.1) · 꼬마 늑대 깡충(0~0.17)',
    owlOff.every((v) => v >= 1.04 && v <= 1.47) && range(owlOff) > 0.1 && owlOff.some((v) => v > 1.35) &&
    wolfOff.every((v) => v >= -1e-6 && v <= 0.18) && range(wolfOff) > 0.08);
}

/* ================================================================ [4] 달빛 연못 런타임 */
section('[4] 달빛 연못 — 1콜 6마리 · 호수 밖 착지/배회 · 물방울 정령 부유');
{
  const O = ENV.O, Z = ENV.Z, W = ENV.W;
  const ent = Z.enterZone('pond');
  ok('D.Zones.enterZone("pond") — 숲에서 전환 · currentZone pond · 숲 그룹 hidden · 포탈/스폰(0,80)',
    ent.ok === true && ent.id === 'pond' && Z.currentZone() === 'pond' && ZONE_GROUP(ENV, 'forest').visible === false);
  W.updateField(0.016);
  const grp = ZONE_GROUP(ENV, 'pond'); const mesh = MOB_MESH(ENV, 'pond'); const mm = O.pondMobs();
  ok('달빛 연못 몹 — 구역 그룹(v174Zone-pond) 자식 v175pond_mobs 1콜(6 인스턴스) · stats drawCalls 1 · DynamicDrawUsage',
    !!mesh && mesh.parent === grp && mesh.isInstancedMesh === true && mesh.count === 6 && mesh.instanceMatrix.usage === THREE.DynamicDrawUsage &&
    O.pondMobsStats().drawCalls === 1 && O.pondMobsStats().instances === 6 && O.state().builds === 3 && O.state().respawns === 1);
  ok('구성 — 물방울 정령×3 · 달빛 개구리×2 · 꼬마 거북×1 · 지형 착지 y === heightAtPond(x,z)',
    mm.length === 6 && mm.filter((m) => m.src === 'flying/water_wisp').length === 3 && mm.filter((m) => m.src === 'blob/moon_frog').length === 2 && mm.filter((m) => m.src === 'blob/little_turtle').length === 1 &&
    mm.every((m) => m.y === Z.heightAtPond(m.x, m.z)));
  ok('배치 — 전부 호수(r≥73) 밖 · 경계 r≤187 안 · 남쪽 입구 길 밖', mm.every((m) => Math.hypot(m.x, m.z) >= 73 && Math.hypot(m.x, m.z) <= 187 && O.zonePassable('pond', m.x, m.z, 2.4)) === true);
  const wisp = mm.find((m) => m.src === 'flying/water_wisp'); const wi = wisp.idx;
  const frog = mm.find((m) => m.src === 'blob/moon_frog'); const fi = frog.idx;
  const wispOff = [], frogOff = [], minR = [];
  const start = mm.map((m) => ({ x: m.x, z: m.z }));
  for (let f = 0; f < 80; f++) {
    W.updateField(0.1);
    wispOff.push(mY(mesh, wi) - wisp.y); frogOff.push(mY(mesh, fi) - frog.y);
    for (const m of mm) minR.push(Math.hypot(m.x, m.z));
  }
  ok('배회 — 연못 호숫가에서 이동 · 홈 반경 유지 · 80프레임 내내 호수(r≥70.5) 밖 · 경계 r≤184.4 · 지형 착지 유지',
    mm.some((m, i) => Math.hypot(m.x - start[i].x, m.z - start[i].z) > 0.15 || m.traveled > 0.15) &&
    mm.every((m) => Math.hypot(m.x - m.homeX, m.z - m.homeZ) <= m.roam + 0.3 && m.y === Z.heightAtPond(m.x, m.z)) &&
    Math.min.apply(null, minR) >= 70.5 && mm.every((m) => Math.hypot(m.x, m.z) <= 184.4));
  const range = (a) => Math.max.apply(null, a) - Math.min.apply(null, a);
  ok('물방울 정령 부유 — 지면 위 0.85m ±0.20(오프셋 0.64~1.06 · 진폭>0.1) · 달빛 개구리 깡충(0~0.43)',
    wispOff.every((v) => v >= 0.64 && v <= 1.06) && range(wispOff) > 0.1 && frogOff.every((v) => v >= -1e-6 && v <= 0.43) && range(frogOff) > 0.15);

  /* 포탈 컨텍스트 우선순위 — 포탈 범위 안에서는 테이밍 문맥이 뜨지 않는다 */
  const Fd = W.field;
  Fd.player.x = 0; Fd.player.z = 86;
  const pc = W.findContext();
  ok('포탈 우선 — 연못 포탈 4.6m 안 findContext 는 v174portal(마을로 귀환) · 테이밍 문맥 아님', !!pc && pc.type === 'v174portal' && pc.name === '마을로 귀환');
  Fd.player.x = 0; Fd.player.z = 80;
}

/* ================================================================ [5] QuestTame 연동 */
section('[5] QuestTame 테이밍·처치 — 종족 등록 · canTame/offerSnack/tryTame · 컨텍스트 · E 키 · 배지 훅 · wildKill(q2) · 리스폰');
const ENVQ = makeEnv({ withQT: true });
{
  const O = ENVQ.O, Z = ENVQ.Z, W = ENVQ.W, Fd = W.field, QT = ENVQ.QT;
  const origKey = (k) => (QT.MONSTER_SPECIES[k] ? QT.MONSTER_SPECIES[k].ko : null);
  ok('QuestTame 실제 모듈 로드 · 테이밍 배지 훅 설치(체인 — v175 래퍼가 v174r 래퍼를 감쌈)',
    !!QT && QT.version === 173 && QT.updateTameBadge.__v175om === true && QT.updateTameBadge.__v175omOrig.__v174r === true && ENVQ.D.QuestTame === QT);
  const NEW7 = ['big/little_bison', 'blob/forest_shroom', 'big/little_wolf', 'flying/night_owl', 'flying/water_wisp', 'blob/moon_frog', 'blob/little_turtle'];
  ok('신규 종족 7종 등록(추가형) — 기존 blob/green_blob·big/bunny 는 원래 등록 유지 · 지급 펫은 petland-data D.PETS 실존 키 · 간식은 TAME_SNACKS 실존 키',
    O.state().speciesAdded === 7 && origKey('blob/green_blob') === '초록 슬라임' && origKey('big/bunny') === '들토끼' &&
    NEW7.every((k) => QT.MONSTER_SPECIES[k] && PET_KEYS.has(QT.MONSTER_SPECIES[k].pet) && !!QT.TAME_SNACKS[QT.MONSTER_SPECIES[k].snack]) &&
    Object.keys(O.SPECIES).every((k) => PET_KEYS.has(O.SPECIES[k].pet) && !!QT.TAME_SNACKS[O.SPECIES[k].snack]) && PET_KEYS.size === 24,
    { pets: PET_KEYS.size, added: O.state().speciesAdded });
  ok('종족 매핑 — 꼬마 들소(cow/gold_burger) · 숲 버섯(koala/parfait) · 꼬마 늑대(dog/berry_cupcake) · 밤부엉이(parrot/moon_latte) · 물방울 정령(fish/icecream) · 달빛 개구리(crab/moon_latte) · 꼬마 거북(penguin/pink_donut)',
    (() => { const chk = [['big/little_bison', '꼬마 들소', 'cow', 'gold_burger'], ['blob/forest_shroom', '숲 버섯', 'koala', 'parfait'], ['big/little_wolf', '꼬마 늑대', 'dog', 'berry_cupcake'], ['flying/night_owl', '밤부엉이', 'parrot', 'moon_latte'], ['flying/water_wisp', '물방울 정령', 'fish', 'icecream'], ['blob/moon_frog', '달빛 개구리', 'crab', 'moon_latte'], ['blob/little_turtle', '꼬마 거북', 'penguin', 'pink_donut']]; return chk.every(([s, ko, pet, snack]) => { const sp = QT.speciesOf(s); return sp.known === true && sp.ko === ko && sp.pet === pet && sp.snack === snack; }); })());

  /* ---- q2 (햇살 들판 몬스터 3마리 처치) 진행 상태로 들판 진입 ---- */
  ENVQ.D.game.questTame = QT.defaultQuestTame();
  ENVQ.D.game.questTame.stage = 2;
  ENVQ.D.game.questTame.progress = { q2: { kill: 0 } };
  ENVQ.D.game.questTame.materials.captureSnack = 1;
  ENVQ.D.game.snacks = 5;
  const en = Z.enterZone('meadow'); W.updateField(0.016);
  const mm = O.meadowMobs(), mesh = MOB_MESH(ENVQ, 'meadow');
  ok('들판 진입 · 프레임 — 몹 8마리 · q2 진행 초기화 · 풀 영구 등록 0', en.ok === true && mm.length === 8 && ENVQ.D.game.questTame.progress.q2.kill === 0 && W.wildV93.pool.length === 0);

  const s0 = mm.find((m) => m.src === 'blob/green_blob');
  const full = QT.canTame(s0);
  ok('canTame(HP 100%) — can false · notReady · 종족 초록 슬라임(caterpillar · pink_donut)', full.can === false && full.reason === 'notReady' && full.species.ko === '초록 슬라임' && full.species.pet === 'caterpillar' && full.species.snack === 'pink_donut');
  const off = QT.offerSnack(s0, 'pink_donut');
  ok('offerSnack(선호 간식 pink_donut) — match true · can true · chance 1.0', off.ok === true && off.match === true && off.can === true && off.chance === 1.0);
  s0.hp = Math.ceil(s0.maxHp * 0.3);
  const lowHp = QT.canTame(s0);
  ok('canTame(HP 30% ≤ 35%) — can true · ability hp · chance 0.65', lowHp.can === true && lowHp.ability === 'hp' && lowHp.chance === 0.65);
  s0.hp = s0.maxHp;

  /* ---- 컨텍스트: 5.2m 이내 [테이밍 시도 · 종명] ---- */
  Fd.player.x = 0; Fd.player.z = 46;
  ok('스폰(0,46) — 5.2m 안 몹 없음 · 포탈 밖 → findContext null(테이밍 문맥 없음)', W.findContext() === null);
  Fd.player.x = s0.x; Fd.player.z = s0.z;
  const ctx = W.findContext();
  ok('findContext — 포획 가능 몹 5m 안 [테이밍 시도 · 초록 슬라임](v175tame · zone meadow) · Fd.ctx 도 갱신',
    !!ctx && ctx.type === 'v175tame' && ctx.zone === 'meadow' && ctx.name === '테이밍 시도 · 초록 슬라임' && ctx.mob === s0 && Fd.ctx === ctx);
  ENVQ.D.UI.updateContextLabel();
  ok('컨텍스트 라벨 — [테이밍 시도 · 초록 슬라임] 표시 · data-type v175tame · paw 아이콘 · 원본 숨김 호출 0',
    ENVQ.els.btnContext.classList.contains('show') && /테이밍 시도 · 초록 슬라임/.test(ENVQ.els.btnContext.innerHTML) &&
    ENVQ.els.btnContext.getAttribute('data-type') === 'v175tame' && !ENVQ.D.UI._origCtxCalls);

  /* ---- E 키 → tryTameNearest(선호 간식 확정 성공) ---- */
  const winKeys = ENVQ.listeners.win.filter((l) => l.type === 'keydown' && l.cap === true);
  let stopped = 0;
  const evtE = { code: 'KeyE', key: 'e', target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { stopped++; } };
  for (const l of winKeys) l.fn(evtE);
  const q1 = ENVQ.D.game.questTame;
  ok('E 키(테이밍) — 선호 간식 확정 성공 · 도감 등록(blob/green_blob) · 펫 합류(caterpillar) · 포획 간식 1→0 · mob._v173Tamed/tamed/active=false',
    stopped === 1 && s0._v173Tamed === true && s0.tamed === true && s0.active === false && q1.tameDex['blob/green_blob'] && q1.tameDex['blob/green_blob'].count === 1 &&
    q1.tameDex['blob/green_blob'].petKey === 'caterpillar' && q1.materials.captureSnack === 0 && ENVQ.D.game.captured.some((c) => c.key === 'caterpillar') && O.state().tames === 1,
    { dex: Object.keys(q1.tameDex), mat: q1.materials.captureSnack, captured: ENVQ.D.game.captured });
  ok('테이밍 성공 토스트 — 「초록 슬라임」 합류 문구', ENVQ.toasts.some((t) => /테이밍 성공/.test(t.t) && /초록 슬라임/.test(t.t)));
  W.updateField(0.016);
  ok('테이밍된 몹 — 다음 프레임 인스턴스 숨김(스케일 0.0001 · y -999) · 다른 몹은 그대로 표시',
    Math.abs(mScale(mesh, s0.idx) - 0.0001) < 1e-6 && Math.abs(mY(mesh, s0.idx) + 999) < 0.01 && mScale(mesh, mm.find((m) => m.active).idx) > 0.5);

  /* ---- 배지 훅: 계산 중에만 pool 주입 → 끝나면 원복 ---- */
  const pool = W.wildV93.pool; const recP = []; const origPush = pool.push;
  pool.push = function () { for (const a of arguments) recP.push(a); return origPush.apply(this, arguments); };
  QT.updateTameBadge();
  ok('QuestTame.updateTameBadge 래퍼 — 계산 중에만 활성 7마리를 pool 에 주입 → 호출 뒤 pool 원복(0)',
    recP.length === 7 && pool.length === 0 && recP.every((m) => m && m.zone === 'meadow' && m.active === true && m._v173Tamed === false));
  pool.push = origPush;

  /* ---- 간식 0 + 약화 아닌 몹 → 문맥 비노출 ---- */
  const s1 = mm.filter((m) => m.src === 'big/bunny' && m.active && !m._v173Tamed)[0];
  Fd.player.x = s1.x; Fd.player.z = s1.z;
  ENVQ.D.game.snacks = 0; ENVQ.D.game.questTame.materials.captureSnack = 0;
  ok('포획 간식 0 · HP 100% 몹 — 테이밍 문맥 비노출(findContext null · canTameNearest null)', W.findContext() === null && O.canTameNearest('meadow') === null);
  ENVQ.D.UI.updateContextLabel();
  ok('컨텍스트 라벨 — 테이밍 불가 시 버튼 숨김(원본 위임)', !ENVQ.els.btnContext.classList.contains('show'));
  ENVQ.D.game.questTame.materials.captureSnack = 1;
  ok('포획 간식 1 보유 — 다른 종(들토끼)에 [테이밍 시도 · 들토끼] 문맥 복귀 · 5.2m 밖이면 없음', (() => { const c = W.findContext(); const here = !!c && c.type === 'v175tame' && c.mob === s1; Fd.player.x = s1.x + 8; Fd.player.z = s1.z; const far = W.findContext(); Fd.player.x = s1.x; Fd.player.z = s1.z; return here && far === null; })());

  /* ---- defeatMob → dying + wildKill · q2 3마리 완료 ---- */
  const b0 = mm.find((m) => m.src === 'big/little_bison' && m.active && !m._v173Tamed);
  const r0 = mm.find((m) => m.src === 'big/bunny' && m.active && !m._v173Tamed);
  const s2 = mm.filter((m) => m.src === 'blob/green_blob' && m.active && !m._v173Tamed)[1];
  const kills0 = QT.state().kills.total;
  const d1 = O.defeatMob(b0);
  ok('defeatMob(꼬마 들소) — dying 처리 · hp 0 · QuestTame.notify("wildKill",1,{src}) · kills.total +1 · bySpecies big/little_bison +1 · q2 kill 1',
    d1.ok === true && b0.dying === true && b0.hp === 0 && QT.state().kills.total === kills0 + 1 && QT.state().kills.bySpecies['big/little_bison'] === 1 &&
    ENVQ.D.game.questTame.progress.q2.kill === 1 && d1.notify && d1.notify.questId === 'q2' && O.state().kills === 1, d1);
  O.defeatMob(r0.idx);
  ok('defeatMob(인덱스 — 들토끼) — q2 kill 2 · dying', r0.dying === true && ENVQ.D.game.questTame.progress.q2.kill === 2 && ENVQ.D.game.questTame.done.q2 !== true);
  const d3 = O.defeatMob(s2);
  ok('defeatMob(초록 슬라임) 3번째 — q2 「들판의 위협을 베어라」 완료 · stage 2→3 · 강화석 +2 · 완료 토스트',
    d3.ok === true && ENVQ.D.game.questTame.done.q2 === true && ENVQ.D.game.questTame.stage === 3 && ENVQ.D.game.questTame.materials.enhanceStone === 2 &&
    ENVQ.toasts.some((t) => /들판의 위협을 베어라/.test(t.t)));
  ok('이미 테이밍/처치된 몹 defeatMob — ok false · noMob', O.defeatMob(s0).ok === false && O.defeatMob(b0).reason === 'noMob');
  ok('처치 연출 시작 — dying 동안에는 풀 주입 대상 제외(활성 4마리=7-3) · 다음 프레임 수축 스케일',
    (() => { const rec = []; pool.push = function () { for (const a of arguments) rec.push(a); return origPush.apply(this, arguments); }; QT.updateTameBadge(); pool.push = origPush; return rec.length === 4 && pool.length === 0; })());
  frames(ENVQ, 12, 0.1);
  ok('처치 연출 종료 — dying 해제 · active false · dead true · 인스턴스 숨김(스케일 0.0001)',
    b0.dying === false && b0.active === false && b0.dead === true && r0.dead === true && s2.dead === true &&
    Math.abs(mScale(mesh, b0.idx) - 0.0001) < 1e-6 && Math.abs(mY(mesh, b0.idx) + 999) < 0.01);
  const dDead = O.defeatMob(b0);
  ok('이미 죽은 몹 defeatMob — ok false · noMob', dDead.ok === false && dDead.reason === 'noMob');

  /* ---- 재진입 리스폰: 처치 몹 부활 · 테이밍 몹 유지 ---- */
  Z.leaveZone(); W.updateField(0.016);
  const rsp0 = O.state().respawns;
  Z.enterZone('meadow'); W.updateField(0.016);
  ok('재진입 리스폰 — 처치한 3마리 부활(active · hp=maxHp · dying/dead 해제) · 테이밍한 초록 슬라임은 숨김 유지 · respawns +1 · 중복 빌드 0',
    b0.active === true && b0.hp === b0.maxHp && b0.dying === false && b0.dead === false && r0.active === true && s2.active === true &&
    s0.tamed === true && s0.active === false && s0._v173Tamed === true && O.state().respawns === rsp0 + 1 && O.state().builds === 1);
  W.updateField(0.016);
  ok('리스폰 뒤 프레임 — 부활 몹 다시 표시(스케일 size) · 테이밍 몹은 계속 숨김', mScale(mesh, b0.idx) >= b0.size * 0.9 && Math.abs(mScale(mesh, s0.idx) - 0.0001) < 1e-6);

  /* ---- 다른 구역 몹도 같은 계약 ---- */
  Z.enterZone('forest'); W.updateField(0.016);
  const fm = O.forestMobs(), fmesh = MOB_MESH(ENVQ, 'forest');
  const owl = fm.find((m) => m.src === 'flying/night_owl');
  const fCan = QT.canTame(owl);
  ok('속삭임 숲 몹 QuestTame 계약 — 밤부엉이(parrot · moon_latte) canTame/offerSnack 동작 · 자체 1콜 메시',
    fmesh && fmesh.count === 8 && fCan.species.ko === '밤부엉이' && fCan.species.pet === 'parrot' && QT.offerSnack(owl, 'moon_latte').match === true && QT.offerSnack(owl, 'parfait').match === false);
  Z.enterZone('pond'); W.updateField(0.016);
  const pm = O.pondMobs(), pmesh = MOB_MESH(ENVQ, 'pond');
  const wisp = pm.find((m) => m.src === 'flying/water_wisp');
  ok('달빛 연못 몹 QuestTame 계약 — 물방울 정령(fish · icecream) · 달빛 개구리(crab · moon_latte) · 꼬마 거북(penguin · pink_donut)',
    pmesh && pmesh.count === 6 && QT.canTame(wisp).species.ko === '물방울 정령' && QT.offerSnack(wisp, 'icecream').match === true &&
    QT.speciesOf('blob/moon_frog').snack === 'moon_latte' && QT.speciesOf('blob/little_turtle').pet === 'penguin');
  ok('연못에서도 배지 훅 — 활성 6마리 주입 → 원복(0) · 풀 영구 등록 0', (() => { const rec = []; pool.push = function () { for (const a of arguments) rec.push(a); return origPush.apply(this, arguments); }; QT.updateTameBadge(); pool.push = origPush; return rec.length === 6 && pool.length === 0 && W.wildV93.pool.length === 0; })());
  ok('이 환경 상태 — errors 0 · hookErrors 0', O.state().errors === 0 && O.state().hookErrors === 0, O.state().errors ? O.state() : undefined);
}

/* ================================================================ [6] 저사양(low) */
section('[6] 저사양(low) — 구역마다 5마리 자동 축소 · 드로우콜 1 유지');
{
  const EL = makeEnv({ quality: 'low' });
  const O = EL.O, Z = EL.Z, W = EL.W;
  Z.enterZone('meadow'); W.updateField(0.016);
  const mm = O.meadowMobs(), meshM = MOB_MESH(EL, 'meadow');
  ok('low 들판 — 5마리(슬라임2·들토끼2·들소1) · 메시 count 5 · stats.low true · drawCalls 1 · DynamicDrawUsage',
    mm.length === 5 && meshM.count === 5 && mm.filter((m) => m.src === 'blob/green_blob').length === 2 && mm.filter((m) => m.src === 'big/bunny').length === 2 && mm.filter((m) => m.src === 'big/little_bison').length === 1 &&
    O.meadowMobsStats().low === true && O.meadowMobsStats().drawCalls === 1 && meshM.instanceMatrix.usage === THREE.DynamicDrawUsage);
  Z.enterZone('forest'); W.updateField(0.016);
  const fm = O.forestMobs(), meshF = MOB_MESH(EL, 'forest');
  ok('low 숲 — 5마리(버섯2·늑대2·부엉이1) · 메시 count 5 · stats.low true · drawCalls 1',
    fm.length === 5 && meshF.count === 5 && fm.filter((m) => m.src === 'blob/forest_shroom').length === 2 && fm.filter((m) => m.src === 'big/little_wolf').length === 2 && fm.filter((m) => m.src === 'flying/night_owl').length === 1 &&
    O.forestMobsStats().low === true && O.forestMobsStats().drawCalls === 1);
  Z.enterZone('pond'); W.updateField(0.016);
  const pm = O.pondMobs(), meshP = MOB_MESH(EL, 'pond');
  ok('low 연못 — 5마리(정령2·개구리2·거북1) · 메시 count 5 · stats.low true · drawCalls 1 · 지형 착지 유지',
    pm.length === 5 && meshP.count === 5 && pm.filter((m) => m.src === 'flying/water_wisp').length === 2 && pm.filter((m) => m.src === 'blob/moon_frog').length === 2 && pm.filter((m) => m.src === 'blob/little_turtle').length === 1 &&
    O.pondMobsStats().low === true && O.pondMobsStats().drawCalls === 1 && pm.every((m) => m.y === Z.heightAtPond(m.x, m.z)));
  frames(EL, 40, 0.1);
  ok('low 배회 — 40프레임 뒤에도 홈 반경 유지 · 호수 밖 유지 · errors 0',
    pm.every((m) => Math.hypot(m.x - m.homeX, m.z - m.homeZ) <= m.roam + 0.3 && Math.hypot(m.x, m.z) >= 70.5) && O.state().errors === 0);
}

/* ================================================================ [7] install 멱등 · API · state */
section('[7] install 멱등 · 공개 API · state');
{
  const O = ENV.O, W = ENV.W, Z = ENV.Z;
  Z.enterZone('meadow'); W.updateField(0.016);
  const uvBefore = W.updateField, fzBefore = W.findContext, ezBefore = Z.enterZone;
  O.install(); O.install();
  const f0 = O.state().frames;
  W.updateField(0.016);
  ok('install 멱등 — updateField 래퍼 1겹(__v175om, 원본은 v174r 래퍼) · findContext/enterZone 래퍼 1겹 · 프레임당 frames 정확히 +1',
    W.updateField === uvBefore && W.updateField.__v175om === true && W.updateField.__v175omOrig.__v174r === true && W.findContext === fzBefore && Z.enterZone === ezBefore && O.state().frames === f0 + 1);
  ok('공개 API — planOuterMobs · zonePassable · groundAt · mobsOf/meadowMobs/forestMobs/pondMobs · mobsStats · canTameNearest/tryTameNearest/defeatMob/interactFromContext · install/state',
    ['planOuterMobs', 'zonePassable', 'groundAt', 'mobsOf', 'meadowMobs', 'forestMobs', 'pondMobs', 'mobsStats', 'meadowMobsStats', 'forestMobsStats', 'pondMobsStats', 'canTameNearest', 'tryTameNearest', 'defeatMob', 'interactFromContext', 'install', 'state'].every((k) => typeof O[k] === 'function') &&
    !!O.OUTER_ZONES.meadow && !!O.OUTER_ZONES.forest && !!O.OUTER_ZONES.pond && !!O.SPECIES['blob/green_blob']);
  const ss = O.state();
  ok('state 요약 — version 175 · name OuterMobs · module 경로 · active meadow · built 3종 중 meadow true(이 환경) · hooked 6종 true · errors 0 · hookErrors 0 · builds ≥ 1 · respawns ≥ 1',
    ss.version === 175 && ss.name === 'OuterMobs' && ss.module === MOD_PATH && ss.active === 'meadow' && ss.built.meadow === true && ss.stats.meadow.drawCalls === 1 &&
    ss.hooked.update === true && ss.hooked.enterZone === true && ss.hooked.find === true && ss.hooked.ctx === true && ss.hooked.events === true && ss.hooked.tameBadge === true &&
    ss.errors === 0 && ss.hookErrors === 0 && ss.builds >= 1 && ss.respawns >= 1 && ss.lastError === null, ss.errors ? ss : undefined);
  W.updateField(0.016);
  ok('프레임 안정 — 연속 updateField 에서 errors 0 유지 · frames 증가', O.state().frames === f0 + 2 && O.state().errors === 0);
}

/* ================================================================ 결과 */
console.log('\n==================================================');
console.log('v175-outer-mobs.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED: ' + FAILS.join(' | ')); process.exitCode = 1; }
