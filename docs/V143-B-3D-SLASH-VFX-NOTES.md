# v143 병렬 B — 평면 2D 링 제거 → 3D 검기 리본·스파크·환경 임팩트 5종 (구현 노트)

> 브랜치 `dev/pickle-v143-3d-slash-vfx` · 기준 `origin/main` `506e0e5` (`?v=159`) · 로컬 커밋만 (푸시/머지 없음)
> 설계: `docs/PANGPANG-REBRAND-PLAN-v143.md` §4 (4.1~4.4, 4.6, 4.7)

## 무엇을 바꿨나

| 파일 | 변경 |
|---|---|
| `js/petland-v143-vfx.js` **(신규)** | `CPL.V143VFX` — 3D 전투 VFX 모듈 (아래 API) |
| `js/petland-hero.js` | `_spawnSlashArc` · `_addGroundRing` · `_spawnCombo3Impact`(모두 `RingGeometry`) **삭제** → `_v143Slash` / `_v143FinisherImpact` 로 교체. `fx.ring(...)` 호출 17곳 전부 3D 대체(스파크·불기둥·빛기둥·균열·유성·브래킷 마커). 미리보기 받침대 halo `RingGeometry` → `TorusGeometry`. `_tickHeroFx` 의 ring/arc 처리 삭제. dispose 에서 `V143VFX.clearOwner(this)` |
| `js/petland-world.js` | `W.createFX().ring()` — 평면 링 메시(`RingGeometry`) 폐지. 큰 충격(r1≥2.8 · life≤0.72)은 `V143VFX.impact('crack')`, 작은 충격은 스파크 산개(`fx.burst`). `fx.update(dt)` 끝에서 `V143VFX.update(dt)` 진행 |
| `js/petland-v96-fx.js` | `FX.boom()` 의 `ctx.arc` 링 stroke 2겹 + `FX.rings.push` **삭제** → 임팩트 플래시(`flare_01` 스프라이트 성장·페이드 0.2s) + 스파크 방사 버스트. `FX.rings` 는 호환용 빈 배열 |
| `index.html` | `<script src="js/petland-v143-vfx.js?v=159">` 1줄 추가 (`</body>` 직전) |
| `tests/v143-3d-slash-vfx.test.js` **(신규)** | 90개 단언 — 정적 링 게이트 + 실제 THREE r149 로 리본/스파크/임팩트 5종/마커 실동작 + hero 배선 + FX.boom |

## 무접촉 파일과 게이트 차이 (중요)

브리프의 충돌 방지 규칙에 따라 **`js/petland-v105.js` · `js/petland-arcade.js` · `js/petland-v106-games.js` · index.html 타이틀/브랜드 텍스트는 손대지 않았다.**
따라서 §4.7 게이트의 `grep "fx\.ring(" js/petland-v105.js … → 0` 항목은 v105.js 에서 충족되지 않는다(호출 9곳 그대로).
대신 **`fx.ring` 구현부(`petland-world.js` `W.createFX`)에서 링 메시를 없앴기 때문에** v105 스킬·월드 연출의 모든 `fx.ring(...)` 호출은 실제로는 3D 균열/스파크로 나간다(호출부 0수정).
`grep -n "RingGeometry" js/petland-hero.js js/petland-v143-vfx.js` → **0건**. `petland-v96-fx.js` 의 `FX.rings.push`·`ctx.arc(r.x` → **0건**.

## `CPL.V143VFX` API (요약)

- `slash(scene, {x,y,z, facing, kind:'h'|'diag'|'cross'|'spin'|'helix'|'line', color, size, width, life, owner, pal})`
  - 월드 고정 3D 리본(빌보드 아님). BufferGeometry N=12 → 정점 26 · 인덱스 72 (cross 는 2장 = 52/144), UV.x=스윕 진행률, UV.y=0 절삭날→1 꼬리.
  - `ShaderMaterial`(Additive · DoubleSide · depthWrite false · toneMapped false): 흰 코어(`pow(edge,4)`)→스킬색×1.45 그라디언트, `uHead` 가 0→1 로 훑고 지나가며 꼬리가 사라진다(sweepDur = life×0.42), 수명 후반 `uOpacity` 페이드.
  - 수명: 일반 0.18s · 3타 피니셔 0.26s · 스킬 0.30s · 폭·길이 = `g.range` 비례(0.74×range, 1.5~3.4m).
  - 저사양(`W.lowspec` · `gfx:'low'`): 리본 대신 Sakuga 검기 스프라이트 3연 발(링 없음).
  - 동시 상한 4.
- `sparks(scene, x, y, z, {count, color, dirX, dirZ, spread, speed, up, life, grav})` — Octahedron 0.085 3D 스파크, 방향성(±spread 1.5rad), 속도 3.2~5.0m/s, 중력 11, 수명 0.36~0.5s. 지오메트리 1개·색 재질 캐시·메시 풀 재사용, 동시 상한 16.
- `impact(scene, type, x, z, opts)` — 환경 임팩트 5종
  - `'crack'` ① 바닥 균열: `PlaneGeometry(2r)` y=0.03, 1회 생성 `CanvasTexture` 256px(6갈래 방사 균열·중앙 주황 발광), 0.6s 페이드→0.32 잔존→수명(기본 3.6s) 후 제거, 파편 스파크 8 + Sakuga `ground_slam`.
  - `'fire'` ② 불기둥: 열린 `CylinderGeometry(0.95→0.55, h, 12)` + `ShaderMaterial`(위로 흐르는 sin 물결·주황→노랑), 상승 0.12s·지속 0.42s·페이드 0.22s, ember 스파크.
  - `'lightning'` ③ 번개: 하늘 y=6→지면 지그재그 십자 쿼드 6단(정점 72), 0.12s 점멸 × 2회(0.13s 에 지그재그 재생성), 수명 0.28s + `parry_clash`.
  - `'lightpillar'` ④ 빛기둥: `CylinderGeometry(0.4,0.4,6,16,1,true)` + `ShaderMaterial` 상승 그라디언트, 상승 0.15s·지속 0.75s·페이드 0.25s.
  - `'meteor'` ⑤ 유성: 구체 0.35 + 꼬리 원뿔, 착탄 예고 4코너 브래킷 + 0.5s 낙하 → 착탄 시 crack + fire + 스파크.
  - 동시 상한 8 (저사양은 기둥 2개 이하).
- `marker(scene, x, z, {color, r, life})` — 4코너 브래킷 지면 마커(8쿼드=48정점, 링 금지 규칙의 조준 표시). 유성 예고·기존 마법사 유성 착탄 예고에 사용.
- `update(dt)` — `W.createFX().update(dt)` 안에서 매 프레임 호출(필드·던전·카페·아레나 공통).
- `stats()` / `W.combatVfxStats()` / `W.field.combatVfxStats()` — `{ribbons, sparks, impacts, markers, meshes, plays, recent(최근 5초)}` 검수 훅.
- `clearOwner(owner)` / `clear(scene)` — 히어로 dispose·씬 정리.

## petland-hero.js 배선

- `_beginSwing` → `_v143Slash(api, sw)`.
  - 궁수(bow)·마법사(staff) 일반 투사체와 네이티브 리그 기사(knight) 기본 스윙은 기존 3D 궤적(화살/마법탄/`CPL_SwordBladeTrail` 실제 검신 리본)이 담당 → 중복 리본 없음.
  - 그 외(버서커·로그·미스터리 7클래스, 그리고 모든 클래스의 피니셔·스킬) → 3D 리본: 1타 `h`, 2타 `diag`, 3타/스킬 `cross`(십자 2장), heavy/staff 스킬은 `spin`(나선 리본).
- 3타 피니셔·스킬(impactAt) → `_v143FinisherImpact`: 바닥 균열 + 클래스별(마법사·마녀·드루이드 `fire`, 성기사·사제 `lightpillar`+`crack`, 버서커 `fire`+`crack`, 그 외 `crack`) + 방향성 스파크. 쉐이크·hitstop·flashI·펀치·SFX·진동·CPL_POP 등 v142 타격감 배선은 그대로.
- 필드 스킬: 기사 `lightpillar`+`crack`, 버서커 `fire`+`crack`, 마법사 `meteor`×3, 로그 `crack`, 궁수 방향성 스파크×5.
- 던전 `heroDungeonStrike`: 직업별 `fire`(버서커·마법사)·`crack`(로그 강타·기사 3타)·스파크(기사 2타).
- 회피: 먼지 퍼프 + 소형 스파크.

## 검증

```
node tests/v143-3d-slash-vfx.test.js   → PASS 90 · FAIL 0
node tests/v142-combat-juice.test.js   → PASS 135 · FAIL 0
node tests/v127-pop-warm.test.js       → PASS 73 · FAIL 0
node tests/v135-juice-sfx.test.js      → PASS 72 · FAIL 0
(추가 회귀) v142-sv-rush-clean · v134-weapons-3d · v141-core-resilience · v129-save-net-guard · v133-chibi-156 · v117-hub-roadmap → 전부 exit 0
```

## 남은 확인 (실기기 필요)

- 갤럭시 세로 화면에서 평타 3콤·스킬·궁극 시 리본/스파크/균열/불기둥/유성이 실제로 보이는지는 브라우저 실기기 확인이 필요하다(이 작업 환경은 WebGL 렌더 불가 — 지오메트리·머티리얼·수명·정리만 단위 검증).
- 셰이더 3종(리본 · 불기둥 · 빛기둥)은 GLSL 문법·유니폼 바인딩을 정적으로만 확인했다. 첫 실기기 실행에서 콘솔 셰이더 컴파일 오류가 없는지 한 번 봐야 한다.
