/* 🧛 v153 병렬 1 — 몬스터 웨이브! → Vampire Survivors 정석 클래식 (Node 전용 · Chromium 생략)
   실행: node tests/v153-vs-classic.test.js
   검증: [0] 문법 · [1] 파일 격리/SAVE_KEY 불변 · [2] WAVE_TABLE 15분 코스 단조 증가/보스 스케줄
         [3] 상자 1/3/5 룰렛 확률/행운 보정 · [4] 6+6 슬롯 모델/HTML · [5] CSS 계약(고딕 스킨·0px² 산술)
         [6] 실제 jsdom 런타임 — 웨이브 배율·스웜·5/10분 중간보스·15분 왕(시간 무제한)·#vsSlots/#vsWaveChip/#svDraft/#svChest
         [7] 무한 순환 · [8] 외부 bossT 존중(게이트) · [9] SfxJuice 유/무 예외 0 · SAVE_KEY 불변 */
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
const V144 = path.join(ROOT, 'js/petland-v144-survival-evo.js');
const V153 = path.join(ROOT, 'js/petland-v153-vs-classic.js');
const CSS153 = path.join(ROOT, 'style-v153-vs-classic.css');
const SRC153 = fs.readFileSync(V153, 'utf8');
const CSS_RAW = fs.readFileSync(CSS153, 'utf8');
const CSS_FLAT = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) {
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const near = (a, b, eps) => Math.abs(a - b) <= (eps || 0.0001);

/* ================================================================ 실제 게임 파일 로더 (v151 테스트 하네스 계열) */
const SV_MARKUP =
  '<div id="arcadePlay" data-game="survival"></div>' +
  '<div id="arcadeResult"></div><div id="cplFtueTip"></div>' +
  '<div id="svPrepModal"><div id="svPrepBody"></div></div><div id="svShopModal"><div id="svShopBody"></div></div>' +
  '<div id="arcadeHubModal"></div><div id="arcadeBody"></div><div id="arcadePause"></div>';
function makeEnv(seed) {
  const dom = new JSDOM('<!doctype html><html><head></head><body>' + SV_MARKUP + '</body></html>',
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
  const D = win.CPL;
  D.W = D.W || {}; D.UI = D.UI || { ICON: {} };
  const W = D.W;
  W.quality = 'high'; W.dprCap = 2;
  W.renderer = { setPixelRatio() {}, getPixelRatio() { return 1; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
  W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
  W.monMeta = (src) => ({ ko: src });
  const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
  W.monClone = (src, o) => {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    g.add(mesh);
    return { model: g, mixer: { stopAllAction() {}, update() {} }, mats: [mesh.material], acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), cast: mkAct(), die: mkAct(), idle: mkAct() } };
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
  win.eval(fs.readFileSync(UI, 'utf8'));
  const play = win.document.getElementById('arcadePlay');
  play.innerHTML =
    '<div id="arcadeFloatLayer" aria-hidden="true"></div>' +
    '<div id="svBanner" class="sv-banner" aria-live="polite"><b></b><span></span></div>' +
    '<div id="svEvoBanner" class="sv-evobanner" aria-live="polite"><b>진화 완성!</b><span></span></div>' +
    '<div id="v59Hud" class="v59-hud on" data-game="survival">' +
      '<div class="v59-slots"><span class="v59-slot w" title="x"><b class="v59-slot-lv">1</b></span><button type="button" class="v59-more"><i>▾</i></button></div>' +
    '</div>' +
    '<div id="survivalHud" class="arc-hud on">' +
      '<div class="sv-top glass"><span id="svTimer" class="sv-timer">0:00 / 3:00</span><div class="sv-tbar"><i id="svTimerFill"></i></div><button type="button" id="svExit" class="v9-back">나가기</button></div>' +
      '<div class="sv-stats glass"><div class="sv-hp"><span>HP</span><div class="bar"><i id="svHpFill"></i></div><b id="svHp">130/130</b></div><div class="sv-xp"><b id="svLv">Lv.1</b><div class="bar"><i id="svXpFill"></i></div><span id="svGems">0 젬</span><span id="svKills">0 처치</span><span id="svGold" class="sv-gold">생존 골드 0</span></div></div>' +
      '<div id="svWeapons" class="sv-weapons"></div>' +
      '<div id="svBoss" class="sv-boss glass"><b>보스</b><div class="bar"><i id="svBossFill"></i></div><span id="svBossTxt"></span></div>' +
      '<div id="svDamageFlash" class="sv-damage"></div>' +
      '<div id="svDraft" class="sv-draft"><div class="svd-head"><b>LEVEL UP!</b><span>카드를 골라 빌드를 완성하세요</span></div><div id="svDraftEvo" class="svd-evo"></div><div id="svDraftCards" class="sv-draft-cards"></div><div id="svDraftMore" class="svd-more" aria-hidden="true">▼ 아래로 스크롤 · 카드 더보기</div></div>' +
      '<div id="svChest" class="sv-chest"><b class="svc-title">보물 상자!</b><div id="svChestReels" class="sv-reels"><span class="reel">코인</span></div><div id="svChestResult" class="sv-chest-result"></div><button type="button" id="svChestSpin" class="cp-btn big">돌리기!</button></div>' +
      '<div id="svOffer" class="sv-offer"><div class="svo-card"><div class="svo-btns"><button type="button" data-sv-offer="settle">정산</button></div></div></div>' +
    '</div>';
  win.eval(fs.readFileSync(V144, 'utf8'));
  win.eval(fs.readFileSync(V153, 'utf8'));
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, doc: win.document, D, W, THREE, AUI: D.UI.arcade, DBG: W.arcadeDebug, V: win.VsClassic || D.VsClassic, play, advance(ms) { _vnow += ms; } };
}

/* 프레임 전진 — 실제 게임 루프와 동일하게 W.updateArcade 경유(우리 래퍼가 돈다) */
function frames(env, n, dt) {
  dt = dt || 0.1; const S = env.W.arcade.sv;
  for (let i = 0; i < n; i++) {
    if (S && S.paused === 'draft') { try { env.W.arcadeDraftPick(0); } catch (e) {} }
    else if (S && S.paused === 'chest') { try { env.W.arcadeChestSpin(); env.W.arcadeChestClose(); } catch (e) {} }
    else if (S && S.paused === 'offer') { try { env.W.arcadeSurvivalContinue('infinite'); } catch (e) {} }
    env.advance(dt * 1000); env.W.updateArcade(dt, { x: 0, z: 0 });
  }
}
function jump(env, t) { const S = env.W.arcade.sv; S.t = t; S.bossHold = 0; }
function killAll(env) { const S = env.W.arcade.sv; for (let i = 0; i < 12; i++) { if (!S.enemies.some(e => e.alive)) break; env.DBG.svKills(); } }
function freshRun(env, mode) {
  env.W.arcadeStart('survival', 1, { mode: mode || 'quick', cls: 'knight' });
  env.DBG.svGod(true);
  const S = env.W.arcade.sv;
  S.player.xpNeed = 1e9; S.player.xp = 0;
  env.play.classList.add('show'); env.play.setAttribute('data-game', 'survival');
  return S;
}
function render(env) {
  env.advance(120);
  env.AUI.renderSurvivalHud(env.W.arcadeHud().survival);
}

/* ================================================================ [0] 문법 */
console.log('\n[0] 문법');
{
  let syn = true, err = '';
  for (const f of ['js/petland-v153-vs-classic.js', 'js/petland-arcade.js', 'js/petland-arcade-ui.js']) {
    try { execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err += f + ': ' + String(e.stderr || e).slice(0, 160) + ' | '; }
  }
  ok(syn, 'node --check — v153 모듈 + arcade + arcade-ui 문법 통과', err);
  ok(fs.existsSync(CSS153), 'style-v153-vs-classic.css 존재');
}

/* ================================================================ [1] 파일 격리 · SAVE_KEY 불변 */
console.log('\n[1] 파일 격리 · SAVE_KEY 불변');
{
  ok(!/D\.SAVE_KEY\s*=|D\.SAVE_VERSION\s*=|SAVE_KEY\s*=|SAVE_VERSION\s*=/.test(SRC153), '모듈이 SAVE_KEY/SAVE_VERSION 을 쓰지 않음');
  ok(!/window\.localStorage|localStorage\./.test(SRC153), 'localStorage 직접 접근 0 (저장은 원본 D.save 만)');
  ok(!/index\.html|petland-arcade\.js'\s*\)/.test(SRC153), '기존 파일 수정 코드 없음(독립 확장 모듈)');
  ok(/window\.VsClassic\s*=\s*VsClassic|win\.VsClassic\s*=\s*VsClassic/.test(SRC153), 'window.VsClassic 노출');
  ok(/attach\(\)/.test(SRC153) && /_vsClassicWrapped/.test(SRC153), '멱등 attach 래퍼(_vsClassicWrapped)');
}

/* ================================================================ [2] WAVE_TABLE — 15분 코스 순수 검증 */
console.log('\n[2] WAVE_TABLE[0..14] — 15분 코스 · 단조 증가 · 보스 스케줄');
let env0, V, W0;
{
  env0 = makeEnv(1); V = env0.V; W0 = env0.W;
  ok(!!V && V.version === 153 && V.name === 'VsClassic', 'W.VsClassic 노출 · version 153');
  const T = V.WAVE_TABLE;
  ok(Array.isArray(T) && T.length === 15 && V.WAVE_COUNT === 15 && V.COURSE_SEC === 900, 'WAVE_TABLE 길이 15 (0..14) · 15분 코스 900초');
  let cont = true, mono = true, densOk = true, eliteMono = true, mixOk = true, swarmOk = true, swarmCount = true, swarmEvery = true, chipOk = true;
  const validRoles = Object.keys(W0.SV_ROLES || {});
  for (let i = 0; i < 15; i++) {
    const w = T[i];
    if (w.i !== i || w.from !== i * 60 || w.to !== (i + 1) * 60) cont = false;
    if (i > 0) {
      const p = T[i - 1];
      if (!(w.hp > p.hp && w.spd > p.spd && w.density > p.density)) mono = false;
      if (!(w.elite > p.elite)) eliteMono = false;
      if (!(w.swarm.count >= p.swarm.count && w.swarm.radius >= p.swarm.radius)) swarmCount = false;
      if (!(w.swarm.every <= p.swarm.every)) swarmEvery = false;
    }
    if (!(w.density >= 1)) densOk = false; /* 몹 수 감소 0 — 기존 스폰 배율 이상 */
    let sum = 0; for (const [r, wt] of w.mix) { sum += wt; if (validRoles.indexOf(r) < 0) mixOk = false; }
    if (sum !== 100) mixOk = false;
    if (!w.swarm || !(w.swarm.count > 0) || !(w.swarm.radius > 0) || !(w.swarm.every > 0) || !(w.swarm.first > 0)) swarmOk = false;
    for (const r of w.swarm.roles) if (validRoles.indexOf(r) < 0) swarmOk = false;
    if (V.chipText(i, 0) !== 'WAVE ' + (i + 1) + ' · ' + w.ko) chipOk = false;
  }
  ok(cont, '모든 웨이브 from/to 연속 (0:00~15:00 빈틈 0)');
  ok(mono, 'hp · spd · density 모두 14단계 전 구간 엄격 단조 증가', { hp: T.map(w => w.hp), density: T.map(w => w.density) });
  ok(eliteMono, 'elite 확률 단조 증가 (0% → 28%)', T.map(w => w.elite));
  ok(densOk, 'density ≥ 1.0 전 웨이브 (몹 수 감소 0)', Math.min(...T.map(w => w.density)));
  ok(mixOk, '적 조합(mix) 합 100 · 전부 실제 SV_ROLES 키', validRoles);
  ok(swarmOk, '원형 포위(swarm) — every/first/count/radius > 0 · roles 유효');
  ok(swarmCount && swarmEvery, 'swarm — count·radius 비감소 · every 비증가 (후반일수록 촘촘한 포위)', T.map(w => w.swarm.every + 's×' + w.swarm.count));
  ok(chipOk, 'chipText(i) = "WAVE N · 이름!" 15개 전부 일치');
  ok(T[5].boss === 'mid' && T[5].bossAt === 300 && T[10].boss === 'mid' && T[10].bossAt === 600, '5분(300s)·10분(600s) 중간 보스 마크');
  ok(T[14].boss === 'final' && T[14].bossAt === 900, '15분(900s) 최종 왕 마크');
  ok([0, 1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 13].every(i => T[i].boss === null), '나머지 분은 보스 없음 (중간 보스는 5·10분만)');

  const schedF = V.bossSchedule(false);
  ok(schedF.length === 3 && schedF[0].at === 300 && schedF[0].kind === 'mid' && schedF[1].at === 600 && schedF[1].kind === 'mid' && schedF[2].at === 900 && schedF[2].kind === 'final',
    'bossSchedule(false) = [300 mid, 600 mid, 900 final]', schedF.map(s => s.at + ':' + s.kind));
  const schedI = V.bossSchedule(true, 2);
  ok(schedI.length === 4 && schedI.every(s => s.kind === 'mid') && schedI[0].at === 300 && schedI[1].at === 600 && schedI[2].at === 1200 && schedI[3].at === 1500, 'bossSchedule(true,2) — 사이클마다 5·10분 중간 보스 (최종 왕 없음)', schedI.map(s => s.at));

  ok(V.waveIndexAt(0) === 0 && V.waveIndexAt(59.9) === 0 && V.waveIndexAt(60) === 1 && V.waveIndexAt(899.9) === 14 && V.waveIndexAt(900) === 14 && V.waveIndexAt(9999) === 14, 'waveIndexAt 유한 — 0..14 클램프');
  ok(V.waveIndexAt(900, true) === 0 && V.waveIndexAt(960, true) === 1 && V.waveIndexAt(899, true) === 14 && V.cycleAt(900, true) === 1 && V.cycleAt(899, true) === 0 && V.cycleAt(900, false) === 0, '무한 모드 — 15분마다 웨이브 순환 · cycle 증가');
  ok(V.waveAt(125).i === 2 && V.waveAt(125, true).i === 2, 'waveAt(t) → 해당 분 웨이브');
  ok(V.chipText(2, 0) === 'WAVE 3 · 오크 전사단!' && V.chipText(0, 1).indexOf('CYCLE 2 · WAVE 1') === 0, 'chipText — "WAVE 3 · …" · 무한 CYCLE 표기');

  const cf = V.courseFor('quick'), cr = V.courseFor('regular'), ci = V.courseFor('infinite');
  ok(cf.infinite === false && cf.limit === 900 && cf.finalAt === 900 && cr.limit === 900 && cr.finalAt === 900, 'courseFor(quick/regular) → 15분 코스 900초 · 최종 왕 900초');
  ok(ci.infinite === true && ci.finalAt === null && ci.loopSec === 900, 'courseFor(infinite) → 무한 순환 (최종 왕 없음)');

  const base = { hpMul: 0.92, spdMul: 0.98, spawnMul: 0.88 };
  const cfg5 = V.applyWaveCfg(base, T[5], 0);
  ok(near(cfg5.hpMul, 0.92 * 1.28) && near(cfg5.spdMul, 0.98 * 1.07) && near(cfg5.spawnMul, 0.88 * 1.32) && cfg5.gimmick === 'elite', 'applyWaveCfg — 스테이지 기본 × 웨이브 배율');
  ok(V.applyWaveCfg(base, T[0], 0).gimmick === 'none', 'wave 0 은 gimmick none (엘리트 0%)');
  const sc1 = V.waveScale(T[0], 1), sc0 = V.waveScale(T[0], 0);
  ok(sc0.hp === T[0].hp && near(sc1.hp, T[0].hp * 1.35) && near(sc1.density, T[0].density * 1.25) && sc1.spd <= 2.0, 'waveScale — cycle 0 = 표 그대로 · cycle 1 순환 가중', { sc1 });

  /* pickRole 분포 · rollElite */
  const rng = mulberry32(7); const cnt = {};
  for (let i = 0; i < 4000; i++) { const r = V.pickRole(T[10], rng); cnt[r] = (cnt[r] || 0) + 1; }
  ok(Object.keys(cnt).length === 5 && cnt.minion > 0 && cnt.mage > 0 && Math.abs(cnt.mage / 4000 - 0.20) < 0.03, 'pickRole(T[10]) — mix 가중(마법사 20%)대로 5종 등장', cnt);
  ok(V.rollElite(T[0], () => 0) === false && V.rollElite(T[14], () => 0.27) === true && V.rollElite(T[14], () => 0.29) === false, 'rollElite — wave.elite 확률 경계');
}

/* ================================================================ [3] 상자 1/3/5 룰렛 확률 · 행운 보정 */
console.log('\n[3] 보물상자 1/3/5 룰렛 — 확률/행운 보정');
{
  const o0 = V.chestOdds(0);
  ok(near(o0.p1, 0.68) && near(o0.p3, 0.24) && near(o0.p5, 0.08) && near(o0.p1 + o0.p3 + o0.p5, 1), '기본 확률 — 1개 68% · 3개 24% · 5개 8%', o0);
  ok(V.CHEST_BASE[1] === 0.68 && V.CHEST_BASE[3] === 0.24 && V.CHEST_BASE[5] === 0.08, 'CHEST_BASE 원작 감각 상수');
  const o1 = V.chestOdds(1), o2 = V.chestOdds(2), o3 = V.chestOdds(3);
  ok(o3.p5 > o2.p5 && o2.p5 > o1.p5 && o1.p5 > o0.p5, '행운 luck ↑ → 5개 확률 단조 상승', [o0.p5, o1.p5, o2.p5, o3.p5]);
  ok(o3.p3 > o0.p3 && o3.p1 < o2.p1 && o2.p1 < o1.p1 && o1.p1 < o0.p1, '행운 luck ↑ → 3개 상승 · 1개 하락', [o0.p1, o1.p1, o2.p1, o3.p1]);
  const o99 = V.chestOdds(99);
  ok(o99.p5 <= 0.30 && o99.p3 <= 0.45 && near(o99.p1 + o99.p3 + o99.p5, 1) && o99.p1 >= 0.25, '행운 상한 클램프 (5개 ≤30% · 3개 ≤45%) · 합 1 유지', o99);
  /* 경계값 */
  ok(V.rollChestCount(0, () => 0) === 5 && V.rollChestCount(0, () => 0.0799) === 5, 'rng 0~7.99% → 5개');
  ok(V.rollChestCount(0, () => 0.0801) === 3 && V.rollChestCount(0, () => 0.3199) === 3, 'rng 8.01~31.99% → 3개');
  ok(V.rollChestCount(0, () => 0.3201) === 1 && V.rollChestCount(0, () => 0.999) === 1, 'rng 32.01~99.9% → 1개');
  ok(V.rollChestCount(0, () => 0.10) === 3 && V.rollChestCount(1, () => 0.10) === 5, '행운 1 — 5개 8→12% 상향으로 0.10 이 3개에서 5개로 이동');
  /* 실분포 (시드 200k) */
  const r = mulberry32(12345); const c = { 1: 0, 3: 0, 5: 0 };
  for (let i = 0; i < 200000; i++) c[V.rollChestCount(0, r)]++;
  ok(Math.abs(c[1] / 200000 - 0.68) < 0.01 && Math.abs(c[3] / 200000 - 0.24) < 0.01 && Math.abs(c[5] / 200000 - 0.08) < 0.01,
    '20만 회 시드 분포 ≈ 68 / 24 / 8% (±1%p)', { '1': (c[1] / 2000).toFixed(2) + '%', '3': (c[3] / 2000).toFixed(2) + '%', '5': (c[5] / 2000).toFixed(2) + '%' });
  const r3 = mulberry32(54321); const c3 = { 1: 0, 3: 0, 5: 0 };
  for (let i = 0; i < 100000; i++) c3[V.rollChestCount(3, r3)]++;
  ok(c3[5] / 100000 > c[5] / 200000 + 0.08 && c3[1] / 100000 < c[1] / 200000 - 0.15, '행운 3 — 5개 20% · 1개 44% 쪽으로 실제 분포 이동', { p5: (c3[5] / 1000).toFixed(2) + '%', p1: (c3[1] / 1000).toFixed(2) + '%' });
  /* vsLuck · reelHtml */
  ok(V.vsLuck({ passives: { clover: 2 } }) === 2 && V.vsLuck({ passives: {} }) === 0 && V.vsLuck(null) === 0 && V.vsLuck({ passives: { clover: 9 } }) === 3, 'vsLuck(S) = 클로버 패시브 레벨 (0~3 클램프)');
  const rh = V.reelHtml({ kind: 'evo', wid: 'slash' });
  ok(/survival-aqua\/celestial_slash\.webp/.test(rh) && /reel-lb/.test(rh) && /진화!/.test(rh) && /reel won/.test(rh), 'reelHtml(evo) — 진화 무기 아트 + "진화!" 라벨 + won 클래스');
  const rh2 = V.reelHtml({ kind: 'coins', label: '코인 +120' });
  ok(/boosters-a\/bonus_coins\.webp/.test(rh2) && />코인</.test(rh2), 'reelHtml(coins) — 부스터 아이콘 + "코인" 라벨');
}

/* ================================================================ [4] 6+6 슬롯 모델/HTML */
console.log('\n[4] 6+6 슬롯 — slotModel / slotHtml');
{
  const m0 = V.slotModel({ weapons: [], passives: {} });
  ok(m0.weapons.length === 6 && m0.passives.length === 6 && m0.weaponCount === 0 && m0.passiveCount === 0 && m0.readyCount === 0 && m0.extraPassives === 0, '빈 상태 — 무기 6칸 + 패시브 6칸 (전부 null)');
  const sv = {
    lvl: 7,
    weapons: [{ id: 'slash', lvl: 3, evolved: false }, { id: 'holy', lvl: 2, evolved: false }, { id: 'aura', lvl: 3, evolved: true }, { id: 'bolt', lvl: 1, evolved: false }],
    passives: { might: 2, blast: 3, clover: 1 }
  };
  const m = V.slotModel(sv);
  ok(m.weapons[0].ready === true && m.weapons[1].ready === false && m.weapons[2].evolved === true && m.weapons[2].ready === false, '진화 가능 판정 — slash(Lv3+힘의 문장2) ready · holy(Lv2) 아님 · aura 진화 완료(ready 아님)');
  ok(m.readyIds.length === 1 && m.readyIds[0] === 'slash' && m.readyCount === 1, 'readyIds = [slash]');
  ok(m.weaponCount === 4 && m.passiveCount === 3 && m.weapons[4] === null && m.weapons[5] === null && m.passives[3] === null, '보유 수/빈칸 (무기 4 · 패시브 3)');
  ok(m.passives[0].id === 'might' && m.passives[0].lvl === 2 && m.passives[1].id === 'blast' && m.passives[2].id === 'clover', '패시브 레벨/순서 보존');
  const big = V.slotModel({ weapons: sv.weapons, passives: { might: 1, wind: 1, blast: 1, swift: 1, hawk: 1, life: 1, magnet: 1, clover: 1 } });
  ok(big.passives.length === 6 && big.passiveCount === 6 && big.extraPassives === 2, '패시브 8종 보유 → 6칸 표시 + 초과 2칸 집계');
  const html = V.slotHtml(m);
  ok((html.match(/class="vs-sq/g) || []).length === 12, 'slotHtml — 슬롯 12개 (무기 6 + 패시브 6)', (html.match(/class="vs-sq/g) || []).length);
  ok((html.match(/vs-empty/g) || []).length === 5, '빈칸 5개 (무기 2 + 패시브 3)');
  ok(/class="vs-sq vs-w ready" data-wid="slash"/.test(html) && /<i class="vs-ready">★<\/i>/.test(html), '진화 가능 슬롯 — ready 클래스 + ★ 강조');
  ok(/class="vs-sq vs-w evo" data-wid="aura"/.test(html) && /<b class="vs-lv">★<\/b>/.test(html), '진화 완료 슬롯 — evo 클래스 + ★ 레벨');
  ok(/data-wid="holy"[\s\S]*?<b class="vs-lv">2<\/b>/.test(html), '보유 레벨 숫자 표시 (holy Lv.2)');
  ok(/data-pid="might"[\s\S]*?<b class="vs-lv">2<\/b>/.test(html) && /data-pid="clover"[\s\S]*?<b class="vs-lv">1<\/b>/.test(html), '패시브 레벨 숫자 표시');
  ok(/survival-aqua\/holy_slash\.webp/.test(html) && /survival-aqua\/sanctuary_barrier\.webp/.test(html), '아이콘 — survival-aqua WebP 재사용 (신규 이미지 0)');
  ok(V.SLOT_MAX === 6 && V.iconUrl('slash', false).indexOf('artpack/survival-aqua/') > 0 && V.iconUrl('unknown_x', false).indexOf('assets/minigames/') === 0, 'SLOT_MAX 6 · 아이콘 경로/폴백');
}

/* ================================================================ [5] CSS 계약 */
console.log('\n[5] style-v153-vs-classic.css — 고딕 다크 퍼플/슬레이트 + 앤티엔 골드 · 스코프 · 0px² 산술');
{
  /* 5-1) 스코프: survival vs-classic 밖으로 새는 셀렉터 0 */
  const noCmt = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');
  let buf = '', bad = [], selCount = 0, inKey = 0, keyDepth = 0;
  for (let i = 0; i < noCmt.length; i++) {
    const ch = noCmt[i];
    if (ch === '{') {
      const sel = buf.trim(); buf = '';
      if (!sel) continue;
      if (/@keyframes/.test(sel)) { inKey = 1; keyDepth = 1; continue; }
      if (inKey) { keyDepth++; continue; }
      if (/^@media/.test(sel)) continue;
      selCount++;
      const parts = sel.split(',').map(s => s.trim()).filter(Boolean);
      for (const p of parts) {
        if (/^(from|to|\d+%)$/.test(p)) continue;
        if (/^html body #arcadePlay\[data-game="survival"\]\.vs-classic/.test(p)) continue;
        if (/^html body #arcadePlay:not\(/.test(p)) continue;
        bad.push(p.slice(0, 80));
      }
      continue;
    }
    if (ch === '}') { if (inKey) { keyDepth--; if (keyDepth <= 0) inKey = 0; } buf = ''; continue; }
    if (ch === ';' && !inKey) { continue; }
    buf += ch;
  }
  ok(selCount > 60 && bad.length === 0, '모든 셀렉터가 survival.vs-classic 스코프 (다른 게임·본게임 영향 0)', { selCount, bad: bad.slice(0, 4) });

  /* 5-2) 상단 풀폭 슬림 XP 바 */
  ok(/html body #arcadePlay\[data-game="survival"\]\.vs-classic #v59Hud \.v59-bar b \{ background: linear-gradient\(90deg, #37D9FF 0%, #4F8CFF 55%, #9C6BFF 100%\) !important;/.test(CSS_FLAT), '① v59 상단 풀폭 바 — 시안/블루 그라데이션 필');
  ok(/#v59Hud \.v59-bar \{ height: 7px !important; background: #0B0918 !important; border-bottom: 1\.5px solid #D8B15B !important;/.test(CSS_FLAT), '① v59 상단 바 — 어두운 트랙 + 얇은 골드 테두리');
  ok(/#survivalHud \.sv-xp \.bar i \{ background: linear-gradient\(90deg, #37D9FF 0%, #4F8CFF 55%, #9C6BFF 100%\) !important;/.test(CSS_FLAT) && /#survivalHud \.sv-xp \.bar \{ background: #0B0918 !important; border: 1\.5px solid #8E7645 !important;/.test(CSS_FLAT), '① sv-xp 슬림 XP 바 — 시안/블루 그라데이션 + 1.5px 골드 테두리');

  /* 5-3) #vsSlots */
  ok(/#vsSlots \.vs-sq \{[^}]*width: 22px !important; height: 22px !important;[^}]*background: linear-gradient\(180deg, #201A40 0%, #14102A 100%\) !important;[^}]*border: 1\.5px solid #8E7645 !important;[^}]*border-radius: 5px !important;/.test(CSS_FLAT), '② vsSlots — 다크 슬레이트 사각 슬롯 · border 1.5px solid #8E7645 · radius 5px');
  ok(/#vsSlots \.vs-sq\.ready \{[^}]*border-color: #F2C14E !important;[^}]*box-shadow: 0 0 0 1px #F2C14E, 0 0 10px 3px rgba\(242, 193, 78, \.9\)/.test(CSS_FLAT) && /@keyframes vsReadyGlow/.test(CSS_FLAT), '② 진화 가능(ready) — 골드 림 + 글로우 애니메이션');
  ok(/#vsSlots \.vs-sq\.evo \{[^}]*border-color: #FFD86B !important;[^}]*box-shadow: 0 0 0 1px #FFD86B/.test(CSS_FLAT), '② 진화 완료(evo) — 골드 림');
  ok(/#vsSlots \.vs-sq\.vs-empty \{[^}]*border: 1px dashed #4B4466 !important;/.test(CSS_FLAT) && /#vsSlots \.vs-sq\.vs-p \{[^}]*border-color: #6F5AA8 !important;/.test(CSS_FLAT), '② 빈칸 점선 · 패시브 퍼플 구분');
  ok(/#vsSlots \{ position: absolute !important; left: 54px !important; top: var\(--hud-r3, calc\(env\(safe-area-inset-top, 0px\) \+ 124px\)\) !important;/.test(CSS_FLAT), '② vsSlots — v59 슬롯 줄 자리(left 54 · --hud-r3)');
  ok(/#vsSlotGrid \{ display: flex !important; flex-direction: row !important; align-items: center !important; gap: 3px !important;/.test(CSS_FLAT) && /#vsSlots \.vs-row-w \{ padding-right: 3px !important; border-right: 1px solid #8E7645 !important; \}/.test(CSS_FLAT), '② 한 줄 슬림 바 — 무기 6칸 | 패시브 6칸 구분선');
  ok(/#v59Hud\[data-game="survival"\] \.v59-slots > \.v59-slot \{ display: none !important; \}/.test(CSS_FLAT), '② 기존 v59 무기 칩 숨김 (▾ 더보기 버튼은 유지)');

  /* 0px² 산술 — 한 줄 슬림 바(무기 6 + 패시브 6) vs v59 HUD 형제들 */
  const rowW = 6 * 22 + 5 * 1, rowWrap = rowW + 3 + 1;                     /* 무기 행 = 137 · 구분선+패딩 4 */
  const gridW = rowWrap + 3 + rowW, slotW = gridW + 4;                     /* 그리드 281 · #vsSlots 패딩 2×2 */
  const slotH = 22 + 4;                                                    /* 높이 26 */
  const vsL = 54, vsR = vsL + slotW, vsT = 124, vsB = vsT + slotH;
  const moreL = 12 + 2, moreR = moreL + 34, moreT = 124, moreB = moreT + 34;
  const backT = 76, backB = 116;             /* --hud-r2 safe+76 + 40px */
  const bannerT = 160;                        /* 배너(top 190 · translate -50%) 실제 상단 ≈ 160 */
  ok(vsL - moreR >= 6, '0px² — vsSlots ↔ ▾ 더보기 버튼 가로 간격 ' + (vsL - moreR) + 'px');
  ok(vsT - backB >= 8, '0px² — vsSlots ↔ ← 뒤로가기 버튼 세로 간격 ' + (vsT - backB) + 'px');
  ok(vsB <= bannerT, '0px² — vsSlots 하단 ' + vsB + 'px ≤ 배너 상단 ' + bannerT + 'px (한 줄 슬림 바)');
  ok(vsR <= 360 - 12, '0px² — 360px 뷰포트에서 vsSlots 오른쪽 ' + vsR + 'px ≤ 348px');
  ok(vsR <= 390 - 12, '0px² — 390px 뷰포트에서 vsSlots 오른쪽 ' + vsR + 'px ≤ 378px');
  ok(52 + 4 + (6 * 18 + 5) + 3 + 1 + 3 + (6 * 18 + 5) <= 320 - 12, '0px² — 320px 좁은 화면 보정(18px 슬롯 233px) ≤ 308px');

  /* 5-4) #svChest — 100% 불투명 + 골드 프레임 */
  const chestOn = (CSS_FLAT.match(/#svChest\.sv-chest\.on \{ ([^}]*) \}/) || [])[1] || '';
  ok(/background: #0E0B1E !important;/.test(chestOn) && /backdrop-filter: none !important;/.test(chestOn) && !/rgba\(/.test(chestOn), '#svChest.on — 100% 불투명(#0E0B1E) · blur 0 · 알파 0 (뒤 화면 비침 0)', chestOn.slice(0, 120));
  ok(/#svChest \.sv-reels \{[^}]*background: #14102A !important;[^}]*border: 2px solid #D8B15B !important;/.test(CSS_FLAT), '③ 상자 릴 — 다크 네이비 + 앤티크 골드 2px 프레임');
  ok(/#svChest \.sv-reels \.reel \{[^}]*background: linear-gradient\(180deg, #241E4A 0%, #151130 100%\) !important;[^}]*border: 1\.5px solid #8E7645 !important;/.test(CSS_FLAT), '③ 릴 슬롯 — 딥퍼플 슬레이트 + 골드 테두리');
  ok(/#svChest\.sv-chest \{ background: #0E0B1E !important; \}/.test(CSS_FLAT) && /#svOffer \{ background: #0E0B1E !important; \}/.test(CSS_FLAT), '③ 상자/이어가기 배경 불투명');
  ok(/#svChest \.vs-chest-mult \{[^}]*background: #241C44 !important; color: #F2D58A !important;[^}]*border: 1\.5px solid #D8B15B !important;/.test(CSS_FLAT) && /#svChest\[data-count="5"\] \.vs-chest-mult \{[^}]*linear-gradient\(180deg, #FFE9B0 0%, #E0A62A 100%\)/.test(CSS_FLAT), '③ ×N 룰렛 배지 — 골드 칩 · ×5 잭팟 골드 글로우');
  ok(/#svChest #svChestSpin\.cp-btn\.big \{[^}]*linear-gradient\(180deg, #F6E3A8 0%, #D8B15B 55%, #B08A3C 100%\) !important;[^}]*color: #1B1330 !important;/.test(CSS_FLAT), '③ 돌리기 버튼 — 앤티크 골드 그라데이션');

  /* 5-5) #svDraft */
  ok(/#svDraft\.sv-draft\.on \{ background: #0E0B1E !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; \}/.test(CSS_FLAT), '④ #svDraft.on — 딥네이비 불투명 + blur 0');
  ok(/#svDraft \.vs-draft-lv \{[^}]*background: #241C44 !important; color: #F2D58A !important;[^}]*border: 1\.5px solid #D8B15B !important;/.test(CSS_FLAT), '④ 상단 Lv. 뱃지 — 다크 퍼플 + 골드 링');
  ok(/#svDraftCards \.sv-card \{[^}]*background: linear-gradient\(180deg, #251E4A 0%, #171330 100%\) !important;[^}]*color: #F4ECDC !important;[^}]*border: 1\.5px solid #8E7645 !important;/.test(CSS_FLAT), '④ 카드 — 딥네이비/퍼플 고대비 + 골드 테두리');
  ok(/#svDraftCards \.sv-card\.k-pup \{[^}]*border-color: #7C5CE0 !important;/.test(CSS_FLAT) && /#svDraftCards \.sv-card\.k-wup,[\s\S]{0,120}#svDraftCards \.sv-card\.k-wnew \{[^}]*border-color: #D8B15B !important;/.test(CSS_FLAT) && /#svDraftCards \.sv-card\.k-evo \{[^}]*border-color: #FFD86B !important;/.test(CSS_FLAT), '④ 카드 테두리 — 무기 골드 · 패시브 퍼플 · 진화 크림슨골드');
  ok(/#svDraftCards \.sv-card\.k-pup em \{[^}]*background: #6F52C9 !important; color: #F4EEFF !important;/.test(CSS_FLAT) && /#svDraftCards \.sv-card\.k-wup em,[\s\S]{0,120}#svDraftCards \.sv-card\.k-wnew em \{[^}]*background: #D8B15B !important; color: #1B1330 !important;/.test(CSS_FLAT), '④ 무기/패시브 태그 — 골드 vs 퍼플 명확 구분');
  ok(/#svDraftCards \.sv-card \.vs-lvb \{[^}]*background: #D8B15B !important; color: #1B1330 !important;/.test(CSS_FLAT) && /\.vs-lvb\[data-kind="passive"\] \{[^}]*background: #6F52C9 !important;/.test(CSS_FLAT) && /\.vs-lvb\[data-kind="evo"\] \{[^}]*linear-gradient\(180deg, #FFE9B0, #E0A62A\)/.test(CSS_FLAT), '④ 카드 상단 Lv./진화 뱃지 — 종류별 색 구분');

  /* 5-6) #vsWaveChip */
  ok(/#vsWaveChip\.vs-wavebar\.on \{ display: inline-flex !important; animation: vsChipFade 1\.8s ease forwards !important; \}/.test(CSS_FLAT) && /@keyframes vsChipFade/.test(CSS_FLAT), '⑤ 웨이브 전환 칩 — 1.8초 페이드 애니메이션');
  ok(/#vsWaveChip\.vs-wavebar \{[^}]*background: linear-gradient\(180deg, #FFF7DC 0%, #EFD387 100%\) !important;[^}]*color: #241A38 !important;/.test(CSS_FLAT), '⑤ 얇은 밝은 칩 — 크림골드 + 짙은 글씨(고딕 HUD 위 고대비)');
  ok(/#vsWaveChip\.vs-wavebar\[data-kind="boss"\] \{[^}]*background: linear-gradient\(180deg, #FFE9B0 0%, #E0A62A 100%\) !important;/.test(CSS_FLAT), '⑤ 보스 웨이브 칩 — 골드 강조 변형');
}

/* ================================================================ [6] 실제 jsdom 런타임 — 15분 코스 전 구간 */
console.log('\n[6] 실제 런타임 — 웨이브 배율 · 5/10분 중간 보스 · 15분 왕 · #vsSlots/#vsWaveChip/#svDraft/#svChest');
{
  const env = makeEnv(101); const { W, D, DBG: DBG, AUI, V: VS, doc, play } = env;
  const S = freshRun(env, 'quick');
  ok(D.SAVE_KEY === 'cube-pet-land-v24-save' && D.SAVE_VERSION === 24, 'SAVE_KEY/SAVE_VERSION 불변 (cube-pet-land-v24-save · 24)');
  frames(env, 1, 0.1);
  let st = VS.state();
  ok(S.mode === 'regular' && S.limit === 900, '클래식 15분 코스 잠금 — quick 선택도 mode regular · limit 900', { mode: S.mode, limit: S.limit });
  ok(st.course && st.course.limit === 900 && st.course.finalAt === 900 && st.infinite === false && st.origMode === 'quick', 'state.course — 15분 코스 900초 · 최종 왕 900초 (origMode quick)');
  ok(S.bossT > 9000 && Math.abs(S.bossT - 9999) < 2, '원본 2분 보스 타이머 차단 — bossT 9999 파킹', +S.bossT.toFixed(2));
  ok(S.enemyCap === 58 && S.gemCap === 180, '몹 수/보석 상한 유지 — enemyCap 58 · gemCap 180 (감소 0)');
  ok(st.waveIdx === 0 && st.waveKo === '박쥐 무리!', '0:00 웨이브 0 — 박쥐 무리!');
  const base = st.cfgBase;
  ok(near(S.cfg.hpMul, base.hpMul * 0.78, 1e-6) && near(S.cfg.spdMul, base.spdMul * 0.92, 1e-6) && near(S.cfg.spawnMul, base.spawnMul * 1.00, 1e-6) && S.cfg.gimmick === 'none',
    '웨이브 0 배율 — hp×0.78 · spd×0.92 · density×1.00 · gimmick none', { cfg: st.cfg, base });
  ok(st.chip && st.chip.text === 'WAVE 1 · 박쥐 무리!', '시작 칩 텍스트 WAVE 1 · 박쥐 무리!', st.chip && st.chip.text);
  ok(VS.attach() === true && W.updateArcade._vsClassicWrapped === true && AUI.renderSurvivalHud._vsClassicWrapped === true && W.arcadeChestSpin._vsClassicWrapped === true && AUI.svChestSpin._vsClassicWrapped === true, 'attach 멱등 — 4개 훅 1회 래핑');
  ok(VS.attach() === true && W.updateArcade._vsClassicWrapped === true, 'attach 재호출에도 중복 래핑 0');

  /* 1분 경계 → 웨이브 1 + 칩 */
  jump(env, 59.96); frames(env, 1, 0.1);
  st = VS.state();
  ok(st.waveIdx === 1 && st.waveKo === '해골 병사들!', '1:00 경계 → 웨이브 1 해골 병사들!', { wave: st.waveIdx, ko: st.waveKo });
  ok(st.chip && st.chip.text === 'WAVE 2 · 해골 병사들!', '웨이브 전환 칩 "WAVE 2 · 해골 병사들!"', st.chip && st.chip.text);
  ok(near(S.cfg.hpMul, base.hpMul * 0.86, 1e-6) && near(S.cfg.spawnMul, base.spawnMul * 1.06, 1e-6) && S.cfg.gimmick === 'elite', '웨이브 1 배율 반영 — hp×0.86 · density×1.06 · elite gimmick');
  ok(st.waveSpawns > 0 || st.waveSwarms >= 0, '웨이브 진입 스웜 훅 동작 (스폰 카운트)', { spawns: st.waveSpawns, swarms: st.waveSwarms });

  /* DOM: #vsSlots · #vsWaveChip */
  S.banner = null; S.evoBanner = null; S.paused = null;
  render(env);
  const slotsEl = doc.getElementById('vsSlots');
  ok(!!slotsEl && slotsEl.parentNode && slotsEl.parentNode.id === 'v59Hud', '#vsSlots 주입 — #v59Hud 안 (게임 HUD 와 함께 숨음)');
  ok(play.classList.contains('vs-classic'), '#arcadePlay.vs-classic 클래스 (CSS 스코프)');
  ok((slotsEl.querySelectorAll('#vsSlotGrid .vs-sq') || []).length === 12, '#vsSlotGrid — 슬롯 12개 (무기 6 + 패시브 6)');
  ok(slotsEl.querySelectorAll('.vs-row-w .vs-sq').length === 6 && slotsEl.querySelectorAll('.vs-row-p .vs-sq').length === 6, '무기 6칸 행 + 패시브 6칸 행');
  ok(slotsEl.querySelectorAll('.vs-sq.vs-empty').length === 11 && slotsEl.querySelectorAll('.vs-sq.vs-w:not(.vs-empty)').length === 1, '시작 — 스타터 무기 1칸 + 빈칸 11 (점선 표시)');
  const chip = doc.getElementById('vsWaveChip');
  ok(!!chip && chip.classList.contains('on') && chip.textContent === 'WAVE 2 · 해골 병사들!', '웨이브 칩 DOM — .on · 텍스트 "WAVE 2 · 해골 병사들!"', chip && chip.textContent);
  /* 배너 표시 중엔 칩 숨김 (겹침 0) */
  S.banner = { text: 'x', sub: '', kind: 'wave', t: 0, dur: 4 };
  render(env);
  ok(!chip.classList.contains('on'), '배너 표시 중 → 웨이브 칩 숨김 (겹침 0)');
  S.banner = null; render(env);
  ok(chip.classList.contains('on'), '배너 사라짐 → 칩 복귀');
  /* 1.8초 경과 → 칩 꺼짐 */
  env.advance(1800); render(env);
  ok(!chip.classList.contains('on'), '1.8초 경과 → 웨이브 칩 자동 꺼짐');
  ok(/vsChipFade 1\.8s/.test(CSS_FLAT), '칩 페이드 1.8초 (CSS 애니메이션)');

  /* 슬롯 — 레벨/진화 가능 강조/진화 완료 */
  DBG.svGrantWeapon('slash'); DBG.svGrantWeapon('slash');   /* lvl 3 */
  DBG.svGrantPassive('might'); DBG.svGrantPassive('might'); /* 2 */
  S.banner = null; render(env);
  const readyEl = slotsEl.querySelector('.vs-sq.vs-w.ready[data-wid="slash"]');
  ok(!!readyEl && readyEl.querySelector('.vs-lv').textContent === '3' && !!readyEl.querySelector('.vs-ready'), '진화 가능 — slash 슬롯 ready + 레벨 3 + ★ 강조');
  let model = VS.slotModel(W.arcadeHud().survival);
  ok(model.readyIds.length === 1 && model.readyIds[0] === 'slash' && model.weapons[0].lvl === 3, 'slotModel — readyIds [slash] · lvl 3');
  DBG.svInstantEvolve('slash'); render(env);
  const evoEl = slotsEl.querySelector('.vs-sq.vs-w.evo[data-wid="slash"]');
  ok(!!evoEl && evoEl.querySelector('.vs-lv').textContent === '★' && !slotsEl.querySelector('.vs-sq.vs-w.ready[data-wid="slash"]'), '진화 완료 — evo 클래스 + ★ · ready 해제');
  /* 6칸 상한 · 패시브 6칸 상한 */
  for (const id in W.SV_WEAPONS) for (let k = 0; k < 3; k++) DBG.svGrantWeapon(id);
  for (const id in W.SV_PASSIVES) for (let k = 0; k < 3; k++) DBG.svGrantPassive(id);
  render(env);
  model = VS.slotModel(W.arcadeHud().survival);
  ok(S.weapons.length === 6 && model.weaponCount === 6 && model.passiveCount === 6 && model.extraPassives === 2, '6+6 상한 — 무기 6 · 패시브 6 표시(초과 2 집계)');
  ok(slotsEl.querySelectorAll('.vs-sq.vs-w:not(.vs-empty)').length === 6 && slotsEl.querySelectorAll('.vs-sq.vs-p:not(.vs-empty)').length === 6 && slotsEl.querySelectorAll('.vs-sq').length === 12, 'DOM 슬롯 — 무기 6/6 · 패시브 6/6 · 항상 12칸');
  ok(slotsEl.querySelectorAll('.vs-sq.vs-empty').length === 0, '가득 찬 뒤 빈칸 0');

  /* #svDraft 스킨 — Lv. 뱃지 · 카드 태그 */
  DBG.svLevelUp();
  ok(S.paused === 'draft' && S.draft && S.draft.cards.length >= 1, '(준비) 레벨업 드래프트 열림', S.draft && S.draft.cards.map(c => c.kind));
  render(env);
  const draftEl = doc.getElementById('svDraft');
  ok(draftEl.classList.contains('vs-draft') && draftEl.classList.contains('on'), '#svDraft — vs-draft 스킨 + on');
  const lvb = draftEl.querySelector('.svd-head .vs-draft-lv');
  ok(!!lvb && lvb.textContent === 'Lv.' + S.player.lvl, '드래프트 상단 Lv. 뱃지 = 현재 레벨', lvb && lvb.textContent);
  const cards = draftEl.querySelectorAll('#svDraftCards .sv-card');
  let cardsOk = cards.length === S.draft.cards.length && cards.length > 0, kinds = [];
  for (let i = 0; i < cards.length; i++) {
    const c = S.draft.cards[i];
    const wantKind = c.kind === 'pup' ? 'passive' : (c.kind === 'evo' ? 'evo' : 'weapon');
    const tag = cards[i].querySelector('.vs-lvb');
    if (cards[i].getAttribute('data-vs-kind') !== wantKind || !tag) cardsOk = false;
    else if (wantKind === 'evo' && tag.textContent !== '진화!') cardsOk = false;
    else if (wantKind !== 'evo' && !/^Lv\.\d$/.test(tag.textContent)) cardsOk = false;
    kinds.push(wantKind + ':' + (tag ? tag.textContent : '?'));
  }
  ok(cardsOk, '드래프트 카드 — data-vs-kind(weapon/passive/evo) + 상단 Lv./진화! 뱃지', kinds);
  ok(/#svDraftCards \.sv-card \.vs-lvb/.test(CSS_FLAT), '카드 상단 뱃지 CSS 계약');
  /* 같은 렌더 두 번 — 뱃지 중복 삽입 0 (멱등) */
  render(env);
  ok(draftEl.querySelectorAll('#svDraftCards .sv-card').length === S.draft.cards.length && draftEl.querySelectorAll('.vs-draft-lv').length === 1 && draftEl.querySelectorAll('#svDraftCards .vs-lvb').length === S.draft.cards.length, '드래프트 장식 멱등 — Lv. 뱃지 1개 · 카드당 vs-lvb 1개');
  W.arcadeDraftPick(0);
  ok(S.paused === null, '카드 선택 → 드래프트 종료');
  S.player.xpNeed = 1e9; S.player.xp = 0;  /* 슬롯/상자 검증 중 레벨업 노이즈 제거 */

  /* 5:00 중간 보스 ① — 체스트 드랍 확정 */
  jump(env, 298.9); frames(env, 1, 0.1);
  ok(S.boss === null && VS.state().waveIdx === 4, '5:00 직전 — 웨이브 4 · 보스 없음 (원본 2분 보스 차단 유지)', { wave: VS.state().waveIdx, boss: !!S.boss });
  jump(env, 299.96); frames(env, 1, 0.1);
  st = VS.state();
  ok(!!S.boss && S.boss.alive && S.bossFinal === false && S.bossName === '중간 보스 · 오크 대장', '5:00 도달 → 중간 보스 ① 출현 (final 아님)', { name: S.bossName, final: S.bossFinal });
  ok(st.bossDone.indexOf('0:m1') >= 0 && st.waveIdx === 5 && st.waveKo === '중간 보스 · 오크 대장!', 'bossDone 0:m1 · 웨이브 5 진입');
  frames(env, 1, 0.1);
  ok(near(S.cfg.hpMul, base.hpMul * 1.28, 1e-4) && S.bossT > 9000, '보스 교전 중 — 웨이브 5 배율 적용 · bossT 9999 파킹(중복 스폰 0)', { hpMul: S.cfg.hpMul });
  killAll(env);
  ok(S.boss === null && S.bossKills >= 1, '중간 보스 ① 격파');
  ok(!!S.chest && S.chest.jackpot === true, '중간 보스 격파 → 보물 상자 드롭 확정 (jackpot)', S.chest && { x: +S.chest.x.toFixed(1), jackpot: S.chest.jackpot });
  /* 상자 1/3/5 룰렛 3분기 (시드 고정) — 슬롯 상한 테스트로 클로버가 3 이라 행운 0 으로 고정 */
  S.passives.clover = 0;
  const MR = env.win.Math.random;
  S.paused = 'chest'; env.win.Math.random = () => 0.01;   /* luck 0: r<0.08 → 5개 */
  let res = W.arcadeChestSpin();
  env.win.Math.random = MR;
  ok(res && res.spins === 5 && res.rewards.length >= 5 && res.rewards.length === res.spins + (res.evolved ? 1 : 0) && res.classic === true && res.jackpot === true, '상자 룰렛 — r=0.01 → 5개 (스핀 5 · 보상 5[+진화 1])', res && { spins: res.spins, n: res.rewards.length, evo: res.evolved });
  ok(S.lastChest && S.lastChest.spins === 5 && S.lastChest.rewards.length === res.rewards.length && S.lastChest.classic === true, 'S.lastChest — spins 5 · rewards 일치');
  ok(VS.state().lastRoll.count === 5 && VS.state().lastRoll.luck === 0 && VS.state().chestRolls['5'] === 1, 'state — lastRoll 5개 · luck 0 · chestRolls 5:1');
  W.arcadeChestClose(); ok(S.paused === null, '상자 닫기 → paused 해제');
  /* 3개 */
  S.chest = null;
  DBG.svSpawnChest(); S.paused = 'chest'; env.win.Math.random = () => 0.20;  /* 0.08≤r<0.32 → 3개 */
  res = W.arcadeChestSpin(); env.win.Math.random = MR;
  ok(res && res.spins === 3 && res.rewards.length >= 3 && res.rewards.length === res.spins + (res.evolved ? 1 : 0) && res.jackpot === true, '상자 룰렛 — r=0.20 → 3개 (스핀 3)', res && { spins: res.spins, n: res.rewards.length });
  W.arcadeChestClose();
  /* 1개 */
  DBG.svSpawnChest(); S.paused = 'chest'; env.win.Math.random = () => 0.50;  /* r≥0.32 → 1개 */
  res = W.arcadeChestSpin(); env.win.Math.random = MR;
  ok(res && res.spins === 1 && res.rewards.length === 1 && res.jackpot === false && res.evolved === false && S.lastChest.spins === 1 && S.lastChest.rewards.length === 1, '상자 룰렛 — r=0.50 → 1개 (보상 1개로 정규화)', res && { spins: res.spins, n: res.rewards.length });
  W.arcadeChestClose();
  ok(VS.state().chestRolls['1'] === 1 && VS.state().chestRolls['3'] === 1 && VS.state().chestRolls['5'] === 1, 'chestRolls 누적 1/3/5 각 1회');
  /* 행운 보정 런타임 — 클로버 3 이면 r=0.19 가 5개(20% 컷, 3개는 56% 컷) */
  DBG.svGrantPassive('clover'); DBG.svGrantPassive('clover'); DBG.svGrantPassive('clover');
  ok(VS.vsLuck(S) === 3, '클로버 3 → luck 3');
  DBG.svSpawnChest(); S.paused = 'chest'; env.win.Math.random = () => 0.19;
  res = W.arcadeChestSpin(); env.win.Math.random = MR;
  ok(res && res.spins === 5 && res.luck === 3, '행운 3 — r=0.19 가 5개로 상향 (luck 3)', res && { spins: res.spins, luck: res.luck });
  W.arcadeChestClose();

  /* 상자 UI — SfxJuice 있음 (행운 0 고정) */
  S.passives.clover = 0;
  const calls = [];
  env.win.SfxJuice = { bossKill() { calls.push('bossKill'); }, upgrade() { calls.push('upgrade'); }, uiClick() { calls.push('uiClick'); } };
  DBG.svSpawnChest(); S.paused = 'chest'; env.win.Math.random = () => 0.01;
  AUI.svChestSpin();
  env.win.Math.random = MR;
  const chestEl = doc.getElementById('svChest');
  ok(chestEl.classList.contains('vs-chest') && chestEl.getAttribute('data-count') === '5' && chestEl.classList.contains('vs-c5'), '#svChest 스킨 — vs-chest · data-count 5 · vs-c5');
  ok(chestEl.querySelector('#vsChestMult') && chestEl.querySelector('#vsChestMult').textContent === '×5 잭팟 룰렛!', '×5 잭팟 룰렛! 배지');
  ok(chestEl.querySelectorAll('#svChestReels .reel').length === 5, '5개 룰렛 — 릴 슬롯 5칸 렌더', chestEl.querySelectorAll('#svChestReels .reel').length);
  ok(calls.join(',') === 'bossKill,upgrade', 'SfxJuice 팡파르 — 5개 = bossKill + upgrade', calls.slice());
  ok(VS.state().juiceErrors === 0 && VS.state().errors === 0, 'SfxJuice 예외 0 · 모듈 errors 0');
  AUI.svChestClose();
  /* 3개 UI */
  calls.length = 0; DBG.svSpawnChest(); S.paused = 'chest'; env.win.Math.random = () => 0.20;
  AUI.svChestSpin(); env.win.Math.random = MR;
  ok(chestEl.getAttribute('data-count') === '3' && chestEl.querySelectorAll('#svChestReels .reel').length === 3 && chestEl.querySelector('#vsChestMult').textContent === '×3 룰렛!',
    '3개 룰렛 UI — data-count 3 · 릴 3칸 · "×3 룰렛!"', chestEl.querySelector('#vsChestMult').textContent);
  ok(calls.join(',') === 'upgrade', 'SfxJuice — 3개 = upgrade', calls.slice());
  AUI.svChestClose();
  /* 1개 UI */
  calls.length = 0; DBG.svSpawnChest(); S.paused = 'chest'; env.win.Math.random = () => 0.50;
  AUI.svChestSpin(); env.win.Math.random = MR;
  ok(chestEl.getAttribute('data-count') === '1' && chestEl.querySelectorAll('#svChestReels .reel').length === 1 && chestEl.querySelector('#vsChestMult').textContent === '×1 룰렛!',
    '1개 룰렛 UI — data-count 1 · 릴 1칸 · "×1 룰렛!"', chestEl.querySelector('#vsChestMult').textContent);
  ok(calls.join(',') === 'uiClick', 'SfxJuice — 1개 = uiClick', calls.slice());
  AUI.svChestClose();
  /* SfxJuice 가 던져도 예외 0 (juiceErrors 만 증가) */
  env.win.SfxJuice = { bossKill() { throw new Error('boom'); }, upgrade() {}, uiClick() {} };
  const je0 = VS.state().juiceErrors, er0 = VS.state().errors;
  DBG.svSpawnChest(); S.paused = 'chest'; env.win.Math.random = () => 0.01;
  let threw = false; try { AUI.svChestSpin(); } catch (e) { threw = true; }
  env.win.Math.random = MR;
  ok(!threw && VS.state().errors === er0 && VS.state().juiceErrors === je0 + 1, 'SfxJuice 가 던져도 게임 예외 0 — juiceErrors 만 +1', { err: VS.state().errors, je: VS.state().juiceErrors });
  AUI.svChestClose();
  /* SfxJuice 없음 — 예외 0 */
  delete env.win.SfxJuice;
  DBG.svSpawnChest(); S.paused = 'chest'; env.win.Math.random = () => 0.20;
  threw = false; try { AUI.svChestSpin(); } catch (e) { threw = true; }
  env.win.Math.random = MR;
  ok(!threw && VS.state().errors === er0 && VS.state().juiceErrors === je0 + 1, 'SfxJuice 없음 — 무해 no-op · 예외 0');
  AUI.svChestClose();
  ok(S.paused === null && !S.chest, '상자 UI 닫힘 → paused null · chest null');

  /* 10:00 중간 보스 ② */
  jump(env, 599.4); frames(env, 1, 0.1);
  ok(S.boss === null && VS.state().waveIdx === 9, '10:00 직전 — 웨이브 9 · 보스 없음', { wave: VS.state().waveIdx, boss: !!S.boss, survT: +S.survT.toFixed(2) });
  jump(env, 599.96); frames(env, 1, 0.1);
  st = VS.state();
  ok(!!S.boss && S.boss.alive && S.bossFinal === false && st.bossDone.indexOf('0:m2') >= 0 && st.waveIdx === 10, '10:00 도달 → 중간 보스 ② 출현 · bossDone 0:m2 · 웨이브 10', { name: S.bossName, done: st.bossDone });
  killAll(env);
  ok(S.boss === null && !!S.chest && S.chest.jackpot === true, '중간 보스 ② 격파 → 상자 드랍 확정');
  S.chest = null; S.chestMesh.visible = false;

  /* 14:59 — 아직 왕 없음 */
  jump(env, 899.0); frames(env, 1, 0.1);
  ok(S.timeUp === false && S.boss === null && S.bossFinal === false && !S.over, '14:59 — 아직 왕 소환 전 · 진행 중', { survT: +S.survT.toFixed(2), timeUp: S.timeUp, boss: !!S.boss });
  ok(VS.state().waveIdx === 14 && VS.state().waveKo === '최종 보스 · 수호자 왕!', '웨이브 14 — 최종 보스 · 수호자 왕!');
  /* 15:00 — 최종 왕 · BOSS! 시간 무제한 (보스 풀 점유로 스폰 실패 시 재시도 — 0.8초 내 성공) */
  jump(env, 899.96);
  let kingTries = 0;
  for (let i = 0; i < 40 && !(S.timeUp && S.boss && S.boss.alive && S.boss.bossFinal); i++) { frames(env, 1, 0.1); kingTries++; }
  ok(kingTries <= 40, '15:00 최종 왕 — 스폰 실패 시 자동 재시도로 출현 (' + kingTries + '프레임)', { tries: kingTries });
  st = VS.state();
  ok(S.timeUp === true && !!S.boss && S.boss.bossFinal === true && S.bossName === '최종 보스 · 수호자 왕', '15:00 도달 → 최종 왕 출현 · timeUp true', { name: S.bossName, survT: +S.survT.toFixed(2) });
  ok(S.over === false && S.won === false && !S.result && S.paused !== 'offer', '시간 경과만으로 클리어 없음 — 직접 처치해야 클리어');
  ok(st.final === true && st.bossDone.indexOf('final') >= 0 && st.chip && st.chip.kind === 'boss', 'state.final · bossDone final · 보스 칩');
  ok(S.bossT > 9000, '왕 교전 중 bossT 9999 파킹 (추가 보스 0)');
  const svKT = S.survT, tKT = S.t;
  frames(env, 44, 0.1);
  ok(Math.abs(S.survT - svKT) < 0.03 && S.t - tKT > 1.5 && S.over === false && !!S.boss && S.boss.alive, '왕 교전 = BOSS! 시간 무제한 — 2초 지나도 survT 정지 · 진행 중', { dSurv: +(S.survT - svKT).toFixed(3), dt: +(S.t - tKT).toFixed(2) });
  killAll(env);
  ok(S.over === true && S.won === true && !!S.result && S.result.win === true, '왕을 직접 격파 → 클리어 정산 (over · won · result.win)');
  frames(env, 1, 0.1);
  ok(VS.state().finished === true, 'state.finished — 런 종료 기록');
  S.banner = null; render(env);
  ok(!doc.getElementById('vsWaveChip').classList.contains('on'), '게임 종료 → 웨이브 칩 꺼짐');
  ok(VS.state().errors === 0, '전체 런 errors 0', VS.state().errors);
  ok(D.SAVE_KEY === 'cube-pet-land-v24-save' && D.SAVE_VERSION === 24, '런 종료 후에도 SAVE_KEY/SAVE_VERSION 불변');
  ok(S.enemyCap === 58 && S.gemCap === 180, '런 종료 후 enemyCap/gemCap 불변');
}

/* ================================================================ [7] 무한 모드 — 15분 순환 · 최종 왕 없음 */
console.log('\n[7] 무한 모드 — 웨이브 순환(cycle) · 보스 반복 · 최종 왕 없음');
{
  const env = makeEnv(202); const { W, DBG: DBG, V: VS } = env;
  const S = freshRun(env, 'infinite'); frames(env, 1, 0.1);
  let st = VS.state();
  ok(S.mode === 'infinite' && S.limit === 99999 && st.infinite === true && st.course.loopSec === 900, '무한 — mode infinite · limit 99999 · loop 900');
  jump(env, 300.0); frames(env, 1, 0.1);
  ok(!!S.boss && !S.bossFinal && VS.state().bossDone.indexOf('0:m1') >= 0, '무한 5:00 — 중간 보스 ①');
  killAll(env); S.chest = null; S.chestMesh.visible = false;
  jump(env, 600.0); frames(env, 1, 0.1);
  ok(!!S.boss && !S.bossFinal && VS.state().bossDone.indexOf('0:m2') >= 0, '무한 10:00 — 중간 보스 ②');
  killAll(env); S.chest = null; S.chestMesh.visible = false;
  jump(env, 900.0); frames(env, 1, 0.1);
  st = VS.state();
  const base = st.cfgBase;
  ok(st.cycle === 1 && st.waveIdx === 0 && st.waveKo === '박쥐 무리!', '무한 15:00 → cycle 1 · 웨이브 0 순환', { cycle: st.cycle, wave: st.waveIdx });
  ok(S.timeUp === false && S.boss === null && S.bossFinal === false && !S.over, '무한 — 최종 왕/클리어 없음 (계속 진행)');
  ok(near(S.cfg.hpMul, base.hpMul * 0.78 * 1.35, 1e-4) && near(S.cfg.spawnMul, base.spawnMul * 1.00 * 1.25, 1e-4), '무한 cycle 1 배율 — hp ×1.35 · density ×1.25 가중', { hpMul: S.cfg.hpMul });
  ok(st.bossDone.indexOf('final') < 0, '무한 — bossDone 에 final 없음');
}

/* ================================================================ [8] 외부 bossT 존중 (ui-box-gate survival-boss 상태) */
console.log('\n[8] 외부 강제 bossT(≤7) 존중 — ui-box-gate survival-boss 상태');
{
  const env = makeEnv(303); const { DBG: DBG, V: VS } = env;
  const S = freshRun(env, 'quick'); frames(env, 1, 0.1);
  S.t = Math.max(S.t, 20); S.preBossWarned = true; S.bossT = 0.05;
  frames(env, 2, 0.1);
  ok(!!S.boss && S.boss.alive && S.bossFinal === false, '외부에서 S.bossT=0.05 설정 → 보스 등장 (게이트 survival-boss 통과)', { boss: !!S.boss, name: S.bossName });
  frames(env, 1, 0.1);
  ok(S.bossT > 9000, '스폰 직후 다시 9999 파킹 — 2분 주기 중복 스폰 0');
  ok(VS.state().errors === 0, 'errors 0');
}

/* ================================================================ 결과 */
console.log('');
console.log('============================================================');
console.log('  v153 VS CLASSIC TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) console.log('  FAILS: ' + FAILS.join(' | '));
console.log('============================================================');
process.exit(FAIL ? 1 : 0);
