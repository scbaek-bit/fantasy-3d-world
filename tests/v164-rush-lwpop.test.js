/* 🛠️ v164 병렬 2 — 「팡팡 러시!」 HELP!/WARLORD 알림(.lw-pop) 단일 순차 FIFO 큐 + 보스 바 아래 비겹침
   실행: node tests/v164-rush-lwpop.test.js  (Node 전용 · jsdom + lib/three.min.js + @napi-rs/canvas)
   검증:
     [1] 문법 · 파일 · SAVE 불변
     [2] CSS 계약(style-v163-rush-themes.css ④ v164 병렬 2)
         · .lw-pop 은 활성(.on) 1개만 표시(대기 노드는 display:none)
         · 보스전(#lwBossBar.on) 세로 top = r2+136(HP 라벨 아래 10px) · 토스트 있으면 r2+166 · 가로 top = safe+116 · right 48 · lwPopUpTopR
         · v164 병렬 1 계약(#rushBoss 숨김 · NEW BEST 하단 · #lwBossBar r2+56 · #rushWpnChip 158×48) 불변
     [3] 런타임 — 94% 점프(HELP! + WARLORD 등장! 같은 틱 동시 트리거):
         · 활성(.on) .lw-pop 정확히 1개(HELP!) · WARLORD 는 대기(display:none) · #lwBossBar.on 공존
         · 짧은 표시(기본 1500ms) 후 다음 1개(WARLORD)로 순차 전환 · 큐 소진 후 DOM 0
     [4] FIFO 순서(HELP 감금 → WARLORD → HELP 구출) · 새 런 시작 시 큐 초기화(잔류 타이머 0)
   */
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
const TEST = P('tests/v164-rush-lwpop.test.js');
const HTML = fs.readFileSync(P('index.html'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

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
  for (const f of ['js/petland-arcade-ui.js', 'js/petland-arcade.js', 'js/petland-v152-lastwar.js', 'js/petland-v163-chest-rush-themes.js', 'tests/v164-rush-lwpop.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; msg += f + ': ' + String(e.stderr || e).slice(0, 160) + ' | '; }
  }
  ok(syn, 'node --check — arcade-ui · arcade · lastwar · v163 모듈 · v164 lwpop 테스트', msg);
  ok(fs.existsSync(RUSH_CSS) && fs.existsSync(TEST), '파일 존재 — style-v163-rush-themes.css · tests/v164-rush-lwpop.test.js');
  const r = fs.readFileSync(RUSH_CSS, 'utf8');
  const bal = (s) => (s.match(/\{/g) || []).length === (s.match(/\}/g) || []).length;
  ok(bal(r), 'style-v163-rush-themes.css 중괄호 균형', [(r.match(/\{/g) || []).length, (r.match(/\}/g) || []).length]);
  const env0 = makeEnv(1);
  ok(env0.D.SAVE_KEY === 'cube-pet-land-v24-save' && env0.D.SAVE_VERSION === 24 && !/D\.SAVE_KEY\s*=|D\.SAVE_VERSION\s*=/.test(fs.readFileSync(ARCUI, 'utf8') + r), 'SAVE_KEY · SAVE_VERSION 불변(cube-pet-land-v24-save · 24)', [env0.D.SAVE_KEY, env0.D.SAVE_VERSION]);
  ok((HTML.match(/style-v163-audit-polish\.css\?v=168/g) || []).length === 1 && /style-v167-ui-f6f7\.css\?v=168">\n(?:<link rel="stylesheet" href="style-v168-worldhub-44425\.css\?v=168">\n)?<\/head>/.test(HTML), 'index.html 불변 — CSS 링크 추가 0(런타임 주입 CSS 에 v164 규칙 편입)');
  ok(env0.LW.POP_MS === 1500 && env0.LW.POP_QUEUE_MAX === 6 && typeof env0.LW.debug.popState === 'function', '공개 상수 — POP_MS 1500 · POP_QUEUE_MAX 6 · debug.popState()', [env0.LW.POP_MS, env0.LW.POP_QUEUE_MAX]);
}

/* ================================================================ [2] CSS 계약 */
section('=== [2] CSS 계약 — 단일 활성(.on) + 보스 바 아래 비겹침(세로·가로) + v164 병렬 1 계약 유지 ===');
{
  const flat = fs.readFileSync(RUSH_CSS, 'utf8').replace(/\s+/g, ' ');
  ok(/html body #arcadePlay #lwFx \.lw-pop \{ display: none; \}/.test(flat) && /html body #arcadePlay #lwFx \.lw-pop\.on \{ display: flex; \}/.test(flat),
    'CSS — .lw-pop 은 .on(활성)일 때만 flex 표시 · 대기 노드는 display:none(겹침 0px²)');
  ok(/@keyframes lwPopUpTop \{[\s\S]*?transform: translate\(-50%, 0\) scale\(1\)/.test(flat) && !/@keyframes lwPopUpTop[^@]*translate\(-50%, -?50%\)/.test(flat),
    'CSS — lwPopUpTop 은 top-edge 기준(위로만 흐름 · 아래로 내려오지 않음)');
  ok(/html body:has\(#arcadePlay #lwBossBar\.on\) #arcadePlay #lwFx \.lw-pop, html body #arcadePlay\.lw-boss-labels-off #lwFx \.lw-pop \{ top: calc\(var\(--hud-r2, 104px\) \+ 136px\) !important; transform: translate\(-50%, 0\); transform-origin: 50% 0; animation-name: lwPopUpTop; \}/.test(flat),
    'CSS — 보스전 세로: .lw-pop top = r2+136(보스 바 r2+56 + 높이 70 + 10px 여백 · top-edge) · lwPopUpTop');
  ok(/html body:has\(#arcadePlay #lwBossBar\.on\):has\(#arcadePlay #arcadeFloatLayer > span\) #arcadePlay #lwFx \.lw-pop,/.test(flat) && /top: calc\(var\(--hud-r2, 104px\) \+ 166px\) !important;/.test(flat),
    'CSS — 보스전 세로 + 상단 토스트(#arcadeFloatLayer span) 있으면 r2+166(토스트 r2+130..158 아래 8px)');
  const media = flat.slice(flat.indexOf('@media (orientation: landscape) and (max-height: 560px) {'));
  ok(/@keyframes lwPopUpTopR/.test(flat) && /top: calc\(var\(--safe, 8px\) \+ 116px\) !important; left: auto !important; right: 48px !important; transform: translate\(0, 0\); transform-origin: 100% 0; animation-name: lwPopUpTopR;/.test(media),
    'CSS — 보스전 가로: top = safe+116(HP 라벨 하단 safe+108 + 8px) · right 48(보스 바 정렬) · top-edge 오른쪽 고정 · lwPopUpTopR');
  ok(/@keyframes lwPopUpTopR \{ 0% \{ opacity: 0; transform: translate\(0, 6px\) scale\(\.62\); \}/.test(flat),
    'CSS — lwPopUpTopR 은 위로만 흐름(translate(0, ...))');
  /* v164 병렬 1 계약 보존 */
  ok(/html body:has\(#arcadePlay #lwBossBar\.on\) #arcadePlay\[data-game="rush"\] #rushBoss,/.test(flat) && /html body #arcadePlay #lwProg \.lw-newbest \{ top: auto !important; bottom: 0 !important; right: 60px !important; \}/.test(flat),
    'v164 병렬 1 유지 — #rushBoss 숨김 · .lw-newbest 하단 정렬');
  const v143 = fs.readFileSync(V143_CSS, 'utf8').replace(/\s+/g, ' ');
  ok(/html:not\(\.is-landscape\) body #arcadePlay\[data-game="rush"\]#arcadePlay #lwBossBar \{ top: calc\(var\(--hud-r2, 104px\) \+ 56px\) !important; \}/.test(v143) &&
     /#rushWpnChip \{ position: absolute; left: 60px; right: auto; top: var\(--hud-r2, calc\(env\(safe-area-inset-top, 0px\) \+ 104px\)\);[^}]*width: 158px; height: 48px;/.test(v143),
     'v164 병렬 1 유지 — #lwBossBar r2+56 · #rushWpnChip 좌 60 · 158×48');
  const lwcss = fs.readFileSync(LW_CSS, 'utf8');
  ok(lwcss.includes('#lwFx .lw-pop.punch b') && lwcss.includes('@keyframes lwPopPunch'), 'v162 계약 유지 — .lw-pop.punch b · lwPopPunch');
}

(async () => {
/* ================================================================ [3] 런타임 — 동시 트리거 → 1개만 활성 → 순차 전환 */
section('=== [3] 런타임 — HELP! + WARLORD 등장! 동시 트리거 → 활성 1개 → 순차 전환 ===');
{
  /* (a) 기본 표시 시간 1500ms — 400ms 시점에 아직 첫 팝(HELP!) 활성 · 다음(WARLORD) 대기 */
  const envA = makeEnv(171);
  envA.doc.getElementById('arcadePlay').classList.add('show');
  envA.W.arcadeStart('rush', 1, {});
  clearStage(envA); step(envA, 1, 0.016);
  const lenA = envA.W.arcade.rush.cfg.length;
  clearStage(envA);
  envA.DBG.rushSetTravel(lenA * 0.94);
  step(envA, 1, 0.016);
  const docA = envA.doc, fx = () => docA.getElementById('lwFx');
  const st0 = envA.LW.debug.popState();
  ok(st0.active && st0.activeText === 'HELP! 감금 영웅!' && st0.pending === 1 && st0.queued[0] === 'WARLORD 등장!',
    '94% 점프 동시 트리거 — FIFO 큐: 활성 HELP! 감금 영웅! · 대기 WARLORD 등장!', st0);
  const nodes0 = Array.from(docA.querySelectorAll('#lwFx .lw-pop'));
  const active0 = docA.querySelectorAll('#lwFx .lw-pop.on');
  ok(nodes0.length === 2 && active0.length === 1 && active0[0].querySelector('b').textContent === 'HELP! 감금 영웅!' && /warn/.test(active0[0].className),
    'DOM — .lw-pop 활성(.on) 정확히 1개(HELP! 감금 영웅!) · WARLORD 는 대기(숨김)', nodes0.map(n => n.className));
  ok(docA.getElementById('lwBossBar').classList.contains('on') && docA.getElementById('arcadePlay').classList.contains('lw-boss-labels-off'),
    '같은 틱에 보스전 UI 공존 — #lwBossBar.on · .lw-boss-labels-off(보스 바 아래에 팝이 놓이는 상태)');
  await sleep(420);
  const stMid = envA.LW.debug.popState();
  ok(stMid.activeText === 'HELP! 감금 영웅!' && stMid.pending === 1 && docA.querySelectorAll('#lwFx .lw-pop.on').length === 1,
    '420ms 시점(기본 1500ms 표시) — 첫 팝 유지 · 활성 1개(겹침 없음)', stMid);

  /* (b) 빠른 순차 전환 검증 — setPopMs(150) 후 새 런에서 HELP 감금 → WARLORD → HELP 구출 FIFO */
  const env = makeEnv(172);
  const { doc, W, DBG } = env;
  doc.getElementById('arcadePlay').classList.add('show');
  W.arcadeStart('rush', 1, {});
  clearStage(env); step(env, 1, 0.016);
  env.LW.debug.setPopMs(150);
  clearStage(env);
  DBG.rushSetTravel(W.arcade.rush.cfg.length * 0.94);
  step(env, 1, 0.016);
  /* 세 번째 알림: 구출 성공 팝(HELP! 영웅 구출!!) 을 같은 시각 큐에 추가 */
  env.LW.debug.hitRescue(1e9);
  const stB0 = env.LW.debug.popState();
  ok(stB0.activeText === 'HELP! 감금 영웅!' && stB0.pending === 2 && stB0.queued[0] === 'WARLORD 등장!' && /HELP! 영웅 구출!!/.test(stB0.queued[1]),
    'FIFO 순서 — 활성 [HELP! 감금 영웅!] → 대기 [WARLORD 등장! , HELP! 영웅 구출!!]', stB0);
  ok(doc.querySelectorAll('#lwFx .lw-pop').length === 3 && doc.querySelectorAll('#lwFx .lw-pop.on').length === 1,
    'DOM — 노드 3개 중 활성(.on) 정확히 1개(나머지 대기 숨김)', doc.querySelectorAll('#lwFx .lw-pop.on').length);
  await sleep(240);
  const stB1 = env.LW.debug.popState();
  ok(stB1.activeText === 'WARLORD 등장!' && stB1.pending === 1 && doc.querySelectorAll('#lwFx .lw-pop.on').length === 1 && doc.querySelector('#lwFx .lw-pop.on').querySelector('b').textContent === 'WARLORD 등장!',
    '전환 1 — HELP! 감금 영웅! 종료 → WARLORD 등장! 만 활성(1개)', stB1);
  await sleep(240);
  const stB2 = env.LW.debug.popState();
  ok(stB2.activeText === 'HELP! 영웅 구출!!' && stB2.pending === 0 && doc.querySelectorAll('#lwFx .lw-pop.on').length === 1,
    '전환 2 — WARLORD 등장! 종료 → HELP! 영웅 구출!! 만 활성(1개)', stB2);
  await sleep(260);
  const stB3 = env.LW.debug.popState();
  ok(!stB3.active && stB3.pending === 0 && doc.querySelectorAll('#lwFx .lw-pop').length === 0,
    '큐 소진 — 활성 0 · DOM .lw-pop 0', [stB3, doc.querySelectorAll('#lwFx .lw-pop').length]);
}

/* ================================================================ [4] 큐 초기화 — 새 런 시작 시 잔류 타이머·노드 0 */
section('=== [4] 큐 초기화 — 새 런 시작(resetHudDom) 시 대기열·타이머·노드 정리 ===');
{
  const env = makeEnv(173);
  env.doc.getElementById('arcadePlay').classList.add('show');
  env.W.arcadeStart('rush', 1, {});
  clearStage(env); step(env, 1, 0.016);
  env.LW.debug.setPopMs(400);
  env.LW.debug.spawnRescue(); env.LW.debug.spawnBoss();
  const s1 = env.LW.debug.popState();
  ok(s1.active && s1.pending === 1 && env.doc.querySelectorAll('#lwFx .lw-pop').length === 2, '새 런 전 — 활성 1 · 대기 1 · 노드 2', s1);
  env.W.arcadeQuit();
  env.W.arcadeStart('rush', 1, {});
  clearStage(env); step(env, 1, 0.016);
  const s2 = env.LW.debug.popState();
  ok(!s2.active && s2.pending === 0 && env.doc.querySelectorAll('#lwFx .lw-pop').length === 0,
    'arcadeQuit → 새 런 시작 — 큐·타이머·노드 전부 초기화(이전 런 팝 잔류 0)', s2);
  await sleep(500);
  const s3 = env.LW.debug.popState();
  ok(!s3.active && s3.pending === 0 && env.doc.querySelectorAll('#lwFx .lw-pop').length === 0,
    '이전 런 타이머 만료 후에도 새 런 .lw-pop 0(유령 팝 없음)', s3);
}

console.log('\n============================================================');
console.log(`  v164 RUSH LWPOP TEST — PASS ${PASS} · FAIL ${FAIL}`);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  -', f)); }
console.log('============================================================');
process.exit(FAIL ? 1 : 0);
})().catch(e => { console.error('TEST ERROR', e && e.stack || e); process.exit(1); });
