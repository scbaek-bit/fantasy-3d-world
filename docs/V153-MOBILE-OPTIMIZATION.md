# V153 모바일 최적화 — Three.js r149 GPU·셰이더·메모리 (병렬 4)

- **기준**: `/workspace/work-v151-deploy` @ `fd3d13ee` (= 원격 `main` `52e709e4`, `?v=151`) → 워크트리 `/workspace/work-v153-mobile-perf`, 브랜치 `dev/pickle-v153-mobile-perf`
- **원칙**: 기존 `petland-world.js` · `petland-arcade.js` · `index.html` **무접촉** · `SAVE_KEY`/`SAVE_VERSION` 불변 → 신규 독립 모듈 1개 + Node 검증 + 이 문서만 추가
- **사용자 요청(`#67475`)**: "최적화도 중요해 대부분 폰에서 부드럽게 사용 가능하게 우리꺼 이거 많이 부족해 해외문서 사례 기술 메뉴얼등 다 찾아보고 최적화 시켜줘"
- **산출물**
  - `js/petland-v153-mobile-perf.js` — `window.MobilePerf` (6대 기법, 전 함수 예외 0)
  - `tests/v153-mobile-perf.test.js` — Node 전용, **PASS 81 · FAIL 0** (`node tests/v153-mobile-perf.test.js`)
  - `docs/V153-MOBILE-OPTIMIZATION.md` — 이 문서 (공식 근거 + 전수 스캔 실측 + 병목 Top 5)

---

## 1. 근거 — 공식 문서·해외 사례 (직접 확인)

| 출처 | 확인한 내용 | 이 모듈에 반영된 곳 |
|---|---|---|
| three.js **r149** `WebGLRenderer` 공식 문서 (`raw.githubusercontent.com/mrdoob/three.js/r149/docs/api/en/renderers/WebGLRenderer.html`) | `info` = memory(geometries/textures) · render(calls·triangles·points·lines·frame) · programs. 여러 패스면 `info.autoReset=false` + `info.reset()`. `compile(scene, camera)` = 첫 렌더 전 셰이더 선컴파일(이 r149 문서에는 **compileAsync 없음**). `initTexture(texture)` = 첫 렌더의 업로드 지연 제거. `shadowMap.autoUpdate` 기본 `true`, `false` 로 두고 `needsUpdate=true` + render 로 1회 갱신. `shadowMap.type` = Basic / PCF(기본) / PCFSoft / VSM. `dispose()` = GPU 자원 해제. | `sample/report`, `snapshot/diff`, `warmup`, `applyShadowPolicy/requestShadowUpdate`, `disposeTree` |
| 로컬 `lib/three.min.js` 실측 | `REVISION = "149"` · 문자열 `compileAsync` **0회** · `initTexture` **1회** · `PCFShadowMap = 1`, `PCFSoftShadowMap = 2` · `info`/`shadowMap` 존재 | r149 에서는 `renderer.compile(scene, camera)` 만 호출(테스트로 `\.compileAsync\s*\(` 0 단언) |
| **glitchless.gg** "Three.js performance optimization: find what's slow and fix it" (2026-10-27, 2026-12-08 갱신) | ① `renderer.info` + 프레임 시간을 **평균 FPS 가 아니라 typical / p95 / worst** 로 기록. ② `scene.remove()` 는 GPU 자원을 안 풀어줌 → 제거 시 geometry·material·texture `dispose()`(공유 자원은 건너뛰기), `memory.geometries/textures` 가 같은 수로 돌아와야 함. ③ 첫 등장 히치는 `programs` 증가로 보임 → 로딩 중 `compile`/`compileAsync` + `initTexture`. **조명 개수를 플레이 중 바꾸지 말 것 — `light.visible` 이나 `castShadow` 토글도 변경으로 쳐서 전 재질 셰이더를 재컴파일, `intensity = 0` 을 쓸 것.** ④ 그림자: 그림자 캐스팅 광원 1개, mapSize 1024/2048, 정적 씬은 `autoUpdate=false` + `needsUpdate=true`. ⑤ 폰은 `devicePixelRatio` 3 → 9배 픽셀: pixel ratio 캡. ⑥ 루프 안 `new THREE.Vector3()` 등 할당 = GC 히치. | `sample/report`(p95·max), `snapshot/diff`, `warmup`, `setLightEnabled`, `applyShadowPolicy`, "프레임 내 할당" 스캔 |
| MDN **WebGL best practices** | VRAM 예산 보수적으로, `webglcontextlost` 처리, 품질 단계 제공. GPU 압축 텍스처(모바일 대역폭). `getError`/`getShaderParameter` 등 동기 블로킹 호출 회피. 백버퍼를 작게 그려 업스케일. | 문서·스캔 기준, DPR/컨텍스트 발견 항목 |
| MDN `HTMLCanvasElement.getContext` · Khronos WebGL 스펙 · WebGL Insights 팁 | `preserveDrawingBuffer: true` 는 "일부 하드웨어에서 상당한 성능 영향", "제시 후에도 버퍼 유지 → 일부 최적화가 막힘". 스크린샷은 같은 태스크 안 `toBlob` 으로. `antialias` 기본 true = 멀티샘플 백버퍼 할당 → 필요 없으면 끄기. | 아쿠아3D 렌더러 옵션 발견(§4-①) |

---

## 2. `window.MobilePerf` — 6대 기법과 사용법

로드: 이 모듈은 아직 `index.html` 에 넣지 않았다(무접촉 원칙). 배포 통합 시 `<script src="js/petland-world.js?v=…">` 뒤, `petland-arcade.js` 앞에 한 줄 추가하면 된다(§5).

### ① `renderer.info` 실시간 계측 + 최근 120프레임 `p95` (`sample` / `report`)

```js
// 매 렌더 직후 1줄 (할당 최소 · 예외 0)
MobilePerf.sample(W.renderer);
// 주기적으로(예: 5초) 기록
const r = MobilePerf.report();
// r = { frames, avgMs, p95Ms, maxMs, minMs, lastMs,
//       calls, triangles, points, lines, geometries, textures, programs, total }
```

- 링버퍼 상한 120프레임(`TUNE.windowFrames`), 3초 초과 간격(탭 복귀·일시정지)은 표본에서 제외(`TUNE.gapResetMs = 3000`).
- `p95` 는 정렬 후 `ceil(0.95 × n) − 1` 인덱스 — **최근 값이 아니라 95백분위**, 평균 FPS 로 히치를 숨기지 않는다.
- `renderer.info.programs`(배열 길이) 를 함께 읽어 **셰이더 컴파일 급증**을 추적.
- 독립 인스턴스: `const mon = MobilePerf.createMonitor({ windowFrames: 120 })` → `mon.sample(renderer, t?) · mon.report() · mon.reset()`.

### ② 누수 감지 (`snapshot` / `diff`)

```js
const before = MobilePerf.snapshot(W.renderer);   // { geometries, textures, programs, calls, triangles }
// … 씬 전환 …
const d = MobilePerf.diff(before, MobilePerf.snapshot(W.renderer));
// d = { geometries:+3, textures:+2, programs:0, leak:true, grew:true }
```

`geometries` · `textures` · `programs` 중 하나라도 +1 이상 늘면 `leak: true`. 씬 전환 전후로 같은 수로 돌아오는지 확인한다(glitchless.gg 의 "check the fix" 절차).

### ③ 로딩 시 셰이더·텍스처 선컴파일 (`warmup(renderer, scene, camera, opts?)`)

```js
const res = MobilePerf.warmup(W.renderer, W.field.scene, W.field.cam);
// res = { ok, skipped, compiled, textures, texTotal, ms, errors, reason }
```

- r149 에는 `compileAsync` 가 없으므로 **`renderer.compile(scene, camera)`** 만 호출한다(소스 단언: `.compileAsync(` 0회).
- `scene.traverse` 로 재질(배열 포함)·`SpriteMaterial`·`ShaderMaterial.uniforms` 까지 훑어 **고유 텍스처만** `renderer.initTexture(tex)` 로 선업로드(중복 제거, `map`/`normalMap`/`emissiveMap`/`roughnessMap`/`metalnessMap`/임의의 `isTexture` 속성 전부).
- **이미 컴파일된 씬은 스킵**(scene→camera WeakMap 기억). 다른 카메라면 다시 실행. `{ force: true }` 로 강제.
- 컴파일이 실패해 아무것도 못 했으면 기억하지 않아 재시도 가능. 어떤 경우에도 예외를 던지지 않음(`errors` 카운트).

### ④ 정적 그림자 정책 (`applyShadowPolicy(renderer, tier, opts?)` / `requestShadowUpdate(renderer, t?)`)

```js
MobilePerf.applyShadowPolicy(W.renderer, 'low');          // 또는 'mid' / 모바일이면 자동
// low·ultra·mid 또는 모바일(UA 자동 감지, opts.mobile 로 명시):
//   shadowMap.autoUpdate = false · shadowMap.type = THREE.PCFShadowMap(1) 강제
//   needsUpdate = true (첫 프레임 1회) · 간격 250ms(최대 4Hz)
// high + 데스크톱: autoUpdate = true 유지 · 원래 shadow type 복원

// 매 프레임(또는 그림자 움직임이 필요할 때): 250ms 스로틀 통과 시에만 true
if (MobilePerf.requestShadowUpdate(W.renderer)) { /* needsUpdate 가 true 로 세팅됨 */ }
```

- `PCFSoftShadowMap` 은 모바일 프래그먼트 비용이 커서 스로틀 대상에서는 `PCFShadowMap` 으로 내린다(three.js 문서: type 4종).
- 250ms 미만 요청은 `skipped` 로 버린다 → 초당 최대 4회 갱신.

### ⑤ 조명 `visible` 토글 금지 — `setLightEnabled(light, on, baseIntensity?)`

```js
MobilePerf.setLightEnabled(W.arena.sun, false);   // intensity = 0, visible 은 건드리지 않음
MobilePerf.setLightEnabled(W.arena.sun, true);    // 원래 intensity 복원 (또는 baseIntensity)
```

- three.js 는 조명 수(가시 조명 수)가 바뀌면 **그 씬의 모든 lit 재질 셰이더를 재컴파일**한다(glitchless.gg). 모듈 소스에는 `.visible =` 대입이 **0건**(테스트 단언).
- 첫 호출 시 현재 `intensity`(>0)를 base 로 기억, `baseIntensity` 인자를 주면 그 값으로 고정. 초기 intensity 가 0인 조명은 기본 1.

### ⑥ 안전한 재귀 `disposeTree(obj, opts?)`

```js
const freed = MobilePerf.disposeTree(sceneOrGroup, { skipShared: true });
// freed = { nodes, geometries, materials, textures, skipped, errors }
```

- `geometry.dispose()` + 재질(배열 포함) `dispose()` + 재질의 모든 `isTexture` 속성(`map`/`normalMap`/`emissiveMap`/`roughnessMap`/`metalnessMap`/`alphaMap`/`aoMap`/`bumpMap`/… 및 `uniforms[*].value`) `dispose()` — 같은 자원은 한 번만.
- `skipShared: true` 면 공유 자원 보존: `MobilePerf.markShared(res)` 로 등록했거나 `res.userData.mpShared === true` / `userData.shared === true` 인 것.
- **Sprite 의 내부 geometry 는 해제하지 않는다** — three.js 가 모든 Sprite 가 공유하는 단일 `BufferGeometry` 를 쓰기 때문(해제하면 다른 스프라이트가 깨짐).
- `dispose()` 가 throw 하는 노드가 있어도 계속 진행하고 `errors` 에 기록.

---

## 3. 저장소 전수 실측 스캔 (추정 금지 · 파일:줄 그대로)

**방법**: `index.html` 의 `<script src="js/…">` 를 그대로 읽어 **로드되는 스크립트 76개**만 대상으로 함(`js/game.js` 등 미로드 파일 제외). Node 스크립트로 줄 단위 정규식 스캔, 결과는 아래 위치 그대로.

| 항목 | 실측 | 비고 |
|---|---|---|
| 로드되는 JS 스크립트 | **76개** | `index.html` 기준 |
| `new THREE.WebGLRenderer(` | **7곳** | world:37(본 렌더러) · world:482(초상화 192²) · hero:2328 · life:19(128²) · aqua3d:989 · v110:61 · v95:291(96²) |
| `shadowMap` 언급 | 16줄 | world:76,107-108 · lowspec:280,569-574,669-670 · arcade:7093-7094 · aqua3d:996 |
| `castShadow = true` | **72회**(87줄) | world 46 · arcade 10 · hero 6 · wild-v93 4 · aqua3d 2 |
| 조명 선언 `new THREE.*Light(` | **45회** (변수 16종) | `sun·hemi·rim·dir·rfill·svHemi·svFill·svAmb·pl·p1·p2·amb·dl·fl·bossLight·light` |
| **조명 `light.visible =` 토글** | **0건** | 오탐 2건은 조명이 아님: `petland-hero.js:1628` `pl.visible=false`(소품 메시) · `petland-arcade.js:2966` `lay.rim.visible=…`(메시 레이어) |
| `.intensity =` (정상 패턴) | 39회 | 예: aqua3d:1433 `A3.sun.intensity = …`(매 프레임 intensity 만 변경 — 모범 사례) |
| `renderer.compile` / `initTexture` / `compileAsync` | **0건** | 번들 전체에 선컴파일·선업로드 호출 없음 |
| `dispose(` 호출 | **195회**(134줄 · 17개 파일) | arcade 31줄 · aqua3d 25 · world 13 · hero 13 · … |
| `.needsUpdate = true` | **187회**(150줄) | 대부분 인스턴스 행렬·동적 BufferAttribute(정상) |
| `.traverse(` | 95회 | 대부분 로드·설정 시점 |
| `preserveDrawingBuffer: true` | **1곳** | `js/petland-v108-aqua3d.js:989` |
| `shadowMap.autoUpdate = true` (런타임) | **2곳** | `js/petland-arcade.js:7093`(rush) · `:7094`(survival) — 매 프레임 |
| 그림자 `mapSize.set(1024,1024)` 하드코딩 | 3곳 | arcade:2303(rush) · arcade:5578(survival) · aqua3d:1016 |
| `PCFSoftShadowMap` 강제 | 1곳 | aqua3d:996 (모바일 분기 없음) |
| `anisotropy = 8` 하드코딩 | 2곳 | arcade:1890 · arcade:1921 (`= 4` 다수, world:416 은 `getMaxAnisotropy` 로 4 캡) |
| rAF/루프 함수 본문 안 `new THREE.*` 후보 | 38줄 | 전부 `js/petland-v108-aqua3d.js:1427,1617-1755` — **대부분 이벤트 시점**(스킨 교체·알 부화 등), 매 프레임 hot path 확정 아님(정직하게 표기) |
| 대형 에셋 | `assets/kk-pack.js` **4.55MB**(base64 GLB 묶음, `index.html:751` 동기 로드) · `octopus_hd.glb` 1.90MB · `heroes/knight.glb` 1.64MB 외 7종 1.4–1.6MB · `dungeon-floor-stone.png` 1.29MB(`petland-dungeon.js:212`, 크기 캡 없이 TextureLoader 직행) · `ui/world-map-bg.jpg` 0.97MB · `assets/` 합계 151MB | |
| `renderer.info` 소비 | 있음 | `petland-perf-hud.js:101,267` (기존 진단 HUD). p95·누수 diff·warmup·정책 API 는 없었음 → 이 모듈이 보완 |

---

## 4. 실제 병목 Top 5 (근거 → 영향 → 권고)

> 무접촉 원칙 때문에 **이번 커밋은 모듈·테스트·문서만** 추가했다. 아래 수정은 v154 통합 시 적용 권고.

### ① 아쿠아3D 렌더러 옵션 — `preserveDrawingBuffer: true` + 무조건 `antialias` + 매 프레임 PCFSoft 그림자
- **근거**: `js/petland-v108-aqua3d.js:989` `new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true })` · `:996` `renderer.shadowMap.type = THREE.PCFSoftShadowMap` (모바일 분기 없음) · `:1015-1016` `sun.castShadow = true; mapSize.set(1024,1024)` · 이 렌더러는 저스펙 래퍼(`W.renderer` 래핑, lowspec.js:863) **밖의 독립 렌더러**라 그림자 스로틀·DPR DRS 를 못 받음(autoUpdate 기본 true → 매 프레임 shadow pass).
- **확인**: 아쿠아 캔버스(`cv`)를 `toDataURL`/`toBlob` 으로 읽는 코드는 로드된 번들에 **0곳** → `preserveDrawingBuffer: true` 의 이득이 없다. 같은 저장소의 `petland-v95.js:291` 은 `preserveDrawingBuffer: false` 로 만든 렌더러를 `:308` 에서 `render` 직후 같은 태스크에서 `toDataURL` 로 읽어 썸네일을 만들고 있다(같은 목적이면 이 방식으로 충분). MDN/Khronos: 이 옵션은 "일부 하드웨어에서 상당한 성능 영향", "제시 후 버퍼 유지 → 일부 최적화 차단". `antialias: true` 는 MSAA 백버퍼 추가 할당.
- **권고**: `preserveDrawingBuffer: false`(스크린샷이 필요하면 그리는 같은 태스크에서 `toBlob`), 모바일이면 `antialias: !isMobile`, `applyShadowPolicy(A3.renderer, tier)` + 렌더 직전 `requestShadowUpdate(A3.renderer)` 로 4Hz 스로틀·PCF 강제.

### ② 셰이더·텍스처 선컴파일이 아예 없다 — 첫 등장 히치
- **근거**: 번들 76개 스크립트에서 `renderer.compile(` · `initTexture(` · `compileAsync(` 사용 **0건**. 45개 조명·수십 재질이 첫 렌더 프레임에 컴파일되고, `dungeon-floor-stone.png`(1.29MB)·GLB 텍스처가 그 순간 GPU 업로드.
- **영향**: glitchless.gg — "첫 등장 히치 = `programs` 가 오르는 프레임", "폰에서는 몇 ms 면 되는 컴파일이 수백 ms 프리즈". (같은 글 Starlift 사례: 첫 등장 셰이더 컴파일 355ms·242ms.)
- **권고**: 부팅 `W.loadAll().then(...)` 안에서 `W.buildFieldScene()` 등 씬 생성 직후 각 씬에 `MobilePerf.warmup(W.renderer, scene, cam)` 1회. 전환 씬은 전환 직후 1회.

### ③ 그림자 `autoUpdate = true` 매 프레임 재설정 (잠재 충돌) · PCF 강제가 기기 조건부
- **근거**: `js/petland-arcade.js:7093`(rush, `W.quality !== 'low'`) · `:7094`(survival, `quality !== 'low' && !== 'ultra'`)가 `rr.shadowMap.autoUpdate = true` 를 **매 렌더 프레임**쓴다. 현재는 저스펙 래퍼가 같은 호출 안에서 `shadowThrottle` → `autoUpdate=false` 로 되돌리므로(`lowspec.js:863` → `lowRender` → `:615 shadowThrottle` → `:287`) 실제로는 무력화된다 — **하지만 래퍼 순서·조건이 바뀌면 모바일 mid(기본 등급)에서 매 프레임 shadow pass** 가 살아난다. 또 `PCFSoft→PCF` 강제는 `isMobileDevice()` 일 때만(`lowspec.js:573`), low 등급은 `shadow:false` 라 아쿠아·hero·v110 등 별도 렌더러는 정책 밖.
- **권고**: 두 줄 제거 또는 `MobilePerf.requestShadowUpdate(rr)` 로 교체. 각 렌더러 생성 직후 `applyShadowPolicy`.

### ④ WebGL 컨텍스트 7개 — 모바일 컨텍스트 한도·VRAM
- **근거**: §3 표 — world 본 렌더러 + 초상화 `_pr`(world:482) + hero:2328 + life:19 + aqua3d:989 + v110:61 + v95:291. 정리 코드는 aqua3d:1939(`dispose`+`forceContextLoss`) · hero:2288 · v110:133 에 있으나 `life:19`·`v95:291`·world `_pr` 는 해제 호출 없음.
- **영향**: 모바일 브라우저는 동시 WebGL 컨텍스트 수 제한(초과 시 가장 오래된 컨텍스트 손실 → 하얀 화면; hero.js:2288 주석에 같은 증상 기록). 컨텍스트마다 셰이더 캐시·버퍼 메모리 중복.
- **권고**: 미니 썸네일 렌더러(life 128², v95 96², world 192²)는 1개 공용 렌더러로 돌려 그리기 후 `forceContextLoss`/`dispose`, 또는 2D 캔버스로 대체.

### ⑤ 에셋 무게·anisotropy 8 하드코딩
- **근거**: `assets/kk-pack.js` 4.55MB(base64 GLB) 가 `index.html:751` 에서 동기 로드 → 파싱·메모리; GLB 1.4–1.9MB 8종; `dungeon-floor-stone.png` 1.29MB(`petland-dungeon.js:212` 크기 캡 없음); `anisotropy = 8` 하드코딩 2곳(`arcade.js:1890,1921`, 나머지는 4 또는 `getMaxAnisotropy` 캡 `world.js:416`).
- **영향**: MDN — 모바일은 텍스처 메모리 대역폭이 귀하다. anisotropy 8 은 기울어진 바닥에서 프래그먼트당 샘플 수를 크게 늘린다.
- **권고**: kk-pack 분할 지연 로드, GLB 로딩 후 텍스처 최대 512–1024 로 다운스케일, anisotropy 는 모바일 2–4 캡(공용 `W._aniso` 이미 4 캡 — 하드코딩 8 두 곳만 교체).

**참고(양호한 부분 — 손대지 말 것)**: `light.visible` 토글 0건 · `PCFSoftShadowMap` 은 world:108 에서 모바일 분기 · `InstancedMesh` 59곳 · 화면 밖/모달 시 rAF 스킵(`petland.js:598 worldBlocked`, `:606 hidden`) · DRS(`lowspec.js`) · `perf-hud.js` 진단 HUD · `tickShadow`(world:554) 수동 그림자 · `Box3`/`Matrix4` 임시 객체 재사용 다수.

---

## 5. 통합 가이드 (v154 배포용 · 이번 커밋에서는 미적용)

```html
<!-- index.html: petland-world.js 뒤, petland-arcade.js 앞 -->
<script src="js/petland-v153-mobile-perf.js?v=176"></script>
```

```js
// (선택) 부팅 후 각 씬 1회
MobilePerf.warmup(W.renderer, W.field.scene, W.field.cam);
MobilePerf.warmup(W.renderer, W.cafe.scene, W.cafe.cam);
MobilePerf.warmup(W.renderer, W.arena.scene, W.arena.cam);
MobilePerf.warmup(W.renderer, W.title.scene, W.title.cam);
// (선택) petland.js frame() 안, render 직후
MobilePerf.sample(W.renderer);
// (선택) 등급 변경 시
MobilePerf.applyShadowPolicy(W.renderer, W.quality, { mobile: W.isMobile });
// (선택) 아쿠아3D 렌더 루프(aqua3d.js:1886 renderer.render 직전)
MobilePerf.requestShadowUpdate(A3.renderer);
```

- `MobilePerf.sample` 은 perf-hud 의 render 래퍼와 독립(둘 다 공존 가능, 서로 호출 없음).
- 전역은 `window.MobilePerf` · `window.CPL.MOBILE_PERF` 2개 별칭만 추가. 이중 로드 시 기존 인스턴스 유지.

---

## 6. 검증

```
$ node tests/v153-mobile-perf.test.js
  v153 MOBILE PERF ENGINE TEST — PASS 81 · FAIL 0
```

- Node 전용(Chromium·브라우저 0), `lib/three.min.js`(r149) 를 그대로 require 해 실제 `Scene/Mesh/MeshStandardMaterial/Texture/DirectionalLight/Sprite/ShaderMaterial` 로 검증.
- 커버: 구문(`node --check`) · 무접촉 5파일 sha256 · `SAVE_KEY`/`SAVE_VERSION` 불변 · API 표면·이중 로드 가드 · `sample/report`(avg/p95=114·링버퍼 120·3초 공백 제외·싱글턴·방어) · `snapshot/diff`(증가/불변/감소/programs) · `warmup`(compile 1회·고유 텍스처 7종·중복 제거·2회차 스킵·force·다른 카메라·메서드 부재/throw 예외 0·`compileAsync` 미사용·실패 후 재시도) · `applyShadowPolicy/requestShadowUpdate`(low/mid/auto+모바일/high·PCF 1·250ms 스로틀 4Hz·type 복원) · `setLightEnabled`(intensity 0/복원·baseIntensity·visible 불변·소스 `.visible =` 0) · `disposeTree`(3 geometry·5 material·6 texture·중복 1회·uniform·Sprite 공유 geometry 보호·skipShared·throw 안전) · 통합 씬 전환.
