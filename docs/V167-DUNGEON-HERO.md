# ?v=180 병렬 1 — 던전 마을 말풍선 차단 + 던전/필드 hero 2D Sprite·Sakuga 잔여 소탕

## 배경
`?v=180`(`e370f3b`) 라이브 스크린샷(`attachments/2027-01-02/v166-live-dungeon-clean.png`) 검수에서 두 가지 잔여가 확인됐다.
1. 던전 1층 한가운데에 마을 주민 인사 말풍선 `♡ 어서 오세요! 마을에 온 걸 환영해요`(#v163vlLayer)가 그대로 떠 있었다.
2. `W.dungeonForceSkill('방패 강타')` + `W.dungeonForceAttack()` 직후 던전 씬에 **Sprite 5 · Sakuga.play 5** 가 추가됐다(로컬 Playwright 계측으로 호출 지점 스택 확보).

## 원인 (실측)
- **마을 말풍선**: `VillageLife.tick()` 은 `W.updateField` 래퍼에서만 돌기 때문에 던전(`mode-dungeon`)에서는 아예 호출되지 않는다. 그래서 필드에서 마지막으로 띄운 말풍선의 DOM(`display:flex`)이 그대로 남았고, 주입 CSS 에는 모달(FunLoop 포함) 잠금만 있고 **모드(`body.mode-*`) 잠금이 없었다**.
- **Sprite 5 · Sakuga 5**:
  - `D.Sakuga.play` 5회 = `petland-v143-skills.js` `sak()` 2회(던전 방패 강타: `slash_cross` · `critical_hit`) + `petland-hero.js` `_v143Slash()` → `V143VFX.slash()` 저사양 폴백 3회(`slash_horizontal` × 3, `D.Sakuga.play(scene, eff, …)`).
  - 추가로, 던전 몹이 처치되면 `petland-v105.js` `W.Loot.drop('dungeon', …)` 의 `makeDrop()` 이 **2D Sprite(글로우 + 아이콘) 2장/드랍**을 던전 씬에 만들고 있었다(스킬에 몹이 죽는 순간 Sprite 6). 또 보스 근접 시 `petland-hero.js` `heroDungeonStrike()` 가 `D.Sakuga.play/hit` 5곳을 직접 호출하는 경로가 남아 있었다.

## 적용 내역
### 1) 마을 말풍선 — 던전 · 오락실 · 카페 · 결투장 · 타이틀 100% 숨김·일시정지 (`js/petland-v163-village-life.js`)
- `NON_FIELD_BODY_CLASSES = ['mode-dungeon', 'mode-arcade', 'mode-cafe', 'mode-arena', 'mode-title', 'mode-boot']` — `petland.js setMode()` 가 토글하는 실제 body 클래스.
- `isNonFieldMode(doc)` — `D.app.mode` 우선 + `body.mode-*` 클래스 이중 판정(둘 다 없으면 필드로 간주해 기존 동작 보존). 공개 API `VillageLife.isNonFieldMode` · `NON_FIELD_BODY_CLASSES`.
- `showBubble()` · `updateBubble()` — LayerLock 판정과 함께 `isNonFieldMode` 면 즉시 `hideBubble()`(문구 비움) → 생성·표시 0.
- `tick()` — `active = !isNonFieldMode(doc)`. 비필드 모드에서는 `updateWalkers` · `updateAmbience` 를 건너뛰고 말풍선을 거둔다(산책·인사·앰비언스 일시정지). `active = false` 면 레이어 `display:none`.
- `watchModeClass()` — `MutationObserver` 로 `body.class` 변경을 감시해 모드 전환 **그 순간** `hideBubble()` + 레이어 `display:none`(던전에서는 tick 이 안 돌기 때문). `boot()` · `attach()` 에서 설치, `dispose()` 에서 해제.
- 주입 CSS(`#v163vlStyle`) — 기존 `:has(모달)` 27종 · `body.v152-fl-open` 규칙에 `html body.mode-dungeon|mode-arcade|mode-cafe|mode-arena|mode-title|mode-boot #v163vlLayer#v163vlLayer` 6줄 추가(고명시도 ID 2회 + `display:none !important`). `style-v161-layer-lock.css` 는 무접촉(v161 테스트가 잠금 규칙 2블록만 허용).

### 2) hero · 스킬 · 던전 드랍의 2D 잔여 → LowPolyVFX 3D
3D 대체는 모두 **v165/v166 패턴**: `LowPolyVFX.slashRibbon`(3D 초승달 리본) · `LowPolyVFX.sparks/smoke`(Lambert 불티·연기, NormalBlending) · `V144VFX.shockwave`. 대형 발광 오브 없음 → 화이트아웃 0. **LowPolyVFX 미탑재(단독 로드·구형·Node 테스트)에서만 기존 Sakuga 폴백**(안전 강등 계약 유지).

| 파일 | 잔여 | 교체 |
|---|---|---|
| `js/petland-v143-vfx.js` | `V.slash` 저사양 폴백이 `D.Sakuga.play` 3연발 | `_lp3d()` 있으면 `LP.slashRibbon`(종류별 arc/해상도, opacity 0.88) + `LP.sparks` 6 → `{ low:true, lp3d:true }`. 없으면 기존 Sakuga 3연발 |
| `js/petland-v143-skills.js` | `sak()` 가 던전 cast(0) 등에서 `D.Sakuga.play` 직접 호출 | `sak3d(opt)` — `SAK3D_SLASH` 6종 → `slashRibbon`, `critical_hit/hit_spark_*` → `sparks`, `ground_slam/ko_finisher` → `V144VFX.shockwave` + sparks + smoke, `charge_aura/dash_burst` → sparks, 기타 → sparks. `sak()` 최우선 호출. QA 훅 `V143.sak3d` |
| `js/petland-hero.js` | `heroDungeonStrike` 의 `D.Sakuga.play/hit` 5곳(보스 근접·맨손) | `_heroLp3d()` + `_heroSak3D(scene, effect, o)` — 3D 우선, 미탑재 시에만 `D.Sakuga.play/hit` 폴백. 필드 `starterFieldAction` Sakuga 리터럴은 무접촉(v161 테스트 계약) |
| `js/petland-v105.js` | 던전 몹 처치 드랍 `makeDrop()` 의 글로우·아이콘 2D Sprite | `LOOT.mode === 'dungeon'` 이면 `dropGlow3D`(Octahedron · NormalBlending · opacity 0.5×) + `dropMesh3D`(동전 Cylinder · 사탕/황금사탕 Octahedron · 물약 Sphere · 주문서 Box · 부적 Cone · 알 Sphere · 장비 Box). `glowK` 로 글로우 opacity 반감. **필드 드랍은 기존 2D Sprite 유지** |

## 검증
- 신규 `tests/v167-dungeon-hero.test.js` — **PASS 39 / FAIL 0** (Node + jsdom + 실제 three r149 · LowPolyVFX)
  - 정적: 모드 6종 · 주입 CSS · `_heroSak3D` · `_lp3d` · `sak3d` · `dropGlow3D/dropMesh3D`
  - 런타임(마을): 필드 말풍선 표시 → `body.mode-dungeon` 전환 즉시(observer) 숨김·문구 비움·레이어 none → 60틱 인사 0·산책 정지 → 5모드 전수 숨김 → 필드 복귀 레이어 복구 + 새 인사 표시
  - 런타임(V143VFX): 저사양+LP → `lp3d:true` · Sakuga 0 · Sprite 0 · 리본/불티 생성 / LP 없음 → Sakuga 3연발 폴백 / 고사양 → 3D 리본 메시
  - 런타임(v143-skills): 던전 `cast(0)` → ok · `D.Sakuga.play` 0 · scene Sprite 0 · LP 리본+불티 생성 / LP 없음 → Sakuga 2회 폴백
  - 런타임(v105): 던전 `Loot.drop` → Sprite 0 · 3D 메시(Cylinder/Octahedron/Sphere) / 필드 → Sprite 2 유지
- 로컬 Playwright 실브라우저(localhost, SwiftShader) — `390×844` · `844×390` 던전 1층 진입 → `dungeonForceSkill('방패 강타')` → `dungeonForceAttack()`
  - **scene `Sprite 0` · `SpriteMaterial 0` · Sakuga `delta 0`** (양 해상도)
  - 마을 말풍선: 레이어 inline `none` · computed `none` · 문구 `""` · `VillageLife.bubbleInfo().visible=false`
  - 던전 적 대사 말풍선(`살려줘…!` · `크윽…`)은 정상 표시(겹침 0), 3D LowPolyVFX 리본 3 · 불티 15 활성
  - 필드 복귀: 레이어 `display: block`(inline `""`) 복구, 유령 문구 0
  - 스크린샷: `/workspace/tmp-v167-dh/dungeon-clean-390.png` · `dungeon-clean-844x390.png` · `field-bubble-390.png`
- `tests/*.test.js` 전수(120파일) PASS.

## 불변
- `SAVE_KEY = 'cube-pet-land-v37-save'` · `SAVE_VERSION = 37` 불변, `/preview/` 무접촉, `index.html` `?v=180` 무접촉(캐시버스터 승격·푸시는 통합 머지 담당).
- `style-v161-layer-lock.css` 무접촉, `petland-v143-vfx.js` 에 `new THREE.Sprite` 0 유지.
