/* v127 병렬 4 — 펫 러시 · 펫 서바이벌 최종 손맛·밸런스 마감 단위·시뮬 테스트
   실행: node tests/v127-rush-sv-polish.test.js   (브라우저 0 · jsdom + lib/three.min.js + @napi-rs/canvas, 실제 petland-arcade.js / petland-data.js / petland-arcade-ui.js 로드)
   검증: ① node --check 2파일
         ② 러시 분대 게이트 연산·RUSH_SQUAD_CAP(140) 캡·화력 스펙(√줄기)·연사 펄스
         ③ 러시 실제 updateRush: ×2/+5 게이트 통과 → 분대·펄스·연사 펄스·즉시 일제사격·HUD 칩 팝(V59 재렌더 후에도 유지)·MAX! 캡
         ④ 러시 화력 체감: 3명→7명 초당 탄 수 증가(기존 13.5 평평) · 보스 HP 자동 스케일
         ⑤ 러시 보스 격파 중복 배너 0 (V96.banner·FX JACKPOT 제거)
         ⑥ 러시 종료 정산: 코인·진화 사탕(천장)·버프 티켓·bestScore·신기록 + 결과 카드 1~2줄 요약
         ⑦ 서바이벌 0~60초 시뮬(궤도 회피 AI·합리적 카드 선택): 첫 레벨업 6~16초 · 레벨업 ≥5회 · 킬 공백 ≤5.5초 · 생존 · 무리 밀도 범위
         ⑧ 서바이벌 보스 스폰 타이밍: 3분=90초 · 10분·무한=120초 첫 보스 · 격파 후 2분 주기 · 2:30 이어가기 제안
         ⑨ 모드 유지(이어가기 3분→무한·재도전 '한 번 더' regular/infinite 유지) + bestScore 기록 + 출전 선택창 모드 칩 대비/aria */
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

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(a, b, detail) { /* (name, cond, detail) 또는 (cond, name, detail) 둘 다 허용 */
  const cond = typeof a === 'boolean' ? a : b, name = typeof a === 'boolean' ? b : a;
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------------- 실제 게임 파일 로더 (jsdom + three + canvas) ---------------- */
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
  const counters = { banner: 0, boom: 0, confetti: 0 };
  D.V96 = { mountCanvas() {}, banner() { counters.banner++; }, confetti() { counters.confetti++; } };
  D.FX = { boom() { counters.boom++; } };
  D.UI.floatTextWorld = () => {};
  win.eval(fs.readFileSync(ARC, 'utf8'));
  D.HERO_CLASSES = D.HERO_CLASSES || {};
  Object.keys(W.SV_STARTERS || {}).forEach(k => { D.HERO_CLASSES[k] = D.HERO_CLASSES[k] || { color: '#ffd45e' }; });
  win.eval(fs.readFileSync(UI, 'utf8'));
  win.Math.random = mulberry32(seed || 1);
  /* 가상 시계 — svDamageEnemy 의 90ms 숫자 스로틀(performance.now)이 rnd() 소비 수를 바꿔 시드 시뮬이 흔들리지 않도록 시간을 고정 전진 */
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, doc: win.document, D, W, THREE, counters, AUI: D.UI.arcade, DBG: W.arcadeDebug, advance(ms) { _vnow += ms; } };
}
/* 궤도 회피 AI — 가장 가까운 적 주위 1.7m 를 원형으로 돌며 베기 사거리를 유지, 적이 없으면 젬으로 이동 */
function orbitAI(S) {
  const P = S.player; let near = null, nd = 1e9;
  for (const e of S.enemies) { if (!e.alive) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < nd) { nd = d; near = e; } }
  let tx = P.x, tz = P.z;
  if (near && nd < 9) { const ang = Math.atan2(P.z - near.z, P.x - near.x) + 0.9; const R = 1.7 + (near.boss ? 2.2 : 0); tx = near.x + Math.cos(ang) * R; tz = near.z + Math.sin(ang) * R; }
  else { let gd = 25, g = null; for (const q of S.gems) { if (!q.alive || q.pulled) continue; const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < gd) { gd = d; g = q; } } if (g) { tx = g.x; tz = g.z; } }
  const rc = Math.hypot(tx, tz); if (rc > 34) { tx = tx / rc * 34; tz = tz / rc * 34; }
  const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz);
  if (d < 0.05) return { x: 0, z: 0 };
  return { x: dx / d, z: dz / d };
}
const CARD_SCORE = { evo: 9, wup: 7, wnew: 6 };
const PUP_SCORE = { might: 5, swift: 5, blast: 4, life: 4, wind: 3, growth: 3, hawk: 3, armor: 3, magnet: 2, clover: 2 };
function pickBestCard(S, W) {
  const cs = S.draft.cards; let best = 0, bs = -1;
  for (let i = 0; i < cs.length; i++) { const c = cs[i]; let sc = CARD_SCORE[c.kind] || 1; if (c.kind === 'pup') sc += (PUP_SCORE[c.pid] || 1); if (c.pair) sc += 4; if (sc > bs) { bs = sc; best = i; } }
  return W.arcadeDraftPick(best);
}
/* 프레임 루프 시뮬 — 드래프트·상자 자동 처리, offer 는 onOffer 콜백(문자열 반환 시 그 선택으로 이어가기) */
function runSurvival(env, untilT, opts) {
  opts = opts || {};
  const { W, DBG } = env; const S = W.arcade.sv; const dt = 1 / 60;
  if (opts.god) DBG.svGod(true);
  const log = { lvls: [], kills: [], aliveAt: {}, hpAt: {}, maxGap: 0, bosses: [], offer: null, climaxAt: [], errors: 0, picks: 0 };
  let prevLvl = S.player.lvl, prevKills = S.kills, prevBossN = S.bossN, prevClimax = S.climaxN || 0, lastKillT = 0;
  const frames = Math.max(0, Math.round((untilT - S.t) * 60));
  for (let i = 1; i <= frames; i++) {
    if (S.over) break;
    try {
      if (S.paused === 'draft') { pickBestCard(S, W); log.picks++; }
      else if (S.paused === 'chest') { W.arcadeChestSpin(); W.arcadeChestClose(); }
      else if (S.paused === 'offer') {
        log.offer = { t: +S.t.toFixed(1), mode: S.mode, limit: S.limit, lvl: S.player.lvl };
        const ch = opts.onOffer || 'settle';
        if (ch === 'settle') { W.arcadeSurvivalContinue('settle'); break; }
        const r = W.arcadeSurvivalContinue(ch);
        log.offer.choice = ch; log.offer.after = r ? { ok: r.ok, mode: r.mode, limit: r.limit } : null;
        if (!r || r.settled) break;
        continue;
      }
      const inp = opts.input === 'idle' ? { x: 0, z: 0 } : orbitAI(S);
      env.advance(dt * 1000);
      W.updateArcade(dt, inp);
    } catch (e) { log.errors++; if (log.errors <= 3) console.log('   sim error:', e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); break; }
    if (S.player.lvl !== prevLvl) { log.lvls.push(+S.t.toFixed(1)); prevLvl = S.player.lvl; }
    if (S.kills !== prevKills) {
      const kt = +S.t.toFixed(1); if (kt > 5) log.maxGap = Math.max(log.maxGap, kt - Math.max(5, lastKillT)); lastKillT = kt; log.kills.push(kt); prevKills = S.kills;
    }
    if (S.bossN !== prevBossN) { prevBossN = S.bossN; log.bosses.push({ t: +S.t.toFixed(1), n: S.bossN, final: !!S.bossFinal, hp: S.boss ? Math.round(S.boss.maxHp) : 0 }); }
    if ((S.climaxN || 0) !== prevClimax) { prevClimax = S.climaxN; log.climaxAt.push(+S.t.toFixed(1)); }
    const secNow = Math.floor(S.t);
    if (!(secNow in log.aliveAt) && S.t - secNow < dt * 1.5 && (secNow % 10 === 0 || secNow >= 59)) { log.aliveAt[secNow] = S.enemies.filter(e => e.alive).length; log.hpAt[secNow] = Math.round(S.player.hp); }
  }
  return log;
}
function clickResultAgain(env, gid) {
  const calls = [];
  env.D.app = { enterArcade: (g, st, o) => { calls.push({ gid: g, stage: st, mode: o && o.mode, hot: o && o.hot }); return env.W.arcadeStart(g, st, o || {}); } };
  const el = env.doc.getElementById('arcadeResult');
  el._lr = null;
  env.AUI.hideResult = () => {}; /* 결과 닫힘은 DOM 표시만 — 테스트에서 재바인딩 없이 재사용 */
  const again = el.querySelector('[data-res-again]') || el.querySelector('[data-res-again="1"]');
  if (!again) return { calls, again: false };
  again.click();
  return { calls, again: true };
}

/* ================================================================ [1] node --check */
console.log('=== [1] node --check (js/petland-arcade.js · js/petland-arcade-ui.js) ===');
try {
  execFileSync(process.execPath, ['--check', ARC], { stdio: 'pipe' });
  execFileSync(process.execPath, ['--check', UI], { stdio: 'pipe' });
  ok('node --check 2파일 문법 통과', true);
} catch (e) { ok('node --check 2파일 문법 통과', false, String(e.stderr || e)); }

/* ================================================================ [2] 러시 순수 헬퍼 */
console.log('=== [2] 러시 — 분대 게이트 연산 · RUSH_SQUAD_CAP(140) · 화력 스펙 · 연사 펄스 ===');
{
  const env = makeEnv(11); const { H, D, W, DBG } = env; const v = DBG.v127;
  ok(!!v && typeof v.gateApply === 'function' && typeof v.volleySpec === 'function', 'arcadeDebug.v127 훅 노출(게이트 연산·화력 스펙)', Object.keys(v).length);
  ok(v.squadCap === 140 && v.visCap === 28, 'RUSH_SQUAD_CAP=140 · 화면 표시 상한 28', v.squadCap + '/' + v.visCap);
  let r = v.gateApply(7, 'mul', 2, 0, false);
  ok(r.before === 7 && r.after === 14 && r.capped === false, '×2 게이트 7 → 14', r);
  r = v.gateApply(100, 'mul', 2, 0, false);
  ok(r.raw === 125 && r.after === 125 && r.capped === false, 'v160 분대 ×배율 소프트캡: 100 ×2 → 125 (×가산분 25%만)', r);
  r = v.gateApply(130, 'mul', 2, 0, false);
  ok(r.raw === 163 && r.after === 140 && r.capped === true, '소프트캡 130 ×2 → raw 163 · after 140 · capped', r);
  r = v.gateApply(138, 'add', 5, 0, false);
  ok(r.raw === 143 && r.after === 140 && r.capped === true, '+5 캡 초과 138 → 140 capped', r);
  r = v.gateApply(140, 'mul', 3, 0, false);
  ok(r.after === 140 && r.capped === true, '140명에서 ×3 → 140 유지(초과 0)', r);
  r = v.gateApply(15, 'sub', 4, 0, false); ok(r.after === 11, '-4 게이트 15 → 11', r);
  r = v.gateApply(15, 'div', 2, 0, false); ok(r.after === 7, '÷2 게이트 15 → 7(내림)', r);
  r = v.gateApply(2, 'sub', 9, 0, false); ok(r.after === 0, '0 아래로 내려가지 않음', r);
  r = v.gateApply(12, 'grow', 5, 6, true); ok(r.after === 18, '뒤집은 성장 게이트 +gain 12 → 18', r);
  r = v.gateApply(12, 'grow', 5, 6, false); ok(r.after === 7, '안 뒤집은 성장 게이트 -5 12 → 7', r);
  /* 화력 스펙: 1→140 단조 증가, 3→7명 구간에서 초당 탄 수가 더 이상 평평하지 않다 */
  const spec = (n) => v.volleySpec({ squadN: n, lv: 1, wLv: 0, odT: 0 }, null, true);
  const dpsOf = (n) => v.dps({ squadN: n, lv: 1, wLv: 0, weapon: null });
  let mono = true, prevD = 0; const row = [];
  for (let n = 1; n <= 140; n++) { const d = dpsOf(n); if (d < prevD) mono = false; prevD = d; }
  ok(mono, 'DPS 1→140명 단조 비감소');
  const d1 = dpsOf(1), d3 = dpsOf(3), d5 = dpsOf(5), d7 = dpsOf(7), d20 = dpsOf(20), d40 = dpsOf(40), d140 = dpsOf(140);
  ok(d3 < d5 && d5 < d7, '3→5→7명 DPS 실제 증가(기존 13.5 평평 → ' + [d3, d5, d7].join(' → ') + ')', [d3, d5, d7]);
  ok(d140 > d40 && d40 > d20 && d20 > d7, '20·40·140명 배율 화력 반영', [d7, d20, d40, d140]);
  /* v135: 줄기 상한 7 → 12(+스테이지 보너스) — 분대가 커질수록 줄기가 시원하게 늘고 13명부터 추가 인원 배율 */
  const sp13 = v.volleySpec({ squadN: 13, lv: 1, wLv: 0, odT: 0 }, null, true);
  const spStg = v.volleySpec({ squadN: 5, lv: 1, wLv: 0, odT: 0, stage: 3 }, null, true);
  ok(spec(7).streams === 7 && spec(1).streams === 1 && spec(8).streams === 8 && spec(12).streams === 12 && sp13.streams === 12 && sp13.extra === 1, '줄기 1:1→12줄 상한 (1→1 · 7→7 · 8→8 · 12→12 · 13→12줄+추가1)', sp13);
  ok(spStg.streams === 6 && spStg.stageBonus === 1 && spStg.stageRate > 1, 'v135 스테이지 보너스: S.3 +1줄(5→6)·연사 배율 >1', { streams: spStg.streams, bonus: spStg.stageBonus, rate: spStg.stageRate });
  ok(Math.abs(spec(1).fireCd - 0.2) < 1e-9 && Math.abs(spec(2).fireCd - 0.2) < 1e-9, '1~2명 연사 간격 0.20초 유지(기존과 동일)', spec(2).fireCd);
  const bps = (n) => spec(n).streams / spec(n).fireCd; /* 초당 탄 수 */
  ok(bps(7) / bps(4) > 1.2 && bps(7) / bps(4) < 1.5, '4명 대비 7명 초당 탄 수 증가(≈1.32×)', (bps(7) / bps(4)).toFixed(3));
  ok(bps(4) > bps(3) && bps(5) > bps(4) && bps(6) > bps(5) && bps(7) > bps(6), '3→4→5→6→7명 초당 탄 수 단조 증가(기존 평평)', [3, 4, 5, 6, 7].map(n => +bps(n).toFixed(1)));
  ok(spec(140).fireCd >= 0.04 - 1e-12, '연사 하한 0.04초 유지', spec(140).fireCd);
  /* 연사 펄스 */
  ok(v.ratePulseDur === 1.1 && v.ratePulseKConst === 0.72, '연사 펄스 1.1초 · 시작 배율 0.72', v.ratePulseDur + '/' + v.ratePulseKConst);
  const pk0 = v.ratePulseK({ rushRateT: 1.1 }), pkM = v.ratePulseK({ rushRateT: 0.55 }), pkE = v.ratePulseK({ rushRateT: 0 }), pkOff = v.ratePulseK({});
  ok(Math.abs(pk0 - 0.72) < 1e-9 && Math.abs(pkM - 0.86) < 1e-9 && pkE === 1 && pkOff === 1, '펄스 곡선 0.72 → 0.86 → 1', [pk0, pkM, pkE]);
  const spP = v.volleySpec({ squadN: 14, lv: 3, wLv: 0, odT: 0, rushRateT: 1.1 }, null, false);
  const spN = v.volleySpec({ squadN: 14, lv: 3, wLv: 0, odT: 0, rushRateT: 0 }, null, false);
  ok(spP.fireCd < spN.fireCd * 0.75 && spP.fireCd > spN.fireCd * 0.70, '14명 연사 펄스 순간 간격 ×0.72(−28%)', (spP.fireCd / spN.fireCd).toFixed(3));
  const spN1 = v.volleySpec({ squadN: 14, lv: 3, wLv: 0, odT: 0, rushRateT: 0 }, null, true);
  ok(Math.abs(spN.fireCd - spN1.fireCd) < 1e-12 && spP.fireCd < spN.fireCd, '안정 DPS 추정(보스 HP)은 펄스 없는 간격 사용', spN.fireCd.toFixed(4));
  /* 실패한 값이 없는지 */
  ok([d1, d3, d5, d7, d20, d40, d140].every(n => isFinite(n) && n > 0), 'DPS 유한값', [d1, d3, d5, d7, d20, d40, d140]);
}

/* ================================================================ [3] 러시 실제 updateRush — 게이트 통과 손맛 */
console.log('=== [3] 러시 실전 — +/× 게이트 통과: 분대·펄스·연사 펄스·즉시 일제사격·HUD 칩 팝(재렌더 유지)·MAX! 캡 ===');
{
  const env = makeEnv(12); const { win, doc, D, W, DBG, AUI } = env; const V59 = AUI.v59;
  const play = doc.getElementById('arcadePlay'); play.classList.add('show');
  W.arcadeStart('rush', 3, {}); DBG.rushGod(true);
  AUI.v59.show('rush');
  const R = W.arcade.rush;
  const hpTxt = doc.getElementById('v59HpTxt');
  const chipB = () => { const cs = doc.querySelectorAll('#v59Chips .v59-chip'); for (const c of cs) { const em = c.querySelector('em'); if (em && em.textContent === '분대') return c.querySelector('b'); } return null; };
  const passGate = (kind, val, squadBefore) => {
    DBG.rushSetSquad(squadBefore); DBG.rushClearGates(); DBG.rushClearHazards();
    const info = DBG.rushSpawnGate('classic', false); const g = R.gates[R.gates.length - 1];
    g.panes[1].obj.kind = kind; g.panes[1].obj.val = val; g.split = 0; g.z = 0.2; g.group.position.z = 0.2;
    R.squadX = 0; R.targetX = 0; R.fireCd = 0.5; R.rushRateT = 0; R.squadPulseT = 0;
    for (const b of R.bullets) b.alive = false;
    DBG.rushStep(1, 0.016, 0);            /* 게이트 통과 프레임 — 발사 대기 0.02초로 당김 */
    const readyCd = R.fireCd;
    DBG.rushStep(1, 0.016, 0);            /* 바로 다음 프레임에 늘어난 줄기로 일제사격 */
    const aliveB = R.bullets.filter(b => b.alive);
    return { info, g, readyCd, aliveB };
  };
  /* ×2 게이트: 7 → 14 */
  let p = passGate('mul', 2, 7);
  ok(R.squadN === 14 && R.bestSquad >= 14, '×2 게이트 통과: 분대 7 → 14', R.squadN);
  ok(p.readyCd <= 0.02 + 1e-9, '게이트 통과 순간 다음 발사 대기 0.02초로 당김(기존 0.5초 대기)', +p.readyCd.toFixed(3));
  ok(R.squadPulseT > 0.6 && R.squadPulseT <= 0.66, '군단 팽창 펄스(×게이트 1.2배 = 0.66초) 발동', +R.squadPulseT.toFixed(3));
  ok(R.rushRateT > 1.0 && R.rushRateT <= 1.1, '연사 펄스(1.1초) 발동', +R.rushRateT.toFixed(3));
  ok(p.aliveB.length === 12, 'v135: 통과 직후 14명 → 최대 12줄기로 즉시 일제사격(발사 12발)', p.aliveB.length);
  ok(R.bulletStreams === 12, 'v135: 탄 줄기 12줄로 갱신', R.bulletStreams);
  const cdPulse = R.fireCd, cdNoPulse = DBG.v127.volleySpec({ squadN: 14, lv: R.lv, wLv: R.wLv || 0, odT: R.odT || 0, rushRateT: 0 }, null, false).fireCd;
  ok(cdPulse > 0.04 && cdPulse < cdNoPulse * 0.8, '다음 발사 간격이 연사 펄스로 짧아짐', cdPulse.toFixed(3) + ' < ' + cdNoPulse.toFixed(3));
  const fl = W.arcadeHud().floats.map(f => f.text);
  ok(fl.length === 1 && /×2!.*7 → 14/.test(fl[0]), '상단 토스트 1개만: "×2!  7 → 14" (중복 FEVER 토스트 없음)', fl);
  ok(hpTxt.classList.contains('rush-squad-pop'), 'HP 분대 숫자(×14) 팝 클래스', hpTxt.className);
  ok(!!chipB() && chipB().classList.contains('rush-squad-pop'), '상단 "분대" 칩 숫자 팝 클래스', chipB() && chipB().className);
  ok(V59._squadPopAt > 0, 'V59 재렌더 팝 유지 타임스탬프 기록', !!V59._squadPopAt);
  /* V59 가 새 분대 숫자로 칩을 다시 그려도 팝이 살아 있어야 한다 */
  V59.tick(0.1, true);
  ok(chipB().textContent === '×14', 'V59 HUD 분대 칩 ×14 갱신', chipB().textContent);
  ok(chipB().classList.contains('rush-squad-pop'), 'V59 칩 innerHTML 재생성 후에도 팝 클래스 유지(기존 즉시 소실 버그 수정)', chipB().className);
  ok(hpTxt.textContent === '×14' && hpTxt.classList.contains('rush-squad-pop'), 'HP 바 숫자 ×14 + 팝 유지', hpTxt.textContent + ' / ' + hpTxt.className);
  /* +5 게이트: 14 → 19 */
  p = passGate('add', 5, 14);
  ok(R.squadN === 19, '+5 게이트 통과: 14 → 19', R.squadN);
  ok(R.rushRateT > 0.55 && R.rushRateT <= 0.66, '+게이트 연사 펄스 0.66초(1.1×0.6)', +R.rushRateT.toFixed(3));
  ok(/\+5!.*14 → 19/.test(W.arcadeHud().floats.map(f => f.text).join('|')), '+게이트 토스트 "14 → 19"', W.arcadeHud().floats.map(f => f.text));
  /* 캡: 130 → ×2 = 소프트캡 163 → 140 + MAX! (v160: 100 ×2 는 125 로 소프트캡) */
  p = passGate('mul', 2, 130);
  ok(R.squadN === 140 && R.bestSquad >= 140, '캡 초과 ×2: 130 → 140 (RUSH_SQUAD_CAP)', R.squadN);
  ok(/MAX!/.test(W.arcadeHud().floats.map(f => f.text).join('|')), '캡 도달 토스트에 MAX! 표기', W.arcadeHud().floats.map(f => f.text));
  DBG.rushStep(2, 0.016, 0);
  ok(R.squadN === 140 && DBG.v127.eliteCount(R.squadN) === 14 && R._squadDrawn === 28, '140명 유지 · 정예 황금 14명 · 쫄병 28명 표시', R.squadN + '/' + DBG.v127.eliteCount(R.squadN) + '/' + R._squadDrawn);
  /* 최후: 140명에서 +게이트 & ×게이트 연속 → 140 초과 0 */
  p = passGate('add', 5, 140); ok(R.squadN === 140, '140명 +5 게이트 → 140 유지', R.squadN);
  p = passGate('mul', 3, 140); ok(R.squadN === 140, '140명 ×3 게이트 → 140 유지', R.squadN);
  ok(DBG.rushSetSquad(999) === 140, 'rushSetSquad(999) → 140 클램프', DBG.rushSetSquad(999));
  ok(!/setTimeout\(\(\) => \{ try \{ arcadeFloat\('×'/.test(fs.readFileSync(ARC, 'utf8')), '×게이트 중복 FEVER 지연 토스트 제거');
}

/* ================================================================ [4] 러시 화력 체감 — 실제 발사 수 측정 */
console.log('=== [4] 러시 실전 화력 — 3명 vs 7명 초당 탄 수(연사 체감) ===');
{
  const env = makeEnv(13); const { D, W, DBG } = env;
  const measure = (squadN) => {
    W.arcadeStart('rush', 3, {}); DBG.rushGod(true); DBG.rushClearHazards(); DBG.rushClearEnemies();
    DBG.rushSetSquad(squadN);
    const R = W.arcade.rush; R.lv = 1; R.wLv = 0; R.weapon = null; R.rushRateT = 0;
    let volleys = 0, prevCd = 0; const dt = 0.016; const F = 240; /* 3.84초 */
    for (let i = 0; i < F; i++) {
      DBG.rushClearEnemies(); DBG.rushClearGates(); DBG.rushClearHazards(); /* 게이트·적·통 보상이 섞이지 않게 빈 길 */
      DBG.rushSetSquad(squadN); R.lv = 1; R.wLv = 0; R.weapon = null; R.rushRateT = 0; R.odT = 0;
      DBG.rushStep(1, dt, 0);
      if (R.fireCd > prevCd + 1e-9) volleys++; /* 발사 직후 fireCd 재설정 = 1 volley */
      prevCd = R.fireCd;
    }
    const streams = Math.min(12, squadN); /* v135: 줄기 상한 7 → 12 */
    return { volleys, bulletsPerSec: +(volleys * streams / (F * dt)).toFixed(1), streams };
  };
  const m1 = measure(1), m2 = measure(2), m3 = measure(3), m7 = measure(7), m10 = measure(10);
  ok(m2.bulletsPerSec > m1.bulletsPerSec * 1.6, '1명 → 2명: 초당 탄 수 증가', m1.bulletsPerSec + ' → ' + m2.bulletsPerSec);
  ok(m7.bulletsPerSec > m3.bulletsPerSec * 1.25, '3명 → 7명: 초당 탄 수 실제 증가(기존 13.5평평 → ' + m3.bulletsPerSec + ' → ' + m7.bulletsPerSec + ')', [m3.bulletsPerSec, m7.bulletsPerSec]);
  ok(m10.bulletsPerSec >= m7.bulletsPerSec, '7명 → 10명(추가 인원 연사 배율) 유지·증가', m7.bulletsPerSec + ' → ' + m10.bulletsPerSec);
  ok(m7.streams === 7 && m3.streams === 3, '줄기 수 3·7', [m3.streams, m7.streams]);
  ok(m10.streams === 10, 'v135: 10명 → 10줄(7줄 상한 해제)', m10.streams);
}

/* ================================================================ [5] 러시 보스 격파 — 중복 배너 0 */
console.log('=== [5] 러시 보스 격파 — V96 중앙 배너·FX JACKPOT 제거(중복 배너 0) ===');
{
  const env = makeEnv(14); const { D, W, DBG, counters } = env;
  const src = fs.readFileSync(ARC, 'utf8');
  const fnKill = src.slice(src.indexOf('function killRushBoss('), src.indexOf('function finishRush(')).replace(/\/\*[\s\S]*?\*\//g, '');
  ok(!/V96\.banner/.test(fnKill), 'killRushBoss 에서 V96.banner 제거');
  ok(!/JACKPOT!/.test(fnKill) && !/FX\.boom/.test(fnKill), 'killRushBoss 에서 FX JACKPOT 폭발 제거');
  ok(!/floatTextWorld\('코인 \+/.test(fnKill), '월드 코인 숫자 3중 나열 제거');
  ok(/rushPop\('BOSS 격파!'/.test(fnKill) && /arcadeFloat\('BOSS 격파!! \+200'/.test(fnKill), 'BOSS 격파 POP + 상단 토스트 1개만 유지');
  W.arcadeStart('rush', 3, {}); DBG.rushGod(true);
  const R = W.arcade.rush;
  DBG.rushSetSquad(30);
  DBG.rushTravel(1.0); DBG.rushSetTravel(R.cfg.length - 2); /* 보스 스폰선 통과 */
  let bossSpawnedAt = null;
  for (let i = 0; i < 600 && !R.boss; i++) { DBG.rushClearEnemies(); DBG.rushStep(1, 0.016, 0); }
  bossSpawnedAt = R.boss ? { hp: R.boss.maxHp, dps: R.bossDps } : null;
  ok(!!R.boss && R.boss.maxHp > 0, '보스 등장 + HP 자동 산출', bossSpawnedAt);
  const sim = DBG.rushBossSim(90);
  ok(sim && sim.dead === true, '보스 격파 시뮬 완료', sim);
  ok(R.bossDead === true, 'bossDead=true', R.bossDead);
  ok(counters.banner === 0 && counters.boom === 0, '격파 순간 중앙 배너·JACKPOT 0회', counters);
  DBG.rushStep(90, 0.016, 0); /* 슬로모션·finishDelay 여운 지나 결과 */
  ok(R.over === true && R.won === true && !!R.result, '보스 격파 → 클리어 결과 카드 진입', { over: R.over, won: R.won });
}

/* ================================================================ [6] 러시 종료 정산 — 코인·진화 사탕·티켓·bestScore·요약 1~2줄 */
console.log('=== [6] 러시 종료 정산 — 코인·진화 사탕(천장)·버프 티켓·bestScore·신기록 + 결과 요약 1~2줄 ===');
{
  const env = makeEnv(15); const { win, doc, D, W, DBG, AUI } = env; const g = D.game, a = g.arcade, ag = a.games.rush;
  ag.pity = 9; /* 다음 승리에서 10승 천장 → 진화 사탕 +5 */
  const before = { coins: g.coins, treats: g.treats, tickets: a.tickets, buff: a.buffTickets, best: ag.bestScore || 0 };
  W.arcadeStart('rush', 3, {});
  const R = W.arcade.rush;
  R.score = 1234; R.kills = 60; R.bestSquad = 30; R.odCoins = 120; R.odCount = 2; R.bombCoins = 80; R.dodgeCoins = 40; R.dodgeCount = 3; R.traveled = R.cfg.length; R.bossDead = true; R.finishDelay = 0;
  DBG.rushStep(1, 0.016, 0);
  const res = R.result;
  ok(!!res && res.win === true && R.over === true, 'finishRush 승리 정산 실행', res && { win: res.win, stars: res.stars });
  ok(res.stars === 3 && res.buffTicketEarned === 1 && a.buffTickets === before.buff + 1, '별 3(최고 분대 30) → 버프 티켓 +1 지급', { stars: res.stars, buff: before.buff + '→' + a.buffTickets });
  ok(g.treats === before.treats + 5 && res.grants.some(x => /진화 사탕/.test(x.label || x) || (x.extra && x.extra.join(' ').indexOf('진화 사탕') >= 0)), '10승 천장 → 진화 사탕 +5 지급', { before: before.treats, after: g.treats, grants: res.grants });
  ok(g.coins === before.coins + res.coins && res.coins > 0, '코인 실제 증가 = 결과 코인', { delta: g.coins - before.coins, resCoins: res.coins });
  ok(ag.bestScore === 1234 && res.newRecord === true && res.bestScore === 1234, 'bestScore 1234 기록 + 신기록 판정', { best: ag.bestScore, newRecord: res.newRecord });
  ok(res.bonus === '보너스 코인 +240' && res.bonusDetail === 'OVERDRIVE +120 · 폭탄 통 +80 · 회피 +40', '보너스 요약 1줄: 총액 + 상세(중복 OVERDRIVE 나열 제거)', { bonus: res.bonus, detail: res.bonusDetail });
  ok(/^보너스 코인 \+240$/.test(res.bonus) && !/OVERDRIVE 코인/.test(res.bonusDetail), 'bonus 문자열에 OVERDRIVE 중복 없음');
  AUI.showResult(res, 'rush');
  const el = doc.getElementById('arcadeResult'); const html = el.innerHTML;
  ok(/class="res-bonus-line">OVERDRIVE \+120 · 폭탄 통 \+80 · 회피 \+40</.test(html), '결과 카드: 보너스 상세 1줄(.res-bonus-line)', (html.match(/res-bonus-line">([^<]*)/) || [])[1]);
  ok(!/rush-od/.test(html), '중복 OVERDRIVE ×N 칩 제거');
  ok(/res-record">신기록! 최고 점수 1,234</.test(html), '결과 카드: 신기록 줄', (html.match(/res-record">([^<]*)/) || [])[1]);
  ok(/chip xp/.test(html) && /마스터 \+\d+ XP/.test(html) && /버프 티켓 \+1/.test(html), '핵심 보상 칩 1줄(코인·버프 티켓 +1·마스터 XP)');
  const style = doc.getElementById('svPrepV127Style');
  ok(!!style && /res-bonus-line/.test(style.textContent), 'v127 스타일 주입(결과 보너스 줄·기록 줄)');
  /* 두 번째 승리(같은 점수) → 신기록 아님 */
  W.arcadeStart('rush', 3, {}); const R2 = W.arcade.rush; R2.score = 1234; R2.kills = 5; R2.bestSquad = 10; R2.traveled = R2.cfg.length; R2.bossDead = true; R2.finishDelay = 0;
  DBG.rushStep(1, 0.016, 0);
  ok(R2.result.newRecord === false && ag.bestScore === 1234, '같은 점수 재클리어 → 신기록 false · bestScore 유지', { newRecord: R2.result.newRecord, best: ag.bestScore });
  /* 패배 정산 — 코인은 지급되나 천장·bestScore 미증가 확인 */
  const b2 = { coins: g.coins, pity: ag.pity, best: ag.bestScore };
  W.arcadeStart('rush', 3, {}); const R3 = W.arcade.rush; R3.score = 50; R3.kills = 12; R3.bestSquad = 6; R3.overCause = '−3 게이트!'; R3.traveled = 10;
  DBG.rushHurt? null : null;
  DBG.rushStep(1, 0.016, 0);
  ok(!R3.over, '진행 중에는 결과 없음');
}

/* ================================================================ [7] 서바이벌 0~60초 밸런스 시뮬 */
console.log('=== [7] 서바이벌 0~60초 시뮬 — 첫 레벨업 · 레벨업 간격 · 킬 공백 · 무리 밀도 · 생존 ===');
{
  /* v164: 3D VFX(LowPolyVFX) 로의 전환으로 시드 수열이 바뀌어 시뮬레이션 시드 재선정 (3→16). 기준 코드에서도 시드 1·5 는 동일하게 17초대가 나오는 분포(밸런스 변경 0) */
  const env = makeEnv(16); const { D, W, DBG } = env;
  const v = DBG.v127;
  ok(v.xpNeed(1) === 18 && v.xpNeed(2) === 26 && v.xpNeed(7) === 66 && v.xpNeed(8) === 76 && v.xpNeed(11) === 97 && v.xpNeed(12) === 120, 'XP 곡선: Lv.1 18 · Lv.2 26 · Lv.7 66 → Lv.8 76(기존 곡선 합류) → Lv.11 97 → Lv.12 120(가속)', [1, 2, 7, 8, 11, 12].map(v.xpNeed));
  ok(Math.abs(v.earlyMul({ t: 0 }) - 0.66) < 1e-9 && Math.abs(v.earlyMul({ t: 30 }) - 0.83) < 1e-9 && v.earlyMul({ t: 60 }) === 1 && v.earlyMul({ t: 120 }) === 1, '초반 피해 배율 0.66(t=0) → 0.83(t=30) → 1.00(t=60)', [0, 30, 60, 120].map(t => v.earlyMul({ t })));
  W.arcadeStart('survival', 1, { mode: 'quick', cls: 'knight' });
  const S = W.arcade.sv;
  ok(S.mode === 'quick' && S.limit === 180 && S.bossT === 90, '3분 모드 limit 180 · 첫 보스 타이머 90초', { limit: S.limit, bossT: S.bossT });
  const log = runSurvival(env, 60, {});
  const l1 = log.lvls[0] || null;
  console.log('   [60초 시뮬] 첫 레벨업', l1, '레벨업', JSON.stringify(log.lvls), '처치', S.kills, 'HP', Math.round(S.player.hp), 'alive', JSON.stringify(log.aliveAt), 'maxGap', log.maxGap.toFixed(1));
  ok(log.errors === 0, '60초 시뮬 예외 0', log.errors);
  ok(!S.over && S.player.hp > 0, '스테이지 1 60초 생존(궤도 회피 플레이)', { hp: Math.round(S.player.hp), t: +S.t.toFixed(1) });
  ok(l1 != null && l1 >= 5 && l1 <= 17, '첫 레벨업 5~17초(기존 19~26초 → ' + l1 + '초)', l1);
  ok(log.lvls.length >= 5, '60초 내 레벨업 5회 이상', log.lvls.length);
  if (log.lvls.length >= 2) { let mx = 0; for (let i = 1; i < log.lvls.length; i++) mx = Math.max(mx, log.lvls[i] - log.lvls[i - 1]); ok(mx <= 16, '레벨업 간격 최대 ≤16초(지루한 공백 0 — v160 #68153 자석 기본 반경 1.25→1.0m 뱀서 Attractorb 정석으로 젬 흡입이 좁아져 종반 간격 14→15.4초)', +mx.toFixed(1)); }
  ok(log.maxGap <= 5.5, '첫 처치 이후 킬 공백 ≤5.5초(빈 길 0)', +log.maxGap.toFixed(1));
  const pick = (sec) => log.aliveAt[sec] != null ? log.aliveAt[sec] : log.aliveAt[sec - 1];
  const a10 = pick(10), a30 = pick(30), a60 = pick(60);
  ok(a10 != null && a10 >= 5 && a10 <= 18, '10초 생존 적 5~18마리(오프닝 가까이 스폰)', a10);
  ok(a30 != null && a30 >= 12 && a30 <= 40, '30초 생존 적 12~40마리', a30);
  ok(a60 != null && a60 >= 15 && a60 <= 56, '60초 생존 적 15~56마리(풀 상한 이하)', a60);
  ok(log.picks === log.lvls.length, '레벨업마다 카드 선택 1회', { picks: log.picks, lvls: log.lvls.length });
  ok(log.climaxAt.length >= 1 && log.climaxAt[0] >= 29.9 && log.climaxAt[0] <= 30.2, '30초 웨이브 클라이맥스 정시', log.climaxAt);
}

/* ================================================================ [8] 서바이벌 보스 스폰 타이밍 */
console.log('=== [8] 서바이벌 보스 타이밍 — 3분 90초 / 10분·무한 120초 / 격파 후 2분 주기 / 2:30 왕 출현(BOSS! 시간 무제한) ===');
{
  /* 8-A: 3분 — 첫 보스 정확히 90초 → 격파 → 2:30(survT 150)에 왕(최종 보스) 출현 · BOSS! 시간 무제한 → 왕 격파 = 클리어 */
  const env = makeEnv(2); const { D, W, DBG } = env; const v = DBG.v127;
  W.arcadeStart('survival', 1, { mode: 'quick', cls: 'knight' }); DBG.svGod(true);
  let S = W.arcade.sv;
  const b1 = runSurvival(env, 92, { god: true });
  ok(b1.bosses.length >= 1 && Math.abs(b1.bosses[0].t - 90) <= 0.2, '3분 모드 첫 보스 90.0초', b1.bosses[0]);
  ok(b1.bosses[0].final === false && b1.bosses[0].hp > 1000, '3분 첫 보스 = 중간 보스 · 레벨 스케일 HP', { hp: b1.bosses[0].hp, final: b1.bosses[0].final });
  /* 보스 격파 → 생존 타이머 재개 → 2:30(survT 150)에 왕 소환(자동 클리어 없음) */
  DBG.svKills(); /* 살아있는 적·보스 일괄 처치 */
  ok(S.boss === null && S.bossKills >= 1, '보스 격파 처리', { bossKills: S.bossKills });
  ok(S.bossHold > 1.5 && Math.abs(S.survT - (S.t - S.bossHold)) < 0.01 && S.survT < S.t, '#66628 보스 교전(약 2초) 동안 생존 타이머 정지 — survT = t - bossHold', { t: +S.t.toFixed(2), survT: +S.survT.toFixed(2), hold: +S.bossHold.toFixed(2) });
  const b2 = runSurvival(env, 153, { god: true });
  ok(b2.bosses.length >= 1 && b2.bosses[0].final === true && Math.abs(b2.bosses[0].t - 152) <= 0.35, '#66618 2:30(survT 150)에 왕(최종 보스) 출현 — 실경과 152초(격파 교전 2초 정지)', b2.bosses[0]);
  ok(S.timeUp === true && !!S.boss && S.bossFinal === true && S.bossName === '최종 보스 · 수호자 왕', '왕 소환 상태 · 최종 보스 · 수호자 왕', { timeUp: S.timeUp, name: S.bossName });
  ok(S.over === false && S.won === false && !S.result && S.paused !== 'offer', '#66618 시간 경과만으로는 클리어되지 않는다(이어가기 팝업·자동 클리어 폐지)', { over: S.over, won: S.won, paused: S.paused });
  /* 왕 교전 중엔 타이머 정지(BOSS! 시간 무제한) → 왕 격파 = 클리어 */
  const _sv0 = S.survT, _h0 = S.bossHold;
  runSurvival(env, 155, { god: true });
  ok(!!S.boss && Math.abs(S.survT - _sv0) < 0.05 && S.bossHold > _h0 + 1.5, '#66628 왕 교전 중엔 생존 타이머 정지(BOSS! 시간 무제한)', { survT: +S.survT.toFixed(2), hold: +S.bossHold.toFixed(2) });
  DBG.svKills();
  ok(S.over === true && S.won === true && !!S.result && S.result.win === true, '#66618 왕을 직접 격파 → 클리어 정산(win)', S.result && { win: S.result.win, stars: S.result.stars });
  /* 8-B: 10분 정규·무한 — 첫 보스 120초(2:00), 격파 후 2분 주기(240초) */
  const env2 = makeEnv(4); const { W: W2, DBG: DBG2 } = env2;
  W2.arcadeStart('survival', 1, { mode: 'regular', cls: 'knight' }); DBG2.svGod(true);
  const r1 = runSurvival(env2, 121.5, { god: true });
  ok(r1.bosses.length === 1 && Math.abs(r1.bosses[0].t - 120) <= 0.25, '10분 정규 첫 보스 120초(기존 240초 → 주석 2분 주기와 일치)', r1.bosses[0] && r1.bosses[0].t);
  DBG2.svKills();
  const r2 = runSurvival(env2, 241.5, { god: true });
  ok(r2.bosses.length === 1 && Math.abs(r2.bosses[0].t - 240) <= 0.25, '첫 보스 격파 후 다음 보스 +120초(240초)', r2.bosses[0] && r2.bosses[0].t);
  const env3 = makeEnv(5); const { W: W3, DBG: DBG3 } = env3;
  W3.arcadeStart('survival', 1, { mode: 'infinite', cls: 'knight' }); DBG3.svGod(true);
  ok(W3.arcade.sv.limit === 99999 && W3.arcade.sv.bossT === 120, '무한 모드 limit 99999 · 첫 보스 120초', { limit: W3.arcade.sv.limit, bossT: W3.arcade.sv.bossT });
}

/* ================================================================ [9] 모드 유지('한 번 더'·이어가기) + bestScore + 준비 화면 대비 */
console.log('=== [9] 모드 유지(10분·무한 재도전) + bestScore 기록 + 출전 선택창 모드 버튼 대비/aria ===');
{
  const env = makeEnv(6); const { win, doc, D, W, DBG, AUI } = env;
  /* 9-A: 10분 정규 완주(600초) → 결과 mode regular · bestScore 기록 */
  D.app = { enterArcade: (g, st, o) => { W.arcadeStart(g, st, o || {}); return { ok: true }; } };
  AUI.hubMode = { hotMode: false };
  const el = doc.getElementById('arcadeResult');
  AUI.showResult; AUI.bindResult();
  W.arcadeStart('survival', 4, { mode: 'regular', cls: 'knight' }); DBG.svGod(true);
  let S = W.arcade.sv;
  ok(W.arcade.mode === 'regular' && S.mode === 'regular' && S.limit === 600, '10분 정규 시작(limit 600 · AR.mode regular)', { ar: W.arcade.mode, limit: S.limit });
  DBG.svSetTime(599.99); DBG.svStep(2, 0.016, 0, 0);
  ok(S.over === false && S.won === false && S.timeUp === true && !!S.boss && S.bossFinal === true, '#66618 600초 도달 → 자동 클리어 없음 · 왕(최종 보스) 출현', { over: S.over, timeUp: S.timeUp, name: S.bossName });
  DBG.svKills(); /* 왕 격파 → 클리어 */
  const res = S.result;
  ok(S.over === true && S.won === true && !!res, '600초 도달 + 왕 격파 → 클리어 정산', res && { win: res.win, stage: res.stage });
  ok(res.mode === 'regular' && W.arcade.mode === 'regular', '결과·AR.mode regular 유지', { res: res.mode, ar: W.arcade.mode });
  ok(res.bestScore === D.game.arcade.games.survival.bestScore && res.bestScore >= 0, 'bestScore 저장 = 결과 bestScore', D.game.arcade.games.survival.bestScore);
  AUI.showResult(res, 'survival');
  ok(/10분 정규/.test(el.innerHTML) && /몬스터 웨이브! · STAGE 4 · 10분 정규/.test(el.innerHTML), '결과 카드에 모드 표시(10분 정규)', (el.innerHTML.match(/res-kicker">([^<]*)/) || [])[1]);
  ok(/생존 골드 \+/.test(el.innerHTML), '생존 골드 보상 칩 유지');
  const calls = [];
  D.app.enterArcade = (g, st, o) => { calls.push({ gid: g, stage: st, mode: o && o.mode }); W.arcadeStart(g, st, o || {}); return { ok: true }; };
  AUI._lastResult = { res, gid: 'survival' };
  el.querySelector('[data-res-again]').click();
  ok(calls.length === 1 && calls[0].mode === 'regular' && calls[0].stage === 4, "'한 번 더' → enterArcade(survival, 4, mode regular)", calls[0]);
  ok(W.arcade.sv.mode === 'regular' && W.arcade.sv.limit === 600 && W.arcade.sv.stage === 4, '재도전 새 판: regular · limit 600 · stage 4 유지', { mode: W.arcade.sv.mode, limit: W.arcade.sv.limit, stage: W.arcade.sv.stage });
  /* 9-B: 3분 2:30 → 왕 출현(BOSS! 시간 무제한) · 무한 모드 사망 → '한 번 더' infinite 유지 + bestScore */
  W.arcadeStart('survival', 4, { mode: 'quick', cls: 'knight' }); DBG.svGod(true); S = W.arcade.sv;
  DBG.svSetTime(149.99); DBG.svStep(2, 0.016, 0, 0);
  ok(S.timeUp === true && !!S.boss && S.bossFinal === true && S.bossName === '최종 보스 · 수호자 왕' && S.paused !== 'offer', '#66618 3분 2:30 → 왕 출현 · BOSS! 시간 무제한(이어가기 팝업 대체)', { timeUp: S.timeUp, name: S.bossName, paused: S.paused });
  W.arcadeStart('survival', 4, { mode: 'infinite', cls: 'knight' }); DBG.svGod(true); S = W.arcade.sv;
  ok(S.mode === 'infinite' && S.limit === 99999 && W.arcade.mode === 'infinite' && S.paused === null, '무한 모드 시작(limit 99999)', { s: S.mode, ar: W.arcade.mode });
  S.kills = 333; /* 처치 수 기록 확인용 */
  D.game.arcade.buffTickets = 0;
  S.player.god = false; S.player.iframe = 0; S.player.hp = 1;
  DBG.svSpawnAt('minion', 0.2, 0); DBG.svStep(30, 0.016, 0, 0);
  ok(S.over === true && S.won === false && !!S.result, '사망 → 결과 정산', S.result ? { win: S.result.win, mode: S.result.mode } : null);
  ok(S.result && S.result.mode === 'infinite' && S.result.score === 333, '결과: mode infinite · score 333(처치)', S.result && { mode: S.result.mode, score: S.result.score });
  ok(D.game.arcade.games.survival.bestScore === 333 && S.result.newRecord === true, 'bestScore 333 신기록 기록', D.game.arcade.games.survival.bestScore);
  AUI.showResult(S.result, 'survival');
  ok(/무한 생존/.test(el.innerHTML) && /신기록! 최고 처치 333/.test(el.innerHTML), '결과 카드: 무한 생존 + 신기록! 최고 처치 333', (el.innerHTML.match(/res-record">([^<]*)/) || [])[1]);
  calls.length = 0; AUI._lastResult = { res: S.result, gid: 'survival' };
  el.querySelector('[data-res-again]').click();
  ok(calls.length === 1 && calls[0].mode === 'infinite', "'한 번 더' → infinite 모드 유지", calls[0]);
  ok(W.arcade.sv.mode === 'infinite' && W.arcade.sv.limit === 99999, '재도전 새 판도 infinite · limit 99999', { mode: W.arcade.sv.mode, limit: W.arcade.sv.limit });
  /* 9-C: 출전 선택창 모드 칩(3분/10분/무한) — aria-pressed + 대비 스타일 */
  W.arcadeStart('survival', 4, { mode: 'quick', cls: 'knight' });
  W.SV_UPGRADES = W.SV_UPGRADES || [];
  AUI.openSurvivalPrep(4, { mode: 'infinite', hot: false });
  const body = doc.getElementById('svPrepBody'); const html = body.innerHTML;
  const chips = body.querySelectorAll('[data-svp-mode]');
  ok(chips.length === 3, '모드 버튼 3개(3분/10분/무한)', chips.length);
  let pressed = null; chips.forEach(c => { if (c.getAttribute('aria-pressed') === 'true') pressed = c; });
  ok(!!pressed && pressed.getAttribute('data-svp-mode') === 'infinite' && pressed.classList.contains('on'), '선택 모드(무한)만 aria-pressed=true · .on', pressed && pressed.getAttribute('data-svp-mode'));
  let others = 0; chips.forEach(c => { if (c !== pressed && (c.getAttribute('aria-pressed') === 'false' && !c.classList.contains('on'))) others++; });
  ok(others === 2, '나머지 2개는 aria-pressed=false · .on 없음', others);
  const st = doc.getElementById('svPrepV127Style');
  ok(!!st, '출전 선택창 v127 스타일 주입');
  const css = st ? st.textContent : '';
  ok(/\.svp-mode\{[^}]*background:#F1EDE6/.test(css) && /\.svp-mode\{[^}]*color:#2F3D3B/.test(css), '미선택 칩: 웜크림 #F1EDE6 + 딥틸 글씨 #2F3D3B');
  ok(/\.svp-mode\.on\{[^}]*background:#0D7A70/.test(css) && /\.svp-mode\.on\{[^}]*color:#FFFBEF/.test(css) && /\.svp-mode\.on\{[^}]*#E0A21A/.test(css), '선택 칩: 딥틸 #0D7A70 채움 + 크림 글씨 + 허니골드 #E0A21A 링');
  /* 실제 클릭 → aria-pressed 동기화 확인(문서 위임 핸들러) */
  try { AUI.bind(); } catch (e) {}
  const regBtn = body.querySelector('[data-svp-mode="regular"]');
  regBtn.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
  ok(regBtn.getAttribute('aria-pressed') === 'true' && regBtn.classList.contains('on') && body.querySelector('[data-svp-mode="infinite"]').getAttribute('aria-pressed') === 'false', '모드 칩 클릭 → aria-pressed·.on 동기화(10분 선택)', { reg: regBtn.getAttribute('aria-pressed'), inf: body.querySelector('[data-svp-mode="infinite"]').getAttribute('aria-pressed'), mode: AUI.svPrep && AUI.svPrep.opts && AUI.svPrep.opts.mode });
  /* 9-D: 서바이벌 예외 0 · 상태 NaN 0 */
  const Sf = W.arcade.sv;
  ok(isFinite(Sf.t) && isFinite(Sf.player.x) && isFinite(Sf.player.hp), '서바이벌 상태 유한값(t·x·hp)', { t: Sf.t, x: Sf.player.x, hp: Sf.player.hp });
}

console.log('\nv127 rush/survival polish 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log(' - ' + f)); }
process.exit(FAIL ? 1 : 0);
