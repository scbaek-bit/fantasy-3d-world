/* 🛠️ v164 병렬 1 — 「팡팡 러시!」 보스전 이중 HP 바 · 무기 칩 겹침 완치
   실행: node tests/v164-rush-bossbar.test.js  (Node 전용 · jsdom + lib/three.min.js + @napi-rs/canvas)
   검증:
     [1] 문법 · 파일 · SAVE 불변
     [2] CSS 계약(style-v163-rush-themes.css ③ v164)
         · 보스전(#lwBossBar.on · #lwProg 존재 · .lw-boss-labels-off) 동안 구 「보스 1페이즈 99/99」 바(#rushBoss) 숨김
         · NEW BEST! 배지 — 진행도 바 하단 기준 정렬(top auto · bottom 0 · right 60)
         · 기존 #rushWpnChip(좌 60 · r2 · 158×48) · #lwBossBar(r2+56) · ←(좌 12 · 32) 좌표 계약 유지 → 0px²
     [3] 런타임 — S.1 94% 점프(이중 보스 상태 재현): #lwBossBar.on 1개만 · #rushBoss.on 꺼짐 · 라벨 분리 토글
     [4] 폴백 — LAST WAR HUD(#lwProg · #lwBossBar)가 없는 환경에서는 구 #rushBoss 토글이 그대로 동작 */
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
const ARCUI = P('js/petland-arcade-ui.js');
const LW = P('js/petland-v152-lastwar.js');
const CRT = P('js/petland-v163-chest-rush-themes.js');
const RUSH_CSS = P('style-v163-rush-themes.css');
const LW_CSS = P('style-v152-lastwar.css');
const V143_CSS = P('style-v143-rush-evo.css');
const TEST = P('tests/v164-rush-bossbar.test.js');
const HTML = fs.readFileSync(P('index.html'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function makeEnv(seed, withRushDom) {
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<div id="arcadePlay" class="v59"><div id="arcadeFloatLayer"></div><div id="rushDamageFlash"></div>' +
    ((withRushDom !== false) ? '<div id="rushHud"><div class="rush-hint"></div>' +
      '<div id="rushHud"><span id="rushStage"></span><span id="rushSquad"></span><span id="rushKills"></span><span id="rushLv"></span><i id="rushProgressFill"></i>' +
      '<div id="rushBoss" class="rush-boss"><b>보스</b><span id="rushBossPhase" class="rb-phase">1페이즈</span><div class="bar"><i id="rushBossFill"></i></div><span id="rushBossTxt"></span></div>' +
      '</div></div>' : '') +
    '</div><div id="arcadeResult"></div>' +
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
    const g = new THREE.Group(); g.name = 'V164_BOSS_GLB';
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xaa3322 }));
    g.add(mesh);
    return { id: 'big/demon', model: g, mixer: { update() {}, stopAllAction() {} }, mats: [mesh.material], acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct(), idle: mkAct() }, group: g };
  };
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
  win.eval(fs.readFileSync(ARCUI, 'utf8'));
  W.onArcadeEnd = function (game, res) { try { if (D.UI.arcade && D.UI.arcade.showResult) D.UI.arcade.showResult(res, game); } catch (e) {} };
  /* 실제 index.html 로드 순서: v163 모듈 → lastwar */
  win.eval(fs.readFileSync(CRT, 'utf8'));
  win.eval(fs.readFileSync(LW, 'utf8'));
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, doc: win.document, D, W, DBG: W.arcadeDebug, LW: win.LastWar, advance(ms) { _vnow += ms; } };
}
function step(env, n, dt) { for (let i = 0; i < (n || 1); i++) env.W.updateArcade(dt || 0.03, { x: 0, z: 0 }); }
function clearStage(env) { env.DBG.rushClearGates(); env.DBG.rushClearHazards(); env.DBG.rushClearEnemies(); }

/* ================================================================ [1] 문법 · 파일 · SAVE 불변 */
section('=== [1] 문법 · 파일 · SAVE 불변 ===');
{
  let syn = true, msg = '';
  for (const f of ['js/petland-arcade-ui.js', 'js/petland-arcade.js', 'js/petland-v152-lastwar.js', 'js/petland-v163-chest-rush-themes.js', 'tests/v164-rush-bossbar.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; msg += f + ': ' + String(e.stderr || e).slice(0, 160) + ' | '; }
  }
  ok(syn, 'node --check — arcade-ui · arcade · lastwar · v163 모듈 · v164 테스트', msg);
  ok(fs.existsSync(RUSH_CSS) && fs.existsSync(TEST), '파일 존재 — style-v163-rush-themes.css · tests/v164-rush-bossbar.test.js');
  const r = fs.readFileSync(RUSH_CSS, 'utf8');
  const bal = (s) => (s.match(/\{/g) || []).length === (s.match(/\}/g) || []).length;
  ok(bal(r), 'style-v163-rush-themes.css 중괄호 균형', [(r.match(/\{/g) || []).length, (r.match(/\}/g) || []).length]);
  const env0 = makeEnv(1);
  ok(env0.D.SAVE_KEY === 'cube-pet-land-v24-save' && env0.D.SAVE_VERSION === 24 && !/D\.SAVE_KEY\s*=|D\.SAVE_VERSION\s*=/.test(fs.readFileSync(ARCUI, 'utf8') + r), 'SAVE_KEY · SAVE_VERSION 불변(cube-pet-land-v24-save · 24)', [env0.D.SAVE_KEY, env0.D.SAVE_VERSION]);
  ok((HTML.match(/style-v163-audit-polish\.css\?v=168/g) || []).length === 1 && /style-v167-ui-f6f7\.css\?v=168\">\n(?:<link rel="stylesheet" href="style-v168-worldhub-44425\.css\?v=168">\n)?<\/head>/.test(HTML), 'index.html 불변 — CSS 링크 추가 0(런타임 주입 CSS 에 v164 규칙 편입)');
}

/* ================================================================ [2] CSS 계약 */
section('=== [2] CSS 계약 — #rushBoss 숨김 + NEW BEST 하단 정렬 + 무기 칩 0px² 좌표 ===');
{
  const flat = fs.readFileSync(RUSH_CSS, 'utf8').replace(/\s+/g, ' ');
  ok(/html body:has\(#arcadePlay #lwBossBar\.on\) #arcadePlay\[data-game="rush"\] #rushBoss,/.test(flat) &&
     /html body:has\(#arcadePlay #lwProg\) #arcadePlay\[data-game="rush"\] #rushBoss,/.test(flat) &&
     /html body #arcadePlay\.lw-boss-labels-off #rushBoss \{ display: none !important; \}/.test(flat),
     'CSS — 보스전(#lwBossBar.on) · LAST WAR HUD(#lwProg) · .lw-boss-labels-off 세 경로 모두 #rushBoss display:none !important');
  ok(/html body #arcadePlay #lwProg \.lw-newbest \{ top: auto !important; bottom: 0 !important; right: 60px !important; \}/.test(flat),
     'CSS — .lw-newbest 우측 진행도 바 하단 정렬(top auto · bottom 0 · right 60) — v152 원본 규칙(right 60 · top 50%)은 테스트 계약대로 보존');
  const lw = fs.readFileSync(LW_CSS, 'utf8').replace(/\s+/g, ' ');
  ok(/#lwProg \.lw-newbest \{[\s\S]*?right: 60px; top: 50%;/.test(lw), 'v152-lastwar.css 원본 .lw-newbest 규칙 불변(기존 테스트 계약 보존)');
  /* 무기 칩 0px² 기하 계약 (390×844 실측 · 2027-01-01 Chromium):
     #rushWpnChip [60, r2, 158, 48] (r2=100) · .v59-back [12, 104, 32, 32] → 간격 16px · #lwBossBar [20, r2+56, 351, 70] → 간격 8px · #rushBoss 는 숨김 */
  const v143 = fs.readFileSync(V143_CSS, 'utf8').replace(/\s+/g, ' ');
  ok(/#rushWpnChip \{ position: absolute; left: 60px; right: auto; top: var\(--hud-r2, calc\(env\(safe-area-inset-top, 0px\) \+ 104px\)\);[\s\S]*?width: 158px; height: 48px;/.test(v143),
     '무기 칩 기하 불변 — 좌 60 · top --hud-r2 · 158×48 (← 좌 12 + 32 = 44 와 16px 간격 → 0px²)');
  ok(/html:not\(\.is-landscape\) body #arcadePlay\[data-game="rush"\]#arcadePlay #lwBossBar \{ top: calc\(var\(--hud-r2, 104px\) \+ 56px\) !important; \}/.test(v143) &&
     /html body:has\(#arcadePlay #lwBossBar\.on\) #arcadePlay\[data-game="rush"\] #arcadeFloatLayer \{ top: calc\(var\(--hud-r2, 104px\) \+ 130px\) !important; \}/.test(v143),
     'v143 세로 계층 불변 — #lwBossBar r2+56(칩 48 아래 8px 간격) · 보스전 토스트 r2+130');
  const v122 = fs.readFileSync(P('style-v122-polish.css'), 'utf8').replace(/\s+/g, ' ');
  ok(/html body #arcadePlay\[data-game="rush"\] #rushBoss \{ top: calc\(max\(14px, env\(safe-area-inset-top, 0px\)\) \+ 66px\) !important; left: 52px !important; right: 18px !important;/.test(v122),
     'v122 #rushBoss 위치 계약 확인(구 바 — v164 에서 LAST WAR HUD 활성 시 숨김)');
}

/* ================================================================ [3] 런타임 — 보스 HP 바 1개만 */
section('=== [3] 런타임 — S.1 94% 점프(이중 보스 상태) → #lwBossBar.on 1개만 · #rushBoss.on 꺼짐 ===');
{
  const env = makeEnv(164);
  const { doc, W, DBG, win } = env;
  const play = doc.getElementById('arcadePlay'); play.classList.add('show');
  W.arcadeStart('rush', 1, {}); clearStage(env);
  step(env, 2, 0.016);
  const AUI = env.D.UI.arcade;
  const rb = doc.getElementById('rushBoss'); const lw = doc.getElementById('lwBossBar');
  ok(!!rb && !!lw && !!doc.getElementById('lwProg'), 'DOM — #rushBoss · #lwBossBar · #lwProg 존재');
  AUI.renderRushHud(W.arcadeHud());
  ok(!rb.classList.contains('on') && !lw.classList.contains('on'), '보스전 전 — 두 보스 바 모두 off');

  /* 94% 점프: 구형 R.boss(보스 1페이즈 99/99)와 LAST WAR 보스가 동시에 존재하는 이중 보스 상태 재현 */
  DBG.rushSetTravel(W.arcade.rush.cfg.length * 0.94); clearStage(env);
  step(env, 1, 0.016);
  const R = W.arcade.rush;
  const lwState = env.LW.runState();
  ok(!!R.boss && !!lwState.boss && !lwState.boss.dead, '이중 보스 상태 재현 — R.boss(구형) + run.boss(LAST WAR) 동시 존재', { rBossHp: R.boss && R.boss.hp, lwHp: lwState.boss && lwState.boss.hp });
  AUI.renderRushHud(W.arcadeHud());
  ok(lw.classList.contains('on') && !rb.classList.contains('on'), '보스전 — 보스 HP 바 1개만: #lwBossBar.on ✓ · #rushBoss.on ✗(구 「보스 1페이즈 99/99」 중복 바 꺼짐)');
  ok(play.classList.contains('lw-boss-labels-off'), '보스전 — v163 라벨 분리 클래스(.lw-boss-labels-off) 유지');
  const onCount = [rb, lw].filter(e => e.classList.contains('on')).length;
  ok(onCount === 1, '보스전 — 켜진 보스 HP 바 정확히 1개', onCount);

  /* 보스 격파(LAST WAR) 후에도 구형 바가 뒤늦게 튀어나오지 않는다 (#lwProg 가 HUD 를 관리) */
  env.LW.debug.hitBoss(1e9); step(env, 2, 0.016); AUI.renderRushHud(W.arcadeHud());
  ok(!lw.classList.contains('on') && !doc.getElementById('rushBoss').classList.contains('on'), 'LAST WAR 보스 격파 후 — #lwBossBar off · 구 #rushBoss 도 on 되지 않음(단일 체계)');

  /* 일반전(보스 없음) — 두 바 모두 off */
  const env2 = makeEnv(165);
  env2.doc.getElementById('arcadePlay').classList.add('show');
  env2.W.arcadeStart('rush', 1, {}); clearStage(env2); step(env2, 2, 0.016);
  env2.D.UI.arcade.renderRushHud(env2.W.arcadeHud());
  ok(!env2.doc.getElementById('rushBoss').classList.contains('on') && !env2.doc.getElementById('lwBossBar').classList.contains('on'), '일반전 — #rushBoss · #lwBossBar 모두 off(무기 칩 겹침 대상 없음)');
}

/* ================================================================ [4] 폴백 — LAST WAR HUD 없는 환경 */
section('=== [4] 폴백 — #lwProg · #lwBossBar 가 없으면 구 #rushBoss 토글 유지 ===');
{
  const env = makeEnv(166);
  const { doc, W, DBG } = env;
  doc.getElementById('arcadePlay').classList.add('show');
  W.arcadeStart('rush', 1, {}); clearStage(env); step(env, 1, 0.03);
  /* LAST WAR HUD 가 없는 환경 시뮬레이션 */
  const lp = doc.getElementById('lwProg'); if (lp) lp.remove();
  const lb = doc.getElementById('lwBossBar'); if (lb) lb.remove();
  const R = W.arcade.rush;
  R.boss = { alive: true, hp: 50, maxHp: 99, phase: 2 };
  const hud = { rush: { squad: R.squadN, kills: R.kills, progress: 0.5, stage: R.stage, boss: { hp: 50, maxHp: 99, phase: 2 } } };
  env.D.UI.arcade.renderRushHud(hud);
  const rb = doc.getElementById('rushBoss');
  ok(rb.classList.contains('on') && rb.classList.contains('p2') && doc.getElementById('rushBossTxt').textContent === '50 / 99' && doc.getElementById('rushBossPhase').textContent === '2페이즈 · 격노',
     '폴백 — LAST WAR HUD 부재 시 구 #rushBoss(페이즈 · HP · 격노) 기존 동작 보존', { on: rb.classList.contains('on'), txt: doc.getElementById('rushBossTxt').textContent, ph: doc.getElementById('rushBossPhase').textContent });
}

console.log('\n============================================================');
console.log(`  v164 RUSH BOSSBAR TEST — PASS ${PASS} · FAIL ${FAIL}`);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  -', f)); }
console.log('============================================================');
process.exit(FAIL ? 1 : 0);
