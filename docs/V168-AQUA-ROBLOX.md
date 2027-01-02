# v168 병렬 1 — 『오션 먹방!』 로블록스 Fish Eat Fish 원작(44391·44393) 감성 업그레이드

베이스 `origin/main` = `c55d247` (`?v=180`) · 브랜치 `dev/pickle-v168-aqua-roblox` · 워크트리 `work-v168-aqua-roblox`
푸시는 통합 배포 단계에서 1회. 이 브랜치는 **로컬 커밋까지만**.

## 1) 원작 5요소 → 구현
1. **거대 유리 수조 디오라마** (`petland-v108-aqua3d.js` → `mkTankLobbyTex` · `buildIslandGeo` · `buildSubGeo` · `buildShipGeo` · `buildStarfishGeo` · `buildDiorama`)
   - 밝은 아쿠아리움 대기실 창문 배경(카메라 y 추종 → 창문 띠가 항상 뒤) · 유리 프레임 기둥 21 + 천장 조명 48(InstancedMesh)
   - 공중 부유 바위섬 101(3종 InstancedMesh) · 노란 잠수함 7 · 침몰선 8 · 불가사리 44 · 선명한 미역 84
   - `Sprite 0` · `Sakuga 0` · NormalBlending 화이트아웃 0 유지, 드로우콜 +6 수준
   - 밝은 수조 팔레트 `A3.tankPal` (bg `#46bde2` 계열 · 안개 0.80배 · 빛줄기 9줄기 opacity 0.07)
2. **먹이 폭주! 비** (`petland-v106-games.js`)
   - `AQ_SPECIAL.rain`(주황 `#FF8A00` / 빨강 `#FF3B30`) · `aqStartFeedRain` · `aqUpdateFeedRain`(0.042s 간격, 상한 110)
   - FRENZY 발동 시 배너 `먹이 폭주!!` + 3D `A3.rainIM` **InstancedMesh 1콜**
   - 먹으면 `++N` 통통 튀는 팝(`bounce`, `merge:'rain'`), XP 15 · 한입 성장 0.12cm
3. **보물 상자 스폰 타이머** — `G.chestT`(첫 30s → 26~36s) → `aqDropChest` 로 위에서 `landY`(수조 바닥 근처)까지 낙하, 3D 금장 나무 상자(뚜껑·밴드·자물쇠) · 먹으면 코인 +40 · 황금알 +5 · 부스트
4. **황금알 누적 & 알 부화하기** — 포식 12마리마다 +1, 진주알 +2, 보물상자 +5, 황금 조개 +2 · `aqHatchFromBank`(황금알 1 소모 → 기존 `aqHatchEgg` 버프/스킨, 없으면 코인 알까기 모달)
5. **가로형 레이아웃** (`petland-v168-aqua-roblox.js` + `style-v168-aqua-roblox.css`)
   - 좌측 칩 3개(물고기 로그·상점·퀘스트, 배지: 먹은 수·코인·목표 남은 레벨) · 상단 중앙 먹이 폭주 타이머(112px) · 우상단 반투명 1~5위 순위표(172px, 행 23px) · 하단 중앙 행운/XP 한 줄 바 · 우하단 부스트 76px · 하단 보물상자 카운트다운 + 황금알 ×N/알 부화하기

## 2) #69640 (사용자 추가 지시)
- `formatAqSize`: `13.7cm → 1.2m → 3.79k → 10.72M → …` **상한 없이** (이름표·상단 칩·순위표·결과 카드 일원화)
- **Visual Scale Cap**: `aqVisCapLen` — knee 23.65 world 이하 identity, 그 너머 지수 포화로 **43.0 world(수조 높이 42%)** 상한. 플레이어·라이벌·친구 메시 전부 적용
- **줌 연동 이름표**: `aqLabelFontSize(zoomEff)` — 1× 12.5px → 0.46× ≈7.1px → 하한 5.0/4.2px, 알약 높이·오프셋도 함께 축소

## 3) 검증
- `node tests/v168-aqua-roblox.test.js` → **PASS 82 / FAIL 0** (구문·SAVE 불변·index 로드·무한 포맷·상한·줌 이름표·런타임 폭주/보물상자/황금알/디오라마/HUD jsdom·게이트 편입)
- 해시 핀 재계산: index.html `85cfbfcb3516c54f7160883f58f3ef492e4689b6e8ed2dd8293904efc5bb7764`
  (v153-mobile-perf · v164-perf-no2d · v165-no2d-rush-aqua · v167-arena-f5 핀 갱신)
- 표시 계약 갱신: v135-aqua-mega · v147-aqua-rush-polish · v160-aqua-eat-growth (formatAqSize · capVisLen · pellet 0.10/rain 0.12)
- `tests/ui-box-gate.js` aqua 스코프에 `#aqV168Chips · #aqChestTimer · #aqGoldEggBar · #aqHatchBtn` 편입 (전수 게이트는 `?v=180` 통합에서 1회)

## 4) 통합 배포 시 할 일
1. `?v=180 → 168` 전 스크립트/스타일 캐시버스터 승격 (index.html 의 v168 HUD 는 이미 `?v=180`)
2. `tests/*.test.js` 전수 + `ui-box-gate` 4/4 (390×844 · 360×640 · 844×390 · light/dark)
3. 실브라우저 스크린샷 재확인 — 특히 좌측 칩 ↔ 배너, 상단 타이머 ↔ FRENZY 바/순위표, 하단 카운트다운 ↔ 황금알 ↔ 행운 바 ↔ 부스트
4. Issue #1 코멘트
