# V153 병렬 6 — 모바일 GPU 병목 Top 5 실전 패치 (Node 검증 · Chromium 생략)

- **기준**: `/workspace/work-v151-deploy` @ `fd3d13ee` (= 원격 `main` `52e709e4`, `?v=151`) → 워크트리 `/workspace/work-v153-perf-fixes`, 브랜치 `dev/pickle-v153-perf-fixes`
- **참고**: `docs/V153-MOBILE-OPTIMIZATION.md` (v153 병렬 4 · `9352133`) §3 전수 스캔 실측 · §4 병목 Top 5
- **원칙**: `main` 푸시 금지 · `SAVE_KEY`/`SAVE_VERSION` 불변 · `petland-lowspec.js`/`petland-world.js`/`petland-data.js`/`petland-v96-core.js` 무접촉 · 최소·안전 패치
- **산출물**
  - `js/petland-v153-perf-fixes.js` — 신규 독립 런타임 `window.CPL.PERF_FIXES`(`window.CPLPerfFixes` 별칭) · 기존 `MobilePerf`(`js/petland-v153-mobile-perf.js` · `9352133` 동일 블롭) 와 연동
  - `js/petland-v108-aqua3d.js` — 병목 ① 최소 패치 (렌더러 옵션·DPR·그림자 타입·그림자 맵 크기)
  - `js/petland-arcade.js` — 병목 ② anisotropy 8 하드코딩 2곳 · 병목 ③ 매 프레임 `shadowMap.autoUpdate = true` 2곳
  - `index.html` — `petland-v153-mobile-perf.js` → `petland-v153-perf-fixes.js` → `petland-arcade.js` 순 2줄 로드(`?v=151`)
  - `tests/v153-perf-fixes.test.js` — Node 전용 (Chromium 0 · 결정적) · 패치 정확성 · 회귀 0 · aqua3d readback 0 · 기존 테스트 실행
  - `docs/V153-PERF-FIXES.md` — 이 문서 (수정 전/후 비교표)

---

## 1. 병목 Top 5 수정 전/후 비교표

> 기준: `docs/V153-MOBILE-OPTIMIZATION.md` §4. "전"은 `fd3d13ee` 실측, "후"는 이 브랜치 실측.

| # | 병목 (V153-MOBILE-OPTIMIZATION §4) | 수정 전 (`fd3d13ee`) | 수정 후 (이 브랜치) | 판정 |
|---|---|---|---|---|
| ① | **아쿠아3D 렌더러 옵션** — `preserveDrawingBuffer: true` · 무조건 `antialias: true` · 모바일 분기 없는 `PCFSoftShadowMap` · 그림자 맵 `1024` · DPR 캡 없음(2.25) | `aqua3d.js:989` `{ antialias: true, preserveDrawingBuffer: true }` · `:996` `PCFSoftShadowMap` · `:1015-1016` `mapSize.set(1024,1024)` · `:994` `Math.min(W.dprCap\|\|2, dpr, 1700/max)` | `aqua3d.js:991-995` `preserveDrawingBuffer: false`(readback 0곳 검증) · 모바일 `antialias: false`(MSAA 백버퍼 0) · `:1003` 모바일 `THREE.PCFShadowMap` · `:1023` 모바일 `512` / 데스크톱 `1024` · `:1000`·`:1353` DPR 모바일 상한 **1.75** / 데스크톱 2 | **수정 완료** |
| ② | **셰이더·텍스처 선컴파일 0건** — 첫 등장 히치 | 번들 76개 스크립트에 `renderer.compile(` · `initTexture(` 0건 | 이 브랜치에서는 **미적용**(같은 병렬 4의 `MobilePerf.warmup(renderer, scene, camera)` 로딩 1회 호출로 연동 준비 — `window.MobilePerf` 로드 완료, `setup` 호출 지점은 v154 통합 시 `W.loadAll().then(...)` 1곳) | **연동 준비** (수정 보류) |
| ③ | **그림자 `autoUpdate = true` 매 프레임 재설정** — `arcade.js:7093`(rush)·`:7094`(survival) | 매 프레임 `rr.shadowMap.autoUpdate = true` (2곳) · 모바일 mid는 lowspec 래퍼 순서에만 의존 | `arcade.js:7118-7119` `arArcadeShadow(rr, W.quality)` 로 교체 → 모바일/low·ultra: `autoUpdate = false` + 1회성 `needsUpdate = true`(250ms/4Hz 스로틀, `MobilePerf.requestShadowUpdate` 위임) + `PCFShadowMap` · 데스크톱 mid/high: 기존대로 `autoUpdate = true` | **수정 완료** |
| ④ | **WebGL 컨텍스트 7개** — 모바일 컨텍스트 한도·VRAM | world·초상화(`_pr`)·hero·life·aqua3d·v110·v95 = 7개 | 이 브랜치 범위 밖(무접촉 파일 `life.js`·`v95.js`·`world.js` 미수정). 썸네일 렌더러 통합/2D 대체는 v154 별건 | **미수정 (범위 밖)** |
| ⑤ | **에셋 무게 · `anisotropy = 8` 하드코딩** | `arcade.js:1890`(rushRewardTex) · `:1921`(rushBombTex) `t.anisotropy = 8` · `kk-pack.js` 4.55MB · 대형 PNG/GLB | `arcade.js:1915`·`:1946` `arAnisoCap()` = `Math.min(4, maxAniso)` (`maxAniso = getMaxAnisotropy?.() \|\| 4`) · 에셋 분할·다운스케일은 미수정(별건) | **anisotropy 수정 완료** / 에셋 무게는 보류 |

### 실측 감소량 (계산 근거)

- **아쿠아3D 백버퍼 픽셀**: 모바일 390×844 · DPR 2.25 → 1.75 → 878×1899(1.67M) → 683×1477(1.01M) = **약 39% 감소**. 모바일 MSAA(`antialias: true`) 백버퍼 추가 할당 제거.
- **아쿠아3D 그림자 패스**: 그림자 맵 1024² → 512² = **픽셀 4분의 1 (75% 감소)** + 모바일 `PCFSoftShadowMap`(9탭급 PCF) → `PCFShadowMap`(기본 PCF) 프래그먼트 비용 절감.
- **아케이드 그림자(모바일·low·ultra)**: 매 프레임 shadow pass(60Hz) → 최대 4Hz = **최대 15분의 1**. `needsUpdate=true` 는 250ms 간격 1회성만.
- **아케이드 아이콘 텍스처 anisotropy**: 8 → 4 (모바일 GPU 지원 상한이 2면 2) — 기울어진 게이트/바닥 샘플 수 절반.
- **아쿠아3D `preserveDrawingBuffer`**: `true` → `false` — MDN/Khronos "일부 하드웨어에서 상당한 성능 영향, 제시 후 버퍼 유지로 최적화 차단" 해소. 아쿠아 캔버스(`.v108-aq3d` / `A3.canvas`) readback(`toDataURL`·`toBlob`·`readPixels`·`getImageData`·`drawImage`) **0곳** 실측(테스트로 고정).

---

## 2. 실제 수정 파일:줄 (전 → 후)

### ① `js/petland-v108-aqua3d.js`

| 위치(후) | 내용 |
|---|---|
| `:983-984` | `_perfFixes()` · `_aquaIsMobile()` 헬퍼 (`window.CPL.PERF_FIXES` 위임, 없으면 `W.isMobile` 폴백) |
| `:991-995` | `_aqOpts = pf.aquaRendererOptions(_isMob)` → `new THREE.WebGLRenderer({ canvas, antialias: _aqOpts.antialias, alpha, powerPreference, preserveDrawingBuffer: _aqOpts.preserveDrawingBuffer })` — **`preserveDrawingBuffer: false` 고정** · 모바일 `antialias: false` |
| `:999-1000` | `dpr = pf.dprCap(_dprBase, _isMob)` → `Math.min(dpr, isMobile ? 1.75 : 2)` |
| `:1003` | `renderer.shadowMap.type = pf.aquaShadowType(THREE, _isMob)` → 모바일 `THREE.PCFShadowMap` / 데스크톱 `THREE.PCFSoftShadowMap` |
| `:1023` | `sun.shadow.mapSize.set(_sms, _sms)` → 모바일 `512` / 데스크톱 `1024` |
| `:1352-1353` | `frame()` 리사이즈 DPR도 같은 `dprCap` (모바일 1.75 상한이 프레임 중 풀리지 않음) |

### ②③ `js/petland-arcade.js`

| 위치(후) | 내용 |
|---|---|
| `:48-71` | `_pfFixes()` · `arAnisoCap()` · `arArcadeShadow(rr, quality)` 헬퍼 (모듈 없으면 250ms 폴백) |
| `:1915` | `rushRewardTex` — `t.anisotropy = 8` → `arAnisoCap()` = `Math.min(4, maxAniso)` |
| `:1946` | `rushBombTex` — `t.anisotropy = 8` → `arAnisoCap()` |
| `:7118` | `updateArcade` rush — `rr.shadowMap.autoUpdate = true` → `arArcadeShadow(rr, W.quality)` |
| `:7119` | `updateArcade` survival — `rr.shadowMap.autoUpdate = true` → `arArcadeShadow(rr, W.quality)` |

### ④ `js/petland-v153-perf-fixes.js` (신규 · `window.CPL.PERF_FIXES` / `window.CPLPerfFixes`)

| API | 동작 |
|---|---|
| `TUNE` | `MOBILE_DPR_CAP 1.75` · `DESKTOP_DPR_CAP 2` · `MOBILE_SHADOW_SIZE 512` · `DESKTOP_SHADOW_SIZE 1024` · `ANISO_CAP 4` · `SHADOW_MIN_INTERVAL_MS 250` |
| `isMobileDevice(W)` | `W.isMobile` 우선 → `CPL_LOWSPEC._internals.isMobileDevice()` → UA/`pointer: coarse` |
| `dprCap(dpr, isMobile)` | `Math.min(dpr, isMobile ? 1.75 : 2)` |
| `aquaRendererOptions(isMobile)` | `{ antialias: !isMobile, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }` |
| `aquaShadowType(THREE, isMobile)` | 모바일 `PCFShadowMap(1)` / 데스크톱 `PCFSoftShadowMap(2)` |
| `shadowMapSize(isMobile)` | `512` / `1024` |
| `anisotropyCap(renderer)` | `Math.min(4, maxAniso)` · `maxAniso = capabilities.getMaxAnisotropy?.() \|\| 4` |
| `applyArcadeShadow(rr, quality, opts?)` | 모바일/low·ultra → `autoUpdate=false` + 정책 1회 적용(`MobilePerf.applyShadowPolicy` 위임 또는 인라인 PCF) + `requestShadowUpdate` 4Hz · 데스크톱 mid/high → `autoUpdate=true` (타입 원복) |
| `requestShadowUpdate(rr, t?)` | `MobilePerf.requestShadowUpdate` 위임, 없으면 자체 250ms 스로틀 `needsUpdate = true` |
| `resetShadowState()` | 테스트용 상태 초기화 |

- **`MobilePerf` 연동**: `window.MobilePerf` 가 있으면 `applyShadowPolicy` 는 **정책이 바뀔 때 1회만** 호출(같은 함수가 호출마다 `needsUpdate=true` 를 세팅하므로 매 프레임 호출 금지), 이후 프레임은 `requestShadowUpdate` 로 4Hz 스로틀 위임. 데스크톱 복귀 시 `applyShadowPolicy(rr, tier, { mobile: false })` 로 `autoUpdate=true` + 원래 shadow type 복원.

### ⑤ `index.html` (2줄 삽입)

```html
<script src="js/petland-v153-mobile-perf.js?v=151"></script>
<script src="js/petland-v153-perf-fixes.js?v=151"></script>
<script src="js/petland-arcade.js?v=151"></script>
```

- 기존 마지막 스크립트 순서(`petland-cafe-3d.js` → `petland-v152-dungeon-entrance.js`)는 그대로 — `v152-village-safezone-bgm` 테스트의 로드 순서 단언과 충돌 0.
- `js/petland-v153-mobile-perf.js` · `docs/V153-MOBILE-OPTIMIZATION.md` 는 `9352133` 과 **동일 블롭**(sha256 `93e0fdbae3bbb78a07ae584df1eaf40f83ec67d7ed8ca85046e7e638ca374815`) 복사 → 병렬 4 브랜치와 병합 시 충돌 0.
- 병합 시 참고: 병렬 4의 `tests/v153-mobile-perf.test.js` 는 `index.html`·`petland-arcade.js` 해시를 "무접촉 기준"으로 단언하므로, 두 브랜치 병합 후 그 해시 2개는 이번 의도된 패치 기준으로 갱신이 필요하다(그 외 단언은 그대로 유효).

---

## 3. 검증

```
$ node tests/v153-perf-fixes.test.js
  v153 PERF FIXES TEST — PASS ... · FAIL 0
```

- Node 전용(Chromium 0) · `vm` + `lib/three.min.js`(r149) · 결정적.
- 커버: `node --check` 3파일 · index.html 로드 순서 · `SAVE_KEY`/`SAVE_VERSION` 불변 · 모듈 API·이중 로드 가드·예외 0 · aqua3d 옵션/DPR/그림자(512·1024·PCF/PCFSoft) · readback 0 정적 스캔 · anisotropy 캡 16→4·2→2·0→4 · 아케이드 그림자 인라인(모바일 4Hz·데스크톱 유지·타입 원복) · `MobilePerf` 연동(정책 1회·위임 4Hz·복귀) · 기존 테스트 12종 실행 PASS · 문서 표 존재.
- 전체 기존 테스트 66종도 이 브랜치에서 실행해 전부 PASS(`v141-aqua-deep-sim` 은 약 60초 소요 후 74 PASS).
