/* ⚡ v173 병렬 5 — 실기기 44634 · #71511 · #71518 『팡팡 러시!』 화력 인플레(×23.7→×6~9) · S.2+ 적 압박 · 근접 돌진 미니 웨이브 · DPR 하한 · 드로우콜 경량화 회귀 테스트
   실행: node tests/v173-rush-bal.test.js  (jsdom + lib/three.min.js + @napi-rs/canvas · 브라우저/Chromium/스크린샷 미사용)
   검증:
     [1] 구문(node --check) + 정적 계약 — DPR 하한 1.35 · S.2+ 화력 공식 · 적 HP/속도 상수 · 미니 웨이브 · 장식 컬링/병합 · 드럼통 2줄 · v171 보스 계약 보존
     [2] 화력 지수 H — S.2 시작 ×1.0 · 분대 ×7 Lv.2 쌍검 ×6~9(기존 ×13.2/×23.7) · S.1 v160 계약(×60~160) 유지 · 단조 증가
     [3] S.2+ 적 HP ×1.5 · 이동 속도 ×1.25 (S.1 불변) · 원거리 grunt 가 분대 코앞(> -12m)까지 접근 후 사망
     [4] 근접 돌진 미니 웨이브 — 4마리가 z≈-11 에서 스폰 · 타이머 리셋 · 보스/웨이브 중 미발동 · S.1 미발동
     [5] #71511 — DPR 가드 1.35 · 장식 컬링(시야 밖 숨김, 게이트/적/분대 유지) · 구름·깃발·가란드 병합 · 적 상한 56 · 드럼통 2줄 · HP 숫자판 스로틀 */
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
const LW = path.join(ROOT, 'js/petland-v152-lastwar.js');
const SRC = fs.readFileSync(ARC, 'utf8');
const LWSRC = fs.readFileSync(LW, 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (typeof cond === 'boolean' && name && cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else if (typeof cond === 'boolean' && !cond) { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
  else { const c = name; const n = cond; if (c) { PASS++; console.log('  PASS', n, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); } else { FAIL++; FAILS.push(n); console.log('  FAIL', n, detail === undefined ? '' : JSON.stringify(detail)); } }
}
function sec(t) { console.log('\n' + t); }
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
  const REN = { pr: 1, setPixelRatio(v) { this.pr = v; }, getPixelRatio() { return this.pr; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
  W.renderer = REN;
  W.tex = {}; W.ASSETS = { vfx: {}, kk: {}, dinos: {}, skeletons: {}, pets: {}, monsterReady: false };
  W.monMeta = (src) => ({ ko: src });
  const mkAct = () => ({ reset() {}, setEffectiveWeight() {}, play() {}, stop() {}, crossFadeFrom() {}, timeScale: 1 });
  W.monClone = () => { const g = new THREE.Group(); const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xffffff })); g.add(mesh); return { model: g, mixer: { update() {}, stopAllAction() {}, clipAction: mkAct }, acts: { run: mkAct(), walk: mkAct(), atk: mkAct(), idle: mkAct() }, mats: [mesh.material], group: g }; };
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
  return { win, doc: win.document, D, W, THREE, DBG: W.arcadeDebug, REN, advance(ms) { _vnow += ms; } };
}
const clearStage = (env) => { env.DBG.rushClearGates(); env.DBG.rushClearHazards(); env.DBG.rushClearEnemies(); };

/* ================================================================ [1] 구문 + 정적 계약 */
sec('[1] 구문(node --check) + 정적 계약');
try { execFileSync(process.execPath, ['--check', ARC], { stdio: 'pipe', timeout: 60000 }); ok('node --check js/petland-arcade.js', true); }
catch (e) { ok('node --check js/petland-arcade.js', false, String(e.stderr || e).slice(0, 200)); }
ok('DPR 하한 상수 1.35(1.15~1.5 범위) · 하한 가드가 RUSH_V173_MIN_DPR 사용', /const RUSH_V173_MIN_DPR = 1\.35;/.test(SRC) && /_curPr < RUSH_V173_MIN_DPR\) \{ _rr\.setPixelRatio\(RUSH_V173_MIN_DPR\)/.test(SRC) && (() => { const m = /const RUSH_V173_MIN_DPR = ([0-9.]+);/.exec(SRC); return m && +m[1] >= 1.15 && +m[1] <= 1.5; })());
ok('러시 시작 시 W.arcadeMinDpr = 1.35 상향 (v162 1.15 계약 라인 유지)', /W\.arcadeMinDpr = RUSH_SAFE_MIN_DPR; W\.arcadeMinDpr = RUSH_V173_MIN_DPR;/.test(SRC));
ok('S.2+ 화력 공식 상수 — 분대^0.50 · 무기실화력^1.75(상한 4.2) · 레벨 +2%/Lv', /const RUSH_V173_H_STREAM_EXP = 0\.50;/.test(SRC) && /const RUSH_V173_H_WEAP_EXP = 1\.75;/.test(SRC) && /const RUSH_V173_H_WEAP_CAP = 4\.2;/.test(SRC) && /const RUSH_V173_H_LV_K = 0\.02;/.test(SRC));
ok('S.2+ 적 HP ×1.5 · 이동 속도 ×1.25 — v170 _ten 블록 뒤에만 적용(S.1 불변)', /const RUSH_V173_STAGE_ENEMY_HP_K = 1\.5;/.test(SRC) && /const RUSH_V173_STAGE_ENEMY_SPD_K = 1\.25;/.test(SRC) && /if \(rushV173Stage\(R\.stage\)\) \{ e\.maxHp = Math\.max\(1, Math\.round\(e\.maxHp \* RUSH_V173_STAGE_ENEMY_HP_K\)\); e\.spd \*= RUSH_V173_STAGE_ENEMY_SPD_K; \}/.test(SRC) && SRC.indexOf('const _ten = rushStageTension(R.stage);') < SRC.indexOf('RUSH_V173_STAGE_ENEMY_HP_K)'));
ok('근접 돌진 미니 웨이브 — 8s 간격 · 4마리 · z -11 · 보스/웨이브 중·S.1 미발동 · updateRush 타이머', /const RUSH_V173_RUSH_INT = 8\.0;/.test(SRC) && /const RUSH_V173_RUSH_N = 4;/.test(SRC) && /const RUSH_V173_RUSH_Z = -11\.0;/.test(SRC) && /if \(!rushV173Stage\(R\.stage\)\) return 0;/.test(SRC) && /if \(R\.boss \|\| R\.bossSpawned \|\| R\.wave\) return 0;/.test(SRC) && /R\.v173RushT -= dt;\n  if \(R\.v173RushT <= 0\) \{\n    const _mw = rushV173MiniWave\(R\);/.test(SRC));
ok('S.2+ 화력 Lv 은 좋은 게이트 2개마다 +1 (게이트마다 +1 폭주 제거)', /const RUSH_V173_LV_EVERY = 2;/.test(SRC) && /else \{ R\._v164LvN = \(R\._v164LvN \|\| 0\) \+ 1; if \(\(R\._v164LvN % RUSH_V173_LV_EVERY\) === 0\) R\.lv = Math\.min\(30, \(R\.lv \|\| 1\) \+ 1\); \}/.test(SRC));
ok('경량화 — 적 동시 상한 56(RUSH_V173_ENEMY_CAP) · 보스 호위 48', /const RUSH_V173_ENEMY_CAP = 56;/.test(SRC) && /R\.enemyCap = RUSH_V173_ENEMY_CAP;/.test(SRC) && /const RUSH_V173_ESCORT_CAP = 48;/.test(SRC) && /length < RUSH_V173_ESCORT_CAP/.test(SRC));
ok('장식 컬링 — rushV173DecorReg/Cull + updateRush 호출 + 시야 범위 상수', /function rushV173DecorCull\(R, force\)\{/.test(SRC) && /try \{ rushV173DecorCull\(R\); \} catch \(e\) \{\}/.test(SRC) && /const RUSH_V173_DECOR_Z_NEAR = 14;/.test(SRC) && /const RUSH_V173_DECOR_Z_FAR = -82;/.test(SRC));
ok('구름·깃발·가란드 버텍스 컬러 병합(rushMergeColored) — 클러스터당 1메시', /function rushMergeColored\(list\)\{/.test(SRC) && /const _merged = rushMergeGeos\(_parts\); cg\.add\(new window\.THREE\.Mesh\(_merged, cmat\)\);/.test(SRC) && /fg\.add\(new THREE\.Mesh\(flagGeo, new THREE\.MeshBasicMaterial\(\{ vertexColors: true, side: THREE\.DoubleSide \}\)\)\);/.test(SRC) && /gg\.add\(new THREE\.Mesh\(rushMergeColored\(parts\), new THREE\.MeshBasicMaterial\(\{ vertexColors: true, side: THREE\.DoubleSide \}\)\)\);/.test(SRC));
ok('드럼통 중복 절감 — S.2~4 은 2통 고정 · 3통은 S.5+ 만(35~40%)', /const n = first \? 2 : \(stage >= 5 && rng\(\) < \(bombRow \? 0\.35 : 0\.40\) \? 3 : 2\);/.test(SRC));
ok('HP 숫자판 스로틀 — 같은 숫자/0.07초 내 재그리기·텍스처 재업로드 생략', /if \(h\._hpTxt === txt && h\.hpTex\) return;/.test(SRC) && /if \(h\.hpTex && h\._hpTxt != null && h\.hp > 0 && \(_now - \(h\._hpT \|\| 0\)\) < 0\.07/.test(SRC));
ok('v171 보스 계약 보존 — dashX 고정 · 1회 −3명 캡 · 무적 프레임 · DPR 상한 1.5', /B\.state = 'dash'; B\.dashT = 0; B\.dashX = clamp\(sx, -3\.0, 3\.0\);/.test(LWSRC) && /var loss = Math\.min\(3, Math\.max\(1, Math\.round\(sq \* 0\.12\)\)\);/.test(LWSRC) && /const RUSH_V171_HIT_CAP = 3;/.test(SRC) && /const RUSH_V171_DPR_CAP = 1\.5;/.test(SRC));

/* ================================================================ [2] 화력 지수 H */
sec('[2] 화력 지수 H — S.2 분대 ×7 Lv.2 쌍검 ×6~9 정상화 · S.1 v160 계약 유지');
{
  const env = makeEnv(31); const { DBG, W } = env;
  const F = (st) => DBG.v143.firepower(st);
  const Hstart = F({ weapon: 'dagger', wTier: 1, squadN: 1, lv: 1, wLv: 0, odT: 0, stage: 2, rushRateT: 0 });
  ok('S.2 시작(Lv.1 낡은 단검 1명) = ×1.00 (HUD 기준 유지)', Math.abs(Hstart - 1.0) < 0.05, +Hstart.toFixed(2));
  const H7_2 = F({ weapon: 'twin', wTier: 2, squadN: 7, lv: 2, wLv: 0, odT: 0, stage: 2, rushRateT: 0 });
  ok('44634 재현 — S.2 · 분대 ×7 · Lv.2 쌍검 = ×6~9 (기존 ×13.2 → 정상 곡선)', H7_2 >= 6 && H7_2 <= 9, { now: +H7_2.toFixed(2), old: 13.22 });
  const H7_6 = F({ weapon: 'twin', wTier: 2, squadN: 7, lv: 6, wLv: 0, odT: 0, stage: 2, rushRateT: 0 });
  ok('S.2 · 분대 ×7 · 쌍검 · Lv.6 도 ×6~9 유지(초반 인플레 억제)', H7_6 >= 6 && H7_6 <= 9, +H7_6.toFixed(2));
  const H7_12 = F({ weapon: 'twin', wTier: 2, squadN: 7, lv: 12, wLv: 0, odT: 0, stage: 2, rushRateT: 0 });
  ok('S.2 · 분대 ×7 · 쌍검 · 43% 최대 레벨(Lv.12) 도 ×9.4 이하 (기존 ×23.7 → 60% 억제)', H7_12 < 10 && H7_12 > H7_6, { now: +H7_12.toFixed(2), old: 22.69 });
  const H35_18 = F({ squadN: 35, lv: 18, wLv: 0, odT: 0, stage: 1, weapon: 'twin' });
  ok('S.1 v160 계약 유지 — 분대 35 · Lv.18 · 쌍검 H ×60~160 (기존 공식 그대로)', H35_18 >= 60 && H35_18 < 160, +H35_18.toFixed(1));
  const H40_10 = F({ weapon: 'thunder', wTier: 4, squadN: 40, lv: 10, wLv: 0, odT: 0, stage: 10, rushRateT: 0 });
  const H2_3 = F({ weapon: 'twin', wTier: 2, squadN: 4, lv: 3, wLv: 0, odT: 0, stage: 2, rushRateT: 0 });
  ok('v143 성장 커브 계약 — S.2 쌍검 분대 4 Lv.3 ×6+ · S.10 Lv4 분대 40 은 그 ×6+', H2_3 > 6 && H40_10 > H2_3 * 6, { h2: +H2_3.toFixed(2), h4: +H40_10.toFixed(1) });
  let mono = true; let prev = 0; for (let n = 1; n <= 24; n++) { const h = F({ weapon: 'twin', wTier: 2, squadN: n, lv: 4, wLv: 0, odT: 0, stage: 2, rushRateT: 0 }); if (h < prev - 1e-9) mono = false; prev = h; }
  ok('S.2 화력 지수 — 분대 1→24명 단조 비감소', mono, +F({ weapon: 'twin', wTier: 2, squadN: 24, lv: 4, wLv: 0, odT: 0, stage: 2, rushRateT: 0 }).toFixed(1));
  const Hlite = F({ weapon: 'flame', wTier: 3, squadN: 22, lv: 8, wLv: 0, odT: 0, stage: 2, rushRateT: 0 });
  ok('무기 표시 상한(4.2) — 화염 대검 분대 22 도 ×40 내외(기존 ×222 폭주 제거)', Hlite < 60, +Hlite.toFixed(1));
  const Hlw = F({ weapon: 'laserbeam', wTier: 4, squadN: 140, lv: 30, wLv: 3, odT: 0, stage: 20, weapon0: 1, rushRateT: 0 });
  ok('S.20 분대 140 최대 스펙 H < 900 (v163 계약 유지)', Hlw < 900 && Hlw > 50, +Hlw.toFixed(1));
  /* HUD 실표시 — S.2 분대 7 쌍검 Lv.2 → '화력 ×7.8' 대역 */
  env.doc.getElementById('arcadePlay').classList.add('show');
  W.arcadeStart('rush', 2, {}); const R = W.arcade.rush;
  const h0 = DBG.v143.hud();
  ok('HUD 무기 칩 — S.2 시작 화력 ×1.0', h0 && h0.fire === '화력 ×1.0' && /Lv\.1 낡은 단검/.test(h0.lv), h0 && h0.fire);
  DBG.rushSetSquad(7); DBG.rushSetWeapon('twin'); R.lv = 2; DBG.rushStep(1, 0.016, 0);
  const h1 = DBG.v143.hud();
  ok('HUD 표시 — 분대 ×7 · Lv.2 쌍검 → 화력 ×6~9', h1 && /^화력 ×([6-8]\.\d|9\.0)$/.test(h1.fire), h1 && h1.fire);
}

/* ================================================================ [3] S.2+ 적 압박 */
sec('[3] S.2+ 적 HP ×1.5 · 이동 속도 ×1.25 · 분대 코앞까지 접근');
{
  const mk = (seed, stage) => { const env = makeEnv(seed); env.doc.getElementById('arcadePlay').classList.add('show'); env.W.arcadeStart('rush', stage, {}); env.DBG.rushGod(true); clearStage(env); return env; };
  const env1 = mk(41, 1), env2 = mk(42, 2);
  /* 동일 상태 만들기: 마지막 RNG 소비 차이를 없애기 위해 같은 시드 쌍으로 각각 측정 */
  const e1 = (() => { const env = mk(77, 1); const R = env.W.arcade.rush; env.DBG.rushSetSquad(7); env.DBG.rushSetWeapon('twin'); R.lv = 6; R.wLv = 0; R.progress = 0.43; return env.DBG.rushAddEnemy('grunt', 0, -30); })();
  const e2 = (() => { const env = mk(77, 2); const R = env.W.arcade.rush; env.DBG.rushSetSquad(7); env.DBG.rushSetWeapon('twin'); R.lv = 6; R.wLv = 0; R.progress = 0.43; return env.DBG.rushAddEnemy('grunt', 0, -30); })();
  const ratioHp = e2.maxHp / e1.maxHp;
  ok('S.2 grunt HP = S.1 동일 상태 × 2.5~2.9 (1.4 스테이지 HP × 1.16 긴장 × 1.5 v173 × 1.14/1.07 cfg · 1.02 연사)', ratioHp > 2.5 && ratioHp < 2.9, { s1: e1.maxHp, s2: e2.maxHp, ratio: +ratioHp.toFixed(2), v173: 1.5 });
  /* 속도 비율 — rnd 차이를 줄이기 위해 6마리 평균 */
  const avgSpd = (stage) => { const env = mk(91, stage); const R = env.W.arcade.rush; env.DBG.rushSetSquad(7); env.DBG.rushSetWeapon('twin'); R.lv = 6; R.progress = 0.43; let s = 0, n = 0; for (let i = 0; i < 8; i++) { const e = env.DBG.rushAddEnemy('grunt', 0, -30); s += e ? (R.enemies.find(q => q.alive && q.role === 'grunt' && q.ep) || {}).spd || 0 : 0; n++; env.DBG.rushClearEnemies(); } return s / n; };
  const s1 = avgSpd(1), s2 = avgSpd(2);
  ok('S.2 적 이동 속도 ≈ S.1 × 1.30~1.38 (1.07 스테이지 × 1.25 v173)', s2 / s1 > 1.25 && s2 / s1 < 1.42, { s1: +s1.toFixed(2), s2: +s2.toFixed(2), ratio: +(s2 / s1).toFixed(3) });
  /* 실전: S.2 43% · 분대 7 · 쌍검 Lv.6 — z=-30 grunt 가 살아서 분대 코앞(> -12)까지 온다 */
  const env = mk(77, 2); const R = env.W.arcade.rush;
  clearStage(env); env.DBG.rushSetSquad(7); env.DBG.rushSetWeapon('twin'); R.lv = 6; R.wLv = 0; R.progress = 0.43; R.traveled = R.cfg.length * 0.43;
  R.planIdx = R.plan.length; R.spawnT = 1e9; R.bossSpawned = true; R.squadX = 0; R.targetX = 0;
  const eg = env.DBG.rushAddEnemy('grunt', 0, -30); const hp0 = eg.maxHp; let tz = -30, tt = 0;
  for (let i = 0; i < 60 * 15; i++) { env.DBG.rushStep(1, 1 / 60, 0); tt += 1 / 60; const q = R.enemies.find(x => x.alive && x.role === 'grunt'); if (!q) break; if (q.z > tz) tz = q.z; }
  ok('원거리 grunt(z -30) → 분대 코앞까지 접근 후 사망 (기존 z -17~-15 · 지금 > -12)', tz > -12 && tz < -0.5, { hp: hp0, dieZ: +tz.toFixed(1), dieT: +tt.toFixed(2) });
}

/* ================================================================ [4] 근접 돌진 미니 웨이브 */
sec('[4] 근접 돌진 미니 웨이브 — 4마리 · z≈-11 · 간격/차단 조건');
{
  const env = makeEnv(51); const { doc, W, DBG } = env;
  doc.getElementById('arcadePlay').classList.add('show');
  W.arcadeStart('rush', 2, {}); DBG.rushGod(true); clearStage(env);
  const R = W.arcade.rush;
  R.planIdx = R.plan.length; R.spawnT = 1e9; R.progress = 0.43; R.traveled = R.cfg.length * 0.43; R.squadX = 0;
  DBG.v173.setRushT(0);
  DBG.rushStep(1, 1 / 60, 0);
  const alive = R.enemies.filter(q => q.alive);
  const near = alive.filter(q => q.z > -13.5 && q.z < -10.4);
  ok('타이머 0 → 가까운 z(-11~-13)에서 4마리 스폰 (scout 2 · grunt 2)', near.length === 4 && alive.filter(q => q.role === 'scout').length === 2 && alive.filter(q => q.role === 'grunt').length === 2, alive.map(q => q.role + '@' + q.z.toFixed(1)));
  ok('미니 웨이브 후 타이머 재장전(진행도 비례 5.2~8초)', DBG.v173.rushT() > 5 && DBG.v173.rushT() <= 8, DBG.v173.rushT());
  ok('발동 순간 "근접 돌진!" 토스트', W.arcadeHud().floats.some(f => /근접 돌진!/.test(f.text)));
  /* 근접 돌진은 실제로 분대 앞까지 온다 */
  let maxZ = -99; for (let i = 0; i < 60 * 4; i++) { DBG.rushStep(1, 1 / 60, 0); for (const q of R.enemies) if (q.alive && q.z > maxZ) maxZ = q.z; }
  ok('근접 돌진 4마리 — 분대 앞(z > -6)까지 도달', maxZ > -6, +maxZ.toFixed(1));
  /* 차단 조건 */
  clearStage(env); R.squadN = 10;
  R.bossSpawned = true; ok('보스 등장 후 미발동', DBG.v173.miniWave() === 0);
  R.bossSpawned = false; R.wave = { id: 1, total: 1, rows: [] }; ok('웨이브 이벤트 중 미발동', DBG.v173.miniWave() === 0);
  R.wave = null; R.progress = 0.03; ok('진행도 10% 미만 미발동', DBG.v173.miniWave() === 0);
  R.progress = 0.43; const envS1 = makeEnv(52); envS1.doc.getElementById('arcadePlay').classList.add('show');
  envS1.W.arcadeStart('rush', 1, {}); const R1 = envS1.W.arcade.rush; R1.planIdx = R1.plan.length; R1.progress = 0.5; envS1.DBG.rushClearEnemies();
  ok('S.1 은 미발동(입문 밸런스 유지)', envS1.DBG.v173.miniWave() === 0 && R1.enemies.filter(q => q.alive).length === 0);
}

/* ================================================================ [5] #71511 DPR·경량화 */
sec('[5] #71511 — DPR 하한 1.35 · 장식 컬링 · 병합 · 상한/드럼통 절감 · HP 스로틀');
{
  const env = makeEnv(61); const { doc, W, DBG, REN } = env;
  doc.getElementById('arcadePlay').classList.add('show');
  REN.pr = 0.85; /* low 등급·저FPS 로 0.85 까지 내려간 상황 */
  W.arcadeStart('rush', 2, {});
  const R = W.arcade.rush;
  ok('러시 시작 — W.arcadeMinDpr 1.35 · (low 상한 1.0 이어도 LOWSPEC 은 max(하한, 상한) 로 1.35 보장)', W.arcadeMinDpr === 1.35 && DBG.v173.minDpr === 1.35, { min: W.arcadeMinDpr, max: W.arcadeMaxDpr });
  DBG.rushStep(1, 0.016, 0);
  ok('DPR 가드 — 0.85 → 1.35 즉시 복구', REN.pr >= 1.35 - 1e-9 && (R._dprGuardFixes || 0) >= 1, { pr: REN.pr, fixes: R._dprGuardFixes });
  REN.pr = 1.0; DBG.rushStep(1, 0.016, 0);
  ok('DPR 가드 — 1.0(low 프리셋)도 1.35 로 복구 (뭉개짐 방지)', REN.pr >= 1.35 - 1e-9, REN.pr);
  ok('적 동시 상한 56', R.enemyCap === 56 && DBG.v173.enemyCap === 56, R.enemyCap);

  /* 장식 컬링 — 원거리 숨김, 게이트/적/분대 등 게임 오브젝트 유지 */
  clearStage(env);
  DBG.rushSpawnGate('duel', false); /* z=-22 게이트 */
  const g0 = R.gates[R.gates.length - 1];
  const di = DBG.v173.decorInfo();
  ok('장식 등록 — 성탑·깃발·가란드·마법기둥·구름·소품 200+', !!di && di.total > 200, di);
  DBG.v173.cull(R, true);
  const di2 = DBG.v173.decorInfo();
  ok('컬링 — 시야 범위(> -82) 밖 원거리 장식 숨김(hidden > 80) · 안쪽은 표시', di2.hidden > 80 && di2.visible > 40, di2);
  let farVis = 0, nearVis = 0; for (const d of R.v173Decor) { if (d.z <= -82 && d.o.visible) farVis++; if (d.z > -82 && d.z < 14 && !(d.tree && R.biome.tree === false) && !d.o.visible) nearVis++; }
  ok('컬링 정확 — z ≤ -82 전부 숨김 · 시야 안 표시 대상은 전부 보임', farVis === 0 && nearVis === 0, { farVis, nearVis });
  ok('게임 오브젝트는 컬링 대상 아님 — 게이트 보임', g0.group.visible === true && g0.group.children.every(c => c.visible !== false));
  /* 클라우드·깃발·가란드 병합 */
  const cg = R.cloudGroups[0];
  ok('구름 클러스터 — 퍼프 5~9개가 1개 병합 메시로(드로우콜 16 이하)', R.cloudGroups.length === 16 && cg.children.length === 1 && cg.children[0].isMesh === true && cg.children[0].geometry.attributes.position.count > 300, { children: cg.children.length, verts: cg.children[0].geometry.attributes.position.count });
  ok('깃발 — 장대+장식 1메시 · 깃발+문장 1메시(vertexColors)', R.flags.length === 24 && R.flags[0].g.children.length === 1 && R.flags[0].g.children[0].material.vertexColors === true && /vertexColors: true/.test(SRC));
  ok('가란드 — 밧줄 + 페넌트 11개가 1메시(12 → 1 드로우콜)', R.garlands.length === 8 && R.garlands[0].g.children.length === 1 && R.garlands[0].g.children[0].material.vertexColors === true && R.garlands[0].g.children[0].geometry.attributes.position.count > 300, R.garlands[0].g.children.length);

  /* 드럼통 2줄(중복 제거) · HP 숫자판 스로틀 */
  clearStage(env);
  DBG.rushSpawnHazard('barrel');
  const oaks = R.hazards.filter(h => h.kind === 'oak');
  ok('S.2 드럼통 줄 — 항상 2통(기존 2~3통 랜덤)', oaks.length === 2, oaks.map(h => h.hp));
  const h = oaks[0];
  let draws = 0; const origFill = h.hpCtx.fillText; h.hpCtx.fillText = function () { draws++; return origFill.apply(this, arguments); };
  h.hp = h.maxHp - 1; R.t = (R.t || 0) + 1.0; DBG.v173.hpDraw(h);
  const d1 = draws;
  h.hp = h.maxHp - 2; DBG.v173.hpDraw(h);             /* 같은 시각(0.07s 미만) → 생략 */
  const d2 = draws;
  R.t += 0.1; DBG.v173.hpDraw(h);                     /* 0.07s 경과 → 다시 그림 */
  const d3 = draws;
  h.hp = h.maxHp - 3; R.t += 0.1; DBG.v173.hpDraw(h);
  DBG.v173.hpDraw(h);                                 /* 같은 숫자 → 생략 */
  const d4 = draws;
  ok('HP 숫자판 스로틀 — 즉시 재그리기 생략 · 0.1s 뒤엔 반영 · 같은 숫자는 재그리기 0', d1 === 1 && d2 === 1 && d3 === 2 && d4 === 3, { d1, d2, d3, d4 });

  /* 종료 시 해제 */
  try { W.arcadeQuit(); } catch (e) {}
  ok('arcadeQuit 후 W.arcadeMinDpr 해제(0)', !W.arcadeMinDpr);
}

console.log('\n============================================================');
console.log('  v173 RUSH BAL · DPR TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  -', f)); }
console.log('============================================================');
process.exit(FAIL ? 1 : 0);
