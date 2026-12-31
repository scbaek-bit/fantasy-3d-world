# 3D 무기·RPG 아이템 GLB 카탈로그 — Quaternius + KayKit (CC0 1.0)

> `?v=134` 병렬 트랙 `dev/pickle-v134-weapons-3d-pack` 산출물. **에셋 전용 브랜치(JS/CSS 무수정)** — `main` `a5deb7ff5c`(`?v=132`)에서 분기.
> **v141 병렬 2 (`dev/pickle-v141-weapons-60-complete`)**: 마지막 4슬롯(ranger_s0/s1·ninja_s1·druid_s1)을 기존 161 GLB 의 ASM 조립·틴트/리컬러로 채워 **60/60(100%)** 완성 — §9.
> **v142 병렬 4 (`dev/pickle-v142-weapons-zero-mismatch`)**: 마지막 불일치 2슬롯(`druid_s0` 나뭇잎 관 · `cleric_w0` 축복의 홀)을 기존 161 GLB 의 ASM 조립·리컬러로 해소 → **60/60 불일치 0** — §10.
> 기계 판독용: `assets/models/weapons/manifest.json` (`schema: fantasy3d.weapons-pack/v1`, v141 `v141Delta` · v142 `v142Delta` · `iconRenderPlan.outputs` 60장).

## 1. 한 줄 요약

- **GLB 161개 · 6.21 MB · 트라이앵글 138,519개** — 전부 정적 메시(애니메이션 0), 원본 바이트 그대로 복사(재인코딩 없음)
- `medieval_weapons_pack`: **24개 · 1397.7 KB** · 트라이앵글 25,509 · 텍스처 0
- `rpg_items_pack`: **106개 · 4045.0 KB** · 트라이앵글 90,861 · 텍스처 0
- `kaykit_weapon_bits`: **31개 · 918.1 KB** · 트라이앵글 22,149 · 텍스처 31
- 위치: `assets/models/weapons/{medieval_weapons_pack,rpg_items_pack,kaykit_weapon_bits}/` + `manifest.json` + `CREDITS.md`
- **주요 11카테고리 전부 확보**: 포션 22 · 검 14 · 도끼 10 · 활 10 · 방패 8 · 망치 7 · 단검 6 · 창 3 · 지팡이 2 · 낫 1 · 완드 1
- **12클래스 × 5슬롯(60) 매핑 제안**: GLB 배정 55슬롯(92%) · 아이콘↔모델 일치 **높음 25 / 중간 28 / 불일치 7** (무기 w0·w1·w2 36슬롯만 보면 높음 17 / 중간 18 / 불일치 1) → **v141: 나머지 4슬롯 ASM 조립 추가 = GLB 60/60(100%) · 3D 아이콘 60장 · 높음 25 / 중간 33 / 불일치 2 (§9)** → **v142: druid_s0 나뭇잎 관·cleric_w0 축복의 홀 ASM 해소 = 높음 26 / 중간 34 / 불일치 0 (§10)**
- 최대 파일 `rpg_items_pack/Backpack.glb` 212 KB · 평균 40 KB · 최대 트라이앵글 3,960(Backpack)·2,878(Potion6_Filled) → **모바일 예산 여유**
- 승철님 추가 지시(`#62238`·`#62241`) 반영: ②~⑥절에 **실루엣/주색상·치비 아이콘 일치도·GLB→128 PNG 직접 렌더 권장 카메라/모델 목록** 수록

## 2. 출처 · 라이선스 (전부 CC0 1.0 — 상업 무료 · 출처 표기 의무 없음)

| 팩 | 저작자 | 라이선스 | 공식 페이지 | 확보 경로(미러) |
|---|---|---|---|---|
| **Quaternius — Medieval Weapons Pack** (`medieval_weapons_pack`, 24) | Quaternius | CC0-1.0 | https://quaternius.com/packs/medievalweapons.html | `trebeljahr/quaternius-showcase` `public/glb/medieval_weapons_pack/` |
| **Quaternius — Ultimate RPG Pack** (`rpg_items_pack`, 106) | Quaternius | CC0-1.0 | https://quaternius.com/packs/ultimaterpg.html | `trebeljahr/quaternius-showcase` `public/glb/rpg_items_pack/` |
| **KayKit — Fantasy Weapons Bits 1.0** (`kaykit_weapon_bits`, 31) | Kay Lousberg | CC0-1.0 | https://kaylousberg.itch.io/fantasy-weapons-bits | npm `@v12-engine/assets@0.5.0` `groups/weapon-bits/models/weapon-bits/` (jsDelivr) |

- 라이선스 확인 근거: `quaternius-showcase/LICENSES.md` 26행(`medieval_weapons_pack` CC0-1.0)·36행(`rpg_items_pack` CC0-1.0), npm 패키지 `groups/weapon-bits/CREDITS.md`(CC0-1.0) + itch.io 페이지 "Asset license: Creative Commons Zero v1.0 Universal". 모두 우리 몬스터(`Ultimate Monsters`)·물고기와 같은 CC0 계열.
- **Quaternius 2팩**: 텍스처 0 · 재질별 단색 PBR(`baseColorFactor`). 파일당 재질 1~5개. 2026-12-30 `raw.githubusercontent.com`에서 161개 전부 크기 일치(sha256 기록) 수신.
- **KayKit 31종**: 1024² 아틀라스 1장을 미러가 512 WebP로 줄임. `EXT_texture_webp` + `KHR_mesh_quantization` 사용 → **우리 `lib/GLTFLoader.js`(three r149)에 두 확장 모두 존재함을 grep으로 확인**(호환 OK). 손그림 카툰 질감이라 치비 아이콘·캐릭터와 가장 잘 어울림.

## 3. 카테고리 커버리지 (전체 161)

| 카테고리 | 개수 | 용량 | 주요 파일 |
|---|---|---|---|
| 기타 | 23 | 795.4 KB | Bone, Chalice, ChickenLeg, Crown, Crown2… |
| 포션 | 22 | 714.8 KB | Potion10_Empty, Potion10_Filled, Potion11_Empty, Potion11_Filled, Potion1_Empty… |
| 검 | 14 | 548.2 KB | Claymore, Sword, Sword_2, Sword_Big, Sword_Golden… |
| 도끼 | 10 | 591.4 KB | Axe, Axe_Double, Axe_Small, Axe_Double, Axe_Double_Golden… |
| 활 | 10 | 552.4 KB | Bow_Evil, Bow_Golden, Bow_Wooden, Bow_Wooden2, Bow_Golden… |
| 수정 | 10 | 143.0 KB | Crystal1, Crystal1_Damaged, Crystal2, Crystal2_Damaged, Crystal3… |
| 방패 | 8 | 386.1 KB | Shield_Celtic_Golden, Shield_Heater, Shield_Heater_2, Shield_Round, Shield_Round_2… |
| 책 | 8 | 251.1 KB | Book1_Closed, Book1_Open, Book2_Closed, Book2_Open, Book3_Closed… |
| 망치 | 7 | 463.8 KB | Hammer_Double, Hammer_Small, Hammer_Double, Hammer_Double_Golden, hammer_a… |
| 반지 | 7 | 138.2 KB | Ring1, Ring2, Ring3, Ring4, Ring5… |
| 단검 | 6 | 201.7 KB | Dagger, Dagger_2, Dagger, Dagger_Golden, dagger_a… |
| 화살 | 5 | 78.2 KB | Arrow, Arrow, Arrow_Golden, arrow_a, arrow_b |
| 방어구 | 5 | 203.1 KB | Armor_Black, Armor_Golden, Armor_Leather, Armor_Metal, Armor_Metal2 |
| 장갑 | 5 | 104.0 KB | Glove, fistweapon_a, fistweapon_a_stacked, fistweapon_b, fistweapon_b_stacked |
| 창 | 3 | 156.7 KB | Spear, halberd, spear_a |
| 가방 | 3 | 304.9 KB | Backpack, Bag, Pouch |
| 상자 | 3 | 315.5 KB | Chest_Closed, Chest_Ingots, Chest_Open |
| 화폐 | 3 | 76.9 KB | Coin, Coin_Skull, Coin_Star |
| 목걸이 | 3 | 166.2 KB | Necklace1, Necklace2, Necklace3 |
| 투척 | 2 | 30.8 KB | Dart, Dart_Golden |
| 지팡이 | 2 | 46.4 KB | staff_a, staff_b |
| 낫 | 1 | 73.5 KB | Scythe |
| 완드 | 1 | 18.6 KB | wand_a |

> 11개 핵심 카테고리(검·도끼·창·활·지팡이·완드·방패·단검·망치·낫·포션) 모두 채워짐. **지팡이·완드는 Quaternius 2팩에 없어 KayKit `staff_a/b`·`wand_a`로 보충**했고, **석궁·화살통·투구·망토·벨트·부츠는 3팩 어디에도 없다**(§7 구현 주의).

## 4. 전체 GLB 카탈로그 (161개)

> 주색상은 재질 `baseColorFactor`를 **linear→sRGB 변환한 실제 표시 색**(KayKit은 모델별 렌더 대표색) · 최대변은 월드 스케일 bbox 최댓값(단위: glTF 유닛).

### 4-1. Quaternius Medieval Weapons Pack (24) — `assets/models/weapons/medieval_weapons_pack/`

| 파일 | 카테고리 | 이름 | 실루엣 | 주색상 | 트라이앵글 | 용량 | 최대변(월드) | 비고 |
|---|---|---|---|---|---|---|---|---|
| `Arrow.glb` | 화살 | 붉은 깃 화살 | 붉은 깃·나무 자루·강철 촉의 화살 | #a0343f #795239 #959aa0 | 224 | 16.4 KB | 2.73 | — |
| `Axe.glb` | 도끼 | 한손 전투 도끼 | 외날 강철 도끼날 + 가죽 감개 자루 | #7f7f75 #654430 | 1130 | 62.3 KB | 5.26 | — |
| `Axe_Double.glb` | 도끼 | 양손 쌍날 도끼 | 양쪽으로 뻗은 쌍날 강철 도끼머리 | #7f7f75 #654430 | 1892 | 99.2 KB | 6.35 | — |
| `Axe_Small.glb` | 도끼 | 손도끼 | 작은 외날 도끼 + 짧은 갈색 자루 | #7f7f75 #654430 | 964 | 53.5 KB | 2.96 | — |
| `Bow_Evil.glb` | 활 | 흑혈 단궁 | 검붉은 가시 달린 곡궁 | #a0343f #2c2625 | 772 | 43.5 KB | 5.69 | 어둠/흑마법 계열 |
| `Bow_Golden.glb` | 활 | 황금 활 | 금빛 장식 활 + 흰 시위 | #b4a564 #d0be73 | 776 | 44.4 KB | 5.44 | — |
| `Bow_Wooden.glb` | 활 | 목제 장궁 | 갈색 목제 곡궁 + 흰 시위 | #654430 #d1d1d1 | 728 | 41.7 KB | 5.44 | — |
| `Bow_Wooden2.glb` | 활 | 목제 장궁 II | 갈색 목제 곡궁(굽음 변형) | #654430 #d1d1d1 | 664 | 38.4 KB | 5.44 | Bow_Wooden과 실루엣 유사·굽힘만 다름 |
| `Claymore.glb` | 검 | 클레이모어 | 넓은 양손 대검 — 어두운 강철 + 붉은 날 라인 | #7f7f75 #a0343f | 1031 | 53.7 KB | 6.59 | — |
| `Dagger.glb` | 단검 | 곡도 단검 | 어두운 강철 곡선 단검 + 갈색 손잡이 | #7f7f75 #654430 | 726 | 42.7 KB | 2.61 | — |
| `Dagger_2.glb` | 단검 | 금가드 단검 | 직선 강철 단검 + 황금 십자 가드 | #7f7f75 #b4a564 | 736 | 39.4 KB | 3.11 | — |
| `Hammer_Double.glb` | 망치 | 양두 전투 망치 | 양쪽에 큰 강철 타격면이 달린 장병 망치 | #7f7f75 #654430 | 1918 | 103.3 KB | 4.97 | — |
| `Hammer_Small.glb` | 망치 | 한손 철퇴 망치 | 작은 강철 망치 머리 + 갈색 자루 | #7f7f75 #654430 | 1474 | 80.6 KB | 4.33 | — |
| `Scythe.glb` | 낫 | 대낫 | 검은 강철 낫날 + 구불구불한 어두운 나무 자루 | #2c2625 #654430 | 1310 | 73.5 KB | 5.58 | — |
| `Shield_Celtic_Golden.glb` | 방패 | 켈트 금장 방패 | 방패형(히터) 청록 판 + 금장 테두리 + 중앙 초록 보석 | #83adb4 #b4a564 #4fb46d | 832 | 46.5 KB | 4.28 | — |
| `Shield_Heater.glb` | 방패 | 히터 방패 | 강철 테두리 + 갈색 나무 판 히터 실드 | #7f7f75 #654430 | 1948 | 95.5 KB | 2.56 | — |
| `Shield_Heater_2.glb` | 방패 | 흑철 히터 방패 | 어두운 강철 테두리 + 짙은 갈색 판 히터 실드 | #7f7f75 #4c4340 | 1272 | 61.9 KB | 2.56 | — |
| `Shield_Round.glb` | 방패 | 나무 원형 방패 | 원형 갈색 나무 판 + 강철 테 + 중앙 철제 보스 | #654430 #959aa0 | 1056 | 59.0 KB | 2.00 | — |
| `Shield_Round_2.glb` | 방패 | 원형 방패 II | 원형 목제 방패 — 갈색/강철 체크무늬 판 + 강철 테 | #654430 #a4a8b0 | 1204 | 67.9 KB | 2.00 | — |
| `Spear.glb` | 창 | 장창 | 긴 갈색 자루 + 강철 잎사귀 창끝 (전체 길이 9.7유닛) | #654430 #7f7f75 | 1202 | 68.3 KB | 9.72 | 세트 최장 모델 — 스케일 보정 필수 |
| `Sword.glb` | 검 | 강철 한손검 | 직선 강철 검신 + 십자 가드 + 갈색 그립 | #7f7f75 #654430 | 872 | 47.2 KB | 5.45 | — |
| `Sword_2.glb` | 검 | 곡선 한손검 | 끝이 살짝 굽은 강철 검신 | #7f7f75 #654430 | 942 | 52.9 KB | 5.36 | — |
| `Sword_Big.glb` | 검 | 강철 대검 | 길고 넓은 양손 대검 | #7f7f75 #654430 | 830 | 49.2 KB | 6.44 | — |
| `Sword_Golden.glb` | 검 | 황금 검 | 검신·가드·폼멜 전체 금빛 장식 검 | #b4a564 #d0be73 | 1006 | 56.9 KB | 5.97 | — |

### 4-2. KayKit Fantasy Weapons Bits (31) — `assets/models/weapons/kaykit_weapon_bits/`

| 파일 | 카테고리 | 이름 | 실루엣 | 주색상 | 트라이앵글 | 용량 | 최대변(월드) | 비고 |
|---|---|---|---|---|---|---|---|---|
| `arrow_a.glb` | 화살 | 나무 화살 | 나무 자루 + 검은 촉 + 주황 깃 | #ac6d50 #f07028 | 64 | 7.9 KB | 1.21 | — |
| `arrow_b.glb` | 화살 | 뼈촉 화살 | 밝은 나무 자루 + 흰 촉 + 검은 깃 | #ac6d50 #4b4d4f | 602 | 23.0 KB | 1.26 | — |
| `axe_a.glb` | 도끼 | 쌍날 전투 도끼 | 양쪽으로 퍼진 회색 강철 쌍날 + 갈색/청회색 감개 자루 | #544f48 #702d03 #4b6f7a | 1206 | 36.9 KB | 1.16 | — |
| `axe_b.glb` | 도끼 | 쌍날 전투 도끼(대형) | axe_a의 대형 변형 — 긴 자루·큰 쌍날 | #564f47 #702d03 | 1246 | 38.5 KB | 1.66 | — |
| `axe_c.glb` | 도끼 | 외날 손도끼 | 한쪽 날 + 윗면이 평평한 사각 강철 머리 | #554e47 #6c6359 | 890 | 29.8 KB | 1.35 | — |
| `bow_a.glb` | 활 | 나무 단궁 | 밝은 나무 곡궁(시위 없음) | #ac9987 #546770 | 492 | 29.9 KB | 1.96 | — |
| `bow_a_with_string.glb` | 활 | 나무 단궁(시위) | 밝은 나무 곡궁 + 시위 | #ac9987 #546770 | 700 | 37.8 KB | 1.96 | — |
| `bow_b.glb` | 활 | 각궁형 장궁 | 굵은 갈색 각궁(시위 없음) | #72665a #8b3606 | 2244 | 114.3 KB | 1.91 | — |
| `bow_b_with_string.glb` | 활 | 각궁형 장궁(시위) | 굵은 갈색 각궁 + 시위 | #72665a #8b3606 | 2368 | 119.9 KB | 1.91 | — |
| `dagger_a.glb` | 단검 | 잎사귀 단검 | 은회색 잎사귀형 검신 + 청회색 손잡이 | #554d45 #443c36 | 374 | 17.0 KB | 1.29 | — |
| `dagger_b.glb` | 단검 | 장식 곡도 단검 | 굽은 은회색 검신 + 장식 가드 + 갈색 손잡이 | #857a6c #797064 | 502 | 18.9 KB | 1.36 | — |
| `fistweapon_a.glb` | 장갑 | 너클 건틀릿 | 주먹 위로 돌기가 솟은 갈색 가죽 건틀릿(한쪽) | #574d44 #675a4f | 218 | 12.4 KB | 0.32 | — |
| `fistweapon_a_stacked.glb` | 장갑 | 너클 건틀릿(양손) | fistweapon_a 양손(겹침) 배열 | #675b51 #736558 | 436 | 19.2 KB | 0.43 | — |
| `fistweapon_b.glb` | 장갑 | 발톱 건틀릿 | 길게 뻗은 가시 발톱 + 갈색 손등(한쪽) | #4c433b #903906 | 220 | 12.8 KB | 0.52 | — |
| `fistweapon_b_stacked.glb` | 장갑 | 발톱 건틀릿(양손) | fistweapon_b 양손(겹침) 배열 | #5b5045 #38312a | 440 | 19.9 KB | 0.69 | — |
| `halberd.glb` | 창 | 미늘창(할버드) | 강철 도끼날 + 위로 솟은 창끝 + 긴 자루 | #554e46 #4d443b | 1496 | 48.0 KB | 2.75 | — |
| `hammer_a.glb` | 망치 | 장인의 쇠망치 | 사각 블록 강철 망치머리 + 청회색 감개 자루 | #534c44 #4c453d | 524 | 20.9 KB | 1.14 | — |
| `hammer_b.glb` | 망치 | 가시 철퇴(모닝스타) | 둥근 강철 구에 가시가 박힌 메이스 + 갈색 자루 | #554f48 #71655a | 712 | 24.8 KB | 1.51 | — |
| `hammer_c.glb` | 망치 | 가시 곤봉 | 자루 상부에 가시 고리 여러 겹이 달린 철퇴 | #712d05 #66594d | 840 | 27.2 KB | 1.39 | — |
| `shield_a.glb` | 방패 | 보라 문장 방패 | 방패형(히터) 보라 판 + 리벳 장식 | #5c0f6c #691674 | 354 | 15.3 KB | 0.98 | 세트 내 유일한 채도 높은 보라 방패 |
| `shield_b.glb` | 방패 | 적흑 문장 방패 | 방패형 히터 — 좌우 적/흑 2분할 문장 + 은회 테 | #594f46 #6e161c #0c1011 | 368 | 16.1 KB | 1.32 | — |
| `shield_c.glb` | 방패 | 석재 블록 방패 | 직사각에 가까운 회색 석재/철판 블록 방패 + 리벳 | #655b51 #5a5149 | 584 | 23.9 KB | 1.33 | — |
| `spear_a.glb` | 창 | 강철 창 | 잎사귀 강철 창끝 + 띠 장식 자루 | #5b5148 #736659 | 1216 | 40.5 KB | 3.14 | — |
| `staff_a.glb` | 지팡이 | 목제 지팡이 | 곧은 갈색 나무 지팡이 + 청회색 감개 | #712e04 #833604 | 500 | 19.5 KB | 2.15 | — |
| `staff_b.glb` | 지팡이 | 황금 수정 지팡이 | 황금 결정 머리 + 푸른 깃 장식 + 나무 자루 | #8c6934 #732d03 #6c5329 | 664 | 26.9 KB | 2.32 | — |
| `sword_a.glb` | 검 | 보랏빛 마검 | 검신 전체가 보라색으로 빛나는 마검 + 금 가드 | #560d67 #49095a | 292 | 14.4 KB | 1.77 | 세트 내 유일한 보라 검신 |
| `sword_b.glb` | 검 | 강철 한손검 | 은회색 직선 검신 + 갈색 그립 | #564c43 #352e28 | 460 | 19.0 KB | 1.79 | — |
| `sword_c.glb` | 검 | 곡도(사브르) | 위로 굽은 은회색 검신 + 붉은 갈색 그립 | #423a32 #544c44 | 349 | 16.7 KB | 2.13 | — |
| `sword_d.glb` | 검 | 세검(레이피어) | 가늘고 긴 은회색 검신 + 조개 가드 | #5a5046 #64584c | 730 | 23.0 KB | 2.04 | — |
| `sword_e.glb` | 검 | 양손 대검 | 긴 은회색 검신 + 황금 십자 가드 + 갈색 그립 | #584e45 #3b342e | 616 | 25.1 KB | 3.25 | — |
| `wand_a.glb` | 완드 | 황금 수정 완드 | 황금 결정 끝 + 푸른 깃 장식 + 짧은 나무 손잡이 | #926d36 #514f4b #6d552a | 442 | 18.6 KB | 1.16 | — |

### 4-3. Quaternius Ultimate RPG Pack (106) — `assets/models/weapons/rpg_items_pack/`

| 파일 | 카테고리 | 이름 | 실루엣 | 주색상 | 트라이앵글 | 용량 | 최대변(월드) | 비고 |
|---|---|---|---|---|---|---|---|---|
| `Armor_Black.glb` | 방어구 | 흑철 뿔 갑옷 | 검은 흉갑 + 양어깨 뿔 장식 | #030303 | 1040 | 57.7 KB | 1.54 | 아이콘 대비 거의 검정 — 밝은 조명/rim 필요 |
| `Armor_Golden.glb` | 방어구 | 황금 뿔 갑옷 | 금빛 흉갑 + 양어깨 뿔 장식 | #c69a45 | 1040 | 56.7 KB | 1.54 | — |
| `Armor_Leather.glb` | 방어구 | 가죽 흉갑 | 민소매 갈색 가죽 흉갑 | #7a5b45 | 288 | 17.0 KB | 0.97 | — |
| `Armor_Metal.glb` | 방어구 | 철제 흉갑 | 회색 철제 판금 흉갑 | #8f8f83 | 584 | 32.7 KB | 1.43 | — |
| `Armor_Metal2.glb` | 방어구 | 중철제 흉갑 | 어두운 철제 판금 흉갑 + 어깨 장갑 | #959197 | 704 | 39.0 KB | 1.54 | — |
| `Arrow.glb` | 화살 | 화살(흑철 촉) | 검붉은 자루 + 어두운 강철 촉 | #7b5550 | 224 | 16.4 KB | 1.46 | — |
| `Arrow_Golden.glb` | 화살 | 황금 화살 | 황금 촉 + 어두운 자루 | #c69a45 | 224 | 14.4 KB | 1.46 | — |
| `Axe_Double.glb` | 도끼 | 쌍날 도끼(흑철) | 양쪽 큰 날 + 어두운 강철 검은빛 도끼 | #3b3d54 | 1556 | 82.3 KB | 2.15 | — |
| `Axe_Double_Golden.glb` | 도끼 | 쌍날 도끼(황금) | 양쪽 큰 날 + 황금 도끼머리 | #c69a45 | 1556 | 82.3 KB | 2.15 | — |
| `Axe_small.glb` | 도끼 | 손도끼(흑철) | 외날 어두운 강철 도끼 | #3b3d54 | 966 | 53.3 KB | 1.57 | — |
| `Axe_small_Golden.glb` | 도끼 | 손도끼(황금) | 외날 황금 도끼 | #c69a45 | 966 | 53.3 KB | 1.57 | — |
| `Backpack.glb` | 가방 | 모험가 배낭 | 뚜껑·버클 달린 갈색 가죽 배낭 | #7a5b45 | 3960 | 212.0 KB | 1.07 | — |
| `Bag.glb` | 가방 | 가죽 가방 | 버클 달린 둥근 갈색 가방 | #7a5b45 | 1232 | 68.7 KB | 0.80 | — |
| `Bone.glb` | 기타 | 뼈 | 양끝이 갈라진 갈색 뼈다귀 | #b9aa8b | 304 | 16.8 KB | 1.02 | — |
| `Book1_Closed.glb` | 책 | 민자 갈색 책(닫힘) | 갈색 표지 + 베이지 책장 — 장식 없음 | #6b3a34 | 284 | 17.0 KB | 0.80 | — |
| `Book1_Open.glb` | 책 | 민자 갈색 책(펼침) | 펼친 책 — 베이지 책장 | #8f8560 | 464 | 24.6 KB | 0.87 | — |
| `Book2_Closed.glb` | 책 | 금테 갈색 책(닫힘) | 갈색 표지 + 금테 테두리 | #6b3a34 | 332 | 20.8 KB | 0.80 | — |
| `Book2_Open.glb` | 책 | 금테 갈색 책(펼침) | 펼친 책 + 금테 | #8f8560 | 592 | 34.2 KB | 0.93 | — |
| `Book3_Closed.glb` | 책 | 금장식 두꺼운 책(닫힘) | 짙은 갈색 두꺼운 표지 + 금 장식 + 은빛 책장 | #6b3a34 | 1060 | 60.2 KB | 0.81 | — |
| `Book3_Open.glb` | 책 | 금장식 두꺼운 책(펼침) | 펼친 두꺼운 책 | #8f8560 | 520 | 28.4 KB | 0.88 | — |
| `Book4_Closed.glb` | 책 | 남색 마도서(닫힘) | 남청색 표지 + 금 장식 | #2e4b52 | 668 | 39.5 KB | 0.81 | — |
| `Book4_Open.glb` | 책 | 남색 마도서(펼침) | 펼친 남색 책 | #8f8560 | 472 | 26.4 KB | 0.92 | — |
| `Bow_Golden.glb` | 활 | 황금 목궁 | 금빛 곡궁(소형) | #c69a45 | 776 | 44.4 KB | 2.17 | — |
| `Bow_Wooden.glb` | 활 | 목제 곡궁 | 어두운 갈색 곡궁(소형) | #5c4a3c | 660 | 38.2 KB | 1.97 | — |
| `Chalice.glb` | 기타 | 황금 성배 | 금빛 잔 — 넓은 입·굽다리 | #c69a45 | 380 | 21.5 KB | 0.75 | — |
| `Chest_Closed.glb` | 상자 | 보물 상자(닫힘) | 짙은 갈색 나무 상자 + 강철 띠 | #7a4a2e | 1728 | 94.5 KB | 0.95 | — |
| `Chest_Ingots.glb` | 상자 | 금괴 상자(열림) | 열린 상자에 금괴 더미 | #c69a45 | 2344 | 128.1 KB | 1.15 | — |
| `Chest_Open.glb` | 상자 | 보물 상자(열림) | 뚜껑 열린 빈 상자 | #7a4a2e | 1696 | 92.9 KB | 1.15 | — |
| `ChickenLeg.glb` | 기타 | 닭다리 | 구운 닭다리 | #b07840 | 288 | 17.9 KB | 1.03 | — |
| `Coin.glb` | 화폐 | 금화 | 민자 금화 | #c69a45 | 396 | 21.8 KB | 0.74 | — |
| `Coin_Skull.glb` | 화폐 | 해골 문양 금화 | 해골 무늬 금화 | #c69a45 | 568 | 30.5 KB | 0.74 | — |
| `Coin_Star.glb` | 화폐 | 별 문양 금화 | 별 무늬 금화 | #c69a45 | 452 | 24.7 KB | 0.74 | — |
| `Crown.glb` | 기타 | 황금 왕관 | 뾰족한 황금 왕관 | #c69a45 | 592 | 32.9 KB | 0.83 | — |
| `Crown2.glb` | 기타 | 보석 왕관 | 황금 왕관 + 붉은 보석 | #c69a45 | 840 | 46.5 KB | 0.89 | — |
| `Crystal1.glb` | 수정 | 보라 수정 | 길쭉한 6각 보라 수정 기둥 | #5f48c8 | 44 | 5.1 KB | 0.76 | — |
| `Crystal1_Damaged.glb` | 수정 | 보라 수정(손상) | 금 간 보라 수정 기둥 | #5f48c8 | 120 | 7.8 KB | 0.77 | — |
| `Crystal2.glb` | 수정 | 자홍 수정 | 긴 자홍(마젠타) 수정 | #c42a97 | 116 | 10.0 KB | 0.90 | — |
| `Crystal2_Damaged.glb` | 수정 | 자홍 수정(손상) | 금 간 자홍 수정 | #c42a97 | 72 | 7.1 KB | 0.90 | — |
| `Crystal3.glb` | 수정 | 초록 수정 | 마름모 초록 수정 | #3fb847 | 12 | 3.0 KB | 0.77 | — |
| `Crystal3_Damaged.glb` | 수정 | 초록 수정(손상) | 금 간 초록 수정 | #3fb847 | 96 | 8.8 KB | 0.79 | — |
| `Crystal4.glb` | 수정 | 붉은 수정 | 둥근 붉은 수정 덩어리 | #e03127 | 30 | 3.9 KB | 0.50 | — |
| `Crystal5.glb` | 수정 | 청록 수정 | 청록 보석(둥글·각진) | #3fc493 | 22 | 2.9 KB | 0.63 | — |
| `Crystal5_Damaged.glb` | 수정 | 청록 수정(손상) | 금 간 청록 보석 | #3fc493 | 82 | 6.1 KB | 0.63 | — |
| `Dagger.glb` | 단검 | 흑철 단검 | 어두운 강철 곡선 단검 | #3a3d52 | 726 | 41.8 KB | 1.39 | — |
| `Dagger_Golden.glb` | 단검 | 황금 단검 | 황금 검신 단검 | #c69a45 | 726 | 41.8 KB | 1.39 | — |
| `Dart.glb` | 투척 | 다트(흑철) | 깃 달린 투척 화살 — 어두운 촉 | #7b5550 | 224 | 16.4 KB | 0.72 | — |
| `Dart_Golden.glb` | 투척 | 다트(황금) | 깃 달린 투척 화살 — 황금 촉 | #c69a45 | 224 | 14.4 KB | 0.72 | — |
| `FishBone.glb` | 기타 | 생선 가시 | 갈비뼈가 드러난 생선 뼈 | #b9aa8b | 588 | 32.3 KB | 0.92 | — |
| `Glove.glb` | 장갑 | 가죽 장갑 | 갈색 가죽 장갑 한 짝 | #7a5b45 | 456 | 39.8 KB | 0.96 | — |
| `Gold_Ingots.glb` | 기타 | 금괴 더미 | 쌓아 올린 황금 주괴 | #c69a45 | 648 | 35.8 KB | 0.72 | — |
| `Hammer_Double.glb` | 망치 | 양두 망치(흑철) | 양두 어두운 철 망치 | #525a7a | 1918 | 103.4 KB | 2.53 | — |
| `Hammer_Double_Golden.glb` | 망치 | 양두 망치(황금) | 양두 황금 망치 | #c69a45 | 1918 | 103.5 KB | 2.53 | — |
| `Heart.glb` | 기타 | 하트 | 붉은 하트 | #e03127 | 576 | 32.0 KB | 0.80 | — |
| `Heart_Broken.glb` | 기타 | 깨진 하트 | 금 간 붉은 하트 | #e03127 | 664 | 36.8 KB | 0.84 | — |
| `Heart_Half.glb` | 기타 | 반쪽 하트 | 반쪽 붉은 하트 | #e03127 | 332 | 19.2 KB | 0.65 | — |
| `Key1.glb` | 기타 | 열쇠 1 | 갈색 고리 열쇠 | #7a5b45 | 284 | 16.6 KB | 0.87 | — |
| `Key2.glb` | 기타 | 열쇠 2 | 갈색 열쇠(둥근 머리) | #7a5b45 | 512 | 28.5 KB | 0.99 | — |
| `Key3.glb` | 기타 | 열쇠 3 | 회색 강철 열쇠 | #8f8f83 | 744 | 40.8 KB | 1.09 | — |
| `Key4.glb` | 기타 | 황금 열쇠 | 황금 열쇠 | #c69a45 | 688 | 37.9 KB | 1.01 | — |
| `Mineral.glb` | 수정 | 분홍 수정 클러스터 | 검은 바닥에서 뻗은 분홍 수정 다발 | #c42a97 | 896 | 88.3 KB | 0.59 | — |
| `Necklace1.glb` | 목걸이 | 금 목걸이(보라) | 가는 금 사슬 + 보라 보석 | #c69a45 | 792 | 58.3 KB | 0.96 | — |
| `Necklace2.glb` | 목걸이 | 금 목걸이(빨강) | 가는 금 사슬 + 빨간 보석 | #c69a45 | 834 | 47.4 KB | 1.01 | — |
| `Necklace3.glb` | 목걸이 | 금 목걸이(청록) | 가는 금 사슬 + 청록 보석 | #c69a45 | 824 | 60.5 KB | 1.01 | — |
| `Padlock.glb` | 기타 | 자물쇠 | 검은 자물쇠 | #2a2a2a | 584 | 33.1 KB | 0.97 | — |
| `Parchment.glb` | 기타 | 양피지 | 말려진 갈색 양피지 두루마리 | #b0a07e | 592 | 32.2 KB | 0.92 | — |
| `Potion10_Empty.glb` | 포션 | 물약 10 (빈 병) | 마름모형 작은 병 — 빈 유리병 | #d9d9d9 | 372 | 18.3 KB | 0.77 | GLB 재질은 회색 유리만 — 액체 없음 |
| `Potion10_Filled.glb` | 포션 | 물약 10 (채움·Cyan) | 마름모형 작은 병 — 액체 Cyan | #26c6da | 404 | 21.5 KB | 0.77 | GLB baseColor 회색(0.8) → 액체 재질 이름 Liquid_Cyan로 런타임 틴트 필요 |
| `Potion11_Empty.glb` | 포션 | 물약 11 (빈 병) | 마름모형 작은 병 II — 빈 유리병 | #d9d9d9 | 420 | 21.6 KB | 0.94 | GLB 재질은 회색 유리만 — 액체 없음 |
| `Potion11_Filled.glb` | 포션 | 물약 11 (채움·Cyan) | 마름모형 작은 병 II — 액체 Cyan | #26c6da | 452 | 24.8 KB | 0.94 | GLB baseColor 회색(0.8) → 액체 재질 이름 Liquid_Cyan로 런타임 틴트 필요 |
| `Potion1_Empty.glb` | 포션 | 물약 1 (빈 병) | 둥근 항아리형 — 빈 유리병 | #d9d9d9 | 1328 | 31.7 KB | 0.96 | GLB 재질은 회색 유리만 — 액체 없음 |
| `Potion1_Filled.glb` | 포션 | 물약 1 (채움·Red) | 둥근 항아리형 — 액체 Red | #e53935 | 1470 | 36.5 KB | 0.96 | GLB baseColor 회색(0.8) → 액체 재질 이름 Liquid_Red로 런타임 틴트 필요 |
| `Potion2_Empty.glb` | 포션 | 물약 2 (빈 병) | 배 모양 플라스크 — 빈 유리병 | #d9d9d9 | 1584 | 30.6 KB | 1.22 | GLB 재질은 회색 유리만 — 액체 없음 |
| `Potion2_Filled.glb` | 포션 | 물약 2 (채움·Yellow) | 배 모양 플라스크 — 액체 Yellow | #fdd835 | 1822 | 36.2 KB | 1.22 | GLB baseColor 회색(0.8) → 액체 재질 이름 Liquid_Yellow로 런타임 틴트 필요 |
| `Potion3_Empty.glb` | 포션 | 물약 3 (빈 병) | 굵은 목 목이 있는 둥근 병 — 빈 유리병 | #d9d9d9 | 1584 | 30.6 KB | 1.22 | GLB 재질은 회색 유리만 — 액체 없음 |
| `Potion3_Filled.glb` | 포션 | 물약 3 (채움·Green) | 굵은 목 목이 있는 둥근 병 — 액체 Green | #43a047 | 1982 | 39.0 KB | 1.22 | GLB baseColor 회색(0.8) → 액체 재질 이름 Liquid_Green로 런타임 틴트 필요 |
| `Potion4_Empty.glb` | 포션 | 물약 4 (빈 병) | 역삼각 플라스크 — 빈 유리병 | #d9d9d9 | 1584 | 30.6 KB | 1.24 | GLB 재질은 회색 유리만 — 액체 없음 |
| `Potion4_Filled.glb` | 포션 | 물약 4 (채움·Magenta) | 역삼각 플라스크 — 액체 Magenta | #d81b60 | 1854 | 36.8 KB | 1.24 | GLB baseColor 회색(0.8) → 액체 재질 이름 Liquid_Magenta로 런타임 틴트 필요 |
| `Potion5_Empty.glb` | 포션 | 물약 5 (빈 병) | 이중 구형 플라스크 — 빈 유리병 | #d9d9d9 | 1840 | 35.1 KB | 1.23 | GLB 재질은 회색 유리만 — 액체 없음 |
| `Potion5_Filled.glb` | 포션 | 물약 5 (채움·Cyan) | 이중 구형 플라스크 — 액체 Cyan | #26c6da | 2142 | 41.5 KB | 1.23 | GLB baseColor 회색(0.8) → 액체 재질 이름 Liquid_Cyan로 런타임 틴트 필요 |
| `Potion6_Empty.glb` | 포션 | 물약 6 (빈 병) | 뾰족한 탑형 긴 병 — 빈 유리병 | #d9d9d9 | 2352 | 44.1 KB | 1.50 | GLB 재질은 회색 유리만 — 액체 없음 |
| `Potion6_Filled.glb` | 포션 | 물약 6 (채움·Red) | 뾰족한 탑형 긴 병 — 액체 Red | #e53935 | 2878 | 54.8 KB | 1.50 | GLB baseColor 회색(0.8) → 액체 재질 이름 Liquid_Red로 런타임 틴트 필요 |
| `Potion7_Empty.glb` | 포션 | 물약 7 (빈 병) | 가늘고 긴 목의 원추 플라스크 — 빈 유리병 | #d9d9d9 | 1328 | 26.1 KB | 1.51 | GLB 재질은 회색 유리만 — 액체 없음 |
| `Potion7_Filled.glb` | 포션 | 물약 7 (채움·Yellow) | 가늘고 긴 목의 원추 플라스크 — 액체 Yellow | #fdd835 | 1662 | 33.4 KB | 1.51 | GLB baseColor 회색(0.8) → 액체 재질 이름 Liquid_Yellow로 런타임 틴트 필요 |
| `Potion8_Empty.glb` | 포션 | 물약 8 (빈 병) | 종 모양 넓은 바닥 플라스크 — 빈 유리병 | #d9d9d9 | 1328 | 26.1 KB | 0.70 | GLB 재질은 회색 유리만 — 액체 없음 |
| `Potion8_Filled.glb` | 포션 | 물약 8 (채움·Magenta) | 종 모양 넓은 바닥 플라스크 — 액체 Magenta | #d81b60 | 1662 | 33.4 KB | 0.70 | GLB baseColor 회색(0.8) → 액체 재질 이름 Liquid_Magenta로 런타임 틴트 필요 |
| `Potion9_Empty.glb` | 포션 | 물약 9 (빈 병) | 납작한 둥근 병 — 빈 유리병 | #d9d9d9 | 1472 | 28.6 KB | 1.29 | GLB 재질은 회색 유리만 — 액체 없음 |
| `Potion9_Filled.glb` | 포션 | 물약 9 (채움·Green) | 납작한 둥근 병 — 액체 Green | #43a047 | 1678 | 33.3 KB | 1.29 | GLB baseColor 회색(0.8) → 액체 재질 이름 Liquid_Green로 런타임 틴트 필요 |
| `Pouch.glb` | 가방 | 주머니 | 갈색 가죽 주머니 | #6b3a2c | 414 | 24.2 KB | 0.55 | — |
| `Ring1.glb` | 반지 | 금 반지(민자) | 민자 금 반지 | #c69a45 | 150 | 12.1 KB | 0.66 | — |
| `Ring2.glb` | 반지 | 금 반지 II | 굵은 금 반지 | #c69a45 | 216 | 13.0 KB | 0.68 | — |
| `Ring3.glb` | 반지 | 홍보석 반지 | 금 반지 + 붉은 보석 | #e03127 | 286 | 17.0 KB | 0.80 | — |
| `Ring4.glb` | 반지 | 청록보석 반지 | 금 반지 + 청록 보석 2개 | #3fc493 | 384 | 29.7 KB | 0.77 | — |
| `Ring5.glb` | 반지 | 보랏빛 보석 반지 | 금 반지 + 보랏빛 보석 | #5f48c8 | 386 | 29.8 KB | 0.77 | — |
| `Ring6.glb` | 반지 | 초록보석 반지 | 금 반지 + 초록 보석 | #3fb847 | 325 | 19.8 KB | 0.80 | — |
| `Ring7.glb` | 반지 | 흑철 반지 | 어두운 청흑 반지 | #1c3b42 | 270 | 16.9 KB | 0.65 | — |
| `Scroll.glb` | 기타 | 두루마리 | 묶은 갈색 두루마리(붉은 띠) | #a08a5c | 956 | 53.1 KB | 1.48 | — |
| `Skull.glb` | 기타 | 해골 | 사람 해골 머리 | #b9aa8b | 336 | 19.9 KB | 0.76 | — |
| `Skull2.glb` | 기타 | 해골 + 뼈 | 해골 + 엇갈린 뼈 | #b9aa8b | 1664 | 89.4 KB | 0.93 | — |
| `Snowflake1.glb` | 기타 | 눈결정(청록) | 청록 눈결정 | #3fc493 | 668 | 36.5 KB | 0.90 | — |
| `Snowflake2.glb` | 기타 | 눈결정(청록) II | 청록 눈결정(변형) | #3fc493 | 380 | 21.5 KB | 0.90 | — |
| `Snowflake3.glb` | 기타 | 눈결정(청록) III | 청록 눈결정(변형) | #3fc493 | 1504 | 81.0 KB | 0.88 | — |
| `Star.glb` | 기타 | 별 | 황금 별 | #c69a45 | 220 | 13.2 KB | 0.93 | — |
| `Sword.glb` | 검 | 흑철 한손검 | 어두운 강철 직선 검 | #3a3d52 | 872 | 46.1 KB | 2.30 | — |
| `Sword_Golden.glb` | 검 | 황금 한손검 | 황금 직선 검 | #c69a45 | 872 | 46.1 KB | 2.30 | — |
| `Sword_big.glb` | 검 | 흑철 대검 | 어두운 강철 양손 대검 | #3a3d52 | 830 | 48.9 KB | 2.73 | — |
| `Sword_big_Golden.glb` | 검 | 황금 대검 | 황금 양손 대검 | #c69a45 | 830 | 48.9 KB | 2.73 | — |

## 5. 12클래스 × w0/w1/w2/s0/s1 매핑 제안 (60슬롯, `main` `?v=132` 기준)

> 기준: `js/petland-v95.js` `EQUIP_ART`·`WEAPON_TIER_KO`·`OFFHAND_NAMES`(main `a5deb7ff5c`), `js/petland-hero.js`·`js/petland-v96-characters.js` 기본 무기명.
> **일치도** = 기존 치비 아이콘(`assets/icons/chibi/128/<icon>.png`)의 실루엣·주색과 배정 GLB 모델의 실루엣·주색 비교 — `높음`(실루엣+색 일치) / `중간`(같은 계열이나 색·장식 차이) / `불일치`(형태가 다른 대체 또는 모델 없음).

| 슬롯 | 장비명 | 치비 아이콘 | 배정 3D GLB | 모델 실루엣 / 주색상 | 일치도 | 비고 |
|---|---|---|---|---|---|---|
| **knight** `w0` | 낡은 철검 | `sword` | `medieval_weapons_pack/Sword.glb` | 직선 강철 검신 + 십자 가드 + 갈색 그립 / #7f7f75 #654430 | 🟢 높음 | 직선 강철 한손검 실루엣 일치. 아이콘은 밝은 은색·모델은 어두운 강철 톤 |
| **knight** `w1` | 단단한 롱소드 | `longsword` | `kaykit_weapon_bits/sword_e.glb` | 긴 은회색 검신 + 황금 십자 가드 + 갈색 그립 / #584e45 #3b342e | 🟢 높음 | 은색 양손 장검+황금 십자 가드 — 실루엣·색 모두 일치 |
| **knight** `w2` | 드래곤 블레이드 | `dragon_blade` | `medieval_weapons_pack/Sword_Golden.glb` | 검신·가드·폼멜 전체 금빛 장식 검 / #b4a564 #d0be73 | 🟡 중간 | 금색 검 일치, 불꽃 없음 → 주황 emissive(#ff7a1a) 권장 |
| **knight** `s0` | 나무 원형 방패 | `round_shield` | `medieval_weapons_pack/Shield_Round.glb` | 원형 갈색 나무 판 + 강철 테 + 중앙 철제 보스 / #654430 #959aa0 | 🟢 높음 | 원형 갈색 나무판+강철 테+중앙 보스 1:1 |
| **knight** `s1` | 강철 기사 투구 | `knight_helmet` | **(없음)** | — | 🔴 불일치 | 투구 GLB 없음(세트 전체에 투구 0) — Armor_Metal로 대체해도 형태 불일치. v133에서 golden_armor로 변경 시 rpg Armor_Golden(중간) |
| **barbarian** `w0` | 견습생 도끼 | `battle_axe` | `kaykit_weapon_bits/axe_a.glb` | 양쪽으로 퍼진 회색 강철 쌍날 + 갈색/청회색 감개 자루 / #544f48 #702d03 #4b6f7a | 🟢 높음 | 회색 쌍날 도끼+갈색 자루 — 아이콘과 실루엣·색 일치 |
| **barbarian** `w1` | 전투 도끼 | `axe` | `medieval_weapons_pack/Axe_Small.glb` | 작은 외날 도끼 + 짧은 갈색 자루 / #7f7f75 #654430 | 🟢 높음 | 외날 손도끼+갈색 자루 일치(대안 medieval Axe.glb) |
| **barbarian** `w2` | 전설의 할버드 | `halberd` | `kaykit_weapon_bits/halberd.glb` | 강철 도끼날 + 위로 솟은 창끝 + 긴 자루 / #554e46 #4d443b | 🟢 높음 | 강철 도끼날+창끝 미늘창 1:1 |
| **barbarian** `s0` | 가죽 목제 방패 | `round_shield` | `medieval_weapons_pack/Shield_Round_2.glb` | 원형 목제 방패 — 갈색/강철 체크무늬 판 + 강철 테 / #654430 #a4a8b0 | 🟢 높음 | 원형 목제 방패(체크무늬), knight s0와 차별화 |
| **barbarian** `s1` | 룬 문양 방패 | `tower_shield` | `kaykit_weapon_bits/shield_c.glb` | 직사각에 가까운 회색 석재/철판 블록 방패 + 리벳 / #655b51 #5a5149 | 🟡 중간 | 회색 석재/철판 블록 방패 — 직사각 타워 실드 아이콘과 재질·비율 차이 |
| **mage** `w0` | 낡은 마법봉 | `magic_staff` | `kaykit_weapon_bits/staff_a.glb` | 곧은 갈색 나무 지팡이 + 청회색 감개 / #712e04 #833604 | 🟡 중간 | 낡은 목제 지팡이 실루엣. 아이콘은 금 소용돌이+붉은 보주로 색·장식 불일치 |
| **mage** `w1` | 얼음 수정 마법봉 | `ice_wand` | `kaykit_weapon_bits/wand_a.glb` | 황금 결정 끝 + 푸른 깃 장식 + 짧은 나무 손잡이 / #926d36 #514f4b #6d552a | 🟡 중간 | 수정 팁 완드 실루엣 일치, 색 금색↔얼음파랑 → 청록 emissive 권장 |
| **mage** `w2` | 불사조 지팡이 | `phoenix_staff` | `kaykit_weapon_bits/staff_b.glb` | 황금 결정 머리 + 푸른 깃 장식 + 나무 자루 / #8c6934 #732d03 #6c5329 | 🟡 중간 | 황금 결정 장식 지팡이, 불사조 조형 없음 → 주황 emissive 권장 |
| **mage** `s0` | 마력 수정 | `crystal_orb` | `rpg_items_pack/Crystal1.glb` | 길쭉한 6각 보라 수정 기둥 / #5f48c8 | 🟡 중간 | 보랏빛 수정 기둥 — 아이콘은 푸른 수정 구슬(색 계열 유사·형태 차이) |
| **mage** `s1` | 별빛 수정 | `mythic_gem` | `rpg_items_pack/Mineral.glb` | 검은 바닥에서 뻗은 분홍 수정 다발 / #c42a97 | 🟡 중간 | 분홍 수정 클러스터 — 다발 실루엣 유사, 무지개빛 아님 |
| **rogue** `w0` | 낡은 쌍단검 | `dual_daggers` | `kaykit_weapon_bits/dagger_a.glb` | 은회색 잎사귀형 검신 + 청회색 손잡이 / #554d45 #443c36 | 🟢 높음 | 은회색 잎사귀 단검 — 2개 인스턴스 교차 배치(쌍단검)로 아이콘과 일치 |
| **rogue** `w1` | 곡도 단검 | `scimitar` | `kaykit_weapon_bits/dagger_b.glb` | 굽은 은회색 검신 + 장식 가드 + 갈색 손잡이 / #857a6c #797064 | 🟢 높음 | 굽은 검신+장식 가드 — 곡도 아이콘과 일치 |
| **rogue** `w2` | 전설의 레이피어 | `rapier` | `kaykit_weapon_bits/sword_d.glb` | 가늘고 긴 은회색 검신 + 조개 가드 / #5a5046 #64584c | 🟢 높음 | 가늘고 긴 세검+조개 가드 1:1 |
| **rogue** `s0` | 독묻은 단검 | `throwing_knife` | `medieval_weapons_pack/Dagger_2.glb` | 직선 강철 단검 + 황금 십자 가드 / #7f7f75 #b4a564 | 🟡 중간 | 직선 금가드 단검 — 쿠나이 아이콘과 형태 차이 |
| **rogue** `s1` | 그림자 보조검 | `dagger` | `medieval_weapons_pack/Dagger.glb` | 어두운 강철 곡선 단검 + 갈색 손잡이 / #7f7f75 #654430 | 🟢 높음 | 어두운 곡선 단검 — 아이콘의 어두운 단검 톤과 일치 |
| **ranger** `w0` | 낡은 목제 석궁 | `crossbow` | `medieval_weapons_pack/Bow_Wooden.glb` | 갈색 목제 곡궁 + 흰 시위 / #654430 #d1d1d1 | 🟡 중간 | 석궁 GLB 없음(활만 존재) — 목제 활로 대체, 실루엣은 석궁과 다름 |
| **ranger** `w1` | 긴 장궁 | `longbow` | `medieval_weapons_pack/Bow_Wooden2.glb` | 갈색 목제 곡궁(굽음 변형) / #654430 #d1d1d1 | 🟢 높음 | 갈색 목제 장궁 — 실루엣·색 일치 |
| **ranger** `w2` | 천둥 활 | `thunder_bow` | `medieval_weapons_pack/Bow_Golden.glb` | 금빛 장식 활 + 흰 시위 / #b4a564 #d0be73 | 🟢 높음 | 금색 장식 활 — 번개 이펙트는 emissive로 보완 |
| **ranger** `s0` | 화살통 | `quiver_of_arrows` | **(없음)** | — | 🔴 불일치 | 화살통 GLB 없음(rpg Arrow 단품뿐) — 기존 아이콘 유지 또는 v134에서 화살통 GLB 추가 확보 필요 |
| **ranger** `s1` | 바람의 망토 | `cape` | **(없음)** | — | 🔴 불일치 | 망토 GLB 없음 |
| **paladin** `w0` | 성스러운 망치 | `warhammer` | `medieval_weapons_pack/Hammer_Double.glb` | 양쪽에 큰 강철 타격면이 달린 장병 망치 / #7f7f75 #654430 | 🟢 높음 | 양두 대형 강철 망치+갈색 자루 — 실루엣·색 일치 |
| **paladin** `w1` | 성스러운 철퇴 | `mace` | `kaykit_weapon_bits/hammer_b.glb` | 둥근 강철 구에 가시가 박힌 메이스 + 갈색 자루 / #554f48 #71655a | 🟢 높음 | 가시 박힌 구형 메이스 — 아이콘과 1:1 |
| **paladin** `w2` | 전설의 도리깨 | `flail` | `kaykit_weapon_bits/hammer_c.glb` | 자루 상부에 가시 고리 여러 겹이 달린 철퇴 / #712d05 #66594d | 🟡 중간 | 가시 철퇴 곤봉 — 사슬 도리깨 아이콘과 체인 유무 차이 |
| **paladin** `s0` | 성광 방패 | `kite_shield` | `kaykit_weapon_bits/shield_b.glb` | 방패형 히터 — 좌우 적/흑 2분할 문장 + 은회 테 / #594f46 #6e161c #0c1011 | 🟡 중간 | 적/흑 문장+은 테 히터 — 아이콘은 은청 카이트+금 십자가 |
| **paladin** `s1` | 태양의 방패 | `emerald_shield` | `medieval_weapons_pack/Shield_Celtic_Golden.glb` | 방패형(히터) 청록 판 + 금장 테두리 + 중앙 초록 보석 / #83adb4 #b4a564 #4fb46d | 🟢 높음 | 청록 판+금장+초록 보석 — 에메랄드 실드 아이콘과 일치 |
| **ninja** `w0` | 그림자 약탈 단검 | `katana` | `kaykit_weapon_bits/sword_c.glb` | 위로 굽은 은회색 검신 + 붉은 갈색 그립 / #423a32 #544c44 | 🟢 높음 | 굽은 은색 곡도+붉은 갈색 그립 — 카타나 아이콘과 일치 |
| **ninja** `w1` | 그림자 수리검 | `throwing_knife` | `kaykit_weapon_bits/dagger_a.glb` | 은회색 잎사귀형 검신 + 청회색 손잡이 / #554d45 #443c36 | 🟡 중간 | 짧은 단검 — 수리검(사각 별) 형태 없음, 투척 회전 연출로 보완 |
| **ninja** `w2` | 연옥 바람총 | `blowgun` | `kaykit_weapon_bits/staff_a.glb` | 곧은 갈색 나무 지팡이 + 청회색 감개 / #712e04 #833604 | 🟡 중간 | 가는 목제 장대로 대체 — 대나무 관·다트 아님 |
| **ninja** `s0` | 보조 수리검 | `throwing_knife` | `rpg_items_pack/Dart.glb` | 깃 달린 투척 화살 — 어두운 촉 / #7b5550 | 🟡 중간 | 깃 달린 투척 다트 — 쿠나이 아이콘과 형태 차이 |
| **ninja** `s1` | 월영 두건 | `cloak` | **(없음)** | — | 🔴 불일치 | 두건/망토 GLB 없음 |
| **witch** `w0` | 별빛 빗자루 | `magic_wand` | `kaykit_weapon_bits/staff_a.glb` | 곧은 갈색 나무 지팡이 + 청회색 감개 / #712e04 #833604 | 🟡 중간 | 긴 목제 자루(빗자루 대용) — 보라 완드 아이콘과 형태·색 차이 |
| **witch** `w1` | 번개 마법봉 | `lightning_rod` | `kaykit_weapon_bits/wand_a.glb` | 황금 결정 끝 + 푸른 깃 장식 + 짧은 나무 손잡이 / #926d36 #514f4b #6d552a | 🟡 중간 | 수정 팁 완드 — 강철 막대+번개 아이콘과 차이, 청백 emissive 권장 |
| **witch** `w2` | 별빛 화염 지팡이 | `fire_staff` | `kaykit_weapon_bits/staff_b.glb` | 황금 결정 머리 + 푸른 깃 장식 + 나무 자루 / #8c6934 #732d03 #6c5329 | 🟡 중간 | 황금 수정 지팡이 — 불꽃 없음, 주황 emissive 권장 |
| **witch** `s0` | 마법 부적 | `amulet` | `rpg_items_pack/Necklace2.glb` | 가는 금 사슬 + 빨간 보석 / #c69a45 | 🟢 높음 | 금 사슬+빨간 보석 — 금 아뮬렛(붉은 보석) 아이콘과 일치 |
| **witch** `s1` | 별빛 마도서 | `spell_tome` | `rpg_items_pack/Book4_Closed.glb` | 남청색 표지 + 금 장식 / #2e4b52 | 🟡 중간 | 남청색 마도서 — 갈색+금 룬 책 아이콘과 색 차이 |
| **blackknight** `w0` | 심연의 대검 | `longsword` | `medieval_weapons_pack/Sword_Big.glb` | 길고 넓은 양손 대검 / #7f7f75 #654430 | 🟡 중간 | 양손 대검 실루엣 일치 — 모델은 어두운 강철, 아이콘은 밝은 은색 |
| **blackknight** `w1` | 심연의 낫 | `war_scythe` | `medieval_weapons_pack/Scythe.glb` | 검은 강철 낫날 + 구불구불한 어두운 나무 자루 / #2c2625 #654430 | 🟢 높음 | 어두운 강철 대낫+구불 자루 — 실루엣·색 일치 |
| **blackknight** `w2` | 심연의 서리창 | `frost_spear` | `medieval_weapons_pack/Spear.glb` | 긴 갈색 자루 + 강철 잎사귀 창끝 (전체 길이 9.7유닛) / #654430 #7f7f75 | 🟡 중간 | 강철 창 실루엣 일치 — 얼음 파랑 없음, 청록 emissive 권장 |
| **blackknight** `s0` | 흑철 방패 | `tower_shield` | `medieval_weapons_pack/Shield_Heater_2.glb` | 어두운 강철 테두리 + 짙은 갈색 판 히터 실드 / #7f7f75 #4c4340 | 🟡 중간 | 흑철 테 히터 방패 — 아이콘은 직사각 타워 실드 |
| **blackknight** `s1` | 심연의 흉갑 | `chest_plate_armor` | `rpg_items_pack/Armor_Black.glb` | 검은 흉갑 + 양어깨 뿔 장식 / #030303 | 🟡 중간 | 검은 뿔 갑옷 — 은청 판금 아이콘과 색·뿔 차이 |
| **vampire** `w0` | 붉은 발톱 | `gauntlets` | `kaykit_weapon_bits/fistweapon_b_stacked.glb` | fistweapon_b 양손(겹침) 배열 / #5b5045 #38312a | 🟡 중간 | 가시 발톱 건틀릿 한 쌍 — 강철 건틀릿 아이콘과 재질 차이 |
| **vampire** `w1` | 핏빛 팔보호대 | `bracers` | `rpg_items_pack/Glove.glb` | 갈색 가죽 장갑 한 짝 / #7a5b45 | 🟡 중간 | 가죽 장갑 — 강철 팔보호대 아이콘과 재질 차이 |
| **vampire** `w2` | 혈월 단검 | `dagger` | `medieval_weapons_pack/Dagger.glb` | 어두운 강철 곡선 단검 + 갈색 손잡이 / #7f7f75 #654430 | 🟢 높음 | 어두운 곡선 단검 — 붉은 날개 가드 아이콘과 톤 일치(rogue s1과 동일 모델) |
| **vampire** `s0` | 혈석 | `magic_ring` | `rpg_items_pack/Ring5.glb` | 금 반지 + 보랏빛 보석 / #5f48c8 | 🟢 높음 | 금 반지+보랏빛 보석 — 금 반지+파란 보석 아이콘과 유사 |
| **vampire** `s1` | 붉은 달 엘릭서 | `mana_elixir` | `rpg_items_pack/Potion1_Filled.glb` | 둥근 항아리형 — 액체 Red / #e53935 | 🟡 중간 | 둥근 병 형태 일치. 액체 Red 틴트 필요, 아이콘은 파란 액체 |
| **druid** `w0` | 고대 자연 지팡이 | `magic_staff` | `kaykit_weapon_bits/staff_b.glb` | 황금 결정 머리 + 푸른 깃 장식 + 나무 자루 / #8c6934 #732d03 #6c5329 | 🟡 중간 | 황금 수정 지팡이 — 금장 지팡이 아이콘과 색 일치, 자연 장식 없음 |
| **druid** `w1` | 대지의 창 | `spear` | `kaykit_weapon_bits/spear_a.glb` | 잎사귀 강철 창끝 + 띠 장식 자루 / #5b5148 #736659 | 🟢 높음 | 강철 창끝+띠 자루 — 창 아이콘과 일치 |
| **druid** `w2` | 세계수 수정구 | `crystal_orb` | `rpg_items_pack/Crystal3.glb` | 마름모 초록 수정 / #3fb847 | 🟡 중간 | 초록 마름모 수정 — 푸른 수정구 아이콘과 형태·색 차이(자연 초록 의도) |
| **druid** `s0` | 나뭇잎 관 | `guard_helmet` | `rpg_items_pack/Crown.glb` | 뾰족한 황금 왕관 / #c69a45 | 🔴 불일치 | 이파리 관 없음 → 금관 대체. 아이콘은 날개 강철 투구 |
| **druid** `s1` | 고대 숲의 띠 | `belt` | **(없음)** | — | 🔴 불일치 | 벨트/띠 GLB 없음 |
| **cleric** `w0` | 축복의 홀 | `spell_tome` | `kaykit_weapon_bits/staff_b.glb` | 황금 결정 머리 + 푸른 깃 장식 + 나무 자루 / #8c6934 #732d03 #6c5329 | 🔴 불일치 | 아이콘 자체가 책(spell_tome)이라 3D 홀(지팡이)과 근본 불일치 → v134에서 GLB 렌더 아이콘 교체 권장 |
| **cleric** `w1` | 축복의 마법봉 | `magic_wand` | `kaykit_weapon_bits/wand_a.glb` | 황금 결정 끝 + 푸른 깃 장식 + 짧은 나무 손잡이 / #926d36 #514f4b #6d552a | 🟡 중간 | 수정 완드 — 보라 완드 아이콘과 색 차이 |
| **cleric** `w2` | 천상의 성서 | `spell_tome` | `rpg_items_pack/Book2_Closed.glb` | 갈색 표지 + 금테 테두리 / #6b3a34 | 🟢 높음 | 갈색+금테 책 — 금 룬 책 아이콘과 일치 |
| **cleric** `s0` | 기도서 | `spell_tome` | `rpg_items_pack/Book1_Closed.glb` | 갈색 표지 + 베이지 책장 — 장식 없음 / #6b3a34 | 🟢 높음 | 민자 갈색 책 — 아이콘과 일치 |
| **cleric** `s1` | 축복의 성서 | `spell_tome` | `rpg_items_pack/Book3_Closed.glb` | 짙은 갈색 두꺼운 표지 + 금 장식 + 은빛 책장 / #6b3a34 | 🟢 높음 | 금장식 두꺼운 갈색 책 — 아이콘과 일치 |

### 5-1. 일치도 집계

| 구분 | 🟢 높음 | 🟡 중간 | 🔴 불일치 | 합계 |
|---|---|---|---|---|
| 전체 60슬롯(w0~w2·s0·s1) | 25 | 28 | 7 | 60 |
| 무기만 36슬롯(w0·w1·w2) | 17 | 18 | 1 | 36 |

- **모델 자체가 없는 5슬롯**: `knight_s1`(강철 기사 투구) · `ranger_s0`(화살통) · `ranger_s1`(바람의 망토) · `ninja_s1`(월영 두건) · `druid_s1`(고대 숲의 띠) — 3팩에 투구·화살통·망토·두건·벨트 GLB가 없다. 이 5개는 기존 아이콘 유지 또는 별도 CC0 확보가 필요하다.
- **불일치 7슬롯 = 모델 없음 5 + 어긋난 대체 1 + 아이콘 불일치 1**: 모델 없음 5개(`knight_s1` 투구·`ranger_s0` 화살통·`ranger_s1` 망토·`ninja_s1` 두건·`druid_s1` 띠), `druid_s0`는 이파리 관 대신 금관(`Crown`), `cleric_w0`은 아이콘 자체가 책(`spell_tome`)이라 3D 홀과 무관 → `cleric_w0`은 §6의 GLB 렌더 아이콘 교체로 해소.
- **높음 25 / 중간 28**: 중간 대부분은 ①금색·불꽃·얼음·번개 같은 속성 이펙트가 모델에 없어 emissive로 보완하면 되는 경우, ②강철 vs 금색 팔레트 차이. 실제 실루엣이 어긋나는 진짜 불일치는 소수.

### 5-2. `v133` 병렬 브랜치 변경 8슬롯 (`dev/v133-deploy`, 작업 중 기준 — 합칠 때 재확인)

| 슬롯 | v133 새 장비명 | 새 아이콘 | 배정 GLB | 일치도 | 비고 |
|---|---|---|---|---|---|
| `knight_s1` | 영웅의 황금 갑옷 | `golden_armor` | `rpg_items_pack/Armor_Golden.glb` | 🟡 중간 | 금빛 판금 갑옷 — 아이콘은 뿔 없음·푸른 보석 장식 |
| `barbarian_s1` | 불사조 방패 | `phoenix_shield` | `kaykit_weapon_bits/shield_b.glb` | 🟡 중간 | 적/흑 문장 방패(붉은 불꽃 색 계열). 금빛 불사조 문장은 없음 — Shield_Celtic_Golden(금장)도 대안 |
| `rogue_w2` | 바람 쌍단검 | `wind_dagger` | `kaykit_weapon_bits/dagger_a.glb` | 🟡 중간 | 은색 단검 2개 교차 배치 — 아이콘은 청록 바람 날, 청록 emissive 권장 |
| `ranger_s1` | 하늘 날개 부츠 | `wing_boots` | **(없음)** | 🔴 불일치 | 부츠 GLB 없음 |
| `paladin_w2` | 성스러운 망치 | `holy_hammer` | `rpg_items_pack/Hammer_Double_Golden.glb` | 🟢 높음 | 황금 양두 망치 — 금빛 성스러운 망치 아이콘과 일치, 금백 emissive 권장 |
| `witch_w2` | 별 마법봉 | `star_wand` | `kaykit_weapon_bits/wand_a.glb` | 🟡 중간 | 황금 수정 완드 — 별 모양 머리·분홍 리본은 없음 |
| `blackknight_w1` | 심연의 낫 | `shadow_scythe` | `medieval_weapons_pack/Scythe.glb` | 🟢 높음 | 어두운 대낫 — 청록 보랏빛 아이콘과 어두운 톤 일치 |
| `vampire_s0` | 천사 반지 | `angel_ring` | `rpg_items_pack/Ring4.glb` | 🟡 중간 | 금 반지+청록 보석 — 날개 장식 없음 |

## 6. 아이콘 100% 일치 — `GLB → 128×128 투명 PNG` 직접 렌더 계획 (`?v=134` 통합용)

> 승철님 지시 *"아이콘이 무기랑 매칭 되어야해 디자인이"* — 치비 아이콘을 GLB에서 뽑은 썸네일로 바꾸면 가방·버튼 아이콘과 손에 든 3D 무기가 **같은 모델·같은 색으로 100% 일치**한다. 아래는 통합 담당이 바로 구현할 수 있게 정리한 렌더 사양·카메라 각도·모델 목록이다.

### 6-1. 렌더러 사양

- **엔진**: 이미 로드된 `lib/three.min.js`(r149) + `lib/GLTFLoader.js` — 추가 라이브러리 0.
- **WebGLRenderer**: `{alpha:true, antialias:true, preserveDrawingBuffer:true}`, `setSize(256,256)`로 2배 슈퍼샘플 렌더 후 128로 다운스케일(또는 `setPixelRatio(2)`), `setClearColor(0x000000, 0)`, `outputEncoding = THREE.sRGBEncoding`, `toneMapping = THREE.NoToneMapping`(원색 보존).
- **정규화**: `Box3().setFromObject(model)` → 중심을 원점으로, `scale = 1.0 / maxDim` (모델이 화면의 ~84% 차지, 여백 8%). 카메라 `PerspectiveCamera(26, 1, 0.01, 50)`, 거리 `≈ 4.97` 고정 후 카테고리별 yaw·pitch·roll 적용.
- **조명**: `HemisphereLight(0xffffff, 0x8a97a8, 0.95)` + `DirectionalLight(0xffffff, 1.15)` (카메라 기준 우상단 45°) + 뒤쪽 rim `DirectionalLight(0xbcd4ff, 0.35)`. `Armor_Black`만 rim 1.4배.
- **출력**: `canvas.toDataURL("image/png")` → `assets/icons/weapons3d/128/<cls>_<slot>.png` 55장(+256 사이즈 55장). 알파 bbox가 캔버스 60~88%인지·코너 4점 alpha=0인지 자동 검증.
- ⚠️ 헤드리스(SwiftShader)는 빈 프레임·검은 바닥 아티팩트 이력이 있으므로 **실제 GPU 브라우저에서 1회 생성해 PNG를 커밋**(런타임 부담 0, 실기기 동일 렌더).

### 6-2. 카테고리별 추천 카메라 각도

| 카테고리 | yaw(°Y) | pitch(°X) | roll(°Z) | 이유 |
|---|---|---|---|---|
| 검 | 45 | 8 | -38 | 긴 칼날이 정사각형 대각선을 채우도록 45° 사선 + −38° 기울임, 검신 정면이 카메라를 향함 |
| 단검 | 42 | 8 | -36 | 검과 동일하되 짧아 중앙 정렬 |
| 도끼 | 40 | 10 | -32 | 날면이 보이도록 40° 회전, 자루는 대각선 |
| 망치 | 40 | 10 | -32 | 머리 타격면이 3/4로 보이는 각 |
| 창 | 45 | 6 | -42 | 전체 길이를 대각선으로 최대 활용 |
| 지팡이 | 40 | 8 | -36 | 머리 장식이 정면을 향하도록 |
| 완드 | 40 | 8 | -34 | 지팡이와 동일 |
| 낫 | 35 | 10 | -30 | 낫날 곡선이 좌상단을 향하는 방향 |
| 활 | 0 | 0 | 0 | 정면(활시위면) — Bow_Golden/Wooden은 세로 활(높이 5.4)·KayKit bow는 가로 활(폭 1.9) → KayKit은 roll -90°로 세워 통일 |
| 방패 | 22 | 6 | 0 | 약간 측면으로 두께가 보이게 |
| 포션 | 28 | 16 | 0 | 3/4 위 시점으로 병 형태 + 액체 보이게 |
| 책 | 30 | 20 | 0 | 표지가 보이는 3/4 위 시점 |
| 반지 | 35 | 28 | 0 | 보석이 보이는 위쪽 3/4 |
| 수정 | 25 | 14 | 0 | 각면이 고르게 보이는 각 |
| 화살 | 45 | 5 | -40 | 대각선 배치(세로 모델) |
| 방어구 | 22 | 10 | 0 | 정면 3/4 |
| 목걸이 | 20 | 12 | 0 | 정면 |
| 장갑 | 30 | 16 | 0 | 3/4 위 |

### 6-3. 렌더 대상 모델 목록 (55장)

| 슬롯 | 장비명 | GLB | 출력 PNG |
|---|---|---|---|
| `knight_w0` | 낡은 철검 | `medieval_weapons_pack/Sword.glb` | `assets/icons/weapons3d/128/knight_w0.png` |
| `knight_w1` | 단단한 롱소드 | `kaykit_weapon_bits/sword_e.glb` | `assets/icons/weapons3d/128/knight_w1.png` |
| `knight_w2` | 드래곤 블레이드 | `medieval_weapons_pack/Sword_Golden.glb` | `assets/icons/weapons3d/128/knight_w2.png` |
| `knight_s0` | 나무 원형 방패 | `medieval_weapons_pack/Shield_Round.glb` | `assets/icons/weapons3d/128/knight_s0.png` |
| `barbarian_w0` | 견습생 도끼 | `kaykit_weapon_bits/axe_a.glb` | `assets/icons/weapons3d/128/barbarian_w0.png` |
| `barbarian_w1` | 전투 도끼 | `medieval_weapons_pack/Axe_Small.glb` | `assets/icons/weapons3d/128/barbarian_w1.png` |
| `barbarian_w2` | 전설의 할버드 | `kaykit_weapon_bits/halberd.glb` | `assets/icons/weapons3d/128/barbarian_w2.png` |
| `barbarian_s0` | 가죽 목제 방패 | `medieval_weapons_pack/Shield_Round_2.glb` | `assets/icons/weapons3d/128/barbarian_s0.png` |
| `barbarian_s1` | 룬 문양 방패 | `kaykit_weapon_bits/shield_c.glb` | `assets/icons/weapons3d/128/barbarian_s1.png` |
| `mage_w0` | 낡은 마법봉 | `kaykit_weapon_bits/staff_a.glb` | `assets/icons/weapons3d/128/mage_w0.png` |
| `mage_w1` | 얼음 수정 마법봉 | `kaykit_weapon_bits/wand_a.glb` | `assets/icons/weapons3d/128/mage_w1.png` |
| `mage_w2` | 불사조 지팡이 | `kaykit_weapon_bits/staff_b.glb` | `assets/icons/weapons3d/128/mage_w2.png` |
| `mage_s0` | 마력 수정 | `rpg_items_pack/Crystal1.glb` | `assets/icons/weapons3d/128/mage_s0.png` |
| `mage_s1` | 별빛 수정 | `rpg_items_pack/Mineral.glb` | `assets/icons/weapons3d/128/mage_s1.png` |
| `rogue_w0` | 낡은 쌍단검 | `kaykit_weapon_bits/dagger_a.glb` | `assets/icons/weapons3d/128/rogue_w0.png` |
| `rogue_w1` | 곡도 단검 | `kaykit_weapon_bits/dagger_b.glb` | `assets/icons/weapons3d/128/rogue_w1.png` |
| `rogue_w2` | 전설의 레이피어 | `kaykit_weapon_bits/sword_d.glb` | `assets/icons/weapons3d/128/rogue_w2.png` |
| `rogue_s0` | 독묻은 단검 | `medieval_weapons_pack/Dagger_2.glb` | `assets/icons/weapons3d/128/rogue_s0.png` |
| `rogue_s1` | 그림자 보조검 | `medieval_weapons_pack/Dagger.glb` | `assets/icons/weapons3d/128/rogue_s1.png` |
| `ranger_w0` | 낡은 목제 석궁 | `medieval_weapons_pack/Bow_Wooden.glb` | `assets/icons/weapons3d/128/ranger_w0.png` |
| `ranger_w1` | 긴 장궁 | `medieval_weapons_pack/Bow_Wooden2.glb` | `assets/icons/weapons3d/128/ranger_w1.png` |
| `ranger_w2` | 천둥 활 | `medieval_weapons_pack/Bow_Golden.glb` | `assets/icons/weapons3d/128/ranger_w2.png` |
| `paladin_w0` | 성스러운 망치 | `medieval_weapons_pack/Hammer_Double.glb` | `assets/icons/weapons3d/128/paladin_w0.png` |
| `paladin_w1` | 성스러운 철퇴 | `kaykit_weapon_bits/hammer_b.glb` | `assets/icons/weapons3d/128/paladin_w1.png` |
| `paladin_w2` | 전설의 도리깨 | `kaykit_weapon_bits/hammer_c.glb` | `assets/icons/weapons3d/128/paladin_w2.png` |
| `paladin_s0` | 성광 방패 | `kaykit_weapon_bits/shield_b.glb` | `assets/icons/weapons3d/128/paladin_s0.png` |
| `paladin_s1` | 태양의 방패 | `medieval_weapons_pack/Shield_Celtic_Golden.glb` | `assets/icons/weapons3d/128/paladin_s1.png` |
| `ninja_w0` | 그림자 약탈 단검 | `kaykit_weapon_bits/sword_c.glb` | `assets/icons/weapons3d/128/ninja_w0.png` |
| `ninja_w1` | 그림자 수리검 | `kaykit_weapon_bits/dagger_a.glb` | `assets/icons/weapons3d/128/ninja_w1.png` |
| `ninja_w2` | 연옥 바람총 | `kaykit_weapon_bits/staff_a.glb` | `assets/icons/weapons3d/128/ninja_w2.png` |
| `ninja_s0` | 보조 수리검 | `rpg_items_pack/Dart.glb` | `assets/icons/weapons3d/128/ninja_s0.png` |
| `witch_w0` | 별빛 빗자루 | `kaykit_weapon_bits/staff_a.glb` | `assets/icons/weapons3d/128/witch_w0.png` |
| `witch_w1` | 번개 마법봉 | `kaykit_weapon_bits/wand_a.glb` | `assets/icons/weapons3d/128/witch_w1.png` |
| `witch_w2` | 별빛 화염 지팡이 | `kaykit_weapon_bits/staff_b.glb` | `assets/icons/weapons3d/128/witch_w2.png` |
| `witch_s0` | 마법 부적 | `rpg_items_pack/Necklace2.glb` | `assets/icons/weapons3d/128/witch_s0.png` |
| `witch_s1` | 별빛 마도서 | `rpg_items_pack/Book4_Closed.glb` | `assets/icons/weapons3d/128/witch_s1.png` |
| `blackknight_w0` | 심연의 대검 | `medieval_weapons_pack/Sword_Big.glb` | `assets/icons/weapons3d/128/blackknight_w0.png` |
| `blackknight_w1` | 심연의 낫 | `medieval_weapons_pack/Scythe.glb` | `assets/icons/weapons3d/128/blackknight_w1.png` |
| `blackknight_w2` | 심연의 서리창 | `medieval_weapons_pack/Spear.glb` | `assets/icons/weapons3d/128/blackknight_w2.png` |
| `blackknight_s0` | 흑철 방패 | `medieval_weapons_pack/Shield_Heater_2.glb` | `assets/icons/weapons3d/128/blackknight_s0.png` |
| `blackknight_s1` | 심연의 흉갑 | `rpg_items_pack/Armor_Black.glb` | `assets/icons/weapons3d/128/blackknight_s1.png` |
| `vampire_w0` | 붉은 발톱 | `kaykit_weapon_bits/fistweapon_b_stacked.glb` | `assets/icons/weapons3d/128/vampire_w0.png` |
| `vampire_w1` | 핏빛 팔보호대 | `rpg_items_pack/Glove.glb` | `assets/icons/weapons3d/128/vampire_w1.png` |
| `vampire_w2` | 혈월 단검 | `medieval_weapons_pack/Dagger.glb` | `assets/icons/weapons3d/128/vampire_w2.png` |
| `vampire_s0` | 혈석 | `rpg_items_pack/Ring5.glb` | `assets/icons/weapons3d/128/vampire_s0.png` |
| `vampire_s1` | 붉은 달 엘릭서 | `rpg_items_pack/Potion1_Filled.glb` | `assets/icons/weapons3d/128/vampire_s1.png` |
| `druid_w0` | 고대 자연 지팡이 | `kaykit_weapon_bits/staff_b.glb` | `assets/icons/weapons3d/128/druid_w0.png` |
| `druid_w1` | 대지의 창 | `kaykit_weapon_bits/spear_a.glb` | `assets/icons/weapons3d/128/druid_w1.png` |
| `druid_w2` | 세계수 수정구 | `rpg_items_pack/Crystal3.glb` | `assets/icons/weapons3d/128/druid_w2.png` |
| `druid_s0` | 나뭇잎 관 | `rpg_items_pack/Crown.glb` | `assets/icons/weapons3d/128/druid_s0.png` |
| `cleric_w0` | 축복의 홀 | `kaykit_weapon_bits/staff_b.glb` | `assets/icons/weapons3d/128/cleric_w0.png` |
| `cleric_w1` | 축복의 마법봉 | `kaykit_weapon_bits/wand_a.glb` | `assets/icons/weapons3d/128/cleric_w1.png` |
| `cleric_w2` | 천상의 성서 | `rpg_items_pack/Book2_Closed.glb` | `assets/icons/weapons3d/128/cleric_w2.png` |
| `cleric_s0` | 기도서 | `rpg_items_pack/Book1_Closed.glb` | `assets/icons/weapons3d/128/cleric_s0.png` |
| `cleric_s1` | 축복의 성서 | `rpg_items_pack/Book3_Closed.glb` | `assets/icons/weapons3d/128/cleric_s1.png` |

> 특수 처리: ①`rogue_w0`(쌍단검)·v133 `rogue_w2`(바람 쌍단검)은 같은 GLB 2개를 ±14° 교차·z 0.02 오프셋. ②물약 Filled는 렌더 전 `Liquid_*` 재질에 색 지정(Red `#e53935` / Yellow `#fdd835` / Green `#43a047` / Magenta `#d81b60` / Cyan `#26c6da`). ③KayKit `bow_a/b`(가로 1.9)는 roll −90°로 세워 Quaternius 활(세로 5.4)과 같은 방향으로 통일.

## 7. 구현 시 주의 (실측)

1. **물약 액체 색은 GLB에 없다** — `PotionN_Filled.glb`의 액체 재질은 이름(`Liquid_Red/Yellow/Green/Magenta/Cyan`)만 있고 `baseColorFactor`는 전부 회색(0.8). 런타임/렌더 시 재질 이름으로 틴트하지 않으면 22종 물약이 전부 회색으로 보인다. `Empty`는 액체 메시 자체가 없음.
2. **Quaternius 2팩은 텍스처 0 · 단색 재질** — `Steel #959aa0` `DarkSteel #7f7f75` `LightWood #795239` `DarkWood #654430` `Gold #b4a564` `LightGold #d0be73` `Red #a0343f` `LightBlue #83adb4` `Green #4fb46d` 등. Shader를 바꿀 필요 없이 표준 `MeshStandardMaterial` 그대로 렌더된다.
3. **KayKit 31종은 `EXT_texture_webp` + `KHR_mesh_quantization`** — 우리 `lib/GLTFLoader.js`(r149)에 두 확장 처리 코드가 모두 있어 추가 패치 없이 로드됨(확인). 텍스처는 WebP 1장(512² 아틀라스).
4. **스케일 단위가 제각각** — Quaternius 무기는 5~10유닛(검 5.45·창 9.72), rpg_items 0.6~2.3유닛, KayKit 1~3유닛. 캐릭터 손에 붙일 때 `suggestedScale = 목표 길이(m) / manifest.maxDim`(예: 검 1.1m → medieval Sword 0.20, KayKit sword_e 0.62). 피벗은 가드/손잡이 부근(검 y −0.8~+4.6).
5. **모두 정적 메시** — 애니메이션 0·스킨 0. 기존 `buildWeaponProp` 절차적 메시(`js/petland-hero.js`)를 GLB로 교체할 때 공격 모션(`WEAPON_MOTIONS`)과 lib.weapons 캐시 키만 맞추면 된다.
6. **3팩에 없는 유형**: 석궁·화살통·투구·망토/두건·벨트·부츠(날개)·이파리 관 — 5슬롯은 모델 없음. 필요 시 `rgpoly.dev/packs/medieval-weapons/`(CC0, mace·staff 포함 32종) 또는 KayKit Adventurers 2.0 `gear`(방패·화살통·석궁·투구 포함 가능)에서 추가 확보 후보.
7. **중복 파일명**: 팩별 폴더로 분리해 충돌 없음(`medieval_weapons_pack/Sword.glb` ↔ `rpg_items_pack/Sword.glb` ↔ `kaykit_weapon_bits/sword_b.glb`). `WEAPON_FILES`(구 `assets/weapons/` 6개)와는 다른 폴더라 기존 로딩에 영향 0.

## 8. 산출물 경로

- `assets/models/weapons/medieval_weapons_pack/*.glb` (24) · `rpg_items_pack/*.glb` (106) · `kaykit_weapon_bits/*.glb` (31)
- `assets/models/weapons/manifest.json` — 파일별 sha256·트라이앵글·용량·bbox·주색상 + 60슬롯 매핑(`classMapping`) + `v133Delta` + `iconRenderPlan`(각도·출력 55장)
- `assets/models/weapons/CREDITS.md` — 출처·라이선스·미러 경로
- `docs/WEAPONS-3D-CATALOG.md` — 이 문서


## 9. v141 — 마지막 4슬롯 60/60 완성 (기존 161 GLB ASM 조립·틴트, 새 에셋 0)

> `?v=149` 병렬 2 (`dev/pickle-v141-weapons-60-complete`) — `js/petland-v134-weapons3d.js` 의 `ASM` 맵 · `assets/models/weapons/manifest.json` `v141Delta` · 아이콘 4장 추가 렌더(§6-1 렌더러, headless Chromium WebGL) → **GLB 슬롯 60/60 · 1:1 3D 아이콘 60장 · 프로시저럴 폴백 0**.

| 슬롯 | 장비명 | 치비 아이콘(대체 전) | ASM 조립(기존 GLB 부품) | 틴트/리컬러 | 아이콘 카메라 rot (yaw, pitch, roll) | 일치도 |
|---|---|---|---|---|---|---|
| `ranger_s0` | 화살통 | `quiver_of_arrows` | `rpg_items_pack/Pouch.glb` 몸체 + `rpg_items_pack/Arrow.glb`×3 (s 0.76~0.78 · 183.44° 뒤집어 깃을 위로 · 부챗살 −17°~+16°) | Pouch `DarkRed→#d9a441`(금장 입구) · Arrow `DarkRed→#e8c98a`(깃) `LightWood→#8a5a34` | [14, 6, −24] | 🟢 높음 |
| `ranger_s1` | 하늘 날개 부츠 | `wing_boots` | `kaykit_weapon_bits/fistweapon_a_stacked.glb` (양손 건틀릿 한 쌍) | 텍스처 리컬러 `#58b6f0` (휘도 보존 luminance remap `0.38+0.80·l`) | [55, 25, −15] | 🟡 중간 |
| `ninja_s1` | 월영 두건 | `cloak` | `rpg_items_pack/Armor_Leather.glb` + `rpg_items_pack/Coin.glb`(s 0.24 · p [0, 0.05, 0.30] 금 브로치) | `Brown→#0a2e1c` 짙은 초록 | [16, 8, 0] | 🟡 중간 |
| `druid_s1` | 고대 숲의 띠 | `belt` | `rpg_items_pack/Ring1.glb`(X −65.89° 눕힘) + `rpg_items_pack/Coin.glb`(s 0.30 · p [0, −0.13, 0.33] 금 버클) | `Golden→#3a1c0c` 가죽 갈색 | [18, 0, 0] | 🟡 중간 |

- 4슬롯 모두 161종 팩에 단일 GLB가 없어(화살통·부츠·두건/망토·벨트) **기존 GLB 를 조립(ASM)하거나 틴트/리컬러 변형**으로 채웠다. 새 AI 이미지·새 GLB 파일 0개.
- 런타임(`js/petland-v134-weapons3d.js`): `ASM[slotId].parts` → `loadMany`(GLTFLoader 캐시) → `buildInstance` 가 부품별 `p`(위치)·`r`(도)·`s`(스케일)·`mat`(재질명→hex)·`rc`(텍스처 리컬러)를 적용하고 전체 bbox 를 `CAT.len` 으로 정규화. 아이콘 렌더 스크립트와 같은 수치·같은 리컬러 공식을 쓰므로 손에 든 3D 와 아이콘이 1:1.
- 카테고리 4종 추가: `화살통` len 0.42m · `신발` 0.40m · `망토` 0.52m · `허리띠` 0.34m.
- 결과: GLB 배정 **60/60(100%)** · 3D 아이콘 **60장**(128×128 RGBA) · 일치 **높음 25 / 중간 33 / 불일치 2**.
- 남은 불일치 2슬롯: `druid_s0`(이파리 관 대신 `Crown.glb` 금관) · `cleric_w0`(책 아이콘에 3D 홀 `staff_b.glb`).
- 검증: `node tests/v134-weapons-3d.test.js` → **ALL PASS 77** (GLB 60/60 · 3D 아이콘 60장 품질 게이트 · ASM 4슬롯 · manifest 161 불변 · `SAVE_KEY` 불변).

## 10. v142 — 마지막 불일치 2슬롯 해소 (60/60 · 불일치 0)

> `?v=149` 기반 병렬 4 (`dev/pickle-v142-weapons-zero-mismatch`, `main` 무접촉) — `js/petland-v134-weapons3d.js` 의 `ASM` 맵에 2슬롯 추가 · `assets/models/weapons/manifest.json` `v142Delta` · 아이콘 2장 재렌더(§6-1 렌더러, headless Chromium WebGL) → **GLB 슬롯 60/60 · 1:1 3D 아이콘 60장 · 불일치 0**.

| 슬롯 | 장비명 | v141까지(불일치 원인) | ASM 조립(기존 GLB 부품) | 틴트/리컬러 | 아이콘 카메라 rot (yaw, pitch, roll) | 일치도 |
|---|---|---|---|---|---|---|
| `druid_s0` | 나뭇잎 관 | `rpg_items_pack/Crown.glb` 금관 단독(치비 아이콘은 `guard_helmet` 투구) | `rpg_items_pack/Crown.glb`(관 몸체) + `rpg_items_pack/Crystal2.glb`×4(잎날 — 좌우 p [±0.30, 0.36, 0] · r [0, 0, ±40°] · s 0.34 / 가운데 p [±0.11, 0.46, 0.06] · r [0, 0, ±14°] · s 0.30) | Crown `Gold→#2a8440`(숲초록) · Crystal2 `Pink→#46a841`(좌우 잎)·`#5cbc4a`(가운데 잎) | [20, 8, 0] | 🟢 높음 |
| `cleric_w0` | 축복의 홀 | `kaykit_weapon_bits/staff_b.glb`(mage_w2·druid_w0와 동일한 파란 수정 지팡이 — 치비 아이콘은 `spell_tome` 책) | `kaykit_weapon_bits/staff_b.glb`(단독 · 전체 금빛 리컬러) | 텍스처 리컬러 `#ffe07a` (휘도 보존 luminance remap `0.38+0.80·l`) | [40, 8, −36] | 🟡 중간 |

- `druid_s0`: 금관(`Crown`)을 숲초록으로 틴트하고, 분홍 수정(`Crystal2`) 4장을 잎초록으로 틴트해 관 위에 잎날처럼 꽂아 **이파리 관(나뭇잎 관)** 으로 조립했다. 새 AI 이미지·새 GLB 0개.
- `cleric_w0`: `mage_w2`·`druid_w0`와 같은 `staff_b.glb`를 그대로 쓰면 아이콘·3D가 똑같아져 `불일치`로 남아 있었다. 텍스처를 금빛 `#ffe07a`로 리컬러해 **전체 금빛 홀(축복의 홀)** 로 차별화하고, 치비 책 아이콘(`spell_tome`) 대신 1:1 3D 렌더 아이콘으로 교체했다.
- 결과: GLB 배정 **60/60(100%)** · 3D 아이콘 **60장**(128×128 RGBA) · 일치 **높음 26 / 중간 34 / 불일치 0** (무기 36슬롯만: 높음 17 / 중간 19 / 불일치 0).
- 검증: `node tests/v134-weapons-3d.test.js` → **ALL PASS** (GLB 60/60 · 3D 아이콘 60장 품질 게이트 · ASM 6슬롯 · 불일치 0 · manifest 161 불변 · `SAVE_KEY` 불변).
- 재현 스크립트: `/workspace/scratch/v142-weapons/{specs_final.json, render_final.py, runtime_smoke.py, build_grid.py}` · 원본 512 렌더 `raw512/` · 이전(v141) 아이콘 `before/`.
