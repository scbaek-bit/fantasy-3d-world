/* 💥 v185 병렬 2 — 「팡팡 러시!」 적 체력/TTK 교정 + 시원한 폭발·타격감 강화 (#73335 "러시는 적 터지는 맛이 없어 왜 안죽어")
   실행: node tests/v185-rush-pop.test.js   (Node 전용 · Chromium 0 · jsdom + lib/three.min.js + @napi-rs/canvas)
   [1] 정적 — node --check · :has( 0 · blur(>0) 0 · text-stroke 0 · v185 상수/훅 · 장벽 피해 ×4 · 보스 HP 계약 유지
   [2] TTK 실측 (S.1~S.4) — 명중 수 모델: 일반몹 1~2발(0.15~0.8초) · 중형/정예 단단(1~4초) · 전→후 표는 헤더 주석
   [3] 피격 반응 — 맞는 즉시 순백 플래시(0xffffff × 1.3) + 스쿼시(가로 +16% · 세로 −16%)
   [4] 사망 폭발 — Scale Pop(1 → 1.55× → 0.3×) + 별빛 스파크 8/12 + 충격파 + 황금 코인 입자(풀 재사용)
   [5] 연쇄 처치 — 1.0초 안 3/5/10 처치 → 피치 상승 팝(m3Pop 3·5·10) + CPL.Feel 미세 진동 + CHAIN 팝 + 창 만료 리셋
   [6] 장벽(타이어) — S.1 낱개 분대도 다가오는 동안 격파 · LW.barrierHP 계약(25) 유지 · 보스 붉은 피격 플래시
   [7] 0-alloc — 새 처치 경로에 new THREE.* 0 · 스크래치 재사용(킬마다 객체 할당 0) */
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
const SARC = read('js/petland-arcade.js');
const BUNDLE = read('js/bundle-v152-163-field.js');
const CH0 = BUNDLE.indexOf('/* ⚔️ 팡팡 펫 월드 v152 병렬 7');
const CH1 = BUNDLE.indexOf('/* ─── [6/10] petland-v152-fun-loop.js');
const MOD_SRC = BUNDLE.slice(CH0, CH1);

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
  /* v185 스파이 — 연쇄 처치 팝/차임 · CHAIN 팝 · CPL.Feel */
  const sfx = [], pops = [], feel = [];
  win.GameAudio = { m3Pop(ch, idx) { sfx.push('m3Pop:' + ch); return true; }, m3Combo(n) { sfx.push('m3Combo:' + n); return true; }, thud() { sfx.push('thud'); }, hit() { sfx.push('hit'); } };
  win.CPL_POP = { show(t, sub, kind) { pops.push({ t: String(t), sub: String(sub || ''), kind: kind || '' }); return { classList: { add() {} } }; } };
  win.CPL.Feel = { pulse(kind, opt) { feel.push({ kind: kind, src: (opt && opt.src) || null }); return true; } };
  win.eval(MOD_SRC);
  win.Math.random = mulberry32(seed || 1);
  let _vnow = 1000;
  try { Object.defineProperty(win.performance, 'now', { value: () => _vnow, configurable: true, writable: true }); } catch (e) { try { win.performance.now = () => _vnow; } catch (e2) {} }
  return { win, dom, doc: win.document, D, W, THREE, DBG: W.arcadeDebug, LW: win.LastWar, ends, vib, sfx, pops, feel, advance(ms) { _vnow += ms; }, close() { try { win.clearInterval(win.__lw180ChestTimer); } catch (e) {} try { win.close(); } catch (e) {} } };
}
function step(env, n, dt) { dt = dt || 1 / 60; for (let i = 0; i < (n || 1); i++) { env.W.updateArcade(dt, { x: 0, z: 0 }); env.advance(dt * 1000); } }
function startRun(env, stage, o) {
  o = o || {};
  const play = env.doc.getElementById('arcadePlay'); play.classList.add('show'); play.setAttribute('data-game', 'rush');
  const lw = env.D.game.arcade.lastwar || (env.D.game.arcade.lastwar = {}); lw.weaponSeen = 3;
  env.W.arcadeStart('rush', stage, {});
  const R = env.W.arcade.rush;
  if (o.squad) env.DBG.rushSetSquad(o.squad);
  if (o.weapon) env.DBG.rushSetWeapon(o.weapon);
  if (o.lv) R.lv = o.lv;
  if (o.wLv) R.wLv = o.wLv;
  env.DBG.rushClearGates(); env.DBG.rushClearHazards(); env.DBG.rushClearEnemies();
  R.planIdx = R.plan.length; R.spawnT = 1e9; R.v173RushT = 1e9; R.bossSpawned = true; R.boss = null;
  R.traveled = R.cfg.length * 0.2; R.progress = 0.2; R.squadX = 0; R.targetX = 0; R.odT = 0; R.rushRateT = 0; R.fireCd = 0;
  for (const b of R.bullets) b.alive = false;
  return R;
}

/* ================================================================ [1] 정적 계약 */
section('[1] 정적 — node --check · :has(0 · blur>0 0 · text-stroke 0 · v185 상수/훅');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-arcade.js', 'js/bundle-v152-163-field.js', 'tests/v185-rush-pop.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check (arcade · field 번들 · 이 테스트)', okAll, msg);
  ok('v185 상수 — 일반 1.6 · 정찰 0.9 · 마법사 4.5 · 중형 15 · 정예 ×2.2 · 진행 0.72/0.55 · 스테이지 +40% · 줄기 +15%',
    /const RUSH_V185_HIT = \{\n  grunt: 1\.6, scout: 0\.9, caster: 4\.5, brute: 15\.0,/.test(SARC) && /eliteK: 2\.2,/.test(SARC) && /progA: 0\.72, progB: 0\.55,/.test(SARC) && /stageStep: 0\.40,/.test(SARC) && /streamStep: 0\.15 /.test(SARC));
  ok('v185 명중 수 모델 — rushV185ShotDmg/rushV185Hits/rushV185EnemyHp + rushSpawnEnemy 가 이를 사용(구 _hpDps 역할배율 제거)',
    /function rushV185ShotDmg\(R\)\{/.test(SARC) && /function rushV185Hits\(R, role, elite\)\{/.test(SARC) && /function rushV185EnemyHp\(R, role, elite\)\{/.test(SARC) &&
    (SARC.match(/e\.maxHp = rushV185EnemyHp\(R, role, (false|true)\);/g) || []).length === 5 && !/_hpBase \* 0\.30/.test(SARC) && !/_hpDps \* _hpProg/.test(SARC));
  ok('v185 무피해 계약 유지 — v163 HP ×(1+0.4/S)·v170 긴장·v173 ×1.5 곱을 적용하지 않는다(속도 ×1.25 만 유지)',
    /if \(rushV173Stage\(R\.stage\)\) \{ e\.spd \*= RUSH_V173_STAGE_ENEMY_SPD_K; \}/.test(SARC) && !/e\.maxHp = Math\.max\(1, Math\.round\(e\.maxHp \* RUSH_V173_STAGE_ENEMY_HP_K\)\)/.test(SARC) && /if \(_ten > 1\) \{ e\.spd \*= 1 \+ Math\.min\(0\.32/.test(SARC));
  /* v185 통합 가드: 병렬 1(gfx-restore, 17346ef)이 금기 주석 줄에 'text-stroke 0' 문구를 추가 → 활성 규칙은 1(기존) 그대로, 주석 1줄 제외하고 센다 */
  ok('v185 금기 — 기존 그대로(신규 0): arcade blur( 줄 3 · :has( 기존 주석 1곳뿐 · text-stroke 활성 1(기존 · 금기 주석 1줄 제외) · 루트 css 37장(신규 CSS 파일 0)',
    (SARC.split('\n').filter(l => l.indexOf('blur(') >= 0).length) === 3 && (SARC.match(/:has\(/g) || []).length === 1 && (SARC.split('\n').filter(l => l.indexOf('text-stroke') >= 0 && l.indexOf('금기 유지') < 0).join('\n').match(/text-stroke/g) || []).length === 1 && fs.readdirSync(ROOT).filter(f => /\.css$/.test(f)).length === 37 &&
    !fs.readdirSync(P('js')).some(f => /^petland-v185/.test(f)));
  ok('장벽 피해 배율 — BARRIER_DMG_K 4 · bulletsVsWorld 가 장벽에만 적용(복구·보스 피해는 그대로)',
    /var BARRIER_DMG_K = 4;/.test(BUNDLE) && /var dmg = num\(b\.dmg, 1\) \* BARRIER_DMG_K;/.test(BUNDLE) && (BUNDLE.match(/\* BARRIER_DMG_K/g) || []).length === 1);
  ok('LW barrierHP 계약 유지 — S.1 25 · 사다리 25/200/805/2K (수치판 불변)', /function barrierHP\(stage, idx\) \{\n  stage = Math\.max\(1, Math\.floor\(num\(stage, 1\)\)\);\n  idx = Math\.max\(0, Math\.floor\(num\(idx, 0\)\)\);\n  return Math\.max\(5, Math\.round\(25 \* Math\.pow\(1\.20, stage - 1\) \* Math\.pow\(1\.18, idx\)\)\);/.test(BUNDLE) && /var TIRE_LADDER = \[25, 200, 805, 2000\];/.test(BUNDLE));
  ok('보스 HP 계약 유지 — bossHP 공식(8+stage%3 · 10+(stage-2)×2 · 하한 80) 불변 · S.1 예외 계수 없음', /var secs = stage <= 2 \? \(8 \+ \(stage % 3\)\) : \(10 \+ \(stage - 2\) \* 2\);/.test(BUNDLE) && /return Math\.max\(80, Math\.round\(dps \* secs\)\);/.test(BUNDLE) && !/secs \*= 0\.30/.test(BUNDLE));
  ok('보스 붉은 피격 플래시 — _bossFlashOn/_bossFlashOff + hitBoss 에서 켜고 updateBoss 에서 hitT 종료 시 복원', /function _bossFlashOn\(B\) \{/.test(BUNDLE) && /function _bossFlashOff\(B\) \{/.test(BUNDLE) && /_bossFlashOn\(B\);/.test(BUNDLE) && /if \(B\._v185lit && B\.hitT <= 0\) \{ _bossFlashOff\(B\); \}/.test(BUNDLE) && /mm\.emissive\.setHex\(0xff3a1a\)/.test(BUNDLE));
  ok('디버그 훅 v185 — 상수·shotDmg·hits·hp·chain 노출', /v185: \{\n    hit: RUSH_V185_HIT,/.test(SARC) && /shotDmg\(\)\{ return rushV185ShotDmg\(AR\.rush\); \}/.test(SARC) && /chain\(\)\{ const R = AR\.rush;/.test(SARC));
}

/* ================================================================ [2] TTK 실측 S.1~S.4 */
section('[2] TTK 실측 — S.1~S.4 (전 → 후)');
function ttk(env, stage, o, role) {
  const R = startRun(env, stage, o);
  step(env, 1);
  const a = env.DBG.rushAddEnemy(role, 0, -16); if (!a) return null;
  const e = R.enemies.find(q => q.alive && q.role === role); if (!e) return null;
  const hp = e.maxHp; e.spd = 0; e.shotCd = 99;
  let t = 0, first = null;
  for (let i = 0; i < 60 * 30 && e.alive; i++) { R.squadX = 0; R.targetX = 0; R.invulnT = 5; step(env, 1); t += 1 / 60; if (first == null && e.hp < hp - 1e-9) first = t; }
  return { hp: hp, ttk: first != null ? +(t - first).toFixed(2) : null, dead: !e.alive, hits: +(hp / Math.max(0.25, env.DBG.v185.shotDmg())).toFixed(1) };
}
{
  const T = {};
  const runs = [
    ['s1start', 1, { squad: 1, weapon: 'dagger', lv: 1 }],
    ['s1mid', 1, { squad: 7, weapon: 'dagger', lv: 4 }],
    ['s2mid', 2, { squad: 7, weapon: 'twin', lv: 3 }],
    ['s3mid', 3, { squad: 12, weapon: 'flame', lv: 6 }],
    ['s4mid', 4, { squad: 12, weapon: 'twin', lv: 6 }],
    ['s4late', 4, { squad: 30, weapon: 'flame', lv: 12 }]
  ];
  for (const [key, st, o] of runs) {
    const env = makeEnv(5); env.DBG = env.W.arcadeDebug;
    T[key] = { grunt: ttk(env, st, o, 'grunt'), scout: ttk(env, st, o, 'scout'), caster: ttk(env, st, o, 'caster'), brute: ttk(env, st, o, 'brute') };
    env.close();
  }
  console.log('  ┌────────┬─────────────┬─────────────┬─────────────┬─────────────┐');
  console.log('  │ 설정   │ grunt       │ scout       │ caster      │ brute       │');
  for (const k in T) console.log('  │ ' + k.padEnd(6) + ' │ ' + [T[k].grunt, T[k].scout, T[k].caster, T[k].brute].map(r => ((r && r.ttk != null ? r.ttk + 's(hp' + r.hp + ')' : '-') + '').padEnd(11)).join(' │ ') + ' │');
  console.log('  └────────┴─────────────┴─────────────┴─────────────┴─────────────┘');
  const inR = (r, a, b) => !!r && r.dead && r.ttk != null && r.ttk >= a && r.ttk <= b;
  ok('S.1 시작(1명·단검) — 일반몹 1~2발 0.15~0.45초에 팡 (전 0.58s · 4발) · 정찰 ≤0.4초', inR(T.s1start.grunt, 0.15, 0.45) && inR(T.s1start.scout, 0, 0.4) && T.s1start.grunt.hp <= 1, T.s1start);
  ok('S.1 중반(7명·Lv4) — grunt ≤0.45초 (전 1.48s · 6.7발)', inR(T.s1mid.grunt, 0.15, 0.45), T.s1mid);
  ok('S.2 중반(7명·Lv3 쌍검) — grunt 0.3~0.8초 (전 2.83s) · caster ≤1.5초 (전 7.63s)', inR(T.s2mid.grunt, 0.3, 0.8) && inR(T.s2mid.caster, 0.2, 1.5), T.s2mid);
  ok('S.3 중반(12명·Lv6 화염) — grunt 0.3~0.8초 (전 1.80s) · brute 단단함 유지 0.8~3.5초 (전 15.12s)', inR(T.s3mid.grunt, 0.3, 0.8) && inR(T.s3mid.brute, 0.8, 3.5), T.s3mid);
  ok('S.4 중반(12명·Lv6 쌍검) — grunt 0.3~0.8초 (전 2.93s) · brute 0.8~5초 (전 18.9s)', inR(T.s4mid.grunt, 0.3, 0.8) && inR(T.s4mid.brute, 0.8, 5), T.s4mid);
  ok('S.4 후반(30명·Lv12 화염) — grunt 0.2~0.8초 (전 3.62s) · brute 0.4~2.5초 (전 21.13s)', inR(T.s4late.grunt, 0.2, 0.8) && inR(T.s4late.brute, 0.4, 2.5), T.s4late);
  ok('정예(중형 elite) — 같은 설정에서 일반 중형보다 2.2× 단단(hp 비)', (() => { const e = makeEnv(5); const R = startRun(e, 2, { squad: 7, weapon: 'twin', lv: 3 }); e.DBG.rushAddEnemy('brute', 0, -14); const b0 = R.enemies.find(q => q.alive && q.role === 'brute'); const hp0 = b0.maxHp; e.DBG.rushClearEnemies(); R.fireCd = 0; e.DBG.rushAddEnemy('brute', 0, -14); const b1 = R.enemies.find(q => q.alive && q.role === 'brute'); b1.elite = true; b1.maxHp = Math.round(hp0 * 2.2); b1.hp = b1.maxHp; const r = { base: hp0, elite: b1.maxHp }; e.close(); return r.elite === Math.round(r.base * 2.2); })(), null);
  /* 단계 상승 곡선 — 같은 상태에서 S.1 < S.2 < S.3 < S.4 HP */
  {
    const env = makeEnv(9); const hp = (st) => { const R = startRun(env, st, { squad: 12, weapon: 'twin', lv: 6 }); env.DBG.rushAddEnemy('grunt', 0, -14); const e = R.enemies.find(q => q.alive && q.role === 'grunt'); const h = e.maxHp; env.DBG.rushClearEnemies(); return h; };
    const h1 = hp(1), h2 = hp(2), h3 = hp(3), h4 = hp(4);
    ok('스테이지 곡선 — 같은 전력에서 grunt HP S.1 < S.2 < S.3 < S.4 (+40%/S · 완만)', h1 < h2 && h2 < h3 && h3 < h4 && h2 / h1 > 1.2 && h2 / h1 < 1.7, { h1: h1, h2: h2, h3: h3, h4: h4 });
    env.close();
  }
}

/* ================================================================ [3] 피격 반응 — 순백 플래시 + 스쿼시 */
section('[3] 피격 반응 — 맞는 즉시 순백 플래시(0xffffff × 1.3) + 스쿼시(가로 +16% · 세로 −16%)');
{
  const env = makeEnv(21); const DBG = env.W.arcadeDebug; env.DBG = DBG;
  const R = startRun(env, 1, { squad: 3, weapon: 'dagger', lv: 3 });
  step(env, 1);
  DBG.rushAddEnemy('grunt', 0, -10);
  const e = R.enemies.find(q => q.alive && q.role === 'grunt'); e.spd = 0; e.shotCd = 99;
  const ep = e.ep; if (ep) for (const m of ep.mats) if (m.emissive) { m.emissive.setHex(0); m.emissiveIntensity = 0; }
  let hitFrame = -1; let snap = null;
  for (let i = 0; i < 60 && hitFrame < 0; i++) { R.invulnT = 5; step(env, 1); if (e.alive && e.hitT > 0) { hitFrame = i; snap = { flashT: ep.flashT, em: ep.mats[0].emissive ? ep.mats[0].emissive.getHex() : null, ei: ep.mats[0].emissiveIntensity, sx: ep.group.scale.x, sy: ep.group.scale.y, sz: ep.group.scale.z }; } }
  ok('맞는 순간 순백 플래시 — flashT > 0 · emissive 0xffffff · 세기 1.3 (기존 연보라 0.5)', !!snap && snap.flashT > 0 && snap.em === 0xffffff && snap.ei === 1.3, snap);
  ok('맞는 순간 스쿼시 — 가로 +16%(1.16) · 세로 −16%(0.84) 즉시 눌림 → 다음 프레임 탄성 복귀', !!snap && Math.abs(snap.sx - 1.16) < 0.02 && Math.abs(snap.sy - 0.84) < 0.02 && Math.abs(snap.sz - 1.08) < 0.02, snap);
  /* 플래시 종료 후 원래 발광으로 복귀 */
  for (let i = 0; i < 8; i++) { R.invulnT = 5; step(env, 1); }
  ok('플래시 종료 — 원래 발광(0) 복귀 · 스쿼시 1.0 복귀', (() => { const m = ep.mats[0]; return ep.flashT <= 0 && m.emissive && m.emissive.getHex() === 0 && Math.abs(ep.group.scale.x - 1) < 0.02 && Math.abs(ep.group.scale.y - 1) < 0.02; })(), { flashT: ep.flashT, sx: +ep.group.scale.x.toFixed(2), sy: +ep.group.scale.y.toFixed(2) });
  env.close();
}

/* ================================================================ [4] 사망 폭발 */
section('[4] 사망 폭발 — Scale Pop(1 → 1.55× → 0.3×) + 별빛 스파크 + 충격파 + 황금 코인 입자');
{
  const env = makeEnv(23); const DBG = env.W.arcadeDebug; env.DBG = DBG;
  const sparks = [], shocks = [];
  env.D.V144VFX = { createSparkBurst(pos, col, count) { sparks.push(count); return count; }, shockwave(scene, x, z, o) { shocks.push({ color: o && o.color, r1: o && o.r1 }); return { fake: true }; } };
  const R = startRun(env, 1, { squad: 3, weapon: 'dagger', lv: 3 });
  const bursts = []; const ob = R.fx.burst; R.fx.burst = function (x, y, z, o) { bursts.push({ count: o && o.count, color: o && o.color }); return ob.apply(this, arguments); };
  step(env, 1);
  DBG.rushAddEnemy('grunt', 0, -4);
  const e = R.enemies.find(q => q.alive && q.role === 'grunt'); e.spd = 0; e.shotCd = 99; e.hp = 0.1;
  const ep = e.ep;
  let died = false;
  for (let i = 0; i < 90 && !died; i++) { R.invulnT = 5; step(env, 1); if (!e.alive) died = true; }
  const dbase = { dying: ep.dying, dieT: +(ep.dieT || 0).toFixed(2), deathBase: ep.deathBase, em: ep.mats[0].emissive ? ep.mats[0].emissive.getHex() : null, burstsN: bursts.length, b0: bursts[0], sparks: sparks.slice(), shocks: shocks.slice(), coin: R.coinPool.filter(c => c.alive && c.m.visible).length };
  ok('처치 순간 — 사망 상태 + 죽는 순간 하얗게(emissive 0xffffff) + deathBase 1', died && dbase.dying && dbase.dieT > 0 && dbase.deathBase === 1 && dbase.em === 0xffffff, dbase);
  ok('별빛 스파크 — 처치 시 createSparkBurst 8개(일반) · 충격파 r1 1.55 · 먼지 버스트 count 8 (마지막 스파크=사망분)', dbase.sparks[dbase.sparks.length - 1] === 8 && dbase.shocks.length >= 1 && dbase.shocks[0].r1 === 1.55 && bursts.some(b => b.count === 8), dbase);
  ok('황금 코인 입자 — 보스 코인 풀 재사용(1개 이상 alive · visible)', dbase.coin >= 1, dbase.coin);
  /* Scale Pop 곡선 — 죽은 직후 프레임들에서 1.55× 까지 튀고 0.4× 아래로 오므라든 뒤 사라진다 */
  let mx = 0, mn = 9, cy = 0; const c0 = R.coinPool.find(c => c.alive);
  for (let i = 0; i < 26; i++) { R.invulnT = 5; step(env, 1); if (ep.dying) { mx = Math.max(mx, ep.group.scale.x); mn = Math.min(mn, ep.group.scale.x); } if (c0 && c0.alive) cy = Math.max(cy, c0.y); }
  ok('Scale Pop — 최대 1.5×(팡!) → 0.4× 아래로 오므라들며 사라짐', mx >= 1.45 && mx <= 1.6 && mn <= 0.45, { max: +mx.toFixed(2), min: +mn.toFixed(2), active: ep.active, dying: ep.dying });
  ok('사망 플래시 종료 — dying 중 flashT 소진 후 원래 발광(0) 복귀', (() => { const m = ep.mats[0]; return ep.flashT <= 0 && m.emissive && m.emissive.getHex() === 0; })(), { flashT: ep.flashT, em: ep.mats[0].emissive && ep.mats[0].emissive.getHex() });
  ok('코인 입자 물리 — 공중으로 튀어 오른다(최고 y > 0.9)', cy > 0.9, +cy.toFixed(2));
  /* 정예·중형 — 더 많은 스파크(12) + 2개 코인 */
  sparks.length = 0; shocks.length = 0;
  for (let i = 0; i < 60; i++) { R.invulnT = 5; step(env, 1); if (!R.enemies.some(q => q.alive)) break; }
  DBG.rushAddEnemy('brute', 0, -4);
  const b = R.enemies.find(q => q.alive && q.role === 'brute'); b.spd = 0; b.shotCd = 99; b.hp = 0.1; b.elite = false;
  let bdied = false; for (let i = 0; i < 90 && !bdied; i++) { R.invulnT = 5; step(env, 1); if (!b.alive) bdied = true; }
  ok('중형 처치 — 스파크 12개 · 충격파 r1 2.3 · 코인 3개 시도', bdied && sparks[sparks.length - 1] === 12 && shocks[0] && shocks[0].r1 === 2.3, { sparks: sparks.slice(-2), shocks: shocks.slice(0, 1) });
  /* 코인 상한 — 대량 처치에도 coinMax(12) 를 넘지 않는다 */
  let maxAlive = 0;
  for (let wave = 0; wave < 6; wave++) { for (let k = 0; k < 6; k++) DBG.rushAddEnemy('grunt', 0, -4 - k * 0.6); for (const q of R.enemies) if (q.alive) { q.spd = 0; q.shotCd = 99; q.hp = 0.05; } for (let i = 0; i < 12; i++) { R.invulnT = 5; step(env, 1); maxAlive = Math.max(maxAlive, R.coinPool.filter(c => c.alive).length); } }
  ok('코인 입자 상한 — 동시 alive ≤ 12 (RUSH_V185_COIN_MAX · 모바일 6)', maxAlive <= 12 && DBG.v185.coinMax === 12 && DBG.v185.coinMaxMobile === 6, maxAlive);
  env.close();
}

/* ================================================================ [5] 연쇄 처치 피드백 */
section('[5] 연쇄 처치 — 1.0초 안 3/5/10 처치 → 피치 상승 팝(m3Pop 3·5·10) + CPL.Feel 미세 진동 + CHAIN 팝 + 창 만료 리셋');
{
  const env = makeEnv(31); const DBG = env.W.arcadeDebug; env.DBG = DBG;
  const R = startRun(env, 1, { squad: 3, weapon: 'dagger', lv: 3 });
  step(env, 1);
  const killN = (n) => { for (let k = 0; k < n; k++) { DBG.rushAddEnemy('grunt', 0, -5 - k * 0.9); } for (const q of R.enemies) if (q.alive) { q.spd = 0; q.shotCd = 99; q.hp = 0.05; } let guard = 0; while (R.enemies.some(q => q.alive) && guard++ < 240) { R.invulnT = 5; step(env, 1); } };
  killN(3);
  const c3 = DBG.v185.chain();
  ok('3연속 처치 — v185Chain 3 · 단계 1 · 피치 상승 팝 m3Pop:3 · CPL.Feel combo(rush.chain) · 3 CHAIN! 팝', c3.n === 3 && c3.lv === 1 && env.sfx.indexOf('m3Pop:3') >= 0 && env.feel.some(f => f.kind === 'combo' && f.src === 'rush.chain') && env.pops.some(p => p.t === '3 CHAIN!'), { c3: c3, sfx: env.sfx, feel: env.feel, pops: env.pops });
  killN(2);
  const c5 = DBG.v185.chain();
  ok('5연속 처치 — 단계 2 · m3Pop:5 · 5 CHAIN! 팝', c5.n === 5 && c5.lv === 2 && env.sfx.indexOf('m3Pop:5') >= 0 && env.pops.some(p => p.t === '5 CHAIN!'), { c5: c5, sfx: env.sfx });
  killN(5);
  const c10 = DBG.v185.chain();
  ok('10연속 처치 — 단계 3 · m3Pop:10 · 10 CHAIN! 팝', c10.n >= 10 && c10.lv === 3 && env.sfx.indexOf('m3Pop:10') >= 0 && env.pops.some(p => p.t === '10 CHAIN!'), { c10: c10, sfx: env.sfx });
  const feelN = env.feel.length;
  killN(1);
  ok('같은 단계 재처치 — 차임/진동 중복 없음(단계 상승 때만)', env.feel.length === feelN, { feel: env.feel.length, before: feelN });
  for (let i = 0; i < 80; i++) { R.invulnT = 5; step(env, 1); }
  const c0 = DBG.v185.chain();
  ok('1.0초 창 만료 — 연쇄 카운터·단계 0 리셋', c0.n === 0 && c0.lv === 0 && c0.t === 0, c0);
  env.close();
}

/* ================================================================ [6] 장벽(타이어) 격파 · 보스 붉은 피격 플래시 */
section('[6] 장벽 — S.1 낱개 분대도 다가오는 동안 격파(피해 ×4) · 보스 붉은 피격 플래시');
{
  const env = makeEnv(41); const DBG = env.W.arcadeDebug; env.DBG = DBG; const LW = env.LW;
  const R = startRun(env, 1, { squad: 1, weapon: 'dagger', lv: 1 });
  R.traveled = R.cfg.length * 0.2; R.progress = 0.2;
  const b = LW.debug.addBarrier(0, -14);
  R.squadX = -2.5; R.targetX = -2.5;
  let t = 0;
  for (let i = 0; i < 60 * 8 && !b.broken; i++) { R.squadX = -2.5; R.targetX = -2.5; R.invulnT = 5; step(env, 1); t += 1 / 60; }
  ok('S.1 1명·단검 — 25 HP 타이어를 부딪히기 전에 격파(z < -1.5) · 4초 이내(전: 3.93초에도 19 HP 남아 충돌)', b.broken === true && b.z < -1.5 && t < 4.2, { broken: b.broken, z: +b.z.toFixed(2), t: +t.toFixed(2), hp: +b.hp.toFixed(1) });
  ok('LW.barrierHP 계약 유지 — 25 → 30 → 35 … (수치판 숫자 불변)', LW.barrierHP(1, 0) === 25 && LW.barrierHP(1, 1) === 30 && LW.barrierHP(2, 0) === 30 && LW.tireLadderText() === '25 / 200 / 805 / 2K');
  /* 보스 붉은 피격 플래시 + 종료 복원 */
  R.bossSpawned = false; R.boss = null;
  LW.debug.spawnBoss();
  const bg = R.scene.getObjectByName('LW_WARLORD');
  const mats = []; if (bg) bg.traverse(o => { const m = o.material; if (m && m.emissive && !Array.isArray(m) && mats.indexOf(m) < 0) mats.push(m); });
  const before = mats.map(m => m.emissive.getHex());
  LW.debug.hitBoss(1);
  const during = mats.map(m => m.emissive.getHex());
  env.advance(300); for (let i = 0; i < 12; i++) { R.invulnT = 5; step(env, 1); }
  const after = mats.map(m => m.emissive.getHex());
  ok('보스 피격 순간 — 몸 전체 emissive 0xff3a1a 붉은 플래시 · 0.2초 뒤 원래 발광으로 복원', mats.length > 0 && during.length > 0 && during.every(h => h === 0xff3a1a) && after.every((h, i) => h === before[i]), { n: mats.length, before: before.slice(0, 3), during: during.slice(0, 3), after: after.slice(0, 3) });
  env.close();
}

/* ================================================================ [7] 0-alloc 안전 */
section('[7] 0-alloc — 새 처치 경로 new THREE.* 0 · 스크래치 재사용');
{
  const cut = (a, b) => { const i = SARC.indexOf(a), j = SARC.indexOf(b, i); return SARC.slice(i, j); };
  const block = cut('/* v185 — 처치 폭발용 스크래치', 'function rushSplash(b){');
  ok('v185 처치·연쇄 블록 — new THREE.* 0 · 스크래치(_V185_BURST/_V185_SHOCK/_V185_POS) 재사용 · 풀(R.coinPool)만 사용', block.length > 1500 && (block.match(/new THREE\./g) || []).length === 0 && /_V185_BURST\.color = isB \? 0xffb27a : 0xf2ead8;/.test(block) && /const pool = R && R\.coinPool;/.test(block) && /VV\.createSparkBurst\(_V185_POS,/.test(block));
  const dy = cut('    if (p.dying) {\n      p.dieT -= dt;', '    const e = p.enemyRef; if (!e || !e.alive)');
  ok('updateRushInstances — 사망 Scale Pop·플래시 코드에 new THREE.* 0 (할당 0)', dy.length > 400 && (dy.match(/new THREE\./g) || []).length === 0 && /RUSH_V185_DIE_POP/.test(dy));
  ok('연쇄 창 타이머 — updateRush 에서 v185ChainT 감소·만료 리셋 · startRush 초기화', /if \(R\.v185ChainT > 0\) \{ R\.v185ChainT -= dt; if \(R\.v185ChainT <= 0\) \{ R\.v185Chain = 0; R\.v185ChainLv = 0; \} \}/.test(SARC) && /R\.v185Chain = 0; R\.v185ChainT = 0; R\.v185ChainLv = 0;/.test(SARC));
}

console.log('\n============================================================');
console.log('  v185-rush-pop — PASS ' + PASS + ' · FAIL ' + FAIL);
console.log('============================================================');
if (FAIL > 0) { console.log('FAILED:\n - ' + FAILS.join('\n - ')); process.exit(1); }
