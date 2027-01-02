# ?v=174 병렬 2 — 필드·전역 잔여 2D Sprite · Sakuga "진짜 0화"

## 배경
`?v=174` 라이브에서 승철님이 **"왜 2d 효과 안걷어네 ㅡㅡ"** · **"본게임 기본 공격만해보 보인다 ㅡㅡ"** 라고 지적했다.
`work-v167-deploy/js` 전수 검색으로 남은 잔여는 `petland-hero.js` 16건(필드 3연타·스킬·던전) · `petland-sakuga-vfx.js` 7건(2D 플립북 엔진 자체) ·
`petland-v105.js` 5건(필드 드랍 Sprite) · `petland-v143-vfx.js` 4건 · `petland-dungeon.js` 3건 · `petland-v101.js` 2건 · `petland-world.js` 2건 ·
`petland.js` 2건 · `petland-arcade.js` 1건 · `petland-v143-skills.js` 1건이었다. `js/game.js`(97건)는 `index.html` 로드 목록에 없는 죽은 구버전 파일이다.

## 결론 — 로드 게임 JS 전수 **런타임 2D Sprite 0 · Sakuga 2D 0**
`tests/v168-zero-2d.test.js` 가 `index.html` 이 로드하는 98개 스크립트를 전수 검사한다:
`new THREE.Sprite(` 0 · `new THREE.SpriteMaterial(` 0 · `Sakuga.play(` 0 · `Sakuga.hit(` 0 · 사쿠가 스프라이트시트 `TextureLoader` 0.

## 적용 내역
### 1) `js/petland-sakuga-vfx.js` — 2D 플립북 엔진 → **3D 전용 라우터**
- 2D 빌보드 렌더러(SpriteMaterial · Sprite · 24fps UV 플립북 · rAF 루프 · 스프라이트시트 텍스처 로드) **전면 삭제**. 파일 크기 244줄 → 160줄.
- `play(scene, effect, o)` 는 LowPolyVFX 3D 로만 우회: 검기 6종 → `slashRibbon`(+불티) · 히트/임팩트 → `sparks` · `ground_slam/ko_finisher` → `V144VFX.shockwave`+`sparks`+`smoke` ·
  `dash_burst/landing_dust/guard_break` → `smoke`+`sparks` · `charge_aura` → `sparks`. 반환은 `{ played:1, v168:'3d' }` 기록 객체.
- LowPolyVFX 미탑재 시 **2D 로 대체하지 않고 no-op(null)** — "2D 폴백 금지" 계약.
- 호환 유지: `META` 71종 id 표 · `palForClass` · `palForHex` · `hit` · `slash` · `stopAll`(→ `LowPolyVFX.clear`) · `sakCap`(저사양 15) · `plays`/`played3d` 카운터.

### 2) `js/petland-hero.js` — 필드 기본 공격·3연타·스킬·던전 스트라이크 16건 → `_heroSak3D` 3D 단일 경로
- `_heroSak3D(scene, effect, o)` 확장: `dir`(월드 yaw) 우선 검기 리본 · `critical_hit/hit_spark_*` 불티 · `ground_slam/ko_finisher` 3D 충격파+연기 ·
  `dash_burst/landing_dust/guard_break` 먼지+불티 · `charge_aura` 불티. **`W._heroSak3D` 로 공개**(v105·v143-skills 재사용).
- 교체 지점: `starterFieldAction` impact(평타 검기·강타·스킬) · `_heroFieldCommit`(레거시 리그 평타·맨손) · `W.heroFieldSkill`(직업 5종) ·
  `heroDungeonStrike`(보스 근접·맨손) · `_heroFinisherFieldJuice`(그라운드 슬램) · `heroFieldDodge`(대시 먼지). `D.Sakuga.play/hit` 호출 **0**.
- 무기 글로우 2D Sprite → 소형 3D 다면체 오브(`NormalBlending` · opacity ≤ 0.5).

### 3) `js/petland-v105.js` — 드랍을 필드·던전 공통 3D 메시로
- `dg3d = true` (던전 전용 → 전체). `iconTex`/`glowTex`(2D 캔버스 글로우 · 아이콘 텍스처) **삭제**.
- 글로우 = `dropGlow3D`(팔면체 · `NormalBlending` · opacity ≤ 0.55 · scale ≤ 0.6) · 아이콘 = `dropMesh3D`(동전 원반·사탕 팔면체·물약 구·주문서 판·부적 원뿔·장비 막대).
- 등급 빛기둥도 `NormalBlending` + 흰 코어 0.30(화이트아웃 0) · 스킬 3종 Sakuga → `W._heroSak3D`.

### 4) 나머지
| 파일 | 처리 |
|---|---|
| `js/petland-v101.js` | 지상 픽업(food 3종) 2D 텍스처 빌보드 → 3D 메시 풀(`v101FoodPool3D` · 원반/원뿔/사발 + 소형 광 오브). `TextureLoader` 0 |
| `js/petland-v143-vfx.js` | 저사양 Sakuga 3연발 폴백 · `_spawnCrack` ground_slam · `_spawnLightning` parry_clash Sakuga 호출 삭제(3D 메시 지속) |
| `js/petland-dungeon.js` | `dgSak`/`dgSakHit` 의 `D.Sakuga` 폴백 삭제(3D 단일 · 미탑재 no-op) · 분노 폭발·보스 강타 폴백 리터럴 정리 |
| `js/petland-v143-skills.js` | `sak()` 의 Sakuga 폴백 삭제 — `sak3d` 단일 |
| `js/petland.js` | 던전 점프·필드 착지 먼지 Sakuga → `LowPolyVFX.smoke/sparks` |
| `js/petland-world.js` | `W.createFX` 스프라이트 풀(110장) → **3D 전용 팩토리**(`fx3dLpBurst` · `fx3dRing`) · 공용 `fx3dRing` 추출 |
| `js/petland-arcade.js` | 러시 보스 등장 `Sakuga.hit` → `svSak`(3D 파편) 1건 |
| `js/petland-v144-true3d-vfx.js` | ULT 이펙트 팩 `_ultSprite`(2D 빌보드 39장) → `_ultOrb`(3D 팔면체 38개 · NormalBlending ≤ 0.55 · 텍스처 0) + 토러스 3 + 빛살 12 |

## 화이트아웃 0 (`?v=165` 재발 금지)
- 새 2D→3D 대체물은 전부 `NormalBlending` · 소형(scale ≤ 0.6) · 낮은 opacity(0.22~0.55). `AdditiveBlending` 은 기존 3D 토러스/빛살/리본 셰이더에만 남는다.
- v168 테스트가 드랍 글로우·ULT 오브의 blending/opacity/scale 을 수치로 고정.

## 실브라우저 실측 (로컬 `http://127.0.0.1:8140/index.html`, Chromium/SwiftShader)
| 화면 | scene Sprite | SpriteMaterial | Sakuga plays | 3D 생성 | 스크린샷 |
|---|---|---|---|---|---|
| 필드 기본 공격(3연타 큐) 390×844 | **0** | **0** | **0** (engine queue 0) | LP sparks 12 · ribbon | `attachments/2027-01-02/v168-field-attack-3d.png` |
- page error 0 · console error 0. 초기 필드 씬 자체도 `Sprite 0 · SpriteMaterial 0`(3,271 오브젝트 중).
- SwiftShader 헤드리스는 프레임 타이밍이 흔들려(적중 프레임 캡처 편차) 스틸 1장 외 프레임은 `v168-field-attack-3d-frame1.png` 로 함께 남겼다. 던전·러시·아쿠아 실측은 통합 배포 시 1회 실행으로 넘긴다.

## 테스트
- 신규 `tests/v168-zero-2d.test.js` — PASS 41 / FAIL 0 (정적 전수 + 실 THREE 런타임 6개 섹션).
- 계약 정합 업데이트(전부 v168 기준): `v167-dungeon-hero`(39/0) · `v165-no2d-dungeon-world`(55/0) · `v161-field-vfx-clean`(29/0) · `v150-zero-2d-remnants`(50/0) ·
  `v149-whip-3d-vfx`(59/0) · `v151-combo-ult-vfx`(64/0) · `v151-dungeon-overhaul`(246/0) · `v152-lowpoly-vfx-wire`(55/0) · `v143-3d-slash-vfx`(90/0) ·
  `v143-multiskill`(70/0) · `v148-hud-ult-cinema`(71/0) · `v149-lowspec-phase2`(67/0). 해시 핀: `petland-world.js` · `petland-arcade.js` 갱신.
