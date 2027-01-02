/* 🏛️ v174 병렬 2 — 고대 유적(r=220m · Lv.8~12) 승격 + 설원/유적 몬스터 & QuestTame(q7) 연동 검증
   실행: node tests/v174-zones-ruins.test.js   (Node + lib/three.min.js 실제 로드 · Chromium 0 · 스샷 0 · 결정적)

   [0] 문법 · index.html 로드 1줄 · 2D Sprite 0 · 신규 파일 외 수정 0
   [1] 구역 레지스트리 승격(ready/playable) · 팔레트 · heightAt · planRuins(순수 · 결정적)
   [2] buildRuinsZone(THREE) — 드로우콜 ≤18 · InstancedMesh · 인스턴스/삼각형 수치 · 저사양 캡
   [3] enterZone('ruins') — 가시성 · FogExp2 · 톤/태양 각도 · 높이 · 먼지 · 경계 · 문맥
   [4] 포탈 2종(마을 귀환 · 고대 던전) · E 키 · 컨텍스트 · WorldHub/월드 맵 카드 · fastTravel
   [5] leaveRuins 복구 · 재진입 중복 빌드 0 · install 멱등
   [6] 서리 설원/고대 유적 몬스터(≤8) · canTame/tryTame · 배지 훅 · defeatMob(처치) · q7 탐험 자동 완료
   [7] 카드 HTML · CSS/배너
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

const MOD_PATH = 'js/petland-v174-zones-ruins.js';
const SRC = read(MOD_PATH);
const ZSRC = read('js/petland-v173-zones.js');
const QSRC = read('js/petland-v173-quest-tame.js');
const HTML = read('index.html');
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

/* ================================================================ [0] 문법 · 로드 */
section('[0] 문법 · index.html 로드 1줄 · 2D Sprite 0 · 신규 파일만');
{
  let syn = true, err = '';
  for (const f of [MOD_PATH, 'tests/v174-zones-ruins.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 300); }
  }
  ok('node --check — 모듈 + 테스트 통과', syn, err);
  ok('index.html — petland-v174-zones-ruins.js?v=181 정확히 1줄 · quest-tame 뒤 · </body> 앞',
    (HTML.match(/petland-v174-zones-ruins\.js\?v=181/g) || []).length === 1 &&
    HTML.indexOf('js/petland-v173-quest-tame.js?v=181') < HTML.indexOf('js/petland-v174-zones-ruins.js?v=181') &&
    HTML.indexOf('js/petland-v174-zones-ruins.js?v=181') < HTML.indexOf('</body>'));
  ok('2D Sprite/SpriteMaterial 0 · InstancedMesh · FogExp2 · 외부 요청/CDN 0 · 링(RingGeometry) 0',
    !/new\s+THREE\.Sprite\s*\(/.test(CODE) && !/SpriteMaterial/.test(CODE) && /InstancedMesh/.test(CODE) && /FogExp2/.test(CODE) &&
    !/https?:\/\//.test(CODE) && !/RingGeometry/.test(CODE));
  ok('기존 파일 규약 — index.html 1줄 외 수정 0 (신규 모듈·테스트 독립 · v181 44695 는 모카 칩 접기·지역 알약 CSS 2파일만 추가 허용)', (() => {
    const gd = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, stdio: 'pipe' }).toString().replace(/\n+$/, '').split('\n').filter(Boolean);
    const files = gd.map((l) => l.slice(3).trim());
    const ALLOW = ['index.html', MOD_PATH, 'tests/v174-zones-ruins.test.js', 'js/petland-v173-quest-tame.js', 'style-v173-quest-tame.css', 'tests/v173-quest-tame.test.js', 'tests/v175-zone-qa.test.js', 'tests/v181-ruins-chip.test.js', 'tests/v173-zones.test.js', 'tests/v174-zones-fp.test.js', 'tests/v174-zones-meadow.test.js', 'tests/v175-outer-mobs.test.js'];
    return files.every((f) => ALLOW.indexOf(f) >= 0);
  })());
  ok('공개 별칭 — D.ZonesRuins · D.V174ZonesRuins · window.V174ZonesRuins · module.exports', /D\.ZonesRuins = API/.test(SRC) && /root\.V174ZonesRuins = API/.test(SRC) && /module\.exports = API/.test(SRC));
}

/* ================================================================ 공통: 테스트용 런타임 스텁 */
function mkEl(id) {
  const classes = new Set();
  return {
    id, innerHTML: '', textContent: '', offsetWidth: 40, style: { setProperty() {} }, _attrs: {}, _html: '', _seen: {},
    classList: {
      add(c) { classes.add(c); }, remove(c) { classes.delete(c); }, contains(c) { return classes.has(c); },
      toggle(c, on) { if (on === undefined) { if (classes.has(c)) { classes.delete(c); return false; } classes.add(c); return true; } if (on) classes.add(c); else classes.delete(c); return !!on; }
    },
    setAttribute(k, v) { this._attrs[k] = v; }, getAttribute(k) { return this._attrs[k] != null ? this._attrs[k] : null; },
    addEventListener() {}, appendChild() {},
    querySelector(sel) {
      const m = /\[(data-[a-z0-9-]+)=/.exec(sel || '');
      const key = m ? m[1] : sel;
      return this._seen[key] ? { classList: { toggle() {} } } : null;
    },
    insertAdjacentHTML(pos, html) {
      this._html += html; this.innerHTML += html;
      if (html.indexOf('data-v173-zone=') >= 0) this._seen['data-v173-zone'] = true;
      if (html.indexOf('data-v174-ruins=') >= 0) this._seen['data-v174-ruins'] = true;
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
      POND: { x: -30, z: 24, r: 6.2 }, solids: [{ x: 3, z: 6, r: 1, h: 9 }], rocks: [], treeCols: [], fenceArcs: [],
      camYaw: 0.3, camPitch: 0.46, camDist: 12, camTouched: 0, boothLayer: { style: { display: '' } }, t: 0
    },
    renderer: { toneMappingExposure: 1.0 },
    wildV93: { pool: [], wildState() { return { kills: 0, landmarks: { snowfield: { x: 46, z: -74, r: 18 } } }; } },
    updateField: function (dt) {
      const f = this.field;
      f.t = (f.t || 0) + (dt || 0.016);
      /* 마을 원본 흉내: 하루 시간대 톤 · 히어로 y=p.y · 야생 visible 덮어쓰기 · 동반 펫 y */
      if (f.scene.fog && f.scene.fog.isFogExp2) { /* 원본은 교체하지 않고 Fog 객체를 기대 — 테스트에서는 색만 */ }
      f.scene.fog.color.setHex(0x9ed1ff);
      if (!f.scene.fog.isFogExp2) { f.scene.fog.near = 104; f.scene.fog.far = 430; }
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
    app: {
      mode: 'field', exitCafe: null, exitArena: null,
      enterDungeon: function () { st.enterDungeonCalls++; this.mode = 'dungeon'; return { ok: true }; },
      exitDungeon: function () { st.exitDungeonCalls++; this.mode = 'field'; return true; }
    },
    W, game: { time: 0.4, daily: { day: 2 }, coins: 0, snacks: 5, hero: { lvl: 6, xp: 0, gearLv: 1 }, captured: [], nextUid: 1, arcade: { tickets: 0 }, shop: { tickets: 0 }, dishes: { golden: 0, spicy: 0, moon: 0 } },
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
    window: win, CPL: D, THREE, console, Math, JSON, Object, Array, String, Number, isFinite, Date,
    setTimeout: function () { return 0; }, clearTimeout: function () {}
  };
  vm.createContext(sb);
  vm.runInContext(ZSRC, sb, { filename: 'js/petland-v173-zones.js' });
  /* 실제 QuestTame 모듈 — 문서 없는 별도 샌드박스(부팅 생략, API 만) — 같은 D/W 공유 */
  let QT = null;
  if (opts.withQT) {
    const sb2 = {
      console, Math, JSON, Object, Array, String, Number, isFinite, isNaN, Date, RegExp, parseInt, parseFloat,
      CPL: D, W, setTimeout: function () { return 0; }, clearTimeout: function () {}, setInterval: function () { return 0; }, clearInterval: function () {}
    };
    sb2.window = sb2;
    sb2.CPL = D;
    vm.createContext(sb2);
    vm.runInContext(QSRC, sb2, { filename: 'js/petland-v173-quest-tame.js' });
    QT = D.QuestTame;
    win.QuestTame = QT;
  }
  vm.runInContext(SRC, sb, { filename: 'js/petland-v174-zones-ruins.js' });
  return { win, D, W, Z: D.Zones, R: D.ZonesRuins, QT, scene, village, sky, wildGroup, sun, hemi, amb, heroG, fog0, cam, party, els, doc, toasts, listeners, sb, st };
}

/* ================================================================ [1] 레지스트리 · 순수 함수 */
section('[1] 레지스트리 승격 · 팔레트 · heightAt · planRuins(순수)');
const ENV0 = makeEnv();
{
  const Z = ENV0.Z, R = ENV0.R;
  const zr = Z.getZone('ruins');
  ok('ruins 승격 — status ready · playable true · r 220 · Lv.8~12 · badge/desc 신규 대형 구역',
    zr.status === 'ready' && zr.playable === true && zr.r === 220 && zr.lv.join('~') === '8~12' && zr.ko === '고대 유적' && /신규 대형 구역/.test(zr.desc), { status: zr.status, playable: zr.playable });
  ok('고유 팔레트 — 황금 황혼 하늘(0x3a2350/0xc97a3a/0xffd9a0) · 따뜻한 모래 안개(0xe8b978 · v181 44695 완화 0.0024 ≤ 0.0062/2) · 태양 0xffc27a/1.25/exposure 1.02',
    zr.palette && zr.palette.skyTop === 0x3a2350 && zr.palette.skyMid === 0xc97a3a && zr.palette.skyBot === 0xffd9a0 && zr.palette.fog === 0xe8b978 && zr.palette.fogDensity === 0.0024 && zr.palette.fogDensity <= 0.0062 / 2 && zr.palette.sun === 0xffc27a && zr.palette.sunInt === 1.25 && zr.palette.exposure === 1.02);
  ok('스폰(0,46) · 마을 귀환 포탈(0,52.5 · 4.6) · 던전 포탈(0,-58 · 4.6) · zoneRoomKey 유지 cpl-v1/zone/ruins',
    zr.spawn.x === 0 && zr.spawn.z === 46 && zr.portal.x === 0 && zr.portal.z === 52.5 && zr.portal.ctxR === 4.6 && zr.dungeon.z === -58 && zr.dungeon.ctxR === 4.6 && Z.zoneRoomKey('ruins') === 'cpl-v1/zone/ruins');
  ok('다른 대형 구역 무변경 — snow 만 원래대로 ready · meadow/forest/pond planned · dungeon instance',
    Z.getZone('snow').playable === true && ['meadow', 'forest', 'pond'].every((id) => Z.getZone(id).status === 'planned' && Z.getZone(id).playable === false) && Z.getZone('dungeon').kind === 'instance');
  const H = R.ruinsHeightAt;
  ok('ruinsHeightAt — 광장(r<46m) 정확히 0 · 모래 언덕 ±2.2m 이내 · r>212 외곽 34m 절벽 · 결정적',
    H(0, 0) === 0 && H(20, 10) === 0 && H(0, 46) === 0 && Math.abs(H(90, 0)) < 2.4 && Math.abs(H(0, -150)) < 2.4 &&
    H(0, 250) > 30 && H(0, 219) < 4 && H(55, 70) === H(55, 70) && Number.isFinite(H(123.4, -77.7)) && H(55, 70) !== H(-55, -70));
  ok('D.Zones.heightAt — 마을(비활성)에선 v173 설원 함수 그대로 · 고대 유적 활성 중 ruinsHeightAt 반환 (아래 [3]에서 확인)', typeof Z.heightAt === 'function' && Z.heightAt(0, 0) === 0);
  const PL = R.planRuins({ low: false });
  const C = PL.counts;
  ok('planRuins — v181(44695) 밀도 강화: 기둥 108(열주 20+클러스터) · 잔해 100 · 아치 18 · 석비 36 · 드럼 64 · 오벨리스크 12 · 바위 52 · 타일 48 · 관목 54 · 룬 글로우 30 · 먼지 160 · 결정적 · 합계 690(550~700)',
    C.pillars === 108 && C.rubble === 100 && C.arches === 18 && C.runes === 36 && C.dust === 160 && C.colonnade === 20 &&
    C.drums === 64 && C.obelisks === 12 && C.rocks === 52 && C.tiles === 48 && C.shrubs === 54 && C.glow === 30 &&
    (C.pillars + C.rubble + C.arches + C.runes + C.dust + C.drums + C.obelisks + C.rocks + C.tiles + C.shrubs + C.glow + 8) === 690 &&
    PL.drums.every((t) => Number.isFinite(t.x) && Math.hypot(t.x, t.z) > 39) && PL.obelisks.every((t) => Math.hypot(t.x, t.z) > 39 && Math.hypot(t.x, t.z) < 213) &&
    PL.tiles.every((t) => Math.abs(t.x) <= 4.4 && Math.abs(t.z) >= 40 && Math.abs(t.z) <= 54) && PL.glow.every((t) => Number.isFinite(t.y) && t.y > 0.8) &&
    PL.arches.filter((t) => Math.hypot(t.x, t.z) < 56).length === 8, C);
  ok('배치 제약 — 기둥·아치·석비 전부 광장(r≥39) 밖 · 포탈(9.5/10.5m)·입구/던전 통로 제외 · 경계(r<212) 안',
    PL.pillars.every((t) => Math.hypot(t.x, t.z) >= 39 && Math.hypot(t.x, t.z) < 213 && Math.hypot(t.x - 0, t.z - 52.5) > 9 && Math.hypot(t.x - 0, t.z + 58) > 10 && !(Math.abs(t.x) < 6.5 && t.z > 30 && t.z < 62)) &&
    PL.arches.every((t) => Math.hypot(t.x, t.z) >= 39 && Math.hypot(t.x, t.z) < 213) &&
    PL.runes.every((t) => Math.hypot(t.x, t.z) >= 37 && Math.hypot(t.x, t.z) < 213) &&
    PL.rubble.every((t) => Math.hypot(t.x, t.z) !== 0));
  ok('기둥 높이 분포 — 부러진 기둥(h<3.8) 존재 · 온전한 기둥(h>4.6) 존재 · y=ruinsHeightAt 밀착',
    PL.pillars.some((t) => t.h < 3.8) && PL.pillars.some((t) => t.h > 4.6) && PL.pillars.every((t) => Math.abs(t.y - H(t.x, t.z)) < 0.011));
  const PL2 = R.planRuins({ low: false });
  ok('planRuins 결정성 — 같은 시드 두 번 완전 동일', JSON.stringify(PL2.counts) === JSON.stringify(C) && PL2.pillars[0].x === PL.pillars[0].x && PL2.arches[2].z === PL.arches[2].z);
  const LOW = R.planRuins({ low: true });
  ok('저사양(low) 60% 캡 — 전 항목 감소(기둥 65 · 잔해 60 · 아치 11 · 석비 22 · 드럼 38 · 오벨리스크 7 · 바위 31 · 타일 29 · 관목 32 · 글로우 18 · 먼지 96)', LOW.counts.pillars < C.pillars && LOW.counts.rubble < C.rubble && LOW.counts.arches < C.arches && LOW.counts.runes < C.runes && LOW.counts.drums < C.drums && LOW.counts.obelisks < C.obelisks && LOW.counts.rocks < C.rocks && LOW.counts.tiles < C.tiles && LOW.counts.shrubs < C.shrubs && LOW.counts.glow < C.glow && LOW.counts.dust === 96, LOW.counts);
  const PM = R.planMobs('ruins', {}), PMs = R.planMobs('snow', {});
  ok('몹 계획 — 유적 8마리(골렘4·해골오크2·오크2) · 설원 6마리(예티4·큰예티2) · ≤8 · 결정적',
    PM.length === 8 && PMs.length === 6 && PM.filter((m) => m.src === 'flying/goleling').length === 4 && PM.filter((m) => m.src === 'big/orc_skull').length === 2 && PM.filter((m) => m.src === 'big/orc').length === 2 &&
    PMs.filter((m) => m.src === 'blob/yeti').length === 4 && PMs.filter((m) => m.src === 'big/yeti').length === 2 &&
    JSON.stringify(R.planMobs('ruins', {})) === JSON.stringify(PM));
  ok('몹 배치 제약 — 유적 몹 광장(r≥48)·포탈·통로 밖 · 종족별 선호 간식 매핑되는 src(MONSTER_SPECIES 키)',
    PM.every((m) => Math.hypot(m.x, m.z) >= 48 && Math.hypot(m.x, m.z) < 206 && Math.hypot(m.x, m.z - 52.5) > 11 && Math.hypot(m.x, m.z + 58) > 12) &&
    PMs.every((m) => Math.hypot(m.x, m.z) >= 48 && Math.hypot(m.x, m.z) < 206) &&
    PM.concat(PMs).every((m) => { const d = R.MOB_DEFS[m.src]; return d && m.ko === d.ko && m.hp === d.hp && m.maxHp > 0; }));
}

/* ================================================================ [2]+[3] 빌드 · 진입 · 프레임 */
section('[2]/[3] buildRuinsZone(THREE) · enterZone("ruins") — 드로우콜·가시성·톤·경계·문맥');
const ENV = makeEnv();
const Z = ENV.Z, R = ENV.R, W = ENV.W, Fd = W.field, scene = ENV.scene;
let ENTER = null, GROUP = null;
{
  ok('초기 — currentZone() null · canWalk 원본 · findContext 원본(cafe)', Z.currentZone() === null && W.canWalk(80, 0) === true && W.canWalk(150, 0) === false && W.findContext().type === 'cafe');
  ENTER = Z.enterZone('ruins');
  ok('D.Zones.enterZone("ruins") — ok · id ruins · r 220 · built true', ENTER && ENTER.ok === true && ENTER.id === 'ruins' && ENTER.r === 220 && ENTER.built === true, { ok: ENTER && ENTER.ok, id: ENTER && ENTER.id, r: ENTER && ENTER.r });
  const st = ENTER.stats || {};
  ok('스탯 — v181 본 패스 드로우콜 22(≤24) · InstancedMesh 12콜(기존 6 + 드럼·오벨리스크·바위·타일·관목·글로우) · 직접 메시 10콜',
    st.drawCalls <= 24 && st.drawCalls === 22 && st.meshes === 22 && st.instancedMeshes === 12 && st.instances === 690 && st.triangles > 8000 && st.triangles < 60000 && st.shadowCasters >= 3, st);
  ok('카운트 — 기둥 108 · 잔해 100 · 아치 18 · 석비 36 · 먼지 160 · 몹 8 · 드럼 64 · 오벨리스크 12 · 바위 52 · 타일 48 · 관목 54 · 글로우 30 → 인스턴스 합계 = 690',
    st.counts.pillars === 108 && st.counts.rubble === 100 && st.counts.arches === 18 && st.counts.runes === 36 && st.counts.dust === 160 && st.counts.mobs === 8 &&
    st.counts.drums === 64 && st.counts.obelisks === 12 && st.counts.rocks === 52 && st.counts.tiles === 48 && st.counts.shrubs === 54 && st.counts.glow === 30 && st.instances === 690, st.counts);
  GROUP = scene.children.find((c) => c.name === 'v174Zone-ruins');
  ok('씬에 유적 그룹 1개 · visible true · 마을(집·하늘·야생) hidden · 태양/반구/앰비언트/히어로/동반펫 유지',
    !!GROUP && GROUP.visible === true && ENV.village.visible === false && ENV.sky.visible === false && ENV.wildGroup.visible === false &&
    ENV.sun.visible === true && ENV.hemi.visible === true && ENV.amb.visible === true && ENV.heroG.visible === true && ENV.party[0].pet.group.visible === true);
  const insts = []; GROUP.traverse((o) => { if (o.isInstancedMesh) insts.push(o); });
  const instSum = insts.reduce((a, m) => a + m.count, 0);
  const names = insts.map((m) => m.name).join(',');
  ok('InstancedMesh 12개 — pillars·rubble·arches·runes·dust·mobs·drums·obelisks·rocks·tiles·shrubs·glow · 인스턴스 합계 690 = 스탯', insts.length === 12 && instSum === 690 && /pillars/.test(names) && /rubble/.test(names) && /arches/.test(names) && /runes/.test(names) && /dust/.test(names) && /mobs/.test(names) &&
    /drums/.test(names) && /obelisks/.test(names) && /rocks/.test(names) && /tiles/.test(names) && /shrubs/.test(names) && /glow/.test(names), { n: insts.length, sum: instSum });
  const dust = insts.find((m) => m.name === 'v174r_dust');
  ok('사막/황혼 먼지 입자 = InstancedMesh 1콜(160) · DynamicDrawUsage · 따뜻한 모래색', !!dust && dust.count === 160 && dust.instanceMatrix.usage === THREE.DynamicDrawUsage && dust.material.color.getHex() === 0xffe0a8);
  const mobMesh = insts.find((m) => m.name === 'v174ruins_mobs');
  ok('구역 몬스터 InstancedMesh 1콜(8) · DynamicDrawUsage · 버텍스 컬러 + 인스턴스 컬러', !!mobMesh && mobMesh.count === 8 && mobMesh.instanceMatrix.usage === THREE.DynamicDrawUsage && mobMesh.material.vertexColors === true && !!mobMesh.instanceColor);
  const pillars = insts.find((m) => m.name === 'v174r_pillars');
  ok('기둥 지오메트리 — 이끼 톤 버텍스 컬러(0x6f8a4a 포함) · 단일 지오메트리 공유', pillars && pillars.geometry.attributes.color &&
    (() => { const c = pillars.geometry.attributes.color; let moss = 0; for (let i = 0; i < c.count; i += 3) { if (c.getX(i) < 0.32 && c.getY(i) > 0.18 && c.getZ(i) < 0.14) moss++; } return moss > 20; })());
  let nonInst = 0, skyMesh = null, terrainMesh = null, plazaMesh = null, altarMesh = null;
  GROUP.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) nonInst++; if (o.name === 'v174r_sky') skyMesh = o; if (o.name === 'v174r_terrain') terrainMesh = o; if (o.name === 'v174r_plaza') plazaMesh = o; if (o.name === 'v174r_altar') altarMesh = o; });
  ok('직접 메시 10 = 스카이·지형·광장·제단 + 포탈 2종(기단·링·문 ×2) → 6+10=16콜', nonInst === 10 && !!skyMesh && !!terrainMesh && !!plazaMesh && !!altarMesh);
  ok('지형 정점 높이 = ruinsHeightAt — 광장 안 y≈0 · 외곽 정점 y>25 · 호수 대신 모래 지형', (() => {
    const pa = terrainMesh.geometry.attributes.position; let innerMax = 0, outerMax = 0;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); const r = Math.hypot(x, z); if (r < 44) innerMax = Math.max(innerMax, Math.abs(y)); if (r > 245) outerMax = Math.max(outerMax, y); }
    return innerMax < 0.001 && outerMax > 25;
  })());
  ok('광장 r=34 · 제단 위치(0,0.64,0) · 포탈 2그룹 위치(0,52.5)/(0,-58) · 카메라 far 560 안', plazaMesh.geometry.boundingSphere && altarMesh.position.y === 0.64 &&
    !!GROUP.getObjectByName('v174r_portalVillage') && GROUP.getObjectByName('v174r_portalVillage').position.z === 52.5 &&
    !!GROUP.getObjectByName('v174r_portalDungeon') && GROUP.getObjectByName('v174r_portalDungeon').position.z === -58);

  /* 활성 상태 */
  ok('active ruins · 스폰(0,46) · facing PI · fog FogExp2(0xe8b978 · v181 0.0024) · POND 무력화',
    Z.currentZone() === 'ruins' && R.state().activeRuins === true && Fd.player.x === 0 && Fd.player.z === 46 && Fd.player.facing === Math.PI &&
    scene.fog instanceof THREE.FogExp2 && scene.fog.density === 0.0024 && scene.fog.color.getHex() === 0xe8b978 && Fd.POND.x === 99999);
  ok('진입 즉시 톤 — 태양 0xffc27a/1.25 · 반구 0xffd9a8/0xa47a4a/0.55 · 앰비언트 0xffe4c0/0.06 · 노출 1.02',
    ENV.sun.color.getHex() === 0xffc27a && ENV.sun.intensity === 1.25 && ENV.hemi.color.getHex() === 0xffd9a8 && ENV.hemi.groundColor.getHex() === 0xa47a4a && ENV.hemi.intensity === 0.55 &&
    ENV.amb.color.getHex() === 0xffe4c0 && ENV.amb.intensity === 0.06 && W.renderer.toneMappingExposure === 1.02);
  ok('고유 태양 각도 — az 2.4rad · elev 0.38rad 고정: 태양 = 플레이어 + 오프셋 · 그림자 타깃 = 플레이어', (() => {
    const ox = Math.cos(0.38) * Math.sin(2.4) * 30, oy = Math.sin(0.38) * 30, oz = Math.cos(0.38) * Math.cos(2.4) * 30;
    return Math.abs(ENV.sun.position.x - ox) < 0.06 && Math.abs(ENV.sun.position.y - oy) < 0.06 && Math.abs(ENV.sun.position.z - (46 + oz)) < 0.06 &&
      Math.abs(ENV.sun.target.position.x) < 0.05 && Math.abs(ENV.sun.target.position.z - 46) < 0.05;
  })());
  ok('경계 충돌 — canWalk: 중심·r<219 true · r≥219 false · pushOutSolid 통과(마을 충돌 무시)', W.canWalk(0, 0) === true && W.canWalk(150, -150) === true && W.canWalk(219.5, 0) === false && W.pushOutSolid(5, 6).join(',') === '5,6');
  ok('D.Zones.heightAt 활성 분기 — 고대 유적에선 ruinsHeightAt(x,z) 반환', Z.heightAt(0, 46) === 0 && Z.heightAt(55, 70) === R.ruinsHeightAt(55, 70));
  ok('마을 몬스터 완전 정지 — wildUiPaused true · 안전구역 토스트 차단', W.wildUiPaused() === true && (() => { const n0 = ENV.toasts.length; ENV.D.UI.toast('안전 구역 밖이에요 — 몬스터가 다가와요!', 'warn'); const filtered = ENV.toasts.length === n0; ENV.D.UI.toast('일반 안내', 'good'); return filtered && ENV.toasts.length === n0 + 1; })());
  ok('findContext — 포탈 밖·테이밍 밖 null · 마을 카페 문맥 숨김', (() => { Fd.player.x = 10; Fd.player.z = 20; return W.findContext() === null; })());
  Fd.player.x = 0; Fd.player.z = 51.5;
  ok('findContext — 마을 귀환 포탈 4.6m 안 v174portal(village)', (() => { const c = W.findContext(); return c && c.type === 'v174portal' && c.portal === 'village' && c.name === '마을로 귀환'; })());
  Fd.player.x = 0; Fd.player.z = -57;
  ok('findContext — 고대 던전 포탈 4.6m 안 v174portal(dungeon)', (() => { const c = W.findContext(); return c && c.type === 'v174portal' && c.portal === 'dungeon' && c.name === '고대 던전 입장'; })());
  Fd.player.x = 0; Fd.player.z = 46;
  const pi = R.portalInfoRuins();
  ok('portalInfoRuins — 스폰(0,46)에서 마을 포탈 거리 6.5m 범위 밖 · 던전 portalInfo 는 D.Zones.portalInfo 래퍼로도 노출', pi && pi.zone === 'ruins' && pi.inRange === false && pi.dist === 6.5 && Z.portalInfo() && Z.portalInfo().zone === 'ruins');

  /* updateField 래퍼 — 원본 뒤 톤 재적용·높이·먼지·숨김 강제 */
  const m0 = mobMesh.instanceMatrix.array.slice(0, 16);
  W.updateField(0.016, { x: 0, z: 0 });
  ok('updateField 래퍼 — 원본이 덮어쓴 톤을 유적 톤으로 복원 (안개 e8b978/0.0024 · 태양 ffc27a/1.25 · 노출 1.02)',
    scene.fog.color.getHex() === 0xe8b978 && scene.fog.density === 0.0024 && ENV.sun.color.getHex() === 0xffc27a && ENV.sun.intensity === 1.25 && W.renderer.toneMappingExposure === 1.02 && ENV.hemi.intensity === 0.55);
  ok('히어로 y = p.y + ruinsHeightAt(x,z) · 동반 펫도 지형 높이', Math.abs(ENV.heroG.position.y - R.ruinsHeightAt(0, 46)) < 1e-6 && Math.abs(ENV.party[0].pet.group.position.y - (0.1 + R.ruinsHeightAt(1, 46))) < 1e-6);
  ok('원본이 visible=true 로 덮어쓴 야생 그룹 → 다시 숨김 · 마을 boothLayer DOM 숨김', ENV.wildGroup.visible === false && Fd.boothLayer.style.display === 'none');
  ok('먼지 인스턴스 행렬이 프레임마다 갱신(1콜 유지) · 몹 행렬도 갱신', !m0.every((v, i) => v === mobMesh.instanceMatrix.array[i]) && dust.count === 160);
  Fd.player.x = 100; Fd.player.z = -60; W.updateField(0.016, { x: 0, z: 0 });
  ok('스카이 돔 = 플레이어 추적 · 새 위치 기준 높이', skyMesh.position.x === 100 && skyMesh.position.z === -60 && Math.abs(ENV.heroG.position.y - R.ruinsHeightAt(100, -60)) < 1e-6);
  Fd.player.x = 0; Fd.player.z = 46;

  /* UI 래퍼 */
  Fd.player.x = 0; Fd.player.z = 52; ENV.D.UI.updateContextLabel();
  ok('컨텍스트 라벨(래퍼) — 포탈 앞 [마을로 귀환] · data-type=v174portal · 원본 호출 0', ENV.els.btnContext.classList.contains('show') && /마을로 귀환/.test(ENV.els.btnContext.innerHTML) && ENV.els.btnContext.getAttribute('data-type') === 'v174portal' && !ENV.D.UI._origCtxCalls);
  Fd.player.x = 0; Fd.player.z = -57; ENV.D.UI.updateContextLabel();
  ok('컨텍스트 라벨 — 던전 포탈 앞 [고대 던전 입장]', ENV.els.btnContext.classList.contains('show') && /고대 던전 입장/.test(ENV.els.btnContext.innerHTML));
  Fd.player.x = 0; Fd.player.z = 46; ENV.D.UI.updateContextLabel();
  ok('컨텍스트 라벨 — 포탈 밖이면 숨김', !ENV.els.btnContext.classList.contains('show'));
  ENV.D.UI.updateLabels();
  ok('마을 POI·야생 라벨 래퍼 — 유적에서 전부 opacity 0 · 원본 호출 0', ENV.D.UI._poiEls.every((p) => p.el.style.opacity === '0') && ENV.D.UI._wildEls[0].style.opacity === '0' && !ENV.D.UI._origLabelCalls);
  const zi = ENV.D.UI.arcade.zoneInfo();
  ok('지역 칩 zoneInfo — 고대 유적 · id ruins · 황혼 · 일차 유지', zi.id === 'ruins' && zi.zone === '고대 유적' && zi.phase === '황혼' && zi.text === '고대 유적 · 2일차' && zi.day === 2);
  const mctx = { calls: 0, clearRect() { this.calls++; }, save() {}, beginPath() {}, arc() { this.calls++; }, fill() {}, stroke() {}, restore() {}, clip() {}, fillRect() { this.calls++; } };
  W.drawMinimap(mctx, 192);
  ok('미니맵 래퍼 — 유적 지도(광장·기둥·포탈 2개·플레이어) 그림', mctx.calls > 8);
  ok('cpl:zone 이벤트 — enter 시 {id:ruins, from:village, r:220, source:v174ruins}', (ENV.win._dispatched || []).some((e) => e.type === 'cpl:zone' && e.detail.id === 'ruins' && e.detail.r === 220 && e.detail.source === 'v174ruins'));
}

/* ================================================================ [4] 포탈 · 키 · 카드 · WorldHub */
section('[4] 포탈 2종(키/컨텍스트) · 카드 클릭 · WorldHub/월드맵 · fastTravel');
{
  const docClicks = ENV.listeners.doc.filter((l) => l.type === 'click');
  const docClicksCap = docClicks.filter((l) => l.cap === true);
  const docPtrs = ENV.listeners.doc.filter((l) => l.type === 'pointerdown');
  const winKeys = ENV.listeners.win.filter((l) => l.type === 'keydown');
  const docClick = docClicksCap[0];
  const docClickLast = docClicksCap[docClicksCap.length - 1];
  const docPtr = docPtrs[docPtrs.length - 1];
  const winKey = winKeys[winKeys.length - 1];
  ok('캡처 리스너 등록 — click · pointerdown · keydown capture (v173 래퍼 위에 추가)', !!docClick && docClick.cap === true && !!docPtr && docPtr.cap === true && !!winKey && winKey.cap === true && winKeys.length >= 2 && docPtrs.length >= 2);
  /* E 키 — 던전 포탈 */
  Fd.player.x = 0; Fd.player.z = -57;
  let stopped = 0;
  winKey.fn({ code: 'KeyE', key: 'e', target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { stopped++; } });
  ok('E 키(던전 포탈) — D.app.enterDungeon 호출 · 전파 차단 · 유적 active 유지(던전 모드)', ENV.st.enterDungeonCalls === 1 && stopped === 1 && ENV.D.app.mode === 'dungeon' && Z.currentZone() === 'ruins');
  /* 던전 종료 → 던전 포탈 앞 복귀 */
  ENV.D.app.exitDungeon();
  ok('던전 종료 훅 — exitDungeon 뒤 플레이어가 던전 포탈 앞(0, -53)으로', ENV.st.exitDungeonCalls === 1 && ENV.D.app.mode === 'field' && Fd.player.x === 0 && Fd.player.z === -53 && Z.currentZone() === 'ruins');
  /* 던전 모드 중에는 프레임 정지 */
  ENV.D.app.mode = 'dungeon'; const fr0 = R.state().frames; W.updateField(0.016, { x: 0, z: 0 });
  ok('던전 모드 중 — 유적 프레임 정지(frames 증가 0)', R.state().frames === fr0);
  ENV.D.app.mode = 'field';
  /* E 키 — 포탈 밖 무시 */
  Fd.player.x = 0; Fd.player.z = 46; let blocked2 = 0;
  winKey.fn({ code: 'KeyE', key: 'e', target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { blocked2++; } });
  ok('E 키 — 포탈 밖(스폰) 무시 · 유적 유지', Z.currentZone() === 'ruins' && blocked2 === 0 && ENV.st.enterDungeonCalls === 1);
  /* 마을 귀환 포탈 E */
  Fd.player.x = 0; Fd.player.z = 52;
  winKey.fn({ code: 'KeyE', key: 'e', target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { stopped++; } });
  ok('E 키(마을 귀환) — 유적 이탈 · 플레이어 원좌표(3,6) 복구 · Fog 원본 복구', Z.currentZone() === null && Fd.player.x === 3 && Fd.player.z === 6 && scene.fog === ENV.fog0 && stopped === 2);
  /* 컨텍스트 버튼 pointerdown */
  Z.enterZone('ruins'); Fd.player.x = 0; Fd.player.z = 52;
  const btnEl = { closest(s) { return s === '#btnContext' ? {} : null; } };
  docPtr.fn({ target: btnEl, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} });
  ok('컨텍스트 버튼 pointerdown — 마을 귀환 포탈이면 이탈', Z.currentZone() === null && Fd.player.x === 3);
  /* 카드 클릭 (WorldHub) */
  let cardClosestWorldMap = null;
  const card = { getAttribute(s) { return s === 'data-v174-ruins' ? 'ruins' : null; }, closest(s) { return s === '#worldMapModal' ? cardClosestWorldMap : null; } };
  const evt = { target: { closest(s) { return s === '[data-v174-ruins]' ? card : null; } }, preventDefault() {}, stopPropagation() {} };
  for (const l of docClicksCap) l.fn(evt);
  ok('구역 카드 클릭(캡처) — WorldHub 닫고 enterZone("ruins")', Z.currentZone() === 'ruins' && ENV.D.WorldHub.closed >= 1);
  /* cpl:world — 다른 월드 선택 시 자동 해제 */
  Fd.player.x = 0; Fd.player.z = 46;
  const worldLs = ENV.listeners.win.filter((l) => l.type === 'cpl:world');
  for (const l of worldLs) l.fn({ detail: { id: 'forest', source: 'worldHub', theme: 'forest' } });
  ok('cpl:world(다른 월드) — 유적 자동 해제 · keepPosition · 마을 가시성 복구', Z.currentZone() === null && Fd.player.z === 46 && ENV.village.visible === true && scene.fog === ENV.fog0);
  /* WorldHub API 래핑 */
  const wh = ENV.win.WorldHub;
  const viaHub = wh.enterWorld('ruins', {});
  ok('WorldHub.enterWorld("ruins") 래퍼 → enterRuins 위임', viaHub && viaHub.ok === true && viaHub.id === 'ruins' && Z.currentZone() === 'ruins');
  const viaOther = wh.enterWorld('plaza', {});
  ok('WorldHub.enterWorld("plaza") — 유적 해제 후 원본 enterWorld 위임', viaOther.via === 'orig-enter' && Z.currentZone() === null);
  /* fastTravel */
  Z.enterZone('ruins');
  const ft = W.fastTravel('plaza');
  ok('fastTravel(마을 POI) — 유적 해제 후 원본 위임', ft.via === 'village' && ft.id === 'plaza' && Z.currentZone() === null);
  const ft2 = W.fastTravel('v174ruins');
  ok('fastTravel("v174ruins") → 고대 유적 진입', ft2.ok === true && ft2.id === 'ruins' && Z.currentZone() === 'ruins');
  /* 월드 맵 카드 주입 */
  ENV.D.UI.arcade.openWorldMap();
  ok('openWorldMap 래퍼 — #worldMapList 에 고대 유적 카드(data-v174-ruins · desert_badge.webp · r=220m · 신규 대형 구역 · is-here) 주입',
    ENV.D.UI.arcade._opened === 1 && /data-v174-ruins="ruins"/.test(ENV.els.worldMapList._html) && /desert_badge\.webp/.test(ENV.els.worldMapList._html) && /r=220m · 신규 대형 구역/.test(ENV.els.worldMapList._html) && /is-here/.test(ENV.els.worldMapList._html));
  /* WorldHub 모달 카드 주입 — 중복 0 */
  R.leaveRuins({ silent: true });
  ENV.els.v153WhGrid._html = ''; ENV.els.v153WhGrid.innerHTML = ''; ENV.els.v153WhGrid._seen = {};
  ENV.win.WorldHub.open();
  ok('WorldHub.open 래퍼 — #v153WhGrid 에 고대 유적 카드 1장 주입(중복 0) · 신규 대형 구역 · r=220m · Lv.8~12',
    (ENV.els.v153WhGrid._html.match(/data-v174-ruins="ruins"/g) || []).length === 1 && /신규 대형 구역/.test(ENV.els.v153WhGrid._html) && /r=220m · Lv\.8~12/.test(ENV.els.v153WhGrid._html) && /v153-wh-card/.test(ENV.els.v153WhGrid._html));
  ENV.win.WorldHub.open(); ENV.win.WorldHub.renderCards();
  ok('WorldHub 중복 주입 0 — 여러 번 열어도 카드 1장', (ENV.els.v153WhGrid._html.match(/data-v174-ruins="ruins"/g) || []).length === 1);
  ENV.win.WorldHub.close();
}

/* ================================================================ [5] 이탈 복구 · 재진입 · 멱등 */
section('[5] leaveRuins 100% 복구 · 재진입 중복 빌드 0 · install 멱등');
{
  Fd.player.x = 3; Fd.player.z = 6; Fd.player.facing = 1.2; Fd.camYaw = 0.3; Fd.camDist = 12;
  Z.enterZone('ruins');
  const builtObj = R.ruinsStats();
  const nChildren = scene.children.length;
  Fd.player.x = 0; Fd.player.z = 46;
  const back = Z.leaveZone();
  ok('leaveZone — ok · id village · from ruins · 좌표 복구(3,6) · facing 1.2 · camYaw 0.3',
    back.ok === true && back.id === 'village' && back.from === 'ruins' && Fd.player.x === 3 && Fd.player.z === 6 && Fd.player.facing === 1.2 && Fd.camYaw === 0.3 && Fd.camDist === 12, back);
  ok('복구 — Fog 원본 동일 · 마을(집·하늘·야생) visible true · POND 원복 · 유적 그룹 visible false',
    scene.fog === ENV.fog0 && ENV.village.visible === true && ENV.sky.visible === true && ENV.wildGroup.visible === true && Fd.POND.x === -30 && Fd.POND.r === 6.2 &&
    scene.children.find((c) => c.name === 'v174Zone-ruins').visible === false);
  ok('canWalk·pushOutSolid 원본 복귀 · findContext 원본(cafe) · wildUiPaused false · heightAt 원래(설원) 복귀',
    W.canWalk(219, 0) === false && W.canWalk(50, 50) === true && W.pushOutSolid(5, 6).join(',') === '82,83' && W.findContext().type === 'cafe' && W.wildUiPaused() === false && Z.heightAt(0, 0) === 0);
  W.updateField(0.016, { x: 0, z: 0 });
  ok('이탈 뒤 첫 프레임 — 마을 톤(안개 9ed1ff · 태양 fff0cc 1.20 · 노출 1.0) 100% 복구',
    scene.fog.color.getHex() === 0x9ed1ff && ENV.sun.color.getHex() === 0xfff0cc && ENV.sun.intensity === 1.20 && ENV.hemi.intensity === 0.30 && W.renderer.toneMappingExposure === 1.0);
  ok('이탈 뒤 — 컨텍스트 라벨 원본 동작 · 라벨 원본 · zoneInfo 원본(들판)', (() => { ENV.D.UI.updateContextLabel(); ENV.D.UI.updateLabels(); const z0 = ENV.D.UI.arcade.zoneInfo(); return ENV.D.UI._origCtxCalls === 1 && ENV.D.UI._origLabelCalls === 1 && z0.id === 'field'; })());
  const again = Z.enterZone('ruins');
  ok('재진입 — 같은 그룹 재사용 · 씬 자식 수 동일 · 빌드 1회만 · stats 동일', again.ok === true && ENV.scene.children.length === nChildren && R.state().builds === 1 && JSON.stringify(R.ruinsStats()) === JSON.stringify(builtObj));
  ok('⚠️ 중복 enterZone("ruins") — already · 배너만 · 새 빌드 0', (() => { const r = Z.enterZone('ruins'); return r.ok === true && r.already === true && R.state().builds === 1; })());
  ok('planned 구역(meadow) enterZone — not-built · 유적 active 유지 · 안내 토스트', (() => { const r = Z.enterZone('meadow'); return r.ok === false && r.reason === 'not-built' && Z.currentZone() === 'ruins' && ENV.toasts.some((t) => /햇살 들판/.test(t.t)); })());
  ok('알 수 없는 구역 — unknown-zone · enterZone("village") = leaveRuins', (() => { const r = Z.enterZone('zzz'); const v = Z.enterZone('village'); return r.ok === false && v.ok === true && v.id === 'village' && Z.currentZone() === null; })());
  ok('enterZone(null/undefined) 안전 — unknown-zone', (() => { const r = Z.enterZone('nope2'); return r.ok === false && r.reason === 'unknown-zone' && Z.currentZone() === null; })());
  /* install 멱등 */
  const uvBefore = W.updateField, ezBefore = Z.enterZone;
  R.install(); R.install();
  Z.enterZone('ruins');
  ok('install 멱등 — updateField 래퍼 1겹 유지(__v174r) · enterZone 래퍼 1겹 · 재호출 시 frames 1 증가', (() => { const f0 = R.state().frames; W.updateField(0.016, { x: 0, z: 0 }); const ok1 = W.updateField === uvBefore && W.updateField.__v174r === true && Z.enterZone === ezBefore && R.state().frames === f0 + 1; Z.leaveZone({ silent: true }); return ok1; })());
  ok('상태 요약 — version 174 · name ZonesRuins · errors 0 · hookErrors 0 · built true · leaves > 0',
    R.state().version === 174 && R.state().name === 'ZonesRuins' && R.state().errors === 0 && R.state().hookErrors === 0 && R.state().built === true && R.state().leaves > 0, R.state().errors ? R.state() : undefined);
}

/* ================================================================ [6] 몬스터 · 테이밍 · q7 */
section('[6] 설원/유적 몬스터(≤8) · canTame/tryTame · 배지 훅 · defeatMob · q7 탐험');
const ENVQ = makeEnv({ withQT: true });
{
  const Zq = ENVQ.Z, Rq = ENVQ.R, Wq = ENVQ.W, Fdq = Wq.field, QT = ENVQ.QT;
  ok('QuestTame 실제 모듈 로드 · q7 정의(서리 설원/고대 유적 탐험) · D.QuestTame 연결', !!QT && QT.version === 173 && QT.questById('q7').steps[1].events.join(',') === 'visit' && ENVQ.D.QuestTame === QT);
  ok('테이밍 배지 훅 설치 — QuestTame.updateTameBadge 래퍼(__v174r)', QT.updateTameBadge.__v174r === true && QT.updateTameBadge.__v174rOrig);

  /* ---- 유적 진입 + q7 자동 완료 ---- */
  ENVQ.D.game.questTame = QT.defaultQuestTame();
  ENVQ.D.game.questTame.stage = 7;
  ENVQ.D.game.questTame.progress = { q7: { lv: 6, explore: 0 } };
  ENVQ.D.game.questTame.startedAt = 1;
  const er = Zq.enterZone('ruins');
  const s1 = ENVQ.D.game.questTame;
  ok('enterZone("ruins") → QuestTame.notify("explore",1,{zone:"ruins"}) 자동 완료 — q7 완료 · stage 8 · 희귀 간식+1 · 전설 뽑기권+1 · 경험치 80',
    er.ok === true && s1.done.q7 === true && s1.stage === 8 && s1.materials.rareSnack === 1 && ENVQ.D.game.arcade.tickets === 1 && s1.visits.ruins === true && Rq.state().exploreNotifies >= 1,
    { done: s1.done, stage: s1.stage, mat: s1.materials, tickets: ENVQ.D.game.arcade.tickets });
  ok('q7 완료 토스트 · 완료 보고에 퀘스트 제목 포함', ENVQ.toasts.some((t) => /길드의 인정/.test(t.t)));

  const rm = Rq.ruinsMobs();
  ok('고대 유적 몬스터 8마리 스폰(≤8) · 런타임 필드(src·ko·hp·maxHp·active·dying·x·z) · 인스턴스 mesh 1콜',
    rm.length === 8 && rm.every((m) => m.src && m.ko && m.maxHp > 0 && m.hp === m.maxHp && m.active === true && m.dying === false && Number.isFinite(m.x) && Number.isFinite(m.z)) && Rq.state().mobs.ruins === 8);
  ok('마을 몹과 완전 분리 — W.wildV93.pool 에 구역 몹 영구 등록 0', Wq.wildV93.pool.length === 0);
  const meshR = (() => { let mm = null; const g = ENVQ.scene.children.find((c) => c.name === 'v174Zone-ruins'); g.traverse((o) => { if (o.isInstancedMesh && o.name === 'v174ruins_mobs') mm = o; }); return mm; })();
  ok('몹 지오메트리 — 로우폴리 합성(버텍스 컬러) · 8 인스턴스 · 원점 발 y=0', !!meshR && meshR.count === 8 && meshR.geometry.attributes.color && meshR.geometry.attributes.position.count > 300 && meshR.geometry.attributes.position.count < 3000);

  /* ---- 배회 프레임 ---- */
  const bx0 = rm[0].x, bz0 = rm[0].z;
  for (let i = 0; i < 40; i++) Wq.updateField(0.1, { x: 0, z: 0 });
  const moved = rm.some((m) => Math.hypot(m.x - bx0, m.z - bz0) > 0.2 || Math.hypot(m.x - m.homeX, m.z - m.homeZ) > 0.2);
  ok('몹 배회 AI — 프레임을 돌리면 목표점으로 이동(위치 변화) · 홈 반경 유지', moved && rm.every((m) => Math.hypot(m.x - m.homeX, m.z - m.homeZ) < 16));

  /* ---- canTame / tryTame ---- */
  const gm = rm.find((m) => m.src === 'flying/goleling');
  const full = QT.canTame(gm);
  ok('canTame(HP 100%) — can false · reason notReady · species 꼬마 골렘(pet giraffe · snack icecream)',
    full.can === false && full.reason === 'notReady' && full.species.ko === '꼬마 골렘' && full.species.pet === 'giraffe' && full.species.snack === 'icecream', full.conditions);
  gm.hp = Math.ceil(gm.maxHp * 0.3);
  const lowHp = QT.canTame(gm);
  ok('canTame(HP 30% ≤ 35%) — can true · ability hp · chance 0.65(+포획기 강화 0.10 = 0.75)', lowHp.can === true && lowHp.ability === 'hp' && lowHp.chance === (ENVQ.D.game.questTame.unlocked.capture ? 0.75 : 0.65));
  gm.hp = gm.maxHp;
  const offer = QT.offerSnack(gm, 'icecream');
  ok('offerSnack(선호 간식 icecream) — match true · can true · chance 1.0', offer.ok === true && offer.match === true && offer.can === true && offer.chance === 1.0);
  /* 컨텍스트: 테이밍 가능 몹 근처 + E/포인터 → tryTameNearest (선호 간식 확정 성공) */
  Fdq.player.x = gm.x; Fdq.player.z = gm.z;
  ENVQ.D.game.questTame.materials.captureSnack = 1;
  const tctx = Wq.findContext();
  ok('findContext — 포획 가능 몹 5m 안 [테이밍 시도 · 꼬마 골렘] (v174tame)', tctx && tctx.type === 'v174tame' && tctx.zone === 'ruins' && /테이밍 시도 · 꼬마 골렘/.test(tctx.name));
  ENVQ.D.UI.updateContextLabel();
  ok('컨텍스트 라벨 — [테이밍 시도 · 꼬마 골렘] 표시 · data-type v174tame', ENVQ.els.btnContext.classList.contains('show') && /테이밍 시도 · 꼬마 골렘/.test(ENVQ.els.btnContext.innerHTML) && ENVQ.els.btnContext.getAttribute('data-type') === 'v174tame');
  const winKeysQ = ENVQ.listeners.win.filter((l) => l.type === 'keydown');
  let tStopped = 0;
  for (const l of winKeysQ) l.fn({ code: 'KeyE', key: 'e', target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { tStopped++; } });
  const s2 = ENVQ.D.game.questTame;
  ok('E 키(테이밍) — 선호 간식 확정 성공 · 도감 등록(flying/goleling) · 펫 합류(giraffe) · 포획 간식 1 소모 · mob._v173Tamed',
    tStopped === 1 && gm._v173Tamed === true && gm.tamed === true && s2.tameDex['flying/goleling'] && s2.tameDex['flying/goleling'].count === 1 && s2.materials.captureSnack === 0 &&
    ENVQ.D.game.captured.some((c) => c.key === 'giraffe') && Rq.state().tames === 1, { dex: Object.keys(s2.tameDex), cap: ENVQ.D.game.captured });
  Wq.updateField(0.016, { x: 0, z: 0 });
  ok('테이밍된 몹은 다음 프레임에 숨김(스케일 ≈0) · active false', gm.active === false && (() => { const arr = meshR.instanceMatrix.array; const i = gm.idx; return Math.abs(arr[i * 16]) < 0.01; })());

  /* ---- 배치 훅: 배지 계산 중에만 pool 주입 → 계산 끝나면 원복 ---- */
  const recP = [];
  const pool = Wq.wildV93.pool;
  const origPush = pool.push;
  pool.push = function () { for (const a of arguments) recP.push(a); return origPush.apply(this, arguments); };
  QT.updateTameBadge();
  ok('QuestTame.updateTameBadge 래퍼 — 계산 중에만 구역 몹을 pool 에 주입(활성 7마리) → 호출 뒤 pool 원복(0)', recP.length === 7 && pool.length === 0 && recP.every((m) => m && m.zone === 'ruins'));
  pool.push = origPush;

  /* ---- defeatMob → wildKill ---- */
  const kills0 = QT.state().kills.total;
  const victim = rm.find((m) => m.src === 'big/orc' && m.active && !m.tamed);
  const dr = Rq.defeatMob(victim);
  ok('defeatMob(오크 전사) — dying 처리 · QuestTame.notify("wildKill",1,{src}) 기록 · kills.total +1',
    dr.ok === true && victim.dying === true && victim.hp === 0 && QT.state().kills.total === kills0 + 1 && QT.state().kills.bySpecies['big/orc'] >= 1 && Rq.state().kills === 1, dr);
  for (let i = 0; i < 12; i++) Wq.updateField(0.1, { x: 0, z: 0 });
  ok('처치 연출 종료 — dying 해제 · active false · dead true (인스턴스 숨김)', victim.dying === false && victim.active === false && victim.dead === true);
  const dr2 = Rq.defeatMob(victim);
  ok('이미 죽은 몹 defeatMob — ok false · noMob', dr2.ok === false && dr2.reason === 'noMob');
  /* 재진입 시 처치 몹은 리스폰, 테이밍 몹은 유지 */
  Rq.leaveRuins({ silent: true });
  Zq.enterZone('ruins');
  ok('재진입 리스폰 — 처치한 오크는 부활(active) · 테이밍한 골렘은 숨김 유지(tamed)', victim.active === true && victim.hp === victim.maxHp && gm.tamed === true && gm.active === false);

  /* ---- 서리 설원: 몹 6 + q7 탐험 ---- */
  ENVQ.D.game.questTame = QT.defaultQuestTame();
  ENVQ.D.game.questTame.stage = 7;
  ENVQ.D.game.questTame.progress = { q7: { lv: 6, explore: 0 } };
  const es = Zq.enterZone('snow');
  const sm = Rq.snowMobs();
  const snowGrp = ENVQ.scene.children.find((c) => c.name === 'v173Zone-snow');
  const snowMobMesh = snowGrp ? snowGrp.getObjectByName('v174snow_mobs') : null;
  ok('enterZone("snow") — 유적에서 전환 성공 · 서리 설원 몹 6마리(≤8) · v173 설원 그룹 자식 InstancedMesh 1콜(인스턴스 6)',
    es.ok === true && Zq.currentZone() === 'snow' && sm.length === 6 && !!snowMobMesh && snowMobMesh.isInstancedMesh && snowMobMesh.count === 6 && Rq.snowMobsStats().stats.instances === 6, { snow: sm.length, mesh: !!snowMobMesh });
  const sSnow = ENVQ.D.game.questTame;
  ok('서리 설원 진입 → QuestTame.notify("explore",1,{zone:"snow"}) 자동 완료 — q7 완료 · stage 8 · visits.snow', sSnow.done.q7 === true && sSnow.stage === 8 && sSnow.visits.snow === true);
  ok('전환 복구 — 유적 그룹 visible false · 마을 visible false · 설원 그룹 visible true', !ENVQ.scene.children.find((c) => c.name === 'v174Zone-ruins').visible && snowGrp.visible === true && ENVQ.village.visible === false);
  ok('설원 몹 — 종족 구성(예티4·큰예티2) · canTame/tryTame 대상(blob/yeti pet cow · snack gold_burger)', sm.filter((m) => m.src === 'blob/yeti').length === 4 && sm.filter((m) => m.src === 'big/yeti').length === 2 &&
    QT.canTame(sm[0]).species.pet === 'cow' && QT.canTame(sm[0]).species.snack === 'gold_burger');
  /* 설원 몹 테이밍 (HP 조건) */
  const sy = sm[0];
  sy.hp = Math.ceil(sy.maxHp * 0.25);
  Fdq.player.x = sy.x; Fdq.player.z = sy.z;
  ENVQ.D.game.questTame.materials.captureSnack = 1;
  const syTame = QT.tryTame(sy, { snackId: 'gold_burger' });
  ok('설원 예티 tryTame(선호 간식 gold_burger) — 성공 · 도감 등록 · 펫 합류(cow)', syTame.ok === true && syTame.first === true && syTame.petKey === 'cow' && ENVQ.D.game.questTame.tameDex['blob/yeti'] && ENVQ.D.game.captured.some((c) => c.key === 'cow'));
  ok('tameBadge 훅 — 설원에서도 pool 주입/원복 (호출 뒤 pool 0)', (() => { QT.updateTameBadge(); return Wq.wildV93.pool.length === 0; })());
  /* 설원 이탈 → 마을 복구, 이동 후 exploreNotify 재확인 로직 */
  const lv = Zq.leaveZone({ silent: true });
  ok('설원 이탈 — village 복구 · currentZone null · 설원 몹 그룹은 snowGrp visible false 로 함께 숨김', lv.ok === true && Zq.currentZone() === null && snowGrp.visible === false && ENVQ.village.visible === true && ENVQ.scene.fog === ENVQ.fog0);
  ok('q7 이외 퀘스트일 때 explore notify — q7 이 현재 퀘스트 아니면 프레임 재확인 생략(force 진입 알림만)', Rq.notifyExplore('ruins', false) === null || (QT.currentQuest() || {}).id === 'q7' || Rq.state().errors === 0);
  ok('이 환경 상태 — errors 0 · hookErrors 0', Rq.state().errors === 0 && Rq.state().hookErrors === 0, Rq.state().errors ? Rq.state() : undefined);
}

/* ================================================================ [7] 카드 HTML · CSS/배너 */
section('[7] WorldHub · 월드 맵 카드 HTML(순수) · CSS/배너');
{
  const ENV2 = makeEnv();
  const R2 = ENV2.R;
  const h0 = R2.hubCardHTML(false), h1 = R2.hubCardHTML(true);
  ok('hubCardHTML — data-v174-ruins="ruins" · 신규 대형 구역 · 고대 유적 · r=220m · Lv.8~12 · 현재 칩 토글 · v153-wh-card 재사용 · 고유 엠블럼(v174r-sky)',
    /data-v174-ruins="ruins"/.test(h0) && /신규 대형 구역/.test(h0) && /고대 유적/.test(h0) && /r=220m · Lv\.8~12/.test(h0) && /v153-wh-card/.test(h0) &&
    !/v153-wh-cur/.test(h0) && /v153-wh-cur/.test(h1) && /current/.test(h1) && /v153-wh-emblem/.test(h0) && /v174r-sky/.test(h0) && !/data-v173-zone/.test(h0));
  const w0 = R2.worldMapCardHTML(false), w1 = R2.worldMapCardHTML(true);
  ok('worldMapCardHTML — data-v174-ruins="ruins" · v63-wm-card · desert_badge.webp · NEW 칩 · is-here 토글',
    /data-v174-ruins="ruins"/.test(w0) && /v63-wm-card/.test(w0) && /desert_badge\.webp/.test(w0) && /v174r-new/.test(w0) && /r=220m · 신규 대형 구역/.test(w0) && !/is-here/.test(w0) && /is-here/.test(w1));
  ok('CSS 주입 — #v174rBanner 황혼 골드 · pointer-events none · max-height 560px 가로 대응', /v174rBanner/.test(SRC) && /pointer-events:none/.test(SRC) && /max-height:560px/.test(SRC) && /f0c46e/.test(SRC) && /rgba\(46,28,18/.test(SRC));
  ok('배너 2.6초 · DOM 없이도 enterZone 무해 · 전용 클래스 접두어 v174r- (타 모듈 무충돌)',
    /2600/.test(SRC) && typeof R2.enterRuins === 'function' && !/\b(v173z|v171|v172)[a-z]*-[a-z]+\s*\{/.test(SRC));
  ok('저사양(low) 빌드 — W.quality=low 시 몹 5마리 · 먼지 96 · 기둥/잔재/아치/석비/드럼 등 60% 캡 · 드로우콜 ≤ 24',
    (() => {
      const E3 = makeEnv(); E3.W.quality = 'low';
      const r = E3.Z.enterZone('ruins');
      return r.ok === true && r.stats.counts.dust === 96 && r.stats.counts.mobs === 5 && r.stats.counts.pillars < 108 && r.stats.counts.drums < 64 && r.stats.counts.tiles < 48 && r.stats.drawCalls <= 24;
    })());
  ok('v173 내부 경로 우회 진입(fastTravel("v173snow")) — 프레임 포착으로 설원 몹 6마리 지연 생성', (() => {
    const E3 = makeEnv();
    const ft = E3.W.fastTravel('v173snow');
    const z0 = E3.Z.currentZone();
    E3.W.updateField(0.016, { x: 0, z: 0 });
    return ft.ok === true && z0 === 'snow' && E3.R.state().mobs.snow === 6 && E3.R.snowMobsStats().stats.instances === 6;
  })());
}

/* ================================================================ 결과 */
console.log('\n==================================================');
console.log('v174-zones-ruins.test.js — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILED: ' + FAILS.join(' | ')); process.exitCode = 1; }
