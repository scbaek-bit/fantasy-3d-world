# assets/ui/kit — ?v=126 실제 무료 캐주얼 UI 킷 후보 (2026-12-30)

승철님 지시(`#60763` "ui팩 제대로 본거 맞아????" / `#60768` "다 갈아 엎으라고!!!", `#60827` Kenney UI Pack 거부 → 입체·광택·두툼 라운드·따뜻한 팝 컬러)에 따라
**itch.io 에서 실제로 내려받은 무료 캐주얼 UI 킷 3종(광택·입체) + 참고용 파스텔 풀킷 1종**을 정리한 폴더다.
미리보기 보드: **`downloads/v126-real-uikit-preview.png`** — 승철님이 고른 1종을 `?v=126`에 입힌다.

## 후보 한눈에

| 후보 | 팩 | 제작자 | 스타일 | 라이선스 (상업 웹게임) | 받은 양 | 원본 zip (downloads/) |
|---|---|---|---|---|---|---|
| **A** | Cartoon UI Pack — Free Sample | StationSupply | 글로시 젤리 카툰 · 두툼한 자주빛 외곽선 · 라임/오렌지/레드 팝 | 가능 · 출처표시 불필요(환영) · 에셋 재배포 금지 · AI 아트 고지 | 146 에셋 (버튼 30 · 패널 10 · 바 16 · 컨트롤 30 · 아이콘 60) · 3.6 MB | `Cartoon-UI-Pack-FREE-SAMPLE-v1.0.zip` |
| **B** | Casual Mobile Icons & Candy UI — Free Starter Pack | ParkEusung | 글로시 3D 캔디 · 하늘색 젤리 타일 3D 아이콘 + 보라/크림 창 | **CC0 1.0** (퍼블릭 도메인) | 29 에셋 (아이콘 12×2크기 · 9-slice 4종) · 2.6 MB | `Casual-Mobile-Free-Starter-v1.0.zip` |
| **C** | UI Pack 2D — Game UI Kit (FREE sample 26/328) | ADLq Studio | 청키 글로시 카툰 · 네이비 굵은 선 · 초록 버튼 + 리본·별 | 가능 · 출처표시 불필요(환영) · 에셋 재배포 금지 · 코드 생성(AI 보조) 고지 | 27 에셋 (버튼 12 · 패널 1 · 바 2 · 아이콘 8 · 리본/별 3) · 0.4 MB | `UIPack2D_FreeSample.zip` |
| **D** | Pastel Pop UI Kit + Pastel Pop Icons (참고) | NibStudio | 소프트 파스텔 · 얇은 선 플랫(광택 없음) — 완성형 풀킷 | 가능 · 출처표시 불필요(환영) · 에셋 재배포 금지 | 1,829 파일 전체 무료 (PNG@2x 857 · 9-slice 마진 436 · 아이콘 24+133) · 5.7 MB | `PastelPop_UI_Kit_v1.0.zip` + `PastelPop_Icons_v1.0.zip` |

> 라이선스 원문·다운로드 기록: [`LICENSE.txt`](LICENSE.txt) · 기계용 목록(파일별 크기·해시·9-slice 마진): [`manifest.json`](manifest.json)

## 폴더 구조

```
assets/ui/kit/
├── manifest.json            후보별 메타·라이선스·파일 목록(경로·w·h·bytes·sha256·9-slice 마진)
├── LICENSE.txt              라이선스 원문 4종 + 출처/다운로드 기록
├── cartoon-jelly/           A. StationSupply — buttons/ panels/ bars/ controls/ icons({color,white})/ meta/
├── candy-3d/                B. ParkEusung — buttons/ panels/ bars/ icons/{128px,256px}/ preview/
├── ui-pack-2d/              C. ADLq Studio — buttons/{wide,icon-round} panels/ bars/ icons/ extras/ preview/
└── pastel-pop/              D. NibStudio — buttons/ panels/ cards/ bars/ forms/ navigation/ decorations/ icons/ examples/ tokens/ source-metadata/ + nine_slice_margins.json
```

각 후보 폴더 안에는 원본 README·라이선스·메타 JSON 이 함께 들어 있다.

## 사용 메모

- A·D는 2x PNG가 기준(1x 표기는 각 메타의 `size_1x`/`margins_1x` 참고), B는 128/256px PNG, C는 128px 아이콘·360×120 와이드 버튼.
- **9-slice 마진**
  - A: `cartoon-jelly/meta/nine_slice.json` (2x 파일 기준 `margins_2x`). window_frame_red 76 · inner_panel/slot 62 · title_plate/coin_plate/bar_frame 56~70 등. window_frame_red 는 원본 454×344 비율 그대로 쓰는 게 가장 예쁘다.
  - B: `candy-3d/README.txt` — panel_glossy_cream 128 · panel_popup 152 · button_green 좌우 104 · bar_hp_full 72.
  - C: `ui-pack-2d/README.txt` — panel_blue 64 · bar_frame 32.
  - D: `pastel-pop/nine_slice_margins.json` (1x 기준, 2x는 ×2. 436종).
- **HTML/CSS**: `border-image: url(...) <slice> fill / <border-width> stretch;` 로 9-slice 스트레치 가능(미리보기 보드가 같은 방식).
- **우리 치비 아이콘 기준**: `assets/icons/chibi/128/*.png` 60종 + `assets/ui/hud-icons/hud-arcade-128.webp` — 두툼한 잉크 외곽선 + 채도 높은 광택 채색. A·B·C 모두 이 계열과 이질감이 적다(미리보기 보드 ④·⑤).
- 원본 팩 파일 자체를 따로 묶어 재배포하지 않는다(공개 저장소에는 게임에 넣는 통합 형태로만).

## 받지 못한 원본 (정직 기록)

- **Free Casual GUI (Unco Games / Unity 에셋스토어 Sky Den Games)** — `https://uncogames.itch.io/free-casual-gui` 페이지는 WebGL 데모("Run asset pack")만 있고 **다운로드 버튼이 없다**(HTML에 buy/download 요소 0, 본문 "Download It on Asset Store (Soon)"). Unity Asset Store(`.../free-casual-gui-332804`, 무료 11MB, v1.0, 2025-11-26)는 **Unity 계정 로그인 + 에디터 Package Manager** 경로라 공개 zip 이 없고, 라이선스도 Standard Unity Asset Store EULA(Extension Asset, Unity 프로젝트 통합용)다.
- **CraftPix 무료 UI**(Free Jungle Cartoon 2D Game UI 등) — 다운로드 엔드포인트가 로그인 폼으로 리다이렉트되어 계정 없이 못 받았다.
- **Kenney UI Pack** — 승철님 `#60827` "이거 구려" 로 제외(다운로드하지 않음).

## 다음 단계

승철님이 A/B/C 중 하나(또는 D)를 고르면, 그 킷의 버튼·패널·바·슬롯·일반 UI 아이콘을 `?v=126` 화면에 실제로 입히고 `main`에 통합한다.
