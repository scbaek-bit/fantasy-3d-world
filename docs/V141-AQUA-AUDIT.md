# V141 AQUA AUDIT — 3D 아쿠아 먹방 심층 시뮬 · 알까기 동선 · v141 긴급 수정 (이름표 밀착 · 물고기 선택 관문)

- 대상: `scbaek-bit/fantasy-3d-world` `origin/main` `7699541` (**v140**) → 작업 브랜치 `dev/pickle-v141-aqua-deep-sim` (`main` 무접촉)
- 분석 파일: `js/petland-v106-games.js`(아쿠아 로직·라벨·알까기) · `js/petland-v108-aqua3d.js`(3D 카메라·렌더) · `js/petland-v96-meta.js`(진입 래퍼) · CSS는 무수정
- 자동 검증: `node tests/v141-aqua-deep-sim.test.js` → **PASS 73 · FAIL 0** (헤드리스 Node vm + `lib/three.min.js`, 시드 결정적)
- 회귀: `tests/v127-aqua-polish` 51/0 · `tests/v134-aqua-human-ai` 59/0 · `tests/v135-aqua-mega` 86/0 · `tests/v129-perf-onboarding` 101/0 전부 통과 (v135 는 `_fishPicked` 계약에 맞춰 1건 갱신)

---

## 0. 최우선 — 무한 배틀을 깨는 상한/강제 종료가 있는가? → **없음 (확인 완료)**

| 점검 | 결과 | 근거 |
|---|---|---|
| 제한시간·강제 종료 | **없음** | `aqStep` 어디에도 `G.t >= G.dur` / `timeLeft` 종료 분기 없음. `cfg.dur = 90` 은 UI 표기·레거시 값으로 미사용, `aquaState().infinite = true` |
| 판 종료 사유 | **사망(`eaten`) 또는 내가 나가기(`exit`)** 뿐 — `aqWin` 은 `aqEndRun(G,true,'goal')` 껍데기, 호출처 0 | 200초 시뮬: t=200 계속 진행(Lv.21·248cm), 90초 설정을 2.2배 넘겨도 종료 0 |
| 성장 상한(max size cap) | **없음** | `aqLevelCheck` `while (G.xp >= aqNeed(lv) && G.lv < 999)` · `aqSizeFor(1..400)` 단조 증가(최소 증가폭 5.6cm), 400 너머는 선형식으로 계속(999레벨 ≈ 65,795cm) · `aqNeed` 15레벨 이후 레벨당 +185 XP 선형 |
| 3분+ 스폰 고갈 | **없음** | 200초 시점: 먹이 73 · 생존 라이벌 11(봇 9 + 난입 2) · 난입 누적 3 · 특수 아이템 누적 11 · 보물 조개 누적 6 · 코인 755 · 봇은 사망 즉시 리스폰(정원 9 유지) |
| 사망 → 재투입 루프 | **정상 (v141 수정 후)** | 사망(`over`) → `startV96_aqua(fishPick)` → `#aquaFishPick` → 선택·출발 → 새 판 `Lv.1 · t=0` (테스트 [B]) |

> **주의(수정됨)**: 사망 직후 옛 판의 RAF 루프가 계속 살아 `G.t` 가 흐르고 옛 화면을 덮어 그렸다(`V96.end` 는 `G.over=true` 만 세우고 `G.active` 는 그대로). 이제 `aqFishPickShow` 가 옛 판을 확실히 멈춘다 → 어떤 상한도 없이 끝없이 이어진다.

---

## 1. v141 #43897 — 이름표가 물고기 위 ~100px 허공에 떴다 (조치 완료 · 수정)

### 원인 (실측 재현 84~124px)
1. **3D 캔버스 표시 박스 ≠ 카메라가 쓰는 뷰포트**
   - 3D 캔버스: `style-v108.css` `width:100vw; height:100vh` → Android 하단 툴바가 있으면 `100vh`(큰 뷰포트, ≈810css)가 `visualViewport.height`(≈644css)보다 크다.
   - 렌더러/카메라: `v108 frame()` 이 `renderer.setSize(window.innerWidth, window.innerHeight, false)` + `cam.aspect = innerWidth/innerHeight` → 버퍼는 390×644 비율로 그린 뒤 **390×810 박스로 세로 1.26배 신축**.
   - 2D 이름표 캔버스: `aqFit()` 이 인라인 `height: visualViewport(644px) !important` → 이름표 좌표계는 644 박스 기준.
   - 결과: 3D 물고기는 화면 중심이 405css(810/2)로 내려가고, 2D 이름표는 322css(644/2) 기준 — **물고기와 이름표가 다른 박스를 쓰는 구조**.
2. **2D 선형 근사 + 반지름 과대**: 옛 이름표는 `aqScreen`(선형)으로 `pnr = eff×scale`(물고기 **몸길이**)의 0.92배를 반지름으로 써서 위로 띄웠다(실제 몸 높이는 길이의 ~0.5배). 원근 투영 비선형(위·아래 가장자리에서 ±8%)까지 겹쳐 화면 밖으로 치우칠수록 더 벌어졌다.

순수 계산 비교(390×810 3D 박스 / 390×644 2D 박스 / innerHeight 644 · 30cm급):

| 물고기가 카메라 중심에서 아래로 | 옛 2D 근사 오차 | 새 3D 투영 |
|---|---|---|
| 0 logical | **84.0px** | 8px |
| 120 | **100.4px** | 8px |
| 240 | **114.3px** | 8px |
| 340 | **124.0px** | 8px |

제보 스샷("나 · 35cm" 약 84~100px 위)과 일치.

### 수정 (v108 + v106, CSS 무수정)
- `js/petland-v108-aqua3d.js`
  - `aq3dCamStateFor(o)` / `aq3dProjCss(wx, wy, wz, cam, rect)`: frame() 이 실제로 세운 카메라와 같은 수식(위치·pitch 0.22·fov 38·aspect)으로 월드 점을 NDC→**캔버스 실제 표시 박스(CSS px)** 로 투영. `THREE.PerspectiveCamera.project` 와 **0.0000px** 일치(테스트).
  - `frame()` 이 매 프레임 `A3.camNow = {cx+shx, cy+shy, camOff, camZ, tanHalf, aspect}` 저장(셰이크 포함).
  - `V108.aqua3D.labelAnchors()`: 플레이어·라이벌 3D 루트의 **현재 월드 위치 + 실제 스케일 반높이**(`halfH = 0.5·|root.scale.y|·tpl.dims.y·1.15`, bank.scale.y 반영)를 카메라로 투영 → `{x, y, topY}` CSS px.
  - `V108.aquaDebug.camStateFor / projCss` 순수 함수 노출(노드 테스트).
- `js/petland-v106-games.js`
  - `aqCssToLogical(G, css)`: 3D 캔버스 CSS px → 2D 캔버스 논리 좌표(2D 캔버스 `getBoundingClientRect()` 기준 → 박스가 달라도 같은 화면 지점).
  - `aqLabelAnchorCtx(G)`: `labelAnchors()` + `css2logY = AQH/rect.height`, `gapLog = 8 × css2logY`.
  - `aqDrawLabels`: 앵커가 있으면 후보 `x/y/topY` 를 앵커로 덮고 `ty0 = topY − gapLog − ph/2` (**머리 꼭대기에서 화면 기준 8px 위**). 앵커 없으면(2D 폴백·노드) 기존 `vr 0.92/0.86` 식 그대로.
  - `aqDrawChats`: 말풍선도 같은 앵커(머리 위 26 logical) 위로.
  - `G._labels` 엔트리에 `anch`, `top` 추가, `V106.aquaDebug.labelLayout()/anchors()` 추가(모의 2D ctx 로 배치 계산만 실행).

### 검증 결과 (`tests/v141-aqua-deep-sim.test.js` [A])
- 이름표 아래끝 ↔ 머리 꼭대기 오프셋(목표 6~10px, 허용 ≤14px): 30cm 7.9 · 80cm 8.2 · 180cm 7.6 · 250cm급(238cm) 7.5 · 줌 0.6 8.1 · 줌 1.4 7.9 · 180cm 줌 0.6 8.1 · 정상 기기 7.8 px — **8케이스 전부 4~14px**.
- 라이벌 이름표 8.1px · 3D 앵커 없을 때 2D 폴백 유지.

---

## 2. v141 #63419 — 게임 시작 전에 물고기 선택이 먼저여야 하는데 건너뛰어짐 (조치 완료 · 수정)

### 원인
1. **선택창이 "호출자 옵트인" 이었다**: `W.startV96_aqua(stage, opts)` 는 `if (opts.fishPick) { aqFishPickShow(...) }` 일 때만 선택창을 띄우고, 아니면 곧장 `aqStart`. `opts.fishPick=true` 는 `petland-v96-meta.js` 의 `W.arcadeStart` 래퍼(허브 `startFromHub` → `D.app.enterArcade` → `enterArcade` → `W.arcadeStart`, 로드맵·결과 "다시 도전"·`V59.retry` 모두 이 길)만 넘긴다. 즉 **그 플래그 없이 `startV96_aqua(stage)` 에 닿는 경로(직접 호출·구버전 캐시 탭·새 진입 경로)는 선택 없이 00:00 부터 바로 전투** 가 됐다. v135 테스트조차 "fishPick 없는 startV96_aqua(1) 는 즉시 시작" 을 계약으로 고정하고 있었다.
2. `aqStart` 자체에는 관문이 없어 **어떤 우회로도 막을 수 없는 구조**였다.
3. 사망 후: 옛 판 루프가 살아 있어(`G.active` 유지 · `W.arcade.active==='aqua'`) 선택창·결과 모달 뒤에서 `G.t` 가 계속 증가하고 옛 보드가 계속 그려졌다.
4. `#aquaFishPick` z-index 88 이 `#arcadePlay`(88) 와 동률 → DOM 순서에만 의존.

### 수정 (v106, CSS 파일 무수정)
- `aqStart(stage, opts)` 첫 줄에 **무조건 관문**: `if (!opts._fishPicked) { if (aqFishPickShow(stage, opts)) return; }` → 허브·로드맵·재도전·사망 후·직접 호출 **예외 없이** 선택창이 먼저. 선택 전에는 `AQ.G` 가 만들어지지 않으므로 타이머·전투·봇 공격 00:00 정지.
- `aqFishPickStart()` 만 `opts._fishPicked = true` 로 `aqStart` 호출(선택·출발 후에만 출발).
- `W.startV96_aqua(stage, opts)` = `aqStart(stage, opts || {})` (fishPick 유무 무관).
- `aqFishPickShow`: 이전 판 `AQ.G.active=false` + `cancelAnimationFrame`, 3D 레이어 `stop()`, 결과 모달 `hideResult()`, `W.arcade.paused=false` → 선택창 동안 옛 판 정지.
- `#aquaFishPick` z-index 88 → **97** (게임 88 · 결과 98).

### 검증 ([B])
- `startV96_aqua(1)`(옵션 없음) → `#aquaFishPick.open`, `W.aquaState() === null`(전투 없음), 60프레임 시간이 흘러도 state null 유지.
- 카드 클릭(위임) → `shark_rare` 선택·저장·버튼 문구 갱신, 아직 전투 전 → `#aqpkGo` 클릭 → 모달 닫힘 · `Lv.1 · t=0 · 33cm · shark_rare` → 0.5초 뒤에야 t≈0.5.
- 큰 천적에게 삼켜짐(`over`) → `startV96_aqua(1, {fishPick:true})` → 선택창 재오픈 · 옛 판 `active=false` · 60스텝 시간 증가 0 → 선택·출발 → 새 판 `Lv.1 · t=0`.
- v135 테스트의 "fishPick 없는 즉시 시작" 단언은 새 계약("선택 먼저")으로 갱신.

---

## 3. 3분(180s) 헤드리스 시뮬 — 성장·속도·공정성·포식·봇 성향

### 3-1. 공정 출발
- 새 판: 나 **33cm** · 봇 9마리 `[31,32,32,32,33,33,33,33,34]cm`(전원 29~34cm) · 전원 Lv.1 · 성향 4종(헌터/먹보/은신/유유자적) 모두 존재. 봇 시작 크기 `startEff = aqSizeFor(1)·stats.growth·startK(0.96~1.04)` — 내 성장 스탯(알·상자)이 크면 봇도 같이 커져 상대 격차는 유지.

### 3-2. 3분 시뮬 결과 (스마트 파일럿 · 60fps · 시드 고정)
| seed | 생존 | 180s Lv/크기 | 130cm 돌파 | 200cm 돌파 | 먹이 삼킴 | 라이벌 포식 |
|---|---|---|---|---|---|---|
| 5 | OK | Lv.18 · 247cm | 67.0s | 145.1s | 722 | 24 |
| 31 | OK | Lv.19 · 220cm | 49.8s | 163.1s | 680 | 10 |
| 77 | OK | Lv.18 · 240cm | 46.5s | 94.4s | 448 | 34 |

- 130cm(Lv.12) 돌파 후에도 꺾임 없이 계속 성장(예: seed 5 130→247cm, Lv.9→18). 몸집 cm 단조 증가(감소 0).
- **200초**(90초 설정의 2.2배, seed 31): Lv.21 · 248cm · 종료 없음 · 먹이 73 · 라이벌 11 · 난입 3 · 특수 11 · 조개 6.
- 성장 곡선(코드): 130cm=Lv.12(누적 ≈1.5만 XP) · 200cm=Lv.21(≈4.6만) · 250cm≈Lv.27 · **350cm=Lv.41(누적 ≈17만 XP)** · 400레벨 11,435cm · 999레벨 65,795cm. `aqSizeStep` 최소 5.6cm/렙(>400은 +0.10/렙).
- **밸런스 관찰**: 3분 최고 Lv.18~19 → 350cm 는 3분 안에 도달 불가(무한 배틀 후반 목표로는 수 분~수십 분 필요). 상한이 아니라 XP 곡선 문제(의도된 장기 성장인지 확인 필요).

### 3-3. 몸집 비례 감속
- `aqSpeedScale(lv) = clamp(1.22/(1+(lv-1)·0.024), 0.34, 1.22)` → Lv1 1.220 · Lv11 0.984 · Lv20 0.838 · Lv40 0.630 · Lv400+ 0.340(하한).
- 3분 시뮬 기본 lvScale: 1.22 → 0.85~0.87(Lv.18~19).
- **관찰**: 실효 최고속 `maxSpd = 244·lvScale·boost(2.05)·fever(1.14)·stats.speed·eggSpdMul(1.25)·comboSpdMul(1.35)` 는 버프·알 스탯이 겹치면 레벨이 높아도 오히려 커진다(seed 77: 308.8 → 886.1). 속도가 레벨이 아니라 cm에 붙는다면 성장 스탯(알)으로 같은 레벨에서 더 커지면서 감속도 안 받는 이점이 생긴다 — 참고.

### 3-4. 자석 없는 포식
- 평소(별가사리·FRENZY 없음): 230px 앞 먹이를 30프레임(0.5s) 두어도 끌려오지 않음(자동 흡입 0).
- `aqSuckRadius(eff, frenzy) = max(110, aqPlayerEatRadius(eff) × (1.6 | 2.0))` — eff 26 → 110, eff 100 → 248(FRENZY 310). 480px 자석 부활 코드 없음.
- 별가사리(`giveItem('star')`, 6s) 중에만 입앞 95px 먹이를 흡입해 삼킴(1→2).
- 포식 판정은 정수 cm 비교(`canEat: otherCm < ownerCm`) — eff/외형 비율 아님.

### 3-5. 봇 4성향 실측 (3분 · 3시드 평균)
| 성향 | 이동(px) | 도주 | 멈칫(hang) | 급회피 | 은신 | 말풍선 | 3분 최고 cm | 레벨업 | 사망 |
|---|---|---|---|---|---|---|---|---|---|
| hunter | 27,884 | 11 | 9 | 3 | 15 | 9 | 44 | **0** | 0 |
| glutton | 29,859 | 5 | 12 | 2 | 8 | 9 | 44 | **0** | 0 |
| hider | 31,408 | 14 | 10 | 4 | **211** | 3 | 43 | **0** | 0 |
| drifter | 24,941 | 9 | 13 | 4 | 24 | 8 | 44 | **0** | 0 |

- 성향 차이는 행동에 나타난다(은신형 은신 최다, 유유자적형 이동 최소, 헌터 도주 최소).
- **[P1 밸런스 결함 후보 · 未수정 — v106 밸런스 영역(Codex 영역)이라 리포트만]** **일반 봇 9마리는 3분 내내 레벨업 0, 43~44cm 고정**. 원인: v111 이후 바다가 18000×10000 으로 4.46배 넓어졌는데 봇 탐지 반경(`foodR`: 헌터 300 · 먹보 560 · 은신 380 · 유유자적 360)과 먹이 상한(64~84마리)이 그대로 → 봇 프레임의 16%만 300px 안에 먹이가 있고, 가장 가까운 먹이 중앙값 1,381px. 그래서 3분 순위표 상위는 **난입(`aqSpawnIntruder`, 21s 이후 14~24s마다·최대 2마리, `size = 내 startEff×(1.26~1.81)`, hunter·lv1)** 이 채운다(내 크기를 따라오는 cm 이라 "봇이 컸다"로 보임). v134 테스트의 "봇 최고 레벨 ≤ 8" 은 공집합으로 통과.
  - 재현: `tests/v141-aqua-deep-sim.test.js` [C-4] NOTE `봇 성장 실측`.
  - 제안(미적용): 봇에 대한 먹이 탐지 반경을 화면/먹이 밀도 비례로 키우거나(예 700~1200), 봇 전용 근접 먹이 스폰, 또는 봇 크기 성장을 시간 기반으로 보정.
- 참고: 난입은 스폰 순간 내 시작 크기의 1.26~1.81배(hunter)라 내가 충분히 자라기 전엔 도망 대상(배너 "역으로 삼켜라"), 최신 난입이 이전 난입을 먹어 정리된다.

---

## 4. 알까기 동선 (수정 없음 · 확인)
- `#aquaEggModal .aeg-grid { grid-template-columns: 1fr 1fr !important; gap: 5px !important }` · 8등급 카드(4행×2열) · 컴팩트 카드.
- `.aeg-actions { position: sticky !important; bottom: 0 !important }` 안에 1× / 5× / 전체 + `#aegHatchBtn`(딥틸 `#0D7A70`), 결과 영역 `#aegResult` 는 액션바 위.
- 위임 클릭: `#aegHatchBtn` → 코인 -5 · `hatchN` +1 · 부화 1마리(실버 만다린피시) 기록 · 수량 5× 반영 · 닫기 → 일시정지 해제. `#aquaEggBar`/#aquaEggBtn 핸들러 등록 확인.
- 모달 열림 중 `W.arcade.paused = true` + `aqStep` 얼리 리턴 → 코앞 큰 천적에게 2초(120스텝) 먼저 닿아도 안 먹히고 위치 고정(무적 정지).

---

## 5. 변경 파일
| 파일 | 변경 |
|---|---|
| `js/petland-v108-aqua3d.js` | `aq3dCamStateFor` · `aq3dProjCss` · `A3.camNow` · `V108.aqua3D.labelAnchors` · `V108.aquaDebug.camStateFor/projCss` |
| `js/petland-v106-games.js` | `aqStart` 선택 관문 · `W.startV96_aqua` · `aqFishPickStart` `_fishPicked` · `aqFishPickShow` 이전 판 정지/모달 숨김 · `#aquaFishPick` z 97 · `aqCssToLogical` · `aqLabelAnchorCtx` · `aqDrawLabels` 앵커 · `aqDrawChats` 앵커 · `aqMockCtx` · `aquaDebug.labelLayout/anchors` · `_labels.anch/top` |
| `tests/v141-aqua-deep-sim.test.js` | 신규 (73 PASS) |
| `tests/v127/v134/v135` | 직접 호출 `startV96_aqua(1, { _fishPicked: true })` 로 갱신 + v135 "fishPick 없는 즉시 시작" 단언을 새 계약으로 갱신 |
| `docs/V141-AQUA-AUDIT.md` | 이 문서 |

CSS(`*.css`) · `petland-v92.js` · `ui-box-gate.js` · `main` 무접촉. 커밋은 로컬만.

## 6. 재현 방법
```bash
node tests/v141-aqua-deep-sim.test.js      # PASS 73 FAIL 0 (약 35초)
node tests/v135-aqua-mega.test.js          # PASS 86 FAIL 0
node tests/v134-aqua-human-ai.test.js      # PASS 59 FAIL 0
node tests/v127-aqua-polish.test.js        # PASS 51 FAIL 0
```
실기기 확인 포인트: ① 하단 툴바 있는 폰에서 `나 · XXcm` 가 물고기 머리 위 8px — 줌아웃(핀치 아웃)·성장(180~250cm)에서도. ② 아쿠아 입장/사망 후 "다시 도전" → 항상 `#aquaFishPick` 이 먼저, 타이머 00:00 고정, 출발 후에만 진행.
