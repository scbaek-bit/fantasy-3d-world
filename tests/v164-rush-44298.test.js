/* 🛠️ v164 병렬 3 — 실기기 「팡팡 러시!」 44298 정화 회귀 테스트
   실행: node tests/v164-rush-44298.test.js  (jsdom + lib/three.min.js + @napi-rs/canvas · 실제 js/petland-arcade.js · petland-v96-boss.js · petland-v152-lastwar.js 로드)
   검증:
     [1] 문법 · 파일 · SAVE 불변 · CSS 런타임 주입(index.html 링크 수 불변)
     [2] 원통 영웅·거대 칼 제거 — buildHero3D / buildRescue3D 가 원시 도형 대신 실제 3D 클래스 영웅 + 3D GLB 대검(v164.makeAlly)
     [3] 잡몹 HP 바·이름표 억제 — 러시 한정(보스 바만) · 소스/런타임
     [4] +30 ×3 토스트 ↔ #rushWpnChip 세로 간격 ≥ 10px (safe+160 = 칩 아래끝 safe+148 + 12) · 보스/웨이브 계층 보존
     [5] S.1 밸런스 — ×2 게이트·무기 진화 통 없음 · 66% 분대 ≤ 16 · 화력 < 15 · Lv ≤ 9 · 2막 이후 계약(v160 ×게이트) 보존
     [6] 크기 일관 — 분대 최소 크기 고정(×1.85) · 구출 영웅은 리더 계열 스케일(×1.16) · v135 상수 불변
     [7] 낡은 단검 탄환 절제 — 인스턴스 폭 0.36× · 길이 0.86× · 헤일로 0.55× */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const ARC = P('js/petland-arcade.js');
const LW = P('js/petland-v152-lastwar.js');
const BOSS = P('js/petland-v96-boss.js');
const V164CSS = P('style-v164-rush-44298.css');
const HTML = fs.readFileSync(P('index.html'), 'utf8');
const ARC_SRC = fs.readFileSync(ARC, 'utf8');
const LW_SRC = fs.readFileSync(LW, 'utf8');
const BOSS_SRC = fs.readFileSync(BOSS, 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function makeEnv(seed, opt) {
  opt = opt || {};
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<div id="arcadePlay"></div><div id="arcadeResult"></div><div id="arcadeFloatLayer"></div>' +
    '<div id="svPrepModal"><div id="svPrepBody"></div></div><div id="svShopModal"><div id="svShopBody"></div></div>' +
    '<div id="arcadeHubModal"><div id="arcadeBody"></div></div><div id="arcadePause"></div></body></html>',
    { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  win.HTMLCanvasElement.prototype.getContext = function (type) {
    if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
    if (this.__nc.width !== (this.width || 1) || this.__nc.height !== (this.height || 1)) { this.__nc.width = this.width || 1; this.__nc.height = this.height || 1; }
    try { return this.__nc.getContext(type === '2d' ? '2d' : type); } catch (e) { return null; }
  };
  win.eval(fs.readFileSync(P('lib/three.min.js'), 'utf8'));
  const THREE = win.THREE;
  win.eval(fs.readFileSync(P('js/petland-data.js'), 'utf8'));
  const D = win.CPL; D.W = D.W || {}; D.UI = D.UI || { ICON: {} };
  const W = D.W; W.quality = 'high'; W.dprCap = 2;
  W.renderer = { setPixelRatio() {}, getPixelRatio() { return 1; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
  W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
  W.monMeta = (src) => ({ ko: src });
  const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
  W.monClone = () => {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xaa3322 })); g.add(mesh);
    return { model: g, mixer: { stopAllAction() {}, update() {} }, mats: [mesh.material], acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct(), idle: mkAct() } };
  };
  W.makeClassHero = () => ({ group: new THREE.Group(), play() {}, update() {}, attack() {}, cur: null, _layer: null });
  W.makePet = () => ({ group: new THREE.Group(), play() {}, update() {}, setState() {}, cur: null });
  W.cloneGltf = () => null;
  W.createFX = () => ({ burst() {}, ring() {}, update() {}, lure() {} });
  W.vfxTex = () => null; W.portrait = () => ''; W.svSak = () => {};
  D.Sakuga = { play() {}, stopAll() {}, hit() {}, remove() {}, effect: [], palForHex() { return 'x'; }, palForClass() { return 'x'; } };
  D.V96 = { mountCanvas() {}, banner() {}, confetti() {}, sfx() {}, haptic() {}, end() { return {}; }, api: {} };
  D.FX = { boom() {} }; D.UI.floatTextWorld = () => {};
  win.eval(fs.readFileSync(ARC, 'utf8'));
  D.HERO_CLASSES = D.HERO_CLASSES || {};
  Object.keys(W.SV_STARTERS || {}).forEach(k => { D.HERO_CLASSES[k] = D.HERO_CLASSES[k] || { color: '#ffd45e' }; });
  win.eval(fs.readFileSync(P('js/petland-arcade-ui.js'), 'utf8'));
  W.onArcadeEnd = function (game, res) { try { if (D.UI.arcade && D.UI.arcade.showResult) D.UI.arcade.showResult(res, game); } catch (e) {} };
  if (opt.withBoss) win.eval(fs.readFileSync(BOSS, 'utf8')); /* index.html 순서: arcade-ui → v96-boss → v163 → v152-lastwar */
  win.eval(fs.readFileSync(P('js/petland-v163-chest-rush-themes.js'), 'utf8'));
  win.eval(fs.readFileSync(LW, 'utf8'));
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, doc: win.document, D, W, THREE, DBG: W.arcadeDebug, LW: win.LastWar, advance(ms) { _vnow += ms; } };
}
function fnSrc(src, name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) return '';
  const j = src.indexOf('\nfunction ', i + 10);
  const k = src.indexOf('\n/* =', i + 10);
  let e = src.length;
  if (j > 0) e = Math.min(e, j); if (k > 0) e = Math.min(e, k);
  return src.slice(i, e);
}
/* S.1 자동 조종 시뮬 — 좋은 문(파랑)으로 이동하며 66% 까지 실제 updateRush */
function simRush66(env) {
  const { W, DBG, D } = env; D.game.coins = 0; D.game.treats = 0;
  W.arcadeStart('rush', 1, {}); DBG.rushGod(true);
  const R = W.arcade.rush; R.god = true;
  const marks = {}; let steps = 0;
  for (; steps < 4000; steps++) {
    if (R.over) break;
    const p = R.traveled / R.cfg.length;
    for (const mk of [0.25, 0.46, 0.66]) if (!marks[mk] && p >= mk) marks[mk] = { squad: R.squadN, lv: R.lv, H: +DBG.v160.firepower(R).toFixed(1), weapon: R.weapon };
    if (p >= 0.66) break;
    let tx = null, bd = 1e9;
    for (const g of (R.gates || [])) { if (g.z == null || g.passed || g.z > 0.4 || !g.panes || !g.panes[0]) continue; const d = Math.abs(g.z); if (d < bd) { bd = d; const a = g.panes[0].obj || {}; const goodA = ['add', 'mul', 'evolve', 'weapon', 'grow'].indexOf(a.kind) >= 0; tx = goodA ? g.x1 : g.x2; } }
    if (tx != null) { R.targetX = tx; R.squadX += (tx - R.squadX) * 0.4; }
    DBG.rushStep(1, 0.05, 0);
  }
  return { R, marks, steps, final: { squad: R.squadN, lv: R.lv, H: +DBG.v160.firepower(R).toFixed(1), weapon: R.weapon, over: R.over, prog: +(R.traveled / R.cfg.length).toFixed(2) } };
}

/* ================================================================ [1] 문법 · 파일 · 계약 */
section('=== [1] 문법 · 파일 · SAVE 불변 · CSS 런타임 주입 ===');
{
  let syn = true, msg = '';
  for (const f of ['js/petland-arcade.js', 'js/petland-v152-lastwar.js', 'js/petland-v96-boss.js', 'tests/v164-rush-44298.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; msg += f + ': ' + String(e.stderr || e).slice(0, 160) + ' | '; }
  }
  ok(syn, 'node --check — arcade · v152-lastwar · v96-boss · 테스트', msg);
  ok(fs.existsSync(V164CSS), 'style-v164-rush-44298.css 존재');
  const css = fs.readFileSync(V164CSS, 'utf8');
  ok((css.match(/\{/g) || []).length === (css.match(/\}/g) || []).length, 'CSS 중괄호 균형', [(css.match(/\{/g) || []).length, (css.match(/\}/g) || []).length]);
  ok(!/style-v164-rush-44298\.css/.test(HTML), 'index.html 에 CSS <link> 미추가(런타임 주입 → 기존 링크 수 불변)');
  ok(/style-v164-rush-44298\.css\?v=167/.test(LW_SRC) && /lw164Style/.test(LW_SRC), 'v152-lastwar.injectCss 가 style-v164-rush-44298.css 를 런타임 주입');
  const env0 = makeEnv(100);
  ok(env0.D.SAVE_KEY === 'cube-pet-land-v24-save' && env0.D.SAVE_VERSION === 24 && !/D\.SAVE_KEY\s*=|D\.SAVE_VERSION\s*=/.test(ARC_SRC + LW_SRC + BOSS_SRC), 'SAVE_KEY · SAVE_VERSION 불변(cube-pet-land-v24-save · 24)', [env0.D.SAVE_KEY, env0.D.SAVE_VERSION]);
}

/* ================================================================ [2] 원통 영웅·거대 칼 제거 */
section('=== [2] 원통 영웅·거대 칼 제거 — 실제 3D 클래스 영웅 + 3D GLB 대검 ===');
{
  const bh = fnSrc(LW_SRC, 'buildHero3D');
  ok(bh.length > 100 && !/CylinderGeometry|ConeGeometry|BoxGeometry|SphereGeometry/.test(bh), 'buildHero3D 소스 — 원시 도형(Cylinder/Cone/Box/Sphere) 0', bh.length);
  ok(/v164/.test(bh) && /makeAlly/.test(bh) && /'LW_HERO'/.test(bh), 'buildHero3D — arcade v164.makeAlly 로 실제 클래스 영웅 생성 · group.name LW_HERO 계약 유지');
  ok(/1\.16/.test(bh) && /height:\s*1\.55/.test(bh), '구출 영웅 — 리더와 같은 키 계열(1.55m × 1.16 = 약 1.80m)');
  const br = fnSrc(LW_SRC, 'buildRescue3D');
  ok(br.length > 100 && !/ConeGeometry/.test(br) && !/SphereGeometry/.test(br) && !/new T\.Mesh\(new T\.CylinderGeometry\(0\.24/.test(br), 'buildRescue3D 감금 영웅 — 원통+원뿔 도형 0');
  ok(/makeAlly/.test(br) && /weapon:\s*false/.test(br) && /LW_CAGED/.test(br), '감금 영웅 — makeAlly(무기 없음 · LW_CAGED) 실제 3D 클래스 영웅');
  ok(/RUSH_V164_ALLY_SCALE\s*=\s*1\.16/.test(ARC_SRC) && /function rushMakeAllyHero/.test(ARC_SRC), 'arcade — rushMakeAllyHero + RUSH_V164_ALLY_SCALE 1.16');
  ok(/rushAttachWeapon\(hero,\s*opt\.weapon \|\| 'flame'\)/.test(ARC_SRC) && /Sword_Big|flame:\s*\{[^}]*Sword_Big\.glb/.test(ARC_SRC), '구출 영웅 무기 — 3D GLB 대검(화염 대검 = medieval_weapons_pack/Sword_Big.glb) 부착');
  ok(/disposeHero3D/.test(LW_SRC) && /disposeRescue3D/.test(LW_SRC) && /function disposeHero3D/.test(LW_SRC), '정리 — disposeHero3D · disposeRescue3D(공유 GLB 지오메트리 disposeObj 오염 0)');
  /* 런타임 — 감금 → 구출 → LW_HERO(실제 makeAlly 경유) */
  const env = makeEnv(7);
  const { W, DBG, D, LW, THREE } = env;
  W.arcadeStart('rush', 1, {}); DBG.rushGod(true);
  const R = W.arcade.rush;
  DBG.rushStep(1, 0.05, 0);
  const rc0 = LW.debug.spawnRescue(-7.0);
  ok(!!rc0 && !!R.scene.getObjectByName('LW_CAGED'), 'HELP! 우리 — 감금 영웅 LW_CAGED 실제 모델로 등장', rc0);
  const r1 = LW.debug.hitRescue(99999999);
  for (let i = 0; i < 20; i++) { DBG.rushStep(2, 0.05, 0); try { LW.debug.tick(0.05); } catch (e) {} }
  const heroG = R.scene.getObjectByName('LW_HERO');
  ok(r1 && r1.done === true && !!heroG, '구출 완료 — LW_HERO 등장(구 원통 영웅 대체)', r1);
  ok(!!heroG && Math.abs(heroG.scale.x - 1.16) < 1e-6 && heroG.children.length >= 1, 'LW_HERO 스케일 = 리더 계열 ×1.16(갑자기 커지거나 작아지지 않는다)', heroG && +heroG.scale.x.toFixed(3));
  const cached = R.scene.getObjectByName('LW_CAGED');
  ok(!cached, '구출 후 감금 영웅(LW_CAGED) 정리 — 씬 잔류 0', !!cached);
  /* 원시 대검(0.26×2.9 박스) 색/치수 잔재 0 — LW_HERO 안에 2.9m급 박스 검 없음 */
  let giant = 0; if (heroG) heroG.traverse(o => { if (o.isMesh && o.geometry && o.geometry.parameters && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.height >= 2.8) giant++; });
  ok(giant === 0, '거대 흰 칼(2.9m BoxGeometry) 0', giant);
  /* 영웅이 분대를 따라오며 실제로 업데이트된다 */
  R.squadX = 1.2; LW.debug.tick(0.016);
  const hp = heroG ? heroG.position : null;
  ok(!!hp && Math.abs(hp.x - 2.75) < 0.05 && Math.abs(hp.z - 0.55) < 0.05, '구출 영웅 추격 — 분대 +1.55m 옆(z 0.55)', hp ? [+hp.x.toFixed(2), +hp.z.toFixed(2)] : null);
}

/* ================================================================ [3] 잡몹 HP 바·이름표 억제 */
section('=== [3] 잡몹 HP 바·이름표 억제 — 보스 바 1개만 ===');
{
  const i0 = BOSS_SRC.indexOf("gid === 'rush'");
  const i1 = BOSS_SRC.indexOf("gid === 'dungeon'", i0 + 10);
  const rushBranch = BOSS_SRC.slice(i0, i1 > i0 ? i1 : i0 + 3000).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  ok(rushBranch.length > 100 && !/pushBar\(out,\s*pos,\s*e\.hp/.test(rushBranch) && !/빅 디노|트라이벌/.test(rushBranch) && !/for \(const e of R\.enemies\)/.test(rushBranch), 'petland-v96-boss 러시 분기 — 적(e) HP 바·이름표 pushBar 0 (빅 디노/트라이벌 라벨 제거)', rushBranch.length);
  ok(/pushBar\(out,\s*pos,\s*B\.hp,\s*B\.maxHp,\s*'boss'/.test(rushBranch), '보스 HP 바(pushBar boss)는 그대로 유지');
  ok(/for \(const e of R\.enemies\)/.test(BOSS_SRC), '서바이벌 등 다른 모드 분기 보존(무접촉)');
  /* 런타임 — 러시에서 적 다수를 띄워도 HP 바 DOM 0개 */
  const env = makeEnv(11, { withBoss: true });
  const { W, DBG, doc, D } = env;
  W.arcadeStart('rush', 1, {}); DBG.rushGod(true);
  DBG.rushAddEnemy('grunt', -2, -16); DBG.rushAddEnemy('grunt', 0, -18); DBG.rushAddEnemy('scout', 2, -14); DBG.rushAddEnemy('brute', 1.5, -20);
  for (let i = 0; i < 8; i++) W.updateArcade(0.05, { x: 0, z: 0 });
  const vis = Array.from(doc.querySelectorAll('#v96HpBars .v96-hpbar')).filter(e => e.style.display !== 'none');
  ok(vis.length === 0, '런타임 — 러시 적 4마리(중형 포함) 위 HP 바·이름표 0개', vis.length);
  ok(W.arcade.active === 'rush' && W.updateArcade.__v163crtOuter === true, 'v96-boss·v163 래퍼 뒤에서도 러시 활성 정상', W.arcade.active);
}

/* ================================================================ [4] +30 ×3 토스트 간격 */
section('=== [4] +30 ×3 토스트 ↔ 무기 칩 간격 12px (≥10) · 보스/웨이브 계층 보존 ===');
{
  const css = fs.readFileSync(V164CSS, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  const baseSel = 'html:not(.is-landscape) body #arcadePlay#arcadePlay.v59[data-game="rush"] #arcadeFloatLayer#arcadeFloatLayer';
  ok(css.indexOf(baseSel + ' { top: calc(env(safe-area-inset-top, 0px) + 160px) !important; }') >= 0, 'CSS — 일반 토스트 top = safe + 160px (칩 아래끝 safe+148 + 12px)', baseSel);
  /* 칩 아래끝 계산: v105 --hud-r1 = top+6+10 · v135-box-padding 러시 --hud-r2 = r1+84 · 칩 높이 48 */
  const hud105 = fs.readFileSync(P('style-v105-hud.css'), 'utf8');
  const box135 = fs.readFileSync(P('style-v135-box-padding.css'), 'utf8');
  const evo143 = fs.readFileSync(P('style-v143-rush-evo.css'), 'utf8');
  const mTop = /--hud-top-gap:\s*(\d+)px/.exec(hud105);
  const mR1 = /--hud-r1:\s*calc\(var\(--v59-top\) \+ (\d+)px \+ var\(--hud-top-gap\)\)/.exec(hud105);
  const mR2 = /--hud-r2:\s*calc\(var\(--hud-r1\) \+ (\d+)px\)/.exec(box135);
  const mChipH = /#rushWpnChip \{[\s\S]*?height:\s*(\d+)px/.exec(evo143);
  ok(!!mTop && !!mR1 && !!mR2 && !!mChipH, '칩 좌표 토큰 파싱 — --hud-top-gap · --hud-r1 · 러시 --hud-r2 · 칩 높이', [mTop && mTop[1], mR1 && mR1[1], mR2 && mR2[1], mChipH && mChipH[1]]);
  const r2Off = (+mR1[1]) + (+mTop[1]) + (+mR2[1]);           /* safe 기준 칩 top = 16 + 84 = 100 */
  const chipBottom = r2Off + (+mChipH[1]);                    /* 148 */
  const toastTop = +(/(\+ )(\d+)px\) !important; \}/.exec(css.match(/html:not\(\.is-landscape\) body #arcadePlay#arcadePlay\.v59\[data-game="rush"\] #arcadeFloatLayer#arcadeFloatLayer \{[^}]*\}/)[0])[2]);
  ok(r2Off === 100 && chipBottom === 148 && toastTop === 160 && (toastTop - chipBottom) === 12 && (toastTop - chipBottom) >= 10, '칩 아래끝 safe+148 ↔ 토스트 safe+160 → 간격 12px(≥10 · 구 0~3px)', { r2Off, chipBottom, toastTop, gap: toastTop - chipBottom });
  /* 구 v142 토스트 규칙(safe+148)은 v164 파일이 더 높은 명시도·뒤 순서로 덮는다(같은 4-ID + 클래스 1개 추가) */
  const old142 = fs.readFileSync(P('style-v142-sv-rush-clean.css'), 'utf8');
  ok(/html body #arcadePlay#arcadePlay\.v59\[data-game="rush"\] #arcadeFloatLayer#arcadeFloatLayer \{[\s\S]*?\+ 148px/.test(old142), '구 v142 규칙(safe+148 = 칩과 맞닿음) 확인 — 회귀 원인', true);
  ok(/html:not\(\.is-landscape\) body:has\(#arcadePlay #lwBossBar\.on\) #arcadePlay#arcadePlay\.v59\[data-game="rush"\] #arcadeFloatLayer#arcadeFloatLayer \{ top: calc\(var\(--hud-r2, 100px\) \+ 130px\) !important; \}/.test(css), '보스전 계층 보존 — 토스트 r2+130');
  ok(/html:not\(\.is-landscape\) body:has\(#arcadePlay #rushWaveBadge\.on\):not\(:has\(#arcadePlay #lwBossBar\.on\)\) #arcadePlay#arcadePlay\.v59\[data-game="rush"\] #arcadeFloatLayer#arcadeFloatLayer \{ top: calc\(var\(--hud-r2, 100px\) \+ 90px\) !important; \}/.test(css), '웨이브 계층 보존 — 토스트 r2+90');
}

/* ================================================================ [5] S.1 밸런스 */
section('=== [5] S.1 밸런스 — ×2·무기 진화 통 없음 · 66% 분대 ≤16 · 화력 <15 · Lv ≤9 ===');
{
  const env = makeEnv(7);
  const { W, DBG, D } = env;
  W.arcadeStart('rush', 1, {}); DBG.rushGod(true);
  const R = W.arcade.rush; R.plan = []; R.planIdx = 0;
  const v164 = DBG.v164;
  ok(v164.s1(1) === true && v164.s1(2) === false && v164.s1GateAdd === 2 && v164.s1LvEvery === 2, '상수 — S.1 만 완만 곡선(추가 +2 · Lv 2게이트마다 +1)');
  /* duel(파랑 vs 빨강) 40회 — S.1 파랑은 항상 +2 (×2 없음) */
  R.rng = D._rng(4242);
  let s1Mul = 0, s1Add = 0, s1Bad = 0;
  for (let i = 0; i < 40; i++) { const o = v164.gateObjsV164('duel', 5, 1); if (o.a.kind === 'mul') s1Mul++; if (o.a.kind === 'add' && o.a.val === 2) s1Add++; if (!(o.b.kind === 'sub' || o.b.kind === 'div')) s1Bad++; }
  ok(s1Mul === 0 && s1Add === 40 && s1Bad === 0, 'S.1 duel — 파랑은 항상 +2(40/40) · ×2 0 · 빨강 함정 유지', { s1Mul, s1Add, s1Bad });
  const ch0 = v164.gateObjsV164('choice', 0, 1);
  ok(ch0.a.kind === 'add' && ch0.a.val === 2 && ch0.b.kind === 'add' && ch0.b.val === 3, 'S.1 첫 choice — +2 vs +3 (×2 없음)', ch0);
  const gw1 = v164.gateObjsV164('grow', 1, 1), gw5 = v164.gateObjsV164('grow', 1, 5);
  ok(gw1.a.kind === 'grow' && gw1.a.val === 2 && gw1.a.gain === 3 && gw5.a.val === 5, 'S.1 성장 게이트 — +2/+3(성장) · S.5 는 기존 값(5) 유지', [gw1.a.val, gw1.a.gain, gw5.a.val]);
  /* 2막(2스테이지+) 계약 보존 — ×게이트 여전히 나온다 */
  R.rng = D._rng(99);
  let mul2 = 0; for (let i = 0; i < 60; i++) { const o = v164.gateObjsV164('duel', 5, 2); if (o.a.kind === 'mul') mul2++; }
  ok(mul2 >= 8, 'S.2 duel — ×2 게이트 계약 보존(v160 ×게이트 희소화 유지)', mul2);
  /* S.1 오크통 보상 — 무기 진화(weapon) 0 · 분대 ≤2 · 강화 ≤1 */
  DBG.rushClearHazards(); R.rng = D._rng(31337);
  let oakRews = [];
  for (let k = 0; k < 6; k++) { DBG.rushSpawnHazard('barrel'); oakRews = oakRews.concat(R.hazards.filter(h => h.kind === 'oak' && h.reward).map(h => h.reward)); DBG.rushClearHazards(); }
  ok(oakRews.length >= 6 && oakRews.every(rw => rw.kind !== 'weapon' && !(rw.kind === 'squad' && rw.val > 2) && !(rw.kind === 'pet' && rw.val > 1)), 'S.1 오크통 보상 — weapon 0 · 분대 ≤2 · 강화 ≤1', oakRews.slice(0, 8));
  ok(/_s1 \? \{ kind: 'pet', val: 1 \} : \{ kind: 'weapon', val: 1 \}/.test(ARC_SRC) && /_s1 \? 2 : 3/.test(ARC_SRC), '소스 — S.1 오크통 보상 완만화 계약');
  /* 실전 시뮬 seed 7 — 66% 시점 */
  const sim = simRush66(makeEnv(7));
  const f = sim.final, m = sim.marks;
  ok(f.prog >= 0.66 && !f.over, 'S.1 66% 도달(탈락 0)', f);
  ok(f.squad >= 5 && f.squad <= 16, 'S.1 66% 분대 ≤ 16 (구 17~44 폭주 → 완만)', f.squad);
  ok(f.lv <= 9, 'S.1 66% 화력 Lv ≤ 9 (구 11~13)', f.lv);
  ok(f.H < 15, 'S.1 66% 화력 지수 < 15 (구 21~63+ · 44298 실기기 ×62.7)', f.H);
  ok(f.weapon === 'dagger', 'S.1 무기 = Lv.1 낡은 단검 유지(무기 진화 통 0)', f.weapon);
  ok(m['0.25'] && m['0.46'] && m['0.46'].squad >= m['0.25'].squad && f.squad >= m['0.46'].squad, '분대 곡선 25% → 46% → 66% 단조 증가', [m['0.25'] && m['0.25'].squad, m['0.46'] && m['0.46'].squad, f.squad]);
}

/* ================================================================ [6] 크기 일관 */
section('=== [6] 크기 일관 — 분대 최소 크기 고정(×1.85) · v135 상수 불변 ===');
{
  const env = makeEnv(7);
  const { W, DBG } = env;
  W.arcadeStart('rush', 1, {}); DBG.rushGod(true);
  const R = W.arcade.rush; R.plan = []; DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies();
  DBG.rushSetSquad(4); DBG.rushStep(2, 0.05, 0);
  const q = (R.squadPool || []).find(p => p.pet && p.pet.group && p.pet.group.visible);
  const sx = q ? q.pet.group.scale.x : 0;
  ok(DBG.v135.visScale === 0.51 && DBG.v135.leaderScale === 1.11, 'v135 상수 불변 — 분대 0.51 · 리더 1.11');
  ok(DBG.v164.squadScaleK === 1.85 && /RUSH_SQUAD_VIS_SCALE \* RUSH_V164_SQUAD_SCALE_K \* pop/.test(ARC_SRC), 'v164 — 분대 3D 스케일 ×1.85 적용(0.51 × 1.85 = 0.94)');
  ok(sx >= 0.51 * 1.85 * 0.99 && sx <= 1.105 * 0.51 * 1.85 * 1.02, '런타임 분대원 스케일 ≈ 0.94 (구 0.51 → 0.8~1.0m 키)', +sx.toFixed(3));
  ok(Math.abs(R.leader.group.scale.x - 1.11) < 1e-6, '리더 스케일 1.11 유지 — 분대(0.94)와 1.2× 이내 균형', +R.leader.group.scale.x.toFixed(3));
}

/* ================================================================ [7] 단검 탄환 절제 */
section('=== [7] 낡은 단검 탄환 절제 — 폭 0.36× · 길이 0.86× · 헤일로 0.55× ===');
{
  const env = makeEnv(7);
  const { W, DBG, THREE } = env;
  W.arcadeStart('rush', 1, {}); DBG.rushGod(true);
  const R = W.arcade.rush; R.plan = []; DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies();
  const ds = DBG.v164.daggerSlim;
  ok(ds.x === 0.36 && ds.y === 0.36 && ds.z === 0.86 && ds.haloK === 0.55, '상수 — 단검 탄 폭 0.36 · 길이 0.86 · 헤일로 0.55');
  ok(DBG.v144.kindModes.dagger.mode === 'inst' && DBG.v144.visualOf({ kind: 'dagger' }) === null, 'v160 계약 유지 — 낡은 단검 = 발광 3D 단검 인스턴스 레이어');
  DBG.rushSetSquad(3); DBG.rushSetWeapon('dagger'); R.lv = 1; R.wLv = 0; R.odT = 0; R.rushRateT = 0; R.fireCd = 0; R._bulVisThin = 1;
  DBG.rushStep(1, 0.016, 0);
  const lay = R.bulletLayers.dagger;
  ok(lay && lay.core.count >= 1 && lay.rim.count === lay.core.count && lay.tail.count === lay.core.count, '단검 탄 레이어 활성(코어/림/테일) — 판정·데미지 100% 유지', lay && lay.core.count);
  const m = new THREE.Matrix4(); lay.core.getMatrixAt(0, m); const e = m.elements;
  const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
  const bsk = 1 + Math.min(0.08, Math.max(0, (R.lv || 1) - 1) * 0.004);
  ok(Math.abs(sx - bsk * 0.36) < 0.03 && Math.abs(sy - bsk * 0.36) < 0.03 && sz <= bsk * 0.86 + 0.02, '런타임 단검 탄 인스턴스 — 폭 0.36× (구 1.0× 거대 검) · 길이 0.86×', { sx: +sx.toFixed(3), sy: +sy.toFixed(3), sz: +sz.toFixed(3), bsk: +bsk.toFixed(3) });
  /* 지오메트리 자체는 v160 계약(3D 단검 1.2m+) 유지 */
  const pos = lay.core.geometry.attributes.position; let z0 = 1e9, z1 = -1e9; for (let i = 0; i < pos.count; i++) { const z = pos.getZ(i); if (z < z0) z0 = z; if (z > z1) z1 = z; }
  ok(pos.count >= 100 && (z1 - z0) > 1.2, '단검 지오메트리 계약 유지 — 3D 단검(정점 100+ · 길이 1.2m+)', { verts: pos.count, len: +(z1 - z0).toFixed(2) });
  /* 헤일로 축소 */
  let haloMin = 9; if (R.bulletHalo && R.bulletHalo.count >= 1) { R.bulletHalo.getMatrixAt(0, m); const e2 = m.elements; haloMin = Math.hypot(e2[0], e2[1], e2[2]); }
  ok(haloMin < 1.0, '탄 헤일로 축소 — 1.3×0.55≈0.72 (구 1.3)', +haloMin.toFixed(2));
}

console.log('\n============================================================');
console.log(`  v164 RUSH 44298 TEST — PASS ${PASS} · FAIL ${FAIL}`);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  -', f)); }
console.log('============================================================');
process.exit(FAIL ? 1 : 0);
