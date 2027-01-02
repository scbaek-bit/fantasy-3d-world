# v165 병렬 2 — 팡팡 러시! · 오션 먹방! · 야생 잔여 2D Sprite/Sakuga 소탕

- **브랜치**: `dev/pickle-v165-no2d-rush-aqua` (워크트리 `/workspace/work-v165-no2d-rush-aqua`)
- **베이스**: `abdc790a435f504d247552517dbd82de684f71a8` (`?v=169` · `main-v164`) — 로컬 커밋만, 푸시 없음
- **커밋**: 이 문서·테스트를 포함한 로컬 커밋 1개 (`git log -1` — 최종 SHA 는 작업 보고에 기재 · 푸시 없음)
- **참고**: `docs/V164-PERF-NO2D.md`(몬스터 웨이브! Sprite 0 · LowPolyVFX 대체 기준) · `v165 병렬 1` `f02fe92` `docs/V165-NO2D-DUNGEON-WORLD.md`(던전·필드)
- **범위**: `js/petland-arcade.js`(팡팡 러시! 구간만) · `js/petland-v108-aqua3d.js`(오션 먹방!) · `js/petland-wild-v93.js`(야생 필드) · `tests/v153-mobile-perf.test.js`(arcade 해시 핀) · `tests/v155-wardrobe-attach.test.js`(허용 목록) · **신규** `tests/v165-no2d-rush-aqua.test.js` · **신규** 이 문서
- **무접촉**: `js/petland-dungeon.js` · `js/petland-world.js`(v165 병렬 1 소유) · `js/petland-v152-lowpoly-vfx.js` · `index.html` · `SAVE_KEY`/`SAVE_VERSION` · 몬스터 웨이브!(`petland-arcade.js` 의 생존/웨이브 구간은 v164 그대로)

## 1. 파일별 제거/대체 전→후 (실측 grep, 베이스 `abdc790` 대비)

| 파일 | 지표 | 전 (`abdc790`) | 후 | 처리 |
|---|---|---|---|---|
| `js/petland-arcade.js` — **팡팡 러시! 구간** | `new THREE.Sprite(` (빌보드) | **30** | **0** | 공유 지오/재질 로우폴리 3D 메시 + 아이콘 판 + LowPolyVFX |
| | `SpriteMaterial` | **30** | **0** | — |
| | `D.Sakuga.play(` | **2** (slash_spin · charge_aura) | **0** | `rushSak3D` → `LowPolyVFX.slashRibbon` + 3D 파편 |
| | `W.createFX(sc)` 로 만든 스프라이트 풀 | `R.fx = W.createFX(sc)` 1 (런타임 burst 순간마다 스프라이트 수십 장) | `R.fx = rushMakeFx3D(R, W.createFX(sc))` 0장 | burst/lure → `LowPolyVFX.sparks/smoke`(프레임 예산 고 5/저 3), ring → `rush144Shock` |
| | `D.Sakuga.stopAll(` | 1 | 1 (유지 — 안전 정리) | — |
| `js/petland-arcade.js` — 파일 전체 | `new THREE.Sprite(` / `SpriteMaterial` | 30 / 30 | **0 / 0** | 몬스터 웨이브!(v164) + 러시(v165) 모두 0 |
| | `D.Sakuga.play(` 코드 호출 | 3 | **0** (주석 1줄의 v164 설명 문구만 남음) | — |
| `js/petland-v108-aqua3d.js` — **오션 먹방!** | `new THREE.Sprite(` 생성 줄 | **8** (최대 동시 **165장**: 방패 파편 12 · 기포 124 · 수면 반짝임 22 · 변종 스파클 3 · 후광/아우라 4종) | **0** | 기포 = `InstancedMesh` 1콜 · 나머지 3D 다면체 메시 |
| | `SpriteMaterial` | **8** | **0** | — |
| `js/petland-wild-v93.js` — **야생 필드** | `new THREE.Sprite(` | **7** (등롱 2 · 포탈 1 · 얼음 결정 7 · 채집 수정 3 · 서리 수호자 1 · 황금 슬라임 1 · 마법 화살 풀) | **0** | 공유 재질 3D 다면체 발광(점멸은 own 재질) |
| | `SpriteMaterial` | **7** | **0** | — |
| | `D.Sakuga.play(` | **1** (`ko_finisher`, 보스 처치) | **0** | `wildSak3D` → `V144VFX.shockwave` + `LowPolyVFX.sparks/smoke` |
| | `W.svSak(` (필드 2D 경유) | 1 (`ko_finisher`, 레이드) | **0** | 같은 `wildSak3D` 로 통일 |

> 계획서의 "aqua 잔여 10곳" 은 실측 8개 생성 줄(위 8줄)이었고, "러시 Sakuga 4곳" 은 실측 `D.Sakuga.play` 2곳 + `stopAll`/주석이었습니다. 모두 0건으로 정리했습니다.

## 2. 팡팡 러시! (`js/petland-arcade.js`, 러시 구간만)

**3D 헬퍼 (러시 전용 · v165)**
- `rush3dGeo(kind)` — 공유 지오메트리: `orb` = `IcosahedronGeometry(0.5,1)` · `star` = `OctahedronGeometry(0.5,0)` · `flame` = `ConeGeometry(0.42,1.15,5)` · `cloud` = `IcosahedronGeometry(0.5,1)`.
- `rush3dMat(color, opacity, own)` — `MeshBasicMaterial`(transparent · `AdditiveBlending` · `depthWrite:false` · `toneMapped:false` · `fog:false`). 정적 글로우는 `색|투명도` 캐시 재질(공유), 색·투명도를 매 프레임 바꾸는 곳만 `own:true`.
- `rush3dGlow` / `rush3dStar` / `rush3dFlame` / `rush3dIcon`(캔버스 텍스처 `PlaneGeometry` 판 · `DoubleSide` — 게이트 숫자판과 같은 3D 판).
- `rush3dSharedGeo/Mat` + `rush3dDisposeTree` — 정리 시 공유 지오/재질은 dispose 에서 제외(런타임 공유 자원 보호).

**2D → 3D 대체 목록 (30장)**
1. 무기 소품 글로우 7종(`rushWeaponProp`) + 손끝 글로우(`rushAttachWeapon`) → `rush3dGlow` (색|투명도 공유 재질).
2. 톱날 글로우 · 보너스 벽 글로우 · 압박 장벽 글로우 → `rush3dGlow`.
3. 게이트 광휘 2 + 트윙클 6(게이트마다) → `rush3dGlow`(own) + `rush3dStar`(own, opacity/색/스케일 애니메이션 유지).
4. 드럼통 별 `mark` · 심지 `fuse`(점멸 own) → `rush3dStar` · `rush3dGlow`.
5. 오크통 `halo`(글로우) · `icon`(보상 아이콘) → `rush3dGlow` · `rush3dIcon`(회전 `icon.rotation.z` 로 변경).
6. 통 깨짐 비행 보상 아이콘 + 초록 글로우 → `rush3dIcon` + `rush3dGlow`(own) · 정리 시 판 지오메트리도 dispose.
7. 횃불 8개 → `rush3dFlame`(원뿔 불꽃, 공유 재질) · 풍경 8개 기둥의 불꽃+글로우 16장 → own 재질(바이옴 색 변경 유지).
8. 지평선 먼 구름 10장(대형 빌보드) → 납작한 3D 다면체 구름 뭉치(`IcosahedronGeometry`, `MeshBasicMaterial`, 바이옴 색/투명도 애니메이션 유지).
9. 무기 티어 오라 `weaponAura` → `rush3dGlow`(own · 무기 색 setHex · 3축 균일 스케일).
10. 마법 기둥 글로우 14개 → `rush3dGlow`(색 2종 공유 재질).
11. 마력탄 발광 빌보드(탄환마다) → `rush3dGlow`(공유 재질) · `SpriteMaterial shSprMat` 폐지.
12. 게이트 별 폭발 `starPool` 3 → `rush3dStar`(own · `rotation.z` 회전).
13. 보스 오라 `bossAura` → `rush3dGlow`.
14. 머즐 플래시 `muzzlePool` 24 → `rush3dStar`(own · `rotation.z` 랜덤 확인).
15. **파티클 퍼사드**: `R.fx = rushMakeFx3D(R, W.createFX(sc))` — `burst/lure` → `arcadeLpBurst`(LowPolyVFX.sparks/smoke), `ring` → `rush144Shock`, `update` → `R._lpFrameN=0` + `base.update` 위임. 프레임 예산 `RUSH_FX3D_BUDGET_HIGH=5` / `LOW=3`(저사양 50% 캡 · `force` 우회 · updateRush 프레임 시작과 퍼사드 update 양쪽에서 리셋).
16. **Sakuga**: `slash_spin` · `charge_aura` 2D 플립북 → `rushSak3D`(3D 초승달 리본 `LP.slashRibbon` + 3D 파편).

## 3. 오션 먹방! (`js/petland-v108-aqua3d.js`)

- 공유 헬퍼 `aq3dGeo`(orb=`IcosahedronGeometry` · star/shard=`OctahedronGeometry`) · `aq3dMat`(Additive) · `aq3dMesh` · `aq3dDisposeGeos`(세션 stop() 에서 공유 지오 정리) — 2D Sprite 전용 텍스처(`mkBubbleTex`·`mkSparkTex`·`mkAuraTex`·`mkHaloTex`·`mkRainbowTex`·`A3.auraTex`/`haloTex`/`rainbowTex`/`shieldShardTex`) 생성 폐지.
1. **기포 124장 → `InstancedMesh` 1콜** (`IcosahedronGeometry(0.5,1)`, `renderOrder 4`): `useBubble` 이 인스턴스 행렬(위치·크기)과 `instanceColor`(기본 청백 × opacity → 가산 혼합에서 자연 페이드)만 갱신. 매 프레임 `count`/`needsUpdate` 동기화, 풀 객체 124개 제거.
2. **방패 파편 12** → 3D 팔각 결정(`shard`) + 조각별 own 재질(기존 opacity/color/스케일 애니메이션 그대로).
3. **수면 반짝임 22** → 3D 팔각 별(`star`), **변종 스파클 3** → 3D 팔각 별(`star`).
4. **플레이어 후광 `skinSprite`** → 3D 다면체 발광(색·투명도·크기·회전 `rotation.z` 유지).
5. **특수 아이템 후광** · **황금/무지개/사파이어 먹이 오라 `goldAura`** · **라이벌 경고 오라 `src`** → 3D 다면체 발광(`rotation.z`, opacity, color, 스케일 애니메이션 유지 · `material.rotation` 제거).
- 정리: 오라/파편 own 재질은 기존 `sessionMats` 경로로 dispose, 공유 지오는 `stop()` → `aq3dDisposeGeos()` 로 일괄 정리. `A3.bubbleIM` 세션 초기화 추가.

## 4. 야생 (`js/petland-wild-v93.js`)

- 공유 헬퍼 `wild3dGeo` / `wild3dMat`(공유 캐시 · `own:true`) / `wild3dGlow` / `wildSak3D`.
1. 해골 성채 등롱 2 · **포탈 글로우 `WILD.portalGlow`**(28유닛) · 얼음 결정 7 → 공유 재질 3D 다면체 발광.
2. 설원 채집 수정 3 · 서리 수호자 오라 · 황금 슬라임 오라 · 궁수 마법 화살 글로우 → own 재질 3D 다면체(기존 `material.opacity` 점멸 그대로).
3. 보스 처치 `D.Sakuga.play(ko_finisher)` · 레이드 `W.svSak(ko_finisher)` → `wildSak3D`(3D 충격파 + LowPolyVFX 파편/연기).
- 무접촉: `resolveStarterImpact` 의 v161 LowPolyVFX 파편(29 PASS 유지) · 몹 로스터/전투 로직 불변.

## 5. 검증

- 신규 `tests/v165-no2d-rush-aqua.test.js`: **PASS 65 · FAIL 0**
  - 정적: 러시/아쿠아/야생 `new THREE.Sprite(` 0 · `SpriteMaterial` 0 · 러시·야생 `D.Sakuga.play(` 0 · 3D 헬퍼/배선 토큰 · 공유 자원 dispose 가드 · `index.html` 해시 불변 · `SAVE_KEY/SAVE_VERSION` 불변.
  - 런타임(실제 THREE r149 + 실제 헬퍼 추출): `rush3dGlow/Star/Flame/Icon` = Mesh(공유 지오·재질 캐시) · 퍼사드 burst 20연타 → 고사양 5회 / 저사양 3회+50% · `force` 우회 · `lure` · `rushSak3D('slash_spin')` → `slashRibbon`+파편 · `aq3dGeo/Mat/Mesh` · `aq3dDisposeGeos` 재생성 · `wild3dGlow` 공유/own · `wildSak3D` 충격파+파편+연기.
  - 런타임(jsdom + 실제 `petland-arcade.js`): 러시 시작 씬 **Sprite 0장** · Mesh 916(태그 98) · 600스텝(30초) 실제 `updateRush` — 게이트 4회 통과·장애물 8·**전투 중 스프라이트 0장** · **D.Sakuga.play 0회** · `arcadeQuit` 무예외.
- 필수 6종: `v164-rush-44298`(54) · `v164-rush-bossbar`(20) · `v164-rush-lwpop`(27) · `v164-perf-no2d`(48) · `v160-rush-balance`(31) · `v160-aqua-eat-growth`(29) — 전부 PASS.
- 해시 핀: `tests/v153-mobile-perf.test.js` — `js/petland-arcade.js` `7603fe8b…` → `c9a8a4b6b80269e4c23b4b417109cd0e70779510cb3836b6ecff2bae68613b0a` (index.html · world · data · lowspec 불변). `tests/v153-perf-fixes.test.js`(world/lowspec/data/core/story 핀) PASS.
- 허용 목록: `tests/v155-wardrobe-attach.test.js` 에 v165 병렬2 소유 `tests/v165-no2d-rush-aqua.test.js` · `docs/V165-NO2D-RUSH-AQUA.md` 추가.
- 회귀(전부 PASS): `v153-mobile-perf` · `v153-perf-fixes` · `v155-wardrobe-attach` · `v141-aqua-deep-sim`(74) · `v144-aqua-traits`(120) · `v148-aqua-bottom-rank`(23) · `v150-core-gameplay-perf`(54) · `v151-egg-merge`(76) · `v127-aqua-polish`(51) · `v134-aqua-human-ai`(59) · `v135-aqua-mega`(86) · `v142-aqua-bot-growth`(27) · `v146-aqua-rush-fix`(50) · `v147-aqua-rush-polish`(41) · `v149-toast-seahorse`(34) · `v162-aqua-egg-audio`(55) · `v153-aqua-cafe-skins`(96) · `v142-combat-juice`(135) · `v161-field-vfx-clean`(29) · `v153-kaykit-worlds`(195) · `v152-village-expand`(132) · `v149-hub-return-hud`(49) · `v150-feed-ftue`(72).
- **실기기 미검증**: 헤드리스/정적 검증만 수행. 갤럭시 실기기에서 ① 러시 전투 중 프레임(빌보드 30종+스프라이트 burst 풀 제거 후 체감) ② 3D 다면체 글로우·원뿔 불꽃의 시인성(기존 빌보드 대비 밝기/크기) ③ 오션 먹방 기포 `InstancedMesh`(124개) 외관·수면 반짝임 22개 밀도 ④ 야생 포탈·설원 오라 밝기 확인 필요.
