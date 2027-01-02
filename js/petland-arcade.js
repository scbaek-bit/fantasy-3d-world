/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.1 — 오락실 3대장 (팡팡 러시! · 펫도쿠 · 몬스터 웨이브!) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const THREE = window.THREE;
const W = D.W;
const clamp = D.clamp, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const Sfx = () => window.GameAudio || {};

const SV_UPGRADES = W.SV_UPGRADES = [
  { id: 'atk', ko: '공격력', ic: 'bolt', color: '#ff8a4c', desc: '모든 무기 피해 +8%', max: 8, cost: lv => 30 + lv * 25 },
  { id: 'hp', ko: '최대 HP', ic: 'heart', color: '#ff6f91', desc: '최대 체력 +14', max: 8, cost: lv => 28 + lv * 22 },
  { id: 'regen', ko: '회복', ic: 'heal', color: '#63d97a', desc: '초당 체력 +0.4 회복', max: 5, cost: lv => 36 + lv * 30 },
  { id: 'spd', ko: '이동속도', ic: 'dash', color: '#45c9ff', desc: '이동 속도 +4%', max: 6, cost: lv => 24 + lv * 20 },
  { id: 'magnet', ko: '자석 범위', ic: 'target', color: '#a98bff', desc: '젬 흡수 범위 +0.35m', max: 6, cost: lv => 22 + lv * 18 },
  { id: 'cd', ko: '쿨타임 감소', ic: 'spin', color: '#ffd45e', desc: '무기 쿨다운 -4%', max: 6, cost: lv => 32 + lv * 28 },
  { id: 'proj', ko: '투사체 +1', ic: 'spark', color: '#ff6f91', desc: '투사체 무기 +1개', max: 3, cost: lv => 70 + lv * 70 },
  { id: 'xp', ko: '경험치 +', ic: 'star', color: '#8ce690', desc: '획득 경험치 +8%', max: 6, cost: lv => 26 + lv * 22 }
];
W.arcadeBuyUpgrade = function(id){
  const def = SV_UPGRADES.find(u => u.id === id); const up = D.game.arcade.svUpgrades; if (!def || !up) return { ok: false };
  const lv = up[id] || 0; if (lv >= def.max) return { ok: false, reason: 'max' };
  const cost = def.cost(lv); const sg = D.game.arcade.survivalGold || 0;
  if (sg < cost) return { ok: false, reason: 'coins', cost };
  D.game.arcade.survivalGold = sg - cost; up[id] = lv + 1; D.save();
  try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (e) {}
  return { ok: true, id, lv: up[id], cost, gold: D.game.arcade.survivalGold };
};
W.arcadeUpgradeSpent = function(up){ let sum = 0; SV_UPGRADES.forEach(u => { const lv = (up && up[u.id]) || 0; for (let i = 0; i < lv; i++) sum += u.cost(i); }); return sum; };
W.arcadeRefundUpgrades = function(){
  const a = D.game.arcade; const sum = W.arcadeUpgradeSpent(a.svUpgrades); if (!sum) return { ok: false, refund: 0 };
  a.survivalGold = (a.survivalGold || 0) + sum; SV_UPGRADES.forEach(u => { a.svUpgrades[u.id] = 0; }); D.save();
  try { Sfx().coin && Sfx().coin(); } catch (e) {}
  return { ok: true, refund: sum, gold: a.survivalGold };
};
const AR = W.arcade = {
  active: null, t: 0, stage: 1, mode: null, lastResult: null, hot: null,
  rush: { scene: null, cam: null },
  sv: { scene: null, cam: null },
  pd: null
};
const ELEM_COL = { fire: 0xff8a4c, moon: 0x8fd3ff, gold: 0xffd45e, leaf: 0x8ce690 };

/* ================================================================ 공용 헬퍼 */
function arcadeFloat(text, color, big){
  /* v103(#43637): 동시 1개만 — 이전 문구 교체(게이트 시야 가림 0) · v170(44523): 보스전엔 큰 문구 금지(작은 1줄만) */
  AR._fid = (AR._fid || 0) + 1; AR.floats.length = 0;
  const _bossOn = !!(AR.rush && AR.rush.boss && AR.rush.boss.alive);
  let _t = String(text == null ? '' : text);
  if (_bossOn) { big = false; if (_t.length > 18) _t = _t.slice(0, 17) + '…'; }
  AR.floats.push({ id: AR._fid, text: _t, color: color || '#ffe033', big: !!big, t: 0 });
}
AR.floats = [];
/* v179 병렬4: lowspec(bundle-v121-perf.js · 무접촉) 공식 튜닝 표면 — DPR 비상 하한 1.0 고정 + 모바일 그림자 250ms */
function rushV179TuneLowspec(){
  try {
    const LS = (typeof window !== 'undefined') ? window.CPL_LOWSPEC : null; const I = LS && LS._internals;
    if (!I) return false;
    const steps = I.DPR_STEPS;
    let dprOk = false;
    if (steps && steps.length >= 3) { if (steps[0] < RUSH_V179_DPR_FLOOR) steps[0] = RUSH_V179_DPR_FLOOR; if (steps[1] < RUSH_V179_DPR_FLOOR) steps[1] = RUSH_V179_DPR_FLOOR; dprOk = steps[0] >= RUSH_V179_DPR_FLOOR && steps[1] >= RUSH_V179_DPR_FLOOR; }
    let shOk = false;
    if (I.SHADOW_THROTTLE) { if (!(I.SHADOW_THROTTLE.mobileMs >= RUSH_V179_SHADOW_MS)) I.SHADOW_THROTTLE.mobileMs = RUSH_V179_SHADOW_MS; shOk = I.SHADOW_THROTTLE.mobileMs >= RUSH_V179_SHADOW_MS; }
    return dprOk || shOk;
  } catch (e) { return false; }
}
try { rushV179TuneLowspec(); } catch (e) {}
W.rushV179TuneLowspec = rushV179TuneLowspec;

/* v153 병렬6: 모바일 GPU 병목 패치 헬퍼 — js/petland-v153-perf-fixes.js(window.CPL.PERF_FIXES) 위임 + 안전 폴백 */
function _pfFixes(){ try { return (window.CPL && window.CPL.PERF_FIXES) || null; } catch (e) { return null; } }
function arAnisoCap(){
  try { const pf = _pfFixes(); if (pf && typeof pf.anisotropyCap === 'function') return pf.anisotropyCap(W.renderer); } catch (e) {}
  try { const rr = W && W.renderer; const maxAniso = (rr && rr.capabilities && typeof rr.capabilities.getMaxAnisotropy === 'function' ? rr.capabilities.getMaxAnisotropy() : 0) || 4; return Math.min(4, maxAniso); } catch (e) { return 4; }
}
let _arShLastAt = -1e9;
function arArcadeShadow(rr, quality){
  try { const pf = _pfFixes(); if (pf && typeof pf.applyArcadeShadow === 'function') return pf.applyArcadeShadow(rr, quality, { mobile: !!(W && W.isMobile) }); } catch (e) {}
  try {
    if (!rr || !rr.shadowMap) return null;
    const sm = rr.shadowMap;
    const isMob = !!(W && W.isMobile);
    if (isMob || quality === 'low' || quality === 'ultra') {
      sm.autoUpdate = false;
      if (typeof sm.type === 'number' && sm.type > 1) sm.type = 1; /* PCFShadowMap */
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (now - _arShLastAt >= 250) { sm.needsUpdate = true; _arShLastAt = now; }
      return null;
    }
    sm.autoUpdate = true;
  } catch (e) {}
  return null;
}

/* v104(#56333·#56440): 이중 스티커 POP 글씨 — 크리·연쇄 폭파·분대 +N·보스 격파 순간 팡! */
function rushPop(text, sub, kind, wx, wy, wz){
  try {
    const P = window.CPL_POP; if (!P || !P.show) return null;
    let x, y; const R = AR.rush;
    if (wx != null && R && R.cam && window.THREE && window.THREE.Vector3) {
      if (!rushPop._v) rushPop._v = new window.THREE.Vector3();
      const v = rushPop._v.set(wx, wy != null ? wy : 1.8, wz != null ? wz : 0).project(R.cam);
      if (v.z <= 1) { x = (v.x * 0.5 + 0.5) * window.innerWidth; y = (-v.y * 0.5 + 0.5) * window.innerHeight; }
    }
    /* v142(#63727): 게이트 통과 팝(+N / 분대 a→b · ×N)은 동시 1쌍만 — 새 팝이 오면 이전 게이트 팝을
       즉시 교체해 영웅 위에 +1 / 분대 6→7 / +3 / 분대 3→6 이 수직으로 쌓이던 것을 없엔다.
       (크리·연쇄·회피 팝은 sub 에 '→' 가 없어 그대로 pop-text 자체 규칙을 따른다) */
    const isGatePop = !!(sub && /→/.test(String(sub)));
    if (isGatePop) {
      try { const olds = document.querySelectorAll('#cplPopLayer .cplpop.rush-gatepop'); for (let i = 0; i < olds.length; i++) { try { olds[i].remove(); } catch (e) {} } } catch (e) {}
    }
    const el = P.show(text, sub, kind || 'combo', x, y);
    if (el && isGatePop) { try { el.classList.add('rush-gatepop'); } catch (e) {} }
    return el;
  } catch (e) { return null; }
}

/* v108(#56344): 재미 요소 업그레이드 — 순수 로직 헬퍼(상태 의존 없음 · 유닛 테스트 가능) */
function v108SVPickBonus(rng){ const r = (rng || Math.random)(); return r < (1 / 3) ? 'magnet' : r < (2 / 3) ? 'bomb' : 'heal'; }
function v108SVWaveBonus(n){ const w = Math.max(1, n | 0); return { xp: 20 + w * 10, coin: 25 + w * 10, gold: 3 + w }; }
function v108SVWaveSpawnCount(n, stage){ const w = Math.max(1, n | 0); return Math.min(18, 5 + w * 2 + Math.floor(Math.max(1, stage || 1) / 3)); }
function v108SVClimaxNextAt(n){ return Math.max(1, n | 0) * 30; }
function v108RushChainDelay(queueIdx, dist){
  const i = Math.max(0, queueIdx | 0), d = Math.max(0, +dist || 0);
  return RUSH_BOMB_CHAIN_DELAY + Math.min(RUSH_BOMB_CHAIN_MAX, i * RUSH_BOMB_CHAIN_STEP) + Math.min(RUSH_BOMB_CHAIN_DIST_MAX, d * RUSH_BOMB_CHAIN_DIST_K);
}
function v108BossPatternType(patIdx){ return ((Math.max(1, patIdx | 0)) % 2 === 1) ? 'charge' : 'slam'; }
function v108BossChargeHit(squadX, bossX){ return Math.abs((squadX || 0) - (bossX || 0)) <= RUSH_BOSS_CHARGE_HALFX; }
function v108BossSlamHit(squadX, squadZ, tx, tz, rad){ const dx = (squadX || 0) - tx, dz = (squadZ || 0) - tz; return dx * dx + dz * dz <= rad * rad; }

/* ================================================================ v111(#43659): 팡팡 러시! POP·콤보·분대 시각 리뉴얼 — 순수 헬퍼 + 런타임 스타일
   · 콤보 배지(366 COMBO) ↔ 무기 강화 토스트 겹침 0 · 10/30/50/100/250+ 구간 색 진화 · 타격마다 1.22× 탄성 펀치
   · 몬스터/보스 이름표 Y 상향(게이트 숫자와 겹침 0) · ×40 분대는 화력 100% 유지 + 3D 쫄병만 캡 */
/* v111 PURE HELPERS START */
/* v120(#59502): "러시도 분대가 곱하기 만큼 늘어나??" — 실제 인원(1~140)은 배율 그대로 · 3D 쫄병을 18→28명(5열)으로 증설 · 29명 초과분은 정예 황금 오라로 승격 + 배율 게이트 순간 군단 팽창 펄스 */
const RUSH_SQUAD_CAP = 140;                    /* 실제 분대 상한 — 모든 게이트 연산·화력 계산이 이 캡 하나를 공유 */
const RUSH_SQUAD_VIS_CAP = 28;                 /* 3D 화면에 그리는 쫄병 메시 상한 — 실제 R.squadN·화력은 100% 그대로 */
const RUSH_SQUAD_VIS_SCALE = 0.51;             /* v135: 0.62 → 0.51 (−18%) — 작아진 쫄병으로 다리를 더 넓게 채운다 */
const RUSH_LEADER_VIS_SCALE = 1.11;            /* v135: 1.35 → 1.11 (−18%) — 주인공 크게 + 부대와 균형 */
const RUSH_V_ROWS = [2, 4, 6, 8, 8];           /* 주인공 뒤 V자 후방 대형: 앞줄 2 → 4 → 6 → 8 → 8 (합 28) */
const RUSH_V_GAP_X = 1.16, RUSH_V_Z0 = 1.38, RUSH_V_GAP_Z = 0.68, RUSH_V_SLANT_Z = 0.15, RUSH_V_LEADER_Z = 0.70; /* v135: 대형 좌우 +14%·앞뒤 확대 — 작아진 쫄병이 겹치지 않고 다리를 채우되 마지막 열은 화면 안(z≈-4.0) */
const RUSH_ELITE_STEP = 8;                     /* 29명(리더+28) 초과부터 8명마다 정예 황금 쫄병 1명 승격 */
const RUSH_SQUAD_PULSE_DUR = 0.55;             /* 게이트 통과 순간 군단 팽창 펄스 길이(초) */
/* v160 밸런스(44202): 분대·화력 소프트캡 — 16명까지 ×배율 그대로, 44명부터 ×배율 가산분 25%만 반영 · 추가 인원 배율은 8명까지 100% 이후 35% · 연사 하한 0.07s */
const RUSH_SQUAD_SOFT = 16;
const RUSH_SQUAD_SOFT_FULL = 44;
const RUSH_SQUAD_SOFT_MIN_K = 0.25;
const RUSH_FIRE_CD_FLOOR = 0.06; /* v177: 0.07 → 0.06 (최대 연사 +17%) */
const RUSH_EXTRA_SOFT = 8;
const RUSH_EXTRA_SOFT_K = 0.35;
/* v162(44252): 대량 분대 그래픽 보호 — 최소 DPR 하한(해상도 뭉개짐 0) + 탄환 이펙트 밀도 상한 */
const RUSH_SAFE_MIN_DPR = 1.15;        /* 서바이벌 SV_SAFE_MIN_DPR 과 동일 하한 — 러시 중 DPR 이 이 아래로 내려가지 않는다 */
const RUSH_FX_TRAIL_BUDGET = 4;        /* 프레임당 탄환 꼬리 스프라이트 버스트 상한(기존 대량 분대에서 프레임당 ~24개) */
const RUSH_FX_SPARK_BUDGET = 3;        /* 프레임당 3D 파편(createSparkBurst) 상한(모델 탄 비행 중 0.1/0.14 확률 폭주 차단) */
const RUSH_MUZZLE_MAX = 6;             /* 한 일제사격 머즐 플래시 상한(12줄기 → 6개, 줄기 사이 간격은 유지) */
/* v171(44595·44597) — 무기 계열별 3D 투사체 · OVERDRIVE 펀치 · 스크롤 가속 · DPR 상한 · 분대 증발 방지 */
const RUSH_V171_OD_FOV = 6;            /* OVERDRIVE 발동 시 카메라 FOV +6° 부드럽게 lerp */
const RUSH_V171_DPR_CAP = 1.5;         /* 러시 캔버스 DPR 상한 (프레임 끊김 완화) */
const RUSH_V171_DPR_CAP_LOW = 1.0;     /* 저사양·low 품질 러시 DPR 상한 */
const RUSH_V171_HIT_CAP = 3;           /* 44597: 1회 피격 최대 −3명 상한 — 큰 분대도 한 번에 증발하지 않는다 */
const RUSH_V171_FLASH_COL = 0xb59be8;  /* 44597: 보라 문어 피격 플래시 — 흰색 화이트아웃 대신 은은한 연보라 */
const RUSH_V171_FLASH_I = 0.5;         /* 44597: 피격 플래시 발광 세기(기존 1.7 → 0.5) */
const RUSH_V171_PROJ_CAP = 96;         /* 계열별 3D 투사체 풀 상한(InstancedMesh 1콜/계열) */
/* v173(#71511·#71518) — 실기기 44634 「화력 ×23.7 인플레 · 몹이 다가오지도 못함」 + #71511 「느리고 뿌옇게 깨짐」
   · DPR 하한 1.35 — low 등급·저FPS 에서도 픽셀비가 1.35 아래로 내려가지 않아 게이트 숫자·윤곽선이 뭉개지지 않는다(상한 1.5 유지) */
const RUSH_V173_MIN_DPR = 1.35;
/* · S.2+ 화력 지수 H 성장 곡선 정상화 — S.1 공식은 v160 계약 그대로 두고 S.2+ 만 분대^0.50 × 무기실화력^1.75 × (1+0.02×(lv-1)) 로 완만하게 */
const RUSH_V173_H_STREAM_EXP = 0.50;
const RUSH_V173_H_WEAP_EXP = 1.75;
const RUSH_V173_H_WEAP_CAP = 4.2;   /* 무기 실화력 표시 상한(쌍검 2.91 · 화염·번개·레이저 4.2) — Lv.4 진화가 ×20 으로 뛰어 넘지 않게 */
const RUSH_V173_H_LV_K = 0.02;
/* · S.2+ 적 압박 — 기본 HP ×1.5 · 이동 속도 ×1.25 (게이트 뒤에서도 분대 코앞까지 다가온다) */
const RUSH_V173_STAGE_ENEMY_HP_K = 1.5;
const RUSH_V173_STAGE_ENEMY_SPD_K = 1.25;
/* · S.2+ 좋은 게이트 2개마다 화력 Lv +1 (S.1 과 동일한 완만한 성장 — 게이트마다 +1 로 43% 만에 Lv.12~14 폭주하던 것 완화) */
const RUSH_V173_LV_EVERY = 2;
/* · 근접 돌진 미니 웨이브 — 8초 간격(진행도에 따라 5.2초까지 단축)으로 가까운 z(-11)에서 4마리가 달려온다 */
const RUSH_V173_RUSH_INT = 8.0;
const RUSH_V173_RUSH_MIN_INT = 5.2;
const RUSH_V173_RUSH_N = 4;
const RUSH_V173_RUSH_Z = -11.0;
/* · 경량화 — 적 동시 상한 80→56(보스 호위 60→48) · 화면 밖/원거리 장식 컬링 범위 · 드럼통 3줄 → 2줄 */
const RUSH_V173_ENEMY_CAP = 56;
const RUSH_V173_ESCORT_CAP = 48;
const RUSH_V173_DECOR_Z_NEAR = 14;
const RUSH_V173_DECOR_Z_FAR = -82;
/* v177 병렬3 — 오션·러시·웨이브 동작 속도·입력 반응성 튜닝(전→후 수치는 tests/v177-3d-speed.test.js 가 고정) */
const RUSH_V177_STEER_K = 32;          /* 좌우 추종 1차 댐핑 계수(s^-1) — 기존 dt×13(τ≈77ms) → 1-exp(-dt×32)(τ≈31ms) 즉각 반응 */
const RUSH_V177_INPUT_K = 12.5;        /* 조이스틱 목표 이동 속도(m/s) — 9.5 → 12.5 (+32%) */
const RUSH_V177_DRAG_K = 0.030;        /* 좌우 드래그 감도 — 0.022 → 0.030 (+36%) */
const RUSH_V177_BASE_CD = 0.108;       /* 기본 연사 간격 — 0.12 → 0.108 (+11% 연사) */
const RUSH_V177_RATE_PULSE_K = 0.66;   /* ×게이트 통과 직후 연사 펄스 시작 배율 — 0.72 → 0.66 */
const RUSH_V177_FIRE_FLOOR = 0.06;     /* 연사 실효 하한 — 0.08 → 0.06 (+33% 최대 연사) */
const RUSH_V177_BULLET_K = 1.12;       /* 탄속 배율 — 38~106 → 42.6~118.7 m/s */
const RUSH_V177_KB_K = 1.28;           /* 적 피격 넉백 배율 — 1.8 → 2.30 */
const RUSH_V177_KB_DECAY = 11;         /* 넉백 감쇠 — dt×7(τ≈143ms) → dt×11(τ≈91ms) */
const RUSH_V177_DIE_T = 0.36;          /* 처치 시체 잔존 — 0.50 → 0.36초 */
const RUSH_V177_DIE_TS = 2.3;          /* 사망 애니 배속 — 1.7 → 2.3 */
const RUSH_V177_CAM_X_K = 8;           /* 카메라 X 추종 — dt×5 → dt×8 */
const RUSH_V177_CATCHUP_MAX = 0.05;    /* 프레임 드랍 보정 1회 추가 스텝 상한(초) — 20fps 미만에서도 실시간 유지 */
const SV_V177_MAG_PULL_K = 1.5;        /* 일반 자석 젬 흡입 가속·속도 배율 — 1.0 → 1.5× (질질 끌림 제거) */
const SV_V177_MAG_PULL_VMAX = 32;      /* 일반 자석 젬 최고 속도 — 22 → 32 m/s */
const SV_V177_MAG_POP_T = 0.03;        /* 일반 자석 pop-out 시간 — 0.08 → 0.03초 */
const SV_V177_CD_K = 0.90;             /* 서바이벌 무기 쿨타임 배율 — ×0.90 (+11% 공속) */
const SV_V177_PROJ_K = 1.20;           /* 서바이벌 투사체 속도 배율 — ×1.20 */
const SV_V177_KB = 0.36;               /* 서바이벌 잡몹 넉백 계수 — 0.30 → 0.36 */
const SV_V177_KB_DECAY = 12;           /* 서바이벌 넉백 감쇠 — dt×9 → dt×12 */
const SV_V177_DIE_T = 0.40;            /* 서바이벌 처치 시체 잔존 — 0.55 → 0.40초 */
const SV_V177_DIE_TS = 2.2;            /* 서바이벌 사망 애니 배속 — 1.7 → 2.2 */
const SV_V177_PLAYER_SPD = 5.6;        /* 서바이벌 기본 이동 속도 — 5.2 → 5.6 m/s (+7.7%) */
/* v179 병렬4 — 실기기 44671 "그래픽 깨지고 엄청 끊겨" · "총알도 구리고 느리고 깨지고" 근본 수술 */
/* ① DPR 하한 — lowspec 자동해상도(DRS)의 비상 하향 0.85/0.90 을 1.0 으로 고정(글씨·윤곽선 계단현상 0).
      lowspec 은 번들(bundle-v121-perf.js) 안에 있어 손대지 않고, 공식 튜닝 표면(_internals.DPR_STEPS)만 조정한다. */
const RUSH_V179_DPR_FLOOR = 1.0;
/* ② 모바일 본게임 그림자 갱신 10Hz(100ms) → 4Hz(250ms): 매 100ms 씩 튀던 프레임 스파이크를 2.5배 줄인다 */
const RUSH_V179_SHADOW_MS = 250;
/* ③ 모바일 카메라 near 0.1 → 0.5: near/far 비율을 4~5배 완화해 원경 Z-fighting(깜빡임)을 없앤다 */
const RUSH_V179_CAM_NEAR = 0.5;
/* ④ 아케이드 캐치업 안전 가드 — 실프레임 EMA 가 0.075s(≈13fps) 를 넘는 지속 저프레임에선 보정 스텝을 멈춰 스파이럴 오브 데스 차단 */
const RUSH_V179_CATCHUP_EMA_MAX = 0.075;
/* ⑤ 서바이벌 자체 DRS 하향 최소 간격(ms) — 8프레임마다 0.86× 로 출렁이던 해상도 깜빡임 방지 */
const RUSH_V179_SV_DOWN_GAP_MS = 700;
/* ⑥ 무기 투사체 시인성 — 흙다리 위에서 묻히던 얇은 호를 진하고 굵게 (Last War: Survival 정석 실루엣) */
const RUSH_V179_PROJ_GAIN = 1.40;      /* 단검·성검·화염·총알·레이저 호/탄 크기 +40% */
const RUSH_V179_TWIN_GAIN = 1.45;      /* 쌍검 X자 교차 초승달 +45% */
const RUSH_V179_COL_DAGGER = 0x38bdf8; /* 진한 시안 본체 */
const RUSH_V179_COL_DAGGER_HI = 0xe8f4ff; /* 은백 잔상 */
/* ================================================================ v185 병렬 2 — 팡팡 러시! 적 체력/TTK 교정 + 시원한 폭발·타격감
   실기기 #73335 "러시는 적 터지는 맛이 없어 왜 안죽어"
   · 진단: 적 HP 가 '예상 분대 DPS(모든 줄기가 100% 명중한다는 가정)' 위에 역할배율 × 진행계수 ×
     v163(+40%/S) × v170(긴장 ×1.16~1.6) × v173(S.2+ ×1.5) 가 곱해져 S.2+ 일반 좀비도 실측 3~20초에나 죽었다.
     실제로 한 마리에 닿는 탄은 전체 줄기의 10~40% 뿐 → 체감 체력이 표시보다 3~10배 단단.
   · 해법: 적 HP = '지금 탄 1발 피해 × 목표 명중 수(역할별)' — 1~2발에 팡 터지고,
     스테이지·진행도·줄기 수 보정은 완만하게 둬 게이트 뒤에서 전멸하지는 않게 한다. */
const RUSH_V185_HIT = {
  grunt: 1.6, scout: 0.9, caster: 4.5, brute: 15.0,  /* 기본 명중 수 — 일반 2발 · 정찰 1발 · 마법사 4~5발 · 중형 15발(정예 ×2) */
  eliteK: 2.2,                                        /* 정예(엘리트) 배율 */
  progA: 0.72, progB: 0.55,                           /* 진행도 0→1: ×0.72 → ×1.27 */
  stageStep: 0.40,                                    /* 스테이지마다 +40% (S.1 ×1 · S.2 ×1.40 · S.3 ×1.80 · S.4 ×2.20) */
  streamStep: 0.15                                    /* 탄 줄기 +1 마다 +15% (1줄 ×1 → 12줄 ×2.65) */
};
const RUSH_V185_FLASH_COL = 0xffffff;   /* 피격 순백 플래시 — 기존 은은한 연보라(v171) → 확실한 흰 섬광 */
const RUSH_V185_FLASH_I = 1.3;          /* 순백 발광 세기 */
const RUSH_V185_FLASH_T = 0.075;        /* 플래시 지속(초) */
const RUSH_V185_HIT_SQUASH = 0.16;      /* 피격 스쿼시 — 가로 +16% · 세로 −16% 즉시 눌림 */
const RUSH_V185_DIE_POP = 0.55;         /* 사망 Scale Pop — 1 → 1.55× 로 팡 튀었다가 0.3× 로 오므라든다 */
const RUSH_V185_STAR_N = 8, RUSH_V185_STAR_BRUTE = 12;  /* 사망 파편·별빛 스파크 수(중형·정예는 더 많이) */
const RUSH_V185_COIN_MAX = 12, RUSH_V185_COIN_MAX_MOBILE = 6; /* 처치 황금 코인 입자 동시 상한(모바일 6) */
const RUSH_V185_CHAIN_THR = [3, 5, 10]; /* 연쇄 처치 팝/차임 임계 — 1.0초 안에 이만큼 처치하면 피치 상승 차임 */
const RUSH_V185_CHAIN_WIN = 1.0;
function rushV185Vis(R){ return R && R.weapon ? (RUSH_WEAPONS[R.weapon] || RUSH_BVIS._default) : RUSH_BVIS._default; }
function rushV185ShotDmg(R){
  /* 지금 발사되는 탄 1발 피해 — 발사 루프의 b.dmg 와 같은 식(OVERDRIVE 1.25 · LW 영구강화 배율 제외) */
  const vis = rushV185Vis(R); const sp = rushVolleySpec(R, vis, true);
  return Math.max(0.25, (vis.dmg || 1) * (1 + Math.max(0, ((R && R.lv) || 1) - 1) * 0.05) * (1 + ((R && R.wLv) || 0) * 0.12) * sp.extraDmg);
}
function rushV185Hits(R, role, elite){
  const H = RUSH_V185_HIT; const sp = rushVolleySpec(R, rushV185Vis(R), true);
  const st = Math.max(1, ((R && R.stage) | 0) || 1), prog = clamp((R && R.progress) || 0, 0, 1);
  const k = (H[role] || H.grunt) * (H.progA + H.progB * prog) * (1 + H.stageStep * (st - 1)) * (1 + H.streamStep * Math.max(0, sp.streams - 1));
  return k * (elite ? H.eliteK : 1);
}
function rushV185EnemyHp(R, role, elite){ return Math.max(1, Math.round(rushV185ShotDmg(R) * rushV185Hits(R, role, elite))); }
function rushV173Stage(stage){ return (Math.floor(+stage || 1) || 1) >= 2; }
/* v162(#68706): 3D 게임(러시·웨이브) 잔여 2D 스프라이트 임팩트 → LowPolyVFX 각진 3D 파편·연기로 교체(미탑재 시 무해 no-op) */
function arcadeLpBurst(scene, x, y, z, color, k, lvK){
  try {
    const LP = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : ((D && D.LowPolyVFX) || null);
    if (!LP || !scene) return 0;
    LP.attach(scene);
    const c = color != null ? color : 0xffe08a;
    const want = Math.max(1, Math.min(6, Math.round(k || 3)));
    /* v170(44476): 별 가시(Octahedron) 파편·회색 돌덩이(Icosahedron) 폐지 → 소프트 알파 빌보드 먼지 퍼프 1드로우콜만 */
    const lk = (lvK != null && isFinite(+lvK) && +lvK > 0) ? Math.max(0.4, Math.min(1.25, +lvK)) : 1;
    const made = LP.smoke({ x: +x || 0, y: y != null ? +y : 1.0, z: +z || 0 }, { colors: [c, 0xffffff], count: want, size: 0.30, power: 0.9, life: 0.52, spread: 0.2, levelK: lk });
    return made || 0;
  } catch (e) { return 0; }
}
/* ================================================================ v165 — 팡팡 러시! 잔여 2D Sprite/FX·Sakuga 전면 소탕 (3D 로우폴리 + LowPolyVFX)
   ?v=185 실기기: "2d 이펙트 다 걷어 낸다면서ㅠ 게임들 느려". v164 몬스터 웨이브! 에 이어 팡팡 러시! 구간의
   빌보드 THREE.Sprite 30장 · Sakuga 2D 플립북 · W.createFX 스프라이트 풀을 공유 지오메트리/재질의 로우폴리 3D 메시와 LowPolyVFX 로 교체한다.
   · 글로우/불꽃/별 = 공유 지오메트리(다면체 구·팔각 별·원뿔 불꽃) + 색|투명도 캐시 재질(색·투명도가 매 프레임 변하는 곳만 own 재질)
   · 보상/폭탄 아이콘 판 = 캔버스 텍스처 PlaneGeometry (게이트 숫자판과 같은 3D 판 · 빌보드 0)
   · 파티클 버스트 = R.fx = rushMakeFx3D(...) → LowPolyVFX.sparks/smoke (프레임 예산 고 5 / 저 3) · Sakuga → 3D 리본/파편 */
const RUSH_FX3D_BUDGET_HIGH = 5, RUSH_FX3D_BUDGET_LOW = 3;
const _RUSH3D_GEO = {};
const _RUSH3D_MAT = {};
function rush3dLow(){ try { return (W.quality === 'low' || W.quality === 'ultra') || (W.particleScale != null && W.particleScale <= 0.5) || W.lowFps === true || (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42); } catch (e) { return false; } }
function rush3dGeo(kind){
  let g = _RUSH3D_GEO[kind];
  if (g) return g;
  if (kind === 'star') g = new THREE.OctahedronGeometry(0.5, 0);
  else if (kind === 'flame') g = new THREE.ConeGeometry(0.42, 1.15, 5);
  else g = new THREE.IcosahedronGeometry(0.5, 1);
  try { g.userData.rush3dShared = true; } catch (e) {}
  _RUSH3D_GEO[kind] = g; return g;
}
function rush3dMat(color, opacity, own){
  const col = color != null ? color : 0xffffff, op = opacity == null ? 0.6 : opacity;
  /* v166: 화이트아웃 제거 — 3D 다면체 글로우는 NormalBlending 틴트(밝은 낮 배경에서 흰 덩어리로 번지지 않게) */
  if (own) return new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false });
  const k = col + '|' + op;
  let m = _RUSH3D_MAT[k];
  if (!m) { m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false }); try { m.userData.rush3dShared = true; } catch (e) {} _RUSH3D_MAT[k] = m; }
  return m;
}
function rush3dGlow(color, opacity, size, opt){
  opt = opt || {};
  const m = new THREE.Mesh(rush3dGeo(opt.kind || 'orb'), rush3dMat(color, opacity, !!opt.own));
  m.position.set(opt.x || 0, opt.y || 0, opt.z || 0);
  if (opt.scale3) m.scale.set(opt.scale3[0], opt.scale3[1], opt.scale3[2]); else m.scale.setScalar(size == null ? 1 : size);
  m.renderOrder = opt.renderOrder != null ? opt.renderOrder : 4; m.userData.rush3d = opt.kind || 'glow';
  if (opt.parent) opt.parent.add(m);
  return m;
}
function rush3dStar(color, opacity, size, opt){ opt = opt || {}; if (!opt.kind) opt.kind = 'star'; return rush3dGlow(color, opacity, size, opt); }
function rush3dFlame(color, opacity, size, opt){ opt = opt || {}; if (!opt.kind) opt.kind = 'flame'; return rush3dGlow(color, opacity, size, opt); }
function rush3dIcon(tex, size, opt){
  opt = opt || {};
  const w = opt.w != null ? opt.w : size, h = opt.h != null ? opt.h : size;
  const mat = new THREE.MeshBasicMaterial({ map: tex || null, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(opt.x || 0, opt.y || 0, opt.z || 0); m.renderOrder = opt.renderOrder != null ? opt.renderOrder : 9; m.userData.rush3d = 'icon';
  if (opt.parent) opt.parent.add(m);
  return m;
}
function rush3dSharedGeo(g){ try { return !!(g && g.userData && g.userData.rush3dShared); } catch (e) { return false; } }
function rush3dSharedMat(m){ try { return !!(m && m.userData && m.userData.rush3dShared); } catch (e) { return false; } }
function rush3dDisposeTree(root){ try { root.traverse(function(o){ if (o.geometry && !rush3dSharedGeo(o.geometry)) try{o.geometry.dispose();}catch(e){} if (o.material && !rush3dSharedMat(o.material)) try{o.material.dispose();}catch(e){} }); } catch (e) {} }
function rushLp3D(R, x, y, z, color, k, force){
  try {
    if (!R) return 0;
    let n = Math.max(1, Math.min(10, Math.round(+k || 3)));
    if (!force) {
      const cap = rush3dLow() ? RUSH_FX3D_BUDGET_LOW : RUSH_FX3D_BUDGET_HIGH;
      if ((R._lpFrameN || 0) >= cap) return 0;
      R._lpFrameN = (R._lpFrameN || 0) + 1;
      if (rush3dLow()) n = Math.max(1, Math.round(n * 0.5));
    }
    n = Math.max(1, Math.round(n * rush182ParticleK())); /* v182: perfTier 1/2 → 파티클 50%/25% */
    return arcadeLpBurst(R.scene, x, y, z, color, n);
  } catch (e) { return 0; }
}
function rushMakeFx3D(R, base){
  return {
    isFx3D: true,
    burst(x, y, z, o){ o = o || {}; const col = o.color != null ? o.color : 0xffe08a; const k = Math.max(1, Math.round((o.count || 4) * 0.6 * rush182ParticleK())); return rushLp3D(R, x, y, z, col, k, !!o.force); },
    lure(x, y, z, tx, ty, tz, o){ o = o || {}; return rushLp3D(R, x, y, z, o.color != null ? o.color : 0x7fd8ff, 2, false); },
    ring(x, z, o){ return rush144Shock(R, x, z, o); },
    update(dt){ R._lpFrameN = 0; if (base && base.update) base.update(dt); }
  };
}
function rushSak3D(R, effect, o){
  try {
    const LP = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : ((D && D.LowPolyVFX) || null);
    if (!LP || !R || !R.scene) return 0;
    LP.attach(R.scene);
    const x = o.x || 0, y = o.y != null ? o.y : 1.0, z = o.z || 0, col = o.color != null ? o.color : 0xffd45e, size = Math.max(0.4, +o.size || 2.4);
    if (effect === 'slash_spin' || effect === 'slash_cross' || effect === 'thrust_pierce') {
      try { LP.slashRibbon({ x: x, y: y - 0.15, z: z }, o.dir != null ? +o.dir : 0, { radius: Math.min(4.5, size * 0.42), width: Math.min(1.2, size * 0.16), arc: effect === 'slash_spin' ? 4.6 : 2.2, life: effect === 'slash_spin' ? 0.34 : 0.24, color: col, color2: 0xffffff, opacity: 0.95, spin: o.spin || 0 }); } catch (e1) {}
      return rushLp3D(R, x, y, z, col, 3, true);
    }
    return rushLp3D(R, x, y, z, col, 4, true);
  } catch (e) { return 0; }
}
/* v163(44263): 과화력 억제 — ① 스테이지 1 분대 상한/게이트 소프트캡 강화(S.1 하드 상한 44명 — 16→44 소프트캡에 더해 ×배율 가산폭 제한 · S.2+ 는 140명 상한 유지)
   ② 추가 인원 배율 2차 소프트캡(분대 44명 환산 extraEff 16.4 초과분은 35%만 반영) · 연사 실효 하한 0.08s
   ③ 스테이지별 적 HP +40%/S · 보스 HP 스케일 상향 · ④ 과밀 탄환 시각 절제(생존 64발 초과 시 짝수 인덱스 시각 생략) */
const RUSH_V163_STAGE1_SQUAD_CAP = 44;
const RUSH_V163_STAGE_CAP_BASE = 44;
const RUSH_V163_STAGE_CAP_STEP = 0;            /* S.1 만 44명 상한, S.2+ 는 v120 상한(140) — v127 런타임 계약 보존 */
const RUSH_V163_EXTRA_KNEE = 16.4;
const RUSH_V163_EXTRA_KNEE_K = 0.35;
const RUSH_V163_FIRE_CD_FLOOR = 0.06; /* v177: 0.08 → 0.06 — 과밀 억제는 유지하며 후반 연사 체감 상향 */
const RUSH_V163_STAGE_ENEMY_HP_K = 0.40;
const RUSH_V163_BOSS_STAGE_SEC_K = 0.20;
const RUSH_V163_BULLET_VIS_CAP = 64;
function rushStageSquadCap(stage){ return (Math.floor(+stage || 1) || 1) <= 1 ? RUSH_V163_STAGE1_SQUAD_CAP : RUSH_SQUAD_CAP; }
function rushStageEnemyHpK(stage){ return 1 + Math.max(0, (Math.floor(+stage || 1) || 1) - 1) * RUSH_V163_STAGE_ENEMY_HP_K; }
function rushSoftExtraV163(extraEff){ const e = Math.max(0, +extraEff || 0); return e <= RUSH_V163_EXTRA_KNEE ? e : RUSH_V163_EXTRA_KNEE + (e - RUSH_V163_EXTRA_KNEE) * RUSH_V163_EXTRA_KNEE_K; }
/* 스테이지 상한을 적용한 게이트 연산 — 순수 함수 rushGateApplySquad(테스트 계약)는 그대로 두고 런타임만 추가 소프트캡 */
function rushGateApplySquadStaged(squadN, kind, val, gain, flipped, stage){
  const r = rushGateApplySquad(squadN, kind, val, gain, flipped);
  if (kind === 'mul' || kind === 'add' || kind === 'grow') {
    const cap = rushStageSquadCap(stage);
    if (r.after > cap) { r.raw = r.after; r.after = cap; r.capped = true; }
  }
  return r;
}
/* 과밀 탄환 시각 절제 — 생존 탄환이 64발을 넘으면 짝수 인덱스 탄은 판정만 하고 렌더를 생략(짝/홀 고정 → 깜빡임 0) */
function rushAliveN(arr){ let n = 0; for (let i = 0; i < arr.length; i++) if (arr[i] && arr[i].alive) n++; return n; }
function rushBulletVisThin(R){ const bs = (R && R.bullets) || []; let n = 0; for (let i = 0; i < bs.length; i++) { const b = bs[i]; if (b && b.alive) n++; } return n > RUSH_V163_BULLET_VIS_CAP ? 2 : 1; }
function rushSoftExtra(extra){ const e = Math.max(0, +extra || 0); return e <= RUSH_EXTRA_SOFT ? e : RUSH_EXTRA_SOFT + (e - RUSH_EXTRA_SOFT) * RUSH_EXTRA_SOFT_K; }
/* v164(44298): 실기기 S.1 66% 에서 분대 ×44 · 화력 ×62.7 폭주 + 분대가 개미처럼 작아 보이던 문제
   · S.1 게이트/오크통은 ×2 대신 +2/+3 만 — 분대 곡선을 완만하게(상한 44 는 그대로 두되 거기까지 못 가게)
   · 분대 3D 메시 최소 크기 고정(×1.85) — 리더(1.72m)·적(1.4~2.75m)과 어울리는 0.8~1.0m 로 일관
   · 낡은 단검 탄환 — 화면을 덮던 거대 검 1.3m급 → 가는 연사 볼트(폭 0.36× · 길이 0.86× · 헤일로 0.55×) */
const RUSH_V164_SQUAD_SCALE_K = 1.85;
const RUSH_V164_S1_GATE_ADD = 2;
const RUSH_V164_S1_LV_EVERY = 2;              /* S.1 은 좋은 게이트 2개마다 화력 Lv +1 (기존 매 게이트 +1 → 절반) */
const RUSH_V164_DAGGER_SLIM_X = 0.36, RUSH_V164_DAGGER_SLIM_Y = 0.36, RUSH_V164_DAGGER_SLIM_Z = 0.86, RUSH_V164_DAGGER_HALO_K = 0.55;
function rushV164S1(stage){ return (Math.floor(+stage || 1) || 1) <= 1; }
function rushV164SquadScaleK(){ return RUSH_V164_SQUAD_SCALE_K; }
function rushSquadGainK(before){
  const b = Math.max(0, +before || 0);
  if (b < RUSH_SQUAD_SOFT) return 1;
  const t = clamp((b - RUSH_SQUAD_SOFT) / Math.max(1, RUSH_SQUAD_SOFT_FULL - RUSH_SQUAD_SOFT), 0, 1);
  return 1 - (1 - RUSH_SQUAD_SOFT_MIN_K) * t;
}
const RUSH_COMBO_TIERS = [10, 30, 50, 100, 250];             /* 골드 → 오렌지 → 파이어 레드 → 무지개 테두리/황금 글로우 → 무지개 */
const RUSH_COMBO_TIER_NAMES = ['tile', 'gold', 'orange', 'fire', 'fire-rainbow', 'rainbow'];
const RUSH_COMBO_PUNCH_DUR = 0.18, RUSH_COMBO_PUNCH_K = 0.22; /* 타격마다 1.0 → 1.22× → 탄성 감쇠 */
const RUSH_COMBO_TOAST_RESERVE = 124;          /* 콤보 배지 켜짐 시 토스트 우측 예약 폭(px) — 배지 우측 12 + 폭 ≤96 + 간격 ≥16 */
function rushComboTier(n){ n = +n || 0; let tier = 0; for (let i = 0; i < RUSH_COMBO_TIERS.length; i++) if (n >= RUSH_COMBO_TIERS[i]) tier = i + 1; return tier; }
function rushComboPunchScale(t){
  t = +t || 0;
  if (t < 0 || t >= RUSH_COMBO_PUNCH_DUR) return 1;
  const p = 1 - t / RUSH_COMBO_PUNCH_DUR; /* 1 → 0 */
  return 1 + RUSH_COMBO_PUNCH_K * Math.pow(p, 1.35) * Math.cos((1 - p) * 8.5);
}
function rushSquadDrawCount(R){
  const isNum = typeof R === 'number';
  const n = isNum ? R : ((R && R.squadN) || 0);
  const pool = (isNum || !R || !R.squadPool) ? RUSH_SQUAD_VIS_CAP : R.squadPool.length;
  return Math.max(0, Math.min(RUSH_SQUAD_VIS_CAP, (n | 0) - 1, pool));
}
function rushSquadVOffset(i, nDraw){
  i = Math.max(0, i | 0);
  let row = 0, start = 0;
  while (row < RUSH_V_ROWS.length - 1 && i >= start + RUSH_V_ROWS[row]) { start += RUSH_V_ROWS[row]; row++; }
  const n = (nDraw == null ? RUSH_SQUAD_VIS_CAP : Math.max(0, nDraw | 0));
  const eff = Math.max(1, Math.min(RUSH_V_ROWS[row], n - start)); /* 부분 마지막 줄도 좌우 대칭 */
  const idx = i - start; const offC = idx - (eff - 1) / 2;
  const ox = offC * RUSH_V_GAP_X;
  const z = RUSH_V_LEADER_Z - RUSH_V_Z0 - row * RUSH_V_GAP_Z - Math.abs(ox) * RUSH_V_SLANT_Z; /* 항상 리더(z=+.70)보다 뒤(음수) */
  return { ox: ox, z: z, row: row, col: idx };
}
/* v120(#59502): 분대 게이트 연산 순수 함수 — ×배율도 숫자 그대로 곱하고, 140 캡에 걸리는지(capped)를 함께 돌려준다
   v160(44202): ×배율 소프트캡 — 16명 이상부터 ×가산분에 rushSquadGainK(1→0.25)를 곱해 폭주를 막는다(16명 미만은 기존 그대로) */
function rushGateApplySquad(squadN, kind, val, gain, flipped){
  const before = Math.max(0, Math.round(+squadN || 0));
  const v = Math.max(0, Math.round(+val || 0));
  let raw = before;
  if (kind === 'add') raw = before + v;
  else if (kind === 'mul') { const full = before * v; const k = rushSquadGainK(before); raw = k >= 1 ? full : Math.round(before + (full - before) * k); }
  else if (kind === 'sub') raw = before - v;
  else if (kind === 'div') raw = Math.floor(before / Math.max(1, v));
  else if (kind === 'grow') raw = before + (flipped ? (gain != null ? Math.round(+gain || 0) : v + 1) : -v);
  const after = clamp(raw, 0, RUSH_SQUAD_CAP);
  return { before: before, raw: raw, after: after, capped: raw > RUSH_SQUAD_CAP };
}
/* 29명(리더 + 쫄병 28) 초과분 → 정예 황금 오라 쫄병 수 (8명마다 1명, 최대 28명) */
function rushSquadEliteCount(squadN){
  const n = Math.max(0, squadN | 0);
  if (n <= RUSH_SQUAD_VIS_CAP + 1) return 0;
  return Math.min(RUSH_SQUAD_VIS_CAP, 1 + Math.floor((n - (RUSH_SQUAD_VIS_CAP + 1)) / RUSH_ELITE_STEP));
}
/* 0..1 — 29명 초과부터 140명까지 대형·리더 링이 서서히 넓어지는 규모 확장 계수 */
function rushSquadOverflowK(squadN){
  const n = Math.max(0, squadN | 0);
  return clamp((n - (RUSH_SQUAD_VIS_CAP + 1)) / Math.max(1, RUSH_SQUAD_CAP - (RUSH_SQUAD_VIS_CAP + 1)), 0, 1);
}
/* 게이트 통과 펄스 — R.squadPulseT(남은 시간)에서 0→1→0 단일 포탑 곡선 */
function rushSquadPulseK(R){
  if (!R || !(R.squadPulseT > 0)) return 0;
  return Math.sin((1 - clamp(R.squadPulseT / RUSH_SQUAD_PULSE_DUR, 0, 1)) * Math.PI);
}
/* 현재 대형의 좌우 최대 반폭(|ox|) — 벽 쪽에서 대형이 뭉개지지 않게 압축 핏 계산용 */
function rushFormationMaxOx(nDraw){
  let mx = 0; const n = Math.max(0, Math.min(RUSH_SQUAD_VIS_CAP, nDraw | 0));
  for (let i = 0; i < n; i++) { const o = rushSquadVOffset(i, n); if (Math.abs(o.ox) > mx) mx = Math.abs(o.ox); }
  return mx;
}
/* v127 PURE HELPERS (2) START */
/* v127: 분대 화력 스펙 — 게이트 +/×를 지날 때마다 '줄기 수'뿐 아니라 '연사 간격'까지 짧아져 손맛으로 체감된다.
   기존: stream/2.7 선형 페널티 때문에 3명→7명 초당 탄 수가 13.5발로 평평(×2 게이트를 지나도 화력 변화 0).
   → 줄기 계수를 √(streams/2.7) 로 완만하게(1→2명은 그대로 · 3→7명 연사 증가) + ×게이트 직후 RUSH_RATE_PULSE_DUR 초 연사 펄스(간격 ×0.72). */
const RUSH_RATE_PULSE_DUR = 1.1;               /* ×게이트 통과 직후 빠른 연사 지속(초) */
const RUSH_RATE_PULSE_K = RUSH_V177_RATE_PULSE_K; /* v177: 0.72 → 0.66 — ×게이트 직후 시작 간격 0.66(+51% 연사 속도) */
function rushRatePulseK(R){
  if (!R || !(R.rushRateT > 0)) return 1;
  return RUSH_RATE_PULSE_K + (1 - RUSH_RATE_PULSE_K) * (1 - clamp(R.rushRateT / RUSH_RATE_PULSE_DUR, 0, 1));
}
function rushVolleySpec(R, vis, noPulse){
  const n = Math.max(1, Math.min(RUSH_SQUAD_CAP, (R && R.squadN) || 1));
  const od = !!(R && R.odT > 0);
  /* v135: 탄 줄기 = 분대 수 + 스테이지 보너스(2스테이지마다 +1, 최대 +3) + OVERDRIVE(+2) — 최대 12줄 */
  const stage = Math.max(1, Math.min(30, ((R && R.stage) | 0) || 1));
  const stageBonus = Math.min(RUSH_STAGE_STREAM_CAP, Math.floor((stage - 1) / RUSH_STAGE_STREAM_STEP));
  const stageRate = 1 + (stage - 1) * RUSH_STAGE_RATE_K;
  const streams = Math.max(1, Math.min(RUSH_MAX_STREAMS, n + stageBonus + (od ? 2 : 0)));
  const cols = Math.max(1, Math.min(RUSH_MAX_STREAMS, n + (streams > n ? 1 : 0)));
  const extra = Math.max(0, n - streams);
  const extraEff = rushSoftExtraV163(rushSoftExtra(extra)); /* v160: 추가 인원 배율 소프트캡(8명까지 100% → 이후 35%) · v163: 분대 44명(16.4) 초과분 2차 소프트캡(35%) */
  const extraDmg = 1 + extraEff * 0.14, extraRate = 1 + extraEff * 0.05, extraSpd = 1 + extra * 0.02;
  const _lvN = Math.max(0, (((R && R.lv) || 1) - 1));
  const lvK = 1 + Math.min(9, _lvN) * 0.09 + Math.max(0, _lvN - 9) * 0.03, wK = 1 + ((R && R.wLv) || 0) * 0.24; /* v160: lv 10 초과 성장은 +3%/Lv 로 완화 */
  const v = vis || (R && R.weapon ? (RUSH_WEAPONS[R.weapon] || RUSH_BVIS._default) : RUSH_BVIS._default);
  const streamK = Math.max(1, Math.sqrt(streams / 2.7));
  const pulseK = noPulse ? 1 : rushRatePulseK(R);
  const fireCd = Math.max(RUSH_FIRE_CD_FLOOR, RUSH_V163_FIRE_CD_FLOOR, (RUSH_V177_BASE_CD * streamK * pulseK) / ((v.cdMul || 0.60) * lvK * wK * extraRate * stageRate)); /* v163: 연사 실효 하한 · v177: 0.12→0.108 · 하한 0.06s */
  return { n: n, od: od, stage: stage, stageBonus: stageBonus, stageRate: stageRate, cols: cols, streams: streams, extra: extra, extraEff: extraEff, extraDmg: extraDmg, extraRate: extraRate, extraSpd: extraSpd, lvK: lvK, wK: wK, streamK: streamK, pulseK: pulseK, fireCd: fireCd, gapX: rushStreamGapX(cols) };
}
/* v127 PURE HELPERS (2) END */
/* v111 PURE HELPERS END */
const RUSH_V111_CSS = [
  /* v160: COMBO 배지가 우측 → 좌하단(OVERDRIVE 위)로 이동해 좌우 토스트 예약 제거 — 중앙 정렬 유지 */
  'html body #arcadeFloatLayer.rush-combo-on{padding-left:12px!important;padding-right:12px!important;justify-content:center!important;box-sizing:border-box!important;}',
  'html body #arcadeFloatLayer.rush-combo-on span,html body #arcadeFloatLayer.rush-combo-on span.af-big,html body #arcadeFloatLayer.rush-combo-on span.af-sm{max-width:100%!important;}',
  /* ② 몬스터·보스 이름표(트리케라톱스 등) Y 오프셋 상향 — 게이트 숫자(+5/-3/×2)와 겹침 0 */
  'html body #v96HpBars.rush-hp .v96-hpbar.elite{margin-top:-18px!important;}',
  'html body #v96HpBars.rush-hp .v96-hpbar.boss{margin-top:-12px!important;}',
  'html body #v96HpBars.rush-hp .v96-hpbar .hb-name{text-shadow:0 2px 0 rgba(42,26,20,.85)!important;}',
  /* ③ 콤보 배지 리뉴얼 — 딥틸(5+) → 골드(10+) → 오렌지(30+) → 파이어 레드(50+) → 불꽃+무지개 테두리/황금 글로우(100+) → 무지개(250+) */
  'html body #arcadePlay #rushComboBadge.v96-rushcombo{position:absolute;left:12px!important;right:auto!important;top:auto!important;bottom:calc(var(--v59-bot, 58px) + 58px)!important;z-index:97;flex-direction:column;align-items:center;justify-content:center;padding:5px 13px 4px!important;border:0!important;border-radius:18px!important;pointer-events:none;overflow:visible;transform-origin:50% 58%;will-change:transform,filter;animation:none!important;background:linear-gradient(180deg,#35B8A8 0%,#16817A 52%,#0A4E4B 100%)!important;box-shadow:0 3px 0 #063734,inset 0 2px 0 rgba(255,255,255,.38)!important;}',
  'html body #arcadePlay #rushComboBadge.v96-rushcombo::before{content:"";position:absolute;left:7px;top:5px;width:15px;height:7px;border-radius:50%;background:rgba(255,255,255,.78);transform:rotate(-28deg);pointer-events:none;}',
  'html body #arcadePlay #rushComboBadge.v96-rushcombo::after{content:"";position:absolute;right:-8px;top:-10px;width:18px;height:18px;background:radial-gradient(circle at 50% 50%,#FFFBE0 0 22%,#FFD23A 48%,rgba(255,180,30,0) 72%);clip-path:polygon(50% 0%,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0% 50%,40% 40%);opacity:0;transform:scale(.6);pointer-events:none;}',
  'html body #arcadePlay #rushComboBadge.v96-rushcombo b{position:relative;z-index:2;font-family:"Lilita One","Jalnan","여기어때 잘난체",sans-serif!important;font-size:29px!important;line-height:1!important;font-weight:900!important;color:#fff!important;-webkit-text-stroke:3px #14181c!important;paint-order:stroke fill!important;text-shadow:0 2px 0 #14181c,0 3px 2px rgba(12,14,18,.5)!important;}',
  'html body #arcadePlay #rushComboBadge.v96-rushcombo span{position:relative;z-index:2;font-family:"Jalnan","여기어때 잘난체",sans-serif!important;font-size:12px!important;line-height:1.1!important;font-weight:900!important;letter-spacing:.08em!important;color:#fff!important;opacity:.96;text-shadow:0 1px 0 rgba(0,0,0,.5)!important;}',
  'html body #arcadePlay #rushComboBadge.v96-rushcombo[data-tier="1"]{background:linear-gradient(180deg,#FFE06A 0%,#F5A800 52%,#C97A00 100%)!important;box-shadow:0 3px 0 #8A4A00,0 0 12px rgba(255,200,60,.55),inset 0 2px 0 rgba(255,255,255,.65)!important;}',
  'html body #arcadePlay #rushComboBadge.v96-rushcombo[data-tier="1"] span{color:#4A2A00!important;text-shadow:none!important;opacity:.92;}',
  'html body #arcadePlay #rushComboBadge.v96-rushcombo[data-tier="2"]{background:linear-gradient(180deg,#FFB85C 0%,#FF7A1A 52%,#D14B00 100%)!important;box-shadow:0 3px 0 #7A2900,0 0 16px rgba(255,130,30,.6),inset 0 2px 0 rgba(255,255,255,.55)!important;}',
  'html body #arcadePlay #rushComboBadge.v96-rushcombo[data-tier="3"]{background:linear-gradient(180deg,#FF9270 0%,#FF3B2F 52%,#B0120C 100%)!important;box-shadow:0 3px 0 #630805,0 0 20px rgba(255,70,40,.7),inset 0 2px 0 rgba(255,255,255,.5)!important;}',
  'html body #arcadePlay #rushComboBadge.v96-rushcombo[data-tier="4"]{background:linear-gradient(180deg,#FFE27A 0%,#FF4A1F 46%,#C2100A 100%)!important;box-shadow:0 0 0 2px #FF6A4A,0 0 0 4px #FFD23A,0 0 0 6px #3BE0B0,0 0 0 8px #58B6FF,0 4px 0 #630805,0 0 24px rgba(255,196,50,.8),inset 0 2px 0 rgba(255,255,255,.55)!important;}',
  'html body #arcadePlay #rushComboBadge.v96-rushcombo[data-tier="5"]{background:linear-gradient(135deg,#FF4D6D 0%,#FFB020 22%,#FFE94D 40%,#4CE078 58%,#38CFFF 76%,#8E7BFF 100%)!important;box-shadow:0 0 0 2px #fff,0 0 0 4px #FFD23A,0 0 0 6px #FF5A4A,0 4px 0 #5A0F0F,0 0 28px rgba(255,214,80,.9),inset 0 2px 0 rgba(255,255,255,.6)!important;}',
  'html body #arcadePlay #rushComboBadge.v96-rushcombo[data-tier="4"],html body #arcadePlay #rushComboBadge.v96-rushcombo[data-tier="5"]{animation:rushComboAura .8s ease-in-out infinite alternate!important;}',
  'html body #arcadePlay #rushComboBadge.v96-rushcombo[data-tier="4"]::after,html body #arcadePlay #rushComboBadge.v96-rushcombo[data-tier="5"]::after{opacity:1;animation:rushComboSpark .5s steps(2,end) infinite alternate!important;}',
  '@keyframes rushComboAura{0%{filter:brightness(1) drop-shadow(0 0 4px rgba(255,205,70,.5));}100%{filter:brightness(1.12) drop-shadow(0 0 10px rgba(255,205,70,.95));}}',
  '@keyframes rushComboSpark{0%{transform:scale(.72) rotate(0deg);opacity:.65;}100%{transform:scale(1.18) rotate(22deg);opacity:1;}}'
].join('\n');
function ensureRushV111Style(){
  try {
    if (document.getElementById('rushV111Style')) return;
    const head = document.head || document.getElementsByTagName('head')[0]; if (!head) return;
    const st = document.createElement('style'); st.id = 'rushV111Style'; st.textContent = RUSH_V111_CSS; head.appendChild(st);
  } catch (e) {}
}
function rushV111Cleanup(){
  try {
    const fl = document.getElementById('arcadeFloatLayer'); if (fl) fl.classList.remove('rush-combo-on');
    const b = document.getElementById('rushComboBadge'); if (b) { b.classList.remove('on'); b.style.transform = ''; try { b.dataset.tier = '0'; } catch (e) {} }
  } catch (e) {}
}
/* v120(#59502): HUD 분대 숫자 펄스 팝 — ×게이트 통과 순간 ×N·상단 칩 숫자가 튀어오름(연출 전용 · 레이아웃/터치 영향 0) */
const RUSH_V120_CSS = [
  '@keyframes rushSquadPop{0%{transform:scale(1);}20%{transform:scale(1.55);color:#FFD23A!important;}52%{transform:scale(.9);}76%{transform:scale(1.18);color:#FFD23A!important;}100%{transform:scale(1);}}',
  'html body #arcadePlay.v59 #v59Hud #v59HpTxt.rush-squad-pop{animation:rushSquadPop .62s cubic-bezier(.2,1.3,.35,1) both!important;transform-origin:50% 50%;will-change:transform;}',
  'html body #arcadePlay.v59 #v59Hud .v59-chip b.rush-squad-pop{display:inline-block;animation:rushSquadPop .62s cubic-bezier(.2,1.3,.35,1) both!important;transform-origin:50% 50%;will-change:transform;}'
].join('\n');
function ensureRushV120Style(){
  try {
    if (document.getElementById('rushV120Style')) return;
    const head = document.head || document.getElementsByTagName('head')[0]; if (!head) return;
    const st = document.createElement('style'); st.id = 'rushV120Style'; st.textContent = RUSH_V120_CSS; head.appendChild(st);
  } catch (e) {}
}
/* v171(44595): OVERDRIVE 스피드 라인 오버레이(CSS radial·repeating-conic, blur 0) + 러시 중 글래스 backdrop-filter 제거 + 채팅 말풍선 겹침 차단 */
const RUSH_V171_CSS = [
  'html body #rushOdSpeed{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:2;opacity:0;transition:opacity .16s linear;background:repeating-conic-gradient(from 0deg at 50% 56%, rgba(255,255,255,0) 0deg, rgba(255,255,255,0) 2.86deg, rgba(255,246,208,.5) 3.0deg, rgba(255,255,255,0) 3.14deg, rgba(255,255,255,0) 6deg);-webkit-mask-image:radial-gradient(ellipse 62% 58% at 50% 56%, rgba(0,0,0,0) 74%, rgba(0,0,0,.45) 88%, rgba(0,0,0,.9) 100%);mask-image:radial-gradient(ellipse 62% 58% at 50% 56%, rgba(0,0,0,0) 74%, rgba(0,0,0,.45) 88%, rgba(0,0,0,.9) 100%);filter:blur(0);-webkit-filter:blur(0);overflow:hidden;}',
  'html body:is(#v184none.v184-h-arcade-show, .v184-h-arcade-show) #hud *, html body:is(#v184none.v184-h-arcade-show, .v184-h-arcade-show) #hud *::before, html body:is(#v184none.v184-h-arcade-show, .v184-h-arcade-show) #hud *::after, html body:is(#v184none.v184-h-arcade-show, .v184-h-arcade-show) #arcadePlay *{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;}',
  'html body #v105ChatLayer{pointer-events:none;}',
  'html body:is(#v184none.v184-h-arcade-show, .v184-h-arcade-show) #v105ChatLayer{display:none!important;visibility:hidden!important;}'
].join('\n');
function ensureRushV171Style(){
  try {
    if (document.getElementById('rushV171Style')) return;
    const head = document.head || document.getElementsByTagName('head')[0]; if (!head) return;
    const st = document.createElement('style'); st.id = 'rushV171Style'; st.textContent = RUSH_V171_CSS; head.appendChild(st);
  } catch (e) {}
}
function rushHudSquadPop(isMul){
  try {
    const hit = function(el){
      if (!el) return;
      el.classList.remove('rush-squad-pop'); void el.offsetWidth; el.classList.add('rush-squad-pop');
      const prev = el.__rsqT; if (prev) clearTimeout(prev);
      el.__rsqT = setTimeout(function(){ try { el.classList.remove('rush-squad-pop'); } catch (e) {} }, 680);
    };
    hit(document.getElementById('v59HpTxt'));
    const chips = document.querySelectorAll('#v59Chips .v59-chip');
    for (let i = 0; i < chips.length; i++) { const em = chips[i].querySelector('em'); if (em && em.textContent === '분대') { hit(chips[i].querySelector('b')); break; } }
    const AUI = D.UI && D.UI.arcade; if (AUI && AUI.v59) AUI.v59._squadPopAt = (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()); /* v127: V59 재렌더에도 팝 유지 */
  } catch (e) {}
}
/* 매 프레임: 배지 표시/구간 색(data-tier)/타격 펀치(1.22× 탄성)/토스트 우측 예약 — DOM은 상태가 바뀔 때만 건드린다 */
function rushComboSync(R, dt){
  try {
    const on = !!(R && R.combo >= 5 && !R.over);
    const layer = document.getElementById('arcadeFloatLayer');
    if (layer) { const has = layer.classList.contains('rush-combo-on'); if (has !== on) layer.classList.toggle('rush-combo-on', on); }
    let badge = document.getElementById('rushComboBadge');
    if (!badge) {
      if (!on) return;
      const ap = document.getElementById('arcadePlay'); if (!ap) return;
      badge = document.createElement('div'); badge.id = 'rushComboBadge'; badge.className = 'v96-rushcombo'; badge.innerHTML = '<b>0</b><span>COMBO</span>'; ap.appendChild(badge);
    }
    if (badge.classList.contains('on') !== on) badge.classList.toggle('on', on);
    if (!on) {
      if (badge.dataset.tier !== '0') badge.dataset.tier = '0';
      if (badge.style.transform) badge.style.transform = '';
      R._rcCombo = 0; R._rcPunchT = null;
      return;
    }
    const num = String(R.combo | 0);
    const bel = badge.querySelector('b'); if (bel && bel.textContent !== num) bel.textContent = num;
    const tier = String(rushComboTier(R.combo));
    if (badge.dataset.tier !== tier) badge.dataset.tier = tier;
    const prev = R._rcCombo || 0;
    if (R.combo > prev) R._rcPunchT = 0;             /* 타격마다 펀치 시작 */
    else if (R.combo < prev) R._rcPunchT = null;      /* 콤보 리셋 */
    R._rcCombo = R.combo;
    let sc = 1;
    if (R._rcPunchT != null) {
      R._rcPunchT += (dt || 0);
      sc = rushComboPunchScale(R._rcPunchT);
      if (R._rcPunchT >= RUSH_COMBO_PUNCH_DUR) { R._rcPunchT = null; sc = 1; }
    }
    const tf = 'scale(' + sc.toFixed(3) + ')';
    if (badge.style.transform !== tf) badge.style.transform = tf;
  } catch (e) {}
}

function startGame(gameId, stage, opts){
  D.UI.arcade?.resumeArcade?.();
  opts = opts || {};
  const def = D.ARCADE_GAMES[gameId]; if (!def) return { ok: false };
  stage = Math.max(1, Math.round(stage || 1)); /* v84: 30 상한 해제 — 무한 연속 */
  AR.active = gameId; AR.stage = stage; AR.t = 0; AR.lastResult = null; AR.mode = opts.mode || null; AR.floats = []; AR.hot = D.arcadeHotInfo();
  AR.paused = false;
  rushV111Cleanup(); if (gameId === 'rush') { ensureRushV111Style(); ensureRushV120Style(); } /* v111: 이전 모드 잔여 배지/토스트 예약 정리 + 러시 스타일 주입(v120 HUD 숫자 팝 포함) */
  /* v9.8-C: 미니게임 진입 시 이전 BGM을 즉시 끊고 게임 전용 테마(mg_*)로 시작 (이중 BGM 겹침 0) */
  try { const S = Sfx(); if (S.minigameMood) S.minigameMood(gameId); else { if (S.stopAllBgm) S.stopAllBgm(100); if (S.setMood) S.setMood('mg_' + gameId); } if (S.unlock) S.unlock(); if (S.uiSelect) S.uiSelect(); } catch (e) {}
  if (gameId === 'rush') startRush(stage);
  else if (gameId === 'petdoku') startPetdoku(stage);
  else if (gameId === 'survival') startSurvival(stage, opts.mode || 'quick', opts);
  else if (gameId === 'match3') { try { if (W.stopMatch3) W.stopMatch3(); } catch (e) {} if (W.startMatch3) W.startMatch3(stage); }
  else if (gameId === 'suika') { try { if (W.stopSuika) W.stopSuika(); } catch (e) {} if (W.startSuika) W.startSuika(stage); }
  else if (gameId === 'mole') { try { if (W.stopMole) W.stopMole(); } catch (e) {} if (W.startMole) W.startMole(stage); }
  return { ok: true, game: gameId, stage };
}
W.arcadeStart = startGame;
/* v149(#44059): 미니게임 → 광장 복귀 시 게임 HUD 의 `.on` 잔류가 본게임 HUD 를 통째로 숨기던 버그.
   아쿠아를 나가도 #aquaHud.on 이 그대로 남아, style-v144-aqua-traits.css 의
   `html body:has(#aquaHud.on) #hudTL, #hudTR, #hudBottom, #heroHud, #v105Quick { display:none !important }` 가
   광장(mode-field)에서도 계속 매치돼 상단 메뉴·HP/MP·공격/스킬·물약이 전부 사라졌다(실기기 44059).
   → 퇴장하는 모든 경로(뒤로가기·일시정지·결과창 '광장으로'·오락실 허브·ESC)가 지나는 W.arcadeQuit 에서
     게임 HUD 상태(.on)를 전부 내리고, body 의 아쿠아 클래스와 #arcadePlay 의 게임 식별 속성까지 지운다. */
function arcadeClearLeakedHud(){
  try {
    if (typeof document === 'undefined' || !document || !document.querySelectorAll) return false;
    document.querySelectorAll('.arc-hud.on').forEach(e => { try { e.classList.remove('on'); } catch (e2) {} }); /* #aquaHud·#rushHud·#survivalHud·#match3Hud·#tileHud·#tetrisHud … */
    const _ap = document.getElementById('arcadePlay');
    if (_ap) { _ap.removeAttribute('data-game'); _ap.removeAttribute('data-m3ch'); _ap.removeAttribute('data-tkch'); }
    if (document.body && document.body.classList) document.body.classList.remove('cpl-aqua-on');
    return true;
  } catch (e) { return false; }
}
W.arcadeClearLeakedHud = arcadeClearLeakedHud;
W.arcadeQuit = function(){
  rushV111Cleanup(); /* v111: 콤보 배지·토스트 예약 클래스 정리 */
  const wasSv = AR.active === 'survival';
  const wasRush = AR.active === 'rush';
  if (wasRush) { try { rushEndCleanup(); } catch (e) {} } /* v110: 러시 이탈 시 이번 판 게이트·오크통·무기 소품 GPU 자원 해제 */
  try { if (W.stopMatch3) W.stopMatch3(); } catch (e) {}
  try { if (W.stopSuika) W.stopSuika(); } catch (e) {}
  try { if (W.stopMole) W.stopMole(); } catch (e) {}
  if (wasSv) {
    /* v10.8 dev/pickle-survival-perf: 중도 이탈 시 (1) 이번 판 생존 골드 저장 (2) 상자 룰렛 setInterval·일시정지 오버레이 정리 (3) 남은 검기 메시 해제 */
    try { const Sv = AR.sv; if (Sv) { if (Sv.gold > 0 && D.save) D.save(); svDisposeSlashes(Sv); Sv.paused = null; Sv.draft = null; Sv.offer = null; Sv.bossAuraSp = null; Sv.hitstopT = 0; Sv.bonusMob = null; Sv.climax = null; if (Sv.bonusChestMesh) Sv.bonusChestMesh.visible = false; if (D.Sakuga && Sv.scene) D.Sakuga.stopAll(Sv.scene); } } catch (e) {}
    try {
      const AUI = D.UI && D.UI.arcade;
      if (AUI) { if (AUI._reelTimer) { clearInterval(AUI._reelTimer); AUI._reelTimer = null; } if (AUI._chestAutoTimer) { clearTimeout(AUI._chestAutoTimer); AUI._chestAutoTimer = null; } AUI.svChestKey = null; AUI.svChestState = null; AUI.svChestShown = null; AUI.svDraftKey = null; AUI.svOfferShown = false; }
      ['svChest', 'svDraft', 'svOffer'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.remove('on'); });
    } catch (e) {}
  }
  AR._touch = false; AR.input = { x: 0, z: 0 };
  try { W.arcadeMinDpr = 0; } catch (e) {}
  try { W.arcadeMaxDpr = 0; } catch (e) {}
  /* v179: 아케이드에서 모바일 그림자를 꺼 둔 것을 본게임 복귀 시 등급 프리셋대로 되돌린다(low/ultra 는 계속 OFF) */
  try { const _rrq = W.renderer; const _preq = W.QUALITY_PRESETS && W.QUALITY_PRESETS[W.quality]; if (_rrq && _rrq.shadowMap && _preq && _preq.shadow !== false && !_rrq.shadowMap.enabled) { _rrq.shadowMap.enabled = true; W._shadowDirty = true; } } catch (e) {}
  try { const _od0 = document.getElementById('rushOdSpeed'); if (_od0) _od0.style.opacity = '0'; } catch (e) {}
  D.UI.arcade?.resumeArcade?.();
  AR.active = null; AR.paused = false; AR.lastResult = null; AR.floats = [];
  try { arcadeClearLeakedHud(); } catch (e) {}
  try { const S = Sfx(); if (S.stopAllBgm) S.stopAllBgm(120); if (S.setMood) S.setMood('day'); } catch (e) {}
  return true;
};
W.arcadeInput = function(x, z){ AR.input = { x: x || 0, z: z || 0 }; return true; };
W.arcadePointerDrag = function(dx, dy){
  if (AR.active === 'rush') { AR.rush.targetX = clamp(AR.rush.targetX + dx * RUSH_V177_DRAG_K, -4.7, 4.7); AR.rush.dragging = 0.3; }
  return true;
};

/* v10.11(?v=42): "칼이 너무 커 ㅠㅠ 러시는 다양성도 없고 너무 쉽고 재미 없어" — 팡팡 러시! 전면 리워크
   · 속도감: 진행도에 따라 레인 스크롤 0.90× → 1.85× 가속 + 카메라 FOV/후퇴 + 사이드 스피드 라인
   · 오브젝트: ①정적 +/-·×/÷ 게이트 ②좌우 이동 게이트 ③사격으로 뒤집는 성장 게이트(-V → +V) ④무기 교체 게이트(샷건·화염·성검·쌍도끼·레이저) ⑤가시 바리케이드(HP) ⑥폭발 드럼통(광역 폭파)
   · 몬스터: 3계열(일반 졸개 · 방패/돌진 중형 · 거대 보스) + 미니 HP 바 + 흰 플래시·넉백·팝 데미지 */
const RUSH_SPAWN_Z = -60;   /* 원경 스폰 z — 이동거리 60 에서 플레이어(분대 z≈0.2)와 만난다 */
/* v96(#55380·43578·55392): 팡팡 러시! 탄환 2톤 트레이서 리디자인 + 스피드/긴장감 상수 */
const RUSH_SCROLL_K = 1.82;      /* v171(44595): 1.42 → ×1.28 = 1.82 (+28%) — 전진 스크롤·게이트·적 접근 속도 상향(지루함 제거). 고정 카메라에서 속도감은 바닥·속도선이 낸다 */
const RUSH_SHAKE_MAX = 0.03;     /* v98(#55516): 피격 1회 미세 쉐이크 상한(≤0.03) — 그 외 카메라 흔들림/줌/펀치 없음 */
const RUSH_RED_CAP = 0.185;      /* #55392 붉은 테두리 비네트 상한 — UI가 redFlash×1.5 → 화면 투명도 ≤0.28 */
/* v99(#55578): 팡팡 러시! 레퍼런스 리뉴얼 — 가로 오크통 보상 배럴 · 에너지 벽 게이트 · 머즐 플래시 · 거대 보스 */
const RUSH_LANE_HALF = 4.62;      /* 에너지 벽이 걸치는 다리 반폭(플레이어 clamp ±4.7 안쪽) */
const RUSH_OAK_EDGE = 4.86;       /* 오크통 줄이 덮는 좌우 끝 — clamp 밖까지 막아 가운데 틈 회피 불가 */
const RUSH_BOSS_SCALE = 4.2;      /* v104: T-Rex 베이스 2.0m × 4.2 = 8.4m 거대 보스(균일 비율) */
const RUSH_BOSS_WIDE = 1.0;
const RUSH_BOSS_HALFX = 2.55;     /* v104(#56440): T-Rex 몸통 반폭 판정 */
const RUSH_BOSS_HALFZ = 3.4;      /* v104: 꼬리/몸통 뒤쪽 판정 */
const RUSH_BOSS_FRONT = 8.4;      /* v104: T-Rex 머리 돌출 거리 — 머리·가슴까지 탄이 맞도록 앞쪽 판정 확장 */
const RUSH_BOSS_STOP_Z = -11.8;   /* v104: T-Rex 머리가 분대 앞(≈-3.5m)까지 닿으면 돌진 피해 후 후퇴 */
const RUSH_BOSS_RESET_Z = -22.0;
const RUSH_DINO_RAW_H = { trex: 4.88, triceratops: 2.85, velociraptor: 1.61, stegosaurus: 3.44, parasaurolophus: 1.86 };
const RUSH_SQUAD_GAP_X = 0.98, RUSH_SQUAD_GAP_Z = 1.02; /* v104(#56453): 분대 대형 간격 확대 — 늘어난 분대원이 한눈에 보이게 */
/* v117(#58334·43710): 팡팡 러시! 적 크기·판정·피해 긴장감 — 개미처럼 작던 적 확대 + 맞으면 아픈 비율 피해 + 정직한 HP 바 */
const RUSH_ENEMY_SCALE = 1.45;        /* 랩터(졸개·정찰) 외형 +45% — 1.02→1.48m · 0.84→1.22m (주인공 2.09m보다 작게) */
const RUSH_ENEMY_SCALE_CAST = 1.40;   /* 음파 공룡 +40% — 1.35→1.89m */
const RUSH_ENEMY_SCALE_BIG = 1.35;    /* 중형 공룡(트리케·스테고) +35% — 2.25~2.45→3.04~3.31m */
const RUSH_ENEMY_HIT = { grunt: { hz: 1.3, hw: 0.17 }, scout: { hz: 1.22, hw: 0.17 }, caster: { hz: 1.4, hw: 0.37 }, brute: { hz: 2.3, hw: 0.63 } }; /* 확대 외형에 비례한 탄-적 판정 반경(기존 0.9/0.12 · 1.0/0.26 · 1.7/0.46) */
const RUSH_HIT_UNIT_PCT = 0.13;       /* v135: 피격 1단위 = 현재 분대의 13%(최소 1명) — 기존 9%는 간지러웠다 · 랩터 13% · 음파/마력탄 26% · 중형 32.5% · 보스 29~42% · 장벽 18~26% */
const RUSH_SQUAD_FULL = 20;           /* 하단 HP 바 만충 기준 분대 20명 — ×1 시작은 5%로 정직하게 표시 */
const RUSH_INVULN_T = 0.5;            /* v135: 피격 무적 0.6 → 0.5초 — 떼가 몰릴 때 연속 피격이 진짜 아슬아슬하게 */
/* v135: 팡팡 러시! 발사량·난이도 스케일 — 최대 줄기 7 → 12 · 스테이지 2마다 +1줄(최대 +3) · 스테이지당 연사 +2% */
const RUSH_MAX_STREAMS = 12;
const RUSH_STAGE_STREAM_STEP = 2;
const RUSH_STAGE_STREAM_CAP = 3;
const RUSH_STAGE_RATE_K = 0.02;
const RUSH_STREAM_SPAN = 8.8;         /* 탄 줄기 최대 좌우 폭(m) — 12줄이어도 다리 안(±4.4m)에 들어오게 간격 압축 */
function rushStreamGapX(cols){ cols = Math.max(1, cols | 0); return cols <= 1 ? RUSH_SQUAD_GAP_X : Math.min(RUSH_SQUAD_GAP_X, RUSH_STREAM_SPAN / (cols - 1)); }
/* v100(#55629): 빨간 띠 폭탄 통 — HP 0 이면 반경 8.5m 졸개 전체 연쇄 폭파
   v108(#56344): 연쇄 도미노 체감 강화 — 폭발 반경 9.6m · 연쇄 반경 10.8m · 도미노 지연 0.06~0.23s · 오크통 5.6m · 장벽 5.2m/데미지 7 */
const RUSH_BOMB_RADIUS = 9.6;
const RUSH_BOMB_CHAIN = 10.8;
const RUSH_BOMB_OAK_R = 5.6;
const RUSH_BOMB_BARRIER_R = 5.2;
const RUSH_BOMB_BARRIER_DMG = 7;
const RUSH_BOMB_CHAIN_DELAY = 0.06;
const RUSH_BOMB_CHAIN_STEP = 0.028;
const RUSH_BOMB_CHAIN_MAX = 0.14;
const RUSH_BOMB_CHAIN_DIST_K = 0.004;
const RUSH_BOMB_CHAIN_DIST_MAX = 0.03;
/* v108(#56344): T-Rex 보스 2패턴 — ① 돌진 ② 바닥 강타 충격파 (교대 · `!` 예고 · 회피 보너스 +20코인) */
const RUSH_BOSS_HOLD_Z = -15.2;
const RUSH_BOSS_CHARGE_Z = -7.6;
const RUSH_BOSS_CHARGE_WARN = 1.0;
const RUSH_BOSS_CHARGE_DUR = 0.52;
const RUSH_BOSS_CHARGE_RETREAT = 0.5;
const RUSH_BOSS_CHARGE_HALFX = RUSH_BOSS_HALFX + 0.35;
const RUSH_BOSS_SLAM_WARN = 1.05;
const RUSH_BOSS_SLAM_RECOVER = 0.35;
const RUSH_BOSS_SLAM_R = 2.75;
const RUSH_BOSS_SLAM_R2 = 3.1;
const RUSH_BOSS_DODGE_COINS = 20;
/* v10.11(?v=42): 무기 게이트 5종 — 모양·연사·관통·범위·속도가 확실히 다른 타격감 */
/* ================================================================ v143 — 3D 무기 진화 사다리 4단계
   Lv1 낡은 단검 → Lv2 쌍검 → Lv3 화염 대검 → Lv4 번개 포격 / 초고속 레이저
   · 무기 게이트는 랜덤 교체가 아니라 '다음 티어 진화' — 통과 순간 V134W 3D GLB·발사체·사운드·이펙트가 한 번에 바뀐다
   · cdMul = 연사 배율(클수록 빠름) · glb/cat = assets/models/weapons/ 기존 60종 GLB 재사용 · art = 3D→2D 128 PNG 아이콘 */
const RUSH_WEAPONS = {
  dagger:    { ko: '낡은 단검',     tier: 1, col: 0x5fe0ff, hi: 0xffffff, rim: 0x2fb8ff, kind: 'dagger',        spd: 40,  cdMul: 0.58, dmg: 0.5, hitR: 0.50, pellets: 1, spread: 0, life: 1.6,  trail: 0.30, kbK: 0.8, pierce: 0,  art: 'assets/icons/weapons3d/128/rogue_w0.png',       glb: 'kaykit_weapon_bits/dagger_a.glb',        cat: '단검',   icon: 'rogue_w0',       tierCol: '#8fdcff' },
  twin:      { ko: '쌍검',          tier: 2, col: 0x7fd0ff, hi: 0xffffff, rim: 0x0d2f6a, kind: 'twin',          spd: 52,  cdMul: 0.72, dmg: 1.0, hitR: 0.56, pellets: 1, spread: 0, life: 1.5,  trail: 0.40, kbK: 1.0, pierce: 1,  art: 'assets/icons/weapons3d/128/rogue_w2.png',       glb: 'kaykit_weapon_bits/sword_c.glb',         glbL: 'kaykit_weapon_bits/dagger_b.glb', cat: '검', catL: '단검', icon: 'rogue_w2', tierCol: '#4fb6ff' },
  flame:     { ko: '화염 대검',     tier: 3, col: 0xff7a2a, hi: 0xfff0b0, rim: 0x7a1c00, kind: 'flamecrescent', spd: 56,  cdMul: 0.66, dmg: 1.8, hitR: 0.95, pellets: 1, spread: 0, life: 1.25, trail: 0.75, kbK: 1.3, pierce: 3, splash: 2.4, burn: 3.0, burnDps: 0.3, art: 'assets/icons/weapons3d/128/blackknight_w0.png', glb: 'medieval_weapons_pack/Sword_Big.glb',    cat: '검',     glow: 0xff5a10, icon: 'blackknight_w0', tierCol: '#ff8a3c' },
  thunder:   { ko: '번개 포격',     tier: 4, col: 0xffe84a, hi: 0xffffff, rim: 0x6e5400, kind: 'thunder',       spd: 80,  cdMul: 0.95, dmg: 2.6, hitR: 0.60, pellets: 1, spread: 0, life: 1.1,  trail: 0.80, kbK: 0.9, pierce: 2, chain: 3, chainR: 4.2, boltEvery: 4, art: 'assets/icons/weapons3d/128/mage_w0.png', glb: 'kaykit_weapon_bits/staff_a.glb',         cat: '지팡이', glow: 0xffe84a, icon: 'mage_w0',        tierCol: '#ffe84a' },
  laserbeam: { ko: '초고속 레이저', tier: 4, col: 0xc77dff, hi: 0xffffff, rim: 0x43157a, kind: 'laserbeam',     spd: 106, cdMul: 1.20, dmg: 2.0, hitR: 0.42, pellets: 1, spread: 0, life: 0.8,  trail: 0.28, kbK: 0.6, pierce: 99, art: 'assets/icons/weapons3d/128/mage_w1.png',       glb: 'kaykit_weapon_bits/wand_a.glb',          cat: '완드',   glow: 0xb46bff, icon: 'mage_w1',        tierCol: '#c77dff' }
};
const RUSH_WKEYS = Object.keys(RUSH_WEAPONS);
const RUSH_EVO_NEXT = { dagger: 'twin', twin: 'flame', flame: 'thunder', thunder: null, laserbeam: null };
/* v170(44523) — 무기별 캡슐 트레이서 스타일: 색·길이·굵기·분산 각도가 무기마다 다르다
   (단검=가늘고 짧은 청백 · 대검/화염=굵고 긴 주황 · 번개=노랑 가는 사선 · 레이저=최장 얇은 보라 · 산탄=넓은 부채꼴 등) */
const RUSH_TRACER_STYLE = {
  dagger:        { len: 0.62, girth: 0.62, spread: 0.10, col: 0x8fe6ff },
  twin:          { len: 0.72, girth: 0.76, spread: 0.14, col: 0x6fd6ff },
  flamecrescent: { len: 1.06, girth: 1.22, spread: 0.16, col: 0xff8a3a },
  flame:         { len: 1.06, girth: 1.22, spread: 0.16, col: 0xff8a3a },
  thunder:       { len: 1.12, girth: 0.80, spread: 0.28, col: 0xffe84a },
  laserbeam:     { len: 1.42, girth: 0.54, spread: 0.03, col: 0xc77dff },
  laser:         { len: 1.42, girth: 0.54, spread: 0.03, col: 0xc77dff },
  rapid:         { len: 0.56, girth: 0.60, spread: 0.12, col: 0xffd23a },
  shotgun:       { len: 0.54, girth: 0.74, spread: 0.34, col: 0xff8a3c },
  holy:          { len: 1.20, girth: 0.78, spread: 0.07, col: 0xffc21a },
  fire:          { len: 0.90, girth: 1.28, spread: 0.14, col: 0xff6a2a },
  ice:           { len: 1.04, girth: 0.58, spread: 0.08, col: 0x7fe6ff },
  lightning:     { len: 0.98, girth: 0.70, spread: 0.24, col: 0xffe84a },
  axe:           { len: 0.86, girth: 1.34, spread: 0.20, col: 0x62e2ff },
  rocket:        { len: 0.96, girth: 1.36, spread: 0.05, col: 0xff6a2a },
  bolt:          { len: 0.84, girth: 0.62, spread: 0.14, col: 0x7fe0c0 },
  beam:          { len: 1.36, girth: 0.58, spread: 0.04, col: 0x63d8ff },
  orb:           { len: 0.76, girth: 0.80, spread: 0.12, col: 0x6fd8ff },
  odray:         { len: 0.94, girth: 0.66, spread: 0.06, col: 0xffd23a },
  _default:      { len: 0.78, girth: 0.82, spread: 0.12, col: 0x6fd8ff }
};
function rushTracerStyle(weapon, kind) { return RUSH_TRACER_STYLE[kind] || RUSH_TRACER_STYLE[weapon] || RUSH_TRACER_STYLE._default; }
/* v171(44595) — 무기 계열별 3D 투사체 4종: 44595 "Lv.3 화염 대검인데 얇은 이쑤시개 막대기만 나간다"
   · slash = 대검/화염/쌍검/성검/도끼 → 굵고 선명한 주황-금빛 초승달 검기
   · arrow = 활/석궁/빙결 창 → 빠르고 길쭉한 에메랄드-시안 화살 광선
   · orb   = 마법 지팡이/완드/번개/레이저 → 밝은 보라-아쿠아 에너지 오브
   · bullet= 총/단검/오버드라이브 → 날렵한 골드-화이트 코어 탄환 */
const RUSH_V171_PROJ_KIND = {
  flamecrescent: 'slash', crescent: 'slash', twin: 'slash', axe: 'slash', holy: 'slash', sword: 'slash',
  /* v175 병렬5(44648): Lv.1 낡은 단검 — 납작한 8면체 다트(bullet) 폐지 → 날렵한 청백 단일 3D 초승달 검기(slash) */
  dagger: 'slash',
  arrow: 'arrow', needle: 'arrow', shard: 'arrow', ice: 'arrow', javelin: 'arrow',
  orb: 'orb', thunder: 'orb', laserbeam: 'orb', beam: 'orb', bolt: 'orb', star: 'orb', rocket: 'orb', fire: 'orb', lightning: 'orb', laser: 'orb', magic: 'orb',
  pellet: 'bullet', odray: 'bullet', rapid: 'bullet', shotgun: 'bullet', gun: 'bullet'
};
const RUSH_V171_PROJ_STYLE = {
  /* v175 병렬5: slash = 유선형 3D 검기 호(Blade-Arc Ribbon) — radius·width·bank·thickness 로 양끝 테이퍼 초승달을 1회 빌드 */
  slash:  { fam: 'slash',  shape: 'crescent', col: 0xffa62e, glowCol: 0xffe08a, halo: 1.45, radius: 0.56, tube: 0.10, width: 0.27, bank: 0.42, thickness: 0.055, taperPow: 2.2, seg: 22, arc: Math.PI * 1.16, scaleK: 1.62,
            colDagger: 0x38bdf8, colTwinL: 0x63e2ff, colTwinR: 0xffd27a, colFlame: 0xff7a2a, colHoly: 0xffd45a, colSteel: 0xcfeeff },
  arrow:  { fam: 'arrow',  shape: 'arrow',    col: 0x36ffc4, glowCol: 0xc8fff0, halo: 1.00, radius: 0.076, len: 1.95 }, /* v182 (#44711·#44713): 밑면 반지름 0.19 → 0.076(−60%) 슬림 에너지 트레이서 — 길이는 유지 */
  orb:    { fam: 'orb',    shape: 'orb',      col: 0xa678ff, glowCol: 0x9fe8ff, halo: 1.15, radius: 0.34 },
  bullet: { fam: 'bullet', shape: 'dart',     col: 0xffdf8a, glowCol: 0xfff6d8, halo: 0.60, radius: 0.15, len: 2.7 }
};
function rushV171ProjFamily(weapon, kind){
  var f = kind ? RUSH_V171_PROJ_KIND[kind] : null;
  if (!f && weapon) f = RUSH_V171_PROJ_KIND[weapon];
  if (!f && weapon && RUSH_WEAPONS[weapon]) f = RUSH_V171_PROJ_KIND[RUSH_WEAPONS[weapon].kind];
  return f || 'bullet';
}
/* v170(44523): S.2+ 긴장감 — 화력 성장 대비 적 HP·이동 속도가 함께 올라간다(스테이지 1은 기존 공식 그대로 = 밸런스 테스트 계약 유지) */
const RUSH_V170_STAGE_TENSION = 0.16;
function rushStageTension(stage) { const st = Math.floor(+stage || 1) || 1; return st >= 2 ? 1 + Math.min(0.6, (st - 1) * RUSH_V170_STAGE_TENSION) : 1; }
const RUSH_AWAKEN_MAX = 3;            /* Lv4 이후 무기 게이트 = 각성 강화 (+25% 피해 · 최대 3회) */
const RUSH_AWAKEN_DMG = 0.25;
const RUSH_EVO_ANIM = 0.55;           /* 진화 연출 길이(초) */
const RUSH_RB_MIN_SQUAD = 12;         /* 리스크 브레이커: 빨강 함정 정통과 돌파 최소 분대 */
const RUSH_RB_CENTER = 0.6;           /* 함정 중심 정통과 판정 반폭(m) */
const RUSH_SQUAD_KITS = {             /* v143 — 기존 8종 무기는 분대 정예 외형으로 이동(8명마다 승격) */
  rapid: { ko: '연사 블래스터', col: 0xffd23a }, shotgun: { ko: '산탄 샷건', col: 0xff8a3c }, holy: { ko: '관통 성검', col: 0xffc21a }, fire: { ko: '폭발 화염구', col: 0xff6a2a },
  ice: { ko: '빙결 창', col: 0x7fe6ff }, lightning: { ko: '번개 사슬', col: 0xffe84a }, axe: { ko: '회전 쌍도끼', col: 0x62e2ff }, laser: { ko: '초고속 레이저', col: 0xc77dff }
};
const RUSH_SQUAD_KIT_KEYS = Object.keys(RUSH_SQUAD_KITS);
/* v56(기준표 §14-5): 6챕터 바이옴 로테이션 — 5스테이지 단위
   1~5 속삭임 숲 → 6~10 황금 사막 → 11~15 눈덮인 설원 → 16~20 안개 늪 → 21~25 화산 용암 → 26~30 하늘섬 */
const RUSH_BIOMES = [
  /* v84(#54521): 뿌연 파스텔 안개 제거 — 진한 중간톤 팔레트 + 낮은 앰비언트 + 강한 방향광 + ACES 노출 보정 → 선명한 명암 대비 PBR */
  { key: 'forest',  ko: '속삭임 숲',   bg: 0x4aa8ee, fog: 0xd6ecff, fogN: 54, far: 172, expo: 1.06, dirI: 1.38, dirCol: 0xfff0cc, hemi: 0.22, hemiSky: 0xfff4e2, hemiG: 0x86b86a, /* v100(#55693): 본게임 광장/필드(sun 1.38·expo 1.06·fog d6ecff 54~172·따뜻한 크림 석재)와 100% 통일 — 과노출·파스텔/분필 톤 제거 */
    lane: [0xa87f50, 0x946e44], deck: [0xf5ecd8, 0xe4d5b8], wall: [0xebd9b8, 0xd6c19c], cren: 0xeedfc6, tower: 0xd0bd98, roof: 0xc0562a,
    prop: 0x1a6227, prop2: 0x2f8634, rock: 0x6a716c, crystal: 0x33c48a, flame: 0xff922e, glow: 0xff7e1e, cloud: 0.96, cloudCol: 0xffffff, edge: 0xfff4dd, tree: true },
  { key: 'desert',  ko: '황금 사막',   bg: 0xd8780c, fog: 0xf0d8b0, fogN: 54, far: 176, expo: 1.06, dirI: 1.38, dirCol: 0xfff0cc, hemi: 0.24, hemiSky: 0xfff2dc, hemiG: 0xd0a070,
    lane: [0x5e3412, 0x4a280d], deck: [0xa8762c, 0x8a5e1e], wall: [0xa47a30, 0x83601f], cren: 0xc4984a, tower: 0x845a22, roof: 0x7a240a,
    prop: 0x1f5a1c, prop2: 0x4a7a22, rock: 0x6e5228, crystal: 0xd8a820, flame: 0xff8a18, glow: 0xff6c0e, cloud: 0.88, cloudCol: 0xffe8c4, edge: 0xffedb8, tree: false },
  { key: 'snow',    ko: '눈덮인 설원', bg: 0x4a9eec, fog: 0xe4f1ff, fogN: 54, far: 176, expo: 1.05, dirI: 1.38, dirCol: 0xf2f7ff, hemi: 0.24, hemiSky: 0xeaf4ff, hemiG: 0xd2dde8,
    lane: [0x285a8c, 0x1f4a7c], deck: [0x8fb0cf, 0x6b90b8], wall: [0x84a6cc, 0x5f84ac], cren: 0xc2d8f0, tower: 0x4f74a4, roof: 0x123a86,
    prop: 0x1f5a80, prop2: 0x4f94bc, rock: 0x4f6a88, crystal: 0x2fd0f5, flame: 0x4fc8ff, glow: 0x2fb0ff, cloud: 0.94, cloudCol: 0xecf6ff, edge: 0xffffff, tree: false },
  { key: 'swamp',   ko: '안개 늪',     bg: 0x16382c, fog: 0xc4d6bc, fogN: 46, far: 160, expo: 1.02, dirI: 1.34, dirCol: 0xf0ffd8, hemi: 0.24, hemiSky: 0xe8f4d8, hemiG: 0x5a7a54,
    lane: [0x263a2e, 0x1a2e24], deck: [0x47633e, 0x344c2e], wall: [0x527048, 0x3a5434], cren: 0x769660, tower: 0x3a5234, roof: 0x45266a,
    prop: 0x0e4222, prop2: 0x247032, rock: 0x3c4e42, crystal: 0x5aff2a, flame: 0x76ff30, glow: 0x52ff16, cloud: 0.8, cloudCol: 0xcfe8d4, edge: 0xd8ffc8, tree: true },
  { key: 'volcano', ko: '화산 용암',   bg: 0x1e0606, fog: 0x3c140c, fogN: 50, far: 185, expo: 1.04, dirI: 1.5,  dirCol: 0xffb080, hemi: 0.24, hemiSky: 0xffb088, hemiG: 0x4a1e14,
    lane: [0x5a160e, 0x3a0c08], deck: [0x5c241a, 0x34100c], wall: [0x642a20, 0x40160f], cren: 0x8a3c28, tower: 0x34140e, roof: 0xff4a10,
    prop: 0x4a2018, prop2: 0xa03014, rock: 0x2e2020, crystal: 0xff6a1a, flame: 0xff6a14, glow: 0xff3e0a, cloud: 0.45, cloudCol: 0x8a4034, edge: 0xffb060, tree: false },
  { key: 'sky',     ko: '하늘섬',      bg: 0x4a9ae8, fog: 0xdce9ff, fogN: 54, far: 176, expo: 1.05, dirI: 1.38, dirCol: 0xfff6e8, hemi: 0.24, hemiSky: 0xf2f4ff, hemiG: 0x86b86a,
    lane: [0x3a48a4, 0x2c3a90], deck: [0x9a8ae0, 0x7566c4], wall: [0xb2a2ea, 0x8474cc], cren: 0xe0d4ff, tower: 0x5c4aa8, roof: 0xe0308e,
    prop: 0x1f7e6a, prop2: 0x4aae9a, rock: 0x5f5890, crystal: 0xff5ac0, flame: 0xb066ff, glow: 0x8a3eff, cloud: 0.98, cloudCol: 0xffffff, edge: 0xfff2ff, tree: true }
];
function rushBiomeFor(stage){
  stage = Math.max(1, Math.floor(+stage || 1) || 1);
  /* v163(44263): 스테이지별 배경 테마 차별화 — S.1 초원 성채 → S.2 황혼 단풍 → S.3 설원 왕국 → S.4 야간 화산 요새
     (기존엔 1~5 스테이지가 모두 같은 숲이라 '다음 단계도 처음 화면과 똑같다' 는 제보) · S.5+ 는 5판 단위 6바이옴 순환을 이어간다 */
  if (stage <= RUSH_STAGE_THEMES.length) return RUSH_STAGE_THEMES[stage - 1];
  return RUSH_BIOMES[((Math.floor((stage - 5) / 5) + 1) % RUSH_BIOMES.length + RUSH_BIOMES.length) % RUSH_BIOMES.length];
}
/* v163 스테이지 1~4 전용 테마 — 하늘·안개·조명·노면·성벽·탑·지붕·나무 색감이 단계마다 확 달라진다 */
const RUSH_STAGE_THEMES = [
  /* S.1 초원 성채 — 기존 속삭임 숲 팔레트 그대로(첫 화면 보존) */
  { key: 'forest',  ko: '초원 성채',   bg: 0x4aa8ee, fog: 0xd6ecff, fogN: 54, far: 172, expo: 1.06, dirI: 1.38, dirCol: 0xfff0cc, hemi: 0.22, hemiSky: 0xfff4e2, hemiG: 0x86b86a,
    lane: [0xa87f50, 0x946e44], deck: [0xf5ecd8, 0xe4d5b8], wall: [0xebd9b8, 0xd6c19c], cren: 0xeedfc6, tower: 0xd0bd98, roof: 0xc0562a,
    prop: 0x1a6227, prop2: 0x2f8634, rock: 0x6a716c, crystal: 0x33c48a, flame: 0xff922e, glow: 0xff7e1e, cloud: 0.96, cloudCol: 0xffffff, edge: 0xfff4dd, tree: true },
  /* S.2 황혼 단풍 — 주황·자주 노을 + 붉은 단풍 숲 + 따뜻한 역광 */
  { key: 'autumn',  ko: '황혼 단풍',   bg: 0xc85a3c, fog: 0xffd0a0, fogN: 48, far: 168, expo: 1.05, dirI: 1.44, dirCol: 0xffb070, hemi: 0.26, hemiSky: 0xffd8b0, hemiG: 0x9a5a3a,
    lane: [0xa85a3c, 0x8a4630], deck: [0xe8c090, 0xcfa474], wall: [0xd8a878, 0xb88355], cren: 0xe6bb8a, tower: 0xb0744c, roof: 0x8a2f2a,
    prop: 0xc24a22, prop2: 0xe08a2a, rock: 0x8a6a5c, crystal: 0xffb04a, flame: 0xff9a3a, glow: 0xff7a2a, cloud: 0.92, cloudCol: 0xffd8c4, edge: 0xffe0b0, tree: true },
  /* S.3 설원 왕국 — 서늘한 설색 하늘 + 서리 내린 성벽·노면 + 차가운 푸른 역광 */
  { key: 'snowkingdom', ko: '설원 왕국', bg: 0x6fa8e8, fog: 0xeaf4ff, fogN: 46, far: 180, expo: 1.04, dirI: 1.45, dirCol: 0xeef6ff, hemi: 0.28, hemiSky: 0xe6f2ff, hemiG: 0xb8c8dc,
    lane: [0x7a9cc4, 0x6488b4], deck: [0xdce8f5, 0xbfd3e8], wall: [0xc8daee, 0xa9c2dc], cren: 0xf0f8ff, tower: 0x8faed0, roof: 0x1e4f9a,
    prop: 0x2e6f9c, prop2: 0x7fb8dd, rock: 0x7a90a8, crystal: 0x66e0ff, flame: 0x7fd4ff, glow: 0x4fc0ff, cloud: 0.96, cloudCol: 0xf4faff, edge: 0xffffff, tree: true },
  /* S.4 야간 화산 요새 — 칠흑 남보라 밤 + 핏빛 용암 안개 + 붉은 방향광 */
  { key: 'nightvolcano', ko: '야간 화산 요새', bg: 0x1a0a20, fog: 0x4a1418, fogN: 42, far: 170, expo: 1.0, dirI: 1.55, dirCol: 0xff8a4a, hemi: 0.2, hemiSky: 0x8a3a5a, hemiG: 0x3a1210,
    lane: [0x5a1410, 0x3a0a0a], deck: [0x3a1c24, 0x281018], wall: [0x4a2024, 0x301016], cren: 0x7a2a22, tower: 0x26101c, roof: 0xff3a10,
    prop: 0x3a1414, prop2: 0x8a2a12, rock: 0x2a1a20, crystal: 0xff5a1a, flame: 0xff5a14, glow: 0xff2e0a, cloud: 0.4, cloudCol: 0x6a2a30, edge: 0xff7a2a, tree: false }
];
/* v52(#micro-3): 팡팡 러시! 스테이지별 그라데이션 하늘 + 부드러운 구름 스프라이트 (평평한 반투명 타원 제거) */
const _RUSH_SKY = {}; let _RUSH_CLOUD_TEX = null;
function rushSkyTexture(bm){
  try {
    const key = bm && bm.key || 'forest';
    if (_RUSH_SKY[key]) return _RUSH_SKY[key];
    /* v82: 2색 띠 → 5단 대기 원근 그라데이션 + 수평선 빛무리 + 미세 디더(밴딩 제거) */
    const c = document.createElement('canvas'); c.width = 16; c.height = 512; const x = c.getContext('2d');
    const bg = new window.THREE.Color(bm.bg), fog = new window.THREE.Color(bm.fog), hi = new window.THREE.Color(bm.edge || bm.fog);
    const top = bg.clone().lerp(new window.THREE.Color(0x000000), key === 'volcano' ? 0.35 : 0.28);
    const upper = bg.clone().lerp(fog, 0.26), mid = bg.clone().lerp(fog, 0.56), low = fog.clone().lerp(hi, 0.42), hor = fog.clone().lerp(hi, 0.22);
    const g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#' + top.getHexString()); g.addColorStop(0.3, '#' + upper.getHexString()); g.addColorStop(0.56, '#' + mid.getHexString()); g.addColorStop(0.8, '#' + low.getHexString()); g.addColorStop(1, '#' + hor.getHexString());
    x.fillStyle = g; x.fillRect(0, 0, 16, 512);
    try {
      const sunCol = new window.THREE.Color(bm.edge || bm.cloudCol || 0xffffff);
      const sr = Math.round(sunCol.r * 255), sg = Math.round(sunCol.g * 255), sb = Math.round(sunCol.b * 255);
      const sx = 16 * 0.72, sy = 512 * 0.74; const rg = x.createRadialGradient(sx, sy, 2, sx, sy, 512 * 0.5);
      rg.addColorStop(0, 'rgba(' + sr + ',' + sg + ',' + sb + ',' + (key === 'volcano' ? 0.55 : 0.42) + ')'); rg.addColorStop(0.35, 'rgba(' + sr + ',' + sg + ',' + sb + ',0.16)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = rg; x.fillRect(0, 0, 16, 512);
      for (let i = 0; i < 320; i++) { x.fillStyle = (i % 2) ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.035)'; x.fillRect(Math.random() * 16, Math.random() * 512, 1 + Math.random() * 2, 1); }
    } catch (e) {}
    const t = new window.THREE.CanvasTexture(c); t.encoding = window.THREE.sRGBEncoding; if (window.THREE.LinearFilter) { t.magFilter = window.THREE.LinearFilter; t.minFilter = window.THREE.LinearFilter; } t.needsUpdate = true;
    _RUSH_SKY[key] = t; return t;
  } catch (e) { return null; }
}
function rushCloudTexture(){
  try {
    if (_RUSH_CLOUD_TEX) return _RUSH_CLOUD_TEX;
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    const blobs = [[70, 74, 54], [115, 58, 62], [160, 70, 56], [196, 82, 40], [44, 86, 36], [128, 86, 72]];
    for (const b of blobs) { const gr = x.createRadialGradient(b[0], b[1], 2, b[0], b[1], b[2]); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.beginPath(); x.ellipse(b[0], b[1], b[2], b[2] * 0.62, 0, 0, Math.PI * 2); x.fill(); }
    const t = new window.THREE.CanvasTexture(c); t.encoding = window.THREE.sRGBEncoding; t.needsUpdate = true; _RUSH_CLOUD_TEX = t; return t;
  } catch (e) { return null; }
}
/* v51(#49231): 무기 게이트 통과 시 손에 든 3D 무기 외형까지 1:1 교체 */
function rushWeaponProp(wid){
  const g = new THREE.Group();
  const mm = (c, em, ei, r, m) => new THREE.MeshStandardMaterial({ color: c, emissive: em || 0x000000, emissiveIntensity: ei || 0.35, roughness: r == null ? 0.34 : r, metalness: m == null ? 0.65 : m });
  const edge = (em, ei, c) => new THREE.MeshStandardMaterial({ color: c || 0xf4fbff, emissive: em || 0x66ccff, emissiveIntensity: ei || 0.9, roughness: 0.2, metalness: 0.85 });
  if (wid === 'dagger') {
    const blade = mm(0xc9d6e6, 0x1a5a9a, 0.5, 0.28, 0.85), grip = mm(0x5a3a22, 0, 0, 0.7, 0.2), gold = mm(0xd9a020, 0x6a3a00, 0.5);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.03), blade); bl.position.y = 0.52; g.add(bl);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 4), blade); tip.position.y = 0.93; tip.rotation.y = Math.PI / 4; g.add(tip);
    const gr = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.06), gold); gr.position.y = 0.2; g.add(gr);
    const hp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.24, 6), grip); hp.position.y = 0.07; g.add(hp);
  } else if (wid === 'twin') {
    const blade = mm(0xd8e6f5, 0x2a7ad0, 0.6, 0.26, 0.86), gold = mm(0xd9a020, 0x6a3a00, 0.5), grip = mm(0x4a2e1a, 0, 0, 0.7, 0.2);
    for (const sd of [-1, 1]) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.72, 0.03), blade); bl.position.set(sd * 0.09, 0.56, 0); bl.rotation.z = sd * -0.06; g.add(bl);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 4), blade); tip.position.set(sd * 0.09, 1.0, 0); tip.rotation.y = Math.PI / 4; g.add(tip);
      const gr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.06), gold); gr.position.set(sd * 0.09, 0.19, 0); g.add(gr);
      const hp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.22, 6), grip); hp.position.set(sd * 0.09, 0.06, 0); g.add(hp);
    }
  } else if (wid === 'flame') {
    const blade = mm(0xffb070, 0xff4a08, 1.15, 0.3, 0.7), dark = mm(0x3a1a0e, 0x2a0800, 0.4, 0.6, 0.5);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.17, 1.25, 0.05), blade); bl.position.y = 0.84; g.add(bl);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 4), blade); tip.position.y = 1.62; tip.rotation.y = Math.PI / 4; g.add(tip);
    const gr = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.1), dark); gr.position.y = 0.2; g.add(gr);
    const hp = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.34, 6), dark); hp.position.y = -0.02; g.add(hp);
    rush3dGlow(0xff6a1a, 0.18, 0.6, { y: 1.0, parent: g }); /* v165: 빌보드 → 3D 다면체 발광 */
  } else if (wid === 'thunder') {
    const staff = mm(0x3a3a5a, 0x1a1a3a, 0.5, 0.4, 0.6), core = edge(0xffe84a, 1.9, 0xfff8c0);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 1.5, 8), staff); st.position.y = 0.62; g.add(st);
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), core); orb.position.y = 1.48; g.add(orb);
    for (let k = 0; k < 4; k++) { const pr = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 4), core); const a = k * Math.PI / 2; pr.position.set(Math.cos(a) * 0.22, 1.48, Math.sin(a) * 0.22); pr.rotation.z = -Math.cos(a) * 1.1; pr.rotation.x = Math.sin(a) * 1.1; g.add(pr); }
    rush3dGlow(0xffe84a, 0.18, 0.52, { y: 1.48, parent: g });
  } else if (wid === 'laserbeam') {
    const body = mm(0x2a2444, 0x160a2a, 0.5, 0.3, 0.8), core = edge(0xc77dff, 2.0, 0xf2e2ff);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.72, 8), body); st.position.y = 0.42; g.add(st);
    const lens = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.52, 8), core); lens.position.y = 1.08; g.add(lens);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 14), core); ring.position.y = 0.82; ring.rotation.x = Math.PI / 2; g.add(ring);
    rush3dGlow(0xc77dff, 0.18, 0.45, { y: 1.15, parent: g });
  } else if (wid === 'shotgun') {
    const wood = mm(0x6a4420, 0x000000, 0, 0.75, 0.15), steel = mm(0x39414f, 0x16202e, 0.35, 0.3, 0.8), hot = edge(0xff8a3c, 1.1, 0xffb070);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.16), wood); stock.position.set(0, 0.02, -0.06); stock.rotation.x = 0.22; g.add(stock);
    for (const dx of [-0.055, 0.055]) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.92, 8), steel); br.position.set(dx, 0.62, 0.04); g.add(br); const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 8), hot); tip.position.set(dx, 1.08, 0.04); g.add(tip); }
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.2), wood); pump.position.set(0, 0.42, 0); g.add(pump);
  } else if (wid === 'rapid') {
    const bodyM = mm(0x5a4a2a, 0x2a1a00, 0.4, 0.4, 0.75), core = edge(0xffb91e, 1.6, 0xfff6c8); /* v120: 골드 이중 볼트와 통일 */
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.2), bodyM); body.position.y = 0.42; g.add(body);
    for (const dx of [-0.07, 0.07]) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.5, 8), core); br.position.set(dx, 0.86, 0); g.add(br); }
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.14), core); fin.position.y = 0.62; g.add(fin);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.12), bodyM); grip.position.set(0, 0.2, 0.07); grip.rotation.x = 0.28; g.add(grip);
  } else if (wid === 'fire') {
    const shaft = mm(0x7a3a1a, 0x2a0a00, 0.4, 0.6, 0.35), orb = edge(0xff5a1e, 1.5, 0xffc070);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.15, 7), shaft); st.position.y = 0.5; g.add(st);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 7, 16), mm(0xd9a020, 0x6a3a00, 0.5)); ring.position.y = 1.08; ring.rotation.x = Math.PI / 2; g.add(ring);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), orb); ball.position.y = 1.16; g.add(ball); g.userData.orb = ball;
    rush3dGlow(0xff7a2e, 0.18, 0.4, { y: 1.16, parent: g });
  } else if (wid === 'ice') {
    const shaft = mm(0x3a7a9a, 0x0a3a5a, 0.4, 0.3, 0.5), shard = edge(0x7fe6ff, 1.5, 0xe8fbff);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 6), shaft); st.position.y = 0.4; g.add(st);
    const cd = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), shard); cd.scale.set(0.7, 2.3, 0.7); cd.position.y = 1.05; g.add(cd);
    for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), shard); f.scale.set(0.6, 1.8, 0.6); f.position.set(sd * 0.18, 0.92, 0); f.rotation.z = sd * 0.5; g.add(f); }
    rush3dGlow(0x7fe6ff, 0.18, 0.37, { y: 1.06, parent: g });
  } else if (wid === 'lightning') {
    const bodyM = mm(0x4a3a1a, 0x2a1a00, 0.5, 0.3, 0.85), core = edge(0xffe84a, 1.9, 0xfff8c0);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.85, 8), bodyM); body.position.y = 0.5; g.add(body);
    for (let k = 0; k < 3; k++) { const pr = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 4), core); pr.position.set((k - 1) * 0.11, 1.12 + (k === 1 ? 0.12 : 0), 0); pr.rotation.z = (k - 1) * 0.3; g.add(pr); }
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 14), core); ringA.position.y = 0.62; ringA.rotation.x = Math.PI / 2; g.add(ringA);
    rush3dGlow(0xffe84a, 0.18, 0.44, { y: 1.15, parent: g });
  } else if (wid === 'holy') {
    const gold = mm(0xffd45e, 0xa85a00, 0.55, 0.26, 0.85), blade = edge(0xffe9a8, 0.95, 0xfff3c0);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.55, 0.045), blade); bl.position.y = 0.86; g.add(bl);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.34, 4), blade); tip.position.y = 1.8; tip.rotation.y = Math.PI / 4; g.add(tip);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.1), gold); guard.position.y = 0.12; g.add(guard);
    for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.08), gold); w.position.set(sd * 0.3, 0.14, 0); w.rotation.z = -sd * 0.5; g.add(w); }
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6), mm(0x8a3a1a, 0x2a0a00, 0.3)); hilt.position.y = -0.06; g.add(hilt);
  } else if (wid === 'axe') {
    const handle = mm(0x6a4a2a, 0x1a0a00, 0.2, 0.7, 0.2), bladeM = edge(0x4fd8ff, 1.0, 0xbfefff);
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.25, 6), handle); hd.position.y = 0.55; g.add(hd);
    for (const sd of [-1, 1]) { const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 12, 1, false, 0, Math.PI), bladeM); bl.position.set(sd * 0.24, 1.05, 0); bl.rotation.set(Math.PI / 2, 0, sd > 0 ? 0 : Math.PI); g.add(bl); }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 6), mm(0xffc531, 0x6a3a00, 0.5)); cap.position.y = 1.26; g.add(cap);
  } else if (wid === 'laser') {
    const bodyM = mm(0x2a2e4a, 0x1a0a2a, 0.4, 0.3, 0.8), core = edge(0xc77dff, 1.8, 0xf2e2ff); /* v120: 바이올렛 빔과 통일 */
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.18), bodyM); body.position.y = 0.52; g.add(body);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.38, 8), core); lens.position.y = 0.98; g.add(lens);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.12), core); fin.position.y = 0.82; g.add(fin);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.12), bodyM); grip.position.set(0, 0.22, 0.08); grip.rotation.x = 0.3; g.add(grip);
    rush3dGlow(0xc77dff, 0.18, 0.32, { y: 1.1, parent: g });
  } else {
    /* 기본: 호박색 발광 블래스터 */
    const bodyM = mm(0x5a4a3a, 0x2a1a00, 0.3, 0.45, 0.6), core = edge(0xffb23a, 1.2, 0xffe0a0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.16), bodyM); body.position.y = 0.44; g.add(body);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.3, 8), core); lens.position.y = 0.82; g.add(lens);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.12), bodyM); grip.position.set(0, 0.2, 0.07); grip.rotation.x = 0.28; g.add(grip);
  }
  g.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; } });
  return g;
}
/* v110: 러시 무기 소품·게이트·오크통의 지오메트리/재질/캔버스 텍스처 즉시 해제 (재입장 반복 시 GPU 누수 0) */
function rushDisposeObj(root){
  try { root.traverse(o => { if (o.geometry && !rush3dSharedGeo(o.geometry)) { try { o.geometry.dispose(); } catch (e) {} }
    const m = o.material; if (m) { (Array.isArray(m) ? m : [m]).forEach(mm => { if (!rush3dSharedMat(mm)) { try { mm.dispose(); } catch (e) {} } }); } }); } catch (e) {}
}
/* 러시 판 종료/이탈 시 이번 판 전용 GPU 자원 정리 */
function rushEndCleanup(){
  const R = AR.rush; if (!R) return;
  try { const _od = document.getElementById('rushOdSpeed'); if (_od) _od.style.opacity = '0'; } catch (e) {}
  try { const _h = document.getElementById('rush143Hud'); if (_h) { _h.classList.remove('on'); _h._sync = {}; } } catch (e) {}
  try { if (R.bonus) disposeBonusWall(R); if (R.press && R.press.group && R.scene) { R.scene.remove(R.press.group); R.press = null; } if (R.evoBeam && R.scene) { R.scene.remove(R.evoBeam); R.evoBeam = null; } } catch (e) {}
  try { if (R.gates) { R.gates.forEach(disposeGate); R.gates = []; } } catch (e) {}
  try { if (R.hazards) { R.hazards.forEach(disposeHazard); R.hazards = []; } } catch (e) {}
  try { if (R.leader) { if (R.leader._rushW) rushDisposeObj(R.leader._rushW); if (R.leader.group && R.leader.group.parent) R.leader.group.parent.remove(R.leader.group); if (R.leader.dispose) R.leader.dispose(); R.leader = null; } } catch (e) {}
  try { if (R.squadPool) for (const q of R.squadPool) { if (q && q.pet && q.pet._rushW) { try { q.pet._rushW.parent && q.pet._rushW.parent.remove(q.pet._rushW); } catch (e) {} rushDisposeObj(q.pet._rushW); q.pet._rushW = null; q.pet._rushWKey = null; } } } catch (e) {}
}
/* 히어로 손(handslotr)에 러시 무기 장착 — 기존 무기 소품은 숨김 · v143: 3D GLB 진화 무기를 V134W 로더(_buildInstance)로 재사용 */
function rushWeaponCol(key){ const w = RUSH_WEAPONS[key] || RUSH_SQUAD_KITS[key]; return (w && w.col) || 0xffb23a; }
const _RUSH_GLB = {};
function rushLoadGLB(rel, ok, fail){
  try {
    const VW = D.V134W || W.V134W; if (!VW || !rel) { fail && fail(); return; }
    const url = 'assets/models/weapons/' + rel + (VW.VERSION || '?v=185');
    const rec = _RUSH_GLB[url];
    if (rec && rec.ok) { ok(rec.gltf); return; }
    if (rec) { rec.waiting.push([ok, fail]); return; }
    const nr = _RUSH_GLB[url] = { gltf: null, ok: false, waiting: [[ok, fail]] };
    if (!THREE.GLTFLoader) { fail && fail(); return; }
    new THREE.GLTFLoader().load(url, function(g){
      nr.gltf = g; nr.ok = true; const q = nr.waiting; nr.waiting = [];
      for (let i = 0; i < q.length; i++) { try { q[i][0](g); } catch (e) {} }
    }, undefined, function(){ const q = nr.waiting; nr.waiting = []; for (let i = 0; i < q.length; i++) { try { q[i][1] && q[i][1](); } catch (e) {} } });
  } catch (e) { fail && fail(); }
}
function rushTintMat(m, wp, lite){
  if (!m) return m; let c = m.clone ? m.clone() : m;
  if (lite) { const lm = new THREE.MeshLambertMaterial({ color: (c.color ? c.color.getHex() : 0xffffff), map: c.map || null }); if (c.emissive) { lm.emissive = c.emissive.clone(); lm.emissiveIntensity = Math.min(1, c.emissiveIntensity || 0.4); } c = lm; }
  if (wp && wp.glow && c.emissive) { c.emissive.setHex(wp.glow); c.emissiveIntensity = 0.78; }
  return c;
}
function rushTintInst(inst, wp, lite){
  try { inst.traverse(function(o){ if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; o.material = Array.isArray(o.material) ? o.material.map(function(m){ return rushTintMat(m, wp, lite); }) : rushTintMat(o.material, wp, lite); }); } catch (e) {}
}
function rushAttachWeaponGLB(hero, wid){
  const wp = RUSH_WEAPONS[wid]; if (!wp || !wp.glb) return;
  const VW = D.V134W || W.V134W; if (!VW || !VW._buildInstance) return;
  const token = hero._rushWKey; const gk = 'glb:' + wid;
  if (hero._rushGLBKey === gk) return;
  const lite = !!(hero._rushLite || hero.lite);
  const useBoneL = !!(wp.glbL && (hero.boneL || (hero.model && hero.model.getObjectByName && hero.model.getObjectByName('handslotl'))));
  rushLoadGLB(wp.glb, function(g){
    try {
      if (hero._rushWKey !== token) return; /* 그새 무기가 바뀜 — 낡은 콜백 무시 */
      if (hero._rushGLB) { try { hero._rushGLB.parent && hero._rushGLB.parent.remove(hero._rushGLB); } catch (e) {} hero._rushGLB = null; }
      const inst = VW._buildInstance({ gltf: g, glb: wp.glb, c: wp.cat }, { slotId: 'rush_' + wid });
      if (!inst) return;
      inst.scale.setScalar(wid === 'twin' ? 1.2 : wid === 'flame' ? 1.42 : 1.38);
      inst.rotation.set(0, 0.0, 0.22);
      rushTintInst(inst, wp, lite);
      let host = hero._rushW;
      if (!host) { hero.group.add(inst); host = hero.group; inst.position.set(0.3, 0.65, 0.15); }
      else { if (hero._rushWKey === token) { try { for (let ci = host.children.length - 1; ci >= 0; ci--) host.children[ci].visible = false; } catch (e) {} } host.add(inst); }
      hero._rushGLB = inst; hero._rushGLBKey = gk;
      /* Lv2 쌍검 — 왼손 보조검(쌍검) 하나 더 */
      if (useBoneL) {
        let boneL = hero.boneL || null; if (!boneL && hero.model && hero.model.getObjectByName) boneL = hero.model.getObjectByName('handslotl') || hero.model.getObjectByName('handslot.l');
        if (boneL) rushLoadGLB(wp.glbL, function(g2){
          try {
            if (hero._rushWKey !== token) return;
            const instL = VW._buildInstance({ gltf: g2, glb: wp.glbL, c: wp.catL || '단검' }, { slotId: 'rush_' + wid + '_L' });
            if (!instL) return;
            instL.scale.setScalar(1.2); instL.rotation.set(0, 0, -0.22); rushTintInst(instL, wp, lite);
            const ws = new THREE.Vector3(); boneL.getWorldScale(ws); const inv = 1 / Math.max(0.0001, Math.abs(ws.x) || 1);
            const hL = new THREE.Group(); hL.name = 'rush_w_holder_L'; hL.scale.setScalar(inv); hL.rotation.set(Math.PI * 0.48, 0, 0); hL.add(instL); boneL.add(hL);
            hero._rushGLBL = hL;
          } catch (e) {}
        });
      }
    } catch (e) {}
  });
}
function rushAttachWeapon(hero, wid, kit){
  if (!hero || !hero.group) return;
  try {
    const base = wid || 'dagger';
    const key = kit || base;
    if (hero._rushW && hero._rushWKey === key) return; /* v110: 같은 무기면 재사용 — 이전엔 체크 전에 _rushW 를 null 로 만들어 매번 새 지오메트리 3개씩 생성·누수 */
    if (hero._rushW) { try { hero._rushW.parent && hero._rushW.parent.remove(hero._rushW); } catch (e) {} rushDisposeObj(hero._rushW); hero._rushW = null; }
    if (hero._rushGLB) { try { hero._rushGLB.parent && hero._rushGLB.parent.remove(hero._rushGLB); } catch (e) {} hero._rushGLB = null; hero._rushGLBKey = null; }
    if (hero._rushGLBL) { try { hero._rushGLBL.parent && hero._rushGLBL.parent.remove(hero._rushGLBL); } catch (e) {} hero._rushGLBL = null; }
    hero._rushWKey = key; hero._rushGLBKey = null;
    if (hero.prop) hero.prop.visible = false;
    if (hero.propL) hero.propL.visible = false;
    const wobj = rushWeaponProp(key); wobj.name = 'rush_weapon';
    /* v104(#56473): 분대 LOD — 분대원 무기 소품도 경량 Lambert(그림자 OFF), 리더만 원래 PBR 유지 */
    if (hero._rushLite || hero.lite) { try { wobj.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; const sm = o.material; if (sm && sm.isMeshStandardMaterial) { const lm = new THREE.MeshLambertMaterial({ color: sm.color ? sm.color.getHex() : 0xffffff }); if (sm.emissive) { lm.emissive = sm.emissive.clone(); lm.emissiveIntensity = Math.min(1, sm.emissiveIntensity || 0.5); } o.material = lm; try { sm.dispose(); } catch (e) {} } } }); } catch (e) {} }
    /* v56(기준표 §14-5): 무기별 손끝 글로우 — 티어 색이 손에 든 무기에서도 번쩍인다 */
    try { const wcol = rushWeaponCol(key); rush3dGlow(wcol, 0.16, 0.4, { x: 0, y: 0.92, z: 0.04, parent: wobj }); } catch (e) {} /* v165: 손끝 글로우 3D */
    let bone = hero.boneR || null;
    if (!bone && hero.model && hero.model.getObjectByName) bone = hero.model.getObjectByName('handslotr') || hero.model.getObjectByName('handslot.r');
    if (bone) {
      const ws = new THREE.Vector3(); bone.getWorldScale(ws); const inv = 1 / Math.max(0.0001, ws.x || 1);
      const holder = new THREE.Group(); holder.name = 'rush_w_holder'; holder.scale.setScalar(inv); holder.rotation.set(Math.PI * 0.48, 0, 0);
      holder.add(wobj); bone.add(holder); hero._rushW = holder;
    } else { wobj.position.set(0.32, 0.62, 0.16); hero.group.add(wobj); hero._rushW = wobj; }
    /* v143 — 3D GLB 진화 무기: 진화 티어 무기는 V134W _buildInstance 로 실제 60종 GLB 를 부착(로드 실패 시 절차형 폴백 유지) */
    if (!kit) { try { rushAttachWeaponGLB(hero, base); } catch (e) {} }
  } catch (e) {}
}
function rushApplyWeaponLook(){
  const R = AR.rush; if (!R) return;
  const wid = R.weapon || 'dagger';
  if (R.leader && R.leader.isHero) rushAttachWeapon(R.leader, wid);
  const eliteN = RUSH_SQUAD_VIS_CAP && R.squadPool ? rushSquadEliteCount(R.squadN || 1) : 0;
  if (R.squadPool) for (let qi = 0; qi < R.squadPool.length; qi++) { const q = R.squadPool[qi]; if (q.hero && q.pet) { const kit = (qi < eliteN) ? RUSH_SQUAD_KIT_KEYS[qi % RUSH_SQUAD_KIT_KEYS.length] : null; q._kit = kit; rushAttachWeapon(q.pet, wid, kit); } }
  /* v56(기준표 §14-5): 무기 티어 오라 — 손에 든 무기 메쉬 교체 + 무기 색 발광 오라 */
  const wp = R.weapon ? (RUSH_WEAPONS[R.weapon] || null) : null;
  if (R.weaponAura) { R.weaponAura.visible = !!wp; if (wp) R.weaponAura.material.color.setHex(wp.col); }
  try { rush143HudSync(R, true); } catch (e) {}
}

/* v164(44298): HELP! 구출 영웅 — 원시 원통+원뿔+박스 대검 폐기 → 실제 3D 클래스 영웅(1.55m · 리더와 같은 계열 스케일) + 3D GLB 대검(화염 대검 = Sword_Big.glb)
   group.name = 'LW_HERO'(lastwar 모듈 추적 계약) · 다른 클래스를 골라 리더와 구분되는 빅 웨폰 영웅으로 보인다 */
const RUSH_V164_ALLY_SCALE = 1.16;
function rushDisposeAllyHero(api){
  if (!api) return;
  var hero = api.api || api;
  try { if (hero._rushGLB) { if (hero._rushGLB.parent) hero._rushGLB.parent.remove(hero._rushGLB); hero._rushGLB = null; } } catch (e) {}
  try { if (hero._rushGLBL) { if (hero._rushGLBL.parent) hero._rushGLBL.parent.remove(hero._rushGLBL); hero._rushGLBL = null; } } catch (e) {}
  try { if (hero._rushW) { if (hero._rushW.parent) hero._rushW.parent.remove(hero._rushW); rushDisposeObj(hero._rushW); hero._rushW = null; } } catch (e) {}
  try { if (hero.dispose) hero.dispose(); } catch (e) {}
  try { var g = api.group; if (g && g.parent) g.parent.remove(g); } catch (e) {}
}
function rushMakeAllyHero(R, opt){
  opt = opt || {};
  if (!R || !R.scene || !W.makeClassHero) return null;
  var leadCls = R.leaderCls || (D.game && D.game.hero && D.game.hero.cls) || 'knight';
  var order = ['barbarian', 'rogue', 'ranger', 'mage', 'knight'].filter(function(c){ return c !== leadCls; });
  var hero = null, cls = null;
  for (var i = 0; i < order.length && !hero; i++) {
    cls = order[i];
    try { hero = W.makeClassHero(cls, { height: opt.height || 1.55 }); } catch (e) { hero = null; }
    if (hero && !hero.group) hero = null;
  }
  if (!hero) return null;
  var g = new THREE.Group(); g.name = opt.name || 'LW_HERO';
  g.add(hero.group);
  g.scale.setScalar((R.leaderBaseScale || 1) * (opt.scale || RUSH_V164_ALLY_SCALE));
  try { if (opt.weapon !== false) rushAttachWeapon(hero, opt.weapon || 'flame'); } catch (e) {}
  try { if (hero.play) hero.play('Running_A', 1.05); } catch (e) {}
  var api = {
    group: g, api: hero, cls: cls, weapon: opt.weapon === false ? null : (opt.weapon || 'flame'),
    play: function(n, ts){ try { if (hero.play) hero.play(n, ts || 1); } catch (e) {} },
    update: function(dt){ try { if (hero.update) hero.update(dt); } catch (e) {} },
    dispose: function(){ rushDisposeAllyHero(api); }
  };
  return api;
}
/* ================================================================ v144 — True-3D VFX: 실제 3D 무기 GLB 투사체 1:1 매칭 · 평면 링 0 (CPL.V144VFX)
   · 모든 무기 티어(낡은 단검·쌍검·화염 대검·번개 포격·초고속 레이저)와 분대 정예 8종(연사·산탄·성검·화염·빙결·번개·쌍도끼·레이저)이
     '손에 든 그 3D 무기 GLB/형태 그대로' 회전하며 비행한다.
   · 모드: model = 실제 GLB 메시 InstancedMesh 배치 + 리본 꼬리(+화염 아크 리본) · lightning = 24fps 프랙탈 번개 스트립 · beam = 3겹 볼륨 레이저
   · 평면 링(링 지오메트리 · fx.ring 원형 충격파)은 전부 3D 아크 리본 방사 + 사면체 파편(shockwave)으로 라우팅 → 전투 평면 링 0 */
const RUSH_V144_KIND_MODE = {
  /* v160(44168): 낡은 단검 탄환 = 거대 GLB 모델이 바닥에 묻히던 흰 삼각형 → 발광 3D 단검 인스턴스(청록 코어·발광 림·예광탄 트레일·헤일로)로 전환 */
  dagger: { mode: 'inst', key: null },
  twin: { mode: 'model', key: 'twin' },
  flamecrescent: { mode: 'model', key: 'flame' },
  thunder: { mode: 'lightning', key: 'thunder' },
  laserbeam: { mode: 'beam', key: 'laserbeam' },
  /* 구 정예·레거시 kind → 같은 형태의 3D 무기 모델 (키 매핑 전수 — 쌍도끼 포함) */
  axe: { mode: 'model', key: 'axe' }, crescent: { mode: 'model', key: 'holy' }, rocket: { mode: 'model', key: 'fire' },
  beam: { mode: 'model', key: 'laser' }, shard: { mode: 'model', key: 'ice' }, bolt: { mode: 'model', key: 'lightning' },
  needle: { mode: 'model', key: 'rapid' }, pellet: { mode: 'model', key: 'shotgun' }, arrow: { mode: 'model', key: 'ice' },
  star: { mode: 'model', key: 'holy' }, orb: { mode: 'model', key: 'dagger' }
};
const RUSH_V144_KIT_MODE = (function(){ const o = {}; for (let i = 0; i < RUSH_SQUAD_KIT_KEYS.length; i++) o[RUSH_SQUAD_KIT_KEYS[i]] = { mode: 'model', key: RUSH_SQUAD_KIT_KEYS[i] }; return o; })();
function rush144VisualOf(b){
  if (!b) return null;
  if (b.vmode) return b.vmode === 'inst' ? null : { mode: b.vmode, key: b.vkey || 'dagger' };
  const k = b.kind || 'orb';
  if (k === 'odray') return null;
  const m = RUSH_V144_KIND_MODE[k]; if (m) return m.mode === 'inst' ? null : m;
  if (RUSH_V144_KIT_MODE[k]) return RUSH_V144_KIT_MODE[k];
  return null;
}
/* 투사체 1:1 키 결정 — 정예 스트림이면 손에 든 정예 무기 kit, 아니면 진화 티어 무기. OD 는 기존 슬림 발광 빔(odray) 유지 */
function rush144VisForStream(R, s, vis){
  if (R && R.odT > 0) return { mode: 'inst', key: null };
  const elN = rushSquadEliteCount((R && R.squadN) || 1);
  if (elN > 0 && s < elN) { const kk = RUSH_SQUAD_KIT_KEYS[s % RUSH_SQUAD_KIT_KEYS.length]; return { mode: 'model', key: kk }; }
  const k = (vis && vis.kind) || 'dagger';
  const m = RUSH_V144_KIND_MODE[k] || RUSH_V144_KIT_MODE[k];
  if (m) return { mode: m.mode, key: m.key };
  return { mode: 'inst', key: null };
}
/* 구 평면 링 호출(R.fx.ring) 대체 — 3D 아크 리본 방사 + 3D 사면체 파편 */
function rush144Shock(R, x, z, o){
  o = o || {};
  const col = o.color != null ? o.color : 0xffe08a;
  try {
    const V = D.V144VFX;
    if (V && V.shockwave && R && R.scene) {
      const r1 = Math.max(0.6, +o.r1 || 2.0);
      const rec = V.shockwave(R.scene, x, z, { color: col, r0: +o.r0 || 0.2, r1: r1, life: o.life || 0.42, opacity: o.opacity != null ? o.opacity : 0.95 });
      /* v170(44476): 충격파마다 별 폭발+추가 먼지 중복 호출 제거 — 파편은 shockwave 내부 createSparkBurst만 */
      return rec;
    }
  } catch (e) {}
  try { if (R && R.scene) arcadeLpBurst(R.scene, x, 0.85, z, col, 3); } catch (e) {}
  return null;
}
/* ================================================================ v148(#65879·#65889·#65997) 몬스터 웨이브! 60fps·저사양 예산 · 자석 반경 정상화 · 젬 병합 */
/* v170(#70482·#70487): 자석(Attractorb) 뱀서 원작 정석 밸런스 복원 — v160 의 +20%p 계단식(1.2~2.0m)은 실기기에서 "자석 아이템 효과가 없네" 체감.
   · 기본(미보유) 1.0m — 발밑 바로 근처만 줍고 초반은 이동으로 수집.
   · 자석 문장 Lv.1→5 = 뱀서 Attractorb 정석 +50/100/150/200/300% → 1.5 · 2.0 · 2.5 · 3.0 · 4.0m 점진 확장.
   · 필드 자석(진공) 아이템: 상자·양초 파괴 시 14% · 14초 쿨타임으로 드랍, 먹으면 화면 내·주변(12m) 보석을 강하게 가속 흡입. */
const SV_MAGNET_BASE = 1.0;        /* 기본 흡수 반경(m) — 미보유 시 발밑 바로 근처(~0.95~1.05m) */
const SV_MAGNET_LV_BONUS = [0, 0.50, 1.00, 1.50, 2.00, 3.00]; /* 자석 문장 Lv.0→5 추가 비율 (기본 반경 대비) — 뱀서 Attractorb +50/100/150/200/300% */
const SV_MAGNET_LV_MAX = 5;        /* 자석 문장 최대 레벨 (뱀서 Attractorb 5단계) */
const SV_MAGNET_HAWK_ADD = 0.15;   /* 매의 눈 1레벨당 자석 +0.15m */
const SV_MAG_DROP_CHANCE = 0.14;   /* v170: 필드 자석(진공) 아이템 드랍 확률 — 상자·양초 파괴 시 */
const SV_MAG_DROP_CD = 14;         /* v170: 자석 아이템 드랍 쿨타임(초) — 연속 드랍 과다 방지 */
const SV_MAG_VAC_R = 12;           /* v170: 필드 자석 흡입 반경(m) — 화면 내 + 주변 보석 */
const SV_MAG_PULL_V0 = 9;          /* v170: 진공 흡입 시작 속도(m/s) */
const SV_MAG_PULL_VMAX = 34;       /* v170: 진공 흡입 최고 속도(m/s) */
/* v177 병렬3 — 자석 흡입 속도 상수는 상단 RUSH_V177/SV_V177 블록에 모아 둔다(SV_V177_MAG_PULL_K·VMAX·POP_T) */
const SV_GEM_ALIVE_CAP_HIGH = 84;  /* XP 젬 동시 표시 상한(고/중) */
const SV_GEM_ALIVE_CAP_LOW = 54;   /* 저사양·저FPS 상한 */
const SV_COIN_ALIVE_CAP_HIGH = 36;
const SV_COIN_ALIVE_CAP_LOW = 24;
const SV_GEM_MERGE_R = 1.1;        /* 근접 병합 반경(m) */
const SV_GEM_MERGE_T_HIGH = 0.22;  /* 병합 주기(초) */
const SV_GEM_MERGE_T_LOW = 0.35;
const SV_LOW_DPR_FLOOR = 0.45;     /* 저사양 동적 해상도 하한(기존 0.5) */
/* v149: 동적 DPR 절대 하한 — 승수(mul) 하한과 별개로 실제 픽셀비는 이 값 아래로 내려가지 않게(읽을 수 있는 최소 해상도 보장)
   v160(#68173): 0.7 → 1.15 — 몹이 많아져 프레임이 떨어져도 해상도가 뿌옇게 뭉개지지 않는다(성능은 젬 병합·DOM HP 바 상한·공간 그리드로 유지). */
const SV_SAFE_MIN_DPR = 1.15;

/* 저사양 폰 판정 — 그래픽 등급 low/ultra · 파티클 0.5× 이하 · 자동 FPS <42 · 서바이벌 동적 DPR 0.8 미만 */
function svLowSpec(S){
  try {
    if (W.quality === 'low' || W.quality === 'ultra') return true;
    if (W.particleScale != null && W.particleScale <= 0.5) return true;
    if (W.autoFps != null && W.autoFps > 0 && W.autoFps < 42) return true;
    if (S && S._qMul != null && S._qMul < 0.8) return true;
  } catch (e) {}
  return false;
}
/* Lv.0(미보유) 자석 반경 — 기본 1.0m + 자석 문장 Lv.1→5 뱀서 정석(+50/100/150/200/300% → 1.5·2.0·2.5·3.0·4.0m) + 매의 눈 +0.15/lv + 상점 '자석 범위' +0.35/lv */
function svMagnetR(S){
  if (!S) return SV_MAGNET_BASE;
  const ps = S.passives || {};
  const mLv = Math.max(0, Math.min(SV_MAGNET_LV_MAX, ps.magnet || 0));
  const mul = 1 + SV_MAGNET_LV_BONUS[mLv];
  return SV_MAGNET_BASE * mul + (ps.hawk || 0) * SV_MAGNET_HAWK_ADD + ((S.classMod && S.classMod.magnet) || 0);
}
function svCoinG(v){ return v >= 5 ? 5 : v >= 3 ? 2 : 1; }
/* XP 젬 병합 — ① 같은 종류(보석/코인)가 1.1m 안이면 한 알로 합산(가치 보존 · 표시 개수 감소) ② 상한 초과분은 가장 먼 알 → 플레이어 최근접 알로 접어 넣는다 */
function svMergeGems(S){
  const P = S && S.player; if (!S || !P || !S.gems) return 0;
  const gems = S.gems; let merged = 0; const free = S._gemFree || (S._gemFree = []);
  const R = SV_GEM_MERGE_R, R2 = R * R;
  const cell = SV_GEM_MERGE_R; const buckets = new Map();
  const key = (cx, cz) => cx * 100003 + cz;
  for (let i = 0; i < gems.length; i++) {
    const g = gems[i]; if (!g || !g.alive || g.pulled) continue;
    const cx = Math.floor(g.x / cell), cz = Math.floor(g.z / cell);
    let host = null;
    for (let ox = -1; ox <= 1 && !host; ox++) for (let oz = -1; oz <= 1 && !host; oz++) {
      const arr = buckets.get(key(cx + ox, cz + oz)); if (!arr) continue;
      for (let k = 0; k < arr.length; k++) {
        const a = arr[k]; if (!a || !a.alive || a.pulled || !!a.coin !== !!g.coin) continue;
        const dx = a.x - g.x, dz = a.z - g.z; if (dx * dx + dz * dz <= R2) { host = a; break; }
      }
    }
    if (host) {
      const gv = g.v || 1;
      host.v = (host.v || 1) + gv;
      if (host.coin) host.cg = (host.cg ? host.cg : svCoinG(host.v - gv)) + (g.cg ? g.cg : svCoinG(gv));
      else host.ci = host.v >= 5 ? 2 : host.v >= 3 ? 1 : 0;
      host._mrgT = S.t || 0;
      g.alive = false; g.pulled = false; g.pullSt = 0; free.push(i); merged++;
    } else {
      const k2 = key(cx, cz); let arr = buckets.get(k2); if (!arr) { arr = []; buckets.set(k2, arr); } arr.push(g);
    }
  }
  /* 상한 초과분 접기 — 먼 알 → 플레이어 최근접 알 */
  const lowQ = svLowSpec(S);
  const capGem = lowQ ? SV_GEM_ALIVE_CAP_LOW : SV_GEM_ALIVE_CAP_HIGH;
  const capCoin = lowQ ? SV_COIN_ALIVE_CAP_LOW : SV_COIN_ALIVE_CAP_HIGH;
  for (let pass = 0; pass < 2; pass++) {
    const wantCoin = pass === 1, cap = wantCoin ? capCoin : capGem;
    let cnt = 0; for (let i = 0; i < gems.length; i++) { const g = gems[i]; if (g && g.alive && !g.pulled && !!g.coin === wantCoin) cnt++; }
    let guard = 0;
    while (cnt > cap && guard++ < 400) {
      let farI = -1, farD = -1, nearI = -1, nearD = 1e18;
      for (let i = 0; i < gems.length; i++) {
        const g = gems[i]; if (!g || !g.alive || g.pulled || !!g.coin !== wantCoin) continue;
        const dx = g.x - P.x, dz = g.z - P.z, d2 = dx * dx + dz * dz;
        if (d2 > farD) { farD = d2; farI = i; }
        if (d2 < nearD) { nearD = d2; nearI = i; }
      }
      if (farI < 0 || nearI < 0 || farI === nearI) break;
      const gf = gems[farI], gn = gems[nearI]; const gv = gf.v || 1;
      gn.v = (gn.v || 1) + gv;
      if (gn.coin) gn.cg = (gn.cg ? gn.cg : svCoinG(gn.v - gv)) + (gf.cg ? gf.cg : svCoinG(gv));
      else gn.ci = gn.v >= 5 ? 2 : gn.v >= 3 ? 1 : 0;
      gn._mrgT = S.t || 0;
      gf.alive = false; gf.pulled = false; gf.pullSt = 0; free.push(farI); merged++; cnt--;
    }
  }
  if (merged) S.gemsMerged = (S.gemsMerged || 0) + merged;
  return merged;
}
function svShock144(S, x, z, o){
  o = o || {};
  const col = o.color != null ? o.color : 0xffe08a;
  const _low = svLowSpec(S);
  /* v148 저사양: 3D 충격파·버스트를 90ms에 1회로 제한(같은 프레임 연쇄 호출 시 스프라이트 폭주 방지) */
  if (_low) { const _n = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); if (S && S._shockLowT && _n - S._shockLowT < 90) return null; if (S && S._shockLowT && rush182Mobile() && _n - S._shockLowT < SV_V183_SHOCK_GAP_MS) return null; if (S) S._shockLowT = _n; }
  try {
    const V = D.V144VFX;
    if (V && V.shockwave && S && S.scene) {
      const r1 = Math.max(0.6, +o.r1 || 2.0);
      const rec = V.shockwave(S.scene, x, z, { color: col, r0: +o.r0 || 0.2, r1: r1, life: o.life || 0.42, opacity: o.opacity != null ? o.opacity : 0.95, y: 0.6 });
      /* v164: 평면 스프라이트 버스트 폐지 — S.fx.burst 는 svMakeFx3D 를 거쳐 3D LowPolyVFX 파편(프레임 예산)으로만 나간다 (중복 3D 파편 호출 제거) */
      if (S.fx && S.fx.burst) S.fx.burst(x, 0.9, z, { color: col, count: Math.max(3, Math.round((3 + r1 * 2.0) * (_low ? 0.5 : 1))), speed: Math.max(1.6, r1 * 1.1), up: 1.8, size: 0.24, life: o.life || 0.42, tex: 'star_08', grav: 4.4 });
      return rec;
    }
  } catch (e) {}
  try { if (S && S.fx && S.fx.burst) S.fx.burst(x, 0.6, z, { color: col, count: _low ? 4 : 8, speed: 2.2, up: 1.4, size: 0.24, life: o.life || 0.42, tex: 'star_08' }); } catch (e) {}
  try { if (S && S.scene) arcadeLpBurst(S.scene, x, 0.95, z, col, _low ? 3 : 4); } catch (e) {}
  return null;
}
/* ================================================================ v164 — 몬스터 웨이브! 잔여 2D 스프라이트 이펙트 전면 폐지 (3D LowPolyVFX 파편 + 프레임 예산)
   ?v=185 실기기: "2d 이펙트 다 걷어 낸다면서ㅠ … 몬스터 많이 나오는거 다 느려"
   · 기존 W.createFX(burst·lure) 는 Sprite 풀(최대 110장 = 드로우콜 110 + 반투명 오버드로) → 몬스터 웨이브! 에서는 Sprite 를 한 장도 만들지 않고
     LowPolyVFX.sparks/smoke(InstancedMesh 1~2콜)로 대체한다. 프레임당 버스트 예산으로 과밀을 막는다. */
const SV_FX3D_BUDGET_HIGH = 5, SV_FX3D_BUDGET_LOW = 3;
function svLp3D(S, x, y, z, color, k, force){
  try {
    if (!S) return 0;
    let n = Math.max(1, Math.min(10, Math.round(+k || 3)));
    if (!force) {
      const cap = svLowSpec(S) ? SV_FX3D_BUDGET_LOW : SV_FX3D_BUDGET_HIGH;
      if ((S._lpFrameN || 0) >= cap) return 0;
      S._lpFrameN = (S._lpFrameN || 0) + 1;
      if (svLowSpec(S)) n = Math.max(1, Math.round(n * 0.5)); /* v148 저사양 50% 캡 유지 */
    }
    return arcadeLpBurst(S.scene, x, y, z, color, n);
  } catch (e) { return 0; }
}
function svMakeFx3D(S, base){
  return {
    burst(x, y, z, o){
      o = o || {};
      const col = o.color != null ? o.color : 0xffe08a;
      const k = Math.max(1, Math.round((o.count || 4) * 0.6));
      return svLp3D(S, x, y, z, col, k, !!o.force);
    },
    lure(x, y, z, tx, ty, tz, o){
      o = o || {};
      return svLp3D(S, x, y, z, o.color != null ? o.color : 0x7fd8ff, 2, false);
    },
    ring(x, z, o){ return svShock144(S, x, z, o); },
    update(dt){ if (base && base.update) return base.update(dt); }
  };
}
/* v164: Sakuga 2D 스프라이트시트 플립북 → 3D LowPolyVFX 리본·파편 (play 마다 Texture.clone + Sprite 1~3장 + dispose 로 GPU 업로드 폭주하던 경로 제거) */
const SV_SAK3D_COL = { impact_amber: 0xffd45e, azure_steel: 0x9fe8ff, crimson_fury: 0xff6a4a, void_violet: 0xc78bff, stone_dust: 0xd8c2a0 };
function svSak3D(scene, effect, o, rec){
  try {
    const LP = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : ((D && D.LowPolyVFX) || null);
    if (!LP || !scene) return rec;
    const S = AR.sv; const x = o.x || 0, y = o.y != null ? o.y : 1.0, z = o.z || 0;
    const col = SV_SAK3D_COL[o.pal] != null ? SV_SAK3D_COL[o.pal] : 0xffd45e;
    const size = Math.max(0.4, +o.size || 2.4);
    if (effect === 'slash_horizontal' || effect === 'slash_cross' || effect === 'slash_rising' || effect === 'slash_overhead' || effect === 'slash_spin' || effect === 'thrust_pierce') {
      const dir = o.dir != null ? +o.dir : 0;
      const rb = LP.slashRibbon({ x: x, y: y - 0.15, z: z }, dir, { radius: Math.max(0.5, Math.min(4.5, size * 0.42)), width: Math.max(0.25, Math.min(1.2, size * 0.16)), arc: effect === 'slash_spin' ? 4.6 : 2.2, life: effect === 'slash_spin' ? 0.34 : 0.24, color: col, color2: 0xffffff, opacity: 0.95, spin: o.spin || 0 });
      rec.ribbon = !!rb; rec.played = 1;
      return rec;
    }
    if (effect === 'hit_spark_light' || effect === 'hit_spark_heavy' || effect === 'critical_hit' || effect === 'impact_splash') {
      const force = effect === 'critical_hit' || effect === 'hit_spark_heavy';
      rec.sparks = svLp3D(S, x, y, z, col, effect === 'impact_splash' ? 3 : (force ? 5 : 2), force);
      rec.played = 1;
      return rec;
    }
    /* charge_aura · ko_finisher · ground_slam 등 강조 연출 → 3D 충격파 + 파편·연기 */
    const V = D.V144VFX;
    if (effect === 'ground_slam' || effect === 'ko_finisher') {
      try { if (V && V.shockwave) V.shockwave(scene, x, z, { color: col, r0: 0.3, r1: Math.max(2.4, Math.min(6.5, size * 0.55)), life: 0.45, opacity: 0.9, y: 0.55 }); } catch (e1) {}
      svLp3D(S, x, Math.max(0.5, y * 0.4), z, col, effect === 'ko_finisher' ? 8 : 6, true);
    } else if (effect === 'charge_aura') {
      svLp3D(S, x, y, z, col, 4, false);
    } else {
      svLp3D(S, x, y, z, col, 2, false);
    }
    rec.played = 1;
    return rec;
  } catch (e) { rec.played = 1; return rec; }
}
function v144_tick(dt){ try { const V = D.V144VFX; if (V && V.update) V.update(dt); } catch (e) {} }
/* 무기 투사체 템플릿 초기화 — 분대 정예 8종은 손에 든 절차형 3D 무기와 동일 형태, 진화 티어는 실제 3D GLB(V134W _buildInstance) 그대로 */
function rush144InitProjectiles(R, sc){
  const V = D.V144VFX;
  R.v144Ready = !!(V && V.createSpinningWeaponProj && V.getWeaponBatch && V.createArcRibbon && V.createLightningStrip && V.createVolumetricBeam && V.createSparkBurst);
  R.v144 = { src: {}, template: {} };
  if (!R.v144Ready) return;
  try { V.setScene && V.setScene(sc); V.registerWeapons && V.registerWeapons(RUSH_WEAPONS, RUSH_SQUAD_KITS); } catch (e) {}
  /* 1) 분대 정예 무기 8종 — rushAttachWeapon 이 손에 쥐는 그 3D 무기(rushWeaponProp)를 템플릿으로 등록 */
  for (let i = 0; i < RUSH_SQUAD_KIT_KEYS.length; i++) {
    const kk = RUSH_SQUAD_KIT_KEYS[i];
    try { const tpl = rushWeaponProp(kk); V.registerWeaponTemplate(kk, tpl); R.v144.template[kk] = true; R.v144.src[kk] = 'held:' + kk; } catch (e) {}
  }
  /* 2) 진화 티어 무기 — 실제 3D GLB(V134W _buildInstance)를 그대로 투사체 템플릿으로 (실패 시 모듈 내장 3D 폴백 유지) */
  const VW = D.V134W || W.V134W;
  if (VW && VW._buildInstance) {
    const reg = (wid, glb, cat, decorate) => {
      const wp = RUSH_WEAPONS[wid]; if (!wp || !glb) return;
      rushLoadGLB(glb, function(g){
        try {
          const V2 = D.V144VFX; if (!V2 || !V2.registerWeaponTemplate) return;
          const inst = VW._buildInstance({ gltf: g, glb: glb, c: cat || wp.cat }, { slotId: 'v144p_' + wid });
          if (!inst) return;
          rushTintInst(inst, wp, false);
          let tpl = inst;
          if (decorate) { const wrap = new THREE.Group(); wrap.add(inst); decorate(wrap, inst); tpl = wrap; }
          V2.registerWeaponTemplate(wid, tpl);
          if (R.v144) { R.v144.template[wid] = true; R.v144.src[wid] = 'glb:' + glb; }
        } catch (e) {}
      }, function(){ if (R.v144) R.v144.src[wid] = 'fallback:' + glb; });
    };
    reg('dagger', RUSH_WEAPONS.dagger.glb, RUSH_WEAPONS.dagger.cat);
    /* Lv.2 쌍검 — 실제 GLB 2자루(sword_c + dagger_b)가 좌우 대칭 교차 회전 */
    reg('twin', RUSH_WEAPONS.twin.glb, RUSH_WEAPONS.twin.cat, function(wrap, right){
      right.rotation.z = 0.42; right.position.x = -0.10; right.scale.multiplyScalar(0.92);
      const wl = RUSH_WEAPONS.twin.glbL;
      rushLoadGLB(wl, function(g2){
        try {
          const V2 = D.V144VFX; const VW2 = D.V134W || W.V134W;
          if (!V2 || !VW2 || !VW2._buildInstance) return;
          const instL = VW2._buildInstance({ gltf: g2, glb: wl, c: RUSH_WEAPONS.twin.catL || '단검' }, { slotId: 'v144p_twin_L' });
          if (!instL) return;
          rushTintInst(instL, RUSH_WEAPONS.twin, false);
          instL.rotation.z = -0.42; instL.position.x = 0.10; instL.scale.multiplyScalar(0.92);
          wrap.add(instL);
          V2.registerWeaponTemplate('twin', wrap);
          if (R.v144) R.v144.src.twin = 'glb:' + RUSH_WEAPONS.twin.glb + '+' + wl;
        } catch (e) {}
      });
    });
    reg('flame', RUSH_WEAPONS.flame.glb, RUSH_WEAPONS.flame.cat);
    /* thunder(24fps 번개 스트립)·laserbeam(3겹 볼륨 빔)은 모듈의 순수 3D 절차 VFX */
  }
}
const _V144 = { m: null, q: null, e: null, p: null, s: null };
/* 매 프레임 살아있는 탄을 v144 3D 투사체 배치로 렌더 (model/lightning/beam) */
function rush144RenderProjectiles(R, t){
  const V = D.V144VFX; if (!R.v144Ready || !V || !V.getWeaponBatch) return;
  if (!_V144.m) { _V144.m = new THREE.Matrix4(); _V144.q = new THREE.Quaternion(); _V144.e = new THREE.Euler(); _V144.p = new THREE.Vector3(); _V144.s = new THREE.Vector3(); }
  const m4 = _V144.m, q4 = _V144.q, e4 = _V144.e, p4 = _V144.p, s4 = _V144.s;
  const prev = R._v144Prev || (R._v144Prev = []);
  const cur = R._v144Cur || (R._v144Cur = []); cur.length = 0;
  const seen = R._v144Seen || (R._v144Seen = {}); seen._n = (seen._n || 0) + 1; const tag = seen._n;
  const _visThin = R._bulVisThin || 1; /* v163(44263): 생존 64발 초과 → 짝수 탄 시각 생략(과밀 탄환 커튼 절제) */
  for (let i = 0; i < R.bullets.length; i++) {
    const b = R.bullets[i]; if (!b || !b.alive) continue;
    if (_visThin === 2 && (i & 1)) continue;
    const v = rush144VisualOf(b); if (!v) continue;
    const batch = V.getWeaponBatch(v.key, 128, R.scene); if (!batch || !batch.push) continue;
    if (seen[v.key] !== tag) { seen[v.key] = tag; cur.push(v.key); if (batch.begin) batch.begin(t); }
    const sk = b.sk || 1;
    const by = b.y != null ? b.y : 1.02;
    if (v.mode === 'model') {
      const meta = (V.WEAPON_META && (V.WEAPON_META[v.key] || null)) || {};
      const spin = meta.spinZ != null ? meta.spinZ : 22;
      e4.set(Math.sin(t * 3.1 + i * 0.7) * 0.22, Math.sin(t * 2.3 + i * 1.3) * 0.18, t * spin + i * 1.9);
      q4.setFromEuler(e4);
      const sc = sk * (meta.scale || 1) * (v.key === 'flame' ? 1.12 : 1);
      p4.set(b.x, by, b.z); s4.set(sc, sc, sc);
      m4.compose(p4, q4, s4);
      batch.push(m4);
      if ((meta.arc || v.key === 'axe' || v.key === 'flame') && Math.random() < 0.1) { if ((R._sparkFxN || 0) < RUSH_FX_SPARK_BUDGET) { R._sparkFxN = (R._sparkFxN || 0) + 1; try { V.createSparkBurst({ x: b.x, y: by, z: b.z, scene: R.scene }, meta.color != null ? meta.color : 0xff9a3c, 1); } catch (e) {} } }
    } else if (v.mode === 'lightning') {
      const len = Math.max(2.0, 3.0 * (0.72 + 0.28 * sk));
      e4.set(0, 0, (i * 1.7) % TAU + 0.35); q4.setFromEuler(e4);
      p4.set(b.x, by, b.z); s4.set(sk, sk, len);
      m4.compose(p4, q4, s4);
      batch.push(m4);
      if (R.fx && Math.random() < 0.14) { if ((R._sparkFxN || 0) < RUSH_FX_SPARK_BUDGET) { R._sparkFxN = (R._sparkFxN || 0) + 1; try { V.createSparkBurst({ x: b.x, y: by, z: b.z, scene: R.scene }, b.col != null ? b.col : 0xffe84a, 2); } catch (e) {} } }
    } else if (v.mode === 'beam') {
      const rad = 0.17 * (0.8 + 0.25 * sk), len = 5.2 * sk;
      q4.identity(); p4.set(b.x, by, b.z); s4.set(rad, rad, len);
      m4.compose(p4, q4, s4);
      batch.push(m4);
    }
  }
  /* 이번 프레임에 안 쓰인 배치 → 0 으로 내림 */
  for (let i = 0; i < prev.length; i++) {
    const k = prev[i]; if (seen[k] === tag) continue;
    const bb = V.getWeaponBatch(k); if (bb && bb.begin) { bb.begin(t); if (bb.commit) bb.commit(t); }
  }
  for (let i = 0; i < cur.length; i++) { const bb = V.getWeaponBatch(cur[i]); if (bb && bb.commit) bb.commit(t); }
  R._v144Prev = cur; R._v144Cur = prev;
}

/* ================================================================ v143 — 3D 무기 진화·화력 지수·진화 연출·긴장감 게임 요소 */
function rushWeaponTier(wid){ const w = RUSH_WEAPONS[wid]; return w ? w.tier : 1; }
function rushPlanTargetTier(stage){ stage = Math.max(1, stage | 0); return stage >= 10 ? 4 : stage >= 5 ? 3 : stage >= 2 ? 2 : 1; }
function rushEvolveNextKey(R){
  const cur = (R && R.weapon) || 'dagger';
  if (RUSH_EVO_NEXT[cur]) return RUSH_EVO_NEXT[cur];
  if (((R && R.wTier) || 1) < 3) return 'flame';
  if (((R && R.wTier) || 1) < 4) return ((R && R.rng) || Math.random)() < 0.5 ? 'thunder' : 'laserbeam';
  return null;
}
/* 화력 지수 H — 분대 수 × 무기 피해계수 × 연사계수 (초반 ×1 기준 상대 배율 — '화력 ×N' 배지)
   v173(#71518): S.2+ 는 성장 지수를 완만한 지수로 재정의 — 44634 「S.2 43% · 분대 ×7 · Lv.2 쌍검 · 화력 ×23.7」 폭주 억제
     H(S.2+) = 분대(줄기)^0.50 × 무기 실화력^1.75 × (1 + 0.02×(lv-1)) × 추가인원 배율 × 각성 배율 · S.2 시작(1명·낡은 단검·Lv.1) = ×1.00
     · 무기 실화력 = dagger(0.5피해÷0.58) 대비 (피해×관통/광역/연쇄 보정 ÷ cdMul) 실측 비 → 쌍검 1.84× · 화염 5.31× · 번개 5.17× · 레이저 2.47×
     · S.1 은 기존 공식 그대로(v160 밸런스 테스트 계약 보존: 분대 35·Lv.18·쌍검 H ×60~160) */
function rushFirepowerH(R){
  try {
    const vis = (R && R.weapon) ? (RUSH_WEAPONS[R.weapon] || RUSH_BVIS._default) : RUSH_BVIS._default;
    const _sp = rushVolleySpec(R, vis, true);
    const eff = (vis.pierce ? 1 + Math.min(2, vis.pierce) * 0.14 : 1) + (vis.splash ? 0.4 : 0) + (vis.chain ? 0.35 : 0);
    if (rushV173Stage(R && R.stage)) {
      const wRel = Math.max(0.5, ((vis.dmg || 1) * eff) / Math.max(0.05, vis.cdMul || 0.6)) / (0.5 / 0.58); /* 낡은 단검 Lv.1 실화력 = 1.00 */
      const lvF = 1 + Math.max(0, (((R && R.lv) || 1) - 1)) * RUSH_V173_H_LV_K;
      const awF = 1 + Math.max(0, (R && R.wLv) || 0) * 0.10;
      const h2 = Math.pow(_sp.streams, RUSH_V173_H_STREAM_EXP) * Math.min(RUSH_V173_H_WEAP_CAP, Math.pow(wRel, RUSH_V173_H_WEAP_EXP)) * lvF * awF * _sp.extraDmg;
      return Math.max(0.1, h2);
    }
    const h = _sp.streams * (vis.dmg || 1) * _sp.extraDmg * eff / Math.max(0.02, _sp.fireCd);
    return Math.max(0.1, h / 2.5); /* 기준 = 1스테이지 Lv.1 낡은 단검 1명 (0.5피해 ÷ 0.2s) → ×1.0 */
  } catch (e) { return 1; }
}
/* ---- v143 HUD 오버레이 (#rush143Hud — 전부 aria-hidden 장식 레이어 · 포인터 0) ---- */
function rush143HudEnsure(){
  try {
    const play = document.getElementById('arcadePlay'); if (!play) return null;
    let hud = document.getElementById('rush143Hud');
    if (!hud) {
      hud = document.createElement('div'); hud.id = 'rush143Hud'; hud.setAttribute('aria-hidden', 'true');
      hud.innerHTML =
        '<div class="r143-chip" id="rushWpnChip" aria-hidden="true" data-tier="1">' +
          '<span class="r143-ico" aria-hidden="true"><img id="rushWpnIcon" alt="" draggable="false" src="assets/icons/weapons3d/128/rogue_w0.png?v=185"></span>' +
          '<span class="r143-txt" aria-hidden="true"><b id="rushWpnLv" aria-hidden="true">Lv.1 낡은 단검</b><span class="r143-sub" aria-hidden="true"><i id="rushWpnFire" aria-hidden="true">화력 ×1.0</i><span class="r143-stars" id="rushWpnStars" aria-hidden="true"><i aria-hidden="true"></i><i aria-hidden="true"></i><i aria-hidden="true"></i><i aria-hidden="true"></i></span></span></span>' +
        '</div>' +
        '<div class="r143-evo" id="rushEvoBanner" aria-hidden="true" data-tier="1"><small aria-hidden="true">무기 진화!</small><b aria-hidden="true">Lv.2 쌍검</b></div>' +
        '<div class="r143-badge" id="rushSideBadge" aria-hidden="true"></div>' +
        '<div class="r143-wave" id="rushWaveBadge" aria-hidden="true"></div>' +
        '<div class="r143-bonus" id="rushBonusGauge" aria-hidden="true"><span aria-hidden="true">보너스 벽 ×5</span><i aria-hidden="true"><b aria-hidden="true"></b></i></div>' +
        '<div class="r143-vig" id="rushCrisisVig" aria-hidden="true"></div>';
      play.appendChild(hud);
      hud._el = {
        chip: hud.querySelector('#rushWpnChip'), lv: hud.querySelector('#rushWpnLv'), fire: hud.querySelector('#rushWpnFire'), icon: hud.querySelector('#rushWpnIcon'), stars: hud.querySelector('#rushWpnStars'),
        evo: hud.querySelector('#rushEvoBanner'), badge: hud.querySelector('#rushSideBadge'), wave: hud.querySelector('#rushWaveBadge'),
        bonus: hud.querySelector('#rushBonusGauge'), bonusTxt: hud.querySelector('#rushBonusGauge span'), bonusBar: hud.querySelector('#rushBonusGauge b'), vig: hud.querySelector('#rushCrisisVig')
      };
      hud._sync = {};
      hud._badgeT = null;
    }
    return hud;
  } catch (e) { return null; }
}
function rush143HudSync(R, force){
  try {
    if (!R || !R.cfg) return;
    const hud = rush143HudEnsure(); if (!hud) return; const E = hud._el; const S = hud._sync;
    const on = (AR.active === 'rush');
    if (on !== !!S.on) { S.on = on; hud.classList.toggle('on', on); }
    if (!on) return;
    const wp = R.weapon ? (RUSH_WEAPONS[R.weapon] || null) : RUSH_WEAPONS.dagger;
    const tier = Math.max(1, Math.min(4, R.wTier || 1));
    const aw = (R.wLv || 0) > 0 ? ' ×' + (1 + R.wLv * RUSH_AWAKEN_DMG).toFixed(2) : '';
    const lvTxt = 'Lv.' + tier + ' ' + (wp ? wp.ko : '낡은 단검') + aw;
    if (force || S.lv !== lvTxt) { S.lv = lvTxt; if (E.lv) E.lv.textContent = lvTxt; }
    const iconSrc = (wp && wp.art ? wp.art : 'assets/icons/weapons3d/128/rogue_w0.png') + '?v=185';
    if (force || S.icon !== iconSrc) { S.icon = iconSrc; if (E.icon) E.icon.setAttribute('src', iconSrc); }
    const hTxt = '화력 ×' + rushFirepowerH(R).toFixed(1);
    if (force || S.h !== hTxt) { S.h = hTxt; if (E.fire) E.fire.textContent = hTxt; }
    if (force || S.tier !== tier) {
      S.tier = tier;
      if (E.chip) E.chip.setAttribute('data-tier', String(tier));
      if (E.stars) for (let i = 0; i < 4; i++) { const c = E.stars.children[i]; if (c) c.className = (i < tier) ? 'on' : ''; }
    }
    /* 위기 비네트(분대 20% 이하) — 0.6Hz 펄스 · 최후의 1인 강조 */
    const vigOn = (R.crisisK || 0) > 0 && !R.over;
    const vig = vigOn ? (0.34 + 0.26 * Math.sin((R.t || 0) * TAU * 0.6)) : 0;
    const vigR = Math.round(vig * 20) / 20;
    if (S.vig !== vigR) { S.vig = vigR; if (E.vig) E.vig.style.opacity = String(vigR); }
    /* WAVE 카운터 */
    let wvTxt = '';
    if (R.wave) { let cur = 1; for (let i = 0; i < R.wave.rows.length; i++) if (R.wave.rows[i].resolved) cur++; cur = Math.min(R.wave.total, cur); wvTxt = 'WAVE ' + cur + ' / ' + R.wave.total; }
    if (S.wave !== wvTxt) { S.wave = wvTxt; if (E.wave) { E.wave.textContent = wvTxt; E.wave.classList.toggle('on', !!wvTxt); } }
    /* 보너스 벽 가로 게이지 */
    const B = R.bonus;
    const bOn = !!(B && B.active && !B.resolved);
    if (S.bonusOn !== bOn) { S.bonusOn = bOn; if (E.bonus) E.bonus.classList.toggle('on', bOn); }
    if (bOn) {
      const bTxt = '보너스 벽 ×' + B.multMax + '  ' + Math.max(0, B.t).toFixed(1) + 's';
      if (S.bonusTxt !== bTxt) { S.bonusTxt = bTxt; if (E.bonusTxt) E.bonusTxt.textContent = bTxt; }
      const bw = Math.round(clamp(B.t / Math.max(0.01, B.maxT), 0, 1) * 100);
      if (S.bonusW !== bw) { S.bonusW = bw; if (E.bonusBar) E.bonusBar.style.width = bw + '%'; }
    }
  } catch (e) {}
}
function rush143Badge(R, key, text){
  try {
    const hud = rush143HudEnsure(); if (!hud || !hud._el.badge) return;
    const b = hud._el.badge; b.textContent = String(text); b.className = 'on ' + (key || 'risk');
    clearTimeout(hud._badgeT); hud._badgeT = setTimeout(function(){ try { b.className = ''; } catch (e) {} }, 900);
  } catch (e) {}
}
function rushEvolveBannerShow(R, tier, name, sub){
  try {
    const hud = rush143HudEnsure(); if (!hud || !hud._el.evo) return;
    const b = hud._el.evo;
    b.setAttribute('data-tier', String(tier || 1));
    const t = b.querySelector('b'), s = b.querySelector('small'); if (s) s.textContent = sub || '무기 진화!'; if (t) t.textContent = name || '';
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    if (hud._el.chip) { hud._el.chip.classList.remove('punch'); void hud._el.chip.offsetWidth; hud._el.chip.classList.add('punch'); }
    clearTimeout(b._hideT); b._hideT = setTimeout(function(){ try { b.classList.remove('on'); } catch (e) {} }, 620);
  } catch (e) {}
}
function rushEvoBeamFx(R, col){
  try {
    if (R.evoBeam) { try { R.scene.remove(R.evoBeam); R.evoBeam.traverse(function(o){ if (o.geometry) try{o.geometry.dispose();}catch(e){} if (o.material) try{o.material.dispose();}catch(e){} }); } catch (e) {} R.evoBeam = null; }
    const g = new THREE.Group(); g.position.set(R.squadX || 0, 0, 0.5);
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.95, 8, 14, 1, true), mat); pillar.position.y = 4.0; g.add(pillar);
    /* 나선 리본 2겹(링 금지) — 원호 절반짜리 띠를 기울여 감은 모양 */
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.055, 6, 26, Math.PI * 1.35), mat.clone()); r1.rotation.set(Math.PI / 2, 0, 0); r1.position.y = 0.3; g.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.045, 6, 24, Math.PI * 1.25), mat.clone()); r2.rotation.set(Math.PI / 2, 0.5, 0); r2.position.y = 1.5; g.add(r2);
    R.scene.add(g); R.evoBeam = g; R.evoBeamT = RUSH_EVO_ANIM; R.evoBeamCol = col;
  } catch (e) {}
}
function rushEvolveRush(R, hit){
  if (!R || R.over) return;
  const target = hit && hit.wid ? hit.wid : null;
  if (target && RUSH_WEAPONS[target]) {
    R.weapon = target; R.wTier = RUSH_WEAPONS[target].tier; R.wLv = 0; R.weaponName = RUSH_WEAPONS[target].ko;
    R.lv = Math.min(30, (R.lv || 1) + 1);
    R.evoFxT = RUSH_EVO_ANIM; R.evoTier = R.wTier; R.evoName = R.weaponName; R.evoSlowT = 0.28; R.evoZoomT = 0.25; R.evoN = (R.evoN || 0) + 1;
    rushApplyWeaponLook();
    const wp = RUSH_WEAPONS[target], col = wp.tierCol ? parseInt(wp.tierCol.slice(1), 16) : wp.col;
    rushEvolveBannerShow(R, wp.tier, 'Lv.' + wp.tier + ' ' + wp.ko, R.wTier >= 4 ? '무기 각성!' : '무기 진화!');
    arcadeFloat('진화! Lv.' + wp.tier + ' ' + wp.ko, wp.tierCol || '#ffe066', true);
    try { rushSak3D(R, 'slash_spin', { x: R.squadX, y: 1.5, z: 0.4, color: wp.col, size: 5.2 }); } catch (e) {} /* v165: Sakuga 2D 플립북 → 3D 리본·파편 */
    try { rushSak3D(R, 'charge_aura', { x: R.squadX, y: 1.1, z: 0.5, color: wp.col, size: 3.8 }); } catch (e) {}
    rushEvoBeamFx(R, wp.col);
    if (R.fx) {
      rush144Shock(R, R.squadX, 0.3, { color: wp.col, r0: 0.4, r1: 5.2, life: 0.5, opacity: 0.95 });
      rush144Shock(R, R.squadX, 0.25, { color: 0xffffff, r0: 0.2, r1: 2.6, life: 0.34, opacity: 0.9 });
      R.fx.burst(R.squadX, 1.4, 0.3, { color: wp.col, count: 36, speed: 5.2, up: 3.2, size: 0.42, life: 0.8, tex: 'star_01' });
      R.fx.burst(R.squadX, 0.9, 0.3, { color: 0xffffff, count: 14, speed: 3.2, up: 2.6, size: 0.3, life: 0.55, tex: 'spark_01' });
    }
    R.gateFlash = 0.6; R.gateFlashCol = wp.tierCol || '#ffe066'; R.hitstop = Math.max(R.hitstop || 0, 0.06);
    R.gateGuardT = Math.max(R.gateGuardT || 0, 1.0); R.squadPulseT = RUSH_SQUAD_PULSE_DUR * 1.2; try { rushHudSquadPop(true); } catch (e) {} if (R.fireCd > 0.02) R.fireCd = 0.02;
    /* 첫 3발은 강화 크기 1.25× · v150: 진화 직후 첫 1발은 강조 펄스(더 굵게 + 총구 충격파 1회) */
    R.evoBoostShots = 3; R.evoPulseShot = 1;
    try { const _s = Sfx(); if (_s.weaponEvolve) _s.weaponEvolve(wp.tier); else { if (_s.gateGood) _s.gateGood(); setTimeout(function(){ try { if (_s.jingleJackpot) _s.jingleJackpot(); else if (_s.victory) _s.victory(); } catch (e) {} }, 120); } } catch (e) {}
    try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('evo', { src: 'rush.evolve' }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([24, 30, 40]); } catch (e) {}
    try { rushAddOd(R, 20); } catch (e) {}
    try { rush143HudSync(R, true); } catch (e) {}
  } else {
    /* Lv4 이후 — 각성 강화 (같은 무기 피해 +25% · 최대 3회) */
    if ((R.wLv || 0) < RUSH_AWAKEN_MAX) R.wLv = (R.wLv || 0) + 1;
    R.lv = Math.min(30, (R.lv || 1) + 1); R.wTier = Math.max(4, R.wTier || 4);
    const wp = RUSH_WEAPONS[R.weapon] || RUSH_WEAPONS.thunder;
    R.evoFxT = RUSH_EVO_ANIM * 0.8; R.evoTier = 4; R.evoName = wp.ko + ' 각성'; R.evoZoomT = 0.22; R.evoN = (R.evoN || 0) + 1; R.evoBoostShots = 3; R.evoPulseShot = 1;
    rushApplyWeaponLook();
    rushEvolveBannerShow(R, 4, '각성 ×' + R.wLv, '무기 각성 강화!');
    arcadeFloat('각성 강화! ' + wp.ko + ' ×' + R.wLv, wp.tierCol || '#ffe066', true);
    rushEvoBeamFx(R, wp.col);
    if (R.fx) { rush144Shock(R, R.squadX, 0.3, { color: wp.col, r0: 0.4, r1: 4.4, life: 0.45, opacity: 0.95 }); R.fx.burst(R.squadX, 1.4, 0.3, { color: wp.col, count: 26, speed: 4.4, up: 3.0, size: 0.38, life: 0.7, tex: 'star_01' }); }
    R.gateFlash = 0.5; R.gateFlashCol = wp.tierCol || '#ffe066'; R.gateGuardT = Math.max(R.gateGuardT || 0, 0.8); R.squadPulseT = RUSH_SQUAD_PULSE_DUR; if (R.fireCd > 0.02) R.fireCd = 0.02;
    try { const _s = Sfx(); if (_s.weaponEvolve) _s.weaponEvolve(4); else if (_s.gateGood) _s.gateGood(); } catch (e) {}
    try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('evo', { src: 'rush.awaken', shake: 3.4, flashOp: 0.10 }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([20, 24, 30]); } catch (e) {}
    try { rush143HudSync(R, true); } catch (e) {}
  }
}
/* ---- v143: 번개 포격 — 매 4발마다 낙뢰 기둥(전방 광역) ---- */
function rushThunderPillar(R, vis){
  try {
    const px = clamp((R.squadX || 0) + rnd(-1.2, 1.2), -4.0, 4.0), pz = -11 - rnd(0, 2.5), rad = 3.0;
    const dmg = Math.max(1, Math.round((vis.dmg || 2.6) * 1.8 * 10) / 10);
    R.thunderPillars = (R.thunderPillars || 0) + 1;
    for (const e of R.enemies) { if (!e.alive) continue; if (Math.hypot(e.x - px, e.z - pz) <= rad) { e.hp -= dmg; e.hitT = 0.12; if (e.ep) { e.ep.flashT = 0.1; for (const mm of e.ep.mats) if (mm.emissive) { mm.emissive.setHex(0xffe84a); mm.emissiveIntensity = 1.6; } } if (e.hp <= 0) rushKillEnemy(e, 0, 0xffe84a); } }
    if (R.boss && R.boss.alive && Math.hypot(R.boss.x - px, R.boss.z - pz) <= rad + 2.0) rushHitBoss({ dmg: Math.round(dmg * 1.5), col: 0xffe84a, x: px, z: R.boss.z });
    if (R.bonus && R.bonus.active && Math.abs(R.bonus.z - pz) <= 4.5) { rushHitBonusWall(R, { dmg: dmg * 1.3, x: px }); }
    if (R.fx) {
      R.fx.burst(px, 1.6, pz, { color: 0xffe84a, count: 26, speed: 4.8, up: 5.2, size: 0.42, life: 0.5, tex: 'star_01' });
      R.fx.burst(px, 0.6, pz, { color: 0xffffff, count: 12, speed: 3.2, up: 2.6, size: 0.3, life: 0.34, tex: 'spark_01' });
      rush144Shock(R, px, pz, { color: 0xffe84a, r0: 0.3, r1: rad + 0.6, life: 0.3, opacity: 0.95 });
    }
    /* v144 — 24fps 프랙탈 낙뢰 2줄기 + 3D 사면체 파편 (평면 링 대신) */
    try {
      const VV = D.V144VFX;
      if (VV && R.scene) {
        if (VV.strike) {
          VV.strike(R.scene, { x: px, y: 7.6, z: pz }, { x: px, y: 0.15, z: pz }, { color: 0xffe84a, width: 0.42, amp: 0.26, life: 0.36, seed: (R.thunderPillars || 1) * 53 + 7 });
          VV.strike(R.scene, { x: px + 0.9, y: 7.0, z: pz - 0.5 }, { x: px + 0.9, y: 0.15, z: pz - 0.5 }, { color: 0xfff3a0, width: 0.28, amp: 0.3, life: 0.3, seed: (R.thunderPillars || 1) * 71 + 3 });
        }
        if (VV.createSparkBurst) { VV.createSparkBurst({ x: px, y: 0.5, z: pz, scene: R.scene }, 0xffe84a, 14); VV.createSparkBurst({ x: px, y: 1.4, z: pz, scene: R.scene }, 0xfff6c8, 8); }
      }
    } catch (e) {}
    try { const _s = Sfx(); if (_s.thunder) _s.thunder(); else if (_s.thud) _s.thud(); else if (_s.boom) _s.boom(); } catch (e) {}
    if (R.shake != null) R.shake = Math.min(0.04, Math.max(R.shake || 0, 0.02));
  } catch (e) {}
}
/* ---- v143: 좌우로 움직이는 톱날 (신규 위험물 saw) ---- */
function rushMakeSaw(baseX, opt){
  const R = AR.rush; opt = opt || {};
  const g = new THREE.Group(); g.position.set(baseX, 0.72, opt.z != null ? opt.z : RUSH_SPAWN_Z);
  const discMat = new THREE.MeshStandardMaterial({ color: 0xd4dce8, metalness: 0.85, roughness: 0.24, emissive: 0x2a1408, emissiveIntensity: 0.4 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xfff0d0, metalness: 0.7, roughness: 0.3, emissive: 0xff6a1a, emissiveIntensity: 0.55 });
  const spin = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 16), discMat); disc.rotation.x = Math.PI / 2; spin.add(disc);
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 4), toothMat); tooth.position.set(Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0); tooth.rotation.z = a - Math.PI / 2; spin.add(tooth); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.2, 10), new THREE.MeshStandardMaterial({ color: 0xff5a2a, emissive: 0xff3a12, emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.4 })); hub.rotation.x = Math.PI / 2; spin.add(hub);
  g.add(spin);
  try { rush3dGlow(0xff7a3a, 0.16, 0.7, { x: 0, y: 0, z: -0.1, parent: g }); } catch (e) {} /* v165: 톱날 글로우 3D */
  R.scene.add(g);
  const h = { kind: 'saw', x: baseX, baseX: baseX, z: g.position.z, A: opt.A != null ? opt.A : 3.0, om: (TAU / Math.max(0.4, opt.period || 1.5)), phase: opt.phase || 0, spinK: opt.spinK || 1, ph: 0, alive: true, passed: false, hitT: 0, hitFlash: 0, group: g, spin: spin };
  R.hazards.push(h); return h;
}
function spawnSawRow(it){
  const R = AR.rush; if (!R) return [];
  const stage = R.stage || 1;
  const pairs = stage >= 11 ? 2 : 1;         /* 6~10 1쌍 · 11+ 2쌍 */
  const speedK = stage >= 21 ? 1.25 : 1;     /* 21+ 속도 ×1.25 */
  const z0 = (it && it.z0 != null) ? it.z0 : RUSH_SPAWN_Z;
  const list = [];
  for (let p = 0; p < pairs; p++) {
    const period = rnd(1.35, 1.65) / speedK;
    const baseX = pairs === 1 ? 0 : (p === 0 ? -1.9 : 1.9);
    const amp = pairs === 1 ? rnd(2.8, 3.7) : rnd(1.3, 1.7);
    list.push(rushMakeSaw(baseX, { A: amp, period: period, phase: 0, z: z0, spinK: speedK }));
    list.push(rushMakeSaw(baseX, { A: amp, period: period, phase: Math.PI, z: z0, spinK: -speedK }));
  }
  arcadeFloat('톱날 조심!', '#ffb24a', true);
  try { const _s = Sfx(); if (_s.sawWarn) _s.sawWarn(); } catch (e) {}
  return list;
}
function rushSawHit(R, h){
  if (!R || R.over) return false;
  if ((R.invulnT || 0) > 0 || (R.gateGuardT || 0) > 0) return false;
  const amount = Math.min(R.squadN, Math.max(1, 2));
  R.squadN = Math.max(0, R.squadN - amount); h.passed = true; h.hitFlash = 0.12;
  R.invulnT = RUSH_INVULN_T; R.redFlash = RUSH_RED_CAP; R.shake = RUSH_SHAKE_MAX; R.hitstop = Math.max(R.hitstop || 0, 0.04); R.overCause = '톱날!';
  R.sawHits = (R.sawHits || 0) + 1;
  arcadeFloat('톱날! −' + amount, '#ff8a8a', true); rushPop('톱날!', '−' + amount, 'boom', h.x, 1.5, 0.4);
  if (R.fx) { R.fx.burst(h.x, 0.9, 0.2, { color: 0xff8a2e, count: 12, speed: 3.6, up: 2.6, size: 0.3, life: 0.42, tex: 'spark_01' }); R.fx.burst(h.x, 0.8, 0.2, { color: 0xffe066, count: 6, speed: 2.6, up: 2.0, size: 0.24, life: 0.34, tex: 'star_01' }); }
  try { const _s = Sfx(); if (_s.sawHit) _s.sawHit(); else if (_s.hurt) _s.hurt(); } catch (e) {}
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([18, 20, 18]); } catch (e) {}
  return true;
}
/* ---- v143: 끝판 ×배수 보너스 벽 (5·15·25스테이지 보스 직전) ---- */
function spawnBonusWall(it){
  const R = AR.rush; if (!R) return null;
  if (R.bonus) { try { disposeBonusWall(R); } catch (e) {} }
  const stage = R.stage || 1;
  const multMax = stage >= 25 ? 5 : stage >= 15 ? 3 : 2;
  const dps = rushSquadDps(R);
  const hp = Math.max(20, Math.round(dps * 2.2));
  const g = new THREE.Group(); g.position.set(0, 0, -10.5);
  const nCol = 8, nRow = 4, gapX = 1.08, gapY = 0.54;
  const geo = new THREE.BoxGeometry(0.52, 0.52, 0.52);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xb87400, emissiveIntensity: 0.95, metalness: 0.7, roughness: 0.26, toneMapped: false });
  const blocks = new THREE.InstancedMesh(geo, mat, nCol * nRow); blocks.frustumCulled = false;
  const m4 = new THREE.Matrix4(); let bi = 0;
  for (let r = 0; r < nRow; r++) for (let c = 0; c < nCol; c++) { m4.makeTranslation((c - (nCol - 1) / 2) * gapX, 0.6 + r * gapY, 0); blocks.setMatrixAt(bi++, m4); }
  blocks.instanceMatrix.needsUpdate = true;
  g.add(blocks);
  try { rush3dGlow(0xffd23a, 0.14, 2.4, { y: 1.7, z: -0.35, parent: g }); } catch (e) {} /* v165: 보너스 벽 글로우 3D */
  R.scene.add(g);
  R.bonus = { active: true, resolved: false, group: g, blocks: blocks, hp: hp, maxHp: hp, t: 3.0, maxT: 3.0, z: -10.5, multMax: multMax, hitShake: 0, mult: 0, born: R.t };
  arcadeFloat('보너스 벽! 3초 안에 부숴 ×' + multMax, '#ffe066', true);
  try { rushPop('BONUS WALL!', '×' + multMax + ' 보너스 벽', 'crit'); } catch (e) {}
  try { rush143HudSync(R); } catch (e) {}
  try { const _s = Sfx(); if (_s.gateWarn) _s.gateWarn(); else if (_s.roar) _s.roar(); } catch (e) {}
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([20, 24, 20]); } catch (e) {}
  return R.bonus;
}
function rushHitBonusWall(R, b){
  const B = R && R.bonus; if (!B || !B.active || B.resolved) return;
  B.hp = Math.max(0, B.hp - (b.dmg || 1)); B.hitShake = 0.09;
  if (R.fx && ((R._bwFxN = (R._bwFxN || 0) + 1) % 2 === 0)) R.fx.burst(clamp(b.x || 0, -3.6, 3.6), 1.05 + Math.random() * 0.9, B.z + 0.35, { color: 0xffd23a, count: 4, speed: 3.0, up: 2.6, size: 0.24, life: 0.4, tex: 'circle_03', grav: 13 });
  if (((R._bwSndN = (R._bwSndN || 0) + 1) % 4) === 0) { try { const _s = Sfx(); if (_s.coinHit) _s.coinHit(); else if (_s.hit) _s.hit(false); } catch (e) {} }
  if (B.hp <= 0) rushBreakBonusWall(R);
}
function rushBreakBonusWall(R){
  const B = R && R.bonus; if (!B || !B.active || B.resolved) return null;
  B.resolved = true; B.active = false;
  const t = Math.max(0, B.t);
  const mult = Math.min(B.multMax, t >= 2.0 ? 5 : t >= 1.0 ? 3 : 2); /* 남은 시간 비례: 2.0s 내 ×5 · 1.0s 내 ×3 · 그 외 ×2 */
  B.mult = mult; R.bonusMult = Math.max(1, mult);
  R.bonusCoins = Math.round((28 + (R.stage || 1) * 7) * (mult - 1));
  R.score += 150 * mult;
  try { if (B.group) { R.scene && R.scene.remove(B.group); rush3dDisposeTree(B.group); } } catch (e) {}
  B.group = null;
  R.hitstop = Math.max(R.hitstop || 0, 0.08); R.gateFlash = Math.max(R.gateFlash || 0, 0.7); R.gateFlashCol = '#ffd23a';
  arcadeFloat('BREAK! ×' + mult + '  보너스 코인 +' + R.bonusCoins, '#ffe066', true);
  try { rushPop('BREAK! ×' + mult, '보너스 코인 +' + R.bonusCoins, 'crit'); } catch (e) {}
  if (R.fx) { rush144Shock(R, 0, B.z, { color: 0xffd23a, r0: 0.6, r1: 8.5, life: 0.6, opacity: 1 }); rush144Shock(R, 0, B.z, { color: 0xfff3a8, r0: 0.4, r1: 4.8, life: 0.42, opacity: 0.95 }); for (let k = 0; k < 5; k++) R.fx.burst(rnd(-3, 3), 1.1 + Math.random() * 1.0, B.z + 0.4, { color: k % 2 ? 0xffd23a : 0xfff3a8, count: 24, speed: 4.6, up: 4.8, size: 0.36, life: 1.0, tex: 'circle_03', grav: 14 }); }
  try { const _s = Sfx(); if (_s.coinBurst) _s.coinBurst(); else { _s.gemChime && _s.gemChime(9); _s.jingleJackpot && _s.jingleJackpot(); } } catch (e) {}
  try { if (D.V96 && D.V96.confetti) D.V96.confetti(document.getElementById('arcadePlay') || document.body, 26, ['#FFD23A', '#FFF3A8', '#FFFFFF']); } catch (e) {}
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([30, 24, 60]); } catch (e) {}
  return { mult: mult, coins: R.bonusCoins };
}
function disposeBonusWall(R){
  const B = R && R.bonus; if (!B) return;
  try { if (B.group) { R.scene && R.scene.remove(B.group); rush3dDisposeTree(B.group); } } catch (e) {}
  B.group = null; B.active = false; B.resolved = true;
  if (R.bonus === B) R.bonus = null;
}
/* ---- v143: 밀고 내려오는 압박 장벽 (presswall) — 10+ · 3스테이지마다 1회 ---- */
function spawnPresswall(it){
  const R = AR.rush; if (!R) return null;
  if (R.press) return R.press;
  const g = new THREE.Group(); g.position.set(0, 0, -9.5);
  const iron = new THREE.MeshStandardMaterial({ color: 0x3c4658, metalness: 0.75, roughness: 0.36, emissive: 0x1a0a06, emissiveIntensity: 0.5, toneMapped: false });
  const ironD = new THREE.MeshStandardMaterial({ color: 0xc4cedc, metalness: 0.8, roughness: 0.32 });
  const warnMat = new THREE.MeshBasicMaterial({ color: 0xff4a2a, toneMapped: false });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.0, 0.5), iron); wall.position.y = 2.5; g.add(wall);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.42, 0.72), ironD); trim.position.y = 0.5; g.add(trim);
  const warnStrip = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.22, 0.56), warnMat); warnStrip.position.y = 4.72; g.add(warnStrip);
  for (let k = 0; k < 5; k++) { const wl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 1.1), warnMat); wl.position.set((k - 2) * 1.9, 2.4, 1.7); g.add(wl); }
  for (let k = 0; k < 12; k++) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.62, 4), ironD); tooth.position.set(-4.4 + k * 0.8, 0.1, 0.32); tooth.rotation.x = Math.PI; g.add(tooth); }
  try { rush3dGlow(0xff3a2a, 0.16, 1, { y: 1.2, z: 0.5, parent: g, scale3: [3.6, 1.35, 1.5] }); } catch (e) {} /* v165: 압박 장벽 글로우 3D */
  R.scene.add(g);
  R.press = { active: true, group: g, z: -9.5, warnT: 1.2, activeT: 0, gateMark: R.gatePassN || 0, speed: 3.2 };
  R.pressCount = (R.pressCount || 0) + 1;
  arcadeFloat('압착 벽! 앞으로 달려!', '#ff8a5a', true);
  try { rushPop('PRESS WALL!', '게이트를 뚫고 앞으로!', 'crit'); } catch (e) {}
  try { const _s = Sfx(); if (_s.gateWarn) _s.gateWarn(); else if (_s.thud) _s.thud(); } catch (e) {}
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([26, 30, 26]); } catch (e) {}
  return R.press;
}
function rushBreakPresswall(R, byGate){
  const P = R && R.press; if (!P || !P.active) return null;
  P.active = false;
  try { if (P.group) { R.scene && R.scene.remove(P.group); P.group.traverse(function(o){ if (o.geometry) try{o.geometry.dispose();}catch(e){} if (o.material) try{o.material.dispose();}catch(e){} }); } } catch (e) {}
  P.group = null; R.press = null;
  if (byGate) {
    const gr = rushGateApplySquadStaged(R.squadN, 'add', 2, 0, false, R.stage); R.squadN = gr.after; R.bestSquad = Math.max(R.bestSquad || 0, R.squadN);
    R.score += 80; R.pressBreaks = (R.pressBreaks || 0) + 1; R.squadPulseT = RUSH_SQUAD_PULSE_DUR * 0.7; R.rushRateT = RUSH_RATE_PULSE_DUR * 0.6; if (R.fireCd > 0.02) R.fireCd = 0.02;
    arcadeFloat('압착 벽 격파! +2 분대', '#ffe066', true);
    try { rushPop('돌파! +2', '압착 벽 격파', 'crit', R.squadX, 2.0, 0.35); } catch (e) {}
    if (R.fx) { R.fx.burst(0, 1.6, -1.2, { color: 0x9fb4cc, count: 12, speed: 4.2, up: 4.0, size: 0.42, life: 0.7, tex: 'circle_03', grav: 13 }); rush144Shock(R, R.squadX, 0.3, { color: 0xffe066, r0: 0.5, r1: 4.4, life: 0.45, opacity: 0.95 }); }
    try { const _s = Sfx(); if (_s.barrierBreak) _s.barrierBreak(); else if (_s.boom) _s.boom(); } catch (e) {}
    try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([24, 22, 40]); } catch (e) {}
    try { rushHudSquadPop(false); } catch (e) {}
    try { rush143Badge(R, 'risk', 'PRESS BREAK! +2'); } catch (e) {}
  }
  return true;
}
/* ---- v143: 밀고 내려오는 웨이브 적 (wave) — 8+ · 15+ 2회 ---- */
function spawnWaveEvent(it){
  const R = AR.rush; if (!R) return null;
  const stage = R.stage || 1;
  const rowsN = stage >= 22 ? 5 : stage >= 15 ? 4 : 3;
  const waveId = (R.waveN = (R.waveN || 0) + 1);
  const wave = { id: waveId, total: rowsN, rows: [] };
  for (let r = 0; r < rowsN; r++) {
    /* 줄마다 좌우 1~2칸이 비어 있는 '틈 찾기' 배치 — 6칸 중 4~5칸만 채운다 */
    const cols = 6, open = 1 + (r % 2), openIdx = {};
    for (let o = 0; o < open; o++) openIdx[(r * 2 + o * 3 + 1) % cols] = 1;
    let live = 0;
    for (let c = 0; c < cols; c++) {
      if (openIdx[c]) continue;
      const x = -4.0 + c * 1.6;
      const e = rushSpawnEnemy(((c + r) % 4 === 0) ? 'scout' : 'grunt', RUSH_SPAWN_Z + 8 - r * 3.4, x);
      if (e) { e.waveId = waveId; e.waveRow = r; e.maxHp = Math.max(1, Math.round(e.maxHp * 0.55)); e.hp = e.maxHp; live++; } /* v160: 웨이브는 2.5초 제한 — 기준 HP 55%로 보정 */
    }
    wave.rows.push({ r: r, live: live, startT: null, resolved: false });
  }
  R.wave = { id: waveId, total: rowsN, rows: wave.rows };
  R.waveCount = (R.waveCount || 0) + 1;
  arcadeFloat('WAVE ' + waveId + '! ' + rowsN + '줄 웨이브', '#ffb24a', true);
  try { rushPop('WAVE!', rowsN + '줄 웨이브', 'crit'); } catch (e) {}
  try { const _s = Sfx(); if (_s.waveHorn) _s.waveHorn(); else if (_s.roar) _s.roar(); } catch (e) {}
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([22, 26, 22]); } catch (e) {}
  return R.wave;
}
function rushWaveTick(R, dt){
  const Wv = R && R.wave; if (!Wv) return;
  let anyOpen = false;
  for (let ri = 0; ri < Wv.rows.length; ri++) {
    const row = Wv.rows[ri]; if (row.resolved) continue;
    let live = 0, started = row.startT != null;
    for (const e of R.enemies) {
      if (!e.alive || e.waveId !== Wv.id || e.waveRow !== row.r) continue;
      live++;
      if (!started && e.z > -13) { started = true; row.startT = R.t; }
    }
    row.live = live;
    if (live <= 0) {
      row.resolved = true; R.score += 40; R.waveCleared = (R.waveCleared || 0) + 1;
      const gr = rushGateApplySquadStaged(R.squadN, 'add', 2, 0, false, R.stage); R.squadN = gr.after; R.bestSquad = Math.max(R.bestSquad || 0, R.squadN);
      arcadeFloat('웨이브 클리어! +2 분대', '#8cff9a', true);
      try { rushPop('웨이브 클리어!', '+2 분대', 'levelup', R.squadX, 2.05, 0.35); } catch (e) {}
      try { Sfx().gemChime && Sfx().gemChime(5); } catch (e) {}
      if (R.fx) rush144Shock(R, R.squadX, 0.3, { color: 0x8cff9a, r0: 0.4, r1: 3.6, life: 0.4, opacity: 0.95 });
      continue;
    }
    if (started && R.t - row.startT > 2.5) {
      row.resolved = true;
      const pen = Math.max(1, live);
      R.squadN = Math.max(0, R.squadN - pen); R.waveFailed = (R.waveFailed || 0) + 1;
      arcadeFloat('웨이브 돌파 실패 −' + pen, '#ff8a8a', true);
      R.redFlash = Math.max(R.redFlash || 0, RUSH_RED_CAP); R.overCause = '웨이브 돌파 실패';
      for (const e of R.enemies) { if (e.alive && e.waveId === Wv.id && e.waveRow === row.r) { e.alive = false; if (e.ep) { e.ep.dying = true; e.ep.dieT = 0.3; } } }
      try { Sfx().gateBad && Sfx().gateBad(); } catch (e) {}
      if (R.squadN <= 0) { finishRush(false); return; }
      continue;
    }
    anyOpen = true;
  }
  if (!anyOpen) R.wave = null;
}
function spawnRushEvent(it){
  const R = AR.rush; if (!R) return;
  if (it.kind === 'presswall') spawnPresswall(it);
  else if (it.kind === 'wave') spawnWaveEvent(it);
  else if (it.kind === 'bonuswall') spawnBonusWall(it);
}

/* v160(44202): LAST WAR 장벽 해방 ATK +150% · 영구 공격력 강화(atkK·atkMult)를 실제 화력에 반영 — 적·통·보스 HP가 실전 DPS를 따라간다 */
function rushLiveAtkBoost(){
  try {
    const LW = (typeof window !== 'undefined' && window.LastWar) || (D && D.LASTWAR) || null;
    const s = LW && LW.snapshot ? LW.snapshot() : null;
    if (!s || s.on === false) return 1;
    const a = (+s.atkK || 1) * (+s.atkMult || 1);
    return Math.max(1, Math.min(24, a));
  } catch (e) { return 1; }
}
/* v51(기준표 §7-C): 예상 분대 DPS — 보스 HP = 이 DPS × 12~18초 자동 산출 */
function rushSquadDps(R){
  try {
    const vis = R.weapon ? (RUSH_WEAPONS[R.weapon] || RUSH_BVIS._default) : RUSH_BVIS._default;
    const nSq = Math.max(1, Math.min(R.squadN, RUSH_SQUAD_CAP)); /* v120(#59502): 화력 상한을 3D 풀 길이(48)에 묶지 않는다 — ×배율이 실제 화력까지 그대로 늘어남 */
    /* v100(#55748): 인원 ↔ 줄기 1:1 (최대 7줄) · 8명 이상 추가 인원은 줄기당 데미지·연사 배율 */
    /* v127: 발사 스펙을 rushVolleySpec 하나로 통일 — 보스 HP 추정은 연사 펄스 없는 안정 상태 기준 */
    const _sp = rushVolleySpec(R, vis, true);
    const streams = _sp.streams, extra = _sp.extra, fireCd = _sp.fireCd;
    const per = vis.pellets || 1;
    const dmgK = (1 + ((R.lv || 1) - 1) * 0.05) * (1 + (R.wLv || 0) * 0.12) * _sp.extraDmg; /* v160: 소프트캡 반영 extraDmg 사용 */
    let dps = streams * per * (vis.dmg || 1) * dmgK / Math.max(0.02, fireCd);
    /* v143 — 진화 티어별 실효 DPS 보정 (화상·광역·연쇄·관통) */
    if (R.weapon === 'dagger') dps *= 0.9;
    else if (R.weapon === 'twin') dps *= 1.12;
    else if (R.weapon === 'flame') dps *= 1.32;
    else if (R.weapon === 'thunder') dps *= 1.28;
    else if (R.weapon === 'laserbeam') dps *= 1.18;
    dps *= rushLiveAtkBoost(); /* v160: LAST WAR 공격력 배율(장벽 해방 ATK +150% · 영구 강화)까지 포함한 실제 화력 — 적·통·보스 HP 산출 공용 */
    return Math.max(8, Math.round(dps));
  } catch (e) { return 24; }
}

/* 기본 무기(게이트 통과 전): 호박색 orb */
/* v50(#48627): 기본 무기 — 연사력·트레일·크기 상향(화려한 호박색 발광탄), 무기 게이트 통과 시 티어별 화려한 발사체 */
/* v96(#55380·43578): 기본 연사 = 시안-화이트 2톤 에너지 볼트(흰 코어 + #38BDF8 테일 + 진청 림) */
const RUSH_BVIS = { _default: { kind: 'orb', col: 0x4dffcf, hi: 0xffffff, rim: 0x075247, spd: 38, cdMul: 0.60, dmg: 1.0, hitR: 0.72, trail: 0.36 } }; /* v84(#54541): Lv.1 기본 단발 · v120(#59502): 하늘파랑 → 밝은 민트/화이트 에너지 볼트 */
const RUSH_BULLET_KINDS = ['orb', 'axe', 'crescent', 'rocket', 'needle', 'arrow', 'star', 'pellet', 'beam', 'shard', 'bolt', 'odray', 'dagger', 'twin', 'flamecrescent', 'thunder', 'laserbeam']; /* v143: 진화 무기 5종 발사체 추가 */ /* v84: 빙결 창·번개 사슬 추가 · v100(#55738): odray = OVERDRIVE 슬림 발광 빔 */
/* v120(#59502): 탄환 공용 발광 헤일로(빌보드) — 종류별 광휘 지름(m)과 앞쪽 오프셋(긴 빔은 머리 쪽에 붙임) */
const RUSH_BULLET_HALO = { orb: 1.05, needle: 0.95, pellet: 0.62, crescent: 1.45, rocket: 1.35, shard: 1.0, bolt: 1.15, axe: 1.35, beam: 1.55, star: 0.85, arrow: 0.95, odray: 1.5, dagger: 1.3, twin: 1.2, flamecrescent: 1.6, thunder: 1.15, laserbeam: 1.55 };
const RUSH_BULLET_HALO_Z = { beam: -1.35, laserbeam: -1.55 };
/* v120(#59502): 지오메트리 병합(비인덱스 position/normal/uv) — 연사 '골드 이중 볼트' 지오메트리용 */
function rushMergeGeos(list){
  let total = 0; const parts = [];
  for (let i = 0; i < list.length; i++) { const g = list[i]; const ng = g.index ? g.toNonIndexed() : g.clone(); parts.push(ng); total += ng.attributes.position.count; }
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
  let o = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]; const c = p.attributes.position.count;
    pos.set(p.attributes.position.array, o * 3);
    if (p.attributes.normal) nor.set(p.attributes.normal.array, o * 3);
    if (p.attributes.uv) uv.set(p.attributes.uv.array, o * 2);
    o += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}
/* v173(#71511): 색이 다른 장식 파트(깃발·가란드·장대) → 버텍스 컬러 1메시로 병합 — 드로우콜 절감(모양·색 동일)
   list: [{ geo, color }] · geo 는 이미 월드 변환을 입힌 것이어도 됨 */
function rushMergeColored(list){
  let total = 0; const parts = [];
  for (let i = 0; i < list.length; i++) {
    const g0 = list[i].geo; const ng = (g0 && g0.index) ? g0.toNonIndexed() : g0.clone();
    parts.push({ g: ng, c: list[i].color }); total += ng.attributes.position.count;
  }
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2), colA = new Float32Array(total * 3);
  let o = 0; const tc = new THREE.Color();
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i].g; const c = p.attributes.position.count;
    pos.set(p.attributes.position.array, o * 3);
    if (p.attributes.normal) nor.set(p.attributes.normal.array, o * 3);
    if (p.attributes.uv) uv.set(p.attributes.uv.array, o * 2);
    tc.setHex(parts[i].c);
    for (let k = 0; k < c; k++) { colA[(o + k) * 3] = tc.r; colA[(o + k) * 3 + 1] = tc.g; colA[(o + k) * 3 + 2] = tc.b; }
    o += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('color', new THREE.BufferAttribute(colA, 3));
  return out;
}
function rushMoveGeo(g, x, y, z, rx, ry, rz){
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)));
  if (x || y || z) g.translate(x || 0, y || 0, z || 0);
  return g;
}
/* v120(#59502): 피격 스파크 — 흰 십자 섬광 1 + 무기색 파편 3 (R.hitCap 48 고정 풀, 넘치면 가장 오래된 것 교체) */
function rushAddHitSpark(x, y, z, col, hi){
  const R = AR.rush; if (!R || !R.hitMesh) return 0;
  const parts = R.hitParts || (R.hitParts = []);
  const push = function(o){ if (parts.length >= R.hitCap) parts.shift(); parts.push(o); };
  push({ kind: 0, x: x, y: y, z: z, vx: 0, vy: 0.4, vz: 0.25, t: 0, life: 0.115, s0: 0.34, s1: 0.84, col: 0xffffff, rot: Math.random() * TAU, vr: 2.2, grav: 0 }); /* v175 병렬5(44648): 명중 순간 짧고 선명한 화이트 플래시 펀치(기존 풀 48 그대로 · 크기 0.58→0.84) */
  const c = col != null ? col : 0xfff0c0;
  for (let i = 0; i < 3; i++) {
    const a = Math.random() * TAU, sp = 1.5 + Math.random() * 1.9;
    push({ kind: 1, x: x, y: y, z: z, vx: Math.cos(a) * sp * 0.7, vy: 0.9 + Math.random() * 1.2, vz: Math.sin(a) * sp * 0.35 + 0.7, t: 0, life: 0.16 + Math.random() * 0.07, s0: 0.07 + Math.random() * 0.05, s1: 0.02, col: c, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 15, grav: 9 });
  }
  return 4;
}
/* v100(#55629): 성장형 게이트 색 보간 — 빨강 → 주황 → 파랑 (쏘는 동안 매끄럽게 차오른다) */
function rushGrowCol(p){
  p = clamp(p || 0, 0, 1);
  const R0 = [255, 58, 48], O0 = [255, 150, 36], B0 = [56, 168, 255];
  let c;
  if (p < 0.5) { const u = p / 0.5; c = [R0[0] + (O0[0] - R0[0]) * u, R0[1] + (O0[1] - R0[1]) * u, R0[2] + (O0[2] - R0[2]) * u]; }
  else { const u = (p - 0.5) / 0.5; c = [O0[0] + (B0[0] - O0[0]) * u, O0[1] + (B0[1] - O0[1]) * u, O0[2] + (B0[2] - O0[2]) * u]; }
  const r = Math.round(c[0]), g = Math.round(c[1]), b = Math.round(c[2]);
  return { r: r, g: g, b: b, hex: (r << 16) | (g << 8) | b, css: 'rgb(' + r + ',' + g + ',' + b + ')' };
}
/* v123(#60153): 게이트 숫자·라벨도 글자별 자간(+0.08em) 수동 배치 + 외곽선 슬림 — '×2'·'+5' 글자끼리 뭉개짐 0 */
function rushTrackedText(x, txt, cx, cy, fs, strokeW, strokeCol, fill, track){
  const arr = (typeof Array.from === 'function') ? Array.from(String(txt)) : String(txt).split('');
  const gap = fs * (track == null ? 0.08 : track), ws = []; let total = 0, i;
  for (i = 0; i < arr.length; i++) { const w = x.measureText(arr[i]).width; ws.push(w); total += w + (i < arr.length - 1 ? gap : 0); }
  let ax = cx - total / 2; const xs = [];
  for (i = 0; i < arr.length; i++) { xs.push(ax); ax += ws[i] + gap; }
  const ta = x.textAlign; x.textAlign = 'left';
  if (strokeW > 0) { x.lineWidth = strokeW; x.strokeStyle = strokeCol; for (i = 0; i < arr.length; i++) x.strokeText(arr[i], xs[i], cy); }
  if (fill != null) { x.fillStyle = fill; for (i = 0; i < arr.length; i++) x.fillText(arr[i], xs[i], cy); }
  x.textAlign = ta;
  return total;
}
/* v99(#55578): 게이트 카드 → 투명 에너지 벽 위 발광 숫자판(512×576 유지 · 배경 투명 · 흰 숫자 + 진한 외곽선 + 네온 글로우) */
function rushGateDraw(x, W0, H0, kind, val, wid, opt){
  opt = opt || {}; const K = W0 / 160; /* 512×576 = 160×184 × 3.2 */
  x.clearRect(0, 0, W0, H0); x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (kind === 'weapon' || kind === 'evolve') {
    const wp = RUSH_WEAPONS[wid] || RUSH_WEAPONS.dagger; const isEvo = kind === 'evolve';
    /* 골드 에너지 벽 위 무기 아이콘 — 배경 투명, 금빛 광휘만 (v100 #55738: 손그림 벡터 폐기 → 실제 3D 렌더 WebP + 프리로드) */
    const rg = x.createRadialGradient(W0 / 2, H0 * 0.46, 10 * K, W0 / 2, H0 * 0.46, 86 * K);
    rg.addColorStop(0, 'rgba(255,244,190,0.72)'); rg.addColorStop(0.5, 'rgba(255,196,58,0.34)'); rg.addColorStop(1, 'rgba(255,150,0,0)');
    x.fillStyle = rg; x.fillRect(0, 0, W0, H0);
    x.font = "900 " + Math.round(34 * K) + "px 'Jalnan', 'Fredoka', sans-serif";
    rushTrackedText(x, isEvo ? '진화!' : '무기!', W0 / 2, 40 * K, 34 * K, 9 * K, 'rgba(58,34,8,.95)', isEvo ? '#dff3ff' : '#fff6c8', 0.06);
    const nfs = Math.round((wp.ko && wp.ko.length >= 5 ? 20 : 24) * K);
    x.font = "900 " + nfs + "px 'Jalnan', 'Fredoka', sans-serif";
    rushTrackedText(x, (isEvo ? 'Lv.' + (wp.tier || 1) + ' ' : '') + wp.ko, W0 / 2, 158 * K, nfs, 7 * K, 'rgba(58,34,8,.95)', '#ffffff', 0.06);
    if (wp.art) {
      const rec = rushArtRec(wp.art);
      const drawArt = function(){
        try {
          if (!rec || !rec.ok || !rec.img.naturalWidth) return;
          x.save(); x.beginPath(); x.rect(24 * K, 52 * K, W0 - 48 * K, 90 * K); x.clip();
          x.shadowColor = 'rgba(255,220,120,.92)'; x.shadowBlur = 16 * K;
          x.drawImage(rec.img, W0 / 2 - 46 * K, 54 * K, 92 * K, 92 * K);
          x.restore();
          if (opt.tex) opt.tex.needsUpdate = true;
        } catch (e) {}
      };
      if (rec && rec.ok && rec.img.naturalWidth) drawArt();
      else rushArtOnLoad(wp.art, drawArt);
    }
    return;
  }
  const grow = kind === 'grow'; const flipped = grow && opt.flipped;
  /* v100(#55629): 성장형 게이트 — 쏘는 동안 숫자가 -V → +1 → +(V+1) 로 실시간 증가, 빨강→주황→파랑 */
  const gk = grow ? (flipped ? 1 : clamp(opt.charge || 0, 0, 1)) : 0;
  const gcol = grow ? rushGrowCol(gk) : null;
  const curVal = grow ? (flipped ? (opt.gain != null ? opt.gain : val + 1) : Math.round(-val + gk * (2 * val + 1))) : val;
  const good = kind === 'add' || kind === 'mul' || (grow && (flipped || gk >= 0.5));
  const isMul = kind === 'mul' || kind === 'gamble' || (grow && flipped);
  /* 숫자 뒤 은은한 수직 빛기둥(에너지 벽의 중심점) */
  const glow = grow ? ('rgba(' + gcol.r + ',' + gcol.g + ',' + gcol.b + ',') : (flipped ? 'rgba(120,225,255,' : (good ? 'rgba(120,220,255,' : 'rgba(255,110,90,'));
  const bg = x.createLinearGradient(0, 0, 0, H0);
  bg.addColorStop(0, glow + '0)'); bg.addColorStop(0.22, glow + '0.30)'); bg.addColorStop(0.55, glow + '0.42)'); bg.addColorStop(0.8, glow + '0.30)'); bg.addColorStop(1, glow + '0)');
  x.fillStyle = bg; x.fillRect(W0 * 0.12, 0, W0 * 0.76, H0);
  /* 위·아래 유리 가장자리 하이라이트 */
  const eg = x.createLinearGradient(0, 0, W0, 0);
  eg.addColorStop(0, 'rgba(255,255,255,0)'); eg.addColorStop(0.5, 'rgba(255,255,255,0.85)'); eg.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = eg; x.fillRect(0, 20 * K, W0, 6 * K); x.fillRect(0, H0 - 26 * K, W0, 6 * K);
  /* 초대형 숫자/기호 — 흰 발광 + 진한 외곽선 */
  const txt = kind === 'add' ? '+' + val : (kind === 'mul' || kind === 'gamble') ? '×' + val : kind === 'sub' ? '-' + val : kind === 'div' ? '÷' + val : (curVal > 0 ? '+' + curVal : String(curVal));
  const digits = String(txt).length;
  const fs = Math.round((digits <= 2 ? 104 : digits === 3 ? 82 : 64) * K);
  x.font = "900 " + fs + "px 'Jalnan', 'Fredoka', 'Arial Black', sans-serif";
  const ty = grow ? H0 * 0.43 : H0 * 0.5;
  /* v111(#43659): 게이트 숫자(+5/-3/×2) 가독성 — 숫자 뒤에 짙은 남색 후광을 깔아 밝은 하늘·석재·몬스터 위에서도 또렷 */
  { const dg = x.createRadialGradient(W0 / 2, ty, fs * 0.15, W0 / 2, ty, W0 * 0.52); dg.addColorStop(0, 'rgba(4,12,34,.58)'); dg.addColorStop(0.58, 'rgba(4,12,34,.30)'); dg.addColorStop(1, 'rgba(4,12,34,0)'); x.fillStyle = dg; x.fillRect(0, ty - H0 * 0.36, W0, H0 * 0.72); }
  /* v150: 대결 게이트 숫자 대비 강화 — 밝은 하늘·석재·몬스터 위에서도 또렷하게 짙은 남색 판(plaque)을 숫자 뒤에 깐다 */
  try { const _dig = String(txt).length; const _plw = Math.min(W0 - 14 * K, fs * (0.60 + 0.62 * _dig) + 30 * K), _plh = Math.min(H0 * 0.52, fs * 1.34), _plx = W0 / 2 - _plw / 2, _ply = ty - _plh / 2;
    x.save(); x.fillStyle = 'rgba(6,14,32,.84)'; x.fillRect(_plx, _ply, _plw, _plh); x.strokeStyle = 'rgba(255,255,255,.34)'; x.lineWidth = 3.5 * K; x.strokeRect(_plx, _ply, _plw, _plh); x.restore(); } catch (ePl) {}
  x.save(); x.shadowColor = grow ? gcol.css : (isMul ? '#ffe066' : (good ? '#7fd8ff' : '#ff6a50')); x.shadowBlur = 26 * K;
  rushTrackedText(x, txt, W0 / 2, ty, fs, 16 * K, 'rgba(4,12,34,.96)', null, 0.09); x.restore();
  rushTrackedText(x, txt, W0 / 2, ty, fs, 9 * K, 'rgba(4,12,34,.96)', null, 0.09);
  const fg = x.createLinearGradient(0, ty - fs * 0.5, 0, ty + fs * 0.5); fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.58, '#ffffff'); fg.addColorStop(1, grow ? (gk > 0.5 ? '#dff3ff' : '#fff0d8') : (flipped ? '#fff0a8' : '#dbeeff'));
  x.fillStyle = fg; rushTrackedText(x, txt, W0 / 2, ty, fs, 0, null, fg, 0.09);
  if (grow) {
    const cw = W0 - 52 * K; const cfrac = gk;
    x.fillStyle = 'rgba(10,8,24,.74)'; x.fillRect(26 * K, H0 - 48 * K, cw, 20 * K);
    x.fillStyle = flipped ? '#fff3a8' : gcol.css; x.fillRect(26 * K, H0 - 48 * K, cw * cfrac, 20 * K);
    x.strokeStyle = '#ffffff'; x.lineWidth = 4 * K; x.strokeRect(26 * K, H0 - 48 * K, cw, 20 * K);
    x.font = "900 " + Math.round(24 * K) + "px 'Jalnan', 'Fredoka', sans-serif"; x.lineWidth = 9 * K; x.strokeStyle = 'rgba(8,10,26,.96)'; x.fillStyle = flipped ? '#ffffff' : (gk > 0.5 ? '#dff3ff' : '#ffe9a8');
    const glb = flipped ? '뒤집힘!' : '쏴서 뒤집어!';
    x.strokeText(glb, W0 / 2, 34 * K); x.fillText(glb, W0 / 2, 34 * K);
  }
  if (opt.moving) { x.font = "900 " + Math.round(30 * K) + "px 'Jalnan', sans-serif"; x.lineWidth = 9 * K; x.strokeStyle = 'rgba(6,12,30,.96)'; x.fillStyle = '#ffffff'; x.strokeText('↔', W0 - 32 * K, 30 * K); x.fillText('↔', W0 - 32 * K, 30 * K); }
}
function makeGatePainter(){
  /* v98(#43603): 160×184 → 512×576 (3.2×) · maxAnisotropy · Linear 필터 — 흐릿함 제거 */
  const cb = document.createElement('canvas'); cb.width = 512; cb.height = 576; const x = cb.getContext('2d');
  const tex = new THREE.CanvasTexture(cb); tex.encoding = THREE.sRGBEncoding;
  try { const rr = W.renderer; const mx = (rr && rr.capabilities && rr.capabilities.getMaxAnisotropy) ? rr.capabilities.getMaxAnisotropy() : 4; tex.anisotropy = Math.max(4, Math.min(16, mx)); } catch (e) { tex.anisotropy = 4; }
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  /* v182: 성장형(grow) 숫자판 재그리기·텍스처 업로드(1.18MB/회) — 모바일 perfTier≥1 에서는 250ms 로 추가 스로툴(뒤집힘 순간은 즉시) */
  return { cb, x, tex, _lastGrowT182: 0, draw(kind, val, wid, opt){ opt = opt || {}; if (kind === 'grow' && !opt.flipped && rush182Mobile() && rush182Tier() >= 1) { const _n = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0; if (_n && this._lastGrowT182 && (_n - this._lastGrowT182) < 250) return; this._lastGrowT182 = _n; } rushGateDraw(x, 512, 576, kind, val, wid, Object.assign({ tex: tex }, opt || {})); tex.needsUpdate = true; } };
}
/* v181 병렬2: 게이트 숫자판 CanvasTexture 재사용 캐시 — 정적 게이트(+,×,−,÷,무기,진화)는 내용이 매번 같다.
   기존: 게이트가 뜰 때마다 512×576 캔버스 2장을 새로 그려 GPU 텍스처를 2.36MB 업로드(3~5초마다 프레임 스파이크).
   → 내용 키로 캐시해 첫 1회만 업로드 · 살아있는 게이트가 쓰는 항목은 축출하지 않음(hold 카운트 · 최대 8장). 성장형(grow)은 매번 그린다. */
const _RUSH181_PLATE_CACHE = new Map();
const RUSH_V181_PLATE_CACHE_MAX = 8;
function rush181PlateKey(ob, moving){
  if (ob.kind === 'weapon') return 'w|' + ob.wid + '|' + (moving ? 1 : 0);
  if (ob.kind === 'evolve') return 'e|' + (ob.wid || 'awk') + '|' + (ob.awaken ? 1 : 0) + '|' + (moving ? 1 : 0);
  return 's|' + ob.kind + '|' + ob.val + '|' + (ob.gain == null ? '' : ob.gain) + '|' + (moving ? 1 : 0);
}
function makeGatePainterCached(key, ob, moving){
  let e = _RUSH181_PLATE_CACHE.get(key);
  if (!e) {
    const cb = document.createElement('canvas'); cb.width = 512; cb.height = 576; const x = cb.getContext('2d');
    const tex = new THREE.CanvasTexture(cb); tex.encoding = THREE.sRGBEncoding;
    try { const rr = W.renderer; const mx = (rr && rr.capabilities && rr.capabilities.getMaxAnisotropy) ? rr.capabilities.getMaxAnisotropy() : 4; tex.anisotropy = Math.max(4, Math.min(16, mx)); } catch (er) { tex.anisotropy = 4; }
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
    try { tex.userData.rush181Shared = true; } catch (er) {}
    rushGateDraw(x, 512, 576, ob.kind, ob.val, ob.wid, { tex: tex, moving: moving, gain: ob.gain, charge: ob.charge, flipped: ob.flipped });
    tex.needsUpdate = true;
    e = { cb: cb, x: x, tex: tex, holders: 0 };
    _RUSH181_PLATE_CACHE.set(key, e);
  }
  e.holders = (e.holders || 0) + 1;
  return { cb: e.cb, x: e.x, tex: e.tex, key: key, _shared: true,
    draw(kind, val, wid, opt){ rushGateDraw(e.x, 512, 576, kind, val, wid, Object.assign({ tex: e.tex }, opt || {})); e.tex.needsUpdate = true; },
    release(){ e.holders = Math.max(0, (e.holders || 0) - 1); } };
}
function rush181PlateCacheTrim(){
  if (_RUSH181_PLATE_CACHE.size <= RUSH_V181_PLATE_CACHE_MAX) return;
  for (const kv of Array.from(_RUSH181_PLATE_CACHE.entries())) { if (_RUSH181_PLATE_CACHE.size <= RUSH_V181_PLATE_CACHE_MAX) break; if ((kv[1].holders || 0) <= 0) { try { kv[1].tex.dispose(); } catch (e) {} _RUSH181_PLATE_CACHE.delete(kv[0]); } }
}
function rushGateWallColor(ob){
  if (ob.kind === 'weapon' || ob.kind === 'evolve') return 0x2a9bff;
  if (ob.kind === 'grow') return ob.flipped ? 0x2ea8ff : rushGrowCol(clamp((ob.charge || 0) / Math.max(1, ob.need || 1), 0, 1)).hex;
  return (ob.kind === 'add' || ob.kind === 'mul') ? 0x2a9bff : 0xff3434;
}
function rushGateColors(ob){
  if (ob.kind === 'weapon' || ob.kind === 'evolve') return 0x63c7f5;
  if (ob.kind === 'grow') return ob.flipped ? 0x63c7f5 : rushGrowCol(clamp((ob.charge || 0) / Math.max(1, ob.need || 1), 0, 1)).hex;
  return (ob.kind === 'add' || ob.kind === 'mul') ? 0x63c7f5 : 0xff6a4a;
}
/* v100(#55629): 3막 스테이지 리듬 계획표 — 스폰 이동거리(s) 기준. 스폰 z(-60) + s = 플레이어 도달 이동거리(A)
   1막(0~30%) 오프닝: 시작 직후 쉬운 오크통(HP 7/11, 첫 무기/동료) → 4~5초 뒤 첫 에너지 장벽(+2/+3) — 시작 1.5초 통 아이콘↔장벽 숫자 겹침 0
   2막(30~75%) 갈등: 낮은 HP 빠른 보상 통 vs 높은 HP 대박 통 · 파랑/빨강 장벽 동시 선택 · 움직이는 게이트 · 빨간 띠 폭탄 통
   3막(75~100%) 클라이맥스: 거대 보스(균일 4.2×) + 좌우로 퍼진 졸개 떼 + 폭탄 통 */
function rushBuildPlan(R, cfg, stage){
  const rng = R.rng = D._rng((cfg.seed || 1000) + 911);
  const L = cfg.length; const plan = [];
  const gap = clamp(cfg.gateEvery * 0.42, 17, 27); /* 게이트 간격(도착 이동거리) 17~27m */
  const lead = 34;    /* 게이트가 화면 원경에서 스폰돼 도착하기까지의 이동거리(스폰 z=-60+26) */
  const A1 = L * 0.30, A2 = L * 0.75; /* 1막 끝 · 3막 시작 */
  /* v162(44250): 게임 시작 직후 첫 드럼통(7·11)이 코앞(4.6m)에 붙어 나오던 문제 → 시작 거리 11m 로 벌리고
     첫 게이트도 그만큼 뒤로 밀어(간격 11.4m 유지) 오프닝이 한눈에 들어오게 한다. */
  const openBarrelA = 11.0, openGateGap = 11.4;
  const firstA = Math.round((openBarrelA + openGateGap) * (cfg.speed || 9.8) / 9.8); /* 첫 게이트 — 오프닝 오크통(11m)이 지나간 뒤 약 1.2초 뒤 도착 */
  /* v143 — 무기 진화 사다리: 모든 판은 Lv1 낡은 단검으로 시작, 앞쪽 게이트가 순서대로 확정 진화한다
     (S.2 = 쌍검 1회 · S.5 = 쌍검→화염 2회 · S.10+ = 쌍검→화염→Lv4 각성 선택 3회) */
  const targetTier = rushPlanTargetTier(stage);
  let evoLeft = Math.max(0, targetTier - 1);
  let gi = 0, i = 0; const gateA = [];
  while (firstA + i * gap <= L - 10) {
    const A = firstA + i * gap; const act = A < A1 ? 1 : A < A2 ? 2 : 3;
    const r = rng();
    let kind, moveForce = false;
    if (evoLeft > 0) { kind = 'evolve'; evoLeft--; }
    else if (gi === 0) kind = 'choice';            /* Lv1 시작(1스테이지) 첫 게이트: 안전한 파랑 버프 두 장 (+2/+3·×2) */
    else if (gi === 1) kind = 'grow';              /* 성장형 에너지 장벽 — 쏴서 뒤집기 */
    else if (gi === 2) kind = 'duel';              /* 파랑(버프) vs 빨강(함정) 첫 대결 */
    else if (act === 2) {
      /* 2막: 파랑 vs 빨강 대결 중심 + 도박(4+) · 성장형 · 진화(각성) 15% */
      const evP = stage >= 2 ? 0.15 : 0;
      if (r < evP) kind = 'evolve';
      else if (r < evP + (stage >= 4 ? 0.18 : 0)) kind = 'gamble';
      else if (r < evP + 0.18 + 0.20) kind = 'grow';
      else kind = 'duel';
      moveForce = (gi % 2 === 1);
    }
    else if (act === 3) { kind = r < 0.2 ? 'gamble' : 'duel'; moveForce = (gi % 2 === 0); }
    else kind = 'duel';
    const moving = (kind !== 'evolve') && (kind !== 'weapon') && (moveForce || (gi > 0 && rng() < (stage >= 3 ? 0.5 : 0.34)));
    const s0 = Math.max(0, A - lead);
    plan.push({ s: s0, A: A, z0: -(A - s0), type: 'gate', gi: gi, kind: kind, moving: moving, act: act });
    gateA.push(A); gi++; i++;
  }
  /* 1막 오프닝: 시작 직후 첫 줄 쉬운 오크통 2개(HP 7 강화 / HP 11 분대 +2) — v162(44250): 4.6 → 11m 시작 거리 여유 */
  plan.push({ s: 0, A: openBarrelA, z0: -openBarrelA, type: 'hazard', hi: -1, kind: 'reward', act: 1 });
  /* 장애물 줄 — 게이트와 게이트 사이 중간 · 6스테이지+ 부터 좌우로 움직이는 톱날(saw) 등장 */
  const hzPattern = ['barrel', 'bomb', 'barrel', 'barrier', 'bomb', 'barrel', 'bomb', 'barrel'];
  let hi = 0;
  for (let k = 0; k < gateA.length; k++) {
    const A = gateA[k] + gap * 0.5;
    if (A > L - 12) break;
    const act = A < A1 ? 1 : A < A2 ? 2 : 3;
    const hk = hzPattern[hi % hzPattern.length];
    let hkind = hk === 'bomb' ? 'barrel' : hk;
    const r = rng();
    if (stage >= 6 && r < (stage >= 21 ? 0.5 : stage >= 11 ? 0.4 : 0.28)) hkind = 'saw';
    const sh = Math.max(0, A - 60);
    plan.push({ s: sh, A: A, z0: -(A - sh), type: 'hazard', hi: hi, kind: hkind, bomb: hk === 'bomb', act: act });
    hi++;
  }
  /* v143 이벤트 — 압박 장벽(10+ · 3스테이지마다 1회) · 웨이브 적(8+ · 15+ 2회) · 끝판 보너스 벽(5·15·25 보스 직전) */
  if (stage >= 10 && (stage === 10 || stage % 3 === 0)) plan.push({ s: Math.round(L * 0.40), type: 'event', kind: 'presswall', A: Math.round(L * 0.40) + 12 });
  if (stage >= 8) {
    plan.push({ s: Math.round(L * 0.30), type: 'event', kind: 'wave', A: Math.round(L * 0.30) + 30 });
    if (stage >= 15) plan.push({ s: Math.round(L * 0.58), type: 'event', kind: 'wave', A: Math.round(L * 0.58) + 30 });
  }
  if (stage === 5 || stage === 15 || stage === 25) plan.push({ s: Math.max(10, L - 66), type: 'event', kind: 'bonuswall', A: L - 30 });
  plan.sort((a, b) => a.s - b.s || (a.A || 0) - (b.A || 0));
  R.plan = plan; R.planIdx = 0; R.gateTotal = gi; R.hazardTotal = hi;
}
/* v99(#55578): 양옆 기둥 사이 반투명 광택 에너지 벽 + 굵은 흰 발광 숫자(512×576) + 스파클 — 다리 폭 전체를 좌/우 반으로 가른다 */
function rushEnergyTex(){
  const R = AR.rush; if (R && R.energyTex) return R.energyTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.00, 'rgba(255,255,255,0.98)'); g.addColorStop(0.05, 'rgba(255,255,255,0.78)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.40)'); g.addColorStop(0.5, 'rgba(255,255,255,0.30)');
  g.addColorStop(0.82, 'rgba(255,255,255,0.40)'); g.addColorStop(0.95, 'rgba(255,255,255,0.78)');
  g.addColorStop(1.00, 'rgba(255,255,255,0.98)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 256);
  /* 대각 광택 시트 3줄 */
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const bx = 16 + i * 44; const gr = x.createLinearGradient(bx, 0, bx + 30, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.36)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.beginPath(); x.moveTo(bx + 16, 0); x.lineTo(bx + 40, 0); x.lineTo(bx + 10, 256); x.lineTo(bx - 14, 256); x.closePath(); x.fill();
  }
  x.globalCompositeOperation = 'source-over';
  /* 가는 스캔라인 */
  for (let y = 10; y < 256; y += 14) { x.fillStyle = 'rgba(0,0,0,0.055)'; x.fillRect(0, y, 128, 2); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  if (R) R.energyTex = t; return t;
}
/* 게이트 좌/우 경계(g.split)로 벽·숫자판·기둥·스파클 위치 갱신 */
function rushGateLayout(g){
  const x0 = -RUSH_LANE_HALF, x1 = RUSH_LANE_HALF, gap = 0.07;
  const split = clamp(g.split, -1.9, 1.9);
  const lw = Math.max(0.5, (split - gap) - x0), rw = Math.max(0.5, x1 - (split + gap));
  const lcx = x0 + lw / 2, rcx = split + gap + rw / 2;
  g.panes[0].cx = lcx; g.panes[1].cx = rcx; g.x1 = lcx; g.x2 = rcx;
  if (g.walls) {
    g.walls[0].position.x = lcx; g.walls[0].scale.x = lw;
    g.walls[1].position.x = rcx; g.walls[1].scale.x = rw;
    try { if (g.walls[0].material.map && g.walls[0].material.map.repeat) g.walls[0].material.map.repeat.x = Math.max(1, lw / 1.55); } catch (e) {}
    try { if (g.walls[1].material.map && g.walls[1].material.map.repeat) g.walls[1].material.map.repeat.x = Math.max(1, rw / 1.55); } catch (e) {}
  }
  if (g.p1) g.p1.position.x = lcx; if (g.p2) g.p2.position.x = rcx;
  if (g.glowIM) { g.glowX[0] = lcx; g.glowX[1] = rcx; } else if (g.glows && g.glows.length === 2) { g.glows[0].position.x = lcx; g.glows[1].position.x = rcx; }
  /* v181 병렬2: 가운데 기둥·트윙클 위치 — 개별 Mesh → InstancedMesh 인스턴스 갱신 */
  if (g.postIM) { rush181SetInst(g.postIM, 2, split, 0, 0, 0, 0, 0, 1, 1, 1); g.postIM.instanceMatrix.needsUpdate = true; }
  if (g.capIM) { rush181SetInst(g.capIM, 2, split, 3.34, 0, 0, 0, 0, 1, 1, 1); g.capIM.instanceMatrix.needsUpdate = true; }
  if (g.twinkles) for (let i = 0; i < g.twinkles.length; i++) { const tw = g.twinkles[i]; const wk = tw.side < 0 ? Math.min(1, lw / 4.5) : Math.min(1, rw / 4.5); tw.wk = wk; tw.x = (tw.side < 0 ? lcx : rcx) + tw.ox * wk; tw.y = tw.oy; }
}
/* v143 — 게이트 대결 구성(순수): 왼쪽 파랑(버프) / 오른쪽 빨강(함정) 위치 고정!
   · duel: 파랑 +N/×N vs 빨강 −N/÷2 · gamble(4+): 파랑 +2 vs 빨강 ×3(도박 · 성공 50% 아니면 ÷2)
   · evolve: 파랑 다음 티어 진화(Lv↑) vs 빨강 +5 분대 — 첫 게이트(gi<=2)는 무조건 통과되도록 파랑이 넓다
   · choice: 안전한 파랑 두 장(+2/+3·×2) · grow: 성장형 벽 vs 빨강 함정 */
function rushGateObjs(it, R, rng, stage){
  /* v160(44202): ×배율 게이트 희소화 — 초반 46% → 3~5스테이지 36% → 6+ 26% · ×3 는 22%(기존 35%) */
  const mulP = stage >= 6 ? 0.26 : stage >= 3 ? 0.36 : 0.46;
  /* v164(44298): S.1 은 곱하기 게이트 없이 +2 만 — 66% 만에 분대 44·화력 ×62.7 로 폭주하던 초반 곡선을 완만하게 */
  const _s1 = rushV164S1(stage);
  const mkGood = () => (!_s1 && rng() < mulP) ? { kind: 'mul', val: stage >= 8 && rng() < 0.22 ? 3 : 2 } : { kind: 'add', val: _s1 ? RUSH_V164_S1_GATE_ADD : 2 + Math.floor(rng() * (3 + stage * 0.3)) };
  const mkBad = () => rng() < 0.5 ? { kind: 'sub', val: 1 + Math.floor(rng() * (2 + stage * 0.15)) } : { kind: 'div', val: 2 };
  const mkEvolve = () => {
    const cur = (R && R.wTier) || 1; const key = (R && R.weapon) || 'dagger';
    if (cur < 4) {
      let wid = RUSH_EVO_NEXT[key];
      if (!wid) wid = cur < 3 ? 'flame' : (rng() < 0.5 ? 'thunder' : 'laserbeam');
      return { kind: 'evolve', wid: wid, val: 0, awaken: false };
    }
    return { kind: 'evolve', wid: null, val: 0, awaken: true };
  };
  let a, b;
  const kind = it.kind;
  if (kind === 'grow') { const V = _s1 ? 2 : 3 + Math.min(6, Math.floor(stage * 0.45)); const ND = Math.max(3, Math.min(5, V + 2)); a = { kind: 'grow', val: V, gain: V + 1, charge: 0, need: ND, flipped: false }; b = mkBad(); }
  else if (kind === 'evolve') { a = mkEvolve(); b = { kind: 'add', val: 5 }; }
  else if (kind === 'weapon') { const pool = RUSH_WKEYS.filter(k => k !== ((R && R.weapon) || '')); const wid = pool[Math.floor(rng() * pool.length)] || 'twin'; a = { kind: 'weapon', wid: wid, val: 0 }; b = mkBad(); }
  else if (kind === 'gamble') { a = { kind: 'add', val: 2 }; b = { kind: 'gamble', val: 3 }; }
  else if (kind === 'choice') {
    if (it.gi === 0) { a = { kind: 'add', val: 2 }; b = _s1 ? { kind: 'add', val: 3 } : (rng() < 0.5 ? { kind: 'add', val: 3 } : { kind: 'mul', val: 2 }); }
    else { a = mkGood(); b = mkGood(); if (a.kind === b.kind) b = _s1 ? { kind: 'add', val: 3 } : (a.kind === 'add' ? { kind: 'mul', val: 2 } : { kind: 'add', val: 3 + Math.floor(rng() * 4) }); }
  }
  else if (kind === 'duel') { a = mkGood(); b = mkBad(); }
  else { a = mkGood(); b = mkBad(); }
  return { a: a, b: b };
}
function spawnGateRow(it){
  const R = AR.rush; const cfg = R.cfg; const stage = R.stage; const rng = R.rng || Math.random;
  const o = rushGateObjs(it, R, rng, stage); const a = o.a, b = o.b;
  const moving = !!it.moving && it.kind !== 'weapon' && it.kind !== 'evolve';
  const g = new THREE.Group();
  /* v181 병렬2: 성장형(grow)만 매번 새 캔버스 · 정적 숫자판은 내용 캐시 텍스처 재사용(스폰마다 2.36MB 업로드 → 첫 1회만) */
  const pA = (a.kind === 'grow') ? makeGatePainter() : makeGatePainterCached(rush181PlateKey(a, moving), a, moving);
  const pB = (b.kind === 'grow') ? makeGatePainter() : makeGatePainterCached(rush181PlateKey(b, moving), b, moving);
  if (a.kind === 'grow') pA.draw(a.kind, a.val, a.wid, { moving: moving, gain: a.gain });
  if (b.kind === 'grow') pB.draw(b.kind, b.val, b.wid, { moving: moving, gain: b.gain });
  /* 에너지 벽 2장 — 다리 반폭을 좌/우로 가르는 반투명 광택 벽(텍스처 반복으로 가로 스케일 대응) */
  const eTex = rushEnergyTex();
  const mkWall = (col) => {
    let tx = eTex; try { tx = eTex.clone(); tx.needsUpdate = true; } catch (e) { tx = eTex; }
    tx.wrapS = THREE.RepeatWrapping; tx.wrapT = THREE.ClampToEdgeWrapping;
    const mat = new THREE.MeshBasicMaterial({ map: tx, color: col, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.5), mat); m.position.y = 1.25; m.renderOrder = 2; return m;
  };
  const wA = mkWall(rushGateWallColor(a)), wB = mkWall(rushGateWallColor(b));
  g.add(wA); g.add(wB);
  /* 숫자판 — 512×576 투명 판을 벽 정면에 */
  const plateGeo = new THREE.PlaneGeometry(2.86, 3.22); /* v177: 숫자판 +9% — 원경에서도 게이트 숫자가 시원하게 */
  const plateMat1 = new THREE.MeshBasicMaterial({ map: pA.tex, transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  const plateMat2 = new THREE.MeshBasicMaterial({ map: pB.tex, transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  const p1 = new THREE.Mesh(plateGeo, plateMat1); p1.position.set(0, 1.46, 0.05); p1.renderOrder = 4; g.add(p1);
  const p2 = new THREE.Mesh(plateGeo, plateMat2); p2.position.set(0, 1.46, 0.05); p2.renderOrder = 4; g.add(p2);
  /* v181 병렬2: 게이트 광휘 2개(개별 own 재질 = 드로우콜 2) → InstancedMesh 1장(2 인스턴스 · 인스턴스 색 = 게이트 색) */
  const _G181g = rush181GateGeos();
  const glowIM = rush181InstSet(g, rush3dGeo('orb'), _G181g.glowMat, [{ x: 0, y: 1.36, z: -0.14, sx: 1.35, sy: 1.35, sz: 1.35, col: rushGateColors(a) }, { x: 0, y: 1.36, z: -0.14, sx: 1.35, sy: 1.35, sz: 1.35, col: rushGateColors(b) }], { name: 'rush181GateGlow', renderOrder: 4, cull: false, noSet: true });
  /* 금속 기둥 — v181 병렬2: 기둥 3개×3메시(9 드로우콜) + 트윙클 6 = 15 → 기둥 IM 1 + 캡 IM 1 + 트윙클 IM 1 = 3 드로우콜 */
  const _G181 = rush181GateGeos();
  const _pxL = -RUSH_LANE_HALF - 0.12, _pxR = RUSH_LANE_HALF + 0.12;
  const postIM = rush181InstSet(g, _G181.post, _G181.postMat, [{ x: _pxL, y: 0, z: 0 }, { x: _pxR, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }], { name: 'rush181GatePosts', cull: false, noSet: true });
  const capIM = rush181InstSet(g, _G181.cap, _G181.capMat, [{ x: _pxL, y: 3.34, z: 0, col: rush181Lighten(rushGateWallColor(a)) }, { x: _pxR, y: 3.34, z: 0, col: rush181Lighten(rushGateWallColor(b)) }, { x: 0, y: 3.34, z: 0, col: 0x8fa2ba }], { name: 'rush181GateCaps', cull: false, noSet: true });
  const _z0 = (it.z0 != null ? it.z0 : RUSH_SPAWN_Z);
  g.position.z = _z0;
  R.scene.add(g);
  /* 반짝이는 스파클 3개씩 — v181: 개별 6메시 → InstancedMesh 1장(6 인스턴스 · Additive 트윙클) */
  const twinkles = [];
  {
    const twItems = [];
    [[-1, rushGateColors(a)], [1, rushGateColors(b)]].forEach(function (pr, pi) {
      for (let k = 0; k < 3; k++) twItems.push({ x: 0, y: 1.40 + (((k + pi) % 2) ? 0.55 : -0.4), z: -0.08, sx: 0.001, sy: 0.001, sz: 0.001, col: pr[1], side: pr[0], ox: (k - 1) * 0.86 + (pi ? 0.28 : -0.22), oy: 1.40 + (((k + pi) % 2) ? 0.55 : -0.4), ph: k * 2.1 + pi * 1.3 + rng() * 1.6, s: 0.44 + k * 0.12, wk: 1 });
    });
    for (let i = 0; i < twItems.length; i++) twinkles.push(twItems[i]);
  }
  const twIM = rush181InstSet(g, _G181.twinkle, _G181.twinkleMat, twinkles, { name: 'rush181GateTwinkle', renderOrder: 5, cull: false, noSet: true });
  const gate = { z: _z0, x1: 0, x2: 0, split: 0, a: a, b: b, moving: moving, mx: 0, mdir: rng() < 0.5 ? 1 : -1, group: g, p1: p1, p2: p2, mats: [plateMat1, plateMat2], walls: [wA, wB], wallMats: [wA.material, wB.material], postIM: postIM, capIM: capIM, twinkleIM: twIM,
    panes: [{ obj: a, painter: pA, cx: 0, glow: null, side: -1 }, { obj: b, painter: pB, cx: 0, glow: null, side: 1 }], glows: [], glowIM: glowIM, glowX: [0, 0], twinkles: twinkles, passed: false, alpha: 1, hitFlash: 0, tag: it.kind };
  /* v143 — 확정 진화 게이트(첫 게이트 gi<=2): 파랑이 다리 7m를 덮는 넓은 게이트(전진 split 2.4) — 왼쪽에서만 통과 */
  if (it.kind === 'evolve' && (it.gi == null || it.gi <= 2)) { gate.split = 2.4; gate.wideEvo = true; }
  rushGateLayout(gate);
  R.gates.push(gate);
}
function disposeGate(g){
  try { const sc = AR.rush.scene; if (sc) sc.remove(g.group);
    if (g.panes) g.panes.forEach(pg => { try { if (pg.painter && pg.painter.release) pg.painter.release(); } catch (e) {} });
    try { rush181PlateCacheTrim(); } catch (e) {}
    g.mats.forEach(m => { if (m.map && !(m.map.userData && m.map.userData.rush181Shared)) m.map.dispose(); m.dispose(); });
    if (g.wallMats) g.wallMats.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
    if (g.glows) g.glows.forEach(gl => { if (gl.material && !rush3dSharedMat(gl.material)) gl.material.dispose(); });
    if (g.postIM && g.postIM.dispose) { try { g.postIM.dispose(); g.capIM.dispose(); g.twinkleIM.dispose(); if (g.glowIM) g.glowIM.dispose(); } catch (e) {} }
    g.group.traverse(o => { if (o.geometry && !rush3dSharedGeo(o.geometry) && o.geometry.dispose) { try { o.geometry.dispose(); } catch (e) {} } });
  } catch (e) {}
}
/* ---- 바리케이드 · 폭발 드럼통 ---- */
function rushStripeTex(){
  const R = AR.rush; if (R.stripeTex) return R.stripeTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d');
  x.fillStyle = '#ffd23a'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#2a1c12';
  for (let i = -32; i < 128; i += 32) { x.beginPath(); x.moveTo(i, 32); x.lineTo(i + 16, 0); x.lineTo(i + 32, 0); x.lineTo(i + 16, 32); x.closePath(); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; R.stripeTex = t; return t;
}
function rushMakeBarrier(x0, halfW, hp){
  const R = AR.rush; const g = new THREE.Group(); g.position.set(x0, 0, RUSH_SPAWN_Z);
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.85 });
  const woodD = new THREE.MeshStandardMaterial({ color: 0x5d3a1a, roughness: 0.9 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xc4cfe2, metalness: 0.65, roughness: 0.32 });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.86, 0.32), wood); beam.position.y = 0.52; g.add(beam);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.12, 0.16, 0.46), woodD); cap.position.y = 1.0; g.add(cap);
  const stripes = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, 0.26), new THREE.MeshBasicMaterial({ map: rushStripeTex() })); stripes.position.set(0, 0.52, 0.17); g.add(stripes);
  const nSp = Math.max(2, Math.round(halfW * 2 / 0.62));
  /* v181 병렬2: 가시 콘 nSp개 개별 메시 → 1개 병합 메시(같은 재질·같은 모양) */
  if (nSp > 0) { const _sp = []; for (let i = 0; i < nSp; i++) { const cg2 = new THREE.ConeGeometry(0.12, 0.46, 6); cg2.translate(-halfW + (i + 0.5) * (halfW * 2 / nSp), 1.28, 0); _sp.push(cg2); } const spikes = new THREE.Mesh(rushMergeGeos(_sp), steel); try { _sp.forEach(p => p.dispose()); } catch (e) {} g.add(spikes); }
  R.scene.add(g);
  const h = { kind: 'barrier', x: x0, z: RUSH_SPAWN_Z, halfW: halfW, hp: hp, maxHp: hp, alive: true, passed: false, hitT: 0, group: g };
  R.hazards.push(h); return h;
}
function rushMakeBarrel(x0){
  const R = AR.rush; const g = new THREE.Group(); g.position.set(x0, 0, RUSH_SPAWN_Z);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 14), new THREE.MeshStandardMaterial({ color: 0xe23a2a, roughness: 0.5, emissive: 0x6a1408, emissiveIntensity: 0.45 })); body.position.y = 0.49; g.add(body);
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xffd23a, roughness: 0.42, metalness: 0.35, emissive: 0x6a4a00, emissiveIntensity: 0.35 });
  [0.24, 0.74].forEach(y => { const bd = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.05, 6, 18), bandMat); bd.rotation.x = Math.PI / 2; bd.position.y = y; g.add(bd); });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.07, 14), new THREE.MeshStandardMaterial({ color: 0x33241c, roughness: 0.6 })); top.position.y = 0.98; g.add(top);
  const mark = rush3dStar(0xfff06a, 0.95, 0.62, { y: 0.55, z: 0.48, parent: g }); /* v165: 2D 별 → 3D 팔각 별 */
  const fuse = rush3dGlow(0xffc04a, 0.18, 0.42, { y: 1.2, parent: g, own: true }); /* v165: 심지 글로우 3D(점멸 opacity) */
  R.scene.add(g);
  const h = { kind: 'barrel', x: x0, z: RUSH_SPAWN_Z, halfW: 0.42, hp: 1, maxHp: 1, alive: true, passed: false, hitT: 0, group: g, fuse: fuse };
  R.hazards.push(h); return h;
}
function disposeHazard(h){
  try { const sc = AR.rush.scene; if (sc) sc.remove(h.group); rush3dDisposeTree(h.group); try { if (h.hpTex) { h.hpTex.dispose(); h.hpTex = null; } } catch (e) {} } catch (e) {}
}
/* ================================================================ v99(#55578): 거대 가로 오크통 보상 배럴 — 512px 나무 판자 · 흰 HP 숫자 · 초록 외곽선 보상 아이콘 */
function rushOakTex(){
  const R = AR.rush; if (R && R.oakTex) return R.oakTex;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
  /* 세로 판자 12짝(캔버스 y = 통 축 방향) — 따뜻한 참나무 톤 */
  const n = 12, bw = 512 / n;
  const cols = ['#c98a4a', '#bb7a3c', '#d69a58', '#b06f34', '#cf8f4e', '#c28244'];
  for (let i = 0; i < n; i++) {
    x.fillStyle = cols[i % cols.length]; x.fillRect(Math.floor(i * bw), 0, Math.ceil(bw) + 1, 512);
    const g = x.createLinearGradient(i * bw, 0, (i + 1) * bw, 0);
    g.addColorStop(0, 'rgba(60,30,8,0.34)'); g.addColorStop(0.18, 'rgba(255,220,160,0.16)'); g.addColorStop(0.55, 'rgba(255,225,170,0.05)'); g.addColorStop(0.88, 'rgba(60,30,8,0.22)'); g.addColorStop(1, 'rgba(40,20,4,0.5)');
    x.fillStyle = g; x.fillRect(Math.floor(i * bw), 0, Math.ceil(bw) + 1, 512);
    const rr = D._rng(4100 + i * 17);
    for (let k = 0; k < 9; k++) { const gx = i * bw + 4 + rr() * (bw - 8); x.strokeStyle = k % 3 === 0 ? 'rgba(92,48,14,0.30)' : 'rgba(255,226,170,0.16)'; x.lineWidth = 1 + rr() * 1.6; x.beginPath(); x.moveTo(gx, rr() * 60); for (let yy = 60; yy <= 512; yy += 56) x.lineTo(gx + (rr() - 0.5) * 5, yy); x.stroke(); }
    if (i % 3 === 1) { const ky = 90 + rr() * 330; x.fillStyle = 'rgba(84,44,14,0.55)'; x.beginPath(); x.ellipse(i * bw + bw / 2, ky, 5 + rr() * 3, 9 + rr() * 4, 0, 0, 6.29); x.fill(); x.strokeStyle = 'rgba(255,220,160,0.25)'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(i * bw + bw / 2, ky, 8, 13, 0, 0, 6.29); x.stroke(); }
  }
  x.fillStyle = 'rgba(46,24,8,0.55)'; for (let i = 0; i < n; i++) x.fillRect(Math.floor(i * bw) - 1, 0, 2.5, 512);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  try { const rr2 = W.renderer; const mx = (rr2 && rr2.capabilities && rr2.capabilities.getMaxAnisotropy) ? rr2.capabilities.getMaxAnisotropy() : 4; t.anisotropy = Math.max(4, Math.min(16, mx)); } catch (e) {}
  if (R) R.oakTex = t;
  return t;
}
function rushHpDraw(h){
  /* v173(#71511): 통 HP 숫자판 재그리기 스로틀
     v181 병렬2: 스로틀 0.07 → 0.09s · 캔버스 512×256 → 256×128(업로드 바이트 −75% · 화면 표시 크기 그대로라 체감 선명도 유지) */
  const txt = String(Math.max(0, Math.ceil(h.hp)));
  const _r = AR.rush; const _now = _r ? (_r.t || 0) : 0;
  if (h._hpTxt === txt && h.hpTex) return;
  if (h.hpTex && h._hpTxt != null && h.hp > 0 && (_now - (h._hpT || 0)) < RUSH_V181_HP_THROTTLE && (_now - (h._hpT || 0)) >= 0) return;
  h._hpTxt = txt; h._hpT = _now;
  const x = h.hpCtx, W0 = RUSH_V181_HP_TEX_W, H0 = RUSH_V181_HP_TEX_H; x.clearRect(0, 0, W0, H0); x.textAlign = 'center'; x.textBaseline = 'middle';
  const fs = txt.length <= 1 ? 99 : txt.length === 2 ? 92 : txt.length === 3 ? 76 : 61;
  x.font = "900 " + fs + "px 'Jalnan', 'Fredoka', 'Arial Black', sans-serif";
  x.lineJoin = 'round';
  x.save(); x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 10 * (W0 / 512); x.shadowOffsetY = 3.5;
  x.lineWidth = fs * 0.20; x.strokeStyle = '#0a1b33'; x.strokeText(txt, W0 / 2, H0 / 2 + 3); x.restore();
  x.lineWidth = fs * 0.085; x.strokeStyle = '#0a1b33'; x.strokeText(txt, W0 / 2, H0 / 2 + 3);
  const g = x.createLinearGradient(0, H0 * 0.2, 0, H0 * 0.85); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e6efff');
  x.fillStyle = g; x.fillText(txt, W0 / 2, H0 / 2 + 3);
  if (h.hpTex) h.hpTex.needsUpdate = true;
}
/* v100(#55735): 오크통 보상/폭탄 아이콘 — 손그림 캔버스 낙서 폐기 → 저장소의 실제 3D 렌더 WebP + 네온 외곽선 */
const RUSH_ICON_ART = {
  weapon: 'assets/artpack/survival-aqua/sword.webp',      /* 무기 강화/획득 */
  squad:  'assets/brand/starter-knight.webp',            /* 영웅 분대 +N */
  pet:    'assets/artpack/mechanics/gold_pet.webp',      /* 펫 강화 +N */
  bomb:   'assets/artpack/mechanics/bomb_skull.webp'     /* 빨간 띠 폭탄 통 */
};
const _RUSH_ART = {}; /* path -> { img, ok, cbs: [] } */
function rushArtRec(path){
  if (!path) return null;
  let r = _RUSH_ART[path];
  if (!r) {
    r = _RUSH_ART[path] = { img: new Image(), ok: false, cbs: [] };
    r.img.onload = function(){ r.ok = true; const cbs = r.cbs.slice(); r.cbs.length = 0; for (let i = 0; i < cbs.length; i++) { try { cbs[i](); } catch (e) {} } };
    r.img.onerror = function(){ r.ok = false; };
    r.img.src = path;
  }
  return r;
}
function rushArtOnLoad(path, cb){ const r = rushArtRec(path); if (!r) return false; if (r.ok) return true; r.cbs.push(cb); return false; }
/* v100(#55738): 시작 시 무기 8종 + 보상/폭탄 아이콘 3D 이미지 전부 프리로드 → 빈 게이트 아이콘 0 */
function rushPreloadArt(){
  for (let i = 0; i < RUSH_WKEYS.length; i++) { const w = RUSH_WEAPONS[RUSH_WKEYS[i]]; if (w && w.art) rushArtRec(w.art); }
  Object.keys(RUSH_ICON_ART).forEach(k => rushArtRec(RUSH_ICON_ART[k]));
}
function rushSilhouette(img, size, color){
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  x.drawImage(img, 0, 0, size, size);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, size, size);
  return c;
}
const _RUSH_RW_TEX = {};
function rushRewardTex(rw){
  const key = 'v100_' + rw.kind + '_' + (rw.val || '');
  if (_RUSH_RW_TEX[key]) return _RUSH_RW_TEX[key];
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const artPath = RUSH_ICON_ART[rw.kind] || RUSH_ICON_ART.weapon;
  const rec = rushArtRec(artPath);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = arAnisoCap(); /* v153 병렬6: 8 하드코딩 → Math.min(4, maxAniso) */
  const paint = function(){
    x.clearRect(0, 0, 256, 256);
    const S = 168, ox = 128, oy = 108;
    /* v113(#57666): 촌스러운 네온 초록 외곽선 완전 삭제 → 외곽선 없는 깔끔한 3D 아이콘 + 부드러운 반투명 원형 뒷판(soft disc, 테두리 0) */
    x.save(); x.beginPath(); x.arc(ox, oy + 2, 92, 0, 6.2832); x.fillStyle = 'rgba(12, 26, 30, .52)'; x.fill(); x.restore();
    if (rec && rec.ok && rec.img.naturalWidth) {
      try { x.drawImage(rec.img, ox - S / 2, oy - S / 2, S, S); } catch (e) {}
    }
    /* 값 배지 — 분대 +1~3 / 펫 +N / 무기 ↑ (깔끔한 흰 1톤) */
    let badge = '';
    if (rw.kind === 'squad') badge = '+' + (rw.val || 1);
    else if (rw.kind === 'pet') badge = '+' + (rw.val || 1);
    else badge = '↑';
    x.font = "900 " + (rw.kind === 'weapon' ? 70 : 60) + "px 'Jalnan', 'Fredoka', 'Arial Black', sans-serif";
    x.lineWidth = 15; x.strokeStyle = 'rgba(8, 22, 26, .92)'; x.strokeText(badge, rw.kind === 'squad' ? 198 : 200, 202);
    x.fillStyle = '#FFFFFF'; x.fillText(badge, rw.kind === 'squad' ? 198 : 200, 202);
    t.needsUpdate = true;
  };
  paint();
  rushArtOnLoad(artPath, paint);
  _RUSH_RW_TEX[key] = t; return t;
}
/* v100(#55735): 폭탄 통 아이콘 — 3D 폭탄 렌더(bomb_skull.webp) + 빨간 네온 외곽선 + "폭탄" 라벨 */
const _RUSH_BOMB_TEX = {};
function rushBombTex(label){
  const key = label || 'bomb';
  if (_RUSH_BOMB_TEX[key]) return _RUSH_BOMB_TEX[key];
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const artPath = RUSH_ICON_ART.bomb; const rec = rushArtRec(artPath);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = arAnisoCap(); /* v153 병렬6: 8 하드코딩 → Math.min(4, maxAniso) */
  const paint = function(){
    x.clearRect(0, 0, 256, 256);
    const S = 176, ox = 128, oy = 106;
    /* v113(#57666): 빨간 네온 외곽선 삭제 — 부드러운 반투명 원형 뒷판(soft disc, 테두리 0) + 깔끔한 3D 폭탄 아이콘 */
    x.save(); x.beginPath(); x.arc(ox, oy + 2, 92, 0, 6.2832); x.fillStyle = 'rgba(60, 22, 16, .52)'; x.fill(); x.restore();
    if (rec && rec.ok && rec.img.naturalWidth) {
      try { x.drawImage(rec.img, ox - S / 2, oy - S / 2, S, S); } catch (e) {}
    }
    x.font = "900 56px 'Jalnan', 'Fredoka', 'Arial Black', sans-serif";
    x.lineWidth = 14; x.strokeStyle = 'rgba(30, 8, 4, .92)'; x.strokeText('폭탄', 128, 216);
    x.fillStyle = '#ffffff'; x.fillText('폭탄', 128, 216);
    t.needsUpdate = true;
  };
  paint();
  rushArtOnLoad(artPath, paint);
  _RUSH_BOMB_TEX[key] = t; return t;
}
function rushMakeOakBarrel(x, halfLen, hp, reward, opt){
  const R = AR.rush; const g = new THREE.Group(); g.position.set(x, 0, RUSH_SPAWN_Z);
  const rad = (opt && opt.rad) || 0.94, len = halfLen * 2; const bomb = !!(opt && opt.bomb);
  const woodMat = new THREE.MeshStandardMaterial({ map: rushOakTex(), color: bomb ? 0xffc2a4 : 0xffffff, roughness: 0.66, metalness: 0.02, envMapIntensity: 0.4 });
  /* v181 병렬2: 통 몸통+뚜껑 3메시 · 쇠 테두리 3~5메시(통당 9 드로우콜 · 1948 tris) → 같은 치수 병합 지오 2메시(통당 5 드로우콜 · 864 tris · 지오/재질 캐시 공유) */
  const bandMat = new THREE.MeshStandardMaterial({ color: bomb ? 0xff1a0a : 0x59657a, metalness: bomb ? 0.45 : 0.85, roughness: 0.32, emissive: bomb ? 0xff2400 : 0x0c1420, emissiveIntensity: bomb ? 1.15 : 0.35 });
  const _og = rush181OakGeos(rad, halfLen, bomb);
  const body = new THREE.Mesh(_og.wood, woodMat); body.castShadow = true; body.receiveShadow = true; g.add(body);
  const bands = new THREE.Mesh(_og.band, bandMat); g.add(bands);
  /* HP 캔버스·숫자판 — 정면 초대형 흰 숫자 */
  const hc = document.createElement('canvas'); hc.width = RUSH_V181_HP_TEX_W; hc.height = RUSH_V181_HP_TEX_H; const hx = hc.getContext('2d');
  const hpTex = new THREE.CanvasTexture(hc); hpTex.encoding = THREE.sRGBEncoding;
  try { const rr = W.renderer; const mx = (rr && rr.capabilities && rr.capabilities.getMaxAnisotropy) ? rr.capabilities.getMaxAnisotropy() : 4; hpTex.anisotropy = Math.max(4, Math.min(16, mx)); } catch (e) {}
  hpTex.magFilter = THREE.LinearFilter; hpTex.minFilter = THREE.LinearMipmapLinearFilter;
  const hpMat = new THREE.MeshBasicMaterial({ map: hpTex, transparent: true, depthWrite: false, toneMapped: false });
  const pw = Math.min(len * 0.80, 3.2), ph = pw * 0.5;
  const hpPlane = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), hpMat); hpPlane.position.set(0, rad * 0.90, rad + 0.16); hpPlane.renderOrder = 8; g.add(hpPlane);
  /* 보상 아이콘: 통 위 둥둥 + 네온 초록 외곽선 글로우 (폭탄 통은 빨간 띠 + 폭발 아이콘) */
  const rwTex = bomb ? rushBombTex() : rushRewardTex(reward);
  const _iw = rad * 2 + 1.52; /* v99: 게이트 숫자판 위로 떠 보이게 더 높이 */
  /* v165: 보상 아이콘 글로우 → 3D 다면체 발광 · 아이콘 → 캔버스 텍스처 3D 판(숫자판과 동일) */
  const halo = rush3dGlow(bomb ? 0xff4a22 : 0x54ff32, bomb ? 0.18 : 0.16, bomb ? 0.86 : 0.82, { y: _iw - 0.02, z: -0.04, parent: g });
  const icon = rush3dIcon(rwTex, bomb ? 1.86 : 1.72, { y: _iw, z: 0.02, parent: g, renderOrder: 9 });
  R.scene.add(g);
  const h = { kind: 'oak', bomb: bomb, x: x, z: RUSH_SPAWN_Z, halfLen: halfLen, halfW: halfLen, rad: rad, hp: hp, maxHp: hp, alive: true, passed: false, hitT: 0, hitFxT: 0, group: g, hpCanvas: hc, hpCtx: hx, hpTex: hpTex, hpMat: hpMat, hpPlane: hpPlane, icon: icon, halo: halo, reward: reward, iconBaseY: _iw, bob: Math.random() * 6.28 };
  rushHpDraw(h);
  R.hazards.push(h); return h;
}
function rushBarrelRewardFor(tier, rng, R){
  const roll = rng();
  const _s1 = !!R && rushV164S1(R.stage); /* v164(44298): S.1 오크통 보상도 +1/+2 · 강화 +1 로 완만하게 */
  if (tier === 0) { if (roll < 0.45) return { kind: 'squad', val: 1 }; if (roll < 0.80) return { kind: 'pet', val: 1 }; return { kind: 'squad', val: _s1 ? 1 : 2 }; }
  if (roll < 0.34) return _s1 ? { kind: 'pet', val: 1 } : { kind: 'weapon', val: 1 }; /* v164(44298): S.1 은 무기 진화 없이(목표 티어 1) 강화 +1 */
  if (roll < 0.72) return { kind: 'squad', val: _s1 ? 2 : 3 };
  return { kind: 'pet', val: _s1 ? 1 : 2 };
}
function spawnBarrelRow(it){
  const R = AR.rush; const stage = R.stage; const rng = R.rng || Math.random;
  const first = it.kind === 'reward';
  const bombRow = !!it.bomb; /* v100(#55629): 빨간 띠 폭탄 통 행 — 줄 안 일부가 폭탄 통 */
  /* v100(#55807): 소시지처럼 가로로 늘리지 않는다 — 뚱뚱한 자연 통 비율(길이:지름 ≈ 1.15:1) 고정 + 통 사이 약간의 간격으로 2~3통 나란히 */
  const radB = 0.94, lenB = radB * 2 * 1.15, hlB = lenB / 2;
  /* v173(#71511): 중복 드럼통 컬링 — S.2~4 은 항상 2통, 3통은 S.5+ 에서만(35~40%) — 통 1개당 9~11 메시·라테+토러스 삼각형 부담 축소 */
  const n = first ? 2 : (stage >= 5 && rng() < (bombRow ? 0.35 : 0.40) ? 3 : 2);
  const gapB = n === 3 ? 0.42 : 0.52;
  const rowW = n * lenB + (n - 1) * gapB;
  const dart = rushSquadDps(R);
  const lowCap = Math.max(24, Math.round(dart * 2.2)), highCap = Math.max(60, Math.round(dart * 7.3)); /* v160: 고정 캡(22/90+) → 실전 DPS 비례 — 낮은 통 1.4~2.6초 · 대박 통 5.5~9.5초 유지 */
  let tiers = [];
  if (first) tiers = [0, 0];
  else if (n === 2) tiers = rng() < 0.5 ? [0, 1] : [1, 0]; /* 낮은 HP 빠른 보상 vs 높은 HP 대박 통 동시 선택 */
  else { tiers = [0, 1, 1]; for (let i = tiers.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = tiers[i]; tiers[i] = tiers[j]; tiers[j] = t; } }
  const bombIdx = bombRow ? (n === 2 ? (rng() < 0.5 ? 0 : 1) : [0, 1, 2][Math.floor(rng() * 3)]) : -1;
  for (let i = 0; i < n; i++) {
    const cx = -rowW / 2 + hlB + i * (lenB + gapB);
    const hl = hlB;
    if (i === bombIdx) {
      const bhp = clamp(Math.round(dart * rnd(0.75, 1.15)), 6, lowCap);
      rushMakeOakBarrel(cx, hl, bhp, null, { rad: radB, bomb: true });
      continue;
    }
    let hp, reward;
    if (first) {
      hp = i === 0 ? 7 : 11; /* v100(#55629): 시작 직후 쉬운 오크통 HP 7~11 — 첫 무기/동료 */
      reward = i === 0 ? { kind: 'pet', val: 1 } : { kind: 'squad', val: 2 }; /* v143 — 1스테이지 첫 통은 강화(진화는 게이트에서 확정) */
    } else if (tiers[i] === 0) {
      hp = clamp(Math.round(dart * rnd(1.4, 2.6)), 9, lowCap); reward = rushBarrelRewardFor(0, rng, R);
    } else {
      hp = clamp(Math.round(dart * rnd(5.5, 9.5)), 55, highCap); reward = rushBarrelRewardFor(1, rng, R);
    }
    rushMakeOakBarrel(cx, hl, hp, reward, { rad: radB });
  }
}
function rushHitOak(h, b){
  const R = AR.rush; if (!h.alive) return;
  const dmg = b.dmg || 1;
  h.hp = Math.max(0, h.hp - dmg); h.hitT = 0.12;
  rushHpDraw(h);
  /* 짧은 흰 플래시 + 주황 불꽃 + 나무 파편 4~6개 (0.07s 스로틀 — 다중 줄기 폭주 방지) */
  if (R.fx && (h.hitFxT || 0) <= 0) {
    h.hitFxT = 0.07;
    const hx = clamp(b.x != null ? b.x : h.x, h.x - h.halfLen + 0.25, h.x + h.halfLen - 0.25), hy = (b.y != null ? b.y : 1.0) + 0.06, hz = h.z + (h.rad || 0.9);
    R.fx.burst(hx, hy, hz, { color: 0xffffff, count: 2, speed: 1.5, up: 0.9, size: 0.85, life: 0.11, tex: 'star_01' });
    R.fx.burst(hx, hy, hz, { color: 0xfff6d8, count: 2, speed: 1.6, up: 1.0, size: 0.62, life: 0.12, tex: 'glow' });
    R.fx.burst(hx, hy, hz, { color: 0xff9a3c, count: 5, speed: 3.0, up: 2.4, size: 0.42, life: 0.3, tex: 'flame_02' });
    R.fx.burst(hx, hy, hz, { color: 0xffe066, count: 3, speed: 2.4, up: 2.0, size: 0.26, life: 0.22, tex: 'spark_01' });
    R.fx.burst(hx, hy, hz, { color: Math.random() < 0.5 ? 0xe0a866 : 0x9a5a24, count: 6, speed: 2.8, up: 3.6, size: 0.3, life: 0.5, tex: 'circle_03', grav: 12 });
  }
  if ((h.floatT || 0) <= 0) { h.floatT = 0.26; try { if (D.UI && D.UI.floatTextWorld && R.cam) D.UI.floatTextWorld('-' + Math.round(dmg), clamp(b.x != null ? b.x : h.x, h.x - h.halfLen + 0.4, h.x + h.halfLen - 0.4), 2.15, h.z - 0.4, '#fff3c4', R.cam, { dur: 0.36 }); } catch (e) {} }
  try { Sfx().hit && Sfx().hit(false); } catch (er) {}
  if (h.hp <= 0) { if (h.bomb) detonateBombBarrel(h); else shatterOak(h, true); }
}
/* v108(#56344): 연쇄 도미노 예약 — 중복 방지 · 큐 순번+거리 기반 0.06~0.23s 미세 지연으로 도미노처럼 차례로 터진다 */
function rushQueueBombChain(R, h){
  if (!R || !h || !R.hazards) return { queued: 0, oaks: 0, barriers: 0 };
  let queued = 0, oaks = 0, barriers = 0;
  const baseIdx = R.chain ? R.chain.length : 0;
  for (const o of R.hazards) {
    if (o === h || !o.alive) continue;
    const d = Math.hypot(o.x - h.x, o.z - h.z);
    if (o.kind === 'oak' && o.bomb && d <= RUSH_BOMB_CHAIN) {
      if (!R.chain) R.chain = [];
      if (R.chain.some(c => c.h === o)) continue;
      const idx = Math.max(0, R.chain.length - baseIdx);
      R.chain.push({ h: o, t: v108RushChainDelay(idx, d) });
      queued++;
    } else if (o.kind === 'oak' && !o.bomb && d <= RUSH_BOMB_OAK_R) { shatterOak(o, true); oaks++; }
    else if (o.kind === 'barrier' && d <= RUSH_BOMB_BARRIER_R) { o.hp -= RUSH_BOMB_BARRIER_DMG; o.hitT = 0.12; barriers++; if (o.hp <= 0) breakBarrier(o); }
  }
  return { queued: queued, oaks: oaks, barriers: barriers };
}
/* v100(#55629): 빨간 띠 폭탄 통 — HP 0 이면 반경 9.6m 졸개 전체 연쇄 폭파 + 주황/노랑 파편 버스트 + 보너스 콤보/코인
   v108(#56344): 연쇄 시퀀스(×N!) POP · 시퀀스 보너스 코인/점수 · 도미노 지연 · 히트스톱 세기 강화 */
function detonateBombBarrel(h){
  const R = AR.rush; if (!h || !h.alive) return;
  h.alive = false; h.group.visible = false; R.barrelsExploded = (R.barrelsExploded || 0) + 1; R.bombsExploded = (R.bombsExploded || 0) + 1;
  /* v108: 연쇄 시퀀스 — 1.1초 안에 이어 터지면 ×2, ×3… 로 카운트 */
  R.bombSeqN = ((R.bombSeqT || 0) > 0 ? (R.bombSeqN || 0) : 0) + 1; R.bombSeqT = 1.1;
  const seqN = R.bombSeqN;
  R.hitstop = Math.max(R.hitstop || 0, 0.09 + Math.min(0.08, (seqN - 1) * 0.02));
  R.gateFlash = Math.max(R.gateFlash || 0, 0.5); R.gateFlashCol = '#ffb24a';
  const rad = RUSH_BOMB_RADIUS;
  if (R.fx) {
    rush144Shock(R, h.x, h.z, { color: 0xfff3a8, r0: 0.5, r1: rad, life: 0.5, opacity: 1 });
    rush144Shock(R, h.x, h.z, { color: 0xff8a2e, r0: 0.3, r1: rad * 0.6, life: 0.38, opacity: 0.95 });
    rush144Shock(R, h.x, h.z, { color: 0xffffff, r0: 0.2, r1: 3.2, life: 0.2, opacity: 0.95 });
    R.fx.burst(h.x, h.rad + 0.2, h.z + 0.15, { color: 0xff7a2e, count: 34, speed: 6.4, up: 4.2, size: 0.52, life: 0.6, tex: 'flame_02' });
    R.fx.burst(h.x, h.rad + 0.3, h.z + 0.15, { color: 0xffe066, count: 26, speed: 5.4, up: 3.8, size: 0.42, life: 0.55, tex: 'star_01' });
    R.fx.burst(h.x, h.rad + 0.4, h.z + 0.15, { color: 0xffc23a, count: 20, speed: 6.6, up: 5.6, size: 0.34, life: 0.8, tex: 'circle_03', grav: 14 });
    R.fx.burst(h.x, h.rad + 0.4, h.z + 0.15, { color: 0xff8a2e, count: 16, speed: 5.4, up: 5.0, size: 0.3, life: 0.75, tex: 'circle_03', grav: 15 });
    R.fx.burst(h.x, h.rad + 0.3, h.z + 0.15, { color: 0xffffff, count: 10, speed: 3.4, up: 3.0, size: 0.34, life: 0.2, tex: 'glow' });
    if (seqN >= 2) { /* 연쇄가 이어질수록 금-주황 교대 충격파 한 겹 더 */
      rush144Shock(R, h.x, h.z, { color: seqN % 2 ? 0xffd23a : 0xff6a4a, r0: 0.4, r1: rad * 0.85, life: 0.44, opacity: 0.92 });
      R.fx.burst(h.x, h.rad + 0.5, h.z + 0.15, { color: 0xffffff, count: 10, speed: 4.6, up: 3.6, size: 0.3, life: 0.35, tex: 'spark_01' });
    }
  }
  let k = 0;
  try { if (R.scene) arcadeLpBurst(R.scene, h.x, h.rad + 0.2, h.z + 0.2, 0xffb24a, 8); } catch (e) {}
  for (const e of R.enemies) { if (!e.alive) continue; if (Math.hypot(e.x - h.x, e.z - h.z) <= rad) { rushKillEnemy(e, 30, 0xffb24a); k++; } }
  rushQueueBombChain(R, h);
  if (R.boss && R.boss.alive && Math.hypot(R.boss.x - h.x, R.boss.z - h.z) <= rad + 2.2) rushHitBoss({ dmg: Math.max(2, Math.round(R.boss.maxHp * 0.03)), col: 0xffb24a, x: h.x, z: h.z });
  if (k > 0) { R.bombKills = (R.bombKills || 0) + k; R.combo = (R.combo || 0) + Math.min(10, k); R.comboT = Math.max(R.comboT || 0, 2.4); R.bestCombo = Math.max(R.bestCombo || 0, R.combo); }
  const seqCoins = seqN > 1 ? (seqN - 1) * 2 : 0;
  const gained = 6 + k * 3 + seqCoins;
  R.bombCoins = (R.bombCoins || 0) + gained;
  R.score += 60 + k * 15 + (seqN - 1) * 20;
  if (seqN >= 2) {
    arcadeFloat('연쇄 ×' + seqN + '! ' + (k > 0 ? (k + '킬 ') : '') + '+' + gained + '코인', '#ffb24a', true);
    rushPop('연쇄 ×' + seqN + '!', (k > 0 ? k + '킬 ' : '도미노 ') + '+' + gained + '코인', 'boom', h.x, 1.8, h.z);
  } else {
    arcadeFloat(k > 0 ? ('연쇄 폭파! ' + k + '킬 +' + gained + '코인') : '폭탄 통 폭발!', '#ffb24a', true);
    if (k > 0) rushPop('연쇄 폭파!', k + '킬 +' + gained + '코인', 'boom', h.x, 1.8, h.z);
  }
  try { Sfx().boom && Sfx().boom(); if ((k >= 6 || seqN >= 3) && Sfx().jingleJackpot) Sfx().jingleJackpot(); } catch (e) {}
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([40, 30, 60]); } catch (e) {}
}
function shatterOak(h, rewarded){
  const R = AR.rush; if (!h || !h.alive) return; if (h.bomb) { detonateBombBarrel(h); return; }
  h.alive = false; h.group.visible = false; R.barrelsExploded = (R.barrelsExploded || 0) + 1;
  const iy = h.iconBaseY;
  if (rewarded && h.reward) {
    R.score += 30;
    const rw = h.reward;
    /* 보상 아이콘이 분대로 쑥 흡수 — 3D 아이콘 판 + 3D 발광(빌보드 0) */
    const sp = rush3dIcon(rushRewardTex(rw), 1.78, { x: h.x, y: iy, z: h.z + 0.1, renderOrder: 10 }); R.scene.add(sp);
    const hsp = rush3dGlow(0x5dff3a, 0.16, 0.82, { x: h.x, y: iy, z: h.z + 0.1, renderOrder: 9, own: true }); R.scene.add(hsp);
    if (!R.rewardFlyers) R.rewardFlyers = [];
    R.rewardFlyers.push({ sp: sp, halo: hsp, t: 0, dur: 0.34, sx: h.x, sy: iy, sz: h.z + 0.1, rw: rw });
    /* 통 깨짐: 나무 파편 + 주황 불꽃 + 흰 플래시 */
    if (R.fx) {
      R.fx.burst(h.x, h.rad, h.z + 0.25, { color: 0xff8a2e, count: 12, speed: 4.4, up: 3.2, size: 0.44, life: 0.42, tex: 'flame_02' });
      R.fx.burst(h.x, h.rad, h.z + 0.25, { color: 0xffe066, count: 8, speed: 3.4, up: 2.8, size: 0.32, life: 0.38, tex: 'star_01' });
      R.fx.burst(h.x, h.rad, h.z + 0.25, { color: 0xffffff, count: 5, speed: 2.4, up: 2.0, size: 0.36, life: 0.16, tex: 'glow' });
      R.fx.burst(h.x, h.rad + 0.2, h.z + 0.25, { color: 0xd69a58, count: 14, speed: 4.2, up: 4.6, size: 0.32, life: 0.62, tex: 'circle_03', grav: 12 });
      R.fx.burst(h.x, h.rad + 0.2, h.z + 0.25, { color: 0x9a5a24, count: 8, speed: 3.2, up: 3.8, size: 0.26, life: 0.55, tex: 'circle_03', grav: 13 });
      rush144Shock(R, h.x, h.z + 0.25, { color: 0xffb24a, r0: 0.4, r1: h.halfLen + 1.6, life: 0.34, opacity: 0.95 });
    }
    R.hitstop = Math.max(R.hitstop || 0, 0.04);
    try { arcadeLpBurst(R.scene, h.x, h.rad + 0.1, h.z + 0.25, 0xffb24a, 6); } catch (e) {}
    try { Sfx().boom && Sfx().boom(); } catch (e) {}
  } else {
    if (R.fx) { R.fx.burst(h.x, h.rad, h.z + 0.25, { color: 0xd69a58, count: 10, speed: 3.6, up: 3.6, size: 0.3, life: 0.5, tex: 'circle_03', grav: 12 }); R.fx.burst(h.x, h.rad, h.z + 0.25, { color: 0xf2ead8, count: 6, speed: 2.2, up: 2.0, size: 0.28, life: 0.36, tex: 'smoke_03' }); }
    arcadeFloat('오크통 충돌! 보상 놓침', '#ffb24a', true);
    /* v113(#57677): 원인 표기 + 짧은 히트스톱 + 붉은 비네트 + 0.8초 무적 */
    R.overCause = '오크통 충돌!'; R.hitstop = Math.max(R.hitstop || 0, 0.05); R.redFlash = RUSH_RED_CAP; R.invulnT = Math.max(R.invulnT || 0, 0.8);
    try { Sfx().thud && Sfx().thud(); } catch (e) {}
  }
}
function rushApplyBarrelReward(R, rw){
  if (!R || R.over) return;
  const before = R.squadN;
  if (rw.kind === 'squad') {
    const _grB = rushGateApplySquadStaged(R.squadN, 'add', rw.val || 1, 0, false, R.stage); R.squadN = _grB.after; R.bestSquad = Math.max(R.bestSquad, R.squadN); R.lv = Math.min(30, (R.lv || 1) + 1);
    const _visCapB = rush182SquadVisCap() + 1; const b0 = Math.min(before, _visCapB); for (let qi = b0; qi < Math.min(R.squadN, _visCapB); qi++) { const q = R.squadPool[qi]; if (q) { q.popT = 1; q.popDelay = 0.02 + (qi - b0) * 0.04; } }
    R.squadPulseT = RUSH_SQUAD_PULSE_DUR * 0.7; rushHudSquadPop(false); R.rushRateT = Math.max(R.rushRateT || 0, RUSH_RATE_PULSE_DUR * 0.7); if (R.fireCd > 0.02) R.fireCd = 0.02; /* v120: 오크통 분대 보상도 같은 팽창 펄스·HUD 숫자 팝 · v127: 연사 펄스 */
    arcadeFloat('분대 +' + (rw.val || 1) + '!  ' + before + ' → ' + R.squadN, '#ffe066', true);
    rushPop('+' + (rw.val || 1), '분대 ' + before + ' → ' + R.squadN, 'levelup', R.squadX, 1.9, 0.4);
    try { Sfx().gateGood && Sfx().gateGood(); } catch (e) {}
    rushAddOd(R, 14);
  } else if (rw.kind === 'weapon') {
    /* v143 — 보상 통 무기 = 다음 티어로 진화(이미 최고 티어면 각성 강화) */
    const nx = rushEvolveNextKey(R);
    rushEvolveRush(R, { kind: 'evolve', wid: nx, awaken: !nx });
    try { Sfx().gateGood && Sfx().gateGood(); } catch (e) {}
    rushAddOd(R, 20);
  } else {
    const add = rw.val || 2; R.lv = Math.min(30, (R.lv || 1) + add);
    arcadeFloat('펫 강화! 화력 Lv.' + R.lv + ' (+' + add + ')', '#7fe0ff', true);
    if (R.fx) R.fx.burst(R.squadX, 1.4, 0.3, { color: 0x7fe0ff, count: 22, speed: 3.8, up: 2.6, size: 0.38, life: 0.55, tex: 'star_01' });
    try { Sfx().gemChime && Sfx().gemChime(5); } catch (e) {}
    rushAddOd(R, 14);
  }
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([18, 26, 26]); } catch (e) {}
}
function spawnHazardRow(it){
  const R = AR.rush; const cfg = R.cfg; const stage = R.stage; const rng = R.rng || Math.random;
  const prog = clamp(((it.A != null ? it.A : it.s + 60)) / cfg.length, 0, 1);
  const hpB = Math.max(3, Math.round(3 + stage * 0.55 + prog * 5));
  if (it.kind === 'saw') {
    spawnSawRow(it);
    return;
  } else if (it.kind === 'barrel' || it.kind === 'reward') {
    spawnBarrelRow(it);
  } else if (it.kind === 'barrier') {
    if (stage >= 3 && rng() < 0.28) { rushMakeBarrier(0, 4.35, hpB + 2); }
    else {
      const gapX = [-2.8, 0, 2.8][Math.floor(rng() * 3)]; const gw = 1.35;
      const lx0 = -4.5, lx1 = gapX - gw, rx0 = gapX + gw, rx1 = 4.5;
      if (lx1 - lx0 > 1.2) rushMakeBarrier(Math.round((lx0 + lx1) * 50) / 100, Math.round((lx1 - lx0) * 50) / 100, hpB);
      if (rx1 - rx0 > 1.2) rushMakeBarrier(Math.round((rx0 + rx1) * 50) / 100, Math.round((rx1 - rx0) * 50) / 100, hpB);
    }
  } else {
    const side = rng() < 0.5 ? -1 : 1;
    rushMakeBarrier(side * 3.0, 1.55, hpB);
    rushMakeBarrel(-side * (1.6 + rng() * 1.6));
  }
  /* v98(#55516): 계획표 z0 로 스폰 위치 보정 — 방금 만든 장애물만 이동 */
  const _hz = (it.z0 != null ? it.z0 : RUSH_SPAWN_Z);
  if (_hz !== RUSH_SPAWN_Z) { for (let k = R.hazards.length - 1; k >= 0; k--) { const h = R.hazards[k]; if (h.z !== RUSH_SPAWN_Z) break; h.z = _hz; h.group.position.z = _hz; } }
}
function rushSpawnDue(){
  const R = AR.rush; if (!R.plan) return;
  while (R.planIdx < R.plan.length && R.plan[R.planIdx].s <= R.traveled) {
    const it = R.plan[R.planIdx++];
    if (it.type === 'gate') { spawnGateRow(it); /* v98(#55516): 스폰 z 는 계획표 z0 — 첫 게이트 3.5초 도착, 이후 타이트 간격 */ }
    else if (it.type === 'event') spawnRushEvent(it);
    else spawnHazardRow(it);
  }
}
/* ================================================================ v88 — 팡팡 러시! OVERDRIVE (게이트 연속 획득·처치 게이지 → 6초 황금 탄막) */
const RUSH_OD_DUR = 6, RUSH_OD_NEED = 100;
function rushStartOd(R){
  R.odT = RUSH_OD_DUR; R.od = 0; R.odCount = (R.odCount || 0) + 1;
  const lx = R.squadX || 0;
  if (R.fx) { rush144Shock(R, lx, 0.3, { color: 0xffd23a, r0: 0.5, r1: 6.4, life: 0.6, opacity: 1 }); rush144Shock(R, lx, 0.25, { color: 0xfff3a8, r0: 0.3, r1: 3.4, life: 0.42, opacity: 0.95 }); R.fx.burst(lx, 1.4, 0.2, { color: 0xffe066, count: 36, speed: 5.2, up: 3.4, size: 0.4, life: 0.8, tex: 'star_01' }); }
  arcadeFloat('+1줄기!', '#ffe066', true); /* v117(#58334): 상단 중복 OVERDRIVE! 텍스트 배너 제거 — 하단 OVERDRIVE! 게이지 1개로 통일 */
  try { const Sf = Sfx(); if (!(Sf.overdrive && Sf.overdrive())) { if (Sf.jingleJackpot) Sf.jingleJackpot(); if (Sf.victory) Sf.victory(); } } catch (e) {} /* v135: 오버드라이브 전용 레이어드 사운드(없으면 기존 징글 폴백) */
  try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('ult', { src: 'rush.od' }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([24, 30, 40]); } catch (e) {}
}
function rushAddOd(R, n){
  if (!R || R.over || R.odT > 0) return;
  R.od = Math.min(RUSH_OD_NEED, (R.od || 0) + (n || 0));
  if (R.od >= RUSH_OD_NEED) rushStartOd(R);
}
function rushOdAura(R){
  if (R.odAura) return R.odAura;
  try {
    /* v179(44671): 발밑 금색 Additive 토러스 링(밝은 돌바닥에서 흰 원으로 포화 → '이중 흰 원 링' 제보) 폐지
       → 3D 은은한 둥근 접지 그림자(비가산 · 짙은 갈색 0.2)로 교체. OVERDRIVE 중에만 부드럽게 깔린다. */
    const g = new THREE.Mesh(new THREE.CircleGeometry(0.92, 28), new THREE.MeshBasicMaterial({ color: 0x1a1208, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }));
    g.rotation.x = -Math.PI / 2; g.position.set(0, 0.035, 0.72); g.visible = false; g.renderOrder = 2; g.userData.rush179SoftShadow = true; R.scene.add(g); R.odAura = g;
  } catch (e) {}
  return R.odAura;
}
function rushStartLv(stage){ /* v94(?v=94 밸런스): 스테이지별 시작 화력 하한 — 시작 레벨 = 스테이지(최대 30)
  v142(#63659 승철님 "러시도 처음엔 약하게 시작해야하고"): 시작 레벨을 스테이지 절반(올림)으로 낮춘다 —
  S.1=1 · S.5=3 · S.10=5 · S.30=15. 초반엔 얇게 시작해 게이트(+ · × · 무기)를 지날수록 눈앞에서 불어나는
  체감 커브를 어느 스테이지에서도 유지한다. (시작 연사·줄기 스펙 자체는 rushVolleySpec 그대로) */
  return Math.min(30, Math.max(1, Math.ceil((stage | 0) / 2)));
}
/* ================================================================ v182 — 실기기 <10fps 근본 수술 (모바일 SkinnedMesh 극단 감축 · DPR 1.0 고정 · perfTier 자동 경량화)
   실기기 #72644·#72663 "언제 안끊어지는거야" · #72701 "10프레임도 안나오는.끊어짐" → 갤럭시 실측 경로:
   ① 모바일 SkinnedMesh 49~72개(분대 28 + 적 20~40 + 리더 + 보스)가 매 프레임 CPU 뼈대(skeleton.update)·boneTexture 갱신
      → 분대 표시 28→12 · 동시 적 56→36(보스 호위 48→30) · 적/보스 mixer 10Hz 스로틀 · 먼 적(z<-28) 정지 자세.
   ② 모바일 DPR 1.0 고정(low/mid/high 무관) — 412×915×1.5²=84.7만 → ×1.0²=37.7만 픽셀(픽셀 면적 −56%). 하한 1.0 계약 유지.
   ③ rAF 프레임 시간 22ms 초과 누적 시 perfTier 0→1→2 자동 상승: 파티클 50%→25% · 장식 IM 시야 축소 · 비필수 회전/바운스 생략. */
const RUSH_V182_MOBILE_SQUAD_VIS_CAP = 12;   /* 모바일 분대 표시 상한 — 28→12 (R.squadN 표기·전투력은 100% 그대로) */
const RUSH_V182_MOBILE_ENEMY_CAP = 36;       /* 모바일 동시 적 상한 — 56→36 */
const RUSH_V182_MOBILE_ESCORT_CAP = 30;      /* 모바일 보스 호위 상한 — 48→30 */
const RUSH_V182_ENEMY_ANIM_STEP = 0.1;       /* 모바일 적·보스 mixer 갱신 10Hz */
const RUSH_V182_FAR_Z = -28;                 /* 이보다 먼 적(스폰 대기열)은 정지 자세 — mixer·바운스 0 */
const RUSH_V182_MOBILE_DPR = 1.0;            /* 모바일 DPR 1.0 고정 (v185: 절약(low) 등급 전용 하한) */
/* ================================================================ v185 병렬 1 — 그래픽 선명도·질감 복원 (60fps 유지)
   승철님 "미니게임 이제 부드러워졌는데 그래픽이 구려졌어" · #73365 "그래픽 높음인데 왜 낮음으로 보이지"
   v182~v184 가 모바일(isMobile)만으로 DPR 1.0 고정 · 그림자 OFF · 분대 12명 캡을 강제해
   사용자가 고른 '높음' 설정까지 무시하던 것을 화질 등급(W.qualityMode) 기준으로 분리한다.
     · low  = 절약      → DPR 1.0 · 기존 v182/v183 초경량 상한 그대로 (60fps 우선)
     · auto·mid = 자동/보통 → DPR 상한 1.5 · 35fps 미만 지속 저프레임에서만 1.25 로 한 단계 강등(1.0 바닥 추락 0)
     · high = 높음      → 모바일 강제 하향 우회 · DPR min(devicePixelRatio, 2.0) · 저프레임 시 1.5 · 분대/적 상한 상향
   금기 유지: has() 0건 · backdrop-filter blur 0 · text-stroke 0 · 무거운 drop-shadow 남발 0 */
const RUSH_V185_DPR_STD_CAP = 1.5;           /* 자동·보통 DPR 상한 */
const RUSH_V185_DPR_STD_SLOW = 1.25;         /* 자동 저프레임(<35fps) 강등 상한 — 1.0 바닥 추락 금지 */
const RUSH_V185_DPR_HIGH_CAP = 2.0;          /* 높음 DPR 상한 (min(devicePixelRatio, 2.0)) */
const RUSH_V185_DPR_HIGH_FLOOR = 1.75;       /* 높음 최소 선명선(기기 DPR 이 더 낮으면 기기값) */
const RUSH_V185_DPR_HIGH_SLOW = 1.5;         /* 높음 저프레임 강등 상한 */
const RUSH_V185_DPR_LOW = 1.0;               /* 절약 DPR 1.0 */
const RUSH_V185_SLOW_FPS = 35;               /* 저프레임 판정(35fps 미만) */
const RUSH_V185_HIGH_SQUAD_VIS_CAP = 24;     /* 높음: 분대 표시 상한 12→24 (R.squadN·화력은 그대로) */
const RUSH_V185_HIGH_ENEMY_CAP = 44;         /* 높음: 동시 적 상한 36→44 */
const RUSH_V185_HIGH_ESCORT_CAP = 36;        /* 높음: 보스 호위 상한 30→36 */
const RUSH_V185_HIGH_SV_ENEMY_CAP = 48;      /* 높음: 몬스터 웨이브 모바일 적 상한 32→48 */
const RUSH_V185_CONTACT_MAX = 96;            /* 접지 그림자 InstancedMesh 1콜 상한 */
var _RUSH185_DPR = { slow: false, fast: 0 };
function rush185GfxProfile(){
  try {
    var m = W && W.qualityMode;
    if (m === 'high') return 'high';
    if (m === 'low' || m === 'ultra') return 'low';
    if (m === 'auto' || m === 'mid') return 'std';
    if (W && (W.quality === 'low' || W.quality === 'ultra')) return 'low';
    return 'std';
  } catch (e) { return 'std'; }
}
function rush185RawDpr(){ try { var d = +window.devicePixelRatio || 0; return d > 0 ? d : 1; } catch (e) { return 1; } }
function rush185DprCap(){
  const p = rush185GfxProfile(); const raw = rush185RawDpr(); const slow = !!_RUSH185_DPR.slow;
  if (p === 'low') return RUSH_V185_DPR_LOW;
  if (p === 'high') return Math.max(1.0, Math.min(raw, slow ? RUSH_V185_DPR_HIGH_SLOW : RUSH_V185_DPR_HIGH_CAP));
  return Math.max(1.0, Math.min(raw, slow ? RUSH_V185_DPR_STD_SLOW : RUSH_V185_DPR_STD_CAP));
}
function rush185DprFloor(cap){
  const p = rush185GfxProfile(); const c = +cap || 1;
  if (p === 'low') return RUSH_V185_DPR_LOW;
  if (p === 'high') return Math.min(c, RUSH_V185_DPR_HIGH_FLOOR, Math.max(RUSH_V185_DPR_HIGH_SLOW, c));
  return Math.min(c, RUSH_V185_DPR_STD_SLOW);
}
function rush185DprObserve(){
  try {
    const P = _RUSH182_PERF; if (!P || !(P.frames >= 10)) return;
    const ms = P.ms || 16.7;
    if (ms >= 1000 / RUSH_V185_SLOW_FPS) { _RUSH185_DPR.slow = true; _RUSH185_DPR.fast = 0; }
    else if (ms <= 20) { _RUSH185_DPR.fast++; if (_RUSH185_DPR.fast >= 45) _RUSH185_DPR.slow = false; }
    else _RUSH185_DPR.fast = 0;
  } catch (e) {}
}
/* 모바일 미니게임(러시·서바이벌) DPR — v185: 등급별 상한 + 35fps 미만에서만 한 단계 강등 */
function rush185DprTick(){
  try {
    rush185DprObserve();
    if (!rush182Mobile()) return 0;
    const cap = rush185DprCap();
    W.arcadeMaxDpr = cap; W.arcadeMinDpr = rush185DprFloor(cap);
    const rr = W.renderer;
    if (rr && typeof rr.setPixelRatio === 'function' && typeof rr.getPixelRatio === 'function') {
      const cur = +rr.getPixelRatio() || 0;
      if (Math.abs(cur - cap) > 0.02) rr.setPixelRatio(cap);
    }
    return cap;
  } catch (e) { return 0; }
}
function rush185StartDpr(R){
  try {
    const p = rush185GfxProfile(); const cap = Math.min(rush185RawDpr(), p === 'high' ? RUSH_V185_DPR_HIGH_CAP : (p === 'low' ? RUSH_V185_DPR_LOW : RUSH_V185_DPR_STD_CAP));
    _RUSH185_DPR.slow = false; _RUSH185_DPR.fast = 0;
    W.arcadeMaxDpr = cap; W.arcadeMinDpr = rush185DprFloor(cap);
    const rr = W.renderer;
    if (rr && typeof rr.setPixelRatio === 'function' && (!rr.getPixelRatio || Math.abs((+rr.getPixelRatio() || 0) - cap) > 0.001)) rr.setPixelRatio(cap);
    if (R) R._dprLow = (p === 'low');
    return cap;
  } catch (e) { return RUSH_V185_DPR_STD_CAP; }
}
function rush185EnemyCap(){ return rush182Mobile() ? (rush185GfxProfile() === 'high' ? RUSH_V185_HIGH_ENEMY_CAP : RUSH_V182_MOBILE_ENEMY_CAP) : RUSH_V173_ENEMY_CAP; }
function rush185EscortCap(){ return rush182Mobile() ? (rush185GfxProfile() === 'high' ? RUSH_V185_HIGH_ESCORT_CAP : RUSH_V182_MOBILE_ESCORT_CAP) : RUSH_V173_ESCORT_CAP; }
/* v185: 접지 그림자 — 저비용 원형 그라데이션 InstancedMesh 1콜(그림자 OFF 모바일에서도 유닛이 둥둥 뜨지 않게) */
function v185ContactTex(){
  try {
    if (W.tex && W.tex.v185Contact) return W.tex.v185Contact;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(10,7,4,0.72)'); g.addColorStop(0.55, 'rgba(10,7,4,0.36)'); g.addColorStop(1, 'rgba(10,7,4,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.needsUpdate = true;
    if (W.tex) W.tex.v185Contact = t; return t;
  } catch (e) { return null; }
}
function v185ContactBuild(scene, name, max){
  try {
    const geo = new THREE.CircleGeometry(0.5, 14); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: v185ContactTex(), color: 0xffffff, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false });
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, max | 0));
    im.name = name; im.frustumCulled = false; im.renderOrder = 2; im.count = 0; im.visible = false;
    scene.add(im); return im;
  } catch (e) { return null; }
}
var _V185_SCR = null;
function v185Scr(){ if (!_V185_SCR) _V185_SCR = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1), e: new THREE.Euler() }; return _V185_SCR; }
function v185ContactAdd(scr, im, idx, x, z, size, y){
  scr.e.set(0, 0, 0); scr.q.setFromEuler(scr.e); scr.p.set(x, y == null ? 0.03 : y, z); scr.s.set(size, 1, size); scr.m.compose(scr.p, scr.q, scr.s); im.setMatrixAt(idx, scr.m);
}
const RUSH_V182_SLOW_MS = 22;                /* 프레임 시간 22ms 초과 = 경량화 단계 상승 트리거 */
const RUSH_V182_TIER_SLOW_ACC = 33;          /* 느린 프레임 누적(ms) — 83ms 한 프레임이면 즉시 tier 1 */
const RUSH_V182_TIER_RECOVER_MS = 2500;      /* 2.5초 연속 쾌속(≤22ms) → 단계 한 칸 하강 */
const RUSH_V182_PARTICLE_K = [1, 0.5, 0.25]; /* perfTier 별 파티클 스폰 배율 */
const RUSH_V182_DECOR_NEAR = [14, 8, 2];     /* perfTier 별 장식 IM 시야 근거리(z < near) */
const RUSH_V182_DECOR_FAR = [-82, -72, -60]; /* perfTier 별 장식 IM 시야 원거리(z > far) */
const _RUSH182_PERF = { tier: 0, last: 0, slowAcc: 0, fastAcc: 0, ms: 16.7, fps: 60, ups: 0, downs: 0, frames: 0 };
/* ================================================================ v183 병렬 4 — 몬스터 웨이브! 실기기 44742 (7fps·149ms) CPU/스킨 수술
   44742(플레이 7fps·149ms · dc86 · tri108.6k · sm36) vs 44744(일시정지 37fps·27ms) → GPU 드로우콜이 아니라
   업데이트/스킨/생성 루프 비용. ① 모바일 적 상한 58→32 ② 모바일 적 mixer 10Hz 통일(전: 26마리 이하 매 프레임)
   ③ V144 충격파 신규 BufferGeometry+ShaderMaterial 생성 간격 90→130ms ④ 데미지 숫자/Sakuga DOM·스프라이트 예산 축소 */
const SV_V183_MOBILE_ENEMY_CAP = 32;     /* 모바일 동시 적(SkinnedMesh) 상한 — 58 → 32 */
const SV_V183_MOBILE_MIXER_STEP = 0.1;   /* 모바일 적·보스 mixer 10Hz (RUSH_V182_ENEMY_ANIM_STEP 과 동일) */
const SV_V183_MOBILE_FAR2 = 625;         /* 25m 밖 적 스킨 갱신 정지(모바일) */
const SV_V183_SHOCK_GAP_MS = 130;        /* 모바일 V.shockwave 생성 최소 간격(신규 지오·재질 → dispose churn 절감) */
function sv183MobileCap(S){ try { if (!rush182Mobile()) return (S.enemyCap || 58); let hi = false; try { hi = (typeof rush185GfxProfile === 'function' && rush185GfxProfile() === 'high'); } catch (e2) {} return Math.min(S.enemyCap || 58, hi ? RUSH_V185_HIGH_SV_ENEMY_CAP : SV_V183_MOBILE_ENEMY_CAP); } catch (e) { return (S && S.enemyCap) || 58; } }
function rush182Mobile(){ try { return !!(W && W.isMobile); } catch (e) { return false; } }
function rush182SquadVisCap(){ return rush182Mobile() ? (rush185GfxProfile() === 'high' ? RUSH_V185_HIGH_SQUAD_VIS_CAP : RUSH_V182_MOBILE_SQUAD_VIS_CAP) : RUSH_SQUAD_VIS_CAP; }
function rush182Tier(){ return _RUSH182_PERF.tier; }
function rush182ParticleK(){ return RUSH_V182_PARTICLE_K[_RUSH182_PERF.tier] || 1; }
function rush182ResetPerf(){ _RUSH182_PERF.tier = 0; _RUSH182_PERF.last = 0; _RUSH182_PERF.slowAcc = 0; _RUSH182_PERF.fastAcc = 0; _RUSH182_PERF.ms = 16.7; _RUSH182_PERF.fps = 60; _RUSH182_PERF.ups = 0; _RUSH182_PERF.downs = 0; _RUSH182_PERF.frames = 0; }
function rush182PerfTick(nowMs){
  const P = _RUSH182_PERF;
  const now = (nowMs != null) ? +nowMs : ((typeof performance !== 'undefined' && performance.now) ? performance.now() : 0);
  if (!now) return P.tier;
  const prev = P.last; P.last = now;
  if (!prev || now <= prev) return P.tier;
  const ms = now - prev;
  if (ms > 400) { P.slowAcc = 0; P.fastAcc = 0; return P.tier; } /* 탭 전환·모달 공백은 판정 제외 */
  P.frames++;
  P.ms = P.ms + (ms - P.ms) * 0.2; P.fps = 1000 / Math.max(1, P.ms);
  if (ms > RUSH_V182_SLOW_MS) { P.slowAcc += ms; P.fastAcc = 0; }
  else { P.fastAcc += ms; P.slowAcc = Math.max(0, P.slowAcc - ms * 0.5); }
  if (P.slowAcc >= RUSH_V182_TIER_SLOW_ACC && P.tier < 2) { P.tier++; P.ups++; P.slowAcc = 0; P.fastAcc = 0; }
  else if (P.fastAcc >= RUSH_V182_TIER_RECOVER_MS && P.tier > 0) { P.tier--; P.downs++; P.fastAcc = 0; }
  return P.tier;
}
function rush182PerfStatus(){
  const P = _RUSH182_PERF;
  return { tier: P.tier, ms: +P.ms.toFixed(1), fps: Math.round(P.fps), ups: P.ups, downs: P.downs, frames: P.frames, mobile: rush182Mobile(), visCap: rush182SquadVisCap(), dpr: rush185DprCap(), gfx: rush185GfxProfile() };
}
function startRush(stage){
  buildRushScene();
  ensureRushV111Style(); /* v111(#43659): 콤보 배지 리뉴얼·토스트 분리·이름표 상향 스타일 */
  ensureRushV120Style(); /* v120(#59502): HUD 분대 숫자 펄스 팝 스타일 */
  ensureRushV171Style(); /* v171(44595): OVERDRIVE 스피드 라인 오버레이 + backdrop-filter 제거 + 채팅 말풍선 숨김 */
  try { rushPreloadArt(); } catch (e) {} /* v100(#55738): 무기 8종·보상/폭탄 3D 아이콘 이미지 전부 프리로드 */
  const R = AR.rush; const cfg = D.rushStage(stage);
  // v10.11(?v=42): 스테이지 절정 BOSS — 거대 해골 수호자 HP 상향(존재감) · 2페이즈 격노
  cfg.boss = true; cfg.bossHp = Math.max(40, Math.round(cfg.length * 0.45)); /* v51: 실제 보스 HP 는 등장 시점의 예상 분대 DPS × 12~18초로 자동 산출 */
  if (!(cfg.length > 60)) cfg.length = 150 + (stage - 1) * 12;
  R.cfg = cfg; R.stage = stage; R.t = 0; R.over = false; R.won = false; R.result = null; R.shots = []; try { if (D.Sakuga && R.scene) D.Sakuga.stopAll(R.scene); } catch (e) {}
  /* v162/v179: DPR 하한 — lowspec 동적해상도(DRS) 하한 1.0 계약 유지 · v182: 모바일은 DPR 1.0 고정(픽셀 채움률 폭주 차단) */
  R._dprGuardFixes = 0; rush182ResetPerf();
  try {
    if (rush182Mobile()) {
      rush185StartDpr(R);   /* v185: 등급별 DPR — 절약 1.0 · 자동 1.5(저프레임 1.25) · 높음 min(dpr,2.0) */
    } else {
      W.arcadeMinDpr = (W.quality === 'low' || W.quality === 'ultra') ? RUSH_V179_DPR_FLOOR : RUSH_V173_MIN_DPR;
      R._dprLow = rush3dLow(); W.arcadeMaxDpr = R._dprLow ? RUSH_V171_DPR_CAP_LOW : RUSH_V171_DPR_CAP;
      const _rr0 = W.renderer; if (_rr0 && _rr0.setPixelRatio && _rr0.getPixelRatio && _rr0.getPixelRatio() > W.arcadeMaxDpr) _rr0.setPixelRatio(W.arcadeMaxDpr);
    }
  } catch (e) { try { W.arcadeMaxDpr = RUSH_V171_DPR_CAP; } catch (e2) {} }
  /* v50(#48609): '팡팡 펫 분대 ×3' → 영웅 1명(리더)으로 시작 — 게이트로 분대가 늘어난다 */
  R.squadN = 1; R.squadX = 0; R.targetX = 0; R.traveled = 0; R.score = 0; R.kills = 0; R.hp = 1; /* v98(#55525): 팡팡 러시! 혼자(1명) 시작 — 첫 게이트(+2/+3/×2)를 통과하며 분대가 불어나는 쾌감. 초반 적 HP·밀도도 혼자 기준으로 완화 */
  R.progress = 0; R.speedMul = 0.9; R.scrollSpeed = cfg.speed * 0.42 * 0.9 * RUSH_SCROLL_K; R.hitstop = 0; R._popT = 0; R.comboPunch = 0; R.fovKick = 0; R.danger = 0;
  R._rcCombo = 0; R._rcPunchT = null; /* v111: 콤보 배지 펀치 추적 초기화 */
  R.barrelsExploded = 0; R.barriersBroken = 0; R.bossWarnT = 0; R.redFlash = 0; R.invulnT = 0; R.gateGuardT = 0; R.overCause = null;
  /* v100(#55629): 폭탄 통 연쇄 폭파 · 보스 피니시 슬로/코인 분수 상태 초기화 */
  R.bombsExploded = 0; R.bombKills = 0; R.bombCoins = 0; R.slowT = 0; R.finishDelay = 0; R.coinWaveT = 0; R.coinWaveN = 0;
  R.bombSeqN = 0; R.bombSeqT = 0; R.dodgeCoins = 0; R.dodgeCount = 0; /* v108: 연쇄 폭발 시퀀스 · 보스 회피 보상 */
  R.squadPulseT = 0; /* v120: 군단 팽창 펄스 타이머 */
  R.rushRateT = 0; /* v127: ×게이트 연사 펄스 타이머 */
  R.hitParts = []; if (R.hitMesh) { R.hitMesh.count = 0; R.hitMesh.visible = false; R._hitN = 0; } if (R.bulletHalo) { R.bulletHalo.count = 0; R.bulletHalo.visible = false; R._haloN = 0; } /* v120: 이번 판 피격 스파크·헤일로 잔상 제거 */
  if (R.coinPool) for (const _c of R.coinPool) { _c.alive = false; _c.m.visible = false; }
  R.lv = rushStartLv(stage); R.lv0 = R.lv; R.wLv = 0; R.recoil = 0; R._v164LvN = 0; try { R.v173RushT = RUSH_V173_RUSH_INT; R._v173CullT = -9; } catch (e) {}
  /* v143 — 새 판: 보너스 벽·압박 장벽·웨이브·진화 빔 잔여물 정리 */
  try { if (R.bonus) disposeBonusWall(R); if (R.press && R.press.group && R.scene) R.scene.remove(R.press.group); if (R.evoBeam && R.scene) R.scene.remove(R.evoBeam); } catch (e) {}
  R.bonus = null; R.press = null; R.wave = null; R.evoBeam = null; R.evoBeamT = 0; R.waveN = 0; R.pressCount = 0; R.pressBreaks = 0; R.pressHitT = 0;
 /* v84(#54541): Lv.1 약함 → 성장 · v94(?v=94 밸런스): 스테이지별 시작 레벨 하한 = 스테이지(S.8=8·S.10=10) */
  if (!R.gates) R.gates = []; if (!R.enemies) R.enemies = []; if (!R.hazards) R.hazards = [];
  R.gates.forEach(g => disposeGate(g)); R.gates = [];
  R.hazards.forEach(h => disposeHazard(h)); R.hazards = [];
  R.enemies.forEach(e => { e.alive = false; if (e.ep) { e.ep.enemyRef = null; e.ep.active = false; e.ep.group.visible = false; } }); R.enemies = [];
  R.bullets = []; R.floaters = []; R.chain = []; R.fireCd = 0; R.spawnT = 0.55; R.gateT = 0.3; R.boss = null; R.bossSpawned = false; R.bossDead = false; R.dragging = 0; R.combo = 0; R.comboT = 0; R.bestCombo = 0; R.weapon = null; R.weaponName = null; R.bulletStreams = 0; R.shotN = 0;
  R.v185Chain = 0; R.v185ChainT = 0; R.v185ChainLv = 0; /* v185: 연쇄 처치(3/5/10) 피드백 타이머 */
  R.bestSquad = R.squadN;
  /* v143 — 무기 진화 사다리 시작: 모든 판은 Lv1 낡은 단검 고정(초반 약함 → 게이트·보상 통에서 확정 진화) */
  R.weapon = 'dagger'; R.wTier = 1; R.wLv = 0; R.weaponName = RUSH_WEAPONS.dagger.ko;
  R.evoFxT = 0; R.evoSlowT = 0; R.evoZoomT = 0; R.evoTier = 1; R.evoName = null; R.evoN = 0; R.evoBoostShots = 0; R.evoPulseShot = 0; R.evoPulseT = 0; R.evoBeamT = 0;
  R.gatePassN = 0; R.reviveLeft = 1; R.reviveN = 0; R.deathT = 0; R.bonusMult = 1; R.bonusCoins = 0; R.crisisK = 0; R.lastStandT = null; R.lastStandSlowT = 0; R.lastStandZoomT = 0; R.crisisBannerT = null;
  R.thunderN = 0; R.thunderPillars = 0; R.sawHits = 0; R.waveCleared = 0; R.waveFailed = 0; R.waveCount = 0;
  /* v88: OVERDRIVE 게이지/지속/보너스 코인 */
  R.od = 0; R.odT = 0; R.odCount = 0; R.odCoins = 0; R.odCam = 0;
  rushBuildPlan(R, cfg, stage);
  // v50(#48609·#48619): 리더 = 팡팡 펫 → 실제 3D 영웅 GLB(플레이어 클래스, 달리기 모션)
  if (R.leader) { try { R.scene.remove(R.leader.group); if (R.leader._rushW) rushDisposeObj(R.leader._rushW); if (R.leader.dispose) R.leader.dispose(); } catch (e) {} R.leader = null; }
  const leadCls = (D.game.hero && D.game.hero.cls) || 'knight';
  const heroLead = W.makeClassHero ? W.makeClassHero(leadCls, { height: 1.55 }) : null;
  if (heroLead) { R.scene.add(heroLead.group); heroLead.isHero = true; heroLead.play('Running_A', 1.15); R.leader = heroLead; R.leaderCls = leadCls; R.squadColor = new THREE.Color(0xffd45e); }
  else { const lead = D.leader(); const key = lead && D.PETS[lead.key] ? lead.key : 'dog'; const pet = W.makePet(key, { height: 1.10 }); if (pet) { R.scene.add(pet.group); R.leader = pet; R.leaderKey = key; R.squadColor = new THREE.Color(ELEM_COL[D.PETS[key].elem] || 0xffd45e); } }
  /* v111(#43659): 팡팡 러시! 비율 — 주인공(리더) 1.35× 크게(앞줄 중앙 고정 + 밝은 원형 링 · 풀 PBR·그림자 ON), 쫄병은 0.62× 컴팩트로 주인공 뒤 V자 후방에만 · 화면에 그리는 쫄병은 min(18, squadN-1) 캡 */
  if (R.leader) { R.leaderBaseScale = (R.leader.group.scale && R.leader.group.scale.x) || 1; R.leader.group.scale.setScalar(R.leaderBaseScale * RUSH_LEADER_VIS_SCALE); }
  /* v111: 주인공 발밑 밝은 원형 링 — 쫄병 뒤 무리 속에서도 리더가 한눈에 딱 보이게 */
  try {
    if (!R.leaderRing && R.scene && THREE && THREE.TorusGeometry) {
      const lgrp = new THREE.Group(); lgrp.position.set(0, 0.075, RUSH_V_LEADER_Z);
      const lcore = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.13, 6, 48), new THREE.MeshBasicMaterial({ color: 0xFFD23A, transparent: true, opacity: 0.94, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      lcore.rotation.x = -Math.PI / 2; lcore.position.y = 0.004; lcore.renderOrder = 5; lgrp.add(lcore);
      const lglow = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.29, 6, 48), new THREE.MeshBasicMaterial({ color: 0xFFF3A8, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
      lglow.rotation.x = -Math.PI / 2; lglow.position.y = 0.002; lglow.renderOrder = 4; lgrp.add(lglow);
      R.scene.add(lgrp); R.leaderRing = lgrp; R.leaderRingCore = lcore; R.leaderRingGlow = lglow;
    }
  } catch (e) {}
  if (R.bossGroup) R.bossGroup.visible = false;
  R.bossCam = 0; R.biome = rushBiomeFor(stage); R.shots = R.shots || [];
  try { rushApplyBiome(); } catch (e) {}
  if (R.invulnRing) R.invulnRing.visible = false;
  if (R.bossTele) R.bossTele.visible = false;
  try { rushBossTeleHide(R); } catch (e) {}
  rushApplyWeaponLook();
  /* v50(#48619): 라스트 워 스타일 원거리 시야 — 카메라 뒤로·위로, 먼 지점(-14)을 내려다본다 */
  /* v64(#52118·43365): 분대가 화면 72%에 떠서 아래 빈 돌길이 크던 구도 → 카메라를 더 가깝게(10.0, 12.0)·더 앞(-16)을 내려다보게 해 분대를 하단 HP 바 바로 위(82~85%)로 내리고 길·게이트·적이 화면을 꽉 채운다 */
  R.cam.position.set(0, 10.0, 12.0); R.cam.lookAt(0, 0.0, -16.0);
  // 시작부터 다가오는 졸개 무리 — 첫 게이트(이동거리 60) 전까지 여유
  /* v117(#58334): 시작 직후 빈 길 제거 — 혼자 시작(×1) 기준 첫 졸개 5마리(좌우 고루) */
  { const _sx = [-3.0, 0, 3.0, -1.6, 1.6]; for (let k = 0; k < 5; k++) rushSpawnEnemy('grunt', -26 - k * 3.4 - (k % 2) * 0.8, _sx[k]); }
  try { Sfx().annStart && Sfx().annStart(); } catch (e) {}
  /* v171(44595): 이전 판 OVERDRIVE 스피드 라인 잔상 정리 + 레이어 확보 · 채팅 말풍선(닉네임)이 게이트 위로 겹치지 않게 비운다 */
  try { const _odEl = document.getElementById('rushOdSpeed'); if (_odEl) _odEl.style.opacity = '0'; R.odSpeedEl = rushV171OdOverlayEnsure(); if (R.odSpeedEl) R.odSpeedEl.style.opacity = '0'; } catch (e) {}
  try { const _cl = document.getElementById('v105ChatLayer'); if (_cl) { const _bs = _cl.querySelectorAll('.v105-chatb'); for (let _bi = 0; _bi < _bs.length; _bi++) _bs[_bi].remove(); } } catch (e) {}
}
/* ================================================================ v181 병렬2(#72449): 팡팡 러시! 극한 60fps — 정적 장식·게이트·오크통 드로우콜 대수술
   실측(Node THREE r149 하네스 · initRush→updateRush 90f→render): 시작 직후 가시 Mesh 270개 중 약 190개가
   성탑·깃발·가란드·덤불·마법기둥·횃불·구름의 '개별 드로우콜'이었다(같은 지오/재질인데도 1개씩 Mesh).
   → 같은 지오/재질 장식을 InstancedMesh 1장으로 통합(화면 결과 동일 · 매 프레임 new THREE.* 0).
     장식 컬링은 v173 계약 그대로 인스턴스 단위(프록시를 R.v173Decor 에 등록 · 0.3초 주기 visible 토글 → sync 가 압축 반영). */
const RUSH_V181_HP_THROTTLE = 0.09;   /* 오크통 HP 숫자판 재그리기 최소 간격(초) — 기존 0.07 */
const RUSH_V181_HP_TEX_W = 256, RUSH_V181_HP_TEX_H = 128; /* HP 숫자 캔버스 512×256 → 256×128 (업로드 바이트 −75%) */
var _RUSH181_SU = null;
function rush181Scr(){
  if (!_RUSH181_SU) _RUSH181_SU = { m4: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1), col: new THREE.Color() };
  return _RUSH181_SU;
}
function rush181SetInst(im, idx, x, y, z, rx, ry, rz, sx, sy, sz){
  const s = rush181Scr(); s.e.set(rx || 0, ry || 0, rz || 0); s.q.setFromEuler(s.e); s.p.set(x || 0, y || 0, z || 0); s.s.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz); s.m4.compose(s.p, s.q, s.s); im.setMatrixAt(idx, s.m4);
}
function rush181InstSet(parent, geo, mat, items, opt){
  opt = opt || {}; const n = items.length;
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
  im.name = opt.name || 'rush181Inst'; im.frustumCulled = false; im.count = n;
  if (opt.renderOrder != null) im.renderOrder = opt.renderOrder;
  if (opt.castShadow) im.castShadow = true; if (opt.receiveShadow) im.receiveShadow = true;
  const s = rush181Scr();
  for (let i = 0; i < n; i++) {
    const it = items[i];
    if (!opt.reuse) { it._k = i; it._on = true; if (!it._m) { s.e.set(it.rx || 0, it.ry || 0, it.rz || 0); s.q.setFromEuler(s.e); s.p.set(it.x || 0, it.y || 0, it.z || 0); s.s.set(it.sx == null ? 1 : it.sx, it.sy == null ? 1 : it.sy, it.sz == null ? 1 : it.sz); it._m = new THREE.Matrix4().compose(s.p, s.q, s.s); } }
    im.setMatrixAt(i, it._m); s.col.setHex(it.col != null ? it.col : 0xffffff); im.setColorAt(i, s.col);
  }
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.userData.rush181 = { items: items };
  if (parent) parent.add(im);
  if (opt.cull !== false && !opt.reuse) {
    for (let i = 0; i < n; i++) { const it = items[i]; const px = { visible: true }; it._pv = px; rushV173DecorReg(px, it.z || 0); }
  }
  const R = AR.rush; if (R && !opt.noSet && (opt.cull !== false || opt.anim || opt.reuse)) { (R.v181Sets || (R.v181Sets = [])).push({ im: im, items: items, anim: !!opt.anim }); }
  return im;
}
function rush181SetAllColors(im, hex){
  if (!im || !im.instanceColor) return;
  const s = rush181Scr().col.setHex(hex); const n = im.count;
  for (let i = 0; i < im.userData.rush181.items.length; i++) im.setColorAt(i, s);
  im.instanceColor.needsUpdate = true;
}
function rush181SyncCull(R){
  const sets = R && R.v181Sets; if (!sets) return;
  for (let si = 0; si < sets.length; si++) {
    const st = sets[si]; const im = st.im; const items = st.items; let k = 0;
    for (let i = 0; i < items.length; i++) { const it = items[i]; const on = it._pv ? (it._pv.visible !== false) : true; it._on = on; if (on) { it._k = k++; if (!st.anim && it._m) im.setMatrixAt(it._k, it._m); } }
    if (im.count !== k) im.count = k;
    const vis = k > 0; if (im.visible !== vis) im.visible = vis;
    if (!st.anim && k > 0) im.instanceMatrix.needsUpdate = true;
  }
}
function rush181Lighten(hex){
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255; const m = 0.55;
  return (Math.round(r + (255 - r) * m) << 16) | (Math.round(g + (255 - g) * m) << 8) | Math.round(b + (255 - b) * m);
}
var _RUSH181_TWC = new THREE.Color(), _RUSH181_CAPC = new THREE.Color();
const _RUSH181_GATE = {};
function rush181GateGeos(){
  if (_RUSH181_GATE.post) return _RUSH181_GATE;
  const post = rushMergeGeos([
    rushMoveGeo(new THREE.BoxGeometry(0.26, 3.22, 0.32), 0, 1.61, 0),
    rushMoveGeo(new THREE.BoxGeometry(0.4, 0.26, 0.44), 0, 0.13, 0)
  ]);
  post.userData.rush3dShared = true;
  const cap = new THREE.SphereGeometry(0.20, 8, 6); cap.userData.rush3dShared = true;
  _RUSH181_GATE.post = post; _RUSH181_GATE.cap = cap; _RUSH181_GATE.twinkle = rush3dGeo('star');
  const postMat = new THREE.MeshStandardMaterial({ color: 0x8fa2ba, metalness: 0.78, roughness: 0.32, emissive: 0x0e1826, emissiveIntensity: 0.5 }); postMat.userData.rush3dShared = true; _RUSH181_GATE.postMat = postMat;
  const capMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); capMat.userData.rush3dShared = true; _RUSH181_GATE.capMat = capMat;
  const twMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }); twMat.userData.rush3dShared = true; _RUSH181_GATE.twinkleMat = twMat;
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false }); glowMat.userData.rush3dShared = true; _RUSH181_GATE.glowMat = glowMat;
  return _RUSH181_GATE;
}
const _RUSH181_OAK = {};
function rush181OakGeos(rad, halfLen, bomb){
  const key = rad + '|' + halfLen + '|' + (bomb ? 1 : 0);
  if (_RUSH181_OAK[key]) return _RUSH181_OAK[key];
  const len = halfLen * 2; const parts = [];
  const pts = []; const SEG = 8;
  for (let i = 0; i <= SEG; i++) { const t = i / SEG; const r = rad * (0.80 + 0.20 * Math.sin(Math.PI * t)); pts.push(new THREE.Vector2(r, -halfLen + len * t)); }
  const body = new THREE.LatheGeometry(pts, 16); body.rotateZ(-Math.PI / 2); body.translate(0, rad + 0.02, 0); parts.push(body);
  [-1, 1].forEach(sd => { const cap = new THREE.CylinderGeometry(rad * 0.80, rad * 0.80, 0.08, 16); cap.rotateZ(Math.PI / 2); cap.translate(sd * (halfLen - 0.04), rad + 0.02, 0); parts.push(cap); });
  const wood = rushMergeGeos(parts); try { parts.forEach(p => p.dispose()); } catch (e) {}
  wood.userData.rush3dShared = true;
  const bands = [];
  const bandXs = bomb ? [-halfLen + 0.26, -halfLen * 0.46, 0, halfLen * 0.46, halfLen - 0.26] : [-halfLen + 0.30, 0, halfLen - 0.30];
  bandXs.forEach(bx => { const tt = (bx + halfLen) / len; const rr = rad * (0.80 + 0.20 * Math.sin(Math.PI * tt)) + 0.02; const bd = new THREE.TorusGeometry(rr, bomb ? 0.115 : 0.085, 5, 16); bd.rotateY(Math.PI / 2); bd.translate(bx, rad + 0.02, 0); bands.push(bd); });
  const band = rushMergeGeos(bands); try { bands.forEach(p => p.dispose()); } catch (e) {}
  band.userData.rush3dShared = true;
  _RUSH181_OAK[key] = { wood: wood, band: band };
  return _RUSH181_OAK[key];
}
function buildRushScene(){
  const R = AR.rush; if (R.scene) return R.scene;
  R.v181Sets = [];
  const sc = new THREE.Scene(); R.scene = sc;
  sc.background = new THREE.Color(0x7ec4ff);
  sc.fog = new THREE.Fog(0x9fd4f8, 70, 200);
  if (W.envTex) sc.environment = W.envTex;
  R.hemi = new THREE.HemisphereLight(0xfff4e2, 0x86b86a, 0.22); sc.add(R.hemi); /* v100(#55693): 본게임 광장/필드와 동일한 따뜻한 하늘광·초원 반사광 */
  const dir = new THREE.DirectionalLight(0xfff0cc, 1.38); dir.position.set(-8, 18, 12); /* v100(#55693): 본게임 필드 sun 1.38 · 0xfff0cc 와 동일 — 뿌연 과노출/분필 톤 제거 */
  try { dir.castShadow = true; const _shRes = W.isMobile ? 512 : 1024; dir.shadow.mapSize.set(_shRes, _shRes); const sc1 = 14; dir.shadow.camera.left = -sc1; dir.shadow.camera.right = sc1; dir.shadow.camera.top = 34; dir.shadow.camera.bottom = -34; dir.shadow.camera.near = 1; dir.shadow.camera.far = 80; dir.shadow.bias = -0.0008; dir.shadow.normalBias = 0.03; dir.position.set(-9, 22, 6); dir.target.position.set(0, 0, -16); } catch (e) {} /* v84(#54521): 선명한 실시간 그림자 — 도로 34m 구간 전체 커버 · v179: 모바일 그림자 맵 1024→512 */
  sc.add(dir); sc.add(dir.target); R.dirLight = dir;
  const rfill = new THREE.DirectionalLight(0xa8d4ff, 0.10); rfill.position.set(8, 10, -6); sc.add(rfill); /* v100(#55693): 차가운 보조광 0.30→0.10 — 하얀 들뜸 제거 */
  /* v185: 저비용 키/림 균형 — 점광원 0 유지하며 반구광·역방향 쿨림으로 유닛 입체감 복원 */
  const rrim = new THREE.DirectionalLight(0xbfe0ff, rush185GfxProfile() === 'high' ? 0.34 : 0.24); rrim.position.set(7, 9, -14); sc.add(rrim); R.rimLight = rrim; R.fillLight = rfill;
  R.contactSh = v185ContactBuild(sc, 'rushContactSh', RUSH_V185_CONTACT_MAX); /* v185: 원형 그라데이션 접지 그림자 InstancedMesh 1콜 */
  const cam = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 240); R.cam = cam;
  /* v179: 모바일 near 0.1→0.5 — near/far 비율 2400→480 (원경 타일 Z-fighting 깜빡임 0) */
  if (W.isMobile) { cam.near = RUSH_V179_CAM_NEAR; try { cam.updateProjectionMatrix(); } catch (e) {} }
  // v48: 차분한 연회청·크림 그레이 석재 벽돌 텍스처 (절차 256px) — 주황 팡팡 펫·분대·보스가 한눈에 확 튀는 쿨톤 노면
  /* v100(#55693): 냉색 청회색 → 본게임 광장 석재와 같은 따뜻한 크림 사암 팔레트 */
  if (!W.tex.rushStone) W.tex.rushStone = (function(){ const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#c9b591'; x.fillRect(0, 0, 256, 256); const rr = D._rng(7712); for (let r = 0; r < 4; r++) for (let c2 = 0; c2 < 4; c2++) { const px = c2 * 64 + (r % 2 ? 32 : 0) - 16, py = r * 64 + (rr() - 0.5) * 5; x.fillStyle = ['#e6d4ad', '#d5c196', '#decda6', '#c9b289'][((rr() * 4) | 0)]; x.fillRect(px + 2, py + 2, 60, 60); x.fillStyle = 'rgba(255,248,232,.42)'; x.fillRect(px + 4, py + 4, 56, 5); x.fillStyle = 'rgba(104,78,44,.28)'; x.fillRect(px + 4, py + 53, 56, 7); } for (let i = 0; i < 520; i++) { x.fillStyle = rr() < 0.5 ? 'rgba(96,72,42,.12)' : 'rgba(255,246,228,.15)'; x.beginPath(); x.arc(rr() * 256, rr() * 256, 1 + rr() * 2.2, 0, 6.29); x.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; })();
  // 다리 바닥 (InstancedMesh 타일 5×70) — 연회청·크림 그레이 슬레이트 벽돌 + 부드러운 연회청 중앙 레인
  const deckGeo = new THREE.BoxGeometry(2.28, 0.3, 2.28);
  /* v100(#55693): 노면도 본게임 광장 코블(W.tex.cobble)과 같은 따뜻한 크림 석재로 — 캐시·재질 동일 톤 */
  try { const _dsrc = (W.tex && W.tex.cobble) ? W.tex.cobble : W.tex.rushStone; R.deckTex = _dsrc.clone(); R.deckTex.wrapS = R.deckTex.wrapT = THREE.RepeatWrapping; R.deckTex.repeat.set(0.62, 0.62); R.deckTex.needsUpdate = true; } catch (e) { R.deckTex = null; }
  const deckMat = new THREE.MeshStandardMaterial({ map: R.deckTex || W.tex.rushStone, color: 0xffffff, roughness: 0.86, envMapIntensity: 0.35 }); if (!R.deckTex) deckMat.map.repeat.set(1, 1);
  const deck = new THREE.InstancedMesh(deckGeo, deckMat, 5 * 70);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), e4 = new THREE.Euler(), col = new THREE.Color();
  let di = 0;
  for (let r = 0; r < 70; r++) for (let c = 0; c < 5; c++) {
    p4.set((c - 2) * 2.3, -0.15, 12 - r * 2.28); q4.identity(); m4.compose(p4, q4, s4); deck.setMatrixAt(di, m4);
    col.setHex(c === 2 ? ((r % 2) ? 0x8fa6c4 : 0x7f97b6) : ((r + c) % 2 ? 0xe9f1f8 : 0xd5e0ec)); deck.setColorAt(di, col); di++;
  }
  deck.instanceMatrix.needsUpdate = true; if (deck.instanceColor) deck.instanceColor.needsUpdate = true; sc.add(deck); R.deckMesh = deck;
  // 좌우 성벽 + 총안 (InstancedMesh) — 돌결 텍스처 + 차분한 쿨 그레이 석재 톤
  const wallGeo = new THREE.BoxGeometry(0.8, 1.5, 2.28); const wallCount = 2 * 70;
  const wallMat2 = new THREE.MeshStandardMaterial({ map: W.tex.rushStone, color: 0xf2e7d0, roughness: 0.86, envMapIntensity: 0.3 });
  const walls = new THREE.InstancedMesh(wallGeo, wallMat2, wallCount);
  let wi = 0;
  for (let r = 0; r < 70; r++) for (const s of [-1, 1]) { p4.set(s * 6.05, 0.75, 12 - r * 2.28); q4.identity(); m4.compose(p4, q4, s4); walls.setMatrixAt(wi, m4); col.setHex(r % 2 ? 0xf2f6fb : 0xdce4ee); walls.setColorAt(wi, col); wi++; }
  walls.instanceMatrix.needsUpdate = true; if (walls.instanceColor) walls.instanceColor.needsUpdate = true; sc.add(walls); R.wallsMesh = walls; R.wallMat2 = wallMat2;
  const crenGeo = new THREE.BoxGeometry(0.85, 0.55, 1.05);
  const crens = new THREE.InstancedMesh(crenGeo, new THREE.MeshStandardMaterial({ color: 0xf6efe0, roughness: 0.82, envMapIntensity: 0.3 }), 140); R.crensMesh = crens; R.crenMat = crens.material;
  let ci = 0; for (let r = 0; r < 70; r++) for (const s of [-1, 1]) { p4.set(s * 6.05, 1.75, 12 - r * 2.28); q4.identity(); m4.compose(p4, q4, s4); crens.setMatrixAt(ci++, m4); }
  crens.instanceMatrix.needsUpdate = true; sc.add(crens);
  // 성탑 · 횃불 · 원경 성
  const towerMat = new THREE.MeshStandardMaterial({ map: W.tex.rushStone, color: 0xd2bf9a, roughness: 0.86, envMapIntensity: 0.35 }); R.towerMat = towerMat;
  /* v181 병렬2: 성탑 원통 12 + 원뿔 지붕 12 (개별 24 드로우콜) → InstancedMesh 2장 */
  {
    const towerItems = [], roofItems = [];
    for (let i = 0; i < 6; i++) { const z = 6 - i * 22; for (const s of [-1, 1]) {
      towerItems.push({ x: s * 11.5, y: 4.2, z: z, sx: 1, sy: 9 + (i % 2) * 2, sz: 1 });
      roofItems.push({ x: s * 11.5, y: 10.4, z: z, col: 0xd2603c });
    } }
    R.v181Tower = rush181InstSet(sc, new THREE.CylinderGeometry(2.2, 2.6, 1, 8), towerMat, towerItems, { name: 'rush181Tower' });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }); R.roofMat = roofMat; R.roofMats = [roofMat];
    R.v181Roof = rush181InstSet(sc, new THREE.ConeGeometry(2.9, 3.2, 8), roofMat, roofItems, { name: 'rush181Roof' });
  }
  const gateArch = new THREE.Mesh(new THREE.BoxGeometry(9, 8, 1.6), new THREE.MeshStandardMaterial({ color: 0xa9b7c9, roughness: 0.85 })); gateArch.position.set(0, 4, -148); sc.add(gateArch); R.archMesh = gateArch;
  const fl = W.ASSETS.vfx.flame_02;
  /* v181 병렬2: 성벽 위 횃불 불꽃 8개(개별 Cone 메시 8 드로우콜) → InstancedMesh 1장 */
  {
    const torchItems = [];
    for (let i = 0; i < 8; i++) torchItems.push({ x: i % 2 ? 5.6 : -5.6, y: 2.5, z: 4 - (i >> 1) * 18, sx: 1.6, sy: 1.6, sz: 1.6, col: 0xffb060 });
    R.v181Torch = rush181InstSet(sc, rush3dGeo('flame'), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false }), torchItems, { name: 'rush181Torch', renderOrder: 4 });
  }
  // v9.3: 맑은 낮 하늘 구름 + 성벽 깃발 배너 (화사한 대낮 원정길)
  // v56(기준표 §14-4): 평평한 반투명 타원/스프라이트 구름 → 저폴리 입체 구름 클러스터(플랫 셰이딩 · 바이옴 색) 
  R.cloudMats = []; R.cloudGroups = []; R.softClouds = [];
  try {
    const cloudGeo = new window.THREE.IcosahedronGeometry(1, 1); R.cloudGeo = cloudGeo;
    /* v181 병렬2: 구름 클러스터 16개(개별 Standard 투명 메시 · 480~640 tris · 드로우콜 16 · 투명 16) →
       퍼프 병합 템플릿 1개 + InstancedMesh 1장(16 인스턴스) · 불투명 MeshLambert(면 노멀 굽기 = 플랫 셰이딩 동일 · 투명 오버드로우 0) */
    const _tplParts = []; const _tplNb = 6, _tplMid = 3;
    for (let k = 0; k < _tplNb; k++) {
      const u = k / (_tplNb - 1); const edge = Math.abs(u - 0.5) * 2;
      const sc = k === _tplMid ? 2.05 : (1.55 - edge * 0.85) * (0.86 + ((k * 37 + 5 * 13) % 7) * 0.045);
      const ox = (u - 0.5) * 8.6 + (((k * 17 + 5 * 7) % 5) - 2) * 0.22;
      const oy = (k === _tplMid ? 0.95 : 0.12 * (1 - edge)) + ((k % 2) ? 0.26 : 0);
      const oz = (k % 2 ? 0.62 : -0.5) * (0.7 + ((k * 5 + 5) % 3) * 0.16);
      const _m = new window.THREE.Matrix4().compose(new window.THREE.Vector3(ox, oy, oz), new window.THREE.Quaternion().setFromEuler(new window.THREE.Euler((k % 3 - 1) * 0.12, k, (k % 2 ? 1 : -1) * 0.08)), new window.THREE.Vector3(sc * 1.42, sc * 0.74, sc * 1.06));
      _tplParts.push(cloudGeo.clone().applyMatrix4(_m));
    }
    const cloudTpl = rushMergeGeos(_tplParts); try { _tplParts.forEach(p => p.dispose()); } catch (e) {}
    try { cloudTpl.computeVertexNormals(); } catch (e) {} /* 비인덱스 병합 → 면 노멀 = 플랫 셰이딩 */
    cloudTpl.userData.rush3dShared = true;
    const cloudMat = new window.THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.04, fog: false });
    const cloudItems = [];
    for (let i = 0; i < 16; i++) {
      const row = i < 8 ? 0 : 1;
      const cz = row === 0 ? -26 - (i % 4) * 24 + rnd(-5, 5) : -118 - (i % 5) * 16 + rnd(-6, 6);
      const scl = row === 0 ? rnd(1.0, 1.7) : rnd(2.3, 3.2);
      /* 같은 템플릿을 써도 복붙처럼 보이지 않게 — 축별 비율 흔들림 + y 회전 폭 확대(-0.95~0.95 rad)로 실루엣을 16가지로 */
      cloudItems.push({ x: -52 + (i % 8) * 14.9 + rnd(-4, 4), y: (row === 0 ? 19.5 : 25.5) + (i % 3) * 2.4, z: cz, sx: scl * rnd(0.84, 1.22), sy: scl * rnd(0.86, 1.14), sz: scl * rnd(0.86, 1.22), ry: rnd(-0.95, 0.95), col: 0xffffff, drift: rnd(-0.26, 0.26) * (row === 0 ? 1 : 0.55), by: (row === 0 ? 19.5 : 25.5) + (i % 3) * 2.4, ph: i * 1.37 });
    }
    const cloudIM = rush181InstSet(sc, cloudTpl, cloudMat, cloudItems, { name: 'rush181Clouds', anim: true });
    R.v181Clouds = cloudIM; R.cloudGroups = cloudItems; R.cloudMats = [cloudMat];
    /* 지평선 먼 구름 띠 10개(개별 투명 메시 10 드로우콜) → InstancedMesh 1장 */
    const softMat = new window.THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false, fog: false, toneMapped: false });
    const softItems = [];
    for (let i = 0; i < 10; i++) softItems.push({ x: -70 + i * 15.5 + rnd(-5, 5), y: 10.5 + (i % 3) * 3.2, z: -150 - (i % 2) * 14, sx: rnd(42, 66), sy: rnd(15, 22), sz: rnd(7, 11), col: 0xffffff, ph: i * 0.9, drift: 0.06 + (i % 3) * 0.02 });
    const softIM = rush181InstSet(sc, rush3dGeo('cloud'), softMat, softItems, { name: 'rush181SoftClouds', cull: false, anim: true, renderOrder: 3 });
    R.v181SoftClouds = softIM; R.v181SoftCloudMat = softMat; R.softClouds = softItems;
  } catch (e) {}
  /* v56(기준표 §14-3/§14-5): 무적 링 · 무기 티어 오라 */
  try {
    const ir = new window.THREE.Mesh(new window.THREE.TorusGeometry(0.84, 0.12, 6, 28), new window.THREE.MeshBasicMaterial({ color: 0xFF3B4E, transparent: true, opacity: 0.85, depthWrite: false, side: window.THREE.DoubleSide }));
    ir.rotation.x = -Math.PI / 2; ir.position.set(0, 0.1, 0.7); ir.visible = false; sc.add(ir); R.invulnRing = ir;
    /* v165: 무기 티어 오라 → 3D 다면체 발광(무기 색에 따라 color 변경 → own 재질) */
    const wa = rush3dGlow(0xffb23a, 0.14, 1.05, { y: 0.95, z: 0.7, parent: sc, own: true });
    wa.visible = false; R.weaponAura = wa;
  } catch (e) {}
  // v9.4: 풍성한 대교 장식 — 흔날리는 깃발 배너 · 삼각 페넌트 가랜드 · 로드사이드 수목/덤불 · 발광 횃불 기둥
  const flagCols = [0xff4d3a, 0x1f8fff, 0xffc531, 0x18d68a, 0xff5fb0];
  R.flags = [];
  /* v181 병렬2: 깃발 장대 24 + 깃발 24 + 문장 24 (가시 32 드로우콜) → InstancedMesh 3장(장대 정적 · 깃발/문장 회전) */
  try {
    const postGeo = rushMergeColored([
      { geo: rushMoveGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), 0, 3.05, 0), color: 0x6a4a2a },
      { geo: rushMoveGeo(new THREE.SphereGeometry(0.11, 8, 6), 0, 4.32, 0), color: 0xffe066 }
    ]);
    const clothGeo = rushMoveGeo(new THREE.PlaneGeometry(1.25, 0.86, 5, 1), 0.63, -0.46, 0);
    const emblemGeo = rushMoveGeo(new THREE.CircleGeometry(0.2, 10), 0.68, -0.46, 0.01);
    const poleItems = [], flagItems = [];
    for (let i = 0; i < 12; i++) for (const sd of [-1, 1]) {
      const z = 4 - i * 12;
      poleItems.push({ x: sd * 5.9, y: 0, z: z });
      const _base = sd > 0 ? 0.12 : Math.PI - 0.12;
      flagItems.push({ x: sd * 5.9, y: 3.95, z: z, ry: _base, col: flagCols[(i + (sd > 0 ? 1 : 0)) % flagCols.length], base: _base, ph: i * 0.7 + (sd > 0 ? 0 : 1.4) });
    }
    R.v181FlagPole = rush181InstSet(sc, postGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), poleItems, { name: 'rush181FlagPole' });
    R.v181FlagCloth = rush181InstSet(sc, clothGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), flagItems, { name: 'rush181FlagCloth', anim: true });
    R.v181FlagEmblem = rush181InstSet(sc, emblemGeo, new THREE.MeshBasicMaterial({ color: 0xfff3c4, side: THREE.DoubleSide }), flagItems, { name: 'rush181FlagEmblem', anim: true, reuse: true });
    R.v181FlagItems = flagItems; R.flags = flagItems;
  } catch (e) {}
  // 삼각 페넌트 가란드 (다리 위를 가로지르는 알록달록 깃발 줄)
  /* v83: 게이트 라벨(분대 폭증! / FEVER ×2!) 가림 완치 — 깃발 줄을 y 4.35 → 8.2 로 올려 게이트 판(상단 y 2.31) 위를 지나가게 배치 */
  try {
    R.garlands = [];
    /* v181 병렬2: 가란드 8개(개별 메시 8 드로우콜) → 밧줄+페넌트 11개 병합 템플릿 1개 + InstancedMesh 1장(8 인스턴스) */
    const parts = [{ geo: rushMoveGeo(new THREE.BoxGeometry(11, 0.05, 0.05), 0, 8.2, 0), color: 0x6a4a2a }];
    const _q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0.6, 0));
    for (let k = 0; k < 11; k++) {
      const cg0 = new THREE.ConeGeometry(0.22, 0.46, 3);
      cg0.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(_q));
      cg0.translate(-5 + k * 1.0, 7.95, 0);
      parts.push({ geo: cg0, color: flagCols[k % flagCols.length] });
    }
    const garlandGeo = rushMergeColored(parts); garlandGeo.userData.rush3dShared = true;
    const gItems = [];
    for (let i = 0; i < 8; i++) gItems.push({ x: 0, y: 0, z: 0 - i * 18 });
    R.v181Garland = rush181InstSet(sc, garlandGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), gItems, { name: 'rush181Garland', anim: true });
    R.v181GarlandItems = gItems; R.garlands = gItems;
  } catch (e) {}
  // 로드사이드 수목 · 덤불 · 발광 기둥 (성벽 밖 녹지)
  try {
    const kk = W.ASSETS.kk || {}; R.bushMats = []; R.treeObjs = [];
    /* v181 병렬2: 덤불 32개(개별 Standard 메시 · 재질 32개) → InstancedMesh 1장 · 마법기둥 14개(42메시) → InstancedMesh 3장 */
    const bushItems = [], colItems = [], orbItems = [], mgItems = [];
    for (let i = 0; i < 16; i++) { const z = 2 - i * 10; for (const sd of [-1, 1]) {
      if (kk.tree_single_a && (i % 2 === (sd > 0 ? 0 : 1))) { const o = W.cloneGltf(kk.tree_single_a, { h: 3.2 + (i % 3) * 0.5, ry: i * 0.8 + sd, center: true }); o.model.position.set(sd * (9.6 + (i % 2) * 1.6), 0, z - 3); sc.add(o.model); R.treeObjs.push(o.model); const _dt = rushV173DecorReg(o.model, z - 3); _dt.tree = true; }
      else { const _r = 0.95 + (i % 3) * 0.2; bushItems.push({ x: sd * (9.2 + (i % 2) * 1.4), y: 0.55, z: z - 2, sx: _r * 1.3, sy: _r * 0.8, sz: _r * 1.1, col: i % 2 ? 0x3f9e54 : 0x57b062, alt: i % 2 }); }
    } }
    if (bushItems.length) { R.v181Bush = rush181InstSet(sc, new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({ color: 0xffffff }), bushItems, { name: 'rush181Bush' }); R.bushItems = bushItems; }
    // 다리 안쪽 발광 마법 기둥 (5m 간격, 좌우 교대)
    for (let i = 0; i < 14; i++) { const sd = i % 2 ? 1 : -1; const z = -4 - i * 10;
      colItems.push({ x: sd * 4.55, y: 0.75, z: z });
      orbItems.push({ x: sd * 4.55, y: 1.72, z: z, col: sd > 0 ? 0x63d8ff : 0xffc531 });
      mgItems.push({ x: sd * 4.55, y: 1.72, z: z, sx: 0.55, sy: 0.55, sz: 0.55, col: sd > 0 ? 0x63d8ff : 0xffc531 });
    }
    /* v181 병렬2: 작은 오브·발광은 20 tris 저폴리 8면체(구 140/80 tris) — 화면상 점광과 동일 */
    const _icoLo = new THREE.IcosahedronGeometry(1, 0); _icoLo.userData.rush3dShared = true; R.v181LoGeo = _icoLo;
    for (let i = 0; i < orbItems.length; i++) { orbItems[i].sx = 0.24; orbItems[i].sy = 0.24; orbItems[i].sz = 0.24; }
    for (let i = 0; i < mgItems.length; i++) { mgItems[i].sx = 0.275; mgItems[i].sy = 0.275; mgItems[i].sz = 0.275; }
    R.v181MgCol = rush181InstSet(sc, new THREE.CylinderGeometry(0.2, 0.26, 1.5, 8), new THREE.MeshLambertMaterial({ color: 0xdde6f0 }), colItems, { name: 'rush181MgCol' });
    R.v181MgOrb = rush181InstSet(sc, _icoLo, new THREE.MeshBasicMaterial({ color: 0xffffff }), orbItems, { name: 'rush181MgOrb' });
    R.v181MgGlow = rush181InstSet(sc, _icoLo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false }), mgItems, { name: 'rush181MgGlow', renderOrder: 4 });
  } catch (e) {}
  // v104(#56473·#56453): 아군 분대 LOD — 주인공(리더)만 풀 PBR·그림자, 분대원 48명은 클래스 템플릿 5개 클론 + MeshLambertMaterial + 그림자 OFF
  R.squadCap = RUSH_SQUAD_CAP; R.squadMesh = null; R.squadEars = null;
  R.squadPool = [];
  /* v120(#59502): 정예 승격 오라 링 — 29명 초과 분대의 일부 쫄병에게 황금 링(공유 지오메트리·재질 1개) */
  let _eliteRingGeo = null, _eliteRingMat = null;
  try { _eliteRingGeo = new THREE.TorusGeometry(0.54, 0.12, 6, 24); _eliteRingMat = new THREE.MeshBasicMaterial({ color: 0xFFD23A, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); } catch (e) { _eliteRingGeo = null; _eliteRingMat = null; }
  const mkEliteAura = function(group){ if (!_eliteRingGeo || !_eliteRingMat) return null; try { const a = new THREE.Mesh(_eliteRingGeo, _eliteRingMat); a.rotation.x = -Math.PI / 2; a.position.y = 0.05; a.visible = false; a.renderOrder = 3; group.add(a); return a; } catch (e) { return null; } };
  try {
    const hc = ['knight', 'barbarian', 'mage', 'rogue', 'ranger'].filter(k => D.HERO_CLASSES && D.HERO_CLASSES[k]);
    const nPool = hc.length ? 48 : 0; let made = 0;
    if (hc.length && W.makeClassHero) {
      const tpls = [];
      for (let ti = 0; ti < hc.length; ti++) {
        const cls = hc[ti]; const t = W.makeClassHero(cls, { height: 0.9 + (ti % 3) * 0.03 }); if (!t) continue;
        try {
          try { if (t.mixer && t.mixer.stopAllAction) t.mixer.stopAllAction(); } catch (e) {}
          t.model.traverse(o => {
            if (!(o.isMesh || o.isSkinnedMesh)) return;
            o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
            if (o.material) {
              const src = o.material; const lm = new THREE.MeshLambertMaterial({ color: (src.color ? src.color.getHex() : 0xffffff) });
              if (src.map) lm.map = src.map;
              if (src.emissive) { lm.emissive = src.emissive.clone(); lm.emissiveIntensity = src.emissiveIntensity || 0; }
              o.material = lm;
            }
          });
          const aA = t.acts && (t.acts.Running_A || t.acts.Running_B); const aB = t.acts && t.acts.Running_B;
          /* v162(44250): STARTER_RIGS(기사·궁수·마법사)는 fit 래퍼가 키를 정규화한다 — t.model 만 복제하면 raw GLB 스케일이 그대로 남아
             거대 각진 기사/칼로 튀어나온다. fit 스케일·위치·내장 무기 이름을 함께 기억해 클론에 그대로 재적용한다. */
          const _nrp = (t.nativeRig && t.fit) ? (t.prop || null) : null; const _nro = (t.nativeRig && t.fit) ? (t.shieldProp || null) : null;
          tpls.push({ cls, model: t.model, clipA: aA && aA.getClip ? aA.getClip() : null, clipB: aB && aB.getClip ? aB.getClip() : null, baseH: (0.9 + (ti % 3) * 0.03), fitScale: (t.nativeRig && t.fit) ? t.fit.scale.clone() : null, fitY: (t.nativeRig && t.fit) ? t.fit.position.y : 0, propName: _nrp ? _nrp.name : null, offName: _nro ? _nro.name : null });
        } catch (e) {}
      }
      for (let i = 0; i < nPool && tpls.length; i++) {
        const tpl = tpls[(i * 2 + (i >> 2)) % tpls.length]; const baseH = 0.86 + ((i * 3) % 5) * 0.045;
        const model = THREE.SkeletonUtils.clone(tpl.model);
        model.visible = true;
        let fitClone = null;
        if (tpl.fitScale) {
          /* v162(44250): 네이티브 리그 클론은 fit 래퍼(키 정규화 + 발바닥 y=0)를 그대로 재현 — 거대 기사/칼 노출 0 */
          const kFit = baseH / (tpl.baseH || 0.9);
          fitClone = new THREE.Group(); fitClone.name = 'CPLHeroFit';
          fitClone.scale.copy(tpl.fitScale).multiplyScalar(kFit);
          fitClone.position.y = (tpl.fitY || 0) * kFit;
          fitClone.add(model);
          /* 내장 무기(1H_Wand·1H_Sword 등)는 러시 무기 소품과 겹치므로 숨긴다 */
          if (tpl.propName) { const pp = model.getObjectByName(tpl.propName); if (pp) pp.visible = false; }
        } else { model.scale.multiplyScalar(baseH / (tpl.baseH || 0.9)); }
        model.traverse(o => {
          if (!(o.isMesh || o.isSkinnedMesh)) return;
          o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
          if (o.material && !o.material.isMeshLambertMaterial) {
            const src = o.material; const lm = new THREE.MeshLambertMaterial({ color: (src.color ? src.color.getHex() : 0xffffff) });
            if (src.map) lm.map = src.map;
            if (src.emissive) { lm.emissive = src.emissive.clone(); lm.emissiveIntensity = src.emissiveIntensity || 0; }
            o.material = lm;
          }
        });
        const group = new THREE.Group(); group.add(fitClone || model); group.visible = false; sc.add(group);
        const _aura = mkEliteAura(group);
        const mixer = new THREE.AnimationMixer(model);
        const aA = tpl.clipA ? mixer.clipAction(tpl.clipA) : null; const aB = tpl.clipB ? mixer.clipAction(tpl.clipB) : null;
        const api = {
          group: group, model: model, fit: fitClone, mixer: mixer, lite: true, _rushLite: true, _a: null, _cur: null,
          play(name, ts){ const a = (name === 'Running_B' && aB) ? aB : (aA || aB); if (!a) return; if (api._a !== a) { try { if (api._a) api._a.stop(); } catch (e) {} a.reset(); a.play(); api._a = a; api._cur = name; } if (ts) a.timeScale = ts; },
          update(dt){ try { mixer.update(dt); } catch (e) {} },
          setState(){}, dispose(){ try { mixer.stopAllAction(); } catch (e) {} }
        };
        R.squadPool.push({ key: tpl.cls, pet: api, hero: true, ph: i * 0.9, popT: 0, baseScale: 1 + ((i * 5) % 4) * 0.035, speedK: 0.92 + ((i * 7) % 5) * 0.06, lite: true, aura: _aura });
        made++;
      }
    }
    if (!made) { const pk = ['dog', 'cat', 'bunny', 'fox', 'panda', 'penguin', 'pig', 'tiger', 'cow', 'deer', 'chick', 'koala'].filter(k => D.PETS[k]); for (let i = 0; i < 40; i++) { const key = pk[i % pk.length]; const pet = W.makePet(key, { height: 0.53, shadow: false, rarityScale: 1 }); if (!pet) continue; pet.group.visible = false; sc.add(pet.group); const _aura = mkEliteAura(pet.group); R.squadPool.push({ key, pet, ph: i * 0.9, popT: 0, aura: _aura }); } }
  } catch (e) {}

  // v10.11(?v=42): 3계열 스켈레톤 풀 — 일반 졸개(청록·파랑) · 방패/돌진 중형(주황+방패+뿔) · 거대 보스(bossGroup)
  rushBuildEnemyPool(sc);
  /* v96(#55380·43578): 탄환 전면 리디자인 — 슬림 2톤 에너지 볼트/트레이서 3층 InstancedMesh
     · core(흰 코어 0.13~0.16m, 불투명) + rim(진한 외곽 림, 밝은 석재 대비용) + tail(컬러 테이퍼드 테일 0.95~1.32m, 알파 그라데이션)
     · 모든 지오메트리는 진행 방향 -Z 정렬(머리 = -Z, 꼬리 = +Z) */
  R.bulletCap = 200; /* v135: 탄 줄기 최대 12줄 + 고속 연사 대비 160 → 200 */
  R.bulletLayers = {}; R.bulletMeshes = {}; R._bCounts = {}; R._bPrev = {};
  try {
    /* 테일 알파 그라데이션 텍스처: ConeGeometry UV v=0(밑면=머리, 앞) → v=1(꼭짓점=꼬리 끝). flipY 캔버스라 위(0)=투명, 아래(1)=불투명 */
    const _tcan = document.createElement('canvas'); _tcan.width = 8; _tcan.height = 128; const _tx = _tcan.getContext('2d');
    const _tg = _tx.createLinearGradient(0, 0, 0, 128);
    _tg.addColorStop(0, 'rgba(255,255,255,0)'); _tg.addColorStop(0.24, 'rgba(255,255,255,0.30)'); _tg.addColorStop(0.62, 'rgba(255,255,255,0.82)'); _tg.addColorStop(1, 'rgba(255,255,255,1)');
    _tx.fillStyle = _tg; _tx.fillRect(0, 0, 8, 128);
    const _bTailTex = new THREE.CanvasTexture(_tcan); _bTailTex.encoding = THREE.sRGBEncoding; _bTailTex.needsUpdate = true;
    const mkTail = (r, len) => { const g = new THREE.ConeGeometry(r, len, 10, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, len / 2 + 0.04); return g; }; /* 밑면(머리) z=0.04, 꼭짓점(꼬리 끝) z=len+0.04 */
    const mkDart = (w, len) => { const g = new THREE.SphereGeometry(w / 2, 10, 7); g.scale(1, 1, len / w); return g; }; /* 매끈한 타원 볼트 */
    const mkDiamond = (w, len) => { const g = new THREE.OctahedronGeometry(w / 2, 0); g.scale(1, 1, len / w); return g; }; /* 각진 다이아 창 */
    const mkRimmed = (w, len, zoff, fn) => { const g = fn(w, len); g.translate(0, 0, zoff || -0.025); return g; };
    /* v120(#59502): 연사(rapid) 전용 '골드 이중 볼트' — 다트 2개를 좌우로 나란히 합친 지오메트리 */
    const mkTwin = (w, len, dx) => { const a = mkDart(w, len), b = mkDart(w, len); a.translate(-dx, 0, 0); b.translate(dx, 0, 0); const m = rushMergeGeos([a, b]); try { a.dispose(); b.dispose(); } catch (e) {} return m; };
    const mkTwinRim = (w, len, dx) => { const a = mkDart(w, len), b = mkDart(w, len); a.translate(-dx, 0, -0.025); b.translate(dx, 0, -0.025); const m = rushMergeGeos([a, b]); try { a.dispose(); b.dispose(); } catch (e) {} return m; };
    /* v135: 입체 3D 검 지오메트리 — 검신(4각 마름모 단면이 앞 -Z 로 뾰족)·가드·그립·폼멜을 하나로 병합.
       칼끝 -Z · 손잡이 +Z, 카메라가 내려다보는 각도에서 납작한 검날이 회전하며 빛을 받는다(Lambert). */
    const mkRushSwordGeo = (k, dz) => {
      k = k || 1; dz = dz || 0;
      const parts = [];
      const blade = new THREE.CylinderGeometry(0.018 * k, 0.205 * k, 1.5 * k, 4, 1); blade.rotateX(-Math.PI / 2); blade.rotateZ(Math.PI / 4); blade.scale(1, 0.34, 1); blade.translate(0, 0, -0.72 * k + dz); parts.push(blade);
      const guard = new THREE.BoxGeometry(0.62 * k, 0.1 * k, 0.13 * k); guard.translate(0, 0, 0.11 * k + dz); parts.push(guard);
      const grip = new THREE.CylinderGeometry(0.055 * k, 0.062 * k, 0.4 * k, 6); grip.rotateX(-Math.PI / 2); grip.translate(0, 0, 0.37 * k + dz); parts.push(grip);
      const pommel = new THREE.OctahedronGeometry(0.115 * k, 0); pommel.translate(0, 0, 0.64 * k + dz); parts.push(pommel);
      const tipL = new THREE.OctahedronGeometry(0.085 * k, 0); tipL.translate(0.31 * k, 0, 0.11 * k + dz); parts.push(tipL);
      const tipR = new THREE.OctahedronGeometry(0.085 * k, 0); tipR.translate(-0.31 * k, 0, 0.11 * k + dz); parts.push(tipR);
      const m = rushMergeGeos(parts); try { parts.forEach(p => p.dispose()); } catch (e) {}
      return m;
    };
    /* 무기 kind 12종 — 각각 고유 실루엣(볼트·이중 바늘·산탄 플레어·초승달 검기·화염 혜성·얼음 수정·지그재그 번개·회전 아크·바이올렛 빔·별·화살·OD 빔) */
    /* v120(#59502): v96 2톤 트레이서 → 코어·림·테일 1.25~1.35× 더 굵고 길게 + 무기별 발광 헤일로(아래 공용 InstancedMesh) · 별도 지오메트리 추가 없이 라이트 유지 */
    const _bDef = {
      orb: { core: mkDart(0.27, 0.95), rim: mkRimmed(0.40, 0.92, -0.03, mkDart), tail: mkTail(0.15, 2.05) },
      needle: { core: mkTwin(0.16, 0.98, 0.088), rim: mkTwinRim(0.245, 0.94, 0.088), tail: mkTail(0.13, 2.10) },
      pellet: { core: mkDart(0.23, 0.46), rim: mkRimmed(0.335, 0.44, -0.02, mkDart), tail: mkTail(0.15, 1.45) },
      /* v135: 관통 성검 — 2D 초승달 빛줄기 → 회전·발광하는 진짜 입체 3D 검 메시(검신+가드+그립+폼멜 병합) + 긴 트레일 */
      crescent: { core: mkRushSwordGeo(0.88, 0), rim: mkRushSwordGeo(1.04, -0.025), tail: mkTail(0.20, 2.15),
        mats: {
          core: new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8a6410, emissiveIntensity: 0.55, toneMapped: false }),
          rim: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.92, depthWrite: false }),
          tail: new THREE.MeshBasicMaterial({ color: 0xffffff, map: _bTailTex, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide })
        } },
      rocket: { core: mkDart(0.29, 0.98), rim: mkRimmed(0.43, 0.94, -0.03, mkDart), tail: mkTail(0.24, 2.10) },
      shard: { core: mkDiamond(0.25, 0.96), rim: mkRimmed(0.37, 0.92, -0.025, mkDiamond), tail: mkTail(0.125, 1.72) },
      bolt: (function(){
        const zig = () => { const pts = [new THREE.Vector3(0, 0, -0.82), new THREE.Vector3(0.11, 0, -0.40), new THREE.Vector3(-0.095, 0, 0.02), new THREE.Vector3(0.10, 0, 0.44), new THREE.Vector3(0, 0, 0.80)]; return new THREE.CatmullRomCurve3(pts); };
        return { core: new THREE.TubeGeometry(zig(), 14, 0.085, 5, false), rim: (function(){ const g = new THREE.TubeGeometry(zig(), 14, 0.135, 5, false); g.translate(0, 0, -0.02); return g; })(), tail: mkTail(0.10, 2.05) };
      })(),
      axe: { core: new THREE.TorusGeometry(0.43, 0.085, 6, 18, Math.PI * 1.25), rim: (function(){ const g = new THREE.TorusGeometry(0.43, 0.14, 6, 18, Math.PI * 1.25); g.translate(0, 0, -0.025); return g; })(), tail: mkTail(0.115, 1.60) },
      beam: { core: (function(){ const g = new THREE.CylinderGeometry(0.095, 0.095, 4.3, 8); g.rotateX(Math.PI / 2); g.translate(0, 0, -1.70); return g; })(), rim: (function(){ const g = new THREE.CylinderGeometry(0.16, 0.16, 4.34, 8); g.rotateX(Math.PI / 2); g.translate(0, 0, -1.70); return g; })(), tail: mkTail(0.10, 1.70) },
      star: { core: new THREE.IcosahedronGeometry(0.14, 0), rim: new THREE.IcosahedronGeometry(0.215, 0), tail: mkTail(0.115, 1.55) },
      arrow: { core: mkDiamond(0.24, 0.92), rim: mkRimmed(0.36, 0.88, -0.025, mkDiamond), tail: mkTail(0.11, 1.95) },
      /* v143 — 진화 무기 발사체 5종: 단검 투척 · 교차 쌍검 · 화염 대검 참격 · 번개 사슬 · 관통 레이저 빔 */
      dagger: (function(){
        /* v160(44168): 바닥에 묻히던 흰 삼각형 조각 → 3D 발광 단검(검신+가드+그립 병합) + 청록 외곽 발광 림 + 정상 블렌딩 예광탄 테일 */
        return { core: mkRushSwordGeo(0.92, 0), rim: mkRushSwordGeo(1.16, -0.035), tail: mkTail(0.20, 2.65), mats: {
          core: new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x0f7fd8, emissiveIntensity: 0.95, toneMapped: false }),
          rim: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending }),
          tail: new THREE.MeshBasicMaterial({ color: 0xffffff, map: _bTailTex, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
        } };
      })(),
      twin: (function(){ const blade = (k) => { const a = mkRushSwordGeo(k, 0); a.rotateZ(0.40); const b = mkRushSwordGeo(k, 0); b.rotateZ(-0.40); const m = rushMergeGeos([a, b]); try { a.dispose(); b.dispose(); } catch (e) {} return m; };
        return { core: blade(0.56), rim: blade(0.70), tail: mkTail(0.16, 1.90), mats: {
          core: new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x1e66c8, emissiveIntensity: 0.55, toneMapped: false }),
          rim: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false }),
          tail: new THREE.MeshBasicMaterial({ color: 0xffffff, map: _bTailTex, transparent: true, opacity: 0.86, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }) } }; })(),
      flamecrescent: { core: mkRushSwordGeo(1.18, 0), rim: mkRushSwordGeo(1.36, -0.025), tail: mkTail(0.25, 2.30), mats: {
        core: new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xc23a08, emissiveIntensity: 0.85, toneMapped: false }),
        rim: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.92, depthWrite: false }),
        tail: new THREE.MeshBasicMaterial({ color: 0xffffff, map: _bTailTex, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }) } },
      thunder: (function(){ const zig = () => { const pts = [new THREE.Vector3(0, 0, -0.95), new THREE.Vector3(0.13, 0, -0.46), new THREE.Vector3(-0.11, 0, 0.02), new THREE.Vector3(0.12, 0, 0.50), new THREE.Vector3(0, 0, 0.92)]; return new THREE.CatmullRomCurve3(pts); };
        return { core: new THREE.TubeGeometry(zig(), 14, 0.095, 5, false), rim: (function(){ const g = new THREE.TubeGeometry(zig(), 14, 0.15, 5, false); g.translate(0, 0, -0.02); return g; })(), tail: mkTail(0.11, 2.10) }; })(),
      laserbeam: { core: (function(){ const g = new THREE.CylinderGeometry(0.085, 0.085, 5.2, 8); g.rotateX(Math.PI / 2); g.translate(0, 0, -2.1); return g; })(), rim: (function(){ const g = new THREE.CylinderGeometry(0.15, 0.15, 5.24, 8); g.rotateX(Math.PI / 2); g.translate(0, 0, -2.1); return g; })(), tail: mkTail(0.10, 1.80) },
      /* v100(#55738) · v120: OVERDRIVE 탄환 — 흰 코어 + 금빛/시안 반투명 림 + AdditiveBlending 글로우 꼬리 */
      odray: {
        core: mkDart(0.155, 2.50), rim: mkRimmed(0.33, 2.68, -0.02, mkDart), tail: mkTail(0.115, 2.90),
        mats: {
          core: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
          rim: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.72, depthWrite: false }),
          tail: new THREE.MeshBasicMaterial({ color: 0xffffff, map: _bTailTex, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide })
        }
      }
    };
    const _bMatCore = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); /* 인스턴스 색 = 흰 코어(hi) */
    const _bMatRim = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 1, depthWrite: false }); /* 인스턴스 색 = 진한 림(rim) */
    const _bMatTail = new THREE.MeshBasicMaterial({ color: 0xffffff, map: _bTailTex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); /* 인스턴스 색 = 무기색 테일(col) */
    const _initM = new THREE.Matrix4().makeTranslation(0, -60, 0); const _initC = new THREE.Color(0xffffff);
    RUSH_BULLET_KINDS.forEach((k) => {
      const def = _bDef[k]; if (!def) return;
      const mk = (geo, mat, order) => {
        const m = new THREE.InstancedMesh(geo, mat, R.bulletCap); m.frustumCulled = false; m.renderOrder = order;
        for (let i = 0; i < R.bulletCap; i++) { m.setMatrixAt(i, _initM); m.setColorAt(i, _initC); }
        m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.count = 0; m.visible = false; sc.add(m); return m;
      };
      const rim = mk(def.rim, (def.mats && def.mats.rim) || _bMatRim, 5), tail = mk(def.tail, (def.mats && def.mats.tail) || _bMatTail, 6), core = mk(def.core, (def.mats && def.mats.core) || _bMatCore, 0);
      R.bulletLayers[k] = { core: core, rim: rim, tail: tail };
      R.bulletMeshes[k] = core; /* 호환 참조 — kind별 코어 메시 */
      R._bCounts[k] = 0; R._bPrev[k] = -1;
    });
  } catch (e) {}
  R.bulletMesh = R.bulletMeshes.orb || null; /* 호환용 참조(기본 orb) */
  /* v170(44476) — 캡슐 트레이서 (InstancedBufferGeometry 1드로우콜)
     기존: 무기별 GLB 검·아크 리본·3층 InstancedMesh·헤일로 → 노란 별 폭발처럼 보이고 오버드로우 폭주
     신규: 얇고 날렵한 캡슐 1종(흰 코어 + 무기색 셰이프) · R.bulletCap 풀 · 0 GC · frustumCulled=false */
  R.tracerMesh = null; R._tracerN = 0; R.tracerDrawCalls = 1;
  try {
    const cg = new THREE.CapsuleGeometry(0.062, 0.66, 3, 6);
    cg.rotateX(Math.PI / 2);   /* 캡슐 축 Y → Z(진행 방향 -Z 정렬) */
    cg.translate(0, 0, 0.40);  /* 머리(앞끝) z=0 · 꼬리는 +Z */
    const tMat = new THREE.ShaderMaterial({
      uniforms: {},
      vertexShader: [
        'varying vec3 vN; varying vec3 vV; varying vec3 vCol;',
        'void main(){',
        '  #ifdef USE_INSTANCING',
        '    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
        '    float l0 = max(1e-4, dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz));',
        '    float l1 = max(1e-4, dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz));',
        '    float l2 = max(1e-4, dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz));',
        '    vec3 ns = normal / sqrt(vec3(l0, l1, l2));',
        '    vec3 ni = vec3(instanceMatrix[0].xyz) * ns.x + vec3(instanceMatrix[1].xyz) * ns.y + vec3(instanceMatrix[2].xyz) * ns.z;',
        '    vN = normalize((viewMatrix * vec4(normalize(ni), 0.0)).xyz);',
        '    #ifdef USE_INSTANCING_COLOR',
        '      vCol = instanceColor;',
        '    #else',
        '      vCol = vec3(1.0);',
        '    #endif',
        '  #else',
        '    vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '    vN = normalize(normalMatrix * normal);',
        '    vCol = vec3(1.0);',
        '  #endif',
        '  vV = normalize(-mv.xyz);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vN; varying vec3 vV; varying vec3 vCol;',
        'void main(){',
        '  float ndv = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);',
        '  float core = smoothstep(0.10, 0.86, ndv);',
        '  vec3 col = mix(vCol * 0.72, vec3(1.0), 0.32 + 0.68 * core);',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n'),
      toneMapped: false
    });
    const tm = new THREE.InstancedMesh(cg, tMat, R.bulletCap);
    tm.name = 'rushCapsuleTracers'; tm.frustumCulled = false; tm.renderOrder = 3; tm.count = 0; tm.visible = false;
    const _tm0 = new THREE.Matrix4().makeTranslation(0, -60, 0), _tc0 = new THREE.Color(0xffffff);
    for (let i = 0; i < R.bulletCap; i++) { tm.setMatrixAt(i, _tm0); tm.setColorAt(i, _tc0); }
    tm.instanceMatrix.needsUpdate = true; if (tm.instanceColor) tm.instanceColor.needsUpdate = true;
    sc.add(tm); R.tracerMesh = tm;
  } catch (e) { R.tracerMesh = null; }
  /* v120(#59502): 탄환 공용 발광 헤일로 — 모든 탄환 머리에 붙는 부드러운 무기색 광휘(가운데는 투명해 흰 코어를 가리지 않음) · InstancedMesh 1장 = 드로우콜 1 · 풀 상한 R.bulletCap(160) */
  R.bulletHalo = null; R._haloN = 0;
  try {
    const hc = document.createElement('canvas'); hc.width = hc.height = 64; const hx = hc.getContext('2d');
    const hg = hx.createRadialGradient(32, 32, 2, 32, 32, 31);
    hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(0.2, 'rgba(255,255,255,.42)'); hg.addColorStop(0.48, 'rgba(255,255,255,.82)'); hg.addColorStop(0.72, 'rgba(255,255,255,.34)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
    hx.fillStyle = hg; hx.fillRect(0, 0, 64, 64);
    const htex = new THREE.CanvasTexture(hc); htex.encoding = THREE.sRGBEncoding; htex.needsUpdate = true;
    const hmat = new THREE.MeshBasicMaterial({ map: htex, color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const hm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 10, 8), hmat, R.bulletCap); /* v144 — 평면 원판 PlaneGeometry → 3D 구체 발광 헤일로 */
    hm.frustumCulled = false; hm.renderOrder = 1; hm.count = 0; hm.visible = false;
    const _hm0 = new THREE.Matrix4().makeTranslation(0, -60, 0), _hc0 = new THREE.Color(0xffffff);
    for (let i = 0; i < R.bulletCap; i++) { hm.setMatrixAt(i, _hm0); hm.setColorAt(i, _hc0); }
    hm.instanceMatrix.needsUpdate = true; if (hm.instanceColor) hm.instanceColor.needsUpdate = true;
    sc.add(hm); R.bulletHalo = hm;
  } catch (e) { R.bulletHalo = null; }
  /* v120(#59502): 피격 스파크 인스턴스 풀 — 흰 십자 섬광 1 + 무기색 파편 3 (최대 48개 고정 · 드로우콜 1 · FX 110 스프라이트 풀과 분리되어 고갈 0) */
  R.hitMesh = null; R.hitParts = []; R.hitCap = 48; R._hitN = 0;
  try {
    const sc0 = document.createElement('canvas'); sc0.width = sc0.height = 64; const sx = sc0.getContext('2d');
    const sg = sx.createRadialGradient(32, 32, 1, 32, 32, 30); sg.addColorStop(0, 'rgba(255,255,255,1)'); sg.addColorStop(0.3, 'rgba(255,255,255,.92)'); sg.addColorStop(0.62, 'rgba(255,255,255,.34)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    sx.fillStyle = sg; sx.fillRect(0, 0, 64, 64);
    sx.globalCompositeOperation = 'lighter'; sx.strokeStyle = 'rgba(255,255,255,.95)'; sx.lineCap = 'round';
    sx.lineWidth = 3.2; sx.beginPath(); sx.moveTo(32, 4); sx.lineTo(32, 60); sx.moveTo(4, 32); sx.lineTo(60, 32); sx.stroke();
    sx.lineWidth = 2; sx.beginPath(); sx.moveTo(12, 12); sx.lineTo(52, 52); sx.moveTo(52, 12); sx.lineTo(12, 52); sx.stroke();
    const stex = new THREE.CanvasTexture(sc0); stex.encoding = THREE.sRGBEncoding; stex.needsUpdate = true;
    const smat = new THREE.MeshBasicMaterial({ map: stex, color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const sm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), smat, R.hitCap);
    sm.frustumCulled = false; sm.renderOrder = 8; sm.count = 0; sm.visible = false;
    const _sm0 = new THREE.Matrix4().makeTranslation(0, -60, 0), _sc0c = new THREE.Color(0xffffff);
    for (let i = 0; i < R.hitCap; i++) { sm.setMatrixAt(i, _sm0); sm.setColorAt(i, _sc0c); }
    sm.instanceMatrix.needsUpdate = true; if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
    sc.add(sm); R.hitMesh = sm;
  } catch (e) { R.hitMesh = null; R.hitParts = []; }
  /* v51(#49231): 원거리 저격수 마력탄 풀 */
  /* v172(44626): 형광 분홍 느낌표(!) 마력탄 → 날렵한 판타지 마력 결정 파편(보랏빛 슬림 다트 + 금빛 심 + 가는 꼬리)
     · 원인: 진홍 구체 코어 + 백색 열점 구체 + 굵은 분홍 원뿔 꼬리가 화면에서 분홍 '!' 글자처럼 보였다
     · 수정: 둥근 구체 2개 폐지 → 가늘고 긴 8면체 결정(shard) + 금빛 심(ember) + 얇은 보랏빛 꼬리 + 작은 보랏빛 글로우 */
  R.shotPool = [];
  try {
    const shCoreMat = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, toneMapped: false });
    const shRimMat = new THREE.MeshBasicMaterial({ color: 0xc4a1ff, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const shEmberMat = new THREE.MeshBasicMaterial({ color: 0xffc46b, toneMapped: false });
    const shHaloMat = new THREE.MeshBasicMaterial({ color: 0x9d6bff, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const shTailMat = new THREE.MeshBasicMaterial({ color: 0x6d4aff, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    const shCoreGeo = (function(){ const g = new THREE.OctahedronGeometry(0.26, 0); g.scale(0.72, 0.72, 2.9); g.translate(0, 0, 0.30); return g; })();
    const shRimGeo = (function(){ const g = new THREE.OctahedronGeometry(0.36, 0); g.scale(0.62, 0.62, 2.7); g.translate(0, 0, 0.30); return g; })();
    const shEmberGeo = (function(){ const g = new THREE.OctahedronGeometry(0.12, 0); g.scale(0.60, 0.60, 2.2); g.translate(0, 0, 0.36); return g; })();
    const shHaloGeo = new THREE.SphereGeometry(0.30, 10, 8);
    const shTailGeo = (function(){ const g = new THREE.ConeGeometry(0.085, 2.4, 8, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, -1.16); return g; })();
    const shShadowGeo = new THREE.CircleGeometry(0.42, 16);
    const shShadowMat = new THREE.MeshBasicMaterial({ color: 0x120a24, transparent: true, opacity: 0.34, depthWrite: false });
    /* v165: 마력탄 발광 빌보드 → 3D 다면체 발광(공유 지오/재질) — shSprMat 폐지 */
    for (let i = 0; i < 14; i++) {
      const grp = new THREE.Group();
      const tail = new THREE.Mesh(shTailGeo, shTailMat); tail.renderOrder = 2; grp.add(tail);
      const halo = new THREE.Mesh(shHaloGeo, shHaloMat); halo.renderOrder = 3; grp.add(halo);
      const rim = new THREE.Mesh(shRimGeo, shRimMat); rim.renderOrder = 4; grp.add(rim);
      const core = new THREE.Mesh(shCoreGeo, shCoreMat); core.renderOrder = 5; grp.add(core);
      const ember = new THREE.Mesh(shEmberGeo, shEmberMat); ember.renderOrder = 6; grp.add(ember);
      rush3dGlow(0x9d6bff, 0.11, 0.42, { parent: grp });
      grp.visible = false; sc.add(grp);
      const shadow = new THREE.Mesh(shShadowGeo, shShadowMat); shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, -40, 0); shadow.visible = false; sc.add(shadow);
      R.shotPool.push({ grp: grp, shadow: shadow });
    }
  } catch (e) {}
  // v9.4: 게이트 대성공 별 폭발 ×3
  R.starPool = [];
  for (let i = 0; i < 3; i++) { const sp = rush3dStar(0xffe066, 0, 0.01, { y: -60, parent: sc, own: true, renderOrder: 5 }); sp.visible = false; R.starPool.push({ sp, t: 0 }); } /* v165: 게이트 별 폭발 → 3D 팔각 별 · v181: 미사용 풀은 visible=false(매 프레임 3 드로우콜 절약) */
  // 게이트 그룹 컨테이너
  R.gateRoot = new THREE.Group(); sc.add(R.gateRoot);
  /* v121: 팡팡 러시! 거대 보스 = Quaternius Ultimate Monsters big/demon (레드 데몬) — 베이스 2.0m × RUSH_BOSS_SCALE 4.2 = 8.4m, 풀 리깅·PBR·그림자 유지 */
  R.bossGroup = new THREE.Group(); R.bossGroup.visible = false; R.bossGroup.rotation.y = 0; sc.add(R.bossGroup); R.bossMixer = null; R.bossRun = null; R.bossAtk = null;
  try {
    const mc = W.monClone ? W.monClone('big/demon', { h: 2.0, shadow: true, tint: 0x3a0c08, tintK: 0.08, emissive: 0x3a0c08, emissiveI: 0.30 }) : null;
    if (mc) {
      R.bossGroup.add(mc.group); R.bossModel = mc.model; R.bossMixer = mc.mixer;
      R.bossRun = mc.acts.run || mc.acts.walk || mc.acts.idle;
      if (R.bossRun) R.bossRun.play();
      R.bossAtk = mc.acts.atk; if (R.bossAtk) { R.bossAtk.setLoop(window.THREE.LoopOnce, 1); R.bossAtk.clampWhenFinished = true; }
      R.bossMon = 'big/demon';
    }
  } catch (e) {}
  try {
    const bAura = rush3dGlow(0xff5a24, 0.14, 1.8, { y: 1.5, parent: R.bossGroup }); /* v165: 보스 오라 빌보드 → 3D 다면체 발광 */
    R.bossAura = bAura;
  } catch (e) {}
  /* v96(#55392): 다리 좌우 가장자리 속도선 — 얇은 흰/시안 스트릭 14줄 + OVERDRIVE·고콤보 전용 6줄(화면 중앙 시야 방해 0: |x| 4.35~5.39) */
  R.speedLines = []; R.speedBoostLines = [];
  /* v179 병렬4: 속도선 14+6개 개별 Mesh(각자 전용 재질 → 드로우콜 20 · 상태 변경 20회) → InstancedMesh 1개(1드로우콜).
     투명도는 Additive 합성이라 instanceColor × 밝기로 동일하게 재현한다(매 프레임 new THREE.* 0). */
  try {
    const sg = new THREE.PlaneGeometry(0.065, 1); sg.rotateX(-Math.PI / 2); /* X 0.065m 얇은 스트릭 · Z 길이는 scale.z */
    const smat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
    const sim = new THREE.InstancedMesh(sg, smat, 20); sim.frustumCulled = false; sim.renderOrder = 4; sim.count = 0; sim.visible = false;
    sc.add(sim); R.speedLineMesh = sim;
    const _sc0 = new THREE.Color(0xffffff);
    for (let i = 0; i < 20; i++) {
      const col = i % 3 === 0 ? 0xbff2ff : 0xffffff;
      const side = i % 2 ? 1 : -1; const xi = (i >> 1) % 5;
      const d = { x: side * (4.35 + xi * 0.26 + ((i * 7) % 3) * 0.05), y: 0.42 + ((i * 5) % 7) * 0.38, z: -58 + (i * 5.3) % 62, sp: 0.9 + ((i * 3) % 5) * 0.22, len: 2.2 + ((i * 7) % 4) * 0.5, col: col, baseCol: col };
      if (i < 14) R.speedLines.push(d); else R.speedBoostLines.push(d);
    }
    for (let i = 0; i < 20; i++) sim.setColorAt(i, _sc0.setHex(0xffffff));
    if (sim.instanceColor) sim.instanceColor.needsUpdate = true;
  } catch (e) {}
  /* v99(#55578): 총구 머즐 플래시 풀 — 발사 순간 짧고 쨍한 흰/골드 불꽃 콘 + 흰 별 섬광 */
  R.muzzlePool = [];
  try {
    const coneGeo = new THREE.ConeGeometry(0.23, 0.82, 7, 1, true); coneGeo.rotateX(-Math.PI / 2); coneGeo.translate(0, 0, -0.41);
    const innerGeo = new THREE.ConeGeometry(0.115, 0.54, 6, 1, true); innerGeo.rotateX(-Math.PI / 2); innerGeo.translate(0, 0, -0.27);
    const starTex = W.ASSETS.vfx.star_01 || (W.vfxTex ? W.vfxTex('star_01') : null) || W.ASSETS.vfx.light_01 || null;
    for (let i = 0; i < 24; i++) {
      const grp = new THREE.Group();
      const matO = new THREE.MeshBasicMaterial({ color: 0xffc84a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      const matI = new THREE.MeshBasicMaterial({ color: 0xfffbe6, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      const cO = new THREE.Mesh(coneGeo, matO); cO.renderOrder = 7; const cI = new THREE.Mesh(innerGeo, matI); cI.renderOrder = 8;
      const sp = rush3dStar(0xfff3c0, 0, 0.01, { z: -0.12, parent: grp, own: true, renderOrder: 9 });
      grp.add(cO); grp.add(cI); grp.visible = false; sc.add(grp);
      R.muzzlePool.push({ grp: grp, matO: matO, matI: matI, sp: sp, t: 0, max: 0.06, on: false });
    }
  } catch (e) {}
  /* v100(#55629): 보스 격파 3D 코인 분수 풀 — 회전하며 튀어오르는 두툼한 금화 40개(중력·바운스·스핀) */
  R.coinPool = [];
  try {
    const cgA = new THREE.CylinderGeometry(0.34, 0.34, 0.08, 18); cgA.rotateX(Math.PI / 2); /* 납작한 원판이 카메라 정면을 보도록 */
    const cgB = new THREE.CylinderGeometry(0.25, 0.25, 0.085, 18); cgB.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd23a, metalness: 0.82, roughness: 0.24, emissive: 0x7a5200, emissiveIntensity: 0.55, envMapIntensity: 0.6 });
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(i % 3 === 0 ? cgB : cgA, coinMat);
      m.visible = false; sc.add(m);
      R.coinPool.push({ m: m, alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 0, spin: rnd(4, 9), ph: rnd(0, 6.28), sc: i % 3 === 0 ? 0.85 : 1.05 });
    }
  } catch (e) {}
  try { rushBuildScenery(sc); } catch (e) {} /* v84: 바이옴별 3D 소품 (나무·관목·바위·선인장·수정·고목·석주·횃불) */
  R.fx = rushMakeFx3D(R, W.createFX(sc)); /* v165: 스프라이트 풀 → 3D 퍼사드(LowPolyVFX 파편 · 프레임 예산 고 5/저 3) */
  /* v144 — 평면 링 폐지: 모든 R.fx.ring 호출을 3D 아크 리본 방사 + 사면체 파편 충격파로 라우팅 · 실제 3D 무기 GLB 투사체 풀 초기화 */
  try { R.fx.ring = function (x, z, o) { return rush144Shock(R, x, z, o); }; } catch (e) {}
  try { rush144InitProjectiles(R, sc); } catch (e) {}
  /* v171(44595): 무기 계열별 3D 투사체 풀(초승달 검기 · 화살 광선 · 에너지 오브 · 골드 탄환) */
  try { rushV171Projectiles(R, sc); } catch (e) {}
  /* v66(#52295): 본게임 PBR 그림자 무드 — 노면·성벽·성탑·수목·영웅·적 모두 접지 그림자 */
  try {
    if (R.deckMesh) R.deckMesh.receiveShadow = true;
    if (R.wallsMesh) { R.wallsMesh.castShadow = true; R.wallsMesh.receiveShadow = true; }
    if (R.crensMesh) { R.crensMesh.castShadow = true; R.crensMesh.receiveShadow = true; }
    sc.traverse(o => { if (!(o.isMesh || o.isSkinnedMesh)) return; if (o === R.deckMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || !m.isMeshStandardMaterial || m.transparent) return; if (o.geometry && (o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'CircleGeometry')) return; o.castShadow = true; o.receiveShadow = true; });
  } catch (e) {}
  return sc;
}

/* ================================================================ v84(#54521): 팡팡 러시! PBR 소품 — 바이옴별 3D 나무·바위·선인장·수정·고목 + 성벽 석주·횃불 */
const RUSH_SCN_KINDS = {
  forest:  ['rock', 'trunk', 'leaf', 'leaf2'],
  desert:  ['rock', 'cactus', 'dead'],
  snow:    ['rock', 'trunk', 'leaf', 'crystal'],
  swamp:   ['rock', 'trunk', 'leaf2', 'dead'],
  volcano: ['rock', 'dead', 'crystal'],
  sky:     ['rock', 'leaf2', 'crystal'],
  /* v163(44263): 스테이지 1~4 테마 — 단풍 숲 · 설원 소나무 · 야간 화산 고목/수정 */
  autumn:  ['rock', 'trunk', 'leaf', 'leaf2'],
  snowkingdom: ['rock', 'trunk', 'leaf', 'leaf2', 'crystal'],
  nightvolcano: ['rock', 'dead', 'crystal']
};
function rushScnColor(kind, bm, v){
  if (kind === 'rock') return bm.rock != null ? bm.rock : 0x8a8f9a;
  if (kind === 'leaf' || kind === 'cactus') return (v === 2 && bm.prop2 != null) ? bm.prop2 : (bm.prop != null ? bm.prop : 0x2a8f38);
  if (kind === 'leaf2') return (v === 1 && bm.prop != null) ? bm.prop : (bm.prop2 != null ? bm.prop2 : 0x4fc24a);
  if (kind === 'crystal') return bm.crystal != null ? bm.crystal : 0x8ff0ff;
  return 0xffffff;
}
function rushBuildScenery(sc){
  const R = AR.rush; if (!R || R.scn) return;
  const S = R.scn = { parts: [], flames: [], pillarMat: null, cryMat: null };
  const whiteMat = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, flatShading: true, envMapIntensity: 0.28 });
  const cryMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.15, emissive: 0x4a7ab0, emissiveIntensity: 0.85, flatShading: true, envMapIntensity: 0.35 }); S.cryMat = cryMat;
  const part = (geo, n, mat, kind) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; sc.add(m); const p = { mesh: m, n: n, kind: kind, base: [] }; S.parts.push(p); return p; };
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3();
  const push = (p, x, y, z, sx, sy, sz, rx, ry, rz) => { E.set(rx || 0, ry || 0, rz || 0); Q.setFromEuler(E); P.set(x, y, z); SC.set(sx, sy, sz); const m = new THREE.Matrix4(); m.compose(P, Q, SC); p.base.push(m); };
  const SLOTS = 13, NS = SLOTS * 2;
  const rockP = part(new THREE.DodecahedronGeometry(1, 0), NS, whiteMat(), 'rock');
  const trunkP = part(new THREE.CylinderGeometry(0.2, 0.32, 1, 6), NS * 2, new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.92, flatShading: true, envMapIntensity: 0.3 }), 'trunk');
  const coneP = part(new THREE.ConeGeometry(1, 1, 7), NS * 3, whiteMat(), 'leaf');
  const blobP = part(new THREE.IcosahedronGeometry(1, 1), NS * 3, whiteMat(), 'leaf2');
  const cacP = part(new THREE.CylinderGeometry(0.3, 0.34, 1, 8), NS * 3, whiteMat(), 'cactus');
  const deadP = part(new THREE.CylinderGeometry(0.07, 0.2, 1, 5), NS * 4, new THREE.MeshStandardMaterial({ color: 0x4a3a30, roughness: 0.95, flatShading: true, envMapIntensity: 0.3 }), 'dead');
  const cryP = part(new THREE.OctahedronGeometry(1, 0), NS * 3, cryMat, 'crystal');
  for (let i = 0; i < SLOTS; i++) {
    const z0 = 2 - i * 8.4;
    for (const sd of [-1, 1]) {
      const h = (i * 37 + (sd > 0 ? 11 : 23)) % 7;
      const bx = sd * (8.2 + (h % 4) * 0.95), bz = z0 - (h * 0.7);
      /* 바위 군집 */
      push(rockP, bx + sd * 1.3, 0.35 + (h % 3) * 0.15, bz, 1.1 + (h % 3) * 0.3, 0.8 + (h % 2) * 0.35, 1.0 + (h % 2) * 0.25, 0, i * 1.7 + sd, 0);
      /* 소나무(침엽수) 3단 */
      push(trunkP, bx, 1.0 + (h % 3) * 0.2, bz - 2.4, 1, 2.0 + (h % 3) * 0.4, 1);
      for (let c = 0; c < 3; c++) push(coneP, bx, 2.2 + (h % 3) * 0.25 + c * 1.25, bz - 2.4, 1.55 - c * 0.36, 1.9, 1.55 - c * 0.36, 0, i + c, 0);
      /* 활엽수 수관 3덩이 */
      push(trunkP, bx - sd * 0.5, 1.2, bz + 1.6, 1.15, 2.4, 1.15);
      for (let c = 0; c < 3; c++) push(blobP, bx - sd * 0.5 + (c - 1) * 1.0, 3.4 + (c === 1 ? 0.8 : 0), bz + 1.6 + (c % 2) * 0.5, 1.25 - c * 0.1, 1.05, 1.2, c * 0.4, c * 1.7 + i, 0);
      /* 선인장 몸통 + 팔 2개 */
      push(cacP, bx, 1.75 + (h % 2) * 0.3, bz - 0.4, 1.05, 3.5 + (h % 2) * 0.6, 1.05);
      push(cacP, bx - 0.62, 2.0 + (h % 2) * 0.3, bz - 0.4, 0.62, 1.5, 0.62);
      push(cacP, bx + 0.62, 2.3 + (h % 2) * 0.3, bz - 0.4, 0.62, 1.7, 0.62);
      /* 고목: 기울어진 줄기 + 가지 3개 */
      push(deadP, bx + sd * 0.4, 1.7, bz + 0.2, 1.25, 3.4, 1.25, 0, 0, sd * 0.16);
      push(deadP, bx + sd * 1.0, 3.0, bz + 0.1, 0.6, 1.7, 0.6, 0, 0, sd * 0.9);
      push(deadP, bx + sd * 0.1, 3.4, bz + 0.3, 0.55, 1.6, 0.55, 0.5, 0, -sd * 0.6);
      push(deadP, bx + sd * 0.5, 4.1, bz + 0.2, 0.45, 1.3, 0.45, -0.4, 0, sd * 0.5);
      /* 수정 3덩이 */
      for (let c = 0; c < 3; c++) push(cryP, bx + sd * 0.6 + (c - 1) * 0.7, 1.2 + (c === 1 ? 0.7 : 0), bz + 0.1 + (c % 2) * 0.5, 0.5, 1.7 - c * 0.15, 0.5, 0, c * 1.1, (c - 1) * 0.35);
    }
  }
  /* 성벽 위 석주 디테일 + 횃불 — v181 병렬2: 32 석주 + 16 불꽃 + 16 글로우 개별 메시(64 드로우콜) → InstancedMesh 3장 */
  try {
    const pilMat = new THREE.MeshStandardMaterial({ color: 0xdfe6f0, roughness: 0.82 }); S.pillarMat = pilMat;
    const pilItems = [], flItems = [], glItems = [];
    for (let i = 0; i < 16; i++) for (const sd of [-1, 1]) { const z = 6 - i * 10.2;
      pilItems.push({ x: sd * 6.05, y: 2.35, z: z });
      if (i % 2 === 0) {
        flItems.push({ x: sd * 6.05, y: 3.4, z: z, sx: 1.5, sy: 1.5, sz: 1.5, col: 0xffb060 });
        glItems.push({ x: sd * 6.05, y: 3.4, z: z, sx: 0.5, sy: 0.5, sz: 0.5, col: 0xffa64a });
      }
    }
    S.pilIM = rush181InstSet(sc, new THREE.BoxGeometry(1.15, 1.0, 1.15), pilMat, pilItems, { name: 'rush181Pillar', castShadow: true, receiveShadow: true });
    S.flameIM = rush181InstSet(sc, rush3dGeo('flame'), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false }), flItems, { name: 'rush181PillarFlame', renderOrder: 4 });
    S.flameItems = flItems; S.glowItems = glItems;
    const _icoLo2 = (AR.rush && AR.rush.v181LoGeo) || new THREE.IcosahedronGeometry(1, 0); _icoLo2.userData.rush3dShared = true;
    S.glowIM = rush181InstSet(sc, _icoLo2, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false, fog: false }), glItems, { name: 'rush181PillarGlow', renderOrder: 4 });
    S.flames = []; /* v181: 개별 불꽃 배열 폐지(인스턴스 색으로 바이옴 재칠) — 빈 배열로 호환 */
  } catch (e) {}
}
function rushApplyScenery(bm){
  const R = AR.rush; const S = R && R.scn; if (!S || !bm) return;
  const allow = RUSH_SCN_KINDS[bm.key] || RUSH_SCN_KINDS.forest;
  const zero = new THREE.Matrix4().makeScale(0, 0, 0); const col = new THREE.Color();
  for (const p of S.parts) {
    /* v181 병렬2: 바이옴에 없는 종류(예: 숲의 선인장·고목·수정)는 0 스케일로 그리던 것 → count 0(드로우콜·정점 처리 0) */
    const on = allow.indexOf(p.kind) >= 0, needC = p.kind !== 'trunk' && p.kind !== 'dead';
    if (!on) { if (p.mesh.visible !== false) p.mesh.visible = false; if (p.mesh.count !== 0) p.mesh.count = 0; continue; }
    const _n = Math.min(p.n, p.base.length);
    if (p.mesh.count !== _n) p.mesh.count = _n; if (p.mesh.visible !== true) p.mesh.visible = true;
    for (let i = 0; i < _n; i++) {
      p.mesh.setMatrixAt(i, p.base[i]);
      if (needC) { try { col.setHex(rushScnColor(p.kind, bm, i % 3)); p.mesh.setColorAt(i, col); } catch (e) {} }
    }
    p.mesh.instanceMatrix.needsUpdate = true; if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true;
  }
  if (S.cryMat) S.cryMat.emissive.setHex(bm.crystal != null ? bm.crystal : 0x4a7ab0);
  if (S.pillarMat) S.pillarMat.color.setHex(bm.cren != null ? bm.cren : 0xeef3f8);
  /* v181 병렬2: 개별 불꽃/글로우 재질 색 → 인스턴스 색 일괄 갱신 */
  if (S.flameIM && S.flameItems && S.glowIM && S.glowItems) { try { const _cf = new THREE.Color(), _cg = new THREE.Color(); _cf.setHex(bm.flame != null ? bm.flame : 0xffb060); _cg.setHex(bm.glow != null ? bm.glow : 0xffa64a); for (let i = 0; i < S.flameItems.length; i++) S.flameIM.setColorAt(i, _cf); S.flameIM.instanceColor.needsUpdate = true; for (let i = 0; i < S.glowItems.length; i++) S.glowIM.setColorAt(i, _cg); S.glowIM.instanceColor.needsUpdate = true; } catch (e) {} }
}
/* v51(#49091): 스테이지 바이옴 적용 — 노면·성벽·성탑·하늘·안개 팔레트 로테이션 */
function rushApplyBiome(){
  const R = AR.rush; const sc = R.scene; const bm = R.biome || rushBiomeFor(R.stage); if (!sc || !bm) return bm;
  try {
    /* v52: 단색 배경 → 바이옴별 수직 그라데이션 하늘 */
    { const _sky = rushSkyTexture(bm); if (_sky) sc.background = _sky; else sc.background = new THREE.Color(bm.bg); }
    if (sc.fog) { sc.fog.color.setHex(bm.fog); sc.fog.near = bm.fogN != null ? bm.fogN : 85; sc.fog.far = bm.far; } /* v84: 뿌연 안개 걷어냄 */
    const c = new THREE.Color();
    if (R.deckMesh) {
      let di = 0;
      for (let r = 0; r < 70; r++) for (let c2 = 0; c2 < 5; c2++) {
        c.setHex(c2 === 2 ? ((r % 2) ? bm.lane[0] : bm.lane[1]) : ((r + c2) % 2 ? bm.deck[0] : bm.deck[1])); R.deckMesh.setColorAt(di++, c);
      }
      R.deckMesh.instanceColor.needsUpdate = true;
    }
    if (R.wallsMesh) { let wi = 0; for (let r = 0; r < 70; r++) for (const sd of [-1, 1]) { c.setHex(r % 2 ? bm.wall[0] : bm.wall[1]); R.wallsMesh.setColorAt(wi++, c); } R.wallsMesh.instanceColor.needsUpdate = true; }
    if (R.crenMat) R.crenMat.color.setHex(bm.cren);
    if (R.wallMat2) R.wallMat2.color.setHex(bm.cren);
    if (R.towerMat) R.towerMat.color.setHex(bm.tower);
    if (R.v181Roof) rush181SetAllColors(R.v181Roof, bm.roof); else if (R.roofMats) R.roofMats.forEach(m => m.color.setHex(bm.roof));
    /* v56(기준표 §14-4/§14-5): 저폴리 구름·덤불·나무·조명까지 바이옴 팔레트 로테이션 */
    /* v82: 구름 색을 하늘·안개와 섞어 원경일수록 하늘에 녹아들게 — 클러스터별 편차로 단조로움 제거 */
    /* v181 병렬2: 구름 클러스터별 색 → InstancedMesh 인스턴스 색으로 일괄 적용 · 구름 재질 emissive 는 바이옴 단일값 */
    if (R.v181Clouds && R.cloudMats && R.cloudMats[0]) {
      const _cm = R.cloudMats[0]; const _base = new THREE.Color(bm.cloudCol != null ? bm.cloudCol : 0xffffff); const _cc = new THREE.Color();
      for (let i = 0; i < 16; i++) {
        _cc.copy(_base);
        if (bm.key === 'volcano' || bm.key === 'nightvolcano') _cc.lerp(new THREE.Color(bm.key === 'nightvolcano' ? 0x140a1e : 0x3a1a14), 0.32 + (i % 3) * 0.08); else if (bm.key === 'swamp') _cc.lerp(new THREE.Color(0x7e988a), 0.2 + (i % 3) * 0.07); else if (bm.key === 'autumn') _cc.lerp(new THREE.Color(bm.fog), 0.16 + (i % 3) * 0.06); else _cc.lerp(new THREE.Color(bm.fog), 0.06 + (i % 3) * 0.05 + (i >= 8 ? 0.1 : 0));
        R.v181Clouds.setColorAt(i, _cc);
      }
      R.v181Clouds.instanceColor.needsUpdate = true;
      _cm.emissive.setHex((bm.key === 'volcano' || bm.key === 'nightvolcano') ? 0x3a140f : bm.key === 'swamp' ? 0x6a8a70 : bm.key === 'sky' ? 0xa98ae0 : bm.key === 'autumn' ? 0xff9a5a : bm.key === 'snowkingdom' ? 0xcfe4ff : 0xffffff);
      _cm.emissiveIntensity = (bm.key === 'volcano' || bm.key === 'nightvolcano') ? 0.3 : (bm.key === 'autumn' || bm.key === 'snowkingdom') ? 0.10 : 0.04;
    }
    if (R.v181SoftClouds && R.v181SoftCloudMat) {
      try { R.v181SoftCloudMat.color.setHex(bm.cloudCol != null ? bm.cloudCol : 0xffffff); R.v181SoftCloudMat.opacity = (bm.key === 'volcano' || bm.key === 'nightvolcano') ? 0.22 : bm.key === 'swamp' ? 0.3 : bm.key === 'snow' || bm.key === 'snowkingdom' ? 0.5 : bm.key === 'autumn' ? 0.36 : 0.42; } catch (e) {}
    }
    /* v181 병렬2: 덤불(인스턴스) 바이옴 색 — 짝/홀 교대 유지 */
    if (R.v181Bush && R.bushItems) { try { const _cb = rush181Scr().col; for (let i = 0; i < R.bushItems.length; i++) { _cb.setHex(R.bushItems[i].alt ? bm.prop : bm.prop2); R.v181Bush.setColorAt(i, _cb); } R.v181Bush.instanceColor.needsUpdate = true; } catch (e) {} }
    if (R.treeObjs) R.treeObjs.forEach(o => { o.visible = bm.tree !== false; });
    if (R.archMesh) R.archMesh.material.color.setHex(bm.tower);
    /* v84(#54521): 낮은 앰비언트 + 강한 방향광 → 진한 명암 대비 PBR */
    /* v185: 하늘광 +35% · 주광 +8% · 보조/림 보강 — 밋밋해진 바닥·캐릭터에 따뜻한 대비와 입체감 복원(점광원 추가 0) */
    const _lk185 = (rush185GfxProfile() === 'low') ? 1.0 : 1.0;
    if (R.hemi) { R.hemi.color.setHex(bm.hemiSky != null ? bm.hemiSky : 0xfff4e2); R.hemi.groundColor.setHex(bm.hemiG != null ? bm.hemiG : 0x86b86a); R.hemi.intensity = (bm.hemi != null ? bm.hemi : 0.22) * 1.35 * _lk185; }
    if (R.dirLight) { R.dirLight.color.setHex(bm.dirCol != null ? bm.dirCol : 0xfff0cc); R.dirLight.intensity = (bm.dirI != null ? bm.dirI : 1.38) * 1.08; }
    if (R.fillLight) R.fillLight.intensity = (rush185GfxProfile() === 'low') ? 0.10 : 0.18;
    if (R.rimLight) R.rimLight.intensity = (rush185GfxProfile() === 'low') ? 0.16 : (rush185GfxProfile() === 'high' ? 0.34 : 0.24);
    try { rushApplyScenery(bm); } catch (e) {}
    if (R.speedLines) R.speedLines.forEach(d => { d.col = (d.baseCol != null ? d.baseCol : bm.edge); });
    if (R.speedBoostLines) R.speedBoostLines.forEach(d => { d.col = (d.baseCol != null ? d.baseCol : bm.edge); });
  } catch (e) {}
  return bm;
}
/* v171(44595): 무기 계열별 3D 투사체 셰이더 — 흰 코어 + 계열색 셰이프(인스턴스 컬러) · opaque */
function rushV171ProjMat(){
  return new THREE.ShaderMaterial({
    uniforms: {},
    vertexShader: [
      'varying vec3 vN; varying vec3 vV; varying vec3 vCol;',
      'void main(){',
      '  #ifdef USE_INSTANCING',
      '    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
      '    float l0 = max(1e-4, dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz));',
      '    float l1 = max(1e-4, dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz));',
      '    float l2 = max(1e-4, dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz));',
      '    vec3 ns = normal / sqrt(vec3(l0, l1, l2));',
      '    vec3 ni = vec3(instanceMatrix[0].xyz) * ns.x + vec3(instanceMatrix[1].xyz) * ns.y + vec3(instanceMatrix[2].xyz) * ns.z;',
      '    vN = normalize((viewMatrix * vec4(normalize(ni), 0.0)).xyz);',
      '    #ifdef USE_INSTANCING_COLOR',
      '      vCol = instanceColor;',
      '    #else',
      '      vCol = vec3(1.0);',
      '    #endif',
      '  #else',
      '    vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '    vN = normalize(normalMatrix * normal);',
      '    vCol = vec3(1.0);',
      '  #endif',
      '  vV = normalize(-mv.xyz);',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'varying vec3 vN; varying vec3 vV; varying vec3 vCol;',
      'void main(){',
      '  float ndv = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);',
      '  float core = smoothstep(0.08, 0.78, ndv);',
      '  vec3 col = mix(vCol * 0.95, vec3(1.0), 0.16 + 0.58 * core);', /* v182 병렬 1 (#44711·#44713): 흰 코어 비중을 낮춰 시안·골드·화염 색이 살아나게(흰 원뿔화 0) */
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n'),
    toneMapped: false
  });
}
/* ================================================================ v175 병렬5(44648) — 러시 투사체 VFX 대수술 (오픈소스 GLSL 정석 이식)
   · 외부 패키지 0 · 드로우콜 추가 0(계열별 InstancedMesh 1콜 그대로) · 매 프레임 new THREE.* 0
   ① majidmanzarpour/threejs-game-skills — createArcRibbonGeometry:
        taper(u) = 1.0 - widthTaper * |u*2-1|^2.2 (양끝이 뾰족하게 사라지는 유선형 날) · bankAngle 로 단면을 기울여 입체감
        UV: U=호 길이[0..1] · V=폭[0..1] (바깥 날 0 → 안쪽 등 1) → 1회 빌드 후 InstancedMesh 1콜로 공유
   ② cortiz2894/charged-blast-vfx — 3색 그라디언트 + Fresnel ShaderMaterial:
        edge = sin(vUv.y*PI) · fade = smoothstep(0,0.18,vUv.x)*(1-smoothstep(0.55,1,vUv.x))
        col = mix(rimCol, coreCol, pow(edge,2)) + rim*fresnel · depthWrite:false · transparent:true · DoubleSide · NormalBlending(과포화 0) */
function rushV175ArcRibbonGeo(opt){
  opt = opt || {};
  const R = opt.radius != null ? +opt.radius : 0.56, W = opt.width != null ? +opt.width : 0.27;
  const arc = opt.arc != null ? +opt.arc : Math.PI * 1.16, seg = Math.max(4, (opt.seg | 0) || 22);
  const a0 = opt.a0 != null ? +opt.a0 : -0.26, widthTaper = opt.widthTaper != null ? +opt.widthTaper : 0.96, taperPow = opt.taperPow != null ? +opt.taperPow : 2.2;
  const bank = opt.bank != null ? +opt.bank : 0.42, thick = opt.thickness != null ? +opt.thickness : 0.055;
  const rows = seg + 1, pos = new Float32Array(rows * 4 * 3), uv = new Float32Array(rows * 4 * 2), idx = [];
  const cb = Math.cos(bank), sb = Math.sin(bank);
  for (let i = 0; i < rows; i++) {
    const u = i / seg;
    const taper = Math.max(0.03, 1.0 - widthTaper * Math.pow(Math.abs(u * 2.0 - 1.0), taperPow));
    const th = a0 + u * arc, cs = Math.cos(th), sn = Math.sin(th);
    const hw = (W / 2) * taper, thin = (thick / 2) * (0.22 + 0.78 * taper);
    /* 단면 4정점: [0]=바깥날·앞 [1]=안쪽등·앞 [2]=안쪽등·뒤 [3]=바깥날·뒤 — 뱅킹(bank)으로 단면을 기울여 입체감 */
    const dOut = hw, dIn = -hw * 0.82;
    for (let j = 0; j < 4; j++) {
      const d = (j === 0 || j === 3) ? dOut : dIn;
      const side = (j < 2) ? 1 : -1;
      const rr = R + d * cb, z = d * sb + side * thin;
      const b3 = (i * 4 + j) * 3;
      pos[b3] = cs * rr; pos[b3 + 1] = sn * rr; pos[b3 + 2] = z;
      const b2 = (i * 4 + j) * 2;
      uv[b2] = u; uv[b2 + 1] = (j === 0 || j === 3) ? 0 : 1;
    }
  }
  const quad = function(p0, p1, p2, p3){ idx.push(p0, p1, p2, p0, p2, p3); };
  for (let i = 0; i < seg; i++) {
    const a = i * 4, n = (i + 1) * 4;
    quad(a + 0, a + 1, n + 1, n + 0);   /* 앞면 */
    quad(a + 2, n + 2, n + 3, a + 3);   /* 뒷면 */
    quad(a + 0, n + 0, n + 3, a + 3);   /* 바깥 날(앞날) 림 */
    quad(a + 1, a + 2, n + 2, n + 1);   /* 안쪽 등 림 */
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.userData = { ribbon: true, radius: R, width: W, arc: arc, seg: seg, rows: rows, bank: bank, thickness: thick };
  return g;
}
function rushV175ArcMat(){
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: [
      'uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vCol;',
      'void main(){',
      '  vUv = uv;',
      '  #ifdef USE_INSTANCING',
      '    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
      '    float l0 = max(1e-4, dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz));',
      '    float l1 = max(1e-4, dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz));',
      '    float l2 = max(1e-4, dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz));',
      '    vec3 ns = normal / sqrt(vec3(l0, l1, l2));',
      '    vec3 ni = vec3(instanceMatrix[0].xyz) * ns.x + vec3(instanceMatrix[1].xyz) * ns.y + vec3(instanceMatrix[2].xyz) * ns.z;',
      '    vN = normalize((viewMatrix * vec4(normalize(ni), 0.0)).xyz);',
      '    #ifdef USE_INSTANCING_COLOR',
      '      vCol = instanceColor;',
      '    #else',
      '      vCol = vec3(1.0);',
      '    #endif',
      '  #else',
      '    vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '    vN = normalize(normalMatrix * normal);',
      '    vCol = vec3(1.0);',
      '  #endif',
      '  vV = normalize(-mv.xyz);',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vCol;',
      'void main(){',
      '  float edge = sin(vUv.y * 3.14159265);',
      '  float fade = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.55, 1.0, vUv.x));',
      '  float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);',
      '  float pulse = 0.88 + 0.12 * sin(vUv.x * 14.0 - uTime * 18.0);',
      '  vec3 rim = vCol * 0.95;',
      '  vec3 core = mix(vCol, vec3(1.0), 0.80);',
      '  vec3 gold = vec3(1.0, 0.82, 0.42);',
      '  vec3 col = mix(rim, core, pow(edge, 2.0)) + (rim * 0.45 + gold * 0.38) * fres;',
      '  float a = clamp(fade * (0.30 + 0.70 * pow(edge, 1.15)) * pulse, 0.0, 1.0);',
      '  gl_FragColor = vec4(col * pulse, a);',
      '}'
    ].join('\n'),
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending, toneMapped: false
  });
}
function rushV171Projectiles(R, sc){
  if (!R || !sc || typeof THREE === 'undefined') return null;
  try {
    var pools = {}; var fams = ['slash', 'arrow', 'orb', 'bullet'];
    for (var fi = 0; fi < fams.length; fi++) {
      var fam = fams[fi], S = RUSH_V171_PROJ_STYLE[fam], geo;
      if (S.shape === 'crescent') { geo = rushV175ArcRibbonGeo(S); }  /* v175: Torus → 유선형 테이퍼 3D 검기 리본(양끝 뾰족 · 뱅킹 · U/V UV) */
      else if (S.shape === 'arrow') { geo = new THREE.ConeGeometry(S.radius, S.len, 6); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, S.len / 2); }  /* 촉은 z=0 · 꼬리는 +Z */
      else if (S.shape === 'orb') { geo = new THREE.IcosahedronGeometry(S.radius, 1); }
      else { geo = new THREE.OctahedronGeometry(S.radius, 0); }
      var pmat = (fam === 'slash') ? rushV175ArcMat() : rushV171ProjMat();  /* v175: 검기 호 = UV 그라디언트 + Fresnel 2톤 셰이더 */
      var mesh = new THREE.InstancedMesh(geo, pmat, RUSH_V171_PROJ_CAP);
      mesh.name = 'rushV171Proj_' + fam; mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.count = 0; mesh.visible = false;
      var m0 = new THREE.Matrix4().makeTranslation(0, -60, 0), c0 = new THREE.Color(0xffffff);
      for (var i = 0; i < RUSH_V171_PROJ_CAP; i++) { mesh.setMatrixAt(i, m0); mesh.setColorAt(i, c0); }
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      sc.add(mesh);
      pools[fam] = { mesh: mesh, n: 0, mat: pmat };
    }
    R.v171Proj = { ready: true, cap: RUSH_V171_PROJ_CAP, pools: pools, arcMat: (pools.slash && pools.slash.mat) || null };
    return R.v171Proj;
  } catch (e) { R.v171Proj = null; return null; }
}
/* v171(44595): OVERDRIVE 스피드 라인 오버레이 DOM 확보(#arcadePlay 안) */
function rushV171OdOverlayEnsure(){
  try {
    var el = document.getElementById('rushOdSpeed');
    if (!el) { el = document.createElement('div'); el.id = 'rushOdSpeed'; el.setAttribute('aria-hidden', 'true'); var host = document.getElementById('arcadePlay') || document.body; host.appendChild(el); }
    return el;
  } catch (e) { return null; }
}
/* v175 병렬5: 러시 투사체 렌더 스크래치 — 매 프레임 new THREE.Matrix4/Quaternion/Vector3/Color/Euler 6개 생성 → 0개(1회 생성 후 재사용) */
var _RUSH175_PROJ_SCR = null;
function rushV175ProjScr(){
  if (_RUSH175_PROJ_SCR) return _RUSH175_PROJ_SCR;
  _RUSH175_PROJ_SCR = { m4: new THREE.Matrix4(), q4: new THREE.Quaternion(), p4: new THREE.Vector3(), s4: new THREE.Vector3(1, 1, 1), col4: new THREE.Color(), e4: new THREE.Euler() };
  return _RUSH175_PROJ_SCR;
}
function updateRushInstances(dt){
  const R = AR.rush; const t = R.t; dt = dt || 0.016;
  /* v182: 모바일 적·보스 mixer 10Hz 누적 · perfTier 2 = 비필수 회전/바운스 생략 */
  const _mob182 = rush182Mobile(), _tier182 = rush182Tier(), _off182 = _tier182 >= 2;
  const _decoTick182 = _tier182 === 0 || ((R._frS || 0) % (_tier182 >= 2 ? 4 : 2)) === 0;
  if (_mob182) R._epAnimAcc = (R._epAnimAcc || 0) + dt;
  const _animTick182 = !_mob182 || R._epAnimAcc >= RUSH_V182_ENEMY_ANIM_STEP;
  const _animDt182 = _mob182 ? R._epAnimAcc : dt;
  if (_mob182 && _animTick182) R._epAnimAcc = 0;
  R._bulVisThin = rushBulletVisThin(R); /* v163(44263): 프레임당 탄 시각 절제 배율(1 또는 2) */
  /* v99(#55578): 머즐 플래시 감쇠 · 오크통 보상 아이콘 둥둥 */
  if (R.muzzlePool) for (let mi = 0; mi < R.muzzlePool.length; mi++) {
    const m = R.muzzlePool[mi]; if (!m.on) continue;
    m.t += dt; const mu = m.t / m.max;
    if (mu >= 1) { m.on = false; m.grp.visible = false; continue; }
    const mk = 1 - mu; m.matO.opacity = 0.55 * mk; m.matI.opacity = 0.62 * mk; /* v170(44476): 거대 별 섬광 폐지 — 작은 총구 불꽃 콘만 */ m.sp.material.opacity = 0; m.sp.scale.setScalar(0.01);
  }
  /* v100(#55629): 보스 격파 3D 코인 분수 — 포물선 상승·낙하·바운스·회전(머티리얼 공유 → 투명도 대신 스케일 페이드) */
  if (R.coinPool) for (let ci = 0; ci < R.coinPool.length; ci++) {
    const c = R.coinPool[ci]; if (!c.alive) continue;
    c.t += dt; c.vy -= 17.5 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
    if (c.y < 0.18) { c.y = 0.18; c.vy = Math.abs(c.vy) * 0.42; c.vx *= 0.68; c.vz *= 0.68; if (c.t > 0.45 && Math.abs(c.vy) < 1.3) { c.vy = 0; c.vx = 0; c.vz = 0; } }
    c.m.position.set(c.x, c.y, c.z);
    c.m.rotation.y += c.spin * dt; c.m.rotation.x = Math.sin(c.t * 3 + c.ph) * 0.5;
    const fade = c.t > c.life - 0.3 ? Math.max(0, (c.life - c.t) / 0.3) : 1;
    c.m.scale.setScalar((c.sc || 1) * fade * (0.92 + 0.08 * Math.sin(c.t * 18 + c.ph)));
    if (fade <= 0.02 || c.t >= c.life) { c.alive = false; c.m.visible = false; }
  }
  if (R.hazards) for (let hi2 = 0; hi2 < R.hazards.length; hi2++) {
    const h = R.hazards[hi2]; if (h.kind !== 'oak' || !h.alive) continue;
    const bob = Math.sin(t * 3.2 + h.bob) * 0.12;
    if (h.icon) { h.icon.position.y = h.iconBaseY + bob; h.icon.rotation.z = Math.sin(t * 2.4 + h.bob) * 0.07; }
    if (h.halo) { h.halo.position.y = h.iconBaseY + bob; const hs = 0.86 + 0.08 * Math.sin(t * 5 + h.bob); h.halo.scale.set(hs, hs, hs); }
  }
  // 아군 대형: 주인공 뒤 V자 후방 — v120(#59502): 5열 28명까지 증설 · 29명 초과분은 정예 황금 오라로 승격 · ×게이트 순간 군단 팽창 펄스(대형·크기·링이 한 번에 부풀었다가 돌아온다)
  /* 저사양(W.quality==='low')은 기존처럼 18명 캡 유지 — 정예 오라·HUD 팝·화력은 그대로 */
  /* v182: 모바일 분대 표시 12명 캡(28→12) — R.squadN·화력·게이트 숫자는 그대로 */
  const _sqCap182 = rush182SquadVisCap();
  const nDraw = Math.min(_sqCap182, (W.quality === 'low') ? 18 : RUSH_SQUAD_VIS_CAP, rushSquadDrawCount(R)); R._squadDrawn = nDraw;
  const _frS = (R._frS = (R._frS || 0) + 1);
  const _eliteN = rushSquadEliteCount(R.squadN); R._squadElite = _eliteN;
  const _overflowK = rushSquadOverflowK(R.squadN);
  const _pulseK = rushSquadPulseK(R);
  const _maxOx = rushFormationMaxOx(nDraw);
  const _oxK = 1 + 0.16 * _pulseK + 0.10 * _overflowK;
  const _zK = 1 + 0.24 * _pulseK + 0.12 * _overflowK;
  const _sizeK = 1 + 0.14 * _pulseK;
  /* v120: 다리 벽 쪽에서 대형이 밖으로 잘리지 않게 좌/우 남은 공간에 맞춰 압축 핏 + 최종 x는 레인 안(±4.62m)으로 클램프 */
  const _roomR = Math.max(0.15, 4.62 - (R.squadX || 0)), _roomL = Math.max(0.15, 4.62 + (R.squadX || 0));
  const _fitMax = Math.max(0.01, _maxOx * _oxK);
  const _fitR = Math.min(1, _roomR / _fitMax), _fitL = Math.min(1, _roomL / _fitMax);
  /* v56(기준표 §14-3): 피격 직후 0.85초 무적 — 14Hz 깜빡임으로 무적 상태를 보여 준다 */
  const blinkHide = (R.invulnT || 0) > 0 && (Math.floor(R.invulnT * 14) % 2) === 0;
  for (let i = 0; i < R.squadPool.length; i++) {
    const q = R.squadPool[i];
    /* v143 — 탈락 0.9s: 분대 펫들이 사방으로 튕겨 나간다 */
    if (R.over && !R.won && (R.deathT || 0) > 0 && q.pet && q.pet.group && q.pet.group.visible) {
      const _el = Math.max(0, 0.9 - R.deathT);
      q.pet.group.position.set((q.svx0 || 0) + (q.svx || 0) * _el, Math.max(0.05, (q.svy0 || 0) + (q.svy || 0) * _el - 9.0 * _el * _el), (q.svz0 || 0) + (q.svz || 0) * _el);
      q.pet.group.rotation.z = (q.svr || 0) * _el; q.pet.group.rotation.x = (q.svr || 0) * _el * 0.6;
      if (q.aura) q.aura.visible = false;
      continue;
    }
    if (i >= nDraw) { if (q.pet.group.visible) q.pet.group.visible = false; if (q.aura && q.aura.visible) q.aura.visible = false; continue; }
    /* v111(#43659): 0.62× 컴팩트 · 주인공(1.35× · 앞줄 중앙 · 발밑 밝은 원형 링) 뒤 V자 후방(v120: 2→4→6→8→8, 합 28) */
    const vf = rushSquadVOffset(i, nDraw);
    const _pre = (q.popDelay || 0) > 0; if (_pre) q.popDelay = Math.max(0, q.popDelay - dt);
    const hop = _off182 ? 0 : Math.abs(Math.sin(t * 9 + q.ph)) * 0.16; const pop = _pre ? 0.45 : (q.popT > 0 ? 1 + Math.sin(q.popT * 16) * 0.42 * q.popT : 1);
    const _isElite = i < _eliteN;
    /* v143 — 분대 정예(8명마다)는 기존 8종 무기 중 하나를 들어 무기 가짓수가 늘어난다 */
    if (q.hero && _isElite) { const _kit = RUSH_SQUAD_KIT_KEYS[i % RUSH_SQUAD_KIT_KEYS.length]; if (q._kit !== _kit) { q._kit = _kit; try { rushAttachWeapon(q.pet, R.weapon || 'dagger', _kit); } catch (e) {} } } else if (q.hero && q._kit) { q._kit = null; try { rushAttachWeapon(q.pet, R.weapon || 'dagger', null); } catch (e) {} }
    const _ox = vf.ox * _oxK * (vf.ox > 0 ? _fitR : _fitL);
    const _oz = vf.z * _zK;
    q.pet.group.visible = !blinkHide; q.pet.group.position.set(clamp(R.squadX + _ox + (_off182 ? 0 : Math.sin(t * 3 + q.ph) * 0.05), -4.62, 4.62), hop, _oz + (R.recoil || 0) * 0.08);
    q.pet.group.rotation.y = Math.PI + (_off182 ? 0 : Math.sin(t * 5 + q.ph) * 0.12); q.pet.group.scale.setScalar((q.baseScale || 1) * RUSH_SQUAD_VIS_SCALE * RUSH_V164_SQUAD_SCALE_K * pop * _sizeK * (_isElite ? 1.14 : 1)); /* v164(44298): 분대 최소 크기 고정(×1.85) — 개미처럼 작아 보이던 0.44~0.53m → 0.81~0.98m */
    if (q.aura) { q.aura.visible = _isElite && !blinkHide; if (_isElite) { const _as = 1 + 0.08 * Math.sin(t * 8 + q.ph * 2); q.aura.scale.set(_as, _as, 1); } }
    if (!_pre && q.popT > 0) q.popT = Math.max(0, q.popT - dt * 2.6);
    /* v182: 모바일 분대 본 갱신 — 앞 6명만 매 프레임, 나머지 짝/홀 교대(28×매프레임 → 12명 · 9회/프레임) */
    const _sqFull = _mob182 ? 6 : 12; const _sqUpd = (i < _sqFull) || (((_frS + i) & 1) === 0);
    if (q.hero) { try { q.pet.play((i % 4 === 3) ? 'Running_B' : 'Running_A', (q.speedK || 1) * (1.05 + (i % 3) * 0.09)); if (_sqUpd) q.pet.update(dt * (i < _sqFull ? 1 : 2)); } catch (e) {} }
    else { try { q.pet.setState('run'); q.pet.play('run', { timeScale: 1.25 + (i % 3) * 0.1 }); if (_sqUpd) q.pet.update(dt * (i < _sqFull ? 1 : 2)); } catch (e) {} }
  }
  // 적 — 3계열 실루엣/색/덩치 + 피격 팝/넉백
  for (const p of R.epool) {
    if (!p.active) { if (p.group.visible) p.group.visible = false; continue; }
    if (p.dying) {
      p.dieT -= dt;
      /* v185: 사망 Scale Pop — 1 → 1.55× 로 팡 튀었다가 0.3× 로 오므라들며 사라진다 */
      const _dp = 1 - Math.max(0, p.dieT) / RUSH_V177_DIE_T;
      const _db = p.deathBase || 1;
      p.group.scale.setScalar(_db * (_dp < 0.28 ? 1 + RUSH_V185_DIE_POP * (_dp / 0.28) : 1.55 - 1.27 * Math.min(1, Math.max(0, (_dp - 0.28) / 0.72))));
      /* v185: 사망 순간 흰 섬광 — flashT 가 끝나면 원래 발광(정예 금빛/기본)으로 */
      if (p.flashT > 0) { p.flashT -= dt; if (p.flashT <= 0) for (const mm of p.mats) if (mm.emissive) { if (p.deathElite) { mm.emissive.setHex(0xffa000); mm.emissiveIntensity = 0.8; } else { mm.emissive.setHex(mm.userData.baseEmissive || 0); mm.emissiveIntensity = mm.userData.baseEmissiveI != null ? mm.userData.baseEmissiveI : 0; } } }
      /* v182: 모바일 사망 모션 mixer 10Hz · 먼 z<-28 적은 정지 자세(스킵) */
      if (p.dieT > 0) { if (_mob182) { if (_animTick182 && p.enemyRef && p.enemyRef.z >= RUSH_V182_FAR_Z) p.mixer.update(_animDt182); } else p.mixer.update(dt); }
      else { p.dying = false; p.active = false; p.group.visible = false; p.group.scale.setScalar(1); if (p.enemyRef) p.enemyRef.ep = null; }
      continue;
    }
    const e = p.enemyRef; if (!e || !e.alive) { p.active = false; p.group.visible = false; continue; }
    const isB = p.role === 'brute';
    /* v182: 모바일 먼 적(z < -28)은 정지 자세 — 바운스·틸트·회전 갱신 0 · perfTier 2 는 근거리도 비필수 바운스 생략 */
    const _far182 = _mob182 && e.z < RUSH_V182_FAR_Z;
    if (_far182 || _off182) {
      p.group.position.set(e.x, 0, e.z);
      p.group.rotation.y = p.dino ? 0 : Math.PI; p.group.rotation.z = 0;
    } else {
      p.group.position.set(e.x, Math.abs(Math.sin(t * (p.dino ? (isB ? 8 : 13) : 8) + e.ph)) * (isB ? 0.05 : 0.08), e.z);
      p.group.rotation.y = (p.dino ? 0 : Math.PI) + (e.chargeT > 0 ? Math.sin(t * 34) * 0.14 : 0);
      p.group.rotation.z = p.dino ? Math.sin(t * (isB ? 8 : 15) + (e.ph || 0)) * (isB ? 0.025 : 0.055) : 0;
    }
    const pop = e.hitT > 0 ? Math.min(1, e.hitT / 0.12) : 0;
    /* v185(#73335): 피격 반응 — 맞는 즉시 스쿼시(가로 +16% · 세로 −16% → 탄성 복귀) */
    const _eb = (e.elite ? (isB ? 1.26 : 1.18) : 1);
    if (pop > 0) { const _sq = RUSH_V185_HIT_SQUASH * pop; p.group.scale.set(_eb * (1 + _sq), _eb * (1 - _sq), _eb * (1 + _sq * 0.5)); }
    else p.group.scale.setScalar(_eb);
    /* v104(#56473): 졸개 LOD — 본 애니메이션 생략(정지 자세) · v182: 모바일은 비졸개도 10Hz 스로틀, 먼 적은 스킵 */
    if (!p.lite || p.dying) { if (_mob182) { if (_animTick182 && !_far182) p.mixer.update(_animDt182); } else p.mixer.update(dt); }
    if (p.glow) p.glow.material.opacity = (isB ? 0.14 : 0.04) + 0.03 * Math.sin(t * (isB ? 7 : 9) + (e.ph || 0));
    if (p.flashT > 0) { p.flashT -= dt; if (p.flashT <= 0) for (const mm of p.mats) if (mm.emissive) { if (e.elite) { mm.emissive.setHex(0xffa000); mm.emissiveIntensity = 0.8; } else { mm.emissive.setHex(mm.userData.baseEmissive || 0); mm.emissiveIntensity = mm.userData.baseEmissiveI != null ? mm.userData.baseEmissiveI : 0; } } }
    if (e.hitT > 0) { e.hitT -= dt; if (e.hitT <= 0 && !p.dying) svPlay(p, 'run', isB ? 0.95 : 1.15); }
  }
  /* v185: 접지 그림자 — 분대·리더·적을 InstancedMesh 1콜로(그림자 OFF 모바일에서도 둥둥 뜨는 느낌 0) */
  if (R.contactSh) {
    try {
      const _cs = v185Scr(); let ci = 0; const _capC = RUSH_V185_CONTACT_MAX;
      for (let k = 0; k < nDraw && k < R.squadPool.length && ci < _capC; k++) { const q = R.squadPool[k]; if (!q || !q.pet || !q.pet.group || !q.pet.group.visible) continue; const gp = q.pet.group.position; const sx = q.pet.group.scale.x || 0.5; v185ContactAdd(_cs, R.contactSh, ci++, gp.x, gp.z, Math.max(0.55, sx * 1.45), 0.028); }
      if (R.leader && R.leader.group && R.leader.group.visible && ci < _capC) { const lp = R.leader.group.position; const lx = R.leader.group.scale.x || 1; v185ContactAdd(_cs, R.contactSh, ci++, lp.x, lp.z, Math.max(1.0, lx * 1.05), 0.032); }
      for (const p of R.epool) { if (ci >= _capC) break; if (!p.active || p.dying || !p.group.visible) continue; const gp = p.group.position; v185ContactAdd(_cs, R.contactSh, ci++, gp.x, gp.z, (p.role === 'brute' ? 2.6 : 1.35) * (p.group.scale.x || 1), 0.026); }
      if (R.boss && R.bossGroup && R.bossGroup.visible && ci < _capC) { const bp = R.bossGroup.position; v185ContactAdd(_cs, R.contactSh, ci++, bp.x, bp.z, 3.8, 0.03); }
      if (R.contactSh.count !== ci) R.contactSh.count = ci;
      if (R.contactSh.visible !== (ci > 0)) R.contactSh.visible = ci > 0;
      if (ci > 0) R.contactSh.instanceMatrix.needsUpdate = true;
      R._contactN = ci;
    } catch (e) {}
  }
  /* v170(44476): 캡슐 트레이서 렌더 — 단일 InstancedMesh(1드로우콜) · 흰 코어 + 무기색 셰이프 · 0 GC */
  /* v175 병렬5: 스크래치 재사용(매 프레임 new THREE.* 0) */
  const _PS = rushV175ProjScr(), m4 = _PS.m4, q4 = _PS.q4, p4 = _PS.p4, s4 = _PS.s4, col4 = _PS.col4, e4 = _PS.e4;
  if (R.tracerMesh) {
    let ti = 0; const _thin = R._bulVisThin || 1;
    const _v171skip = !!(R.v171Proj && R.v171Proj.ready); /* v171: 계열별 3D 투사체가 있으면 얇은 캡슐 이쑤시개는 그리지 않는다 */
    for (let i = 0; i < R.bullets.length; i++) {
      const b = R.bullets[i]; if (!b || !b.alive) continue;
      if (_v171skip) continue;
      if (_thin === 2 && (i & 1)) continue; /* v163: 과밀 시 짝수 탄 시각 생략 */
      if (ti >= R.bulletCap) break;
      const sk = b.sk || 1;
      const stl = rushTracerStyle(b.wid || R.weapon, b.kind);      /* v170(44523): 무기별 색·길이·굵기·분산 각도 */
      const girth = stl.girth * (0.94 + 0.06 * Math.min(1.6, sk));
      /* 분산 각도 — 탄마다 결정적 해시로 살짝 기울여 일렬 벽이 아닌 부채꼴 탄막으로 보이게 */
      const _jit = (((i * 53 + 11) % 97) / 96) - 0.5;
      e4.set(0, 0, _jit * (stl.spread || 0.1));
      q4.setFromEuler(e4);
      p4.set(b.x, b.y != null ? b.y : 1.02, b.z);
      s4.set(girth, girth, stl.len * Math.min(1.35, 0.94 + 0.22 * (sk - 1)));
      m4.compose(p4, q4, s4);
      R.tracerMesh.setMatrixAt(ti, m4);
      col4.setHex(b.col != null ? b.col : stl.col);
      R.tracerMesh.setColorAt(ti, col4);
      ti++;
    }
    if (R._tracerN !== ti) { R.tracerMesh.count = ti; R.tracerMesh.visible = ti > 0; R._tracerN = ti; }
    if (ti > 0) { R.tracerMesh.instanceMatrix.needsUpdate = true; if (R.tracerMesh.instanceColor) R.tracerMesh.instanceColor.needsUpdate = true; }
  }
  /* v171(44595): 무기 계열별 3D 투사체 렌더 — v175 병렬5(44648): 유선형 3D 검기 호(리본) · 화살 광선 · 에너지 오브 · 에너지 트레이서
     · age<0.08s 1.25×→1.0× 발사 팽창 펄스 · 무기별 색·크기·기울기 차별화 · 매 프레임 THREE 객체 생성 0 · 드로우콜 추가 0 */
  if (R.v171Proj && R.v171Proj.ready) {
    const _P = R.v171Proj.pools; const _thin2 = R._bulVisThin || 1;
    for (const _k in _P) _P[_k].n = 0;
    for (let i = 0; i < R.bullets.length; i++) {
      const b = R.bullets[i]; if (!b || !b.alive) continue;
      if (_thin2 === 2 && (i & 1)) continue;
      const fam = (b.lwzT || R.lwzGunTier) ? 'arrow' : rushV171ProjFamily(b.wid || R.weapon, b.kind);
      const pool = _P[fam]; if (!pool || pool.n >= RUSH_V171_PROJ_CAP) continue;
      const stl = RUSH_V171_PROJ_STYLE[fam]; const sk = b.sk || 1; const n = pool.n;
      const kind = b.kind || '', wid = b.wid || '';
      const lwzT = (b.lwzT || R.lwzGunTier || 0) | 0;
      const _jit = (((i * 53 + 11) % 97) / 96) - 0.5;
      const _by = b.y != null ? b.y : 1.02;
      const _ageP = (b.age != null && b.age < 0.08) ? (1.0 + 0.25 * (1.0 - b.age / 0.08)) : 1.0;   /* 발사 직후 0.08s 1.25× 팽창 펄스 */
      let cHex = stl.col != null ? stl.col : 0xffffff;
      if (fam === 'slash') {
        const tw = (kind === 'twin' || wid === 'twin');
        if (tw && pool.n + 1 < RUSH_V171_PROJ_CAP) {
          /* Lv.2 쌍검 = 좌/우 교차 X자 시안+골드 듀얼 호 (서로 반대로 기울여 X자 · 좌우 미러 Y축 π) */
          const tq = (1.77 + 0.14 * Math.min(1.7, sk)) * _ageP; /* v179: 1.22 → 1.77 (+45%) 굵고 시원한 X자 초승달 */
          p4.set(b.x - 0.23, _by + 0.06, b.z);
          s4.set(tq, tq, 1.02); e4.set(0, 0, _jit * 0.20 + 0.52); q4.setFromEuler(e4); m4.compose(p4, q4, s4);
          pool.mesh.setMatrixAt(n, m4); col4.setHex(stl.colTwinL != null ? stl.colTwinL : 0x63e2ff); pool.mesh.setColorAt(n, col4);
          p4.set(b.x + 0.23, _by - 0.05, b.z + 0.26);
          s4.set(tq, tq, 1.02); e4.set(0, Math.PI, _jit * 0.20 - 0.52); q4.setFromEuler(e4); m4.compose(p4, q4, s4);
          pool.mesh.setMatrixAt(n + 1, m4); col4.setHex(stl.colTwinR != null ? stl.colTwinR : 0xffd27a); pool.mesh.setColorAt(n + 1, col4);
          pool.n = n + 2;
          continue;
        }
        /* 단검=날렵한 청백 단일 호 · 화염=앰버-오렌지 파동 · 성검=넓고 묵직한 황금 검파 · 도끼=시안 회전 · 검=스틸 블루 */
        const isDag = (kind === 'dagger' || wid === 'dagger');
        const isFlame = (kind === 'flamecrescent' || wid === 'flame');
        const isHoly = (kind === 'holy' || kind === 'crescent' || kind === 'sword' || wid === 'holy' || wid === 'sword' || wid === 'crescent');
        const isAxe = (kind === 'axe' || wid === 'axe');
        let gs, syK = 1.0, gz = 1.0, roll;
        if (isDag) { cHex = stl.colDagger != null ? stl.colDagger : 0x38bdf8; gs = 2.38 + 0.20 * Math.min(1.7, sk); syK = 0.92; gz = 0.86; roll = _jit * 0.10 - 0.05 + (b.age != null ? b.age * 9.0 : 0); } /* v179: 1.70 → 2.38 (+40%) · 은백 잔상과 맞물려 회전하는 굵은 시안 초승달 */
        else if (isFlame) { cHex = stl.colFlame != null ? stl.colFlame : 0xff7a2a; gs = 2.60 + 0.30 * Math.min(1.7, sk); gz = 1.40; roll = _jit * 0.26 - 0.06; } /* v179: 1.86 → 2.60 (+40%) */
        else if (isHoly) { cHex = stl.colHoly != null ? stl.colHoly : 0xffd45a; gs = 2.77 + 0.30 * Math.min(1.7, sk); syK = 1.06; gz = 1.55; roll = _jit * 0.14 + 0.04; } /* v179: 1.98 → 2.77 (+40%) · 가로로 넓게 뻗는 황금 검기 */
        else if (isAxe) { cHex = 0x62e2ff; gs = 2.10 + 0.22 * Math.min(1.7, sk); gz = 1.35; roll = _jit * 0.30 + (b.age != null ? b.age * 14.0 : 0); } /* v179: 1.50 → 2.10 (+40%) */
        else { gs = 2.03 + 0.22 * Math.min(1.7, sk); roll = _jit * 0.20 + 0.10; } /* v179: 1.45 → 2.03 (+40%) */
        gs *= _ageP;
        if (isFlame) { const wv = Math.sin(t * 20 + i * 1.3); roll += wv * 0.10; gz += 0.10 * wv; gs *= 1 + 0.045 * wv; }   /* 화염 파동 */
        p4.set(b.x, _by, b.z); s4.set(gs, gs * syK, gz); e4.set(0, 0, roll); q4.setFromEuler(e4);
        m4.compose(p4, q4, s4);
        pool.mesh.setMatrixAt(n, m4); col4.setHex(cHex); pool.mesh.setColorAt(n, col4); pool.n = n + 1;
        /* 칼날 잔상(꼬리) — 같은 풀에 살짝 뒤·작게 1장 더(드로우콜 추가 0 · 풀 상한 초과 0)
           v179: 단검 잔상은 은백(RUSH_V179_COL_DAGGER_HI)으로 밝게 — '시안 본체 + 은백 날' 2색 대비 */
        if (pool.n < RUSH_V171_PROJ_CAP) {
          p4.set(b.x, _by, b.z + 0.30);
          s4.set(gs * 0.80, gs * syK * 0.80, gz * 0.80); e4.set(0, 0, roll * 0.9); q4.setFromEuler(e4); m4.compose(p4, q4, s4);
          pool.mesh.setMatrixAt(pool.n, m4); col4.setHex(isDag ? 0xe8f4ff : cHex); col4.multiplyScalar(isDag ? 0.88 : 0.55); pool.mesh.setColorAt(pool.n, col4); pool.n++;
        }
        continue;
      } else if (fam === 'arrow') {
        /* 활/빙결 창 — 빠르고 길쭉한 에메랄드-시안 화살 광선(연사 계열은 화이트-골드) */
        if (lwzT) {
          /* v180: DAMAGE 레벨 연동 무기 3단 — 기본총(흰색/은빛) · 어설트 라이플(진한 주황) · SMG(붉은/시안 교대 연사 화살). 기존 arrow InstancedMesh 풀 재사용 */
          _lwz: {
            const _g = (lwzT >= 3 ? 1.32 : (lwzT === 2 ? 1.24 : 1.06)) + 0.16 * Math.min(1.7, sk);
            const _lenK = lwzT >= 3 ? 2.10 : (lwzT === 2 ? 1.82 : 1.48);
            cHex = lwzT >= 3 ? ((i & 1) ? 0x2ef2ff : 0xff3344) : (lwzT === 2 ? ((i & 1) ? 0xffb347 : 0xff7a1a) : ((i & 1) ? 0xc9d5e6 : 0xf7fbff));
            s4.set(_g * _ageP * (lwzT === 1 ? 0.86 : 1.0), _g * _ageP * (lwzT === 1 ? 0.86 : 1.0), (_lenK + 0.46 * (sk - 1)) * _ageP);
            e4.set(0, 0, _jit * 0.08); p4.set(b.x, _by, b.z);
            /* v182 병렬 1 (#44711·#44713): v179 대형화 + 흰색(lwzT 1)이라 일렬 흰 원뿔 벽으로 보이던 것 —
               기본총·낡은 단검 = 청백/시안·골드 발광 트레이서, Lv.3 화염 대검(wid/kind flame) = 주황·골드 화염 톤 +
               좌우·앞뒤 엇박자(스태거)로 같은 줄에 나란히 서지 않게 한다 (기하 밑면 반지름도 0.19→0.076 = −60%) */
            if (lwzT === 1) {
              const _isFlame = (kind === 'flamecrescent' || kind === 'flame' || wid === 'flame');
              if (_isFlame) {
                cHex = (i & 1) ? 0xffd27a : 0xff7a2a;
                e4.set(0, 0, _jit * 0.30 + ((i & 1) ? 0.14 : -0.14));
                p4.set(b.x + _jit * 0.46, _by + ((i & 1) ? 0.07 : -0.02), b.z + ((i % 3) * 0.18));
              } else {
                cHex = (i & 1) ? 0xffe2a0 : 0x9fe6ff;
                e4.set(0, 0, _jit * 0.14 + ((i & 1) ? 0.05 : -0.05));
                p4.set(b.x + _jit * 0.22, _by, b.z + ((i & 1) ? 0.10 : 0));
              }
            }
          }
        } else {
        const gp = (1.35 + 0.21 * Math.min(1.7, sk)) * _ageP; /* v179: +30% 굵고 긴 화살 광선 */
        s4.set(gp, gp, (1.40 + 0.40 * (sk - 1)) * _ageP); e4.set(0, 0, _jit * 0.12);
        if (kind === 'needle' || wid === 'rapid') cHex = 0xffe2a0;
        p4.set(b.x, _by, b.z);
        }
      } else if (fam === 'orb') {
        const isLaser = (kind === 'laserbeam' || kind === 'beam' || kind === 'laser' || wid === 'laserbeam' || wid === 'laser');
        const isThunder = (kind === 'thunder' || kind === 'bolt' || kind === 'lightning' || wid === 'thunder');
        if (isLaser) {
          /* 레이저 — 가늘고 선명한 흰 코어 + 시안 림 광선(오브를 Z로 길게 뽑아 3중 볼륨 광선 느낌) */
          const gp = (1.06 + 0.10 * Math.min(1.7, sk)) * _ageP;
          cHex = 0x38bdf8; s4.set(gp * 0.74, gp * 0.74, gp * 4.0); e4.set(0, 0, 0); /* v179: 두툼하고 선명한 시안-화이트 빔(두께 +42% · 길이 +21%) */
        } else if (isThunder) {
          const gp = (0.98 + 0.34 * (sk - 1) + 0.08 * Math.sin(t * 26 + i * 1.7)) * _ageP;
          cHex = 0xffe84a; s4.set(gp * 1.30, gp * 1.30, gp * 1.95); e4.set(0, 0, t * 12 + i);
        } else {
          const gp = (0.96 + 0.42 * (sk - 1) + 0.06 * Math.sin(t * 22 + i * 1.7)) * _ageP;
          s4.set(gp * 1.35, gp * 1.35, gp * 1.55); e4.set(0, 0, 0);
        }
        p4.set(b.x, _by, b.z);
      } else {
        /* bullet = 산탄/연사/오버드라이브 — 부채꼴 화이트-골드 에너지 트레이서 */
        const isShot = (kind === 'pellet' || kind === 'shotgun' || wid === 'shotgun');
        const gp = (1.02 + 0.12 * Math.min(1.7, sk)) * _ageP;
        if (isShot) { cHex = 0xffe9a8; s4.set(gp * 1.20, gp * 1.20, 2.45 * _ageP); e4.set(0, 0, _jit * 0.30); } /* v179: +40% 굵고 반짝이는 황금 탄환 부채꼴 */
        else { s4.set(gp * 1.40, gp * 1.40, (1.47 + 0.87 * sk) * _ageP); e4.set(0, 0, _jit * 0.06); }
        p4.set(b.x, _by, b.z);
      }
      q4.setFromEuler(e4);
      m4.compose(p4, q4, s4);
      pool.mesh.setMatrixAt(n, m4);
      col4.setHex((R.odT > 0 && b.col != null && !lwzT) ? b.col : cHex);
      pool.mesh.setColorAt(n, col4);
      pool.n = n + 1;
    }
    for (const _k in _P) {
      const pl = _P[_k]; const pm = pl.mesh;
      if (pm._v171n !== pl.n) { pm.count = pl.n; pm.visible = pl.n > 0; pm._v171n = pl.n; }
      if (pl.n > 0) { pm.instanceMatrix.needsUpdate = true; if (pm.instanceColor) pm.instanceColor.needsUpdate = true; }
    }
    if (R.v171Proj.arcMat && R.v171Proj.arcMat.uniforms && R.v171Proj.arcMat.uniforms.uTime) R.v171Proj.arcMat.uniforms.uTime.value = t;
  }
  /* v120(#59502): 피격 스파크 갱신 — 흰 십자 섬광은 부풀었다 사라지고, 무기색 파편은 튀어 중력으로 떨어진다 · 고정 풀 R.hitCap(48) */
  if (R.hitMesh) {
    const parts = R.hitParts || (R.hitParts = []);
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t >= p.life) parts.splice(i, 1); }
    const n = Math.min(parts.length, R.hitCap);
    for (let i = 0; i < n; i++) {
      const p = parts[i]; const u = clamp(p.t / p.life, 0, 1);
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= (p.grav || 0) * dt; p.rot += p.vr * dt;
      const sc = p.kind === 0 ? p.s1 * Math.sin(Math.PI * Math.pow(u, 0.55)) : p.s0 * (1 - u);
      e4.set(-0.343, 0, p.rot); q4.setFromEuler(e4); p4.set(p.x, p.y, p.z); s4.set(sc, sc, 1); m4.compose(p4, q4, s4);
      R.hitMesh.setMatrixAt(i, m4); col4.setHex(p.col != null ? p.col : 0xffffff); R.hitMesh.setColorAt(i, col4);
    }
    if (R._hitN !== n) { R.hitMesh.count = n; R.hitMesh.visible = n > 0; R._hitN = n; }
    if (n > 0) { R.hitMesh.instanceMatrix.needsUpdate = true; if (R.hitMesh.instanceColor) R.hitMesh.instanceColor.needsUpdate = true; }
  }
  // v9.4: 깃발 흔날림 · 게이트 별 폭발
  /* v181 병렬2: 개별 Group 회전 → InstancedMesh 인스턴스 행렬 갱신(깃발 천 + 문장 동일 행렬 · 스크래치 재사용 · THREE 객체 생성 0) */
  /* v182: perfTier 1/2 → 장식 갱신 1/2·1/4 프레임으로 스롤틀(비필수 흔들림) */
  if (R.v181FlagCloth && R.v181FlagItems && _decoTick182) {
    const _s = rush181Scr(); const _fi = R.v181FlagItems; const _cn = R.v181FlagCloth, _em = R.v181FlagEmblem;
    for (let i = 0; i < _fi.length; i++) { const f = _fi[i]; if (!f._on) continue; const _k = f._k; _s.e.set(0, f.base + Math.sin(t * 3.4 + f.ph) * 0.26, Math.sin(t * 2.2 + f.ph) * 0.07); _s.q.setFromEuler(_s.e); _s.p.set(f.x, f.y, f.z); _s.s.set(1, 1, 1); _s.m4.compose(_s.p, _s.q, _s.s); _cn.setMatrixAt(_k, _s.m4); if (_em) _em.setMatrixAt(_k, _s.m4); }
    if (_cn.count > 0) { _cn.instanceMatrix.needsUpdate = true; if (_em) _em.instanceMatrix.needsUpdate = true; }
  }
  /* v83: 가랜드 은은한 흔들림 — v181: InstancedMesh 인스턴스 행렬 갱신 */
  if (R.v181Garland && R.v181GarlandItems && _decoTick182) {
    const _s = rush181Scr(); const _gi = R.v181GarlandItems; const _im = R.v181Garland;
    for (let i = 0; i < _gi.length; i++) { const g = _gi[i]; if (!g._on) continue; _s.e.set(0, 0, Math.sin(t * 1.3 + g.z * 0.12) * 0.012); _s.q.setFromEuler(_s.e); _s.p.set(0, Math.sin(t * 1.7 + g.z * 0.2) * 0.05, g.z); _s.s.set(1, 1, 1); _s.m4.compose(_s.p, _s.q, _s.s); _im.setMatrixAt(g._k, _s.m4); }
    if (_im.count > 0) _im.instanceMatrix.needsUpdate = true;
  }
  if (R.starPool) for (const s of R.starPool) { if (s.t > 0) { s.t -= dt; const u = Math.max(0, s.t / 0.46); if (!s.sp.visible) s.sp.visible = true; s.sp.scale.setScalar(1 + (1 - u) * 6.5); s.sp.material.opacity = u; s.sp.rotation.z += dt * 3; if (s.t <= 0) { s.sp.material.opacity = 0; s.sp.visible = false; } } else if (s.sp.material.opacity !== 0 || s.sp.visible) { s.sp.material.opacity = 0; s.sp.scale.setScalar(0.01); s.sp.visible = false; } }
  /* v96(#55392): 다리 좌우 가장자리 속도선 — 기본 속도에서도 희미하게 흐르고 OVERDRIVE·고콤보 시 밀도/속도/길이 ↑ */
  if (R.speedLineMesh && R.speedLines && R.scrollSpeed) {
    /* v179: 개별 Mesh 20개 → 단일 InstancedMesh(1 드로우콜). 밝기(구 opacity)는 instanceColor × 밝기(Additive 동일) */
    const spdK = clamp((R.speedMul - 0.9) / 0.95, 0, 1);
    const odOn = R.odT > 0 ? 1 : 0, hiCombo = clamp(((R.combo || 0) - 8) / 10, 0, 1);
    const inten = clamp(0.46 + 0.34 * spdK + 0.26 * odOn + 0.2 * hiCombo, 0, 0.94); /* v98(#55516): 기본 속도선 강화 — 고정 카메라의 속도감 담당 */
    const boost = clamp(0.45 * odOn + 0.55 * hiCombo, 0, 1);
    const _sim = R.speedLineMesh; let _sn = 0;
    q4.identity();
    for (let li = 0; li < R.speedLines.length; li++) {
      const d = R.speedLines[li];
      d.z += R.scrollSpeed * (2.1 + (d.sp || 1)) * (1 + 0.55 * boost) * dt;
      if (d.z > 10.5) d.z = -62 - Math.random() * 26;
      const op = inten * (0.72 + 0.28 * Math.sin(t * 17 + li * 1.9));
      p4.set(d.x, d.y, d.z); s4.set(1, 1, (d.len || 2.4) * (0.7 + 0.7 * inten + 0.6 * boost)); m4.compose(p4, q4, s4);
      _sim.setMatrixAt(_sn, m4); col4.setHex(d.col != null ? d.col : 0xffffff).multiplyScalar(op); _sim.setColorAt(_sn, col4); _sn++;
    }
    if (boost > 0.05 && R.speedBoostLines) {
      for (let li = 0; li < R.speedBoostLines.length; li++) {
        const d = R.speedBoostLines[li];
        d.z += R.scrollSpeed * (2.6 + (d.sp || 1)) * (1 + 0.75 * boost) * dt;
        if (d.z > 10.5) d.z = -56 - Math.random() * 30;
        const op = Math.min(0.85, boost * 0.9 * (0.7 + 0.3 * Math.sin(t * 19 + li * 2.3)));
        p4.set(d.x, d.y, d.z); s4.set(1, 1, (d.len || 2.4) * (0.9 + 0.8 * boost)); m4.compose(p4, q4, s4);
        _sim.setMatrixAt(_sn, m4); col4.setHex(d.col != null ? d.col : 0xffffff).multiplyScalar(op); _sim.setColorAt(_sn, col4); _sn++;
      }
    }
    if (_sim.count !== _sn) _sim.count = _sn;
    if (_sim.visible !== (_sn > 0)) _sim.visible = _sn > 0;
    if (_sn > 0) { _sim.instanceMatrix.needsUpdate = true; if (_sim.instanceColor) _sim.instanceColor.needsUpdate = true; }
  }
  /* v56(기준표 §14-4): 저폴리 구름 완만한 표류 */
  /* v181 병렬2: 구름·지평선 구름 띠 — InstancedMesh 인스턴스 행렬 갱신(스크래치 재사용 · THREE 객체 생성 0) */
  if (R.v181Clouds && R.cloudGroups && _decoTick182) {
    const _s = rush181Scr(); const _gi = R.cloudGroups; const _im = R.v181Clouds;
    for (let i = 0; i < _gi.length; i++) { const cg = _gi[i]; if (cg._on === false) continue; cg.x += (cg.drift || 0) * dt; if (cg.x > 70) cg.x = -70; else if (cg.x < -70) cg.x = 70; cg.y = (cg.by || cg.y) + Math.sin(t * 0.32 + (cg.ph || 0)) * 0.55; cg.ry = (cg.ry || 0) + dt * 0.018; _s.e.set(0, cg.ry, 0); _s.q.setFromEuler(_s.e); _s.p.set(cg.x, cg.y, cg.z); _s.s.set(cg.sx, cg.sy, cg.sz); _s.m4.compose(_s.p, _s.q, _s.s); _im.setMatrixAt(cg._k, _s.m4); }
    if (_im.count > 0) _im.instanceMatrix.needsUpdate = true;
  }
  if (R.v181SoftClouds && R.softClouds && _decoTick182) {
    const _s = rush181Scr(); const _gi = R.softClouds; const _im = R.v181SoftClouds;
    for (let i = 0; i < _gi.length; i++) { const sp = _gi[i]; sp.x += (sp.drift || 0) * dt; if (sp.x > 82) sp.x = -82; sp.y += Math.sin(t * 0.4 + (sp.ph || 0)) * 0.004; _s.q.identity(); _s.p.set(sp.x, sp.y, sp.z); _s.s.set(sp.sx, sp.sy, sp.sz); _s.m4.compose(_s.p, _s.q, _s.s); _im.setMatrixAt(i, _s.m4); }
    _im.instanceMatrix.needsUpdate = true;
  }
}

/* v104(#56440·#56473): 공룡 졸개 LOD 모델 — SkeletonUtils 클론 + MeshLambertMaterial(경량) + 그림자 OFF */
function rushDinoLite(gltf, rawH, targetH, tintHex, tintK){
  const model = new window.THREE.SkeletonUtils.clone(gltf.scene);
  const s = targetH / Math.max(0.01, rawH || 1.6);
  model.scale.setScalar(s); model.position.y = 0.03 * s;
  const mats = [];
  model.traverse(o => {
    if (!(o.isMesh || o.isSkinnedMesh)) return;
    o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false;
    if (o.material) {
      const srcM = o.material;
      const mm = new window.THREE.MeshLambertMaterial({ color: srcM && srcM.color ? srcM.color.getHex() : 0xffffff });
      if (srcM && srcM.map) mm.map = srcM.map;
      mm.userData = mm.userData || {};
      if (tintHex != null && mm.color) mm.color.lerp(new window.THREE.Color(tintHex), tintK != null ? tintK : 0.16);
      mm.userData.baseColor = mm.color.getHex();
      mm.userData.baseEmissive = 0; mm.userData.baseEmissiveI = 0;
      o.material = mm; mats.push(mm);
    }
  });
  return { model: model, mats: mats, s: s };
}
function rushBuildEnemyPool(sc){
  const R = AR.rush;
  /* v104: 56 → 80 · v173(#71511): 80 → 56 — 동시 적 56마리 상한(보스 호위 48) · v182: 모바일 36/30 (SkinnedMesh CPU 뼈대 업데이트 절감) */
  R.enemyCap = rush185EnemyCap();      /* v185: 높음 44 · 자동 36 · 비모바일 56 */
  R.escortCap = rush185EscortCap();    /* v185: 높음 36 · 자동 30 · 비모바일 48 */
  R.epool = [];
  /* v121: 팡팡 러시! 적 전면 교체 — Quaternius Ultimate Monsters (CC0 1.0) lite Lambert 풀 (그림자 OFF · 달리는 자세 1프레임 고정)
     졸개 blob 1.4m · 정찰 blob 1.25m · 원거리 flying 1.5m · 중형 big 2.75m (기존 랩터 떼 +35~45% 확대 비율 유지) */
  const monDefs = [
    ['grunt',  'blob/cactoro',          36, 1.4,  null,     0],
    ['scout',  'blob/alien',            26, 1.25, 0x8fe6ff, 0.16], /* v146(#65537): 검정 둥근 blob/ninja 영구 제외 → 미니 에일리언 */
    ['caster', 'flying/squidle',        10, 1.5,  null,     0],
    ['brute',  'big/dino',              12, 2.75, null,     0],
    ['brute',  'big/tribal',            10, 2.75, null,     0]
  ];
  try {
    let made = 0;
    for (const [role, src, n, h, tint, tintK] of monDefs) {
      const meta = W.monMeta ? W.monMeta(src) : null;
      for (let i = 0; i < n; i++) {
        const mc = W.monClone ? W.monClone(src, { h: h, lambert: true, shadow: false, tint: tint, tintK: tintK }) : null;
        if (!mc) break;
        const group = new THREE.Group(); group.add(mc.model); group.visible = false; sc.add(group);
        R.epool.push({ role: role, src: src, ko: (meta && meta.ko) || src, dino: true, lite: true, group: group, model: mc.model, mixer: mc.mixer, mats: mc.mats, glow: null,
          acts: { run: mc.acts.run || mc.acts.walk || mc.acts.idle, walk: mc.acts.walk || mc.acts.idle, atk: mc.acts.atk, cast: mc.acts.cast || mc.acts.atk, die: mc.acts.die },
          active: false, dying: false, dieT: 0, flashT: 0, cur: null, enemyRef: null });
        made++;
      }
    }
    if (made > 0) return;
  } catch (e) { R.epool = []; }
}
function rushEpTake(role){
  const R = AR.rush; let cands = R.epool.filter(q => q.role === role);
  if (!cands.length) cands = R.epool.filter(q => q.role === 'grunt');
  if (!cands.length) return null;
  /* v104: 같은 role 안에 트리케·스테고가 섞여 있어도 골고루 순환 — 자유 풀에서 무작위 선택 */
  const free = cands.filter(q => !q.active && !q.dying);
  let p = free.length ? free[(Math.random() * free.length) | 0] : null;
  if (!p) { const act = cands.filter(q => q.active && !q.dying); if (!act.length) return null; act.sort((a, b) => (b.enemyRef ? b.enemyRef.z : 0) - (a.enemyRef ? a.enemyRef.z : 0)); p = act[0]; if (p.enemyRef) p.enemyRef.alive = false; }
  p.dying = false; p.dieT = 0; p.flashT = 0; p.active = true; p.group.visible = true; p.group.scale.setScalar(1);
  if (p.mats) for (const mm of p.mats) { if (mm && mm.emissive) { mm.emissive.setHex(mm.userData.baseEmissive || 0); mm.emissiveIntensity = mm.userData.baseEmissiveI != null ? mm.userData.baseEmissiveI : 0; } }
  try { p.mixer.stopAllAction(); } catch (e) {}
  svPlay(p, 'run', p.role === 'brute' ? 0.95 : 1.15, true);
  if (p.lite && p.mixer) { try { p.mixer.update(0.045 + Math.random() * 0.09); } catch (e) {} } /* v104(#56473): 졸개는 달리는 자세 1프레임으로 고정(본 애니메이션 생략) */
  return p;
}
/* v104(#56453): 무리 대형 스폰 — 한 줄 5마리 × 2줄로 퍼지며 앞뒤로도 완충된 랩터 떼 */
function rushSpawnSwarm(role, n, opt){
  const R = AR.rush; n = Math.max(1, Math.floor(n || 1)); opt = opt || {};
  const elems = []; let made = 0;
  const cols = Math.min(5, n); const center = rnd(-3.0, 3.0); const gapX = rnd(1.35, 1.65); const z0 = (opt.z != null ? opt.z : -30);
  for (let k = 0; k < n; k++) {
    const row = Math.floor(k / cols); const rowStart = row * cols; const count = Math.min(cols, n - rowStart); const col = k - rowStart;
    const x = clamp(center + (col - (count - 1) / 2) * gapX + rnd(-0.22, 0.22), -4.45, 4.45);
    const z = z0 - row * rnd(2.1, 2.8) - col * rnd(0.35, 0.55) - rnd(0, 0.45);
    const e = rushSpawnEnemy(role, z, x, opt); if (e) made++;
  }
  return made;
}
function rushSpawnEnemy(role, z, x, opt){
  const R = AR.rush; if (!R || !R.cfg) return null; opt = opt || {};
  if (R.enemies.filter(q => q.alive).length >= R.enemyCap - 1) return null;
  const ep = rushEpTake(role); if (!ep) return null;
  const cfg = R.cfg; const prog = R.progress || 0;
  const e = R.enemies.find(q => !q.alive) || (R.enemies.length < R.enemyCap ? (R.enemies.push({ alive: true }) && R.enemies[R.enemies.length - 1]) : null);
  if (!e) { ep.active = false; ep.group.visible = false; return null; }
  /* v185 병렬 2 — 적 HP = '지금 탄 1발 피해 × 목표 명중 수'(역할·진행도·스테이지·줄기 보정).
     기존 v160~v173 공식(이론 DPS × 역할배율 × 진행 × 스테이지 ×1.4/×1.16/×1.5)은 실제 명중률을 무시해
     S.2+ 에서 일반 좀비가 3~20초에나 죽는 원인이었다 → 몇 발에 팡 터지는 체력으로 교정. */
  const isB = role === 'brute';
  e.alive = true; e.x = x != null ? x : rnd(-4.2, 4.2); e.z = z; e.role = role; e.ep = ep; e.ph = rnd(0, 6); e.hitT = 0; e.kb = 0; e.chargeT = 0; e.charged = false; e.elite = false;
  /* v100(#55629·#55693): 거대 보스 생존 중에는 보스 몸통 뒤에 가려지는 중앙 대신 좌우 플랭크(|x-B.x| ≥ 2.45m)로 분산 */
  if (R.boss && R.boss.alive && Math.abs(e.x - R.boss.x) < 2.45) {
    const _sd = (e.x < R.boss.x) ? -1 : 1;
    e.x = clamp(R.boss.x + _sd * rnd(2.45, 3.4), -4.35, 4.35);
    if (Math.abs(e.x - R.boss.x) < 2.3) e.x = clamp(R.boss.x - _sd * rnd(2.45, 3.4), -4.35, 4.35);
  }
  e.shotCd = 99; e.role = role; e.burnT = 0; e.burnDmg = 0; e.burnTick = 0.5; e.waveId = 0; e.waveRow = -1;
  if (isB) {
    e.maxHp = rushV185EnemyHp(R, role, false);
    e.spd = rnd(1.3, 1.7) + R.stage * 0.01; e.steal = 2.5; /* v117: 2.5×9% ≈ 22.5% */
    if (opt.elite || Math.random() < Math.min(0.3, 0.1 + R.stage * 0.01)) { e.elite = true; e.maxHp = rushV185EnemyHp(R, role, true); e.steal = 3.5; } /* v117: 정예 ≈ 31.5% */
  } else if (role === 'scout') {
    e.maxHp = rushV185EnemyHp(R, role, false);
    e.spd = rnd(3.35, 4.15) + R.stage * 0.03; e.steal = 1;
  } else if (role === 'caster') {
    e.maxHp = rushV185EnemyHp(R, role, false);
    e.spd = rnd(1.05, 1.35); e.steal = 2; e.shotCd = R.stage <= 1 ? rnd(2.0, 3.2) : R.stage === 2 ? rnd(1.5, 2.6) : rnd(1.05, 2.1); /* v79(#54052·43451): S.1 초반 첫 발사 완화 */
  } else {
    e.maxHp = rushV185EnemyHp(R, role, false);
    e.spd = rnd(2.05, 2.85) + R.stage * 0.02; e.steal = 1;
  }
  /* v170(44523): S.2+ 이동 속도 동반 상승 — 체력은 v185 명중 수 모델이 스테이지·진행도를 이미 반영한다 */
  const _ten = rushStageTension(R.stage);
  if (_ten > 1) { e.spd *= 1 + Math.min(0.32, (R.stage - 1) * 0.07); }
  /* v173(#71518): S.2+ 이동·접근 속도 ×1.25 — 분대 코앞까지 다가와 긴장감 유지 (HP ×1.5 는 v185 명중 수 모델이 대신한다) */
  if (rushV173Stage(R.stage)) { e.spd *= RUSH_V173_STAGE_ENEMY_SPD_K; }
  e.hp = e.maxHp;
  ep.enemyRef = e; ep.group.position.set(e.x, 0, e.z); ep.group.scale.setScalar(e.elite ? (isB ? 1.34 : 1.2) : 1);
  if (ep.mats) for (const mm of ep.mats) { if (mm && mm.emissive) { if (e.elite) { mm.emissive.setHex(0xffa000); mm.emissiveIntensity = 0.8; } else { mm.emissive.setHex(mm.userData.baseEmissive || 0); mm.emissiveIntensity = mm.userData.baseEmissiveI != null ? mm.userData.baseEmissiveI : 0; } } }
  return e;
}
const RUSH_BULLET_COLS = [0xffe45e, 0x63d8ff, 0xff7ab0, 0x8cff9a, 0xffa64d];
function rushHitEnemy(e, b){
  const R = AR.rush; if (!e.alive) return;
  const dmg = b.dmg || 1;
  e.hp -= dmg; e.hitT = 0.12;
  const isB = e.role === 'brute';
  /* v84: 무기별 타격감 — 빙결(둔화)·번개 사슬(연쇄 감전) */
  if (b.freeze) { e.slowT = Math.max(e.slowT || 0, b.freeze); if (R.fx) R.fx.burst(e.x, 1.0, e.z, { color: 0x9ff0ff, count: 4, speed: 1.6, up: 1.2, size: 0.2, life: 0.3, tex: 'star_01' }); }
  if (b.burn) { e.burnT = Math.max(e.burnT || 0, b.burn); e.burnDmg = b.burnDmg || Math.max(0.3, (b.dmg || 1) * (b.burnDps || 0.3)); e.burnTick = Math.min(e.burnTick == null ? 0.5 : e.burnTick, 0.25); }
  if (b.chain && !b._chained) { b._chained = true; let cn = 0; for (const o of R.enemies) { if (o === e || !o.alive || cn >= b.chain) continue; if (Math.hypot(o.x - e.x, o.z - e.z) <= (b.chainR || 3.6)) { cn++; o.hp -= dmg * 0.65; o.hitT = 0.12; if (R.fx) { R.fx.burst(o.x, 1.0, o.z, { color: b.col || 0xffe84a, count: 5, speed: 2.6, up: 1.8, size: 0.24, life: 0.24, tex: 'star_01' }); rush144Shock(R, o.x, o.z, { color: 0xffe84a, r0: 0.1, r1: 0.9, life: 0.16, opacity: 0.85 }); } if (o.hp <= 0) rushKillEnemy(o, 0, b.col); } } }
  e.kb = Math.max(-4.4, (e.kb || 0) - (isB ? 0.55 : 1.8) * RUSH_V177_KB_K * (b.kbK || 1));
  if (e.ep) { e.ep.flashT = RUSH_V185_FLASH_T; for (const mm of e.ep.mats) if (mm.emissive) { mm.emissive.setHex(RUSH_V185_FLASH_COL); mm.emissiveIntensity = RUSH_V185_FLASH_I; } if (e.ep.cur !== e.ep.acts.atk) svPlay(e.ep, 'atk', 1.7, true); } /* v185(#73335): 맞을 때마다 순백 플래시 — 스쿼시는 updateRushInstances 가 hitT 로 즉시 반응 */
  /* v96(#55380·43578): 착탄 스파크 — 소형 흰 코어 1~2 + 무기색 파편 3~4개(깔끔한 소형), 레이저·성검·화염·쌍도끼는 링까지 · v120(#59502): 인스턴스 스파크(흰 십자 섬광 + 무기색 파편) 추가 */
  const _bcol = (b && b.col != null) ? b.col : 0xfff0d8;
  const _bhi = (b && b.hi != null) ? b.hi : 0xffffff;
  rushAddHitSpark(e.x + rnd(-0.12, 0.12), 0.95, e.z + 0.05, _bcol, _bhi);
  if (R.fx) {
    const bcol = _bcol;
    /* v170(44476): 착탄마다 2중 별 폭발 → 작은 소프트 먼지 1퍼프 (프레임 예산 공용) */
    R.fx.burst(e.x, 0.96, e.z, { color: bcol, count: 3, speed: 1.7, up: 1.2, size: 0.14, life: 0.18, tex: 'spark_01' });
    if (b && (b.kind === 'beam' || b.kind === 'crescent' || b.kind === 'rocket' || b.kind === 'axe' || b.kind === 'bolt' || b.kind === 'flamecrescent')) rush144Shock(R, e.x, e.z, { color: bcol, r0: 0.15, r1: b.kind === 'rocket' ? 1.3 : 1.0, life: 0.16, opacity: 0.75 });
  }
  /* v144 — 착탄 3D 사면체 파편 (번개 포격은 추가 낙뢰 불꽃) */
  try { const VV = D.V144VFX; if (VV && VV.createSparkBurst && R.scene) { VV.createSparkBurst({ x: e.x, y: 0.95, z: e.z, scene: R.scene }, _bcol, b && b.kind === 'thunder' ? 3 : 1); if (b && b.kind === 'thunder' && VV.strike) VV.strike(R.scene, { x: e.x, y: 4.2, z: e.z }, { x: e.x, y: 0.85, z: e.z }, { color: 0xffe84a, width: 0.2, amp: 0.32, life: 0.18, seed: ((R.kills || 0) * 29 + 11) }); } } catch (er) {}
  try { Sfx().hit && Sfx().hit(false); } catch (er) {}
  if ((R._popT || 0) <= 0) { R._popT = 0.07; try { if (D.UI && D.UI.floatTextWorld && R.cam) D.UI.floatTextWorld('-' + Math.round(dmg), e.x + rnd(-0.2, 0.2), isB ? 3.1 : 1.85, e.z, b.col ? '#' + ('000000' + b.col.toString(16)).slice(-6) : '#fff3c4', R.cam, { dur: 0.42 }); } catch (er) {} }
  if (e.hp <= 0) rushKillEnemy(e, 0, b.col);
}
/* v185 — 처치 폭발용 스크래치(킬마다 객체 할당 0) */
const _V185_BURST = { color: 0, count: 0, speed: 2.4, up: 2.0, size: 0.26, life: 0.42, tex: 'smoke_03' };
const _V185_SHOCK = { color: 0, r0: 0.2, r1: 1.55, life: 0.26, opacity: 0.9 };
const _V185_POS = { x: 0, y: 0.85, z: 0, scene: null };
/* v185: 처치 황금 코인 입자 — 보스 격파 코인 분수 풀(R.coinPool 40개) 재사용, 상한(모바일 6·데스크톱 12) 넘으면 생략 */
function rushV185KillCoin(R, x, z, n){
  const pool = R && R.coinPool; if (!pool || !(n > 0)) return 0;
  const cap = rush182Mobile() ? RUSH_V185_COIN_MAX_MOBILE : RUSH_V185_COIN_MAX;
  let alive = 0; for (let i = 0; i < pool.length; i++) if (pool[i].alive) alive++;
  const pk = rush182ParticleK(); let want = Math.round(n * pk);
  if (want < 1 && pk > 0 && Math.random() < Math.min(1, pk * n)) want = 1;
  let made = 0;
  for (let i = 0; i < pool.length && made < want && alive < cap; i++) {
    const c = pool[i]; if (c.alive) continue;
    c.alive = true; c.t = 0; c.life = rnd(0.52, 0.8);
    c.x = x + rnd(-0.28, 0.28); c.y = rnd(0.55, 0.95); c.z = z + rnd(-0.18, 0.18);
    c.vx = rnd(-1.9, 1.9); c.vy = rnd(5.4, 8.4); c.vz = rnd(1.0, 3.0);
    c.spin = rnd(6, 12); c.ph = rnd(0, 6.28); c.sc = rnd(0.5, 0.8);
    c.m.visible = true; c.m.position.set(c.x, c.y, c.z);
    alive++; made++;
  }
  return made;
}
/* v185: 연쇄 처치 피드백 — 1.0초 안에 3 / 5 / 10 처치마다 피치 상승 팝 차임 + CPL.Feel 미세 진동 + CHAIN 팝 */
function rushV185Chain(R, x, z){
  if (!R) return 0;
  const c = (R.v185ChainT > 0) ? ((R.v185Chain | 0) + 1) : 1;
  R.v185Chain = c; R.v185ChainT = RUSH_V185_CHAIN_WIN;
  const TH = RUSH_V185_CHAIN_THR;
  const lv = c >= TH[2] ? 3 : c >= TH[1] ? 2 : c >= TH[0] ? 1 : 0;
  if (lv > (R.v185ChainLv | 0)) {
    R.v185ChainLv = lv;
    try { const S = Sfx(); if (S.m3Pop) S.m3Pop(lv === 1 ? 3 : lv === 2 ? 5 : 10, 0); else if (S.m3Combo) S.m3Combo(lv + 2); } catch (er) {}
    try { if (window.CPL && window.CPL.Feel && window.CPL.Feel.pulse) window.CPL.Feel.pulse('combo', { src: 'rush.chain', shake: 1.2, shakeMs: 60, flash: null }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([14, 12, 20]); } catch (er) {}
    try { rushPop(lv === 1 ? '3 CHAIN!' : lv === 2 ? '5 CHAIN!' : '10 CHAIN!', lv === 3 ? '미친 연쇄 처치!!' : '연속 처치!', 'combo', x, 1.9, z); } catch (er) {}
  }
  return lv;
}
function rushKillEnemy(e, pts, col){
  const R = AR.rush; if (!e.alive) return;
  e.alive = false; R.kills++; R.combo = (R.combo || 0) + 1; R.comboT = 2.4; R.bestCombo = Math.max(R.bestCombo || 0, R.combo);
  /* v96(#55392): 연속 처치 콤보 타격감 — 짧은 스케일 펀치(카메라 순간 줌인·푸시인) + 미세 쉐이크 */
  /* v98(#55516): 연속 처치 콤보 카메라 펀치(순간 줌인·푸시인) 제거 */
  const crit = !!e.elite; const isB = e.role === 'brute';
  /* v88: OVERDRIVE — 활성 중 처치 코인 2배 / 평소엔 게이지 적립 */
  if (R.odT > 0) R.odCoins = (R.odCoins || 0) + (isB ? 6 : e.role === 'caster' ? 4 : 2); else rushAddOd(R, crit ? 16 : isB ? 10 : 3); const add = pts || ((isB ? 35 : 10) + Math.min(20, R.combo)); R.score += add;
  if (add >= 30 || crit) arcadeFloat((crit ? 'CRITICAL! ' : '') + '+' + add + (R.combo >= 5 ? ' ×' + Math.min(3, 1 + Math.floor(R.combo / 8)) : ''), crit ? '#ffb24a' : '#ffe066', crit);
  if (crit) rushPop('CRIT!', '+' + add, 'crit', e.x, 1.9, e.z);
  /* v185: 사망 Scale Pop + 죽는 순간 하얗게 번쩍 + 선명한 파편·별빛 + 발밑 충격파 + 황금 코인 입자 */
  if (e.ep) { const pl = e.ep; pl.dying = true; pl.dieT = RUSH_V177_DIE_T; pl.flashT = RUSH_V185_FLASH_T; pl.deathBase = e.elite ? (isB ? 1.26 : 1.18) : 1; pl.deathElite = !!e.elite;
    for (const mm of pl.mats) if (mm.emissive) { mm.emissive.setHex(RUSH_V185_FLASH_COL); mm.emissiveIntensity = RUSH_V185_FLASH_I; }
    svPlay(pl, 'die', RUSH_V177_DIE_TS, true); }
  if (R.fx) {
    _V185_BURST.color = isB ? 0xffb27a : 0xf2ead8; _V185_BURST.count = isB ? 11 : 8;
    R.fx.burst(e.x, 0.85, e.z, _V185_BURST);
    _V185_SHOCK.color = crit ? 0xffb24a : (col || 0xffe9a8); _V185_SHOCK.r1 = isB ? 2.3 : 1.55; _V185_SHOCK.life = isB ? 0.32 : 0.26;
    const _sh = rush144Shock(R, e.x, e.z, _V185_SHOCK);
    if (!_sh) { _V185_BURST.color = 0xffe9a8; _V185_BURST.count = 4; R.fx.burst(e.x, 0.9, e.z, _V185_BURST); } /* 충격파 캡(6개)이 차 있으면 값싼 파편으로 대체 */
  }
  try { const VV = D.V144VFX; if (VV && VV.createSparkBurst && R.scene) { _V185_POS.x = e.x; _V185_POS.z = e.z; _V185_POS.scene = R.scene; VV.createSparkBurst(_V185_POS, crit ? 0xffb24a : (col || 0xffe9a8), isB ? RUSH_V185_STAR_BRUTE : RUSH_V185_STAR_N); } } catch (er) {}
  rushV185KillCoin(R, e.x, e.z, crit ? 2 : (isB ? 3 : 1));
  rushV185Chain(R, e.x, e.z);
  if (crit || isB) { try { Sfx().m3Combo && Sfx().m3Combo(3); } catch (er) {} }
  try { Sfx().thud && Sfx().thud(); } catch (er) {}
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(crit ? 16 : 8); } catch (er) {}
}
function rushSplash(b){
  const R = AR.rush; const rad = b.splash || 2.0;
  if (R.fx) { rush144Shock(R, b.x, b.z, { color: 0xff8a3c, r0: 0.3, r1: rad + 0.6, life: 0.28, opacity: 0.95 }); R.fx.burst(b.x, 1.0, b.z, { color: 0xff9a3c, count: 14, speed: 3.2, up: 2.0, size: 0.3, life: 0.36, tex: 'flame_02' }); }
  try { const VV = D.V144VFX; if (VV && VV.createSparkBurst && R.scene) VV.createSparkBurst({ x: b.x, y: 0.9, z: b.z, scene: R.scene }, 0xff9a3c, 12); } catch (er) {}
  for (const o of R.enemies) { if (!o.alive || o === b._firstHit) continue; if (Math.hypot(o.x - b.x, o.z - b.z) <= rad) { o.hp -= 1; o.hitT = 0.12; if (o.hp <= 0) rushKillEnemy(o, 0, 0xff9a3c); else if (o.ep) { o.ep.flashT = RUSH_V185_FLASH_T; for (const mm of o.ep.mats) if (mm.emissive) { mm.emissive.setHex(RUSH_V185_FLASH_COL); mm.emissiveIntensity = 1.0; } } } } /* v185(#73335): 범위 피해도 순백 플래시 */
  for (const h of R.hazards) { if (h.alive && h.kind === 'barrel' && Math.hypot(h.x - b.x, h.z - b.z) <= rad) explodeBarrel(h); }
  if (R.boss && R.boss.alive && Math.hypot(R.boss.x - b.x, R.boss.z - b.z) <= rad + 0.8) rushHitBoss({ dmg: 1, col: 0xff9a3c, x: b.x, z: b.z });
}
function rushHitBoss(b){
  const R = AR.rush; const B = R.boss; if (!B || !B.alive) return;
  const _prevQ = (B.lastQ != null) ? B.lastQ : 4;
  B.hp = Math.max(0, B.hp - (b.dmg || 1)); B.flashT = 0.1; /* v84: 구간별 HP 타격감 — 25% 칸을 넘을 때마다 히트스톱·섬광·충격파 */
  const _q = Math.ceil(B.hp / Math.max(1, B.maxHp) * 4);
  if (B.hp > 0 && _q < _prevQ) { B.lastQ = _q; R.hitstop = Math.max(R.hitstop || 0, 0.09); if (R.fx) { rush144Shock(R, B.x, B.z, { color: 0xfff3a8, r0: 0.5, r1: 5.5, life: 0.4, opacity: 0.95 }); R.fx.burst(B.x, 3.2, B.z, { color: 0xffe066, count: 24, speed: 4.6, up: 3.0, size: 0.42, life: 0.6, tex: 'star_01' }); } arcadeFloat('T-Rex 체력 ' + Math.round(B.hp / B.maxHp * 100) + '%!', '#ffb24a', true); try { Sfx().thud && Sfx().thud(); } catch (e) {} }
  if (R.fx) R.fx.burst(b.x != null ? b.x : B.x, 1.5, b.z != null ? b.z : B.z, { color: 0xffe9a8, count: 4, speed: 1.8, up: 1.8, size: 0.24, life: 0.3, tex: 'star_01' });
  try { const VV = D.V144VFX; if (VV && VV.createSparkBurst && R.scene) VV.createSparkBurst({ x: b.x != null ? b.x : B.x, y: 1.6, z: b.z != null ? b.z : B.z, scene: R.scene }, b.col != null ? b.col : 0xffd45e, 4); } catch (er) {}
  rushAddHitSpark((b.x != null ? b.x : B.x) + rnd(-0.45, 0.45), 2.4 + rnd(-0.3, 0.5), B.z + rnd(-0.4, 0.6), b.col != null ? b.col : 0xffd45e, 0xffffff); /* v120: 보스 피격도 섬광+파편 */
  if ((R._popT || 0) <= 0) { R._popT = 0.07; try { if (D.UI && D.UI.floatTextWorld && R.cam) D.UI.floatTextWorld('-' + Math.round(b.dmg || 1), B.x + rnd(-0.5, 0.5), 6.2, B.z, '#ffd45e', R.cam, { dur: 0.42 }); } catch (er) {} }
  try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('hit', { src: 'rush.bossHit', shake: 1.5, shakeMs: 70, flash: null }); } catch (er) {}
  if (B.hp <= 0) killRushBoss();
}
/* v56(기준표 §14-3): 플레이어 피격 공통 처리 — 붉은 비네트 플래시 + 셰이크 + 진동 35ms + Jalnan −N 팝 + 0.85초 무적 깜빡임 */
function rushHurtPlayer(units, label, opt){
  const R = AR.rush; if (!R || R.over) return false;
  units = Math.max(0, +units || 0); if (units <= 0) return false;
  if ((R.invulnT || 0) > 0) return false; /* i-frame: 짧은 무적 중 추가 피해 무시 */
  if ((R.gateGuardT || 0) > 0) return false; /* v104(#56453): 게이트 통과 직후 0.6초 보호 — 바로 스쳐도 차감 상쇄 0 */
  opt = opt || {};
  /* v117(#58334·43710): 고정 −1~3명은 분대가 커질수록 간지러움 → 현재 분대의 9%/단위(최소 1명) 비율 피해 — 실제로 맞으면 아프고 피해야 버팀 */
  const amount0 = Math.min(R.squadN, Math.max(1, Math.round((R.squadN || 0) * units * RUSH_HIT_UNIT_PCT)));
  /* v171(44597): 1회 피격 최대 −3명 상한 — 보스전에서 여러 피해가 겹쳐도 분대가 한 번에 증발하지 않는다 */
  const amount = Math.min(amount0, RUSH_V171_HIT_CAP);
  R.squadN = Math.max(0, R.squadN - amount);
  /* v113(#57677): 피격 원인 명시 + 짧은 히트스톱 + 붉은 비네트 + 피격 무적(v117: 0.6초) */
  R.invulnT = RUSH_INVULN_T; R.redFlash = RUSH_RED_CAP; R.shake = RUSH_SHAKE_MAX; /* v98(#55516): 피격 1회 미세 쉐이크(≤0.03)만 유지 — 큰 흔들림·줌·펀치 제거 */
  R.hitstop = Math.max(R.hitstop || 0, 0.05);
  R.overCause = label || '피격!';
  arcadeFloat((label ? label + ' ' : '') + '−' + amount, '#ff8a8a', true);
  const lx = R.squadX || 0;
  try { if (D.UI && D.UI.floatTextWorld && R.cam) D.UI.floatTextWorld('−' + amount, lx, 2.05, 0.75, '#FF3B4E', R.cam, { dur: 0.95, big: true }); } catch (e) {}
  if (R.fx) rush144Shock(R, lx, 0.35, { color: 0xFF3B4E, r0: 0.25, r1: 2.3, life: 0.3, opacity: 0.95 });
  try { Sfx().hurt && Sfx().hurt(); } catch (e) {}
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(35); } catch (e) {}
  if (R.squadN <= 0) { R.overCause = label || '피격!'; finishRush(false); return true; }
  if (R.squadN <= 4) arcadeFloat('분대 위험! ×' + R.squadN, '#ff5a5a', true); /* v117: 분대 4명 이하 = HP 바 25% 이하와 동일 경고 */
  return true;
}
/* ================================================================ v108(#56344) T-Rex 보스 2패턴 — ① 돌진(!) ② 바닥 강타 충격파(! 원형 예고) · 회피 시 민트 POP +20코인 */
/* v109: T-Rex 돌진 레인 고대비 예고 — 진한 적홍(#D92D20) NormalBlending 띠 + 양쪽 흰색/진홍 경계선 + 플레이어 쪽으로 흐르는 흰 체브론 펄스 */
function rushLaneTex(R){
  if (R.laneTex) return R.laneTex;
  try {
    const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const x = c.getContext('2d');
    const W = c.width, H = c.height;
    x.fillStyle = '#D92D20'; x.fillRect(0, 0, W, H);
    /* 양쪽 경계 — 바깥 흰색 라인 + 안쪽 짙은 진홍 라인 */
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 14, H); x.fillRect(W - 14, 0, 14, H);
    x.fillStyle = '#6E0B06'; x.fillRect(14, 0, 22, H); x.fillRect(W - 36, 0, 22, H);
    /* 플레이어(+z) 쪽을 향하는 흰 체브론 — 세로 주기 128px(끊김 없는 스크롤) */
    x.strokeStyle = '#FFF4EA'; x.lineWidth = 20; x.lineJoin = 'miter'; x.lineCap = 'butt';
    for (let cy = -128; cy <= H + 128; cy += 128) {
      x.beginPath(); x.moveTo(W * 0.5 - 78, cy - 24); x.lineTo(W * 0.5, cy + 24); x.lineTo(W * 0.5 + 78, cy - 24); x.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true;
    R.laneTex = t; return t;
  } catch (e) { return null; }
}
function rushBossTeleMesh(R){
  if (R.patLane) return;
  try {
    const laneT = rushLaneTex(R);
    const laneMat = new THREE.MeshBasicMaterial({ map: laneT, color: laneT ? 0xffffff : 0xD92D20, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending, toneMapped: false });
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), laneMat);
    lane.rotation.x = -Math.PI / 2; lane.position.y = 0.09; lane.visible = false; lane.renderOrder = 5; R.scene.add(lane); R.patLane = lane;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 6, 56), new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.1; ring.visible = false; ring.renderOrder = 6; R.scene.add(ring); R.patRing = ring;
    const fill = new THREE.Mesh(new THREE.CircleGeometry(0.9, 44), new THREE.MeshBasicMaterial({ color: 0xff5a2a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
    fill.rotation.x = -Math.PI / 2; fill.position.y = 0.085; fill.visible = false; fill.renderOrder = 4; R.scene.add(fill); R.patFill = fill;
  } catch (e) {}
}
function rushBossTeleHide(R){
  if (!R) return;
  if (R.patLane && R.patLane.visible) R.patLane.visible = false;
  if (R.patRing && R.patRing.visible) R.patRing.visible = false;
  if (R.patFill && R.patFill.visible) R.patFill.visible = false;
}
function rushBossWarnPop(sub){
  /* v170(44523): 보스전 중앙 시야 확보 — 큰 중앙 ! 팝 대신 상단 1줄 짧은 경고만 */
  const R = AR.rush;
  const _short = String(sub || '').replace(/^레드 데몬\s*/, '').replace(/^T-Rex\s*/, '');
  if (R && R.boss && R.boss.alive) { try { arcadeFloat('! ' + _short, '#ff8a5a', false); } catch (e0) {} return; }
  try {
    const PP = window.CPL_POP;
    if (PP && typeof PP.show === 'function') PP.show('!', sub, 'boom', undefined, (window.innerHeight || 700) * 0.34);
    else arcadeFloat('! ' + sub, '#ff8a5a', true);
  } catch (e) { try { arcadeFloat('! ' + sub, '#ff8a5a', true); } catch (e2) {} }
}
function rushBossDodgeReward(R, pat){
  if (!R || R.over) return;
  const c = RUSH_BOSS_DODGE_COINS;
  R.dodgeCoins = (R.dodgeCoins || 0) + c; R.dodgeCount = (R.dodgeCount || 0) + 1; R.score += 40;
  arcadeFloat('회피 성공! +' + c + '코인', '#38D9A9', true);
  rushPop('회피!', '+' + c + '코인', 'dodge', R.squadX || 0, 1.75, 0.6);
  if (R.fx) {
    rush144Shock(R, R.squadX || 0, 0.6, { color: 0x38d9a9, r0: 0.3, r1: 3.2, life: 0.4, opacity: 0.95 });
    R.fx.burst(R.squadX || 0, 1.2, 0.5, { color: 0xb4f5e4, count: 14, speed: 2.8, up: 2.6, size: 0.26, life: 0.5, tex: 'star_01' });
  }
  try { const Sf = Sfx(); if (Sf.gemChime) Sf.gemChime(5); } catch (e) {}
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(14); } catch (e) {}
}
function rushStartBossPattern(R, B){
  if (!R || !B || !B.alive) return;
  rushBossTeleMesh(R);
  B.patIdx = (B.patIdx || 0) + 1;
  const type = v108BossPatternType(B.patIdx);
  const P2 = B.phase >= 2;
  if (type === 'charge') {
    const tx = clamp((R.squadX || 0) + rnd(-0.35, 0.35), -2.3, 2.3);
    B.pat = { type: 'charge', phase: 'warn', t: 0, dur: RUSH_BOSS_CHARGE_WARN, x0: B.x || 0, tx: tx, resolved: false, dmg: P2 ? 3 : 2.5 };
    rushBossWarnPop('레드 데몬 돌진 예고!');
    arcadeFloat('! T-Rex 돌진 예고!', '#ff8a5a', true);
    if (R.fx) rush144Shock(R, tx, 0, { color: 0xff3b30, r0: 0.6, r1: 3.0, life: 0.45, opacity: 0.9 });
    try { const Sf = Sfx(); if (Sf.roar) Sf.roar(); } catch (e) {}
    if (R.patRing) R.patRing.visible = false;
    if (R.patFill) R.patFill.visible = false;
    if (R.patLane) {
      R.patLane.visible = true;
      const lm = R.patLane.material;
      if (lm) { lm.opacity = 0.9; if (lm.map) lm.map.offset.y = 0; }
      const zs = (B.z || RUSH_BOSS_HOLD_Z) + 2.0, ze = 1.6;
      R.patLane.position.set(tx, 0.09, (zs + ze) / 2); R.patLane.scale.set(RUSH_BOSS_CHARGE_HALFX * 2, Math.max(4, ze - zs), 1);
    }
  } else {
    const tx = clamp(R.squadX || 0, -4.0, 4.0);
    const rad = P2 ? RUSH_BOSS_SLAM_R2 : RUSH_BOSS_SLAM_R;
    B.pat = { type: 'slam', phase: 'warn', t: 0, dur: RUSH_BOSS_SLAM_WARN, tx: tx, tz: 0.7, r: rad, resolved: false, dmg: P2 ? 3.2 : 2.7 };
    rushBossWarnPop('레드 데몬 강타 예고!');
    arcadeFloat('! 바닥 강타 예고!', '#ff8a5a', true);
    if (R.patLane) R.patLane.visible = false;
    if (R.patRing) { R.patRing.visible = true; R.patRing.position.set(tx, 0.1, 0.7); R.patRing.scale.set(rad, rad, 1); if (R.patRing.material && R.patRing.material.color) R.patRing.material.color.setHex(0xff3b30); if (R.patRing.material) R.patRing.material.opacity = 0.85; }
    if (R.patFill) { R.patFill.visible = true; R.patFill.position.set(tx, 0.085, 0.7); R.patFill.scale.set(rad * 0.25, rad * 0.25, 1); if (R.patFill.material) R.patFill.material.opacity = 0.2; }
    try { const Sf = Sfx(); if (Sf.roar) Sf.roar(); } catch (e) {}
  }
}
function rushUpdateBossPattern(R, B, dt){
  const p = B.pat; if (!p) return;
  const squadZ = 0.7;
  p.t += dt;
  const u = clamp(p.t / Math.max(0.01, p.dur), 0, 1);
  if (p.type === 'charge') {
    if (p.phase === 'warn') {
      const e2 = u * u * (3 - 2 * u);
      B.x = lerp(p.x0 || 0, p.tx, e2);
      B.z = Math.max(RUSH_BOSS_HOLD_Z - 0.8, RUSH_BOSS_HOLD_Z - 0.8 * u);
      if (R.patLane) {
        const lm = R.patLane.material;
        if (lm) {
          lm.opacity = Math.min(1, 0.80 + 0.16 * u + 0.06 * Math.sin((R.t || 0) * 20));
          if (lm.map) lm.map.offset.y = ((R.t || 0) * 1.25) % 1;
        }
        R.patLane.scale.x = RUSH_BOSS_CHARGE_HALFX * 2 * (0.94 + 0.06 * u);
      }
      if (p.t >= p.dur) {
        p.phase = 'dash'; p.t = 0; p.dur = RUSH_BOSS_CHARGE_DUR; p.z0 = B.z; p.z1 = RUSH_BOSS_CHARGE_Z;
        if (R.patLane && R.patLane.material) { R.patLane.material.opacity = 1; if (R.patLane.material.map) R.patLane.material.map.offset.y = ((R.t || 0) * 1.25) % 1; }
        if (R.fx) { rush144Shock(R, B.x, B.z, { color: 0xff5a3a, r0: 1.0, r1: 7.0, life: 0.35, opacity: 0.9 }); R.fx.burst(B.x, 2.0, B.z, { color: 0xff8a5a, count: 18, speed: 4.6, up: 2.6, size: 0.36, life: 0.45, tex: 'smoke_03' }); }
        try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(30); } catch (e) {}
      }
    } else if (p.phase === 'dash') {
      const e2 = u * u * (3 - 2 * u);
      B.z = lerp(p.z0, p.z1, e2);
      if (!p.resolved && B.z >= RUSH_BOSS_STOP_Z) {
        p.resolved = true;
        if (v108BossChargeHit(R.squadX || 0, B.x)) {
          rushHurtPlayer(p.dmg, 'T-Rex 돌진!', { shake: 0.65 });
          if (R.squadN <= 0) { rushBossTeleHide(R); B.pat = null; return; }
        } else {
          rushBossDodgeReward(R, p);
        }
      }
      if (p.t >= p.dur) {
        p.phase = 'retreat'; p.t = 0; p.dur = RUSH_BOSS_CHARGE_RETREAT; p.z0 = B.z; p.x0 = B.x; rushBossTeleHide(R);
        if (R.fx) { rush144Shock(R, B.x, p.z1, { color: 0xffd23a, r0: 0.6, r1: 4.6, life: 0.35, opacity: 0.8 }); R.fx.burst(B.x, 0.8, p.z1, { color: 0xf2ead8, count: 16, speed: 3.4, up: 3.0, size: 0.34, life: 0.5, tex: 'smoke_03' }); }
      }
    } else {
      const e2 = u * u * (3 - 2 * u);
      B.z = lerp(p.z0, RUSH_BOSS_HOLD_Z, e2); B.x = lerp(p.x0 || 0, 0, e2);
      if (p.t >= p.dur) { B.pat = null; B.patCd = (B.phase >= 2) ? 2.4 : 3.3; }
    }
  } else {
    if (p.phase === 'warn') {
      if (R.patFill) { const fs = p.r * (0.25 + 0.75 * u); R.patFill.scale.set(fs, fs, 1); if (R.patFill.material) R.patFill.material.opacity = 0.16 + 0.18 * u; }
      if (R.patRing && R.patRing.material) R.patRing.material.opacity = 0.6 + 0.3 * Math.sin((R.t || 0) * 18);
      if (p.t >= p.dur) {
        p.phase = 'recover'; p.t = 0; p.dur = RUSH_BOSS_SLAM_RECOVER; p.resolved = true;
        rushBossTeleHide(R);
        R.hitstop = Math.max(R.hitstop || 0, 0.08); R.shake = Math.max(R.shake || 0, 0.55);
        if (R.fx) {
          rush144Shock(R, p.tx, p.tz, { color: 0xff5a2a, r0: 0.4, r1: p.r + 0.6, life: 0.45, opacity: 1 });
          rush144Shock(R, p.tx, p.tz, { color: 0xfff3a8, r0: 0.2, r1: p.r * 0.6, life: 0.3, opacity: 0.95 });
          rush144Shock(R, p.tx, p.tz, { color: 0xffd08a, r0: 0.2, r1: 1.6, life: 0.2, opacity: 0.9 });
          R.fx.burst(p.tx, 0.8, p.tz, { color: 0xff9a4c, count: 28, speed: 4.8, up: 3.2, size: 0.42, life: 0.55, tex: 'flame_02' });
          R.fx.burst(p.tx, 0.6, p.tz, { color: 0x8a6a48, count: 20, speed: 4.0, up: 4.2, size: 0.34, life: 0.65, tex: 'circle_03', grav: 13 });
        }
        try { const Sf = Sfx(); if (Sf.boom) Sf.boom(); } catch (e) {}
        try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([35, 25, 55]); } catch (e) {}
        if (v108BossSlamHit(R.squadX || 0, squadZ, p.tx, p.tz, p.r)) {
          rushHurtPlayer(p.dmg, 'T-Rex 강타!', { shake: 0.65 });
          if (R.squadN <= 0) { B.pat = null; return; }
        } else {
          rushBossDodgeReward(R, p);
        }
      }
    } else {
      if (p.t >= p.dur) { B.pat = null; B.patCd = (B.phase >= 2) ? 2.2 : 3.0; }
    }
  }
}
function breakBarrier(h){
  const R = AR.rush; if (!h.alive) return; h.alive = false; h.group.visible = false; R.barriersBroken = (R.barriersBroken || 0) + 1; R.score += 30;
  if (R.fx) { rush144Shock(R, h.x, h.z, { color: 0xffd08a, r0: 0.3, r1: h.halfW + 1.8, life: 0.34, opacity: 0.95 }); R.fx.burst(h.x, 0.8, h.z, { color: 0xc98a4b, count: 18, speed: 3.4, up: 2.6, size: 0.32, life: 0.5, tex: 'smoke_03' }); R.fx.burst(h.x, 1.0, h.z, { color: 0xffe066, count: 10, speed: 3.0, up: 2.2, size: 0.28, life: 0.4, tex: 'star_01' }); }
  arcadeFloat('장벽 격파! +30', '#ffe066', true);
  try { Sfx().thud && Sfx().thud(); } catch (e) {}
}
function explodeBarrel(h){
  const R = AR.rush; if (!h || !h.alive) return; h.alive = false; h.group.visible = false; R.barrelsExploded = (R.barrelsExploded || 0) + 1;
  R.hitstop = Math.max(R.hitstop || 0, 0.07); if (R.fx) { rush144Shock(R, h.x, h.z, { color: 0xffb24a, r0: 0.4, r1: 4.8, life: 0.42, opacity: 1 }); rush144Shock(R, h.x, h.z, { color: 0xfff3a8, r0: 0.2, r1: 2.8, life: 0.3, opacity: 0.95 }); R.fx.burst(h.x, 1.0, h.z, { color: 0xff7a2e, count: 26, speed: 4.6, up: 3.0, size: 0.4, life: 0.55, tex: 'flame_02' }); R.fx.burst(h.x, 1.2, h.z, { color: 0xffe066, count: 14, speed: 3.4, up: 2.6, size: 0.3, life: 0.45, tex: 'star_01' }); }
  arcadeFloat('쾅! 폭발!', '#ffb24a', true);
  try { Sfx().boom && Sfx().boom(); } catch (e) {}
  try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('boom', { src: 'rush.barrel' }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(30); } catch (e) {}
  const rad = 4.4;
  for (const e of R.enemies) { if (!e.alive) continue; if (Math.hypot(e.x - h.x, e.z - h.z) <= rad) rushKillEnemy(e, 0, 0xffa64d); }
  for (const o of R.hazards) { if (o === h || !o.alive) continue; if (Math.hypot(o.x - h.x, o.z - h.z) <= 3.0) { if (o.kind === 'barrel') { if (!R.chain) R.chain = []; R.chain.push({ h: o, t: 0.09 }); } else { o.hp -= 4; o.hitT = 0.12; if (o.hp <= 0) breakBarrier(o); } } }
  for (const b of R.bullets) { if (b.alive && Math.hypot(b.x - h.x, b.z - h.z) <= 1.2) b.alive = false; }
}
/* v99(#55578): 머즐 플래시 풀 — 발사 순간 총구에 번쩍이는 흰/골드 불꽃 콘 + 별 섬광(0.06s) */
function rushMuzzle(sx, sy, sz, col, big){
  const R = AR.rush; if (!R || !R.muzzlePool) return;
  let m = null; for (let i = 0; i < R.muzzlePool.length; i++) if (!R.muzzlePool[i].on) { m = R.muzzlePool[i]; break; }
  if (!m) return;
  m.on = true; m.t = 0; m.max = 0.055 + Math.random() * 0.02; m.grp.visible = true;
  m.grp.position.set(sx + rnd(-0.04, 0.04), sy + rnd(-0.03, 0.03), sz);
  const sc = (big ? 1.72 : 1.48) * (0.88 + Math.random() * 0.4); /* v175 병렬5: 발사 손맛 — 총구 불꽃 1.25→1.48 (기존 풀 재사용 · 할당 0) */
  m.grp.scale.set(sc, sc, sc * (0.85 + Math.random() * 0.45));
  m.grp.rotation.z = Math.random() * Math.PI * 2;
  m.matO.color.setHex(col != null ? col : 0xffb52a);
  m.matI.color.setHex(0xfffbe6); m.sp.material.color.setHex(0xffffff);
  m.sp.rotation.z = Math.random() * Math.PI * 2;
  m.sp.scale.setScalar(0.01); m.sp.material.opacity = 0; /* v170: 머즐 별 섬광 폐지 */
}
/* v173(#71511): 러시 원거리·화면 밖 장식 컬링 — 성탑·깃발·가란드·마법기둥·구름·소품을 카메라 시야 범위(z −98~+14) 안에서만 그린다(0.3초 간격 갱신).
   드로우콜 부담 완화(모바일 프레임 안정) — 게이트·적·분대 등 게임 오브젝트는 대상 아님 */
function rushV173DecorReg(o, z){
  const R = AR.rush; if (!o) return null;
  const d = { o: o, z: +z || 0, tree: false };
  (R.v173Decor || (R.v173Decor = [])).push(d);
  return d;
}
function rushV173DecorCull(R, force){
  const list = R && R.v173Decor; if (!list || !list.length) return 0;
  const now = R.t || 0;
  if (!force && (now - (R._v173CullT == null ? -9 : R._v173CullT)) < 0.3) return R._v173DecorHidden || 0;
  R._v173CullT = now;
  const bm = R.biome || {};
  /* v182: perfTier 1/2 → 장식 IM 시야 거리 축소(근거리 14→8→2 · 원거리 -82→-72→-60) */
  const _t182 = rush182Tier();
  const _near182 = RUSH_V182_DECOR_NEAR[_t182] != null ? RUSH_V182_DECOR_NEAR[_t182] : RUSH_V173_DECOR_Z_NEAR;
  const _far182 = RUSH_V182_DECOR_FAR[_t182] != null ? RUSH_V182_DECOR_FAR[_t182] : RUSH_V173_DECOR_Z_FAR;
  let hidden = 0;
  for (let i = 0; i < list.length; i++) {
    const d = list[i];
    let on = d.z > _far182 && d.z < _near182;
    if (d.tree && bm.tree === false) on = false;
    if (d.o.visible !== on) d.o.visible = on;
    if (!on) hidden++;
  }
  try { rush181SyncCull(R); } catch (e) {} /* v181: InstancedMesh 장식은 인스턴스 단위로 압축·count 반영 */
  R._v173DecorHidden = hidden;
  return hidden;
}
/* v173(#71518): 근접 돌진 미니 웨이브 — 일정 간격으로 가까운 z(-11)에서 4마리가 달려와 게이트 뒤에서만 놀던 긴장감을 채운다 */
function rushV173MiniWave(R){
  if (!R || R.over || !R.cfg) return 0;
  if (!rushV173Stage(R.stage)) return 0;              /* S.1 은 기존 완만한 입문 밸런스 유지 */
  if (R.boss || R.bossSpawned || R.wave) return 0;
  const cfg = R.cfg;
  if ((R.progress || 0) < 0.10 || R.traveled >= cfg.length - 34) return 0;
  if (R.enemies.filter(q => q.alive).length >= R.enemyCap - 8) return 0;
  const n = RUSH_V173_RUSH_N;
  const cx = clamp(R.squadX || 0, -2.4, 2.4);
  let made = 0;
  for (let k = 0; k < n; k++) {
    const role = (k % 2 === 1) ? 'grunt' : 'scout';
    const x = clamp(cx + (k - (n - 1) / 2) * 1.15 + rnd(-0.2, 0.2), -4.3, 4.3);
    const z = RUSH_V173_RUSH_Z - (k % 2) * 1.4 - rnd(0, 0.6);
    if (rushSpawnEnemy(role, z, x)) made++;
  }
  if (made > 0) {
    arcadeFloat('근접 돌진!', '#ff9a6a', true);
    if (R.fx) rush144Shock(R, cx, 0.3, { color: 0xff7a4a, r0: 0.3, r1: 2.4, life: 0.3, opacity: 0.85 });
  }
  return made;
}
function updateRush(dt, input){
  const R = AR.rush; const cfg = R.cfg; if (!cfg) return;
  /* v162(44252): 프레임당 탄환 이펙트 예산 초기화
     v175(성능 긴급): 프레임마다 setPixelRatio 로 DPR 을 강제 상향하던 가드 제거 —
     petland-lowspec.js 동적 해상도(DRS)가 낮춘 픽셀비를 매 프레임 되올려 캔버스 재할당·GPU 스톨을 유발했다.
     러시 DPR 은 W.arcadeMinDpr(하한) · W.arcadeMaxDpr(상한) 을 lowspec 이 존중하는 단일 경로로만 관리한다. */
  R._trailFxN = 0; R._sparkFxN = 0; R._lpFrameN = 0;
  R._dprGuardFixes = R._dprGuardFixes || 0;
  R.t += dt; if (R.over) { if (R.deathT > 0) R.deathT = Math.max(0, R.deathT - (dt || 0)); if (R.odSpeedEl) R.odSpeedEl.style.opacity = '0'; if (R.fx) R.fx.update(dt); rushComboSync(R, dt); updateRushInstances(dt); try { rush143HudSync(R); } catch (e) {} return; }
  if (!(dt > 0)) dt = 0; else if (dt > 0.05) dt = 0.05;
  const rdt = dt; /* v100(#55629): 슬로모션·히트스톱 타이머용 실시간 dt */
  /* v99(#55578): 깨진 오크통 보상 아이콘이 분대로 쏙 흡수 */
  if (R.rewardFlyers && R.rewardFlyers.length) {
    for (let i = R.rewardFlyers.length - 1; i >= 0; i--) {
      const f = R.rewardFlyers[i]; f.t += dt; const u = Math.min(1, f.t / f.dur); const e2 = u * u;
      const tx = R.squadX, ty = 1.3, tz = 0.6;
      f.sp.position.set(f.sx + (tx - f.sx) * e2, f.sy + (ty - f.sy) * e2 + Math.sin(u * Math.PI) * 0.55, f.sz + (tz - f.sz) * e2);
      const sc = 1.78 * (1 - 0.6 * e2); f.sp.scale.set(sc, sc, 1);
      if (f.halo) { f.halo.position.copy(f.sp.position); const hs = 0.82 * (1 - 0.55 * e2); f.halo.scale.set(hs, hs, hs); f.halo.material.opacity = 0.16 * (1 - e2 * 0.7); }
      if (u >= 1) {
        try { R.scene.remove(f.sp); f.sp.material.dispose(); if (f.sp.geometry) f.sp.geometry.dispose(); } catch (e) {}
        if (f.halo) { try { R.scene.remove(f.halo); f.halo.material.dispose(); } catch (e) {} }
        R.rewardFlyers.splice(i, 1);
        rushApplyBarrelReward(R, f.rw);
        if (R.fx) rush144Shock(R, R.squadX, 0.3, { color: 0x7dff52, r0: 0.3, r1: 2.6, life: 0.32, opacity: 0.9 });
      }
    }
  }
  if (R.hitstop > 0) { R.hitstop = Math.max(0, R.hitstop - rdt); dt *= 0.18; }
  /* v100(#55629): 보스 격파 짧은 슬로모션(0.5초 / 0.34×) · 코인 분수 2파도 타이머 · 결과 카드 전 1.05초 여운 */
  if (R.slowT > 0) { R.slowT = Math.max(0, R.slowT - rdt); dt *= 0.34; }
  /* v143 — 진화 연출: 월드 타임스케일 0.25×(0.28s) · 빛기둥·나선 리본 */
  if (R.evoSlowT > 0) { R.evoSlowT = Math.max(0, R.evoSlowT - rdt); dt *= 0.25; }
  if (R.evoZoomT > 0) R.evoZoomT = Math.max(0, R.evoZoomT - rdt);
  if (R.evoFxT > 0) R.evoFxT = Math.max(0, R.evoFxT - rdt);
  if (R.evoBeamT > 0) { R.evoBeamT = Math.max(0, R.evoBeamT - rdt); const _ek = clamp(R.evoBeamT / RUSH_EVO_ANIM, 0, 1); if (R.evoBeam) { R.evoBeam.rotation.y += dt * 11; const _es = 0.55 + (1 - _ek) * 1.1; R.evoBeam.scale.set(_es, 1 + (1 - _ek) * 0.25, _es); for (const ch of R.evoBeam.children) { if (ch.material) ch.material.opacity = 0.62 * _ek; } } if (R.evoBeamT <= 0 && R.evoBeam) { try { R.scene.remove(R.evoBeam); R.evoBeam.traverse(function(o){ if (o.geometry) try{o.geometry.dispose();}catch(e){} if (o.material) try{o.material.dispose();}catch(e){} }); } catch (e) {} R.evoBeam = null; } }
  if (R.finishDelay > 0) R.finishDelay = Math.max(0, R.finishDelay - rdt);
  if (R.coinWaveT > 0) { R.coinWaveT -= rdt; if (R.coinWaveT <= 0) spawnRushCoinWave(R, R.coinWaveN || 12); }
  const t = R.t;
  if (R._popT > 0) R._popT -= dt;
  /* v56(기준표 §14-3): 피격 비네트 플래시 감쇠 · 0.85초 무적(i-frame) 타이머 */
  if (R.redFlash > 0) R.redFlash = Math.max(0, R.redFlash - dt * 1.55);
  if (R.gateFlash > 0) R.gateFlash = Math.max(0, R.gateFlash - dt * 2.6); /* v80: 게이트 통과 컬러 플래시 감쇠 */
  if (R.invulnT > 0) R.invulnT = Math.max(0, R.invulnT - dt);
  if (R.squadPulseT > 0) R.squadPulseT = Math.max(0, R.squadPulseT - dt); /* v120: 군단 팽창 펄스 감쇠 */
  if (R.rushRateT > 0) R.rushRateT = Math.max(0, R.rushRateT - dt); /* v127: ×게이트 연사 펄스 감쇠 */
  if (R.gateGuardT > 0) R.gateGuardT = Math.max(0, R.gateGuardT - dt);
  if (R.comboT > 0) { R.comboT -= dt; if (R.comboT <= 0) R.combo = 0; }
  /* v185: 연쇄 처치 창(1.0초) 만료 → 카운터·단계 초기화 */
  if (R.v185ChainT > 0) { R.v185ChainT -= dt; if (R.v185ChainT <= 0) { R.v185Chain = 0; R.v185ChainLv = 0; } }
  if (R.bombSeqT > 0) { R.bombSeqT -= rdt; if (R.bombSeqT <= 0) { R.bombSeqT = 0; R.bombSeqN = 0; } } /* v108: 연쇄 시퀀스 창 닫힘 */
  /* v88: OVERDRIVE 지속 · 황금 오라 */
  if (R.odT > 0) { R.odT -= dt; if (R.odT <= 0) R.odT = 0; }
  { const _oa = rushOdAura(R); const _on = R.odT > 0; if (_oa) { _oa.visible = _on; if (_on) { _oa.position.set(R.squadX || 0, 0.035, 0.72); const _s = 1 + 0.04 * Math.sin(t * 11); _oa.scale.setScalar(_s); _oa.material.opacity = 0.16 + 0.05 * Math.sin(t * 13); } } } /* v179: 링 회전/강한 펄스 제거 — 은은한 접지 그림자만 */
  // 좌우 조종 (조이스틱 또는 드래그)
  if (input && Math.abs(input.x) > 0.06) R.targetX = clamp(R.targetX + input.x * RUSH_V177_INPUT_K * dt, -4.7, 4.7);
  if (R.dragging > 0) R.dragging -= dt;
  /* v177: 프레임률 독립 1차 추종 — dt×13 단순 lerp(τ≈77ms)에서 τ≈31ms 로 즉각 반응 */
  R.squadX += (R.targetX - R.squadX) * (1 - Math.exp(-dt * RUSH_V177_STEER_K));
  // v10.11(?v=42): 진행도 기반 속도 커브 — 초반 0.90× 여유 → 후반 1.85× 긴박
  const prog = clamp(R.traveled / cfg.length, 0, 1);
  R.progress = prog; R.speedMul = 0.9 + 0.95 * prog;
  /* v51(기준표 §8): 150m+ 여정을 60~90초에 — 스크롤 0.36배 페이스 */
  /* v96(#55392): 전진 스크롤 템포 +18% — 쭉쭉 치고 나가는 맛(탄속·회피 거리 균형 유지 범위) */
  const scroll = cfg.speed * 0.42 * R.speedMul * 0.36 * RUSH_SCROLL_K; R.scrollSpeed = scroll;
  if (R.deckTex) R.deckTex.offset.y = -((R.traveled || 0) / 2.28) % 1; /* v98(#55516): 바닥 패턴 스크롤 */
  if (R.traveled < cfg.length) R.traveled = Math.min(cfg.length, R.traveled + scroll * dt);
  // 예정 오브젝트(게이트·장애물) 스폰
  rushSpawnDue();
  try { rushV173DecorCull(R); } catch (e) {}
  // 게이트 이동 · 통과
  for (let i = R.gates.length - 1; i >= 0; i--) {
    const g = R.gates[i]; g.z += scroll * dt;
    if (g.hitFlash > 0) g.hitFlash = Math.max(0, g.hitFlash - dt);
    /* v96(#55392): 게이트 접근(14m 이내) 미세 펄스 — 좌/우 순간 선택 긴장감(광휘·판 투명도·별 반짝임 주파수↑) */
    const _gNear = g.passed ? 0 : clamp((g.z + 14) / 14, 0, 1);
    g.near = _gNear;
    const _gp = _gNear > 0 ? _gNear * (0.55 + 0.45 * Math.sin(t * (9 + 7 * _gNear))) : 0;
    /* v181 병렬2: 게이트 광휘 — InstancedMesh 인스턴스 2개 스케일·위치 갱신(개별 Mesh 2 → 1 드로우콜) */
    if (g.glowIM) { const _gim = g.glowIM; const _gx = g.glowX || [0, 0]; for (let gi = 0; gi < 2; gi++) { const _gs = 1.25 + 0.12 * Math.sin(t * 5 + gi * 1.7) + (g.hitFlash > 0 ? 0.3 : 0) + _gp * (0.22 + 0.1 * gi); rush181SetInst(_gim, gi, _gx[gi], 1.36, -0.14, 0, 0, 0, _gs, _gs, _gs); } _gim.instanceMatrix.needsUpdate = true; }
    /* v99(#55578): 에너지 벽 — 반투명 광택 펄스 + 대각 시트 흐름, 숫자판은 항상 선명 */
    if (g.wallMats) for (let mi = 0; mi < g.wallMats.length; mi++) { try { g.wallMats[mi].opacity = Math.min(1, (g.passed ? 0.42 : (0.76 + 0.1 * Math.sin(t * 4.2 + mi * 1.9))) + (g.hitFlash > 0 ? 0.2 : 0) + _gp * 0.12); if (g.wallMats[mi].map) g.wallMats[mi].map.offset.x = ((t * 0.22 + mi * 0.37) % 1); } catch (e) {} }
    /* v100(#55629): 성장형 장벽 — 쏘는 동안 벽·글로우·기둥·스파클 색이 빨강→주황→파랑으로 매끄럽게 차오른다 */
    if (g.panes) for (let pi2 = 0; pi2 < 2; pi2++) {
      const po = g.panes[pi2] && g.panes[pi2].obj; if (!po || po.kind !== 'grow' || po.flipped) continue;
      const gc = rushGrowCol(clamp((po.charge || 0) / Math.max(1, po.need || 1), 0, 1));
      try { if (g.wallMats && g.wallMats[pi2]) g.wallMats[pi2].color.setHex(gc.hex); } catch (e) {}
      try { if (g.glowIM) { _RUSH181_TWC.setHex(gc.hex); g.glowIM.setColorAt(pi2, _RUSH181_TWC); g.glowIM.instanceColor.needsUpdate = true; } else if (g.glows && g.glows[pi2]) g.glows[pi2].material.color.setHex(gc.hex); } catch (e) {}
      try { if (g.capIM) { _RUSH181_CAPC.setHex(rush181Lighten(gc.hex)); g.capIM.setColorAt(pi2, _RUSH181_CAPC); g.capIM.instanceColor.needsUpdate = true; } } catch (e) {}
      if (g.twinkles) for (let ti2 = 0; ti2 < g.twinkles.length; ti2++) if (g.twinkles[ti2].side === g.panes[pi2].side) g.twinkles[ti2].col = gc.hex;
    }
    if (g.mats) for (let mi = 0; mi < g.mats.length; mi++) { try { g.mats[mi].opacity = g.passed ? 0.5 : 1; } catch (e) {} }
    /* v181 병렬2: 트윙클 6개 개별 Mesh(재질 6개) → InstancedMesh 1장(인스턴스 색×밝기 · Additive) · 매 프레임 THREE 객체 생성 0 */
    if (g.twinkleIM && g.twinkles) { const _tim = g.twinkleIM; const _tc = _RUSH181_TWC; for (let ti = 0; ti < g.twinkles.length; ti++) { const tw = g.twinkles[ti]; const pp = 0.5 + 0.5 * Math.sin(t * (6.5 + 8 * _gNear) + tw.ph); const _op = (0.10 + 0.30 * pp) * (g.passed ? 0.25 : 1); _tc.setHex(pp > 0.78 ? 0xffffff : (tw.col || 0xffffff)).multiplyScalar(_op * 2.4); _tim.setColorAt(ti, _tc); const _ts = tw.s * (0.26 + 0.22 * pp) * (g.hitFlash > 0 ? 1.25 : 1) * (1 + 0.32 * _gNear); rush181SetInst(_tim, ti, tw.x != null ? tw.x : 0, tw.y != null ? tw.y : tw.oy, -0.08, 0, 0, 0, _ts, _ts, _ts); } _tim.instanceColor.needsUpdate = true; _tim.instanceMatrix.needsUpdate = true; }
    if (g.moving) { g.mx += g.mdir * dt * 1.55; if (Math.abs(g.mx) > 1.55) { g.mx = Math.sign(g.mx) * 1.55; g.mdir *= -1; } g.split = g.mx; rushGateLayout(g); }
    g.group.position.z = g.z;
    if (!g.passed && g.z > -0.5) {
      g.passed = true;
      /* v117(#58334): 게이트 통과마다 뒤따르는 졸개 떼 한 무리 — 게이트 사이 빈 길 0 (과부하 캡 유지) */
      if (rushAliveN(R.enemies) < R.enemyCap - 14) rushSpawnSwarm(Math.random() < 0.3 ? 'scout' : 'grunt', 3 + Math.floor(Math.random() * 3), { z: -34 });
      /* v99(#55578): 다리 폭 전체를 가르는 에너지 벽 — 지금 서 있는 쪽(좌/우)이 통과하는 벽 */
      let pane = (R.squadX < g.split) ? g.panes[0] : g.panes[1], vx = pane.cx;
      if (pane) {
        const hit = pane.obj; const before = R.squadN;
        /* v143 — 진화 게이트(Lv↑)는 통과 즉시 3D GLB·발사체·사운드·이펙트가 한 번에 바뀐다 */
        if (hit.kind === 'evolve') {
          rushEvolveRush(R, hit);
        } else {
          let hk = hit.kind, hv = hit.val, hg = hit.gain, hflip = hit.flipped, good = false, rb = false, gambleWin = false;
          /* v143 — 빨강 함정 '리스크 브레이커': 함정 정통과(|x−함정중심|<0.6) & 분대 12명 이상 → 함정 무효 + '돌파! +3' */
          if ((hk === 'sub' || hk === 'div' || hk === 'gamble') && (before || 0) >= RUSH_RB_MIN_SQUAD && Math.abs((R.squadX || 0) - pane.cx) < RUSH_RB_CENTER) { rb = true; hk = 'add'; hv = 3; hflip = false; }
          else if (hk === 'gamble') { /* 빨강 도박 대결 — ×3 대박 아니면 ÷2 나락 */
            if ((R.rng || Math.random)() < 0.5) { gambleWin = true; hk = 'mul'; hv = 3; } else { hk = 'div'; hv = 2; }
          }
          good = hk === 'add' || hk === 'mul' || (hk === 'grow' && hflip);
          /* v180: 게이트 돌파 순간 알림(LastWar 햅틱 [12] 연결) */
          try { if (typeof window !== 'undefined' && window.dispatchEvent) window.dispatchEvent(new CustomEvent('cpl:rushGate', { detail: { good: good } })); } catch (eG180) {}
          if (good) R.gateGuardT = Math.max(R.gateGuardT || 0, 0.6); /* v104(#56453): 게이트 통과 직후 0.6초 무적 — 동시 피격 상쇄 방지 */
          /* v120(#59502): 분대 게이트 연산을 순수 함수로 통일 — ×2/×3은 실제 인원을 정확히 배율만큼 곱한다(캡 140 · capped 표시) */
          const _gr = rushGateApplySquadStaged(R.squadN, hk, hv, hg, hflip, R.stage);
          R.squadN = _gr.after; R.bestSquad = Math.max(R.bestSquad, R.squadN);
          if (good) { /* v164(44298): S.1 은 좋은 게이트 2개마다 화력 Lv +1 — 초반 화력 지수(×62.7) 폭주 완화 */
            if (rushV164S1(R.stage)) { R._v164LvN = (R._v164LvN || 0) + 1; if ((R._v164LvN % RUSH_V164_S1_LV_EVERY) === 0) R.lv = Math.min(30, (R.lv || 1) + 1); }
            /* v173(#71518): S.2+ 도 좋은 게이트 2개마다 +1 — 게이트마다 +1 로 43% 만에 Lv.12~14 폭주하던 성장 곡선 완만화 */
            else { R._v164LvN = (R._v164LvN || 0) + 1; if ((R._v164LvN % RUSH_V173_LV_EVERY) === 0) R.lv = Math.min(30, (R.lv || 1) + 1); }
          } /* v84: 성장 레벨 업 */
          const sym = hk === 'add' ? '+' + hv + '!' : hk === 'mul' ? '×' + hv + '!' : hk === 'sub' ? '-' + hv + '!' : hk === 'div' ? '÷' + hv + '!' : (hflip ? '+' + (hg != null ? hg : hv + 1) : '-' + hv) + '!';
          arcadeFloat(sym + '  ' + before + ' → ' + R.squadN + (_gr.capped && good ? '  MAX!' : ''), good ? '#ffe066' : '#ff8a7a', true);
          if (good) {
            const _dG = R.squadN - before;
            if (hk === 'mul') rushPop('×' + hv + '!', before + ' → ' + R.squadN + (_gr.capped ? ' MAX!' : ''), 'crit', vx, 2.05, 0.35);
            else if (_dG > 0) rushPop('+' + _dG, '분대 ' + before + ' → ' + R.squadN, 'levelup', vx, 1.95, 0.35);
            R.squadPulseT = RUSH_SQUAD_PULSE_DUR * (hk === 'mul' ? 1.2 : 1); rushHudSquadPop(hk === 'mul'); R.rushRateT = RUSH_RATE_PULSE_DUR * (hk === 'mul' ? 1 : 0.6); R.fireCd = 0; /* v177: 게이트 통과 순간 즉시 일제사격 */ /* v120: 군단 팽창 펄스 + HUD 숫자 펄스 팝 · v127: 연사 펄스 + 늘어난 줄기로 즉시 일제사격 */
          }
          if (rb) { rush143Badge(R, 'risk', 'RISK BREAKER! 돌파 +3'); try { Sfx().parry && Sfx().parry(); } catch (e) {} }
          try { const _S0 = Sfx(); if (good && hk === 'mul' && _S0.gateMul) _S0.gateMul(hv); else if (_S0[(good ? 'gateGood' : 'gateBad')]) _S0[(good ? 'gateGood' : 'gateBad')](); } catch (e) {}
          try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse(good ? ((hk === 'mul' || hk === 'grow') ? 'crit' : 'combo') : 'hurt', { src: 'rush.gate', flash: good ? ((hk === 'mul' || hk === 'grow') ? '#ffe066' : '#7fe0ff') : '#ff5a4a', flashOp: 0.14 }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(good ? 24 : [30, 30, 40]); } catch (e) {}
          if (good) {
            /* v82: 게이트 통과 손맛 — 컬러 플래시 + 분대원 순차 합류 팝(popDelay) + 별 폭발 + 합류 톡톡 효과음 쥬스 */
            const _mul = hk === 'mul' || hk === 'grow'; rushAddOd(R, _mul ? 26 : 14); const _visCap = rush182SquadVisCap() + 1; const _b0 = Math.min(before, _visCap); const _joined = Math.max(0, Math.min(R.squadN, _visCap) - _b0);
            R.gateFlash = 0.46; R.gateFlashCol = _mul ? '#ffe066' : '#7fe0ff'; R.gateHitKind = hk; R.gateJoined = _joined;
            for (let qi = _b0; qi < Math.min(R.squadN, _visCap); qi++) { const q = R.squadPool[qi]; if (q) { q.popT = 1; q.popDelay = 0.02 + (qi - _b0) * 0.038; } } /* v120: 화면에 그리는 쫄병(29명)까지만 합류 팝 — 초과분은 정예 오라·펄스로 */
            /* v170(44476): 게이트 통과 거대 별 폭발(Octahedron 7.5×) 폐지 — 숫자·도로를 가리던 노란 별 제거 */
            if (R.fx) {
              R.fx.burst(vx, 1.5, 0.2, { color: 0xffe066, count: _mul ? 48 : 34, speed: _mul ? 5.6 : 4.8, up: 2.4, size: 0.46, life: 0.82, tex: 'star_01' });
              R.fx.burst(vx, 1.2, 0.2, { color: 0xffffff, count: _mul ? 16 : 10, speed: 3.2, up: 2.0, size: 0.3, life: 0.55, tex: 'spark_01' });
              rush144Shock(R, vx, 0.2, { color: 0xfff3a8, r0: 0.5, r1: _mul ? 5.4 : 4.4, life: 0.5, opacity: 0.95 });
              rush144Shock(R, vx, 0.2, { color: 0x63d8ff, r0: 0.3, r1: 2.8, life: 0.35, opacity: 0.8 });
              if (_joined > 0) { const _n = Math.min(8, 1 + Math.floor(_joined / 3)); for (let ji = 0; ji < _n; ji++) { R.fx.burst(R.squadX + rnd(-1.4, 1.4), 0.55, 0.25 + rnd(-0.4, 0.6), { color: ji % 2 ? 0x7fe0ff : 0xffe066, count: 5, speed: 1.8, up: 2.4, size: 0.24, life: 0.45, tex: 'star_01' }); } }
            }
            try { const _st = Sfx(); const _pops = Math.min(_mul ? 3 : 5, Math.max(1, Math.ceil(_joined / 2))); for (let pi = 0; pi < _pops; pi++) setTimeout(function () { try { if (_st.gateJoin) _st.gateJoin(pi); else if (_st.capturePop) _st.capturePop(); else if (_st.eggPop) _st.eggPop(); } catch (e) {} }, 60 + pi * 70); if (_mul && _st.gemChime) setTimeout(function () { try { _st.gemChime(6); } catch (e) {} }, 130); } catch (e) {}
            if (gambleWin) { rush143Badge(R, 'gamble', '도박 대박! ×3'); try { Sfx().jingleJackpot && Sfx().jingleJackpot(); } catch (e) {} }
          } else { R.redFlash = RUSH_RED_CAP; /* v113(#57677): 감점 게이트 = 원인 명시 + 짧은 히트스톱 + 0.8초 무적 (의문사 완치) */
            const _gl = hk === 'div' ? ('÷' + hv + ' 게이트!') : ('−' + hv + ' 게이트!');
            const _lost = Math.max(0, before - R.squadN);
            R.overCause = _gl; R.hitstop = Math.max(R.hitstop || 0, 0.07); R.invulnT = Math.max(R.invulnT || 0, 0.8);
            arcadeFloat(_gl + (_lost > 0 ? ' −' + _lost : ''), '#ff8a8a', true);
            try { Sfx().hurt && Sfx().hurt(); } catch (e) {}
            try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate(35); } catch (e) {}
            if (R.squadN > 0 && R.squadN <= 2) arcadeFloat('분대 위험! ×' + R.squadN, '#ff5a5a', true);
          }
          if (R.fx) { R.fx.burst(vx, 1.1, 0.2, { color: good ? 0x63d8ff : 0xff5a4a, count: good ? 26 : 16, speed: 3.2, up: 2.8, size: good ? 0.36 : 0.3, life: 0.6, tex: good ? 'star_01' : 'smoke_03' }); rush144Shock(R, vx, 0.2, { color: good ? 0xffe066 : 0xff5a4a, r0: 0.4, r1: good ? 3.4 : 2.2, life: 0.45, opacity: 0.9 }); }
        }
        R.gatePassN = (R.gatePassN || 0) + 1;
        if (R.press && R.press.active) { const _pb = rushBreakPresswall(R, true); if (_pb) R.gateGuardT = Math.max(R.gateGuardT || 0, 0.6); } /* v143 — 압박 장벽 앞 게이트 통과 = 격파 보너스 +2 */
        if (R.squadN <= 0) { finishRush(false); return; }
      }
    }
    if (g.z > (g.passed ? 1.0 : 8)) { disposeGate(g); R.gates.splice(i, 1); } /* v99(#55578): 통과한 벽은 바로 걷어 카메라 아래 거대 숫자 잔상 제거 */
  }
  /* v143 — 압박 장벽: 경고 1.2s → 3.2m/s 로 밀고 내려온다 · 앞 게이트를 통과하면 격파(+2 · 위에서 처리) */
  if (R.press) {
    const P = R.press;
    if (P.active) {
      if (P.warnT > 0) { P.warnT = Math.max(0, P.warnT - rdt); if (P.group) P.group.position.z = P.z - 1.2 * (P.warnT / 1.2); }
      else {
        P.activeT += dt; P.z += P.speed * dt * (1 + 0.15 * Math.min(1, P.activeT));
        if (P.group) { P.group.position.z = P.z; P.group.position.x = Math.sin(R.t * 42) * 0.03; }
        if (P.z > -0.9) {
          /* 압착 피해 — 분대 −30% (최소 2) · 붉은 비네트 0.26 · 셰이크 0.05 (예외 규칙) */
          const amt = Math.min(R.squadN, Math.max(2, Math.round(R.squadN * 0.30)));
          R.squadN = Math.max(0, R.squadN - amt);
          R.redFlash = Math.max(R.redFlash || 0, 0.26); R.shake = Math.max(R.shake || 0, 0.05); R.pressHitT = 0.3; R.hitstop = Math.max(R.hitstop || 0, 0.06); R.overCause = '압착 벽!'; R.invulnT = Math.max(R.invulnT || 0, RUSH_INVULN_T);
          R.pressHits = (R.pressHits || 0) + 1;
          arcadeFloat('압착 벽! −' + amt, '#ff8a8a', true);
          if (R.fx) R.fx.burst(R.squadX || 0, 1.4, 0.4, { color: 0x5a6474, count: 22, speed: 4.2, up: 3.2, size: 0.42, life: 0.6, tex: 'circle_03', grav: 12 });
          try { Sfx().hurt && Sfx().hurt(); } catch (e) {}
          try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([40, 30, 70]); } catch (e) {}
          if (P.group) { try { R.scene.remove(P.group); rush3dDisposeTree(P.group); } catch (e) {} }
          P.group = null; P.active = false; R.press = null;
          if (R.squadN <= 0) { finishRush(false); return; }
        }
      }
    }
  }
  if (R.pressHitT > 0) R.pressHitT = Math.max(0, R.pressHitT - rdt);
  /* v143 — 끝판 ×배수 보너스 벽 타이머(3.0초) — 부수면 남은 시간 비례로 ×2/×3/×5 */
  if (R.bonus) {
    const B = R.bonus;
    if (B.active && !B.resolved) {
      B.t -= dt;
      if (B.hitShake > 0) { B.hitShake = Math.max(0, B.hitShake - dt); if (B.group) B.group.position.x = Math.sin(B.hitShake * 220) * 0.06 * (B.hitShake / 0.09); }
      if (B.t <= 0) { B.resolved = true; B.active = false; arcadeFloat('보너스 벽 실패… 보너스 0', '#ff8a7a', true); try { Sfx().gateBad && Sfx().gateBad(); } catch (e) {} setTimeout(function(){ try { if (AR.rush && AR.rush.bonus === B) disposeBonusWall(AR.rush); } catch (e) {} }, 260); }
    }
  }
  // 장애물(바리케이드 · 드럼통) 이동 + 분대 충돌
  for (let i = R.hazards.length - 1; i >= 0; i--) {
    const h = R.hazards[i]; h.z += scroll * dt; h.group.position.z = h.z;
    /* v143 — 톱날: 좌우로 왕복(A·sin) + 회전 · 닿으면 분대 −2(고정) · 0.5s 무적 */
    if (h.kind === 'saw') {
      h.ph += dt * (h.om || 4); h.x = h.baseX + h.A * Math.sin(h.ph + (h.phase || 0));
      if (h.spin) h.spin.rotation.z += dt * 9 * (h.spinK || 1);
      h.group.position.x = h.x;
      if (h.hitFlash > 0) h.hitFlash -= dt;
      if (h.alive && !h.passed && h.z > -0.9 && h.z < 0.85 && Math.abs((R.squadX || 0) - h.x) < 0.95) { rushSawHit(R, h); if (R.squadN <= 0) { finishRush(false); return; } }
      if (h.z > 8) { disposeHazard(h); R.hazards.splice(i, 1); }
      continue;
    }
    if (h.hitT > 0) { h.hitT -= dt; h.group.position.x = h.x + Math.sin(h.hitT * 70) * 0.05; } else h.group.position.x = h.x;
    if (h.hitFxT > 0) h.hitFxT -= dt;
    if (h.floatT > 0) h.floatT -= dt;
    if (h.kind === 'barrel' && h.fuse && h.alive) h.fuse.material.opacity = 0.14 + 0.06 * Math.sin(t * 14 + h.x * 3);
    if (h.alive && !h.passed && h.z > -0.55) {
      if (h.kind === 'barrier') {
        if (Math.abs(R.squadX - h.x) < h.halfW + 0.3) {
          h.passed = true; const dmg = Math.min(2.2, 1.4 + R.stage * 0.03); /* v135: 장벽 충돌 단위 상향(1.4~2.2) — 13% 기준 ≈ 18~29% 비율 피해 */
          h.hp -= 1; if (h.hp <= 0) breakBarrier(h);
          const hurt = rushHurtPlayer(dmg, '장벽 충돌!', { shake: 0.55 });
          if (hurt) { try { Sfx().gateBad && Sfx().gateBad(); } catch (e) {} }
          if (R.fx) R.fx.burst(R.squadX, 0.9, 0.2, { color: 0xff8a5a, count: 14, speed: 3.2, up: 2.4, size: 0.3, life: 0.45, tex: 'smoke_03' });
          if (R.squadN <= 0) return;
        }
      } else if (h.kind === 'barrel') { if (Math.abs(R.squadX - h.x) < 0.78) { h.passed = true; explodeBarrel(h); } }
      else if (h.kind === 'oak') { if (Math.abs(R.squadX - h.x) < h.halfLen + 0.06) { h.passed = true; shatterOak(h, false); } } /* v99(#55578): 못 깬 통에 부딫히면 보상 없이 깨짐 */
    }
    /* v160(44168): 지나간 오크통은 분대 뒤(z>1.1)에서 즉시 걷어 — 카메라 앞 우하단에 반투명 기사 원형 아이콘(+2) 잔상이 남지 않는다 */
    if (h.z > (h.kind === 'oak' ? 1.1 : 8)) { disposeHazard(h); R.hazards.splice(i, 1); }
  }
  // 연쇄 폭발 예약
  if (R.chain && R.chain.length) for (let i = R.chain.length - 1; i >= 0; i--) { const c = R.chain[i]; c.t -= dt; if (c.t <= 0) { R.chain.splice(i, 1); if (c.h && c.h.alive) { if (c.h.bomb) detonateBombBarrel(c.h); else explodeBarrel(c.h); } } }
  // 자동 사격 — 분대 실제 X 위치에서 최대 7줄기 분산 사격 + 무기별 탄 모양/색/속도/관통/폭발
  R.fireCd -= dt;
  if (R.fireCd <= 0) {
    const vis = R.weapon ? (RUSH_WEAPONS[R.weapon] || RUSH_BVIS._default) : RUSH_BVIS._default;
    const nSq = Math.max(1, Math.min(R.squadN, RUSH_SQUAD_CAP)); /* v120(#59502): ×배율 그대로 화력(줄기 외 추가 인원의 연사·데미지 배율)에 반영 — 48명 캡 제거 */
    /* v100(#55748): 분대 인원 ↔ 발사 줄기 1:1 — ×1→1줄 ×2→2줄 ×3→3줄 ×4→4줄 ×5→5줄, ×6+→최대 7줄(+OVERDRIVE 1줄, 최대 7) · 추가 인원은 줄기당 데미지·속도 배율 */
    /* v127: 발사 스펙 단일화(rushVolleySpec) — ×게이트 직후 연사 펄스(rushRateT)까지 여기서 반영 */
    const _vs = rushVolleySpec(R, vis);
    const cols = _vs.cols, streams = _vs.streams;
    const extra = _vs.extra, extraDmg = _vs.extraDmg, extraRate = _vs.extraRate, extraSpd = _vs.extraSpd;
    R.bulletStreams = streams;
    const _lvK = _vs.lvK, _wK = _vs.wK; /* v84: 레벨·무기 중첩마다 연사 폭발 성장 */
    const _odDmg = R.odT > 0 ? 1.25 : 1;
    R.fireCd = _vs.fireCd; /* v84: Lv.1 0.20s 단발(기존의 60%) → 성장 시 최소 0.04s */
    R.recoil = 1;
    /* v100(#55748): 각 병사 총구 위치(분대 대형 앞줄 멤버 0.8m 간격)에서 직접 발사 · 줄기별 앞뒤 0.14m 시차 */
    const _odOn = R.odT > 0;
    const _cTail = _odOn ? 0xffd23a : vis.col, _cHi = _odOn ? 0xfff6c8 : (vis.hi != null ? vis.hi : 0xffffff), _cRim = _odOn ? 0x6b3d00 : (vis.rim != null ? vis.rim : 0x222222);
    const per = vis.pellets || 1;
    const _gapX = _vs.gapX || RUSH_SQUAD_GAP_X; /* v135: 줄기가 10줄 넘으면 간격을 압축해 다리 안(±4.4m)에 유지 */
    const _pulseV = (R.evoPulseShot > 0); /* v150: 무기 진화 직후 첫 1발 강조 펄스 */
    for (let s = 0; s < streams; s++) {
      const _sc = s % cols;
      const ox = R.squadX + (_sc - (cols - 1) / 2) * _gapX;
      const zStag = (s % 4) * 0.14 + ((s * 0.23) % 0.1);
      const _v144vm = rush144VisForStream(R, s, vis); /* v144 — 정예 스트림은 손에 든 정예 무기, 아니면 진화 티어 무기 그대로 */
      /* v100(#55738): OVERDRIVE 탄환 = 슬림 발광 에너지 빔(odray) — 금빛/시안 번갈아, 흰 코어 + 은은한 발광 꼬리 */
      const _sTail = _odOn ? (s % 2 === 0 ? 0xffd23a : 0x7fe0ff) : _cTail;
      const _sRim = _odOn ? (s % 2 === 0 ? 0xff9a1e : 0x1e8ae0) : _cRim;
      for (let pi = 0; pi < per; pi++) {
        /* v181 병렬2: 발사마다 find 콜백 클로저 할당 → 인덱스 루프(GC 0) */
        let b = null; for (let _bi = 0; _bi < R.bullets.length; _bi++) { if (!R.bullets[_bi].alive) { b = R.bullets[_bi]; break; } }
        if (!b && R.bullets.length < R.bulletCap) { b = { alive: false, x: 0, z: 0 }; R.bullets.push(b); }
        if (!b) continue;
        b.alive = true; b.age = 0; b.ox = ox; b.x = ox + rnd(-0.03, 0.03); b.y = 1.02 + rnd(-0.04, 0.04); b.z = -0.85 - zStag + rnd(-0.02, 0.02); b.pz = b.z; /* v91(#54883): 캐릭터 앞 총구에서 출발 · v175: age(발사 후 경과) 로 직후 0.08s 팽창 펄스 */
        b.wid = R.weapon || null; b.kind = _odOn ? 'odray' : vis.kind; b.vmode = _v144vm.mode; b.vkey = _v144vm.key; b.col = _sTail; b.hi = _odOn ? 0xffffff : _cHi; b.rim = _sRim; /* v96: 2톤 — 무기색 테일 + 흰 코어 + 진한 림 (OD 슬림 발광 빔) */ b.spd = (vis.spd || 40) * extraSpd * RUSH_V177_BULLET_K; /* v177: 탄속 ×1.12 — 화면에 꽂히는 즉시 적중 */ b.ph = rnd(0, TAU); b.trail = vis.trail != null ? vis.trail : 0.1; b.weave = vis.weave || 0; b.wave = !!vis.wave;
        b.sk = 1 + Math.min(0.26, (R.wLv || 0) * 0.06) + Math.min(0.12, Math.max(0, ((R.wTier || 1) - 1)) * 0.04) + ((R.evoBoostShots > 0) ? 0.25 : 0) + Math.min(0.08, Math.max(0, ((R.lv || 1) - 1)) * 0.004); /* v120: 무기·레벨 강화마다 탄이 굵어진다 · v143: 티어·진화 첫 3발 1.25× */
        b.dmg = Math.round((vis.dmg || 1) * (1 + ((R.lv || 1) - 1) * 0.05) * (1 + (R.wLv || 0) * 0.12) * extraDmg * _odDmg * 10) / 10; b.hitR = vis.hitR || 0.62; b.pierce = vis.pierce != null ? vis.pierce : 0; b.splash = vis.splash || 0; b.life = vis.life != null ? vis.life : 3; b.hitIds = null; b._firstHit = null;
        b.kbK = vis.kbK || 1; b.freeze = vis.freeze || 0; b.chain = vis.chain || 0; b.chainR = vis.chainR || 0; b._chained = false; /* v84: 넉백·빙결·번개 사슬 */
        b.burn = vis.burn || 0; b.burnDps = vis.burnDps || 0; b.burnDmg = vis.burn ? Math.max(0.3, Math.round((b.dmg || 1) * (vis.burnDps || 0.3) * 10) / 10) : 0; /* v143: 화염 대검 화상 3초 */
        b.vx = per > 1 ? (pi - (per - 1) / 2) * (vis.spread || 0.12) * (vis.spd || 40) : 0;
        b.evoPulse = (_pulseV && s === 0 && pi === 0) ? 1 : 0; if (b.evoPulse) b.sk = (b.sk || 1) + 0.55; /* v150: 진화 첫 1발 굵은 강조 탄 */
      }
    }
    /* v99(#55578): 총구 머즐 플래시 — 발사 순간 짧고 쨍한 불꽃 콘(줄기마다) · v120(#59502): 무기 티어 색 그대로(기본 민트·연사 골드·레이저 바이올렛·화염 주황) + 큰 총구는 콘 확대 */
    { const _mc = _odOn ? 0xffc23a : (_cTail != null ? _cTail : 0xffb52a);
      const _mBig = streams > 2 || vis.kind === 'rocket' || vis.kind === 'beam' || vis.kind === 'crescent' || vis.kind === 'axe';
      for (let s = 0; s < Math.min(streams, RUSH_MUZZLE_MAX); s++) { const _sc2 = Math.floor(s * streams / Math.min(streams, RUSH_MUZZLE_MAX)) % cols; const mox = R.squadX + (_sc2 - (cols - 1) / 2) * _gapX; rushMuzzle(mox, 1.04, -0.76, _mc, _mBig); } }
    if (_pulseV) { R.evoPulseShot = 0; R.evoPulseT = 0.35; try { rush144Shock(R, R.squadX || 0, -0.55, { color: vis.col != null ? vis.col : 0xffffff, r0: 0.25, r1: 3.0, life: 0.32, opacity: 0.95 }); } catch (eP) {} }
    if (R.evoBoostShots > 0) R.evoBoostShots--;
    /* v143 — 번개 포격: 매 4발마다 낙뢰 기둥(전방 광역 번개) */
    if (vis.kind === 'thunder' && !_odOn) { R.thunderN = (R.thunderN || 0) + 1; if ((R.thunderN % (vis.boltEvery || 4)) === 0) rushThunderPillar(R, vis); }
    try { Sfx().rushShoot && Sfx().rushShoot(); } catch (e) {}
  }
  // 탄환 이동 · 성장 게이트 · 장애물 · 적 · 보스 충돌
  for (const b of R.bullets) {
    if (!b.alive) continue;
    b.age = (b.age || 0) + dt;   /* v175 병렬5: 발사 직후 0.08s 팽창 펄스·회전 트레일용 경과 시간 */
    b.pz = b.z; b.z -= (b.spd || 40) * dt;
    if (b.vx) b.x += b.vx * dt;
    else if (b.weave) b.x = b.ox + Math.sin(b.z * 0.22 + b.ph) * b.weave;
    else if (b.wave) b.x = b.ox + Math.sin(b.z * 0.16 + b.ph) * 0.18;
    if (b.life < 1e2) { b.life -= dt; if (b.life <= 0) { b.alive = false; continue; } }
    if (b.z < -90) { b.alive = false; continue; }
    /* v170(44476): 탄 꼬리 스프라이트/먼지 버스트 폐지 — 캡슐 트레이서 자체 발광이 궤적 담당 */
    // 1) 성장 게이트: 쏠수록 게이지가 차오르고, 다 차면 파란 +(뒤집힘)로 변신
    for (const g of R.gates) {
      if (g.passed) continue;
      for (let k = 0; k < 2; k++) {
        const pg = g.panes[k]; const ob = pg.obj;
        if (ob.kind !== 'grow' || ob.flipped) continue;
        const gx = pg.cx; /* v100(#55735): pg.x(미정의) → pg.cx — 실기기에서 성장형 게이트가 절대 뒤집히지 않던 NaN 판정 버그 완치(움직임은 rushGateLayout 이 cx 에 반영) */
        if (Math.abs(b.x - gx) < 1.0 && b.z <= g.z + 0.5 && b.pz >= g.z - 0.5) {
          b.alive = false; ob.charge = Math.min(ob.need, (ob.charge || 0) + 1); g.hitFlash = 0.14;
          /* v181 병렬2: 같은 프레임에 여러 줄기 탄이 꽂혀도 512×576 캔버스 재그리기·텍스처 업로드는 0.07초에 1회만(뒤집힘 순간은 즉시) */
          const _gdt = R.t - (pg._drawT == null ? -9 : pg._drawT);
          if (_gdt >= 0.07 && ob.charge < ob.need) { pg._drawT = R.t; pg.painter.draw('grow', ob.val, null, { charge: ob.charge / ob.need, flipped: false, moving: g.moving, gain: ob.gain }); } /* 뒤집힘 순간(charge>=need)은 아래에서 flipped 판으로 1회만 */
          const _gc = rushGrowCol(clamp(ob.charge / Math.max(1, ob.need), 0, 1));
          if (R.fx) R.fx.burst(gx, 1.25, g.z + 0.1, { color: _gc.hex, count: 2, speed: 1.6, up: 1.2, size: 0.2, life: 0.24, tex: 'star_01' }); /* v170(44476): 탄마다 충격파·별 폭발 → 작은 소프트 먼지 1회만 */
          try { Sfx().hit && Sfx().hit(false); } catch (e) {}
          if (ob.charge >= ob.need) {
            ob.flipped = true; pg.painter.draw('grow', ob.val, null, { flipped: true, charge: 1, moving: g.moving, gain: ob.gain });
            if (g.glowIM) { _RUSH181_TWC.setHex(0x63d8ff); g.glowIM.setColorAt(k, _RUSH181_TWC); g.glowIM.instanceColor.needsUpdate = true; } else if (pg.glow) pg.glow.material.color.setHex(0x63d8ff);
            if (g.wallMats && g.wallMats[k]) g.wallMats[k].color.setHex(0x2ea8ff); /* v99: 뒤집힌 성장 벽도 파랑으로 */
            try { if (g.capIM) { _RUSH181_CAPC.setHex(rush181Lighten(0x2ea8ff)); g.capIM.setColorAt(k, _RUSH181_CAPC); g.capIM.instanceColor.needsUpdate = true; } } catch (e) {}
            if (g.twinkles) for (let ti3 = 0; ti3 < g.twinkles.length; ti3++) if (g.twinkles[ti3].side === pg.side) g.twinkles[ti3].col = 0x63c7f5;
            arcadeFloat('뒤집기 성공! +' + (ob.gain != null ? ob.gain : ob.val + 1) + ' 게이트!', '#63d8ff', true);
            try { Sfx().gateGood && Sfx().gateGood(); } catch (e) {}
            if (R.fx) { rush144Shock(R, gx, g.z, { color: 0x63d8ff, r0: 0.4, r1: 3.4, life: 0.4, opacity: 0.95 }); R.fx.burst(gx, 1.4, g.z, { color: 0x7fe0ff, count: 22, speed: 4.0, up: 2.4, size: 0.34, life: 0.5, tex: 'star_01' }); }
            }
          break;
        }
      }
      if (!b.alive) break;
    }
    if (!b.alive) continue;
    // 2) 장애물(바리케이드 흡수/파괴 · 드럼통 폭발)
    for (const h of R.hazards) {
      if (!h.alive) continue;
      const _zr = h.kind === 'oak' ? (h.rad || 0.9) + 0.25 : 0.5;
      if (b.z > h.z + _zr || b.pz < h.z - _zr) continue;
      if (h.kind === 'barrier') {
        if (Math.abs(b.x - h.x) <= h.halfW + 0.08) {
          h.hp -= (b.dmg || 1); h.hitT = 0.12;
          if (R.fx) R.fx.burst(b.x, 0.9, h.z + 0.15, { color: 0xffd8a0, count: 4, speed: 2.2, up: 1.8, size: 0.2, life: 0.25, tex: 'star_01' });
          if (b.kind === 'beam' || b.kind === 'crescent') { /* 관통 검기·레이저는 장벽을 뚫고 계속 */ if (b.pierce > 0) b.pierce--; } else b.alive = false;
          if (h.hp <= 0) breakBarrier(h);
          break;
        }
      } else if (h.kind === 'barrel') {
        if (Math.abs(b.x - h.x) <= 0.55) { b.alive = false; explodeBarrel(h); break; }
      } else if (h.kind === 'oak') {
        /* v99(#55578): 가로 오크통 — HP를 깎고 흰 플래시·불꽃·나무 파편. 관통 무기는 계속 뚫는다 */
        if (Math.abs(b.x - h.x) <= h.halfLen + 0.05) {
          rushHitOak(h, b);
          if (b.splash) { b.alive = false; rushSplash(b); break; }
          if (b.pierce > 0) { b.pierce--; } else { b.alive = false; break; }
        }
      }
      if (!b.alive) break;
    }
    if (!b.alive) continue;
    // 2-B) v143 끝판 ×배수 보너스 벽 — 금화 블록에 맞으면 벽 HP 감소
    if (R.bonus && R.bonus.active && !R.bonus.resolved) { const B = R.bonus; if (b.z <= B.z + 0.55 && b.pz >= B.z - 0.55) { b.alive = false; rushHitBonusWall(R, b); continue; } }
    // 3) 적
    for (const e of R.enemies) {
      if (!e.alive) continue;
      if (b.hitIds && b.hitIds.indexOf(e) >= 0) continue;
      const _eh = RUSH_ENEMY_HIT[e.role] || RUSH_ENEMY_HIT.grunt; const _ehz = _eh.hz, _ehw = _eh.hw; /* v117: 확대 외형에 비례한 판정 */
      if (b.z > e.z + _ehz || b.pz < e.z - _ehz) continue;
      if (Math.abs(b.x - e.x) > (b.hitR || 0.62) + _ehw) continue;
      b._firstHit = e; rushHitEnemy(e, b);
      if (b.splash) { rushSplash(b); b.alive = false; break; }
      if (b.pierce > 0) { b.pierce--; if (!b.hitIds) b.hitIds = []; b.hitIds.push(e); }
      else { b.alive = false; break; }
    }
    if (!b.alive) continue;
    // 4) 보스
    if (R.boss && R.boss.alive) { const _bf = RUSH_BOSS_FRONT * (R.boss.phase >= 2 ? 1.08 : 1); if (b.z <= R.boss.z + _bf && b.pz >= R.boss.z - RUSH_BOSS_HALFZ && Math.abs(b.x - R.boss.x) < RUSH_BOSS_HALFX) { b.alive = false; rushHitBoss(b); } }
  }
  // 적 스폰 — v104(#56453): 초반 5~8마리 · 중후반 7~12마리 랩터 떼 + 트리케/스테고 탱커 · 파라사우롤로푸스 포자 마법사
  R.spawnT -= dt;
  if (R.spawnT <= 0 && R.traveled < cfg.length - 4) {
    /* 스폰 감쇠 0.24 → 0.62+ · 팩이 커진 만큼 간격을 보정해 초반 솔로 생존과 떼 밀도를 함께 지킨다 */
    /* v117(#58334·43710): 초반부터 빈 길 없이 떼가 이어지게 — 스폰 주기·팩 상향(활성 캡 80 유지) */
    const _spFreq = (cfg.enemyRate || 1) * ((prog < 0.3 ? 0.74 : 0.50) + 0.88 * prog + 0.07 * Math.min(9, (R.lv || 1) - (R.lv0 || 1)));
    R.spawnT = Math.max(0.18, 0.74 / Math.max(0.01, _spFreq));
    const _early = prog < 0.3;
    const _stagePack = Math.min(3, Math.floor((Math.max(1, R.stage || 1) - 1) / 5)); /* v135: 스테이지 5마다 무리 +1마리(최대 +3) */
    const _pack = (_early ? (6 + Math.floor(Math.random() * 4)) : (7 + Math.floor(Math.random() * 6))) + _stagePack; /* 6~9 / 7~12 (+스테이지 보너스) */
    const bruteP = Math.min(0.28, 0.07 + R.stage * 0.012 + prog * 0.11), scoutP = 0.24, casterP = R.stage >= 2 ? 0.15 : 0.05;
    const roll = Math.random();
    if (roll < bruteP) {
      const bx = rnd(-3.2, 3.2); const giant = Math.random() < Math.min(0.22, 0.06 + R.stage * 0.01); rushSpawnEnemy('brute', -30 - rnd(0, 4), bx, giant ? { elite: true } : null);
      const ng = _early ? (5 + Math.floor(Math.random() * 2)) : (7 + Math.floor(Math.random() * 3)); /* v117: 호위 랩터 5~6 / 7~9 — 총 6~7 / 8~10마리 */
      rushSpawnSwarm('grunt', ng, { z: -32 - rnd(0, 2) });
    } else if (roll < bruteP + scoutP) {
      /* 스피드 랩터 정찰대 — 떼로 질주 */
      rushSpawnSwarm('scout', _pack, { z: -27 });
    } else if (roll < bruteP + scoutP + casterP) {
      /* 파라사우롤로푸스 음파 마법사 — 뒤에서 멈춰 서서 음파탄을 쏜다 */
      const n = 1 + (R.stage >= 2 && Math.random() < 0.4 ? 1 : 0) + (R.stage >= 5 && Math.random() < 0.35 ? 1 : 0);
      for (let k = 0; k < n; k++) rushSpawnEnemy('caster', -27 - k * 3.2 - rnd(0, 2), clamp(rnd(-3.6, 3.6), -4.4, 4.4));
      rushSpawnSwarm('grunt', _early ? (5 + Math.floor(Math.random() * 2)) : (6 + Math.floor(Math.random() * 3)), { z: -31 }); /* v117: 초반 5~6 / 후반 6~8마리 떼 */
    } else {
      const role = (R.stage >= 3 && prog > 0.45 && Math.random() < 0.18) ? 'scout' : 'grunt';
      rushSpawnSwarm(role, _pack, { z: -30 });
    }
  }
  /* v173(#71518): 근접 돌진 미니 웨이브 타이머 — 8초 간격(진행도에 따라 5.2초)으로 가까운 거리에서 4마리 돌진 */
  if (R.v173RushT == null) R.v173RushT = RUSH_V173_RUSH_INT;
  R.v173RushT -= dt;
  if (R.v173RushT <= 0) {
    const _mw = rushV173MiniWave(R);
    const _iv = Math.max(RUSH_V173_RUSH_MIN_INT, RUSH_V173_RUSH_INT - (R.progress || 0) * 3.5);
    R.v173RushT = _mw > 0 ? _iv : 1.5;
  }
  // 적 이동 · 돌진 · 침투
  for (const e of R.enemies) {
    if (!e.alive) continue;
    /* v143 — 화염 대검 화상 3초(0.5초마다 0.3× 피해) */
    if (e.burnT > 0) { e.burnT -= dt; e.burnTick = (e.burnTick == null ? 0.5 : e.burnTick) - dt; if (e.burnTick <= 0) { e.burnTick = 0.5; const bd = e.burnDmg || 0.5; e.hp -= bd; e.hitT = 0.08; if (R.fx) R.fx.burst(e.x, 1.0, e.z, { color: 0xff8a3c, count: 3, speed: 1.6, up: 1.8, size: 0.18, life: 0.28, tex: 'flame_02' }); if (e.hp <= 0) { rushKillEnemy(e, 0, 0xff8a3c); continue; } } }
    if (e.role === 'brute') {
      if (e.chargeT > 0) e.chargeT -= dt;
      else if (!e.charged && e.z > -16) {
        e.charged = true; e.chargeT = 1.5; e.hitT = 0.12;
        if (e.ep) { e.ep.flashT = 0.16; for (const mm of e.ep.mats) if (mm.emissive) { mm.emissive.setHex(e.ep.dino ? 0xff3a18 : 0xff5a2a); mm.emissiveIntensity = e.ep.dino ? 0.34 : 1.4; } svPlay(e.ep, 'atk', 1.8, true); }
        if (R.fx) rush144Shock(R, e.x, e.z, { color: 0xff8a2e, r0: 0.2, r1: 1.6, life: 0.3, opacity: 0.9 });
      }
    }
    const kb = e.kb || 0; if (kb) { e.kb = kb * Math.max(0, 1 - dt * RUSH_V177_KB_DECAY); if (Math.abs(e.kb) < 0.05) e.kb = 0; }
    if (e.role === 'caster') {
      /* 원거리 저격수: -15 부근에 정지 사격 · 분대 앞으로 마력탄 발사 */
      if (e.slowT > 0) e.slowT = Math.max(0, e.slowT - dt);
      if (e.z < -15) e.z += ((e.spd + scroll * 0.55) * ((e.slowT > 0) ? 0.42 : 1)) * dt;
      e.shotCd -= dt;
      if (e.shotCd <= 0 && e.z > -34) {
        e.shotCd = Math.max(1.2, 2.25 + (R.stage <= 1 ? 0.95 : R.stage === 2 ? 0.45 : 0) - R.stage * 0.03); /* v79: S.1 3.17s · S.2 2.64s · S.3+ 2.16s~ (발사 빈도 완화) */
        let sh = null; { const _sa = (R.shots || (R.shots = [])); for (let _si = 0; _si < _sa.length; _si++) { if (!_sa[_si].alive) { sh = _sa[_si]; break; } } }
        if (!sh) { sh = { alive: false, x: 0, z: 0, tx: 0, tz: 0, t: 0, steal: e.steal || 2, col: 0xb06cff }; R.shots.push(sh); }
        sh.alive = true; sh.t = 0; sh.x = e.x; sh.z = e.z; sh.tx = clamp(R.squadX + rnd(-1.0, 1.0), -4.4, 4.4); sh.tz = 0.3; sh.steal = e.steal || 2; sh.hitR = 0.7; sh.from = e;
        if (R.fx) { rush144Shock(R, e.x, e.z, { color: 0x9d6bff, r0: 0.25, r1: 1.9, life: 0.3, opacity: 0.95 }); R.fx.burst(e.x, 1.15, e.z, { color: 0xc4a1ff, count: 6, speed: 1.6, up: 1.2, size: 0.22, life: 0.22, tex: 'star_01' }); } /* v172: 분홍 → 보랏빛 마력 결정 파편 */
        if (e.ep) svPlay(e.ep, 'cast', 1.5, true);
      }
    } else {
      if (e.slowT > 0) e.slowT = Math.max(0, e.slowT - dt);
      const _sl = (e.slowT > 0) ? 0.42 : 1; /* v84: 빙결 둔화 42% 속도 */
      e.z += (e.spd * _sl * (e.chargeT > 0 ? 2.2 : 1) + (e.kb || 0) * 1.0 + scroll * (e.role === 'scout' ? 0.2 : 0.35)) * dt;
      if (e.role === 'scout') e.x = clamp(e.x + Math.sin(t * 7 + (e.ph || 0)) * 1.7 * dt, -4.5, 4.5);
      /* v143 — 웨이브 적은 앞줄(z=-5)에서 밀어붙이며 멈춘다: 2.5초 안에 쏴서 뚫어야 통과 */
      if (e.waveId && e.z > -5.0) e.z = -5.0;
    }
    if (e.z > -0.3) {
      e.alive = false; const st = e.steal || 1;
      if (e.ep) { const pl = e.ep; pl.dying = true; pl.dieT = 0.3; svPlay(pl, 'die', 1.7, true); }
      rushHurtPlayer(st, '적 접촉! ' + (e.role === 'brute' ? '중형 공룡' : (e.role === 'caster' ? '음파 공룡' : '랩터')) + ' 침투', { shake: 0.34 });
      if (R.squadN <= 0) return;
    }
  }
  /* v143 — 웨이브 적 줄 판정(2.5초 내 전멸 → +2 분대 · 실패 시 남은 마리만큼 −1) */
  if (R.wave) { rushWaveTick(R, dt); if (R.over) return; }
  // 원거리 저격수 마력탄 — v56(기준표 §14-2): 진홍/마젠타 혜성
  if (R.shots && R.shots.length) {
    for (const sh of R.shots) {
      if (!sh.alive) continue; sh.t += dt;
      const spd = 8.2 * (R.stage <= 1 ? 0.78 : R.stage === 2 ? 0.9 : 1); /* v79(#54052·43451): S.1 탄속 완화 8.2 → 6.4 */
      const dx = sh.tx - sh.x, dz = sh.tz - sh.z; const dd = Math.hypot(dx, dz) || 1;
      const ux = dx / dd, uz = dz / dd; sh.dirX = ux; sh.dirZ = uz;
      if (dd <= spd * dt + 0.4) {
        sh.alive = false;
        /* v79(#54052·43451): 피격 판정 반경 hitR 0.7× 타이트화 — 착탄 지점과 '현재 분대 중심' 거리가 0.7 이내일 때만 피격(피하면 빗나감) */
        const _hitR = sh.hitR != null ? sh.hitR : 0.7;
        if (Math.abs((R.squadX || 0) - sh.tx) <= _hitR) {
          if (R.fx) { rush144Shock(R, sh.tx, 0.3, { color: 0x9d6bff, r0: 0.3, r1: 2.1, life: 0.32, opacity: 0.95 }); R.fx.burst(sh.tx, 1.0, 0.3, { color: 0xffc46b, count: 14, speed: 3.2, up: 2.6, size: 0.28, life: 0.4, tex: 'star_01' }); R.fx.burst(sh.tx, 1.0, 0.3, { color: 0xc4a1ff, count: 8, speed: 2.2, up: 2.0, size: 0.22, life: 0.3, tex: 'glow' }); }
          rushHurtPlayer(sh.steal || 2, '마력탄 피격!', { shake: 0.45 });
          if (R.squadN <= 0) return;
        } else {
          if (R.fx) { rush144Shock(R, sh.tx, 0.25, { color: 0xb794ff, r0: 0.12, r1: 0.95, life: 0.22, opacity: 0.7 }); R.fx.burst(sh.tx, 0.95, 0.3, { color: 0xc4a1ff, count: 5, speed: 1.8, up: 1.4, size: 0.2, life: 0.26, tex: 'star_01' }); }
          arcadeFloat('빗나감!', '#BFE9FF', false);
        }
        continue;
      }
      sh.x += ux * spd * dt; sh.z += uz * spd * dt;
      if (R.fx && Math.random() < 0.6) R.fx.burst(sh.x - ux * 0.35, 1.05, sh.z - uz * 0.35, { color: Math.random() < 0.3 ? 0xffc46b : 0x9d6bff, count: 1, speed: 0.2, up: 0.12, size: 0.22, life: 0.2, tex: 'star_01' }); /* v172: 분홍 잔상 → 보랏빛·금빛 파편 */
    }
    // 마력탄 메시 풀 (v172: 보랏빛 마력 결정 파편 + 금빛 심 + 가는 꼬리 + 노면 그림자)
    if (R.shotPool) {
      let si = 0;
      for (const sh of R.shots) {
        if (!sh.alive) continue; const q = R.shotPool[si++]; if (!q) break;
        const ux = sh.dirX || 0, uz = sh.dirZ != null ? sh.dirZ : -1;
        q.grp.visible = true; q.grp.position.set(sh.x, 1.14 + Math.sin(sh.t * 16) * 0.06, sh.z);
        q.grp.rotation.y = Math.atan2(ux, uz);
        /* v79(#54052·43451): 슬림화 0.55× (그림자 동반) · v172(44626): 분홍 느낌표 폐지 → 보랏빛 결정 파편 다트 */
        const sc = 0.55 * (1 + 0.08 * Math.sin(sh.t * 22)); q.grp.scale.set(sc, sc, sc);
        if (q.shadow) { q.shadow.visible = true; q.shadow.position.set(sh.x, 0.075, sh.z); const near = clamp(1 - Math.max(0, sh.z) / 40, 0.55, 1) * 0.55; q.shadow.scale.set(near, near * 1.35, 1); }
      }
      for (let k = si; k < R.shotPool.length; k++) { const q = R.shotPool[k]; if (q.grp.visible) q.grp.visible = false; if (q.shadow && q.shadow.visible) q.shadow.visible = false; }
      R.shotsShown = si;
    }
  }
  // 보스 등장 + 전투
  if (cfg.boss && !R.bossSpawned && R.traveled >= cfg.length - 24) {
    R.bossSpawned = true; R.bossWarnT = 1.5;
    /* v51(기준표 §7-C): 보스 HP = 예상 분대 DPS × 12~18초 — 15초 전후 쫄깃한 보스전 */
    const _dps = rushSquadDps(R); const _secs = clamp(13 + (R.stage % 4), 12, 18) * 0.88 * (1 + Math.max(0, (R.stage | 0) - 1) * RUSH_V163_BOSS_STAGE_SEC_K); const _bhp = Math.max(40, Math.round(_dps * _secs)); /* v163(44263): 스테이지별 보스 HP +20%/S */
    R.bossDps = _dps; R.bossSecs = _secs; R.bossBiomeKey = R.biome ? R.biome.key : null;
    R.boss = { alive: true, hp: _bhp, maxHp: _bhp, x: 0, z: -27, spd: 0.95 + R.stage * 0.02, phase: 1, waveT: 4.5, flashT: 0, chargeT: 0, spawnTime: null, warning: false, lastQ: 4, patCd: 1.8, patIdx: 0, pat: null }; /* v108: 2패턴 교대 상태 */
    /* v100(#55693): 거대 보스 체구 균일 4.2× — x=y=z 1:1:1 비율 유지(찌그러짐 0) · 졸개 떼는 좌우로 퍼져 몰려온다 */
    R.bossGroup.visible = true; R.bossGroup.position.set(0, 0, -27); R.bossGroup.scale.setScalar(RUSH_BOSS_SCALE);
    /* v100(#55629·#55693): 초기 졸개 20마리 — 보스 좌우(|x| 2.35~4.0m)에 반반으로 퍼져 몰려오게(가슴 위 HP 바 뭉침 0) */
    for (let k = 0; k < 24; k++) { const role = (k % 5 === 4) ? 'scout' : 'grunt'; const sd = (k % 2) ? 1 : -1; const rk = Math.floor(k / 2); const bx = clamp(sd * (2.55 + (rk % 5) * 0.42), -4.35, 4.35); rushSpawnEnemy(role, -33.0 - Math.floor(rk / 5) * 2.0 - rnd(0, 1.0), bx); }
    arcadeFloat('레드 데몬 등장!', '#ffe033', true);
    rushPop('RED DEMON!', '거대 보스 등장', 'crit');
    if (R.fx) { rush144Shock(R, 0, -30, { color: 0xff5a4a, r0: 1, r1: 9, life: 0.9, opacity: 1 }); R.fx.burst(0, 1.5, -30, { color: 0xff5a4a, count: 30, speed: 5, up: 4, size: 0.4, life: 0.8, tex: 'flare_01' }); }
    try { Sfx().roar && Sfx().roar(); } catch (e) {}
    try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('boss', { src: 'rush.bossAppear' }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([40, 40, 80]); } catch (e) {}
  }
  if (R.bossWarnT > 0) R.bossWarnT -= dt;
  if (R.boss && R.boss.alive) {
    /* v99(#55598): 보스 뒤로 졸개 무리가 끊이지 않고 몰려온다 */
    if (R.bossEscortT == null) R.bossEscortT = 0.6;
    R.bossEscortT -= dt;
    if (R.bossEscortT <= 0) { R.bossEscortT = 1.0; if (rushAliveN(R.enemies) < (R.escortCap || RUSH_V173_ESCORT_CAP)) { const _open = R.boss.x > 0.4 ? -1 : R.boss.x < -0.4 ? 1 : (Math.random() < 0.5 ? -1 : 1); for (let k = 0; k < 3; k++) { const sd = (k === 0) ? _open : (k === 1 ? -_open : (Math.random() < 0.5 ? -1 : 1)); const bx = clamp(sd * rnd(2.35, 4.25), -4.35, 4.35); rushSpawnEnemy(k === 2 ? 'scout' : 'grunt', R.boss.z - 3.0 - k * 1.5 - rnd(0, 1.0), bx); } } } /* v100(#55704): 1.45s·2마리 → 1.0s·3마리 · 최대 48마리 — 보스 좌우로 넉넉한 졸개 떼 */
    if (R.boss.phase === 1 && R.boss.hp <= R.boss.maxHp * 0.5) {
      R.boss.phase = 2; R.boss.waveT = 2.5;
      if (R.bossGroup) R.bossGroup.scale.setScalar(RUSH_BOSS_SCALE * 1.1); /* v100(#55693): 2페이즈도 균일 확대 */
      if (R.fx) { rush144Shock(R, R.boss.x, R.boss.z, { color: 0xff5a4a, r0: 0.6, r1: 7.0, life: 0.6, opacity: 1 }); R.fx.burst(R.boss.x, 1.8, R.boss.z, { color: 0xff6a4a, count: 40, speed: 5.2, up: 3.0, size: 0.42, life: 0.8, tex: 'flare_01' }); }
      try { Sfx().roar && Sfx().roar(); } catch (e) {}
      try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('boss', { src: 'rush.bossRage' }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([40, 30, 70]); } catch (e) {}
    }
    if (R.boss.phase >= 2) {
      R.boss.waveT -= dt;
      if (R.boss.waveT <= 0) { R.boss.waveT = 2.6; for (let k = 0; k < 8; k++) { const role = k % 2 ? 'grunt' : 'scout'; const sd = k < 4 ? -1 : 1; const bx = clamp(sd * (2.55 + (k % 4) * 0.55), -4.35, 4.35); rushSpawnEnemy(role, R.boss.z - 5.0 - (k % 4) * 1.2, bx); } arcadeFloat('랩터 떼 소환!', '#ffb24a', false); } /* v100(#55704): 4→6마리 좌우 플랭크 */
    }
    /* v108(#56344): T-Rex 2패턴 교대 — ① 돌진(!) ② 바닥 강타 충격파(! 원형 예고) · 회피 성공 시 민트 POP '+20코인' */
    if (R.boss.patCd == null) R.boss.patCd = 1.8;
    if (!R.boss.pat) {
      if (R.boss.z < RUSH_BOSS_HOLD_Z) R.boss.z = Math.min(RUSH_BOSS_HOLD_Z, R.boss.z + R.boss.spd * dt);
      R.boss.x += (0 - R.boss.x) * Math.min(1, dt * 2.4);
      R.boss.patCd -= dt;
      if (R.boss.patCd <= 0 && R.boss.z >= RUSH_BOSS_HOLD_Z - 1.0) rushStartBossPattern(R, R.boss);
    } else {
      rushUpdateBossPattern(R, R.boss, dt);
      if (R.over) return;
    }
    R.bossGroup.position.x = R.boss.x; R.bossGroup.position.z = R.boss.z; R.bossGroup.position.y = rush182Tier() >= 2 ? 0 : Math.abs(Math.sin(t * 2.8)) * 0.09; if (R.bossMixer) { if (!rush182Mobile()) R.bossMixer.update(dt); else { R._bossAnimAcc = (R._bossAnimAcc || 0) + dt; if (R._bossAnimAcc >= RUSH_V182_ENEMY_ANIM_STEP) { R.bossMixer.update(R._bossAnimAcc); R._bossAnimAcc = 0; } } } /* v182: 모바일 보스 mixer 10Hz */
    if (R.bossRun) { try { R.bossRun.timeScale = R.boss.pat ? ((R.boss.pat.type === 'charge' && R.boss.pat.phase === 'dash') ? 2.1 : 0.5) : (R.boss.phase >= 2 ? 1.35 : 1.0); } catch (e) {} }
    R.bossGroup.rotation.z = R.boss.flashT > 0 ? Math.sin(R.boss.flashT * 90) * 0.05 : 0;
    R.boss.flashT = Math.max(0, (R.boss.flashT || 0) - dt);
  }
  // 리더 펫 · 카메라(속도감 FOV/후퇴) · FX
  if (R.leader) {
    const _rc = (R.recoil || 0) * 0.16; /* v84: 발사 반동 */
    if (R.leader.isHero) { const hop = Math.abs(Math.sin(t * 10)) * 0.08; R.leader.group.position.set(R.squadX, hop, 0.7 + _rc); R.leader.group.rotation.y = Math.PI; R.leader.play('Running_A', 1.12); R.leader.update(dt); if (R.leader._rushW && R.leader._rushW.userData && R.leader._rushW.userData.orb) R.leader._rushW.userData.orb.scale.setScalar(1 + 0.12 * Math.sin(t * 10)); }
    else { const hop = Math.abs(Math.sin(t * 10)) * 0.16; R.leader.group.position.set(R.squadX, hop, 0.6 + _rc); R.leader.group.rotation.y = Math.PI; R.leader.setState('run'); R.leader.play('run', { timeScale: 1.3 }); R.leader.update(dt); }
    /* v56(기준표 §14-3): 무적 깜빡임 + 붉은 무적 링 · 무기 티어 오라 */
    R.leader.group.visible = !((R.invulnT || 0) > 0 && (Math.floor(R.invulnT * 14) % 2) === 0);
    /* v146(#65537): 발밑 노란 평면 링 제거 — 43993 실기기 스샷에서 "노란 원판"으로 보이던 리더 링을 항상 숨긴다 */
    if (R.leaderRing) { R.leaderRing.visible = false; }
    if (R.invulnRing) { const on = (R.invulnT || 0) > 0; R.invulnRing.visible = on; if (on) { R.invulnRing.position.set(R.squadX, 0.1, 0.7); const rs = 1 + 0.1 * Math.sin(t * 22); R.invulnRing.scale.set(rs, rs, rs); R.invulnRing.material.opacity = 0.5 + 0.35 * Math.sin(t * 26); } }
    if (R.weaponAura) { const wp = R.weapon ? RUSH_WEAPONS[R.weapon] : null; R.weaponAura.visible = !!wp; if (wp) { R.weaponAura.position.set(R.squadX, 0.95 + Math.abs(Math.sin(t * 10)) * 0.08, 0.7); const ws = 1.03 + 0.09 * Math.sin(t * 8); R.weaponAura.scale.set(ws, ws, ws); } }
  }
  /* v143 — 위기 연출: 분대 20% 이하(최대 2명 & 성장 후) 붉은 비네트 0.6Hz 펄스 + '위기!' 배지 · 최후의 1인 슬로우/줌(예외) */
  const _crisis = R.squadN > 0 && R.squadN <= 2 && (R.bestSquad || 0) >= 4;
  R.crisisK = _crisis ? 1 : 0;
  if (_crisis) {
    if (R.squadN === 1 && (R.bestSquad || 0) >= 6 && R.t - (R.lastStandT == null ? -99 : R.lastStandT) > 10) {
      R.lastStandT = R.t; R.lastStandSlowT = 0.8; R.lastStandZoomT = 0.8;
      arcadeFloat('마지막 한 명!', '#ff5a5a', true); try { rushPop('LAST ONE!', '마지막 한 명!', 'crit', R.squadX, 2.0, 0.5); } catch (e) {}
      try { Sfx().hurt && Sfx().hurt(); } catch (e) {}
      try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([26, 30, 26]); } catch (e) {}
    }
    if (R.t - (R.crisisBannerT == null ? -99 : R.crisisBannerT) > 3) { R.crisisBannerT = R.t; try { rush143Badge(R, 'crisis', '위기! 남은 분대 ' + R.squadN); } catch (e) {} try { Sfx().heartbeat && Sfx().heartbeat(); } catch (e) {} }
  }
  if (R.lastStandSlowT > 0) { R.lastStandSlowT = Math.max(0, R.lastStandSlowT - rdt); dt *= 0.55; }
  if (R.lastStandZoomT > 0) R.lastStandZoomT = Math.max(0, R.lastStandZoomT - rdt);
  /* v96(#55392): 근접 적(z > -6.5m)·마력탄 임박 위기 피드백 — 짧고 얇은 미세 쉐이크 + 붉은 테두리 비네트(투명도 ≤0.28) */
  let _danger = 0;
  for (const e of R.enemies) { if (!e.alive) continue; if (e.z > -9.2) { const k = clamp((e.z + 9.2) / 2.7, 0, 1); if (k > _danger) _danger = k; } }
  if (R.shots) for (const sh of R.shots) { if (sh.alive && sh.z > -5.0) { const k = clamp((sh.z + 5.0) / 3.4, 0, 1); if (k > _danger) _danger = k; } }
  R.danger = _danger;
  if (_danger > 0.02 && (R.invulnT || 0) <= 0) {
    /* v98(#55516): 위기 근접 연속 쉐이크 제거 — 붉은 비네트만 */
    const _rv = RUSH_RED_CAP * _danger * (0.68 + 0.32 * Math.sin(t * 14));
    if (R.redFlash < _rv) R.redFlash = _rv;
  }
  if (R.shake > 0) R.shake = Math.max(0, R.shake - dt * 3.6);
  if (R.recoil > 0) R.recoil = Math.max(0, R.recoil - dt * 9);
  R.comboPunch = 0; R.fovKick = 0; /* v98(#55516): 콤보 펀치 z 푸시인·FOV 킥 제거 */
  /* v143 — 러시 쉐이크 예외 1건: 압박 장벽 0.05 (일반 피격은 0.03 유지) */
  const rsh = Math.min((R.pressHitT > 0) ? 0.05 : RUSH_SHAKE_MAX, R.shake || 0);
  /* v51(기준표 §1): 보스 조우 시 카메라가 부드럽게 뒤로 빠져 거대 보스 전신이 화면 안에 */
  const _bkWant = (R.boss && R.boss.alive) ? 1 : 0;
  R.bossCam = (R.bossCam || 0) + (_bkWant - (R.bossCam || 0)) * Math.min(1, dt * 2.6);
  const _bk = R.bossCam || 0;
  /* v98(#55516): 카메라 바위처럼 고정 — 진행도·콤보에 따른 y/z 이동·FOV 출렁임 전부 제거(보스 프레이밍만 유지). 속도감은 스크롤·바닥·속도선이 낸다 */
  /* v99(#55598): 거대 보스 프레이밍 — 카메라를 앞·아래로 당겨 거구가 화면을 꽉 채우되, 보스가 가까워질수록 살짝 물러나 머리가 상단 HP 바 아래에 머문다 */
  const _bz = (R.boss && R.boss.alive) ? clamp((R.boss.z + 12) / 8, 0, 1) : 0;
  R.cam.position.y = lerp(R.cam.position.y, 10.0 - 0.4 * _bk + 1.2 * _bk * _bz, Math.min(1, dt * 3));
  R.cam.position.z = lerp(R.cam.position.z, 12.0 + 3.2 * _bk + 2.6 * _bk * _bz, Math.min(1, dt * 3));
  R.cam.position.x = lerp(R.cam.position.x, R.squadX * 0.42 + (R.boss && R.boss.alive ? (R.boss.x - R.squadX) * 0.18 : 0) * _bk, Math.min(1, dt * RUSH_V177_CAM_X_K)) + (Math.random() - 0.5) * rsh * 1.4;
  R.cam.lookAt(R.squadX * 0.32 + (R.boss && R.boss.alive ? (R.boss.x - R.squadX) * 0.22 : 0) * _bk, 0.0 + 4.2 * _bk + 1.0 * _bk * _bz + (Math.random() - 0.5) * rsh * 0.6, -16.0 - 0.5 * _bk);
  const asp = window.innerWidth / window.innerHeight;
  const baseFov = asp < 0.85 ? 60 : 51;
  /* v143 — 카메라 줌 예외 2건(진화 0.25s 6% · 최후의 1인 0.8s 8%)만 허용, 일반 피격 줌 0 유지 */
  const _zoomPct = (R.evoZoomT > 0 ? 0.06 * clamp(R.evoZoomT / 0.25, 0, 1) : 0) + (R.lastStandZoomT > 0 ? 0.08 * clamp(R.lastStandZoomT / 0.8, 0, 1) : 0);
  /* v171(44595): OVERDRIVE 펀치 — FOV +6° 부드러운 lerp + 화면 가장자리 스피드 라인 오버레이 */
  const _odWant = (R.odT > 0) ? 1 : 0;
  R.odCam = (R.odCam || 0) + (_odWant - (R.odCam || 0)) * Math.min(1, dt * 4.5);
  R.cam.fov = baseFov * (1 - _zoomPct) + RUSH_V171_OD_FOV * (R.odCam || 0);
  R.cam.aspect = asp; R.cam.updateProjectionMatrix();
  try {
    if (!R.odSpeedEl) R.odSpeedEl = rushV171OdOverlayEnsure();
    if (R.odSpeedEl) { const _odOp = (R.odCam || 0) * (0.42 + 0.10 * Math.sin(t * 16)); const _odS = _odOp < 0.01 ? '0' : _odOp.toFixed(2); if (R.odSpeedEl.style.opacity !== _odS) R.odSpeedEl.style.opacity = _odS; }
  } catch (e) {}
  if (R.fx) R.fx.update(dt); /* v144 VFX(충격파·번개·파편·궁극기)는 v143-skills tick → CPL.V144VFX.update 로 매 프레임 진행 */
  rushComboSync(R, dt); /* v111(#43659): 콤보 배지 구간 색·1.22× 탄성 펀치·토스트 우측 분리 동기화 */
  updateRushInstances(dt);
  try { rush143HudSync(R); } catch (e) {}
  // 클리어 판정 — v100(#55629): 보스 격파 코인 분수·슬로모션 여운(finishDelay)이 끝난 뒤 결과 카드
  if (R.traveled >= cfg.length && (!cfg.boss || R.bossDead) && !(R.finishDelay > 0)) finishRush(true);
  if (!cfg.boss && R.traveled >= cfg.length) finishRush(true);
}
/* v100(#55629): 보스 격파 3D 코인 분수 파도 — 보스 위치에서 금화가 하늘로 솟아 2~3파도로 쏟아진다 */
function spawnRushCoinWave(R, n){
  if (!R || !R.coinPool || !R.boss) return 0;
  let spawned = 0; const bx = R.boss.x, bz = R.boss.z;
  for (let i = 0; i < R.coinPool.length && spawned < n; i++) {
    const c = R.coinPool[i]; if (c.alive) continue;
    const ang = rnd(-1.15, 1.15); const sp = rnd(3.6, 7.6);
    c.alive = true; c.t = 0; c.life = rnd(1.35, 1.9);
    c.x = bx + rnd(-2.0, 2.0); c.y = rnd(1.0, 3.4); c.z = bz + rnd(-0.8, 1.8);
    c.vx = Math.sin(ang) * sp * 0.9; c.vy = rnd(9.5, 14.5); c.vz = Math.cos(ang) * sp * 0.45 + 3.4;
    c.spin = rnd(5, 11); c.ph = rnd(0, 6.28); c.sc = rnd(0.95, 1.4);
    c.m.visible = true; c.m.position.set(c.x, c.y, c.z); spawned++;
  }
  return spawned;
}
function killRushBoss(){
  const R = AR.rush; if (!R.boss || !R.boss.alive) return; R.boss.alive = false; R.bossDead = true; R.score += 200; R.bossGroup.visible = false;
  R.boss.pat = null; try { rushBossTeleHide(R); } catch (e) {}
  R.hitstop = Math.max(R.hitstop || 0, 0.30); /* v84: 묵직한 처치 히트스톱 */
  /* v100(#55629): 보스 격파 피니시 — 짧은 슬로모션(0.5s) + 3D 코인 분수 2파도 + 축하 버스트, 1.05초 여운 뒤 결과 카드 */
  R.slowT = 0.5; R.finishDelay = 1.05; R.invulnT = Math.max(R.invulnT || 0, 2.0);
  R.gateFlash = Math.max(R.gateFlash || 0, 0.7); R.gateFlashCol = '#ffd23a';
  try { spawnRushCoinWave(R, 26); R.coinWaveT = 0.26; R.coinWaveN = 14; } catch (e) {}
  try { if (D.V96 && D.V96.confetti) D.V96.confetti(document.getElementById('arcadePlay') || document.body, 40, ['#FFD23A', '#FFF3A8', '#FF9A3C', '#FFFFFF']); } catch (e) {}
  arcadeFloat('BOSS 격파!! +200', '#ffe033', true);
  rushPop('BOSS 격파!', '+200', 'crit');
  try { if (R.bossTeleRing) R.bossTeleRing.visible = false; } catch (e) {}
  if (R.fx) {
    rush144Shock(R, R.boss.x, R.boss.z, { color: 0xfff3a8, r0: 0.6, r1: 10.5, life: 0.9, opacity: 1 });
    rush144Shock(R, R.boss.x, R.boss.z, { color: 0xffb24a, r0: 0.3, r1: 6.5, life: 0.6, opacity: 0.95 });
    for (let k = 0; k < 7; k++) setTimeout(() => { try { if (R.fx) { const bx2 = R.boss.x + rnd(-1.6, 1.6), bz2 = R.boss.z + rnd(-1.0, 1.0); R.fx.burst(bx2, 1.6 + Math.random() * 1.6, bz2, { color: k % 2 ? 0xffe066 : 0xffb24a, count: 28, speed: 5.4, up: 5.6, size: 0.46, life: 1.05, tex: 'star_01' }); rush144Shock(R, bx2, bz2, { color: 0xffe066, r0: 0.5, r1: 6.0, life: 0.5, opacity: 0.95 }); R.fx.burst(bx2, 1.2, bz2, { color: 0xffffff, count: 12, speed: 3.2, up: 3.5, size: 0.36, life: 0.7, tex: 'glow' }); } } catch (e) {} }, k * 110);
    /* v84: 코인 분수 — 처치 지점에서 금화가 하늘로 솟구쳐 쏟아진다 */
    for (let k = 0; k < 10; k++) setTimeout(() => { try { if (R.fx) R.fx.burst(R.boss.x + rnd(-1.2, 1.2), 2.0, R.boss.z + rnd(-0.8, 0.8), { color: 0xffd23a, count: 10, speed: 4.4, up: 9.5, size: 0.42, life: 1.35, tex: 'circle_03', grav: 14 }); } catch (e) {} }, 200 + k * 95);
  }
  /* v88: 거대 코인 폭발 — 코인 분수 2배 + 황금 충격파 */
  if (R.odT > 0) R.odCoins = (R.odCoins || 0) + 30;
  if (R.fx) { for (let k = 0; k < 14; k++) setTimeout(() => { try { if (R.fx) R.fx.burst((R.boss ? R.boss.x : 0) + rnd(-2.2, 2.2), 2.2, (R.boss ? R.boss.z : -10) + rnd(-1.4, 1.4), { color: 0xffe066, count: 14, speed: 5.6, up: 10.5, size: 0.48, life: 1.45, tex: 'circle_03', grav: 15 }); } catch (e) {} }, 250 + k * 80); }
  /* v127: 보스 격파 순간 배너 4중 겹침 정리 — V96 중앙 배너·FX 'JACKPOT!'·월드 코인 숫자 3개 제거, BOSS 격파 POP + 상단 토스트 1개만 */
  try { Sfx().victory && Sfx().victory(); Sfx().jingleJackpot && Sfx().jingleJackpot(); } catch (e) {}
  try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('boss', { src: 'rush.bossKill', shake: 6.5, shakeMs: 200, flash: '#ffe066', flashOp: 0.2, hitstop: 30 }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([50, 30, 110]); } catch (e) {}
}
function finishRush(won){
  const R = AR.rush; if (R.over) return;
  /* v143 — 부활 1회: 탈락 직후 분대 3명으로 즉시 재개(같은 스테이지 · 스테이지당 1회) */
  if (!won && (R.reviveLeft || 0) > 0) {
    R.reviveLeft--; R.reviveN = (R.reviveN || 0) + 1;
    R.squadN = 3; R.bestSquad = Math.max(R.bestSquad || 0, 3);
    R.invulnT = Math.max(R.invulnT || 0, 1.8); R.gateGuardT = Math.max(R.gateGuardT || 0, 1.5); R.redFlash = 0; R.hitstop = 0; R.pressHitT = 0;
    arcadeFloat('다시 일어서기! ★1회', '#ffe066', true); try { rushPop('REVIVE!', '분대 3명 부활', 'levelup', R.squadX, 2.0, 0.4); } catch (e) {}
    if (R.fx) { rush144Shock(R, R.squadX, 0.3, { color: 0xffe066, r0: 0.4, r1: 5.0, life: 0.5, opacity: 0.95 }); R.fx.burst(R.squadX, 1.4, 0.3, { color: 0xffe066, count: 30, speed: 4.6, up: 3.0, size: 0.4, life: 0.7, tex: 'star_01' }); }
    try { const _s = Sfx(); if (_s.revive) _s.revive(); else if (_s.jingleLevel) _s.jingleLevel(); else if (_s.gateGood) _s.gateGood(); } catch (e) {}
    try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([24, 30, 24]); } catch (e) {}
    try { rush143HudSync(R, true); } catch (e) {}
    return;
  }
  R.over = true; R.won = won;
  /* v143 — 탈락: 분대 펫들이 3D 공간에서 사방으로 튕겨 나가는 연출(0.9s) */
  if (!won) {
    R.deathT = 0.9;
    try { if (R.squadPool) for (let i = 0; i < R.squadPool.length; i++) { const q = R.squadPool[i]; if (!q.pet || !q.pet.group) continue; q.svx = rnd(-1, 1) * (3.2 + Math.random() * 3.6); q.svy = 3.6 + Math.random() * 4.4; q.svz = 1.4 + Math.random() * 3.8; q.svr = rnd(-1, 1) * 5; q.svx0 = q.pet.group.position.x; q.svz0 = q.pet.group.position.z; q.svy0 = q.pet.group.position.y; } } catch (e) {}
    arcadeFloat('탈락… ' + (R.overCause || ''), '#ff8a8a', true);
  }
  try { if (R.leaderRing) R.leaderRing.visible = false; } catch (e) {}
  try { rushComboSync(R, 0); } catch (e) {} /* v111: 종료 즉시 콤보 배지·토스트 예약 클래스 해제 */
  const stage = R.stage; const stars = won ? (R.bestSquad >= 24 ? 3 : R.bestSquad >= 8 ? 2 : 1) : 0;
  const _odBonus = R.odCoins || 0; const _bombBonus = R.bombCoins || 0; const _dodgeBonus = R.dodgeCoins || 0; /* v108: 보스 회피 보너스 */
  const _bwBonus = won ? (R.bonusCoins || 0) : 0; const _bwMult = won ? Math.max(1, R.bonusMult || 1) : 1; /* v143: 끝판 보너스 벽 ×N */
  const _stageBonus = won ? Math.round(stage * 7) : 0;
  const _prevBest = (D.game && D.game.arcade && D.game.arcade.games && D.game.arcade.games.rush) ? (D.game.arcade.games.rush.bestScore || 0) : 0; /* v127: 신기록 판정 */
  const coins = (won ? Math.round((28 + stage * 7 + R.bestSquad * 1.5 + R.kills * 0.4) * _bwMult) : Math.round(8 + stage * 2 + R.kills * 0.3)) + _odBonus + _bombBonus + _dodgeBonus;
  const res = D.arcadeResult('rush', { win: won, stage, stars, coins, xp: 18 + stage * 3, score: R.score, maxCombo: R.bestSquad, odBonus: _odBonus, odCount: R.odCount || 0, stageBonus: _stageBonus });
  if (res) { res.odBonus = _odBonus; res.odCount = R.odCount || 0; res.bombCoins = _bombBonus; res.dodgeCoins = _dodgeBonus; res.dodgeCount = R.dodgeCount || 0; res.stageBonus = _stageBonus;
    res.cause = (!won && R.overCause) ? String(R.overCause) : null; /* v113(#57677): 의문사 원인 1줄 */
    /* v127: 종료 보상 요약 1~2줄 — 총액(bonus) 1개 + 상세(bonusDetail) 1줄. OVERDRIVE ×N 칩과 중복되던 'OVERDRIVE 코인 +N' 나열 제거 */
    const _bp = []; if (_bwBonus > 0) _bp.push('보너스 벽 ×' + _bwMult + ' +' + _bwBonus); if (_odBonus > 0) _bp.push('OVERDRIVE +' + _odBonus); if (_bombBonus > 0) _bp.push('폭탄 통 +' + _bombBonus); if (_dodgeBonus > 0) _bp.push('회피 +' + _dodgeBonus);
    const _bt = _odBonus + _bombBonus + _dodgeBonus + _bwBonus;
    res.bonus = _bt > 0 ? ('보너스 코인 +' + _bt) : (won ? ('클리어 보상 +' + _stageBonus + ' 코인') : null);
    res.bonusDetail = _bp.length ? _bp.join(' · ') : null;
    res.buffTicketEarned = (won && stars >= 3) ? 1 : 0;
    res.newRecord = R.score > _prevBest; res.bestScore = Math.max(_prevBest, Math.round(R.score || 0)); }
  R.result = res; AR.lastResult = res;
  try { if (won) Sfx().jingleWin && Sfx().jingleWin(); else Sfx().koCall && Sfx().koCall(); } catch (e) {}
  if (typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('rush', res); } catch (e) {} }
}

/* ================================================================ 2) 펫도쿠 (Star Battle / Queens) */
const PD_COLORS = ['#ff8a7a', '#63c7f5', '#8ce690', '#ffd45e', '#b08cff', '#ff8ad0', '#5fd6c8', '#ffa25c'];
function startPetdoku(stage){
  const st = D.petdokuStage(stage); const pz = D.petdokuPuzzle(stage);
  AR.pd = { stage, n: st.size, seed: st.seed, solution: pz.solution, regions: pz.regions, par: st.par,
    grid: new Array(st.size * st.size).fill(0), // 0 none, 1 X, 2 pet
    mistakes: 0, hints: 0, time: 0, done: false, won: false, stars: 0, result: null, lastReason: null, shakes: 0, cell: null, selected: null };
  try { Sfx().open && Sfx().open(); } catch (e) {}
}
function pdPlacedPets(){ const p = AR.pd; const out = []; for (let i = 0; i < p.grid.length; i++) if (p.grid[i] === 2) out.push({ r: Math.floor(i / p.n), c: i % p.n, reg: p.regions[i] }); return out; }
function pdConflict(p, r, c){
  const reg = p.regions[r * p.n + c];
  for (const q of pdPlacedPets()) {
    if (q.r === r && q.c === c) continue;
    if (q.r === r || q.c === c) return true;
    if (Math.abs(q.r - r) === 1 && Math.abs(q.c - c) === 1) return true;
    if (q.reg === reg) return true;
  }
  return false;
}
function pdCheckWin(p){
  const pets = pdPlacedPets(); if (pets.length !== p.n) return false;
  const rows = new Set(), cols = new Set(), regs = new Set();
  for (const q of pets) {
    if (rows.has(q.r) || cols.has(q.c) || regs.has(q.reg)) return false;
    rows.add(q.r); cols.add(q.c); regs.add(q.reg);
    for (const w of pets) { if (w === q) continue; if (Math.abs(w.r - q.r) === 1 && Math.abs(w.c - q.c) === 1) return false; }
  }
  return rows.size === p.n && cols.size === p.n && regs.size === p.n;
}
W.arcadePetdokuTap = function(r, c, action){
  const p = AR.pd; if (!p || p.done) return p ? { ok: false, done: true } : null;
  if (action === 'hint') return W.arcadePetdokuHint();
  const idx = r * p.n + c;
  if (action === 'x') {
    if (p.grid[idx] === 2) return { ok: false, reason: 'pet' };
    p.grid[idx] = p.grid[idx] === 1 ? 0 : 1; p.cell = { r, c };
    try { Sfx().pdMark && Sfx().pdMark(); } catch (e) {}
    return { ok: true, grid: p.grid.slice() };
  }
  if (action === 'place') {
    if (p.grid[idx] === 2) { p.grid[idx] = 0; p.cell = { r, c }; try { Sfx().pdPick && Sfx().pdPick(); } catch (e) {} return { ok: true, removed: true }; }
    if (pdConflict(p, r, c)) {
      p.mistakes++; p.shakes++; p.lastReason = 'conflict'; p.cell = { r, c };
      try { Sfx().pdError && Sfx().pdError(); } catch (e) {}
      if (p.mistakes >= 6) { /* 실패는 아니고 별점만 낮아짐 */ }
      return { ok: false, reason: 'conflict', mistakes: p.mistakes, shake: true };
    }
    p.grid[idx] = 2; p.cell = { r, c };
    try { Sfx().pdPlace && Sfx().pdPlace(); } catch (e) {}
    if (pdCheckWin(p)) {
      p.done = true; p.won = true;
      const stars = p.mistakes <= 1 ? 3 : p.mistakes <= 3 ? 2 : 1; p.stars = stars;
      const res = D.arcadeResult('petdoku', { win: true, stage: p.stage, stars, coins: 24 + p.stage * 6 + (stars === 3 ? 20 : 0), xp: 16 + p.stage * 3, score: p.par });
      p.result = res; AR.lastResult = res;
      try { Sfx().pdWin && Sfx().pdWin(); Sfx().jingleWin && Sfx().jingleWin(); } catch (e) {}
      if (typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('petdoku', res); } catch (e) {} }
      return { ok: true, won: true, stars, result: res };
    }
    return { ok: true, grid: p.grid.slice() };
  }
  return { ok: false };
};
W.arcadePetdokuHint = function(){
  const p = AR.pd; if (!p || p.done) return null;
  const n = p.n;
  /* v9.8-C: 잘못 놓인 펫(2)이 있는 행도 건너뛰지 않고 — 충돌하는 펫·× 표시를 치운 뒤 정답 자리에 펫을 놓는다 */
  for (let r = 0; r < n; r++) {
    const c = p.solution[r]; const idx = r * n + c;
    if (p.grid[idx] === 2) continue;   // 이 행은 이미 정답 자리에 펫이 있음 → 다음 행
    // 같은 행·열·대각선·같은 영역에 잘못 놓인 펫을 모두 정리 (힌트가 유효한 해답 상태를 만들도록)
    const reg = p.regions[idx];
    for (let i = 0; i < n * n; i++) {
      if (p.grid[i] !== 2) continue;
      const rr = (i / n) | 0, cc = i % n;
      if (rr === r || cc === c || (Math.abs(rr - r) === 1 && Math.abs(cc - c) === 1) || p.regions[i] === reg) p.grid[i] = 0;
    }
    // 이 행의 × 표시도 정리한 뒤 힌트 자리에 펫 배치
    for (let cc = 0; cc < n; cc++) if (p.grid[r * n + cc] === 1) p.grid[r * n + cc] = 0;
    p.grid[idx] = 2;
    p.hints++; p.cell = { r, c };
    try { Sfx().hint && Sfx().hint(); } catch (e) {}
    if (pdCheckWin(p)) { p.done = true; p.won = true; p.stars = p.mistakes <= 1 ? 2 : 1; const res = D.arcadeResult('petdoku', { win: true, stage: p.stage, stars: p.stars, coins: 24 + p.stage * 6, xp: 16 + p.stage * 3 }); p.result = res; AR.lastResult = res; if (typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('petdoku', res); } catch (e) {} } }
    return { ok: true, r, c, hint: true };
  }
  return { ok: false };
};
W.arcadePetdokuReset = function(){ if (AR.pd) { AR.pd.grid.fill(0); AR.pd.mistakes = 0; AR.pd.hints = 0; AR.pd.done = false; AR.pd.won = false; } return true; };
function updatePetdoku(dt){ const p = AR.pd; if (!p || p.done) return; p.time += dt; AR.t += dt; }

/* ================================================================ 3) 몬스터 웨이브! (뱀서 5기둥) */
const SV_WEAPONS = {
  /* v44: 스타터 '성스러운 베기' — 플레이어가 바라보는 전방 부채꼴만 베는 기본 공격 (초반 360° 무지성 학살 제거)
     v59(#51131 "처음부터 강해"): Lv.1 약하게(8피해·0.86s·2.4m·좁은 부채꼴) → Lv.2/3·진화에서 폭발적으로 성장(뱀서 파워 커브) */
  slash:     { ko: '성스러운 베기', ic: 'sword',  cd: [0.86, 0.64, 0.48], dmg: [8, 15, 23],  r: [2.4, 3.2, 4.0],   col: 0xffe066, evo: { passive: 'might', name: '천상의 검기', desc: '전방을 가르는 거대 황금 검기' } },
  /* v44: 회전 성검 — 뱀서 King Bible 정석: 비진화는 '켜짐(active) ↔ 꺼짐(rest)' 사이클, 진화(천상의 대검)는 상시 풀가동 */
  holy:      { ko: '회전 성검',     ic: 'sword',  cd: [0.52, 0.42, 0.32], dmg: [9, 14, 21],  r: [3.2, 4.0, 4.8], active: [1.0, 1.4, 1.8], rest: [2.1, 1.4, 0.8], col: 0xffe066, evo: { passive: 'might', name: '천상의 대검', desc: '거대한 황금빛 광역 회전 베기 — 상시 풀가동' } },
  boom:      { ko: '쌍도끼 부메랑', ic: 'boom',   cd: [1.00, 0.82, 0.64], dmg: [8, 17, 26],  r: [7.6, 9.4, 11.4], col: 0xb08cff, evo: { passive: 'wind',  name: '태풍의 쌍도끼', desc: '거대한 소용돌이 쌍도끼 폭풍' } },
  bolt:      { ko: '폭발 화염구',   ic: 'bolt',   cd: [0.78, 0.62, 0.46], dmg: [8, 13, 21],  r: [9.5, 11.5, 13.8], col: 0xff8a4c, evo: { passive: 'blast', name: '지옥불 유성우', desc: '화면을 가로지르는 연쇄 유성 폭발' } },
  daggerfan: { ko: '고속 단검 난사', ic: 'dash',  cd: [0.56, 0.42, 0.30], dmg: [5, 10, 17],  r: [8.2, 9.4, 11.0], col: 0x8ce690, evo: { passive: 'swift', name: '천개 검기', desc: '사방팔방 관통 검기 세례' } },
  arrow:     { ko: '관통 화살 비',  ic: 'target', cd: [0.72, 0.58, 0.44], dmg: [9, 17, 27], r: [11.0, 12.5, 14.0], col: 0x7fe0c0, evo: { passive: 'hawk',  name: '별빛 유성궁', desc: '유도를 품은 별빛 관통 화살' } },
  aura:      { ko: '달빛 오라',     ic: 'aura',   cd: [0.80, 0.58, 0.44], dmg: [4, 10, 18],  r: [1.5, 2.45, 3.4],  col: 0x8fd3ff, evo: { passive: 'life',  name: '성역 결계', desc: '황금-보랏빛 성역 + 초당 체력 회복' } },
  whip:      { ko: '달빛 채찍',     ic: 'whip',   cd: [0.98, 0.82, 0.68], dmg: [10, 15, 22], r: [4.4, 5.0, 5.6], col: 0xffc27a },
  lightning: { ko: '번개 사슬',     ic: 'bolt',   cd: [1.5, 1.3, 1.1],    dmg: [12, 18, 26], r: [8, 9, 10],      col: 0xfff07a },
  ice:       { ko: '서리 얼음창',   ic: 'target', cd: [1.2, 1.05, 0.9],   dmg: [13, 19, 27], r: [11, 12.5, 14],  col: 0x9fe0ff },
  boomerang: { ko: '초승달 부메랑', ic: 'boom',   cd: [1.0, 0.88, 0.76],  dmg: [9, 14, 21], r: [8, 9.5, 11],    col: 0x7fe0c8 }
};
const SV_PASSIVES = {
  might: { ko: '힘의 문장', desc: '모든 피해 +16%' }, wind: { ko: '바람의 장화', desc: '이동 속도 +8%' },
  blast: { ko: '폭발의 보주', desc: '무기 범위 +12%' }, swift: { ko: '신속의 장갑', desc: '무기 재사용 -9%' },
  hawk: { ko: '매의 눈', desc: '자석 +0.15m · 치명타 +7%' }, life: { ko: '생명의 펜던트', desc: '최대 HP +15 · 초당 회복 +0.4' },
  magnet: { ko: '자석 문장', desc: '자석 흡입 +50/100/150/200/300% (Lv.1~5) · 습득 순간 보석 대청소' }, clover: { ko: '행운의 클로버', desc: '골드·버프 드랍 +18% · 치명타 +6%' }
};
/* v9.3: 생존 시작 전 5클래스 선택 — 클래스마다 고유 시작 무기 + 고유 패시브 */
const SV_STARTERS = {
  /* v50(#48662): 5클래스 뚜렷한 차이 — 기사=탱커(방어 18%·HP+40), 버서커=고화력/저속, 마법사=유리대포·오라+쿨-12%, 로그=최속·치명타+12%, 레인저=장거리·경험치+22% */
  knight:    { cls: 'knight',    ko: '기사',   weapon: 'slash',     wname: '성스러운 베기', wdesc: '바라보는 전방 부채꼴 성스러운 베기', bonus: '최대 HP +40 · 받는 피해 -18%', mod: { dmg: 1.05, hp: 40, speed: 0.98, armor: 0.18, crit: 0.02 } },
  barbarian: { cls: 'barbarian', ko: '버서커', weapon: 'boom',      wname: '부메랑 쌍도끼', wdesc: '적을 향해 던졌다 돌아오는 쌍도끼', bonus: '피해 +26% · 이동 -7%', mod: { dmg: 1.26, hp: 8, speed: 0.93, crit: 0.05 } },
  mage:      { cls: 'mage',      ko: '마법사', weapon: 'bolt',      wname: '폭발 화염구', wdesc: '적에게 날아가 폭발하는 유성', bonus: '오라 범위 +26% · 쿨타임 -12% · HP -12', mod: { dmg: 1.10, hp: -12, speed: 1.0, aura: 1.26, cd: 0.88 } },
  rogue:     { cls: 'rogue',     ko: '로그',   weapon: 'daggerfan', wname: '연속 단검 부채', wdesc: '부채꼴로 쏟아지는 초고속 단검', bonus: '이동 +16% · 치명타 +12%', mod: { dmg: 0.95, hp: 0, speed: 1.16, crit: 0.12 } },
  ranger:    { cls: 'ranger',    ko: '레인저', weapon: 'arrow',     wname: '관통 화살 일제', wdesc: '여러 적을 꿰뚫는 긴 사거리 화살', bonus: '경험치 +22% · 이동 +5%', mod: { dmg: 1.02, hp: 0, speed: 1.05, xp: 1.22, crit: 0.04 } }
};
W.SV_STARTERS = SV_STARTERS;
/* v170(44549): 클래스 별칭(한글 역할명·영문) + 시작 클래스 결정 — 어떤 경로로 들어와도 "선택한 직업의 시작 무기"로 시작한다.
   · 예전: opts.cls 가 없으면 지난 저장(D.game.survivalCls)이 현재 모험가 직업(D.game.hero.cls)보다 우선이라
     필드 부스·재도전 등에서 다른 직업의 근접 무기(검/단검)로 시작하는 불일치가 있었다.
   · 지금: ① 이번 출전 선택(opts.cls) → ② 지금 플레이 중인 모험가 직업(hero.cls) → ③ 지난 출전 저장 → ④ 기사.
   · 알 수 없는 키는 조용히 기사(검)로 떨어뜨리지 않고 별칭(전사/궁수/마법사/도적 …)을 먼저 해석한다. */
var SV_CLASS_ALIAS = {
  warrior: 'knight', knight: 'knight', 기사: 'knight', 전사: 'knight', 파이터: 'knight',
  barbarian: 'barbarian', 버서커: 'barbarian', 야만인: 'barbarian',
  mage: 'mage', 마법사: 'mage', 마법: 'mage', wizard: 'mage', sorcerer: 'mage',
  rogue: 'rogue', 로그: 'rogue', 도적: 'rogue', thief: 'rogue', 어쌔신: 'rogue',
  ranger: 'ranger', 레인저: 'ranger', 궁수: 'ranger', archer: 'ranger', 헌터: 'ranger',
  paladin: 'paladin', 성기사: 'paladin', ninja: 'ninja', 닌자: 'ninja',
  witch: 'witch', 마녀: 'witch', blackknight: 'blackknight', 흑기사: 'blackknight',
  vampire: 'vampire', 뱀파이어: 'vampire', druid: 'druid', 드루이드: 'druid',
  cleric: 'cleric', 사제: 'cleric', 클레릭: 'cleric'
};
function svStarterClassKey(c){
  if (c == null) return null;
  var k = String(c).trim(); if (!k) return null;
  if (SV_STARTERS[k]) return k;
  var a = SV_CLASS_ALIAS[k] || SV_CLASS_ALIAS[k.toLowerCase()];
  return (a && SV_STARTERS[a]) ? a : null;
}
function svResolveStarterClass(opts){
  var heroCls = (D.game && D.game.hero && D.game.hero.cls) || null;
  var k = svStarterClassKey(opts && opts.cls) || svStarterClassKey(heroCls) || svStarterClassKey(D.game && D.game.survivalCls) || 'knight';
  return SV_STARTERS[k] ? k : 'knight';
}
W.svStarterClassKey = svStarterClassKey; W.svResolveStarterClass = svResolveStarterClass;
/* v9.3: 진짜 3D KayKit 스켈레톤 적 — 빠른 미니언 · 단단한 전사 · 민첩한 로그 · 원거리 마법사 · 거대 보스 */
const SV_ROLES = {
  /* v121: Quaternius Ultimate Monsters (CC0 1.0) — 해골 100% 제거 · manifest targetHeight (blob 1.4m · flying 1.5m · big 2.2m · 보스 6.4m 거대 유지) */
  minion:  { src: 'blob/green_blob',       hp: 0.9, spd: [2.1, 2.65], dmg: 9,  h: 1.4, pool: 18, label: '그린 블롭', tint: 0x6fd6c4, tintK: 0.30 },
  warrior: { src: 'big/orc',               hp: 2.3, spd: [1.4, 1.78], dmg: 14, h: 2.2, pool: 12, label: '빅 오크', tint: 0xd8a45a, tintK: 0.30 },
  rogue:   { src: 'blob/alien',            hp: 1.5, spd: [2.78, 3.45], dmg: 12, h: 1.4, pool: 10, label: '미니 에일리언', tint: 0x9a5cf0, tintK: 0.34 }, /* v146(#65537): blob/ninja 영구 제외 → 미니 에일리언 */
  mage:    { src: 'flying/squidle',        hp: 1.7, spd: [1.22, 1.44], dmg: 10, h: 1.5, pool: 6,  label: '스퀴들 술사', ranged: true, tint: 0xb06cff, tintK: 0.30, glow: 0xb06cff },
  bomber:  { src: 'blob/green_spiky_blob', hp: 1.2, spd: [2.66, 3.3], dmg: 12, h: 1.4, pool: 8,  label: '불안정 스파이키', tint: 0xff5a2e, tintK: 0.62, glow: 0xff4a1e, volatile: true },
  boss:    { src: 'big/orc_skull',         hp: 22,  spd: [1.12, 1.28], dmg: 23, h: 6.4, pool: 2,  label: '거대 오크 왕', boss: true, tint: 0xd03a2a, tintK: 0.40, glow: 0xff2a2a } /* v51(기준표 §1): h=6.4m = 플레이어 1.84m의 3.5× 거대 보스 */
};
W.SV_ROLES = SV_ROLES;
W.SV_EVO_LIST = Object.keys(SV_WEAPONS).filter(k => SV_WEAPONS[k].evo).map(k => ({ wid: k, ko: SV_WEAPONS[k].ko, ic: SV_WEAPONS[k].ic, pid: SV_WEAPONS[k].evo.passive, pko: SV_PASSIVES[SV_WEAPONS[k].evo.passive].ko, name: SV_WEAPONS[k].evo.name, desc: SV_WEAPONS[k].evo.desc }));
W.SV_WEAPONS = SV_WEAPONS; W.SV_PASSIVES = SV_PASSIVES;

/* v10.8 dev/pickle-survival-perf: 재입장마다 새로 만드는 히어로·펫·검기 메시의 GPU 자원 해제 (누수 0) */
function svDisposeSlashes(S){
  if (!S || !S.slashes || !S.slashes.length) return;
  S.slashes.forEach(q => { try { if (q && q.m) { S.scene.remove(q.m); if (q.m.geometry) q.m.geometry.dispose(); if (q.m.material) q.m.material.dispose(); } } catch (e) {} });
  S.slashes = [];
}
function svDisposeHero(hero){
  if (!hero) return;
  const native = typeof hero.dispose === 'function';
  try { if (native) hero.dispose(); } catch (e) {}
  try {
    if (hero.group && hero.group.parent) hero.group.parent.remove(hero.group);
    if (hero.group) {
      const shared = W._matCache ? new Set(Object.values(W._matCache)) : null;
      const mats = new Set();
      hero.group.traverse(o => { const m = o.material; if (!m) return; (Array.isArray(m) ? m : [m]).forEach(mm => { if (mm && !(shared && shared.has(mm))) mats.add(mm); }); });
      mats.forEach(mm => { try { mm.dispose(); } catch (e) {} });
      /* 비-네이티브(버서커·로그) 경로: 무기·방패 소품은 호출마다 새 지오메트리 → 지오메트리도 해제 (본체 지오메트리는 GLB 공유라 건드리지 않음) */
      if (!native) [hero.prop, hero.shieldProp, hero.propL].forEach(root => { if (root && root.traverse) root.traverse(o => { if (o.isMesh && o.geometry) { try { o.geometry.dispose(); } catch (e) {} } }); });
    }
  } catch (e) {}
}
function svDisposePet(pet){
  if (!pet) return;
  try { if (pet.group && pet.group.parent) pet.group.parent.remove(pet.group); } catch (e) {}
  try { if (pet.mats) for (const mm of pet.mats) { try { mm.dispose(); } catch (e) {} } } catch (e) {}
  try { if (typeof pet.dispose === 'function') pet.dispose(); } catch (e) {}
}
/* ================================================================ v53: 밸런스 커브 + 스크립트 이벤트 + 자석 청소 · 진화 축하 연출 */
/* XP 곡선: VS 선형 램프를 3분 압축한 A×L^1.45 계열 — Lv.4 0:45 · Lv.12~14 3:00 (기준표 §7-B·§12) */
function svXpNeed(lvl){
  /* v81(#54235): '0:43 Lv.7' 과다 성장 → 쫄깃한 곡선. Lv.10 이후 가속(6(L-10)^2).
     목표: 능숙한 플레이 0:43 Lv.5 · 3:00 Lv.13~14 / 캐주얼 0:43 Lv.3~4 · 3:00 Lv.6~8 */
  const L = Math.max(1, lvl | 0);
  /* v127: 0~60초 레벨업 리듬 — 첫 레벨업 8~16초(시뮬 봇 평균 12초 · 기존 첫 레벨업 19~26초).
     Lv.1~7 구간 10+8L (18·26·34·42·50·58·66) → Lv.8부터 기존 곡선 36+5L(76·81·86…)로 자연 합류, Lv.10 이후 가속 유지 */
  let base = L <= 7 ? 8 + 8 * L : 36 + 5 * L; /* v177: 초반 레벨업 템포 — Lv.1 18→16 XP (Lv.2 24 · Lv.3 32 …) */
  const late = L > 10 ? 6 * (L - 10) * (L - 10) : 0;
  return Math.round(base + late);
}
W.svXpNeed = svXpNeed;
function svStartEvent(ev, S){
  const P = S.player;
  S.banner = { text: ev.text, sub: ev.sub, kind: ev.kind, t: 0, dur: 2.4 };
  S.shake = Math.max(S.shake || 0, 0.28);
  try { const Sf = Sfx(); if (Sf.roar) Sf.roar(); else if (Sf.bell) Sf.bell(); } catch (e) {}
  if (ev.kind === 'rush') {
    /* 한쪽 방향에서 4열 종대로 밀려오는 돌진 웨이브 */
    const baseA = Math.random() * TAU; const dx = Math.sin(baseA), dz = Math.cos(baseA); const px = -dz, pz = dx;
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      const dist = 17 + r * 2.3, off = (c - 1.5) * 1.7 + (r % 2 ? 0.6 : 0);
      const role = (c + r) % 4 === 0 ? 'rogue' : (r === 0 && c === 1) ? 'warrior' : 'minion';
      const e = svSpawnEnemy(P.x + dx * dist + px * off, P.z + dz * dist + pz * off, { role: role, elite: r === 0 && c === 1 });
      if (e) e.spd *= 1.12;
    }
  } else {
    /* 플레이어를 둘러싸는 포위 링 (안쪽 1겹 + 바깥 1겹) */
    const n1 = ev.kind === 'final' ? 14 : 10, n2 = ev.kind === 'final' ? 10 : 6, a0 = Math.random() * TAU;
    for (let k = 0; k < n1; k++) { const a = a0 + k / n1 * TAU; svSpawnEnemy(P.x + Math.cos(a) * 13.5, P.z + Math.sin(a) * 13.5, { role: k % 3 === 0 ? 'warrior' : (k % 3 === 1 ? 'rogue' : 'minion') }); }
    for (let k = 0; k < n2; k++) { const a = a0 + (k + 0.5) / n2 * TAU; svSpawnEnemy(P.x + Math.cos(a) * 17.5, P.z + Math.sin(a) * 17.5, { role: k % 2 ? 'bomber' : 'mage', elite: ev.kind === 'final' && k === 0 }); }
  }
}
function svMagnetCleanup(S, n){
  if (!n) return; const P = S.player;
  S.magnetFxT = 1.1;
  arcadeFloat('자석 대청소! ×' + n, '#ffd45e', true);
  if (S.fx) { svShock144(S, P.x, P.z, { color: 0xffe066, r0: 0.4, r1: 5.0, life: 0.5, opacity: 0.9 }); svShock144(S, P.x, P.z, { color: 0xfff6c8, r0: 0.2, r1: 2.6, life: 0.34, opacity: 0.9 }); S.fx.burst(P.x, 1.0, P.z, { color: 0xfff2a8, count: 18, speed: 3.2, up: 2.4, size: 0.28, life: 0.55, tex: 'star_08' }); }
  if (D.Sakuga && S.scene) { W.svSak(S.scene, 'charge_aura', { x: P.x, y: 1.0, z: P.z, pal: 'impact_amber', size: 4.4, dur: 0.9, loop: false, fade: true, add: true }); W.svSak(S.scene, 'slash_cross', { x: P.x, y: 1.0, z: P.z, pal: 'impact_amber', size: 4.6, add: true }); }
  try { const Sf = Sfx(); for (let i = 0; i < 5; i++) setTimeout(() => { try { Sf.gemChime && Sf.gemChime(4 + i); } catch (e) {} }, i * 70); } catch (e) {}
}
function svEvoCelebrate(S, wid, opt){
  const wdef = SV_WEAPONS[wid]; if (!wdef) return; const P = S.player; const name = wdef.evo ? wdef.evo.name : wdef.ko;
  /* v170(#70492): 궁극 진화 완성 풀 연출 — 골드+퍼플 이중 사쿠가 · 6겹 충격파 · 4색 별 폭발 · 궁극 진화 팝업(DOM #svEvoFx) · 전용 3연타 효과음.
     보물상자(noBanner)에서도 배너를 걸어 두면 상자 모달이 닫힌 직후 같은 연출이 이어진다(모달 중 UI 가 숨김 · 타이머 정지). */
  S.evoBanner = { text: '궁극 진화!', name: name, t: 0, dur: 3.4, wid: wid, ult: true };
  S.shake = Math.max(S.shake || 0, 0.95); S.evoFxT = 2.4;
  S.hitstopT = Math.max(S.hitstopT || 0, 0.16);
  try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('evo', { src: 'sv.evo' }); } catch (e) {}
  const _low = (typeof svLowSpec === 'function') ? svLowSpec(S) : false;
  const _k = _low ? 0.55 : 1;
  if (S.fx) {
    /* 4겹 충격파(골드→퍼플→화이트골드) + 대형 2겹 */
    for (let i = 0; i < 4; i++) svShock144(S, P.x, P.z, { color: i === 1 ? 0xc58bff : (i === 3 ? 0xfff6d8 : 0xffe066), r0: 0.4, r1: (7.2 + i * 2.2) * (_low ? 0.8 : 1), life: 0.5 + i * 0.14, opacity: 0.95 });
    svShock144(S, P.x, P.z, { color: 0xffd45e, r0: 0.6, r1: 12.5, life: 0.85, opacity: 0.95 });
    svShock144(S, P.x, P.z, { color: 0xc58bff, r0: 0.3, r1: 10.5, life: 0.7, opacity: 0.9 });
    /* 4색 별 폭발 — 골드 · 앰버 · 퍼플 · 화이트골드 */
    S.fx.burst(P.x, 1.2, P.z, { color: 0xfff2a8, count: Math.round(30 * _k) + 6, speed: 4.4, up: 3.0, size: 0.34, life: 0.7, tex: 'star_08' });
    S.fx.burst(P.x, 1.4, P.z, { color: 0xffd45e, count: Math.round(40 * _k) + 8, speed: 5.6, up: 3.8, size: 0.4, life: 0.95, tex: 'star_01' });
    S.fx.burst(P.x, 1.6, P.z, { color: 0xc9a4ff, count: Math.round(32 * _k) + 6, speed: 5.0, up: 4.2, size: 0.36, life: 0.9, tex: 'star_01' });
    S.fx.burst(P.x, 1.0, P.z, { color: 0xffffff, count: Math.round(16 * _k) + 4, speed: 3.2, up: 5.0, size: 0.28, life: 0.75, tex: 'star_08' });
  }
  if (D.Sakuga && S.scene) {
    /* 골드 + 퍼플 이중 사쿠가 — charge_aura(양색) · ground_slam · slash_cross · slash_spin · ko_finisher */
    W.svSak(S.scene, 'charge_aura', { x: P.x, y: 1.0, z: P.z, pal: 'impact_amber', size: 7.5, dur: 1.2, loop: false, fade: true, add: true });
    W.svSak(S.scene, 'charge_aura', { x: P.x, y: 1.2, z: P.z, pal: 'void_violet', size: 9.0, dur: 1.35, loop: false, fade: true, add: true });
    W.svSak(S.scene, 'ground_slam', { x: P.x, y: 0.6, z: P.z, pal: 'impact_amber', size: 11.5, add: true });
    W.svSak(S.scene, 'slash_cross', { x: P.x, y: 1.1, z: P.z, pal: 'impact_amber', size: 7.4, add: true });
    W.svSak(S.scene, 'slash_spin', { x: P.x, y: 1.3, z: P.z, pal: 'void_violet', size: 7.8, add: true });
    W.svSak(S.scene, 'ko_finisher', { x: P.x, y: 2.0, z: P.z, pal: 'void_violet', size: 7.0 });
  }
  try {
    const PP = window.CPL_POP;
    if (PP && typeof PP.show === 'function') PP.show('궁극 진화!', name, 'levelup');
    else arcadeFloat('궁극 진화! ' + name, '#ffe066', true);
  } catch (e) { try { arcadeFloat('궁극 진화! ' + name, '#ffe066', true); } catch (e2) {} }
  /* 효과음 — 잭팟 징글 → 승리 → 레벨업 3연타(진화 전용 판파레) */
  try {
    const Sf = Sfx();
    if (Sf.jingleJackpot) Sf.jingleJackpot();
    if (Sf.jingleWin) setTimeout(() => { try { Sf.jingleWin(); } catch (e) {} }, 240);
    if (Sf.levelup) setTimeout(() => { try { Sf.levelup(); } catch (e) {} }, 470);
  } catch (e) {}
}

/* ================================================================ v88 — 몬스터 웨이브! FEVER RUSH + 보스 직전 돌진 무리 경고 */
const SV_FEVER_DUR = 6, SV_FEVER_NEED = 250; /* v92 시뮬: 실측 봇 86초에 FEVER 1.8회(36킬당 1회) → 3분 판 6~8회 → 판당 2~3회 목표로 100→250 */
function svFeverAura(S){
  if (S.feverAura) return S.feverAura;
  try {
    const g = new THREE.Mesh(new THREE.TorusGeometry(1.095, 0.145, 6, 44), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
    g.rotation.x = -Math.PI / 2; g.position.y = 0.09; g.visible = false; g.renderOrder = 3; S.scene.add(g);
    const g2 = new THREE.Mesh(new THREE.CircleGeometry(1.06, 36), new THREE.MeshBasicMaterial({ color: 0xffb200, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
    g2.rotation.x = -Math.PI / 2; g2.position.y = 0.085; g2.visible = false; g2.renderOrder = 2; S.scene.add(g2);
    S.feverAura = g; S.feverAura2 = g2;
  } catch (e) {}
  return S.feverAura;
}
function svStartFever(S){
  const P = S.player;
  S.feverT = SV_FEVER_DUR; S.fever = 0; S.feverCount = (S.feverCount || 0) + 1;
  S.banner = { text: 'FEVER RUSH!', sub: '공속 +35% · 이속 +20% · 처치 젬 2배!', kind: 'fever', t: 0, dur: 2.2 };
  S.shake = Math.max(S.shake || 0, 0.35);
  if (S.fx) { svShock144(S, P.x, P.z, { color: 0xffd23a, r0: 0.5, r1: 6.5, life: 0.6, opacity: 1 }); svShock144(S, P.x, P.z, { color: 0xfff3a8, r0: 0.3, r1: 3.6, life: 0.42, opacity: 0.95 }); S.fx.burst(P.x, 1.0, P.z, { color: 0xffe066, count: 30, speed: 4.6, up: 3.6, size: 0.34, life: 0.75, tex: 'star_01' }); }
  try { if (D.Sakuga && S.scene) { W.svSak(S.scene, 'charge_aura', { x: P.x, y: 1.1, z: P.z, pal: 'impact_amber', size: 5.4, dur: 1.0, loop: false, fade: true, add: true }); W.svSak(S.scene, 'slash_cross', { x: P.x, y: 1.2, z: P.z, pal: 'impact_amber', size: 5.2, add: true }); } } catch (e) {}
  try { const Sf = Sfx(); if (Sf.jingleJackpot) Sf.jingleJackpot(); if (Sf.victory) Sf.victory(); } catch (e) {}
  try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('ult', { src: 'sv.fever' }); else if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([24, 30, 40]); } catch (e) {}
}
/* ================================================================ v108(#56344) 몬스터 웨이브! — 돌발 보물 상자/황금 몹 · 30초 웨이브 클라이맥스 · 진화 히트스톱 */
function svGoldifyPool(p){
  if (!p || !p.mats) return;
  if (!p._goldSnap) p._goldSnap = p.mats.map(mm => ({ c: (mm.color && mm.color.getHex) ? mm.color.getHex() : null, e: (mm.emissive && mm.emissive.getHex) ? mm.emissive.getHex() : null, ei: mm.emissiveIntensity }));
  for (const mm of p.mats) { if (mm.color && mm.color.setHex) mm.color.setHex(0xffd23a); if (mm.emissive && mm.emissive.setHex) { mm.emissive.setHex(0xaa6a00); mm.emissiveIntensity = 1.1; } }
}
function svRestorePoolTint(p){
  if (!p || !p._goldSnap) return;
  p.mats.forEach((mm, i) => { const s = p._goldSnap[i]; if (!s) return; if (mm.color && s.c != null && mm.color.setHex) mm.color.setHex(s.c); if (mm.emissive && s.e != null && mm.emissive.setHex) { mm.emissive.setHex(s.e); mm.emissiveIntensity = s.ei != null ? s.ei : 1; } });
  p._goldSnap = null;
}
/* v108: 22~30초마다 반짝이는 보물 상자/황금 몹 1마리 — 처치(또는 접촉) 시 코인 분수 + 자석/폭탄/회복 1개 + '보너스!' POP */
function svSpawnBonusMob(S){
  if (!S || S.over) return null;
  for (const q of S.enemies) if (q.alive && q.golden) return q;
  const P = S.player; const a = Math.random() * TAU, r = rnd(5.5, 8.5);
  const bx = clamp(P.x + Math.cos(a) * r, -196, 196), bz = clamp(P.z + Math.sin(a) * r, -196, 196);
  const hp = Math.max(24, Math.round(svEstimateDps(S) * 1.6));
  const e = svSpawnEnemy(bx, bz, { role: 'minion', hp: hp, spd: 1.05 + Math.min(0.45, (S.stage || 1) * 0.02) });
  if (!e) return null;
  e.golden = true; e.bonusMob = true; e.elite = false; e.dmg = 0; e._bonusGiven = false; e.sparkT = 0;
  S.bonusFlip = (S.bonusFlip || 0) + 1;
  e.bonusKind = (S.bonusFlip % 2) ? 'golden' : 'chest';
  svGoldifyPool(e.pool);
  S.bonusMob = e;
  if (S.fx) {
    svShock144(S, e.x, e.z, { color: 0xffd45e, r0: 0.4, r1: 3.4, life: 0.5, opacity: 0.95 });
    S.fx.burst(e.x, 1.0, e.z, { color: 0xffe066, count: 18, speed: 3.0, up: 2.4, size: 0.28, life: 0.55, tex: 'star_01' });
  }
  arcadeFloat(e.bonusKind === 'chest' ? '돌발 보물 상자 몹!' : '황금 슬라임 등장!', '#ffe033', true);
  try { const Sf = Sfx(); if (Sf.gemChime) Sf.gemChime(6); } catch (er) {}
  return e;
}
function svGrantBonus(S, e){
  if (!S || !e || e._bonusGiven) return; e._bonusGiven = true;
  const P = S.player;
  const cn = 30 + (S.stage || 1) * 6 + Math.floor(Math.random() * 16);
  try { D.game.coins = (D.game.coins || 0) + cn; if (D.trackDaily) D.trackDaily('coinsEarned', cn); } catch (er) {}
  const sg = 5 + Math.floor((S.stage || 1) / 2);
  try { D.game.arcade.survivalGold = (D.game.arcade.survivalGold || 0) + sg; } catch (er) {}
  S.gold = (S.gold || 0) + sg;
  /* ① 코인 분수 — 금화 파티클이 솟아오르며 떨어진다 */
  if (S.fx) {
    svShock144(S, e.x, e.z, { color: 0xffd45e, r0: 0.4, r1: 5.2, life: 0.5, opacity: 0.95 });
    svShock144(S, e.x, e.z, { color: 0xfff3a8, r0: 0.2, r1: 2.6, life: 0.34, opacity: 0.9 });
    S.fx.burst(e.x, 1.0, e.z, { color: 0xffd84a, count: 26, speed: 3.6, up: 6.2, size: 0.32, life: 0.9, tex: 'star_01', grav: 12 });
    S.fx.burst(e.x, 1.0, e.z, { color: 0xffe066, count: 16, speed: 2.6, up: 4.6, size: 0.28, life: 0.8, tex: 'circle_03', grav: 13 });
  }
  S.shake = Math.max(S.shake || 0, 0.3);
  /* ② 자석/폭탄/회복 중 랜덤 1개 */
  const pick = v108SVPickBonus(Math.random);
  let label = '';
  if (pick === 'magnet') {
    /* v170: 전체 흡입도 진공 가속(vac) — 화면 밖 먼 젬까지 시원하게 */
    const mn = svVacuumGems(S, { all: true });
    if (mn >= 5) svMagnetCleanup(S, mn);
    label = '자석! 젬 ×' + mn;
  } else if (pick === 'bomb') {
    const rad = 5.6; const bdmg = Math.max(45, Math.round(45 + (P.lvl || 1) * 16));
    if (S.fx) {
      svShock144(S, e.x, e.z, { color: 0xff8a2e, r0: 0.4, r1: rad, life: 0.45, opacity: 0.95 });
      svShock144(S, e.x, e.z, { color: 0xfff3a8, r0: 0.2, r1: rad * 0.55, life: 0.3, opacity: 0.9 });
      S.fx.burst(e.x, 1.0, e.z, { color: 0xff8a3c, count: 22, speed: 4.2, up: 2.6, size: 0.36, life: 0.5, tex: 'flame_02' });
    }
    S.shake = Math.max(S.shake || 0, 0.4);
    try { const Sf = Sfx(); if (Sf.boom) Sf.boom(); } catch (er) {}
    for (const o of (S.enemies || [])) { if (o !== e && o.alive && Math.hypot(o.x - e.x, o.z - e.z) <= rad) svDamageEnemy(o, bdmg, 0xffb24a); }
    label = '폭탄! 주변 폭파';
  } else {
    const heal = Math.round(P.maxHp * 0.3) + 15; P.hp = Math.min(P.maxHp, P.hp + heal);
    if (S.fx) S.fx.burst(e.x, 1.0, e.z, { color: 0x8ce690, count: 14, speed: 2.4, up: 2.6, size: 0.26, life: 0.55, tex: 'star_01' });
    label = '회복 +' + heal;
  }
  S.bonusMobsKilled = (S.bonusMobsKilled || 0) + 1;
  S.bonusLog = { kind: e.bonusKind || 'golden', pick: pick, coins: cn, gold: sg };
  try {
    const PP = window.CPL_POP;
    if (PP && typeof PP.show === 'function') PP.show('보너스!', '코인 +' + cn + ' · ' + label, 'levelup');
    else arcadeFloat('보너스! 코인 +' + cn + ' · ' + label, '#ffe066', true);
  } catch (er) { try { arcadeFloat('보너스! 코인 +' + cn + ' · ' + label, '#ffe066', true); } catch (er2) {} }
  try { const Sf = Sfx(); if (Sf.jingleJackpot) Sf.jingleJackpot(); } catch (er) {}
  try { if (navigator.vibrate && D.game.settings.vibration !== false) navigator.vibrate([20, 30, 30]); } catch (er) {}
  if (S.bonusMob === e) S.bonusMob = null;
  if (S.bonusChestMesh) S.bonusChestMesh.visible = false;
  S.bonusMobT = rnd(22, 30);
}
/* v108: 웨이브 클리어 XP 보너스 — 레벨 임계치를 넘으면 즉시 레벨업 드래프트 */
function svAddXpBonus(S, gain){
  if (!S || !S.player || !(gain > 0)) return;
  const P = S.player; P.xp += gain;
  while (P.xp >= P.xpNeed) { P.xp -= P.xpNeed; P.lvl++; P.xpNeed = svXpNeed(P.lvl); P.maxHp += 10; P.hp = Math.min(P.maxHp, P.hp + 12); S.draft = { cards: svDraftCards() }; S.paused = 'draft'; svLevelBurst(S); try { Sfx().levelup && Sfx().levelup(); } catch (e) {} break; }
}
function startSurvival(stage, mode, opts){
  opts = opts || {};
  buildSurvivalScene();
  const S = AR.sv; const cfg = D.survivalStage(stage);
  /* v53: 5판마다 6챕터 바이옴 자동 배정 (1~5 숲 · 6~10 사막 · 11~15 설원 · 16~20 늪 · 21~25 화산 · 26~30 하늘섬) — opts.map 이 있으면 이번 판만 수동 선택 */
  const _chap = svChapterFor(stage);
  const _mapKey = (opts.map && W.SV_THEMES[opts.map]) ? opts.map : _chap.theme;
  S.chapter = _chap; S.chapterIdx = _chap.idx; S.chapterName = _chap.ko; S.manualMap = !!(opts.map && W.SV_THEMES[opts.map]);
  try { svApplyTheme(_mapKey); } catch (e) {}
  S.cfg = cfg; S.stage = stage; S.mode = mode || 'quick'; S.limit = S.mode === 'quick' ? 180 : S.mode === 'regular' ? 600 : 99999; /* v51(기준표 §8): 3분 · 10분 · 무한 */
  S.bossAuraSp = null; try { if (D.Sakuga && S.scene) D.Sakuga.stopAll(S.scene); } catch (e) {}
  S.t = 0; S.over = false; S.won = false; S.result = null; S.paused = null; S.pendingOffer = false; S.revived = false;
  /* v151(#66618·#66628): 생존 타이머는 survT = t - bossHold(보스 교전 시간 제외) · 시간 제한 도달 시 왕(최종 보스) 소환 → BOSS! 시간 무제한 */
  S.bossHold = 0; S.survT = 0; S.timeUp = false;
  S.player = { x: 0, z: 0, hp: 130, maxHp: 130, speed: SV_V177_PLAYER_SPD, lvl: 1, xp: 0, xpNeed: svXpNeed(1), iframe: 0, face: 0, moving: false }; /* v177: 5.2 → 5.6 m/s */
  /* v170(44549): 선택한 직업(클래스)에 맞는 시작 무기 — opts.cls → 현재 모험가 직업 → 지난 출전 저장 → 기사 (별칭 해석 포함) */
  const _pcls = svResolveStarterClass(opts);
  const _starter = SV_STARTERS[_pcls] || SV_STARTERS.knight;
  S.starter = _starter; S.cls = _pcls;
  S.weapons = [{ id: _starter.weapon, lvl: 1, evolved: false, cdT: 0.25 }]; S.passives = {}; S.weaponSlots = 6; S.passiveSlots = 6;
  S.kills = 0; S.levelups = 0; S.gemsGot = 0; S.gemStreak = 0; S.gemStreakT = 0; S.chests = 0; S.bossKills = 0; S.damageTaken = 0;
  if (!S.enemies) S.enemies = []; if (!S.gems) S.gems = []; if (!S.projectiles) S.projectiles = []; if (!S.fxZones) S.fxZones = []; if (!S.pending) S.pending = [];
  if (S.pool) S.pool.forEach(p => { p.active = false; p.dying = false; p.group.visible = false; p.group.position.y = 0; p.group.scale.setScalar(1); p.flashT = 0; p.cur = null; p.enemyRef = null; try { p.mixer.stopAllAction(); } catch (e) {} });
  if (S.eshots) S.eshots.forEach(q => { q.alive = false; q.mesh.visible = false; });
  if (S.slashes) svDisposeSlashes(S);
  S.enemies.forEach(e => e.alive = false); S.enemies = []; S.gems = []; S.projectiles = []; S.fxZones = []; S.pending = []; S.slashes = []; S.eshots = S.eshots || [];
  S._gemFree = []; S._gemPitch = 0; S._pickFlash = 0; S._chimeT = 0; S._hudSnap = null; S._gspPrev = 0; S._gspNext = 0; S._gspLastT = null; S._gspEmitT = 0; if (S.gsp) S.gsp.forEach(sp => { sp.active = false; });
  /* v127: 보스 스폰 타이밍 — 3분 = 1:30(90s) 첫 보스, 10분·무한 = 2:00(120s) 첫 보스 후 격파 시마다 2분 주기(주석 '정규·무한 = 2분 주기'와 1:1) */
  S.spawnT = 0.2; S.bossT = S.mode === 'quick' ? 90 : 120; S.bossN = 0; S.boss = null; S.bossFinal = false; S.foods = []; S.zaps = []; S.magDropCd = 0; S.magDrops = 0; S.magItemLast = 0; S.magItemTotal = 0; S.pickMagT = 0; S.buffT = 0; S.buffMul = 1; S.buffCd = 1; S.buffKind = null; S.buffName = null; S.healRegen = 0; S.buffHealT = 0; S.chestT = 38; S.nextChestJackpot = true; S.draft = null; S.chest = null; S.offer = null; S.damageFlash = 0;
  /* v53: 스크립트 미니 웨이브 3회 (0:60 포위 · 1:30 돌진 · 2:30 최종 포위) + 배너 상태 */
  S.events = [{ t: 60, kind: 'siege', done: false, text: '포위 웨이브!', sub: '사방에서 몬스터가 몰려옵니다' }, { t: 90, kind: 'rush', done: false, text: '돌진 웨이브!', sub: '한쪽에서 적의 무리가 밀려옵니다' }, { t: 150, kind: 'final', done: false, text: '최종 포위!', sub: '마지막까지 버텨라!' }];
  S.banner = null; S.evoBanner = null; S.magnetFxT = 0; S.chestReel = null; S.coinsGot = 0; S.holyPulse = 0; S.holyPhase = 0;
  /* v82: 5판 단위 새 챕터(1·6·11·16·21·26단계) 진입 안내 — 배지 배너로 바뀐 바이옴을 알린다 */
  S.chapterStart = (((stage | 0) - 1) % 5) === 0; S.chapterTag = _chap.tag; S.chapterIdx = _chap.idx;
  if (S.chapterStart) { const _thx = W.svTheme(_mapKey); S.banner = { text: _chap.ko, sub: (S.manualMap ? '이번 판 선택 · ' + _thx.ko : ('챕터 ' + (_chap.idx + 1) + '/6 · ' + _chap.tag + ' 스테이지')), kind: 'chapter', t: 0, dur: 3.0, col: _thx.col, idx: _chap.idx }; }
  S.zoom = S.zoomTarget = S.zoomCur = window.innerWidth > window.innerHeight ? 0.93 : 1.01; S.bossCam = 0; svBindZoom();
  S.killCombo = 0; S.evoFxT = 0; S.atkAnimT = 0; S.weaponAlt = false; S._lastBoomT = 0; S._v96rage = false; S._projHad = true;
  /* v88: FEVER 게이지/지속 · 연속 처치 콤보 · 보스 직전 경고 */
  S.fever = 0; S.feverT = 0; S.feverCount = 0; S.feverCombo = 0; S.feverComboT = 0; S.preBossWarned = false; S._feverFxT = 0;
  S._dmgNumT = 0; S._qMul = 1; S._qAcc = 0; S._qN = 0; S._qLast = 0; S._qDownAt = 0; S._qFastAcc = 0; try { const _dprRaw = window.devicePixelRatio || 1; const _uaA = (typeof navigator !== 'undefined' && navigator.userAgent) || ''; const _andMob = /Android/i.test(_uaA) || rush182Mobile(); const _pS185 = _andMob ? rush185GfxProfile() : null; const _capS = _andMob ? Math.min(rush185RawDpr(), _pS185 === 'high' ? RUSH_V185_DPR_HIGH_CAP : (_pS185 === 'low' ? RUSH_V185_DPR_LOW : RUSH_V185_DPR_STD_CAP)) : (W.quality === 'low' ? 1 : (W.dprCap || 2.25)); W.renderer.setPixelRatio(Math.min(_dprRaw, _capS)); S._basePr = W.renderer.getPixelRatio(); } catch (e) {} /* v90: 모바일 1.5 · 데스크톱 2.0 DPR 캡 · v151: ultra DPR 1 강제 제거(low 만 1 · 기본 2.25) · v182: 모바일 DPR 1.0 고정(픽셀 채움률 폭주 차단) */
  S.waveT = 13; S.waveN = 0; S.breaks = 0; /* v114(#57883): 첫 웨이브 11→13초 (초반 여유) */
  /* v183 병렬 4: 새 판은 perfTier t0 리셋(44742 배지 t0 고정 원인) · 서바이벌 모바일 DPR 하한/상한 1.0 계약 고정 */
  try { rush182ResetPerf(); S._qPr = 0; S._v183ShockT = 0; if (rush182Mobile()) { _RUSH185_DPR.slow = false; _RUSH185_DPR.fast = 0; const _c185s = Math.min(rush185RawDpr(), _pS185 === 'high' ? RUSH_V185_DPR_HIGH_CAP : (_pS185 === 'low' ? RUSH_V185_DPR_LOW : RUSH_V185_DPR_STD_CAP)); W.arcadeMaxDpr = _c185s; W.arcadeMinDpr = rush185DprFloor(_c185s); } } catch (e) {}
  /* v108(#56344): 돌발 보너스 몹 타이머 · 30초 웨이브 클라이맥스 · 진화 히트스톱 */
  S.hitstopT = 0; S.bonusMobT = rnd(22, 30); S.bonusMob = null; S.bonusMobsKilled = 0; S.bonusFlip = 0; S.bonusLog = null;
  S.climaxN = 0; S.climaxWarnFor = 0; S.climax = null; S.climaxCleared = 0; S.climaxLast = null;
  if (S.bonusChestMesh) S.bonusChestMesh.visible = false;
  if (S.breakables) S.breakables.forEach(b => { b.alive = true; b.grp.visible = true; b.grp.scale.setScalar(1); });
  S.breaksLeft = (S.breakables || []).length;
  S.cam.position.set(0, 24, 10); S.cam.lookAt(0, 0, 0); S.shake = 0;
  // 플레이어 히어로(선택한 5클래스 KayKit 모험가) 모델 + 리드 펫 사이드킥
  if (S.hero) { svDisposeHero(S.hero); S.hero = null; }
  if (S.pet) { svDisposePet(S.pet); S.pet = null; }
  const cls = _pcls;
  const hero = W.makeClassHero ? W.makeClassHero(cls, { height: 1.84 }) : null;
  if (hero) { S.scene.add(hero.group); S.hero = hero; hero.play('Idle', 1); svPrewarmHeroLayer(hero); try { hero.cur = '__warm__'; hero.play('Idle', 1); } catch (e) {} S.atkMove = false; S.heroLayEnters = 0; S.heroUpperSwaps = 0; }
  S.heroCls = cls;
  const lead = D.leader(); const key = lead && D.PETS[lead.key] ? lead.key : 'dog';
  const pet = W.makePet(key, { height: 0.62 }); if (pet) { S.scene.add(pet.group); S.pet = pet; S.petKey = key; S.petPos = { x: 0.9, z: 0.7 }; S.petCd = 1.0; }
  // 클래스 시작 특성 (스타터 공격 느낌)
  const cm = Object.assign({ aura: 1, xp: 1, armor: 0, crit: 0, cd: 1, label: _starter.ko + ' · ' + _starter.bonus }, _starter.mod || {});
  const up = D.game.arcade.svUpgrades || {};
  const cm2 = { dmg: cm.dmg * (1 + 0.08 * (up.atk || 0)), hp: cm.hp + 14 * (up.hp || 0), regen: 0.4 * (up.regen || 0), speed: cm.speed * (1 + 0.04 * (up.spd || 0)), aura: cm.aura, xp: (cm.xp || 1) * (1 + 0.08 * (up.xp || 0)), cd: Math.max(0.55, (cm.cd || 1) * (1 - 0.04 * (up.cd || 0))), magnet: 0.35 * (up.magnet || 0), proj: up.proj || 0, armor: cm.armor || 0, crit: cm.crit || 0, label: cm.label };
  S.classMod = cm2; S.extraProj = cm2.proj || 0; S.shake = 0; S.gold = 0; S.coinsGot = 0; S.startT = 0; S.dmgDealt = 0; S.crits = 0; S.rangedCd = {};
  S.player.maxHp += cm2.hp; S.player.hp = S.player.maxHp; S.player.speed *= cm2.speed;
  // 파티 동료 2마리 자동 포탑 비주얼
  S.orbiters = [];
  // 무기 비주얼: 오라 링
  if (S.auraMesh) S.auraMesh.visible = true;
  updateSurvivalAura();
  try { Sfx().annStart && Sfx().annStart(); } catch (e) {}
}
/* ================================================================ v10.10(?v=41) 몬스터 웨이브! 스프라이트 텍스처 · 3D 성검 · 지형 충돌 */
/* 캔버스에 직접 그린 크리스털 보석 텍스처 (외곽 어두운 림 + 세로로 길쭉한 마름모 파셋 + 밝은 하이라이트) */
function svSparkPath(x, cx, cy, r){
  x.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const rr = i % 2 ? r * 0.34 : r; const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; if (i === 0) x.moveTo(px, py); else x.lineTo(px, py); }
  x.closePath();
}
function svStarPath(x, cx, cy, R, r){
  x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r : R; const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; if (i === 0) x.moveTo(px, py); else x.lineTo(px, py); }
  x.closePath();
}
function svMakeGemTexture(cfg){
  const W0 = 128, H0 = 160, k = 2;
  const cv = document.createElement('canvas'); cv.width = W0 * k; cv.height = H0 * k;
  const x = cv.getContext('2d'); x.scale(k, k); x.lineJoin = 'round'; x.lineCap = 'round';
  const poly = [[64, 11], [111, 57], [96, 113], [64, 149], [32, 113], [17, 57]];
  const trace = () => { x.beginPath(); poly.forEach((p, i) => { if (i === 0) x.moveTo(p[0], p[1]); else x.lineTo(p[0], p[1]); }); x.closePath(); };
  /* v151(#66584): 잔디·돌바닥 위에서도 확 튀게 — ① 어두운 외곽 후광 ② 두꺼운 짙은 림 ③ 밝은 몸체 + 흰 림 ④ 반짝 별 확대 */
  trace(); x.save(); x.shadowColor = cfg.rim; x.shadowBlur = 15; x.strokeStyle = cfg.rim; x.lineWidth = 21; x.stroke(); x.restore();
  trace(); x.fillStyle = cfg.rim; x.fill();
  /* 본체 그라데이션 — 위쪽 꼭지 화사 → 아래로 짙어지는 발광 크리스털 */
  const g = x.createLinearGradient(20, 12, 108, 148); g.addColorStop(0, '#ffffff'); g.addColorStop(0.16, cfg.light); g.addColorStop(0.5, cfg.base); g.addColorStop(1, cfg.deep);
  trace(); x.fillStyle = g; x.fill();
  trace(); x.strokeStyle = cfg.light; x.lineWidth = 4.5; x.stroke();                               /* 안쪽 밝은 림 — 짙은 외곽 림과 강한 대비 */
  /* 파셋 컷 */
  x.save(); trace(); x.clip();
  x.beginPath(); x.moveTo(64, 20); x.lineTo(34, 56); x.lineTo(94, 56); x.closePath(); x.fillStyle = 'rgba(255,255,255,0.62)'; x.fill();               /* 상단 테이블면 */
  x.beginPath(); x.moveTo(34, 56); x.lineTo(64, 56); x.lineTo(64, 138); x.lineTo(31, 113); x.closePath(); x.fillStyle = 'rgba(255,255,255,0.34)'; x.fill(); /* 왼쪽 밝은 면 */
  x.beginPath(); x.moveTo(94, 56); x.lineTo(64, 56); x.lineTo(64, 138); x.lineTo(97, 113); x.closePath(); x.fillStyle = 'rgba(4,10,30,0.30)'; x.fill();    /* 오른쪽 어두운 면 */
  x.beginPath(); x.moveTo(64, 20); x.lineTo(64, 140); x.strokeStyle = 'rgba(255,255,255,0.78)'; x.lineWidth = 3; x.stroke();                              /* 세로 능선 */
  x.beginPath(); x.moveTo(15, 56); x.lineTo(113, 56); x.strokeStyle = 'rgba(255,255,255,0.34)'; x.lineWidth = 2; x.stroke();                                /* 테이블 경계 */
  x.beginPath(); x.moveTo(36, 62); x.lineTo(49, 43); x.lineTo(57, 46); x.lineTo(43, 68); x.closePath(); x.fillStyle = 'rgba(255,255,255,0.92)'; x.fill();    /* 광택 스트릭 */
  x.fillStyle = '#ffffff'; svSparkPath(x, 43, 33, 13); x.fill();                                                                                           /* 반짝 별 */
  x.restore();
  /* 또렷한 어두운 림 */
  trace(); x.strokeStyle = cfg.rim; x.lineWidth = 8; x.stroke();
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/* 캔버스에 직접 그린 매끈한 황금 코인 텍스처 — 다크골드 외곽선 + 밝은 황금 면 + 별 엠보 + 상단 광택 (v151 #66584: 더 짙은 외곽 후광·더 밝은 황금) */
function svMakeCoinTexture(){
  const S0 = 128, k = 2;
  const cv = document.createElement('canvas'); cv.width = S0 * k; cv.height = S0 * k;
  const x = cv.getContext('2d'); x.scale(k, k); x.lineJoin = 'round'; x.lineCap = 'round';
  const cx = 64, cy = 64, R = 52;
  x.save(); x.shadowColor = '#2e1600'; x.shadowBlur = 14; x.beginPath(); x.arc(cx, cy, R, 0, 6.2832); x.fillStyle = '#3a1c00'; x.fill(); x.lineWidth = 14; x.strokeStyle = '#3a1c00'; x.stroke(); x.restore(); /* 짙은 브라운 외곽 후광+외곽선 */
  const g = x.createRadialGradient(46, 40, 5, 64, 64, R); g.addColorStop(0, '#fffce6'); g.addColorStop(0.32, '#ffe44a'); g.addColorStop(0.72, '#ffc21a'); g.addColorStop(1, '#f09a0a');
  x.beginPath(); x.arc(cx, cy, R - 4, 0, 6.2832); x.fillStyle = g; x.fill();
  x.beginPath(); x.arc(cx, cy, R - 5.2, 0, 6.2832); x.strokeStyle = '#fff6b8'; x.lineWidth = 2.4; x.stroke();               /* 밝은 안쪽 테두리 */
  x.beginPath(); x.arc(cx, cy, R - 14, 0, 6.2832); x.strokeStyle = '#8a4a00'; x.lineWidth = 5.5; x.stroke();               /* 안쪽 홈 */
  x.beginPath(); x.arc(cx, cy, R - 17.5, 0, 6.2832); x.strokeStyle = 'rgba(255,250,210,0.95)'; x.lineWidth = 2.4; x.stroke();
  svStarPath(x, cx + 1.8, cy + 2.4, 21, 9.2); x.fillStyle = '#7a4200'; x.fill();                                           /* 별 엠보(그림자) */
  svStarPath(x, cx - 1, cy - 1.6, 21, 9.2); x.fillStyle = '#fff0a0'; x.fill();                                             /* 별 엠보(하이라이트) */
  svStarPath(x, cx - 1, cy - 1.6, 21, 9.2); x.strokeStyle = 'rgba(255,255,235,0.98)'; x.lineWidth = 2; x.stroke();
  x.beginPath(); x.ellipse(46, 34, 22, 10, -0.62, 0, 6.2832); x.fillStyle = 'rgba(255,255,255,0.78)'; x.fill();              /* 상단 광택 */
  x.fillStyle = '#ffffff'; svSparkPath(x, 100, 24, 15); x.fill(); x.fillStyle = 'rgba(255,255,255,0.95)'; svSparkPath(x, 27, 93, 8); x.fill(); /* 반짝임 */
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/* 실제 공전 3D 성검 — v10.11(?v=42): 뱀서(Vampire Survivors) King Bible 비율의 슬림 양날 검.
   모델 길이 = 2.23 단위(폼멜 -0.99 ~ 칼끝 +1.24) 고정 → svHolyMetrics 가 세계 크기(m)에 맞춰 스케일한다.
   아이콘(sword.webp = 강철 날 + 금 십자 가드 / celestial_sword.webp = 황금 날 + 날개 가드)와 실루엣 1:1 */
const SV_SWORD_MODEL_LEN = 2.23;
function svMakeSword(gold){
  const G = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({ color: gold ? 0xffc42a : 0xd9e6f5, emissive: gold ? 0xa85a00 : 0x28486b, emissiveIntensity: gold ? 0.42 : 0.26, metalness: gold ? 0.55 : 0.5, roughness: 0.28 });
  const edgeMat = new THREE.MeshBasicMaterial({ color: gold ? 0xfff3b0 : 0xf2fbff, transparent: true, opacity: gold ? 0.72 : 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const guardMat = new THREE.MeshStandardMaterial({ color: gold ? 0xffb81e : 0xffd45e, emissive: gold ? 0x6a3800 : 0x4a3200, emissiveIntensity: 0.45, metalness: 0.7, roughness: 0.3 });
  const gripMat = new THREE.MeshStandardMaterial({ color: gold ? 0x9a3d12 : 0x3b5a86, roughness: 0.8, metalness: 0.2 });
  /* 슬림 양날 (폭 0.17 · 두께 0.035) */
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 1.22), bladeMat); blade.position.z = 0.17; G.add(blade);
  /* 날 끝 쐐기 (4각 피라미드) */
  const tipGeo = new THREE.ConeGeometry(0.115, 0.46, 4); tipGeo.rotateY(Math.PI / 4); tipGeo.rotateX(Math.PI / 2);
  const tip = new THREE.Mesh(tipGeo, bladeMat); tip.position.z = 1.01; G.add(tip);
  /* 중앙 능선 + 날 밝은 선 */
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 1.14), edgeMat); ridge.position.z = 0.15; G.add(ridge);
  const edgeL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.045, 1.16), edgeMat); edgeL.position.set(-0.075, 0, 0.16); G.add(edgeL);
  const edgeR = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.045, 1.16), edgeMat); edgeR.position.set(0.075, 0, 0.16); G.add(edgeR);
  /* 십자 가드 (얇고 넓게) */
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.11), guardMat); guard.position.z = -0.48; G.add(guard);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: gold ? 0xfff6c8 : 0x4db8ff })); gem.position.z = -0.40; glyphFix(gem); G.add(gem);
  /* 손잡이 + 폼멜 */
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 6), gripMat); grip.rotation.x = Math.PI / 2; grip.position.z = -0.72; G.add(grip);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 6), guardMat); pom.position.z = -0.93; G.add(pom);
  if (gold) {
    /* 천상의 대검 — 가드 양옆 날개 깃 (celestial_sword 아이콘 실루엣) */
    const wingGeo = new THREE.BoxGeometry(0.24, 0.03, 0.1);
    const w1 = new THREE.Mesh(wingGeo, guardMat); w1.position.set(0.33, 0.02, -0.42); w1.rotation.y = -0.55; G.add(w1);
    const w2 = new THREE.Mesh(wingGeo, guardMat); w2.position.set(-0.33, 0.02, -0.42); w2.rotation.y = 0.55; G.add(w2);
  }
  G.visible = false;
  return { group: G };
}
function glyphFix(m){ m.scale.set(1, 1.5, 0.55); }
/* v10.11(?v=42): 뱀서 비율 메트릭 — 캐릭터 몸통(1.52m) = 1.0 기준
   일반 성검 Lv1~3 길이 1.20 / 1.38 / 1.56m (몸통의 0.79× ~ 1.03×) · 궤도 2.05 / 2.30 / 2.55m
   진화 천상의 대검 길이 1.90m (1.25×) · 궤도 2.95m · 5자루 */
const SV_HOLY_LEN = [1.20, 1.38, 1.56];
const SV_HOLY_ORBIT = [2.05, 2.30, 2.55];
const SV_HOLY_EVO_LEN = 1.90;
const SV_HOLY_EVO_ORBIT = 2.95;
const SV_BODY_H = 1.52;
function svHolyMetrics(w, S){
  const ev = !!w.evolved; const lvl = Math.max(1, Math.min(3, w.lvl || 1));
  const blast = (S && S.passives && S.passives.blast) || 0;
  const len = (ev ? SV_HOLY_EVO_LEN : SV_HOLY_LEN[lvl - 1]) * (1 + Math.min(0.18, blast * 0.035));
  const orbitR = (ev ? SV_HOLY_EVO_ORBIT : SV_HOLY_ORBIT[lvl - 1]) * (1 + Math.min(0.12, blast * 0.03));
  const scale = len / SV_SWORD_MODEL_LEN;
  const range = orbitR + len * 0.5 + 0.35;
  const n = Math.min((S && S.holyCap) || 8, lvl + (ev ? 2 : 0) + ((S && S.extraProj) || 0));
  const spd = (3.1 + lvl * 0.55) * (ev ? 1.55 : 1);
  return { ev: ev, lvl: lvl, len: len, orbitR: orbitR, scale: scale, range: range, n: n, spd: spd };
}
/* 지형 충돌 그리드 — 8m 셀 해시로 주변 충돌체만 조회 (400×400m 맵에서도 O(1)) */
const _svColBuf = [];
function svBuildColGrid(){
  const S = AR.sv; const cs = S.colCell = 8; const G = S.colGrid = {};
  (S.cols || []).forEach((c, i) => { const k = Math.floor(c.x / cs) + '_' + Math.floor(c.z / cs); (G[k] || (G[k] = [])).push(i); });
  S.colCount = (S.cols || []).length;
}
function svNearCols(x, z, out){
  const S = AR.sv; const G = S.colGrid; if (!G) return out; const cs = S.colCell;
  const cx = Math.floor(x / cs), cz = Math.floor(z / cs); out.length = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const b = G[(cx + i) + '_' + (cz + j)]; if (b) for (let k = 0; k < b.length; k++) out.push(b[k]); }
  return out;
}
/* 원형 충돌 슬라이딩 — 돌·기둥·비석·나무·등불을 통과하지 못하고 표면을 따라 미끄러짐 */
function svCollide(ent, rad){
  const S = AR.sv; const cols = S.cols; if (!cols || !cols.length || !S.colGrid) return false;
  let hit = false;
  for (let iter = 0; iter < 3; iter++) {
    const near = svNearCols(ent.x, ent.z, _svColBuf); let moved = false;
    for (let n = 0; n < near.length; n++) {
      const c = cols[near[n]]; if (c.hideForest && S.map === 'forest') continue; /* v94(#55133): 숲에서 숨긴 중앙 z축 기둥은 충돌도 없음 */ const dx = ent.x - c.x, dz = ent.z - c.z; const minD = c.r + rad; const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD) {
        const d = Math.sqrt(d2);
        const nx = d > 0.0001 ? dx / d : 1, nz = d > 0.0001 ? dz / d : 0;
        ent.x = c.x + nx * minD; ent.z = c.z + nz * minD; moved = true; hit = true;
      }
    }
    if (!moved) break;
  }
  return hit;
}
/* v114(#57916): 달빛 오로라 — 거친 픽셀 소용돌이 리본을 버리고 부드러운 512px 반투명 민트/라벤더 그라데이션 링 + 섬세한 별가루 */
function svMakeAuroraRibbonTexture(){
  const SZ = 512, cv = document.createElement('canvas'); cv.width = cv.height = SZ; const x = cv.getContext('2d'); const c = SZ / 2;
  x.clearRect(0, 0, SZ, SZ); x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  /* 1) 부드럽게 번지는 오로라 띠 3겹 — 민트(140,246,222) · 라벤더(196,170,255) · 달빛 화이트 */
  const bands = [
    { r: 0.84, w: 0.095, col: [140, 246, 222], a0: -0.25, a1: 2.55 },
    { r: 0.75, w: 0.075, col: [196, 170, 255], a0: 1.35, a1: 4.25 },
    { r: 0.885, w: 0.055, col: [220, 238, 255], a0: 3.25, a1: 5.95 }
  ];
  for (let i = 0; i < bands.length; i++) {
    const b = bands[i];
    try { x.filter = 'blur(9px)'; } catch (e) {}
    x.strokeStyle = 'rgba(' + b.col[0] + ',' + b.col[1] + ',' + b.col[2] + ',0.30)'; x.lineWidth = SZ * b.w;
    x.beginPath(); x.arc(c, c, SZ * b.r, b.a0, b.a1); x.stroke();
    x.strokeStyle = 'rgba(' + b.col[0] + ',' + b.col[1] + ',' + b.col[2] + ',0.22)'; x.lineWidth = SZ * b.w * 0.42;
    x.beginPath(); x.arc(c, c, SZ * (b.r + 0.012), b.a0 + 0.35, b.a1 - 0.25); x.stroke();
  }
  try { x.filter = 'none'; } catch (e) {}
  /* 2) 섬세한 별가루 — 작은 부드러운 빛 점(픽셀 각짐 0) */
  let seed = 7331; const rnd2 = () => { seed = (seed * 16807) % 2147483647; return (seed & 0xffff) / 0xffff; };
  for (let i = 0; i < 104; i++) {
    const a = rnd2() * Math.PI * 2, rr = SZ * (0.64 + rnd2() * 0.30), px = c + Math.cos(a) * rr, py = c + Math.sin(a) * rr;
    const sz = 0.9 + rnd2() * 1.6; const col = i % 3 === 0 ? '196,170,255' : '150,246,226';
    const gg = x.createRadialGradient(px, py, 0, px, py, sz * 3.4);
    gg.addColorStop(0, 'rgba(255,255,255,' + (0.55 + rnd2() * 0.38).toFixed(2) + ')');
    gg.addColorStop(0.32, 'rgba(' + col + ',' + (0.30 + rnd2() * 0.28).toFixed(2) + ')');
    gg.addColorStop(1, 'rgba(' + col + ',0)');
    x.fillStyle = gg; x.beginPath(); x.arc(px, py, sz * 3.4, 0, Math.PI * 2); x.fill();
  }
  x.restore();
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; tex.needsUpdate = true; return tex;
}
function svMakeAuraTexture(evolved){
  const SZ = 512, cv = document.createElement('canvas'); cv.width = cv.height = SZ; const x = cv.getContext('2d'); const c = SZ / 2;
  x.clearRect(0, 0, SZ, SZ);
  /* 1) 512px 부드러운 그라데이션 링 — 중심은 완전 투명, 바깥 65~99%가 민트→라벤더→달빛 화이트로 은은하게 번짐 */
  const g = x.createRadialGradient(c, c, SZ * 0.30, c, c, c);
  if (evolved) {
    g.addColorStop(0, 'rgba(255,214,120,0)'); g.addColorStop(0.60, 'rgba(255,224,150,0.015)');
    g.addColorStop(0.74, 'rgba(255,208,140,0.07)'); g.addColorStop(0.84, 'rgba(210,170,255,0.14)');
    g.addColorStop(0.92, 'rgba(255,222,150,0.24)'); g.addColorStop(0.965, 'rgba(255,244,214,0.34)');
    g.addColorStop(0.99, 'rgba(255,230,170,0.10)'); g.addColorStop(1, 'rgba(255,230,170,0)');
  } else {
    g.addColorStop(0, 'rgba(140,246,222,0)'); g.addColorStop(0.58, 'rgba(140,246,222,0.015)');
    g.addColorStop(0.72, 'rgba(140,246,222,0.065)'); g.addColorStop(0.83, 'rgba(190,178,255,0.13)');
    g.addColorStop(0.915, 'rgba(160,240,226,0.22)'); g.addColorStop(0.962, 'rgba(224,244,255,0.30)');
    g.addColorStop(0.99, 'rgba(190,220,255,0.09)'); g.addColorStop(1, 'rgba(190,220,255,0)');
  }
  x.fillStyle = g; x.beginPath(); x.arc(c, c, c, 0, Math.PI * 2); x.fill();
  /* 2) 은은한 흐름 띠 2겹 (blur 로 각짐 없이) */
  x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  const ringCols = evolved ? [[255,220,150], [214,170,255]] : [[140,246,222], [196,170,255]];
  for (let band = 0; band < 2; band++) {
    try { x.filter = 'blur(7px)'; } catch (e) {}
    x.strokeStyle = 'rgba(' + ringCols[band][0] + ',' + ringCols[band][1] + ',' + ringCols[band][2] + ',0.22)';
    x.lineWidth = SZ * (band ? 0.036 : 0.052);
    for (let k = 0; k < 6; k++) {
      const a0 = band * 1.1 + k * 1.047 + 0.25, a1 = a0 + 0.78;
      x.beginPath(); x.arc(c, c, SZ * (band ? 0.845 : 0.895), a0, a1); x.stroke();
    }
  }
  try { x.filter = 'none'; } catch (e) {}
  /* 3) 별가루 — 작고 고운 부드러운 빛 점 84개 */
  let seed = evolved ? 977 : 431;
  const rnd2 = () => { seed = (seed * 16807) % 2147483647; return (seed & 0xffff) / 0xffff; };
  for (let i = 0; i < 84; i++) {
    const a = rnd2() * Math.PI * 2, rr = SZ * (0.60 + rnd2() * 0.36), px = c + Math.cos(a) * rr, py = c + Math.sin(a) * rr;
    const sz = 0.7 + rnd2() * 1.4;
    const col = evolved ? (i % 2 ? '255,236,180' : '214,170,255') : (i % 2 ? '150,246,226' : '196,170,255');
    const gg = x.createRadialGradient(px, py, 0, px, py, sz * 3.2);
    gg.addColorStop(0, 'rgba(255,255,255,' + (0.5 + rnd2() * 0.4).toFixed(2) + ')');
    gg.addColorStop(0.35, 'rgba(' + col + ',' + (0.28 + rnd2() * 0.26).toFixed(2) + ')');
    gg.addColorStop(1, 'rgba(' + col + ',0)');
    x.fillStyle = gg; x.beginPath(); x.arc(px, py, sz * 3.2, 0, Math.PI * 2); x.fill();
  }
  x.restore();
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/* ================================================================ v46(?v=46, #47333) 몬스터 웨이브! 맵 3종 테마
   속삭임 숲(기존 청록 초원) · 황금 사막(모래 바닥 + 사암 기둥/선인장 + 석양) · 달빛 유적(남보라 석재 + 고대 기둥/발광 결정 + 달빛)
   충돌체(S.cols 582개)·3D 성검·젬/금화·보물상자 로직은 100% 그대로 — 시각 테마만 교체한다. */
const SV_THEMES = {
  forest: { key: 'forest', ko: '속삭임 숲', sub: '청록 초원 · 바위와 나무', col: '#7FF3BF',
    bg: 0x0b1830, fog: 0x0f2038, hemi: [0x9fc0ff, 0x143a2c, 0.36], dir: 0xbcd8ff, dirI: 0.55, dirPos: [-12, 22, 8], fill: 0x6f8cff, fillI: 0.16, amb: 0x223355, ambI: 0.14,
    floorCol: 0xd6f0de, plazaCol: 0x54678f, rimCol: 0x3f4f70, pathCol: 0x3e2e1e,
    pilCol: 0x7d8bb0, capCol: 0xa4b2d0, rockCol: 0x2c3e3a, graveCol: 0x364744, lanternPostCol: 0x4a3626, lanternCol: 0xffc56a, ringCol: 0x8fd3ff, moonCol: 0x9fd4ff, /* v94(#55133): 숲 바위·비석을 창백한 회색(4c5a72·5a6880) → 깊은 이끼 암석 톤(2c3e3a·364744) */
    fogNear: 34, fogFar: 126, floorEnv: 0.14, floorRough: 0.88, lightMul: 1.08 },
  desert: { key: 'desert', ko: '황금 사막', sub: '따뜻한 모래 · 사암 기둥과 선인장 · 석양', col: '#FFD27A',
    bg: 0x3a1d2b, fog: 0x8a4a2c, hemi: [0xffdca4, 0x7a4220, 0.50], dir: 0xffa24a, dirI: 0.95, dirPos: [-24, 12, -8], fill: 0xff6f5c, fillI: 0.20, amb: 0x4a2418, ambI: 0.16,
    floorCol: 0xffffff, plazaCol: 0xd9a45c, rimCol: 0xb98346, pathCol: 0xc9925a,
    pilCol: 0xdaa15c, capCol: 0xe9bd7c, rockCol: 0xc8915a, graveCol: 0xe0b070, lanternPostCol: 0x6a4526, lanternCol: 0xffb056, ringCol: 0xffd27a, moonCol: 0xffc46a,
    fogNear: 32, fogFar: 122, floorEnv: 0.10, floorRough: 0.94, lightMul: 1.00 },
  ruins: { key: 'ruins', ko: '달빛 유적', sub: '남보라 석재 · 고대 기둥과 발광 결정 · 달빛', col: '#B7A4FF',
    bg: 0x0f0c2a, fog: 0x1c1842, hemi: [0xb8b0ff, 0x241c44, 0.44], dir: 0xcfc8ff, dirI: 0.68, dirPos: [10, 24, -6], fill: 0x6a5cff, fillI: 0.22, amb: 0x2a2455, ambI: 0.16,
    floorCol: 0xffffff, plazaCol: 0x6c62a8, rimCol: 0x4a427e, pathCol: 0x3e3868,
    pilCol: 0x7a72b8, capCol: 0x9a90d8, rockCol: 0x5d5894, graveCol: 0x655e9e, lanternPostCol: 0x3a3468, lanternCol: 0xa898ff, ringCol: 0xb7a4ff, moonCol: 0xc9c2ff,
    fogNear: 30, fogFar: 114, floorEnv: 0.12, floorRough: 0.88, lightMul: 1.04 },
  /* v53: 5판마다 바뀌는 6챕터 바이옴 (1~5 숲 · 6~10 사막 · 11~15 설원 · 16~20 늪 · 21~25 화산 · 26~30 하늘섬) */
  snow: { key: 'snow', ko: '서리 설원', short: '설원', sub: '눈과 얼음 · 눈 덮인 소나무와 빙결 수정 · 차가운 햇살', col: '#BFE8FF', sparkCol: 0xdff4ff,
    bg: 0x7496bd, fog: 0x8ea9c9, hemi: [0xbfd8f2, 0x3c587c, 0.52], dir: 0xdfeaff, dirI: 0.74, dirPos: [-14, 26, 10], fill: 0x7fa8d8, fillI: 0.22, amb: 0x3f5d84, ambI: 0.24,
    floorCol: 0x4f76a4, plazaCol: 0x7f9fc4, rimCol: 0x5f80a8, pathCol: 0x7f9fc4,
    pilCol: 0x93b1d0, capCol: 0xcfe0f2, rockCol: 0x7b9ab8, graveCol: 0x93b0cc, lanternPostCol: 0x4f6e90, lanternCol: 0xaee4ff, ringCol: 0x9fe0ff, moonCol: 0xbcd4ec,
    fogNear: 36, fogFar: 132, floorEnv: 0.20, floorRough: 0.80, lightMul: 0.90 },
  swamp: { key: 'swamp', ko: '수정 늪', short: '늪', sub: '짙은 이끼늪과 발광 버섯 · 초록 포자 안개 · 형광 연두', col: '#9DFF7A', sparkCol: 0xc8ff7a,
    bg: 0x0c2014, fog: 0x1e3e26, hemi: [0x9fe0a0, 0x162a12, 0.48], dir: 0xa8ffb0, dirI: 0.66, dirPos: [8, 20, -10], fill: 0x4cd07a, fillI: 0.26, amb: 0x21402a, ambI: 0.22,
    floorCol: 0xffffff, plazaCol: 0x54764a, rimCol: 0x34522e, pathCol: 0x3c341e,
    pilCol: 0x5f7a52, capCol: 0x7f9a6a, rockCol: 0x44583c, graveCol: 0x4b6646, lanternPostCol: 0x3a4a2a, lanternCol: 0x9dff6a, ringCol: 0x8dff7a, moonCol: 0xc8ff9f,
    fogNear: 26, fogFar: 100, floorEnv: 0.10, floorRough: 0.92, lightMul: 1.10 },
  volcano: { key: 'volcano', ko: '불꽃 화산', short: '화산', sub: '검은 현무암과 용암 균열 · 화산재 안개 · 타오르는 주황', col: '#FF9A4A', sparkCol: 0xffa24a,
    bg: 0x2a0e0c, fog: 0x5a1f14, hemi: [0xffb48a, 0x3a0e08, 0.42], dir: 0xff9a5a, dirI: 0.92, dirPos: [-10, 18, -12], fill: 0xff4a2a, fillI: 0.32, amb: 0x42160e, ambI: 0.22,
    floorCol: 0xffffff, plazaCol: 0x5a2a22, rimCol: 0x3a1a14, pathCol: 0x3a1a12,
    pilCol: 0x5a3a34, capCol: 0x7a4a40, rockCol: 0x3a2622, graveCol: 0x4a2e28, lanternPostCol: 0x3a2018, lanternCol: 0xff7a2e, ringCol: 0xff8a3c, moonCol: 0xffa050,
    fogNear: 27, fogFar: 106, floorEnv: 0.12, floorRough: 0.90, lightMul: 1.06 },
  sky: { key: 'sky', ko: '하늘섬', short: '하늘', sub: '구름 바다와 무지개 수정 · 옅은 하늘 안개 · 백색 햇살', col: '#FFE9A8', sparkCol: 0xfff6c8,
    bg: 0x8fd0ff, fog: 0xe6f5ff, hemi: [0xffffff, 0xbfe2ff, 0.92], dir: 0xffffff, dirI: 1.12, dirPos: [-10, 28, 12], fill: 0xffe6ff, fillI: 0.36, amb: 0xa8c8ff, ambI: 0.34,
    floorCol: 0xffffff, plazaCol: 0xdcecff, rimCol: 0xa8d0f8, pathCol: 0xf0f8ff,
    pilCol: 0xe8f2ff, capCol: 0xffffff, rockCol: 0xcfe6ff, graveCol: 0xe0f0ff, lanternPostCol: 0x9fc0e8, lanternCol: 0xfff2c0, ringCol: 0xffffff, moonCol: 0xffffff,
    fogNear: 40, fogFar: 144, floorEnv: 0.22, floorRough: 0.80, lightMul: 0.90 }
};
W.SV_THEMES = SV_THEMES;
/* v53: 5판 단위 6챕터 — 스테이지 → 바이옴 자동 배정 */
const SV_CHAPTERS = [
  { from: 1,  to: 5,  theme: 'forest',  ko: '1챕터 · 속삭임 숲',  tag: '1~5' },
  { from: 6,  to: 10, theme: 'desert',  ko: '2챕터 · 황금 사막',  tag: '6~10' },
  { from: 11, to: 15, theme: 'snow',    ko: '3챕터 · 서리 설원',  tag: '11~15' },
  { from: 16, to: 20, theme: 'swamp',   ko: '4챕터 · 수정 늪',    tag: '16~20' },
  { from: 21, to: 25, theme: 'volcano', ko: '5챕터 · 불꽃 화산',  tag: '21~25' },
  { from: 26, to: 30, theme: 'sky',     ko: '6챕터 · 하늘섬',     tag: '26~30' }
];
W.SV_CHAPTERS = SV_CHAPTERS;
W.SV_THEME_ORDER = ['forest', 'desert', 'snow', 'swamp', 'volcano', 'sky'];
/* v82: 어두운 바닥(숲·사막·늪·화산)에서 Sakuga HD VFX가 묻히지 않도록 테마별 크기·명도·광휘 보정 — 밝은 설원·하늘섬은 기본값 */
const SV_SAKU_BOOST = {
  forest:  { size: 1.16, bright: 1.30, glow: 0.40, rim: 0.00 },  /* 달빛 남색 이끼숲 */
  desert:  { size: 1.04, bright: 0.92, glow: 0.00, rim: 0.72, rimColor: 0x123a66 },  /* v83: 밝은 모래 — 클리핑 제거 · 진한 테두리 */
  ruins:   { size: 1.12, bright: 1.24, glow: 0.34, rim: 0.00 },  /* 남보라 유적 */
  snow:    { size: 1.00, bright: 0.92, glow: 0.00, rim: 0.62, rimColor: 0x16406e },  /* v83: 밝은 설원 — 클리핑 제거 · 테두리 대비 */
  swamp:   { size: 1.18, bright: 1.34, glow: 0.42, rim: 0.00 },  /* 짙은 이끼 늪 */
  volcano: { size: 1.20, bright: 1.40, glow: 0.46, rim: 0.00 },  /* 검은 현무암 — 가장 어둡다 */
  sky:     { size: 1.00, bright: 0.92, glow: 0.00, rim: 0.56, rimColor: 0x15456f }   /* v83: 밝은 하늘섬 — 클리핑 제거 · 테두리 대비 */
};
W.SV_SAKU_BOOST = SV_SAKU_BOOST;
function svSakBoost(){ const S = AR.sv; const c = S && S.map ? SV_SAKU_BOOST[S.map] : null; return c || SV_SAKU_BOOST.forest; }
W.svSakBoost = svSakBoost;
/* 몬스터 웨이브! 전용 Sakuga 래퍼 — v164: 2D 플립북 폐지 → 3D LowPolyVFX (리본·파편·충격파) 로 대체 */
W.svSak = function(scene, effect, o){
  if (!D.Sakuga) return null;
  /* v148 저사양: 잔상·장식 임팩트 상한 — 잡몹 스플래시/가벼운 히트 스파크 생략 · 초당 16회 상한 */
  const _Sv = AR.sv;
  if (_Sv && _Sv.cfg && svLowSpec(_Sv)) {
    if (effect === 'impact_splash' || effect === 'hit_spark_light') return null;
    const _nw = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (W._svSakLowT && _nw - W._svSakLowT < 60) return null;
    W._svSakLowT = _nw;
  }
  /* v164: D.Sakuga.play(scene, effect, op) 2D 스프라이트 호출 제거 — 3D 경로만 실행하고 동일 계약({played:1})을 반환 */
  const rec = { played: 1, v164: '3d' };
  return svSak3D(scene, effect, o || {}, rec);
};
function svChapterFor(stage){ const i = ((Math.floor((Math.max(1, stage | 0) - 1) / 5) % 6) + 6) % 6; return Object.assign({ idx: i, cycle: Math.floor((Math.max(1, stage | 0) - 1) / 30) + 1 }, SV_CHAPTERS[i]); } /* v84: 31+ 도 5판 단위 6바이옴 무한 순환 */
W.svChapterFor = svChapterFor;
W.svTheme = function(k){ return SV_THEMES[k] || SV_THEMES.forest; };

/* 지오메트리 병합(비인덱스) — 선인장·발광 결정 인스턴스 1 드로우콜용 */
function svMergeGeos(parts){
  const pos = [], nor = [], col = [];
  const tc = new THREE.Color();
  parts.forEach((part) => {
    const g = part[0]; const c = g.index ? g.toNonIndexed() : g.clone();
    const tx = part[1] || 0, ty = part[2] || 0, tz = part[3] || 0, rz = part[4] || 0;
    if (tx || ty || tz || rz) { const m = new THREE.Matrix4().makeRotationZ(rz); m.setPosition(tx, ty, tz); c.applyMatrix4(m); }
    const pa = c.attributes.position, na = c.attributes.normal; const hasCol = part[5] != null; if (hasCol) tc.set(part[5]);
    for (let i = 0; i < pa.count; i++) { pos.push(pa.getX(i), pa.getY(i), pa.getZ(i)); nor.push(na.getX(i), na.getY(i), na.getZ(i)); if (hasCol) col.push(tc.r, tc.g, tc.b); }
    try { c.dispose(); } catch (e) {}
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (col.length) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  return geo;
}
/* ==== v48(?v=48): 몬스터 웨이브! 3맵 바닥·중앙 광장·흙길 절차 텍스처 (불규칙 모자이크 + 풍화/침식 블렌딩 + 잔돌/꽃 디테일 · ① 톤 명암만 유지) ==== */
/* 공용: 캔버스 → sRGB 타일 텍스처 */
function svCanvasTex(c, rx, ry){
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rx) t.repeat.set(rx, ry || rx);
  t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/* 공용: 불규칙 다각형 돌 꼭짓점 (로컬 좌표 · 중심 0,0) */
function svStonePts(r, n, jit, rng, rot){
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = (rot || 0) + (k / n) * TAU + (rng() - 0.5) * (TAU / n) * 0.42;
    const rr = r * (1 - jit + rng() * jit * 2);
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  return pts;
}
/* 공용: 돌 하나 — 채움 + 안쪽 베벨 그라데이션(윗면 밝게·아래 어둡게) + 둥근 외곽선 */
function svDrawStone(x, pts, fill){
  let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
  x.beginPath();
  for (let i = 0; i < pts.length; i++) { const p = pts[i]; if (p[0] < minx) minx = p[0]; if (p[0] > maxx) maxx = p[0]; if (p[1] < miny) miny = p[1]; if (p[1] > maxy) maxy = p[1]; if (i === 0) x.moveTo(p[0], p[1]); else x.lineTo(p[0], p[1]); }
  x.closePath();
  x.fillStyle = fill; x.fill();
  x.save(); x.clip();
  const g = x.createLinearGradient(minx, miny, maxx, maxy);
  g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(0.42, 'rgba(255,255,255,0)'); g.addColorStop(0.70, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.26)');
  x.fillStyle = g; x.fillRect(minx - 3, miny - 3, maxx - minx + 6, maxy - miny + 6);
  x.fillStyle = 'rgba(255,255,255,.10)';
  x.beginPath(); x.arc(minx + (maxx - minx) * 0.3, miny + (maxy - miny) * 0.32, 1.6, 0, TAU); x.fill();
  x.beginPath(); x.arc(minx + (maxx - minx) * 0.62, miny + (maxy - miny) * 0.6, 1.1, 0, TAU); x.fill();
  x.restore();
  x.lineJoin = 'round'; x.strokeStyle = 'rgba(8,12,26,.42)'; x.lineWidth = 3; x.stroke();
}
function svWrapFn(x, S){
  return (px, py, pad, fn) => { const xs = [0], ys = [0]; if (px < pad) xs.push(S); if (px > S - pad) xs.push(-S); if (py < pad) ys.push(S); if (py > S - pad) ys.push(-S); for (const ox of xs) for (const oy of ys) { x.save(); x.translate(ox, oy); fn(); x.restore(); } };
}
/* v48: 속삭임 숲 바닥 — 이음매 없는 이끼 잔디 1024 (부드러운 큰 얼룩 + 이끼 뭉치 + 풀잎 + 토끼풀·들꽃·잔돌·마른가지) */
function svMakeForestFloorV48(){
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const rng = D._rng(48011); const wrap = svWrapFn(x, S);
  x.fillStyle = '#1d4a35'; x.fillRect(0, 0, S, S);
  /* 1) 넓고 부드러운 명도·색조 얼룩 (하드한 타원 반복 제거) */
  for (let i = 0; i < 46; i++) {
    const px = rng() * S, py = rng() * S, r0 = 80 + rng() * 130;
    const hue = i % 3 === 0 ? '58,128,84,' : i % 3 === 1 ? '16,54,40,' : '12,46,34,';
    const a0 = 0.30 + rng() * 0.22;
    wrap(px, py, r0, () => { const g = x.createRadialGradient(px, py, 0, px, py, r0); g.addColorStop(0, 'rgba(' + hue + a0 + ')'); g.addColorStop(0.55, 'rgba(' + hue + (a0 * 0.5) + ')'); g.addColorStop(1, 'rgba(' + hue + '0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r0, 0, TAU); x.fill(); });
  }
  /* 2) 중간 크기 이끼 뭉치 — 불규칙한 여러 원을 겹쳐 자연스럽게 */
  for (let i = 0; i < 110; i++) {
    const px = rng() * S, py = rng() * S, r0 = 12 + rng() * 26;
    const col2 = ['rgba(24,74,50,.5)', 'rgba(40,100,66,.44)', 'rgba(52,118,78,.36)', 'rgba(18,60,44,.5)'][(rng() * 4) | 0];
    const bl = []; for (let q = 0; q < 4; q++) bl.push([(rng() - 0.5) * r0 * 1.5, (rng() - 0.5) * r0 * 1.5, r0 * (0.5 + rng() * 0.5), r0 * (0.34 + rng() * 0.34), rng() * 3]);
    wrap(px, py, r0 * 2, () => { x.fillStyle = col2; for (let q = 0; q < 4; q++) { const b = bl[q]; x.beginPath(); x.ellipse(px + b[0], py + b[1], b[2], b[3], b[4], 0, TAU); x.fill(); } });
  }
  /* 3) 흙 내음 나는 어두운 흙바닥 얼룩 + 마른가지 */
  for (let i = 0; i < 16; i++) {
    const px = rng() * S, py = rng() * S, r0 = 26 + rng() * 40;
    wrap(px, py, r0, () => { const g = x.createRadialGradient(px, py, 0, px, py, r0); g.addColorStop(0, 'rgba(48,42,26,.42)'); g.addColorStop(0.6, 'rgba(48,42,26,.2)'); g.addColorStop(1, 'rgba(48,42,26,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r0, 0, TAU); x.fill(); });
  }
  for (let i = 0; i < 26; i++) {
    const px = rng() * S, py = rng() * S, ln = 10 + rng() * 16, a2 = rng() * TAU, w0 = 1.4 + rng() * 1.4;
    x.strokeStyle = 'rgba(120,94,54,.5)'; x.lineWidth = w0;
    wrap(px, py, 26, () => { x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a2) * ln, py + Math.sin(a2) * ln); x.stroke(); });
  }
  /* 4) 잔디 풀잎 — 1024px(≈10.45m) 기준 4~9cm 길이 */
  for (let i = 0; i < 5200; i++) {
    const r = rng(); const px = rng() * S, py = rng() * S, ln = 4 + rng() * 6, a2 = -Math.PI / 2 + (rng() - 0.5) * 1.0, w = 1 + rng() * 1.3;
    x.strokeStyle = r < 0.38 ? 'rgba(26,80,52,.72)' : r < 0.72 ? 'rgba(78,150,96,.62)' : 'rgba(132,200,124,.48)'; x.lineWidth = w;
    wrap(px, py, 12, () => { x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a2) * ln, py + Math.sin(a2) * ln); x.stroke(); });
  }
  /* 5) 토끼풀 뭉치 */
  for (let i = 0; i < 34; i++) {
    const px = rng() * S, py = rng() * S, r0 = 2.4 + rng() * 1.8, rot = rng() * TAU; const cc = i % 2 ? 'rgba(98,178,108,.8)' : 'rgba(66,146,92,.82)';
    wrap(px, py, 12, () => { x.fillStyle = cc; for (let q = 0; q < 3; q++) { const a2 = rot + q * TAU / 3; x.beginPath(); x.arc(px + Math.cos(a2) * r0, py + Math.sin(a2) * r0, r0, 0, TAU); x.fill(); } });
  }
  /* 6) 들꽃 — 흰·노랑·연하늘·분홍 */
  const fl = ['rgba(255,252,235,.92)', 'rgba(255,236,140,.95)', 'rgba(186,224,255,.88)', 'rgba(255,178,212,.9)'];
  for (let i = 0; i < 150; i++) {
    const px = rng() * S, py = rng() * S, fr = 1.6 + rng() * 1.8, cc = fl[(rng() * fl.length) | 0], rot = rng() * TAU;
    wrap(px, py, 10, () => { x.fillStyle = cc; for (let q = 0; q < 5; q++) { const a2 = rot + q * TAU / 5; x.beginPath(); x.arc(px + Math.cos(a2) * fr, py + Math.sin(a2) * fr, fr * 0.62, 0, TAU); x.fill(); } x.fillStyle = 'rgba(255,190,60,.95)'; x.beginPath(); x.arc(px, py, fr * 0.5, 0, TAU); x.fill(); });
  }
  /* 7) 잔돌 */
  for (let i = 0; i < 60; i++) {
    const px = rng() * S, py = rng() * S, pr = 2 + rng() * 3.6, rot = rng() * 3; const cc = ['#6f7f9c', '#8a98b0', '#5f6f8c', '#7c8aa4'][(rng() * 4) | 0];
    wrap(px, py, 10, () => { x.fillStyle = 'rgba(8,16,22,.4)'; x.beginPath(); x.ellipse(px + 1, py + 1.4, pr, pr * 0.7, rot, 0, TAU); x.fill(); x.fillStyle = cc; x.beginPath(); x.ellipse(px, py, pr, pr * 0.7, rot, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.arc(px - pr * 0.25, py - pr * 0.25, pr * 0.32, 0, TAU); x.fill(); });
  }
  return svCanvasTex(c, 44, 44);
}
/* v48: 황금 사막 바닥 — 이음매 없는 모래 1024 (소프트 사구 빛 얼룩 + 바람결 + 고운 모래 알갱이 + 잔돌·마른가지) */
function svMakeSandFloorTex(){
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const rng = D._rng(48012); const wrap = svWrapFn(x, S);
  x.fillStyle = '#e8bb7c'; x.fillRect(0, 0, S, S);
  /* 1) 큰 모래빛 얼룩 — 부드러운 원형 그라데이션 (하드한 타원 ❌) */
  for (let i = 0; i < 44; i++) {
    const px = rng() * S, py = rng() * S, r0 = 90 + rng() * 150;
    const col3 = i % 2 === 0 ? '250,222,168,' : '204,146,86,'; const a0 = 0.26 + rng() * 0.22;
    wrap(px, py, r0, () => { const g = x.createRadialGradient(px, py, 0, px, py, r0); g.addColorStop(0, 'rgba(' + col3 + a0 + ')'); g.addColorStop(0.55, 'rgba(' + col3 + (a0 * 0.5) + ')'); g.addColorStop(1, 'rgba(' + col3 + '0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r0, 0, TAU); x.fill(); });
  }
  /* 2) 사구 바람결 — 길게 흐르는 완만한 곡선 (굵은 빛 띠 + 가는 그림자 선) */
  for (let i = 0; i < 20; i++) {
    const y0 = rng() * S, amp = 8 + rng() * 16, ph = rng() * 6, fr2 = 0.008 + rng() * 0.01, w = 5 + rng() * 11, light = i % 2 === 0;
    const pts = []; for (let px = -20; px <= S + 20; px += 16) pts.push([px, y0 + Math.sin(px * fr2 + ph) * amp + Math.sin(px * fr2 * 2.3 + ph * 1.7) * amp * 0.32]);
    const col3 = light ? 'rgba(252,228,178,.30)' : 'rgba(178,120,62,.20)';
    for (const oy of [0, -S, S]) { x.save(); x.translate(0, oy); x.strokeStyle = col3; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); pts.forEach((p, k2) => k2 ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); x.restore(); }
  }
  for (let i = 0; i < 30; i++) {
    const y0 = rng() * S, amp = 4 + rng() * 9, ph = rng() * 6, fr2 = 0.013 + rng() * 0.012, w = 1.4 + rng() * 1.8, light = i % 2 === 0;
    const pts = []; for (let px = -20; px <= S + 20; px += 14) pts.push([px, y0 + Math.sin(px * fr2 + ph) * amp]);
    const col3 = light ? 'rgba(255,242,208,.38)' : 'rgba(166,108,52,.24)';
    for (const oy of [0, -S, S]) { x.save(); x.translate(0, oy); x.strokeStyle = col3; x.lineWidth = w; x.beginPath(); pts.forEach((p, k2) => k2 ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); x.restore(); }
  }
  /* 3) 고운 모래 알갱이 */
  for (let i = 0; i < 9000; i++) {
    const px = rng() * S, py = rng() * S, pr = 0.7 + rng() * 1.0; x.fillStyle = i % 2 ? 'rgba(255,246,220,.5)' : 'rgba(150,96,46,.25)';
    x.beginPath(); x.arc(px, py, pr, 0, TAU); x.fill();
  }
  /* 4) 잔돌·자갈 — 살짝 그림자 + 하이라이트 */
  for (let i = 0; i < 90; i++) {
    const px = rng() * S, py = rng() * S, pr = 2 + rng() * 3.6, rot = rng() * 3; const cc = ['#9d7448', '#b58a56', '#8a6a46', '#a3825c', '#8f8064'][(rng() * 5) | 0];
    wrap(px, py, 12, () => { x.fillStyle = 'rgba(110,70,30,.3)'; x.beginPath(); x.ellipse(px + 1, py + 1.6, pr, pr * 0.7, rot, 0, TAU); x.fill(); x.fillStyle = cc; x.beginPath(); x.ellipse(px, py, pr, pr * 0.7, rot, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,236,200,.36)'; x.beginPath(); x.arc(px - pr * 0.24, py - pr * 0.24, pr * 0.34, 0, TAU); x.fill(); });
  }
  /* 5) 마른 가지 · 작은 갈라진 틈 */
  for (let i = 0; i < 26; i++) {
    const px = rng() * S, py = rng() * S, ln = 9 + rng() * 10, a2 = rng() * TAU;
    x.strokeStyle = 'rgba(146,108,52,.45)'; x.lineWidth = 1.4;
    wrap(px, py, 24, () => { x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a2) * ln, py + Math.sin(a2) * ln); x.lineTo(px + Math.cos(a2 + 0.5) * ln * 0.6, py + Math.sin(a2 + 0.5) * ln * 0.6); x.stroke(); });
  }
  return svCanvasTex(c, 28, 28);
}
/* v48: 달빛 유적 바닥 — 이음매 없는 남보라 불규칙 깃발 돌 모자이크 1024 (빠진 돌·균열·달빛 얼룩·발광 가루) */
function svMakeRuinFloorTex(){
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const rng = D._rng(48013); const wrap = svWrapFn(x, S);
  x.fillStyle = '#141132'; x.fillRect(0, 0, S, S);
  /* 1) 달빛·오로라 얼룩 (부드러운 빛 번짐) */
  for (let i = 0; i < 26; i++) {
    const px = rng() * S, py = rng() * S, r0 = 90 + rng() * 150;
    const col3 = i % 3 === 0 ? '128,116,255,' : i % 3 === 1 ? '86,176,224,' : '72,62,168,'; const a0 = 0.16 + rng() * 0.14;
    const g = x.createRadialGradient(px, py, 0, px, py, r0); g.addColorStop(0, 'rgba(' + col3 + a0 + ')'); g.addColorStop(0.55, 'rgba(' + col3 + (a0 * 0.5) + ')'); g.addColorStop(1, 'rgba(' + col3 + '0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r0, 0, TAU); x.fill();
  }
  /* 2) 불규칙 깃발 돌 모자이크 — 줄마다 반 칸 엇갈린 8×8 지터 그리드, 일부 빠진 돌 */
  const G = 8, cell = S / G;
  const pal = ['#3a3570', '#332e66', '#413b7c', '#2d2861', '#3d3776', '#353066', '#3f397a', '#2f2a63'];
  const stones = [];
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    const off = (gy % 2) ? cell * 0.5 : 0;
    const cx = ((gx * cell + off + cell * 0.5 + (rng() - 0.5) * cell * 0.34) % S + S) % S;
    const cy = gy * cell + cell * 0.5 + (rng() - 0.5) * cell * 0.34;
    if (rng() < 0.085) continue;
    const r = cell * (0.46 + rng() * 0.10);
    const n = 5 + ((rng() * 3) | 0);
    const pts = svStonePts(r, n, 0.16, rng, rng() * TAU);
    stones.push({ cx: cx, cy: cy, r: r, pts: pts, col: pal[(rng() * pal.length) | 0] });
  }
  const offsFor = (cx, cy, pad) => { const xs = [0], ys = [0]; if (cx < pad) xs.push(S); if (cx > S - pad) xs.push(-S); if (cy < pad) ys.push(S); if (cy > S - pad) ys.push(-S); return [xs, ys]; };
  /* 그림자 → 돌 윗면 */
  stones.forEach(s => { const o = offsFor(s.cx, s.cy, s.r + 8); for (const ox of o[0]) for (const oy of o[1]) { x.save(); x.translate(s.cx + ox + 2.5, s.cy + oy + 3.5); x.fillStyle = 'rgba(4,3,18,.55)'; x.beginPath(); s.pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); x.restore(); } });
  stones.forEach(s => { const o = offsFor(s.cx, s.cy, s.r + 8); for (const ox of o[0]) for (const oy of o[1]) svDrawStone(x, s.pts.map(p => [p[0] + s.cx + ox, p[1] + s.cy + oy]), s.col); });
  /* 3) 균열 — 돌 위를 가르는 가는 금 */
  x.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const s = stones[(rng() * stones.length) | 0]; if (!s) continue;
    let px = (rng() - 0.5) * s.r * 1.4, py = (rng() - 0.5) * s.r * 1.4; const seg = []; for (let q = 0; q < 3; q++) { px += (rng() - 0.5) * s.r * 0.9; py += (rng() - 0.5) * s.r * 0.9; seg.push([px, py]); }
    const w0 = 1.2 + rng() * 1.6; const o = offsFor(s.cx, s.cy, s.r + 8);
    for (const ox of o[0]) for (const oy of o[1]) { x.strokeStyle = 'rgba(10,8,30,.62)'; x.lineWidth = w0; x.beginPath(); x.moveTo(s.cx + ox + seg[0][0] * 0.3, s.cy + oy + seg[0][1] * 0.3); seg.forEach(p => x.lineTo(s.cx + ox + p[0], s.cy + oy + p[1])); x.stroke(); }
  }
  /* 4) 부서진 틈 — 어둠 + 잔돌 파편 */
  for (let i = 0; i < 26; i++) {
    const px = rng() * S, py = rng() * S, ur = 10 + rng() * 22, ryf = 0.62 + rng() * 0.3, rot = rng() * 3;
    const frag = []; for (let q = 0; q < 5; q++) frag.push([(rng() - 0.5) * ur * 1.8, (rng() - 0.5) * ur * 1.8, 2.5 + rng() * 4, rng() * 3, pal[(rng() * pal.length) | 0]]);
    wrap(px, py, ur * 2.4, () => { x.fillStyle = 'rgba(12,10,34,.55)'; x.beginPath(); x.ellipse(px, py, ur, ur * ryf, rot, 0, TAU); x.fill(); frag.forEach(f => { x.fillStyle = f[4]; x.beginPath(); x.ellipse(px + f[0], py + f[1], f[2], f[2] * 0.7, f[3], 0, TAU); x.fill(); }); });
  }
  /* 5) 달빛 룬 가루 · 결정 파편 (연하늘/연보라) */
  for (let i = 0; i < 190; i++) {
    const px = rng() * S, py = rng() * S, pr = 1.1 + rng() * 1.9; const cc = i % 2 ? 'rgba(150,225,255,' : 'rgba(196,164,255,'; const aa = 0.42 + rng() * 0.5; const star = rng() < 0.28; const sr = 2.6 + rng() * 3.4;
    wrap(px, py, 10, () => { x.fillStyle = cc + aa + ')'; if (star) { x.beginPath(); x.moveTo(px, py - sr); x.lineTo(px + sr * 0.58, py); x.lineTo(px, py + sr); x.lineTo(px - sr * 0.58, py); x.closePath(); x.fill(); } else { x.beginPath(); x.arc(px, py, pr, 0, TAU); x.fill(); } });
  }
  return svCanvasTex(c, 28, 28);
}
/* ================================================================ v53: 6챕터 바이옴 바닥 텍스처 4종 (설원·수정 늪·불꽃 화산·하늘섬) */
function svMakeSnowFloorTex(){
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const rng = D._rng(53011); const wrap = svWrapFn(x, S);
  x.fillStyle = '#eef6ff'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 48; i++) { const px = rng() * S, py = rng() * S, r0 = 80 + rng() * 150; const col3 = i % 3 === 0 ? '196,224,255,' : i % 3 === 1 ? '255,255,255,' : '168,206,246,'; const a0 = 0.34 + rng() * 0.22;
    wrap(px, py, r0, () => { const g = x.createRadialGradient(px, py, 0, px, py, r0); g.addColorStop(0, 'rgba(' + col3 + a0 + ')'); g.addColorStop(0.55, 'rgba(' + col3 + (a0 * 0.5) + ')'); g.addColorStop(1, 'rgba(' + col3 + '0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r0, 0, TAU); x.fill(); }); }
  /* 눈결 사구 물결 */
  for (let i = 0; i < 26; i++) { const y0 = rng() * S, amp = 8 + rng() * 14, ph = rng() * 6, fr2 = 0.008 + rng() * 0.01, w = 6 + rng() * 10, light = i % 2 === 0;
    const pts = []; for (let px = -20; px <= S + 20; px += 16) pts.push([px, y0 + Math.sin(px * fr2 + ph) * amp + Math.sin(px * fr2 * 2.2 + ph) * amp * 0.3]);
    for (const oy of [0, -S, S]) { x.save(); x.translate(0, oy); x.strokeStyle = light ? 'rgba(255,255,255,.62)' : 'rgba(150,190,236,.36)'; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); pts.forEach((p2, k2) => k2 ? x.lineTo(p2[0], p2[1]) : x.moveTo(p2[0], p2[1])); x.stroke(); x.restore(); } }
  /* 얼음 패치 (하늘빛 반투명 + 광택선) */
  for (let i = 0; i < 26; i++) { const px = rng() * S, py = rng() * S, r0 = 26 + rng() * 46, rot = rng() * TAU, pts = svStonePts(r0, 6, 0.22, rng, rot);
    wrap(px, py, r0 * 1.3, () => { x.save(); x.translate(px, py); x.beginPath(); pts.forEach((p2, k2) => k2 ? x.lineTo(p2[0], p2[1]) : x.moveTo(p2[0], p2[1])); x.closePath(); x.fillStyle = 'rgba(150,214,255,.34)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2.4; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-r0 * 0.4, -r0 * 0.2); x.lineTo(r0 * 0.2, -r0 * 0.42); x.stroke(); x.restore(); }); }
  /* 눈 반짝이 + 발자국 점 */
  for (let i = 0; i < 420; i++) { const px = rng() * S, py = rng() * S, sr = 1.4 + rng() * 2.6; const col = i % 4 === 0 ? 'rgba(255,255,255,.95)' : i % 4 === 1 ? 'rgba(184,226,255,.85)' : 'rgba(214,238,255,.8)';
    wrap(px, py, 8, () => { if (i % 3 === 0) { x.fillStyle = col; x.beginPath(); x.moveTo(px, py - sr * 1.6); x.lineTo(px + sr * 0.5, py); x.lineTo(px, py + sr * 1.6); x.lineTo(px - sr * 0.5, py); x.closePath(); x.fill(); } else { x.fillStyle = col; x.beginPath(); x.arc(px, py, sr * 0.5, 0, TAU); x.fill(); } }); }
  for (let i = 0; i < 90; i++) { const px = rng() * S, py = rng() * S, pr = 3 + rng() * 5; wrap(px, py, 10, () => { x.fillStyle = 'rgba(150,186,224,.34)'; x.beginPath(); x.ellipse(px, py, pr, pr * 0.6, 0.4, 0, TAU); x.fill(); }); }
  return svCanvasTex(c, 44, 44);
}
function svMakeSwampFloorTex(){
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const rng = D._rng(53012); const wrap = svWrapFn(x, S);
  x.fillStyle = '#1f3a26'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 44; i++) { const px = rng() * S, py = rng() * S, r0 = 90 + rng() * 140; const col3 = i % 3 === 0 ? '54,110,64,' : i % 3 === 1 ? '16,34,26,' : '74,140,78,'; const a0 = 0.3 + rng() * 0.2;
    wrap(px, py, r0, () => { const g = x.createRadialGradient(px, py, 0, px, py, r0); g.addColorStop(0, 'rgba(' + col3 + a0 + ')'); g.addColorStop(0.55, 'rgba(' + col3 + (a0 * 0.5) + ')'); g.addColorStop(1, 'rgba(' + col3 + '0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r0, 0, TAU); x.fill(); }); }
  /* 늪 물웅덩이 (짙은 청록 + 이끼 테두리 + 반사 하이라이트) */
  for (let i = 0; i < 22; i++) { const px = rng() * S, py = rng() * S, r0 = 34 + rng() * 62, rot = rng() * TAU, pts = svStonePts(r0, 7, 0.24, rng, rot);
    wrap(px, py, r0 * 1.4, () => { x.save(); x.translate(px, py); x.beginPath(); pts.forEach((p2, k2) => k2 ? x.lineTo(p2[0], p2[1]) : x.moveTo(p2[0], p2[1])); x.closePath(); x.fillStyle = 'rgba(20,58,58,.82)'; x.fill(); x.strokeStyle = 'rgba(96,170,104,.75)'; x.lineWidth = 5; x.stroke(); x.strokeStyle = 'rgba(170,230,190,.5)'; x.lineWidth = 2; x.beginPath(); x.ellipse(-r0 * 0.18, -r0 * 0.16, r0 * 0.42, r0 * 0.16, -0.3, 0, TAU); x.stroke(); x.restore(); }); }
  /* 수련잎 */
  for (let i = 0; i < 30; i++) { const px = rng() * S, py = rng() * S, r0 = 8 + rng() * 12, rot = rng() * TAU; wrap(px, py, 24, () => { x.save(); x.translate(px, py); x.rotate(rot); x.fillStyle = 'rgba(72,168,96,.92)'; x.beginPath(); x.arc(0, 0, r0, 0.3, TAU - 0.3); x.lineTo(0, 0); x.closePath(); x.fill(); x.strokeStyle = 'rgba(20,70,40,.7)'; x.lineWidth = 1.6; x.stroke(); x.fillStyle = 'rgba(190,255,190,.4)'; x.beginPath(); x.arc(-r0 * 0.3, -r0 * 0.3, r0 * 0.22, 0, TAU); x.fill(); x.restore(); }); }
  /* 이끼 풀 + 갈대 + 발광 포자 */
  for (let i = 0; i < 2600; i++) { const px = rng() * S, py = rng() * S, ln = 5 + rng() * 8, a2 = -Math.PI / 2 + (rng() - 0.5) * 1.0; x.strokeStyle = rng() < 0.4 ? 'rgba(40,96,58,.7)' : rng() < 0.7 ? 'rgba(88,160,92,.6)' : 'rgba(150,214,120,.46)'; x.lineWidth = 1 + rng() * 1.2; wrap(px, py, 12, () => { x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a2) * ln, py + Math.sin(a2) * ln); x.stroke(); }); }
  for (let i = 0; i < 190; i++) { const px = rng() * S, py = rng() * S, pr = 1.6 + rng() * 2.6; wrap(px, py, 10, () => { const g = x.createRadialGradient(px, py, 0, px, py, pr * 3.2); g.addColorStop(0, 'rgba(214,255,140,.95)'); g.addColorStop(0.4, 'rgba(150,255,120,.5)'); g.addColorStop(1, 'rgba(120,255,110,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, pr * 3.2, 0, TAU); x.fill(); x.fillStyle = 'rgba(240,255,190,.95)'; x.beginPath(); x.arc(px, py, pr * 0.55, 0, TAU); x.fill(); }); }
  return svCanvasTex(c, 44, 44);
}
function svMakeVolcanoFloorTex(){
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const rng = D._rng(53013); const wrap = svWrapFn(x, S);
  x.fillStyle = '#1e1513'; x.fillRect(0, 0, S, S);
  /* 현무암 판 (어둡고 불규칙한 육각 조각) */
  for (let i = 0; i < 90; i++) { const px = rng() * S, py = rng() * S, r0 = 34 + rng() * 54, rot = rng() * TAU, pts = svStonePts(r0, 5 + ((rng() * 2) | 0), 0.2, rng, rot);
    const col = ['#2c2220', '#352724', '#261c1a', '#3a2a26', '#2a1f1d'][(rng() * 5) | 0];
    wrap(px, py, r0 * 1.4, () => { x.save(); x.translate(px, py); x.beginPath(); pts.forEach((p2, k2) => k2 ? x.lineTo(p2[0], p2[1]) : x.moveTo(p2[0], p2[1])); x.closePath(); x.fillStyle = col; x.fill(); x.strokeStyle = 'rgba(8,4,4,.75)'; x.lineWidth = 4; x.stroke(); x.strokeStyle = 'rgba(255,140,70,.22)'; x.lineWidth = 1.6; x.stroke(); x.restore(); }); }
  /* 용암 균열 (밝은 주황·노랑 글로우) */
  x.lineCap = 'round'; x.lineJoin = 'round';
  for (let i = 0; i < 46; i++) { let px = rng() * S, py = rng() * S; const pts = [[px, py]]; let a = rng() * TAU; for (let q = 0; q < 5; q++) { a += (rng() - 0.5) * 1.3; px += Math.cos(a) * (26 + rng() * 34); py += Math.sin(a) * (26 + rng() * 34); pts.push([px, py]); }
    wrap(pts[0][0], pts[0][1], 140, () => { for (let pass = 0; pass < 3; pass++) { x.strokeStyle = pass === 0 ? 'rgba(255,90,20,.32)' : pass === 1 ? 'rgba(255,140,40,.9)' : 'rgba(255,236,170,.95)'; x.lineWidth = pass === 0 ? 16 : pass === 1 ? 7 : 2.6; x.beginPath(); pts.forEach((p2, k2) => k2 ? x.lineTo(p2[0], p2[1]) : x.moveTo(p2[0], p2[1])); x.stroke(); } }); }
  /* 불티 · 재 */
  for (let i = 0; i < 260; i++) { const px = rng() * S, py = rng() * S, pr = 1.2 + rng() * 2.4; wrap(px, py, 8, () => { x.fillStyle = i % 3 === 0 ? 'rgba(255,180,90,.85)' : 'rgba(255,110,50,.7)'; x.beginPath(); x.arc(px, py, pr, 0, TAU); x.fill(); }); }
  for (let i = 0; i < 70; i++) { const px = rng() * S, py = rng() * S, r0 = 30 + rng() * 50; wrap(px, py, r0, () => { const g = x.createRadialGradient(px, py, 0, px, py, r0); g.addColorStop(0, 'rgba(190,180,176,.16)'); g.addColorStop(1, 'rgba(190,180,176,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r0, 0, TAU); x.fill(); }); }
  return svCanvasTex(c, 44, 44);
}
function svMakeSkyFloorTex(){
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const rng = D._rng(53014); const wrap = svWrapFn(x, S);
  x.fillStyle = '#86c0fa'; x.fillRect(0, 0, S, S);
  /* 구름 바다 — 부드러운 흰 구름 뭉치 + 하늘빛 그림자 */
  for (let i = 0; i < 90; i++) { const px = rng() * S, py = rng() * S, r0 = 60 + rng() * 130; wrap(px, py, r0 * 1.2, () => { const g = x.createRadialGradient(px, py, 0, px, py, r0); const light = i % 3 !== 0; g.addColorStop(0, light ? 'rgba(255,255,255,.86)' : 'rgba(150,200,246,.42)'); g.addColorStop(0.55, light ? 'rgba(255,255,255,.46)' : 'rgba(150,200,246,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r0, 0, TAU); x.fill(); }); }
  for (let i = 0; i < 60; i++) { const px = rng() * S, py = rng() * S, r0 = 26 + rng() * 48; wrap(px, py, r0 * 2, () => { x.fillStyle = 'rgba(255,255,255,.72)'; for (let q = 0; q < 5; q++) { x.beginPath(); x.ellipse(px + (rng() - 0.5) * r0 * 1.8, py + (rng() - 0.5) * r0 * 0.9, r0 * (0.4 + rng() * 0.4), r0 * (0.28 + rng() * 0.3), 0, 0, TAU); x.fill(); } x.fillStyle = 'rgba(186,220,250,.28)'; x.beginPath(); x.ellipse(px + r0 * 0.2, py + r0 * 0.34, r0 * 0.7, r0 * 0.24, 0, 0, TAU); x.fill(); }); }
  /* 무지개 빛 입자 + 별빛 */
  for (let i = 0; i < 240; i++) { const px = rng() * S, py = rng() * S, sr = 1.6 + rng() * 3; const cols = ['rgba(255,244,190,.95)', 'rgba(190,236,255,.92)', 'rgba(255,206,238,.9)', 'rgba(210,255,220,.9)']; wrap(px, py, 10, () => { x.fillStyle = cols[i % 4]; if (i % 4 === 0) { x.beginPath(); x.moveTo(px, py - sr * 1.8); x.lineTo(px + sr * 0.52, py); x.lineTo(px, py + sr * 1.8); x.lineTo(px - sr * 0.52, py); x.closePath(); x.fill(); } else { x.beginPath(); x.arc(px, py, sr * 0.5, 0, TAU); x.fill(); } }); }
  return svCanvasTex(c, 44, 44);
}
/* 6챕터 공용 광장·길 — 테마 팔레트 모자이크 + 바이옴 디테일 */
const SV_BIOME_PAL = {
  snow:    { base: '#648aba', pal: ['#6a90bd', '#7397c2', '#5d82b2', '#7b9ec8', '#6388b6'], accent: '#bcd6ee', motif: 'snow' },
  swamp:   { base: '#2a4a2a', pal: ['#3e5a3c', '#344f34', '#486844', '#2f4830', '#425e40'], accent: '#9dff6a', motif: 'swamp' },
  volcano: { base: '#2a1c1a', pal: ['#3a2a26', '#2e2220', '#44302a', '#261c1a', '#3c2a26'], accent: '#ff8a3c', motif: 'lava' },
  sky:     { base: '#8ec6ff', pal: ['#7fbcf5', '#9ad0ff', '#6fb0f0', '#b4dcff', '#86c4f8'], accent: '#fff6c8', motif: 'sky' }
};
function svMakeBiomePlazaTex(key){
  const B = SV_BIOME_PAL[key] || SV_BIOME_PAL.snow; const S = 1024, C0 = 512, R = 430;
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); const rng = D._rng(key.length * 977 + 53);
  x.fillStyle = B.base; x.fillRect(0, 0, S, S);
  const edgeR = (a) => R + 26 * Math.sin(a * 3 + 0.7) + 14 * Math.sin(a * 7 + 2.1);
  const G = 12, cell = 860 / G;
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    const px = C0 - 430 + (gx + 0.5 + (rng() - 0.5) * 0.22) * cell, py = C0 - 430 + (gy + 0.5 + (rng() - 0.5) * 0.22) * cell;
    const d = Math.hypot(px - C0, py - C0), t = d / edgeR(Math.atan2(py - C0, px - C0)); if (t > 1.0) continue; if (t > 0.86 && rng() < (t - 0.86) / 0.14) continue;
    const r = cell * (0.5 + rng() * 0.14), pts = svStonePts(r, 5 + ((rng() * 3) | 0), 0.24, rng, rng() * TAU);
    svDrawStone(x, pts.map(p2 => [p2[0] + px, p2[1] + py]), B.pal[(rng() * B.pal.length) | 0]);
  }
  if (B.motif === 'snow') { for (let i = 0; i < 140; i++) { const a = rng() * TAU, rr = Math.sqrt(rng()) * 470, px = C0 + Math.cos(a) * rr, py = C0 + Math.sin(a) * rr; x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(px, py, 2 + rng() * 3, 0, TAU); x.fill(); } }
  else if (B.motif === 'swamp') { for (let i = 0; i < 46; i++) { const a = rng() * TAU, rr = Math.sqrt(rng()) * 440, px = C0 + Math.cos(a) * rr, py = C0 + Math.sin(a) * rr, r0 = 14 + rng() * 22; x.fillStyle = 'rgba(18,52,52,.78)'; x.beginPath(); x.ellipse(px, py, r0, r0 * 0.6, rng() * 3, 0, TAU); x.fill(); x.strokeStyle = 'rgba(140,220,150,.5)'; x.lineWidth = 2.4; x.stroke(); } for (let i = 0; i < 70; i++) { const px = rng() * S, py = rng() * S; x.fillStyle = 'rgba(210,255,140,.85)'; x.beginPath(); x.arc(px, py, 1.6 + rng() * 2.4, 0, TAU); x.fill(); } }
  else if (B.motif === 'lava') { x.lineCap = 'round'; for (let i = 0; i < 30; i++) { let px = C0 + (rng() - 0.5) * 760, py = C0 + (rng() - 0.5) * 760, a = rng() * TAU; x.strokeStyle = 'rgba(255,120,36,.85)'; x.lineWidth = 4; x.beginPath(); x.moveTo(px, py); for (let q = 0; q < 4; q++) { a += (rng() - 0.5) * 1.2; px += Math.cos(a) * 30; py += Math.sin(a) * 30; x.lineTo(px, py); } x.stroke(); x.strokeStyle = 'rgba(255,232,160,.9)'; x.lineWidth = 1.6; x.stroke(); } }
  else { for (let i = 0; i < 60; i++) { const px = rng() * S, py = rng() * S, r0 = 22 + rng() * 46; x.fillStyle = 'rgba(255,255,255,.72)'; for (let q = 0; q < 4; q++) { x.beginPath(); x.ellipse(px + (rng() - 0.5) * r0 * 1.5, py + (rng() - 0.5) * r0 * 0.8, r0 * (0.4 + rng() * 0.4), r0 * (0.28 + rng() * 0.3), 0, 0, TAU); x.fill(); } } for (let i = 0; i < 90; i++) { const px = rng() * S, py = rng() * S; x.fillStyle = ['rgba(255,244,190,.9)', 'rgba(190,236,255,.9)', 'rgba(255,206,238,.9)'][i % 3]; x.beginPath(); x.arc(px, py, 1.8 + rng() * 2.6, 0, TAU); x.fill(); } }
  return svCanvasTex(c, 1, 1);
}
function svMakeBiomePathTex(key){
  const B = SV_BIOME_PAL[key] || SV_BIOME_PAL.snow; const W0 = 192, H0 = 1024;
  const c = document.createElement('canvas'); c.width = W0; c.height = H0; const x = c.getContext('2d'); const rng = D._rng(key.length * 613 + 57);
  const N = 80, L = [], R = [], topY = 14 + rng() * 10, botY = H0 - 16 - rng() * 12;
  for (let i = 0; i <= N; i++) { const v = i / N; L.push(W0 * (0.07 + 0.08 * (0.5 + 0.5 * Math.sin(v * 27 + 1.2 + Math.sin(v * 9) * 1.6)) + 0.025 * Math.sin(v * 61))); R.push(W0 * (0.93 - 0.08 * (0.5 + 0.5 * Math.sin(v * 23 + 4.3 + Math.sin(v * 7) * 1.5)) - 0.025 * Math.sin(v * 53 + 1))); }
  const K2 = 14, topPts = [], botPts = [];
  for (let q = 0; q <= K2; q++) { const u = q / K2, env = Math.sin(u * Math.PI); topPts.push([L[0] + (R[0] - L[0]) * u, topY + (9 * Math.sin(u * 17 + 1.3) + 7 * Math.sin(u * 37 + 0.4)) * env]); botPts.push([R[N] + (L[N] - R[N]) * u, botY + (10 * Math.sin(u * 15 + 3.1) + 8 * Math.sin(u * 33 + 2.2)) * env]); }
  x.beginPath(); x.moveTo(topPts[0][0], topPts[0][1]); for (let q = 1; q <= K2; q++) x.lineTo(topPts[q][0], topPts[q][1]); for (let i = 0; i <= N; i++) x.lineTo(R[i], topY + (botY - topY) * (1 - i / N)); for (let q = 1; q <= K2; q++) x.lineTo(botPts[q][0], botPts[q][1]); for (let i = N; i >= 0; i--) x.lineTo(L[i], topY + (botY - topY) * (i / N)); x.closePath();
  x.fillStyle = B.pal[2]; x.fill(); x.save(); x.clip();
  for (let i = 0; i < 900; i++) { const px = rng() * W0, py = rng() * H0, pr = 1 + rng() * 2.6; x.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,.34)' : i % 3 === 1 ? 'rgba(0,0,0,.22)' : B.accent + '55'; x.beginPath(); x.arc(px, py, pr, 0, TAU); x.fill(); }
  if (B.motif === 'lava') { for (let i = 0; i < 26; i++) { const py = rng() * H0, px = 20 + rng() * (W0 - 40); x.strokeStyle = 'rgba(255,130,40,.85)'; x.lineWidth = 3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rng() - 0.5) * 40, py + 40 + rng() * 60); x.stroke(); } }
  x.restore(); return svCanvasTex(c, 1, 1);
}
/* v48: 중앙 광장 — 테마별 1024 비반복 텍스처: 바닥 텍스처 위에 불규칙 모자이크를 깔고 외곽을 풀·모래·잔해로 부드럽게 침식 */
function svMakePlazaTex(key){
  if (SV_BIOME_PAL[key]) return svMakeBiomePlazaTex(key);
  const S = 1024, C0 = 512;
  const k = key === 'desert' ? 'desert' : key === 'ruins' ? 'ruins' : 'forest';
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const rng = D._rng(k === 'desert' ? 48101 : k === 'ruins' ? 48102 : 48103);
  /* 0) 바탕: 테마 바닥 텍스처를 실제 타일 크기 비율로 깔아 경계가 바닥으로 녹아든다 */
  const fTex = k === 'desert' ? W.tex.svSandV46 : k === 'ruins' ? W.tex.svRuinV46 : W.tex.svMossV94;
  const fImg = fTex && fTex.image;
  x.fillStyle = k === 'desert' ? '#e8bb7c' : k === 'ruins' ? '#141132' : '#1d4a35'; x.fillRect(0, 0, S, S);
  if (fImg) {
    const n = k === 'forest' ? 2 : 1;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { try { x.drawImage(fImg, 0, 0, fImg.width, fImg.height, i * S / n, j * S / n, S / n, S / n); } catch (e) {} }
  }
  if (k === 'forest') { x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#d6f0de'; x.fillRect(0, 0, S, S); x.restore(); }   /* 들판 바닥 틴트(0xd6f0de)와 동일하게 */
  /* 1) 물결치는 침식 경계 반지름 */
  const edgeR = (a) => 420 + 28 * Math.sin(a * 3 + 0.7) + 16 * Math.sin(a * 7 + 2.1) + 10 * Math.sin(a * 11 + 4.2);
  /* 2) 불규칙 모자이크 — 지터 그리드 + 확률 탈락(풍화) + 외곽으로 흩어짐 */
  const pal = k === 'desert'
    ? ['#d9a45c', '#d29a50', '#e2b06a', '#c88f47', '#ddab64', '#d6a259', '#e6b672']
    : k === 'ruins'
      ? ['#5d5497', '#554d8f', '#675ea3', '#4d4684', '#61599c', '#595193', '#4a437e']
      : ['#3f4c44', '#47554b', '#3b4740', '#4d5b50', '#42504a', '#47564d', '#3d4a43'];   /* v170(#44549): 회색 슬레이트 → 이끼 낀 짙은 초록빛 돌(잔디에 묻혀 시인성 방해 0) */
  /* v170(#44549): 숲 잔디 광장 — 낱판 돌 조각을 16% · 1/3 크기로 대폽 줄이고 여백은 잔디가 주인공 */
  const _sparse = (k === 'forest');
  const G = 12, cell = 880 / G;
  const stones = [];
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    const px = C0 - 440 + (gx + 0.5 + (rng() - 0.5) * 0.22) * cell;
    const py = C0 - 440 + (gy + 0.5 + (rng() - 0.5) * 0.22) * cell;
    const dx = px - C0, dy = py - C0, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    const t = d / edgeR(ang);
    if (t > 1.01) continue;
    let keep = 1; if (t > 0.88) keep = Math.max(0.04, 1 - (t - 0.88) / 0.13 * 0.96);
    if (rng() > keep) continue;
    if (rng() < (k === 'ruins' ? 0.09 : 0.045)) continue;
    if (_sparse && rng() > 0.16) continue;   /* v170(#44549): 숲 잔디 — 납작 돌 조각 16%만 남김(나머지 칸은 잔디) */
    const _rK = _sparse ? (0.17 + rng() * 0.09) : (0.52 + rng() * 0.15);
    const r = cell * _rK * (t > 0.94 ? 0.86 : 1);
    const n = 5 + ((rng() * 3) | 0);
    stones.push({ cx: px, cy: py, r: r, t: t, ang: ang, col: pal[(rng() * pal.length) | 0], pts: svStonePts(r, n, 0.25, rng, rng() * TAU) });
  }
  /* 돌 그림자 → 돌 윗면 (v170(#44549): 숲의 작은 잔돌은 그림자도 함께 축소) */
  stones.forEach(s => { const shk = _sparse ? (s.r / (cell * 0.60)) : 1; x.save(); x.translate(s.cx + 3 * shk, s.cy + 4 * shk); x.fillStyle = 'rgba(6,10,24,' + (_sparse ? 0.20 : 0.32) + ')'; x.beginPath(); s.pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); x.restore(); });
  stones.forEach(s => svDrawStone(x, s.pts.map(p => [p[0] + s.cx, p[1] + s.cy]), s.col));
  /* 3) 테마별 풍화·침식 블렌딩 + 잔돌·꽃 디테일 */
  if (k === 'forest') {
    for (let i = 0; i < 170; i++) {
      const a = rng() * TAU, rr = Math.sqrt(rng()) * 480;
      const px = C0 + Math.cos(a) * rr, py = C0 + Math.sin(a) * rr, tt = rr / edgeR(a);
      if (tt < 0.74 && rng() < 0.86) continue;
      const gr = 5 + rng() * (tt > 0.9 ? 28 : 9);
      const col2 = ['rgba(30,92,58,.55)', 'rgba(46,118,74,.5)', 'rgba(22,72,48,.55)', 'rgba(66,142,88,.44)'][(rng() * 4) | 0];
      const bl = []; for (let q = 0; q < 4; q++) bl.push([(rng() - 0.5) * gr * 1.3, (rng() - 0.5) * gr * 1.3, gr * (0.45 + rng() * 0.5), gr * (0.32 + rng() * 0.38), rng() * 3]);
      x.fillStyle = col2; for (let q = 0; q < 4; q++) { const b = bl[q]; x.beginPath(); x.ellipse(px + b[0], py + b[1], b[2], b[3], b[4], 0, TAU); x.fill(); }
    }
    for (let i = 0; i < 1100; i++) {
      const a = rng() * TAU, rr = Math.sqrt(rng()) * 500;
      const px = C0 + Math.cos(a) * rr, py = C0 + Math.sin(a) * rr, tt = rr / edgeR(a); if (tt < 0.78 && rng() < 0.72) continue;
      const r0 = rng(); x.strokeStyle = r0 < 0.4 ? 'rgba(58,132,86,.9)' : r0 < 0.75 ? 'rgba(96,176,116,.85)' : 'rgba(146,214,140,.78)';
      x.lineWidth = 1.4 + rng() * 1.4; const ln = 5 + rng() * 8, a2 = -Math.PI / 2 + (rng() - 0.5) * 1.1;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a2) * ln, py + Math.sin(a2) * ln); x.stroke();
    }
    const fl = ['rgba(255,252,235,.95)', 'rgba(255,236,140,.95)', 'rgba(186,224,255,.9)', 'rgba(255,178,212,.92)'];
    for (let i = 0; i < 78; i++) {
      const a = rng() * TAU, rr = 70 + Math.sqrt(rng()) * 420;
      const px = C0 + Math.cos(a) * rr, py = C0 + Math.sin(a) * rr, tt = rr / edgeR(a); if (tt < 0.78 && rng() < 0.5) continue;
      const cc = fl[(rng() * fl.length) | 0], fr = 2.8 + rng() * 2.4, rot = rng() * TAU;
      x.fillStyle = cc; for (let p2 = 0; p2 < 5; p2++) { const fa = rot + p2 / 5 * TAU; x.beginPath(); x.arc(px + Math.cos(fa) * fr * 0.8, py + Math.sin(fa) * fr * 0.8, fr * 0.56, 0, TAU); x.fill(); }
      x.fillStyle = 'rgba(255,196,60,.95)'; x.beginPath(); x.arc(px, py, fr * 0.42, 0, TAU); x.fill();
    }
    for (let i = 0; i < 56; i++) {
      const a = rng() * TAU, rr = Math.sqrt(rng()) * 490;
      const px = C0 + Math.cos(a) * rr, py = C0 + Math.sin(a) * rr, pr = 2.4 + rng() * 4.2, rot = rng() * 3; const cc = ['#6f7f9c', '#8a98b0', '#5f6f8c'][(rng() * 3) | 0];
      x.fillStyle = 'rgba(8,16,26,.4)'; x.beginPath(); x.ellipse(px + 1.2, py + 1.6, pr, pr * 0.7, rot, 0, TAU); x.fill();
      x.fillStyle = cc; x.beginPath(); x.ellipse(px, py, pr, pr * 0.7, rot, 0, TAU); x.fill();
      x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.arc(px - pr * 0.25, py - pr * 0.25, pr * 0.34, 0, TAU); x.fill();
    }
  } else if (k === 'desert') {
    for (let i = 0; i < 150; i++) {
      const a = rng() * TAU, rr = 90 + Math.sqrt(rng()) * 390;
      const px = C0 + Math.cos(a) * rr, py = C0 + Math.sin(a) * rr, tt = rr / edgeR(a);
      if (tt < 0.74 && rng() < 0.66) continue;
      const r0 = 12 + rng() * (tt > 0.86 ? 56 : 26), al = 0.42 + rng() * 0.42;
      const g = x.createRadialGradient(px, py, 0, px, py, r0); g.addColorStop(0, 'rgba(232,187,124,' + al + ')'); g.addColorStop(0.6, 'rgba(232,187,124,' + (al * 0.72) + ')'); g.addColorStop(1, 'rgba(232,187,124,0)');
      x.fillStyle = g; x.beginPath(); x.arc(px, py, r0, 0, TAU); x.fill();
    }
    for (let i = 0; i < 30; i++) {
      const y0 = C0 - 460 + rng() * 920, amp = 4 + rng() * 9, ph = rng() * 6, fr2 = 0.012 + rng() * 0.012, w = 1.5 + rng() * 2.2, light = rng() < 0.5;
      x.strokeStyle = light ? 'rgba(255,240,200,.34)' : 'rgba(176,116,56,.24)'; x.lineWidth = w;
      x.beginPath(); for (let px = C0 - 470; px <= C0 + 470; px += 12) { const py = y0 + Math.sin(px * fr2 + ph) * amp; if (px === C0 - 470) x.moveTo(px, py); else x.lineTo(px, py); } x.stroke();
    }
    for (let i = 0; i < 90; i++) {
      const a = rng() * TAU, rr = Math.sqrt(rng()) * 485;
      const px = C0 + Math.cos(a) * rr, py = C0 + Math.sin(a) * rr, pr = 2.6 + rng() * 4.6, rot = rng() * 3; const cc = ['#9d7448', '#b58a56', '#8a6a46', '#a3825c'][(rng() * 4) | 0];
      x.fillStyle = 'rgba(110,70,30,.3)'; x.beginPath(); x.ellipse(px + 1.2, py + 1.7, pr, pr * 0.68, rot, 0, TAU); x.fill();
      x.fillStyle = cc; x.beginPath(); x.ellipse(px, py, pr, pr * 0.68, rot, 0, TAU); x.fill();
      x.fillStyle = 'rgba(255,236,200,.34)'; x.beginPath(); x.arc(px - pr * 0.22, py - pr * 0.22, pr * 0.34, 0, TAU); x.fill();
    }
    for (let i = 0; i < 30; i++) {
      const a = rng() * TAU, rr = 140 + rng() * 360;
      const px = C0 + Math.cos(a) * rr, py = C0 + Math.sin(a) * rr, tt = rr / edgeR(a);
      if (tt < 0.9 && rng() < 0.7) continue;
      x.strokeStyle = 'rgba(146,110,54,.72)'; x.lineWidth = 1.6;
      for (let q = 0; q < 6; q++) { const a2 = -Math.PI / 2 + (q - 2.5) * 0.32 + (rng() - 0.5) * 0.2, ln = 7 + rng() * 8; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a2) * ln, py + Math.sin(a2) * ln); x.stroke(); }
    }
  } else {
    x.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const s = stones[(rng() * stones.length) | 0]; if (!s) continue;
      let px = s.cx + (rng() - 0.5) * s.r, py = s.cy + (rng() - 0.5) * s.r; const w0 = 1.4 + rng() * 1.8;
      x.strokeStyle = 'rgba(10,8,30,.58)'; x.lineWidth = w0; x.beginPath(); x.moveTo(px, py);
      for (let q = 0; q < 3; q++) { px += (rng() - 0.5) * s.r * 0.9; py += (rng() - 0.5) * s.r * 0.9; x.lineTo(px, py); } x.stroke();
    }
    for (let i = 0; i < 24; i++) {
      const a = rng() * TAU, rr = Math.sqrt(rng()) * 445;
      const px = C0 + Math.cos(a) * rr, py = C0 + Math.sin(a) * rr, tt = rr / edgeR(a); if (tt < 0.58) continue;
      const ur = 12 + rng() * 26, ryf = 0.6 + rng() * 0.4, rot = rng() * 3;
      const frag = []; for (let q = 0; q < 5; q++) frag.push([(rng() - 0.5) * ur * 1.6, (rng() - 0.5) * ur * 1.6, 3 + rng() * 4.4, rng() * 3, ['#5a5094', '#6c62a8', '#463f80'][(rng() * 3) | 0]]);
      x.fillStyle = 'rgba(12,10,34,.68)'; x.beginPath(); x.ellipse(px, py, ur, ur * ryf, rot, 0, TAU); x.fill();
      frag.forEach(f => { x.fillStyle = f[4]; x.beginPath(); x.ellipse(px + f[0], py + f[1], f[2], f[2] * 0.7, f[3], 0, TAU); x.fill(); });
    }
    for (let i = 0; i < 170; i++) {
      const a = rng() * TAU, rr = Math.sqrt(rng()) * 485;
      const px = C0 + Math.cos(a) * rr, py = C0 + Math.sin(a) * rr;
      const cc = rng() < 0.5 ? 'rgba(150,225,255,' : 'rgba(196,164,255,'; const al = 0.4 + rng() * 0.5, star = rng() < 0.3, sr = 3 + rng() * 4, pr = 1.2 + rng() * 2;
      x.fillStyle = cc + al + ')';
      if (star) { x.beginPath(); x.moveTo(px, py - sr); x.lineTo(px + sr * 0.58, py); x.lineTo(px, py + sr); x.lineTo(px - sr * 0.58, py); x.closePath(); x.fill(); }
      else { x.beginPath(); x.arc(px, py, pr, 0, TAU); x.fill(); }
    }
    for (let i = 0; i < 70; i++) {
      const a = rng() * TAU, er = edgeR(a), rr = er * (0.86 + rng() * 0.22);
      const px = C0 + Math.cos(a) * rr, py = C0 + Math.sin(a) * rr, pr = 2.6 + rng() * 5, rot = rng() * 3;
      x.fillStyle = ['#5a5094', '#4a427e', '#6c62a8'][(rng() * 3) | 0]; x.beginPath(); x.ellipse(px, py, pr, pr * 0.7, rot, 0, TAU); x.fill();
    }
  }
  return svCanvasTex(c, 1, 1);
}
/* v48: 광장으로 이어지는 흙길 — 울퉁불퉁한 가장자리(알파 컷아웃) + 테마별 길 노면 디테일 (192×1024) */
function svMakePathTex(key){
  if (SV_BIOME_PAL[key]) return svMakeBiomePathTex(key);
  const W0 = 192, H0 = 1024;
  const k = key === 'desert' ? 'desert' : key === 'ruins' ? 'ruins' : 'forest';
  const c = document.createElement('canvas'); c.width = W0; c.height = H0; const x = c.getContext('2d');
  const rng = D._rng(k === 'desert' ? 48201 : k === 'ruins' ? 48202 : 48203);
  /* 가장자리 곡선 (위→아래) + 양 끝단도 울퉁불퉁하게 잘려 직선 컷이 보이지 않는다 */
  const N = 80; const L = [], R = [];
  const topY = 14 + rng() * 10, botY = H0 - 16 - rng() * 12;
  for (let i = 0; i <= N; i++) {
    const v = i / N;
    L.push(W0 * (0.07 + 0.08 * (0.5 + 0.5 * Math.sin(v * 27 + 1.2 + Math.sin(v * 9) * 1.6)) + 0.025 * Math.sin(v * 61)));
    R.push(W0 * (0.93 - 0.08 * (0.5 + 0.5 * Math.sin(v * 23 + 4.3 + Math.sin(v * 7) * 1.5)) - 0.025 * Math.sin(v * 53 + 1)));
  }
  const K2 = 14, topPts = [], botPts = [];
  for (let q = 0; q <= K2; q++) { const u = q / K2, env = Math.sin(u * Math.PI); topPts.push([L[0] + (R[0] - L[0]) * u, topY + (9 * Math.sin(u * 17 + 1.3) + 7 * Math.sin(u * 37 + 0.4)) * env]); botPts.push([R[N] + (L[N] - R[N]) * u, botY + (10 * Math.sin(u * 15 + 3.1) + 8 * Math.sin(u * 33 + 2.2)) * env]); }
  x.beginPath(); x.moveTo(topPts[0][0], topPts[0][1]);
  for (let q = 1; q <= K2; q++) x.lineTo(topPts[q][0], topPts[q][1]);
  for (let i = 0; i <= N; i++) x.lineTo(R[i], topY + (botY - topY) * (1 - i / N));
  for (let q = 1; q <= K2; q++) x.lineTo(botPts[q][0], botPts[q][1]);
  for (let i = N; i >= 0; i--) x.lineTo(L[i], topY + (botY - topY) * (i / N));
  x.closePath();
  x.fillStyle = k === 'forest' ? '#46352a' : k === 'desert' ? '#d7a260' : '#4d4786'; x.fill();
  x.save(); x.clip();
  if (k === 'forest') {
    for (let i = 0; i < 900; i++) { const px = rng() * W0, py = rng() * H0, pr = 1 + rng() * 2.4; x.fillStyle = i % 2 ? 'rgba(30,22,14,.35)' : 'rgba(126,100,66,.32)'; x.beginPath(); x.arc(px, py, pr, 0, TAU); x.fill(); }
    for (let i = 0; i < 22; i++) { const px = rng() * W0, py = rng() * H0, r0 = 16 + rng() * 30; const g = x.createRadialGradient(px, py, 0, px, py, r0); const c3 = i % 2 ? '26,18,10,' : '112,88,56,'; g.addColorStop(0, 'rgba(' + c3 + '0.34)'); g.addColorStop(1, 'rgba(' + c3 + '0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r0, 0, TAU); x.fill(); }
    /* 디딤돌 — 길 가운데 듬성듬성 깔린 납작한 돌 */
    for (let i = 0; i < 24; i++) {
      const py = (i + 0.5) / 24 * H0 + (rng() - 0.5) * 22, px = W0 * 0.5 + (rng() - 0.5) * 44, pr = 9 + rng() * 10;
      const pts = svStonePts(pr, 6, 0.22, rng, rng() * TAU).map(p => [p[0] + px, p[1] + py * 1.0]);
      svDrawStone(x, pts, ['#6a7894', '#7c88a2', '#5c6a86', '#8793a8'][(rng() * 4) | 0]);
    }
    for (let i = 0; i < 70; i++) { const px = rng() * W0, py = rng() * H0, pr = 1.6 + rng() * 2.6; x.fillStyle = ['#5f6c84', '#76829a', '#4f5c74'][(rng() * 3) | 0]; x.beginPath(); x.ellipse(px, py, pr, pr * 0.7, rng() * 3, 0, TAU); x.fill(); }
  } else if (k === 'desert') {
    for (let i = 0; i < 46; i++) { const x0 = 20 + rng() * (W0 - 40), amp = 3 + rng() * 6, ph = rng() * 6, fr2 = 0.02 + rng() * 0.02, w = 1.4 + rng() * 3.4, light = i % 2 === 0; x.strokeStyle = light ? 'rgba(250,224,174,.42)' : 'rgba(170,112,54,.3)'; x.lineWidth = w; x.beginPath(); for (let py = 0; py <= H0; py += 16) { const px = x0 + Math.sin(py * fr2 + ph) * amp; if (py === 0) x.moveTo(px, py); else x.lineTo(px, py); } x.stroke(); }
    /* 발자국 — 살짝 어두운 오벌 */
    for (let i = 0; i < 16; i++) { const py = (i + 0.5) / 16 * H0 + (rng() - 0.5) * 20, px = W0 * 0.5 + (i % 2 ? 16 : -16) + (rng() - 0.5) * 10; x.fillStyle = 'rgba(160,106,52,.32)'; x.beginPath(); x.ellipse(px, py, 7, 12 + rng() * 3, 0.10, 0, TAU); x.fill(); }
    for (let i = 0; i < 110; i++) { const px = rng() * W0, py = rng() * H0, pr = 2 + rng() * 3.6, rot = rng() * 3; x.fillStyle = 'rgba(110,70,30,.28)'; x.beginPath(); x.ellipse(px + 1, py + 1.5, pr, pr * 0.68, rot, 0, TAU); x.fill(); x.fillStyle = ['#9d7448', '#b58a56', '#8a6a46', '#a3825c'][(rng() * 4) | 0]; x.beginPath(); x.ellipse(px, py, pr, pr * 0.68, rot, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,236,200,.34)'; x.beginPath(); x.arc(px - pr * 0.22, py - pr * 0.22, pr * 0.34, 0, TAU); x.fill(); }
    /* 모래가 가장자리를 덮으며 번짐 */
    for (let i = 0; i < 26; i++) { const left = i % 2 === 0; const v = rng(); const py = v * H0; const px = left ? 34 + rng() * 26 : W0 - 34 - rng() * 26; const r0 = 26 + rng() * 30; const g = x.createRadialGradient(px, py, 0, px, py, r0); g.addColorStop(0, 'rgba(232,187,124,.8)'); g.addColorStop(1, 'rgba(232,187,124,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r0, 0, TAU); x.fill(); }
  } else {
    /* 달빛 유적 — 부서진 판석 보도 */
    const slabs = [];
    for (let i = 0; i < 34; i++) { const py = (i + 0.5) / 34 * H0 + (rng() - 0.5) * 16, px = W0 * 0.5 + (rng() - 0.5) * 40, rw = 24 + rng() * 18, rh = 20 + rng() * 12; const pts = svStonePts(1, 6, 0.14, rng, rng() * TAU).map(p => [p[0] * rw + px, p[1] * rh + py]); slabs.push({ pts: pts, col: ['#5f569c', '#6860a6', '#564e92', '#655ca0'][(rng() * 4) | 0] }); }
    slabs.forEach(sl => { x.save(); x.translate(2.5, 3.5); x.fillStyle = 'rgba(6,4,22,.55)'; x.beginPath(); sl.pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); x.restore(); });
    slabs.forEach(sl => svDrawStone(x, sl.pts, sl.col));
    for (let i = 0; i < 26; i++) { const sl = slabs[(rng() * slabs.length) | 0]; let px = W0 * 0.5 + (rng() - 0.5) * 50, py = rng() * H0; x.strokeStyle = 'rgba(10,8,30,.55)'; x.lineWidth = 1.4 + rng() * 1.4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rng() - 0.5) * 26, py + (rng() - 0.5) * 26); x.lineTo(px + (rng() - 0.5) * 26, py + (rng() - 0.5) * 26); x.stroke(); }
    for (let i = 0; i < 80; i++) { const px = rng() * W0, py = rng() * H0, pr = 1.2 + rng() * 2; x.fillStyle = rng() < 0.5 ? 'rgba(150,225,255,' + (0.4 + rng() * 0.5) + ')' : 'rgba(196,164,255,' + (0.4 + rng() * 0.5) + ')'; x.beginPath(); x.arc(px, py, pr, 0, TAU); x.fill(); }
  }
  x.restore();
  /* 가장자리 너머로 번지는 프린지 — 풀잎(숲) / 모래(사막) / 잔해(유적) */
  for (let i = 0; i < 260; i++) {
    const left = i % 2 === 0; const idx = 1 + ((rng() * (N - 2)) | 0); const py = idx / N * H0 + (rng() - 0.5) * 12;
    const ex = left ? L[idx] : R[idx];
    if (k === 'forest') {
      x.strokeStyle = rng() < 0.5 ? 'rgba(46,110,72,.96)' : 'rgba(84,158,98,.94)'; x.lineWidth = 1.4 + rng() * 1.4;
      const a2 = (left ? 0 : Math.PI) + (rng() - 0.5) * 1.4, ln = 5 + rng() * 9;
      x.beginPath(); x.moveTo(ex, py); x.lineTo(ex + Math.cos(a2) * ln, py + Math.sin(a2) * ln); x.stroke();
    } else if (k === 'desert') {
      x.fillStyle = i % 3 ? 'rgba(232,187,124,.94)' : 'rgba(214,162,96,.9)'; x.beginPath(); x.arc(ex + (rng() - 0.5) * 12, py + (rng() - 0.5) * 12, 1.6 + rng() * 3.0, 0, TAU); x.fill();
    } else {
      x.fillStyle = ['#5a5094', '#4a427e', '#6c62a8'][(rng() * 3) | 0]; const pr = 2 + rng() * 3.4; x.beginPath(); x.ellipse(ex + (rng() - 0.5) * 14, py + (rng() - 0.5) * 12, pr, pr * 0.7, rng() * 3, 0, TAU); x.fill();
    }
  }
  return svCanvasTex(c, 1, 1);
}
function svGetPlazaTex(key){
  W.tex.svPlazaV48 = W.tex.svPlazaV48 || {};
  if (!W.tex.svPlazaV48[key]) W.tex.svPlazaV48[key] = svMakePlazaTex(key);
  return W.tex.svPlazaV48[key];
}
function svGetPathTex(key){
  W.tex.svPathV48 = W.tex.svPathV48 || {};
  if (!W.tex.svPathV48[key]) W.tex.svPathV48[key] = svMakePathTex(key);
  return W.tex.svPathV48[key];
}
/* 테마 전용 장식 (사막 선인장·석양 / 유적 발광 결정·글로우) — 숲과 같은 충돌체 위치에 배치, 테마 선택 시 표시 */
function svBuildThemeDecor(sc){
  const S = AR.sv; const spots = S.themeSpots || { trees: [], pils: [], rocks: [], graves: [], lanterns: [] };
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(), e4 = new THREE.Euler();
  /* ---- 황금 사막 ---- */
  try {
    const gD = new THREE.Group(); gD.visible = false; sc.add(gD); S.themeDesert = gD;
    /* v48: 로우폴리 사구아로 선인장 — 세로 줄기 + 높이 비대칭 좌/우 꺾인 팔 + 짙은/연녹색 톤 차이 + 꼭대기 분홍·노랑 꽃 봉오리 (파트별 vertex color · 단일 지오메트리 InstancedMesh 1 드로우 유지) */
    const CC = { trunk: 0x0f5729, trunkTop: 0x1b6f3b, armL: 0x146231, armLHi: 0x237f46, armR: 0x125d2e, armRHi: 0x207a42, budP: 0xff2a80, budY: 0xffad00, budC: 0xfff0a0 };
    const domeG = (r) => new THREE.SphereGeometry(r, 8, 3, 0, TAU, 0, Math.PI / 2);
    const cactusGeo = svMergeGeos([
      /* 줄기(아래 굵게·위로 살짝 가늘게) + 둥근 꼭대기 */
      [new THREE.CylinderGeometry(0.25, 0.35, 2.25, 8), 0, 1.125, 0, 0, CC.trunk],
      [domeG(0.25), 0, 2.25, 0, 0, CC.trunkTop],
      /* 왼팔 — 높게 꺾인 팔 (엘보 → 위로) */
      [new THREE.CylinderGeometry(0.13, 0.145, 0.5, 7), -0.38, 1.46, 0, Math.PI / 2, CC.armL],
      [new THREE.SphereGeometry(0.145, 6, 4), -0.63, 1.46, 0, 0, CC.armL],
      [new THREE.CylinderGeometry(0.14, 0.155, 0.95, 7), -0.63, 1.935, 0, 0, CC.armLHi],
      [domeG(0.14), -0.63, 2.41, 0, 0, CC.armLHi],
      /* 왼팔 꼭대기 노랑 꽃 봉오리 */
      [new THREE.SphereGeometry(0.105, 6, 4), -0.63, 2.53, 0, 0, CC.budY],
      [new THREE.SphereGeometry(0.05, 5, 3), -0.63, 2.62, 0, 0, CC.budC],
      /* 오른팔 — 낮게 꺾인 팔 (왼팔과 비대칭) */
      [new THREE.CylinderGeometry(0.12, 0.135, 0.46, 7), 0.36, 1.0, 0, -Math.PI / 2, CC.armR],
      [new THREE.SphereGeometry(0.135, 6, 4), 0.59, 1.0, 0, 0, CC.armR],
      [new THREE.CylinderGeometry(0.13, 0.145, 0.64, 7), 0.59, 1.32, 0, 0, CC.armRHi],
      [domeG(0.13), 0.59, 1.64, 0, 0, CC.armRHi],
      /* 오른팔 꼭대기 분홍 꽃 봉오리 */
      [new THREE.SphereGeometry(0.095, 6, 4), 0.59, 1.76, 0, 0, CC.budP],
      [new THREE.SphereGeometry(0.045, 5, 3), 0.59, 1.845, 0, 0, CC.budC],
      /* 줄기 꼭대기 분홍 꽃 봉오리 */
      [new THREE.SphereGeometry(0.115, 6, 4), 0, 2.49, 0, 0, CC.budP],
      [new THREE.SphereGeometry(0.055, 5, 3), 0, 2.585, 0, 0, CC.budC]
    ]);
    const nT = spots.trees.length; const cact = new THREE.InstancedMesh(cactusGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.86, emissive: 0x0c2c16, emissiveIntensity: 0.3 }), Math.max(1, nT));
    cact.frustumCulled = false;
    for (let i = 0; i < nT; i++) { const sp = spots.trees[i]; const sc0 = sp[2] * 0.96; p4.set(sp[0], 0, sp[1]); e4.set(0, (i * 1.37) % 6.28, 0); q4.setFromEuler(e4); s4.set(sc0, sc0 * (0.9 + (i % 3) * 0.08), sc0); m4.compose(p4, q4, s4); cact.setMatrixAt(i, m4); cact.setColorAt(i, new THREE.Color().setHSL(0.30 + (i % 5) * 0.014, 0.20, 0.94 - (i % 3) * 0.055)); }
    cact.count = nT; cact.instanceMatrix.needsUpdate = true; if (cact.instanceColor) cact.instanceColor.needsUpdate = true; gD.add(cact); S.themeCactus = cact;
    /* v164: 평면 태양 글로우 스프라이트 2장 폐지 — 3D 사막 조명(방향광·바닥·모래 톤)으로만 표현 */
    S.themeDesertSun = null;
  } catch (e) {}
  /* ---- 달빛 유적 ---- */
  try {
    const gR = new THREE.Group(); gR.visible = false; sc.add(gR); S.themeRuins = gR;
    const c1 = new THREE.OctahedronGeometry(0.42, 0); c1.scale(1, 2.5, 1); c1.translate(0, 1.05, 0);
    const c2 = new THREE.OctahedronGeometry(0.24, 0); c2.scale(1, 2.4, 1); c2.applyMatrix4(new THREE.Matrix4().makeRotationZ(0.42).setPosition(0.5, 0.45, 0.05));
    const c3 = new THREE.OctahedronGeometry(0.2, 0); c3.scale(1, 2.4, 1); c3.applyMatrix4(new THREE.Matrix4().makeRotationZ(-0.5).setPosition(-0.46, 0.42, -0.06));
    const cryGeo = svMergeGeos([[c1], [c2], [c3]]);
    const nT = spots.trees.length; const cry = new THREE.InstancedMesh(cryGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x6a4cff, emissiveIntensity: 0.85, roughness: 0.26, metalness: 0.15 }), Math.max(1, nT));
    cry.frustumCulled = false;
    const cryCols = [[0.5, 0.72, 0.68], [0.72, 0.66, 0.72], [0.86, 0.72, 0.68], [0.58, 0.7, 0.62]];
    S.themeRuinGlows = [];
    for (let i = 0; i < nT; i++) {
      const sp = spots.trees[i]; const sc0 = sp[2] * (0.85 + (i % 4) * 0.12); p4.set(sp[0], 0, sp[1]); e4.set(0, (i * 2.11) % 6.28, (i % 3) * 0.08 - 0.08); q4.setFromEuler(e4); s4.set(sc0, sc0 * (0.9 + (i % 3) * 0.14), sc0); m4.compose(p4, q4, s4); cry.setMatrixAt(i, m4);
      const hc = cryCols[i % cryCols.length]; cry.setColorAt(i, new THREE.Color().setHSL(hc[0], hc[1], hc[2]));
      /* v164: 유적 결정 주변 2D 스프라이트 글로우 폐지 — 결정 자체 emissive(0x6a4cff)로 발광 표현 */
    }
    cry.count = nT; cry.instanceMatrix.needsUpdate = true; if (cry.instanceColor) cry.instanceColor.needsUpdate = true; gR.add(cry); S.themeCrystal = cry;
    /* v164: 중앙 제단 달빛 글로우 스프라이트 폐지 */
  } catch (e) {}
  /* ---------------- v53: 6챕터 바이옴 전용 장식 (설원 · 수정 늪 · 불꽃 화산 · 하늘섬) ---------------- */
  /* v164: 바이옴 장식 글로우 스프라이트(최대 수십 장 = 드로우콜 폭증) 전면 폐지 — 발광은 3D 메시 emissive·조명이 담당 */
  const glowSprite = (grp, gx, gy, gz, color, scale, op) => null;
  try {
    /* ---- 설원: 눈 덮인 소나무 + 빙결 수정 ---- */
    const gS = new THREE.Group(); gS.visible = false; sc.add(gS); S.themeSnow = gS;
    const snowGeo = svMergeGeos([
      [new THREE.CylinderGeometry(0.16, 0.24, 1.4, 7), 0, 0.7, 0, 0, 0x6a4a2c],
      [new THREE.ConeGeometry(1.18, 1.5, 8), 0, 1.68, 0, 0, 0x2e6cae],
      [new THREE.ConeGeometry(0.92, 1.35, 8), 0, 2.52, 0, 0, 0xa8d8ff],
      [new THREE.ConeGeometry(0.64, 1.25, 8), 0, 3.24, 0, 0, 0xffffff]
    ]);
    const nT = spots.trees.length;
    const snowTrees = new THREE.InstancedMesh(snowGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.78, emissive: 0x3a78c0, emissiveIntensity: 0.28 }), Math.max(1, nT));
    snowTrees.frustumCulled = false;
    for (let i = 0; i < nT; i++) { const sp = spots.trees[i]; const sc0 = sp[2] * 0.94; p4.set(sp[0], 0, sp[1]); e4.set(0, (i * 1.7) % 6.28, 0); q4.setFromEuler(e4); s4.set(sc0, sc0 * (0.9 + (i % 3) * 0.08), sc0); m4.compose(p4, q4, s4); snowTrees.setMatrixAt(i, m4); snowTrees.setColorAt(i, new THREE.Color().setHSL(0.58, 0.1 + (i % 4) * 0.06, 0.96 - (i % 3) * 0.04)); }
    snowTrees.count = nT; snowTrees.instanceMatrix.needsUpdate = true; if (snowTrees.instanceColor) snowTrees.instanceColor.needsUpdate = true; gS.add(snowTrees); S.themeSnowTrees = snowTrees;
    const nP = spots.pils.length;
    const c1 = new THREE.OctahedronGeometry(0.42, 0); c1.scale(1, 2.8, 1); c1.translate(0, 1.2, 0);
    const c2 = new THREE.OctahedronGeometry(0.22, 0); c2.scale(1, 2.4, 1); c2.applyMatrix4(new THREE.Matrix4().makeRotationZ(0.45).setPosition(0.5, 0.55, 0.05));
    const iceGeo = svMergeGeos([[c1], [c2]]);
    const ice = new THREE.InstancedMesh(iceGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x58b8ff, emissiveIntensity: 0.9, roughness: 0.16, metalness: 0.2 }), Math.max(1, Math.min(nP, 60)));
    ice.frustumCulled = false; let ic = 0;
    for (let i = 0; i < nP && ic < 60; i += 2) { const sp = spots.pils[i]; const sc0 = 0.8 + (i % 3) * 0.25; p4.set(sp[0], 0, sp[1]); e4.set(0, (i * 1.9) % 6.28, (i % 3) * 0.06 - 0.06); q4.setFromEuler(e4); s4.set(sc0 * 0.9, sc0, sc0 * 0.9); m4.compose(p4, q4, s4); ice.setMatrixAt(ic, m4); ice.setColorAt(ic, new THREE.Color().setHSL(0.55 + (i % 3) * 0.02, 0.55, 0.78)); ic++; if (i % 4 === 0) glowSprite(gS, sp[0], 2.0 * sc0, sp[1], i % 8 === 0 ? 0xbfe8ff : 0x8fd8ff, 3.6 * sc0, 0.6); }
    ice.count = ic; ice.instanceMatrix.needsUpdate = true; if (ice.instanceColor) ice.instanceColor.needsUpdate = true; gS.add(ice); S.themeIce = ice;
    glowSprite(gS, 0, 10, -14, 0x9fc8f0, 18, 0.10);
  } catch (e) {}
  try {
    /* ---- 수정 늪: 발광 버섯 + 늪 안개 ---- */
    const gW = new THREE.Group(); gW.visible = false; sc.add(gW); S.themeSwamp = gW;
    const shroomGeo = svMergeGeos([
      [new THREE.CylinderGeometry(0.2, 0.32, 1.7, 8), 0, 0.85, 0, 0, 0xdce8c4],
      [new THREE.SphereGeometry(1.05, 10, 6, 0, TAU, 0, Math.PI / 2), 0, 1.62, 0, 0, 0x35c46a],
      [new THREE.CylinderGeometry(1.05, 1.05, 0.12, 10), 0, 1.62, 0, 0, 0xc8ffd0],
      [new THREE.SphereGeometry(0.3, 6, 4), 0.38, 2.34, 0.2, 0, 0xd8ff9a],
      [new THREE.SphereGeometry(0.24, 6, 4), -0.36, 2.42, -0.15, 0, 0xd8ff9a],
      [new THREE.SphereGeometry(0.2, 6, 4), 0.05, 2.5, -0.3, 0, 0xd8ff9a]
    ]);
    const nT2 = spots.trees.length;
    const shrooms = new THREE.InstancedMesh(shroomGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.55, emissive: 0x2a8a44, emissiveIntensity: 0.55 }), Math.max(1, nT2));
    shrooms.frustumCulled = false;
    for (let i = 0; i < nT2; i++) { const sp = spots.trees[i]; const sc0 = sp[2] * 0.92; p4.set(sp[0], 0, sp[1]); e4.set((i % 3 - 1) * 0.08, (i * 2.3) % 6.28, 0); q4.setFromEuler(e4); s4.set(sc0 * (0.9 + (i % 4) * 0.1), sc0 * (0.85 + (i % 3) * 0.16), sc0 * (0.9 + (i % 4) * 0.1)); m4.compose(p4, q4, s4); shrooms.setMatrixAt(i, m4); shrooms.setColorAt(i, new THREE.Color().setHSL(0.34 + (i % 5) * 0.02, 0.5, 0.82 - (i % 3) * 0.08)); }
    shrooms.count = nT2; shrooms.instanceMatrix.needsUpdate = true; if (shrooms.instanceColor) shrooms.instanceColor.needsUpdate = true; gW.add(shrooms); S.themeShrooms = shrooms;
    S.themeSwampGlows = [];
    for (let i = 0; i < nT2; i += 5) { const sp = spots.trees[i]; const g2 = glowSprite(gW, sp[0], 1.6, sp[1], i % 10 === 0 ? 0x8dff6a : 0x4be07a, 4.6 * sp[2], 0.5); if (g2) S.themeSwampGlows.push(g2); }
    const ms = glowSprite(gW, 0, 2.2, 0, 0x5cff6a, 40, 0.16); if (ms) S.themeSwampMist = ms;
  } catch (e) {}
  try {
    /* ---- 불꽃 화산: 현무암 첨탑 + 용암 수정 ---- */
    const gV = new THREE.Group(); gV.visible = false; sc.add(gV); S.themeVolcano = gV;
    const rockGeo = svMergeGeos([
      [new THREE.ConeGeometry(0.78, 3.3, 6), 0, 1.65, 0, 0, 0x2a1e1c],
      [new THREE.ConeGeometry(0.46, 2.3, 5), 0.6, 1.15, 0.2, 0.28, 0x3a2622],
      [new THREE.ConeGeometry(0.4, 2.0, 5), -0.52, 1.0, -0.22, -0.3, 0x33201c]
    ]);
    const coreGeo = svMergeGeos([
      [new THREE.OctahedronGeometry(0.3, 0), 0, 3.0, 0, 0, 0xff8a2e],
      [new THREE.OctahedronGeometry(0.2, 0), 0.62, 2.0, 0.2, 0, 0xffc24a],
      [new THREE.OctahedronGeometry(0.18, 0), -0.52, 1.8, -0.22, 0, 0xff6a1e]
    ]);
    const nT3 = spots.trees.length;
    const lavaRock = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.92, emissive: 0x3a0e06, emissiveIntensity: 0.3 }), Math.max(1, nT3));
    const lavaCore = new THREE.InstancedMesh(coreGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.3, emissive: 0xff5a1a, emissiveIntensity: 1.25 }), Math.max(1, nT3));
    lavaRock.frustumCulled = false; lavaCore.frustumCulled = false;
    for (let i = 0; i < nT3; i++) { const sp = spots.trees[i]; const sc0 = sp[2] * 0.95; p4.set(sp[0], 0, sp[1]); e4.set(0, (i * 1.3) % 6.28, 0); q4.setFromEuler(e4); s4.set(sc0, sc0 * (0.85 + (i % 4) * 0.12), sc0); m4.compose(p4, q4, s4); lavaRock.setMatrixAt(i, m4); lavaCore.setMatrixAt(i, m4); lavaRock.setColorAt(i, new THREE.Color().setHSL(0.03, 0.25, 0.78 + (i % 3) * 0.08)); }
    lavaRock.count = nT3; lavaCore.count = nT3; lavaRock.instanceMatrix.needsUpdate = true; lavaCore.instanceMatrix.needsUpdate = true; if (lavaRock.instanceColor) lavaRock.instanceColor.needsUpdate = true;
    gV.add(lavaRock); gV.add(lavaCore); S.themeLavaRock = lavaRock; S.themeLavaCore = lavaCore;
    S.themeVolcanoGlows = [];
    for (let i = 0; i < nT3; i += 4) { const sp = spots.trees[i]; const g2 = glowSprite(gV, sp[0], 3.0 * sp[2], sp[1], i % 8 === 0 ? 0xff8a2e : 0xff5a1a, 4.4 * sp[2], 0.62); if (g2) S.themeVolcanoGlows.push(g2); }
    glowSprite(gV, 0, 1.5, 0, 0xff4a1a, 46, 0.14);
  } catch (e) {}
  try {
    /* ---- 하늘섬: 무지개 수정 + 구름 ---- */
    const gK = new THREE.Group(); gK.visible = false; sc.add(gK); S.themeSky = gK;
    const cry1 = new THREE.OctahedronGeometry(0.44, 0); cry1.scale(1, 2.6, 1); cry1.translate(0, 1.15, 0);
    const cry2 = new THREE.OctahedronGeometry(0.26, 0); cry2.scale(1, 2.5, 1); cry2.applyMatrix4(new THREE.Matrix4().makeRotationZ(0.42).setPosition(0.55, 0.55, 0.05));
    const cry3 = new THREE.OctahedronGeometry(0.22, 0); cry3.scale(1, 2.4, 1); cry3.applyMatrix4(new THREE.Matrix4().makeRotationZ(-0.5).setPosition(-0.5, 0.5, -0.06));
    const skyCryGeo = svMergeGeos([[cry1], [cry2], [cry3]]);
    const nT4 = spots.trees.length;
    const skyCry = new THREE.InstancedMesh(skyCryGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c0, emissiveIntensity: 0.85, roughness: 0.2, metalness: 0.1 }), Math.max(1, nT4));
    skyCry.frustumCulled = false;
    const skyCols = [[0.90, 0.72, 0.80], [0.56, 0.72, 0.80], [0.12, 0.72, 0.80], [0.75, 0.68, 0.82], [0.32, 0.70, 0.80]];
    for (let i = 0; i < nT4; i++) { const sp = spots.trees[i]; const sc0 = sp[2] * (0.85 + (i % 4) * 0.12); p4.set(sp[0], 0, sp[1]); e4.set(0, (i * 2.11) % 6.28, (i % 3) * 0.08 - 0.08); q4.setFromEuler(e4); s4.set(sc0, sc0 * (0.9 + (i % 3) * 0.14), sc0); m4.compose(p4, q4, s4); skyCry.setMatrixAt(i, m4); const hc = skyCols[i % skyCols.length]; skyCry.setColorAt(i, new THREE.Color().setHSL(hc[0], hc[1], hc[2])); }
    skyCry.count = nT4; skyCry.instanceMatrix.needsUpdate = true; if (skyCry.instanceColor) skyCry.instanceColor.needsUpdate = true; gK.add(skyCry); S.themeSkyCry = skyCry;
    for (let i = 0; i < nT4; i += 3) { const sp = spots.trees[i]; glowSprite(gK, sp[0] + (i % 2 ? 1.4 : -1.2), 1.1, sp[1] + (i % 3 ? -1 : 1.2), 0xffffff, 3.2 * sp[2], 0.5); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.3, rr = 30 + (i % 3) * 14; glowSprite(gK, Math.cos(a) * rr, 2.2 + (i % 2) * 1.4, Math.sin(a) * rr, i % 2 ? 0xffffff : 0xffe8f8, 18 + (i % 3) * 5, 0.65); }
    glowSprite(gK, 0, 12, -20, 0xffffff, 34, 0.6);
  } catch (e) {}
}
/* 테마 적용 — 색·조명·안개·바닥 텍스처·장식 표시 전환 (충돌체·성검·젬·상자는 손대지 않음) */
function svApplyTheme(key){
  const S = AR.sv, sc = S.scene; if (!sc) return null;
  const th = W.svTheme(key); S.map = th.key; S.mapName = th.ko; S.mapCol = th.col;
  try {
    /* v53: 바이옴 바닥 텍스처는 해당 테마를 실제로 열 때만 생성 (모바일 메모리 절약) */
    if (th.key === 'desert' && !W.tex.svSandV46) W.tex.svSandV46 = svMakeSandFloorTex();
    if (th.key === 'ruins' && !W.tex.svRuinV46) W.tex.svRuinV46 = svMakeRuinFloorTex();
    if (th.key === 'snow' && !W.tex.svSnowV53) W.tex.svSnowV53 = svMakeSnowFloorTex();
    if (th.key === 'swamp' && !W.tex.svSwampV53) W.tex.svSwampV53 = svMakeSwampFloorTex();
    if (th.key === 'volcano' && !W.tex.svVolcanoV53) W.tex.svVolcanoV53 = svMakeVolcanoFloorTex();
    if (th.key === 'sky' && !W.tex.svSkyV53) W.tex.svSkyV53 = svMakeSkyFloorTex();
  } catch (e) {}
  /* v82: 테마별 안개 거리·바닥 반사/거칠기·광량 배율 — 어두운 바닥(숲·늪·화산)은 대비를 살리고, 밝은 설원·하늘섬은 날아가지 않게 낮춘다 */
  const L = S.themeLights;
  const _lm = th.lightMul != null ? th.lightMul : 1;
  const _tv = { bg: new THREE.Color(th.bg), fog: new THREE.Color(th.fog), fogNear: th.fogNear || 30, fogFar: th.fogFar || 112,
    /* v185: 하늘광 0.80→0.95 · 주광 1.45→1.58 · 보조 1.05→1.15 · 앰비언트 0.55→0.70 — 거칠고 밋밋해진 조명·색감 복원 */
    hemiC: new THREE.Color(th.hemi[0]), hemiG: new THREE.Color(th.hemi[1]), hemi: +(th.hemi[2] * 0.95 * _lm).toFixed(3),
    dirC: new THREE.Color(th.dir), dir: +(th.dirI * 1.58 * _lm).toFixed(3),
    fillC: new THREE.Color(th.fill), fill: +(th.fillI * 1.15 * _lm).toFixed(3),
    ambC: new THREE.Color(th.amb), amb: +(th.ambI * 0.70 * _lm).toFixed(3),
    floorEnv: th.floorEnv != null ? th.floorEnv : 0.08, floorRough: th.floorRough != null ? th.floorRough : 0.9 };
  try {
    if (!(sc.background && sc.background.isColor)) sc.background = new THREE.Color(th.bg);
    if (sc.fog) { sc.fog.color.setHex(th.fog); sc.fog.near = _tv.fogNear; sc.fog.far = _tv.fogFar; }
  } catch (e) {}
  if (L) { try { L.hemi.color.copy(_tv.hemiC); L.hemi.groundColor.copy(_tv.hemiG); L.hemi.intensity = _tv.hemi; L.dir.color.copy(_tv.dirC); L.dir.intensity = _tv.dir; L.dir.position.set(th.dirPos[0], th.dirPos[1], th.dirPos[2]); L.fill.color.copy(_tv.fillC); L.fill.intensity = _tv.fill; L.amb.color.copy(_tv.ambC); L.amb.intensity = _tv.amb; S.themeDirOff = th.dirPos; } catch (e) {} }
  /* v82: 다른 바이옴으로 넘어갈 때 조명·안개·바닥 대비가 0.9초 부드럽게 크로스페이드 (같은 바이옴 연속 판은 즉시) */
  try {
    const _prev = S._themeVals;
    if (L && _prev && S._themeKey !== th.key) {
      S.themeBlend = { t: 0, dur: 0.9, from: _prev, to: _tv };
      if (sc.background && sc.background.isColor) sc.background.copy(_prev.bg);
      if (sc.fog) { sc.fog.color.copy(_prev.fog); sc.fog.near = _prev.fogNear; sc.fog.far = _prev.fogFar; }
      L.hemi.color.copy(_prev.hemiC); L.hemi.groundColor.copy(_prev.hemiG); L.hemi.intensity = _prev.hemi; L.dir.color.copy(_prev.dirC); L.dir.intensity = _prev.dir; L.fill.color.copy(_prev.fillC); L.fill.intensity = _prev.fill; L.amb.color.copy(_prev.ambC); L.amb.intensity = _prev.amb;
    } else S.themeBlend = null;
    S._themeVals = _tv; S._themeKey = th.key;
  } catch (e) {}
  const F = S.themeForest; if (F) { const v = th.key === 'forest'; Object.keys(F).forEach(k => { if (F[k]) F[k].visible = v; }); }
  if (S.themeForestRing) S.themeForestRing.visible = th.key === 'forest'; /* v94(#55133): 숲 중앙 링(소나무·덤불)은 숲 테마 전용 */
  if (S.themeCenter && S.themeCenter.group) S.themeCenter.group.visible = th.key !== 'forest'; /* v94(#55133): 흰 사각 기둥은 숲에서 숨김 */
  if (S.themeDesert) S.themeDesert.visible = th.key === 'desert';
  if (S.themeRuins) S.themeRuins.visible = th.key === 'ruins';
  if (S.themeSnow) S.themeSnow.visible = th.key === 'snow';
  if (S.themeSwamp) S.themeSwamp.visible = th.key === 'swamp';
  if (S.themeVolcano) S.themeVolcano.visible = th.key === 'volcano';
  if (S.themeSky) S.themeSky.visible = th.key === 'sky';
  if (S.fireflyInst) { try { S.fireflyInst.material.color.setHex(th.sparkCol || 0xfff2a0); } catch (e) {} }
  if (S.fireflies) S.fireflies.forEach(f => { try { f.material.color.setHex(th.sparkCol || 0xfff2a0); } catch (e) {} });
  if (S.themeFloor) { try { S.themeFloor.material.map = th.key === 'desert' ? W.tex.svSandV46 : th.key === 'ruins' ? W.tex.svRuinV46 : th.key === 'snow' ? W.tex.svSnowV53 : th.key === 'swamp' ? W.tex.svSwampV53 : th.key === 'volcano' ? W.tex.svVolcanoV53 : th.key === 'sky' ? W.tex.svSkyV53 : W.tex.svMossV94; S.themeFloor.material.color.setHex(th.floorCol); S.themeFloor.material.envMapIntensity = _tv.floorEnv; S.themeFloor.material.roughness = _tv.floorRough; S.themeFloor.material.needsUpdate = true; } catch (e) {} }
  try {
    if (S.themePlaza) { try { S.themePlaza.material.map = svGetPlazaTex(th.key); S.themePlaza.material.color.setHex(0xffffff); S.themePlaza.material.needsUpdate = true; } catch (e) {} }
    if (S.themePlazaRim) S.themePlazaRim.material.color.setHex(th.rimCol);
    if (S.themePathMat) { try { S.themePathMat.map = svGetPathTex(th.key); S.themePathMat.color.setHex(0xffffff); S.themePathMat.needsUpdate = true; } catch (e) {} }
    if (S.themePilMat) S.themePilMat.color.setHex(th.pilCol);
    if (S.themeRockMat) S.themeRockMat.color.setHex(th.rockCol);
    if (S.themeGraveMat) S.themeGraveMat.color.setHex(th.graveCol);
    if (S.themeLanternMat) S.themeLanternMat.color.setHex(th.lanternPostCol);
    if (S.themeCenter) { S.themeCenter.pMat.color.setHex(th.pilCol); S.themeCenter.capMat.color.setHex(th.capCol); S.themeCenter.runes.forEach(r => { try { r.material.color.setHex(th.ringCol); } catch (e) {} }); }
    if (S.boundRing) S.boundRing.material.color.setHex(th.ringCol);
    if (S.themeMoonGlow) S.themeMoonGlow.material.color.setHex(th.moonCol);
    if (S.themeLantern) { S.themeLantern.glows.forEach(g2 => { try { g2.material.color.setHex(th.lanternCol); } catch (e) {} }); S.themeLantern.pools.forEach(p2 => { try { p2.material.color.setHex(th.lanternCol); } catch (e) {} }); if (S.themeLantern.glowInst) { try { S.themeLantern.glowInst.material.color.setHex(th.lanternCol); } catch (e) {} } }
  } catch (e) {}
  return S.map;
}
function buildSurvivalScene(){
  const S = AR.sv; if (S.scene) return S.scene;
  const sc = new THREE.Scene(); S.scene = sc;
  S.cols = []; S.colGrid = null; /* v10.10(?v=41): 지형 충돌 리스트 */
  sc.background = new THREE.Color(0x0b1830);
  sc.fog = new THREE.Fog(0x0f2038, 30, 112); // v9.5 (#40223): 240×240m 확장 — 먼 안개 경계
  if (W.envTex) sc.environment = W.envTex;
  // v9.4: 뱀서식 무드 — 깊은 달빛 인디고/에메랄드 대비. 밝은 무기·젬·스켈레톤이 화면에서 확 튀도록 조명을 누르고 웜 브레이지로 포인트를 준다
  const svHemi = new THREE.HemisphereLight(0x9fc0ff, 0x143a2c, 0.30); sc.add(svHemi);
  const dir = new THREE.DirectionalLight(0xbcd8ff, 0.85); dir.position.set(-12, 22, 8); /* v66(#52295): 본게임 43338 PBR 무드 — 강한 방향광 + 실시간 그림자 */
  try { dir.castShadow = true; const _shRes2 = W.isMobile ? 512 : 1024; dir.shadow.mapSize.set(_shRes2, _shRes2); dir.shadow.camera.left = -18; dir.shadow.camera.right = 18; dir.shadow.camera.top = 18; dir.shadow.camera.bottom = -18; dir.shadow.camera.near = 1; dir.shadow.camera.far = 72; dir.shadow.bias = -0.0008; dir.shadow.normalBias = 0.03; } catch (e) {}
  sc.add(dir); sc.add(dir.target);
  const svFill = new THREE.DirectionalLight(0x6f8cff, 0.18); svFill.position.set(12, 10, -10); sc.add(svFill);
  const svAmb = new THREE.AmbientLight(0x223355, 0.07); sc.add(svAmb);
  /* v185: 저비용 쿨림 추가(점광원 0 유지) — 뱀서식 달빛 대비 + 유닛 림 */
  const svRim = new THREE.DirectionalLight(0x9fd2ff, 0.22); svRim.position.set(10, 9, -12); sc.add(svRim);
  S.themeLights = { hemi: svHemi, dir: dir, fill: svFill, amb: svAmb, rim: svRim };
  S.contactSh = v185ContactBuild(sc, 'svContactSh', RUSH_V185_CONTACT_MAX); /* v185: 접지 그림자 1콜 */
  const cam = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 280); S.cam = cam;
  /* v179: 모바일 near 0.1→0.5 — near/far 비율 2800→560 (원경 Z-fighting 0) */
  if (W.isMobile) { cam.near = RUSH_V179_CAM_NEAR; try { cam.updateProjectionMatrix(); } catch (e) {} }
  // v48: 들판 바닥 — 이음매 없는 이끼 잔디 1024(부드러운 얼룩·풀잎·들꽃·잔돌) + 어두운 고대 사원 광장 + 흙길
  if (!W.tex.svMossV94) W.tex.svMossV94 = svMakeForestFloorV48();
  // v9.5 (#40223): 240×240m — 반복 타일 잔디+사원 바닥이 지평선까지 이어지는 뱀서식 광활한 무대
  W.tex.svMossV94.wrapS = W.tex.svMossV94.wrapT = THREE.RepeatWrapping; W.tex.svMossV94.repeat.set(44, 44); W.tex.svMossV94.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), new THREE.MeshStandardMaterial({ map: W.tex.svMossV94, color: 0xd6f0de, roughness: 0.9, envMapIntensity: 0.08 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor); S.themeFloor = floor;
  // v48: 중앙 광장 — 테마별 불규칙 모자이크·침식 블렌딩 CanvasTexture (r 9.3, 외곽은 바닥 텍스처로 자연스럽게 녹아듦) + 테마별 흙길(알파 컷아웃 가장자리) + 달빛 링
  try {
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(9.3, 56), new THREE.MeshStandardMaterial({ map: svGetPlazaTex('forest'), color: 0xffffff, roughness: 0.82, envMapIntensity: 0.1 })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.015; sc.add(plaza);
    const plazaRim = new THREE.Mesh(new THREE.TorusGeometry(8.235, 0.095, 6, 64), new THREE.MeshStandardMaterial({ color: 0x3f4f70, roughness: 0.8, transparent: true, opacity: 0.24 })); plazaRim.rotation.x = -Math.PI / 2; plazaRim.position.y = 0.02; sc.add(plazaRim);
    const dirtMat = new THREE.MeshStandardMaterial({ map: svGetPathTex('forest'), color: 0xffffff, alphaTest: 0.5, roughness: 1, envMapIntensity: 0.08 });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const path = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 12), dirtMat); path.rotation.x = -Math.PI / 2; path.rotation.z = -a; path.position.set(Math.sin(a) * 14.2, 0.012, Math.cos(a) * 14.2); sc.add(path); }
    /* v164: 달빛 글로우 평면 스프라이트 폐지(2D 빌보드 제거) */
    S.themePlaza = plaza; S.themePlazaRim = plazaRim; S.themePathMat = dirtMat; S.themeMoonGlow = null;
  } catch (e) {}
  const ring = new THREE.Mesh(new THREE.TorusGeometry(199.65, 0.45, 6, 160), new THREE.MeshBasicMaterial({ color: 0x8fd3ff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; sc.add(ring); S.boundRing = ring;
  // 달빛 사원 기둥 6개 (플레이 반경 바깥 · 발광 룬) — v94(#55133): 그룹으로 묶어 숲 테마에서는 숨김(아래 themeForestRing 교체)
  try {
    const pGeo = new THREE.CylinderGeometry(0.42, 0.5, 3.4, 10); const pMat = new THREE.MeshStandardMaterial({ color: 0x7d8bb0, roughness: 0.82 });
    const capGeo = new THREE.BoxGeometry(1.2, 0.32, 1.2); const capMat = new THREE.MeshStandardMaterial({ color: 0xa4b2d0, roughness: 0.78 });
    const tcGrp = new THREE.Group(); sc.add(tcGrp);
    S.themeCenter = { pMat: pMat, capMat: capMat, runes: [], group: tcGrp };
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; const x = Math.cos(a) * 10.2, z = Math.sin(a) * 10.2; S.cols.push({ x: x, z: z, r: 0.62, kind: 'pillar', hideForest: Math.abs(Math.cos(a)) < 0.05 }); /* v94(#55133): z축 두 자리(0,±10.2)는 숲에서 소품·충돌 함께 제거 */ const col = new THREE.Mesh(pGeo, pMat); col.position.set(x, 1.7, z); tcGrp.add(col); const cap = new THREE.Mesh(capGeo, capMat); cap.position.set(x, 3.55, z); cap.rotation.y = -a; tcGrp.add(cap); /* v164: 룬 글로우 2D 스프라이트 6장 폐지 — 기둥 emissive 로 발광 표현 */ }
  } catch (e) {}
  /* v94(#55133): 속삭임 숲 중앙 링 — 이질적인 흰 사각 기둥(3D 사원 기둥+박스 캡) 대신 저폴리 소나무 4 (z축 두 자리는 숲에서 통째로 비워 타이머·HP 뒤 시인성 확보) */
  try {
    const fr = new THREE.Group(); fr.visible = false; sc.add(fr); S.themeForestRing = fr;
    const pineG = svMergeGeos([
      [new THREE.CylinderGeometry(0.16, 0.24, 1.5, 7), 0, 0.75, 0, 0, 0x4a2e16],
      [new THREE.ConeGeometry(1.18, 1.7, 8), 0, 1.75, 0, 0, 0x0f452b],
      [new THREE.ConeGeometry(0.92, 1.5, 8), 0, 2.55, 0, 0, 0x175c3a],
      [new THREE.ConeGeometry(0.62, 1.25, 8), 0, 3.25, 0, 0, 0x267a48]
    ]);
    const matP = new THREE.MeshStandardMaterial({ color: 0xc8d6cc, vertexColors: true, roughness: 0.94, flatShading: true, envMapIntensity: 0.16 });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + Math.PI / 6; if (Math.abs(Math.cos(a)) < 0.05) continue; /* z축 두 자리(타이머·HP 뒤 + 흙길 위)는 숲에서 비워 둔다 */
      const x = Math.cos(a) * 10.2, z = Math.sin(a) * 10.2;
      const mm = new THREE.Mesh(pineG, matP);
      mm.position.set(x, 0, z); mm.rotation.y = i * 1.7; mm.scale.setScalar(0.84 + (i % 2) * 0.1); mm.castShadow = true; mm.receiveShadow = true; fr.add(mm);
    }
  } catch (e) {}
  // v9.2: 생존 들판 환경 — 소나무 숲 · 바위 · 묘비 · 등불 (플레이 반경 r 15 밖)
  S.themeSpots = { trees: [], pils: [], rocks: [], graves: [], lanterns: [] }; S.themeLantern = { glows: [], pools: [] }; S.themeForest = {};
  try {
    const er = D._rng(4242); const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(), e4 = new THREE.Euler();
    const mkInst = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; sc.add(im); return im; };
    const NT = 240; const trunks = mkInst(new THREE.CylinderGeometry(0.16, 0.24, 1.5, 7), new THREE.MeshStandardMaterial({ color: 0x5a3a1c, roughness: 0.95, envMapIntensity: 0.25 }), NT);
    /* v9.8-C: 밋밋한 청록 원뿔 → 3단 레이어 소나무 + 둥근 활엽수 + 덤불 (스타일화 나무) */
    const leafLow = mkInst(new THREE.ConeGeometry(1.18, 1.7, 8), new THREE.MeshStandardMaterial({ color: 0x145c3a, roughness: 0.92, envMapIntensity: 0.22 }), NT);
    const leafMid = mkInst(new THREE.ConeGeometry(0.92, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0x1f7a4c, roughness: 0.92, envMapIntensity: 0.22 }), NT);
    const leafTop = mkInst(new THREE.ConeGeometry(0.62, 1.25, 8), new THREE.MeshStandardMaterial({ color: 0x37a05e, roughness: 0.9, envMapIntensity: 0.22, emissive: 0x0b2a1a, emissiveIntensity: 0.35 }), NT);
    const canopyA = mkInst(new THREE.IcosahedronGeometry(1.15, 1), new THREE.MeshStandardMaterial({ color: 0x2c8f55, roughness: 0.9, flatShading: true, envMapIntensity: 0.22 }), NT);
    const canopyB = mkInst(new THREE.IcosahedronGeometry(0.86, 1), new THREE.MeshStandardMaterial({ color: 0x49b86a, roughness: 0.9, flatShading: true, envMapIntensity: 0.22, emissive: 0x0c2f1c, emissiveIntensity: 0.3 }), NT);
    const bushG = mkInst(new THREE.IcosahedronGeometry(0.62, 0), new THREE.MeshStandardMaterial({ color: 0x23794a, roughness: 0.95, flatShading: true, envMapIntensity: 0.18 }), 90);
    S.themeForest = { trunks: trunks, leafLow: leafLow, leafMid: leafMid, leafTop: leafTop, canopyA: canopyA, canopyB: canopyB, bushG: bushG };
    let lowN = 0, midN = 0, topN = 0, canA = 0, canB = 0, bushN = 0;
    for (let i = 0; i < NT; i++) { const a = i / NT * Math.PI * 2 + er() * 0.3; const r = 13 + er() * 184; const sc0 = 0.75 + er() * 0.7; const x = Math.cos(a) * r, z = Math.sin(a) * r;
      S.cols.push({ x: x, z: z, r: 0.30 + 0.20 * sc0, kind: 'tree' }); if (i % 2 === 0) S.themeSpots.trees.push([x, z, sc0]);
      p4.set(x, 0.75 * sc0, z); e4.set(0, er() * 6.28, 0); q4.setFromEuler(e4); s4.set(sc0, sc0, sc0); m4.compose(p4, q4, s4); trunks.setMatrixAt(i, m4);
      if (i % 4 === 3) {
        // 둥근 활엽수 (2겹 폴리 캐노피)
        p4.set(x, 2.35 * sc0, z); e4.set(er() * 0.4, er() * 6.28, er() * 0.3); q4.setFromEuler(e4); s4.set(sc0 * 1.0, sc0 * 0.92, sc0 * 1.0); m4.compose(p4, q4, s4); canopyA.setMatrixAt(canA++, m4);
        p4.set(x - 0.35 * sc0, 2.95 * sc0, z + 0.2 * sc0); s4.set(sc0 * 0.62, sc0 * 0.58, sc0 * 0.62); m4.compose(p4, q4, s4); canopyB.setMatrixAt(canB++, m4);
        p4.set(x + 0.3 * sc0, 2.85 * sc0, z - 0.25 * sc0); m4.compose(p4, q4, s4); canopyB.setMatrixAt(canB++, m4);
      } else {
        // 3단 레이어 소나무 (아래→중간→밝은 꼭대기)
        e4.set(0, er() * 6.28, 0); q4.setFromEuler(e4);
        p4.set(x, 1.75 * sc0, z); s4.set(sc0 * 1.0, sc0 * 0.95, sc0 * 1.0); m4.compose(p4, q4, s4); leafLow.setMatrixAt(lowN++, m4);
        p4.set(x, 2.55 * sc0, z); s4.set(sc0 * 0.8, sc0 * 0.88, sc0 * 0.8); m4.compose(p4, q4, s4); leafMid.setMatrixAt(midN++, m4);
        p4.set(x, 3.25 * sc0, z); s4.set(sc0 * 0.58, sc0 * 0.8, sc0 * 0.58); m4.compose(p4, q4, s4); leafTop.setMatrixAt(topN++, m4);
      }
      if (bushN < 90 && er() < 0.42) { const ba = er() * 6.28, br2 = 11 + er() * 80; const bx = Math.cos(ba) * br2, bz = Math.sin(ba) * br2; const bs = 0.7 + er() * 0.9; p4.set(bx, 0.38 * bs, bz); e4.set(0, er() * 6.28, 0); q4.setFromEuler(e4); s4.set(bs * 1.25, bs * 0.8, bs * 1.15); m4.compose(p4, q4, s4); bushG.setMatrixAt(bushN++, m4); }
    }
    trunks.count = NT; leafLow.count = lowN; leafMid.count = midN; leafTop.count = topN; canopyA.count = canA; canopyB.count = canB; bushG.count = bushN;
    trunks.instanceMatrix.needsUpdate = leafLow.instanceMatrix.needsUpdate = leafMid.instanceMatrix.needsUpdate = leafTop.instanceMatrix.needsUpdate = canopyA.instanceMatrix.needsUpdate = canopyB.instanceMatrix.needsUpdate = bushG.instanceMatrix.needsUpdate = true;
    // v9.5 (#40223): 고대 석주 64개 — 광활한 사원 폐허 지형 (InstancedMesh)
    const NPIL = 96; const pilMat = new THREE.MeshStandardMaterial({ color: 0x7d8bb0, roughness: 0.86, envMapIntensity: 0.25 }); const pils = mkInst(new THREE.CylinderGeometry(0.62, 0.82, 6.2, 10), pilMat, NPIL); S.themePilMat = pilMat;
    for (let i = 0; i < NPIL; i++) { const a = er() * 6.28, r = 20 + er() * 95; const h0 = 0.5 + er() * 0.8; const px1 = Math.cos(a) * r, pz1 = Math.sin(a) * r; S.cols.push({ x: px1, z: pz1, r: 0.92, kind: 'pillar' }); S.themeSpots.pils.push([px1, pz1, h0]); p4.set(px1, 3.1 * h0, pz1); e4.set((er() - 0.5) * 0.12, er() * 6, (er() - 0.5) * 0.12); q4.setFromEuler(e4); s4.set(1, h0, 1); m4.compose(p4, q4, s4); pils.setMatrixAt(i, m4); }
    pils.instanceMatrix.needsUpdate = true;
    const NR = 120; const rocks = mkInst(new THREE.DodecahedronGeometry(0.6, 0), new THREE.MeshStandardMaterial({ color: 0x4c5a72, roughness: 0.95, envMapIntensity: 0.2 }), NR); S.themeRockMat = rocks.material;
    for (let i = 0; i < NR; i++) { const a = er() * 6.28, r = 18.5 + er() * 97.5; /* v94(#55133): 링 최소 반경 12→18.5 — 흰 회색 바위가 타이머·HP 뒤를 가리지 않게 */ const s0 = 0.55 + er() * 1.1; const rx1 = Math.cos(a) * r, rz1 = Math.sin(a) * r; S.cols.push({ x: rx1, z: rz1, r: 0.62 * s0 + 0.14, kind: 'rock' }); p4.set(rx1, 0.25 * s0, rz1); e4.set(er() * 3, er() * 6, er() * 3); q4.setFromEuler(e4); s4.set(s0, s0 * 0.75, s0); m4.compose(p4, q4, s4); rocks.setMatrixAt(i, m4); }
    rocks.instanceMatrix.needsUpdate = true;
    const NG = 96; const graves = mkInst(new THREE.BoxGeometry(0.62, 0.9, 0.24), new THREE.MeshStandardMaterial({ color: 0x5a6880, roughness: 0.95, envMapIntensity: 0.2 }), NG); S.themeGraveMat = graves.material;
    for (let i = 0; i < NG; i++) { const a = i / NG * Math.PI * 2 + 0.4 + er() * 0.2; const r = 18.5 + er() * 177; /* v94(#55133): 비석 링 최소 반경 12.5→18.5 */ const gx1 = Math.cos(a) * r, gz1 = Math.sin(a) * r; S.cols.push({ x: gx1, z: gz1, r: 0.38, kind: 'grave' }); p4.set(gx1, 0.4, gz1); e4.set((er() - 0.5) * 0.3, -a + Math.PI / 2 + (er() - 0.5) * 0.4, (er() - 0.5) * 0.3); q4.setFromEuler(e4); s4.set(1, 0.8 + er() * 0.45, 1); m4.compose(p4, q4, s4); graves.setMatrixAt(i, m4); }
    graves.instanceMatrix.needsUpdate = true;
    // 등불 기둥 + 빛무리 + 바닥 골든 풀 (따뜻한 브레이지 대비)
    const postGeo = new THREE.CylinderGeometry(0.09, 0.12, 2.1, 6); const postMat = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.95, envMapIntensity: 0.25 }); S.themeLanternMat = postMat;
    S.lanterns = [];
    /* v164: 등불 글로우 2D 스프라이트 24장 + 바닥 반투명 원형 24장 → 3D 발광 오브 InstancedMesh 1콜(24) */
    const _lm4 = new THREE.Matrix4(), _lq = new THREE.Quaternion(), _lp = new THREE.Vector3(), _ls = new THREE.Vector3();
    const _glowMatL = new THREE.MeshBasicMaterial({ color: 0xffc56a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const lanternGlowInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.5, 0), _glowMatL, 24); lanternGlowInst.frustumCulled = false; sc.add(lanternGlowInst); S.themeLantern.glowInst = lanternGlowInst;
    let _lgi = 0;
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + 0.15 + er() * 0.2; const r = 12 + er() * 184; const x = Math.cos(a) * r, z = Math.sin(a) * r; S.cols.push({ x: x, z: z, r: 0.30, kind: 'lantern' }); const pp = new THREE.Mesh(postGeo, postMat); pp.position.set(x, 1.05, z); sc.add(pp);
      _lp.set(x, 2.25, z); _lq.identity(); _ls.setScalar(1.45); _lm4.compose(_lp, _lq, _ls); lanternGlowInst.setMatrixAt(_lgi++, _lm4);
      if (i % 8 === 0 && (!W.isMobile || rush185GfxProfile() === 'high')) { const pl = new THREE.PointLight(0xffb45e, 1.35, 9, 1.8); pl.position.set(x, 2.2, z); sc.add(pl); } /* v179: 모바일 PointLight 3개 → 0개 · v185: 높음 등급은 점광원 허용(자동/절약은 0 유지) */
    }
    lanternGlowInst.count = _lgi; lanternGlowInst.instanceMatrix.needsUpdate = true;
    /* 반딧불이 — 2D 스프라이트 56장 → InstancedMesh 1콜 3D 발광 오브 */
    S.fireflies = []; S.fireflyData = [];
    const _ffCap = 56;
    const fireflyInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), _ffCap);
    fireflyInst.frustumCulled = false; sc.add(fireflyInst); S.fireflyInst = fireflyInst; S.fireflyCap = _ffCap;
    for (let i = 0; i < _ffCap; i++) { const a = er() * 6.28, r = 3 + er() * 16; const bx = Math.cos(a) * r, bz = Math.sin(a) * r; const fd = { bx: bx, bz: bz, ph: er() * 6.28, sc: 0.24 + er() * 0.26 }; S.fireflyData.push(fd); _lp.set(bx, 1.4 + Math.sin(fd.ph) * 0.5, bz); _lq.identity(); _ls.setScalar(fd.sc); _lm4.compose(_lp, _lq, _ls); fireflyInst.setMatrixAt(i, _lm4); }
    fireflyInst.instanceMatrix.needsUpdate = true;
  } catch (e) {}
  /* v46(#47333): 테마 전용 장식(사막 선인장·석양 / 유적 발광 결정) 미리 생성 — svApplyTheme 이 표시 전환 */
  try { svBuildThemeDecor(sc); } catch (e) {}
  // v9.3: 부서지는 등촛대 양초 · 나무 상자 (뱀서식: 부수면 젬/코인/회복/자석 드랍)
  try {
    S.breakGroup = new THREE.Group(); sc.add(S.breakGroup);
    const candleMat = new THREE.MeshStandardMaterial({ color: 0xd8ae74, roughness: 0.7, emissive: 0xff8a3c, emissiveIntensity: 0.5 }); // v9.5: 따뜻한 밀랍색 · v164: 2D 불꽃 스프라이트 폐지 → 밀랍 emissive 로 촛불 발광
    /* v164: 등촛대·상자 240개의 불꽃 스프라이트 120장 폐지 + 지오메트리 공유(기존 촛대당 새 Geometry 2~4개 = 800여 개 중복 생성) */
    const standGeo = new THREE.CylinderGeometry(0.09, 0.14, 0.55, 8), waxGeo = new THREE.CylinderGeometry(0.075, 0.085, 0.34, 8), crateGeo = new THREE.BoxGeometry(0.62, 0.62, 0.62), bandGeo = new THREE.BoxGeometry(0.66, 0.08, 0.66);
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x9a6a34, roughness: 0.88 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd45e, roughness: 0.35, metalness: 0.7 });
    S.breakables = [];
    const spots = [[-3.2, -2.6, 'candle'], [3.4, -3.0, 'candle'], [-4.2, 2.6, 'crate'], [4.0, 3.2, 'crate'], [0.6, -5.2, 'candle'], [-6.2, -0.4, 'crate'], [6.4, 0.8, 'candle'], [0.2, 5.6, 'crate'], [-7.6, 4.2, 'candle'], [7.2, -5.0, 'candle'], [-6.8, -5.6, 'crate'], [5.8, 6.2, 'candle']];
    spots.forEach((sp, i) => {
      const grp = new THREE.Group(); grp.position.set(sp[0], 0, sp[1]);
      if (sp[2] === 'candle') {
        const stand = new THREE.Mesh(standGeo, goldMat); stand.position.y = 0.27; grp.add(stand);
        const wax = new THREE.Mesh(waxGeo, candleMat); wax.position.y = 0.72; grp.add(wax);
      } else {
        const box = new THREE.Mesh(crateGeo, crateMat); box.position.y = 0.31; box.rotation.y = i * 0.7; grp.add(box);
        const band = new THREE.Mesh(bandGeo, goldMat); band.position.y = 0.31; band.rotation.y = i * 0.7; grp.add(band);
      }
      S.breakGroup.add(grp);
      S.breakables.push({ x: sp[0], z: sp[1], kind: sp[2], alive: true, grp, ph: i * 1.3 });
    });
    // v9.5 (#40223): 240×240m 전역에 걸쳐 부서지는 등촛대·상자 복제 배치 (19개 구역 × 12 = 228개)
    [[0, 0], [44, -40], [-52, 30], [14, 78], [-40, -82], [70, 74], [0, -120], [104, -22], [-104, -58], [120, 44], [-84, 118], [62, -128], [-132, -10], [150, -90], [-160, 70], [20, 160], [-30, -170], [170, 140], [-170, -140]].slice(1).forEach((off, oi) => {
      spots.forEach((sp, i) => {
        const x = clamp(sp[0] + off[0], -192, 192), z = clamp(sp[1] + off[1], -192, 192); if (Math.abs(x) < 11 && Math.abs(z) < 11) return;
        const grp2 = new THREE.Group(); grp2.position.set(x, 0, z);
        if (sp[2] === 'candle') { const stand = new THREE.Mesh(standGeo, goldMat); stand.position.y = 0.27; grp2.add(stand); const wax = new THREE.Mesh(waxGeo, candleMat); wax.position.y = 0.72; grp2.add(wax); }
        else { const box = new THREE.Mesh(crateGeo, crateMat); box.position.y = 0.31; box.rotation.y = i * 0.7; grp2.add(box); const band = new THREE.Mesh(bandGeo, goldMat); band.position.y = 0.31; band.rotation.y = i * 0.7; grp2.add(band); }
        S.breakGroup.add(grp2); S.breakables.push({ x, z, kind: sp[2], alive: true, grp: grp2, ph: (oi * 12 + i) * 1.3 });
      });
    });
  } catch (e) {}
  svBuildColGrid(); // v10.10(?v=41): 돌·기둥·비석·나무·등불 원형 충돌 그리드
  // 보물 상자 (단일 메시, 활성 시에만 표시)
  S.chestMesh = new THREE.Group();
  let cm = null; try { if (W.ASSETS.kk.chest_gold) { const o = W.cloneGltf(W.ASSETS.kk.chest_gold, { h: 0.95, center: true }); cm = o.model; S.chestMesh.add(cm); } } catch (e) {}
  if (!cm) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 0.6), new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 0.6, roughness: 0.3 })); m.position.y = 0.35; S.chestMesh.add(m); }
  /* v164: 상자 주변 2D 글로우 스프라이트 폐지 */
  S.chestMesh.visible = false; sc.add(S.chestMesh);
  /* v108(#56344): 돌발 보물 상자 몹 전용 3D 상자 메시 (황금빛 발광 + 흔들림) */
  try {
    const bg = new THREE.Group(); let bcm = null;
    try { if (W.ASSETS.kk.chest_gold) { const o = W.cloneGltf(W.ASSETS.kk.chest_gold, { h: 1.05, center: true }); bcm = o.model; bg.add(bcm); } } catch (e) {}
    if (!bcm) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.7, 0.65), new THREE.MeshStandardMaterial({ color: 0xffd23a, metalness: 0.65, roughness: 0.28, emissive: 0x6a4200, emissiveIntensity: 0.4 })); m.position.y = 0.38; bg.add(m); }
    /* v164: 돌발 상자 2D 글로우 스프라이트 폐지 */
    bg.visible = false; sc.add(bg); S.bonusChestMesh = bg;
  } catch (e) {}
  // v9.3: 흰 박스 적 삭제 → 진짜 3D KayKit 스켈레톤 모델 풀 (미니언·전사·로그·마법사·보스)
  S.enemyCap = 58; S.enemyMesh = null; S.enemyEyes = null;
  svBuildEnemyPool(sc);
  // 원거리 적 마법탄 스프라이트 풀
  S.eshots = [];
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), new THREE.MeshBasicMaterial({ color: 0xc58bff })); m.visible = false; sc.add(m); S.eshots.push({ alive: false, mesh: m, x: 0, z: 0, vx: 0, vz: 0, life: 0, dmg: 9 }); }
  // 직선 투사체(단검·화살) 비주얼 풀 — v9.4: AdditiveBlending 발광 검기/화살
  S.projCap = 40; S.projMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.14, 0.72), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }), S.projCap); S.projMesh.frustumCulled = false; sc.add(S.projMesh);
  for (let i = 0; i < S.projCap; i++) { const m4 = new THREE.Matrix4(); m4.makeTranslation(0, -80, 0); S.projMesh.setMatrixAt(i, m4); }
  // v9.4: 뱀서식 무기 비주얼 풀 — 폭발 화염구(발광 운석+궤적) · 쌍도끼 부메랑(회전하는 3D 도끼)
  S.boltPool = [];
  for (let i = 0; i < 18; i++) {
    const g2 = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff0b8 })); g2.add(core);
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.30, 0), new THREE.MeshBasicMaterial({ color: 0xff8a2e, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); g2.add(shell);
    /* v164: 화염구·도끼 풀의 2D 글로우 스프라이트 34장 폐지 — 코어/쉘 3D 메시 발광만 유지 */
    g2.visible = false; sc.add(g2); S.boltPool.push({ g: g2, core, shell });
  }
  S.axePool = [];
  for (let i = 0; i < 16; i++) {
    const g2 = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.76), new THREE.MeshBasicMaterial({ color: 0xe8d4ff })); g2.add(handle);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.055, 0.28), new THREE.MeshBasicMaterial({ color: 0xd7b8ff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })); blade.position.set(0.21, 0, 0.27); g2.add(blade);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.055, 0.28), new THREE.MeshBasicMaterial({ color: 0xa97bff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); blade2.position.set(-0.21, 0, -0.27); g2.add(blade2);
    /* v164: 2D 글로우 스프라이트 폐지 */
    g2.visible = false; sc.add(g2); S.axePool.push(g2);
  }
  /* v10.10(?v=41, v40-sv-coin.png): 위에서 내려다보는 카메라에서 노란·초록 색종이 네모(8면체)·뭉개진 놋쇠 고리(원통)로 보이던 젬·금화 전면 교체
     → 캔버스에 직접 그린 고해상도 크리스털 보석(파랑·초록·빨강) · 매끈한 황금 코인 빌보드 스프라이트 (카메라 정면 고정 · 또렷한 외곽 림) */
  S.gemCap = 180;
  const billGeo = new THREE.PlaneGeometry(1, 1);
  const billMat = (tex) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.32, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  S.GEM_TIERS = [
    { key: 'blue',  w: 0.40, h: 0.50,  light: '#e2fdff', base: '#19d3ff', deep: '#0a58c8', rim: '#031a4d' }, /* 일반 · 시안(발광) */
    { key: 'green', w: 0.47, h: 0.5875, light: '#e8ffd2', base: '#39f07d', deep: '#0b8a42', rim: '#033018' }, /* 중형 · 초록 */
    { key: 'red',   w: 0.54, h: 0.675, light: '#ffd8ec', base: '#ff4fa3', deep: '#b40f5e', rim: '#45062a' }  /* 대형/보스 · 핫핑크 */
  ];
  S.gemTiers = []; S.gemTierMeshes = [];
  for (let tt = 0; tt < 3; tt++) {
    const gm = new THREE.InstancedMesh(billGeo, billMat(svMakeGemTexture(S.GEM_TIERS[tt])), S.gemCap);
    gm.frustumCulled = false; gm.renderOrder = 4 + tt; sc.add(gm);
    S.gemTiers.push({ key: S.GEM_TIERS[tt].key, w: S.GEM_TIERS[tt].w, h: S.GEM_TIERS[tt].h, mesh: gm, raw: gm.count }); S.gemTierMeshes.push(gm);
  }
  /* 황금 코인 빌보드 — 선명한 원형 + 다크골드 외곽선 + 별 엠보 + 상단 광택 (보석과 모양·색·크기 100% 분리) */
  S.coinCap = S.gemCap;
  S.coinMesh = new THREE.InstancedMesh(billGeo, billMat(svMakeCoinTexture()), S.coinCap);
  S.coinMesh.frustumCulled = false; S.coinMesh.renderOrder = 8; sc.add(S.coinMesh);
  S.gemGlowMesh = null; S.gemMesh = null; S.coinsShown = 0; S.gemsShown = { blue: 0, green: 0, red: 0, coins: 0 }; S._shownArr = [0, 0, 0, 0];
  /* v98(#55494): 젬 획득 스파클 — InstancedMesh 1개(48) 사전 할당 풀. 픽업마다 S.fx.burst로 스프라이트를 만들지 않는다(할당 0·드로우콜 1) */
  S.gspCap = 48;
  const gspTex = (W.vfxTex ? W.vfxTex('star_08') : (W.ASSETS.vfx && W.ASSETS.vfx.star_08)) || null;
  S.gspMat = new THREE.MeshBasicMaterial({ map: gspTex, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
  S.gspMesh = new THREE.InstancedMesh(billGeo, S.gspMat, S.gspCap); S.gspMesh.frustumCulled = false; S.gspMesh.renderOrder = 9; sc.add(S.gspMesh);
  S.gsp = []; for (let i = 0; i < S.gspCap; i++) S.gsp.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 0.24, size: 0.2, r: 1, g: 1, b: 1 });
  S._gspNext = 0; S._gspPrev = 0;
  try { const offG = new THREE.Matrix4().makeTranslation(0, -60, 0); for (let i = 0; i < S.gspCap; i++) S.gspMesh.setMatrixAt(i, offG); S.gspMesh.instanceMatrix.needsUpdate = true; } catch (e) {}
  try { const off0 = new THREE.Matrix4().makeTranslation(0, -60, 0); for (let gi = 0; gi < S.gemCap; gi++) { S.gemTierMeshes.forEach(m => m.setMatrixAt(gi, off0)); S.coinMesh.setMatrixAt(gi, off0); } S.gemTierMeshes.forEach(m => { m.instanceMatrix.needsUpdate = true; }); S.coinMesh.instanceMatrix.needsUpdate = true; } catch (e) {}
  S.GEM_COLS = [0x19d3ff, 0x39f07d, 0xff4fa3]; /* v151(#66584): 시안(일반) · 초록(중형) · 핫핑크(대형/보스) — 젬에 노란색 금지(금화와 혼동 방지) */
  /* v44(?v=44): 달빛 오로라 전면 리디자인 — 납작한 단색 원형 띠 폐기. 캔버스 그라데이션 디스크 + 얇은 달빛 림 + 회전 별빛/룬 입자 + 주기 투명 파동 펄스 (내부 거의 투명) */
  if (!W.tex.auraSvg44) W.tex.auraSvg44 = svMakeAuraTexture(false);
  if (!W.tex.auraEvo44) W.tex.auraEvo44 = svMakeAuraTexture(true);
  S.auraDiscMat = new THREE.MeshBasicMaterial({ map: W.tex.auraSvg44, color: 0xbfe4ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
  S.auraMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), S.auraDiscMat); S.auraMesh.rotation.x = -Math.PI / 2; S.auraMesh.position.y = 0.07; S.auraMesh.renderOrder = 2; sc.add(S.auraMesh);
  S.auraRim = new THREE.Mesh(new THREE.TorusGeometry(0.995, 0.006, 5, 96), new THREE.MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); S.auraRim.rotation.x = -Math.PI / 2; S.auraRim.position.y = 0.082; S.auraRim.visible = false; sc.add(S.auraRim);
  S.auraPulseRing = new THREE.Mesh(new THREE.TorusGeometry(0.9925, 0.0075, 5, 80), new THREE.MeshBasicMaterial({ color: 0xc9a4ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); S.auraPulseRing.rotation.x = -Math.PI / 2; S.auraPulseRing.position.y = 0.085; S.auraPulseRing.visible = false; sc.add(S.auraPulseRing);
  S.auraSparks = [];
  /* v50(#48674): 달빛 오로라 — 역회전 3겹 소용돌이 리본(에메랄드→시안→바이올렛→화이트, Additive) */
  S.auraRibbons = [];
  try {
    if (!W.tex.auraRibbon44) W.tex.auraRibbon44 = svMakeAuroraRibbonTexture();
    for (let i = 0; i < 3; i++) {
      const rb = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: W.tex.auraRibbon44, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }));
      rb.rotation.x = -Math.PI / 2; rb.position.y = 0.10 + i * 0.012; rb.renderOrder = 3 + i; rb.visible = false; sc.add(rb); S.auraRibbons.push(rb);
    }
  } catch (e) {}
  /* v160(#44196): 달빛 오로라 별가루 — 평면 스프라이트(하얀 네모 조각) 폐지 → 진짜 3D 발광 오브(작은 발광 팔면체)로 교체.
     구버전은 텍스처가 비거나(sRGB/그라데이션 누락) 저해상도에서 뭉개지면 하얀 사각형으로 보였다. 3D 메시는 각도·해상도와 무관하게 입체 발광체로 보인다. */
  S.auraSparks = [];
  { const orbGeo = new THREE.OctahedronGeometry(0.5, 0);   /* 지름 1 → scale 이 곧 크기(m) — 스프라이트 scale 체계 그대로 */
    for (let i = 0; i < 18; i++) { const sp = new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sp.visible = false; sp.frustumCulled = false; sc.add(sp); S.auraSparks.push(sp); } }
  S.auraR = 0; S.auraEvo = false;
  S.spinOrbs = [];
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), new THREE.MeshBasicMaterial({ color: 0xffd45e })); m.visible = false; sc.add(m); S.spinOrbs.push(m); }
  /* v10.10(?v=41): 회전 성검 — 플레이어 주위를 실제로 공전하는 3D 성검 메시(칼날+가드+손잡이) + 은은한 궤적 링 */
  S.holyCap = 8; S.holySteel = []; S.holyGold = [];
  for (let hi = 0; hi < S.holyCap; hi++) { const sw = svMakeSword(false); sc.add(sw.group); S.holySteel.push(sw); }
  for (let hi = 0; hi < S.holyCap; hi++) { const sw = svMakeSword(true); sc.add(sw.group); S.holyGold.push(sw); }
  S.holyRing = new THREE.Mesh(new THREE.TorusGeometry(0.9775, 0.0225, 5, 96), new THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); S.holyRing.rotation.x = -Math.PI / 2; S.holyRing.position.y = 0.06; S.holyRing.visible = false; sc.add(S.holyRing);
  /* v10.11(?v=42): 성검 잔상 슬래시 아크 — 검 뒤를 따라가는 짧은 반투명 궤적(강철=옅은 청백 · 천상의 대검=은은한 황금) */
  S.holyTrails = [];
  { const tg = new THREE.TorusGeometry(1.015, 0.085, 5, 12, 0.62); tg.rotateX(-Math.PI / 2);
    for (let hi = 0; hi < 8; hi++) { const tm = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); tm.visible = false; tm.position.y = 0.8; sc.add(tm); S.holyTrails.push(tm); } }
  S.bossGroup = new THREE.Group(); S.bossGroup.visible = false; sc.add(S.bossGroup);
  { const mc = W.monClone ? W.monClone('big/orc_skull', { h: 2.6, center: true, shadow: false, emissive: 0x661111, emissiveI: 0.6 }) : null; if (mc) S.bossGroup.add(mc.group); }
  /* v164: W.createFX Sprite 풀(최대 110장) 폐지 — burst·lure 는 3D LowPolyVFX 파편으로만 나간다 (update 만 위임) */
  S.fx = svMakeFx3D(S, W.createFX(sc));
  try { S.fx.ring = function (x, z, o) { return svShock144(S, x, z, o); }; } catch (e) {} /* v144 — 몬스터 웨이브! 도 평면 링 대신 3D 아크 리본 충격파 */
  /* v66(#52295): 본게임 PBR 그림자 무드 — 수목·바위·기둥·비석·영웅·적 접지 그림자, 바닥은 그림자 받기 */
  try { sc.traverse(o => { if (!(o.isMesh || o.isSkinnedMesh)) return; if (o === S.themeFloor || o === S.themePlaza || o === S.themePlazaRim) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || !m.isMeshStandardMaterial || m.transparent) return; if (o.geometry && (o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'CircleGeometry')) { o.receiveShadow = true; return; } o.castShadow = true; o.receiveShadow = true; }); } catch (e) {}
  /* v164: 그림자 패스 최적화 — 잡몹(비-보스) 56마리 스킨 메시·부서지는 소품은 castShadow=false (보스만 유지) · 몹 receiveShadow=false */
  try { for (const p of (S.pool || [])) { const _cast = p.role === 'boss'; if (p.model && p.model.traverse) p.model.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = _cast; o.receiveShadow = false; } }); } } catch (e) {}
  try { if (S.breakGroup) S.breakGroup.traverse(o => { if (o.isMesh) o.castShadow = false; }); } catch (e) {}
  // 스폰 웨이브 마커 불필요
  return sc;
}
function svBuildEnemyPool(sc){
  const S = AR.sv; if (S.pool && S.pool.length) return;
  S.pool = [];
  const mkOne = (role) => {
    const RT0 = SV_ROLES[role]; if (!RT0) return null;
    /* v164: 그림자 패스·2D 스프라이트 절감 — 보스만 그림자 캐스터, 잡몹 글로우 Sprite 폐지(역할별 emissive 가 발광 담당) */
    const mc = W.monClone ? W.monClone(RT0.src, { h: RT0.h, shadow: role === 'boss', tint: RT0.tint, tintK: RT0.tintK,
      emissive: role === 'boss' ? 0xaa1a1a : (role === 'mage' ? 0x6a2aff : (role === 'bomber' ? 0xff3a14 : null)),
      emissiveI: role === 'boss' ? 0.9 : (role === 'mage' ? 0.75 : (role === 'bomber' ? 0.85 : null)), env: 0.6 }) : null;
    if (!mc) return null;
    const model = mc.model, mats = mc.mats, mixer = mc.mixer;
    const group = new THREE.Group(); group.add(model); group.visible = false; sc.add(group);
    let glowSp = null; /* v164: 2D Sprite 글로우 폐지 */
    const A2 = mc.acts;
    const p = { role, group, model, mixer, mats, glowSp,
      acts: { idle: A2.idle, run: A2.run || A2.walk || A2.idle, walk: A2.walk || A2.idle, atk: A2.atk, cast: A2.cast || A2.atk, hit: A2.hit, die: A2.die },
      active: false, dying: false, dieT: 0, flashT: 0, cur: null, enemyRef: null };
    S.pool.push(p); return p;
  };
  for (const role in SV_ROLES) { const n = SV_ROLES[role].pool; for (let i = 0; i < n; i++) mkOne(role); }
}
function svPlay(p, name, ts, force){
  const a = p && p.acts && p.acts[name]; if (!a) return;
  if (p.cur === a && !force) { if (ts) a.timeScale = ts; return; }
  const pv = p.cur; a.reset(); a.timeScale = ts || 1; a.setEffectiveWeight(1); a.play();
  if (pv && pv !== a) { try { a.crossFadeFrom(pv, 0.1, false); } catch (e) { try { pv.stop(); } catch (er) {} } }
  p.cur = a;
}
function svPoolTake(role){
  /* v164: 풀 탐색 무할당 — filter/find/sort/배열 생성 제거(몹 대량 스폰 프레임 GC 0) */
  const S = AR.sv; const pool = S.pool || [];
  let p = null;
  for (let i = 0; i < pool.length; i++) { const q = pool[i]; if (q.role === role && !q.active && !q.dying) { p = q; break; } }
  if (!p) { const alt = role === 'boss' ? 'warrior' : 'minion'; for (let i = 0; i < pool.length; i++) { const q = pool[i]; if (q.role === alt && !q.active && !q.dying) { p = q; break; } } }
  if (!p) {
    if (role === 'boss') { const alt = 'warrior'; for (let i = 0; i < pool.length; i++) { const q = pool[i]; if (q.role === alt && q.active && !q.dying && q.enemyRef && !q.enemyRef.boss) { p = q; break; } } }
    if (!p) {
      const P = S.player; let far = -1;
      for (let i = 0; i < pool.length; i++) { const q = pool[i]; if (q.role !== role || !q.active || q.dying || !q.enemyRef || q.enemyRef.boss) continue; const dx = q.enemyRef.x - P.x, dz = q.enemyRef.z - P.z; const d2 = dx * dx + dz * dz; if (d2 > far) { far = d2; p = q; } }
      if (!p) return null;
      if (p.enemyRef) p.enemyRef.alive = false;
    }
  }
  if (!p) return null;
  if (p._goldSnap) svRestorePoolTint(p); /* v108: 황금 몹으로 물들였던 풀 재사용 전 원래 틴트 복원 */
  p.dying = false; p.dieT = 0; p.flashT = 0; p.active = true; p.group.visible = true; p.group.scale.setScalar(1);
  try { p.mixer.stopAllAction(); } catch (e) {}
  return p;
}
function svPickRole(){
  /* v164: 배열·reduce·Math.random 2회 → 고정 가중치 추첨 1회 (할당 0) */
  const S = AR.sv; const t = S.t; const st = S.stage;
  const wMinion = 62 - Math.min(34, t * 0.4);
  const wWarrior = (t > 10 || st > 2) ? 16 + Math.min(24, t * 0.38) : 0;
  const wRogue = (t > 20 || st > 4) ? 12 + Math.min(16, t * 0.24) : 0;
  const wMage = (t > 32 || st > 6) ? 8 + Math.min(10, t * 0.14) : 0;
  const wBomber = (t > 12 || st > 3) ? 11 + Math.min(12, t * 0.14) : 0;
  const tot = wMinion + wWarrior + wRogue + wMage + wBomber; let r = Math.random() * tot;
  if ((r -= wMinion) <= 0) return 'minion';
  if ((r -= wWarrior) <= 0) return 'warrior';
  if ((r -= wRogue) <= 0) return 'rogue';
  if ((r -= wMage) <= 0) return 'mage';
  if ((r -= wBomber) <= 0) return 'bomber';
  return 'minion';
}
function svAliveEnemies(){ const S = AR.sv; const out = []; for (const e of S.enemies) if (e.alive) out.push(e); return out; }
/* v44 최적화: 프레임마다 배열 생성/정렬(Math.hypot 비교자)을 제거한 무할당 최근접 적 탐색 */
function svNearestEnemy(x, z, maxD){ const S = AR.sv; let best = null, bd = maxD ? maxD * maxD : 1e18; for (const e of S.enemies) { if (!e.alive) continue; const dx = e.x - x, dz = e.z - z, d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; best = e; } } return best; }
const _svCand = [];
function svNearestN(x, z, maxD, n){ const S = AR.sv; _svCand.length = 0; const md2 = maxD * maxD; for (const e of S.enemies) { if (!e.alive) continue; const dx = e.x - x, dz = e.z - z, d2 = dx * dx + dz * dz; if (d2 <= md2) { e._d2 = d2; _svCand.push(e); } } _svCand.sort((a, b) => a._d2 - b._d2); if (_svCand.length > n) _svCand.length = n; return _svCand; }
/* v160(#68193): 정예 즉사 방지 밸런스 — 피격 무적 최소 0.5초(i-frame) · 초반 3분 정예 동시 스폰 상한 1마리 · 접촉 피해 완화 */
const SV_HURT_IFRAME = 0.5;        /* 피격 후 무적(초) — 후반 0.45 → 0.5 */
const SV_EARLY_ELITE_SEC = 180;    /* 초반 3분 */
const SV_EARLY_ELITE_CAP = 1;      /* 초반 3분 정예 동시 생존 상한 */
const SV_ELITE_TOUCH_CD = 1.0;     /* 정예 접촉 공격 간격(초) — 일반 0.7 */
const SV_CONTACT_EARLY_MUL = 0.85; /* 초반 3분(<180s) 접촉 피해 -15% */
function svEliteAlive(S){ let n = 0; if (!S || !S.enemies) return 0; for (const e of S.enemies) if (e && e.alive && e.elite && !e.boss) n++; return n; }
/* 정예 스폰 허용? — 초반 3분은 정예가 이미 1마리 살아있으면 일반 몹으로 내려 스폰한다 */
function svEliteAllowed(S){ if (!S) return true; if ((S.t || 0) > SV_EARLY_ELITE_SEC) return true; return svEliteAlive(S) < SV_EARLY_ELITE_CAP; }
function svContactDmg(S, e){ const base = (e && e.dmg) || (e && e.boss ? 18 : 8) || 8; if (e && e.boss) return base; const k = e && e.elite ? 0.9 : 0.85; const early3 = ((S && S.t) || 0) < SV_EARLY_ELITE_SEC ? SV_CONTACT_EARLY_MUL : 1; return Math.max(1, Math.round(base * k * early3)); }
function svSpawnEnemy(x, z, opt){
  const S = AR.sv; opt = opt || {};
  const role = opt.boss ? 'boss' : (opt.role || svPickRole());
  const RT = SV_ROLES[role] || SV_ROLES.minion;
  const e = S.enemies.find(q => !q.alive) || (S.enemies.length < sv183MobileCap(S) ? (S.enemies.push({ alive: false }) && S.enemies[S.enemies.length - 1]) : null);
  if (!e) return null;
  const pool = svPoolTake(role); if (!pool) return null;
  e.alive = true; e.x = x; e.z = z; e.elite = !!opt.elite && role !== 'boss'; e.boss = role === 'boss'; e.role = role; e.kind = role; e.pool = pool; pool.enemyRef = e;
  e.golden = false; e.bonusMob = false; e.bonusKind = null; e._bonusGiven = false; e.sparkT = 0; e.climaxN = 0; /* v108: 슬롯 재사용 시 보너스/웨이브 플래그 초기화 */
  /* v53 밸런스: Lv.1 스타터(11피해) 기준 잡몹 2타·전사 3타 — minion 15~20 HP */
  e.maxHp = Math.round((opt.hp != null ? opt.hp : (RT.hp * 10 + 8 + S.stage * 1.2 + S.t * 0.28)) * S.cfg.hpMul * (e.elite ? 2.2 : 1));
  e.hp = e.maxHp; e.spd = (opt.spd != null ? opt.spd : rnd(RT.spd[0], RT.spd[1]) + S.stage * 0.014) * S.cfg.spdMul * (e.elite ? 1.08 : 1);
  e.dmg = RT.dmg; e.ph = rnd(0, 6); e.orb = rnd(0, 6); e.touchCd = 0; e.kx = 0; e.kz = 0; e.hitT = 0; e.atkT = 0; e.shotCd = rnd(1.2, 2.6);
  svCollide(e, e.boss ? 2.3 : 0.42); /* v10.10(?v=41): 스폰 지점이 돌·기둥과 겹치면 바깥으로 밀어냄(갇힘 방지) */ e.x = clamp(e.x, -199, 199); e.z = clamp(e.z, -198, 198);
  svPlay(pool, 'run', 0.9 + Math.min(0.6, e.spd * 0.12), true); pool.group.position.set(e.x, 0, e.z);
  /* v80(§16): 보스·정예 등장 붉은 경고 링 — 2겹 붉은 파동 + 불티 (스폰 즉시, 원거리에서도 보이게 r1 6.4/2.8) */
  if ((e.boss || e.elite) && S.fx) {
    svShock144(S, e.x, e.z, { color: 0xff3b30, r0: 0.6, r1: e.boss ? 6.4 : 2.8, life: e.boss ? 0.72 : 0.5, opacity: 0.95 });
    svShock144(S, e.x, e.z, { color: 0xff7a5a, r0: 0.3, r1: e.boss ? 4.2 : 1.9, life: e.boss ? 0.52 : 0.36, opacity: 0.8 });
    S.fx.burst(e.x, 0.6, e.z, { color: 0xff5a4a, count: e.boss ? 18 : 8, speed: 3.4, up: 2.6, size: 0.3, life: 0.5, tex: 'flame_02' });
  }
  return e;
}
/* v10.5: 버프 음식 드랍 (황금 붕어빵=공격 +30%/18초 · 매운 구이=공격속도 +32%/14초 · 달빛 수프=치유 35%+재생) */
function svDropFood(x, z, guaranteed){
  const S = AR.sv; if (!S) return;
  S.foods = S.foods || []; if (S.foods.length >= 4) S.foods.shift();
  const kinds = ['golden', 'spicy', 'soup']; const kind = kinds[(Math.random() * 3) | 0];
  const a = Math.random() * TAU, r = guaranteed ? 0.6 : 0.3;
  S.foods.push({ kind, x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, t: 0 });
  arcadeFloat((kind === 'golden' ? '황금 붕어빵' : kind === 'spicy' ? '매운 구이' : '달빛 수프') + ' 드랍!', kind === 'golden' ? '#ffe033' : kind === 'spicy' ? '#ff8a4c' : '#8fd3ff', false);
}
/* v80(§16): 레벨업 황금 버스트 — 2겹 골드 링 + 별 폭발 + charge_aura (적·연출이 몰려도 1회만) */
function svLevelBurst(S){
  try {
    if (!S || !S.fx) return; const P = S.player;
    svShock144(S, P.x, P.z, { color: 0xffd45e, r0: 0.5, r1: 4.8, life: 0.7, opacity: 1 });
    svShock144(S, P.x, P.z, { color: 0xfff3a8, r0: 0.3, r1: 2.9, life: 0.5, opacity: 0.9 });
    S.fx.burst(P.x, 1.0, P.z, { color: 0xffe066, count: 26, speed: 4.4, up: 4.0, size: 0.36, life: 0.85, tex: 'star_01' });
    S.fx.burst(P.x, 0.8, P.z, { color: 0xfff7d0, count: 14, speed: 2.8, up: 5.0, size: 0.3, life: 0.75, tex: 'star_08' });
    /* v98(#55494): 레벨업(젬 획득 연쇄) 순간의 화면 쉐이크 제거 — 젬을 먹을 때마다 카메라가 흔들려 끊겨 보이던 원인 */
    if (D.Sakuga && S.scene) W.svSak(S.scene, 'charge_aura', { x: P.x, y: 1.2, z: P.z, pal: 'impact_amber', size: 4.8, dur: 0.75, loop: false, fade: true, add: true });
  } catch (e) {}
}
function svDamageEnemy(e, dmg, col){
  const S = AR.sv; if (!e || !e.alive) return;
  const crit = Math.random() < (0.12 + ((S.classMod && S.classMod.crit) || 0) + (S.passives && S.passives.hawk || 0) * 0.07 + (S.passives && S.passives.clover || 0) * 0.06); if (crit) { dmg = Math.round(dmg * 1.8); S.crits = (S.crits || 0) + 1; }
  e.hp -= dmg; S.dmgDealt = (S.dmgDealt || 0) + dmg;
  /* v148: 피격 최신 순번 — HP 바 상위 N마리 선정·기본 타격 스파크 저사양 게이팅용 */
  S._hitSeq = (S._hitSeq || 0) + 1; e._hitSeq = S._hitSeq;
  // v9.3 타격감: 흰색 히트 플래시 + 넉백 + 숫자 플로팅
  if (e.pool) { e.pool.flashT = 0.14; for (const mm of e.pool.mats) { if (mm.emissive) { mm.emissive.setHex(0xffffff); mm.emissiveIntensity = 1.9; } } }
  { const P = S.player; const dx = e.x - P.x, dz = e.z - P.z; const dd = Math.hypot(dx, dz) || 1; const kb = e.boss ? 0.10 : e.elite ? 0.17 : SV_V177_KB; e.kx = (e.kx || 0) + dx / dd * kb * 14; e.kz = (e.kz || 0) + dz / dd * kb * 14; } /* v177: 잡몹 넉백 0.30 → 0.36 */
  if (e.pool && e.alive) { e.atkT = Math.max(e.atkT || 0, 0.12); }
  /* v44 최적화: 데미지 숫자 DOM 생성 스로틀 — 치명타만 즉시, 일반 숫자는 90ms 간격(초당 ~11개)으로 제한
     v164: 치명타 즉시 생성도 프레임당 3개 예산(_dmgDomN) — 대량 AoE 치명타로 DOM 노드가 한 프레임에 수십 개 생기던 스파이크 차단 */
  const _nowP = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
  /* v183: 모바일은 치명타 숫자 프레임당 1개 · 일반 숫자 140ms 간격(전 3개/90ms) — DOM·스타일 쓰기 절감 */
  const _mob183 = rush182Mobile();
  const _domOk = (S._dmgDomN || 0) < (_mob183 ? 1 : 3);
  if ((crit && _domOk) || _nowP - (S._dmgNumT || 0) >= (_mob183 ? 140 : 90)) {
    S._dmgNumT = _nowP; S._dmgDomN = (S._dmgDomN || 0) + 1;
    try { if (D.UI && D.UI.floatTextWorld && S.cam) D.UI.floatTextWorld(String(Math.round(dmg)), e.x + rnd(-0.2, 0.2), (e.boss ? 6.4 : 1.35) + (e.elite ? 0.2 : 0), e.z, crit ? '#FFE066' : '#FFFFFF', S.cam, { dur: crit ? 0.9 : 0.55, big: crit, crit: crit }); } catch (er) {} /* v183 (#44722): 별표 제거 — crit 플래그로 골드 위계 */
  }
  /* v164: 히트 스파크 — 몹이 많을 때는 확률을 낮추고(0.5→0.22) 3D 파편은 svMakeFx3D 프레임 예산으로 제한 */
  if (S.fx && Math.random() < ((S._aliveCount || 0) > 36 ? 0.22 : 0.5)) S.fx.burst(e.x, 0.7, e.z, { color: col || 0xffffff, count: crit ? 5 : 2, speed: crit ? 2.4 : 1.5, up: 1.4, size: crit ? 0.26 : 0.2, life: 0.3 });
  /* v51(기준표 §2): Sakuga HD 애니 셀 히트 스파크 — 약/강/크리티컬 1:1 매핑 (65ms 스로틀) */
  if (D.Sakuga && S.scene) {
    const _pal = D.Sakuga.palForHex ? D.Sakuga.palForHex(col || 0xffe066) : 'impact_amber';
    const _hy = e.boss ? 3.2 : 1.0;
    if (crit) { W.svSak(S.scene, 'critical_hit', { x: e.x, y: _hy, z: e.z, pal: _pal, size: e.boss ? 5.8 : 3.7, add: true }); S._sakHitT = _nowP; }
    else if (_nowP - (S._sakHitT || 0) >= (_mob183 ? 130 : 65)) { S._sakHitT = _nowP; W.svSak(S.scene, (e.boss || e.elite) ? 'hit_spark_heavy' : 'hit_spark_light', { x: e.x + rnd(-0.25, 0.25), y: _hy, z: e.z + rnd(-0.25, 0.25), pal: _pal, size: e.boss ? 5.0 : e.elite ? 3.0 : 1.7, add: true }); }
  }
  if (e.hp <= 0) {
    e.alive = false; S.kills++;
    /* v88: FEVER 게이지 — 처치 + 연속 처치 콤보 보너스 (활성 중엔 정지) */
    { S.feverCombo = (S.feverCombo || 0) + 1; S.feverComboT = 2.6;
      if (!(S.feverT > 0)) { S.fever = Math.min(SV_FEVER_NEED, (S.fever || 0) + (e.boss ? 36 : e.elite ? 15 : 5 + Math.min(4, Math.floor(S.feverCombo / 4)))); if (S.fever >= SV_FEVER_NEED) svStartFever(S); } }
    if (e.pool && !e.boss) { const pl = e.pool; pl.dying = true; pl.dieT = SV_V177_DIE_T; pl.flashT = 0; if (!e.golden) for (const mm of pl.mats) if (mm.emissive) { mm.emissive.setHex(mm.userData.baseEmissive || 0); mm.emissiveIntensity = mm.userData.baseEmissiveI != null ? mm.userData.baseEmissiveI : 1; } svPlay(pl, 'die', SV_V177_DIE_TS, true); } /* v177: 시체 0.55→0.40s · 사망 애니 1.7→2.2 */
    else if (e.pool) { const pl = e.pool; pl.dying = true; pl.dieT = 0.8; svPlay(pl, 'die', 1.1, true); }
    // 뼈다귀 파편 퍼프
    if (S.fx) S.fx.burst(e.x, 0.8, e.z, { color: 0xf2ead8, count: e.boss ? 22 : 6, speed: e.boss ? 3.4 : 2.2, up: 2.0, size: e.boss ? 0.34 : 0.24, life: 0.45, tex: 'smoke_03' });
    /* v162(#68706): 평면 잔해 스프라이트 위에 각진 3D 파편(LowPolyVFX) — 프레임당 2회 상한, 보스·정예는 항상 */
    try { if (e.boss || e.elite || ((S._lpKillN || 0) < 2)) { arcadeLpBurst(S.scene, e.x, 0.85, e.z, col || 0xffe9a8, e.boss ? 10 : e.elite ? 6 : 3); S._lpKillN = (S._lpKillN || 0) + 1; } } catch (er) {}
    /* v51(기준표 §2): Sakuga KO 피니시(보스·정예) / 임팩트 스플래시(잡몹) */
    if (D.Sakuga && S.scene) { if (e.boss || e.elite) W.svSak(S.scene, 'ko_finisher', { x: e.x, y: e.boss ? 4.2 : 1.6, z: e.z, pal: e.boss ? 'crimson_fury' : 'impact_amber', size: e.boss ? 13.5 : 4.8, add: true }); else W.svSak(S.scene, 'impact_splash', { x: e.x, y: 0.95, z: e.z, pal: D.Sakuga.palForHex ? D.Sakuga.palForHex(col || 0xffe066) : 'impact_amber', size: 2.8, add: true }); }
    /* v9.9 (#41889): 또렷한 처치 팝 SFX + 상승 피치 차임 + 마이크로 버스트 링 + 짧은 진동
       v164: 킬마다 4종 SFX + navigator.vibrate(12) 가 몹 무리에서 초당 수십 회 호출되던 병목 → 콤보 카운트는 매 킬, SFX·진동은 70/140ms 스로틀 */
    S.killCombo = (S.killCombo || 0) + 1;
    try { if (!S._killSfxT || _nowP - S._killSfxT >= 70) { S._killSfxT = _nowP; const Sf = Sfx(); const _kc = S.killCombo; if (Sf.clash) Sf.clash(); else if (Sf.boom) Sf.boom(); if (Sf.gemChime) Sf.gemChime(2 + (_kc % 5)); if (Sf.moleBonk && !e.boss) Sf.moleBonk(false, _kc); } } catch (er) {}
    try { if (navigator.vibrate && D.game.settings.vibration !== false && (!S._vibAt || _nowP - S._vibAt >= 140)) { S._vibAt = _nowP; navigator.vibrate(12); } } catch (er) {}
    if (S.fx) { svShock144(S, e.x, e.z, { color: col || 0xffe9a8, r0: 0.2, r1: e.boss ? 3.4 : 1.15, life: 0.26, opacity: 0.85 }); S.fx.burst(e.x, 0.85, e.z, { color: 0xfff2c4, count: e.boss ? 18 : 6, speed: e.boss ? 3.2 : 2.6, up: 1.8, size: 0.24, life: 0.32, tex: 'star_08' }); }
    { let gd = e.boss ? 8 + Math.floor(S.stage * 0.8) : e.elite ? 2 + Math.floor(S.stage / 8) : 0; /* v81(#54235): 보스·정예 처치 골드 소폭 축소 */ if (gd > 0 && (S.passives.clover || 0) > 0 && Math.random() < (S.passives.clover || 0) * 0.18) gd = Math.round(gd * 1.5); if (gd > 0) { S.gold = (S.gold || 0) + gd; D.game.arcade.survivalGold = (D.game.arcade.survivalGold || 0) + gd; if (e.boss) D.save(); /* v80: 처치 코인 분수 — 골드 별 파티클이 위로 솟았다가 낙하 */ if (S.fx) S.fx.burst(e.x, 0.9, e.z, { color: 0xffd84a, count: e.boss ? 18 : 7, speed: 2.2, up: 4.2, size: 0.26, life: 0.65, tex: 'star_01', grav: 9 }); } }
    // v10.1: 처치 순간 FX.boom() 별 폭발 (과부하 방지 스로틀 85ms)
    /* v44 최적화: 처치 FX.boomAt(전역 파티클 alloc)은 140ms 스로틀 + 적이 많을 땐 보스·정예만 */
    try { const nowT = performance.now(); const _boomGap = 140; if (S.cam && (!S._lastBoomT || nowT - S._lastBoomT > _boomGap) && (e.boss || e.elite || (S._aliveCount || 0) <= 36)) { S._lastBoomT = nowT; const fxb = D.FX || window.FX; if (fxb && fxb.boomAt) fxb.boomAt({ x: e.x, y: e.boss ? 2.0 : 0.8, z: e.z }, S.cam, { intensity: e.boss ? 1.9 : e.elite ? 1.15 : 0.9, color: '#FFE9A8', kind: 'star', sound: false, haptic: false, shake: false, spread: 0.78 }); } } catch (er) {}
    // 타격감: 죽음 폭발 버스트 + 주변 연쇄 넉백/팝 + 마이크로 화면 흔들림
    try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse(e.boss ? 'boss' : (crit ? 'crit' : 'kill'), { src: 'sv.kill', shake: e.boss ? 5.5 : (e.elite ? 3.2 : 0.0), hitstop: e.boss ? 26 : 0 }); } catch (e) {}
    S.shake = Math.max(S.shake || 0, e.boss ? 0.75 : e.elite ? 0.28 : 0.1);
    if (S.fx) { S.fx.burst(e.x, 0.7, e.z, { color: col || 0xffe9a8, count: e.boss ? 26 : 7, speed: e.boss ? 3.6 : 2.4, up: 2.2, size: e.boss ? 0.36 : 0.26, life: 0.45 }); if (e.boss || e.elite) svShock144(S, e.x, e.z, { color: col || 0xffe9a8, r0: 0.3, r1: e.boss ? 4.2 : 2.0, life: 0.38, opacity: 0.8 }); }
    for (const o of S.enemies) { if (o.alive && o !== e) { const dx = o.x - e.x, dz = o.z - e.z, dd = Math.hypot(dx, dz); if (dd < 1.9 && dd > 0.01) { const psh = (1 - dd / 1.9) * 0.9; o.x += dx / dd * psh; o.z += dz / dd * psh; } } }
    if (e.boss) { const _kingDown = !!(e.bossFinal || S.bossFinal); S.bossKills++; S.boss = null; S.bossFinal = false; S.bossGroup.visible = false; if (D.Sakuga && S.bossAuraSp) { try { D.Sakuga.remove(S.bossAuraSp); } catch (er) {} S.bossAuraSp = null; } spawnChestAt(e.x, e.z, true); arcadeFloat(_kingDown ? '왕 격파! 클리어!' : '보스 격파! 보물 상자!', _kingDown ? '#ffe066' : '#ffe033', true); const sweep = svVacuumGems(S, { all: true }); if (sweep >= 5) svMagnetCleanup(S, sweep); svDropFood(e.x, e.z, true); /* v151(#66618): 왕(최종 보스) 격파 = 클리어 — 시간 경과만으로는 클리어되지 않는다 */ if (_kingDown) { finishSurvival(true); return; } }
    else if (e.elite && Math.random() < 0.3 + (S.passives.clover || 0) * 0.18) svDropFood(e.x, e.z, false);
    /* v108(#56344): 돌발 보물 상자/황금 몹 처치 → 코인 분수 + 자석/폭탄/회복 1개 + '보너스!' POP */
    if (e.golden) svGrantBonus(S, e);
    // v9.4: 폭탄 해골 자폭 — 주변 적에게 연쇄 폭발 피해
    if (e.role === 'bomber') {
      const bd = Math.round(e.maxHp * 1.8 + 14);
      arcadeFloat('쾅!', '#ff9a3c', true);
      if (S.fx) { svShock144(S, e.x, e.z, { color: 0xff7a2e, r0: 0.3, r1: 3.0, life: 0.36, opacity: 0.9 }); svShock144(S, e.x, e.z, { color: 0xffd25e, r0: 0.2, r1: 2.0, life: 0.28, opacity: 0.8 }); S.fx.burst(e.x, 0.8, e.z, { color: 0xff8a3c, count: 18, speed: 3.4, up: 2.2, size: 0.32, life: 0.5, tex: 'flame_02' }); }
      S.shake = Math.max(S.shake || 0, 0.34);
      try { Sfx().boom && Sfx().boom(); } catch (er) {}
      for (const o of S.enemies) { if (o !== e && o.alive && Math.hypot(o.x - e.x, o.z - e.z) < 3.0) svDamageEnemy(o, bd, 0xff8a4c); }
      if (Math.hypot(S.player.x - e.x, S.player.z - e.z) < 2.3) svDamagePlayer(8);
    }
    // 젬 드랍 (v53 밸런스: 잡몹 1개 = 1 XP · 동전 30% 확률 — 0:45 골드 30~70 목표)
    const n = (e.boss ? 12 : e.elite ? 3 : e.role === 'bomber' ? 2 : 1) * (S.feverT > 0 ? 2 : 1); /* v88: FEVER 처치 젬 2배 */
    for (let i = 0; i < n; i++) { const g = svAllocGem(S); if (g) { g.alive = true; const a2 = Math.random() * TAU, rr2 = rnd(0.15, e.boss ? 1.5 : 0.7); g.x = e.x + Math.cos(a2) * rr2; g.z = e.z + Math.sin(a2) * rr2; g.v = e.boss ? 5 : e.elite ? 3 : 1; g.pulled = false; g.pullSt = 0; g.pvx = 0; g.pvz = 0; g.pspd = 0; g.coin = Math.random() < ((e.boss ? 1 : e.elite ? 0.40 : 0.18) * (1 + (S.passives.clover || 0) * 0.18)); /* v81(#54235): 영구 골드 획득 정돈 — 동전 젬 드랍 38%→18% · 정예 70%→40% · 클로버 반영 */ g.ci = g.coin ? -1 : (g.v >= 5 ? 2 : g.v >= 3 ? 1 : 0); } }
  }
}
/* v51(기준표 §3·§7-B): 현재 빌드의 예상 초당 피해 — 보스 HP = 기본HP × 레벨 스케일의 근거 (무기·패시브·클래스·펫 사이드킥 반영) */
function svEstimateDps(S){
  try {
    const P = S.player;
    const dmgMul = (1 + (S.passives.might || 0) * 0.16) * (S.buffT > 0 ? (S.buffMul || 1.25) : 1) * ((S.classMod && S.classMod.dmg) || 1);
    const cdMul = (1 - Math.min(0.45, (S.passives.swift || 0) * 0.09)) * (S.classMod && S.classMod.cd ? S.classMod.cd : 1);
    const areaMul = 1 + (S.passives.blast || 0) * 0.12;
    let dps = 0;
    for (const w of S.weapons) {
      const def = SV_WEAPONS[w.id]; if (!def) continue;
      const lv = Math.max(1, Math.min(3, w.lvl | 0)); const ev = !!w.evolved;
      const dmg = def.dmg[lv - 1] * dmgMul * (ev ? 1.65 : 1);
      const cd = Math.max(0.08, def.cd[lv - 1] * cdMul);
      if (w.id === 'slash') dps += dmg / (cd * (ev ? 0.85 : 1)) * (ev ? 3.2 : 2.3);
      else if (w.id === 'holy') { const act = Math.max(0.1, def.active[lv - 1]), rest = ev ? 0 : def.rest[lv - 1]; dps += dmg / (cd * (ev ? 0.8 : 1)) * 2.6 * (act / (act + rest)); }
      else if (w.id === 'boom') dps += dmg / cd * (1 + (lv - 1) + (ev ? 2 : 0)) * 1.35;
      else if (w.id === 'bolt') dps += dmg / cd * (lv + (ev ? 4 : 0)) * (ev ? 1.55 : 1.15);
      else if (w.id === 'aura') dps += dmg / cd * (ev ? 4.0 : 3.0);
      else if (w.id === 'whip') dps += dmg / cd * (lv >= 2 ? 2 : 1) * 2.0 * (ev ? 1.1 : 1);
      else if (w.id === 'lightning') dps += dmg / cd * (1 + (2 + lv) * 0.8);
      else if (w.id === 'ice') dps += dmg / cd * lv * 1.55 * (1 + (areaMul - 1) * 0.5);
      else if (w.id === 'boomerang') dps += dmg / cd * (2 + (lv - 1)) * 1.4;
      else if (w.id === 'daggerfan') dps += dmg / cd * ((ev ? 8 + lv : 1 + lv)) * (ev ? 1.45 : 1.1);
      else if (w.id === 'arrow') dps += dmg / cd * ((lv <= 1 ? 1 : lv) + (ev ? 4 : 0)) * (ev ? 1.9 : 1.5);
      else dps += dmg / cd * lv;
    }
    const sdmg = 2.5 + P.lvl * 2.2 + S.stage * 0.8; const scd = Math.max(0.55, 1.35 - P.lvl * 0.05);
    dps += sdmg / scd * 0.75;
    const crit = 0.12 + ((S.classMod && S.classMod.crit) || 0) + (S.passives.hawk || 0) * 0.07 + (S.passives.clover || 0) * 0.06;
    dps *= 1 + Math.min(0.6, crit) * 0.8;
    return Math.max(10, Math.round(dps));
  } catch (e) { return 40; }
}
/* v151(#66618·#66628): 보스 스폰 공통 — 일정 주기 '중간 보스 · 오크 대장' 과 시간 제한 도달 '최종 보스 · 수호자 왕' 모두 이 함수로
   · quick: 첫 보스(bossN=1) 뒤 추가 일정 보스 없음(bossT=9999) — 왕은 survT 2:30(limit-30) 에 svSummonKing 이 소환
   · regular/infinite: 120초 주기 중간 보스 · regular 는 10:00(limit) 에 왕 소환. enemyCap·몹 수는 그대로(무감소) */
function svSpawnBoss(S, opt){
  opt = opt || {};
  const P = S.player;
  S.preBossWarned = false;
  S.bossN++;
  const isFinal = opt.final != null ? !!opt.final : (S.mode === 'quick' && S.bossN >= 2);
  S.bossFinal = isFinal;
  S.bossT = (isFinal || S.mode === 'quick') ? 9999 : 120;
  const a = Math.random() * TAU; const _br = 11.5; const bx = P.x + Math.cos(a) * _br, bz = P.z + Math.sin(a) * _br;
  /* v51(기준표 §3·§7-B): 보스 HP = 기본HP × 플레이어 레벨 — 예상 DPS × 24초(최종 30초)로 20~35초 교전 보장 */
  const _dps = svEstimateDps(S); const _secs = isFinal ? 28 : 22;
  const _base = Math.max(12, Math.round((_dps * _secs / Math.max(1, P.lvl)) * 100) / 100);
  const _target = Math.round(_base * P.lvl * (1 + 0.05 * Math.max(0, S.bossN - 1)));
  S.bossDps = _dps; S.bossSecs = _secs; S.bossBase = _base; S.bossLvl = P.lvl;
  const bhp = Math.max(40, Math.round(_target / Math.max(0.2, S.cfg.hpMul)));
  const b = svSpawnEnemy(clamp(bx, -198, 198), clamp(bz, -198, 198), { hp: bhp, spd: isFinal ? 1.45 : 1.25, boss: true }); // v10.8: 13m 구형 아레나 클램프 → 400m 월드 경계 (먼 곳에서도 플레이어 옆에 등장)
  if (b) { b.bossFinal = isFinal; S.boss = b; S.bossName = isFinal ? '최종 보스 · 수호자 왕' : '중간 보스 · 오크 대장'; if (S.bossGroup) S.bossGroup.visible = false;
    if (D.Sakuga && S.scene) { W.svSak(S.scene, 'ground_slam', { x: b.x, y: 1.6, z: b.z, pal: 'crimson_fury', size: 14 }); S.bossAuraSp = W.svSak(S.scene, 'charge_aura', { x: b.x, y: 3.5, z: b.z, pal: 'crimson_fury', size: 8.2, loop: true, dur: 600, fade: false, follow: b }); { const _sb = svSakBoost(); W.svSak(S.scene, 'critical_hit', { x: b.x, y: 3.4, z: b.z, pal: 'crimson_fury', size: 6.0 * _sb.size }); }   /* v168: D.Sakuga.hit → 3D 파편(svSak3D) */ }
    arcadeFloat(isFinal ? '최종 보스 등장!' : (S.bossN > 1 ? '보스 ' + S.bossN + ' 등장!' : '중간 보스 등장!'), isFinal ? '#ff5a3a' : '#ff8a7a', true); try { Sfx().roar && Sfx().roar(); } catch (e) {} }
  return b;
}
/* v151(#66618·#66628): 제한 시간 도달 → 왕(최종 보스 · 수호자 왕) 출현. 이후 BOSS! (시간 무제한) 모드 — 왕을 직접 처치해야 클리어 */
function svSummonKing(S){
  if (!S || S.over || S.timeUp) return null;
  S.timeUp = true; S.bossT = 9999;
  return svSpawnBoss(S, { final: true });
}
function updateSurvivalAura(){
  const S = AR.sv; const w = S.weapons.find(q => q.id === 'aura');
  const _hideAura = () => { if (S.auraMesh) S.auraMesh.visible = false; if (S.auraRim) S.auraRim.visible = false; if (S.auraPulseRing) S.auraPulseRing.visible = false; if (S.auraSparks) for (const sp of S.auraSparks) sp.visible = false; if (S.auraRibbons) for (const rb of S.auraRibbons) rb.visible = false; };
  if (!w) { _hideAura(); return; }
  const D2 = SV_WEAPONS.aura; const r = D2.r[w.lvl - 1] * (w.evolved ? 1.6 : 1) * (1 + (S.passives.blast || 0) * 0.12) * ((S.classMod && S.classMod.aura) || 1);
  const ev = !!w.evolved;
  S.auraR = r; S.auraEvo = ev;
  if (S.auraMesh) {
    S.auraMesh.visible = true;
    S.auraDiscMat.map = ev ? (W.tex.auraEvo44 || W.tex.auraSvg44) : W.tex.auraSvg44; S.auraDiscMat.color.setHex(ev ? 0xffe9b8 : 0xeafff8); S.auraDiscMat.needsUpdate = true;
    if (S.auraRim) { S.auraRim.visible = true; S.auraRim.material.color.setHex(ev ? 0xffd45e : 0x7fd4ff); }
    if (S.auraPulseRing) { S.auraPulseRing.visible = true; S.auraPulseRing.material.color.setHex(ev ? 0xd9a6ff : 0xc9a4ff); }
    if (S.auraRibbons) for (let i = 0; i < S.auraRibbons.length; i++) { S.auraRibbons[i].visible = true; S.auraRibbons[i].material.color.setHex(ev ? (i === 1 ? 0xffe08a : 0xd9a6ff) : 0xffffff); }
    if (S.auraSparks) for (let i = 0; i < S.auraSparks.length; i++) S.auraSparks[i].visible = true;
  }
}
/* v44: 달빛 오로라 프레임 애니메이션 — 디스크·림·별빛 천천히 회전, 펄스 링은 1.9초 주기로 바깥으로 퍼지며 투명하게 사라짐 */
function svUpdateAuraVisual(){
  const S = AR.sv; if (!S || !S.auraMesh || !S.auraMesh.visible) return;
  const P = S.player; const r = S.auraR || 1.5; const t = S.t; const ev = S.auraEvo;
  const _low = svLowSpec(S); /* v148 저사양: 잔상 리본 3→1겹 · 별가루 18→9개 · 펄스 링 생략 */
  S.auraMesh.position.set(P.x, 0.07, P.z); S.auraMesh.scale.setScalar(r * 1.02);
  S.auraMesh.rotation.z = -t * (ev ? 0.34 : 0.24);
  S.auraDiscMat.opacity = (ev ? 1.0 : 0.96) + 0.04 * Math.sin(t * 2.2);
  if (S.auraRim) { S.auraRim.position.set(P.x, 0.082, P.z); S.auraRim.scale.setScalar(r); S.auraRim.material.opacity = 0.3 + 0.14 * Math.sin(t * 3.1); }
  if (S.auraRibbons) {
    /* 3겹 리본: 서로 반대 방향으로 회전 + 은은한 발광 펄스 */
    for (let i = 0; i < S.auraRibbons.length; i++) {
      const rb = S.auraRibbons[i]; if (_low && i > 0) { if (rb.visible) rb.visible = false; continue; }
      rb.visible = true; const dir = i % 2 ? -1 : 1; const sp = (0.5 + i * 0.34) * dir;
      rb.position.set(P.x, 0.10 + i * 0.012, P.z); rb.scale.setScalar(r * (1.0 + i * 0.06));
      rb.rotation.z = t * sp + i * 2.094; rb.material.opacity = (ev ? 0.44 : 0.34) + 0.12 * Math.sin(t * 2.6 + i * 1.9); /* v114(#57916): 은은한 반투명 */
    }
  }
  if (S.auraPulseRing) {
    if (_low) { if (S.auraPulseRing.visible) S.auraPulseRing.visible = false; }
    else {
      if (S.auraPulseRing.visible === false) S.auraPulseRing.visible = true;
      const per = 1.9; const u = (t % per) / per;
      const sc = r * (0.72 + u * 0.46); S.auraPulseRing.position.set(P.x, 0.085, P.z); S.auraPulseRing.scale.setScalar(sc);
      S.auraPulseRing.material.opacity = Math.sin(Math.min(1, u * 1.15) * Math.PI) * (ev ? 0.26 : 0.18); /* v114(#57916): 부드러운 링 펄스 */
    }
  }
  if (S.auraSparks) {
    for (let i = 0; i < S.auraSparks.length; i++) {
      const sp = S.auraSparks[i]; if (_low && (i % 2)) { if (sp.visible) sp.visible = false; continue; }
      sp.visible = true; const dir = i % 2 ? 1 : -1; const spd = (0.55 + (i % 4) * 0.16) * dir;
      const a = t * spd + i * (TAU / S.auraSparks.length); const fr = 0.58 + 0.36 * (0.5 + 0.5 * Math.sin(t * (1.1 + (i % 3) * 0.35) + i * 1.7));
      const rr = r * fr; sp.position.set(P.x + Math.cos(a) * rr, 0.30 + 0.26 * Math.sin(t * 2.4 + i * 1.3), P.z + Math.sin(a) * rr);
      const sz = (ev ? 0.24 : 0.17) * (0.65 + 0.45 * Math.sin(t * 5.2 + i * 2.1)); sp.scale.setScalar(Math.max(0.05, sz));
      sp.rotation.set(t * 1.15 + i * 1.3, t * 1.8 + i * 0.7, t * 0.6 + i);   /* 3D 팔면체가 굴러가며 반짝 — 평면 스프라이트 회전 0 */
      sp.material.opacity = 0.45 + 0.4 * Math.sin(t * 3.7 + i * 1.9); { const _ch = ev ? (i % 3 ? 0xffe08a : 0xc9a4ff) : (i % 3 ? 0xe8f8ff : 0xb8c8ff); if (sp._v183c !== _ch) { sp._v183c = _ch; sp.material.color.setHex(_ch); } }
    }
  }
}
function svPassiveMax(id){ return id === 'magnet' ? SV_MAGNET_LV_MAX : 3; }  /* v160(#68153): 자석 문장만 5단계(뱀서 Attractorb) · 나머지는 3 */
function svDraftCards(){
  const S = AR.sv; const opts = [];
  // 진화 가능 옵션 (무기 Lv.3 + 짝꿍 패시브 Lv.2)
  for (const w of S.weapons) {
    const def = SV_WEAPONS[w.id];
    if (def.evo && w.lvl >= 3 && !w.evolved && (S.passives[def.evo.passive] || 0) >= 2) opts.push({ kind: 'evo', wid: w.id, title: '진화! ' + def.evo.name, desc: def.evo.desc, icon: 'star', evolved: true });
  }
  for (const w of S.weapons) if (w.lvl < 3) { const def = SV_WEAPONS[w.id]; const pair = !!(def.evo && w.lvl === 2 && (S.passives[def.evo.passive] || 0) >= 2); opts.push({ kind: 'wup', wid: w.id, title: def.ko + ' Lv.' + (w.lvl + 1), desc: pair ? '다음 레벨에 「' + def.evo.name + '」 진화 가능!' : (def.evo ? '피해·범위 증가' : '피해·범위 증가'), icon: def.ic, pair }); }
  /* v10.5: 모든 무기 Lv.3 도달 시 진화(진화 아이콘 6종 보유한 6무기) 안내용 */
  if (S.weapons.length < S.weaponSlots) for (const id in SV_WEAPONS) if (!S.weapons.find(w => w.id === id)) opts.push({ kind: 'wnew', wid: id, title: SV_WEAPONS[id].ko + ' 습득', desc: '새 무기 +1', icon: SV_WEAPONS[id].ic });
  for (const id in SV_PASSIVES) { const lv = S.passives[id] || 0; if (lv < svPassiveMax(id)) { const pair = S.weapons.some(w => SV_WEAPONS[w.id].evo && w.lvl >= 3 && !w.evolved && SV_WEAPONS[w.id].evo.passive === id); opts.push({ kind: 'pup', pid: id, title: SV_PASSIVES[id].ko + ' Lv.' + (lv + 1), desc: SV_PASSIVES[id].desc + (pair ? ' · 진화 짝꿍!' : ''), icon: 'passive', pair }); } }
  const picked = [];
  while (picked.length < 3 && opts.length) { const i = (Math.random() * opts.length) | 0; picked.push(opts.splice(i, 1)[0]); }
  return picked;
}
function svApplyCard(c){
  const S = AR.sv; if (!c) return;
  if (c.kind === 'evo') { const w = S.weapons.find(q => q.id === c.wid); if (w) { w.evolved = true; w.cdT = 0; S.evos = (S.evos || 0) + 1; svEvoCelebrate(S, w.id); } updateSurvivalAura(); }
  else if (c.kind === 'wup') { const w = S.weapons.find(q => q.id === c.wid); if (w) w.lvl = Math.min(3, w.lvl + 1); updateSurvivalAura(); }
  else if (c.kind === 'wnew') { if (S.weapons.length < S.weaponSlots) S.weapons.push({ id: c.wid, lvl: 1, evolved: false, cdT: 0.2 }); updateSurvivalAura(); }
  else if (c.kind === 'pup') { S.passives[c.pid] = Math.min(svPassiveMax(c.pid), (S.passives[c.pid] || 0) + 1); if (c.pid === 'life') { S.player.maxHp += 15; S.player.hp = Math.min(S.player.maxHp, S.player.hp + 15); } if (c.pid === 'hawk' || c.pid === 'magnet') S.player.magnet = true; if (c.pid === 'magnet') { const n = svVacuumGems(S, { all: true }); if (n >= 5) svMagnetCleanup(S, n); } }
  if (c.kind === 'evo') { S.evoFxT = 1.0; }
  S.levelups++;
  try { Sfx().cardPick && Sfx().cardPick(); } catch (e) {}
}
W.arcadeDraftPick = function(i){
  const S = AR.sv; if (!S || S.over || !S.paused || !S.draft) return null;
  const c = S.draft.cards[i]; if (!c) return null;
  svApplyCard(c); S.draft = null; S.paused = null;
  /* v79: 다음 LEVEL UP! "더보기" 패널이 이전 스크롤 위치(하단)에서 열리지 않도록 맨 위로 초기화 */
  try {
    const dEl = document.getElementById('svDraft');
    if (dEl) { dEl.scrollTop = 0; dEl.classList.remove('has-more'); }
    const mEl = document.getElementById('svDraftMore'); if (mEl) mEl.classList.remove('on');
  } catch (e) {}
  return { ok: true, picked: c.kind, wid: c.wid || null, pid: c.pid || null };
};
function spawnChestAt(x, z, jackpot){
  const S = AR.sv; if (S.chest) return;
  { const cp = { x: x, z: z }; svCollide(cp, 0.8); x = clamp(cp.x, -196, 196); z = clamp(cp.z, -196, 196); } /* v10.10(?v=41): 돌 속에 상자가 끼지 않게 */
  S.chest = { x, z, t: 14, jackpot: !!jackpot || S.nextChestJackpot, spins: 0, tim: 0 };
  S.chestMesh.visible = true; S.chestMesh.position.set(x, 0, z);
  if (S.nextChestJackpot) S.nextChestJackpot = false;
  arcadeFloat('보물 상자 등장!', '#ffe033', true);
}
W.arcadeChestSpin = function(){
  const S = AR.sv; if (!S || !S.chest || S.over || S.paused !== 'chest') return null;
  const c = S.chest;
  const spins = c.jackpot ? 3 : (Math.random() < 0.12 ? 5 : 1);
  const rewards = []; const pool = ['coins', 'heal', 'buff', 'magnet', 'upgrade'];
  // v9.3: 진화 조건(무기 Lv.3 + 짝꿍 패시브 Lv.2)을 갖췄고 보스 잭팟 상자면 진화 확정!
  let evoWid = null; if (c.jackpot || Math.random() < 0.25) { const w = S.weapons.find(q => SV_WEAPONS[q.id].evo && q.lvl >= 3 && !q.evolved && (S.passives[SV_WEAPONS[q.id].evo.passive] || 0) >= 2); if (w) evoWid = w.id; }
  if (evoWid) { const w = S.weapons.find(q => q.id === evoWid); w.evolved = true; w.cdT = 0; S.evos = (S.evos || 0) + 1; updateSurvivalAura(); rewards.push({ kind: 'evo', label: 'EVOLVED! ' + SV_WEAPONS[evoWid].evo.name, wid: evoWid }); svEvoCelebrate(S, evoWid, { noBanner: true }); }
  for (let i = 0; i < spins; i++) {
    const k = pool[(Math.random() * pool.length) | 0]; let label = '';
    if (k === 'coins') { const n = 40 + S.stage * 8 + Math.floor(Math.random() * 30); D.game.coins += n; D.trackDaily('coinsEarned', n); D.game.arcade.survivalGold = (D.game.arcade.survivalGold || 0) + 6; S.gold = (S.gold || 0) + 6; label = '코인 +' + n + ' · 생존 골드 +6'; }
    else if (k === 'heal') { S.player.hp = Math.min(S.player.maxHp, S.player.hp + 45); label = '체력 +45'; }
    else if (k === 'buff') { S.buffT = 12; S.buffMul = 1.25; label = '공격력 +25% (12초)'; }
    else if (k === 'magnet') { const _mn = svVacuumGems(S, { all: true }); if (_mn >= 5) svMagnetCleanup(S, _mn); label = _mn ? ('전체 젬 흡입! ×' + _mn) : '전체 젬 흡입!'; }
    else if (k === 'upgrade') { const w = S.weapons.filter(q => q.lvl < 3)[0]; if (w) { w.lvl++; label = SV_WEAPONS[w.id].ko + ' Lv.' + w.lvl; } else { D.game.coins += 60; label = '코인 +60'; } }
    rewards.push({ kind: k, label });
  }
  S.chests++; S.chest = null; S.chestMesh.visible = false;
  /* v10.10(?v=41): 릴 결과 오버레이가 닫힐 때까지 paused='chest' 유지 — 닫기/자동닫기에서 S.paused=null 보장(영구 일시정지 소프트락 완치) */
  D.save();
  try { Sfx().casinoWin && Sfx().casinoWin(spins); } catch (e) {}
  S.lastChest = { spins, rewards, evolved: !!evoWid };
  return { ok: true, spins, rewards, jackpot: spins >= 3, evolved: !!evoWid };
};
/* v10.10(?v=41): 보물상자 결과 오버레이 닫기 → S.paused 해제 보장 (소프트락 완치) */
W.arcadeChestClose = function(){
  const S = AR.sv; if (!S) return false; if (S.paused !== 'chest') return false; S.paused = null; return true;
};
W.arcadeSurvivalContinue = function(choice){
  const S = AR.sv; if (!S || S.over || S.paused !== 'offer') return null;
  if (choice === 'settle') { finishSurvival(true); return { ok: true, settled: true, result: S.result }; }
  if (choice === 'regular') { S.mode = 'regular'; AR.mode = S.mode; S.limit = 600; S.paused = null; S.offer = null; S.pendingOffer = false; arcadeFloat('10분 정규 끝판 이어가기!', '#ffe033', true); return { ok: true, mode: 'regular', limit: 600 }; }
  if (choice === 'infinite') { S.mode = 'infinite'; AR.mode = S.mode; S.limit = 99999; S.paused = null; S.offer = null; S.pendingOffer = false; arcadeFloat('무한 모드 돌입!', '#8fd3ff', true); return { ok: true, mode: 'infinite', limit: 99999 }; }
  return null;
};
function finishSurvival(win){
  const S = AR.sv; if (S.over) return; S.over = true; S.won = !!win; S.paused = null; S.offer = null; svDisposeSlashes(S); try { if (S._basePr) W.renderer.setPixelRatio(S._basePr); } catch (e) {} D.save();
  const stars = win ? (S.mode === 'quick' ? (1 + (S.bossKills > 0 ? 1 : 0) + (S.player.lvl >= 5 ? 1 : 0)) : 3) : (S.player.lvl >= 4 ? 1 : 0);
  const coins = win ? Math.round(32 + S.stage * 8 + S.kills * 0.35) : Math.round(10 + S.stage * 2 + S.kills * 0.25);
  const _prevBest = (D.game && D.game.arcade && D.game.arcade.games && D.game.arcade.games.survival) ? (D.game.arcade.games.survival.bestScore || 0) : 0; /* v127: 신기록 판정 */
  const res = D.arcadeResult('survival', { win: !!win, stage: S.stage, stars: clamp(stars, 0, 3), coins, xp: 20 + S.stage * 3, score: S.kills, maxCombo: S.levelups });
  if (res) { res.bonus = '생존 골드 +' + (S.gold || 0); /* v10.10(?v=41): 결과창에 이번 판 생존 골드 표시(메인/허브 골드와 동기화) */
    res.mode = S.mode; res.newRecord = S.kills > _prevBest; res.bestScore = Math.max(_prevBest, S.kills | 0); } /* v127: 결과 카드에 모드 표시 · '한 번 더'가 이어간 모드(3분→10분/무한)를 그대로 물려받도록 */
  AR.mode = S.mode; /* v127: 이어가기로 바뀐 모드(regular/infinite)를 AR.mode 에도 동기화(결과 '한 번 더'·재도전 경로) */
  S.result = res; AR.lastResult = res;
  try { if (win) Sfx().jingleWin && Sfx().jingleWin(); else Sfx().koCall && Sfx().koCall(); } catch (e) {}
  if (typeof W.onArcadeEnd === 'function') { try { W.onArcadeEnd('survival', res); } catch (e) {} }
}

/* 초반 0~60초 난이도 완화 곡선 — v114: t=0 0.78(-22%) → v127: t=0 0.66(-34%) → t=60 1.00 (적 접촉·원거리 피해 공통) */
function svEarlyMul(S){ if (!S) return 1; const t = Math.max(0, S.t || 0); return t >= 60 ? 1 : (0.66 + 0.34 * (t / 60)); } /* v127: 초반 피해 -34%(0.66) → 60초 1.00 */
W.svEarlyMul = svEarlyMul;
function svDamagePlayer(dmg){
  const S = AR.sv; const P = S.player; if (P.iframe > 0 || S.over || P.god) return;
  /* v50(#48662): 클래스 방어 특성(기사 -18%) + 생명 패시브 */
  const arm = (1 - Math.min(0.25, (S.passives.life || 0) * 0.05)) * (1 - Math.min(0.35, (S.classMod && S.classMod.armor) || 0));
  const early = svEarlyMul(S);
  const real = Math.max(1, Math.round(dmg * arm * early));
  P.hp -= real; P.iframe = S.t < 60 ? 0.62 : SV_HURT_IFRAME; S.damageTaken += real; S.damageFlash = 0.35; /* v127: 초반 무적 0.62초 · v160(#68193): 후반 0.45→0.5초 */
  try { Sfx().hurt && Sfx().hurt(); } catch (e) {}
  if (D.game.settings.vibration && navigator.vibrate) { try { navigator.vibrate(20); } catch (e) {} }
  if (P.hp <= 0) {
    if ((D.game.arcade.buffTickets || 0) > 0 && !S.revived) { D.game.arcade.buffTickets--; S.revived = true; P.hp = P.maxHp; P.iframe = 1.25; arcadeFloat('부활 티켓 발동!', '#ffe033', true); for (const e of svAliveEnemies()) if (Math.hypot(e.x - P.x, e.z - P.z) < 6) svDamageEnemy(e, 999, 0xffe033); try { Sfx().spell && Sfx().spell(); } catch (e) {} D.save(); }
    else finishSurvival(false);
  }
}

function svBreak(b){
  const S = AR.sv; if (!b || !b.alive) return;
  b.alive = false; b.grp.visible = false; S.breaks = (S.breaks || 0) + 1; S.breaksLeft = Math.max(0, (S.breaksLeft != null ? S.breaksLeft : 1) - 1); S.shake = Math.max(S.shake || 0, 0.15);
  if (S.fx) { S.fx.burst(b.x, 0.7, b.z, { color: b.kind === 'candle' ? 0xffc56a : 0xd8a458, count: 12, speed: 2.6, up: 1.8, size: 0.28, life: 0.45, tex: 'star_01' }); svShock144(S, b.x, b.z, { color: 0xffe08a, r0: 0.2, r1: 1.5, life: 0.3 }); }
  const dropGem = (v, ox, oz) => { const g = svAllocGem(S); if (g) { g.alive = true; g.x = b.x + ox; g.z = b.z + oz; g.v = v; g.pulled = false; g.pullSt = 0; g.pvx = 0; g.pvz = 0; g.pspd = 0; g.coin = false; g.ci = (v >= 5 ? 2 : v >= 3 ? 1 : 0); } };
  dropGem(6, 0, 0);   // 큰 경험치 젬(빨강)
  const r = Math.random();
  /* v81(#54235): 0:45 생존 골드 30~70 밴드 — 부서지는 상자 골드 잭팟 축소 (4~7 · 32% → 2~4 · 20%) */
  if (r < 0.18) { const n = 2 + Math.floor(Math.random() * 3); D.game.arcade.survivalGold = (D.game.arcade.survivalGold || 0) + n; S.gold = (S.gold || 0) + n; arcadeFloat('생존 골드 +' + n, '#ffd45e'); }
  else if (r < (S.t < 60 ? 0.48 : 0.42)) { S.player.hp = Math.min(S.player.maxHp, S.player.hp + (S.t < 60 ? 14 : 11)); arcadeFloat('회복 +' + (S.t < 60 ? 14 : 11), '#8ce690'); } /* v114(#57883): 초반 회복 상자 확률·회복량 소폭 상향 */
  /* v170(#70482·#70487): 필드 자석(진공) 아이템 — 뱀서 빛 흡입 정석. 12~18% 밴드 · 드랍 쿨타임 14초(쿨다운 중엔 공격 버프로 대체) */
  else if (r < 0.60) {
    if (S.t >= (S.magDropCd || 0)) {
      S.magDropCd = S.t + SV_MAG_DROP_CD; S.magDrops = (S.magDrops || 0) + 1;
      S.foods = S.foods || []; if (S.foods.length >= 6) S.foods.shift();
      S.foods.push({ kind: 'magnet', x: b.x, z: b.z, t: 0 });
      if (S.fx) { svShock144(S, b.x, b.z, { color: 0x7fe6ff, r0: 0.2, r1: 1.8, life: 0.36, opacity: 0.95 }); S.fx.burst(b.x, 0.8, b.z, { color: 0x9ff0ff, count: 10, speed: 2.2, up: 2.6, size: 0.26, life: 0.5, tex: 'star_08' }); }
      arcadeFloat('자석 아이템!', '#8fd3ff', true);
    } else { S.buffT = Math.max(S.buffT || 0, 6); S.buffMul = 1.3; arcadeFloat('공격력 +30%!', '#ff9a7a'); }
  }
  else { S.buffT = Math.max(S.buffT || 0, 6); S.buffMul = 1.3; arcadeFloat('공격력 +30%!', '#ff9a7a'); }
}

/* v98(#55494): 젬 슬롯 풀 — 죽은 젬 인덱스 스택(S._gemFree)에서 O(1) 재사용(180칸 find() 선형 탐색·GC 없음) */
function svAllocGem(S){
  if (S._gemFree && S._gemFree.length) { const idx = S._gemFree.pop(); const g = S.gems[idx]; if (g) { g.alive = false; g.pulled = false; g.pullSt = 0; g.cg = 0; g.vac = false; return g; } }
  if (S.gems.length < (S.gemCap || 180)) { const g = { alive: false }; S.gems.push(g); return g; }
  return null;
}
/* v44: 보석 자석 시작 — 바깥으로 살짝 튕기는 pop-out 뒤 가속 흡입
   v170(#70482·#70487): opt.vac(진공 흡입) — 필드 자석 아이템·전체 흡입은 pop-out 없이 즉시 강하게 빨아들인다 */
function svPullGem(g, P, opt){
  if (!g || !g.alive || g.pulled) return;
  const vac = !!(opt && opt.vac);
  g.pulled = true; g.pullSt = 1; g.pullT = vac ? 0.02 : SV_V177_MAG_POP_T; g.pspd = vac ? SV_MAG_PULL_V0 : 0; g.vac = vac; /* v98: pop-out 0.12s → 0.08s · v177: 0.03s 즉시 흡입 */
  const dx = g.x - P.x, dz = g.z - P.z; const dd = Math.hypot(dx, dz) || 1;
  const bx = dx / dd, bz = dz / dd; /* 플레이어 반대 방향 */
  if (vac) { g.pvx = bx * 0.35; g.pvz = bz * 0.35; return; }
  const side = ((g.x * 0.37 + g.z * 0.11) % 1) > 0.5 ? 1 : -1;
  const back = 1.9 + ((Math.abs(g.x * 7.3 + g.z * 3.1) % 1) * 0.8); /* v98(#55494): pop-out 튕김 폭 축소 */
  g.pvx = bx * back + (-bz) * 0.85 * side; g.pvz = bz * back + bx * 0.85 * side;
}
/* v170(#70482·#70487): 진공 흡입 — 반경 r(기본 12m = 화면 내·주변)의 살아있는 보석을 강한 가속(vac)으로 빨아들인다.
   opt.all = true 이면 거리 무관 전체(패시브 습득·보물상자 보상 '전체 흡입'용). */
function svVacuumGems(S, opt){
  const P = S && S.player; if (!S || !P || !S.gems) return 0;
  const all = !!(opt && opt.all);
  const r = (opt && opt.r) || SV_MAG_VAC_R; const r2 = r * r;
  let n = 0;
  for (let i = 0; i < S.gems.length; i++) {
    const g = S.gems[i]; if (!g || !g.alive || g.pulled) continue;
    if (!all) { const gx = g.x - P.x, gz = g.z - P.z; if (gx * gx + gz * gz > r2) continue; }
    svPullGem(g, P, { vac: true }); n++;
  }
  if (n) {
    S.magItemLast = n; S.magItemTotal = (S.magItemTotal || 0) + n;
    S.magnetFxT = 1.1;
    arcadeFloat('자석! 보석 흡입 ×' + n, '#8fd3ff', true);
    try {
      if (S.fx) {
        svShock144(S, P.x, P.z, { color: 0x7fe6ff, r0: 0.3, r1: Math.min(9.5, 3.0 + n * 0.25), life: 0.45, opacity: 0.92 });
        svShock144(S, P.x, P.z, { color: 0xffe88a, r0: 0.2, r1: Math.min(6.5, 2.0 + n * 0.18), life: 0.34, opacity: 0.9 });
        S.fx.burst(P.x, 1.0, P.z, { color: 0x9ff0ff, count: 12, speed: 3.0, up: 2.2, size: 0.24, life: 0.45, tex: 'star_08' });
      }
      if (D.Sakuga && S.scene && W.svSak) W.svSak(S.scene, 'charge_aura', { x: P.x, y: 1.0, z: P.z, pal: 'azure_steel', size: 4.2, dur: 0.7, loop: false, fade: true, add: true });
      const Sf = Sfx(); for (let i = 0; i < 4; i++) setTimeout(() => { try { Sf.gemChime && Sf.gemChime(3 + i); } catch (e) {} }, i * 60);
    } catch (e) {}
  }
  return n;
}
/* v44 최적화: 적 수·실측 프레임 시간에 따른 적응형 렌더 해상도(DPR) — 히스테리시스로 한 단계씩만 조정
   v149: 하향 직후 1.6초는 상향 잠금(그 뒤에도 0.6초 연속 빠를 때만 1.08× 회복) + 실제 픽셀비 절대 하한 SV_SAFE_MIN_DPR(1.15 — v160 #68173: 0.7 → 1.15, 몹이 많아도 해상도 뭉개짐 0) */
function svAdaptQuality(dt, S){
  try {
    if (!S._basePr || dt <= 0) return;
    const low = svLowSpec(S);
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
    if (S._qLast) { S._qAcc += Math.min(200, now - S._qLast); S._qN++; }
    S._qLast = now;
    /* v148 저사양: 8프레임 평균 26ms(38fps)만 넘거나 적 36마리 초과 시 바로 한 단계 하향 · 하한 0.45까지 안전 허용 */
    if (S._qN >= 36 || (S._qN >= 8 && S._qAcc / S._qN > (low ? 26 : 46))) {
      const avg = S._qAcc / S._qN; const spanMs = S._qAcc; S._qAcc = 0; S._qN = 0;
      const alive = (S._aliveCount || 0);
      let mul = S._qMul || 1;
      const floor = low ? SV_LOW_DPR_FLOOR : 0.5;
      const slowMs = low ? 24 : 30, fastMs = low ? 17.5 : 19;
      const aliveHi = low ? 36 : 46, aliveLo = low ? 22 : 28;
      /* v179: 하향 최소 간격 700ms — 8프레임(≈266ms)마다 0.86× 로 추락하던 해상도 출렁임(깜빡임) 차단 */
      const canDown = !(S._qDownAt > 0) || (now - S._qDownAt) >= RUSH_V179_SV_DOWN_GAP_MS;
      if ((avg > slowMs || alive > aliveHi) && mul > floor && canDown) {
        mul = Math.max(floor, mul * (low ? 0.84 : 0.86));
        S._qDownAt = now; S._qFastAcc = 0;   /* v149: 하향 직후 상향 잠금 */
      } else if (avg < fastMs && alive < aliveLo && mul < 1) {
        /* v149 회복 히스테리시스 — 하향 직후 1.6초, 그 뒤에도 0.6초 연속 빠를 때만 1단계 상향 */
        S._qFastAcc = (S._qFastAcc || 0) + spanMs;
        const downAge = S._qDownAt ? (now - S._qDownAt) : 1e9;
        if (S._qFastAcc >= (downAge < 1600 ? 1600 : 600)) { mul = Math.min(1, mul * 1.08); S._qFastAcc = 0; }
      } else S._qFastAcc = 0;
      if (Math.abs(mul - (S._qMul || 1)) > 0.01) {
        S._qMul = mul;
        /* v179: 절대 하한 = min(기본 해상도, 1.15) — low 등급(기본 DPR 1.0)을 1.15 로 억지 상향해 lowspec 가드와 매 프레임 충돌하던 것을 바로잡는다.
           mid/high(기본 1.5~1.75)는 그대로 1.15 하한 유지 → 해상도 추락 0. */
        /* v185: 모바일은 등급별 하한(절약 1.0 · 자동/보통 1.25 · 높음 1.5) — 1.15 바닥 추락 대신 한 단계 강등만 */
        let _floorPr = SV_SAFE_MIN_DPR;
        try { if (typeof rush182Mobile === 'function' && rush182Mobile()) { const _p185 = (typeof rush185GfxProfile === 'function') ? rush185GfxProfile() : 'std'; _floorPr = _p185 === 'high' ? 1.5 : (_p185 === 'low' ? 1.0 : 1.25); } } catch (eF) {}
        const pr = Math.max(Math.min(S._basePr, _floorPr), S._basePr * mul);
        /* v183: 같은 값이면 setPixelRatio 호출 생략 — three r149 setPixelRatio→setSize 가 캔버스 버퍼를 재할당(모바일 GPU 스톨)
           · 모바일 DPR 은 _basePr 1.0 고정이라 mul 이 내려가도 pr 은 1.0 불변 → 호출 0 */
        { let _curPr = 0; try { _curPr = (W.renderer && typeof W.renderer.getPixelRatio === 'function') ? (+W.renderer.getPixelRatio() || 0) : 0; } catch (e2) {}
          if (_curPr <= 0.001 || Math.abs(_curPr - pr) > 0.001) W.renderer.setPixelRatio(pr); }
        S._qPr = pr;
      }
    }
  } catch (e) {}
}
/* v59(?v=59): 달리며 자동 공격 무끊김 — 이동 중에는 하체 Running_A 를 계속 달리게 두고 상체만 Attack 클립으로 교체한다.
   (기존: 매 무기 발동마다 전신 Attack 으로 바뀌어 달리다가 다리가 멈칫/Idle 로 남는 현상 → petland-hero 의 _layer 상·하체 분할을 서바이벌에서 직접 구동.) */
function svPrewarmHeroLayer(hero){
  try {
    const lay = hero && hero._layer; if (!lay || !lay.enter) return;
    const acts = hero.acts || {};
    ['Running_A', 'Idle', 'Attack', 'Attack2', 'Attack3', 'Attack4'].forEach(n => { if (acts[n]) { try { lay.enter(n, 1, 5); } catch (e) {} } });
    try { lay.off(); } catch (e) {}
  } catch (e) {}
}
function svHeroMotionFor(H, com){
  const acts = (H && H.acts) || {};
  if (com >= 4 && acts.Attack4) return 'Attack4';
  if (com === 3 && acts.Attack3) return 'Attack3';
  if (com === 2 && acts.Attack2) return 'Attack2';
  return 'Attack';
}
function svHeroRunUpper(S){
  const H = S.hero, lay = H && H._layer; if (!lay || !lay.on) return;
  const ua = lay.upper && lay.upper.Running_A; if (!ua) return;
  if (lay.up === ua && ua.isRunning && ua.isRunning()) { try { ua.setEffectiveTimeScale(1); } catch (e) {} H.cur = 'Running_A'; return; }
  if (lay.up && lay.up !== ua) { try { lay.up.fadeOut(0.06); } catch (e) {} }
  try {
    ua.reset(); ua.enabled = true; ua.setEffectiveWeight(1); ua.setEffectiveTimeScale(1); ua.setLoop(THREE.LoopRepeat, Infinity); ua.clampWhenFinished = false;
    if (lay.low) { const d0 = ua.getClip ? ua.getClip().duration : 0; if (d0 > 0) ua.time = lay.low.time % d0; }
    ua.fadeIn(0.06).play();
  } catch (e) {}
  lay.up = ua; H.cur = 'Running_A';
}
function svHeroLayeredAttack(S, com, dur){
  const H = S.hero, P = S.player, lay = H && H._layer, acts = H && H.acts;
  if (!lay || !lay.enter || !acts) return false;
  const motion = svHeroMotionFor(H, com);
  const clip = acts[motion] && acts[motion].getClip ? acts[motion].getClip() : null;
  const ts = Math.max(1.1, Math.min(3.8, (clip ? clip.duration : 0.8) / dur));
  if (!lay.on) {
    const prevT = acts.Running_A ? (acts.Running_A.time || 0) : 0;
    if (!lay.enter(motion, ts, P.speed)) return false;
    S.heroLayEnters = (S.heroLayEnters || 0) + 1;
    if (lay.low) { try { const d0 = lay.low.getClip().duration; if (d0 > 0) lay.low.time = prevT % d0; } catch (e) {} }
  } else {
    const ua = lay.upper && lay.upper[motion];
    if (!ua) { if (!lay.enter(motion, ts, P.speed)) return false; S.heroLayEnters = (S.heroLayEnters || 0) + 1; }
    else {
      if (lay.up && lay.up !== ua) { try { lay.up.fadeOut(0.05); } catch (e) {} }
      try { ua.reset(); ua.enabled = true; ua.setEffectiveWeight(1); ua.setEffectiveTimeScale(ts); ua.setLoop(THREE.LoopOnce, 1); ua.clampWhenFinished = true; ua.fadeIn(0.04).play(); } catch (e) {}
      lay.up = ua;
    }
  }
  try { lay.setMove && lay.setMove(true, P.speed); } catch (e) {}
  H.cur = motion; H._atkT = 0; H._atkName = motion; H._motion = motion; H._layered = true;
  S.heroUpperSwaps = (S.heroUpperSwaps || 0) + 1; S.atkMove = true;
  return true;
}
function updateSurvival(dt, input){
  const S = AR.sv; if (!S || !S.cfg || !S.player) return;
  S._lpKillN = 0; /* v162(#68706): 처치 LowPolyVFX 3D 파편 프레임당 2회 예산 */
  S._lpFrameN = 0; S._dmgDomN = 0; /* v164: 3D 파편 버스트 프레임 예산 · 치명타 데미지 숫자 DOM 예산 리셋 */
  /* v10.8 dev/pickle-survival-perf: 백그라운드 탭 복귀·긴 프레임 정지 시 큰 dt 로 순간이동/즉사하지 않게 50ms 상한 (음수·NaN 가드 포함) */
  if (!(dt > 0)) dt = 0; else if (dt > 0.05) dt = 0.05;
  const P = S.player;
  /* v66(#52295): 방향광(그림자)이 플레이어를 따라다닌다 — 맵 어디서나 선명한 접지 그림자 */
  try { const L0 = S.themeLights; if (L0 && L0.dir) { const off = S.themeDirOff || [-12, 22, 8]; L0.dir.position.set(P.x + off[0], off[1], P.z + off[2]); L0.dir.target.position.set(P.x, 0, P.z); L0.dir.target.updateMatrixWorld(); } } catch (e) {}
  svAdaptQuality(dt, S);
  /* v82: 바이옴 전환 크로스페이드(0.9초) — 조명·안개·배경·바닥 대비가 이어지며 자연스럽게 바뀐다 */
  if (S.themeBlend) {
    try {
      const B = S.themeBlend; B.t = Math.min(B.dur, B.t + dt); const u = B.t / B.dur; const e = u * u * (3 - 2 * u); const A = B.from, T = B.to; const L = S.themeLights; const sc = S.scene; const F0 = S.themeFloor;
      if (L) { L.hemi.color.copy(A.hemiC).lerp(T.hemiC, e); L.hemi.groundColor.copy(A.hemiG).lerp(T.hemiG, e); L.hemi.intensity = lerp(A.hemi, T.hemi, e); L.dir.color.copy(A.dirC).lerp(T.dirC, e); L.dir.intensity = lerp(A.dir, T.dir, e); L.fill.color.copy(A.fillC).lerp(T.fillC, e); L.fill.intensity = lerp(A.fill, T.fill, e); L.amb.color.copy(A.ambC).lerp(T.ambC, e); L.amb.intensity = lerp(A.amb, T.amb, e); }
      if (sc) { if (sc.fog) { sc.fog.color.copy(A.fog).lerp(T.fog, e); sc.fog.near = lerp(A.fogNear, T.fogNear, e); sc.fog.far = lerp(A.fogFar, T.fogFar, e); } if (sc.background && sc.background.isColor) sc.background.copy(A.bg).lerp(T.bg, e); }
      if (F0 && F0.material) { F0.material.envMapIntensity = lerp(A.floorEnv, T.floorEnv, e); F0.material.roughness = lerp(A.floorRough, T.floorRough, e); }
    } catch (er) {}
    if (S.themeBlend && S.themeBlend.t >= S.themeBlend.dur) S.themeBlend = null;
  }
  S.damageFlash = Math.max(0, S.damageFlash - dt);
  if (S.over) { if (S.pool) svUpdateModels(dt); updateSurvivalInstances(); if (S.fx) S.fx.update(dt); return; }
  if (S.paused) { if (S.fx) S.fx.update(dt * 0.2); updateSurvivalInstances(); updateSurvivalCamera(dt); return; }
  /* v108(#56344): 진화 등 짧은 히트스톱 — 실시간 타이머만 먼저 감소, 시뮬레이션 dt 0.15× */
  if (S.hitstopT > 0) { const _rdt0 = dt; S.hitstopT = Math.max(0, S.hitstopT - _rdt0); dt *= 0.15; }
  S.t += dt; AR.t += dt;
  /* v151(#66618·#66628): 보스가 살아있는 동안에는 생존 타이머가 흐르지 않는다 → BOSS! (시간 무제한) 모드. 보스를 쓰러뜨리면 재개 */
  if (S.boss && S.boss.alive) S.bossHold = (S.bossHold || 0) + dt;
  S.survT = Math.max(0, S.t - (S.bossHold || 0));
  /* v88: FEVER 지속·게이지 콤보 감쇠 · 황금 오라 */
  if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) S.feverT = 0; }
  if (S.feverComboT > 0) { S.feverComboT -= dt; if (S.feverComboT <= 0) S.feverCombo = 0; }
  { const _fa = svFeverAura(S); const _on = S.feverT > 0;
    if (_fa) { _fa.visible = _on; if (S.feverAura2) S.feverAura2.visible = _on; if (_on) { const _fs = 1 + 0.1 * Math.sin(S.t * 10); _fa.position.set(P.x, 0.09, P.z); _fa.scale.setScalar(_fs); _fa.rotation.z = S.t * 2.4; _fa.material.opacity = 0.65 + 0.3 * Math.sin(S.t * 12); if (S.feverAura2) { S.feverAura2.position.set(P.x, 0.085, P.z); S.feverAura2.scale.setScalar(_fs); S.feverAura2.material.opacity = 0.16 + 0.1 * Math.sin(S.t * 9); } } } }
  if (S.feverT > 0) { S._feverFxT = (S._feverFxT || 0) - dt; if (S._feverFxT <= 0) { S._feverFxT = 0.3; if (S.fx) S.fx.burst(P.x + rnd(-0.6, 0.6), 0.4 + rnd(0, 0.8), P.z + rnd(-0.6, 0.6), { color: 0xffd23a, count: 3, speed: 1.4, up: 2.2, size: 0.24, life: 0.5, tex: 'star_01' }); } }
  /* v53: 스크립트 미니 웨이브 + 배너 타이머 */
  if (S.events) for (const ev of S.events) { if (!ev.done && S.t >= ev.t) { ev.done = true; svStartEvent(ev, S); } }
  if (S.banner) { S.banner.t += dt; if (S.banner.t >= S.banner.dur) S.banner = null; }
  if (S.evoBanner) { S.evoBanner.t += dt; if (S.evoBanner.t >= S.evoBanner.dur) S.evoBanner = null; }
  /* v108(#56344): 30초 웨이브 클라이맥스 — 4초 전 '웨이브 N!' 1줄 토스트 예고 → 적 러시 → 전멸 시 XP·코인 보너스 */
  {
    if (S.climaxN == null) S.climaxN = 0;
    if (S.climaxWarnFor == null) S.climaxWarnFor = 0;
    const _cNext = S.climaxN + 1, _cAt = v108SVClimaxNextAt(_cNext);
    if (!S.climax && S.climaxWarnFor < _cNext && S.t >= _cAt - 4) {
      S.climaxWarnFor = _cNext;
      if (!S.evoBanner) S.banner = { text: '웨이브 ' + _cNext + '!', sub: '', kind: 'wave', t: 0, dur: 4 };
      if (S.fx) svShock144(S, P.x, P.z, { color: 0xff9a7a, r0: 2.0, r1: 6.5, life: 0.5, opacity: 0.6 });
      try { const Sf = Sfx(); if (Sf.bell) Sf.bell(); } catch (e) {}
    }
    if (!S.climax && S.climaxN < _cNext && S.t >= _cAt) {
      S.climaxN = _cNext;
      const _total = v108SVWaveSpawnCount(_cNext, S.stage);
      const a0 = Math.random() * TAU; let _made = 0;
      for (let k = 0; k < _total; k++) {
        const a = a0 + k * (TAU / _total), rr = (k % 2) ? 13.5 : 16.5;
        const e = svSpawnEnemy(clamp(P.x + Math.cos(a) * rr, -198, 198), clamp(P.z + Math.sin(a) * rr, -198, 198), { role: k % 5 === 0 ? 'rogue' : (k % 4 === 0 ? 'warrior' : 'minion'), elite: _cNext >= 2 && k === 0 && svEliteAllowed(S) });
        if (e) { e.climaxN = _cNext; _made++; }
      }
      if (_made > 0) {
        S.climax = { n: _cNext, t: 0, dur: 16, total: _made };
        S.shake = Math.max(S.shake || 0, 0.3);
        if (S.fx) { svShock144(S, P.x, P.z, { color: 0xff7a5a, r0: 0.6, r1: 8.5, life: 0.6, opacity: 0.95 }); S.fx.burst(P.x, 1.2, P.z, { color: 0xffb24a, count: 20, speed: 4.2, up: 2.6, size: 0.32, life: 0.6, tex: 'star_01' }); }
        arcadeFloat('웨이브 ' + _cNext + ' 시작!', '#ff9a7a', true);
        try { const Sf = Sfx(); if (Sf.roar) Sf.roar(); } catch (e) {}
      }
    }
    if (S.climax) {
      S.climax.t += dt;
      let _aliveW = 0;
      for (const e of S.enemies) if (e.alive && e.climaxN === S.climax.n) _aliveW++;
      if (_aliveW === 0) {
        const _n = S.climax.n; const _b = v108SVWaveBonus(_n);
        S.climax = null; S.climaxCleared = (S.climaxCleared || 0) + 1; S.climaxLast = { n: _n, xp: _b.xp, coin: _b.coin, gold: _b.gold };
        try { D.game.coins = (D.game.coins || 0) + _b.coin; if (D.trackDaily) D.trackDaily('coinsEarned', _b.coin); D.game.arcade.survivalGold = (D.game.arcade.survivalGold || 0) + _b.gold; } catch (e) {}
        S.gold = (S.gold || 0) + _b.gold;
        svAddXpBonus(S, _b.xp);
        arcadeFloat('웨이브 ' + _n + ' 클리어! XP +' + _b.xp + ' · 코인 +' + _b.coin, '#ffe066', true);
        if (!S.paused) S.banner = { text: '웨이브 ' + _n + ' 클리어!', sub: 'XP +' + _b.xp + ' · 코인 +' + _b.coin, kind: 'wave', t: 0, dur: 1.8 };
        if (S.fx) { svShock144(S, P.x, P.z, { color: 0xffe066, r0: 0.4, r1: 5.4, life: 0.5, opacity: 0.9 }); S.fx.burst(P.x, 1.1, P.z, { color: 0xffe066, count: 18, speed: 3.6, up: 3.2, size: 0.3, life: 0.6, tex: 'star_01' }); }
        try { const Sf = Sfx(); if (Sf.jingleJackpot) Sf.jingleJackpot(); } catch (e) {}
        try { const PP = window.CPL_POP; if (PP && typeof PP.show === 'function') PP.show('클리어!', '웨이브 ' + _n + ' · +XP ' + _b.xp, 'crit'); } catch (e) {}
      } else if (S.climax.t >= S.climax.dur) { S.climax = null; }
    }
  }
  if (S.magnetFxT > 0) S.magnetFxT -= dt;
  /* v151(#66618·#66628): 제한 시간 도달 = 자동 클리어 폐지 → 왕(최종 보스 · 수호자 왕) 출현 + BOSS! 시간 무제한 모드.
     · 3분 도전: 2:30(limit-30)에 왕 출현 (기존 '이어서 계속하기' 팝업 대체 · 10분·무한은 허브 모드 선택)
     · 10분 정규: 10:00(limit)에 왕 출현 (600초 자동 클리어 폐지) · 무한: 제한 없음
     · 왕을 직접 처치해야 클리어(finishSurvival(true)), 쓰러지면 패배 — 보스가 살아있는 동안 survT 는 멈춘다 */
  const _kingAt = S.mode === 'quick' ? Math.max(1, S.limit - 30) : S.limit;
  if ((S.mode === 'quick' || S.mode === 'regular') && S.survT >= _kingAt && !S.timeUp) svSummonKing(S);
  // 플레이어 이동
  let ix = input.x, iz = input.z; const mag = Math.hypot(ix, iz); if (mag > 1) { ix /= mag; iz /= mag; }
  const spd = P.speed * (1 + 0.08 * (S.passives.wind || 0)) * (S.feverT > 0 ? 1.2 : 1); /* v88: FEVER 이속 +20% */
  P.moving = mag > 0.08;
  if (P.moving) { P.x += ix * spd * dt; P.z += iz * spd * dt; P.face = Math.atan2(ix, iz); P.x = clamp(P.x, -198, 198); P.z = clamp(P.z, -198, 198); } // v9.5 (#40223/#40234): ±198m = 400×400m 뱀서식 무한 지평선
  /* v10.10(?v=41): 돌·기둥·비석·나무 원형 충돌 슬라이딩 — 통과 불가 */
  if (svCollide(P, 0.42)) { P.x = clamp(P.x, -198, 198); P.z = clamp(P.z, -198, 198); S.colHit = (S.colHit || 0) + 1; }
  if (P.iframe > 0) P.iframe -= dt;
  { const regen = (S.classMod && S.classMod.regen || 0) + (S.passives.life || 0) * 0.4; if (regen) P.hp = Math.min(P.maxHp, P.hp + regen * dt); if (S.evoFxT > 0) S.evoFxT -= dt; }
  // 젬 스트릭
  if (S.gemStreakT > 0) { S.gemStreakT -= dt; if (S.gemStreakT <= 0) S.gemStreak = 0; }
  const cdMul = SV_V177_CD_K * (1 - Math.min(0.45, (S.passives.swift || 0) * 0.09)) * (S.classMod && S.classMod.cd ? S.classMod.cd : 1) * (S.buffT > 0 && S.buffKind === 'spicy' ? (S.buffCd || 0.68) : 1) * (S.feverT > 0 ? (1 / 1.35) : 1); /* v88: FEVER 공속 +35% · v177: 전체 무기 쿨타임 ×0.90 */
  const dmgMul = (1 + (S.passives.might || 0) * 0.16) * (S.buffT > 0 ? (S.buffMul || 1.25) : 1) * ((S.classMod && S.classMod.dmg) || 1);
  const areaMul = 1 + (S.passives.blast || 0) * 0.12;
  if (S.buffT > 0) S.buffT -= dt;
  // 무기 발동
  let svCast = false;
  for (const w of S.weapons) {
    const def = SV_WEAPONS[w.id];
    /* v44: 회전 성검 — King Bible 사이클: 비진화는 켜짐(onT) ↔ 꺼짐(restT), 진화(천상의 대검)는 상시 풀가동 */
    if (w.id === 'holy') {
      if (!w.evolved) {
        const _lv = Math.max(1, Math.min(3, w.lvl | 0));
        if (w.onT > 0) {
          w.onT -= dt;
          if (w.onT <= 0) { w.onT = 0; w.restT = def.rest[_lv - 1] * cdMul; w.cdT = 0; if (S.fx) svShock144(S, P.x, P.z, { color: 0x9fdcff, r0: 2.0, r1: 0.6, life: 0.24, opacity: 0.32 }); continue; }
        } else {
          w.restT = (w.restT != null ? w.restT : 0) - dt;
          if (w.restT > 0) continue;
          w.onT = def.active[_lv - 1]; S.holyPulse = 0.36; svCast = true;
          if (S.fx) svShock144(S, P.x, P.z, { color: def.col, r0: 0.25, r1: 2.4, life: 0.28, opacity: 0.75 });
        }
      } else { w.onT = 1; w.restT = 0; }
    }
    w.cdT -= dt; if (w.cdT > 0) continue;
    svCast = true;
    const ev = w.evolved; const lvlDmg = def.dmg[w.lvl - 1] * dmgMul * (ev ? 1.65 : 1); const rng = def.r[w.lvl - 1] * (ev ? 1.35 : 1) * areaMul * ((w.id === 'aura' && S.classMod && S.classMod.aura) || 1);
    if (w.id === 'slash') {
      /* v44: 스타터 전방 베기 — 바라보는 방향 부채꼴만 타격 (evolved: 더 넓고 강한 천상의 검기) */
      w.cdT = def.cd[w.lvl - 1] * cdMul * (ev ? 0.85 : 1);
      /* v59(#51131): Lv.1은 좁은 부채꼴(±0.66rad≈76°) → Lv.2/3로 갈수록 사거리·각도가 넓어진다 */
      const arcHalf = ev ? 1.30 : [0.66, 0.84, 1.00][Math.max(0, Math.min(2, (w.lvl | 0) - 1))];
      for (const e of S.enemies) {
        if (!e.alive) continue; const dx = e.x - P.x, dz = e.z - P.z; const d = Math.hypot(dx, dz); if (d > rng + (e.boss ? 0.7 : 0.3)) continue;
        if (d > 0.9) { const aa = Math.atan2(dx, dz); const da = Math.abs(Math.atan2(Math.sin(aa - P.face), Math.cos(aa - P.face))); if (da > arcHalf) continue; }
        svDamageEnemy(e, lvlDmg, def.col);
      }
      /* v51(기준표 §2): 단조 흰 부채꼴 링 트라페조이드 제거 → Sakuga HD 검기 플립북 (일반=가로 베기, 진화=X자+올려치기)
         v59(#51128): 이펙트 방향을 실제 타격 방향(P.face)에 1:1로 투영 정렬 (dir+cam → Sakuga가 화면 각도로 회전) */
      if (D.Sakuga && S.scene) {
        const _dx = Math.sin(P.face), _dz = Math.cos(P.face); const _pal = ev ? 'impact_amber' : (S.cls === 'knight' ? 'azure_steel' : D.Sakuga.palForClass(S.cls));
        W.svSak(S.scene, ev ? 'slash_cross' : 'slash_horizontal', { x: P.x + _dx * rng * 0.42, y: 1.12, z: P.z + _dz * rng * 0.42, pal: _pal, size: rng * (ev ? 1.66 : 1.40), dir: P.face, cam: S.cam, add: true });
        if (ev) W.svSak(S.scene, 'slash_rising', { x: P.x + _dx * rng * 0.32, y: 1.25, z: P.z + _dz * rng * 0.32, pal: 'impact_amber', size: rng * 1.34, dir: P.face, cam: S.cam, add: true });
      }
      if (S.fx) {
        const fx0 = P.x + Math.sin(P.face) * rng * 0.55, fz0 = P.z + Math.cos(P.face) * rng * 0.55;
        S.fx.burst(fx0, 1.0, fz0, { color: ev ? 0xfff0b0 : def.col, count: ev ? 10 : 5, speed: 2.2, up: 1.2, size: 0.22, life: 0.28, tex: 'star_08' });
        if (ev) svShock144(S, P.x + Math.sin(P.face) * rng * 0.5, P.z + Math.cos(P.face) * rng * 0.5, { color: 0xffe9a8, r0: 0.3, r1: rng * 0.9, life: 0.26, opacity: 0.7 });
      }
    } else if (w.id === 'aura') {
      w.cdT = def.cd[w.lvl - 1] * cdMul * (ev ? 0.8 : 1);
      for (const e of S.enemies) if (e.alive && Math.hypot(e.x - P.x, e.z - P.z) < rng + 0.3) svDamageEnemy(e, lvlDmg, def.col);
      /* v44: 예전 납작한 단색 원형 띠(fx.ring) 제거 — 달빛 오로라는 svUpdateAuraVisual 의 디스크·림·펄스·별빛이 담당. 진화(성역)만 은은한 금·보라 파동 */
      if (ev) { P.hp = Math.min(P.maxHp, P.hp + 1.3); if (S.fx) { svShock144(S, P.x, P.z, { color: 0xc58bff, r0: rng * 0.86, r1: rng * 1.02, life: 0.38, opacity: 0.3 }); } }
    } else if (w.id === 'spin') {
      w.cdT = def.cd[w.lvl - 1] * cdMul; const n = w.lvl + (ev ? 2 : 0) + (S.extraProj || 0); const rr = rng * 0.55;
      for (const e of S.enemies) { if (!e.alive) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < rr + 0.5 && d > rr - 0.9) svDamageEnemy(e, lvlDmg, def.col); }
    } else if (w.id === 'bolt') {
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const list = svNearestN(P.x, P.z, rng + 4, w.lvl + (ev ? 4 : 0) + (S.extraProj || 0)); /* v164: 복사본 배열 할당 제거 — 루프 안에서 svNearestN 재호출 없음 */
      if (S.projectiles.length < 260) for (const e of list) { if (S.projectiles.length >= 260) break; S.projectiles.push({ kind: 'bolt', x: P.x, z: P.z, tx: e.x, tz: e.z, target: e, spd: 17 * SV_V177_PROJ_K, dmg: lvlDmg, life: 1.4, col: def.col, splash: ev ? 3.2 : (w.lvl >= 3 ? 1.6 : 0), homing: ev }); }
    } else if (w.id === 'flame') {
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const near = svNearestEnemy(P.x, P.z, 60);
      const fx2 = near ? near.x : P.x, fz2 = near ? near.z : P.z;
      S.fxZones.push({ x: fx2, z: fz2, r: rng * (ev ? 1.3 : 1), dps: lvlDmg * 1.6, life: 2.4, col: def.col, tick: 0 });
      if (S.fx) S.fx.burst(fx2, 0.4, fz2, { color: def.col, count: 8, speed: 1.6, up: 1.2, size: 0.26, life: 0.4, tex: 'flame_02' });
    } else if (w.id === 'boom') {
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const n = 1 + (w.lvl - 1) + (ev ? 2 : 0) + (S.extraProj || 0); const dirE = svNearestEnemy(P.x, P.z, 60);
      const baseA = dirE ? Math.atan2(dirE.x - P.x, dirE.z - P.z) : P.face;
      for (let k = 0; k < n; k++) S.projectiles.push({ kind: 'boom', x: P.x, z: P.z, ang: baseA + (k - (n - 1) / 2) * (ev ? 0.5 : 0.5), dist: 0, maxD: rng * (ev ? 1.25 : 1), dmg: lvlDmg, col: def.col, life: 2.6, hitSet: [] });
      if (ev && S.fx) svShock144(S, P.x, P.z, { color: 0xd8c4ff, r0: 0.5, r1: rng * 1.15, life: 0.4, opacity: 0.6 });
    } else if (w.id === 'whip') {
      /* v44: 뱀서 정석 채찍 — 바라보는 방향의 좌/우로 길게 뻗는 가로 초승달 슬래시 아크(흰+금/하늘 테두리, 0.22s 페이드).
         Lv.1 한쪽(번갈아) → Lv.2+ 양방향(좌+우) → Lv.3 길이·두께 증가. 적중 시 스파크. */
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const _lv = Math.max(1, Math.min(3, w.lvl | 0));
      const _len = rng * (ev ? 1.25 : 1);                 /* 뻗는 길이 */
      const _half = _lv >= 3 ? 0.36 : _lv === 2 ? 0.32 : 0.28;   /* 아크 각반폭(rad) — 길게 뻗는 얇은 초승달 */
      const _band = 0.95 + (_lv - 1) * 0.12;              /* 판정 띠 두께(수직 오프셋, m) */
      w._sideFlip = !w._sideFlip;
      const sides = _lv >= 2 ? [1, -1] : [w._sideFlip ? 1 : -1];
      let _wHits = 0; const _cols = ev ? [0xfff3b0, 0xffd45e] : [0xf4fbff, 0x7fe6ff];
      for (let si = 0; si < sides.length; si++) {
        const sgn = sides[si]; const baseA = P.face + sgn * Math.PI / 2; /* 바라보는 방향 기준 좌/우 수평축 */
        const ux = Math.sin(baseA), uz = Math.cos(baseA);     /* 채찍이 뻗는 축 */
        const fx1 = Math.cos(baseA), fz1 = -Math.sin(baseA);  /* 수직(띠 두께) 축 — 전후 오프셋 */
        for (const e of S.enemies) {
          if (!e.alive) continue; const dx = e.x - P.x, dz = e.z - P.z;
          const along = dx * ux + dz * uz; if (along < 0.2 || along > _len + (e.boss ? 0.7 : 0.35)) continue;
          const off = Math.abs(dx * fx1 + dz * fz1); if (off > _band + (e.boss ? 0.5 : 0.25) + along * 0.08) continue;
          svDamageEnemy(e, lvlDmg, def.col); _wHits++;
        }
        /* 초승달 슬래시 메시 (0.22s 페이드) — 흰 테두리 + 금/하늘 안쪽 2겹 */
        /* v51(기준표 §2): 흰 초승달 링 → Sakuga 검기 플립북 (v59 #51128: 뻗는 축 baseA 에 1:1 정렬) */
        if (D.Sakuga && S.scene) {
          W.svSak(S.scene, 'slash_horizontal', { x: P.x + ux * _len * 0.52, y: 0.96, z: P.z + uz * _len * 0.52, pal: ev ? 'impact_amber' : 'azure_steel', size: _len * 1.12, dir: baseA, cam: S.cam, add: true });
        }
        /* v149(#66252): 2D 채찍 아이콘 스프라이트 폐기 → 진짜 3D 채찍 리본(뻗는 방향 곡선 · 0.22s) + 끝단 금빛 스냅 스파크 (v101 구현) */
        if (typeof W.svWhipLash === 'function') { try { W.svWhipLash(S, { x: P.x, z: P.z, ang: baseA, len: _len, side: sgn, evolved: ev, color: _cols[1], hits: _wHits, y: 0.98 }); } catch (e) {} }
        /* 적중 스파크 — 초승달 중앙을 따라 튀는 별빛 */
        if (S.fx) {
          const mx = P.x + ux * _len * 0.62, mz = P.z + uz * _len * 0.62;
          S.fx.burst(mx, 0.95, mz, { color: _cols[1], count: _wHits ? 9 : 4, speed: 2.6, up: 1.4, size: 0.24, life: 0.3, tex: 'star_08' });
          S.fx.burst(P.x + ux * _len * 0.35, 0.95, P.z + uz * _len * 0.35, { color: _cols[0], count: 3, speed: 1.8, up: 1.0, size: 0.2, life: 0.24, tex: 'star_06' });
        }
      }
    } else if (w.id === 'lightning') {
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const first = svNearestEnemy(P.x, P.z, rng);
      if (first) {
        const chain = [first]; const maxN = 2 + w.lvl + (S.extraProj || 0);
        while (chain.length < maxN) { let best = null, bd = 4.6; for (const e of S.enemies) { if (!e.alive || chain.indexOf(e) >= 0) continue; let d2 = 1e9; for (const c of chain) { const dd = Math.hypot(c.x - e.x, c.z - e.z); if (dd < d2) d2 = dd; } if (d2 < bd) { bd = d2; best = e; } } if (!best) break; chain.push(best); }
        let dmg2 = lvlDmg, _pfx = P.x, _pfz = P.z; for (const e of chain) { svDamageEnemy(e, dmg2, def.col); dmg2 = Math.round(dmg2 * 0.86); /* v149: 번개 2D 아이콘 폐기 → 체인 링크 시작/끝 좌표를 남겨 3D 프랙탈 스트립(CPL.V144VFX.strike)이 잇는다 */ S.zaps.push({ x: e.x, z: e.z, t: 0.24, fx: _pfx, fz: _pfz, col: def.col }); _pfx = e.x; _pfz = e.z; if (S.fx) svShock144(S, e.x, e.z, { color: def.col, r0: 0.2, r1: 1.9, life: 0.24, opacity: 0.9 }); }
        if (D.Sakuga && S.scene) W.svSak(S.scene, 'thrust_pierce', { x: chain[0].x, y: 1.1, z: chain[0].z, pal: 'impact_amber', size: 4.2, dir: Math.atan2(chain[0].x - P.x, chain[0].z - P.z), cam: S.cam, add: true });
      } else if (S.fx) { /* 대상 없음 */ }
    } else if (w.id === 'ice') {
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const near = svNearestEnemy(P.x, P.z, 60);
      const base = near ? Math.atan2(near.x - P.x, near.z - P.z) : P.face;
      const n = w.lvl + (S.extraProj || 0);
      for (let k = 0; k < n; k++) { const a = base + (k - (n - 1) / 2) * 0.18; S.projectiles.push({ kind: 'straight', sub: 'ice', x: P.x, z: P.z, vx: Math.sin(a) * 24 * SV_V177_PROJ_K, vz: Math.cos(a) * 24 * SV_V177_PROJ_K, dmg: lvlDmg, col: def.col, life: 0.66, hitSet: [], pierce: 1 + w.lvl, size: 1.2 }); }
      if (S.fx) S.fx.burst(P.x + Math.sin(base) * 0.5, 0.95, P.z + Math.cos(base) * 0.5, { color: def.col, count: 5, speed: 1.8, up: 1.0, size: 0.22, life: 0.26, tex: 'star_06' });
    } else if (w.id === 'boomerang') {
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const n = 2 + (w.lvl - 1) + (S.extraProj || 0); const base = P.face;
      for (let k = 0; k < n; k++) S.projectiles.push({ kind: 'boom', sub: 'boomerang', x: P.x, z: P.z, ang: base + k * (TAU / n), dist: 0, maxD: rng * 0.9, dmg: lvlDmg, col: def.col, life: 2.6, hitSet: [] });
    }
    else if (w.id === 'holy') {
      /* v10.10(?v=41): 바닥 반원 링 플래시만 나오던 회전 성검 → 플레이어 주위를 실제로 공전하는 3D 성검(칼날+가드+손잡이)이 360° 회전 베기 */
      w.cdT = def.cd[w.lvl - 1] * cdMul * (ev ? 0.8 : 1);
      /* v10.11(?v=42): 피해 판정 = 검 궤도 반지름 + 슬림 검 길이 절반 + 여유(시각과 1:1) */
      const hm = svHolyMetrics(w, S); const range = hm.range + (S.passives.blast || 0) * 0.08;
      for (const e of S.enemies) { if (!e.alive) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d <= range) svDamageEnemy(e, lvlDmg, def.col); }
      S.holyPulse = 0.26; S.weaponAlt = !S.weaponAlt;
      if (D.Sakuga && S.scene) W.svSak(S.scene, 'slash_spin', { x: P.x, y: 1.05, z: P.z, pal: ev ? 'impact_amber' : 'azure_steel', size: hm.orbitR * (ev ? 2.7 : 2.25), add: true, spin: ev ? 1.5 : -1.3 });
      const _oR = hm.orbitR;
      if (S.fx) { if (!S.weaponAlt) svShock144(S, P.x, P.z, { color: def.col, r0: _oR - 0.22, r1: _oR + 0.22, life: 0.2, opacity: 0.5 }); S.fx.burst(P.x + Math.cos(S.t * 2.2) * _oR, 0.95, P.z + Math.sin(S.t * 2.2) * _oR, { color: def.col, count: ev ? 8 : 4, speed: 1.8, up: 1.2, size: 0.2, life: 0.3, tex: 'star_08' }); }
    } else if (w.id === 'daggerfan') {
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const near = svNearestEnemy(P.x, P.z, 60);
      const base = near ? Math.atan2(near.x - P.x, near.z - P.z) : P.face;
      const n = (ev ? 8 + w.lvl : 1 + w.lvl) + (S.extraProj || 0);
      for (let k = 0; k < n; k++) { const a = ev ? (k / n) * TAU + S.t : base + (k - (n - 1) / 2) * 0.16; S.projectiles.push({ kind: 'straight', sub: 'dagger', x: P.x, z: P.z, vx: Math.sin(a) * 22 * SV_V177_PROJ_K, vz: Math.cos(a) * 22 * SV_V177_PROJ_K, dmg: lvlDmg, col: def.col, life: ev ? 0.9 : 0.72, hitSet: [], pierce: ev ? 3 : 1, size: 0.55 }); }
      if (D.Sakuga && S.scene) W.svSak(S.scene, ev ? 'slash_spin' : 'thrust_pierce', { x: P.x + Math.sin(base) * 0.9, y: 1.0, z: P.z + Math.cos(base) * 0.9, pal: 'impact_amber', size: ev ? 4.0 : 3.0, dir: base, cam: S.cam, add: true });
      if (S.fx) S.fx.burst(P.x + Math.sin(base) * 0.6, 0.9, P.z + Math.cos(base) * 0.6, { color: def.col, count: 4, speed: 2.2, up: 1.0, size: 0.22, life: 0.25, tex: 'star_08' });
    } else if (w.id === 'arrow') {
      w.cdT = def.cd[w.lvl - 1] * cdMul;
      const near = svNearestEnemy(P.x, P.z, 60);
      const base = near ? Math.atan2(near.x - P.x, near.z - P.z) : P.face;
      const n = (w.lvl <= 1 ? 1 : w.lvl) + (ev ? 4 : 0) + (S.extraProj || 0);
      for (let k = 0; k < n; k++) { const a = base + (k - (n - 1) / 2) * 0.13; S.projectiles.push({ kind: 'straight', sub: 'arrow', x: P.x, z: P.z, vx: Math.sin(a) * 27 * SV_V177_PROJ_K, vz: Math.cos(a) * 27 * SV_V177_PROJ_K, dmg: lvlDmg, col: ev ? 0xffe9a8 : def.col, life: ev ? 0.95 : 0.62, hitSet: [], pierce: ev ? 9 : 3, size: 0.9, homing: ev, splash: ev ? 1.6 : 0 }); }
      if (D.Sakuga && S.scene) W.svSak(S.scene, ev ? 'slash_spin' : 'thrust_pierce', { x: P.x + Math.sin(base) * 0.9, y: 1.05, z: P.z + Math.cos(base) * 0.9, pal: ev ? 'impact_amber' : 'azure_steel', size: ev ? 4.4 : 3.2, dir: base, cam: S.cam, add: true });
      if (S.fx) S.fx.burst(P.x + Math.sin(base) * 0.5, 0.95, P.z + Math.cos(base) * 0.5, { color: def.col, count: 4, speed: 1.8, up: 1.0, size: 0.22, life: 0.25, tex: 'star_06' });
    }
  }
  // v9.5 (#36222): 무기를 쏠 때마다 영웅이 진짜 KayKit 공격 모션 — v59(?v=59): 이동 중이면 '달리며 공격' 레이어(하체 Running_A 유지 + 상체 Attack)로 무끊김
  if (svCast && S.hero && S.hero.attack) {
    if ((S.atkAnimT || 0) <= 0.08) { /* v50(#48830): 기사는 4연타(가로→대각→찍기→찌르기) 순환, 타 클래스는 3연타 */
      const _hn = S.heroCls === 'knight' ? 4 : 3;
      S.heroCombo = ((S.heroCombo || 0) % _hn) + 1;
      const _com = S.heroCombo, _alt = _com === 2, _dur = 0.36;
      if (P.moving && S.hero._layer && S.hero._layer.enter) {
        if (!svHeroLayeredAttack(S, _com, _dur)) { S.atkMove = false; S.hero.attack({ dur: _dur, combo: _com, alt: _alt }); }
      } else { S.atkMove = false; S.hero.attack({ dur: _dur, combo: _com, alt: _alt }); }
    }
    S.atkAnimT = 0.34;
  }
  if (S.atkAnimT > 0) S.atkAnimT -= dt;
  // 지속 장판
  for (let i = S.fxZones.length - 1; i >= 0; i--) {
    const z = S.fxZones[i]; z.life -= dt; z.tick -= dt;
    if (z.tick <= 0) { z.tick = 0.5; for (const e of S.enemies) if (e.alive && Math.hypot(e.x - z.x, e.z - z.z) < z.r + 0.3) svDamageEnemy(e, z.dps, z.col); if (S.fx) svShock144(S, z.x, z.z, { color: z.col, r0: z.r * 0.4, r1: z.r, life: 0.45, opacity: 0.5 }); }
    if (z.life <= 0) S.fxZones.splice(i, 1);
  }
  // 투사체
  for (let i = S.projectiles.length - 1; i >= 0; i--) {
    const p = S.projectiles[i]; p.life -= dt;
    if (p.kind === 'bolt') {
      if (p.target && p.target.alive) { p.tx = p.target.x; p.tz = p.target.z; }
      const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz) || 1; const step = p.spd * dt;
      if (d <= step + 0.3) {
        if (p.splash > 0) { for (const e of S.enemies) if (e.alive && Math.hypot(e.x - p.tx, e.z - p.tz) < p.splash) svDamageEnemy(e, p.dmg, p.col); if (S.fx) { svShock144(S, p.tx, p.tz, { color: p.col, r0: 0.3, r1: p.splash + 0.55, life: 0.24, opacity: 0.95 }); svShock144(S, p.tx, p.tz, { color: 0xfff0b8, r0: 0.15, r1: p.splash * 0.6, life: 0.16, opacity: 0.9 }); } if (D.Sakuga && S.scene) W.svSak(S.scene, 'ground_slam', { x: p.tx, y: 0.5, z: p.tz, pal: 'impact_amber', size: Math.max(3.0, p.splash * 2.7), add: true }); }
        else if (p.target && p.target.alive) svDamageEnemy(p.target, p.dmg, p.col);
        if (S.fx) S.fx.burst(p.tx, 0.7, p.tz, { color: p.col, count: 4, speed: 1.8, up: 1.4, size: 0.2, life: 0.28, tex: 'star_01' });
        S.projectiles.splice(i, 1); continue;
      }
      p.x += dx / d * step; p.z += dz / d * step;
      if (S.fx && Math.random() < 0.55) S.fx.burst(p.x, 0.92, p.z, { color: p.col, count: 1, speed: 0.35, up: 0.35, size: 0.24, life: 0.28, tex: 'flame_02' });
      if (p.life <= 0) S.projectiles.splice(i, 1);
    } else if (p.kind === 'straight') {
      if (p.homing) { let near = null, nd2 = 1e9; for (const e of S.enemies) { if (!e.alive || p.hitSet.includes(e)) continue; const hx = e.x - p.x, hz = e.z - p.z; const hd2 = hx * hx + hz * hz; if (hd2 < nd2) { nd2 = hd2; near = e; } } if (near) { const sp = Math.hypot(p.vx, p.vz) || 24; const a = Math.atan2(near.x - p.x, near.z - p.z); p.vx = lerp(p.vx, Math.sin(a) * sp, Math.min(1, dt * 8)); p.vz = lerp(p.vz, Math.cos(a) * sp, Math.min(1, dt * 8)); } } /* v177: 유도 선회 dt×5 → ×8 */
      p.x += p.vx * dt; p.z += p.vz * dt;
      if (Math.abs(p.x) > 200 || Math.abs(p.z) > 200) p.life = 0; // v10.8: 19m 구형 아레나 경계 → 월드 경계 (원점 밖에서 쏜 화살·단검이 즉시 소멸하던 버그)
      for (const e of S.enemies) { if (!e.alive || p.hitSet.includes(e)) continue; const ex = e.x - p.x, ez = e.z - p.z; const rr = 0.78 + (e.boss ? 0.7 : 0) + (e.elite ? 0.2 : 0); if (ex * ex + ez * ez < rr * rr) { p.hitSet.push(e); svDamageEnemy(e, p.dmg, p.col); if (p.splash) { for (const o of S.enemies) if (o.alive && o !== e) { const ox = o.x - p.x, oz = o.z - p.z; if (ox * ox + oz * oz < p.splash * p.splash) svDamageEnemy(o, Math.round(p.dmg * 0.5), p.col); } if (S.fx) svShock144(S, p.x, p.z, { color: 0xffe9a8, r0: 0.2, r1: p.splash + 0.4, life: 0.25, opacity: 0.7 }); } if (p.pierce <= 0) { p.life = 0; break; } p.pierce--; } }
      if (p.life <= 0) S.projectiles.splice(i, 1);
    } else if (p.kind === 'boom') {
      p.dist += 12 * SV_V177_PROJ_K * dt; const out = p.dist < p.maxD ? p.dist : Math.max(0, p.maxD * 2 - p.dist); const px2 = P.x + Math.sin(p.ang) * out, pz2 = P.z + Math.cos(p.ang) * out; p.x = px2; p.z = pz2;
      for (const e of S.enemies) { if (!e.alive || p.hitSet.includes(e)) continue; const ex = e.x - px2, ez = e.z - pz2; if (ex * ex + ez * ez < 0.7225) { p.hitSet.push(e); svDamageEnemy(e, p.dmg, p.col); } }
      if (p.dist >= p.maxD * 2) S.projectiles.splice(i, 1);
    }
  }
  // 적 스폰 (v9.3: 뱀서식 밀도 상승 + 주기적 웨이브)
  S.spawnT -= dt;
  if (S.spawnT <= 0) {
    /* v53 밸런스: 0:00~0:30 잔잔한 trickle → 0:45 이후 2마리씩, 3D 풀 상한(≈56) 안에서만 차오름
       v114(#57883): 0~60초 스폰 압박 완화 — 스폰 배율 0.80→1.00 램프(스폰 간격 +25%→0) */
    /* v127: 0~60초 완만 램프 — 스폰 간격 시작 +43%(0.70→1.00) · 2마리 전환 24→36초 · 3마리 48→72초 (초반 억까 0 · 빈 길 0) */
    const _spEarly = S.t < 60 ? (0.70 + 0.30 * (S.t / 60)) : 1;
    S.spawnT = Math.max(0.12, 0.55 / (S.cfg.spawnMul * _spEarly * (1 + S.t / 65)));
    const cnt = 1 + Math.floor(Math.min(2, S.t / 36));
    for (let k = 0; k < cnt; k++) {
      /* v127: 오프닝 0~12초는 가까이(8.5~12.5m) 스폰 — 첫 교전 3~4초(기존 7~8초 공백 제거), 이후 15~19.5m 원경 */
      const a = Math.random() * TAU, rr = S.t < 12 ? rnd(8.5, 12.5) : rnd(15, 19.5);
      const e = svSpawnEnemy(P.x + Math.cos(a) * rr, P.z + Math.sin(a) * rr, { elite: S.cfg.gimmick === 'elite' && S.t > 25 && Math.random() < 0.07 && svEliteAllowed(S) });
      if (e) e.x = clamp(e.x, -199, 199), e.z = clamp(e.z, -199, 199);
    }
  }
  S.waveT -= dt;
  if (S.waveT <= 0 && S.t > 9) {
    S.waveN++; S.waveT = Math.max(8, 16.5 - S.waveN * 0.7);
    let n = Math.min(16, 6 + Math.floor(S.waveN * 1.5) + Math.floor(S.stage / 4)); if (S.t < 60) n = Math.max(3, Math.round(n * 0.70)); /* v127: 초반 웨이브 수 -30% */ const a0 = Math.random() * TAU;
    for (let k = 0; k < n; k++) { const a = a0 + k * 0.42; const rr = 15.5 + (k % 3) * 0.8; const e = svSpawnEnemy(P.x + Math.cos(a) * rr, P.z + Math.sin(a) * rr, { elite: S.cfg.gimmick !== 'none' && Math.random() < 0.16 && svEliteAllowed(S) }); if (e) { e.x = clamp(e.x, -199, 199); e.z = clamp(e.z, -199, 199); } } // v10.8: z ±15.5 스테일 경계 → 월드 경계
    arcadeFloat('적 웨이브 ' + S.waveN + '!', '#ff9a7a', true); S.shake = Math.max(S.shake || 0, 0.2);
  }
  // 부서지는 양초·상자 (오라 안이거나 부딪히면 파괴 → 젬/코인/회복/자석)
  if (S.breakables) {
    const aw = S.weapons.find(q => q.id === 'aura');
    const auraR = aw ? SV_WEAPONS.aura.r[aw.lvl - 1] * (aw.evolved ? 1.45 : 1) * ((S.classMod && S.classMod.aura) || 1) : 0;
    const auraR2 = auraR > 0 ? auraR * auraR : 0;
    /* v164: 240개 소품 전수 매프레임 location·bob → 28m 밖은 그룹 hidden + 계산 스킵 (보이지 않는 서브트리 렌더 리스트 제외) */
    for (const b of S.breakables) { if (!b.alive) continue; const bdx = b.x - P.x, bdz = b.z - P.z; const d2 = bdx * bdx + bdz * bdz; const near = d2 < 784; if (b.grp.visible !== near) b.grp.visible = near; if (!near) continue; b.grp.position.y = Math.sin(S.t * 2 + b.ph) * 0.04; if (d2 < 0.9025 || (auraR2 > 0 && d2 < auraR2)) svBreak(b); }
  }
  // 보스 타이머 (v10.5: 3분 빠른 판 = 중간 보스 1:30 / 정규·무한 = 2분 주기 · v127: 정규·무한 첫 보스 4:00 → 2:00 로 주석과 일치)
  S.bossT -= dt;
  /* v88: 보스 직전 돌진 무리 경고 배너 + 포위 웨이브 */
  if (!S.boss && S.t > 18 && S.bossT <= 7 && S.bossT > 0 && !S.preBossWarned) { S.preBossWarned = true; svStartEvent({ kind: 'rush', text: '돌진 무리 경고!', sub: '곧 보스 등장 — 한쪽에서 무리가 밀려온다!' }, S); }
  if (S.bossT <= 0 && !S.boss) svSpawnBoss(S, { final: S.mode === 'quick' && (S.bossN + 1) >= 2 });
  // 적 행동 (역할별: 미니언·전사·로그 추격 / 마법사 원거리 사격 / 보스 거대 추격)
  for (const e of S.enemies) {
    if (!e.alive) continue; /* v10.8: 프레임 중 사망(부활 티켓 폭발·폭탄 연쇄)한 적은 즉시 행동 중단 */
    let dx = P.x - e.x, dz = P.z - e.z; const d = Math.hypot(dx, dz) || 1;
    const mx = dx / d, mz = dz / d;
    if (e.kx || e.kz) { e.x += e.kx * dt; e.z += e.kz * dt; const kd = Math.max(0, 1 - dt * SV_V177_KB_DECAY); e.kx *= kd; e.kz *= kd; if (Math.abs(e.kx) < 0.05) e.kx = 0; if (Math.abs(e.kz) < 0.05) e.kz = 0; } /* v177: 넉백 감쇠 dt×12 */
    const ranged = e.role === 'mage';
    if (ranged) {
      if (d > 6.4) { e.x += mx * e.spd * dt; e.z += mz * e.spd * dt; }
      else if (d < 4.2) { e.x -= mx * e.spd * 0.8 * dt; e.z -= mz * e.spd * 0.8 * dt; }
      e.shotCd -= dt;
      if (e.shotCd <= 0 && d < 11) {
        e.shotCd = 2.7 - Math.min(1.0, S.t / 120); e.atkT = 0.45;
        const sh = S.eshots.find(q => !q.alive); if (sh) { sh.alive = true; sh.mesh.visible = true; sh.x = e.x; sh.z = e.z; const sp = 6.2; sh.vx = mx * sp; sh.vz = mz * sp; sh.life = 2.4; sh.dmg = Math.round(e.dmg * 1.25); }
        if (e.pool) svPlay(e.pool, 'cast', 1.5, true);
        if (S.fx) S.fx.burst(e.x, 1.0, e.z, { color: 0xc58bff, count: 5, speed: 1.4, up: 1.0, size: 0.22, life: 0.3, tex: 'magic_01' });
      }
    } else {
      e.x += mx * e.spd * dt; e.z += mz * e.spd * dt;
    }
    e.x = clamp(e.x, -199, 199); e.z = clamp(e.z, -198, 198); // v10.8: z ±119 스테일 경계 → 플레이어 이동 한계 ±198 과 동일
    svCollide(e, e.boss ? 2.3 : 0.42); /* v10.10(?v=41): 적도 돌·기둥·비석을 통과하지 못함 */
    if (e.touchCd > 0) e.touchCd -= dt;
    if (e.golden) { if (d < 1.25) { e.touchCd = 0.5; svDamageEnemy(e, e.maxHp + 999, 0xffe066); } } /* v108: 황금 몹/보물 상자 몹은 접촉 시 자동 획득(피해 0) */
    else if (d < (e.boss ? 3.8 : 0.72) && e.touchCd <= 0 && !ranged) { e.touchCd = e.elite ? SV_ELITE_TOUCH_CD : 0.7; svDamagePlayer(svContactDmg(S, e)); if (e.boss) { e.x -= mx * 2.0; e.z -= mz * 2.0; } if (e.pool) { e.atkT = 0.4; svPlay(e.pool, 'atk', 1.6, true); } }
    if (e.atkT > 0) { e.atkT -= dt; if (e.atkT <= 0 && e.pool && !e.pool.dying) svPlay(e.pool, 'run', 0.9 + Math.min(0.6, e.spd * 0.12)); }
  }
  // 적 마법탄 이동 · 피격
  for (const sh of (S.eshots || [])) {
    if (!sh.alive) continue; sh.life -= dt; sh.x += sh.vx * dt; sh.z += sh.vz * dt; sh.mesh.position.set(sh.x, 0.85 + Math.sin(S.t * 8 + sh.x) * 0.08, sh.z);
    if (Math.hypot(P.x - sh.x, P.z - sh.z) < 0.72) { sh.alive = false; sh.mesh.visible = false; svDamagePlayer(sh.dmg || 9); if (S.fx) S.fx.burst(sh.x, 0.9, sh.z, { color: 0xc58bff, count: 8, speed: 2.2, up: 1.2, size: 0.24, life: 0.3, tex: 'star_01' }); continue; }
    if (sh.life <= 0 || Math.abs(sh.x) > 200 || Math.abs(sh.z) > 200) { sh.alive = false; sh.mesh.visible = false; } // v10.8: 20m 구형 경계 → 월드 경계
  }
  // 보물 상자 픽업/타이머
  if (S.chest) {
    S.chest.t -= dt; S.chestMesh.position.y = Math.sin(S.t * 3) * 0.08;
    if (Math.hypot(P.x - S.chest.x, P.z - S.chest.z) < 1.1) { S.paused = 'chest'; S.chestT0 = S.t; try { Sfx().casinoSpin && Sfx().casinoSpin(); } catch (e) {} }
    else if (S.chest.t <= 0) { S.chest = null; S.chestMesh.visible = false; }
  } else { S.chestT -= dt; if (S.chestT <= 0 && S.t > 20) { S.chestT = rnd(42, 58); const a = Math.random() * TAU, r = rnd(3, 8); spawnChestAt(clamp(P.x + Math.cos(a) * r, -196, 196), clamp(P.z + Math.sin(a) * r, -196, 196), false); } } // v10.8: z 상한 11 스테일 클램프 → ±196
  /* v108(#56344): 22~30초마다 돌발 보물 상자/황금 몹 1마리 스폰 · 반짝임 · 상자 몹 메시 추적 */
  if (S.bonusMobT == null) S.bonusMobT = rnd(22, 30);
  S.bonusMobT -= dt;
  if (S.bonusMobT <= 0) {
    let _hasGold = false; for (const e2 of S.enemies) if (e2.alive && e2.golden) { _hasGold = true; break; }
    if (_hasGold) S.bonusMobT = 3;
    else { const _gm = svSpawnBonusMob(S); S.bonusMobT = _gm ? rnd(22, 30) : 3; }
  }
  for (const e of S.enemies) {
    if (!e.alive || !e.golden) continue;
    e.lifeT = (e.lifeT || 0) + dt;
    if (e.lifeT > 40) { e.alive = false; if (S.bonusMob === e) S.bonusMob = null; if (S.bonusChestMesh) S.bonusChestMesh.visible = false; S.bonusMobT = rnd(22, 30); continue; }
    e.sparkT = (e.sparkT || 0) - dt;
    if (e.sparkT <= 0) { e.sparkT = 0.11; if (S.fx) S.fx.burst(e.x + rnd(-0.45, 0.45), 1.0 + rnd(0, 0.6), e.z + rnd(-0.45, 0.45), { color: 0xffe066, count: 1, speed: 0.5, up: 0.9, size: 0.24, life: 0.45, tex: 'star_01' }); }
  }
  if (S.bonusChestMesh) {
    const _bm = (S.bonusMob && S.bonusMob.alive && S.bonusMob.golden && S.bonusMob.bonusKind === 'chest') ? S.bonusMob : null;
    if (_bm) { S.bonusChestMesh.visible = true; S.bonusChestMesh.position.set(_bm.x, Math.abs(Math.sin(S.t * 6)) * 0.22 + 0.05, _bm.z); S.bonusChestMesh.rotation.y = Math.sin(S.t * 2.4) * 0.3; }
    else if (S.bonusChestMesh.visible) S.bonusChestMesh.visible = false;
  }
  // v10.5: 버프 음식 픽업 (황금 붕어빵 · 매운 구이 · 달빛 수프)
  if (S.foods && S.foods.length) {
    for (let i = S.foods.length - 1; i >= 0; i--) {
      const f = S.foods[i]; f.t += dt; const fdx = P.x - f.x, fdz = P.z - f.z, fd = Math.hypot(fdx, fdz);
      if (fd >= 0.001 && fd < 4.2) { f.x += fdx / fd * 6.5 * dt; f.z += fdz / fd * 6.5 * dt; }
      if (fd < 0.9) {
        if (f.kind === 'golden') { const carry = S.buffT > 0 && S.buffKind === 'golden' ? S.buffMul : 1; S.buffKind = 'golden'; S.buffMul = Math.max(1.3, carry); S.buffCd = 1; S.buffT = 18; S.healRegen = 0; S.buffName = '황금 붕어빵'; arcadeFloat('황금 붕어빵! 공격 +30%', '#ffe033', true); }
        else if (f.kind === 'spicy') { const carry = S.buffT > 0 && S.buffKind === 'golden' ? S.buffMul : 1; S.buffKind = 'spicy'; S.buffMul = carry; S.buffCd = 0.68; S.buffT = 14; S.buffName = '매운 구이'; arcadeFloat('매운 구이! 공격 속도 +32%', '#ff8a4c', true); }
        else if (f.kind === 'magnet') { /* v170(#70482·#70487): 필드 자석(진공) 아이템 — 화면 내·주변 보석 강하게 가속 흡입 */ svVacuumGems(S, { r: SV_MAG_VAC_R }); S.pickMagT = S.t; }
        else { const heal = Math.round(P.maxHp * 0.30); P.hp = Math.min(P.maxHp, P.hp + heal); S.buffName = '달빛 수프'; S.healRegen = 1.8; S.buffHealT = 10; arcadeFloat('달빛 수프! 치유 +' + heal, '#8fd3ff', true); }
        try { if (f.kind !== 'magnet') Sfx().jingleLevel && Sfx().jingleLevel(); } catch (e) {}
        if (f.kind !== 'magnet' && S.fx) { svShock144(S, f.x, f.z, { color: 0xffe9a8, r0: 0.3, r1: 2.6, life: 0.45 }); S.fx.burst(f.x, 0.9, f.z, { color: 0xffe9a8, count: 14, speed: 2.8, up: 2.2, size: 0.28, life: 0.5, tex: 'star_08' }); }
        S.foods.splice(i, 1);
      } else if (f.t > 24) S.foods.splice(i, 1);
    }
  }
  if (S.zaps && S.zaps.length) for (let i = S.zaps.length - 1; i >= 0; i--) { S.zaps[i].t -= dt; if (S.zaps[i].t <= 0) S.zaps.splice(i, 1); }
  if (S.buffHealT > 0) { S.buffHealT -= dt; P.hp = Math.min(P.maxHp, P.hp + (S.healRegen || 0) * dt); if (S.buffHealT <= 0) S.healRegen = 0; }
  // 젬 마그넷 (v98(#55494): pop-out 0.08s → ease-in 가속 → 흡수 직전 축소. 인스턴스 업로드 누락 수정으로 끊김·순간이동 제거)
  /* v148: Lv.1 자석 반경 정상화 — 2.3m 고정 → 기본 1.25m + 레벨업당 +0.075m(최대 +1.05m · Lv.15) + 패시브·상점 확장 */
  const mr = svMagnetR(S); S._magnetR = mr;
  /* v148: XP 젬 폭주 방지 — 근접 병합(1.1m) + 상한 초과분 접기(가치 보존) */
  S._gemMergeT = (S._gemMergeT == null ? 0 : S._gemMergeT) - dt;
  if (S._gemMergeT <= 0) { S._gemMergeT = svLowSpec(S) ? SV_GEM_MERGE_T_LOW : SV_GEM_MERGE_T_HIGH; try { svMergeGems(S); } catch (e) {} }
  S._lureT = Math.max(0, (S._lureT || 0) - dt); /* v80: 자석 스파클 라인 스로틀 */
  S._gemPitch = Math.max(0, (S._gemPitch || 0) - dt * 0.55); /* v98: 연속 획득 피치 램프 감쇠(1.0 → 1.45×) */
  for (let gi = 0; gi < S.gems.length; gi++) {
    const g = S.gems[gi]; if (!g.alive) continue;
    const dx = P.x - g.x, dz = P.z - g.z, d = Math.hypot(dx, dz) || 1;
    if (!g.pulled && d < mr) svPullGem(g, P);
    let pd = d;
    if (g.pulled) {
      if (!g.pullSt) svPullGem(g, P);
      if (g.pullSt === 1) {
        /* ① pop-out: 0.08초 동안 바깥으로 톡 튕긴 뒤 수렴 시작 */
        g.pullT -= dt; g.x += g.pvx * dt; g.z += g.pvz * dt;
        const dec = Math.max(0, 1 - dt * 9); g.pvx *= dec; g.pvz *= dec;
        if (g.pullT <= 0) { g.pullSt = 2; g.pspd = 0.6; }
      } else {
        /* ② ease-in 가속 곡선: 0.6m/s에서 출발해 거리 비례 가속(최대 22m/s) — 플레이어 현재 위치를 매 프레임 추종 */
        const ux = dx / d, uz = dz / d;
        /* v170(#70482·#70487): 진공(vac) 흡입은 시작 9m/s · 가속 34~84m/s² · 최고 34m/s / 일반 자석 반경은 기존 곡선 유지 */
        g.pspd = g.vac ? Math.min(SV_MAG_PULL_VMAX, (g.pspd || 0) + (34 + Math.min(50, d * 9)) * dt) : Math.min(22, (g.pspd || 0) + (16 + Math.min(26, d * 7)) * dt);
        if (!g.vac) g.pspd = Math.min(SV_V177_MAG_PULL_VMAX, g.pspd * SV_V177_MAG_PULL_K); /* v177: 일반 자석 흡입 ×1.5 · 최고 32m/s — 질질 끌리지 않고 쏙 */
        /* v80(§16): 젬이 플레이어로 빨려오는 동안 가늘은 스파클 라인(보석 색)이 몸 쪽으로 흐른다 — 65ms 간격 1개 */
        if (S.fx && S.fx.lure && S._lureT <= 0 && d > 0.9) { S._lureT = 0.065; S.fx.lure(g.x, 0.55, g.z, P.x, 0.7, P.z, { color: g.coin ? 0xffd84a : (g.v >= 5 ? 0xff5a6a : g.v >= 3 ? 0x4dffa0 : 0x7fd8ff), size: 0.22, life: 0.16, tex: 'spark_01' }); }
        const step = g.pspd * dt;
        if (step >= d) { g.x = P.x; g.z = P.z; } else { g.x += ux * step; g.z += uz * step; }
      }
      pd = Math.hypot(P.x - g.x, P.z - g.z);
    }
    if (pd < 0.55) {
      g.alive = false; (S._gemFree || (S._gemFree = [])).push(gi);
      const gain = Math.ceil(g.v * (1 + 0.15 * (S.passives.growth || 0)) * ((S.classMod && S.classMod.xp) || 1)); S.player.xp += gain; S.gemsGot++; S.gemStreak++; S.gemStreakT = 1.1;
      /* v10.10(?v=41): 금화 픽업 → 생존 골드 누산(+1/+2/+5) · 팝 스파클 */
      if (g.coin) { const cgd = g.cg ? g.cg : svCoinG(g.v); g.cg = 0; S.gold = (S.gold || 0) + cgd; D.game.arcade.survivalGold = (D.game.arcade.survivalGold || 0) + cgd; S.coinsGot = (S.coinsGot || 0) + 1; }
      /* v98(#55494): 흡입 완료 — 파티클 폭발 대신 합산 플래그(60ms에 스파클 1개, 풀 인스턴스) */
      S._pickFlash = Math.min(3, (S._pickFlash || 0) + 1); S._pickCol = g.coin ? 0xffd84a : (g.v >= 5 ? 0xff5a6a : g.v >= 3 ? 0x4dffa0 : 0x7fd8ff);
      g.pullSt = 0; g.pulled = false; g.vac = false;
      /* v98(#55494): 연속 획득 피치 램프 1.0 → 1.45× · 65ms 스로틀 — 효과음 폭주로 인한 메인스레드 멈춤 방지 */
      S._gemPitch = Math.min(1, (S._gemPitch || 0) + 0.1);
      { const _nw = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); if (!S._chimeT || _nw - S._chimeT >= 65) { S._chimeT = _nw; try { const _sem = Math.max(0, Math.min(6.6, 12 * Math.log2(1 + 0.45 * (S._gemPitch || 0)))); Sfx().gemChime && Sfx().gemChime(_sem); } catch (e) {} } }
      // 레벨업
      while (S.player.xp >= S.player.xpNeed) { S.player.xp -= S.player.xpNeed; S.player.lvl++; S.player.xpNeed = svXpNeed(S.player.lvl); S.player.maxHp += 10; S.player.hp = Math.min(S.player.maxHp, S.player.hp + (S.t < 60 ? 18 : 12)); S.draft = { cards: svDraftCards() }; S.paused = 'draft'; svLevelBurst(S); try { Sfx().levelup && Sfx().levelup(); } catch (e) {} break; } /* v114(#57883): 초반 레벨업 회복 +18 */
    }
  }
  // 플레이어 히어로(선택한 클래스) · 리드 펫 사이드킥 · 카메라 · FX
  if (S.hero) {
    const HG = S.hero.group; HG.position.set(P.x, 0, P.z); HG.rotation.y = P.face;
    const H = S.hero, lay = H._layer; const _atkT = S.atkAnimT || 0;
    if (_atkT > 0) {
      if (S.atkMove && lay && lay.on) {
        /* 달리는 중 레이어 공격: 하체는 계속 Running_A (이동/정지 전환 시 하체만 동기) */
        try { lay.setMove(P.moving, P.speed); } catch (e) {}
      } else if (!S.atkMove && P.moving && lay && lay.enter) {
        /* v59: 서서 공격하던 중 이동하기 시작 → 즉시 달리며 공격 레이어로 전환 (발이 멈추지 않게) */
        if (!svHeroLayeredAttack(S, S.heroCombo || 1, 0.36)) S.atkMove = false;
        S.atkAnimT = Math.max(_atkT, 0.2);
      } else if (!S.atkMove && P.moving) { H.play('Running_A', 1.05); }
    } else {
      if (P.moving) {
        if (lay && lay.on) svHeroRunUpper(S);
        else H.play('Running_A', 1.05);
      } else {
        H.play('Idle', 1);
      }
      S.atkMove = false;
      if (H._atkT) H._atkT = 0;
    }
    S.hero.update(dt);
  }
  if (S.pet) {
    const sideX = P.x + Math.cos(P.face) * 0.8 + 0.85 + Math.sin(S.t * 1.2) * 0.32, sideZ = P.z - Math.sin(P.face) * 0.8 - 0.6 + Math.cos(S.t * 1.0) * 0.32;
    if (!S.petPos) S.petPos = { x: sideX, z: sideZ };
    const lx = sideX - S.petPos.x, lz = sideZ - S.petPos.z, ld = Math.hypot(lx, lz);
    if (ld > 0.02) { const k = Math.min(ld, Math.max(3.2, P.speed * 0.72) * dt); S.petPos.x += lx / ld * k; S.petPos.z += lz / ld * k; }
    const smoving = ld > 0.2; const hop = smoving ? Math.abs(Math.sin(S.t * 11)) * 0.14 : Math.abs(Math.sin(S.t * 3)) * 0.05;
    S.pet.group.position.set(S.petPos.x, hop, S.petPos.z);
    if (smoving) S.pet.group.rotation.y += Math.atan2(Math.sin(Math.atan2(lx, lz) - S.pet.group.rotation.y), Math.cos(Math.atan2(lx, lz) - S.pet.group.rotation.y)) * Math.min(1, dt * 10);
    S.pet.setState(smoving ? 'run' : 'idle'); S.pet.update(dt);
    // 사이드킥 지원 공격: 가까운 적에게 작은 마법탄
    S.petCd = (S.petCd == null ? 1.0 : S.petCd) - dt;
    if (S.petCd <= 0) {
      let near = null, _nbd = 8.5 * 8.5; for (const e of S.enemies) { if (!e.alive) continue; const dx = e.x - P.x, dz = e.z - P.z; if (dx * dx + dz * dz >= 8.5 * 8.5) continue; const ex = e.x - S.petPos.x, ez = e.z - S.petPos.z; const d2 = ex * ex + ez * ez; if (d2 < _nbd) { _nbd = d2; near = e; } }
      if (near) {
        S.petCd = Math.max(0.55, 1.35 - S.player.lvl * 0.05); const sdmg = 2.5 + S.player.lvl * 2.2 + S.stage * 0.8;
        S.projectiles.push({ kind: 'bolt', x: S.petPos.x, z: S.petPos.z, tx: near.x, tz: near.z, target: near, spd: 15 * SV_V177_PROJ_K, dmg: sdmg, life: 1.4, col: (ELEM_COL[D.PETS[S.petKey || 'dog'].elem] || 0xffd45e), splash: 0 });
        S.pet.setState('attack', { restart: true }); if (S.fx) S.fx.burst(S.petPos.x, 0.7, S.petPos.z, { color: ELEM_COL[D.PETS[S.petKey || 'dog'].elem] || 0xffd45e, count: 4, speed: 1.4, up: 1.2, size: 0.18, life: 0.3 });
      } else S.petCd = 0.35;
    }
  }
  svUpdateAuraVisual();
  // 검기 슬래시 메시 수명 (성스러운 베기)
  if (S.slashes && S.slashes.length) {
    for (let i = S.slashes.length - 1; i >= 0; i--) {
      const q = S.slashes[i]; q.t += dt; const u = q.t / q.max;
      if (u >= 1) { try { S.scene.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); if (q.m2) { S.scene.remove(q.m2); q.m2.geometry.dispose(); q.m2.material.dispose(); } } catch (e) {} S.slashes.splice(i, 1); continue; }
      if (q.whip) { const fade = Math.max(0, 1 - u) * (1 - u * 0.35); q.m.material.opacity = 0.72 * fade; if (q.m2) q.m2.material.opacity = 0.42 * fade; q.m.scale.setScalar(0.9 + u * 0.16); if (q.m2) q.m2.scale.setScalar(0.9 + u * 0.16); }
      else { q.m.material.opacity = 0.9 * (1 - u * u); q.m.rotation.z += q.spin * dt * 5; q.m.scale.setScalar(0.82 + u * 0.3); }
    }
  }
  updateSurvivalCamera(dt);
  if (S.fx) S.fx.update(dt);
  svUpdateModels(dt);
  updateSurvivalInstances();
}
function svUpdateModels(dt){
  const S = AR.sv; if (!S.pool) return; const P = S.player; const t = S.t;
  const _lowM = svLowSpec(S); /* v148 저사양: 모델 애니메이션 격프레임 기준 26→16마리 · 0.033→0.045s */
  for (const p of S.pool) {
    if (!p.active) { if (p.group.visible) p.group.visible = false; continue; }
    if (p.dying) { p.dieT -= dt; if (p.dieT > 0) { p.group.position.y = Math.max(0, p.group.position.y - dt * 0.6); if (rush182Mobile()) { p._dieAcc = (p._dieAcc || 0) + dt; if (p._dieAcc >= SV_V183_MOBILE_MIXER_STEP) { p.mixer.update(p._dieAcc); p._dieAcc = 0; } } else p.mixer.update(dt); } else { p.dying = false; p.active = false; p.group.visible = false; p.group.position.y = 0; if (p._goldSnap) svRestorePoolTint(p); if (p.enemyRef) p.enemyRef.pool = null; } continue; }
    const e = p.enemyRef; if (!e || !e.alive) { p.active = false; p.group.visible = false; continue; }
    if (e.golden && e.bonusKind === 'chest') { if (p.group.visible) p.group.visible = false; continue; } /* v108: 보물 상자 몹은 3D 상자 메시(bonusChestMesh)로 표시 */
    /* v44 최적화: 화면 밖(>30m) 스켈레톤은 그리기/애니메이션 스킵 + 적이 많으면 애니메이션 30Hz 격프레임 갱신 */
    const _edx = e.x - P.x, _edz = e.z - P.z; const _far = (_edx * _edx + _edz * _edz) > (rush182Mobile() ? SV_V183_MOBILE_FAR2 : 900);
    if (p.group.visible === _far) p.group.visible = !_far;
    if (_far) { p._mdAcc = 0; continue; }
    const sc = e.elite ? 1.28 : (e.golden ? 1.26 : 1); /* boss 는 모델 자체 h 6.4m */
    p.group.position.set(e.x, 0, e.z);
    const scNow = e.role === 'bomber' ? sc * (1 + 0.09 * Math.sin(t * 13 + (e.ph || 0))) : (e.golden ? sc * (1 + 0.07 * Math.sin(t * 10 + (e.ph || 0))) : (e.role === 'boss' ? sc * (1 + 0.03 * Math.sin(t * 4)) : sc));
    if (Math.abs(p.group.scale.x - scNow) > 0.002) p.group.scale.setScalar(scNow);
    if (p.glowSp && (e.role === 'bomber' || e.role === 'boss' || e.role === 'mage')) p.glowSp.material.opacity = (e.role === 'boss' ? 0.6 : 0.45) + 0.3 * Math.sin(t * (e.role === 'bomber' ? 13 : 5) + (e.ph || 0));
    const face = Math.atan2(P.x - e.x, P.z - e.z); p.group.rotation.y = face;
    /* v164: 40마리 초과 혼잡 시 스킨 애니메이션 20Hz(0.05s)까지 상한 — 스켈레톤·본 행렬 갱신 비용 절감
       v183: 모바일은 적 수와 무관하게 10Hz(0.1s) 통일 — 44742 7fps(스킨 36·매 프레임 mixer) 대응 */
    { const _mi = sv183MobMixerStep(S, _lowM); if (_mi > 0) { p._mdAcc = (p._mdAcc || 0) + dt; if (p._mdAcc >= _mi) { p.mixer.update(p._mdAcc); p._mdAcc = 0; } } else { p.mixer.update(dt); } }
    if (p.flashT > 0) { p.flashT -= dt; if (p.flashT <= 0) { if (e.golden) { for (const mm of p.mats) if (mm.emissive) { mm.emissive.setHex(0xaa6a00); mm.emissiveIntensity = 1.1; } } else for (const mm of p.mats) if (mm.emissive) { mm.emissive.setHex(mm.userData.baseEmissive || 0); mm.emissiveIntensity = mm.userData.baseEmissiveI != null ? mm.userData.baseEmissiveI : 1; } } }
  }
  /* v185: 접지 그림자 — 몬스터 웨이브 히어로·펫·적을 InstancedMesh 1콜로 */
  if (S.contactSh) {
    try {
      const _cs = v185Scr(); let ci = 0; const _capC = RUSH_V185_CONTACT_MAX;
      for (const p of S.pool) { if (ci >= _capC) break; if (!p.active || p.dying || !p.group.visible) continue; const gp = p.group.position; const e = p.enemyRef; const sz = (e && e.role === 'boss') ? 4.2 : ((e && e.elite) ? 1.65 : ((e && e.role === 'brute') ? 1.95 : 1.3)) * (p.group.scale.x || 1); v185ContactAdd(_cs, S.contactSh, ci++, gp.x, gp.z, sz, 0.028); }
      if (S.hero && S.hero.group && ci < _capC) { const hp = S.hero.group.position; v185ContactAdd(_cs, S.contactSh, ci++, hp.x, hp.z, 1.55, 0.03); }
      if (S.pet && S.pet.group && ci < _capC) { const pp = S.pet.group.position; v185ContactAdd(_cs, S.contactSh, ci++, pp.x, pp.z, 0.95, 0.03); }
      if (S.contactSh.count !== ci) S.contactSh.count = ci;
      if (S.contactSh.visible !== (ci > 0)) S.contactSh.visible = ci > 0;
      if (ci > 0) S.contactSh.instanceMatrix.needsUpdate = true;
      S._contactN = ci;
    } catch (e) {}
  }
  // 직선 투사체(단검·화살) 비주얼
  if (S.projMesh) {
    const _sc = svScratch(); const m4 = _sc.m4, q4 = _sc.q4, p4 = _sc.p4, s4 = _sc.s4, e4 = _sc.e4, col = _sc.col; let pi = 0;
    for (const pr of S.projectiles) { if (pr.kind !== 'straight' || pi >= S.projCap) continue; /* v149: 얼음창·단검은 2D 아이콘 폐기 → CPL.V144VFX 3D 무기 배치가 그리므로 사각 발광 상자 생략 */ if (S._v149NoBox && (pr.sub === 'ice' || pr.sub === 'dagger')) continue; const ang = Math.atan2(pr.vx, pr.vz); e4.set(pr.sub === 'arrow' ? 0 : 0.6, ang, 0); q4.setFromEuler(e4); p4.set(pr.x, 0.95, pr.z); s4.set(pr.sub === 'arrow' ? 0.62 : 0.4, 0.48, pr.sub === 'arrow' ? 2.3 : 2.1); m4.compose(p4, q4, s4); S.projMesh.setMatrixAt(pi, m4); col.setHex(pr.col); try { S.projMesh.setColorAt(pi, col); } catch (er) {} pi++; }
    if (pi > 0 || S._projHad) { // v10.8: 직선 투사체가 없을 때는 인스턴스 갱신 스킵 (마지막 1회만 초기화)
      for (let k = pi; k < S.projCap; k++) { p4.set(0, -80, 0); q4.identity(); s4.set(1, 1, 1); m4.compose(p4, q4, s4); S.projMesh.setMatrixAt(k, m4); }
      S.projMesh.instanceMatrix.needsUpdate = true; if (pi > 0 && S.projMesh.instanceColor) S.projMesh.instanceColor.needsUpdate = true;
    }
    S._projHad = pi > 0;
  }
}
/* v183: 모바일 0.1s(10Hz) · 데스크톱은 기존 혼잡 상한(26마리↑ 0.033/0.045/0.05s) 그대로 */
function sv183MobMixerStep(S, _lowM){
  if (rush182Mobile()) return SV_V183_MOBILE_MIXER_STEP;
  if ((S._aliveCount || 0) > (_lowM ? 16 : 26)) return (S._aliveCount || 0) > 40 ? 0.05 : (_lowM ? 0.045 : 0.033);
  return 0;
}
let _svScr = null;
function svScratch(){ if (!_svScr) _svScr = { m4: new THREE.Matrix4(), q4: new THREE.Quaternion(), q4b: new THREE.Quaternion(), p4: new THREE.Vector3(), s4: new THREE.Vector3(), e4: new THREE.Euler(), col: new THREE.Color() }; return _svScr; } // v10.8: 프레임마다 new THREE.Vector3/Matrix4/Color 6개씩 생성하던 GC 쓰레기 제거 (모듈 스크래치 재사용)
/* v10.11(?v=42): 회전 성검 — 뱀서 King Bible 정석 비율(검 길이 0.79~1.03× 몸통 · 진화 1.25× · 궤도 2.05~2.95m)
   화려함은 크기가 아니라 개수·회전 속도·잔상 슬래시 아크·적중 스파크로. */
function svUpdateHoly(){
  const S = AR.sv; if (!S || !S.holySteel) return;
  const w = (S.weapons || []).find(q => q.id === 'holy'); const P = S.player;
  /* v44: 비진화 회전 성검은 King Bible 처럼 켜짐(onT)일 때만 궤도에 보인다 (꺼짐=rest 동안 숨김). 진화(천상의 대검)=상시 */
  const _holyOn = !!(w && (w.evolved || w.onT > 0));
  if (!w || !P || S.over || !_holyOn) {
    for (let i = 0; i < S.holySteel.length; i++) if (S.holySteel[i].group.visible) S.holySteel[i].group.visible = false;
    for (let i = 0; i < S.holyGold.length; i++) if (S.holyGold[i].group.visible) S.holyGold[i].group.visible = false;
    if (S.holyTrails) for (let i = 0; i < S.holyTrails.length; i++) if (S.holyTrails[i].visible) S.holyTrails[i].visible = false;
    if (S.holyRing) S.holyRing.visible = false;
    if (!(w && !S.over)) S.holyInfo = null;
    else { const _hi = S.holyInfo || (S.holyInfo = {}); _hi.count = 0; _hi.active = false; _hi.onT = +(w.onT || 0).toFixed(2); _hi.restT = +(w.restT || 0).toFixed(2); _hi.evolved = !!w.evolved; }
    return;
  }
  const def = SV_WEAPONS.holy;
  const hm = svHolyMetrics(w, S); const ev = hm.ev; const orbitR = hm.orbitR;
  if (S.holyPulse > 0) S.holyPulse = Math.max(0, S.holyPulse - 0.016);
  const pulse = 1 + (S.holyPulse || 0) * 0.08;
  const scale = hm.scale * pulse;
  const n = hm.n; const spd = hm.spd;
  const baseA = S.t * spd + (S.holyPhase || 0);
  const pool = ev ? S.holyGold : S.holySteel; const hide = ev ? S.holySteel : S.holyGold;
  for (let i = 0; i < hide.length; i++) if (hide[i].group.visible) hide[i].group.visible = false;
  for (let i = 0; i < pool.length; i++) {
    const q = pool[i];
    if (i >= n) { if (q.group.visible) q.group.visible = false; continue; }
    const a = baseA + i * (TAU / n);
    const R = orbitR * (1 + 0.03 * Math.sin(S.t * 3 + i));
    const g = q.group; g.visible = true;
    g.position.set(P.x + Math.cos(a) * R, 0.86 + Math.sin(S.t * 5 + i * 1.4) * 0.05, P.z + Math.sin(a) * R);
    g.rotation.set(0.06, -a, Math.sin(S.t * 4 + i) * 0.06);
    g.scale.setScalar(scale);
    if (S.holyTrails && S.holyTrails[i]) {
      const tm = S.holyTrails[i];
      /* v148 저사양: 성검 잔상 아크 격프레임 생략(i 홀수 숨김) */
      if (svLowSpec(S) && (i % 2)) { if (tm.visible) tm.visible = false; }
      else {
        tm.visible = true;
        tm.position.set(P.x, 0.82, P.z); tm.rotation.y = -a; tm.scale.setScalar(R);
        tm.material.color.setHex(ev ? 0xffd45e : 0xbfe8ff);
        tm.material.opacity = (ev ? 0.30 : 0.15) + (ev ? 0.07 : 0.04) * Math.sin(S.t * 8 + i * 1.3);
      }
    }
  }
  if (S.holyTrails) for (let i = n; i < S.holyTrails.length; i++) if (S.holyTrails[i].visible) S.holyTrails[i].visible = false;
  if (S.holyRing) {
    S.holyRing.visible = true; S.holyRing.position.set(P.x, 0.06, P.z); S.holyRing.scale.setScalar(orbitR);
    S.holyRing.material.color.setHex(ev ? 0xffd45e : 0x9fdcff); S.holyRing.material.opacity = (ev ? 0.16 : 0.09) + 0.03 * Math.sin(S.t * 7);
  }
  /* v164: 프레임마다 새 객체 + filter 배열 생성 제거 — 재사용 객체에 필드만 갱신 */
  { const _hi = S.holyInfo || (S.holyInfo = {}); let _tv = 0; if (S.holyTrails) for (let i = 0; i < S.holyTrails.length; i++) if (S.holyTrails[i].visible) _tv++;
    _hi.count = n; _hi.active = true; _hi.onT = +(w.onT || 0).toFixed(2); _hi.restT = +(w.restT || 0).toFixed(2); _hi.orbitR = +orbitR.toFixed(2); _hi.scale = +scale.toFixed(3); _hi.baseScale = +hm.scale.toFixed(3); _hi.len = +hm.len.toFixed(2); _hi.ratio = +(hm.len / SV_BODY_H).toFixed(2); _hi.range = +hm.range.toFixed(2); _hi.spin = +spd.toFixed(2); _hi.evolved = ev; _hi.gold = ev; _hi.trail = ev ? 'gold' : 'steel'; _hi.trailVis = _tv; _hi.x = +S.holySteel[0].group.position.x.toFixed(2); }
}

/* v44: 몬스터 웨이브! 핀치(두 손가락)·마우스 휠 줌 — 0.78×~1.35× (기본 1.08× 살짝 멀리), 부드러운 댐핑 */
function svBindZoom(){
  const el = W.renderer && W.renderer.domElement; if (!el || el.__svZoom44) return; el.__svZoom44 = true;
  const ptrs = new Map(); let pinch0 = 0, z0 = 1.08;
  el.addEventListener('pointerdown', (e) => { if (AR.active !== 'survival') return; if (e.pointerType === 'mouse') return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 2) { const a = Array.from(ptrs.values()); pinch0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); z0 = (AR.sv && AR.sv.zoomTarget) || 1.08; } }, { passive: true });
  el.addEventListener('pointermove', (e) => { if (AR.active !== 'survival' || !ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size >= 2 && pinch0 > 10) { const a = Array.from(ptrs.values()); const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); const S = AR.sv; if (S) { S.zoomTarget = clamp(z0 * (pinch0 / Math.max(10, d)), 0.78, 1.35); S.zoom = S.zoomTarget; } } }, { passive: true });
  const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  el.addEventListener('wheel', (e) => { if (AR.active !== 'survival') return; e.preventDefault(); const S = AR.sv; if (!S) return; const f = e.deltaY > 0 ? 1.08 : 1 / 1.08; S.zoomTarget = clamp((S.zoomTarget || 1.08) * f, 0.78, 1.35); S.zoom = S.zoomTarget; }, { passive: false });
}
function updateSurvivalCamera(dt){
  const S = AR.sv; const P = S.player; if (!P) return; const asp = (window.innerWidth / window.innerHeight) || 1; const portrait = asp < 0.85;
  const fov = portrait ? 56 : 48; if (S.cam.fov !== fov || S.cam.aspect !== asp) { S.cam.fov = fov; S.cam.aspect = asp; S.cam.updateProjectionMatrix(); } // v10.8: 해상도·회전 변경 시에만 투영행렬 갱신
  /* v44: 줌 — S.zoomCur(부드러운 댐핑) × 기본 거리, 0.78~1.35 클램프 */
  S.zoomCur = (S.zoomCur || 1.08) + ((S.zoomTarget || 1.08) - (S.zoomCur || 1.08)) * Math.min(1, (dt || 0.016) * 7.5);
  /* v51(기준표 §1): 보스 조우 시 카메라가 부드럽게 뒤로 빠져 거대 보스(6.4m) 전신 + 바닥 예고 링이 한 화면에 */
  const _bkWant = (S.boss && S.boss.alive) ? 1 : 0;
  S.bossCam = (S.bossCam || 0) + (_bkWant - (S.bossCam || 0)) * Math.min(1, (dt || 0.016) * 2.4);
  const _bc = S.bossCam || 0; const _B = (S.boss && S.boss.alive) ? S.boss : null;
  const dist = (portrait ? 21 : 17.5) * clamp(S.zoomCur || 1.08, 0.78, 1.35) * (1 + 0.88 * _bc);
  if (S.shake > 0) S.shake = Math.max(0, S.shake - 0.04);
  const shk = S.shake || 0; const sx = (Math.random() - 0.5) * shk * 1.4, sy = (Math.random() - 0.5) * shk * 1.0;
  const _mx = P.x + (_B ? (_B.x - P.x) * 0.48 * _bc : 0), _mz = P.z + (_B ? (_B.z - P.z) * 0.48 * _bc : 0);
  const _ck = 0.12 + 0.10 * _bc;
  S.cam.position.x = lerp(S.cam.position.x, _mx, _ck) + sx; S.cam.position.y = dist + sy; S.cam.position.z = lerp(S.cam.position.z, _mz + dist * 0.50, _ck) + sx * 0.5;
  S.cam.lookAt(_mx + sx * 0.4, 0, _mz);
}
function updateSurvivalInstances(){
  const S = AR.sv; if (!S.coinMesh || !S.gemTiers) return; const t = S.t;
  const P = S.player || { x: 0, z: 0 }; const dtG = Math.max(0, Math.min(0.05, t - (S._gspLastT != null ? S._gspLastT : t))); S._gspLastT = t;
  /* v164: 반딧불이 2D 스프라이트 56장 → InstancedMesh 1콜(3D 발광 오브) · 저사양은 절반 인원 + 3프레임에 1회 갱신 */
  if (S.fireflyInst && S.fireflyData) {
    const _lowF = svLowSpec(S);
    const _ft = (S._fTick = ((S._fTick || 0) + 1) % (_lowF ? 3 : 1));
    if (!_lowF || _ft === 0) {
      const _fs = svScratch(); const _fm = _fs.m4, _fp = _fs.p4, _fq = _fs.q4, _fsz = _fs.s4;
      const _off = S._ffOff || (S._ffOff = new THREE.Matrix4().makeTranslation(0, -60, 0));
      _fq.identity();
      for (let i = 0; i < S.fireflyData.length; i++) {
        const fd = S.fireflyData[i];
        if (_lowF && (i % 2)) { S.fireflyInst.setMatrixAt(i, _off); continue; }
        _fp.set(fd.bx + Math.sin(t * 0.5 + fd.ph) * 1.4, 1.4 + Math.sin(t * 0.9 + fd.ph) * 0.5, fd.bz + Math.cos(t * 0.4 + fd.ph * 1.3) * 1.4);
        _fsz.setScalar(fd.sc * (0.85 + 0.25 * Math.sin(t * 2.1 + fd.ph)));
        _fm.compose(_fp, _fq, _fsz); S.fireflyInst.setMatrixAt(i, _fm);
      }
      S.fireflyInst.instanceMatrix.needsUpdate = true;
    }
  }
  if (S.lanterns) for (let i = 0; i < S.lanterns.length; i++) S.lanterns[i].material.opacity = 0.5 + 0.16 * Math.sin(t * 4 + i * 1.3);
  const _sc = svScratch(); const m4 = _sc.m4, q4 = _sc.q4, p4 = _sc.p4, s4 = _sc.s4, e4 = _sc.e4, col = _sc.col; s4.set(1, 1, 1);
  /* v10.10(?v=41): 젬·금화는 카메라 정면 빌보드 스프라이트(파랑/초록/빨강 보석 3종 + 황금 코인) — 색·모양·크기 100% 분리 */
  const camQ = (S.cam && S.cam.quaternion) || null;
  const q4b = _sc.q4b || (_sc.q4b = new THREE.Quaternion());
  const offM4 = _sc.off4 || (_sc.off4 = new THREE.Matrix4().makeTranslation(0, -60, 0));
  const cnt = [0, 0, 0]; let coinsShown = 0;
  if (camQ) {
    for (let i = 0; i < S.gemCap; i++) {
      const g = S.gems[i]; if (!g || !g.alive) continue;
      const gv = g.v || 1; const bob = Math.abs(Math.sin(t * 4.6 + i * 1.7));
      if (g.coin) {
        /* 황금 코인 — 동그란 원형이 살짝 바운스·반짝이며 기울며 떠 있음 (보석은 길쭉한 마름모) */
        const csz = gv >= 5 ? 0.58 : gv >= 3 ? 0.52 : 0.44; /* v151(#66584): 코인 +10% — 잔디·돌바닥 위에서 더 또렷하게 */
        e4.set(0, 0, Math.sin(t * 2.6 + i * 0.9) * 0.16); q4b.setFromEuler(e4); q4.copy(camQ).multiply(q4b);
        let cs = csz * (0.97 + 0.06 * Math.sin(t * 9 + i * 1.3));
        if (g.pulled) { const _dd = Math.hypot(P.x - g.x, P.z - g.z); if (_dd < 1.1) cs *= 0.2 + 0.8 * Math.max(0, Math.min(1, (_dd - 0.25) / 0.85)); } /* v98(#55494): 흡수 직전 축소 */
        p4.set(g.x, 0.30 + bob * 0.24, g.z); s4.set(cs, cs, 1); m4.compose(p4, q4, s4);
        S.coinMesh.setMatrixAt(coinsShown++, m4);
        continue;
      }
      const tier = gv >= 5 ? 2 : gv >= 3 ? 1 : 0; const T = S.gemTiers[tier];
      e4.set(0, 0, Math.sin(t * 2.1 + i) * 0.10); q4b.setFromEuler(e4); q4.copy(camQ).multiply(q4b);
      let gs = 1 + 0.05 * Math.sin(t * 5.2 + i * 1.1);
      /* v98(#55494): 흡수 직전 자연스러운 축소(1 → 0.2) — 가까워질수록 작아지며 빨려든다 */
      if (g.pulled) { const _dd = Math.hypot(P.x - g.x, P.z - g.z); if (_dd < 1.1) gs *= 0.2 + 0.8 * Math.max(0, Math.min(1, (_dd - 0.25) / 0.85)); }
      p4.set(g.x, 0.32 + bob * 0.16, g.z); s4.set(T.w * gs, T.h * gs, 1); m4.compose(p4, q4, s4);
      T.mesh.setMatrixAt(cnt[tier]++, m4);
    }
  }
  const prevArr = S._shownArr || (S._shownArr = [0, 0, 0, 0]);
  for (let tt = 0; tt < 3; tt++) {
    const m = S.gemTiers[tt].mesh; const n = cnt[tt]; const pv = prevArr[tt] || 0;
    for (let k = n; k < pv; k++) m.setMatrixAt(k, offM4);
    /* v98(#55494): 개수가 그대로여도 위치가 바뀌면(자석 흡입) 반드시 GPU 업로드 — 예전엔 개수 변화 때만 올려 젬이 제자리에 멈춘 뒤 순간이동 */
    if (n !== pv || n > 0) { m.instanceMatrix.needsUpdate = true; prevArr[tt] = n; }
    S.gemTiers[tt].shown = n;
  }
  for (let k = coinsShown; k < (prevArr[3] || 0); k++) S.coinMesh.setMatrixAt(k, offM4);
  if (coinsShown !== prevArr[3] || coinsShown > 0) { S.coinMesh.instanceMatrix.needsUpdate = true; prevArr[3] = coinsShown; }
  S.coinsShown = coinsShown;
  S.gemsShown = { blue: cnt[0], green: cnt[1], red: cnt[2], coins: coinsShown };
  /* v98(#55494): 젬 획득 스파클 — 사전 할당 InstancedMesh(48) 풀. 픽업을 60ms 간격으로 합산 방출(보석 1개당 파티클 폭발 0·할당 0) */
  if (S.gspMesh && S.gsp) {
    S._gspEmitT = Math.max(0, (S._gspEmitT || 0) - dtG);
    if ((S._pickFlash || 0) > 0 && S._gspEmitT <= 0) {
      S._gspEmitT = 0.06; S._pickFlash--;
      const sp = S.gsp[S._gspNext % S.gspCap]; S._gspNext++;
      const _gc = S._pickCol || 0x7fd8ff;
      sp.active = true; sp.life = 0; sp.max = 0.24; sp.size = 0.20 + ((S._gspNext % 3) * 0.04);
      sp.x = P.x + rnd(-0.22, 0.22); sp.y = 0.62 + rnd(0, 0.22); sp.z = P.z + rnd(-0.22, 0.22);
      const _ga = Math.random() * TAU, _gsp = 1.0 + Math.random() * 0.9; sp.vx = Math.cos(_ga) * _gsp; sp.vz = Math.sin(_ga) * _gsp; sp.vy = 1.0 + Math.random() * 0.9;
      sp.r = ((_gc >> 16) & 255) / 255; sp.g = ((_gc >> 8) & 255) / 255; sp.b = (_gc & 255) / 255;
    }
    let gsn = 0;
    for (let i = 0; i < S.gspCap; i++) {
      const sp = S.gsp[i]; if (!sp.active) continue;
      sp.life += dtG; if (sp.life >= sp.max) { sp.active = false; continue; }
      const u = sp.life / sp.max;
      sp.x += sp.vx * dtG; sp.y += sp.vy * dtG; sp.z += sp.vz * dtG; sp.vy -= 3.2 * dtG;
      const sz = sp.size * (1.0 - u * 0.55);
      p4.set(sp.x, sp.y, sp.z); if (camQ) q4.copy(camQ); else q4.identity(); s4.set(sz, sz, 1); m4.compose(p4, q4, s4);
      S.gspMesh.setMatrixAt(gsn, m4); col.setRGB(sp.r, sp.g, sp.b); try { S.gspMesh.setColorAt(gsn, col); } catch (e) {}
      gsn++;
    }
    for (let k = gsn; k < (S._gspPrev || 0); k++) S.gspMesh.setMatrixAt(k, offM4);
    if (gsn !== (S._gspPrev || 0) || gsn > 0) { S.gspMesh.instanceMatrix.needsUpdate = true; if (S.gspMesh.instanceColor) S.gspMesh.instanceColor.needsUpdate = true; }
    S._gspPrev = gsn;
  }
  // v9.4: 무기 비주얼 — 폭발 화염구(운석) · 쌍도끼 부메랑(회전) · 달빛 오라 궤도 구슬
  if (S.boltPool) {
    let bi = 0;
    for (const pr of S.projectiles) { if (pr.kind !== 'bolt' || bi >= S.boltPool.length) continue; const q = S.boltPool[bi++]; q.g.visible = true; const pu = 1 + 0.14 * Math.sin(t * 24 + bi); q.g.position.set(pr.x, 0.95 + Math.sin(t * 10 + bi) * 0.06, pr.z); q.g.scale.setScalar(pu); q.shell.rotation.set(t * 7, t * 9, 0); q.core.material.color.setHex(pr.splash > 1.5 ? 0xffe9a0 : 0xfff0b8); }
    for (let k = bi; k < S.boltPool.length; k++) if (S.boltPool[k].g.visible) S.boltPool[k].g.visible = false;
  }
  if (S.axePool) {
    let ai = 0;
    for (const pr of S.projectiles) { if (pr.kind !== 'boom' || ai >= S.axePool.length) continue; const g2 = S.axePool[ai++]; g2.visible = true; const u = Math.min(1, pr.dist / Math.max(0.01, pr.maxD)); const arcY = Math.sin(u * Math.PI) * 1.35 + 0.45; g2.position.set(pr.x, arcY, pr.z); g2.rotation.set(t * 16 + ai, pr.ang + t * 9, t * 11); }
    for (let k = ai; k < S.axePool.length; k++) if (S.axePool[k].visible) S.axePool[k].visible = false;
  }
  if (S.spinOrbs) {
    const aw = (S.weapons || []).find(q => q.id === 'aura');
    if (aw) {
      const ar = (S.auraR || (SV_WEAPONS.aura.r[aw.lvl - 1] * (aw.evolved ? 1.6 : 1) * ((S.classMod && S.classMod.aura) || 1))) * 0.62; const P = S.player;
      for (let i = 0; i < S.spinOrbs.length; i++) { const orb = S.spinOrbs[i]; const show = i < 3 + (aw.evolved ? 2 : 0); orb.visible = show; if (!show) continue; const a = t * 1.9 + i * (TAU / 5); orb.position.set(P.x + Math.cos(a) * ar, 0.72 + Math.sin(t * 4 + i) * 0.14, P.z + Math.sin(a) * ar); orb.rotation.y = t * 3 + i; orb.scale.setScalar(aw.evolved ? 1.35 : 1); orb.material.color.setHex(aw.evolved ? 0xfff0b0 : 0x9fdcff); }
    } else for (const orb of S.spinOrbs) orb.visible = false;
  }
  svUpdateHoly(); /* v10.10(?v=41): 공전 3D 성검 위치·회전·진화 색상 */
  // 가호: enemyCap 상태용 alive 카운트
  S._aliveCount = 0; for (const e of S.enemies) if (e.alive) S._aliveCount++;
}

/* ================================================================ 디스패치 · 상태 */
/* v177 병렬3: 메인 루프가 dt 를 0.05s 로 자른 뒤 넘겨도(20fps 미만) 실제 경과 시간만큼 시뮬레이션을 따라가게 한다.
   호출 간 실시간(performance.now)이 dt 보다 길면 최대 RUSH_V177_CATCHUP_MAX(0.05s) 만큼 앞서 한 번 더 스텝한다
   (렌더는 마지막 한 번만 · 10fps 아래는 0.10s 상한으로 기어가지 않게 묶는다). */
function arcadeCatchupStep(kind, dt){
  const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
  if (!now) return 0;
  const same = (AR._v177CatchKind === kind);
  const prev = AR._v177CatchT || 0;
  AR._v177CatchT = now; AR._v177CatchKind = kind;
  if (!same || !prev) return 0;
  const real = (now - prev) / 1000;
  if (real > 0.16) { AR._v179CatchEma = 0; return 0; }   /* 렌더 공백(모달·일시정지) → EMA 초기화 후 보정 0 */
  if (!(real > 0.056)) return 0;
  /* v179 안전 가드(스파이럴 오브 데스 차단): 실프레임 간격 EMA 가 0.075s(≈13fps) 를 넘는 지속 저프레임이면
     dt 2배 보정 스텝을 건너뛴다 — 느린 기기에서 업데이트를 두 번 돌려 더 느려지는 악순환을 막는다.
     (16~20fps 구간의 정상 보정은 그대로 유지: 그 구간 EMA 0.056~0.072 < 0.075) */
  const _ema = AR._v179CatchEma ? (AR._v179CatchEma + (real - AR._v179CatchEma) * 0.3) : real;
  AR._v179CatchEma = _ema;
  if (_ema > 0.075) return 0;
  const extra = Math.min(RUSH_V177_CATCHUP_MAX, real - dt);
  return extra > 0.004 ? extra : 0;
}
W.updateArcade = function(dt, input){
  if (!AR.active || AR.paused) { AR._v177CatchT = 0; return; }
  /* v182: rAF 프레임 시간 실측 → 22ms 초과 누적 시 perfTier 0→1→2 자동 경량화(+쾄속 2.5s 지속 시 한 칸 회복) */
  { const _t0 = rush182Tier(); rush182PerfTick(); if (rush182Tier() !== _t0) { try { if (AR.rush) AR.rush._v173CullT = -9; } catch (e) {} } }
  /* v185: 모바일 미니게임 DPR — 등급별 상한(절약 1.0 · 자동 1.5 · 높음 2.0) + 35fps 미만에서만 한 단계 강등 */
  rush185DprTick();
  if (AR.active === 'rush') { const _in = input || { x: 0, z: 0 }; const _ex = arcadeCatchupStep('rush', dt); if (_ex > 0) updateRush(_ex, _in); updateRush(dt, _in); }
  else if (AR.active === 'petdoku') updatePetdoku(dt);
  else if (AR.active === 'survival') { const _in = input || { x: 0, z: 0 }; const _ex = arcadeCatchupStep('survival', dt); if (_ex > 0) updateSurvival(_ex, _in); updateSurvival(dt, _in); }
  else if (AR.active === 'match3') { AR.t += dt; if (W.updateMatch3) W.updateMatch3(dt); }
  else if (AR.active === 'suika') { AR.t += dt; if (W.updateSuika) W.updateSuika(dt); }
  else if (AR.active === 'mole') { AR.t += dt; if (W.updateMole) W.updateMole(dt); }
  AR.floats.forEach(f => f.t += dt); for (let i = AR.floats.length - 1; i >= 0; i--) if (AR.floats[i].t > 1.8) AR.floats.splice(i, 1);
  const _v185ShOn = (W.quality !== 'low' && W.quality !== 'ultra') && (!W.isMobile || rush185GfxProfile() === 'high');   /* v185: 높음은 모바일 실시간 그림자 허용(4Hz 경량) · 자동/절약은 접지 그림자로 대체 */
  if (AR.active === 'rush' && AR.rush.scene) { try { const rr = W.renderer; rr.outputEncoding = THREE.sRGBEncoding; rr.toneMapping = THREE.ACESFilmicToneMapping; rr.toneMappingExposure = (AR.rush.biome && AR.rush.biome.expo) || 1.06; /* v84: 바이옴별 노출 */ if (_v185ShOn && rr.shadowMap) { if (!rr.shadowMap.enabled) rr.shadowMap.enabled = true; arArcadeShadow(rr, W.quality); /* v153 병렬6: 매 프레임 autoUpdate=true 제거 → 모바일·low/ultra autoUpdate=false + 4Hz 1회성 갱신 */ } else if (rr.shadowMap && rr.shadowMap.enabled) { rr.shadowMap.enabled = false; /* v175 병렬5: 저사양(low/ultra) 그림자 OFF */ } } catch (e) {} W.renderer.render(AR.rush.scene, AR.rush.cam); }
  else if (AR.active === 'survival' && AR.sv.scene) { try { const rr = W.renderer; rr.outputEncoding = THREE.sRGBEncoding; rr.toneMapping = THREE.ACESFilmicToneMapping; rr.toneMappingExposure = 1.02; if (_v185ShOn && rr.shadowMap) { if (!rr.shadowMap.enabled) rr.shadowMap.enabled = true; arArcadeShadow(rr, W.quality); /* v153 병렬6: 매 프레임 autoUpdate=true 제거 → 모바일·low/ultra autoUpdate=false + 4Hz 1회성 갱신 */ } else if (rr.shadowMap && rr.shadowMap.enabled) { rr.shadowMap.enabled = false; /* v175 병렬5: 저사양(low/ultra) 그림자 OFF */ } } catch (e) {} W.renderer.render(AR.sv.scene, AR.sv.cam); }
};
W.arcadeHud = function(){
  const out = { active: AR.active, floats: AR.floats.map(f => ({ id: f.id || 0, text: f.text, color: f.color, big: f.big, t: +f.t.toFixed(2) })) };
  if (AR.active === 'rush' && AR.rush.cfg) {
    const R = AR.rush; out.rush = { squad: R.squadN, bestSquad: R.bestSquad, hpMax: Math.max(RUSH_SQUAD_FULL, R.bestSquad || 1), lv: R.lv || 1, wLv: R.wLv || 0, traveled: Math.round(R.traveled), length: R.cfg.length, progress: +clamp(R.traveled / R.cfg.length, 0, 1).toFixed(3), score: R.score, kills: R.kills, over: R.over, won: R.won, stage: R.stage, leaderScale: R.leader && R.leader.group ? +(+R.leader.group.scale.x).toFixed(3) : null, squadScale: (R.squadPool && R.squadPool[0] && R.squadPool[0].pet && R.squadPool[0].pet.group) ? +(+R.squadPool[0].pet.group.scale.x).toFixed(3) : null, squadVisible: (R.squadPool || []).filter(q => q.pet && q.pet.group && q.pet.group.visible).length, squadDrawn: R._squadDrawn || 0, boss: R.boss ? { hp: Math.round(R.boss.hp), maxHp: Math.round(R.boss.maxHp), phase: R.boss.phase || 1, warning: !!R.boss.warning, x: +(R.boss.x || 0).toFixed(2), z: +R.boss.z.toFixed(2), pat: R.boss.pat ? { type: R.boss.pat.type, phase: R.boss.pat.phase, t: +R.boss.pat.t.toFixed(2), tx: +(R.boss.pat.tx || 0).toFixed(2) } : null } : null, bombChain: R.bombSeqN || 0, dodgeCoins: R.dodgeCoins || 0, bossSpawned: R.bossSpawned, gates: R.gates.length, enemies: R.enemies.filter(e => e.alive).length, leaderKey: R.leaderKey || null, weapon: R.weapon || null, weaponName: R.weaponName || null, weaponTier: R.wTier || 1, evoN: R.evoN || 0, firepower: +rushFirepowerH(R).toFixed(1), bonusMult: R.bonusMult || 1, bonusCoins: R.bonusCoins || 0, revive: R.reviveLeft || 0, bonusActive: !!(R.bonus && R.bonus.active), press: !!R.press, wave: R.wave ? { id: R.wave.id, total: R.wave.total, left: R.wave.rows.filter(function(r){ return !r.resolved; }).length } : null, speedMul: +(R.speedMul || 0).toFixed(3), hazards: (R.hazards || []).length, redFlash: +(R.redFlash || 0).toFixed(2), invulnT: +(R.invulnT || 0).toFixed(2), biome: R.biome ? R.biome.key : null, biomeKo: R.biome ? R.biome.ko : null, od: { p: Math.min(100, Math.round(R.od || 0)), on: R.odT > 0, t: +Math.max(0, R.odT || 0).toFixed(2), dur: RUSH_OD_DUR, count: R.odCount || 0, coins: R.odCoins || 0 } };
  } else if (AR.active === 'petdoku' && AR.pd) {
    const p = AR.pd; out.petdoku = { stage: p.stage, n: p.n, grid: p.grid.slice(), regions: p.regions, mistakes: p.mistakes, hints: p.hints, time: +p.time.toFixed(1), done: p.done, won: p.won, stars: p.stars, par: p.par, solution: p.solution, lastReason: p.lastReason, cell: p.cell };
  } else if (AR.active === 'survival' && AR.sv.cfg) {
    const S = AR.sv; const P = S.player;
    /* v98(#55494): HUD 스냅샷 80ms 스로틀 + 상태 변화(일시정지·레벨업·상자·제안·종료) 시 즉시 갱신 — 프레임마다 거대 객체 재생성/GC 제거 */
    const _nowh = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const _hudStale = !S._hudSnap || S._hudPaused !== S.paused || S._hudLv !== S.levelups || S._hudXp !== P.xp || S._hudOver !== S.over || S._hudDraft !== (S.draft && S.draft.cards) || S._hudChest !== S.chest || S._hudOffer !== S.offer || (_nowh - (S._hudT || 0) >= 80);
    if (_hudStale) {
    S._hudT = _nowh; S._hudPaused = S.paused; S._hudLv = S.levelups; S._hudXp = P.xp; S._hudOver = S.over; S._hudDraft = S.draft && S.draft.cards; S._hudChest = S.chest; S._hudOffer = S.offer;
    out.survival = S._hudSnap = { map: S.map || 'forest', mapName: S.mapName || '속삭임 숲', chapter: S.chapter || null, chapterName: S.chapterName || null, chapterIdx: S.chapterIdx != null ? S.chapterIdx : null, chapterTag: S.chapterTag || (S.chapter && S.chapter.tag) || null, banner: S.banner ? { text: S.banner.text, sub: S.banner.sub, kind: S.banner.kind, t: +S.banner.t.toFixed(2), dur: S.banner.dur, idx: S.banner.idx != null ? S.banner.idx : null, col: S.banner.col || null } : null, events: (S.events || []).map(ev => ({ t: ev.t, kind: ev.kind, done: !!ev.done })), magnetFxT: +(S.magnetFxT || 0).toFixed(2), evoBanner: S.evoBanner ? { text: S.evoBanner.text, name: S.evoBanner.name, t: +S.evoBanner.t.toFixed(2), dur: S.evoBanner.dur, ult: !!S.evoBanner.ult, wid: S.evoBanner.wid || null } : null, t: +S.t.toFixed(1), limit: S.limit, mode: S.mode, survT: +(S.survT != null ? S.survT : S.t).toFixed(1), bossMode: !!(S.boss && S.boss.alive), timeUp: !!S.timeUp, stage: S.stage, hp: Math.max(0, Math.round(P.hp)), maxHp: Math.round(P.maxHp), lvl: P.lvl, xp: P.xp, xpNeed: P.xpNeed, kills: S.kills, levelups: S.levelups, gems: S.gemsGot, gemStreak: S.gemStreak, gold: S.gold || 0, goldTotal: D.game.arcade.survivalGold || 0, coinsGot: S.coinsGot || 0, chestReel: !!(S.paused === 'chest' && !S.chest), holy: S.holyInfo || null, gemsShown: S.gemsShown || null, colHit: S.colHit || 0, flat: true, fever: { p: Math.min(100, Math.round(S.fever || 0)), on: S.feverT > 0, t: +Math.max(0, S.feverT || 0).toFixed(2), dur: SV_FEVER_DUR, count: S.feverCount || 0 },
      weapons: S.weapons.map(w => ({ id: w.id, lvl: w.lvl, evolved: !!w.evolved, ko: w.evolved ? SV_WEAPONS[w.id].evo.name : SV_WEAPONS[w.id].ko })), passives: Object.assign({}, S.passives),
      paused: S.paused, draft: S.draft ? S.draft.cards : null, chest: S.chest ? { x: +S.chest.x.toFixed(1), z: +S.chest.z.toFixed(1), t: +S.chest.t.toFixed(1), jackpot: S.chest.jackpot } : null, lastChest: S.lastChest || null,
      offer: S.offer, boss: S.boss ? { hp: Math.max(0, Math.round(S.boss.hp)), maxHp: Math.round(S.boss.maxHp), final: !!S.boss.bossFinal, name: S.bossName || null } : null, bossFinal: !!S.bossFinal, bossCam: +(S.bossCam || 0).toFixed(2), bossDps: S.bossDps || null, bossSecs: S.bossSecs || null, bossBase: S.bossBase || null, bossLvl: S.bossLvl || null, sakuga: D.Sakuga ? D.Sakuga.effect.length : 0, foods: (S.foods || []).map(f => ({ kind: f.kind, x: +f.x.toFixed(1), z: +f.z.toFixed(1) })), buff: S.buffT > 0 ? { kind: S.buffKind, name: S.buffName, t: +S.buffT.toFixed(1) } : null, bossKills: S.bossKills, revived: S.revived, over: S.over, won: S.won, damageFlash: +S.damageFlash.toFixed(2),
      enemiesAlive: S.enemies.filter(e => e.alive).length, projectiles: S.projectiles.length, zones: S.fxZones.length, chestsOpened: S.chests, enemyCap: S.enemyCap, gemCap: S.gemCap, enemyInstances: S._aliveCount || 0, breaks: S.breaks || 0, breakablesLeft: S.breaksLeft != null ? S.breaksLeft : (S.breakables || []).filter(b => b.alive).length, waveN: S.waveN || 0, climax: S.climax ? { n: S.climax.n, t: +S.climax.t.toFixed(1), total: S.climax.total } : null, climaxN: S.climaxN || 0, climaxCleared: S.climaxCleared || 0, climaxLast: S.climaxLast || null, bonusMob: (S.bonusMob && S.bonusMob.alive) ? { kind: S.bonusMob.bonusKind || 'golden', hp: Math.max(0, Math.round(S.bonusMob.hp)), maxHp: S.bonusMob.maxHp, x: +S.bonusMob.x.toFixed(1), z: +S.bonusMob.z.toFixed(1) } : null, bonusMobsKilled: S.bonusMobsKilled || 0, bonusLast: S.bonusLog || null, hitstopT: +(S.hitstopT || 0).toFixed(2), cls: S.cls, starter: S.starter ? { cls: S.starter.cls, ko: S.starter.ko, weapon: S.starter.weapon, wname: S.starter.wname, bonus: S.starter.bonus } : null, crits: S.crits || 0, poolActive: (S.pool || []).filter(p => p.active).length, skeletonReady: !!W.ASSETS.monsterReady };
    }
    out.survival = S._hudSnap;
  } else if (AR.active === 'match3' && W.match3Hud) {
    out.match3 = W.match3Hud();
  } else if (AR.active === 'suika' && W.suikaHud) {
    out.suika = W.suikaHud();
  } else if (AR.active === 'mole' && W.moleHud) {
    out.mole = W.moleHud();
  }
  return out;
};
W.arcadeState = function(){
  return {
    active: AR.active, stage: AR.stage, mode: AR.mode, t: +AR.t.toFixed(2), paused: AR.paused, lastResult: AR.lastResult,
    hot: D.arcadeHotInfo(), master: { lv: D.game.arcade.master.lv, xp: D.game.arcade.master.xp, need: D.arcadeMasterNeed(D.game.arcade.master.lv), bonus: +D.arcadeMasterBonus().toFixed(2) },
    hud: W.arcadeHud(), rush: AR.active === 'rush' && AR.rush.cfg ? { squadN: AR.rush.squadN, bestSquad: AR.rush.bestSquad, traveled: AR.rush.traveled, length: AR.rush.cfg.length, speedMul: +(AR.rush.speedMul || 0).toFixed(3), progress: +(AR.rush.progress || 0).toFixed(3), scrollSpeed: +(AR.rush.scrollSpeed || 0).toFixed(2), kills: AR.rush.kills, score: AR.rush.score, weaponName: AR.rush.weaponName || null, hitstop: +(AR.rush.hitstop || 0).toFixed(3), bossWarnT: +(AR.rush.bossWarnT || 0).toFixed(2), barriersBroken: AR.rush.barriersBroken || 0, barrelsExploded: AR.rush.barrelsExploded || 0, bombsExploded: AR.rush.bombsExploded || 0, bombSeqN: AR.rush.bombSeqN || 0, dodgeCoins: AR.rush.dodgeCoins || 0, dodgeCount: AR.rush.dodgeCount || 0, bossPat: (AR.rush.boss && AR.rush.boss.pat) ? { type: AR.rush.boss.pat.type, phase: AR.rush.boss.pat.phase, t: +AR.rush.boss.pat.t.toFixed(2), tx: +(AR.rush.boss.pat.tx || 0).toFixed(2), x: +(AR.rush.boss.x || 0).toFixed(2), z: +AR.rush.boss.z.toFixed(2) } : null, planIdx: AR.rush.planIdx || 0, planTotal: (AR.rush.plan || []).length, gateTotal: AR.rush.gateTotal || 0, hazardTotal: AR.rush.hazardTotal || 0, hazards: (AR.rush.hazards || []).map(h => ({ kind: h.kind, x: +h.x.toFixed(2), z: +h.z.toFixed(1), halfW: +h.halfW.toFixed(2), hp: h.hp, maxHp: h.maxHp, alive: h.alive, passed: h.passed })), enemies: (function(){ var m = {}; var arr = []; AR.rush.enemies.forEach(e => { if (!e.alive) return; m[e.role] = (m[e.role] || 0) + 1; arr.push({ role: e.role, x: +e.x.toFixed(2), z: +e.z.toFixed(1), hp: e.hp, maxHp: e.maxHp, spd: +e.spd.toFixed(2), elite: !!e.elite, chargeT: +(e.chargeT || 0).toFixed(2), kb: +(e.kb || 0).toFixed(2) }); }); return arr; })(), enemyRoles: (function(){ var m = {}; AR.rush.enemies.forEach(e => { if (e.alive) m[e.role] = (m[e.role] || 0) + 1; }); return m; })(), gates: AR.rush.gates.map(g => ({ z: +g.z.toFixed(1), a: g.a, b: g.b, x1: g.x1, x2: g.x2, passed: g.passed, moving: !!g.moving, mx: +(g.mx || 0).toFixed(2), tag: g.tag || null })), bulletsAlive: AR.rush.bullets.filter(b => b.alive).length, weapon: AR.rush.weapon || null, bulletStreams: AR.rush.bulletStreams || 0, bulletOx: (function(){ const seen = {}; AR.rush.bullets.forEach(b => { if (b.alive) seen[(+b.ox).toFixed(2)] = 1; }); return Object.keys(seen).map(Number); })(), bulletKinds: (function(){ const m = {}; AR.rush.bullets.forEach(b => { if (b.alive) { const k = b.kind || 'orb'; m[k] = (m[k] || 0) + 1; } }); return m; })(), enemiesAlive: AR.rush.enemies.filter(e => e.alive).length, over: AR.rush.over, won: AR.rush.won, result: AR.rush.result, cam: AR.rush.cam.position.toArray().map(v => +v.toFixed(2)), instanced: { squad: (AR.rush.squadPool || []).filter(q => q.pet.group.visible).length, enemies: (AR.rush.epool || []).filter(q => q.active).length, bullets: AR.rush.bulletMesh ? AR.rush.bulletMesh.count : 0 }, boss: AR.rush.boss ? { hp: Math.round(AR.rush.boss.hp), maxHp: Math.round(AR.rush.boss.maxHp), phase: AR.rush.boss.phase || 1 } : null, biome: AR.rush.biome ? AR.rush.biome.key : null, biomeKo: AR.rush.biome ? AR.rush.biome.ko : null, od: { p: Math.min(100, Math.round(AR.rush.od || 0)), on: AR.rush.odT > 0, t: +Math.max(0, AR.rush.odT || 0).toFixed(2), count: AR.rush.odCount || 0, coins: AR.rush.odCoins || 0 }, bossCam: +(AR.rush.bossCam || 0).toFixed(2), bossDps: AR.rush.bossDps || null, bossSecs: AR.rush.bossSecs || null, leaderWeapon: (AR.rush.leader && AR.rush.leader._rushWKey) || null, shotPool: (AR.rush.shotPool || []).filter(q => q.grp && q.grp.visible).length, shotsAlive: (AR.rush.shots || []).filter(s => s.alive).length, redFlash: +(AR.rush.redFlash || 0).toFixed(2), invulnT: +(AR.rush.invulnT || 0).toFixed(2), enemiesByRole: (function(){ const m = {}; AR.rush.enemies.forEach(e => { if (e.alive) m[e.role] = (m[e.role] || 0) + 1; }); return m; })() } : null,
    petdoku: AR.pd ? { stage: AR.pd.stage, n: AR.pd.n, grid: AR.pd.grid.slice(), solution: AR.pd.solution, regions: AR.pd.regions, mistakes: AR.pd.mistakes, hints: AR.pd.hints, done: AR.pd.done, won: AR.pd.won, stars: AR.pd.stars, result: AR.pd.result } : null,
    survival: AR.sv.cfg ? { chapter: AR.sv.chapter || null, chapterName: AR.sv.chapterName || null, map: AR.sv.map || 'forest', mapName: AR.sv.mapName || '속삭임 숲', gold: AR.sv.gold || 0, goldTotal: D.game.arcade.survivalGold || 0, upgrades: Object.assign({}, D.game.arcade.svUpgrades || {}), extraProj: AR.sv.extraProj || 0, heroCls: AR.sv.heroCls, sidekick: AR.sv.petKey, classMod: AR.sv.classMod ? AR.sv.classMod.label : '', hasHero: !!AR.sv.hero, sidekickCd: AR.sv.petCd != null ? +AR.sv.petCd.toFixed(2) : null, stage: AR.sv.stage, mode: AR.sv.mode, limit: AR.sv.limit, t: +AR.sv.t.toFixed(1), survT: +(AR.sv.survT != null ? AR.sv.survT : AR.sv.t).toFixed(1), bossMode: !!(AR.sv.boss && AR.sv.boss.alive), timeUp: !!AR.sv.timeUp, paused: AR.sv.paused, lvl: AR.sv.player.lvl, hp: Math.round(AR.sv.player.hp), weapons: AR.sv.weapons.map(w => ({ id: w.id, lvl: w.lvl, evolved: !!w.evolved })), passives: Object.assign({}, AR.sv.passives), kills: AR.sv.kills, gems: AR.sv.gemsGot, levelups: AR.sv.levelups, draft: AR.sv.draft ? AR.sv.draft.cards : null, chest: AR.sv.chest, lastChest: AR.sv.lastChest || null, offer: AR.sv.offer, boss: AR.sv.boss ? { hp: Math.round(AR.sv.boss.hp), maxHp: Math.round(AR.sv.boss.maxHp) } : null, bossKills: AR.sv.bossKills, over: AR.sv.over, won: AR.sv.won, result: AR.sv.result, instances: { enemies: AR.sv._aliveCount || 0, gems: (AR.sv.gemsShown ? AR.sv.gemsShown.blue + AR.sv.gemsShown.green + AR.sv.gemsShown.red : 0), coins: AR.sv.coinsShown || 0, coinMesh: !!(AR.sv.coinMesh && AR.sv.coinMesh.isInstancedMesh), gemsShown: AR.sv.gemsShown || null, gemTiers: (AR.sv.gemTierMeshes || []).length, pool: (AR.sv.pool || []).filter(p => p.active).length }, cls: AR.sv.cls, starter: AR.sv.starter ? AR.sv.starter.wname : null, crits: AR.sv.crits || 0, coinsGot: AR.sv.coinsGot || 0, fever: { p: Math.min(100, Math.round(AR.sv.fever || 0)), on: AR.sv.feverT > 0, t: +Math.max(0, AR.sv.feverT || 0).toFixed(2), count: AR.sv.feverCount || 0 }, climax: AR.sv.climax ? { n: AR.sv.climax.n, t: +AR.sv.climax.t.toFixed(1) } : null, climaxN: AR.sv.climaxN || 0, climaxCleared: AR.sv.climaxCleared || 0, bonusMobsKilled: AR.sv.bonusMobsKilled || 0, bonusLast: AR.sv.bonusLog || null, hitstopT: +(AR.sv.hitstopT || 0).toFixed(2), chestReel: !!(AR.sv.paused === 'chest' && !AR.sv.chest), holy: AR.sv.holyInfo || null, gemsShown: AR.sv.gemsShown || null, colHit: AR.sv.colHit || 0, colliders: (function(){ const k = {}; (AR.sv.cols || []).forEach(c => { k[c.kind] = (k[c.kind] || 0) + 1; }); return { total: (AR.sv.cols || []).length, kinds: k }; })() } : null,
    match3: AR.active === 'match3' && W.match3State ? W.match3State() : null,
    suika: W.suikaState ? W.suikaState() : null,
    mole: W.moleState ? W.moleState() : null
  };
};


/* 테스트/검증용 디버그 훅 */
W.arcadeDebug = {
  svLevelUp(){ const S = AR.sv; if (!S || S.paused || S.over) return null; S.player.lvl++; S.player.xpNeed = svXpNeed(S.player.lvl); S.draft = { cards: svDraftCards() }; S.paused = 'draft'; svLevelBurst(S); return { lvl: S.player.lvl, cards: S.draft.cards }; },
  svGrantWeapon(id){ const S = AR.sv; if (!S || !SV_WEAPONS[id]) return null; const w = S.weapons.find(q => q.id === id); if (w) { if (w.lvl < 3) w.lvl++; } else if (S.weapons.length < S.weaponSlots) S.weapons.push({ id, lvl: 1, evolved: false, cdT: 0.1 }); updateSurvivalAura(); return S.weapons.map(q => ({ id: q.id, lvl: q.lvl, evolved: q.evolved })); },
  svGrantPassive(id){ const S = AR.sv; if (!S || !SV_PASSIVES[id]) return null; S.passives[id] = Math.min(svPassiveMax(id), (S.passives[id] || 0) + 1); if (id === 'hawk' || id === 'magnet') S.player.magnet = true; if (id === 'magnet') { svVacuumGems(S, { all: true }); } return Object.assign({}, S.passives); },
  svForceBoss(which){ const S = AR.sv; if (!S) return null; S.bossT = 0.05; S.bossN = which === 'final' ? 1 : 0; return true; },
  svDropFood(kind){ const S = AR.sv; if (!S) return null; S.foods = S.foods || []; S.foods.push({ kind: kind || 'golden', x: S.player.x + 1.2, z: S.player.z, t: 0 }); return S.foods.length; },
  svSetTime(t){ const S = AR.sv; if (!S) return null; S.t = t; return S.t; },
  svAddXp(n){ const S = AR.sv; if (!S) return null; S.player.xp += n; return S.player.xp; },
  svSpawnChest(){ const S = AR.sv; if (!S || S.over) return null; spawnChestAt(S.player.x + 0.4, S.player.z + 0.4, true); return { x: S.chest.x, z: S.chest.z, jackpot: S.chest.jackpot }; },
  svSetT(t){ const S = AR.sv; if (S) S.t = t; return S.t; },
  svForceEvent(kind){ const S = AR.sv; if (!S) return null; const ev = (S.events || []).find(q => q.kind === kind) || { t: 0, kind: kind, text: kind === 'rush' ? '돌진 웨이브!' : '포위 웨이브!', sub: '테스트' }; ev.done = true; svStartEvent(ev, S); return { banner: S.banner, alive: S.enemies.filter(e => e.alive).length }; },
  svSpawnAt(role, dx, dz, opt){ const S = AR.sv; if (!S || S.over) return null; const o = Object.assign({ role: role || 'minion' }, opt || {}); const e = svSpawnEnemy(S.player.x + (dx || 0), S.player.z + (dz || 0), o); return e ? { role: e.role, hp: e.hp, maxHp: e.maxHp, x: +e.x.toFixed(2), z: +e.z.toFixed(2) } : null; },
  svXpTable(n){ const out = []; let acc = 0; for (let L = 1; L <= (n || 16); L++) { const need = svXpNeed(L); acc += need; out.push({ lvl: L, need: need, cum: acc }); } return out; },
  svMagnetTest(n){ const S = AR.sv; if (!S) return null; const want = n || 8; for (let i = 0; i < want; i++) { let g = svAllocGem(S); if (!g) break; g.alive = true; g.x = S.player.x + 2.5 + i * 0.25; g.z = S.player.z + 0.5; g.v = 1; g.coin = false; g.ci = 0; g.pulled = false; g.pullSt = 0; g.pvx = 0; g.pvz = 0; g.pspd = 0; } const c = svVacuumGems(S, { all: true }); svMagnetCleanup(S, c); return { swept: c, fxT: S.magnetFxT }; },
  svGod(on){ const S = AR.sv; if (S) S.player.god = !!on; return !!on; },
  /* v51: 보스 교전 시간 실측용 — 레벨업 드래프트 자동 선택하며 updateSurvival 직접 스텝 */
  svBossSim(maxSec){ const S = AR.sv; if (!S || !S.boss) return null; const dt = 0.016; let t = 0, picked = 0; const b0 = { hp: Math.round(S.boss.hp), maxHp: Math.round(S.boss.maxHp) };
    while (S.boss && S.boss.alive && !S.over && t < (maxSec || 90)) {
      if (S.paused === 'draft') { W.arcadeDraftPick(0); picked++; }
      else if (S.paused === 'chest') { W.arcadeChestSpin(); W.arcadeChestClose(); }
      else if (S.paused) break;
      const P = S.player, B = S.boss; const dx = B.x - P.x, dz = B.z - P.z, dd = Math.hypot(dx, dz) || 1;
      const inp = dd > 2.0 ? { x: dx / dd, z: dz / dd } : { x: 0, z: 0 };
      updateSurvival(dt, inp); t += dt;
    }
    return { secs: +t.toFixed(2), dead: !(S.boss && S.boss.alive), hp: S.boss ? Math.round(S.boss.hp) : 0, maxHp: S.boss ? Math.round(S.boss.maxHp) : 0, lvl: S.player.lvl, picked: picked, b0: b0 };
  },
  svZoom(z){ const S = AR.sv; if (!S) return null; if (z != null) { S.zoomTarget = clamp(z, 0.78, 1.35); S.zoom = S.zoomTarget; } return { zoom: +S.zoom.toFixed(3), target: +S.zoomTarget.toFixed(3), cur: +S.zoomCur.toFixed(3), dist: +(S.cam.position.y).toFixed(2) }; },
  svZoomInfo(){ const S = AR.sv; if (!S) return null; return { zoom: +(S.zoom || 1.08).toFixed(3), target: +(S.zoomTarget || 1.08).toFixed(3), cur: +(S.zoomCur || 1.08).toFixed(3), camY: +S.cam.position.y.toFixed(2), camDistBase: (window.innerWidth / window.innerHeight) < 0.85 ? 21 : 17.5 }; },
  svStep(n, dt, ix, iz){ const S = AR.sv; if (!S || !S.cfg) return null; dt = dt || 0.016; for (var i = 0; i < (n || 1); i++) { if (S.paused || S.over) break; updateSurvival(dt, { x: ix || 0, z: iz || 0 }); } return { t: +S.t.toFixed(2), lvl: S.player.lvl, kills: S.kills, paused: S.paused }; },
  svKills(){ const S = AR.sv; if (!S) return 0; let n = 0; for (const e of S.enemies) if (e.alive) { svDamageEnemy(e, 99999, 0xffffff); n++; } return n; },
  /* v10.10(?v=41): 파랑(v1)·초록(v3)·빨강(v5) 보석 + 황금 코인(v1/v3/v5)을 골고루 흩뿌림 */
  svAddGems(n){ const S = AR.sv; if (!S) return 0; const mix = [['coin', 1], ['coin', 3], ['gem', 1], ['gem', 3], ['gem', 5], ['coin', 5]]; for (let i = 0; i < n; i++) { const g = svAllocGem(S); if (g) { const mx = mix[i % mix.length]; g.alive = true; g.x = S.player.x + ((i % 6) - 2.5) * 0.95 + rnd(-0.18, 0.18); g.z = S.player.z - 3.0 - Math.floor(i / 6) * 0.78 + rnd(-0.12, 0.12); g.v = mx[1]; g.coin = mx[0] === 'coin'; g.ci = g.coin ? -1 : (g.v >= 5 ? 2 : g.v >= 3 ? 1 : 0); g.pulled = false; g.pullSt = 0; g.pvx = 0; g.pvz = 0; g.pspd = 0; } } return S.gems.length; },
  /* v10.10(?v=41): 지형 충돌 검증 훅 — 충돌체 목록 · 가장 가까운 충돌체 · 충돌 보정 프로브 · 순간이동 */
  svSetMap(key){ const S = AR.sv; if (!S || !S.scene) return null; const r = svApplyTheme(key); return { map: r, mapName: S.mapName }; },
  svMapInfo(){ const S = AR.sv; if (!S || !S.scene) return null; return { map: S.map || null, mapName: S.mapName || null, forestVisible: !!(S.themeForest && S.themeForest.trunks && S.themeForest.trunks.visible), desertVisible: !!(S.themeDesert && S.themeDesert.visible), ruinsVisible: !!(S.themeRuins && S.themeRuins.visible), fog: S.scene.fog ? '#' + S.scene.fog.color.getHexString() : null, bg: S.scene.background ? '#' + S.scene.background.getHexString() : null, floorMap: (S.themeFloor && S.themeFloor.material.map) ? (S.themeFloor.material.map === W.tex.svSandV46 ? 'sand' : S.themeFloor.material.map === W.tex.svRuinV46 ? 'ruin' : 'moss') : null, plazaMap: (S.themePlaza && S.themePlaza.material.map && W.tex.svPlazaV48) ? (S.themePlaza.material.map === W.tex.svPlazaV48.desert ? 'desert' : S.themePlaza.material.map === W.tex.svPlazaV48.ruins ? 'ruins' : S.themePlaza.material.map === W.tex.svPlazaV48.forest ? 'forest' : 'other') : null, pathMap: (S.themePathMat && S.themePathMat.map && W.tex.svPathV48) ? (S.themePathMat.map === W.tex.svPathV48.desert ? 'desert' : S.themePathMat.map === W.tex.svPathV48.ruins ? 'ruins' : S.themePathMat.map === W.tex.svPathV48.forest ? 'forest' : 'other') : null, cactusGeo: (S.themeCactus && S.themeCactus.geometry) ? { verts: S.themeCactus.geometry.attributes.position.count, hasColor: !!S.themeCactus.geometry.attributes.color, inst: S.themeCactus.count } : null, dirColor: S.themeLights ? '#' + S.themeLights.dir.color.getHexString() : null }; },
  svColliders(){ const S = AR.sv; if (!S || !S.cols) return null; const kinds = {}; S.cols.forEach(c => { kinds[c.kind] = (kinds[c.kind] || 0) + 1; }); return { total: S.cols.length, kinds: kinds, cell: S.colCell || 0 }; },
  svNearestCollider(kind){ const S = AR.sv; if (!S || !S.cols) return null; const P = S.player; let best = null, bd = 1e9; S.cols.forEach((c, i) => { if (kind && c.kind !== kind) return; const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd) { bd = d; best = { i: i, x: +c.x.toFixed(2), z: +c.z.toFixed(2), r: +c.r.toFixed(2), kind: c.kind, dist: +d.toFixed(2) }; } }); return best; },
  svColliderAt(kind, idx){ const S = AR.sv; if (!S || !S.cols) return null; let n = 0; let pick = null; for (let i = 0; i < S.cols.length; i++) { const c = S.cols[i]; if (kind && c.kind !== kind) continue; if (n === (idx || 0)) { pick = c; break; } n++; } if (!pick) return null; return { x: +pick.x.toFixed(2), z: +pick.z.toFixed(2), r: +pick.r.toFixed(2), kind: pick.kind }; },
  svTeleport(x, z){ const S = AR.sv; if (!S || !S.player) return null; S.player.x = x; S.player.z = z; S.player.moving = false; return { x: S.player.x, z: S.player.z }; },
  svCollideProbe(x, z, rad){ const S = AR.sv; if (!S) return null; const e = { x: x, z: z }; const hit = svCollide(e, rad == null ? 0.42 : rad); return { x: +e.x.toFixed(3), z: +e.z.toFixed(3), hit: hit }; },
  svInstantEvolve(id){ const S = AR.sv; if (!S) return null; const w = S.weapons.find(q => q.id === (id || 'holy')); if (!w || !SV_WEAPONS[w.id].evo) return null; w.lvl = 3; w.evolved = true; S.evoFxT = 1.0; updateSurvivalAura(); return { id: w.id, lvl: w.lvl, evolved: w.evolved }; },
  rushGod(on){ const R = AR.rush; if (R) R.god = !!on; return !!on; },
  svForceFever(){ const S = AR.sv; if (!S) return null; svStartFever(S); return { on: S.feverT > 0, t: S.feverT, count: S.feverCount }; },
  svSetFever(p){ const S = AR.sv; if (!S) return null; if (S.feverT <= 0) { S.fever = Math.max(0, Math.min(100, p == null ? 100 : p)); if (S.fever >= 100) svStartFever(S); } return { p: S.fever, on: S.feverT > 0 }; },
  rushForceOd(){ const R = AR.rush; if (!R) return null; rushStartOd(R); return { on: R.odT > 0, t: R.odT, count: R.odCount }; },
  rushSetOd(p){ const R = AR.rush; if (!R) return null; if (R.odT <= 0) { R.od = Math.max(0, Math.min(100, p == null ? 100 : p)); if (R.od >= 100) rushStartOd(R); } return { p: R.od, on: R.odT > 0 }; },
  rushTravel(frac){ const R = AR.rush; if (!R || !R.cfg) return 0; R.traveled = R.cfg.length * frac; return R.traveled; },
  /* v10.11(?v=42) 러시 검증·스크린샷용 결정적 스텝/강제 스폰 훅 */
  rushStep(n, dt, ix){ const R = AR.rush; if (!R || !R.cfg) return null; dt = dt || 0.016; var inp = { x: ix || 0, z: 0 }; for (var i = 0; i < (n || 1); i++) { if (R.over) break; updateRush(dt, inp); } return { t: +R.t.toFixed(2), traveled: +R.traveled.toFixed(1), squadN: R.squadN, enemies: R.enemies.filter(e => e.alive).length, kills: R.kills, over: R.over, won: R.won }; },
  rushSetTravel(d){ const R = AR.rush; if (!R) return 0; R.traveled = d; return R.traveled; },
  rushSetWeapon(wid){ const R = AR.rush; if (!R) return null; R.weapon = (wid && RUSH_WEAPONS[wid]) ? wid : 'dagger'; R.wTier = rushWeaponTier(R.weapon); R.weaponName = RUSH_WEAPONS[R.weapon] ? RUSH_WEAPONS[R.weapon].ko : null; R.wLv = 0; try { rushApplyWeaponLook(); } catch (e) {} try { rush143HudSync(R, true); } catch (e) {} return R.weapon; },
  rushCastShot(px, pz){ const R = AR.rush; if (!R) return null; const arr = R.shots || (R.shots = []); let sh = arr.find(q => !q.alive); if (!sh) { sh = { alive: false, x: 0, z: 0, tx: 0, tz: 0, t: 0, steal: 2 }; arr.push(sh); } sh.alive = true; sh.t = 0; sh.x = px != null ? px : R.squadX; sh.z = pz != null ? pz : -8; sh.tx = R.squadX; sh.tz = 0.3; sh.steal = 2; sh.hitR = 0.7; sh.dirX = 0; sh.dirZ = 1; return { x: sh.x, z: sh.z, tx: sh.tx }; },
  rushBossSim(maxSec){ const R = AR.rush; if (!R || !R.boss) return null; const dt = 0.016; let t = 0; const b0 = { hp: Math.round(R.boss.hp), maxHp: Math.round(R.boss.maxHp) }; while (R.boss && R.boss.alive && !R.over && t < (maxSec || 60)) { R.squadN = Math.max(R.squadN, 12); updateRush(dt, { x: 0, z: 0 }); t += dt; } return { secs: +t.toFixed(2), dead: !(R.boss && R.boss.alive), b0: b0 }; },
  rushSetX(x){ const R = AR.rush; if (!R) return null; R.targetX = x; R.squadX = x; return R.squadX; },
  rushSpawnGate(kind, moving){ const R = AR.rush; if (!R || !R.cfg) return null; spawnGateRow({ s: R.traveled, type: 'gate', kind: kind || 'classic', moving: !!moving }); var g = R.gates[R.gates.length - 1]; g.z = -22; g.group.position.z = -22; return { tag: g.tag, a: g.a, b: g.b, moving: g.moving }; },
  rushSpawnHazard(kind){ const R = AR.rush; if (!R || !R.cfg) return null; spawnHazardRow({ s: R.traveled, type: 'hazard', kind: kind || 'barrel' }); var hs = R.hazards.slice(-3); hs.forEach(h => { h.z = -20; h.group.position.z = -20; }); return hs.map(h => ({ kind: h.kind, x: +h.x.toFixed(2), halfW: +h.halfW.toFixed(2), hp: h.hp })); },
  rushClearHazards(){ const R = AR.rush; if (!R) return 0; (R.hazards || []).forEach(h => disposeHazard(h)); R.hazards = []; return 0; },
  rushDumpHazards(){ const R = AR.rush; if (!R || !R.hazards) return []; return R.hazards.map(h => ({ kind: h.kind, bomb: !!h.bomb, x: +h.x.toFixed(2), z: +h.z.toFixed(1), halfLen: h.halfLen != null ? +h.halfLen.toFixed(2) : null, hp: h.hp != null ? Math.round(h.hp) : null, maxHp: h.maxHp || null, reward: h.reward || null, alive: h.alive })); },
  rushDetonateBomb(idx){ const R = AR.rush; if (!R) return null; let n = 0; for (const h of R.hazards) { if (h.kind === 'oak' && h.bomb && h.alive) { if (n === (idx || 0)) { const before = { kills: R.kills, score: R.score, combo: R.combo, coins: R.bombCoins || 0 }; detonateBombBarrel(h); return { before: before, after: { kills: R.kills, score: R.score, combo: R.combo, coins: R.bombCoins || 0 }, bombs: R.bombsExploded || 0 }; } n++; } } return false; },
  rushGrowState(){
    const R = AR.rush; if (!R) return [];
    const out = [];
    R.gates.forEach(function(g, gi){
      g.panes.forEach(function(pg, k){
        const o = pg.obj; if (o.kind !== 'grow') return;
        const p = clamp((o.charge || 0) / Math.max(1, o.need), 0, 1);
        const cv = o.flipped ? (o.gain != null ? o.gain : o.val + 1) : Math.round(-o.val + p * (2 * o.val + 1));
        out.push({ gi: gi, pane: k, val: o.val, gain: o.gain, charge: o.charge, need: o.need, flipped: !!o.flipped, z: +g.z.toFixed(1), wall: (g.wallMats && g.wallMats[k]) ? ('#' + g.wallMats[k].color.getHexString()) : null, txt: (cv > 0 ? '+' + cv : String(cv)) });
      });
    });
    return out;
  },
  rushBombs(){ const R = AR.rush; if (!R) return 0; return (R.hazards || []).filter(h => h.kind === 'oak' && h.bomb && h.alive).length; },
  rushSpawnBombRow(n){ const R = AR.rush; if (!R || !R.cfg) return null; spawnBarrelRow({ kind: 'barrel', bomb: true, A: (R.traveled || 0) + 20 }); const hs = R.hazards.slice(-(n || 3)); hs.forEach(h => { h.z = -20; h.group.position.z = -20; }); return hs.map(h => ({ kind: h.kind, bomb: !!h.bomb, x: +h.x.toFixed(2), hp: h.hp })); },
  rushCoins(){ const R = AR.rush; if (!R || !R.coinPool) return 0; return R.coinPool.filter(c => c.alive && c.m.visible).length; },
  rushBossSize(){ const R = AR.rush; if (!R || !R.bossGroup) return null; try { const b = new THREE.Box3().setFromObject(R.bossGroup); const sz = new THREE.Vector3(); b.getSize(sz); return { scale: R.bossGroup.scale.toArray().map(v => +v.toFixed(2)), width: +sz.x.toFixed(2), height: +sz.y.toFixed(2), depth: +sz.z.toFixed(2), laneHalf: RUSH_LANE_HALF, hitHalfX: RUSH_BOSS_HALFX, hitHalfZ: RUSH_BOSS_HALFZ }; } catch (e) { return null; } },
  rushClearEnemies(){ const R = AR.rush; if (!R) return 0; R.enemies.forEach(e => { e.alive = false; if (e.ep) { e.ep.active = false; e.ep.dying = false; e.ep.group.visible = false; } }); return 0; },
  rushAddEnemy(role, x, z){ const R = AR.rush; if (!R || !R.cfg) return null; const e = rushSpawnEnemy(role || 'grunt', z == null ? -18 : z, x == null ? 0 : x); return e ? { role: e.role, x: +e.x.toFixed(2), z: +e.z.toFixed(1), hp: e.hp, maxHp: e.maxHp } : null; },
  rushSetSquad(n){ const R = AR.rush; if (!R) return 0; R.squadN = Math.max(1, Math.min(RUSH_SQUAD_CAP, n || 1)); R.bestSquad = Math.max(R.bestSquad || 0, R.squadN); return R.squadN; },
  /* v121: QA·밸런스 시뮬용 — 서바이벌 몬스터 강제 스폰 (역할별 외형 확인) */
  svAddEnemy(role, x, z){ const S = AR.sv; if (!S || !S.cfg) return null; const e = svSpawnEnemy(x == null ? 2 : x, z == null ? 2 : z, { role: role || 'minion' }); return e ? { role: e.role, x: +e.x.toFixed(1), z: +e.z.toFixed(1), hp: e.hp, maxHp: e.maxHp, mon: (e.pool && e.pool.mon) || (S.pool && S.pool.length ? null : null) } : null; },
  rushClearGates(){ const R = AR.rush; if (!R) return 0; (R.gates || []).forEach(g => disposeGate(g)); R.gates = []; return 0; },
  rushDumpGates(){ const R = AR.rush; if (!R) return null; return R.gates.map(g => ({ tag: g.tag, a: g.a.kind + ':' + (g.a.wid || g.a.val), b: g.b.kind + ':' + (g.b.wid || g.b.val), x1: g.x1, x2: g.x2, z: +g.z.toFixed(1), u: [g.panes[0].painter.cb.toDataURL(), g.panes[1].painter.cb.toDataURL()] })); },
  rushBossPose(z, hpFrac){ const R = AR.rush; if (!R || !R.boss) return null; if (z != null) { R.boss.z = z; R.bossGroup.position.z = z; } if (hpFrac != null) { R.boss.hp = Math.round(R.boss.maxHp * hpFrac); } return { z: R.boss.z, hp: R.boss.hp, maxHp: R.boss.maxHp }; },
  rushBossNow(hpFrac){ const R = AR.rush; if (!R || !R.cfg) return null; R.traveled = Math.max(R.traveled, R.cfg.length - 24); if (!R.bossSpawned) { R.bossSpawned = false; } return { traveled: R.traveled, length: R.cfg.length }; },
  /* v108(#56344): 재미 요소 업그레이드 — 순수 로직 유닛 테스트 훅 */
  /* v170 (#70482·#70487·#70492) — 자석 밸런스 · 필드 자석 진공 아이템 · 궁극 진화 연출 검증 훅 */
  v170: {
    starterClassKey: svStarterClassKey, resolveStarterClass: svResolveStarterClass,
    starterMap(){ const o = {}; for (const k in SV_STARTERS) o[k] = { ko: SV_STARTERS[k].ko, weapon: SV_STARTERS[k].weapon, wname: SV_STARTERS[k].wname }; return o; },
    starterOf(cls){ const k = svResolveStarterClass({ cls: cls }); return { cls: k, weapon: SV_STARTERS[k].weapon, wname: SV_STARTERS[k].wname }; },
    magnetBase: SV_MAGNET_BASE, magnetLvBonus: SV_MAGNET_LV_BONUS.slice(), magnetLvMax: SV_MAGNET_LV_MAX, magnetHawkAdd: SV_MAGNET_HAWK_ADD,
    magDropChance: SV_MAG_DROP_CHANCE, magDropCd: SV_MAG_DROP_CD, magVacR: SV_MAG_VAC_R, magPullV0: SV_MAG_PULL_V0, magPullVMax: SV_MAG_PULL_VMAX,
    magnetRAt(pat){ pat = pat || {}; const o = { hawk: pat.hawk || 0, magnet: pat.magnet || 0 }; return svMagnetR({ player: { lvl: pat.lvl || 1 }, passives: o, classMod: { magnet: 0.35 * (pat.magnetUp || 0) } }); },
    magnetR(){ return svMagnetR(AR.sv); },
    vacuum(opt){ return svVacuumGems(AR.sv, opt || { all: true }); },
    foods(){ const S = AR.sv; return S && S.foods ? S.foods.map(f => ({ kind: f.kind, x: +f.x.toFixed(2), z: +f.z.toFixed(2), t: +(f.t || 0).toFixed(2) })) : []; },
    magState(){ const S = AR.sv; return S ? { drops: S.magDrops || 0, cd: +(S.magDropCd || 0).toFixed(2), last: S.magItemLast || 0, total: S.magItemTotal || 0, pickT: +(S.pickMagT || 0).toFixed(2) } : null; },
    giftMag(x, z){ const S = AR.sv; if (!S) return null; S.foods = S.foods || []; S.foods.push({ kind: 'magnet', x: x != null ? x : S.player.x, z: z != null ? z : S.player.z + 0.4, t: 0 }); return S.foods.length; },
    evoUlt(wid){ const id = wid || 'holy'; const S = { player: { x: 0, z: 0 }, weapons: [{ id: id, lvl: 3, evolved: false, cdT: 0 }], passives: {}, evoBanner: null }; svEvoCelebrate(S, id); return { evoBanner: S.evoBanner, hitstopT: S.hitstopT, evoFxT: S.evoFxT, shake: S.shake }; }
  },
  v108: {
    waveBonus: v108SVWaveBonus, waveSpawnCount: v108SVWaveSpawnCount, climaxNextAt: v108SVClimaxNextAt,
    pickBonus: v108SVPickBonus, chainDelay: v108RushChainDelay, bossPatternType: v108BossPatternType,
    bossChargeHit: v108BossChargeHit, bossSlamHit: v108BossSlamHit,
    constants(){ return { bombRadius: RUSH_BOMB_RADIUS, bombChain: RUSH_BOMB_CHAIN, bombOakR: RUSH_BOMB_OAK_R, bombBarrierR: RUSH_BOMB_BARRIER_R, bombBarrierDmg: RUSH_BOMB_BARRIER_DMG, chainDelayBase: RUSH_BOMB_CHAIN_DELAY, bossHoldZ: RUSH_BOSS_HOLD_Z, bossChargeZ: RUSH_BOSS_CHARGE_Z, bossChargeWarn: RUSH_BOSS_CHARGE_WARN, bossChargeDur: RUSH_BOSS_CHARGE_DUR, bossSlamWarn: RUSH_BOSS_SLAM_WARN, bossSlamR: RUSH_BOSS_SLAM_R, bossSlamR2: RUSH_BOSS_SLAM_R2, bossDodgeCoins: RUSH_BOSS_DODGE_COINS, bossChargeHalfX: RUSH_BOSS_CHARGE_HALFX }; },
    evoCelebrate(wid){ const S = { player: { x: 0, z: 0 }, weapons: [{ id: wid, lvl: 3, evolved: false, cdT: 0 }], passives: {}, evoBanner: null }; svEvoCelebrate(S, wid); return { evoBanner: S.evoBanner, hitstopT: S.hitstopT, evoFxT: S.evoFxT }; },
    grantBonus(e, S){ svGrantBonus(S, e); return S; },
    spawnBonusMob(S){ return svSpawnBonusMob(S); },
    addXpBonus(S, gain){ svAddXpBonus(S, gain); return { xp: S.player.xp, lvl: S.player.lvl, paused: S.paused || null }; },
    queueBombChain(R, h){ return rushQueueBombChain(R, h); },
    dodgeReward(R){ rushBossDodgeReward(R, { type: 'test' }); return { coins: R.dodgeCoins || 0, count: R.dodgeCount || 0, score: R.score || 0 }; },
    startBossPattern(R, B){ rushStartBossPattern(R, B); return B.pat; },
    updateBossPattern(R, B, dt){ rushUpdateBossPattern(R, B, dt); return B.pat; }
  },
  /* v143 — 3D 무기 진화 사다리·파랑/빨강 대결 게이트·톱날·압박 장벽·웨이브·보너스 벽 검증 훅 */
  v143: {
    weapons: RUSH_WKEYS.slice(), tiers: { dagger: 1, twin: 2, flame: 3, thunder: 4, laserbeam: 4 }, next: RUSH_EVO_NEXT, tracerStyles: RUSH_TRACER_STYLE, tracerStyle: rushTracerStyle, stageTension: rushStageTension,
    evoAnim: RUSH_EVO_ANIM, awakenMax: RUSH_AWAKEN_MAX, awakenDmg: RUSH_AWAKEN_DMG, rbMinSquad: RUSH_RB_MIN_SQUAD, rbCenter: RUSH_RB_CENTER,
    tierOf: rushWeaponTier, nextOf: rushEvolveNextKey, firepower: rushFirepowerH, targetTier: rushPlanTargetTier,
    gateObjs(kind, gi, stage, wTier, weapon){ const rng = () => 0.42; return rushGateObjs({ kind: kind, gi: gi == null ? 9 : gi }, { wTier: wTier || 1, weapon: weapon || 'dagger' }, rng, stage || 1); },
    evo(wid){ const R = AR.rush; if (!R) return null; const nx = wid || rushEvolveNextKey(R); rushEvolveRush(R, { kind: 'evolve', wid: nx, awaken: !nx }); return { weapon: R.weapon, tier: R.wTier, wLv: R.wLv, name: R.weaponName, evoN: R.evoN, evoFxT: +(R.evoFxT || 0).toFixed(2), hp: R.leader && R.leader._rushWKey || null }; },
    spawnHazardKind(kind){ const R = AR.rush; if (!R) return null; spawnHazardRow({ kind: kind, z0: -20 }); const hs = R.hazards.slice(-4); hs.forEach(function(h){ h.z = -20; h.group.position.z = -20; }); return hs.map(function(h){ return { kind: h.kind, x: +h.x.toFixed(2), A: h.A || 0 }; }); },
    spawnEvent(kind){ const R = AR.rush; if (!R) return null; if (kind === 'bonuswall') { const B = spawnBonusWall({}); return B ? { hp: B.hp, maxHp: B.maxHp, multMax: B.multMax, t: B.t, z: B.z } : null; } if (kind === 'presswall') { const P = spawnPresswall({}); return P ? { z: P.z, warnT: P.warnT } : null; } if (kind === 'wave') { const Wv = spawnWaveEvent({}); return Wv ? { id: Wv.id, rows: Wv.rows.length, live: Wv.rows.map(function(r){ return r.live; }) } : null; } if (kind === 'saw') { const l = spawnSawRow({ z0: -20 }); return { saws: l.length, A: l.map(function(h){ return +h.A.toFixed(2); }), period: +(TAU / l[0].om).toFixed(2) }; } return null; },
    bonusHit(dmg){ const R = AR.rush; if (!R || !R.bonus || !R.bonus.active) return null; rushHitBonusWall(R, { dmg: dmg || 1, x: 0 }); return { hp: Math.round(R.bonus.hp), resolved: !!R.bonus.resolved, mult: R.bonus.mult || 0, coins: R.bonusCoins || 0, bonusMult: R.bonusMult || 1 }; },
    setBonusT(t){ const R = AR.rush; if (R && R.bonus) { R.bonus.t = t; return R.bonus.t; } return null; },
    pressState(){ const R = AR.rush; return R && R.press ? { z: +R.press.z.toFixed(2), warnT: +R.press.warnT.toFixed(2), active: !!R.press.active } : null; },
    pressBreak(){ const R = AR.rush; return rushBreakPresswall(R, true); },
    waveState(){ const R = AR.rush; if (!R || !R.wave) return null; return { id: R.wave.id, total: R.wave.total, rows: R.wave.rows.map(function(r){ return { r: r.r, live: r.live, resolved: r.resolved }; }) }; },
    waveKillRow(rowIdx){ const R = AR.rush; if (!R || !R.wave) return 0; let n = 0; for (const e of R.enemies) { if (e.alive && e.waveId === R.wave.id && e.waveRow === rowIdx) { e.alive = false; if (e.ep) { e.ep.dying = true; e.ep.dieT = 0.2; } n++; } } return n; },
    sawHitNow(){ const R = AR.rush; if (!R) return null; const h = (R.hazards || []).find(function(q){ return q.kind === 'saw' && q.alive && !q.passed; }); if (!h) return null; R.squadX = h.x; R.targetX = h.x; R.invulnT = 0; R.gateGuardT = 0; const ok = rushSawHit(R, h); return { hit: ok, squadN: R.squadN, sawHits: R.sawHits || 0, invulnT: +(R.invulnT || 0).toFixed(2) }; },
    clearEvents(){ const R = AR.rush; if (!R) return null; try { disposeBonusWall(R); } catch (e) {} R.bonus = null; if (R.press) { try { if (R.press.group) R.scene.remove(R.press.group); } catch (e) {} R.press = null; } R.wave = null; return true; },
    crisis(){ const R = AR.rush; if (!R) return null; return { crisisK: R.crisisK || 0, reviveLeft: R.reviveLeft || 0, reviveN: R.reviveN || 0, deathT: +(R.deathT || 0).toFixed(2), lastStandT: R.lastStandT || null, zoomT: +(R.evoZoomT || 0).toFixed(2) }; },
    hud(){ const h = document.getElementById('rush143Hud'); if (!h) return null; const q = function(id){ return document.getElementById(id); }; const c = q('rushWpnChip'); return { on: h.classList.contains('on'), lv: q('rushWpnLv') ? q('rushWpnLv').textContent : null, fire: q('rushWpnFire') ? q('rushWpnFire').textContent : null, tier: c ? c.getAttribute('data-tier') : null, icon: q('rushWpnIcon') ? q('rushWpnIcon').getAttribute('src') : null, evo: q('rushEvoBanner') ? q('rushEvoBanner').className : null, evoTxt: q('rushEvoBanner') ? q('rushEvoBanner').textContent : null, badge: q('rushSideBadge') ? q('rushSideBadge').textContent : null, wave: q('rushWaveBadge') ? q('rushWaveBadge').textContent : null, bonusOn: q('rushBonusGauge') ? q('rushBonusGauge').classList.contains('on') : null }; },
    glb(){ const R = AR.rush; if (!R || !R.leader) return null; return { key: R.leader._rushWKey || null, glb: R.leader._rushGLBKey || null, hasGLB: !!R.leader._rushGLB, glbl: !!R.leader._rushGLBL, cache: Object.keys(_RUSH_GLB).length }; }
  },
  /* v144 — True-3D VFX: 실제 3D 무기 GLB 투사체 1:1 매칭 · 24fps 번개 · 볼륨 빔 · 평면 링 0 검증 훅 */
  v144: {
    ready(){ const R = AR.rush; return !!(R && R.v144Ready); },
    kindModes: RUSH_V144_KIND_MODE, kitModes: RUSH_V144_KIT_MODE, kitKeys: RUSH_SQUAD_KIT_KEYS.slice(),
    visualOf: rush144VisualOf,
    visForStream(s, wid, odOn){ return rush144VisForStream({ squadN: 1, weapon: wid || 'dagger', odT: odOn ? 3 : 0 }, s || 0, RUSH_WEAPONS[wid || 'dagger'] || null); },
    visForSquad(squadN, wid, s){ return rush144VisForStream({ squadN: squadN || 1, weapon: wid || 'dagger', odT: 0 }, s || 0, RUSH_WEAPONS[wid || 'dagger'] || null); },
    src(){ const R = AR.rush; return R && R.v144 ? JSON.parse(JSON.stringify(R.v144.src)) : null; },
    bullets(){ const R = AR.rush; if (!R) return []; const out = []; for (const b of R.bullets) if (b && b.alive) { const v = rush144VisualOf(b); out.push({ kind: b.kind, mode: v ? v.mode : 'inst', key: v ? v.key : null, x: +(b.x || 0).toFixed(2), z: +(b.z || 0).toFixed(2), sk: +(b.sk || 1).toFixed(2) }); } return out; },
    stats(){ const V = D.V144VFX; return V && V.stats ? V.stats() : null; },
    batch(key){ const V = D.V144VFX; if (!V || !V.getWeaponBatch) return null; const b = V.getWeaponBatch(key, 128, AR.rush && AR.rush.scene); if (!b) return null; return { key: b.key, mode: b.mode, count: b.count, cap: b.cap, usingTemplate: !!b.usingTemplate, layers: b.layers.length, geom: b.layers.map(l => l.mesh.geometry.type), roles: b.layers.map(l => l.role) }; },
    template(key){ const V = D.V144VFX; if (!V || !V.templates) return false; return !!V.templates[key]; },
    registerTemplate(key, tpl){ const V = D.V144VFX; if (!V || !V.registerWeaponTemplate) return false; return V.registerWeaponTemplate(key, tpl); },
    shocks(){ const V = D.V144VFX; return V ? V.shocks.length : 0; },
    strikes(){ const V = D.V144VFX; return V ? V.strikes.length : 0; },
    shards(){ const V = D.V144VFX; return V ? V.shards.length : 0; },
    ults(){ const V = D.V144VFX; return V ? V.ults.map(u => ({ cls: u.cls, t: +u.t.toFixed(2), parts: u.parts.length })) : []; },
    spawnProj(key){ const V = D.V144VFX; if (!V || !V.createSpinningWeaponProj) return null; const g = V.createSpinningWeaponProj(key); return g ? { key: g.userData.key, usedFallback: g.userData.usedFallback, children: g.children.length } : null; },
    ult(cls, x, z, color){ const V = D.V144VFX; const R = AR.rush; const sc = (R && R.scene) || (W.field && W.field.scene) || (W.dungeon && W.dungeon.scene); if (!V || !sc) return null; const rec = V.ultimate(sc, { cls: cls || 'knight', x: x || 0, z: z || 0, color: color }); return rec ? { cls: rec.cls, life: rec.life, parts: rec.parts.length } : null; },
    tick(dt){ v144_tick(dt); return true; }
  },
  /* v160 (#68153·#68173·#68193) — 자석 단계식 · DPR 하한 · 정예 밸런스 검증 훅 */
  v160: {
    magnetBase: SV_MAGNET_BASE, magnetLvMax: SV_MAGNET_LV_MAX, magnetHawkAdd: SV_MAGNET_HAWK_ADD, magnetLvBonus: SV_MAGNET_LV_BONUS.slice(), magDropChance: SV_MAG_DROP_CHANCE, magDropCd: SV_MAG_DROP_CD, magVacR: SV_MAG_VAC_R,
    safeMinDpr: SV_SAFE_MIN_DPR,
    hurtIframe: SV_HURT_IFRAME, earlyEliteSec: SV_EARLY_ELITE_SEC, earlyEliteCap: SV_EARLY_ELITE_CAP, eliteTouchCd: SV_ELITE_TOUCH_CD, contactEarlyMul: SV_CONTACT_EARLY_MUL,
    passiveMax: svPassiveMax,
    eliteAlive(){ return svEliteAlive(AR.sv); },
    eliteAllowed(t){ const S = AR.sv; if (!S) return true; const old = S.t; if (t != null) S.t = t; const r = svEliteAllowed(S); S.t = old; return r; },
    contactDmg(role, elite, t){ const S = AR.sv || { t: t != null ? t : 0 }; const RT = SV_ROLES[role] || SV_ROLES.minion; return svContactDmg({ t: t != null ? t : (S.t || 0) }, { dmg: RT.dmg, elite: !!elite, boss: role === 'boss' }); },
    auraSparkIs3D(){ const S = AR.sv; if (!S || !S.auraSparks || !S.auraSparks.length) return null; const s = S.auraSparks[0]; return { mesh: !!s.isMesh, sprite: !!s.isSprite, geom: s.geometry ? s.geometry.type : null, map: !!(s.material && s.material.map) }; },
    /* v160(44202 감사) — 분대·화력 소프트캡 검증 훅 */
    squadSoft: RUSH_SQUAD_SOFT, squadSoftFull: RUSH_SQUAD_SOFT_FULL, squadSoftMinK: RUSH_SQUAD_SOFT_MIN_K,
    fireCdFloor: RUSH_FIRE_CD_FLOOR, extraSoft: RUSH_EXTRA_SOFT, extraSoftK: RUSH_EXTRA_SOFT_K,
    softExtra: rushSoftExtra, squadGainK: rushSquadGainK, liveAtkBoost: rushLiveAtkBoost,
    dps: rushSquadDps, firepower: rushFirepowerH,
    enemyDps(){ const R = AR.rush; return R ? rushSquadDps(R) : null; }
  },
  /* v163(44263) — 스테이지 상한/소프트캡 · 스테이지 HP 스케일링 · 테마 차별화 · 탄 시각 절제 검증 훅 */
  v163: {
    stageCapBase: RUSH_V163_STAGE_CAP_BASE, stageCapStep: RUSH_V163_STAGE_CAP_STEP, extraKnee: RUSH_V163_EXTRA_KNEE, extraKneeK: RUSH_V163_EXTRA_KNEE_K,
    fireCdFloorV163: RUSH_V163_FIRE_CD_FLOOR, stageEnemyHpK: RUSH_V163_STAGE_ENEMY_HP_K, bulletVisCap: RUSH_V163_BULLET_VIS_CAP,
    stageSquadCap: rushStageSquadCap, stageEnemyHpKFn: rushStageEnemyHpK, softExtraV163: rushSoftExtraV163, gateApplyStaged: rushGateApplySquadStaged,
    bulletVisThin: rushBulletVisThin, biomeFor: rushBiomeFor, stageThemes: RUSH_STAGE_THEMES,
    biomeKeys(){ return RUSH_STAGE_THEMES.map(function(b){ return b.key; }); }
  },
  /* v164(44298) — HELP! 구출 영웅 = 실제 3D 클래스 영웅 + 3D GLB 대검 · S.1 완만 곡선 · 분대 최소 크기 · 단검 탄환 절제 검증 훅 */
  v164: {
    squadScaleK: RUSH_V164_SQUAD_SCALE_K, s1GateAdd: RUSH_V164_S1_GATE_ADD, s1LvEvery: RUSH_V164_S1_LV_EVERY,
    daggerSlim: { x: RUSH_V164_DAGGER_SLIM_X, y: RUSH_V164_DAGGER_SLIM_Y, z: RUSH_V164_DAGGER_SLIM_Z, haloK: RUSH_V164_DAGGER_HALO_K },
    allyScale: RUSH_V164_ALLY_SCALE, s1: rushV164S1, squadScaleKFn: rushV164SquadScaleK, gateObjsV164: function(kind, gi, stage){ var R = AR.rush; var rng = (R && R.rng) || D._rng(1000 + 911); return rushGateObjs({ kind: kind, gi: gi == null ? 9 : gi }, R, rng, stage || 1); },
    makeAlly: function(R, opt){ return rushMakeAllyHero(R || AR.rush, opt); },
    disposeAlly: function(api){ rushDisposeAllyHero(api); },
    allyHeroInfo: function(){ var R = AR.rush; if (!R || !R.scene) return null; var h = R.scene.getObjectByName('LW_HERO'); if (!h) return null; var names = []; h.traverse(function(o){ if (o.isMesh || o.isSkinnedMesh) names.push(o.name || o.type); }); return { group: h.name, children: h.children.length, scale: +h.scale.x.toFixed(3), meshN: names.length, hasWeapon: !!(R.scene.getObjectByName('rush_weapon') || (function(){ var f = false; h.traverse(function(o){ if (o.name === 'rush_w_holder' || o.name === 'rush_weapon') f = true; }); return f; })()) }; }
  },
  /* v171(44595·44597) — 무기 계열별 투사체 · OVERDRIVE 펀치 · 스크롤 가속 · DPR 상한 · 분대 증발 방지 검증 훅 */
  v171: {
    scrollK: RUSH_SCROLL_K, odFov: RUSH_V171_OD_FOV, dprCap: RUSH_V171_DPR_CAP, dprCapLow: RUSH_V171_DPR_CAP_LOW, hitCap: RUSH_V171_HIT_CAP,
    flashCol: RUSH_V171_FLASH_COL, flashI: RUSH_V171_FLASH_I, projCap: RUSH_V171_PROJ_CAP, projKind: RUSH_V171_PROJ_KIND, projStyle: RUSH_V171_PROJ_STYLE,
    projFamily: rushV171ProjFamily, css: function(){ return RUSH_V171_CSS; },
    projInfo(){ const R = AR.rush; if (!R || !R.v171Proj) return null; const o = {}; const P = R.v171Proj.pools; for (const k in P) o[k] = { n: P[k].n, count: P[k].mesh.count, visible: P[k].mesh.visible, shape: P[k].mesh.geometry.type }; return o; },
    odState(){ const R = AR.rush; return R ? { odT: +(R.odT || 0).toFixed(2), odCam: +(R.odCam || 0).toFixed(3), fov: R.cam ? +R.cam.fov.toFixed(2) : null, overlay: !!(R.odSpeedEl && +R.odSpeedEl.style.opacity > 0) } : null; }
  },
  /* v173(#71511·#71518) — 러시 DPR 하한 · S.2+ 화력 성장 곡선 · 적 압박 · 근접 돌진 미니 웨이브 · 장식 컬링·드럼통 경량화 검증 훅 */
  /* v181 병렬2 — 60fps 대수술 검증 훅: HP 숫자판 캔버스/스로틀 · 게이트 숫자판 텍스처 캐시 · 성장형 재그리기 스로틀 */
  v181: {
    hpTexW: RUSH_V181_HP_TEX_W, hpTexH: RUSH_V181_HP_TEX_H, hpThrottle: RUSH_V181_HP_THROTTLE, growThrottle: 0.07,
    plateCacheMax: RUSH_V181_PLATE_CACHE_MAX,
    plateCacheSize(){ return _RUSH181_PLATE_CACHE.size; },
    plateCacheHolders(){ let n = 0; _RUSH181_PLATE_CACHE.forEach(function (e) { n += (e.holders || 0); }); return n; },
    instInfo(){ const R = AR.rush; if (!R) return null; const o = {}; for (const k in R) { if (/^v181/.test(k) && R[k] && R[k].isInstancedMesh) o[k] = { count: R[k].count, cap: R[k].instanceMatrix.count, visible: R[k].visible, mat: R[k].material.type, transparent: !!R[k].material.transparent }; } return o; }
  },
  /* v185 — 그래픽 복원(병렬 1: 등급별 DPR 절약 1.0·자동 1.5·높음 2.0 · 접지 그림자 · 조명 · 캡) + 팡팡 러시! 타격감·TTK(병렬 2: 명중 수 모델 · 순백 플래시·스쿼시·Scale Pop · 처치 코인·연쇄 처치) 통합 검증 훅 */
  v185: {
    hit: RUSH_V185_HIT, flashCol: RUSH_V185_FLASH_COL, flashI: RUSH_V185_FLASH_I, flashT: RUSH_V185_FLASH_T,
    hitSquash: RUSH_V185_HIT_SQUASH, diePop: RUSH_V185_DIE_POP, starN: RUSH_V185_STAR_N, starBrute: RUSH_V185_STAR_BRUTE,
    coinMax: RUSH_V185_COIN_MAX, coinMaxMobile: RUSH_V185_COIN_MAX_MOBILE, chainThr: RUSH_V185_CHAIN_THR.slice(), chainWin: RUSH_V185_CHAIN_WIN,
    shotDmg(){ return rushV185ShotDmg(AR.rush); }, hits(role, elite){ return rushV185Hits(AR.rush, role || 'grunt', !!elite); }, hp(role, elite){ return rushV185EnemyHp(AR.rush, role || 'grunt', !!elite); },
    chain(){ const R = AR.rush; return R ? { n: R.v185Chain | 0, lv: R.v185ChainLv | 0, t: +(R.v185ChainT || 0).toFixed(2) } : null; },
    /* 병렬 1 gfx-restore */
    stdCap: RUSH_V185_DPR_STD_CAP, stdSlow: RUSH_V185_DPR_STD_SLOW, highCap: RUSH_V185_DPR_HIGH_CAP, highFloor: RUSH_V185_DPR_HIGH_FLOOR, highSlow: RUSH_V185_DPR_HIGH_SLOW, lowDpr: RUSH_V185_DPR_LOW, slowFps: RUSH_V185_SLOW_FPS,
    highSquadVisCap: RUSH_V185_HIGH_SQUAD_VIS_CAP, highEnemyCap: RUSH_V185_HIGH_ENEMY_CAP, highEscortCap: RUSH_V185_HIGH_ESCORT_CAP, highSvEnemyCap: RUSH_V185_HIGH_SV_ENEMY_CAP, contactMax: RUSH_V185_CONTACT_MAX,
    profile: rush185GfxProfile, dprCap: rush185DprCap, dprFloor: rush185DprFloor, enemyCap: rush185EnemyCap, escortCap: rush185EscortCap,
    setSlow: function(v){ _RUSH185_DPR.slow = !!v; _RUSH185_DPR.fast = 0; return _RUSH185_DPR.slow; },
    tick: function(){ return rush185DprTick(); },
    state: function(){ const R = AR.rush, S = AR.sv; const rr = W.renderer; return { profile: rush185GfxProfile(), cap: rush185DprCap(), min: +W.arcadeMinDpr || 0, max: +W.arcadeMaxDpr || 0, pr: rr && rr.getPixelRatio ? +rr.getPixelRatio() || 0 : 0, slow: !!_RUSH185_DPR.slow, visCap: rush182SquadVisCap(), enemyCap: R ? R.enemyCap : 0, contactRush: R && R.contactSh ? { count: R.contactSh.count, visible: !!R.contactSh.visible, max: R.contactSh.instanceMatrix ? R.contactSh.instanceMatrix.count : 0 } : null, contactSv: S && S.contactSh ? { count: S.contactSh.count, visible: !!S.contactSh.visible, max: S.contactSh.instanceMatrix ? S.contactSh.instanceMatrix.count : 0 } : null, lights: { hemi: R && R.hemi ? R.hemi.intensity : 0, dir: R && R.dirLight ? R.dirLight.intensity : 0, fill: R && R.fillLight ? R.fillLight.intensity : 0, rim: R && R.rimLight ? R.rimLight.intensity : 0, svHemi: S && S.themeLights && S.themeLights.hemi ? S.themeLights.hemi.intensity : 0, svDir: S && S.themeLights && S.themeLights.dir ? S.themeLights.dir.intensity : 0, svRim: S && S.themeLights && S.themeLights.rim ? S.themeLights.rim.intensity : 0 } }; },
    contactBuild: v185ContactBuild, contactTex: v185ContactTex
  },
  v173: {
    minDpr: RUSH_V173_MIN_DPR, hStreamExp: RUSH_V173_H_STREAM_EXP, hWeapExp: RUSH_V173_H_WEAP_EXP, hWeapCap: RUSH_V173_H_WEAP_CAP, hLvK: RUSH_V173_H_LV_K,
    stageEnemyHpK: RUSH_V173_STAGE_ENEMY_HP_K, stageEnemySpdK: RUSH_V173_STAGE_ENEMY_SPD_K, lvEvery: RUSH_V173_LV_EVERY,
    rushInt: RUSH_V173_RUSH_INT, rushMinInt: RUSH_V173_RUSH_MIN_INT, rushN: RUSH_V173_RUSH_N, rushZ: RUSH_V173_RUSH_Z,
    enemyCap: RUSH_V173_ENEMY_CAP, escortCap: RUSH_V173_ESCORT_CAP, decorNear: RUSH_V173_DECOR_Z_NEAR, decorFar: RUSH_V173_DECOR_Z_FAR,
    stage2: rushV173Stage, firepower: rushFirepowerH, hpDraw: rushHpDraw,
    cull(R, force){ return rushV173DecorCull(R || AR.rush, force); },
    decorInfo(){ const R = AR.rush; if (!R || !R.v173Decor) return null; let vis = 0; for (const d of R.v173Decor) if (d.o.visible) vis++; return { total: R.v173Decor.length, visible: vis, hidden: (R.v173Decor.length - vis), lastHidden: R._v173DecorHidden || 0 }; },
    miniWave(){ return rushV173MiniWave(AR.rush); },
    rushT(){ const R = AR.rush; return R ? +(R.v173RushT || 0).toFixed(2) : null; },
    setRushT(t){ const R = AR.rush; if (R) R.v173RushT = Math.max(0, +t || 0); return R ? R.v173RushT : null; },
    dpr(){ const R = AR.rush; const rr = W.renderer; return { min: RUSH_V173_MIN_DPR, cap: +W.arcadeMaxDpr || 0, pr: rr && rr.getPixelRatio ? +rr.getPixelRatio() || 0 : 0, fixes: R ? (R._dprGuardFixes || 0) : 0 }; }
  },
  /* v182 — 실기기 <10fps 수술 검증 훅: 모바일 visCap 12 · 적 cap 36/30 · DPR 1.0 · perfTier 0→1→2 */
  v182: {
    mobileVisCap: RUSH_V182_MOBILE_SQUAD_VIS_CAP, enemyCap: RUSH_V182_MOBILE_ENEMY_CAP, escortCap: RUSH_V182_MOBILE_ESCORT_CAP,
    farZ: RUSH_V182_FAR_Z, enemyAnimStep: RUSH_V182_ENEMY_ANIM_STEP, mobileDpr: RUSH_V182_MOBILE_DPR,
    slowMs: RUSH_V182_SLOW_MS, tierSlowAcc: RUSH_V182_TIER_SLOW_ACC, tierRecoverMs: RUSH_V182_TIER_RECOVER_MS,
    particleK: RUSH_V182_PARTICLE_K.slice(), decorNear: RUSH_V182_DECOR_NEAR.slice(), decorFar: RUSH_V182_DECOR_FAR.slice(),
    tier: rush182Tier, mobile: rush182Mobile, visCap: rush182SquadVisCap, particleFactor: rush182ParticleK,
    tick(nowMs){ return rush182PerfTick(nowMs); }, reset(){ rush182ResetPerf(); return _RUSH182_PERF.tier; }, status(){ return rush182PerfStatus(); },
    dpr(){ const rr = W.renderer; return { min: +W.arcadeMinDpr || 0, max: +W.arcadeMaxDpr || 0, pr: rr && rr.getPixelRatio ? +rr.getPixelRatio() || 0 : 0, floor: RUSH_V182_MOBILE_DPR }; },
    caps(){ const R = AR.rush; return R ? { enemyCap: R.enemyCap, escortCap: R.escortCap || 0, squadDrawn: R._squadDrawn || 0, visCap: rush182SquadVisCap(), squadN: R.squadN || 0 } : null; }
  },
  /* v148 — 몬스터 웨이브! 자석 반경 · 젬 병합 · 저사양 예산 검증 훅 */
  v148: {
    magnetBase: SV_MAGNET_BASE, magnetLvMax: SV_MAGNET_LV_MAX, magnetHawkAdd: SV_MAGNET_HAWK_ADD, magnetLvBonus: SV_MAGNET_LV_BONUS.slice(), magnetLvGain: 0, magnetLvCap: 0,
    gemCapHigh: SV_GEM_ALIVE_CAP_HIGH, gemCapLow: SV_GEM_ALIVE_CAP_LOW, coinCapHigh: SV_COIN_ALIVE_CAP_HIGH, coinCapLow: SV_COIN_ALIVE_CAP_LOW,
    mergeR: SV_GEM_MERGE_R, mergeTHigh: SV_GEM_MERGE_T_HIGH, mergeTLow: SV_GEM_MERGE_T_LOW, lowDprFloor: SV_LOW_DPR_FLOOR, safeMinDpr: SV_SAFE_MIN_DPR,
    adaptQuality: svAdaptQuality,
    magnetR(){ return svMagnetR(AR.sv); },
    magnetRAt(pat){ pat = pat || {}; const o = { hawk: pat.hawk || 0, magnet: pat.magnet || 0 }; return svMagnetR({ player: { lvl: pat.lvl || 1 }, passives: o, classMod: { magnet: 0.35 * (pat.magnetUp || 0) } }); },
    lowSpec(){ return svLowSpec(AR.sv); },
    mergeNow(){ return svMergeGems(AR.sv); },
    seedGems(n, opt){ const S = AR.sv; if (!S) return 0; opt = opt || {}; const step = opt.step || 0.5, az = opt.z != null ? opt.z : S.player.z + 6, v = opt.v || 1; let c = 0; for (let i = 0; i < n; i++) { const g = svAllocGem(S); if (!g) break; g.alive = true; g.coin = !!opt.coin; g.x = S.player.x + (i % 10) * step; g.z = az + Math.floor(i / 10) * step; g.v = opt.vs ? opt.vs[i % opt.vs.length] : v; g.cg = 0; g.ci = g.v >= 5 ? 2 : g.v >= 3 ? 1 : 0; g.pulled = false; g.pullSt = 0; g.pvx = 0; g.pvz = 0; g.pspd = 0; c++; } return c; },
    gemStats(){ const S = AR.sv; if (!S) return null; let gem = 0, coin = 0, xp = 0, gold = 0; for (const g of S.gems) { if (!g || !g.alive) continue; if (g.coin) { coin++; gold += (g.cg ? g.cg : svCoinG(g.v)); } else { gem++; xp += (g.v || 1); } } return { gem: gem, coin: coin, xp: xp, coinGold: gold, merged: S.gemsMerged || 0, magnetR: +(S._magnetR || svMagnetR(S)).toFixed(2), qMul: S._qMul || 1, lowSpec: svLowSpec(S) }; }
  },
  /* v111(#43659): POP 별 가림·콤보 리뉴얼·분대 시각 캡 — 순수 로직 유닛 테스트 훅 */
  /* v127: 팡팡 러시!·몬스터 웨이브! 최종 손맛·밸런스 — 순수 훅 */
  v127: {
    squadCap: RUSH_SQUAD_CAP, visCap: RUSH_SQUAD_VIS_CAP, ratePulseDur: RUSH_RATE_PULSE_DUR, ratePulseKConst: RUSH_RATE_PULSE_K,
    gateApply: rushGateApplySquad, volleySpec: rushVolleySpec, ratePulseK: rushRatePulseK, dps: rushSquadDps,
    eliteCount: rushSquadEliteCount, overflowK: rushSquadOverflowK, pulseK: rushSquadPulseK,
    xpNeed: svXpNeed, earlyMul: svEarlyMul, spawnCount: v108SVWaveSpawnCount, climaxNextAt: v108SVClimaxNextAt
  },
  v111: {
    comboTiers: RUSH_COMBO_TIERS, comboTierNames: RUSH_COMBO_TIER_NAMES, comboToastReserve: RUSH_COMBO_TOAST_RESERVE,
    comboTier: rushComboTier, comboPunch: rushComboPunchScale, comboPunchDur: RUSH_COMBO_PUNCH_DUR, comboPunchK: RUSH_COMBO_PUNCH_K,
    squadCap: RUSH_SQUAD_VIS_CAP, squadScale: RUSH_SQUAD_VIS_SCALE, leaderScale: RUSH_LEADER_VIS_SCALE, vRows: RUSH_V_ROWS,
    squadDrawCount: rushSquadDrawCount, squadVOffset: rushSquadVOffset,
    formation(n){ const nd = Math.max(0, Math.min(RUSH_SQUAD_VIS_CAP, n | 0)); const out = []; for (let i = 0; i < nd; i++) out.push(rushSquadVOffset(i, nd)); return out; },
    css(){ return RUSH_V111_CSS; }
  },
  /* v135: 팡팡 러시! 3D 성검 발사체·줄기/난이도 스케일·분대 크기/대형·피격 긴장감 검증 훅 */
  v135: {
    maxStreams: RUSH_MAX_STREAMS, stageStreamStep: RUSH_STAGE_STREAM_STEP, stageStreamCap: RUSH_STAGE_STREAM_CAP, stageRateK: RUSH_STAGE_RATE_K,
    hitUnitPct: RUSH_HIT_UNIT_PCT, invulnT: RUSH_INVULN_T, streamSpan: RUSH_STREAM_SPAN,
    visScale: RUSH_SQUAD_VIS_SCALE, leaderScale: RUSH_LEADER_VIS_SCALE, vGapX: RUSH_V_GAP_X, vGapZ: RUSH_V_GAP_Z, vZ0: RUSH_V_Z0, vRows: RUSH_V_ROWS,
    streamGapX: rushStreamGapX, volleySpec: rushVolleySpec, hurtPct: function(units, squadN){ const u = Math.max(0, +units || 0), s = Math.max(0, squadN | 0); return Math.min(s, Math.max(u > 0 ? 1 : 0, Math.round(s * u * RUSH_HIT_UNIT_PCT))); },
    sword(){ const R = AR.rush; const lay = R && R.bulletLayers && R.bulletLayers.crescent; if (!lay || !lay.core || !lay.core.geometry) return null; const g = lay.core.geometry; const pos = g.attributes && g.attributes.position; if (!pos) return null; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } return { verts: pos.count, tris: g.index ? (g.index.count / 3) | 0 : (pos.count / 3) | 0, size: [+(x1 - x0).toFixed(2), +(y1 - y0).toFixed(2), +(z1 - z0).toFixed(2)], zMin: +z0.toFixed(2), zMax: +z1.toFixed(2), lambert: !!(lay.core.material && lay.core.material.isMeshLambertMaterial), rimLambert: !!(lay.rim && lay.rim.material && lay.rim.material.isMeshLambertMaterial), tail: !!lay.tail, haloZ: RUSH_BULLET_HALO_Z.crescent || 0 }; },
    runStart(){ const R = AR.rush; return R ? { bulletCap: R.bulletCap, streams: R.bulletStreams, aliveB: R.bullets.filter(b => b.alive).length } : null; }
  }
};

})(window.CPL);