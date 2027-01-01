/* 🛠️ v167 병렬 1 — 던전 마을 말풍선 차단 + 던전/필드 hero 2D Sprite·Sakuga 잔여 소탕
   실행: node tests/v167-dungeon-hero.test.js   (Node + jsdom + lib/three.min.js r149 실제 로드)
   검증:
     [0] 문법·불변 — node --check(수정 4파일 + v105 + 테스트) · SAVE_KEY/SAVE_VERSION 불변 · index.html ?v=167 무접촉
     [1] 정적 — 마을 말풍선: NON_FIELD_BODY_CLASSES(6) · isNonFieldMode · 주입 CSS mode-* 규칙 · MutationObserver 감시
     [2] 런타임(마을 말풍선) — 필드 표시 → 던전 진입 즉시 숨김·문구 비움·인사 일시정지 → 필드 복귀 시 레이어 복구
     [3] 정적 — hero(_heroSak3D) · v143-vfx(_lp3d 저사양 3D) · v143-skills(sak3d) · v105(던전 드랍 3D)
     [4] 런타임(V143VFX 저사양 검기) — 실제 THREE + LowPolyVFX: slash → lp3d 3D 리본+불티 · Sakuga 0 · Sprite 0
         · LowPolyVFX 미탑재 시 기존 Sakuga 3연발 폴백 유지
     [5] 런타임(v143-skills 던전 cast(0)) — 실제 THREE + LowPolyVFX: 방패 강타 → Sakuga 0 · scene Sprite 0 · 3D 생성
         · 미탑재 시 Sakuga 폴백(안전 강등 계약)
     [6] 런타임(v105 던전 Loot.drop) — 던전 드랍 Sprite 0 · 3D 메시 / 필드는 기존 2D Sprite 유지
*/
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const SHA = (r) => crypto.createHash('sha256').update(fs.readFileSync(P(r))).digest('hex');
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }

const MODS = ['js/petland-v163-village-life.js', 'js/petland-hero.js', 'js/petland-v143-vfx.js', 'js/petland-v143-skills.js', 'js/petland-v105.js'];
const VL_SRC = read('js/petland-v163-village-life.js');
const HERO_SRC = read('js/petland-hero.js');
const VFX_SRC = read('js/petland-v143-vfx.js');
const SK_SRC = read('js/petland-v143-skills.js');
const V105_SRC = read('js/petland-v105.js');
const LOWPOLY_SRC = read('js/petland-v152-lowpoly-vfx.js');
const HTML = read('index.html');

/* ================================================================ [0] 문법·불변 */
section('[0] 문법·불변 — node --check · SAVE 불변 · index.html 무접촉');
{
  let syn = true, err = '';
  for (const f of MODS.concat(['tests/v167-dungeon-hero.test.js'])) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); }
    catch (e) { syn = false; err = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check — 수정 5파일 + 테스트 통과', syn, err);
  const CORE = read('js/petland-v96-core.js');
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', /D\.SAVE_KEY = 'cube-pet-land-v37-save';/.test(CORE) && /D\.SAVE_VERSION = 37;/.test(CORE));
  ok('수정 5파일에 SAVE_KEY / SAVE_VERSION 대입 0', MODS.every((f) => !/SAVE_KEY\s*=|SAVE_VERSION\s*=/.test(read(f))));
  ok('index.html 무접촉 — ?v=167 유지(캐시버스터 승격은 통합 머지 담당)', HTML.includes('js/petland-hero.js?v=167') && HTML.includes('js/petland-v163-village-life.js?v=167') && HTML.includes('js/petland-v105.js?v=167'));
}

/* ================================================================ [1] 정적 — 마을 말풍선 */
section('[1] 정적 — 마을 말풍선: 던전·오락실·카페·결투장·타이틀 모드 100% 숨김 배선');
{
  ok('NON_FIELD_BODY_CLASSES 6종 — mode-dungeon·mode-arcade·mode-cafe·mode-arena·mode-title·mode-boot',
    VL_SRC.indexOf("var NON_FIELD_BODY_CLASSES = ['mode-dungeon', 'mode-arcade', 'mode-cafe', 'mode-arena', 'mode-title', 'mode-boot'];") >= 0);
  ok('isNonFieldMode(doc) — D.app.mode 우선 + body.mode-* 이중 판정 · API 노출',
    /function isNonFieldMode\(doc\) \{/.test(VL_SRC) && /app\.mode !== 'field'\) return true;/.test(VL_SRC) && VL_SRC.indexOf('NON_FIELD_BODY_CLASSES: NON_FIELD_BODY_CLASSES, isNonFieldMode: isNonFieldMode') >= 0);
  ok('showBubble · updateBubble — 마을 밖 모드 표시 0 (LayerLock 과 함께 차단)',
    VL_SRC.indexOf('if (isLayerLocked(root.document) || isNonFieldMode(root.document)) { hideBubble(); return false; }') >= 0 &&
    VL_SRC.indexOf('if (isLayerLocked(root.document) || isNonFieldMode(root.document)) { hideBubble(); state.stats.lockHides++; return; }') >= 0);
  ok('tick — active = !isNonFieldMode(doc) (산책·인사 일시정지)', VL_SRC.indexOf('var active = !isNonFieldMode(doc);') >= 0);
  ok('watchModeClass — MutationObserver 로 body class 변경 즉시 hideBubble + 레이어 none · attach/boot 에서 호출',
    /function watchModeClass\(\)/.test(VL_SRC) && /root\.MutationObserver/.test(VL_SRC) && /attributeFilter: \['class'\]/.test(VL_SRC) &&
    VL_SRC.indexOf('try { watchModeClass(); } catch (e) {}') >= 0 && VL_SRC.indexOf('try { watchModeClass(); } catch (e) {}\n  try { wrapBuildFieldScene(); wrapUpdateField(); }') >= 0);
  /* 주입 CSS — mode-* 6종 각각 고명시도 + !important */
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' });
  const win = dom.window; win.THREE = THREE; win.CPL = { W: {}, game: { time: 0.35 }, app: { mode: 'field' } };
  win.eval(VL_SRC);
  const css = win.VillageLife.lockCss();
  const modes = ['mode-dungeon', 'mode-arcade', 'mode-cafe', 'mode-arena', 'mode-title', 'mode-boot'];
  ok('lockCss — 6모드 각각 html body.mode-X #v163vlLayer#v163vlLayer 규칙', modes.every((m) => css.indexOf('html body.' + m + ' #v163vlLayer#v163vlLayer') >= 0));
  ok('lockCss — 기존 LayerLock(:has · body.v152-fl-open) 유지 + display:none !important',
    /:has\(/.test(css) && /body\.v152-fl-open #v163vlLayer#v163vlLayer/.test(css) && /display:none !important/.test(css));
  win.close();
}

/* ================================================================ [2] 런타임 — 마을 말풍선 */
section('[2] 런타임(마을 말풍선) — 필드 표시 → 던전 진입 숨김·일시정지 → 필드 복귀');
async function villageTest() {
  const dom = new JSDOM('<!doctype html><html><head></head><body class="mode-field"><div id="hud"></div></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window, doc = win.document;
  win.THREE = THREE;
  const scene = new THREE.Scene(); scene.name = 'fieldScene';
  const Fd = { scene: scene, player: { x: 0, z: 5.6 }, cam: null, lastTime: 0.35 };
  const W = { field: Fd, buildFieldScene: function () { return scene; }, updateField: function () { return 'upd'; } };
  const CPL = { W: W, game: { time: 0.35 }, app: { mode: 'field' } };
  win.CPL = CPL; win.innerWidth = 390; win.innerHeight = 844;
  win.eval(VL_SRC);
  const M = win.VillageLife;
  M.attach(scene);
  M.tick(0.05);
  ok('필드 부착 — 레이어 존재 · 그룹 부착 · 활성', M.stats().built === true && !!doc.getElementById('v163vlLayer') && doc.getElementById('v163vlLayer').style.display !== 'none');
  /* 필드에서 주민 접근 → 환영 말풍선 표시 */
  const w0 = M.walkersInfo()[0];
  Fd.player = { x: w0.x, z: w0.z };
  let guard = 0;
  while (!M.bubbleInfo().visible && guard++ < 200) { Fd.player = { x: M._state.walkers[0].x, z: M._state.walkers[0].z }; M.tick(0.05); }
  const bField = M.bubbleInfo();
  ok('필드 — 주민 접근 시 환영 말풍선 표시(flex) · 문구 유지', bField.visible === true && bField.display === 'flex' && bField.text.length > 0 && bField.layerDisplay === '', { text: bField.text });
  /* 던전 진입 — body.mode-dungeon + app.mode dungeon */
  CPL.app.mode = 'dungeon';
  doc.body.classList.remove('mode-field'); doc.body.classList.add('mode-dungeon');
  await new Promise((r) => setImmediate(r)); await new Promise((r) => setImmediate(r)); /* MutationObserver 마이크로태스크 소화 */
  const bObs = M.bubbleInfo();
  ok('던전 진입 즉시(MutationObserver) — 말풍선 숨김 · 문구 비움 · 레이어 none', bObs.visible === false && bObs.display === 'none' && bObs.text === '' && bObs.layerDisplay === 'none' && doc.getElementById('v163vlLayer').style.display === 'none', bObs);
  /* 던전에서는 updateField(tick)가 아예 돌지 않는다 — 그 상태에서도 인사·말풍선 0 (일시정지) */
  const shownBefore = M.stats().bubblesShown, greetsBefore = M.stats().greets;
  const xAtDungeon = M._state.walkers[0].x;
  for (let i = 0; i < 60; i++) { Fd.player = { x: M._state.walkers[0].x, z: M._state.walkers[0].z }; M.tick(0.05); }
  const bDg = M.bubbleInfo();
  ok('던전 중 60틱 — 인사 트리거 0 · 말풍선 표시 0 · 레이어 none 유지 · 산책 일시정지', bDg.visible === false && bDg.text === '' && bDg.layerDisplay === 'none' && M.stats().bubblesShown === shownBefore && M.stats().greets === greetsBefore && M._state.walkers[0].x === xAtDungeon, { b: bDg, sb: M.stats().bubblesShown });
  /* 다른 비필드 모드 전수 */
  const others = ['mode-arcade', 'mode-cafe', 'mode-arena', 'mode-title', 'mode-boot'];
  let allHide = true, bad = [];
  for (const cls of others) {
    doc.body.classList.remove('mode-dungeon'); doc.body.classList.add(cls);
    CPL.app.mode = cls.replace('mode-', '');
    await new Promise((r) => setImmediate(r));
    const q = M.bubbleInfo();
    if (!(q.visible === false && q.text === '' && q.layerDisplay === 'none')) { allHide = false; bad.push(cls); }
    doc.body.classList.remove(cls);
  }
  ok('오락실·카페·결투장·타이틀·부트 모드 전수 — 말풍선 숨김', allHide, bad);
  /* 필드 복귀 */
  CPL.app.mode = 'field'; doc.body.classList.add('mode-field');
  Fd.player = { x: M._state.walkers[0].x, z: M._state.walkers[0].z };
  M.tick(0.05);
  const bBack = M.bubbleInfo();
  ok('필드 복귀 — 레이어 복귀(display \'\') · 유령 문구 0', bBack.layerDisplay === '' && doc.getElementById('v163vlLayer').style.display === '' && bBack.text === '', bBack);
  M._state.walkers[0].greetCd = 0;   /* 쿨다운 대기 없이 복귀 직후 인사 가능 상태로 */
  let guard2 = 0;
  while (!M.bubbleInfo().visible && guard2++ < 80) { Fd.player = { x: M._state.walkers[0].x, z: M._state.walkers[0].z }; M.tick(0.05); }
  ok('필드 복귀 후 — 새 환영 말풍선 정상 표시', M.bubbleInfo().visible === true && M.bubbleInfo().text.length > 0, M.bubbleInfo().text);
  /* 순수 함수 계약 */
  const fakeDoc = (cls) => ({ body: { classList: { contains: (c) => c === cls } } });
  const savedMode = CPL.app.mode; CPL.app.mode = '';
  const p1 = M.isNonFieldMode(fakeDoc('mode-dungeon')) === true && M.isNonFieldMode(fakeDoc('mode-arcade')) === true && M.isNonFieldMode(fakeDoc('mode-field')) === false && M.isNonFieldMode({}) === false;
  CPL.app.mode = 'field';
  const p2 = M.isNonFieldMode(fakeDoc('mode-dungeon')) === true && M.isNonFieldMode(fakeDoc('mode-field')) === false;
  CPL.app.mode = savedMode;
  ok('isNonFieldMode — body 클래스·app.mode 이중 판정 · 둘 다 없으면 false(기본 필드)', p1 && p2);
  win.close();
}

/* ================================================================ [3] 정적 — hero · v143-vfx · v143-skills · v105 */
section('[3] 정적 — 히어로/스킬/던전 드랍의 2D Sakuga·Sprite → LowPolyVFX 3D 배선');
{
  ok('petland-hero.js — _heroLp3d · _heroSak3D 헬퍼 + heroDungeonStrike 3D 우선',
    /function _heroLp3d\(\)/.test(HERO_SRC) && /function _heroSak3D\(scene, effect, o\)/.test(HERO_SRC) &&
    HERO_SRC.indexOf('const _s3 = _heroSak3D(G.scene, _k, {') >= 0 && HERO_SRC.indexOf('if (!_s3 && D.Sakuga && D.Sakuga.play) D.Sakuga.play(G.scene, _k,') >= 0);
  ok('petland-hero.js — 맨손·히트 스파크도 _heroSak3D → 미탑재 시에만 Sakuga.hit 폴백',
    HERO_SRC.indexOf("if (!_heroSak3D(G.scene, _stpB === 2 ? 'critical_hit' : 'hit_spark_heavy',") >= 0 &&
    HERO_SRC.indexOf("if (!_heroSak3D(G.scene, _stp === 2 ? 'critical_hit' : 'hit_spark_heavy',") >= 0 &&
    /if \(D\.Sakuga && D\.Sakuga\.hit\) D\.Sakuga\.hit\(G\.scene, _hhx, 1\.9, _hhz,/.test(HERO_SRC));
  ok('petland-hero.js — 던전 3D 대체: slashRibbon + sparks + V144VFX.shockwave(ground_slam/ko_finisher)',
    HERO_SRC.indexOf('LP.slashRibbon({ x: x, y: y - 0.15, z: z }, dir,') >= 0 && HERO_SRC.indexOf('LP.sparks({ x: x, y: y, z: z }, { count: heavy ? 8 : 5') >= 0 && HERO_SRC.indexOf('if (V14 && V14.shockwave) V14.shockwave(scene, x, z,') >= 0);
  ok('petland-hero.js — 필드 starterFieldAction Sakuga 리터럴 유지(무접촉 계약)', HERO_SRC.indexOf('D.Sakuga.play(Fd.scene, _k, { x: _ctX, y: 1.15, z: _ctZ,') >= 0);

  ok('petland-v143-vfx.js — _lp3d() · 저사양 LP3.slashRibbon + LP3.sparks → { low:true, lp3d:true } · Sakuga 폴백은 뒤에 유지',
    /function _lp3d\(\)/.test(VFX_SRC) && VFX_SRC.indexOf('var LP3 = _lp3d();') >= 0 && VFX_SRC.indexOf('LP3.slashRibbon({ x: px3 + dx3 * size * 0.20,') >= 0 &&
    VFX_SRC.indexOf('LP3.sparks({ x: px3 + dx3 * size * 0.4,') >= 0 && VFX_SRC.indexOf('return { low: true, lp3d: true, kind: kind };') >= 0 &&
    VFX_SRC.indexOf("/* 저사양 · LowPolyVFX 미탑재: Sakuga 검기 스프라이트 3연발 폴백(링 금지) */") >= 0 && VFX_SRC.indexOf('new THREE.Sprite') < 0);

  ok('petland-v143-skills.js — sak3d() + sak() 최우선 3D 라우팅 · 미탑재 시 Sakuga 폴백 · QA 훅 V143.sak3d',
    /function sak3d\(opt\) \{/.test(SK_SRC) && SK_SRC.indexOf('try { if (sak3d(opt)) return; } catch (e) {}') >= 0 && SK_SRC.indexOf('V143.sak3d = sak3d;') >= 0 &&
    SK_SRC.indexOf('const SAK3D_SLASH = { slash_horizontal: 1, slash_cross: 1, slash_rising: 1, slash_overhead: 1, slash_spin: 1, thrust_pierce: 1 };') >= 0 &&
    SK_SRC.indexOf("if (fx === 'ground_slam' || fx === 'ko_finisher') {") >= 0 && SK_SRC.indexOf('if (fx === \'critical_hit\' || fx === \'hit_spark_heavy\'') >= 0);

  ok('petland-v105.js — 던전 드랍 3D: dropGlow3D(NormalBlending 0.5×) · dropMesh3D · dg3d = LOOT.mode === dungeon · glowK',
    /function dropGlow3D\(col, coin\)/.test(V105_SRC) && V105_SRC.indexOf('blending: THREE.NormalBlending, toneMapped: false });\n  return new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), mat);') >= 0 &&
    /function dropMesh3D\(kind, col\)/.test(V105_SRC) && V105_SRC.indexOf("const dg3d = LOOT.mode === 'dungeon';") >= 0 &&
    V105_SRC.indexOf('if (dg3d) { glow = dropGlow3D(col, d.kind === \'coin\');') >= 0 && V105_SRC.indexOf('if (dg3d) { spr = dropMesh3D(d.kind, d.kind === \'coin\' ? 0xFFD23A : col);') >= 0 &&
    V105_SRC.indexOf('glowK: dg3d ? 0.5 : 1,') >= 0);
  ok('petland-v105.js — 필드 드랍은 기존 2D Sprite 분기 유지(던전만 3D)', V105_SRC.indexOf("else if (gt) { glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: col,") >= 0 && V105_SRC.indexOf("else if (it) { spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: it, color: 0xffffff, transparent: true, depthWrite: false }));") >= 0);
  ok('평면 링·RingGeometry 신규 0 — 수정 파일 금지 토큰 검사(hero/v143-vfx/v163-village-life)', HERO_SRC.indexOf('RingGeometry') < 0 && VFX_SRC.indexOf('RingGeometry') < 0 && VL_SRC.indexOf('RingGeometry') < 0 && VL_SRC.indexOf('new THREE.Sprite') < 0);
}

/* ================================================================ [4] 런타임 — V143VFX 저사양 검기 */
section('[4] 런타임(V143VFX 저사양 검기) — 실제 THREE + LowPolyVFX: 3D 리본·불티 · Sakuga 0 · Sprite 0');
function vfxEnv(withLP, low) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window; win.THREE = THREE;
  win.CPL = { W: { lowspec: !!low } };
  if (withLP) win.eval(LOWPOLY_SRC);
  win.eval(VFX_SRC);
  const D = win.CPL, V = D.V143VFX;
  const sak = [];
  D.Sakuga = { play(sc, fx) { sak.push(fx); return {}; }, palForClass() { return 'azure_steel'; } };
  return { win, D, V, sak, LP: win.LowPolyVFX || null };
}
{
  const env = vfxEnv(true, true);
  const scene = new THREE.Scene();
  const r = env.V.slash(scene, { x: 0, y: 1.04, z: 0, facing: 0, kind: 'cross', color: 0x8fd0ff, size: 2.2, width: 0.6, life: 0.26 });
  let sprites = 0, meshes = 0; scene.traverse((o) => { if (o.isSprite) sprites++; if (o.isMesh) meshes++; });
  const st = env.LP.stats();
  ok('저사양 + LowPolyVFX — slash → { low:true, lp3d:true } · Sakuga 0 · Sprite 0 · 3D 리본 생성',
    r && r.low === true && r.lp3d === true && env.sak.length === 0 && sprites === 0 && env.V.ribbons.length === 0 && st.ribbons >= 1 && meshes >= 1, { r: r, sak: env.sak.length, sprites: sprites, ribbons: st.ribbons });
  ok('저사양 + LowPolyVFX — 3D 불티(Octahedron 풀) 생성 · LP 슬래시 리본 카운트', st.spawned.sparks >= 1 && st.ribbons >= 1, { spawned: st.spawned, ribbons: st.ribbons });
  const r3 = env.V.slash(scene, { x: 0, y: 1.04, z: -1, facing: 1.2, kind: 'h', color: 0xffe066, size: 3.0, width: 0.9, life: 0.2 });
  ok('저사양 + LowPolyVFX — kind h 도 3D(리본) · Sakuga 계속 0', r3 && r3.lp3d === true && env.sak.length === 0 && env.LP.stats().ribbons >= 2);

  const env2 = vfxEnv(false, true);
  const scene2 = new THREE.Scene();
  const f = env2.V.slash(scene2, { x: 0, y: 1.04, z: 0, facing: 0, kind: 'cross', color: 0x8fd0ff, size: 2.2, life: 0.26 });
  ok('저사양 · LowPolyVFX 미탑재 — 기존 Sakuga 3연발 폴백 유지(slash_cross 3회 · lp3d 없음)',
    f && f.low === true && !f.lp3d && env2.sak.length === 3 && env2.sak.every((k) => k === 'slash_cross'), env2.sak);

  const env3 = vfxEnv(true, false);
  const scene3 = new THREE.Scene();
  const m = env3.V.slash(scene3, { x: 0, y: 1.04, z: 0, facing: 0, kind: 'h', color: 0x8fd0ff, size: 2.2, width: 0.4, life: 0.2 });
  let sp3 = 0; scene3.traverse((o) => { if (o.isSprite) sp3++; });
  ok('고사양 — 기존 3D 리본 메시 유지(Sakuga 0 · Sprite 0)', m && m.isMesh === true && env3.sak.length === 0 && sp3 === 0 && env3.V.ribbons.length === 1);
}

/* ================================================================ [5] 런타임 — v143-skills 던전 cast(0) */
section('[5] 런타임(v143-skills 던전 cast(0)) — 실제 THREE + LowPolyVFX: Sakuga 0 · scene Sprite 0 · 3D 생성');
function skillEnv(withLP) {
  const dom = new JSDOM('<!doctype html><html><body class="mode-dungeon"></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window; win.THREE = THREE;
  const log = { sak: [], shocks: 0, aoe: 0 };
  const scene = new THREE.Scene();
  let mp = 60;
  const G = { scene: scene, state: 'play', player: { x: 0, z: 0, facing: 0, hp: 100, maxHp: 100 }, hero: { play() { return true; }, acts: {}, _atkT: 0 }, skillCd: 0, _v143Cd: [0, 0, 0], _v143UltCd: 0, camShake: 0, heroSquash: 0, heroReactT: 0 };
  const D = win.CPL = {
    W: { dungeon: G, field: null, heroGear: () => ({ cls: 'knight', atk: 12, range: 2.6 }), dungeonDealAoe: () => { log.aoe++; return { mobs: 1, boss: false, total: 1 }; }, faceNearestEnemy() {}, spawnDashGhost() {}, audioWeaponKey() { return ''; } },
    game: { hero: { cls: 'knight', skills: ['sig', 'dash', 'nova'] }, settings: { vibration: false } },
    app: { mode: 'dungeon' },
    UI: { updateHeroStatus() {}, floatTextWorld() {}, toast() {}, say() {} },
    HERO_CLASSES: { knight: { ko: '기사', color: '#bfe0ff', icon: 'knight' } },
    V105: { mp: () => mp, maxMp: () => 60, setMp: (v) => { mp = v; return v; }, SKILL_MP_COST: 20 },
    Sakuga: { play(sc, fx) { log.sak.push(fx); return {}; }, hit() { log.sak.push('hit'); }, palForClass() { return 'azure_steel'; } },
    V144VFX: { shockwave() { log.shocks++; } }
  };
  if (withLP) win.eval(LOWPOLY_SRC);
  win.eval(SK_SRC);
  return { win, D, G, scene, log, V143: D.V143S, LP: win.LowPolyVFX || null };
}
{
  const env = skillEnv(true);
  const r = env.V143.cast(0);
  let sprites = 0, meshes = 0; env.scene.traverse((o) => { if (o.isSprite) sprites++; if (o.isMesh) meshes++; });
  const lp = env.LP.stats();
  ok('던전 방패 강타(cast 0) — ok · kind sig · AoE 1회', r && r.ok === true && r.kind === 'sig' && r.mode === 'dungeon' && env.log.aoe === 1, r && { ok: r.ok, kind: r.kind, mode: r.mode });
  ok('던전 방패 강타 — D.Sakuga.play 0회 · scene Sprite 0 · 3D 리본+불티 생성',
    env.log.sak.length === 0 && sprites === 0 && lp.ribbons >= 1 && lp.spawned.sparks >= 1 && meshes >= 1, { sak: env.log.sak, sprites: sprites, ribbons: lp.ribbons, sparks: lp.spawned.sparks });
  ok('V143.sak3d 매핑 — slash_cross → true(리본) · critical_hit → true(불티) · ground_slam → true(shockwave) · 기준 미탑재 시 false',
    env.V143.sak3d({ fx: 'slash_cross', x: 1, y: 1.3, z: 1, pal: 'azure_steel', size: 6 }) === true &&
    env.V143.sak3d({ fx: 'critical_hit', x: 1, y: 1.6, z: 1, pal: 'impact_amber', size: 4 }) === true &&
    env.V143.sak3d({ fx: 'ground_slam', x: 1, y: 0.9, z: 1, pal: 'void_violet', size: 4 }) === true && env.log.shocks >= 1 && env.log.sak.length === 0);

  const env2 = skillEnv(false);
  const r2 = env2.V143.cast(0);
  ok('LowPolyVFX 미탑재 — 기존 Sakuga 폴백 유지(2회: slash_cross · critical_hit) · sak3d false',
    r2 && r2.ok === true && env2.V143.sak3d({ fx: 'slash_cross', x: 0, y: 1, z: 0, size: 4 }) === false && env2.log.sak.length >= 2 && env2.log.sak.indexOf('slash_cross') >= 0 && env2.log.sak.indexOf('critical_hit') >= 0, env2.log.sak);
}

/* ================================================================ [6] 런타임 — v105 던전 Loot.drop */
section('[6] 런타임(v105 던전 Loot.drop) — 던전 드랍 Sprite 0 · 3D 메시 / 필드는 기존 2D Sprite 유지');
function lootEnv() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window; win.THREE = THREE;
  /* jsdom 캔버스 미구현 — glowTex() 가 성공하도록 2D 컨텍스트 스텁 */
  win.HTMLCanvasElement.prototype.getContext = function () {
    return { createRadialGradient() { return { addColorStop() {} }; }, fillRect() {}, set fillStyle(v) {}, beginPath() {}, arc() {}, fill() {}, clearRect() {}, drawImage() {}, save() {}, restore() {}, createLinearGradient() { return { addColorStop() {} }; } };
  };
  const dScene = new THREE.Scene(), fScene = new THREE.Scene();
  win.CPL = { W: { dungeon: { scene: dScene, player: { x: 0, z: 0, hp: 100, maxHp: 100 }, cam: null, fx: null }, field: { scene: fScene, player: { x: 0, z: 0, hp: 100, maxHp: 100 }, cam: null, fx: null } }, UI: {}, game: { hero: { cls: 'knight' }, settings: { vibration: false } }, app: { mode: 'dungeon' }, save() {} };
  win.eval(V105_SRC);
  return { win, D: win.CPL, dScene, fScene };
}
{
  const env = lootEnv();
  const n = env.D.W.Loot.drop('dungeon', [{ kind: 'coin', n: 5 }, { kind: 'treat', n: 1 }, { kind: 'potion', n: 1 }], 1, 1);
  let sp = 0, me = 0; const geos = {};
  env.dScene.traverse((o) => { if (o.isSprite) sp++; if (o.isMesh) { me++; geos[o.geometry.type] = (geos[o.geometry.type] || 0) + 1; } });
  ok('던전 Loot.drop — 드랍 생성 · Sprite 0 · 3D 메시(동전 Cylinder · 사탕 Octahedron · 글로우 Octahedron · 그림자 Circle)',
    n >= 3 && sp === 0 && me >= n * 2 && (geos.CylinderGeometry || 0) >= 1 && (geos.OctahedronGeometry || 0) >= 2, { n: n, sprites: sp, meshes: me, geos: geos });
  /* 필드 드랍은 기존 2D Sprite 유지 (글로우 + 아이콘) */
  env.D.app.mode = 'field';
  const n2 = env.D.W.Loot.drop('field', [{ kind: 'coin', n: 4 }], 1, 1);
  let sp2 = 0; env.fScene.traverse((o) => { if (o.isSprite) sp2++; });
  ok('필드 Loot.drop — 기존 2D Sprite 유지(글로우 + 아이콘)', n2 >= 1 && sp2 >= 2, { n: n2, sprites: sp2 });
  try { env.win.close(); } catch (e) {}
}

/* ================================================================ 러너 */
(async () => {
  await villageTest();
  console.log('\n============================================================');
  console.log('  v167 dungeon-hero TEST — PASS ' + PASS + ' · FAIL ' + FAIL);
  console.log('============================================================');
  if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
  process.exit(0);
})();
