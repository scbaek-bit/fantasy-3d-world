# 몬스터 카탈로그 — Quaternius `Ultimate Monsters` (CC0 1.0)

> `?v=120` 병렬 트랙 `dev/pickle-v120-monster-pack` 산출물. 에셋 전용 브랜치(JS/CSS 무수정). 
> 승철님 지시 `#59515`·`#59518`("몹들도 너무 작고… 몹들 좀 새로운팩받아서… 다른걸로 어울리게 많이!! 대량!!") + `#59567`("지금 찾은팩 우리 펫도 저거로 다 바꾸자") 반영.

## 1. 한 줄 요약

- **40종 고유 캐릭터 · 100개 GLB** (풀 50 + 라이트 50) — **전부 스킨드 + 애니메이션 원본 보존**
- 분류: **Big 16종** (브롤러) · **Blob 17종** (귀여운 블롭/미니) · **Flying 17종** (비행)
- 용량: 풀 세트 **15.21 MB**(평균 ~304 KB/종) · 라이트 세트 **9.73 MB**(평균 ~195 KB/종) · 합계 **24.95 MB**
- 용도 제안(`suggestedRole`): **pet 10** · **mob 18** · **boss 10** · **flyer 12**
- 위치: `assets/models/monsters/{big,blob,flying}/<id>.glb` + `<id>_lite.glb` · 메타 `assets/models/monsters/manifest.json` · 커버 `assets/models/monsters/cover.jpg`
- 검증: Khronos glTF-Validator **100/100 파일 오류 0** (경고는 원본 Blender glTF 유래 `NODE_SKINNED_MESH_NON_ROOT`·`IMAGE_FEATURES_UNSUPPORTED` 뿐)

## 2. 출처 · 라이선스 (CC0 1.0 — 상업 무료)

- 팩: **Quaternius — Ultimate Monsters** (2022-10, "50 fully animated monsters")
- 공식: https://quaternius.com/packs/ultimatemonsters.html — 페이지에 CC0 1.0 링크 + "free to use in personal and commercial projects"
- Poly Pizza 번들: https://poly.pizza/bundle/Ultimate-Monsters-Bundle-5oyGWAmOB6 — "50 Monsters with attack, death, running, walking, and many more animations … Licence: Public Domain (CC0)"
- 저작자: Quaternius (https://quaternius.com) · 라이선스: **CC0 1.0 Universal** (https://creativecommons.org/publicdomain/zero/1.0/) · 출처 표기 의무 없음 · 상업 이용 가능
- **원본 확보 경로**: 공식 Google Drive 폴더(`18m4KpzpEzhC9wl7jzr6dUc0N8Jozr79C`)는 2026-12-30 조회 시 목록(Big/Blob/Flying → Blends·FBX·glTF·OBJ + Atlas_Monsters.png·License.txt)은 읽혔으나 파일 다운로드가 **"Google Drive - Quota exceeded"** 로 차단됨(대체 엔드포인트 동일). 대신 공개 GitHub 미러 **`mlflabs/brain`** 의 `assets/Ultimate Monsters/{Big,Blob,Flying}/glTF/*.gltf` 50개(원본 Blender 3.3 `Khronos glTF Blender I/O v1.7.33` · buffer + 9KB `Atlas_Monsters` PNG 임베드)를 받아 사용. `mPhpMaster/wavebreak-godot-game`·`Curio2560/cozy-space-game` 두 미러의 동일 파일 50개와 바이트 크기 100% 일치 확인.
- 참고: `Papyszoo/CC0-Public-Domain-Models` 의 `quaternius-ultimate-monsters` 는 40종 **정적(애니메이션·스킨 없음)** GLB 뿐이라 사용하지 않음(이름·미리보기 교차확인용).

## 3. 가공 · 파일 종류

| 종류 | 파일 | 내용 |
|---|---|---|
| **풀** | `<category>/<id>.glb` | 원본 클립 **전부**(Big 14 · Blob 9 · Flying 8) 보존 · 표준 glTF 2.0(확장 0) · `gltf-transform optimize`(압축/양자화 없이 리샘플·중복제거·prune만) · 펫·보스·연출용 |
| **라이트** | `<category>/<id>_lite.glb` | 모바일 60fps 기본 스폰용 — 핵심 클립만(아래) + `KHR_mesh_quantization`(three.js `GLTFLoader` 지원 확인: `lib/GLTFLoader.js` 에 존재) |

- 라이트 유지 클립
  - **Big**: `Idle` `Walk` `Run` `Punch`(공격) `Weapon`(무기 공격) `Death` `HitReact`
  - **Blob**: `Idle` `Walk` `Bite_Front`(공격) `Death` `HitRecieve`(피격) `Jump` `Dance`
  - **Flying**: `Flying_Idle` `Fast_Flying` `Headbutt`(공격) `Punch` `Death` `HitReact`
- 텍스처: 원본 `Atlas_Monsters` PNG(약 9KB) 임베드 **그대로** — 재인코딩 없음. 재질 1개(아틀라스 UV).
- 이름 규칙: `id = "<category>/<snake_case>"` (예 `big/blue_demon`, `flying/dragon_evolved`). `sourceName` 에 원본 파일명 기록(`BlueDemon`).

## 4. 애니메이션 의미 매핑 (`manifest.animMap`)

| 의미 | Big (14클립) | Blob (9클립) | Flying (8클립) |
|---|---|---|---|
| 대기 idle | `Idle` | `Idle` | `Flying_Idle` |
| 걷기 walk | `Walk` | `Walk` | `Flying_Idle` |
| 달리기 run | `Run` | `Walk` | `Fast_Flying` |
| 공격 attack | `Punch` | `Bite_Front` | `Headbutt` |
| 공격2 attackAlt | `Weapon` | — | `Punch` |
| 사망 death | `Death` | `Death` | `Death` |
| 피격 hit | `HitReact` | `HitRecieve` | `HitReact` |
| 점프 jump | `Jump` | `Jump` | — |
| 기타 | `Duck` `Wave` `Yes` `No` `Jump_Idle` `Jump_Land` | `Dance` `Yes` `No` | `Yes` `No` |

- ⚠️ **Blob 은 `Run`·`Jump` 일부만 있음(달리기는 `Walk`)**, **Flying 은 `Walk`/`Run` 대신 `Flying_Idle`/`Fast_Flying`** — 기존 `petland-wild-v93.js` 의 `pickClip([...])` 기준으로는 `Idle`·`Death` 는 바로 잡히고, `Running_A`/`Walking_A`/`Attack` 이름은 없으므로 위 `animMap` 이름으로 연결해야 한다.
- ⚠️ **`flying/demon`** 은 원본 파일에 `Flying_Idle` 클립 **1개만** 존재(미러 원본 그대로). 정지 비행 몹 전용 — 이동/공격 클립이 필요하면 `big/demon`(14클립)이나 다른 flying 으로 대체.

## 5. 높이 정규화 · 접지 (`manifest.heightPolicy`)

- `suggestedScale = targetHeight / full.height` (bbox Y 크기 기준) — `model.scale.setScalar(suggestedScale)`
- `groundOffsetY = -bbox.min.y * suggestedScale` — `model.position.y = groundOffsetY` 로 두면 최저 정점이 `y = 0` 에 정확히 접지
- 목표 키: **pet 1.0m · flyer 1.5m · mob(big) 2.2m · mob(blob) 1.4m · boss 2.8m(big/flying)·2.6m(blob)** — 기존 `petland-wild-v93.js` `ROLE_H = { warrior: 1.25, rogue: 1.08, archer: 1.05, boss: 1.9 }` 보다 크게 잡은 제안값(승철님 "몹들도 너무 작고" 반영).
- **비행형은 bbox.min.y > 0** (공중 부양 높이가 모델에 구워짐: 예 `flying/dragon` minY 1.60m). `groundOffsetY` 를 그대로 쓰면 지면에 내려앉으므로, 비행 고도는 `group.position.y = 원하는 고도(hoverM)` 로 따로 제어할 것.

## 6. `?v=120` 통합 예시 (three.js)

```js
// manifest.json 은 나중에 js/ 에서 fetch 하거나, 통합 시 상수로 옮겨도 됨
const rec = manifest.monsters.find(m => m.id === 'big/orc');
const gltf = await loader.loadAsync('assets/models/monsters/' + rec.lite.path.split('assets/models/monsters/')[1]); // 라이트(권장 기본)
// const gltf = await loader.loadAsync(rec.full.path);  // 풀(모든 클립)
const root = THREE.SkeletonUtils.clone(gltf.scene);
root.scale.setScalar(rec.suggestedScale);
root.position.y = rec.groundOffsetY;
const mixer = new THREE.AnimationMixer(root);
const byName = Object.fromEntries(gltf.animations.map(c => [c.name, c]));
const AM = manifest.animMap[rec.category];           // big | blob | flying
const idle = mixer.clipAction(byName[AM.idle]).play();
// 공격: byName[AM.attack] (LoopOnce, clampWhenFinished) · 사망: byName[AM.death] · 피격: byName[AM.hit]
// 달리기/걷기: byName[AM.run] / byName[AM.walk]
```

- 기존 펫(`assets/pets/*.glb`, 24종) 교체 시: `petland-data.js` 의 `D.PETS[key].file` 를 `assets/models/monsters/blob/<id>.glb` 로, `size`/스케일은 위 `suggestedScale` 사용. Blob 클립 이름은 `Idle`·`Walk`·`Bite_Front`·`Death`·`HitRecieve`·`Jump`·`Dance`·`Yes`·`No`.
- 기존 야생 몹(`petland-wild-v93.js` `REGION_ROSTER`) 교체 시: `makeSkel(srcKey,h)` 의 `pickClip` 목록에 `animMap` 이름들을 추가하거나 `W.ASSETS.monsters` 로더를 새로 추가. `big/*`(mob) · `flying/*`(flyer) · `*_evolved`/`*_king`/`*_demon`/`*_skull`(boss).

## 7. 용도 제안 요약

| 역할 | 수 | 해당 몬스터 |
|---|---|---|
| **pet** | 10 | `blob/birb`, `blob/cat`, `blob/chicken`, `blob/dog`, `blob/fish`, `blob/green_blob`, `blob/mushnub`, `blob/pigeon`, `blob/pink_blob`, `blob/wizard` |
| **mob** | 18 | `big/alien`, `big/birb`, `big/bunny`, `big/cactoro`, `big/dino`, `big/fish`, `big/frog`, `big/monkroose`, `big/ninja`, `big/orc`, `big/tribal`, `big/yeti`, `blob/alien`, `blob/cactoro`, `blob/green_spiky_blob`, `blob/ninja`, `blob/orc`, `blob/yeti` |
| **boss** | 10 | `big/blue_demon`, `big/demon`, `big/mushroom_king`, `big/orc_skull`, `blob/mushnub_evolved`, `flying/alpaking_evolved`, `flying/armabee_evolved`, `flying/dragon_evolved`, `flying/glub_evolved`, `flying/goleling_evolved` |
| **flyer** | 12 | `flying/alpaking`, `flying/armabee`, `flying/demon`, `flying/dragon`, `flying/ghost`, `flying/ghost_skull`, `flying/glub`, `flying/goleling`, `flying/hywirl`, `flying/pigeon`, `flying/squidle`, `flying/tribal` |

## 8. 전체 카탈로그

### 8.1 Big — 묵직한 브롤러 (16)

| id | 이름 | 역할 | 풀 KB | 라이트 KB | 삼각형 | 높이(m) | 클립(풀/라이트) | suggestedScale | groundOffsetY | 비고 |
|---|---|---|---:|---:|---:|---:|---|---:|---:|---|
| `big/alien` | 빅 에일리언 | mob | 580 | 349 | 7676 | 3.55 | 14/7 | 0.6202 | 0.0019 |  |
| `big/birb` | 빅 버브 | mob | 526 | 314 | 5704 | 3.33 | 14/7 | 0.6611 | 0.002 |  |
| `big/blue_demon` | 블루 데몬 | boss | 513 | 303 | 5800 | 2.84 | 14/7 | 0.9856 | 0.0069 |  |
| `big/bunny` | 빅 바니 | mob | 659 | 393 | 8284 | 3.44 | 14/7 | 0.6388 | 0.0026 |  |
| `big/cactoro` | 빅 캑토로 | mob | 553 | 331 | 6398 | 3.96 | 14/7 | 0.556 | 0.0017 |  |
| `big/demon` | 레드 데몬 | boss | 567 | 338 | 6712 | 3.12 | 14/7 | 0.8974 | 0.0135 |  |
| `big/dino` | 빅 디노 | mob | 517 | 309 | 5414 | 3.23 | 14/7 | 0.682 | 0.002 |  |
| `big/fish` | 빅 피시 | mob | 555 | 333 | 6854 | 3.75 | 14/7 | 0.5859 | 0.0018 |  |
| `big/frog` | 빅 프로그 | mob | 489 | 293 | 5016 | 2.69 | 14/7 | 0.8163 | 0.0122 |  |
| `big/monkroose` | 몽크루스 | mob | 532 | 318 | 5824 | 2.98 | 14/7 | 0.737 | 0.0022 |  |
| `big/mushroom_king` | 머시룸 킹 | boss | 528 | 317 | 6044 | 3.61 | 14/7 | 0.7758 | 0.0085 |  |
| `big/ninja` | 빅 닌자 | mob | 540 | 318 | 5964 | 3.02 | 14/7 | 0.7282 | 0.0102 |  |
| `big/orc` | 빅 오크 | mob | 579 | 347 | 7344 | 3.21 | 14/7 | 0.6856 | 0.0089 |  |
| `big/orc_skull` | 오크 스컬 | boss | 584 | 349 | 7364 | 3.27 | 14/7 | 0.8568 | 0.0111 |  |
| `big/tribal` | 트라이벌 | mob | 603 | 358 | 6620 | 3.93 | 14/7 | 0.5599 | -0.0022 |  |
| `big/yeti` | 빅 예티 | mob | 529 | 317 | 6094 | 2.83 | 14/7 | 0.7779 | 0.0086 | 설원 지역 보스 대체 후보 |

### 8.2 Blob — 귀여운 블롭·미니 (17)

| id | 이름 | 역할 | 풀 KB | 라이트 KB | 삼각형 | 높이(m) | 클립(풀/라이트) | suggestedScale | groundOffsetY | 비고 |
|---|---|---|---:|---:|---:|---:|---|---:|---:|---|
| `blob/alien` | 미니 에일리언 | mob | 121 | 80 | 2616 | 3.24 | 9/7 | 0.4317 | -0.0073 |  |
| `blob/birb` | 미니 버브 | pet | 160 | 102 | 3164 | 2.61 | 9/7 | 0.3828 | 0.0122 |  |
| `blob/cactoro` | 캑토로 블롭 | mob | 129 | 84 | 2388 | 3.57 | 9/7 | 0.3917 | 0.0 |  |
| `blob/cat` | 캣 | pet | 104 | 68 | 1772 | 1.94 | 9/7 | 0.5144 | 0.0098 |  |
| `blob/chicken` | 치킨 | pet | 132 | 86 | 2904 | 2.35 | 9/7 | 0.4261 | 0.0026 |  |
| `blob/dog` | 독 | pet | 79 | 53 | 1392 | 1.83 | 9/7 | 0.547 | 0.0104 |  |
| `blob/fish` | 피시 블롭 | pet | 150 | 99 | 3346 | 2.73 | 9/7 | 0.3662 | -0.0062 |  |
| `blob/green_blob` | 그린 블롭 | pet | 82 | 56 | 1520 | 1.85 | 9/7 | 0.5397 | 0.0065 |  |
| `blob/green_spiky_blob` | 스파이키 블롭 | mob | 206 | 132 | 4888 | 4.14 | 9/7 | 0.3379 | 0.0179 |  |
| `blob/mushnub` | 머쉬넙 | pet | 72 | 49 | 1248 | 3.30 | 9/7 | 0.3034 | 0.0155 |  |
| `blob/mushnub_evolved` | 머쉬넙 에볼브 | boss | 155 | 100 | 3072 | 4.41 | 9/7 | 0.5894 | 0.036 |  |
| `blob/ninja` | 닌자 블롭 | mob | 109 | 71 | 2160 | 3.01 | 9/7 | 0.465 | 0.1051 |  |
| `blob/orc` | 오크 블롭 | mob | 132 | 84 | 2296 | 2.35 | 9/7 | 0.5965 | 0.0036 |  |
| `blob/pigeon` | 피전 | pet | 106 | 70 | 2184 | 1.80 | 9/7 | 0.5549 | -0.0022 |  |
| `blob/pink_blob` | 핑크 블롭 | pet | 64 | 45 | 1030 | 2.01 | 9/7 | 0.4978 | 0.0383 |  |
| `blob/wizard` | 위자드 블롭 | pet | 93 | 62 | 1674 | 2.60 | 9/7 | 0.3845 | 0.0 |  |
| `blob/yeti` | 예티 블롭 | mob | 116 | 75 | 2136 | 2.44 | 9/7 | 0.5745 | 0.0132 |  |

### 8.3 Flying — 비행 몬스터 (17)

| id | 이름 | 역할 | 풀 KB | 라이트 KB | 삼각형 | 높이(m) | 클립(풀/라이트) | suggestedScale | groundOffsetY | 비고 |
|---|---|---|---:|---:|---:|---:|---|---:|---:|---|
| `flying/alpaking` | 알파킹 | flyer | 153 | 114 | 2508 | 2.14 | 8/6 | 0.7013 | -0.817 |  |
| `flying/alpaking_evolved` | 알파킹 에볼브 | boss | 259 | 177 | 4684 | 3.19 | 8/6 | 0.8772 | -0.4737 |  |
| `flying/armabee` | 아마비 | flyer | 148 | 110 | 2280 | 1.89 | 8/6 | 0.7953 | -0.9464 |  |
| `flying/armabee_evolved` | 아마비 에볼브 | boss | 193 | 137 | 3200 | 2.14 | 8/6 | 1.3096 | -1.0739 |  |
| `flying/demon` | 플라잉 데몬 | flyer | 221 | 158 | 4784 | 1.68 | 1/1 | 0.895 | -1.0185 | 원본 파일에 Flying_Idle 클립 1개만 포함(미러 원본 그대로) — 정지 비행 몹 전용 |
| `flying/dragon` | 드래곤 | flyer | 245 | 169 | 4562 | 1.54 | 8/6 | 0.9734 | -1.5574 |  |
| `flying/dragon_evolved` | 드래곤 에볼브 | boss | 488 | 349 | 7440 | 2.86 | 8/6 | 0.9797 | -0.2939 |  |
| `flying/ghost` | 고스트 | flyer | 267 | 205 | 3192 | 3.10 | 8/6 | 0.4837 | -0.1354 |  |
| `flying/ghost_skull` | 고스트 스컬 | flyer | 297 | 220 | 3146 | 3.10 | 8/6 | 0.4837 | -0.1369 |  |
| `flying/glub` | 글럽 | flyer | 156 | 115 | 2528 | 2.35 | 8/6 | 0.638 | -0.8785 |  |
| `flying/glub_evolved` | 글럽 에볼브 | boss | 222 | 156 | 4452 | 3.71 | 8/6 | 0.7553 | -0.3958 |  |
| `flying/goleling` | 골렐링 | flyer | 214 | 149 | 3696 | 1.55 | 8/6 | 0.9665 | -1.4391 |  |
| `flying/goleling_evolved` | 골렐링 에볼브 | boss | 296 | 199 | 5864 | 2.57 | 8/6 | 1.0903 | -1.352 |  |
| `flying/hywirl` | 하이웜 | flyer | 264 | 203 | 3296 | 2.75 | 8/6 | 0.5464 | -0.0148 |  |
| `flying/pigeon` | 플라잉 피전 | flyer | 201 | 142 | 3512 | 1.37 | 8/6 | 1.0949 | -1.7157 |  |
| `flying/squidle` | 스퀴들 | flyer | 357 | 265 | 4880 | 1.99 | 8/6 | 0.7549 | -0.7504 |  |
| `flying/tribal` | 플라잉 트라이벌 | flyer | 368 | 264 | 5252 | 4.11 | 8/6 | 0.3651 | -0.1201 |  |

## 9. 검증 · 재현

- 검증: Khronos glTF-Validator 로 풀 50 + 라이트 50 = **100파일 전수 검사 → 오류 0**. 남은 경고는 ① `NODE_SKINNED_MESH_NON_ROOT`(Blender 원본 glTF 그대로: 스킨드 메시가 루트 아님 — three.js 동작 무관) ② `IMAGE_FEATURES_UNSUPPORTED`(임베드 PNG 색공간 메타 — 일부 파일만) 뿐.
- `manifest.json` 의 `bytes`·`sha256` 전 항목이 실제 파일과 일치 확인.
- 재현: 원본 glTF → `gltf-transform v4.5.1 optimize`(압축·플래튼·조인·인스턴스·팔레트·심플리파이 모두 off) → 풀 GLB. 라이트는 핵심 클립만 남기고 `resample→dedup→prune→quantize→dedup→prune`.
- 미검증(이 트랙 범위 밖): 실제 기기 60fps/드로우콜, 브라우저 로딩(노브라우저 트랙이라 구조 검증만). 통합 단계 `?v=120` 에서 실기기 확인 필요.

## 10. 영구 제외 — `blob/ninja` (닌자 블롭, v146 `#65537`)

- 승철님 지시 `#65537`(스샷 `43993` 팡팡 러시!): **"저 이상하게 생각하게 생긴 둥근 캐릭터 검정색 아예 전게임에서 안나오게해"**.
- 스샷의 검정 둥근 몹 = **`blob/ninja`** (닌자 블롭 · `assets/models/monsters/blob/ninja_lite.glb`) — 팡팡 러시! `scout`(정찰·26마리 풀 · tint `0x8fe6ff` 16%)로 상시 출현하던 몹. *(같은 팡팡 러시! 화면의 노란 벌레형 비행 몹은 `flying/squidle` 술사 · 보라/갈색 용은 `big/dino` · `big/tribal` 브루트).*
- 처리: `js/petland-v121-monsters.js` 에 **`MON_BANNED = { 'blob/ninja': 1 }` · `MON_SUB = { 'blob/ninja': 'blob/alien' }`** 를 추가해 `META`(로드 목록)에서 삭제하고, `monClone/monMeta/monName/monPath/monIds` 가 전부 대체 몬스터 **`blob/alien`**(미니 에일리언)을 돌려준다 → GLB 자체를 요청·사용하지 않음.
- 로스터 직접 치환: 팡팡 러시! `scout`(arcade.js) · 몬스터 웨이브! `SV_ROLES.rogue`(arcade.js · 라벨 '미니 에일리언') · 던전 `rogue`(dungeon.js) · 필드 `forest`/`snow` rogue(wild-v93.js) · 펫 원숭이 `PET_MON.monkey`(data.js → `blob/orc`).
- 남은 `blob/ninja` 문자열은 이 카탈로그·제외 표·주석뿐 — `tests/v146-aqua-rush-fix.test.js` [G] 가 전 JS 를 스캔해 값으로 쓰는 곳 0건을 검증.
