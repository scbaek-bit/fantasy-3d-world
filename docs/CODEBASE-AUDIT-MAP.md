# 🗺️ CUBE PET LAND — 전수 코드 지도 (CODEBASE-AUDIT-MAP)

## ?v=123 요약 (2026-12-30, `main` `?v=123`, 이전 기준 `?v=121` `1b7c8ee84e`)

> **?v=123 실기기 긴급 마감 (2026-12-30, `main` `?v=123`, 부모 `1b7c8ee84e` = `?v=121`)** — 퀵슬롯 하단 접힘/펼침 · 상단 알약 비겹침 · 러시 보스바 `0px²` · 우하단 4버튼 웜크림 1톤 통일 (`#59878`·`43792`·`59899`·`59909`)
> 1. **전투 퀵슬롯 재배치 + 접기/펼치기 (`#59878`·`43792`, `js/petland-v105.js`·`style-v122-polish.css`)** — `#v105Quick` 을 캐릭터 발밑(left 132·세로 3칸)에서 **하단 중앙 HP 바 8px 위**(bottom `safe + 42px + --v118-vvbot`)로 이동하고 조이스틱 우측(128px)~우하단 액션 클러스터 좌측(`100vw-162px`) 한가운데 `50vw-17px` 에 세로로 쌓는다. `buildQuickBar` 에 `.v105-qlist`(3칸) + `#v105QToggle`(56×34 슬림 `[물약 아이콘 + ⌃/⌄]`) 추가 · **접힘 기본** · 상태 `localStorage['cpl-v122-qslot-open']` 저장. 펼침 = 가로 3칸(390px: 31px 컴팩트 ×3 + 2px 갭 = 97px, 조이스틱·스킬 버튼과 각 1.5px 여유) · ≤389px(실기기 360 CSS)는 같은 자리 세로 1줄(36px ×3), ≥412px 가로 36px ×3. 쿨타임 부채꼴 `.v105-qcd` 는 원형 inset 3px, 수호 부적 `11s` `.v105-qbuff` 는 `top:-22px` 칩 → **아이콘 정중앙 23px 반투명 다크 원형 오버레이**로 바꿔 `×N` 배지를 절대 가리지 않음(`on-buff` 링 제거).
> 2. **상단 지역 알약 ↔ 우상단 오락실 아이콘 비겹침 (`43792`, `style-v122-polish.css`)** — 원인: `.v9-tl-col`(82px부터 194px 고정)이 실기기 360 CSS 에서 `82+194=276` 까지 뻗어 우상단 열(`360-106=254`)과 22px 겹침. 가용 폭을 `min(194px, calc(100vw - 196px))`(좌 미니맵 열 82 + 간격 8 + 우상단 열 106)로 접힘·펼침 카드 모두 제한 + `#zoneChipTx` `text-overflow: ellipsis`(접힘/펼침 두 상태 규칙 모두 특이도 확보) · 펼침 카드 `#v96StoryChip`·`#vipChip`·`#eventChip`·`#coinChip` 행도 같은 폭 안에서 말줄임.
> 3. **펫 러시 보스 HP바 `0px²` (`#59878`, `style-v122-polish.css`)** — 보스 등장 시 슬롯 줄이 숨고 뒤로가기(`12~44`, `80~112`)만 남는 점을 이용해 `#rushBoss` 를 같은 줄 오른쪽(`left 52px·right 18px·transform none`, `top safe+66px = 80~106`)에 나란히 배치(뒤로가기와 8px 간격, `#arcadeFloatLayer` 는 `safe+120px` 아래 줄, 콤보 배지 `130~` 와 좌우 분리). 기존 `af-big`↔보스바·보스바↔뒤로가기 겹침 3건 제거.
> 4. **우하단 4버튼 1톤 통일 (`#59899`·`#59909`)** — 본게임(`#btnAttack/#btnSkill/#btnDodge/#btnJump`)·결투장(`.abtn.attack/skill/dash/rush`) 모두 `rgba(255,250,240,.88)` · `border 0` · `outline 0` · `box-shadow none` · `filter none` (`.ready` 초록 링·딥틸 공격 버튼·소프트 섀도 전부 제거). 크기 계층만: 주 공격 72px(본게임 rel `106,126` · 결투장 rel `176,176`) · 보조 52~56px(본게임 스킬 54·회피 52·점프 52 / 결투장 기술 56·회피 54·돌진 56). 쿨타임은 링 대신 **아이콘 위 반투명 다크 부채꼴**(`#btnSkill:not(.ready)::after` · `.abtn.skill::after`, `--gds-cd` 는 `petland-v92.js` `updateArenaSkillUI` 가 set) + 중앙 숫자/퍼센트 배지.
> 5. **캐시버스터·검증** — `?v=121 → ?v=123` 155곳(22파일) + `style-v122-polish.css?v=123` 마지막 링크 · `tests/v117-hub-roadmap.test.js` PASS 27,363 · `node --check` `petland-v105.js`·`petland-v92.js` 0에러 · Playwright `390×844`·`390×700`·`360×640`·`360×630`·`412×915`: `pageerror 0 · console.error 0 · 4xx 0` · 게이트 `overlap_pairs 0` — 본게임 접힘(퀵 접힘 & 펼침 둘 다)·상단 펼침(퀵 펼침 포함)·던전·결투장·오락실 허브·펫 러시 보스전(콤보 배지 켜짐 포함)·카페(VIP·받아치기). 긴 지명 말줄임(`설원 성채 깊은 숲 · 1일차 · 저녁`) 390/360 모두 0겹침.
> 6. **스크린샷** — `attachments/2026-12-30/v122-main-qs-collapsed.png` · `v122-main-qs-expanded.png` · `v122-rush-boss-clean.png` (+ 360 실기기 폭 `v122-main-qs-collapsed-360.png` · `v122-main-qs-expanded-360.png` · `v122-rush-boss-clean-360.png`).
> 7. **남은 것** — 360 CSS(실기기)에서는 조이스틱~스킬 버튼 사이가 70px 뿐이라 펼침 3칸을 가로로 못 넣어 **세로 1줄**(토글 바로 위)로 펼쳐진다(380px 이상에서 가로 3칸). 실기기 60fps·터치감은 헤드리스 미검증.

## ?v=121 요약 (2026-12-30, `main` `?v=121`, 이전 기준 `?v=120` `a235af0254`)

> **?v=121 통합 배포 (2026-12-30, `main` `?v=121`, 부모 `a235af0254` = `?v=120`)** — 👾 Quaternius `Ultimate Monsters` (CC0 1.0) 50종 전면 통일 교체 — 본게임 펫 30종·모든 미니게임 몹/보스 + 닫기 버튼 ✕ 통일
> 1. **통합 (`dev/pickle-v120-monster-pack` `04e49fe0ab` 병합)** — `assets/models/monsters/{big,blob,flying}/*_lite.glb` 100 GLB(풀+lite) + `manifest.json` + `docs/MONSTERS-CATALOG.md` + `CREDITS.md` (Khronos `100/100` 오류 0). 신규 `js/petland-v121-monsters.js` — manifest 표에서 50종 메타표(id·카테고리·한글명·targetHeight·scale·groundOffsetY·bbox)와 `ANIM`(big/blob/flying 클립맵)을 만들고 `W.monLoadJobs`(lite 50종 일괄 로드 → `W.ASSETS.mon`) · `W.monAliasPets`(펫 30키 → 같은 GLB) · `W.monClone(id,{h,tint,lambert,emissive,ground,center})` · `W.monPlay` · `W.makePetMonster`(기존 `W.makePet` API 동일: group/model/mixer/actions/bounds/play/setState/update/dispose) 제공. `W.loadAll` 은 몬스터 50종 lite + 주인공 5클래스 + 성문·가구·KK·VFX 만 로드(기존 `assets/pets/*.glb` 네모 동물 24 + 공룡 6 + `dragon.glb` + 해골 4 + 인물형 7 + 해양 6 로드 제거).
> 2. **본게임 펫 30종 = 100% 몬스터 (ID·도감·세이브 `cube-pet-land-v37-save` 불변 · `D.PET_MON` 매핑만 교체)** — `js/petland-data.js` `D.PET_MON`(dog→blob/dog · cat→blob/cat · bunny→blob/birb · chick→blob/chicken · pig→blob/pink_blob · cow→blob/yeti · fish→blob/fish · crab→blob/cactoro · fox→flying/alpaking · deer→flying/hywirl · penguin→blob/pigeon · bee→flying/armabee · beaver→blob/orc · koala→blob/mushnub · hog→blob/green_spiky_blob · parrot→flying/pigeon · caterpillar→blob/green_blob · monkey→blob/ninja · giraffe→flying/goleling · elephant→blob/alien · lion→flying/dragon · panda→blob/wizard · tiger→flying/dragon_evolved · polar→blob/mushnub_evolved), `js/petland-v107.js` 공룡 펫 6종 → flying 몬스터(glub·goleling_evolved·tribal·squidle·alpaking_evolved·glub_evolved · 옛 makePet 클립 패치·dino 썸네일 override 삭제). flying 펫은 구운 부양 높이를 `targetH×0.30` 로 제한. 포트레이트 `renderPortrait` 는 `pet.bounds` 로 프레이밍(비행형·날개 넓은 몬스터 잘림 0, 30/30 베이크). 가이드 요정 = `flying/dragon` 0.50m. 도감 2D 폴백에서 삭제된 `assets/pets/dinos/thumb/*` 제거.
> 3. **야생(`petland-wild-v93.js`)** — `REGION_ROSTER` 8개 지역 × 4역할(big·blob·flying 몬스터 25종) · `makeSkel` → `W.monClone` · 크기 확대 `ROLE_H { warrior 2.2 · rogue 1.4 · archer 1.5 · boss 2.8 }` · 설원 수호자 `big/yeti`(3.3m 얼음 틴트 + 푸른 오라 유지) · 황금 보물 슬라임 `blob/pink_blob`(2.7m 황금 틴트 + 왕관·코인링·빛기둥 유지).
> 4. **던전(`petland-dungeon.js`)** — `MOB_ROLES`·`ROOM_SRC` 몬스터 로스터(blob/green_blob·big/orc·blob/ninja·flying/squidle·big/orc_skull·blob/green_spiky_blob + 방별 big/cactoro·flying/ghost·blob/alien·flying/ghost_skull·blob/orc·big/tribal·big/blue_demon·big/monkroose·blob/yeti·blob/cactoro·flying/armabee_evolved) · `svBuildMobs` → `W.monClone`(101개 풀) · 수호자 `makeBoss` = 층 테마별 boss 5.0m(`stone orc_skull · desert mushroom_king · frost yeti · swamp mushnub_evolved · volcano demon · sky dragon_evolved`) · 배너·토스트 문구 정리.
> 5. **펫 러시(`petland-arcade.js`)** — `rushBuildEnemyPool` 몬스터 Lambert 풀 94(grunt `blob/cactoro` 36 · scout `blob/ninja` 26 · caster `flying/squidle` 10 · brute `big/dino` 12 + `big/tribal` 10, h 1.4/1.25/1.5/2.75) · 거대 보스 `big/demon`(2.0m×4.2=8.4m, `R.bossMon`) · 등장/돌진·강타 POP·HP 바 이름 '레드 데몬'.
> 6. **펫 서바이벌(`petland-arcade.js`)** — `SV_ROLES` 몬스터(minion blob/green_blob 1.4 · warrior big/orc 2.2 · rogue blob/ninja 1.4 · mage flying/squidle 1.5 · bomber blob/green_spiky_blob 1.4 · boss big/orc_skull 6.4m) · `svBuildEnemyPool`(56 풀, 틴트·글로우 유지) · 보스 이름 '거대 오크 왕' · 숨김 bossGroup 도 몬스터 · QA 훅 `arcadeDebug.svAddEnemy(role,x,z)` 추가.
> 7. **카페 손님(`petland-life.js`)** — 해골 손님 → `flying/ghost` 유령 손님(1.5m, mixer idle) · 문구 정리.
> 8. **모달 닫기 버튼 100% 통일 (#59832)** — `style-v120-minigame-slim.css` ⑧ 텍스트 알약(← 광장으로/← 돌아가기/← 닫기) 폐기 → ✕ 32×32px 원. 신규 `style-v121-modal-x.css` 가 모든 `.v9-sheet` 헤더 닫기·`#arenaClose`·`#v101Roadmap .v9-back`·`.aeg-x`·`.aqr-x`·`#dgMapClose`·`.m3-help-x`·스킬 교체·주사위 파크·랭킹·출석·`#hudMenuClose` 를 글자 0 + 표준 선형 ✕ 14px SVG + `#EAE6DF` 원(테두리 0·그림자 0·blur 0)으로 덮고 헤더 우측 예약 폭 56px. 신규 `js/petland-v121-ui.js` — 정적·동적 닫기 버튼에 `aria-label="닫기"` 부여(MutationObserver). 이전 `assets/pets/*.glb` 폴더 삭제.
> 9. **캐시버스터·검증** — `?v=120 → ?v=121` 150곳 + 신규 태그 2개 · `SAVE_KEY`/`SAVE_VERSION`/`/preview/` 무접촉 · `node --check` 11파일 0에러 · `tests/v117-hub-roadmap.test.js` PASS 27,363 · Playwright 390×844 콘솔 에러 0·404 0·pageerror 0 · 포트레이트 30/30 · 필드·허브·로드맵·출전·던전·결투장 `overlap_pairs 0` (러시 보스 바 ↔ `#v59Back`/부동 텍스트 54px² 는 v120 기준선에도 있는 기존 겹침).
> 10. **스크린샷** — `attachments/2026-12-30/v121-main-pet.png` · `v121-arena-monsters.png` · `v121-rush-horde.png` · `v121-survival-monsters.png` · `v121-modal-close-x.png` (+ `v121-roadmap-x.png` · `v121-svprep-x.png` · `v121-arena-ladder-x.png` · `v121-rush-boss.png` · `v121-dungeon-monsters.png`).
> 11. **남은 것** — 실기기 60fps·로딩 체감(50 lite 9.4MB · SwiftShader 헤드리스는 스키닝 몬스터 풀에서 매우 느림) · 러시 보스전 실기기 난이도 · 던전 수호자 5.0m/서바이벌 보스 6.4m/러시 8.4m 거대 스케일은 기존 연출 배율 유지(manifest boss 2.8m 는 일반 보스 기준).

## ?v=104 요약 (2026-12-29, `main` `?v=104`, 이전 기준 `?v=103` `5d03e709b4`)

> **?v=104 통합 배포 (2026-12-29, `main` `?v=104`, 부모 `5d03e709b4` = `?v=103`)** — 🦖 공룡 6종(CC0 Quaternius) 펫 러시 투입 · T-Rex 거대 보스 · 랩터 떼 5~8/7~12마리 밀도 · 졸개/분대 경량 LOD · 이중 스티커 POP 글씨 · 매치-3/타일 킹 개편 + 실기기 긴급 2건(목표 칩 1줄 안내·대사 카드 겹침)
> 1. **`dev/pickle-v104-dinos-assets` 병합 (`5a74d0389f`)** — `assets/pets/dinos/{trex,triceratops,velociraptor,stegosaurus,apatosaurus,parasaurolophus}.glb` 6종(CC0 1.0 · 242~335KB · 6클립 Idle/Walk/Run/Attack/Jump/Death) · `petland-world.js` `W.ASSETS.dinos` 6종 병렬 로드.
> 2. **`dev/pickle-v104-pop-and-minigames` 병합 (`d1b2aa6da9`)** — 신규 `js/petland-pop-text.js`(이중 스티커 흰→검→원색 + 좌상단 흰 젤리 광택 + 별 3개 `window.CPL_POP.show(text, sub, kind, x, y)`) · `js/petland-match3.js`(보드 흰 판/테두리 제거·타일 +28% 확대·`힌트 보기` 딥틸 `#0F766E`·`COMBO ×N` POP·특수 합체 28ms 히트스톱+코인 보너스) · `js/petland-v96-games-b.js`(`펫 타일 킹` 거대 흰 매트 제거·도구 4개 불투명 `#FAF8F4`·`같은 3개 모으기 · 황금=보너스`·클릭 1.14× 팝·5연속 셔플 무료+1).
> 3. **펫 러시 공룡 적·보스 + LOD (`js/petland-arcade.js`·`petland-v96-boss.js`)** — 졸개 풀 76마리 전부 공룡: `velociraptor`(grunt 28·scout 22) · `parasaurolophus`(caster 8) · `triceratops`(brute 10·2.25m) · `stegosaurus`(brute 8·2.45m) · **T-Rex 보스**(base 2.0m×4.2=8.4m, 풀 리깅·PBR·그림자, Run/Attack 2액션, 앞쪽 판정 `RUSH_BOSS_FRONT 8.4`·정지선 `-11.8`·바 `Y 10.0`·이름 `티라노사우루스 T-Rex`·돌진 예고 `!` POP). 졸개 76마리 전부 `MeshLambertMaterial`·그림자 OFF·달리는 자세 1프레임 고정(Death만 재생) · 분대 풀 16→**48명**(클래스 템플릿 5개 클론·Lambert·그림자 OFF·무기 소품까지 Lambert·mixer 격프레임 스태거) · 리더만 풀 PBR·그림자 유지.
> 4. **랩터 떼 밀도·게이트 (`#56453`, `js/petland-arcade.js`)** — `enemyCap 80` · 초반 `prog<0.3` 스폰 계수 `0.24→0.62` · 팩 크기 `2~3→5~8`(초반) / `3~5→7~12`(중후반) · `rushSpawnSwarm` 한 줄 5마리×2줄 대형 · 중형 호위 4~5/6~8 · 초반 caster에도 랩터 4~5 호위 · **게이트 통과 직후 0.6초 무적**(`gateGuardT`) · 분대 간격 `0.98×1.02` · 성장형 게이트 표시=`gain` 일치 · `CPL_POP` 연결: 정예 처치 `CRIT!`·연쇄 폭파 `연쇄 폭파!`·분대 증가 `+N`·보스 등장 `T-Rex!`·보스 격파 `BOSS 격파!`·돌진 예고 `!`.
> 5. **실기기 긴급 (`#56600`·`#56617`)** — `온보딩` 개발자 용어 제거 → 상단 `safe+104px` 1줄 28px 12px 토스트 `목표 칩에서 언제든 이어서 해요` + 나침반 3D 아이콘(`compass.webp`) · 대사 카드(`#poke`) 열리면 플로팅 힌트(`fairyHide`) 즉시 숨김(겹침 0) · `강아지` 배지를 카드 밖 돌출(`bottom:-8px`)에서 포트레이트 아래 내부 배치(카드 내부 100%) · 목표 칩 노란 점 좌우 여백 · `온보딩 이어하기` → `목표 이어하기`.
> 6. **캐시버스터·검증** — `?v=103 → ?v=104` 118곳(index 89 · arcade-play.css 18 · clean 1 · maps 1 · arcade-ui AV 1 · v106 7 · 신규 `petland-pop-text.js?v=104` 태그 1) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/`/`petland-data.js` 무접촉 · `node --check` 전 수정 JS 0에러 · Playwright 390×652: 콘솔 에러 0·404 0 · 공룡 6종 로드·풀 76 Lambert/그림자 OFF·보스 Standard/그림자 ON · 성장 게이트 `gain 5 → squad 4→9`·0.6초 보호 중 피해 0 · 팩 초반 5~8/중후반 7~12 · POP 4종(CRIT/연쇄 폭파/BOSS 격파/! 예고)+분대 +N 실발생 · 매치3 보드 `rgba(0,0,0,0)`·border 0·힌트 `rgb(15,118,110)` · 타일킹 스테이지 투명·도구 4개 `rgb(250,248,244)` opacity 1.
> 7. **스크린샷** — `attachments/2026-12-29/v104-rush-dinos-pop.png` · `v104-match3-big.png` · `v104-tileking-clean.png` (+ `v104-ui-fixes.png`).
> 8. **남은 것** — 실기기 60fps·터치감(headless SwiftShader 미검증) · T-Rex 보스전 실기기 난이도 체감.

## ?v=103 요약 (2026-12-29, `main` `?v=103`, 이전 기준 `?v=102` `a6ab41b28b`)

> **?v=103 통합 배포 (2026-12-29, `main` `?v=103`, 부모 `a6ab41b28b` = `?v=102`)** — 🐠 `dev/pickle-v103-aqua-gacha-fun` (`8c8b1aeda6`) 수동 병합(알 8종·특수 아이템 3종·10콤보·천적 돌진/회피·실제 유저 닉네임 75종) + 안내 바 잘림·자동 공용 방·결과 카드 1톤·본게임 HUD·메모리 누수 수술 + 실기기 긴급 3건(43633·43635·43637)
> 1. **`dev/pickle-v103-aqua-gacha-fun` 병합 (`js/petland-v106-games.js`·`js/petland-v108-aqua3d.js`)** — 3-way 병합(충돌 0): `?v=102`의 안내 바 stroke 제거·캐시버스터 변경 100% 보존 · **알 4종→8종**(일반 0%·산호 0.5%·진주 1%·심해 2%·화산 3.5%·빙하 5%·황금 8%·무지개 15%) · **특수 아이템 3종**(자석 진주 5초 흡입·방패 거품 1회 방어·별가사리 6초 ×2 성장) · 10콤보 체인 보상(+35% 속도·코인 8→30) · 큰 천적 `!` 돌진 예고(0.6초)→0.36초 돌진→회피 보너스 · AI 물고기 닉네임 75종(`민준99`·`서연`·`초코우유`·`jinho_k`·`Luna07`…).
> 2. **아쿠아 안내 바 잘림 0 (`#55939`, `js/petland-v106-games.js`)** — 부제 `1장 산호초 · 초록=먹이 / 빨강=위험`(초단축 `AQ_BIOME_TINY`) + 렌더러 적응 축소(본문 15→13px · 부제 12→9.5px)로 `…` 말줄임 0건.
> 3. **자동 공용 방 백그라운드 접속 (`#55971`·`#56209`, `js/petland-arcade-ui.js`·`v106`·`v101`)** — 로드 1.4초 뒤 버튼 없이 `cpl91-PUB1` 확인 → 빈 자리(<6명) 합류 / 없으면 방장 생성 / 6명 꽉 차면 `PUB2`·`PUB3` 자동 증설 / 방장 이탈 시 자동 재체크·재호스팅(실측 2.1~2.8초) · `full` 신호 즉시 다음 방 · 정확한 오류 표시(`peer-unavailable`/`network`/`webrtc`/`server-error`/코드 오류) + 공개 STUN 5종 · 수동 코드 방 유지 · 자동 공용 방 `.on`이 일시정지·정산을 막지 않게 v101/arcade-ui 가드 수정(`#aquaRoomModal.open`만 차단).
> 4. **결과 카드 1톤 전면 통일 (`#56184`·`43635`, `arcade-play.css`·`v106`·`v96-meta`)** — 불투명 웜 크림 `#FAF8F4`(60%) · 뉴트럴 타일 `#F1EDE6`(30%) · 딥 틸 `#0F766E` 단일 포인트(10%, 주 버튼 **`다시 도전`** 1개) · 패배 모순 배지 `목표 달성` 제거→`3D 아쿠아 · 1장` · 연어색 박스·흰 테두리·버튼 하단 립 전부 삭제 · `+0` 빈 보상 칸 숨김 · 버튼 전부 높이 44px·radius 14px · `max-height: calc(100dvh - 36px); overflow-y:auto` → 390×652 하단 버튼 100% 비잘림(실측 카드 562px·버튼 최저 595px < 652) · 펫 러시 핫칩·희귀 드랍 배너도 뉴트럴 타일.
> 5. **미니게임 단계 모달 (`#43633`)** — 다크 네이비 프레임(`style-v63-maps.css`) 제거 → 뉴트럴 타일 `#F1EDE6`·테두리 0·패딩 0 · `3단계 플레이!` 립(`box-shadow`) 제거 + 딥 틸 · 불투명 크림 시트.
> 6. **본게임 상단 알약·우측 원형 버튼 (`#56101`·`#56120`·`43632`)** — `zoneChip`·`questLine` fit-content·줄바꿈(말줄임 0)·`rgba(10,16,24,.60)`·`border:0`·이중 테두리 제거 · 지명 초단축 14종 · 우측 원형 버튼(오락실·결투왕·카페·가방·전체화면·설정·더보기·대표 펫 링+좌측 채팅/도감/⬇) 흰 테두리 0 + 60% 틴트 · `−`(pr-lv) 배지 하단 중앙 정렬(중심 354=354)·높이 15px·딥 틸 · 공통 숫자 `font-variant-numeric: tabular-nums`.
> 7. **메모리 누수 수술 (`#56171`, `js/petland-v108-aqua3d.js`)** — 원인: `SkeletonUtils.clone` 이 만든 스킨드 메시의 `skeleton.boneTexture`(8×8 RGBA32F DataTexture)가 엔티티 제거 후에도 GPU 에 잔존. `disposeEnt` 에 스켈레톤 dispose 추가(플레이어 교체·먹이·라이벌·친구·school·stop 전부 경유) + 친구 링 geometry dispose. 실측(390×652, 60초, Playwright): 수정 전 textures 380→1267(+887) → 수정 후 264→143(최대 280, 증가 0) · geometries 140→152(3D 특수 아이템 풀 상한, 고정) · DOM 노드 1385 고정 · JS heap 257MB 고정 · `gl.createTexture` 스택 전량 `setTexture2D`(뼈 텍스처).
> 8. **펫 러시 플레이 (`#43637`, `arcade-play.css`·`petland-arcade.js`·`arcade-ui`)** — 중앙 거대 플로팅 → 동시 1개 · 1줄 알약(`top: safe+118px`·높이 28px·13px·`rgba(10,16,24,.60)`) + id 기반 innerHTML 갱신(매 프레임 churn 0) · `←`·무기 칩(`.wpill`)·`▾` 같은 행 수직 중심 68px 일치.
> 9. **캐시버스터·검증** — `?v=102 → ?v=103` 121곳(index 89 · arcade-play.css 18 · arcade-ui AV 1 · v106 7 · clean 1 · docs 5) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/`/`petland-data.js` 무접촉 · `node --check` 5파일 0에러 · Playwright 390×652 콘솔 에러 0·404 0 · 자동 공용 방 MockPeer 상태 머신 6케이스(T1 자동 PUB1 방장 · T2 손님 puba n=2+hi→s · T3 6명째 full · T4 만원→PUB2 방장 · T5 빈자리 합류 · T6 만원 PUB1→PUB2 자동 합류) + 실 PeerJS 클라우드 방장 생성·방장 이탈 2.1초 재호스팅 확인(headless 2페이지 WebRTC 데이터 채널 open 은 환경상 미성립).
> 10. **스크린샷** — `attachments/2026-12-29/v103-aqua-play.png` · `v103-result-card.png` · `v103-main-hud.png` (+ `v103-rush-hud.png` · `v103-stage-modal.png`).

## ?v=103 요약 (2026-12-29, `main` `?v=103`, 이전 기준 `?v=101` `ca03ffdf62`)

> **?v=103 완료 요약 (2026-12-29, `main` `?v=103`, 이전 기준 `?v=101` `ca03ffdf62`)** — 🐠 3D 아쿠아 상단 HUD 줄 정리 + 박스 내부 광학 정렬 + 라인 테두리 0 + 하단 버튼 내림 + 전역 플랫 글래스
> 1. **아쿠아 성장 줄을 ← 같은 행으로 (`#55880`·`43624`, `arcade-play.css`)** — `.v59-slots`(성장·속도·XP×·▾) `left 60 · top safe+48 · h 40 · gap 6 · right 12` → ← 오른쪽 같은 가로 행(수직 중심 오차 0.0px, ←↔첫 칩 8px) · 3개 `.v59-slot.buff` `flex:1` 균등 폭(390px 86.67px · 360px 76.67px, padding 0 8px · gap 4px · b 12px · i 12.5px, ≤350px 11px) · FRENZY 바 `top safe+100` = 슬롯 아래 순수 여백 12px.
> 2. **박스 내부 광학 정렬 (`#55844`)** — Lv pill `padding 4px 10px 0 12px`(pill 좌표 유지, 잉크 dx +0.17 · dy -0.33) · 칩 em/b `translateY(1px)` · 버프 b/i `translateY(2px)` · FRENZY em/b `translateY(1.5px)` · 부스트 span/b `translateY(1px)` · ←/▾ svg `translate(-0.5px,-0.5px)` → 실측 잉크 중심 오차 전부 ≤0.33px · 내부 여백 대칭(칩 7.67/7.67 · 버프 16/16.33 · FRENZY 10.67/10.33 · ← 11.67/11.67 · ▾ 11.67/11.67).
> 3. **라인 테두리 제거·하단 버튼 내림·안내 바 (`#55939`·`#55926`, `arcade-play.css` + `js/petland-v106-games.js`)** — 아쿠아 상단 칩·스탯·←·▾·FRENZY 바·트랙·알까기·친구 방 1px border 전부 0(부스트 원형 conic 게이지 링만 유지) · 안내 배너 캔버스 stroke 제거 · `#aquaRoomBar`/`.v59-boost` bottom `safe-area + 18px` · `#aquaEggBar` bottom `safe-area + 70px`(친구 방과 8px 간격).
> 4. **전역 플랫 글래스 (`#56030`·`#56043`·`#56056`·`#56067`·`#56088`, `arcade-play.css` + `style-v109-clean.css`)** — bg 있는 UI `border: 0` · 상시 HUD `rgba(...,.60)` · 글씨 많은 모달·패널(`#arcadePause.v59m`·`#v59InfoDrawer .v59-info-sheet`·`.aeg-card`·`.aqr-card`·`--cln-sheet/glass/glass2`) `.85` · `backdrop-filter: none` 전면 제외 · 박스 `overflow: hidden`·이미지 `object-fit: contain`·균형 패딩.
> 5. **캐시버스터·검증** — `?v=101 → ?v=103`(index 89 · arcade-play.css 17 · arcade-ui `AV` 1 · v106 7) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/`/`petland-data.js` 무접촉 · `node --check` 2파일 0에러 · Playwright 390×652 1장 `attachments/2026-12-29/v102-aqua-hud-gap.png`(← 줄 성장/속도/XP×/▾ 정렬 · FRENZY 12px 여백 · 잉크 광학 실측 · 콘솔 에러 0 · 404 0).

## ?v=101 요약 (2026-12-29, `main` `?v=101`, 이전 기준 `?v=100` `a1d28f5c59`)

> **?v=101 완료 요약 (2026-12-29, `main` `?v=101`, 이전 기준 `?v=100` `a1d28f5c59`)** — 🐠 3D 아쿠아 먹방 `#55767` "나보다 작은데 크다고 함" 근본 완치 — 표시 정수 `cm` 단일 기준(`V106.aquaRel`) 하나로 이름표 색(초록 `<`·노랑 `===`·빨강 `>`) · 먹기/먹힘 · "헉! 너무 커!" · 3D 붉은 오라 · 심장 소리가 100% 일치 (8% 유예 `AQ_REL_DANGER 1.08` 제거)
> 1. **cm 단일 기준 (`#55767`, `js/petland-v106-games.js`)** — `aqCmOf(aqEffOf(size, visK))` 정수 cm만 비교: `canEat = otherCm < ownerCm`, `equal = otherCm === ownerCm`, `dangerous = otherCm > ownerCm` · `aqPlayerEff` 캐시(`_pvk`) 제거 후 시작·프레임 끝에서 `G.cm` 확정(레벨업 직후 1프레임 불일치 0) · `aqPlayerCm`/`aqFoodCm`/`aqRivalCm = aqRelVis().rCm` · **`V106.aquaRel`** 노출로 3D 레이어도 같은 판정 · 2D 폴백 먹이·라이벌·플레이어·친구 크기 `eff` 기준 그리기 · "헉! 너무 커!" 도 `aqRelVis` 정수 cm 기준
> 2. **3D 정규화 '화면 최장 변' 기준 (`#55767`, `js/petland-v108-aqua3d.js`)** — `prepFishTemplate` `max(sz.x,sz.y,sz.z)` → `max(sz.z, sz.y × BANK_Y_SCALE 1.15)`(수영 yaw ±90° + bank 세로 1.15배 반영, `screenK` 반환): 해파리 `1.09→1.26` · 바다거북 `1.49→1.13` → 모든 종 3D 화면 최장 변 = `3 × eff` logical px · 3D 붉은 오라(`rCm > pCm`)·심장 소리(`V106.aquaRel.rel.dangerous`, 1.22× size 비율 제거)가 같은 정수 cm 판정
> 3. **캐시버스터·검증** — `?v=100 → ?v=101`(index 89 · arcade-play.css 15 · arcade-ui `AV` 1 · v106 7) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/`/`petland-data.js` 무접촉 · `node --check` 2파일 0에러 · Playwright 390×652 1장 `attachments/2026-12-29/v101-aqua-cm-ssot.png`(이름표 초록/빨강/노랑 색 ↔ `나` cm 정수 비교 100% 일치 · 콘솔 에러 0 · 404 0)

## ?v=100 요약 (2026-12-29, `main` `?v=100`, 이전 기준 `?v=99` `725f185243`)

> **?v=100 완료 요약 (2026-12-29, `main` `?v=100`, 이전 기준 `?v=99` `725f185243`)** — 🎉 펫 러시 3막 리듬 리디자인 · 빨간 띠 폭탄 통 연쇄 폭파 · 쏘면 뒤집히는 성장형 에너지 장벽 · 균일 4.2× 보스 + 본게임 PBR 색감 통일 · 3D 렌더 보상 아이콘/무기 프리로드/슬림 OD 빔/분대 1:1 줄기
> 1. **3막 스테이지 리듬 (#55629·#55807, `js/petland-arcade.js`)** — `rushBuildPlan` 재작성: 1막(0~30%) 시작 직후 쉬운 오크통 2통(HP 7 무기 / 11 분대+2, **자연 통 비율 길이:지름 1.15:1 고정**(rad 0.94·len 2.16m) + 0.52m 간격, `spawnBarrelRow`) → 첫 에너지 장벽 `+2`/`×2`(A=16 → 시작 1.5초 통 아이콘↔숫자판 투영 겹침 **0**: oak 112~282×354~417 vs gate 119~274×290~349) → 2막(30~75%) 낮은 HP 빠른 보상 통 vs 높은 HP 대박 통 + 파랑/빨강 동시 선택 + **움직이는 게이트**(gi3·gi5) + weapon·grow·choice → 3막(75~100%) 거대 보스 + 좌우 플랭크 졸개 떼 + 폭탄 통. `act` 필드 추가.
> 2. **빨간 띠 폭탄 통 연쇄 폭파 (#55629)** — `it.bomb` 행에서 통 1개를 폭탄 통으로(HP dart×0.75~1.15, 6~lowCap) · `rushMakeOakBarrel` `opt.bomb`: 붉은 나무 틴트 + **빨간 띠 5줄**(0xff1a0a emissive 1.15) + `bomb_skull.webp` 3D 폭탄 아이콘(빨간 네온 외곽선 + "폭탄") · `detonateBombBarrel`: 반경 `RUSH_BOMB_RADIUS 8.5m` 졸개 전멸(30dmg) + 0.1s 지연 연쇄(다른 폭탄 통) + 4.6m 내 일반 통 파괴·바리케이드 -5 + 보스 3% + 링3·파편 96개 버스트 + `hitstop 0.11` + 보너스 코인 `6+3×킬`·콤보 + 플로팅 "연쇄 폭파! N킬 +M코인". `finishRush` coins/bonus에 `bombCoins` 합산. 실측 12마리 배치 → 13~16킬·+45~54코인.
> 3. **성장형 에너지 장벽 직관화 + 실제 뒤집힘 (#55629·#55735)** — `pg.x`(미정의)→`pg.cx` 히트 판정 NaN 버그 완치(실기기에서 절대 안 뒤집히던 원인) · `need = clamp(V+2,3,5)`(S.1 5발: -3→0→+1→+3→+4, 3발째 +1) · `rushGrowCol(p)` 빨강(255,58,48)→주황(255,150,36)→파랑(56,168,255) 보간으로 숫자·벽·글로우·기둥·스파클·게이지 실시간 색 전환 + 매 탄 버스트/링 + '뒤집힘!' 후 최종 +V+1(`gain`).
> 4. **거대 보스 균일 4.2× + 본게임 PBR 색감 통일 (#55693)** — `RUSH_BOSS_SCALE 4.2`·`WIDE 1.0`·`petland-v96-boss.js` `setScalar` 균일(x=y=z, 찌그러짐 0) · 히트박스 `HALFX 2.35 / HALFZ 2.6`·`RUSH_BOSS_BAR_Y 13.2` · 초기 졸개 20마리 좌우 플랭크(|x| 2.35~3.95) + 소환 가드 2.45m + 보스에 가린 졸개 HP 바 숨김·바 간격(30/10px) · 2페이즈 소환 6마리 · **보스 격파 피니시**: `slowT 0.5`(0.34×)·`hitstop 0.30`·`finishDelay 1.05`(결과 카드 지연)·3D 금화 40개 코인 분수(2파도 26+14, 중력 17.5·바운스·스핀)·confetti 40 · 색감: forest `expo 1.06 · sun 0xfff0cc 1.38 · hemi 0.22(0xfff4e2/0x86b86a) · fog 0xd6ecff 54~172` · `rushStone` 따뜻한 크림 사암 · 노면 `W.tex.cobble` 클론 · 타워 `rushStone` · 보조광 0.30→0.10 · 구름 emissive 0.04/env 0.2 · scenery env 0.28 · 보스 emissive 0x3a0c08·0.32·aura 0.26 · 졸개 tint 0.30/0.36·glow 0.06 · 무기 glow 0.28.
> 5. **졸개 밀도 2~2.5배 (#55704)** — `enemyCap 44→56` · 풀 76(grunt 15+10·scout 15+10·caster 9·brute 17) · 스폰 간격 계수 0.72→0.42 · 팩 2~3(초반)/3~5(중후반)·정찰 3~5·방패 호위 2~3, 초반 졸개 HP 1~2 유지 · 보스 에스코트 1.0s·3마리(최대 48).
> 6. **3D 렌더 보상 아이콘·무기 프리로드·슬림 OD 빔·분대 1:1 줄기 (#55735·#55738·#55748)** — 손그림 캔버스 낙서 전면 삭제 → `RUSH_ICON_ART`(무기 `survival-aqua/sword.webp` · 분대 `brand/starter-knight.webp` · 펫 `mechanics/gold_pet.webp` · 폭탄 `mechanics/bomb_skull.webp`) + `rushSilhouette` 12방향 네온 외곽선 · 무기 8종 `art` 전부 실파일(orb/thousand_daggers/celestial_sword/fireball/ice_lance/lightning/typhoon_axes/aura) + `rushPreloadArt()` + onload 재드로잉(`needsUpdate`) · OVERDRIVE 탄환 `odray`(0.11×2.15m 흰 코어 + 금/시안 림 + AdditiveBlending 꼬리 2.5m, 금빛/시안 교대) · **분대 인원 ↔ 줄기 1:1**(×1→1 ×2→2 ×5→5 ×6+→최대 7, OD +1 최대 7, 초과 인원 데미지 +14%/명·연사 +5%·속도 +2%) + 대형 앞줄 7열(0.8m) 병사 총구에서 직접 발사.
> 7. **캐시버스터·검증** — `?v=99 → ?v=100`(index 89 · arcade-play.css 15 · arcade-ui AV 1 · v106 7) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/`/`petland-data.js` 무접촉 · `node --check` 4파일 0에러 · Playwright 390×652: 콘솔 에러 0·404 0 · 오프닝 1.5초 겹침 [] · grow flip `-3→+1→+4`·wall `#ff3a30→#ff8426→#2ea8ff` · bomb 12마리→13~16킬·+45~54코인 · boss scale [4.2,4.2,4.2]·flank ≥2.17m·보스 가슴 위 졸개 바 0.
> 8. **스크린샷** — `attachments/2026-12-29/v100-rush-bomb-opening.png`(오프닝 통 7/11 + ×2/+2 겹침 0 + 빨간 띠 폭탄 통 + 연쇄 폭파) · `v100-rush-grow-gate.png`(뒤집힌 성장형 장벽 +4·게이지·"뒤집기 성공! +4 게이트!").
> 9. **남은 것** — 실기기 60fps·터치감 미검증(headless) · 밸런스 봇 시뮬은 메모리 절약 지시로 중단(적 밀도 0.42 계수·성장형 5발은 실기기 체감 확인 필요) · 코인 분수는 보스가 먼 거리에서 격파될수록 작게 보임.

## ?v=99 요약 (2026-12-29, `main` `?v=99`, 이전 기준 `?v=98` `091956adbd`)

> **?v=99 완료 요약 (2026-12-29, `main` `?v=99`, 이전 기준 `?v=98` `091956adbd`)** — 🔥 펫 러시 레퍼런스 리뉴얼: 가로 오크통 보상 배럴 · 에너지 벽 게이트 · 머즐 플래시/탄환 볼륨 · 거대 보스
> 1. **거대 가로 오크통 보상 배럴 (#55578, `js/petland-arcade.js`)** — 빨간 드럼통/네모 장애물 대신 다리 폭(±4.86m)을 2~3개로 꽉 채우는 눕힌 오크통(LatheGeometry 볼록 통 · 512px 판자 텍스처 `rushOakTex` · 쇠 테두리 3줄 Torus). 정면에 **초대형 흰 HP 숫자**(`rushHpDraw` 512×256 캔버스, 타격마다 즉시 갱신) · 통 위 둥둥 **네온 초록 외곽선 보상 아이콘**(무기↑/분대 +1~3/펫 강화, `rushRewardTex` 12방향 초록 실루엣 + 초록 글로우·halo, 높이 iconBaseY≈3.4m, sin 바운스). 같은 줄에 **낮은 HP(9~22+) 1개 + 높은 HP(55~90+) 1~2개**(stage·진행도에 따라 상한 완만 상승, `spawnBarrelRow`) — 어느 줄을 노릴지 즉시 선택. HP 0 → **팡! 파편 14개+불꽃 12+흰 플래시 5+링** `shatterOak` → **보상 아이콘이 분대로 쑥 흡수**(`rewardFlyers` 0.34s 가속 비행 → `rushApplyBarrelReward`: 분대 합류 팝·무기 획득/강화·펫 강화 Lv+). 맞을 때마다 0.07s 스로틀 **흰 스타 플래시+주황 불꽃+나무 파편 6** `rushHitOak`. 못 깬 통에 부딪히면 보상 없이 깨짐("보상 놓침!"). S.1 시작 3초 안에 **첫 줄 오크통 2개(HP 9 무기 / HP 13 분대 +2) → 첫 게이트(+2/+3) 조합**(계획표 `reward` 줄 A=4.6, z0=-4.6). 장애물 계획표 `barrel` 2/3 + `barrier` 1/3.
> 2. **투명 광택 에너지 벽 게이트 (#55578)** — 액자 카드 → **양끝·가운데 금속 기둥 사이 다리 반폭(-4.62~+4.62m)을 좌/우 반으로 가르는 반투명 에너지 벽**(`rushEnergyTex` 상하 밝은 테두리+대각 시트+스캔라인, 파랑 `#2a9bff` / 빨강 `#ff3434` / 골드 `#ffb02e`, opacity 0.76 펄스·대각 시트 흐름·통과 시 0.42). 숫자판은 **512×576 · anisotropy 16 · Linear/Mipmap 유지**(`makeGatePainter`) 배경 투명 + 흰 숫자(104·82·64×K) + 진한 외곽선 + 네온 글로우. 스파클 별 3개씩(총 6) 트윙클 · 글로우 2 · 움직이는 게이트는 경계선 split ±1.55m 좌우 이동(`rushGateLayout`), 통과 판정은 `squadX < split` 좌/우 반. 통과한 벽은 z>1.0에서 즉시 정리(카메라 아래 거대 숫자 잔상 제거).
> 3. **머즐 플래시 & 탄환 볼륨 (#55578)** — 발사 순간 줄기마다 **흰/골드 불꽃 콘 + 흰 별 섬광**(`rushMuzzle`, 풀 24, 0.055~0.075s, NormalBlending으로 밝은 노면에서도 쨍하게) · 탄환 3층(core/rim/tail) 지오메트리 **1.3~1.4× 굵고 길게**(orb 0.21×0.80·tail 1.56m 등 11종) + 테일 알파 강화(0.24→0.30, 0.62→0.82, 1.0).
> 4. **압도적 거대 보스 (#55598 추가 지시)** — `js/petland-v96-boss.js` `rushPattern` 스케일 **2.35× → 3.7×**(좌우 ×1.55 = `scale [6.29, 3.7, 3.7]` → 실측 폭 ≈6.5m = 다리 폭 70%, 높이 ≈11m, 화면 55% 폭). **머리 위 인월드 보스 HP 바** `project(B.x, 5.2 → 11.4, B.z)` — 화면 y≈175px(상단 DOM 보스 바 106~132px 아래)로 잘리지 않게. 보스 바가 뜨면 좌상단 무기 칩 숨김(`#arcadePlay.rush-boss-on #v59Slots`, `petland-arcade-ui.js`+`arcade-play.css`). **피격 히트박스 확장** `RUSH_BOSS_HALFX 3.4 / HALFZ 3.9`(3.2·3.3m 명중, 3.6·3.8m 빗나감 실측). **보스 프레이밍 카메라**(`bossCam` 앞·아래로 당김 + 보스가 가까우면 살짝 물러남 `_bz` — 머리가 상단 바 아래 유지). **졸개 무리**: 보스 등장 시 뒤에 16마리 + 1.45s마다 2마리 추가 소환, 2페이즈 소환 5.0s→2.9s·4마리.
> 5. **캐시버스터·검증** — `?v=98 → ?v=99`(index 89 · arcade-play.css 15 · arcade-ui AV 1 · v106 7 · `petland-v96-boss.js?v=99`) · `SAVE_KEY`/`SAVE_VERSION`//preview//petland-data.js 무접촉 · `node --check` 4파일 0에러 · Playwright 390×652 콘솔 에러 0·404 0·PASS 10/10. 실측: S.1 `squadN 1 · hp 1`, 첫 줄 oak `HP 9(무기)/13(분대+2)`, 게이트 `walls 2 · 512×576 · aniso 16 · tw 6`, 오크통 9→0 파괴·flyer `(x −2.43, y 3.4)`→무기 획득 Lv.2, 게이트 통과 `1→3`(+2), 3통 줄 `[17, 55, 57]`, 보스 `[6.29, 3.7, 3.7]`.
> 6. **스크린샷** — `attachments/2026-12-29/v99-rush-barrels.png`(S.1 오크통 5/13+초록 아이콘+머즐·탄환) · `v99-rush-energy-gate.png`(에너지 벽 ÷2/+4+분대×6+몰려오는 무리) · `v99-rush-boss.png`(거대 보스 3.7×+HP 바).
> 7. **남은 것** — 실기기 60fps·터치감 미검증(headless) · 보스 뒤 졸개 무리는 거대 체구에 가려지는 순간이 있음(보스 좌우 스웹 시·보스 접근 전 보임) · 첫 줄 오크통 보상 아이콘과 첫 게이트 숫자가 시작 1.5초간 겹쳐 보임(통이 깨지면 사라짐).

## ?v=98 요약 (2026-12-29, `main` `?v=98`, 이전 기준 `?v=97` `fdb406f0ac`)

> **?v=98 완료 요약 (2026-12-29, `main` `?v=98`, 이전 기준 `?v=97` `fdb406f0ac`)** — 펫 서바이벌 보석 흡입 끊김 근본 완치 + 펫 러시 카메라 고정·512×576 게이트 카드·혼자 시작
> 1. **펫 서바이벌 보석 흡입 끊김 완치 (#55494, `js/petland-arcade.js`)** — `gemTiers`·`coinMesh` InstancedMesh `instanceMatrix.needsUpdate` 를 개수 변화 때만 올리던 버그(보석이 제자리에 멈췄다 순간이동) → 인스턴스가 1개라도 있으면 매 프레임 GPU 업로드(`n !== pv || n > 0`) · 젬 슬롯 O(1) free-list(`svAllocGem`, `S._gemFree`) · 48칸 스파클 풀(`S.gspMesh` InstancedMesh, 픽업 60ms 합산 방출 1개, 할당 0) · `gemChime` 65ms 스로틀 + 피치 램프(1.0→1.45×) · 레벨업 순간 화면 셰이크 제거 · HUD 스냅샷 80ms 스로틀(일시정지·레벨업·상자·제안·종료 시 즉시) · 흡입 pop-out 0.12→0.08s + ease-in 가속(0.6→22m/s) + 흡수 직전 1→0.2 축소.
> 2. **펫 러시 카메라 고정·고해상도 게이트 카드·혼자 시작 (#55516·#55525·#43603, `js/petland-arcade.js`)** — 진행도·콤보에 따른 카메라 y/z 이동·FOV 킥·콤보 펀치·보스/장벽/게이트/근접 위기 셰이크 제거(피격 1회만 `RUSH_SHAKE_MAX 0.03` 상한, 보스 프레이밍만 유지) · 게이트 카드 캔버스 160×184 → **512×576(3.2×)** + anisotropy 16 + Linear/Mipmap 필터, 원색 패널·굵은 이중 테두리·초대형 숫자(글자 수별 92/74/60×K)·자잘한 문구 삭제 · `R.squadN = 1`·`R.hp = 1` 혼자 시작(첫 졸개 4→3마리·초반 스폰/적 HP 완화) · 첫 게이트를 S.1 시작 이동거리 8m(약 3.9초)에 배치하고 둘 다 좋은 선택(`+2`/`+3`/`×2`) · 게이트 간격 22~34 → 17~27m · 스크롤 템포 `RUSH_SCROLL_K 1.18 → 1.42` + 바닥 돌결 텍스처 흐름(`R.deckTex.offset.y`) · 기본 속도선 강화.
> 3. **캐시버스터·검증** — `?v=97 → ?v=98`(index 89 · arcade-play.css 15 · arcade-ui AV 1 · v106 7 · v97 작업 블록 주석 1곳은 원문 유지) · `dev/pickle-v98-sv-gem-smooth`(`603fa04444`) 파일 1개만 반영(충돌 0) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/`/`petland-data.js` 무접촉 · `node --check` 3파일 0에러 · Playwright 390×652 콘솔 에러 0·404 0.
> 4. **실측** — 러시 S.1: `squadN 1`·`hp 1`·게이트 카드 `512×576`·aniso 16, `+3 | +2` 게이트 통과 1→4(3.87s) · 콤보 30+OVERDRIVE 2초 120프레임 `fov 60→60`·`cam y 10/z 12` 고정·`comboPunch 0`·`fovKick 0` · 피격 셰이크 실효 0(0.03 설정 직후 프레임 감쇠 0.06에 지워짐) · 서바이벌 젬 흡입 d 1.175→0.592·`pspd 5.23→7.13`·`instanceMatrix.version` 매 프레임 +1(개수 [2,3,4] 그대로)·스파클 풀 활성 3·`gemsLen 24` 고정(free 재사용 4).
> 5. **스크린샷** — `attachments/2026-12-29/v98-rush-gates-solo.png` · `v98-sv-gem-smooth.png`.
> 6. **남은 것** — 실기기 60fps·터치감 미검증(headless) · 피격 미세 셰이크(0.03)는 프레임 감쇠(0.06/프레임)에 묻혀 카메라는 사실상 완전 고정.

## ?v=97 요약 (2026-12-29, `main` `?v=97`, 이전 기준 `?v=96` `f83a2b801c`)

> **?v=97 완료 요약 (2026-12-29, `main` `?v=97`, 이전 기준 `?v=96` `f83a2b801c`)** — 펫 타일 킹 상단 HUD 숨통 + 제작 일러스트 배경 복원 + 아쿠아 짧은 탭 부스트 1.15s 표시 정밀 일치
> 1. **타일 킹 상단 HUD 숨통 (#55482·43601, `arcade-play.css`)** — v59 HUD `[data-game="tileking"]` `.v59-lv`·`.v59-chips`·`.v59-center` top `v59-top+12/4px` → `v59-top+14px`(390×652 실측 `01:28` 글리프 윗변 14.5px, 이전 4.5px) · 보드 첫 타일 96px·←/▾ 48~88px 와 겹침 0(부제 바닥 63.7 → 타일 96, 32.4px 여유) · 부제 `#5C6B68`→`#3F544F` + 밝은 1px 그림자로 반투명 매트 위에서도 대비 5.9:1(중간값) · 상단 6px 진행 바 크림 필(`#FCFAF7`/트랙 `rgba(8,12,30,.46)`).
> 2. **타일 킹 제작 일러스트 배경 복원 (#55482·43601, `arcade-play.css`)** — `?v=94` 1톤 정리 때 걷어냈던 `assets/minigames/tileking-bg.jpg`(+`data-tkch` 5판 단위 챕터 틴트 `soft-light`, 1~6장) 화면 배경 복원 · 보드판 `.v96-stage` 만 반투명 웜 크림 매트 `rgba(255,245,228,.80)→rgba(253,232,203,.84)` + 흰 2px 테두리(뒤 일러스트 16~20% 비침) · 하단 도구 4종 크림 카드 그림자 보강 + 안내 줄 `rgba(255,248,236,.86)` 글라스 알약 · K=1.115(3층)/1.032(4층) 1:1 정사각 · `되돌리기` 4글자(`lblClipX` 0/4) · 타일↔임시 5칸 17.4px 여백 유지.
> 3. **아쿠아 짧은 탭 부스트 HUD 표시 정밀 일치 (`petland-v106-games.js`)** — 0.24s 미만 탭의 1.15s 버스트 동안 `boostInfo()` t/tMax 가 에너지 풀(2.4s)이 아니라 실제 남은 버스트/버스트 전체 길이를 반환(`aqBoostView()` + `boostMinT`/`boostBurstMax`) → 1.15→1.05→…→0.05s, `--v59bp` 100→4%, 종료 후 쿨다운 1.2s→READY · 길게 누르는 홀드 중엔 기존대로 에너지 잔여/2.4s · 캔버스 부스트 링도 같은 값 · `aquaState` 에 `boostMinT`/`boostBurstMax` 추가.
> 4. **캐시버스터·검증** — `?v=96 → ?v=97`(index 89 · arcade-play.css 18 · arcade-ui AV 1 · v106 7) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/`/`petland-data.js` 무접촉 · `node --check` 0에러 · CSS 중괄호 1766/1766 · Playwright 390×652 콘솔 에러 0·404 0.
> 5. **스크린샷** — `attachments/2026-12-29/v97-tileking-bg-margin.png` (+`v97-tileking-stage6-390x652.png`).
> 6. **남은 것** — 실기기 60fps·터치감 미검증(headless) · 반투명 매트(0.80~0.84)라 일러스트는 보드 위에서 16~20% 비침(더 진하게 보려면 매트 알파를 낮춰야 함).

## ?v=96 요약 (2026-12-29, `main` `?v=96`, 이전 기준 `?v=95` `36577a2122`)

> **?v=96 완료 요약 (2026-12-29, `main` `?v=96`, 이전 기준 `?v=95` `36577a2122`)** — 펫 러시 2톤 트레이서 탄환·스피드·긴장감 + 매치-3 겹침 완치 + 펫 타일 킹 되돌리기 잘림·보드 확대·웜 크림 매트 보드
> 1. **펫 러시 탄환·속도·긴장감 (#55380·#43578·#55392, `petland-arcade.js`)** — 기존 orb 단색 덩어리 → 3층 InstancedMesh 슬림 2톤 트레이서(core 흰 코어 0.16×0.62m · rim 진청 `#073E63` · tail 시안 `#38BDF8` 1.20m 알파 그라데이션 콘, 진행 방향 -Z) · 무기 11종 고유 실루엣, OVERDRIVE 황금 2톤(`#FFD23A`/`#FFF6C8`/`#6B3D00`) · 스크롤 +18%(`RUSH_SCROLL_K 1.18`) · 다리 가장자리 속도선 14줄(+OD·고콤보 전용 6줄) · 동적 FOV 킥(OD +5.0°, 10콤보+ 4.0~5.5°, 최대 +6.0°) · 콤보 처치 펀치(카메라 z −0.5m·FOV −1.6°·미세 쉐이크) · 게이트 14m 접근 펄스(광휘·별 트윙클·판 투명도) · 근접 위기 미세 쉐이크 + 붉은 비네트 상한(`RUSH_RED_CAP 0.185 → UI `#rushDamageFlash` ×1.5 = 0.28`).
> 2. **매치-3 상단·하단 겹침 완치 (#43580, `arcade-play.css` + `petland-match3.js`)** — v59 초슬림 HUD에서 `#match3Hud.on` 세로 flex 흐름(padding-top `v59-top+144` · gap 8px) · 390×652 실측: 목표칩 줄 96~136 → 보드 프레임 144~501(프레임 사이 8px, 첫 타일 151~494) → 안내 509~534(8px) → 힌트 버튼 542~582(8px), 겹침 0 · 보드 `--m3sz 343px` 1:1 정사각 · `fitMatch3Board()` 가 남은 세로를 실측해 `--m3sz` 주입 · 안내 1줄 `4개=로켓 · L/T=폭탄 · 5개=무지개 · 2×2=프로펠러`(overflow 0, nowrap) · 유효 교환 1회에 moves 36→35·score 375 확인.
> 3. **펫 타일 킹 되돌리기 잘림·보드 확대·웜 크림 매트 (#43582, `arcade-play.css` + `petland-v96-games-b.js`)** — 도구 4종 2줄(아이콘 24 위·라벨 12px 아래, 56px 버튼, 우상단 배지)로 `되돌리기` 4글자 온전 표시(`lblClipX false` 4/4) · **보드 높이식 층 오프셋 복원**(`Lpad = (L−1)×22` — 3층 44·4층 66; v96 브랜치가 44를 이중 계산으로 보고 빼서 하단 타일이 임시 5칸과 27.7px 겹치던 것을 통합 검수에서 수정) → 390×652 실측 K 1.115(3층)/1.032(4층) `Kx=Ky` 1:1 정사각, 타일 42.9/39.7 CSS px(구 `?v=94` K 0.91·타일 36.0px 대비 +19%), 보드 폭 292.6px · 타일 바닥 352.2 ↔ 임시 5칸 상단 369.7(17.4px 여백, 겹침 0) · ←/▾ 아래 8px · 화면 배경 `#F2E5D0`·보드판 `#FFF7E8→#F6DFBC` 26px 라운드 소프트 웜 크림 매트 · 탭 18회→score 1010·콤보 5.
> 4. **캐시버스터·통합** — `?v=95→?v=96`(index 89 · arcade-play.css 15 · arcade-ui AV 1 · v106 7) · 두 병렬 브랜치(`dev/pickle-v96-rush-bullets` `js/petland-arcade.js`, `dev/pickle-v96-match3-tileking` 3파일) 파일 충돌 0 통합 · `SAVE_KEY`/`SAVE_VERSION`/`/preview/`/`petland-data.js` 무접촉.
> 5. **검증** — `node --check` 5파일 0에러 · Playwright 390×652 콘솔 에러 0·404 0 · 러시 기본 연사 3줄기 29발(orb `#38BDF8`/`#FFFFFF`/`#073E63`) · 게이트 근접 near 0.35 · 30콤보 FOV 킥 4.44° · 피격 redFlash 0.082(≤0.185, UI opacity 0.12) · 매치-3 겹침 0 · 타일 킹 겹침 0 · 헤드리스 60fps·실기기 터치감 미검증.
> 6. **스크린샷** — `attachments/2026-12-29/v96-rush-bullets-speed.png` · `v96-match3-390x652.png` · `v96-tileking-390x652.png` (+`v96-tileking-stage5-390x652.png`).
> 7. **남은 것** — 브랜치 보고의 `K 1.25`는 층 오프셋 44px 누락이 만든 값(실제 임시 5칸과 27.7px 겹침 확인) → 정확한 K 1.115(3층)/1.032(4층). 1.20+를 원하면 행간(46)을 타일 높이 아래로 줄여 같은 층이 겹치게 하거나 임시 5칸·여백을 8px 이하로 압축해야 해서 미적용.

## ?v=95 요약 (2026-12-29, `main` `?v=95`, 이전 기준 `?v=94` `7a01e3a7c2`)

> **?v=95 완료 요약 (2026-12-29, `main` `?v=95`, 이전 기준 `?v=94` `7a01e3a7c2`)** — 3D 아쿠아 멀티터치 홀드 부스트 + 줌아웃 안개 완치 + 부화 결과 제목 + 미니 드래곤 가이드 요정
> 1. **멀티터치 홀드 부스트 (#55264, `petland-v106-games.js`)** — 에너지 풀 `AQ_BOOST_MAX 2.4s` · 자동 충전 `AQ_BOOST_RECHARGE 2.6s` · 부스트 속도 ×2.05 · 부스트 손가락을 이동 손가락과 독립 pointerId 로 분리(`#v59Boost` pointerdown/up + `touch-action:none` · 캔버스 부스트 원 분리 · click 캡처 소비로 중복 0) · 누르고 유지하는 동안 실시간 소모(원형 게이지 감소), 떼거나 바닥나면 자동 충전 · 짧은 탭(0.24s 미만)은 기존 1.15s 버스트 호환 · 황금 보물 조개는 `aqBoostGift` 로 에너지 풀 충전 · `aquaState` 에 `boostEnergy/boostHold/boostHoldId/boostMax/boostRecharge`, `V106.aquaSlim.boostInfo` tMax 2.4 / cdMax 2.6.
> 2. **줌아웃 안개 완치 (#55298, `petland-v108-aqua3d.js`)** — `FOG_REF_DIST 16.2` 기준 `FogExp2.density = biome.fogD × FOG_REF_DIST / H` → 수영 평면(z=0) 안개 광학 농도(density×H) 0.356 고정 (0.12× H=141.7 · fogD 0.00251, 이전 0.022면 density×H 3.12 = 99.99% 뿌옇 → 0.356 = 88.1% 선명 · 0.20× H=107.3 · fogD 0.00332) · 플레이어 물고기 전용 재질 클론 `material.fog=false`(4/4 메시) · `camInfo` 에 `fogD`·`zoomEff` 추가.
> 3. **부화 결과 제목 (#55293, `petland-v106-games.js`)** — 알까기 결과 카드 상단에 `부화 결과! (N마리)` 1줄 제목(16px 900 `#1E5B52` + 마리 수 `#B4520A`, 인라인 스타일만 · `arcade-play.css` 무수정) · 5마리·1마리 모두 넘침 0.
> 4. **미니 드래곤 가이드 요정 (#55264·#55278·#55289, `petland-world.js` + `assets/pets/dragon.glb`)** — Quaternius Animated Monsters 'Dragon'(CC0 1.0) 비압축 GLB 169,132B · 0.46m(rs 0.1316 = 0.46/3.495, 날개폭 ≈0.76m) · `DragonArmature|Dragon_Flying` 날갯짓 · 별도 날개 합성 없음(wings 0) · 히어로와 같은 방향(`fairyYaw = heroYaw`) · 로드 실패 시 `lion.glb 0.42m` + 기존 2장 새날개 폴백 유지 · `guideInfo` 에 `fairyKind`·`fairyClip`·`wings` 추가.
> 5. **검증** — `node --check` 4파일 0에러 · Playwright 390×844 콘솔 에러 0·404 0 · `_fairyKind=mini-dragon` · `fairyClip=DragonArmature|Dragon_Flying` · `dmScale 0.1316` · `wings 0` · 말풍선 `sayOn` · 홀드 에너지 2.4→2.25→1.88→1.53(실시간 소모) · 멀티터치 `boostHold:true` + `dragging:true` 동시 · 떼면 자동 충전 1.53→1.79→2.38 · 0.20× `fogD 0.00332`(density×H 0.3563) · 0.12× `fogD 0.00251`(0.3557) · player `fog:false` 4/4 · `부화 결과! (5마리)` rect 322×19 · overflow false · 캐시버스터 `?v=94→?v=95`(index 89 · arcade-play.css 15 · arcade-ui AV 1 · v106 7) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/`/`petland-data.js` 무접촉.
> 6. **스크린샷** — `attachments/2026-12-29/v95-dragon-fairy.png` · `v95-aqua-zoom-crisp.png` · `v95-aqua-boost-hatch.png`(홀드 부스트 게이지 | 부화 결과 모달 나란히).
> 7. **남은 것** — 실기기 터치감(멀티터치 홀드)·실기기 60fps 미검증(headless) · 짧은 탭(0.24s 미만) 버스트의 HUD 초 표시는 에너지 잔량 기준(동작은 1.15s 버스트 그대로, 표시만 미세 차이).


## ?v=94 요약 (2026-12-29, `main` `?v=94`, 이전 기준 `?v=93` `67b42a60c2`)

> **?v=94 완료 요약 (2026-12-29, `main` `?v=94`, 이전 기준 `?v=93` `67b42a60c2`)** — 펫 타일 킹 60fps 이동·1톤 화면 정리 + 서바이벌 숲 뒷산/흰 기둥 정리 + 러시 S.8~10 화력 하한·필드 골드 교정
> 1. **타일 킹 60fps 이동 (#55196, `petland-v96-games-b.js`)** — `tkBake()` 오프스크린 1회 베이크(타일 free/gold·블라인드·트레이/임시/비행 아이콘 · 논리 66×66@2×) → `tileDraw` 는 `drawImage` 만 · 매 프레임 42장 `shadowBlur`/베벨/이미지 draw 제거 · `tkXf` 실측 캐시(`G._meas`, `tkRelayout` 에서만 `getBoundingClientRect`) · `tileStep` `dt` 클램프 ≤0.05s · 비행 트윈 `easeOutCubic`.
> 2. **타일 킹 1톤 정리 (#55196, `arcade-play.css`)** — 배경 사진·챕터 틴트 제거 → 크림→딥틸 그라데이션(`#FBF8F3→#ECF4F2`) · 상단 HUD(딥틸 S.1 pill · 크림 칩 · 딥틸 ←/▾) · 도구 4종 4색→크림 카드 1톤 · 트레이 4px 금테/보라 박스→얇은 딥틸 크림 슬롯 · 임시 5칸 점선 얇게+문구 제거 · 황금 타일 2.2px `#F4B63F` 링+스파클 1개 · 여백 10px 균일(`padding calc(top+10px) 9px calc(bot-10px)` · gap 10) · `TK_SAFE_TOP 20→12` · 피버=가장자리 골드 틴트(≤0.16) · 콘페티 ≤14.
> 3. **서바이벌 숲 배경 정리 (#55133, `petland-arcade.js`)** — 중앙 사원 기둥 6개를 `themeCenter.group` 으로 묶어 숲에서 숨김(다른 바이옴 유지) · 숲 중앙 링 `themeForestRing`(저폴리 소나무 4 · 대각 자리) · z축 두 자리(0, ±10.2)는 소품·충돌 함께 제거(`hideForest`) · 바위 링 최소 반경 12→18.5 · 비석 12.5→18.5 · 숲 바위/비석 톤 `4c5a72/5a6880 → 2c3e3a/364744`.
> 4. **펫 러시 S.8~10 교정 (밸런스)** — `rushStartLv(stage)` 시작 레벨 = 스테이지(최대 30) · `R.lv0` 저장 · 스폰 가속 `0.07×min(9, R.lv-R.lv0)` → `docs/BALANCE-SIM-REPORT.md` §8-1 숙련 S.8/S.10 84/76%→92/100% · 보통 36/24%→68/72% · 라이브 봇 S.8·S.10 완주.
> 5. **필드 골드 교정 (`petland-wild-v93.js`)** — 레이드 `220+130→140+90` · 상자 `40+50→28+36` · 설원 상자 `90+60→60+40` → 3분 구간 분당 690~940→523~747코인(−24~−31%).
> 6. **검증** — V8 `new Function` 4파일 OK · Playwright 390×844 콘솔 에러 0·404 0 · 타일킹 탭 3연속→3매치(점수 105) · `themeCenter.group.visible=false`/`themeForestRing.visible=true`(desert 는 반대) · 캐시버스터 `?v=93→?v=94`(index 89 · arcade-play.css 15 · arcade-ui AV 1 · v106 7) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/` 무접촉.
> 7. **스크린샷** — `attachments/2026-12-29/v94-tileking-clean.png` · `v94-survival-bg-clean.png`.
> 8. **남은 것** — 실기기 60fps·터치감 미검증(headless) · 라이브 러시 봇 표본 1판씩 · 아쿠아 초보 Lv.5 86.8초 등 §7 잔여 후보 유지.


## ?v=93 요약 (2026-12-29, `main` `?v=93`, 이전 기준 `?v=92` `575832b3`)

> **?v=93 완료 요약 (2026-12-29, `main` `?v=93`, 이전 기준 `?v=92` `575832b3`)** — 3D 아쿠아 전면 개편 + 미니 큐브 여우 날개 요정 + 미니게임 5종 타이머 검정 박스 제거
> 1. **넓은 바다 3.2×3.0 확장 (#55048)** — `petland-v106-games.js` `AWW/AWH 2600×1600 → 8400×4800` · `AQ_TANK_TOP_W 26.2 / BOT -24.05` · 시작점 `y = AWH-900`(해저 산호초 바로 위). `petland-v108-aqua3d.js` `AWW/AWH` 동기화 · `BED_Y = -AWH/2·S-0.2(-24.2)` · `SURF_Y = AWH/2·S+2.5(26.5)` · `XSC = AWW/2600` 로 산호·소품 x 3.23× 확장 · 바닥 340×260·수면 320×240·배경판 400×280·스커트 r56 h140·햇빛기둥 15줄기·코스틱 9개 x 확장 · 산호 밀도(원경 56·중경 64·해초 26+22·정원 30+16) · 그림자 카메라가 플레이어 추적(`A3.sun.position/target = camera ±`).
> 2. **물고기 16종 도감 (#55037)** — `AQ_FISH_SPECIES` 16종(일반 4·희귀 4·영웅 4·전설 4: 흰동가리·네온테트라·블루탱·노랑양놀래기 / 복어·나비고기·카우피시·해파리 / 아귀·비단잉어·바다거북·앵무고기 / 상어·쥐돔·황새치·대왕상어) · 등급별 능력치 보너스가 `aqApplyEggStats` 에서 즉시 반영 · 장착 키 `aquaSkin` 이 곧 3D 모델(`SP_GLB`, v108 `sp_<key>` 아트키 — `fishFileFor` → 실제 GLB, ) · 부화 즉시 모델 교체 · 아이콘 16종 `assets/artpack/survival-aqua/fish-<key>.webp`(실제 GLB 3D 렌더 베이크) · 알 등급 확률 `일반→일반70%·희귀24%·영웅6%` 등 · 구 세이브 스킨 키는 흰동가리로 정리 · 2D 폴백·랭킹·HUD 도 같은 키 사용.
> 3. **알까기 UX (#55026)** — 모달 상단 상시 정보 스트립(플레이 코인 · 알까기 가능 N회 · 내 물고기 N/16) · `1개/5개/최대` 알약(최대 12개, `aqEggAmtN`) · 부화 연출 오버레이(`.aeg-play` 알 흔들림 → 결과 그리드 · 우상단 `스킵` → 즉시 결과 · `확인`) · 열릴 때 `FX.clearTag('aqua')` 로 뒤쪽 플로팅 `+200 +72` 정리 · 3탭(알까기 | 내 물고기 | 랭킹).
> 4. **랭킹 리더보드 (#55059)** — 상단 `랭킹 N위` 칩(`data-v59rank`, `role=button`) 탭 → 알까기 모달 랭킹 탭 · TOP 10(순위·물고기 아이콘·영문 닉네임·물고기 이름·cm) + 내 순위는 딥틸 `#1E5B52` 줄 강조(11위 이하면 분리 행).
> 5. **부스트 원형 게이지 (#55120)** — `AQ_BOOST_T 1.15초 · CD 4.0초 · 속도 ×2.05` · `.v59-boost[data-mode=ready/on/cd]` conic-gradient 색 구분(READY 청록 가득 · 발동 골드 줄어듦 + 남은 `N.Ns` · 쿨다운 하늘 차오름 + `N.Ns`) · 링 두께 강화(::before inset 6px).
> 6. **미니 큐브 여우 날개 요정 (#55107)** — `petland-world.js` 구면 요정 → `assets/pets/fox.glb` 클론(높이 0.40m, idle 믹서) + `ExtrudeGeometry` 2장 새날개(등 뒤 피벗 ±0.085·0.085·-0.105) + 부드러운 날갯짓·hero 정면 동기화·말풍선 유지(`_fairyKind='mini-fox'`).
> 7. **미니게임 5종 타이머 검정 박스 제거 (#55133/#55144)** — `arcade-play.css` `#arcadePlay.v59 #v59Hud .v59-center { background: transparent !important; border: 0; box-shadow: none; }`(모바일 blur 0 규칙의 `rgba(10,16,24,.84)` 제압 · 서바이벌·러시·매치3·타일킹·아쿠아 공통) + 텍스트 그림자만.
> 8. **축소 이름표·후광 (#55166)** — `aqDrawLabels` 고정 px 오프셋 제거: `ty0 = c.y - vr(화면 반지름×0.60) - ph/2 - 6` · 라벨 크기 `zoomEff` 비례(다른 물고기 11.5→8.5px · `나` 최소 10.5px 가독 하한) · 아주 멀리 축소(`zoomEff<0.34`) 시 화면 반지름 5px 미만 먹이 라벨 숨김 · `mkHaloTex` 골드→아쿠아 페이드 후광 `opacity 0.40±0.04`(2D 폴백 0.40) 크기 비례.
> 9. **검증** — V8 `new Function` 4파일 OK · Playwright 390×844 콘솔 에러 0·404 0 · 아쿠아 `a3d.ok=true`(reefObjects 322) · 5개 일괄 부화(코인 120→60 · 6/16) · 만타가오리 장착 시 3D `file=manta_ray` · 랭킹 칩→랭킹 탭 · 서바이벌 `.v59-center` `rgba(0,0,0,0)` · 캐시버스터 `?v=92→?v=93`(index 89·css 19·ui 1·v106 2) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/` 무접촉.

## ?v=92 요약 (2026-12-29, `main` `?v=92`, 이전 기준 `?v=91` `0e6edf8c`)

> **?v=92 완료 요약 (2026-12-29, `main` `?v=92`, 이전 기준 `?v=91` `0e6edf8c`)** — 가상 플레이어(초보·보통·숙련) 시뮬레이션 밸런스 교정 + 아쿠아 HUD/카메라 + 원형 버튼 광학 비율
> 1. **시뮬·리포트 신규** — `tmp/v92/sim_balance.py`(실제 `petland-*.js` 수치 정규식 파싱 → 실패 시 중단 · 초보/보통/숙련 3타입 · BEFORE/AFTER 두 번 실행) · `tmp/v92/sim_live_v92.py`(headless Chromium 실엔진 `rushStep`/`svStep` 봇) → **`docs/BALANCE-SIM-REPORT.md`** (필드·던전·서바이벌·러시·아쿠아·매치3·타일킹 BEFORE→AFTER 표).
> 2. **본게임 필드** (`petland-wild-v93.js`) — 몹 HP `×3/×6.5/×18` → `×6/×9/×30`(일반 TTK 0.75~1.43초 → 1.49~2.85초) · 설원 골렘 `×30→×48` · 레이드 슬라임 `×38→×50`(12~23초) · **캠프 리스폰 신규**(전멸 후 45초·설원 90초·플레이어 30m 밖, `respawnMobFrom` — 3.6~5.5분에 필드 전멸 후 빈 필드가 되던 문제 → 15분 97~168킬).
> 3. **던전 보스** (`petland-dungeon.js`) — `dgBossHpFor` 18→66 · 던전 자동 공격 간격 `Math.max(0.40, st2.cd)` 바닥(로그 0.24초 난사 차단) → 1층 보스 TTK 4.0~13.8초 → **20.1~38.9초**(5클래스).
> 4. **펫 서바이벌** (`petland-arcade.js`) — `svXpNeed` `64+7L`→`36+5L`(첫 레벨업 61.5초 → 5.5~10.2초 · 60초 내 레벨업 숙련 4·보통 2회) · `SV_FEVER_NEED` 100→250(3분 FEVER 1~3회).
> 5. **펫 러시** (`petland-arcade.js`) — 시작 분대 `1`→`cfg.startSquad`(3) · 시작 구간 스폰 계수 `0.55+0.65prog`→`0.36+0.86prog` → S.1 보통 68%·숙련 88%, S.5 숙련 52%(BEFORE 전 스테이지 0%).
> 6. **아쿠아 상단 HUD** (`arcade-play.css` `[data-game="aqua"]`, #54991) — 타이머 `clamp(20px,5.4vw,22px)`·`tabular-nums`·투명 배경(검정 박스 제거) · `.v59-center` 인셋 `left 76 / right 164` 로 360~390px 에서 `랭킹/크기` 칩과 겹침 0 · 부제 `.v59-center span` 11.5px 말줄임.
> 7. **아쿠아 카메라 수동 줌 최우선** (`petland-v106-games.js`, `petland-v108-aqua3d.js`, #54991·#55004·#55015) — `autoZoom`(성장 비례, 하한 `0.22×`) × `zoomMul`(수동 `0.25~2.0`, 자동 줌이 덮어쓰지 않음 · 재시작 시만 1) = `zoomEff`, 총 축소 하한 `0.12×` · 3D `growZoom` 이중 적용 차단 · `maxViewH 100` · 플레이어 후광(`skinSprite`·2D 오라) `opacity ≤ 0.25`.
> 8. **원형 ←·▾ 광학 비율** (`arcade-play.css`, #54978) — `.v59-back/.v59-more svg` 36px → 25px · `stroke-width 2.4`(지름의 40~46% = 17px 스팬, 터치 40×40 유지) · `docs/DESIGN-RULES.md` §4 규칙 1줄 + §7 아쿠아 카메라 노트 · 캐시버스터 `?v=91`→`?v=92`(index 90 · JS/CSS 11파일) · V8 `new Function` OK · Playwright 390×844 에러 0·404 0.

## ?v=91 요약 (2026-12-29, `main` `?v=91`, 이전 기준 `?v=90` `5c5aa69a`)

> **?v=91 패치 완료 요약 (2026-12-29, `main` `?v=91`, 이전 기준 `?v=90` `5c5aa69a`)** — 디자인 헌법(`docs/DESIGN-RULES.md`) 제정 + 덜어내기(Subtraction) · `#FCFAF7` + `#1E5B52` 단일 톤 통일
> 1. **디자인 헌법 신규** `docs/DESIGN-RULES.md` — 기준 모델 = 7일 출석·큐브 펫 패스·경품 교환소의 크림 `#FCFAF7` + 딥틸 `#1E5B52` 1톤 · 강조 3단계(1줄 토스트 / 높이 ≤34px 슬림 배지 / 결과 카드 1장) · 금지 목록(전체 오버레이·중복 배너·과한 섬광·제각각 토큰) · 성능 불변식(상시 blur 0·DPR≤1.5·shadowMap 1024).
> 2. **아쿠아 FRENZY 절제** (`petland-v108-aqua3d.js`, `petland-v106-games.js`, `arcade-play.css`) — `.a3-fz-glow` 화면 전체 노랑 screen 오버레이(0.95) → 가장자리 틴트 `opacity ≤ 0.16`·`mix-blend-mode: normal`(실측 0.146) · 수조 빛 lerp ×0.38 따뜻한 햇살 골드(sun `fff3d6`→`ffebba`, 강도 1.30→1.47) · 캔버스 `FRENZY!!` 30px 텍스트 → 딥틸 슬림 1줄 배지(높이 32 logical·15px + 12px 부제 말줄임) · 2D 폴백 틴트 0.07→0.03·섬광 0.35→0.16.
> 3. **서바이벌·러시 슬림 배지** (`arcade-play.css`, `petland-v96-core.js`, `petland-arcade-ui.js`) — `.sv-banner`(FEVER RUSH!·챕터·진화) 24px 2줄 그라데이션 → 딥틸 슬림 1줄 `34px`·`13px`(radius 14px, `safe-area+136px`) · `.v96-banner`(OVERDRIVE!·BOSS 격파·타일킹 도구) 34~38px 스트로크 → 동일 토큰, 같은 컨테이너 1개만(이전 배지 즉시 교체) · 진화 배너와 일반 배너 동시 노출 차단.
> 4. **매치-3 절제** (`petland-match3.js`, `arcade-play.css`) — `.m3-flash` 흰/핑크 섬광(0.82) → 부드러운 틴트 `opacity ≤ 0.18`·`0.3s`·normal blend · 합체 배너 `27px` → `20px` 딥틸 배지(h 39px), 콤보 30~47px → 15~19px · `.m3-fl` 15~17px.
> 5. **본게임 배너 단일 토큰 + 우선순위 큐** (`petland-ui.js` `UI.alert`, `petland-wild-v93.js`, `petland-story-ai.js`, `petland-dungeon.js`, `petland-v96-boss.js`, `petland.js`) — `#fieldRaidBanner` 금색 그라데이션→딥틸 34px(safe+196px) · `#dgBossBanner` 보라 26px 27% → 딥틸 34px(safe+136px, rage는 `#E84545` 테두리) · `#questRewardPop` 금테 노란 카드 → 크림 `#FCFAF7` radius 14px(safe+196px) · `UI.alert` 큐(보스 100 > 퀘스트 90 > 레이드 60)로 동시 겹침 0(실측: 퀘스트 팝업 중 레이드 hidden → 3.4초 후 자동 재개) · 던전 진입 시 레이드 배지 내림 · 보스 견제 `rageBanner` 던전 중복 제거·콘페티 24→10·RAGE 텍스트 16px.
> 6. **플로팅 텍스트 절제** (`petland-v92.js`, `petland-wild-v93.js`, `arcade-play.css`) — `.float3d` 24~30px·crit 34px → 15/16/17px, `#arcadeFloatLayer` 30/21 → 18/14px, 아레나 30/20 → 18/15px(`:not(#v91)` 특이도로 style-v54 후로드 규칙 제압) · 보상 문구 짧은 단어 분리(`+140 코인` / `사탕 +2`) · `UI.updateEmotes` 화면 네 모서리 클램프 + `max-width: 62vw` 말줄임(실측 inView 4/4).
> 7. **던전 보물 상자 팝업 정리** (`petland-dungeon.js`, `arcade-play.css`) — 보물함 위 3줄 `.dg-chest-pop`(HP `155/210` 겹침) 제거 → 상단 슬림 1줄 토스트(`safe-area + 96px`·높이 34px·nowrap 말줄임·딥틸 1톤)만 · 실측 토스트 y 90~124 / HP bottom 72(겹침 0) · 회복샘 `HEAL +45%` 34px → 16px.
> 8. **퀘스트 완료 연출 축소** (`petland-story-ai.js`) — 콘페티 38→12 · 흰 링 2겹→골드 링 1겹(2.6m) · 별가루 26→12 · FX 강도 1.25→0.75 · Sakuga 5.6→3.2.
> 9. **러시 총구/탄 정리 (#54883)** (`petland-arcade.js:1299-1317`) — 거대 총구 링 삭제 · 스파크 11+5 → 3+2(`size 0.14·life 0.08`) · 총알 `ox = squadX + (s − (streams−1)/2)×0.62` 대칭(실측 4줄기 `-0.93/-0.31/0.31/0.93`) · `b.z = -0.85` 총구 앞 출발.
> 10. **검증** — V8 `new Function` 13파일 OK · CSS brace 1617/1617 · Playwright 390×844 콘솔 에러 0·HTTP 404 0 · 스샷 `tmp/v91/qa/v91-cohesion-minigames.png`(아쿠아 FRENZY·서바이벌 FEVER·매치-3 합체·러시 OVERDRIVE) · `v91-cohesion-main.png`(레이드·퀘스트·던전 보스·보물 토스트) · 캐시버스터 4곳 `?v=90`→`?v=91`(index 90·arcade-ui 2·v106-games 3 · arcade-play.css 25) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/` 무접촉.

## ?v=90 요약 (2026-12-29, `main` `?v=90`, 이전 기준 `?v=89` `cc3b3f0e`)

> **?v=90 패치 완료 요약 (2026-12-29, `main` `?v=90`, 이전 기준 `?v=89` `cc3b3f0e`)** — 모바일 실전 성능 수술 + 던전 회복샘/보물상자/가시 함정 + 설원 거대 얼음 골렘 + 출석·패스·교환소 클린 모달
> 1. **DPR 캡·그림자 수술** (`js/petland-world.js`, `js/petland-arcade.js`, `js/petland-v108-aqua3d.js`) — `W.isMobile`(`pointer: coarse` 또는 `innerWidth < 900`) · `W.dprCap = 모바일 1.5 / 데스크톱 2.0` · `W.shadowSize = 1024`(기존 2048² → **픽셀 75% 감소**, 씬 4곳 전부) · 모바일 `antialias: false` · 모바일 `PCFShadowMap`(데스크톱 `PCFSoftShadowMap`) · 풀 720·꽃 170 인스턴스 그림자 캐스터 제외 · 아쿠아 3D DPR 도 `W.dprCap` 캡.
> 2. **상시 HUD `backdrop-filter` 전면 제거** (`arcade-play.css` `@media (pointer: coarse), (max-width: 900px)`) — `html body:not(#x1)… :not(#x4) *`(특이도 4-id)로 !important 경쟁 규칙까지 덮어쓰고 blur 0 · `--cln-glass` 0.88 / 다크 HUD 0.84~0.88 솔리드 알파로 가독성 유지 · 열린 시트/모달은 `#FCFAF7` 불투명으로 보정. 실측 필드 활성 blur 요소 **117 → 0**, 던전 **118 → 0**.
> 3. **비활성 rAF 스킵·hidden 정지** (`js/petland.js`) — `document.hidden` 이면 프레임 즉시 반환(복귀 시 `app.last` 리셋) · `worldBlocked()` 0.2초 스로틀 검사로 `.v9-modal.open`/`.v96-modal.open`/`#dayReceipt.open` 열림 동안 field/cafe/arena/dungeon **업데이트·렌더 0** · `#arcadePause[open]` 이면 미니게임 rAF 스킵.
> 4. **DOM·GC 절감** (`js/petland-ui.js`·`petland-v92.js`·`petland-v96-core.js`·`petland.js`·`petland-v106-games.js`·`petland-match3.js`·`petland-arcade-ui.js`) — `$()` querySelector 캐시(Map + `isConnected` 검증)로 6파일 교체 · `#arcadeFloatLayer` innerHTML은 내용이 바뀔 때만 · `#fieldHurtVig` 캐시 · 요정 말풍선 차단 검사 0.25초 스로틀. 실측 필드 2.7~3.2초간 `querySelector` 호출 **339 → 106회** (프레임당 56.5 → 17.7, **-69%**).
> 5. **던전 회복의 샘** (`js/petland-dungeon.js`, `js/petland-data.js`) — 10번 방 `fountain`(회복의 샘) · 3D 수면·이중 물결 링·버블 7·빛기둥·글로우·전용 포인트 라이트 · 접근 시 **HP 45% 회복 + 방당 1회** `HEAL +45%` 붐·`jingleWin`/`victory`·토스트·진동. 실측 60/210 → **155/210 (+95)**.
> 6. **던전 황금 보물 상자** — 개방 시 **코인 120~240 + 진화 사탕 +2 + 확률 장비 드랍**(미보유 `_w1/_s1/_w2` 가중 추첨, 없으면 45% 무기 강화) · 팝업에 코인·사탕·장비 3D 라인 · `jingleJackpot` · `runRewards.treats/gearDrop`·`lastChest`. 실측 +136~208 코인·+2 사탕·전설/영웅 장비 획득.
> 7. **던전 바닥 함정 타일 15개** — hall·shrine·fountain·treasure 방에 배치 · 주기 3.0~4.2초, **경고 0.9초**(붉은→노란 링이 차오름) → **가시 0.42초**(InstancedMesh 135개 1드로우, 최대 1.25m 솟음) · 피해 **정확히 10**(회피 무적) · `dungeonState().gimmicks{traps,trapHits,lastTrapHit}`. 실측 210 → 200 HP, 경고→가시→타격 순서 확인.
> 8. **서리 설원 생태계** (`js/petland-wild-v93.js`) — 설원 캠프 `(46,-79.5)` 15번째 캠프(설원 로스터 blackknight/ninja/cleric) + **거대 얼음 골렘 '서리 수호자'**(~4.4m · 2.3× · 얼음 블록 몸체·발광 코어·지면/고리 오라 2겹·회전 결정 3·글로우 스프라이트 · HP `atk×30` · 격파 시 코인 140~199·사탕 +4·XP 40·희귀/전설 장비) · 설원 보물상자 `(42.5,-70.5)`(코인 90~149·사탕 +2~3) · **채집 수정 3개**(접근 시 코인 25~50·사탕 +1·XP 6, 75초 재생) · `wildState().snowfield{camp,boss,harvest,chest,bossKills}`.
> 9. **출석·패스·교환소 클린 모달** (`js/petland-v96-meta.js`, `arcade-play.css`) — `modal()` 닫기 `← 닫기` → **우상단 플랫 `×` 36×36·radius 12·여백 12px** · 버튼 규격 **44px / 14px / radius 14px** · `i3()` 3D 컬러 아이콘 맵(단색 선 SVG **0** — 실측 exchange·pass·login 모두 `svg 0`) · 패스 행 카드형(티얼 진행바·흰/연보라 카드·글자 잘림 0) · 본문 패딩 10/12px·카드 간격 10px.
> 10. **검증** — Playwright 390×844 콘솔 에러 0·HTTP 404 0 · 실측 before/after(필드): calls 1009→1036(신규 골렘·함정·샘 포함), triangles 382,438→406,322(신규 콘텐츠 포함), geometries 767→767, textures 413→439, **shadowMap 2048²→1024²**, **backdrop-filter 활성 117→0**, **querySelector/프레임 56.5→17.7**; 던전: calls 1126→1084, triangles 702,469→671,008, textures 1348→1333, bf 118→0 · 캐시버스터 4곳 `?v=89`→`?v=90`(`index.html` 90 · `petland-arcade-ui.js` AV · `petland-v106-games.js` 2 · `arcade-play.css` 23) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/` 무접촉.

> **?v=89 패치 완료 요약 (2026-12-29, `main` `?v=89`, 이전 기준 `?v=88` `db233a1a`)** — ❄️ 초대형: 아쿠아 FRENZY + 매치-3 특수 합체 + 타일킹 황금 보물 + 서리 설원 신설 + 아레나 버튼
> 1. **3D 아쿠아 FRENZY(광란 모드) 6초** (`js/petland-v106-games.js` `AQ_FRENZY_DUR=6`·`aqChargeFrenzy/aqStartFrenzy`·`G.fzGauge/frenzyT`·`aqPlayerEat` 게이지 충전·`aqStep` 광란 타이머·성장 ×2·천적 회피/둔화(이속 ×0.5·피식 판정 차단)·`aqState().frenzy{gauge,t,count,goldSchool}`·`aquaDebug.addFz/startFrenzy`) — 연속 포식 콤보(일반 5~12·황금 24·상자 28·천적 14~26·조개 제외)로 게이지 100 충전 → 6초: 황금 먹이 떼 **14마리 즉시 스폰**(`f.fzGold`·금빛 오라)·성장/XP ×2·`FRENZY!!` 캔버스 배너 + 상단 `#v59Fever` 골드 바(`FRENZY! 5.9s` / `NN%`) — `petland-arcade-ui.js` V59.model.aqua `fever` 추가.
> 2. **3D 황금 수조 빛** (`js/petland-v108-aqua3d.js` frame `A3.fzAmt` 0→1 보간) — sun/hemi/fog/background/surface/floor/vignette/backdrop/skirt/rayMat/caustics 색을 황금빛으로 lerp 후 원복 + `.a3-fz-glow` DOM screen 오버레이(`arcade-play.css`) + `aquaDebug.status().frenzyAmt/light/fzErr`.
> 3. **황금 보물 조개 이벤트** (`AQ_SPECIAL.shell r20 xp70`·17~25초 주기 바닥 출현(`AWH-170~-64`)·`aqDrawSpecial` 2D 조개 껍데기+진주·`v108` specialPool `shell(반구)+pearl` 메시·`goldSchool/광란 중 천적 라벨 상단 HUD 예약`) — 먹으면 **코인 +25 · 속도 버스트 2.2초 · 피버 2.5초 · `황금 보물 조개!` 배너** + `aquaDebug.spawnShell`.
> 4. **매치-3 특수 합체 전면 강화** (`js/petland-match3.js` `fxFlashScreen/fxFusion`·`trySwap` rainbowSwap/bothSpecial 분기·`M3.fusions/lastFusion`·`match3Debug.fxFusion/swapPair`) — 로켓+로켓(십자)·로켓+폭탄(3줄 십자)·폭탄+폭탄(5×5)·프로펠러 합체·무지개+특수(해당 색 전부 특수 변환 후 연쇄)·무지개×2 각각 **전용 빅 배너(`.m3-banner.fusion.big` 신규 CSS·`m3FusionBanner`) + 화면 쉐이크 lg + 컬러 빔(6~22개)/쇼크/스파크(20~56)/화면 섬광(`.m3-flash`) + 콘페티·진동**.
> 5. **펫 타일 킹 황금 보물 타일** (`js/petland-v96-games-b.js` `tkBuild` 랜덤 트리플 `goldIds`·`tkGoldArr` trayGold/raiseGold·tileTap/undo/wand/raise/shuffle 동기·`tkResolveTray` `_goldN`·`G.goldFx`) — 판마다 같은 타입 3개 세트가 금테두리+반짝이로 출현 → 3개 매칭 시 **코인 +30 · 도구 1회 랜덤 충전 · 피버 +35% · `황금 보물 완성!` 배너/팡파르**(1~2개는 코인 +8n·피버 +8n) · 보드/트레이/이동 비행 금테두리.
> 6. **타일 킹 5의 배수 보너스 판** (`tkStart`·`tkResolveTray` 승리 분기·`petland-data.js` arcadeResult `bonus/bonusStage/bonusCoins` 통과) — 5·10·15…단계 시작 시 `보너스 판! 클리어 코인 ×2` 배너·제목 `보너스 판 ×2!`, 클리어 시 **보상 코인 ×2 + XP +12 + `챕터 보너스! 코인 ×2` 배너/콘페티/COIN ×2 FX + 결과 카드 보너스 칩**.
> 7. **본게임 `서리 설원` 필드 구역 신설** (`js/petland-wild-v93.js` `LANDMARKS.snowfield {46,-74,r18}`·buildLandmarks 6) — 절차 눈 바닥 `W.tex.snow`(`petland-world.js`)·눈턱 링·**눈 덮인 소나무 22그루(인스턴싱)**·**얼음 수정 7개(발광 Octahedron+글로우)**·**눈사람(3단·당근코·숯눈/단추·모자·나뭇가지 팔)**·눈길 strip + 콜라이더·`wildState().snowfield`; `zoneFx` `snow` 종류 눈송이 **44개**(6갈래 결정 텍스처·좌우 흔들 낙하 순환)·`zoneInfo`(`서리 설원 · 1일차 · 낮` 칩)·미니맵 원·`guideTargets`·빠른이동 `snowfield [41,-70]`.
> 8. **월드 맵 핀 연동** (`petland-arcade-ui.js` `MAP_POIS.snowfield` snow_badge.webp·`_WMV99.snowfield [37,12]`·카드 `서리 설원 · 북동 설원`) — 핀 10개·카드 10개(4행) 시트 스크롤 0.
> 9. **결투장 원형 버튼 줄바꿈 보정** (`petland-ui.js` `#arenaSwapHint` `유리한 친구 대기!` → `유리!`·`index.html` `#arenaRush b` `응원 돌진!` → `돌진!`(aria-label 유지)·`arcade-play.css` `.arena-acts .abtn small{white-space:nowrap}`·`.rush b 11.5px`·`.swap small` 패딩) — 3줄 꺾임/`응원 돌ㅍ` 잘림 0(실측 `유리!` 40px ≤ 54px 버튼·`돌진!` 51px ≤ 64px 버튼).
> 10. **검증·배포** — V8 `new Function` 8파일 OK(+data) · CSS brace 1506/1506 · Playwright 390×844: `v89-aqua-match3-tile.png`(아쿠아 FRENZY 광란 6초·황금 수조·`FRENZY!` 바 + 매치-3 무지개 합체 `무지개 합체! 전면 폭발!` 빔/스파크 + 타일킹 황금 테두리 타일) · `v89-snowfield-arena.png`(서리 설원 소나무·눈사람·얼음 수정·눈송이 + 아레나 `유리!`/`돌진!` + 월드맵 `서리 설원` 핀) — 타일킹 STAGE 5 자동 클리어 검증(황금 `goldDone 1·goldCoins 30·도구 +1·피버 1회`, `bonusCoins 1574 = ×2`, 결과 칩 `챕터 보너스! 코인 ×2`) · 캐시버스터 4곳 `?v=88`→`?v=89` (`index.html` 90 · `petland-arcade-ui.js` 2 · `petland-v106-games.js` 2 · `arcade-play.css` 22) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/` 무접촉 · 콘솔 에러 0·HTTP 404 0.

> **?v=88 패치 완료 요약 (2026-12-29, `main` `?v=88`, 이전 기준 `?v=87` `7eb33b63`)** — 🐾 초대형: 돌발 레이드·보스 2페이즈 + 서바이벌/러시 FEVER + 낮밤·날씨 파티클
> 1. **필드 돌발 레이드** (`js/petland-wild-v93.js` `WILD.raid` · `raidEnsureBuilt/raidSpawn/raidHit/raidKill/raidUpdate`, `strike`·`resolveStarterImpact` 연동, `W.raidSpawn`·`W.raidHit`·`wildState().raid`) — 48초 간격 또는 처치 26킬 누적 시 광장 외곽 6지점(반경 24~29m, `safeR` 밖)에 황금 보물 슬라임(절차 3D PBR 몸통·보석 왕관·회전 코인 고리·텔레그래프 강타) 출현. `#fieldRaidBanner`(상단 HUD 아래 `safe+196px` 슬림 배너) + 황금 빛기둥 `beam/beam2` + 지면 링, 격파 시 코인 220~360 분수·진화 사탕 4~6·확정 희귀/영웅/전설 장비(`hero.owned[cls_w1/s1/w2]`, 전부 보유 시 전설 강화)·모험가 XP 60 + `bossFanfare/jingleJackpot`.
> 2. **퀘스트 보상 체감 상향** (`js/petland-story-ai.js` QUESTS·`SAI.questRewardPopup/questFanfare/progress/pickQuest(silent)`) — 보상 1.5~2배(코인 150·티켓 4·사탕 3·XP 12~16) + `#questRewardPop` 팝업 카드(3D 트로피·보상 칩·다음 미션 줄) + 3D 팡파르(`FX.boomAt` 히어로·`W.svSak ko_finisher`·필드 링/별가루·`bossFanfare`·`jingleWin`·confetti 38) + 다음 미션 **즉시** 자동 연결(기존 `pickQuest`가 방금 완료한 `q_arcade`만 남기면 `undefined`로 죽던 버그도 함께 수정).
> 3. **던전 보스룸 입장 드라마 + 2페이즈** (`js/petland-dungeon.js` `dgBossBanner/dgStartBossIntro/dgBossPhase2`, `beginSlam`·`updateDungeon` 카메라·`dungeonState().boss.phase2/rageAura/intro/banner`) — 깨어날 때 `#dgBossBanner`("해골 수호자 · N층 대성당 · 성역의 집행자") + 1.9초 카메라 줌-인(×0.70)·흔들림·`ground_slam`·roar. HP 50% 이하 1회 → "분노 폭주!" 배너·붉은 `charge_aura`(follow)·발광 적색·이동속도 ×1.28·강타 간격 4.2→2.7초·스턴 0.9→0.7초·강타 0.78배속·충격파(도넛)와 일반 강타 번갈아.
> 4. **펫 서바이벌 FEVER RUSH** (`js/petland-arcade.js` `SV_FEVER_DUR/NEED`·`svStartFever/svFeverAura`, `svDamageEnemy`·`updateSurvival`·`startSurvival`·`arcadeDebug.svForceFever/svSetFever`) — 처치(+5~9, 콤보 가산)·정예 +15·보스 +36으로 게이지 100 도달 시 6초: 공속 +35%(`cdMul ÷1.35`)·이속 +20%·황금 오라 2겹·처치 젬 드랍 ×2. 보스 타이머 7초 전 `돌진 무리 경고!` 배너 + 한쪽에서 24마리 돌진 웨이브(`preBossWarned`).
> 5. **펫 러시 OVERDRIVE** (`petland-arcade.js` `RUSH_OD_DUR/NEED`·`rushStartOd/rushAddOd/rushOdAura`, `startRush`·`updateRush`·`rushKillEnemy`·`killRushBoss`·`finishRush`, `arcadeDebug.rushForceOd/rushSetOd`) — 게이트 good +14(×2/성장 +26)·처치 +3~16으로 게이지 100 → 6초: 발사체 +1줄기(최대 8)·황금 탄막(`b.col=0xffd23a`)·처치당 보너스 코인 2·보스 중 처치 +30. 보스 격파 시 코인 분수 14연발+`JACKPOT!` FX+`BOSS 격파! 코인 폭발!` 배너, 결과창 `res.odBonus/odCount/stageBonus/bonus` + `OVERDRIVE ×N` 칩.
> 6. **HUD FEVER 게이지** (`petland-arcade-ui.js` V59 `#v59Fever/#v59FeverLabel/#v59FeverFill/#v59FeverTxt`, `V59.model.survival.fever/rush.fever`, `V59.apply`) — HP 바 바로 위 24px 바: 서바이벌 `FEVER 0~100%`/`FEVER RUSH! 6.0s`, 러시 `OVERDRIVE`/`OVERDRIVE! 6.0s`, 켜지면 황금 펄스. 결과 카드 러시 코인·보너스 칩 `rush-hot` 황금 강조(`showResult`).
> 7. **전 화면 낮밤·광원** (`js/petland-world.js` `updateField` 시간대 블록·`Fd._tod`·`lampMats/lampGlows`·`Fd.duskAmt`, `buildFieldScene` 가로등 12개) — nightAmt smoothstep(저녁 0.58~0.86 · 새벽 0.08~0.2, 기존 0.88 점프 제거)·`duskAmt` 노을. 태양/달 방향이 하루 동안 회전(`sa=(nt-0.30)*2π`), 태양·헤미·앰비언트 색온도(낮 흰노랑→저녁 주황→밤 남청), 하늘 셰이더 `top/mid/bot` 3색(맑은 하늘·보랏빛 노을·남청), 안개·노출 보간, 가로등 emissive 0.55→2.1 + 글로우 스프라이트, 반딧불·꽃잎 밤 농도.
> 8. **구역별 분위기 파티클** (`petland-world.js` `Fd.zoneFx` 8종 · Points 각 32~44개, 플레이어 반경 12m 박스 랩) — 속삭임 숲 나뭇잎(`leafTex`) · 깊은 숲 빛가루 · 바람 언덕 민들레 씨(`seedTex`) · 모래 해안 모래 먼지 · 달빛 연못/호수 물빛 · 고대 유적 불티 · 햇살 들판 꽃가루. 구역 중심 반경 밖이면 `visible=false`로 비용 0. (필드에 별도 '서리 설원' 구역은 없어 미추가 — 아쿠아 3D 설원 바이옴은 기존 담당.)
> 9. **CSS v88 블록** (`arcade-play.css` 말미) — `.v59-fever`·`.sv-banner.fever`·`#fieldRaidBanner`·`#dgBossBanner`·`#questRewardPop`·`.res-card.rush .chip.rush-hot/.rush-od`, 전부 `html body` 특이도 + Jalnan !important + 12px 이상. 캐시버스터 4곳 `?v=87`→`?v=88` (`index.html` 90 · `petland-arcade-ui.js` AV 1 · `petland-v106-games.js` 2 · `arcade-play.css` 21 + v88 블록) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/` 무접촉.
> 10. **검증** — V8 `new Function` 7파일 OK · CSS brace 1478/1478 · Playwright 390×844 `v88-main-raid-weather.png`(돌발 레이드·황금 빛기둥·저녁/밤 조명·숲 파티클·퀘스트 보상 팝업 2×2) · `v88-sv-rush-fever.png`(서바이벌 FEVER RUSH·돌진 무리 경고·러시 OVERDRIVE 황금 탄막·결과 칩 강조 2×2) + `v88-rush-bosskill.png`·`v88-dungeon-intro.png`·`v88-dungeon-rage.png` — 콘솔 에러 0·HTTP 404 0.

> **?v=87 패치 완료 요약 (2026-12-29, `main` `?v=87`, 이전 기준 `?v=86` `9f951b51`)** — 본게임 & UX 최종 마감 5건
> 1. 3D 아쿠아 결과 카드 `다음 단계` 버튼 글자 `14.5px` → `13px` (`arcade-play.css` 원 위치 값) — 나머지 4종과 100% 일치.
> 2. 흑기사 투구 해제(`armorOn=false`) 머리 스케일 `1.18×` (`petland-hero.js` `_V83_CASUAL.blackknight.headMul:1.18`, 목 기준 하단 중앙 고정).
> 3. §6-5 12px 미만 글자 — `style.css` 54 · `style-v93.css` 23 · `style-v96.css` 56 포함 로드 CSS 17개 전수 453선언(`font-size` 451 + `font` shorthand 2) + `petland-v100.js` 인라인 2곳(`cafeMenuBoard .cm-item b` 8.5px·`.wild-label` 10.5px) 전부 `12px` 상향(잔여 0 · 실측 필드/카페 12px 미만 0).
> 4. 내 카페 (`petland-world.js`·`petland-life.js`) — 말풍선을 `UI.bubbleAt` 3D 머리 위 추적으로 복구(기존 `#cafeBubbleLayer` 부재로 미표시) · 카페 입장 인사 말풍선/이모트 · 손님 주문 대기 배지(주문 음식 3D 썸네일 + 남은 시간 바) · 손님 탭 서빙 · `+코인` 팝 + 가벼운 팡파르(`cafeTipPop`) · 메뉴 보드 12종도 `cafeServeDish`로 연결.
> 5. 결투장 (`petland-world.js`·`petland-ui.js`) — 연승 배지 3D 번개 아이콘 + 핫 펄스 · 승리 순간 보상 코인 팝/연승 플로팅 · 승패 결과 모달 클린 글라스 + 3D 엠블럼/칩/버튼 아이콘 + 버튼 `44px / 14px / 13px` · 마스터 컵 `보스 격파!` 표기.
> 6. 캐시버스터 4곳 `?v=86`→`?v=87` (`index.html` 90 · `petland-arcade-ui.js` AV · `petland-v106-games.js` 2 · `arcade-play.css` 17 + v87 블록 4) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/` 무접촉.
> 7. 검증 — Playwright 390×844 `v87-cafe-arena-bk.png` (흑기사 1.18× + 카페 주문/말풍선 + 결투장 결과 모달) · V8 `new Function`·CSS brace OK · 라이브 HTTP 200·MD5 100% 일치.

> **?v=86 패치 완료 요약 (2026-12-29, `main` `?v=86`, 이전 기준 `?v=85` `7be6e0ac`)** — 마무리 완성도 5대 영역
> 1. 전체 메뉴(`#hudMenu`) 닫기 — 검정 알약 `닫기` → 전역 시트 규칙과 같은 플랫 `×` 36×36·radius 12·우상단 여백 12px (`arcade-play.css` 말미 v86 블록) + `hm-head` 42px 정렬.
> 2. 전체 메뉴 보조 문구(`클래스 변경권 필요` 등) `hm-item small` 12px·`--cln-gray`·opacity 1, 항목명 `b` 13.5px.
> 3. §6-5 12px 미만 글자 — `arcade-play.css` 66 + font shorthand 40, `style-v109-clean.css` 84곳 전부 12px 상향(잔여 0).
> 4. 오디오(`js/audio.js`) — `cpl-audio-pref-v1` localStorage 로 음소거·볼륨 영속(토글/볼륨 변경 시 저장, 부팅 시 프리로드) + `floorUp()`(던전 N+1층) · `bossFanfare()`(보스 처치) · `gateMul(val)`/`gateJoin(i)`(러시 ×2 합류) 신규 폴리시 SFX. 호출: `petland.js` descendFloor · `petland-dungeon.js` enterDungeon(opt.nextFloor면 door 생략)·dungeonHitBoss · `petland-arcade.js` 게이트 통과.
> 5. 캐시버스터 4곳 `?v=85`→`?v=86` (`index.html` 90·`petland-arcade-ui.js` AV·`petland-v106-games.js` 2·`arcade-play.css` 16) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/` 무접촉.
> 6. 검증 — Playwright 390×844: `v86-5classes-casual.png`(닌자·마녀·뱀파이어·드루이드·사제 armorOn=false 실제 렌더 합본) · `v86-menu-and-endless.png`(전체 메뉴 플랫 × + 31+ 무한 스테이지 5종 배지·다음 단계 버튼).

> **?v=85 패치 완료 요약 (2026-12-29, `main` `?v=85`, 이전 기준 `?v=84` `e7b87d19`)**
> 1. TOP 4 — 전투 스킬 버튼 4클래스 선 SVG → 3D WebP: `petland-v92.js` `D.COMBAT_ART`(barbarian=`survival-aqua/axe.webp`, paladin=`items/p1/training-shield.webp`, witch=`survival-aqua/aura.webp`, cleric=`boosters-a/healing_potion.webp`) + `arcade-play.css` `#btnSkill[data-art]` 4줄 URL 동시 교체.
> 2. TOP 5 — `index.html` 정적 `<svg>` 27곳(36·146·150–151·154–156·163–164·189–194·236·289·311–316·335–337·386)을 `img.i3d`/`img.hm-png` 3D WebP로 교체, 결과 엠블럼·칩·버튼(`petland-arcade-ui.js` showResult) 전 게임 3D 통일, `petland-v92.js` `crWeaponIcon`·`petland-v95.js` `fsIcon`·`petland-v106-games.js` 아쿠아 친구 방 버튼·`petland-v101.js` 로드맵 버튼 정리.
> 3. TOP 6 — 캔버스 비-Jalnan `ctx.font` 22줄(`petland-arcade.js`·`petland-suika.js`·`petland-v96-games-a.js`·`petland-v96-games-b.js`·`petland-world.js`) 전부 `Jalnan`으로 통일.
> 4. TOP 8 — 버튼 규격 통일: 결과 버튼 44px/14px, 월드맵 핀 44px/12px, 허브 모드 42px/12px·gap 10px, 타일킹 `.v96-tkbtn` 46px/14px (`arcade-play.css` 말미 v85 블록 + 원 위치 값 정리).
> 5. v84 폴리시① — 펫 러시 데미지 숫자 `Math.round()` 정수 표기(`petland-arcade.js` 일반·보스 팝업 2곳).
> 6. v84 폴리시② — 던전 `▼ N층 「…」 진입!` 토스트를 `body.mode-dungeon #toastLayer{ top: … + 96px }`로 상단 HUD 바로 아래 이동(중앙 적 HP 바 비겹침).
> 7. TOP 7 — v96 나머지 5클래스(`ninja·witch·vampire·druid·cleric`) `armorOn=false`: `petland-hero.js` `_V83_CASUAL`에 실측 GLB 메시 목록으로 추가(얼굴 Head 유지, 몸통·팔·다리·모자/장식 숨김 + 흰 반팔티·파란 반바지 프록시, `nativeHead:true`).
> 8. 캐시버스터 4곳 `?v=84`→`?v=85`(`index.html` 63, `petland-arcade-ui.js` AV, `petland-v106-games.js:2010`, `arcade-play.css` 10) · `SAVE_KEY`/`SAVE_VERSION`/`/preview/` 무접촉.
> 9. 검증 — Playwright 390×844 `v85-hud-icons-buttons.png` + `v85-rush-dungeon-polish.png` 확인 후 API 푸시 → Pages built → HTTP 200·MD5 일치.
> 10. 아래 본문의 `파일:줄`은 `eb58b08`(`?v=83`) 기준 — v84·v85에서 줄이 밀린 파일은 `grep`으로 재확인할 것(특히 `petland-arcade.js`·`index.html`·`arcade-play.css`).

> **기준**: `scbaek-bit/fantasy-3d-world` `main` @ `eb58b08c8e686b7aa133dbc17dc850d44434d342` (`?v=83`, 2026-12-28 19:33Z 커밋) · 작성 2026-12-29 KST · **단 1회 전수 정적 분석** (Playwright·스크린샷 0회, 앱 코드 무변경, 커밋은 이 문서 1개만)
> **용도**: 승철님 영구 지시(`#54464` "조사는 한번에 싹해! 매번 조사하지 말고 기준 정하고 지도 1장으로 바로 코드 수정") — 이후 모든 판(`?v=84`~)에서 **재탐색 0분**으로 바로 `파일:줄`을 찍어 수정한다.
> **읽는 법**: 줄 번호는 전부 `eb58b08` 기준. 파일 `sha1` 앞 10자 = 지문(지문이 다르면 그 파일이 바뀐 것이니 이 표의 줄보다 ±줄을 감안할 것). `grep`으로 다시 찾지 말고 여기서 출발한다.
> **경고**: `index.html` 로드 순서 = 패치 순서. 같은 이름을 뒤 파일이 `const _prev = W.xxx; W.xxx = function(){…}` 로 감싸 덮어쓴다(§1·§7-0). CSS도 마지막 로드 파일이 이긴다(§1).
> **추가 스캔(`#54497`)**: "던전 보스 깨면 더 이상 진행이 안 되고, 게임들 미니게임 포함 계속 이어서 되게" → §7-7 · §8-1에 원인 `파일:줄`을 박았다.

---

## 0. 30초 요약

- **진입점**: `index.html` 717줄(56,280B) — CSS 19개(`?v=83`) + JS 43개(`?v=83`) + lib 4개 + `assets/kk-pack.js`.
- **공유 전역**: 모든 모듈이 `window.CPL = D` 하나를 공유. `D.W`=월드/전투 API, `D.UI`=DOM, `D.AUI = UI.arcade`(오락실 UI), `D.V96`=v9.6 미니게임 툴킷, `D.FX`·`D.Sakuga`=VFX, `window.GameAudio`=오디오.
- **덮어쓰기 체인(핵심 6개)**
  - `W.arcadeStart` → `petland-v96-meta.js:32-39` (신규 게임 디스패치, stage 1~30 clamp)
  - `D.arcadeResult` → `petland-v96-meta.js:64-124` (4기둥 통합 보상·희귀/신화 드랍·패스 XP)
  - `AUI.showResult` → `petland-v96-meta.js:130-148` → `petland-v101.js:141-164` → `petland-v106-games.js:1998-2034`(아쿠아 전용)
  - `AUI.renderHub` → `petland-v98-hub.js:197-245` (목록형 5종 집중 허브)
  - `UI.renderCodex` → `petland-v96-codex.js:200-245`
  - `W.updateArcade` → `petland-v96-boss.js:190-199` (HP바 훅)
- **세이브**: `D.SAVE_KEY = 'cube-pet-land-v37-save'`, `D.SAVE_VERSION = 37` (`petland-v96-core.js:15-16`) — `petland-data.js:7-8`(v24)을 덮는다. **무접촉**(§5).
- **지금 눈에 띄는 두 결함 (#54497)**: ① 던전 보스 격파 → `G.state='clear'`인데 이동·공격이 전부 `state==='play'` 가드라 **"계속 탐험" 눌러도 캐릭터가 얼어붙는다** (§8-1). ② 미니게임 5종은 **30단계/`win && stage<30`**에서 "다음 단계"가 사라진다 (§7-7).

---

## 1. 로드 파이프라인 (index.html)

### CSS (index.html L10–L25, L29–L31 — 19개, 전부 `?v=83`)

| 순 | 줄 | 파일 | 비고 |
|---|---|---|---|
| 1 | 10 | style.css | v9.0 베이스 |
| 2 | 11 | style-arcade.css | v9.1 |
| 3 | 12 | style-v92.css | v9.2 |
| 4 | 13 | style-v93.css | v9.3 |
| 5 | 14 | style-v94.css | v9.4 |
| 6 | 15 | style-v95.css | v9.5 |
| 7 | 16 | style-v96.css | **@font-face Jalnan (L5)** |
| 8 | 17 | style-v98-hub.css | v9.8 |
| 9 | 18 | style-v100.css | v10.0 (Jalnan 토큰) |
| 10 | 19 | style-v101-ds.css | v10.1 동화 DS |
| 11 | 20 | style-gds.css | P1 GDS |
| 12 | 21 | style-v105.css | v10.5 GDS 통일 |
| 13 | 22 | style-v106.css | v10.6 |
| 14 | 23 | style-v107.css | v10.7 |
| 15 | 24 | style-v108.css | v10.8 |
| 16 | 25 | **style-v109-clean.css** | v10.12 Clean UI 단일 중앙 오버라이드 — `--cln-font`=Noto Sans KR (L16), 전역 !important (L28) |
| — | 26–28 | (외부) Google Fonts: Luckiest Guy·Jua·Fredoka·Noto Sans KR | Jalnan 은 style-v96.css L5 jsdelivr `@font-face` |
| 17 | 29 | **arcade-play.css** | 미니게임 5종 오버라이드, v83 최신 블록 L2618–2749 — **v109-clean 뒤에 로드 → 같은 특이도에서 이 파일이 승** |
| 18 | 30 | style-v54.css | v54 타이틀 |
| 19 | 31 | style-v63-maps.css | v63 지도/월드맵 — **최종** |

### JS (index.html L668–L715)

| 블록 | 줄 | 내용 |
|---|---|---|
| lib | 668–671 | `lib/three.min.js`, `lib/GLTFLoader.js`, `lib/SkeletonUtils.js`, `lib/peerjs.min.js` (버전 쿼리 없음) |
| 에셋 | 672 | `assets/kk-pack.js` |
| 코어 | 673–675 | `audio.js`, `petland-sakuga-vfx.js`, `petland-data.js` |
| 프론트/월드 | 676–681 | `petland-fullscreen.js`, `petland-frontend.js`, `petland-world.js`, `petland-hero.js`, `petland-dungeon.js`, `petland-arcade.js` |
| UI | 682–685 | `petland-ui.js`, `petland-arcade-ui.js`, `petland-life.js`, `petland-v92.js` |
| 미니게임 | 686–693 | `petland-match3.js`, `petland-suika.js`, `petland-mole.js`, `petland-wild-v93.js`, `petland-v93.js`, `petland-v94.js`, `petland-v95.js`, `petland.js` |
| v9.6 | 694–705 | `petland-v96-core.js`, `petland-v96-fx.js`, `petland-minigame-motion.js`, `petland-v96-games-a.js`, `petland-v96-games-b.js`, `petland-match3-rescue.js`, `petland-v96-meta.js`, `petland-v96-codex.js`, `petland-v96-boss.js`, `petland-story-ai.js`, `petland-v96-characters.js`, `petland-cinematic.js` |
| v9.6b~v10.12 | 706–715 | `petland-v96-onboarding.js`, `petland-v96-title.js`, `petland-v98-hub.js`, `petland-v100.js`, `petland-v101-games.js`, `petland-v101.js`, `petland-content.js`, `petland-campaign.js`, `petland-v106-games.js`, `petland-v108-aqua3d.js` — **최종** |

> 인라인 `<script>` 0개. 로드되지 않는 JS 11개(§3-3 orphan)는 절대 수정 대상 아님.

---

## 2. index.html 섹션 지도 (717줄)

| 줄 | id / 섹션 | 내용 |
|---|---|---|
| 1–8 | head | title "큐브 펫 랜드 · CUBE PET LAND", theme-color `#FCFAF7` |
| 10–25,29–31 | CSS 19 | 위 §1 |
| 34–41 | `#v109Rotate` | 세로 전용 안내 오버레이 (`<svg>` L36 — 선 아이콘 잔여) |
| 42–57 | `#loading` | 로딩 (%·progress L52, Fullscreen L45) |
| 59–82 | `#titleScr` | 타이틀 3D 씬·모험 시작 메뉴, `#titleVersion` L80 |
| 84–91 | `#titleResetConfirm` | "처음부터 시작" 확인 모달 |
| 92–125 | `#creatorScr` | 12클래스 캐릭터 선택(직업·색상·`#crStart` L123) |
| 127 | `#fullscreenNotice` | |
| 129–229 | `#hud` | 미니맵 `#mapBtn/#minimap` L139 · 채팅 `#chatBtn` L140 · 도감 `#codexChip` L141 · `#chipsToggle` L146 · `#vipChip/#eventChip` L150–151 · `#infoRail` .v9-railbtn L154–156 · `#heroHud` L158 · `#coinChip` L162–165 · `#petRing` L169–177 · `.v9-tr-tools` L178–184(오락실·결투장·카페·가방·설정·더보기) · `#hudMenu` L186–197 · `#joyZone/#joyBase` L199–200 · `#actionCluster` L203–208(공격 L207·스킬 L204·회피 L205·점프 L206·상황 L203) · `#hudSnapGuides` L211 · `#hudEditBar` L212–221 · `#evoFlash` L222 · `#poke` L225–228 |
| 230–245 | `#codexModal` | 도감 (`#codexGrid` L240, `#codexDetail` L241) |
| 246–257 | `#bagModal` | 가방 (`#bagBody` L254) |
| 258–276 | `#menuModal`·`#resetConfirm` | 설정 (`#menuBody` L266) |
| 277–323 | `#arenaUI` | 결투장 — 사다리 L285, 전투 L298, 액션 `.abtn` L311–316, 결과 `#arenaResult` L321 |
| 324–367 | `#cafeUI` | 내 카페 — 도구 `.cp-btn` L335–337, 음식 트레이 L341–349, 꾸미기 트레이 `#cafeTray` L351–358, `#cafeEditBar` L360 |
| 368–379 | `#dungeonUI` | 던전 — `#dungeonRoom` L372, `#dungeonBoss` L376, `#dungeonClear` L377 |
| 380–414 | `#arcadeHubModal` | 오락실 허브(`#arcadeBody` L388) · `#svPrepModal` L393 · `#svShopModal` L404 |
| 415–555 | `#arcadePlay` | 미니게임 인게임 — `#rushHud` L423, `#petdokuHud` L434, `#survivalHud` L458, `#suikaHud` L504, `#moleHud` L527, `#arcadeFloatLayer` L417 |
| 555 | `#arcadeResult` | 모든 미니게임 공통 결과 모달 |
| 557–566 | `#arenaForfeit` | 기권 확인 |
| 567–577 | `#petStatusModal` | 펫 상태·이름 |
| 578–594 | `#gachaModal` | 보물 뽑기 |
| 595–596 | `#dayReceipt` | 하루 정산 |
| 597–615 | `#worldMapModal` | 월드맵 (`#worldMapPins` L608, `#worldMapList` L611) |
| 616–627 | `#heroModal` | 모험가 클래스 변경 |
| 628–640 | `#shopModal` | 상점·플리마켓 (`#shopBody` L636) |
| 641–647 | `#chatDrawer` | 채팅 드로어 |
| 648–666 | `#mpModal` | 멀티 방(PeerJS) |
| 668–715 | script | 위 §1 |

---

## 3. 파일 인벤토리 & 역할표

### 3-1 루트·문서·라이브러리

| 경로 | 줄 | 바이트 | 역할 |
|---|---:|---:|---|
| `index.html` | 717 | 56,280 | 앱 셸(§2) — CSS/JS 로드 순서의 단일 소유자 |
| `AGENTS.md` | — | 593 | 공동 작업 규칙(최신 main·Issue #1 확인, 저장키/ID 보존, preview는 과거 작업본) |
| `.nojekyll` | 0 | 0 | GitHub Pages |
| `docs/GAME-REFERENCE-STANDARDS.md` | 357 | 29,932 | 실측 레퍼런스 수치 기준표 §1~§16 (**폰트 잘난체 100%** 요구는 L143·207·236·247·285·299 등) |
| `docs/astra-ux/mobile.jpg`·`pause.png` | — | — | Codex(아스트라) UX 참고 이미지 |
| `lib/three.min.js` | 6 | 608,081 | Three.js r149 |
| `lib/GLTFLoader.js` | 4,264 | 101,160 | GLB 로더 |
| `lib/SkeletonUtils.js` | 576 | 11,483 | 스켈레톤 복제 |
| `lib/peerjs.min.js` | 8 | 92,865 | P2P 멀티 |
| `assets/` | — | — | 아트팩·미니게임·사운드·히어로 GLB 등 1,806파일(본 지도에서는 무시) |
| `preview/` | — | — | **과거 작업본 1,186파일 — 무접촉(§5)** |
| `tests/` | 5파일 | — | `creator-lifecycle.js`(62)·`creator-tints.js`(59)·`creator.py`(49)·`hud-joy.cjs`(68)·`hud.py`(102)·`browser/arcade-portrait.cjs`(68) — 3D 생성/크리에이터 회귀 검사 |
| `tools-fantasy3d/` | 2파일 | — | `test_survival_perf.py`(243)·`test_v108.py`(248) — 서바이벌 성능/아쿠아 검증 |

### 3-2 CSS 19종 (로드순, `?v=83`)

| # | 파일 | 줄 | 바이트 | sha1 | 역할 |
|---|---|---:|---:|---|---|
| #1 `style.css` | 423 | 35,666 | `6a89c29231` | v9.0 베이스: slate/ivory 글래스 스킨, 기본 버튼/모달/그리드 |
| #2 `style-arcade.css` | 501 | 56,922 | `b426fa9cc8` | v9.1 comic-pop: 오락실·던전·상점·카페 AI·100dvh 모달 |
| #3 `style-v92.css` | 362 | 37,681 | `a68a563a95` | v9.2 엄지존 HUD·상태/접이식 칩·캐릭터 선택·펫 상태/뽑기·아레나·타이틀 팝 |
| #4 `style-v93.css` | 222 | 20,906 | `0a3af9ad98` | v9.3 닉네임·매치-3·서바이벌 HUD/상점/출전선택·펫도쿠·러시 |
| #5 `style-v94.css` | 83 | 10,657 | `e93999f7bb` | v9.4 미니게임 비주얼·전투 폴리시·카페 꾸미기 트레이 |
| #6 `style-v95.css` | 359 | 37,592 | `c3450fa4b4` | v9.5 수박/두더지/펫도쿠 정리·우측 액션 아크·장비 탭·던전 미니맵 |
| #7 `style-v96.css` | 641 | 71,652 | `ce11e36179` | v9.6 MEGA PACK: 원색 팝·굵은 잉크 외곽선. **@font-face Jalnan L5** (jsdelivr noonfonts) |
| #8 `style-v98-hub.css` | 542 | 54,299 | `65f2d00552` | v9.8 타이틀 로고·허브·가방·도감·아레나·모달 글라스 |
| #9 `style-v100.css` | 197 | 20,168 | `6a38449dea` | v10.0 전역 폰트 Jalnan 단일 + 아이콘 PNG(지금은 v109-clean이 대부분 덮음) |
| #10 `style-v101-ds.css` | 809 | 71,024 | `8893563114` | v10.1 동화풍 디자인 시스템(크림 #FFF7E6·코코아·금박) — 로드맵/결과카드 (지금은 Clean UI가 덮음) |
| #11 `style-gds.css` | 367 | 30,648 | `4c7c78d24e` | P1 GDS 프론트(타이틀/로딩/크리에이터) 토큰·레이아웃 |
| #12 `style-v105.css` | 499 | 46,317 | `ca801cd7f4` | v10.5 GDS 통일 레이어(필드 HUD 글라스·Rule #25) |
| #13 `style-v106.css` | 62 | 5,083 | `509a4c183f` | v10.6 허브 지도 1줄 고정·아쿠아 먹방 조정 |
| #14 `style-v107.css` | 205 | 15,519 | `58783afa17` | v10.7 아쿠아 풀블리드·친구 대전 방 글라스 |
| #15 `style-v108.css` | 135 | 10,454 | `0841463e95` | v10.8 3D 아쿠아 캔버스 레이어(2D는 HUD 전용)·두더지 굴 클립 |
| #16 `style-v109-clean.css` | 2,281 | 228,864 | `20ebfb3bb3` | v10.12 **Clean UI 단일 중앙 오버라이드**(오프화이트 #FCFAF7·틸 #109386/#0D7A70·차콜 #232B2E). `--cln-font`=Noto Sans KR (L16) → 전역 폰트 !important (L28) |
| #17 `arcade-play.css` | 2,749 | 244,956 | `2c796ec9c8` | 미니게임 5종(서바이벌·아쿠아·러시·매치-3·타일킹) 전용 오버라이드 + v83 최신 블록(L2618-2749). style-v109-clean **뒤에** 로드 → 같은 특이도에서 이 파일이 승 |
| #18 `style-v54.css` | 221 | 19,098 | `b699730079` | v54 타이틀 '모험 시작' 슬림 버튼 등 폴리시 |
| #19 `style-v63-maps.css` | 100 | 6,335 | `813ee6d319` | v63 미니게임 단계 지도·월드맵 핀/구역 카드 |


### 3-3 JS 43종 (index.html 로드순)

| # | 파일 | 줄 | 바이트 | sha1 | 역할 — 핵심 함수/전역 시작 줄 |
|---|---|---:|---:|---|---|
| #1 `js/audio.js` | 984 | 87,824 | `f73bb06d1c` | 사운드 엔진 window.GameAudio(L2): SFX 풀 POOLS, BGM·미니게임 13곡 절차 생성 — GameAudio L2, POOLS L5, MOOD_ALIAS L62, BGM_SONGS L221, bgmMakeBus L427, bgmSwitch L436, bgmTick L511, playBuf L546, tone L723, chime L760, unlock L767 |
| #2 `js/petland-sakuga-vfx.js` | 220 | 26,202 | `f96f856add` | Sakuga HD 애니 셀 VFX 71종 (window CPL.Sakuga) — SAK L94, META L12, PAL_ALIAS L85, SAK.play L139, SAK.hit L204, SAK.slash L212, SAK.palForClass L201 |
| #3 `js/petland-data.js` | 1,009 | 65,841 | `151c2f89d7` | 데이터/세이브/경제 기초 (D) — 스테이지 함수 6종, D.save/load/reset, D.arcadeResult, 던전 보상 — SAVE_KEY L7, SAVE_VERSION L8, ARCADE_STAGES L147, ARCADE_GAME_ORDER L210, ARCADE_MASTER_MAX L211, rushStage L214, petdokuStage L223, survivalStage L229, match3Stage L245, suikaStage L263, moleStage L269, match3Board L285, petdokuPuzzle L308, defaultGame L371, D.save L431, D.load L441, D.reset L526, D.grantPet L581, D.arcadeResult L887, D.dungeonBossReward L997 |
| #4 `js/petland-fullscreen.js` | 39 | 1,837 | `b3ffef233f` | 전체화면 토글 — toggle L21, sync L7 |
| #5 `js/petland-frontend.js` | 63 | 3,861 | `82c5ca80d4` | 로딩·타이틀 프론트 전환 — state L5, ready L27, hideLoading L42, start L43, toggleScene L45, replay L51 |
| #6 `js/petland-world.js` | 3,758 | 307,415 | `d7aa7eb6da` | 3D 월드 전체(타이틀·광장·필드·카페·아레나 씬 + 충돌 + 미니맵) — W.setQuality L34, W.loadAll L164, W.makePet L196, W.createFX L460, W.buildTitleScene L569, W.buildFieldScene L748, W.makeHero L1590, W.spawnWildPets L1628, W.spawnPartyPets L1646, guideTargets L1662, W.fairySay L1702, W.updateField L1822, _updateFieldOcclusion L2197, W.canWalk L2240, W.pushOutSolid L2262, W.boothEnter L2285, W.updateEnemyHpBars L2362, W.hitRock L2402, W.updateRocks L2427, W.startCapture L2448, W.findContext L2459, W.drawMinimap L2480, W.buildCafeScene L2543, W.rebuildCafeFurniture L2651, W.cafePushOut L2688, W.spawnCafePets L2697, W.cafeFeed L2730, W.cafeVipSpawn L2751, W.updateCafe L2768, W.buildArenaScene L2870, W.arenaAttack L3064, W.arenaSkill L3097, W.arenaStart L3185, finishArena L3404, W.updateArena L3449, W.arenaClear L3729 |
| #7 `js/petland-hero.js` | 1,807 | 147,751 | `03b2cb390f` | 12클래스 영웅 리그·장비·전투 모션·타깃락·대시 — WEAPON_MOTIONS L36, V96_NEW_CLASSES L54, buildWeaponProp L73, recolorStarterCloth L161, starterClothTexture L180, nativeRigHero L268, _V83_CASUAL L718, _v83BakeKnightHead L723, _v83ApplyMysteryCasual L752, W.makeClassHero L860, W.setHeroClass L1107, W.heroGearUp L1127, W.heroFieldAttack L1135, W.heroDungeonStrike L1154, W.lockTarget L1262, W.faceNearestEnemy L1328, W.heroFieldSkill L1560, W.heroFieldDodge L1653, W.createCreatorPreview L1676 |
| #8 `js/petland-dungeon.js` | 1,194 | 102,687 | `9e654e0de7` | 던전 12방(170×210m)·보스 수호자·미니맵·탐험 루프 — ROOM_DEFS L15, generateDungeon L33, G.roomAt L48, G.canWalk L54, W.buildDungeonScene L67, dgBossHpFor L399, spawnMobsForRun L455, makeBoss L471, W.enterDungeon L503, W.exitDungeon L530, W.dungeonHitBoss L537, damageMob L590, hitMobsInRange L612, W.dungeonForceAttack L625, W.dungeonForceSkill L653, W.dungeonDodge L678, drawDungeonMap L725, resetGuardian L891, W.updateDungeon L902, W.dungeonState L1167, W.dungeonTeleport L1191 |
| #9 `js/petland-arcade.js` | 4,046 | 397,709 | `8d7fa1f2e6` | 미니게임 코어(펫 러시·펫도쿠·펫 서바이벌): startGame, 러시·서바이벌 밸런스/전투/카메라 — startGame L48, SV_UPGRADES L10, RUSH_WEAPONS L98, RUSH_BIOMES L108, startRush L456, buildRushScene L493, updateRush L1006, killRushBoss L1367, finishRush L1378, startPetdoku L1390, SV_WEAPONS L1479, SV_PASSIVES L1495, SV_STARTERS L1502, SV_ROLES L1512, startSurvival L1601, svXpNeed L1555, svBuildColGrid L1772, svCollide L1784, SV_THEMES L1854, SV_CHAPTERS L1894, svChapterFor L1929, buildSurvivalScene L2659, svBuildEnemyPool L2884, svPickRole L2926, svSpawnEnemy L2941, svDamageEnemy L2984, svEstimateDps L3044, svDraftCards L3123, spawnChestAt L3160, W.arcadeChestSpin L3168, W.arcadeSurvivalContinue L3196, finishSurvival L3203, svDamagePlayer L3214, updateSurvival L3323, svUpdateHoly L3797, updateSurvivalCamera L3853, updateSurvivalInstances L3870, W.updateArcade L3935, W.arcadeState L3969 |
| #10 `js/petland-ui.js` | 548 | 47,881 | `dc67f4e7d9` | HUD·도감·가방·설정·결투장 UI·카페 UI 코어 (UI) — ICON L10, UI.toast L33, UI.refreshHud L59, UI.openCodex L162, UI.renderCodex L169, UI.openBag L232, UI.renderBag L234, UI.openMenu L263, UI.renderMenu L265, UI.openLadder L278, UI.showArenaBattle L300, UI.showArenaResult L339, UI.enterCafeUI L387, UI.renderFurnBar L416, UI.cafeClickFurn L433, UI.feedClick L451 |
| #11 `js/petland-arcade-ui.js` | 1,569 | 152,816 | `dabde6f919` | 오락실 허브·결과 모달·월드맵·채팅·멀티·모험가 선택·V59 초슬림 HUD — AV L12, UI.icon L58, AUI.openHub L62, AUI.renderHub L88, AUI.startFromHub L221, AUI.showGameUI L230, AUI.exitGameToField L247, AUI.exitGameToHub L254, AUI.renderSvShop L159, AUI.openSurvivalPrep L185, AUI.renderPetdoku L286, AUI.renderSurvivalHud L427, AUI.showResult L551, AUI.hideResult L656, AUI.bindResult L657, AUI.openWorldMap L745, W.fastTravel L766, chatAdd L794, AUI.openChat L806, AUI.openMP L881, AUI.openHeroPicker L895, AUI.updateArcadeUI L1005, AUI.bind L1034, V59 L1114, V59_TK_TQ L1136, V59.model L1229 |
| #12 `js/petland-life.js` | 695 | 66,232 | `f557c0dfd9` | 상점·플리마켓·카페 AI(손님/배치)·카페 입력 — MARKET L80, SHOP L186, W.openShop L262, W.renderShop L281, W.bindShop L311, TRAITS L329, AI L350, W.cafeAIInit L378, W.updateCafeAI L398, W.cafeInteract L510, W.cafeEditEnter L528, cafePickAt L551, bindCafeInput L571, ensurePreview L619, W.bindLife L674 |
| #13 `js/petland-v92.js` | 1,085 | 89,600 | `7838ea1995` | v9.2 HUD·메뉴·정보칩·펫 상태·뽑기(GACHA)·네비 스택 — nav L15, UI.navCloseOverlay L88, UI.floatTextWorld L108, UI.bubbleAt L117, UI.updateEmotes L126, UI.openHudMenu L182, UI.chipsCollapsed L196, UI.refreshInfoChips L213, UI.updateHeroStatus L278, UI.openPetStatus L317, GACHA L367, gachaRoll L368, UI.openGacha L398, UI.runGacha L406, UI.skipGacha L431, UI.toggleHandSwap L460 |
| #14 `js/petland-match3.js` | 892 | 67,595 | `986e171432` | 매치-3 엔진(8×8, 특수블록, FEVER, 자동 힌트) — N L12, M3 L13, M3Q L26, tileImg L27, tileSvg L37, findRuns L67, findSquares L87, findAnyMove L102, renderBoard L122, updateHud L150, FEVER_DUR L303, startFever L315, goalsDone L335, baseStage L340, W.startMatch3 L351, W.stopMatch3 L382, resolveCascades L428, trySwap L581, shuffleBoard L699, sugarCrush L713, match3Win L736, match3Lose L757, onTap L771, W.match3FindMove L782, showAutoHint L788, W.updateMatch3 L800, W.match3State L818 |
| #15 `js/petland-suika.js` | 750 | 43,916 | `4e19fc711d` | 수박게임(허브 숨김 — 코드 보존) — TIERS L27, MAX_TIER L40, W.startSuika L131, W.stopSuika L148 |
| #16 `js/petland-mole.js` | 374 | 24,767 | `a864f64fac` | 펫 두더지 팡!(허브 숨김 — 코드 보존) — FEVER_FULL L11, HEARTS L13, BASE_PTS L14, buildBoard L54, W.startMole L154, W.stopMole L173, W.moleTap L182, finish L247, W.updateMole L309, W.moleState L364 |
| #17 `js/petland-wild-v93.js` | 572 | 52,066 | `00c40b0bda` | 야생 펫·필드 몬스터·보물상자·새장·랜드마크 — WILD L10, CAMP_DEFS L11, REGION_ROSTER L24, buildLandmarks L108, buildEcosystem L203, spawnMob L239, updateWild L286, hurtHero L393, hitMob L415, killMob L428, openChest L457, freeCage L466, strike L480, W.resolveStarterImpact L515, W.initWildV93 L545, W.wildState L558 |
| #18 `js/petland-v93.js` | 101 | 6,429 | `75cf5d9c7e` | 닉네임·크리에이터 이름 저장 — UI.applyPlayerName L12, saveNameFrom L40, bindCreatorName L54, UI.initV93 L68 |
| #19 `js/petland-v94.js` | 121 | 7,947 | `7e290280f7` | 카페 꾸미기 트레이(보유 가구 배치) — UI.cafeTrayRender L25, UI.cafeTrayOpen L59, UI.cafeTrayClose L65, UI.cafeTrayPlaceOwned L69, UI.initV94 L110 |
| #20 `js/petland-v95.js` | 558 | 43,229 | `b4c1bf6f74` | 장비/가방 시스템(장착·해제·강화·자동장착)·존 무드·VFX 에셋 패치 — W.zoneMoodFor L12, W.vfxTex L29, patchVfxAssets L63, D.registerClassEquipment L90, D.defaultEquip L98, W.equipState L147, W.equipItem L184, W.unequipItem L194, W.setShieldOn L203, W.unequipAll L205, W.setArmorOn L206, W.setWeaponOn L207, W.buyEquip L208, W.upgradeEquip L218, W.autoEquipBest L229, bakeEquips L251, W.heroGear L299, UI.renderBag L320, armorCard L330, equipHtml L339, fsIcon L453 |
| #21 `js/petland.js` | 847 | 69,275 | `30cdf7ef54` | 앱 부트·모드 전환·메인 루프(frame)·조이스틱·bindUI·던전 클리어 UI — app L10, setMode L17, applySettings L29, beginField L50, startGame L73, tameWild L82, doContext L107, enterCafe L118, enterArena L139, enterArcade L179, exitArcade L194, W.onArcadeEnd L208, enterDungeon L211, exitDungeon L226, W.onDungeonClear L240, initJoy L255, updateComboHud L326, jumpPlayer L342, initCanvasTouch L367, bindUI L410, frame L530, boot L628 |
| #22 `js/petland-v96-core.js` | 392 | 28,783 | `a1c926e5b4` | 세이브 v37 키·펫 등급/색/진화·기본게임·신규 7게임 정의·V96 유틸(MG_BASE) — D.SAVE_KEY L15, D.SAVE_VERSION L16, D.LEGACY_SAVE_KEYS L17, D.v96DefaultShop L77, D.defaultGame L88, D.ensureV96 L98, D.load L117, D.reset L119, D.grantPet L128, W.applyPetLook L145, W.spawnPartyPets L192, W.spawnCafePets L198, V96 L284, V96.mgUrl L289, D.NEW_GAME_DEFS L233, D.NEW_GAME_ORDER L277 |
| #23 `js/petland-v96-fx.js` | 172 | 12,976 | `0978b10b5a` | FX 붐/파티클/화면 흔들림 + V96.end(결과 종료 공통) — FX L31, FX.boom L101, FX.boomAt L128, FX.clearTag L139, V96.end L153 |
| #24 `js/petland-minigame-motion.js` | 22 | 1,236 | `7956748191` | 미니게임 모션 헬퍼 — flip L8, pour L12, size L20 |
| #25 `js/petland-v96-games-a.js` | 1,803 | 135,167 | `ba010958a0` | 미니게임 v96 A: 붕어빵·블럭블라스트·화살표·포션소트 — V96.mkHud L16, V96.mountCanvas L34, V96.startLoop L62, V96.end L76, D.bungeoStage L214, bungeoStart L271, bungeoStep L510, D.blockStage L1224, blockStart L1231, D.arrowStage L1422, arrowStart L1451, D.potionStage L1543, potionStart L1563, W.v96StopA L1800 |
| #26 `js/petland-v96-games-b.js` | 1,042 | 92,153 | `9128584296` | 미니게임 v96 B: 헬릭스·정리하우스·펫 타일 킹(5종 중 1) — helixStart L22, helixStep L40, tidyStart L218, tidyStep L379, TK L495, TK_TYPES L496, D.tileKingStage L502, tkLayout L587, tkBuild L605, tkChapterOf L683, tileStart L684, tkRaiseToggle L754, tkSync L773, tileTap L838, tkLoseCheck L834, tkResolveTray L875, tileStep L915, tileDraw L958, W.tileState L1036, W.stopV96_tileking L1037 |
| #27 `js/petland-match3-rescue.js` | 128 | 7,941 | `4d701ddeff` | 매치-3 구출(새장) 모드 — D.match3Stage L12, ensureCages L32, m3RescueInit L60, m3RescueClear L72, m3RescueHit L78, m3RescueMove L104, m3RescueWin L112, W.match3State L120, W.match3Hud L126 |
| #28 `js/petland-v96-meta.js` | 545 | 48,546 | `3cfd279e53` | 통합 보상 4기둥·경품 교환소·10연 뽑기·패스·7일 출석·스타터 — V96.openExchange L213, V96.buyExchange L222, gachaRoll96 L254, V96.openGacha L314, V96.gachaPull L336, D.PASS_REWARDS L380, V96.openPass L392, V96.claimPass L405, V96.buyPremiumPass L413, V96.loginInfo L430, V96.openLogin L437, V96.claimLogin L452, V96.openStarter L460, V96.buyStarter L476, V96.open L522 |
| #29 `js/petland-v96-codex.js` | 328 | 29,391 | `c445c81c0a` | 도감(펫·캐릭터·장비·가구) v96 — CXMS_STEPS L16, ensureCodexUi L52, petCard L74, petDetail L98, charsTab L168, gearTab L182, furnTab L191, UI.renderCodex L200, cxSwapFb L255, cxSweep L271 |
| #30 `js/petland-v96-boss.js` | 215 | 13,700 | `018c116db9` | 서바이벌/러시 스테이지 보정, 러시 패턴, 머리 위 HP바, updateArcade 훅 — D.survivalStage L14, D.rushStage L21, rushPattern L30, barFor L95, pushBar L106, tickBars L110, markLeader L169, weaponScale L206 |
| #31 `js/petland-story-ai.js` | 308 | 25,246 | `522c38d806` | 스토리·퀘스트·AI 티키타카·NPC 대사 — SAI L12, SAI.tierOf L22, SAI.quip L23, CHAINS L34, SAI.tikitaka L49, SAI.buff L71, SAI.retort L72, SAI.npcLine L154, QUESTS L189, SAI.quest L198, SAI.progress L218, SAI.renderQuest L230, SAI.openDirector L241, SAI.init L297 |
| #32 `js/petland-v96-characters.js` | 69 | 9,327 | `20105d3939` | 신규 7클래스 GLB 로더 — NEW_CLASSES L10, loadNewHeroes L37, whenReady L53 |
| #33 `js/petland-cinematic.js` | 31 | 1,987 | `5a9d7fe354` | 오프닝 컷신 — opening L4, activeAt L14, create L15 |
| #34 `js/petland-v96-onboarding.js` | 248 | 18,801 | `1dd808f4e6` | FTUE·컷신·스토리 진행 — D.advanceStory L17, D.currentStory L32, D.skipStory L33, D.resumeStory L34, V96.refreshFtue L36, cutStep L133, finishCutscene L187, V96.openCutscene L197 |
| #35 `js/petland-v96-title.js` | 111 | 7,403 | `b2d79f0b33` | 타이틀 말풍선·표정·배치 — BANTER L7, liveBubbles L15, applyFormation L27, W.titleBubble L58, W.titleEmote L63, W.updateTitle L72, V96.api.titleInfo L107 |
| #36 `js/petland-v98-hub.js` | 288 | 69,687 | `e390392c20` | 오락실 목록형 허브(5종 집중 노출)·타이틀 로고 SVG — V98 L16, V98.LOGO_SVG L41, V98.installTitleLogo L43, extraChips L91, V98.rowHtml L101, renderListHub L170, titleLive L254 |
| #37 `js/petland-v100.js` | 146 | 11,596 | `f9baf4496c` | 아이콘 PNG 장식·카페 메뉴 — Q L11, SRC_OF L13, decorateItems L93, CAFE_MENU L129 |
| #38 `js/petland-v101-games.js` | 730 | 56,105 | `b51b3c9117` | 버스잼·테트리스(허브 숨김 — 코드 보존) — BJ L51, D.busjamStage L59, bjGen L98, busjamStart L153, bjCheckWin L205, bjStep L213, D.tetrisStage L394, tetrisStart L430, ttAfterClear L521, ttLose L531, ttStep L551 |
| #39 `js/petland-v101.js` | 661 | 47,992 | `5411e7dd6f` | 30단계 S자 로드맵 지도·결과카드 패치(로드맵 버튼)·아트팩 — Q L17, V101 L19, ensureRoadmap L168, roadmapHtml L188, openRoadmap L338, V101_ARTPACK L392 |
| #40 `js/petland-content.js` | 68 | 4,314 | `79037b24c3` | 콘텐츠 스냅샷·검증 — snapshot L21, stage L36, validate L41 |
| #41 `js/petland-campaign.js` | 45 | 6,630 | `30c1678a11` | 14게임 캠페인 지역·페이지 — regions L5, games L17, info L33, page L42, profile L43 |
| #42 `js/petland-v106-games.js` | 2,060 | 162,058 | `cd80a59c8a` | 3D 아쿠아 먹방(독립 슬롯 aqua): 먹이/경쟁자/강적/알까기/결과 — AQ_ZOOM_MIN L74, AQ_BOOST_CD L75, AQ_FOOD L105, AQ_GOLD L116, AQ_RIVAL_DEF L117, AQ_INTRUDERS L134, AQ_SPECIAL L173, AQ_HATCH_BUFFS L180, AQ_EGG_TIERS L197, aqBaseStats L214, aqNeed L255, aqRivalNeed L256, aqRivalGrow L257, aqFrenzyAt L260, aqHitRadius L267, D.aquaStage L269, AQ L278, aqBoost L603, aqStep L634, aqRanking L988, aqPlayerEat L1001, aqHatchEgg L1068, aqLevelCheck L1118, aqEndRun L1147, aqWin L1169, aqLose L1170, aqDraw L1198, aqDrawHud L1549, aqRoomBuild L1755, aqEggBuild L1802, W.aquaState L1910 |
| #43 `js/petland-v108-aqua3d.js` | 1,282 | 103,886 | `b97b9418dc` | 아쿠아 3D 수족관(Three.js): 물고기/산호/배경/카메라/로딩 — Q L20, CUTE_BASE L21, REEF_BASE L22, S L23, AWW L24, FOCUS_Y L25, BED_Y L27, SURF_Y L28, VIEW_H_BASE L29, GROW_ZOOM_START L30, CAM_PITCH L31, BIOMES L33, FISH_MAP L49, REEF_CREATURES L62, VIS_BOOST L65, CORE_FISH L66, ALL_FISH L68, TIER_ART L73, playerArtFor L74, A3 L77, prepFishTemplate L163, prepReefTemplate L243, reefSpawn L281, buildFishEntity L312, A3Sfx L369, buildScene L532, onCoreLoaded L773, frame L816, start L1177, stop L1197, status L1236 |

#### 미로드(orphan) JS 11종 — `index.html`에 없음, 수정·삭제 금지(참조만)

| 파일 | 줄 | 바이트 | sha1 | 상태 |
|---|---:|---:|---|---|
| `js/admin.js` | 120 | 10,441 | `a1b79733d8` | 구 v6 관리자 (index 미로드) |
| `js/cobaltskills.js` | 3 | 245,900 | `4d4e7e5723` | 구 v8 스킬 데이터 3줄 245KB (index 미로드) |
| `js/game.js` | 12,602 | 1,104,386 | `6242006999` | 구 v8 『보물 쿡!』/몽글 RPG 레거시 12,602줄 — index 미로드, 참조 전용·수정 금지 |
| `js/gicons.js` | 238 | 176,158 | `17bb65d52f` | 구 선 SVG 아이콘 세트 GIcons (index 미로드) |
| `js/icons.js` | 201 | 22,264 | `d44427d7e6` | 구 V7Icons (index 미로드) |
| `js/life.js` | 201 | 20,126 | `fda6f88c58` | 구 V6Life (index 미로드) |
| `js/net.js` | 61 | 3,617 | `73bb587841` | 구 V6Net (index 미로드) |
| `js/seasons.js` | 73 | 4,651 | `7fa5c4e8bd` | 구 V6Seasons (index 미로드) |
| `js/speech.js` | 136 | 7,377 | `b23660e253` | 구 Animalese (index 미로드) |
| `js/story.js` | 134 | 9,685 | `e2e00bc2ba` | 구 V6Story (index 미로드) |
| `js/tticons.js` | 93 | 248,409 | `34e8f5c5ff` | 구 TTIcons — `<svg>` 80개 (index 미로드) |

---

## 4. 캐시버스터/버전 일괄 갱신 위치

### 4-1 `?v=N` → `?v=N+1` 올릴 때 **반드시 함께** 바꾸는 곳 (이것이 전부)

| # | 위치 | 현재 값 | 개수 | 비고 |
|---|---|---|---:|---|
| 1 | `index.html` L10–25, L29–31 (CSS 링크 19개) + L673–715 (JS 스크립트 43개) | `?v=83` | **62** | `index.html`의 `?v=83` 문자열은 총 63개(L34 주석 1개 포함). 일괄 치환하면 주석까지 바뀜 |
| 2 | `js/petland-arcade-ui.js:12` | `const AV = '?v=83'` | 1 | 오락실 UI의 모든 3D 아이콘 URL에 `+ AV` 로 붙음(이 파일 안 `AV` 사용 33곳) |
| 3 | `js/petland-v106-games.js:2010` | `'.webp?v=83'` | 1 | 아쿠아 결과 엠블럼(삼항식 안 리터럴) |
| 4 | `arcade-play.css` L2572·2574·2576·2578·2580·2586·2613 | `?v=83` | 7 | 아쿠아 결과 카드 버튼/칩 아이콘 URL. 같은 파일의 10개 `?v=83` 중 나머지 3개(L2618·2669·2678)는 주석 |

**함께 올려야 할 스테일 상수(현재 `?v=83` 아님 — 아래 옛 쿼리를 그대로 쓰면 구버전 캐시가 남는다)**

| 위치 | 값 | 용도 |
|---|---|---|
| `js/petland-v96-core.js:287` | `V96.MG_BASE = 'assets/minigames/?v=37'` | 미니게임 19종 스프라이트 프리로드 기준. `match3.js:26`·`mole.js:26`이 여기서 쿼리를 잘라 씀 |
| `js/petland-v106-games.js:88` | `const AQ_Q = '?v=37'` | 아쿠아 아트·배경(q L93·q L98) |
| `js/petland-v106-games.js:194` | `'?v=55'` (aqEggIcon 기본값) | 알 아이콘 |
| `js/petland-v106-games.js` L1814·1816·1866 | `?v=55` | 알까기 모달 아이콘·탭 이미지 |
| `js/petland-v101.js:17` | `const Q = '?v=55'` | v101 결과카드 칩/로드맵 아이콘 |
| `js/petland-v108-aqua3d.js:20` | `const Q = '?v=55'` | 3D 수족관 텍스처 |
| `js/petland-v100.js:11` | `const Q = '?v=37'` | v100 아이콘 PNG 장식 |
| `js/petland-arcade-ui.js:1136` | `const V59_TK_TQ = '?v=54'` | 타일킹 HUD 도구 4종 |
| `js/petland-v96-games-a.js` L163·L179 | `'?v=37'` | 붕어빵 리그 이미지/애니 |
| `js/petland-v96-games-b.js` L654–657 | `?v=54` (8회) | 타일킹 도구 4종 src/fb |
| `js/petland-v98-hub.js:133` | `?v=37` | 탐험 지도 랜드마크 6장 |
| `js/petland-dungeon.js:966` | `?v=54` | 던전 상자 코인 픽 |
| `js/petland-v101.js:271` | `?v=63` | 로드맵 아이콘 |
| CSS 스테일: `style-v101-ds.css`(33회 `?v=37`), `style-v98-hub.css`(12회 `?v=37`), `style-v100.css`(3회), `style-v106.css:60`, `style-v63-maps.css:27`(`?v=63`), `arcade-play.css`(20회 — 16×`?v=57`, 2×`?v=59`, 2×`?v=37`, L354·1380·1387·1481–1487·1499·1596–1602·2003·2005·2495·2500) | | |

### 4-2 파일별 `?v=` URL 캐시버스터 통계 (URL 형태 `*.ext?v=NN`만 집계 — 주석의 `(?v=NN)` 제외)

| 파일 | URL 총수 | `?v=83` | 스테일 | 스테일 분포 |
|---|---:|---:|---:|---|
| `index.html` | 62 | 62 | 0 | — |
| `js/petland-dungeon.js` | 1 | 0 | 1 | ?v=54×1 |
| `js/petland-v101.js` | 1 | 0 | 1 | ?v=63×1 |
| `js/petland-v106-games.js` | 3 | 0 | 3 | ?v=55×3 |
| `js/petland-v96-games-b.js` | 8 | 0 | 8 | ?v=54×8 |
| `js/petland-v98-hub.js` | 1 | 0 | 1 | ?v=37×1 |
| `arcade-play.css` | 27 | 7 | 20 | ?v=57×16, ?v=59×2, ?v=37×2 |
| `style-v100.css` | 3 | 0 | 3 | ?v=37×3 |
| `style-v101-ds.css` | 33 | 0 | 33 | ?v=37×33 |
| `style-v106.css` | 1 | 0 | 1 | ?v=37×1 |
| `style-v63-maps.css` | 1 | 0 | 1 | ?v=63×1 |
| `style-v98-hub.css` | 12 | 0 | 12 | ?v=37×12 |
| **합계** | **153** | **69** | **84** | |

### 4-3 갱신 검증 (판 시작·종료 때 그대로 복붙)

```bash
# index.html 에 ?v=83 이 63개(URL 62 + 주석 1)인지
grep -o '?v=83' index.html | wc -l
# 다음 버전 전환 후, 현재 버전 아닌 URL 캐시버스터 잔여 확인(허용 목록 외 0이어야 함)
grep -rnoE "\.[a-z0-9]+\?v=[0-9]+" index.html js/*.js *.css | grep -v '?v=84' | wc -l
```
> 참고: 스테일 `?v`는 지금 **버그가 아니라 "캐시 무효화가 옛 버전처럼 동작"하는 것** — 파일 내용이 바뀌었는데 쿼리가 그대로면(예: 타일킹 도구 이미지를 교체했는데 `?v=54`) 기기에 옛 이미지가 남는다. ?v=84에서 상수 통일(`AV`/`Q`/`AQ_Q`/`MG_BASE`/`V59_TK_TQ`)을 함께 정리하면 좋다(§9 TOP 10 #10).

---

## 5. 무접촉(절대 변경 금지) 영역

| 대상 | 위치 | 값/범위 | 규칙 |
|---|---|---|---|
| **SAVE_KEY** | `js/petland-v96-core.js:15` (최종값) · `js/petland-data.js:7` (v24, 덮임) | `'cube-pet-land-v37-save'` | 변경 금지. 새 버전 리셋은 `D.reset`·`LEGACY_SAVE_KEYS`(v96-core:17)로만 |
| **SAVE_VERSION** | `js/petland-v96-core.js:16` · `js/petland-data.js:8` | `37` | 변경 금지(올리면 구 세이브 로드 실패 — 규칙 13번: 매 업데이트 리셋은 키/버전이 아니라 `reset` 경로로) |
| `D.LEGACY_SAVE_KEYS` | `js/petland-v96-core.js:17` | v34~v19 키 배열 | 변경 금지 |
| `D.ARCADE_STAGES` | `js/petland-data.js:147` | `30` | 스테이지 상한 계약(§7-7에서 다룸 — 상한을 늘리려면 이 값을 함께) |
| `D.ARCADE_MASTER_MAX` | `js/petland-data.js:211` | `20` | 오락실 마스터 레벨 상한 |
| **`/preview/`** | 저장소 루트 `preview/` (1,186파일) | 과거 작업본·Codex 공간 | 코드에서 참조 0곳(앱 코드 grep `preview`는 `cr-preview-status`·`arena-team-preview`·`AI.preview` 등 **다른 의미뿐**). 절대 수정·삭제·diff 대상 아님. 커밋은 바뀐 파일만 Contents API로 올려 preview가 tree diff에 끼지 않게 함 |
| 미로드 JS 11종 | `js/admin.js`·`cobaltskills.js`·`game.js`·`gicons.js`·`icons.js`·`life.js`·`net.js`·`seasons.js`·`speech.js`·`story.js`·`tticons.js` | index.html 미참조 | 삭제·수정 금지(레거시 보존) |
| 허브 숨김 10종 | `petland-v98-hub.js:177` `HIDDEN_HUB_GAMES` | helix·suika·petdoku·mole·bungeo·blockblast·arrow·potionsort·tidy·tetris | 허브 노출만 숨김. 파일·데이터·`arcadeStart` 직접 실행 경로는 보존 |

---

## 6. 잔여 결함·개선 후보 전수 스캔 (exact `파일:줄`)

### 6-1 단색 선 SVG 잔여 (`←`·`×` 제외)

**A. 실행 중 화면에 그려지는 정적 `<svg>` (index.html) — 41개 `<svg>` 중 CSS로 숨긴 13개를 뺀 나머지**

| 줄 | id/class | 아이콘 성격 | CSS 처리 |
|---|---|---|---|
| 36 | `#v109Rotate .r-ico` | 세로 회전 안내 아이콘 | 표시 (`style-v109-clean.css:1402`) |
| 146 | `#chipsToggle` | 정보 칩 접기 쉐브론 | **표시** (v109-clean:252, 1597) — 선 SVG |
| 150 | `#vipChip` | VIP 주문 | **표시** (v109-clean:269, 1605) — 선 SVG |
| 151 | `#eventChip` | 이벤트 | **표시** — 선 SVG |
| 154–156 | `.v9-railbtn` ×3 | 목표/VIP/이벤트 레일 버튼 | **표시** (v109-clean:274) — 선 SVG |
| 163–164 | `#coinChip .vc.coin` / `.vc.snack` | 코인·간식 | **표시** (v109-clean:304–305, 1912) — 선 SVG |
| 189–194 | `#hudMenu .hm-item` ×6 | 월드맵·뽑기·멀티·모험가·HUD편집·초기화 | **표시** (v109-clean:338) — 선 SVG |
| 236, 289, 386 | `.v9-sheet .sheet-band` ×3 | 시트 헤더 아이콘(도감/가방/오락실) | **표시** (v109-clean:59, 781) — 선 SVG |
| 311–316 | `#arenaUI .abtn` ×6 | 결투장 공격·스킬·회피·간식·교체·돌진 | **표시** (v109-clean:716–721) — 선 SVG |
| 335–337 | `#cafeUI .cp-btn` ×3 | 카페 상점·편집·음식 | **표시** (v109-clean:1291) — 선 SVG |
| 140·141·178–183·204–207·480 | chatBtn·codexChip·v9-iconbtn×6·v9-act×4·resEmblem `.ico` | — | 숨김/치환됨: v109-clean:1466(채팅/도감), :1472(hudTR 6버튼 → 3D webp), :1751–1754(액션 → 3D ::before). L480은 아쿠아 카드에서만 숨김(`.res-card.aqua .res-emblem .ico`) |

> L173 `#petRing svg.pr-ring` 은 아이콘이 아니라 HP 링 그래픽 — 제외.

**B. CSS `background-image` 가 `.svg` 선화인 곳 (2계열 4곳 × 2 = 8줄)**
- `js/petland-v92.js:257` `barbarian.skill = 'assets/ui/tt-dusk/icons/battle-axe.svg'`
- `js/petland-v92.js:259` `paladin.skill = 'assets/ui/tt-dusk/icons/round-shield.svg'`
- `js/petland-v92.js:261` `witch.skill = 'assets/ui/tt-dusk/icons/skill-nova-blue.svg'`
- `js/petland-v92.js:265` `cleric.skill = 'assets/ui/tt-dusk/icons/skill-heal.svg'`
- `arcade-play.css:702` (barbarian) · `:706` (paladin) · `:708` (witch) · `:712` (cleric) — `#btnSkill[data-art=…]::before` 가 위 SVG를 그림 → **전투 스킬 버튼 4클래스가 단색 선 SVG** (3D/컬러 아이콘으로 교체 대상, §9 #4)

**C. JS가 동적으로 그리는 선 SVG (상시 표시)**
- `js/petland-arcade-ui.js:573` — 결과 모달 엠블럼: `_svr·_rsh·_m3·_aq` 4종만 3D webp, **나머지 게임(타일킹 포함)은 `UI.icon('trophy'/'spark')` 선 SVG**
- `js/petland-arcade-ui.js:580–588` — 결과 카드 버튼/칩: 4종만 이미지, 나머지는 `UI.icon('coin'|'spark'|'wave'|'star'|'replay'|'next'|'gamepad'|'home')` 선 SVG
- `js/petland-v106-games.js:32` (`UI.ICON.fish`) · `js/petland-v101-games.js:42` (`UI.ICON.bus`) · `js/petland-v96-meta.js:16–28` (13종: fish·block·arrow·flask·helix·house·tile·gift·gem·pass·calendar·egg·scroll) · `js/petland-arcade-ui.js:17–56` (40종) · `js/petland-ui.js:11–27` (17종) — **`UI.ICON` 선 SVG 사전 70종**. 허브(#arcadeHubModal)는 `arcade-play.css:2725` 로 전부 3D ::before 로 치환되지만, 다른 화면(모달 헤더·가방·메뉴·결과 등)은 여전히 `UI.icon()` 경유 선 SVG
- `js/petland-match3.js:37–50` `tileSvg()` (타일 그림자/문양 SVG — 45–50), `js/petland-mole.js:31,40,50,51` `SVG_SKEL/SVG_BOMB/SVG_MALLET/SVG_STAR` (두더지·망치 — 허브 숨김 게임이지만 화면은 선 SVG)
- `js/petland-v92.js:784` `crWeaponIcon` — 캐릭터 선택 무기 `<svg>` (36×36)
- `js/petland-v95.js:453` `fsIcon()` — 전체화면 아이콘 선 SVG
- `js/petland-v106-games.js:1759` — 아쿠아 방 버튼 `UI.ICON.users` 재사용 선 SVG (버튼)
- `js/petland-v101.js:317` `v101-rm-svg`(로드맵 지도 — 선 아이콘이 아닌 일러스트 지도, 제외 가능)
- `js/petland-v98-hub.js:41` `V98.LOGO_SVG` — 타이틀 워드마크(제외)

**D. 미로드 orphan의 `<svg>`** — `js/tticons.js`(80개) · `js/gicons.js:235` · `js/life.js:61` · `js/game.js`(16) · `js/icons.js` — 화면과 무관(무접촉).

**E. CSS의 `svg` 스타일 수** (참고): style-v109-clean 77 · style-v98-hub 26 · arcade-play 23 · style-v92 21 · style-v96 18 · style-v101-ds 16 · style-arcade 12 · style-v95 9 · style.css 11.

### 6-2 `여기어때 잘난체(Jalnan)` 미적용 폰트 잔여 위치

**A. 가장 큰 문제 — 전역 폰트가 Noto Sans KR로 덮여 있다**
- `style-v109-clean.css:16` `--cln-font:'Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif;`
- `style-v109-clean.css:18` `--gds-font:var(--cln-font)!important; --gds-display:var(--cln-font)!important;`
- `style-v109-clean.css:24` `--font-display:var(--cln-font)!important; --font-num:…; --font-body:…;`
- `style-v109-clean.css:28` `html body, html body *:not(svg):not(svg *){ font-family:var(--cln-font)!important; }`
- 결과: `GAME-REFERENCE-STANDARDS.md:143`(HUD·카드·모달·결과창 `getComputedStyle().fontFamily` 가 `Jalnan` 으로 시작)·`:207`("폰트는 전부 잘난체 — canvas 포함") **위반**. v109-clean 이후에 로드되는 `arcade-play.css` 의 Jalnan 규칙 중 **특이도가 더 높은 것만** Jalnan으로 승리(예: `arcade-play.css:1237–1245` 전역 Jalnan 블록은 `html body …` 특이도에 따라 부분 적용).
- Jalnan 원본 `@font-face` 는 `style-v96.css:5` 에만 존재(jsdelivr noonfonts_four JalnanOTF00.woff). `style-v100.css:14` 의 Jalnan 토큰도 v109-clean:24 가 덮음.

**B. `!important` 로 남아 있는 비-Jalnan CSS 규칙 4곳 (v109-clean 전에 로드되지만 클래스 특이도가 더 높음)**
| 위치 | 폰트 | 대상 |
|---|---|---|
| `style-v94.css:9` | `'Luckiest Guy','Jua',sans-serif !important` | `.float3d` (필드·던전 플로팅 데미지 숫자) |
| `style-v95.css:322` | `'Fredoka','Jua','Luckiest Guy',sans-serif !important` | `#arcadeFloatLayer span` (오락실 플로팅) |
| `style-v95.css:341` | `'Jua',sans-serif` (아래 `#petdokuHud … .pd-x` 는 `'Fredoka','Jua'`) | 펫도쿠 HUD 규칙 카드 |
| `style-v96.css:484` | `'Lilita One','Fredoka','Jua',sans-serif !important` | `#arcadeFloatLayer span` (v95를 다시 덮음 — **최종 승자 Lilita One**) |

**C. 캔버스 `ctx.font` 비-Jalnan — 21줄** (전체 캔버스 폰트 지정 100줄 중 Jalnan 79줄)
| 파일 | 줄 | 폰트 |
|---|---|---|
| `js/petland-arcade.js` | 299 | `'bold …px Fredoka, Arial, sans-serif'` (러시 멀티 배지) |
| `js/petland-arcade.js` | 316 | `'bold 28px Arial, sans-serif'` |
| `js/petland-suika.js` | 618, 673, 701 | `Jua, Fredoka` / `"Luckiest Guy", Jua, Fredoka` |
| `js/petland-v96-games-a.js` | 744, 749, 926, 951, 961, 1029, 1052, 1063, 1065, 1133, 1157, 1526, 1530 | `Jua` / `Fredoka, Jua` / `Fredoka` |
| `js/petland-v96-games-b.js` | 488 | `Jua, sans-serif` |
| `js/petland-world.js` | 1142 (`"bold 17px Jua, sans-serif"` PLAY), 2533 (`'bold 9px sans-serif'` 미니맵 N) | Jua / sans-serif |

**D. CSS `font-family`/`font:` 선언 총수** (참고): arcade-play 38 · style-v101-ds 64 · style-v96 84 · style-arcade 61 · style.css 54 · style-v105 55 · style-v98-hub 36 · style-v95 33 · style-v92 26 · style-v93 18 · style-v107 15 · style-v109-clean 7 · style-v108 5 · style-v100 6 · style-gds 4 · style-v54 3 · style-v63-maps 3 · style-v106 1. (대부분 `--font-*`/`--gds-font` 변수 경유 → v109-clean 이 Noto 로 치환)

### 6-3 `border-radius` / 버튼 높이 불일치 · 과밀 간격 의심 구간

| # | 위치 | 값 | 문제 |
|---|---|---|---|
| 1 | `arcade-play.css:284–286` vs `arcade-play.css:2719` | `.v98-mode-row .arc-mode` min-height **40px** (특이도: ID2+클래스2) vs `.arc-mode` height **42px** (ID2+클래스1) | 허브 '플레이 모드' 버튼만 40px, 다른 모드 버튼 42px — 특이도 때문에 v83 통일 규칙(2719)이 패배 |
| 2 | `arcade-play.css:2720` vs `style-v109-clean.css:1971` | `#worldMapModal .wm-pin` 44px·radius **12px** vs `#worldMapPins.v101-wm .wm-pin` 46px·radius **50%** | v83 월드맵 핀 통일(44·12px)이 특이도(ID1+클래스1 < ID1+클래스2)에서 패배 → 실제 46px 원형 유지 |
| 3 | `arcade-play.css:2596` / `1606` / `2599` / `v109-clean.css:1271` | 결과 버튼 min-height 생존 **36px** · 매치3 **42px** · 아쿠아 **44px** · 기본 **44px** (+ `arcade-play.css:1317` plain 42px, `:1379` survival 38px) | 결과 카드 게임별 버튼 높이 36·38·42·44 혼재 |
| 4 | `arcade-play.css:88` vs `:450` vs `:1882` | 타일킹 도구 `.v96-tkbtn` radius **13px**·h 44px / radius **15px**·h 46px / radius **14px**·h 48px | 같은 버튼 3중 정의(반지름 13/14/15) |
| 5 | `arcade-play.css` vs `v109-clean` `.v98-play` | v109-clean:870 `height:38px; border-radius:999px` vs arcade-play:2705–2707 `40px; 12px` | 같은 특이도 → 뒤 로드인 arcade-play 승(최종 40px·12px). v109-clean 쪽 값이 죽은 규칙으로 남음 |
| 6 | `arcade-play.css` `.v98-more` | v109-clean:876 38px vs arcade-play:2710 40px·12px (`:247` 42px) | 3중 정의 |
| 7 | `arcade-play.css` `.v9-btn` | `style-v105.css:236–237` 10px/12px · `v109-clean.css:73` 14px · `v101-ds.css:254` 42px · `v109-clean.css:1271` 44px · `v109-clean:83–85` .small 34px | 레이어 누적(현재 최종은 v109-clean·arcade-play) |
| 8 | `style-arcade.css:194–202` vs `v98-hub.css:160–161` vs `v101-ds.css:219` vs `v105.css:262–264` vs `v109-clean.css:904` vs `arcade-play.css:2713–2716` | `.arc-stage` 10px→12px→14px 혼재, 최종 arcade-play 12px·48px | 값 6중 정의(누적 땜질 흔적) |
| 9 | 과밀 간격 (`gap ≤ 6px`) | arcade-play: 4px×26, 5px×24, 6px×24, 3px×20, 2px×12, 1px×3 · v109-clean: 6px×24, 5px×20, 4px×9, 3px×5, 2px×3, 1px×3 | v83 규칙은 `10px` 통일(arcade-play:2703·2712·2717·2722)인데 다른 규칙에 1~5px 다수 잔존 → 실화면 겹침·과밀 의심 구간 |
| 10 | `border-radius` 분포 | arcade-play 179개: 999px 84 · 50% 18 · 14px 15 · 12px 11 · 18px 9 · 16px 7 · 20px 5 · 26px 5 · 13px 4 · 99px 3 · 15px 2 · 28px 1 · 24px 4. v109-clean 312개: 999px 71 · 14px 42 · 18px 30 · 5px 29 · 16px 28 · 50% 22 · 28px 28 28 0 0 ×19 · 28px 17 · 12px 15 · 4px 9 · 0 8 · 20px 6 · 99px 4 | 14/16/18px·12/13/15px·24/26/28px 가 섞여 있음 — "radius 12·14·18" 3단 규칙으로 정리 후보 |

### 6-4 v96 나머지 5클래스 (`닌자·마녀·뱀파이어·드루이드·사제`) `armorOn=false` 상태 처리 여부

**결론: 미처리(= 갑옷 벗기기 무효). 5클래스는 `armorOn=false` 해도 아무 변화 없음.**

| 근거 | 위치 | 내용 |
|---|---|---|
| 캐주얼 처리 표 | `js/petland-hero.js:718–721` | `const _V83_CASUAL = { paladin: {hide:/^Paladin_/, helm:/^Paladin_Helmet/, …}, blackknight: {hide:/^BlackKnight_/, helm:/^BlackKnight_Head/, …} }` — **paladin·blackknight 2개만** |
| 적용 조건 | `js/petland-hero.js:1040` | `if (gear.armorOn === false && _V83_CASUAL[cls]) { … _v83ApplyMysteryCasual(cls, model, opt) }` → ninja·witch·vampire·druid·cleric 는 `_V83_CASUAL[cls]` undefined → **분기 자체를 안 탐** |
| 적용 함수 | `js/petland-hero.js:752–758` | `_v83ApplyMysteryCasual` 첫 줄 `const spec = _V83_CASUAL[cls]; if (!spec …) return null;` |
| 스타터 3클래스 전용 표 | `js/petland-hero.js:160–162` | `D.STARTER_ARMOR_OFF_CELLS` / `STARTER_ARMOR_OFF_HIDE` 는 knight·ranger·mage 만 (nativeRigHero 경로 L463–470에서만 사용) |
| 토글 진입점 | `js/petland-v95.js:206` `W.setArmorOn(on)` · `:205` `W.unequipAll()` | `h.armorOn=false` 저장 → `makeClassHero`(hero.js:860) 경유 → 위 1040 조건에서 5클래스 누락 |
| 신규 7클래스 목록 | `js/petland-hero.js:54` `V96_NEW_CLASSES = { paladin, ninja, witch, blackknight, vampire, druid, cleric }` | 7 - 2(paladin·blackknight) = **5클래스** |
| 보유 GLB | `assets/heroes/{ninja,witch,vampire,druid,cleric}.glb` | 메시 이름 접두어 조사 후 `_V83_CASUAL`에 5항목 추가 + 투구 = 머리 메시인지 확인 (`_v83BakeKnightHead` L723 재사용 여부) 필요 |

### 6-5 (참고) 12px 미만 글자 — "절대 금지" 규칙 대비 잔여

`arcade-play.css`: 66개 (`8`×2, `9.5`×4, `10`×10, `10.5`×14, `11`×17, `11.5`×19) — 예: L84·254·475·483–484·607·623·626–627·638·652·677·695·748·806·843·864·887–888·897–911·919·963·998·1047…
`style-v109-clean.css`: 84개 (`8`×2, `8.5`×1, `9`×9, `9.5`×5, `10`×12, `10.5`×14, `11`×24, `11.5`×17) — 예: L172·234·257·266·285·288–290·300·311·325·375–378·423·434–435·439·444·454·462·465·472·492·502·517·522·535·540–541…
(기준표 §15-5 "12px 미만 글자 0"과 충돌 — 정리 후보)

---

## 7. 미니게임 5종 핵심 지도

### 7-0 공통 구조 (허브 → 진입 → 결과 → 보상 → 다음 단계)

```
허브 카드(V98.rowHtml petland-v98-hub.js:101) 
  → [data-arc-start] 클릭 → AUI.bind(arcade-ui.js:1034) 위임 클릭
  → (survival 이면 AUI.openSurvivalPrep arcade-ui.js:185 → data-sv-pick)
  → AUI.startFromHub(arcade-ui.js:221) → D.app.enterArcade(gameId, stage, opts)(petland.js:179)
  → setMode('arcade') → W.arcadeStart = startGame(petland-arcade.js:48) 
       stage = clamp(round(stage||1),1,30)  ← 1차 상한 (L52)
       → startRush L456 / startSurvival L1601 / W.startMatch3 L351 / tileking→
         W.arcadeStart 래퍼(petland-v96-meta.js:33-39) → W['startV96_tileking'](stage 1~30 clamp L36)
       → aqua: W.startV96_aqua(v106-games.js:1171) → aqStart(v106:437 clamp 1~30)
  → 종료: 게임별 finish → D.arcadeResult(gameId, res)(data.js:887; v96-meta.js:65 래퍼가 4기둥 보상)
  → W.onArcadeEnd(gameId, res)(petland.js:208 → v96-meta 보상 → story-ai.js:271 → onboarding.js:65)
  → AUI.showResult(res, gameId)(arcade-ui.js:551; v96-meta.js:130 → v101.js:141 → v106:1998 래퍼)
       advance = win && res.stage < 30       ← 2차 상한 (arcade-ui.js:570)
       [data-res-next] → enterArcade(gid, Math.min(30, res.stage + 1)) ← 3차 상한 (arcade-ui.js:662)
```

| 공통 요소 | 위치 |
|---|---|
| 결과 데이터 기록·보상 1차 | `js/petland-data.js:887–960` `D.arcadeResult` — L890 `stage = clamp(res.stage|1, 1, 30)`; L901–902 `ag.best`, `ag.stars[stage]`; L934 survival 추가 보상 |
| 통합 보상 2차(4기둥: 모험가 EXP·진화 사탕·오락실 티켓·카페 조각, 희귀/신화 드랍, 패스 XP) | `js/petland-v96-meta.js:64–124` (WIN 시 L75–85, 드랍 L99–121) |
| 결과 모달 마크업 | `js/petland-arcade-ui.js:551–599` `AUI.showResult` (advance L570; 버튼 L589–592) |
| 결과 버튼 바인딩 | `js/petland-arcade-ui.js:657–667` `AUI.bindResult` (again L661, next L662, hub L663, home L664) |
| 30단계 S자 로드맵 지도 | `js/petland-v101.js:168–390` (`roadmapHtml` L188, `nextStage` L200, `openRoadmap` L338) — 결과 카드 로드맵 버튼 주입은 `:141–164` |
| 로드맵 CSS | `style-v63-maps.css`(100줄) · `style-v101-ds.css:786–808` |
| 결과 카드 `다음 단계` 상한 로직 | `arcade-ui.js:570` (`const advance = win && res.stage < 30;`) · `:590`(버튼 렌더) · `:662`(클릭 시 `Math.min(30, res.stage + 1)`) |
| 허브 스테이지 잠금 | `petland-arcade-ui.js:102` `unlockedMax = Math.min(30, 1 + max(클리어 스테이지))`, `:104` 그리드 30칸, `:111` 도전 버튼 `Math.min(30, best||1)` / `petland-v98-hub.js:106–108`(허브 5종 목록, `best=clamp(ag.best,0,30)`, `unlockedMax=Math.min(30, …)`, 30칸) / `petland-v101.js:198–200` |
| 스테이지 수 계약 | `petland-data.js:147` `D.ARCADE_STAGES = 30` |

### 7-1 펫 서바이벌 (`petland-arcade.js` + `petland-v96-boss.js`)

| 종류 | 이름 — 줄 |
|---|---|
| 업그레이드/무기/패시브/스타터/역할 | `SV_UPGRADES` L10 · `SV_WEAPONS` L1479 · `SV_PASSIVES` L1495 · `SV_STARTERS` L1502 · `SV_ROLES` L1512 |
| 스테이지/챕터/바이옴 | `D.survivalStage` data.js:229–235 → **override v96-boss.js:14–20**(hpMul·spawnMul·spdMul 재조정) · `SV_THEMES` L1854 · `SV_CHAPTERS` L1894(5판 단위 6챕터) · `svChapterFor` L1929 · `SV_SAKU_BOOST` L1905 · `SV_BIOME_PAL` L2198 |
| 시작/모드 | `startSurvival` L1601 (L1609 `S.mode`/`S.limit`: quick 180 · regular 600 · infinite 99999; L1612 `S.player` hp 130 · speed 5.2 · lvl 1) · `svXpNeed` L1555 |
| 성장/전투 핵심 | `svSpawnEnemy` L2941 · `svPickRole` L2926 · `svDamageEnemy` L2984 · `svEstimateDps` L3044 · `svDraftCards` L3123 · `svApplyCard` L3138 · `svChestSpin` L3168 · `arcadeSurvivalContinue` L3196 · `finishSurvival` L3203 · `svDamagePlayer` L3214 · `svBreak` L3228 · `svPullGem` L3243 · `svAdaptQuality` L3253 |
| 메인 루프 | `updateSurvival` L3323 (시간 컷: L3351 `_offerAt` → quick 은 2:30에 `S.paused='offer'`, regular 은 L3354 `finishSurvival(true)`) · `updateSurvivalCamera` L3853 · `updateSurvivalInstances` L3870 |
| 3D 성검/오라/맵 생성 | `SV_SWORD_MODEL_LEN` L1719 · `SV_HOLY_LEN`~`SV_BODY_H` L1754–1758 · `svBuildColGrid` L1772 · `svNearCols` L1777 · `svCollide` L1784 · `buildSurvivalScene` L2659 · `svBuildEnemyPool` L2884 |
| 보스 HP바/패턴 | v96-boss.js `tickBars` L110 · `barFor` L95 · `markLeader` L169 |
| 결과 | `finishSurvival(win)` L3203–3213 (`D.arcadeResult('survival', {win, stage:S.stage, …})` L3207) — 여기서 결과는 `res.stage` 그대로 |

### 7-2 3D 아쿠아 먹방 (`petland-v106-games.js` + `petland-v108-aqua3d.js`)

| 종류 | 이름 — 줄 |
|---|---|
| 밸런스/데이터 | `AQ_ZOOM_MIN` L74 · `AQ_BOOST_CD` L75 · `AQ_TANK_TOP_W` L77 · `AQ_VIEW_MAX_HLOG` L78 · `AQ_CM_K` L83 · `AQ_CYCLE` L87 · `AQ_FOOD` L105–115 · `AQ_GOLD` L116 · `AQ_RIVAL_DEF` L117–133 · `AQ_INTRUDERS` L134–143 · `AQ_SPECIAL` L173 · `AQ_HATCH_BUFFS` L180 · `AQ_RARE_SKINS` L186 · `AQ_EGG_TIERS` L197 · `AQ_STAT_KEYS` L205 · `AQ_TIER_ART` L246 |
| 스테이지 | `D.aquaStage` L269–275 (goalLv = min(14, 5+⌊(n-1)/3⌋), dur 90(무한), rivalSpd) · `aqBiomeIdx` L86 (5스테이지 단위 6바이옴) |
| 성장/힘 공식 | `aqBaseStats` L214 · `aqApplyEggStats` L218 · `aqNeed` L255 · `aqRivalNeed` L256 · `aqRivalGrow` L257 · `aqFrenzyAt` L260 · `AQ_HIT_K` L266 · `aqHitRadius` L267 · `aqEffOf` L319 · `aqPlayerEff` L342 · `aqRivalCap` L345 |
| 스폰 | `aqPickType` L351 · `aqSpawnFood` L364 · `aqSpawnSpecial` L394 · `aqSpawnSchoolFromEdge` L402 · `aqSpawnRival` L407 · `aqSpawnIntruder` L423 |
| 시작/루프 | `aqStart` L436 (L437 clamp 1~30) · `aqEnsureBind` L524 · `aqBoost` L603 · `aqStep` L634 · `aqPlayerEat` L1001 · `aqHatchEgg` L1068 · `aqLevelCheck` L1118 (목표 달성 L1132 `goalReached=true`) |
| 종료/결과 | `aqEndRun` L1147–1168 (outcome: eaten / clear / settle — L1151–1154; stars L1157–1158; `V96.end('aqua', …)` L1167) · `aqWin` L1169 · `aqLose` L1170 · 종료 트리거: 삼켜짐 L946 → `aqLose`, 「정산하고 나가기」 `:455` → `aqEndRun(g,true,'exit')` |
| 렌더 | `aqDraw` L1198 · `aqDrawLabels` L1354 · `aqDrawHud` L1549 · `aqRoomBuild` L1755 · `aqEggBuild` L1802 · `aqEggDoHatch` L1870 · `W.aquaState` L1910 |
| 결과 카드 전용 패치 | `petland-v106-games.js:1998–2034` (L2019 `oc !== 'clear'`면 `[data-res-next]`·로드맵 버튼 제거) |
| 3D 수족관 | `petland-v108-aqua3d.js`: `AWW` L24 · `FOCUS_Y` L25 · `BED_Y` L27 · `SURF_Y` L28 · `VIEW_H_BASE` L29 · `GROW_ZOOM_START` L30 · `BIOMES` L33 · `FISH_MAP` L49 · `REEF_CREATURES` L62 · `VIS_BOOST` L65 · `CORE_FISH` L66 · `ALL_FISH` L68 · `TIER_ART` L73 · `prepFishTemplate` L163 · `prepReefTemplate` L243 · `reefSpawn` L281 · `buildFishEntity` L312 · `A3Sfx` L369 · `startLoad` L383 · `buildScene` L532 · `frame` L816 · `start` L1177 · `stop` L1197 |

### 7-3 펫 러시 (`petland-arcade.js` + `petland-v96-boss.js`)

| 종류 | 이름 — 줄 |
|---|---|
| 밸런스/데이터 | `RUSH_SPAWN_Z` L96 · `RUSH_WEAPONS` L98–104 · `RUSH_WKEYS` L105 · `RUSH_BIOMES` L108–115 · `rushBiomeFor` L116 · `RUSH_BVIS` L249 · `RUSH_BULLET_KINDS` L250 · `RUSH_BULLET_COLS` L926 · `rushWeaponProp` L153 · `rushApplyWeaponLook` L219 · `rushSquadDps` L229 |
| 스테이지 | `D.rushStage` data.js:214–221 → **override v96-boss.js:21–29** (enemyHp·enemyRate·speed; speed += (n-8)*0.6% L27) |
| 게이트/장애물 | `rushGateDraw` L251 · `rushBuildPlan` L329 · `spawnGateRow` L346 · `spawnHazardRow` L428 · `rushMakeBarrier` L399 · `rushMakeBarrel` L413 · `spawnHazardRow` L428 · `rushSpawnDue` L449 |
| 시작/루프 | `startRush` L456 (`cfg.boss=true; cfg.bossHp=…` L459–460) · `buildRushScene` L493 · `rushApplyBiome` L732 · `updateRushInstances` L765 · `rushBuildEnemyPool` L848 · `rushSpawnEnemy` L896 · `rushHitEnemy` L927 · `rushKillEnemy` L945 · `rushHitBoss` L964 · `rushHurtPlayer` L972 · `breakBarrier` L988 · `explodeBarrel` L994 · `updateRush` L1006 |
| 보스/결과 | `killRushBoss` L1367 · `finishRush` L1378–1387 — 종료 조건: `updateRush` L1364–1365 `traveled>=cfg.length && (!cfg.boss||bossDead)` → `finishRush(true)`; 분대 0 L985·L1082 → `finishRush(false)` |
| 보스 패턴/HP바 | v96-boss.js `rushPattern` L30–88 · `tickBars` L110 (rush-hp) |

### 7-4 매치-3 (`petland-match3.js` + `petland-match3-rescue.js`)

| 종류 | 이름 — 줄 |
|---|---|
| 보드/규칙 | `N` L12(8×8) · `M3` L13 · `TART` L16 · `M3_TYPES` data.js:237–244 · `D.match3Stage` data.js:245–261 → **override match3.js:341–350**(moves = 36−⌊n/6⌋; 목표 2~3종) → **다시 override match3-rescue.js:12–18** |
| 타일 | `M3Q` L26 · `tileImg` L27 · `tileSvg` L37–50 · `spBadge` L52 · `findRuns` L67 · `findComplexes` L73 · `findSquares` L87 · `findAnyMove` L102 |
| 연출 | `renderBoard` L122 · `updateHud` L150 · `floatAt` L183 · `fxBurst` L198 · `fxBeam` L209 · `fxShock` L219 · `fxSpark` L226 · `fxGhost` L237 · `fxZap` L243 · `fxQuake` L261 · `fxPropArc` L275 · `FEVER_DUR` L303 · `feverCharge` L305 · `startFever` L315 · `fxBanner` L333 |
| 시작/루프 | `goalsDone` L335 · `goalsRemain` L336 · `W.startMatch3` L351 · `W.stopMatch3` L382 · `goalNeededTypes` L385 · `pickPropTarget` L387 · `expandSpecials` L401 · `resolveCascades` L428 · `trySwap` L581 · `shuffleBoard` L699 · `sugarCrush` L713 |
| 결과 | `match3Win` L736–756 (`D.arcadeResult('match3',{win:true, stage:M3.stage…})` L751) · `match3Lose` L757–769 (L763) |
| 입력/힌트 | `onTap` L771 · `W.match3FindMove` L782 · `clearAutoHint` L785 · `showAutoHint` L788 · `W.updateMatch3` L800 · `W.match3State` L818 · `bind` L837 |
| 구출(새장) 모드 | `petland-match3-rescue.js`: `ensureCages` L32 · `m3RescueInit` L60 · `m3RescueClear` L72 · `m3RescueHit` L78 · `m3RescueMove` L104 · `m3RescueWin` L112 · `match3State` L120 |

### 7-5 펫 타일 킹 (`petland-v96-games-b.js`)

| 종류 | 이름 — 줄 |
|---|---|
| 밸런스/데이터 | `TK` L495 · `TK_TYPES` L496–500(8종) · **`D.tileKingStage` L502–508** (types 5/7/9/12, groups 14~22 → tiles=groups*3, time 70+max(0,20−n), layers 3/4, blind n≥5, seq) · `TK_K`~`TK_CV_TOP` L516–528 · `TK_FLY_DUR` L522 · `TK_RAISE_MAX` L733 · `TK_TOOL_STYLE` L736 |
| 레이아웃 | `tkTileSize` L509 · `tkCanvasH` L529 · `tkMeasure` L534 · `tkXf` L546 · `tkTrayCy` L578 · `tkRelayout` L580 · `tkLayout` L587 · `tkOverlap` L592 · `tkRecompute` L593 · `tkTrayRects` L731 · `tkRaiseRects` L734 |
| 빌드/시작 | `tkBuild` L605 · `TK_TOOL_ART` L653 · `tkToolIconHtml` L659 · `tkGuardToolIcons` L664 · `TK_CHAPTER_NAMES` L682 · `tkChapterOf` L683 · `tileStart` L684–730 |
| 도구/진행 | `tkToolJuice` L742 · `tkRaiseToggle` L754 · `tkSync` L773 · `tkItem` L803 · `tkLoseCheck` L834 · `tileTap` L838 · `tkFlyLand` L870 · `tkResolveTray` L875 (3매치 L876–906; **클리어 판정 L907–910** `left===0` → `V96.end('tileking',{win:true, stage:G.stage…})` L908) · `tileStep` L915 (타임아웃 패배 L917) · `tkFace` L943 · `tileDraw` L958 · `W.tileState` L1036 · `W.stopV96_tileking` L1037 |

### 7-6 허브 숨김 10종 (코드 보존, 허브 목록에서만 제외)

| 게임 | 파일·핵심 줄 | 스테이지 함수 |
|---|---|---|
| 붕어빵 `bungeo` | `petland-v96-games-a.js` `bungeoStart` L271 · `bungeoStep` L510 | `D.bungeoStage` L214 |
| 블럭블라스트 `blockblast` | `blockStart` L1231 · `blockStep` L1347 · `blockDraw` L1358 | `D.blockStage` L1224 |
| 애로우 `arrow` | `arrowStart` L1451 · `arrowStep` L1486 | `D.arrowStage` L1422 |
| 포션소트 `potionsort` | `potionStart` L1563 · `potionStep` L1631 | `D.potionStage` L1543 |
| 헬릭스 `helix` | `helixStart` L22 · `helixStep` L40 · `helixDraw` L90 | `D.helixStage` L17 |
| 정리하우스 `tidy` | `tidyStart` L218 · `tidyStep` L379 · `tidyDraw` L421 | `D.tidyStage` L211 |
| 펫도쿠 `petdoku` | `petland-arcade.js` `startPetdoku` L1390 · `updatePetdoku` L1476 | `D.petdokuStage` data.js:223 (`D.petdokuPuzzle` L308) |
| 수박게임 `suika` | `petland-suika.js` `W.startSuika` L131 · `finish` 결과 L382/L397 | `D.suikaStage` data.js:263 (`MAX_TIER` suika:40) |
| 두더지 팡 `mole` | `petland-mole.js` `W.startMole` L154 · `finish` L247 · `W.updateMole` L309 | `D.moleStage` data.js:269 |
| 테트리스 `tetris` | `petland-v101-games.js` `tetrisStart` L430 · `ttStep` L551 · `ttLose` L531 | `D.tetrisStage` L394 |

### 7-7 [추가 스캔 `#54497`] 미니게임 5종 클리어 후 `다음 단계` **상한/막힘 위치** (exact `파일:줄`)

**공통: "다음 단계"는 3겹으로 30에서 막힌다. 30단계 클리어 시 `advance=false` → 버튼 자체가 안 뜬다(끝).**

| # | 위치 | 코드 | 효과 |
|---|---|---|---|
| 1 | **`js/petland-arcade-ui.js:570`** | `const advance = win && res.stage < 30;` | **30단계에서 "다음 단계" 버튼 미생성** (버튼 렌더 조건 L590) |
| 2 | **`js/petland-arcade-ui.js:662`** | `D.app.enterArcade(gid, Math.min(30, res.stage + 1), …)` | 클릭해도 30으로 clamp |
| 3 | `js/petland-data.js:890` | `const stage = D.clamp(res.stage || 1, 1, 30);` | 보상·`ag.best`·별 기록을 30으로 clamp (L901) |
| 4 | `js/petland-arcade.js:52` | `stage = clamp(Math.round(stage || 1), 1, 30);` (startGame) | 진입 stage clamp |
| 5 | `js/petland-v96-meta.js:36` | `W['startV96_' + gameId](clamp(Math.round(stage||1),1,30), …)` | 타일킹 진입 clamp |
| 6 | `js/petland-v106-games.js:437` | `stage = clamp(Math.round(stage||1),1,30)` (aqStart) · `:86` `aqBiomeIdx` 도 1~30 clamp | 아쿠아 진입 clamp |
| 7 | `js/petland-data.js:147` | `D.ARCADE_STAGES = 30` | 전 게임 스테이지 계약값 |
| 8 | 허브 잠금 상한 | `js/petland-arcade-ui.js:102`·`104`(30칸)·`111` / `js/petland-v98-hub.js:106`(`clamp(ag.best,0,30)`)·`107`(`unlockedMax=Math.min(30,…)`)·`108` / `js/petland-v101.js:199–200`(`best>=30 ? 30 : min(unlockedMax, best+1)`) | 30 이후 스테이지 선택 불가 |
| 9 | 스테이지별 파라미터 clamp | `data.js:214–221` rushStage(`clamp(…,1,30)`) · `data.js:229–235` survivalStage · `data.js:245–261` match3Stage · `data.js:263–268` suikaStage · `data.js:269–283` moleStage · `data.js:223–228` petdokuStage · `v96-boss.js:15` survivalStage override(`clamp(…,1,30)` L15) · `:22` rushStage override · `match3.js:342` match3Stage override(내부 n을 baseStage의 clamp 30에 의존) · `match3-rescue.js:13` · `v96-games-b.js:503` tileKingStage(`clamp(…,1,30)`) · `v106-games.js:270` aquaStage(`clamp(…,1,30)`) · `v96-games-a.js` stage fns · `v101-games.js:59,394` | **30을 넘기면 30 값으로 고정** — 상한 확장 시 전부 함께 고쳐야 함 |
| 10 | 게임별 결과 `stage` | 서바이벌 `arcade.js:3207` `stage:S.stage` · 러시 `arcade.js:1382` `stage` · 매치3 `match3.js:751`/`763` `stage:M3.stage` · 타일킹 `v96-games-b.js:835`(패배)·`908`(승리) `stage:G.stage` · 아쿠아 `v106-games.js:1167` `stage:G.stage` | 그대로 `res.stage`로 반환 |
| 11 | **아쿠아만 추가 차단** | `js/petland-v106-games.js:2019` — `if (oc !== 'clear') el.querySelectorAll('[data-res-next],[data-v101-res-roadmap]').forEach(b=>b.remove())`; outcome 판정 `:1151–1154` (`eaten`/`goalMet→'clear'`/`'settle'`) | 목표 미달 정산·삼켜짐 카드에서 다음 단계 제거(의도). **`clear` 는 `win=true && stage<30` 이어야 다음 단계 표시** |
| 12 | 서바이벌 승리 조건 | `arcade.js:3351–3354`: quick 은 `limit-30`(2:30)에 `S.paused='offer'` → `arcadeSurvivalContinue` L3196 (`settle` → `finishSurvival(true)` L3198 / `regular` → L3354 `finishSurvival(true)`), infinite 는 사망까지 무한 | 3분 빠른 판은 '정산'해야 win=true — 정산 후에도 위 1~3번에서 30 상한 |
| 13 | 타일킹 승리 조건 | `v96-games-b.js:907–910` `left===0` → `V96.end('tileking',{win:true…})`; 패배 `:835`(트레이 7칸)·`:913`·`:917`(시간 0) | 승리 시 stage 그대로 → 위 1~3번 상한 |
| 14 | 매치3/러시 승리 조건 | `match3.js:736`(goalsDone → match3Win L751) · `arcade.js:1364–1365`(러시 length+보스 격파 → finishRush(true)) | 동일 |

**→ ?v=84 "계속 이어서" 구현 시 손대는 최소 세트**: `arcade-ui.js:570,662` · `data.js:147,890` · `arcade.js:52` · `v96-meta.js:36` · `v106-games.js:437` · 스테이지 함수들의 `1,30` clamp 6곳(`data.js:214,229,245,263,269,223` + `v96-boss.js:15,22` + `match3.js:341` + `v96-games-b.js:503` + `v106-games.js:270`) + 허브 30칸/잠금(`arcade-ui.js:102–111`, `v98-hub.js:106–108`, `v101.js:199–200`). 30 이후는 스케일 함수가 `Math.round(n)` 그대로 계산하도록 상한만 풀고, 허브 그리드는 30칸을 유지하되 30 클리어 후엔 "무한/다음 챕터"로 이어가게.

---

## 8. 본게임 핵심 지도

### 8-1 [추가 스캔 `#54497`] 던전 보스 격파 후 **진행 불가(소프트락)** — 원인 `파일:줄`

**증상**: 던전 수호자 격파 → 보상 카드("전설의 문이 열렸다!") → 「계속 탐험」 눌러도 이동·공격·스킬·회피가 전부 죽어 조작 불가. 새 층/포털/재입장 루프 없음.

| 단계 | 위치 | 코드/내용 |
|---|---|---|
| 보스 HP 0 → 상태 전환 | **`js/petland-dungeon.js:555`** | `B.alive=false; B.state='dead'; B.t=0; G.state='clear';` ← **`state='clear'`로 바뀌는 유일한 곳** |
| 보상 계산(cleared++) | `js/petland-dungeon.js:556` → `js/petland-data.js:997–1005` `D.dungeonBossReward()` | `d.cleared=(d.cleared||0)+1; d.bossDefeated=true; d.rareUnlocked=true;` 첫 격파 400코인·황금진화2·간식3·rare펫, 반복 120코인·1·1. **층수/난이도 스케일 없음(`cleared`는 카운터로만 씀)** |
| 클리어 카드 | `js/petland-dungeon.js:561` → `js/petland.js:240–252` `W.onDungeonClear` | 버튼 2개: `#dgClearStay`「계속 탐험」 L248 · `#dgClearExit`「광장으로」 L248 |
| **「계속 탐험」 핸들러** | **`js/petland.js:250`** | `st.addEventListener('click', () => { cl.classList.remove('on'); });` — **오버레이만 닫고 `G.state='clear'`를 되돌리지 않음** ← 버그의 직접 원인 |
| 이동 가드 | `js/petland-dungeon.js:930` | `if (G2.state === 'play') { … canWalk 이동 … }` → clear면 **이동 정지** |
| 자동 공격 가드 | `js/petland-dungeon.js:1056` | `if (G2.state === 'play') { … W.dungeonForceAttack(); }` |
| 공격/스킬/회피 가드 | `js/petland-dungeon.js:626` (`dungeonForceAttack` → `if (… state !== 'play') return {ok:false}`) · `:654` (`dungeonForceSkill`) · `:679` (`dungeonDodge`) | clear면 전부 `{ok:false}` |
| 보스 부활/재등장 없음 | `js/petland-dungeon.js:471` `makeBoss()` (enterDungeon L503–528에서만 재생성), `:1120–1122` `B.state==='dead'` 소멸 연출만 | clear 후 `spawnMobsForRun`·`makeBoss` 재호출 없음 |
| 「광장으로」 핸들러 | `js/petland.js:251` → `exitDungeon()` `petland.js:226–238` → `W.exitDungeon()` `petland-dungeon.js:530–533` | `exitDungeon` 은 `'play' || 'clear'` 를 받아 `state='idle'` (grep로 확인: **'clear'를 처리하는 곳은 여기 L531 vs L503 enterDungeon 뿐**) |
| 재입장 | `petland.js:211–224` `enterDungeon()` → `W.enterDungeon()` `petland-dungeon.js:503–528` | `G.state='play'`로 리셋·몹/보스 재생성. **같은 맵·같은 HP(고정 180)·스케일 없음** (cleared 무시). 필드 컨텍스트 L113 `ctx.type==='dungeon'` → enterDungeon |
| 던전 나가기 버튼 | `js/petland.js:522` `#dungeonExit` → exitDungeon() | clear 중에도 동작 |
| **다음 층·포털·루프 코드 존재 여부** | grep `portal|nextFloor|다음 층|floor` 결과: `teleRing`(보스 텔레그래프 링 L347·881)과 바닥 텍스처뿐 — **다음 층/포털/반복 루프 구현 0** | `floorTex` L91 등 |

**→ ?v=84 수정 최소안**
1. `petland.js:250` 에서 오버레이를 닫을 때 `const g=W.dungeon; if(g && g.state==='clear') g.state='play';` (계속 탐험 = 다시 조작 가능) — 단 보스는 dead 상태라 `makeBoss` 없음; 몹도 다 잡았으면 탐험만 가능.
2. 반복 진행을 원하면 `petland.js:250` 또는 `onDungeonClear` 의 계속 탐험 핸들러에서 `W.enterDungeon()` 재호출 + `cleared` 배율(예: `hp = 180*(1+cleared*0.25)`, `dgMobHpFor` L398·`dgBossHpFor` L399에 `D.game.dungeon.cleared` 곱) 로 **다음 층** 구현, 보상은 `D.dungeonBossReward` (data.js:997)의 `first` 분기로 이미 반복 보상 처리.
3. 또는 `petland-dungeon.js:555` 근처에서 `G.state='clear'` 대신 클리어 카드 표시용 플래그(`G.clearCard=true`)로 분리하고 이동 가드(:930)는 그대로 두면 「계속 탐험」과 충돌 없음.

### 8-2 광장·필드 (`petland-world.js`, `petland-wild-v93.js`, `petland.js`)

| 시스템 | 위치 |
|---|---|
| 필드 씬/업데이트 | `W.buildFieldScene` world.js:748 · `W.updateField` :1822 · `W.fieldBasis` :1819 · 카메라 `W.setCam` :1803 / `W.orbitCam` :1804 / `W.zoomCam` :1805 / `W.resetCam` :1806 |
| 충돌/통행 | `W.canWalk` :2240 · `W.pushOutSolid` :2262 · `W.hitRock` :2402 · `W.updateRocks` :2427 · 나무 가림 페이드 `_updateFieldOcclusion` :2197 (`_mkInstFade` :2172) |
| 상호작용/컨텍스트 | `W.findContext` :2459 · `W.boothEnter` :2285 · `W.updateBoothBadges` :2297 · `W.startCapture` :2448 · `W.updateEnemyHpBars` :2362 · `W.drawMinimap` :2480 · `W.guideTargets` :1662(천사 길잡이) · `W.fairySay` :1702 |
| 야생 펫/몬스터 | `petland-wild-v93.js`: `WILD` L10 · `CAMP_DEFS` L11 · `REGION_ROSTER` L24 · `buildEcosystem` L203 · `spawnMob` L239 · `updateWild` L286 · `hurtHero` L393 · `hitMob` L415 · `killMob` L428 · `openChest` L457 · `freeCage` L466 · `strike` L480 · `W.resolveStarterImpact` L515 · `W.initWildV93` L545 |
| 스폰/파티 | `W.spawnWildPets` world.js:1628 · `W.spawnPartyPets` :1646 (v96-core:192 재정의) |
| 모드/루프 | `petland.js`: `setMode` :17 · `beginField` :50 · `frame` :530(루프) · `initCanvasTouch` :367 · `initJoy` :255 · `doContext` :107 · `jumpPlayer` :342 |

### 8-3 던전·보스 (`petland-dungeon.js`, `petland-v96-boss.js`, `petland-sakuga-vfx.js`)

| 시스템 | 위치 |
|---|---|
| 레이아웃 | `CORR_HALF` :14 · `ROOM_DEFS` :15–28 (12방, 170×210m) · `ROOM_EDGES` :29 · `generateDungeon` :33 · `G.roomAt` :48 · `G.canWalk` :54 · `G` 객체 :39 |
| 씬/방 | `W.buildDungeonScene` :67 · `W.enterDungeon` :503 · `W.exitDungeon` :530 |
| 몹/보스 스탯 | `dgHitDmg` :397 · `dgMobHpFor` :398 · `dgBossHpFor` :399 · `mobPlan` :400 · `spawnMobsForRun` :455 · `makeBoss` :471 · `MOB_ROLES` :379 · `ROOM_SRC` :388 |
| 전투 | `W.dungeonHitBoss` :537 (L539–544 반격 +25%, L555 clear) · `damageMob` :590 · `hitMobsInRange` :612 · `W.dungeonForceAttack` :625 · `W.dungeonForceSkill` :653 · `W.dungeonDodge` :678 · `dgWallFade` :820 · `beginSlam` :868 |
| 보스 AI | `updateDungeon` :902–1165 (보스 상태 L1067–1122; patrol/tele/stun; `B.state='dead'` L1120) · `resetGuardian` :891 |
| 맵/텔레포트 | `drawDungeonMap` :725 · `W.dungeonToggleMap` :812 · `W.dungeonState` :1167 · `W.dungeonTeleport` :1191 |
| 보스 격파 연출/보상 | `W.dungeonHitBoss:557–561` → `D.dungeonBossReward` data.js:997 → `W.onDungeonClear` petland.js:240 |
| 히어로 던전 모션 | hero.js `W.heroDungeonStrike` :1154 · `lockTarget` :1262 · `clearTargetLock` :1268 |
| VFX | sakuga-vfx.js `SAK.play` :139 · `SAK.hit` :204 · `SAK.slash` :212 · v96-fx.js `FX.boom` :101 · `V96.end` :153 |

### 8-4 카페 (`petland-world.js`, `petland-life.js`, `petland-v94.js`, `petland-ui.js`)

| 시스템 | 위치 |
|---|---|
| 카페 씬 | `W.buildCafeScene` world.js:2543 · `W.rebuildCafeFurniture` :2651 · `W.cafePushOut` :2688(충돌) · `W.spawnCafePets` :2697 · `W.cafeFeed` :2730 · `W.cafeVipSpawn` :2751 · `W.cafeVipClear` :2765 · `W.updateCafe` :2768 |
| AI/손님 | life.js `AI` :350 · `W.cafeAIInit` :378 · `W.updateCafeAI` :398 · `W.cafeInteract` :510 · `W.cafeEditEnter` :528 · `W.cafeEditExit` :529 · `cafePickAt` :551 · `bindCafeInput` :571 · `W.cafeCameraState` :623 |
| 꾸미기 트레이 | v94.js `UI.cafeTrayRender` :25 · `UI.cafeTrayOpen` :59 · `UI.cafeTrayClose` :65 · `UI.cafeTrayPlaceOwned` :69 · `UI.initV94` :110 |
| 카페 UI | ui.js `UI.enterCafeUI` :387 · `UI.exitCafeUI` :392 · `UI.updateCafeHud` :393 · `UI.renderFurnBar` :416 · `UI.cafeClickFurn` :433 · `UI.feedClick` :451 · `UI.cafeCycleTarget` :475 |
| 가구/경제 데이터 | data.js `D.furnCharm` :678 · `D.placeFurniture` :714 · `D.furnCostNow` :690 · `D.furnOwnedCount` :688 · `D.charm` :683 |

### 8-5 가방·장비 (`petland-ui.js`, `petland-v95.js`)

| 시스템 | 위치 |
|---|---|
| 가방 열기/렌더 | ui.js `UI.openBag` :232 · `UI.renderBag` :234 → v95.js `UI.renderBag` :320 · `equipHtml` :339 · `armorCard` :330 · `bagToast` :379 |
| 장비 상태/장착 | v95.js `D.registerClassEquipment` :90 · `D.defaultEquip` :98 · `D.equipOwned` :101 · `D.equipLv` :107 · `D.equipBonus` :108 · `D.upgradeCost` :109 · `W.equipState` :147 · `W.equipItem` :184 · `W.unequipItem` :194 · `W.buyEquip` :208 · `W.upgradeEquip` :218 · `W.autoEquipBest` :229 |
| 갑옷/무기/방패 토글 | `W.setShieldOn` :203 · `W.unequipAll` :205 · `W.setArmorOn` :206 · `W.setWeaponOn` :207 |
| 스탯/체력 반영 | `heroMaxHp` :115 · `W.heroDamageTaken` :121 · `W.syncHeroHealth` :127 · `refreshHeroNow` :178 |
| 영웅 장비 시각(빌드) | v95.js `bakeEquips` :251 · `W.heroGear` :299 → hero.js `W.heroGear` :57 · `W.makeClassHero` :860 |

### 8-6 도감 (`petland-ui.js`, `petland-v96-codex.js`)

| 시스템 | 위치 |
|---|---|
| 도감 열기/닫기 | ui.js `UI.openCodex` :162 · `UI.closeCodex` :168 · `UI.codexClick` :229 |
| 도감 렌더(v96 최종) | v96-codex.js `UI.renderCodex` :200 · `ensureCodexUi` :52 · `petCard` :74 · `petDetail` :98 · `charsTab` :168 · `gearTab` :182 · `furnTab` :191 · `CXMS_STEPS` :16 · `CXMS_REWARD` :17 · `cxSweep` :271 |
| 도감 진행/보상 | data.js `D.codexCount` :578 · v96-codex.js `cxmsClaimed` :18 · `cxmsGrant` :19 |

### 8-7 상점·경제 (`petland-life.js`, `petland-v96-meta.js`, `petland-data.js`)

| 시스템 | 위치 |
|---|---|
| 상점·플리마켓 | life.js `MARKET` :80 · `SHOP` :186 · `shopItems` :264 · `W.openShop` :262 · `W.renderShop` :281 · `W.bindShop` :311 |
| 경품 교환소/패스/출석/스타터/뽑기 | v96-meta.js `V96.openExchange` :213 · `V96.buyExchange` :222 · `gachaRoll96` :254 · `V96.openGacha` :314 · `V96.gachaPull` :336 · `D.PASS_REWARDS` :380 · `V96.openPass` :392 · `V96.claimPass` :405 · `V96.buyPremiumPass` :413 · `V96.loginInfo` :430 · `V96.openLogin` :437 · `V96.claimLogin` :452 · `V96.openStarter` :460 · `V96.buyStarter` :476 · `V96.open` :522 |
| 뽑기(v92) | v92.js `GACHA` :367 · `gachaRoll` :368 · `UI.openGacha` :398 · `UI.runGacha` :406 · `UI.skipGacha` :431 |
| 재화/일일 | data.js `D.arcadeResult` :887 · `D.grantPet` :581 · `D.grantXp` :599 · `D.feedDish` :609 · `D.useTreat` :627 · `D.checkCharmGrants` :732 |

### 8-8 월드맵 (`petland-arcade-ui.js`, `petland-v101.js`, `petland-dungeon.js`)

| 시스템 | 위치 |
|---|---|
| 월드맵 열기/닫기/핀/순간이동 | arcade-ui.js `MAP_POIS` :731 · `AUI.openWorldMap` :745 · `AUI.closeWorldMap` :765 · `W.fastTravel` :766 · `AUI.bindWorldMap` :782 · `AUI.zoneInfo` :995 · `AUI.updateZoneChip` :1002 |
| 미니게임 단계 로드맵(v101) | v101.js `ensureRoadmap` :168 · `roadmapHtml` :188 · `openRoadmap` :338 |
| 던전 미니맵 | dungeon.js `drawDungeonMap` :725 · `getMapCanvas` :696 |
| 월드맵 CSS | `style-v63-maps.css`(100줄) · `style-v109-clean.css:1971–2011`(핀 12구역) · `arcade-play.css:2720` |

### 8-9 오락실 허브 (`petland-arcade-ui.js`, `petland-v98-hub.js`, `petland-v101.js`)

| 시스템 | 위치 |
|---|---|
| 허브 열기/닫기/목록 | arcade-ui.js `AUI.openHub` :62 · `AUI.closeHub` :70 · `AUI.updateHubLive` :71 · `AUI.renderHub` :88 → **v98-hub.js `AUI.renderHub` :198** · `V98.rowHtml` :101 · `renderListHub` :170 · `HUB_FIVE` :179 · `HIDDEN_HUB_GAMES` :177 |
| 허브 상단(마스터/핫타임/모드) | v98-hub.js :185–200 (모드 버튼 `data-arc-mode`, 핫타임) · arcade-ui.js `fmtTime` :75 · `D.arcadeHotInfo` data.js |
| 게임 시작 | `AUI.startFromHub` :221 · `AUI.openSurvivalPrep` :185 · `AUI.showGameUI` :230 · `AUI.exitGameToField` :247 · `AUI.exitGameToHub` :254 |
| 결과 | `AUI.showResult` :551 · `AUI.hideResult` :656 · `AUI.bindResult` :657 |
| 서바이벌 영구강화 상점 | `AUI.renderSvShop` :159 · `AUI.openSvShop` :176 · `W.arcadeBuyUpgrade` arcade.js:20 · `W.arcadeUpgradeSpent` :29 · `W.arcadeRefundUpgrades` :30 |
| V59 초슬림 HUD(5종 공통) | arcade-ui.js `V59` :1114 · `V59_CLK` :1115 · `V59_TIPS` :1116 · `V59_ICONS` :1123 · `V59_RUSH_ART` :1130 · `V59_SVG_BACK/MORE` :1131–1132 · `V59_TK_ICONS` :1133 · `V59_TK_TQ` :1136 · `V59.model` :1229 · `V59.ensure` :1315 · `V59.apply` :1345 · `V59.show` :1381 · `V59.tick` :1387 · `V59.openMenu` :1507 · `V59.toggleMute` :1527 · `V59.retry` :1543 |
| 채팅/멀티/모험가 | arcade-ui.js `chatAdd` :794 · `AUI.openChat` :806 · `AUI.openMP` :881 · `AUI.openHeroPicker` :895 · `MP` :815 |

### 8-10 아레나(결투장) (`petland-world.js`, `petland-ui.js`, `petland.js`)

| 시스템 | 위치 |
|---|---|
| 씬/시작 | world.js `W.buildArenaScene` :2870 · `W.updateArenaCrowd` :3007 · `W.arenaStart` :3185 · `W.arenaClear` :3729 · `W.arenaState` :3737 · `W.arenaForfeit` :3145 |
| 전투 | `W.arenaAttack` :3064 · `W.arenaSkill` :3097 · `W.arenaRush` :3297 · `W.arenaDash` :3328 · `W.arenaHeal` :3345 · `W.arenaSwap` :3357 · `makeFighter` :3155 · `doHit` :3242 · `damagePlayer` :3265 · `killFighter` :3287 · `finishArena` :3404 · `W.onArenaEnd` :3446 |
| UI | ui.js `UI.openLadder` :278 · `UI.showArenaBattle` :300 · `UI.renderArenaBattle` :309 · `UI.showArenaResult` :339 · petland.js `enterArena` :139 · `exitArena` :155 · `onArenaWin` :166 · `onArenaLose` :171 |
| 아레나 FX | arcade-ui.js `AUI.updateArenaFx` :969 |

### 8-11 타이틀·온보딩·스토리 (`petland-v96-title.js`, `petland-v96-onboarding.js`, `petland-cinematic.js`, `petland-story-ai.js`, `petland-frontend.js`)

| 시스템 | 위치 |
|---|---|
| 타이틀 | v96-title.js `BANTER` :7 · `liveBubbles` :15 · `applyFormation` :27 · `W.titleBubble` :58 · `W.titleEmote` :63 · `W.updateTitle` :72 · v98-hub.js `V98.LOGO_SVG` :41 · `V98.installTitleLogo` :43 · `titleLive` :254 |
| 온보딩/컷신 | v96-onboarding.js `D.advanceStory` :17 · `D.currentStory` :32 · `D.skipStory` :33 · `D.resumeStory` :34 · `V96.refreshFtue` :36 · `cutStep` :133 · `finishCutscene` :187 · `V96.openCutscene` :197 · cinematic.js `create` :15 |
| 스토리/퀘스트 | story-ai.js `SAI.tikitaka` :49 · `SAI.retort` :72 · `SAI.npcLine` :154 · `QUESTS` :189 · `SAI.quest` :198 · `SAI.renderQuest` :230 · `SAI.openDirector` :241 · `W.onArcadeEnd` 훅 :271 · `SAI.init` :297 |
| 프론트 | frontend.js `state` :5 · `ready` :27 · `hideLoading` :42 · `start` :43 · `toggleScene` :45 · `replay` :51 · fullscreen.js `toggle` :21 |

### 8-12 오디오·사운드 (`js/audio.js` — `window.GameAudio`)

| 시스템 | 위치 |
|---|---|
| 엔진 | `window.GameAudio` :2 · `POOLS` :5–50(효과음 풀) · `MOOD_ALIAS` :62 · `BGM_SONGS` :221–320(plaza 222·cafe 232·night 242·arena 252·arcade 265·forest 279·dungeon 309) · `MG_THEMES` :322–415 → `mg_*` 13곡 등록 L416 |
| BGM | `ensureBgm` :200 · `fadeBgm` :210 · `bgmMakeBus` :427 · `bgmSwitch` :436 · `bgmTick` :511 |
| 합성/효과 | `playBuf` :546 · `tone` :723 · `noise` :741 · `chime` :760 · `unlock` :767 · API 반환 :822 |
| 공개 API | `setVolumes` :829 · `setMood` :831 · `minigameMood` :834 · `status` :835 · `victory` :925 · `pdWin` :950 · `jingleWin` :954 · `bgmInfo` :981 |
| 게임별 호출점 | 러시/매치3 결과 `Sfx().jingleWin` arcade.js:1385 · `W.dungeonHitBoss` victory dungeon.js:560 · `enterDungeon` setMood('dungeon') :525 · 미니게임 진입 `startGame` L57 `minigameMood(gameId)` · $v=53 VFX/사운드 `petland-v96-fx.js` |

### 8-13 VFX (`petland-sakuga-vfx.js`, `petland-v96-fx.js`, `petland-v106-games.js`)

| 시스템 | 위치 |
|---|---|
| Sakuga 셀 VFX | sakuga-vfx.js `SAK` :94 · `SAK.play` :139 · `SAK.remove` :198 · `SAK.stopAll` :199 · `SAK.palForClass` :201 · `SAK.palForHex` :202 · `SAK.hit` :204 · `SAK.slash` :212 |
| FX 붐/파티클 | v96-fx.js `FX` :31 · `FX.boom` :101 · `FX.boomAt` :128 · `FX.clearTag` :139 · `V96.end` :153 · `microShake` :93 |
| 아쿠아 폭발 | v106-games.js `aqBoom` :621 · `aqBanner` :618 |
| 기준 | `docs/GAME-REFERENCE-STANDARDS.md` §16 VFX & 게임 쥬스 (L302–357) |

### 8-14 충돌체 일람

| 영역 | 함수 | 위치 |
|---|---|---|
| 필드 | `W.canWalk` · `W.pushOutSolid` · `W.hitRock` · `W.updateRocks` | world.js:2240 · 2262 · 2402 · 2427 |
| 카페 | `W.cafePushOut` | world.js:2688 |
| 던전 | `G.canWalk`(방 원+회랑 선분) · `mob` 추격/공격은 거리 판정 | dungeon.js:54 (방/회랑 `distSeg` :10) |
| 서바이벌 | `svBuildColGrid` · `svNearCols` · `svCollide` (원형 슬라이딩) | arcade.js:1772 · 1777 · 1784 |
| 아쿠아 | `aqHitRadius`(effPx×1.38) · `AQ_HIT_K` | v106-games.js:267 · 266 |
| 타일킹/매치3 | 격자 인덱스(`tkOverlap`·`findRuns`) | games-b.js:592 · match3.js:67 |
| 필드 야생 | `hitMob` · `killMob` · `hurtHero` · `strike` · `W.resolveStarterImpact` | wild-v93.js:415 · 428 · 393 · 480 · 515 |

---

## 9. 다음 판(`?v=84`)에 바로 넣을 수 있는 우선순위 TOP 10 (`파일:줄`)

| 순 | 항목 | 원인/현재 위치 (`파일:줄`) | 수정 지점 |
|---:|---|---|---|
| **1** | **[#54497] 던전 보스 격파 후 이동·공격 정지(소프트락)** | `petland-dungeon.js:555` `G.state='clear'` → `:930` 이동 가드·`:1056` 자동공격·`:626/:654/:679` 액션 `{ok:false}`. `petland.js:250` 「계속 탐험」은 오버레이만 닫음 | `petland.js:250` 에서 `g.state='play'` 복구(+ 원하면 `W.enterDungeon()` 재호출로 다음 층/`cleared` 스케일 — `data.js:997` 반복 보상). `petland-dungeon.js:555`는 `clear` 대신 `clearCard` 플래그 분리도 가능 |
| **2** | **[#54497] 미니게임 5종 클리어 후 `다음 단계` 30 상한/막힘** | `petland-arcade-ui.js:570` `advance = win && res.stage < 30`, `:662` `Math.min(30, res.stage+1)`, `petland-data.js:890`·`147`, `petland-arcade.js:52`, `petland-v96-meta.js:36`, `petland-v106-games.js:437`, `data.js:214/229/245/263/269/223`, `v96-boss.js:15/22`, `match3.js:342`, `v96-games-b.js:503`, `v106-games.js:270`, 허브 `arcade-ui.js:102–111`·`v98-hub.js:106–108`·`v101.js:199–200` | 상한 상수(`ARCADE_STAGES` 30) 제거·확장 + `advance` 조건을 `win`만으로 + 스테이지 함수 clamp를 `Math.round(n)` 무제한 스케일로 + 30 이후 허브 노출("다음 챕터"). `v106-games.js:2019` 의 `oc !== 'clear'` 제거는 하지 말 것(settle/eaten 은 의도) |
| **3** | **여기어때 잘난체 미적용 (전역 Noto Sans KR)** | `style-v109-clean.css:16` `--cln-font:'Noto Sans KR'…`, `:18`·`:24` 토큰 덮음, `:28` `html body *:not(svg){font-family:var(--cln-font)!important}`. `style-v96.css:5` Jalnan `@font-face` 는 살아 있음 | `style-v109-clean.css:16` 의 `--cln-font` 첫 항을 `'Jalnan'`(폴백 Noto)으로 — 또는 L28 규칙을 제거하고 `style-v100.css:14` Jalnan 토큰 복원. 기준표 `GAME-REFERENCE-STANDARDS.md:143·207` |
| **4** | **전투 스킬 버튼 4클래스 단색 선 `.svg`** | `petland-v92.js:257`(barbarian battle-axe.svg)·`:259`(paladin round-shield.svg)·`:261`(witch skill-nova-blue.svg)·`:265`(cleric skill-heal.svg) → CSS `arcade-play.css:702·706·708·712` `#btnSkill[data-art=…]::before` | 3D/컬러 아이콘(`assets/artpack/survival-aqua/*.webp`·`assets/ui/combat/*.webp` 등)로 교체, CSS 4줄 URL 교체 |
| **5** | **HUD·메뉴·로비 잔여 단색 선 SVG (index 정적 27개 + 결과 카드)** | `index.html:36,146,150,151,154–156,163–164,189–194,236,289,386,311–316,335–337`; `petland-arcade-ui.js:573`(타일킹 등 결과 엠블럼 `UI.icon('trophy')`)·`:580–588`; `petland-mole.js:31,40,50,51`; `petland-v92.js:784`; `petland-v95.js:453`; `petland-v106-games.js:1759` | CSS `::before` 3D 이미지(허브 `arcade-play.css:2725–2748` 방식)로 순차 치환. 결과 엠블럼은 4종처럼 `res-emblem-img` webp 분기 추가 |
| **6** | **캔버스 비-Jalnan 폰트 21줄** | `petland-arcade.js:299,316` · `petland-suika.js:618,673,701` · `petland-v96-games-a.js:744,749,926,951,961,1029,1052,1063,1065,1133,1157,1526,1530` · `petland-v96-games-b.js:488` · `petland-world.js:1142,2533` | 문자열의 `Jua`/`Fredoka`/`Arial`/`sans-serif` → `Jalnan` (캔버스 Jalnan 79줄과 동일 패턴) |
| **7** | **v96 나머지 5클래스 `armorOn=false` 미처리** | `petland-hero.js:718–721` `_V83_CASUAL` 에 paladin·blackknight 만; `:1040` 조건이 `_V83_CASUAL[cls]` 필수; `:160–162` 스타터 표는 knight/ranger/mage 만 | `_V83_CASUAL` 에 ninja·witch·vampire·druid·cleric 5태그 추가(메시 접두사 확인 필요: `assets/heroes/{ninja,witch,vampire,druid,cleric}.glb`), 투구=머리 메시면 `_v83BakeKnightHead`(:723) 재사용 |
| **8** | **버튼 높이·radius 불일치 4건** | `arcade-play.css:284`(arc-mode 40px vs `:2719` 42px) · `arcade-play.css:2720`(wm-pin 44/12 vs `style-v109-clean.css:1971` 46/50%, 특이도 패배) · 결과 버튼 `arcade-play.css:2596`(36)/`:1606`(42)/`:2599`(44)/`v109-clean:1271`(44) · 타일킹 `.v96-tkbtn` `arcade-play.css:88`(13px/44)·`:450`(15px/46)·`:1882`(14px/48) | 값 하나로 통일: mode 42px·12px / wm-pin 44px·12px(v109-clean:1971에 `!important` 덮기) / 결과 버튼 44px / tkbtn 14px·46px |
| **9** | **캐시버스터 스테일 상수·URL 100+곳** | §4-1 표: `petland-v96-core.js:287`(`?v=37`) · `petland-v106-games.js:88`(`?v=37`)·`:194`·`:1814`·`:1816`·`:1866`(`?v=55`) · `petland-v101.js:17`·`petland-v108-aqua3d.js:20`(`?v=55`) · `petland-v100.js:11`(`?v=37`) · `petland-arcade-ui.js:1136`(`?v=54`) · `petland-v96-games-b.js:654–657`(`?v=54`) · `petland-v98-hub.js:133`(`?v=37`) · `petland-dungeon.js:966`(`?v=54`) · `petland-v101.js:271`(`?v=63`) + CSS `style-v101-ds.css` 33곳·`style-v98-hub.css` 12곳·`arcade-play.css` 20곳(§4-2) | 상수(`AV`/`Q`/`AQ_Q`/`MG_BASE`/`V59_TK_TQ`)를 현재 버전으로 일괄 치환 + CSS url 쿼리 일괄 치환(스크립트 1회) |
| **10** | **12px 미만 글자 150개 · 과밀 gap ≤6px 120+개** | §6-5: `arcade-play.css` 66곳(예: L84,254,475,483–484,607,623,626–627,638,652,677,695,748,806,864,887–911,919,963,998,1047) · `style-v109-clean.css` 84곳(예: L172,234,257,266,285,288–290,300,311,325,375–378,423,434–435,444,462,492,502,517,522,535,540–541) · gap 분포(§6-3 #9) | 기준표 §15-5·§6 "12px 미만 0"·v83 "간격 10px"에 맞춰 11.5px 이하 → 12px 상향, gap 1~4px → 6~10px (겹침 확인은 다음 실기기 검수에서) |

---

## 10. 재탐색 0분 치트시트

```bash
# ▼ 기준 커밋 확인 (로컬 폴더에는 git 없음 — GitHub API로 확인)
curl -s -H "Authorization: Bearer $NEW_GITHUB_TOKEN" \
  https://api.github.com/repos/scbaek-bit/fantasy-3d-world/branches/main | grep -m1 '"sha"'

# ▼ 전체 파일 인벤토리 (줄/바이트)
wc -l -c index.html *.css js/*.js

# ▼ 세이브 무접촉 확인 (v37 유지)
grep -rn "SAVE_KEY\|SAVE_VERSION" js/petland-v96-core.js js/petland-data.js

# ▼ 미니게임 상한 30 위치 전수
grep -n "Math.min(30\|, 1, 30)\|stage < 30\|ARCADE_STAGES" js/*.js

# ▼ 던전 clear 상태 전수
grep -n "state === 'play'\|state !== 'play'\|state = 'clear'" js/petland-dungeon.js

# ▼ 잔여 선 SVG (index 정적 + JS 동적)
grep -n "<svg" index.html js/petland-arcade-ui.js js/petland-ui.js js/petland-v96-meta.js

# ▼ 폰트 잘난체 미적용 위치
grep -rn "font-family" style-v109-clean.css | head -20
grep -n "\.font =" js/*.js | grep -v Jalnan

# ▼ armorOn=false 5클래스
grep -n "_V83_CASUAL\|armorOn === false" js/petland-hero.js

# ▼ 푸시 전 원격-로컬 SHA 대조 (부분 업로드 누락 방지 — ?v=52 사고 재발 방지)
#   GitHub Contents API GET/PUT 에서 sha 를 반드시 비교하고, 변경 파일만 올린다.
```

---

### 부록 A. 이 문서를 만든 방법 (재현)
- `scbaek-bit/fantasy-3d-world` tarball(`eb58b08`)을 GitHub API(`Authorization: Bearer $NEW_GITHUB_TOKEN`)로 받아 `/workspace/tmp-audit/repo` 에 풀고(assets·preview 제외) 정적 분석만 수행.
- 줄 수·바이트·sha1 은 원본 파일에서 직접 계산. 심볼 줄 번호는 정규식 추출 후 `grep -n`으로 교차 확인. Playwright·헤드리스 스크린샷 0회.
- 앱 코드 변경 0 — 이 커밋에는 `docs/CODEBASE-AUDIT-MAP.md` 1개 파일만 추가된다. `?v=83` 값·캐시버스터는 일절 건드리지 않았다.
