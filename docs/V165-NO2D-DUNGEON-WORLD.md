# v165 병렬 1 — 던전·필드 잔여 2D Sprite/Sakuga 소탕 + 3D 대체

- **브랜치**: `dev/pickle-v165-no2d-dungeon-world` (워크트리 `/workspace/work-v165-no2d-dungeon-world`)
- **베이스**: `2be263251064f65816caa56aabc2fada9f106975` (`?v=163`) — 로컬 커밋만, 푸시 없음
- **참고**: `v164 병렬 4` `a719bfb` `docs/V164-PERF-NO2D.md` (몬스터 웨이브! Sprite 0 · LowPolyVFX 대체 기준)
- **범위**: `js/petland-dungeon.js` · `js/petland-world.js` · `tests/v152-lowpoly-vfx-wire.test.js`(Sprite 카운트 핀 9→0) · `tests/v153-mobile-perf.test.js`·`tests/v153-perf-fixes.test.js`(world 해시 핀) · `tests/v155-wardrobe-attach.test.js`(허용 목록) · **신규** `tests/v165-no2d-dungeon-world.test.js` · **신규** 이 문서
- **무접촉**: `js/petland-arcade.js`(해시 `aabd252c…` 유지) · `js/petland-v152-lowpoly-vfx.js` · `js/petland-v101.js`(지상 픽업 아이콘 food-*) · `index.html` · `SAVE_KEY`/`SAVE_VERSION` · `js/petland-v143-skills.js`(v151 런타임 계약)

## 1. 파일별 제거/대체 전→후 (실측 grep)

| 파일 | 지표 | 전 (2be2632) | 후 | 처리 |
|---|---|---|---|---|
| `js/petland-dungeon.js` | `new THREE.Sprite(` | **9** | **0** | 전부 3D (InstancedMesh 4 + 로우폴리 메시) |
| | `SpriteMaterial` | **9** | **0** | — |
| | `D.Sakuga.play(` | **20** | **3** (LP 미탑재 폴백 전용 — 런타임 0회) | 3D 우선 `dgSak3D` |
| | `D.Sakuga.hit(` | **2** | **1** (폴백 전용) | `dgSakHit` |
| | `G.fx.burst/ring` 호출 | 14 / 12 | 14 / 12 (그대로) | `G.fx = dgMakeFx3D(...)` 퍼사드로 전부 LowPolyVFX 3D |
| | 횃불·화로 빌보드 오브젝트 | 79×2 + 24×2 = **206장** | InstancedMesh **4콜** | `torchFlameIM/torchGlowIM/brazierFlameIM/brazierGlowIM` |
| `js/petland-world.js` | `new THREE.Sprite(` | **20** | **2** (호환 팩토리 `W.createFX` 내부만, 런타임 미사용) | 18곳 → 3D 메시 |
| | `SpriteMaterial` | **20** | **2** (같은 2곳) | — |
| | `.burst(` | 47 (호출 46 + createFX 내부 1) | 47 (그대로) | `Fd/Cf/Ar.fx = W.makeFx3D(...)` 로 전부 LowPolyVFX 3D |
| | `.ring(` | 35 | 35 (그대로) | 퍼사드 `ring` → 3D 균열 / 3D 아크 리본 / 3D 파편 |
| | `D.Sakuga.*` | 0 | 0 | (필드 Sakuga 는 v161 이후 `petland-hero.js`·`v143-skills.js` 소유 — 범위 밖) |

## 2. 던전 (`petland-dungeon.js`)

**2D → 3D 대체**
1. 횃불 79개(불꽃+글로우 158장) · 화로 24개(48장) → `InstancedMesh` 4개(불꽃 = 5각 원뿔 `ConeGeometry(0.46,1.25,5)`, 글로우 = `IcosahedronGeometry(0.5,1)`). 방 빌드 시 1회 배치, `updateDungeon` 에서 인스턴스 행렬만 갱신(힙 할당 0).
2. 회복의 샘 글로우 1 → `IcosahedronGeometry` 발광 메시.
3. 보스 오라 글로우 1 → `IcosahedronGeometry` 발광 메시(색·스케일·투명도 애니메이션 그대로).
4. 귀환 포탈 소용돌이 빌보드 8장 → 4각 원뿔 결정 조각 8개(궤도·명멸 유지) · 포탈 텍스트 배지 Sprite → `BoxGeometry(4.6,1.33,0.05)` 텍스트 판 + `dgUpdatePortal` 에서 카메라 방향 회전.
5. `dgKenneyFlash` Kenney 빌보드 4장 → `ConeGeometry` 저폴리 발광 플래시(색·확장·페이드·`flashFx` 배열 계약 유지).
6. `G.fx = W.createFX(sc)` → `G.fx = dgMakeFx3D(W.createFX(sc))`: `burst/ring/lure` 이 `LowPolyVFX.sparks/smoke`(InstancedMesh)·`V144VFX.shockwave`·`V143VFX.impact('crack')` 로만 나간다. `W.createFX` 원문은 v143/v149 계약용으로 보존(런타임 호출 0).
7. `D.Sakuga.play/hit` 22곳 → `dgSak/dgSakHit` (3D 우선: `slash_*`/`thrust_*` → `LowPolyVFX.slashRibbon`, `hit/crit/impact` → 3D 파편, `ground_slam`/`ko_finisher` → `V144VFX.shockwave` + 3D 파편, `charge_aura` → 3D 파편). `D.Sakuga.play` 리터럴 3곳(폴백 1 + v151 계약 핀 2곳: `g.scene` 분노 · `G2.scene` 보스 강타)은 **LowPolyVFX 미탑재 시에만** 실행되는 안전 강등 폴백.

**프레임 예산 · 스로틀**
- `DG_FX3D_BUDGET_HIGH = 5` · `DG_FX3D_BUDGET_LOW = 3` (저사양 50% 캡) — `G._lpFrameN`, `updateDungeon` 프레임 시작·퍼사드 `update()` 에서 리셋, `force`(보스/정예) 예외.
- 충격파 아크 리본 프레임당 2회 상한(`G._shockFrameN`).
- SFX/진동: `monsterHurt` 70ms · `monsterDie` 70ms · 공격 whoosh 70ms · 타격 진동 140ms · 스킬 진동 140ms · 회피 진동 120ms.

## 3. 필드·결투장·카페 (`petland-world.js`)

**2D → 3D 대체**
1. 펫 장식(희귀/신화/오라) 별가루 스파클 Sprite → `OctahedronGeometry` 결정 메시(`W.fx3dSpark`, 공유 지오·재질).
2. 펫 글로우(legendary/mythic/aura) · 부두 등불 2 · 게이트 포탈 글로우 · 던전 게이트 화로 불꽃·글로우 · 오락실 네온 3 · 광장/가로등 램프 글로우 12 · 가이드 요정 글로우 · 카페 펜던트 2 · 결투장 화톳불 6×2 · 결투장 간식 글로우 → `W.fx3dGlow`(`IcosahedronGeometry`) / `W.fx3dFlame`(`ConeGeometry`) 3D 메시. 애니메이션마다 개별 재질이 필요한 곳은 `own:true`, 정적 글로우는 색|투명도 캐시 재질 공유.
3. 결투장 KO 반짝 먼지 Sprite → `OctahedronGeometry` 결정 메시(기존 `sparkleDust` 애니메이션 계약 유지).
4. `Fd.fx`·`Cf.fx`·`Ar.fx` = `W.makeFx3D(sc, W.createFX(sc))`: 46개 `.burst(`·35개 `.ring(` 호출이 전부 3D 파편/충격파/균열로 라우팅. `W.createFX`(Sprite 풀)와 내부 2개 `new THREE.Sprite(` 는 v143·v149 테스트 계약·아케이드(`R.fx`) 무접촉을 위해 호환 팩토리로만 보존 — 필드·카페·결투장 런타임 생성 0.
5. `portalGlow.material.rotation` → 메시 회전, `dungeonFlames` 애니메이션 `isSprite || isMesh` 분기.

**프레임 예산 · 스로틀**
- `W.makeFx3D`: `FX3D_BUDGET_HIGH = 5` · `FX3D_BUDGET_LOW = 3` · 저사양 50% 캡 · `force` 우회 · 충격파 리본 프레임당 2회 · `fx.update(dt)` 에서 리셋 + `base.update`(V143VFX.update) 위임.
- `W.fx3dThrottle`: 바위 타격 SFX 70ms·진동 120ms, 결투장 타격 clash 70ms, 아레나 피격 hurt 140ms·진동 140ms.

## 4. 검증
- 신규 `tests/v165-no2d-dungeon-world.test.js`: **PASS 55 · FAIL 0**
  - 정적: 던전 `new THREE.Sprite(` 0 · `D.Sakuga.play` 폴백 3곳뿐 · 월드 Sprite 는 createFX 내부 2곳뿐 · 예산 상수 · 스로틀 토큰 · InstancedMesh · 3D 메시 배선
  - 런타임(실제 THREE r149 + 실제 LowPolyVFX): fx3dGlow/Flame/Spark = Mesh(공유 지오·재질) · 퍼사드 20연타 → 고 5/저 3회 · update 리셋 · force 우회 · ring 큰=crack/중형=shockwave/소형=파편 · 던전 `slashRibbon`·`ko_finisher` 3D · 보스 격파 후 씬 Sprite 0 · `flashFx` 3D 메시 · 몹 2마리 동시 피해 monsterHurt 1회 · LowPolyVFX 미탑재 시 `D.Sakuga.play('ko_finisher')` 폴백
- 필수 5종: `v163-battle-worldbtn` · `v151-dungeon-overhaul` · `v152-lowpoly-vfx` · `v152-lowpoly-vfx-wire` · `v161-field-vfx-clean` — 커밋 후 clean 상태에서 전부 PASS (v152-wire 는 던전 Sprite 카운트 핀 9→0 갱신)
- 무접촉/회귀: `petland-arcade.js` 해시 불변 · `v149-lowspec-phase2`·`v150-zero-2d-remnants`·`v127-pet-dungeon`·`v142-combat-juice`·`v143-3d-slash-vfx`·`v144-mobile-60fps`·`v162-bright-tone`·`v153-kaykit-worlds` PASS
- 갱신된 핀: `tests/v153-mobile-perf.test.js`·`tests/v153-perf-fixes.test.js` world 해시 → `12a709ab…` · `tests/v155-wardrobe-attach.test.js` 허용 목록에 v165 소유 3파일 추가
- **실기기 미검증**: 헤드리스/정적 검증만 수행. 갤럭시 실기기에서 ① 던전 방 진입 프레임(빌보드 206장→InstancedMesh 4콜) ② 3D 원뿔 불꽃·다면체 글로우의 시인성(기존 빌보드 글로우 대비) ③ 결투장·광장 램프 글로우 밝기(밤/낮) ④ SFX 스로틀 후 타격음 밀도 확인 필요.
