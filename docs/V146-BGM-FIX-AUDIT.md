# v146 병렬 4 — 음악(BGM) 무음 버그 근본 수정 감사 (`#65250`)

기준: `origin/main` `ba0c8ea`(?v=171) · 브랜치 `dev/pickle-v146-bgm-fix` · 워크트리 `/workspace/work-v146-bgm-fix`
무접촉: `SAVE_KEY`(`cube-pet-land-v37-save`) · `SAVE_VERSION`(37) · `index.html` · `js/petland-*.js` · `/preview/`

## 1. 실제 원인 (전부 `js/audio.js`)

### ① `_wake` 가 `bgmStarted` 를 켜지 않음 — 타이틀 BGM 무음의 직접 원인
- 기존 `js/audio.js:1050`(v145): `const _wake = () => { _audioHidden = false; try { ensure(); safeResume(); if (!unlocked) { unlocked = true; loadBuffers(); ensureBgm(); } } catch (e) {} };`
- `bgmTick()` 은 `if (!bgmStarted || muted) return;`(v145 :727) 로 시작하므로, `bgmStarted` 는 `unlock()` · `startTitle()` · `setMood()` · `minigameMood()` 에서만 켜진다.
- 그런데 라이브(`index.html` 은 `petland.js` 부트, `game.js` 미로드)에서 `startTitle()` 호출 지점은
  `js/petland-v143-opening.js:310`(오프닝 시작, **비-저사양 && 오프닝이 실제 재생될 때만**)과 `js/petland.js:68`(`beginField`)뿐이다.
- `petland-v143-opening.js:381` `onTitleReady()` 는 `sessionStorage 'pp-opening-seen-v143' === '1'` 이면 오프닝을 건너뛰고 `markIdle()` 만
  호출한다 → **재방문(같은 탭 새로고침 · 오프닝 스킵) 세션에서는 타이틀에서 `startTitle()` 이 영영 호출되지 않는다.**
  저사양 모드(startOpening 의 `if (!mode)`)에서도 `startTitle()` 이 생략된다.
- 이 상태에서 사용자가 `#titleMusic`·`시작하기!` 가 아닌 화면을 먼저 터치(타이틀 드래그·오프닝 건너뛰기 등)하면
  `_wake` 가 AudioContext 는 running 으로 깨우지만 `bgmStarted` 는 `false` 그대로 → `bgmTick` 이 영원히 early-return →
  **타이틀 화면에 음악이 전혀 나오지 않는다.**

### ② `v141` `safeResume()` 중복 방지 락의 영구 고착 위험 — 삼성 인터넷/모바일 WebView
- 기존 `js/audio.js:202-220`: `if (_resumePending && _resumePending.state === ctx.state) return true;`
- 오프닝 시작 시 `startTitle()` 이 **제스처 전에** `ctx.resume()` 을 호출해 `_resumePending = {state:'suspended'}` 락이 생기고,
  모바일 WebView·삼성 인터넷에서 이 Promise 가 resolve/reject 없이 묶이면 이후 첫 제스처(`_wake`)·`bgmTick` 0.8초 자동 복구·
  `visibilitychange` 복귀의 `safeResume()` 이 모두 같은 락에 막혀 `suspended` 로 영구 고착 → SFX·BGM 모두 무음.
- v141 회귀 테스트(`tests/v141-core-resilience.test.js` 2-e)는 "한 번의 탭 6이벤트 → resume 1건" 을 요구하므로
  단순 락 제거가 아니라 **stale(1.5초) + 제스처 force supersede** 방식으로 풀었다.

### ③ 전수 점검 결과(수정 불필요 확인)
- `bgmMood='silent'` 고착: `stopAllBgm()` 호출 3곳(`petland-arcade.js:302·332`, `petland-arcade-ui.js:66`) 전부 같은 줄에서 `setMood/minigameMood` 로 복구. `setMood('silent')` 호출 0.
- `MOOD_ALIAS` 33종 전부 `BGM_SONGS`(25곡) 대상 존재 · 모든 곡 `bpm/bars/chords/melody` 유효.
- 기본 설정 `petland-data.js:405`: `muted:false, sfx:0.95, bgm:0.6, voice:0.95` (무음 기본값 0).
  슬라이더·음소거는 `petland-arcade-ui.js:1318~1327` → `applyAudio()` → `setVolumes/setMuted`, `petland.js:31 applySettings()` 가 부팅 때 적용.
- `petland-v143-opening.js`: 오디오는 `startTitle`·`capturePop` 만 사용 · `petland-v145-title-emblem.js`: 오디오 무접촉.
- `game.js`(레거시, 라이브 미로드): `stopAllBgm`/`setMood('silent')`/`muted=true` 기본값 없음.
- `vol.bgm` 0·muted 로드·`minigameMood`·`stopAllBgm` 복구 경로는 Node 테스트 3-a~3-g 로 실측 통과.

## 2. 수정 (`js/audio.js` 만 변경, +29/−7)

| 위치 | 내용 |
|---|---|
| `js/audio.js:205-227` `safeResume(force)` | `RESUME_PENDING_TTL_MS = 1500` · token 에 `at`·`gesture` 기록 · `stale`(1.5초 초과) 이면 락 해제 후 재시도 · `force`(유저 제스처)는 **비-제스처 pending 락을 supersede** 재시도 · 같은 제스처의 제스처 pending 은 1건으로 합침(v141 6→1 유지) |
| `js/audio.js:1049-1059` `unlock()` | `safeResume(true)` · running 이면 `bgmTick()` 즉시 1회 |
| `js/audio.js:1061-1076` `_wake` | `safeResume(true)` · `if (!bgmStarted) bgmStarted = true;` · running 이면 `bgmTick()` — 어떤 첫 터치든 BGM 스케줄러 시작 |
| `js/audio.js:1311` `startTitle()` | running 이면 `bgmTick()` 즉시 1회(50ms 인터벌 대기 제거) |

## 3. 실측 검증

### Node (가짜 AudioContext, 삼성 인터넷 UA · 제어 가능한 벽시계)
- `tests/v146-bgm-fix.test.js` **PASS 60 / FAIL 0**
  - `_wake` 단독(6개 터치 이벤트 각각) → `bgmStarted=true` · `mood=plaza` · `scheduled=true` · `barsPlayed ≥ 1` · 오실레이터 36개 스케줄 · 버스 게인 0.376 · 실효음량 0.214(>0.1)
  - `startTitle` 없이 첫 터치 → barsPlayed 1 → currentTime 3.1/6.1/9.2 경과 후 ≥ 4 마디 누적
  - 안 푸는 `resume()`(제스처 전 startTitle): 첫 유저 제스처에서 즉시 재시도(resume 1→2) · 같은 탭 나머지 5이벤트 추가 0 · 1.5초 경과 후 bgmTick 자동 복구로 running · barsPlayed ≥ 1
  - 제스처 pending 자체가 묶인 경우: 900ms 중복 차단 → 1.5초 초과 stale 해제 → 자동 복구 재시도 → running · barsPlayed ≥ 1
  - v141 회귀(6이벤트 1건·Pending 해소 후 재시도·0.8초 스로틀) 그대로 유지
  - silent/muted/vol.bgm 0/미니게임 무드 복구 전부 통과 + 코드 전수(`stopAllBgm` 뒤 `setMood` 동반 등)
- 기존 Node 테스트 **38종 전부 exit 0**: v141-core-resilience 142/0 · v129-save-net-guard 105/0 · v135-juice-sfx 72/0 · v135-roadmap-rewards 105/0 · v142-combat-juice 135/0 · v143-multiskill 68/0 · v127-pet-dungeon 121/0 · v145-emblem-title-story 62/0 · v145-loading 54/0 · v117-hub-roadmap 51224/0 외.

### Headless Playwright (실브라우저 · `tests/browser/v146-bgm-sound.cjs`, 로컬 정적 서버)
| 시나리오 | 결과 |
|---|---|
| **A. 재방문 세션(오프닝 스킵 `sessionStorage`) → 타이틀 빈 곳 한 번 클릭(시작하기/소리 버튼 아님)** | **수정 후 PASS 6/0**: 클릭 직후 `state=running` · `started=true` · `mood=plaza` · `scheduled=true` · `barsPlayed=1` → 1.7초 뒤 게인 0.364·env 1·musicGain 0.6·master 0.92 → 3.9초 뒤 barsPlayed 2(누적) |
| 같은 시나리오를 **구 `audio.js`(?v=171, `origin/main`)로 재현** | **FAIL 3**(A2·A3·A4): `started=false` · `scheduled=false` · `barsPlayed=0` · `gain=0` — 타이틀 BGM 완전 무음 재현 성공 |
| **B. 첫 방문(오프닝 재생) → 오프닝 탭 건너뛰기 → 시작하기 → 필드** | **PASS 7/0**: 오프닝 중 `started=true` → 탭 건너뛰기 직후 `running`·`unlocked`·`barsPlayed≥1`·게인 0.364 → `#btnStart` 클릭 → `mode=field`·`mood=plaza`·`barsPlayed` 3→4 (2.5초 뒤) · 페이지 오류 0 |

실행법:
```
python3 -m http.server 8794 --bind 127.0.0.1 &
GAME_URL=http://127.0.0.1:8794/index.html node tests/browser/v146-bgm-sound.cjs   # ONLY=A / ONLY=B 로 시나리오 분리 가능
```

## 4. 남은 한계 / 머지 메모
- headless 셸은 모바일처럼 제스처 전 자동재생 차단을 강제하지 않아, "제스처 전 resume 이 묶인 채 남는" 모바일 고착은 Node 가짜 AC(2-b·2-c)로 검증했다. 실기기(삼성 인터넷) 확인은 배포 후 승철님 실기기 몫.
- 수정 파일은 `js/audio.js` 하나뿐 — 다른 v146 병렬 트랙(`fs-icon`·`icons-og`·`opening-fullbleed`)과 충돌 없음. `?v=` 캐시버스터 승격은 통합 배포에서.
