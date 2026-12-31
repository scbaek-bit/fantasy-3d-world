# v144 병렬 3 — 『오션 먹방!』 고유 특성 · 치어 출발 · 3D 선택 카드 · 미니 리더보드 · 위험 감지 HUD

기준: `origin/main` = `506e0e5a` (`?v=142`) · 브랜치 `dev/pickle-v144-aqua-fish-traits` · 로컬 커밋만(main 푸시 없음).
`petland-v106-games.js` · `index.html` · `SAVE_KEY/SAVE_VERSION` 무접촉. 신규 AI 이미지 0(기존 치비 PNG UI 아이콘 + 기존 3D 물고기 렌더 webp 재사용).

## 파일

| 파일 | 역할 |
|---|---|
| `js/petland-aqua-traits.js` (신규) | 특성 51종 · 3D 선택 카드 · in-place 선택 · 치어 크기 강제 · 단계 배지/왕관 · HUD 오버레이(리더보드·카운트다운·위험 감지·슬림 바) · 숨김 가드 · 팝 Y 분리 |
| `style-v144-aqua-traits.css` (신규) | 모달/선택 강조/칩 · `#aqTraitsFx` 오버레이 · `#aqRankMini` 재스타일 · `#v105Quick/#heroHud` 숨김 가드 |
| `js/petland-v108-aqua3d.js` (끝 19줄 추가) | 아쿠아 전용 부트스트랩 — JS·CSS 자동 주입(`data-aqua-traits`, `?v=152`). index.html 무접촉 |
| `tests/v144-aqua-traits.test.js` (신규) | Node vm 테스트 (특성·모달·단계·치어·HUD·CSS·팝 훅) |
| `tests/browser/v144-aqua-pick-scroll.cjs` (신규) | Playwright 실브라우저 테스트 (3D 썸네일 · 스크롤 유지 · 치어 출발 · 리더보드 · 숨김 가드 · 위험 감지) |
| `docs/V144-AQUA-TRAITS.md` (신규) | 이 문서 |

로드: `index.html` → `petland-v106-games.js` → `petland-v108-aqua3d.js`(부트스트랩이 link+script 주입) → `petland-aqua-traits.js`.
모듈은 공개 API(`CPL.V106.aquaVariants / aquaFishPick / aquaUi / aquaDebug / aquaRankToggle · CPL.W.aquaState`)만 사용한다.

## [A] 고유 특성 51종 (±8~12% · 실제 작동 채널만)

| 특성 | 칩 문구 | 실제 효과 | 종 수 |
|---|---|---|---|
| `dash` | 빠른 대시 +10% | `speed` +10 (이동·부스트 최고 속도) | 11 |
| `growth` | 성장 +10% | `growth` +10 (출발 몸집·성장 목표) | 15 |
| `xp` | XP +12% | `xpMul` +12 | 9 |
| `frenzy` | 광란 충전↑ +10% | FRENZY 게이지 충전 +10% (런타임 보충 · 광란 중/12초 잠금 가드 유지) | 6 |
| `hunter` | 속도·XP +8% | `speed` +8 · `xpMul` +8 | 5 |
| `feaster` | 성장·XP +8% | `growth` +8 · `xpMul` +8 | 5 |

`species.bonus` 에 1회만 멱등 가산(`__v144trait`) → 출발 크기·성장·`maxSpd`·XP·카드 능력치 줄·알 `variantInfo.bonusPct` 일관 반영.

## [B] 물고기 선택 모달 (`#aquaFishPick`)

- **썸네일 100% 3D 물고기 렌더(webp)** — v106 `thumbHtml` 이 일부 종을 2D 치비로 덮던 7종(흰동가리·바다거북·복어·해파리·상어·고래상어·해마)도
  모듈의 `thumbHtml3d` 가 `assets/artpack/survival-aqua/fish-<img>.webp` 로 그린다(변종 thumbFx 필터 동일, 비-일반 변종은 썸네일 링).
  → 카드 썸네일에 2D 치비 0개. (특성 칩의 작은 UI 아이콘은 기존 치비 UI 세트 그대로.)
- **부제 정돈** — `일반 · 일반` / `일반 · 전설` 같은 중복 제거, 종 등급 1개(`일반`·`희귀`·`영웅`·`전설`)만 등급 색으로. 변종 접두어(실버/황금/무지개)는 이름에 유지.
- **선택 카드** — `#0F766E` 2px 테두리(`!important` — `style-v109-clean.css` 전역 `button{border:0!important}` 를 이김) + `#ECFDF9` 배경 + ✓ 체크 + `aria-pressed`.
- **시작 버튼** — `시작하기! · <물고기>`, 그리드 밖 `flex:0 0 auto` 고정. 그리드만 스크롤(`grid-auto-rows:max-content; align-content:start` — 카드 20장+에서 행이 눌리지 않음).
- **카드 탭 in-place (스크롤 점프 0)** — 캡처 클릭 핸들러가 카드/시작 버튼을 전담. 카드 탭은 목록 DOM 을 다시 그리지 않고 `.on`·`aria-pressed`·✓ 체크·버튼 문구만 바꾼다.
  시작 버튼은 내부 `choose` 로 선택 확정 후 `start`. (프로그램matic `choose()` 는 종전처럼 재강화 + 스크롤 복원.)

## [C] 몸집 단계 5구간 · 배지 · 왕관

- **치어(<30) → 성장기(30) → 사냥꾼(60) → 포식자(100) → 바다의 왕(160) cm**
- 전환 순간 2.2초 배지: `진화! 30cm 돌파 / 성장기 진입!`, `진화! 60cm 돌파 / 사냥꾼 진입!`, `진화! 100cm 돌파 / 포식자 진입!`, `진화! 160cm 돌파 / 바다의 왕 등극!`
  (시작 순간·중복·하락 없음, 급성장이면 최고 단계 하나만).
- 이름표 위 왕관/별: 30 `star_gold`(15px) · 60 `crown_rank`(17px) · 100 `royal_crown_helm`(19px) · 160 `royal_crown_helm`(23px+글로우).
  3D 머리 앵커 매 프레임 추적 + 10Hz 이름표 박스 보정, 아래끝 `tagTop − 1px`. 이름표 그리기·8px 밀착 로직은 무변경(실브라우저 표본 7.5~7.9px).

## [D] 아주 작은 치어 출발 (사용자 #64592)

- **시작 몸집 ×0.42** — Lv.1 eff = 26 × growth × 0.42 → 약 **14~15cm** (기존 29~34cm 의 절반 이하).
- **쑥쑥 성장 배율**(`sizeScaleAt(lv)`): Lv.1 0.42 → 5:0.47 → 9:0.56 → 14:0.71 → 19:0.86 → 22:0.95 → 26+:1.0.
  실측(블루탱 growth 1.1202): Lv.1 15cm(치어) → Lv.5 39cm(성장기) → Lv.9 70cm(사냥꾼) → Lv.14 122cm(포식자) — 30/60/100cm 단계를 차례로 돌파.
- **구현 방식(솔직한 제약)**: 클로저 내부 `aqSizeFor(lv)·effTarget` 은 외부에서 못 바꾼다. 그래서 공개 API `aquaDebug.setPlayerSize()` 로
  매 프레임(우리 rAF → 게임 aqStep 순서) 엔진의 성장 감쇠(`eff += (target−eff)·min(1,dt·1.8)`)를 역산한 pre-eff 를 넣어 목표 eff 에 정확히 착지시킨다.
  엔진 내부 visK(3D 로딩·스킨에 따라 변함)와 `state.pVisK` 가 잠시 달라도 10Hz 폴링에서 `vkEst = vkUsed × state.eff/desired` 로 자가 보정(1~2폴링 수렴).
  알까기 모달 일시정지 중에는 강제 0.
- **봇도 공정하게** — `aquaDebug.setRivalField(i,'startEff', 26×growth×startK(i)×sizeScaleAt(r.lv))` 로 봇 성장 곡선도 같은 배율(레벨별)로 맞춘다. 난입 강적은 기존 고정 크기(≥26 eff ≈ 33cm) 유지.
- 남은 한계: `effTarget` 자체는 여전히 엔진 원본(26×growth)이라 우리가 매 프레임 덮어쓴다. v106 수정이 허용되면 `aqSizeFor` 한 곳만 바꾸는 게 가장 깔끔하다.

## [E] 인게임 HUD 보강 (오버레이 `#aqTraitsFx` — body 직속 z 89, 게이트 스코프 밖 · pointer-events none)

- **우상단 미니 리더보드 `#aqRankMini`** (v106 DOM 박스 재스타일 · 게이트 스코프 안): 기본 펼침(`rankOpen(true)` 새 판 1회),
  `right:8px · top:safe+144px(FRENZY 바 아래) · width:126px · 반투명 rgba(15,23,42,.48) · radius 11`.
  행 = 순위 + **3D 물고기 렌더 아이콘(13px webp)** + 닉네임 + cm (10px 흰 글씨). 내 행 노랑 강조. 목록 `max-height:100px`(5행×20px) + `overflow-y:auto` → 6~10위 스크롤.
  `−`(스팬으로 바꿔 버튼 안여백 규격 충돌 0) 접기 + 상단 `랭킹 N위` 알약 토글 유지. `text-box-trim:none !important` 전 요소.
- **먹이 폭주 카운트다운 `#aqFrenzyCd`** — 상단 중앙 왼쪽 영역(top safe+147px) 흰 글씨 + 진한 외곽선(`-webkit-text-stroke 3px` + `paint-order:stroke fill`).
  `먹이 폭주까지 남은 시간 MM:SS` (FRENZY 게이지 증가율 EMA 로 남은 시간 추정 · 광란 중엔 `먹이 폭주!! MM:SS` · 잠금 12초 합산).
- **위험 감지** — 나보다 큰 물고기가 470px 안: 화면 가장자리 붉은/주황 펄스(`#aqDangerPulse.aqdp.on` inset box-shadow 깜빡임) + 방향 `!` 화살표(최대 2개, 가장자리 배치 · 회전 `--deg` · `!` 는 역회전 upright). 벗어나면 즉시 off.
- **하단 슬림 바 `#aqSlimBar`** — 부스트(왼쪽 78px 끝)와 알까기/방 버튼(오른쪽 242px 시작) 사이 `left:84px; width:152px; bottom:safe+10px`:
  `행운 100%` + `XP 배율 ×1.12` (stats.xpMul × 광란/피버/별가사리 버프). 알 부화하기(`#aquaEggBtn`) · 나가기(`#v59Back`) · 방 버튼 동선 유지.
- **본게임 물약 퀵바·#heroHud 숨김 가드**(실기기 43947) — `body.mode-arcade` / `body.cpl-aqua-on`(JS가 아쿠아 실행 중 부여) / `:has(#arcadePlay.show)` / `:has(#aquaHud.on)` 어느 경우든
  `#v105Quick[role=group]`·`#heroHud.glass`·`#hud #hudTL #heroHud.glass`·`#hudTL/TR/Bottom` 을 `display:none !important` (+visibility hidden · opacity 0 · pointer-events none).
  `style-v125-hud.css` 의 `html body:is(.mode-field,.mode-dungeon) #hud #hudTL #heroHud{display:flex!important}` 보다 높은 특이도(`#heroHud.glass`·`:has(...)`)로 이긴다.
- **"…에게 삼켜졌다!" 팝 Y 분리** — 캔버스 `fillText/strokeText` 에서 `삼켜졌다` 팝만 Y +34px 아래로 내려 직전 회피/XP 팝과 겹침 0(다른 텍스트 무영향, 1회 패치 멱등).

## 검증 (2026-12-31 · 최종 코드)

- `tests/v144-aqua-traits.test.js` → **PASS 120 · FAIL 0**
- `tests/browser/v144-aqua-pick-scroll.cjs` (Playwright · 로컬 서버 · 실브라우저) → **PASS 21 · FAIL 0**
  · 카드 20장 3D webp 20/20 · 치비 0 · 부제 등급 1개 · 특성 칩 20/20 1줄
  · 그리드 scrollH 1304 / clientH 586 · scrollTop 240 → 아래 카드(shark_common) 탭 → 240 유지 · 같은 그리드 노드(재렌더 0) · .on 1·✓ 1·버튼 문구 갱신
  · 출발 cm 14 (Lv.1 · eff 10.9 ≈ 26×0.42) · 리더보드 rgba(15,23,42,0.48)·[256,144,126,129]·10행 3D 아이콘·목록 100px/200px overflow auto·내 행 노랑·text-box-trim none
  · 카운트다운 `먹이 폭주까지 남은 시간 00:40` · 슬림 바 `행운 100% · XP 배율 ×1.12` · #v105Quick/#heroHud mode-field 에서도 none · 위험 펄스/! 화살표 ON→OFF · 페이지 오류 0
- 프로브(`tmp-v144-probe/probe8.js`) 실측: v144-aqua-hud-ref 촬영 시점 cm 14 · 봇 13cm 들과 공정 · 위험 화살표 (360px, 422px) 우측 가장자리 · 리더보드·카운트다운·슬림 바 모두 정상
- 회귀 (v106/S108 동일 기반 · 이 모듈 미로드 테스트): `v141` 74 PASS · `v142` 27 PASS · `v135` 86 PASS · `v127` 51 PASS · `v134` 59 PASS (모두 FAIL 0)
- `tests/ui-box-gate.js` 최종: `GATE_URL=http://127.0.0.1:8794/index.html?v=142` `GATE_STATES=aqua` `GATE_VIEWPORTS=390x844` `GATE_SCHEMES=light,dark` → **GATE RESULT: PASS (exit 0)**
  (light +21s · dark +18s · overlap 0 · clip 0 · padding 0 · icon 0 · darkmode_safe true · `#aqRankMini` 기본 펼침 포함해서도 0건)
  · 참고: 호스트 부하(loadavg 8~15, 병렬 트랙들의 헤드리스 브라우저)가 높을 때 이 환경에서만 boot/collect evaluate timeout 이 간헐 발생(같은 코드로 재실행 시 PASS).
- 스크린샷: `/workspace/attachments/2026-12-31/v144-aqua-pick-preview.png` (3D 선택 카드 20종 · 흰동가리 선택) · `/workspace/attachments/2026-12-31/v144-aqua-hud-ref.png` (리더보드 5행 · 카운트다운 · 위험 ! 화살표 · 슬림 바 · 14cm 치어)
- 실기기(갤럭시) 미검증: 실제 터치 스크롤 관성 · 60fps · 배지/위험 펄스 애니메이션 체감 · 3D visK 변동 순간 크기 미세 튐 · 장시간 판에서 치어 크기 강제의 안정성.
