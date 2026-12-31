# ?v=134 QA 게이트 (영구 기준 · #62484)

배포 전 Playwright QA(`/workspace/tmp/v134-qa/qa_v134.py`)가 매 화면에서 아래 게이트를 수치로 계산해 기록한다.
`RESULT ALL_PASS` + 아래 4개 카운터가 모두 0/true 여야 라이브 배포한다.

| 게이트 | 정의 | 기준 | v134 실측 |
|---|---|---|---|
| `overlap_pairs` | 화면에 보이는 버튼·배지·칩·카드 후보 쌍의 AABB 교차(|교차면적| > 0) | 0 | 390×844 **0** · 360×640 **0** (전 화면) |
| `clip_violations` | 보이는 글자 있는 버튼/배지/카드/칩 중 `scrollHeight > clientHeight + 1` (overflow 비-visible) 또는 `scrollWidth > clientWidth + 1` (ellipsis 제외) | 0 | **0** |
| `padding_violations` | 배경 있는 단일 텍스트 박스인데 `padding-top + padding-bottom < 6px` | 0 | **0** |
| `darkmode_safe` | `color-scheme: light only` 메타·루트 + `colorScheme: dark` 컨텍스트에서 4버튼·접힘 알약 배경 rgb ≥ (240,235,220)·alpha ≥ 0.9 | true | **true** |
| `pageerror / console.error / 4xx` | 페이지 오류·콘솔 오류·HTTP 4xx | 0 / 0 / 0 | **0 / 0 / 0** |
| 버튼 아이콘 비율 | `#btnAttack/#btnSkill/#btnDodge/#btnJump::before` 폭÷버튼 폭 | 0.60~0.67 | **0.64 × 4** (정중앙) |
| 3D 아이콘 품질 | `assets/icons/weapons3d/128/*.png` 128×128 RGBA · 모서리 alpha 0 · 잉크 최대변 80~120px · 중심 64±5 | 60장 전부 (v141 → v142) | **60/60 PASS** (v134 56/56 → v141 4장 추가 → v142 druid_s0·cleric_w0 재렌더, `불일치 0`) |
| 3D 무기 장착 | 시작 직후(영웅 1명) GLB 장착 슬롯 수 = 60/60 매핑 (프로시저럴 폴백 0) · `failedSlots` 0 · `SLOTS[*].m === '불일치'` 0 | 60/60 (v141 → v142) | **56 · 0** (v134) → v141 60/60 매핑 + ASM 4슬롯 → v142 ASM 6슬롯(druid_s0·cleric_w0 추가) 브라우저 스모크 PASS |

## 실행 방법
```
cd /workspace/tmp/v134-qa
VW=390 VH=844 VER=134 SHOTS=1 ATT=1 DARK=1 python3 qa_v134.py   # 전체 게이트 + 스크린샷
# 360×640: VW=360 VH=640 TAG=-360 ...
node tests/v134-weapons-3d.test.js && node tests/v134-aqua-human-ai.test.js
```

## v134에서 고친 게이트 위반 원인 (재발 방지)
- `.ct3-badge` `box-sizing: content-box` + `width:100%` → 카드 우측 3px 넘침 → `box-sizing:border-box`.
- 4버튼 `::before` 69px 고정(v54 `#btnAttack[data-art="knight"]`)이 `width:64%`를 덮음 → `[data-art]` 동률 특이도 + 최후 로드(`style-v134-fixes.css`).
- `.v96-ftueresume`·`.v9-back`·`.eq-up`·허브 모드/맵 버튼 padding 0~2px → 6~8px로 보강.
- `.bag-tab.on::after` bottom −1.5px 장식 밑줄이 scrollHeight 46/44 유발 → bottom 0.
- 카페 펼침 카드 실높이 182px(안여백 보강 후) → 메뉴판 top 338px(일반)·402px(VIP), 640px 이하 화면은 하단 도구 40px로 압축.
