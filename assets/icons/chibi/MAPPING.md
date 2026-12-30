# 48 Chibi 무기·방패 아이콘 — 게임 아이콘 매핑표 (`?v=123`)

- 팩: **FREE 48 Chibi Weapons & Armor Icons v1.1** (Antahonist, itch.io, 상업 무료 · 출처 표기 의무 없음)
- 위치: `assets/icons/chibi/128/<id>.png` (48종, 128×128 RGBA) · `256/<id>.png` 3종(`sword`, `round_shield`, `magic_staff`)
- 기준: `scbaek-bit/fantasy-3d-world` `main` `1b7c8ee84e` (`?v=121` 시점) · 브랜치 `dev/pickle-v123-chibi` — **JS/CSS 무수정**
- 기계 판독용: 같은 폴더 [`manifest.json`](manifest.json) (`gameSlots`, `missingFromPack`, `optionalMissing`)

## 1) 기존 게임 아이콘 ↔ chibi 후보

| 게임 슬롯 | 현재 에셋 | chibi 후보 | 비고 |
|---|---|---|---|
| 본게임 공격 `#btnAttack` | 클래스별 `D.COMBAT_ART[cls].attack` (`js/petland-v92.js:271`) | 전사 `sword` · 버서커 `battle_axe` · 마법사 `magic_staff` · 로그 `dual_daggers` · 궁수 `crossbow` · 성기사 `warhammer` · 닌자 `katana` · 마녀 `magic_wand` · 흑기사 `longsword` · 뱀파이어 `dagger` · 드루이드 `magic_staff` · 사제 `magic_wand` | 12클래스 1:1 |
| 본게임 스킬 `#btnSkill` | 클래스별 `D.COMBAT_ART[cls].skill` + `KIND_ICON` | 전사 `round_shield` · 버서커 `battle_axe` · 마법사 `fire_staff` · 로그 `dual_daggers` · 궁수 `quiver_of_arrows` · 성기사 `warhammer` · 닌자 `throwing_knife` · 마녀 `crystal_orb` · 흑기사 `longsword` · 뱀파이어 `dagger` · 드루이드 `magic_staff` · 사제 `spell_tome` | 스킬 종류 `nova→round_shield`, `dash→armored_boots`, `volley→quiver_of_arrows`, `heal→물약(없음·생성 필요)` |
| 본게임 회피 `#btnDodge` | `assets/ui/combat/dodge.webp` | `armored_boots` (대안 `cloak`) | 부츠=대시/회피 |
| 본게임 점프 `#btnJump` | `assets/ui/combat/jump.webp` | `winged_helmet` (대안 `cape`) | 날개=도약 |
| 본게임 상황 `#btnContext` ("간식 주기") | 텍스트 라벨 | — | **간식 아이콘 팩에 없음** |
| 결투장 공격 `#arenaAttack` | `assets/items/p1/starter-iron-sword.webp` | `sword` | 대표 검(256px 포함) |
| 결투장 기술 `#arenaSkill` | `assets/artpack/boosters-a/lightning_orb.webp` | `lightning_rod` (대안 `crystal_orb` · `spell_tome`) | 번개 속성 |
| 결투장 회피 `#arenaDash` | `assets/ui/combat/dodge.webp` | `armored_boots` | |
| 결투장 간식 회복 `#arenaHeal` | `assets/artpack/boosters-a/healing_potion.webp` | — | **물약 아이콘 팩에 없음** |
| 결투장 교체 `#arenaSwap` | `assets/artpack/boosters-a/puzzle_swap.webp` | — | **교체 화살표 팩에 없음** |
| 결투장 돌진 `#arenaRush` | `assets/ui/combat/bolt-volley.webp` | `javelin` (대안 `spear` · `quiver_of_arrows`) | 돌진=투창 |
| 모험가 클래스 아이콘 `D.HERO_CLASSES[cls].icon` | GIcons `sword`·`axe`·`staff`·`dagger`·`bow` (단색 SVG) | 전사 `sword` · 버서커 `battle_axe` · 마법사 `magic_staff` · 로그 `dual_daggers` · 궁수 `bow` · 성기사 `warhammer` · 닌자 `katana` · 마녀 `magic_wand` · 흑기사 `longsword` · 뱀파이어 `dagger` · 드루이드 `magic_staff` · 사제 `spell_tome` | 영구 규칙 "단색 선 SVG 금지" 해소 후보 |
| 속성 스킬 (불/얼음/번개/마법) | GIcons `fire`·`ice`·`lightning`·`orb` | `fire_staff` · `ice_wand` · `lightning_rod` · `crystal_orb` · `spell_tome` | |
| 장비/상점 무기 후보 | `assets/items/p1/*.webp` | 팩 근접 16 + 원거리·마법 16 = 32종 전체 | `manifest.json` `gameSlots[equip.weapon]` |
| 장비/상점 방어구 후보 | `assets/items/p1/*.webp` | 팩 방어구·방패 16종 전체 | `manifest.json` `gameSlots[equip.armor]` |
| 통합 액션 버튼 `u-atk`·`u-skill`·`u-dodge`·`u-jump` | `assets/ui/unified/u-*.png` | `sword` · `round_shield` · `armored_boots` · `winged_helmet` | 기존 통합 PNG와 경쟁 — 교체 시 CSS 1:1 대조·실기기 확인 필요(이번엔 무수정) |

## 2) 48종 전체 목록 (128px, `assets/icons/chibi/128/`)

### 근접 무기 (16)

| id | 한국어 | English | 게임 역할 후보 | 256px |
|---|---|---|---|---|
| `sword` | 검 | Sword | 본게임 공격(전사), 결투장 공격, 상점 한손검 | O |
| `longsword` | 롱소드 | Longsword | 양손 대검, 흑기사 공격 | — |
| `dagger` | 단검 | Dagger | 로그·뱀파이어 공격 | — |
| `axe` | 손도끼 | Axe | 버서커 초반 공격 | — |
| `battle_axe` | 배틀액스 | Battle Axe | 버서커 공격·회전 베기 | — |
| `mace` | 메이스 | Mace | 둔기 무기, 성기사 후보 | — |
| `warhammer` | 대전망치 | Warhammer | 성기사 공격·심판의 빛 | — |
| `spear` | 창 | Spear | 창 계열 무기, 결투장 돌진 대체 후보 | — |
| `halberd` | 할버드 | Halberd | 양손 미늘창 | — |
| `rapier` | 레이피어 | Rapier | 날렵한 한손검 | — |
| `scimitar` | 시미터 | Scimitar | 곡도 무기 | — |
| `katana` | 카타나 | Katana | 닌자 공격·필살 | — |
| `war_pick` | 전쟁 곡괭이 | War Pick | 관통 도구·무기 | — |
| `flail` | 플레일 | Flail | 도리깨 중량 무기 | — |
| `war_scythe` | 대낫 | War Scythe | 사신·암흑 계열 | — |
| `dual_daggers` | 쌍단검 | Dual Daggers | 로그·그림자 연격, 닌자 수리검 폭풍 | — |

### 원거리·마법 무기 (16)

| id | 한국어 | English | 게임 역할 후보 | 256px |
|---|---|---|---|---|
| `bow` | 활 | Bow | 궁수 클래스 아이콘 | — |
| `crossbow` | 석궁 | Crossbow | 궁수 공격 | — |
| `longbow` | 장궁 | Longbow | 궁수 장비 후보 | — |
| `quiver_of_arrows` | 화살통 | Quiver of Arrows | 궁수 스킬(화살 폭풍) | — |
| `throwing_knife` | 투척 단검 | Throwing Knife | 닌자·로그 투척 스킬 | — |
| `sling` | 슬링 | Sling | 돌팔매 원거리 무기 | — |
| `magic_wand` | 마법 완드 | Magic Wand | 마법사·마녀·드루이드·사제 공격 | — |
| `magic_staff` | 마법 스태프 | Magic Staff | 마법사 공격(대표), 드루이드 스킬 | O |
| `spell_tome` | 마법서 | Spell Tome | 마법 스킬, 사제 축복, 도감 책 대체 후보 | — |
| `crystal_orb` | 수정구 | Crystal Orb | 마녀 스킬, 결투장 기술 대체 후보 | — |
| `fire_staff` | 화염 지팡이 | Fire Staff | 불 속성 스킬(유성 낙하 등) | — |
| `ice_wand` | 얼음 완드 | Ice Wand | 얼음 속성 스킬 | — |
| `lightning_rod` | 번개 막대 | Lightning Rod | 번개 속성 스킬, 결투장 기술(기술!) | — |
| `boomerang` | 부메랑 | Boomerang | 투척 무기 | — |
| `javelin` | 투창 | Javelin | 결투장 돌진(돌진!) | — |
| `blowgun` | 대롱 | Blowgun | 독·원거리 무기 | — |

### 방어구·방패 (16)

| id | 한국어 | English | 게임 역할 후보 | 256px |
|---|---|---|---|---|
| `round_shield` | 원형 방패 | Round Shield | 방패 강타(전사 스킬), 방어·파링 | O |
| `kite_shield` | 카이트 방패 | Kite Shield | 성기사 방패 | — |
| `tower_shield` | 타워 방패 | Tower Shield | 탱커 방패 | — |
| `knight_helmet` | 기사 투구 | Knight Helmet | 기사 장비·투구 | — |
| `winged_helmet` | 날개 투구 | Winged Helmet | 본게임 점프 버튼 후보, 신속 장비 | — |
| `guard_helmet` | 경비 투구 | Guard Helmet | 투구 장비 | — |
| `chest_plate_armor` | 판금 갑옷 | Chest Plate Armor | 방어구·상점 | — |
| `leather_armor` | 가죽 갑옷 | Leather Armor | 방어구·상점 | — |
| `gauntlets` | 강철 장갑 | Gauntlets | 장갑 장비 | — |
| `armored_boots` | 강철 부츠 | Armored Boots | 본게임 회피 버튼, 결투장 회피(회피!) | — |
| `cloak` | 망토 | Cloak | 은신·방어 외형 | — |
| `cape` | 케이프 | Cape | 꾸미기·외형 | — |
| `belt` | 벨트 | Belt | 허리 장비 | — |
| `magic_ring` | 마법 반지 | Magic Ring | 반지 액세서리 | — |
| `amulet` | 부적 목걸이 | Amulet | 부적(charm) 대체 후보 | — |
| `bracers` | 팔보호대 | Bracers | 팔 장비 | — |

## 3) 이 팩에 없는, 게임에 필요한 핵심 아이콘 (다음 단계 `images` 생성용)

48종(근접 16 · 원거리/마법 16 · 방어구/방패 16)을 전수 대조한 결과. 전부 현재 다른 에셋/단색 SVG/CSS로 임시 대체 중인 슬롯이다.

| 제안 id | 한국어 | 제안 파일 | 쓰이는 곳 · 현재 에셋 |
|---|---|---|---|
| `potion` | 회복 물약 | `potion.png` | 결투장 간식 회복 #arenaHeal, 치유 스킬 KIND_ICON.heal, REWARD_META.potions, 던전 물약 드롭, 가방 퀵슬롯 v105Qpotion — 현재 assets/artpack/boosters-a/healing_potion.webp · assets/minigames/v100-extra/item-hp-potion.png |
| `mp_potion` | 기력/마나 물약 | `mp_potion.png` | REWARD/상점 item-mp-potion.png (js/petland-v100.js:91, petland-v105.js:282) — 현재 assets/minigames/v100-extra/item-mp-potion.png |
| `snack` | 펫 간식 | `snack.png` | 본게임 #btnContext "간식 주기", REWARD_META.snacks, 오락실 보드 2칸, 카페/펫 먹이 — 현재 assets/artpack/suika/snack.webp |
| `barrier_shield` | 보호막/배리어 | `barrier_shield.png` | REWARD_META.charms 수호 부적, ASSET.shield(함정 방패), GRANT_ORDER.shields — 현재 assets/artpack/boosters-a/shield_bubble.webp (팩의 방패 3종은 금속 방패라 대체 불가) |
| `arcade_ticket` | 오락실 티켓 | `arcade_ticket.png` | REWARD_META.arcadeTickets, 오락실 입장권, 가방 — 현재 assets/minigames/v100-extra/item-arcade-ticket.png |
| `gacha_ticket` | 뽑기권 | `gacha_ticket.png` | REWARD_META.gachaTickets, 오락실 보드 7칸, 뽑기 — 현재 assets/artpack/boosters-a/star_ticket.webp |
| `gem` | 보석 | `gem.png` | REWARD_META.gems, 7일 출석 보상, 상점 — 현재 assets/minigames/v100-extra/item-gem-pack.png |
| `coin` | 코인 | `coin.png` | 재화바 코인, REWARD_META.coins, 오락실 보드 1칸, 상점 가격표 — 현재 assets/minigames/v100-extra/item-coin-bag.png |
| `egg` | 펫 알 | `egg.png` | REWARD_META.egg, 5일 출석, 3D 아쿠아 알 8종(u-aqua-egg*.webp)과 구분되는 펫 부화 알 — 현재 assets/minigames/v100-extra/item-pet-egg.png |
| `evo_candy` | 진화 사탕 | `evo_candy.png` | REWARD_META.treats, 오락실 보상 p1 "진화 사탕 ×5", 진화 — 현재 assets/minigames/v100-extra/item-evo-candy.png |
| `gold_evo_candy` | 황금 진화 사탕 | `gold_evo_candy.png` | REWARD_META.evoGold, 7일 출석, 오락실 보상 — 현재 assets/minigames/v100-extra/item-gold-evo-candy.png |
| `trophy` | 트로피 | `trophy.png` | 결투장 우승/결과 엠블럼, 랭킹, 하단 메뉴 결투장 — 현재 assets/artpack/milestones/grand_trophy.webp · GIcons trophy |
| `paw` | 펫 발바닥 | `paw.png` | 펫 메뉴/도감 목록/펫 레벨 표시 — 현재 GIcons paw(단색 SVG) |
| `codex_book` | 도감 책 | `codex_book.png` | 도감 탭·도감 카드 (팩의 spell_tome은 주문서라 별도 구분 추천) — 현재 assets/ui/hud-icons/hud-codex-128.webp · GIcons codex |
| `cafe_burger` | 카페 황금버거 | `cafe_burger.png` | 카페 주문/메뉴 UI — 현재 2D 아이콘 없음(3D GLB assets/cook/food_burger.glb만 존재) |
| `cafe_spicy_grill` | 카페 매운 구이 | `cafe_spicy_grill.png` | 카페 주문/메뉴 UI — 현재 2D 아이콘 없음(assets/cook/food_stew.glb만 존재) |
| `cafe_moon_soup` | 카페 달빛 수프 | `cafe_moon_soup.png` | 카페 주문/메뉴 UI — 현재 2D 아이콘 없음(assets/cook/stew_bowl.glb만 존재) |
| `dice` | 주사위 | `dice.png` | 오락실 보드 주사위(현재 CSS cssDie만), 주사위 보너스·구매(DICE_BUY_COST) — 현재 2D 아이콘 없음 |
| `swap` | 교체 | `swap.png` | 결투장 교체! #arenaSwap — 현재 assets/artpack/boosters-a/puzzle_swap.webp |
| `heart_hp` | 체력(하트) | `heart_hp.png` | HUD HP 바·회복 표시 — 현재 GIcons heart(단색 SVG) · survival-aqua/heart.webp |
| `star_xp` | 경험치 별 | `star_xp.png` | 경험치/레벨업·미션 별 — 현재 GIcons star(단색 SVG) · assets/artpack/suika/star.webp |

### 선택(여유 있으면) — 상점/가방 기타 아이템

| id | 한국어 | 현재 에셋 |
|---|---|---|
| `upgrade_stone` | 강화 주문서/스톤 | `assets/minigames/v100-extra/item-upgrade-stone.png` |
| `gold_key` | 황금 열쇠 | `assets/minigames/v100-extra/item-gold-key.png` |
| `treasure_map` | 보물지도 | `assets/minigames/v100-extra/item-treasure-map.png` |
| `class_change_ticket` | 클래스 변경권 | `assets/minigames/v100-extra/item-ticket-class.png` |
| `name_change_ticket` | 닉네임 변경권 | `assets/minigames/v100-extra/item-ticket-name.png` |

### 생성 시 스타일 잠금 (팩과 100% 한 세트)

- 카툰 치비 플랫 벡터: **굵고 깔끔한 검은 외곽선**, 채도 높은 원색, 단순 셀 셰이딩(2~3톤), 광택 하이라이트 1점
- 정사각 1:1 **투명 PNG**, 기본 512×512 생성 후 128×128로 다운스케일(대표 아이콘만 256px 보관)
- 아이콘이 캔버스의 80~90%를 채우고 중앙 정렬, 비스듬한 3/4 시점, 배경·글자·테두리 프레임 없음
- 색: 스틸/골드/우드/레드/블루/그린/퍼플 — 기존 48종과 같은 팔레트(예: 금속 `#d7dce6`+그림자 `#6b7684`, 골드 `#ffcf4a`, 나무 `#a86a35`, 보석 `#4ab8ff`/`#ff5a7a`)
