# 🏆 v167 병렬 3 — 결투장 승리 연출 완치(F1·F2·F3) + 360×640 필드 겹침(F5)

- **베이스**: `origin/main` 로컬 = `e370f3b` (`?v=169`) · **브랜치**: `dev/pickle-v167-arena-f5` · **워크트리**: `/workspace/work-v167-arena-f5`
- **감사 근거**: `/workspace/v167-audit/REPORT.md` §4 P1 4건(F1·F2·F3·F5) — 푸시 없음, 로컬 커밋만.
- **커밋**: `04a620c` (코드·테스트·해시 핀) · 이 문서·v155 허용목록은 후속 커밋.

---

## 1) F1 — `승리!` 배너 ↔ `ROUND 1` 칩 · HP 카드 겹침

- **원인**: `style-v92.css` `.arena-vfx.win .avf-emblem{ top:22%; font-size:64px }` / `.avf-sub{ top:31% }` 고정 + 미디어쿼리 없음. `#arenaBattle .arena-top`(트레이너·ROUND·HP 카드)이 `top 50~147px(844×390)` / `88~185px(360×640)` 대역.
- **수정** (`style-v92.css:307-322`):
  - 기본(세로): `.avf-emblem` `top:27%` · `font-size:56px`, `.avf-sub` `top:37%` · `14px`.
  - `@media (orientation:landscape) and (max-height:500px)`: `emblem top:25% · 40px / sub top:34% · 12px`.
  - `@media (orientation:portrait) and (max-height:700px)`: `emblem top:26% · 50px / sub top:36% · 13px`.
  - `html body #arenaUI:has(#arenaVictoryFx.on) .arena-top{ opacity:0 !important; transition:none !important; pointer-events:none !important; }` — 승리 배너가 뜨는 순간 상단 전투 HUD 즉시 페이드아웃(전환 중 겹침도 0). `.arena-top` 복귀는 `.16s` 전환.
- **실브라우저 실측** (헤드리스 Chromium SwiftShader · 2× DPR · `tmp-v167-arena-f5/probe.js`):

| 뷰포트 | 배너 최대 박스(emblem, peak) | VICTORY(sub, peak) | 나가기(exit) | 연승(streak) | 겹침 |
|---|---|---|---|---|---|
| 844×390 | `[374.7, 62.8, 94.5, 57.4]` | `[383.7, 121.5, 76.7, 19.8]` | `[12,10,87,38]` | `[727.1,10,104.9,38]` | **0px²** (배너·sub ↔ exit·streak·상단 HUD 모두 0; `.arena-top` opacity 0) |
| 360×640 | `[118.9, 129.9, 122.1, 78.2]` | `[135.1, 218.3, 89.8, 22.4]` | `[12,48,84,38]` | `[249.4,48,98.6,38]` | **0px²** (배너 하단 208 / sub 하단 240 < 승리 펫 상단 ≈270) |

- 스크린샷: `tmp-v167-arena-f5/final/arena-win-0.png`, `arena-win-1.png` (844×390) · `arena-win-0-360x640.png`, `arena-win-1-360x640.png`, `arena-win-1-360x640-dark.png`.

## 2) F2 — 승리 순간 거대 저폴리 파편이 카메라를 가림

- **원인**: `finishArena` 승리 폭죽 `Ar.fx.burst(rand(-4,4), 2.2~3.6, rand(-4,4), { count:20, size:0.36 })` ×10 → `makeFx3D.burst` → `fx3dLpBurst` 가 `LP.sparks size 0.75`(× rand 0.7~1.35 ≈ 1.0m = 2m급 Octahedron)로 변환.
- **수정** (`js/petland-world.js`):
  - `fx3dLpBurst(scene,x,y,z,color,k,sizeOpt)`: 7번째 인자 `sizeOpt` — 커스텀 `0.1~0.4` 클램프, smoke 도 `min(0.5, sz*2)`; **미지정 시 기존 0.75 유지** (다른 필드/전투 연출 무변).
  - `fx3dLpBudget(..., sizeOpt)` → 전달 · `makeFx3D.burst` 가 `o.lpSize` 를 전달(기본 null).
  - `finishArena` 승리 분기(`:4124`): `lpSize: 0.18` · 반경 `±2.6m` · 높이 `2.1~3.4m` · 10회 유지. `fx3dMat` `THREE.NormalBlending` 유지(v166 화이트아웃 회귀 0).
  - v163 `arenaWinBurst`(sparks 0.17/0.15 · debris 0.11)와 크기 통일.
- **런타임 실측** (`LowPolyVFX.sparks` 래핑):
  - 360×640 dark 승리: 승리 대역(|x|≤2.6, y 2.1~3.4) 버스트 **fwinCalls 3 · sizes `[0.18]` · max 0.18 · >0.3 0건**.
  - 844×390 light 승리: 동일 **fwinCalls 3 · `[0.18]` · max 0.18 · >0.3 0건**. (승리 창 전체 `winSparkSizes [0.18, 0.17, 0.15]`, `>0.3` 0건. 전투 중 타격 불티의 0.75 3건은 승리 전 연출로 무관.)
  - 변경 전 대비: 승리 폭죽 불티 최대 반지름 0.75×1.35≈1.01m → 0.18×1.35≈0.24m (약 1/4.2).
- 스크린샷: 위 `arena-win-*` — 거대 피라미드 0, 작은 색종이·불티만.

## 3) F3 — 저프레임에서 1.4초 승리 연출이 모달에 잘림

- **원인**: `petland.js:614` `dt = min(rawDt, 0.05)` 로 20fps 미만에서 게임 시간이 벽시계보다 느림 ↔ `petland-ui.js` 결과 카드가 `setTimeout(1400ms)`(벽시계).
- **수정** (`js/petland-ui.js:493-536`):
  - `UI.ARENA_WIN_SAFE_MS = 2800`, `UI.ARENA_WIN_POLL_MS = 40` (기존 `ARENA_WIN_SEQ_MS = 1400` 유지).
  - 승리 분기: 첫 타이머 1400ms 후 `waitWinSeq()` 가 `W.arena.winSeq.t >= winSeq.dur(1.4)` 를 확인, 미완료면 40ms 폴링 재예약. 완료 또는 `Date.now()-t0 >= 2800ms` 안전 최대 시 `showArenaResult(res, st, true)`.
  - 중도 이탈(`W.arena.state === 'idle'`)이면 대기 취소. 패배는 기존 1050ms 그대로.
  - `petland-world.js` `ARENA_WIN_SEQ_DUR = 1.4` 불변.
- **실브라우저 실측** (SwiftShader 저프레임):

| 설정 | seqT@modal (수정 전 → 후) | wall ms@modal | made@modal (전 → 후) | 비고 |
|---|---|---|---|---|
| 844×390 light | 0.63 → **1.12** | 1416 → 2919(타이머 지연 포함) | 55 → **67** | 버스트 0·0.34·0.68·1.02 4회 모두 발사 · 2단 점프(0.58~1.06) 완료 후 모달 |
| 360×640 light | 0.68 → **1.35** (안전 2800) | 1542 → 2820 | 55 → **67** | 4버스트 모두 완료 · 2단 점프 완료 후 모달 |
| 360×640 dark | 0.30 → **1.42** (완료) | 1735 → 3142 | 37 → **67** | winSeq 완료(≥1.4) 폴링에서 모달 |

- 스크린샷 프레임: `360x640-dark-arena-win-0..3.png`, `360x640-light-arena-win-0..3.png`, `844x390-light-arena-win-0..2.png`.

## 4) F5 — 360×640 마을 필드 말풍선·라벨·미션칩 충돌

- **원인**: `#flMini`(우상단 `[263.9,216,84.1,26]`)와 `#poke`(`[10.8,236.6,338.4,97.4]`, 온보딩 대화 카드)가 같은 y 대역, 3D 투영 `.wild-label.near`(예 `[205.6,239.9]`)가 둘 위를 지나감.
- **수정**:
  - `style-v152-fun-loop.css:71` — `html body.mode-field:has(#poke.on) #hud #flMini.v152-fl-chip{ display:none !important; }` (기존 v122 `#v105Quick` 숨김과 동일 처리). `#poke.on` 동안 `#poke`·`#pokeNext` ↔ `#flMini` 충돌 원천 제거.
  - `js/petland-ui.js` `UI.updateLabels` — 표시 중인 `#flMini`·`#poke` 사각형을 매 프레임 수집(`_addBlocked`), `place(el,x,y,z,maxD,avoid)` 에서 야생 라벨(`avoid=true`)의 예상 사각형(실측 offsetWidth/Height, +2px 여유)이 교차하면 `opacity:0` 으로 숨김. POI 라벨은 기존 유지.
- **실브라우저 실측** (`360×640` light·dark · 밤 · `fastTravel('meadow')` + `UI.poke` 강제 표시 + 야생 펫 근접 이동):
  - `#poke.on` 상태: `#flMini` computed `display:none`(숨김) → `#flMini` ↔ `#poke`/`#pokeNext` **0px²**. `#poke` 와 교차하는 `.wild-label.near`(강아지·간식 주기 / 토끼·간식 주기) `opacity 0` → **0px²**. HUD 밖 라벨(돼지 `[94,176.1,39.7,18.6]`)은 정상 표시.
  - `#poke` 닫힘 상태: `#flMini` 표시, `#flMini` 와 겹치는 병아리 라벨은 숨김(수정 전 `[262.5,218.3,51.6,18.6]` ↔ `[263.9,216,84.1,26]` 겹침) · 돼지 라벨은 표시 → **0px²**.
  - `pageerror / console.error / 4xx·5xx` 0.
- 스크린샷: `tmp-v167-arena-f5/final/field-360.png` (밤 마을 · 미션 칩+라벨), `field-360-poke.png` (대화 카드 표시 — 미션 칩 숨김·라벨 회피), `field-360-poke-dark.png`, `field-360-night.png`.

---

## 5) 테스트·검증

- 신규 `tests/v167-arena-f5.test.js` — **PASS 40 / FAIL 0** (정적 계약 + jsdom/vm 실행: F3 폴링·안전 2800·idle 취소·패배 1050, F5 HUD 회피 라벨 실행).
- 해시 핀 재계산: `js/petland-world.js` `23521cd7…` → `ed6fa2bd05cc561fb600c810254f2c6337d0d6dd42170793b7f21d95123dd55d` (`tests/v153-mobile-perf.test.js`, `tests/v153-perf-fixes.test.js`).
- `tests/v155-wardrobe-attach.test.js` 허용 목록에 v167 병렬3 소유 파일(`style-v92.css`, `tests/v167-arena-f5.test.js`, `docs/V167-ARENA-F5.md`) 등록.
- `tests/*.test.js` 전수 실행 결과는 최종 보고에 기재.
- `index.html` 무변경(?v=169 유지 · 해시 `893bd79f…`) · `SAVE_KEY/SAVE_VERSION` 불변.
