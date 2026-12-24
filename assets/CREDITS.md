# 3D 모델 · 에셋 출처 및 라이선스 (전부 CC0 1.0 퍼블릭 도메인)

## 몬스터 11종 — Quaternius **Ultimate Monsters** (CC0)

애니메이션·컬러 텍스처가 포함된 버전을 CC0 공개 미러에서 받아 `assets/monsters/`에 저장했습니다.
(Papyszoo/CC0-Public-Domain-Models의 `packs/quaternius-ultimate-monsters` 원본은 정적·무채색 팔레트 UV 버전이라, 같은 CC0 Quaternius Ultimate Monsters의 애니메이션·컬러 GLB를 사용했습니다.)

| 파일 | 게임 이름 | 원본 파일 | 출처 |
|---|---|---|---|
| `orc.glb` | 오크 전사 | q_orc | Merliniky/legion-td (GitHub, assets/models) |
| `goblin.glb` | 숲의 고블린 | q_goblin | Merliniky/legion-td |
| `demon.glb` | 붉은 악마 | q_demon | Merliniky/legion-td |
| `yeti.glb` | 설원 예티 | q_yeti | Merliniky/legion-td |
| `giant.glb` | 바위 거인 | q_giant | Merliniky/legion-td |
| `ghost.glb` | 안개 유령 | q_ghost | Merliniky/legion-td |
| `wizard.glb` | 수상한 마법사 | q_wizard | Merliniky/legion-td |
| `dragon.glb` | 화염 드래곤 | q_dragon3 | Merliniky/legion-td |
| `zombie.glb` | 수상한 좀비 | q_zombie | Merliniky/legion-td |
| `cactus.glb` | 가시 선인장 | cactoro | AjayJasperJ/wondertail (GitHub, three_d/assets/models/creatures) |
| `mushroom.glb` | 버섯 몬스터 | mushnub | AjayJasperJ/wondertail |

각 모델의 애니메이션 클립(Idle / Walk / Run / Attack / Hit / Death 등)을 그대로 사용합니다.

## 영웅 4종 — **KayKit Adventurers** (CC0, Kay Lousberg)

`assets/heroes/` — `knight.glb`, `barbarian.glb`, `mage.glb`, `rogue_hooded.glb`
- 원본: KayKit Adventurers (CC0) · Papyszoo/CC0-Public-Domain-Models 미러
- 76개 클립 중 게임에 필요한 18개(Idle, Walking_A/B/C, Running_A, Jump_Start/Idle/Land, Dodge_Forward, 1H_Melee_Attack_*, 2H_Melee_Attack_Spin, Hit_A, Death_A, Cheer, Spellcast_Shoot, Interact)만 남기도록 `tools-fantasy3d/trim_glb.py`로 슬림화 (약 3.6MB → 1.1MB/개)

## v7.1 여성 영웅 4종 — Quaternius **Ultimate Modular Women Pack** (CC0)

`assets/heroes/` — `knight_f.glb`(medieval), `barbarian_f.glb`(adventurer), `mage_f.glb`(witch), `rogue_hooded_f.glb`(punk)
- 원본: Quaternius Ultimate Modular Women Pack (CC0 1.0) · Papyszoo/CC0-Public-Domain-Models 미러 (`packs/quaternius-ultimatemodularwomen`)
- 각 1.6~1.8MB, 24개 클립(Idle / Walk / Run / Roll / Sword_Slash / HitRecieve / Death / Wave 등)과 62본 리그, 재질 분리(Skin / Hair / 의상) 포함
- 타입 B(여성형) 선택 시 남성 모델 스케일 변경이 아니라 **별도 여성 GLB + 여성 리그 클립**으로 교체됩니다.

## 무기 6종 — Quaternius Fantasy Props / KayKit (CC0)

`assets/weapons/` — `sword_1handed.glb`, `sword_2handed.glb`, `axe_1handed.glb`, `axe_2handed.glb`, `staff.glb`, `dagger.glb`

## 중세 마을 · 자연 · 소품 75개 GLB (Quaternius / KayKit, CC0)

`assets/pack-1.js` ~ `pack-3.js` (base64 GLB JS 팩, 75개 모델 · 약 11MB)
- Medieval Village, Nature, Props 팩 — Papyszoo/CC0-Public-Domain-Models 미러 (CC0)
- 빌드 스크립트: `tools-fantasy3d/build_packs.py`, 매니페스트: `tools-fantasy3d/pack-manifest.json`

## 사운드

`assets/audio/CREDITS.md` 참고 — 전체 CC0 (OpenGameArt, Kenney, rubberduck).

## 라이브러리

- three.js r149 (MIT), PeerJS 1.5.4 (MIT)
