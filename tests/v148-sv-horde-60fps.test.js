/* v148 병렬 5 — 몬스터 웨이브! 실기기 44012 4건 + 몹 수 유지 60fps·저사양 최적화 단위 테스트
   실행: node tests/v148-sv-horde-60fps.test.js   (Node 전용 · jsdom + lib/three.min.js + @napi-rs/canvas · Chromium/Playwright 0)
   검증:
     [1] node --check · SAVE_KEY/SAVE_VERSION 불변 · index.html style-v148 링크 위치(다른 링크 순서 보존)
     [2] style-v148-sv-horde.css 규칙 + 360/390px 상단 HUD 3분할 그리드 기하 모델(겹침 0px² · 수정 전 겹침 재현)
     [3] 자석 반경 — Lv.1 1.25m(기존 2.3m) · 레벨업 +0.075m/랩(상한 +1.05m → Lv.15 2.30m) · 패시브·상점 확장
     [4] 실제 updateSurvival — Lv.1 근접 1.25m만 흡입 · Lv.11 2.0m · 매의 눈 +0.75m/lv 반영
     [5] XP 젬 병합 — 근접(1.1m) 가치 합산 · 상한 84(저사양 54) · 코인 상한 36(저사양 24) · 골드 보존 · 0.22s 자동 병합
     [6] 적 HP 바 상한 — 보스+정예+최근 피격 최대 12(저사양 8) · 몹 수(enemyCap 58) 불변 · survival-hp 레이어 클래스
     [7] 저사양 판정 · svSak 게이팅 · DPR 하한 0.45 상수 */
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
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
const round1 = (v) => Math.round(v * 10) / 10;

/* ================================================================ [1] 정적 게이트 */
console.log('=== [1] node --check · SAVE_KEY/VERSION · index.html 링크 ===');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-arcade.js', 'js/petland-arcade-ui.js', 'js/petland-v96-boss.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok(okAll, 'node --check — arcade · arcade-ui · v96-boss 3파일', msg);
  const story = read('js/petland-v143-story.js');
  ok(story.indexOf("SAVE_KEY = 'cube-pet-land-v37-save'") >= 0 && story.indexOf('SAVE_VERSION = 37') >= 0, 'SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save / 37)');
  const html = read('index.html');
  const iPark = html.indexOf('style-v144-park.css?v=167'), iNew = html.indexOf('style-v148-sv-horde.css?v=167'), iCafe = html.indexOf('style-v144-cafe.css?v=167');
  ok(iNew > iPark && iNew < iCafe && iNew < html.indexOf('</head>'), 'index.html — style-v148-sv-horde.css 가 v144-park 뒤 · v144-cafe 앞', { iPark, iNew, iCafe });
  ok((html.match(/style-v148-sv-horde\.css/g) || []).length === 1, 'style-v148-sv-horde.css 링크 정확히 1회');
  const rest = [...html.slice(iCafe + 1).matchAll(/<link[^>]*href="([^"]+)"/g)].map(m => m[1]);
  ok((rest.length >= 3 && rest.length <= 9) && rest[0].startsWith('style-v145-loading.css') && rest[1].startsWith('style-v145-emblem-title.css') && rest[2].startsWith('style-v146-opening.css') && (rest.length === 3 || rest[3].startsWith('style-v148-title-returning.css')) && (rest.length < 5 || rest[4].startsWith('style-v151-dungeon.css')) && (rest.length < 6 || rest[5].startsWith('style-v161-layer-lock.css')) && (rest.length < 7 || rest[6].startsWith('style-v163-audit-polish.css')) && (rest.length < 8 || rest[7].startsWith('style-v167-ui-f6f7.css')) && (rest.length < 9 || rest[8].startsWith('style-v168-worldhub-44425.css')), 'v144-cafe 뒤 기존 링크 순서 보존(v145-loading → v145-emblem → v146-opening → [v148-title-returning] … → v167 → v168)', rest);
  ok(read('style-v148-sv-horde.css').indexOf('v148') >= 0 && fs.existsSync(P('style-v148-sv-horde.css')), 'style-v148-sv-horde.css 존재');
}

/* ================================================================ [2] CSS 규칙 + 360/390 기하 모델 */
console.log('=== [2] 상단 HUD 3분할 그리드 — 360px · 390px 겹침 0px² ===');
{
  const css = read('style-v148-sv-horde.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  ok(/#v59Hud#v59Hud\[data-game="survival"\]\.on \{ display: grid !important; grid-template-columns: auto minmax\(0, 1fr\) auto !important;/.test(css), '① #v59Hud[data-game="survival"].on — 1행 그리드 auto 1fr auto');
  ok(/\[data-game="survival"\] \.v59-lv \{ position: static !important; grid-column: 1 !important; grid-row: 1 !important;/.test(css), '① .v59-lv 1열 static');
  ok(/\[data-game="survival"\] \.v59-center \{ position: relative !important; grid-column: 2 !important; grid-row: 1 !important; justify-self: center !important;[\s\S]*?transform: none !important;/.test(css), '① .v59-center 2열(1fr) 중앙 · translateX 제거');
  ok(/\[data-game="survival"\] \.v59-chips \{ position: static !important; grid-column: 3 !important; grid-row: 1 !important; justify-self: end !important;/.test(css), '① .v59-chips 3열 끝 정렬');
  ok(/\[data-game="survival"\] \.v59-center b \{ font-size: clamp\(22px, 7\.2vw, 32px\) !important;/.test(css), '① 타이머 clamp(22px, 7.2vw, 32px)');
  ok(/\[data-game="survival"\] \.v59-center span \{ position: absolute !important; left: 50% !important; top: 100% !important;/.test(css), '① 부제(챕터·맵)는 알약 아래 절대 배치 — 알약 폭에 미가산');
  ok(/html body #arcadePlay#arcadePlay #svNotiLayer\.sv-noti-layer \{ z-index: 97 !important; \}/.test(css) && /#svBossWarn\.sv-boss-warn \{ z-index: 97 !important; \}/.test(css), '② 알림 뱃지·보스 경고 띠 z-index 97 (HP 바 95 위)');
  ok(/rgba\(10, 16, 24, \.92\) !important/.test(css) && /tone-chest \{ background: rgba\(20, 15, 6, \.94\) !important/.test(css), '② 뱃지 배경 불투명(0.92/0.94) — 뒤 HP 바 비침 차단');
  ok(/\.v96-hpbars\.survival-hp \{ z-index: 87 !important; \}/.test(css), '② survival-hp 레이어 z-index 87 (#arcadePlay 88 아래 · #scene 캔버스 위)');
  const zArc = read('style-arcade.css');
  ok(/#arcadePlay\{ position:fixed; inset:0; z-index:88;/.test(zArc) && /#arcadePlay\[data-game="survival"\] \{ background: transparent !important;/.test(read('style-v98-hub.css')), '② 근거 — #arcadePlay z-index 88 스태킹 컨텍스트 · 서바이벌은 배경 transparent 라 87 레이어가 캔버스 위에 보임');
  ok(/\.v96-hpbars\.survival-hp \.v96-hpbar\.mob \.hb-track \{ width: 26px !important; height: 5px !important;/.test(css), '③ 잡몹 HP 바 슬림 26×5 (기존 38×7)');

  /* 기하 모델 — 실기기 스샷 44012 실측 비율(945px=360css · 폰트 32px "01:44"≈100.5px → 3.14em, Lv.11 알약 70px, 처치 299 70px·골드 122 68px) */
  const clamp = (lo, v, hi) => Math.max(lo, Math.min(hi, v));
  const timerTextW = (fs) => 3.16 * fs;                      /* 5글리프 m:ss + 외곽선 여유 */
  const lvW = (txt) => 20 + 9.8 * txt.length;                /* 패딩 10×2 + 글리프(13.5px Jalnan) */
  const chipW = (val) => 20 + 26 + 3 + 7.2 * String(val).length; /* 패딩 20 + 라벨 2자 26 + gap 3 + 숫자 7.2/자 */
  function newRow(vw, kills, gold, lvTxt) {
    const fs = clamp(22, 0.072 * vw, 32);
    const L = lvW(lvTxt || 'Lv.11'), C = chipW(kills) + 3 + chipW(gold);
    const col = vw - 12 - 10 - 4 - 4 - L - C;                /* 좌우 패딩 12/10 · column-gap 4×2 */
    const pill = 16 + timerTextW(fs);                        /* 알약 좌우 패딩 8×2 + 숫자 */
    const spare = col - pill;
    return { fs: round1(fs), L: round1(L), C: round1(C), col: round1(col), pill: round1(pill), gapEach: round1(4 + Math.max(0, spare) / 2), overlapX: round1(Math.max(0, -spare)) };
  }
  function oldOverlap(vw, kills, gold) {
    /* 수정 전: .v59-center translateX(-50%) · 32px · 패딩 12×2 → 중앙 고정, 우측 칩과 직접 교차 */
    const oldPill = 24 + timerTextW(32), oldRight = vw / 2 + oldPill / 2;
    const oldChipsLeft = vw - 10 - (chipW(kills) + 4 + chipW(gold));
    const ox = oldRight - oldChipsLeft;
    return { ox: round1(ox), area: round1(Math.max(0, ox) * 42) };
  }
  for (const vw of [360, 390]) {
    for (const [k, g] of [[299, 122], [999, 999], [1234, 1234]]) {
      const r = newRow(vw, k, g, 'Lv.11');
      ok(r.overlapX === 0 && r.gapEach >= 6, `[${vw}px 처치 ${k}·골드 ${g}] 타이머 ↔ 칩 겹침 0px² · 실간격 ${r.gapEach}px`, r);
    }
    const o = oldOverlap(vw, 299, 122);
    ok(o.ox > 0 && o.area > 100, `[${vw}px] 수정 전 재현 — 타이머가 처치 299 알약을 ${o.ox}px 침범(${o.area}px²)`, o);
  }
  /* 부제(1챕터 · 속삭임 숲 = 10글리프 ≈ 95px)가 Lv·칩을 침범하지 않는다 */
  for (const vw of [360, 390]) {
    const r = newRow(vw, 1234, 1234, 'Lv.11');
    const subW = 95, subC = 12 + r.L + 4 + r.col / 2;
    const gL = round1(subC - subW / 2 - (12 + r.L)), gR = round1((vw - 10 - r.C) - (subC + subW / 2));
    ok(gL >= 4 && gR >= 4, `[${vw}px 부제] Lv 우측 ${gL}px · 칩 좌측 ${gR}px 여유 (겹침 0)`, { gL, gR });
  }
}

/* ================================================================ 공용 jsdom 환경 */
function makeEnv() {
  const dom = new JSDOM('<!doctype html><html><head></head><body>' +
    '<div id="arcadePlay"></div><div id="arcadeResult"></div><div id="arcadeFloatLayer"></div>' +
    '<div id="svPrepModal"><div id="svPrepBody"></div></div><div id="svShopModal"><div id="svShopBody"></div></div>' +
    '<div id="arcadeHubModal"></div><div id="arcadeBody"></div><div id="arcadePause"></div><div id="survivalHud"><div id="svBoss"></div></div></body></html>',
    { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
  const win = dom.window;
  win.HTMLCanvasElement.prototype.getContext = function (type) {
    if (!this.__nc) this.__nc = createCanvas(this.width || 1, this.height || 1);
    if (this.__nc.width !== (this.width || 1) || this.__nc.height !== (this.height || 1)) { this.__nc.width = this.width || 1; this.__nc.height = this.height || 1; }
    try { return this.__nc.getContext(type === '2d' ? '2d' : type); } catch (e) { return null; }
  };
  win.eval(read('lib/three.min.js'));
  const THREE = win.THREE;
  win.eval(read('js/petland-data.js'));
  const D = win.CPL; D.W = D.W || {}; D.UI = D.UI || { ICON: {} }; const W = D.W;
  W.quality = 'high'; W.dprCap = 2;
  W.renderer = { setPixelRatio() {}, getPixelRatio() { return 1; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
  W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
  W.monMeta = (src) => ({ ko: src });
  const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
  W.monClone = () => {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xffffff })); g.add(mesh);
    return { model: g, mixer: { stopAllAction() {}, update() {} }, mats: [mesh.material], acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct(), idle: mkAct() } };
  };
  W.makeClassHero = () => ({ group: new THREE.Group(), play() {}, update() {}, attack() {}, cur: null, _layer: null });
  W.makePet = () => ({ group: new THREE.Group(), play() {}, update() {}, setState() {}, cur: null });
  W.cloneGltf = () => null;
  W.createFX = () => ({ burst() {}, ring() {}, update() {}, lure() {} });
  W.vfxTex = () => null; W.portrait = () => ''; W.svSak = () => {};
  D.Sakuga = { play() { return { played: 1 }; }, stopAll() {}, hit() {}, remove() {}, effect: [], palForHex() { return 'x'; }, palForClass() { return 'x'; } };
  D.V96 = { mountCanvas() {}, banner() {}, confetti() {}, sfx() {}, haptic() {}, end() { return {}; }, api: {} };
  D.FX = { boom() {} }; D.UI.floatTextWorld = () => {};
  win.eval(read('js/petland-arcade.js'));
  D.HERO_CLASSES = D.HERO_CLASSES || {};
  Object.keys(W.SV_STARTERS || {}).forEach(k => { D.HERO_CLASSES[k] = D.HERO_CLASSES[k] || { color: '#ffd45e' }; });
  win.eval(read('js/petland-arcade-ui.js'));
  win.eval(read('js/petland-v96-boss.js'));
  W.arcadeStart('survival', 1, { mode: 'quick', cls: 'knight' });
  W.arcadeDebug.svGod(true);
  return { win, doc: win.document, D, W, THREE, DBG: W.arcadeDebug, S: W.arcade.sv };
}

/* ================================================================ [3] 자석 반경 공식 — v160(#68153) 뱀서 Attractorb 단계식 */
console.log('=== [3] 자석 반경 — 기본 1.0m · 자석 Lv.1→5 계단식(+20%p) · 레벨 보너스 없음 ===');
const env = makeEnv();
const { W, D, DBG, S } = env;
{
  const v = DBG.v148;
  ok(v.magnetBase === 1.0 && v.magnetStep === 0.20 && v.magnetLvMax === 5 && v.magnetHawkAdd === 0.15, '상수 — 기본 1.0m · 단계 +20%p · 최대 Lv.5 · 매의 눈 +0.15m/lv', { base: v.magnetBase, step: v.magnetStep, max: v.magnetLvMax, hawk: v.magnetHawkAdd });
  ok(v.magnetRAt({ lvl: 1 }) === 1.0 && v.magnetRAt({ lvl: 11 }) === 1.0 && v.magnetRAt({ lvl: 30 }) === 1.0, '미보유 기본 1.0m — 플레이어 레벨로 커지지 않는다 (Lv.1·11·30 동일)', [v.magnetRAt({ lvl: 1 }), v.magnetRAt({ lvl: 11 }), v.magnetRAt({ lvl: 30 })]);
  ok(Math.abs(v.magnetRAt({ magnet: 1 }) - 1.2) < 1e-9 && Math.abs(v.magnetRAt({ magnet: 2 }) - 1.4) < 1e-9 && Math.abs(v.magnetRAt({ magnet: 3 }) - 1.6) < 1e-9, '자석 Lv.1 1.2m · Lv.2 1.4m · Lv.3 1.6m (+20%p 계단식)', [v.magnetRAt({ magnet: 1 }), v.magnetRAt({ magnet: 2 }), v.magnetRAt({ magnet: 3 })]);
  ok(Math.abs(v.magnetRAt({ magnet: 4 }) - 1.8) < 1e-9 && Math.abs(v.magnetRAt({ magnet: 5 }) - 2.0) < 1e-9 && Math.abs(v.magnetRAt({ magnet: 6 }) - 2.0) < 1e-9, '자석 Lv.4 1.8m · Lv.5 2.0m · Lv.6 은 상한 2.0m', [v.magnetRAt({ magnet: 4 }), v.magnetRAt({ magnet: 5 }), v.magnetRAt({ magnet: 6 })]);
  ok(Math.abs(v.magnetRAt({ hawk: 2 }) - 1.3) < 1e-9, '매의 눈 Lv.2 +0.3m (1.0 → 1.3m)', v.magnetRAt({ hawk: 2 }));
  ok(Math.abs(v.magnetRAt({ magnet: 1, hawk: 2 }) - 1.5) < 1e-9, '자석 Lv.1 + 매의 눈 Lv.2 = 1.5m', v.magnetRAt({ magnet: 1, hawk: 2 }));
  ok(Math.abs(v.magnetRAt({ magnetUp: 6 }) - 3.1) < 1e-9, '상점 자석 범위 Lv.6 +2.1m (1.0 → 3.1m)', v.magnetRAt({ magnetUp: 6 }));
  ok(Math.abs(v.magnetRAt({ magnet: 5, hawk: 3, magnetUp: 6 }) - 4.55) < 1e-9, '최대 빌드 — 자석5(2.0) + 매3(+0.45) + 상점6(+2.1) = 4.55m', v.magnetRAt({ magnet: 5, hawk: 3, magnetUp: 6 }));
  ok(DBG.v160.passiveMax('magnet') === 5 && DBG.v160.passiveMax('hawk') === 3 && DBG.v160.passiveMax('might') === 3, '패시브 최대 — 자석 문장만 5 (나머지 3)');
}

/* ================================================================ [4] 실제 updateSurvival 자석 동작 */
console.log('=== [4] 실제 updateSurvival — 미보유 1.0m 근접만 · 자석 단계식 확장 ===');
{
  const clearGems = () => { for (let i = 0; i < S.gems.length; i++) { const g = S.gems[i]; if (g && g.alive) (S._gemFree || (S._gemFree = [])).push(i); if (g) { g.alive = false; g.pulled = false; g.pullSt = 0; g.cg = 0; } } };
  const place = (dist) => { clearGems(); DBG.v148.seedGems(1, { step: 0, z: S.player.z + dist }); return S.gems.filter(q => q.alive)[0]; };
  const pulledAfter = (g, steps) => { for (let i = 0; i < (steps || 2); i++) DBG.svStep(1, 0.016, 0, 0); return g.pulled; };
  S.player.lvl = 1; S.passives = {}; S.classMod.magnet = 0;
  let g = place(0.9); ok(pulledAfter(g) === true && Math.abs(S._magnetR - 1.0) < 1e-9, '미보유 0.9m 젬 → 흡입(pulled) · 반경 1.0m', { pulled: g.pulled, mr: round1(S._magnetR) });
  g = place(1.5); ok(pulledAfter(g) === false, '미보유 1.5m 젬 → 흡입 안 함', { pulled: g.pulled });
  g = place(2.0); ok(pulledAfter(g) === false, '미보유 2.0m 젬 → 흡입 안 함', { pulled: g.pulled });
  S.player.lvl = 11;
  g = place(1.5); ok(pulledAfter(g) === false && Math.abs(S._magnetR - 1.0) < 1e-9, 'Lv.11 미보유 1.5m 젬 → 흡입 안 함 · 반경 1.0m 유지 (레벨 보너스 없음)', { pulled: g.pulled, mr: round1(S._magnetR) });
  S.passives = { magnet: 1 };
  g = place(1.1); ok(pulledAfter(g) === true && Math.abs(S._magnetR - 1.2) < 1e-9, '자석 Lv.1 → 1.2m · 1.1m 젬 흡입', { pulled: g.pulled, mr: round1(S._magnetR) });
  S.passives = { magnet: 3 };
  g = place(1.55); ok(pulledAfter(g) === true && Math.abs(S._magnetR - 1.6) < 1e-9, '자석 Lv.3 → 1.6m · 1.55m 젬 흡입', { pulled: g.pulled, mr: round1(S._magnetR) });
  g = place(1.9); ok(pulledAfter(g) === false, '자석 Lv.3 1.9m 젬 → 흡입 안 함', { pulled: g.pulled });
  S.passives = { magnet: 5 };
  g = place(1.9); ok(pulledAfter(g) === true && Math.abs(S._magnetR - 2.0) < 1e-9, '자석 Lv.5 → 2.0m · 1.9m 젬 흡입', { pulled: g.pulled, mr: round1(S._magnetR) });
  S.passives = { magnet: 2, hawk: 2 };
  g = place(1.65); ok(pulledAfter(g) === true && Math.abs(S._magnetR - 1.7) < 1e-9, '자석 Lv.2 + 매의 눈 Lv.2 → 1.7m · 1.65m 젬 흡입', { pulled: g.pulled, mr: round1(S._magnetR) });
  S.passives = {}; S.player.lvl = 1;
  clearGems();
}

/* ================================================================ [5] XP 젬 병합 */
console.log('=== [5] XP 젬 병합 — 근접 합산 · 상한 84/54 · 코인 36/24 · 가치 보존 ===');
{
  const clearGems = () => { for (let i = 0; i < S.gems.length; i++) { const g = S.gems[i]; if (g && g.alive) (S._gemFree || (S._gemFree = [])).push(i); if (g) { g.alive = false; g.pulled = false; g.pullSt = 0; g.cg = 0; } } };
  const v = DBG.v148;
  ok(v.mergeR === 1.1 && v.gemCapHigh === 84 && v.gemCapLow === 54 && v.coinCapHigh === 36 && v.coinCapLow === 24 && v.mergeTHigh === 0.22 && v.mergeTLow === 0.35, '병합 상수 — 반경 1.1m · 젬 84/54 · 코인 36/24 · 0.22s/0.35s', { r: v.mergeR, g: [v.gemCapHigh, v.gemCapLow], c: [v.coinCapHigh, v.coinCapLow] });

  clearGems();
  v.seedGems(12, { step: 0.4, z: S.player.z + 12, v: 1 });
  const b = v.gemStats(); const m = v.mergeNow(); const a = v.gemStats();
  ok(b.gem === 12 && a.gem === 4 && m === 8 && a.xp === b.xp && a.xp === 12, '근접(0.4m 간격) 12알 → 4알 병합 · XP 합계 12 보존', { before: b.gem, after: a.gem, xp: a.xp });

  clearGems();
  v.seedGems(100, { step: 6, z: S.player.z + 14, v: 1 });
  const c0 = v.gemStats(); const m2 = v.mergeNow(); const c1 = v.gemStats();
  ok(c0.gem === 100 && c1.gem === 84 && c1.xp === 100 && m2 === 16, '멀리 흩어진 100알 → 상한 84알로 16알 접기 · XP 100 보존', { after: c1.gem, merged: m2, xp: c1.xp });

  clearGems();
  v.seedGems(40, { coin: true, step: 6, z: S.player.z + 14, vs: [1, 3, 5] });
  const d0 = v.gemStats(); const m3 = v.mergeNow(); const d1 = v.gemStats();
  ok(d0.coin === 40 && d0.coinGold === 105 && d1.coin === 36 && d1.coinGold === 105 && m3 === 4, '코인 40 → 36알 · 골드 가치 105 보존(cg 합산)', { after: d1.coin, gold: d1.coinGold, merged: m3 });

  clearGems();
  v.seedGems(2, { coin: true, step: 0.2, z: S.player.z + 12, vs: [3, 5] });
  const e0 = v.gemStats(); v.mergeNow(); const e1 = v.gemStats();
  ok(e0.coin === 2 && e0.coinGold === 7 && e1.coin === 1 && e1.coinGold === 7, '인접 코인(v3 + v5) → 1알 · 골드 2+5=7 보존', { before: e0.coinGold, after: e1.coinGold, coin: e1.coin });

  W.quality = 'low';
  clearGems();
  v.seedGems(100, { step: 6, z: S.player.z + 14, v: 1 });
  const l0 = v.gemStats(); const ml = v.mergeNow(); const l1 = v.gemStats();
  ok(v.lowSpec() === true && l0.gem === 100 && l1.gem === 54 && l1.xp === 100, '저사양(low) — 젬 상한 54 · XP 100 보존', { after: l1.gem, xp: l1.xp });
  clearGems();
  v.seedGems(40, { coin: true, step: 6, z: S.player.z + 14, vs: [1, 3, 5] });
  v.mergeNow();
  ok(v.gemStats().coin === 24 && v.gemStats().coinGold === 105, '저사양(low) — 코인 상한 24 · 골드 105 보존', v.gemStats());
  W.quality = 'high';

  /* 자동 병합 주기 — updateSurvival 0.32s(20프레임) 안에 0.22s 스로틀로 1회 이상 실행 */
  clearGems();
  v.seedGems(10, { step: 0.4, z: S.player.z + 12, v: 1 });
  const f0 = v.gemStats().gem; for (let i = 0; i < 20; i++) DBG.svStep(1, 0.016, 0, 0);
  const f1 = v.gemStats();
  ok(f0 === 10 && f1.gem === 4 && f1.xp === 10, 'updateSurvival 자동 병합 — 0.32초 안에 10 → 4알 · XP 10 보존', { before: f0, after: f1.gem, xp: f1.xp });
  clearGems();
}

/* ================================================================ [6] 적 HP 바 상한 */
console.log('=== [6] 적 HP 바 — 보스+정예+최근 피격 12(저사양 8) · 몹 수 불변 ===');
{
  const { doc } = env;
  const api = D.V96.api;
  ok(!!api.svHpBars && api.svHpBars().cap === 12 && api.svHpBars().capLow === 8 && api.svHpBars().eliteCap === 4 && api.svHpBars().topSafe === 190, 'V96.api.svHpBars — 상한 12 · 저사양 8 · 정예 4 · 상단 HUD 회피 y≥190', api.svHpBars());
  const src = read('js/petland-v96-boss.js');
  ok(/SV_BAR_CAP = 12, SV_BAR_CAP_LOW = 8, SV_BAR_ELITE_CAP = 4/.test(src), 'v96-boss 상수 SV_BAR_CAP 12 / LOW 8 / ELITE 4');
  ok(/mobs\.sort\(\(a, b\) => \(\(b\._hitSeq \|\| 0\) - \(a\._hitSeq \|\| 0\)\)/.test(src), '몹 HP 바 — 최근 피격(_hitSeq) 내림차순 정렬');
  ok(/SV_BAR_CROWD_X && Math\.abs\(o\.y - pos\.y\) < SV_BAR_CROWD_Y/.test(src) || /Math\.abs\(o\.x - pos\.x\) < SV_BAR_CROWD_X/.test(src), '몹 HP 바 — 뭉침 간격(26×10px) 중복 생략');
  ok(/S\._hitSeq = \(S\._hitSeq \|\| 0\) \+ 1; e\._hitSeq = S\._hitSeq;/.test(read('js/petland-arcade.js')), 'svDamageEnemy — 피격 최신 순번 기록');

  /* 30마리 피격 몹 + 보스 1마리 — HP 바 DOM 은 12개(저사양 8개)만, 몹 자체는 31마리 모두 생존 */
  let spawned = 0;
  for (let i = 0; i < 18; i++) { const e = DBG.svAddEnemy('minion', S.player.x - 7.7 + (i % 6) * 2.4, S.player.z + 1.5 + Math.floor(i / 6) * 1.8); if (e) spawned++; }
  for (let i = 0; i < 12; i++) { const e = DBG.svAddEnemy('warrior', S.player.x - 6.5 + (i % 6) * 2.4, S.player.z + 1.5 + Math.floor(i / 6) * 1.8); if (e) spawned++; }
  const bs = DBG.svSpawnAt('boss', 0, 3.2); if (bs) spawned++;
  ok(spawned >= 24, '몹 30 + 보스 1 스폰', spawned);
  const aliveNow = S.enemies.filter(e => e.alive);
  let seq = 0; for (const e of aliveNow) { e.hp = e.maxHp * 0.5; e._hitSeq = ++seq; }
  ok(S.enemyCap === 58 && aliveNow.length === spawned && aliveNow.length > 12, '몹 수 유지 — enemyCap 58 · 생존 ' + aliveNow.length + '마리 (HP 바 상한과 무관)', { cap: S.enemyCap, alive: aliveNow.length });

  W.quality = 'high';
  const nHigh = api.tickBarsNow();
  const layer = doc.getElementById('v96HpBars');
  const shown = Array.from(doc.querySelectorAll('#v96HpBars .v96-hpbar')).filter(e => e.style.display === 'flex');
  ok(!!layer && layer.classList.contains('survival-hp') && !layer.classList.contains('rush-hp'), 'HP 바 레이어 survival-hp 클래스(z-index 87) 적용');
  ok(nHigh === 12 && shown.length === 12, '고/중 — HP 바 정확히 12개만 표시 (기존 최대 26개)', { visible: nHigh });
  ok(shown.some(e => e.classList.contains('boss')) && shown.some(e => e.classList.contains('mob')), '보스 HP 바 포함 + 몹 HP 바 포함', shown.map(e => e.className).slice(0, 4));

  W.quality = 'low';
  const nLow = api.tickBarsNow();
  const shownLow = Array.from(doc.querySelectorAll('#v96HpBars .v96-hpbar')).filter(e => e.style.display === 'flex');
  ok(nLow === 8 && shownLow.length === 8 && shownLow.some(e => e.classList.contains('boss')), '저사양(low) — HP 바 8개로 축소 · 보스 포함', { visible: nLow });
  ok(S.enemies.filter(e => e.alive).length === aliveNow.length, '저사양에서도 몹 수 그대로(' + aliveNow.length + '마리) — 몹은 줄이지 않는다');
  W.quality = 'high'; api.tickBarsNow();
}

/* ================================================================ [7] 저사양 판정 · svSak 게이팅 · DPR 하한 */
console.log('=== [7] 저사양 판정 · svSak 게이팅 · DPR 하한 0.45 ===');
{
  const v = DBG.v148;
  W.quality = 'high'; W.particleScale = 1; S._qMul = 1;
  ok(v.lowSpec() === false, '고사양(high · particle 1.0 · qMul 1) → 일반 모드');
  W.particleScale = 0.8; ok(v.lowSpec() === false, 'mid(particle 0.8) → 일반 모드');
  W.particleScale = 0.5; ok(v.lowSpec() === true, 'particle 0.5× 이하 → 저사양 모드');
  W.particleScale = 1; S._qMul = 0.75; ok(v.lowSpec() === true, '동적 DPR 0.8 미만(저FPS 감지) → 저사양 모드');
  S._qMul = 1; W.quality = 'low'; ok(v.lowSpec() === true, 'quality low → 저사양 모드');
  W.autoFps = 38; W.quality = 'high'; ok(v.lowSpec() === true, '자동 FPS 38(<42) → 저사양 모드'); W.autoFps = 0;
  W.quality = 'high';

  /* svSak: 저사양에서 잡몹 장식 스파크 생략 · 고사양은 재생 */
  W.quality = 'high';
  const hi = W.svSak(S.scene, 'impact_splash', { x: 0, y: 0.9, z: 0 });
  W.quality = 'low';
  const lo = W.svSak(S.scene, 'impact_splash', { x: 0, y: 0.9, z: 0 });
  ok(!!hi && hi.played === 1 && lo === null, 'W.svSak — 고사양 impact_splash 재생 / 저사양 생략(null)', { hi: !!hi, lo });
  W.quality = 'high';

  const arcSrc = read('js/petland-arcade.js');
  ok(v.lowDprFloor === 0.45 && /const SV_LOW_DPR_FLOOR = 0\.45;/.test(arcSrc) && /const floor = low \? SV_LOW_DPR_FLOOR : 0\.5;/.test(arcSrc) && /const slowMs = low \? 24 : 30, fastMs = low \? 17\.5 : 19;/.test(arcSrc), '동적 DPR — 저사양 하한 0.45 · 하향 임계 24ms(기존 30ms) · 상향 17.5ms');
  ok(/W\.quality === 'low' \? 1 : \(W\.dprCap \|\| 2\.25\)/.test(arcSrc), '시작 DPR — low 1.0 캡 · ultra 는 dprCap(2.25) 사용 (v151: ultra 1 강제 제거)');
  ok(/if \(_low && i > 0\) \{ if \(rb\.visible\) rb\.visible = false; continue; \}/.test(arcSrc) && /if \(_low && \(i % 2\)\) \{ if \(sp\.visible\) sp\.visible = false; continue; \}/.test(arcSrc), '아우라 — 저사양 리본 3→1겹 · 별가루 18→9개');
  ok(/_lowF \? 3 : 1/.test(arcSrc) && /const _lowM = svLowSpec\(S\);/.test(arcSrc) && /_lowM \? 0\.045 : 0\.033/.test(arcSrc), '반딧불 3프레임 1회 · 모델 애니메이션 저사양 16마리 초과 시 0.045s 격프레임');
  ok(/\(_low \? 0\.5 : 1\)\).*speed: Math\.max\(1\.6, r1 \* 1\.1\)/.test(arcSrc) && /if \(S && S\._shockLowT && _n - S\._shockLowT < 90\) return null;/.test(arcSrc), 'svShock144 — 저사양 90ms 스로틀 · 버스트 0.5×');
}

console.log('\nv148 sv-horde-60fps test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:', FAILS.join(' | ')); process.exit(1); }
process.exit(0);
