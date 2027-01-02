/* v180 병렬 1 — 「팡팡 러시!」 Roblox Last Warzone 공식 정석 리메이크 (1차) 테스트
   실행: node tests/v180-rush-lwz.test.js   (Node 전용 · Chromium 0 · jsdom + lib/three.min.js + @napi-rs/canvas)
   [A] 정적 — node --check · 번들 LastWar 모듈 추출 · blur 0 · text-stroke 0 · 화살표 기호 0 · 4계열 InstancedMesh 1콜 유지 · 매 프레임 new THREE.* 0
   [B] 햅틱 — rushHaptic(pattern) 안전 래퍼 · 설정(haptic/vibration) · 음소거와 별도 · 미지원 no-op · 7종 패턴(타이어/게이트/증원/보스타격 140ms/무기/보스격파/피격)
   [C] 무기 3단 자동 진화 — DAMAGE Lv.1/6/7/11/12 경계 · DPS/연사 점프 · 탄환 색(흰/은빛 · 주황 · 붉은/시안) · NEW WEAPON! 해금 + 햅틱 · 구저장 호환
   [D] 4대 강화 가격 곡선 — Lv.1 50코인 · ×1.5 · 병사 +1 은 보석 · 저장 호환 · MAX
   [E] 15분 무료 상자 — Free Chest Ready! · 코인+100+보석1 · 즉시 병사+1 구매 · 쿨타임 · localStorage 저장/복원
   [F] 인런 — 2레인 타이어(+1/×2) · REVENUE 킬 코인 13/15/29+ · 실패 코인 100% 보존 · 보석 마일스톤 3단 · BEST 마커 · 보스 피격 구름·넉백·햅틱
   [G] 결과 카드 — 보석/무기 요약 · 강화 버튼 · 한 번 더(.res-btns) 구조 유지 · 재렌더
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
const read = (r) => fs.readFileSync(P(r), 'utf8');
const BUNDLE = read('js/bundle-v152-163-field.js');
const CH0 = BUNDLE.indexOf('/* ⚔️ 팡팡 펫 월드 v152 병렬 7');
const CH1 = BUNDLE.indexOf('/* ─── [6/10] petland-v152-fun-loop.js');
const MOD_SRC = BUNDLE.slice(CH0, CH1);
const SARC = read('js/petland-arcade.js');
const CSS180 = read('style-v180-rush-lwz.css');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t); }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function makeEnv(seed) {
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
  const vib = [];
  Object.defineProperty(win.navigator, 'vibrate', { value: function (p) { vib.push(p); return true; }, configurable: true, writable: true });
  win.eval(fs.readFileSync(P('lib/three.min.js'), 'utf8'));
  const THREE = win.THREE;
  win.eval(fs.readFileSync(P('js/petland-data.js'), 'utf8'));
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
  win.eval(fs.readFileSync(P('js/petland-arcade.js'), 'utf8'));
  D.HERO_CLASSES = D.HERO_CLASSES || {};
  Object.keys(W.SV_STARTERS || {}).forEach(k => { D.HERO_CLASSES[k] = D.HERO_CLASSES[k] || { color: '#ffd45e' }; });
  win.eval(fs.readFileSync(P('js/petland-arcade-ui.js'), 'utf8'));
  const ends = [];
  W.onArcadeEnd = function (game, res) { ends.push({ game: game, res: res }); try { if (D.UI.arcade && D.UI.arcade.showResult) D.UI.arcade.showResult(res, game); } catch (e) {} };
  win.eval(MOD_SRC);
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, dom, doc: win.document, D, W, THREE, DBG: W.arcadeDebug, LW: win.LastWar, ends, vib, advance(ms) { _vnow += ms; }, close() { try { win.clearInterval(win.__lw180ChestTimer); } catch (e) {} try { win.close(); } catch (e) {} } };
}
function step(env, n, dt) { for (let i = 0; i < (n || 1); i++) env.W.updateArcade(dt || 0.05, { x: 0, z: 0 }); }
function clearStage(env) { try { env.DBG.rushClearGates(); env.DBG.rushClearHazards(); env.DBG.rushClearEnemies(); } catch (e) {} }
const ARROWS = /[▸▶►›→]/;

/* ================================================================ [A] 정적 */
section('[A] node --check · blur 0 · text-stroke 0 · 화살표 0 · 4계열 InstancedMesh 1콜 유지');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-arcade.js', 'js/bundle-v152-163-field.js', 'tests/v180-rush-lwz.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check (arcade · 번들 · 테스트)', okAll, msg);
  ok('LastWar 모듈 추출 성공 (v152 청크)', MOD_SRC.length > 30000 && /var VERSION = 180;/.test(MOD_SRC));
  ok('v180 CSS — blur 는 0 만 허용 · text-stroke 0 · 화살표 기호 0건', !/blur\((?!0\))/.test(CSS180) && /filter:\s*blur\(0\)/.test(CSS180) && /text-stroke:\s*0/.test(CSS180) && !ARROWS.test(CSS180));
  ok('v180 신규 CSS 만 별도 파일 — style-v152-lastwar.css 무접촉', !/v180/.test(read('style-v152-lastwar.css')) && /lw-chest-btn/.test(CSS180) && /lw-prog-ms/.test(CSS180));
  ok('arcade 투사체 — 기존 4계열 InstancedMesh 그대로 (slash·arrow·orb·bullet · 1콜/계열) · 상한 96', /var pools = \{\}; var fams = \['slash', 'arrow', 'orb', 'bullet'\];/.test(SARC) && /new THREE\.InstancedMesh\(geo, pmat, RUSH_V171_PROJ_CAP\)/.test(SARC) && /const RUSH_V171_PROJ_CAP = 96;/.test(SARC));
  const r0 = SARC.indexOf('/* v171(44595): 무기 계열별 3D 투사체 렌더');
  const r1 = SARC.indexOf('  /* v120(#59502): 피격 스파크 갱신', r0);
  ok('투사체 렌더 블록 — 매 프레임 new THREE.* 0 유지', r0 > 0 && r1 > r0 && (SARC.slice(r0, r1).match(/new THREE\./g) || []).length === 0);
  ok('무기 3단 탄환 분기 — lwzT · arrow 풀 재사용 · 흰/은빛(0xf7fbff/0xc9d5e6) · 주황(0xff7a1a/0xffb347) · 붉은/시안(0xff3344/0x2ef2ff)',
    /const fam = \(b\.lwzT \|\| R\.lwzGunTier\) \? 'arrow' : rushV171ProjFamily/.test(SARC) &&
    /cHex = lwzT >= 3 \? \(\(i & 1\) \? 0x2ef2ff : 0xff3344\) : \(lwzT === 2 \? \(\(i & 1\) \? 0xffb347 : 0xff7a1a\) : \(\(i & 1\) \? 0xc9d5e6 : 0xf7fbff\)\)/.test(SARC));
  ok('게이트 통과 알림 dispatch — cpl:rushGate (LastWar gate 햅틱 [12] 연결)', /CustomEvent\('cpl:rushGate'/.test(SARC));
  ok('arcade.js blur( 줄 수 — 기존 3줄 그대로(신규 0)', (SARC.split('\n').filter((l) => l.indexOf('blur(') >= 0).length) === 3);
  ok('번들 내 v180 신규 블록에 화살표 기호 0건 (기존 effText 계약 제외)', (() => { const a = MOD_SRC.indexOf('1-b) v180 Last Warzone'); const b = MOD_SRC.indexOf('var BARRIER_FRACS'); const blk = MOD_SRC.slice(a, b); return a > 0 && b > a && blk.length > 500 && !ARROWS.test(blk); })());
}

/* ================================================================ [B] 햅틱 래퍼 */
section('[B] rushHaptic(pattern) — 설정 존중 · 음소거 별도 · 미지원 no-op · 7종 패턴');
{
  const env = makeEnv(3); const LW = env.LW, D = env.D;
  ok('노출 — window.LastWar(180) · CPL.LASTWAR · rushHaptic · HAPTIC 7종', !!LW && LW.version === 180 && env.win.CPL.LASTWAR === LW && typeof LW.rushHaptic === 'function' && typeof env.win.rushHaptic === 'function' && LW.HAPTIC && LW.HAPTIC.tire.join() === '18' && LW.HAPTIC.bossHit.join() === '10' && LW.HAPTIC.bossKill.join() === '30,20,45' && LW.HAPTIC.hurt.join() === '40,20,40' && LW.HAPTIC.weapon.join() === '15,22,32' && LW.HAPTIC.squad.join() === '14,18' && LW.HAPTIC.gate.join() === '12');
  const n0 = env.vib.length;
  ok('기본 — 패턴 호출 시 navigator.vibrate 그대로 전달', LW.rushHaptic([18]) === true && env.vib.length === n0 + 1 && JSON.stringify(env.vib[env.vib.length - 1]) === '[18]');
  D.game.settings.haptic = false;
  ok('D.game.settings.haptic === false → 차단', LW.rushHaptic([10]) === false && env.vib.length === n0 + 1);
  D.game.settings.haptic = true; D.game.settings.vibration = false;
  ok('기존 game.settings.vibration === false 도 존중', LW.rushHaptic([10]) === false && env.vib.length === n0 + 1);
  D.game.settings.vibration = true;
  D.game.settings.muted = true;
  ok('음소거(muted)는 햅틱과 별도 — muted 여도 진동은 살아 있다', LW.rushHaptic([10]) === true && env.vib.length === n0 + 2);
  D.game.settings.muted = false;
  D.settings = { haptic: false };
  ok('D.settings.haptic === false 도 차단', LW.rushHaptic([10]) === false);
  delete D.settings;
  const old = env.win.navigator.vibrate;
  delete env.win.navigator.vibrate;
  ok('미지원 환경 — 무오류 no-op(false)', LW.rushHaptic([18]) === false);
  env.win.navigator.vibrate = old;
  ok('HAPTIC 상수 — 타이어[18] · 게이트[12] · 증원[14,18] · 보스타격[10] · 무기[15,22,32] · 보스격파[30,20,45] · 피격[40,20,40]',
    JSON.stringify(LW.HAPTIC) === JSON.stringify({ tire: [18], gate: [12], squad: [14, 18], bossHit: [10], weapon: [15, 22, 32], bossKill: [30, 20, 45], hurt: [40, 20, 40] }));

  /* --- 인런 연결 실동작 --- */
  const play = env.doc.getElementById('arcadePlay'); play.classList.add('show'); play.setAttribute('data-game', 'rush');
  env.DBG = env.W.arcadeDebug;
  const st = env.W.arcadeStart('rush', 2, {}); const R = env.W.arcade.rush;
  ok('arcadeStart(rush) — LastWar beginRun(래핑) · gunTier 계산', st.ok === true && !!LW.runState() && LW.runState().gunTier === 1);
  clearStage(env);
  /* 타이어 장벽 파괴 → [18] + 게이트 [12] + 증원 reward */
  const baseV = env.vib.length;
  env.vib.length = 0;
  const add = LW.debug.addBarrier(0, -6);
  const br = LW.debug.hitBarrier(0, 999999);
  ok('타이어 파괴 → [18] · 게이트 오픈 [12] · +1 증원 [14,18] 햅틱', br.broken === true && env.vib.some(p => JSON.stringify(p) === '[18]') && env.vib.some(p => JSON.stringify(p) === '[12]') && env.vib.some(p => JSON.stringify(p) === '[14,18]'), env.vib);
  /* 게이트 돌파 이벤트 */
  env.vib.length = 0;
  env.win.dispatchEvent(new env.win.CustomEvent('cpl:rushGate', { detail: { good: true } }));
  ok('게이트 돌파(cpl:rushGate) → [12]', env.vib.some(p => JSON.stringify(p) === '[12]'), env.vib);
  /* 무기 강화 성공 → [15,22,32] */
  D.game.coins = 99999; env.vib.length = 0;
  const b1 = LW.buy(D, 'rate');
  ok('강화 성공 buy → [15,22,32] (상위 래퍼 onDocClick 경로 대신 buy 자체는 무진동, 클릭 핸들러에서 진동)', b1.ok === true);
  env.vib.length = 0;
  const btn = env.doc.createElement('button'); btn.setAttribute('data-lw-buy', 'atk');
  env.doc.body.appendChild(btn); btn.click();
  ok('강화 버튼 클릭 → [15,22,32] 햅틱', env.vib.some(p => JSON.stringify(p) === '[15,22,32]'), env.vib);
  /* 보스 타격 140ms 스로틀 [10] */
  const B = LW.debug.spawnBoss(); env.advance(1000); env.vib.length = 0;
  LW.debug.hitBoss(1); LW.debug.hitBoss(1); LW.debug.hitBoss(1);
  ok('보스 타격 — 같은 시각 3연타도 [10] 1회(140ms 스로틀)', env.vib.filter(p => JSON.stringify(p) === '[10]').length === 1, env.vib);
  env.advance(139); LW.debug.hitBoss(1);
  ok('139ms 후 — 아직 차단', env.vib.filter(p => JSON.stringify(p) === '[10]').length === 1);
  env.advance(2); LW.debug.hitBoss(1);
  ok('141ms 후 — [10] 재발생', env.vib.filter(p => JSON.stringify(p) === '[10]').length === 2);
  /* 보스 격파 [30,20,45] */
  env.vib.length = 0; LW.debug.hitBoss(99999999);
  ok('보스 격파 → [30,20,45] · VICTORY', env.vib.some(p => JSON.stringify(p) === '[30,20,45]') && LW.runState().victory === true, env.vib);
  /* 미파괴 충돌 [40,20,40] */
  env.W.arcadeQuit();
  env.W.arcadeStart('rush', 2, {}); clearStage(env); env.vib.length = 0;
  LW.debug.addBarrier(0, -1); const sq0 = env.W.arcade.rush.squadN;
  for (let i = 0; i < 8; i++) { clearStage(env); env.DBG.rushSetX(-2.5); step(env, 1, 0.05); if (env.W.arcade.rush.squadN < sq0) break; }
  ok('장벽 미파괴 충돌 피격 → [40,20,40]', env.vib.some(p => JSON.stringify(p) === '[40,20,40]'), env.vib);
  env.close();
}

/* ================================================================ [C] 무기 3단 진화 */
section('[C] DAMAGE 레벨 연동 무기 3단 자동 진화 + 탄환 색 점프 + NEW WEAPON!');
{
  const env = makeEnv(5); const LW = env.LW, D = env.D;
  ok('경계 — atk 0/1/6 → 1단계 · 7/11 → 2단계 · 12/20 → 3단계', LW.gunTierFor(0) === 1 && LW.gunTierFor(1) === 1 && LW.gunTierFor(6) === 1 && LW.gunTierFor(7) === 2 && LW.gunTierFor(11) === 2 && LW.gunTierFor(12) === 3 && LW.gunTierFor(20) === 3);
  const g1 = LW.gunInfo(1), g2 = LW.gunInfo(2), g3 = LW.gunInfo(3);
  ok('이름 — 기본총 · 어설트 라이플 · 서브머신건', g1.ko === '기본총' && g2.ko === '어설트 라이플' && g3.ko === '서브머신건');
  ok('DPS 점프 — ×1.0 · ×1.5 · ×2.25', g1.dmgK === 1 && g2.dmgK === 1.5 && g3.dmgK === 2.25);
  ok('연사 점프 — ×1.0 · ×1.2 · ×1.6', g1.rateK === 1 && g2.rateK === 1.2 && g3.rateK === 1.6);
  ok('탄환 색 — 1단계 흰색/은빛 · 2단계 진한 주황 · 3단계 붉은/시안', LW.gunCol(1, 0) === 0xf2f7ff && LW.gunCol(1, 1) === 0xc9d5e6 && LW.gunCol(2, 0) === 0xff7a1a && LW.gunCol(2, 1) === 0xffb347 && LW.gunCol(3, 0) === 0xff2f3a && LW.gunCol(3, 1) === 0x2ef2ff);

  ok('구저장 호환 — lastwar 키 없던 세이브에 gems/chestAt/weaponSeen 안전 생성', (() => { delete D.game.arcade.lastwar; const st = LW.state(D); return !!st && st.gems === 0 && st.chestAt === 0 && st.weaponSeen === 0 && st.lv.atk === 0; })());
  D.game.coins = 999999; D.game.settings.haptic = true;
  D.game.arcade.lastwar.lv.atk = 5;
  let r = LW.buy(D, 'atk'); ok('atk 5→6 (아직 1단계) — newWeapon null · weaponSeen 0', r.ok && r.lv === 6 && !r.newWeapon && D.game.arcade.lastwar.weaponSeen === 0, r);
  D.game.coins = 999999; r = LW.buy(D, 'atk');
  ok('atk 6→7 — NEW WEAPON! 어설트 라이플 · 팝업에 NEW WEAPON! · weaponSeen 2', r.ok && r.lv === 7 && r.newWeapon && r.newWeapon.tier === 2 && /NEW WEAPON!/.test(r.pop) && /어설트 라이플/.test(r.pop) && D.game.arcade.lastwar.weaponSeen === 2, r);
  for (let i = 0; i < 4; i++) { D.game.coins = 999999; LW.buy(D, 'atk'); }
  ok('atk 11 도달 — 아직 2단계', D.game.arcade.lastwar.lv.atk === 11 && LW.gunTierFor(D.game.arcade.lastwar.lv.atk) === 2);
  D.game.coins = 999999; r = LW.buy(D, 'atk');
  ok('atk 11→12 — NEW WEAPON! 서브머신건 · weaponSeen 3', r.ok && r.lv === 12 && r.newWeapon && r.newWeapon.tier === 3 && /NEW WEAPON!/.test(r.pop) && D.game.arcade.lastwar.weaponSeen === 3, r);
  const rAgain = LW.buy(D, 'atk');
  ok('12 이후 추가 구매 — 이미 해금한 단계라 newWeapon null(중복 팝업 0)', rAgain.ok && !rAgain.newWeapon);

  /* 구저장: atk 8 · weaponSeen 0 → 판 시작 시 NEW WEAPON! 팝업 + 햅틱 [15,22,32] */
  const env2 = makeEnv(7); const LW2 = env2.LW, D2 = env2.D, W2 = env2.W;
  env2.doc.getElementById('arcadePlay').classList.add('show'); env2.doc.getElementById('arcadePlay').setAttribute('data-game', 'rush');
  D2.game.arcade.lastwar.lv.atk = 8; D2.game.arcade.lastwar.weaponSeen = 0; env2.vib.length = 0;
  W2.arcadeStart('rush', 2, {});
  const s2 = LW2.runState();
  ok('atk 8 구저장 시작 — gunTier 2 · gunK 1.5 · newWeapon 2 · NEW WEAPON! 팝업 · 햅틱 [15,22,32]', s2.gunTier === 2 && s2.gunK === 1.5 && s2.gunRateK === 1.2 && s2.newWeapon === 2 && s2.pops.some(t => /NEW WEAPON!/.test(t)) && env2.vib.some(p => JSON.stringify(p) === '[15,22,32]') && D2.game.arcade.lastwar.weaponSeen === 2, { s2: s2.pops, vib: env2.vib });
  ok('렌더러 플래그 — R.lwzGunTier = 2', W2.arcade.rush.lwzGunTier === 2);

  /* 탄환 실사격 — gunK 가 데미지에 반영되고 lwzT 태그 */
  clearStage(env2); const R2 = W2.arcade.rush; R2.fireCd = 0; for (const b of R2.bullets) b.alive = false;
  step(env2, 1, 0.016);
  const bl = R2.bullets.filter(b => b.alive);
  ok('새 탄 — lwzT 2 · lwzCol 주황 계열 · dmg 에 gunK×1.5 반영', bl.length > 0 && bl.some(b => b.lwzT === 2 && (b.lwzCol === 0xff7a1a || b.lwzCol === 0xffb347)), bl.slice(0, 1));

  /* 1단계 대비 2단계·3단계 DPS 실제 비교 (같은 atk 레벨 고정을 위해 atkK 상쇄) */
  const mkRun = (atkLv) => {
    const e = makeEnv(11); e.doc.getElementById('arcadePlay').classList.add('show'); e.doc.getElementById('arcadePlay').setAttribute('data-game', 'rush');
    e.D.game.arcade.lastwar.lv.atk = atkLv; e.D.game.arcade.lastwar.weaponSeen = 3;
    e.W.arcadeStart('rush', 2, {}); clearStage(e); const R = e.W.arcade.rush; R.fireCd = 0; for (const b of R.bullets) b.alive = false;
    step(e, 1, 0.016); const bs = R.bullets.filter(b => b.alive); const dmg = bs.length ? bs[0].dmg : 0; const snap = e.LW.runState();
    e.close(); return { dmg, snap };
  };
  const r1 = mkRun(1), r2 = mkRun(8), r3 = mkRun(13);
  /* atkK 가 (1+0.1*lv) 로도 커지므로 gunK 단독 배율은 snapshot gunK 로 검증 + dmg 총배율이 커지는지 확인 */
  ok('실제 탄 데미지 총배율 — 1단계 < 2단계 < 3단계 (gunK × atkK × lv)', r1.snap.gunK === 1 && r2.snap.gunK === 1.5 && r3.snap.gunK === 2.25 && r1.dmg < r2.dmg && r2.dmg < r3.dmg, { d1: r1.dmg, d2: r2.dmg, d3: r3.dmg });
  env2.close(); env.close();
}

/* ================================================================ [D] 4대 강화 가격 곡선 */
section('[D] 4대 강화 — 1단계 50코인 · ×1.5 가격 곡선 · 병사 +1 보석 · 저장 호환');
{
  const env = makeEnv(13); const LW = env.LW, D = env.D;
  const U = {}; LW.UPGRADES.forEach(u => { U[u.id] = u; });
  ok('4종 정의 — 연사/공격력/수익(코인) · 시작 분대원(보석=gems) · 색 파랑/빨강/주황/보라', U.rate.cur === 'coins' && U.atk.cur === 'coins' && U.rev.cur === 'coins' && U.squad.cur === 'gems' && U.rate.color === '#4A78D0' && U.atk.color === '#D06A57' && U.rev.color === '#C98A2E' && U.squad.color === '#7C65C9');
  ok('가격 — Lv0 50 → Lv1 75 → Lv2 113 (round 112.5) ×1.5 곡선', LW.cost('atk', 0) === 50 && LW.cost('atk', 1) === 75 && LW.cost('atk', 2) === 113 && LW.cost('rate', 0) === 50 && LW.cost('rev', 0) === 50 && LW.cost('rev', 3) === 169);
  ok('시작 분대원 — 보석 1 · 2 · 2 · 3 · 5 (1.5 곡선 반올림)', LW.cost('squad', 0) === 1 && LW.cost('squad', 1) === 2 && LW.cost('squad', 2) === 2 && LW.cost('squad', 3) === 3 && LW.cost('squad', 4) === 5);
  D.game.coins = 60; D.game.arcade.lastwar.gems = 0;
  let b = LW.buy(D, 'atk');
  ok('공격력 Lv1 구매 — 코인 60→10 · Lv1 · 공격력 UP! 팝업', b.ok === true && b.cost === 50 && D.game.coins === 10 && D.game.arcade.lastwar.lv.atk === 1 && /공격력 UP!/.test(b.pop));
  ok('코인 부족 — poor 거부 · 잔액/레벨 불변', LW.buy(D, 'atk').reason === 'poor' && D.game.coins === 10 && D.game.arcade.lastwar.lv.atk === 1);
  D.game.arcade.lastwar.gems = 0;
  ok('보석 0 — 시작 분대원 구매 거부(poor)', LW.buy(D, 'squad').reason === 'poor');
  D.game.arcade.lastwar.gems = 1; const treatBefore = D.game.treats;
  b = LW.buy(D, 'squad');
  ok('보석 1 — 시작 분대원 Lv1 구매 · 보석 0 · 진화 사탕(treats) 미소모 · Lv1', b.ok && b.cost === 1 && D.game.arcade.lastwar.gems === 0 && D.game.treats === treatBefore && D.game.arcade.lastwar.lv.squad === 1);
  ok('최대치 — 공격력 max 20 · 연사/수익 max 15 · 분대원 max 5', LW.maxLv('atk') === 20 && LW.maxLv('rate') === 15 && LW.maxLv('rev') === 15 && LW.maxLv('squad') === 5);
  /* 구 저장 호환: 기존 레벨·기록 보존 */
  const env2 = makeEnv(17); const D2 = env2.D, LW2 = env2.LW;
  D2.game.arcade.lastwar = { lv: { rate: 4, atk: 3, rev: 2, squad: 2 }, bestPct: 42, bestStage: 5, runs: 9, wins: 2, coinsEarned: 321 };
  const st2 = LW2.state(D2);
  ok('구저장 호환 — 레벨·bestPct·기록 보존 + gems/chestAt/weaponSeen 기본값', st2.lv.rate === 4 && st2.lv.atk === 3 && st2.lv.squad === 2 && st2.bestPct === 42 && st2.runs === 9 && st2.gems === 0 && st2.weaponSeen === 0);
  env2.close(); env.close();
}

/* ================================================================ [E] 15분 무료 상자 */
section('[E] 15분 쿨타임 무료 상자 — Free Chest Ready! · 코인+100+보석1 · 즉시 병사+1 · localStorage 안전 저장');
{
  const env = makeEnv(21); const LW = env.LW, D = env.D;
  D.game.coins = 0; D.game.arcade.lastwar.gems = 0; D.game.arcade.lastwar.lv.squad = 0;
  const T0 = 100000000;
  const cs0 = LW.chestState(D, T0);
  ok('첫 수령 전 — ready true · remain 0 · 보상 코인 100 · 보석 1', cs0.ready === true && cs0.remainMs === 0 && cs0.coins === 100 && cs0.gems === 1);
  let saved = null; const origSave = D.save;
  D.save = function () { saved = JSON.parse(JSON.stringify(D.game)); };
  const c1 = LW.claimChest(D, T0);
  ok('수령 — ok · 코인 +100 · 보석 +1 · chestAt 기록 · 다음 15분', c1.ok === true && c1.coins === 100 && c1.gems === 1 && D.game.coins === 100 && D.game.arcade.lastwar.gems === 1 && D.game.arcade.lastwar.chestAt === T0 && c1.nextAt === T0 + 15 * 60 * 1000);
  ok('저장 호출 — D.save 로 gems 1 · chestAt 영구 저장', !!saved && saved.arcade.lastwar.gems === 1 && saved.arcade.lastwar.chestAt === T0);
  const c2 = LW.claimChest(D, T0 + 1000);
  const cs2 = LW.chestState(D, T0 + 1000);
  ok('재수령 차단 — cooldown · 남은 시간 14분 59초 · 보상 불변', c2.ok === false && c2.reason === 'cooldown' && cs2.ready === false && cs2.remainMs === 15 * 60 * 1000 - 1000 && D.game.coins === 100 && D.game.arcade.lastwar.gems === 1);
  ok('쿨타임 15분 경과 — ready true', LW.chestState(D, T0 + LW.FREE_CHEST_MS).ready === true && LW.chestState(D, T0 + LW.FREE_CHEST_MS - 1).ready === false);
  /* 즉시 병사 +1 구매 */
  const b = LW.buy(D, 'squad');
  ok('무료 상자 보석 1개로 즉시 시작 분대원 Lv1 구매', b.ok === true && b.cur === 'gems' && D.game.arcade.lastwar.gems === 0 && D.game.arcade.lastwar.lv.squad === 1);
  const c3 = LW.claimChest(D, T0 + LW.FREE_CHEST_MS);
  ok('두 번째 수령 — 보석 1 지급', c3.ok === true && D.game.arcade.lastwar.gems === 1 && D.game.coins === 200);
  /* localStorage 저장 예외에도 안전 */
  D.save = function () { throw new Error('quota exceeded'); };
  let threw = false, c4;
  try { c4 = LW.claimChest(D, T0 + 2 * LW.FREE_CHEST_MS); } catch (e) { threw = true; }
  ok('localStorage/저장 예외에도 안전 — 던지지 않고 보상 지급', !threw && c4 && c4.ok === true && D.game.arcade.lastwar.gems === 2, c4);
  D.save = origSave;

  /* 보드 DOM — Free Chest Ready! · 보석 지갑 · 무기 바 */
  D.game.arcade.lastwar.chestAt = 0; D.game.coins = 500; D.game.arcade.lastwar.gems = 1; D.game.arcade.lastwar.lv.atk = 7; D.game.arcade.lastwar.lv.squad = 0;
  const html = LW.render.boardHtml();
  ok('보드 — Free Chest Ready! · 보석 지갑(gem.png) · 보석 1 버튼 · DAMAGE Lv.7 어설트 라이플', /Free Chest Ready!/.test(html) && /lw-w-gem/.test(html) && /data-lw-chest="1"/.test(html) && /보석 1/.test(html) && /DAMAGE Lv\.7 · \uc5b4\uc124\ud2b8 라이플/.test(html));
  const host = env.doc.createElement('div'); host.className = 'lw-board-wrap hub'; host.setAttribute('data-lw-where', 'hub'); host.innerHTML = html; env.doc.body.appendChild(host);
  host.querySelector('[data-lw-chest="1"]').click();
  ok('상자 버튼 클릭 — 수령 + 보드 재렌더(쿨타임 카운트다운 표시)', D.game.arcade.lastwar.gems === 2 && /다음 상자 15:00/.test(host.innerHTML) || /다음 상자 14:5/.test(host.innerHTML), host.innerHTML.slice(0, 120));
  ok('수령 후 보드 — Free Chest Ready! 사라지고 비활성 버튼 + 다음 상자 카운트다운', /data-lw-chest="1" disabled/.test(host.innerHTML) && /다음 상자 /.test(host.innerHTML) && !/Free Chest Ready!/.test(host.innerHTML));
  /* 상자 버튼은 .lw-board 안에 있고 결과 카드에서도 동일 */
  ok('보드 HTML — lw-board-head · lw-cards 구조 유지', /lw-board-head/.test(html) && /lw-cards/.test(html) && /lw-card[^>]*data-lw-card="squad"/.test(html));
  env.close();
}

/* ================================================================ [F] 인런 — 2레인 타이어(+1/×2) · REVENUE 킬 코인 · 실패 보존 · 보석 마일스톤 · 보스 피격 */
section('[F] 인런 — 2레인 숫자 타이어(+1/×2) · REVENUE 킬 코인 13/15/29+ · 실패 코인 100% 보존 · 보석 마일스톤 · BEST 마커 · 보스 구름·넉백');
{
  ok('타이어 숫자 사다리 — 25 / 200 / 805 / 2K', LWfmtCheck());
  function LWfmtCheck() { const e = makeEnv(23); const L = e.LW; const r = L.TIRE_LADDER.join(',') === '25,200,805,2000' && L.fmtHP(25) === '25' && L.fmtHP(200) === '200' && L.fmtHP(805) === '805' && L.fmtHP(2000) === '2K' && L.tireLadderText() === '25 / 200 / 805 / 2K' && L.barrierHP(1, 0) === 25; e.close(); return r; }
  /* --- 2레인 장벽 + 보상 게이트 --- */
  {
    const env = makeEnv(25); const LW = env.LW, D = env.D, W = env.W;
    env.doc.getElementById('arcadePlay').classList.add('show'); env.doc.getElementById('arcadePlay').setAttribute('data-game', 'rush');
    D.game.arcade.lastwar.lv.rev = 0; D.game.arcade.lastwar.lv.squad = 0; D.game.arcade.lastwar.lv.atk = 0; D.game.arcade.lastwar.weaponSeen = 3;
    W.arcadeStart('rush', 1, {}); clearStage(env); const R = W.arcade.rush;
    step(env, 1, 0.016);
    let s = LW.runState();
    ok('1프레임 — 왼쪽(idx0) 숫자 타이어 스택(x −2.5 · tire true · variant 1) · 보상 +1 아군', s.barriers.length >= 1 && s.barriers[0].idx === 0 && s.barriers[0].x === -2.5 && s.barriers[0].tire === true && s.barriers[0].variant === 1 && s.barriers[0].reward === 'squad', s.barriers[0]);
    LW.debug.addBarrier(1, -6); s = LW.runState(); const i1 = s.barriers.findIndex(b => b.idx === 1);
    ok('오른쪽(idx1) 배럴 피라미드(x +2.5 · tire false) · 보상 ×2 분대 게이트', i1 >= 0 && s.barriers[i1].x === 2.5 && s.barriers[i1].tire === false && s.barriers[i1].reward === 'mul', s.barriers[i1]);
    /* 부수면 +1 / ×2 게이트 오픈 */
    env.DBG.rushSetSquad(5); LW.debug.addBarrier(0, -5); let snap = LW.runState(); let i0 = snap.barriers.findIndex(b => b.idx === 0 && b.z > -12);
    const r0 = LW.debug.hitBarrier(i0, 999999);
    ok('타이어 파괴 → OPEN! 게이트 · +1 아군(5→6)', r0.broken && r0.reward === 'squad' && R.squadN === 6 && /OPEN!/.test(String(r0.rewardInfo && r0.rewardInfo.text)) === false && r0.rewardInfo.text === '+1 아군!', r0);
    LW.debug.addBarrier(1, -5); snap = LW.runState(); const i1b = snap.barriers.findIndex(b => b.idx === 1 && b.z > -12);
    const r1 = LW.debug.hitBarrier(i1b, 999999);
    ok('오른쪽 파괴 → ×2 게이트 · 분대 6→12', r1.broken && r1.reward === 'mul' && R.squadN === 12 && r1.rewardInfo.text === '분대 ×2!', r1);
    env.close();
  }
  /* --- REVENUE 레벨 비례 킬 코인 13 / 15 / 29 --- */
  for (const [revLv, want] of [[0, 13], [1, 15], [8, 29]]) {
    const env = makeEnv(31 + revLv); const LW = env.LW, D = env.D, W = env.W;
    env.doc.getElementById('arcadePlay').classList.add('show'); env.doc.getElementById('arcadePlay').setAttribute('data-game', 'rush');
    D.game.arcade.lastwar.lv.rev = revLv; D.game.arcade.lastwar.weaponSeen = 3;
    W.arcadeStart('rush', 1, {}); clearStage(env); const R = W.arcade.rush;
    R.kills = (R.kills | 0) + 1; step(env, 1, 0.016);
    const s = LW.runState();
    ok('REVENUE Lv.' + revLv + ' — 좀비 1처치당 코인 +' + want + ' (killCoins 누적)', s.killCoins === want && s.killN === 1 && s.coins >= want && s.pops.some(t => /코인/.test(t)), { kc: s.killCoins, coins: s.coins, pops: s.pops });
    R.kills = (R.kills | 0) + 3; step(env, 1, 0.016);
    ok('REVENUE Lv.' + revLv + ' — 3처치 추가 +' + (want * 3), LW.runState().killCoins === want * 4 && LW.runState().killN === 4);
    env.close();
  }
  /* --- 실패해도 획득 코인 100% 영구 보존 --- */
  {
    const env = makeEnv(37); const LW = env.LW, D = env.D, W = env.W;
    env.doc.getElementById('arcadePlay').classList.add('show'); env.doc.getElementById('arcadePlay').setAttribute('data-game', 'rush');
    D.game.arcade.lastwar.lv.rev = 0; D.game.arcade.lastwar.weaponSeen = 3; D.game.coins = 500;
    W.arcadeStart('rush', 1, {}); clearStage(env); const R = W.arcade.rush;
    R.kills = 10; step(env, 1, 0.016);
    const coinBefore = D.game.coins; const runCoins = LW.runState().coins;
    const res = { win: false, stage: 1, stars: 0, coins: 10, xp: 5, score: 0 };
    W.onArcadeEnd('rush', res);
    ok('실패 정산 — run.coins 130 전액 res.coins·game.coins 에 보존 · lw.killCoins 130 · res.lw.gems', runCoins === 130 && res.coins === 140 && D.game.coins === coinBefore + 130 && res.lw.killCoins === 130 && res.lw.killN === 10, { res, coinBefore, after: D.game.coins });
    ok('실패 정산 — res.lw 무기 정보 · lwzGunTier 정리', res.lw.weapon === '기본총' && res.lw.gunTier === 1 && res.lw.gunK === 1 && R.lwzGunTier === 0);
    ok('실패 정산 — 피격/실패 햅틱 [40,20,40]', env.vib.some(p => JSON.stringify(p) === '[40,20,40]'), env.vib);
    env.close();
  }
  /* --- 진행 바: BEST 마커 라인 + 3단 보석 마일스톤(33/66/99) --- */
  {
    const env = makeEnv(41); const LW = env.LW, D = env.D, W = env.W, doc = env.doc;
    play: { doc.getElementById('arcadePlay').classList.add('show'); doc.getElementById('arcadePlay').setAttribute('data-game', 'rush'); }
    D.game.arcade.lastwar.bestPct = 40; D.game.arcade.lastwar.gems = 0; D.game.arcade.lastwar.weaponSeen = 3;
    W.arcadeStart('rush', 1, {}); clearStage(env); const R = W.arcade.rush; const len = R.cfg.length;
    const prog = doc.getElementById('lwProg');
    ok('진행 바 — BEST 마커 라인(40% 표시) · 3단 보석 마일스톤 아이콘(33/66/99)', !!prog.querySelector('.lw-prog-best') && prog.querySelector('.lw-prog-best').style.bottom === '40%' && /BEST 40%/.test(prog.querySelector('.lw-prog-best b').textContent) && prog.querySelector('.lw-prog-best').classList.contains('show') && prog.querySelectorAll('.lw-prog-ms i').length === 3 && Array.from(prog.querySelectorAll('.lw-prog-ms i')).map(n => n.getAttribute('data-ms')).join(',') === '33,66,99');
    env.vib.length = 0;
    env.DBG.rushSetTravel(len * 0.20); step(env, 1, 0.016);
    ok('20% — 마일스톤 미달성(gems 0) · pct 20 · fill 20%', LW.runState().pct === 20 && LW.runState().gems === 0 && prog.querySelector('.lw-prog-fill').style.height === '20%');
    env.DBG.rushSetTravel(len * 0.33); step(env, 1, 0.016);
    ok('33% 도달 — 보석 +1 · st.gems 1 · 마일스톤 기록 · 팝업 · 햅틱 [15,22,32]', LW.runState().gems === 1 && D.game.arcade.lastwar.gems === 1 && LW.runState().milestones.indexOf(33) >= 0 && LW.runState().pops.some(t => /보석 \+1!/.test(t)) && env.vib.some(p => JSON.stringify(p) === '[15,22,32]') && prog.querySelector('.lw-prog-ms i[data-ms="33"]').classList.contains('on'), { gems: LW.runState().gems, pops: LW.runState().pops.slice(-3) });
    step(env, 2, 0.016); ok('33% 재틱 — 중복 지급 0', LW.runState().gems === 1 && D.game.arcade.lastwar.gems === 1);
    env.DBG.rushSetTravel(len * 0.66); step(env, 1, 0.016);
    ok('66% — 보석 +1 (누적 2)', LW.runState().gems === 2 && D.game.arcade.lastwar.gems === 2 && prog.querySelector('.lw-prog-ms i[data-ms="66"]').classList.contains('on'));
    env.DBG.rushSetTravel(len * 0.99); step(env, 1, 0.016);
    ok('99% — 보석 +2 (누적 4) · 3단 아이콘 모두 활성', LW.runState().gems === 4 && D.game.arcade.lastwar.gems === 4 && prog.querySelectorAll('.lw-prog-ms i.on').length === 3, { gems: LW.runState().gems });
    ok('BEST 돌파 — NEW BEST! 배지 · BEST 마커는 이전 최고 40% 유지', LW.runState().newBest === true && prog.querySelector('.lw-newbest').classList.contains('on') && prog.querySelector('.lw-prog-best').style.bottom === '40%');
    env.close();
  }
  /* --- 보스전 손맛: 붉은/주황 피격 구름(기존 R.fx 재사용) + 짧은 넉백 + 140ms 햅틱 --- */
  {
    const env = makeEnv(43); const LW = env.LW, D = env.D, W = env.W;
    env.doc.getElementById('arcadePlay').classList.add('show'); env.doc.getElementById('arcadePlay').setAttribute('data-game', 'rush');
    D.game.arcade.lastwar.weaponSeen = 3;
    W.arcadeStart('rush', 1, {}); clearStage(env); const R = W.arcade.rush;
    const bursts = []; const origBurst = R.fx.burst; R.fx.burst = function (x, y, z, o) { bursts.push({ x, y, z, color: o && o.color, tex: o && o.tex }); return origBurst.apply(this, arguments); };
    const B = LW.debug.spawnBoss(); env.advance(2000); env.vib.length = 0; bursts.length = 0;
    LW.debug.hitBoss(5);
    ok('보스 피격 — 기존 R.fx.burst 소프트 먼지 풀 재사용(붉은 0xff5a2a / 주황 0xffb347) · 드로우콜 추가 0', bursts.some(b => b.color === 0xff5a2a || b.color === 0xffb347) && bursts.every(b => b.tex === 'smoke_03'), bursts);
    ok('보스 피격 — 짧은 넉백 플래시(B.knockT 0.14) · 햅틱 [10]', LW.runState().boss && LW.runState().boss.knockT === 0.14 && env.vib.some(p => JSON.stringify(p) === '[10]'), { boss: LW.runState().boss, vib: env.vib });
    env.close();
  }
}

/* ================================================================ [G] 결과 카드 */
section('[G] #arcadeResult — 보석/무기 요약 · 강화 버튼 · 한 번 더(.res-btns) 구조 유지');
{
  const env = makeEnv(47); const LW = env.LW, D = env.D, W = env.W, doc = env.doc;
  doc.getElementById('arcadePlay').classList.add('show'); doc.getElementById('arcadePlay').setAttribute('data-game', 'rush');
  D.game.arcade.lastwar.lv.atk = 8; D.game.arcade.lastwar.lv.rev = 0; D.game.arcade.lastwar.weaponSeen = 3; D.game.arcade.lastwar.gems = 0; D.game.coins = 999999;
  W.arcadeStart('rush', 2, {}); clearStage(env); const R = W.arcade.rush; const len = R.cfg.length;
  env.DBG.rushSetTravel(len * 0.33); step(env, 1, 0.016);
  const res = { win: false, stage: 2, stars: 0, coins: 20, xp: 8, score: 100 };
  W.onArcadeEnd('rush', res);
  ok('정산 — res.lw.gems 1 · weapon 어설트 라이플 · atkLv 8 · gunK 1.5', res.lw && res.lw.gems === 1 && res.lw.weapon === '어설트 라이플' && res.lw.atkLv === 8 && res.lw.gunK === 1.5, res.lw);
  const resEl = doc.getElementById('arcadeResult'); resEl.classList.add('show');
  resEl.innerHTML = '<div class="res-card rush"><div class="res-btns"><button type="button" data-res-again="1">한 번 더</button><button type="button" data-res-hub="1">오락실로</button></div></div>';
  LW.render.result();
  const wrap = resEl.querySelector('.lw-board-wrap[data-lw-where="result"]');
  ok('결과 카드 — .res-btns 앞에 강화 보드 주입 · 보석 +1 요약 · DAMAGE Lv.8 어설트 라이플 · 무료 상자 버튼', !!wrap && wrap.nextElementSibling && wrap.nextElementSibling.classList.contains('res-btns') && /보석 \+1/.test(wrap.innerHTML) && /DAMAGE Lv\.8 · \uc5b4\uc124\ud2b8 라이플/.test(wrap.innerHTML) && /data-lw-chest="1"/.test(wrap.innerHTML));
  const buyBtn = wrap.querySelector('[data-lw-buy="atk"]');
  const beforeCoins = D.game.coins;
  buyBtn.click();
  ok('결과창 강화 버튼 클릭 — 실제 구매(코인 차감·Lv 상승) + 보드 재렌더', D.game.arcade.lastwar.lv.atk === 9 && D.game.coins < beforeCoins && resEl.querySelector('.lw-board-wrap[data-lw-where="result"] .lw-card[data-lw-card="atk"]').textContent.indexOf('Lv.9') >= 0);
  ok('재렌더 후에도 .res-btns 및 한 번 더 버튼 그대로', !!resEl.querySelector('.res-btns [data-res-again="1"]') && resEl.querySelector('.res-btns [data-res-again="1"]').textContent === '한 번 더' && !!resEl.querySelector('.res-btns [data-res-hub="1"]'));
  ok('결과 보드에 강화 4종 버튼 모두 존재(연사·공격력·수익·시작 분대원)', ['rate', 'atk', 'rev', 'squad'].every(id => !!resEl.querySelector('.lw-board-wrap [data-lw-buy="' + id + '"]')));
  env.close();
}

console.log('\n============================================================');
console.log('  v180-rush-lwz — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
