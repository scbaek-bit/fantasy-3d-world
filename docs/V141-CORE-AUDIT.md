# v141 병렬 4 — 저장 호환·오디오 피크·WSS 8인 멀티 전수 점검 리포트

- 기준: `scbaek-bit/fantasy-3d-world` `origin/main` **`7699541926b652be1d89e9d8fd925514973a3abd`** (`?v=157`)
- 작업 브랜치: `dev/pickle-v141-save-audio-wss-audit` (worktree `/workspace/work-v141-core-audit`, `main` 무접촉 · 로컬 커밋만)
- 검증 하네스: **`tests/v141-core-resilience.test.js`** — 브라우저 0 · Node 20 `vm` 전용
  ```
  node tests/v141-core-resilience.test.js
  → RESULT  PASS 142  FAIL 0   (exit 0)
  ```
- 무접촉 준수: CSS · `index.html` · `petland-v92.js` · `ui-box-gate.js` **변경 0** · `SAVE_KEY`(`cube-pet-land-v37-save`) · `SAVE_VERSION`(37) · `LEGACY_SAVE_KEYS` 상수 **불변**
- 수정 파일: `js/petland-data.js` · `js/audio.js` (보안·복구 결함 수정) / `js/petland-wss-mp.js` **결함 0 → 무변경**
- 신규 파일: `tests/v141-core-resilience.test.js` · `docs/V141-CORE-AUDIT.md`

---

## 1. 결론 요약

| 영역 | 점검 결과 | 실제 결함(수정) |
|---|---|---|
| 게임 세이브 `cube-pet-land-v37-save` | 마이그레이션(v24/v36/v35) · 손상 복구 · NaN 0 · 프로토타입 오염 0 | **5건 수정** (손상 시 부팅 불능, v36·v35 레거시 키 누락, NaN/문자열 경제값·구조 손상 크래시, `__proto__` 오염, 파티 중복 uid) |
| `js/audio.js` | 2단 리미터(−14dB 8:1 → −3dB 20:1) 정상 · 폭주 캡 9 · 예외 0 · 무음 복구 정상 | **1건 수정** (`safeResume` Pending Promise 중복 호출) |
| `js/petland-wss-mp.js` | 절전 복귀 20회 재연결 · 8인 정원 분산 · 방 분리 · 중복 닉네임 · 악성 패킷 모두 정상 | **0건** (무변경) |

수정 3파일 `node --check` 0에러. 기존 회귀 테스트 전부 통과: `v129-save-net-guard` **PASS 105**, `v135-juice-sfx` **PASS 72**, `v127-m3tk-polish` **PASS 158**, `v127-rush-sv-polish` **PASS 127**, `v135-roadmap-rewards` **PASS 105**, `v127-pet-dungeon` **PASS 121**.

---

## 2. 게임 세이브 — 실제 결함과 재현 절차

하네스: 실제 `js/petland-data.js` + `js/petland-v96-core.js` 를 vm에서 순서대로 로드(`CPL = { W:{}, UI:{} }`, 가짜 `localStorage`), `D.load()` 호출. 수정 전/후는 같은 하네스로 측정했다.

### 2-1. [수정] 손상된 현재 세이브 → 부팅 영구 불능(재시도 버튼만)
- **재현(수정 전)**: `localStorage.setItem('cube-pet-land-v37-save', '{}')` (또는 `'{"version":37,"coins":120,"captured":['` 처럼 잘린 JSON · `'null'` · `'[]'` · `'123'`) 후 새로고침.
  - `D.load()` 의 `decode()` 가 `지원하지 않는 저장 형식` / `SyntaxError` 를 던짐 → `D.saveBlockedReason` 설정 → `petland.js:682` boot 가 예외 → `D.Front.fail(...)`.
  - 실패 화면(`#loadRetry`)은 **새로고침 버튼뿐**이라 사이트 데이터를 직접 지우기 전까지 게임에 들어갈 수 없다. 저장은 계속 차단(`D.save() === false`).
  - 측정: `ret=false, saveBlocked='저장 데이터를 읽을 수 없습니다…'`, `saveRet=false`.
- **수정 (`js/petland-data.js`)**:
  - 현재 키가 손상(JSON 오류/비객체/빈 객체)이면 원문을 **`cube-pet-land-v37-save-corrupt`** 에 `{ raw, at, reason, saveKey }` 로 백업(≤256KB)하고,
  - 먼저 `LEGACY_SAVE_KEYS(+v36/v35)` 에서 **살릴 수 있는 구버전 저장본을 복구 시도**, 없으면 `defaultGame()` + `ensureStarter()` 로 새 기본 상태를 만들어 부팅을 계속한다(이후 v96 래퍼가 v37 정규화 저장).
  - **최신 버전 저장본(`version > 37`)은 여전히 덮어쓰지 않고 차단**(`saveBlockedReason`, `save() === false`, 백업 없음 · 원문 보존) — 구버전 캐시 스크립트가 새 세이브를 파괴하지 않도록.
- **수정 후**: 7종 손상 형태 모두 `ret=true · saveBlocked=null · coins=120 · captured=[]`, corrupt 백업 `raw` 원문 일치·`reason` 이 `shape`/`json` 으로 기록, v37 키는 정상 저장본으로 교체. 현재 키 손상 + 정상 v24 레거시가 있으면 **v24 데이터(coins 777·hero mage Lv7)를 복구**하고 손상 원문은 백업에 남는다. 깨진 레거시만 있는 경우도 차단 없이 새 게임으로 부팅하며 레거시 원문 키는 건드리지 않는다. quota(`setItem` 예외) 중에도 예외 0.

### 2-2. [수정] v36·v35 레거시 키가 마이그레이션 목록에서 누락
- **재현(수정 전)**: `localStorage.setItem('cube-pet-land-v36-save', JSON.stringify({ version:36, coins:777, captured:[{uid:1,key:'dog',lvl:5}], hero:{cls:'mage',lvl:7}, playerName:'옛날' }))` (v37 키 없음) 후 로드.
  - `D.LEGACY_SAVE_KEYS` 는 v34…v19 뿐 → v36 키를 읽지 않음 → `ret=false`, 새 기본 게임(coins 120·captured 0) 저장 → **진행 데이터 유실**. v35 도 동일.
  - v36·v35 는 각각 `?v=36`·`?v=35` 빌드의 `SAVE_KEY` 였다(커밋 `10533d6`·`ad4fd6d`). 또 v37 키에 `version:36` 페이로드가 들어 있으면 정상 로드되지만, 레거시 키 자체는 미탐색이었다.
- **수정**: 상수 `D.LEGACY_SAVE_KEYS` 는 문서(`CODEBASE-AUDIT-MAP` §5 "변경 금지")대로 **손대지 않고**, `D._LEGACY_SAVE_KEYS_EXTRA = ['cube-pet-land-v36-save','cube-pet-land-v35-save']` 를 로드 탐색에서 LEGACY 목록보다 먼저 검사. `D.reset()` 도 두 키와 corrupt 백업을 함께 제거.
- **수정 후**: v36/v35 레거시 단독 → `ret=true · coins=777 · hero mage Lv7 → version 37 승격 저장`, 원본 키 보존, NaN 0. v37 키 우선순위 유지(v37 값 999 + v24 레거시 → 999).

### 2-3. [수정] 부분 손상(문자열/객체가 숫자 자리) → NaN 전파 · 문자열 연결 · 로드 크래시
- **재현(수정 전)** — 같은 `cube-pet-land-v37-save` 키에 아래를 넣고 로드:
  | 넣은 값 | 수정 전 관측 |
  |---|---|
  | `coins:'abc'` | `game.coins === 'abc'` → `coins + 1 === 'abc1'` (경제 계산 문자열 연결) |
  | `coins:'lots'` | `coins + 1 === 'lots1'` |
  | `hero:{lvl:'z', xp:{}}` | `hero.lvl === 'z'`, `heroXpNeed('z') === NaN` |
  | `captured:[{key:'dog', lvl:{}, xp:{}}]` | `lvl === NaN`, `xp === NaN` (`JSON.stringify` 시 `null`) |
  | `nextUid:{a:1}` | `nextUid === NaN`, 새 uid `NaN` |
  | `furniture:{rug:5}` | `ensureStarter()` 에서 `TypeError: Cannot create property 'n' on number '5'` → **로드 차단** |
  | `party:[5,5,99,null]` | `party === [5,5]` (같은 펫 중복 출전) |
  | `arcade:{tickets:'many'}`, `daily:{day:'x'}`, `settings:{sfx:'loud'}` | 문자열/비숫자 그대로 통과 |
- **수정**:
  - `D.defaultGame()` 스키마를 기준으로 `sanitizeSaveShape(base, ref)` 재귀 정화 — 숫자 자리는 유한 숫자(숫자 문자열 `"55"` 는 55로 변환, 불가능 값은 스키마 기본값), 불리언/문자열 자리는 타입 강제.
  - `sanitizeFurniture()` 로 가구 항목을 `{n,lv}` 유한 정수로 재구성(원시값·손상 항목 폐기).
  - `captured`: uid 를 양의 정수로 정규화(0/NaN/중복 → `nextUid` 재할당), `lvl` 1..30 정수, `xp ≥ 0`, `color` 문자열, `aura` 허용값. `nextUid = max(1, 유한 nextUid, 최대 uid+1)`. `party` 는 `Set` 중복 제거 후 유효 uid만 최대 3.
  - `time` 0..1 클램프.
- **수정 후**: 위 모든 항목 `예외 0 · saveBlocked 없음 · 재귀 스캔 NaN/Infinity 0`, `coins=120(number)`, `hero.lvl=1·xp=0·gearLv=1`, `captured lvl=1/30·xp=0·uid 양의 정수`, `party=[5]`, `furniture.rug={n,lv}`. 2만 마리 도감도 63ms 로드·nextUid 20001·NaN 0.

### 2-4. [수정] `__proto__` 키로 로드 객체 프로토타입 오염
- **재현(수정 전)**: `{"version":37,"settings":{"__proto__":{"polluted":true}},"hero":{"__proto__":{"hacked":1}}}` 를 v37 키에 저장 후 로드 → `game.settings.polluted === true`, `game.hero.hacked === 1` (전역 `Object.prototype` 은 청결하지만 로드된 settings/hero 객체의 프로토타입이 교체됨). `Object.assign(기본, d.settings)` 가 `__proto__` setter 를 타는 경로.
- **수정**: `JSON.parse(value, safeSaveReviver)` — `__proto__`/`constructor`/`prototype` 키를 파싱 단계에서 재귀 제거(WSS 모듈 `safeReviver` 와 동일 방식).
- **수정 후**: 최상위·settings·hero·captured·arcade 중첩 모두 제거, `settings.polluted2 === undefined`, `hero.hacked === undefined`, 위험 own-key 0, `settings.muted` boolean·`sfx` 숫자 유지.

### 2-5. [수정] 파티 중복 uid ([2-3] 에 함께 수정)
- `party:[5,5,99,null]` → `[5,5]` 였던 것을 `[5]` 로. `Set` 중복 제거 + 유효 uid 필터.

### 2-6. 정상 경로 회귀 확인(무결)
- 새 저장소: `D.load()` false → 새 게임. `save → load` 왕복 coins 4321 · captured lvl 9/color gold · hero rogue Lv12 · playerName 테스터 · evoGold 4 · shop.gems 55 동일, NaN 0.
- v24 레거시 → v96 신규 구조 기본값 생성(`shop.gems 120`, `gacha.pity`, `storyAI`, 신규 7게임 `arcade.games.tileking.best` number).
- `D.reset()` → v37·v36·v35·corrupt 백업 제거 후 새 v37 저장.

---

## 3. 오디오 — 2단 리미터 · SFX 폭주 · safeResume 누수

하네스: 가짜 `AudioContext`(게인 예약 ops·커넥트 그래프·컴프레서 설정·소스 생성 수 기록, 실제 Promise 반환 resume 제어).

### 3-1. [수정] `safeResume()` Pending Promise 중복 호출
- **재현(수정 전)**: 첫 터치 후 `AudioContext.state` 가 `suspended` 인 상태에서 탭 1회(브라우저가 쏘는 `pointerdown · touchstart · touchend · mousedown · click · keydown` 6개 `_wake` 리스너) → 측정 **`resume()` 6회 호출**. 복귀·bgmTick 자동 재개가 겹치면 같은 Pending 상태에서 resume 요청이 중복된다.
- **수정 (`js/audio.js`)**: `safeResume()` 에 진행 중 토큰(`_resumePending = { p, state }`) — **같은 `ctx.state` 이고 토큰이 살아 있으면 추가 호출 생략**, Promise `then/catch`·`ctx.state==='running'`·`safeSuspend()` 시 해제. `undefined` 반환(구형 Safari)·일반 thenable 은 기존 동작 유지(`v129` 테스트 호환). 토큰은 `Object.prototype.toString === '[object Promise]'` 인 실제 Promise 에만 적용(크로스 realm 포함).
- **수정 후**: 탭 1회(6이벤트) → **resume 1회**. 같은 Pending 중 복귀 이벤트 추가 → 여전히 1회. Pending 해소(마이크로태스크) 후 다음 터치 → 재시도 1회(누적 2). hide/show 50회 왕복 → resume 50 · suspend 50 · AudioContext 1개 · 인터벌 4 고정 · 리스너 9 고정(누수 0). `bgmTick` 자동 재개는 같은 시각 50틱 연속에도 1회, 801ms 후 1회 추가(800ms 스로틀).

### 3-2. 무결 확인(수정 없음)
- **2단 리미터 설정**: 1단 소프트 컴프레서 `threshold −14 · knee 8 · ratio 8 · attack 0.002 · release 0.16`, 2단 브릭월 리미터 `threshold −3 · knee 0 · ratio 20 · attack 0.001 · release 0.06`, `v135.limiterOn() === true`.
- **배선**: `gain>comp → comp>comp → comp>destination` (master → comp → limiter → destination). 마스터 0.92 · sfxGain 0.95 · musicGain 0.62.
- **전달함수 모델**(하드니 단순화): 현실 폭주 입력 ≤1024 → 최대 출력 **−4.72dB (0.58)**, 극단 1e6 → **−2.71dB (0.73)** < 0dBFS 1.0 → 하드 클리핑 0.
- **폴백**: `createDynamicsCompressor` 가 컴프 생성 시 실패 / 리미터만 실패 / 둘 다 실패 → 예외 0, `gain>destination` 또는 `comp>destination` 연결 유지, `isRunning()` true, 재생 가능. (`v135.limiterOn()` 은 false — 리미터 미탑재 폴백 상태 표시.)
- **SFX 폭주**: 30라운드 × 전 API + `impact/hit/whoosh/arcadeAction/m3Combo/boom/overdrive/parry/bossFanfare/bowShot` → 예외 **0**, 활성 보이스 최대 **9 = sfxCap**, 라운드당 소스 생성 최대 **9**, 모든 Gain 예약값 유한·`exponential` 은 `0 < v ≤ 4`(NaN/0 램프 0), 종료 후 마스터 0.92 유지.
- **이상 인자**: `undefined·null·NaN·±Infinity·-1·1e9·'abc'·{ }·[ ]·true` 를 전 API 에 전달 → 예외 0 · 비정상 게인 램프 0.
- **무음 복구**: 저장된 `cpl-audio-pref-v1` `muted:true` 로드 → masterGain 0 → `setMuted(false)` → 0.92·running. `setVolumes({sfx:0})` → `sfxGain 0` → 복구 0.95. 음소거 중 백그라운드 왕복 후 해제 → 0.92 유지(무음 고착 0). `sizzle(true)` 10회 반복 → 인터벌 +1개만.

---

## 4. WSS 8인 멀티 — 무결 확인 (코드 무변경)

하네스: 가짜 `WebSocket`(MQTT 바이너리 코덱 그대로) + 제어 가능한 `performance.now`/`Date.now`/타이머 + **실제 `petland-data.js` 의 `cleanPlayerName`·`ensureUniqueName`**.

- **부팅/기본**: 첫 소켓 `wss://iot.coreflux.cloud:443/mqtt`, CONNACK 후 `ok/online`, `cpl-v1/pub/1`, `max 8`, `count 1`.
- **중복 닉네임 자동 구분**: 내 닉네임 `큐비`, 피어 `큐비 ×3` + `큐비2` → 표시명 `["큐비2","큐비3","큐비4","큐비5"]` 4명 모두 상이(내 닉네임과도 충돌 0). 피어 이름을 `큐비5` 로 바꿔도 중복 0. 표시명 ≤10자·HTML 특수문자 0.
- **8인 정원 초과 처리(결정적)**:
  - 나 포함 8명(다른 7명): 이동 0 · pub/1 유지 · `count 8/8`.
  - 9명째(다른 8명): 9명 중 **가장 큰 peerId 1명만** 다음 방으로. 내가 가장 크면 → `pub/2` 이동(피어 0 · `count 1/8`), pub/1 에 `bye` 발행, 소켓에 **UNSUBSCRIBE(0xA2) `cpl-v1/pub/1`** + **SUBSCRIBE(0x82) `cpl-v1/pub/2`** 패킷 전송 확인. 다음 틱 재분산 0.
  - 내가 가장 크지 않으면(`z9zzzzz` 가 더 큼) 이동 0 · pub/1 유지(9명).
  - 공용 24번(상한): 정원 초과여도 25번으로 넘기지 않음.
  - 12초 무응답 고스트 8명: 정리 후 정원 계산 제외 → 이동 0 · peers 0.
- **방 분리**:
  - `join('abcd')` → `ABCD` 정규화 · `cpl-v1/room/ABCD` · 광장 피어 즉시 정리. 방 코드 방에서 `cpl-v1/pub/1` 패킷 무시.
  - `aqua.join(1)` → `cpl-v1/aqua/1` · 광장/방 피어 정리(광장 토픽 null). 아쿠아 토픽 패킷은 `aqua` 피어에만 추가(광장 `MP.peers` 0). 아쿠아 방에 있는 동안 이전 방 코드 패킷 무시.
  - `score.join('rush')` → `cpl-v1/score/rush` 점수 피어에만. 아쿠아/광장과 격리.
  - 잘못된 방 코드(`ab`·`bad!`·`abcdefg`) 거부.
- **절전 복귀 재연결**: 벽시계 +120초·`performance.now` 정지 20회 사이클 → 매 회 즉시 새 소켓 연결 → CONNACK online. `reconnects 20` · 총 소켓 21 · **열린 소켓 1개**(나머지 closed) · 대기 타이머 0 · 인터벌 2(메인 틱·ping) · 이벤트 리스너 각 1(pageshow·focus·online·offline·pagehide·visibilitychange) — **누수 0**.
  - online 정상 상태에서 pageshow/focus/online → 새 소켓 0(ping 만).
  - pagehide 3연속 → idle · link null · 타이머 0. pageshow 2연속 → 새 소켓 정확히 1개(중복 연결 0) → online.
  - `onclose(1006)` → waiting · fails 1 · `retryInMs 1000` → 1초 후 자동 재시도 → 성공 시 online · reconnects 1 · fails 0.
- **악성/깨진 패킷**:
  - 위험 id `__proto__` · `constructor` · `prototype` · 공백 · 40자 거부, `MP.peers` null-proto.
  - 중첩 `__proto__`/`constructor` (배열 안 포함) 제거 · `Object.prototype` 오염 0 · 피어에 위험 own-key 0.
  - `Infinity`(1e999)·문자열 `'NaN'` 좌표 거부, 과대 좌표 ±2000 클램프, `f` ±100000 · `wt` 0..1 · `dc` 1..100000 클램프, `cls` 화이트리스트.
  - 닉네임 `<img src=x onerror=1>` → `img src=x` (HTML 제거·10자), 4096자 초과 문자열 패킷 무시.
  - 깨진/비객체 JSON 6종 · 과대 MQTT 길이(0xFF..) · 잘린 PUBLISH · 300KB 스트림 → 예외 0 · 링크 정상 · 이후 정상 패킷 처리.
  - **분할 MQTT 패킷**(3바이트 + 나머지) 재조립 처리 · **한 프레임 병합 PUBLISH 2개** 모두 처리 · **QoS1 PUBLISH** 처리 + `PUBACK(0x40)` 회신 · 같은 `mid` 중복 무시.
  - 아쿠아: `lv 30 · sz 900 · cm 0 · x 20000 · y −12000 · vx/vy ±1200` 클램프 · `art` 정화(`svgonloadalert1`). 점수 피드: 음수/과대 점수 0..99999999 클램프 · game 정화(`rush`).

---

## 5. 남은 위험·메모 (수정 범위 밖 또는 의도된 동작)

1. **최신 버전 저장본 차단 시 복구 UI 없음**: `version > 37` 은 덮어쓰기 보호를 위해 의도적으로 차단하지만, 실패 화면은 새로고침만 제공한다(구버전 캐시 스크립트 + 새 세이브 충돌 시 사용자 탈출구 없음). 데이터 보호 우선 설계이며, 필요 시 "손상 백업 후 초기화" 버튼을 실패 화면에 추가하는 후속 UX 작업 권장.
2. **복구 불가능한 손상 숫자**: `coins:'abc'` 처럼 숫자로 해석조차 안 되는 값은 스키마 기본값(`120`)으로 복원된다(0 이 아님). 원문은 `cube-pet-land-v37-save-corrupt` 에 남는다. `"55"` 같은 숫자 문자열은 55 로 살린다.
3. **스키마 기반 정화의 한계**: defaultGame 에 없는 새 확장 키는 그대로 보존된다(파싱 단계 위험 키 제거는 전역). 앞으로 새 숫자 필드를 추가할 때는 반드시 `D.defaultGame()` 에 기본값을 넣어야 NaN 정화 대상이 된다.
4. **v36/v35 레거시 재등장 가능성**: `?v=35/36` 이후 한 번도 접속하지 않은 기기에 남은 옛 키가 이제 마이그레이션된다. 오래된 진행이 복원되는 것이 바람직한지 제품 확인 필요(상수 `LEGACY_SAVE_KEYS` 는 불변, 탐색 보완 키만 분리).
5. **리미터는 모델 검증**: `DynamicsCompressorNode` 2단 체인의 설정·배선·전달함수 모델까지 확인했고 하드 클리핑 0 이지만, 실제 음압·청감(실기기 스피커)은 측정하지 않았다(기존 토픽의 실기기 청음 미검증 항목 유지).
6. **WSS 정원 배지의 일시 초과 표기**: 9명째 입장 직후 다음 틱(≤1초) 전에는 `count` 가 `9/8`~`12/8` 로 보일 수 있다(측정: 11명 주입 시 12/8 → 틱 후 pub/2 1명). 분산 자체는 결정적으로 동작한다.
7. **실기기 2대 WSS 연결**은 이번에도 가짜 WebSocket 하네스로만 검증했다. 실제 브로커(Coreflux 443 등) 2대 연결·절전 복귀 실청취는 실기기 확인 항목으로 남는다.

---

## 6. 재현·검증 명령

```bash
cd /workspace/work-v141-core-audit
node --check js/petland-data.js && node --check js/audio.js && node --check js/petland-wss-mp.js
node tests/v141-core-resilience.test.js        # RESULT PASS 142 FAIL 0
node tests/v129-save-net-guard.test.js         # PASS 105 (기존 회귀)
node tests/v135-juice-sfx.test.js              # PASS 72
node tests/v127-m3tk-polish.test.js            # PASS 158
node tests/v127-rush-sv-polish.test.js         # PASS 127
node tests/v135-roadmap-rewards.test.js        # PASS 105
node tests/v127-pet-dungeon.test.js            # PASS 121
```

수정 전 재현 예시(브라우저 콘솔 / DevTools):
```js
// 2-1 손상 복구 전: v37 키에 '{}' → 새로고침 시 실패 화면 + saveBlocked
localStorage.setItem('cube-pet-land-v37-save', '{}'); location.reload();
// 2-2 v36 레거시 키만 있을 때(v37 키 삭제 후): 데이터 유실 확인
localStorage.removeItem('cube-pet-land-v37-save');
localStorage.setItem('cube-pet-land-v36-save', JSON.stringify({version:36,coins:777,captured:[{uid:1,key:'dog',lvl:5}],hero:{cls:'mage',lvl:7},playerName:'옛날'}));
// 2-3 부분 손상: coins 'abc' → 코인 +1 문자열 연결 / hero.lvl 'z' → heroXpNeed NaN
// 2-4 프로토타입 오염: '{"version":37,"settings":{"__proto__":{"polluted":true}}}' → CPL.game.settings.polluted === true
```
