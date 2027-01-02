# v150 병렬 2 — 전 게임 2D/구형 잔재 전수 스캔 & True-3D 마감

> 브랜치 `dev/pickle-v150-zero-2d-remnants` · 기준 `652bf37a` (`?v=176`) · 로컬 커밋만 (main 푸시 없음)
> 테스트: `node tests/v150-zero-2d-remnants.test.js` → PASS 53 · FAIL 0
> 스캔 범위: `index.html` 이 실제로 로드하는 js 72개(+ 동적 주입 `petland-aqua-traits.js`). `js/game.js`(구 v8 코드)는 **인덱스 미참조 = 미로드**라 결론에서 제외(참고 수치만 기록).

## 0. 결론 요약

| 항목 | 스캔 결과 | 조치 |
|---|---|---|
| ① 평면 `RingGeometry` / 2D `ctx.arc` 공격·충격파 링 | v143·v144 에서 주 전투 링은 이미 3D 로 교체됨. **남아 있던 전투/충격 링 4건**(아레나 낙하 충격 예고 · 돌풍 패드 게이지 · 던전 함정 경고 · 몹 공격 예고) + 룬 1건을 **3D `TorusGeometry`** 로 교체 | world 2건 · dungeon 3건 수정 |
| ② 2D 아이콘/무기 이미지 공중 비행 | v149 에서 무기 2D 아이콘 16종 전면 폐기 완료(재확인 0건). 남은 2D 그림은 **지상 픽업·화면 오버레이 파티클·2D 미니게임·UI 아이콘** 뿐 → 공중을 나는 무기 아이콘 0 | v96-fx 전역 오버레이의 마지막 `ctx.arc` 폴백 제거 |
| ③ 구형 문자열 | `og-pangpang.png` **0건**(파일 삭제·v146 jpg 사용) · `menu-fullscreen.png` 은 **현행 전체화면 아이콘**(사용 중, 잔재 아님) · `blob/ninja` 는 **제외 표(MON_BANNED)에만** 존재하고 스폰/로스터 값 0 | dungeon 주석 1건 정리 |
| ④ 오디오 `vol.bgm` 중복 곱 | v148 수리 유지 — `musicGain` **한 곳에서만** 곱한다. `audio.js` 밖에서 `vol.bgm` 을 참조하는 미니게임 0 · 무음 경로(`target*vol.bgm<0.004 → 스케줄 정지`) 정상 | 수정 0 |

---

## 1. `RingGeometry` 인벤토리 (로드 js · 주석 제거 기준)

**수정 전 32건 → 수정 후 27건** (world 8→6, dungeon 8→5). 남은 27건은 전부 아래 분류상 **장식 · 마커 · 예고 표시**다.

| 파일 | 전 | 후 | 위치(수정 후 기준) | 분류 | 조치 |
|---|---|---|---|---|---|
| `js/petland-world.js` | 8 | 6 | 434 펫 희귀도·진화 오라 링(`mkRing`) · 1097 연못 테두리 · 1190 제단 `runeRing` · 1734 포탈 비콘 링 · 3329·3345 아레나 바닥 링 2 | 장식/마커 | 유지 |
| | | | ~~3443 `padRing`~~ → `TorusGeometry(0.99, 0.09, 6, 24, π×1.5)` | 돌풍 패드 3/4 게이지 | **3D Torus** |
| | | | ~~3445 `shockMesh`~~ → `TorusGeometry(1.4, 0.2, 8, 44)` | 아레나 '낙하 충격 링!' 예고 | **3D Torus** |
| `js/petland-dungeon.js` | 8 | 5 | 175 방 바닥 링 · 425·426 분수 포탈 물결 링 2 · 482·502 보스 내려찍기/분노 AoE 예고 디스크(`cue`·`rageCue`, 채운 원 + 흰 테두리 + 타이머) | 장식/예고(AoE 표준) | 유지 |
| | | | ~~447 `ringGeo`~~ → `TorusGeometry(1.15, 0.11, 6, 30)` | 함정 경고 링 15개 | **3D Torus** |
| | | | ~~472 `bossRune`~~ → `TorusGeometry(5.6, 0.3, 8, 56)` | 보스 제단 룬 링 | **3D Torus** |
| | | | ~~738 `m.tele`~~ → `TorusGeometry(tR×0.86, max(0.09, tR×0.11), 6, 32)` | 몹 공격 예고 링 | **3D Torus** |
| `js/petland-life.js` | 1 | 1 | 651 카페 배치 미리보기 선택 링 | 선택 가이드 | 유지 |
| `js/petland-v96-core.js` | 2 | 2 | 177·180 각성 펫 오라 링 | 장식 | 유지 |
| `js/petland-v96-boss.js` | 2 | 2 | 89 보스 돌진 예고 링 · 238 러시 리더 마커 | 예고/마커 | 유지(병렬 3 파일) |
| `js/petland-wild-v93.js` | 9 | 9 | 70·72·77·408 야생 몹 예고 · 184·311·329·330·413 장식/상자 링 | 예고/장식 | 유지(병렬 1 파일) |
| `js/petland-v108-aqua3d.js` | 2 | 2 | 871 물결 링 풀 · 1199 기포/물결 링 | 아쿠아 3D 물결 | 유지(병렬 3 파일) |
| `js/petland-hero.js` · `petland-arcade.js` · `petland-v101.js` · `petland-v143-vfx.js` · `petland-v144-true3d-vfx.js` · `petland-v96-fx.js` | 0 | 0 | — | — | 유지(Torus 10·23·2개로 대체 완료) |
| `js/game.js`(미로드 레거시) | 39 | 39 | — | 화면 미노출 | **미접촉** (인덱스가 로드하지 않음) |

**3D 치수 실측 (THREE r149 `computeBoundingBox`)** — 기존 평면 링 외곽 반지름과 동등한지 검증(테스트 B-4):
- `shockMesh` Torus 외곽 **1.60m** (기존 링 1.1~1.7m · 관 굵기 0.4m, z ±0.2m = 입체 튜브)
- 함정 경고 Torus 외곽 **1.26m** (기존 1.02~1.28m)
- 몹 예고 Torus(tR=1.55) 외곽 **1.50m** (기존 0.72·tR~tR = 1.55m)
- 제단 룬 Torus 외곽 **5.90m** (기존 5.0~6.2m)
- `padRing` Torus 외곽 **1.08m** = 기존 1.08m · 3/4 원호(270°) 유지

회전(`rotation.x = -π/2`) · `scale.setScalar` · `material.opacity/color` · `rotation.z` 회전 애니메이션 계약은 한 줄도 바꾸지 않아 상태 로직 리스크 0.

## 2. 2D `ctx.arc` 인벤토리 (로드 js)

| 파일 | 건수 | 정체 | 판정 |
|---|---|---|---|
| `js/petland-v96-fx.js` | **1 → 0** | 스프라이트 미로드 시 파티클 폴백 **채운 원**(`ctx.arc` + fill) | **제거** → 회전 사각형 `ctx.fillRect` (프레임 실측 `arc 0 · stroke 0 · fillRect 53`) |
| `js/petland-world.js` | 28 | 캔버스 텍스처(모래·눈·시계판·아레나 문양) + **미니맵** | 3D 월드 이펙트 아님 → 유지 |
| `js/petland-dungeon.js` | 5 | 던전 미니맵 | 유지 |
| `js/petland-arcade.js` | 53 | 캔버스 텍스처(하늘·코인·보드·HP 숫자판) | 유지 |
| `js/petland-v95.js` 4 · `petland-v96-onboarding.js` 2 | 6 | 캔버스 텍스처(글로우·문양) | 유지 |
| `js/petland-pop-text.js` | 2 | 팝업 글씨 장식 점(채움) | 유지 |
| `js/petland-v143-vfx.js` | 1 | `g.arc` = 균열 **CanvasTexture** 방사 그라디언트(변수 `g`, 화면 링 아님) | 유지 |
| 2D 미니게임: `petland-suika.js` 22 · `v96-games-a.js` 51 · `v96-games-b.js` 31 · `v101-games.js` 7 · `v106-games.js` 44(아쿠아 2D 폴백) | 155 | 2D 캔버스 미니게임 자체(설계상 2D) | 유지 |
| `js/petland-v108-aqua3d.js` | 9 | 3D 아쿠아용 캔버스 텍스처(기포·후광·무지개) | 유지 |

## 3. 2D 아이콘/무기 이미지 — 3D 월드에서 날아다니는 잔재

| 위치 | 상태 | 판정 |
|---|---|---|
| `petland-v101.js` 무기 아이콘 16종(`whip/lightning/ice_lance/boomerang/fireball/hellfire_meteor/typhoon_axes/thousand_daggers/starlight_bow/celestial_sword/sanctuary_barrier/sword/axe/dagger/arrow/aura.webp`) | **0건** (v149 폐기 유지) · `V101_ARTPACK` = `food-golden/spicy/soup` 3종(지상 픽업)만 | OK |
| `petland-v143-vfx.js` · `petland-v144-true3d-vfx.js` | `THREE.Sprite` 빌보드 **0** · 3D 리본·스파크·균열/불기둥/번개/유성/아크 충격파/InstancedMesh 무기 배치만 | OK |
| `petland-v101.js` 채찍·번개·얼음창·단검·부메랑 | `CPL_V149_WhipRibbon` · `CPL.V144VFX.strike` · `getWeaponBatch` · `CPL_V149_Boomerang` (3D) | OK |
| `petland-v105.js:405-406` 필드/던전 드롭 아이템(코인·사탕·물약…) | 2D 치비 아이콘 `Sprite` + 글로우 + 빛기둥 — **지상 픽업 표시**(비행 아님) | 유지 · 병렬 1 파일(무접촉) |
| `petland-arcade.js:1963`(러시 통 위 보상 배지) · `:2102`(보상 아이콘이 분대로 흡수되는 비행 스프라이트) | 2D 보상 아이콘 `Sprite` (기능 표시, v99 설계) | **유지·통합 판단 요청** — `arcade.js` 는 병렬 3 영향 가능 파일이라 무접촉 |
| `petland-v96-fx.js` Kenney 512 파티클 오버레이(플래시·스파크·색종이) | 화면 공간 2D 히트 피드백 (v143 에서 링만 제거됨) | 유지 |
| `petland-sakuga-vfx.js` 71종 스프라이트시트 빌보드 | 보조 타격 셀 애니메이션(저사양 검기 폴백 포함) | 유지 |
| `petland-sakuga/manual` 외 2D 미니게임·UI 아이콘(치비·artpack) | UI/HUD/2D 게임 | 유지 |

## 4. 구형 문자열

| 문자열 | 로드 js/html/css | 비고 |
|---|---|---|
| `og-pangpang.png` | **0** (`index.html`·js·css) | 파일 삭제됨 · `og-pangpang-v146.jpg?v=176` 를 `og:image`·`twitter:image` 가 사용 |
| `menu-fullscreen` | 3 (`style-v109-clean.css` 규칙 + 주석 2) | `assets/ui/menu-fullscreen.png` = **현행 전체화면 아이콘**(파일 존재, CSS `::before` 가 사용) — 제거 대상 아님 |
| `blob/ninja` | 코드 값 **0** · 주석/제외 표만 | `petland-v121-monsters.js` `MON_BANNED`/`MON_SUB` 가드(→`blob/alien`)는 의도적 유지 · `petland-dungeon.js` 주석 1건 정리 완료 · `arcade.js`(3068·4239)·`petland-data.js:73`·`petland-wild-v93.js`(32·37) 주석은 병렬 파일이라 무접촉 · `v146-aqua-rush-fix` 테스트의 값 0 게이트 PASS |

## 5. 오디오 `vol.bgm`

- `vol.bgm` 참조는 **`js/audio.js` 한 파일**뿐 (`petland-arcade-ui.js`·`petland-life.js`·`petland.js` 는 설정값을 `setVolumes` 로 넘기기만 함).
- 곱셈 지점 1곳: `musicGain.gain.value = vol.bgm` (line 187 생성 · line 1146 `setVolumes` 갱신). 버스 목표 `_bgmTargetGain()` 에는 `vol.bgm` 곱 없음(v148 #65852 수리 유지). line 751 `target * vol.bgm < 0.004` 는 **스케줄 정지 게이트**로, 곱이 아니라 실효 음량 0 판정.
- `vol.bgm` 나눗셈·역수 곱 0 → 무음/과증폭 경로 없음.
- 미니게임 자체 오디오(`petland-v108-aqua3d.js` `actx()` · `petland-v96-games-b.js` `bjTok()`)는 SFX 전용 오실레이터, BGM 게인 경로 없음.
- 회귀: `v146-bgm-fix` PASS 60 · `v148-bgm-gain` PASS 82.

## 6. 검증

```
node tests/v150-zero-2d-remnants.test.js   → PASS 53 · FAIL 0
node tests/v144-true3d-vfx.test.js          → PASS 85 · FAIL 0
node tests/v149-whip-3d-vfx.test.js         → PASS 59 · FAIL 0
node tests/v146-aqua-rush-fix.test.js       → PASS 50 · FAIL 0
node tests/v146-bgm-fix.test.js             → PASS 60 · FAIL 0
node tests/v143-3d-slash-vfx.test.js        → PASS 90 · FAIL 0
node tests/v147-aqua-rush-polish.test.js    → PASS 41 · FAIL 0
node tests/v148-bgm-gain.test.js            → PASS 82 · FAIL 0
node tests/v142-combat-juice.test.js        → PASS 135 · FAIL 0
node tests/v135-juice-sfx.test.js           → PASS 72 · FAIL 0
node tests/v127-pop-warm.test.js            → PASS 73 · FAIL 0
node tests/v148-aqua-bottom-rank.test.js    → PASS 23 · FAIL 0
```

## 7. 남은 확인 (실기기 필요)

- Torus 고리는 지오메트리·치수·회전만 단위 검증했다(WebGL 미사용). 갤럭시 실기기에서 아레나 낙하 충격 링·던전 함정/몹 예고 링이 관 굵기 0.2~0.3m 로 또렷하게 보이는지, `DoubleSide`·Additive 발광이 기존 평면 링보다 튀지 않는지는 실화면 확인이 필요하다.
- `petland-arcade.js` 러시 보상 아이콘 비행 스프라이트(:2102)와 `petland-v105.js` 드롭 아이콘 스프라이트(:406)는 이번 판에서 손대지 않았다(병렬 1·3 파일). 통합 시 "보상 아이콘도 3D 로" 결정이 내려지면 별도 판으로 진행.
