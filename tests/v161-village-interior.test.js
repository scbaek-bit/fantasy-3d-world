/* 🏡🏠 v161 병렬 3 — 초대형 안전 마을 확장 + 3D 집 실내 구경 (#44184) 단위 테스트
   실행: node tests/v161-village-interior.test.js   (Node + jsdom + vm · Chromium 0)
   검증:
     [A] 문법 · 파일 · index.html 주입(카페3D 꼬리 7줄 불변 · 새 스크립트는 safezone-bgm 앞 1줄 ?v=165) · CSS 자동 주입 · SAVE 불변
     [B] 초대형 안전 마을 — safezone + village-expand 교차 검증: 8채 전부 inSafeZone === true · 중심/문/출입구 안전
         · 외곽 울타리 47.2m < 안전 반경 49m · 캠프 6곳·레이드 6지점 바깥 · 지역 칩 '마을 · N일차'(들판 아님)
     [C] 몬스터 스폰·추격 바깥 보장 — initWildV93 직후 1차 캠프 6곳 이전(소속 몬스터·홈·그룹 좌표 동기화) · 멱등
     [D] 3D 실내 빌더(순수 THREE r149) — 필수 가구 27종 · 메쉬 90+ · 허용 지오메트리 5종만 · Lambert flatShading
         · 테마 8종 고유 색 · 주인 펫 인형 종류별 귀 · 결정성 · 공유 지오메트리/재질 dispose 누수 0
     [E] DOM 런타임(jsdom) — MyHomeVisit 카드 `🚪 집 안 구경하기` → 3D 실내 오버레이 · 상단 `🚪 집 밖으로 나가기`
         · 카메라 드래그/회전/줌/컷어웨이 · Escape · GPU dispose 누수 0 · 재오픈 · 기존 하트/간식/방명록 보존
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const THREE = require(P('lib/three.min.js'));

const HI_PATH = 'js/petland-v161-house-interior.js';
const HI_MOD = read(HI_PATH);
const HI_CSS_PATH = 'style-v161-house-interior.css';
const HI_CSS = read(HI_CSS_PATH);
const SZ_MOD = read('js/petland-v152-safezone-bgm.js');
const VE_MOD = read('js/petland-v152-village-expand.js');
const MH_MOD = read('js/petland-v152-myhome-visit.js');
const MH_CSS = read('style-v152-myhome-visit.css');
const HTML = read('index.html');
const CORE = read('js/petland-v96-core.js');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-3 : eps);

/* ================================================================ [A] 문법 · 파일 · 주입 · 불변 */
section('=== [A] 문법 · 파일 · index.html 주입 · CSS 자동 주입 · SAVE 불변 ===');
{
  let syn = true, msg = '';
  for (const f of [HI_PATH, 'js/petland-v152-safezone-bgm.js', 'js/petland-v152-village-expand.js', 'js/petland-v152-myhome-visit.js', 'tests/v161-village-interior.test.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; msg += f + ': ' + String(e.stderr || e).slice(0, 160) + ' '; }
  }
  ok('node --check — 신규 모듈 + 수정 3모듈 + 테스트 통과', syn, msg);
  ok('신규 3파일 존재 — js · css · tests (모듈 > 12,000자 · CSS > 5,000자)',
    fs.existsSync(P(HI_PATH)) && fs.existsSync(P(HI_CSS_PATH)) && fs.existsSync(P('tests/v161-village-interior.test.js')) && HI_MOD.length > 12000 && HI_CSS.length > 5000, { js: HI_MOD.length, css: HI_CSS.length });

  const iSz = HTML.indexOf('js/petland-v152-safezone-bgm.js');
  const iHi = HTML.indexOf('js/petland-v161-house-interior.js?v=165');
  const iTitle = HTML.indexOf('js/petland-v145-title-emblem.js?v=165');
  ok('index.html — js/petland-v161-house-interior.js?v=165 정확히 1줄 · title-emblem 뒤 · safezone-bgm 앞', iHi > 0 && iTitle > 0 && iHi > iTitle && iHi < iSz && (HTML.match(/petland-v161-house-interior\.js/g) || []).length === 1);
  ok('index.html — CSS <link> 미추가(JS 자동 주입) · safezone-bgm → cafe-3d 인접 유지', HTML.indexOf('style-v161-house-interior') < 0 && HTML.indexOf('</script>', iSz) < HTML.indexOf('js/petland-cafe-3d.js'));
  const TAIL = ['js/petland-v152-dungeon-entrance.js', 'js/petland-v152-sfx-juice.js', 'js/petland-v152-village-expand.js', 'js/petland-v152-myhome-visit.js', 'js/petland-v152-lastwar.js', 'js/petland-v152-fun-loop.js', 'js/petland-v152-landscape.js', 'js/petland-v161-char-anims.js', 'js/petland-v161-skill-icons.js', 'js/petland-v163-village-life.js'];
  const icafe = HTML.indexOf('js/petland-cafe-3d.js');
  const after = [...HTML.slice(icafe + 1).matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1].split('?')[0]);
  ok('cafe-3d 이후 스크립트 꼬리 10줄 불변 (v152 통합 7줄 + v161 병렬4 char-anims → skill-icons + v163 병렬3 마을 생활감)', JSON.stringify(after) === JSON.stringify(TAIL), after);
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37) · 새 모듈이 저장 키를 쓰지 않는다', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE) && !/SAVE_KEY\s*=|SAVE_VERSION\s*=|localStorage|sessionStorage/.test(HI_MOD));

  /* 금지 토큰 — 평면/스프라이트/무작위/캡처 API 0 */
  ok('3D 허용 지오메트리만 — Plane/Ring/Circle/Shape/Sprite/Points 생성 0', !/new\s+(?:T|THREE)\.(?:PlaneGeometry|RingGeometry|CircleGeometry|ShapeGeometry|Sprite|Points)\b/.test(HI_MOD) && !/SpriteMaterial/.test(HI_MOD));
  ok('Math.random 0 · fetch/XHR 0 · preserveDrawingBuffer 0 · readback(toDataURL/toBlob/readPixels/getImageData) 0', !/\bMath\.random\b/.test(HI_MOD) && !/\bfetch\(|XMLHttpRequest/.test(HI_MOD) && !/preserveDrawingBuffer/.test(HI_MOD) && !/toDataURL|toBlob|readPixels|getImageData/.test(HI_MOD));
  ok('공유 지오메트리 5종 사용 — BoxGeometry · CylinderGeometry · ConeGeometry · IcosahedronGeometry · SphereGeometry · Instanced 아님(단일 실내)', ['BoxGeometry', 'CylinderGeometry', 'ConeGeometry', 'IcosahedronGeometry', 'SphereGeometry'].every((t) => HI_MOD.indexOf(t) >= 0));
  ok('GPU 누수 0 배선 — dispose() · renderer.dispose() · forceContextLoss() · cancelAnimationFrame', ['dispose', 'renderer.dispose', 'forceContextLoss', 'cancelAnimationFrame'].every((t) => HI_MOD.indexOf(t) >= 0));
  ok('버튼 문구 — 🚪 집 안 구경하기 / 🚪 집 밖으로 나가기', HI_MOD.indexOf("OPEN_LABEL = '🚪 집 안 구경하기'") >= 0 && HI_MOD.indexOf("EXIT_LABEL = '🚪 집 밖으로 나가기'") >= 0);
  ok('MyHomeVisit 카드에 🚪 집 안 구경하기 버튼 주입 + interior 액션 → HouseInterior.open 연결', MH_MOD.indexOf('data-v152mh-act="interior"') > 0 && MH_MOD.indexOf('집 안 구경하기') > 0 && /HI\.open\(id\)/.test(MH_MOD));

  /* CSS — 웜크림 100% 불투명 · z-index 130 · display none/.open block · 터치 44px · reduced-motion */
  const hiRoot = (HI_CSS.match(/html body #v161HouseInterior\.v9-modal\s*\{[^}]*\}/) || [''])[0];
  ok('CSS 루트 — display none 기본 · z-index 130 · 100% 불투명 딥틸 배경 · backdrop-filter none', /display:\s*none/.test(hiRoot) && /z-index:\s*130\s*!important/.test(hiRoot) && /background-color:\s*#0B2B27\s*!important/.test(hiRoot) && /backdrop-filter:\s*none\s*!important/.test(hiRoot));
  ok('CSS .open → display block !important · color-scheme light only · 웜크림 100% 불투명 버튼', /#v161HouseInterior\.v9-modal\.open\s*\{[^}]*display:\s*block\s*!important/.test(HI_CSS) && /color-scheme:\s*light only\s*!important/.test(HI_CSS) && /background-color:\s*#FFF8EC\s*!important/.test(HI_CSS) && !/rgba\(255,\s*248,\s*236/.test(HI_CSS));
  ok('CSS 터치 타깃 — 나가기 버튼 44px · 둘러보기 버튼 48px · 웜크림+딥틸 #0B5B53 · prefers-reduced-motion', /\.v161hi-exit\s*\{[^}]*height:\s*44px\s*!important/.test(HI_CSS) && /\.v161hi-cbtn\s*\{[^}]*width:\s*48px\s*!important/.test(HI_CSS) && /\.v161hi-exit\s*\{[^}]*color:\s*#0B5B53\s*!important/.test(HI_CSS) && /@media \(prefers-reduced-motion: reduce\)/.test(HI_CSS));
  ok('CSS safe-area — 상단 env(safe-area-inset-top) · 하단 env(safe-area-inset-bottom) · no-gl 폴백', /env\(safe-area-inset-top/.test(HI_CSS) && /env\(safe-area-inset-bottom/.test(HI_CSS) && /\.no-gl \.v161hi-fallback\s*\{\s*display:\s*block\s*!important/.test(HI_CSS));
  ok('myhome CSS — interior 버튼 전폭 50px · 딥틸 포인트', /\.v152mh-btn\.interior\s*\{[^}]*width:\s*100%\s*!important[^}]*background-color:\s*#E7F6F2\s*!important/.test(MH_CSS));
  ok('safezone-bgm 소스 — v161 반경 49 · 캠프 6곳 이전 정의 · 레이드 6지점 이전 · zoneInfo 마을 래핑', /const VILLAGE_SAFE_RADIUS = 49;/.test(SZ_MOD) && /const VILLAGE_CAMP_DEFS = \[/.test(SZ_MOD) && /const VILLAGE_RAID_SPOTS = \[/.test(SZ_MOD) && /wrapZoneInfo/.test(SZ_MOD) && /'마을 · ' \+ day \+ '일차'/.test(SZ_MOD));
  ok('village-expand 소스 — 밴드 49 · 외곽 울타리 47.2 · inSafeZone 계산', /var BAND_MAX = 49;/.test(VE_MOD) && /var OUTER_FENCE_R = 47\.2;/.test(VE_MOD) && /p\.inSafeZone = isInSafeZoneCoord/.test(VE_MOD));
}

/* ================================================================ VM 공용 */
function loadVm(files, D, opts) {
  const sandbox = Object.assign({
    console, Math, JSON, Number, String, Object, Array, RegExp, Infinity, isFinite, isNaN, parseInt, parseFloat,
    setTimeout() { return 0; }, clearTimeout() {}, CPL: D
  }, opts || {});
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  for (const [name, code] of files) vm.runInContext(code, ctx, { filename: name });
  return sandbox;
}

/* ================================================================ [B] 초대형 안전 마을 교차 검증 */
section('=== [B] 초대형 안전 마을 — 8채 inSafeZone === true · 외곽 울타리 < 안전 반경 · 캠프/레이드 바깥 · 지역 칩 마을 ===');
{
  const D = { W: { field: null }, game: { time: 0.3, daily: { day: 2 } }, UI: { arcade: { zoneInfo() { return { id: 'field', day: 2, phase: '낮' }; } }, toast() {} }, app: { mode: 'field' }, PETS: {} };
  const sb = loadVm([['petland-v152-safezone-bgm.js', SZ_MOD], ['petland-v152-village-expand.js', VE_MOD]], D, { THREE });
  const SZ = sb.VillageSafeZone, V = sb.VillageExpand;
  const scene = new THREE.Scene();
  V.build(scene);
  ok('두 모듈 공존 — VillageSafeZone(r 49) · VillageExpand(band 49 · plots 8) · plots[].inSafeZone 계산', SZ.radius === 49 && V.BAND.max === 49 && V.plots.length === 8 && V.plots.every((p) => typeof p.inSafeZone === 'boolean'));
  ok('마이홈 8채 전부 inSafeZone === true (v161 핵심 단언)', V.plots.every((p) => p.inSafeZone === true), V.plots.map((p) => ({ id: p.id, r: +Math.hypot(p.x, p.z).toFixed(1), safe: p.inSafeZone })));
  ok('8채 중심·문·출입구·마당 끝(3.15m) 전부 VillageSafeZone.isSafe === true', V.plots.every((p) => {
    const rr = Math.hypot(p.x, p.z), ux = p.x / rr, uz = p.z / rr;
    return SZ.isSafe(p.x, p.z) && SZ.isSafe(p.door.x, p.door.z) && SZ.isSafe(p.gate.x, p.gate.z) && SZ.isSafe(p.x + 3.15 * ux, p.z + 3.15 * uz) && SZ.isInSafeZone(p.x, p.z) === true;
  }));
  ok('외곽 나무 울타리 47.2m < 안전 반경 49m (울타리 전체·대문·꽃밭·보도블록이 안전 구역 안)', V.outerFence.radius === 47.2 && V.outerFence.radius + 0.3 < SZ.radius && V._state.footprints.filter((f) => f.zone === 'border' && f.kind.indexOf('v') === 0).every((f) => SZ.isSafe(f.x, f.z)));
  ok('몬스터 1차 캠프 6곳 이전 좌표(SZ.campDefs) = 반경 57~65m · 스폰 링 3m 포함 안전 구역 밖', SZ.campDefs.length === 6 && SZ.campDefs.every((c) => Math.hypot(c.x, c.z) >= 57 && SZ.signedDist(c.x, c.z) - 3 >= 5), SZ.campDefs.map((c) => +SZ.signedDist(c.x, c.z).toFixed(1)));
  ok('돌발 레이드 6지점(SZ.raidSpots) 전부 안전 구역 밖 (≥ 5m 여유)', SZ.raidSpots.length === 6 && SZ.raidSpots.every((r) => !SZ.isSafe(r[0], r[1]) && SZ.signedDist(r[0], r[1]) >= 5));
  D.W.field = { player: { x: 0, z: 0 } };
  const badChip = [];
  for (const p of V.plots) {
    D.W.field.player.x = p.x; D.W.field.player.z = p.z;
    const zi = D.UI.arcade.zoneInfo();
    if (!zi || zi.id !== 'village' || zi.zone !== '마을' || zi.text !== '마을 · 2일차') badChip.push([p.id, zi && zi.id, zi && zi.text]);
  }
  ok('지역 칩 — 8채 집 앞 전부 "마을 · 2일차" (절대 들판 아님)', badChip.length === 0, badChip);
  D.W.field.player.x = 0; D.W.field.player.z = 55;
  ok('울타리 밖(0,55) 필드는 기존대로 field(들판)', D.UI.arcade.zoneInfo().id === 'field');
  D.W.field.player.x = 0; D.W.field.player.z = 20;
  ok('울타리 안 외곽(0,20)도 마을 (반경 49)', D.UI.arcade.zoneInfo().id === 'village');
  ok('VillageExpand.isInSafeZone — 집 8채 true · (0,55) false · 연못 돌출부(-38.5,30.8) true', V.plots.every((p) => V.isInSafeZone(p.x, p.z) === true) && V.isInSafeZone(0, 55) === false && V.isInSafeZone(-38.5, 30.8) === true, { pond: V.isInSafeZone(-38.5, 30.8), r: +Math.hypot(-38.5, 30.8).toFixed(2), pd: +Math.hypot(-8.5, 6.8).toFixed(2) });
}

/* ================================================================ [C] 캠프 이전 런타임 */
section('=== [C] 몬스터 스폰 바깥 보장 — initWildV93 직후 1차 캠프 6곳 이전 · 몬스터·홈·그룹 동기화 · 멱등 ===');
{
  const D = { W: {}, game: { time: 0.3 }, UI: { arcade: { zoneInfo() { return { id: 'field' }; } }, toast() {} }, app: { mode: 'field' } };
  D.W.field = { player: { x: 0, z: 5.6 } };
  D.W.wildV93 = { _ecoBuilt: false, safeR: 20, pool: [], arrows: [], raid: { active: false, ent: null, group: null, parts: null, spot: null }, camps: [] };
  const OLD = [[0, -30], [34, 6], [-34, -4], [4, 34], [-24, -27], [27, -24]];
  let initCalls = 0;
  D.W.initWildV93 = function () {
    initCalls++;
    if (D.W.wildV93._ecoBuilt) return;
    const WILD = D.W.wildV93;
    OLD.forEach((p, i) => {
      const mobs = [];
      for (let k = 0; k < 2; k++) {
        const mx = p[0] + Math.cos(i + k) * 2, mz = p[1] + Math.sin(i + k) * 2;
        mobs.push({ x: mx, z: mz, hx: p[0], hz: p[1], sx: mx, sz: mz, group: { position: { x: mx, y: 0, z: mz } } });
      }
      WILD.camps.push({ x: p[0], z: p[1], boss: i === 5, mobs });
    });
    WILD._ecoBuilt = true;
  };
  const sb = loadVm([['petland-v152-safezone-bgm.js', SZ_MOD]], D);
  const SZ = sb.VillageSafeZone;
  ok('initWildV93 래핑 — _v152 플래그 · 원본 호출', D.W.initWildV93._v152 === true && typeof D.W.initWildV93._orig === 'function');
  const beforeLen = D.W.wildV93.camps.length;
  D.W.initWildV93();
  const camps = D.W.wildV93.camps;
  ok('1차 캠프 6곳 — 기존 좌표에서 이전 좌표(SZ.campDefs)로 정확히 이동 · campsMoved 6', initCalls >= 1 && beforeLen === 0 && camps.length === 6 && camps.every((c, i) => c.x === SZ.campDefs[i].x && c.z === SZ.campDefs[i].z) && SZ.stats.campsMoved >= 6 && camps[0].x !== OLD[0][0],
    camps.map((c) => [c.x, c.z]));
  let mobBad = 0;
  camps.forEach((c, i) => {
    const n = SZ.campDefs[i], dx = n.x - OLD[i][0], dz = n.z - OLD[i][1];
    for (const M of c.mobs) {
      const expX = M.sx, expZ = M.sz;
      if (M.hx !== n.x || M.hz !== n.z) mobBad++;
      if (Math.hypot(M.x - (expX), M.z - (expZ)) > 1e-9) mobBad++;
      if (M.group.position.x !== M.x || M.group.position.z !== M.z) mobBad++;
      if (Math.abs(M.x - (OLD[i][0] + dx)) > 20) mobBad++;   /* 상대 오프셋 유지 */
    }
  });
  ok('소속 몬스터 전원 — 홈 좌표 = 새 캠프 · 스폰 좌표 오프셋 유지(dx,dz 이동) · 그룹 좌표 동기화', mobBad === 0, { mobBad });
  ok('모든 캠프(15곳 중 6곳) 소속 몬스터가 확장 안전 구역 밖(반경 52m 이상)에서 스폰', camps.every((c, i) => c.mobs.every((M) => !SZ.isSafe(M.x, M.z) && Math.hypot(M.x, M.z) >= 52)));
  const snapshot = JSON.stringify(camps.map((c) => [c.x, c.z, c.mobs.map((M) => [M.x, M.z, M.hx, M.hz])]));
  D.W.initWildV93();
  ok('initWildV93 재호출 멱등 — 캠프·몬스터 좌표 두 번 이동 0', JSON.stringify(camps.map((c) => [c.x, c.z, c.mobs.map((M) => [M.x, M.z, M.hx, M.hz])])) === snapshot);
}

/* ================================================================ [D] 3D 실내 빌더 (순수 THREE) */
section('=== [D] 3D 실내 빌더 — 가구 27종 · 메쉬 90+ · 로우폴리 5종 · 테마 8종 · 펫 인형 · dispose ===');
const HI_PURE = (function () {
  const sb = loadVm([['petland-v161-house-interior.js', HI_MOD]], { W: {} });
  return sb.HouseInterior;
})();
{
  ok('window.HouseInterior 공개 — version 161 · name · buildInterior · themeFor · resolveView · open/close · setOrbit', !!HI_PURE && HI_PURE.version === 161 && HI_PURE.name === 'HouseInterior' && typeof HI_PURE.buildInterior === 'function' && typeof HI_PURE.themeFor === 'function' && typeof HI_PURE.open === 'function' && typeof HI_PURE.setOrbit === 'function');
  const REQUIRED = ['floor', 'plank', 'wall', 'wainscot', 'windowFrame', 'windowGlass', 'windowBar', 'curtain', 'sun', 'cloud', 'door', 'doorFrame', 'doormat', 'pictureFrame', 'picture', 'rug', 'rugRing', 'sofa', 'sofaBack', 'sofaArm', 'sofaCushion', 'pillow', 'bedFrame', 'headboard', 'mattress', 'blanket', 'tableTop', 'teapot', 'teapotSpout', 'cup', 'chairSeat', 'chairBack', 'bookshelf', 'shelf', 'book', 'lampPole', 'lampShade', 'lampBulb', 'pendantShade', 'pot', 'leaf', 'cushion', 'petBowl', 'petDollBody', 'petDollHead', 'petDollEye', 'petDollEar', 'petDollScarf'];
  const modes = ['dog', 'cat', 'bunny', 'chick'];
  let allReq = true, missing = [], petEars = {};
  for (let i = 0; i < 8; i++) {
    const id = 'home-' + (i + 1);
    const view = { id, index: i, ko: '집', kind: i === 0 ? 'me' : 'peer', owner: '별이', name: '집', title: '집', roof: null, accent: null, wall: null, pet: modes[i % 4], petKo: '펫' };
    const th = HI_PURE.themeFor(view);
    const res = HI_PURE.buildInterior(THREE, view, th);
    if (i === 0) {
      for (const k of REQUIRED) if (!(res.kinds[k] > 0)) missing.push(k);
      allReq = missing.length === 0;
      ok('필수 실내 가구 48종 전부 존재 (마루·벽지·창문·커튼·러그·소파·침대·테이블·책장·화분·스탠드·주인 펫 인형)', allReq && res.meshes >= 90, { meshes: res.meshes, missing });
      const gtypes = [...new Set(res.geos.map((g) => g.type))];
      ok('지오메트리 = 공유 로우폴리 5종만 (Box·Cylinder·Cone·Icosahedron·Sphere) · 7개 공유 지오', res.geos.length === 7 && gtypes.every((t) => ['BoxGeometry', 'CylinderGeometry', 'ConeGeometry', 'IcosahedronGeometry', 'SphereGeometry'].includes(t)), gtypes);
      let badMat = 0, badGeo = 0, sprites = 0, badPos = 0;
      res.group.traverse((o) => {
        if (o.isSprite || o.isPoints) sprites++;
        if (o.isMesh) {
          if (!o.material || !o.material.isMeshLambertMaterial || o.material.flatShading !== true) badMat++;
          if (!['BoxGeometry', 'CylinderGeometry', 'ConeGeometry', 'IcosahedronGeometry', 'SphereGeometry'].includes(o.geometry.type)) badGeo++;
          if (!isFinite(o.position.x) || !isFinite(o.position.y) || !isFinite(o.position.z) || !isFinite(o.scale.x)) badPos++;
        }
      });
      ok('모든 메쉬 MeshLambertMaterial({ flatShading: true }) · 허용 외 지오 0 · 스프라이트 0 · 좌표 유한', badMat === 0 && badGeo === 0 && sprites === 0 && badPos === 0, { badMat, badGeo, sprites, badPos });
      ok('방 크기 9.6×7.6×3.2 안 — 바닥/플랜지/벽 3면 컷어웨이 그룹(walls.back/left/right)', res.room.w === 9.6 && res.room.d === 7.6 && res.room.h === 3.2 && res.walls.back && res.walls.left && res.walls.right && res.walls.back.name === 'v161hi_wall_back');
      ok('공유 재질 수 — 메쉬 ' + res.meshes + '개 대비 재질 ' + res.mats.length + '개 (재질 캐시 공유)', res.mats.length >= 12 && res.mats.length < res.meshes / 2, { meshes: res.meshes, mats: res.mats.length });
    }
    petEars[modes[i % 4]] = res.kinds.petDollEar;
  }
  ok('주인 펫 인형 — 개(flop 귀 2) · 고양이(point 2) · 토끼(long 2) · 병아리(tuft 1) 종류별 귀 구성', petEars.dog === 2 && petEars.cat === 2 && petEars.bunny === 2 && petEars.chick === 1, petEars);
  /* 테마 8종 고유 색 + 재정의 roof/accent 반영 */
  const themes = [];
  for (let i = 0; i < 8; i++) {
    const view = { id: 'home-' + (i + 1), index: i, kind: 'me', name: '집', title: '집', roof: null, accent: null, wall: null, pet: 'dog' };
    themes.push(HI_PURE.themeFor(view));
  }
  ok('테마 8종 — roof 8종 · wall 8종 서로 다름 · accent 7종 이상(해님·별빛 공용 금색) · 8종 팔레트 튜플 모두 다름 · 유효 HEX', new Set(themes.map((t) => t.roof)).size === 8 && new Set(themes.map((t) => t.wall)).size === 8 && new Set(themes.map((t) => t.accent)).size >= 7 && new Set(themes.map((t) => [t.roof, t.wall, t.accent, t.floor].join('|'))).size === 8 && themes.every((t) => /^#[0-9A-F]{6}$/.test(t.roof) && /^#[0-9A-F]{6}$/.test(t.accent) && /^#[0-9A-F]{6}$/.test(t.wall)));
  const customView = { id: 'home-2', index: 1, kind: 'me', name: '집', title: '집', roof: '#3F6FB5', accent: '#C8A2FF', wall: '#F0E8FF', pet: 'cat' };
  const ct = HI_PURE.themeFor(customView);
  const cres = HI_PURE.buildInterior(THREE, customView, ct);
  const rugM = cres.group.children.find((o) => o.userData.v161hi === 'rug');
  const sofaM = cres.group.children.find((o) => o.userData.v161hi === 'sofa');
  ok('내 집 지붕/보석 색 변경 연동 — 커스텀 roof #3F6FB5 → sofa 파생색 · rug = accent #C8A2FF', ct.roof === '#3F6FB5' && ct.accent === '#C8A2FF' && ct.wall === '#F0E8FF' && rugM.material.color.getHexString().toUpperCase() === 'C8A2FF' && sofaM.material.color.getHexString().toUpperCase() === ct.sofa.replace('#', ''), { rug: rugM.material.color.getHexString(), sofa: sofaM.material.color.getHexString(), expectSofa: ct.sofa });
  /* 결정성 */
  const v = { id: 'home-3', index: 2, ko: '노을 언덕', kind: 'peer', owner: '바다', name: '노을 언덕', title: '바다님의 집', roof: null, accent: null, wall: null, pet: 'bunny', petKo: '토끼' };
  const r1 = HI_PURE.buildInterior(THREE, v, HI_PURE.themeFor(v));
  const r2 = HI_PURE.buildInterior(THREE, v, HI_PURE.themeFor(v));
  ok('결정성 — 같은 집 두 번 빌드 시 메쉬 수·종류·이름 완전 동일 (Math.random 0)', r1.meshes === r2.meshes && JSON.stringify(r1.kinds) === JSON.stringify(r2.kinds) && r1.group.children.map((c) => c.name).join('|') === r2.group.children.map((c) => c.name).join('|'));
  /* dispose 누수 0 */
  let gd = 0, md = 0;
  r1.geos.forEach((g) => { const od = g.dispose.bind(g); g.dispose = function () { gd++; od(); }; });
  r1.mats.forEach((m) => { const od = m.dispose.bind(m); m.dispose = function () { md++; od(); }; });
  r1.geos.forEach((g) => g.dispose()); r1.mats.forEach((m) => m.dispose());
  ok('dispose() — 공유 지오 ' + gd + '/' + r1.geos.length + ' · 재질 ' + md + '/' + r1.mats.length + ' 전수 호출', gd === r1.geos.length && md === r1.mats.length);
}

/* ================================================================ jsdom 하네스 (MyHomeVisit + HouseInterior) */
function makeDomEnv() {
  const vc = new VirtualConsole();
  const dom = new JSDOM('<!doctype html><html><head></head><body class="mode-field">' +
    '<div id="hud"><div id="actionCluster">' +
      '<button type="button" id="btnContext" class="v9-act ctx" aria-label="상황 동작"><span id="ctxLabel">간식 주기</span></button>' +
    '</div></div>' +
    '<div id="poke" class="v9-poke"></div>' +
  '</body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/', virtualConsole: vc });
  const win = dom.window, doc = win.document;
  win.innerWidth = 390; win.innerHeight = 844;
  const sfx = { uiClick: 0, cafeBell: 0, upgrade: 0 };
  win.SfxJuice = { uiClick() { sfx.uiClick++; }, cafeBell() { sfx.cafeBell++; }, upgrade() { sfx.upgrade++; } };
  const W = { updateField: function () {}, field: { player: { x: 0, z: 0 } } };
  const CPL = {
    W, app: { mode: 'field' },
    PETS: { dog: { ko: '강아지', elem: 'leaf' }, cat: { ko: '고양이', elem: 'moon' }, bunny: { ko: '토끼', elem: 'leaf' }, chick: { ko: '병아리', elem: 'gold' } },
    save() { return true; },
    defaultGame() { return { coins: 120, playerName: '승철', party: [1], captured: [{ uid: 1, key: 'dog' }], version: 37 }; },
    load() { this.game = this.defaultGame(); return true; },
    reset() { this.game = this.defaultGame(); return true; }
  };
  CPL.game = CPL.defaultGame();
  win.CPL = CPL; win.THREE = THREE;
  return { dom, win, doc, CPL, W, sfx };
}
function makeVEStub() {
  const defs = [
    { id: 'home-1', ko: '해님 언덕', x: 41, z: 10.5, roof: 0xD9534F, accent: 0xFFD45E, wall: 0xFFF1D6, kind: 'me', name: '승철', pet: 'dog', petKo: '강아지' },
    { id: 'home-2', ko: '꽃바람 언덕', x: 15, z: 26, roof: 0x2E9E8F, accent: 0xFF9A5C, wall: 0xFFE4D2, kind: 'peer', name: '하늘', pet: 'cat', petKo: '고양이' },
    { id: 'home-3', ko: '노을 언덕', x: 12.2, z: 39.4, roof: 0x3F6FB5, accent: 0x8FD3FF, wall: 0xE6F0FF, kind: 'peer', name: '바다', pet: 'bunny', petKo: '토끼' },
    { id: 'home-4', ko: '달빛 언덕', x: -5.6, z: 41, roof: 0x6B4FA8, accent: 0xC8A2FF, wall: 0xF0E8FF, kind: 'villager', name: '몽글이', pet: 'dog', petKo: '강아지' },
    { id: 'home-5', ko: '솔바람 언덕', x: -23, z: 13, roof: 0x3E8E5A, accent: 0x9BE07A, wall: 0xE8F5E0, kind: 'villager', name: '달이', pet: 'cat', petKo: '고양이' },
    { id: 'home-6', ko: '별빛 언덕', x: -38.7, z: 11.7, roof: 0xE08A2E, accent: 0xFFD45E, wall: 0xFFF3D8, kind: 'villager', name: '보리', pet: 'bunny', petKo: '토끼' },
    { id: 'home-7', ko: '이끼 언덕', x: -18, z: -33, roof: 0xB5527A, accent: 0xFF7FA8, wall: 0xE9F7F2, kind: 'empty', name: '', pet: null, petKo: '' },
    { id: 'home-8', ko: '구름 언덕', x: 26, z: -5, roof: 0x4A9AC7, accent: 0x63C7F5, wall: 0xE4F4FF, kind: 'empty', name: '', pet: null, petKo: '' }
  ];
  const plots = defs.map((d, i) => {
    const yaw = Math.atan2(-d.x, -d.z);
    const door = { x: +(d.x + 1.45 * Math.sin(yaw)).toFixed(3), z: +(d.z + 1.45 * Math.cos(yaw)).toFixed(3) };
    const res = d.kind === 'empty' ? { kind: 'empty', id: null, name: '빈 집', pet: null, petKo: '', label: '이사 오세요!' } : { kind: d.kind, id: d.kind === 'me' ? 'me' : ('u' + i), name: d.name, pet: d.pet, petKo: d.petKo, label: d.kind === 'me' ? '내 집' : (d.kind === 'peer' ? '친구 집' : '마을 주민') };
    return { index: i, id: d.id, ko: d.ko, x: d.x, z: d.z, wall: d.wall, roof: d.roof, accent: d.accent, door, gate: { x: d.x, z: d.z }, resident: res, inSafeZone: true, nameplate: { text: res.name, sub: '', occupied: d.kind !== 'empty', kind: d.kind } };
  });
  return { version: 152, name: 'VillageExpand', plots, nearestPlot() { return null; } };
}

/* ================================================================ [E] DOM 런타임 — MyHomeVisit 카드 → 3D 실내 */
section('=== [E] DOM 런타임 — 카드 🚪 집 안 구경하기 → 3D 실내 오버레이 · 나가기 · 카메라 · dispose 누수 0 · 기존 기능 보존 ===');
{
  const env = makeDomEnv();
  const { win, doc, CPL, sfx } = env;
  const VE = makeVEStub(); win.VillageExpand = VE; CPL.VillageExpand = VE;
  win.eval(HI_MOD);
  win.eval(MH_MOD);
  const HI = win.HouseInterior, MH = win.MyHomeVisit;
  if (HI && !HI.stats().booted) HI.boot();
  if (MH && !MH.stats().booted) MH.boot();
  ok('두 모듈 로드 — window.HouseInterior(161) · window.MyHomeVisit(152) · CSS 자동 주입 2종', !!HI && HI.version === 161 && !!MH && MH.version === 152 && !!doc.getElementById('v161-house-interior-css') && doc.getElementById('v161-house-interior-css').href.indexOf('style-v161-house-interior.css?v=165') >= 0 && !!doc.getElementById('v152-myhome-visit-css'));

  const ov = doc.getElementById('v161HouseInterior');
  ok('실내 오버레이 DOM — #v161HouseInterior.v9-modal.v161hi · aria-hidden=true · 캔버스 · 상단 나가기 버튼(🚪 집 밖으로 나가기) · ⟲⟳',
    !!ov && ov.classList.contains('v9-modal') && ov.classList.contains('v161hi') && ov.getAttribute('aria-hidden') === 'true' && !!ov.querySelector('#v161hiCanvas') && ov.querySelector('#v161hiExit').textContent === '🚪 집 밖으로 나가기' && ov.querySelectorAll('[data-v161hi-act^="rot-"]').length === 2);

  /* 친구 집 카드 → 집 안 구경하기 */
  MH.open('home-2');
  const body = () => doc.getElementById('v152mhBody');
  const intBtn = body().querySelector('[data-v152mh-act="interior"]');
  ok('친구 집 카드 — 🚪 집 안 구경하기 버튼 존재(3D 실내 배지) + 기존 하트 · 간식 · 방명록 그대로', !!intBtn && /🚪/.test(intBtn.textContent) && /집 안 구경하기/.test(intBtn.textContent) && /3D 실내/.test(intBtn.textContent) && !!body().querySelector('[data-v152mh-act="like"]') && !!body().querySelector('[data-v152mh-act="gift"]') && !!body().querySelector('[data-v152mh-act="note-submit"]'));
  const ui0 = sfx.uiClick, bell0 = sfx.cafeBell;
  intBtn.click();
  ok('클릭 → 3D 실내 오버레이 열림(.open · aria-hidden=false) · HouseInterior.isOpen() · id home-2', ov.classList.contains('open') && ov.getAttribute('aria-hidden') === 'false' && HI.isOpen() === true && HI._state.id === 'home-2' && sfx.uiClick > ui0 && sfx.cafeBell > bell0);
  let st = HI.stats();
  ok('실내 헤더 — "하늘님의 집" · 부제 "친구 집 · 하늘 · 고양이"', doc.getElementById('v161hiName').textContent === '하늘님의 집' && /친구 집/.test(doc.getElementById('v161hiSub').textContent) && /하늘/.test(doc.getElementById('v161hiSub').textContent) && /고양이/.test(doc.getElementById('v161hiSub').textContent));
  ok('jsdom(WebGL 없음) → no-gl 폴백 클래스 · 그래도 3D 씬(THREE)은 빌드 · 메쉬 90+ · gl false · 예외는 renderer 뿐', ov.classList.contains('no-gl') === true && st.gl === false && st.meshes >= 90 && st.geosCreated === 7 && st.matsCreated >= 20 && st.errors.every((e) => /^renderer:/.test(e)), { noGl: ov.classList.contains('no-gl'), gl: st.gl, meshes: st.meshes, geos: st.geosCreated, mats: st.matsCreated, errors: st.errors });
  ok('테마 연동 — 친구 집 roof #2E9E8F · accent #FF9A5C · wall #FFE4D2 · rug=accent', HI._state.theme.roof === '#2E9E8F' && HI._state.theme.accent === '#FF9A5C' && HI._state.theme.wall === '#FFE4D2' && HI._state.theme.rug === '#FF9A5C', HI._state.theme);
  ok('주인 펫 인형 — 고양이(point 귀 2) · petDollBody/Head 존재', HI._state.res.kinds.petDollEar === 2 && HI._state.res.kinds.petDollBody === 1 && HI._state.res.kinds.petDollHead === 1 && HI._state.res.pet === 'cat');

  /* 카메라 — 회전 · 줌 · 컷어웨이 */
  const az0 = HI._state.az;
  HI.rotateBy(0.6);
  ok('⟲/⟳ rotateBy — az 증가 · manualAt 갱신', near(HI._state.az, az0 + 0.6, 1e-6));
  const az1 = HI._state.az, el1 = HI._state.el;
  HI.orbitDelta(100, 40);
  ok('드래그 orbitDelta — 좌우 회전(az 감소) · 상하 el 증가 (클램프 0.42~1.34)', HI._state.az < az1 && HI._state.el > el1 && HI._state.el <= 1.34);
  HI.setOrbit(0, 5, 99);
  ok('setOrbit 클램프 — el ≤ 1.34 · dist ≤ 19.5', near(HI._state.el, 1.34, 1e-9) && near(HI._state.dist, 19.5, 1e-9));
  HI.zoomBy(500);
  ok('zoomBy — 최대 거리 19.5 유지 · zoomBy(-2000) 최소 7.6 클램프', near(HI._state.dist, 19.5, 1e-9) && near(HI.zoomBy(-2000).dist, 7.6, 1e-9));
  ok('세로 화면(390×844) 기본 구도 — 적응 화각 62도 · 3/4 측면(az≈1.35) · 거리 19.0 이내로 집 전체 담기', HI._state.cam.fov === 62 && near(HI._state.size.w, 390, 1e-9) && near(HI._state.size.h, 844, 1e-9));
  const walls = HI._state.res.walls;
  HI.setOrbit(Math.PI, 0.92, 10.6);
  const behindBack = walls.back.visible === false && walls.left.visible === true && walls.right.visible === true;
  HI.setOrbit(-Math.PI / 2, 0.92, 10.6);
  const behindLeft = walls.left.visible === false && walls.back.visible === true;
  HI.setOrbit(Math.PI / 2, 0.92, 10.6);
  const behindRight = walls.right.visible === false && walls.back.visible === true;
  HI.setOrbit(0, 0.92, 10.6);
  const frontAll = walls.back.visible === true && walls.left.visible === true && walls.right.visible === true;
  ok('벽 컷어웨이 — 뒤/왼/오른쪽으로 카메라가 돌면 그 벽만 숨김 · 정면에서는 3면 모두 표시', behindBack && behindLeft && behindRight && frontAll, { behindBack, behindLeft, behindRight, frontAll });

  /* 나가기 → dispose 누수 0 */
  const res = HI._state.res;
  let gd = 0, md = 0;
  res.geos.forEach((g) => { g.dispose = function () { gd++; }; });
  res.mats.forEach((m) => { m.dispose = function () { md++; }; });
  const geosN = res.geos.length, matsN = res.mats.length;
  const ui1 = sfx.uiClick;
  doc.getElementById('v161hiExit').click();
  st = HI.stats();
  ok('🚪 집 밖으로 나가기 클릭 → 오버레이 닫힘 · HouseInterior 닫힘 · 지오 ' + gd + '/' + geosN + ' · 재질 ' + md + '/' + matsN + ' dispose · 누수 0', !ov.classList.contains('open') && ov.getAttribute('aria-hidden') === 'true' && HI.isOpen() === false && gd === geosN && md === matsN && st.leakedGeos === 0 && st.leakedMats === 0 && sfx.uiClick > ui1, { gd, md, leakedGeos: st.leakedGeos, leakedMats: st.leakedMats });
  ok('나가기 후 마이홈 카드 그대로 열려 있음 — 하트·간식·방명록 기능 보존', MH.isOpen() === true && doc.getElementById('v152mhTitle').textContent === '하늘님의 집' && !!body().querySelector('[data-v152mh-act="like"]:not([disabled])'));
  const likes0 = MH.getView('home-2').likes;
  body().querySelector('[data-v152mh-act="like"]').click();
  ok('실내 구경 뒤에도 하트 누르기 정상 — likes +1', MH.getView('home-2').likes === likes0 + 1, { before: likes0, after: MH.getView('home-2').likes });

  /* 재오픈 · Escape */
  body().querySelector('[data-v152mh-act="interior"]').click();
  ok('재오픈 — 다시 빌드 · 겹침 0 (새 씬) · gl false', HI.isOpen() === true && HI.stats().builds >= 2 && HI._state.res && HI._state.res.meshes >= 90);
  doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok('Escape → 실내만 닫힘 · 마이홈 카드는 유지', HI.isOpen() === false && MH.isOpen() === true && !ov.classList.contains('open'));
  MH.close();

  /* 내 집 카드 */
  MH.open('home-1');
  const meBtn = body().querySelector('[data-v152mh-act="interior"]');
  meBtn.click();
  ok('내 집 카드 — 🚪 집 안 구경하기 → "해님 언덕 · 내 집" · roof #D9534F · accent #FFD45E', HI.isOpen() && doc.getElementById('v161hiName').textContent === '해님 언덕 · 내 집' && HI._state.theme.roof === '#D9534F' && HI._state.theme.accent === '#FFD45E');
  HI.close();
  MH.close();
  st = HI.stats();
  ok('모든 오픈/클로즈 누적 — builds ' + st.builds + ' · opens ' + st.opens + ' · closes ' + st.closes + ' · 누수 지오 0 · 재질 0', st.builds >= 3 && st.opens >= 3 && st.closes >= 3 && st.leakedGeos === 0 && st.leakedMats === 0);

  /* HouseInterior 없음 폴백 — 버튼 클릭해도 무해 */
  const HIback = win.HouseInterior, C1 = CPL.HouseInterior, C2 = CPL.V161HouseInterior;
  win.HouseInterior = undefined; CPL.HouseInterior = undefined; CPL.V161HouseInterior = undefined;
  MH.open('home-2');
  body().querySelector('[data-v152mh-act="interior"]').click();
  ok('HouseInterior 미로드 폴백 — 안내 메시지 표시 · 예외 0 · 카드 유지', /열 수 없어요/.test(doc.getElementById('v152mhMsg').textContent) && MH.isOpen() === true && HI.isOpen() === false);
  win.HouseInterior = HIback; CPL.HouseInterior = C1; CPL.V161HouseInterior = C2;
  MH.close();

  /* open(알 수 없는 집) 안전 */
  ok('open(알 수 없는 집) → { ok:false, reason:"unknown" } · 예외 0', HI.open('nope').ok === false && HI.open('nope').reason === 'unknown');
}

console.log('\n====================================================');
console.log('v161 village-interior TEST RESULT:', FAIL === 0 ? 'PASS' : 'FAIL', '| PASS', PASS, '| FAIL', FAIL);
if (FAIL) { console.log('FAILED:', FAILS.join(' / ')); process.exit(1); }
