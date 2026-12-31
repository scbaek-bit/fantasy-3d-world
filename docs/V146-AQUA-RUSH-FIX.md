# v146 병렬 6 — 『오션 먹방!』 6건 수리 + 검정 둥근 몹 영구 제거 (`#65465` · `#65499` · `#65518` · `#65537`)

기준 `origin/main` `ba0c8ea` · 워크트리 `/workspace/work-v146-aqua-rush-fix` (`dev/pickle-v146-aqua-rush-fix`) · `SAVE_KEY`/`SAVE_VERSION` 무접촉 · `js/audio.js`·`js/petland-fullscreen.js`·`assets/brand/*`·`js/petland-v143-opening.js`·`style-v144-title-hud.css` 무접촉.

## 1. `#65465` 오션 먹방! — 포식 판정 · 밀도 · 변신 금지

승철님 원문: **"그리고 물고기 크면 잡아 먹혀야지 그리고물고기가 너무 많어 / 그리고 크기만 커져야해 변하는게 아니라"**

### 1-1. 나보다 큰 물고기는 닿으면 잡아먹는다 (v145 의 두 구멍 제거)
- **구멍 ① 먹이 물고기 무적**: v145 까지 먹이 물고기가 나보다 크면(`fCm > pCm`) `'헉! 너무 커!'` 하고 **튕겨내기만** 했다(`p.bumpT = 0.42`, 그 뒤 무한 반복) → 절대 나를 먹지 못했다.
  → 이제 `G.protectT > 0`(스폰 직후 2초)·`G.frenzy`(내가 최강)·방패 거품(`shieldN`)일 때만 튕겨내고, 그 외에는 **`eaten:<물고기 이름>` · aqLose(G)** 로 게임오버(순위 정산). 방패는 큰 물고기 1마리를 튕겨내고 1회 소모(`protectT 0.9`).
- **구멍 ② bumpT 무적 창**: 천적 포식 분기의 `p.bumpT <= 0` 게이트 때문에 큰 먹이/라이벌과 부딪힌 직후 0.42초는 천적에게 닿아도 안 먹혔다.
  → 게이트를 **보호(protectT) 중 튕겨내기 간격으로만** 옮겼고, 포식 분기 조건은 `rivalCanEatPlayer && !G.frenzy && !G.over && !G._eggPaused && !aqEggIsOpen() && rSeesP` (bumpT 없음).
- 기준은 기존 그대로 정수 cm(`canEat: otherCm < ownerCm` · `dangerous: otherCm > ownerCm`) — 작으면 내가 먹고, 크면 내가 먹힌다.

### 1-2. 치어 바다 배율 `AQ_SEA_K` (v144 치어 출발과 먹이 사슬 정합)
- v144 `AquaTraits.enforceSize` 로 Lv.1 플레이어는 eff 10.9(표시 14cm = 기본의 ×0.42)인데 **먹이·특수·난입은 ×1.0 그대로**여서, Lv.1 에서는 새우·흰동가리·파랑돔(19~28cm)조차 전부 나보다 커서 **아무것도 먹지 못하고 펠릿 1XP 로 320XP 를 버텨야 하는** 상태였다(치어 출발 회귀).
- `AQ_SEA_K = clamp(G.eff / effTarget, 0.25, 1)` (achStep 마다 갱신; AquaTraits 켜지면 lv1 0.42 → lv26 1.0, 2D 폴백·노드에서는 1) 를 도입해 **표시 cm · 포식 판정 · 3D 메시 크기가 전부 한 배율**을 쓴다:
  - `aqFoodEff(f) = (f.sp ? f.r : aqEffOf(...)) × AQ_SEA_K` · `aqPickWildType` · `aqSpawnIntruder`(startEff 하한 `base*0.8×K` 포함 — 치어 바다에서 46eff/58cm 고정 괴물 난입 0)
  - `v108` 먹이 엔티티 스케일을 매 프레임 `fishLenOf(f.r × bK × seaKNow())` 로 갱신, 특수 아이템 `ssc × seaKNow()`, 2D 폴백 `aqDrawSpecial` 도 `× AQ_SEA_K`.
- 결과(실브라우저 Lv.1 14cm): 새우 8 · 흰동가리 8 · 파랑돔 12cm = **먹이 가능** / 해파리 15 · 거북 18 · 복어 18 · 아귀 24 · 상어 29 · 범고래 43cm = **나보다 큼(닿으면 먹힘)**.

### 1-3. 밀도 축소 ("물고기가 너무 많어")
| 항목 | v145 | v146 |
|---|---|---|
| 시작 바다 먹이 | 44 | **22** |
| 시작 링 무리 | 24 | **10** |
| 시작 펠릿 | 12 | **8** |
| 플레이어 주변 cap (frenzy / 20초↑ / 초반) | 96 / 84 / 64 | **56 / 36 / 28** |
| 보충 간격 | 0.09 / 0.2 / 0.3 | **0.16 / 0.42 / 0.6** |
| 펠릿 상한·간격 | 16 · 0.55s | **10 · 0.7s** |
- 봇 9마리·야생 리필(`AQ_WILD_CAP 160`)·랭킹은 그대로.

### 1-4. 외형 변신 금지 ("크기만 커져야해")
- 근본 원인: **진주알 부화(`aqHatchEgg`)** 가 34% 확률로 새 종을 뽑아 `aqSkinSet(G, sk)` + `G.aquaSkin = sk` 로 **판 도중 모델·종·능력치를 갈아끼웠고**, 알까기 모달 부화(`aqEggDoHatch`)·모달 장착(`aqEggEquip`)도 같았다. 3D 폴백도 `playerArtFor(G.lv)` 라서 종 GLB 가 비면 레벨따라 흰동가리→파랑돔→복어→아귀→상어→범고래로 변했다.
- 수리: `G.runSkin = aqCollNorm(G.aquaSkin)` 을 판 시작 때 고정하고 `aqPlayerCollKey(G)` 가 **runSkin** 만 본다(모델·종 이름·능력치·순위 모두 단일 기준). `AquaTraits`·`aqSizeFor`·`aqStep` 성장은 eff(size)만 키운다.
  - `aqHatchEgg`: 보유 목록(`aquaSkins`)에만 추가, `aqSkinSet`/`aquaSkin` 변경 없음, 문구 "다음 판부터 고를 수 있어요".
  - `aqEggDoHatch`: 보유 목록·알 기록만 갱신(`aqApplyEggStats` = 알 등급 누적 pct 만), `G.aquaSkin` 고정, 결과 카드 **"NEW! 새 물고기 · 다음 판에 출전!"**.
  - `aqEggEquip`(판 도중): 이번 판은 고정, 탭한 물고기는 `D.game.arcade.aquaSkin` 에 **다음 판 출전 예약**만 저장(+토스트). 카드 CTA 도 "다음 판에 출전".
  - `v108`: `wantArt = _spG ? 'sp_'+_spG : playerArtFor(1)` · `playerVisKFor` 폴백도 `playerArtFor(1)` (레벨별 티어 폴백 제거).

## 2. `#65499` (`43989`) `#aquaFishPick` 카드 — ✓ 배지 잘림 · 1마리 정렬
- `.aqpk-ck`: `right:-6px; top:-6px; 20px` → **`right:6px; top:6px; 18px; font-size:10.5px`** (그리드 스크롤 컨테이너 밖으로 2px 넘어가 잘리던 것 → 카드 안쪽). 선택 카드 이름줄 `.aqpk-card.on .aqpk-top { padding-right: 21px }`.
- `.aqpk-grid > .aqpk-card:only-child { grid-column: 1 / -1 }` → 1마리(1/204)일 때 가로 풀폭.
- 실브라우저 실측: 카드 `x30..360`, 배지 `x334..352 / y378.5..396.5`, 그리드 `x28..362 / y368.5..` → 배지 완전 내부(클립 0).

## 3. `#65518` (`43991`) 로딩 화면 전면 교체
- `style-v108.css` `#aquaCurtain`: **`repeating-linear-gradient(105deg …)` 대각선 줄무늬 삭제** → 깊은 바다 `linear-gradient(180deg,#168fbf→#0d74ab→#0a5b92→#063a61)` + 상단 물빛 `radial-gradient` · `::before` 코스틱스 4겹(`aquaCurtainGlow` 6.4s) + 하단 심해 비네트 · **떠오르는 반투명 기포 14개**(`.aqc-bubbles i` · `aquaCurtainBubble` 7~13s, `prefers-reduced-motion` 정지).
- z-index `70 → 92` (#aqTraitsFx 89 위, 결과 모달 98 아래).
- 로딩 중 HUD 누출(먹이 폭주 카운트다운 · 행운/XP 슬림 바 · 이름표 위 왕관 별) 차단:
  - `petland-aqua-traits.js tick()`: `st.curtain.el && !st.curtain.off` 이면 `_loading` — frenzy 충전·HUD 갱신을 건너뛰고 `setCrown(0) + hideHudDom()`, `{loading:true}` 반환. **봇 치어 스케일 동기화(가드 이전)는 로딩 중에도 계속**.
  - `style-v144-aqua-traits.css`: `html body:has(#aquaCurtain:not(.off)) #aqTraitsFx { display:none !important }` + 로딩 중 조이스틱 코치마크(`#poke`, `.v9-poke`)도 숨김.

## 4. `#65537` (`43993`) 검정 둥근 몹 영구 제거
- 규명: 스샷의 검정 둥근 몹 = **`blob/ninja` (닌자 블롭 · `assets/models/monsters/blob/ninja_lite.glb`)** — 팡팡 러시! `scout`(정찰 1.25m · 26마리 풀 · tint `0x8fe6ff` 16%)로 상시 출현.
  - (같은 화면의 다른 몹: 노랑/갈색 날개 벌레 = `flying/squidle` 술사, 보라·갈색 용 = `big/dino`·`big/tribal` 브루트.)
- 영구 제외: `js/petland-v121-monsters.js` 에 `MON_BANNED = { 'blob/ninja': 1 }` · `MON_SUB = { 'blob/ninja': 'blob/alien' }` — `META` 에서 삭제(로드 목록 제외 → GLB 미요청), `monClone/monMeta/monName/monPath/monIds` 전부 대체 `blob/alien`(미니 에일리언) 반환.
- 로스터 치환: 팡팡 러시! `scout` → `blob/alien` · 몬스터 웨이브! `SV_ROLES.rogue` → `blob/alien`(라벨 '미니 에일리언') · 던전 `rogue` → `blob/alien` · 필드 `forest`/`snow` rogue → `blob/alien` · 펫 원숭이 `PET_MON.monkey` → `blob/orc`.
- 같은 스샷의 부수 정리(가능한 것만):
  - **발밑 노란 평면 링 제거**: `R.leaderRing`(v111 골드 토러스 링)을 항상 `visible=false`.
  - **남은 메모**: `-1` 데미지 팝(`D.UI.floatTextWorld` → 팝 레이어 z96)이 우상단 `#rushWpnChip`('Lv.1 낡은 단검' 칩) 위로 겹쳐 보이는 건 팝 레이어가 라이브 HUD 위에 있어 생기는 현상 — 이번 트랙에서는 손대지 않음(팝 z-index 를 내리면 다른 HUD 뒤로 팝이 숨는다 · 후속 디자인 판단 필요).

## 5. 검증
- 신규 `tests/v146-aqua-rush-fix.test.js` — PASS 50 / FAIL 0 ([A] 포식 · [B] 밀도 · [C] 치어 바다 배율 · [D] 변신 금지 · [E] 카드 CSS · [F] 로딩 커튼 · [G] blob/ninja 영구 제거).
- 기존: `v141-aqua-deep-sim` 74/0 · `v142-aqua-bot-growth` 27/0 · `v144-aqua-traits` 120/0 · `v143-rush-evo` 117/0 · `v127-aqua-polish` 51/0 · `v134-aqua-human-ai` 59/0 · `v135-aqua-mega` 86/0 · (`v127-pet-dungeon` 121/0 · `v127-rush-sv-polish` 127/0 · `v127-pop-warm` 73/0 · `v142-sv-rush-clean` 41/0 · `v144-survival-evo` 110/0 · `v144-true3d-vfx` 85/0 · `v144-mobile-60fps` 46/0 · `v141-core-resilience` 142/0 · `v129-save-net-guard` 105/0 · `v143-3d-slash-vfx` 90/0 · `v145-loading` 54/0 · `v144-title-hud` 78/0 · `v135-juice-sfx` 72/0 · `v142-combat-juice` 135/0 · `v144-mobile-60fps` 등).
- `ui-box-gate` — `GATE_STATES=aqua` · `390x844,360x640` · `light,dark` → **PASS exit 0** (overlap 0 · clip 0 · padding 0 · darkSafe true).
- 실화면: `attachments/2026-12-31/v146-aqua-loading-clean.png` · `attachments/2026-12-31/v146-aqua-pick-clean.png`.

## 6. 바뀐 계약 (테스트 갱신 포함)
- v145 계약 "큰 먹이 물고기는 튕겨내기만" → **"큰 물고기는 나를 잡아먹는다"**. 그래서 `v141`·`v142` 테스트의 `smartPilot` 이 큰 먹이 물고기를 피하고 그 주변 먹이는 건너뛰도록 갱신(사람과 같은 행동; 시드 RNG 흐름도 밀도 변경으로 달라져 v142 실측 수치가 표본에 맞게 안정화됨, 임계값 불변 · PASS 27/0).
- v127 의 "알 부화 = 판 도중 착용" → **"부화 = 보유 목록 추가(다음 판 출전)"** 로 계약 갱신(표시 능력치 1:1 공식은 runSkin 기준으로 검증).
- v134 "0.5초 뒤 회피 급가속" → 시작 방향에 따른 U턴 시간을 포함해 **0.75초(+45프레임)** 로 측정 창만 조정.
