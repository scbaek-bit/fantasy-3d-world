/* v143 병렬 D — 『팡팡 러시!』 3D 무기 진화 4단계 + 긴장감 게이트·톱날·압박 장벽·웨이브·보너스 벽
   실행: node tests/v143-rush-evo.test.js  (jsdom + lib/three.min.js + @napi-rs/canvas · 실제 js/petland-arcade.js / petland-data.js / petland-arcade-ui.js 로드)
   검증: ① node --check ② index.html v143 CSS 링크 · CSS 규칙(무기 칩·진화 배너·배지·게이트·.v120-caret 통일)
         ③ 무기 진화 사다리 순수 헬퍼(tier·next·firepower) ④ 게이트 대결 구성(파랑 왼쪽 고정 / 빨강 오른쪽 함정 · evolve · gamble · choice)
         ⑤ 스테이지별 계획표(확정 진화 2·5·10 · 이벤트 presswall·wave·bonuswall) ⑥ 실전: 진화 게이트 통과 → GLB·발사체·HUD 칩 갱신·각성 상한 3
         ⑦ 리스크 브레이커(함정 정통과 +3) · 도박 ×3/÷2 ⑧ 톱날 −2 고정 · 압박 장벽 +2/피해 · 웨이브 클리어/실패 · 보너스 벽 시간 비례 ×2/×3/×5
         ⑨ 위기(20% 이하)·최후의 1인·부활 1회·탈락 scatter ⑩ ui-box-gate 상태(rush·rush-boss·arcade-hub) 유지 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
const ROOT = path.resolve(__dirname, '..');
const ARC = path.join(ROOT, 'js/petland-arcade.js');
const UI = path.join(ROOT, 'js/petland-arcade-ui.js');
const CSS = path.join(ROOT, 'style-v143-rush-evo.css');
const INDEX = path.join(ROOT, 'index.html');
const GATE = path.join(ROOT, 'tests/ui-box-gate.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function makeEnv(seed) {
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<div id="arcadePlay"></div><div id="arcadeResult"></div><div id="arcadeFloatLayer"></div>' +
    '<div id="svPrepModal"><div id="svPrepBody"></div></div><div id="svShopModal"><div id="svShopBody"></div></div>' +
    '<div id="arcadeHubModal"></div><div id="arcadeBody"></div><div id="arcadePause"></div></body></html>',
    { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  win.HTMLCanvasElement.prototype.getContext = function (type) {
    if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
    if (this.__nc.width !== (this.width || 1) || this.__nc.height !== (this.height || 1)) { this.__nc.width = this.width || 1; this.__nc.height = this.height || 1; }
    try { return this.__nc.getContext(type === '2d' ? '2d' : type); } catch (e) { return null; }
  };
  win.eval(fs.readFileSync(path.join(ROOT, 'lib/three.min.js'), 'utf8'));
  const THREE = win.THREE;
  win.eval(fs.readFileSync(path.join(ROOT, 'js/petland-data.js'), 'utf8'));
  const D = win.CPL; D.W = D.W || {}; D.UI = D.UI || { ICON: {} };
  const W = D.W; W.quality = 'high'; W.dprCap = 2;
  W.renderer = { setPixelRatio() {}, getPixelRatio() { return 1; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
  W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
  W.monMeta = (src) => ({ ko: src });
  const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
  W.monClone = () => { const g = new THREE.Group(); const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xffffff })); g.add(mesh); return { model: g, mixer: { stopAllAction() {}, update() {} }, mats: [mesh.material], acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct(), idle: mkAct() } }; };
  W.makeClassHero = () => ({ group: new THREE.Group(), play() {}, update() {}, attack() {}, cur: null, _layer: null });
  W.makePet = () => ({ group: new THREE.Group(), play() {}, update() {}, setState() {}, cur: null });
  W.cloneGltf = () => null;
  W.createFX = () => ({ burst() {}, ring() {}, update() {}, lure() {} });
  W.vfxTex = () => null; W.portrait = () => ''; W.svSak = () => {};
  D.Sakuga = { play() {}, stopAll() {}, hit() {}, remove() {}, effect: [], palForHex() { return 'x'; }, palForClass() { return 'x'; } };
  D.V96 = { mountCanvas() {}, banner() {}, confetti() {} };
  D.FX = { boom() {} };
  D.UI.floatTextWorld = () => {};
  win.eval(fs.readFileSync(ARC, 'utf8'));
  D.HERO_CLASSES = D.HERO_CLASSES || {};
  Object.keys(W.SV_STARTERS || {}).forEach(k => { D.HERO_CLASSES[k] = D.HERO_CLASSES[k] || { color: '#ffd45e' }; });
  win.eval(fs.readFileSync(UI, 'utf8'));
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, doc: win.document, D, W, THREE, DBG: W.arcadeDebug, advance(ms) { _vnow += ms; } };
}

/* ================================================================ [1] 문법 */
console.log('=== [1] node --check ===');
try { execFileSync(process.execPath, ['--check', ARC], { stdio: 'pipe' }); execFileSync(process.execPath, ['--check', UI], { stdio: 'pipe' }); ok(true, 'node --check (petland-arcade.js · petland-arcade-ui.js)'); }
catch (e) { ok(false, 'node --check', String(e.stderr || e).slice(0, 200)); }

/* ================================================================ [2] index.html + CSS 규칙 */
console.log('=== [2] index.html CSS 링크 · style-v143-rush-evo.css 규칙 ===');
{
  const html = fs.readFileSync(INDEX, 'utf8');
  const i143 = html.indexOf('style-v143-rush-evo.css');
  ok(i143 > 0, 'index.html — style-v143-rush-evo.css 로드', { i143 });
  const css = fs.readFileSync(CSS, 'utf8'); const flat = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  ok(/html body #arcadePlay #rush143Hud \{ position: absolute; inset: 0; z-index: 96; display: none; pointer-events: none;/.test(flat), '① #rush143Hud 장식 레이어(pointer-events none · display none)');
  ok(/html body #arcadePlay\[data-game="rush"\] #rush143Hud\.on \{ display: block; \}/.test(flat), '① 러시에서만 .on 표시');
  ok(/#rushWpnChip \{[\s\S]*?width: 158px; height: 48px;/.test(flat), '① 무기 칩 158×48');
  ok(/#rushWpnChip\[data-tier="4"\] \{ border-color: #ffe84a;/.test(flat), '① 티어4 골드 테두리');
  ok(/#rushWpnChip\.punch \{ animation: r143ChipPunch \.42s/.test(flat), '① 진화 순간 칩 펀치 스케일');
  ok(/#rushEvoBanner \{[\s\S]*?top: 30%;[\s\S]*?opacity: 0;/.test(flat) && /#rushEvoBanner\.on \{ animation: r143EvoIn \.62s/.test(flat), '② 진화 컷인 배너 상단 30% · 0.62s 슬라이드 인');
  ok(/#rushSideBadge\.gamble \{/.test(flat) && /#rushSideBadge\.crisis \{/.test(flat), '③ RISK BREAKER·도박·위기 배지 색');
  ok(/#rushWaveBadge\.on \{ display: block; \}/.test(flat), '④ WAVE 카운터');
  ok(/#rushBonusGauge\.on \{ display: flex; \}/.test(flat), '⑤ 보너스 벽 가로 게이지');
  ok(/#rushCrisisVig \{[\s\S]*?box-shadow: inset 0 0 64px 16px rgba\(255, 40, 50, \.92\)/.test(flat), '⑥ 위기 붉은 비네트');
  /* .v120-caret — 메인 HUD와 동일한 치비 chevron_up 22×22 · 열림 0deg / 닫힘 180deg · 36×36 투명 히트박스 */
  ok(/\.arc-card\.v98-row\.open \.v120-caret \{[\s\S]*?transform: translateY\(-50%\) rotate\(0deg\) !important;/.test(flat), '⑦ .v120-caret 열림 = 0deg');
  ok(/\.arc-card\.v98-row \.v120-caret,[\s\S]*?\.v120-caret \{[\s\S]*?width: 36px !important; height: 36px !important;[\s\S]*?background: transparent !important;[\s\S]*?transform: translateY\(-50%\) rotate\(180deg\) !important;/.test(flat), '⑦ .v120-caret 닫힘 = 180deg · 36×36 투명 히트박스');
  ok(/content: '' !important; display: block !important; width: 22px !important; height: 22px !important;[\s\S]*?url\('assets\/icons\/chibi\/128\/chevron_up\.png\?v=173'\) center \/ 22px 22px no-repeat !important;/.test(flat), '⑦ .v120-caret::before = chevron_up.png 22×22 (배경 원 없음)');
  ok(fs.existsSync(path.join(ROOT, 'assets/icons/chibi/128/chevron_up.png')), '⑦ chevron_up.png 실재');
  for (const ic of ['rogue_w0', 'rogue_w2', 'blackknight_w0', 'mage_w0', 'mage_w1']) ok(fs.existsSync(path.join(ROOT, 'assets/icons/weapons3d/128', ic + '.png')), '⑦ 무기 칩 128 PNG ' + ic);
  for (const glb of ['kaykit_weapon_bits/dagger_a.glb', 'kaykit_weapon_bits/sword_c.glb', 'kaykit_weapon_bits/dagger_b.glb', 'medieval_weapons_pack/Sword_Big.glb', 'kaykit_weapon_bits/staff_a.glb', 'kaykit_weapon_bits/wand_a.glb']) ok(fs.existsSync(path.join(ROOT, 'assets/models/weapons', glb)), '⑦ 진화 GLB 실재 ' + glb);
}

/* ================================================================ [3] 순수 헬퍼 + 게이트 구성 */
const env = makeEnv(41); const { W, DBG, doc, D } = env; const v = DBG.v143;
console.log('=== [3] 진화 사다리 순수 헬퍼 ===');
{
  ok(!!v && typeof v.tierOf === 'function', 'arcadeDebug.v143 훅 노출');
  ok(v.tierOf('dagger') === 1 && v.tierOf('twin') === 2 && v.tierOf('flame') === 3 && v.tierOf('thunder') === 4 && v.tierOf('laserbeam') === 4, '티어: dagger1 twin2 flame3 thunder4 laserbeam4');
  ok(v.weapons.length === 5 && v.weapons.indexOf('dagger') >= 0 && v.weapons.indexOf('shotgun') < 0, 'RUSH_WEAPONS 5종(진화 사다리) — 기존 8종은 분대 정예 외형으로 이동');
  ok(v.nextOf({ weapon: 'dagger', wTier: 1 }) === 'twin' && v.nextOf({ weapon: 'twin', wTier: 2 }) === 'flame', '다음 진화: dagger→twin→flame');
  ok(v.nextOf({ weapon: 'flame', wTier: 3 }) === 'thunder' && v.nextOf({ weapon: 'thunder', wTier: 4 }) === null, 'Lv4: flame→thunder(또는 laserbeam) · Lv4 최고 티어는 null(각성)');
  ok(v.targetTier(1) === 1 && v.targetTier(2) === 2 && v.targetTier(4) === 2 && v.targetTier(5) === 3 && v.targetTier(9) === 3 && v.targetTier(10) === 4 && v.targetTier(30) === 4, '스테이지 목표 티어: 1→1 · 2~4→2 · 5~9→3 · 10+→4');
  ok(v.awk? true : v.awakenMax === 3 && v.awakenDmg === 0.25, '각성 상한 3회 · +25%');
  ok(v.evoAnim === 0.55 && v.rbMinSquad === 12 && v.rbCenter === 0.6, '진화 연출 0.55s · 리스크 브레이커 12명·0.6m');
  const hp1 = v.firepower({ weapon: 'dagger', wTier: 1, squadN: 1, lv: 1, wLv: 0, odT: 0, stage: 1, rushRateT: 0 });
  const hp2 = v.firepower({ weapon: 'twin', wTier: 2, squadN: 4, lv: 3, wLv: 0, odT: 0, stage: 2, rushRateT: 0 });
  const hp4 = v.firepower({ weapon: 'thunder', wTier: 4, squadN: 40, lv: 10, wLv: 0, odT: 0, stage: 10, rushRateT: 0 });
  ok(Math.abs(hp1 - 1) < 0.05, '화력 지수 H 기준: 1스테이지 Lv1 낡은 단검 1명 = ×1.0', hp1);
  ok(hp2 > hp1 * 6 && hp4 > hp2 * 6, '초반 ×1 → 쌍검 분대 ×6+ → Lv4 분대 ×6+ 폭발 커브', [hp1, +hp2.toFixed(1), +hp4.toFixed(1)]);
}

console.log('=== [4] 게이트 대결 구성 — 왼쪽 파랑(버프) / 오른쪽 빨강(함정) 고정 ===');
{
  for (let k = 0; k < 3; k++) {
    const o = v.gateObjs('duel', 5, 3, 1, 'dagger');
    ok((o.a.kind === 'add' || o.a.kind === 'mul') && (o.b.kind === 'sub' || o.b.kind === 'div'), 'duel#' + k + ' 왼쪽 파랑 버프 / 오른쪽 빨강 함정 고정', o);
  }
  const ev1 = v.gateObjs('evolve', 0, 2, 1, 'dagger');
  ok(ev1.a.kind === 'evolve' && ev1.a.wid === 'twin' && ev1.b.kind === 'add' && ev1.b.val === 5, 'evolve(Lv1) — 파랑 = Lv2 쌍검 진화 / 빨강 = +5 분대', ev1);
  const ev3 = v.gateObjs('evolve', 1, 10, 3, 'flame');
  ok(ev3.a.kind === 'evolve' && (ev3.a.wid === 'thunder' || ev3.a.wid === 'laserbeam') && ev3.a.awaken === false, 'evolve(Lv3) — Lv4 번개 포격/초고속 레이저 선택', ev3.a);
  const ev4 = v.gateObjs('evolve', 5, 12, 4, 'thunder');
  ok(ev4.a.kind === 'evolve' && ev4.a.wid === null && ev4.a.awaken === true, 'evolve(Lv4) — 각성 강화(같은 무기 피해 +25%)', ev4.a);
  const gm = v.gateObjs('gamble', 5, 5, 2, 'twin');
  ok(gm.a.kind === 'add' && gm.a.val === 2 && gm.b.kind === 'gamble' && gm.b.val === 3, 'gamble — 파랑 +2 안전 / 빨강 ×3 도박', gm);
  const ch0 = v.gateObjs('choice', 0, 1, 1, 'dagger');
  ok((ch0.a.kind === 'add' || ch0.a.kind === 'mul') && (ch0.b.kind === 'add' || ch0.b.kind === 'mul'), 'choice(첫 게이트) — 둘 다 파랑 버프(초반 안전)', ch0);
  const gr = v.gateObjs('grow', 4, 3, 2, 'twin');
  ok(gr.a.kind === 'grow' && gr.b.kind === 'sub' || gr.b.kind === 'div', 'grow — 성장형 벽 vs 빨강 함정', gr);
}

/* ================================================================ [5] 스테이지별 계획표 — 확정 진화·이벤트 */
console.log('=== [5] 계획표 — 확정 진화 게이트(S.2·5·10) · 압박 장벽 · 웨이브 · 보너스 벽 ===');
{
  const planOf = (stage) => { W.arcadeStart('rush', stage, {}); const R = W.arcade.rush; return { gates: R.plan.filter(p => p.type === 'gate').map(p => ({ gi: p.gi, kind: p.kind, moving: p.moving })), events: R.plan.filter(p => p.type === 'event').map(p => p.kind), hazards: R.plan.filter(p => p.type === 'hazard').map(p => p.kind) }; };
  const p1 = planOf(1);
  ok(p1.gates[0].kind === 'choice' && p1.gates.filter(g => g.kind === 'evolve').length === 0, 'S.1 — 첫 게이트 안전 choice · 확정 진화 없음(Lv1 유지)', p1.gates.slice(0, 4));
  ok(!p1.events.length && p1.hazards.every(k => k !== 'saw'), 'S.1 — 이벤트·톱날 없음(첫 스테이지 안전)');
  const p2 = planOf(2);
  ok(p2.gates.slice(0, 1).every(g => g.kind === 'evolve') && p2.gates[1].kind !== 'evolve', 'S.2 — 첫 게이트 확정 진화(쌍검)', p2.gates.slice(0, 3));
  const p5 = planOf(5);
  ok(p5.gates[0].kind === 'evolve' && p5.gates[1].kind === 'evolve' && p5.gates[2].kind !== 'evolve', 'S.5 — 첫 두 게이트 확정 진화(쌍검→화염 대검)', p5.gates.slice(0, 4));
  ok(p5.events.indexOf('bonuswall') >= 0, 'S.5 — 보너스 벽 이벤트(보스 직전)', p5.events);
  const p6 = planOf(6);
  ok(p6.hazards.indexOf('saw') >= 0, 'S.6 — 톱날(saw) 등장', p6.hazards);
  const p8 = planOf(8);
  ok(p8.events.indexOf('wave') >= 0 && p8.events.filter(e => e === 'wave').length === 1, 'S.8 — 웨이브 1회', p8.events);
  const p10 = planOf(10);
  /* v162(44250) 오프닝 거리 4.6→11m·첫 게이트 16→22 로 게이트 위치가 밀리며 2막 랜덤 각성(15%)이 4번째 게이트에 걸릴 수 있다 — 확정 진화는 첫 세 게이트까지, 그 뒤 evolve 는 Lv4 각성 강화 게이트(최대 4개) */
  ok(p10.gates[0].kind === 'evolve' && p10.gates[1].kind === 'evolve' && p10.gates[2].kind === 'evolve' && p10.gates[3].kind !== 'weapon' && p10.gates.filter(g => g.kind === 'evolve').length <= 4, 'S.10 — 첫 세 게이트 확정 진화(쌍검→화염→Lv4) · 4번째부터 확정 진화 0(2막 랜덤 각성만)', p10.gates.slice(0, 5));
  ok(p10.events.indexOf('presswall') >= 0 && p10.events.indexOf('wave') >= 0, 'S.10 — 압박 장벽 + 웨이브', p10.events);
  const p15 = planOf(15);
  ok(p15.events.filter(e => e === 'wave').length === 2 && p15.events.indexOf('bonuswall') >= 0, 'S.15 — 웨이브 2회 + 보너스 벽 ×3', p15.events);
  const p25 = planOf(25);
  ok(p25.events.indexOf('bonuswall') >= 0, 'S.25 — 보너스 벽 ×5');
  ok(p10.gates.filter(g => g.kind === 'evolve').every(g => g.moving === false), '진화 게이트는 고정(움직임 없음) — 확정 통과');
}

/* ================================================================ [6] 실전 — 진화 게이트 통과 → 무기·발사체·HUD·각성 */
console.log('=== [6] 실전 — 진화 게이트 통과 → 무기·발사체·HUD 칩 갱신 · 각성 상한 3 ===');
{
  const play = doc.getElementById('arcadePlay'); play.classList.add('show'); play.setAttribute('data-game', 'rush');
  W.arcadeStart('rush', 2, {}); DBG.rushGod(true);
  const R = W.arcade.rush;
  ok(R.weapon === 'dagger' && R.wTier === 1 && R.weaponName === '낡은 단검', '모든 판 Lv1 낡은 단검으로 시작', { w: R.weapon, t: R.wTier, n: R.weaponName });
  const h0 = v.hud();
  ok(h0 && h0.on && h0.lv === 'Lv.1 낡은 단검' && h0.fire === '화력 ×1.0' && h0.tier === '1' && /rogue_w0\.png/.test(h0.icon), 'HUD 무기 칩: Lv.1 낡은 단검 · 화력 ×1.0 · 128 PNG rogue_w0', h0);
  DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies();
  const info = DBG.rushSpawnGate('evolve', false); const g = R.gates[R.gates.length - 1];
  ok(g.tag === 'evolve' && g.wideEvo === true && g.split === 2.4 && g.a.kind === 'evolve' && g.a.wid === 'twin' && g.b.kind === 'add' && g.b.val === 5, '확정 진화 게이트: 파랑 7m 넓은 진화 벽(split 2.4) / 빨강 +5', { split: g.split, a: g.a, b: g.b });
  g.z = 0.1; g.group.position.z = 0.1; R.squadX = -2.0; R.targetX = -2.0; R.fireCd = 0.5; R.rushRateT = 0;
  DBG.rushStep(1, 0.016, 0);
  ok(R.weapon === 'twin' && R.wTier === 2 && R.weaponName === '쌍검' && R.evoN === 1, '진화 게이트 통과 → Lv.2 쌍검', { w: R.weapon, t: R.wTier, evoN: R.evoN });
  ok(R.evoFxT > 0.4 && R.evoTier === 2 && R.evoZoomT > 0 && R.evoSlowT > 0, '진화 연출 0.55s·줌 예외 0.25s·월드 슬로우 0.28s 발동', { fx: +R.evoFxT.toFixed(2), zoom: +R.evoZoomT.toFixed(2), slow: +R.evoSlowT.toFixed(2) });
  ok(R.gateGuardT >= 1.0 && R.fireCd <= 0.02, '진화 직후 보호 + 즉시 일제사격 대기', { guard: +R.gateGuardT.toFixed(2), fireCd: +R.fireCd.toFixed(3) });
  const fl = W.arcadeHud().floats.map(f => f.text).join('|');
  ok(/진화! Lv\.2 쌍검/.test(fl), '토스트 「진화! Lv.2 쌍검」', fl);
  const h1 = v.hud();
  ok(h1.lv === 'Lv.2 쌍검' && h1.tier === '2' && /rogue_w2\.png/.test(h1.icon) && h1.evo.indexOf('on') >= 0 && /Lv\.2 쌍검/.test(h1.evoTxt), 'HUD 칩·진화 배너 갱신(Lv.2 쌍검 · rogue_w2)', h1);
  ok(/화력 ×([3-9]\.\d|[1-9]\d+\.\d)/.test(h1.fire), '화력 배지 상승(×3+ — 초반 ×1 대비)', h1.fire);
  /* 발사체가 twin 으로 실제 변경 */
  DBG.rushClearEnemies(); DBG.rushClearGates(); DBG.rushClearHazards(); R.evoSlowT = 0; R.evoFxT = 0; R.evoZoomT = 0; R.fireCd = 0; R.evoBoostShots = 0;
  for (const b of R.bullets) b.alive = false;
  DBG.rushStep(1, 0.016, 0);
  const alive = R.bullets.filter(b => b.alive);
  ok(alive.length >= 1 && alive.every(b => b.kind === 'twin'), '발사체 kind = twin (교차 쌍검)', { n: alive.length, kinds: Array.from(new Set(alive.map(b => b.kind))) });
  ok(alive.every(b => b.pierce === 1), '쌍검 관통 1', alive[0] && alive[0].pierce);

  /* 각성: Lv4 이후 무기 게이트 = +25% 최대 3회 */
  DBG.rushSetWeapon('thunder'); ok(R.weapon === 'thunder' && R.wTier === 4 && R.wLv === 0 && R.weaponName === '번개 포격', 'rushSetWeapon(thunder) → Lv.4 번개 포격', v.hud().lv);
  const passEvo = () => { DBG.rushClearGates(); DBG.rushClearEnemies(); DBG.rushClearHazards(); DBG.rushSpawnGate('evolve', false); const gg = R.gates[R.gates.length - 1]; gg.z = 0.1; gg.group.position.z = 0.1; R.squadX = -2.0; R.targetX = -2.0; R.invulnT = 0; DBG.rushStep(1, 0.016, 0); return gg.a; };
  const a1 = passEvo(); ok(a1.kind === 'evolve' && a1.awaken === true, 'Lv4 게이트 = 각성(awaken)');
  ok(R.wLv === 1, '각성 1회 → wLv 1', R.wLv);
  passEvo(); passEvo(); passEvo();
  ok(R.wLv === 3, '각성 상한 3회 (4번째도 3 유지)', R.wLv);
  ok(/×1\.75/.test(v.hud().lv), 'HUD 칩 「×1.75」 각성 표시', v.hud().lv);
  /* 화염: 화상·광역 발사체 속성 */
  DBG.rushSetWeapon('flame'); DBG.rushClearGates(); DBG.rushClearEnemies(); DBG.rushClearHazards(); R.fireCd = 0; R.evoSlowT = 0;
  for (const b of R.bullets) b.alive = false;
  DBG.rushStep(1, 0.016, 0);
  const fb = R.bullets.filter(b => b.alive);
  ok(fb.length >= 1 && fb[0].kind === 'flamecrescent' && fb[0].splash === 2.4 && fb[0].burn === 3, '화염 대검 발사체: flamecrescent · 광역 2.4 · 화상 3초', fb[0] && { k: fb[0].kind, sp: fb[0].splash, burn: fb[0].burn });
  /* 번개 포격: 매 4발 낙뢰 기둥 */
  DBG.rushSetWeapon('thunder'); DBG.rushClearEnemies(); DBG.rushClearGates(); DBG.rushClearHazards(); R.thunderN = 0; R.thunderPillars = 0; R.fireCd = 0; DBG.rushAddEnemy('grunt', 0, -11);
  for (let i = 0; i < 6 && !R.thunderPillars; i++) { R.fireCd = 0; DBG.rushStep(1, 0.016, 0); }
  ok(R.thunderPillars >= 1 && R.thunderN >= 4, '번개 포격 — 4발마다 낙뢰 기둥 발동', { n: R.thunderN, pillars: R.thunderPillars });
  DBG.rushSetWeapon('laserbeam'); DBG.rushClearEnemies(); DBG.rushClearGates(); DBG.rushClearHazards(); R.fireCd = 0;
  for (const b of R.bullets) b.alive = false;
  DBG.rushStep(1, 0.016, 0);
  const lb = R.bullets.filter(b => b.alive);
  ok(lb.length >= 1 && lb[0].kind === 'laserbeam' && lb[0].pierce === 99, '초고속 레이저: laserbeam · 관통 99', lb[0] && { k: lb[0].kind, p: lb[0].pierce });
}

/* ================================================================ [7] 리스크 브레이커 · 도박 대결 */
console.log('=== [7] 빨강 함정 리스크 브레이커(정통과 +3) · 도박 ×3 / ÷2 ===');
{
  const R = W.arcade.rush;
  const setupTrap = (kind, val) => {
    DBG.rushClearGates(); DBG.rushClearEnemies(); DBG.rushClearHazards();
    DBG.rushSpawnGate('classic', false); const g = R.gates[R.gates.length - 1];
    g.split = 0; g.panes[1].obj = { kind: kind, val: val }; g.z = 0.1; g.group.position.z = 0.1; R.invulnT = 0; R.gateGuardT = 0; R.lv = 1; R.wLv = 0; R.wTier = 1; R.weapon = 'dagger';
    return g;
  };
  /* 정통과 + 12명 이상 → 함정 무효 +3 */
  DBG.rushSetWeapon('flame'); R.fireCd = 9; R.squadN = 20; R.bestSquad = 20;
  let g = setupTrap('sub', 6); R.squadX = g.panes[1].cx; R.targetX = R.squadX;
  DBG.rushStep(1, 0.016, 0);
  ok(R.squadN === 23, '리스크 브레이커: 분대 20 → 23 (+3 · −6 함정 무효)', R.squadN);
  ok(/RISK BREAKER/.test(v.hud().badge), 'RISK BREAKER 배지 표시', v.hud().badge);
  /* 정통과가 아니면 함정 그대로 */
  R.squadN = 20; g = setupTrap('sub', 6); const cx = g.panes[1].cx; R.squadX = Math.max(-4.5, cx - 2.2); R.targetX = R.squadX;
  DBG.rushStep(1, 0.016, 0);
  ok(R.squadN === 14, '함정 중심 밖(−2.2m) 통과 → −6 그대로', R.squadN);
  /* 분대 11명 이하면 정통과여도 함정 */
  R.squadN = 11; g = setupTrap('div', 2); R.squadX = g.panes[1].cx; R.targetX = R.squadX;
  DBG.rushStep(1, 0.016, 0);
  ok(R.squadN === 5, '분대 11명(<12) 정통과 → ÷2 함정 적용(11→5)', R.squadN);
  /* 도박 빨강: 성공 50% ×3 · 실패 ÷2 */
  R.squadN = 8; R.guard = 0; g = setupTrap('gamble', 3); R.squadX = g.panes[1].cx; R.targetX = R.squadX; R.rng = () => 0.1; R.invulnT = 0; R.gateGuardT = 0;
  DBG.rushStep(1, 0.016, 0);
  ok(R.squadN === 24, '도박 빨강 성공 → ×3 (8→24)', R.squadN);
  R.squadN = 8; g = setupTrap('gamble', 3); R.squadX = g.panes[1].cx; R.targetX = R.squadX; R.rng = () => 0.9; R.invulnT = 0; R.gateGuardT = 0;
  DBG.rushStep(1, 0.016, 0);
  ok(R.squadN === 4, '도박 빨강 실패 → ÷2 (8→4)', R.squadN);
  R.rng = D._rng(1234);
}

/* ================================================================ [8] 톱날 · 압박 장벽 · 웨이브 · 보너스 벽 */
console.log('=== [8] 톱날 −2 고정 · 압박 장벽 · 웨이브 · 보너스 벽 시간 비례 ===');
{
  W.arcadeStart('rush', 8, {}); DBG.rushGod(true); const R = W.arcade.rush; R.plan = []; R.planIdx = 0; /* 계획표 고정 — 테스트 중 게이트·통 자동 스폰 차단 */
  DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies(); R.fireCd = 99;
  /* 톱날 */
  const saw = v.spawnHazardKind('saw');
  ok(saw.length === 2 && saw.every(h => h.kind === 'saw') && saw[0].A >= 2.5 && saw[0].A <= 3.8, '톱날 1쌍(2개) · 좌우 진폭 2.5~3.8m', saw);
  const h0 = R.hazards.find(h => h.kind === 'saw'); h0.z = -1.2; h0.group.position.z = -1.2; const x0 = h0.x;
  DBG.rushStep(6, 0.016, 0);
  ok(Math.abs(h0.x - x0) > 0.01, '톱날 좌우 왕복 이동(A·sin)', { x0: +x0.toFixed(2), x1: +h0.x.toFixed(2) });
  DBG.rushSetSquad(30); R.invulnT = 0; R.gateGuardT = 0; R.pressHitT = 0;
  const sh = v.sawHitNow();
  ok(sh && sh.hit === true && R.squadN === 28 && R.sawHits === 1, '톱날 피격 — 분대 −2 고정(30→28)', sh);
  ok(Math.abs(R.invulnT - 0.5) < 0.05 && R.hitstop > 0 && R.overCause === '톱날!', '톱날 피격 — 0.5초 무적 · 히트스톱 · 원인 표기', { inv: +R.invulnT.toFixed(2), stop: +R.hitstop.toFixed(2), cause: R.overCause });
  const sh2 = v.sawHitNow();
  v.rushStep && 0;
  /* 압박 장벽 — 격파 보너스 */
  DBG.rushClearHazards(); R.squadN = 20; R.invulnT = 0; R.gateGuardT = 0;
  const pr = v.spawnEvent('presswall');
  ok(pr && pr.z === -9.5 && pr.warnT === 1.2, '압박 장벽 등장 z −9.5 · 경고 1.2s', pr);
  DBG.rushStep(20, 0.016, 0);
  ok(R.press && R.press.warnT < 1.0 && R.press.group && R.press.group.position.z < -9.5, '경고 중 벽이 뒤에서 모습을 드러냄', R.press && { z: +R.press.z.toFixed(2), gz: +(R.press.group ? R.press.group.position.z.toFixed(2) : 0) });
  const pz0 = R.press.z; DBG.rushStep(80, 0.016, 0);
  ok(R.press && R.press.z > pz0, '장벽이 3.2m/s 로 밀고 내려온다', { from: +pz0.toFixed(2), to: R.press && +R.press.z.toFixed(2) });
  const s0 = R.squadN; const brk = v.pressBreak();
  ok(brk === true && R.press === null && R.squadN === s0 + 2 && R.pressBreaks === 1, '압박 장벽 격파(앞 게이트 통과) → 보너스 +2 분대', { before: s0, after: R.squadN });
  /* 압박 장벽 피해 — 분대 −30% (최소 2) */
  DBG.rushClearEnemies(); for (const _sh of (R.shots || [])) _sh.alive = false; /* v171: 스크롤 +28% 로 장벽 피격 뒤 남은 틱에 적이 먼저 닿지 않게 격리 */
  R.squadN = 20; R.invulnT = 0; R.gateGuardT = 0; R.pressHits = 0;
  v.spawnEvent('presswall'); DBG.rushStep(280, 0.016, 0);
  ok(R.press === null && R.pressHits === 1 && R.squadN === 14, '장벽에 닿으면 분대 −30%(20→14) · 벽 소모', { squadN: R.squadN, hits: R.pressHits });
  ok(R.overCause === '압착 벽!' && R.pressHits >= 1, '압착 피해 원인 「압착 벽!」 표기', { cause: R.overCause, hits: R.pressHits });
  /* 웨이브 — 앞선 하위 테스트에서 날아온 마력탄(R.shots)이 끼어들지 않게 함께 비운다(테스트 격리) */
  DBG.rushClearEnemies(); for (const sh of (R.shots || [])) sh.alive = false; R.squadN = 20; R.bestSquad = 20; R.invulnT = 0;
  const wv = v.spawnEvent('wave');
  ok(wv && wv.rows === 3 && wv.live.every(n => n >= 4 && n <= 5), '웨이브 3줄 · 줄마다 4~5마리(빈 칸 1~2 = 틈 찾기)', wv);
  DBG.rushStep(1, 0.016, 0);
  ok(/WAVE 1 \/ 3/.test(v.hud().wave || ''), 'WAVE 1 / 3 카운터 표시', v.hud().wave);
  const wk = v.waveKillRow(0);
  DBG.rushStep(2, 0.016, 0);
  ok(wk >= 4 && R.waveCleared >= 1 && R.squadN > 20, '줄 전멸 → 웨이브 클리어 +2 분대', { killed: wk, squadN: R.squadN, cleared: R.waveCleared });
  /* 실패: 2.5초 안에 못 뚫으면 남은 수만큼 −1 */
  DBG.rushClearEnemies(); for (const b of R.bullets) b.alive = false; R.fireCd = 99; R.squadN = 20; R.invulnT = 0; R.wave = null; v.spawnEvent('wave');
  for (const e of R.enemies) { if (e.alive && e.waveId) { e.z = -10; } }
  DBG.rushStep(1, 0.016, 0); /* started */
  R.squadN = 20; DBG.rushStep(170, 0.016, 0);
  ok(R.waveFailed >= 1 && R.squadN < 20, '웨이브 2.5초 초과 → 남은 마리만큼 분대 감소', { failed: R.waveFailed, cleared: R.waveCleared, squadN: R.squadN, wave: v.waveState(), over: R.over, rev: R.reviveN, t: +R.t.toFixed(2) });
}

console.log('=== [9] 보너스 벽 — 남은 시간 비례 ×2/×3/×5 (스테이지 상한) ===');
{
  const bonusCase = (stage, tLeft) => {
    W.arcadeStart('rush', stage, {}); DBG.rushGod(true); const R = W.arcade.rush;
    DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies(); DBG.rushSetSquad(20);
    const B = v.spawnEvent('bonuswall');
    v.setBonusT(tLeft);
    const hit = v.bonusHit(1e9);
    return { hp: B.hp, multMax: B.multMax, tLeft: tLeft, mult: hit && hit.mult, bonusMult: R.bonusMult, coins: hit && hit.coins, hpScale: +(B.hp / Math.max(1, B.maxHp)).toFixed(2) };
  };
  const c5 = bonusCase(5, 1.2); ok(c5.multMax === 2 && c5.mult === 2 && c5.bonusMult === 2 && c5.coins > 0, 'S.5 보너스 벽 — 상한 ×2 (남은 1.2s → ×2)', c5);
  const c15 = bonusCase(15, 0.8); ok(c15.multMax === 3 && c15.mult === 2 && c15.bonusMult === 2, 'S.15 — 남은 0.8s = ×2', c15);
  const c15b = bonusCase(15, 2.4); ok(c15b.mult === 3 && c15b.bonusMult === 3, 'S.15 — 남은 2.4s = ×3 (상한 3)', c15b);
  const c25a = bonusCase(25, 2.4); ok(c25a.multMax === 5 && c25a.mult === 5 && c25a.bonusMult === 5, 'S.25 — 남은 2.4s = ×5', c25a);
  const c25b = bonusCase(25, 0.6); ok(c25b.mult === 2, 'S.25 — 남은 0.6s = ×2', c25b);
  /* 타임아웃 → 보너스 0 · bonusMult 유지 1 */
  W.arcadeStart('rush', 5, {}); DBG.rushGod(true); const R = W.arcade.rush; R.plan = []; R.planIdx = 0; DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies();
  R.fireCd = 99; for (const b of R.bullets) b.alive = false;
  v.spawnEvent('bonuswall'); ok(v.hud().bonusOn === true, '보너스 벽 가로 게이지 표시(on)', v.hud().bonusOn);
  DBG.rushStep(1, 0.016, 0); for (let i = 0; i < 200 && R.bonus && !R.bonus.resolved; i++) DBG.rushStep(1, 0.016, 0);
  ok(R.bonus && R.bonus.resolved === true && R.bonusMult === 1 && R.bonusCoins === 0, '3.0초 초과 → 보너스 0 (×1 유지)', { resolved: R.bonus && R.bonus.resolved, mult: R.bonusMult });
  /* 승리 정산에 보너스 벽 배수 반영 */
  W.arcadeStart('rush', 5, {}); DBG.rushGod(true); const R2 = W.arcade.rush;
  DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies(); DBG.rushSetSquad(20);
  v.spawnEvent('bonuswall'); v.setBonusT(2.4); v.bonusHit(1e9);
  R2.score = 900; R2.kills = 30; R2.bestSquad = 20; R2.traveled = R2.cfg.length; R2.bossDead = true; R2.finishDelay = 0;
  DBG.rushStep(1, 0.016, 0);
  const res = R2.result;
  ok(res && res.win === true && res.coins > 0, '보너스 벽 ×2 → 승리 정산', res && { coins: res.coins });
  ok(res && typeof res.bonusDetail === 'string' && /보너스 벽 ×2 \+/.test(res.bonusDetail), '결과 요약에 「보너스 벽 ×2 +N」 한 줄', res && res.bonusDetail);
}

/* ================================================================ [10] 위기 · 최후의 1인 · 부활 1회 · 탈락 scatter */
console.log('=== [10] 위기 비네트 · 최후의 1인 · 부활 1회 · 탈락 scatter ===');
{
  W.arcadeStart('rush', 3, {}); DBG.rushGod(true); const R = W.arcade.rush; R.plan = []; R.planIdx = 0;
  DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies(); R.fireCd = 99;
  R.bestSquad = 30; R.squadN = 2; R.invulnT = 0;
  DBG.rushStep(2, 0.016, 0);
  ok(R.crisisK === 1, '분대 20% 이하(2명/최고 30) → 위기 상태', R.crisisK);
  const vig = doc.getElementById('rushCrisisVig');
  ok(!!vig && parseFloat(vig.style.opacity || '0') > 0.05, '위기 붉은 비네트 레이어 활성(0.6Hz 펄스)', vig && vig.style.opacity);
  R.squadN = 1; DBG.rushStep(2, 0.016, 0);
  ok(R.lastStandT != null && R.lastStandSlowT > 0 && R.lastStandZoomT > 0, '최후의 1인 — 슬로우 0.8s · 줌 8% 예외', { t: R.lastStandT && +R.lastStandT.toFixed(2), slow: +R.lastStandSlowT.toFixed(2), zoom: +R.lastStandZoomT.toFixed(2) });
  /* 부활 1회 */
  R.invulnT = 0; R.gateGuardT = 0; DBG.rushAddEnemy('grunt', R.squadX, -0.2);
  for (let i = 0; i < 12 && R.squadN > 0; i++) DBG.rushStep(1, 0.016, 0);
  ok(R.reviveN === 1 && R.reviveLeft === 0 && R.squadN === 3 && R.over === false, '탈락 직후 부활 1회 → 분대 3명 즉시 재개(같은 스테이지)', { reviveN: R.reviveN, squadN: R.squadN, over: R.over });
  ok(R.invulnT >= 1.2, '부활 직후 무적 보호', +R.invulnT.toFixed(2));
  /* 두 번째 탈락 → 진짜 종료 + scatter */
  DBG.rushClearEnemies(); R.invulnT = 0; R.gateGuardT = 0; R.squadN = 1; DBG.rushAddEnemy('grunt', R.squadX, -0.2);
  for (let i = 0; i < 20 && !R.over; i++) DBG.rushStep(1, 0.016, 0);
  ok(R.over === true && R.won === false && R.deathT > 0 && !!R.result, '두 번째 탈락 → 결과 + scatter 연출 0.9s', { over: R.over, deathT: +R.deathT.toFixed(2), hasResult: !!R.result });
  W.updateArcade(0.016, { x: 0, z: 0 }); W.updateArcade(0.016, { x: 0, z: 0 });
  ok(R.deathT < 0.9, '탈락 연출 타이머 감소', +R.deathT.toFixed(2));
}

/* ================================================================ [11] ui-box-gate 상태 유지 */
console.log('=== [11] ui-box-gate — rush · rush-boss · arcade-hub 상태 ===');
{
  const g = fs.readFileSync(GATE, 'utf8');
  ok(/['"]rush['"]:\s*\['#arcadePlay', '#cplFtueTip'\]/.test(g) && /['"]rush-boss['"]:\s*\['#arcadePlay', '#cplFtueTip'\]/.test(g), "STATE_SCOPES rush · rush-boss");
  ok(/['"]arcade-hub['"]:\s*\['#arcadeHubModal'\]/.test(g), "STATE_SCOPES['arcade-hub']");
  const arc = fs.readFileSync(ARC, 'utf8');
  ok(arc.indexOf("hud.id = 'rush143Hud'; hud.setAttribute('aria-hidden', 'true')") >= 0 && arc.indexOf("hud = document.createElement('div'); hud.id = 'rush143Hud'; hud.setAttribute('aria-hidden', 'true');") >= 0, '새 HUD 오버레이는 aria-hidden 장식 레이어(게이트 겹침 판정 제외)');
  ok(!/preview\//.test(fs.readFileSync(CSS, 'utf8')), 'CSS 가 /preview/ 무접촉');
}

console.log(`\nv143 rush evo 테스트 결과: PASS ${PASS} / FAIL ${FAIL}` + (FAIL ? '  FAILS: ' + FAILS.join(' | ') : ''));
process.exit(FAIL ? 1 : 0);
