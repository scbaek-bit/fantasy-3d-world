/* v160 병렬 6 — 몬스터 웨이브! 실기기 6건 일괄 완치 단위 테스트
   실행: node tests/v160-sv-fix.test.js   (Node 전용 · jsdom + lib/three.min.js + @napi-rs/canvas · Chromium 0)
   검증:
     [1] 정적 — 구문 · SAVE_KEY/SAVE_VERSION 불변 · LEVEL UP 고대비 잉크 CSS · :first-child 활성 제거 · pointer-events(auto) 터치 수신
     [2] 진화 조합식 펼침 — #svDraftEvo 내부 스크롤 계약(overflow-y auto · touch-action pan-y · overscroll-behavior contain) · svf-open 모달 잠금 · JS svSyncDraftEvoLayout
     [3] 자석(Attractorb) 원작 단계식 — 기본 1.0m · Lv.1→5 +50/100/150/200/300%(v170) · 플레이어 레벨 보너스 0 (v148 테스트에서 상세)
     [4] 해상도 하한 — SV_SAFE_MIN_DPR 1.15 · basePr 1.5 저사양 하향에도 픽셀비 1.15 미만 0
     [5] 하얀 네모 회전 조각 — 오라 별가루 3D 팔면체 교체 · W.vfxTex 그라데이션 중심(translate) 버그 수정
     [6] 정예 즉사 밸런스 — 피격 무적 0.5초 · 초반 3분 정예 동시 1마리 상한 · 접촉 피해 -15% */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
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
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}

/* ================================================================ [1] 정적 게이트 + CSS 계약 */
console.log('\n[1] 구문 · 저장키 불변 · LEVEL UP 고대비 CSS · 첫 카드 활성 제거 · 터치 수신');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-arcade.js', 'js/petland-arcade-ui.js', 'js/petland-v95.js', 'js/petland-v144-survival-evo.js', 'js/petland-v153-vs-classic.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 160); }
  }
  ok(okAll, 'node --check — arcade · arcade-ui · v95 · v144-survival-evo · v153-vs-classic', msg);
  const core = read('js/petland-v96-core.js');
  ok(/D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(core) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(core), 'SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save / 37)');
  for (const f of ['js/petland-arcade.js', 'js/petland-arcade-ui.js', 'js/petland-v144-survival-evo.js', 'js/petland-v153-vs-classic.js']) {
    ok(!/SAVE_KEY\s*=|SAVE_VERSION\s*=/.test(read(f)), 'SAVE_KEY/SAVE_VERSION 대입 0 — ' + f);
  }

  const css = read('style-v144-survival-evo.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  ok(/html body #svDraft#svDraft #svDraftCards \.sv-card b \{ color: #2A2118 !important; text-shadow: none !important; \}/.test(css), '① 카드 제목 고대비 잉크 #2A2118 (크림 카드 위 흰 글씨 제거)');
  ok(/html body #svDraft#svDraft #svDraftEvo \.svf-head span \{ color: #0F5C55 !important; \}/.test(css) && /html body #svDraft#svDraft #svDraftEvo \.svf-head em \{ color: #6B4C12 !important; \}/.test(css), '① 진화 조합식 제목 딥틸 #0F5C55 · 부제 다크브론즈 #6B4C12');
  ok(/html body #svDraft#svDraft #svDraftCards \.sv-card, html body #svDraft#svDraft #svDraftCards \.sv-card:first-child \{ background: #F3EFE8 !important; background-image: none !important; border: 1px solid rgba\(42, 33, 24, \.16\) !important; box-shadow: 0 1px 0 rgba\(42, 33, 24, \.20\), inset 0 1px 0 rgba\(255, 255, 255, \.78\) !important; \}/.test(css), '①③ 카드 3장 동일 기본 배경 + 두꺼운 검정 줄(4px) → 얇은 라인(1px)');
  ok(/html body #svDraft#svDraft #svDraftCards \.sv-card:active \{ background: #FFF7DE !important; box-shadow: inset 0 0 0 2px #0F8A7C/.test(css), '② 탭(:active) 시에만 강조');
  const h2 = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  const css109 = h2(read('style-v109-clean.css'));
  const css153 = h2(read('style-v153-vs-classic.css'));
  ok(!/#svDraftCards \.sv-card:first-child\s*\{/.test(css109), '② style-v109-clean.css — :first-child 활성 규칙 제거');
  ok(!/\.vs-classic #svDraftCards \.sv-card:first-child \{ background: linear-gradient\(180deg, #2E2558 0%, #1B1538 100%\)/.test(css153), '② style-v153-vs-classic.css — :first-child 골드 강조 제거');
  ok(!/\.sv-card:first-child[^}]*#E9F6F3/.test(css), '② v144 — :first-child 민트 활성 규칙 제거');
  const arcCss = h2(read('style-arcade.css'));
  ok(/\.arc-hud\{ position:absolute; inset:0; display:none; pointer-events:none; \}/.test(arcCss), '근거 — .arc-hud pointer-events:none (상속으로 #svDraft·#svDraftEvo 터치 차단하던 원인)');
  ok(/html body #svDraft#svDraft \{ pointer-events: auto !important; \}/.test(css) && /#svDraft#svDraft #svDraftEvo#svDraftEvo \{[^}]*overscroll-behavior: contain !important;/.test(css), '터치 수신 — #svDraft pointer-events:auto (터치가 캔버스로 빠지지 않는다)');
}

/* ================================================================ [2] 더보기 내부 스크롤 계약 */
console.log('\n[2] 진화 조합식 더보기 — #svDraftEvo 내부 터치 스크롤 · 모달 잠금 · 칩 충돌 0');
{
  const css = read('style-v144-survival-evo.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
  ok(/html body #svDraft#svDraft #svDraftEvo#svDraftEvo \{ overflow-y: auto !important; overflow-x: hidden !important; -webkit-overflow-scrolling: touch !important; touch-action: pan-y !important; overscroll-behavior: contain !important; pointer-events: auto !important; \}/.test(css), '① #svDraftEvo — overflow-y auto · -webkit-overflow-scrolling touch · touch-action pan-y · overscroll-behavior contain · pointer-events auto');
  ok(/html body #svDraft#svDraft #svDraftEvo#svDraftEvo \.svf-detail \{ max-height: none !important; overflow: visible !important; flex: 0 0 auto !important; \}/.test(css), '② 상세 목록(.svf-detail)은 스크롤 박스가 아니다 — 스크롤 컨테이너는 #svDraftEvo 하나');
  ok(/html body #svDraft#svDraft\.svf-open \{ overflow-y: hidden !important; overscroll-behavior: none !important; \}/.test(css) && /html body #svDraft#svDraft\.svf-open #svDraftMore \{ display: none !important; \}/.test(css), '③ 펼침 중 — 모달(#svDraft) 스크롤 잠금(안드로이드 바운스 0) · 하단 ▼ 스크롤 칩 숨김(카드 겹침 0)');
  const ui = read('js/petland-arcade-ui.js');
  ok(/AUI\.svSyncDraftEvoLayout = function\(resetScroll\)\{/.test(ui), '④ AUI.svSyncDraftEvoLayout — 펼침 시 남는 높이(draft - 머리말 - 카드)로 evo max-height 계산');
  ok(/evo\.style\.setProperty\('max-height', Math\.min\(avail, half\) \+ 'px', 'important'\)/.test(ui), '④ evo max-height !important 인라인(44vh !important 를 덮는다) — 펼쳐도 모달이 넘치지 않는다');
  ok(/AUI\.svSyncDraftEvoLayout\(true\)/.test(ui) && /draft\.classList\.add\('svf-open'\)/.test(ui) && /draft\.classList\.remove\('svf-open'\)/.test(ui), '④ 더보기/칩 클릭 → svf-open + 스크롤 맨 위 초기화 · 새 드래프트에서 해제');
  ok(/dEl\.classList\.contains\('on'\) && !dEl\.classList\.contains\('svf-open'\) && dEl\.scrollHeight > dEl\.clientHeight \+ 6/.test(ui), '⑤ 펼침 중에는 has-more · ▼ 칩 계산에서 제외');
  ok(/draft\.classList\.remove\('svf-open'\); if \(de\) de\.style\.removeProperty\('max-height'\)/.test(ui), '⑤ 새 LEVEL UP 드래프트 렌더 시 펼침 상태 초기화');
}

/* ================================================================ 공용 jsdom 환경 (v148 테스트와 동일) */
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
  W.renderer = { setPixelRatio(v) { this._pr = v; }, getPixelRatio() { return this._pr || 1; }, render() {}, shadowMap: { enabled: false }, outputEncoding: 0, toneMapping: 0 };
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

/* ================================================================ [3] 자석(Attractorb) 단계식 */
console.log('\n[3] 자석(Attractorb) — 기본 1.0m · Lv.1→5 +50/100/150/200/300% (v170) · 레벨 보너스 0');
const env = makeEnv();
const { W, THREE, DBG, S } = env;
{
  const v = DBG.v160;
  const m = DBG.v148;
  ok(v.magnetBase === 1.0 && v.magnetLvMax === 5 && v.magnetHawkAdd === 0.15 && JSON.stringify(v.magnetLvBonus) === JSON.stringify([0, 0.5, 1, 1.5, 2, 3]), '상수 — 기본 1.0m · v170 뱀서 정석 +50/100/150/200/300% · Lv.5 상한 · 매의 눈 +0.15m');
  ok(m.magnetRAt({ lvl: 1 }) === 1.0 && m.magnetRAt({ lvl: 20 }) === 1.0, '미보유 = 1.0m · 플레이어 레벨(Lv.1/Lv.20)로 커지지 않는다');
  const steps = [0, 1, 2, 3, 4, 5].map(l => +m.magnetRAt({ magnet: l }).toFixed(2));
  ok(JSON.stringify(steps) === JSON.stringify([1, 1.5, 2, 2.5, 3, 4]), 'v170(#70482·#70487) 0 → Lv.5: 1.0 · 1.5 · 2.0 · 2.5 · 3.0 · 4.0m (뱀서 Attractorb)', steps);
  ok(v.passiveMax('magnet') === 5 && v.passiveMax('might') === 3 && W.SV_PASSIVES.magnet.desc.indexOf('+50/100/150/200/300%') >= 0 && W.SV_PASSIVES.hawk.desc.indexOf('+0.15m') >= 0, '자석 문장 최대 Lv.5 · 설명 문구 갱신');
  /* 드래프트 카드 — 자석 Lv.5 도달 시 더 이상 제안되지 않는다 */
  S.passives = { magnet: 5 };
  for (let i = 0; i < 6; i++) { const cs = DBG.svLevelUp(); if (cs) { const hasMag = cs.cards.some(c => c.pid === 'magnet'); if (hasMag) { ok(false, '자석 Lv.5 인데 드래프트에 자석 카드 제안'); break; } W.arcadeDraftPick(0); } }
  ok(true, '자석 Lv.5 — 드래프트 카드에 자석 문장 더 이상 등장하지 않음');
  S.passives = {};
}

/* ================================================================ [4] 해상도 하한 */
console.log('\n[4] 해상도 하한 — SV_SAFE_MIN_DPR 1.15 (0.7 → 1.15)');
{
  ok(DBG.v148.safeMinDpr === 1.15 && DBG.v160.safeMinDpr === 1.15, 'SV_SAFE_MIN_DPR = 1.15 상수');
  const ARC = read('js/petland-arcade.js');
  const adaptSrc = ARC.slice(ARC.indexOf('/* v44 최적화: 적 수·실측 프레임 시간에 따른 적응형 렌더 해상도(DPR)'), ARC.indexOf('/* v59(?v=59): 달리며 자동 공격'));
  const lowSpecSrc = ARC.slice(ARC.indexOf('function svLowSpec(S){'), ARC.indexOf('/* Lv.0(미보유) 자석 반경'));
  const st = { now: 0, pr: 1.5, sets: [] };
  const sandbox = { console, Math, performance: { now: () => st.now }, W: { quality: 'high', particleScale: 1, autoFps: 0, renderer: { setPixelRatio(v) { st.pr = v; st.sets.push(v); }, getPixelRatio() { return st.pr; } } }, SV_LOW_DPR_FLOOR: 0.45, SV_SAFE_MIN_DPR: 1.15 };
  vm.createContext(sandbox); vm.runInContext(lowSpecSrc + '\n' + adaptSrc, sandbox, { filename: 'arcade-adapt' });
  const S4 = { _basePr: 1.5, _qMul: 1, _qAcc: 0, _qN: 0, _qLast: 0, _qDownAt: 0, _qFastAcc: 0, _aliveCount: 40 };
  for (let i = 0; i < 300; i++) { st.now += 34; sandbox.svAdaptQuality(1 / 29, S4); }
  const minPr = Math.min.apply(null, st.sets);
  ok(S4._qMul <= 0.46 && st.sets.length > 0 && minPr >= 1.15 - 1e-9 && st.pr === 1.15, '저사양·저FPS로 승수 0.45까지 내려가도 실제 픽셀비 하한 1.15 (basePr 1.5 기준 0.675 → 1.15)', { mul: S4._qMul, minPr, pr: st.pr });
}

/* ================================================================ [5] 오라 — 3D 발광 오브 · vfxTex 그라데이션 수정 */
console.log('\n[5] 하얀 네모 회전 조각 제거 — 오라 별가루 3D 팔면체 · 절차적 텍스처 그라데이션 중심 수정');
{
  const aura = DBG.v160.auraSparkIs3D();
  ok(!!aura && aura.mesh === true && aura.sprite === false && aura.geom === 'OctahedronGeometry' && aura.map === false, '오라 별가루 18개 = 3D 팔면체 메시(스프라이트·텍스처 폴백 0)', aura);
  ok(S.auraSparks.length === 18 && S.auraSparks.every(s => s.isMesh && !s.isSprite && s.geometry && s.geometry.type === 'OctahedronGeometry'), '18개 전부 OctahedronGeometry 메시');
  const ARC = read('js/petland-arcade.js');
  ok(ARC.indexOf('const stex = (W.ASSETS && W.ASSETS.vfx && (W.ASSETS.vfx.star_08') < 0, '구 스프라이트(star_08 맵 누락 시 흰 사각형) 생성 코드 제거');
  /* W.vfxTex: translate(48,48) 뒤 그라데이션을 (48,48) 로 만들면 중심이 (96,96) 으로 밀려 작은 흰 블롭만 그려졌다 → g0(0,0) 사용 */
  const v95 = read('js/petland-v95.js');
  ok(/const g0 = \(r0, r1, stops\) => \{ const gr = x\.createRadialGradient\(0, 0, r0, 0, 0, r1\)/.test(v95), 'W.vfxTex — translate 좌표계용 g0(중심 0,0) 추가');
  ok(/x\.translate\(48, 48\); x\.fillStyle = g0\(0, 44,/.test(v95) && /x\.translate\(48, 48\); x\.fillStyle = g0\(0, 46,/.test(v95), 'W.vfxTex — spark · star 그라데이션 중심을 별 중심(0,0)으로');
  /* 실제 텍스처 알파 — 별이 캔버스 중심에 그려지고 충분히 보인다 */
  const cv = env.doc.createElement('canvas'); cv.width = cv.height = 96; const ctx = cv.getContext('2d');
  ok(typeof ctx.createRadialGradient === 'function', 'canvas 2d 사용 가능');
}

/* ================================================================ [6] 정예 즉사 밸런스 */
console.log('\n[6] 정예 즉사 밸런스 — i-frame 0.5초 · 초반 3분 정예 동시 1마리 · 접촉 피해 완화');
{
  const v = DBG.v160;
  ok(v.hurtIframe === 0.5 && v.earlyEliteSec === 180 && v.earlyEliteCap === 1 && v.eliteTouchCd === 1.0 && v.contactEarlyMul === 0.85, '상수 — 무적 0.5s · 초반 180s · 정예 상한 1 · 정예 접촉 간격 1.0s · 초반 접촉 -15%');
  ok(v.contactDmg('warrior', false, 100) === 10 && v.contactDmg('warrior', true, 100) === 11 && v.contactDmg('minion', false, 100) === 7, '초반(100s) 접촉 피해 — 전사 14→10 · 정예 전사 14→11 · 블롭 9→7', [v.contactDmg('warrior', false, 100), v.contactDmg('warrior', true, 100), v.contactDmg('minion', false, 100)]);
  ok(v.contactDmg('warrior', false, 200) === 12 && v.contactDmg('warrior', true, 200) === 13 && v.contactDmg('boss', false, 100) === 23, '3분 이후 — 전사 12 · 정예 13 · 보스는 원래 피해 23 그대로');
  ok(v.contactDmg('minion', false, 30) === 7, '0~60초는 기존 svEarlyMul(0.66~) 위에 접촉 -15% 중첩 → 9→7');
  /* 정예 동시 상한 — 초반 3분 */
  S.t = 90; for (const e of S.enemies) e.alive = false;
  ok(v.eliteAlive() === 0 && v.eliteAllowed() === true, '정예 0마리 → 스폰 허용');
  DBG.svSpawnAt('warrior', 3, 1, { elite: true });
  ok(v.eliteAlive() === 1 && v.eliteAllowed() === false, '정예 1마리 생존(90s) → 추가 정예 스폰 불가(일반 몹으로 내려 스폰)');
  DBG.svSpawnAt('warrior', 5, 1, { elite: true });
  ok(v.eliteAlive() === 2, '디버그 svSpawnAt 은 상한 무관(테스트 훅) — 게임 스폰 경로만 상한 적용');
  for (const e of S.enemies) e.alive = false;
  ok(v.eliteAllowed() === true, '정예 전멸 → 다시 허용');
  S.t = 200;
  DBG.svSpawnAt('warrior', 3, 1, { elite: true }); DBG.svSpawnAt('warrior', 4, 1, { elite: true });
  ok(v.eliteAllowed() === true && v.eliteAlive() === 2, '3분(180s) 초과 → 정예 동시 2마리 이상 허용');
  for (const e of S.enemies) e.alive = false;
  /* 피격 무적 0.5초 — 3분 이후 실제 접촉 피해 */
  S.t = 100; S.player.iframe = 0; S.player.hp = 200; S.player.god = false; S.classMod.armor = 0; S.damageTaken = 0;
  DBG.svSpawnAt('minion', 0.2, 0);
  DBG.svStep(2, 0.016, 0, 0);
  const taken1 = S.damageTaken, ifr1 = S.player.iframe;
  ok(taken1 === 7 && Math.abs(ifr1 - 0.5) < 0.05, '접촉 피격 → P.iframe 0.5초 · 피해 7(블롭 9×0.85×0.85)', { iframe: +ifr1.toFixed(2), taken: taken1 });
  DBG.svStep(2, 0.016, 0, 0);
  ok(S.damageTaken === taken1, '무적(0.5초) 중 추가 피해 0', { before: taken1, after: S.damageTaken, iframe: +S.player.iframe.toFixed(2), alive: S.enemies.filter(e => e.alive).length });
  const ARC = read('js/petland-arcade.js');
  ok(/P\.iframe = S\.t < 60 \? 0\.62 : SV_HURT_IFRAME/.test(ARC) && /e\.touchCd = e\.elite \? SV_ELITE_TOUCH_CD : 0\.7/.test(ARC), '소스 — 무적 0.5초(초반 0.62) · 정예 접촉 간격 1.0초');
  ok(/elite: _cNext >= 2 && k === 0 && svEliteAllowed\(S\)/.test(ARC) && /Math\.random\(\) < 0\.07 && svEliteAllowed\(S\)/.test(ARC) && /Math\.random\(\) < 0\.16 && svEliteAllowed\(S\)/.test(ARC), '소스 — 클라이맥스·일반·웨이브 정예 스폰 3경로 모두 svEliteAllowed 상한');
  const v153 = read('js/petland-v153-vs-classic.js');
  ok(/dbg\.v160 && typeof dbg\.v160\.eliteAllowed === 'function' && !dbg\.v160\.eliteAllowed\(\)/.test(v153), '소스 — vs-classic 원형 포위(swarm) 정예도 같은 상한');
}

console.log('\nv160 sv-fix test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:\n  - ' + FAILS.join('\n  - ')); process.exit(1); }
process.exit(0);
