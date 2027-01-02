# 📏 UI 품질 자동 차단 게이트 (`tests/ui-box-gate.js`)

> **제정**: 2026-12-30 (`dev/pickle-v135-ui-qa-gate`, `main` 무접촉 신규 파일만)
> **근거 — 승철님 영구 가이드**: `#59663`(전쌍 겹침 `0px²`) · `#62302`(폰트 정렬·박스 안여백) · `#62322`(다크 모드 강제 반전 차단)
> · `#62484`(게이트 가이드) · `#62496`(박스는 위아래 여백 얼마) · `#62501`(폰트는 안 잘리게)
> **기준 빌드**: `ebcf3a9` (`?v=133`) 스냅샷 · 라이브 확인 시점(`2026-12-30 23:xx KST`) GitHub Pages `main` 은 `5d7c948` (`?v=134`) 로 전진

배포 전에 **한 번에 5가지를 수치로 측정**하고, **위반이 1건이라도 있으면 exit code 1** 로 배포를 차단하는 영구 게이트입니다.
게임 코드·CSS·HTML 은 전혀 수정하지 않는 **신규 단독 파일**(`tests/ui-box-gate.js`, `docs/UI-QA-GATE.md`, `docs/UI-QA-GATE-BASELINE.md`)입니다.

---

## 1. 한 줄 실행

```bash
# 라이브(기본 URL) 측정
node tests/ui-box-gate.js

# 버전 캐시버스터 지정 (배포 전 후보 빌드)
GATE_URL="https://scbaek-bit.github.io/fantasy-3d-world/?v=135" node tests/ui-box-gate.js

# 로컬 정적 서빙 후보 빌드 (가장 빠름·권장)
(cd /workspace/work-v135-ui-qa-gate && python3 -m http.server 8765 --bind 127.0.0.1 &)
GATE_URL="http://127.0.0.1:8765/index.html?v=135" node tests/ui-box-gate.js

# 한 설정만 빠르게 (개발 중)
GATE_URL="http://127.0.0.1:8765/index.html?v=135" GATE_VIEWPORTS=390x844 GATE_SCHEMES=light \
  GATE_STATES=title,main-collapsed,arcade-hub node tests/ui-box-gate.js

# 결과 JSON·스크린샷 저장
GATE_JSON=tmp/ui-gate.json GATE_SHOTS=tmp/ui-gate-shots node tests/ui-box-gate.js

# 무거운 선택 화면(카페·펫 러시·결투장)까지 포함
GATE_STATES=cafe,rush,arena node tests/ui-box-gate.js
```

기본 실행: **뷰포트 `390×844` + `360×640` × 스킴 `light` + `dark(colorScheme 에뮬레이션)` = 4설정 × 10화면 = 40 스냅샷**(v140에서 `gacha`·`roadmap` 기본 편입).
**v141 영구 커버리지 = 56화면**: 기본 40 + 선택 8화면(`cafe`·`cafe-npc`·`rush`·`arena` × `390×844` light/dark) + 미니게임 4종 8화면(`match3`·`tileking`·`survival`·`aqua` × `390×844` light/dark).
설정별 실행 시간은 컨테이너 사정에 따라 25~60초(라이브는 부팅 포함 30~120초)입니다.

```bash
# v141 56화면 전체 검증 (2회 실행 — 합계 56 스냅샷)
GATE_VIEWPORTS=390x844,360x640 GATE_SCHEMES=light,dark node tests/ui-box-gate.js          # 40
GATE_VIEWPORTS=390x844 GATE_SCHEMES=light,dark \
  GATE_STATES=cafe,cafe-npc,rush,match3,tileking,survival,aqua,arena node tests/ui-box-gate.js  # 16
# 실기기 43895(펼친 HUD 카드 + FTUE 건너뛰기 행) 추가 검증 — 390·360 × light·dark 8화면
GATE_VIEWPORTS=390x844,360x640 GATE_SCHEMES=light,dark \
  GATE_STATES=hud-expanded-ftue,main-expanded node tests/ui-box-gate.js
```

### 환경 변수

| 변수 | 기본값 | 설명 |
|---|---|---|
| `GATE_URL` | `https://scbaek-bit.github.io/fantasy-3d-world/` | 대상 URL. `?v=N` 캐시버스터는 직접 붙여서 전달 |
| `GATE_VIEWPORTS` | `390x844,360x640` | 쉼표 구분 `WxH` |
| `GATE_SCHEMES` | `light,dark` | `colorScheme` 에뮬레이션 |
| `GATE_STATES` | `title,first-run,main-collapsed,toast,main-expanded,hud-menu,settings,arcade-hub,gacha,roadmap` | 기본 10화면. 선택: `cafe,rush,arena,cafe-npc,match3,tileking,survival,aqua,hud-expanded-ftue,rush-boss,survival-boss` (`cafe-npc`: 카페 손님 자막 바 `#v96Npc` × 받아치기 바 × 도구 3버튼 3자 비겹침, v138 · `match3,tileking,survival,aqua`: 미니게임 4종 실플레이 화면, v141 · `hud-expanded-ftue`: 펼친 HUD 카드 + FTUE 진행 행 `#v96FtueSkip`, v141 · `rush-boss,survival-boss`: 보스 HP 바 실전 상태, v142) |
| `GATE_JSON` | 없음 | 측정 원본 JSON 저장 경로 |
| `GATE_SHOTS` | 없음 | 상태별 PNG 저장 디렉터리 |
| `GATE_DETAIL_LIMIT` | `12` | 콘솔에 출력할 상태별 상세 줄 수 |
| `GATE_DEBUG` | 없음 | 결투장 상태 디버그 로그 |
| `CPL_TEST_NODE_MODULES` | `/workspace/.tools/test/node_modules` | 공유 node_modules (저장소 기존 테스트 관례) |
| `CHROMIUM_PATH` | 없음 | Chromium 실행 파일 직접 지정 |
| `PLAYWRIGHT_BROWSERS_PATH` | `/workspace/.pw-browsers` (있으면) | Playwright 브라우저 캐시 |
| `LD_LIBRARY_PATH` | `/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu` (있으면 자동 추가) | 컨테이너용 Chromium 공유 라이브러리 |

의존성: Node 20+, `playwright-core@1.66.1`(또는 `playwright`) + Chromium rev 1260.
이 워크스페이스에서는 `playwright-core` 심볼릭 링크가 `/workspace/.tools/test/node_modules` 에 있고, Chromium 은 `/workspace/.pw-browsers/chromium-1260` 에 있습니다.
없는 환경에서는 `npm i -D playwright-core` 후 `CPL_TEST_NODE_MODULES=<해당 node_modules>` 또는 `CHROMIUM_PATH` 를 지정하세요.

---

## 2. 출력 읽기 · 종료 코드

콘솔 마지막 SUMMARY 예:

```
=== SUMMARY ===
screens measured: 32 (states × configs)
overlap_pairs: 0
clip_violations: 8
padding_violations: 102
icon_ratio_violations: 29
darkmode_safe: true (meta color-scheme light only: true, dark-inverted: 0, cream elements checked: 82, min luminance: 0.8)
GATE RESULT: FAIL (exit 1)
```

- **exit 0**: `overlap_pairs=0` · `clip_violations=0` · `padding_violations=0` · `icon_ratio_violations=0` · `darkmode_safe=true` · `setupIssues=0` · 측정 스냅샷 1개 이상.
- **exit 1**: 위 중 하나라도 실패(위반 1건이라도 있으면 1).
- **exit 2**: 치명적 예외.
- 카운트는 `상태 × 설정` 마다의 **위반 항목 수(요소×실패 축)** 합계입니다. 같은 버튼이 4면에서 걸리면 4로 셉니다.
  유일 요소 기준 목록은 `docs/UI-QA-GATE-BASELINE.md` 의 표를 보세요.
- 상태별 `roots=N` 이 `0` 이면 그 화면이 실제로 열리지 않은 것 → `setup_issues` 에 남고 게이트 FAIL.
- `darkSafe=null` 은 라이트 설정(다크모드 검사 해당 없음)이라는 뜻입니다. `darkmode_safe` 판정은 `colorScheme:'dark'` 설정의 값으로 합니다(단, `<meta name="color-scheme">` 는 전 설정에서 검사).

`GATE_JSON` 구조(요약):

```json
{
  "target": "...", "generatedAt": "...", "configs": ["390x844:light", "..."],
  "states": ["title", "..."],
  "totals": { "overlap_pairs": 0, "clip_violations": 8, "padding_violations": 102,
               "icon_ratio_violations": 29, "darkmode_safe": true, "dark_meta_ok": true,
               "dark_inverted": 0, "dark_min_luminance": 0.8 },
  "setupIssues": [], "pageErrors": [],
  "results": [ { "config": "390x844:light", "state": "main-collapsed",
                 "candidates": { "roots": 2, "overlap": 21, "padChecked": {...}, "iconChecked": 11 },
                 "overlap": { "count": 0, "pairs": [] },
                 "clip": { "count": 2, "items": [...] },
                 "padding": { "count": 4, "items": [...], "checked": {...} },
                 "icon": { "count": 6, "items": [...], "checked": 11, "skipped": [...] },
                 "dark": { "metaContent": null, "metaOk": false, "safe": false, "minLum": 0.6, ... } } ]
}
```

---

## 3. 검사 5항목 — 정확한 정의

공통 **보임(visible)** 판정: `display!=='none'`, `visibility` 가 `hidden/collapse` 아님, `opacity > 0.05`, 박스 크기 ≥1px, 그리고
`overflow: hidden|clip|scroll|auto` 인 조상 박스들과 뷰포트로 **클리핑한 가시 영역**이 0.5px 이상.
상태별로 정해진 **스코프 루트**(§4) 안의 요소만 검사합니다(모달 뒤 배경 HUD 는 그 상태의 검사 대상이 아님).

### 1) `overlap_pairs` — 보이는 독립 UI 전쌍 교차 `0px²`

- 대상: 스코프 안의 보이는 요소 중
  - **인터랙티브**(`button, a[href], input, select, textarea, [role=button], [onclick], [tabindex]:not([tabindex="-1"])`) 또는
  - **칠해진 박스**(배경색·배경이미지·테두리·`box-shadow`·`outline` 중 하나라도 있음)
  - 제외: `script/style/link/br/canvas/svg/img/path/...`, SVG 내부, `aria-hidden="true"` 장식 레이어,
    비인터랙티브 `i/em/b/small` 이면서 글자 ≤2자(장식 글리프 `▾·×` 등), 클리핑 후 가시 영역 4×4px 미만.
- 쌍 판정 제외: 한쪽이 다른쪽을 **포함(조상–자손)**, 또는 두 요소가 **같은 인터랙티브 위젯(`closest(INTERACTIVE)`) 내부**.
- 위반: 클리핑된 가시 사각형의 교차 면적이 **0.5px² 초과**. (`0.5px²` 이하는 서브픽셀 반올림 잡음으로 허용)
- 의미: HUD 조각·버튼·카드·배너·토스트·퀵슬롯이 서로 **겹치지 않아야** 합니다. 모달/드로어처럼 의도적으로 화면을 덮는 층은 그 화면의 스코프 자체를 모달 루트로 한정해 배경 HUD 와의 겹침을 설계상 허용합니다.

### 2) `clip_violations` — 글씨 위아래·좌우 잘림 0건

- 대상: 스코프 안의 보이는 요소 중 `innerText` 가 있는 것. `aria-hidden="true"` 하위·SVG 내부 제외.
- 축별로 `overflow` 가 `hidden` 또는 `clip` 인 경우에만 측정합니다.
  - `overflow: auto|scroll` 는 **스크롤 컨테이너**로 제외(스크롤 자체는 잘림이 아님).
  - `overflow: visible` 은 클리핑되지 않으므로 제외(폰트 라인박스/장식 넘침은 잘림이 아님).
- 위반:
  - `scrollHeight > clientHeight + 1` (위아래) 그리고 그 축이 `hidden|clip`
  - `scrollWidth > clientWidth + 1` (좌우) 그리고 그 축이 `hidden|clip`
- 허용 오차: **+1px** (브라우저 서브픽셀). `line-height` 가 작아서 고정 높이 박스에서 글자 꼭지/받침이 잘리는 케이스를 잡습니다.

### 3) `padding_violations` — 박스 종류별 최소 안여백 + 버튼 높이 + 칩 line-height

**안여백(effective inset)** 이란 CSS `padding` 값만이 아니라 **박스 테두리에서 실제 보이는 내용 잉크까지의 최단 거리(px)** 입니다.
(`flex center` 로 수직 가운데 정렬된 버튼도 정확히 측정하기 위함)

- 내용 잉크 = ① 보이는 텍스트 노드의 `Range.getClientRects()` ② 보이는 `img/svg/canvas/video/input/select/textarea`(+패널·카드는 내부 `button/a[href]` 박스 포함)
  ③ `::before/::after` 중 `background-image: url(...)` 인 아이콘의 계산된 박스(절대배치 `left/top` + `transform: translate` + `width/height`)
- `top = min(ink.top) − box.top`, `bottom = box.bottom − max(ink.bottom)`, `left = min(ink.left) − box.left`, `right = box.right − max(ink.right)`.
- 허용 오차: **±1.0px** (`실제 < 최소 − 1` 이면 위반). 버튼 높이는 ±0.5px.
- 측정 대상은 상태별 **80% 이상 보이는** 박스(패널은 95% 이상)만.

| 박스 종류 | 최소 상·하 | 최소 좌·우 | 추가 조건 | 선택자(스코프 안, 보이는 것) |
|---|---:|---:|---|---|
| **큰 카드·모달 패널** (`panel`) | **14px** | **16px** | 스크롤 본문이 있으면 `bottom` 은 그 스크롤 컨테이너의 `padding-bottom` 값을 사용 | `.v9-modal.open .v9-sheet`, `.v9-hudmenu.open` |
| **일반 카드** (`card`) | **10px** | **12px** | — | `.arc-card, .shop-card, .theme-card, .ct3-card, .bag-item, .ps-card` |
| **버튼** (`button`) | **9px** | **14px** | **높이 ≥ 38px** | 보이는 `button` 중 배경 또는 테두리가 있는 박스형. **원형 아이콘 버튼**(`.v9-roundbtn,.v9-iconbtn,.v9-chipbtn,.v9-petring,.v9-minimap,.v9-act,.abtn` 및 그 내부)과 이름에 `chip|badge|tag|pill|stg` 가 든 버튼은 제외 |
| **배지·칩** (`chip`) | **5px** | **10px** | **`line-height / font-size ≥ 1.25`** | 클래스에 `chip`, `badge`, `pill`, `tag` 또는 `.ac-chip, .v120-stg` 이면서 **말단**(내부에 같은 칩 류 없음), 글자나 아이콘 있음. 원형 버튼 내부·`.v98-badge, .v98-qtag, .v98-chips, .v96-meta-chips, .v120-stages, .cplftue-badge, .v9-chiprow, .v101-rm-badge` 제외 (`v101-rm-badge` = 미니게임 단계 상단 제목 블록, 배경·테두리 없는 텍스트라 칩 아님 — ?v=181) |

> `panel` 의 `bottom` 은 열려 있는 `.v9-sheet` 안의 세로 스크롤 컨테이너(`overflow-y: auto|scroll` + `scrollHeight > clientHeight+4`) `padding-bottom` 최대값으로 판정합니다.
> 스크롤 컨테이너가 없으면 잉크 하단 거리를 씁니다.

### 4) `icon_ratio_violations` — 원형 버튼 아이콘 지름 대비 60~66% 정중앙

- 대상: 스코프 안의 보이는 `button` 중
  - 정사각형에 가깝고(`|width−height| ≤ 6px`, 24px 이상)
  - 원형(`border-radius` 가 `%` ≥ 45 이거나 `px` ≥ 최소변 × 0.45)
- 아이콘 측정 우선순위:
  1. 내부에서 보이는 `img` 또는 `svg` 중 면적이 가장 큰 것(bbox 중심)
  2. 없으면 `::before/::after` 중 `background-image: url(...)` 인 것.
     - 크기: `background-size` 가 `"Npx Mpx"` 면 그 값, 아니면(contain/cover 등) 가상요소 박스 `width/height`
     - 중심: `position:absolute` 의 `left/top` + `transform: translate(tx,ty)` + 크기/2
- **비율** `ratio = max(iconW, iconH) / 원 지름`. **통과: 60~66% ± 1.0%p (= 59.0~67.0%)**.
- **정중앙**: `|중심오프셋 x|, |y| ≤ max(1.5px, 원 지름 × 2%)`.
- 아이콘이 없는 원형 버튼(미니맵 `canvas`, 글자만 있는 버튼)은 `skipped` 로 기록하고 판정하지 않습니다.

### 5) `darkmode_safe` — 다크 모드에서 웜크림 표면이 어둡게 반전되지 않고, `color-scheme: light only` 선언

- **메타**: `document.querySelector('meta[name="color-scheme"]')` 의 `content` 가 `light` 를 포함하고 `dark` 를 포함하지 않으면 `metaOk`.
  이 값은 라이트·다크 모든 설정에서 검사합니다.
- **휘도 검사**(`colorScheme: 'dark'` 설정에서만, `dark.safe`): 아래 **밝은 웜크림 표면** 선택자의 보이는 요소 각각에 대해
  - 유효 배경색 = 자기 또는 가장 가까운 조상 중 `alpha ≥ 0.5` 인 첫 `background-color` (없으면 `body`)
  - WCAG 상대휘도 `L` 계산. **`L < 0.55` 이면 반전(dark-inverted) 위반**.
  - 기준 선택자(밝은 크림/유리 표면): `.v9-minimap, .v9-roundbtn, .v9-chiprow, .v9-zone, .v9-iconbtn, .v9-petring, .v105-qtoggle, .v9-infochip, .hm-item, .v9-sheet, .v9-hudmenu, .v9-back, .mbtn.toggle:not(.on), .seg:not(.on), .arc-card, .v9-toast, .cplftue-badge, .v98-map-btn, .v96-hbtn, .v9-act:not(.sub.skill):not(.ctx)`
  - 설계상 진한 딥틸 주 버튼(`.v9-act.sub.skill`, `.v9-act.ctx`, `.arc-play-btn`, `.mbtn` primary 등)은 목록에서 제외.
- `darkmode_safe = metaOk && (dark 설정에서 dark-inverted 0건)`.

---

## 4. 상태(화면)와 스코프

| 상태 | 스코프 루트 | 진입 방법 |
|---|---|---|
| `title` | `#titleScr` | 로딩 완료(`#loading.done`/`FANTASY.ready`) + 주 폰트 대기 후 |
| `first-run` | `#hud`, `#v105Quick` | `CPL.game.creatorDone=true; FANTASY.api.startDirect()` 직후 1.7초 (FTUE 배지 + 튜토리얼 대화 카드 포함, 토스트 정리 전) |
| `main-collapsed` | `#hud`, `#v105Quick` | FTUE/튜토리얼 카드 닫고 FTUE 토스트가 사라질 때까지 대기 |
| `toast` | `#hud`, `#v105Quick` | `CPL.UI.toast('UI 품질 게이트 토스트','good')` 표시 380ms 후 (토스트 × HUD 겹침 결정론 검사) |
| `main-expanded` | `#hud`, `#v105Quick` | `#trToggle` 클릭(우상단 도구 펼침) → `#chipsToggle` 클릭(좌상단 칩 펼침) |
| `hud-menu` | `#hudMenu` | `FANTASY.api.openHudMenu()` (실패 시 `#btnHudMenu`) → `opacity>0.9` 대기 |
| `settings` | `#menuModal` | `FANTASY.api.openMenu()` (실패 시 `#btnMenu`) → `opacity>0.9` 대기 |
| `arcade-hub` | `#arcadeHubModal` | `#btnArcade` → 허브 로드 + `opacity>0.9` → 첫 게임 카드 `.v98-info` 클릭(펼침) |
| `gacha` *(v140 기본)* | `#gachaModal` | `CPL.V96.openGacha()`(hmGacha 클릭 시 실제 경로) → `#gachaModal.open` + `opacity>0.9` + `#gachaGo`·`#v96GachaRates`·`#gachaPreview .gc-pv` 확인 |
| `roadmap` *(v140 기본)* | `#v101Roadmap` | `CPL.V101.openRoadmap('tileking')` → `#v101Roadmap.open` + `opacity>0.9` + `#v101RmBody .v101-rm-map svg` → 마커 hop(320ms)·지도 자동 스크롤 안정 900ms 후 |
| `cafe` *(선택)* | `#cafeUI`, `#toastLayer`, `#v96Retort` | `FANTASY.api.enterCafe()` |
| `cafe-npc` *(선택)* | `#cafeUI`, `#toastLayer`, `#v96Retort`, `#v96Npc` | `cafe` 진입 후 자막 바·받아치기 바를 직접 노출 |
| `rush` *(선택)* | `#arcadePlay`, `#cplFtueTip` | `FANTASY.api.arcadeStart('rush', 1)` + 4.5초 |
| `match3` *(v141 선택)* | `#arcadePlay`, `#cplFtueTip` | `FANTASY.api.arcadeStart('match3', 1)` → `#arcadePlay[data-game=match3].show` + `#match3Hud.on` → 1줄 팁(`#cplFtueTip`, 3.5초) 자동 닫힘 + 1.2초 후 |
| `tileking` *(v141 선택)* | `#arcadePlay`, `#cplFtueTip` | `FANTASY.api.arcadeStart('tileking', 1)` → `#tileHud.on` → 팁 닫힘 + 1.2초 후 |
| `survival` *(v141 선택)* | `#arcadePlay`, `#cplFtueTip` | `FANTASY.api.arcadeStart('survival', 1)` → `#survivalHud.on` → 팁·챕터 배너(`#svBanner.on`) 종료 + 1.2초 후 |
| `aqua` *(v141 선택)* | `#arcadePlay`, `#cplFtueTip` | `FANTASY.api.arcadeStart('aqua', 1)` → 출전 물고기 선택 모달 `#aquaFishPick.open` → `#aqpkGo` 클릭 → `#aquaHud.on` → 팁 닫힘 + 1.8초 후 |
| `arena` *(선택)* | `#hud`, `#arenaUI` | 펫 5종 지급 → `#btnHudMenu`→`#hmArena`→`#cupList [data-cup-go=bronze]`→`arenaState().state==='fight'` 대기 |
| `hud-expanded-ftue` *(v141 선택)* | `#hud`, `#v105Quick` | `first-run` 직후 FTUE 스토리 진행 중(건너뛰기 전) `#trToggle`·`#chipsToggle` 펼침 → `#v96FtueSkip` 행 포함 펼친 카드 측정 → 접힘 복원 |

- `gacha`·`roadmap` 는 v140에서 기본 목록에 편입했습니다(모달 2종 — `390×844` 1화면 유지 + `360×640` 무대 `min-height 232px`·본문 세로 스크롤로 찌그러짐 0).
- `match3`·`tileking`·`survival`·`aqua` 는 v141에서 영구 편입했습니다 — 실제 게임 API(`arcadeStart`)로 입장해 실플레이 HUD(공통 v59 상단 HUD 포함)를 측정합니다. 스코프는 `#arcadePlay`(숨은 다른 게임 HUD 는 `display:none` 이라 자동 제외) + `#cplFtueTip`. 1줄 팁(3.5초)·챕터 배너가 닫힌 뒤 측정합니다.
- `hud-expanded-ftue` 는 실기기 `43895`(펼친 HUD 카드) 재현 상태 — FTUE 스토리를 건너뛰기 **전에** 카드를 펼쳐 목표 행 + `#v96FtueSkip`(건너뛰기 칩) + `#v103PubPill`·`#coinChip` 을 함께 측정합니다. 측정 후 카드를 접어 기존 `main-*` 흐름을 방해하지 않습니다.
- 화면 전환은 실제 게임 API/버튼으로 하며, 모달·드로어는 `opacity>0.9` 까지 기다린 뒤 측정합니다.
- `cafe`·`rush`·`arena`·미니게임 4종은 3D 씬 부하가 커서 저사양 컨테이너에서 불안정·느림 → **기본 목록에서 제외**하고 `GATE_STATES` 로 선택 실행합니다.

---

## 5. 측정 환경 메모

- **Chromium**: Playwright Chromium(헤드리스, SwiftShader) — `--no-sandbox --enable-unsafe-swiftshader --use-gl=angle --use-angle=swiftshader --disable-gpu-watchdog --disable-dev-shm-usage --mute-audio`.
- **Google Fonts 차단**: `fonts.googleapis.com` / `fonts.gstatic.com` 요청은 빈 CSS 로 응답합니다(네트워크 지연으로 DOMContentLoaded 가 멈추는 것을 방지).
  주 UI 폰트 **`YGJalnan`(여기어때 잘난체)** 은 `style-v109-clean.css` 의 `@font-face`(jsdelivr)를 그대로 쓰고, 로딩 완료까지 `document.fonts.check('12px YGJalnan')` 로 최대 8초 기다립니다.
- **타이머**: Playwright 드라이버가 바빠져도 멈추지 않도록 대기는 Node 타이머 기반, `evaluate`/`waitForFunction`/`close` 는 각각 타임아웃 레이스가 걸려 있습니다.
- **결정론**: FTUE 토스트가 사라진 뒤 `main-*` 측정, 토스트 전용 상태는 직접 띄워 측정. 모달은 opacity ≥ 0.9 대기.
- **부팅 타임아웃**: `loading.done`/`FANTASY.ready` 최대 150초.

---

## 6. 배포 전 적용 규칙

1. 후보 빌드(로컬 서빙 또는 배포 후 라이브 URL)에 `node tests/ui-box-gate.js` 를 **반드시 1회** 돌린다.
2. SUMMARY 5수치를 완료 보고에 그대로 적는다:
   `overlap_pairs: N · clip_violations: N · padding_violations: N · icon_ratio_violations: N · darkmode_safe: true/false`
3. **exit 0 이 아니면 배포하지 않는다.** (1건이라도 있으면 차단)
   기준선(`docs/UI-QA-GATE-BASELINE.md`)의 잔여 위반은 다음 UI 수정 라운드에서 항목별로 0으로 수렴시킨다.
4. 게이트가 잡은 위반은 `kind` 와 요소명으로 위치를 바로 알 수 있으므로, 수정 대상 CSS/선택자는 `docs/UI-QA-GATE-BASELINE.md` 의 요소 표를 본다.
5. 이 게이트는 **새 파일만** 추가합니다(`main`·기존 CSS/JS 무접촉). 브랜치 `dev/pickle-v135-ui-qa-gate` 를 통합할 때 충돌은 없습니다.

---

## 7. 유지보수 메모 (한계)

- **v141 게이트 판정 정밀화 (판정 완화 아님 — 셀렉터/토폴로지 버그 분리)**:
  - **칩 토큰 매칭**: 기존 `[class*="tag"]` 이 `v96-stage`·`m3-stage`·`gacha-stage` 같은 스테이지 컨테이너까지 칩으로 오탐하던 것을 클래스 토큰이 `chip|badge|pill|tag` 로 **끝나는** 요소만 칩으로 판정하도록 수정 (`ac-chip`·`v96-tag`·`sk-stage-tag`·`v96-ftuechip`·`aq-pill` 은 칩, `v96-stage` 는 칩 아님).
  - **배경 팬 제외**: 화면 전체를 덮는 비인터랙티브 배경 레이어(미니게임 `.v96-screen` — 보이는 면적 ≥ 뷰포트 90%)는 독립 UI 박스가 아니라 배경이므로 겹침 쌍에서 제외(자식 요소는 그대로 검사).
  - **원형 아이콘 버튼 목록**: `.v59-back`·`.v59-more`(32px 원) · `.v96-tkbtn`(타일킹 도구 4종 32px 원) · `.m3-help-btn`(30px 원)을 `CIRC` 에 추가 — 버튼 9/14 안여백 대신 원형 아이콘 비율 60~66% 규칙으로 판정.
  - **게임 보드 조각**: `.m3-cell`·`.m3-tile`(매치-3 젤리 셀)은 UI 버튼 박스가 아닌 게임 조각이라 버튼 안여백 검사에서 제외.
  - **v59 공통 HUD `aria-hidden` 수정**: `#v59Hud` 가 보이는 동안에도 `aria-hidden="true"` 로 남아 스크린리더·게이트에서 숨김 처리되던 실제 버그를 고쳐(`V59.show/tick/hide`) 표시 중에는 `false` — 이제 v59 상단 HUD(뒤로가기·칩·슬롯·부스트)까지 전부 검사됩니다(rush 포함).
- **미니게임 4종 0건 마감 (v141)**: `style-v141-minigame-zero.css` — ① v59 `▾` 아이콘 20px(32px 원의 62.5%) ② v59 칩 안여백 5/10·`line-height 1.25`·높이 30px(아쿠아 전용 `0 7px` 덮어쓰기 포함) ③ 아쿠아 하단 알약 버튼 2종(`.aq-pill` — 칩 규격 5/10·1.25, 32px 슬림 높이 유지).
- **실기기 43895 펼친 HUD 카드 (v141)**: `style-v141-minigame-zero.css` 후반부 — ① 헤더 행(`.v9-chiprow`)의 v134 크림 배경을 펼침에서 투명 처리해 카드(`.v9-tl-col`) 20px 둥근 모서리가 사방 그대로 보이게 + `#hudTL` 상단 `max(24px, env(safe-area-inset-top)+8px)` ② 그리드 `column-gap 8px` + 목표 행 flex 분리(`min-width:0`, 말줄임) + `#v96FtueSkip/#v96FtueResume` 를 옅은 틴트 슬림 칩(11px·7/10·999px)으로 축소 + `V96.refreshFtue` 가 목표 문장을 `UI.objectiveText()`(①~④ 간결 표기)로 통일 ③ `#v103PubPill` ↔ `#coinChip` 8px 이상 이격(≤380px 에서는 두 줄 분리·`row-gap 8px`). `#coinChip` 아이콘은 v118 원안 14px 복원.
- **보물 뽑기 360×640 (v140)**: `style-v140-gacha-360-scroll.css` — `.gacha-body` 는 세로 스크롤(`overflow-y:auto`), 자식은 `flex:0 0 auto`, `#gachaStage` 는 `min-height:232px` 보장. `390×844` 은 스크롤 없이 기존 1화면 그대로. 게이트에 `gacha`·`roadmap` 상태를 기본 편입해 360×640 에서도 `clip/padding/overlap/icon` 0 을 영구 검증합니다.
- **clip 검사**는 `overflow: hidden|clip` 축만 측정합니다(`auto/scroll` 스크롤 컨테이너와 `overflow: visible` 장식 넘침 제외). 글자가 부모 밖으로 보이지만 클립되지 않는 경우는 `overlap_pairs`/안여백으로 별도 확인합니다. (?v=181: `overflow: hidden auto` 같은 shorthand 문자열을 통째로 검사해 스크롤 컨테이너를 가짜 clip 으로 세던 버그를 축별 계산값(`overflowX/overflowY`) 검사로 고쳤습니다) 글자가 부모 밖으로 보이지만 클립되지 않는 경우는 `overlap_pairs`/안여백 쪽에서 잡힙니다.
- **padding 검사**는 실측 잉크 기준이라 CSS `padding` 대신 `flex center` 로 시각 여백을 만든 버튼도 정확히 통과/실패합니다. 텍스트 노드·미디어·`url()` 가상요소 아이콘만 잉크로 셉니다(`box-shadow`, 그라데이션 장식 등은 제외).
- **원형 아이콘 비율**은 현재 구현(`::before` 배경이미지 + `background-size` px / 내부 `img·svg`)에 맞춰져 있습니다. 아이콘 구현 방식을 `mask-image` 등으로 바꾸면 `iconMetrics` 추출부도 같이 갱신해야 합니다.
- 상태별 DOM 클래스/API가 바뀌면 `STATE_SCOPES` 와 패딩 선택자 상수(`.arc-card` 등), 상태 진입 스텝을 갱신하세요.

---

## 8. v142 추가 — 펫 서바이벌·펫 러시 실화면 마감 (`style-v142-sv-rush-clean.css`)

### 8-1. 새 게이트 상태 2종 (`rush-boss` · `survival-boss`)
- `rush-boss`: 펫 러시 진입 → `R.traveled = cfg.length * 0.94` → `#rushBoss.on` 대기 → 측정 (`#arcadePlay` + `#cplFtueTip`).
- `survival-boss`: 펫 서바이벌 진입 → `S.t = 20 · S.preBossWarned = true · S.bossT = 0.05` → `#svBoss.on` 대기 → 측정.
- 기존 `rush` 상태는 **결정론적으로** 콤보 배지(`R.combo = 12 · R.comboT = 8` → `.rush-combo-on`)와 데미지 플로트(`+30 ×3`)를 동시에 띄워 좌상단 토스트 ↔ `←` · 무기 칩 비겹침을 상시 검증합니다(실기기 43916 `#63727`).
- 실행 예: `GATE_STATES=rush-boss,survival-boss GATE_VIEWPORTS=390x844 GATE_SCHEMES=light,dark node tests/ui-box-gate.js`.
- v142 측정 결과(로컬 `?v=181`, 390×844): `arcade-hub` · `survival` · `rush` · `rush-boss` · `survival-boss` × light/dark **전부 PASS(exit 0)** + 360×640 `survival`·`rush` PASS — overlap 0 · clip 0 · padding 0 · icon 0 · darkmode_safe true.

### 8-2. `style-v142-sv-rush-clean.css` 가 고친 것
1. **타이머 ↔ 부제 간격**(서바이벌·러시): `.v59-center gap 4→9px` — 큰 숫자 잉크가 상자 아래로 1.4px 넘쳐 실측 잉크 여유가 1.6px 이던 것을 6.6px 로.
2. **부제 가독성**: 딥틸 글씨 → 웜화이트 `#FCFAF7` + 딥틸 외곽선(어두운 숲 · 밝은 구름 공통).
3. **보스 예고 배너**(`#svBanner.rush/.final`): 한 줄 제목+부제가 0px 간격으로 붙던 것 → 2줄 스택(제목 16px · 부제 12.5px 95%) + 앰버 경고 링 · `·` 구분자 제거.
4. **서바이벌 보스 HP 바**(`#svBoss.on`): 하단 FEVER·HP 바 위에 그대로 겹치던 것(y730~756 ↔ FEVER 727~754) → `bottom: calc(--v59-bot + 53px)` 로 FEVER 위 4px 여유.
5. **러시 보스 HP 바**(`#rushBoss.on`): 상단 부제를 덮던 것(80~91.8px) → `.rush-boss-on` 에서 부제 숨김 + 슬롯 줄 `visibility:hidden`(opacity 0 의 자식이 게이트에 보이던 것 정리) + HP 바 5→8px · 페이즈 칩 화이트.
6. **오락실 허브 펼침 화살표**(`.v120-caret`, 실기기 43910 `#63647`): 민트 원 + 굵은 화살표 → 36×36 투명 히트박스 위 16~18px 선형 chevron(`#0F766E` · `opacity .72` · `2.2px`), 열림 회전 유지.
7. **러시 플로팅 토스트 레이어**(실기기 43916 `#63727`): `top: safe+148px` — 콤보 중 좌측 정렬 토스트가 `←`(y104~136) · 무기 칩(y100~140)을 덮던 것 0px².

### 8-3. 함께 고친 JS (게이트 상태 아님)
- `js/petland-arcade.js` `rushPop`: 게이트 통과 팝(sub 에 `→`)은 이전 게이트 팝(`.cplpop.rush-gatepop`)을 즉시 제거·교체 → `+1 / 분대 6→7 / +3 / 분대 3→6` 수직 쌓임 제거(크리·연쇄 팝은 비간섭).
- `js/petland-arcade.js` `rushStartLv`: 시작 레벨 `stage → ceil(stage/2)` (S.1=1 · S.5=3 · S.10=5 · S.30=15) — 실기기 `#63659` "러시도 처음엔 약하게 시작해야하고".
- 회귀 테스트 `tests/v142-sv-rush-clean.test.js`(41 PASS) · `tests/v127-rush-sv-polish.test.js`(127 PASS) · `tests/v135-juice-sfx.test.js`(72 PASS).

### 8-4. v142 통합 보정 — 펼친 HUD 카드 아래로 필드 토스트 (`style-v142-combat-juice.css` ⑦ · `js/petland-v125-hud.js` `placeFieldToast`)
- 증상: `main-expanded` × 360×640 에서 필드 토스트(`div.v9-toast.good.on`, 예: 모험가 레벨 업)가 펼친 HUD 카드(`.v9-tl-col`)·`#vipChip` 위에 겹쳤다(overlap 2쌍, 2994.1px² · 2653.8px² — 게이트 실측).
- 원인: v118 규칙이 펼침 토스트 layer top 을 `max(24px, safe+10px)+200px = 224px` 로 고정했는데, 지금 펼친 카드는 360×640 **261.5px** · 390×844 **241px** 로 200px 을 넘는다(v141 기준선에서도 동일 — 이번 병렬 머지가 만든 것이 아님).
- 수정: `body.mode-field:not(.chips-collapsed) #hud #toastLayer { top: var(--v142-toast-top, 292px) }` + `petland-v125-hud.js` tick 이 `.v9-tl-col` bottom + 8px(레이드 배너 `#fieldRaidBanner.on` 이 보이면 그 아래)을 `--v142-toast-top` 으로 실측 반영. 360×640 → 294px · 390×844 → 249px.
- 영구 게이트: `main-expanded` 스냅 직전에 `CPL.UI.toast(...)` 를 결정론적으로 띄워 **펼친 카드 × 필드 토스트 0px²** 를 4개 구성(390×844·360×640 × light·dark)에서 상시 검사합니다.
- 동적 요소(등장 애니메이션, 토스트, 카페 보드)로 카운트가 1~2건 흔들릴 수 있습니다. 상태 진입 직후의 안정 대기(`opacity`, 토스트 제거)는 이미 들어 있으나, 새 애니메이션이 생기면 대기를 추가하는 것이 좋습니다.
- 라이브 GitHub Pages 는 쿼리 `?v=133` 도 **현재 `main` 파일**을 서빙합니다. 과거 버전 기준선이 필요하면 해당 커밋의 worktree를 로컬 HTTP 로 서빙해 측정하세요(베이스라인 문서의 SNAPSHOT 표 참고).
