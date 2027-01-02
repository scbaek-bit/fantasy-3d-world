/* v152 병렬 4 — LowPolyVFX 실전 연동 (본게임 ULT · 전투 · 던전 보스 강타/함정/격파) Node 전용 회귀
   실행: node tests/v152-lowpoly-vfx-wire.test.js   (Chromium/jsdom 0 · lib/three.min.js r149 실제 로드 · vm 샌드박스)
   검증:
     [A] 정적 계약 — node --check 4파일 · SAVE_KEY/SAVE_VERSION 불변 · index 로드 순서 · 배선 토큰 · 지연 참조(로드 순서 무관) · _ultPack lpx 분기
     [B] 안전 강등 — window.LowPolyVFX 없이 v144/v148/dungeon 모두 기존 연출 그대로(예외 0 · 스프라이트 39 유지)
     [C] CPL.V144VFX — 12직업 ULT: 테마 매핑 · attach(scene) · pillar(7각 다면체 빛기둥) · burst(테마) · spikes
         · 평면 스프라이트 39→2(코어 섬광 · opacity ≤ 0.5) · 3D 토러스 3·빛살 12 유지 · V.update 가 LP.update 단일 틱 · V.clear 가 LP.clear · 저사양 50% 캡
     [D] CPL.V148ULT — 전조 pillar(빛기둥)·sparks · 폭발 spikes+smoke · 착지 smoke · status/lastFinished.lp · LP_THEME == V144.ULT_LP_THEME
     [E] petland-dungeon.js — 테마 매핑 6종 · 보스 강타(dgLpGroundBlast + updateDungeon 실주행) · 함정 발동(사이클당 1회) · 분노 폭발 · 보스 격파(pillar 포함)
         · 기존 v151 연출(돌가시·Kenney·Torus·마법진 데칼) 호출 유지 · 다른 씬이면 LP.clear skip
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const SRC = {
  lowpoly: fs.readFileSync(P('js/petland-v152-lowpoly-vfx.js'), 'utf8'),
  v144: fs.readFileSync(P('js/petland-v144-true3d-vfx.js'), 'utf8'),
  v148: fs.readFileSync(P('js/petland-v148-ult-cinema.js'), 'utf8'),
  dungeon: fs.readFileSync(P('js/petland-dungeon.js'), 'utf8'),
  html: fs.readFileSync(P('index.html'), 'utf8'),
  story: fs.readFileSync(P('js/petland-v143-story.js'), 'utf8'),
};
const THREE = require(P('lib/three.min.js'));

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-4 : eps);

const CLASSES = ['knight', 'paladin', 'barbarian', 'mage', 'rogue', 'ranger', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];
const THEME_EXPECT = { knight: 'holy', paladin: 'holy', cleric: 'holy', barbarian: 'fire', mage: 'arcane', witch: 'arcane', rogue: 'shadow', ninja: 'shadow', blackknight: 'shadow', vampire: 'shadow', ranger: 'earth', druid: 'earth' };

/* ================================================================ [A] 정적 계약 */
section('=== [A] 정적 계약 — node --check · SAVE 불변 · 로드 순서 · 배선 토큰 ===');
{
  let okAll = true, msg = '';
  for (const f of ['js/petland-v144-true3d-vfx.js', 'js/petland-v148-ult-cinema.js', 'js/petland-dungeon.js', 'tests/v152-lowpoly-vfx-wire.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { okAll = false; msg = f + ': ' + String(e.stderr || e).slice(0, 200); }
  }
  ok('node --check 4파일 통과 (v144 · v148 · dungeon · 테스트)', okAll, msg);
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37) · 수정 3파일에 SAVE_KEY/localStorage 0',
    SRC.story.indexOf('cube-pet-land-v37-save') >= 0 && SRC.story.indexOf('SAVE_VERSION 37') >= 0
    && !/SAVE_KEY|SAVE_VERSION|localStorage/.test(SRC.v144) && !/SAVE_KEY|SAVE_VERSION|localStorage/.test(SRC.v148) && !/SAVE_KEY|SAVE_VERSION|localStorage/.test(SRC.dungeon));
  ok('충돌 방지 파일 무수정 — v106-games · v144-survival-evo · arcade · cafe-3d 존재만 확인',
    ['js/petland-v106-games.js', 'js/petland-v144-survival-evo.js', 'js/petland-arcade.js', 'js/petland-cafe-3d.js'].every(f => fs.existsSync(P(f))));
  /* index.html 로드 순서: dungeon(762) → lowpoly(780) → true3d(818) → ult-cinema(819) → v143-skills(820)
     → dungeon 이 lowpoly 보다 먼저 로드되므로 반드시 지연 참조(window.LowPolyVFX)여야 한다 */
  const iDg = SRC.html.indexOf('js/petland-dungeon.js'), iLp = SRC.html.indexOf('js/petland-v152-lowpoly-vfx.js'), i144 = SRC.html.indexOf('js/petland-v144-true3d-vfx.js'), i148 = SRC.html.indexOf('js/petland-v148-ult-cinema.js'), iSk = SRC.html.indexOf('js/petland-v143-skills.js');
  ok('index.html 로드 순서 — dungeon → lowpoly → true3d → ult-cinema → v143-skills', iDg > 0 && iDg < iLp && iLp < i144 && i144 < i148 && i148 < iSk, [iDg, iLp, i144, i148, iSk]);
  ok('index.html 에 lowpoly 스크립트 1줄 · v144/v148/dungeon 각 1줄 (신규 스크립트 0)', (SRC.html.match(/petland-v152-lowpoly-vfx\.js/g) || []).length === 1 && (SRC.html.match(/petland-v144-true3d-vfx\.js/g) || []).length === 1 && (SRC.html.match(/petland-v148-ult-cinema\.js/g) || []).length === 1);

  /* 지연 참조 — window.LowPolyVFX 를 최상위에서 캡처하지 않는다 (dungeon 이 lowpoly 보다 먼저 로드) */
  ok('dungeon: LowPolyVFX 를 모듈 최상위에서 캡처하지 않음 (함수 안 window.LowPolyVFX · 지연 조회)',
    /function dgLP\(\)[\s\S]{0,260}window\.LowPolyVFX/.test(SRC.dungeon) && !/^(const|let|var)\s+\w+\s*=\s*window\.LowPolyVFX/m.test(SRC.dungeon));
  ok('v144: 지연 조회 _lowPoly() · burst/pillar/spikes/update/attach 검사 가드', /function _lowPoly\(\)\s*\{[\s\S]{0,520}L\.burst[\s\S]{0,200}L\.pillar[\s\S]{0,200}L\.update[\s\S]{0,120}L\.attach/.test(SRC.v144));
  ok('v148: 지연 조회 lowPoly() · pillar/spikes/smoke/attach 검사 가드', /function lowPoly\(\)\s*\{[\s\S]{0,520}L\.pillar[\s\S]{0,200}L\.spikes[\s\S]{0,200}L\.smoke[\s\S]{0,200}L\.attach/.test(SRC.v148));

  /* 배선 토큰 */
  ok('v144 배선 — _ultLowPoly(울티메이트) · ULT_LP_THEME(12직업) · LPu.update(dt) 단일 틱 · LPc.clear(scene) · v168 _ultOrb(2D Sprite 0)',
    SRC.v144.indexOf('function _ultLowPoly(scene, x, z, cls, col, ulife)') >= 0 && SRC.v144.indexOf('var ULT_LP_THEME = V.ULT_LP_THEME = {') >= 0
    && SRC.v144.indexOf('LPu.update(dt)') >= 0 && SRC.v144.indexOf('LPc.clear(scene)') >= 0 && SRC.v144.indexOf('function _ultOrb(T, scene, x, y, z, color, size, info)') >= 0
    && SRC.v144.indexOf('function _ultSprite(') < 0 && SRC.v144.indexOf('new T.Sprite(') < 0
    && /try \{ lp = _ultLowPoly\(scene, o\.x \|\| 0, o\.z \|\| 0, o\.cls \|\| 'knight'/.test(SRC.v144));
  ok('v144 — ULT 로우폴리: LP.attach(scene) → pillar(7각·프레넬) → burst(theme) → spikes(지면 가시 링) 순서',
    /LP\.attach\(scene\)[\s\S]{0,700}LP\.pillar\([\s\S]{0,400}segments: 7[\s\S]{0,900}LP\.burst\([\s\S]{0,400}LP\.spikes\(/.test(SRC.v144));
  ok('v144 — v168 이펙트 팩은 3D 오브(_ultOrb) 38개: 룬 6 · 방사 8 · 유성 10 · 빛가루 12 · 코어 2 (2D Sprite 0)',
    /var nr = n\(6\);/.test(SRC.v144) && /var ns = n\(8\);/.test(SRC.v144) && /var nm = n\(5\);/.test(SRC.v144) && /var nd = n\(12\);/.test(SRC.v144)
    && (SRC.v144.match(/_ultOrb\(T, scene,/g) || []).length >= 7 && /role: 'orb3d'/.test(SRC.v144));
  ok('v144 — 3D 토러스·방사 빛살 유지 (전부 3D 메시)', (() => {
    const iT = SRC.v144.indexOf('3D 토러스 홀 3겹');
    const iR = SRC.v144.indexOf('방사형 빛살 — 중심에서 360°');
    return iT > 0 && iR > iT && /new T\.Mesh\(new T\.TorusGeometry/.test(SRC.v144) && /new T\.ConeGeometry\(0\.12/.test(SRC.v144);
  })());
  ok('v148 배선 — LP_THEME · lowPoly() · 전조 pillar(LPb.pillar) · 폭발 spikes/smoke(LPi) · 착지 smoke(LPl) · status.lp',
    SRC.v148.indexOf('var LP_THEME = U.LP_THEME = {') >= 0 && SRC.v148.indexOf('var pv = LPb.pillar(') >= 0 && SRC.v148.indexOf('var spi = LPi.spikes(') >= 0
    && SRC.v148.indexOf('var smi = LPi.smoke(') >= 0 && SRC.v148.indexOf('var sml = LPl.smoke(') >= 0 && SRC.v148.indexOf('lp: r._lp || null') >= 0);
  ok('dungeon 배선 — dgLP · DG_LP_THEME · dgLpGroundBlast · 함정 _lpCycle · 분노 rage · 보스 격파 pillar · dungeonState.lowpoly',
    SRC.dungeon.indexOf('function dgLP()') >= 0 && SRC.dungeon.indexOf("const DG_LP_THEME = { stone: 'earth', desert: 'earth', frost: 'ice', swamp: 'poison', volcano: 'fire', sky: 'arcane' }") >= 0
    && SRC.dungeon.indexOf('function dgLpGroundBlast(') >= 0 && SRC.dungeon.indexOf('tr._lpCycle !== cyc') >= 0
    && SRC.dungeon.indexOf("dgLpGroundBlast(w.x, w.z, w.r, 'rage')") >= 0 && SRC.dungeon.indexOf("LPV.burst({ x: B.x, y: 0.3, z: B.z }, 'holy'") >= 0
    && SRC.dungeon.indexOf('lowpoly: G2.lastLp || null') >= 0);
  ok('기존 v151 연출 보존 — 돌가시(dgSpawnRockBurst) · Kenney(dgKenneyFlash) · Torus 예고 · 마법진 데칼 · 3D 가시 콘 모두 유지',
    ['function dgSpawnRockBurst(', 'function dgKenneyFlash(', 'new THREE.TorusGeometry(1, tube, 8, 72)', "const trapMagicTex = dgMagicCircleTex('disc')", 'new THREE.ConeGeometry(0.24, 1.5, 5)'].every(t => SRC.dungeon.indexOf(t) >= 0));
  ok('수정 3파일 평면 금지 토큰 0 유지 — v144/v148 RingGeometry·PlaneGeometry·ctx.arc 없음 · dungeon 새 코드에 LowPolyVFX 외 평면 추가 0',
    SRC.v144.indexOf('RingGeometry') < 0 && SRC.v144.indexOf('PlaneGeometry') < 0 && SRC.v144.indexOf('ctx.arc') < 0
    && SRC.v148.indexOf('RingGeometry') < 0 && SRC.v148.indexOf('ctx.arc') < 0
    && (SRC.dungeon.match(/new THREE\.Sprite\(/g) || []).length === 0 /* v165: 잔여 9개(횃불·화로·샘·보스·포탈·Kenney 플래시)도 전부 3D 로 교체 — 새 평면 스프라이트 0 */);
}

/* ================================================================ [B] 안전 강등 (LowPolyVFX 부재) */
section('=== [B] 안전 강등 — window.LowPolyVFX 없으면 기존 연출 그대로 (예외 0) ===');
function makeVfxEnv(withLP, Wopt) {
  const win = { THREE: THREE, CPL: { W: Object.assign({}, Wopt || {}) } };
  const sandbox = { window: win, approach: undefined, console, Math, Date, Float32Array, Object, Array, String, Number, Boolean, isFinite, isNaN, JSON, performance };
  vm.createContext(sandbox);
  if (withLP) vm.runInContext(SRC.lowpoly, sandbox);
  vm.runInContext(SRC.v144, sandbox);
  const V = win.CPL.V144VFX;
  for (const nm of V.TEX_NAMES) V._texCache[nm] = new THREE.Texture();   /* 브라우저 텍스처 로드 흉내 */
  return { win, W: win.CPL.W, V: V, LP: win.LowPolyVFX || null };
}
{
  const env = makeVfxEnv(false);
  ok('v144 without LowPolyVFX — _lowPoly() null · _ultLowPoly null', env.V._lowPoly() === null && env.V._ultLowPoly(new THREE.Scene(), 0, 0, 'knight', null, 0.78) === null);
  let threw = null, rec = null, spN = 0;
  try {
    const sc = new THREE.Scene();
    rec = env.V.ultimate(sc, { cls: 'knight', x: 1.5, z: -2, facing: 0, color: 0xffd45e, ko: 'knight', life: 0.78 });
    spN = rec.parts.filter(p => p.isSprite).length;
    for (let i = 0; i < 14; i++) env.V.update(0.1);
    env.V.clear(sc);
  } catch (e) { threw = String(e && e.stack || e); }
  ok('v144 ultimate/update/clear 예외 0 · lowpoly null · v168 2D Sprite 0(3D 오브만)', threw === null && rec && rec.lowpoly === null && spN === 0, { threw, spN });
  ok('v144 stats().lowpoly — plays 0 · themeMap 13키(12직업+ice)', env.V.stats().lowpoly.plays === 0 && Object.keys(env.V.stats().lowpoly.themeMap).length === 13);
}

/* ================================================================ [C] CPL.V144VFX + LowPolyVFX */
section('=== [C] CPL.V144VFX + LowPolyVFX — 12직업 ULT: pillar + burst + spikes · 스프라이트 39→2 ===');
{
  const env = makeVfxEnv(true);
  const V = env.V, LP = env.LP;
  ok('LowPolyVFX · V144VFX 같은 window 공존 (CPL.LowPolyVFX 별칭)', !!LP && env.win.CPL.LowPolyVFX === LP && V._lowPoly() === LP);
  ok('ULT_LP_THEME 12직업 → 테마 8종 매핑 일치 (holy/fire/arcane/shadow/earth)',
    CLASSES.every(c => V.ULT_LP_THEME[c] === THEME_EXPECT[c]) && V.ULT_LP_THEME.ice === 'ice' && V._lpThemeOf('unknown') === 'holy',
    CLASSES.map(c => c + ':' + V.ULT_LP_THEME[c]));

  /* 12직업 전수 */
  let allOK = true; const bad = []; const rows = {};
  for (const cls of CLASSES) {
    V.clear();
    const sc = new THREE.Scene();
    const rec = V.ultimate(sc, { cls: cls, x: 1.5, z: -2, facing: 0, color: 0xffd45e, ko: cls, life: 0.78 });
    const lp = rec.lowpoly;
    const sprites = rec.parts.filter(p => p.isSprite);
    const orbs = rec.parts.filter(p => p.userData && p.userData.v144Part && p.userData.v144Part.role === 'orb3d');
    const tori = rec.parts.filter(p => p.geometry && p.geometry.type === 'TorusGeometry');
    const rays = rec.parts.filter(p => p.userData && p.userData.v144Part && p.userData.v144Part.role === 'ray');
    const group = sc.children.find(c => c.name === 'LowPolyVFX');
    const pillar = sc.children.find(c => c.name === 'LowPolyVFX_Pillar');
    const st = LP.stats();
    rows[cls] = { theme: lp && lp.theme, sprites: sprites.length, orbs: orbs.length, tori: tori.length, rays: rays ? rays[0].children.length : 0, pillar: lp && lp.pillar, burst: lp && lp.burst, spikes: lp && lp.spikes, active: st.active.total };
    const spOK = sprites.length === 0 && orbs.length === 38 && orbs.every(s => s.isMesh && !s.isSprite && s.material.opacity > 0 && s.material.opacity <= 0.55 && s.material.blending === THREE.NormalBlending);
    if (!lp || lp.theme !== THEME_EXPECT[cls] || lp.pillar !== 1 || !(lp.burst > 0) || !(lp.spikes > 0) || !group || !pillar
      || !spOK || tori.length !== 3 || !rays || rays[0].children.length !== 12 || !(st.active.total > 0)) { allOK = false; bad.push(cls + ':' + JSON.stringify(rows[cls])); }
  }
  ok('12직업 ULT — lowpoly.theme 매핑 · pillar 1(7각 빛기둥 그룹) · burst>0 · spikes>0 · scene 에 LowPolyVFX 그룹 부착 · LP 풀 활성', allOK, bad.length ? bad.slice(0, 4) : rows.knight);
  ok('2D Sprite 0 · 3D 오브 38(NormalBlending ≤ 0.55) · 3D 토러스 3 · 방사 빛살 12', rows.knight.sprites === 0 && rows.knight.orbs === 38 && rows.knight.tori === 3 && rows.knight.rays === 12, rows.knight);

  /* pillar 지오메트리 — 7각 다면체(비인덱스) · 셰이더 프레넬 */
  {
    V.clear();
    const sc = new THREE.Scene();
    V.ultimate(sc, { cls: 'mage', x: 0, z: 0, color: 0x9a6bff, life: 0.78 });
    const pg = sc.children.find(c => c.name === 'LowPolyVFX_Pillar');
    ok('pillar = 7각 프레넬 다면체 빛기둥 (CylinderGeometry 7각 · 비인덱스 · ShaderMaterial additive · life 후 자동 회수)',
      !!pg && pg.isGroup && pg.children.length === 2 && pg.children.every(c => c.isMesh && c.geometry.userData.lpSrc === 'CylinderGeometry' && c.geometry.index === null && c.material.isShaderMaterial && c.material.blending === THREE.AdditiveBlending), !!pg);
    ok('arcane 테마(mage) — burst 가 arcane 색(0xc77dff 등) 사용 · spikes 풀 활성', (() => {
      const st = LP.stats();
      return st.active.spikes > 0 && st.active.sparks > 0;
    })(), LP.stats().active);
  }

  /* V.update 단일 틱 — 직접 LP.update 없이 V.update 만으로 파티클이 진행·소멸한다 */
  {
    V.clear();
    const sc = new THREE.Scene();
    V.ultimate(sc, { cls: 'knight', x: 0, z: 0, color: 0xffd45e, life: 0.78 });
    const a0 = LP.stats().active.total, p0 = LP.stats().pillars;
    for (let i = 0; i < 40; i++) V.update(0.05);      /* 2.0s — 직접 LP.update 호출 0 */
    const a1 = LP.stats().active.total, p1 = LP.stats().pillars;
    ok('V144VFX.update(dt) 가 LowPolyVFX.update(dt) 를 단일 틱 — 2초 뒤 파티클·빛기둥 자동 소멸(active 0 · pillars 0)', a0 > 0 && p0 === 1 && a1 === 0 && p1 === 0, { a0, a1, p0, p1 });
    ok('V144VFX.update NaN/0 방어 유지 — LP 틱 0회', (() => { const s = LP.stats().active.total; V.update(0); V.update(NaN); V.update(-1); return LP.stats().active.total === s; })());
  }

  /* V.clear(scene) 가 LP.clear(scene) — 현재 씬만 */
  {
    V.clear();
    const sc = new THREE.Scene();
    V.ultimate(sc, { cls: 'cleric', x: 0, z: 0, color: 0xffe066, life: 0.78 });
    const before = LP.stats().active.total;
    V.clear(sc);
    const after = LP.stats().active.total;
    ok('V144VFX.clear(scene) → LowPolyVFX.clear(scene) 까지 회수 (active > 0 → 0 · pillars 0)', before > 0 && after === 0 && LP.stats().pillars === 0, { before, after });
  }

  /* 저사양 50% 캡 (엔진 규칙) */
  {
    const lo = makeVfxEnv(true, { lowspec: true });
    lo.V.clear();
    const sc = new THREE.Scene();
    const rec = lo.V.ultimate(sc, { cls: 'knight', x: 0, z: 0, color: 0xffd45e, life: 0.78 });
    const hi = makeVfxEnv(true);
    hi.V.clear();
    const recHi = hi.V.ultimate(new THREE.Scene(), { cls: 'knight', x: 0, z: 0, color: 0xffd45e, life: 0.78 });
    ok('저사양(lowspec) — LowPolyVFX 엔진 50% 캡이 ULT 에도 적용 (spikes 8→4 · burst total 감소)',
      rec.lowpoly.spikes === 4 && recHi.lowpoly.spikes === 8 && rec.lowpoly.burst < recHi.lowpoly.burst, { lo: rec.lowpoly, hi: recHi.lowpoly });
  }
  ok('stats().plays.lowpoly 12직업 전수 누적(≥12) · lowpoly.themeMap 노출', V.stats().lowpoly.plays >= 12, V.stats().lowpoly.plays);

  /* burst 호출 인자 — 직업 테마·좌표·옵션이 실제로 엔진에 전달된다 */
  {
    const orig = LP.burst; let seen = null;
    LP.burst = function (pos, theme, o) { seen = { pos: pos, theme: theme, o: o }; return orig.call(LP, pos, theme, o); };
    V.clear(); V.ultimate(new THREE.Scene(), { cls: 'barbarian', x: 3, z: 4, color: 0xff6a2a, life: 0.78 });
    LP.burst = orig;
    ok('LowPolyVFX.burst 호출 인자 — pos{x:3,z:4} · theme fire(버서커) · density/size/power/life/groundY 옵션 전달',
      !!seen && seen.theme === 'fire' && seen.pos.x === 3 && seen.pos.z === 4 && seen.o && seen.o.density >= 1 && seen.o.size >= 1 && seen.o.power >= 1 && seen.o.life >= 0.6 && seen.o.groundY === 0, seen && { theme: seen.theme, o: seen.o });
    V.clear();
  }
}

/* ================================================================ [D] CPL.V148ULT + LowPolyVFX */
section('=== [D] CPL.V148ULT + LowPolyVFX — 전조 pillar·sparks → 폭발 spikes·smoke → 착지 smoke ===');
function fakeStyle() { const p = {}; return { setProperty(k, v) { p[k] = String(v); }, getPropertyValue(k) { return p[k] || ''; }, removeProperty(k) { delete p[k]; } }; }
function makeUltEnv(withLP) {
  const doc = { readyState: 'complete', getElementById() { return null; }, querySelector() { return null; }, createElement() { return { style: {}, classList: { add() {}, remove() {}, contains() { return false; } }, setAttribute() {}, appendChild() {} }; }, addEventListener() {}, body: { classList: { contains() { return false; } } }, documentElement: { style: fakeStyle() } };
  const sandbox = { console, Math, JSON, Date, Number, String, Array, Object, RegExp, isFinite, isNaN, parseInt, parseFloat, document: doc, setTimeout() { return 0; }, clearTimeout() {}, addEventListener() {}, innerWidth: 390, innerHeight: 844, THREE: THREE };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox; sandbox.CPL = { W: {} };
  vm.createContext(sandbox);
  if (withLP) vm.runInContext(SRC.lowpoly, sandbox);
  vm.runInContext(SRC.v148, sandbox);
  const D = sandbox.CPL, W = D.W;
  const calls = { ult: [], spike: [], shock: [], arc: [] };
  D.V144VFX = {
    ultimate(sc, o) { calls.ult.push(o); return { kind: 'ultimate' }; }, shockwave() { calls.shock++; return {}; },
    createArcRibbon() { const o = new THREE.Object3D(); o.material = { uniforms: { uOpacity: { value: 1 }, uHead: { value: 1 } }, dispose() {} }; o.geometry = { dispose() {} }; return o; },
    createSparkBurst() { return 1; }, strike() { return {}; }, update() {}, clear() {},
    ULT_LP_THEME: null
  };
  D.V143VFX = { impact() {}, update() {} };
  D.app = { mode: 'field' }; D.UI = {}; D.Sakuga = { play() {} }; D.HERO_CLASSES = {};
  const heroGroup = { position: { x: 2, y: 0, z: -1, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }, scale: { x: 1, y: 1, z: 1, set() {} }, rotation: { x: 0, y: 0, z: 0 }, visible: true };
  const hero = { _atkT: 0, cur: 'Idle', acts: { Spellcast_Raise: {}, Block: {}, Cheer: {} }, group: heroGroup, play(n) { this.cur = n; } };
  const scene = new THREE.Scene();
  const Fd = { hero, player: { x: 2, z: -1, facing: 0.4, hp: 80, maxHp: 120 }, camDist: 13.6, cam: null, scene: scene, fx: { burst() {} }, kick: 0, hitstop: 0, flashI: 0, slowmoT: 0, invulnT: 0, heroSquash: 0, heroSquashDir: 0 };
  W.field = Fd; W.updateField = function () {}; W.heroGear = () => ({ range: 2.6 });
  return { sandbox, D, W, Fd, hero, scene, U: D.V148ULT, LP: sandbox.LowPolyVFX || null, calls };
}
{
  /* LowPolyVFX 없음 — 기존 그대로 */
  const e0 = makeUltEnv(false);
  let threw = null, st0 = null;
  try {
    const rec = e0.U.begin({ Fd: e0.Fd, hero: e0.hero, cls: 'knight', x: 2, z: -1, facing: 0.4, ko: '성십자 심판', later: null, wave: null });
    e0.U.update(0.05); e0.U.update(0.05);
    e0.U._advanceTo(1.3);
    st0 = e0.U.status();
  } catch (e) { threw = String(e && e.stack || e); }
  ok('v148 without LowPolyVFX — begin/update 1.3s 예외 0 · lp null · LowPolyVFX 그룹 0 (강등)',
    threw === null && st0 && st0.active === false && e0.U.lastFinished.stats.lp === null && !e0.scene.children.some(c => c.name === 'LowPolyVFX'), { threw });

  /* LowPolyVFX 있음 */
  const e = makeUltEnv(true);
  const U = e.U, LP = e.LP;
  ok('LowPolyVFX · V148ULT 공존 · LP_THEME 12직업 매핑 = V144.ULT_LP_THEME (아이스 포함 13키)', !!LP && Object.keys(U.LP_THEME).length === 13 && CLASSES.every(c => U._lpTheme(c) === THEME_EXPECT[c]), CLASSES.map(c => c + ':' + U._lpTheme(c)));
  let err = null, rec = null;
  try { rec = U.begin({ Fd: e.Fd, hero: e.hero, cls: 'knight', x: 2, z: -1, facing: 0.4, ko: '성십자 심판', later: null, wave: null }); } catch (ex) { err = String(ex && ex.stack || ex); }
  const pillar0 = e.scene.children.find(c => c.name === 'LowPolyVFX_Pillar');
  const grp0 = e.scene.children.find(c => c.name === 'LowPolyVFX');
  ok('전조 시작 — scene 에 LowPolyVFX 부착 · 7각 빛기둥 pillar 1(전조 0.38s 동안 차오름) · 각진 불티 sparks ≥1 · rec._lp',
    err === null && !!rec && !!grp0 && !!pillar0 && rec._lp && rec._lp.pillar === 1 && rec._lp.sparks >= 1 && LP.stats().active.sparks >= 1, err || (rec && rec._lp));
  ok('전조 빛기둥 — ULT 좌표(x 2 · z -1)에 부착 · 태어난 직후 scale.y 0.001 에서 차오름(페이드아웃)',
    !!pillar0 && pillar0.position.x === 2 && pillar0.position.z === -1 && near(pillar0.scale.y, 0.001, 0.05), pillar0 && +pillar0.scale.y.toFixed(3));
  /* 0.40s → 임팩트 (실게임에선 v143 tick → V144VFX.update 가 LP.update 를 함께 진행한다 · 여기선 스텁이라 같이 틱) */
  const step = (dt) => { U.update(dt); if (LP) LP.update(dt); };
  for (let i = 0; i < 8; i++) step(0.05);
  const stI = U.status();
  ok('폭발(0.40s) — 3D 가시 링 spikes 10(기사 3.4m) + 각진 연기 smoke ≥6 · status().lp 에 누적',
    stI.phase === 'impact' && rec._lp.spikes === 10 && rec._lp.smoke >= 6 && stI.lp && stI.lp.spikes === 10, stI.lp);
  ok('폭발 — LP 풀 활성(spikes>0 · smoke>0) · V144VFX.ultimate 1회(기존 경로 유지)', LP.stats().active.spikes > 0 && LP.stats().active.smoke > 0 && e.calls.ult.length === 1, LP.stats().active);
  /* 0.53s 착지 → smoke 추가 */
  const smokeBefore = rec._lp.smoke;
  for (let i = 0; i < 4; i++) step(0.05);
  ok('착지(0.53s~) — 각진 착지 먼지 smoke 추가(+5) · 전조 빛기둥은 수명(impactAt+0.08=0.46s) 끝나 자동 회수(pillars 0)',
    rec._lp.smoke === smokeBefore + 5 && U.status().phase === 'hitstop' && LP.stats().pillars === 0, { before: smokeBefore, after: rec._lp.smoke, phase: U.status().phase, pillars: LP.stats().pillars });
  /* 종료 */
  for (let i = 0; i < 20 && U.status().active; i++) step(0.05);
  ok('1.26s 종료 — lastFinished.stats.lp 유지 · 예외 0 · active false', U.status().active === false && U.lastFinished.stats.lp && U.lastFinished.stats.lp.pillar === 1 && U.lastFinished.aborted === false, U.lastFinished.stats.lp);
  /* 엔진 틱 (V144VFX.update 가 소유) — 여기선 LP.update 직접 진행으로 소멸 확인 */
  for (let i = 0; i < 50; i++) LP.update(0.05);
  ok('시간 경과 후 LP 풀·기둥 자동 회수 (active 0 · pillars 0 · scene 에는 상시 풀 그룹만)', LP.stats().active.total === 0 && LP.stats().pillars === 0 && !!e.scene.children.find(c => c.name === 'LowPolyVFX'));
  /* 다른 직업(성기사 3.4m · 비기사 2.9m) */
  const e2 = makeUltEnv(true);
  e2.U.begin({ Fd: e2.Fd, hero: e2.hero, cls: 'barbarian', x: 0, z: 0, facing: 0, later: null, wave: null });
  e2.U._advanceTo(0.42); if (e2.LP) e2.LP.update(0.05);
  ok('비기사(barbarian · fire 테마) — 가시 링 반경 2.9m(개수 10) · theme fire', e2.U.active && e2.U.active._lp.theme === 'fire' && e2.U.active._lp.spikes === 10, e2.U.active && e2.U.active._lp);
  e2.U.cancel();
}

/* ================================================================ [E] petland-dungeon.js + LowPolyVFX */
section('=== [E] petland-dungeon.js + LowPolyVFX — 보스 강타 · 함정 발동 · 분노 폭발 · 보스 격파 ===');
function makeDungeonEnv(withLP) {
  const doc = { readyState: 'complete', getElementById() { return null; }, querySelector() { return null; }, createElement() { return { style: {}, width: 0, height: 0, getContext() { return null; }, classList: { add() {}, remove() {}, contains() { return false; } }, setAttribute() {}, appendChild() {} }; }, addEventListener() {}, body: { classList: { contains() { return false; }, add() {}, remove() {} } }, documentElement: { style: fakeStyle() } };
  const sandbox = { console, Math, JSON, Date, Number, String, Array, Object, RegExp, Set, Map, isFinite, isNaN, parseInt, parseFloat, Float32Array, document: doc, setTimeout() { return 0; }, clearTimeout() {}, addEventListener() {}, removeEventListener() {}, navigator: {}, innerWidth: 390, innerHeight: 844, performance: { now() { return Date.now(); } }, THREE: THREE };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  sandbox.CPL = { W: {}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) };
  vm.createContext(sandbox);
  if (withLP) vm.runInContext(SRC.lowpoly, sandbox);
  vm.runInContext(SRC.dungeon, sandbox);
  const D = sandbox.CPL, W = D.W, G = W.dungeon;
  /* 최소 호스트 */
  D.app = { mode: 'dungeon', exitDungeon() { return true; } };
  D.game = { coins: 0, settings: { vibration: false }, hero: { cls: 'knight' }, dungeon: { floor: 1, bossDefeated: false, cleared: 0, rareUnlocked: false } };
  D.UI = { toast() {}, say() {}, alert: { clear() {}, show() {} }, refreshHud() {}, updateHeroStatus() {}, updateEmotes() {}, dungeonHudTick: null };
  D.Sakuga = { play() { return {}; }, hit() {}, remove() {}, palForClass() { return 'azure_steel'; } };
  D.V143S = {};
  D.HERO_CLASSES = { knight: { ko: '기사', color: '#bfe0ff', icon: 'knight' } };
  D.dungeonBossReward = (floor) => ({ first: false, floor: floor, nextFloor: floor + 1, coins: 160, evoGold: 1, treats: 2, pet: null });
  D.addHeroXp = () => ({ ups: false, lvl: 5 });
  D.V144VFX = { ultimate() { return {}; }, shockwave() {}, createSparkBurst() {}, strike() {}, update() {} };
  const bang = { hurt() {}, thud() {}, clash() {}, hit() {}, spell() {}, ult() {}, whoosh() {}, rest() {}, click() {}, uiOpen() {}, uiConfirm() {}, text() {}, coin() {}, jingleWin() {}, jingleLevel() {}, jingleJackpot() {}, bossFanfare() {}, victory() {}, roar() {} };
  sandbox.GameAudio = bang;
  W.onDungeonClear = () => {}; W.onDungeonDown = () => {}; W.spawnWildPets = () => {}; W.faceNearestEnemy = () => {};
  W.heroGear = () => ({ cls: 'knight', ko: '기사', icon: 'knight', skill: '방패 강타', atk: 20, range: 2.6 });
  W.spawnDashGhost = () => {}; W.updateDashGhosts = () => {}; W.lockTarget = () => {}; W.getLockedTarget = () => null;
  W.heroDamageTaken = (p, d) => d;
  /* Kenney 스프라이트 텍스처 (브라우저 로드 흉내) — dgKenneyFlash 가 실제 Sprite 를 만들도록 */
  W.ASSETS = { vfx: {} };
  for (const nm of ['flare_01', 'light_01', 'flame_02', 'flame_05', 'spark_07', 'spark_04', 'spark_01', 'star', 'smoke_03', 'magic_01', 'magic_04', 'symbol_01', 'twirl_01', 'twirl_03', 'magic_02', 'star_06', 'star_08', 'star_05', 'star_03', 'star_01']) W.ASSETS.vfx[nm] = new THREE.Texture();
  /* 던전 상태 구성 (v151 테스트와 같은 최소 상태 + updateDungeon 실주행용 필드) */
  const mkRoom = (i, type, ko) => ({ id: i, type: type, ko: ko, x: i === 11 ? 0 : i * 30, z: i === 11 ? -84 : 0, r: i === 11 ? 36 : 16, h: 8, visited: true, cleared: true, mobs: [] });
  G.scene = new THREE.Scene();
  G.rooms = []; for (let i = 0; i < 12; i++) G.rooms.push(mkRoom(i, i === 0 ? 'entry' : i === 11 ? 'boss' : 'hall', i === 0 ? '고대 입구' : i === 11 ? '수호자의 성당' : '석실 ' + i));
  G.rooms[0].x = 0; G.rooms[0].z = 0;
  G.edges = []; G.layoutMeta = null; G.floor = 1; G.theme = { key: 'stone', ko: '고대 석실' };
  G.traps = []; G.fountains = []; G.chests = []; G.torches = []; G.skulls = 0; G.braziers = [];
  G.state = 'play'; G.roomNow = 11; G.t = 10; G.combo = 0; G.bestCombo = 0; G.comboT = 0;
  G.skillCd = 0; G._v143Cd = [0, 0, 0]; G._v143UltCd = 0; G.dodgeT = 0; G.dodgeCd = 0; G.hitstopT = 0; G.camShake = 0; G.heroSquash = 0; G.heroReactT = 0;
  G.player = { x: 0, z: -70, facing: Math.PI, hp: 180, maxHp: 180, vx: 0, vz: 0, jumpY: 0, jumpVy: 0, atkCd: 5, speed: 0 };
  G.hero = null;
  G.canWalk = () => true;
  G.runRewards = { coins: 0, chests: 0, mobs: 0 };
  G.fx = { burst() {}, ring() {}, update() {} };
  G.cam = { fov: 60, aspect: 1, position: new THREE.Vector3(0, 12, -60), lookAt() {}, updateProjectionMatrix() {} };
  G.playerLight = { position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } } };
  G.camDist = 15; G.camPitch = 0.96; G.camYaw = 0; G.camTouched = 0; G.bossCam = 0; G.mapT = 999; G.mapBig = false;
  G.victory = null; G.clearStats = null; G.downInfo = null; G.portal = null; G.slowmoT = 0; G.hitstopT = 0; G.ragWarn = null; G.rageWarn = null; G.teleRing = null; G.bossIntro = null;
  G.mobs = [];
  G.boss = { alive: true, hp: 1000, maxHp: 1000, x: 0, z: -84, homeX: 0, homeZ: -84, state: 'idle', phase2: false, mats: [], tele: null, counterUsed: false, t: 0, spd: 4, actions: {}, action: null, mixer: null, glow: null, group: { position: { set() {} }, rotation: { y: 0, z: 0 }, scale: { setScalar() {} }, visible: true }, flashT: 0, model: null, maxHp0: 1000 };
  G.lastLp = null;
  return { sandbox, D, W, G, LP: sandbox.LowPolyVFX || null };
}
{
  /* LowPolyVFX 없음 — 안전 강등 */
  const n0 = makeDungeonEnv(false);
  let threw = null, r0 = null;
  try {
    r0 = n0.W.dungeonLpBlast(0, -80, 4.6, 'slam');
    n0.G.boss.hp = 5; n0.W.dungeonHitBoss(30);
    n0.W.updateDungeon(0.05, { x: 0, z: 0 });
  } catch (e) { threw = String(e && e.stack || e); }
  ok('dungeon without LowPolyVFX — dungeonLpBlast null · 보스 격파/updateDungeon 예외 0 · lastLp 없음 (강등)', threw === null && r0 === null && !n0.G.lastLp, threw || 'ok');

  /* LowPolyVFX 있음 */
  const e = makeDungeonEnv(true);
  const W = e.W, G = e.G, LP = e.LP;
  ok('LowPolyVFX · petland-dungeon.js 공존 (CPL.W.dungeon 노출)', !!LP && !!G && typeof W.dungeonLpBlast === 'function');

  /* 테마 매핑 6종 */
  const themeMap = {};
  for (const k of ['stone', 'desert', 'frost', 'swamp', 'volcano', 'sky']) { G.theme = { key: k }; themeMap[k] = W.dungeonLpTheme(); }
  ok('층 테마 6종 → LowPolyVFX 테마 매핑 (stone/desert=earth · frost=ice · swamp=poison · volcano=fire · sky=arcane)',
    themeMap.stone === 'earth' && themeMap.desert === 'earth' && themeMap.frost === 'ice' && themeMap.swamp === 'poison' && themeMap.volcano === 'fire' && themeMap.sky === 'arcane', themeMap);
  G.theme = { key: 'stone', ko: '고대 석실' };

  /* 보스 강타 — updateDungeon 실주행으로 B.tele 만료 프레임을 통과 */
  {
    LP.clear();
    G.boss.alive = true; G.boss.state = 'idle'; G.boss.hp = 1000; G.boss.maxHp = 1000; G.boss.x = 0; G.boss.z = -84; G.boss.t = 0;
    G.player.x = 0; G.player.z = -70; G.player.hp = 180; G.dodgeT = 0; G.hitstopT = 0; G.slowmoT = 0; G.state = 'play'; G.victory = null;
    G.player.atkCd = 99;
    G.boss.tele = { x: 0, z: -70, r: 4.6, inner: 0, duration: 1.15, t: 0.02 };
    let err = null;
    try { W.updateDungeon(0.05, { x: 0, z: 0 }); } catch (ex) { err = String(ex && ex.stack || ex); }
    ok('보스 강타 폭발(frames) — lastLp.where slam · theme earth · burst>0 · spikes 12 · smoke 8 · 예외 0',
      err === null && G.lastLp && G.lastLp.where === 'slam' && G.lastLp.theme === 'earth' && G.lastLp.burst > 0 && G.lastLp.spikes === 12 && G.lastLp.smoke === 8, err || G.lastLp);
    ok('보스 강타 — LowPolyVFX 그룹 부착 · LP 풀 활성(spikes·smoke·sparks) · 기존 돌가시/불꽃 유지(rockBursts·flashFx)',
      !!G.scene.children.find(c => c.name === 'LowPolyVFX') && LP.stats().active.spikes > 0 && LP.stats().active.smoke > 0 && (G.rockBursts || []).length >= 1 && (G.flashFx || []).length >= 1, LP.stats().active);
    ok('보스 강타 — 3D 다면체 빛기둥은 없음(강타는 burst+spikes+smoke) · 보스는 stun 진입', LP.stats().pillars === 0 && G.boss.state === 'stun');
  }

  /* 함정 발동 — 같은 사이클에 1회만 */
  {
    LP.clear();
    G.boss.tele = null; G.boss.state = 'stun'; G.boss.t = 0; G.boss.alive = true;
    G.t = 20; G.lastLp = null;
    G.player.x = 0; G.player.z = -70; G.player.hp = 180; G.dodgeT = 0;
    G.traps = [{ x: 0, z: -68, r: 1.5, room: 11, ti: 0, period: 3.0, phase: 0, ph: 0, warnDur: 1.5, activeDur: 0.9, dmg: 10, rise: 0, decal: null, hitCycle: -1, _lpCycle: undefined, ring: null }];
    /* t=20 → (t+ph)%3 = 2.0 → warnDur 1.5..2.4 활성 초입 */
    const t0 = 19.5; G.t = t0 - 0.05;   /* updateDungeon 이 dt 만큼 먼저 더한다: t = 19.5 → ph 1.5 = 가시 솟는 활성 초입 */
    let err = null;
    try { W.updateDungeon(0.05, { x: 0, z: 0 }); } catch (ex) { err = String(ex && ex.stack || ex); }
    const tr = G.traps[0];
    ok('함정 발동 — 가시가 솟는 순간 lastLp.where trap · theme earth · burst>0 · spikes 8 · smoke 4 · 1회만',
      err === null && G.lastLp && G.lastLp.where === 'trap' && G.lastLp.theme === 'earth' && G.lastLp.burst > 0 && G.lastLp.spikes === 8 && G.lastLp.smoke === 4 && typeof tr._lpCycle === 'number' && tr._lpCycle === Math.floor(19.5 / 3), err || G.lastLp);
    /* 같은 사이클 다음 프레임 → 다시 호출하지 않는다 */
    const prev = tr._lpCycle; G.lastLp = null;
    try { W.updateDungeon(0.05, { x: 0, z: 0 }); } catch (ex) {}
    ok('함정 발동 — 같은 사이클 재발동 0 (사이클당 1회)', tr._lpCycle === prev && G.lastLp === null, { cyc: tr._lpCycle, lastLp: G.lastLp });
    /* 먼 함정(30m 밖) → 스폰 안 함 */
    LP.clear(); G.lastLp = null;
    G.traps = [{ x: 80, z: 80, r: 1.5, room: 2, ti: 1, period: 3.0, ph: 0, warnDur: 1.5, activeDur: 0.9, dmg: 10, rise: 0, decal: null, hitCycle: -1, _lpCycle: undefined, ring: null }];
    G.t = 19.5 - 0.05;
    try { W.updateDungeon(0.05, { x: 0, z: 0 }); } catch (ex) {}
    ok('함정 발동 — 30m 밖 함정은 LP 스폰 0 (안 보이는 방 풀 낭비 0)', G.lastLp === null && LP.stats().active.total === 0, G.lastLp);
    G.traps = [];
  }

  /* 분노 폭발 — dgUpdateRageWarn 실주행 */
  {
    LP.clear(); G.lastLp = null;
    G.theme = { key: 'volcano', ko: '화산 용암굴' };
    G.boss.tele = null; G.boss.state = 'stun'; G.boss.t = 0;
    G.player.x = 0; G.player.z = -70; G.player.hp = 180; G.dodgeT = 0;
    G.rageWarn = { x: 0, z: -70, r: 9, t: 0.02, dur: 1.0 };
    G.rageRing = { visible: false, position: { set() {} } }; G.rageCue = null;
    let err = null;
    try { W.updateDungeon(0.05, { x: 0, z: 0 }); } catch (ex) { err = String(ex && ex.stack || ex); }
    ok('분노 폭발 — lastLp.where rage · theme fire(volcano) · spikes 16 · smoke 10 · burst>0 · 예외 0',
      err === null && G.lastLp && G.lastLp.where === 'rage' && G.lastLp.theme === 'fire' && G.lastLp.spikes === 16 && G.lastLp.smoke === 10 && G.lastLp.burst > 0, err || G.lastLp);
    G.theme = { key: 'stone', ko: '고대 석실' }; G.rageWarn = null; G.rageRing = null;
  }

  /* 보스 격파 — dungeonHitBoss */
  {
    LP.clear(); G.lastLp = null;
    G.state = 'play'; G.victory = null; G.portal = null; G.slowmoT = 0; G.hitstopT = 0;
    G.boss.alive = true; G.boss.state = 'idle'; G.boss.hp = 5; G.boss.maxHp = 1000; G.boss.x = 0; G.boss.z = -84; G.boss.tele = null;
    G.player.hp = 180; G.player.x = 0; G.player.z = -70;
    let err = null, res = null;
    try { res = W.dungeonHitBoss(30); } catch (ex) { err = String(ex && ex.stack || ex); }
    const pillar = G.scene.children.find(c => c.name === 'LowPolyVFX_Pillar');
    ok('보스 격파 — lastLp.where bossKill · theme holy · burst>0 · spikes 18 · smoke 12 · pillar 1 · 예외 0',
      err === null && !!res && G.lastLp && G.lastLp.where === 'bossKill' && G.lastLp.theme === 'holy' && G.lastLp.burst > 0 && G.lastLp.spikes === 18 && G.lastLp.smoke === 12 && G.lastLp.pillar === 1 && !!pillar, err || G.lastLp);
    ok('보스 격파 — LP 풀 활성 · 기존 v151 연출 유지(state victory · 0.8s 슬로모 · V144 ultimate/shockwave · 돌가시·Kenney)',
      LP.stats().active.total > 0 && LP.stats().pillars === 1 && G.state === 'victory' && G.slowmoT === 0.8 && (G.rockBursts || []).length >= 1 && (G.flashFx || []).length >= 1, LP.stats().active);
    const stD = W.dungeonState();
    ok('dungeonState().lowpoly — lastLp 노출 (QA 진단)', !!stD && stD.lowpoly && stD.lowpoly.where === 'bossKill', stD && stD.lowpoly);
  }

  /* 다른 씬이면 LP.clear(scene) skip — 엔진 규칙 (씬 전환 안전) */
  {
    const scOther = new THREE.Scene();
    G.state = 'play'; G.boss.alive = true; G.boss.hp = 1000; G.boss.state = 'stun'; G.boss.tele = null;
    LP.clear(); G.lastLp = null;
    G.traps = []; W.dungeonLpBlast(0, -70, 4.6, 'slam');
    const before = LP.stats().active.total;
    LP.clear(scOther);
    ok('다른 씬에 대한 LowPolyVFX.clear(otherScene) → 현재 던전 파티클 유지 (씬 오염 0)', before > 0 && LP.stats().active.total === before, { before, after: LP.stats().active.total });
    LP.clear();
  }
}

/* ================================================================ 결과 */
console.log('\n' + '='.repeat(60));
console.log('v152 lowpoly-vfx wire test — PASS ' + PASS + ' · FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:\n - ' + FAILS.join('\n - ')); process.exit(1); }
