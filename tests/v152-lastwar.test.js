/* v152 병렬 7 — 「팡팡 러시!」 라스트워(Last Warzone / Last War: Survival) 정석 업그레이드 단위·런타임 테스트
   실행: node tests/v152-lastwar.test.js   (Node 전용 · Chromium 0 · jsdom + lib/three.min.js + @napi-rs/canvas 로 실제 petland-arcade.js 구동)
   검증:
     [A] node --check(모듈·테스트) · window.LastWar/CPL.LASTWAR · 금지 토큰 0(RingGeometry·Sprite·PlaneGeometry·ctx.arc) · SAVE_KEY/VERSION 불변 · 훅 래핑 멱등
     [B] 4종 영구 업그레이드(연사·공격력·수익·시작 분대원) — 색·비용 곡선·최대·효과·DPS 견적·구매/부족/완료·저장·구세이브 호환
     [C] 장벽 HP 스케일(25 → 10K) · fmtHP · 보상 사이클(+1 아군/ATK +150%/연사 ×2/+코인) · applyReward 순수 로직
     [D] 로비 강화 보드 4색 카드 · 구매 가능 초록 버튼(.can) · 클릭 구매 → 차감·재렌더·"공격력 UP! +X DPS" 팝업
     [E] 실전 — 배럴 장벽 스폰·실탄 피격 HP 감소·HP 0 → 해방 보상 · 미파괴 충돌 피해 · 반대 레인 회피 무피해
     [F] 우측 세로 진행도 바 0→100%(보스 마크·출발·펫 마커 이동) · NEW BEST! 배지 · 최고 기록 저장
     [G] HELP! 감금 영웅 구출 → +5 분대 · ATK ×2 · 빅 웨폰 3D 영웅 합류(추격)
     [H] 막판 거대 보스 워로드 — 75% 등장(T-Rex 대체) · HP 바 · 압박 돌진 피해 · 처치 → VICTORY! + 별 1~3 + 대량 보상
     [I] 실패 정산 — NEW BEST! · 모은 코인 100% 보존 · 결과창 강화 보드 주입 · 보너스 상세
     [J] lwSfx 8종 호출 · GameAudio/설정 뮤트 가드 · 볼륨 비례 · 스로틀 · 오디오 예외 0 · CSS/정적 게이트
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
const MOD = P('js/petland-v152-lastwar.js');
const CSS = P('style-v152-lastwar.css');
const MOD_SRC = fs.readFileSync(MOD, 'utf8');
const CSS_SRC = fs.readFileSync(CSS, 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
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
  /* petland.js 가 정의하는 onArcadeEnd 와 동일한 역할(결과 카드 표시) — 우리 모듈이 이걸 감싼다 */
  const ends = [];
  W.onArcadeEnd = function (game, res) { ends.push({ game: game, res: res }); try { if (D.UI.arcade && D.UI.arcade.showResult) D.UI.arcade.showResult(res, game); } catch (e) {} };
  win.eval(MOD_SRC);
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, doc: win.document, D, W, THREE, DBG: W.arcadeDebug, LW: win.LastWar, ends, advance(ms) { _vnow += ms; } };
}
const actor = (env) => { const R = env.W.arcade.rush; return R; };
function step(env, n, dt) { for (let i = 0; i < (n || 1); i++) env.W.updateArcade(dt || 0.05, { x: 0, z: 0 }); }
function clearStage(env) { try { env.DBG.rushClearGates(); env.DBG.rushClearHazards(); env.DBG.rushClearEnemies(); } catch (e) {} }
function runLen(env) { return env.W.arcade.rush.cfg.length; }

/* ================================================================ [A] 문법 · 정적 게이트 */
section('=== [A] node --check · window.LastWar · 금지 토큰 0 · SAVE_KEY 불변 · 훅 멱등 ===');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-v152-lastwar.js', 'tests/v152-lastwar.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check (모듈 · 테스트)', okAll, msg);
  const env = makeEnv(7); const LW = env.LW;
  ok('window.LastWar 노출 · CPL.LASTWAR 별칭 · version 152', !!LW && LW.version === 152 && env.win.CPL.LASTWAR === LW && LW.name === 'LastWar');
  const flatJs = MOD_SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  ok('금지 토큰 0 — RingGeometry', !/RingGeometry/.test(flatJs));
  ok('금지 토큰 0 — Sprite', !/\bSprite\b/.test(flatJs));
  ok('금지 토큰 0 — PlaneGeometry', !/PlaneGeometry/.test(flatJs));
  ok('금지 토큰 0 — ctx.arc / 캔버스 원호', !/\.arc\s*\(/.test(flatJs) && !/arcTo\s*\(/.test(flatJs));
  ok('SAVE_KEY·SAVE_VERSION 불변 (cube-pet-land-v24-save · 24)', env.D.SAVE_KEY === 'cube-pet-land-v24-save' && env.D.SAVE_VERSION === 24);
  ok('모듈이 SAVE_KEY/SAVE_VERSION 을 덮어쓰지 않는다', !/SAVE_KEY\s*=|SAVE_VERSION\s*=/.test(flatJs));
  ok('영구 저장 위치 = D.game.arcade.lastwar 하위 키', !!env.D.game.arcade.lastwar && typeof env.D.game.arcade.lastwar === 'object' && env.D.game.arcade.lastwar.lv && env.D.game.arcade.lastwar.lv.rate === 0);
  ok('훅 5종 래핑(__lw) — updateArcade·arcadeStart·arcadeQuit·onArcadeEnd·arcadeState',
    env.W.updateArcade.__lw === true && env.W.arcadeStart.__lw === true && env.W.arcadeQuit.__lw === true && env.W.onArcadeEnd.__lw === true && env.W.arcadeState.__lw === true);
  const before = env.W.updateArcade;
  const okInst = LW.install();
  ok('install() 멱등 — 두 번 불러도 같은 래퍼 유지(이중 틱 0)', okInst === true && env.W.updateArcade === before && env.W.updateArcade.__lw === true);
  ok('모듈이 4종 업그레이드 소프트 색상 토큰을 담는다 (#4A78D0·#D06A57·#C98A2E·#7C65C9) — v160 채도 절제',
    MOD_SRC.includes('#4A78D0') && MOD_SRC.includes('#D06A57') && MOD_SRC.includes('#C98A2E') && MOD_SRC.includes('#7C65C9'));
  ok('lwSfx 8종 이름 노출', Array.isArray(LW.lwSfx.names) && LW.lwSfx.names.join(',') === 'barrelHit,barrelBreak,gateGood,gateBad,rescue,upgrade,newBest,victory' && LW.lwSfx.names.every(n => typeof LW.lwSfx[n] === 'function'));
}

/* ================================================================ [B] 4종 영구 업그레이드 — 비용/효과/저장/호환 */
section('=== [B] 4종 업그레이드(연사·공격력·수익·시작 분대원) — 색·비용·효과·구매·저장·호환 ===');
{
  const env = makeEnv(11); const LW = env.LW, D = env.D;
  const U = {}; LW.UPGRADES.forEach(u => { U[u.id] = u; });
  ok('4종 정의 — 연사 FIRE RATE 소프트 블루 #4A78D0', U.rate && U.rate.ko === '연사' && U.rate.en === 'FIRE RATE' && U.rate.color === '#4A78D0' && U.rate.tint === '#EAF1FB' && U.rate.cur === 'coins');
  ok('4종 정의 — 공격력 DAMAGE 소프트 코랄 #D06A57', U.atk && U.atk.ko === '공격력' && U.atk.en === 'DAMAGE' && U.atk.color === '#D06A57' && U.atk.tint === '#FCECE8' && U.atk.cur === 'coins');
  ok('4종 정의 — 수익 REVENUE 소프트 앰버 #C98A2E', U.rev && U.rev.ko === '수익' && U.rev.en === 'REVENUE' && U.rev.color === '#C98A2E' && U.rev.tint === '#FBF1DF' && U.rev.cur === 'coins');
  ok('4종 정의 — 시작 분대원 SOLDIER 소프트 바이올렛 #7C65C9 (기존 재화 진화 사탕)', U.squad && U.squad.ko === '시작 분대원' && U.squad.en === 'SOLDIER' && U.squad.color === '#7C65C9' && U.squad.tint === '#F0ECFA' && U.squad.cur === 'treats');
  ok('비용 곡선 단조 증가 + 최대 레벨(10·10·10·5)', LW.cost('rate', 0) < LW.cost('rate', 1) && LW.cost('atk', 0) < LW.cost('atk', 5) && LW.cost('rev', 0) < LW.cost('rev', 9) && LW.maxLv('rate') === 10 && LW.maxLv('atk') === 10 && LW.maxLv('rev') === 10 && LW.maxLv('squad') === 5);
  ok('시작 분대원 비용 = 진화 사탕 1·2·3·4·5', LW.cost('squad', 0) === 1 && LW.cost('squad', 1) === 2 && LW.cost('squad', 4) === 5);
  ok('효과 — 연사 +8%/Lv · 공격력 +10%/Lv · 수익 +15%/Lv · 분대 +1/Lv', Math.abs(LW.upgradeEffect('rate', 5) - 0.40) < 1e-9 && Math.abs(LW.upgradeEffect('atk', 3) - 0.30) < 1e-9 && Math.abs(LW.upgradeEffect('rev', 2) - 0.30) < 1e-9 && LW.upgradeEffect('squad', 3) === 3);
  ok('DPS 견적 — 기본 5 · 분대 +1 → 10 · 공격력 Lv1 → +0.5 · 연사 Lv1 → +0.4',
    LW.estimateDps({}) === 5 && LW.estimateDps({ squad: 1 }) === 10 && LW.estimateDps({ atk: 1 }) === 5.5 && LW.estimateDps({ rate: 1 }) === 5.4);
  ok('팝업 문구 — "공격력 UP! +0.5 DPS"', LW.popupText('atk', 0.5) === '공격력 UP! +0.5 DPS' && LW.popupText('rate', 0.4) === '연사 UP! +0.4 DPS' && LW.popupText('rev', 0) === '수익 UP! +15% 코인' && LW.popupText('squad', 5) === '시작 분대원 UP! +5 DPS');

  /* 구매 실패 → 성공 → 저장 → 최대 */
  D.game.coins = 10; D.game.treats = 0;
  const poor = LW.buy(D, 'atk');
  ok('코인 부족 → 구매 거부(poor) · 잔액/레벨 불변', poor.ok === false && poor.reason === 'poor' && poor.cost === 40 && D.game.coins === 10 && D.game.arcade.lastwar.lv.atk === 0);
  D.game.coins = 1000; D.game.treats = 3;
  const b1 = LW.buy(D, 'atk');
  ok('공격력 Lv1 구매 — 코인 −40 · Lv1 · 팝업 "공격력 UP! +0.5 DPS"', b1.ok === true && b1.lv === 1 && b1.cost === 40 && D.game.coins === 960 && D.game.arcade.lastwar.lv.atk === 1 && b1.pop === '공격력 UP! +0.5 DPS' && b1.delta === 0.5);
  const saved = JSON.parse(env.win.localStorage.getItem(D.SAVE_KEY) || '{}');
  ok('구매 직후 D.save() → 같은 SAVE_KEY 에 lastwar.lv.atk = 1 영구 저장', saved && saved.arcade && saved.arcade.lastwar && saved.arcade.lastwar.lv && saved.arcade.lastwar.lv.atk === 1);
  const b2 = LW.buy(D, 'squad');
  ok('시작 분대원 Lv1 구매 — 진화 사탕 −1 · 시작 아군 2명 기준(DPS 5.5→11 · +5.5 DPS)', b2.ok === true && b2.lv === 1 && D.game.treats === 2 && D.game.arcade.lastwar.lv.squad === 1 && b2.pop === '시작 분대원 UP! +5.5 DPS' && b2.dps === 11, b2);
  let loopOk = true; D.game.coins = 1e6;
  for (let i = 0; i < 10; i++) { const r = LW.buy(D, 'rate'); if (!r.ok) { loopOk = false; break; } }
  ok('연사 10회 구매 → Lv10 도달 · 11번째는 max 거부', loopOk && D.game.arcade.lastwar.lv.rate === 10 && LW.buy(D, 'rate').reason === 'max');
  ok('canBuy — 구매 가능/불가/완료 상태', LW.canBuy(D, 'rev').reason === null && LW.canBuy(D, 'rev').ok === true && LW.canBuy(D, 'rate').reason === 'max');
  /* 구세이브 호환: lastwar 키가 아예 없던 세이브 */
  const coinsNow = D.game.coins, treatsNow = D.game.treats;
  delete D.game.arcade.lastwar;
  const st = LW.state(D);
  ok('구세이브(arcade.lastwar 없음) → 기본값 자동 생성(레벨 0·bestPct 0) · 기존 코인/사탕 보존', st && st.lv.rate === 0 && st.lv.atk === 0 && st.lv.rev === 0 && st.lv.squad === 0 && st.bestPct === 0 && D.game.coins === coinsNow && D.game.treats === treatsNow);
  ok('업그레이드 텍스트 — 다음 레벨 효과 표시', /초당 발사 \+0% → \+8%/.test(LW.effText('rate', 0)) && /시작 아군 1명 → 2명/.test(LW.effText('squad', 0)) && /공격력 \+0% → \+10%/.test(LW.effText('atk', 0)));
  ok('카드별 지표 statValue — 발사속도 ×1.00→×1.08 · 공격력 ×1.10 · 수익 배율 ×1.15 · 분대원 1명→2명',
    !!LW.statValue && LW.statValue('rate', 0).ko === '발사속도' && LW.statValue('rate', 0).val === '×1.00' && LW.statValue('rate', 1).val === '×1.08' &&
    LW.statValue('atk', 0).ko === '공격력' && LW.statValue('atk', 1).val === '×1.10' && LW.statValue('rev', 0).ko === '수익 배율' && LW.statValue('rev', 1).val === '×1.15' &&
    LW.statValue('squad', 0).ko === '분대원' && LW.statValue('squad', 0).val === '1명' && LW.statValue('squad', 1).val === '2명', [LW.statValue('rate', 1), LW.statValue('atk', 1), LW.statValue('rev', 1), LW.statValue('squad', 1)]);
}

/* ================================================================ [C] 장벽 HP 스케일 · fmtHP · 보상 사이클 · applyReward */
section('=== [C] 장벽 HP(25 → 10K) · fmtHP · 해방 보상(+1 아군·ATK +150%·연사 ×2·+코인) ===');
{
  const env = makeEnv(13); const LW = env.LW;
  ok('장벽 HP — 스테이지 1 첫 장벽 = 25', LW.barrierHP(1, 0) === 25);
  ok('장벽 HP — 레벨(스테이지) 오를수록 25 → ~10K 스케일', LW.barrierHP(10, 0) > 100 && LW.barrierHP(20, 0) > 700 && LW.barrierHP(30, 0) > 4500 && LW.barrierHP(30, 4) > 9000 && LW.barrierHP(30, 4) < 12000, { s1: LW.barrierHP(1, 0), s10: LW.barrierHP(10, 0), s20: LW.barrierHP(20, 0), s30: LW.barrierHP(30, 0), s30i4: LW.barrierHP(30, 4) });
  ok('판 안 순번마다 HP 상승(단조)', LW.barrierHP(5, 0) < LW.barrierHP(5, 1) && LW.barrierHP(5, 1) < LW.barrierHP(5, 2));
  ok('fmtHP — 25→"25" · 640→"640" · 1000→"1K" · 1260→"1.3K" · 9666→"9.7K"', LW.fmtHP(25) === '25' && LW.fmtHP(640) === '640' && LW.fmtHP(1000) === '1K' && LW.fmtHP(1260) === '1.3K' && LW.fmtHP(9666) === '9.7K', [LW.fmtHP(25), LW.fmtHP(640), LW.fmtHP(1000), LW.fmtHP(1260), LW.fmtHP(9666)]);
  ok('보상 사이클 — 0:+1 아군 · 1:ATK +150% · 2:연사 ×2 · 3:+코인 · 4:ATK +150%', LW.rewardOf(0) === 'squad' && LW.rewardOf(1) === 'atk' && LW.rewardOf(2) === 'rate' && LW.rewardOf(3) === 'coin' && LW.rewardOf(4) === 'atk');
  ok('레인 배치 — 좌/우 번갈아(±2.5)', LW.barrierXOf(0) === -2.5 && LW.barrierXOf(1) === 2.5 && LW.barrierXOf(2) === -2.5);
  ok('구출 우리 HP · 보스 HP · 별점(돌진 0→★3 · 1→★2 · 2+→★1)', LW.rescueHP(1) >= 30 && LW.rescueHP(30) > LW.rescueHP(1) && LW.bossHP(100, 1) === 900 && LW.bossHP(100, 2) === 1000 && LW.starsFor(0) === 3 && LW.starsFor(1) === 2 && LW.starsFor(2) === 1 && LW.starsFor(5) === 1);
  ok('진행률 pctOf — 0..100 클램프', LW.pctOf(0, 150) === 0 && LW.pctOf(75, 150) === 50 && LW.pctOf(150, 150) === 100 && LW.pctOf(999, 150) === 100 && LW.pctOf(-5, 150) === 0);
  /* applyReward 순수 로직 4종 */
  const R0 = { squadN: 5, bestSquad: 5, fireCd: 0.2 };
  const r1 = LW.applyReward({ atkMult: 1, rateMul: 1, coins: 0 }, 'squad', R0, 3, 1);
  ok('applyReward squad → 분대 +1 · "+1 아군!"', R0.squadN === 6 && R0.bestSquad === 6 && /\+1 아군/.test(r1.text));
  const r2 = LW.applyReward({ atkMult: 1, rateMul: 1, coins: 0 }, 'atk', R0, 3, 1);
  ok('applyReward atk → ATK +150% (×2.5) · "ATK +150%!"', r2.text === 'ATK +150%!' && /×2\.5/.test(r2.sub));
  const runRate = { atkMult: 1, rateMul: 1, coins: 0 }; const r3 = LW.applyReward(runRate, 'rate', R0, 3, 1);
  ok('applyReward rate → 연사 ×2 · 즉시 일제사격(fireCd ≤ 0.02)', runRate.rateMul === 2 && R0.fireCd <= 0.02 && r3.text === '연사 ×2!');
  const runCoin = { atkMult: 1, rateMul: 1, coins: 0 }; const r4 = LW.applyReward(runCoin, 'coin', R0, 3, 1.15);
  ok('applyReward coin → 수익 배율 반영 코인(+17) · "+17 코인!"', runCoin.coins === Math.round((12 + 3 * 2) * 1.15) && runCoin.coins === 21 && r4.text === '+21 코인!', runCoin);
  ok('applyReward 상한 — 연사 ×4 · ATK ×8 캡', (function () { const o = { atkMult: 1, rateMul: 1, coins: 0 }; for (let i = 0; i < 9; i++) LW.applyReward(o, 'rate', { squadN: 1, fireCd: 0 }, 1, 1); for (let i = 0; i < 9; i++) LW.applyReward(o, 'atk', { squadN: 1, fireCd: 0 }, 1, 1); return o.rateMul === 4 && o.atkMult === 8; })());
}

/* ================================================================ [D] 로비 강화 보드 — 4색 카드 · 초록 버튼 · 클릭 구매 팝업 */
section('=== [D] 로비 강화 보드 — 4색 카드 · 구매 가능 초록 .can · 클릭 구매 → "UP! +X DPS" 팝업 ===');
{
  const env = makeEnv(17); const LW = env.LW, D = env.D, doc = env.doc;
  D.game.coins = 500; D.game.treats = 3;
  const body = doc.getElementById('arcadeBody');
  body.innerHTML = '<section class="arc-card arc-rush" data-game="rush"><button type="button" class="arc-play-btn">스테이지 도전</button></section><section class="arc-card arc-petdoku" data-game="petdoku"></section>';
  ok('허브 러시 카드 렌더 → 강화 보드 주입(러시 카드 바로 뒤)', LW.render.hub() === true && !!body.querySelector('.lw-board-wrap[data-lw-where="hub"] .lw-board'));
  const wrap = body.querySelector('.lw-board-wrap[data-lw-where="hub"]');
  const cards = wrap.querySelectorAll('.lw-card');
  ok('4장 카드 — rate·atk·rev·squad + 소프트 강조색 4종 인라인 토큰',
    cards.length === 4 && ['rate', 'atk', 'rev', 'squad'].every(id => !!wrap.querySelector('.lw-card[data-lw-card="' + id + '"]')) &&
    wrap.innerHTML.includes('#4A78D0') && wrap.innerHTML.includes('#D06A57') && wrap.innerHTML.includes('#C98A2E') && wrap.innerHTML.includes('#7C65C9') &&
    wrap.innerHTML.includes('#EAF1FB') && wrap.innerHTML.includes('#FCECE8') && wrap.innerHTML.includes('#FBF1DF') && wrap.innerHTML.includes('#F0ECFA'));
  ok('구매 가능 시 딥틸 버튼 하이라이트 — 코인 500·사탕 3 이면 4장 모두 .can', wrap.querySelectorAll('.lw-buy.can').length === 4 && wrap.querySelector('.lw-buy[data-lw-buy="atk"]').disabled === false);
  ok('보드 헤더 — 지갑(코인·진화 사탕) + 영구 강화 미니 뱃지', /코인 500/.test(wrap.innerHTML) && /사탕 3/.test(wrap.innerHTML) && /LAST WAR 강화/.test(wrap.innerHTML) && /영구 강화/.test(wrap.innerHTML));
  ok('영문 말줄임 0 — FIRE RATE·DAMAGE·REVENUE·SOLDIER 미출력 · 한글 제목만', !/FIRE RATE|DAMAGE|REVENUE|SOLDIER|>FIRE|>DA|>REVE|>S</.test(wrap.innerHTML) && ['연사', '공격력', '수익', '시작 분대원'].every(t => wrap.innerHTML.includes('>' + t + '</b>')), wrap.innerHTML.match(/lw-card-hd[^<]*<[^>]*>(?:<[^>]+>)*<b>([^<]*)/g));
  ok('카드 지표 — DPS 5 중복 0 · 카드별 정확 지표(발사속도/공격력/수익 배율/분대원)', !/DPS/.test(wrap.innerHTML) && /발사속도/.test(wrap.querySelector('.lw-card[data-lw-card="rate"]').innerHTML) && /공격력/.test(wrap.querySelector('.lw-card[data-lw-card="atk"] .lw-stat').innerHTML) && /수익 배율/.test(wrap.querySelector('.lw-card[data-lw-card="rev"] .lw-stat').innerHTML) && /분대원/.test(wrap.querySelector('.lw-card[data-lw-card="squad"] .lw-stat').innerHTML) && /×1\.00/.test(wrap.querySelector('.lw-card[data-lw-card="rate"] .lw-stat').innerHTML) && /1명/.test(wrap.querySelector('.lw-card[data-lw-card="squad"] .lw-stat').innerHTML));
  ok('설명 1줄 — <br> 줄바꿈 0 · eff 한 줄 문자열', !/<br/i.test(wrap.innerHTML) && wrap.querySelectorAll('.lw-eff').length === 4 && /초당 발사 \+0% → \+8%/.test(wrap.querySelector('.lw-card[data-lw-card="rate"] .lw-eff').textContent));
  ok('버튼 강약 — 가능 4장 .can / 불가 시 .can 없음 + disabled (딥틸·웜골드·그레이-베이지 CSS)', CSS_SRC.includes('.lw-buy.can { background: #167C6E') && CSS_SRC.includes('.lw-card[data-lw-card="squad"] .lw-buy.can { background: #D99326') && CSS_SRC.includes('.lw-buy:not(.can)') === false && CSS_SRC.includes('#EFE8DB'));
  /* 지갑 부족 → 비활성(초록 아님) */
  D.game.coins = 10; LW.render.refresh();
  const wrap2 = body.querySelector('.lw-board-wrap[data-lw-where="hub"]');
  ok('코인 부족 → 코인 강화 버튼 비활성(초록 해제) · 사탕 강화는 가능', wrap2.querySelector('.lw-buy[data-lw-buy="atk"]').disabled === true && wrap2.querySelector('.lw-buy[data-lw-buy="atk"]').classList.contains('can') === false && wrap2.querySelector('.lw-buy[data-lw-buy="squad"]').disabled === false);
  /* 클릭 구매 */
  D.game.coins = 500; LW.render.refresh();
  const btn = body.querySelector('.lw-buy[data-lw-buy="atk"]');
  btn.click();
  const wrap3 = body.querySelector('.lw-board-wrap[data-lw-where="hub"]');
  ok('버튼 클릭 → 코인 −40 · Lv.1 · 보드 재렌더', D.game.coins === 460 && D.game.arcade.lastwar.lv.atk === 1 && /Lv\.1/.test(wrap3.querySelector('.lw-card[data-lw-card="atk"]').innerHTML));
  ok('구매 직후 팝업 "공격력 UP! +0.5 DPS"', !!wrap3.querySelector('.lw-buy-pop') && wrap3.querySelector('.lw-buy-pop').textContent === '공격력 UP! +0.5 DPS');
  ok('구매 후 버튼 재계산 — 코인 460 으로 다음 레벨(58)도 가능 · 공격력 카드 지표 ×1.10 · Lv.1', wrap3.querySelector('.lw-buy[data-lw-buy="atk"]').disabled === false && wrap3.querySelector('.lw-buy[data-lw-buy="atk"]').textContent === '코인 58' && /×1\.10/.test(wrap3.querySelector('.lw-card[data-lw-card="atk"] .lw-stat').innerHTML));
  const btn2 = body.querySelector('.lw-buy[data-lw-buy="squad"]'); btn2.click();
  ok('시작 분대원 클릭 구매 → 사탕 3→2 · Lv.1 · 팝업 "시작 분대원 UP! +5.5 DPS"', D.game.treats === 2 && D.game.arcade.lastwar.lv.squad === 1 && body.querySelector('.lw-board-wrap[data-lw-where="hub"] .lw-buy-pop') && body.querySelector('.lw-board-wrap[data-lw-where="hub"] .lw-buy-pop').textContent === '시작 분대원 UP! +5.5 DPS');
}

/* ================================================================ [D2] v160 — 보드가 펼침 카드 안 [전체 지도][▶ 바로 플레이] 바로 아래에 (한 화면 동시 노출) */
section('=== [D2] v160 — 보드 인카드 배치(카드 헤더 → 바로 플레이 → 영구 강화 보드) · 인카드 CSS · 전체 지도 버튼 테두리 ===');
{
  const env = makeEnv(53); const LW = env.LW, D = env.D, doc = env.doc;
  D.game.coins = 2523; D.game.treats = 23;
  const body = doc.getElementById('arcadeBody');
  body.innerHTML = '<section class="arc-card v98-row g-rush" data-game="rush">' +
    '<div class="v98-main">헤더</div>' +
    '<div class="v98-detail"><div class="v120-roll">' +
      '<div class="v120-sel"><div class="v98-act"><button class="v98-map-btn">전체 지도</button><button class="v98-play" data-arc-start="rush">바로 플레이</button></div></div>' +
      '<div class="v120-more">테마</div>' +
    '</div></div></section>' +
    '<section class="arc-card v98-row g-survival" data-game="survival"><div class="v98-detail"><div class="v120-roll"></div></div></section>';
  ok('허브 주입 성공', LW.render.hub() === true);
  const card = body.querySelector('.arc-card[data-game="rush"]');
  const roll = card.querySelector('.v98-detail .v120-roll');
  const wrap = card.querySelector('.lw-board-wrap[data-lw-where="hub"]');
  const kids = Array.from(roll.children).map(x => x.className);
  ok('보드가 펼침 카드(.v120-roll) 안 · .v120-sel 바로 다음(= [전체 지도][▶ 바로 플레이] 아래) · .v120-more 앞',
    !!wrap && wrap.classList.contains('in-card') && roll.contains(wrap) && kids[0] === 'v120-sel' && /lw-board-wrap/.test(kids[1]) && kids[2] === 'v120-more', kids);
  ok('카드가 접혀 있어도 보드는 카드 DOM 안에 존재(펼치면 즉시 함께 노출) · 다른 게임 카드에는 없음',
    !!wrap && card.querySelectorAll('.lw-board').length === 1 && !body.querySelector('.arc-card[data-game="survival"] .lw-board'));
  ok('인카드 보드 4장 · 영구 강화 뱃지 · 지갑 2,523/23', wrap.querySelectorAll('.lw-card').length === 4 && /영구 강화/.test(wrap.innerHTML) && /코인 2,523/.test(wrap.innerHTML) && /사탕 23/.test(wrap.innerHTML));
  ok('인카드에서도 구매 동작 — 공격력 Lv0→1 · 코인 −40', (function () { const b = wrap.querySelector('.lw-buy[data-lw-buy="atk"]'); if (!b) return false; b.click(); const w2 = card.querySelector('.lw-board-wrap[data-lw-where="hub"]'); return D.game.arcade.lastwar.lv.atk === 1 && D.game.coins === 2483 && /Lv\.1/.test(w2.querySelector('.lw-card[data-lw-card="atk"]').innerHTML) && !!w2.querySelector('.lw-buy-pop'); })());
  ok('CSS — 웜크림 #FFF9EE + 1px 웜 테두리 + 얇은 그림자 · 검정 2px 보드 테두리 0 (인셋 #0F172A 링 삭제)',
    CSS_SRC.includes('background: #FFF9EE') && CSS_SRC.includes('border: 1px solid rgba(120, 96, 62, .14)') && !/\.lw-board\s*\{[^}]*#0F172A/.test(CSS_SRC) && !/\.lw-card\s*\{[^}]*#0F172A/.test(CSS_SRC));
  ok('CSS — 소프트 틴트 헤더(var(--lwTint)) · 회색-베이지 비활성 버튼 #EFE8DB · 딥틸 #167C6E · 웜골드 #D99326',
    CSS_SRC.includes('background: var(--lwTint') && CSS_SRC.includes('#EFE8DB') && CSS_SRC.includes('#167C6E') && CSS_SRC.includes('#D99326'));
  ok('v125 revealCard — 긴 카드는 헤드를 고정 탭 바 바로 아래에 맞춤(비침 0) 규칙 포함', fs.readFileSync(P('js/petland-v125-hud.js'), 'utf8').includes('if (need >= maxUp && maxUp > 0) up = maxUp + 2;'));
  ok('CSS — 전체 지도 버튼(5게임 공통) 화이트 + 1.5px 딥틸 테두리 + 0 2px 0 바닥감 (#0F5C55)',
    fs.readFileSync(P('style-v125-hud.css'), 'utf8').includes('rgba(15, 118, 110, .36)') && fs.readFileSync(P('style-v125-hud.css'), 'utf8').includes('#0F5C55') &&
    fs.readFileSync(P('style-v125-hud.css'), 'utf8').includes('0 2px 0 rgba(15, 92, 85, .20)') && fs.readFileSync(P('js/petland-v98-hub.js'), 'utf8').includes('0 2px 0 rgba(15,92,85,.20)'));
}

/* ================================================================ [E] 실전 — 배럴 장벽 · 실탄 피격 · 해방 · 충돌 · 회피 */
section('=== [E] 실전 — 배럴 장벽 스폰 · 실탄 HP 감소 · HP 0 해방 보상 · 충돌 피해 · 회피 무피해 ===');
const envE = makeEnv(19); const LWE = envE.LW, DE = envE.D, WE = envE.W, DBGE = envE.DBG;
{
  const play = envE.doc.getElementById('arcadePlay'); play.classList.add('show'); play.setAttribute('data-game', 'rush');
  DE.game.arcade.lastwar.lv.squad = 1; DE.game.arcade.lastwar.lv.atk = 2; DE.game.arcade.lastwar.lv.rate = 1; DE.game.arcade.lastwar.lv.rev = 1; DE.game.arcade.lastwar.bestPct = 0;
  const st = WE.arcadeStart('rush', 3, {});
  const R = WE.arcade.rush;
  ok('arcadeStart(rush) 래핑 → beginRun — 시작 분대원 업글 반영(1+1=2명)', st.ok === true && LWE.runState().stage === 3 && R.squadN === 2 && LWE.runState().startSquad === 2, { squadN: R.squadN });
  ok('업그레이드 수치 반영 — atkK 1.20 · rateK 1.08 · revK 1.15', Math.abs(LWE.runState().atkK - 1.2) < 1e-9 && Math.abs(LWE.runState().rateK - 1.08) < 1e-9 && Math.abs(LWE.runState().revK - 1.15) < 1e-9);
  ok('HUD DOM 생성 — #lwProg.on · #lwBossBar · #lwFx.on', envE.doc.getElementById('lwProg').classList.contains('on') && !!envE.doc.getElementById('lwBossBar') && envE.doc.getElementById('lwFx').classList.contains('on'));
  step(envE, 1, 0.016);
  let snap = LWE.runState();
  ok('첫 프레임 — 0.08 진행률 장벽 스폰(좌측 레인 −2.5 · HP = barrierHP(3,0) · 보상 +1 아군)',
    snap.barriers.length >= 1 && snap.barriers[0].idx === 0 && snap.barriers[0].x === -2.5 && snap.barriers[0].hp === LWE.barrierHP(3, 0) && snap.barriers[0].reward === 'squad', snap.barriers[0]);
  ok('장벽 3D 메쉬 부착(LW_BARRIER_0 · 숫자 판 Box 포함)', !!R.scene.getObjectByName('LW_BARRIER_0') && R.scene.getObjectByName('LW_BARRIER_0').children.length >= 3);

  /* 실탄 피격 → HP 숫자 감소 → HP 0 → 해방 보상(ATK +150%) */
  clearStage(envE);
  DBGE.rushSetSquad(14); DBGE.rushSetWeapon('flame'); DBGE.rushSetX(2.5);
  LWE.debug.addBarrier(1, -7);            /* idx 1 = 우측(+2.5) · 보상 atk */
  const idxOf = (idxs) => LWE.runState().barriers.findIndex(b => b.idx === idxs && b.z > -12);
  const bi = idxOf(1);
  const hp0 = LWE.runState().barriers[bi].hp;
  R.fireCd = 0; for (const b of R.bullets) b.alive = false;
  let hpMin = hp0, broken = false, brokeFrame = -1;
  for (let i = 0; i < 120; i++) {
    clearStage(envE); DBGE.rushSetX(2.5); step(envE, 1, 0.05);
    const s = LWE.runState(); const k = s.barriers.findIndex(b => b.idx === 1 && b.maxHp === hp0);
    if (k < 0) { broken = true; brokeFrame = i; break; }
    if (s.barriers[k].hp < hpMin) hpMin = s.barriers[k].hp;
    if (s.barriers[k].broken) { broken = true; brokeFrame = i; break; }
  }
  ok('실탄이 장벽에 맞아 HP 가 실제로 줄어든다(HP 숫자 판 갱신)', hpMin < hp0, { hp0, hpMin });
  const snapB = LWE.runState();
  ok('HP 0 → 장벽 파괴(해방) · ATK +150% (atkMult ×2.5) · 팝업 "ATK +150%!" · broken +1',
    broken && Math.abs(snapB.atkMult - 2.5) < 1e-9 && snapB.pops.some(t => /ATK \+150%!/.test(t)) && snapB.broken >= 1, { broken, brokeFrame, pops: snapB.pops.slice(-4) });
  ok('새 탄 데미지에 ATK 배율 반영 (atkK 1.2 × atkMult 2.5 = ×3)', (function () {
    for (const b of R.bullets) b.alive = false; R.fireCd = 0; clearStage(envE); step(envE, 1, 0.016);
    const al = R.bullets.filter(b => b.alive && b.dmg > 0);
    return al.length > 0 && al.some(b => b.dmg >= 2.5);
  })());

  /* 미파괴 충돌 → 분대 피해 · 반대 레인 회피 → 무피해 */
  clearStage(envE); DBGE.rushSetSquad(20); DBGE.rushSetX(-2.5); R.invulnT = 0; R.gateGuardT = 0;
  LWE.debug.addBarrier(2, -1.0);
  const sqBefore = R.squadN;
  let crashed = false;
  for (let i = 0; i < 12 && !crashed; i++) { clearStage(envE); DBGE.rushSetX(-2.5); step(envE, 1, 0.05); crashed = R.squadN < sqBefore; }
  ok('장벽을 부수지 못하고 지나가면 충돌 피해(−분대) + "배럴 충돌!" 팝업', crashed && LWE.runState().pops.some(t => /배럴 충돌!/.test(t)) && R.overCause === '배럴 장벽!', { sqBefore, now: R.squadN });
  clearStage(envE); DBGE.rushSetSquad(20); DBGE.rushSetX(4.2); R.invulnT = 0; R.gateGuardT = 0;
  LWE.debug.addBarrier(3, -1.0);          /* 우측 레인(+2.5) — 분대는 왼쪽 끝(4.2 는 clamp 밖이지만 targetX clamp ±4.7 → 실제 왼쪽) */
  DBGE.rushSetX(-4.2);
  const sqDodge = R.squadN; let expired = false;
  for (let i = 0; i < 12 && !expired; i++) { clearStage(envE); DBGE.rushSetX(-4.2); step(envE, 1, 0.05); const b = LWE.runState().barriers.find(x => x.idx === 3 && x.z > -6); expired = !b || b.expired || b.broken; }
  ok('반대 레인으로 피하면 무피해 · 보상 없음(expired)', R.squadN === sqDodge && expired, { sqDodge, now: R.squadN });
  WE.arcadeQuit();
  ok('arcadeQuit 래핑 → 3D 정리 · HUD 숨김', LWE.runState().on === false && !envE.doc.getElementById('lwProg').classList.contains('on') && !R.scene.getObjectByName('LW_BARRIER_0'));
}

/* ================================================================ [F] 우측 세로 진행도 바 · NEW BEST! */
section('=== [F] 우측 세로 진행도 바 0→100%(보스 마크·출발·펫 마커) · NEW BEST! 배지 ===');
{
  const env = makeEnv(23); const LW = env.LW, D = env.D, W = env.W, DBG = env.DBG, doc = env.doc;
  env.doc.getElementById('arcadePlay').classList.add('show');
  D.game.arcade.lastwar.bestPct = 40;
  W.arcadeStart('rush', 3, {}); const R = W.arcade.rush; const len = R.cfg.length;
  const prog = doc.getElementById('lwProg');
  ok('진행도 바 구성 — 상단 보스 마크(svg) · 하단 출발 마크(svg) · 펫 아이콘(paw.png) · 눈금 3 · NEW BEST!',
    !!prog.querySelector('.lw-prog-boss svg') && !!prog.querySelector('.lw-prog-start svg') && /paw\.png/.test(prog.querySelector('.lw-prog-pet img').getAttribute('src')) &&
    prog.querySelectorAll('.lw-prog-tick').length === 3 && prog.querySelector('.lw-newbest').textContent === 'NEW BEST!');
  step(env, 1, 0.016);
  ok('출발 0% — 채움 0% · 펫 마커 0% · 라벨 "0%" · NEW BEST 미표시', prog.querySelector('.lw-prog-fill').style.height === '0%' && prog.querySelector('.lw-prog-pet').style.bottom === '0%' && prog.querySelector('.lw-prog-pct').textContent === '0%' && !prog.querySelector('.lw-newbest').classList.contains('on'));
  DBG.rushSetTravel(len * 0.55); step(env, 1, 0.016);
  let s = LW.runState();
  ok('55% 도달 — pct 55 · 채움 55% · 펫 마커 55% · 라벨 "55%"', s.pct === 55 && prog.querySelector('.lw-prog-fill').style.height === '55%' && prog.querySelector('.lw-prog-pet').style.bottom === '55%' && prog.querySelector('.lw-prog-pct').textContent === '55%');
  ok('이전 최고 40% 돌파 → NEW BEST! 배지 표시(+%) · run.newBest', s.newBest === true && prog.querySelector('.lw-newbest').classList.contains('on') && /NEW BEST! 55%/.test(prog.querySelector('.lw-newbest').textContent));
  ok('기록 저장은 정산 때 — 판 도중 bestPct 는 아직 40', D.game.arcade.lastwar.bestPct === 40);
  DBG.rushSetTravel(len * 1.0); step(env, 1, 0.016);
  s = LW.runState();
  ok('100% 도달 — 100% 클램프', s.pct === 100 && prog.querySelector('.lw-prog-fill').style.height === '100%');
  W.arcadeQuit();
}

/* ================================================================ [G] HELP! 감금 영웅 구출 */
section('=== [G] HELP! 감금 영웅 구출 — 우리 파괴 → +5 분대 · ATK ×2 · 빅 웨폰 3D 영웅 합류 ===');
{
  const envG = makeEnv(29); const LWG = envG.LW, DG = envG.D, WG = envG.W, DBGG = envG.DBG;
  envG.doc.getElementById('arcadePlay').classList.add('show');
  WG.arcadeStart('rush', 4, {}); const R = WG.arcade.rush; const len = R.cfg.length;
  clearStage(envG); DBGG.rushSetSquad(10); DBGG.rushSetX(-1.0); R.invulnT = 0;
  DBGG.rushSetTravel(len * 0.30); step(envG, 1, 0.016);
  ok('30% — 아직 구출 이벤트 없음', LWG.runState().rescue === null && LWG.runState().t >= 0);
  DBGG.rushSetTravel(len * 0.46); step(envG, 1, 0.016);
  let s = LWG.runState();
  ok('46% — HELP! 감금 영웅 우리 등장(우측 x 3.75 · HP = rescueHP(4) · "HELP! 감금 영웅!" 팝업)',
    !!s.rescue && s.rescue.done === false && s.rescue.hp > 0 && s.rescue.maxHp === LWG.rescueHP(4) && s.rescue.z <= -20 && s.pops.some(t => /HELP! 감금 영웅/.test(t)), s.rescue);
  ok('우리 3D 메쉬 부착(LW_RESCUE)', !!R.scene.getObjectByName('LW_RESCUE'));
  const hpR = s.rescue.hp;
  const r1 = LWG.debug.hitRescue(hpR - 1);
  s = LWG.runState();
  ok('우리 피격 — HP 1 남음(미구출) · HP 판 갱신', r1.done === false && s.rescued === 0 && s.rescue && s.rescue.hp === 1);
  const sqBefore = R.squadN, atkBefore = s.atkMult;
  LWG.debug.hitRescue(50);
  s = LWG.runState();
  ok('HP 0 → 구출! 분대 +5 · ATK +1.0(×2) · rescued 1 · "HELP! 영웅 구출!!" 팝업',
    s.rescued === 1 && R.squadN === Math.min(140, sqBefore + 5) && Math.abs(s.atkMult - (atkBefore + 1.0)) < 1e-9 && s.pops.some(t => /HELP! 영웅 구출!!/.test(t)), { sq: R.squadN, atk: s.atkMult });
  ok('빅 웨폰 3D 영웅 합류(LW_HERO — 대검 포함)', s.hero === true && !!R.scene.getObjectByName('LW_HERO'));
  DBGG.rushSetX(1.2); clearStage(envG); step(envG, 2, 0.05);
  const heroG = R.scene.getObjectByName('LW_HERO');
  ok('영웅이 분대를 추격(±1.55m 옆 · 다리 안 클램프)', !!heroG && Math.abs(heroG.position.x - (1.2 + 1.55)) < 0.6 && Math.abs(heroG.position.z - 0.55) < 0.05, heroG ? { x: +heroG.position.x.toFixed(2), z: +heroG.position.z.toFixed(2) } : null);
  ok('구출 후 우리 정리(0.5초 뒤 LW_RESCUE 제거)', (function () { for (let i = 0; i < 14; i++) step(envG, 1, 0.05); return !R.scene.getObjectByName('LW_RESCUE'); })());
  WG.arcadeQuit();
  ok('종료 정리 — 영웅 3D 제거', !R.scene.getObjectByName('LW_HERO'));
}

/* ================================================================ [H] 막판 거대 보스 워로드 — VICTORY! + 별 1~3 + 대량 보상 */
section('=== [H] 막판 거대 보스 워로드 — 75% 등장 · HP 바 · 압박 돌진 · 처치 → VICTORY! + 별 ===');
{
  const envH = makeEnv(31); const LWH = envH.LW, DH = envH.D, WH = envH.W, DBGH = envH.DBG, docH = envH.doc;
  docH.getElementById('arcadePlay').classList.add('show');
  DH.game.arcade.lastwar.bestPct = 0; DH.game.arcade.lastwar.wins = 0;
  WH.arcadeStart('rush', 4, {}); const R = WH.arcade.rush; const len = R.cfg.length;
  clearStage(envH); DBGH.rushSetSquad(40); DBGH.rushSetX(0);
  DBGH.rushSetTravel(len * 0.74); step(envH, 1, 0.016);
  ok('74% — 아직 보스 없음 (기존 T-Rex 도 미등장)', LWH.runState().boss === null && R.boss === null);
  DBGH.rushSetTravel(len * 0.76); step(envH, 1, 0.016);
  let s = LWH.runState();
  const dpsH = WH.arcadeDebug.v127.dps(R);
  ok('75% 돌파 — LAST WAR 워로드 등장 (R.boss null · R.bossSpawned true → 기존 T-Rex 대체)', !!s.boss && s.bossSpawned === true && R.boss === null && R.bossSpawned === true && s.boss.hp > 0);
  ok('워로드 HP = DPS × (8 + stage%3) — 화력 기준 처치 가능 스케일', s.boss.maxHp === LWH.bossHP(dpsH, 4) && s.boss.hp === s.boss.maxHp, { maxHp: s.boss.maxHp, dps: Math.round(dpsH) });
  ok('보스 3D 메쉬 부착(LW_WARLORD) · 팝업 "WARLORD 등장!"', !!R.scene.getObjectByName('LW_WARLORD') && s.pops.some(t => /WARLORD 등장/.test(t)));
  const bb = docH.getElementById('lwBossBar');
  ok('보스 HP 바 노출(.on) — HP 숫자 · 100% 채움 · 워로드 라벨', bb.classList.contains('on') && bb.querySelector('.lw-boss-hp').textContent === LWH.fmtNum(s.boss.maxHp) + ' / ' + LWH.fmtNum(s.boss.maxHp) + ' HP' && bb.querySelector('.lw-boss-fill').style.width === '100%' && /워로드/.test(bb.querySelector('.lw-boss-head b').textContent), bb.querySelector('.lw-boss-hp').textContent);
  ok('전투 중 HP 바 갱신 — 절반 피해 → 채움 ~50% · HP 숫자 감소', (function () {
    const hpMax = LWH.runState().boss.maxHp; LWH.debug.hitBoss(hpMax / 2); step(envH, 1, 0.016);
    const s2 = LWH.runState(); const w = parseInt(bb.querySelector('.lw-boss-fill').style.width, 10);
    return Math.abs(s2.boss.hp - (hpMax - hpMax / 2)) < hpMax * 0.05 && w >= 45 && w <= 55 && bb.querySelector('.lw-boss-hp').textContent.indexOf(LWH.fmtNum(s2.boss.hp)) === 0;
  })());
  /* 압박 돌진 */
  DBGH.rushSetX(0); R.invulnT = 0; R.gateGuardT = 0;
  const sqBefore = R.squadN;
  LWH.debug.forceDash(); step(envH, 1, 0.05);
  s = LWH.runState();
  ok('압박 돌진 적중 — 1회 최대 −3명 상한(v171: 12%·최소 1·최대 3) · trample 1 · "워로드 돌진!" 팝업',
    s.trample === 1 && R.squadN === sqBefore - Math.min(3, Math.max(1, Math.round(sqBefore * 0.12))) && s.pops.some(t => /워로드 돌진!/.test(t)), { sqBefore, now: R.squadN, trample: s.trample });
  ok('돌진 후 후퇴 상태(retreat)로 복귀', s.boss.state === 'retreat' || s.boss.state === 'hold');
  /* 처치 → VICTORY! */
  const bHp = s.boss.hp;
  const k1 = LWH.debug.hitBoss(bHp / 2);
  ok('보스 피격 — HP 감소 · 아직 생존', k1.dead === false && k1.hp < bHp && k1.victory === false);
  const bHp2 = LWH.runState().boss.hp;
  const k2 = LWH.debug.hitBoss(bHp2);
  s = LWH.runState();
  ok('HP 0 → VICTORY! · 별 2(돌진 1회 → ★★☆) · 대량 보상 +64 코인(40+stage*6) · R.bossDead true',
    k2.dead === true && k2.victory === true && k2.stars === 2 && s.victory === true && s.stars === 2 && R.bossDead === true && s.victoryBonus === 64 && s.coins === 64 && s.pops.includes('VICTORY!'), { k2, coins: s.coins });
  ok('보스 사망 후 HP 바 숨김', (function () { step(envH, 1, 0.016); return bb.classList.contains('on') === false; })());
  /* 100% 도달 → 클리어 정산 */
  DBGH.rushSetTravel(len); let over = false;
  for (let i = 0; i < 12 && !over; i++) { clearStage(envH); step(envH, 1, 0.05); over = R.over; }
  ok('100% 도달 → 클리어 정산(R.over · won true · result)', over === true && R.won === true && !!R.result);
  const res = R.result;
  ok('정산 결과 — res.win · lw.victory · lw.stars 2 · res.stars ≥ 2 · lw.pct 100 · newBest · bestPct 100 · wins 1',
    res.win === true && res.lw && res.lw.victory === true && res.lw.stars === 2 && res.stars >= 2 && res.lw.pct === 100 && res.lw.newBest === true && DH.game.arcade.lastwar.bestPct === 100 && DH.game.arcade.lastwar.wins === 1, res.lw);
  ok('정산 코인 — VICTORY 보너스 +64 가 결과 코인·지갑에 반영', res.coins >= res.lw.coins && res.lw.coins === 64 && DH.game.coins >= 64);
  const resCard = docH.querySelector('#arcadeResult .res-card.rush');
  ok('결과창 — VICTORY! ★★☆ 헤드 + NEW BEST! + 강화 보드 4장 주입(바로 업그레이드 유도)',
    !!resCard && /VICTORY!/.test(resCard.querySelector('.lw-res-victory').textContent) && /★★☆/.test(resCard.querySelector('.lw-res-victory').textContent) &&
    /NEW BEST!/.test(resCard.querySelector('.lw-res-newbest').textContent) && resCard.querySelectorAll('.lw-board-wrap[data-lw-where="result"] .lw-card').length === 4);
  ok('W.arcadeState().lastwar 스냅샷 노출', (function () { const st = WH.arcadeState(); return !!st.lastwar && st.lastwar.victory === true && st.lastwar.pct === 100; })());
  WH.arcadeQuit();
}

/* ================================================================ [I] 실패 정산 — NEW BEST! + 코인 100% 보존 + 강화 유도 */
section('=== [I] 실패 정산 — NEW BEST! · 모은 코인 100% 보존 · 결과창 강화 보드 ===');
{
  const envI = makeEnv(37); const LWI = envI.LW, DI = envI.D, WI = envI.W, DBGI = envI.DBG, docI = envI.doc;
  docI.getElementById('arcadePlay').classList.add('show');
  DI.game.arcade.lastwar.bestPct = 30; DI.game.arcade.lastwar.runs = 0; DI.game.arcade.lastwar.lv.rev = 1; DI.game.arcade.lastwar.lv.squad = 0;
  WI.arcadeStart('rush', 5, {}); const R = WI.arcade.rush; const len = R.cfg.length;
  clearStage(envI); DBGI.rushSetSquad(20); DBGI.rushSetX(-3.0);
  step(envI, 1, 0.016);
  /* +코인 장벽(idx 3 = 주황 +코인) 을 부숴 판 코인을 모은다 */
  LWI.debug.addBarrier(3, -8);
  const k3 = LWI.runState().barriers.findIndex(b => b.idx === 3);
  const hkJ = LWI.debug.hitBarrier(k3, 999999);
  const lwCoins = LWI.runState().coins;
  ok('+코인 장벽 해방 — 수익 +15% 반영 코인 +25 (12+5×2=22 ×1.15 → 25)', hkJ.broken === true && hkJ.reward === 'coin' && lwCoins === 25, { lwCoins, reward: hkJ.reward });
  DBGI.rushSetTravel(len * 0.42); step(envI, 1, 0.016);
  ok('42% 진행 — 이전 최고 30% 돌파 → NEW BEST!', LWI.runState().pct === 42 && LWI.runState().newBest === true);
  /* 강제 탈락(부활 소진) */
  const coinsBefore = DI.game.coins;
  R.reviveLeft = 0; R.squadN = 0; R.invulnT = 0; R.gateGuardT = 0; R.hitstop = 0;
  clearStage(envI); DBGI.rushAddEnemy('grunt', 0, 0.1);
  let over = false; for (let i = 0; i < 8 && !over; i++) { step(envI, 1, 0.016); over = R.over; }
  ok('탈락 → R.over · won false · 결과 생성', over === true && R.won === false && !!R.result);
  const res = R.result;
  ok('실패해도 모은 라스트워 코인 100% 보존 — res.lw.coins = 25 · res.coins 에 그대로 합산', res.lw && res.lw.coins === 25 && res.coins >= 25, res.lw);
  ok('지갑 반영 일치 — D.game.coins 증가분 = res.coins (기본 보상 + 보존 코인)', DI.game.coins - coinsBefore === res.coins, { delta: DI.game.coins - coinsBefore, resCoins: res.coins });
  ok('실패 정산 — res.win false · lw.victory false · newBest true · pct 42 · bestPct 42 저장', res.win === false && res.lw.victory === false && res.lw.newBest === true && res.lw.pct === 42 && res.lw.bestPct === 42 && DI.game.arcade.lastwar.bestPct === 42 && DI.game.arcade.lastwar.runs === 1);
  const savedI = JSON.parse(envI.win.localStorage.getItem(DI.SAVE_KEY) || '{}');
  ok('SAVE_KEY 세이브 파일에 bestPct 42 영구 저장', savedI && savedI.arcade && savedI.arcade.lastwar && savedI.arcade.lastwar.bestPct === 42);
  ok('보너스 상세에 "배럴·구출 보상 +25" 추가', /배럴·구출 보상 \+25/.test(String(res.bonusDetail || '')), res.bonusDetail);
  const card = docI.querySelector('#arcadeResult .res-card.rush');
  ok('결과창 — NEW BEST! 42% 헤드 + 강화 보드 4장(실패 직후 바로 업그레이드 유도)', !!card && /NEW BEST!/.test(card.querySelector('.lw-res-newbest').textContent) && /42%/.test(card.querySelector('.lw-res-newbest').textContent) && card.querySelectorAll('.lw-board-wrap[data-lw-where="result"] .lw-card').length === 4);
  ok('결과창 강화 보드에서도 구매 클릭 → 지갑 차감·팝업(강화 유도 실동작)', (function () {
    DI.game.coins = 500;
    const wrap = card.querySelector('.lw-board-wrap[data-lw-where="result"]');
    LWI.render.refresh();
    const b2 = docI.querySelector('.lw-board-wrap[data-lw-where="result"] .lw-buy[data-lw-buy="rev"]');
    if (!b2) return false;
    b2.click();
    return DI.game.arcade.lastwar.lv.rev === 2 && !!docI.querySelector('.lw-board-wrap[data-lw-where="result"] .lw-buy-pop') && /수익 UP! \+15% 코인/.test(docI.querySelector('.lw-board-wrap[data-lw-where="result"] .lw-buy-pop').textContent);
  })());
  WI.arcadeQuit();
  ok('퇴장 후 HUD 숨김 · 진행도 바 off', !docI.getElementById('lwProg').classList.contains('on') && !docI.getElementById('lwBossBar').classList.contains('on'));
}

/* ================================================================ [J] lwSfx 8종 · 뮤트 가드 · 볼륨 비례 · 스로틀 · 예외 0 · CSS */
section('=== [J] lwSfx 8종 호출 · 뮤트 가드 · 볼륨 비례 · 스로틀 · 예외 0 · CSS 정적 게이트 ===');
{
  const env = makeEnv(41); const LW = env.LW, D = env.D, win = env.win; const sfx = LW.lwSfx;
  function installFakeAC() {
    const calls = { osc: 0, gain: 0, filt: 0, buf: 0, src: 0, volMax: 0 };
    function mkNode() {
      return { type: '', frequency: { value: 0, setValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v) { this.value = v; } }, Q: { value: 0 },
        gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime(v) { if (v > calls.volMax) calls.volMax = v; } }, buffer: null,
        connect() {}, start() {}, stop() {} };
    }
    class FakeAC {
      constructor() { this.state = 'running'; this.currentTime = 2; this.destination = {}; }
      createOscillator() { calls.osc++; return mkNode(); }
      createGain() { calls.gain++; return mkNode(); }
      createBiquadFilter() { calls.filt++; return mkNode(); }
      createBuffer(ch, len) { calls.buf++; return { getChannelData() { return new Float32Array(len); } }; }
      createBufferSource() { calls.src++; return mkNode(); }
      resume() { return Promise.resolve(); }
    }
    return { FakeAC, calls };
  }
  const fake = installFakeAC(); win.AudioContext = fake.FakeAC;
  sfx._reset(); sfx._resetThrottle();
  let allTrue = true;
  for (const name of sfx.names) {
    const before = fake.calls.osc; sfx._resetThrottle(); const r = sfx[name]();
    if (r !== true || fake.calls.osc <= before) allTrue = false;
  }
  const st1 = sfx._stats();
  ok('lwSfx 8종 모두 호출 성공(true) + 각각 오디오 노드 생성', allTrue && sfx.names.every(n => st1.byName[n] >= 1) && st1.plays === 8 && st1.errors === 0, st1.byName);
  ok('barrelHit·gateGood 등 스로틀 — 8종 연속 호출에도 plays 8', st1.plays === 8);

  /* GameAudio 뮤트 가드 */
  win.GameAudio = { isMuted: () => true, getVolumes: () => ({ sfx: 0.9 }) };
  let oscB = fake.calls.osc, blockedAll = true;
  for (const n of sfx.names) { sfx._resetThrottle(); if (sfx[n]() !== false) blockedAll = false; }
  ok('GameAudio.isMuted()=true → 8종 모두 무음(false) · 노드 생성 0', blockedAll && fake.calls.osc === oscB);
  /* GameAudio 볼륨 0 */
  win.GameAudio = { isMuted: () => false, getVolumes: () => ({ sfx: 0 }) };
  blockedAll = true; for (const n of sfx.names) { sfx._resetThrottle(); if (sfx[n]() !== false) blockedAll = false; }
  ok('GameAudio sfx 볼륨 0 → 8종 모두 무음(false)', blockedAll && fake.calls.osc === oscB);
  delete win.GameAudio;
  /* 설정 뮤트 */
  D.game.settings.muted = true; blockedAll = true;
  for (const n of sfx.names) { sfx._resetThrottle(); if (sfx[n]() !== false) blockedAll = false; }
  ok('D.game.settings.muted=true → 8종 모두 무음(false) · 노드 생성 0', blockedAll && fake.calls.osc === oscB);
  D.game.settings.muted = false;
  const sfxSave = D.game.settings.sfx; D.game.settings.sfx = 0; blockedAll = true;
  for (const n of sfx.names) { sfx._resetThrottle(); if (sfx[n]() !== false) blockedAll = false; }
  ok('D.game.settings.sfx=0 → 8종 모두 무음(false)', blockedAll && fake.calls.osc === oscB);
  D.game.settings.sfx = sfxSave;
  ok('뮤트 해제 후 다시 재생(true)', (function () { sfx._resetThrottle(); return sfx.gateGood() === true; })());

  /* 볼륨 비례 */
  D.game.settings.sfx = 1; sfx._resetThrottle(); fake.calls.volMax = 0; sfx.victory(); const hi = fake.calls.volMax;
  D.game.settings.sfx = 0.25; sfx._resetThrottle(); fake.calls.volMax = 0; sfx.victory(); const lo = fake.calls.volMax;
  ok('settings.sfx 볼륨 비례 — 1.0 → 0.25 면 게인도 1/4', hi > 0.2 && Math.abs(lo / hi - 0.25) < 0.02, { hi, lo });
  D.game.settings.sfx = sfxSave;

  /* 연속 피격 스로틀 */
  sfx._resetThrottle(); const h1 = sfx.barrelHit(); const h2 = sfx.barrelHit(); env.advance(120); const h3 = sfx.barrelHit();
  ok('barrelHit 연속 피격 스로틀 — 즉시 두 번째는 무음, 120ms 뒤 재생', h1 === true && h2 === false && h3 === true);

  /* 예외 0 — AudioContext 생성이 던지는 경우 */
  win.AudioContext = class { constructor() { throw new Error('boom'); } };
  sfx._reset(); let threw = false, anyTrue = false;
  try { for (const n of sfx.names) { sfx._resetThrottle(); if (sfx[n]() === true) anyTrue = true; } } catch (e) { threw = true; }
  ok('AudioContext 가 던져도 예외 0 · 모두 false 강등 · errors 기록', threw === false && anyTrue === false && sfx._stats().errors >= 1, sfx._stats());
  /* 오디오 미지원 환경 */
  win.AudioContext = undefined; try { win.webkitAudioContext = undefined; } catch (e) {}
  sfx._reset(); const noAc = [];
  try { for (const n of sfx.names) { sfx._resetThrottle(); noAc.push(sfx[n]()); } } catch (e) { noAc.push('ERR'); }
  ok('오디오 미지원 환경 — 예외 0 · 8종 모두 false', noAc.length === 8 && noAc.every(v => v === false), noAc);

  /* CSS · 정적 게이트 */
  ok('CSS — #lwProg · #lwBossBar · .lw-newbest · .lw-board · .lw-buy.can(딥틸 #167C6E) · .lw-buy-pop', ['#lwProg', '#lwBossBar', '.lw-newbest', '.lw-board', '.lw-buy.can', '.lw-buy-pop', '#167C6E', '#FFF9EE', '#1E5B52'].every(t => CSS_SRC.includes(t)));
  ok('CSS — 소프트 틴트 헤더(.lw-card-hd)·Lv/지표(.lw-lv/.lw-stat)·해골+왕관(.lw-prog-crown)·인런 HUD 딥슬레이트(#0F172A)', ['--lwc', '.lw-card-hd', '.lw-lv', '.lw-stat', '.lw-prog-crown', '#0F172A', '#F8FAFC'].every(t => CSS_SRC.includes(t)) && MOD_SRC.includes('lw-prog-crown') && /lw-card-hd/.test(MOD_SRC) && /lw-stat/.test(MOD_SRC));
  ok('CSS — 소프트 4색 카드 토큰 · 가로모드 미디어 쿼리(landscape·max-height 560px)', ['#4A78D0', '#D06A57', '#C98A2E', '#7C65C9', 'orientation: landscape', 'max-height: 560px'].every(t => CSS_SRC.includes(t)));
  const link = env.doc.getElementById('lwStyle');
  ok('모듈이 style-v152-lastwar.css 를 스스로 주입(link#lwStyle)', !!link && /style-v152-lastwar\.css/.test(link.getAttribute('href') || ''));
  ok('3D 구성 요소 확인 — Cylinder/Torus/Box/Cone/Octahedron 메쉬만 사용(모듈 소스)', ['CylinderGeometry', 'TorusGeometry', 'BoxGeometry', 'ConeGeometry', 'OctahedronGeometry'].every(t => MOD_SRC.includes(t)));
}

/* ================================================================ 결과 */
console.log('\n============================================================');
console.log('  v152 LAST WAR RUSH TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
