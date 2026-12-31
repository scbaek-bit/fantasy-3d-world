/* v160 병렬 5 — 『팡팡 러시!』 실기기 제보 4건(44164 · 44166 · 44168 · 44202) 완치 회귀 테스트
   실행: node tests/v160-rush-balance.test.js  (jsdom + lib/three.min.js + @napi-rs/canvas · 실제 js/petland-arcade.js / petland-data.js / petland-arcade-ui.js 로드)
   검증:
     ① 문법(node --check) · CSS 계약 — 상세 드로어 불투명/내부 스크롤/하단 고정 · rush-hp z 87 + 드로어 열림 숨김
        · 무기 칩 좌상단(← 옆) 이동 + 중복 wpill 숨김 · COMBO 배지 좌하단(OVERDRIVE 위) · NEW BEST 40%
     ② 44202 밸런스 — 분대 ×배율 소프트캡(16→44명) · 추가 인원 배율 소프트캡 · 연사 하한 0.07s · 화력 지수 H 완화
     ③ 실전 — 적 HP 가 현재 실전 DPS 를 따라가고(초반 1~3 → 후반 수백), 오크통 HP 캡도 DPS 비례
     ④ 44168 — 낡은 단검 발사체가 발광 3D 단검 인스턴스 레이어(inst)로 렌더 · 지나간 오크통 즉시 정리(z>1.1) */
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
const APCSS = path.join(ROOT, 'arcade-play.css');
const V143CSS = path.join(ROOT, 'style-v143-rush-evo.css');
const LWCSS = path.join(ROOT, 'style-v152-lastwar.css');
const LSCSS = path.join(ROOT, 'style-v152-landscape.css');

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
  return { win, doc: win.document, D, W, THREE, DBG: W.arcadeDebug, advance(ms) { _vnow += ms; } };
}
const clearStage = (env) => { env.DBG.rushClearGates(); env.DBG.rushClearHazards(); env.DBG.rushClearEnemies(); };

console.log('=== [1] node --check + CSS 계약 (44164·44166·44168) ===');
try {
  execFileSync(process.execPath, ['--check', ARC], { stdio: 'pipe' });
  execFileSync(process.execPath, ['--check', UI], { stdio: 'pipe' });
  ok('node --check (petland-arcade.js · petland-arcade-ui.js)', true);
} catch (e) { ok('node --check', false, String(e.stderr || e).slice(0, 200)); }
{
  const ap = fs.readFileSync(APCSS, 'utf8'), v143 = fs.readFileSync(V143CSS, 'utf8'), lw = fs.readFileSync(LWCSS, 'utf8'), ls = fs.readFileSync(LSCSS, 'utf8');
  const v143f = v143.replace(/\s+/g, ' ');
  ok('44166 · 드로어 시트 100% 불투명(#1B2534→#121A26)', /#v59InfoDrawer#v59InfoDrawer \.v59-info-sheet \{[\s\S]*?linear-gradient\(180deg, #1B2534 0%, #121A26 100%\)[\s\S]*?opacity: 1/.test(ap) && !/v59-info-sheet \{ background: linear-gradient\(180deg, rgba\(24,30,42,\.85\)/.test(ap));
  ok('44166 · 시트 max-height(88vh 폴백 + 88dvh) · overflow hidden · 본문 내부 스크롤 · foot 하단 고정(background #121A26)',
    /max-height: 88vh; max-height: 88dvh;/.test(ap) && /#v59InfoDrawer \.v59-info-body \{[\s\S]*?overflow-y: auto; overscroll-behavior: contain;/.test(ap) && /#v59InfoDrawer#v59InfoDrawer \.v59-info-foot \{[\s\S]*?position: relative !important; z-index: 2 !important; flex: 0 0 auto !important;[\s\S]*?background: #121A26 !important/.test(ap));
  ok('44164·44202 · rush-hp z-index 87(#arcadePlay 88 아래) · 상세 드로어 열림 중 숨김',
    /html body \.v96-hpbars\.rush-hp \{ z-index: 87 !important; \}/.test(ap) && /html body:has\(#v59InfoDrawer\.on\) \.v96-hpbars\.rush-hp \{ display: none !important; \}/.test(ap) && !/\.v96-hpbars\.rush-hp \{ z-index: 91/.test(ap));
  ok('44164·44202 · 무기 칩 우상단(244px) → 좌상단 2행(← 옆 left 60 · --hud-r2) 이동 · 158×48 유지',
    /#rushWpnChip \{[\s\S]*?left: 60px;[\s\S]*?right: auto;[\s\S]*?top: var\(--hud-r2, calc\(env\(safe-area-inset-top, 0px\) \+ 104px\)\);[\s\S]*?width: 158px; height: 48px;/.test(v143f) && !/top: calc\(max\(10px, env\(safe-area-inset-top, 0px\)\) \+ 244px\)/.test(v143f));
  ok('44164 · 좌상단 중복 낡은 단검 알약(.wpill) 러시에서 숨김', /#v59Hud\[data-game="rush"\] \.v59-slot\.wpill \{ display: none !important; \}/.test(v143));
  ok('44164·44202 · COMBO 배지 = 좌하단 OVERDRIVE 위(bottom var(--v59-bot)+58) · 우측/상단 해제',
    /#rushComboBadge\.v96-rushcombo\{position:absolute;left:12px!important;right:auto!important;top:auto!important;bottom:calc\(var\(--v59-bot, 58px\) \+ 58px\)!important;/.test(fs.readFileSync(ARC, 'utf8')));
  ok('44202 · ×배율 게이트 희소화 — 초반 46% · 3~5S 36% · 6S+ 26% (×3 22%)', /const mulP = stage >= 6 \? 0\.26 : stage >= 3 \? 0\.36 : 0\.46;/.test(fs.readFileSync(ARC, 'utf8')) && /stage >= 8 && rng\(\) < 0\.22 \? 3 : 2/.test(fs.readFileSync(ARC, 'utf8')));
  ok('44202 · NEW BEST 배지 top 0 → 50%(진행도 바 중간 왼쪽)', /#lwProg \.lw-newbest \{[\s\S]*?right: 60px; top: 50%;/.test(lw));
  ok('보스 바·배지 세로 계층 — 보스 바 r2+56 · 토스트 r2+130 · 보너스 r2+164 · 사이드 r2+252 · 웨이브 좌하 r2+56',
    /#lwBossBar \{ top: calc\(var\(--hud-r2, 104px\) \+ 56px\) !important; \}/.test(v143f) && /#lwBossBar\.on\) #arcadePlay\[data-game="rush"\] #arcadeFloatLayer \{ top: calc\(var\(--hud-r2, 104px\) \+ 130px\) !important; \}/.test(v143f) && /#rushBonusGauge \{ top: calc\(var\(--hud-r2, 104px\) \+ 164px\) !important; \}/.test(v143f) && /#rushSideBadge \{ top: calc\(var\(--hud-r2, 104px\) \+ 252px\) !important; \}/.test(v143f) && /#rushWaveBadge \{ left: 12px; top: calc\(var\(--hud-r2, 104px\) \+ 56px\); transform: none; \}/.test(v143f));
  ok('가로모드 COMBO 배지 좌하단 고정(bottom 102px · top 184 제거)', /#rushComboBadge\.v96-rushcombo\.on \{[\s\S]*?top: auto !important; bottom: 102px !important;/.test(ls));
}

console.log('=== [2] 44202 밸런스 — 분대·화력 소프트캡 순수 함수 ===');
{
  const env = makeEnv(21); const { DBG } = env; const v = DBG.v160, v127 = DBG.v127;
  ok('상수 — SOFT 16 · FULL 44 · MIN_K 0.25 · FIRE_CD_FLOOR 0.07 · EXTRA_SOFT 8 · K 0.35',
    v.squadSoft === 16 && v.squadSoftFull === 44 && v.squadSoftMinK === 0.25 && v.fireCdFloor === 0.07 && v.extraSoft === 8 && v.extraSoftK === 0.35);
  ok('squadGainK — 15명 1 · 30명 0.625 · 44명↑ 0.25', v.squadGainK(15) === 1 && Math.abs(v.squadGainK(30) - 0.625) < 1e-9 && v.squadGainK(60) === 0.25, [v.squadGainK(15), v.squadGainK(30), v.squadGainK(60)]);
  ok('×2 게이트 — 15→30 (100%) · 24→43 (×1.79) · 35→52 (×1.49) · 100→125 (×1.25)', (() => {
    const a = v127.gateApply(15, 'mul', 2, 0, false), b = v127.gateApply(24, 'mul', 2, 0, false), c = v127.gateApply(35, 'mul', 2, 0, false), d = v127.gateApply(100, 'mul', 2, 0, false);
    return a.after === 30 && b.after === 43 && c.after === 52 && d.after === 125;
  })(), [v127.gateApply(15, 'mul', 2, 0, false).after, v127.gateApply(24, 'mul', 2, 0, false).after, v127.gateApply(35, 'mul', 2, 0, false).after, v127.gateApply(100, 'mul', 2, 0, false).after]);
  ok('softExtra — 8 이하 그대로 · 23 → 13.25', v.softExtra(0) === 0 && v.softExtra(8) === 8 && Math.abs(v.softExtra(23) - 13.25) < 1e-9);
  /* 44202 재현 상태: 분대 35 · 쌍검(twin) · lv 18 */
  const st = { squadN: 35, lv: 18, wLv: 0, odT: 0, stage: 1, weapon: 'twin' };
  const sp = v127.volleySpec(st, null, true);
  ok('분대 35 화력 스펙 — 줄기 12 · extraEff 13.25 · extraDmg 2.855 · fireCd 0.107(하한 0.07)',
    sp.streams === 12 && Math.abs(sp.extraEff - 13.25) < 1e-9 && Math.abs(sp.extraDmg - 2.855) < 1e-9 && sp.fireCd >= 0.07 - 1e-12 && sp.fireCd < 0.12, { streams: sp.streams, extraEff: sp.extraEff, extraDmg: +sp.extraDmg.toFixed(3), fireCd: +sp.fireCd.toFixed(4) });
  const H35 = v.firepower(st), dps35 = v.dps(st);
  ok('44202 화력 지수 H — 소프트캡 후 ×100~150 (기존 ×306.6 폭주 → 절반 이하)', H35 > 60 && H35 < 160, +H35.toFixed(1));
  ok('연사 하한 0.07 — 분대 140 풀스펙도 fireCd >= 0.07', v127.volleySpec({ squadN: 140, lv: 30, wLv: 3, odT: 0, stage: 30 }, null, true).fireCd >= 0.07 - 1e-12, +v127.volleySpec({ squadN: 140, lv: 30, wLv: 3, odT: 0, stage: 30 }, null, true).fireCd.toFixed(4));
  ok('DPS 1→140명 단조 비감소 유지', (() => { let prev = 0; for (let n = 1; n <= 140; n++) { const d = v.dps({ squadN: n, lv: 1, wLv: 0, weapon: null }); if (d < prev) return false; prev = d; } return true; })());
}

console.log('=== [3] 44202 실전 — 적·오크통 HP 가 실전 DPS 를 따라간다 ===');
{
  const env = makeEnv(22); const { win, doc, D, W, DBG } = env;
  doc.getElementById('arcadePlay').classList.add('show');
  W.arcadeStart('rush', 1, {}); DBG.rushGod(true); clearStage(env);
  const R = W.arcade.rush;
  /* 초반: 분대 1 · lv 1 · 낡은 단검 */
  DBG.rushSetSquad(1); DBG.rushSetWeapon('dagger'); R.lv = 1; R.wLv = 0; R.progress = 0.05;
  const e0 = DBG.rushAddEnemy('grunt', 0, -10);
  ok('초반 grunt HP 1~4 (기존과 같은 완만한 시작)', e0 && e0.maxHp >= 1 && e0.maxHp <= 4, e0);
  /* 44202 후반 재현: 분대 35 · lv 18 · 쌍검 · 72% */
  clearStage(env); DBG.rushSetSquad(35); DBG.rushSetWeapon('twin'); R.lv = 18; R.wLv = 0; R.progress = 0.72;
  const dpsN = DBG.v127.dps(R);
  const e1 = DBG.rushAddEnemy('grunt', 0, -10);
  const e2 = DBG.rushAddEnemy('brute', 0, -14);
  const hpProg = 0.78 + 0.44 * 0.72;
  const ek = R.cfg.enemyHp || 1;
  ok('후반 grunt HP = 0.30 × DPS × 진행계수 × enemyHp — 화력 성장과 무관하게 약 0.35초 화력', e1 && Math.abs(e1.maxHp - Math.round(dpsN * hpProg * 0.30 * ek)) <= 1 && e1.maxHp >= 100, { dps: dpsN, hp: e1 && e1.maxHp, ek });
  ok('후반 brute HP = 1.15 × DPS × 진행계수 — grunt 의 약 3.8배(기존 캡 70 소멸)', e2 && e2.maxHp > e1.maxHp * 3 && Math.abs(e2.maxHp - Math.round(dpsN * hpProg * 1.15 * ek)) <= 1, { brute: e2 && e2.maxHp, grunt: e1 && e1.maxHp });
  /* 오크통 HP 캡도 DPS 비례 — 후반 통이 22~90 고정캡으로 즉시 부서지지 않는다 */
  clearStage(env); R.lv = 18;
  DBG.rushSpawnHazard('barrel');
  const hz = DBG.rushDumpHazards().filter(h => h.kind === 'oak');
  const maxOak = Math.max.apply(null, hz.map(h => h.maxHp || 0));
  ok('후반 오크통 HP 캡 = DPS 비례(> 200 · 기존 90 고정캡)', hz.length >= 1 && maxOak > 200, { oak: hz.map(h => h.maxHp), dps: dpsN });
  DBG.rushClearHazards(); clearStage(env);
  /* 초반 오크통은 기존과 비슷하게 낮게 */
  const env2 = makeEnv(23); env2.doc.getElementById('arcadePlay').classList.add('show');
  env2.W.arcadeStart('rush', 1, {}); env2.DBG.rushGod(true); clearStage(env2);
  const R2 = env2.W.arcade.rush; env2.DBG.rushSetSquad(1); R2.lv = 1; R2.weapon = null; R2.progress = 0;
  env2.DBG.rushSpawnHazard('barrel');
  const hz2 = env2.DBG.rushDumpHazards().filter(h => h.kind === 'oak').map(h => h.maxHp || 0);
  ok('초반 오크통 HP 는 낮게 유지(≤ 60)', hz2.length >= 1 && Math.max.apply(null, hz2) <= 60, hz2);
}

console.log('=== [4] 44168 — 낡은 단검 발광 3D 단검·예광탄 트레일 + 지나간 오크통 즉시 정리 ===');
{
  const env = makeEnv(24); const { win, doc, D, W, DBG } = env;
  doc.getElementById('arcadePlay').classList.add('show');
  W.arcadeStart('rush', 1, {}); DBG.rushGod(true); clearStage(env);
  const R = W.arcade.rush;
  ok('RUSH_V144_KIND_MODE.dagger = inst (모델 대신 발광 3D 단검 인스턴스)', DBG.v144.kindModes.dagger.mode === 'inst' && DBG.v144.visualOf({ kind: 'dagger' }) === null);
  DBG.rushSetSquad(3); DBG.rushSetWeapon('dagger'); R.lv = 1; R.wLv = 0; R.odT = 0; R.rushRateT = 0; R.fireCd = 0;
  for (const b of R.bullets) b.alive = false;
  DBG.rushStep(2, 0.016, 0);
  const alive = R.bullets.filter(b => b.alive);
  const lay = R.bulletLayers.dagger;
  ok('dagger 탄환 — 인스턴스 코어/림/테일 활성(count ≥ 1 · 중복 모델 0)', alive.length >= 1 && alive.every(b => b.kind === 'dagger' && !DBG.v144.visualOf(b)) && lay.core.count >= 1 && lay.rim.count === lay.core.count && lay.tail.count === lay.core.count, { alive: alive.length, core: lay.core.count });
  const pos = lay.core.geometry.attributes.position; let zMin = 1e9, zMax = -1e9; for (let i = 0; i < pos.count; i++) { const z = pos.getZ(i); if (z < zMin) zMin = z; if (z > zMax) zMax = z; }
  ok('발광 3D 단검 지오메트리(검신+가드+그립 병합 · 길이 1.2m+ · 정점 100+)', pos.count >= 100 && (zMax - zMin) > 1.2, { verts: pos.count, len: +(zMax - zMin).toFixed(2) });
  ok('예광탄 테일 길이 2.65m · 정상 블렌딩(밝은 바닥에서도 선명)', lay.tail.geometry.parameters && Math.abs(lay.tail.geometry.parameters.height - 2.65) < 1e-6 && lay.tail.material.blending === win.THREE.NormalBlending, { h: lay.tail.geometry.parameters && lay.tail.geometry.parameters.height, blending: lay.tail.material.blending });
  ok('탄 색 — 청록 테일 0x5fe0ff · 밝은 청록 림 0x2fb8ff', alive[0].col === 0x5fe0ff && alive[0].rim === 0x2fb8ff, [alive[0].col, alive[0].rim]);
  ok('공용 발광 헤일로도 dagger 탄에 켜짐(count ≥ 1)', R.bulletHalo && R.bulletHalo.count >= 1, R.bulletHalo && R.bulletHalo.count);
  /* 지나간 오크통 — z>1.1 에서 즉시 정리(우하단 원형 잔상 0) */
  clearStage(env);
  DBG.rushSpawnHazard('barrel');
  const before = R.hazards.length;
  for (const h of R.hazards) { if (h.kind === 'oak') { h.z = 1.2; h.group.position.z = 1.2; } }
  DBG.rushStep(1, 0.016, 0);
  const after = R.hazards.filter(h => h.kind === 'oak').length;
  ok('분대 뒤(z>1.1) 오크통은 다음 프레임에 제거(기존 z>8 까지 잔류 → 원형 +2 잔상)', before >= 1 && after === 0, { before, after });
}

console.log('\n============================================================');
console.log(`  v160 RUSH FIX TEST — PASS ${PASS} · FAIL ${FAIL}`);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log('  -', f)); }
console.log('============================================================');
process.exit(FAIL ? 1 : 0);
