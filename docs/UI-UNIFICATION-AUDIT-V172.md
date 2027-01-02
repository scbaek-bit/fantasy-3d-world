# UI 통일 전수 감사 — v172 병렬 3 (옛 흰/크림 잔재 스캔 & 원신 다크 슬레이트 소탕)

- 기준 커밋: `origin/main` = `bd6f3e2` (`?v=184`)
- 산출물: `style-v172-light-sweep.css` (index.html 최후미 link 1줄) · `tests/v172-light-sweep.test.js`
- 사용자 지시: `"아니 uiux 전면 수정 왜다안해"` / `"싹다 해야제"` (`#71242` · `#71245`) + 실기기 `44614` (`#71324`) · `44616` (`#71335`)
- 스캔 방식: 정적 읽기 전용 (Playwright/Chromium/스크린샷 미사용). CSS 주석 제거 후 규칙 단위 파싱 → `background*` · `--cln-sheet` · `fill` 선언 중 밝은 색(흰/크림/베이지: RGB ≥ 225/210/170 또는 white/cream/ivory/beige 키워드)을 찾아 파일:줄로 기록.

---

## 1. 전수 스캔 범위와 총계

| 구분 | 파일 수 | 비고 |
|---|---:|---|
| `index.html` 정적 `<link rel="stylesheet">` | 69 | 36행~107행 |
| JS 런타임 자동 주입 CSS (`CSS_HREF`, `petland-*.js`) | 17 | `style-v144-aqua-traits` · `v152-fun-loop` · `v152-lastwar` · `v152-myhome-visit` · `v153-aqua-cafe-skins` · `v153-match-tile-skins` · `v153-vs-classic` · `v153-wardrobe` · `v153-world-hub` · `v161-house-interior` · `v163-chest-gothic` · `v163-juice-pack` · `v163-rush-themes` · `v164-rush-44298` · `v168-aqua-roblox` · `v152-dungeon-entrance` · `v152-landscape` |
| **합계 스캔** | **86** | 실제 화면에 로드되는 CSS 전부 |
| 밝은 배경 선언을 가진 규칙 | **1,014건** | 64개 파일에 분포 (22개 파일은 0건) |
| 그중 v169~v171 통일 파일 내부의 밝은 선언 | 8건 | 전부 골드 하이라이트·스파클(의도 보존) |

> 참고: 런타임 `<style>` 주입 중 색상을 직접 덮는 2곳도 함께 확인 — `js/petland-v100.js` `#v100-inline`(`.wild-label`, `#cafeMenuBoard` 크림 `!important`) · `js/petland-life.js` `ct3Style`(`#cafeTop3`·`#cafeMenuBoard`). 둘 다 v172 소탕 CSS가 특이도로 이긴다.

---

## 2. 판정 요약 — 이미 통일된 것 vs 아직 안 된 것

### 2-1. 이미 원신 다크 슬레이트로 통일됨 (v169~v171 · 손대지 않음)

| 화면/요소 | 담당 CSS | 근거 |
|---|---|---|
| 필드 HUD 전체 (`#hud` · `#hudTL/TR` · `#actionCluster` · `#v105Quick` · `#joyBase/#joyKnob` · `#flMini` · `#v153WorldBtn` · 필드 토스트 · 필드 말풍선) | `style-v169-genshin-hud.css` | mode-field 한정 규칙 1,093줄 · `#toastLayer .v9-toast`·`#emoteLayer .bubble3d` 포함 |
| 오션 먹방 HUD (`#v59Hud` · `#aqV168` · `#aqTraitsFx` · `#aqRankMini` · `#aquaHud`) | `style-v169-aqua-genshin.css` + `style-v170-aqua-modals.css` + `style-v171-aqua-root.css` | `#aquaEggModal`·`#v59InfoDrawer`·`#aquaFishPick`·`#aquaRoomModal` |
| 오락실 허브 · 오락실 파크 · 경품 교환소 · 출석/패스/스타터 · 상점 · 미니게임 결과 | `style-v170-genshin-modals.css` | `#arcadeHubModal`·`#cplArcadePark`·`#v96ExchangeModal`·`#v96PassModal`·`#v96LoginModal`·`#v96StarterModal`·`#shopModal`·`#arcadeResult` |
| 월드맵 (`#worldMapModal`) · HUD 미니맵 | `style-v171-hud-map.css` | 340줄 |
| 도감 `#codexModal` · 가방 `#bagModal` · 설정 `#menuModal` · 펫 상태 `#petStatusModal` · 뽑기 `#gachaModal` · 모험가 `#heroModal` · 정산 `#dayReceipt` · 출전 `#svPrepModal` · 강화 상점 `#svShopModal` · 확인 팝 `#resetConfirm` · `#arenaForfeit` · `#mpModal` · `#chatDrawer` · `#hudMenu` · `#cafeUI` 글래스/트레이 · `#poke` · `#v105SkillSheet` · `#v143SkillSheet` · `#v101Roadmap` · `#v153WardrobeModal` · `#v152mhModal` | `style-v171-field-modals.css` | 1,697줄 · 321규칙 |
| `.v9-modal`/`.v96-modal` 토큰 치환으로 자동 다크화 (`#titleResetConfirm` 포함 확인) | `style-v171-field-modals.css` 55~75행 | `--cln-*` 스코프 치환 |

### 2-2. 병렬 1 담당 (이번 소탕 제외 · 무접촉)

| 대상 | 담당 |
|---|---|
| `LAST WAR 강화` 흰 보드·4종 카드 (`.lw-board`·`.lw-card`·`.lw-buy`·`.lw-res-*`) | 병렬 1 (`style-v172-cream-sweep.css`) |
| `#arenaLadder` 결투장 리그 시트 | 병렬 1 |
| `#dungeonUI` · `#dgMapPanel` · `.dg-clear` 카드 | 병렬 1 |
| `#m3HelpSheet` 미니게임 도움말 | 병렬 1 |

### 2-3. 병렬 2 담당 (이번 소탕 제외 · 무접촉)

| 대상 | 담당 |
|---|---|
| 미니게임 4종 HUD/결과창/일시정지/보상 시트 (`#arcadePlay`[data-game] · `#v59Hud` · `#arcadeResult` · `#arcadePause` · `#v59Result` · `#v59InfoDrawer`) — `style-v153-match-tile-skins.css`(match3/tileking 흰 HUD 46룰) · `style-v153-vs-classic.css`(survival 14룰) · `style-v96.css`/`v101-ds`/`v109-clean` 미니게임 규칙 포함 | 병렬 2 (`style-v172-minigame-ui.css`) |

### 2-4. 아직 옛 크림/흰 UI → **이번 v172 소탕 대상 (17계열)**

| # | 화면/요소 | 옛 룩(발견 위치) | v172 소탕 결과 |
|---|---|---|---|
| 1 | 스토리 1~5장 시트 `#v143StoryLayer` + 1줄 요약 카드 `.v143st-mini` | `style-v143-story.css` 31룰 — 오프화이트 `#FCFAF7` 시트 · 흰 카드 · 크림 타일 · 딥틸 버튼 | 다크 슬레이트 시트·골드 림, 타일 카드, 골드 CTA, 크림/골드 텍스트 |
| 2 | 모험가 선택(12클래스) `#creatorScr` | `style-v109-clean.css` 149~211행 — 하늘 그라디언트 `#8FD3F0→#FCFAF7` · 오프화이트 시트 | 스코프 `--cln-*` 다크 치환 + 배경 다크 슬레이트, 골드 CTA |
| 3 | 가로 회전 안내 `#v109Rotate` | `style-v109-clean.css` 1391~1403행 `#FCFAF7` | 다크 배경·골드 아이콘 |
| 4 | 스토리 퀘스트 보상 팝 `#questRewardPop` | `arcade-play.css` 2996~3005 · 3268~3275행 `#FCFAF7` | 다크 슬레이트 + 골드 림·골드 칩 |
| 5 | HUD 편집 바 `#hudEditBar` | `style-v98-hub.css` 470~472 + `v109-clean.css` 344~346행 (`.v9-editbar.glass` → `var(--cln-sheet)` 밝음) | 다크 글래스 + 골드 림, `완료` 골드 CTA |
| 6 | FunLoop 미션/출석 카드 `#flCard` · 황금 리워드 팝 `#flPop` | `style-v152-fun-loop.css` 14룰 `#FFF9EF`·`#F3EDE2`·흰 탭 | 다크 슬레이트·타일·골드 CTA (`#flMini`는 v169 유지) |
| 7 | 마이홈 놀러가기 `#v152mhCtx` | `style-v152-myhome-visit.css` 1~150행 `#FFF8EC` | 다크 슬레이트 칩 + 골드 림 |
| 8 | 마이홈 3D 실내 `#v161HouseInterior` (`44616`) | `style-v161-house-interior.css` 배지·나가기·안내·↺↻·폴백 6룰 `#FFF8EC` | **`rgba(12,20,30,.72)` + 골드 림 `rgba(232,199,122,.46)`** · 하늘/캔버스 무접촉 |
| 9 | 게임 속 세상 `#v153WorldModal` (`44614`) | `style-v168-worldhub-44425.css` 30룰(초록 헤더·흰 카드·크림 셸) + `style-v153-world-hub.css` 12룰 + `v163-audit-polish.css` | **ID 5개 특이도(`#v153WorldModal#v153WorldModal`)로 재정의** — 헤더 투명·골드 라인, 카드 다크 슬레이트, 옷장/닫기 골드 림, 6종 월드 일러스트 무접촉 |
| 10 | 카페 잔여 (`#cafeCook`·`#cafeTop3`·`#cafeMenuBoard`·`#cafePetCard` 자식·`#v96Npc`·`#cafeOrderLayer .co-badge`·`#cafeVip` 반응·`.cafe-tools .cp-btn`) | `style-v144-cafe.css` 26룰 · `v153-aqua-cafe-skins.css` 16룰 · `v119-polish.css` · `arcade-play.css` 2877행 · 런타임 `ct3Style`/`v100-inline` | 전부 다크 슬레이트/타일 + 골드 림·골드 CTA |
| 11 | 결투장 인게임 `#arenaUI #arenaBattle` · 결과 `#arenaResult` · 조이스틱(`mode-arena`) | `style-v117-arena-hud.css`(`--ar-cream #FAF8F4`) · `v118`(rgba 250,248,244) · `v119/v122/v125` · `arcade-play.css` 2879~2925행(결과 카드) | `--ar-*`·`--cln-*` 스코프 다크 치환 + 버튼: 공격=골드 CTA, 기술/회피/돌진/힐/교체=다크 슬레이트+골드 림 · 결과 카드 다크 |
| 12 | 던전 모드 잔여: 조이스틱 · `#v105Quick` · 토스트 | `style-v125-hud.css` 332~335 · `v118` 266~279 · `v122/v143-multiskill` · `v151-dungeon.css` 157행 `#FFF7E6` | `mode-dungeon` 스코프 `--v125-*`/`--u118-*` 다크 치환 + 명시 오버라이드 |
| 13 | 필드 월드 라벨 `.poi-label` `.wild-label` | `style-v109-clean.css` 388~389행 · `style-arcade.css` 67~72행 · 런타임 `v100-inline`(크림 `!important`) | 다크 슬레이트 + 골드 림, `.near`=골드 CTA |
| 14 | 필드 3D 채팅 말풍선 `#v105ChatLayer .v105-chatb` | `style-v105-hud.css` 138~153행 `#FAF8F4` | 다크 글래스 + 골드 이름 |
| 15 | 필드 스킬 레디얼 `#v101Radial` | `style-v101-ds.css` 358~392행 크림 PNG 버튼·`#FFF7E6` 라벨 | 다크 슬레이트 원 + 골드 링·골드 라벨 |
| 16 | 변경권 없음 팝 `.v99-notk` · 전체화면 안내 `#fullscreenNotice` · 전환 커튼 `#v100Curtain` | `style-v98-hub.css` 490~496(`#FFF8E8`) · `v109-clean.css` 146·125행(`var(--cln-sheet)`) | 다크 슬레이트 + 골드 림 · 커튼 `#0B1420` |
| 17 | 비-field 토스트 `#toastLayer` · 비-field 말풍선 `#emoteLayer .bubble3d` · 타이틀 보조 버튼 `#btnTitleReset` | `style-v109-clean.css` 99~104행 · `v144-cafe.css` 36·608행 · `v151-dungeon` · `v148-title-returning.css` 114행 `#FFF6E3` | 다크 글래스 + 골드 림, good/warn 고대비, `#btnTitleReset` 다크 슬레이트+골드 림 |

### 2-5. 의도 보존 (밝은 색이지만 어둡게 덮지 않음)

| 대상 | 이유 |
|---|---|
| 게임 월드·수조 3D 캔버스, `.v161hi-sky`·`.v161hi-canvas`(집 실내 하늘/3D 조명), `.v143st-banner img`(스토리 일러스트) | 장면/월드 자체 색 — 사용자 규칙 |
| `.v153-wh-thumb`·`.v153-wh-emblem`(게임 속 세상 6종 월드 일러스트) | `44614` 지시: "아름다운 6종 일러스트 썸네일만 그대로 보존" |
| 스위트 팡팡·타일 트리오 보드 타일/사탕(`.m3-cell`·`.pd-board` 등), `.lw-*`(병렬 1) | 보드 자체 색 + 병렬 1 담당 |
| 골드 CTA 그라디언트·스파클/불꽃 하이라이트(v169~v171 내부 8룰 포함) | 원신 톤의 골드 포인트 |
| 로딩 스플래시 `#loading`(`#0D454C` 딥틸 → v145-loading 이 v109 규칙을 이미 덮음), 오프닝/컷신(v146 다크), 타이틀 딥틸 주 버튼 `#btnStart` | 이미 다크 브랜드 톤 |

---

## 3. `44614` `#v153WorldModal` — 왜 v171 규칙이 안 보였나 (조사 기록)

- **사실 1**: 라이브 `index.html` 106행에 `style-v171-field-modals.css?v=184` 로드, 라이브 CSS에 `#v153WorldModal` 규칙 32건 존재 (로컬 `bd6f3e2`와 diff 0).
- **사실 2**: `style-v171-field-modals.css` 1130행 셸 규칙의 특이도는 접두사 `:not(#v170ga)#b#c`(ID 3) + `#v153WorldModal`(ID 1) = **ID 4** 로, `style-v168-worldhub-44425.css` 의 `#v153WorldModal#v153WorldModal`(**ID 2**)보다 높다. jsdom 캐스케이드 계산에서도 v171 값(다크 슬레이트)이 이겼다.
- **사실 3**: 그런데도 실기기 `44614` 스크린샷은 v168 룩(초록 헤더·흰 카드·크림 셸) 그대로였다. 라이브 v171 CSS `last-modified: 2027-01-02 06:40:46 GMT`, `cache-control: max-age=600` — 배포 직후 10분 캐시 창과 스크린샷 시각(3:53 KST)이 겹친다. 기기 WebView/브라우저 캐시 또는 배포 반영 찰나일 가능성이 높다(헤드리스 Chromium 라이브러리 부재로 기기 재현은 못 함 — 미확인으로 기록).
- **대응**: `style-v172-light-sweep.css`(index **최후미** 링크, v171 뒤)에서 `#v153WorldModal#v153WorldModal`(**ID 2 + 접두사 3 = ID 5**)로 셸·헤더·옷장·닫기·그리드·카드·태그·현재·이름·소개·하단을 다시 명시. 로드 순서·캐시로 v171이 밀려도 v172 파일 하나만 도착하면 100% 다크 슬레이트가 된다. 월드 일러스트(`.v153-wh-thumb`·`.v153-wh-emblem`)는 선택자 자체를 만들지 않아 무접촉.

---

## 4. 새 CSS 구조 (`style-v172-light-sweep.css`)

- 공통 토큰 `--v172ls-*` (v170/v171과 동일 값): 슬레이트 `rgba(16,24,38,.94)` · 타일 `rgba(30,44,68,.86)` · 림 `rgba(232,199,122,.48)` · 크림 `#F5ECD6` · 골드 `#FFE27A` · 골드 CTA `#FFE58C→#F3C65B→#D9A23C` + 잉크 `#231A08`.
- 모든 규칙 접두사 `html body:not(#v172la):not(#v172lb):not(#v172lc)` (ID 3) → 기존 Clean UI(0~1 ID)·런타임 `<style>`(0 ID)를 확실히 이김. v171 대상과는 겹치지 않음. `#v153WorldModal`만 ID 2회 중첩(ID 5).
- `backdrop-filter: none !important` 전 대상(모바일 60fps), 4px 골드 스크롤바(`rgba(232,199,122,.40)`).
- 레거시 토큰 스코프 치환: `#creatorScr`·`#arenaUI #arenaBattle`·`#arenaUI #arenaResult` 의 `--cln-*`, `body.mode-dungeon` 의 `--v125-*`/`--u118-*`.
- 규칙 314개 · tested by `tests/v172-light-sweep.test.js` (jsdom 전 셀렉터 0-hit 0).

---

## 5. 검증

- `node tests/v172-light-sweep.test.js` — PASS/FAIL 결과는 커밋 보고 참조 (jsdom 매칭 314/314, 토큰·접두사·보존 경계·44614/44616 값 단언).
- 기존 v171/v170/v169/v168 테스트의 index 링크 꼬리 단언은 새 최후미 link 1줄 반영으로만 최소 수정 (v171 선례와 동일).
- 실기기 픽셀 검수는 스샷 생략 지시에 따라 미수행(통합 배포 후 실기기 몫).
