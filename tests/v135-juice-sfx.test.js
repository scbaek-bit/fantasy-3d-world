/* v135 병렬 5 — 펫 러시 3D 성검·줄기 스케일·분대 크기·피격 긴장감 + 매치-3 폭발/비행 연출 + 사운드 펀치 검증
   실행: node tests/v135-juice-sfx.test.js   (Node + jsdom + lib/three.min.js + @napi-rs/canvas · 브라우저/Chromium 미사용)
   검증:
   A. node --check (petland-arcade.js · petland-match3.js · audio.js)
   B. 펫 러시 — 3D 검 발사체(crescent 지오메트리), 줄기 7→12 상한+스테이지 보너스+간격 압축, 분대 크기 −18%·대형 확대,
      피격 피해 13%·무적 0.5초(실제 적 침투로 분대 14→12), 분대 비례 적 체력
   C. 매치-3 — V135 CSS 주입(스프링클·비행·콤보 강화), fxCandyPop 다중 파티클·충격파 링 2겹,
      미션 타깃 포물선 비행 → 목표 칩 '톡!' 반응, 특수 발동 히트스톱·콤보 스티커 체인 강화
   D. 오디오 — 2단 컴프레서/리미터, 펜타토닉 피치 계단, hit(crit)/thud/boom/overdrive/m3Pop/m3Combo/m3Special/gateMul 레이어 생성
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
const ARC = path.join(ROOT, 'js/petland-arcade.js');
const UI = path.join(ROOT, 'js/petland-arcade-ui.js');
const M3 = path.join(ROOT, 'js/petland-match3.js');
const AUD = path.join(ROOT, 'js/audio.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(cond, name, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ================================================================ [A] node --check */
console.log('=== [A] node --check (petland-arcade.js · petland-match3.js · audio.js) ===');
try {
  for (const f of [ARC, M3, AUD, UI]) execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  ok(true, 'node --check 4파일 문법 통과');
} catch (e) { ok(false, 'node --check 4파일 문법 통과', String(e.stderr || e)); }

/* ================================================================ 러시 환경 로더 */
function makeRushEnv(seed) {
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
  return { win, doc: win.document, D, W, THREE, advance(ms) { _vnow += ms; } };
}

/* ================================================================ [B] 펫 러시 */
console.log('\n=== [B] 펫 러시 — 3D 성검 발사체 · 줄기 12 · 분대 크기/대형 · 피격 13% 긴장감 ===');
{
  const env = makeRushEnv(101); const { W } = env; const DBG = W.arcadeDebug;
  const v = DBG.v135;
  ok(!!v && typeof v.volleySpec === 'function' && typeof v.sword === 'function', 'arcadeDebug.v135 훅 노출', Object.keys(v).length);
  ok(v.visScale === 0.51 && v.leaderScale === 1.11, '분대 크기 −18% (쫄병 0.62→0.51 · 리더 1.35→1.11)', { vis: v.visScale, leader: v.leaderScale });
  const oldVis = 0.62, oldLeader = 1.35;
  ok(Math.abs(v.visScale / oldVis - 0.82) < 0.02 && Math.abs(v.leaderScale / oldLeader - 0.82) < 0.02, '축소율 ≈ 18%', { foll: (v.visScale / oldVis).toFixed(3), lead: (v.leaderScale / oldLeader).toFixed(3) });
  ok(v.vGapX === 1.16 && v.vGapX > 1.02 && v.vGapZ > 0.62 && v.vZ0 > 1.30, '대형 폭 확대 (좌우 1.02→1.16 · 앞뒤 0.62→0.68 · 시작 간격 1.30→1.38)', { gx: v.vGapX, gz: v.vGapZ, z0: v.vZ0 });
  const form = DBG.v111.formation(28); let maxOx = 0; for (const o of form) maxOx = Math.max(maxOx, Math.abs(o.ox));
  ok(maxOx > 4.0 && maxOx <= 4.62, '28명 편성 좌우 반폭 확대(새 대형 ' + maxOx.toFixed(2) + 'm > 4.0 · 다리 안 ≤4.62)', +maxOx.toFixed(2));
  let minZ = 0; for (const o of form) minZ = Math.min(minZ, o.z);
  ok(minZ > -4.2, '마지막 열도 화면 안(z ' + minZ.toFixed(2) + ' > -4.2)', +minZ.toFixed(2));
  ok(v.maxStreams === 12 && v.stageStreamStep === 2 && v.stageStreamCap === 3, '줄기 상한 7→12 · 스테이지 2마다 +1(최대 +3)', { max: v.maxStreams, step: v.stageStreamStep, cap: v.stageStreamCap });
  ok(v.hitUnitPct === 0.13 && v.invulnT === 0.5, '피격 1단위 9%→13% · 무적 0.6→0.5초', { pct: v.hitUnitPct, inv: v.invulnT });
  ok(v.hurtPct(1, 14) === 2 && v.hurtPct(1, 30) === 4 && v.hurtPct(2, 14) === 4 && v.hurtPct(1, 1) === 1, '실제 피해 인원: 분대 14 랩터 −2(14%) · 30 −4 · 마력탄 −4 · 최소 −1', [v.hurtPct(1, 14), v.hurtPct(1, 30), v.hurtPct(2, 14), v.hurtPct(1, 1)]);

  /* 줄기 스펙 */
  const spec = (n, stage, od) => v.volleySpec({ squadN: n, stage: stage || 1, lv: 1, wLv: 0, odT: od ? 3 : 0 }, null, true);
  ok(spec(1).streams === 1 && spec(1).streams === 1 && spec(7).streams === 7 && spec(12).streams === 12, '분대 1:1 줄기 (1→1 · 7→7 · 12→12)', [spec(1).streams, spec(7).streams, spec(12).streams]);
  ok(spec(14).streams === 12 && spec(14).extra === 2 && spec(14).extraDmg > 1, '분대 14 → 12줄 상한 + 잉여 2명 화력 배율', { s: spec(14).streams, ex: spec(14).extra });
  ok(spec(5, 3).streams === 6 && spec(5, 5).streams === 7 && spec(5, 10).streams === 8 && spec(5, 30).streams === 8, '스테이지 보너스: S.3 5→6줄 · S.5 7줄 · S.10 8줄(최대 +3)', [spec(5, 3).streams, spec(5, 5).streams, spec(5, 10).streams, spec(5, 30).streams]);
  ok(spec(8, 1, true).streams === 10 && spec(14, 1, true).streams === 12, 'OVERDRIVE +2줄 (8→10 · 14→12 상한)', [spec(8, 1, true).streams, spec(14, 1, true).streams]);
  ok(spec(8, 10).fireCd < spec(8, 1).fireCd && spec(8, 10).stageRate > 1.15 && spec(8, 10).fireCd >= 0.04, '스테이지 오를수록 연사 간격 짧아짐(하한 0.04 유지)', { s1: +spec(8, 1).fireCd.toFixed(3), s10: +spec(8, 10).fireCd.toFixed(3) });
  ok(v.streamGapX(12) === 0.8 && v.streamGapX(7) === 0.98 && v.streamGapX(1) === 0.98, '줄기 간격 압축: 12줄 0.80m(총 폭 8.8m) · 7줄 이하 0.98m 유지', [v.streamGapX(12), v.streamGapX(7)]);

  /* 실전: 3D 성검 + 12줄 발사 */
  W.arcadeStart('rush', 1, {}); DBG.rushGod(true);
  const R = W.arcade.rush;
  const sw = v.sword();
  ok(!!sw && sw.verts > 80 && sw.size[2] > 1.6 && sw.size[0] > 0.4, '관통 성검(crescent) = 입체 3D 검 메시(검신+가드+그립+폼멜 병합)', sw);
  ok(sw && sw.lambert === true && sw.tail === true, '3D 검 Lambert 조명(회전하며 입체 음영) + 발광 트레일', { lambert: sw && sw.lambert, tail: sw && sw.tail });
  ok(sw && Math.abs(sw.zMin) > 0.9 && sw.zMax > 0.5, '검 끝 -Z 전방 · 손잡이 +Z 후방 정렬(원점 기준)', sw && { zMin: sw.zMin, zMax: sw.zMax });
  DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies();
  DBG.rushSetSquad(14); DBG.rushSetWeapon('flame'); /* v143: 관통 성검(holy) → 3D 무기 진화 4단계의 화염 대검(flamecrescent) */
  R.fireCd = 0; R.odT = 0; R.rushRateT = 0;
  for (const b of R.bullets) b.alive = false;
  DBG.rushStep(1, 0.016, 0);
  const alive = R.bullets.filter(b => b.alive);
  const cres = alive.filter(b => b.kind === 'flamecrescent');
  ok(R.bulletStreams === 12 && alive.length === 12 && cres.length === 12, '분대 14: 12줄 일제사격 → 실제 flamecrescent(3D 대검) 탄 12발', { streams: R.bulletStreams, alive: alive.length, crescent: cres.length });
  let minOx = 1e9, maxOx2 = -1e9; for (const b of alive) { if (b.ox < minOx) minOx = b.ox; if (b.ox > maxOx2) maxOx2 = b.ox; }
  ok(maxOx2 - minOx <= 8.85 && maxOx2 - minOx >= 8.5, '12줄 좌우 폭 8.8m 이내(다리 ±4.62 안)', +(maxOx2 - minOx).toFixed(2));
  ok(R.bulletCap === 200, '탄환 풀 160 → 200 (12줄 고속 연사 대비)', R.bulletCap);
  ok(R._squadDrawn === Math.min(28, R.squadN - 1), '분대 14 → 쫄병 13명 표시(리더 별도·상한 28)', R._squadDrawn);
  DBG.rushSetSquad(140); DBG.rushStep(1, 0.016, 0);
  ok(R._squadDrawn === 28 && R._squadElite > 0, '분대 140 → 화면 표시 28명 캡 + 정예 오라', { drawn: R._squadDrawn, elite: R._squadElite });

  /* 스테이지 보너스 실전: S.5 분대 8 → 10줄 */
  W.arcadeStart('rush', 5, {}); DBG.rushGod(true);
  const R5 = W.arcade.rush;
  DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies();
  DBG.rushSetSquad(8); R5.fireCd = 0; R5.odT = 0; R5.rushRateT = 0;
  for (const b of R5.bullets) b.alive = false;
  DBG.rushStep(1, 0.016, 0);
  ok(R5.bulletStreams === 10 && R5.bullets.filter(b => b.alive).length === 10, 'S.5 분대 8 → 8+보너스2 = 10줄 발사', { streams: R5.bulletStreams, alive: R5.bullets.filter(b => b.alive).length });

  /* 분대 비례 적 체력 */
  W.arcadeStart('rush', 10, {}); DBG.rushGod(true);
  DBG.rushClearEnemies(); DBG.rushSetSquad(1);
  const e1 = DBG.rushAddEnemy('grunt', 0, -18);
  DBG.rushSetSquad(50);
  const e2 = DBG.rushAddEnemy('grunt', 1.5, -18);
  ok(!!e1 && !!e2 && e2.maxHp > e1.maxHp, '분대 수 비례 적 체력 상승(1명 → 50명)', { hp1: e1 && e1.maxHp, hp50: e2 && e2.maxHp });

  /* 실제 적 침투 피해: 분대 14 → 12 (−2) + 무적 0.5초 */
  W.arcadeStart('rush', 1, {}); DBG.rushGod(true);
  const R2 = W.arcade.rush;
  DBG.rushClearGates(); DBG.rushClearHazards(); DBG.rushClearEnemies(); DBG.rushSetSquad(14); R2.invulnT = 0; R2.gateGuardT = 0; R2.fireCd = 99;
  for (const b of R2.bullets) b.alive = false;
  DBG.rushAddEnemy('grunt', 0, -0.25);
  DBG.rushStep(1, 0.016, 0);
  ok(R2.squadN === 12, '랩터 침투: 분대 14 → 12 (13% 비율 피해)', R2.squadN);
  ok(R2.invulnT > 0.4 && R2.invulnT <= 0.5 && R2.redFlash > 0, '피격 무적 0.5초 + 붉은 비네트', { inv: +R2.invulnT.toFixed(2), red: +R2.redFlash.toFixed(2) });
  ok(/랩터/.test(R2.overCause || ''), '피격 원인 문구(적 접촉! 랩터 침투)', R2.overCause);
}

/* ================================================================ [C] 매치-3 */
console.log('\n=== [C] 매치-3 — 다중 컬러 캔디 폭발 · 스프링클 · 링 2겹 · 미션 타깃 비행 · 히트스톱 · 콤보 강화 ===');
const M3_HTML = `<!doctype html><html><head></head><body>
<div id="arcadePlay" data-game="match3" class="v59 show">
  <div id="v59Hud" class="v59-hud on" data-game="match3">
    <i class="v59-bar"><b id="v59BarFill"></b></i>
    <span class="v59-lv" id="v59Lv">S.1</span>
    <div class="v59-chips" id="v59Chips"><span class="v59-chip"><em>점수</em><b>6060</b></span><span class="v59-chip"><em>피버</em><b>×2</b></span></div>
    <div class="v59-center"><b id="v59Big">이동 24</b><span id="v59Sub">STAGE 1</span></div>
    <button class="v59-back" id="v59Back"></button>
    <div class="v59-slots" id="v59Slots"></div>
  </div>
  <div id="match3Hud" class="arc-hud on">
    <div class="m3-top glass"><button id="m3Exit">←</button><span id="m3Stage">STAGE 1</span><span id="m3Moves">이동 24</span></div>
    <div id="v101M3Row"><div class="m3-goalrow" id="m3Goals"></div><div class="m3-scorebar glass"><b id="m3Score">0</b><span>점</span><span id="m3Combo"></span></div></div>
    <div class="m3-wrap"><div id="m3Board" class="m3-board"></div><div id="m3Float" class="m3-float"></div></div>
    <div id="m3FeverBar" class="m3-fever glass"><span>FEVER</span><div class="m3-fevertrack"><i id="m3FeverFill"></i></div><em id="m3FeverTxt"></em></div>
    <div id="m3Hint" class="m3-hint glass">같은 간식 3개 이상!</div>
  </div>
</div></body></html>`;
function setupM3(opts) {
  opts = opts || {};
  const dom = new JSDOM(M3_HTML, { pretendToBeVisual: true, runScripts: 'outside-only', url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
  const win = dom.window, doc = win.document;
  const W = { arcade: {} };
  const D = { W, UI: {}, V96: {}, game: { settings: { vibration: false }, coins: 0, arcade: { games: {} } }, arcadeResult: (id, res) => res, save() {} };
  win.CPL = D;
  win.requestAnimationFrame = (fn) => setTimeout(fn, 0);
  if (opts.seed != null) win.Math.random = mulberry32(opts.seed);
  if (opts.fast) { win.setTimeout = (fn) => { queueMicrotask(fn); return 1; }; win.clearTimeout = () => {}; }
  win.eval(fs.readFileSync(path.join(ROOT, 'js/petland-data.js'), 'utf8'));
  win.eval(fs.readFileSync(M3, 'utf8'));
  return { dom, win, doc, D, W, debug: W.match3Debug };
}
function stubBoard(h) {
  const doc = h.doc, board = doc.getElementById('m3Board'), wrap = doc.querySelector('.m3-wrap');
  board.getBoundingClientRect = () => ({ left: 10, top: 120, right: 370, bottom: 480, width: 360, height: 360 });
  wrap.getBoundingClientRect = () => ({ left: 0, top: 0, right: 380, bottom: 500, width: 380, height: 500 });
  const cells = h.W.arcade.m3.cells || [];
  for (let i = 0; i < cells.length; i++) { const c = cells[i]; if (!c) continue; c.getBoundingClientRect = () => ({ left: 10 + (i % 8) * 45, top: 120 + ((i / 8) | 0) * 45, width: 44, height: 44, right: 54 + (i % 8) * 45, bottom: 164 + ((i / 8) | 0) * 45 }); }
  const gels = doc.querySelectorAll('.m3-goal'); for (const g of gels) g.getBoundingClientRect = () => ({ left: 40, top: 70, width: 62, height: 28, right: 102, bottom: 98 });
}
(async () => {
  /* C1. V135 CSS 주입·내용 */
  {
    const h = setupM3({ seed: 301 });
    h.W.startMatch3(1);
    const css = h.debug.css135 || '';
    ok(!!h.doc.getElementById('v135Match3Style'), 'V135 매치-3 스타일 주입(v135Match3Style)', !!h.doc.getElementById('v135Match3Style'));
    ok(/\.m3-sprinkle\s*\{/.test(css) && /@keyframes m3SprinkleFlyV135/.test(css) && /m3-goal-fly/.test(css) && /@keyframes m3GoalHitV135/.test(css) && /m3ComboAuraV135/.test(css), 'CSS: 스프링클·미션 비행·목표 톡·콤보 아우라 키프레임');
    ok(/data-chain="6"/.test(css) && /\.m3-confetti/.test(h.debug.css151 || ''), 'CSS: 콤보 체인 6 강조 · (v151) 설탕 컨페티 CSS');
    ok(!/#000000|#18181b|#181c28|#8b5cf6|#c026d3/.test(css), 'CSS 금지 색(검정·네온보라) 0');
  }
  /* C2. 캔디 폭발 파티클 + 링 2겹 + 스프링클 */
  {
    const h = setupM3({ seed: 302 });
    h.W.startMatch3(1); stubBoard(h);
    h.debug.fxCandyPop(19, '#ff6f91', { power: 1.1 });
    const doc = h.doc;
    ok(doc.querySelectorAll('.m3-p').length > 0, '캔디 가루(.m3-p) 생성', doc.querySelectorAll('.m3-p').length);
    const spr = doc.querySelectorAll('.m3-sprinkle');
    ok(spr.length > 0, '다중 컬러 스프링클(.m3-sprinkle) 생성', spr.length);
    let multicol = new Set(); for (const s of spr) multicol.add(s.style.getPropertyValue('--sc'));
    ok(multicol.size >= 2 && spr[0].style.getPropertyValue('--dx') !== '' && spr[0].style.getPropertyValue('--rot') !== '', '스프링클 색상 2종+ · 회전/포물선 변수(--dx·--rot)', [...multicol]);
    ok(doc.querySelectorAll('.m3-star').length > 0, '별 파티클(.m3-star) 생성');
    ok(doc.querySelectorAll('.m3-core').length >= 1 && doc.querySelectorAll('.m3-xflare').length >= 1 && doc.querySelectorAll('.m3-confetti').length > 0 && doc.querySelectorAll('.m3-diamond').length > 0, 'v151 캔디 폭발: 섬광 코어·십자 빛살·설탕 컨페티·다이아 생성', { core: doc.querySelectorAll('.m3-core').length, xf: doc.querySelectorAll('.m3-xflare').length, conf: doc.querySelectorAll('.m3-confetti').length });
    ok(doc.querySelectorAll('.m3-shock').length === 0, '평면 라인원(.m3-shock) 0개', doc.querySelectorAll('.m3-shock').length);
    /* 가벼운 power(<0.7) 는 부하 제한 모드 */
    const before = doc.querySelectorAll('.m3-star').length;
    h.debug.fxCandyPop(20, '#45c9ff', { power: 0.55 });
    ok(doc.querySelectorAll('.m3-star').length === before, '대량 매치 잔여 타일은 가벼운 파티클(power<0.7, 별 생략) — 프레임 부하 제한');
  }
  /* C3. 미션 타깃 포물선 비행 → 목표 칩 '톡!' */
  {
    const h = setupM3({ seed: 303 });
    h.W.startMatch3(1); stubBoard(h);
    const st = h.W.match3State(); const g0 = st.goals[0];
    const r = h.debug.fxGoalFly(19, g0.t, 0);
    const fly = h.doc.querySelector('img.m3-goal-fly');
    ok(r === 1 && !!fly && fly.parentNode === h.doc.body, '미션 타깃 비행체 img.m3-goal-fly 를 body 에 띄움', r);
    ok(!!fly && new RegExp('m3-candy-' + (g0.t % 6 + 1) + '\\.png').test(fly.src), '비행체 이미지 = 그 간식 PNG(도넛/컵케이크)', fly && fly.src);
    ok(!!fly && fly.style.position !== 'absolute' && parseFloat(fly.style.width) >= 20, '비행체 크기·fixed 배치', fly && fly.style.width);
    let hitSeen = false; const t0 = Date.now();
    while (Date.now() - t0 < 900) {
      const gel = h.doc.querySelector('.m3-goal[data-gi="0"]');
      if (gel && gel.classList.contains('goal-hit')) { hitSeen = true; break; }
      await new Promise(r2 => setTimeout(r2, 40));
    }
    ok(hitSeen, '착지 후 목표 카운터 .goal-hit 톡! 반응(≥1회)', hitSeen);
    ok(!h.doc.querySelector('img.m3-goal-fly'), '착지 후 비행체 제거(잔상 0)');
  }
  /* C4. 실제 resolve 통합 — 목표 비행 카운트·캔디 팝 카운트·히트스톱(fast) */
  {
    const h = setupM3({ seed: 304, fast: true });
    h.W.startMatch3(1); stubBoard(h);
    const d = h.debug; d.setSlow(0);
    const st = h.W.match3State(); const t0g = st.goals[0].t;
    /* 목표 간식 3개 + 히트스톱용 특수 타일 */
    const g = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) g.push({ t: (r + c + 2) % 6, sp: 0 });
    g[19] = { t: t0g, sp: 'row' }; d.setGrid(g);
    await d.resolve(new Set([19]));
    const s2 = h.W.match3State();
    ok(s2.hitstops >= 1, '특수 타일 발동 시 짧은 히트스톱 1회', s2.hitstops);
    ok(d.goalFlies() >= 1, '미션 타깃이 지워지면 상단 목표로 비행(fxGoalFly) 실행', d.goalFlies());
    ok((h.W.arcade.m3.candyPopCount || 0) > 0, '캔디 팝 파티클 티어 실행', h.W.arcade.m3.candyPopCount);
  }
  /* C5. 콤보 스티커 체인 강화 + 특수 발동 강화 DOM */
  {
    const h = setupM3({ seed: 305 });
    h.W.startMatch3(1); stubBoard(h); const d = h.debug; d.setSlow(0);
    const e4 = d.comboPop(4); const e6 = d.comboPop(6);
    ok(!!e4 && e4.getAttribute('data-chain') === '4', '콤보 스티커 data-chain="4"', e4 && e4.getAttribute('data-chain'));
    ok(!!e6 && e6.getAttribute('data-chain') === '6' && /COMBO <.>×/.test(e6.innerHTML), '콤보 스티커 data-chain="6" + COMBO ×6', e6 && e6.innerHTML.slice(0, 60));
    d.comboPopClear();
    /* 폭탄 특수 발동 → V135 강화 DOM(스프링클·ring2·섬광) */
    const g = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) g.push({ t: (r + c) % 6, sp: 0 });
    g[27] = { t: 1, sp: 'bomb' }; d.setGrid(g);
    const p = d.resolve(new Set([27]));
    await new Promise(r2 => setTimeout(r2, 30));
    ok(h.doc.querySelectorAll('.m3-sprinkle').length > 0 && h.doc.querySelectorAll('.m3-confetti').length > 0 && h.doc.querySelectorAll('.m3-xflare').length > 0 && h.doc.querySelectorAll('.m3-shock').length === 0, '폭탄 발동 중 스프링클 + 컨페티 + 십자 빛살 등장 (라인원 0)');
    ok(!!h.doc.querySelector('.m3-flash'), '폭탄 발동 컬러 섬광(.m3-flash) 등장');
    await p;
  }

  /* ================================================================ [D] 오디오 */
  console.log('\n=== [D] 오디오 — 2단 리미터 · 펜타토닉 콤보 · 저음 펀치/중역 어택/고역 스파클 레이어 ===');
  {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://scbaek-bit.github.io/fantasy-3d-world/', runScripts: 'outside-only', pretendToBeVisual: true });
    const win = dom.window;
    const stats = { osc: 0, noise: 0, compNodes: [], freqs: [], ac: null };
    const param = (init) => ({ value: init, setValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; }, cancelScheduledValues() {}, setTargetAtTime() {} });
    class MockAC {
      constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 48000; this.destination = {}; stats.ac = this; }
      resume() { this.state = 'running'; return Promise.resolve(); }
      suspend() { this.state = 'suspended'; return Promise.resolve(); }
      createGain() { return { gain: param(1), connect() {}, disconnect() {} }; }
      createDynamicsCompressor() { const n = { threshold: param(-24), knee: param(30), ratio: param(12), attack: param(0.003), release: param(0.25), connect() {}, disconnect() {} }; stats.compNodes.push(n); return n; }
      createBiquadFilter() { return { type: 'lowpass', frequency: param(350), Q: param(1), connect() {}, disconnect() {} }; }
      createOscillator() { stats.osc++; const o = { type: 'sine', frequency: param(440), connect() {}, disconnect() {}, start() {}, stop() {} }; const orig = o.frequency.setValueAtTime.bind(o.frequency); o.frequency.setValueAtTime = (v, t) => { stats.freqs.push(v); orig(v, t); }; return o; }
      createBufferSource() { stats.noise++; return { buffer: null, loop: false, playbackRate: param(1), connect() {}, disconnect() {}, start() {}, stop() {} }; }
      createBuffer(ch, len) { const arr = new Float32Array(len); return { duration: 1, getChannelData() { return arr; } }; }
      createConvolver() { return { buffer: null, connect() {}, disconnect() {} }; }
      decodeAudioData() { return Promise.resolve({}); }
    }
    win.AudioContext = MockAC;
    win.fetch = () => Promise.reject(new Error('offline'));
    win.eval(fs.readFileSync(AUD, 'utf8'));
    const GA = win.GameAudio;
    ok(!!GA && typeof GA.m3Pop === 'function' && typeof GA.v135 === 'object', 'GameAudio v135 API 노출');
    GA.setMuted(false); GA.setVolumes({ bgm: 0.5, sfx: 0.9, voice: 0.9 });
    GA.unlock();
    ok(stats.ac && stats.ac.state === 'running', '목 AudioContext running', stats.ac && stats.ac.state);
    /* 2단 컴프레서 + 리미터 */
    const comp0 = stats.compNodes[0], lim = stats.compNodes[1];
    ok(stats.compNodes.length === 2 && !!comp0 && !!lim, '마스터 2단 다이내믹 처리(컴프레서 + 리미터)', stats.compNodes.length);
    ok(comp0.threshold.value === -14 && comp0.ratio.value === 8 && lim.threshold.value === -3 && lim.ratio.value === 20, '컴프 -14dB·8:1 → 리미터 -3dB·20:1 (찢어짐 방지)', { c: [comp0.threshold.value, comp0.ratio.value], l: [lim.threshold.value, lim.ratio.value] });
    ok(GA.v135.limiterOn() === true && GA.v135.compSettings().threshold === -14 && GA.v135.limiterSettings().ratio === 20, 'v135 리미터 상태 조회', GA.v135.limiterSettings());
    ok(GA.v135.sfxCap >= 6, '동시 SFX 보이스 하드 캡 유지(고정 배열)', GA.v135.sfxCap);
    /* 펜타토닉 음계 */
    const penta = GA.v135.penta;
    ok(JSON.stringify(penta) === JSON.stringify([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26]), 'C 메이저 펜타토닉 2옥타브 음계', penta.join(','));
    let mono = true, prev = 0; for (let i = 0; i < 12; i++) { const f = GA.v135.pitch(i, 523.25); if (!(f > prev)) mono = false; prev = f; }
    ok(mono && Math.abs(GA.v135.pitch(0, 523.25) - 523.25) < 1e-6 && Math.abs(GA.v135.pitch(5, 523.25) - 1046.5) < 1e-6, 'combo 인덱스 ↑ → 펜타토닉 피치 단조 상승(0=523.25 · 5=1046.5)', +GA.v135.pitch(8, 523.25).toFixed(1));
    const run = (fn) => { stats.osc = 0; stats.noise = 0; stats.freqs = []; let ret; try { ret = fn(); } catch (e) { ret = 'ERR:' + e.message; } if (stats.ac) stats.ac.currentTime += 2; return { ret, osc: stats.osc, noise: stats.noise, maxF: Math.max.apply(null, stats.freqs.concat([0])), voices: stats.osc + stats.noise }; };
    /* 히트: 저음 펀치 + 중역 어택 + 샘플/노이즈 레이어 */
    const hitCrit = run(() => GA.hit(true, 2, 'boss', 5, 'sword_1handed'));
    ok(typeof hitCrit.ret !== 'string' && hitCrit.osc >= 4 && hitCrit.noise >= 4 && hitCrit.voices >= 8, '치명타 히트: 저음 펀치·중역 어택·고역 스파클까지 레이어 생성', hitCrit);
    const hitNorm = run(() => GA.hit(false, 0, 'flesh', 2, ''));
    ok(typeof hitNorm.ret !== 'string' && hitNorm.osc >= 2 && hitNorm.noise >= 2, '일반 히트도 저음+중역 레이어', hitNorm);
    const th = run(() => GA.thud());
    ok(th.osc >= 2 && th.noise >= 2 && th.voices >= 5, 'thud: 저음 펀치 + 저역 노이즈 + 크리스프', th);
    const bm = run(() => GA.boom());
    ok(bm.osc >= 2 && bm.noise >= 3 && bm.voices >= 6, '보스/폭탄 boom: 서브 펀치 + 3층 노이즈 + 중역', bm);
    const od = run(() => GA.overdrive());
    ok(od.ret === true && od.osc >= 5 && od.noise >= 2 && od.voices >= 6, 'overdrive 전용 사운드: 펀치 + 4음 펜타토닉 상승 + 스파클', od);
    const odFirst = GA.overdrive(); const odSecond = GA.overdrive();
    ok(odFirst === true && odSecond === false, 'overdrive 0.25초 겹침 방지 가드(연속 호출 2번째 무시)', [odFirst, odSecond]);
    if (stats.ac) stats.ac.currentTime += 2; /* 보이스 슬롯 비우기 */
    /* 매치 팝: 체인 오를수록 높은 음 */
    const p1 = run(() => GA.m3Pop(1, 0));
    const p5 = run(() => GA.m3Pop(5, 3));
    ok(p1.ret === true && p5.ret === true && p5.maxF > p1.maxF && p1.voices >= 4 && p5.voices >= 5, 'm3Pop: 체인↑ 펜타토닉 상승(chain5 > chain1) + 펀치·스파클 레이어', { f1: +p1.maxF.toFixed(1), f5: +p5.maxF.toFixed(1), v1: p1.voices, v5: p5.voices });
    const cs2 = run(() => GA.m3Combo(2));
    const cs6 = run(() => GA.m3Combo(6));
    ok(cs2.ret === true && cs6.ret === true && cs6.maxF > cs2.maxF && cs2.voices >= 5 && cs6.voices >= 6, 'm3Combo: 체인 2→6 펜타토닉 아르페지오 상승 + 펀치', { f2: +cs2.maxF.toFixed(1), f6: +cs6.maxF.toFixed(1), v2: cs2.voices, v6: cs6.voices });
    const sp = run(() => GA.m3Special('rainbow'));
    ok(typeof sp.ret !== 'string' && sp.osc >= 4 && sp.voices >= 6 && sp.noise >= 1, 'm3Special: 서브 펀치 + 상승 톤 + 하이 스파클(보이스 캡 안에서 가득)', sp);
    const gm = run(() => GA.gateMul(2));
    ok(gm.ret === true && gm.osc >= 3 && gm.noise >= 1, 'gateMul: 펀치 + 펜타토닉 코드 + 스파클', gm);
    const gc = run(() => GA.gemChime(7));
    ok(typeof gc.ret !== 'string' && gc.osc >= 2, 'gemChime: 펜타토닉 차임', gc);
    const jj = run(() => GA.jingleJackpot());
    ok(typeof jj.ret !== 'string' && jj.osc >= 2, 'jingleJackpot: 서브 톤 + 징글 + 스파클', jj);
    /* 모든 계층 호출이 예외 0 */
    const names = ['hit', 'thud', 'boom', 'overdrive', 'm3Pop', 'm3Special', 'm3Combo', 'gemChime', 'gateMul', 'jingleJackpot', 'm3Swap', 'm3Bad'];
    let noThrow = true; for (const nm of names) { if (typeof GA[nm] !== 'function') { noThrow = false; break; } }
    ok(noThrow, 'v135 업그레이드 SFX 메서드 전부 존재');
    try { dom.window.close(); } catch (e) {}
  }

  console.log('\nv135 juice·sfx 테스트 결과: PASS ' + PASS + ' / FAIL ' + FAIL);
  if (FAIL) { console.log('FAILS:'); FAILS.forEach(f => console.log(' - ' + f)); }
  process.exit(FAIL ? 1 : 0);
})().catch(e => { console.error(e && e.stack || e); process.exit(2); });
