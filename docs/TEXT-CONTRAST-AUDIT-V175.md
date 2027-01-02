# 전 CSS `text-stroke` 뭉개짐 · 저대비 글씨 전수 감사 & 일괄 완치 — `v175 병렬 7`

- 기준: `origin/main` = `47a4ab1` (`?v=178`) · 작업 브랜치 `dev/pickle-v175-text-audit`
- 대상: 루트 CSS 31장 (정적 `<link>` 14장 + JS 런타임 주입 17장) · 13,925 규칙
- 방법: **Playwright/Chromium/스크린샷 0** — 정적 CSS 파서(`tools-fantasy3d/text-audit-v175.mjs`) + jsdom 매칭 + 자체 캐스케이드 계산기(`tools-fantasy3d/css-cascade-probe-v175.mjs`, 특이도·`!important`·로드순) + 전 DOM 대비 스캔(`tools-fantasy3d/contrast-full-scan-v175.mjs`)
- 계기: 실기기 `44650` — `스위트 팡팡! S.1` 상단 중앙 **`이동 35`** 의 `이동` 글자가 `이등`처럼 뭉개짐 + `"아니 좀 다 싹 전수조사해서 제대로 나오게"`

## 1. 결과 요약

| 항목 | 전 | 후 |
|---|---|---|
| 활성 `-webkit-text-stroke` (> 0) 규칙 | **74** (그중 ≥ 2px 55건) | **2** — `#openingScr .pp-rim` / `.pp-wh` 만 유지(라틴 로고 외곽선 전용 레이어) |
| 그 중 정리한 규칙 | — | **72** (전부 `-webkit-text-stroke: 0`, `paint-order: normal`, 깔끔한 `text-shadow`) |
| `paint-order: stroke fill` | 9곳 (로고 2 + SVG 별 1 + 텍스트 6) | 로고 2 + SVG 별 1만 남김 (텍스트 0) |
| `backdrop-filter: blur(` | 0 | **0 유지** (`-webkit-backdrop-filter: blur(` 도 0) |
| 같은 규칙 내 저대비(밝은 배경+밝은 글씨/어두운 배경+어두운 글씨) 후보 | 168 | 162 — 유효 후보는 캐스케이드 심사 후 **24건 실제 수정**(아래 3장), 나머지는 후속 규칙에 덮여 실제 화면에 지지 않는 레거시 |
| 반투명 크림 글씨(α .42~.52) 저대비 | 24곳 3.1~4.0:1 (AA 미달) | **α .68/.74 → 5.5~6.6:1** |
| 깔끔 그림자 적용 | — | 3D 플로팅 `0 2px 6px rgba(0,0,0,.55)` 29 · HUD 캡슐 `0 1px 2px rgba(0,0,0,.45)` 16 · 배너/타이틀 `0 2px 0 rgba(15,23,38,.85), 0 4px 14px rgba(0,0,0,.55)` 25 |

### `44650` 원인 (캐스케이드 계산기 실측, 전 → 후)

| 게임 | 대상 | 전 (계산값) | 후 (계산값) |
|---|---|---|---|
| 스위트 팡팡!(match3) | `.v59-center b` = `이동 35` | `stroke: 2px rgba(255,255,255,.95) !important` (`style-bundle-v134-143.css:256`) · `paint-order: stroke fill` · `text-shadow: none` · 배경 다크 슬레이트 `rgba(12,20,30,.68)` → **흰 2px 외곽선이 한글 획을 먹어 `이등`으로 뭉개짐** | `stroke: 0 !important` · `paint-order: normal` · `font-weight: 800` · `text-shadow: 0 1px 2px rgba(0,0,0,.45)` |
| 라스트워(rush) · 서바이벌 · 타일 트리오 | `.v59-center b` | 같은 흰 2px 외곽선이 그대로 상속 | `stroke: 0 !important` · `text-shadow: 0 2px 6px rgba(0,0,0,.55)` · `font-weight: 800` |
| 5게임 공통 | `.float3d` / `.crit` | `stroke: 4px #4A2E16 !important` (플로팅 숫자·한글 `치명타!` 등) | `stroke: 0 !important` · `text-shadow: 0 2px 6px rgba(0,0,0,.55)` |

근본 원인: `style-bundle-v54-125.css:743` 의 `-webkit-text-stroke: 0 !important` 리셋 규칙(특이도 ID 2개)이 `style-bundle-v134-143.css:256` 의 흰 외곽선 규칙(특이도 ID 3개)에 **특이도로 패배**했고, 다크 슬레이트로 재도색한 `style-v172-minigame-ui.css:941`(ID 7개)은 `stroke` 를 리셋하지 않아 흰 외곽선이 살아남았음.
→ 원인 규칙을 **0으로 제거**하고, v172 다크 슬레이트 규칙에도 `-webkit-text-stroke: 0 !important` + 깔끔 그림자 + `font-weight: 800` 을 명시.

## 2. `text-stroke` 전수 소탕 (72규칙)

파일별 정리 수:

| 파일 | 정리 규칙 | 대표 대상 |
|---|---:|---|
| `style-bundle-core.css` | 26 | `.float3d`(5px·5.5px) · `.afx-float` · `#arcadeFloatLayer span` · `.m3-banner` · `.mk-banner` · `.sv-evolved` · `.arena-vfx .avf-emblem/.avf-sub/.avf-stamp` · `.m3-scorebar b` · `.m3-combo` · `.m3-fl` · `.sk-combo` · `.mk-combo` · `.mk-pop` · `.mk-hearts i` · `.hh-name` · `.svd-head b` · `.svc-title` |
| `arcade-play.css` | 16 | `#svDraft .svd-head b`(3·3.5px) · `.hb-name`(1.8·2px) · `.m3-banner`/`.fusion`(2.4·2.6px) · `.float3d.crit`(6px) · `.float3d`(3px) · `#arcadeFloatLayer span`(2.5px) · `.v96-banner.tk-tool.*`(8px×4) |
| `style-bundle-v98-109.css` | 10 | `.float3d`(4px·5px) · `#arcadeFloatLayer span`(3px) · `.sk-hint`(3px) · `.mk-pop`/`.gold`/`.hot`(3.5~4px) · `.mk-banner`(6px) · `.mk-combo`(2.5px) · `.mk-hearts i` |
| `style-bundle-v134-143.css` | 5+2 | `.v59-center b`(흰 2px — **44650**) · `.float3d`/`.big`/`.crit`(3~4px) · `.v143-ult-name`(5px) · **유지**: `#openingScr .pp-rim`(9px) / `.pp-wh`(5.5px) |
| `style-bundle-v54-125.css` | 5 | `.float3d`(4·5.5px) · `.v105-lootpop b`(흰 5px) · `.v105-lootpop small`(3px) · 타일킹 `.v59-center b`(.5px) |
| `style-v96.css` | 7 | `.v96-banner`(9px) · `.v96-fever-banner b`(12px) · `.v96-cut .cb-king b`/`.cb-boom`/`.cb-react i`(9~12px) · `.v96-hpbar .hb-name`(1.8·2.2px) + `*{paint-order}`·공용 `paint-order: stroke fill` → `normal` |
| `style-bundle-v144-148.css` | 1 | `body.mode-cafe #emoteLayer .float3d`(3px 흰 외곽선) |
| `style-v144-aqua-traits.css` | 1 | `#aqTraitsFx .aqfc`(3px, 13px 글씨) |
| `style-v172-light-sweep.css` | 1 | `body.mode-cafe ... #emoteLayer .float3d`(3px) |
| `style-v172-minigame-ui.css` | 명시 보강 | `.v59-center b`(4게임 공통·match3) 에 `stroke 0`·`paint-order normal`·`font-weight 800`·깔끔 그림자 명시 |

적용 그림자 규칙(통일):

- **3D 배경 위 플로팅 숫자/팝**: `text-shadow: 0 2px 6px rgba(0,0,0,.55)` — `paint-order`·굵은 stroke 전부 제거
- **HUD 캡슐·작은 라벨(한글 획 뭉개짐 방지)**: `-webkit-text-stroke: 0`, `paint-order: normal`, `text-shadow: 0 1px 2px rgba(0,0,0,.45)`, `font-weight: 800`
- **큰 배너·타이틀(한글 포함)**: `text-shadow: 0 2px 0 rgba(15,23,38,.85), 0 4px 14px rgba(0,0,0,.55)` — 2.4~12px 외곽선 제거
- 장식 글리프(`.mk-hearts i` ★)는 stroke 만 0, 그림자는 건드리지 않음

전→후 원문 예시:

```css
/* style-bundle-v134-143.css — 44650 이동 35 */
- -webkit-text-stroke: 2px rgba(255, 255, 255, .95) !important;
- paint-order: stroke fill !important;
- text-shadow: 0 1px 0 rgba(255, 255, 255, .9), 0 2px 6px rgba(20, 34, 32, .18) !important;
+ -webkit-text-stroke: 0 !important;
+ paint-order: normal !important;
+ text-shadow: 0 1px 2px rgba(0,0,0,.45) !important;

/* style-v172-minigame-ui.css — 다크 슬레이트 남은 이동수 알약 */
- color: var(--v172m-cream) !important;
- text-shadow: none !important;
+ color: var(--v172m-cream) !important;
+ -webkit-text-stroke: 0 !important;
+ paint-order: normal !important;
+ font-weight: 800 !important;
+ text-shadow: 0 1px 2px rgba(0, 0, 0, .45) !important;

/* style-bundle-v134-143.css — 플로팅 숫자 */
- -webkit-text-stroke: 3px #3A2A1E !important;
- paint-order: stroke fill !important;
- text-shadow: 0 2px 0 rgba(58, 42, 30, .88) !important;
+ -webkit-text-stroke: 0 !important;
+ paint-order: normal !important;
+ text-shadow: 0 2px 6px rgba(0,0,0,.55) !important;

/* style-v96.css — 한글이 들어가는 타일킹 배너 (9px 외곽선) */
- .v96-banner { ... -webkit-text-stroke: 9px #1A1C20; text-shadow: 0 5px 0 #1A1C20; }
+ .v96-banner { ... -webkit-text-stroke: 0; text-shadow: 0 2px 0 rgba(15,23,38,.85), 0 4px 14px rgba(0,0,0,.55); }
```

유지한 예외 2건: `#openingScr .pp-rim`(9px `#1B1447`)·`.pp-wh`(5.5px `#FFFFFF`) — `PANGPANG PET WORLD` 라틴 로고의 외곽선 전용 겹침 레이어라 지우면 로고 테두리 자체가 사라짐(한글 아님·장식 디자인 확정분).

## 3. 저대비 글씨 전수 스캔 & 수정

1) **같은 규칙 내 대비 스캔**(`text-audit-v175.mjs`) — 31장 13,925규칙에서 `color` + `background` 동시 선언 규칙의 WCAG 명도 대비 계산: **168건 후보**(α<0.5 오버레이 제외, 0.5≤α<0.85 반투명은 밝은 바탕·어두운 바탕 양쪽에서 <4.5 일 때만).
2) **캐스케이드 심사** — 대부분은 `style-bundle-v98-109.css`(v98 클린 테마 분홍/파스텔 버튼)의 옛 색으로, 이후 v134~v172 테마 규칙(더 높은 특이도/`!important`)이 이미 덮고 있는 레거시. jsdom 매칭 기반 캐스케이드 계산기로 실제 이기는 규칙만 남김.
3) **실제 수정**(유효 저대비):
   - 반투명 크림 글씨 `rgba(245, 236, 214, .42/.44/.46/.50/.52)` → **`.68`** (24규칙): 다크 슬레이트 `rgba(46,58,80,.90)` 위 3.1~3.9:1 → **5.5:1 이상**. 비활성/보조 문구(`.v96-buy[disabled]`, `.vpr-rew button[disabled]`, `.pok-roll.is-off`, `.pk-ghost.is-off`, `.eq-act.off`, `.cup-go[disabled]`, `.lw-buy`, `.v152mh-btn[disabled]`, `.v153-wd-unequip[disabled]`, `.aeg-hatch:disabled` 등) — `--v170g-cream-faint`·`--v170a-cream-faint` 토큰 포함.
   - `style-v172-minigame-ui.css` `.v59m-buy` 계열 `rgba(245,236,214,.62)` → `.74` (2규칙).
   - `match3 .v59-center b` 가 `text-shadow: none` 이었던 것을 위 깔끔 그림자로 보강.
4) **런타임 HUD 실측**(게임 5종 · `.v59-lv`/`.v59-chip`/`.v59-center`/`.v59-slot-lv`/플로팅): 캐스케이드 계산 결과 다크 슬레이트 칩 위 `#FFE9AE`·`#FFE27A`·`#F5ECD6`, 골드 CTA 위 `#231A08`(금색 잉크), 아쿠아 `var(--aq169-*)` — 유효 저대비 0.
5) **표시 상태 정적 DOM 스캔**(`contrast-full-scan-v175.mjs`, default 모드): 로딩 화면(`#loadSub` `#EAF6F2`/`#loadPercent` `#FFD66B` on `#0D454C`)·가로 회전 안내(`#v109Rotate` `#F5ECD6` on `#0B1420`) 모두 통과 → **저대비 0건**.
6) **`backdrop-filter: blur(` 재확인**: 31장 전체 0건 (`-webkit-backdrop-filter` 포함).

## 4. 도구 (재현 가능)

| 파일 | 역할 |
|---|---|
| `tools-fantasy3d/text-audit-v175.mjs` | 경량 CSS 파서 — 활성 `text-stroke`/`paint-order`/같은 규칙 저대비/`blur(` 전수 스캔 |
| `tools-fantasy3d/text-stroke-fix-v175.mjs` | `text-stroke` 일괄 정리 코더모드(분류: float/hud/banner/decor/keep-logo) |
| `tools-fantasy3d/css-cascade-probe-v175.mjs` | jsdom 매칭 + 특이도·`!important`·로드순 캐스케이드 계산기 (게임별 HUD 스냅샷) |
| `tools-fantasy3d/contrast-full-scan-v175.mjs` | 전 DOM 저대비 스캔(조상 배경 합성, `--all` 로 숨김 화면 포함) |

실행:
```
node tools-fantasy3d/text-audit-v175.mjs
node tools-fantasy3d/css-cascade-probe-v175.mjs
node tools-fantasy3d/contrast-full-scan-v175.mjs [--all]
node tests/v175-text-audit.test.js
```

## 5. 검증 · 테스트

- 신규 `tests/v175-text-audit.test.js` — 정적 스캔(활성 stroke 2=로고 예외만, blur 0, 깔끔 그림자·저대비 수정 계약) + jsdom 캐스케이드 실측(5게임 HUD stroke 0·깔끔 그림자·대비 ≥ 4.5): **PASS 39 / FAIL 0 (`exit 0`)**.
- `tests/v175-js-bundle.test.js`: PASS 68 / FAIL 0 `exit 0` (JS 번들 무접촉 확인).
- 파생 수정: `tests/v144-aqua-traits.test.js` 의 `#aqTraitsFx .aqfc` 계약을 새 기준(stroke 0 + `0 2px 6px rgba(0,0,0,.55)`)으로 갱신 → PASS 119 / FAIL 1. 남은 1 FAIL(`.aqpk-card.on` — 삭제된 `style-v109-clean.css` 참조)은 기존부터의 레거시로 이번 변경과 무관.
- `tests/v172-minigame-ui.test.js`·`v168-aqua-roblox.test.js`·`v169-aqua-genshin.test.js`는 번들 통합 이전 파일(`js/petland-v101.js`·`style-v170-genshin-modals.css` 등)을 참조하는 기존 레거시 테스트라 실행 불가(이번 판과 무관).

## 6. 유지 / 미변경

- `#openingScr .pp-rim`·`.pp-wh` 로고 외곽선 레이어 2건 (라틴 디스플레이 로고).
- SVG 별 경로의 `paint-order: stroke fill` (`#arcadeResult ... .res-stars svg path`) — 텍스트 아님.
- 저대비 후보 162건 중 캐스케이드상 실제로 지지 않는 레거시 규칙(예: v98 파스텔 버튼 `#fff on #FF7BBE`, v153 스킨의 `.v59-center b.low` `#fff on #FF7B9C` 는 v172 다크 크림슨·다크 슬레이트 규칙이 승리)은 손대지 않음 — 테스트가 옛 값을 고정한 것들도 있어 현행 화면과 무관한 변경을 피함.
