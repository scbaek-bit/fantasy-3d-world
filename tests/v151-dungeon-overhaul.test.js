/* v151 병렬 5 — 던전 전면 리뉴얼 회귀 (Node + jsdom · Chromium 생략)
   사용자 실기기 제보 6건 + 긴급 지시 2건:
     #66845 던전 스킬 ②③·ULT 라우팅 · 44106 함정 마법진 · 44112/44110 보스 예고 3D 교체
     44112/44110 상단 3중 충돌 0 (수직 레인) · 44106/44110 말풍선 비겹침 · 방 이름 잘림
     #66951 보스 격파 시 강제 귀환 금지 → `던전 클리어!` 카드 · 쓰러졌어요 모달
     #66963 보스 방 3D 귀환 포탈(들어가면 마을로) + 보상 상자
   실행: node tests/v151-dungeon-overhaul.test.js */
process.env.NODE_PATH = process.env.CPL_TEST_NODE_MODULES || '/workspace/.tools/test/node_modules';
require('module').Module._initPaths();
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const read = (r) => fs.readFileSync(path.join(ROOT, r), 'utf8');

const fails = []; let passes = 0;
function ok(cond, msg){ if (cond) passes++; else fails.push(msg); }
function eq(a, b, msg){ ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function near(a, b, eps, msg){ ok(Math.abs(a - b) <= eps, msg + ' (got ' + a + ', want ~' + b + ')'); }

/* ================================================================ 0) 소스 계약 — 파일 구성 */
const indexSrc = read('index.html');
const dungeonSrc = read('js/petland-dungeon.js');
const mainSrc = read('js/petland.js');
const v143Src = read('js/petland-v143-skills.js');
const cssSrc = read('style-v151-dungeon.css');
const bubbleSrc = read('js/petland-v151-dungeon-ui.js');

/* ---- index.html ---- */
ok(indexSrc.indexOf('style-v151-dungeon.css') >= 0, 'index: style-v151-dungeon.css 링크');
ok(indexSrc.indexOf('style-v151-dungeon.css') > indexSrc.indexOf('style-v148-title-returning.css'), 'index: v151 CSS 가 마지막 스타일 링크 뒤(최후 로드)');
ok(indexSrc.indexOf('js/petland-v151-dungeon-ui.js') > indexSrc.indexOf('js/petland.js'), 'index: v151 dungeon-ui 스크립트가 petland.js 뒤');
ok(indexSrc.indexOf('js/petland-v151-dungeon-ui.js') < indexSrc.indexOf('js/petland-v96-core.js'), 'index: v151 dungeon-ui 는 v96-core 앞 (UI.bubbleAt/updateEmotes 정의 후)');
const dgHtml = indexSrc.slice(indexSrc.indexOf('id="dungeonUI"'), indexSrc.indexOf('<!-- 오락실 허브 -->'));
ok(dgHtml.indexOf('class="dg-vitals glass"') >= 0, 'index: .dg-vitals HP+MP 2단 바 컨테이너');
ok(dgHtml.indexOf('id="dungeonHpFill"') >= 0 && dgHtml.indexOf('id="dungeonHp"') >= 0, 'index: HP 바·수치 유지');
ok(dgHtml.indexOf('id="dungeonMpFill"') >= 0 && dgHtml.indexOf('id="dungeonMp"') >= 0, 'index: 던전 MP 바 필수 추가');
ok(dgHtml.indexOf('<small>MP</small>') >= 0 && dgHtml.indexOf('<small>HP</small>') >= 0, 'index: HP/MP 라벨');
const topBlock = dgHtml.slice(dgHtml.indexOf('class="dg-top glass"'), dgHtml.indexOf('class="dg-vitals'));
ok(topBlock.indexOf('id="dungeonExit"') >= 0 && topBlock.indexOf('id="dungeonRoom"') >= 0, 'index: dg-top = 헤더(나가기 | 방 이름)만');
ok(topBlock.indexOf('dungeonHpFill') < 0 && topBlock.indexOf('dg-hp') < 0, 'index: HP 바는 dg-top 밖(2행 레인)으로 분리');
ok(dgHtml.indexOf('id="dungeonBoss"') >= 0 && dgHtml.indexOf('id="dungeonClear"') >= 0, 'index: 보스 바 · 클리어 오버레이 유지');
ok(dgHtml.indexOf('id="dungeonRoom"') < dgHtml.indexOf('class="dg-vitals') && dgHtml.indexOf('class="dg-vitals') < dgHtml.indexOf('id="dungeonBoss"'), 'index: DOM 순서 헤더 → 바이탈 → 보스');

/* ---- CSS 레인 ---- */
['--dg-l1', '--dg-l2', '--dg-l3', '--dg-l4', '--dg-l5', '--dg-l6', '--dg-l7'].forEach(v => ok(cssSrc.indexOf(v) >= 0, 'css: ' + v + ' 레인 변수'));
const laneOff = {};
for (let i = 1; i <= 7; i++) {
  if (i === 1) { ok(cssSrc.indexOf('--dg-l1: var(--dg-safe);') >= 0, 'css: --dg-l1 = safe + 0 (헤더 1행)'); laneOff[i] = 0; continue; }
  const m = cssSrc.match(new RegExp('--dg-l' + i + ':\\s*calc\\(var\\(--dg-safe\\) \\+ (\\d+)px\\)'));
  ok(!!m, 'css: --dg-l' + i + ' = safe + Npx');
  laneOff[i] = m ? +m[1] : NaN;
}
const laneHeights = { 1: 40, 2: 40, 3: 32, 4: 32, 5: 34, 6: 34, 7: 62 };
let laneOverlap = 0, minGap = 999;
for (let i = 1; i < 7; i++) {
  const bottomI = laneOff[i] + laneHeights[i], topJ = laneOff[i + 1];
  const gap = topJ - bottomI; if (gap < 0) laneOverlap += -gap; minGap = Math.min(minGap, gap);
}
eq(laneOverlap, 0, 'css: 7개 수직 레인 겹침 0px² (safe-area 기준 고정)');
ok(minGap >= 3, 'css: 레인 간 최소 간격 ≥ 3px (got ' + minGap + ')');
ok(cssSrc.indexOf('top: var(--dg-l1)') >= 0 && cssSrc.indexOf('top: var(--dg-l2)') >= 0 && cssSrc.indexOf('top: var(--dg-l3)') >= 0, 'css: 헤더·바이탈·보스가 각 레인 사용');
ok(cssSrc.indexOf('#comboHud') >= 0 && cssSrc.indexOf('top: var(--dg-l4)') >= 0, 'css: 콤보 배지 = 4행 (보스 바 아래)');
ok(cssSrc.indexOf('top: var(--dg-l5)') >= 0 && cssSrc.indexOf('#toastLayer') >= 0, 'css: 토스트 = 5행 (보스·콤보 아래)');
ok(cssSrc.indexOf('top: var(--dg-l6)') >= 0 && cssSrc.indexOf('#dgBossBanner') >= 0, 'css: 보스 배너 = 6행');
ok(cssSrc.indexOf('top: var(--dg-l7)') >= 0 && cssSrc.indexOf('#dungeonMinimap') >= 0, 'css: 미니맵 = 7행');
/* 토스트: 검정 반투명 폐지 → 웜크림/딥틸 */
const toastCss = cssSrc.slice(cssSrc.indexOf('#toastLayer .v9-toast'), cssSrc.indexOf('#toastLayer .v9-toast') + 700);
ok(toastCss.indexOf('#FFF7E6') >= 0 && toastCss.indexOf('#0E3B37') >= 0 && toastCss.indexOf('#0D7A70') >= 0, 'css: 던전 토스트 = 웜크림 배경/딥틸 글자/딥틸 테두리');
ok(cssSrc.indexOf('white-space: nowrap') >= 0 && cssSrc.indexOf('clamp(11px, 3.15vw, 13px)') >= 0, 'css: 방 이름 반응형 clamp + nowrap (잘림 0)');
ok(cssSrc.indexOf('.dg-vitals .dg-mp .bar i') >= 0 && cssSrc.indexOf('.dg-vitals .dg-hp .bar i') >= 0, 'css: HP(적)/MP(청) 바 색 분리');
ok(cssSrc.indexOf('body.mode-dungeon') >= 0, 'css: 모든 규칙이 던전 모드 스코프');
ok(cssSrc.indexOf('.dg-clear .res-card') >= 0 && cssSrc.indexOf('#FFF7E6') >= 0 && cssSrc.indexOf('#0D7A70') >= 0, 'css: 클리어/쓰러짐 카드 웜크림/딥틸');
ok(cssSrc.indexOf('#dgClearExit') >= 0 && cssSrc.indexOf('#dgClearNext') >= 0 && cssSrc.indexOf('#dgClearStay') >= 0, 'css: 클리어 버튼 3종 위계 스타일');
ok(cssSrc.indexOf('#dgDownRetry') >= 0 && cssSrc.indexOf('#dgDownExit') >= 0, 'css: 쓰러짐 버튼 2종 스타일');
ok(cssSrc.indexOf('.dg-clear') >= 0 && cssSrc.indexOf('z-index: 74') >= 0, 'css: 클리어 오버레이가 HUD 레인 위');
/* 방 이름 길이 시뮬레이션 — 360px · 390px 에서 clamp 폰트로도 실제 폭이 헤더 가용폭 안에 들어오는지 */
function roomTextW(text, vw) {
  const fs2 = Math.max(11, Math.min(13, vw * 0.0315));
  let w = 0; for (const ch of text) w += (ch === ' ' ? 0.35 : /[0-9]/.test(ch) ? 0.56 : /[·\/]/.test(ch) ? 0.45 : 0.98) * fs2;
  return w;
}
['1층 · 수호자의 대성당 12/12', '1층 · 고대 석실 3/12', '3층 · 심연의 제단 11/12'].forEach(t => {
  [360, 390].forEach(vw => {
    const avail = vw - 16 - 16 - 92 - 8 - 4; /* 좌우 8 + 헤더 패딩 16 + 나가기 버튼 ~92 + gap 8 + room 패딩 4 */
    ok(roomTextW(t, vw) <= avail, '방 이름 폭: "' + t + '" @' + vw + 'px (' + roomTextW(t, vw).toFixed(1) + ' ≤ ' + avail + ')');
  });
});
const oldRoomFmt = "_dth ? _dth.ko + ' · ' : ''";
ok(mainSrc.indexOf(oldRoomFmt) < 0, 'petland.js: 옛 방 이름(층 테마명 나열 + 괄호) 제거');
ok(mainSrc.indexOf("(_rr.ko || _bi.ko || '던전') + ' ' + (ds.roomNow + 1) + '/' + ds.roomCount") >= 0, 'petland.js: 간결 표기 `N층 · 방 이름 i/12`');

/* ================================================================ 1) #66845 — 던전 스킬 ②③·ULT 라우팅 */
ok(v143Src.indexOf("if (_mode === 'dungeon') return castDungeon(Fd, h, g, cls, def, slot);") >= 0, 'v143: cast → dungeon 라우팅');
ok(v143Src.indexOf('function castDungeon(') >= 0 && v143Src.indexOf('function castDungeonUlt(') >= 0, 'v143: castDungeon / castDungeonUlt 구현');
ok(v143Src.indexOf('W.dungeonDealAoe') >= 0, 'v143: W.dungeonDealAoe 직접 타격');
ok(v143Src.indexOf("W.dungeonForceSkill = function") >= 0 && v143Src.indexOf('return cast(0);') >= 0, 'v143: 던전 ①버튼/R키 → cast(0) 래핑');
ok(v143Src.indexOf("(D.app.mode === 'field' || D.app.mode === 'dungeon')") >= 0, 'v143: ②③·ULT 버튼 pointerup 이 던전에서도 cast');
ok(v143Src.indexOf("const Fd = (_tickMode === 'dungeon') ? W.dungeon : W.field;") >= 0, 'v143: tick 이 던전 홀더 쿨·ULT 쿨 감산');
ok(v143Src.indexOf("const Fd = (_mode === 'dungeon') ? (W.dungeon || null) : W.field;") >= 0, 'v143: syncHud 던전 홀더 cd 표시');
ok(v143Src.indexOf('V144VFX') >= 0 && v143Src.indexOf('shockwave') >= 0 && v143Src.indexOf('createSparkBurst') >= 0, 'v143: ULT 3D 이펙트 V144VFX 연동');
ok(v143Src.indexOf('G.camShake') >= 0 && v143Src.indexOf('G.hitstopT') >= 0, 'v143: 던전 스킬 카메라 쉐이크·히트스톱');
ok(v143Src.indexOf('G._v143UltCd = def.cd') >= 0 && v143Src.indexOf('setCd(G, slot | 0, def.cd)') >= 0, 'v143: 던전 쿨타임 기록');
ok(v143Src.indexOf('spendMp(def.mp)') >= 0, 'v143: 던전 MP 차감');
ok(v143Src.indexOf('RingGeometry') < 0 && !/fx\.ring\s*\(/.test(v143Src) && v143Src.indexOf('FX.rings') < 0 && v143Src.indexOf('ctx.arc') < 0, 'v143: 평면 링·ctx.arc 금지 규칙 유지');
ok(dungeonSrc.indexOf('W.dungeonDealAoe = function') >= 0, 'dungeon: W.dungeonDealAoe 공개 API');
ok(dungeonSrc.indexOf('W.dungeonHitBoss(out.bossDmg)') >= 0, 'dungeonDealAoe: 보스 피격 → dungeonHitBoss');
ok(dungeonSrc.indexOf('damageMob(m, Math.max(1, Math.round(d)), opts.color') >= 0, 'dungeonDealAoe: 몹 피격 → damageMob');
ok(mainSrc.indexOf("getElementById('dungeonMpFill')") >= 0 && mainSrc.indexOf("getElementById('dungeonMp')") >= 0, 'petland.js: 던전 MP 바 갱신');

/* ================================================================ 2) 44106 — 함정 마법진 (살구색 민무늬 원판 제거) */
ok(dungeonSrc.indexOf('RingGeometry(1.02, 1.28') < 0, '함정: 평면 RingGeometry 경고 링 제거');
ok(dungeonSrc.indexOf('CircleGeometry(1.34') < 0, '함정: 살구색 평면 원판(CircleGeometry) 제거');
ok(dungeonSrc.indexOf('0xffb090') < 0, '함정: 살구색 spikeMat 제거');
ok(dungeonSrc.indexOf('CylinderGeometry(1.36, 1.46, 0.12') >= 0, '함정: 어두운 3D 석재 받침');
ok(dungeonSrc.indexOf('new THREE.ConeGeometry(0.24, 1.5, 5)') >= 0, '함정: 3D 철제 가시 콘');
ok(dungeonSrc.indexOf('function dgMagicCircleTex(kind)') >= 0, 'Kenney 마법진 데칼 텍스처 생성기');
ok(dungeonSrc.indexOf("assets/vfx/kenney/magic_01.webp") >= 0 && dungeonSrc.indexOf("assets/vfx/kenney/circle_03.webp") >= 0, '데칼: 실제 kenney magic_01 + circle_03 텍스처 사용');
ok(dungeonSrc.indexOf('const trapMagicTex = dgMagicCircleTex(\'disc\')') >= 0, '함정: 마법진 데칼 텍스처 적용');
ok(dungeonSrc.indexOf('tr.decal.rotation.z = (tr.decal.rotation.z || 0) + dt * (2.0 + 3.2 * u)') >= 0, '함정: 데칼 회전 애니메이션');
ok(dungeonSrc.indexOf('tr.decal.rotation.z = (tr.decal.rotation.z || 0) + dt * 7.5') >= 0, '함정: 작동 시 빠른 회전');
ok(dungeonSrc.indexOf('decal.rotation.x = -Math.PI / 2; decal.position.set(d.x, 0.155, d.z)') >= 0, '함정: 데칼이 3D 받침 위에 놓임');

/* ================================================================ 3) 44112·44110 — 보스 강타/충격파/분노 예고 전면 교체 */
ok(dungeonSrc.indexOf('G.warning = {') < 0, '보스 예고: 옛 평면 G.warning(디스크/흰 테두리) 제거');
ok(dungeonSrc.indexOf('RingGeometry(0, 1, 80)') < 0 && dungeonSrc.indexOf('RingGeometry(.958, 1') < 0 && dungeonSrc.indexOf('RingGeometry(.375, 1') < 0, '보스 예고: RingGeometry 원판·링 0');
ok(dungeonSrc.indexOf('new THREE.TorusGeometry(1, tube, 8, 72)') >= 0, '보스 예고: 슬림 반투명 TorusGeometry 링');
ok(dungeonSrc.indexOf('function dgBuildTelegraph(withInner, orderNo)') >= 0, '보스 예고: Kenney 마법진 데칼 빌더');
ok(dungeonSrc.indexOf('T.decalDisc.material.opacity = 0.40 + 0.55 * progress') >= 0, '보스 예고: 진행할수록 점점 밝아짐');
ok(dungeonSrc.indexOf('const sc = area.r * (1.0 - 0.10 * progress);') >= 0, '보스 예고: 점점 수축');
ok(dungeonSrc.indexOf('function dgSpawnRockBurst(x, z, radius, opt)') >= 0 && dungeonSrc.indexOf('dgSpawnRockBurst(B.tele.x, B.tele.z') >= 0, '보스 강타: 3D 돌가시 솟음');
ok(dungeonSrc.indexOf('function dgKenneyFlash(x, z, radius, opt)') >= 0 && dungeonSrc.indexOf("pick(['flame_02', 'flame_05'])") >= 0, '보스 강타: Kenney 불꽃/충격 스파이크');
ok(dungeonSrc.indexOf('dgSpawnRockBurst(w.x, w.z, w.r') >= 0 && dungeonSrc.indexOf('dgKenneyFlash(w.x, w.z, w.r') >= 0, '분노 폭발: 돌가시 + Kenney 스파이크');
ok(dungeonSrc.indexOf('G.fx.ring(B.tele.x, B.tele.z') < 0 && dungeonSrc.indexOf('g.fx.ring(w.x, w.z, { color: 0xffffff') < 0, '보스 예고: 흰 링/빨간 스플랫 fx.ring 제거');
ok(dungeonSrc.indexOf("dgSak3D(g.scene, 'ground_slam'") >= 0 && dungeonSrc.indexOf("dgSak3D(G2.scene, 'ground_slam'") >= 0 && dungeonSrc.indexOf('D.Sakuga.play(') < 0, '보스 예고: 3D 그라운드 슬램(dgSak3D) 연출 유지 · Sakuga 2D 0');
const ringCount = (dungeonSrc.match(/new THREE\.RingGeometry\(/g) || []).length;
eq(ringCount, 5, 'dungeon: 남은 RingGeometry 는 배경(방 경계·샘·보스 문)·몹 텔레 5개뿐 (예고/함정 0)');

/* ================================================================ 4) #66951 — 강제 귀환 금지 · 승리 연출 · 쓰러졌어요 */
ok(dungeonSrc.indexOf('기절!') < 0, 'dungeon: 옛 "기절! 입구에서…" 강제 리스폰 제거');
ok(dungeonSrc.indexOf('dgPlayerDown(\'rage\')') >= 0 && dungeonSrc.indexOf('dgPlayerDown(\'trap\')') >= 0 && dungeonSrc.indexOf('dgPlayerDown(\'mob\')') >= 0 && dungeonSrc.indexOf('dgPlayerDown(\'slam\')') >= 0, 'dungeon: 4개 사망 경로 전부 dgPlayerDown 라우팅');
eq((dungeonSrc.match(/p\.hp = p\.maxHp; const en = g\.rooms\[0\]/g) || []).length, 1, 'dungeon: 강제 리스폰 좌표 이동은 dungeonRevive 1곳에만');
ok(dungeonSrc.indexOf('function dgPlayerDown(cause)') >= 0 && dungeonSrc.indexOf("W.onDungeonDown(g.downInfo)") >= 0, 'dungeon: dgPlayerDown → W.onDungeonDown 모달');
ok(dungeonSrc.indexOf('W.dungeonRevive = function') >= 0 && dungeonSrc.indexOf("g.state = 'play'; g.downInfo = null;") >= 0, 'dungeon: W.dungeonRevive (다시 도전)');
ok(dungeonSrc.indexOf("G.state = 'victory';") >= 0, 'dungeon: 보스 격파 → victory 상태 (즉시 쫓아내기 아님)');
ok(dungeonSrc.indexOf('G.slowmoT = 0.8') >= 0 && dungeonSrc.indexOf('else if (G2.slowmoT > 0)') >= 0, 'dungeon: 0.8s 슬로모 승리 연출');
ok(dungeonSrc.indexOf('function dgTickVictory(rdt)') >= 0 && dungeonSrc.indexOf('dgSpawnReturnPortal();') >= 0 && dungeonSrc.indexOf('dgShowClearCard(v.res || g.bossResult);') >= 0, 'dungeon: 0.8s 뒤 클리어 카드 + 포탈');
ok(dungeonSrc.indexOf('W.dungeonTickVictory = function') >= 0, 'dungeon: dungeonTickVictory 공개');
ok(dungeonSrc.indexOf('G.clearStats = { floor: G.floor || 1, time: Math.round(G.t || 0)') >= 0, 'dungeon: 클리어 시간·콤보·보상 통계 저장');
ok(dungeonSrc.indexOf('G.fx.ring(B.x, B.z') < 0, 'dungeon: 승리 연출의 평면 fx.ring 제거');
/* petland.js 카드 */
ok(mainSrc.indexOf('>던전 클리어!<') >= 0, 'petland.js: `던전 클리어!` 타이틀');
ok(mainSrc.indexOf('class="dgc-met"><small>클리어 시간</small>') >= 0 && mainSrc.indexOf('class="dgc-met"><small>최고 콤보</small>') >= 0, 'petland.js: 클리어 시간·최고 콤보 표시');
ok(mainSrc.indexOf("dgcChip('🪙', '골드'") >= 0 && mainSrc.indexOf("dgcChip('⭐', '경험치'") >= 0 && mainSrc.indexOf("dgcChip('🎁', '보물 상자'") >= 0, 'petland.js: 골드·경험치·상자 보상 칩');
ok(mainSrc.indexOf('쓰러졌어요') >= 0 && mainSrc.indexOf('id="dgDownRetry"') >= 0 && mainSrc.indexOf('id="dgDownExit"') >= 0, 'petland.js: `쓰러졌어요` 카드 + [다시 도전]/[마을로]');
ok(mainSrc.indexOf("W.dungeonRevive && W.dungeonRevive()") >= 0, 'petland.js: 다시 도전 → W.dungeonRevive()');
const clearHtml = mainSrc.slice(mainSrc.indexOf("cl.innerHTML = '<div class=\"res-card win dg-clear-card\">'"), mainSrc.indexOf("cl.classList.add('on');", mainSrc.indexOf("dg-clear-card")));
ok(clearHtml.indexOf('id="dgClearExit"') < clearHtml.indexOf('id="dgClearNext"'), 'petland.js: [마을로](좌) → [다음 층 도전](우) 순서');
ok(clearHtml.indexOf('id="dgClearNext"') < clearHtml.indexOf('id="dgClearStay"'), 'petland.js: [계속 탐험] 은 메인 버튼 아래 보조');
ok(mainSrc.indexOf("if (g && g.state === 'clear') g.state = 'play'") >= 0, 'petland.js: 계속 탐험 → state=play (포탈 사용 가능)');
['더 강한 수호자가 기다려요', '희귀·신화 큐브 펫이 나타났어요', '층 보상 ×'].forEach(s => ok(mainSrc.indexOf(s) < 0, 'petland.js: 금지 문구 없음: ' + s));
ok(mainSrc.indexOf("W.dungeonRewardSummary('clear', res)") >= 0, 'petland.js: v127 보상 요약 헬퍼 계약 유지');
['id="dgClearNext"', 'id="dgClearStay"', 'id="dgClearExit"'].forEach(s => ok(mainSrc.indexOf(s) >= 0, 'petland.js: 기존 버튼 ID 유지 ' + s));

/* ================================================================ 5) #66963 — 보스 방 3D 귀환 포탈 */
ok(dungeonSrc.indexOf('function dgSpawnReturnPortal()') >= 0, '포탈: dgSpawnReturnPortal 구현');
ok(dungeonSrc.indexOf('new THREE.TorusGeometry(2.35, 0.24, 12, 48)') >= 0 && dungeonSrc.indexOf('new THREE.TorusGeometry(1.86, 0.08, 10, 44)') >= 0, '포탈: 3D Torus 아치 프레임 + 골드 이너링');
ok(dungeonSrc.indexOf('new THREE.TorusGeometry(cr, 0.035, 6, 36)') >= 0, '포탈: 3D 토러스 소용돌이 코일');
ok(dungeonSrc.indexOf('마을 귀환 포탈') >= 0 && dungeonSrc.indexOf('들어가면 마을로 돌아가요') >= 0, '포탈: 딥틸/골드 고대비 상호작용 배지');
ok(dungeonSrc.indexOf("grp.name = 'dgReturnPortal'") >= 0, '포탈: 씬 그룹 등록');
ok(dungeonSrc.indexOf('function dgPortalTick()') >= 0, '포탈: dgPortalTick 구현');
ok(dungeonSrc.indexOf('if (d <= p.r) { p.used = true; const ok = dgReturnToTown(\'portal\')') >= 0, '포탈: 반경 진입 → 마을 귀환 호출');
ok(dungeonSrc.indexOf("if (G.state !== 'play') return { entered: false, state: G.state };") >= 0, '포탈: 카드 열린 상태(clear/victory)에선 자동 귀환 안 함');
ok(dungeonSrc.indexOf('W.dungeonPortalTick = function') >= 0 && dungeonSrc.indexOf('W.dungeonPortalState = function') >= 0, '포탈: 테스트/QA API 공개');
ok(dungeonSrc.indexOf('function dgClearPortal()') >= 0 && dungeonSrc.indexOf('dgClearPortal(); G.victory = null;') >= 0, '포탈: 재진입·종료 시 정리');
ok(dungeonSrc.indexOf('portal.chest = ch; g.portalChest = ch;') >= 0 && dungeonSrc.indexOf('bonus: true') >= 0, '포탈: 보너스 황금 보물 상자 스폰');
ok(dungeonSrc.indexOf('dgReturnToTown') >= 0 && dungeonSrc.indexOf('D.app.exitDungeon()') >= 0, '포탈: D.app.exitDungeon 호출');
ok(mainSrc.indexOf('빛나는 <b>마을 귀환 포탈</b>로 들어가도 마을로 돌아가요') >= 0, 'petland.js: 클리어 카드에 포탈 안내');

/* ================================================================ 6) 44106·44110 — 말풍선 규칙 소스 */
ok(dungeonSrc.indexOf('(m.RT ? m.RT.h : 1.4) + 1.15') >= 0, 'dungeon: 몹 말풍선 앵커 h+1.15 로 상향(HP 바 h+0.34 와 분리)');
ok(bubbleSrc.indexOf('W.DG_BUBBLE_MAX = 2') >= 0 && bubbleSrc.indexOf('W.DG_BUBBLE_GAP = 6') >= 0, 'bubble: 상한 2개 · 간격 6px 상수');
ok(bubbleSrc.indexOf('while (B.length >= (W.DG_BUBBLE_MAX || 2))') >= 0, 'bubble: UI.bubbleAt 래핑 — 3번째 진입 시 가장 오래된 것 제거');
ok(bubbleSrc.indexOf('function dgBubbleLayout(items, env)') >= 0 && bubbleSrc.indexOf('W.dgBubbleLayout = dgBubbleLayout') >= 0, 'bubble: AABB 비겹침 순수 레이아웃 공개');
ok(bubbleSrc.indexOf("const ids = ['btnAttack', 'btnSkill', 'btnSkill2', 'btnSkill3', 'btnUlt', 'btnDodge', 'btnJump']") >= 0, 'bubble: 우하단 버튼 다이얼 rect 합집합');
ok(bubbleSrc.indexOf('topSafe: 200') >= 0, 'bubble: 상단 HUD 레인(200px) 아래로 클램프');
ok(bubbleSrc.indexOf('if (isDungeon()) dgLayoutBubbles();') >= 0, 'bubble: UI.updateEmotes 프레임 후처리');
ok(dungeonSrc.indexOf('D.UI.say(key, arr[(Math.random() * arr.length) | 0], m.x, (m.RT ? m.RT.h : 1.4) + 1.15') >= 0, 'dungeon: dgSay 가 새 앵커 사용');

/* ================================================================ 7) JS DOM 런타임 — fake THREE 로 던전 코어 실행 */
const dom = new JSDOM(`<!doctype html><html><head></head><body>
  <div id="dungeonUI"><div class="dg-top"><button id="dungeonExit"></button><div id="dungeonRoom"></div></div>
    <div class="dg-vitals"><div class="dg-hp"><i id="dungeonHpFill"></i><b id="dungeonHp"></b></div><div class="dg-mp"><i id="dungeonMpFill"></i><b id="dungeonMp"></b></div></div>
    <div id="dungeonBoss"></div><div id="dungeonClear"></div></div>
  <div id="toastLayer"></div><div id="emoteLayer"></div>
</body></html>`, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://scbaek-bit.github.io/fantasy-3d-world/' });
const win = dom.window, doc = win.document;
win.HTMLCanvasElement.prototype.getContext = function () { return null; };
const D = win.CPL = win.CPL || {};
const W = D.W = D.W || {};

/* --- fake THREE (Group/Mesh/Sprite/Torus/Plane/Cone/Cylinder/Box/Instanced/Texture/Canvas/Color/Loader/PointLight) --- */
(function () {
  const vec = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } });
  const v3 = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } });
  const sca = () => ({ x: 1, y: 1, z: 1, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }, setScalar(s) { this.x = this.y = this.z = s; return this; } });
  const rot = () => ({ x: 0, y: 0, z: 0 });
  function Obj(kind) {
    this.kind = kind; this.children = []; this.parent = null; this.visible = true; this.userData = {};
    this.position = vec(); this.rotation = rot(); this.scale = sca(); this.renderOrder = 0;
  }
  Obj.prototype.add = function (c) { if (c) { c.parent = this; this.children.push(c); } return this; };
  Obj.prototype.remove = function (c) { const i = this.children.indexOf(c); if (i >= 0) { this.children.splice(i, 1); c.parent = null; } return this; };
  Obj.prototype.traverse = function (fn) { fn(this); for (const c of this.children) if (c.traverse) c.traverse(fn); };
  Obj.prototype.dispose = function () {};
  function mat(kind, o) { o = o || {}; const c = { r: 0, g: 0, b: 0, setHex(h) { this.hex = h; return this; }, set() { return this; }, convertSRGBToLinear() { return this; } }; return { kind: kind, opacity: o.opacity == null ? 1 : o.opacity, transparent: !!o.transparent, color: c, map: o.map || null, dispose() {}, userData: {} }; }
  class Geo { constructor(type, args) { this.type = type; this.args = args || []; } translate() { return this; } dispose() {} }
  const THREE = {
    Group: function () { return new Obj('Group'); },
    Mesh: function (g, m) { const o = new Obj('Mesh'); o.geometry = g; o.material = m; o.isMesh = true; return o; },
    Sprite: function (m) { const o = new Obj('Sprite'); o.material = m; o.isSprite = true; return o; },
    PointLight: function (c, i) { const o = new Obj('PointLight'); o.intensity = i || 1; return o; },
    TorusGeometry: function (r, t, a, b) { return new Geo('TorusGeometry', [r, t, a, b]); },
    PlaneGeometry: function (w, h) { return new Geo('PlaneGeometry', [w, h]); },
    ConeGeometry: function (w, h, s) { return new Geo('ConeGeometry', [w, h, s]); },
    CylinderGeometry: function (a, b, h, s) { return new Geo('CylinderGeometry', [a, b, h, s]); },
    CircleGeometry: function (r, s) { return new Geo('CircleGeometry', [r, s]); },
    RingGeometry: function (a, b, s) { return new Geo('RingGeometry', [a, b, s]); },
    BoxGeometry: function (w, h, d) { return new Geo('BoxGeometry', [w, h, d]); },
    InstancedMesh: function (g, m, n) { const o = new Obj('InstancedMesh'); o.geometry = g; o.material = m; o.count = n; o.instanceMatrix = { needsUpdate: false }; o.setMatrixAt = function (i) { o._set = (o._set || 0) + 1; }; return o; },
    MeshBasicMaterial: function (o) { return mat('MeshBasicMaterial', o); },
    MeshStandardMaterial: function (o) { return mat('MeshStandardMaterial', o); },
    SpriteMaterial: function (o) { return mat('SpriteMaterial', o); },
    Color: function (h) { return { hex: h, r: 0, g: 0, b: 0, setHex(x) { this.hex = x; return this; }, convertSRGBToLinear() { return this; } }; },
    CanvasTexture: function () { return { isTexture: true, needsUpdate: false }; },
    TextureLoader: function () { this.load = function (url) { (win.__texUrls = win.__texUrls || []).push(url); }; },
    Matrix4: function () { this.compose = function () { return this; }; this.makeScale = function () { return this; }; this.setPosition = function () { return this; }; },
    Vector3: function () { return v3(); },
    Quaternion: function () { this.identity = function () { return this; }; },
    AdditiveBlending: 2, NormalBlending: 1, DoubleSide: 2, LoopOnce: 1, sRGBEncoding: 3001, LinearFilter: 1006,
    Matrix4_: null
  };
  win.THREE = THREE;
})();
const THREE = win.THREE;
D.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
D.PETS = { dog: { key: 'dog', ko: '개', rarity: 'common' } };
D.app = { mode: 'field' };
D.game = { coins: 0, settings: { vibration: false }, hero: { cls: 'knight' }, dungeon: { floor: 1, bossDefeated: false, cleared: 0, rareUnlocked: false } };
D.UI = { toast() {}, say() {}, alert: { clear() {}, show() {} }, refreshHud() {}, updateHeroStatus() {}, updateEmotes: function () {} };
let floatTxtCalls = 0; D.UI.floatTextWorld = function () { floatTxtCalls++; };
let sakCalls = 0; const sakNames = [];
D.Sakuga = { play(sc, name) { sakCalls++; sakNames.push(name); return {}; }, hit() {}, remove() {}, palForClass() { return 'azure_steel'; } };
let v144Ult = 0, v144Shock = 0, v144Spark = 0, v144Strike = 0;
D.V144VFX = { ultimate() { v144Ult++; return {}; }, shockwave() { v144Shock++; }, createSparkBurst() { v144Spark++; }, strike() { v144Strike++; }, update() {} };
win.GameAudio = { bossFanfare() { fanfare++; }, hurt() {}, thud() {}, clash() {}, hit() {}, spell() {}, ult() {}, whoosh() {}, rest() {}, click() {}, uiOpen() {}, uiConfirm() {}, text() {} };
let fanfare = 0;
let mpVal = 60;
D.V105 = { mp: () => mpVal, maxMp: () => 60, setMp: (v) => { mpVal = v; return v; } };
D.V143S = {};
D.HERO_CLASSES = { knight: { ko: '기사', color: '#bfe0ff', icon: 'knight' } };
D.dungeonBossReward = (floor) => ({ first: false, floor: floor, nextFloor: floor + 1, coins: 160, evoGold: 1, treats: 2, pet: null });
let xpGiven = 0; D.addHeroXp = (n) => { xpGiven += n; return { ups: false, lvl: 5 }; };
let exitCalls = 0; D.app.exitDungeon = () => { exitCalls++; };
let clearCalls = 0, clearArg = null;
let downCalls = 0, downArg = null;

/* petland-dungeon.js 로드 */
let err = null;
try { win.eval(dungeonSrc); } catch (e) { err = e.stack; }
ok(!err, 'petland-dungeon.js 로드 (fake THREE 최소 스텁) ' + (err || ''));
if (err) { console.error(err); process.exit(2); }
W.onDungeonClear = (res) => { clearCalls++; clearArg = res; };
W.onDungeonDown = (info) => { downCalls++; downArg = info; };
W.spawnWildPets = () => {};
W.faceNearestEnemy = () => {};
W.heroGear = () => ({ cls: 'knight', ko: '기사', icon: 'knight', skill: '방패 강타', atk: 20 });
W.spawnDashGhost = () => {};
W.updateDashGhosts = () => {};
W.lockTarget = () => {}; W.getLockedTarget = () => null;

const G = W.dungeon;
ok(!!G && typeof W.dungeonDealAoe === 'function' && typeof W.dungeonRevive === 'function', 'dungeon 모듈 공개 API 존재');

/* --- 던전 상태 구성 --- */
const mkRoom = (i, type, ko) => ({ id: i, type: type, ko: ko, x: i === 11 ? 0 : i * 30, z: i === 11 ? -84 : 0, r: 16, h: 8, visited: true, cleared: true, mobs: [] });
G.scene = new THREE.Group();
G.rooms = []; for (let i = 0; i < 12; i++) G.rooms.push(mkRoom(i, i === 0 ? 'entry' : i === 11 ? 'boss' : 'hall', i === 0 ? '고대 입구' : i === 11 ? '수호자의 성당' : '석실 ' + i));
G.rooms[0].x = 0; G.rooms[0].z = 0;
G.edges = []; G.layoutMeta = null; G.floor = 1; G.theme = { key: 'stone', ko: '고대 석실' };
G.traps = []; G.fountains = []; G.chests = []; G.torches = []; G.skulls = 0;
G.state = 'play'; G.roomNow = 11; G.t = 42.4; G.combo = 33; G.bestCombo = 33; G.comboT = 0;
G.skillCd = 0; G._v143Cd = [0, 0, 0]; G._v143UltCd = 0; G.dodgeT = 0; G.dodgeCd = 0; G.hitstopT = 0; G.camShake = 0; G.heroSquash = 0; G.heroReactT = 0;
G.player = { x: 0, z: -60, facing: Math.PI, hp: 120, maxHp: 180, vx: 0, vz: 0, jumpY: 0, jumpVy: 0, atkCd: 0 };
G.hero = { play() { return true; }, acts: {}, _atkT: 0 };
G.canWalk = () => true;
G.runRewards = { coins: 120, chests: 2, mobs: 14 };
G.fx = { burst() { bursts++; }, ring() { fxRings++; }, lure() {}, update() {} };
let bursts = 0, fxRings = 0;
G.cam = { position: { x: 0, y: 10, z: -52, set() {} }, lookAt() {} };
const mkMob = (idx, x, z, room, hp) => { const m = { idx: idx, x: x, z: z, homeX: x, homeZ: z, room: room, role: 'grunt', alive: true, hp: hp, maxHp: hp, aggro: false, state: 'idle', windup: 0, swingT: 0, RT: { h: 1.4 }, mats: [], acts: {}, cur: 'idle', dy: 0 }; G.rooms[room].mobs.push(m); return m; };
const m1 = mkMob(1, 0, -61.5, 11, 100);      /* 보스 방, 앞(플레이어 facing π → -z 방향) */
const m2 = mkMob(2, 0, -50, 11, 100);        /* 멀리 뒤 */
const m3 = mkMob(3, 14, -60, 5, 100);        /* 다른 방 */
G.rooms[5].mobs.push(m3);
G.mobs = [m1, m2, m3];
G.boss = { alive: true, hp: 50, maxHp: 1000, x: 0, z: -63, homeX: 0, homeZ: -63, state: 'idle', phase2: false, mats: [], tele: null, counterUsed: false, t: 0 };

/* --- 7-A) W.dungeonDealAoe — 부채꼴/반경 직접 타격 + 보스 --- */
const aoe1 = W.dungeonDealAoe(0, -60, 3.0, 40, { arc: 0.1 });
eq(aoe1.mobs, 1, 'dealAoe: 앞쪽 몹 1마리만 부채꼴 타격 (뒤·먼 몹 제외)');
eq(m1.hp, 60, 'dealAoe: 몹 HP 100→60');
eq(m2.hp, 100, 'dealAoe: 부채꼴 밖 몹 무피해');
eq(m3.hp, 100, 'dealAoe: 반경 밖 몹 무피해');
ok(aoe1.boss === true && aoe1.bossDmg === 40, 'dealAoe: 보스 피격 40');
eq(G.boss.hp, 10, 'dealAoe: 보스 HP 50→10');
ok(bursts > 0, 'dealAoe: 피격 파티클 버스트 발생');
const aoe2 = W.dungeonDealAoe(0, -60, 4.4, 0, { knock: 1.8 });
ok(aoe2.total === 0, 'dealAoe: dmg 0 → 피해 없음(넉백 전용)');
ok(m1.hp === 60, 'dealAoe: dmg 0 이면 HP 불변');

/* --- 7-B) #66845 런타임: v143 던전 스킬 ②③ · ULT · ① --- */
let v143Err = null;
try { win.eval(v143Src); } catch (e) { v143Err = e.stack; }
ok(!v143Err, 'petland-v143-skills.js 로드 ' + (v143Err || ''));
if (v143Err) console.error(v143Err);
const V143 = D.V143S;
D.app.mode = 'dungeon';
mpVal = 60; G.skillCd = 0; G._v143Cd = [0, 0, 0]; G._v143UltCd = 0; G.hero._atkT = 0;
let aoeCalls = []; W.dungeonDealAoe = function (x, z, r, dmg, opts) { aoeCalls.push({ x, z, r, dmg, opts: opts || {} }); return { mobs: 1, boss: false, bossDmg: 0, total: dmg }; };
const st0 = V143.state();
eq(st0.mode, 'dungeon', 'v143.state(): 던전 모드 표시');
/* 슬롯② — knight 기본 슬롯1 = dash */
const r2 = V143.cast(1);
ok(r2 && r2.ok === true && r2.mode === 'dungeon', 'v143 던전 cast(1) 발동 ok');
eq(r2.kind, 'dash', 'v143 던전 슬롯② = dash');
eq(mpVal, 35, 'v143 던전 슬롯② MP 25 차감 (60→35)');
eq(G._v143Cd[1], 5, 'v143 던전 슬롯② 쿨 5초 기록');
ok(G.dodgeT > 0.2, 'v143 던전 dash → dodgeT 무적');
ok(aoeCalls.length >= 2, 'v143 던전 dash → 2회 타격 (출발+도착)');
ok(G.player.z < -60, 'v143 던전 dash → 실제 전방 이동 (z ' + G.player.z.toFixed(1) + ')');
ok(G.hitstopT > 0 && G.camShake > 0, 'v143 던전 dash → 히트스톱·카메라 쉐이크');
ok(sakCalls === 0 && floatTxtCalls > 0, 'v143 던전 dash → 3D 전용(Sakuga 0)·플로팅 텍스트');
const r2b = V143.cast(1);
ok(r2b.ok === false && r2b.reason === 'cd', 'v143 던전 쿨 중 재시전 거부 reason=cd');
/* 슬롯③ — knight 기본 슬롯2 = nova */
const before = aoeCalls.length;
const r3fail = V143.cast(2);
ok(r3fail && r3fail.ok === false && r3fail.reason === 'mp', 'v143 던전 MP 35 < 40 → nova 거부 reason=mp');
mpVal = 60; const r3 = V143.cast(2);
ok(r3 && r3.ok === true && r3.kind === 'nova', 'v143 던전 MP 충전 후 cast(2) nova 발동');
eq(mpVal, 20, 'v143 던전 nova MP 40 차감 (60→20)');
eq(G._v143Cd[2], 7, 'v143 던전 nova 쿨 7초');
ok(aoeCalls.length > before && aoeCalls[aoeCalls.length - 1].r === 4.4, 'v143 던전 nova → 반경 4.4 AoE');
/* MP 부족 케이스 */
mpVal = 5; G._v143Cd[1] = 0; G._v143Cd[2] = 0;
const rMp = V143.cast(1);
ok(rMp.ok === false && rMp.reason === 'mp', 'v143 던전 MP 부족 → reason=mp');
/* ULT — MP 가득 필요 */
mpVal = 60; G._v143UltCd = 0; G.hero._atkT = 0.3; /* 공격 동작 중이어도 ULT 는 거부하지 않는다 */
const ru = V143.cast('ult');
ok(ru && ru.ok === true && ru.kind === 'ult' && ru.mode === 'dungeon', 'v143 던전 ULT 발동 (공격 중에도)');
eq(mpVal, 0, 'v143 던전 ULT MP 60 전소');
eq(G._v143UltCd, 12, 'v143 던전 ULT 쿨 12초');
ok(G.dodgeT >= 0.9, 'v143 던전 ULT → 0.9s 무적');
ok(aoeCalls.some(c => c.r === 5.5), 'v143 던전 ULT → 반경 5.5 첫 파동');
/* tick (UI.updateEmotes 래퍼) 으로 지연 큐 소화 → V144 ultimate·shockwave·Sakuga */
for (let i = 0; i < 16; i++) { try { D.UI.updateEmotes(0.06); } catch (e) {} }
ok(v144Ult >= 1, 'v143 던전 ULT → V144VFX.ultimate 호출 (tick 큐)');
ok(v144Shock >= 1, 'v143 던전 ULT → V144VFX.shockwave 호출');
ok(aoeCalls.filter(c => c.r === 5.5).length >= 3, 'v143 던전 ULT → 3파동 AoE');
ok(G._v143UltCd < 12, 'v143 tick: 던전 ULT 쿨 감산');
eq(D.V143S.state().mode, 'dungeon', 'v143.state() 던전 유지');
/* ① 버튼/R키 래퍼 — W.dungeonForceSkill → cast(0) */
mpVal = 60; G.skillCd = 0; G.hero._atkT = 0;
const rf = W.dungeonForceSkill();
ok(rf && rf.ok === true && rf.slot === 0 && rf.kind === 'sig', 'v143: W.dungeonForceSkill() → 슬롯① cast(0)');
eq(G.skillCd, 8, 'v143 던전 슬롯① 쿨 8초 (G.skillCd)');
eq(mpVal, 40, 'v143 던전 슬롯① MP 20 차감 (60→40)');
ok(aoeCalls[aoeCalls.length - 1].opts.arc === 0.05, 'v143 던전 슬롯① sig → 전방 부채꼴 AoE');

/* --- 7-C) #66951·#66963 런타임: 보스 5% → 0 격파 → 승리 연출 → 클리어 카드 → 포탈 --- */
G.state = 'play'; G.boss.alive = true; G.boss.hp = 50; G.boss.maxHp = 1000; G.boss.state = 'idle'; G.boss.phase2 = false; G.boss.mats = [];
m1.alive = true; m1.hp = 60; m1.room = 11; m3.room = 5;
G.t = 42.4; G.combo = 33; G.bestCombo = 33; G.player.x = 0; G.player.z = -60; G.player.hp = 120;
clearCalls = 0; exitCalls = 0; fanfare = 0; xpGiven = 0;
const px0 = G.player.x, pz0 = G.player.z;
G.boss.hp = 5; /* 5% */
const res = W.dungeonHitBoss(30);
ok(!!res && res.coins === 160, '보스 격파: 보상 반환');
eq(exitCalls, 0, '보스 격파 직후: 강제 귀환(exitDungeon) 0');
eq(clearCalls, 0, '보스 격파 직후: 클리어 카드는 승리 연출(0.8s) 뒤');
eq(G.state, 'victory', '보스 격파: state=victory (입구로 튕기지 않음)');
eq(G.player.x, px0, '보스 격파: 플레이어 x 이동 없음'); eq(G.player.z, pz0, '보스 격파: 플레이어 z 이동 없음');
ok(G.slowmoT === 0.8, '보스 격파: 슬로모 0.8s');
ok(G.victory && G.victory.shown === false && G.victory.dur === 0.8, '보스 격파: victory 트랙 0.8s 대기');
ok(G.clearStats && G.clearStats.time === 42 && G.clearStats.combo === G.bestCombo && G.clearStats.combo >= 33 && G.clearStats.xp === 40, '보스 격파: 클리어 시간 42s · 최고 콤보(' + (G.clearStats && G.clearStats.combo) + ') · 경험치 40');
eq(xpGiven, 40, '보스 격파: 경험치 +40 지급');
ok(fanfare >= 1, '보스 격파: 팡파르 재생');
ok(m1.alive === false, '보스 격파: 보스 방 남은 졸개 정리');
ok(m3.alive === true && m3.hp === 100, '보스 격파: 다른 방 몹은 그대로');
ok(v144Ult >= 2, '보스 격파: 승리 3D 폭발(V144 ultimate)');
ok(sakNames.indexOf('ko_finisher') < 0 && v144Ult >= 2, '보스 격파: 2D Sakuga 0 · 3D(V144 ultimate) 연출');
ok(G.portal === null, '보스 격파 직후: 포탈은 아직 안 열림 (연출 뒤)');
/* 0.3s 경과 → 아직 victory */
W.dungeonTickVictory(0.3);
eq(G.state, 'victory', '0.3s: 아직 victory');
eq(clearCalls, 0, '0.3s: 카드 아직');
/* 나머지 0.6s → 클리어 카드 + 포탈 */
W.dungeonTickVictory(0.6);
eq(G.state, 'clear', '0.9s: state=clear');
eq(clearCalls, 1, '0.9s: W.onDungeonClear 1회 호출');
ok(clearArg === res, '0.9s: 클리어 카드 인자 = 보스 보상');
eq(G.victory.shown, true, '0.9s: victory.shown');
const ps = W.dungeonPortalState();
ok(!!ps && ps.active === true && ps.visible === true, '0.9s: 귀환 포탈 존재·보임 (visible===true)');
ok(ps.hasGroup === true, '0.9s: 포탈 3D 그룹 생성');
ok(ps.r >= 1.5, '0.9s: 포탈 반경 ' + ps.r);
eq(G.state === 'clear' ? W.dungeonPortalTick().entered : 'x', false, '카드 열린 상태(clear)에선 포탈 진입 판정 없음');
/* 포탈 그룹 구성 검사 — Torus만, Ring/Circle/Plane 없음 */
const geos = []; ps && G.portal.group.traverse(o => { if (o.geometry) geos.push(o.geometry.type); });
ok(geos.filter(g => g === 'TorusGeometry').length >= 7, '포탈: TorusGeometry 7+ (아치 2 + 코일 5)');
ok(geos.indexOf('RingGeometry') < 0 && geos.indexOf('CircleGeometry') < 0 && geos.indexOf('PlaneGeometry') < 0, '포탈: 평면 원판·링 0 (Torus만)');
ok(!!G.portal.chest && G.chests.indexOf(G.portal.chest) >= 0, '포탈: 보너스 황금 상자 스폰');
ok(G.portal.chest.bonus === true, '포탈: 상자 bonus 표시');
/* 카드 닫기(계속 탐험) → state play */
G.state = 'play';
eq(exitCalls, 0, '아직 exit 0');
/* 멀리 있으면 계속 던전 안 유지 */
G.player.x = ps.x + 18; G.player.z = ps.z + 14;
let pt = W.dungeonPortalTick();
ok(pt.entered === false && exitCalls === 0, '포탈: 멀리 있으면 귀환 안 함 (던전 유지)');
eq(G.state, 'play', '포탈: 멀리 있으면 state=play 유지');
/* 포탈 반경 안으로 들어가면 마을로 귀환 */
G.player.x = ps.x + 0.4; G.player.z = ps.z - 0.4;
pt = W.dungeonPortalTick();
ok(pt.entered === true && pt.ok === true, '포탈: 반경 진입 → entered');
eq(exitCalls, 1, '포탈: 반경 진입 → D.app.exitDungeon 1회 호출');
eq(G.portal.used, true, '포탈: 사용 표시');
const pt2 = W.dungeonPortalTick();
ok(pt2.entered === false && exitCalls === 1, '포탈: 중복 귀환 호출 없음');

/* --- 7-D) #66951 런타임: 쓰러짐 → 모달 → 다시 도전 / 마을로 --- */
G.portal = null; G.chests = []; G.victory = null; G.state = 'play'; G.rooms[0].x = 0; G.rooms[0].z = 0;
G.boss.alive = true; G.boss.hp = 400; G.boss.maxHp = 1000; G.boss.state = 'idle'; G.boss.phase2 = false; G.boss.tele = null;
G.player.x = 12; G.player.z = -80; G.player.hp = 5; G.player.maxHp = 180; G.roomNow = 11; downCalls = 0; exitCalls = 0;
const downOk = W.dungeonDown('slam');
eq(downOk, true, '쓰러짐: dgPlayerDown 처리');
eq(G.state, 'down', '쓰러짐: state=down');
eq(downCalls, 1, '쓰러짐: W.onDungeonDown 모달 1회');
eq(downArg.cause, 'slam', '쓰러짐: cause=slam');
eq(G.player.hp, 0, '쓰러짐: HP 0');
eq(G.player.x, 12, '쓰러짐: 조용히 입구로 이동하지 않음 (x 유지)');
eq(exitCalls, 0, '쓰러짐: 자동 귀환 0');
const rev = W.dungeonRevive();
ok(rev && rev.ok === true, '다시 도전: dungeonRevive ok');
eq(G.state, 'play', '다시 도전: state=play');
eq(G.player.hp, 180, '다시 도전: HP 회복');
eq(G.player.x, 0, '다시 도전: 입구 x'); eq(G.player.z, -2, '다시 도전: 입구 z-2');
eq(G.boss.hp, 412, '다시 도전: 보스 +12 회복 (400→412)');
eq(G.roomNow, 0, '다시 도전: roomNow=0');
eq(G.downInfo, null, '다시 도전: downInfo 정리');
const rev2 = W.dungeonRevive();
ok(rev2.ok === false, '다시 도전: play 상태에서 재호출 거부');

/* --- 7-E) 말풍선 레이아웃 순수 함수 (v151-dungeon-ui) --- */
D.UI.bubbleAt = function (text, x, y, z, cam, dur) {
  const el = { style: {}, remove() { this._removed = true; }, offsetWidth: 120, offsetHeight: 32 };
  D.UI._bubbles.push({ el: el, x: x, y: y, z: z, t: 0.3, dur: dur || 1.7 });
  return true;
};
D.UI._bubbles = [];
D.UI.updateEmotes = function () {};
let uiErr = null;
try { win.eval(bubbleSrc); } catch (e) { uiErr = e.stack; }
ok(!uiErr, 'petland-v151-dungeon-ui.js 로드 ' + (uiErr || ''));
const UI = D.UI;
eq(W.DG_BUBBLE_MAX, 2, 'bubble: 상한 2');
eq(W.DG_BUBBLE_GAP, 6, 'bubble: 간격 6');
D.app.mode = 'dungeon';
UI._bubbles.length = 0;
UI.bubbleAt('꺄악...', 1, 1, 1, {}, 1.7); UI.bubbleAt('으악 덤벼!', 2, 1, 1, {}, 1.7); UI.bubbleAt('크악!', 3, 1, 1, {}, 1.7);
eq(UI._bubbles.length, 2, 'bubble: 3번째 진입 시 가장 오래된 것 제거 → 최대 2개');
ok(UI._bubbles[0].x === 2 && UI._bubbles[1].x === 3, 'bubble: 남은 것은 최신 2개');
UI._bubbles.length = 0;
UI.bubbleAt('a', 0, 0, 0, {}, 1.7); UI.bubbleAt('b', 0, 0, 0, {}, 1.7);
/* 순수 레이아웃: 같은 좌표 두 말풍선 → 간격 ≥ 6 */
const lay = W.dgBubbleLayout([{ sx: 180, sy: 400, w: 120, h: 32 }, { sx: 180, sy: 400, w: 120, h: 32 }], { W: 390, H: 844, topSafe: 200, gap: 6, m: 8, dial: { x1: 280, y1: 640, x2: 390, y2: 844 } });
const rA = { l: lay[0].sx - 60, r: lay[0].sx + 60, t: lay[0].sy - 32, b: lay[0].sy };
const rB = { l: lay[1].sx - 60, r: lay[1].sx + 60, t: lay[1].sy - 32, b: lay[1].sy };
const sepY = (rA.t - rB.b) >= 6 || (rB.t - rA.b) >= 6, sepX = (rA.l - rB.r) >= 6 || (rB.l - rA.r) >= 6;
ok(sepY || sepX, 'bubble: 겹친 두 말풍선 AABB 간격 ≥ 6px (' + JSON.stringify(lay) + ')');
/* 순수 레이아웃: 우하단 버튼 다이얼 영역 진입 금지 */
const dial = { x1: 280, y1: 640, x2: 390, y2: 844 };
const lay2 = W.dgBubbleLayout([{ sx: 350, sy: 800, w: 120, h: 32 }], { W: 390, H: 844, topSafe: 200, gap: 6, m: 8, dial: dial });
const rC = { l: lay2[0].sx - 60, r: lay2[0].sx + 60, t: lay2[0].sy - 32, b: lay2[0].sy };
const hitDial = !(rC.r <= dial.x1 || rC.l >= dial.x2 || rC.b <= dial.y1 || rC.t >= dial.y2);
ok(!hitDial, 'bubble: 다이얼 영역과 겹치지 않음 ' + JSON.stringify(lay2[0]));
ok(rC.r <= dial.x1 || rC.b <= dial.y1, 'bubble: 다이얼 좌측 또는 위로 회피 ' + JSON.stringify(rC));
/* 순수 레이아웃: 상단 HUD 레인(200) 아래로 클램프 */
const lay3 = W.dgBubbleLayout([{ sx: 195, sy: 60, w: 120, h: 32 }], { W: 390, H: 844, topSafe: 200, gap: 6, m: 8, dial: dial });
ok(lay3[0].sy - 32 >= 200, 'bubble: 상단 레인 침범 금지 (top ≥ 200) got t=' + (lay3[0].sy - 32));
/* 순수 레이아웃: 360px 좁은 화면에서도 좌우 이탈 없음 */
const lay4 = W.dgBubbleLayout([{ sx: 20, sy: 400, w: 160, h: 32 }, { sx: 340, sy: 400, w: 160, h: 32 }], { W: 360, H: 740, topSafe: 200, gap: 6, m: 8, dial: { x1: 250, y1: 560, x2: 360, y2: 740 } });
ok(lay4.every(p => p.sx - 80 >= 8 - 0.001 && p.sx + 80 <= 360 - 8 + 0.001), 'bubble: 360px 좌우 화면 밖 이탈 없음 ' + JSON.stringify(lay4));
/* 실제 UI.updateEmotes 래퍼 호출 — transform 이 부여되고 비겹침 */
UI._bubbles.length = 0;
win.innerWidth = 390; win.innerHeight = 844;
const fakeV3 = { x: 0, y: 0, z: 0, set() { return this; }, project(cam) { this.x = cam && cam._px != null ? cam._px : 0; this.y = cam && cam._py != null ? cam._py : -0.1; this.z = 0.5; return this; } };
win.THREE.Vector3 = function () { return Object.create(fakeV3); };
Object.defineProperty(UI, '_v3', { value: { x: 0, y: 0, z: 0, set() { return this; }, project(cam) { this.x = cam && cam._px != null ? cam._px : 0; this.y = cam && cam._py != null ? cam._py : -0.1; this.z = 0.5; return this; } }, writable: true, configurable: true });
UI.bubbleAt('꺄악...', 0, 2, 0, { _px: 0, _py: -0.1 }, 1.7);
UI.bubbleAt('으악 덤벼!', 0, 2, 0, { _px: 0, _py: -0.1 }, 1.7);
UI.updateEmotes(0.016);
ok(UI._bubbles.length === 2 && UI._bubbles.every(b => /translate\(-50%,-100%\) translate\(-?\d+px,-?\d+px\)/.test(b.el.style.transform || '')), 'bubble: updateEmotes 후처리 → transform 부여');
const tm = UI._bubbles.map(b => { const m = b.el.style.transform.match(/translate\(-?\d+px,(-?\d+)px\)/); return m ? +m[1] : null; });
ok(tm[0] !== null && tm[1] !== null && Math.abs(tm[0] - tm[1]) >= 32 + 6, 'bubble: 같은 앵커 두 말풍선 → 세로 간격 ≥ 38px (got ' + tm.join(' / ') + ')');
ok(UI._bubbles.every(b => !b.el._removed), 'bubble: 2개는 유지');

/* ================================================================ 8) 던전 밖(필드)에서 v151 UI 래퍼 무해성 */
D.app.mode = 'field';
UI._bubbles.length = 0;
UI.bubbleAt('안녕!', 0, 2, 0, {}, 1.7); UI.bubbleAt('반가워!', 0, 2, 0, {}, 1.7); UI.bubbleAt('또 봐!', 0, 2, 0, {}, 1.7); UI.bubbleAt('네!', 0, 2, 0, {}, 1.7);
eq(UI._bubbles.length, 4, '필드: 말풍선 상한 2 적용 안 함 (4개 유지)');
ok(UI._bubbles.every(b => !b.el.style.transform), '필드: v151 레이아웃 후처리 미적용');

/* ================================================================ 결과 */
console.log('='.repeat(60));
console.log('v151 dungeon overhaul test — PASS ' + passes + ' · FAIL ' + fails.length);
if (fails.length) { console.log('\nFAILURES:'); fails.forEach((f, i) => console.log('  ' + (i + 1) + ') ' + f)); process.exitCode = 1; }
try { dom.window.close(); } catch (e) {}
setTimeout(() => process.exit(process.exitCode || 0), 50);
