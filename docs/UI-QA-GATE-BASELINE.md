# 📏 UI 품질 게이트 기준선(Baseline) 리포트 — `?v=133` 라이브 측정 + `?v=133` 스냅샷 대조

> 측정일: **2026-12-31 00:24~00:34 KST** (UTC 2026-12-30 15:24~15:34)
> 게이트: `tests/ui-box-gate.js` (이 브랜치 `dev/pickle-v135-ui-qa-gate`, 베이스 `ebcf3a9`)
> 환경: Node v20.18.1 · playwright-core 1.66.1 · Playwright Chromium rev 1260 (headless, SwiftShader) · `390×844` + `360×640` × `light` + `dark`
> 기본 상태 8개: `title · first-run · main-collapsed · toast · main-expanded · hud-menu · settings · arcade-hub`
> 8회 실행(4설정 × 2대상) 모두 **setupIssues 0 · pageErrors 0**.

## 0. 먼저 — 라이브 `?v=133` URL 이 실제로는 `?v=134` 를 서빙하고 있었습니다

브리프는 `https://scbaek-bit.github.io/fantasy-3d-world/?v=133` 라이브 URL 측정을 요청했지만,
측정 시점에 GitHub Pages `main` 이 **`ebcf3a9 (?v=133)` → `5d7c948 (?v=134)`** 로 전진해 있었고,
GitHub Pages 는 쿼리스트링(`?v=133`)을 파일 경로에 쓰지 않으므로 **그 URL 은 최신 `main`(v134) 파일을 서빙**했습니다.
(라이브 `index.html` 의 `?v=` 는 전부 134, `<meta name="color-scheme" content="light only">` 포함, `style-v134-fixes.css` 로드)

그래서 기준선을 두 갈래로 남깁니다.

| 구분 | 대상 | 실제 콘텐츠 | 비고 |
|---|---|---|---|
| **LIVE (A)** | `https://scbaek-bit.github.io/fantasy-3d-world/?v=133` | `main 5d7c948` = **`?v=134`** | 브리프가 지정한 URL 그대로 측정. GitHub Pages 가 서빙하는 현재 콘텐츠 기준 |
| **SNAPSHOT (B)** | `http://127.0.0.1:8765/index.html?v=133` (`work-v135-ui-qa-gate` = `ebcf3a9`) | **`?v=133` 정확한 스냅샷** | `?v=133` 원본 커밋을 로컬 정적 서빙해 대조 |

`?v=133` 시절의 실제 잔여 위반 목록은 **SNAPSHOT(B)**, 지금 라이브에 남아 있는 위반 목록은 **LIVE(A)** 입니다.
두 표의 차이가 곧 v134 에서 이미 해결된 항목(하단 4버튼 아이콘 비율, `color-scheme` 메타 등)입니다.

---

## 1. 요약 — 설정별 5수치

### (A) LIVE — `https://scbaek-bit.github.io/fantasy-3d-world/?v=133` 실제 서빙 = `?v=134` (`5d7c948`)

| 설정 | overlap_pairs | clip_violations | padding_violations | icon_ratio_violations | darkmode_safe |
|---|---:|---:|---:|---:|---|
| 390×844 · light | **0** | 8 | 102 | 29 | true *(라이트 설정 · 메타 OK)* |
| 390×844 · dark | **0** | 8 | 102 | 29 | **true** *(meta OK · inverted 0 · minLum 0.8)* |
| 360×640 · light | **0** | 8 | 84 | 29 | true *(라이트 설정 · 메타 OK)* |
| 360×640 · dark | **0** | 8 | 84 | 29 | **true** *(meta OK · inverted 0 · minLum 0.8)* |
| **4설정 합계** | **0** | **32** | **372** | **116** | **true** |

### (B) SNAPSHOT — `ebcf3a9` (`?v=133` 정확 원본, 로컬 서빙)

| 설정 | overlap_pairs | clip_violations | padding_violations | icon_ratio_violations | darkmode_safe |
|---|---:|---:|---:|---:|---|
| 390×844 · light | **0** | 8 | 115 | 45 | false *(meta 없음)* |
| 390×844 · dark | **0** | 8 | 115 | 45 | **false** *(meta null · inverted 0 · minLum 0.6)* |
| 360×640 · light | **0** | 8 | 93 | 45 | false *(meta 없음)* |
| 360×640 · dark | **0** | 8 | 93 | 45 | **false** *(meta null · inverted 0 · minLum 0.6)* |
| **4설정 합계** | **0** | **32** | **416** | **180** | **false** |

> `darkmode_safe` 의 `minLum` 은 `colorScheme:'dark'` 에서 측정한 웜크림 표면들의 최소 상대휘도(하한 0.55).
> v133 은 표면 반전은 0건이었고 **`<meta name="color-scheme">` 부재**가 유일한 실패 사유 → v134 에서 메타 추가로 통과.

---

## 2. 상태별 분해 (LIVE v134 · `light`)

### 390×844

| 상태 | overlap | clip | padding | icon | 검사 수(panel/card/btn/chip) | icon 검사 |
|---|---:|---:|---:|---:|---|---:|
| title | 0 | 0 | 2 | 0 | 0/0/3/0 | 0 |
| first-run | 0 | 1 | 2 | 6 | 0/0/1/0 | 11 |
| main-collapsed | 0 | 2 | 4 | 6 | 0/0/1/0 | 11 |
| toast | 0 | 1 | 4 | 6 | 0/0/1/0 | 11 |
| main-expanded | 0 | 1 | 14 | 11 | 0/0/2/4 | 16 |
| hud-menu | 0 | 0 | 28 | 0 | 1/0/9/0 | 0 |
| settings | 0 | 0 | 10 | 0 | 1/0/12/0 | 0 |
| arcade-hub | 0 | 3 | 38 | 0 | 1/2/5/11 | 0 |
| **합계** | **0** | **8** | **102** | **29** | | |

### 360×640

| 상태 | overlap | clip | padding | icon | 검사 수(panel/card/btn/chip) | icon 검사 |
|---|---:|---:|---:|---:|---|---:|
| title | 0 | 0 | 2 | 0 | 0/0/3/0 | 0 |
| first-run | 0 | 1 | 2 | 6 | 0/0/1/0 | 11 |
| main-collapsed | 0 | 2 | 4 | 6 | 0/0/1/0 | 11 |
| toast | 0 | 1 | 4 | 6 | 0/0/1/0 | 11 |
| main-expanded | 0 | 3 | 14 | 11 | 0/0/2/4 | 16 |
| hud-menu | 0 | 0 | 28 | 0 | 1/0/9/0 | 0 |
| settings | 0 | 0 | 10 | 0 | 1/0/9/0 | 0 |
| arcade-hub | 0 | 1 | 20 | 0 | 1/1/5/7 | 0 |
| **합계** | **0** | **8** | **84** | **29** | | |

- `dark` 설정(390 dark · 360 dark)의 overlap/clip/padding/icon 수치는 각 뷰포트의 `light` 와 동일했습니다(레이아웃 차이 0, 다크에서도 웜크림 표면 유지).
- padding 개수는 **실패 축(위·아래·좌·우·height·line-height) 단위**입니다. 같은 버튼이 4면에서 걸리면 4입니다.

---

## 3. 남아 있는 위반 목록 — LIVE (`?v=134`, `5d7c948`)

### 3-1. `overlap_pairs: 0` ✅

8상태 × 4설정 전부 **`0px²`** — 독립 HUD/버튼/카드/토스트/퀵슬롯/모달 내부 전쌍 교차 0건.
(토스트 전용 상태 `toast` 포함, `#toastLayer` 토스트가 상단 HUD와 겹치지 않음.)

### 3-2. `clip_violations: 8` (설정당) — 남은 글씨 잘림 5종

| # | 요소 | 글자 | 축 | scroll > client | overflow | 등장 상태(390 / 360) |
|---|---|---|---|---|---|---|
| 1 | `#zoneChipTx` (상단 `광장 · 1일차` 칩) | `광장 · 1일차` | y **+3** | 16 > 13 | hidden | first-run · main-collapsed · toast · main-expanded (양쪽) |
| 2 | `span.vt-tx` (목표 칩 접힘 안내) | `목표 칩에서 언제든 이어서 해요` | y **+3** | 15 > 12 | hidden | main-collapsed (양쪽) |
| 3 | `.v98-badge` 안 `span` (오락실 게임 제목) | `타일 킹` | y **+9** | 22 > 13 | hidden | arcade-hub (양쪽) |
| 4 | 〃 | `아쿠아 먹방` | y **+9** | 22 > 13 | hidden | arcade-hub (390만 — 360은 카드가 덜 보임) |
| 5 | 〃 | `펫 러시` | y **+9** | 22 > 13 | hidden | arcade-hub (390만) |
| 6 | `#v103PubPill` (공용 방 알약) | `공용 1번 · 2/8` | x **+8** | 88 > 80 | hidden | main-expanded (360만) |
| 7 | `#questText` (목표 칩) | `④ 오락실·던전` | x **+21** | 72 > 51 | hidden | main-expanded (360만) |

- 390 설정: 1(×4) + 2 + 3·4·5 = **8** / 360 설정: 1(×4) + 2 + 3 + 6 + 7 = **8**
- 특히 **오락실 게임 제목 `span.v98-badge`**(font-size 16px, box height 13px, overflow hidden)는 글자 아래 9px가 잘리는 상태입니다.

### 3-3. `padding_violations` — LIVE v134 고유 요소 28개 (390 102 / 360 84)

아래는 4설정에서 관측된 **고유 요소별 실패 축** 목록입니다(실측 < 최소, ±1px 허용오차 적용 후).

**panel (모달 패널 — 상하 14 / 좌우 16)**

| 요소 | 실패 축 |
|---|---|
| `div.v9-sheet.glass.wide` (오락실 허브) | left 13<16 · right 13<16 · top 11.2<14 |
| `#hudMenu.v9-hudmenu.glass.open` (전체 메뉴) | left 11<16 · right 11<16 · top 12<14 |
| `div.v9-sheet.glass.narrow` (설정) | right 13<16 *(우상단 닫기 버튼이 우측 16px 안쪽에 못 들어옴)* |

**card (일반 카드 — 상하 10 / 좌우 12)**

| 요소 | 실패 축 |
|---|---|
| `section.arc-card.v98-row.g-tileking` (펼침 카드) | left 6<12 · right 6<12 · top 2<10 |
| `section.arc-card.v98-row.g-aqua` (다음 카드) | left 6<12 · right 6<12 · top 2<10 · bottom −368.6<10¹ |

¹ 펼쳐진 카드 내부 스크롤/클립 잉크가 카드 하단을 넘어가며 기록된 축(카드 `padding:6px` 자체는 좌·우·상에서 이미 탈락).

**button (버튼 — 상하 9 / 좌우 14 / 높이 ≥ 38)**

| 요소 | 실패 축 |
|---|---|
| `#hmClassSwitch` · `#hmMap` · `#hmGacha` · `#hmMulti` · `#hmHero` · `#hmArena` · `#hmRank` · `#hmHudEdit` (`.hm-item` 전체) | top 5<9 · bottom 5.6<9 · left 8<14 *(우측은 14 이상인 항목도 있음)* |
| `button.arc-play-btn.v98-play` (`바로 플레이`) | height 34<38 · top 6.5<9 · bottom 7.5<9 |
| `button.v98-map-btn` (`전체 지도`) | height 34<38 · top 7.3<9 · bottom 7.8<9 |
| `#v105QToggle.v105-qtoggle` (퀵슬롯 토글) | height 34<38 · top 6<9 · bottom 6<9 · left 8<14 |
| `#titleMusic.gds-icon-button` (타이틀 사운드) | left 12<14 · right 12<14 |
| `#pokeNext` (튜토리얼 확인) | left 12<14 · right 12<14 |
| `button.seg` / `button.seg.on` (그래픽 품질 4분할) | left 9<14 · right 9<14 |
| `#v96FtueResume.v96-ftueresume.glass` (`이어하기`) | height 36<38 *(v133에서는 20px·4면 모두 실패 → v134에서 36px로 개선)* |
| `#menuClose.v9-back` · `#arcadeClose.v9-back` (모달 닫기) | height 32<38 |

**chip (배지·칩 — 상하 5 / 좌우 10 / line-height ≥ 1.25)**

| 요소 | 실패 축 |
|---|---|
| `span.v98-chip.ch-best` (`첫 도전!`) | top −2<5 · bottom −0.2<5 · left 0<10 · right 0<10 |
| `span.v98-chip.ch-star` (`★ 0/90`) | top −2<5 · bottom −0.2<5 · right 0<10 |
| `#v103PubPill.v9-zone.glass.v103-pub-pill` (`공용 1번 · N/8`) | top −0.2<5 · bottom 1.2<5 · right −4/4<10 |
| `#v96StoryChip.v96-storychip.glass.flash` (`오락실 신작 도전`) | top 0.3<5 · bottom 1<5 |
| `#vipChip.v9-infochip.vip.glass` | top −0.2<5 · bottom 1.2<5 |
| `#eventChip.v9-infochip.event.glass` | top −0.2<5 · bottom 1.2<5 |

> `v120-stg` 단계 배지의 `line-height 1.2<1.25` 는 **v134에서 이미 해소**(v133 스냅샷에만 존재).
> `#v96FtueResume` 4면·height 20px 도 v133 스냅샷에서 대폭 실패했으나 v134에서 height 36만 남음.

### 3-4. `icon_ratio_violations: 29` (설정당, 고유 13종) — 원형 버튼 아이콘 60~66% 정중앙

| 요소 | 지름 | 아이콘 | 아이콘 크기 | 비율 | 중심 오프셋 | 판정 |
|---|---:|---|---:|---:|---|---|
| `#chipsToggle.v9-chipbtn` | 38 (일부 34) | `::before` bg 26×26 | 26×26 | **68.4%** (76.5%) | **(+13, +13)** | 비율 초과 + **정중앙 아님** (우하단으로 삐져나옴 — #62322 지적 그대로) |
| `#chatBtn.v9-roundbtn` | 40 | `::before` bg 30×30 | 30×30 | **75.0%** | (0, 0) | 비율 초과 |
| `#codexChip.v9-roundbtn.codex` | 40 | `::before` bg 30×30 | 30×30 | **75.0%** | (0, 0) | 비율 초과 |
| `#petRing.v9-petring` | 40 | `img` 30×30 | 30×30 | **75.0%** | (0, 0) | 비율 초과 |
| `#btnHudMenu.v9-iconbtn.more` | 40 | `::before` bg 30×30 | 30×30 | **75.0%** | (0, 0) | 비율 초과 |
| `#btnArcade.v9-iconbtn.arcade` | 40 | `::before` bg 30×30 | 30×30 | **75.0%** | (0, 0) | 비율 초과 |
| `#btnArena` · `#btnCafe` · `#btnBag` · `#optFullscreenTop` · `#btnMenu` (`.v9-iconbtn`) | 40 | `::before` bg 30×30 | 30×30 | **75.0%** | (0, 0) | 비율 초과 *(main-expanded에서만 노출)* |

- **v134에서 해소됨**: 하단 액션 4버튼은 v133 스냅샷에서 실패(`#btnAttack 95.8% · #btnSkill 86.1% · #btnDodge 95.2% · #btnJump 80.8%` → 45건)했으나 v134 에서 60~66% 로 조정되어 **LIVE 목록에서 사라짐**.
- 반대로 상단 원형 버튼들(40px 원 안에 30px 아이콘 = 75%)과 `#chipsToggle`(68.4% + 13px 치우침)은 아직 남아 있습니다.

### 3-5. `darkmode_safe: true` ✅ (LIVE v134)

- `<meta name="color-scheme" content="light only">` 존재 ✅
- `colorScheme:'dark'`에서 웜크림 표면 82개(390) / 78개(360) 검사 → **어둡게 반전 0건**, 최소 상대휘도 **0.8** (하한 0.55).
- v133 스냅샷은 메타 태그가 없어 `darkmode_safe:false` (표면 반전 0건, minLum 0.6) → v134에서 해소.

---

## 4. `?v=133` 스냅샷 (`ebcf3a9`)과의 차이 요약

| 항목 | v133 스냅샷 (390/360) | v134 라이브 (390/360) | 변화 |
|---|---|---|---|
| overlap_pairs | 0 | 0 | 동일 |
| clip_violations | 8 / 8 | 8 / 8 | 동일 항목 (zoneChipTx·vt-tx·아쿠아 제목 3종·PubPill·questText) |
| padding_violations | 115 / 93 | 102 / 84 | 13 / 9 감소 (`#v96FtueResume` 4면+height20→height36, `v120-stg` line-height 등) |
| icon_ratio_violations | 45 / 45 | 29 / 29 | 16 감소 (하단 4버튼 60~66% 적용) |
| darkmode_safe | **false** (meta 없음) | **true** (meta 있음, minLum 0.8) | `#62322` 다크모드 차단 해소 |

v133 스냅샷의 추가 padding 위반(고유): `#v96FtueResume` (`height 20<38`, top 1.8 / bottom 2.3 / left 7 / right 7 → v134에서 height 36만 남음), `button.v120-stg.cur`·`.lock` (`line-height 1.2<1.25` → v134에서 해소), `section.arc-card.v98-row.g-rush` (card, left 6 / right 6 / top 1.9). 그 외 나머지는 §3-3 의 LIVE 목록과 동일합니다.

---

## 5. 참고 — 선택 상태(`cafe`, `rush`, `arena`) 개발 중 관측 (v133 스냅샷·로컬, 비기본 목록)

기본 게이트 목록에는 3D 부하가 큰 3화면을 넣지 않았습니다(선택 실행: `GATE_STATES=cafe,rush,arena`). 참고용 관측:

- **cafe** (390×844 light, v133): overlap 0 · clip 0~1 · **padding 29~30** — `#cafeExit` right 12<14, `#cafeTop3More` height 28 / top 4 / bottom 5 / left 9, `button.ct3-card.atk/.spd/.candy` top 6 / left·right 7.2, `span.ct3-badge` left 3.2·line-height 등.
- **rush** (펫 러시, v133): **overlap 2** — `span.v59-slot.wpill × #cplFtueTip` **969.8px²**, `span.v59-slot.wpill × span.cplftue-tip-tag` **249.3px²** (첫 진입 팁이 무기 퀵슬롯을 덮음) · clip/padding/icon 0.
- **arena** (결투장, v133): 펫 5종 지급 후 브론즈 컵 진입 시 padding 4 (`#arenaExit.v9-back` height 32·top 6·bottom 7·right 10), icon 2 (`#arenaSkill` 32/56=**57.1%**, `#arenaDash` 28/54=**51.9%**). 펫 지급 전 사다리 화면에서는 `#arenaLadder` **x+42** clip + padding 25 (`span.ac-chip.pet` 등) 관측.
  이 컨테이너(SwiftShader·가변 메모리)에서는 결투장/펫 러시 씬이 수십 초간 메인 스레드를 막아 게이트가 불안정할 수 있어 기본 목록에서 제외했습니다.

---

## 6. 재현 명령 · 산출물 위치

```bash
# (A) LIVE — ?v=133 URL (측정 시점 실제 서빙 = v134)
GATE_URL="https://scbaek-bit.github.io/fantasy-3d-world/?v=133" \
  GATE_VIEWPORTS=390x844 GATE_SCHEMES=light GATE_JSON=tmp/live-390-light.json node tests/ui-box-gate.js
# … 390 dark / 360 light / 360 dark 동일 (설정별 분리 실행)

# (B) SNAPSHOT — ebcf3a9 (?v=133) 로컬 서빙
(cd /workspace/work-v135-ui-qa-gate && python3 -m http.server 8765 --bind 127.0.0.1 &)
GATE_URL="http://127.0.0.1:8765/index.html?v=133" \
  GATE_VIEWPORTS=390x844 GATE_SCHEMES=light GATE_JSON=tmp/v133-390-light.json node tests/ui-box-gate.js
```

이번 측정 원본(작업 워크스페이스 임시 보관):

- LIVE JSON: `/workspace/tmp-v135-gate/live-v134-390-light.json` · `live-v134-390-dark.json` · `live-v134-360-light.json` · `live-v134-360-dark.json` (+ 같은 이름 `.log`)
- SNAPSHOT JSON: `/workspace/tmp-v135-gate/v133-390-light.json` · `v133-390-dark.json` · `v133-360-light.json` · `v133-360-dark.json` (+ `.log`)
- 게이트 정의·기준·허용오차: [`docs/UI-QA-GATE.md`](UI-QA-GATE.md)

다음 UI 수정 라운드에서는 이 목록(클립 5종·패딩 28요소·아이콘 13종·다크 0)을 0으로 수렴시킨 뒤,
`node tests/ui-box-gate.js` 가 **exit 0** 인 빌드만 배포합니다.
