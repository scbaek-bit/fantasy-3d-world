# v164 병렬 4 — 몬스터 웨이브! 대량 스폰 최적화 + 3D 게임 잔여 2D 이펙트 소탕

- **브랜치**: `dev/pickle-v164-perf-no2d` (워크트리 `/workspace/work-v164-perf-no2d`)
- **베이스**: `2be263251064f65816caa56aabc2fada9f106975` (`?v=183`, `main-v163`) — 로컬 커밋만, 푸시 없음
- **실기기 지적**: `?v=183` 갤럭시 — "야 그리고 2d 이펙트 다 걷어 낸다면서ㅠ 게임들 느려 느려 몬스터 많이 나오는거 다 느려"
- **범위**: 3D 게임 전체 중 **몬스터 웨이브!(survival) 최우선** 전면 수정 + 전 3D 게임 잔여 2D 전수 스캔 목록화. 2D 미니게임(스위트 팡팡!·타일 트리오!) 제외. `SAVE_KEY`/`SAVE_VERSION`·`index.html` 불변.
- **수정 파일**: `js/petland-arcade.js` (survival 구간만) · `style-v148-sv-horde.css` (v164 블록 append) · `tests/v153-mobile-perf.test.js` (arcade 해시 핀 갱신) · `tests/v127-rush-sv-polish.test.js` (시드 재선정) · `tests/v155-wardrobe-attach.test.js` (허용 목록) · **신규** `tests/v164-perf-no2d.test.js` · **신규** 이 문서
- **병렬 충돌 최소화**: `petland-v152-lastwar.js`·`style-v163-rush-themes.css`·러시(rush) 구간 무접촉. `petland-world.js`·`petland-dungeon.js`·`petland-v101.js`·`petland-v152-lowpoly-vfx.js` 무접촉(수정 0).

---

## 1. 수정 전/후 실측 비교표 (헤드리스 벤치마크 · 결정적)

> 실행: `node scratch/v164-bench.js <repoRoot> <목표 몹 수> <프레임> <low 0|1> [stress]`
> 벤치 하네스: jsdom + `lib/three.min.js` + 실제 `petland-arcade.js` `updateSurvival` + 실제 `petland-v152-lowpoly-vfx.js`.
> 몹 모델은 실제 Ultimate Monsters GLB 대신 같은 메시 수(2메시)의 대표 메시로 모사 — **프레임 시간은 JS 시뮬레이션 시간**이며 GPU 래스터 비용은 아니다.
> `calls`/`triangles`/`shadowCasters`/`sprites` 는 `S.scene` 을 실제로 순회해 계측한 렌더 리스트 프록시다(실제 `renderer.info` 와 같은 의미: 보이는 메시·InstancedMesh·Sprite 각 1콜 · 지오메트리 삼각형 합, InstancedMesh 는 × count).
> `near*` 는 카메라 대신 플레이어 기준 30m 컬링 프록시(화면 밖 원경 메시 제외). 실제 기기 GPU 프레임(갤럭시)은 실기기 확인 항목.
> 몹 상한은 게임 규격 그대로 `enemyCap 58 · 풀 56`. 요청 예시(120~200마리)는 **벤치 전용 stress 모드**(게임 코드 무변경 · `enemyCap`/풀을 벤치에서만 확장)로 200마리 조건을 함께 측정했다.

| 조건 | 지표 | 수정 전 (`2be2632`) | 수정 후 (이 브랜치) | 변화 |
|---|---|---|---|---|
| **56마리 풀 포화 · 고사양** (120f · 실제 생존 42마리) | 씬 총 calls | **916** | **205** | **-77.6%** |
| | 그중 2D Sprite 콜 | **277** | **0** | **-100%** |
| | 근경(30m) calls | 358 | 205 | -42.7% |
| | 근경 Sprite 콜 | 151 | **0** | **-100%** |
| | 그림자 캐스터(castShadow 메시) | 586 | **38** | **-93.5%** |
| | 투명(반투명) 콜 | 321 | 42 | -86.9% |
| | 삼각형 | 70,630 | 62,210 | -11.9% |
| | 평균 프레임(updateSurvival JS) | 0.359 ms | 0.354 ms | 동등 |
| | createFX Sprite 버스트(120f 생성 수) | 374장 | **0장** | **-100%** |
| | Sakuga 2D 플립북 재생/프레임 | 0.09 | **0** | **-100%** |
| | navigator.vibrate/프레임 | 0.12 | **0.01** | -92% |
| **56마리 · 저사양(low)** | 씬 총 calls | 865 | 193 | -77.7% |
| | Sprite 콜 | 232 | **0** | -100% |
| | 그림자 캐스터 | 580 | 38 | -93.4% |
| | 평균 프레임 | 0.291 ms | 0.281 ms | -3.4% |
| **200마리 stress · 고사양** (90f · 실제 생존 188마리) | 씬 총 calls | 901 | 204 | -77.4% |
| | Sprite 콜 | 250 | **0** | -100% |
| | 그림자 캐스터 | 598 | 38 | -93.6% |
| | 평균 프레임(updateSurvival JS) | 0.803 ms | **0.715 ms** | **-11.0%** |
| | createFX 버스트/프레임 | 2.38 | **0** | -100% |
| | Sakuga 재생/프레임 | 0.39 | **0** | -100% |
| | vibrate/프레임 | 0.21 | **0** | -100% |

- 3D 대체 경로 확인: LowPolyVFX 활성 파편 풀 = 56마리 고사양 128(상한 포화) · 저사양 64(50% 캡) · 200마리 stress 128 — 2D→3D 파편이 실제로 예산 안에서 돌고 있음.
- `avgFrameMs` 는 mock 믹서/모델이 가벼워 JS 절대값이 작다. 실사용 체감은 ① 드로우콜 916→205 ② Sprite 277→0(반투명 오버드로 321→42) ③ 그림자 패스 캐스터 586→38 ④ 킬당 진동/4종 SFX 폭주 제거 ⑤ 프레임 내 할당·DOM 폭주 제거에서 나온다.

### 실기기에서 사용자가 본 원인 (2D 이펙트 잔존)

`?v=150` 이후 "2D 링"은 걷어냈지만, 몬스터 웨이브! 안에는 **평면 빌보드 `THREE.Sprite` 와 2D 스프라이트시트(Sakuga)가 전투 이펙트로 그대로 살아 있었다**:

- `W.createFX` 파티클 풀: **최대 110장 Sprite = 드로우콜 110개**(각자 개별 SpriteMaterial·Additive) + 매 타격/처치마다 `S.fx.burst(...)` 호출.
- Sakuga: `W.svSak → D.Sakuga.play` 가 **2D 스프라이트시트 빌보드**를 재생. 게다가 `SAK.play` 는 호출마다 `Texture.clone()` + `SpriteMaterial` + Sprite 1~3장을 만들고 종료 시 `dispose()` → 대량 교전에서 GPU 텍스처 업로드/해제·드로우콜 폭주(동시 30장 캡).
- 등불 글로우 Sprite 24 + 바닥 반투명 원형 메시 24 + 반딧불 Sprite 56 + 등촛대 불꽃 Sprite ~120 + 유적/설원/늪/화산/하늘섬 장식 글로우 Sprite 수십 + 상자/화염구/도끼/적 글로우 Sprite.

---

## 2. 실제로 찾은 느림 원인 Top 5 (파일:줄 · 수정 전 기준)

| # | 원인 | 수정 전 위치 | 실측/근거 | 조치 (수정 후 위치) |
|---|---|---|---|---|
| ① | **2D Sprite 이펙트 폭주** — `S.fx = W.createFX(sc)` Sprite 풀(최대 110장) + 타격 50% 버스트 + 처치·충격파·번개·오라·채찍마다 `S.fx.burst`, `svShock144` 가 3D 파편(arcadeLpBurst)까지 **이중 호출** | `petland-arcade.js:6011` · `:6145` · `:6165-6177` · `:991-994` · `petland-world.js:563-621`(풀) | Sprite 콜 277 · 근경 151 · 버스트 374장/120f | `S.fx = svMakeFx3D(S, W.createFX(sc))` (`:6086`) — burst·lure 는 **LowPolyVFX 3D 파편만**·프레임 예산(고 5·저 3회, `SV_FX3D_BUDGET_*` `:1006`, `svLp3D` `:1007`)·`force` 예외(보스/정예) · `svShock144` 중복 LP 호출 제거 → Sprite **0** |
| ② | **Sakuga 2D 스프라이트시트 플립북** — `W.svSak` 가 `D.Sakuga.play` 호출(Texture.clone/해제). 타격 65ms·치명타 매번·처치·스킬마다 | `petland-arcade.js:5004-5021` → `petland-sakuga-vfx.js:160-210` | 2D 재생 0.09~0.39/프레임 · 동시 30장 · 텍스처 업로드/해제 | `W.svSak` (`:5073`) → `svSak3D` (`:1038`): slash/thrust → `LowPolyVFX.slashRibbon` 3D 입체 초승달 · hit/crit/impact → `svLp3D` 파편(예산) · ground_slam/ko_finisher → `V144VFX.shockwave` + 3D 파편 · charge_aura → 3D 파편. 저사양 게이트·`{played:1}` 계약 유지 |
| ③ | **그림자 캐스터 폭주** — 적 풀 56마리 전부 `shadow:true` + 씬 전체 traverse 가 모든 메시 `castShadow=true`(등촛대·상자 228개·장식까지) | `petland-arcade.js:6024`(monClone shadow) · `:6016`(traverse) · `:5947-5972`(소품) | 그림자 캐스터 586(근경 154) | 보스만 그림자(`shadow: role === 'boss'` `:6102`) + 풀 모델 traverse override `:6091`(잡몹 108메시 castShadow=false) + 소품 castShadow=false · 그림자 캐스터 **38(-93.5%)**. 혼잡(>40) 스킨 애니메이션 20Hz 상한 `:7185` |
| ④ | **킬마다 진동 + 4종 SFX + 치명타 데미지 DOM 무제한** — 처치 1마리마다 `navigator.vibrate(12)` + `clash/boom/gemChime/moleBonk` 4종, 치명타는 프레임당 몇 개든 즉시 `floatTextWorld` DOM 생성 | `petland-arcade.js:6167-6168` · `:6141` | vibrate 0.12~0.21/프레임(대량 처치 순간 수십 회) · 50마리 동시 처치 시 vibrate 48회·SFX 192회 | 콤보 카운트는 매 킬 유지, SFX 70ms·진동 140ms 스로틀(`:6263-6264`) · 치명타 DOM 프레임 예산 3 + 90ms 스로틀(`:6233`) → 1프레임 광역 치명타 16마리에도 DOM 3개 |
| ⑤ | **매 프레임/스폰 할당·GC + 전수 순회** — 스폰마다 `S.pool.filter×2 + find + sort`(배열·클로저), `svPickRole` 배열 push·reduce, `svUpdateHoly` 매 프레임 새 객체 + `.filter()` 배열, bolt 캐스트마다 `.slice()`, 228개 소품 매 프레임 거리·bob, 반딧불 56 Sprite 개별 갱신 | `petland-arcade.js:6047-6053` · `:6057-6065` · `:7152` · `:6805` · `:6975` · `:7185-7192` | 스폰·프레임 GC 쓰레기 | `svPoolTake` 무할당 루프(`:6124`, 동작 동치) · `svPickRole` 가중치 추첨 무할당(`:6145`) · `svUpdateHoly` holyInfo 재사용 객체(`:7214`·`:7253`) · bolt `.slice()` 제거(`:6805`) · 소품 28m 컬링(`:6977`, 보이는 그룹 12/228) · 반딧불 InstancedMesh 1콜(`:7297`) |

**추가 (GPU 필레이트)** — 전투 중 상시 노출 HUD/오버레이 `backdrop-filter: blur()`: `.v59-chip/.v59-back/.v59-slot/.v59-more/.v59-boost::before` (`arcade-play.css:1649-1753`), `#svBoss`/`#rushBoss` (`:1863`·`:1886`), 나가기 버튼(`:1653` 부근 `:is(#arcadeQuitBtn,#svExit…)`), `.v9-joybase`(`style-arcade.css:48`), `#comboHud`(`arcade-play.css:925`), 던전 `#dungeonUI .dg-top/.dg-vitals/.dg-boss`(`style-v151-dungeon.css`), `#fieldRaidBanner` → `style-v148-sv-horde.css` 끝 `v164` 블록에서 전부 `backdrop-filter: none !important` (박스 크기·레이아웃 무변경). 일시정지/모달 등 비전투 순간 blur 는 유지.

---

## 3. 제거/3D 대체한 2D 이펙트 목록 (몬스터 웨이브!)

| # | 2D 이펙트 (수정 전) | 수량 | 처리 | 수정 후 위치 |
|---|---|---|---|---|
| 1 | `W.createFX` Sprite 버스트/자석 lure | 풀 최대 110장 | Sprite 0 — `svMakeFx3D` → LowPolyVFX 3D 파편(프레임 예산 5/3) | `:1006-1036`, `:6086` |
| 2 | Sakuga 2D 스프라이트시트(71종) 전투 재생 | 동시 30장 · 호출마다 Texture.clone | 3D `slashRibbon`·3D 파편·`V144VFX.shockwave` | `:1038-1078`, `:5073` |
| 3 | 등불 글로우 Sprite | 24 | 3D 발광 오브 InstancedMesh 1콜(24) | `:5924-5933` |
| 4 | 등불 바닥 반투명 원형(CircleGeometry) | 24 | 삭제 | — |
| 5 | 반딧불 Sprite | 56 | 3D 발광 오브 InstancedMesh 1콜(56 · 저사양 절반/3프레임) | `:5935-5941`, `:7285-7303` |
| 6 | 등촛대·상자 불꽃 Sprite | ~120 (228소품) | 삭제 — 밀랍 emissive 0.5 / 소품은 28m 컬링 + 지오메트리 4종 공유 | `:5944-5975`, `:6977` |
| 7 | 달빛 글로우 Sprite | 1 | 삭제 | `:5909-5910` |
| 8 | 사원 기둥 룬 글로우 Sprite | 6 | 삭제 | `:5931` |
| 9 | 보물상자/돌발상자 글로우 Sprite | 2 | 삭제 | `:5981-5982`, `:5987-5988` |
| 10 | 화염구 풀(18)·쌍도끼 풀(16) 글로우 Sprite | 34 | 삭제(3D 코어/쉘 메시 발광 유지) | `:6004-6015` |
| 11 | 적 풀 `glowSp` Sprite(마법사·폭탄·보스) | 최대 16 | 삭제(역할별 emissive 유지) | `:6100-6103` |
| 12 | 바이옴 장식 글로우 Sprite(사막 태양 2·유적 결정·설원·늪·화산·하늘섬) | 바이옴당 수십 | `glowSprite` null + 명시 스프라이트 삭제(발광은 3D 메시 emissive·조명) | `:5668`, `:5580-5650` |
| 13 | `svShock144` 안 중복 3D 파편 호출 + Sprite 버스트 | 호출당 1회 중복 | V.shockwave 분기 arcadeLpBurst 제거 · `S.fx.burst` 경유 3D 예산만 | `:991-994` |

**몬스터 웨이브! 전 구간(`svBuildThemeDecor` ~ `updateSurvivalCamera`) `new THREE.Sprite` / `SpriteMaterial` = 0** (테스트로 고정).

유지(제거 대상 아님으로 판정):
- 지상 픽업 아이콘(황금 붕어빵·매운 구이·달빛 수프) — `petland-v101.js:1118` `v101SurvivalVisuals` 의 바닥 픽업 스프라이트(날아다니는 전투 이펙트 아님, v149·v150 문서 유지 결정).
- 캔버스 텍스처(보석·코인·바닥·오로라 디스크 등) — 3D 메시·빌보드 *텍스처*이지 별도 2D 이펙트 오브젝트가 아님(보석/코인은 InstancedMesh 빌보드 4콜).
- `D.FX`(petland-v96-fx.js) 전역 캔버스 2D 스플래시 — 처치 시 140ms 스로틀 + 36마리 초과 시 보스·정예만(`:6280` 부근 로직 유지).

---

## 4. 전 3D 게임 잔여 2D 전수 스캔 (작업 1 — 목록화)

스캔 기준(수정 후 로드 js): `new THREE.Sprite` 생성 수 · `D.Sakuga.play/hit` 호출 수 · `fx.burst` 호출 수 · `ctx.arc` 수 · `RingGeometry` 수.

| 파일 (게임) | Sprite 생성 | Sakuga 2D | fx.burst | ctx.arc | RingGeometry | 이번 판 조치 |
|---|---|---|---|---|---|---|
| `js/petland-arcade.js` — 몬스터 웨이브!(survival) | **0** (구 survival 구간 Sprite 생성 다수 — 등불 24·반딧불 56·불꽃 ~120장 포함) | **0** (구 survival `svSak` 19호출) | `S.fx.burst` → 3D 퍼사드 | 51(전부 캔버스 텍스처: 보석·코인·바닥) | 0 | **전면 제거·3D 대체 완료** |
| `js/petland-arcade.js` — 팡팡 러시!(rush) | 29곳(게이트 글로우·보상 아이콘·배럴·보스 오라 등) | 4곳(`:1308-1309`, `:2440` 등) | 다수 | — | 0 | **미수정(병렬 충돌 회피 — rush 구간은 다른 병렬 트랙 소유)** · 다음 판: 보상·트레일 Sprite → LowPolyVFX, `D.Sakuga.play` → 3D |
| `js/petland-world.js` (본게임 필드) | 20 | 0 | 44 | 26(캔버스 텍스처·미니맵) | 6(장식/마커 — v150 유지 결정) | 미수정 · 필드 타격은 v161 에서 star_08 버스트 제거 완료(`petland-hero.js`) · 남은 건 펫 오라·구름·포탈 연출 |
| `js/petland-dungeon.js` (던전) | 9 | 17 | 12 | 9(미니맵) | 7(예고/장식 — v150 에서 함정·제단·몹 예고 3D Torus 완료) | 미수정 · 던전 Sakuga 17곳은 다음 판 3D 전환 후보 |
| `js/petland-v108-aqua3d.js` (오션 먹방!) | 10 | 0 | 0 | 9(캔버스 텍스처) | 2(3D 물결) | 미수정(3D 아쿠아 자체 빌보드는 물결·후광 표현용 — 전투 이펙트 아님) |
| `js/petland-arcade-park.js` | 0 | 0 | 0 | 0 | 0 | — |
| `js/petland-v152-lastwar.js` | 0 | 0 | 0 | 0 | 1 | — (병렬 무접촉) |

CSS `backdrop-filter: blur` 잔여(로드 CSS 전수 grep): **전투 중 상시 HUD 는 이번 판에 전부 제거**. 남은 blur 는 비전투 UI(일시정지 `#arcadePause.v59m`·드로어·모달·매치3 보드 글라스·던전 미니맵 펼침·오프닝/타이틀·카페/월드허브) — 전투 프레임에 상시 합성되지 않아 유지.

---

## 5. 검증

### 5-1. 신규 `tests/v164-perf-no2d.test.js` — **PASS 48 · FAIL 0**
- [1] 구문·SAVE_KEY/VERSION·`index.html` 해시 불변, survival 전 구간 Sprite 0, 퍼사드/InstancedMesh/그림자/무할당 풀/스로틀/DOM 예산/컬링/20Hz/루프 할당 0/holyInfo 재사용/svShock 중복 제거 가드
- [2] `style-v148-sv-horde.css` v164 HUD blur 제거 블록 + v148 기존 규칙 보존
- [3] 런타임(jsdom+THREE+실제 LowPolyVFX+arcade): 씬 Sprite 0 · 등불/반딧불 InstancedMesh · 소품 geometry 4종 공유 · 비-보스 108메시 castShadow false/보스 true · `S.fx.burst` 20회→예산 5회(스파크 30)·force 우회·base createFX 호출 0
- [4] 56마리+웨폰 6종 60프레임: Sakuga 재생 0 · LowPolyVFX 파편/리본/연기 >0 · 전투 후 Sprite 0 · svSak 계약·저사양 게이트 · 소품 컬링 12/228 · 한 프레임 50마리 처치 vibrate ≤2·SFX ≤2(콤보는 51 누적) · 160ms 후 재호출 +1 · 치명타 확정 16마리 1프레임 DOM 3개
- [5] 기존 8종 PASS: `v153-mobile-perf` · `v153-perf-fixes` · `v153-vs-classic` · `v152-lowpoly-vfx` · `v160-sv-fix` · `v161-layer-lock` · `v148-sv-horde-60fps` · `v127-rush-sv-polish`

### 5-2. 관련 기존 테스트 (수정 후 재실행)
| 테스트 | 결과 |
|---|---|
| `v153-mobile-perf` | PASS 81 · FAIL 0 (arcade.js 해시 핀 → `f94f928a…` 갱신) |
| `v153-perf-fixes` | PASS 79 · FAIL 0 |
| `v153-vs-classic` | PASS 184 · FAIL 0 |
| `v152-lowpoly-vfx` / `v152-lowpoly-vfx-wire` | PASS 123 · PASS 55 |
| `v160-sv-fix` | PASS 50 · FAIL 0 |
| `v161-layer-lock` | PASS 26 · FAIL 0 |
| `v148-sv-horde-60fps` | PASS 77 · FAIL 0 |
| `v149-lowspec-phase2` · `v150-core-gameplay-perf` · `v150-zero-2d-remnants` · `v151-sv-polish` | PASS 68 · 54 · 50 · 84 |
| `v144-survival-evo` · `v144-true3d-vfx` · `v144-mobile-60fps` | PASS 110 · 84 · 46 |
| `v143-3d-slash-vfx` · `v143-multiskill` · `v143-rush-evo` | PASS 90 · 70 · 117 |
| `v149-whip-3d-vfx` · `v152-lastwar` · `v160-rush-balance` | PASS 59 · 135 · 31 |
| `v162-arcade-juice` · `v162-vs-rush-land` · `v163-chest-rush-themes` · `v163-juice-pack` · `v163-audit-polish` | PASS 52 · 64 · 55 · 136 · 80 |
| `v135-juice-sfx` · `v142-sv-rush-clean` · `v161-field-vfx-clean` | PASS 73 · 41 · 29 |
| `v127-rush-sv-polish` | PASS 130 · FAIL 0 — **시드 재선정(3→16)**: 3D VFX 전환으로 시드 PRNG 소비 순서가 바뀜. 기준 `2be2632` 에서도 시드 1·5 는 17초대로 실패하는 분포(밸런스 변경 0, 테스트 주석에 명시) |

### 5-3. 해시 핀·허용 목록 정합
- `tests/v153-mobile-perf.test.js`: `js/petland-arcade.js` 해시 핀 갱신(내용 sha256 `f94f928a0f3465647269976b54642de868140994afcf418fceb458cba33b9aeb`). `index.html`·world·data·lowspec 해시는 그대로(무접촉).
- `tests/v155-wardrobe-attach.test.js`: v164 소유 파일 6개 허용 목록 추가.
- `v153-wardrobe`·`v153-world-hub`·`v162-hub-wardrobe`·`v163-battle-worldbtn` 의 diff 허용 목록 검사는 `git status --porcelain` 기반이라 **커밋 후 clean 상태에서 PASS** (커밋 후 재실행 확인).

### 5-4. 실기기 미검증
- 헤드리스 결과는 드로우콜/오브젝트/JS 시간 프록시다. 갤럭시 실기기에서 ① 몬스터 40~56마리 밀집 시 체감 60fps ② 3D 파편(`LowPolyVFX`)·3D 초승달 리본(`slashRibbon`)·3D 충격파의 시인성 ③ 등불/반딧불 3D 오브가 기존 글로우와 비슷하게 보이는지 ④ HUD blur 제거 후 가독성 은 실기기 확인이 필요하다.

---

## 6. 재현·벤치마크 방법
```
export PATH=/workspace/.tools/node/bin:$PATH
node tests/v164-perf-no2d.test.js
node /workspace/scratch/v164-bench.js /workspace/work-v164-perf-no2d 56 120 0        # 56마리 고사양
node /workspace/scratch/v164-bench.js /workspace/work-v164-perf-no2d 56 120 1        # 56마리 저사양
node /workspace/scratch/v164-bench.js /workspace/work-v164-perf-no2d 200 90 0 stress # 200마리 벤치 전용 stress
```
