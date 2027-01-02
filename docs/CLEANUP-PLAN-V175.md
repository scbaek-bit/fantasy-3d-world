# 🧹 v175 병렬 3 — 런타임 JS 번들 대통합(113 → 36) + 성능 긴급 패치(blur 0 · DPR 충돌 제거)

> 브랜치 `dev/pickle-v175-js-bundle` · 베이스 `origin/main` = `24a1b36` (`?v=178`)
> 검증: 순수 Node 정적 검사 + `node --check` + `tests/v175-js-bundle.test.js` (Playwright/Chromium/스크린샷 0)
> 작성: 2027-01-02

## 0. 한눈 요약

| 항목 | 전 (`?v=178`, 24a1b36) | 후 | 변화 |
|---|---:|---:|---:|
| `index.html` 런타임 `<script src>` | **113** (lib 4 + kk-pack 1 + js 108) | **36** (lib 4 + kk-pack 1 + js 31) | **-77 (-68%)** |
| js 요청 수 | 108 | 31 (번들 11 + 단독 20) | -77 |
| js 디스크 파일 수 | 109 (+동적 1 = 110) | 32 (단독 20 + 번들 11 + 동적 aqua-traits 1) | 병합 원본 88개 삭제 |
| 런타임 스크립트 총 바이트 | 12,397,924 B | 12,415,214 B | +17,290 B (마커·헤더 0.14%) |
| 런타임 스크립트 gzip 합계 | 4,049,820 B | 4,009,293 B | **-40,527 B** (요청 77회분 헤더·중복 gzip 오버헤드 제거) |
| CSS `backdrop-filter` 활성 blur/var | ~250선언 | **0** (전부 `none`) | 안드로이드 WebGL 풀스크린 블러 readback 제거 |
| CSS `blur(` 리터럴(주석 포함) | 302+ | **0** | `grep -o 'blur(' *.css` = 0 |
| `setPixelRatio(RUSH_V173_MIN_DPR)` 프레임당 강제 상향 | 매 프레임 | **0** (제거) | lowspec DRS 와 충돌·캔버스 재할당 제거 |
| `startSurvival` 안드로이드 mid DPR 상한 | `dprCap`(최대 2.25) | **min(dpr, 1.5)** | 발열·프레임 보호 |

## 1. JS 번들 매핑 (원본 → 번들, index 연속 순서 그대로)

각 번들 상단 배너 + 각 원본 앞 `/* ─── [i/n] 파일명 ─── */` 마커, 청크 경계마다 `\n;\n` 안전 구분자(세미콜론 누락 파일 대비). **원본 텍스트는 1바이트도 변경하지 않고 순서대로 Concat** (마커·구분자·헤더만 추가). 번들 11개 전부 `node --check` PASS, 청크 sha256 고정.

| 번들 파일 | index 위치 | 원본 n | 원본 바이트 | 번들 바이트 | 원본 파일 (순서 그대로) |
|---|---|---:|---:|---:|---|
| `js/bundle-v170-shell.js` | #9 | 3 | 18,975 | 20,068 | petland-v170-active-mode, petland-fullscreen, petland-frontend |
| `js/bundle-v121-perf.js` | #11 | 3 | 101,400 | 102,447 | petland-v121-monsters, petland-lowspec, petland-perf-hud |
| `js/bundle-v153-155-world.js` | #14 | 7 | 289,360 | 291,322 | v153-mobile-perf, v153-perf-fixes, v153-kaykit-catalog, v153-world-hub, v153-kaykit-worlds, v153-wardrobe, v155-wardrobe-attach |
| `js/bundle-v92-153-legacy.js` | #18 | 5 | 311,534 | 315,933 | v153-vs-classic, v153-match-tile-skins, v153-aqua-cafe-skins, petland-life, petland-v92 |
| `js/bundle-minigames-v92-151.js` | #20 | 9 | 512,015 | 519,352 | petland-match3, petland-suika, petland-mole, petland-wild-v93, petland-v93, petland-v94, petland-v95, petland, petland-v151-dungeon-ui |
| `js/bundle-v96-mega.js` | #21 | 15 | 564,408 | 570,601 | v96-core, v96-fx, v152-lowpoly-vfx, minigame-motion, v96-games-a, v96-games-b, match3-rescue, v96-meta, v96-codex, v96-boss, story-ai, v96-characters, cinematic, v96-onboarding, v96-title |
| `js/bundle-v98-101-hub.js` | #22 | 6 | 267,004 | 271,695 | v98-hub, v100, v101-games, v101, content, campaign |
| `js/bundle-v105-168-systems.js` | #25 | 10 | 436,018 | 442,627 | v168-aqua-roblox, v105, wss-mp, v107, v110, haptics, onboarding, retention, ranking, arcade-park |
| `js/bundle-v114-125-hud.js` | #26 | 6 | 23,959 | 25,553 | v114-wire, v118-hud, v119-hud, v121-ui, v124-chibi, v125-hud |
| `js/bundle-v134-163-fx.js` | #27 | 14 | 469,695 | 477,286 | v134-weapons3d, v143-vfx, v144-true3d-vfx, v148-ult-cinema, v143-skills, v169-genshin-hud, v143-story, v143-opening, v144-survival-evo, v145-title-emblem, v161-house-interior, v152-safezone-bgm, v163-chest-rush-themes, v163-juice-pack |
| `js/bundle-v152-163-field.js` | #29 | 10 | 546,567 | 554,819 | v152-dungeon-entrance, v152-sfx-juice, v152-village-expand, v152-myhome-visit, v152-lastwar, v152-fun-loop, v152-landscape, v161-char-anims, v161-skill-icons, v163-village-life |
| **합계** | | **88** | **3,540,935** | **3,591,703** | 원본 88파일 삭제 |

### 1-1. 단독 유지 20개 (코어·동적 주입·최신 모듈)

`js/audio.js` · `js/petland-sakuga-vfx.js` · `js/petland-data.js`(테스트가 직접 read) · `js/petland-world.js` · `js/petland-hero.js` · `js/petland-dungeon.js` · `js/petland-arcade.js` · `js/petland-ui.js` · `js/petland-arcade-ui.js` · `js/petland-pop-text.js`(런타임 동적 `<script>` 주입) · `js/petland-v106-games.js` · `js/petland-v108-aqua3d.js` · `js/petland-cafe-3d.js` · `js/petland-v171-field-life.js` · **`js/petland-v173-zones.js` · `js/petland-v174-zones-fp.js` · `js/petland-v174-zones-meadow.js` · `js/petland-v173-avatar.js` · `js/petland-v173-quest-tame.js` · `js/petland-v174-zones-ruins.js`** (지침대로 v173~v174 최신 모듈은 개별 유지)

- `js/petland-aqua-traits.js` 는 index 미링크 · `petland-v108-aqua3d.js` 가 동적 주입(그대로 유지, 번들 제외).
- `lib/*` 4개 + `assets/kk-pack.js` 는 벤더/에셋이라 무수정 유지.

### 1-2. 새 `index.html` 로드 순서 (36줄)

`lib/three.min.js → GLTFLoader → SkeletonUtils → peerjs.min → assets/kk-pack → audio → sakuga-vfx → data → bundle-v170-shell → world → bundle-v121-perf → hero → dungeon → bundle-v153-155-world → arcade → ui → arcade-ui → bundle-v92-153-legacy → pop-text → bundle-minigames-v92-151 → bundle-v96-mega → bundle-v98-101-hub → v106-games → v108-aqua3d → bundle-v105-168-systems → bundle-v114-125-hud → bundle-v134-163-fx → cafe-3d → bundle-v152-163-field → v171-field-life → v173-zones → v174-zones-fp → v174-zones-meadow → v173-avatar → v173-quest-tame → v174-zones-ruins`

- 번들을 원본 목록으로 펼치면 기존 113줄과 **배열 100% 일치**(순서·중복·누락 0) — `tests/v175-js-bundle.test.js` [A].
- 캐시버스터는 기존과 동일하게 `?v=178` 유지(통합 배포 때 일괄 승격).
- 전 원본이 IIFE 래핑(최상위 `let/const` 0 — `petland-arcade-ui.js` 외)임을 사전 스캔해 top-level 스코프 충돌 없음 확인. 청크 경계 `\n;\n` 으로 ASI 누락 방지.

## 2. 성능 긴급 패치 (사용자 보고 "게임 다느려")

### 2-1. 전 CSS `backdrop-filter: blur(...)` → `none` (제자리 치환, 번들 재생성 없음)
- 대상: 루트 `*.css` 31장 전부(정적 14 + 동적 주입 17). **활성 선언 870개 전부 `none`** (치환 307개 + 원래 none 563개). `-webkit-backdrop-filter` 동시 치환.
- `--v120-blur: blur(6px)` → `none`. `--aq169-blur` 는 이미 `none` 이었고 참조(`var(...)`)도 `none` 으로 명시 치환.
- `filter: blur(...)` 3건(`.sv-reels.rolling`, v143-story 딤, v96 타이틀 글로우)도 `filter: none` 으로 제거. 주석 속 `blur(` 표기 6건은 `블러 ` 표기로 정리.
- 결과: `grep -o 'blur(' *.css | wc -l` = **0** · 반투명 `rgba(...)` 배경은 그대로 유지.
- JS 인라인 주입 CSS 는 이미 전부 `backdrop-filter:none` (blur 0) 확인.
- CSS 31장 합계: 3,064,065 → 3,059,419 B (-4,646 B), gzip 537,282 → 536,474 B.

### 2-2. `js/petland-arcade.js` DPR 충돌 제거
- `updateRush()` 프레임마다 `if (_curPr < RUSH_V173_MIN_DPR) _rr.setPixelRatio(RUSH_V173_MIN_DPR)` 하던 **강제 상향 가드 삭제** → lowspec 동적 해상도(DRS)와 싸우지 않음(캔버스 재할당·GPU 스톨 제거). `R._dprGuardFixes` 카운터는 호환용으로 0 유지.
- `startRush()` `W.arcadeMinDpr` 하한: `low·ultra` 등급은 `0`(lowspec DRS 에 하한 없음), 그 외만 `RUSH_V173_MIN_DPR(1.35)`. 상한 `W.arcadeMaxDpr`(1.5 · low 1.0)는 lowspec `computeTargetPr()` 가 존중하는 단일 경로.
- `startSurvival()` 캔버스 DPR: `q === 'low' ? 1 : (q === 'mid' && Android) ? Math.min(dpr, 1.5) : (W.dprCap || 2.25)` — 안드로이드 모바일 mid 상한 1.5.

## 3. 경량 런타임 점검 (보고)
- `resize`/`scroll`/`visibilitychange`/`orientationchange` 리스너: 모듈별 자체 핸들러(총 resize 18 · scroll 4 · visibilitychange 15 · orientationchange 9)이며 **동일 콜백 중복 등록은 발견되지 않음** (각 모듈이 자기 상태만 갱신 — 이번 커밋에서 추가 삭제 없음).
- `setInterval` 상시 타이머: 대부분 모드 가드(`if (D.app.mode !== 'field') return` 등)가 있어 유휴 비용이 작음. `window.FANTASY.ready = app.ready` 200ms 미러(1개) · `#v101Radial` 0.3s 확인(1개) · 0.35s 피드 재배치(1개) 등은 초경량 DOM 읽기라 이번 긴급 패치에서는 **미수정**(동작 리스크 회피) — 다음 청소 단계 후보로 기록.
- 캔버스 2D `x.filter='blur(9px)'` 2곳은 시작 시 1회 텍스처 베이크(매 프레임 아님) → 유지.

## 4. 검증
- `node --check` — 번들 11개 + `js/petland-arcade.js` + `tests/v175-js-bundle.test.js` 전부 PASS.
- `tests/v175-js-bundle.test.js` — PASS (아래 실행 결과).
- 핵심 6 테스트: `v173-zones` · `v174-zones-fp` · `v174-zones-meadow` · `v174-zones-ruins` · `v173-avatar` · `v173-quest-tame`.
- 참고: 번들 통합·blur 치환으로 `tests/v173-cleanup2.test.js`(CSS 번들 sha256 핀) 와 `tests/v162-vs-rush-land.test.js`(프레임당 DPR 가드 계약) 등 옛 버전별 테스트의 핀/계약은 갱신 대상(요청 범위 밖 — 6개 핵심 테스트만 보증).
