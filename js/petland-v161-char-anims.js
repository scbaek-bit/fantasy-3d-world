/* ⚔️ 팡팡 펫 월드 v161 병렬 4 — 전 캐릭터 프로시저럴 동작 확장 + 직업별 3D 기본 무기·공격 모션 특성
   ──────────────────────────────────────────────────────────────────────────────────────────────────
    ① 12직업 히어로(필드·던전·생존·아레나·미리보기) 와 필드 펫(동반·야생·카페 손님·타이틀·분대) 전부에
       프로시저럴 그룹/본 모션 레이어를 얹는다 — GLB 클립·기존 물리·기존 판정 무접촉(런타임 래핑만).
         · idle    대기 호흡   — 가슴·어깨 스쿼시&스트레치 + 미세 상하 부유 + 좌우 시선 스웨이
         · run     활기찬 달리기 기울기 — 전방 리드 기울기(pitch +) + 보폭 리듬 상하 바운스 + 교차 롤
         · jump    점프 스트레치 — 상승 스트레치(세로 ↑ 가로 ↓)
         · land    점프 착지 스쿼시 — 착지 순간 납작(세로 ↓ 가로 ↑) → 반동 오버슈트 → 안정
         · hurt    피격 넉백 흔들림 — 뒤로 젖힘 + 고주파 데미지 롤 감쇠
         · victory 승리 점프 만세 — 2단 연속 홉 + 양팔 만세 본 회전 + 좌우 환호 스웨이
         · greet   인사·손 흔들기 — 공손한 앞 절 + 오른팔 흔들기(전완 워브) + 고개 끄덕
         · attack  직업/무기군별 공격 모션 각도·타이밍 오버레이 (아래 ③)
    ② 안전한 레이어링 — 매 프레임 [이전 델타 되돌림 → 원본 update(mixer·_heroMotionTick) → 새 델타 적용].
       외부(월드 루프·3연타 포즈·펫 모션)가 값을 덮어쓰면 '내가 쓴 값과 같은지' 검사해 복원하지 않고 새 기준으로 삼는다
       → 누적 오차 0 · 기존 모션과 충돌 0 · 해제(detach) 시 원상 복구.
    ③ 직업별 기본 3D 무기 매핑 + 고유 공격 모션
         · 12클래스 → V134W 기본 슬롯(w0/s0) GLB · 스타일: 휘두르기(swing) · 내려찍기(chop) · 찌르기(stab) · 시전 들기(cast) · 활 당기기(draw)
         · Wardrobe 미장착 상태에서도 기본 3D 무기가 손(handslotr/l)에 확실히 쥐이도록 ensureDefaultWeapon 안전망
           (V134W 가 이미 부착했으면 no-op · Wardrobe 아이템 장착 중이면 양보 · 맨손(weaponOn=false)이면 개입 0)
         · 공격 오버레이 각도/타이밍 (v162 #68665 칼·무기 바닥 꽂힘 완치): swing=어깨 높이 넓은 가로 회전 · chop=살짝 젖혀 치켜들었다 몸은 세운 채 내려치기 · stab=가슴 높이 수평 찌르기(Z 스트레치)
           · cast=뒤로 젖히며 지팡이 들어올림 → 앞으로 방출 · draw=몸을 뒤로 당겨 시위 당김 → 스냅 방출
           · 모든 스타일 공격 pitch 는 0 근처(최대 +0.11 rad)·y 는 0 이상 — 양수 pitch(+0.22~+0.66)와 음수 y(-0.09~-0.16m)로
             GLTF 공격 클립 + hero.js comboPose 위에 이중 가라앉히던 바닥 꽂힘을 제거(실루엣·타이밍 차이는 유지).
    ④ 공개 API — window.CharAnims (별칭 CPL.V161CharAnims · CPL.W.V161CharAnims)
         version · CLASSES · CLASS_STYLE · STYLES · DEFAULT_WEAPON · MOTION_KEYS
         idle(t,o) · run(t,speed,style) · jump(u) · land(u) · hurt(u) · victory(u) · greet(u) · attack(style,u)
         pose(state,t,o) · styleFor(cls) · profileFor(cls) · weaponFor(cls)
         attach(hero) · attachPet(pet) · play(hero,name) · wave(hero) · cheer(hero) · hit(hero)
         tick(hero,dt) · tickPet(pet,dt) · detach(hero) · ensureDefaultWeapon(hero) · state(hero) · scan()
         v172(#71383) — 보행 자연화 게이트: WALK 상수 · newGait() · step(g,speed,dt) · modeOf · rateOf · run(t,speed,style,gait)
           속도 비례 재생속도(speed/refSpeed, 클램프 0.7~1.45) · 걷기↔달리기 히스테리시스 · 정지→블렌드/감쇠 · 보폭 위상 동기 바운스·다리 스윙
   ※ 2D 원형 연출 없음. THREE 미로드(순수 함수 테스트)에서도 안전하게 동작한다.
   ────────────────────────────────────────────────────────────────────────────────────────────────── */
(function (root) {
  'use strict';

  var D = root.CPL = root.CPL || {};
  var W = D.W = D.W || {};
  var VERSION = 161;
  var TAU = Math.PI * 2;

  var CLASSES = ['knight', 'barbarian', 'mage', 'rogue', 'ranger', 'paladin', 'ninja', 'witch', 'blackknight', 'vampire', 'druid', 'cleric'];

  /* ================================================================ 0) 무기 스타일 · 공격 타이밍/각도 프로파일 */
  /* windup = 치켜들기 완료 시점(0..1), hitAt = 타격/방출 시점(0..1) — 각도·발동 타이밍이 스타일마다 다르다 */
  var STYLES = {
    swing: { key: 'swing', ko: '휘두르기', kind: 'melee', windup: 0.24, hitAt: 0.52, lean: 1.00, twist: 1.00, lunge: 0.55, tip: '검을 크게 감았다가 가로로 베어 넘김' },
    chop:  { key: 'chop',  ko: '내려찍기', kind: 'melee', windup: 0.30, hitAt: 0.58, lean: 1.15, twist: 0.35, lunge: 0.35, tip: '도끼·망치·대검을 위로 치켜들었다가 무겁게 내려꽂음' },
    stab:  { key: 'stab',  ko: '찌르기',   kind: 'melee', windup: 0.14, hitAt: 0.42, lean: 1.00, twist: 0.18, lunge: 0.90, tip: '낮게 파고들어 양단검을 전방으로 빠르게 찌름' },
    cast:  { key: 'cast',  ko: '시전 들기', kind: 'magic', windup: 0.34, hitAt: 0.60, lean: 0.45, twist: 0.12, lunge: 0.05, tip: '뒤로 젖히며 지팡이를 하늘로 들어올린 뒤 앞으로 방출' },
    draw:  { key: 'draw',  ko: '활 당기기', kind: 'bolt',  windup: 0.42, hitAt: 0.64, lean: 0.35, twist: 0.15, lunge: -0.12, tip: '몸을 뒤로 당겨 시위를 당긴 뒤 스냅처럼 놓음' },
    fist:  { key: 'fist',  ko: '주먹',     kind: 'melee', windup: 0.14, hitAt: 0.40, lean: 0.80, twist: 0.25, lunge: 0.65, tip: '맨손 주먹 찌르기' }
  };
  /* 12클래스 → 기본 무기 동작 스타일 (무기 카테고리 근거: 검·도끼·지팡이·단검·활·망치·대검·발톱) */
  var CLASS_STYLE = {
    knight: 'swing', barbarian: 'chop', mage: 'cast', rogue: 'stab', ranger: 'draw', paladin: 'chop',
    ninja: 'stab', witch: 'cast', blackknight: 'chop', vampire: 'stab', druid: 'cast', cleric: 'cast'
  };
  var MOTION_KEYS = ['idle', 'run', 'jump', 'land', 'hurt', 'victory', 'greet', 'attack'];

  /* 12클래스 기본 3D 무기(보조 포함) — assets/models/weapons/ 아래 V134W SLOTS 의 w0/s0 GLB 와 1:1 */
  var DEFAULT_WEAPON = {
    knight:      { weapon: 'knight_w0',      shield: 'knight_s0',      style: 'swing', wname: '낡은 철검',          sname: '나무 원형 방패',    wglb: 'medieval_weapons_pack/Sword.glb' },
    barbarian:   { weapon: 'barbarian_w0',   shield: 'barbarian_s0',   style: 'chop',  wname: '견습생 도끼',        sname: '가죽 목제 방패',    wglb: 'kaykit_weapon_bits/axe_a.glb' },
    mage:        { weapon: 'mage_w0',        shield: 'mage_s0',        style: 'cast',  wname: '낡은 마법봉',        sname: '마력 수정',         wglb: 'kaykit_weapon_bits/staff_a.glb' },
    rogue:       { weapon: 'rogue_w0',       shield: 'rogue_s0',       style: 'stab',  wname: '낡은 쌍단검',        sname: '독묻은 단검',       wglb: 'kaykit_weapon_bits/dagger_a.glb' },
    ranger:      { weapon: 'ranger_w0',      shield: 'ranger_s0',      style: 'draw',  wname: '낡은 목제 석궁',     sname: '화살통',            wglb: 'medieval_weapons_pack/Bow_Wooden.glb' },
    paladin:     { weapon: 'paladin_w0',     shield: 'paladin_s0',     style: 'chop',  wname: '성스러운 망치',      sname: '성광 방패',         wglb: 'medieval_weapons_pack/Hammer_Double.glb' },
    ninja:       { weapon: 'ninja_w0',       shield: 'ninja_s0',       style: 'stab',  wname: '그림자 약탈 단검',   sname: '보조 수리검',       wglb: 'kaykit_weapon_bits/sword_c.glb' },
    witch:       { weapon: 'witch_w0',       shield: 'witch_s0',       style: 'cast',  wname: '별빛 빗자루',        sname: '마법 부적',         wglb: 'kaykit_weapon_bits/staff_a.glb' },
    blackknight: { weapon: 'blackknight_w0', shield: 'blackknight_s0', style: 'chop',  wname: '심연의 대검',        sname: '흑철 방패',         wglb: 'medieval_weapons_pack/Sword_Big.glb' },
    vampire:     { weapon: 'vampire_w0',     shield: 'vampire_s0',     style: 'stab',  wname: '붉은 발톱',          sname: '천사 반지',         wglb: 'kaykit_weapon_bits/fistweapon_b_stacked.glb' },
    druid:       { weapon: 'druid_w0',       shield: 'druid_s0',       style: 'cast',  wname: '고대 자연 지팡이',   sname: '나뭇잎 관',         wglb: 'kaykit_weapon_bits/staff_b.glb' },
    cleric:      { weapon: 'cleric_w0',      shield: 'cleric_s0',      style: 'cast',  wname: '축복의 홀',          sname: '기도서',            wglb: 'kaykit_weapon_bits/staff_b.glb' }
  };
  var STATE_DURATION = { land: 0.30, hurt: 0.34, victory: 1.00, greet: 0.90 };

  /* ================================================================ 1) 순수 포즈 함수 (THREE 비의존 · 결정적) */
  function clamp01(v) { v = +v; return v < 0 ? 0 : v > 1 ? 1 : (isFinite(v) ? v : 0); }
  function seg01(u, a, b) { return clamp01((u - a) / Math.max(1e-6, b - a)); }
  function easeOut3(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
  function easeInOut2(t) { t = clamp01(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function round4(v) { return Math.round(v * 10000) / 10000; }
  function zeroPose() { return { y: 0, pitch: 0, roll: 0, yaw: 0, sx: 1, sy: 1, sz: 1 }; }
  function normPose(p) {
    if (!p) return zeroPose();
    return { y: +p.y || 0, pitch: +p.pitch || 0, roll: +p.roll || 0, yaw: +p.yaw || 0, sx: p.sx == null ? 1 : +p.sx, sy: p.sy == null ? 1 : +p.sy, sz: p.sz == null ? 1 : +p.sz };
  }

  /* 대기 호흡 — 1.75Hz 가슴 부풀림 + 미세 부유 + 느린 좌우 시선 */
  function idle(t, o) {
    o = o || {};
    var ph = +o.phase || 0, w = TAU * 1.75, br = Math.sin(t * w + ph), sw = Math.sin(t * w * 0.42 + ph * 1.7);
    return normPose({
      y: 0.012 * br + 0.004 * Math.sin(t * w * 2 + ph),
      pitch: 0.014 * Math.sin(t * w * 0.5 + ph * 0.6) + 0.006 * br,
      roll: 0.020 * sw,
      yaw: 0.024 * Math.sin(t * w * 0.33 + ph * 0.4),
      sx: 1 - 0.010 * br, sy: 1 + 0.020 * br, sz: 1 - 0.010 * br
    });
  }

  /* 달리기 — 속도 비례로 전방 기울기 · 보폭 바운스 · 교차 롤
     v172(#71383): gait(보폭 위상)를 넘기면 상하 바운스·롤·요·스쿼시가 전역 시계 t 가 아니라
     실제 보폭 위상(stride)에 동기된다 → 발이 미끄러지지 않고 몸이 스텝에 맞춰 튄다. */
  function run(t, speed, styleKey, gait) {
    var S = STYLES[styleKey] || STYLES.swing;
    var k = clamp01((+speed || 6) / 7.5);
    var f = TAU * (1.85 + 1.35 * k), s, c;
    var hasG = !!(gait && isFinite(+gait.stride));
    if (hasG) { s = Math.sin(+gait.stride); c = Math.cos(+gait.stride); }
    else { s = Math.sin(t * f); c = Math.cos(t * f); }
    var gk = (gait && gait.k != null) ? clamp01(gait.k) : 1;
    var walkK = (gait && gait.clip === 'walk' && gait.mode === 'walk') ? 0.62 : 1; /* 걷기는 달리기보다 덜 기울어진다 */
    return normPose({
      y: (gait && gait.bob != null) ? +gait.bob : 0.020 * (0.6 + 0.6 * k) * Math.abs(s),
      pitch: (0.085 + 0.085 * k) * S.lean * walkK,
      roll: 0.055 * s * (0.8 + 0.3 * S.twist) * gk,
      yaw: 0.060 * c * gk,
      sx: 1 - 0.022 * Math.abs(c) * gk, sy: 1 + 0.032 * Math.abs(s) * gk, sz: 1 - 0.022 * Math.abs(c) * gk
    });
  }

  /* ================================================================ 1.5) v172(#71383) 보행 자연화 게이트 (순수 함수 · THREE 비의존)
     속도 비례 재생속도(speed / refSpeed, 클램프 0.7~1.45) · 걷기↔달리기 히스테리시스 ·
     정지 → 부드러운 블렌드 · 정지 전환 시 감쇠 · 보폭 위상 동기 상하 바운스(bob) */
  var V172_WALK = {
    walkMax: 3.0, walkMaxExit: 2.55,   /* 걷기↔달리기 경계(달리기→걷기로 내려올 때는 −0.45 히스테리시스) */
    refWalk: 2.6, refRun: 7.4,         /* 클립 기준 속도(m/s) — 재생속도 = speed / ref */
    tsMin: 0.7, tsMax: 1.45,           /* 저속·과속 클램프 */
    movingMin: 0.25,                   /* 이 이하 = 정지 */
    blendIn: 0.10, stopDecay: 0.20,    /* 정지→이동 블렌드(초) · 정지 전환 감쇠(초) */
    cadenceRun: 1.62, cadenceWalk: 1.05, /* 보폭 주기(Hz, 1주기 = 좌우 2보) */
    bobRun: 0.052, bobWalk: 0.030      /* 보폭 동기 상하 바운스 진폭(m) */
  };
  function gaitNew() { return { mode: 'idle', clip: 'walk', k: 0, rate: 1, stride: 0.85, cadence: 0, bob: 0, speed: 0 }; }
  function walkModeOf(speed, prev) {
    speed = +speed || 0;
    if (!(speed > V172_WALK.movingMin)) return 'idle';
    if (prev === 'run') return speed < V172_WALK.walkMaxExit ? 'walk' : 'run';
    return speed >= V172_WALK.walkMax ? 'run' : 'walk';
  }
  function walkRateOf(speed, mode) {
    speed = +speed || 0;
    var ref = mode === 'walk' ? V172_WALK.refWalk : V172_WALK.refRun;
    var r = speed / ref;
    return r < V172_WALK.tsMin ? V172_WALK.tsMin : (r > V172_WALK.tsMax ? V172_WALK.tsMax : r);
  }
  function gaitStep(g, speed, dt) {
    if (!g) g = gaitNew();
    dt = +dt || 0; if (dt < 0) dt = 0; if (dt > 0.06) dt = 0.06;
    speed = Math.max(0, +speed || 0);
    var mode = walkModeOf(speed, g.mode);
    if (mode === 'idle') {
      g.k = Math.max(0, g.k - dt / V172_WALK.stopDecay);              /* 정지 전환: 감쇠 */
      g.rate = V172_WALK.tsMin + (g.rate - V172_WALK.tsMin) * g.k;    /* 재생속도도 함께 가라앉는다 */
    } else {
      g.k = Math.min(1, g.k + dt / V172_WALK.blendIn);                /* 정지 → 부드러운 블렌드 */
      var target = walkRateOf(speed, mode);
      g.rate = g.rate + (target - g.rate) * Math.min(1, dt * 14);     /* 속도 변화에 부드럽게 추종 */
      g.clip = mode;                                                  /* 감쇠 중 이어 달릴 마지막 클립 */
    }
    var cad = (g.clip === 'run' ? V172_WALK.cadenceRun : V172_WALK.cadenceWalk) * g.rate;
    g.cadence = cad;
    g.stride += dt * TAU * cad;
    if (g.stride >= TAU * 4) g.stride -= TAU * 4;
    var amp = (g.clip === 'run' ? V172_WALK.bobRun : V172_WALK.bobWalk);
    g.bob = amp * Math.abs(Math.sin(g.stride)) * g.k;
    g.mode = mode; g.speed = speed;
    return g;
  }
  var V172_API = { WALK: V172_WALK, newGait: gaitNew, step: gaitStep, modeOf: walkModeOf, rateOf: walkRateOf, run: run }; 

  /* 점프 상승 — 세로 스트레치, 살짝 앞으로 */
  function jump(u) {
    u = clamp01(u);
    var s = Math.sin(u * Math.PI);
    return normPose({
      y: 0.04 * s,
      pitch: 0.06 * s,
      roll: 0,
      yaw: 0,
      sx: 1 - 0.050 * s, sy: 1 + 0.085 * s, sz: 1 - 0.050 * s
    });
  }

  /* 착지 스쿼시 — u=0 납작(세로 0.78) → 반동 오버슈트 → 1 로 수렴 */
  function land(u) {
    u = clamp01(u);
    var damp = Math.exp(-u * 4.2), osc = Math.cos(u * Math.PI * 2.0);
    var sq = -0.22 * osc * damp;
    var w = osc > 0 ? 1 : 0.55;
    return normPose({
      y: -0.05 * Math.max(0, osc) * damp,
      pitch: 0.10 * Math.max(0, osc) * damp,
      roll: 0,
      yaw: 0,
      sx: 1 - sq * 0.62 * w, sy: 1 + sq, sz: 1 - sq * 0.62 * w
    });
  }

  /* 피격 넉백 흔들림 — 뒤로 젖힘 + 3.5회 감쇠 롤 */
  function hurt(u) {
    u = clamp01(u);
    var env = Math.pow(1 - u, 1.45);
    var wob = Math.sin(u * Math.PI * 7);
    var wob2 = Math.sin(u * Math.PI * 3.5);
    return normPose({
      y: -0.055 * env,
      pitch: -0.17 * env,
      roll: 0.25 * wob * env,
      yaw: 0.11 * wob2 * env,
      sx: 1 + 0.085 * env, sy: 1 - 0.11 * env, sz: 1 + 0.045 * env
    });
  }

  /* 승리 점프 만세 — 1.0초 동안 2회 홉 + 좌우 환호 스웨이 */
  function victory(u) {
    u = clamp01(u);
    var hop = Math.abs(Math.sin(u * Math.PI * 2));
    var env = Math.sin(Math.min(1, u * 1.08) * Math.PI);
    return normPose({
      y: 0.34 * hop * (0.75 + 0.25 * env),
      pitch: -0.10 * hop,
      roll: 0.09 * Math.sin(u * Math.PI * 4),
      yaw: 0.24 * Math.sin(u * Math.PI * 2),
      sx: 1 - 0.040 * hop, sy: 1 + 0.070 * hop, sz: 1 - 0.040 * hop
    });
  }

  /* 인사·손 흔들기 — 앞 절 + 고개 끄덕 + 몸 좌우 워브 */
  function greet(u) {
    u = clamp01(u);
    var env = Math.sin(Math.min(1, u * 1.05) * Math.PI);
    var bow = Math.sin(clamp01(u * 1.6) * Math.PI) * (u < 0.62 ? 1 : 0.25);
    var wave = Math.sin(u * Math.PI * 6);
    return normPose({
      y: -0.035 * bow + 0.012 * Math.abs(wave) * env,
      pitch: 0.20 * bow,
      roll: 0.075 * wave * env,
      yaw: 0.10 * wave * env,
      sx: 1 + 0.020 * bow, sy: 1 - 0.035 * bow, sz: 1 + 0.020 * bow
    });
  }

  /* 공격 오버레이 — 스타일별 각도·타이밍. u 0..1, 0/1 경계는 항등
     v162(#68665) 전 직업 칼·무기 바닥 꽂힘 완치 —
       GLTF 공격 클립 + hero.js comboPose 위에 덧씌우던 이 오버레이의 양수 pitch(몸을 앞으로 숙임)와
       음수 y(모델을 땅 밑으로 가라앉힘)가 이중으로 더해져 무기 끝이 바닥으로 파고들었다.
       → 모든 스타일 공격 pitch 는 0 근처(과도한 양수 제거 · 최대 +0.11 rad = 6°), y 는 0 이상(가라앉기 0 · 살짝 뜨는 상향 리듬).
         가로 베기(요 ±)·내려찍기(치켜들기 -0.30 → +0.06)·찌르기(Z 스트레치)·시전(상승 스트레치)·활 당기기(요 반전)의
         고유 실루엣과 타이밍 차이는 그대로 유지한다. */
  function attack(styleKey, u) {
    var p = zeroPose();
    u = clamp01(u);
    if (u <= 0 || u >= 1) return p;
    var key = STYLES[styleKey] ? styleKey : 'swing';
    var S = STYLES[key], a = S.windup, b = S.hitAt;
    var wind = easeOut3(seg01(u, 0, a));
    var strike = easeOut3(seg01(u, a, b));
    var rec = easeInOut2(seg01(u, b, 1));
    var k = 1 - rec;
    var st, sq, pulse;
    if (key === 'chop') {
      /* 내려찍기 — 위로 치켜들며 살짝 젖힘(-0.30) → 몸은 세운 채 앞으로 0.06 만 실어 무게를 싣는다(내려오는 궤적은 GLTF 클립) */
      p.pitch = (-0.30 * wind + 0.36 * strike) * k;
      p.y = 0.03 * wind * k;
      p.roll = (0.06 * wind - 0.12 * strike) * k;
      p.yaw = (0.20 * wind - 0.24 * strike) * k;
      sq = (-0.18 * strike + 0.06 * Math.sin(Math.PI * strike)) * k;
      p.sy = 1 + sq; p.sx = 1 - sq * 0.60; p.sz = p.sx;
      return normPose(p);
    }
    if (key === 'stab') {
      /* 찌르기 — 낮게 파고들지 않고 가슴 높이 수평 찌르기(pitch 최대 +0.10 · y 상향) */
      p.pitch = (-0.04 * wind + 0.14 * strike) * k;
      p.yaw = (0.30 * wind - 0.34 * strike) * k;
      p.roll = (0.08 * wind - 0.08 * strike) * k;
      p.y = 0.02 * strike * k;
      p.sz = 1 + (0.14 * strike - 0.04 * wind) * k;
      p.sx = 1 - (0.05 * strike) * k;
      p.sy = 1 + (0.03 * wind - 0.04 * strike) * k;
      return normPose(p);
    }
    if (key === 'cast') {
      /* 시전 들기 — 뒤로 젖히며 지팡이를 어깨 위로 들고(y ≥ 0 상향) → 몸은 세운 채 앞으로 방출(pitch 최대 +0.04) */
      p.y = (0.05 * wind + 0.03 * strike) * k;
      p.pitch = (-0.16 * wind + 0.20 * strike) * k;
      p.roll = (0.05 * wind + 0.06 * strike) * k;
      p.yaw = (0.06 * wind - 0.10 * strike) * k;
      p.sy = 1 + (0.05 * wind + 0.04 * strike) * k;
      p.sx = 1 - 0.03 * wind * k; p.sz = p.sx;
      return normPose(p);
    }
    if (key === 'draw') {
      /* 활 당기기 — 몸을 뒤로 젖혀 시위를 당기고(-0.10) → 가슴 높이에서 스냅 방출(+0.06) · 바닥 가라앉기 0 */
      p.yaw = (0.26 * wind - 0.42 * strike) * k;
      p.pitch = (-0.10 * wind + 0.16 * strike) * k;
      p.roll = (0.10 * wind - 0.12 * strike) * k;
      p.y = 0.015 * strike * k;
      p.sy = 1 + (0.04 * wind - 0.04 * strike) * k;
      p.sx = 1 - 0.03 * wind * k; p.sz = p.sx;
      return normPose(p);
    }
    if (key === 'fist') {
      /* 주먹 — 어깨 높이 수평 잽(pitch 최대 +0.07 · 가라앉기 0) */
      p.pitch = (-0.05 * wind + 0.12 * strike) * k;
      p.yaw = (0.22 * wind - 0.28 * strike) * k;
      p.roll = (0.06 * wind - 0.07 * strike) * k;
      p.y = 0.02 * strike * k;
      p.sz = 1 + 0.09 * strike * k;
      p.sx = 1 - 0.03 * strike * k;
      return normPose(p);
    }
    /* swing (기본) — 가로 베기: 살짝 감았다가(yaw +0.54) 어깨 높이 수평으로 크게 베어 넘김(yaw -0.90) · pitch 최대 +0.09 */
    p.yaw = (0.54 * wind - 0.90 * strike) * k;
    p.roll = (0.12 * wind - 0.26 * strike) * k;
    p.pitch = (-0.02 * wind + 0.11 * strike) * k;
    p.y = 0.02 * strike * k;
    st = Math.sin(Math.PI * strike) * 0.10 * k;
    p.sy = 1 + st; p.sx = 1 - st * 0.55; p.sz = p.sx;
    return normPose(p);
  }

  function poseFor(state, t, o) {
    o = o || {};
    switch (state) {
      case 'run': return run(t, o.speed, o.style);
      case 'jump': return jump(o.u);
      case 'land': return land(o.u);
      case 'hurt': return hurt(o.u);
      case 'victory': return victory(o.u);
      case 'greet': return greet(o.u);
      case 'attack': return attack(o.style, o.u);
      default: return idle(t, o);
    }
  }

  function styleFor(cls) { return CLASS_STYLE[cls] || 'swing'; }
  function profileFor(cls) { return STYLES[styleFor(cls)] || STYLES.swing; }
  function weaponFor(cls) { return DEFAULT_WEAPON[cls] || DEFAULT_WEAPON.knight; }

  /* ================================================================ 2) 델타 적용/복원 (충돌 0 레이어링) */
  function near(a, b) { return Math.abs(a - b) <= 1e-4; }
  function objQuatOf(rec) { return rec && rec.bone && rec.bone.quaternion; }

  function undoTransform(st, obj) {
    var a = st.applied;
    if (!a || !a.on) return;
    if (a.obj === obj && obj) {
      var pos = obj.position, rot = obj.rotation, sc = obj.scale;
      /* 외부가 값을 덮어썼으면(내가 쓴 값과 다름) 복원하지 않고 그 값을 새 기준으로 인정한다 */
      if (pos && near(pos.y, a.setY)) pos.y = a.baseY;
      if (rot) { if (near(rot.x, a.setRx)) rot.x = a.baseRx; if (near(rot.y, a.setRy)) rot.y = a.baseRy; if (near(rot.z, a.setRz)) rot.z = a.baseRz; }
      if (sc) { if (near(sc.x, a.setSx)) sc.x = a.baseSx; if (near(sc.y, a.setSy)) sc.y = a.baseSy; if (near(sc.z, a.setSz)) sc.z = a.baseSz; }
    }
    a.on = false;
  }

  function applyTransform(st, obj, pose) {
    if (!obj || !obj.position || !obj.rotation || !obj.scale) return;
    var pos = obj.position, rot = obj.rotation, sc = obj.scale;
    var base = { y: pos.y, rx: rot.x, ry: rot.y, rz: rot.z, sx: sc.x, sy: sc.y, sz: sc.z };
    pos.y = base.y + pose.y;
    rot.x = base.rx + pose.pitch; rot.y = base.ry + pose.yaw; rot.z = base.rz + pose.roll;
    sc.x = base.sx * pose.sx; sc.y = base.sy * pose.sy; sc.z = base.sz * pose.sz;
    st.applied = {
      on: true, obj: obj,
      baseY: base.y, baseRx: base.rx, baseRy: base.ry, baseRz: base.rz, baseSx: base.sx, baseSy: base.sy, baseSz: base.sz,
      setY: pos.y, setRx: rot.x, setRy: rot.y, setRz: rot.z, setSx: sc.x, setSy: sc.y, setSz: sc.z
    };
  }

  /* ---- 본(뼈) 애디티브 쿼터니언 — THREE 없이 x/y/z/w 직접 연산 ---- */
  function axisAngleInto(q, ax, ay, az, ang) {
    var h = ang * 0.5, s = Math.sin(h), w = Math.cos(h);
    var qx = ax * s, qy = ay * s, qz = az * s, qw = w;
    var x = q.x, y = q.y, z = q.z, ow = q.w;
    q.x = ow * qx + x * qw + y * qz - z * qy;
    q.y = ow * qy - x * qz + y * qw + z * qx;
    q.z = ow * qz + x * qy - y * qx + z * qw;
    q.w = ow * qw - x * qx - y * qy - z * qz;
  }
  function undoBone(rec) {
    if (!rec || !rec.applied) return;
    var q = objQuatOf(rec);
    if (q && rec.set && rec.base && near(q.x, rec.set.x) && near(q.y, rec.set.y) && near(q.z, rec.set.z) && near(q.w, rec.set.w)) {
      q.x = rec.base.x; q.y = rec.base.y; q.z = rec.base.z; q.w = rec.base.w;
    }
    rec.applied = false;
  }
  function applyBone(rec, ax, ay, az, ang) {
    var q = objQuatOf(rec);
    if (!q || !isFinite(ang) || Math.abs(ang) < 1e-5) return;
    rec.base = { x: q.x, y: q.y, z: q.z, w: q.w };
    axisAngleInto(q, ax, ay, az, ang);
    rec.set = { x: q.x, y: q.y, z: q.z, w: q.w };
    rec.applied = true;
  }

  var BONE_NAMES = {
    upperR: ['upperarmr', 'upperarm.r', 'UpperArm_R', 'UpperArm_R_', 'upper_arm.r', 'upper_arm.R'],
    upperL: ['upperarml', 'upperarm.l', 'UpperArm_L', 'UpperArm_L_', 'upper_arm.l', 'upper_arm.L'],
    lowerR: ['lowerarmr', 'lowerarm.r', 'LowerArm_R', 'LowerArm_R_', 'forearmr', 'lower_arm.r'],
    lowerL: ['lowerarml', 'lowerarm.l', 'LowerArm_L', 'LowerArm_L_', 'forearml', 'lower_arm.l'],
    head: ['head', 'Head', 'Head_'],
    /* v170(44476): 보행 모션 절차 스윙용 다리 뼈 (knight·rogue·barbarian·공유리그 7종) */
    upperLegR: ['upperlegr', 'upperleg.r', 'UpperLeg_R', 'UpperLeg_R_', 'upper_leg.r', 'thigh.r', 'thighr'],
    upperLegL: ['upperlegl', 'upperleg.l', 'UpperLeg_L', 'UpperLeg_L_', 'upper_leg.l', 'thigh.l', 'thighl'],
    lowerLegR: ['lowerlegr', 'lowerleg.r', 'LowerLeg_R', 'LowerLeg_R_', 'lower_leg.r', 'shin.r', 'shinr'],
    lowerLegL: ['lowerlegl', 'lowerleg.l', 'LowerLeg_L', 'LowerLeg_L_', 'lower_leg.l', 'shin.l', 'shinl']
  };

  function findBones(hero) {
    var out = {};
    var model = hero && hero.model;
    if (!model || typeof model.getObjectByName !== 'function') return out;
    for (var k in BONE_NAMES) {
      if (!Object.prototype.hasOwnProperty.call(BONE_NAMES, k)) continue;
      var list = BONE_NAMES[k];
      for (var i = 0; i < list.length; i++) {
        var o = null; try { o = model.getObjectByName(list[i]); } catch (e) { o = null; }
        if (o && o.quaternion) { out[k] = o; break; }
      }
    }
    return out;
  }

  function undoBones(st) {
    if (!st.boneRecs) return;
    for (var k in st.boneRecs) if (Object.prototype.hasOwnProperty.call(st.boneRecs, k)) undoBone(st.boneRecs[k]);
  }
  function applyBones(st, state, u, env) {
    if (!st.boneRecs) return;
    var R = st.boneRecs;
    function put(key, ax, ay, az, ang) { if (R[key]) applyBone(R[key], ax, ay, az, ang); }
    if (state === 'victory') {
      var hop = Math.abs(Math.sin(u * Math.PI * 2));
      var swing = Math.sin(u * Math.PI * 4);
      /* 양팔 만세 — 어깨를 위로 올리고 전완을 흔든다 */
      put('upperR', 0, 0, 1, -(0.34 + 0.18 * hop));
      put('upperL', 0, 0, 1, (0.34 + 0.18 * hop));
      put('lowerR', 1, 0, 0, 0.24 * swing * env);
      put('lowerL', 1, 0, 0, -0.24 * swing * env);
      put('head', 1, 0, 0, -0.10 * hop);
    } else if (state === 'greet') {
      var wave = Math.sin(u * Math.PI * 6) * env;
      /* 오른손 흔들기 — 어깨 살짝 들고 전완을 좌우로 워브, 고개 끄덕 */
      put('upperR', 0, 0, 1, -(0.26 + 0.30 * env));
      put('lowerR', 0, 0, 1, 0.55 * wave);
      put('lowerR', 1, 0, 0, -0.20 * env);
      put('head', 1, 0, 0, 0.14 * Math.sin(clamp01(u * 2.2) * Math.PI));
    } else if (state === 'run') {
      /* v172(71383): 팔·다리 스윙을 전역 시계가 아닌 보폭 위상(gait.stride)에 동기 — 속도 변화·정지 감쇠에도 발과 몸이 따로 놀지 않는다 */
      var step = Math.sin(st.gait ? st.gait.stride : st.t * TAU * 2.4) * (st.gait ? (0.55 + 0.45 * st.gait.k) * (0.72 + 0.28 * clamp01((st.gait.speed || 0) / 7.4)) : 1);
      /* v170(44476): 보행 모션 100% 보장 — GLTF Running_A 클립 위에 또렷한 팔·다리 스윙을 절차적으로 얹는다(클립 누락·정지 시에도 다리가 움직인다) */
      put('upperR', 1, 0, 0, 0.22 * step);
      put('upperL', 1, 0, 0, -0.22 * step);
      put('upperLegR', 1, 0, 0, -0.34 * step);
      put('upperLegL', 1, 0, 0, 0.34 * step);
      put('lowerLegR', 1, 0, 0, Math.max(0, 0.30 * step));
      put('lowerLegL', 1, 0, 0, Math.max(0, -0.30 * step));
    }
  }

  /* ================================================================ 3) 히어로 부착 · 프레임 틱 */
  function heroNode(api) {
    if (!api) return null;
    if (api._mr && api._mr.node) return api._mr.node;
    return api.motionRoot || api.fit || null;
  }

  function holderOf(api) {
    try {
      var mode = (D.app && D.app.mode) || '';
      if (mode === 'field' && W.field && W.field.hero === api) return { mode: 'field', holder: W.field, player: W.field.player };
      if (mode === 'dungeon' && W.dungeon && W.dungeon.hero === api) return { mode: 'dungeon', holder: W.dungeon, player: W.dungeon.player };
    } catch (e) {}
    return null;
  }

  function makeState(api) {
    var cls = (api && api.cls) || 'knight';
    var seed = 0; for (var i = 0; i < cls.length; i++) seed = (seed * 31 + cls.charCodeAt(i)) % 997;
    return {
      version: VERSION, api: api, cls: cls, t: 0, phase: (seed % 628) / 100,
      state: 'idle', land: 0, hurt: 0, victory: 0, greet: 0,
      prevJump: false, prevHp: null, prevSwingHurt: false, bootGreeted: false,
      applied: { on: false }, boneRecs: null, bonesReady: false,
      gait: gaitNew(),   /* v172(71383): 보행 게이트 상태(속도 비례 재생속도 · 블렌드/감쇠 · 보폭 위상) */
      counts: { idle: 0, run: 0, jump: 0, land: 0, hurt: 0, victory: 0, greet: 0, attack: 0 },
      lastPose: zeroPose(), lastU: 0
    };
  }

  function attachHero(api) {
    if (!api || typeof api !== 'object') return null;
    if (api._v161ca) return api._v161ca;
    var st = makeState(api);
    api._v161ca = st;
    api.charAnims = st;
    if (typeof api.update === 'function' && !api.update._v161ca) {
      var origUpdate = api.update;
      var wrapped = function (dt) {
        try { undoTransform(st, heroNode(api)); undoBones(st); } catch (e) {}
        var r = origUpdate.apply(this, arguments);
        try { tickHero(api, dt); } catch (e) {}
        return r;
      };
      wrapped._v161ca = 1; wrapped.__v161orig = origUpdate;
      api.update = wrapped;
    }
    if (typeof api.cheer === 'function' && !api.cheer._v161ca) {
      var origCheer = api.cheer;
      var wc = function () {
        var r = origCheer.apply(this, arguments);
        try { st.victory = Math.max(st.victory, STATE_DURATION.victory); } catch (e) {}
        return r;
      };
      wc._v161ca = 1; wc.__v161orig = origCheer;
      api.cheer = wc;
    }
    api.greet = function () { return play(api, 'greet'); };
    api.charHurt = function () { return play(api, 'hurt'); };
    api.charAnimsState = function () { return stateOf(api); };
    /* 기본 3D 무기 안전망 — hero.js 가 생성 직후 이미 V134W.equip 을 요청하므로 즉시 재요청하지 않는다(중복 부착 0).
       로딩 실패·누락 시에만 지연 재시도(1.2s → 3.2s → 5.2s)로 기본 무기를 확실히 손에 쥐게 한다. */
    if (!api._previewMode) {
      try {
        if (typeof root.setTimeout === 'function') {
          root.setTimeout(function () { try { ensureDefaultWeapon(api); } catch (e) {} }, 1200);
          root.setTimeout(function () { try { ensureDefaultWeapon(api); } catch (e) {} }, 3200);
          root.setTimeout(function () { try { ensureDefaultWeapon(api); } catch (e) {} }, 5200);
        }
      } catch (e) {}
    }
    return st;
  }

  function tickHero(api, dt) {
    var st = api && api._v161ca; if (!st) return;
    dt = +dt || 0; if (dt < 0) dt = 0; if (dt > 0.06) dt = 0.06;
    st.t += dt;
    var cls = api.cls || st.cls; st.cls = cls;
    var styleKey = styleFor(cls);
    var node = heroNode(api);
    if (!node) return;

    var ctx = holderOf(api), p = ctx && ctx.player || null, Fd = ctx && ctx.holder || null;
    /* 점프/착지 감지 — 필드는 p.jumping, 던전은 p.jumpY */
    var jumping = false, jumpU = 0;
    if (p) {
      var jy = +p.jumpY || 0, py = +p.y || 0;
      jumping = !!(p.jumping || jy > 0.05);
      jumpU = clamp01(Math.max(py, jy) / 0.95);
    } else {
      var cur0 = api.cur || '';
      jumping = cur0 === 'Jump' || cur0 === 'Jump_Full_Short' || cur0 === 'Jump_Idle';
      jumpU = jumping ? 0.5 : 0;
    }
    if (!jumping && st.prevJump) st.land = STATE_DURATION.land;
    st.prevJump = jumping;

    /* 피격 감지 — HP 감소 또는 hero._swing.type==='hurt' 진입 */
    if (p && p.hp != null && isFinite(+p.hp)) {
      var hp = +p.hp;
      if (st.prevHp != null && hp < st.prevHp - 0.5) st.hurt = Math.max(st.hurt, STATE_DURATION.hurt);
      st.prevHp = hp;
    } else st.prevHp = null;
    var sw = api._swing || null;
    var isHurtSwing = !!(sw && sw.type === 'hurt');
    if (isHurtSwing && !st.prevSwingHurt) st.hurt = Math.max(st.hurt, STATE_DURATION.hurt);
    st.prevSwingHurt = isHurtSwing;

    if (st.land > 0) st.land = Math.max(0, st.land - dt);
    if (st.hurt > 0) st.hurt = Math.max(0, st.hurt - dt);
    if (st.victory > 0) st.victory = Math.max(0, st.victory - dt);
    if (st.greet > 0) st.greet = Math.max(0, st.greet - dt);

    /* 필드 등장 첫 인사 — 한 번만, 다른 동작(착지·피격·승리·공격·점프)이 전부 끝난 뒤 서 있을 때 */
    if (ctx && ctx.mode === 'field' && !api._previewMode && !st.bootGreeted && st.t > 0.9 && !sw && !jumping && st.land <= 0 && st.hurt <= 0 && st.victory <= 0 && st.greet <= 0 && ((+p.speed || 0) < 0.25)) {
      st.bootGreeted = true; st.greet = Math.max(st.greet, STATE_DURATION.greet);
    }

    var cur = api.cur || '';
    var moving = false, speed = 0;
    if (p) { speed = +p.speed || 0; moving = speed > 0.25; }
    else { moving = /^(Running|Walking)/.test(cur); speed = moving ? 6 : 0; }
    /* v172(71383): 보행 게이트 스텝 — 속도 비례 재생속도 · 블렌드/감쇠 · 보폭 위상(달리기 포즈·다리 스윙·바운스가 공유) */
    if (!st.gait) st.gait = gaitNew();
    gaitStep(st.gait, moving ? speed : 0, dt);

    var state = 'idle';
    if (st.hurt > 0) state = 'hurt';
    else if (st.victory > 0) state = 'victory';
    else if (st.greet > 0) state = 'greet';
    else if (jumping) state = 'jump';
    else if (st.land > 0) state = 'land';
    else if (moving) state = 'run';
    st.state = state;

    var pose, u = 0;
    if (sw && (sw.type === 'atk' || sw.type === 'skill') && sw.dur > 0) {
      u = clamp01((+sw.t || 0) / sw.dur);
      pose = attack(styleKey, u);
      st.counts.attack++;
      st.state = 'attack';
    } else if (state === 'hurt') {
      u = clamp01(1 - st.hurt / STATE_DURATION.hurt);
      pose = hurt(u); st.counts.hurt++;
    } else if (state === 'victory') {
      u = clamp01(1 - st.victory / STATE_DURATION.victory);
      pose = victory(u); st.counts.victory++;
    } else if (state === 'greet') {
      u = clamp01(1 - st.greet / STATE_DURATION.greet);
      pose = greet(u); st.counts.greet++;
    } else if (state === 'jump') {
      u = jumpU;
      pose = jump(u); st.counts.jump++;
    } else if (state === 'land') {
      u = clamp01(1 - st.land / STATE_DURATION.land);
      pose = land(u); st.counts.land++;
    } else if (state === 'run') {
      u = 0;
      pose = run(st.t, speed || 6, styleKey, st.gait); st.counts.run++;
    } else {
      u = 0;
      pose = idle(st.t, { phase: st.phase }); st.counts.idle++;
    }
    st.lastPose = pose; st.lastU = u;
    applyTransform(st, node, pose);

    if (!st.bonesReady) { st.bonesReady = true; try { st.boneRecs = null; var B = findBones(api); st.boneRecs = {}; for (var k in B) st.boneRecs[k] = { bone: B[k], applied: false }; } catch (e) { st.boneRecs = null; } }
    try { var envA = state === 'greet' || state === 'victory' ? Math.sin(Math.min(1, u * 1.05) * Math.PI) : 0; applyBones(st, st.state, u, envA); } catch (e) {}
  }

  function play(hero, name) {
    if (!hero) return false;
    var st = hero._v161ca || attachHero(hero);
    if (!st) return false;
    var n = String(name || '').toLowerCase();
    if (n === 'victory' || n === 'cheer') { st.victory = Math.max(st.victory, STATE_DURATION.victory); st.state = 'victory'; return true; }
    if (n === 'greet' || n === 'wave' || n === 'hello') { st.greet = Math.max(st.greet, STATE_DURATION.greet); st.state = 'greet'; return true; }
    if (n === 'hurt' || n === 'hit') { st.hurt = Math.max(st.hurt, STATE_DURATION.hurt); st.state = 'hurt'; return true; }
    if (n === 'land') { st.land = Math.max(st.land, STATE_DURATION.land); st.state = 'land'; return true; }
    return false;
  }

  function stateOf(hero) {
    var st = hero && hero._v161ca; if (!st) return null;
    return {
      version: VERSION, cls: st.cls, state: st.state, t: round4(st.t),
      land: round4(st.land), hurt: round4(st.hurt), victory: round4(st.victory), greet: round4(st.greet),
      weaponStyle: styleFor(st.cls), counts: Object.assign({}, st.counts),
      lastPose: st.lastPose, lastU: round4(st.lastU), bones: st.boneRecs ? Object.keys(st.boneRecs).length : 0,
      gait: st.gait ? { mode: st.gait.mode, clip: st.gait.clip, k: round4(st.gait.k), rate: round4(st.gait.rate), stride: round4(st.gait.stride), bob: round4(st.gait.bob) } : null
    };
  }

  function detach(api) {
    var st = api && api._v161ca; if (!st) return false;
    try { undoTransform(st, heroNode(api)); } catch (e) {}
    try { undoBones(st); } catch (e) {}
    if (api.update && api.update._v161ca) { api.update = api.update.__v161orig || api.update; }
    if (api.cheer && api.cheer._v161ca) { api.cheer = api.cheer.__v161orig || api.cheer; }
    try { delete api._v161ca; delete api.charAnims; } catch (e) { api._v161ca = null; }
    return true;
  }

  /* ================================================================ 4) 필드 펫 레이어 (동반·야생·카페·타이틀·분대) */
  function attachPet(pet) {
    if (!pet || typeof pet !== 'object' || pet._v161caPet) return null;
    var st = { version: VERSION, pet: pet, t: 0, phase: ((String(pet.key || 'p').length * 0.7) % 6.28), applied: { on: false }, state: 'idle', counts: { idle: 0, run: 0, cheer: 0, hurt: 0 }, lastPose: zeroPose() };
    pet._v161caPet = st;
    if (typeof pet.update === 'function' && !pet.update._v161caPet) {
      var orig = pet.update;
      var wrapped = function (dt) {
        try { undoTransform(st, pet.model); } catch (e) {}
        var r = orig.apply(this, arguments);
        try { tickPet(pet, dt); } catch (e) {}
        return r;
      };
      wrapped._v161caPet = 1; wrapped.__v161orig = orig;
      pet.update = wrapped;
    }
    return st;
  }

  function tickPet(pet, dt) {
    var st = pet && pet._v161caPet; if (!st) return;
    dt = +dt || 0; if (dt < 0) dt = 0; if (dt > 0.06) dt = 0.06;
    st.t += dt;
    var model = pet.model; if (!model) return;
    var state = pet.state || pet.cur || 'idle';
    var kh = Math.max(0.45, Math.min(1.15, (+pet.height || 0.8) / 0.8)); /* 몸집 비례 진폭 */
    var pose;
    if (state === 'cheer' || state === 'dance') {
      var u = clamp01((+pet.stateT || 0) / 0.62);
      pose = victory(u); pose.y = 0; pose.yaw = 0; /* 펫은 그룹 위치가 월드 루프 소유 → y 는 스케일 홉으로 표현 */
      pose.sy = 1 + (pose.sy - 1) * 1.5 * kh; pose.sx = 1 - (pose.sy - 1) * 0.55; pose.sz = pose.sx;
      st.counts.cheer++;
    } else if (state === 'hurt') {
      var uh = clamp01((+pet.stateT || 0) / 0.62);
      pose = hurt(uh); pose.y = 0; pose.roll *= 0.7 * kh; pose.sx = 1 + (pose.sx - 1) * kh; pose.sy = 1 + (pose.sy - 1) * kh; pose.sz = 1 + (pose.sz - 1) * kh;
      st.counts.hurt++;
    } else if (state === 'run' || state === 'walk') {
      var sp = state === 'run' ? 6.2 : 3.2;
      pose = run(st.t, sp, 'swing'); pose.y = 0; pose.pitch *= 0.35 * kh; pose.roll *= 0.7 * kh; pose.yaw = 0;
      pose.sy = 1 + (pose.sy - 1) * kh; pose.sx = 1 + (pose.sx - 1) * kh; pose.sz = 1 + (pose.sz - 1) * kh;
      st.counts.run++;
    } else {
      pose = idle(st.t, { phase: st.phase }); pose.y = 0; pose.pitch *= 0.5; pose.yaw = 0;
      pose.sy = 1 + (pose.sy - 1) * kh; pose.sx = 1 + (pose.sx - 1) * kh; pose.sz = 1 + (pose.sz - 1) * kh;
      st.counts.idle++;
    }
    st.state = state; st.lastPose = pose;
    applyTransform(st, model, pose);
  }

  /* ================================================================ 5) 직업별 기본 3D 무기 안전망 */
  function holderNamed(hero, hand, re) {
    var bone = hand === 'R' ? hero.boneR : hero.boneL;
    if (!bone || !bone.children) return null;
    for (var i = 0; i < bone.children.length; i++) { var ch = bone.children[i]; if (ch && re.test(String(ch.name || ''))) return ch; }
    return null;
  }

  function ensureDefaultWeapon(hero) {
    if (!hero || !hero.cls) return { ok: false, reason: 'hero' };
    var cls = hero.cls, map = DEFAULT_WEAPON[cls];
    if (!map) return { ok: false, reason: 'class' };
    var gear = null; try { gear = W.heroGear ? W.heroGear() : null; } catch (e) { gear = null; }
    if (gear && gear.cls && gear.cls !== cls) gear = null; /* 다른 클래스 히어로(미리보기 등)에 게임 장비를 섞지 않는다 */
    if (gear && gear.weaponOn === false) return { ok: false, reason: 'bare' };
    var ward = W.WardrobeAttach || D.WardrobeAttach || root.WardrobeAttach;
    if (ward && typeof ward.getAttachment === 'function') {
      try { if (ward.getAttachment('weapon')) return { ok: false, reason: 'wardrobe' }; } catch (e) {}
    }
    if (holderNamed(hero, 'R', /^held_prop_v134/) || (hero.v134Weapons && hero.v134Weapons.length)) return { ok: true, reason: 'already' };
    var V = W.V134W || D.V134W;
    if (!V || typeof V.equip !== 'function') return { ok: false, reason: 'no-v134w' };
    var shieldOn = !(gear && gear.shieldOn === false);
    var rxId = /^[a-z]+_w[0-2]$/, shxId = /^[a-z]+_s[0-2]$/;
    var wId = (gear && rxId.test(String(gear.equipWeapon || '')) && String(gear.equipWeapon).indexOf(cls + '_') === 0) ? gear.equipWeapon : map.weapon;
    var sId = !shieldOn ? null : ((gear && shxId.test(String(gear.equipShield || '')) && String(gear.equipShield).indexOf(cls + '_') === 0) ? gear.equipShield : map.shield);
    /* 방금(4.5초 내) 같은 슬롯 부착 요청이 이미 진행 중이면 중복 요청하지 않는다 */
    var req = hero._v161V134Req, now = Date.now ? Date.now() : 0;
    if (req && req.weapon && req.weapon.id === wId && (now - req.weapon.at) < 4500) return { ok: true, reason: 'pending', weapon: wId, shield: sId, style: map.style };
    var g = {
      gearLv: (gear && gear.gearLv) || hero.gearLv || 1,
      equipStyle: (gear && gear.equipStyle) || 'A', shieldStyle: (gear && gear.shieldStyle) || 'A',
      tint: gear && gear.tint != null ? gear.tint : null, glow: (gear && gear.glow) || 0,
      armorOn: gear ? gear.armorOn !== false : true, weaponOn: true, shieldOn: shieldOn,
      equipWeapon: wId, equipShield: sId
    };
    try {
      V.equip({ cls: cls, gear: g, mode: hero.nativeRig ? 'native' : 'generic', bones: { R: hero.boneR, L: hero.boneL }, prop: hero.prop, propL: hero.propL, shieldProp: hero.shieldProp, model: hero.model, group: hero.group, api: hero });
      hero._v161DefaultWeapon = { cls: cls, weapon: wId, shield: sId, style: map.style };
      return { ok: true, reason: 'requested', weapon: wId, shield: sId, style: map.style };
    } catch (e) { return { ok: false, reason: 'error' }; }
  }

  /* ================================================================ 6) 전역 훅 (런타임 래핑만 · 기존 모듈 무접촉) */
  function hookClassHero() {
    if (typeof W.makeClassHero === 'function' && !W.makeClassHero._v161ca) {
      var orig = W.makeClassHero;
      var wrapped = function () {
        var h = orig.apply(this, arguments);
        try { if (h) attachHero(h); } catch (e) {}
        return h;
      };
      wrapped._v161ca = 1; wrapped.__v161orig = orig;
      W.makeClassHero = wrapped;
    }
    try { if (W.field && W.field.hero) attachHero(W.field.hero); } catch (e) {}
    try { if (W.dungeon && W.dungeon.hero) attachHero(W.dungeon.hero); } catch (e) {}
  }
  function hookPets() {
    var names = ['makePet', 'makePetMonster'];
    for (var i = 0; i < names.length; i++) {
      (function (name) {
        var orig = W[name];
        if (typeof orig !== 'function' || orig._v161caPetHook) return;
        var wrapped = function () {
          var pet = orig.apply(this, arguments);
          try { if (pet) attachPet(pet); } catch (e) {}
          return pet;
        };
        wrapped._v161caPetHook = 1; wrapped.__v161orig = orig;
        W[name] = wrapped;
      })(names[i]);
    }
  }
  function hookHeroReact() {
    var orig = W.heroReact;
    if (typeof orig !== 'function' || orig._v161ca) return;
    var wrapped = function (kind) {
      var r = orig.apply(this, arguments);
      try {
        var h = W.field && W.field.hero;
        if (h) {
          if (kind === 'victory' || kind === 'levelup') play(h, 'victory');
          else if (kind === 'greet' || kind === 'wave') play(h, 'greet');
        }
      } catch (e) {}
      return r;
    };
    wrapped._v161ca = 1; wrapped.__v161orig = orig;
    W.heroReact = wrapped;
  }
  function hookV134W() {
    var V = W.V134W || D.V134W;
    if (!V || typeof V.equip !== 'function' || V.equip._v161ca) return;
    var orig = V.equip;
    var wrapped = function (o) {
      try {
        if (o && o.api && o.gear) {
          var rec = o.api._v161V134Req || (o.api._v161V134Req = {});
          var now = Date.now ? Date.now() : 0, cls = o.cls || o.api.cls;
          var wId = o.gear.weaponOn === false ? null : (/^[a-z]+_w[0-2]$/.test(String(o.gear.equipWeapon || '')) ? o.gear.equipWeapon : (cls + '_w0'));
          var sId = o.gear.shieldOn === false ? null : (/^[a-z]+_s[0-2]$/.test(String(o.gear.equipShield || '')) ? o.gear.equipShield : (cls + '_s0'));
          if (wId) rec.weapon = { id: wId, at: now };
          if (sId) rec.shield = { id: sId, at: now };
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
    wrapped._v161ca = 1; wrapped.__v161orig = orig;
    V.equip = wrapped;
    if (W.V134W) W.V134W.equip = wrapped;
    if (D.V134W) D.V134W.equip = wrapped;
  }
  function hookAll() { try { hookV134W(); } catch (e) {} try { hookClassHero(); } catch (e) {} try { hookPets(); } catch (e) {} try { hookHeroReact(); } catch (e) {} return true; }

  /* ================================================================ 7) 스캔 · 공개 API */
  function scan() {
    var out = { version: VERSION, classes: CLASSES.length, motions: MOTION_KEYS.slice(), styles: {}, weapons: {}, missing: [] };
    for (var i = 0; i < CLASSES.length; i++) {
      var c = CLASSES[i], st = styleFor(c), w = DEFAULT_WEAPON[c];
      out.styles[c] = st;
      if (!w) { out.missing.push(c + ':weapon'); continue; }
      out.weapons[c] = { weapon: w.weapon, shield: w.shield, style: st, wglb: w.wglb, wname: w.wname, sname: w.sname };
      if (!STYLES[st]) out.missing.push(c + ':style');
    }
    return out;
  }

  var API = {
    version: VERSION, name: 'CharAnims', CLASSES: CLASSES.slice(), CLASS_STYLE: CLASS_STYLE, STYLES: STYLES, DEFAULT_WEAPON: DEFAULT_WEAPON,
    MOTION_KEYS: MOTION_KEYS.slice(), STATE_DURATION: STATE_DURATION,
    v172: V172_API,   /* v172(71383): 보행 자연화 게이트 · 보폭 동기 바운스 */
    idle: idle, run: run, jump: jump, land: land, hurt: hurt, victory: victory, greet: greet, attack: attack,
    pose: poseFor, styleFor: styleFor, profileFor: profileFor, weaponFor: weaponFor,
    attach: attachHero, attachPet: attachPet, play: play, wave: function (h) { return play(h, 'greet'); }, cheer: function (h) { return play(h, 'victory'); }, hit: function (h) { return play(h, 'hurt'); },
    tick: tickHero, tickPet: tickPet, detach: detach, state: stateOf, ensureDefaultWeapon: ensureDefaultWeapon,
    hook: hookAll, scan: scan
  };

  root.CharAnims = API;
  D.V161CharAnims = API;
  W.V161CharAnims = API;

  hookAll();
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
