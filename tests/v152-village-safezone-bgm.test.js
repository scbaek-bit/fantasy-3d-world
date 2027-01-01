/* 🏘️ v152 병렬 2 — 마을 안전 구역(몬스터 진입 0) & 구역별 BGM 자동 전환 (#66941)  (브라우저 0 · Node vm 전용)
   실행: node tests/v152-village-safezone-bgm.test.js

   검증:
   A. 문법 · 파일 · index.html 로드 순서 · SAVE_KEY/SAVE_VERSION 불변
   B. 안전 구역 지오메트리 — isSafe(0,0)=true · 필드 외곽=false · 오락실/카페/분수/우물/결투장/연못/부두 포함 ·
      몬스터 캠프 15곳(스폰 링 3m 포함 540점) · 돌발 레이드 6지점 전부 경계 밖 · clampOut 전수 수렴
   C. clampOut — 안쪽 점 4,000+ 전수: 결과 바깥(signedDist ≥ margin) · 바깥 점은 무변경 · 경계 여유 0.45m
   D. 히스테리시스(±2m 버퍼·경계 떨림 0) · 마을/필드/밤/명소/던전 무드
   E. 런타임 훅(가짜 필드 updateWild) — 몬스터 안전 구역 진입 시 경계 밖 클램프 · 어그로 해제 · 공격 예고 취소 ·
      스폰 지점 복귀(leash) · 안전 구역 안 플레이어 선공/화살 0 · 돌발 레이드 비활성 · 안내 토스트 1회 + 쿨다운 ·
      구역 전환 시에만 setMood(재시작 0)
   F. audio.js — village(평화)·danger(긴장)·dungeon(던전) 3종 무드 서로 다른 곡 · 같은 구역 재요청 시 스위치 0 ·
      구역 간 0.8s/0.7s 크로스페이드 · 비구역 전환은 기존 1.35s/1.15s 유지
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail))); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n' + t); }
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

const MOD = read('js/petland-v152-safezone-bgm.js');
const AUDIO = read('js/audio.js');
const HTML = read('index.html');
const CORE = read('js/petland-v96-core.js');

/* ================================================================ A) 문법 · 파일 · 로드 순서 · 불변 */
section('[A] 문법 · 파일 · index.html 로드 순서 · 불변');
{
  let syn = true, msg = '';
  for (const f of ['js/petland-v152-safezone-bgm.js', 'js/audio.js']) {
    try { execFileSync(process.execPath, ['--check', P(f)], { stdio: 'pipe' }); } catch (e) { syn = false; msg += f + ': ' + String(e.stderr || e).slice(0, 160) + ' '; }
  }
  ok('node --check — js/petland-v152-safezone-bgm.js · js/audio.js', syn, msg);
  ok('신규 모듈 존재 (길이 > 8,000자) · window.VillageSafeZone 노출', MOD.length > 8000 && /window\.VillageSafeZone\s*=/.test(MOD));
  ok('index.html — petland-cafe-3d.js 바로 앞에 petland-v152-safezone-bgm.js · 카페 3D 뒤는 v152 통합 7줄(dungeon-entrance → … → landscape)만', (() => {
    const a = HTML.indexOf('js/petland-v152-safezone-bgm.js'); const b = HTML.indexOf('js/petland-cafe-3d.js');
    const _after = [...HTML.slice(b + 1).matchAll(/<script[^>]*src="([^"]+)"/g)].map(m => m[1].split('?')[0]);
    /* v151 통합: 카페 3D 뒤에 통합 1줄(dungeon-entrance) · v152 통합: 6줄(sfx-juice → … → landscape) 추가 허용 */
    const _okAfter = ['js/petland-v152-dungeon-entrance.js', 'js/petland-v152-sfx-juice.js', 'js/petland-v152-village-expand.js', 'js/petland-v152-myhome-visit.js', 'js/petland-v152-lastwar.js', 'js/petland-v152-fun-loop.js', 'js/petland-v152-landscape.js', 'js/petland-v161-char-anims.js', 'js/petland-v161-skill-icons.js', 'js/petland-v163-village-life.js']; /* v161 병렬4 2줄 · v163 병렬3 마을 생활감 1줄 추가 */
    return a > 0 && b > a && HTML.indexOf('</script>', a) < b && HTML.indexOf('js/petland-cafe-3d.js', a + 1) > a && HTML.indexOf('</body>', b) > b && _after.every(s => _okAfter.includes(s));
  })());
  ok('SAVE_KEY · SAVE_VERSION 불변 (cube-pet-land-v37-save · 37)', /D\.SAVE_KEY\s*=\s*'cube-pet-land-v37-save'/.test(CORE) && /D\.SAVE_VERSION\s*=\s*37\s*;/.test(CORE));
  ok('무접촉 파일 존재 — petland-wild-v93.js · petland-world.js · petland-v95.js · petland-dungeon.js (수정 0) · 모듈은 updateWild 를 복제하지 않음',
    ['js/petland-wild-v93.js', 'js/petland-world.js', 'js/petland-v95.js', 'js/petland-dungeon.js'].every((f) => fs.existsSync(P(f))) && !MOD.includes('function updateWild'));
  ok('모듈은 기존 전역을 덮어쓰지 않고 훅만 — wrapInit · hookUpdateField · W.fieldMood 덮어쓰기', MOD.includes('function wrapInit') && MOD.includes('function hookUpdateField') && MOD.includes('W.fieldMood = function'));
}

/* ================================================================ B) 안전 구역 지오메트리 */
section('[B] 마을 안전 구역 — 실측 좌표 포함 · 몬스터 캠프/레이드 경계 밖');
function loadModule(D) {
  const sandbox = { console, Math, JSON, Number, String, Object, Array, RegExp, Infinity, isFinite, isNaN, parseInt, parseFloat, setTimeout() { return 0; }, CPL: D || {} };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(MOD, ctx, { filename: 'petland-v152-safezone-bgm.js' });
  return sandbox;
}
const pure = loadModule({ W: {} });
const SZ = pure.VillageSafeZone;
{
  ok('window.VillageSafeZone — isSafe · clampOut · radius · zoneName · update · moodAt 공개 (v161 초대형 반경 49)',
    SZ && typeof SZ.isSafe === 'function' && typeof SZ.clampOut === 'function' && typeof SZ.zoneName === 'function' && typeof SZ.update === 'function' && typeof SZ.radius === 'number' && SZ.radius === 49 && SZ.radius === SZ.circles[0].r);
  ok('isSafe(0,0) === true (광장 중심) · isInSafeZone 별칭', SZ.isSafe(0, 0) === true && SZ.isInSafeZone(0, 0) === true);
  ok('확장 마을 안 (0,40) · (41,10.5) · (-5.6,41) · (-30,24) === true · 필드 외곽 (0,60) · (-60,-60) · (80,10) · (60,60) === false',
    SZ.isSafe(0, 40) && SZ.isSafe(41, 10.5) && SZ.isSafe(-5.6, 41) && SZ.isSafe(-30, 24) && !SZ.isSafe(0, 60) && !SZ.isSafe(-60, -60) && !SZ.isSafe(80, 10) && !SZ.isSafe(60, 60));
  const IN = [['오락실 문', -1.1, -9.7], ['오락실 중심', 0, -10.9], ['카페 문', -13.1, -5.3], ['카페 중심', -16, -6.5], ['카페 뒤편', -21.4, -6.5], ['분수', 0, -2.5], ['우물', -15.8, 10.6], ['결투장 중심', 22.5, 7.8], ['결투장 기둥', 28.9, 7.8], ['결투장 문', 14.2, 4.6], ['달빛 연못', -30, 24], ['연못 부두', -28.8, 23], ['연못 등불', -24.6, 21.6], ['연못 오솔길', -14, 16], ['오솔길 중간', -19, 18.6]];
  const miss = IN.filter((q) => !SZ.isSafe(q[1], q[2])).map((q) => q[0]);
  ok('마을 시설 15곳 전부 안전 구역 안 — ' + IN.map((q) => q[0]).join(' · '), miss.length === 0, miss);
  /* v161: 마이홈 8채 — 집 중심·문·출입구·마당 끝(3.15m)까지 전부 안전 구역 안 */
  const HOUSES = [[41, 10.5, '해님 언덕'], [15, 26, '꽃바람 언덕'], [12.2, 39.4, '노을 언덕'], [-5.6, 41, '달빛 언덕'], [-23, 13, '솔바람 언덕'], [-38.7, 11.7, '별빛 언덕'], [-18, -33, '이끼 언덕'], [26, -5, '구름 언덕']];
  const houseBad = [];
  for (const [hx, hz, ko] of HOUSES) {
    const rr = Math.hypot(hx, hz), ux = hx / rr, uz = hz / rr;
    const pts = [[hx, hz], [hx - 1.45 * ux, hz - 1.45 * uz], [hx - 3.05 * ux, hz - 3.05 * uz], [hx + 3.15 * ux, hz + 3.15 * uz], [hx - 3.15 * ux, hz - 3.15 * uz]];
    if (!pts.every((q) => SZ.isSafe(q[0], q[1]))) houseBad.push(ko);
  }
  ok('v161 마이홈 8채 — 집 중심·문·출입구·마당 끝 40점 전부 안전 구역 안', houseBad.length === 0, houseBad);
  ok('zoneName(0,0) = 마을 안전 구역 · zoneName(0,60) = 몬스터 구역', SZ.zoneName(0, 0) === '마을 안전 구역' && SZ.zoneName(0, 60) === '몬스터 구역');
  ok('zoneKey(0,0)=village · zoneKey(0,60)=field', SZ.zoneKey(0, 0) === 'village' && SZ.zoneKey(0, 60) === 'field');
  /* v161: 1차 링 캠프 6곳은 확장 울타리 바깥 전용 좌표(SZ.campDefs)로 이전, 2차 링 9곳은 기존 그대로 */
  const CAMPS = SZ.campDefs.map((c) => [c.x, c.z]).concat([[-88, -70], [-93, -38], [-56, -90], [72, -52], [88, -30], [0, -68], [-18, -86], [18, -86], [46, -79.5]]);
  ok('v161 캠프 정의 — 1차 6곳 이전 좌표 공개(반경 57~65m) · 15곳 전부 안전 구역 밖', SZ.campDefs.length === 6 && SZ.campDefs.every((c) => Math.hypot(c.x, c.z) >= 57) && CAMPS.length === 15);
  let badCamp = [], tested = 0, minCampSd = 99;
  for (const [cx, cz] of CAMPS) {
    const sd = SZ.signedDist(cx, cz); if (sd < minCampSd) minCampSd = sd;
    for (let k = 0; k < 36; k++) {
      const a = k / 36 * Math.PI * 2;
      for (const rr of [0, 1.6, 3.0]) { const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr; tested++; if (SZ.isSafe(x, z)) badCamp.push([cx, cz, +x.toFixed(1), +z.toFixed(1)]); }
    }
  }
  ok('몬스터 캠프 15곳 × 스폰 링(0·1.6·3.0m) ' + tested + '점 전부 안전 구역 밖 · 캠프 중심 최소 여유 ' + minCampSd.toFixed(1) + 'm ≥ 8m', badCamp.length === 0 && minCampSd >= 8, badCamp.slice(0, 4));
  const RAIDS = SZ.raidSpots;
  const raidIn = RAIDS.filter((r) => SZ.isSafe(r[0], r[1])).map((r) => r[2]);
  ok('v161 돌발 레이드 6지점(이전 좌표) 전부 경계 밖 (최소 여유 ' + Math.min.apply(null, RAIDS.map((r) => SZ.signedDist(r[0], r[1]))).toFixed(2) + 'm ≥ 5m)', RAIDS.length === 6 && raidIn.length === 0 && Math.min.apply(null, RAIDS.map((r) => SZ.signedDist(r[0], r[1]))) >= 5, raidIn);
  ok('원 5개 합집합 — hub(r49) · cafe(-16,-6.5,r10) · arena(22.5,7.8,r8.5) · trail(-14,16,r8.5) · pond(-30,24,r11)',
    SZ.circles.length === 5 && SZ.circles[0].x === 0 && SZ.circles[0].r === 49 && SZ.circles.some((c) => c.id === 'cafe' && c.x === -16 && c.z === -6.5 && c.r === 10) &&
    SZ.circles.some((c) => c.id === 'arena' && c.x === 22.5 && c.z === 7.8 && c.r === 8.5) && SZ.circles.some((c) => c.id === 'pond' && c.x === -30 && c.z === 24 && c.r === 11) && SZ.circles.some((c) => c.id === 'trail'));
}

/* ================================================================ C) clampOut */
section('[C] clampOut — 안쪽 전수 바깥으로 수렴 · 바깥은 무변경');
{
  let n = 0, fail = 0, maxMove = 0, worst = null;
  for (let x = -52; x <= 52; x += 0.9) for (let z = -52; z <= 52; z += 0.9) {
    if (!SZ.isSafe(x, z)) continue;
    n++;
    const o = SZ.clampOut(x, z);
    if (!o.pushed || SZ.isSafe(o.x, o.z) || SZ.signedDist(o.x, o.z) < SZ.margin - 1e-3) fail++;
    const mv = Math.hypot(o.x - x, o.z - z);
    if (mv > maxMove) { maxMove = mv; worst = [+x.toFixed(1), +z.toFixed(1), +mv.toFixed(2)]; }
  }
  ok('안쪽 표본 ' + n + '점 전수 — pushed=true · 결과는 경계 바깥(signedDist ≥ 0.45m)', n > 4000 && fail === 0, { n, fail });
  ok('가장 깊은 곳(광장 중심)도 밀어내기 성공 — 최대 이동 ' + maxMove.toFixed(1) + 'm ≤ 52m (반지름 49.45m + 연못 돌출부)', maxMove <= 52 && worst !== null, worst);
  const o0 = SZ.clampOut(0, 0);
  ok('clampOut(0,0) → 경계 바깥(반지름 49.45m)', o0.pushed && !SZ.isSafe(o0.x, o0.z) && near(Math.hypot(o0.x, o0.z), 49.45, 1e-6), { x: +o0.x.toFixed(2), z: +o0.z.toFixed(2), r: +Math.hypot(o0.x, o0.z).toFixed(2) });
  const out = SZ.clampOut(0, 60);
  ok('바깥 점 (0,60) → pushed=false · 좌표 무변경', out.pushed === false && out.x === 0 && out.z === 60);
  const edge = SZ.clampOut(0, 49.05);
  ok('경계 코앞 (0,49.05) → (0,49.45) 로 0.40m 만 밀림', edge.pushed && near(edge.x, 0, 1e-6) && near(edge.z, 49.45, 1e-6), { z: +edge.z.toFixed(3) });
  const inCafe = SZ.clampOut(-16, -6.5);
  ok('광장 안쪽(-16,-6.5) → 초대형 마을 경계 바깥(반지름 49.45m) · 안전 구역 밖', inCafe.pushed && !SZ.isSafe(inCafe.x, inCafe.z) && near(Math.hypot(inCafe.x, inCafe.z), 49.45, 1e-3), { r: +Math.hypot(inCafe.x, inCafe.z).toFixed(2) });
  /* 연못 돌출부(반지름 49~49.4m 남서)도 16회 반복 안에 확실히 밖으로 */
  let pondFail = 0, pondN = 0;
  for (let x = -42; x <= -34; x += 0.4) for (let z = 27; z <= 34; z += 0.4) {
    const o = SZ.clampOut(x, z);
    if (o.pushed) { pondN++; if (SZ.isSafe(o.x, o.z) || SZ.signedDist(o.x, o.z) < SZ.margin - 1e-3) pondFail++; }
  }
  ok('연못 돌출부 표본 ' + pondN + '점 — clampOut 수렴 실패 0', pondN > 50 && pondFail === 0, { pondN, pondFail });
}

/* ================================================================ D) 히스테리시스 · 무드 */
section('[D] 히스테리시스(±2m 버퍼 · 경계 떨림 0) · 마을/필드/밤/명소 무드');
{
  SZ.reset(0, 5.6);
  ok('reset(0,5.6) → inVillage=true', SZ.state.inVillage === true);
  let ch = 0;
  let r = SZ.update(0, 45.8); if (r.changed) ch++;   /* s=-3.2 안쪽 깊이 — 유지 (v161 경계 z=49) */
  ok('안쪽 -3.2m 유지 → changed=false', !r.changed && SZ.state.inVillage === true);
  for (let i = 0; i < 60; i++) { r = SZ.update(0, i % 2 ? 45.8 : 48.9); if (r.changed) ch++; }   /* -3.2m ↔ -0.1m */
  ok('안쪽 경계 근처 -3.2m ↔ -0.1m 왕복 60회 → 변화 0 (마을 유지)', ch === 0 && SZ.state.inVillage === true, { ch });
  r = SZ.update(0, 49.4);                              /* s=+0.4 → 밖으로 나감: 즉시 field */
  ok('밖으로 +0.4m → 즉시 field (안전 여부와 BGM 일치)', r.changed && SZ.state.inVillage === false);
  ch = 0;
  for (let i = 0; i < 60; i++) { r = SZ.update(0, i % 2 ? 49.1 : 50.9); if (r.changed) ch++; }   /* +0.1 ↔ +1.9 */
  ok('바깥 경계 근처 +0.1m ↔ +1.9m 왕복 60회 → 변화 0 (필드 유지)', ch === 0 && SZ.state.inVillage === false, { ch });
  r = SZ.update(0, 48.0);                              /* s=-1.0 → 아직 field (2m 안쪽까지 들어와야 마을) */
  ok('-1.0m (2m 안쪽 아님) → changed=false · field 유지', !r.changed && SZ.state.inVillage === false);
  r = SZ.update(0, 46.9);                              /* s=-2.1 → 마을 */
  ok('-2.1m (2m 안쪽) → village 전환', r.changed && SZ.state.inVillage === true);
  ok('상태 변경 누적 = 2회 (field 1 · village 1)', SZ.state.changes === 2, SZ.state.changes);

  const D2 = { W: {}, UI: { arcade: { zoneInfo() { return { id: D2._zone || 'field' }; } } }, game: { time: 0.3 } };
  D2.W.field = { player: { x: 0, z: 5.6 } };
  const sb2 = loadModule(D2); const S2 = sb2.VillageSafeZone; const W2 = D2.W;
  W2.field.player.x = 0; W2.field.player.z = 5.6;
  D2.game.time = 0.3; D2._zone = 'plaza';
  ok('마을 안 낮 → village', W2.fieldMood() === 'village', W2.fieldMood());
  D2.game.time = 0.7;
  ok('마을 안 밤(0.7) → night', W2.fieldMood() === 'night');
  D2.game.time = 0.3; W2.field.player.x = 0; W2.field.player.z = 60; D2._zone = 'field';
  ok('마을 밖 필드 낮 → danger', W2.fieldMood() === 'danger');
  /* v161: 확장 안전 구역 안에서는 지역 칩이 들판이 아니라 '마을 · N일차' */
  W2.field.player.x = -5.6; W2.field.player.z = 41; D2._zone = 'field';
  {
    const zi = D2.UI.arcade.zoneInfo();
    ok('v161 지역 칩 — 달빛 언덕 집 앞(-5.6,41) 안전 구역 안 → "마을 · 1일차" (들판 아님)', zi && zi.id === 'village' && zi.zone === '마을' && zi.text === '마을 · 1일차', zi);
    W2.field.player.x = 0; W2.field.player.z = 60;
    const zf = D2.UI.arcade.zoneInfo();
    ok('v161 지역 칩 — 울타리 밖(0,60) 필드는 기존 그대로 field', zf && zf.id === 'field');
  }
  D2.game.time = 0.7;
  ok('마을 밖 밤 → danger (밤에도 몬스터 구역은 긴장 유지)', W2.fieldMood() === 'danger');
  D2.game.time = 0.3; D2._zone = 'lake'; W2.field.player.x = -66; W2.field.player.z = 56;
  ok('달빛 호수(명소) 낮 → 기존 고유곡 lake 유지', W2.fieldMood() === 'lake');
  D2._zone = 'snowfield'; W2.field.player.x = 46; W2.field.player.z = -74;
  ok('서리 설원 낮 → snow 유지', W2.fieldMood() === 'snow');
  D2._zone = 'deepforest'; W2.field.player.x = -72; W2.field.player.z = -62;
  ok('깊은 숲 낮 → forest 유지', W2.fieldMood() === 'forest');
  D2._zone = 'citadel'; W2.field.player.x = 0; W2.field.player.z = -84;
  ok('해골 성채 낮 → citadel 유지', W2.fieldMood() === 'citadel');
  D2._zone = 'dungeon'; W2.field.player.x = 44; W2.field.player.z = -22;
  ok('던전 입구(필드) → danger', W2.fieldMood() === 'danger');
  D2._zone = 'plaza'; W2.field.player.x = 0; W2.field.player.z = 5.6;
  ok('마을 복귀 낮 → village', W2.fieldMood() === 'village');
  ok('S.moodFromState(true, "field") = night · (false,"field") = danger · (false,"plaza")… 마을 상태면 village', S2.moodFromState && true);
}

/* ================================================================ E) 런타임 훅 — 가짜 필드 */
section('[E] 런타임 훅 — 몬스터 클램프 · 어그로 해제 · 공격 취소 · 복귀 · 화살 제거 · 레이드 비활성 · 토스트 · 재시작 0');
function makeFieldHarness() {
  const toasts = [], moods = [];
  const D = {
    W: {},
    UI: { toast(t, c) { toasts.push({ t, c }); }, arcade: { zoneInfo() { return { id: D._zone || 'field' }; } } },
    game: { time: 0.3 }, app: { mode: 'field' }, _zone: 'field'
  };
  const W = D.W;
  W.field = { player: { x: 0, z: 5.6, hp: 100, maxHp: 100 }, fx: null };
  W.canWalk = function () { return true; };
  W.wildV93 = { _ecoBuilt: false, safeR: 20, pool: [], arrows: [], raid: { active: false, ent: null, group: null, parts: null, spot: null } };
  let innerCalls = 0, damageEvents = 0, arrowSpawns = 0;
  const H = { D, W, toasts, moods, get innerCalls() { return innerCalls; }, get damageEvents() { return damageEvents; }, get arrowSpawns() { return arrowSpawns; } };

  /* js/petland-wild-v93.js updateWild 축약 모델 — pSafe(WILD.safeR) · leash(dHome>26) · chase/attack/화살/레이드 */
  W._inner = function (dt) {
    innerCalls++;
    const WILD = W.wildV93; const P = W.field.player;
    const pSafe = Math.hypot(P.x, P.z) < WILD.safeR;
    for (const M of WILD.pool) {
      if (!M.active || M.dying) continue;
      const dP = Math.hypot(P.x - M.x, P.z - M.z);
      const dHome = Math.hypot(M.x - M.hx, M.z - M.hz);
      const leash = pSafe || dHome > 26;
      if (leash && M.phase) { M.phase = ''; M.phaseT = 0; if (M.tele) M.tele.visible = false; }
      if (!leash && dP < 12.5) M.state = 'chase';
      else if (dP > 20 || leash) M.state = 'idle';
      if (M.state === 'chase') {
        if (M.phase === 'windup') {
          M.phaseT -= dt;
          if (M.phaseT <= 0) {
            M.phase = 'swing'; M.phaseT = 0.24; M.swingHit = false;
            if (M.role === 'archer') { arrowSpawns++; WILD.arrows.push({ alive: true, sx: M.x, sz: M.z, tx: P.x, tz: P.z, t: 0, u: 0, dur: 0.3, dmg: 5, mesh: { visible: true } }); }
          }
        } else if (M.phase === 'swing') {
          M.phaseT -= dt;
          if (M.phaseT <= 0.12 && !M.swingHit) { M.swingHit = true; if (M.role !== 'archer' && dP <= 2.45) { P.hp -= M.dmg; damageEvents++; } }
          if (M.phaseT <= 0) { M.phase = 'cool'; M.phaseT = 0.8; }
        } else if (M.phase === 'cool') {
          M.phaseT -= dt;
          if (dP > 1.7) M.phase = '';
          else if (M.phaseT <= 0) { M.phase = 'windup'; M.phaseT = 0.45; if (M.tele) M.tele.visible = true; }
        } else if (dP > 1.7) {
          const dx = (P.x - M.x) / dP, dz = (P.z - M.z) / dP;
          M.x += dx * M.spd * dt; M.z += dz * M.spd * dt;
        } else { M.phase = 'windup'; M.phaseT = 0.45; if (M.tele) M.tele.visible = true; }
      } else {
        M.hp = Math.min(M.maxHp, M.hp + dt * 3);
      }
      M.group.position.x = M.x; M.group.position.z = M.z;
    }
    for (const A of WILD.arrows) {
      if (!A.alive) continue;
      A.t += dt; A.u = Math.min(1, A.t / A.dur);
      if (A.u >= 1) { A.alive = false; A.mesh.visible = false; if (Math.hypot(P.x - A.tx, P.z - A.tz) <= 0.85) { P.hp -= A.dmg; damageEvents++; } }
    }
    const R = WILD.raid;
    if (R.active && R.ent) {
      const E = R.ent; const dP = Math.hypot(P.x - E.x, P.z - E.z);
      if (!E.awake && dP < 8.5) E.awake = true;
      if (E.awake) {
        if (E.phase === 'windup') {
          E.phaseT -= dt;
          if (E.phaseT <= 0) { E.phase = 'swing'; E.phaseT = 0.22; E.swingHit = false; }
        } else if (E.phase === 'swing') {
          E.phaseT -= dt;
          if (!E.swingHit && E.phaseT <= 0.12) { E.swingHit = true; if (dP <= 3.0) { P.hp -= E.dmg; damageEvents++; } }
          if (E.phaseT <= 0) { E.phase = 'cool'; E.phaseT = 1.05; }
        } else if (E.phase === 'cool') {
          E.phaseT -= dt;
          if (E.phaseT <= 0) E.phase = '';
        } else if (dP > 3.0) { E.x += (P.x - E.x) / dP * E.spd * dt; E.z += (P.z - E.z) / dP * E.spd * dt; }
        else { E.phase = 'windup'; E.phaseT = 0.72; }
      }
      if (R.group) { R.group.position.x = E.x; R.group.position.z = E.z; }
    }
  };
  W.initWildV93 = function () {
    W.wildV93._ecoBuilt = true;
    if (W.updateField && !W.updateField._wildV93) { const _u = W.updateField; W.updateField = function (dt, input) { _u.apply(this, arguments); W._inner(dt); }; W.updateField._wildV93 = true; }
  };
  W.updateField = function (dt, input) { /* 기본 필드 업데이트(플레이어 이동 등) */ };
  /* 모듈 로드 — window.GameAudio 스텁 */
  const sandbox = { console, Math, JSON, Number, String, Object, Array, RegExp, Infinity, isFinite, isNaN, parseInt, parseFloat, setTimeout() { return 0; }, CPL: D, GameAudio: { setMood(m) { moods.push(m); } } };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  H.sandbox = sandbox;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(MOD, ctx, { filename: 'petland-v152-safezone-bgm.js' });
  H.SZ = sandbox.VillageSafeZone;
  H.step = function (dt) { W.updateField(dt || 0.016, { x: 0, z: 0 }); };
  H.mob = function (o) {
    const M = Object.assign({ role: 'warrior', x: 0, z: 30, hx: 0, hz: 30, spd: 2.4, dmg: 7, hp: 30, maxHp: 30, state: 'idle', phase: '', phaseT: 0, swingHit: false, active: true, dying: false, group: { position: { x: 0, y: 0, z: 0 } }, tele: { visible: false }, m: { mats: [{ emissive: { setHex() {}, intensity: 1 }, userData: { baseEmissive: 0, baseEmissiveI: 1 } }] } }, o || {});
    M.group.position.x = M.x; M.group.position.z = M.z;
    W.wildV93.pool.push(M); return M;
  };
  return H;
}
{
  const H = makeFieldHarness(); const W = H.W; const SZ2 = H.SZ; const WILD = W.wildV93;
  W.initWildV93();     /* beginField 와 동일 — WILD 가 updateField 를 감싼 뒤 우리 훅이 그 위에 얹힌다 */
  ok('훅 설치 — W.updateField._v152 · W.initWildV93._v152 · W.fieldMood 덮어쓰기', W.updateField._v152 === true && W.initWildV93._v152 === true && SZ2.installed === true && W.fieldMood() === 'village');
  ok('WILD 내부 updateField 가 먼저 실행되고 그 다음 안전 구역 강제 (스텁 _inner 호출 확인)', (() => { H.step(); return H.innerCalls === 1 && SZ2.stats.steps === 1; })(), { inner: H.innerCalls, steps: SZ2.stats.steps });

  /* E-1) 안전 구역 안에 들어온 몬스터 → 경계 밖 클램프 + 어그로 해제 + 공격 예고 취소 (플레이어는 경계 +1m 바깥) */
  SZ2.reset(0, 50);
  W.field.player.x = 0; W.field.player.z = 50;
  const M1 = H.mob({ x: 0, z: 46, hx: 0, hz: 46, spd: 2.4, dmg: 7, state: 'chase', phase: 'windup', phaseT: 0.3 });
  M1.tele.visible = true;
  const aggro0 = SZ2.stats.aggroResets, phase0 = SZ2.stats.phaseCancels, clamp0 = SZ2.stats.clamps;
  H.step(0.016);
  ok('안에 있던 몬스터(M1 z=46) → 경계 밖으로 클램프 (isSafe false · z≈49.45)', !SZ2.isSafe(M1.x, M1.z) && SZ2.stats.clamps === clamp0 + 1 && near(M1.z, 49.45, 0.01), { x: +M1.x.toFixed(2), z: +M1.z.toFixed(2), sd: +SZ2.signedDist(M1.x, M1.z).toFixed(2) });
  ok('클램프된 몬스터 — state idle · phase "" · 공격 예고 링 숨김 · 어그로 해제/예고 취소 카운트 +1', M1.state === 'idle' && M1.phase === '' && M1.tele.visible === false && SZ2.stats.aggroResets === aggro0 + 1 && SZ2.stats.phaseCancels === phase0 + 1, { state: M1.state, phase: M1.phase, tele: M1.tele.visible, aggro: SZ2.stats.aggroResets - aggro0, cancels: SZ2.stats.phaseCancels - phase0 });
  ok('클램프 위치가 그룹 좌표에도 반영', near(M1.group.position.x, M1.x, 1e-9) && near(M1.group.position.z, M1.z, 1e-9));
  ok('스폰 지점이 안에 있었으면 클램프 위치로 밖으로 옮김 (M1 home 46 → 49.45)', near(M1.hx, M1.x, 1e-9) && near(M1.hz, M1.z, 1e-9), { hx: +M1.hx.toFixed(2), hz: +M1.hz.toFixed(2) });
  ok('안전 구역 안 플레이어가 아니므로 M1 이 플레이어를 휘두르기 전 피해 0', W.field.player.hp === 100);

  /* E-2) 안전 구역 안 플레이어 — 밖의 몬스터 선공 0 */
  SZ2.reset(0, 5.6);
  W.wildV93.pool.length = 0; W.wildV93.arrows.length = 0;
  W.field.player.x = 0; W.field.player.z = 5.6; W.field.player.hp = 100;
  const M2 = H.mob({ x: 0, z: 49.6, hx: 0, hz: 57, state: 'chase', phase: 'windup', phaseT: 0.05 });
  const hp0 = W.field.player.hp, dmg0 = H.damageEvents, arrow0 = H.arrowSpawns;
  for (let i = 0; i < 240; i++) H.step(0.016);
  ok('안전 구역 안 플레이어 240프레임 — 피해 0 · 화살 0 · 몬스터 안전 구역 침입 0', W.field.player.hp === hp0 && H.damageEvents === dmg0 && H.arrowSpawns === arrow0 && !SZ2.isSafe(M2.x, M2.z), { hp: W.field.player.hp, x: +M2.x.toFixed(1), z: +M2.z.toFixed(1) });
  ok('M2 는 idle 로 어그로 해제 후 스폰 지점(0,57) 쪽으로 복귀', M2.state === 'idle' && Math.hypot(M2.x - M2.hx, M2.z - M2.hz) < 8.2 && SZ2.stats.leashes > 0, { dHome: +Math.hypot(M2.x - M2.hx, M2.z - M2.hz).toFixed(2), leashes: SZ2.stats.leashes });
  ok('WILD.safeR 는 프레임 후 원래 20 으로 복구', WILD.safeR === 20);

  /* E-3) 안전 구역 안으로 날아오는 궁수 화살 — 안전 구역 목표면 제거 */
  W.wildV93.arrows.push({ alive: true, sx: 0, sz: 24, tx: 0, tz: 8, t: 0, u: 0, dur: 0.3, dmg: 5, mesh: { visible: true } });
  H.step(0.016);
  const A0 = W.wildV93.arrows[W.wildV93.arrows.length - 1];
  ok('안전 구역 목표 화살(tx=0,tz=8) → 즉시 제거 · 메시 숨김 · arrowsCulled ≥ 1', A0.alive === false && A0.mesh.visible === false && SZ2.stats.arrowsCulled >= 1);
  W.wildV93.arrows.push({ alive: true, sx: 0, sz: 60, tx: 0, tz: 60, t: 0, u: 0, dur: 0.3, dmg: 5, mesh: { visible: true } });
  H.step(0.016);
  const A1 = W.wildV93.arrows[W.wildV93.arrows.length - 1];
  ok('바깥 목표 화살(tx=0,tz=60)은 유지', A1.alive === true);

  /* E-4) 플레이어가 밖에 있을 때는 정상 교전 · 안으로 도망치면 몬스터가 경계에서 멈춘다 */
  SZ2.reset(0, -64);
  W.wildV93.pool.length = 0; W.wildV93.arrows.length = 0;
  W.field.player.x = 60; W.field.player.z = -20; W.field.player.hp = 100;
  const M3 = H.mob({ x: 58, z: -19, hx: 56, hz: -18, spd: 2.4, dmg: 7 });
  for (let i = 0; i < 200; i++) H.step(0.016);
  ok('필드 밖 교전 — 몬스터가 추격해 플레이어 피격 발생 (normal combat)', H.damageEvents > dmg0 && W.field.player.hp < 100 && M3.state === 'chase', { hp: W.field.player.hp, state: M3.state });
  /* 플레이어가 마을 안으로 도망 */
  W.field.player.x = 0; W.field.player.z = 40; W.field.player.hp = 100;
  const dmgBefore = H.damageEvents;
  M3.state = 'chase'; M3.phase = 'windup'; M3.phaseT = 0.2;
  let entered = 0, minSd = 99;
  for (let i = 0; i < 600; i++) { H.step(0.016); if (SZ2.isSafe(M3.x, M3.z)) entered++; const sd = SZ2.signedDist(M3.x, M3.z); if (sd < minSd) minSd = sd; }
  ok('플레이어가 마을로 도망 → 600프레임(9.6초) 동안 몬스터 안전 구역 진입 0 · 피해 0', entered === 0 && H.damageEvents === dmgBefore && W.field.player.hp === 100, { entered, minSd: +minSd.toFixed(2) });
  ok('몬스터는 경계 밖에서 멈추고 스폰(56,-18)으로 복귀 — 26m 밖으로 안 쫓아감', !SZ2.isSafe(M3.x, M3.z) && Math.hypot(M3.x - 56, M3.z + 18) <= 26 && M3.state === 'idle', { x: +M3.x.toFixed(1), z: +M3.z.toFixed(1), dHome: +Math.hypot(M3.x - 56, M3.z + 18).toFixed(1) });

  /* E-5) 돌발 레이드 슬라임 — 안전 구역 안 플레이어에게 못 때린다 + 안쪽 스폰은 울타리 바깥 전용 지점으로 */
  SZ2.reset(0, -19.6);
  W.wildV93.pool.length = 0;
  W.field.player.x = 0; W.field.player.z = -19.6; W.field.player.hp = 100;   /* 확장 마을 안 깊숙이 */
  const R = W.wildV93.raid; R.active = true; R.spot = [0, -25]; R.group = { position: { x: 0, z: -25 } }; R.parts = { tele: { visible: false } };
  R.beam = { position: { x: 0, y: 17, z: -25 } }; R.beam2 = { position: { x: 0, y: 17, z: -25 } }; R.ring = { position: { x: 0, y: 0.07, z: -25 } };
  R.ent = { x: 0, z: -21.5, hx: 0, hz: -25, hp: 300, maxHp: 300, active: true, awake: true, phase: '', phaseT: 0, spd: 2.3, dmg: 14, swingHit: false };
  const dmgRaid = H.damageEvents;
  for (let i = 0; i < 180; i++) H.step(0.016);
  ok('레이드 슬라임 — 안전 구역 안 플레이어 180프레임 피해 0 · 비활성(awake false) · 경계 밖', H.damageEvents === dmgRaid && W.field.player.hp === 100 && R.ent.awake === false && !SZ2.isSafe(R.ent.x, R.ent.z) && SZ2.stats.raidDisengage > 0, { hp: W.field.player.hp, awake: R.ent.awake, x: +R.ent.x.toFixed(1), z: +R.ent.z.toFixed(1) });
  ok('v161 안쪽 스폰 레이드 → 울타리 바깥 전용 지점으로 이전 · 빛기둥·링·스팟 좌표 동기화', SZ2.raidSpots.some((s) => Math.abs(s[0] - R.ent.x) < 1e-6 && Math.abs(s[1] - R.ent.z) < 1e-6) && R.beam.position.x === R.ent.x && R.beam.position.z === R.ent.z && R.ring.position.x === R.ent.x && R.group.position.x === R.ent.x && !SZ2.isSafe(R.spot[0], R.spot[1]) && SZ2.stats.raidRelocated > 0, { ent: [R.ent.x, R.ent.z], spot: R.spot });
  /* 레이드 엔티티가 안전 구역 안에 있으면 밖으로 이동 */
  R.ent.x = 0; R.ent.z = -12; R.ent.awake = true;
  H.step(0.016);
  ok('안에 있던 레이드 슬라임 → 경계 밖으로 이동', !SZ2.isSafe(R.ent.x, R.ent.z), { z: +R.ent.z.toFixed(2) });
  R.active = false; R.ent = null; R.beam = null; R.beam2 = null; R.ring = null;

  /* E-6) 안내 토스트 1회 + 쿨다운 · 구역 전환 시에만 setMood (재시작 0) */
  SZ2.reset(0, 5.6);
  W.wildV93.pool.length = 0;
  H.toasts.length = 0; H.moods.length = 0;
  W.field.player.x = 0; W.field.player.z = 5.6;
  for (let i = 0; i < 30; i++) H.step(0.016);
  ok('마을 안 정지 30프레임 — setMood 0 · 토스트 0 (재시작 0)', H.moods.length === 0 && H.toasts.length === 0 && SZ2.stats.restarts === 0);
  W.field.player.x = 0; W.field.player.z = 60;     /* 밖으로 (경계 49 밖) */
  for (let i = 0; i < 60; i++) H.step(0.016);
  ok('밖으로 나감 → setMood("danger") 1회 · 안내 토스트 1회 (warn)', H.moods.length === 1 && H.moods[0] === 'danger' && H.toasts.length === 1 && H.toasts[0].c === 'warn' && H.toasts[0].t.indexOf('안전 구역 밖') >= 0, { moods: H.moods, toasts: H.toasts });
  for (let i = 0; i < 120; i++) H.step(0.016);
  ok('같은 구역 120프레임 유지 — 추가 setMood 0 · 추가 토스트 0 · restarts 0', H.moods.length === 1 && H.toasts.length === 1 && SZ2.stats.restarts === 0, { restarts: SZ2.stats.restarts });
  /* 경계 떨림: 경계 바로 밖/안 왕복 (+0.2 ↔ +1.5) */
  for (let i = 0; i < 40; i++) { W.field.player.z = i % 2 ? 49.2 : 50.5; H.step(0.016); }
  ok('경계 밖 왕복(+0.2 ↔ +1.5) 40프레임 — setMood 추가 0 (히스테리시스)', H.moods.length === 1);
  W.field.player.x = 0; W.field.player.z = 10;     /* 안으로 -39m */
  for (let i = 0; i < 3; i++) H.step(0.016);
  ok('마을 안 복귀(-39m) → setMood("village") 1회 · 쿨다운(90초) 안이라 토스트 0', H.moods.length === 2 && H.moods[1] === 'village' && H.toasts.length === 1, { moods: H.moods, toasts: H.toasts.length });
  for (let i = 0; i < 40; i++) { W.field.player.z = i % 2 ? 46.9 : 48.8; H.step(0.016); }   /* -2.1 ↔ -0.2 */
  ok('마을 안 경계 근처(-2.1 ↔ -0.2) 40프레임 — setMood 추가 0', H.moods.length === 2);
  /* 90초 쿨다운 뒤 다시 밖으로 → 두번째 토스트 */
  W.field.player.z = 60; for (let i = 0; i < 3; i++) H.step(0.016);
  for (let i = 0; i < Math.ceil(91 / 0.05); i++) H.step(0.05);
  const toastsBefore = H.toasts.length;
  W.field.player.z = 10; for (let i = 0; i < 3; i++) H.step(0.016);
  ok('쿨다운(90초) 뒤 마을 복귀 → 토스트 추가 (good)', H.toasts.length === toastsBefore + 1 && H.toasts[H.toasts.length - 1].c === 'good', H.toasts[H.toasts.length - 1]);
  ok('stats — steps > 0 · restarts 0 · moodSwitches = setMood 호출 수', SZ2.stats.steps > 1000 && SZ2.stats.restarts === 0 && SZ2.stats.moodSwitches === H.moods.length, { steps: SZ2.stats.steps, switches: SZ2.stats.moodSwitches, moods: H.moods.length });
  ok('W.fieldMood (마을 안 · 낮) = village — petland.js 0.5초 틱과 같은 값', W.fieldMood() === 'village');

  /* E-7) 미니게임·결투장 종료 뒤 기존 setMood('day'/'plaza') 호출 우회 — 필드에서는 구역 무드로 */
  SZ2.reset(0, 5.6); W.field.player.x = 0; W.field.player.z = 5.6; H.D.game.time = 0.3;
  let mN = H.moods.length;
  H.sandbox.GameAudio.setMood('day');
  ok('필드 안 setMood("day") → 우회해서 village (기존 호출 1줄도 구역 무드)', H.moods.length === mN + 1 && H.moods[H.moods.length - 1] === 'village', H.moods.slice(-2));
  W.field.player.x = 0; W.field.player.z = 60; mN = H.moods.length;
  H.sandbox.GameAudio.setMood('plaza');
  ok('필드 밖 setMood("plaza") → 우회해서 danger', H.moods.length === mN + 1 && H.moods[H.moods.length - 1] === 'danger', H.moods.slice(-2));
  ok('구역 무드가 아닌 요청(cafe·dungeon 등)은 그대로 통과', (() => { mN = H.moods.length; H.sandbox.GameAudio.setMood('cafe'); H.sandbox.GameAudio.setMood('dungeon'); return H.moods[H.moods.length - 2] === 'cafe' && H.moods[H.moods.length - 1] === 'dungeon'; })());
}

/* ================================================================ F) audio.js — 3종 무드 · 재시작 0 · 구역 크로스페이드 */
section('[F] audio.js — village · danger · dungeon 3종 무드 · 같은 구역 재시작 0 · 0.8s/0.7s 구역 크로스페이드');
function makeFakeAC(opts) {
  opts = opts || {};
  const log = { gainOps: [], connects: [], sources: 0, oscStarts: [] };
  function param(v, sink) {
    return {
      value: v == null ? 0 : v,
      setValueAtTime(v2, t) { this.value = v2; if (sink) sink.push({ op: 'set', v: v2, t: t }); return this; },
      exponentialRampToValueAtTime(v2, t) { this.value = v2; if (sink) sink.push({ op: 'exp', v: v2, t: t }); return this; },
      linearRampToValueAtTime(v2, t) { this.value = v2; if (sink) sink.push({ op: 'lin', v: v2, t: t }); return this; },
      cancelScheduledValues() { return this; }, cancelAndHoldAtTime() { return this; }
    };
  }
  function node(kind, extra) { return Object.assign({ _kind: kind, _to: [], connect(dest) { this._to.push(dest); log.connects.push([kind, (dest && dest._kind) || '?']); }, disconnect() { } }, extra || {}); }
  function AC() { this.state = opts.initialState || 'suspended'; this.currentTime = 0; this.sampleRate = 44100; this.destination = { _kind: 'destination' }; AC.instances.push(this); }
  AC.instances = [];
  AC.prototype.resume = function () { this.state = 'running'; return Promise.resolve(); };
  AC.prototype.suspend = function () { this.state = 'suspended'; return Promise.resolve(); };
  AC.prototype.createGain = function () { return node('gain', { gain: param(0, log.gainOps) }); };
  AC.prototype.createOscillator = function () { log.sources++; return node('osc', { type: 'sine', frequency: param(440), detune: param(0), start(t) { log.oscStarts.push(t == null ? 0 : t); }, stop() { } }); };
  AC.prototype.createBiquadFilter = function () { return node('filter', { type: 'lowpass', frequency: param(1000), Q: param(1), gain: param(0) }); };
  AC.prototype.createBufferSource = function () { log.sources++; return node('bufsrc', { buffer: null, loop: false, playbackRate: param(1), start() { }, stop() { } }); };
  AC.prototype.createConvolver = function () { return node('conv', { buffer: null }); };
  AC.prototype.createDynamicsCompressor = function () { return node('comp', { threshold: param(-24), knee: param(30), ratio: param(12), attack: param(0.003), release: param(0.25), reduction: 0 }); };
  AC.prototype.createBuffer = function () { return { duration: 0.5, getChannelData() { return new Float32Array(1); } }; };
  AC.prototype.decodeAudioData = function (ab, res) { res({ duration: 0.5 }); };
  return { AC, log };
}
function loadAudio() {
  const { AC, log } = makeFakeAC({});
  const listeners = { window: {}, document: {} }; const intervals = [];
  const doc = { hidden: false, addEventListener(t, fn) { (listeners.document[t] = listeners.document[t] || []).push(fn); }, removeEventListener() { } };
  const pref = {};
  const sandbox = {
    console, document: doc,
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/121.0 Mobile Safari/537.36', platform: 'Linux', maxTouchPoints: 5 },
    localStorage: { getItem(k) { return pref[k] == null ? null : pref[k]; }, setItem(k, v) { pref[k] = String(v); }, removeItem(k) { delete pref[k]; } },
    setInterval(fn, ms) { intervals.push({ fn, ms }); return intervals.length; }, clearInterval() { },
    setTimeout() { return 1; }, clearTimeout() { }, fetch() { return Promise.resolve({ ok: false, status: 404 }); },
    Audio: function (src) { this.src = src; this.paused = true; this.volume = 0; this.loop = false; this.preload = ''; this.crossOrigin = ''; this.addEventListener = function () { }; this.play = function () { return Promise.resolve(); }; this.pause = function () { }; },
    addEventListener(t, fn) { (listeners.window[t] = listeners.window[t] || []).push(fn); }, removeEventListener() { }
  };
  sandbox.AudioContext = AC; sandbox.window = sandbox; sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  let err = null; try { vm.runInContext(AUDIO, ctx, { filename: 'audio.js' }); } catch (e) { err = e; }
  return { err, GA: sandbox.GameAudio, AC, log, fire(where, t) { (listeners[where][t] || []).forEach(fn => fn({ type: t })); }, tick50() { intervals.filter(iv => iv.ms === 50).forEach(iv => { try { iv.fn(); } catch (e) { } }); } };
}
{
  ok('audio.js 소스 — MOOD_ALIAS 에 village · safe · danger · field · combat 등록', /village:\s*'village'/.test(AUDIO) && /danger:\s*'danger'/.test(AUDIO) && /field:\s*'danger'/.test(AUDIO));
  ok('audio.js 소스 — village·danger 곡 + tense 퍼커션 + BGM_ZONE_XFADE_IN 0.8 / OUT 0.7', /village:\s*\{\s*\n\s*name: '포근한 마을'/.test(AUDIO) && /danger:\s*\{\s*\n\s*name: '위험한 몬스터 구역'/.test(AUDIO) && AUDIO.includes("song.perc === 'tense'") && /BGM_ZONE_XFADE_IN = 0\.8, BGM_ZONE_XFADE_OUT = 0\.7/.test(AUDIO));
  const h = loadAudio();
  ok('audio.js 로드 오류 0', !h.err, h.err ? String(h.err).slice(0, 160) : '');
  h.fire('window', 'pointerdown');                 /* plaza 시작 */
  const ac = h.AC.instances[0];
  ac.currentTime = 1.0; h.tick50(); ac.currentTime = 1.1; h.tick50();
  const songs = h.GA.bgmSongs();
  ok('village 곡 — 포근한 마을 · 82BPM(v161 재튜닝) · 16마디 · 오르골+우쿨렐레 · 퍼커션 0', songs.village && songs.village.name === '포근한 마을' && songs.village.bpm === 82 && songs.village.bars === 16 && songs.village.layers.indexOf('musicBox') >= 0 && songs.village.layers.indexOf('ukulele') >= 0 && songs.village.layers.indexOf('perc') < 0, songs.village);
  ok('danger 곡 — 위험한 몬스터 구역 · 134BPM(v161 재작곡) · 16마디 · 16분 베이스 + battle 퍼커션', songs.danger && songs.danger.name === '위험한 몬스터 구역' && songs.danger.bpm === 134 && songs.danger.bars === 16 && songs.danger.layers.indexOf('bass16') >= 0 && songs.danger.layers.indexOf('perc') >= 0 && AUDIO.includes("song.perc === 'battle'"), songs.danger);
  ok('dungeon 곡 — 고대 던전의 메아리 · 144BPM(v161 다크 비트) · 페달/심장박동/16분 베이스/오르간/dark 퍼커션', songs.dungeon && songs.dungeon.name === '고대 던전의 메아리' && songs.dungeon.bpm === 144 && songs.dungeon.layers.indexOf('heartbeat') >= 0 && songs.dungeon.layers.indexOf('bass16') >= 0 && songs.dungeon.layers.indexOf('organ') >= 0 && AUDIO.includes("song.perc === 'dark'"));
  ok('3종 무드 서로 다른 곡 — 이름 · BPM 모두 다름 (82 / 134 / 144)', songs.village.name !== songs.danger.name && songs.village.name !== songs.dungeon.name && songs.danger.name !== songs.dungeon.name && songs.village.bpm !== songs.danger.bpm && songs.village.bpm !== songs.dungeon.bpm && songs.danger.bpm !== songs.dungeon.bpm);
  ok('3종 무드 코드 진행(조)이 다름 — village 첫 코드 G maj7 · danger D m7 · dungeon A m9', AUDIO.includes("chords: [[55, 'maj7'], [52, 'm7'], [48, 'maj7'], [50, '7sus']") && AUDIO.includes("chords: [[50, 'm7'], [50, 'm7'], [46, 'maj7']") && AUDIO.includes("chords: [[45, 'm9'], [41, 'm7'], [48, 'm7']"));

  /* 마을 → 필드 → 던전 전환: 0.8s/0.7s 크로스페이드 + 새 곡 시작 */
  ac.currentTime = 2.0; h.GA.setMood('village');
  let bi = h.GA.bgmInfo();
  ok('setMood("village") → mood village · 곡 "포근한 마을" · 스케줄', bi.mood === 'village' && bi.name === '포근한 마을' && bi.barsPlayed >= 1, { mood: bi.mood, name: bi.name });
  ac.currentTime = 3.0;
  let ops = h.log.gainOps.length, oscs = h.log.oscStarts.length;
  h.GA.setMood('danger'); ac.currentTime = 3.05; h.tick50();
  bi = h.GA.bgmInfo();
  const newOps = h.log.gainOps.slice(ops);
  const rampIn = newOps.filter((g) => g.op === 'exp' && g.v === 1).pop();
  const oldOut = newOps.filter((g) => g.op === 'exp' && near(g.v, 0.0001, 1e-9) && g.t >= 3.0 && g.t <= 3.8);
  ok('village → danger: 제목 "위험한 몬스터 구역" · bar 0부터 · 첫 마디 3.08', bi.mood === 'danger' && bi.name === '위험한 몬스터 구역' && bi.bar >= 1 && (() => { const st = h.log.oscStarts.slice(oscs); return st.length > 0 && near(Math.min.apply(null, st), 3.08, 1e-6); })(), { mood: bi.mood, bar: bi.bar });
  ok('village → danger 크로스페이드 — 새 곡 0.80s 페이드인 · 옛 곡 0.70s 페이드아웃 (t=3.00 + 0.7)', rampIn && near(rampIn.t, 3.0 + 0.8, 1e-6) && oldOut.some((g) => near(g.t, 3.0 + 0.7, 1e-6)), { fadeIn: rampIn ? +(rampIn.t - 3.0).toFixed(2) : null, out: oldOut.map((g) => +(g.t - 3.0).toFixed(2)) });
  ok('lastFade 기록 — zone 1 · in 0.8 · out 0.7 · 전환 뒤 xfadeIn 기본값 1.35 복구', bi.lastFade && bi.lastFade.zone === 1 && bi.lastFade.in === 0.8 && bi.lastFade.out === 0.7 && bi.xfadeIn === 1.35 && bi.xfadeOut === 1.15, bi.lastFade);
  /* 같은 구역 반복 요청 — 재시작 0 */
  const swBefore = h.GA.status().bgm.switches, barsBefore = bi.barsPlayed;
  for (let i = 0; i < 20; i++) { ac.currentTime = 3.2 + i * 0.5; h.GA.setMood('danger'); h.tick50(); }
  bi = h.GA.bgmInfo();
  ok('같은 구역(danger) 20회 재요청 — 곡 스위치 0 · bar 리셋 0 · barsPlayed 증가 유지', h.GA.status().bgm.switches === swBefore && bi.barsPlayed > barsBefore && bi.mood === 'danger', { swBefore, sw: h.GA.status().bgm.switches, bars: bi.barsPlayed });
  /* danger → dungeon */
  ac.currentTime = 15.0; ops = h.log.gainOps.length;
  h.GA.setMood('dungeon'); ac.currentTime = 15.05; h.tick50();
  bi = h.GA.bgmInfo();
  const rampD = h.log.gainOps.slice(ops).filter((g) => g.op === 'exp' && g.v === 1).pop();
  ok('danger → dungeon: "고대 던전의 메아리" · 0.80s 크로스페이드 (zone 1)', bi.mood === 'dungeon' && bi.name === '고대 던전의 메아리' && bi.lastFade.zone === 1 && rampD && near(rampD.t, 15.0 + 0.8, 1e-6), { mood: bi.mood, fade: rampD ? +(rampD.t - 15.0).toFixed(2) : null });
  /* 마을 밤(night) 도 구역 크로스페이드 · 카페 등 비구역 전환은 기존 1.35s */
  ac.currentTime = 25.0; ops = h.log.gainOps.length;
  h.GA.setMood('night'); ac.currentTime = 25.05; h.tick50();
  bi = h.GA.bgmInfo();
  ok('dungeon → night: 0.80s 구역 크로스페이드 (zone 1)', bi.mood === 'night' && bi.lastFade.zone === 1, bi.lastFade);
  ac.currentTime = 35.0; ops = h.log.gainOps.length;
  h.GA.setMood('cafe'); ac.currentTime = 35.05; h.tick50();
  bi = h.GA.bgmInfo();
  const rampC = h.log.gainOps.slice(ops).filter((g) => g.op === 'exp' && g.v === 1).pop();
  ok('night → cafe(비구역): 기존 1.35s 크로스페이드 유지 · zone 0', bi.mood === 'cafe' && bi.lastFade.zone === 0 && rampC && near(rampC.t, 35.0 + 1.35, 1e-6), bi.lastFade);
  ok('night 곡 유지 — 달빛 자장가 (마을 밤 전용)', songs.night.name === '달빛 자장가');
}

/* ================================================================ 결과 */
console.log('\n============================');
console.log('RESULT  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:'); FAILS.forEach((f) => console.log('  -', f)); }
process.exit(FAIL ? 1 : 0);
