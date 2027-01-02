/* v148 병렬 3 — 『오션 먹방!』 하단 4요소 겹침 0 · 접힌 순위 1위 슬림 칩 · 살아있는 해마 · 3D 방패 돔 검증
   실행: node tests/v148-aqua-bottom-rank.test.js  (브라우저 0 · 소스/CSS 계약 단언 + 실브라우저 실측 기록은 tmp/v148-probe/report-*.json)
   검증:
     [A] #44008 하단 겹침 — 행운/XP 슬림 바를 부스트 원(66px · bottom safe+18) 바로 위 8px 세로 적층(left 12 · bottom safe+92 · width 152) → 우하단 알까기/아쿠아 방과 가로 비겹침
     [B] #44008 온보딩 1줄 팁(#cplFtueTip) ↔ 우상단 크기 알약 겹침 — 아쿠아 플레이 중 팁 숨김 규칙
     [C] #65804 접힌 순위 = 「1위」 1줄 슬림 칩(#aqRankChip) · 접힘(:has(#aqRankMini.collapsed))에서만 표시 · 탭하면 rankOpen(true) 전체 보드 복귀
     [D] #65816 해마 정지 버그 — REEF_CREATURES(해마·문어 포함)를 정적 병합 메시 대신 idle 클립이 살아 있는 AnimationMixer 엔티티로 + 해마 상하 부유/S자 기울기
     [E] #65816 방패 거품 — shieldN>0 일 때만 입체 SphereGeometry 유리 돔(#4FF3FF · ShaderMaterial · AdditiveBlending) · 꺼지면 즉시 숨김 + 파편 버스트
     [F] 영구 게이트 — ui-box-gate aqua 스코프에 #aqTraitsFx · #aqSlimBar · #aquaRoomBtn · #aqEggBtn · #aqRankChip 포함
*/
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const CSS = fs.readFileSync(path.join(ROOT, 'style-v144-aqua-traits.css'), 'utf8');
const SAT = fs.readFileSync(path.join(ROOT, 'js/petland-aqua-traits.js'), 'utf8');
const S108 = fs.readFileSync(path.join(ROOT, 'js/petland-v108-aqua3d.js'), 'utf8');
const GATE = fs.readFileSync(path.join(ROOT, 'tests/ui-box-gate.js'), 'utf8');

let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name, detail === undefined ? '' : detail); }
  else { FAIL++; FAILS.push(name); console.log('  FAIL', name, detail === undefined ? '' : detail); }
}

console.log('\n[A] 하단 겹침 0 — 슬림 바를 부스트 위 8px 세로 적층');
ok('CSS .aqsl — left max(12px…) · bottom safe+92px · width 152px (부스트 bottom 18 + 높이 66 + 간격 8 = 92) · 360px 에서도 오른쪽 끝 164 < 아쿠아 방 알약(~213)',
  /#aqTraitsFx \.aqsl \{[^}]*left:\s*max\(12px, env\(safe-area-inset-left, 0px\)\)[^}]*bottom:\s*calc\(env\(safe-area-inset-bottom, 0px\) \+ 92px\)[^}]*width:\s*152px/.test(CSS) && /#aqTraitsFx \.aqsl \{[^}]*max-width:\s*calc\(100vw - 24px\)/.test(CSS) && 18 + 66 + 8 === 92 && 12 + 152 === 164 && 164 + 8 <= 213);
ok('부스트 원 크기 66px · 아쿠아에서 bottom safe+18px 유지 (arcade-play.css 무접촉 계약)', /#arcadePlay\.v59 #v59Hud \.v59-boost \{[^}]*width:\s*66px; height:\s*66px/.test(fs.readFileSync(path.join(ROOT, 'arcade-play.css'), 'utf8')) && /#v59Hud\[data-game="aqua"\] \.v59-boost \{ bottom: calc\(env\(safe-area-inset-bottom, 0px\) \+ 18px\) !important; \}/.test(fs.readFileSync(path.join(ROOT, 'arcade-play.css'), 'utf8')));
ok('이전 left 84px 규칙이 남아 있지 않음(충돌 재발 방지)', !/#aqTraitsFx \.aqsl \{[^}]*left:\s*84px/.test(CSS));

console.log('\n[B] 아쿠아 플레이 중 온보딩 1줄 팁 숨김');
ok('CSS — body:has(#arcadePlay.show[data-game="aqua"]) #cplFtueTip · body:has(#aquaHud.on) #cplFtueTip → display none !important',
  /html body:is\(#v184none\.v184-h-aqua-play-show\.v184-h-aqua-play-show, \.v184-h-aqua-play-show\.v184-h-aqua-play-show\) #cplFtueTip,\s*html body:is\(#v184none\.v184-h-aqua-hud-on, \.v184-h-aqua-hud-on\) #cplFtueTip \{[^}]*display:\s*none !important/.test(CSS));

console.log('\n[C] 접힌 순위 1위 슬림 칩');
ok('CSS #aqRankChip — top safe+144 · right 8 · 30px 칩(안여백 5/10 · line-height 1.25) · 반투명 다크 알약 · pointer-events auto',
  /#aqTraitsFx #aqRankChip \{[^}]*top:\s*calc\(env\(safe-area-inset-top, 0px\) \+ 144px\)[^}]*height:\s*30px[^}]*padding:\s*5px 10px !important[^}]*line-height:\s*1\.25 !important[^}]*pointer-events:\s*auto/.test(CSS));
ok('CSS — #aqRankMini.collapsed 일 때만 #aqRankChip.on 표시 · 로딩 커튼 중 숨김',
  /html body:is\(#v184none\.v184-h-aqrank-collapsed, \.v184-h-aqrank-collapsed\) #aqTraitsFx #aqRankChip\.on \{ display: inline-flex; \}/.test(CSS) && /html body:is\(#v184none\.v184-h-aqua-curtain-nonoff, \.v184-h-aqua-curtain-nonoff\) #aqTraitsFx #aqRankChip \{ display: none !important; \}/.test(CSS));
ok('JS rankChipHtml — 1위 + 3D 물고기 아이콘 + 닉네임 + cm + ⌄ (보드 rankRowsHtml 과 같은 아이콘 매핑)',
  /function rankChipHtml\(st\) \{[\s\S]{0,900}?return '<b>1위<\/b>' \+[\s\S]{0,400}?aqrc-ic[\s\S]{0,200}?aqrc-nm[\s\S]{0,120}?<em>' \+ (?:fmtCm\(e\.cm\) \+ 'cm'|fmtSize\(e\.cm\)) \+ '<\/em>' \+[\s\S]{0,120}?aqrc-caret/.test(SAT));
ok('JS updateRankMini — 접혀도 칩 내용·on 클래스 갱신 (#aqRankMini.collapsed 여부와 무관)', /if \(hc && RUN\.rankChipHtml !== hc\) \{ RUN\.rankChipHtml = hc; chip\.innerHTML = hc; \}/.test(SAT) && /if \(chip\.className !== 'aqrc-pill on'\) chip\.className = 'aqrc-pill on';/.test(SAT));
ok('JS 칩 탭 → runtime().rankOpen(true) 로 1~5위 전체 보드 즉시 복귀', /aqRankChip'[\s\S]{0,700}?addEventListener\('click', function \(ev\) \{[\s\S]{0,300}?rt\.rankOpen\(true\)/.test(SAT));
ok('JS hideHudDom — 판 종료·로딩 중 칩 숨김(aqrc-pill) + 캐시 초기화', /if \(FX\.rankChip && FX\.rankChip\.className !== 'aqrc-pill'\) FX\.rankChip\.className = 'aqrc-pill'; RUN\.rankChipHtml = '';/.test(SAT));
ok('기존 보드 접힘 규칙 유지(#aqRankMini.collapsed → display:none) — 접힘의 「1위만 보이는」 대체 UI 가 칩', /html body #aqRankMini\.collapsed \{ display: none !important; \}/.test(CSS));

console.log('\n[D] 살아있는 해양 생물 — 해마 정지 버그');
ok('spawnCritter — A3.fishSrc[name] + buildFishEntity + idle 클립 재생 + A3.creatures 등록', /function spawnCritter\(name, x, y, z, sc, opts, reefTpl\)\{[\s\S]{0,3200}?buildFishEntity\(ft, \{ noEyes: true \}\)[\s\S]{0,2600}?ent\.acts\['idle'\][\s\S]{0,600}?A3\.creatures\.push\(rec\)/.test(S108));
ok('reefSpawn — crit 또는 seahorse/octopus 는 정적 병합 대신 spawnCritter 경로', /if \(opts\.crit \|\| name === 'seahorse' \|\| name === 'octopus'\) \{\s*if \(REEF_CREATURES\.indexOf\(name\) >= 0 && A3\.fishSrc\[name\]\) \{\s*const _crit = spawnCritter\(name, x, y, z, sc, opts, tpl\);/.test(S108));
ok('prepReefTemplate — raw 원본 크기 보존(엔티티 스폰 시 같은 월드 크기)', /return \{ geo: geo, mat: mat, draws: 1, tris: Math\.round\(tris\), key: key, raw: _raw \};/.test(S108));
ok('크리처 루프 — mixer.update + 해마 상하 부유(bob)·S자 기울기(rotation.z/x/y) 별도 분기', /if \(c\.ent && c\.ent\.mixer\) \{ try \{ c\.ent\.mixer\.update\(dt \* \(c\.animRate \|\| 1\)\); \} catch \(eM\) \{\} \}/.test(S108) && /else if \(c\.name === 'seahorse'\) \{[\s\S]{0,500}?o\.position\.y = c\.y0 \+ Math\.sin\(t \* 1\.35 \+ c\.ph\) \* 0\.30[\s\S]{0,300}?o\.rotation\.z = Math\.sin\(t \* 1\.6 \+ c\.ph\) \* 0\.15;/.test(S108));
ok('검증 프로브 — aquaDebug.critters() / status().critterEnts·critterMix', /critters\(\)\{ try \{ return \(A3\.creatures \|\| \[\]\)\.map\(c => \(\{ name: c\.name/.test(S108) && /critterEnts: \(A3\.creatures \|\| \[\]\)\.filter\(c => c\.ent\)\.length, critterMix:/.test(S108));

console.log('\n[E] 방패 거품 3D 유리 돔');
ok('ensureShieldDome — THREE.SphereGeometry + ShaderMaterial + AdditiveBlending · 시안 #4FF3FF · DoubleSide · depthWrite false',
  /new THREE\.SphereGeometry\(1, 28, 18\)/.test(S108) && /new THREE\.ShaderMaterial\(\{[\s\S]{0,2400}?transparent: true, depthWrite: false, blending: THREE\.AdditiveBlending, side: THREE\.DoubleSide, fog: false/.test(S108) && /new THREE\.Color\(0x4FF3FF\)/.test(S108));
ok('프레넬 림 + 회전 빛줄기 + 미세 펄스(uT/uPulse) — 평면 링 아님(2D 드로잉 무접촉)', /float rim = pow\(1\.0 - ndv, 2\.0\)/.test(S108) && /float band = pow\(max\(0\.0, cos\(ang \* 2\.0\)\), 14\.0\)/.test(S108) && /uPulse\.value = 0\.86 \+ 0\.14 \* Math\.sin\(t \* 4\.6\)/.test(S108) && /d\.rim\.rotation\.y = t \* 1\.25/.test(S108));
ok('표시 조건 — (G.shieldN || 0) > 0 일 때만 · player 월드 좌표 추적 · 크기는 물고기 길이 비례(len*0.80, 최소 0.18 · v170 #44553 축소)',
  /updateShieldEffects\(wx, wy \+ Math\.sin\(t \* 2\.4\) \* 0\.05, Math\.max\(0\.18, len \* 0\.80\), \(G\.shieldN \|\| 0\) > 0, dt, t\)/.test(S108));
ok('깨짐/종료 — 켜짐→꺼짐 에지에서 즉시 visible=false + shieldBurst 파편 12개(0.42~0.6s)',
  /else if \(d && d\.mesh\.visible\) \{\s*d\.mesh\.visible = false;\s*if \(was\) shieldBurst\(wx, wy, R\);/.test(S108) && /for \(let i = 0; i < 12; i\+\+\) \{/.test(S108) && /s\.dur = 0\.42 \+ 0\.06 \* \(i % 4\)/.test(S108));
ok('세션 정리 — start/stop 에서 shieldDome·shieldOn·shieldShards 초기화 · aquaDebug.shieldProbe()', /A3\.shieldDome = null; A3\.shieldOn = false; A3\.shieldShards = \[\];/.test(S108) && /shieldProbe\(\)\{ try \{ const d = A3\.shieldDome; return \{ dome: !!d, visible: !!/.test(S108) && /shards: \(A3\.shieldShards \|\| \[\]\)\.filter\(s => s\.on\)\.length, geom: d && d\.mesh\.geometry \? d\.mesh\.geometry\.type : null/.test(S108));

console.log('\n[F] 영구 게이트 — aqua 스코프');
ok('ui-box-gate STATE_SCOPES.aqua — #arcadePlay · #cplFtueTip · #aqTraitsFx · #aqSlimBar · #aquaRoomBtn · #aqEggBtn · #aqRankChip',
  /'aqua':\s*\['#arcadePlay', '#cplFtueTip', '#aqTraitsFx', '#aqSlimBar', '#aquaRoomBtn', '#aqEggBtn', '#aqRankChip'(?:, '#aqV168Chips', '#aqChestTimer', '#aqGoldEggBar', '#aqHatchBtn')?\]/.test(GATE));
ok('게이트는 #aqTraitsFx(#aqSlimBar 부모) 와 #aqRankChip(body 직속) 을 쌍 검사 후보로 수집한다', /STATE_SCOPES\['aqua'\]|'aqua':\s*\[/.test(GATE) && /for \(const sel of \(opts\.scopes \|\| \[\]\)\)/.test(GATE));

console.log('\n==============================');
console.log(`v148 aqua-bottom-rank 테스트 결과: PASS ${PASS} / FAIL ${FAIL}`);
if (FAIL) console.log('FAILED:\n - ' + FAILS.join('\n - '));
process.exit(FAIL ? 1 : 0);
