# 3D 무기·RPG 아이템 GLB — 출처 · 라이선스 (전부 CC0 1.0)

에셋 전용 브랜치 `dev/pickle-v134-weapons-3d-pack` (기준 `main` `a5deb7ff5c`, `?v=132`).
파일은 원본 GLB 바이트 그대로이며 재인코딩·압축하지 않았다. 상세 카탈로그·매핑·아이콘 렌더 계획은 `docs/WEAPONS-3D-CATALOG.md`, 기계 판독용은 같은 폴더 `manifest.json`.

## 1. Quaternius — Medieval Weapons Pack (Modular Weapons Pack) — 24 GLB
- 저작자: Quaternius — https://quaternius.com
- 라이선스: **CC0 1.0 Universal** (Public Domain Dedication) — https://creativecommons.org/publicdomain/zero/1.0/ · 상업 무료 · 출처 표기 의무 없음
- 공식 페이지: https://quaternius.com/packs/medievalweapons.html
- 확보 경로: 공개 GitHub 미러 `trebeljahr/quaternius-showcase` → `public/glb/medieval_weapons_pack/*.glb` (raw.githubusercontent.com, 2026-12-30)
- 라이선스 근거: 같은 저장소 `LICENSES.md` 26행 `| medieval_weapons_pack | Modular Weapons Pack | CC0-1.0 | https://quaternius.com/packs/medievalweapons.html |`
- 구성: Arrow · Axe · Axe_Double · Axe_Small · Bow_Evil/Golden/Wooden/Wooden2 · Claymore · Dagger · Dagger_2 · Hammer_Double/Small · Scythe · Shield_Celtic_Golden/Heater/Heater_2/Round/Round_2 · Spear · Sword · Sword_2 · Sword_Big · Sword_Golden
- 특징: 텍스처 0(재질별 단색 PBR), FBX2glTF v0.9.7 출력, FBX 스케일(×100) 포함.

## 2. Quaternius — Ultimate RPG Pack — 106 GLB
- 저작자: Quaternius — https://quaternius.com
- 라이선스: **CC0 1.0 Universal** — 상업 무료 · 출처 표기 의무 없음
- 공식 페이지: https://quaternius.com/packs/ultimaterpg.html
- 확보 경로: `trebeljahr/quaternius-showcase` → `public/glb/rpg_items_pack/*.glb` (2026-12-30)
- 라이선스 근거: `LICENSES.md` 36행 `| rpg_items_pack | Ultimate RPG Pack | CC0-1.0 | https://quaternius.com/packs/ultimaterpg.html |`
- 구성: 방어구 5 · 화살 2 · 도끼 4 · 가방 2 · 책 8 · 활 2 · 상자 3 · 수정 9 · 단검 2 · 다트 2 · 망치 2 · 반지 7 · 목걸이 3 · 물약 22(빈 병/채운 병 11쌍) · 검 4 · 열쇠 4 · 화폐/기타
- 주의: `PotionN_Filled.glb`의 액체 색은 재질 이름(`Liquid_Red/Yellow/Green/Magenta/Cyan`)에만 있고 `baseColorFactor`는 회색(0.8)이다 → 사용처에서 틴트 필요.

## 3. KayKit — Fantasy Weapons Bits 1.0 — 31 GLB
- 저작자: Kay Lousberg — https://kaylousberg.com
- 라이선스: **CC0 1.0 Universal** — itch.io 페이지 "Asset license: Creative Commons Zero v1.0 Universal" · "Free for personal and commercial use, no attribution required"
- 공식 페이지: https://kaylousberg.itch.io/fantasy-weapons-bits
- 확보 경로: npm `@v12-engine/assets@0.5.0`(라이선스 `Apache-2.0 AND CC0-1.0`) → `groups/weapon-bits/models/weapon-bits/*.glb` (jsDelivr CDN, 2026-12-30). 같은 패키지 `groups/weapon-bits/CREDITS.md`가 31파일 전부 `KayKit Fantasy Weapons Bits 1.0 — Kay Lousberg — CC0-1.0`로 명기.
- 변경점: 미러가 아틀라스 텍스처(1024²)를 512px WebP 1장으로 줄였다. 파일은 `EXT_texture_webp` + `KHR_mesh_quantization` 사용 — 프로젝트 `lib/GLTFLoader.js`(three r149)가 두 확장을 모두 지원함을 확인.
- 구성: arrow_a/b · axe_a/b/c · bow_a(_with_string)/bow_b(_with_string) · dagger_a/b · fistweapon_a/a_stacked/b/b_stacked · halberd · hammer_a/b/c · shield_a/b/c · spear_a · staff_a/b · sword_a/b/c/d/e · wand_a
- 용도: Quaternius 2팩에 없는 **지팡이·완드** 보충 + 손그림 카툰 질감(치비 아이콘과 가장 잘 어울림).

## 4. 합계
- **161 GLB · 6,513,508 바이트 (6.21 MB) · 트라이앵글 138,519 · 정적 메시(애니메이션 0)**
- 파일별 sha256·크기·트라이앵글·bbox·주색상은 `manifest.json`의 `files[]` 참조.
