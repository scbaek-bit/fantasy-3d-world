# 🧹 CLEANUP-PLAN-V173 — CSS 대청소 2단계 (정적 `<link>` 72 → 12 번들 통합 + 실기기 44632 핫픽스)

> 작업: `v173 병렬 4` · 브랜치 `dev/pickle-v173-cleanup2` · 베이스 `aa675217eb2ad40a1d81373d2060b182f13463f5` (`?v=172`)
> 성격: **화면 변화 0%** — 연속 `<link>` 원본을 순서 그대로 Concat 한 번들로 교체(캐스케이드 100% 동일). 단, 실기기 `44632` 핫픽스 4줄은 의도된 시각 수정.
> 검증: `node --check` + `rrweb-cssom` 정적 파싱 + `tests/v173-cleanup2.test.js` (Playwright/Chromium/스크린샷 0)

## 0. 한눈 요약

| 항목 | 전 (`?v=172`, aa67521) | 후 (v173 작업) | 변화 |
|---|---:|---:|---|
| `index.html` 정적 로컬 CSS `<link>` | **72개** | **12개** | **-60 (-83%)** |
| 정적 CSS 파일 수 (디스크) | 72장 | 12장 (번들 7 + 단독 5) | -60장 (병합 원본 67장 삭제) |
| 정적 CSS 총 바이트 | 2,569,180 B | 2,579,620 B | +10,440 B (번들 헤더 주석 0.41%) |
| 동적 주입 CSS (JS 런타임) | 17장 | 17장 (무수정 유지) | 0 |
| 전체 `*.css` 파일 수 | 89장 | 29장 (번들7 + 단독5 + 동적17) | -60장 |
| `rrweb-cssom` 규칙 수 (병합 67장) | 9,204 | 9,204 (번들 7장 합계) | 0 |

## 1. 번들 매핑표 (원본 → 번들, 연속 순서 그대로)

번들 파일 상단 배너 + 각 원본 앞 `/* ─── [i/n] 파일명 ─── */` 주석 외에는 원본 텍스트를 **1바이트도 바꾸지 않고 순서대로 Concat**.

| # | 번들 파일 | 링크 위치 | 원본 수 | 원본 바이트 | 번들 바이트 | 원본 파일 (순서 그대로) |
|---:|---|---|---:|---:|---:|---|
| 1 | `style-bundle-core.css` | #1 (블록 A 최상단) | 6 | 200,464 | 201,500 | `style.css`, `style-arcade.css`, `style-v92.css`, `style-v93.css`, `style-v94.css`, `style-v95.css` |
| 2 | `style-bundle-v98-109.css` | #3 (블록 A 최후미) | 9 | 486,033 | 487,330 | `style-v98-hub.css`, `style-v100.css`, `style-v101-ds.css`, `style-gds.css`, `style-v105.css`, `style-v106.css`, `style-v107.css`, `style-v108.css`, `style-v109-clean.css` |
| 3 | `style-bundle-v54-125.css` | #5 | 15 | 320,137 | 322,097 | `style-v54.css`, `style-v63-maps.css`, `style-v105-hud.css`, `style-v112-polish.css`, `style-v113-polish.css`, `style-v114-polish.css`, `style-v117-arena-hud.css`, `style-v118-hud-fix.css`, `style-v119-polish.css`, `style-v120-minigame-slim.css`, `style-v120-polish.css`, `style-v121-modal-x.css`, `style-v122-polish.css`, `style-v124-chibi.css`, `style-v125-hud.css` |
| 4 | `style-bundle-v134-143.css` | #6 | 15 | 223,618 | 225,711 | `style-v134-fixes.css`, `style-v135-box-padding.css`, `style-v135-gacha.css`, `style-v136-pad-zero.css`, `style-v137-cra-zero.css`, `style-v138-sweep-zero.css`, `style-v139-roadmap-gacha-clean.css`, `style-v140-gacha-360-scroll.css`, `style-v141-minigame-zero.css`, `style-v142-sv-rush-clean.css`, `style-v142-combat-juice.css`, `style-v143-opening.css`, `style-v143-story.css`, `style-v143-rush-evo.css`, `style-v143-multiskill.css` |
| 5 | `style-bundle-v144-148.css` | #7 | 10 | 197,336 | 198,899 | `style-v144-survival-evo.css`, `style-v144-title-hud.css`, `style-v144-park.css`, `style-v148-hud-ult.css`, `style-v148-sv-horde.css`, `style-v144-cafe.css`, `style-v145-loading.css`, `style-v145-emblem-title.css`, `style-v146-opening.css`, `style-v148-title-returning.css` |
| 6 | `style-bundle-v151-163.css` | #8 | 3 | 44,303 | 45,199 | `style-v151-dungeon.css`, `style-v161-layer-lock.css`, `style-v163-audit-polish.css` |
| 7 | `style-bundle-v167-171.css` | #9 (v172 3종 바로 앞) | 9 | 414,595 | 416,083 | `style-v167-ui-f6f7.css`, `style-v168-worldhub-44425.css`, `style-v169-genshin-hud.css`, `style-v169-aqua-genshin.css`, `style-v170-genshin-modals.css`, `style-v170-aqua-modals.css`, `style-v171-hud-map.css`, `style-v171-field-modals.css`, `style-v171-aqua-root.css` |
| | **합계** | | **67** | **1,886,486** | **1,896,819** | |

### 1-1. 단독 유지 5장 (번들 제외)

| 링크 # | 파일 | 바이트 | 유지 사유 |
|---:|---|---:|---|
| #2 | `style-v96.css` | 71,633 | 파일 최상단 `@import url(...)` 2줄(Lilita One · Pretendard). 번들 중간으로 들어가면 `@import` 가 무효화되므로 **단독 링크 유지** (원본 무수정) |
| #4 | `arcade-play.css` | 381,278 | 최대 게임 본체 CSS(381KB) — `CLEANUP-PLAN-V170.md` 설계대로 단독 유지 |
| #10 | `style-v172-cream-sweep.css` | 41,391 | 최후미 v172 3종 — 원본 유지 (지침) |
| #11 | `style-v172-minigame-ui.css` | 102,628 | 최후미 v172 3종 — 원본 유지 + **44632 핫픽스 4줄**(아래 §3) |
| #12 | `style-v172-light-sweep.css` | 85,871 | 최후미 v172 3종 — 원본 유지 (지침) |

### 1-2. 번들 제외 — 런타임 JS 동적 주입 17장 (17/17 존재·무수정)

`style-v144-aqua-traits.css` · `style-v152-dungeon-entrance.css` · `style-v152-fun-loop.css` · `style-v152-landscape.css` · `style-v152-lastwar.css` · `style-v152-myhome-visit.css` · `style-v153-aqua-cafe-skins.css` · `style-v153-match-tile-skins.css` · `style-v153-vs-classic.css` · `style-v153-wardrobe.css` · `style-v153-world-hub.css` · `style-v161-house-interior.css` · `style-v163-chest-gothic.css` · `style-v163-juice-pack.css` · `style-v163-rush-themes.css` · `style-v164-rush-44298.css` · `style-v168-aqua-roblox.css`

## 2. 새 `index.html` `<head>` CSS 링크 순서 (12장)

```html
<link rel="stylesheet" href="style-bundle-core.css?v=172">
<link rel="stylesheet" href="style-v96.css?v=172">
<link rel="stylesheet" href="style-bundle-v98-109.css?v=172">
<link rel="stylesheet" href="arcade-play.css?v=172">
<link rel="stylesheet" href="style-bundle-v54-125.css?v=172">
<link rel="stylesheet" href="style-bundle-v134-143.css?v=172">
<link rel="stylesheet" href="style-bundle-v144-148.css?v=172">
<link rel="stylesheet" href="style-bundle-v151-163.css?v=172">
<link rel="stylesheet" href="style-bundle-v167-171.css?v=172">
<link rel="stylesheet" href="style-v172-cream-sweep.css?v=172">
<link rel="stylesheet" href="style-v172-minigame-ui.css?v=172">
<link rel="stylesheet" href="style-v172-light-sweep.css?v=172">
```

- 블록 A(원 #1~#16) → `style-bundle-core.css` + `style-v96.css` + `style-bundle-v98-109.css`, 그 뒤 preconnect/Google Fonts 링크(위치 그대로), 그 뒤 `arcade-play.css` + 번들 5장 + v172 3종.
- 캐시버스터는 기존과 동일하게 `?v=172` 유지 (통합 배포 단계에서 일괄 `?v=173` 승격 예정).
- **캐스케이드 순서 100% 동일 증명**: 새 12링크를 각 번들의 원본 목록으로 펼치면 기존 72파일 순서와 배열이 정확히 일치 (`tests/v173-cleanup2.test.js` [B]). 번들 내용은 생성 당시 원본 연속 Concat 의 sha256·바이트·rrweb-cssom 규칙 수(원본 합계)로 고정 ([C]).

## 3. 실기기 `44632` 핫픽스 — `←` 뒤로가기 빈 검은 원 → 화살표 부활

- **원인**: `style-v172-minigame-ui.css` 의 `:is(.v59-back, .v59-more)` 가 `background-image: linear-gradient(...) !important` 로 `style-v125-hud.css:521` 의 `back_arrow.png` 아이콘 배경을 덮었고, 같은 파일 521행 `.v59-back svg { display: none !important; }` 가 SVG 까지 숨겨 버튼이 빈 검은 동그라미가 됨.
- **수정** (`style-v172-minigame-ui.css` `:is(.v59-back, .v59-more) svg` 블록):
```css
display: block !important;
width: 18px !important;
height: 18px !important;
opacity: 1 !important;
```
- v172 선택자 ID 7개 > v125 선택자 ID 4개 → 같은 `!important` 에서 v172 `display: block` 이 승리. 4게임(rush · match3 · tileking · survival) 전체 `←` 화살표 즉시 부활.
- **1회 교차 스캔 결과**: 전 `style-v172-*.css` 의 `background linear-gradient` × 기존 CSS `background url(...)` 아이콘 덮음 × `svg { display: none }` 삼중 교차는 **`.v59-back` 단 1건**뿐 (핫픽스로 해소). `style-v172-cream-sweep.css` · `style-v172-light-sweep.css` · 나머지 minigame-ui 그라데이션 규칙은 아이콘 url 배경과 겹치지 않음 (`tests/v173-cleanup2.test.js` [E] 가 매번 스캔·단언).

## 4. 검증 결과

- `node --check tests/v173-cleanup2.test.js` PASS
- `node tests/v173-cleanup2.test.js` → **PASS 53 · FAIL 0** (문법 · 링크 12개 · 캐스케이드 순서 100% 동일 · 번들 sha256/바이트/규칙 9,204/중괄호 균형 · 동적 17/@import/arcade-play/v172 유지 · 44632 핫픽스 + 교차 스캔)
- Playwright/Chromium/스크린샷: 지침대로 생략 (정적 검증만).
- 참고: 기존 버전별 테스트 중 삭제된 개별 CSS 파일(`style-v114-polish.css` 등)을 직접 읽거나 index 의 개별 `<link>` 문자열을 단언하는 것들은 이 단계에서 깨진다 — `CLEANUP-PLAN-V170.md` §4-4 의 MERGE 58→도메인 스위트 통합 단계에서 번들 기준으로 갱신 대상. (요청 범위: 신규 테스트 1개만 추가.)
