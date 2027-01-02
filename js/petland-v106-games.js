/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v10.6 — petland-v106-games.js
   ① 『큐브 펫 아쿠아 먹방』 (독립 슬롯 'aqua' — P1-14 14게임 캠페인 데이터·D.ARCADE_GAME_ORDER 는 건드리지 않는다)
      · 넓은 스크롤 바다(2600×1600) + 성장 자동 줌아웃 + 수동 핀치/휠 줌
      · S자 꼬리 흔들림 · 한입 스쿼시&스트레치 · 기포 트레일 · FX.boom() · 연쇄 상승음
      · 황금 금붕어 5초 피버 먹방 · 60초마다 15초 먹이 폭주(XP ×2)
      · 실시간 TOP 5 순위표(나 + 먹고 크는 AI 라이벌 8마리) · 내 크기/레벨 게이지 + +부스트(대시 쿨타임) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, V96 = D.V96;
/* v90(?v=92): querySelector 캐시 — 매 프레임 호출 GC 절감 (연결 끊긴 노드만 재조회) */
const _elCache = new Map();
const $ = (s) => { let e = _elCache.get(s); if (e && e.isConnected) return e; e = document.querySelector(s); if (e) _elCache.set(s, e); else _elCache.delete(s); return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const V106 = D.V106 = D.V106 || {};

/* ================================================================ 0) 등록 (독립 슬롯) */
D.NEW_GAME_DEFS.aqua = {
  id: 'aqua', ko: '펫 아쿠아 먹방', en: 'PET AQUA MUKBANG', icon: 'fish', color: '#12A6D8', bg: 'ocean',
  desc: '넓은 바다를 헤엄치며 작은 물고기를 냠냠! 먹을수록 몸집이 커지고 AI 라이벌 8마리와 TOP 5 경쟁! 60초마다 먹이 폭주(XP ×2), 황금 금붕어를 먹으면 5초 피버 먹방!',
  counterKey: 'clears', counterKo: '클리어', rewardName: '진화 사탕',
  pity: [10, 30, 50], pityRewards: [
    { id: 'p1', label: '진화 사탕 ×5', icon: 'candy' },
    { id: 'p2', label: '오락실 티켓 ×10', icon: 'arcadeTicket' },
    { id: 'p3', label: '신화 큐브 펫 확정!', icon: 'crown' }
  ]
};
D.ARCADE_GAMES.aqua = D.NEW_GAME_DEFS.aqua;
if (D.NEW_GAME_ORDER.indexOf('aqua') < 0) D.NEW_GAME_ORDER.push('aqua');
try { D.ensureV96(); } catch (e) {}
try {
  if (UI.ICON && !UI.ICON.fish) UI.ICON.fish = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12c3-4.2 7.2-6.2 11-6.2 3.2 0 5.6 2.2 6.8 5.6-1.2 4.2-3.6 6.6-6.8 6.6-3.8 0-8-2-11-6z"/><path d="M3 12l-1.6-3.2M3 12l-1.6 3.2"/><circle cx="16.2" cy="10.4" r="1" fill="currentColor" stroke="none"/></svg>';
  const V98 = D.V98;
  if (V98) {
    V98.META = V98.META || {};
    V98.META.aqua = { short: '아쿠아 먹방', tag: '바다 먹방', icon: 'fish' };
    V98.THUMB = V98.THUMB || {}; V98.THUMB.aqua = 'aqua.png';
    V98.EXTRA_HUB_GAMES = ['aqua'];
    V98.CUSTOM_ROUTE = V98.CUSTOM_ROUTE || {};
    V98.CUSTOM_ROUTE.aqua = {
      place: '산호초 바다', sub: '아쿠아 먹방 · 30단계', bg: 'assets/minigames/v106-aqua/aqua-bg.jpg',
      icon: 'assets/artpack/survival-aqua/gold.webp',
      humor: '배고픈 금붕어가 라이벌 8마리를 제치고 바다 먹방 왕좌에 오른다.'
    };
  }
} catch (e) {}
/* v96-core 의 visibleHud(v10.1 오버라이드)에 aquaHud 를 추가 */
try {
  const _vh = V96.visibleHud;
  if (_vh) V96.visibleHud = function(id){
    _vh.apply(this, arguments);
    try { const e = document.getElementById('aquaHud'); if (e) e.classList.toggle('on', id === 'aquaHud'); } catch (e) {}
  };
} catch (e) {}

/* ================================================================ 1) 상수 · 에셋 */
/* v10.7 (Rule #18 풀블리드): 논리 해상도는 뷰포트 비율에 맞춰 cover 로 갱신된다 — 상단 헤더/하단 설명 바 없이
   산호초 바다가 화면 끝까지 100% 차고, HUD 는 캔버스 위에 플로팅 칩으로만 뜬다. (최소 440×720 논리 단위 유지) */
const AQW0 = 440, AQH0 = 720, AWW = 18000, AWH = 10000; /* v111(#57334): 8400×4800 → 18000×10000 (면적 4.46×) — v108 AWW/AWH 와 1:1 */
let AQW = AQW0, AQH = AQH0;
const _AQ_VP = { w: 0, h: 0 };
/* v111(#57352): 모바일 주소창 표시/숨김으로 innerHeight 가 56~110px 요동쳐도 논리 화면은 재계산하지 않는다
   (가로 폭 변화·큰 높이 변화 = 회전·창 크기 변경일 때만 다시 맞춤) — 화면이 줄었다 늘었다 하는 출렁임 차단 */
/* v116(#58484): 모바일 브라우저 주소창(툴바)이 하단을 가리는 문제 — 100vh(레거시 큰 뷰포트) 대신 실제 보이는 visualViewport 높이를 px 로 준다 */
function aqViewportH(){ try { const vv = window.visualViewport; if (vv && vv.height > 1) return vv.height; } catch (e) {} return Math.max(1, window.innerHeight || AQH0); }
function aqRecalcLogical(force){
  const vw = Math.max(1, window.innerWidth || AQW0), vh = Math.max(1, aqViewportH() || AQH0);
  if (!force && _AQ_VP.w && Math.abs(vw - _AQ_VP.w) < 2 && Math.abs(vh - _AQ_VP.h) > 0 && Math.abs(vh - _AQ_VP.h) < 160) return { w: AQW, h: AQH };
  _AQ_VP.w = vw; _AQ_VP.h = vh;
  const ar = vw / vh, base = AQW0 / AQH0;
  if (ar <= base) { AQW = AQW0; AQH = Math.round(AQW0 / ar); }
  else { AQH = AQH0; AQW = Math.round(AQH0 * ar); }
  return { w: AQW, h: AQH };
}
function aqFit(cv){
  if (!cv) return; aqRecalcLogical();
  cv.style.aspectRatio = 'auto';
  /* v116: 캔버스 높이 = 실제 보이는 뷰포트 높이(px) — 주소창 뒤로 캔버스가 파고들어 '나 · XXcm' 배지가 잘리던 문제 완치 */
  const vhCss = Math.max(1, Math.round(aqViewportH()));
  try { cv.style.setProperty('width', '100vw', 'important'); cv.style.setProperty('height', vhCss + 'px', 'important'); cv.style.setProperty('aspect-ratio', 'auto', 'important'); } catch (e) {}
  cv._lw = AQW; cv._lh = AQH;
}
/* v116: 카메라 상·하한 (logical Y) — 하한은 수조 바닥 아래로 하단 16% 만큼 여유(= 해저 바닥 노출) · v108 TANK_TOP/BOT 클램프와 1:1
   v127(#58549): 최대 시야(상한 = 하한)에서 부동소수점 차이로 min>max 가 되면 예전처럼 AWH/2(5000) 로 떨어지지 않고
   두 한계의 중간(= 천장~바닥+16% 를 똑같이 나눈 지점)으로 고정해 바닥 띠가 항상 보이게 한다. */
function aqCamLimits(vh){ const cyMin = AQ_TANK_TOP_LOG + vh / 2; const cyMax = AQ_BOTTOM_LOG + vh * AQ_FLOOR_LOOK - vh / 2; if (cyMin > cyMax) { const mid = (cyMin + cyMax) / 2; return { min: mid, max: mid, effMax: mid, fixed: true }; } return { min: cyMin, max: cyMax, effMax: cyMax, fixed: false }; }
const AQ_FLOOR_LINE_LOG = 5000 - (-50.2) * 100; /* v108 BED_Y(-50.2) 가 z=0 평면과 만나는 logical y = 10020 — 이 선 아래가 바다 바닥 */
const AQ_ZOOM_MIN = 0.08, AQ_ZOOM_MAX = 2.0, AQ_ZOOM_TOTAL_MIN = 0.08, AQ_AUTOZOOM_MIN = 0.46; /* v115: 성장 자동 줌아웃 하한 0.16→0.46 — 줌아웃이 몸집 성장을 상쇄해 '제자리 크기'로 보이던 문제 해결 · 수동 0.08~2.0 · 총 축소 하한 0.08× */
/* v135(#62656): 130cm+ 성장 정체 해제 — eff 420(AQ_EFF_ZOOM_END) 이후에도 자동 줌아웃이 멈추지 않고 완만하게 계속 물러난다(하한 0.14) */
const AQ_AUTOZOOM_END = 0.14, AQ_AUTOZOOM_TAIL_K = 0.42;
/* v116(#58484·#58546·#58549): 하단 주소창 잘림·바닥 안 보임 완치 — 카메라 하한을 수조 바닥 아래로 16% viewH 만큼 늘려
   하단 16% 에 해저 모래 바닥이 항상 보이게 하고, 시선을 아래로 8% 치우쳐 '나 · XXcm' 배지가 중앙 안전 구역에 머물게 한다 */
const AQ_FLOOR_LOOK = 0.16, AQ_CAM_BIAS = 0.08, AQ_BOTTOM_SAFE_CSS = 108;
/* v127(#58549·#58546): 최소 축소 시야 상한·은신 투명도 상수는 아래 수조 경계(AQ_TANK_TOP_W) 선언 직후에 둔다(상수 초기화 순서). */
const AQ_EFF_ZOOM_END = 420;        /* v111: eff(px) 성장 자동 줌아웃 종점 — 이 이상 커지면 autoZoom 은 하한 고정(단조) */
const AQ_COMBO_T = 2.0;             /* v111(#57337): 콤보 타이머 1.7 → 2.0초 — 2.0초 안에 다음 먹이 못 먹으면 리셋 */
const AQ_FRENZY_CD = 12;            /* v111(#57337): FRENZY 종료 후 게이지 잠금(초) — 무한 연속 FRENZY 차단 */
const AQ_FX_CD = 0.35;              /* v111(#57337): 버스트 링/스파크/번개 VFX 최소 간격(초) */
const AQ_POP_MAX = 4, AQ_POP_MERGE = 0.35; /* v111(#57337): 부동 숫자 동시 최대 4개 · 0.35초 내 연속 획득은 1개로 합산 롤링 */
const AQ_BOOST_CD = 4.0, AQ_BOOST_T = 1.15; /* v93(#55120): 부스트 1.15초 · 쿨다운 4.0초 */
/* v95(#55264): 멀티터치 홀드 부스트 — 에너지 풀(초)을 누르고 유지하는 동안 실시간 소모 · 떼거나 바닥나면 자동 충전 */
const AQ_BOOST_MAX = 2.4, AQ_BOOST_RECHARGE = 2.6, AQ_BOOST_MIN_E = 0.24, AQ_BOOST_TAP_HELD = 0.24;
/* v177 병렬3 — 오션 먹방! 동작 속도·입력 반응성·시야 스케일 (전→후 수치는 tests/v177-3d-speed.test.js 고정) */
const AQ_START_ZOOM = 1.15;        /* 초기 시야 +15% — 작고 밋밋해 보이던 물고기·먹이를 시원하게 */
const AQ_TURN_DRAG_K = 24;         /* 드래그 조향 가속 계수 — 11 → 24 (τ 91ms → 42ms) */
const AQ_TURN_KEY_K = 12;          /* 키보드 조향 가속 계수 — 5.5 → 12 (τ 182ms → 83ms) */
const AQ_TURN_BOOST_K = 32;        /* 부스트 가속 계수 — 22 → 32 (τ 45ms → 31ms) */
const AQ_CAM_FOLLOW_K = 8.5;       /* 카메라 추종 계수 — 5.5 → 8.5 */
const AQ_SQUASH_DECAY = 6.5;       /* 한입 스쿼시 복귀 — dt×4.2 → ×6.5 (먹은 틱 즉시 복귀) */
const AQ_CATCHUP_TRIG = 0.056, AQ_CATCHUP_MAX = 0.10, AQ_CATCHUP_GAP = 0.16; /* 프레임 드랍 보정: 20fps 미만에서도 실시간 유지(최대 10fps 하한) */
/* v55(#50210·43309): 수조 경계(월드 Y) — petland-v108-aqua3d.js 의 SURF_Y(10.5)-0.30 / BED_Y(-8.2)+0.15 와 1:1 */
const AQ_TANK_TOP_W = 52.2, AQ_TANK_BOT_W = -50.05; /* v111(#57334): v108 SURF_Y(52.5)-0.30 / BED_Y(-50.2)+0.15 와 1:1 */
const AQ_VIEW_MAX_HLOG = 10000;     /* 바다 높이 AWH(10000 logical px) — 성장 줌아웃 상한(수조 밖 금지) */
/* v127(#58549): 최소 축소(최대 시야)에서도 해저 바닥이 항상 하단 FLOOR_LOOK 만큼 보이도록 시야 상한을 (수조 높이)/(1-FLOOR_LOOK) 로 확장.
   수조 높이 10225 logical ÷ 0.84 = 12172.6 — 이 값에서 카메라 상·하한이 같아져 어느 위치에서도 바닥 띠 16% 가 고정 노출된다 (v108 3D 클램프와 1:1) */
const AQ_TANK_TOP_LOG = AWH / 2 - AQ_TANK_TOP_W * 100; /* -220 (수면 천장 logical) */
const AQ_VIEW_MAX_LOG = ((AQ_TANK_TOP_W - AQ_TANK_BOT_W) * 100) / (1 - AQ_FLOOR_LOOK);
const AQ_HIDDEN_OPACITY = 0.70; /* v127(#58546): 은신 중에도 최소 0.65 이상 반투명 — v108 HIDDEN_OPACITY 와 1:1 (완전 사라짐 0) */
const AQ_BOOST_SAFE_CSS = 66, AQ_BOOST_SAFE_MIN_CSS = 80; /* v82: +부스트 — Android 3버튼 내비 바 위 여유(기존 56/68 → 66/80) */
/* v71(#52766) · v101(#55767): 표시 cm · 이름표 색 · 실제 먹기/먹힘 판정이 모두 'eff(px) = size × visK' 하나에서 나온다.
   · visK(aqua3d.visKFor) = 3D 모델의 '화면 최장 변'이 3 × eff logical px 가 되는 값 — 3D 물고기 크기와 표시 cm 이 1:1
   · 표시 cm = max(1, round(eff × 1.25)) — 이 정수 하나로 이름표 색 · 먹기/먹힘 · '헉! 너무 커!' · 3D 붉은 오라 · 심장 소리가 전부 판정
   · 초록 = enemyCm < myCm(내가 먹음) · 노랑 = enemyCm === myCm(대등, 서로 못 먹음) · 빨강 = enemyCm > myCm(상대가 큼) */
const AQ_CM_K = 1.25;
/* v115: cm ↔ 3D 메시 크기 단일 함수(SSOT) — 3D 메시 최장 변(world) = eff(px) × 3 × 0.01 = cm × 0.024.
   v106 표시 cm · 포식 판정 · v108 3D 메시 스케일(플레이어·AI 라이벌·친구·먹이)이 전부 이 함수 하나만 쓴다 */
const AQ_WORLD_S = 0.01;                 /* 1 logical px = 0.01 world unit (v108 S 와 1:1) */
const AQ_MESH_LEN_K = 3 * AQ_WORLD_S;    /* eff(px) → 3D 메시 최장 변(world) */
function aqMeshLenOfEff(effPx){ return Math.max(0, +effPx || 0) * AQ_MESH_LEN_K; }
function aqMeshLenOfCm(cm){ return aqMeshLenOfEff((+cm || 0) / AQ_CM_K); }
function aqCmOfMeshLen(len){ return aqCmOf((+len || 0) / AQ_MESH_LEN_K); }
/* v135(#62656): 성장 자동 줌아웃 목표 — eff 32→420 구간은 1.0→0.46(기존과 동일), 그 너머는 0.46×(420/eff)^0.42 로 완만하게 계속 물러나 끝없이 거대화해도 카메라가 자연스럽게 따라간다(하한 0.14) */
function aqAutoZoomFor(effPx){
  const e = Math.max(0, (+effPx || 0));
  if (e <= 32) return 1;
  if (e <= AQ_EFF_ZOOM_END) return 1 - (e - 32) / (AQ_EFF_ZOOM_END - 32) * (1 - AQ_AUTOZOOM_MIN);
  return Math.max(AQ_AUTOZOOM_END, AQ_AUTOZOOM_MIN * Math.pow(AQ_EFF_ZOOM_END / e, AQ_AUTOZOOM_TAIL_K));
}
/* v168(69640): 카메라 줌아웃 연동 이름표 폰트 스케일 — 축소할수록 이름표 글씨도 비례해 작아진다(화면을 거대한 이름표로 덮지 않게).
   zoomEff 1 → 12.5px 그대로 · 0.46 → 약 7.1px · 0.14 → 하한 5.0px(플레이어)/4.2px(다른 물고기) 로 계속 작아진다 */
/* v171(#44589): 내 이름표가 물고기보다 커서 '나'보다 이름표가 주인공처럼 보이던 문제 → 기본 8.6px(8.0~9.0),
   줌아웃 시 하한 6.0px · 라이벌 8.0px(하한 4.2px) — 글씨·알약·별이 함께 작고 담백해진다 */
const AQ_LABEL_FS_PLAYER = 8.6, AQ_LABEL_FS_OTHER = 8.0, AQ_LABEL_ZOOM_POW = 0.72, AQ_LABEL_FS_PLAYER_MIN = 6.0, AQ_LABEL_FS_OTHER_MIN = 4.2;
function aqLabelFontScale(zoomEff){ const z = clamp(+zoomEff || 0.0001, 0.05, 1); return Math.pow(z, AQ_LABEL_ZOOM_POW); }
function aqLabelFontSize(zoomEff, isPlayer){
  const k = aqLabelFontScale(zoomEff);
  return isPlayer ? clamp(AQ_LABEL_FS_PLAYER * k, AQ_LABEL_FS_PLAYER_MIN, AQ_LABEL_FS_PLAYER) : clamp(AQ_LABEL_FS_OTHER * k, AQ_LABEL_FS_OTHER_MIN, AQ_LABEL_FS_OTHER);
}
/* 화면 체감 크기 비율(화면 폭 대비 물고기 3D 최장 변 비율) — 자동 줌 반영, 검증·노출용 단일 함수 */
function aqScreenFracOfEff(effPx, autoZoom){ const z = (autoZoom == null ? aqAutoZoomFor(effPx) : autoZoom); return (3 * Math.max(0, +effPx || 0) * z) / 700; }
/* ================================================================ 1-a) v115: 바다 은신처·랜드마크 단일 좌표 SSOT (logical 18000×10000)
   · v108 3D 레이어가 같은 좌표에 절차적 PBR 메시(난파선·나무 판자·나무 상자)와 기존 산호 아치·해초(GL)를 그린다.
   · kind: wreck(난파선) · plank(나무 판자 더미) · crate(부서진 나무 상자) · arch(산호 아치) · kelp(해초 수풀)
   · r = 은신/차단 반경(logical px) · safeMaxCm = 이 cm 이하의 작은 물고기만 들어가 숨는다(hidden).
     그보다 큰 포식자는 은신처 원을 관통하지 못하고 밀려나/우회한다(끼임 0 — aqPushOutOfCover) */
/* v116(#58484·#58546·#58549): 18곳(해저 한 줄) → 58곳 전역 배치 — 스폰(9000,9610) 첫 화면 안 7곳 + 바다 전역 8행×5열 격자 + 해저 띠.
   겹침 0 · 스폰 지점 포함 0 · 모든 원이 바다 경계(0..18000, 0..10005) 안. 바다가 빈 화면으로 보이던 문제 완치 */
const AQ_COVERS = [
  /* --- 스폰 즉시 화면(카메라 초기 9490 · view 700×1514) 안 7곳 --- */
  { id: 's-plank', kind: 'plank', x: 8760, y: 9510, r: 136, safeMaxCm: 58, ry: 0.08 },
  { id: 's-arch', kind: 'arch', x: 9235, y: 9470, r: 140, safeMaxCm: 74, ry: -0.1 },
  { id: 's-crate1', kind: 'crate', x: 8700, y: 9120, r: 118, safeMaxCm: 56, ry: 0.12 },
  { id: 's-arch2', kind: 'arch', x: 8990, y: 9020, r: 138, safeMaxCm: 76, ry: 0.04 },
  { id: 's-kelp', kind: 'kelp', x: 9310, y: 8980, r: 152, safeMaxCm: 66, ry: 0 },
  { id: 's-crate2', kind: 'crate', x: 9235, y: 9780, r: 120, safeMaxCm: 56, ry: -0.16 },
  { id: 's-plank2', kind: 'plank', x: 8775, y: 9830, r: 135, safeMaxCm: 58, ry: 0.1 },
  /* --- 전역 격자 (중층·해저·심해) --- */
  { id: 'wr-g01', kind: 'wreck', x: 1205, y: 655, r: 285, safeMaxCm: 120, ry: -0.03 },
  { id: 'pl-g02', kind: 'plank', x: 4908, y: 686, r: 138, safeMaxCm: 58, ry: -0.01 },
  { id: 'ar-g03', kind: 'arch', x: 8521, y: 717, r: 140, safeMaxCm: 74, ry: -0.14 },
  { id: 'cr-g04', kind: 'crate', x: 12224, y: 658, r: 120, safeMaxCm: 56, ry: 0.07 },
  { id: 'ke-g05', kind: 'kelp', x: 15887, y: 689, r: 152, safeMaxCm: 66, ry: 0.16 },
  { id: 'pl-g06', kind: 'plank', x: 1102, y: 1822, r: 138, safeMaxCm: 58, ry: 0.15 },
  { id: 'cr-g07', kind: 'crate', x: 4995, y: 1853, r: 120, safeMaxCm: 56, ry: -0.06 },
  { id: 'ke-g08', kind: 'kelp', x: 8418, y: 1884, r: 152, safeMaxCm: 66, ry: 0.04 },
  { id: 'pl-g09', kind: 'plank', x: 12311, y: 1825, r: 138, safeMaxCm: 58, ry: 0.02 },
  { id: 'ar-g10', kind: 'arch', x: 15784, y: 1856, r: 140, safeMaxCm: 74, ry: -0.07 },
  { id: 'ar-g11', kind: 'arch', x: 999, y: 2989, r: 140, safeMaxCm: 74, ry: -0.08 },
  { id: 'wr-g12', kind: 'wreck', x: 5172, y: 3020, r: 285, safeMaxCm: 120, ry: 0.04 },
  { id: 'pl-g13', kind: 'plank', x: 8225, y: 2961, r: 138, safeMaxCm: 58, ry: -0.15 },
  { id: 'ke-g14', kind: 'kelp', x: 12488, y: 2992, r: 152, safeMaxCm: 66, ry: 0.12 },
  { id: 'cr-g15', kind: 'crate', x: 15591, y: 3023, r: 120, safeMaxCm: 56, ry: -0.04 },
  { id: 'cr-g16', kind: 'crate', x: 1226, y: 4156, r: 120, safeMaxCm: 56, ry: -0.17 },
  { id: 'ke-g17', kind: 'kelp', x: 4929, y: 4187, r: 152, safeMaxCm: 66, ry: -0.15 },
  { id: 'cr-g18', kind: 'crate', x: 8542, y: 4128, r: 120, safeMaxCm: 56, ry: -0.09 },
  { id: 'ar-g19', kind: 'arch', x: 12155, y: 4159, r: 140, safeMaxCm: 74, ry: 0.19 },
  { id: 'wr-g20', kind: 'wreck', x: 15908, y: 4190, r: 285, safeMaxCm: 120, ry: 0.02 },
  { id: 'ke-g21', kind: 'kelp', x: 1123, y: 5323, r: 152, safeMaxCm: 66, ry: 0.01 },
  { id: 'ar-g22', kind: 'arch', x: 5016, y: 5264, r: 140, safeMaxCm: 74, ry: -0.01 },
  { id: 'wr-g23', kind: 'wreck', x: 8439, y: 5295, r: 285, safeMaxCm: 120, ry: 0.09 },
  { id: 'pl-g24', kind: 'plank', x: 12332, y: 5326, r: 138, safeMaxCm: 58, ry: -0.12 },
  { id: 'pl-g25', kind: 'plank', x: 15715, y: 5267, r: 138, safeMaxCm: 58, ry: -0.17 },
  { id: 'wr-g26', kind: 'wreck', x: 930, y: 6490, r: 285, safeMaxCm: 120, ry: 0.04 },
  { id: 'cr-g27', kind: 'crate', x: 5193, y: 6431, r: 120, safeMaxCm: 56, ry: 0.09 },
  { id: 'pl-g28', kind: 'plank', x: 8246, y: 6462, r: 138, safeMaxCm: 58, ry: 0.12 },
  { id: 'ke-g29', kind: 'kelp', x: 12509, y: 6493, r: 152, safeMaxCm: 66, ry: -0.02 },
  { id: 'ar-g30', kind: 'arch', x: 15612, y: 6434, r: 140, safeMaxCm: 74, ry: 0.01 },
  { id: 'pl-g31', kind: 'plank', x: 1247, y: 7567, r: 138, safeMaxCm: 58, ry: -0.12 },
  { id: 'ke-g32', kind: 'kelp', x: 4860, y: 7598, r: 152, safeMaxCm: 66, ry: 0.16 },
  { id: 'ar-g33', kind: 'arch', x: 8563, y: 7629, r: 140, safeMaxCm: 74, ry: 0.18 },
  { id: 'cr-g34', kind: 'crate', x: 12176, y: 7570, r: 120, safeMaxCm: 56, ry: -0.17 },
  { id: 'cr-g35', kind: 'crate', x: 15929, y: 7601, r: 120, safeMaxCm: 56, ry: 0.07 },
  { id: 'ar-g36', kind: 'arch', x: 1144, y: 8734, r: 140, safeMaxCm: 74, ry: 0.06 },
  { id: 'pl-g37', kind: 'plank', x: 5037, y: 8765, r: 138, safeMaxCm: 58, ry: -0.15 },
  { id: 'ke-g38', kind: 'kelp', x: 8370, y: 8706, r: 152, safeMaxCm: 66, ry: -0.01 },
  { id: 'wr-g39', kind: 'wreck', x: 12353, y: 8737, r: 285, safeMaxCm: 120, ry: -0.07 },
  { id: 'pl-g40', kind: 'plank', x: 15736, y: 8768, r: 138, safeMaxCm: 58, ry: 0.1 },
  /* --- 해저 띠 (바닥 근처 좌우 전역) --- */
  { id: 'pl-b41', kind: 'plank', x: 1600, y: 9560, r: 138, safeMaxCm: 58, ry: -0.04 },
  { id: 'cr-b42', kind: 'crate', x: 3300, y: 9620, r: 120, safeMaxCm: 56, ry: 0.07 },
  { id: 'ke-b43', kind: 'kelp', x: 5000, y: 9560, r: 152, safeMaxCm: 66, ry: 0.16 },
  { id: 'ar-b44', kind: 'arch', x: 6550, y: 9650, r: 140, safeMaxCm: 74, ry: -0.18 },
  { id: 'cr-b45', kind: 'crate', x: 7350, y: 9650, r: 120, safeMaxCm: 56, ry: 0.06 },
  { id: 'cr-b46', kind: 'crate', x: 10750, y: 9650, r: 120, safeMaxCm: 56, ry: -0.15 },
  { id: 'pl-b47', kind: 'plank', x: 11550, y: 9650, r: 138, safeMaxCm: 58, ry: 0.09 },
  { id: 'ar-b48', kind: 'arch', x: 12650, y: 9590, r: 140, safeMaxCm: 74, ry: 0 },
  { id: 'cr-b49', kind: 'crate', x: 14350, y: 9650, r: 120, safeMaxCm: 56, ry: 0.11 },
  { id: 'pl-b50', kind: 'plank', x: 16200, y: 9560, r: 138, safeMaxCm: 58, ry: -0.17 },
  { id: 'ke-b51', kind: 'kelp', x: 17400, y: 9560, r: 152, safeMaxCm: 66, ry: 0.19 }
];
/* v116: 은신처 좌표 검증용 — 겹침 목록(테스트·디버그) */
function aqCoverOverlaps(){ const o = []; for (let i = 0; i < AQ_COVERS.length; i++) for (let j = i + 1; j < AQ_COVERS.length; j++) { const a = AQ_COVERS[i], b = AQ_COVERS[j]; if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r) o.push([a.id, b.id]); } return o; }
/* x,y,cm 위치가 어느 은신처 안인가 — cm ≤ safeMaxCm 인 작은 물고기만 은신(hidden) */
function aqCoverAt(x, y, cm){
  for (let i = 0; i < AQ_COVERS.length; i++) { const c = AQ_COVERS[i]; if (!(cm <= c.safeMaxCm)) continue; const dx = x - c.x, dy = y - c.y; if (dx * dx + dy * dy <= c.r * c.r) return c; }
  return null;
}
/* A(공격자)가 B(대상)를 인식/포식할 수 있는가 — v127(#58546 '숨어도 보여야 공격하지'): 은신은 반투명 연출일 뿐
   인식·포식 차단이 아니다. 은신 중인 물고기도 그대로 보이고 공격 가능(공격자·대상 모두). */
function aqPerceives(hideIdA, bHidden, hideIdB){ return true; }
/* 은신처 원 밖의 가장 가까운 유효 좌표(수조 경계 클램프 포함 — 끼임 0: 원 밖 지점이 항상 존재하도록 원 경계로 미끄러짐) */
function aqNearestOutside(c, x, y, minX, maxX, minY, maxY){
  const r = c.r; const dx = x - c.x, dy = y - c.y; const d = Math.hypot(dx, dy);
  if (d >= r) return { x: x, y: y };
  let nx, ny;
  if (d > 1e-4) { nx = c.x + dx / d * r; ny = c.y + dy / d * r; } else { nx = c.x; ny = c.y - r; }
  nx = clamp(nx, minX, maxX); ny = clamp(ny, minY, maxY);
  if (Math.hypot(nx - c.x, ny - c.y) >= r - 1e-4) return { x: nx, y: ny };
  /* 수조 경계 클램프가 방사형 밀어내기를 잘라먹은 경우 → 원 경계를 따라 미끄러져 나간다 */
  const dy2 = ny - c.y; const h2 = r * r - dy2 * dy2;
  if (h2 > 0) {
    const h = Math.sqrt(h2); const L = c.x - h, R = c.x + h; let best = null;
    if (L >= minX - 1e-6 && L <= maxX + 1e-6) best = L;
    if (R >= minX - 1e-6 && R <= maxX + 1e-6 && (best == null || Math.abs(R - x) < Math.abs(best - x))) best = R;
    if (best != null) return { x: clamp(best, minX, maxX), y: clamp(ny, minY, maxY) };
  }
  const up = c.y - r, dn = c.y + r;
  if (up >= minY && up <= maxY) return { x: clamp(x, minX, maxX), y: up };
  if (dn >= minY && dn <= maxY) return { x: clamp(x, minX, maxX), y: dn };
  return { x: nx, y: ny };
}
/* 큰 물고기(cm > safeMaxCm)를 은신처 원 밖으로 밀어낸다 — 안쪽으로 향하던 속도 성분만 제거(접선 속도는 유지 → 부드럽게 미끄러짐) */
function aqPushOutOfCover(o, cm, minX, maxX, minY, maxY){
  if (!o) return false; let hit = false;
  for (let i = 0; i < AQ_COVERS.length; i++) {
    const c = AQ_COVERS[i]; if (cm <= c.safeMaxCm) continue;
    const dx = o.x - c.x, dy = o.y - c.y; if (dx * dx + dy * dy >= c.r * c.r) continue;
    const res = aqNearestOutside(c, o.x, o.y, minX, maxX, minY, maxY);
    if (res.x === o.x && res.y === o.y) continue;
    o.x = res.x; o.y = res.y; hit = true;
    const d = Math.hypot(dx, dy) || 1; const nxn = dx / d, nyn = dy / d; const vn = (o.vx || 0) * nxn + (o.vy || 0) * nyn;
    if (vn < 0) { o.vx = (o.vx || 0) - vn * nxn; o.vy = (o.vy || 0) - vn * nyn; }
  }
  return hit;
}
const AQ_BIOME_NAMES = ['산호초 맑은 바다', '에메랄드 해초 숲', '황금 노을 만', '깊은 남색 심해', '빙하 북극해', '신비한 발광 해구'];
const AQ_BIOME_SHORT = ['산호초 바다', '해초 숲', '노을 만', '깊은 심해', '북극 빙하', '발광 해구'];
const AQ_BIOME_TINY = ['산호초', '해초 숲', '노을 만', '심해', '빙하', '해구']; /* v103: 상단 안내 바 1줄 전용 초단축 */
function aqBiomeIdx(stage){ return ((Math.floor((Math.max(1, Math.round(stage || 1)) - 1) / 5) % 6) + 6) % 6; } /* v84: 31+ 도 5판 단위 6바이옴 무한 순환 */
const AQ_CYCLE = 60, AQ_FZ_DUR = 15;           // (구) 60초 주기 먹이 폭주 — v89 부터 콤보 게이지 100 충전형 FRENZY(6초) 로 전환
const AQ_FRENZY_DUR = 6;                       // v89: FRENZY(광란 모드) 지속 초
const AQ_SHELL_EVERY = [17, 25];               // v89: 황금 보물 조개 등장 간격(초)
const AQ_Q = '?v=37';
const AQ_BASE = 'assets/artpack/survival-aqua/';
const AQ_IMG = {};
function aqImg(n){
  let im = AQ_IMG[n];
  if (!im) { im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = AQ_BASE + n + '.webp' + AQ_Q; AQ_IMG[n] = im; }
  return im;
}
let AQ_BG = null;
function aqBgImg(){
  if (!AQ_BG) { AQ_BG = new Image(); AQ_BG.alt = ''; AQ_BG.decoding = 'async'; AQ_BG.src = 'assets/minigames/v106-aqua/aqua-bg.jpg' + AQ_Q; }
  return AQ_BG;
}
const AQ_ART_NAMES = ['shrimp', 'clown', 'blue_tang', 'puffer', 'jelly', 'turtle', 'angler', 'shark', 'orca', 'gold', 'pearl', 'bubble'];

/* 먹이 물고기 — 3D 로우폴리 클레이 통일 화풍 (survival-aqua) */
/* v50(#48547): 53초에 200cm 독주하던 과속 성장 완화 — 잡몹 XP·펠릿·황금 변종 하향 */
const AQ_FOOD = {
  shrimp:    { r: 11, xp: 3,   spd: 152, name: '테트라',   col: '#ffcf9e' },
  clown:     { r: 16, xp: 5,   spd: 124, name: '흰동가리', col: '#ffab5a' },
  blue_tang: { r: 21, xp: 8,   spd: 142, name: '파랑돔',   col: '#69c8ff' },
  jelly:     { r: 23, xp: 9,   spd: 52,  name: '해파리',   col: '#d6a8ff' },
  turtle:    { r: 31, xp: 14,  spd: 70,  name: '바다거북', col: '#8fdc8a' },
  puffer:    { r: 35, xp: 18,  spd: 78,  name: '복어',     col: '#ffd45e' },
  angler:    { r: 44, xp: 26,  spd: 92,  name: '아귀',     col: '#b48cff' },
  shark:     { r: 58, xp: 50,  spd: 112, name: '상어',     col: '#9fd0ff' },
  orca:      { r: 80, xp: 80,  spd: 122, name: '대왕상어', col: '#c8d8f0' }
};
const AQ_GOLD = { r: 22, xp: 44, spd: 168, name: '황금 금붕어', col: '#ffd84a' };
/* v120(#59620): 3D 아쿠아 초반 종 다양화 — 이미 로드된 35종(cute_fish_pack) + 10종(golly_reef) 중 크기대가 맞는 종을
   타입별로 폭넓게 섞는다. f.type(밸런스·XP·2D 폴백)은 그대로 두고, 3D 모델 종만 f.sk 로 고른다(화면 크기는 타입 기준 eff 1:1 유지). */
/* v160(#44178): 까만 물고기 정리 — black_lion_fish · armored_catfish(거의 순검정) · humphead(흑록)는
   먹이 스킨 풀에서 밝은 모델로 교체한다(풀 길이는 유지 — 순환 백 난수 소비 불변). 검은 몸이 물속에서 장식/그림자처럼
   보이고, 치어 때는 큼(23~42cm)아서 먹지도 못해 '먹지도 못하는 까만 물고기'로 보였다. 컬렉션 종(SP_GLB)으로는 그대로 유지 */
const AQ_FOOD_SKINS = {
  shrimp:    ['tetra', 'cardinal_fish', 'zebra_clown_fish', 'royal_gramma', 'mandarin_fish', 'fish_angel', 'moorish_idol', 'fish_striped'],
  clown:     ['clownfish', 'goldfish', 'butterfly_fish', 'flatfish', 'flower_horn', 'piranha'],
  blue_tang: ['blue_tang', 'yellow_tang', 'tang', 'parrot_fish', 'betta', 'fish_school'],
  jelly:     ['jellyfish', 'seahorse', 'octopus'],
  turtle:    ['sea_turtle', 'turbot', 'blobfish'],
  puffer:    ['puffer', 'fish_puffer', 'cowfish', 'lionfish'],
  angler:    ['anglerfish', 'lionfish', 'coral_grouper', 'red_snapper', 'swordfish', 'sunfish', 'tuna'],
  shark:     ['shark', 'reef_shark', 'swordfish', 'tuna'],
  orca:      ['goblin_shark', 'swordfish', 'tuna']
};
/* v127(#59620): 초반 순환 다양화 — 타입별 셔플 백(bag)을 한 바퀴 다 쓰기 전에는 같은 종이 다시 나오지 않고,
   연속 스폰에서도 바로 앞 종과 겹치지 않게 교환한다. f.type(밸런스·XP·크기·포식 판정)은 그대로라 밸런스 변화 0. */
function aqSkinShuffle(arr){
  const b = arr.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = b[i]; b[i] = b[j]; b[j] = t; }
  return b;
}
function aqPickFoodSkin(type, G){
  const arr = AQ_FOOD_SKINS[type]; if (!arr || !arr.length) return null;
  if (!G || typeof G !== 'object') return arr[(Math.random() * arr.length) | 0];
  const bag = G._skBag || (G._skBag = {});
  let b = bag[type];
  if (!b || !b.length) {
    b = aqSkinShuffle(arr);
    /* 새 바퀴 첫 종이 직전 종과 같으면 다른 종과 자리를 바꿔 연속 중복 차단 */
    if (b.length > 1 && b[b.length - 1] === G._skLast) { const j = (Math.random() * (b.length - 1)) | 0; const t = b[b.length - 1]; b[b.length - 1] = b[j]; b[j] = t; }
    bag[type] = b;
  }
  let sk = b.pop();
  if (sk === G._skLast && b.length) { const alt = b.pop(); b.push(sk); sk = alt; }
  G._skLast = sk;
  const seen = G._skSeen || (G._skSeen = {});
  seen[sk] = (seen[sk] || 0) + 1;
  return sk;
}
const AQ_RIVAL_DEF = [
  /* v44: AI 경쟁자 12마리 (구 8) — 서로 작은 물고기를 삼키고 실시간 성장 */
  /* v75(#53490): 한글 종 이름 제거 — 모든 라이벌은 스폰 때 .io 스타일 랜덤 영문 닉네임을 중복 없이 배정받는다 */
  { art: 'clown',     spd: 136 },
  { art: 'blue_tang', spd: 146 },
  { art: 'puffer',    spd: 118 },
  { art: 'jelly',     spd: 104 },
  { art: 'turtle',    spd: 98  },
  { art: 'angler',    spd: 136 },
  { art: 'shark',     spd: 142 },
  { art: 'orca',      spd: 134 },
  { art: 'shark',     spd: 148 },
  { art: 'orca',      spd: 123 },
  { art: 'angler',    spd: 140 },
  { art: 'puffer',    spd: 122 }
];
/* v44: 주기적 강적 AI 난입 풀 — 상어·고블린상어(대왕)·아귀 */
const AQ_INTRUDERS = [
  /* v75(#53490): 난입 물고기도 스폰 때마다 랜덤 영문 닉네임 (현재 살아있는 이름·이번 판 사용 이름과 중복 0) */
  { art: 'shark',  spd: 148 },
  { art: 'orca',   spd: 136 },
  { art: 'angler', spd: 153 },
  { art: 'shark',  spd: 163 },
  { art: 'orca',   spd: 148 },
  { art: 'angler', spd: 159 }
];
/* v75(#53490) → v103(#56158) → v134: 실제 사람 유저 같은 자연스러운 게임 닉네임 풀(168종, 한글·영문·숫자·밑줄 조합 · 중복 0).
   '라이벌 1'·'봇A' 같은 기계적 이름은 쓰지 않는다 — 라이벌 12 + 난입 6 전원이 스폰/새 판 시작 때 중복 없이 랜덤 배정받는다. */
const AQ_NICK_POOL = [
  '민준99', '서연', '하늘바람', '초코우유', '재민', '은지', '바다소년', '지우', '감자튀김', '예린',
  '도윤7', '하은', '시우_7', '지민22', '수빈', '현우04', '소율', '준서', '지호', '예준',
  '민서', '하린', '도현', '로아', '별이', '달빛', '구름이', '딸기우유', '복숭아', '수박화채',
  '바다거북', '산호초', '파도소리', '여름밤', '겨울바다', '아침햇살', '늦잠쟁이', '배고픈상어', '물고기왕', '참치마요',
  '연어초밥', '새우튀김', '오징어', '문어다리', '아기상어', '고래밥', '해달이', '바다표범', '펭귄씨', '독도새우',
  'jinho_k', 'Luna07', 'momo92', 'shark_j', 'leo_x', 'blue_k', 'sumin', 'min_s', 'koko', 'ha_neul',
  'seoyeon2', 'jimin_0', 'yuna22', 'dohyun', 'minji01', 'juno_7', 'haru_k', 'seo_a', 'toto88', 'nemo_x',
  'coral_7', 'sky_blue', 'whale99', 'piyu_0', 'choi_s',
  /* v134: 친근한 한국 게임 유저 닉네임 확대 — '아쿠아 = 진짜 사람들 느낌' */
  '바다거북이', '민트초코', '잠만보', '새우깡', '파도타기', '쿠키런너', '물고기러버',
  '상어조아', '해파리춤', '딱새우', '멸치볶음', '조개구이', '생선구이', '회덕후', '초밥장인',
  '냠냠왕', '먹방대장', '배고파요', '심심해요', '수족관지기', '어항청소부', '금붕어짱', '열대어',
  '니모친구', '도리짱', '가오리날개', '해마기사', '거북이왕', '문어빵', '오징어링', '게딱지', '조개왕',
  '바다향기', '소금바람', '파란바다', '깊은바다', '바다수영', '물개씨', '고등어구이', '갈치조림',
  '삼치마요', '연어사시미', '참다랑어', '쭈꾸미', '낙지볶음', '키조개', '해삼이', '성게알', '전복죽',
  '물회최고', '냉면러버', '수영장왕', '물놀이', '여름휴가', '바캉스', '통통이', '배볼룩', '물고기박사',
  '바다탐험대', '잠수왕', '오리발', '물안경', '스노클링', '소라게', '산호지기', '해초요정', '물방울',
  '거품왕', '아쿠아러버', '바다맛집', '생선가게', '회전초밥', '냠냠냠', '쫄깃쫄깃', '동글동글',
  '반짝반짝', '두근두근', '심쿵이', '몽글이', '구름빵', '꿀잠자', '오후산책', '주말농장', '바다캠핑',
  '등대지기', '해적왕', '보물찾기', '지도왕', '나침반', '잠수함', '요트왕', '서핑왕', '수상스키'
];
function aqNickShuffle(a){
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
/* v75(#53490): 닉네임 배정 — 한 바퀴(48종) 소진 전에는 같은 이름이 다시 나오지 않고, 현재 살아있는/리스폰 대기 중인 물고기와 절대 겹치지 않는다 */
function aqTakeNick(G){
  const alive = Object.create(null);
  for (let i = 0; i < G.rivals.length; i++) { const r = G.rivals[i]; if (r.alive || (r.respawnT || 0) > 0) alive[r.name] = 1; }
  if (!G.nickUsed) G.nickUsed = Object.create(null);
  if (!G.nickBag || !G.nickBag.length) {
    let avail = AQ_NICK_POOL.filter(n => !G.nickUsed[n] && !alive[n]);
    if (!avail.length) { G.nickUsed = Object.create(null); avail = AQ_NICK_POOL.filter(n => !alive[n]); }
    if (!avail.length) avail = AQ_NICK_POOL.slice();
    G.nickBag = aqNickShuffle(avail);
  }
  let nm = G.nickBag.pop();
  while (nm && alive[nm] && G.nickBag.length) nm = G.nickBag.pop();
  if (!nm || alive[nm]) { const relax = AQ_NICK_POOL.filter(n => !alive[n]); nm = relax.length ? relax[Math.floor(Math.random() * relax.length)] : AQ_NICK_POOL[Math.floor(Math.random() * AQ_NICK_POOL.length)]; }
  G.nickUsed[nm] = (G.nickUsed[nm] || 0) + 1;
  return nm;
}
/* ================================================================ v134: 아쿠아 AI '진짜 사람들' 개편
   · 개인별 플레이 성향 4타입(헌터형·먹보형·은신형·유유자적형) — 같은 바다에서도 봇마다 목표·속도·반응이 다르다
   · 인간미 있는 움직임: 방향 제한 조향(관성) · 가끔 0.3~0.8초 멈칫 · 먹이 뺏기면 선회 · 천적 가까우면 급부스트 회피
   · 드물게 짧은 말풍선(앗! · ㅋㅋ · 도망쳐! · 나이스 · 으악) — 전역 간격 + 개별 쿨타임으로 남발하지 않는다 */
const AQ_TRAITS = ['hunter', 'glutton', 'hider', 'drifter'];
const AQ_TRAIT_KO = { hunter: '헌터형', glutton: '먹보형', hider: '은신형', drifter: '유유자적형' };
const AQ_TRAIT_SPEC = {
  /* v142: 넓은 바다(18000×10000) 스케일에 맞게 봇 먹이 탐지 반경을 합리적으로 확장(300~560 → 900~1400)
     먹보형이 가장 넓게(1400) · 은신형·유유자적형은 중간 · 헌터형은 사냥감 우선이라 foodR 은 가장 좁게(900, prey 우선은 aqRivalPick 그대로) */
  hunter:  { spd: 1.00, turn: 3.4, huntR: 620, playerR: 540, foodR: 900,  fleeR: 200, evade: 1.40, hangP: 0.035, stalk: 0.84, lunge: 1.20 },
  glutton: { spd: 0.94, turn: 2.7, huntR: 230, playerR: 230, foodR: 1400, fleeR: 230, evade: 1.35, hangP: 0.050, safePad: 190 },
  hider:   { spd: 0.92, turn: 3.0, huntR: 260, playerR: 240, foodR: 1100, fleeR: 280, evade: 1.50, hangP: 0.045, coverR: 900 },
  drifter: { spd: 0.80, turn: 2.1, huntR: 200, playerR: 180, foodR: 1000, fleeR: 320, evade: 1.80, hangP: 0.070 }
};
const AQ_CHAT_COMMON = ['앗!', 'ㅋㅋ', '도망쳐!', '나이스', '으악', '냠냠', '배고파~', '심심해', '쉿…'];
const AQ_CHAT_TRAIT = {
  hunter:  ['찾았다!', '냠냠', '나이스', '잡았다!'],
  glutton: ['냠냠', '배고파~', '맛있다', '한 입만'],
  hider:   ['쉿…', 'ㅋㅋ', '앗!', '조용히…'],
  drifter: ['ㅋㅋ', '여유~', '심심해', '앗!']
};
function aqHumanState(G){ return G._human || (G._human = { hangs: 0, steals: 0, evades: 0, chats: 0, chatLog: [] }); }
function aqTraitOf(r){ const k = r && r.trait; return (k && AQ_TRAIT_SPEC[k]) ? k : 'glutton'; }
function aqTraitSpec(r){ return AQ_TRAIT_SPEC[aqTraitOf(r)]; }
function aqTraitForIndex(i){ return AQ_TRAITS[((i | 0) % AQ_TRAITS.length + AQ_TRAITS.length) % AQ_TRAITS.length]; }
/* 드물게 짧은 말풍선 — 개별 쿨타임(10~20초) + 전역 간격(3.2초)으로 과도하지 않게 */
function aqRivalEmote(G, r, text){
  if (!G || !r || !r.alive) return false;
  if ((r.chatCd || 0) > 0 || (G._chatGap || 0) > 0) return false;
  let msg = text;
  if (!msg) { const pool = AQ_CHAT_TRAIT[aqTraitOf(r)] || AQ_CHAT_COMMON; msg = pool[(Math.random() * pool.length) | 0]; }
  const dur = rnd(0.9, 1.3);
  r.chat = { text: msg, t: 0, dur: dur };
  r.chatCd = rnd(10, 20);
  G._chatGap = 3.2;
  const hs = aqHumanState(G); hs.chats++;
  if (hs.chatLog.length < 32) hs.chatLog.push({ t: +G.t.toFixed(1), name: r.name, text: msg, dur: +dur.toFixed(2) });
  return true;
}
/* 먹이를 다른 봇·플레이어에게 뺏긴 순간 — 그 먹이를 쫒던 봇은 멈칫 후 뺏어간 쪽 반대 방향으로 선회한다 */
function aqRivalStealReact(G, item, thief){
  if (!G || !item || !G.rivals || !G.rivals.length) return 0;
  const ix = +item.x || 0, iy = +item.y || 0; let n = 0;
  for (let qi = 0; qi < G.rivals.length; qi++) {
    const q = G.rivals[qi]; if (!q || !q.alive || q === thief) continue;
    if (q._tgtFood !== item) continue;
    q._tgtFood = null; q.stolenT = rnd(0.55, 0.9); q.think = rnd(0.45, 0.8); q.chase = 0.5; q.tKind = 'stolen';
    let bx = q.x - (thief ? thief.x : ix), by = q.y - (thief ? thief.y : iy);
    if (Math.hypot(bx, by) < 1) { bx = q.x - ix; by = q.y - iy; }
    const bl = Math.hypot(bx, by) || 1; const ang = Math.atan2(by / bl, bx / bl) + rnd(-0.7, 0.7);
    q.tx = q.x + Math.cos(ang) * 260; q.ty = q.y + Math.sin(ang) * 260;
    /* 뻗어간 쪽 반대 방향으로 목표를 주되, 조향 제한 때문에 한 번에 확 꺾이지 않고 자연스럽게 휘어진다 */
    q.stolenAng = ang; n++;
    aqHumanState(G).steals++;
    if (Math.random() < 0.45) aqRivalEmote(G, q, Math.random() < 0.5 ? '앗!' : '아아…');
  }
  return n;
}
function aqRivalCoverNear(r, cm, maxD){
  let best = null, bd = maxD || 900;
  for (let ci = 0; ci < AQ_COVERS.length; ci++) { const c = AQ_COVERS[ci]; if (cm > c.safeMaxCm) continue; const d = Math.hypot(c.x - r.x, c.y - r.y); if (d < bd) { bd = d; best = c; } }
  return best ? { c: best, d: bd } : null;
}
/* 성향별 목표 선택 — aqStep 이 매 think 마다 부르고, 테스트도 같은 함수를 직접 호출한다 */
function aqRivalPick(G, r, rel, i, dp){
  const trait = aqTraitOf(r), T = AQ_TRAIT_SPEC[trait], rCm = rel.rCm;
  let prey = null, preyD = 1e9, preyKind = null;
  if (rel.dangerous && dp < T.playerR && !G.frenzy) { prey = G.p; preyD = dp; preyKind = 'player'; }
  for (let k2 = 0; k2 < G.rivals.length; k2++) {
    const o = G.rivals[k2]; if (o === r || !o.alive) continue;
    const oEff = aqEffOf(o.size, o._vk || aqVisKof(o.art, k2 + (G.stage | 0)));
    if (!(rCm > aqCmOf(oEff))) continue;
    const d2 = Math.hypot(o.x - r.x, o.y - r.y);
    if (d2 < T.huntR && d2 < preyD) { preyD = d2; prey = o; preyKind = 'rival'; }
  }
  let food = null, foodD = 1e9;
  for (let k = 0; k < G.foods.length; k++) {
    const f = G.foods[k]; if (f.dead || f.gold || f.sp) continue;
    if (!(rCm > aqCmOf(aqFoodEff(f)))) continue;
    const d = Math.hypot(f.x - r.x, f.y - r.y);
    if (d >= T.foodR || d >= foodD) continue;
    if (trait === 'glutton') {
      /* 먹보형: 큰 천적 근처의 위험한 먹이는 피하고 안전한 먹이만 파밍 */
      const pad = T.safePad || 180; let safe = true;
      if (G.size > r.size && Math.hypot(f.x - G.p.x, f.y - G.p.y) < pad) safe = false;
      if (safe) for (let k2 = 0; k2 < G.rivals.length; k2++) { const o = G.rivals[k2]; if (o === r || !o.alive) continue; const oEff = aqEffOf(o.size, o._vk || aqVisKof(o.art, k2 + (G.stage | 0))); if (aqCmOf(oEff) > rCm && Math.hypot(f.x - o.x, f.y - o.y) < pad) { safe = false; break; } }
      if (!safe) continue;
    }
    foodD = d; food = f;
  }
  if (trait === 'hunter') {
    if (prey) return { target: prey, kind: preyKind };
    if (food) return { target: food, kind: 'food' };
  } else if (trait === 'hider') {
    /* v142: 살아 있는 바다 — 봇 주변에 늘 먹이가 있어도 은신형은 '은신처 근처'라는 성향을 잃지 않는다.
       코앞(≤170px)의 먹이만 잡아채고, 아니면 가까운 은신처로 숨어 지나가는 먹이를 기다린다 */
    const cov = aqRivalCoverNear(r, rCm, T.coverR || 900);
    if (food && (!cov || foodD < 170)) return { target: food, kind: 'food' };
    if (prey && preyD < 220) return { target: prey, kind: preyKind };
    if (cov) return { target: { x: cov.c.x, y: cov.c.y }, kind: 'hide' };
    if (food) return { target: food, kind: 'food' };
  } else if (trait === 'drifter') {
    if (food && Math.random() < 0.86) return { target: food, kind: 'food' };
    if (prey && preyD < 180 && Math.random() < 0.55) return { target: prey, kind: preyKind };
    if (food) return { target: food, kind: 'food' };
  } else { /* glutton */
    if (food) return { target: food, kind: 'food' };
    if (prey && preyD < 230) return { target: prey, kind: preyKind };
  }
  return null;
}
/* v44: 먹이 펠릿 · 진주알(알) · 보물상자 — 로블록스 Fish Eat Fish 식 수집 아이템 */
const AQ_SPECIAL = {
  pellet: { r: 6,  xp: 1,  spd: 22, name: '먹이 알갱이', col: '#ffe2a0' },
  /* v168(44393): 먹이 폭주! 주황(#FF8A00)·빨강(#FF3B30) 먹이 알갱이 비 — 3D 는 InstancedMesh 1콜(A3.rainIM) */
  rain:   { r: 7,  xp: 15, spd: 0,  name: '폭주 먹이',   col: '#FF8A00' },
  egg:    { r: 14, xp: 26, spd: 0,  name: '진주알',     col: '#ffd0ee' },
  chest:  { r: 20, xp: 50, spd: 0,  name: '보물상자',   col: '#ffd45e' },
  shell:  { r: 20, xp: 70, spd: 0,  name: '황금 보물 조개', col: '#ffe066' },   /* v89: 바닥에 반짝 ✨ — 먹으면 대량 코인 + 속도 버스트 */
  /* v103(#55892): 참고게임(Fish Eat Fish·Hungry Shark) 핵심 재미 — 바다 특수 아이템 3종 */
  magnet: { r: 18, xp: 22, spd: 0,  name: '별가사리 진주', col: '#7FF3FF' },   /* v135(#62715): 자석 진주(480px 흡입) 제거 — 등장 시 별가사리로 대체 */
  shield: { r: 18, xp: 22, spd: 0,  name: '방패 거품', col: '#8CE690' },   /* 천적 피격·포식 1회 완벽 방어(튕겨내기) */
  star:   { r: 18, xp: 26, spd: 0,  name: '별가사리',  col: '#FFD45E' }    /* 6초간 획득 XP·성장 2배 */
};
/* v103(#55892): 바다 특수 아이템 지속 시간 · 큰 천적 돌진 예고/돌진 상수 */
const AQ_MAGNET_T = 5.0, AQ_MAGNET_R = 480, AQ_STAR_T = 6.0, AQ_STAR_XP = 2, AQ_STAR_GROW = 2.0;
/* v135(#62715): 과도한 자석(480px 화면 전체 흡입) 제거 — 평소엔 자동 흡입 0 · 별가사리/FRENZY 일 때만 입 바로 앞(먹기 반경×1.6)을 잠깐 가볍게 끌어당긴다 */
const AQ_SUCK_R_K = 1.6, AQ_SUCK_R_K_FZ = 2.0, AQ_SUCK_SPD = 420, AQ_SUCK_SPD_FZ = 620; /* v177: 300/420 → 420/620 (별가사리·FRENZY 흡입 +40~48%) */
/* v168(44393): 먹이 폭주! 비 — 주황·빨강 알갱이 낙하(3D InstancedMesh 1콜) · 알 부화 황금알 누적 */
const AQ_RAIN_COLORS = ['#FF8A00', '#FF3B30'], AQ_RAIN_CAP = 110, AQ_RAIN_RATE = 0.055, AQ_RAIN_XP = 15, AQ_RAIN_FALL = [150, 290];
const AQ_GOLD_EGG_PER_EATS = 12; /* 연속 포식 12마리마다 황금알 +1 (실시간 ×N 누적) */
/* v162(#68803): 경고 포식자 돌진 밸런스 — 예고(telegraph) 0.6→1.0초 확대 · 돌진 최고 속도 680→460px/s 하향 · 0.36→0.44초
   (돌진 거리 245→202px — 급발진/순간이동 체감 제거, 붉은 ! 경고를 보고 충분히 피할 수 있다) */
const AQ_DASH_RANGE = 400, AQ_DASH_WARN = 1.0, AQ_DASH_TIME = 0.44, AQ_DASH_SPEED = 460, AQ_DASH_CD = [4.5, 7.0]; /* v106: 어그로 감지 반경 440→400 살짝 축소 */
const AQ_RIVAL_COL = ['#ffb15c', '#6cc8ff', '#ffe066', '#d6a8ff', '#8fdc8a', '#b48cff', '#9fd0ff', '#e8eefc'];
/* v46(?v=46): 알 부화 이벤트(#47234) — 진주알(알)을 먹으면 미니 팝업으로 부화 연출 + 버프/희귀 스킨 해금 */
const AQ_HATCH_BUFFS = {
  speed:  { ko: '질풍 지느러미', desc: '이동 속도 +25% · 12초', col: '#7FF3FF' },
  growth: { ko: '통통 성장 가속', desc: '몸집 성장 +25% · 12초', col: '#8CE690' },
  xp:     { ko: '황금 아가미',   desc: 'XP 획득 ×2 · 12초',      col: '#FFD45E' }
};
/* v93(#55037): 내 물고기 — 보유 3D GLB 물고기를 실제 플레이어 물고기로 연결 (재색칠 스킨 ❌)
   v114(#57778·#57789): assets/models/fish/cute 35종 + assets/models/golly_reef 수생 10종 = 45종 전부를 AQ_FISH_SPECIES 에 연결.
   grade: 일반/희귀/영웅/전설(종 등급) 한글 통일 · bonus: 장착하면 이번 판 능력치(성장·속도·XP%)에 영구 적용
   img: assets/artpack/survival-aqua/fish-<img>.webp — 17종은 실제 3D 렌더 썸네일, 나머지는 fb:1 + 기존 썸네일(img) + fx(CSS hue 필터) +
        그라데이션 배경 폴백 → 누락 썸네일 404·깨진 아이콘 0건. cfx: 2D 캔버스 폴백용 필터, glb: 3D GLB 파일 키(AQ_SPECIES_GLB) */
const AQ_SPECIES_GRADE = {
  common:    { ko: '일반', col: '#5C6B68', ring: '#8FA29D', order: 0 },
  rare:      { ko: '희귀', col: '#1E78B8', ring: '#4FA8E6', order: 1 },
  epic:      { ko: '영웅', col: '#6A3FC6', ring: '#9C7BF0', order: 2 },
  legendary: { ko: '전설', col: '#B4520A', ring: '#F4B63F', order: 3 }
};
const AQ_SPECIES_IMG_BASE = 'assets/artpack/survival-aqua/';
/* v114: 신규 29종 중 만타가오리(실제 fish-manta 썸네일 有) 외 28종은 기존 3D 썸네일 + CSS 필터로 색 구분 (파일 404 0건) */
function _aqFb(ko, grade, img, fx, bonus, desc){ return { ko: ko, grade: grade, img: img, fb: 1, fx: fx, cfx: fx, bonus: bonus, desc: desc }; }
const AQ_FISH_SPECIES = {
  /* ---- v93 기존 16종 (썸네일 = 실제 3D 렌더 fish-*.webp) ---- */
  clownfish:   { ko: '흰동가리',     grade: 'common',    img: 'fish-clownfish',   bonus: { speed: 4 },                      desc: '빠른 지느러미' },
  tetra:       { ko: '네온테트라',   grade: 'common',    img: 'fish-tetra',       bonus: { xpMul: 4 },                      desc: '작고 날랜 무리 물고기' },
  blue_tang:   { ko: '블루탱',       grade: 'common',    img: 'fish-blue_tang',   bonus: { growth: 4 },                     desc: '탱글탱글 몸집' },
  yellow_tang: { ko: '노랑양놀래기', grade: 'common',    img: 'fish-yellow_tang', bonus: { speed: 5 },                      desc: '노란 물결' },
  puffer:      { ko: '복어',         grade: 'rare',      img: 'fish-puffer',      bonus: { growth: 7, speed: 3 },           desc: '부풀어 오르는 복어' },
  butterfly:   { ko: '나비고기',     grade: 'rare',      img: 'fish-butterfly',   bonus: { speed: 8 },                      desc: '나비처럼 유영' },
  cowfish:     { ko: '카우피시',     grade: 'rare',      img: 'fish-cowfish',     bonus: { growth: 8 },                     desc: '뿔 달린 튼튼한 몸' },
  jelly:       { ko: '해파리',       grade: 'rare',      img: 'fish-jelly',       bonus: { xpMul: 8 },                      desc: '몽글몽글 XP 흡수' },
  angler:      { ko: '아귀',         grade: 'epic',      img: 'fish-angler',      bonus: { xpMul: 12, growth: 4 },          desc: '심해의 유혹' },
  koi:         { ko: '비단잉어',     grade: 'epic',      img: 'fish-koi',         bonus: { speed: 12 },                     desc: '물결처럼 유영하는 잉어' },
  turtle:      { ko: '바다거북',     grade: 'epic',      img: 'fish-turtle',      bonus: { growth: 12 },                    desc: '은은한 거북의 성장' },
  parrot:      { ko: '앵무고기',     grade: 'epic',      img: 'fish-parrot',      bonus: { growth: 6, speed: 6, xpMul: 6 }, desc: '화려한 비늘' },
  shark:       { ko: '상어',         grade: 'legendary', img: 'fish-shark',       bonus: { speed: 14, xpMul: 6 },           desc: '바다의 사냥꾼' },
  humphead:    { ko: '쥐돔',         grade: 'legendary', img: 'fish-humphead',    bonus: { growth: 16 },                    desc: '거대한 이마' },
  swordfish:   { ko: '황새치',       grade: 'legendary', img: 'fish-swordfish',   bonus: { speed: 18 },                     desc: '바다를 가르는 창' },
  goblin_shark:{ ko: '대왕상어',     grade: 'legendary', img: 'fish-goblin_shark',bonus: { growth: 10, speed: 10, xpMul: 8 }, desc: '심해의 제왕' },
  /* ---- v114(#57778): cute_fish_pack 나머지 19종 ---- */
  cardinal_fish:    _aqFb('카디널피시',   'common', 'fish-tetra',        'hue-rotate(325deg) saturate(1.7) brightness(1.02)', { speed: 4 },  '붉은 무리 물고기'),
  zebra_clown_fish: _aqFb('얼룩 흰동가리', 'common', 'fish-clownfish',    'hue-rotate(18deg) saturate(.85) brightness(1.04)', { growth: 4 }, '흰 줄무늬 흰동가리'),
  tang:             _aqFb('탱',           'common', 'fish-blue_tang',    'hue-rotate(28deg) saturate(1.25)',                  { speed: 4 },  '푸른 탱'),
  goldfish:         _aqFb('금붕어',       'common', 'fish-koi',          'hue-rotate(-12deg) saturate(1.5) brightness(1.08)', { growth: 5 }, '동그란 금붕어'),
  red_snapper:      _aqFb('붉돔',         'common', 'fish-clownfish',    'hue-rotate(-26deg) saturate(1.6)',                  { speed: 5 },  '붉은 도미'),
  flatfish:         _aqFb('가자미',       'common', 'fish-yellow_tang',  'hue-rotate(52deg) saturate(.9) brightness(.95)',    { growth: 5 }, '바닥에 엎드린 가자미'),
  turbot:           _aqFb('광어',         'common', 'fish-turtle',       'hue-rotate(22deg) saturate(.85)',                   { growth: 6 }, '넓적한 광어'),
  fish_school:      _aqFb('물고기 떼',    'common', 'fish-tetra',        'hue-rotate(32deg) saturate(1.3)',                   { xpMul: 5 },  '떼 지어 헤엄치는 무리'),
  fish_striped:     _aqFb('줄무늬 물고기', 'common', 'fish-tetra',        'hue-rotate(168deg) saturate(.75) brightness(1.05)', { speed: 4 },  '고운 줄무늬 물고기'),
  blue_goldfish:    _aqFb('푸른 금붕어',  'rare',   'fish-koi',          'hue-rotate(152deg) saturate(1.7) brightness(1.04)', { xpMul: 5 },  '사파이어 금붕어'),
  moorish_idol:     _aqFb('무어리시 돌',  'rare',   'fish-yellow_tang',  'hue-rotate(192deg) contrast(1.12) saturate(.9)',    { speed: 6 },  '검노랑 나비고기'),
  royal_gramma:     _aqFb('로얄 그라마',  'rare',   'fish-yellow_tang',  'hue-rotate(248deg) saturate(1.6)',                  { xpMul: 7 },  '보라 왕관 물고기'),
  mandarin_fish:    _aqFb('만다린피시',   'rare',   'fish-butterfly',    'hue-rotate(40deg) saturate(1.55)',                  { speed: 8 },  '화려한 만다린'),
  blobfish:         _aqFb('블롭피쉬',     'rare',   'fish-cowfish',      'hue-rotate(310deg) saturate(.55) brightness(1.06)', { growth: 8 }, '몽글몽글 블롭피쉬'),
  flower_horn:      _aqFb('꽃뿔고기',     'rare',   'fish-cowfish',      'hue-rotate(92deg) saturate(1.3)',                   { growth: 7 }, '이마에 꽃뿔이 난 고기'),
  piranha:          _aqFb('피라냐',       'rare',   'fish-tetra',        'hue-rotate(-16deg) saturate(1.9) contrast(1.18) brightness(.94)', { speed: 7, xpMul: 4 }, '날카로운 이빨의 피라냐'),
  betta:            _aqFb('베타',         'rare',   'fish-butterfly',    'hue-rotate(288deg) saturate(1.6) brightness(1.03)', { speed: 9 },  '흐드러진 지느러미 베타'),
  fish_angel:       _aqFb('엔젤피시',     'rare',   'fish-butterfly',    'hue-rotate(165deg) saturate(1.35)',                 { xpMul: 6 },  '천사 날개의 엔젤피시'),
  fish_puffer:      _aqFb('산호 복어',    'rare',   'fish-puffer',       'hue-rotate(36deg) saturate(1.35)',                  { growth: 6 }, '산호초의 동글 복어'),
  seahorse:         _aqFb('해마',         'rare',   'fish-butterfly',    'hue-rotate(318deg) saturate(1.45) brightness(1.04)', { xpMul: 6 }, '꼬리를 감은 해마'),
  lionfish:         _aqFb('사자고기',     'epic',   'fish-angler',       'hue-rotate(62deg) saturate(1.5) brightness(1.05)',  { xpMul: 9, speed: 4 }, '독가시 사자고기'),
  black_lion_fish:  _aqFb('검은 사자고기', 'epic',   'fish-angler',       'hue-rotate(205deg) saturate(1.2) brightness(.92)',  { xpMul: 10 }, '검붉은 사자고기'),
  coral_grouper:    _aqFb('산호 바리',    'epic',   'fish-humphead',     'hue-rotate(-34deg) saturate(1.45)',                 { growth: 10 }, '산호초의 큰 바리'),
  tuna:             _aqFb('참치',         'epic',   'fish-swordfish',    'hue-rotate(26deg) saturate(1.25)',                  { speed: 11 }, '빠른 바다 참치'),
  sunfish:          _aqFb('개복치',       'epic',   'fish-humphead',     'hue-rotate(52deg) saturate(.8) brightness(1.14)',   { growth: 12 }, '둥글둥글 개복치'),
  armored_catfish:  _aqFb('장갑 메기',    'epic',   'fish-humphead',     'hue-rotate(172deg) saturate(.85) contrast(1.08)',   { growth: 9, speed: 5 }, '단단한 장갑 메기'),
  octopus:          _aqFb('문어',         'epic',   'fish-jelly',        'hue-rotate(245deg) saturate(1.5) brightness(.95)',  { growth: 8, xpMul: 5 }, '여덟 팔 똑똑 문어'),
  reef_shark:       _aqFb('암초 상어',    'epic',   'fish-shark',        'hue-rotate(46deg) saturate(1.15) brightness(1.02)', { speed: 10, growth: 6 }, '산호초의 사냥꾼'),
  /* ---- v114(#57778): golly_reef 수생 10종 (해파리·바다거북은 기존 jelly·turtle) ---- */
  manta_ray:        { ko: '만타가오리',   grade: 'legendary', img: 'fish-manta',   bonus: { growth: 12, speed: 8, xpMul: 6 }, desc: '넓은 날개로 미끄러지는 만타가오리' },
  /* ---- v114(#57801): Mint CC0 해양 대물 6종 — assets/models/fish/legends/*.glb lite 3D 모델(45→51종 · 51×4=204종) ---- */
  whale_shark:      _aqFb('고래상어',       'legendary', 'fish-shark',    'hue-rotate(18deg) saturate(1.25) brightness(1.12)', { growth: 18, speed: 6 },        '점박이 거인의 고래상어'),
  orca:             _aqFb('범고래',         'legendary', 'fish-shark',    'hue-rotate(-8deg) saturate(.8) contrast(1.3) brightness(.92)', { speed: 16, xpMul: 8 }, '바다의 최상위 포식자 범고래'),
  hammerhead:       _aqFb('귀상어',         'legendary', 'fish-humphead', 'hue-rotate(200deg) saturate(1.1) brightness(1.02)', { speed: 12, growth: 10, xpMul: 6 }, '망치 머리의 사냥꾼'),
  dolphin:          _aqFb('돌고래',         'epic',      'fish-swordfish','hue-rotate(186deg) saturate(1.3) brightness(1.1)', { speed: 14, xpMul: 8 },        '물살을 가르는 돌고래'),
  giant_manta:      _aqFb('대왕 만타가오리', 'legendary', 'fish-manta',    'hue-rotate(22deg) saturate(1.2) brightness(.98)',  { growth: 14, speed: 8, xpMul: 6 }, '넓은 날개의 거대한 가오리'),
  giant_octopus:    _aqFb('대왕문어',       'legendary', 'fish-jelly',    'hue-rotate(-18deg) saturate(1.5) brightness(.9)',  { growth: 12, xpMul: 8 },       '깊은 바다의 여덟 팔 거인')
};
/* 3D GLB 파일 키 1:1 (petland-v108-aqua3d.js SP_GLB 와 동일) */
/* v133: 해양 치비 8종 — 7종은 도감·알까기 카드/순위 썸네일을 치비 PNG 로 (흰동가리·복어·바다거북·고래상어·해마·해파리·상어), 꽃게는 허브 소품·펫 도감('게') 폴백 */
const AQ_CHIBI = { clownfish: 'fish_clown', puffer: 'fish_puffer', turtle: 'sea_turtle', whale_shark: 'whale_cute', seahorse: 'seahorse_gold', jelly: 'jellyfish_pink', shark: 'shark_mini' };
Object.keys(AQ_CHIBI).forEach(k => { if (AQ_FISH_SPECIES[k]) AQ_FISH_SPECIES[k].cb = AQ_CHIBI[k]; });
const AQ_SPECIES_GLB = {
  clownfish: 'clownfish', tetra: 'tetra', blue_tang: 'blue_tang', yellow_tang: 'yellow_tang', puffer: 'puffer', butterfly: 'butterfly_fish', cowfish: 'cowfish', jelly: 'jellyfish', angler: 'anglerfish', koi: 'koi', turtle: 'sea_turtle', parrot: 'parrot_fish', shark: 'shark', humphead: 'humphead', swordfish: 'swordfish', goblin_shark: 'goblin_shark',
  cardinal_fish: 'cardinal_fish', zebra_clown_fish: 'zebra_clown_fish', tang: 'tang', goldfish: 'goldfish', blue_goldfish: 'blue_goldfish', moorish_idol: 'moorish_idol', royal_gramma: 'royal_gramma', mandarin_fish: 'mandarin_fish', flatfish: 'flatfish', turbot: 'turbot', blobfish: 'blobfish', flower_horn: 'flower_horn', red_snapper: 'red_snapper', piranha: 'piranha', betta: 'betta', lionfish: 'lionfish', black_lion_fish: 'black_lion_fish', coral_grouper: 'coral_grouper', tuna: 'tuna', sunfish: 'sunfish', armored_catfish: 'armored_catfish', fish_angel: 'fish_angel', fish_puffer: 'fish_puffer', fish_school: 'fish_school', fish_striped: 'fish_striped', manta_ray: 'manta_ray', seahorse: 'seahorse', octopus: 'octopus', reef_shark: 'reef_shark',
  whale_shark: 'lg_whale_shark', orca: 'lg_orca', hammerhead: 'lg_hammerhead', dolphin: 'lg_dolphin', giant_manta: 'lg_manta_ray', giant_octopus: 'lg_octopus'
};
const AQ_SPECIES_ORDER = Object.keys(AQ_FISH_SPECIES);
const AQ_SPECIES_TOTAL = AQ_SPECIES_ORDER.length; /* 51 (v114: 45 + 해양 대물 6) */
/* ================================================================ 1-b) v114(#57745·#57748): 4등급 색 변종 — fishId × variant = 45×4 = 180종 컬렉션 */
const AQ_VARIANTS = {
  common:    { ko: '일반', prefix: '',      order: 0, col: '#5C6B68', ring: '#8FA29D', accent: '#B8FFF0', speedPct: 0,  xpPct: 0,  thumbFx: '', desc: '기본 원색' },
  rare:      { ko: '희귀', prefix: '실버 ', order: 1, col: '#1E78B8', ring: '#7FD0FF', accent: '#9FE6FF', speedPct: 5,  xpPct: 10, thumbFx: 'saturate(1.15) brightness(1.06)', desc: '실버·진주 사파이어 광택' },
  legendary: { ko: '전설', prefix: '황금 ', order: 2, col: '#B4520A', ring: '#FFD14D', accent: '#FFD14D', speedPct: 10, xpPct: 25, thumbFx: 'sepia(.45) saturate(1.7) brightness(1.08)', desc: '메탈릭 금색 + 골드 스파클' },
  mythic:    { ko: '신화', prefix: '무지개 ', order: 3, col: '#7A2FC6', ring: '#C9A6FF', accent: '#C9A6FF', speedPct: 15, xpPct: 40, thumbFx: 'saturate(1.7) contrast(1.08) brightness(1.04)', desc: '무지개 홀로그램 프리즘' }
};
const AQ_VARIANT_ORDER = ['common', 'rare', 'legendary', 'mythic'];
const AQ_VARIANT_MULT = { common: { speed: 1.00, xpMul: 1.00 }, rare: { speed: 1.05, xpMul: 1.10 }, legendary: { speed: 1.10, xpMul: 1.25 }, mythic: { speed: 1.15, xpMul: 1.40 } };
const AQ_COLLECTION_TOTAL = AQ_SPECIES_TOTAL * AQ_VARIANT_ORDER.length; /* 204 (51×4) */
function aqVarKey(fishId, variant){ return fishId + '_' + (AQ_VARIANTS[variant] ? variant : 'common'); }
function aqCollParse(key){
  const s = String(key == null ? '' : key); if (!s) return null;
  const i = s.lastIndexOf('_');
  if (i > 0) { const v = s.slice(i + 1); const f = s.slice(0, i); if (AQ_VARIANTS[v] && AQ_FISH_SPECIES[f]) return { fishId: f, variant: v, key: f + '_' + v }; }
  if (AQ_FISH_SPECIES[s]) return { fishId: s, variant: 'common', key: s + '_common' };
  return null;
}
function aqCollNorm(key){ const p = aqCollParse(key); return p ? p.key : null; }
function aqCollBase(key){ const p = aqCollParse(key); return p ? p.fishId : null; }
function aqCollVar(key){ const p = aqCollParse(key); return p ? p.variant : 'common'; }
function aqCollAll(){ const out = []; for (let i = 0; i < AQ_SPECIES_ORDER.length; i++) { const f = AQ_SPECIES_ORDER[i]; for (let j = 0; j < AQ_VARIANT_ORDER.length; j++) out.push(f + '_' + AQ_VARIANT_ORDER[j]); } return out; }
function aqCollLabel(key){ const p = aqCollParse(key); if (!p) return '물고기'; const sp = AQ_FISH_SPECIES[p.fishId], vd = AQ_VARIANTS[p.variant]; return vd.prefix + sp.ko; }
/* 종 보너스 + 변종 보너스 합산(%) — 카드·결과 표시와 aqApplyEggStats 가 같은 숫자를 쓴다 */
function aqCollBonusTotals(key){
  const p = aqCollParse(key); if (!p) return { growth: 0, speed: 0, xpMul: 0 };
  const b = AQ_FISH_SPECIES[p.fishId].bonus || {}, vd = AQ_VARIANTS[p.variant];
  return { growth: (b.growth || 0), speed: (b.speed || 0) + vd.speedPct, xpMul: (b.xpMul || 0) + vd.xpPct };
}
function aqBonusShort(b){ const a = []; if (b.speed) a.push('속도+' + b.speed + '%'); if (b.growth) a.push('성장+' + b.growth + '%'); if (b.xpMul) a.push('XP+' + b.xpMul + '%'); return a.join(' ') || '기본 능력치'; }
function aqSpThumbHtml(spId, opt){
  opt = opt || {};
  const d = AQ_FISH_SPECIES[spId] || AQ_FISH_SPECIES.clownfish;
  const vd = (opt.variant && AQ_VARIANTS[opt.variant]) || null;
  const fx = []; if (d.fx) fx.push(d.fx);
  if (vd && vd.thumbFx) fx.push(vd.thumbFx);
  if (opt.locked) fx.push('grayscale(1) opacity(.35)');
  const st = [];
  /* v133: 해양 치비 PNG 카드(7종) — 원색 치비라 종별 hue 필터는 빼고 변종(실버·금색·무지개) 필터·잠금만 적용 */
  if (d.cb) {
    const fxc = []; if (vd && vd.thumbFx) fxc.push(vd.thumbFx); if (opt.locked) fxc.push('grayscale(1) opacity(.35)');
    const stc = []; if (fxc.length) stc.push('filter:' + fxc.join(' '));
    if (vd && opt.variant !== 'common' && !opt.locked && opt.ring) stc.push('box-shadow:0 0 0 2px ' + vd.ring);
    return '<img class="aq-cb" src="assets/icons/chibi/128/' + d.cb + '.png' + (D.CHIBI && D.CHIBI.v ? D.CHIBI.v : '?v=184') + '" alt="" draggable="false"' + (stc.length ? ' style="' + stc.join(';') + '"' : '') + '>';
  }
  if (d.fb) st.push('background:radial-gradient(circle at 32% 28%, #FFFFFF 0%, #EAF7FF 52%, #CFE9F5 100%)');
  if (fx.length) st.push('filter:' + fx.join(' '));
  if (vd && opt.variant !== 'common' && !opt.locked && opt.ring) st.push('box-shadow:0 0 0 2px ' + vd.ring);
  return '<img src="' + AQ_SPECIES_IMG_BASE + d.img + '.webp?v=184" alt="" draggable="false"' + (st.length ? ' style="' + st.join(';') + '"' : '') + '>';
}
function aqSpeciesOwned(G){ const a = (G && G.aquaSkins) || []; const seen = {}; let n = 0; for (let i = 0; i < a.length; i++) { const k = aqCollNorm(a[i]); if (k && !seen[k]) { seen[k] = 1; n++; } } return n; }
/* 장착 키(컬렉션 키) → 종 id / 변종 / 표시명 */
/* v146(#65465): "크기만 커져야해 변하는게 아니라" — 이번 판 출전 물고기(runSkin)는 끝까지 고정.
   진행 중 부화(진주알)·알까기로 다른 종으로 바뀌지 않는다 — 모델·종 이름·능력치가 모두 runSkin 하나만 본다 */
function aqPlayerCollKey(G){ const k = G && (G.runSkin || G.aquaSkin); return aqCollNorm(k); }
function aqPlayerSp(G){ const k = aqPlayerCollKey(G); return k ? aqCollBase(k) : null; }
function aqPlayerVar(G){ const k = aqPlayerCollKey(G); return k ? aqCollVar(k) : 'common'; }
function aqPlayerSpName(G){ const k = aqPlayerCollKey(G); if (!k) return aqPlayerName(G ? G.lv : 1); const p = aqCollParse(k); const sp = AQ_FISH_SPECIES[p.fishId]; return sp ? (AQ_VARIANTS[p.variant].prefix + sp.ko) : aqPlayerName(G ? G.lv : 1); }
function aqPlayerArtOf(G){ const k = aqPlayerSp(G); return k ? ('sp_' + k) : aqPlayerArt(G ? G.lv : 1); }
/* v55(#43309): 🥚 이모지 → 3D 광택 알 WebP (assets/ui/unified/, 256px) */
const AQ_EGG_ICON_BASE = 'assets/ui/unified/';
function aqEggIcon(tier, q){ const k = (AQ_EGG_TIERS[tier] && AQ_EGG_TIERS[tier].egg) || 'u-aqua-egg.webp'; return AQ_EGG_ICON_BASE + k + (q == null ? '?v=55' : q); }
/* v103(#55892): 알 4종 → 8종 확대. 기존 4종 u-aqua-egg*.webp 아이콘을 재활용하고
   tier 별 tint(hue-rotate·saturate·brightness)로 8종을 또렷하게 구분한다 (깨진 이미지 0건). */
function aqEggFilter(tier){ const t = AQ_EGG_TIERS[tier]; return (t && t.tint) ? t.tint : ''; }
function aqEggImg(tier, extra){ const f = aqEggFilter(tier); return '<img src="' + aqEggIcon(tier) + '" alt="" draggable="false"' + (f ? ' style="filter:' + f + ' drop-shadow(0 2px 3px rgba(40,30,0,.22))"' : '') + (extra || '') + '>'; }
/* v103(#55892): 알 8종 — 등급 확률을 현실화(전설 희귀화) + 등급별 능력치 보너스 단조 상향.
   일반(1종 +3%) < 산호(1종 +6%) < 진주(1종 +9%) < 심해(전체 +12%) < 화산(전체 +16%) < 빙하(전체 +21%) < 황금(전체 +27%) < 무지개 신화(전체 +35%) */
/* v114(#57745): 알 등급별 변종(vodds) 확률 — 일반/희귀/전설/신화. 종 등급 확률(odds)은 그대로 유지하고 변종은 따로 추첨한다.
   desc 는 카드에 크게 보이는 변종 확률로 교체(45종×4변종=180종 컬렉션). */
const AQ_EGG_TIERS = {
  normal:  { ko: '일반 알',      cost: 5,   egg: 'u-aqua-egg.webp',         tint: '',                                                        desc: '1종 +3% · 변종 희귀 25% · 전설 4.5% · 신화 0.5%',                stat: { pct: 3,  all: false, label: '1종 +3%' },  odds: { common: 0.78, rare: 0.20, epic: 0.02 },                    vodds: { common: 0.70, rare: 0.25, legendary: 0.045, mythic: 0.005 } },
  coral:   { ko: '산호 알',      cost: 12,  egg: 'u-aqua-egg.webp',         tint: 'hue-rotate(-28deg) saturate(2.4) brightness(1.04)',       desc: '1종 +6% · 변종 희귀 30% · 전설 10% · 신화 2%',                     stat: { pct: 6,  all: false, label: '1종 +6%' },  odds: { common: 0.55, rare: 0.36, epic: 0.085, legendary: 0.005 }, vodds: { common: 0.58, rare: 0.30, legendary: 0.10, mythic: 0.02 } },
  pearl:   { ko: '진주 알',      cost: 22,  egg: 'u-aqua-egg-rare.webp',    tint: 'brightness(1.08) saturate(.75)',                          desc: '1종 +9% · 변종 희귀 33% · 전설 16% · 신화 5%',                     stat: { pct: 9,  all: false, label: '1종 +9%' },  odds: { common: 0.35, rare: 0.46, epic: 0.18, legendary: 0.01 },   vodds: { common: 0.46, rare: 0.33, legendary: 0.16, mythic: 0.05 } },
  deep:    { ko: '심해 알',      cost: 35,  egg: 'u-aqua-egg-rare.webp',    tint: 'hue-rotate(-32deg) saturate(2.6) brightness(.72)',        desc: '전체 +12% · 변종 희귀 34% · 전설 22% · 신화 10%',                   stat: { pct: 12, all: true,  label: '전체 +12%' }, odds: { common: 0.20, rare: 0.48, epic: 0.30, legendary: 0.02 },   vodds: { common: 0.34, rare: 0.34, legendary: 0.22, mythic: 0.10 } },
  volcano: { ko: '화산 알',      cost: 55,  egg: 'u-aqua-egg-gold.webp',    tint: 'hue-rotate(-42deg) saturate(2.6) brightness(.94)',        desc: '전체 +16% · 변종 희귀 33% · 전설 28% · 신화 15%',                   stat: { pct: 16, all: true,  label: '전체 +16%' }, odds: { rare: 0.52, epic: 0.445, legendary: 0.035 },              vodds: { common: 0.24, rare: 0.33, legendary: 0.28, mythic: 0.15 } },
  glacier: { ko: '빙하 알',      cost: 80,  egg: 'u-aqua-egg-rare.webp',    tint: 'hue-rotate(48deg) saturate(2.1) brightness(1.08)',        desc: '전체 +21% · 변종 희귀 30% · 전설 34% · 신화 20%',                   stat: { pct: 21, all: true,  label: '전체 +21%' }, odds: { rare: 0.38, epic: 0.57, legendary: 0.05 },               vodds: { common: 0.16, rare: 0.30, legendary: 0.34, mythic: 0.20 } },
  gold:    { ko: '황금 알',      cost: 120, egg: 'u-aqua-egg-gold.webp',    tint: '',                                                        desc: '전체 +27% · 변종 희귀 24% · 전설 40% · 신화 28%',                   stat: { pct: 27, all: true,  label: '전체 +27%' }, odds: { rare: 0.22, epic: 0.70, legendary: 0.08 },               vodds: { common: 0.08, rare: 0.24, legendary: 0.40, mythic: 0.28 } },
  rainbow: { ko: '무지개 신화 알', cost: 200, egg: 'u-aqua-egg-rainbow.webp', tint: '',                                                        desc: '전체 +35% · 변종 희귀 12% · 전설 48% · 신화 40%',                   stat: { pct: 35, all: true,  label: '전체 +35%' }, odds: { epic: 0.85, legendary: 0.15 },                          vodds: { common: 0.00, rare: 0.12, legendary: 0.48, mythic: 0.40 } }
};
const AQ_EGG_KEYS = ['normal', 'coral', 'pearl', 'deep', 'volcano', 'glacier', 'gold', 'rainbow'];
/* v162(#68813): 알까기 부화 연출 타이밍 — 흔들림 → 금 감 → 번쩍(피크 0.126s = 물고기 등장) → 반짝 여운 750ms → 결과 카드(876ms) */
const AQ_EGG_FLASH_PEAK_MS = 126, AQ_EGG_GLOW_MS = 750, AQ_EGG_REVEAL_MS = AQ_EGG_FLASH_PEAK_MS + AQ_EGG_GLOW_MS;
const AQ_EGG = { tier: 'normal', tab: 'hatch', amt: '1', vfilter: 'all', last: null, mergeSel: [], mergeLast: null, _mode: 'hatch', _burst: false, _t2: null, _capSig: null };
/* v151(#66532·#66542): 알까기 뽑기대 + 중복 물고기 3→1 상위 등급 랜덤 합성 — 데이터/상태 (SAVE_KEY·SAVE_VERSION 불변, 기존 세이브의 game.arcade 안에만 쌓는다) */
const AQ_EGG_GRADE_ORDER = ['common', 'rare', 'epic', 'legendary'];
const AQ_EGG_GRADE_NEXT = { common: 'rare', rare: 'epic', epic: 'legendary', legendary: 'legendary' };
const AQ_MERGE_NEED = 3;
const AQ_MERGE_VODDS = { common: 0.58, rare: 0.28, legendary: 0.11, mythic: 0.03 };
const AQ_MERGE_REFUND = 60;
/* v73(#53175): 알 등급 능력치 누적·적용 헬퍼 — G.eggBuf.pct(성장·속도·XP%) 에 쌓고 G.stats(기본 강화 × 알 보너스)에 즉시 반영 */
const AQ_STAT_KEYS = ['growth', 'speed', 'xpMul'];
const AQ_STAT_KO = { growth: '성장', speed: '속도', xpMul: 'XP' };
function aqEggBufInit(G){
  const eb = G.eggBuf || (G.eggBuf = { speed: 0, growth: 0, xp: 0 });
  if (!eb.pct || typeof eb.pct !== 'object') eb.pct = { growth: 0, speed: 0, xpMul: 0 };
  for (let i = 0; i < AQ_STAT_KEYS.length; i++) { const k = AQ_STAT_KEYS[i]; if (typeof eb.pct[k] !== 'number') eb.pct[k] = 0; }
  if (!eb.tierN || typeof eb.tierN !== 'object') eb.tierN = {};
  for (let i = 0; i < AQ_EGG_KEYS.length; i++) { const tk = AQ_EGG_KEYS[i]; if (typeof eb.tierN[tk] !== 'number') eb.tierN[tk] = 0; }
  return eb;
}
function aqBaseStats(G){
  const sl = (G && G.statLv) || { growth: 0, speed: 0, xpMul: 0 };
  return { growth: 1 + 0.10 * (sl.growth || 0), speed: 1 + 0.07 * (sl.speed || 0), xpMul: 1 + 0.15 * (sl.xpMul || 0) };
}
function aqApplyEggStats(G){
  if (!G) return null;
  const base = aqBaseStats(G), eb = aqEggBufInit(G), pct = eb.pct;
  /* v114(#57745·#57748): 장착 컬렉션 키(fishId_variant) → 종 보너스 + 변종 보너스(희귀 +5% 속도·+10% XP / 전설 +10%·+25% / 신화 +15%·+40%) */
  const _ck = aqPlayerCollKey(G); const _cp = _ck ? aqCollParse(_ck) : null;
  const sp = _cp ? (AQ_FISH_SPECIES[_cp.fishId].bonus || null) : null;
  const vd = _cp ? AQ_VARIANTS[_cp.variant] : null;
  const sb = { growth: (sp && sp.growth) || 0, speed: ((sp && sp.speed) || 0) + (vd ? vd.speedPct : 0), xpMul: ((sp && sp.xpMul) || 0) + (vd ? vd.xpPct : 0) };
  G.variantInfo = _cp ? { key: _cp.key, fishId: _cp.fishId, variant: _cp.variant, ko: vd.ko, label: aqCollLabel(_cp.key), speedPct: vd.speedPct, xpPct: vd.xpPct, speedMul: AQ_VARIANT_MULT[_cp.variant].speed, xpMul: AQ_VARIANT_MULT[_cp.variant].xpMul, bonusPct: Object.assign({}, sb) } : null;
  if (!G.stats) G.stats = { growth: 1, speed: 1, xpMul: 1 };
  /* v111(#57337): 성장·속도·XP 배수 소프트 캡 — 누적 강화가 무한 곱연산으로 폭주하지 않고 상한(성장 ×1.85·속도 ×1.55·XP ×2.0)에 점근 */
  const soft = function(m, span){ const e = Math.max(0, (m || 1) - 1); return 1 + span * e / (e + span); };
  G.stats.growth = +soft(base.growth * (1 + pct.growth / 100) * (1 + sb.growth / 100), 0.85).toFixed(4);
  G.stats.speed  = +soft(base.speed  * (1 + pct.speed  / 100) * (1 + sb.speed  / 100), 0.55).toFixed(4);
  G.stats.xpMul  = +soft(base.xpMul  * (1 + pct.xpMul  / 100) * (1 + sb.xpMul  / 100), 1.0).toFixed(4);
  return G.stats;
}
/* v111(#57348): 스킨 교체 — eff(px)=size×visK 를 그대로 유지하도록 size 를 새 visK 로 리베이스한다.
   부화·장착 순간 표시 cm 와 3D 크기가 1px 도 튀지 않는다(종마다 visK 가 달라도 출렁임 0)
   v114: sk 는 컬렉션 키(fishId_variant) — 구 평키(clownfish 등)는 _common 으로 정규화 */
function aqSkinSet(G, sk){
  if (!G) return null;
  G.aquaSkin = aqCollNorm(sk) || 'clownfish_common'; aqApplyEggStats(G);
  const nv = aqPlayerVisK(G) || 1;
  if (G.eff > 0) G.size = G.eff / nv;
  G._pvk = nv; G._pEff = G.eff; G.cm = aqCmOf(aqDispEff(G));
  return nv;
}
function aqEggGrantTierStat(G, tier, rand){
  const t = AQ_EGG_TIERS[tier] || AQ_EGG_TIERS.normal; const st = t.stat;
  const eb = aqEggBufInit(G);
  const keys = st.all ? AQ_STAT_KEYS.slice() : [AQ_STAT_KEYS[Math.floor((rand == null ? Math.random() : rand) * 3) % 3]];
  for (let i = 0; i < keys.length; i++) eb.pct[keys[i]] = (eb.pct[keys[i]] || 0) + st.pct;
  eb.tierN[tier] = (eb.tierN[tier] || 0) + 1;
  aqApplyEggStats(G);
  return { tier: tier, pct: st.pct, all: !!st.all, keys: keys, total: Object.assign({}, eb.pct), stats: Object.assign({}, G.stats) };
}
function aqEggStatLine(sg){
  if (sg && sg.all) return '능력치 전체(성장·속도·XP) +' + sg.pct + '%';
  const names = (sg && sg.keys ? sg.keys : []).map(k => AQ_STAT_KO[k] || k).join('·');
  return '능력치 ' + names + ' +' + sg.pct + '%';
}
function aqEggTotalLine(G){
  const pct = aqEggBufInit(G).pct;
  return '누적 성장 +' + pct.growth + '% · 속도 +' + pct.speed + '% · XP +' + pct.xpMul + '%';
}

const AQ_TIER_ART = ['clown', 'clown', 'blue_tang', 'blue_tang', 'puffer', 'puffer', 'angler', 'angler', 'shark', 'shark', 'shark', 'orca', 'orca', 'orca'];
const AQ_TIER_NAME = ['아기 흰동가리', '흰동가리', '파랑돔', '파랑돔', '복어', '복어', '아귀', '아귀', '상어', '상어', '상어', '대왕상어', '대왕상어', '대왕상어'];

/* v10.10(?v=41): 받침 판별 조사 — '파랑돔로' → '파랑돔으로' (ㅁ 받침은 '으로') */
function aqJosa(word, withB, without){ const t = String(word == null ? '' : word).trim(); const c = t ? t.charCodeAt(t.length - 1) : 0; if (c < 0xAC00 || c > 0xD7A3) return without; return ((c - 0xAC00) % 28) ? withB : without; }
function aqPlayerArt(lv){ return AQ_TIER_ART[clamp((lv | 0) - 1, 0, AQ_TIER_ART.length - 1)]; }
function aqPlayerName(lv){ return AQ_TIER_NAME[clamp((lv | 0) - 1, 0, AQ_TIER_NAME.length - 1)]; }
/* v135(#62656·#62706): 끝없는 성장 곡선 — Lv.1~16 구간은 기존과 같게(레벨당 8.5→5.77px) 줄어들되 하한 5.6px 에서 멈추지 않고
   Lv.30 넘어서도 레벨당 5.6 + 0.10×(lv-30) px 씩 계속 커진다(테이블 400레벨 + 그 너머는 같은 식으로 계산).
   · 130cm ≈ Lv.11(eff 104) 이후에도 정체 없음 · 상한(30레벨/193px) 완전 삭제 */
const AQ_SIZE_LV_MAX = 400;
function aqSizeStep(lv){ lv = lv | 0; if (lv <= 3) return 8.5; if (lv <= 30) return Math.max(5.6, Math.min(8.5, 8.5 - (lv - 3) * 0.21)); return 5.6 + (lv - 30) * 0.10; }
const AQ_SIZE_LV = (function(){ const a = [26]; let s = 26; for (let lv = 2; lv <= AQ_SIZE_LV_MAX; lv++) { s += aqSizeStep(lv); a.push(s); } return a; })();
function aqSizeFor(lv){
  lv = Math.max(1, Math.floor(lv || 1));
  if (lv <= AQ_SIZE_LV.length) return AQ_SIZE_LV[lv - 1];
  let s = AQ_SIZE_LV[AQ_SIZE_LV.length - 1];
  for (let k = AQ_SIZE_LV.length + 1; k <= lv; k++) s += aqSizeStep(k);
  return s;
}
/* v114(#57726) · v135(#62737): 크기 연동 속도 커브 — 작은 물고기(Lv.1)는 경쾌·민첩(+22%), 몸집이 커질수록 계속 묵직하게 느려진다(하한 ×0.34).
   v135: Lv.30 에서 멈추지 않고 1/(1+0.024(lv-1)) 로 계속 감소 — '커질수록 점점 느려져야지' · 1등 무적 방지
   부스트는 항상 짜릿하게: 부스트 중에는 이 커브를 바닥 ×1.0 으로 올리고 가속 보간은 부스트 배율 그대로 */
function aqSpeedScale(lv){ return Math.max(0.34, Math.min(1.22, 1.22 / (1 + Math.max(0, (lv | 0) - 1) * 0.024))); }
/* v114(#57815): 수조 바닥 논리 Y — v108 TANK_BOT(-50.05 world) = AWH/2 - (-50.05×100) = 10005 */
const AQ_BOTTOM_LOG = AWH / 2 - AQ_TANK_BOT_W * 100;
/* v115: 레벨당 필요 XP — Lv.1~15 는 기존 곡선(320+130k+5k²) 그대로, v135(#62656): Lv.16+ 부터는 선형(+185/레벨)으로 이어 끝없이 레벨업 가능 */
function aqNeed(lv){
  const l = Math.max(1, Math.floor(lv || 1));
  /* v150(#66508·#66520): "너무 느리게 커지네" + "많이 커질수록 줄어드는거지" —
     초반(Lv.1~15)은 기존보다 낮춰 쑥쑥(1→2레벨 320→200, 약 1.6배 빠른 체감), Lv.16+ 는 2차 곡선으로 요구 XP 가 가파르게 상승 */
  if (l <= 15) { const k = l - 1; return Math.round(200 + 84 * k + 7.2 * k * k); }
  const k2 = l - 15; return Math.round(2700 + 320 * k2 + 16 * k2 * k2);
}
/* v116(#58498·#58501): AI 공정 성장 — 플레이어와 같은 aqNeed(lv) 곡선(320+130k+5k², Lv.2 320 XP)으로 통일.
   v115 의 60+40k+3k² 는 플레이어보다 5.3배 적은 XP 로 레벨업해 같은 시간에 5배 과속 성장하던 문제 */
function aqRivalNeed(lv){ return aqNeed(lv); }
/* v135(#62666): 봇 급성장 고무줄(20%/레벨 곱셈) 제거 — 봇도 나와 같은 aqSizeFor(lv) 곡선을 자기 출발 비율(startEff)만큼만 타고,
   화면 안에서 실제로 먹어 올린 레벨만큼만 커진다(초기 133·85·85·58cm 고정 0) */
function aqRivalGrow(rsize, lv){ return rsize * (aqSizeFor(lv) / aqSizeFor(1)); }
/* v115: AI 성장 단일 규칙 — 실제로 먹이·작은 물고기를 잡아먹어 얻은 XP 로만 레벨업한다(타이머·고무줄·보정 성장 0).
   크기는 aqStep 에서 레벨 목표(aqRivalTargetSize)로 부드러운 보간(시간상수 ≈0.9초, dt×1.1)만 해 커지고, 아무것도 못 먹으면 0.0 변화 */
/* v115 · v135: AI 목표 크기 — 오직 자기 레벨( = 실제 포식으로 얻은 XP)과 출발 크기 비율(startEff)로만 결정(visK 로 나눠 표시 eff 가 내 것과 같은 단위).
   플레이어 크기 연동 고무줄 없음 — 봇의 출발 eff = aqSizeFor(1)×startK (나와 같은 아기 크기) */
function aqRivalTargetSize(G, r, i){
  const idx = (i == null ? (r.i | 0) : i);
  const rvk = aqVisKof(r.art, idx + (((G && G.stage) | 0))) || 1;
  if (r.intruder) return Math.max(1, (r.startEff || aqSizeFor(1)) / rvk); /* v142: 난입 강적은 스폰 크기 고정 — 살아 있는 바다에서 커진 봇을 먹고 레벨업하면 시작 배율(1.26~1.81×)×레벨 곡선이 겹쳐 순식간에 괴물(280cm+)이 되던 문제 차단 */
  const k = (r.startEff || aqSizeFor(1)) / aqSizeFor(1);
  /* v162: 한입 성장(eatEff)도 레벨 목표에 더해진다 — 플레이어(effTarget = base + eatEff)와 같은 eff 단위 */
  return Math.max(1, (aqSizeFor(Math.max(1, r.lv || 1)) * k + (r.eatEff || 0)) / rvk);
}
/* v162: 라이벌 한입 성장 — aqRivalGainXp 는 XP 만 받으므로 XP 로 공칭 한입 cm 를 복원한다.
   AQ_FOOD 의 (xp → aqEatGrowCm(type)) 표와 1:1(황금 금붕어 44 는 0.80) · 표 밖(무지개 240 등)은 플레이어 폴백 0.30+xp×0.006 과 같은 식으로 0.30~0.80 클램프 */
const AQ_RIVAL_EAT_BY_XP = { 3: 0.30, 5: 0.35, 8: 0.40, 9: 0.45, 14: 0.50, 18: 0.55, 26: 0.60, 44: 0.80, 50: 0.70, 80: 0.80 };
const AQ_RIVAL_EAT_K = 0.55; /* v162: 라이벌 한입 성장 완화 비율 — 플레이어 한입 성장의 55% 만큼만 커져 1~5위 순위가 엎치락뒤치락한다 */
function aqRivalEatGrowCm(xp){
  const v = +xp || 0; if (!(v > 0)) return 0;
  const t = AQ_RIVAL_EAT_BY_XP[v];
  if (t != null) return t;
  return Math.round(Math.min(0.80, Math.max(0.30, 0.30 + v * 0.006)) * 100) / 100;
}
function aqRivalGainXp(r, amount){
  if (r.intruder) return 0; /* v142: 난입 강적은 성장하지 않는다(고정 크기 도전장) */
  const amt = Math.max(0, amount || 0);
  r.xp += amt;
  /* v162: 라이벌도 한입 성장 — 플레이어와 같은 공칭 한입 cm(0.3~0.8) · 같은 소프트 포화(1/(1+eatCm/30))를 0.55× 로 적용.
     타이머·고무줄 성장 0 — 실제로 먹은 XP 만큼만 cm 가 소수점 단위로 오른다 */
  if (amt > 0) {
    const nomCm = aqRivalEatGrowCm(amt);
    const prevCm = r.eatCm > 0 ? r.eatCm : 0;
    const dim = 1 / (1 + prevCm / AQ_EAT_GROW_SOFT);
    r.eatCm = prevCm + nomCm * dim * AQ_RIVAL_EAT_K;
    r.eatEff = r.eatCm / AQ_CM_K;
  }
  let up = 0;
  while (r.xp >= aqRivalNeed(r.lv) && r.lv < 999) { r.xp -= aqRivalNeed(r.lv); r.lv++; up++; }
  return up;
}
const aqRivalXpAdd = aqRivalGainXp; /* v162: 디버그 훅용 별칭 — 호출처 계약(aqRivalGainXp 호출 2곳) 유지 */
function aqFmtElapsed(sec){ sec = Math.max(0, Math.floor(sec)); const m = Math.floor(sec / 60), s = sec % 60; return m + ':' + String(s).padStart(2, '0'); }
function aqFmtTime(sec){ sec = Math.max(0, Math.ceil(sec)); const m = Math.floor(sec / 60), s = sec % 60; return m + ':' + String(s).padStart(2, '0'); }
function aqFrenzyAt(t){
  const cyc = t % AQ_CYCLE; const active = cyc >= (AQ_CYCLE - AQ_FZ_DUR);
  return { active: active, remain: active ? (AQ_CYCLE - cyc) : 0, nextIn: active ? 0 : (AQ_CYCLE - AQ_FZ_DUR) - cyc, cyc: cyc };
}
/* v10.9(?v=40): 3D 물고기 실제 크기 1:1 충돌 반경 — 2D 아트 박스(3r) × 몸 반지름 비율
   v71(#52766): eff(px) 기준 아가리 반경 1.22 → 1.38 (몸길이 3×eff 의 92%) — 시각적으로 입에 닿은 작은 물고기가 확실히 먹힌다 */
const AQ_HIT_K = 3 * 0.98 * 0.47; /* ≈ 1.38 × eff(px) */
function aqHitRadius(effPx){ return effPx * AQ_HIT_K; }
/* v106(#56948·#56959): 플레이어 포식 판정 여유 반경 +12% — 초반 체감 난이도 완화(천적의 먹힘 판정은 그대로) */
const AQ_PLAYER_EAT_GRACE = 1.12;
function aqPlayerEatRadius(effPx){ return aqHitRadius(effPx) * AQ_PLAYER_EAT_GRACE; }
/* v135(#62715): 별가사리·FRENZY 잠깐 흡입 반경 — 입(먹기 반경) 바로 앞까지만(×1.6 / 광란 ×2.0, 최소 110px). 화면 전체 자석 0 */
function aqSuckRadius(effPx, frenzy){ return Math.max(110, aqPlayerEatRadius(effPx) * (frenzy ? AQ_SUCK_R_K_FZ : AQ_SUCK_R_K)); }

D.aquaStage = function(n){
  n = Math.max(1, Math.round(n || 1)); /* v84: 무한 단계 */
  const goalLv = Math.min(22, 5 + Math.floor((n - 1) / 3)); /* v84: 14→22 상한, 30+ 에서도 완만히 상승 */
  const dur = 90;
  const rivalSpd = 1 + Math.min(0.95, (n - 1) * 0.02); /* v84: 1.45→1.95 상한 */
  return { n: n, goalLv: goalLv, dur: dur, rivalSpd: rivalSpd, seed: 20600 + n * 41 };
};

/* ================================================================ 2) 상태 */
const AQ = { G: null };
let AQ_KEY = null, AQ_KEYUP = null, AQ_BOUND = false, AQ_RESIZE = false;

/* ================================================================ v151(#66532·#66542) 알 뽑기대 확률표 · 중복 수량(aquaCounts) · 3→1 상위 등급 합성
   · aquaCounts: 컬렉션 키(fishId_variant) → 보유 수량. 기존 aquaSkins/aquaHatched 와 호환 —
     카운트가 없는 유저는 기존 보유 1마리씩(부화 기록이 있으면 그 수)으로 시드하고, 중복 뽑기마다 +1 누적한다.
   · 중복 재료 = 보유 2마리 이상인 물고기의 복사본(마지막 1마리는 남겨 도감이 사라지지 않는다 · 출전 물고기는 1마리 보호).
   · 같은 등급 중복 3마리 → 한 단계 위 등급(일반→희귀→영웅→전설) 랜덤 1마리 확정! 전설은 전설 재합성 또는 코인 환급. */
function aqEggOddsLine(tier){
  const T = AQ_EGG_TIERS[tier] || AQ_EGG_TIERS.normal; const o = T.odds || {};
  return AQ_EGG_GRADE_ORDER.map(function(g){
    const gd = AQ_SPECIES_GRADE[g] || { ko: g };
    const pct = Math.round((o[g] || 0) * 1000) / 10;
    return gd.ko + ' ' + pct + '%';
  }).join(' · ');
}
function aqEggOddsSum(tier){ const T = AQ_EGG_TIERS[tier] || AQ_EGG_TIERS.normal; const o = T.odds || {}; let s = 0; AQ_EGG_GRADE_ORDER.forEach(function(g){ s += (o[g] || 0); }); return s; }
function aqArcadeFile(){ try { D.game = D.game || {}; D.game.arcade = D.game.arcade || {}; return D.game.arcade; } catch (e) { return {}; } }
function aqCounts(){
  const a = aqArcadeFile();
  if (!a.aquaCounts || typeof a.aquaCounts !== 'object') a.aquaCounts = {};
  const c = a.aquaCounts;
  /* 새 키만 시드 — 이미 수량이 있는 키(합성으로 0 이 된 키 포함)는 건드리지 않는다 */
  const seeds = {};
  const note = function(k, n){ const nk = aqCollNorm(k); if (!nk) return; const v = Math.max(1, n | 0); if (!seeds[nk] || v > seeds[nk]) seeds[nk] = v; };
  if (Array.isArray(a.aquaSkins)) { for (let i = 0; i < a.aquaSkins.length; i++) note(a.aquaSkins[i], 1); }
  if (a.aquaHatched && typeof a.aquaHatched === 'object') { for (const k in a.aquaHatched) { if (Object.prototype.hasOwnProperty.call(a.aquaHatched, k) && +a.aquaHatched[k] > 0) note(k, +a.aquaHatched[k]); } }
  if (a.aquaSkin) note(a.aquaSkin, 1);
  ['aquaCollection', 'aquaUnlocked', 'aquaEggs', 'aquaOwned', 'aquaFish'].forEach(function(f){
    const src = a[f]; if (!src) return;
    if (Array.isArray(src)) { for (let i = 0; i < src.length; i++) note(src[i], 1); }
    else if (typeof src === 'string') note(src, 1);
    else if (typeof src === 'object') { for (const k in src) { if (Object.prototype.hasOwnProperty.call(src, k) && src[k] !== false && src[k] != null) note(k, 1); } }
  });
  try { if (AQ.G && Array.isArray(AQ.G.aquaSkins)) { for (let i = 0; i < AQ.G.aquaSkins.length; i++) note(AQ.G.aquaSkins[i], 1); } } catch (e) {}
  for (const k in seeds) { if (Object.prototype.hasOwnProperty.call(seeds, k) && (typeof c[k] !== 'number' || !isFinite(c[k]))) c[k] = seeds[k]; }
  return c;
}
function aqCountOf(key){ const k = aqCollNorm(key); if (!k) return 0; const c = aqCounts(); return Math.max(0, c[k] | 0); }
function aqMergeGradeOf(key){ const p = aqCollParse(key); if (!p) return null; const sp = AQ_FISH_SPECIES[p.fishId]; return sp ? sp.grade : null; }
function aqMergeGradeKo(g){ return (AQ_SPECIES_GRADE[g] || {}).ko || g || ''; }
function aqMergeEquippedKey(){ try { return aqCollNorm((D.game && D.game.arcade && D.game.arcade.aquaSkin) || (AQ.G && AQ.G.aquaSkin)); } catch (e) { return null; } }
function aqMergeIsProtected(key){
  const k = aqCollNorm(key); if (!k) return false;
  let run = null; try { run = aqCollNorm(AQ.G && AQ.G.runSkin); } catch (e) {}
  return k === aqMergeEquippedKey() || k === run; /* 출전 물고기·이번 판 물고기는 마지막 1마리 보호 */
}
function aqMergeKeyLimit(key){
  const k = aqCollNorm(key); if (!k) return 0;
  const cnt = aqCountOf(k);
  if (cnt < 2) return 0; /* 중복(2마리 이상)만 재료 — 처음 얻은 1마리는 도감에 남긴다 */
  return aqMergeIsProtected(k) ? Math.max(0, cnt - 1) : cnt;
}
function aqMergeSelGrade(){
  for (let i = 0; i < AQ_EGG.mergeSel.length; i++) { const g = aqMergeGradeOf(AQ_EGG.mergeSel[i]); if (g) return g; }
  return null;
}
function aqMergeSelValid(){
  const used = {}; const out = [];
  let grade = null;
  for (let i = 0; i < AQ_EGG.mergeSel.length && out.length < AQ_MERGE_NEED; i++) {
    const nk = aqCollNorm(AQ_EGG.mergeSel[i]); if (!nk) continue;
    const g = aqMergeGradeOf(nk); if (!g) continue;
    if (grade && g !== grade) continue;
    const lim = aqMergeKeyLimit(nk);
    if ((used[nk] || 0) + 1 > lim) continue;
    if (!grade) grade = g;
    used[nk] = (used[nk] || 0) + 1; out.push(nk);
  }
  AQ_EGG.mergeSel = out;
  return out;
}
function aqMergeGradeAvail(grade){
  const cts = aqCounts(); let n = 0;
  for (const k in cts) {
    if (!Object.prototype.hasOwnProperty.call(cts, k)) continue;
    if (aqMergeGradeOf(k) !== grade) continue;
    n += aqMergeKeyLimit(k);
  }
  return n;
}
function aqMergeAutoPriority(){ return ['epic', 'rare', 'common', 'legendary']; } /* 상위 등급 승격이 가장 큰 영웅→전설 먼저, 전설은 마지막 */
function aqMergeAuto(){
  const cts = aqCounts(); const pr = aqMergeAutoPriority();
  AQ_EGG.mergeSel = [];
  let g = null;
  for (let i = 0; i < pr.length; i++) { if (aqMergeGradeAvail(pr[i]) >= AQ_MERGE_NEED) { g = pr[i]; break; } }
  if (!g) return AQ_EGG.mergeSel.slice();
  /* 중복이 많은 물고기부터 채워 3마리 */
  const keys = Object.keys(cts).filter(function(k){ return aqMergeGradeOf(k) === g && aqMergeKeyLimit(k) > 0; });
  keys.sort(function(a, b){ const d = aqMergeKeyLimit(b) - aqMergeKeyLimit(a); if (d) return d; const ia = AQ_SPECIES_ORDER.indexOf(aqCollBase(a)), ib = AQ_SPECIES_ORDER.indexOf(aqCollBase(b)); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || (a < b ? -1 : a > b ? 1 : 0); });
  let guard = 0;
  while (AQ_EGG.mergeSel.length < AQ_MERGE_NEED && guard++ < 64) {
    let added = false;
    for (let i = 0; i < keys.length && AQ_EGG.mergeSel.length < AQ_MERGE_NEED; i++) {
      const k = keys[i]; const used = AQ_EGG.mergeSel.filter(function(x){ return x === k; }).length;
      if (used < aqMergeKeyLimit(k)) { AQ_EGG.mergeSel.push(k); added = true; }
    }
    if (!added) break;
  }
  return AQ_EGG.mergeSel.slice();
}
function aqMergePick(key){
  const k = aqCollNorm(key); if (!k) return null;
  const lim = aqMergeKeyLimit(k); if (lim < 1) return null;
  aqMergeSelValid();
  const g = aqMergeGradeOf(k);
  const cur = AQ_EGG.mergeSel.filter(function(x){ return x === k; }).length;
  if (cur > 0 && (cur >= lim || AQ_EGG.mergeSel.length >= AQ_MERGE_NEED)) {
    /* 한도/3개가 찼을 때 다시 누르면 1개 해제 */
    for (let i = AQ_EGG.mergeSel.length - 1; i >= 0; i--) { if (AQ_EGG.mergeSel[i] === k) { AQ_EGG.mergeSel.splice(i, 1); break; } }
    return AQ_EGG.mergeSel.slice();
  }
  if (AQ_EGG.mergeSel.length && aqMergeSelGrade() !== g) AQ_EGG.mergeSel = []; /* 다른 등급 → 새로 시작 */
  if (AQ_EGG.mergeSel.length >= AQ_MERGE_NEED) return AQ_EGG.mergeSel.slice();
  AQ_EGG.mergeSel.push(k);
  return AQ_EGG.mergeSel.slice();
}
function aqMergeRollVariant(){
  let roll = Math.random(), acc = 0, last = 'common';
  for (let i = 0; i < AQ_VARIANT_ORDER.length; i++) { const v = AQ_VARIANT_ORDER[i]; const w = AQ_MERGE_VODDS[v] || 0; if (w <= 0) continue; last = v; acc += w; if (roll <= acc) return v; }
  return last; /* 부동소수점 합 보정 */
}
function aqMergeState(){
  const sel = aqMergeSelValid(); const selGrade = aqMergeSelGrade();
  const avail = {}; AQ_EGG_GRADE_ORDER.forEach(function(g){ avail[g] = aqMergeGradeAvail(g); });
  return { sel: sel.slice(), selGrade: selGrade, toGrade: selGrade ? (AQ_EGG_GRADE_NEXT[selGrade] || selGrade) : null, ready: sel.length === AQ_MERGE_NEED, avail: avail, last: AQ_EGG.mergeLast ? Object.assign({}, AQ_EGG.mergeLast) : null };
}

function aqScreen(G, wx, wy){
  return [(wx - G.camX) * G.scale + AQW / 2, (wy - G.camY) * G.scale + AQH / 2];
}
/* v55(#43309): +부스트 버튼을 Android 3버튼 내비게이션 바 위 안전영역으로 승강 — AQH-50 고정 금지 */
let _AQ_SAFE_EL = null;
function aqSafeBottomCss(){
  try {
    if (!_AQ_SAFE_EL || !_AQ_SAFE_EL.isConnected) {
      _AQ_SAFE_EL = document.createElement('div'); _AQ_SAFE_EL.id = 'aqSafeProbe'; _AQ_SAFE_EL.setAttribute('aria-hidden', 'true');
      _AQ_SAFE_EL.style.cssText = 'position:fixed;left:-999px;bottom:0;width:1px;height:env(safe-area-inset-bottom,0px);pointer-events:none;visibility:hidden';
      document.body.appendChild(_AQ_SAFE_EL);
    }
    return Math.max(0, _AQ_SAFE_EL.getBoundingClientRect().height || 0);
  } catch (e) { return 0; }
}
function aqBoostCircle(){
  const vh = Math.max(1, window.innerHeight || AQH);
  const offLog = Math.max(AQ_BOOST_SAFE_MIN_CSS, aqSafeBottomCss() + AQ_BOOST_SAFE_CSS) * (AQH / vh);
  const r = 40;
  return { x: 54, y: Math.max(r + 12, AQH - offLog - r), r: r }; /* v150(#66407): 부스트 ↔ 반대쪽 맞바꿈 — 캔버스 부스트 원은 좌하단 */
}
/* v135(#62763): 실시간 순위 박스 기본 접힘 — 상단 '랭킹 N위' 알약 또는 ✕ 로 언제든 열고 닫기 (opts.showRanks===true 일 때만 펼침) */
function aqRanksExpanded(G){ return !!(G && G.showRanks === true); }
function aqRankGeom(G){
  const tw = 142, tx = AQW - tw - 8, ty = 6, th = 155, headH = 27, rowH = 21, viewH = th - headH - 3;
  const rk = aqRanking(G); const maxScroll = Math.max(0, rk.list.length * rowH - viewH);
  return { tx: tx, ty: ty, tw: tw, th: th, headH: headH, rowH: rowH, viewH: viewH, maxScroll: maxScroll, rk: rk };
}
function aqHitRankPanel(G, lx, ly){
  if (D.V59 && D.V59.slim) return false; /* v59: 초슬림 DOM HUD 가 상단을 대체 — 옛 캔버스 순위표 히트영역 비활성 */
  if (!aqRanksExpanded(G)) { const tw = 142, tx = AQW - tw - 8; return lx >= tx && lx <= AQW - 8 && ly >= 6 && ly <= 6 + 48; }
  const g = aqRankGeom(G); return lx >= g.tx && lx <= g.tx + g.tw && ly >= g.ty && ly <= g.ty + g.th;
}
function aqHitBoost(G, lx, ly){ if (D.V59 && D.V59.slim) return false; const b = aqBoostCircle(); return Math.hypot(lx - b.x, ly - b.y) <= b.r + 8; }
/* v52(#14): 시각적 크기(3D 모델 종별 몸집 보정 visK 포함)와 포식 판정 1:1 일치 */
function aqVisKof(art, seed){ try { const a3 = V106.aqua3D; if (a3 && a3.visKFor) return a3.visKFor(art, seed) || 1; } catch (e) {} return 1; }
/* v135: visK 최종값 여부 — 3D 템플릿 로드 전(visK=1)에 봇 시작 크기를 고정하지 않는다(노드 테스트 등 3D 미가동이면 항상 true) */
function aqVisKReady(art, seed){ try { const a3 = V106.aqua3D; if (a3 && a3.visKReady) return !!a3.visKReady(art, seed); } catch (e) {} return true; }
function aqPlayerVisK(G){ try { const a3 = V106.aqua3D; if (a3 && a3.playerVisKFor) return a3.playerVisKFor(G.lv, aqPlayerSp(G) || '') || 1; } catch (e) {} return 1; }
/* v71(#52766) · v101(#55767): 표시 크기 단일 기준(Single Source of Truth) — eff(px) → cm 하나뿐(v160: 소수점 1자리).
   3D 모델(화면 최장 변 3×eff px) · 이름표 숫자/색 · 먹기/잡아먹힘 · '헉! 너무 커!' · 3D 붉은 오라가 전부 aqCmOf() 결과만 비교한다 */
function aqEffOf(px, visK){ return px * (visK || 1); }
/* v160(#44178): 표시 cm 소수점 1자리 통일 — eff(px) × 1.25 를 0.1cm 단위로 반올림한다.
   이름표·상단 크기·실시간 순위·먹기/천적 판정이 전부 이 소수점 값 하나를 쓴다(33.2 vs 33.4 를 한눈에 구분) */
function aqCmOf(effPx){ return Math.max(1, Math.round(effPx * AQ_CM_K * 10) / 10); }
function aqFmtCm(cm){ const v = +cm; return (isFinite(v) ? Math.max(0, v) : 0).toFixed(1); }
/* v168(69640): 크기 숫자 무한 성장 포맷 — 원작(Fish Eat Fish 44391·44393)처럼 숫자는 제한 없이 계속 커지며 깔끔하게 표시.
   100cm 미만은 기존 그대로 '13.7cm'(소수점 1자리) · 100cm 이상은 m → k → M → B → T … 로 단위 승격(무한).
   숫자 자체(cm)는 어디서도 자르지 않는다 — 이 함수는 표시 문자열 전용이다. */
const AQ_SIZE_UNITS = ['m', 'k', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd'];
function formatAqSize(cm){
  const v = +cm; if (!isFinite(v) || !(v > 0)) return '0.0cm';
  if (v < 100) return v.toFixed(1) + 'cm';
  let val = v / 100; /* m */
  let ui = 0;
  while (val >= 1000 && ui < AQ_SIZE_UNITS.length - 1) { val /= 1000; ui++; }
  if (ui === 0) return (val < 100 ? val.toFixed(1) : String(Math.round(val))) + 'm';   /* 1.2m · 12.3m · 123m */
  /* k·M·B … — 소수 2자리까지(원작 44391·44393: 3.01M · 307.24k · 10.72M), 뒤쪽 0 은 지운다 */
  let out = val.toFixed(2);
  if (out.indexOf('.') >= 0) out = out.replace(/0+$/, '').replace(/\.$/, '');
  return out + AQ_SIZE_UNITS[ui];
}
/* v168(69640): 3D 물고기 시각 크기 상한(Visual Scale Cap) — 숫자(cm)는 무한히 커지지만 3D 메시는 수조 높이의 42% 를 넘지 않는다.
   · 길이(world)가 knee(상한×0.55 = 23.65 world, 약 9.8m) 이하이면 기존과 100% 동일(identity · 기존 크기·테스트 무회귀).
   · knee 를 넘으면 지수 포화로 완만하게 상한(43.0 world ≈ 수조 높이 102.25 의 42%)에 수렴 — 수조를 뚫거나 화면을 덮지 않는다. */
const AQ_VIS_CAP_W = 43.0, AQ_VIS_KNEE_W = AQ_VIS_CAP_W * 0.55;
function aqVisCapLen(lenWorld){
  const L = +lenWorld || 0; if (!(L > 0)) return 0;
  if (L <= AQ_VIS_KNEE_W) return L;
  const span = AQ_VIS_CAP_W - AQ_VIS_KNEE_W;
  return AQ_VIS_KNEE_W + span * (1 - Math.exp(-(L - AQ_VIS_KNEE_W) / span));
}
function aqVisMeshLenOfEff(effPx){ return aqVisCapLen(aqMeshLenOfEff(effPx)); }
/* v160(#44178·#44180): 표시 cm 의 단일 eff — AquaTraits 가 매 rAF 게시한 치어 배율 적용 eff(G.cmEff = 기본×치어배율 + 한입 성장)가 있으면 그것,
   없으면(노드·3D 미가동) 기본 목표 aqSizeFor(lv)×growth + 한입 성장(eatEff). 이름표·HUD·순위·먹기/천적 판정이 모두 이 값 하나를 본다 */
function aqDispEff(G){ if (!G) return 0; if (G.cmEff > 0) return G.cmEff; return aqSizeFor(G.lv) * ((G.stats && G.stats.growth) || 1) + (G.eatEff || 0); }
/* v160(#44180): 한입 즉시 성장 — 물고기 한 마리를 먹을 때마다 표시 cm 가 그 자리에서 오른다(+0.3~+0.8cm).
   먹이 종(작을수록 작게 · 클수록 크게)에 비례하고, XP(레벨업)와 별개로 한입마다 소수점이 올라가 '먹어도 안 커진다'를 없앤다 */
const AQ_EAT_GROW_CM = { shrimp: 0.30, clown: 0.35, blue_tang: 0.40, jelly: 0.45, turtle: 0.50, puffer: 0.55, angler: 0.60, shark: 0.70, orca: 0.80 };
const AQ_EAT_GROW_SOFT = 30; /* 누적 한입 성장(cm) 소프트 스케일 — 많이 먹을수록 한입 성장 속도가 완만해져 장시간 폭주를 막는다(누적 한입 성장 ≈ 30cm 대에서 절반) */
function aqEatGrowCm(f){
  if (!f) return 0;
  if (f.sp === 'pellet') return 0.10;
  if (f.sp === 'rain') return 0.12; /* v168(44393): 폭주 먹이 알갱이 — 한입 성장은 조금 더 */
  if (f.sp === 'egg' || f.sp === 'magnet' || f.sp === 'shield' || f.sp === 'star') return 0.40;
  if (f.sp === 'chest') return 0.60;
  if (f.sp === 'shell') return 0.80;
  const g = f.gold ? 0.80 : AQ_EAT_GROW_CM[f.type];
  const base = (g != null) ? g : Math.min(0.80, 0.30 + (+f.xp || 0) * 0.006);
  return Math.round(Math.min(0.80, Math.max(0.30, f.rainbow ? base + 0.20 : base)) * 100) / 100;
}
function aqAddEatGrow(G, cm){
  const nom = +cm || 0; if (!(nom > 0)) return 0;
  if (!(G.eatCm > 0)) G.eatCm = 0;
  /* v160: 한입 성장은 부드러운 포화 곡선 — 초반(누적 0~10cm)은 한입 +0.3~0.8cm 그대로, 누적이 커질수록 한입 양이 1/(1+eatCm/30) 로 완만해진다 */
  const dim = 1 / (1 + G.eatCm / AQ_EAT_GROW_SOFT);
  const add = nom * dim;
  G.eatCm += add; G.eatEff = G.eatCm / AQ_CM_K;
  G.eff = (G.eff > 0 ? G.eff : 0) + add / AQ_CM_K; /* 즉시 — 같은 프레임에 3D 몸집이 커진다 */
  if (G.cmEff > 0) G.cmEff += add / AQ_CM_K;       /* 치어 배율 적용 표시 eff 도 같은 만큼 즉시 */
  G._pEff = G.eff; G.cm = aqCmOf(aqDispEff(G));
  return add;
}
/* 두 eff 크기 비교 → 표시 cm 두 개 + 색/판정 플래그를 같은 자리에서 만든다 (오직 소수점 1자리 cm 비교만!) */
function aqRelOf(ownerEff, otherEff){
  const ownerCm = aqCmOf(ownerEff), otherCm = aqCmOf(otherEff);
  return { ownerEff: ownerEff, otherEff: otherEff, ownerCm: ownerCm, otherCm: otherCm,
    ratio: otherEff / Math.max(0.001, ownerEff),
    canEat: otherCm < ownerCm,       /* 초록 = 상대 cm 이 내 cm 보다 작다 → 무조건 내가 먹는다 */
    equal: otherCm === ownerCm,      /* 노랑 = 표시 cm 이 같다 → 서로 못 먹는다 */
    dangerous: otherCm > ownerCm };  /* 빨강 = 상대 cm 이 내 cm 보다 크다 → 상대가 나를 먹는다 */
}
/* 플레이어 vs 라이벌 — eff · cm · 색 · 판정을 한 번에 */
function aqRelVis(G, r, i){
  const pvk = aqPlayerVisK(G) || 1;
  const seed = (i == null ? (r.i | 0) : i) + (G.stage | 0);
  const rvk = aqVisKof(r.art, seed) || 1;
  const pEff = aqEffOf(G.size, pvk), rEff = aqEffOf(r.size, rvk);
  const o = aqRelOf(pEff, rEff);
  o.pvk = pvk; o.rvk = rvk; o.pEff = pEff; o.rEff = rEff; o.pVis = pEff; o.rVis = rEff; o.pCm = o.ownerCm; o.rCm = o.otherCm;
  return o;
}
/* 먹이 물고기(수집 아이템 제외)도 같은 eff 함수 — 3D 모델 visK 포함 */
function aqFoodVisK(f){ try { return aqVisKof(f.gold ? 'gold' : (f.art || f.type), 0) || 1; } catch (e) { return 1; } }
/* v146(#65465): 바다 배율(치어 출발 정합) — 플레이어가 치어로 작아진 만큼(×0.42) 바다의 먹이·특수 아이템도 같은 배율로 작아진다.
   값 = 플레이어 eff ÷ 기본 eff(aqSizeFor(lv)×growth). AquaTraits 치어 출발이 켜지면 lv1 0.42 → lv26 1.0, 기본(2D 폴백·노드)에서는 1.
   표시 cm · 포식 판정 · 3D 메시 크기가 전부 이 배율 하나를 함께 쓴다(작은 치어가 작은 먹이를 먹고 큰 물고기를 피하는 사슬 유지) */
let AQ_SEA_K = 1;
function aqSeaK(){ return AQ_SEA_K; }
function aqFoodEff(f){ return (f.sp ? f.r : aqEffOf(f.r, aqFoodVisK(f))) * AQ_SEA_K; }
function aqPlayerEff(G){ return aqEffOf(G.size, aqPlayerVisK(G) || 1); } /* v101: 캐시(_pvk) 대신 항상 현재 lv·스킨 기준으로 계산 */
function aqPlayerCm(G){ return aqCmOf(aqPlayerEff(G)); }
function aqFoodCm(f){ return aqCmOf(aqFoodEff(f)); }
function aqRivalCm(G, r, i){ return aqRelVis(G, r, i).rCm; } /* v101: 이름표·판정과 같은 단일 기준 */
/* v55(#50210)·v111(#57348): 별가사리 몸집 ×2 제거 — 크기는 단조 증가 */
function aqBaseSize(G){ return G ? G.size : 0; }
/* v115: 리이벌 고무줄 상한(aqRivalCap, 플레이어 1.55×) 제거 — AI 크기는 자기 포식 성장(aqRivalTargetSize)만 따른다 */

/* v142: 레벨별 먹이 종 가중치(플레이어 aqPickType · 봇 구역 야생 리필 aqPickWildType 이 공유) */
function aqPickTypeWeights(lv, frenzy){
  /* v120(#59620): 초반(Lv.1~2)에도 복어·아귀가 조금 더 자주 섞여 종 타입이 3종에 몰리지 않는다(총 XP 기대값 +9% 이내) */
  const w = [
    ['shrimp', lv <= 1 ? 34 : 30], ['clown', lv <= 1 ? 27 : 23], ['blue_tang', lv <= 1 ? 20 : 18], ['jelly', 9], ['turtle', 8],   /* v170(#44555): 초반 Lv.1 은 작은 먹이 비중 ↑ */
    ['puffer', lv >= 2 ? 8 : 4], ['angler', lv >= 4 ? 7 : 1.5], ['shark', lv >= 6 ? 5 : 0], ['orca', lv >= 8 ? 3 : 0]
  ];
  if (frenzy) { w[0][1] *= 2.4; w[1][1] *= 2.2; w[2][1] *= 2.0; }
  return w;
}
function aqPickType(G){
  const w = aqPickTypeWeights(G.lv, G.frenzy);
  if (G.frenzy && Math.random() < 0.08) return 'gold';
  let sum = 0; w.forEach(q => sum += q[1]);
  let r = Math.random() * sum;
  for (const q of w) { r -= q[1]; if (r <= 0) return q[0]; }
  return 'shrimp';
}
/* v142: 봇 구역 야생 먹이 종 — 봇이 실제로 잡을 수 있는(봇보다 느리다) 먹이 중 '그 봇이 먹을 수 있는(표시 cm < 봇 cm)' 종을 고른다.
   무리 지어 빨리 빠지는 작은 물고기(shrimp·clown·blue_tang)는 봇이 쫓아가도 거의 못 잡아 제외하고,
   느리지만 한 입에 큰 XP 가 되는 해파리·거북·복어·아귀·상어·범고래 쪽을 크게 비중(가중치 = XP)둔다 — 봇도 먹이 사슬을 따라 실제로 포식하며 자란다 */
function aqPickWildType(lv, cm){
  const w = aqPickTypeWeights(lv, false); const pool = []; let sum = 0;
  for (let i = 0; i < w.length; i++) {
    const t = w[i][0]; if (w[i][1] <= 0) continue; const def = AQ_FOOD[t]; if (!def) continue;
    if (def.spd > 123) continue;
    if (aqCmOf(aqEffOf(def.r, aqVisKof(t, 0)) * AQ_SEA_K) >= cm) continue;
    pool.push([t, def.xp]); sum += def.xp;
  }
  if (!pool.length) return null;
  let r = Math.random() * sum;
  for (let i = 0; i < pool.length; i++) { r -= pool[i][1]; if (r <= 0) return pool[i][0]; }
  return pool[0][0];
}

function aqSpawnFood(G, type, x, y, opts){
  opts = opts || {};
  const isGold = type === 'gold';
  const def = isGold ? AQ_GOLD : AQ_FOOD[type]; if (!def) return null;
  const r = def.r;
  let fx, fy, tries = 0;
  if (x != null && y != null) { fx = x; fy = y; }
  else if (isGold) {
    /* v46·v111(#57334): 희귀 변종은 화면 안 반짝 링에서 스폰 — 내 먹기 반경(eatR) 안에 떨어져 즉시 흡수되지 않게 eatR 비례로 링 확장 */
    const _gEff = aqEffOf(G.size, G._pvk || aqPlayerVisK(G) || 1), _gEat = aqPlayerEatRadius(_gEff), _gVw = G.viewW || 700;
    const _gMin = Math.max(150, Math.min(_gEat * 1.5, _gVw * 0.3)), _gMax = Math.max(_gMin + 180, Math.min(Math.max(360, _gEat * 2.4), _gVw * 0.46));
    do { const a = Math.random() * TAU; const d = rnd(_gMin, _gMax); fx = clamp(G.p.x + Math.cos(a) * d, r + 24, AWW - r - 24); fy = clamp(G.p.y + Math.sin(a) * d, r + 24, AWH - r - 24); tries++; }
    while (tries < 24 && Math.hypot(fx - G.p.x, fy - G.p.y) < _gMin * 0.9);
  }
  else {
    /* v111(#57334): 넓은 바다 18000×10000 — 스폰 반경을 시야 폭·내 몸집(eatR)에 비례시켜 코앞 과밀 스폰(한 입에 40마리) 차단 */
    const _pEff0 = aqEffOf(G.size, G._pvk || aqPlayerVisK(G) || 1);
    const _eatR0 = aqPlayerEatRadius(_pEff0);
    const _vw0 = G.viewW || 700;
    const dMin = Math.max(340, Math.min(_vw0 * 0.42, 1200), _eatR0 * 2.2);
    const dMax = Math.max(dMin + 480, Math.min(_vw0 * 1.2, 2600), _eatR0 * 4.2);
    do { const a0 = Math.random() * TAU, d0 = rnd(dMin, dMax); fx = clamp(G.p.x + Math.cos(a0) * d0, r + 24, AWW - r - 24); fy = clamp(G.p.y + Math.sin(a0) * d0, r + 24, AWH - r - 24); tries++; }
    while (tries < 30 && Math.hypot(fx - G.p.x, fy - G.p.y) < dMin * 0.9);
  }
  const a = Math.random() * TAU;
  const f = {
    type: isGold ? 'gold' : type, art: isGold ? 'gold' : type, def: def, r: r, xp: def.xp, gold: isGold,
    sk: isGold ? null : aqPickFoodSkin(type, G), /* v120·v127(#59620): 3D 모델 종 키 — 초반 순환 백으로 골라 밸런스(type·r·xp)는 그대로 */
    x: fx, y: fy, vx: Math.cos(a) * def.spd * 0.5, vy: Math.sin(a) * def.spd * 0.5,
    dx: Math.cos(a), dy: Math.sin(a), dirT: rnd(0.6, 2.2), phase: Math.random() * TAU, age: 0,
    wigSpd: isGold ? 4 : 0, eatT: 0, dead: false
  };
  if (type === 'shrimp' || type === 'clown' || type === 'blue_tang') { f.small = true; let _bi = 0, _bd = 1e9; const _scs = G.schools || []; for (let _si = 0; _si < _scs.length; _si++) { const _dd = Math.hypot(_scs[_si].x - fx, _scs[_si].y - fy); if (_dd < _bd) { _bd = _dd; _bi = _si; } } f.sch = _bi; f.sa = Math.random() * TAU; f.sr = rnd(16, 86); f.saSpd = rnd(0.25, 0.7) * (Math.random() < 0.5 ? 1 : -1); }
  G.foods.push(f);
  return f;
}
/* v44: 수집 아이템 스폰 — 펠릿(흔함) · 진주알(중간) · 보물상자(드묾) */
function aqSpawnSpecial(G, kind){
  const def = AQ_SPECIAL[kind]; if (!def) return null;
  const a = Math.random() * TAU; let fx, fy;
  if (kind === 'shell') {
    /* v89: 황금 보물 조개 — 수조 바닥(해저) 가까이 반짝이며 출현 */
    fx = clamp(G.p.x + rnd(-420, 420), 120, AWW - 120); fy = clamp(G.p.y + rnd(140, 420), 120, AWH - 64);
  } else if (kind === 'magnet' || kind === 'shield' || kind === 'star') {
    /* v103(#55892): 바다 특수 아이템 3종 — 화면 안(플레이어 주변 150~360px)에 또렷하게 등장 */
    const rad = rnd(180, 520);
    fx = clamp(G.p.x + Math.cos(a) * rad, 44, AWW - 44); fy = clamp(G.p.y + Math.sin(a) * rad, 44, AWH - 44);
  } else {
    const rad = kind === 'pellet' ? rnd(70, 430) : rnd(200, 560);
    fx = clamp(G.p.x + Math.cos(a) * rad, 34, AWW - 34); fy = clamp(G.p.y + Math.sin(a) * rad, 34, AWH - 34);
  }
  const f = { type: kind, art: kind, sp: kind, def: def, r: def.r, xp: def.xp, gold: false, x: fx, y: fy, vx: kind === 'shell' ? 0 : Math.cos(a) * 18, vy: kind === 'shell' ? 0 : Math.sin(a) * 18, dx: Math.cos(a), dy: Math.sin(a), dirT: rnd(0.8, 2.2), phase: Math.random() * TAU, age: 0, wigSpd: 0, eatT: 0, dead: false, rainbow: false };
  G.foods.push(f); return f;
}
/* v162(#68781): 화면 바깥(좌·우 가장자리, 가끔 위쪽)에서 자연 유입 — 화면 한가운데 허공에 툭 스폰 0.
   시야 사각형(카메라 중심 viewW×viewH) 바로 바깥에서 시작해 화면 안쪽(중심 방향)으로 향한다. */
const AQ_EDGE_MARGIN = 54, AQ_EDGE_P_LEFT = 0.44, AQ_EDGE_P_RIGHT = 0.88;
function aqEdgeSpawnPos(G, r){
  const vw = G.viewW || 700, vh = G.viewH || 1515;
  const cx = (G.camX == null ? G.p.x : G.camX), cy = (G.camY == null ? G.p.y : G.camY);
  const rad = Math.max(10, +r || 16); const m = AQ_EDGE_MARGIN + rad;
  const roll = Math.random(); let x, y;
  if (roll < AQ_EDGE_P_LEFT) { x = cx - vw / 2 - m; y = clamp(cy + rnd(-0.46, 0.46) * vh, rad + 16, AWH - rad - 16); }
  else if (roll < AQ_EDGE_P_RIGHT) { x = cx + vw / 2 + m; y = clamp(cy + rnd(-0.46, 0.46) * vh, rad + 16, AWH - rad - 16); }
  else { y = cy - vh / 2 - m; x = clamp(cx + rnd(-0.44, 0.44) * vw, rad + 16, AWW - rad - 16); }
  x = clamp(x, rad + 16, AWW - rad - 16); y = clamp(y, rad + 16, AWH - rad - 16);
  const side = roll < AQ_EDGE_P_LEFT ? 'left' : roll < AQ_EDGE_P_RIGHT ? 'right' : 'top';
  /* 진행 방향 — 화면 안쪽의 목표점(가로 진입은 좌우로, 위 진입은 아래로)을 향해 자연스럽게 헤엄쳐 들어온다 */
  let tx, ty;
  if (side === 'top') { ty = cy + rnd(-0.26, 0.26) * vh; tx = clamp(x + rnd(-0.12, 0.12) * vw, cx - 0.42 * vw, cx + 0.42 * vw); }
  else { tx = cx + rnd(-0.26, 0.26) * vw; ty = clamp(y + rnd(-0.12, 0.12) * vh, cy - 0.42 * vh, cy + 0.42 * vh); }
  const ta = Math.atan2(ty - y, tx - x);
  return { x: x, y: y, dx: Math.cos(ta), dy: Math.sin(ta), side: side };
}
/* v44: 화면 바깥(좌·우 가장자리)에서 먹이 어류 유입 */
function aqSpawnSchoolFromEdge(G, type){
  const def = AQ_FOOD[type]; const pos = aqEdgeSpawnPos(G, def ? def.r : 16);
  const f = aqSpawnFood(G, type, pos.x, pos.y, { edge: true });
  if (!f) return null;
  f.edge = true; f.edgeSide = pos.side; f.dx = pos.dx; f.dy = pos.dy; f.dirT = rnd(2.2, 3.6);
  f.vx = pos.dx * (def ? def.spd : 60) * 0.9; f.vy = pos.dy * (def ? def.spd : 60) * 0.9;
  /* 무리(School) — 화면 안에 무리 중심이 있으면 합류하고, 없으면 무리 흡입 없이 화면 안쪽으로 곧장 헤엄쳐 들어온다 */
  if (f.small) {
    let bi = -1, bd = 1e9; const scs = G.schools || []; const hw = (G.viewW || 700) * 0.5 - 30, hh = (G.viewH || 1500) * 0.5 - 30;
    for (let i = 0; i < scs.length; i++) {
      const sc = scs[i]; if (Math.abs(sc.x - G.camX) > hw || Math.abs(sc.y - G.camY) > hh) continue;
      const d = Math.hypot(sc.x - pos.x, sc.y - pos.y); if (d < bd) { bd = d; bi = i; }
    }
    if (bi >= 0) { f.sch = bi; f.sa = Math.random() * TAU; f.sr = rnd(18, 70); f.saSpd = rnd(0.25, 0.7) * (Math.random() < 0.5 ? 1 : -1); }
    else { f.sch = null; f.small = false; }
  }
  return f;
}
/* v142: 살아 숨쉬는 바다 — 봇 구역(플레이어 시야 밖)에 봇이 실제로 사냥할 먹이를 자연 리필.
   · 텔레포트·고무줄 XP·보정 성장 없음: 봇은 이 먹이를 자기 탐지 반경(foodR)으로 찾아 실제로 쫓아가 입에 넣어야만 XP 를 얻는다.
   · 플레이어 화면(viewW×viewH) 밖 + 플레이어 몸 주변에서 떨어진 곳에만 등장 → 플레이어 눈앞에 갑자기 나타나지 않고, 플레이어 주변 먹이 밀도(기존 cap)도 건드리지 않는다. */
const AQ_WILD_TICK = 0.45, AQ_WILD_NEAR = 470, AQ_WILD_MIN = 10, AQ_WILD_CAP = 160, AQ_WILD_DMIN = 90, AQ_WILD_DMAX = 280, AQ_WILD_LIFE = 60;
function aqSpawnWildFoodNear(G, r, rCm){
  const t = aqPickWildType(r.lv || 1, rCm); if (!t) return null;
  const def = AQ_FOOD[t]; if (!def) return null;
  const vw = G.viewW || 700, vh = G.viewH || 1500, cxm = G.camX, cym = G.camY;
  const hd = (r.hdA != null) ? r.hdA : Math.atan2(r.vy || 0, r.vx || 1);
  let fx = 0, fy = 0, okPos = false;
  for (let tries = 0; tries < 14; tries++) {
    /* 봇이 헤엄치는 앞쪽에 먹이가 보인다(자기 탐지 반경 foodR 안) — 멀리 한 바퀴 돌지 않고 자연스럽게 쫓아 간다 */
    const a = hd + rnd(-0.6, 0.6), d = rnd(AQ_WILD_DMIN, AQ_WILD_DMAX);
    fx = clamp(r.x + Math.cos(a) * d, def.r + 24, AWW - def.r - 24); fy = clamp(r.y + Math.sin(a) * d, def.r + 24, AWH - def.r - 24);
    if (Math.abs(fx - cxm) < vw * 0.5 + 90 && Math.abs(fy - cym) < vh * 0.5 + 90) continue; /* 플레이어 시야 안 → 다른 자리 */
    if (Math.hypot(fx - G.p.x, fy - G.p.y) < 460) continue;                                  /* 플레이어 코앞 → 다른 자리 */
    okPos = true; break;
  }
  if (!okPos) return null;
  const f = aqSpawnFood(G, t, fx, fy); if (!f) return null;
  f.wild = true; f.small = false; f.sch = null; /* 이 구역에서 제 속도로 자연 유영(플레이어 주변 무리 중심으로 끌려가지 않는다) */
  return f;
}
/* v171(#44589): 화면 안 스폰 전용 시드 PRNG — 전역 Math.random 스트림을 건드리지 않아
   기존 확률·시뮬레이션의 결정성(테스트·랭킹)을 그대로 보존한다 */
function aqViewRnd(G){
  let s = (G && G._viewSeed) || (G ? (G._viewSeed = 0x9E3779B1) : 0x9E3779B1);
  s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
  if (G) G._viewSeed = s;
  return s / 4294967296;
}
/* v171(#44589): 화면 안 스폰 자리 고르기 — 보이는 시야 사각형(카메라 중심 viewW×viewH) 안에서
   은신처(산호 아치·나무 상자·해초 등 AQ_COVERS) 원과 플레이어 코앞(minD)을 피해 고른다.
   · topBias: 위쪽 열린 물을 고를 확률(보라 아치 뒤·화면 밖으로 몰리지 않게)
   · r: 물고기 반지름(logical px) — 은신처 원 가장자리와 여유를 둔다 */
function aqViewSpawnPos(G, r, opts){
  opts = opts || {};
  const vw = G.viewW || 700, vh = G.viewH || 1515;
  const cx = (G.camX == null ? G.p.x : G.camX), cy = (G.camY == null ? G.p.y : G.camY);
  const rad = Math.max(8, +r || 16) + 12;
  const minD = opts.minD == null ? 110 : opts.minD;
  const topBias = opts.topBias == null ? 0.55 : opts.topBias;
  const sxR = opts.sxR == null ? 0.44 : opts.sxR, syLo = opts.syLo == null ? -0.44 : opts.syLo, syHi = opts.syHi == null ? 0.40 : opts.syHi;
  const vr = (a, b) => a + aqViewRnd(G) * (b - a);
  let fx = cx, fy = cy;
  if (opts.rMax) {
    /* 플레이어 주변 고리 모드 — “바로 먹을 수 있는 작은 먹이 320px 안 22마리 이상” 을 지키면서
       은신처 원만 피한다(반지름 95~300) */
    const rMin = opts.rMin == null ? 90 : opts.rMin, rMax = opts.rMax;
    for (let t = 0; t < 48; t++) {
      const a = vr(0, TAU), d = vr(rMin, rMax);
      fx = clamp(G.p.x + Math.cos(a) * d, rad + 16, AWW - rad - 16); fy = clamp(G.p.y + Math.sin(a) * d, rad + 16, AWH - rad - 16);
      if (Math.hypot(fx - G.p.x, fy - G.p.y) < minD) continue;
      let blocked = false;
      for (let i = 0; i < AQ_COVERS.length; i++) { const c = AQ_COVERS[i]; if (Math.hypot(fx - c.x, fy - c.y) < c.r + rad + 6) { blocked = true; break; } }
      if (blocked) continue;
      return { x: fx, y: fy };
    }
  }
  for (let t = 0; t < 36; t++) {
    const sx = vr(-sxR, sxR);
    const sy = (aqViewRnd(G) < topBias) ? vr(syLo, Math.min(-0.02, syHi) * 0.6) : vr(syLo, syHi);
    fx = clamp(cx + sx * vw, rad + 16, AWW - rad - 16); fy = clamp(cy + sy * vh, rad + 16, AWH - rad - 16);
    if (Math.hypot(fx - G.p.x, fy - G.p.y) < minD) continue;
    if (fy < AQ_TANK_TOP_LOG + 40) continue;
    let blocked = false;
    for (let i = 0; i < AQ_COVERS.length; i++) { const c = AQ_COVERS[i]; if (Math.hypot(fx - c.x, fy - c.y) < c.r + rad + 6) { blocked = true; break; } }
    if (blocked) continue;
    return { x: fx, y: fy };
  }
  return { x: fx, y: fy };
}
function aqSpawnRival(G, i, keepName){
  const def = AQ_RIVAL_DEF[i % AQ_RIVAL_DEF.length]; const base = AQ_FOOD[def.art].r;
  const rvk = aqVisKof(def.art, i + ((G.stage | 0))) || 1;
  /* v135(#62666): 하드코딩 시작 크기(133·85·85·58·44·42·36cm) 제거 — 봇도 나와 같은 아기 eff(aqSizeFor(1)=26)로 출발(±4% 개체차만) */
  const startK = 0.96 + ((i * 37) % 9) * 0.01;
  const startEff = aqSizeFor(1) * ((G.stats && G.stats.growth) || 1) * startK;
  const startSize = Math.max(1, startEff / rvk);
  let x, y, tries = 0;
  do { const a0 = Math.random() * TAU, d0 = rnd(1100, 3400); x = clamp(G.p.x + Math.cos(a0) * d0, startSize * 2 + 40, AWW - startSize * 2 - 40); y = clamp(G.p.y + Math.sin(a0) * d0, startSize * 2 + 40, AWH - startSize * 2 - 40); tries++; }
  while (tries < 30 && Math.hypot(x - G.p.x, y - G.p.y) < 800); /* v111(#57334): 넓은 바다 — 봇은 1100~3400px 바깥에서만 등장(코앞 과밀 0) */
  const a = Math.random() * TAU;
  return {
    i: i, name: keepName || aqTakeNick(G), art: def.art, base: startSize, startSize: startSize, startEff: startEff, spd: def.spd, col: AQ_RIVAL_COL[i % AQ_RIVAL_COL.length],
    /* v134: 개인별 성향 + 인간미 상태 — 같은 이름·같은 i 는 리스폰돼도 성향 유지 */
    trait: aqTraitForIndex(i), hdA: a, hdX: Math.cos(a), hdY: Math.sin(a), hangT: 0, hangDur: 0, hangN: 0, hangCd: rnd(1.5, 5), evadeT: 0, evadeCd: rnd(1.0, 3.0), stolenT: 0, chatCd: rnd(2, 7), chat: null, _tgtFood: null,
    lv: 1, xp: 0, eatCm: 0, eatEff: 0, size: startSize, x: x, y: y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, _szSet: false,
    dx: Math.cos(a), dy: Math.sin(a), think: rnd(0.1, 0.6), dirT: rnd(0.8, 2.2), phase: Math.random() * TAU,
    alive: true, respawnT: 0, squash: 0, wigSpd: 1, gold: false, intruder: false, coinT: 0
  };
}
/* v44: 주기적 강적 AI 난입 — 플레이어보다 1.3~1.8배 큰 상어·고블린상어(대왕)·아귀가 화면 밖에서 등장 (v75: 랜덤 영문 닉네임) */
function aqSpawnIntruder(G){
  const def = AQ_INTRUDERS[G.introN % AQ_INTRUDERS.length]; const base = AQ_FOOD[def.art].r;
  /* v162(#68781): 강적도 화면 바깥 좌·우 가장자리에서 등장 — 화면 안 툭 스폰 0 */
  const _ivw = G.viewW || 700, _ivh = G.viewH || 1515; const _icx = (G.camX == null ? G.p.x : G.camX), _icy = (G.camY == null ? G.p.y : G.camY);
  const rad = clamp(Math.max(Math.hypot(_ivw / 2, _ivh / 2) + 140, 760), 760, 2400);
  const _isRight = Math.random() < 0.5;
  const x = clamp(_icx + (_isRight ? 1 : -1) * (_ivw / 2 + rad), 70, AWW - 70), y = clamp(_icy + rnd(-0.42, 0.42) * _ivh, 70, AWH - 70);
  const a = Math.atan2(y - _icy, x - _icx);
  const rvk = aqVisKof(def.art, G.rivals.length + (G.stage | 0)) || 1;
  const startEff = Math.max(26 * AQ_SEA_K, aqBaseSize(G) * (1.26 + Math.min(0.55, G.introN * 0.05)) * (G._pvk || aqPlayerVisK(G) || 1)); /* v146: 치어 바다 배율 — 난입도 내 eff 의 1.26× 이상 */
  const size = Math.max(base * 0.8 * AQ_SEA_K, startEff / rvk); /* v146(#65465): 하한도 바다 배율 — 치어 바다에서 46eff(58cm) 고정 괴물 난입 0 */
  const nm = aqTakeNick(G); /* v75(#53490): 난입 물고기마다 랜덤 영문 닉네임 (중복 0) */
  const r = { i: 100 + G.introN, name: nm, art: def.art, base: size, startSize: size, startEff: size * rvk, _szSet: false, spd: def.spd, col: '#ff7a5a', lv: 1, xp: 0, size: size, x: x, y: y, vx: Math.cos(a + Math.PI) * 60, vy: Math.sin(a + Math.PI) * 60, dx: Math.cos(a + Math.PI), dy: Math.sin(a + Math.PI), think: 0.15, dirT: 1.5, phase: Math.random() * TAU, alive: true, respawnT: 0, squash: 0, wigSpd: 1, gold: false, intruder: true, bornT: G.t, coinT: 0,
    /* v134: 난입 강적은 헌터형 — 기습 추격하되 멈칫·회피·말풍선 규칙은 똑같이 따른다 */
    trait: 'hunter', hdA: a + Math.PI, hdX: Math.cos(a + Math.PI), hdY: Math.sin(a + Math.PI), hangT: 0, hangDur: 0, hangN: 0, hangCd: rnd(1.5, 4), evadeT: 0, evadeCd: rnd(1.5, 3.0), stolenT: 0, chatCd: rnd(2, 6), chat: null, _tgtFood: null };
  G.rivals.push(r); G.intruders = (G.intruders || 0) + 1; G.lastIntruder = { name: nm, size: +size.toFixed(1), t: +G.t.toFixed(1), fair: +(size / Math.max(1, aqBaseSize(G))).toFixed(2) };
  aqBanner(G, nm + ' 난입!', '강적 AI가 추격해요 — 도망치거나 역으로 삼켜라!', '#ff7a5a', 2.0);
  try { V96.sfx('fever'); V96.haptic && V96.haptic([14, 26, 14]); } catch (e) {}
  return r;
}

function aqStart(stage, opts){
  opts = opts || {};
  /* v141(#63419): '게임 시작전에 물고기 먼저 선택' — 입장·재시작 경로가 무엇이든(허브·로드맵·재도전·사망 후·직접 호출)
     aqStart 자체가 단일 관문이 되어, 물고기 선택을 마치지 않았으면 절대 전투를 시작하지 않는다.
     (기존엔 호출자가 opts.fishPick=true 를 넘겨줄 때만 선택창이 떠서, 그 플래그가 빠진 경로는 00:00 부터 바로 시작됐다) */
  if (!opts._fishPicked) { try { if (aqFishPickShow(stage, opts)) return; } catch (e) {} }
  stage = Math.max(1, Math.round(stage || 1)); /* v84: 무한 단계 */
  AQ._lastEnd = null;
  /* v116(Audit2 #6): 재도전·재입장 시 이전 판의 keydown 리스너를 먼저 제거 — 누적 발동 0 */
  try { if (AQ_KEY) window.removeEventListener('keydown', AQ_KEY); } catch (e) {}
  try { if (AQ_KEYUP) window.removeEventListener('keyup', AQ_KEYUP); } catch (e) {}
  AQ_KEY = null; AQ_KEYUP = null;
  aqInjectCss(); /* v116: 하단 UI 좌·우 스왑 · 알까기 모달 불투명/정렬 · 미니 순위 박스 CSS */
  try { aqEggClose(); } catch (e) {}
  const cfg = D.aquaStage(stage);
  /* 에셋 프리로드 */
  AQ_ART_NAMES.forEach(n => { try { aqImg(n); } catch (e) {} });
  try { aqBgImg(); } catch (e) {}
  aqRecalcLogical();
  /* v71(#52766): 다시 도전·재입장 버그 완치 — 3D 캔버스(.v108-aq3d)가 .v96-stage 첫 자식으로 들어와
     V96.mountCanvas 가 2D 오버레이 대신 3D 캔버스를 잡으면, 2D 이름표·배너·팝이 그려지지 않고 이전 판의 잔상이 남는다.
     → 이전 3D 레이어를 먼저 정리하고 .v96-cv(2D 오버레이)만 골라 재사용한다. */
  try { if (V106.aqua3D && V106.aqua3D.stop) V106.aqua3D.stop(); } catch (e) {}
  const root = V96.mkHud('aquaHud', '펫 아쿠아 먹방', '냠냠 헤엄! TOP 5 먹방 배틀', '');
  let cv = root.querySelector('.v96-stage canvas.v96-cv');
  if (!cv) cv = V96.mountCanvas(root, AQW, AQH);
  aqRoomBuild(root);
  try { aqEggBuild(root); } catch (e) {}
  try { aqRankMiniBuild(root); } catch (e) {} /* v116(#58560·#58563): 우상단 실시간 스크롤 미니 순위 박스 */
  /* v44: 무한 모드 — '← 나가기'는 지금까지의 성장/기록을 정산하고 결과 화면으로 (그냥 사라지지 않는다) */
  try { const exb = root.querySelector('[data-v96-exit]'); if (exb && !exb._v44exit) { exb._v44exit = true; exb.addEventListener('click', (ev) => { const g = AQ.G; if (!g || g.over) return; ev.stopImmediatePropagation(); ev.preventDefault(); aqEndRun(g, true, 'exit'); }, true); } } catch (e) {}
  if (AQ.G) { AQ.G.active = false; if (AQ.G._raf) { try { cancelAnimationFrame(AQ.G._raf); } catch (e) {} } AQ.G._raf = null; }
  const px = AWW / 2, py = AWH - 390; /* v116(#58484): 시작 위치를 해저 바로 위(아래 390px)로 — 첫 화면에 바다 바닥·은신처 7곳이 보이고 '나 · XXcm'가 중앙 안전 구역에 머문다 */
  const _initVh = AQH / (AQW / 700), _initLim = aqCamLimits(_initVh);
  const _initCamY = _initLim.min > _initLim.max ? AWH / 2 : clamp(py + _initVh * AQ_CAM_BIAS, _initLim.min, _initLim.max);
  const G = AQ.G = {
    id: 'aqua', active: true, t: 0, stage: stage, cfg: cfg, dur: cfg.dur, root: root, cv: cv, meName: aqMeName(),
    over: false, won: false, score: 0, lv: 1, prevLv: 1, xp: 0, size: aqSizeFor(1), cm: aqCmOf(aqSizeFor(1)), _pEff: aqSizeFor(1), eatCm: 0, eatEff: 0, cmEff: 0, /* v160: 한입 즉시 성장 누적(cm·eff) · AquaTraits 게시 표시 eff(치어 배율) */
    /* v44: 무한 모드 — 타이머 종료 없음 · 인게임 성장 스탯 3종 · 코인 · 강적 난입 · 최고 기록 */
    coins: 0, goldEggs: 0, goldEggN: 0, feedRain: null, chestDrop: null, chestN: 0, statLv: { growth: 0, speed: 0, xpMul: 0 }, stats: { growth: 1, speed: 1, xpMul: 1 },
    /* v46(#47234): 알 부화 버프(남은 초) · 부화 팝업 · 희귀 스킨(기존 세이브 game.arcade 필드 재사용, SAVE_KEY 불변) */
    eggBuf: { speed: 0, growth: 0, xp: 0, pct: { growth: 0, speed: 0, xpMul: 0 }, tierN: { normal: 0, coral: 0, pearl: 0, deep: 0, volcano: 0, glacier: 0, gold: 0, rainbow: 0 } }, eggHatch: null, hatchN: 0, rareN: 0,
    /* v103(#55892): 바다 특수 아이템 지속 효과 · 콤보 체인 보상 · 천적 돌진/회피 */
    magnetT: 0, starT: 0, shieldN: 0, comboBoostT: 0, comboRewards: 0, dodgeN: 0, dodgeXp: 0, specN: 0, specT: rnd(5, 8), specOrder: aqNickShuffle(['shield', 'star']), toasts: [], dashN: 0,
    aquaSkins: (D.game && D.game.arcade && Array.isArray(D.game.arcade.aquaSkins)) ? D.game.arcade.aquaSkins.slice() : [],
    aquaSkin: (D.game && D.game.arcade && D.game.arcade.aquaSkin) || null,
    nextIntroT: 21, introN: 0, intruders: 0, lastIntruder: null, goalReached: false, endReason: null,
    best: (D.game && D.game.arcade && D.game.arcade.aquaBest) ? Object.assign({}, D.game.arcade.aquaBest) : { t: 0, lv: 1, score: 0 },
    chipRects: [], schoolT: 0,
    /* v93(#55048): 무리 3 → 9 (넓은 바다 전역에 고르게) */
    schools: Array.from({ length: 9 }, (_, si) => { const sa = (si / 9) * TAU + rnd(-0.2, 0.2), sd = si === 0 ? 220 : rnd(700, 4200); return { x: clamp(px + Math.cos(sa) * sd, 220, AWW - 220), y: clamp(py + Math.sin(sa) * sd, 220, AWH - 220), dx: Math.cos(sa + 1), dy: Math.sin(sa + 1), dirT: rnd(2, 4), spd: rnd(40, 54) }; }),
    p: { x: px, y: py, vx: 0, vy: 0, phase: 0, squash: 0, squashDir: 1, bumpT: 0 },
    camX: px, camY: _initCamY, autoView: 600, zoomMul: AQ_START_ZOOM, zoomTarget: AQ_START_ZOOM, autoZoom: 0, eff: 0, viewW: 700, viewH: 1500, scale: (AQW / 700) * AQ_START_ZOOM,
    foods: [], rivals: [], bubbles: [], parts: [], pops: [], trails: [],
    /* v75(#53490): 랜덤 영문 닉네임 — 시작 시 섞은 풀(nickBag)에서 중복 없이 뽑고, 사용 기록(nickUsed)으로 한 판 내 재등장을 막는다 */
    nickBag: aqNickShuffle(AQ_NICK_POOL), nickUsed: Object.create(null),
    combo: 0, comboT: 0, bestCombo: 0, eats: 0, goldEats: 0, rivalEats: 0, levelUps: 0,
    feverT: 0, boostT: 0, boostCd: 0, boostEnergy: AQ_BOOST_MAX, boostHold: false, boostHoldId: null, boostDownAt: 0, boostMinT: 0, boostBurstMax: 0, boostLocked: false, _boostWas: false,
    frenzy: false, wasFrenzy: false, fzRemain: 0, fzNext: 0, fzGauge: 0, fzCd: 0, frenzyT: 0, frenzyN: 0, shellT: rnd(AQ_SHELL_EVERY[0], AQ_SHELL_EVERY[1]), shellN: 0, shellEaten: 0,
    spawnT: 0, goldT: 5, bubbleT: 0, banner: null, shake: 0, flash: 0,
    /* v50: 스폰 보호 2.5초 · 경고 팝 쿨다운 0.9초 · 위험 배너 쿨다운 · 순위표 스크롤 */
    /* v71(#52766): prevLv 를 새 판마다 1 로 리셋 — 시작 직후 엉뚱한 LEVEL UP 배너 차단 */
    protectT: 2.0, warnCd: 0, dangerCd: 0, rankScroll: 0, rankVel: 0, rankDrag: null, showRanks: undefined, _pvk: 1,
    hidden: false, hideId: null, hideKind: null,
    /* v127: 성장 scale 팝 상태 + 미니 순위 즉시 동기화 서명 + 초반 종 순환 백 */
    growPopAmp: 0, growPopT: 0, growPopN: 0, growPopPeak: 0, growPopWhy: null, _rmSig: '', _skBag: null, _skSeen: null, _skLast: null,
    /* v134: AI 인간미 카운터·말풍선 로그 — 새 판마다 초기화 */
    _human: { hangs: 0, steals: 0, evades: 0, chats: 0, chatLog: [] }, _chatGap: 0,
    dragging: false, dragId: null, dragX: 0, dragY: 0, tx: px, ty: py, steer: false, pinch0: 0, pinchZ0: 1,
    dragOX: 0, dragOY: 0, steerX: 0, steerY: 0, _curtainOff: false, _curtainEl: null,
    ambient: [], frames: 0, draws: 0, lastUi: ''
  };
  /* v114: 보유 물고기 — 구 평키(clownfish 등)는 fishId_common 으로 정규화, 새 저장은 흰동가리(일반) 기본 보유 */
  { const _uni = aqPickOwned(); for (let i = 0; i < (G.aquaSkins || []).length; i++) { const nk = aqCollNorm(G.aquaSkins[i]); if (nk && _uni.indexOf(nk) < 0) _uni.push(nk); }
    G.aquaSkins = _uni; if (G.aquaSkins.indexOf('clownfish_common') < 0) G.aquaSkins.unshift('clownfish_common');
    G.aquaSkin = aqCollNorm(G.aquaSkin) || 'clownfish_common'; }
  aqApplyEggStats(G);
  /* v135(#62656): 모든 종(희귀·전설 포함) 아기 크기로 작게 출발 — eff(aqSizeFor(1)=26, 약 33cm)는 종·변종 visK 와 무관하게 동일하고,
     size 를 visK 로 나눠 3D 메시와 표시 cm 이 1:1 로 맞는다(고래상어 45cm 출발 등 종 편차 0) */
  /* v146(#65465): 이번 판 출전 물고기(runSkin) — 진행 중 부화·장착으로 종/모델이 바뀌지 않는다. 크기(cm·scale)만 성장 */
  G.runSkin = aqCollNorm(G.aquaSkin) || 'clownfish_common';
  G.chestT = 30; /* v168: 첫 보물 상자 스폰 카운트다운(고정값 — 시드 난수 순서 보존) */
  G._pvk = aqPlayerVisK(G) || 1;
  G.eff = aqSizeFor(1) * ((G.stats && G.stats.growth) || 1); G.eatCm = 0; G.eatEff = 0; G.cmEff = 0; /* v160: 새 판마다 즉시 성장 누적 리셋 */
  G.size = G.eff / G._pvk; AQ_SEA_K = 1;
  G._pEff = G.eff; G.cm = aqCmOf(G._pEff);
  /* v44: 초기 먹이 46마리(작은 물고기 떼 포함) + 먹이 펠릿 18개 + 라이벌 12마리 */
  /* v111(#57334): 넓어진 바다 — 시작 먹이 44마리는 플레이어 주변 220~2400px 에 고르게 배치 */
  /* v146(#65465): "물고기가 너무 많어" — 시작 먹이 밀도 절반 이하로 (44→22 · 링 24→10 · 펠릿 12→8) */
  /* v162(#68803): 초반 성장 막힘 0 — Fish Eat Fish 처럼 Lv.1 시작 직후 플레이어 주변에 바로 먹을 수 있는 작은 먹이(새우/흰동가리/파랑돔)를
     앞 16마리 먼저 110~300px 안에 넉넉히 깔고, 나머지 17마리는 기존 원거리 220~2400px 에 고르게 둔다(시작 먹이 총 수 33 그대로) */
  const _fryTypes = ['shrimp', 'clown', 'blue_tang', 'shrimp', 'clown', 'blue_tang'];
  /* v170(#44555): 초반 먹이 부족(나 14.9cm vs 1위 38.3cm) — 바로 먹을 수 있는 작은 물고기 24마리(110~300px) + 먼 먹이 42마리 · 링 18마리 · 펠릿 14개 */
  const _startN = 42, _nearN = 30;   /* v171(#44589): 화면 안 30(시야 사각형 · 상단 열린 물 포함) + 먼 바다 12 */
  for (let i = 0; i < _startN; i++) {
    const t = aqPickType(G); if (t === 'gold') continue;
    const near = i < _nearN; const _t = near ? _fryTypes[i % _fryTypes.length] : t;
    /* 전역 Math.random 소비 횟수는 기존과 동일(결정성 보존) — 근거리 자리만 aqViewSpawnPos(전용 PRNG)로 보정 */
    const a0 = Math.random() * TAU, d0 = near ? rnd(110, 300) : rnd(220, 2400);
    let fx0 = clamp(px + Math.cos(a0) * d0, 40, AWW - 40), fy0 = clamp(py + Math.sin(a0) * d0, 40, AWH - 40);
    if (near) { const _p = aqViewSpawnPos(G, 18, { minD: 95, topBias: 0.62, rMin: 95, rMax: 300 }); fx0 = _p.x; fy0 = _p.y; }
    const f = aqSpawnFood(G, _t, fx0, fy0);
    if (f && near && f.small) { f.sa = Math.atan2(fy0 - py, fx0 - px); f.sr = rnd(14, 44); }
  }
  /* 0:01 첫 화면 안 작은 먹이 떼 — 무리 18마리도 화면 안 시야 사각형(열린 물)에 고르게 (v171 #44589: 링 → 시야 안) */
  for (let i = 0; i < 18; i++) { const t = ['shrimp', 'clown', 'blue_tang', 'shrimp'][i % 4]; const a = (i / 18) * Math.PI * 2 + rnd(-0.28, 0.28); rnd(-24, 24); /* 기존 추첨 횟수 유지 */ const _p = aqViewSpawnPos(G, 16, { minD: 80, topBias: 0.5 }); const f = aqSpawnFood(G, t, _p.x, _p.y); if (f) { f.sa = a; f.sr = rnd(18, 52); } }
  /* v171(#44589): 알갱이 먹이 14개도 화면 안(열린 물)에 — 시야에 꽉 차 보인다 */
  for (let i = 0; i < 14; i++) { const pf = aqSpawnSpecial(G, 'pellet'); if (pf) { const _p = aqViewSpawnPos(G, 8, { minD: 70, topBias: 0.58 }); pf.x = _p.x; pf.y = _p.y; } }
  /* v107: 봇은 빈자리 채우기 — 나(1) + 같은 방 친구 + 봇 = 10마리 유지 (혼자면 봇 9마리) */
  { const botN = aqDesiredBots(G); G._botSeq = botN; for (let i = 0; i < botN; i++) G.rivals.push(aqSpawnRival(G, i)); }
  for (let i = 0; i < 16; i++) G.ambient.push({ x: Math.random() * AQW, y: Math.random() * AQH, r: rnd(3, 9), sp: rnd(18, 46), ph: Math.random() * TAU });
  /* v96 헤더/서브/풋 정보 (v10.7 풀블리드: 상단 헤더·하단 설명 바는 숨기고 '← 나가기' 만 플로팅 글라스로 남긴다) */
  const sb = root.querySelector('.v96-scorebox');
  if (sb) sb.innerHTML = '<b class="v96-score" id="aqLv">Lv.1</b><small class="v96-goal" id="aqGoal">/ 목표 Lv.' + cfg.goalLv + '</small><span class="v96-tag" id="aqTag">' + UI.icon('timer') + '<span>0:00 · 1위</span></span>';
  const sh = root.querySelector('.v96-subhead');
  if (sh) sh.innerHTML = '';
  const ft = root.querySelector('.v96-foot');
  if (ft) ft.innerHTML = '';
  /* 입력 */
  aqEnsureBind(cv);
  /* v179 병렬3(#72283 "부스트는 누르면 빨라지는거지 ㅡㅡ 한번 누르는게 아니라"): 키보드도 홀드 가속 — keydown(!repeat) ON → keyup OFF */
  AQ_KEY = (e) => {
    const g = AQ.G; if (!g || !g.active || g.over) return;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') {
      e.preventDefault();
      if (e.repeat) return; /* v179: 오토리피트는 무시 — 누르고 있는 동안 boostHold 가 계속 ON */
      aqBoostHoldStart(g, 'key:' + e.code);
    }
  };
  AQ_KEYUP = (e) => {
    const g = AQ.G; if (!g) return;
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') aqBoostHoldRelease(g, 'key:' + e.code); /* v179: 떼는 즉시 OFF */
  };
  window.addEventListener('keydown', AQ_KEY);
  window.addEventListener('keyup', AQ_KEYUP);
  aqFit(cv); setTimeout(() => { try { aqFit(cv); } catch (e) {} }, 60);
  V96.visibleHud && V96.visibleHud('aquaHud');
  aqBanner(G, '작은 물고기를 먹어요', (1 + aqBiomeIdx(stage)) + '장 ' + AQ_BIOME_TINY[aqBiomeIdx(stage)] + ' · 초록=먹이 / 빨강=위험', '#E6FFFF', 2.2); /* v103(#55939): 안내 바 잘림 0 — 짧은 문구 */
  /* v10.9(?v=40): 로딩 커튼 — 3D 수족관 첫 프레임이 나올 때까지 옛 2D 화면을 청록 물결 커튼으로 가린다 (2D 번쩍임 0) */
  try {
    let ctn = document.getElementById('aquaCurtain'); if (ctn) ctn.remove();
    ctn = document.createElement('div'); ctn.id = 'aquaCurtain'; ctn.setAttribute('role', 'status'); ctn.setAttribute('aria-label', '바다 준비 중');
    /* v146(#65518): 떠오르는 반투명 기포 14개 — 줄무늬 0 · 깊은 바다 그라데이션 + 물빛 햇살 위로 은은하게 */
    let _bub = ''; for (let bi = 0; bi < 14; bi++) { _bub += '<i style="--x:' + Math.round(rnd(3, 95)) + '%;--s:' + Math.round(rnd(6, 18)) + 'px;--d:' + rnd(7, 13).toFixed(1) + 's;--t:' + (-rnd(0, 13)).toFixed(1) + 's"></i>'; }
    ctn.innerHTML = '<b>바다 속으로 잠수 중…</b><span>반짝이는 수족관을 준비하고 있어요</span><div class="aqc-dots"><i></i><i></i><i></i></div><div class="aqc-bubbles" aria-hidden="true">' + _bub + '</div>';
    document.body.appendChild(ctn); G._curtainEl = ctn;
  } catch (e) {}
  /* v10.8: 3D 바다 레이어(Three.js, cute_fish_pack + reef) — 준비되면 자동으로 3D로 전환, 실패 시 2D 유지 */
  G.aqLayout = { w: AQW, h: AQH };
  try { if (V106.aqua3D) G.a3d = V106.aqua3D.start(G, root); } catch (e) { G.a3d = null; }
  V96.startLoop('aqua', G, (dt) => aqStepV177(dt)); /* v177: 프레임 드랍 보정 래퍼 — V96 클램프(0.05s) 너머 경과 시간을 따라간다 */
  /* v107: 3D 아쿠아 전용 실시간 8인 방(cpl-v1/aqua/N) 자동 입장 — 광장 로비와 완전 분리 */
  try { if (V106.aquaRoom && V106.aquaRoom.autoJoin) V106.aquaRoom.autoJoin(); } catch (e) {}
}

function aqEnsureBind(cv){
  if (AQ_BOUND) return; AQ_BOUND = true;
  if (!AQ_RESIZE) { AQ_RESIZE = true; window.addEventListener('resize', () => { try { if (AQ.G && AQ.G.active) aqFit(AQ.G.cv); } catch (e) {} }); }
  const ptrs = new Map();
  const toLocal = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * AQW, y: (e.clientY - r.top) / r.height * AQH }; };
  try { cv.style.touchAction = 'none'; } catch (e) {}
  const inRankList = (G, p) => { if (!aqRanksExpanded(G)) return false; const g = aqRankGeom(G); return p.x >= g.tx && p.x <= g.tx + g.tw && p.y > g.ty + g.headH - 2 && p.y <= g.ty + g.th; };
  cv.addEventListener('pointerdown', (e) => {
    const G = AQ.G; if (!G || !G.active) return; e.preventDefault();
    const p = toLocal(e);
    /* v95(#55264): 부스트 버튼 손가락은 이동 손가락(movePointerId = dragId)과 완전히 분리된 독립 pointerId —
       ptrs(이동·핀치 전용)에 넣지 않고 stopPropagation 으로 이동 드래그에 새지 않게 해, 이동 중에도 다른 손가락으로 누르고 유지할 수 있다 */
    if (!G.over && !(D.V59 && D.V59.slim) && aqHitBoost(G, p.x, p.y)) {
      try { e.stopPropagation(); } catch (er) {}
      /* v179: 캡처 해제 — pointerleave(손가락이 버튼 밖으로) 즉시 OFF 가 동작하도록. window pointerup/cancel 이 해제를 보장한다 */
      aqBoostHoldStart(G, e.pointerId);
      return;
    }
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    ptrs.set(e.pointerId, { x: p.x, y: p.y });
    if (ptrs.size === 1) {
      if (G.over) return;
      if (aqHitRankPanel(G, p.x, p.y)) {
        try { e.stopPropagation(); } catch (er) {} /* v55(#43309): 순위표 터치는 이동 드래그로 새지 않게 */
        /* v52(#13): 순위표 헤더 탭 = 접기/펼치기 · 목록(스크롤 영역)을 끌면 부드러운 관성 스크롤 */
        if (p.y <= 6 + 27) { G.showRanks = !aqRanksExpanded(G); G.rankScroll = 0; G.rankVel = 0; G.dragId = null; G.dragging = false; G.steerX = 0; G.steerY = 0; return; }
        if (inRankList(G, p)) { G.rankDrag = { id: e.pointerId, lastY: p.y, lastT: performance.now() }; G.rankVel = 0; }
        G.dragId = null; G.dragging = false; G.steerX = 0; G.steerY = 0; return;
      }
      if (aqHitChip(G, p.x, p.y)) { G.dragId = null; return; }
      /* v10.9(?v=40, #46342): 조이스틱 그래픽 없음 — 화면 빈 곳 아무 데나 터치한 지점이 임시 드래그 원점 (x0,y0) */
      G.dragId = e.pointerId; G.dragOX = p.x; G.dragOY = p.y; G.dragX = p.x; G.dragY = p.y; G.dragging = true; G.steerX = 0; G.steerY = 0;
    } else if (ptrs.size === 2) {
      const a = Array.from(ptrs.values()); G.pinch0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); G.pinchZ0 = G.zoomTarget == null ? (G.zoomMul || 1) : G.zoomTarget; G.pinchArmed = false; G.dragging = false; G.dragId = null; G.rankDrag = null; G.rankVel = 0; G.steerX = 0; G.steerY = 0;
    }
  });
  /* v52(#13): 순위표 스크롤 — 캔버스/윈도우 양쪽에서 추적해 캡처가 풀려도 끊기지 않고, 놓으면 관성으로 미끄러진다 */
  const onRankMove = (e) => {
    const G = AQ.G; if (!G || !G.active || !G.rankDrag || e.pointerId !== G.rankDrag.id) return false;
    const p = toLocal(e); const now = performance.now(); const dtm = Math.max(4, now - (G.rankDrag.lastT || now)) / 1000;
    const dy = p.y - G.rankDrag.lastY; G.rankDrag.lastY = p.y; G.rankDrag.lastT = now;
    /* v52(#13): 손가락을 따라 목록이 움직이도록 방향 보정 (위로 밀면 아래 항목이 올라옴) */
    const geom = aqRankGeom(G); G.rankScroll = clamp((G.rankScroll || 0) - dy, 0, geom.maxScroll);
    G.rankVel = clamp((-dy / dtm) * 0.85 + (G.rankVel || 0) * 0.15, -3000, 3000);
    return true;
  };
  cv.addEventListener('pointermove', (e) => {
    const G = AQ.G; if (!G || !G.active) return; const q = ptrs.get(e.pointerId); if (!q) return;
    const p = toLocal(e); q.x = p.x; q.y = p.y;
    if (onRankMove(e)) { try { e.preventDefault(); } catch (er) {} return; }
    if (ptrs.size >= 2) {
      const a = Array.from(ptrs.values()); const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      if (G.pinch0 > 10 && d > 10) {
        const ratio = d / G.pinch0;
        /* v111(#57352): 우발적 두 손가락(다른 손가락이 화면에 닿음)으로 화면이 출렁이지 않게 — 12% 이상 벌리거나 오므려야 핀치 줌 시작 */
        if (!G.pinchArmed) { if (Math.abs(ratio - 1) < 0.12) return; G.pinchArmed = true; }
        G.zoomTarget = clamp(G.pinchZ0 * ratio, AQ_ZOOM_MIN, AQ_ZOOM_MAX);
      }
    } else if (G.dragging && e.pointerId === G.dragId) {
      let dx = p.x - G.dragOX, dy = p.y - G.dragOY; let len = Math.hypot(dx, dy);
      /* 플로팅 원점: 손가락이 최대 반경을 크게 넘으면 원점이 따라가 반대 방향 전환도 즉시 가능 */
      const RMAX = 78;
      if (len > RMAX * 1.6) { const k = (len - RMAX) / len; G.dragOX += dx * k; G.dragOY += dy * k; dx = p.x - G.dragOX; dy = p.y - G.dragOY; len = Math.hypot(dx, dy); }
      const DZ = 8; /* v106(#56948): 데드존 12→8 · 반응 거리 56→42 — 터치·드래그 즉각 반응 */
      if (len > DZ) { const k = Math.min(1, (len - DZ) / 42); G.steerX = dx / len * k; G.steerY = dy / len * k; } else { G.steerX = 0; G.steerY = 0; }
      G.dragX = p.x; G.dragY = p.y;
    }
  });
  try { window.addEventListener('pointermove', (e) => { if (AQ.G && AQ.G.rankDrag && e.pointerId === AQ.G.rankDrag.id) { onRankMove(e); try { e.preventDefault(); } catch (er) {} } }, { passive: false }); } catch (e) {}
  const end = (e) => {
    const G = AQ.G; const had = ptrs.delete(e.pointerId);
    if (!G) return;
    /* v95(#55264): 부스트 손가락을 떼면 종료 — 짧은 탭은 aqBoostHoldRelease 가 기존 1.15초 버스트로 이어 준다 */
    if (G.boostHoldId === e.pointerId) aqBoostHoldRelease(G, e.pointerId);
    if (G.rankDrag && e.pointerId === G.rankDrag.id) { G.rankDrag = null; }
    if (ptrs.size < 2) G.pinch0 = 0;
    if (e.pointerId === G.dragId) { G.dragging = false; G.dragId = null; G.steerX = 0; G.steerY = 0; }
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('pointerleave', (e) => { const G = AQ.G; if (G && G.boostHoldId === e.pointerId) aqBoostHoldRelease(G, e.pointerId); }); /* v179: 홀드 중 화면 밖으로 나가면 즉시 OFF */
  try { window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end); window.addEventListener('pointerleave', (e) => { const G = AQ.G; if (G && G.boostHoldId === e.pointerId) aqBoostHoldRelease(G, e.pointerId); }); } catch (e) {}
  /* v52(#13): 터치 기본 스크롤/당겨서 새로고침이 순위표 드래그를 가로채지 않게 preventDefault */
  const _aqTouchRank = (e) => { const G = AQ.G; if (!G || !G.active) return; try { const t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]); if (!t) return; const r = cv.getBoundingClientRect(); const p = { x: (t.clientX - r.left) / r.width * AQW, y: (t.clientY - r.top) / r.height * AQH }; if (aqHitRankPanel(G, p.x, p.y)) { e.stopPropagation(); e.preventDefault(); } } catch (er) {} };
  try { cv.addEventListener('touchstart', _aqTouchRank, { passive: false }); cv.addEventListener('touchmove', _aqTouchRank, { passive: false }); } catch (e) {}
  cv.addEventListener('wheel', (e) => { const G = AQ.G; if (!G || !G.active) return; e.preventDefault();
    /* v50: 펼친 순위표 위 휠 = 순위 스크롤, 그 외엔 줌 */
    try { const p = toLocal(e); if (aqRanksExpanded(G) && aqHitRankPanel(G, p.x, p.y)) { G.rankScroll = clamp((G.rankScroll || 0) + e.deltaY * 0.6, 0, aqRankGeom(G).maxScroll); return; } } catch (er) {}
    G.zoomTarget = clamp((G.zoomTarget == null ? (G.zoomMul || 1) : G.zoomTarget) * (e.deltaY > 0 ? 0.9 : 1.1), AQ_ZOOM_MIN, AQ_ZOOM_MAX); }, { passive: false });
}

function aqSetTarget(G, lx, ly){
  G.tx = G.camX + (lx - AQW / 2) / G.scale;
  G.ty = G.camY + (ly - AQH / 2) / G.scale;
  G.steer = true;
}
/* v95(#55264): 부스트 시작 물보라 FX — 부스트가 실제로 켜지는 순간(에너지 상승 에지) 한 번 재생 */
function aqBoostBurst(G){
  const p = G.p; const sp = Math.hypot(p.vx, p.vy) || 1;
  /* v106(#56948): 부스트 즉각 반응 — 누른 순간 진행 방향(또는 조종 방향)으로 탄력 가속 */
  const _hasS = Math.hypot(G.steerX || 0, G.steerY || 0) > 0.08;
  const _kx = _hasS ? G.steerX : p.vx / sp, _ky = _hasS ? G.steerY : p.vy / sp;
  p.vx = p.vx * 0.72 + _kx * 150; p.vy = p.vy * 0.72 + _ky * 150;
  for (let i = 0; i < 8; i++) { const a = Math.random() * TAU; G.bubbles.push({ x: p.x, y: p.y + rnd(-10, 10), r: rnd(5, 12), t: 0, dur: rnd(0.5, 0.9), vx: Math.cos(a) * 30, vy: Math.sin(a) * 30 - 26 }); }
  /* v80(§16): 부스트 물보라 — 방사형 워터 링 2겹 + 흰 물방울 파티클 + 버블 추가 */
  G.trails = G.trails || [];
  G.trails.push({ x: p.x, y: p.y, r: Math.max(18, G.size * 0.55), vr: 260, t: 0, dur: 0.42, c: '#BFF4FF', w: 4 });
  G.trails.push({ x: p.x, y: p.y, r: Math.max(12, G.size * 0.32), vr: 170, t: 0.05, dur: 0.36, c: '#FFFFFF', w: 2.5 });
  for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, s2 = rnd(50, 150); G.parts.push({ x: p.x, y: p.y, vx: Math.cos(a) * s2 - p.vx * 0.12, vy: Math.sin(a) * s2 - p.vy * 0.12, r: rnd(2, 5), c: i % 3 ? '#CFF6FF' : '#FFFFFF', t: 0, dur: rnd(0.3, 0.6) }); }
  for (let i = 0; i < 6; i++) { const a = Math.random() * TAU; G.bubbles.push({ x: p.x + Math.cos(a) * 8, y: p.y + Math.sin(a) * 8, r: rnd(4, 9), t: 0, dur: rnd(0.45, 0.8), vx: Math.cos(a) * 60 - p.vx * 0.1, vy: Math.sin(a) * 60 - p.vy * 0.1 - 20 }); }
  try { V96.sfx('select'); V96.haptic && V96.haptic(12); } catch (e) {}
}
/* v179 병렬3(#72283): 부스트 = 홀드 가속(Hold-to-Boost). 1회 탭 원샷 버스트/토글 폐지 — 누르는 동안만 가속, 떼면 즉시 OFF.
   구 aqBoost(G) 는 레거시/디버그 호출 전용으로만 남기고 0.2초 짧은 홀드로 동작한다 */
function aqBoost(G){
  if (!G || G.over) return false;
  const ok = aqBoostHoldStart(G, 'tap');
  if (ok) { try { if (typeof setTimeout === 'function') setTimeout(function(){ const g = AQ.G; if (g && g.boostHoldId === 'tap') aqBoostHoldRelease(g, 'tap'); }, 200); } catch (e) {} }
  return ok;
}
/* v179: 부스트 버튼/키를 누르는 즉시 ON — 게이지가 남아 있는 동안 계속 가속 (이동 손가락과 독립된 pointerId / 'key:Space' 등) */
function aqBoostHoldStart(G, pid){
  if (!G || G.over) return false;
  if (G.boostHold && G.boostHoldId === pid) return true;
  if (G.boostEnergy == null) G.boostEnergy = AQ_BOOST_MAX;
  if (G.boostEnergy <= 0.02) { G.boostHold = false; G.boostHoldId = pid; G.boostLocked = true; try { V96.sfx('err'); } catch (e) {} return false; }
  G.boostHold = true; G.boostHoldId = pid; G.boostLocked = false; G.boostDownAt = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('combo', { src: 'aqua.boost', shake: 2.2, shakeMs: 80 }); } catch (e) {}
  return true;
}
function aqBoostHoldRelease(G, pid){
  if (!G) return;
  if (pid != null && G.boostHoldId !== pid) return;
  /* v179: 떼는 즉시 OFF — 짧은 탭도 누른 시간만큼만 짧게 반응한다(기존: 0.24s 미만 탭 → 1.15s 버스트) */
  G.boostHold = false; G.boostHoldId = null; G.boostLocked = false;
}
/* v179: 들어오는 모든 홀드 해제 — 창 blur · 탭 숨김 · 판 종료 */
function aqBoostReleaseAll(G){
  const g = G || (AQ && AQ.G); if (g && g.boostHold) aqBoostHoldRelease(g, null);
}
/* 황금 보물 조개 등 즉시 속도 버스트 — 에너지 풀을 채우고 sec 초 무료 부스트 */
function aqBoostGift(G, sec){
  if (!G) return;
  G.boostEnergy = AQ_BOOST_MAX; G.boostHold = false; G.boostLocked = false;
  const bt = Math.min(sec || AQ_BOOST_T, AQ_BOOST_MAX);
  if (bt > (G.boostMinT || 0)) { G.boostMinT = bt; G.boostBurstMax = bt; }
}
/* v97(#55482 메모): 부스트 HUD 표시(남은 시간 t / 전체 tMax) — 짧은 탭(0.24s 미만) 1.15s 버스트 동안은 에너지 풀(2.4s)이 아니라
   실제 남은 버스트 시간(t=min(에너지, boostMinT), tMax=버스트 전체 길이 ≤1.15s)을 돌려준다. 길게 누르는 홀드 중에는 에너지 잔여/2.4s. */
function aqBoostView(G){
  if (!G) return { t: 0, tMax: AQ_BOOST_MAX, burst: false };
  const en = Math.max(0, G.boostEnergy == null ? AQ_BOOST_MAX : G.boostEnergy);
  const minT = Math.max(0, G.boostMinT || 0);
  if (minT > 0 && !G.boostHold && en > 0) return { t: Math.min(en, minT), tMax: Math.max(0.01, Math.min(G.boostBurstMax || minT, AQ_BOOST_MAX)), burst: true };
  return { t: Math.max(0, G.boostT || 0), tMax: AQ_BOOST_MAX, burst: false };
}
/* v95(#55264): 초슬림 DOM HUD 의 부스트 원(#v59Boost)을 pointerdown/up 으로 직접 추적 — click 은 캡처 단계에서 소비해 중복 발동 0 */
let _AQ_BOOST_BTN = null, _AQ_BOOST_WIN = false;
function aqBindDomBoost(){
  try {
    if (_AQ_BOOST_BTN && _AQ_BOOST_BTN.isConnected) return;
    _AQ_BOOST_BTN = document.getElementById('v59Boost');
    const btn = _AQ_BOOST_BTN; if (!btn || btn._aqHold) return;
    btn._aqHold = true;
    try { btn.style.touchAction = 'none'; } catch (e) {}
    btn.addEventListener('pointerdown', (e) => {
      const G = AQ.G; if (!G || !G.active) return;
      try { e.preventDefault(); e.stopPropagation(); } catch (er) {}
      /* v179: 홀드 가속 — pointerdown ON → pointerup/cancel/leave · blur · 탭 숨김에서 즉시 OFF (setPointerCapture 안 함: pointerleave 가 살아나도록) */
      aqBoostHoldStart(G, e.pointerId);
    }, { passive: false });
    const up = (e) => { const G = AQ.G; if (G && G.boostHoldId === e.pointerId) aqBoostHoldRelease(G, e.pointerId); };
    btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('pointerleave', up); btn.addEventListener('lostpointercapture', up);
    if (!_AQ_BOOST_WIN) { _AQ_BOOST_WIN = true; try {
      window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      window.addEventListener('blur', () => { aqBoostReleaseAll(); });
      if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => { try { if (document.visibilityState === 'hidden' || document.hidden) aqBoostReleaseAll(); } catch (e) {} });
    } catch (e) {} }
    /* 기존 click 핸들러(V59.aquaBoost)와 중복 발동 금지 — 캡처 단계에서 소비 */
    btn.addEventListener('click', (e) => { try { e.preventDefault(); e.stopImmediatePropagation(); } catch (er) {} }, true);
    btn.addEventListener('contextmenu', (e) => { try { e.preventDefault(); e.stopPropagation(); } catch (er) {} }, true);
  } catch (e) {}
}
/* v111(#57337): 중앙 배너는 항상 1개 — 새 배너가 기존 배너를 즉시 교체한다(4겹 스택 제거) */
function aqBanner(G, text, sub, color, dur){
  if (!G || !text) return;
  G.banner = { text: String(text), sub: sub || '', color: color || '#FFE066', t: 0, dur: dur || 1.9 };
}
/* v91(?v=92)·v111: 배지 기준 y — 상단 초슬림 HUD(168px) 바로 아래 '상단 안전 영역' · 물고기 중앙 시야 비침범 */
function aqBannerY(){ const _vh = Math.max(1, window.innerHeight || 844); return Math.max(202 * AQH / _vh + 20, 110); } /* v168(44432): 상단 HUD 가 안전영역+먹이 폭주 카운트다운 캡슐까지 200css 로 자라 배너를 그 아래(222css~)로 — 캡슐·FRENZY 바와 겹침 0 */
/* v135(#43842): 킬 피드('A → B 삼킴!') 안전 y — FRENZY 바(상단 HUD ~168css) 아래 자리로 내려 배지·광란 바와 겹침 0 */
function aqKillFeedY(){ return aqBannerY() + 30; }
/* v127: 포식 성장 손맛 — 3D 메시 확대 탄성(scale 팝) + 짧은 파티클/링 피드백
   aqGrowPopFactor(amp, t): t=0 에서 1 → 약 0.065초에 1+amp×0.55 (최대 +18.7%) → 0.6초 뒤 1 로 감쇠하는 단일 감쇠 사인.
   v108 frame 이 플레이어 root.scale 에 같은 함수를 곱한다(3D·2D·상태 모두 이 함수 하나). */
const AQ_GROW_POP_MAX = 0.34, AQ_GROW_POP_LIFE = 0.60;
function aqGrowPopFactor(amp, t){
  const a = Math.min(AQ_GROW_POP_MAX, Math.max(0, +amp || 0)); if (!(a > 0)) return 1;
  const tt = Math.max(0, +t || 0); if (tt >= AQ_GROW_POP_LIFE) return 1;
  return 1 + a * Math.exp(-tt * 8.5) * Math.sin(tt * 26);
}
function aqGrowPop(G, amp, why){
  if (!G) return 0;
  const a = Math.min(AQ_GROW_POP_MAX, Math.max(0, +amp || 0)); if (!(a > 0)) return 0;
  G.growPopAmp = Math.max(G.growPopAmp || 0, a);
  G.growPopT = 0; G.growPopN = (G.growPopN || 0) + 1; G.growPopWhy = why || 'eat';
  G.growPopPeak = Math.max(G.growPopPeak || 0, G.growPopAmp);
  return G.growPopAmp;
}
/* 성장 순간 짧은 파티클 — 기존 G.parts 풀(상한 90)을 그대로 써서 2D·3D 공통 연출, 70개 넘으면 생략 */
function aqGrowBurst(G, n, cols){
  try {
    if (!G || !G.parts || !G.p) return 0;
    if (G.parts.length > 70) return 0;
    const p = G.p, cs = cols || ['#FFE887', '#B8FFF6', '#FFFFFF'];
    for (let i = 0; i < (n || 10); i++) { const a = Math.random() * TAU, sp = rnd(36, 120); G.parts.push({ x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 26, r: rnd(2.5, 5.5), c: cs[i % cs.length], t: 0, dur: rnd(0.3, 0.55) }); }
    return n || 10;
  } catch (e) { return 0; }
}
/* v147: 포식 성공 손맛 — 짧은 히트스탑(25~40ms) + 수중 기포/스파크 버스트.
   aqHitstop: G.hitstopT 를 25~40ms 로 세팅 → 프레임 루프(petland-v96-games-a.js V96.startLoop)가 그 동안
              월드 스텝·G.t 를 건너뛴다(정확히 2프레임 ≈ 33ms 정지 · 화면은 마지막 프레임 그대로).
   aqEatBurst: 먹은 자리에서 기포가 사방으로 퍼지며 떠오르고, 밝은 스파크가 짧게 튀는 연출 — 전용 배열 G.eatB/G.eatS. */
const AQ_HITSTOP_MIN = 0.025, AQ_HITSTOP_MAX = 0.04;
function aqHitstop(G, sec){
  if (!G || G.over) return 0;
  const s = Math.min(AQ_HITSTOP_MAX, Math.max(AQ_HITSTOP_MIN, +sec || 0));
  G.hitstopT = Math.max(G.hitstopT || 0, s);
  G.hitstopN = (G.hitstopN || 0) + 1;
  G.hitstopPeak = Math.max(G.hitstopPeak || 0, G.hitstopT);
  return G.hitstopT;
}
function aqEatBurst(G, x, y, strength, cols){
  try {
    if (!G) return 0;
    const sp = clamp(+strength || 1, 0.4, 2.4);
    /* 결정적 소형 PRNG — Math.random 스트림을 섭취 연출이 소비하지 않아 시드 시뮬 결과가 흔들리지 않는다.
       G.bubbles / G.parts 풀도 건드리지 않고 전용 배열(G.eatB · G.eatS)에 쌓아 기존 풀·상한·RNG 소비에 영향 0 */
    let sd = (Math.imul((G.eats | 0) + 1, 2654435761) ^ Math.imul(((G.t || 0) * 100) | 0, 40503) ^ 0x9e3779b9) >>> 0;
    const br = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; };
    const eb = G.eatB || (G.eatB = []), es = G.eatS || (G.eatS = []);
    let n = 0;
    if (eb.length < 60) {
      const nb = Math.min(10, 4 + Math.round(2.2 * sp));
      for (let i = 0; i < nb; i++) {
        const a = br() * TAU, rr = 4 + br() * (12 + 8 * sp);
        eb.push({ x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr, r: 2.6 + br() * 3.8 + sp * 1.2, t: 0, dur: 0.38 + br() * 0.32, vx: Math.cos(a) * (24 + br() * 64) * sp, vy: Math.sin(a) * (14 + br() * 42) * sp - 34 });
        n++;
      }
    }
    if (es.length < 60) {
      const cs = cols || ['#FFFFFF', '#FFF3B0', '#B8FFF6'];
      const ns = Math.min(9, 3 + Math.round(1.8 * sp));
      for (let i = 0; i < ns; i++) { const a = br() * TAU, v = (70 + br() * 110) * (0.75 + 0.25 * sp); es.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 18, r: 1.6 + br() * 1.8, c: cs[i % cs.length], t: 0, dur: 0.16 + br() * 0.16 }); }
    }
    return n;
  } catch (e) { return 0; }
}
/* v111(#57337): 버스트/링/스파크 VFX 쿨다운 — 같은 키의 효과는 ≥0.35초 간격으로만 */
function aqFxOk(G, key, cd){
  if (!G) return false;
  const k = '_fx_' + key; const now = G.t || 0;
  if (now - (G[k] == null ? -9 : G[k]) < (cd == null ? AQ_FX_CD : cd)) return false;
  G[k] = now; return true;
}
/* v111(#57337): 부동 숫자 — 동시 최대 4개 · 0.35초 내 같은 merge 키 연속 획득은 1개 숫자로 합산 롤링 */
function aqPop(G, o){
  if (!G || !o) return null;
  const arr = G.pops || (G.pops = []);
  const now = G.t || 0;
  if (o.merge) {
    for (let i = arr.length - 1; i >= 0; i--) {
      const q = arr[i];
      if (q.merge === o.merge && (now - (q.t0 == null ? now : q.t0)) <= AQ_POP_MERGE) {
        q.sum = (q.sum || 0) + (o.value || 0);
        q.fmt = o.fmt || q.fmt || null;
        q.text = q.fmt ? q.fmt(q.sum) : ((o.pre || '') + q.sum + (o.post || ''));
        q.t = 0; q.x = o.x; q.y = o.y; q.t0 = now; q.c = o.c || q.c;
        return q;
      }
    }
  }
  while (arr.length >= AQ_POP_MAX) arr.shift();
  const q = { x: o.x, y: o.y, text: o.text, c: o.c, t: 0, dur: o.dur || 0.8, size: o.size || 14, merge: o.merge || null, sum: o.sum || o.value || 0, pre: o.pre || '', post: o.post || '', fmt: o.fmt || null, t0: now, kill: !!o.kill };
  arr.push(q); return q;
}
function aqBoom(G, lx, ly, o){
  try {
    if (!G || G.over) return; /* v82: 판이 끝난 뒤(결과 모달)에는 버스트를 더 띄우지 않는다 */
    if (!aqFxOk(G, 'boom', AQ_FX_CD)) return; /* v111(#57337): 버스트 링/스파크/번개 VFX ≥0.35초 쿨다운 */
    const rect = G.cv.getBoundingClientRect(); if (rect.width < 10) return;
    const vw = window.innerWidth || 390, vh = window.innerHeight || 844;
    /* v50(#48547): FX 글씨·파티클이 화면 좌우 밖으로 잘리지 않게 48px 안쪽으로 클램프 */
    const cx = clamp(rect.left + lx / AQW * rect.width, 48, vw - 48), cy = clamp(rect.top + ly / AQH * rect.height, 48, vh - 48);
    /* v82: 아쿠아 효과는 tag:'aqua' — 결과 모달이 열리면 자동 정리(FX.clearTag) */
    if (D.FX && D.FX.boom) D.FX.boom(Object.assign({ x: cx, y: cy, tag: 'aqua' }, o || {}, { text: '' })); /* v111: 중앙 FX 글씨 제거 — 같은 문구는 상단 배너 1개로 */
  } catch (e) {}
}

/* ================================================================ 3) 게임 스텝 */
/* v177 병렬3: V96.startLoop 는 dt 를 0.05s 로 자른다 — 20fps 미만에서는 게임이 실시간보다 느려져 '기어가는' 체감이 된다.
   호출 간 실시간(performance.now)을 재서 dt 보다 더 흘렀으면 최대 0.05s 를 앞서 한 번 더 시뮬레이션한다(렌더는 뒤따르는 본 스텝 한 번만).
   aqHitstop 직후 프레임은 보정하지 않는다(히트스탑의 의도적 정지를 취소하지 않게). */
function aqStepV177(dt){
  const G = AQ.G;
  if (!G || !G.active) { aqStep(dt); return; }
  const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
  const prev = G._v177Wall;
  const skip = !!G._v177HsSkip;
  G._v177Wall = now; G._v177HsSkip = false;
  let extra = 0;
  if (!skip && prev != null && now > 0) {
    const real = (now - prev) / 1000;
    if (real > AQ_CATCHUP_TRIG && real <= AQ_CATCHUP_GAP) extra = Math.min(AQ_CATCHUP_MAX - dt, real - dt);
    if (!(extra > 0.004)) extra = 0;
  }
  if (extra > 0) {
    const od = G._noDraw, o3 = G._no3d;
    G._noDraw = true; G._no3d = true; G.t += extra; /* startLoop 이 더하지 않은 경과분을 게임 시간에도 반영 */
    try { aqStep(extra); } catch (e) {}
    G._noDraw = od; G._no3d = o3;
  }
  aqStep(dt);
  if ((G.hitstopT || 0) > 0) G._v177HsSkip = true;
}
function aqStep(dt){
  const G = AQ.G; if (!G || !G.active) return;
  /* v81(#54235): 알까기 모달이 열려 있는 동안 타이머·포식자 이동·피격/먹힘 판정 완전 정지 (무적) */
  if (G._eggPaused || aqEggIsOpen()) { if (G.boostHold) aqBoostHoldRelease(G, null); return; }
  if (G.over) { if (G.boostHold) aqBoostHoldRelease(G, null); if (!G._noDraw) aqDraw(G); return; }
  aqBindDomBoost(); /* v95(#55264): 초슬림 HUD 부스트 원 홀드 추적 (DOM 생성 직후 1회 바인딩) */
  /* v150(#66552·#66565): 큰 프레임 드롭·직접 호출 dt 를 0.05s 로 상한 — 물고기가 화면 밖으로 순간이동하던 원인 차단 */
  if (!(dt > 0) || !isFinite(dt)) dt = 1 / 60; else if (dt > 0.05) dt = 0.05;
  G.frames++; /* v44: G.t 는 V96.startLoop 이 이미 dt 만큼 더한다 — 이중 누적 제거(타이머 2배속 버그) */
  const p = G.p, cfg = G.cfg;

  /* ---- v89: FRENZY(광란 모드) — 연속 포식 콤보/게이지 100 충전 시 6초 발동 (aqStartFrenzy 가 켠다) ---- */
  if (G.frenzyT > 0) {
    G.frenzyT = Math.max(0, G.frenzyT - dt);
    G.frenzy = G.frenzyT > 0; G.fzRemain = G.frenzyT;
    if (!G.frenzy) { G.wasFrenzy = false; G.fzCd = AQ_FRENZY_CD; aqBanner(G, 'FRENZY 종료', '다음 광란을 위해 콤보를 쌓아요!', '#9FE6FF', 1.1); } /* v111(#57337): 종료 후 12초 게이지 잠금 */
  } else { G.frenzy = false; G.fzRemain = 0; if ((G.fzCd || 0) > 0) G.fzCd = Math.max(0, G.fzCd - dt); }
  G.fzNext = 0;

  /* v44: 무한 모드 — 시간 제한 종료 없음. 삼켜지거나(패배) '← 나가기' 정산 때까지 계속 성장·경쟁 */

  /* ---- v46: 알 부화 버프 타이머 · 부화 팝업 진행 ---- */
  const eb = G.eggBuf || (G.eggBuf = { speed: 0, growth: 0, xp: 0 });
  for (const bk in eb) if (eb[bk] > 0) eb[bk] = Math.max(0, eb[bk] - dt);
  if (G.eggHatch) { G.eggHatch.t += dt; if (G.eggHatch.t >= G.eggHatch.dur) G.eggHatch = null; }
  /* v103(#55892): 바다 특수 아이템 지속 효과 · 콤보 체인 보상 타이머 */
  if (G.magnetT > 0) { const _w = G.magnetT > 0; G.magnetT = Math.max(0, G.magnetT - dt); if (_w && G.magnetT <= 0) aqToast(G, '자석 진주 효과 종료', '#9FD8E8', 1.0); }
  if (G.starT > 0) { const _w = G.starT > 0; G.starT = Math.max(0, G.starT - dt); if (_w && G.starT <= 0) aqToast(G, '별가사리 효과 종료', '#E8D8A0', 1.0); }
  if (G.comboBoostT > 0) G.comboBoostT = Math.max(0, G.comboBoostT - dt);

  /* ---- v111(#57348·#57352): 성장·자동 줌 — 크기는 단조 증가, 줌은 1차 댐핑 ---- */
  /* 표시 cm · 3D 스케일의 단일 기준 = eff(px) = size × visK.
     ⓐ 몸집 배수는 전부 '성장 속도(XP 배율)'로 옮겼다 — FRENZY 1.06× · 알 부화 성장 1.25× · 별가사리 2× 가 targetSize 를 직접
        키우고 줄여 840cm↔720cm 로 출렁이던 원인(버프 종료마다 target 이 하락) 제거.
     ⓑ eff 는 살아 있는 동안 절대 줄지 않는다(단조 증가). 스킨(visK)이 바뀌어도 eff 를 유지 → cm·3D 크기가 튀지 않는다.
     ⓒ 레벨업·강화로 target 이 오르면 부드럽게 댐핑(시간상수 ≈ 0.55초)으로 따라간다. */
  const pvkNow = aqPlayerVisK(G) || 1;
  /* v135(#62656): eff 목표에서 종 visK 곱셈 제거 — 모든 종이 같은 레벨에서 같은 표시 크기(cm)로 자란다(고래상어만 1.38배 크게 시작하던 편차 0) */
  const baseEffTarget = aqSizeFor(G.lv) * ((G.stats && G.stats.growth) || 1);
  const eatEffNow = G.eatEff || 0; /* v160(#44180): 한입 즉시 성장 누적(eff) — 레벨 목표에 더해 영구 유지(단조 증가) */
  const effTarget = baseEffTarget + eatEffNow;
  if (!(G.eff > 0)) G.eff = effTarget;
  if (effTarget > G.eff) G.eff += (effTarget - G.eff) * Math.min(1, dt * 1.8);
  G.size = G.eff / pvkNow;
  /* v71(#52766): 표시 cm 도 eff 에서만 나온다 — 3D 표시 길이·이름표 색·먹기 판정과 1:1 */
  G._pvk = pvkNow; G._pEff = G.eff; G.cm = aqCmOf(aqDispEff(G)); /* v160: 표시 cm 은 한입 성장·치어 배율이 반영된 aqDispEff 하나로 */
  /* v146(#65465): 바다 배율 — 플레이어 eff ÷ 기본 eff. 치어 출발(AquaTraits enforceSize)로 eff 가 작아진 만큼 먹이 cm·3D 크기도 같은 비율로 작아진다
     v160: 한입 성장분(eatEff)은 빼고 레벨·치어 배율만 본다 — 먹은 만큼 바다 먹이가 같이 커지지 않는다 */
  { const _seaBaseEff = G.eff - eatEffNow; AQ_SEA_K = clamp((_seaBaseEff > 0 && baseEffTarget > 0) ? (_seaBaseEff / baseEffTarget) : 1, 0.25, 1); }
  /* v92·v111: autoZoom = eff 기반 단조 목표를 1차 댐핑(시간상수 ≈ 0.7초)으로 추종 — 급발진·진동 0 · userZoomMul(0.08~2.0) 존중 */
  const _azT = aqAutoZoomFor(G.eff);
  if (!(G.autoZoom > 0)) G.autoZoom = _azT;
  G.autoZoom += (_azT - G.autoZoom) * Math.min(1, dt * 1.4);
  if (G.autoZoom < _azT) G.autoZoom = _azT;                       /* 뒤로만(단조) — 커졌다 작아졌다 0 */
  G.autoView = 700 / Math.max(0.01, G.autoZoom);
  const _zT = clamp(G.zoomTarget == null ? (G.zoomMul || 1) : G.zoomTarget, AQ_ZOOM_MIN, AQ_ZOOM_MAX);
  const _zmNow = clamp(G.zoomMul || 1, AQ_ZOOM_MIN, AQ_ZOOM_MAX);
  G.zoomMul = _zmNow + (_zT - _zmNow) * Math.min(1, dt * 9);
  G.zoomTarget = _zT;
  const _minEff = Math.max(AQ_ZOOM_TOTAL_MIN, (AQH / AQ_VIEW_MAX_LOG) * (700 / AQW)); /* v127: 최소 축소 시야 상한 = AQ_VIEW_MAX_LOG (바닥 16% 상시 노출) */
  G.zoomMinEff = _minEff;
  G.zoomEff = Math.max(_minEff, G.autoZoom * G.zoomMul);
  G.scale = (AQW / 700) * G.zoomEff;
  /* v150: 천적/보스 경계 접근 카메라 보조 — 시야 경계(±16% 여유) 안에 나보다 큰 천적이 들어오면
     부드럽게(시간상수 ≈0.45초) 살짝 줌아웃(≤6%) + 천적 쪽으로 카메라 목표를 미세 보정(갑작스런 점프 0) */
  { const _vw0 = AQW / G.scale, _vh0 = AQH / G.scale;
    let _dgNeed = 0, _dgX = 0, _dgY = 0;
    if (!G.over && G.protectT <= 0) {
      const _vx = _vw0 / 2 * 1.16, _vy = _vh0 / 2 * 1.16, _vR = Math.max(1, Math.hypot(_vx, _vy) * 0.9);
      for (let _di = 0; _di < G.rivals.length; _di++) {
        const _dr = G.rivals[_di]; if (!_dr || !_dr.alive) continue;
        if (Math.abs(_dr.x - G.camX) > _vx || Math.abs(_dr.y - G.camY) > _vy) continue;
        if (!aqRelVis(G, _dr, _di).dangerous) continue;
        const _ddx = _dr.x - p.x, _ddy = _dr.y - p.y; const _dd = Math.hypot(_ddx, _ddy);
        const _dk = clamp(1 - _dd / _vR, 0, 1);
        if (_dk > _dgNeed) { _dgNeed = _dk; _dgX = _ddx; _dgY = _ddy; }
      }
    }
    G.dangerK = (G.dangerK || 0) + (_dgNeed - (G.dangerK || 0)) * Math.min(1, dt * 2.2);
    if (G.dangerK < 0.002) G.dangerK = 0;
    G.dangerOffX = _dgX; G.dangerOffY = _dgY;
    if (G.dangerK > 0) { G.zoomEff = Math.max(_minEff, G.autoZoom * G.zoomMul * (1 - 0.06 * G.dangerK)); G.scale = (AQW / 700) * G.zoomEff; } /* 최소 줌 상한(_minEff) 유지 — 최대 시야 캡 침범 0 */
  }
  const vw = AQW / G.scale, vh = AQH / G.scale;
  G.viewW = vw; G.viewH = vh;

  /* ---- 플레이어 조작 ---- */
  const keys = (D.app && D.app.keys) || {};
  let kx = 0, ky = 0;
  if (keys.ArrowLeft || keys.KeyA) kx -= 1; if (keys.ArrowRight || keys.KeyD) kx += 1;
  if (keys.ArrowUp || keys.KeyW) ky -= 1; if (keys.ArrowDown || keys.KeyS) ky += 1;
  /* v95(#55264): 멀티터치 홀드 부스트 — 누르고 유지하는 동안 에너지 실시간 소모(원형 게이지 감소), 떼거나 바닥나면 자동 충전 */
  {
    if (G.boostEnergy == null) G.boostEnergy = AQ_BOOST_MAX;
    const wantBoost = !G.over && (G.boostHold || G.boostMinT > 0) && G.boostEnergy > 0;
    if (wantBoost) {
      G.boostEnergy = Math.max(0, G.boostEnergy - dt);
      if (G.boostMinT > 0) G.boostMinT = Math.max(0, G.boostMinT - dt);
      if (G.boostMinT <= 0 && !G.boostHold) G.boostBurstMax = 0; /* v97: 탭 버스트 종료 → 표시도 에너지/쿨다운으로 복귀 */
      if (G.boostEnergy <= 0) { G.boostEnergy = 0; G.boostHold = false; G.boostMinT = 0; G.boostBurstMax = 0; G.boostLocked = true; }
    } else if (G.boostEnergy < AQ_BOOST_MAX) {
      G.boostBurstMax = 0;
      G.boostEnergy = Math.min(AQ_BOOST_MAX, G.boostEnergy + dt * (AQ_BOOST_MAX / AQ_BOOST_RECHARGE));
    }
    const boosting = wantBoost && G.boostEnergy > 0;
    G.boostT = boosting ? G.boostEnergy : 0;
    /* 게이지: 발동 중 = 남은 에너지(t/tMax) · 충전 중 = 1 - cd/cdMax · 가득 = READY(cd 0) */
    G.boostCd = boosting ? 0.001 : (AQ_BOOST_MAX - G.boostEnergy) / AQ_BOOST_MAX * AQ_BOOST_RECHARGE;
    if (boosting && !G._boostWas) aqBoostBurst(G);
    G._boostWas = boosting;
  }
  G.feverT = Math.max(0, G.feverT - dt);
  const boostMul = G.boostT > 0 ? 2.05 : 1, feverMul = G.feverT > 0 ? 1.14 : 1; /* v93(#55120): 부스트 속도 체감 ↑ */
  const eggSpdMul = eb.speed > 0 ? 1.25 : 1;
  /* v103(#55892): 10콤보 체인 보상 — 3초간 이동 속도 +35% */
  const comboSpdMul = G.comboBoostT > 0 ? 1.35 : 1;
  /* v114(#57726): 크기 연동 속도 커브 — Lv.1 ×1.22(경쾌) → Lv.30 ×0.785(묵직). 기본 속도·턴(가속 보간)에 함께 적용,
     부스트 중에는 커브 하한 ×1.0 + 부스트 가속 22 그대로 → 부스트는 항상 짜릿하다 */
  const speedScale = aqSpeedScale(G.lv);
  const spdCurve = G.boostT > 0 ? Math.max(1, speedScale) : speedScale;
  const turnK = Math.max(0.78, Math.min(1.22, spdCurve));
  G.speedScale = speedScale; G.spdCurve = spdCurve;
  const maxSpd = 244 * spdCurve * boostMul * feverMul * G.stats.speed * eggSpdMul * comboSpdMul;
  G.maxSpd = maxSpd;
  /* v150(#66552): 플레이어 속도 상한·NaN 방어 — 넉백/부스트 뒤 초고속 튕김으로 화면 밖으로 날아가지 않게 */
  { const _pvM = Math.max(650, maxSpd * 2.2); if (!isFinite(p.vx)) p.vx = 0; if (!isFinite(p.vy)) p.vy = 0; if (p.vx > _pvM) p.vx = _pvM; else if (p.vx < -_pvM) p.vx = -_pvM; if (p.vy > _pvM) p.vy = _pvM; else if (p.vy < -_pvM) p.vy = -_pvM; }
  let dvx = 0, dvy = 0;
  if (kx || ky) { const l = Math.hypot(kx, ky); dvx = kx / l * maxSpd; dvy = ky / l * maxSpd; G.steer = false; G.steerX = 0; G.steerY = 0; }
  else if (G.dragging && (G.steerX || G.steerY)) {
    /* v10.9(?v=40): 터치 원점에서 끈 방향·세기로 헤엄 (부드러운 관성 + 데드존) */
    dvx = G.steerX * maxSpd; dvy = G.steerY * maxSpd;
  }
  const acc = Math.min(1, dt * (G.boostT > 0 ? AQ_TURN_BOOST_K : (G.dragging ? AQ_TURN_DRAG_K : AQ_TURN_KEY_K) * turnK)); /* v114: 속도 커브 · v177: 반응성 상향(드래그 24·키 12·부스트 32) */
  p.vx += (dvx - p.vx) * acc; p.vy += (dvy - p.vy) * acc;
  /* v114(#57815·43683): 하단 경계 — 물고기 실제 화면 반지름(1.5×eff) + 스케일 반비례 여유(화면 28px)를 두어
     바다 맨 아래에서도 몸·이름표가 화면 하단에 반쯤 잘리지 않는다(카메라는 바닥 클램프까지 그대로 추종) */
  const _pEffNow = (G.eff > 0) ? G.eff : aqEffOf(G.size, G._pvk || 1);
  const _pRad = 1.5 * _pEffNow + 4;
  const _padLog = Math.max(44, 28 / Math.max(0.04, G.scale || 0.1));
  /* v116(#58484): 하단 안전 구역 — 카메라 하한(aqCamLimits)일 때도 '나 · XXcm' 배지·몸이 화면 아래 108css 안으로 절대 못 간다 */
  const _cyLimNow = aqCamLimits(vh);
  const _safeBotLog = AQ_BOTTOM_SAFE_CSS * (AQH / Math.max(1, aqViewportH()));
  const _safeMaxY = _cyLimNow.effMax + (AQH / 2 - _safeBotLog) / Math.max(0.04, G.scale || 0.1);
  const _maxX = Math.max(_pRad + 8, AWW - _pRad - _padLog), _maxY = Math.max(_pRad + 8, Math.min(AQ_BOTTOM_LOG - _pRad - _padLog, _safeMaxY));
  p.x = clamp(p.x + p.vx * dt, _pRad + _padLog, _maxX);
  p.y = clamp(p.y + p.vy * dt, Math.min(G.size + 8, AWH * 0.5), _maxY);
  /* v115: 은신처 — 작은 물고기(cm ≤ safeMaxCm)는 안에 숨고(hidden), 큰 포식자는 밀려나 관통하지 못한다 */
  {
    const _pCmCov = G.cm || aqCmOf(G.eff > 0 ? G.eff : aqEffOf(G.size, G._pvk || 1));
    aqPushOutOfCover(p, _pCmCov, _pRad + _padLog, _maxX, Math.min(G.size + 8, AWH * 0.5), _maxY);
    const _pc = aqCoverAt(p.x, p.y, _pCmCov);
    const _wasHidden = !!G.hidden; G.hidden = !!_pc; G.hideId = _pc ? _pc.id : null; G.hideKind = _pc ? _pc.kind : null;
    if (G.hidden && !_wasHidden) aqToast(G, '숨음 — 큰 포식자가 못 들어와요', '#BFEFFF', 1.5);
    /* v150(#66552): 좌표가 NaN/Infinity 로 오염되면 화면에서 사라진다 — 유한값으로 즉시 복구 */
    if (!isFinite(p.x) || !isFinite(p.y)) { p.x = clamp(G.camX || AWW / 2, _pRad + _padLog, _maxX); p.y = clamp(G.camY || AWH / 2, 60, Math.max(61, _maxY)); p.vx = 0; p.vy = 0; }
  }
  p.phase += dt;
  if (p.bumpT > 0) p.bumpT -= dt;
  if (G.protectT > 0) G.protectT = Math.max(0, G.protectT - dt);
  /* v52(#13): 순위표 관성 스크롤 (손을 떼면 부드럽게 감속) */
  if (!G.rankDrag && Math.abs(G.rankVel || 0) > 1) {
    const _rg0 = aqRankGeom(G); G.rankScroll = clamp((G.rankScroll || 0) + G.rankVel * dt, 0, _rg0.maxScroll);
    G.rankVel *= Math.exp(-dt * 6.5); if (Math.abs(G.rankVel) < 14) G.rankVel = 0;
    if (G.rankScroll <= 0 || G.rankScroll >= _rg0.maxScroll) G.rankVel *= 0.4;
  }
  if (G.warnCd > 0) G.warnCd = Math.max(0, G.warnCd - dt);
  if (G.dangerCd > 0) G.dangerCd = Math.max(0, G.dangerCd - dt);
  if (p.squash > 0) p.squash = Math.max(0, p.squash - dt * AQ_SQUASH_DECAY);
  const pSpd = Math.hypot(p.vx, p.vy), pDirX = p.vx / (pSpd || 1), pDirY = p.vy / (pSpd || 1);

  /* 기포 트레일 — v80(§16): 부스트 중에는 더 촘촘한 버블 꼬리 + 흰 물보라 파티클 */
  G.bubbleT -= dt;
  if (pSpd > 130 && G.bubbleT <= 0) {
    G.bubbleT = G.boostT > 0 ? 0.026 : 0.1;
    G.bubbles.push({ x: p.x - pDirX * G.size * 0.85 + rnd(-7, 7), y: p.y - pDirY * G.size * 0.85 + rnd(-9, 9), r: rnd(4, 9) + (G.boostT > 0 ? 4 : 0), t: 0, dur: rnd(0.55, 1.0), vx: rnd(-12, 12), vy: rnd(-34, -12) });
    if (G.boostT > 0) {
      G.bubbles.push({ x: p.x - pDirX * G.size * 1.25 + rnd(-5, 5), y: p.y - pDirY * G.size * 1.25 + rnd(-6, 6), r: rnd(2.5, 5.5), t: 0, dur: rnd(0.35, 0.6), vx: rnd(-22, 22) - pDirX * 24, vy: rnd(-22, 6) - pDirY * 24 });
      if (Math.random() < 0.5) G.parts.push({ x: p.x - pDirX * G.size * 0.9 + rnd(-6, 6), y: p.y - pDirY * G.size * 0.9 + rnd(-6, 6), vx: -pDirX * rnd(40, 110) + rnd(-25, 25), vy: -pDirY * rnd(40, 110) + rnd(-25, 25), r: rnd(1.5, 3.5), c: '#DFFAFF', t: 0, dur: rnd(0.22, 0.4) });
    }
  }

  /* ---- 카메라 ---- */
  const _dgK2 = G.dangerK || 0;
  const tcx = clamp(p.x + p.vx * 0.2 + (G.dangerOffX || 0) * 0.10 * _dgK2, Math.min(vw / 2, AWW / 2), AWW - Math.min(vw / 2, AWW / 2));
  /* v116(#58484·#58546): 천장 클램프 유지 · 하한은 수조 바닥 아래 16% viewH(aqCamLimits) + 시선 아래 8% 바이어스 —
     Lv.1 첫 화면에서도 해저 모래 바닥이 하단에 보이고, 플레이어·골드 배지는 중앙 안전 구역에 머문다. 3D(v108) 클램프와 1:1 */
  const tcy = _cyLimNow.min > _cyLimNow.max ? (_cyLimNow.min + _cyLimNow.max) / 2 : clamp(p.y + p.vy * 0.2 + vh * AQ_CAM_BIAS + (G.dangerOffY || 0) * 0.10 * _dgK2, _cyLimNow.min, _cyLimNow.max);
  const ck = Math.min(1, dt * (AQ_CAM_FOLLOW_K + 2.5 * _dgK2)); /* v177: 카메라 추종 5.5 → 8.5 — 조향 즉시 따라오는 시야 */
  G.camX += (tcx - G.camX) * ck; G.camY += (tcy - G.camY) * ck;
  /* v150(#66552): 카메라 좌표 NaN 가드 — 한 프레임이라도 NaN 이면 물고기·이름표가 화면에서 통째로 사라진다 */
  if (!isFinite(G.camX)) G.camX = isFinite(tcx) ? tcx : AWW / 2; if (!isFinite(G.camY)) G.camY = isFinite(tcy) ? tcy : AWH / 2;
  if (vw >= AWW) G.camX = AWW / 2;
  /* v127(#58549): vh >= AWH 일 때 camY 를 AWH/2 로 고정하던 예전 코드가 바닥선(10020)을 화면 아래로 밀어냈다(floorBand 0).
     이제 최대 시야에서 상·하한이 같아 자연히 (수조 천장+바닥 확장)/2 로 고정되고 바닥 띠 16% 가 유지된다. */
  G.camLimits = _cyLimNow;

  /* ---- 먹이 스폰/유영 (v44 무한: 펠릿·진주알·보물상자 + 바다가 비지 않게 화면 밖에서 군집 계속 유입) ---- */
  /* v44: 작은 먹이 떼 군집(Boids) — 3개 무리 중심이 바다를 천천히 유영하고, 개체는 무리 중심 주변을 맴돈다 */
  for (let k = 0; k < G.schools.length; k++) {
    const sc = G.schools[k]; sc.dirT -= dt;
    if (sc.dirT <= 0) { sc.dirT = rnd(2.5, 5.5); const a = Math.random() * TAU; sc.dx = Math.cos(a); sc.dy = Math.sin(a); }
    sc.x += sc.dx * sc.spd * dt; sc.y += sc.dy * sc.spd * dt;
    if (sc.x < 150) { sc.x = 150; sc.dx = Math.abs(sc.dx); } else if (sc.x > AWW - 150) { sc.x = AWW - 150; sc.dx = -Math.abs(sc.dx); }
    if (sc.y < 130) { sc.y = 130; sc.dy = Math.abs(sc.dy); } else if (sc.y > AWH - 130) { sc.y = AWH - 130; sc.dy = -Math.abs(sc.dy); }
    /* v111(#57334): 넓은 바다 — 무리가 플레이어와 2600px(x)/1900px(y) 넘게 멀어지면 반대편으로 순환해 주변 생태 유지 */
    { const _cdx = sc.x - G.p.x, _cdy = sc.y - G.p.y;
      if (_cdx > 2600) sc.x = clamp(G.p.x - 2400, 150, AWW - 150); else if (_cdx < -2600) sc.x = clamp(G.p.x + 2400, 150, AWW - 150);
      if (_cdy > 1900) sc.y = clamp(G.p.y - 1750, 130, AWH - 130); else if (_cdy < -1900) sc.y = clamp(G.p.y + 1750, 130, AWH - 130); }
    /* 플레이어가 가까우면 무리가 살짝 흩어져 도망(떼 전체가 떨어진다) */
    const pdx = sc.x - G.p.x, pdy = sc.y - G.p.y; const pd2 = Math.hypot(pdx, pdy) || 1;
    if (pd2 < 170) { sc.x += pdx / pd2 * 60 * dt; sc.y += pdy / pd2 * 60 * dt; }
  }
  G.pelletT = (G.pelletT == null ? 0.5 : G.pelletT) - dt;
  /* v170(#44555): 알갱이 먹이 상한 10 → 16 · 리필 간격 0.7 → 0.42초(초반 0.30초) — 항상 화면 가득 먹이 알갱이가 깔린다 */
  if (G.pelletT <= 0) { G.pelletT = G.t < 20 ? 0.30 : 0.42; let pc = 0; for (const f of G.foods) if (f.sp === 'pellet' && !f.dead) pc++; if (pc < 16) aqSpawnSpecial(G, 'pellet'); }
  G.eggT = (G.eggT == null ? 8 : G.eggT) - dt;
  if (G.eggT <= 0) { G.eggT = G.frenzy ? 4.2 : rnd(8, 13); let ec = 0; for (const f of G.foods) if (f.sp === 'egg' && !f.dead) ec++; if (ec < 2) aqSpawnSpecial(G, 'egg'); }
  /* v103(#55892): 바다 특수 아이템 3종(자석 진주·방패 거품·별가사리) 주기 스폰 — 화면 안, 최대 2개, 없는 종 우선 순환 등장 */
  G.specT = (G.specT == null ? 6 : G.specT) - dt;
  if (G.specT <= 0) {
    G.specT = G.frenzy ? rnd(6, 9) : rnd(10, 15);
    const liveKinds = {}; let liveNew = 0;
    for (const f of G.foods) if (!f.dead && (f.sp === 'magnet' || f.sp === 'shield' || f.sp === 'star')) { liveKinds[f.sp] = (liveKinds[f.sp] || 0) + 1; liveNew++; }
    if (liveNew < 2) {
      const order = G.specOrder || (G.specOrder = aqNickShuffle(['shield', 'star']));
      let kind = null;
      for (let q = 0; q < order.length; q++) { const k = order[((G.specN || 0) + q) % order.length]; if (!liveKinds[k]) { kind = k; break; } }
      if (kind) {
        G.specN = (G.specN || 0) + 1;
        const sf = aqSpawnSpecial(G, kind);
        if (sf) {
          const sd = AQ_SPECIAL[kind];
          aqToast(G, sd.name + ' 등장!', sd.col, 1.25);
          G.trails = G.trails || [];
          G.trails.push({ x: sf.x, y: sf.y, r: Math.max(16, sf.r * 0.7), vr: 190, t: 0, dur: 0.55, c: sd.col, w: 3.5 });
          try { V96.sfx('select'); } catch (e) {}
        }
      }
    }
  }
  /* v168(44391): 보물 상자 스폰 타이머 — 하단 카운트다운이 0 이 되면 화면 위에서 수조 바닥으로 3D 보물상자가 떨어진다 */
  if (G.chestT == null) G.chestT = 30;
  G.chestT -= dt;
  if (G.chestT <= 0) { G.chestT = rnd(26, 36); aqDropChest(G, false); }
  aqUpdateFeedRain(G, dt);
  /* v89: 황금 보물 조개 — 주기적으로 바닥에 반짝 ✨ 출현 → 먹으면 대량 코인 + 속도 버스트! */
  { let liveShell = 0; for (const f of G.foods) if (f.sp === 'shell' && !f.dead) liveShell++;
    if (liveShell < 1) { G.shellT = (G.shellT == null ? rnd(AQ_SHELL_EVERY[0], AQ_SHELL_EVERY[1]) : G.shellT) - dt;
      if (G.shellT <= 0) { if (aqSpawnSpecial(G, 'shell')) { G.shellN = (G.shellN || 0) + 1; aqBanner(G, '황금 보물 조개 등장!', '바닥에서 반짝여요 — 먹으면 코인 +25 · 속도 버스트!', '#FFE066', 1.8); try { V96.sfx('jingle'); } catch (e) {} } G.shellT = rnd(AQ_SHELL_EVERY[0], AQ_SHELL_EVERY[1]); } } }
  const _early = G.t < 20; /* v106(#56959): 초반 20초 완화 — 초록 먹이 밀도 상향 · 포식 여유 반경 · 어그로 감지 반경만 살짝 축소(적 속도 유지) */
  const cap = G.frenzy ? 70 : (_early ? 54 : 40); /* v150(#66428): "물고기가 지금은 너무 적다" — v146 56/36/28 → 60/44/36 → v170(#44555) 초반 54·평시 40·폭주 70(초반 성장 가속) */
  G.spawnT -= dt;
  if (G.spawnT <= 0) {
    let liveFood = 0; for (const f of G.foods) if (!f.dead && !f.sp && !f.wild) liveFood++; /* v142: 봇 구역 야생 먹이는 플레이어 주변 cap 에서 제외 */
    if (liveFood < cap) {
      /* v44: 바다가 비면 화면 밖에서 무리째 유입 (한 번에 1~3마리) — v146: 보충 간격도 늘려 과밀 방지 · v170(#44555): 초반 보충 0.32 → 0.22초 */
      G.spawnT = G.frenzy ? 0.12 : (_early ? 0.22 : 0.40);
      const n = liveFood < cap * 0.5 ? 3 : liveFood < cap * 0.8 ? 2 : 1;
      for (let k = 0; k < n; k++) { const t = aqPickType(G); if (t !== 'gold') aqSpawnSchoolFromEdge(G, t); }
    } else G.spawnT = 0.5;
  }
  /* v142: 봇 구역 먹이 자연 리필 — 봇 foodR 안에 봇이 먹을 수 있는 먹이가 AQ_WILD_MIN 보다 적으면 시야 밖 봇 근처에 1~2마리 */
  G.wildT = (G.wildT == null ? AQ_WILD_TICK : G.wildT) - dt;
  if (G.wildT <= 0) {
    G.wildT = AQ_WILD_TICK;
    let wildN = 0;
    for (let i = 0; i < G.foods.length; i++) { const f = G.foods[i]; if (f.dead || f.sp || !f.wild) continue; if (f.age > AQ_WILD_LIFE) { f.dead = true; continue; } wildN++; } /* 오래 헤엄쳐 간 야생 먹이는 자연 소멸 */
    if (wildN < AQ_WILD_CAP) {
      for (let i = 0; i < G.rivals.length && wildN < AQ_WILD_CAP; i++) {
        const r = G.rivals[i]; if (!r || !r.alive || r.intruder) continue;
        const rel = aqRelVis(G, r, i);
        let near = 0; const nr2 = AQ_WILD_NEAR * AQ_WILD_NEAR;
        for (let k = 0; k < G.foods.length; k++) { const f = G.foods[k]; if (f.dead || f.sp) continue; if (!(rel.rCm > aqCmOf(aqFoodEff(f)))) continue; const fx = f.x - r.x, fy = f.y - r.y; if (fx * fx + fy * fy <= nr2) near++; }
        if (near >= AQ_WILD_MIN) continue;
        const add = near < 4 ? 3 : 1;
        for (let q = 0; q < add && wildN < AQ_WILD_CAP; q++) { if (aqSpawnWildFoodNear(G, r, rel.rCm)) wildN++; }
      }
    }
  }
  G.goldT -= dt;
  if (G.goldT <= 0) {
    const goldN = G.foods.filter(f => f.gold && !f.dead).length; const goldCap = G.frenzy ? 3 : 1;
    if (goldN < goldCap) {
      const gf = aqSpawnFood(G, 'gold');
      if (gf) {
        G.rareN = (G.rareN || 0) + 1;
        /* v46(#47234): 황금/무지개 변종 — 간헐적 스폰 · 화면 안에 등장 · 처치 시 대량 XP/코인 */
        if (Math.random() < 0.34) { gf.rainbow = true; gf.xp = 240; aqBanner(G, '무지개 변종 등장!', 'XP 3배 + 코인 대량 + 피버 6초!', '#A8F0FF', 1.9); try { V96.sfx('fever'); } catch (e) {} }
        else if (Math.random() < 0.34) { /* v120(#59620): 초반에도 반짝 — 희귀 사파이어 변종(푸른 금붕어 3D + 파란 오라) */ gf.sapphire = true; gf.sk = 'blue_goldfish'; gf.xp = 60; gf.def = Object.assign({}, gf.def, { col: '#8FE0FF' }); aqBanner(G, '사파이어 변종 등장!', '푸른 빛 금붕어 — XP 보너스!', '#8FE0FF', 1.6); try { V96.sfx('chime'); } catch (e) {} }
        else { gf.xp = 90; aqBanner(G, '황금 변종 등장!', '반짝이는 황금 물고기 — 대량 XP + 코인!', '#FFD45E', 1.7); }
      }
    }
    G.goldT = G.frenzy ? 3.0 : rnd(11, 16);
  }
  for (let i = G.foods.length - 1; i >= 0; i--) {
    const f = G.foods[i];
    if (f.dead) { G.foods.splice(i, 1); continue; }
    f.age += dt; f.phase += dt;
    /* v168(44393): 먹이 폭주 알갱이 — 위에서 아래로 낙하(수영 AI 없음), 입에 닿으면 ++XP 팝 */
    if (f.sp === 'rain') {
      f.x = clamp(f.x + Math.sin(G.t * 2.2 + f.phase) * 26 * dt + f.vx * dt, 16, AWW - 16);
      f.y += f.vy * dt;
      if (f.y > AWH - 20) { f.dead = true; continue; }
      { const _pr = aqEffOf(G.size, G._pvk); const _dr = Math.hypot(p.x - f.x, p.y - f.y) || 1; if (_dr < aqPlayerEatRadius(_pr) + aqHitRadius(aqFoodEff(f))) { aqPlayerEat(G, f); continue; } }
      continue;
    }
    /* v168(44391): 보물상자 낙하 — 위에서 수조 바닥(landY)까지 떨어져 착륙하면 그 자리에 머문다 */
    if (f.sp === 'chest' && f.fall) {
      f.y += f.vy * dt; f.x = clamp(f.x + f.vx * dt, f.r + 10, AWW - f.r - 10);
      if (f.y >= f.landY) { f.y = f.landY; f.fall = false; f.landed = true; f.vy = 0; f.vx = 0; if (aqFxOk(G, 'ring', AQ_FX_CD)) { G.trails = G.trails || []; G.trails.push({ x: f.x, y: f.y, r: Math.max(16, f.r * 0.8), vr: 240, t: 0, dur: 0.5, c: '#FFD45E', w: 4 }); } aqToast(G, '보물상자 착륙! 먹으면 코인 +40 · 황금알 +5', '#FFD45E', 1.4); }
      { const _pc = aqEffOf(G.size, G._pvk); const _dc = Math.hypot(p.x - f.x, p.y - f.y) || 1; if (_dc < aqPlayerEatRadius(_pc) + aqHitRadius(aqFoodEff(f))) { aqPlayerEat(G, f); continue; } }
      continue;
    }
    const dxp = p.x - f.x, dyp = p.y - f.y; const dp = Math.hypot(dxp, dyp) || 1;
    /* v71(#52766): 먹이도 같은 eff(px) — 표시 cm 이 내 cm 보다 작으면 먹이(초록과 동일 규칙) */
    const pEff = aqEffOf(G.size, G._pvk), pCm = aqCmOf(pEff);
    const fEff = aqFoodEff(f), fCm = aqCmOf(fEff);
    const canP = fCm < pCm;
    /* v135(#62715·#43838): 과도한 자석(자석 진주 480px · 피버 250px 자동 흡입) 전면 제거 — 평소엔 직접 추격·입질.
       오직 별가사리 파워업(starT>0) 또는 FRENZY 일 때만, 입 바로 앞(먹기 반경×1.6~2.0)의 먹이를 잠깐 가볍게 끌어당긴다 */
    if ((G.starT > 0 || G.frenzy) && canP && dp < aqSuckRadius(pEff, G.frenzy)) {
      const pull = (G.frenzy ? AQ_SUCK_SPD_FZ : AQ_SUCK_SPD) * dt; f.x += dxp / dp * Math.min(pull, dp); f.y += dyp / dp * Math.min(pull, dp);
      f.vx = dxp / dp * 120; f.vy = dyp / dp * 120;
      if (dp < aqPlayerEatRadius(pEff) + aqHitRadius(fEff) + 4) { aqPlayerEat(G, f); continue; }
    } else {
      f.dirT -= dt;
      if (f.dirT <= 0) { f.dirT = rnd(1.1, 2.4); const a = Math.random() * TAU; f.dx = Math.cos(a); f.dy = Math.sin(a); }
      let sp = f.def.spd;
      if (f.small && f.sch != null) {
        /* v44 군집: 무리 중심 주변 자기 자리(공전 오프셋)로 모이고, 위협을 느끼면 흩어져 도망 */
        const sc = G.schools[f.sch];
        const oa = f.sa + G.t * f.saSpd; const tx2 = sc.x + Math.cos(oa) * f.sr, ty2 = sc.y + Math.sin(oa) * f.sr * 0.72;
        const ax = tx2 - f.x, ay = ty2 - f.y; const an = Math.hypot(ax, ay) || 1;
        f.dx += (ax / an - f.dx) * Math.min(1, dt * 2.4); f.dy += (ay / an - f.dy) * Math.min(1, dt * 2.4);
        const dn = Math.hypot(f.dx, f.dy) || 1; f.dx /= dn; f.dy /= dn;
        sp = f.def.spd * (an > 120 ? 1.5 : an > 40 ? 1.1 : 0.82);
        if (canP && dp < 105) { f.dx = -dxp / dp; f.dy = -dyp / dp; sp = f.def.spd * 1.3; }   // 나보다 작으면 도망!
      } else if (!f.sp && canP && dp < 110 && f.def.spd > 0) { f.dx = -dxp / dp; f.dy = -dyp / dp; sp *= 1.28; }   // 나보다 작으면 도망! (수집 아이템은 가만히)
      const fk = Math.min(1, dt * (f.small ? 5.5 : 4));
      f.vx += (f.dx * sp - f.vx) * fk; f.vy += (f.dy * sp - f.vy) * fk;
      f.x = clamp(f.x + f.vx * dt, f.r + 10, AWW - f.r - 10); f.y = clamp(f.y + f.vy * dt, f.r + 10, AWH - f.r - 10);
    }
    /* 플레이어 한입 — v71(#52766): eff(px) 몸 반지름 합 1:1 + 관대한 아가리 반경, 먹는 건 표시 cm 이 더 작은 물고기만 */
    const eatR = aqPlayerEatRadius(pEff) + aqHitRadius(fEff); /* v106: 플레이어 포식 여유 반경 +12% */
    if (dp < eatR) {
      if (canP) { aqPlayerEat(G, f); continue; }
      else if (!f.sp && fCm > pCm && !G.over) {
        /* v146(#65465): "물고기 크면 잡아 먹혀야지" — 나보다 큰 물고기는 닿으면 나를 잡아먹는다.
           v145 까지는 큰 먹이 물고기가 '헉! 너무 커!' 하고 튕겨내기만 해 절대 나를 먹지 못했다(무적).
           예외는 FRENZY(내가 최강)·스폰 직후 보호(protectT)·방패 거품 1회뿐 — 부딪힘 쿨다운(bumpT)으로 무적이 되는 일은 없다 */
        if (G.frenzy || G.protectT > 0) {
          if (p.bumpT <= 0) {
            p.bumpT = 0.42; const kb = 260; p.vx = -dxp / dp * kb; p.vy = -dyp / dp * kb; G.shake = 0.18;
            /* v50(#48535): 같은 경고 팝이 연달아 도배되지 않게 0.9초 쿨다운 · 화면 밖 잘림 방지 클램프 */
            if (!(G.warnCd > 0)) { G.warnCd = 0.9; const scw = aqScreen(G, f.x, f.y); aqPop(G, { x: clamp(scw[0], 48, AQW - 48), y: Math.max(70, scw[1] - 12), text: '헉! 너무 커!', c: '#FFB4A8', dur: 0.8, size: 13 }); try { V96.sfx('err'); } catch (e) {} }
          }
        } else if ((G.shieldN || 0) > 0) {
          /* 방패 거품 — 큰 물고기 1마리를 튕겨내고 1회 완벽 방어 */
          G.shieldN = Math.max(0, (G.shieldN || 0) - 1);
          const nxp = dxp / dp, nyp = dyp / dp;
          p.bumpT = 0.6; G.shake = Math.max(G.shake || 0, 0.35); G.flash = Math.max(G.flash || 0, 0.55);
          p.vx = nxp * 420; p.vy = nyp * 420;
          f.x = clamp(f.x - nxp * Math.max(70, fEff * 1.2), f.r + 10, AWW - f.r - 10); f.y = clamp(f.y - nyp * Math.max(70, fEff * 1.2), f.r + 10, AWH - f.r - 10);
          f.dx = -nxp; f.dy = -nyp; f.vx = -nxp * 460; f.vy = -nyp * 460;
          const scs = aqScreen(G, p.x, p.y);
          aqPop(G, { x: clamp(scs[0], 60, AQW - 60), y: Math.max(90, scs[1] - 34), text: '방패 거품! 완벽 방어', c: '#8CE690', dur: 1.15, size: 15 });
          aqToast(G, '방패 거품으로 막았다! 큰 물고기 튕겨냄', '#8CE690', 1.5);
          if (aqFxOk(G, 'ring', AQ_FX_CD)) { G.trails = G.trails || []; G.trails.push({ x: p.x, y: p.y, r: Math.max(24, G.size * 0.8), vr: 300, t: 0, dur: 0.55, c: '#8CE690', w: 5 }); }
          G.protectT = Math.max(G.protectT || 0, 0.9);
          try { V96.sfx('fever'); V96.haptic && V96.haptic([16, 26, 16]); } catch (e) {}
        } else {
          /* 실제 포식 — 나보다 큰 물고기에게 닿으면 삼켜짐 → 게임오버(순위 정산) */
          const fnm = (f.def && f.def.name) || f.type || '물고기';
          p.bumpT = 0.9; G.shake = 0.55; G.flash = 1.0; G.endReason = 'eaten:' + fnm;
          const scp = aqScreen(G, p.x, p.y);
          aqPop(G, { x: clamp(scp[0], 60, AQW - 60), y: Math.max(70, scp[1] - 30), text: fnm + '에게 삼켜졌다!', c: '#FFB4A8', dur: 1.2, size: 16 });
          aqBoom(G, AQW / 2, AQH * 0.5, { intensity: 2.0, text: '', color: '#FF7A5A', sound: 'err', spread: 1.3 });
          aqLose(G); break;
        }
      }
    }
  }

  /* ---- AI 라이벌 12마리 + 주기적 강적 난입 (v44: 실시간 생태 경쟁 — 먹고 먹히고 성장한다) ---- */
  const rSpdMul = cfg.rivalSpd;
  G.nextIntroT = (G.nextIntroT == null ? 15 : G.nextIntroT) - dt;
  if (G.nextIntroT <= 0) {
    G.nextIntroT = Math.max(14, 24 - (G.introN || 0) * 0.5);
    let _aliveIntr = 0; for (let _k = 0; _k < G.rivals.length; _k++) { const _q = G.rivals[_k]; if (_q && _q.intruder && _q.alive) _aliveIntr++; }
    if (!G.over && _aliveIntr < 2) aqSpawnIntruder(G); /* v111: 동시 난입 강적 최대 2마리 */
  }
  let aqAnyDash = false;
  for (let qi = 0; qi < G.rivals.length; qi++) { const qr = G.rivals[qi]; if (qr && qr.alive && qr.dashPhase) { aqAnyDash = true; break; } }
  for (let i = 0; i < G.rivals.length; i++) {
    if (G.over) break; /* v146: 큰 물고기에게 이미 삼켜졌으면 라이벌 루프 중단 */
    const r = G.rivals[i];
    if (!r.alive) {
      r.respawnT -= dt;
      if (r.respawnT <= 0) {
        if (r.intruder) { G.rivals.splice(i, 1); i--; continue; }
        const fresh = aqSpawnRival(G, r.i, r.name); fresh.lv = Math.max(1, r.lv - 1); fresh.xp = 0; fresh.size = aqRivalTargetSize(G, fresh, i); fresh._szSet = true; fresh.trait = r.trait || fresh.trait; /* v75(#53490): 리스폰은 같은 영문 닉네임 유지 · v115: 리스폰 크기도 같은 대상 함수 · v134: 성향도 유지 */
        G.rivals[i] = fresh;
      }
      continue;
    }
    r.phase += dt;
    if (r.squash > 0) r.squash = Math.max(0, r.squash - dt * 4.2);
    r.think -= dt;
    /* v134: 인간미 타이머 — 멈칫·급부스트 회피·먹이 뺏김·말풍선 */
    if (r.hangT > 0) r.hangT = Math.max(0, r.hangT - dt);
    if (r.hangCd > 0) r.hangCd = Math.max(0, r.hangCd - dt);
    if (r.evadeT > 0) r.evadeT = Math.max(0, r.evadeT - dt);
    if (r.evadeCd > 0) r.evadeCd = Math.max(0, r.evadeCd - dt);
    if (r.stolenT > 0) r.stolenT = Math.max(0, r.stolenT - dt);
    if (r.chatCd > 0) r.chatCd = Math.max(0, r.chatCd - dt);
    if (r.chat) { r.chat.t += dt; if (r.chat.t >= r.chat.dur) r.chat = null; }
    /* v71(#52766): eff(px) 하나로 3D 표시 크기 · 표시 cm · 이름표 색 · 포식 판정 1:1 통일 */
    const rel = aqRelVis(G, r, i);
    const _pvk = rel.pvk; G._pvk = _pvk; const _rvk = rel.rvk; r._vk = _rvk; r._rel = rel.ratio; r._cm = rel.rCm; r._pcm = rel.pCm; r._eff = rel.rEff;
    const pVis = rel.pVis, rVis = rel.rVis;
    const playerBigger = rel.canEat;
    const rivalCanEatPlayer = rel.dangerous;
    /* v115: AI 인공 성장(타이머 XP · 고무줄 하한 보정) 전면 제거 — 실제로 먹이·작은 물고기를 잡아먹었을 때만 aqRivalGainXp 로 성장.
       몸집은 레벨 목표로 짧은 보간(시간상수 ≈0.3초)만 해 자연스럽게 커진다. 아무것도 못 먹으면 cm/레벨 변화 0.0 */
    { const _tgtS = aqRivalTargetSize(G, r, i); if (!r._szSet) { if (aqVisKReady(r.art, i + (G.stage | 0))) { r.size = _tgtS; r.startSize = _tgtS; r._szSet = true; } } else if (r.size < _tgtS) r.size = Math.min(_tgtS, r.size + (_tgtS - r.size) * Math.min(1, dt * 1.1)); } /* v116(#58501): 보간 dt×3.4(0.3초) → dt×1.1(≈0.9초) — 레벨업 직후 툭 커 보이지 않고 자연스럽게 성장 · v135: 3D 템플릿 로드 후 첫 계산에 출발 크기를 visK 로 정렬(로드 타이밍과 무관하게 모두 33cm 출발) */
    /* v111(#57334): 넓은 바다 — 봇이 5600px 넘게 멀어지면 화면 밖(2200~3600px)에서 새로 합류(주변 생태 유지) */
    { const _fx = p.x - r.x, _fy = p.y - r.y; if (!r.intruder && !G.over && Math.hypot(_fx, _fy) > 5600) {
        const _a = Math.random() * TAU, _d = rnd(2200, 3600);
        r.x = clamp(p.x + Math.cos(_a) * _d, r.size + 10, AWW - r.size - 10); r.y = clamp(p.y + Math.sin(_a) * _d, r.size + 10, AWH - r.size - 10);
        r.vx = 0; r.vy = 0; r.chase = 0; r.think = rnd(0.2, 0.6); r.dashPhase = null; r.dashVx = 0; r.dashVy = 0;
      } }
    const dxp = p.x - r.x, dyp = p.y - r.y; const dp = Math.hypot(dxp, dyp) || 1;
    /* v103(#55892): 큰 천적 돌진 예고(!) → 잠깐 뒤 짧은 돌진 → 안 맞고 따돌리면 회피 보너스 */
    if (r.dashCd > 0) r.dashCd = Math.max(0, r.dashCd - dt);
    if (r.stunT > 0) r.stunT = Math.max(0, r.stunT - dt);
    if (r.dashPhase) {
      r.dashT -= dt;
      if (!rivalCanEatPlayer || G.frenzy || G.over) { r.dashPhase = null; r.dashT = 0; r.dashVx = 0; r.dashVy = 0; r.dashCd = rnd(3.0, 5.0); r.dashHit = false; }
      else if (r.dashPhase === 'warn') {
        if (r.dashT <= 0) {
          r.dashPhase = 'dash'; r.dashT = AQ_DASH_TIME; r.dashHit = false;
          r.dashVx = r.dashX * AQ_DASH_SPEED; r.dashVy = r.dashY * AQ_DASH_SPEED;
          try { V96.sfx('err'); V96.haptic && V96.haptic([10, 18]); } catch (e) {}
        }
      } else if (r.dashPhase === 'dash') {
        if (r.dashT <= 0) {
          const _dashHit = !!r.dashHit;
          r.dashPhase = null; r.dashT = 0; r.dashVx = 0; r.dashVy = 0; r.dashCd = rnd(AQ_DASH_CD[0], AQ_DASH_CD[1]); r.dashHit = false;
          if (!_dashHit && !G.over) aqDodgeReward(G, r);
        }
      }
      aqAnyDash = true;
    } else if (rivalCanEatPlayer && !G.frenzy && !G.over && G.protectT <= 0 && !aqAnyDash && (r.dashCd || 0) <= 0 && dp < AQ_DASH_RANGE && dp > (aqHitRadius(rel.pEff) + aqHitRadius(rel.rEff)) + 28 && aqPerceives(r.hideId || null, !!G.hidden, G.hideId || null)) {
      /* 돌진 예고 — v162(#68803): 1.0초간 제자리에서 ! 경고 후 플레이어 방향으로 460px/s(0.44초) 짧게 돌진 */
      r.dashPhase = 'warn'; r.dashT = AQ_DASH_WARN; r.dashX = dxp / dp; r.dashY = dyp / dp; r.dashVx = 0; r.dashVy = 0; r.dashHit = false;
      r.tKind = 'dash'; r.chase = 0; r.think = Math.min(r.think || 0.2, 0.25);
      G.dashN = (G.dashN || 0) + 1; aqAnyDash = true;
      try { V96.sfx('select'); V96.haptic && V96.haptic([8, 16]); } catch (e) {}
    }
    let tx = null, ty = null;
    /* ① 더 큰 플레이어·다른 라이벌이 가까이 오면 회피/도주 (단, 내가 플레이어를 먹을 수 있는 크기면 추격)
       v134: 성향별 반응 반경 — 은신형·유유자적형은 천적을 더 멀리서 느끼고, 천적이 가까우면 급부스트로 도망친다 */
    const _T = aqTraitSpec(r);
    let fleeX = 0, fleeY = 0, fleeN = 0, minThreat = 1e9;
    if (playerBigger && dp < _T.fleeR && aqPerceives(r.hideId || null, !!G.hidden, G.hideId || null)) { fleeX += -dxp / dp; fleeY += -dyp / dp; fleeN++; if (dp < minThreat) minThreat = dp; }
    /* v89: FRENZY 중 나보다 큰 천적은 겁을 먹고 멀리 도망 + 이속 절반 (플레이어를 못 먹는다) */
    if (G.frenzy && rivalCanEatPlayer) { fleeX += -dxp / dp * 1.8; fleeY += -dyp / dp * 1.8; fleeN++; if (dp < minThreat) minThreat = dp; }
    for (let k2 = 0; k2 < G.rivals.length; k2++) {
      const o = G.rivals[k2]; if (o === r || !o.alive) continue; const oEff = aqEffOf(o.size, o._vk || aqVisKof(o.art, k2 + (G.stage | 0)));
      if (!(aqCmOf(oEff) > rel.rCm)) continue; /* v71: 표시 cm 이 더 큰 라이벌만 위협 → 도주 */
      /* v127(#58546): 은신 중이어도 그대로 보이고 위협·사냥·포식 대상 — 은신 제외 없음 */
      const ox = o.x - r.x, oy = o.y - r.y; const od = Math.hypot(ox, oy) || 1;
      if (od < _T.fleeR * 1.1) { fleeX += -ox / od * 1.1; fleeY += -oy / od * 1.1; fleeN++; if (od < minThreat) minThreat = od; }
    }
    if (fleeN > 0 && !(rivalCanEatPlayer && dp < 300 && !G.frenzy)) {
      let _fcx = r.x + fleeX / fleeN * (G.frenzy && rivalCanEatPlayer ? 460 : 280), _fcy = r.y + fleeY / fleeN * (G.frenzy && rivalCanEatPlayer ? 460 : 280);
      /* v115: 작은 물고기 AI 도 위협을 피할 때 가까운 은신처로 숨는다(들어가면 hidden — 큰 포식자 어그로 해제) */
      let _bestC = null, _bestCD = 820;
      for (let ci = 0; ci < AQ_COVERS.length; ci++) { const c = AQ_COVERS[ci]; if (rel.rCm > c.safeMaxCm) continue; const dcc = Math.hypot(c.x - r.x, c.y - r.y); if (dcc < _bestCD) { _bestCD = dcc; _bestC = c; } }
      if (_bestC) { _fcx = _bestC.x; _fcy = _bestC.y; }
      tx = _fcx; ty = _fcy; r.chase = 0; r.think = Math.min(r.think, 0.16); r.tKind = 'flee'; r._tgtFood = null;
      /* v134: 천적이 코앞 → 멈칫 취소 + 짧은 급부스트 회피(성향별 배율·쿨타임) */
      if (r.hangT > 0) r.hangT = 0;
      if (minThreat < 1e9 && minThreat < _T.fleeR * 0.9 && r.evadeT <= 0 && (r.evadeCd || 0) <= 0 && !(r.stunT > 0) && !r.dashPhase) {
        r.evadeT = rnd(0.7, 1.15) * (aqTraitOf(r) === 'drifter' ? 1.25 : 1); r.evadeCd = rnd(4.5, 8.0);
        aqHumanState(G).evades++;
        if (Math.random() < 0.5) aqRivalEmote(G, r, Math.random() < 0.5 ? '도망쳐!' : '으악');
      }
    }
    else if (r.think <= 0) {
      r.think = rnd(0.28, 0.5);
      /* v134: 가끔 0.3~0.8초 멈칫·망설임 — 사람처럼 잠깐 헤엄을 멈추고 둘러본다 */
      let _hes = false;
      if (!(r.stolenT > 0) && !(r.hangT > 0) && !(r.hangCd > 0) && !(r.evadeT > 0) && Math.random() < (_T.hangP || 0.05)) {
        r.hangT = rnd(0.3, 0.8); r.hangDur = r.hangT; r.hangN = (r.hangN || 0) + 1; r.hangCd = rnd(5, 11);
        r.chase = 0; r.tKind = 'hang'; r._tgtFood = null;
        r.tx = r.x + (r.hdX || r.dx || 1) * 30; r.ty = r.y + (r.hdY || r.dy || 0) * 30;
        r.think = r.hangT + 0.05;
        aqHumanState(G).hangs++; _hes = true;
      }
      if (!_hes) {
        const pick = aqRivalPick(G, r, rel, i, dp);
        if (pick) {
          r.tx = pick.target.x; r.ty = pick.target.y; r.chase = 0.8; r.tKind = pick.kind;
          r._tgtFood = pick.kind === 'food' ? pick.target : null;
        } else {
          r.chase = 0; r.tKind = null; r._tgtFood = null; r.dirT -= 0.5;
          if (r.dirT <= 0) { r.dirT = aqTraitOf(r) === 'drifter' ? rnd(1.8, 3.4) : rnd(1.2, 2.6); const a = Math.random() * TAU; r.dx = Math.cos(a); r.dy = Math.sin(a); }
          r.tx = r.x + r.dx * 200; r.ty = r.y + r.dy * 200;
          /* 드물게 혼잣말 — 전역 간격이 있어 남발하지 않는다 */
          if (Math.random() < 0.035) aqRivalEmote(G, r, null);
        }
      }
    }
    if (tx == null) {
      if (r.chase > 0) { r.chase -= dt; tx = r.tx; ty = r.ty; if (r.chase <= 0) r.think = 0; }
      else { tx = r.tx != null ? r.tx : r.x + r.dx * 200; ty = r.ty != null ? r.ty : r.y + r.dy * 200; }
    }
    let ddx = tx - r.x, ddy = ty - r.y; const dd = Math.hypot(ddx, ddy) || 1;
    /* v115: 큰 포식자 우회 — 막히는 은신처에 가까우면 바깥쪽 + 목표쪽 접선으로 꺾어 부드럽게 돌아간다 */
    {
      let ax = 0, ay = 0; const _ux = ddx / dd, _uy = ddy / dd;
      for (let ci = 0; ci < AQ_COVERS.length; ci++) {
        const c = AQ_COVERS[ci]; if (rel.rCm <= c.safeMaxCm) continue;
        const cdx = r.x - c.x, cdy = r.y - c.y; const cd = Math.hypot(cdx, cdy) || 1; const pad = c.r + 110 + rel.rEff * 0.6;
        if (cd < pad) {
          const w = (pad - cd) / pad; const nx0 = cdx / cd, ny0 = cdy / cd;
          let tx0 = -ny0, ty0 = nx0; if (tx0 * _ux + ty0 * _uy < 0) { tx0 = -tx0; ty0 = -ty0; }
          ax += nx0 * w * 1.4 + tx0 * w * 1.2; ay += ny0 * w * 1.4 + ty0 * w * 1.2;
        }
      }
      if (ax || ay) { const nx = _ux + ax, ny = _uy + ay; const nl = Math.hypot(nx, ny) || 1; ddx = nx / nl * dd; ddy = ny / nl * dd; }
    }
    /* v135(#62737): 봇도 몸집(레벨)이 커질수록 계속 느려진다 — 같은 aqSpeedScale(lv) 곡선을 써 큰 놈이 무적이 되지 않고 작은 놈이 도망칠 틈이 생긴다 */
    const _rAgeK = Math.max(0.34, 1 / (1 + Math.max(0, (r.lv || 1) - 1) * 0.024));
    let sp = r.spd * rSpdMul * _rAgeK * (r.chase > 0 ? 1.16 : 0.85) * (G.frenzy && rivalCanEatPlayer ? 0.5 : 1);
    /* v134: 성향별 속도 — 헌터형은 멀리서 잠행·가까울수록 돌진, 유유자적형은 느긋, 멈칫·급부스트 회피 반영 */
    sp *= (_T.spd || 1);
    if (aqTraitOf(r) === 'hunter' && r.chase > 0 && (r.tKind === 'rival' || r.tKind === 'player')) { if (dd > 260) sp *= (_T.stalk || 0.84); else if (dd < 160) sp *= (_T.lunge || 1.2); }
    if (r.hangT > 0) sp *= 0.16;
    if (r.evadeT > 0) sp *= (_T.evade || 1.5);
    if (r.stolenT > 0) sp *= 0.92;
    const rk = Math.min(1, dt * 3.6);
    if (r.stunT > 0) {
      /* v103(#55892): 방패 거품에 튕겨난 천적 — 관성으로 밀려나며 잠시 멍함 */
      const fk2 = Math.min(1, dt * 1.25); r.vx += (0 - r.vx) * fk2; r.vy += (0 - r.vy) * fk2;
    } else if (r.dashPhase === 'warn') {
      /* 돌진 예고 — 제자리에서 몸을 웅크림 */
      const bk = Math.min(1, dt * 12); r.vx += (0 - r.vx) * bk; r.vy += (0 - r.vy) * bk;
    } else if (r.dashPhase === 'dash') {
      r.vx = r.dashVx; r.vy = r.dashVy;
    } else {
      /* v134: 부드러운 조향 — 방향을 칼같이 꺾지 않고 초당 최대 회전각(rad/s) 안에서만 틀며, 속도는 관성으로 따라간다 */
      let wantSp = sp;
      if (dd > 1) {
        const wantA = Math.atan2(ddy, ddx);
        if (r.hdA == null) r.hdA = wantA;
        let da = wantA - r.hdA; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        const _sizeK = 1 + Math.min(0.65, Math.max(0, (rel.rEff || r.size) / 60) * 0.25 + ((r.lv || 1) - 1) * 0.02);
        const maxTurn = ((_T.turn || 2.8) / _sizeK) * (r.evadeT > 0 ? 1.25 : 1);
        const stepA = Math.max(-maxTurn * dt, Math.min(maxTurn * dt, da));
        r.hdA += stepA; while (r.hdA > Math.PI) r.hdA -= Math.PI * 2; while (r.hdA < -Math.PI) r.hdA += Math.PI * 2;
        /* 뒤돌아야 할 땐 속도가 잠시 줄어드는 자연스러운 U턴 */
        wantSp *= Math.max(0.42, 0.5 + 0.5 * Math.max(0, Math.cos(da)));
        r.hdX = Math.cos(r.hdA); r.hdY = Math.sin(r.hdA);
      } else {
        wantSp = 0;
        if (r.hdA == null) { r.hdA = Math.atan2(r.vy || 0, r.vx || 0); r.hdX = Math.cos(r.hdA); r.hdY = Math.sin(r.hdA); }
      }
      r.vx += ((r.hdX || 0) * wantSp - r.vx) * rk; r.vy += ((r.hdY || 0) * wantSp - r.vy) * rk;
    }
    r.x = clamp(r.x + r.vx * dt, r.size + 10, AWW - r.size - 10); r.y = clamp(r.y + r.vy * dt, r.size + 10, AWH - r.size - 10);
    /* v150(#66552): 라이벌도 같은 속도 상한·좌표 유한성 가드 — 충돌·돌진·방패 튕김 뒤 초고속 이탈/NaN 0 */
    { const _rvM = Math.max(700, (r.spd || 200) * 3.4); /* v162: 돌진 AQ_DASH_SPEED 460 < 상한 700 — 상한은 유지(다른 넉백·회피 가속용) */ if (!isFinite(r.vx)) r.vx = 0; if (!isFinite(r.vy)) r.vy = 0;
      if (r.vx > _rvM) r.vx = _rvM; else if (r.vx < -_rvM) r.vx = -_rvM; if (r.vy > _rvM) r.vy = _rvM; else if (r.vy < -_rvM) r.vy = -_rvM;
      if (!isFinite(r.x) || !isFinite(r.y)) { r.x = clamp((G.camX || AWW / 2) + rnd(-900, 900), r.size + 10, AWW - r.size - 10); r.y = clamp((G.camY || AWH / 2) + rnd(-700, 700), r.size + 10, AWH - r.size - 10); r.vx = 0; r.vy = 0; } }
    /* v115: 큰 포식자는 은신처 원을 관통하지 못하고 밀려난다(끼임 0) · 작은 물고기는 안에 있으면 hidden */
    aqPushOutOfCover(r, rel.rCm, r.size + 10, AWW - r.size - 10, r.size + 10, AWH - r.size - 10);
    { const _rc = aqCoverAt(r.x, r.y, rel.rCm); r.hidden = !!_rc; r.hideId = _rc ? _rc.id : null; r.hideKind = _rc ? _rc.kind : null; }
    /* 라이벌 먹이 먹기 (자기보다 작은 물고기) → 실제 XP·크기 성장 */
    for (let k = G.foods.length - 1; k >= 0; k--) {
      const f = G.foods[k]; if (f.dead || f.sp) continue;
      const d = Math.hypot(f.x - r.x, f.y - r.y); const fEffR = aqFoodEff(f);
      if (d < aqHitRadius(rel.rEff) + aqHitRadius(fEffR) && rel.rCm > aqCmOf(fEffR)) {
        f.dead = true; aqRivalGainXp(r, f.xp); r.squash = 1; r._tgtFood = null;
        aqRivalStealReact(G, f, r); /* v134: 다른 봇이 쫓던 먹이를 뺏어갔으면 그 봇이 앗! 하고 방향을 튼다 */
        if (Math.random() < 0.28) aqRivalEmote(G, r, Math.random() < 0.5 ? '냠냠' : '나이스');
        for (let q = 0; q < 2; q++) G.bubbles.push({ x: f.x + rnd(-6, 6), y: f.y + rnd(-6, 6), r: rnd(3, 7), t: 0, dur: 0.5, vx: rnd(-16, 16), vy: rnd(-30, -8) });
      }
    }
    /* 라이벌 ↔ 라이벌: 자기보다 작은 라이벌을 삼킨다 */
    for (let k2 = 0; k2 < G.rivals.length; k2++) {
      const o = G.rivals[k2]; if (o === r || !o.alive) continue; const oEff2 = aqEffOf(o.size, o._vk || aqVisKof(o.art, k2 + (G.stage | 0)));
      if (!(rel.rCm > aqCmOf(oEff2))) continue;
      /* v127(#58546): 은신 중이어도 잡아먹을 수 있다 */
      const ox = o.x - r.x, oy = o.y - r.y; const od = Math.hypot(ox, oy) || 1;
      if (od < aqHitRadius(rel.rEff) + aqHitRadius(oEff2)) {
        o.alive = false; o.respawnT = 4.2; aqRivalGainXp(r, 18 + o.lv * 7); r.squash = 1; r.lastEat = { name: o.name, t: +G.t.toFixed(1) };
        if (G.t - (r._lastRivalEatT || -9) > 0.5) { r._lastRivalEatT = G.t; const sc0 = aqScreen(G, o.x, o.y); aqPop(G, { x: sc0[0], y: Math.max(sc0[1] - 10, aqKillFeedY()), kill: true, text: r.name + ' → ' + o.name + ' 삼킴!', c: '#FFC27A', dur: 0.9, size: 12 }); if (G.bubbles.length < 120) for (let q = 0; q < 4; q++) G.bubbles.push({ x: o.x + rnd(-8, 8), y: o.y + rnd(-8, 8), r: rnd(4, 9), t: 0, dur: 0.6, vx: rnd(-24, 24), vy: rnd(-36, -8) }); }
      }
    }
    /* 플레이어 ↔ 라이벌 */
    const dpr = Math.hypot(p.x - r.x, p.y - r.y);
    const touch = aqHitRadius(rel.pEff) + aqHitRadius(rel.rEff); /* v71: eff(px) 1:1 실제 몸 반지름 합 */
    const touchEat = aqPlayerEatRadius(rel.pEff) + aqHitRadius(rel.rEff); /* v106: 내가 먹는 판정만 여유 +12% */
    /* v115: 은신 중에는 서로를 인식하지 못한다 — 숨은 플레이어는 큰 포식자 경고·포식 판정에서 보호(같은 은신처에 함께 숨은 경우만 예외) */
    const rSeesP = aqPerceives(r.hideId || null, !!G.hidden, G.hideId || null);
    const pSeesR = aqPerceives(G.hideId || null, !!r.hidden, r.hideId || null);
    /* v50(#48535): 큰 포식자가 가까이 오면 명확한 경고(2.2초 쿨다운) → 붙으면 실제로 잡아먹힌다 */
    if (!G.over && !G._eggPaused && G.protectT <= 0 && rivalCanEatPlayer && !G.frenzy && dpr < touch + 84 && !(G.dangerCd > 0) && rSeesP) { /* v106: 경고 반경 95→84 */
      G.dangerCd = 2.2;
      aqBanner(G, '위험! ' + r.name + aqJosa(r.name, '이', '가') + ' 다가와요!', '나보다 커요 — 부스트로 도망치거나 피하세요!', '#ff7a5a', 1.15);
      try { V96.sfx('err'); V96.haptic && V96.haptic([18, 30, 18]); } catch (e) {}
    }
    if ((rel.canEat && dpr < touchEat && pSeesR) || (rivalCanEatPlayer && dpr < touch && rSeesP)) {
      if (rel.canEat && dpr < touchEat && p.bumpT <= 0 && pSeesR) {
        /* 라이벌 냠냠! — v111(#57337): 보상·코인·FRENZY 게이지 축소(고레벨 라이벌 1마리 820 XP/64코인 폭주 차단) */
        p.bumpT = 0.45; r.alive = false; r.respawnT = r.intruder ? 1.4 : 3.6;
        const _rv = 20 + Math.min(20, r.lv || 1) * 5, _rcoin = 4 + Math.min(12, r.lv || 1);
        const gain = Math.round(_rv * (G.frenzy ? 2 : 1) * (r.intruder ? 1.5 : 1));
        G.xp += gain; G.score += gain; G.rivalEats++; G.coins = (G.coins || 0) + _rcoin; G.combo++; G.comboT = AQ_COMBO_T; G.bestCombo = Math.max(G.bestCombo, G.combo); aqChargeFrenzy(G, 4 + Math.min(4, r.lv || 1)); aqComboCheck(G, r.x, r.y);
        aqAddEatGrow(G, Math.round(Math.min(1.5, 0.80 + 0.03 * (r.lv || 1)) * 100) / 100); /* v160: 라이벌 흡수 = 큰 한입 성장 */
        p.squash = 1;
        /* v127: 라이벌 흡수 = 큰 성장 — 3D scale 팝 + 짧은 파티클 · v147: 히트스탑 + 기포/스파크 버스트 */
        aqGrowPop(G, 0.26, 'rival'); aqGrowBurst(G, 10, ['#FFE887', '#FFB15C', '#FFFFFF']);
        aqHitstop(G, AQ_HITSTOP_MAX); aqEatBurst(G, r.x, r.y, 2.2, ['#FFE887', '#FFB15C', '#FFFFFF']);
        try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('heavy', { src: 'aqua.rivalEat', shake: 3.4, hitstop: 24 }); } catch (e) {}
        const sc = aqScreen(G, r.x, r.y);
        aqPop(G, { x: clamp(sc[0], 60, AQW - 60), y: Math.max(80, sc[1] - 20), text: '냠냠! ' + r.name + ' 흡수! +' + gain + ' XP · +' + _rcoin + ' 코인', c: '#FFE887', dur: 1.1, size: 15 });
        aqBanner(G, r.name + ' 냠냠!', '라이벌 흡수 +' + gain + ' XP · 코인 +' + _rcoin, '#FFB15C', 1.3);
        aqBoom(G, clamp(sc[0], 60, AQW - 60), clamp(sc[1], 80, AQH - 80), { intensity: 1.3, color: '#FFB15C', sound: 'pop', spread: 1.0 });
        aqLevelCheck(G);
      } else if (rivalCanEatPlayer && !G.frenzy && !G.over && !G._eggPaused && !aqEggIsOpen() && rSeesP) {
        /* v146(#65465): 부딪힘 쿨다운(p.bumpT)을 포식 판정에서 제거 — bumpT 는 이제 보호(protectT) 중 튕겨내기 간격에만 쓴다.
           v145 까지는 큰 먹이 물고기와 부딪혀 bumpT>0 인 동안 천적이 닿아도 안 먹히는 무적 창이 있었다 */
        if (G.protectT > 0) {
          /* v50(#48535): 시작 직후 2.5초만 스폰 보호 — 큰 포식자에게도 잠깐 튕겨나갈 뿐, 이후엔 실제로 잡아먹힌다 */
          if (p.bumpT <= 0) {
            p.bumpT = 0.45; const kb = 320; p.vx = -(p.x - r.x) / (dpr || 1) * kb; p.vy = -(p.y - r.y) / (dpr || 1) * kb; G.shake = 0.22;
            if (r.dashPhase === 'dash') r.dashHit = true;
            if (!(G.warnCd > 0)) { G.warnCd = 0.9; const scw2 = aqScreen(G, p.x, p.y); aqPop(G, { x: clamp(scw2[0], 48, AQW - 48), y: Math.max(70, scw2[1] - 26), text: '헉! 너무 커!', c: '#FFB4A8', dur: 0.8, size: 13 }); try { V96.sfx('err'); } catch (e) {} }
          }
        } else if ((G.shieldN || 0) > 0) {
          /* v103(#55892): 방패 거품 — 1회 천적 피격/포식을 완벽 방어하고 천적을 튕겨낸다 */
          G.shieldN = Math.max(0, (G.shieldN || 0) - 1);
          r.dashPhase = null; r.dashT = 0; r.dashVx = 0; r.dashVy = 0; r.dashCd = rnd(3.5, 5.5); r.dashHit = false;
          p.bumpT = 0.6; G.shake = Math.max(G.shake || 0, 0.35); G.flash = Math.max(G.flash || 0, 0.55);
          const nxp = (p.x - r.x) / (dpr || 1), nyp = (p.y - r.y) / (dpr || 1);
          p.vx = nxp * 420; p.vy = nyp * 420;
          r.x = clamp(r.x - nxp * Math.max(70, rel.rEff * 1.2), r.size + 10, AWW - r.size - 10);
          r.y = clamp(r.y - nyp * Math.max(70, rel.rEff * 1.2), r.size + 10, AWH - r.size - 10);
          r.vx = -nxp * 460; r.vy = -nyp * 460; r.stunT = 1.1; r.think = Math.max(r.think || 0, 0.4);
          const scs = aqScreen(G, p.x, p.y);
          aqPop(G, { x: clamp(scs[0], 60, AQW - 60), y: Math.max(90, scs[1] - 34), text: '방패 거품! 완벽 방어', c: '#8CE690', dur: 1.15, size: 15 });
          aqToast(G, '방패 거품으로 막았다! 천적 튕겨냄', '#8CE690', 1.5);
          if (aqFxOk(G, 'ring', AQ_FX_CD)) { G.trails = G.trails || []; G.trails.push({ x: p.x, y: p.y, r: Math.max(24, G.size * 0.8), vr: 300, t: 0, dur: 0.55, c: '#8CE690', w: 5 }); }
          G.protectT = Math.max(G.protectT || 0, 0.9); /* 방어 직후 잠깐 보호 */
          try { V96.sfx('fever'); V96.haptic && V96.haptic([16, 26, 16]); } catch (e) {}
        } else {
          /* v50(#48535): 실제 포식 — 1.22배 이상 큰 라이벌/강적에게 닿으면 삼켜짐 → 게임오버(순위 정산) */
          p.bumpT = 0.9; G.shake = 0.55; G.flash = 1.0; G.endReason = 'eaten:' + r.name;
          const scp = aqScreen(G, p.x, p.y);
          aqPop(G, { x: clamp(scp[0], 60, AQW - 60), y: Math.max(70, scp[1] - 30), text: r.name + '에게 삼켜졌다!', c: '#FFB4A8', dur: 1.2, size: 16 });
          aqBoom(G, AQW / 2, AQH * 0.5, { intensity: 2.0, text: '', color: '#FF7A5A', sound: 'err', spread: 1.3 }); /* v55: 결과 카드와 겹치는 '삼켜졌다!' 글씨 제거 — 카드 한 줄이 설명 */
          aqLose(G); continue;
        }
      }
    }
  }

  /* ---- v107: 같은 아쿠아 방 친구 물고기 — 봇과 같은 cm 규칙! 초록(나보다 작음)=내가 먹기 · 빨강(큼)=위협 ---- */
  if (!G.over) {
    const frs2 = aqFriendsList();
    for (let fi = 0; fi < frs2.length && !G.over; fi++) {
      const fr = frs2[fi]; if (!fr || fr.dead) continue;
      const fCm = aqFriendCm(fr); const fEff = aqFriendEff(fr);
      const pEff2 = aqEffOf(G.size, G._pvk); const pCm2 = G.cm;
      /* v115: 친구도 같은 은신처 규칙 — 은신 중이면 다른 은신처의 포식자에게서 보호 */
      const _fc = aqCoverAt(fr.x, fr.y, fCm); const _frHidId = _fc ? _fc.id : null;
      const _frSeesP = aqPerceives(_frHidId, !!G.hidden, G.hideId || null);
      const _pSeesFr = aqPerceives(G.hideId || null, !!_frHidId, _frHidId);
      const fdx = fr.x - p.x, fdy = fr.y - p.y; const fd = Math.hypot(fdx, fdy) || 1;
      const ftouch = aqHitRadius(pEff2) + aqHitRadius(fEff);
      if (fCm > pCm2 && fd < ftouch + 84 && !(G.dangerCd > 0) && !G.frenzy && G.protectT <= 0 && _frSeesP) {
        G.dangerCd = 2.2;
        const fnm = fr.name || '친구';
        aqBanner(G, '위험! ' + fnm + aqJosa(fnm, '이', '가') + ' 다가와요!', '나보다 큰 친구예요 — 부스트로 도망치거나 피하세요!', '#ff7a5a', 1.15);
        try { V96.sfx('err'); V96.haptic && V96.haptic([18, 30, 18]); } catch (e) {}
      }
      /* 내가 더 크면 한입! (초록) */
      if (pCm2 > fCm && fd < aqPlayerEatRadius(pEff2) + aqHitRadius(fEff) && p.bumpT <= 0 && _pSeesFr) {
        p.bumpT = 0.45; G.protectT = Math.max(G.protectT || 0, 0.4);
        const fnm2 = fr.name || '친구'; const flv = fr.lv || 1; const _fcoin = 5 + Math.min(12, flv);
        const fg2 = Math.round((30 + Math.min(20, flv) * 8) * (G.frenzy ? 2 : 1));
        G.xp += fg2; G.score += fg2; G.rivalEats++; G.coins = (G.coins || 0) + _fcoin; G.combo++; G.comboT = AQ_COMBO_T; G.bestCombo = Math.max(G.bestCombo, G.combo); aqChargeFrenzy(G, 4 + Math.min(4, flv)); aqComboCheck(G, fr.x, fr.y);
        aqAddEatGrow(G, Math.round(Math.min(1.5, 0.80 + 0.03 * flv) * 100) / 100); /* v160: 친구 물고기 흡수 = 큰 한입 성장 */
        p.squash = 1;
        /* v127: 친구 물고기 흡수도 같은 성장 팝·파티클 · v147: 히트스탑 + 기포/스파크 버스트 */
        aqGrowPop(G, 0.26, 'friend'); aqGrowBurst(G, 10, ['#FFE887', '#FFB15C', '#FFFFFF']);
        aqHitstop(G, AQ_HITSTOP_MAX); aqEatBurst(G, fr.x, fr.y, 2.2, ['#FFE887', '#FFB15C', '#FFFFFF']);
        try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('heavy', { src: 'aqua.friendEat', shake: 3.4, hitstop: 24 }); } catch (e) {}
        const scf = aqScreen(G, fr.x, fr.y);
        aqPop(G, { x: clamp(scf[0], 60, AQW - 60), y: Math.max(80, scf[1] - 20), text: '냠냠! ' + fnm2 + ' 흡수! +' + fg2 + ' XP', c: '#FFE887', dur: 1.15, size: 15 });
        aqBanner(G, fnm2 + ' 냠냠!', '친구 물고기 흡수 +' + fg2 + ' XP · 코인 +' + _fcoin, '#FFB15C', 1.3);
        aqBoom(G, clamp(scf[0], 60, AQW - 60), clamp(scf[1], 80, AQH - 80), { intensity: 1.3, color: '#FFB15C', sound: 'pop', spread: 1.0 });
        try { V106.aquaRoom.reportEat(fr.id, fnm2, pCm2); } catch (e) {}
        aqLevelCheck(G);
      }
    }
  }

  /* ---- 콤보 타이머 · 기포/파티클/팝 ---- */
  /* v127: 성장 scale 팝 타이머 — 0.6초에 자연 소멸(잔여 0) */
  if (G.growPopAmp > 0) { G.growPopT = (G.growPopT || 0) + dt; if (G.growPopT >= AQ_GROW_POP_LIFE) { G.growPopAmp = 0; G.growPopT = 0; } }
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
  if (G._chatGap > 0) G._chatGap = Math.max(0, G._chatGap - dt); /* v134: 말풍선 전역 간격 타이머 */
  for (let i = G.bubbles.length - 1; i >= 0; i--) { const b = G.bubbles[i]; b.t += dt; if (b.t >= b.dur) { G.bubbles.splice(i, 1); continue; } b.x += (b.vx || 0) * dt; b.y += (b.vy != null ? b.vy : -26) * dt; }
  for (let i = G.parts.length - 1; i >= 0; i--) { const q = G.parts[i]; q.t += dt; if (q.t >= q.dur) { G.parts.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= (1 - 2.2 * dt); q.vy *= (1 - 2.2 * dt); }
  if (G.trails && G.trails.length) for (let i = G.trails.length - 1; i >= 0; i--) { const q = G.trails[i]; q.t += dt; if (q.t < 0) continue; q.r += q.vr * dt; if (q.t >= q.dur) G.trails.splice(i, 1); }
  if (G.trails && G.trails.length > 8) G.trails.splice(0, G.trails.length - 8);   /* v111: 링 파동 상한 8 */
  if (G.parts.length > 90) G.parts.splice(0, G.parts.length - 90);                 /* v111: 파티클 상한 90 */
  if (G.bubbles.length > 140) G.bubbles.splice(0, G.bubbles.length - 140);         /* v111: 기포 상한 140 */
  /* v147: 포식 버스트 전용 배열 — 기포(eatB)는 감속하며 떠오르고 스파크(eatS)는 짧게 튄다(기존 풀·상한과 분리) */
  if (G.eatB && G.eatB.length) for (let i = G.eatB.length - 1; i >= 0; i--) { const b = G.eatB[i]; b.t += dt; if (b.t >= b.dur) { G.eatB.splice(i, 1); continue; } b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= (1 - 1.6 * dt); b.vy *= (1 - 1.2 * dt); }
  if (G.eatS && G.eatS.length) for (let i = G.eatS.length - 1; i >= 0; i--) { const q = G.eatS[i]; q.t += dt; if (q.t >= q.dur) { G.eatS.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= (1 - 2.4 * dt); q.vy *= (1 - 2.4 * dt); }
  for (let i = G.pops.length - 1; i >= 0; i--) { const q = G.pops[i]; q.t += dt; if (q.t >= q.dur) G.pops.splice(i, 1); }
  if (G.pops.length > AQ_POP_MAX) G.pops.splice(0, G.pops.length - AQ_POP_MAX);    /* v111: 부동 숫자 동시 최대 4개 */
  if (G.toasts && G.toasts.length) for (let i = G.toasts.length - 1; i >= 0; i--) { const q = G.toasts[i]; q.t += dt; if (q.t >= q.dur) G.toasts.splice(i, 1); }
  if (G.banner) { G.banner.t += dt; if (G.banner.t >= G.banner.dur) G.banner = null; }
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 1.4);
  if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.4);
  for (let i = 0; i < G.ambient.length; i++) { const a = G.ambient[i]; a.y -= a.sp * dt; a.x += Math.sin(G.t * 1.3 + a.ph) * 12 * dt; if (a.y < -12) { a.y = AQH + 12; a.x = Math.random() * AQW; } }

  /* ---- 친구 방(PeerJS) 크기 동기화 ---- */
  V106.aquaRoom.tick(G, dt);
  /* v101(#55767): 이번 프레임의 포식·레벨업까지 끝난 뒤 표시 cm 최종 갱신 — 3D 오라 · 이름표 · HUD 가 같은 정수를 쓴다 */
  /* v111(#57348): _pvk/_pEff/cm 는 G.eff 기준(같은 프레임의 스킨 교체로도 cm 불변) */
  { const _pvEnd = aqPlayerVisK(G) || 1; if (_pvEnd !== (G._pvk || _pvEnd) && G.eff > 0) G.size = G.eff / _pvEnd; G._pvk = _pvEnd; G._pEff = G.eff > 0 ? G.eff : aqEffOf(G.size, _pvEnd); G.cm = aqCmOf(aqDispEff(G)); }
  /* ---- v10.8: 3D 바다 프레임 ---- */
  if (G.aqLayout) { G.aqLayout.w = AQW; G.aqLayout.h = AQH; } else G.aqLayout = { w: AQW, h: AQH };   /* v183: 매 프레임 객체 할당 0 */
  try { if (!G._no3d && G.a3d && G.a3d.ok && V106.aqua3D) V106.aqua3D.frame(dt); } catch (e) { G._a3dErr = String(e && e.stack || e); } /* v177: 프레임 드랍 보정 스텝은 3D 렌더를 건너뛰고 본 스텝이 한 번만 그린다 */
  /* v10.9(?v=40): 3D 첫 프레임이 실제로 그려진 뒤(또는 3D 실패 폴백)에만 커튼을 부드럽게 걷는다 */
  if (!G._curtainOff && G.a3d && ((G.a3d.ok && V106.aqua3D && V106.aqua3D.frames > 0) || G.a3d.failed)) {
    G._curtainOff = true; try { const c = document.getElementById('aquaCurtain'); if (c) c.classList.add('off'); } catch (e) {}
  }
  /* ---- v96 헤더 스코어박스 ---- */
  const rk = aqRanking(G);
  G.rank = rk.rank;
  /* v127(#58560): 내 순위·크기·참가 인원이 바뀌면 0.35초 주기를 기다리지 않고 미니 순위 박스를 즉시 동기화 */
  /* v162: 라이벌 한입 성장으로 라이벌 cm 이 수시로 바뀐다 — 순위표 각 항목 cm 까지 서명에 포함해
     미니 순위 박스가 항상 aqRankMiniHtml 과 1:1 동기화(갱신은 실제로 달라진 프레임에만 innerHTML 1회) */
  /* v183: 매 프레임 문자열 조합 대신 숫자 비교 — 값이 바뀐 프레임에만 innerHTML 1회 */
  { const _rl = rk.list; const _rs = G._rmSigArr || (G._rmSigArr = []);
    let _ch = (G._rmRank !== rk.rank) || (G._rmCm !== G.cm) || (_rs.length !== _rl.length);
    if (!_ch) { for (let _rk = 0; _rk < _rl.length; _rk++) if (_rs[_rk] !== _rl[_rk].cm) { _ch = true; break; } }
    if (_ch) { G._rmRank = rk.rank; G._rmCm = G.cm; _rs.length = _rl.length; for (let _rk = 0; _rk < _rl.length; _rk++) _rs[_rk] = _rl[_rk].cm; try { aqRankMiniUpdate(G); } catch (e) {} } }
  const uiStr = 'Lv.' + G.lv + '|' + Math.floor(G.t) + '|' + rk.rank + '|' + (G.coins || 0);
  { G._eggUiT = (G._eggUiT || 0) - dt; if (G._eggUiT <= 0) { G._eggUiT = 0.35; try { const ce = document.getElementById('aquaEggCount'); if (ce) { const t0 = '코인 ' + (G.coins || 0); if (ce.textContent !== t0) ce.textContent = t0; } const mc = document.getElementById('aegCoins'); if (mc && mc.textContent !== String(G.coins || 0)) mc.textContent = String(G.coins || 0); } catch (e) {} try { aqRankMiniUpdate(G); } catch (e) {} } } /* v116: 우상단 실시간 미니 순위 박스 0.35초 갱신 */
  if (uiStr !== G.lastUi) {
    G.lastUi = uiStr;
    try {
      const lvEl = document.getElementById('aqLv'), tgEl = document.getElementById('aqTag');
      if (lvEl) lvEl.textContent = 'Lv.' + G.lv;
      if (tgEl) tgEl.innerHTML = UI.icon('timer') + '<span>' + aqFmtElapsed(G.t) + ' · ' + rk.rank + '위</span>';
    } catch (e) {}
  }
  if (!G._noDraw) aqDraw(G);
}

/* v93(#55037/#55059): 라이벌 아트키 → 내 물고기 도감 아이콘 키 */
const AQ_ART_SP = { clown: 'clownfish', shrimp: 'tetra', blue_tang: 'blue_tang', puffer: 'puffer', jelly: 'jelly', turtle: 'turtle', angler: 'angler', shark: 'shark', orca: 'goblin_shark', gold: 'swordfish' };
function aqRanking(G){
  /* v71(#52766): 순위표 cm 도 같은 eff(표시 cm) — 3D 몸길이·이름표·상단 칩과 완전 동일 */
  const pEff = aqPlayerEff(G);
  const list = [{ name: G.meName || '나', isPlayer: true, size: G.size, eff: pEff, lv: G.lv, art: aqPlayerArtOf(G), cm: G.cm, sp: aqPlayerSp(G) || 'clownfish', var: aqPlayerVar(G), fish: aqPlayerSpName(G) }];
  for (let i = 0; i < G.rivals.length; i++) { const r = G.rivals[i]; if (r.alive) { const vk = r._vk || aqVisKof(r.art, i + (G.stage | 0)) || 1; const eff = aqEffOf(r.size, vk); list.push({ name: r.name, isPlayer: false, size: r.size, eff: eff, lv: r.lv, art: r.art, cm: aqCmOf(eff), sp: AQ_ART_SP[r.art] || 'clownfish', fish: (AQ_FOOD[r.art] || AQ_GOLD).name || r.art }); } }
  /* v10.7: 같은 방 친구 2~6명 (PeerJS 로 동기화된 크기) — 오프라인일 땐 비어 있다 */
  const frs = V106.aquaRoom ? V106.aquaRoom.list() : [];
  for (let i = 0; i < frs.length; i++) { const p = frs[i]; const fEff = aqFriendEff(p); list.push({ name: p.name || '친구', isPlayer: false, isFriend: true, size: p.size || 26, eff: fEff, lv: p.lv || 1, art: p.art || 'clown', cm: aqFriendCm(p), sp: AQ_ART_SP[p.art || 'clown'] || 'clownfish', fish: ((AQ_FOOD[p.art || 'clown'] || {}).name) || '친구 물고기' }); }
  list.sort((a, b) => (b.cm - a.cm) || (b.eff - a.eff));
  const rank = list.findIndex(e => e.isPlayer) + 1;
  return { list: list, top5: list.slice(0, 5), rank: rank, total: list.length };
}

/* v168(44393): 먹이 폭주! — FRENZY 와 동시에 화면 전체에 주황·빨강 먹이 알갱이 비를 쏟아 내린다.
   낙하 알갱이는 f.sp='rain' · f.rainCol · f.vy(아래로) — 3D 레이어가 A3.rainIM(InstancedMesh 1콜)로 그린다. */
function aqSpawnRainPellet(G, x, y){
  if (!G) return null;
  let live = 0; for (let i = 0; i < G.foods.length; i++) if (G.foods[i].sp === 'rain' && !G.foods[i].dead) live++;
  if (live >= AQ_RAIN_CAP) return null;
  const def = AQ_SPECIAL.rain;
  const f = { type: 'rain', art: 'rain', sp: 'rain', def: def, r: def.r, xp: AQ_RAIN_XP, gold: false, x: clamp(x, 20, AWW - 20), y: clamp(y, 20, AWH - 20), vx: rnd(-16, 16), vy: rnd(AQ_RAIN_FALL[0], AQ_RAIN_FALL[1]), dx: 0, dy: 1, dirT: 99, phase: Math.random() * TAU, age: 0, wigSpd: 0, eatT: 0, dead: false, rainbow: false, rain: true, rainCol: AQ_RAIN_COLORS[(Math.random() < 0.55) ? 0 : 1] };
  G.foods.push(f); if (G.feedRain) G.feedRain.spawned = (G.feedRain.spawned || 0) + 1;
  return f;
}
function aqStartFeedRain(G){
  if (!G || G.over) return null;
  G.feedRain = { active: true, t: 0, dur: AQ_FRENZY_DUR, spawnT: 0, spawned: 0, eaten: 0, cap: AQ_RAIN_CAP };
  const vw = G.viewW || (AQW / Math.max(0.05, G.scale || 1)), vh = G.viewH || (AQH / Math.max(0.05, G.scale || 1));
  const cx = (G.camX == null ? G.p.x : G.camX), cy = (G.camY == null ? G.p.y : G.camY);
  /* 발동 순간 1차 폭우 28개 — 화면 상단~중단에 즉시 쏟아진다 */
  for (let i = 0; i < 28; i++) aqSpawnRainPellet(G, cx + rnd(-0.46, 0.46) * vw, cy - vh * 0.5 + rnd(0.02, 0.55) * vh);
  return G.feedRain;
}
function aqUpdateFeedRain(G, dt){
  const fr = G.feedRain; if (!fr) return;
  fr.t += dt;
  if (fr.active && !(G.frenzy && G.frenzyT > 0)) fr.active = false;
  if (fr.active) {
    fr.spawnT -= dt;
    const vw = G.viewW || 700, vh = G.viewH || 1500; const cx = (G.camX == null ? G.p.x : G.camX), cy = (G.camY == null ? G.p.y : G.camY);
    let guard = 0;
    while (fr.spawnT <= 0 && guard++ < 8) {
      fr.spawnT += AQ_RAIN_RATE;
      aqSpawnRainPellet(G, cx + rnd(-0.5, 0.5) * vw, cy - vh * 0.5 - rnd(10, 60));
      aqSpawnRainPellet(G, cx + rnd(-0.5, 0.5) * vw, cy - vh * 0.5 - rnd(10, 60));
      if (Math.random() < 0.35) aqSpawnRainPellet(G, cx + rnd(-0.5, 0.5) * vw, cy - vh * 0.5 - rnd(10, 90));
    }
  }
}
/* v168: 황금알 누적 — 알 부화하기 원터치의 재화(코인과 별개). 물고기 12마리마다 · 진주알 · 보물상자 · 황금 조개에서 쌓인다 */
function aqAddGoldEgg(G, n){
  if (!G || !(n > 0)) return G ? (G.goldEggs || 0) : 0;
  G.goldEggs = (G.goldEggs || 0) + n; G.goldEggN = (G.goldEggN || 0) + n;
  return G.goldEggs;
}
/* v168: 알 부화하기 — 황금알이 있으면 즉시 1개 부화(기존 aqHatchEgg 재활용: 버프·희귀 스킨), 없으면 코인으로 기존 알까기 모달 원터치 */
function aqHatchFromBank(G){
  if (!G || G.over) return { ok: false, reason: 'over' };
  if (aqEggIsOpen()) return { ok: false, reason: 'open' };
  if ((G.goldEggs || 0) >= 1) {
    G.goldEggs -= 1;
    const sc = aqScreen(G, G.p.x, G.p.y);
    aqHatchEgg(G, sc[0], sc[1], 34);
    aqPop(G, { x: clamp(sc[0], 60, AQW - 60), y: Math.max(80, sc[1] - 40), text: '알 부화!', c: '#FFE066', dur: 1.0, size: 18, big: true, bounce: true });
    try { V96.haptic && V96.haptic([14, 24, 14]); } catch (e) {}
    return { ok: true, via: 'goldEgg', left: G.goldEggs, hatch: G.eggHatch ? { kind: G.eggHatch.kind, key: G.eggHatch.key, ko: G.eggHatch.ko } : null };
  }
  const cost = (AQ_EGG_TIERS[AQ_EGG.tier] || AQ_EGG_TIERS.normal).cost || 8;
  if ((G.coins || 0) >= cost) { aqEggOpen('hatch'); return { ok: true, via: 'modal', left: G.goldEggs || 0 }; }
  /* v171(#44587): 버튼을 눌렀는데 아무 반응이 없어 보이던 문제 — 캔버스 배너(1.5초)만이 아니라
     화면 맨 위 DOM 토스트(#toastLayer z 1100)로도 반드시 알려준다 */
  aqToast(G, '황금알이 모자라요 — 물고기를 먹거나 보물상자를 열어 모으세요!', '#FFE066', 1.8);
  try { if (D.UI && typeof D.UI.toast === 'function') D.UI.toast('황금알이 모자라요 — 물고기 12마리 먹기 · 보물상자로 모아요! (황금알 ' + (G.goldEggs || 0) + ' · 코인 ' + (G.coins || 0) + ')', 'warn'); } catch (e) {}
  return { ok: false, reason: 'noEgg', goldEggs: G.goldEggs || 0, coins: G.coins || 0 };
}
function aqDropChest(G, force){
  if (!G || G.over) return null;
  let cc = 0; for (const f of G.foods) if (f.sp === 'chest' && !f.dead) cc++;
  if (cc >= 1 && !force) return null;
  const cf = aqSpawnSpecial(G, 'chest'); if (!cf) return null;
  const _vw = G.viewW || 700, _vh = G.viewH || 1500; const cy = (G.camY == null ? G.p.y : G.camY);
  cf.x = clamp(G.p.x + rnd(-0.18, 0.18) * _vw, 90, AWW - 90);
  cf.y = Math.max(60, cy - _vh * 0.56);
  cf.landY = Math.max(cf.y + 120, Math.min(AQ_BOTTOM_LOG - 80, cy + _vh * 0.30));
  cf.fall = true; cf.landed = false; cf.vx = rnd(-12, 12); cf.vy = 470;
  G.chestDrop = cf; G.chestN = (G.chestN || 0) + 1;
  aqBanner(G, '보물상자 등장!', '수조 바닥으로 떨어져요 — 먹으면 코인 +40 · 황금알 +5!', '#ffd45e', 1.7);
  try { V96.sfx('jingle'); } catch (e) {}
  return cf;
}
/* v89: FRENZY(광란 모드) 발동 — 6초 · 황금 수조 빛 · 황금 먹이 떼 14마리 즉시 스폰 · 큰 천적 회피/둔화 · 성장/XP ×2 */
function aqStartFrenzy(G){
  if (!G || G.over) return;
  G.frenzyT = AQ_FRENZY_DUR; G.frenzy = true; G.wasFrenzy = true; G.fzGauge = 0; G.fzRemain = AQ_FRENZY_DUR; G.frenzyN = (G.frenzyN || 0) + 1;
  const p = G.p; const types = ['shrimp', 'clown', 'blue_tang'];
  /* v111(#57334): 황금 먹이 떼 링을 내 먹기 반경 바깥(×1.15)부터 — 고레벨에서 14마리가 한 프레임에 흡수되던 폭주 완화 */
  const _fzR = Math.max(86, aqPlayerEatRadius(G._pEff || aqPlayerEff(G)) * 1.15);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + rnd(-0.1, 0.1); const rr = _fzR + (i % 3) * 34;
    const f = aqSpawnFood(G, types[i % 3], clamp(p.x + Math.cos(a) * rr, 40, AWW - 40), clamp(p.y + Math.sin(a) * rr, 40, AWH - 40));
    if (f) { f.fzGold = true; f.xp = Math.max(4, Math.round(f.xp * 1.5)); f.vx = 0; f.vy = 0; f.small = false; f.sch = null; f.dirT = 0.5; f.gold = false; }
  }
  aqStartFeedRain(G); /* v168(44393): 먹이 폭주! — 주황·빨강 먹이 알갱이 비 */
  aqBanner(G, '먹이 폭주!!', '주황·빨강 먹이 알갱이 폭우! · 성장·XP ×2', '#FFE066', 2.0);
  G.flash = Math.max(G.flash || 0, 0.75); G.shake = Math.max(G.shake || 0, 0.28);
  try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('ult', { src: 'aqua.frenzy' }); } catch (e) {}
  try { V96.sfx('fever'); V96.haptic && V96.haptic([18, 30, 18]); } catch (e) {}
  aqBoom(G, AQW / 2, AQH * 0.34, { intensity: 1.8, text: '', color: '#FFD75E', sound: false, spread: 1.4 });
  G.trails = G.trails || [];
  G.trails.push({ x: p.x, y: p.y, r: Math.max(22, G.size * 0.6), vr: 320, t: 0, dur: 0.52, c: '#FFE066', w: 5 });
  for (let k = 0; k < 10; k++) { const a = Math.random() * TAU; G.bubbles.push({ x: p.x + Math.cos(a) * 14, y: p.y + Math.sin(a) * 14, r: rnd(4, 9), t: 0, dur: rnd(0.45, 0.8), vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 }); }
}
function aqChargeFrenzy(G, amt){
  if (!G || G.over || G.frenzyT > 0) return;
  if ((G.fzCd || 0) > 0) return; /* v111(#57337): FRENZY 종료 직후 12초 잠금 — 무한 연속 FRENZY 차단 */
  const a = Math.max(0, amt || 0); if (!a) return;
  G.fzGauge = clamp((G.fzGauge || 0) + a, 0, 100);
  if (G.fzGauge >= 100) aqStartFrenzy(G);
}
/* v111(#57337): 토스트 스택(최대 3개) 폐지 — 중앙 배너 1개 원칙: 토스트도 같은 배너 슬롯을 즉시 교체한다(G.toasts 는 항상 빈 배열) */
function aqToast(G, text, col, dur){
  if (!G || !text) return;
  if (G.toasts && G.toasts.length) G.toasts.length = 0;
  aqBanner(G, String(text), '', col || '#7FF3FF', dur || 1.4);
}
/* v103(#55892): 10콤보마다 콤보 체인 보상 — 3초 이동 속도 +35% · 코인 보너스 */
function aqComboCheck(G, wx, wy){
  if (!G || G.over) return false;
  const c = G.combo || 0;
  if (c <= 0 || c % 25 !== 0) return false;     /* v111(#57337): 콤보 보상 10 → 25콤보마다(코인 폭주 차단) */
  const tier = Math.floor(c / 25);
  const coins = 5 + Math.min(12, tier);
  G.coins = (G.coins || 0) + coins;
  G.comboBoostT = AQ_COMBO_T;
  G.comboRewards = (G.comboRewards || 0) + 1;
  const sx = wx != null ? wx : G.p.x, sy = wy != null ? wy : G.p.y;
  if (aqFxOk(G, 'ring', AQ_FX_CD)) { G.trails = G.trails || []; G.trails.push({ x: sx, y: sy, r: Math.max(18, G.size * 0.6), vr: 320, t: 0, dur: 0.5, c: '#FFE066', w: 4.5 }); }
  aqToast(G, c + ' 콤보 보상! ' + AQ_COMBO_T.toFixed(0) + '초 속도 UP · 코인 +' + coins, '#FFE066', 1.5);
  try { V96.sfx('jingle'); V96.haptic && V96.haptic([12, 20, 12]); } catch (e) {}
  return true;
}
/* v103(#55892): 큰 천적의 돌진을 막아냈을 때 회피 보너스 — XP·코인 팝 + 링 */
function aqDodgeReward(G, r){
  if (!G || G.over || !r) return;
  const xp = 12 + Math.min(10, (r.lv || 1)) * 2 + (r.intruder ? 4 : 0);
  const coins = 2 + (r.intruder ? 1 : 0);
  G.xp += xp; G.score += xp; G.coins = (G.coins || 0) + coins;
  G.dodgeN = (G.dodgeN || 0) + 1; G.dodgeXp = (G.dodgeXp || 0) + xp;
  const scd = aqScreen(G, G.p.x, G.p.y);
  aqPop(G, { x: clamp(scd[0], 60, AQW - 60), y: Math.max(90, scd[1] - 34), text: '회피! +' + xp + ' XP · +' + coins + ' 코인', c: '#7FF3FF', dur: 1.15, size: 14 });
  aqToast(G, '회피 성공! +' + xp + ' XP · +' + coins + ' 코인', '#7FF3FF', 1.5);
  if (aqFxOk(G, 'ring', AQ_FX_CD)) { G.trails = G.trails || []; G.trails.push({ x: G.p.x, y: G.p.y, r: Math.max(20, G.size * 0.7), vr: 260, t: 0, dur: 0.5, c: '#7FF3FF', w: 4 }); }
  try { V96.sfx('jingle'); V96.haptic && V96.haptic([10, 18, 10]); } catch (e) {}
  aqLevelCheck(G);
}
function aqPlayerEat(G, f){
  if (f.dead) return;
  f.dead = true;
  try { aqRivalStealReact(G, f, null); } catch (e) {} /* v134: 봇이 노리던 먹이를 내가 채갔으면 그 봇이 방향을 튼다 */
  const p = G.p;
  const eggXpMul = (G.eggBuf && G.eggBuf.xp > 0) ? 2 : 1;
  /* v103(#55892): 별가사리 — 6초간 획득 XP 2배 */
  const starXpMul = G.starT > 0 ? AQ_STAR_XP : 1;
  /* v111(#57337): 몸집 성장 배수였던 FRENZY(×1.06)·알 성장 버프(×1.25)·별가사리(×2)를 모두 '성장 속도 = XP 배율'로 이동 —
     같은 배율이 XP→레벨→몸집으로만 흐르므로 크기가 줄어드는 출렁임이 없다. 폭주 방지 위해 총 XP 배율 6× 상한 */
  const eggGrowRate = (G.eggBuf && G.eggBuf.growth > 0) ? 1.25 : 1;
  const xpMul = Math.min(6, (G.frenzy ? 2 : 1) * (G.feverT > 0 ? 2 : 1) * (G.stats ? G.stats.xpMul : 1) * (f.rainbow ? 3 : 1) * eggXpMul * starXpMul * eggGrowRate);
  const gain = Math.max(1, Math.round(f.xp * xpMul));
  G.xp += gain; G.score += gain;
  /* v160(#44180): 한입 즉시 성장 — 물고기를 먹는 그 순간 cm 가 소수점으로 오르고(+0.3~+0.8cm) 3D 몸집도 함께 커진다 */
  { const _growCm = aqAddEatGrow(G, aqEatGrowCm(f));
    if (_growCm >= 0.05) {
      const _scm = aqScreen(G, p.x, p.y);
      /* v160: +cm 팝은 이름표(물고기 위)와 겹치지 않게 물고기 꽁무니 아래에 띄운다 */
      aqPop(G, { x: clamp(_scm[0], 50, AQW - 50), y: clamp(_scm[1] + (G._pEff || 0) * (G.scale || 1) * 0.92 + 18, 90, AQH - 70), text: '+' + _growCm.toFixed(1) + 'cm', c: '#FFE887', dur: 0.85, size: 14, merge: 'cm', value: _growCm, pre: '+', post: 'cm', fmt: function(s){ return '+' + s.toFixed(1) + 'cm'; } });
    } }
  G.eats++; if (f.gold) G.goldEats++;
  /* v168(44391): 황금알 실시간 누적 — 연속 포식 12마리마다 +1 */
  if (G.eats % AQ_GOLD_EGG_PER_EATS === 0) aqAddGoldEgg(G, 1);
  G.combo++; G.comboT = AQ_COMBO_T; G.bestCombo = Math.max(G.bestCombo, G.combo);
  /* v127: 포식 성장 손맛 — 먹은 순간 3D 메시가 탄성 있게 팝(작은 먹이 작게, 특수·큰 먹이 크게)
     v147: 물고기 포식은 히트스탑(25~40ms) + 기포/스파크 버스트 + 더 또렷한 성장 펄스로 먹는 재미 강화 */
  if (!f.sp) {
    const _pEf = G._pEff || aqPlayerEff(G), _fEf = aqFoodEff(f);
    const _fr = _pEf > 0 ? clamp(_fEf / _pEf, 0, 1.5) : 0.3;
    aqHitstop(G, AQ_HITSTOP_MIN + (AQ_HITSTOP_MAX - AQ_HITSTOP_MIN) * clamp((_fr - 0.15) / 0.55, 0, 1));
    aqEatBurst(G, f.x, f.y, 0.7 + _fr * 1.6, (f.rainbow || f.gold) ? ['#FFE066', '#FFFFFF', '#FFF3B0'] : null);
    aqGrowPop(G, 0.10 + Math.min(0.12, (f.r || 10) / 420), 'fish');
    /* v182: 포식 크기별 진동·타격감 — 작은 먹이 tap / 보통 hit / 큰 먹이 heavy */
    try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse(_fr >= 0.6 ? 'heavy' : (_fr >= 0.28 ? 'hit' : 'tap'), { src: 'aqua.eat', shake: _fr >= 0.6 ? 2.8 : (_fr >= 0.28 ? 1.6 : 0), shakeMs: 70 }); } catch (e) {}
  }
  else if (f.sp !== 'pellet') aqGrowPop(G, 0.16, f.sp);
  aqComboCheck(G, f.x, f.y); /* v103·v111: 25콤보 체인 보상 */
  p.squash = 1; p.squashDir = 1;
  const sc = aqScreen(G, f.x, f.y);
  /* v168(44393): 폭주 먹이 알갱이 — '+31' 이 통통 튀는 연속 성장 팝업(++합산)으로 쾌감 타격 */
  if (f.sp === 'rain') {
    if (G.feedRain) G.feedRain.eaten = (G.feedRain.eaten || 0) + 1;
    aqPop(G, { x: clamp(sc[0], 50, AQW - 50), y: Math.max(70, sc[1] - 20), text: '++' + gain, c: '#FFD23A', dur: 0.8, size: 21, merge: 'rain', value: gain, pre: '++', fmt: function(s){ return '++' + s; }, big: true, bounce: true });
    if (aqFxOk(G, 'ring', AQ_FX_CD)) { G.trails = G.trails || []; G.trails.push({ x: f.x, y: f.y, r: Math.max(12, f.r * 0.6), vr: 210, t: 0, dur: 0.4, c: '#FFB300', w: 3 }); }
    try { V96.sfx('pop', Math.min(12, G.combo)); } catch (e) {}
    aqLevelCheck(G); return;
  }
  const _col = f.rainbow ? '#A8F0FF' : f.gold ? '#FFE066' : f.sp === 'chest' ? '#FFD45E' : f.sp === 'egg' ? '#FFD0EE' : f.sp === 'pellet' ? '#FFF1C2' : f.sp === 'magnet' ? '#7FF3FF' : f.sp === 'shield' ? '#8CE690' : f.sp === 'star' ? '#FFD45E' : (G.frenzy ? '#FFE066' : '#F4FFFF');
  /* v111(#57337): 부동 숫자 — 일반 먹이는 0.35초 내 연속 획득을 1개 숫자로 합산 롤링, 동시 최대 4개 */
  const _psize = f.rainbow ? 24 : f.gold ? 22 : f.sp === 'chest' ? 20 : f.sp === 'egg' ? 20 : f.sp === 'magnet' || f.sp === 'shield' || f.sp === 'star' ? 20 : f.sp === 'pellet' ? 12 : 16;
  if (f.sp || f.gold || f.rainbow) aqPop(G, { x: clamp(sc[0], 50, AQW - 50), y: Math.max(60, sc[1] - 16), text: '+' + gain, c: _col, dur: 0.9, size: _psize });
  else aqPop(G, { x: clamp(sc[0], 50, AQW - 50), y: Math.max(60, sc[1] - 16), text: '+' + gain, c: _col, dur: 0.8, size: _psize, merge: 'xp', value: gain, pre: '+', fmt: function(s){ return s >= 10000 ? '+' + (s / 1000).toFixed(1) + 'k' : '+' + s; } });
  let _pn = f.sp === 'chest' ? 12 : f.sp === 'egg' ? 8 : f.sp === 'magnet' || f.sp === 'shield' || f.sp === 'star' ? 10 : f.rainbow ? 18 : f.gold ? 12 : f.sp === 'pellet' ? 2 : 5;
  if (G.parts.length > 70) _pn = 0;
  for (let i = 0; i < _pn; i++) { const a = Math.random() * TAU; const sp = rnd(30, 110); G.parts.push({ x: f.x, y: f.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, r: rnd(2.5, 6), c: f.rainbow ? ['#FF7AB8', '#FFE066', '#7FF3FF', '#B48CFF'][i % 4] : f.gold ? '#FFE066' : (f.def.col || '#B8FFF0'), t: 0, dur: rnd(0.35, 0.7) }); }
  /* v80(§16)·v111(#57337): 큰 물고기 먹방 · 특수 먹이 → 방사형 워터 링 파동 — 링 버스트 ≥0.35초 쿨다운(1겹) */
  if ((f.sp !== 'pellet' || f.r >= 44) && aqFxOk(G, 'ring', AQ_FX_CD)) {
    G.trails = G.trails || [];
    const _rc = f.rainbow ? '#A8F0FF' : f.gold ? '#FFE066' : f.sp === 'chest' ? '#FFD45E' : f.sp === 'egg' ? '#FFD0EE' : f.sp === 'magnet' ? '#7FF3FF' : f.sp === 'shield' ? '#8CE690' : f.sp === 'star' ? '#FFD45E' : '#DFFAFF';
    G.trails.push({ x: f.x, y: f.y, r: Math.max(14, f.r * 0.7), vr: 220, t: 0, dur: 0.5, c: _rc, w: f.sp === 'pellet' ? 3 : 4.5 });
  }
  try { V96.sfx('pop', Math.min(12, G.combo)); if (G.combo >= 4) V96.haptic && V96.haptic(6); } catch (e) {}
  /* v89: FRENZY 게이지 충전 — 연속 포식 콤보가 길수록 더 많이 찬다 */
  /* v111(#57337): FRENZY 게이지 대폭 축소 — 일반 먹이 1.2(+콤보 최대 +1.2) · 특수 4~9 · 셸 0 (무한 연속 FRENZY 차단) */
  aqChargeFrenzy(G, f.sp === 'pellet' ? 0.5 : f.sp === 'rain' ? 0.2 : f.sp === 'shell' ? 0 : f.sp === 'magnet' || f.sp === 'shield' || f.sp === 'star' ? 4 : f.gold ? 8 : f.sp === 'egg' ? 5 : f.sp === 'chest' ? 9 : (f.fzGold ? 3 : 1.2 + Math.min(1.2, (G.combo || 0) * 0.04)));

  if (f.sp === 'shell') {
    /* v89: 황금 보물 조개 — 대량 코인 + 속도 버스트 + 짧은 피버 */
    G.coins = (G.coins || 0) + 25; G.shellEaten = (G.shellEaten || 0) + 1; aqAddGoldEgg(G, 2); aqBoostGift(G, 2.2); G.feverT = Math.max(G.feverT, 2.5); G.flash = Math.max(G.flash || 0, 0.95); /* v95(#55264): 에너지 풀 충전 + 2.2초 무료 부스트 */
    G.trails = G.trails || []; for (let k = 0; k < 3; k++) G.trails.push({ x: f.x, y: f.y, r: 20, vr: 260 - k * 50, t: k * 0.06, dur: 0.55, c: k ? '#FFFFFF' : '#FFE066', w: 5 });
    aqBanner(G, '황금 보물 조개!', '+' + gain + ' XP · 코인 +25 · 속도 버스트!', '#FFE066', 2.0);
    try { V96.sfx('fever'); V96.haptic && V96.haptic([16, 26, 16]); } catch (e) {}
    aqBoom(G, clamp(sc[0], 60, AQW - 60), clamp(sc[1], 80, AQH - 80), { intensity: 1.9, color: '#FFE066', sound: false, spread: 1.4 });
    aqLevelCheck(G); return;
  }
  if (f.sp === 'magnet') {
    /* v135(#62715): '자석 진주' 폐지 — 먹으면 별가사리와 같은 짧은 '입앞 흡입'만 (480px 화면 전체 흡입 0) */
    G.starT = Math.max(G.starT || 0, AQ_STAR_T);
    aqToast(G, '별가사리 진주! 6초 흡입·XP 2배', '#7FF3FF', 1.5);
    G.trails = G.trails || []; for (let q = 0; q < 3; q++) G.trails.push({ x: f.x, y: f.y, r: Math.max(16, f.r), vr: 300 - q * 55, t: q * 0.05, dur: 0.55, c: q === 1 ? '#FFFFFF' : '#7FF3FF', w: 4.5 });
    try { V96.sfx('fever'); V96.haptic && V96.haptic([10, 18, 10]); } catch (e) {}
    aqLevelCheck(G); return;
  }
  if (f.sp === 'shield') {
    /* v103(#55892): 방패 거품 — 천적 피격/포식 1회 완벽 방어 */
    G.shieldN = 1;
    aqToast(G, '방패 거품! 천적 1회 완벽 방어', '#8CE690', 1.5);
    G.trails = G.trails || []; for (let q = 0; q < 2; q++) G.trails.push({ x: f.x, y: f.y, r: Math.max(16, f.r), vr: 280 - q * 55, t: q * 0.05, dur: 0.55, c: '#8CE690', w: 4.5 });
    try { V96.sfx('fever'); V96.haptic && V96.haptic([10, 18, 10]); } catch (e) {}
    aqLevelCheck(G); return;
  }
  if (f.sp === 'star') {
    /* v103(#55892) · v135(#62715): 별가사리 — 6초 XP·성장 2배 + 입 바로 앞(먹기 반경×1.6)의 먹이를 잠깐 가볍게 끌어당김 */
    G.starT = AQ_STAR_T;
    aqToast(G, '별가사리! 6초 XP 2배 · 입앞 흡입', '#FFD45E', 1.5);
    G.trails = G.trails || []; for (let q = 0; q < 3; q++) G.trails.push({ x: f.x, y: f.y, r: Math.max(16, f.r), vr: 300 - q * 55, t: q * 0.05, dur: 0.55, c: q === 1 ? '#FFFFFF' : '#FFD45E', w: 4.5 });
    try { V96.sfx('fever'); V96.haptic && V96.haptic([10, 18, 10]); } catch (e) {}
    aqLevelCheck(G); return;
  }
  if (f.sp === 'pellet') { aqLevelCheck(G); return; }
  if (f.sp === 'egg') {
    /* v44 진주알(Egg): 대량 XP + 코인 + 짧은 피버 → v46(#47234): 알 부화 미니 팝업 — 속도/성장/XP 버프 또는 희귀 스킨 해금 */
    G.coins = (G.coins || 0) + 3; G.feverT = Math.max(G.feverT, 3.2); G.flash = 0.6; aqAddGoldEgg(G, 2);
    aqHatchEgg(G, sc[0], sc[1], gain);
    try { V96.sfx('fever'); } catch (e) {}
    aqBoom(G, sc[0], sc[1], { intensity: 1.3, text: '', color: '#FFD0EE', sound: false, spread: 0.9 });
    aqLevelCheck(G); return;
  }
  if (f.sp === 'chest') {
    /* v44 보물상자: 대량 XP + 코인 + 성장 스탯 1개 영구 강화 */
    G.coins = (G.coins || 0) + 40; G.feverT = Math.max(G.feverT, 4.0); G.flash = 0.9; aqAddGoldEgg(G, 5); aqBoostGift(G, 2.6);
    const st = aqGrantStat(G);
    aqBanner(G, '보물상자!', '+' + gain + ' XP · 코인 +40 · 황금알 +5 · ' + st.name + ' Lv.' + G.statLv[st.key], '#FFD45E', 1.9);
    try { V96.sfx('fever'); V96.haptic && V96.haptic([16, 24, 16]); } catch (e) {}
    aqBoom(G, AQW / 2, AQH * 0.42, { intensity: 1.8, color: '#FFD45E', sound: false, spread: 1.3 });
    aqLevelCheck(G); return;
  }
  if (f.rainbow) {
    /* v44 무지개 변종: XP 3배(xpMul 에 반영) + 코인 + 긴 피버 + 화려한 파티클 → v46: 코인·XP 대량 보너스 */
    G.feverT = 6.0; G.flash = 1.0; G.coins = (G.coins || 0) + 15;
    aqBanner(G, '무지개 변종!', 'XP 3배 +' + gain + ' · 코인 +15 · 피버 6초!', '#A8F0FF', 2.1);
    try { V96.sfx('fever'); V96.haptic && V96.haptic([18, 30, 18]); } catch (e) {}
    aqBoom(G, AQW / 2, AQH * 0.42, { intensity: 2.1, color: '#A8F0FF', sound: false, spread: 1.5 });
  } else if (f.gold) {
    G.feverT = 5.0; G.flash = 0.9; G.coins = (G.coins || 0) + 6;
    aqBanner(G, '황금 금붕어!', 'XP +' + gain + ' · 코인 +6 · 피버 먹방 5초!', '#FFE066', 2.0);
    try { V96.sfx('fever'); V96.haptic && V96.haptic([18, 30, 18]); } catch (e) {}
    aqBoom(G, AQW / 2, AQH * 0.42, { intensity: 1.9, color: '#FFD75E', sound: false, spread: 1.4 });
  } else if (G.combo > 0 && G.combo % 100 === 0) {
    /* v111(#57337): 콤보 배너 5 → 100콤보마다 — 1195 콤보처럼 초당 여러 번 갈아치우던 중앙 배너 폭주 제거 */
    aqBanner(G, G.combo + ' COMBO!', '연쇄 먹방 상승음!', '#7FF3FF', 1.2);
    aqBoom(G, clamp(sc[0], 60, AQW - 60), clamp(sc[1], 80, AQH - 80), { intensity: 1.1, color: '#7FF3FF', sound: false, spread: 0.9 });
  } else if (f.r >= 44) {
    aqBoom(G, clamp(sc[0], 70, AQW - 70), clamp(sc[1], 90, AQH - 90), { intensity: Math.min(2, f.r / 40), color: f.def.col || '#FFE066', sound: false, spread: 0.9 });
  }
  aqLevelCheck(G);
}
/* v46(#47234): 알 부화 — 진주알을 먹으면 미니 팝업 연출. 속도/성장/XP 버프(12초) 또는 희귀 스킨(황금/무지개) 해금 */
function aqHatchEgg(G, lx, ly, gain){
  const eb = G.eggBuf || (G.eggBuf = { speed: 0, growth: 0, xp: 0 });
  const skins = G.aquaSkins || (G.aquaSkins = []);
  /* v114(#57745): 잠긴 컬렉션 키(fishId_variant) — 변종 등급 가중 추첨(일반 알 기준)으로 하나 부화 */
  const _ownN = skins.map(aqCollNorm).filter(Boolean);
  const lockedSkins = aqCollAll().filter(k => _ownN.indexOf(k) < 0);
  let out;
  if (lockedSkins.length && Math.random() < 0.34) {
    const wantV = aqEggRollVariant('normal');
    let pool = lockedSkins.filter(k => aqCollVar(k) === wantV); if (!pool.length) pool = lockedSkins;
    const sk = pool[(Math.random() * pool.length) | 0];
    const p = aqCollParse(sk); const def = AQ_FISH_SPECIES[p.fishId]; const vd = AQ_VARIANTS[p.variant] || AQ_VARIANTS.common;
    /* v146(#65465): 이번 판 물고기는 고정 — 새로 부화한 물고기는 보유 목록에만 저장하고(다음 판 선택 가능) 지금 모델·종·능력치는 바꾸지 않는다 */
    if (skins.indexOf(sk) < 0) skins.push(sk);
    try { const a = D.game.arcade; a.aquaSkins = skins.slice(); if (D.save) D.save(); } catch (e) {}
    const _lbl = aqCollLabel(sk);
    out = { kind: 'skin', key: sk, fishId: p.fishId, variant: p.variant, ko: _lbl + ' 부화!', desc: _lbl + ' (' + vd.ko + ') — 진주알에서 나왔어요! 다음 판부터 고를 수 있어요', col: vd.ring || '#7FF3FF', skin: sk, skinKey: sk, speedPct: vd.speedPct, xpPct: vd.xpPct };
  } else {
    const keys = ['speed', 'growth', 'xp'];
    const k = keys[(Math.random() * keys.length) | 0];
    const def = AQ_HATCH_BUFFS[k];
    eb[k] = Math.max(eb[k] || 0, 12);
    out = { kind: 'buff', key: k, ko: def.ko, desc: def.desc, col: def.col };
  }
  G.hatchN = (G.hatchN || 0) + 1;
  G.eggHatch = Object.assign({ t: 0, dur: 3.0, gain: gain || 0, n: G.hatchN }, out);
  G.flash = Math.max(G.flash || 0, 0.75);
  /* v111(#57337): 중앙 알 부화 카드(물고기 중앙 시야 가림) 제거 → 상단 단일 배너 1개로 안내 */
  aqBanner(G, '알 부화! ' + (out.ko || ''), out.desc || '', out.col || '#FFE066', 2.2);
  try { V96.sfx('fever'); V96.haptic && V96.haptic([14, 26, 14, 26]); } catch (e) {}
}
/* v44: 인게임 성장 스탯 3종 — 성장(크기) · 속도 · XP 배율 */
function aqGrantStat(G, key){
  const keys = ['growth', 'speed', 'xpMul'];
  const pk = key && G.statLv[key] != null ? key : keys[(Math.random() * keys.length) | 0];
  G.statLv[pk] = Math.min(20, (G.statLv[pk] || 0) + 1);
  aqApplyEggStats(G); /* v73(#53175): 기본 강화 스탯 × 알 등급 누적 능력치(% 보너스) */
  return { key: pk, name: pk === 'growth' ? '성장' : pk === 'speed' ? '속도' : 'XP 배율' };
}
function aqStatCost(lv){ return 8 + (lv || 0) * 6; }
function aqHitChip(G, lx, ly){
  if (D.V59 && D.V59.slim) return false;
  const rects = G.chipRects; if (!rects || !rects.length) return false;
  for (let i = 0; i < rects.length; i++) { const r = rects[i]; if (lx >= r.x && lx <= r.x + r.w && ly >= r.y && ly <= r.y + r.h) { aqBuyStat(G, r.key); return true; } }
  return false;
}
function aqBuyStat(G, key){
  if (!G || G.over) return false;
  const lv = G.statLv[key] || 0; const cost = aqStatCost(lv);
  const sc = aqScreen(G, G.p.x, G.p.y);
  if (G.coins < cost) { try { V96.sfx('err'); } catch (e) {} aqPop(G, { x: sc[0], y: sc[1] - 30, text: '코인 부족! (' + cost + ')', c: '#FFB4A8', dur: 0.7, size: 12 }); return false; }
  G.coins -= cost; const st = aqGrantStat(G, key);
  aqPop(G, { x: sc[0], y: sc[1] - 30, text: st.name + ' Lv.' + G.statLv[key] + ' 강화!', c: '#FFE066', dur: 0.9, size: 14 });
  try { V96.sfx('select'); V96.haptic && V96.haptic(10); } catch (e) {}
  return true;
}
/* v44: 무한 생존 — 레벨 상한 30, 목표 레벨 도달은 종료가 아니라 성장 마일스톤 */
function aqLevelCheck(G){
  if (G.over) return;
  let up = 0;
  while (G.xp >= aqNeed(G.lv) && G.lv < 999) { G.xp -= aqNeed(G.lv); G.lv++; G.levelUps++; up++; } /* v135(#62656): Lv.30 상한 해제 — 끝없이 성장 */
  /* v71(#52766): prevLv 를 새 판마다 1 로 리셋 — 실제로 레벨이 오를 때만 배너·연출 (시작 직후 Lv.6 오표시 차단) */
  if (up <= 0 || G.lv <= (G.prevLv || 1)) return;
  G.prevLv = G.lv;
  {
    const _grName = aqPlayerSpName(G);
    aqBanner(G, 'LEVEL UP! Lv.' + G.lv, _grName + aqJosa(_grName, '으로', '로') + ' 성장!', '#FFE066', 1.5);
    /* v127: 레벨업 성장 손맛 — 가장 큰 3D scale 팝 + 골드/청록 파티클 12 + 링 파동 */
    aqGrowPop(G, AQ_GROW_POP_MAX, 'level');
    aqGrowBurst(G, 12, ['#FFE887', '#B8FFF6', '#FFFFFF']);
    if (aqFxOk(G, 'growRing', 0.25)) { G.trails = G.trails || []; G.trails.push({ x: G.p.x, y: G.p.y, r: Math.max(20, G.size * 0.55), vr: 260, t: 0, dur: 0.45, c: '#FFE887', w: 4 }); }
    try { if (window.CPL && window.CPL.Feel) window.CPL.Feel.pulse('levelUp', { src: 'aqua.levelUp' }); } catch (e) {}
    try { V96.sfx('jingle'); V96.haptic && V96.haptic([12, 20, 12]); } catch (e) {}
    /* v47: 알 부화 팝업이 떠 있으면 Lv.N 배지가 팝업 아래 테두리에 겹치지 않게 그 아래로 비켜 표시 */
    const _lvY = G.eggHatch ? Math.min(AQH - 110, AQH * 0.42 + 56 + 124) : AQH * 0.54;
    /* v114(#57815·43683): Lv.23 등 레벨업 버스트가 중앙을 과하게 덮지 않게 — 크기 0.6~0.7×(intensity 0.5 = FX 하한), 반투명 청록 rgba, 퍼짐 0.75로 축소 */
    aqBoom(G, AQW / 2, _lvY, { intensity: 0.5, color: 'rgba(127,243,255,0.55)', sound: false, spread: 0.75 });
    if (!G.goalReached && G.lv >= G.cfg.goalLv) { G.goalReached = true; aqBanner(G, '목표 Lv.' + G.cfg.goalLv + ' 달성!', '끝이 없다 — 더 크게! 강적을 조심!', '#FFE066', 2.0); try { V96.sfx('fever'); } catch (e) {} }
  }
}
function aqSaveBest(G){
  try {
    const b = (D.game.arcade.aquaBest = D.game.arcade.aquaBest || { t: 0, lv: 1, score: 0 });
    let changed = false;
    if (G.t > (b.t || 0)) { b.t = +G.t.toFixed(1); changed = true; }
    if (G.lv > (b.lv || 1)) { b.lv = G.lv; changed = true; }
    if (G.score > (b.score || 0)) { b.score = G.score; changed = true; }
    if (changed && D.save) D.save();
    return b;
  } catch (e) { return { t: 0, lv: 1, score: 0 }; }
}
/* v55(#50210·43309): 무한 모드 정산 종료 — 목표 달성 후 나가기 = 클리어! · 중도 정산 = 기록 정산 · 삼켜짐 = 아쉬워요! */
function aqEndRun(G, won, why){
  if (!G || G.over) return;
  try { if (_AQ_RANK_MINI) _AQ_RANK_MINI.style.display = 'none'; } catch (e) {} /* v116: 결과 모달 위에 미니 순위 박스 안 남김 */
  try { aqEggClose(); } catch (e) {}
  const reason = String(why || G.endReason || 'exit');
  G.endReason = G.endReason || reason;
  const eaten = reason.indexOf('eaten') === 0;
  const goalMet = !!G.goalReached;
  const outcome = eaten ? 'eaten' : (goalMet ? 'clear' : 'settle');
  const sec = Math.max(0, G.t); const rk = aqRanking(G); const rank = rk.rank || 1;
  const win = outcome === 'clear';
  const stars = win ? clamp(1 + (rank <= 3 ? 1 : 0) + (G.lv >= Math.min(30, G.cfg.goalLv + 2) ? 1 : 0), 1, 3)
    : (eaten ? (goalMet ? clamp(1 + (rank <= 3 ? 1 : 0), 1, 3) : (G.lv >= Math.max(3, G.cfg.goalLv - 2) ? 1 : 0)) : 0);
  const coins = (win ? 30 : outcome === 'settle' ? 16 : 8) + G.stage * 6 + Math.round(G.score / 22) + Math.floor(sec / 10) * 2;
  const xp = (win ? 16 : outcome === 'settle' ? 10 : 8) + G.stage * 3 + Math.floor(G.lv * 1.5);
  const best = aqSaveBest(G);
  /* v107: 아쿠아 전용 방에서 퇴장 — 상대 화면에서 내 물고기가 즉시 사라진다 */
  try { if (V106.aquaRoom && V106.aquaRoom.endRun) V106.aquaRoom.endRun(); } catch (e) {}
  AQ._lastEnd = { outcome: outcome, reason: reason, lv: G.lv, cm: G.cm, rank: rank, total: rk.total, survival: +sec.toFixed(1), goalMet: goalMet, goalLv: G.cfg.goalLv, eatenBy: eaten ? reason.replace(/^eaten:/, '') : '', stage: G.stage };
  G.outcome = outcome;
  /* v82: 레벨업 버스트(Lv.N) 잔상이 결과 모달 위에 겹치지 않게 — 아쿠아 태그 FX를 곧바로 정리 + 모달 표시 중엔 레이어를 모달 아래로 */
  try { if (D.FX && D.FX.clearTag) D.FX.clearTag('aqua'); } catch (e) {}
  /* v81(#54235): 결과 판정을 res.outcome 으로 1:1 고정 — 중도 정산(exit·목표 미달)=settle(기록 정산) · 목표 달성 후 나가기=clear · 삼켜짐=eaten */
  return V96.end('aqua', G, { win: win, outcome: outcome, stage: G.stage, stars: stars, coins: coins, xp: xp, score: G.score, maxCombo: G.bestCombo, survival: +sec.toFixed(1), lv: G.lv, best: best });
}
function aqWin(G){ return aqEndRun(G, true, 'goal'); }
function aqLose(G){ if (!G || G.over) return; return aqEndRun(G, false, G.endReason || 'eaten'); }
/* ================================================================ v135(#62656·#62727): 입장·사망 후 '물고기 선택' → 출발
   arcadeStart(오프너 결과 '다시 도전' 포함)가 aqua 에 opts.fishPick=true 를 넘겨 주면
   해금한 내 물고기 목록에서 원하는 물고기를 골라 바로 시작한다. (단독 호출 startV96_aqua(stage) 는 기존처럼 바로 시작 — 테스트 호환) */
const AQ_PICK = { open: false, stage: 1, opts: null, sel: null, el: null };
function aqPickOwned(){
  /* v150(#66451·#66469): "내 물고기 3/204" 인데 선택창엔 1마리 — 보유 소스가 사방에 흩어져 aquaSkins 만 읽던 문제.
     알까기(부화 기록)·도감·해금 등 모든 보유 저장 키 + 현재 판(G.aquaSkins) + 장착(aquaSkin)을 합집합 + 중복 제거(단일 정규화 기준). */
  try {
    const out = [];
    let cts = null; try { cts = aqCounts(); } catch (eC) { cts = null; } /* v151: 합성으로 수량 0 이 된 키는 보유에서 제외 */
    const add = (v) => { const k = aqCollNorm(v); if (!k) return; if (cts && cts[k] === 0) return; if (out.indexOf(k) < 0) out.push(k); };
    const addMany = (src) => {
      if (!src) return;
      if (Array.isArray(src)) { for (let i = 0; i < src.length; i++) add(src[i]); }
      else if (typeof src === 'string') add(src);
      else if (typeof src === 'object') { for (const k2 in src) { if (Object.prototype.hasOwnProperty.call(src, k2)) { if (src[k2] === false || src[k2] == null) continue; add(k2); } } }
    };
    const a = (D.game && D.game.arcade) ? D.game.arcade : {};
    if (cts) { for (const k2 in cts) { if (Object.prototype.hasOwnProperty.call(cts, k2) && +cts[k2] > 0) add(k2); } }
    addMany(a.aquaSkins); addMany(a.aquaHatched); addMany(a.aquaCollection); addMany(a.aquaUnlocked); addMany(a.aquaEggs); addMany(a.aquaOwned); addMany(a.aquaFish); add(a.aquaSkin);
    try { if (AQ.G && AQ.G.aquaSkins) addMany(AQ.G.aquaSkins); } catch (eG) {}
    if (out.indexOf('clownfish_common') < 0 && !(cts && cts['clownfish_common'] === 0)) out.unshift('clownfish_common');
    return out;
  } catch (e) { return ['clownfish_common']; }
}
function aqOwnedUnified(){ return aqPickOwned(); }
function aqPickEquipped(){ try { const k = aqCollNorm(D.game && D.game.arcade && D.game.arcade.aquaSkin); return k || 'clownfish_common'; } catch (e) { return 'clownfish_common'; } }
function aqFishPickHtml(sel){
  const own = aqPickOwned(); const eq = aqCollNorm(sel) || aqPickEquipped();
  let cards = '';
  for (let i = 0; i < own.length; i++) {
    const k = own[i]; const p = aqCollParse(k); if (!p) continue;
    const vd = AQ_VARIANTS[p.variant] || AQ_VARIANTS.common; const sp = AQ_FISH_SPECIES[p.fishId]; if (!sp) continue;
    const on = (k === eq); const gr = (AQ_SPECIES_GRADE[sp.grade] || {}).ko || '';
    cards += '<button type="button" class="aqpk-card' + (on ? ' on' : '') + '" data-aqpk="' + _aegEsc(k) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      '<span class="aqpk-th">' + aqSpThumbHtml(p.fishId, { variant: p.variant, ring: true }) + '</span>' +
      '<span class="aqpk-tx"><b>' + _aegEsc(vd.prefix + sp.ko) + '</b>' +
      '<small style="color:' + vd.col + '">' + _aegEsc(vd.ko) + (gr ? ' · ' + _aegEsc(gr) : '') + '</small>' +
      '<em>' + _aegEsc(aqBonusStatLine(aqCollBonusTotals(k))) + '</em></span></button>';
  }
  const goKo = aqCollLabel(eq);
  return '<div class="aqpk-card-w" role="dialog" aria-label="출전 물고기 선택">' +
    '<div class="aqpk-head"><b>어떤 물고기로 출발할까요?</b><span>내 물고기 ' + own.length + '/' + AQ_COLLECTION_TOTAL + '</span></div>' +
    '<p class="aqpk-tip">해금한 물고기를 탭해서 고르고 출발! — 고른 물고기의 3D 모델과 능력치로 시작해요.</p>' +
    '<div class="aqpk-grid" id="aqpkGrid">' + cards + '</div>' +
    '<button type="button" class="aqpk-go" id="aqpkGo">' + _aegEsc(goKo) + ' → 출발!</button></div>';
}
function aqFishPickClose(){ try { const ov = document.getElementById('aquaFishPick'); if (ov && ov.parentNode && ov.parentNode.removeChild) ov.parentNode.removeChild(ov); } catch (e) {} AQ_PICK.open = false; AQ_PICK.el = null; }
function aqFishPickChoose(key){
  const nk = aqCollNorm(key); if (!nk || !aqCollParse(nk)) return null;
  AQ_PICK.sel = nk;
  try { const a = D.game.arcade; a.aquaSkin = nk; if (!Array.isArray(a.aquaSkins)) a.aquaSkins = [nk]; else if (a.aquaSkins.indexOf(nk) < 0) a.aquaSkins.push(nk); if (D.save) D.save(); } catch (e) {}
  try { if (AQ_PICK.el) AQ_PICK.el.innerHTML = aqFishPickHtml(nk); } catch (e) {}
  return nk;
}
function aqFishPickStart(){
  if (!AQ_PICK.open) return false;
  const key = aqCollNorm(AQ_PICK.sel) || 'clownfish_common';
  try { const a = D.game.arcade; a.aquaSkin = key; if (D.save) D.save(); } catch (e) {}
  const stage = AQ_PICK.stage || 1, opts = Object.assign({}, AQ_PICK.opts || {}, { _fishPicked: true });
  aqFishPickClose();
  aqStart(stage, opts);
  return true;
}
function aqFishPickShow(stage, opts){
  stage = Math.max(1, Math.round(stage || 1));
  /* v141(#63419): 선택 화면이 떠 있는 동안은 시간이 00:00 에 멈춰 있어야 한다 —
     이전 판 루프(사망 후에도 W.arcade.active==='aqua' 라 계속 돌던 RAF)를 확실히 끊고, 3D 레이어도 멈춘다.
     결과 모달(z 98)이 떠 있으면 선택창(z 97)이 가리니 먼저 닫는다. */
  try { if (AQ.G) { const _og = AQ.G; _og.active = false; if (_og._raf) { try { cancelAnimationFrame(_og._raf); } catch (e0) {} } _og._raf = null; } } catch (e1) {}
  try { if (W.arcade) W.arcade.paused = false; } catch (e2) {}
  try { if (V106.aqua3D && V106.aqua3D.stop) V106.aqua3D.stop(); } catch (e3) {}
  try { if (D.UI && D.UI.arcade && D.UI.arcade.hideResult) D.UI.arcade.hideResult(); } catch (e4) {}
  AQ_PICK.open = true; AQ_PICK.stage = stage; AQ_PICK.opts = Object.assign({}, opts || {}); AQ_PICK.sel = aqPickEquipped();
  try { aqInjectCss(); } catch (e) {}
  let ov = null;
  try {
    ov = document.getElementById('aquaFishPick');
    if (!ov) { ov = document.createElement('div'); ov.id = 'aquaFishPick'; if (document.body && document.body.appendChild) document.body.appendChild(ov); }
    ov.className = 'open'; ov.innerHTML = aqFishPickHtml(AQ_PICK.sel);
    if (ov.addEventListener && !ov._v135pk) { ov._v135pk = true; ov.addEventListener('click', (ev) => {
      try {
        if (ev.target && ev.target.closest) {
          if (ev.target.closest('#aqpkGo')) { aqFishPickStart(); return; }
          const c = ev.target.closest('[data-aqpk]'); if (c) aqFishPickChoose(c.getAttribute('data-aqpk'));
        }
      } catch (e) {}
    }); }
    AQ_PICK.el = ov;
  } catch (e) {}
  try { V96.sfx && V96.sfx('select'); } catch (e) {}
  return true;
}
/* v141(#63419): 모든 입장·재시작은 예외 없이 물고기 선택(#aquaFishPick) → 출발 — aqStart 의 관문이 항상 먼저 선택창을 띄운다(opts.fishPick 유무 무관) */
W.startV96_aqua = function(stage, opts){ aqStart(stage, opts || {}); };
W.stopV96_aqua = function(){
  const G = AQ.G; if (G) { G.active = false; if (G._raf) { try { cancelAnimationFrame(G._raf); } catch (e) {} G._raf = null; } }
  try { if (V106.aqua3D) V106.aqua3D.stop(); } catch (e) {}
  try { if (AQ_KEY) window.removeEventListener('keydown', AQ_KEY); } catch (e) {}
  try { if (AQ_KEYUP) window.removeEventListener('keyup', AQ_KEYUP); } catch (e) {}
  AQ_KEY = null; AQ_KEYUP = null;
  try { aqBoostReleaseAll(); } catch (e) {}
  try { const md = document.getElementById('aquaRoomModal'); if (md) { md.classList.remove('open'); md.setAttribute('aria-hidden', 'true'); } } catch (e) {}
  try { const ctn = document.getElementById('aquaCurtain'); if (ctn) ctn.remove(); } catch (e) {}
  try { aqEggClose(); } catch (e) {}
  /* v107: 아쿠아 화면을 완전히 나가면 전용 방을 떠나 광장 로비(cpl-v1/pub/N)로 복귀 */
  try { if (V106.aquaRoom && V106.aquaRoom.leaveAuto) V106.aquaRoom.leaveAuto(); } catch (e) {}
};

/* ================================================================ 4) 렌더 */
/* v46(#47234): '#RRGGBB' → rgba 문자열 (부화 팝업 글로우용) */
function aqRgba(hex, a){
  try { const h = String(hex || '#FFFFFF').replace('#', ''); const n = h.length === 3 ? h.split('').map(c => c + c).join('') : h; const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16); return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; } catch (e) { return 'rgba(255,255,255,' + a + ')'; }
}
function aqGlass(x, px, py, w, h, r, fill, stroke){
  V96.rr(x, px, py, w, h, r); x.fillStyle = fill || 'rgba(8,32,52,0.62)'; x.fill();
  x.lineWidth = 1.4; x.strokeStyle = stroke || 'rgba(150,240,255,0.5)'; x.stroke();
}
/* v10.7 풀블리드: 가로 등 넓은 논리 해상도에서도 백스토어가 과대해지지 않게 dpr 상한 */
/* v175 병렬5: 2D 오버레이 캔버스 과부하 수술
   · 모바일 해상도 상한 DPR 1.25 · 최대 1100px (데스크톱 2 · 1760px) — 안드로이드 소프트웨어 캔버스 합성 픽셀 수 절반↓
   · 2D 컨텍스트 캐싱(cv._aqCtx) + 변환 서명이 바뀔 때만 setTransform — 매 프레임 getContext/setTransform 0회 */
function _aq2dIsMob(){
  try { const pf = (window.CPL && window.CPL.PERF_FIXES) || null; if (pf && typeof pf.isMobileDevice === 'function') return !!pf.isMobileDevice(D.W); } catch (e) {}
  try { if (D && D.W && typeof D.W.isMobile === 'boolean') return D.W.isMobile; } catch (e) {}
  try { if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true; if ((window.innerWidth || 0) < 900) return true; } catch (e) {}
  return false;
}
function aqOverlayDpr(){
  const mob = _aq2dIsMob();
  const cap = mob ? 1.25 : 2, pxMax = mob ? 1100 : 1760;
  return Math.max(0.5, Math.min(cap, window.devicePixelRatio || 1, pxMax / Math.max(AQW, 1)));
}
function aqCtx(cv){
  const dpr = aqOverlayDpr();
  const pw = Math.max(1, Math.round(AQW * dpr)), ph = Math.max(1, Math.round(AQH * dpr));
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; cv._aq2dTr = null; }
  let x = cv._aqCtx || null;
  if (!x) { try { x = cv.getContext('2d'); } catch (e) { x = null; } if (!x) return null; try { cv._aqCtx = x; } catch (e) {} }
  const tr = pw + 'x' + ph + '@' + dpr.toFixed(3);
  if (cv._aq2dTr !== tr) { try { x.setTransform(dpr, 0, 0, dpr, 0, 0); } catch (e) {} try { cv._aq2dTr = tr; } catch (e) {} }
  return x;
}
/* v179 병렬3: 2D 오버레이 = 3D 캔버스와 1:1 DPR — 3D 가 모바일 clamp(devicePixelRatio,1.25,1.75) 로 그리므로 오버레이도 같은 값.
   (v175 의 모바일 1.25 고정 캡은 3D 1.75 대비 0.71× 저해상도 → 이름표·배지 글씨가 뭉개지던 원인) */
function aqOverlayDprV179(){
  try { const a3 = (typeof V106 !== 'undefined' && V106) ? V106.aqua3D : null; if (a3 && a3.active && a3.dprNow) { const d = +a3.dprNow(); if (d > 0.5) return d; } } catch (e) {}
  /* v185: 오버레이 DPR 도 화질 등급 기준(3D 와 1:1) — 절약 1.0 · 자동/보통 min(dpr,1.5) · 높음 min(dpr,2.0) */
  if (_aq2dIsMob()) {
    const _w = (typeof D !== 'undefined' && D && D.W) || W || null; const _m = _w && _w.qualityMode;
    const _p = _m === 'high' ? 'high' : ((_m === 'low' || _m === 'ultra' || ((_m == null || _m === '') && _w && (_w.quality === 'low' || _w.quality === 'ultra'))) ? 'low' : 'std');
    const dv = +window.devicePixelRatio || 1;
    if (_p === 'low') return 1.0;
    if (_p === 'high') return Math.max(1.5, Math.min(2.0, dv));
    return Math.max(1.25, Math.min(1.5, dv));
  }
  return aqOverlayDpr();
}
function aqCtxV179(cv){
  const dpr = aqOverlayDprV179();
  const pw = Math.max(1, Math.round(AQW * dpr)), ph = Math.max(1, Math.round(AQH * dpr));
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; cv._aq2dTr = null; }
  let x = cv._aqCtx || null;
  if (!x) { try { x = cv.getContext('2d'); } catch (e) { x = null; } if (!x) return null; try { cv._aqCtx = x; } catch (e) {} }
  const tr = pw + 'x' + ph + '@' + dpr.toFixed(3);
  if (cv._aq2dTr !== tr) { try { x.setTransform(dpr, 0, 0, dpr, 0, 0); } catch (e) {} try { cv._aq2dTr = tr; } catch (e) {} }
  return x;
}
function aqDraw(G){
  const cv = G.cv; if (!cv) return;
  const x = aqCtxV179(cv); if (!x) return;
  x.save();
  if (G.shake > 0) { x.translate(rnd(-1, 1) * 6 * G.shake, rnd(-1, 1) * 6 * G.shake); }
  G.draws++;
  /* v10.8: 3D 바다가 준비되면 월드(배경·물고기·기포·파티클)는 Three.js가 그리고, 2D 캔버스는 팝 텍스트/HUD/배너만 투명 위에 그림 */
  const _u3 = !!(G.a3d && G.a3d.ok && V106.aqua3D && V106.aqua3D.active);
  if (_u3) { x.clearRect(0, 0, AQW, AQH); }
  if (!_u3) {
  /* 1) 풀스크린 산호초 바다 배경 (cover + 미세 패럴랙스) */
  const bg = aqBgImg();
  if (bg.complete && bg.naturalWidth > 0) {
    const iw = bg.naturalWidth, ih = bg.naturalHeight; const s = Math.max(AQW / iw, AQH / ih); const dw = iw * s, dh = ih * s;
    const ox = (AQW - dw) / 2 + (G.camX - AWW / 2) / (AWW / 2) * -16;
    const oy = (AQH - dh) / 2 + (G.camY - AWH / 2) / (AWH / 2) * -12;
    x.drawImage(bg, ox, oy, dw, dh);
    /* 수면 광선 */
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const bx = 40 + i * 120 + Math.sin(G.t * 0.35 + i * 1.7) * 26;
      const gr = x.createLinearGradient(bx, 0, bx + 30, 300);
      gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.beginPath(); x.moveTo(bx - 14, 0); x.lineTo(bx + 34, 0); x.lineTo(bx + 90, 330); x.lineTo(bx + 10, 330); x.closePath(); x.fill();
    }
    x.restore();
    x.fillStyle = 'rgba(6, 30, 56, 0.20)'; x.fillRect(0, 0, AQW, AQH);
  } else {
    const g0 = x.createLinearGradient(0, 0, 0, AQH); g0.addColorStop(0, '#6fd8f0'); g0.addColorStop(1, '#0d4f86'); x.fillStyle = g0; x.fillRect(0, 0, AQW, AQH);
  }
  /* 화면 속 잔잔한 기포 */
  for (let i = 0; i < G.ambient.length; i++) {
    const a = G.ambient[i];
    x.beginPath(); x.arc(a.x, a.y, a.r, 0, TAU); x.fillStyle = 'rgba(255,255,255,0.14)'; x.fill();
    x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,0.34)'; x.stroke();
  }

  /* 2) 바다 경계 (넓은 바다 2600×1600) */
  const tl = aqScreen(G, 0, 0), br = aqScreen(G, AWW, AWH);
  x.save(); x.setLineDash([14, 12]); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,0.34)';
  V96.rr(x, tl[0], tl[1], br[0] - tl[0], br[1] - tl[1], 40); x.stroke(); x.restore();

  /* 3) 먹이 물고기 — v101: 2D 폴백도 eff(3D 최장 변과 같은 px) 로 그려 표시 cm 과 1:1 */
  for (let i = 0; i < G.foods.length; i++) {
    const f = G.foods[i];
    if (f.sp) { aqDrawSpecial(x, G, f); continue; }
    /* v150: 화면 밖 먹이는 그리기 전에 컬링 — 저사양 폰 FPS↑ */
    { const _sf = aqScreen(G, f.x, f.y), _fr = aqFoodEff(f) * G.scale; if (_sf[0] < -_fr * 3 - 30 || _sf[0] > AQW + _fr * 3 + 30 || _sf[1] < -_fr * 3 - 30 || _sf[1] > AQH + _fr * 3 + 30) continue; }
    aqDrawFish(x, G, { x: f.x, y: f.y, r: aqFoodEff(f), art: f.art, vx: f.vx, vy: f.vy, phase: f.phase, gold: f.gold, rainbow: f.rainbow, glow: f.fzGold ? true : undefined, golden: f.fzGold ? true : undefined, wigSpd: f.wigSpd, squash: 0, tilt: 0 });
  }
  /* 4) 라이벌 */
  for (let i = 0; i < G.rivals.length; i++) {
    const r = G.rivals[i]; if (!r.alive) continue;
    { const _sr = aqScreen(G, r.x, r.y), _rr = aqRelVis(G, r, i).rEff * G.scale; if (_sr[0] < -_rr * 3 - 30 || _sr[0] > AQW + _rr * 3 + 30 || _sr[1] < -_rr * 3 - 30 || _sr[1] > AQH + _rr * 3 + 30) continue; }
    aqDrawFish(x, G, { x: r.x, y: r.y, r: aqRelVis(G, r, i).rEff, art: r.art, vx: r.vx, vy: r.vy, phase: r.phase, gold: r.squash > 0.05 && r.squash > 0, glow: r.col, wigSpd: 1, squash: r.squash * (r.squash > 0 ? 1 : 0), tilt: 0 });
  }
  /* 4-b) 친구 방(WSS cpl-v1/aqua/N) 동료 물고기 — 나와의 cm 관계로 글로우 색도 1:1 (초록=먹이·노랑=대등·빨강=위협) */
  {
    const frs = V106.aquaRoom ? V106.aquaRoom.list() : [];
    for (let i = 0; i < frs.length; i++) {
      const fr = frs[i]; const feff2 = aqFriendEff(fr);
      { const _sfr = aqScreen(G, fr.x, fr.y), _frr = feff2 * G.scale; if (_sfr[0] < -_frr * 3 - 30 || _sfr[0] > AQW + _frr * 3 + 30 || _sfr[1] < -_frr * 3 - 30 || _sfr[1] > AQH + _frr * 3 + 30) continue; }
      const gl = fr.rel === 'danger' ? '#FF4D4F' : fr.rel === 'eat' ? '#2CE574' : '#FFE169';
      aqDrawFish(x, G, { x: fr.x, y: fr.y, r: feff2, art: fr.art, vx: fr.vx || 0, vy: fr.vy || 0, phase: fr.phase || 0, glow: gl, wigSpd: 2, squash: 0, tilt: 0 });
    }
  }
  /* 5) 플레이어 */
  const p = G.p;
  {
    const psc = aqScreen(G, p.x, p.y); const pr = aqPlayerEff(G) * G.scale;
    /* 부스트/피버 오라 */
    x.save();
    /* v93(#55166): '나' 은은한 후광 복원 — 따뜻한 골드/아쿠아 그라데이션 페이드 0.40 · 크기 비례 */
    { const gr = x.createRadialGradient(psc[0], psc[1], pr * 0.2, psc[0], psc[1], pr * 2.3); gr.addColorStop(0, 'rgba(255,228,150,0.40)'); gr.addColorStop(0.55, 'rgba(140,235,255,0.18)'); gr.addColorStop(1, 'rgba(140,235,255,0)'); x.fillStyle = gr; x.beginPath(); x.arc(psc[0], psc[1], pr * 2.3, 0, TAU); x.fill(); }
    if (G.feverT > 0) { const gr = x.createRadialGradient(psc[0], psc[1], pr * 0.3, psc[0], psc[1], pr * 2.4); gr.addColorStop(0, 'rgba(255,224,102,0.30)'); gr.addColorStop(1, 'rgba(255,224,102,0)'); x.fillStyle = gr; x.beginPath(); x.arc(psc[0], psc[1], pr * 2.4, 0, TAU); x.fill(); }
    else if (G.boostT > 0) { const gr = x.createRadialGradient(psc[0], psc[1], pr * 0.3, psc[0], psc[1], pr * 1.9); gr.addColorStop(0, 'rgba(127,243,255,0.26)'); gr.addColorStop(1, 'rgba(127,243,255,0)'); x.fillStyle = gr; x.beginPath(); x.arc(psc[0], psc[1], pr * 1.9, 0, TAU); x.fill(); }
    x.restore();
    /* v127(#58546): 2D 폴백에서도 은신 중에는 반투명(0.70) — 완전 사라짐 0, 3D v108 HIDDEN_OPACITY 와 1:1 */
    x.save(); x.globalAlpha = G.hidden ? AQ_HIDDEN_OPACITY : 1;
    aqDrawFish(x, G, { x: p.x, y: p.y, r: aqPlayerEff(G), art: aqPlayerArtOf(G), vx: p.vx, vy: p.vy, phase: p.phase, squash: p.squash * p.squashDir, golden: G.feverT > 0, glow: G.feverT > 0 ? '#FFE066' : null, wigSpd: G.boostT > 0 ? 4 : 2, tilt: 0 });
    x.restore();
    /* 콤보 표시 — v50: 화면 좌우 48px 안쪽 클램프(잘림 0) */
    if (G.combo >= 2 && G.comboT > 0) {
      x.save(); x.font = "800 15px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = 'rgba(8,26,52,0.85)'; x.lineJoin = 'round';
      const t = 'x' + G.combo + ' 콤보!'; const ctw = x.measureText(t).width; const ctcx = clamp(psc[0], 48 + ctw / 2, AQW - 48 - ctw / 2), ctcy = clamp(psc[1] - pr * 1.55, 34, AQH - 34);
      x.strokeText(t, ctcx, ctcy); x.fillStyle = '#FFE887'; x.fillText(t, ctcx, ctcy); x.restore();
    }
  }
  /* 6) 기포 (bubble.webp) */
  const bim = aqImg('bubble');
  for (let i = 0; i < G.bubbles.length; i++) {
    const b = G.bubbles[i]; const sc = aqScreen(G, b.x, b.y); const rr2 = b.r * Math.max(0.6, G.scale * 1.2);
    const al = Math.sin(Math.min(1, b.t / b.dur) * Math.PI);
    if (bim.complete && bim.naturalWidth > 0) { x.save(); x.globalAlpha = clamp(al * 0.85, 0, 1); x.drawImage(bim, sc[0] - rr2 * 1.4, sc[1] - rr2 * 1.4, rr2 * 2.8, rr2 * 2.8); x.restore(); }
    else { x.beginPath(); x.arc(sc[0], sc[1], rr2, 0, TAU); x.strokeStyle = 'rgba(255,255,255,' + (al * 0.6) + ')'; x.stroke(); }
  }
  /* 6-B) v80: 워터 링 파동 (2D 폴백 — 3D 에서는 A3.wavePool 이 그린다) */
  if (G.trails && G.trails.length) for (let i = 0; i < G.trails.length; i++) {
    const q = G.trails[i]; if (q.t < 0) continue; const u = Math.min(1, q.t / q.dur); const sc = aqScreen(G, q.x, q.y);
    x.save(); x.globalAlpha = (1 - u) * (1 - u) * 0.85; x.strokeStyle = q.c || '#DFFAFF'; x.lineWidth = Math.max(1.5, (q.w || 3) * (1 - u * 0.4));
    x.beginPath(); x.arc(sc[0], sc[1], Math.max(2, q.r * Math.max(0.35, G.scale)), 0, TAU); x.stroke(); x.restore();
  }
  /* 7) 파티클 */
  for (let i = 0; i < G.parts.length; i++) {
    const q = G.parts[i]; const sc = aqScreen(G, q.x, q.y); const al = clamp(1 - q.t / q.dur, 0, 1);
    x.globalAlpha = al; x.fillStyle = q.c; x.beginPath(); x.arc(sc[0], sc[1], q.r * (0.6 + al * 0.6), 0, TAU); x.fill(); x.globalAlpha = 1;
  }
  /* 8) 피버 화면 틴트 */
  if (G.feverT > 0) {
    x.save(); x.globalCompositeOperation = 'lighter';
    const gr = x.createLinearGradient(0, 0, 0, AQH); gr.addColorStop(0, 'rgba(255,214,90,' + (0.10 + 0.05 * Math.sin(G.t * 8)) + ')'); gr.addColorStop(1, 'rgba(255,214,90,0.03)');
    x.fillStyle = gr; x.fillRect(0, 0, AQW, AQH); x.restore();
  }
  if (G.frenzy) { x.save(); x.fillStyle = 'rgba(255,214,74,' + (0.03 + 0.015 * Math.sin(G.t * 9)) + ')'; x.fillRect(0, 0, AQW, AQH); x.restore(); x.save(); x.strokeStyle = 'rgba(244,182,63,' + (0.20 + 0.10 * Math.sin(G.t * 9)) + ')'; x.lineWidth = 3; V96.rr(x, 3, 3, AQW - 6, AQH - 6, 18); x.stroke(); x.restore(); } /* v91: 2D 폴백 틴트 절제 */
  if (G.flash > 0) { x.fillStyle = 'rgba(255,240,170,' + (G.flash * 0.16) + ')'; x.fillRect(0, 0, AQW, AQH); } /* v91: 섬광 ≤ 0.16 */
  } /* end if (!_u3) */

  /* v147: 포식 버스트(기포 + 스파크) — 3D·2D 어느 쪽이든 투명 오버레이 캔버스 위에 그린다 */
  if (G.eatB && G.eatB.length) {
    const bim = aqImg('bubble');
    for (let i = 0; i < G.eatB.length; i++) {
      const b = G.eatB[i]; const sc = aqScreen(G, b.x, b.y); const rr2 = b.r * Math.max(0.6, G.scale * 1.2);
      const al = Math.sin(Math.min(1, b.t / b.dur) * Math.PI);
      if (bim.complete && bim.naturalWidth > 0) { x.save(); x.globalAlpha = clamp(al * 0.9, 0, 1); x.drawImage(bim, sc[0] - rr2 * 1.4, sc[1] - rr2 * 1.4, rr2 * 2.8, rr2 * 2.8); x.restore(); }
      else { x.save(); x.beginPath(); x.arc(sc[0], sc[1], rr2, 0, TAU); x.strokeStyle = 'rgba(255,255,255,' + (al * 0.7) + ')'; x.lineWidth = 1.6; x.stroke(); x.restore(); }
    }
  }
  if (G.eatS && G.eatS.length) {
    for (let i = 0; i < G.eatS.length; i++) {
      const q = G.eatS[i]; const sc = aqScreen(G, q.x, q.y); const al = clamp(1 - q.t / q.dur, 0, 1);
      x.save(); x.globalAlpha = al; x.fillStyle = q.c; x.beginPath(); x.arc(sc[0], sc[1], Math.max(0.8, q.r * Math.max(0.55, G.scale) * (0.5 + al * 0.7)), 0, TAU); x.fill(); x.restore();
    }
  }

  /* v135(#43842): 내 물고기를 둘러싸 거대한 초록(방패)·금색(별가사리)·청록(자석) 원 전부 제거 —
     지속 효과는 이름표에 붙는 표시('· 방패' / '· ×2')·토스트·먹을 때의 링 파동으로만 전달하고 시야를 가리지 않는다 */
  /* v103(#55892): 큰 천적 돌진 예고(!) — warn(빨강) → dash(주황) */
  for (let i = 0; i < G.rivals.length; i++) {
    const r = G.rivals[i]; if (!r.alive || !r.dashPhase) continue;
    const scd = aqScreen(G, r.x, r.y); const nr = aqRelVis(G, r, i).rEff * G.scale;
    if (scd[0] < -60 || scd[0] > AQW + 60 || scd[1] < -60 || scd[1] > AQH + 60) continue;
    const warn = r.dashPhase === 'warn';
    const yy = Math.max(54, scd[1] - nr * 0.75); const xx = clamp(scd[0] + nr * 0.55, 24, AQW - 24);
    const pulse = warn ? (1 + 0.16 * Math.sin(G.t * 24)) : 1.12;
    x.save(); x.globalAlpha = warn ? 0.98 : 0.78;
    x.beginPath(); x.arc(xx, yy, 13 * pulse, 0, TAU);
    x.fillStyle = warn ? '#FF3B30' : '#FF8A3D'; x.fill();
    x.lineWidth = 2.2; x.strokeStyle = '#FFFFFF'; x.stroke();
    x.fillStyle = '#FFFFFF'; x.font = "900 18px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('!', xx, yy + 1);
    if (warn && r.dashT > 0) { x.globalAlpha = 0.55; x.lineWidth = 2.6; x.strokeStyle = '#FF3B30'; x.beginPath(); x.arc(xx, yy, 17 + (1 - r.dashT / AQ_DASH_WARN) * 9, 0, TAU); x.stroke(); }
    x.restore();
  }

  /* v55(#43309): 라이벌 이름·cm 색상 이름표 — 3D/2D 어느 쪽이든 같은 visK 비율로 색을 그린다 (초록=먹이 · 노랑=비슷 · 빨강=천적) */
  /* v183: 3D 앵커 컨텍스트는 프레임당 1회만 계산해 이름표·말풍선이 나눠 쓴다 (labelAnchors·getBoundingClientRect 2회 → 1회) */
  let _ac183 = null; try { _ac183 = aqLabelAnchorCtx(G); } catch (e) { _ac183 = null; }
  try { aqDrawLabels(x, G, _ac183); } catch (e) {}
  try { aqDrawChats(x, G, _ac183); } catch (e) {} /* v134: 라이벌 짧은 말풍선(앗! · ㅋㅋ · 도망쳐! · 나이스 · 으악) */

  /* 9) 팝 텍스트 */
  const _bnY9 = G.banner ? aqBannerY() : -9999;
  for (let i = 0; i < G.pops.length; i++) {
    const q = G.pops[i]; const u = q.t / q.dur;
    x.save(); x.globalAlpha = clamp(1 - u * u, 0, 1);
    /* v168(44393): 통통 튀는 성장 팝 — 앞 35% 구간에서 1 → 1.32 → 1 로 튀어 오른다 */
    const _bq = (q.bounce || q.text && q.text.charAt(0) === '+') ? (1 + 0.30 * Math.max(0, Math.sin(Math.min(1, u / 0.36) * Math.PI))) : 1;
    const _pfont = "800 " + Math.round((q.size || 18) * _bq) + "px 'Jalnan', sans-serif"; x.font = _pfont; x.textAlign = 'center'; x.textBaseline = 'middle';
    /* v46(#47234): 팝 글씨 — 두꺼운 4px 외곽선이 작은 글자를 뭉개던 문제 → 크기에 비례한 얇은 외곽선 + 또렷한 흰 글씨 */
    const qtw = aqMeasureCached(x, q.text, _pfont); const qx = clamp(q.x, 48 + qtw / 2, AQW - 48 - qtw / 2), qy = q.kill ? Math.max(aqKillFeedY(), q.y - u * 16) : Math.max(36, q.y - u * 30);
    /* v55(#43309): 배너 글씨와 겹치는 팝은 배너가 뜬 동안 숨김 — 글자 겹침 0 */
    if (G.banner && qy > _bnY9 - 22 - (q.size || 18) * 0.55 && qy < _bnY9 + 22 + (q.size || 18) * 0.55) { x.restore(); continue; }
    x.lineWidth = Math.max(2.4, (q.size || 18) * 0.17); x.strokeStyle = 'rgba(8,30,56,0.92)'; x.lineJoin = 'round'; x.strokeText(q.text, qx, qy);
    x.fillStyle = q.c || '#fff'; x.fillText(q.text, qx, qy); x.restore();
  }

  /* 10) HUD */
  aqDrawHud(x, G);

  /* 10-B) v103(#55892): 짧은 토스트 칩 */
  try { aqDrawToasts(x, G); } catch (e) {}

  /* 11) 배너 — v91(?v=92): 거대 30px 텍스트 → 딥틸 슬림 1줄 배지 (DESIGN-RULES 2단계 · 높이 32 logical) */
  if (G.banner) {
    const bn = G.banner; const u = bn.t / bn.dur;
    const a = u > 0.78 ? clamp((1 - u) / 0.22, 0, 1) : Math.min(1, u / 0.12);
    /* v116: 우상단 미니 순위 박스(우측 150 logical 예약)와 겹치지 않게 배너를 왼쪽 영역 안에서 가운데 정렬 */
    /* v170(#44563): 슬림 HUD 에선 좌측 칩 3개(≈66 logical)도 비껴 중앙 정렬 — 토스트가 칩을 가리지 않는다 */
    const _rkRes = (D.V59 && D.V59.slim) ? 150 : 0, _lkRes = (D.V59 && D.V59.slim) ? 66 : 0;
    const by = aqBannerY(), maxW = AQW - 24 - _rkRes - _lkRes, pillH = 32;
    const subS = bn.sub || '';
    x.save(); x.globalAlpha = a;
    /* v103(#55939): 안내 바 말줄임('…') 0 — 글자 크기를 15→13 / 12→9.5px 로 단계적으로 줄여 1줄에 100% 수납 */
    const M_SIZES = [15, 14, 13], S_SIZES = [12, 11.5, 11, 10.5, 10, 9.5];
    let mFs = 15, sFs = 12, tw = 0, sepW = 0, subW = 0, subShown = subS, fit = false;
    for (let mi = 0; mi < M_SIZES.length && !fit; mi++) {
      mFs = M_SIZES[mi]; x.font = "800 " + mFs + "px 'Jalnan', sans-serif"; tw = x.measureText(bn.text).width;
      if (26 + tw > maxW && mi < M_SIZES.length - 1) continue;
      if (!subS) { fit = true; subShown = ''; break; }
      for (let si = 0; si < S_SIZES.length; si++) {
        sFs = S_SIZES[si]; x.font = "700 " + sFs + "px 'Jalnan', sans-serif";
        sepW = x.measureText(' · ').width; subW = x.measureText(subS).width;
        if (26 + tw + sepW + subW <= maxW) { subShown = subS; fit = true; break; }
      }
      if (!fit && mi === M_SIZES.length - 1) { /* 그래도 넘치면 부제만 생략 — 말줄임 없음 */
        subShown = ''; subW = 0; sepW = 0; x.font = "700 " + S_SIZES[S_SIZES.length - 1] + "px 'Jalnan', sans-serif";
      }
    }
    x.font = "700 " + sFs + "px 'Jalnan', sans-serif"; if (subShown) sepW = x.measureText(' · ').width;
    let pillW = Math.min(maxW, 26 + tw + (subShown ? sepW + subW : 0));
    let bx = _rkRes ? (_lkRes + (maxW - pillW) / 2) : (AQW - pillW) / 2, byTop = by - pillH / 2;
    /* v170(#44563): 긴 문구는 칩 예약까지 포기하고 순위 박스 앞까지만 비킨다(캔버스 글씨는 DOM 칩 클릭을 막지 못함) — 칩은 항상 탭 가능 */
    if (_lkRes) { const _need = 26 + tw + (subShown ? sepW + subW : 0); if (_need > maxW) { pillW = Math.min(AQW - 24 - _rkRes, _need); bx = (AQW - _rkRes - pillW) / 2; } }
    x.fillStyle = 'rgba(30,91,82,0.92)'; V96.rr(x, bx, byTop, pillW, pillH, 14); x.fill(); /* v102(#55939): 안내 바 1px 라인 테두리 제거 */
    x.beginPath(); x.arc(bx + 14, by, 3.5, 0, TAU); x.fillStyle = '#F4B63F'; x.fill();
    x.textAlign = 'left'; x.textBaseline = 'middle';
    x.font = "800 " + mFs + "px 'Jalnan', sans-serif"; x.fillStyle = '#FCFAF7'; x.fillText(bn.text, bx + 22, by + 1);
    if (subShown) { x.font = "700 " + sFs + "px 'Jalnan', sans-serif"; x.fillStyle = 'rgba(252,250,247,0.82)'; x.fillText(' · ' + subShown, bx + 22 + tw, by + 1); }
    x.restore();
  }
  x.restore();
  /* v111(#57337): 12) 중앙 알 부화 카드 제거 — 알 부화도 상단 단일 배너로만 표시(물고기 중앙 시야 비침범) */
}

/* v55(#43309): 이름표가 HUD·버튼·배너 글씨와 겹치지 않게 영역 회피 */
function aqLabelBlocked(G, lx, rx, ty2, by2){
  /* v116: v59 슬림 HUD — 상단 162css · 우상단 미니 순위 박스(140~314css) · 하단 좌우 버튼(부스트↔알까기·방 스왑) 영역을 비껴간다 */
  if (D.V59 && D.V59.slim) {
    const _lpx = AQW / Math.max(1, window.innerWidth || AQW), _lpy = AQH / Math.max(1, aqViewportH());
    if (ty2 < 162 * _lpy) return true;
    if (rx > AQW - 136 * _lpx && ty2 < 360 * _lpy) return true; /* 미니 순위 박스(140~314css + safe-area) */
    if (by2 > AQH - 120 * _lpy) return true;
    if (G.banner) { const by = aqBannerY(); if (by2 > by - 20 && ty2 < by + 20 && lx < AQW - 136 * _lpx) return true; }
    return false;
  }
  { const _vhTop = Math.max(1, aqViewportH() || 844); const _topLog = 168 * AQH / _vhTop; if (ty2 < _topLog) return true; } /* v89: 상단 전폭 HUD(css 0~168px) — FRENZY 바(css 134~160) 포함 */
  if (lx < 292 && ty2 < 246) return true;                 /* 좌상단 HUD (나가기·내 크기·폭주·강화 칩·코인 칩) */
  const rg = aqRankGeom(G); const rth = aqRanksExpanded(G) ? 164 : 58;
  if (rx > rg.tx - 4 && ty2 < rth) return true;           /* 우상단 순위표 */
  if (lx < 236 && by2 > AQH - 184) return true;           /* 좌하단 알까기·친구 방 DOM 버튼 */
  if (rx > AQW - 112 && by2 > AQH - 168) return true;     /* 우하단 +부스트 버튼 */
  if (lx < 218 && by2 > AQH - 40) return true;            /* 좌하단 조작 힌트 */
  if (G.banner) { const by = aqBannerY(); if (by2 > by - 20 && ty2 < by + 20) return true; } /* v91: 슬림 배지 영역 */
  return false;
}
/* v55(#43309): 라이벌 이름표 — 색 = aqRelVis(visK) 판정과 1:1. 짙은 외곽선+짙은 알약으로 밝은 물빛 위에서도 읽힌다.
   HUD·버튼·배너 영역 및 이름표끼리 겹침은 회피(천적 우선순위) */
/* v115: 내 이름표 문구 — 은신 중이면 은은하게 '숨음' 을 붙인다 */
function aqPlayerLabelText(G){ return '나 · ' + formatAqSize(G.cm) + (G.hidden ? ' · 숨음' : '') + ((G.shieldN || 0) > 0 ? ' · 방패' : '') + ((G.starT > 0) ? ' · ×2' : ''); }
/* v141(#43897): 3D 레이어가 계산한 화면 CSS px → 2D 캔버스 논리 좌표(캔버스의 실제 표시 박스 기준).
   100vh 박스와 논리 해상도의 세로 비가 다른 기기에서도 이름표가 3D 물고기와 같은 화면 지점에 온다. */
function aqCssToLogical(G, css){
  try { const cv = G && G.cv; const rc = cv && cv.getBoundingClientRect ? cv.getBoundingClientRect() : null; if (rc && rc.width > 0 && rc.height > 0) return [(css.x - rc.left) / rc.width * AQW, (css.y - rc.top) / rc.height * AQH]; } catch (e) {}
  return null;
}
/* v141(#43897): 이름표 앵커(머리 꼭대기) 계산 — 3D 레이어가 없으면(2D 폴백·노드) null → 기존 2D 근사식 사용.
   캔버스 표시 박스의 세로/논리 비(1 CSS px = 몇 logical px)도 함께 돌려준다. */
function aqLabelAnchorCtx(G){
  let an = null; try { if (V106.aqua3D && V106.aqua3D.labelAnchors) an = V106.aqua3D.labelAnchors(); } catch (e) { an = null; }
  let rect = null; try { const rc = G.cv && G.cv.getBoundingClientRect ? G.cv.getBoundingClientRect() : null; if (rc && rc.height > 0) rect = rc; } catch (e) { rect = null; }
  const css2logY = rect ? (AQH / rect.height) : 1;
  return { an: an, css2logY: css2logY, gapLog: 8 * css2logY };
}
/* v141(#43897): 노드 테스트용 모의 2D 컨텍스트 — aqDrawLabels 의 배치 계산(measureText 포함)만 재현한다 */
function aqMockCtx(){
  const c = { font: '10px x', textAlign: 'left', textBaseline: 'alphabetic', fillStyle: '', strokeStyle: '', lineWidth: 1, lineJoin: '', shadowColor: '', shadowBlur: 0, shadowOffsetY: 0, globalAlpha: 1,
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arcTo() {}, arc() {}, fill() {}, stroke() {}, fillRect() {}, clearRect() {}, translate() {}, rotate() {}, scale() {},
    createLinearGradient() { return { addColorStop() {} }; }, createRadialGradient() { return { addColorStop() {} }; },
    measureText(t) { const m = /(\d+(?:\.\d+)?)px/.exec(this.font || ''); const fs = m ? +m[1] : 12; return { width: String(t == null ? '' : t).length * fs * 0.62 }; },
    fillText() {}, strokeText() {}, drawImage() {}, setLineDash() {} };
  return c;
}
/* v134: 라이벌 말풍선 — 드물게 터지는 짧은 이모트를 물고기 머리 위 둥근 풍선으로 그린다(3D·2D 공통 오버레이) */
function aqDrawChats(x, G, acOpt){
  const _ac = acOpt || aqLabelAnchorCtx(G);
  const _anC = _ac.an; const _rcC = (_anC && _anC.rect && _anC.rect.width > 0 && _anC.rect.height > 0) ? _anC.rect : null;   /* v183: 앵커 rect 재사용 — getBoundingClientRect 추가 호출 0 */
  for (let i = 0; i < G.rivals.length; i++) {
    const r = G.rivals[i]; if (!r || !r.alive || !r.chat) continue;
    const ch = r.chat; const u = ch.t / ch.dur; if (u >= 1) continue;
    const sc = aqScreen(G, r.x, r.y); const rel = aqRelVis(G, r, i); const nr = rel.rEff * G.scale;
    if (sc[0] < -40 || sc[0] > AQW + 40 || sc[1] < -40 || sc[1] > AQH + 40) continue;
    const al = u < 0.12 ? u / 0.12 : (u > 0.78 ? (1 - u) / 0.22 : 1);
    x.save(); x.globalAlpha = clamp(al, 0, 1);
    x.font = "800 12.5px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
    const tw = Math.min(AQW - 20, aqMeasureCached(x, ch.text, x.font) + 18); const ph = 22;
    const cxp = clamp(sc[0], tw / 2 + 6, AQW - tw / 2 - 6);
    /* v141(#43897): 말풍선도 3D 머리 꼭대기 앵커가 있으면 그 위 26px(logical) 에 붙인다 */
    let _topHead = null;
    if (_anC && _anC.rivals && _anC.rivals[i]) {
      const _rr = _anC.rivals[i]; let _lx = null, _ly = null;
      if (_rcC) { _lx = aqCssLX183(_rcC, _rr.x); _ly = aqCssLY183(_rcC, _rr.topY); }
      else { const lt = aqCssToLogical(G, { x: _rr.x, y: _rr.topY }); if (lt) { _lx = lt[0]; _ly = lt[1]; } }
      if (_lx != null) { _topHead = _ly; cxp = clamp(_lx, tw / 2 + 6, AQW - tw / 2 - 6); }
    }
    const cyp = clamp(Math.max(48, (_topHead != null ? _topHead - 26 : sc[1] - nr * 0.75 - 30)), 40, AQH - 20);
    x.fillStyle = 'rgba(255,255,255,0.96)'; x.strokeStyle = 'rgba(22,48,64,0.55)'; x.lineWidth = 1.4;
    V96.rr(x, cxp - tw / 2, cyp - ph / 2, tw, ph, ph / 2); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(cxp - 5, cyp + ph / 2 - 1); x.lineTo(cxp + 5, cyp + ph / 2 - 1); x.lineTo(cxp + (sc[0] >= cxp ? 1 : -1), cyp + ph / 2 + 6); x.closePath(); x.fill();
    x.fillStyle = '#1D3442'; x.fillText(ch.text, cxp, cyp + 0.5, tw - 8);
    x.restore();
  }
}
/* ================================================================ v183 병렬 1 — 오션 먹방! 2D 오버레이 프레임 할당·레이아웃 스래시 제거
   · 이름표 후보·배치·라벨 배열/객체를 모듈 스크래치에 재사용 (매 프레임 new [] · new {} 0)
   · measureText 결과를 ctx 별로 캐시 — 같은 (font, text) 는 다시 측정하지 않는다
   · 3D 앵커(labelAnchors)의 rect 로 바로 logical 환산 — 후보마다 캔버스 getBoundingClientRect() 를 읽던 레이아웃 스래시 제거
   · ctx.save()/restore() 는 함수당 1쌍(전에는 후보마다 1쌍) — 실제 배치된 이름표만 그린다 */
var _AQ_LBL_OFFS183 = [0, -22, 22, -44, 44, -66, 66, -88, 88, -110, 110];
var _AQ_LBL183 = { cand: [], candN: 0, candPool: [], placed: [], placedN: 0, placedPool: [], lbl: [], lblN: 0, lblPool: [], font: { keys: [], vals: [], n: 0 } };
function aq183Cand(){
  var L = _AQ_LBL183; var i = L.candN++; var c = L.candPool[i];
  if (!c) c = L.candPool[i] = {};
  c.x = 0; c.y = 0; c.nr = 0; c.vr = 0; c.pri = 0; c.nm = ''; c.col = ''; c.bgc = ''; c.isPlayer = false; c.friend = false; c.topY = null; c.anch = false;
  L.cand.push(c); return c;
}
function aq183Place(l, r, t, b){
  var L = _AQ_LBL183; var i = L.placedN++; var p = L.placedPool[i];
  if (!p) p = L.placedPool[i] = { l: 0, r: 0, t: 0, b: 0 };
  p.l = l; p.r = r; p.t = t; p.b = b; L.placed.push(p); return p;
}
function aq183Label(){
  var L = _AQ_LBL183; var i = L.lblN++; var o = L.lblPool[i];
  if (!o) o = L.lblPool[i] = {};
  L.lbl.push(o); return o;
}
function aqMeasureCached(x, text, font){
  try {
    var c = x.__aqMtC || (x.__aqMtC = { keys: [], vals: [], n: 0 });
    var key = font + '\u0001' + text;
    for (var i = 0; i < c.n; i++) if (c.keys[i] === key) return c.vals[i];
    var w = x.measureText ? x.measureText(text).width : String(text == null ? '' : text).length * 8;
    if (c.n >= 96) { c.keys.length = 0; c.vals.length = 0; c.n = 0; }
    c.keys[c.n] = key; c.vals[c.n] = w; c.n++;
    return w;
  } catch (e) { try { return x.measureText(text).width; } catch (e2) { return 0; } }
}
function aqFontStr183(weight, fs){
  var F = _AQ_LBL183.font; var key = weight + fs.toFixed(1);
  for (var i = 0; i < F.n; i++) if (F.keys[i] === key) return F.vals[i];
  var s = weight + fs.toFixed(1) + "px 'Jalnan', sans-serif";
  if (F.n >= 32) { F.keys.length = 0; F.vals.length = 0; F.n = 0; }
  F.keys[F.n] = key; F.vals[F.n] = s; F.n++;
  return s;
}
function aqCmp183(a, b){ return a.pri - b.pri; }
function aqCssLX183(rc, x){ return (x - rc.left) / rc.width * AQW; }
function aqCssLY183(rc, y){ return (y - rc.top) / rc.height * AQH; }
function aqDrawLabels(x, G, acOpt){
  const frs = V106.aquaRoom ? V106.aquaRoom.list() : [];
  const L = _AQ_LBL183; L.cand.length = 0; L.candN = 0;
  const zE = clamp(G.zoomEff != null ? G.zoomEff : 1, 0.12, 1); /* v93(#55166): 줌 단계 — 라벨 크기·표시 밀도 연동 */
  /* v141(#43897): 3D 레이어가 살아 있으면 이름표 좌표를 실제 3D 카메라 투영(물고기 머리 꼭대기, CSS px)으로 받는다 —
     줌아웃·축소·소형(30cm)·대형(250cm)·하단 툴바가 있는 기기에서도 이름표가 물고기 머리 위 8px 에 딱 붙는다 */
  const _ac = acOpt || aqLabelAnchorCtx(G); const _an = _ac.an; const _gapLog = _ac.gapLog;
  const _rc = (_an && _an.rect && _an.rect.width > 0 && _an.rect.height > 0) ? _an.rect : null;   /* v183: 앵커 rect 한 번만 — aqCssToLogical 의 캔버스 getBoundingClientRect 반복 제거 */
  /* v71(#52766): 내 물고기 표시 — 골드 알약 '나 · XXcm' 배지 (항상 최우선). v93: vr = 화면상 물고기 반지름(세로) */
  { const psc = aqScreen(G, G.p.x, G.p.y); const pnr = aqPlayerEff(G) * G.scale;
    if (!(psc[0] < -pnr || psc[0] > AQW + pnr || psc[1] < -pnr || psc[1] > AQH + pnr)) {
      const _pc = aq183Cand();
      _pc.x = psc[0]; _pc.y = psc[1]; _pc.nr = pnr; _pc.vr = pnr * 0.92; _pc.pri = -1; _pc.nm = aqPlayerLabelText(G); _pc.col = '#FFD84A'; _pc.bgc = 'rgba(70,46,0,0.92)'; _pc.isPlayer = true;
      if (_an && _an.player) {
        if (_rc) { _pc.x = aqCssLX183(_rc, _an.player.x); _pc.y = aqCssLY183(_rc, _an.player.y); _pc.topY = aqCssLY183(_rc, _an.player.topY); _pc.anch = true; }
        else { const _lp = aqCssToLogical(G, _an.player); const _lt = aqCssToLogical(G, { x: _an.player.x, y: _an.player.topY }); if (_lp && _lt) { _pc.x = _lp[0]; _pc.y = _lp[1]; _pc.topY = _lt[1]; _pc.anch = true; } }
      }
    } }
  for (let i = 0; i < G.rivals.length; i++) {
    const r = G.rivals[i]; if (!r.alive) continue;
    const rel = aqRelVis(G, r, i);
    const sc = aqScreen(G, r.x, r.y); const nr = rel.rEff * G.scale;
    if (sc[0] < -nr || sc[0] > AQW + nr || sc[1] < -nr || sc[1] > AQH + nr) continue;
    /* v93(#55166): 아주 멀리 축소됐을 때 자잘한 라벨(먹이·비슷, 화면 반지름 5px 미만)은 숨긴다 — 천적 라벨은 유지 */
    if (!rel.dangerous && nr < 5 && zE < 0.34) continue;
    /* v101(#55767): 색은 오직 cm 비교 — 초록 eCm<myCm · 노랑 eCm===myCm · 빨강 eCm>myCm (v160: 소수점 1자리 cm) */
    /* v171(#44589): 라이벌 이름 문자열 재사용 — 매 프레임 문자열 할당·formatAqSize 호출 절감 */
    const _nmKey = rel.rCm + (rel.dangerous ? 'D' : rel.canEat ? 'E' : 'N');
    if (r._nmKey !== _nmKey) { r._nmKey = _nmKey; r._nmTxt = r.name + ' ' + formatAqSize(rel.rCm) + (rel.dangerous ? ' · 천적' : rel.canEat ? ' · 먹이' : ''); }
    const _rc2 = aq183Cand();
    _rc2.x = sc[0]; _rc2.y = sc[1]; _rc2.nr = nr; _rc2.vr = nr * 0.86; _rc2.pri = rel.dangerous ? 0 : (rel.canEat ? 2 : 1); _rc2.nm = r._nmTxt;
    _rc2.col = rel.dangerous ? '#FF4D4F' : rel.canEat ? '#2CE574' : '#FFE169'; _rc2.bgc = rel.dangerous ? 'rgba(62,6,10,0.84)' : rel.canEat ? 'rgba(3,40,22,0.82)' : 'rgba(46,36,3,0.82)';
    if (_an && _an.rivals && _an.rivals[i]) {
      const _rrv = _an.rivals[i];
      if (_rc) { _rc2.x = aqCssLX183(_rc, _rrv.x); _rc2.y = aqCssLY183(_rc, _rrv.y); _rc2.topY = aqCssLY183(_rc, _rrv.topY); _rc2.anch = true; }
      else { const _rp = aqCssToLogical(G, _rrv); const _rt = aqCssToLogical(G, { x: _rrv.x, y: _rrv.topY }); if (_rp && _rt) { _rc2.x = _rp[0]; _rc2.y = _rp[1]; _rc2.topY = _rt[1]; _rc2.anch = true; } }
    }
  }
  for (let i = 0; i < frs.length; i++) {
    const fr = frs[i]; const sc = aqScreen(G, fr.x, fr.y); const feff = aqFriendEff(fr); const nr = feff * G.scale;
    if (sc[0] < -nr || sc[0] > AQW + nr || sc[1] < -nr || sc[1] > AQH + nr) continue;
    /* v107: 친구도 봇과 똑같은 cm 색 규칙 — 초록(나보다 작음)=먹기 · 노랑=대등 · 빨강(큼)=위협 */
    const fcm = aqFriendCm(fr); const frel = fr.rel || (fcm < G.cm ? 'eat' : fcm > G.cm ? 'danger' : 'equal');
    const _fc = aq183Cand();
    _fc.x = sc[0]; _fc.y = sc[1]; _fc.nr = nr; _fc.vr = nr * 0.86; _fc.pri = frel === 'danger' ? 0 : frel === 'eat' ? 2 : 1; _fc.nm = (fr.name || '친구') + ' ' + formatAqSize(fcm) + (frel === 'danger' ? ' · 천적' : frel === 'eat' ? ' · 먹이' : '');
    _fc.col = frel === 'danger' ? '#FF4D4F' : frel === 'eat' ? '#2CE574' : '#FFE169'; _fc.bgc = frel === 'danger' ? 'rgba(62,6,10,0.84)' : frel === 'eat' ? 'rgba(3,40,22,0.82)' : 'rgba(46,36,3,0.82)'; _fc.friend = true;
  }
  const cand = L.cand;
  cand.sort(aqCmp183);
  L.placed.length = 0; L.placedN = 0; const placed = L.placed;   /* v183: 스크래치 재사용 */
  const _lbl = L.lbl; _lbl.length = 0; L.lblN = 0;
  const _wideLbl = (AQW / AQH) > 1.15;   /* v170(#70875): 가로(짧은 높이)에선 HUD 여백이 좁아 라이벌 이름표가 전부 탈락하던 것 → 슬림 칩 + 강제 배치 */
  /* v168(69640): 이름표 글씨·알약 크기를 카메라 줌아웃에 비례해 함께 축소 — 축소할수록 작게 보인다(거대 이름표 도배 0) */
  const zf = clamp(0.55 + 0.45 * zE, 0.55, 1);
  if (cand.length) x.save();   /* v183: 후보마다 save/restore 하던 것을 함수 1쌍으로 */
  for (let k = 0; k < cand.length; k++) {
    const c = cand[k];
    const fsRaw = aqLabelFontSize(zE, !!c.isPlayer);
    /* v171(#44589): 내 이름표는 줌아웃에 비례해 줄어든다 — 하한 0.70×(8.6→6.0px). 12.5px 쨍한 노란 알약은 폐기 */
    const fs = c.isPlayer ? Math.max(AQ_LABEL_FS_PLAYER * 0.70, fsRaw * clamp(0.5 + 0.5 * zE, 0.50, 1)) : fsRaw;
    const fk = fs / (c.isPlayer ? AQ_LABEL_FS_PLAYER : AQ_LABEL_FS_OTHER);
    const ph = c.isPlayer ? Math.max(10.5, fs * 1.55) : Math.max(_wideLbl ? 7.4 : 8.0, fs * (_wideLbl ? 1.58 : 1.74));   /* v170(#70875): 가로 슬림형 라이벌 칩 · v171(#44589): 내 알약도 슬림 */
    const _fstr = aqFontStr183(c.isPlayer ? '900 ' : '800 ', fs);
    x.font = _fstr;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const tw = Math.min(AQW - 12, aqMeasureCached(x, c.nm, _fstr) + (c.isPlayer ? 14 : 10) * Math.max(0.55, fk));
    const tx2 = clamp(c.x, tw / 2 + 5, AQW - tw / 2 - 5);
    /* v141(#43897): 3D 앵커(머리 꼭대기 logical y)가 있으면 그 위 화면 8px(gapLog) 에 딱 붙인다 — 2D 폴백은 기존 반지름 근사식 */
    const ty0 = Math.max(66, (c.topY != null) ? (c.topY - _gapLog - ph / 2) : (c.y - (c.vr != null ? c.vr : c.nr * 0.86) - ph / 2 - 6));
    let ty2 = null;
    for (let o = 0; o < _AQ_LBL_OFFS183.length; o++) {
      const ty = ty0 + _AQ_LBL_OFFS183[o] * zf * Math.max(0.5, fk); if (ty < 60 || ty > AQH - 14) continue;
      if (aqLabelBlocked(G, tx2 - tw / 2, tx2 + tw / 2, ty - ph / 2, ty + ph / 2)) continue;
      let hit = false; for (let q = 0; q < placed.length; q++) { const p = placed[q]; if (tx2 - tw / 2 < p.r + 3 && tx2 + tw / 2 > p.l - 3 && ty - ph / 2 < p.b + 2 && ty + ph / 2 > p.t - 2) { hit = true; break; } }
      if (!hit) { ty2 = ty; break; }
    }
    if (ty2 == null && c.isPlayer) ty2 = clamp(ty0, 60, AQH - 14); /* 내 배지는 HUD와 겹쳐도 항상 보여야 한다 */
    /* v170(#70875): 라이벌 이름표 — 좁은 여백에서도 반드시 보인다(내 배지·다른 이름표만 피해 가장 가까운 자리로)
       v171(#44589): 세로(폰 기본)에서도 똑같이 적용 — 화면 안 라이벌이면 이름+크기 태그가 반드시 뜬다 */
    if (ty2 == null && !c.isPlayer) {
      const _pl = placed.length ? placed[0] : null;
      const _hitPl = (ty) => _pl && tx2 - tw / 2 < _pl.r + 3 && tx2 + tw / 2 > _pl.l - 3 && ty - ph / 2 < _pl.b + 2 && ty + ph / 2 > _pl.t - 2;
      for (let o = 0; o < _AQ_LBL_OFFS183.length; o++) {
        const ty = ty0 + _AQ_LBL_OFFS183[o] * zf * Math.max(0.5, fk); if (ty < 40 || ty > AQH - 10) continue;
        if (_hitPl(ty)) continue;
        let hit2 = false; for (let q = 0; q < placed.length; q++) { const p = placed[q]; if (tx2 - tw / 2 < p.r + 3 && tx2 + tw / 2 > p.l - 3 && ty - ph / 2 < p.b + 2 && ty + ph / 2 > p.t - 2) { hit2 = true; break; } }
        if (!hit2) { ty2 = ty; break; }
      }
      if (ty2 == null) { let ty = clamp(ty0, 40, AQH - 10); if (_hitPl(ty)) ty = clamp(_pl.b + ph / 2 + 4, 40, AQH - 10); if (_hitPl(ty)) ty = clamp(_pl.t - ph / 2 - 4, 40, AQH - 10); ty2 = ty; }
    }
    if (ty2 != null) {
      aq183Place(tx2 - tw / 2, tx2 + tw / 2, ty2 - ph / 2, ty2 + ph / 2);
      const _o = aq183Label();
      _o.nm = c.nm; _o.x = Math.round(tx2); _o.y = Math.round(ty2); _o.w = Math.round(tw); _o.h = Math.round(ph); _o.col = c.col; _o.player = !!c.isPlayer; _o.friend = !!c.friend; _o.fs = +fs.toFixed(1); _o.anch = !!c.anch; _o.top = (c.topY != null ? +c.topY.toFixed(1) : null);
      if (c.isPlayer) {
        /* v171(#44589): 내 이름표 — 은은한 반투명 슬림 알약(다크 슬레이트 0.58 + 얇은 골드 림 0.65).
           12.5px 쨍한 노란 그라데이션 알약 + shadowBlur 를 폐기해 물고기가 주인공이 된다(60fps·할당 절감도 함께). */
        V96.rr(x, tx2 - tw / 2, ty2 - ph / 2, tw, ph, ph / 2); x.fillStyle = 'rgba(12,20,30,0.58)'; x.fill();
        x.lineWidth = 1.2; x.strokeStyle = 'rgba(255,226,122,0.65)'; x.stroke();
        x.fillStyle = '#FFE9AE'; x.fillText(c.nm, tx2, ty2 + 0.5, tw - 6);
      } else {
        V96.rr(x, tx2 - tw / 2, ty2 - ph / 2, tw, ph, ph / 2); x.fillStyle = c.bgc; x.fill();
        x.lineWidth = 1.4; x.strokeStyle = c.col; x.stroke();
        { x.lineWidth = clamp(fs * 0.28, 2.2, 3.2); x.strokeStyle = 'rgba(4,14,26,0.95)'; x.lineJoin = 'round'; x.strokeText(c.nm, tx2, ty2 + 0.5, tw - 6); }
        x.fillStyle = c.col; x.fillText(c.nm, tx2, ty2 + 0.5, tw - 6);
      }
    }
  }
  if (cand.length) x.restore();
  G._labels = _lbl;
}

/* v46(#47234): 알 부화 미니 팝업 — 알 껍질이 갈라지며 부화 → 버프/희귀 스킨 안내 (3초) */
function aqDrawHatch(x, G){
  const h = G.eggHatch; if (!h) return;
  const u = clamp(h.t / h.dur, 0, 1);
  const al = u > 0.84 ? clamp((1 - u) / 0.16, 0, 1) : Math.min(1, u / 0.09);
  const sc = u < 0.16 ? 0.72 + (u / 0.16) * 0.36 : 1.08 - Math.min(0.08, (u - 0.16) * 0.45);
  const cx = AQW / 2, cy = AQH * 0.42;
  const CW = 258, CH = 96, col = h.col || '#FFE066';
  x.save(); x.globalAlpha = al;
  x.translate(cx, cy); x.scale(sc, sc);
  const gr = x.createRadialGradient(0, 0, 8, 0, 0, 156);
  gr.addColorStop(0, aqRgba(col, 0.52)); gr.addColorStop(1, aqRgba(col, 0));
  x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 156, 0, TAU); x.fill();
  V96.rr(x, -CW / 2, -CH / 2, CW, CH, 22); x.fillStyle = 'rgba(8,32,52,0.86)'; x.fill(); x.lineWidth = 2.2; x.strokeStyle = col; x.stroke();
  V96.rr(x, -CW / 2 + 1.5, -CH / 2 + 1.5, CW - 3, CH * 0.42, 20); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fill();
  /* 알 아이콘 */
  const ex = -CW / 2 + 48, ey = 2;
  const crack = Math.min(1, u / 0.30);
  x.beginPath(); x.arc(ex, ey, 31, 0, TAU); x.fillStyle = aqRgba(col, 0.18); x.fill();
  for (let i = 0; i < 10; i++) {
    const ang = i * Math.PI / 5 + h.t * 1.5; const r0 = 29, r1 = r0 + 5 + crack * 9;
    x.beginPath(); x.moveTo(ex + Math.cos(ang) * r0, ey + Math.sin(ang) * r0); x.lineTo(ex + Math.cos(ang) * r1, ey + Math.sin(ang) * r1);
    x.lineWidth = 2.4; x.lineCap = 'round'; x.strokeStyle = aqRgba(col, 0.6 * crack); x.stroke();
  }
  x.save(); x.translate(ex, ey);
  /* 아래쪽 껍질 (흰 알 + 분홍 테두리) */
  x.beginPath(); x.ellipse(0, 5, 17.5, 20, 0, 0, Math.PI, false); x.closePath();
  x.fillStyle = '#FFF4FB'; x.fill(); x.lineWidth = 2.2; x.strokeStyle = '#FF8FD0'; x.stroke();
  /* 갈라진 윗껍질 — crack 진행에 따라 위로 열리며 사라짐 */
  const open = crack * 13;
  x.save(); x.globalAlpha = al * (1 - Math.max(0, crack - 0.72) / 0.28);
  x.translate(-open * 0.5, -open);
  x.rotate(-crack * 0.42);
  x.beginPath(); x.moveTo(-17.5, 5); x.lineTo(-11, 1); x.lineTo(-6, 6); x.lineTo(0, 0); x.lineTo(6, 6); x.lineTo(11, 1); x.lineTo(17.5, 5);
  x.ellipse(0, 5, 17.5, 20, 0, 0, Math.PI, true); x.closePath();
  x.fillStyle = '#FFE4F6'; x.fill(); x.lineWidth = 2.2; x.strokeStyle = '#FF8FD0'; x.stroke();
  x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.arc(-6, -8, 4.2, 0, TAU); x.fill();
  x.restore();
  /* 부화한 반짝 별 */
  if (crack > 0.6) { const sa = (crack - 0.6) / 0.4; x.globalAlpha = al * sa; x.fillStyle = '#FFFFFF';
    for (let i = 0; i < 3; i++) { const a2 = h.t * 2.4 + i * 2.1; const rr = 12 + 6 * Math.sin(h.t * 5 + i); const px = Math.cos(a2) * rr, py = -8 + Math.sin(a2) * rr * 0.7; const ss = 5.5 * sa;
      x.beginPath(); x.moveTo(px, py - ss); x.lineTo(px + ss * 0.34, py - ss * 0.34); x.lineTo(px + ss, py); x.lineTo(px + ss * 0.34, py + ss * 0.34); x.lineTo(px, py + ss); x.lineTo(px - ss * 0.34, py + ss * 0.34); x.lineTo(px - ss, py); x.lineTo(px - ss * 0.34, py - ss * 0.34); x.closePath(); x.fill(); }
    x.globalAlpha = al; }
  x.restore();
  /* 텍스트 */
  const tx = -CW / 2 + 88;
  x.textAlign = 'left'; x.textBaseline = 'middle';
  x.fillStyle = col; x.font = "800 12.5px 'Jalnan', sans-serif"; x.fillText(h.kind === 'skin' ? '알 부화! · 새 물고기!' : '알 부화!', tx, -24);
  x.fillStyle = '#FFFFFF'; x.font = "800 19px 'Jalnan', sans-serif"; x.fillText(h.ko || '알 부화', tx, -1, CW - 100);
  x.fillStyle = 'rgba(226,248,255,0.92)'; x.font = "700 11px 'Jalnan', sans-serif"; x.fillText(h.desc || '', tx, 22, CW - 100);
  if (h.statLine) { x.fillStyle = '#FFE887'; x.font = "800 11px 'Jalnan', sans-serif"; x.fillText(h.statLine, tx, 39, CW - 100); } /* v73(#53175): 등급 능력치 수치를 팝업에도 표시 */
  x.restore();
}

function aqDrawFish(x, G, o){
  /* v93(#55037): 장착 물고기 아트키(sp_xx) → 같은 GLB 3D 렌더 아이콘 */
  const _spArtId = (typeof o.art === 'string' && o.art.indexOf('sp_') === 0) ? o.art.slice(3) : null;
  const _spArtDef = _spArtId ? AQ_FISH_SPECIES[_spArtId] : null;
  const _ark = _spArtDef ? (_spArtDef.img || 'clown') : o.art;
  const _arkCfx = _spArtDef && _spArtDef.fb ? (_spArtDef.cfx || '') : '';
  const im = aqImg(_ark); if (!im.complete || !im.naturalWidth) return;
  const sc = G.scale; const r = o.r * sc;
  const pt = aqScreen(G, o.x, o.y); const sx = pt[0], sy = pt[1];
  if (sx < -r * 3 || sx > AQW + r * 3 || sy < -r * 3 || sy > AQH + r * 3) return;
  const spd = Math.hypot(o.vx || 0, o.vy || 0);
  const faceLeft = (o.vx == null) ? true : (o.vx <= 0);
  const flip = faceLeft ? 1 : -1;
  const wig = Math.sin(G.t * (7.2 + (o.wigSpd || 0)) + (o.phase || 0));
  const rot = wig * 0.075 + (o.tilt || 0);
  const sq = o.squash || 0;
  const sk = 0.07 * Math.cos(G.t * 9.4 + (o.phase || 0));
  const bob = Math.sin(G.t * 2.6 + (o.phase || 0) * 1.7) * r * 0.05;
  /* 황금/글로우 오라 */
  if (o.rainbow) {
    for (let h = 0; h < 4; h++) { const gr = x.createRadialGradient(sx, sy + bob, r * 0.2, sx, sy + bob, r * (2.8 + h * 0.25)); gr.addColorStop(0, ['rgba(255,122,184,0.5)', 'rgba(255,224,102,0.46)', 'rgba(127,243,255,0.46)', 'rgba(180,140,255,0.46)'][h]); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.beginPath(); x.arc(sx, sy + bob, r * (2.8 + h * 0.25), G.t * (1.2 + h * 0.3) + h * 1.5, G.t * (1.2 + h * 0.3) + h * 1.5 + 1.7); x.lineTo(sx, sy + bob); x.closePath(); x.fill(); }
  }
  if (o.gold) {
    const gr = x.createRadialGradient(sx, sy + bob, r * 0.4, sx, sy + bob, r * 2.6);
    gr.addColorStop(0, 'rgba(255,224,102,0.6)'); gr.addColorStop(1, 'rgba(255,224,102,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(sx, sy + bob, r * 2.6, 0, TAU); x.fill();
  } else if (o.glow) {
    const gr = x.createRadialGradient(sx, sy + bob, r * 0.5, sx, sy + bob, r * 2.0);
    gr.addColorStop(0, (o.glow === true) ? 'rgba(255,215,94,0.5)' : 'rgba(127,220,255,0.24)'); gr.addColorStop(1, 'rgba(127,220,255,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(sx, sy + bob, r * 2.0, 0, TAU); x.fill();
  }
  x.save();
  x.translate(sx, sy + bob);
  x.rotate(rot);
  x.scale(flip * (1 + 0.045 * wig + sq * 0.24), (1 - 0.04 * wig - sq * 0.18));
  x.transform(1, 0, faceLeft ? sk : -sk, 1, 0, 0);
  if (_arkCfx) { try { x.filter = _arkCfx; } catch (e) {} } /* v114: 썸네일 없는 신종은 2D 폴백에서도 기존 물고기 + 색 필터로 구분 */
  const size = r * 3.0;
  x.drawImage(im, -size / 2, -size / 2, size, size);
  if (_arkCfx) { try { x.filter = 'none'; } catch (e) {} }
  if (o.golden) { /* 피버 골든 틴트 */ x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35 + 0.15 * Math.sin(G.t * 12); x.fillStyle = '#FFD75E'; x.beginPath(); x.arc(0, 0, r * 1.05, 0, TAU); x.fill(); x.restore(); }
  x.restore();
  /* 황금 별 반짝이 */
  if (o.gold) {
    x.save(); x.fillStyle = '#FFF3B0';
    for (let i = 0; i < 3; i++) { const a = G.t * 2.2 + i * 2.1; const rr = r * (1.5 + 0.4 * Math.sin(G.t * 3 + i)); const px2 = sx + Math.cos(a) * rr, py2 = sy + bob + Math.sin(a) * rr * 0.6; const ss = r * 0.2 * (0.7 + 0.5 * Math.sin(G.t * 7 + i * 1.3)); x.beginPath(); x.moveTo(px2, py2 - ss); x.lineTo(px2 + ss * 0.34, py2 - ss * 0.34); x.lineTo(px2 + ss, py2); x.lineTo(px2 + ss * 0.34, py2 + ss * 0.34); x.lineTo(px2, py2 + ss); x.lineTo(px2 - ss * 0.34, py2 + ss * 0.34); x.lineTo(px2 - ss, py2); x.lineTo(px2 - ss * 0.34, py2 - ss * 0.34); x.closePath(); x.fill(); }
    x.restore();
  }
  if (spd > 1200) return; // noop guard
}

/* v44: 2D 폴백/오버레이용 수집 아이템 그림 — 펠릿 · 진주알 · 보물상자 */
function aqDrawSpecial(x, G, f){
  const pt = aqScreen(G, f.x, f.y); if (pt[0] < -40 || pt[0] > AQW + 40 || pt[1] < -40 || pt[1] > AQH + 40) return;
  const t = G.t, bob = Math.sin(t * 3 + f.phase) * 3; const sx = pt[0], sy = pt[1] + bob;
  const rr = Math.max(4, f.r * AQ_SEA_K * G.scale); /* v146(#65465): 바다 배율 */
  x.save();
  if (f.sp === 'rain') {
    /* v168(44393): 먹이 폭주 알갱이 — 주황(#FF8A00)·빨강(#FF3B30) 2D 폴백 */
    const rc = f.rainCol || '#FF8A00';
    x.fillStyle = rc; x.beginPath(); x.arc(sx, sy, rr * 0.8, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 1.2; x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.arc(sx - rr * 0.25, sy - rr * 0.28, rr * 0.26, 0, TAU); x.fill();
  } else if (f.sp === 'pellet') {
    const gr = x.createRadialGradient(sx, sy, 0, sx, sy, rr * 2.6); gr.addColorStop(0, 'rgba(255,240,190,0.85)'); gr.addColorStop(1, 'rgba(255,220,140,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(sx, sy, rr * 2.6, 0, TAU); x.fill();
    x.fillStyle = '#FFE9A8'; x.beginPath(); x.arc(sx, sy, rr * 0.75, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 1.2; x.stroke();
  } else if (f.sp === 'egg') {
    const gr = x.createRadialGradient(sx, sy, rr * 0.2, sx, sy, rr * 2.8); gr.addColorStop(0, 'rgba(255,190,235,0.75)'); gr.addColorStop(1, 'rgba(255,190,235,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(sx, sy, rr * 2.8, 0, TAU); x.fill();
    x.fillStyle = '#FFE4F6'; x.strokeStyle = '#FF8FD0'; x.lineWidth = 2;
    x.beginPath(); x.ellipse(sx, sy, rr * 0.85, rr * 1.1, 0, 0, TAU); x.fill(); x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.arc(sx - rr * 0.3, sy - rr * 0.4, rr * 0.25, 0, TAU); x.fill();
    x.fillStyle = '#FFF3B0'; x.font = "800 11px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('진주알', sx, sy - rr * 1.5);
  } else if (f.sp === 'shell') {
    /* v89: 황금 보물 조개 — 황금 빛무리 + 조개 껍데기 + 진주 */
    const gr = x.createRadialGradient(sx, sy, rr * 0.2, sx, sy, rr * 3.2); gr.addColorStop(0, 'rgba(255,224,102,0.85)'); gr.addColorStop(1, 'rgba(255,224,102,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(sx, sy, rr * 3.2, 0, TAU); x.fill();
    x.fillStyle = '#FFD23A'; x.strokeStyle = '#8A5200'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(sx - rr * 1.05, sy + rr * 0.3); x.arc(sx, sy + rr * 0.3, rr * 1.05, Math.PI, 0); x.closePath(); x.fill(); x.stroke();
    x.strokeStyle = 'rgba(255,248,200,0.85)'; x.lineWidth = 1.3; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(sx, sy + rr * 0.3); x.lineTo(sx + k * rr * 0.36, sy - rr * 0.65); x.stroke(); }
    x.fillStyle = '#FFFDF2'; x.strokeStyle = '#C9962A'; x.lineWidth = 1.4; x.beginPath(); x.arc(sx, sy + rr * 0.12, rr * 0.3, 0, TAU); x.fill(); x.stroke();
    x.fillStyle = '#FFE066'; x.font = "800 11px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('보물 조개!', sx, sy - rr * 1.6);
  } else if (f.sp === 'magnet') {
    /* v103(#55892): 자석 진주 — 청록 빛무리 + 자석 고리 */
    const gr = x.createRadialGradient(sx, sy, rr * 0.2, sx, sy, rr * 3.0); gr.addColorStop(0, 'rgba(127,243,255,0.85)'); gr.addColorStop(1, 'rgba(127,243,255,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(sx, sy, rr * 3.0, 0, TAU); x.fill();
    x.strokeStyle = '#DFFAFF'; x.lineWidth = 2.6; x.beginPath(); x.arc(sx, sy, rr * 0.95, 0, TAU); x.stroke();
    x.strokeStyle = '#7FF3FF'; x.lineWidth = 2; x.beginPath(); x.ellipse(sx, sy, rr * 1.3, rr * 0.45, 0, 0, TAU); x.stroke();
    x.fillStyle = '#DFFAFF'; x.beginPath(); x.arc(sx, sy, rr * 0.58, 0, TAU); x.fill();
    x.fillStyle = '#7FF3FF'; x.font = "800 11px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('자석 진주', sx, sy - rr * 1.7);
  } else if (f.sp === 'shield') {
    /* v103(#55892): 방패 거품 — 초록 거품 + 안쪽 핵 */
    const gr = x.createRadialGradient(sx, sy, rr * 0.3, sx, sy, rr * 3.0); gr.addColorStop(0, 'rgba(140,230,144,0.65)'); gr.addColorStop(1, 'rgba(140,230,144,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(sx, sy, rr * 3.0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(140,230,144,0.30)'; x.strokeStyle = '#8CE690'; x.lineWidth = 2.4; x.beginPath(); x.arc(sx, sy, rr * 1.08, 0, TAU); x.fill(); x.stroke();
    x.fillStyle = '#EAFFF0'; x.beginPath(); x.arc(sx, sy, rr * 0.5, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 1.8; x.beginPath(); x.arc(sx, sy, rr * 0.78, Math.PI * 0.95, Math.PI * 1.55); x.stroke();
    x.fillStyle = '#8CE690'; x.font = "800 11px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('방패 거품', sx, sy - rr * 1.7);
  } else if (f.sp === 'star') {
    /* v103(#55892): 별가사리 — 5각 황금 별 */
    const gr = x.createRadialGradient(sx, sy, rr * 0.2, sx, sy, rr * 3.0); gr.addColorStop(0, 'rgba(255,212,94,0.85)'); gr.addColorStop(1, 'rgba(255,212,94,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(sx, sy, rr * 3.0, 0, TAU); x.fill();
    x.beginPath();
    for (let q = 0; q < 10; q++) { const ang = -Math.PI / 2 + q * Math.PI / 5 + Math.sin(t * 2 + f.phase) * 0.22; const rad = q % 2 ? rr * 0.5 : rr * 1.16; const px = sx + Math.cos(ang) * rad, py = sy + Math.sin(ang) * rad; if (q === 0) x.moveTo(px, py); else x.lineTo(px, py); }
    x.closePath(); x.fillStyle = '#FFD45E'; x.fill(); x.strokeStyle = '#B46A00'; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#FFF3B0'; x.beginPath(); x.arc(sx, sy, rr * 0.25, 0, TAU); x.fill();
    x.fillStyle = '#FFD45E'; x.font = "800 11px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('별가사리 ×2', sx, sy - rr * 1.7);
  } else {
    const gr = x.createRadialGradient(sx, sy, rr * 0.2, sx, sy, rr * 3.0); gr.addColorStop(0, 'rgba(255,214,94,0.8)'); gr.addColorStop(1, 'rgba(255,214,94,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(sx, sy, rr * 3.0, 0, TAU); x.fill();
    const w = rr * 1.9, h = rr * 1.5;
    x.fillStyle = '#B8741A'; V96.rr(x, sx - w / 2, sy - h / 2, w, h, 4); x.fill();
    x.fillStyle = '#FFC83A'; V96.rr(x, sx - w / 2, sy - h / 2, w, h * 0.45, 4); x.fill();
    x.strokeStyle = '#6A3A00'; x.lineWidth = 2; V96.rr(x, sx - w / 2, sy - h / 2, w, h, 4); x.stroke();
    x.fillStyle = '#FFF3B0'; x.beginPath(); x.arc(sx, sy - h * 0.05, rr * 0.22, 0, TAU); x.fill();
    x.fillStyle = '#FFE066'; x.font = "800 11px 'Jalnan', sans-serif"; x.textAlign = 'center'; x.fillText('보물상자!', sx, sy - rr * 1.8);
  }
  x.restore();
}
/* v103(#55892): 토스트 칩 — 화면 상단 배너 아래 중앙에 쌓아 표시 */
function aqDrawToasts(x, G){
  const arr = G.toasts || []; if (!arr.length) return;
  const baseY = 238;
  for (let i = 0; i < arr.length; i++) {
    const q = arr[i]; const u = clamp(q.t / q.dur, 0, 1);
    const al = u > 0.8 ? clamp((1 - u) / 0.2, 0, 1) : Math.min(1, u / 0.08);
    const cy = baseY + i * 34 - (u < 0.1 ? (1 - u / 0.1) * 6 : 0);
    x.save(); x.globalAlpha = al;
    x.font = "800 12.5px 'Jalnan', sans-serif";
    const tw = Math.min(AQW - 28, aqMeasureCached(x, q.text, x.font) + 42);
    const cx = AQW / 2;
    V96.rr(x, cx - tw / 2, cy - 14, tw, 28, 14);
    x.fillStyle = 'rgba(8,32,52,0.86)'; x.fill();
    x.lineWidth = 1.3; x.strokeStyle = q.col || '#7FF3FF'; x.stroke();
    x.beginPath(); x.arc(cx - tw / 2 + 15, cy, 3.6, 0, TAU); x.fillStyle = q.col || '#7FF3FF'; x.fill();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = q.col || '#EAFBFF';
    x.fillText(q.text, cx + 5, cy + 0.5, tw - 30);
    x.restore();
  }
}
function aqDrawHud(x, G){
  /* v59 #2 초슬림 HUD: 캔버스 상단 HUD(레벨·순위표·폭주 바·퀵 칩·부스트 원)를 DOM 초슬림 HUD(v59)가 대체 — 캔버스에는 월드·팝·배너만 */
  if (D.V59 && D.V59.slim) { G.chipRects = []; return; }
  /* ---- 10-1) 내 크기/레벨 게이지 (좌상단) ---- */
  /* v50(#48722): ← 나가기 버튼이 좌상단 고정으로 통일되며 생긴 겹침 — 상단 좌측 패널을 버튼 아래(y=72)로 내린다 */
  const pw = 278, ph = 48, px = 8, py = 72;
  aqGlass(x, px, py, pw, ph, 14, 'rgba(6,28,48,0.66)', 'rgba(150,240,255,0.55)');
  const pim = aqImg(aqPlayerArtOf(G));
  x.save(); x.beginPath(); x.arc(px + 25, py + ph / 2, 17, 0, TAU); x.clip(); x.fillStyle = 'rgba(80,220,255,0.22)'; x.fillRect(px + 4, py + 4, 42, 42);
  if (pim.complete && pim.naturalWidth > 0) x.drawImage(pim, px + 25 - 17, py + ph / 2 - 17, 34, 34); x.restore();
  x.beginPath(); x.arc(px + 25, py + ph / 2, 17, 0, TAU); x.lineWidth = 1.4; x.strokeStyle = 'rgba(150,240,255,0.6)'; x.stroke();
  x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  x.fillStyle = '#EAFBFF'; x.font = "800 15px 'Jalnan', sans-serif"; x.fillText('Lv.' + G.lv + ' ' + aqPlayerSpName(G), px + 48, py + 19);
  x.textAlign = 'right'; x.fillStyle = '#FFE887'; x.font = "800 12px 'Jalnan', sans-serif"; x.fillText(formatAqSize(G.cm), px + pw - 10, py + 19);
  const bx = px + 48, by = py + 26, bw = pw - 58, bh = 13;
  V96.rr(x, bx, by, bw, bh, 6.5); x.fillStyle = 'rgba(255,255,255,0.16)'; x.fill();
  const pct = clamp(G.lv >= G.cfg.goalLv ? 1 : G.xp / aqNeed(G.lv), 0, 1);
  const gr = x.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, '#4fe3ff'); gr.addColorStop(1, '#ffe066');
  V96.rr(x, bx, by, Math.max(7, bw * pct), bh, 6.5); x.fillStyle = gr; x.fill();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = "800 11px 'Jalnan', sans-serif";
  x.lineWidth = 2.5; x.strokeStyle = '#073553';
  x.strokeText('XP ' + G.xp + ' / ' + aqNeed(G.lv), bx + bw / 2, by + bh / 2 + 0.5);
  x.fillText('XP ' + G.xp + ' / ' + aqNeed(G.lv), bx + bw / 2, by + bh / 2 + 0.5);

  /* ---- 10-2) 실시간 전체 순위표 (우상단) — v50: 기본 항상 펼침 + 전체 참여 인원 손가락 스크롤(#48535) ---- */
  const rg = aqRankGeom(G);
  const rk = rg.rk;
  const expanded = aqRanksExpanded(G);
  const tw = 142, th = expanded ? 155 : 48, tx = AQW - tw - 8, ty = 6;
  aqGlass(x, tx, ty, tw, th, 14, 'rgba(6,28,48,0.68)', 'rgba(150,240,255,0.5)');
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFE887';
  x.font = "800 14px 'Jalnan', sans-serif";
  /* v162(#68762·#68772): 기능성 폰트 화살표(위/아래 삼각형 글리프) 금지 — 글자는 순위만 쓰고 셰브론은 캔버스 벡터 스트로크로 그린다 */
  { const _rt = '내 순위  ' + rk.rank + '위'; const _rw = x.measureText ? x.measureText(_rt).width : _rt.length * 8.5;
    const _ry = ty + (expanded ? 14 : 24); const _cx = tx + tw / 2 - 6;
    x.fillText(_rt, _cx, _ry);
    const _ax = _cx + _rw / 2 + 10;
    x.save(); x.strokeStyle = '#FFE887'; x.lineWidth = 2; if ('lineCap' in x) x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath();
    if (expanded) { x.moveTo(_ax - 4.5, _ry + 2.5); x.lineTo(_ax, _ry - 2.5); x.lineTo(_ax + 4.5, _ry + 2.5); }
    else { x.moveTo(_ax - 4.5, _ry - 2.5); x.lineTo(_ax, _ry + 2.5); x.lineTo(_ax + 4.5, _ry - 2.5); }
    x.stroke(); x.restore(); }
  if (expanded) {
    const rowH = rg.rowH, headH = rg.headH, viewH = rg.viewH;
    const list = rk.list;
    G.rankScroll = clamp(G.rankScroll || 0, 0, rg.maxScroll);
    x.save(); x.beginPath(); x.rect(tx + 3, ty + headH - 2, tw - 10, viewH + 3); x.clip();
    for (let i = 0; i < list.length; i++) {
      const e = list[i]; const ry = ty + headH + i * rowH - G.rankScroll;
      if (ry + rowH < ty + headH - 2 || ry > ty + th + 2) continue;
      if (e.isPlayer) { V96.rr(x, tx + 4, ry - 1, tw - 8, 20, 7); x.fillStyle = 'rgba(255,215,80,0.26)'; x.fill(); x.lineWidth = 1.2; x.strokeStyle = 'rgba(255,224,102,0.95)'; x.stroke(); }
      x.beginPath(); x.arc(tx + 16, ry + 8, 8, 0, TAU); x.fillStyle = i === 0 ? '#FFD75E' : i === 1 ? '#D8E4EE' : i === 2 ? '#F0A56A' : 'rgba(255,255,255,0.18)'; x.fill();
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#08202f'; x.font = "800 10px 'Jalnan', sans-serif"; x.fillText(String(i + 1), tx + 16, ry + 9);
      x.textAlign = 'left'; x.fillStyle = e.isPlayer ? '#FFE887' : e.isFriend ? '#B8FFF0' : '#E8F7FF'; x.font = "700 10px 'Jalnan', sans-serif"; x.fillText(e.name, tx + 28, ry + 9, 76);
      x.textAlign = 'right'; x.fillStyle = '#9FE6FF'; x.fillText(formatAqSize(e.cm), tx + tw - 8, ry + 9);
    }
    x.restore();
    /* 목록이 화면보다 길면 얇은 스크롤바 — 손가락으로 아래까지 쓸어 내려 꼴찌 순위까지 보인다 */
    if (rg.maxScroll > 0) {
      const trackH = viewH - 8, barH = Math.max(14, trackH * viewH / (list.length * rowH));
      const barY = ty + headH + 2 + (trackH - barH) * (G.rankScroll / rg.maxScroll);
      V96.rr(x, tx + tw - 7, ty + headH + 2, 3, trackH, 1.5); x.fillStyle = 'rgba(255,255,255,0.16)'; x.fill();
      V96.rr(x, tx + tw - 7, barY, 3, barH, 1.5); x.fillStyle = 'rgba(127,243,255,0.85)'; x.fill();
      x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(180,240,255,0.9)'; x.font = "700 8.5px 'Jalnan', sans-serif";
      x.fillText(list.length + '명', tx + tw - 10, ty + 14);
    }
  }
  /* ---- 10-3) 먹이 폭주 이벤트 타이머 (게이지 아래) ---- */
  const fx = 8, fy = 124, fw = 278, fh = 25;
  aqGlass(x, fx, fy, fw, fh, 12.5, G.frenzy ? 'rgba(122,70,0,0.80)' : 'rgba(6,28,48,0.62)', G.frenzy ? 'rgba(255,224,102,0.95)' : 'rgba(150,240,255,0.45)');
  x.textAlign = 'left'; x.textBaseline = 'middle';
  x.font = "800 11px 'Jalnan', sans-serif";
  if (G.frenzy) {
    x.fillStyle = '#FFE887'; x.fillText('FRENZY! ' + G.fzRemain.toFixed(1) + '초 ×2', fx + 12, fy + 11, 140);
  } else {
    x.fillStyle = '#D8F4FF'; x.fillText('FRENZY 게이지 ' + Math.round(G.fzGauge || 0) + '%', fx + 12, fy + 11, 150);
  }
  x.textAlign = 'right'; x.fillStyle = '#EAFBFF'; x.font = "800 11px 'Jalnan', sans-serif"; x.fillText('생존 ' + aqFmtElapsed(G.t), fx + fw - 12, fy + 11, 76);
  /* v55(#43309): 챕터 바이옴 표시 (5스테이지마다 물빛·안개·조명 로테이션) — 폭주 중엔 폭주 문구가 넓어서 생략 */
  if (!G.frenzy) { const bi = aqBiomeIdx(G.stage); x.textAlign = 'center'; x.fillStyle = '#9FE6FF'; x.font = "800 10px 'Jalnan', sans-serif"; x.fillText((1 + bi) + '장 ' + AQ_BIOME_SHORT[bi], fx + fw / 2, fy + 11, 96); }
  /* 진행 스트립 */
  const spW = fw - 24, spX = fx + 12, spY = fy + fh - 7, spH = 3.5;
  V96.rr(x, spX, spY, spW, spH, 2); x.fillStyle = 'rgba(255,255,255,0.16)'; x.fill();
  const frac = G.frenzy ? (G.fzRemain / AQ_FRENZY_DUR) : clamp((G.fzGauge || 0) / 100, 0, 1);
  V96.rr(x, spX, spY, Math.max(3, spW * frac), spH, 2); x.fillStyle = G.frenzy ? '#FFD75E' : '#6fe3ff'; x.fill();

  /* ---- 10-4) +부스트 버튼 (우하단) ---- */
  const b = aqBoostCircle();
  const ready = G.boostCd <= 0;
  x.save();
  x.beginPath(); x.arc(b.x, b.y, b.r, 0, TAU); x.fillStyle = G.boostT > 0 ? 'rgba(80,230,255,0.5)' : (ready ? 'rgba(10,52,80,0.78)' : 'rgba(10,34,52,0.72)'); x.fill();
  x.lineWidth = 2.2; x.strokeStyle = ready ? 'rgba(127,243,255,0.95)' : 'rgba(150,200,220,0.5)'; x.stroke();
  /* 쿨타임/스태미나 링 — 대시 중엔 남은 대시 시간, 쿨다운 중엔 회복 진행, 준비되면 가득 찬 링 */
  { const _bv = aqBoostView(G); const ringF = G.boostT > 0 ? (_bv.t / _bv.tMax) : (ready ? 1 : 1 - G.boostCd / AQ_BOOST_RECHARGE);
    x.beginPath(); x.arc(b.x, b.y, b.r - 5, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(ringF, 0.02, 1)); x.lineWidth = 4.5; x.strokeStyle = G.boostT > 0 ? '#FFE066' : (ready ? '#7FF3FF' : '#FFD75E'); x.lineCap = 'round'; x.stroke(); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = ready ? '#EAFBFF' : 'rgba(220,240,250,0.75)'; x.font = "800 12.5px 'Jalnan', sans-serif"; x.fillText('+부스트', b.x, b.y - 5);
  x.font = "800 10px 'Jalnan', sans-serif"; x.fillStyle = G.boostT > 0 ? '#062338' : (ready ? '#7FF3FF' : '#FFD75E');
  x.fillText(G.boostT > 0 ? '대시!!' : (ready ? 'READY' : G.boostCd.toFixed(1) + 's'), b.x, b.y + 11);
  x.restore();
  /* 피버 게이지 (부스트 왼쪽) */
  if (G.feverT > 0) {
    const fw2 = 96, fx2 = Math.min(AQW - fw2 - 8, b.x + b.r + 8), fy2 = b.y - 14;
    aqGlass(x, fx2, fy2, fw2, 28, 14, 'rgba(122,86,0,0.82)', 'rgba(255,224,102,0.95)');
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFE887'; x.font = "800 11px 'Jalnan', sans-serif"; x.fillText('피버 ' + G.feverT.toFixed(1) + 's', fx2 + fw2 / 2, fy2 + 10);
    V96.rr(x, fx2 + 10, fy2 + 19, fw2 - 20, 4, 2); x.fillStyle = 'rgba(255,255,255,0.2)'; x.fill();
    V96.rr(x, fx2 + 10, fy2 + 19, Math.max(3, (fw2 - 20) * G.feverT / 5), 4, 2); x.fillStyle = '#FFD75E'; x.fill();
  }
  /* ---- 10-5) v44: 인게임 퀵 칩 — 성장 · 속도 · XP 배율 (코인으로 강화, 탭하면 즉시 적용) ---- */
  G.chipRects = [];
  { const keys = [['growth', '성장', '#7FF3FF'], ['speed', '속도', '#8CE690'], ['xpMul', 'XP×', '#FFD45E']];
    /* v44: 하단은 ← 나가기·친구 방 DOM 버튼과 겹치므로 폭주 바 바로 아래(좌상단)로 이동 */
    /* v47: 실기기 가독성 소폭 상향 — 라벨 11px · 비용 10.5px · 효과 10px · 칩 높이 52 · 더 또렷한 색 */
    const cy2 = 154, cw = 89, ch2 = 52;
    V96.rr(x, 8, cy2 + ch2 + 6, 110, 22, 11); x.fillStyle = 'rgba(6,28,48,0.78)'; x.fill(); x.lineWidth = 1; x.strokeStyle = 'rgba(255,215,94,0.65)'; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFE887'; x.font = "800 11.5px 'Jalnan', sans-serif"; x.fillText('코인 ' + (G.coins || 0), 8 + 55, cy2 + ch2 + 17.5);
    for (let i = 0; i < 3; i++) {
      const k = keys[i][0]; const lv = G.statLv[k] || 0; const cost = aqStatCost(lv); const cx2 = 8 + i * (cw + 5);
      const can = (G.coins || 0) >= cost;
      aqGlass(x, cx2, cy2, cw, ch2, 12, can ? 'rgba(8,46,62,0.86)' : 'rgba(8,28,46,0.80)', can ? keys[i][2] : 'rgba(150,200,220,0.42)');
      x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = keys[i][2]; x.font = "800 11px 'Jalnan', sans-serif"; x.fillText(keys[i][1] + ' Lv.' + lv, cx2 + 8, cy2 + 17, cw - 44);
      x.fillStyle = can ? '#FFE887' : 'rgba(232,244,252,0.84)'; x.font = "800 10.5px 'Jalnan', sans-serif"; x.fillText('코인 ' + cost + ' ↑', cx2 + 8, cy2 + 35, cw - 16);
      x.textAlign = 'right'; x.fillStyle = '#F4FBFF'; x.font = "800 10px 'Jalnan', sans-serif";
      const eff = k === 'growth' ? '+' + (lv * 10) + '%' : k === 'speed' ? '+' + (lv * 7) + '%' : '+' + (lv * 15) + '%';
      x.fillText(eff, cx2 + cw - 6, cy2 + 17, 38);
      G.chipRects.push({ x: cx2, y: cy2, w: cw, h: ch2, key: k });
    } }
  /* ---- 10-6) v46(#47234): 알 부화 버프 활성 칩 · 착용 희귀 스킨 ---- */
  { const eb = G.eggBuf || {}; const names = { speed: '질풍', growth: '성장', xp: 'XP×2' }; const cols = { speed: '#7FF3FF', growth: '#8CE690', xp: '#FFD45E' };
    let bx2 = 8; const by2 = 242; /* v55: 퀵 칩(154~206)·코인 칩(212~234) 아래로 — 칩 겹침 제거 */
    for (const k of ['speed', 'growth', 'xp']) {
      if (!(eb[k] > 0)) continue;
      const label = names[k] + ' ' + eb[k].toFixed(1) + 's'; x.font = "800 10.5px 'Jalnan', sans-serif";
      const wv = Math.min(120, x.measureText(label).width + 18);
      aqGlass(x, bx2, by2, wv, 21, 10.5, 'rgba(8,40,58,0.82)', cols[k]);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = cols[k]; x.font = "800 10.5px 'Jalnan', sans-serif"; x.fillText(label, bx2 + wv / 2, by2 + 11, wv - 8);
      bx2 += wv + 5;
    }
    if (G.aquaSkin && aqCollNorm(G.aquaSkin)) {
      const _cpx = aqCollParse(G.aquaSkin); const _spx = AQ_FISH_SPECIES[_cpx.fishId]; const _vdx = AQ_VARIANTS[_cpx.variant] || AQ_VARIANTS.common;
      const sd = { ko: AQ_VARIANTS[_cpx.variant].prefix + _spx.ko + ' · ' + _vdx.ko, col: _vdx.ring || '#7FF3FF' }; const label = sd.ko;
      x.font = "800 10.5px 'Jalnan', sans-serif"; const wv = Math.min(136, x.measureText(label).width + 30);
      aqGlass(x, bx2, by2, wv, 21, 10.5, 'rgba(8,40,58,0.82)', sd.col);
      x.beginPath(); x.arc(bx2 + 12, by2 + 10.5, 4, 0, TAU); x.fillStyle = sd.col; x.fill();
      x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = sd.col; x.font = "800 10.5px 'Jalnan', sans-serif"; x.fillText(label, bx2 + 20, by2 + 11, wv - 24);
    } }
  /* 조작 힌트 (좌하단) — v47: 10.5px · 더 또렷한 글자 */
  x.save(); V96.rr(x, 10, AQH - 32, 196, 24, 12); x.fillStyle = 'rgba(6,28,48,0.68)'; x.fill(); x.lineWidth = 1; x.strokeStyle = 'rgba(150,240,255,0.45)'; x.stroke();
  x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = "800 10.5px 'Jalnan', sans-serif"; x.fillStyle = '#F2FCFF';
  x.fillText('드래그로 이동 · 위 버튼으로 강화', 20, AQH - 19.5, 178); x.restore();
}

/* ================================================================ 4-b) v107: 3D 아쿠아 전용 실시간 8인 방 (WSS · cpl-v1/aqua/N — 광장 로비 cpl-v1/pub/N 과 완전 분리!)
   · 입장하면 공정하게 Lv.1 · 33cm 시작, 8명이 차면 aqua/2 · aqua/3 … 자동 생성
   · 같은 방 실제 친구가 바다 안에 3D 물고기 + 실제 크기(cm) + 이름표로 함께 보인다
   · 작은 친구는 초록(먹기) / 큰 친구는 빨강(위협) — 봇이 빈자리를 채워 10마리 유지, 친구 입장 시 봇 1마리 양보 */
function aqMeName(){
  let n = ''; try { n = (D.playerName ? D.playerName() : '') || ''; } catch (e) {}
  return (n || '나').slice(0, 10);
}
function aqFriendEff(fr){ return aqEffOf((fr && fr.size) || 26, aqVisKof((fr && fr.art) || 'clown', 1) || 1); }
function aqFriendCm(fr){ if (!fr) return 0; if (fr.cm > 0) return fr.cm | 0; return aqCmOf(aqFriendEff(fr)); }
function aqFriendsList(){ try { return V106.aquaRoom ? V106.aquaRoom.list() : []; } catch (e) { return []; } }
const AQR = V106.aquaRoom = {
  _wrapped: false, _auto: false, _st: 0, _uiT: 0, _idx: 1, _on: false, _prof: null,
  api(){ try { return (window.CPL_WSS_MP && window.CPL_WSS_MP.aqua) ? window.CPL_WSS_MP.aqua : null; } catch (e) { return null; } },
  mp(){ return W.multiplayer || null; },
  _wrap(){
    if (AQR._wrapped) return;
    const A = AQR.api(); if (!A) return;
    AQR._wrapped = true;
    try { A.onEaten((byId, byName, byCm) => { AQR.onEaten(byId, byName, byCm); }); } catch (e) {}
    try { A.onMoved((idx) => { AQR._idx = idx; try { UI.toast('아쿠아 ' + idx + '번 방으로 자동 이동! (8명 정원)', 'good'); } catch (e) {} }); } catch (e) {}
  },
  autoJoin(idx){
    AQR._wrap();
    AQR._idx = Math.max(1, Math.min(24, (idx | 0) || AQR._idx || 1));
    /* 광장 로비(cpl-v1/pub/N)에서 이탈 → 3D 아쿠아 전용 방(cpl-v1/aqua/N)으로 완전 분리 */
    const MP = AQR.mp(); if (MP && MP.reset) { try { MP.reset(); } catch (e) {} }
    const A = AQR.api();
    if (!A) { AQR._auto = false; AQR._on = false; AQR.syncUi(); return { ok: false, reason: 'unavailable' }; }
    const r = A.join(AQR._idx) || {};
    AQR._auto = true; AQR._on = true;
    AQR.syncUi();
    return r;
  },
  /* 게임 종료(먹힘·나가기 정산) — 방에서 빠지고 상대 화면에서 내 물고기가 즉시 사라진다 */
  endRun(){
    const A = AQR.api(); if (A && AQR._on) { try { A.leave(); } catch (e) {} }
    AQR._on = false; AQR.syncUi();
  },
  /* 아쿠아 화면을 완전히 나갈 때 — 아쿠아 방을 떠나 광장 로비로 복귀 */
  leaveAuto(){
    const A = AQR.api(); if (A) { try { A.leave(); } catch (e) {} }
    AQR._auto = false; AQR._on = false;
    const MP = AQR.mp(); if (MP && MP.autoStart) { try { MP._autoHold = false; MP.autoStart(); } catch (e) {} }
    AQR.syncUi();
  },
  /* 방 나가기(버튼) — 광장 로비로 돌아가지 않고 이 판을 혼자(봇 9마리) 즐긴다 */
  leaveRoom(){
    const A = AQR.api(); if (A) { try { A.leave(); } catch (e) {} }
    AQR._auto = false; AQR._on = false; AQR.syncUi();
  },
  moveRoom(idx){ return AQR.autoJoin(idx || ((AQR._idx || 1) % 8 + 1)); },
  reportEat(targetId, name, cm){ const A = AQR.api(); if (!A) return false; try { return A.eat(targetId, name, cm); } catch (e) { return false; } },
  onEaten(byId, byName, byCm){
    const G = AQ.G; if (!G || !G.active || G.over || G._eggPaused || aqEggIsOpen()) return;
    if (G.protectT > 0) return;
    if (byCm && G.cm >= byCm) return;                 /* 검증: 상대가 나보다 커야만 먹는다 */
    G.endReason = 'eaten:' + (byName || '친구');
    G.shake = 0.55; G.flash = 1.0; const p = G.p; p.bumpT = 0.9;
    const scp = aqScreen(G, p.x, p.y);
    aqPop(G, { x: clamp(scp[0], 60, AQW - 60), y: Math.max(70, scp[1] - 30), text: (byName || '친구') + '에게 삼켜졌다!', c: '#FFB4A8', dur: 1.2, size: 16 });
    aqBoom(G, AQW / 2, AQH * 0.5, { intensity: 2.0, text: '', color: '#FF7A5A', sound: 'err', spread: 1.3 });
    try { V96.sfx('err'); V96.haptic && V96.haptic([24, 40, 24]); } catch (e) {}
    aqLose(G);
  },
  tick(G, dt){
    if (!AQR._auto) return;
    const A = AQR.api(); if (!A) return;
    AQR._wrap();
    /* 내 상태 프로필 — 어댑터가 10Hz 로 cpl-v1/aqua/N 에 발신 */
    if (!AQR._prof) AQR._prof = () => { const g = AQ.G; if (!g) return null; return { name: g.meName || aqMeName(), lv: g.lv, sz: g.size, cm: g.cm, art: aqPlayerArtOf(g), x: g.p.x, y: g.p.y, vx: g.p.vx, vy: g.p.vy, dead: g.over ? 1 : 0 }; };
    A.setProfile(AQR._prof);
    /* v134: 매 프레임 봇 수 동기화 — WSS 실제 친구가 들어오면 그 프레임에 바로 봇을 양보(스로틀 0)
       · 내 1 + 실제 유저 + 나머지 봇 = 10 유지. 봇 보충(친구 퇴장)만 내부 0.9초 스로틀 */
    try { aqSyncBots(G); } catch (e) {}
    AQR._st += dt;
    if (AQR._st >= 0.5) { AQR._st = 0; AQR.syncUi(); }
  },
  list(){
    if (!AQR._auto) return [];
    const A = AQR.api(); if (!A) return [];
    const G = AQ.G; const pCm = G ? G.cm : 0;
    const out = []; const arr = A.list() || [];
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i]; if (!p || p.dead) continue;
      const size = +p.sz || 26; const art = p.art || 'clown';
      const cm = (p.cm > 0) ? (p.cm | 0) : aqCmOf(aqEffOf(size, aqVisKof(art, 1) || 1));
      out.push({ id: p.id, name: p.name || '친구', lv: p.lv || 1, size: size, cm: cm, art: art, x: +p.x || 0, y: +p.y || 0, vx: +p.vx || 0, vy: +p.vy || 0, last: 1, rel: cm < pCm ? 'eat' : (cm > pCm ? 'danger' : 'equal') });
    }
    return out;
  },
  status(){
    const A = AQR.api();
    if (!A) return { available: false, on: false, idx: AQR._idx || 1, topic: null, max: 8, count: 0, n: 0, code: 'AQUA' + (AQR._idx || 1), status: 'unavailable', peers: [] };
    const s = A.status();
    return { available: true, on: !!s.on, idx: s.idx || 1, topic: s.topic || null, max: 8, count: s.count || 0, n: Math.max(0, (s.count || 1) - 1), code: 'AQUA' + (s.idx || 1), status: s.on ? 'joined' : 'solo', peers: s.peers || [] };
  },
  syncUi(){
    const btn = document.getElementById('aquaRoomBtn'); if (!btn) return;
    const st = AQR.status(); const lbl = btn.querySelector('span');
    let txt;
    if (st.on) txt = '아쿠아 ' + st.idx + '번 · ' + st.count + '/8명';
    else if (st.available) txt = '아쿠아 ' + st.idx + '번 · 연결 중…';
    else txt = '아쿠아 · 혼자 놀이';
    if (lbl && lbl.textContent !== txt) lbl.textContent = txt;
    btn.classList.toggle('on', !!st.on);
    const codeEl = document.getElementById('aqrCode'); if (codeEl) { const ct = st.on ? ('아쿠아 ' + st.idx + '번') : '—'; if (codeEl.textContent !== ct) codeEl.textContent = ct; }
    const se = document.getElementById('aqrStatus');
    if (se) {
      const t = !st.available ? 'WSS 연결 준비 중… 혼자여도 봇 9마리와 함께 즐겨요' : st.on
        ? ('아쿠아 ' + st.idx + '번 방 · ' + st.count + '/8명 (봇 ' + Math.max(0, 9 - (st.count - 1)) + '마리) · 8명이 차면 다음 번호 방이 자동으로 열려요')
        : '방 연결 중… 잠시만 기다려 주세요';
      if (se.textContent !== t) se.textContent = t;
    }
    const lv = document.getElementById('aqrLeave'); if (lv) lv.style.display = st.on ? '' : 'none';
  }
};
/* v107: 방 친구 수에 맞춰 봇 수를 조정 — 나 + 친구 + 봇 = 10마리 (친구 입장 시 봇 1마리씩 양보) */
function aqDesiredBots(G){ const frs = aqFriendsList(); return clamp(10 - 1 - frs.length, 1, 9); }
function aqCountBots(G){ let n = 0; for (let i = 0; i < G.rivals.length; i++) { const r = G.rivals[i]; if (r && !r.intruder) n++; } return n; }
function aqSyncBots(G, immediate){
  if (!G || G.over) return 0;
  const want = aqDesiredBots(G), have = aqCountBots(G); if (have === want) return 0;
  const now = performance.now();
  /* v134: 실제 WSS 친구 입장 → 봇 즉시 제외(스로틀 없음). 봇 보충(친구 퇴장)만 0.9초 스로틀 */
  if (have < want && !immediate && G._botSyncAt && now - G._botSyncAt < 900) return 0;
  G._botSyncAt = now;
  let n = 0;
  if (have > want) {
    for (let i = G.rivals.length - 1; i >= 0 && aqCountBots(G) > want; i--) { const r = G.rivals[i]; if (r && !r.intruder) { G.rivals.splice(i, 1); n++; } }
  } else if (have < want) {
    while (aqCountBots(G) < want) { G._botSeq = Math.max(G._botSeq || 0, G.rivals.length) + 1; G.rivals.push(aqSpawnRival(G, G._botSeq)); n++; }
  }
  return n;
}
/* ================================================================ v151(#66532·#66542): 알까기 뽑기대·3단계 부화 연출·합치기 탭 CSS — JS <style> 1장에 함께 주입(파일 무접촉)
   평면 라인원 0 — 반지름 50% 테두리 원을 쓰지 않고, 라디얼 글로우·원뿔 빛살(conic-gradient 마스크)·파편(clip-path)로만 만든다. */
const AQ_V151_EGG_CSS = [
  /* 탭 4개: 알까기 · 내 물고기 · 합치기 · 랭킹 */
  'html body #aquaEggModal .aeg-tabs { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; }',
  'html body #aquaEggModal .aeg-tab { padding: 0 1px !important; font-size: 10.5px !important; gap: 2px !important; }',
  'html body #aquaEggModal .aeg-tab img { width: 15px !important; height: 15px !important; }',
  /* 뽑기대 무대 */
  'html body #aquaEggModal .aeg-stage { position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; margin: 4px 0 6px; padding: 10px 10px 8px; border-radius: 20px; background: radial-gradient(120% 100% at 50% 0%, #DDF9F2 0%, #F2FBF8 52%, #FFFFFF 100%); box-shadow: inset 0 -3px 0 rgba(13,122,112,.08); overflow: hidden; }',
  'html body #aquaEggModal .aeg-stage::before { content: ""; position: absolute; left: 50%; top: 44px; width: 176px; height: 176px; transform: translateX(-50%); border-radius: 999px; background: radial-gradient(closest-side, rgba(64,224,208,.55) 0%, rgba(64,224,208,.22) 42%, rgba(64,224,208,0) 74%); animation: aegV151Glow 2.2s ease-in-out infinite; pointer-events: none; }',
  'html body #aquaEggModal .aeg-stage[data-tier="volcano"]::before, html body #aquaEggModal .aeg-stage[data-tier="gold"]::before, html body #aquaEggModal .aeg-stage[data-tier="rainbow"]::before { background: radial-gradient(closest-side, rgba(255,196,84,.6) 0%, rgba(255,196,84,.22) 42%, rgba(255,196,84,0) 74%); }',
  'html body #aquaEggModal .aeg-capsule { position: relative; z-index: 1; width: 104px; height: 104px; display: flex; align-items: center; justify-content: center; }',
  'html body #aquaEggModal .aeg-capsule-egg { width: 88px; height: 88px; display: flex; align-items: center; justify-content: center; animation: aegV151Float 2.4s ease-in-out infinite; filter: drop-shadow(0 10px 12px rgba(8,60,52,.24)); }',
  'html body #aquaEggModal .aeg-capsule-egg img { width: 88px; height: 88px; object-fit: contain; display: block; }',
  'html body #aquaEggModal .aeg-capsule-shine { position: absolute; left: 50%; top: -14px; width: 18px; height: 132px; margin-left: -40px; background: linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,.9) 50%, rgba(255,255,255,0) 100%); transform: rotate(22deg); opacity: 0; animation: aegV151Shine 2.8s ease-in-out infinite; pointer-events: none; }',
  'html body #aquaEggModal .aeg-spark { position: absolute; z-index: 1; width: 11px; height: 11px; background: #FFE27A; clip-path: polygon(50% 0%, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0% 50%, 38% 38%); animation: aegV151Spark 1.5s ease-in-out infinite; pointer-events: none; }',
  'html body #aquaEggModal .aeg-spark.k0 { left: 22%; top: 26%; }',
  'html body #aquaEggModal .aeg-spark.k1 { left: 76%; top: 20%; width: 8px; height: 8px; background: #8FF3E6; animation-delay: .35s; }',
  'html body #aquaEggModal .aeg-spark.k2 { left: 68%; top: 58%; animation-delay: .7s; }',
  'html body #aquaEggModal .aeg-spark.k3 { left: 28%; top: 56%; width: 8px; height: 8px; background: #8FF3E6; animation-delay: 1.05s; }',
  'html body #aquaEggModal .aeg-stage-name { position: relative; z-index: 1; font-size: 15px; font-weight: 900; color: #0B3B34; line-height: 1.2; }',
  'html body #aquaEggModal .aeg-odds { position: relative; z-index: 1; display: block; max-width: 100%; font-size: 10.5px; font-weight: 900; color: #0E5C53; line-height: 1.35; padding: 2px 9px; border-radius: 999px; background: rgba(255,255,255,.86); white-space: nowrap; }',
  'html body #aquaEggModal .aeg-stage-cost { position: relative; z-index: 1; font-style: normal; font-size: 11px; font-weight: 900; color: #B4520A; line-height: 1.2; }',
  /* 등급 칩 4×2 (카드 목록 → 컴팩트 캡슐 칩) */
  'html body #aquaEggModal .aeg-grid { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; gap: 4px !important; }',
  'html body #aquaEggModal .aeg-tier { padding: 4px 2px 5px !important; gap: 1px !important; border-radius: 12px !important; align-items: center !important; box-shadow: 0 2px 0 rgba(24,44,42,.10) !important; }',
  'html body #aquaEggModal .aeg-tier small { display: none !important; }',
  'html body #aquaEggModal .aeg-tier .aeg-egg { width: 26px !important; height: 26px !important; margin: 0 auto !important; }',
  'html body #aquaEggModal .aeg-tier .aeg-egg img { width: 26px !important; height: 26px !important; }',
  'html body #aquaEggModal .aeg-tier b { font-size: 10.5px !important; line-height: 1.15 !important; white-space: nowrap !important; letter-spacing: -0.02em; }',
  'html body #aquaEggModal .aeg-tier em.price { height: 17px !important; padding: 0 6px !important; font-size: 9.5px !important; }',
  'html body #aquaEggModal .aeg-tier.on { box-shadow: 0 0 0 2px #0D7A70 inset, 0 2px 0 #0D7A70 !important; }',
  'html body #aquaEggModal .aeg-actions .aeg-hatch { background: linear-gradient(180deg, #12A092 0%, #0D7A70 100%) !important; }',
  /* 부화 연출 3단계 — ① 흔들림+금 ② 섬광·빛살·파편 ③ 결과 */
  'html body #aquaEggModal .aeg-play { background: radial-gradient(120% 80% at 50% 20%, #FFFFFF 0%, #F4FBF9 42%, #FAF8F4 100%) !important; }',
  'html body #aquaEggModal .aeg-play > .aeg-play-eggs, html body #aquaEggModal .aeg-play > .aeg-play-msg, html body #aquaEggModal .aeg-play > .aeg-play-res, html body #aquaEggModal .aeg-play > .aeg-play-ok { position: relative; z-index: 2; }',
  'html body #aquaEggModal .aeg-skip { z-index: 5 !important; }',
  'html body #aquaEggModal .aeg-fx { position: absolute !important; inset: 0 !important; z-index: 4 !important; pointer-events: none; overflow: hidden; }',
  'html body #aquaEggModal .aeg-flash { position: absolute; left: 50%; top: 42%; width: 360px; height: 360px; margin: -180px 0 0 -180px; background: radial-gradient(closest-side, #FFFFFF 0%, #FFF7C2 34%, rgba(255,226,122,0) 72%); opacity: 0; }',
  'html body #aquaEggModal .aeg-rays { position: absolute; left: 50%; top: 42%; width: 420px; height: 420px; margin: -210px 0 0 -210px; background: repeating-conic-gradient(from 0deg, rgba(255,214,92,.9) 0deg 7deg, rgba(255,214,92,0) 7deg 22deg); -webkit-mask-image: radial-gradient(closest-side, transparent 16%, #000 38%, transparent 74%); mask-image: radial-gradient(closest-side, transparent 16%, #000 38%, transparent 74%); opacity: 0; }',
  'html body #aquaEggModal .aeg-shards { position: absolute; left: 50%; top: 42%; width: 0; height: 0; display: block; }',
  'html body #aquaEggModal .aeg-shards i { position: absolute; left: -6px; top: -6px; width: 12px; height: 14px; background: linear-gradient(135deg, #FFF8D6 0%, #FFE27A 50%, #F2A53C 100%); clip-path: polygon(50% 0%, 100% 58%, 64% 100%, 0% 72%, 20% 22%); opacity: 0; }',
  'html body #aquaEggModal .aeg-shards i:nth-child(3n+1) { background: linear-gradient(135deg, #FFFFFF 0%, #9FF3E6 55%, #2FBEAE 100%); }',
  'html body #aquaEggModal .aeg-shards i:nth-child(3n+2) { background: linear-gradient(135deg, #FFF6CF 0%, #FFD76A 52%, #E9A93A 100%); }',
  'html body #aquaEggModal .aeg-play[data-stage="burst"] .aeg-flash { animation: aegV151Flash .42s ease-out both; }',
  'html body #aquaEggModal .aeg-play[data-stage="burst"] .aeg-rays { animation: aegV151Rays .5s ease-out both; }',
  'html body #aquaEggModal .aeg-play[data-stage="burst"] .aeg-shards i { animation: aegV151Shard .44s cubic-bezier(.2,.7,.3,1) both; animation-delay: calc(var(--d, 0) * 18ms); }',
  'html body #aquaEggModal .aeg-play[data-stage="burst"] .aeg-play-eggs { opacity: 0; transform: scale(1.1); transition: opacity .1s ease, transform .22s ease; }',
  'html body #aquaEggModal .aeg-play-egg { position: relative; }',
  'html body #aquaEggModal .aeg-play-egg.big { width: 122px; height: 122px; }',
  'html body #aquaEggModal .aeg-play-egg.big img { width: 122px; height: 122px; animation: aegV151Shake .32s ease-in-out infinite; transform-origin: 50% 88%; }',
  'html body #aquaEggModal .aeg-play-egg:not(.big) img { animation: aegV151Shake .32s ease-in-out infinite; transform-origin: 50% 88%; }',
  'html body #aquaEggModal .aeg-crack { position: absolute; left: 50%; top: 18%; width: 42px; height: 64%; transform: translateX(-50%); background: #1E3A36; clip-path: polygon(48% 0%, 58% 18%, 42% 32%, 60% 50%, 44% 66%, 56% 82%, 48% 100%, 62% 80%, 50% 64%, 66% 48%, 48% 30%, 62% 16%); opacity: 0; animation: aegV151Crack .55s ease-in-out .22s forwards; pointer-events: none; }',
  'html body #aquaEggModal .aeg-play-egg.big .aeg-crack { width: 58px; }',
  /* v162(#68813): 번쩍 피크(0.126s) 순간 물고기 등장 → 반짝 여운 0.75s → 결과 카드 — CSS 타임라인이 JS 타이머(126ms·876ms)와 1:1 */
  'html body #aquaEggModal .aeg-play-fish { position: absolute !important; inset: 0 !important; z-index: 3 !important; display: none; align-items: center; justify-content: center; flex-wrap: wrap; align-content: center; gap: 8px; padding: 0 22px; pointer-events: none; }',
  'html body #aquaEggModal .aeg-play[data-stage="burst"] .aeg-play-fish { display: flex; }',
  'html body #aquaEggModal .aeg-play[data-stage="burst"] > .aeg-play-msg { opacity: 0 !important; visibility: hidden !important; }',
  'html body #aquaEggModal .aeg-pf { position: relative; display: flex; align-items: center; justify-content: center; width: 62px; height: 62px; opacity: 0; }',
  'html body #aquaEggModal .aeg-pf.big { width: 122px; height: 122px; }',
  'html body #aquaEggModal .aeg-pf img { width: 100%; height: 100%; object-fit: contain; display: block; filter: drop-shadow(0 0 9px rgba(255,226,122,.92)) drop-shadow(0 6px 10px rgba(8,60,52,.22)); }',
  'html body #aquaEggModal .aeg-play[data-stage="burst"] .aeg-pf { animation: aegV162FishPop .34s cubic-bezier(.2,.9,.3,1.2) .126s both; }',
  'html body #aquaEggModal .aeg-play[data-stage="burst"] .aeg-pf::before { content: ""; position: absolute; left: 50%; top: 50%; width: 112px; height: 112px; margin: -56px 0 0 -56px; border-radius: 999px; background: radial-gradient(closest-side, rgba(255,244,176,.88) 0%, rgba(255,226,122,.34) 46%, rgba(255,226,122,0) 76%); opacity: 0; z-index: -1; animation: aegV162FishHalo .75s ease-out .126s both; pointer-events: none; }',
  'html body #aquaEggModal .aeg-play[data-stage="burst"] .aeg-pf.big::before { width: 200px; height: 200px; margin: -100px 0 0 -100px; }',
  'html body #aquaEggModal .aeg-play[data-stage="burst"] .aeg-pf::after { content: ""; position: absolute; right: -2px; top: -2px; width: 16px; height: 16px; background: #FFE27A; clip-path: polygon(50% 0%, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0% 50%, 38% 38%); opacity: 0; animation: aegV162FishTwinkle .75s ease-in-out .126s both; pointer-events: none; }',
  'html body #aquaEggModal .aeg-play[data-stage="burst"] .aeg-pf.big::after { right: 2px; top: 2px; width: 22px; height: 22px; }',
  '@keyframes aegV162FishPop { 0% { opacity: 0; transform: scale(.32) rotate(-8deg); } 55% { opacity: 1; transform: scale(1.14) rotate(2deg); } 100% { opacity: 1; transform: scale(1) rotate(0deg); } }',
  '@keyframes aegV162FishHalo { 0% { opacity: 0; transform: scale(.45); } 16% { opacity: 1; transform: scale(1); } 62% { opacity: .72; transform: scale(1.08); } 100% { opacity: 0; transform: scale(1.28); } }',
  '@keyframes aegV162FishTwinkle { 0% { opacity: 0; transform: scale(.3) rotate(0deg); } 18% { opacity: 1; transform: scale(1.15) rotate(28deg); } 52% { opacity: .5; transform: scale(.78) rotate(80deg); } 100% { opacity: 0; transform: scale(.35) rotate(150deg); } }',
  /* 결과 카드 — 등급 배지·NEW!·중복 +1 */
  'html body #aquaEggModal .aeg-rc-th { position: relative; flex: 0 0 auto; display: flex; align-items: center; justify-content: center; }',
  'html body #aquaEggModal .aeg-rc-th .aeg-grade { position: absolute; left: 50%; bottom: -7px; transform: translateX(-50%); font-style: normal; font-size: 9.5px; font-weight: 900; color: #FFFFFF; line-height: 1.3; padding: 1px 7px; border-radius: 999px; white-space: nowrap; box-shadow: 0 2px 4px rgba(10,24,36,.24); }',
  'html body #aquaEggModal .aeg-rc.single .aeg-rc-th .aeg-grade { font-size: 11px; padding: 2px 9px; bottom: -8px; }',
  'html body #aquaEggModal .aeg-rc.merged { background: linear-gradient(180deg, #FFF9E8 0%, #FFFFFF 100%); border-color: #E8B84A; }',
  'html body #aquaEggModal .aeg-rc .nw.new { display: inline-block; animation: aegV151NewPop .6s cubic-bezier(.2,.9,.3,1.2) both; transform-origin: 0 50%; }',
  'html body #aquaEggModal .aeg-rc.new { box-shadow: 0 0 0 2px rgba(232,184,74,.45) inset; }',
  /* 합치기 탭 */
  'html body #aquaEggModal .aeg-mhead { display: flex; flex-direction: column; gap: 2px; margin: 4px 0 6px; }',
  'html body #aquaEggModal .aeg-mhead b { font-size: 14px; font-weight: 900; color: #0D7A70; line-height: 1.25; }',
  'html body #aquaEggModal .aeg-mhead span { font-size: 11px; font-weight: 800; color: #5C6B68; line-height: 1.35; word-break: keep-all; }',
  'html body #aquaEggModal .aeg-mgrades { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; margin-bottom: 6px; }',
  'html body #aquaEggModal .aeg-mgrade { display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 4px 2px; border-radius: 12px; background: #F1F6F5; font-style: normal; }',
  'html body #aquaEggModal .aeg-mgrade em { font-style: normal; font-size: 10.5px; font-weight: 900; color: var(--gc, #1E5B52); line-height: 1.25; }',
  'html body #aquaEggModal .aeg-mgrade b { font-size: 12px; font-weight: 900; color: #1E5B52; font-variant-numeric: tabular-nums; line-height: 1.2; }',
  'html body #aquaEggModal .aeg-mgrade.full { background: #E3FBF5; box-shadow: inset 0 0 0 1.5px #0D7A70; }',
  'html body #aquaEggModal .aeg-mslots { display: flex; align-items: center; gap: 4px; margin: 2px 0 4px; }',
  'html body #aquaEggModal .aeg-mslot { flex: 0 0 40px; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; border-radius: 12px; background: #F1F6F5; border: 1.5px dashed rgba(30,91,82,.24); font-size: 15px; font-weight: 900; color: #8A9693; box-sizing: border-box; }',
  'html body #aquaEggModal .aeg-mslot.on { background: #FFFFFF; border: 1.5px solid #0D7A70; }',
  'html body #aquaEggModal .aeg-mslot img { width: 32px; height: 32px; object-fit: contain; display: block; }',
  'html body #aquaEggModal .aeg-mslot.arr { flex: 0 0 auto; width: auto; border: 0; background: transparent; padding: 0 1px; font-size: 13px; color: #0D7A70; }',
  'html body #aquaEggModal .aeg-mauto { margin-left: auto; height: 32px; padding: 0 9px; border-radius: 999px; border: 1.5px solid #0D7A70; background: #FFFFFF; color: #0D7A70; font-family: inherit; font-weight: 900; font-size: 10.5px; cursor: pointer; white-space: nowrap; }',
  'html body #aquaEggModal .aeg-mclear { height: 32px; padding: 0 8px; border-radius: 999px; border: 1.5px solid rgba(30,91,82,.22); background: #FFFFFF; color: #5C6B68; font-family: inherit; font-weight: 900; font-size: 10.5px; cursor: pointer; white-space: nowrap; }',
  'html body #aquaEggModal .aeg-mstatus { margin: 3px 0 5px; padding: 6px 9px; border-radius: 12px; background: #FFF7E0; color: #8A5A00; font-size: 11.5px; font-weight: 900; line-height: 1.3; text-align: center; }',
  'html body #aquaEggModal .aeg-mstatus.ready { background: #E3FBF5; color: #0B5E55; }',
  'html body #aquaEggModal .aeg-merge-btn { width: 100%; min-height: 42px; border: 0; border-radius: 999px; background: #0D7A70; color: #FFFFFF; font-family: inherit; font-weight: 900; font-size: 14px; cursor: pointer; box-shadow: 0 3px 0 #085A52; }',
  'html body #aquaEggModal .aeg-merge-btn:disabled { background: #B9C7C4; box-shadow: 0 3px 0 #9AA9A6; cursor: default; }',
  'html body #aquaEggModal .aeg-refund-btn { margin-top: 5px; width: 100%; min-height: 36px; border: 0; border-radius: 999px; background: #FFF3D0; color: #8A5A00; font-family: inherit; font-weight: 900; font-size: 12px; cursor: pointer; box-shadow: 0 2px 0 #E3C06A; }',
  'html body #aquaEggModal .aeg-refund-btn[hidden] { display: none !important; }',
  'html body #aquaEggModal .aeg-mnote { margin-top: 5px; font-size: 10.5px; font-weight: 800; color: #6A7A76; line-height: 1.35; text-align: center; word-break: keep-all; }',
  'html body #aquaEggModal .aeg-mgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; }',
  'html body #aquaEggModal .aeg-mcard { display: flex; align-items: center; gap: 6px; padding: 6px 7px; border-radius: 13px; border: 1.5px solid rgba(30,91,82,.16); background: #FFFFFF; text-align: left; font-family: inherit; cursor: pointer; min-width: 0; }',
  'html body #aquaEggModal .aeg-mcard.on { border-color: #0D7A70; background: #EFFFFB; box-shadow: 0 2px 0 #0D7A70; }',
  'html body #aquaEggModal .aeg-mcard:disabled { opacity: .5; cursor: default; }',
  'html body #aquaEggModal .aeg-mcard img { flex: 0 0 auto; width: 34px; height: 34px; object-fit: contain; display: block; border-radius: 999px; background: rgba(255,255,255,.86); }',
  'html body #aquaEggModal .aeg-mcard .tx { display: flex; flex-direction: column; min-width: 0; gap: 1px; flex: 1 1 auto; }',
  'html body #aquaEggModal .aeg-mcard b { font-size: 11px; font-weight: 900; color: #232B2E; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; }',
  'html body #aquaEggModal .aeg-mcard small { font-size: 10px; font-weight: 800; color: #5C6B68; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.25; }',
  'html body #aquaEggModal .aeg-mcard em { font-style: normal; font-size: 10px; font-weight: 900; color: #B4520A; line-height: 1.2; }',
  'html body #aquaEggModal .aeg-mcard em.sel { color: #0D7A70; }',
  'html body #aquaEggModal .aeg-mempty { grid-column: 1 / -1; padding: 10px; border-radius: 13px; background: #F1F6F5; color: #5C6B68; font-size: 11.5px; font-weight: 800; text-align: center; line-height: 1.4; word-break: keep-all; }',
  /* 합성 연출 — 3마리가 가운데로 모여 빛남 */
  'html body #aquaEggModal .aeg-mmerge { display: flex; align-items: center; justify-content: center; gap: 4px; }',
  'html body #aquaEggModal .aeg-mmat { width: 64px; height: 64px; display: flex; align-items: center; justify-content: center; animation: aegV151MergeIn .66s cubic-bezier(.3,.7,.3,1) both; }',
  'html body #aquaEggModal .aeg-mmat img { width: 56px; height: 56px; object-fit: contain; display: block; }',
  'html body #aquaEggModal .aeg-mmat.m0 { --mx: 30px; animation-delay: 0s; }',
  'html body #aquaEggModal .aeg-mmat.m1 { --mx: 0px; animation-delay: .05s; }',
  'html body #aquaEggModal .aeg-mmat.m2 { --mx: -30px; animation-delay: .1s; }',
  'html body #aquaEggModal .aeg-mplus { font-size: 17px; font-weight: 900; color: #0D7A70; }',
  /* 키프레임 — 라인원 없이 글로우·빛살·파편만 */
  '@keyframes aegV151Glow { 0%, 100% { opacity: .72; transform: translateX(-50%) scale(1); } 50% { opacity: 1; transform: translateX(-50%) scale(1.12); } }',
  '@keyframes aegV151Float { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-6px) rotate(2deg); } }',
  '@keyframes aegV151Shine { 0%, 55% { opacity: 0; margin-left: -70px; } 70% { opacity: .85; margin-left: -8px; } 85% { opacity: 0; margin-left: 54px; } 100% { opacity: 0; margin-left: 54px; } }',
  '@keyframes aegV151Spark { 0%, 100% { opacity: .15; transform: scale(.6) rotate(0deg); } 50% { opacity: 1; transform: scale(1.15) rotate(45deg); } }',
  '@keyframes aegV151Shake { 0%, 100% { transform: rotate(-7deg) translateY(0) scale(1); } 25% { transform: rotate(8deg) translateY(-4px) scale(1.02); } 50% { transform: rotate(-6deg) translateY(0) scale(.99); } 75% { transform: rotate(9deg) translateY(-5px) scale(1.03); } }',
  '@keyframes aegV151Crack { 0% { opacity: 0; transform: translateX(-50%) scaleY(.15); } 60% { opacity: .92; transform: translateX(-50%) scaleY(1); } 100% { opacity: .88; transform: translateX(-50%) scaleY(1); } }',
  '@keyframes aegV151Flash { 0% { opacity: 0; transform: scale(.5); } 30% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1.28); } }',
  '@keyframes aegV151Rays { 0% { opacity: 0; transform: scale(.35) rotate(0deg); } 30% { opacity: 1; } 100% { opacity: 0; transform: scale(1.15) rotate(38deg); } }',
  '@keyframes aegV151Shard { 0% { opacity: 1; transform: translate(0, 0) rotate(0deg) scale(.5); } 70% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx, 0px), var(--dy, 0px)) rotate(var(--rot, 90deg)) scale(1); } }',
  '@keyframes aegV151NewPop { 0% { opacity: .2; transform: scale(.7); } 55% { transform: scale(1.12); } 100% { opacity: 1; transform: scale(1); } }',
  '@keyframes aegV151MergeIn { 0% { opacity: 1; transform: translateX(var(--mx, 0px)) translateY(0) scale(1); } 68% { opacity: .95; transform: translateX(0) translateY(0) scale(.64) rotate(-8deg); } 100% { opacity: .12; transform: translateX(0) translateY(0) scale(.34); } }'
].join('\n');
/* ================================================================ 4-b-2) v116: 아쿠아 전용 CSS — 허용 파일 2개 제한 때문에 JS 에서 <style> 1장 주입
   ① #58534 하단 좌·우 UI 맞바꿈: 부스트(READY) ↔ 알까기 · 아쿠아 N번 방
   ② #58275·#58289 알까기 모달: 완전 불투명 #FAF8F4/#FFFFFF · 알 카드 가운데 정렬 + 하단 가격 알약 · 탭 1줄
   ③ #58560·#58563 우상단 실시간 스크롤 미니 순위 박스 (반투명 다크 · 무테두리 · '나' 행 강조) */
const AQ_V116_CSS = [
  /* ① 하단 좌·우 스왑 */
  'html body #arcadePlay.v59 #v59Hud .v59-boost { left: auto !important; right: max(12px, env(safe-area-inset-right, 0px)) !important; bottom: calc(env(safe-area-inset-bottom, 0px) + 18px) !important; }', /* v150(#66407): 부스트 ↔ 반대쪽(알까기·방) 맞바꿈 — 부스트 우하단 */
  'html body #arcadePlay.v59 #aquaHud #aquaRoomBar { right: auto !important; left: max(12px, env(safe-area-inset-left, 0px)) !important; bottom: calc(env(safe-area-inset-bottom, 0px) + 18px) !important; top: auto !important; }', /* v150(#66407): 알까기·방 좌하단 */
  'html body #arcadePlay.v59 #aquaHud #aquaEggBar { right: auto !important; left: max(12px, env(safe-area-inset-left, 0px)) !important; bottom: calc(env(safe-area-inset-bottom, 0px) + 70px) !important; top: auto !important; }', /* v150(#66407): 알까기 좌하단(방 위) */
  /* ② 알까기 모달 완전 불투명 · 카드 통일 정렬 · 가격 알약 · 탭 잘림 0 */
  'html body #aquaEggModal .aeg-card { background: #FAF8F4 !important; opacity: 1 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }',
  'html body #aquaEggModal .aeg-play { background: #FAF8F4 !important; }',
  'html body #aquaRoomModal .aqr-card { background: #FAF8F4 !important; opacity: 1 !important; }',
  'html body #aquaEggModal .aeg-info { background: #FFFFFF !important; }',
  'html body #aquaEggModal .aeg-info i { background: #F1F6F5 !important; }',
  'html body #aquaEggModal .aeg-tabs { background: #FFFFFF !important; grid-template-columns: 1fr 1fr 1fr !important; }',
  'html body #aquaEggModal .aeg-tab { padding: 0 2px !important; font-size: 11.5px !important; gap: 2px !important; white-space: nowrap !important; }',
  'html body #aquaEggModal .aeg-tab img { width: 16px !important; height: 16px !important; }',
  'html body #aquaEggModal .aeg-tab span { white-space: nowrap !important; overflow: visible !important; text-overflow: clip !important; }',
  'html body #aquaEggModal .aeg-tier { background: #FFFFFF !important; align-items: center !important; text-align: center !important; min-height: 128px !important; }',
  'html body #aquaEggModal .aeg-tier.on { background: #FFFFFF !important; }',
  'html body #aquaEggModal .aeg-tier b { text-align: center !important; }',
  'html body #aquaEggModal .aeg-tier small { text-align: center !important; justify-content: center !important; }',
  'html body #aquaEggModal .aeg-tier em.price { display: inline-flex !important; align-items: center !important; justify-content: center !important; align-self: center !important; margin-top: auto !important; height: 24px !important; padding: 0 13px !important; border-radius: 999px !important; background: #1E5B52 !important; color: #FAF8F4 !important; font-size: 11.5px !important; font-weight: 900 !important; line-height: 1 !important; white-space: nowrap !important; }',
  'html body #aquaEggModal .aeg-tier.on em.price { background: #0D7A70 !important; }',
  'html body #aquaEggModal .aeg-tier:disabled em.price { background: #8A9693 !important; }',
  /* v135(#43840): 알까기 — 알 카드 컴팩트 2×2 한 화면 + 하단 고정 액션 바(1× · 5× · 전체 + 딥틸 '알 까기!' 항상 노출) */
  'html body #aquaEggModal .aeg-card { padding: 12px 12px 10px !important; max-height: 88dvh !important; }',
  'html body #aquaEggModal .aeg-info { margin: 4px 0 2px !important; padding: 5px 6px !important; gap: 4px !important; }',
  'html body #aquaEggModal .aeg-info i { padding: 3px 2px !important; font-size: 11px !important; }',
  'html body #aquaEggModal .aeg-info i b { font-size: 12.5px !important; }',
  'html body #aquaEggModal .aeg-grid { grid-template-columns: 1fr 1fr !important; gap: 5px !important; }',
  'html body #aquaEggModal .aeg-tier { min-height: 0 !important; padding: 5px 7px 6px !important; gap: 1px !important; border-radius: 13px !important; }',
  'html body #aquaEggModal .aeg-tier .aeg-egg { width: 22px !important; height: 22px !important; margin: 0 auto 0 !important; }',
  'html body #aquaEggModal .aeg-tier .aeg-egg img { width: 22px !important; height: 22px !important; }',
  'html body #aquaEggModal .aeg-tier b { font-size: 12px !important; line-height: 1.2 !important; }',
  'html body #aquaEggModal .aeg-tier small { font-size: 10px !important; line-height: 1.18 !important; gap: 0 2px !important; }',
  'html body #aquaEggModal .aeg-tier em.price { height: 20px !important; padding: 0 9px !important; font-size: 10.5px !important; }',
  'html body #aquaEggModal .aeg-actions { position: sticky !important; bottom: 0 !important; z-index: 4 !important; margin: 6px -12px 0 !important; padding: 7px 12px 7px !important; background: #FAF8F4 !important; border-top: 1px solid rgba(30,91,82,.12) !important; }',
  'html body #aquaEggModal .aeg-actions .aeg-amt { margin: 0 0 5px !important; gap: 6px !important; }',
  'html body #aquaEggModal .aeg-actions .aeg-amt button { height: 32px !important; font-size: 12.5px !important; }',
  'html body #aquaEggModal .aeg-actions .aeg-hatch { margin-top: 0 !important; min-height: 44px !important; font-size: 14.5px !important; background: #0D7A70 !important; box-shadow: 0 3px 0 #085A52 !important; }',
  'html body #aquaEggModal .aeg-tip { font-size: 11px !important; margin-top: 6px !important; }',
  'html body #aquaEggModal .aeg-result { margin-top: 6px !important; padding: 8px 10px !important; min-height: 0 !important; }',
  'html body #aquaEggModal .aeg-fcard { background: #FFFFFF !important; }',
  'html body #aquaEggModal .aeg-fcard.own { background: #FFFFFF !important; }',
  'html body #aquaEggModal .aeg-fcard.equipped { background: #F0FAF7 !important; }',
  'html body #aquaEggModal .aeg-fcard.locked { background: #F1F6F5 !important; }',
  'html body #aquaEggModal .aeg-fcard .st { display: block !important; font-size: 11px !important; font-weight: 900 !important; color: #0F5E55 !important; line-height: 1.24 !important; letter-spacing: -0.01em; white-space: normal !important; overflow: visible !important; text-overflow: clip !important; }',
  'html body #aquaEggModal .aeg-fcard.locked .st { color: #8A9693 !important; }',
  'html body #aquaEggModal .aeg-fcard .cta { display: inline-block !important; align-self: flex-start !important; margin-top: 2px !important; padding: 2px 8px !important; border-radius: 999px !important; font-size: 10.5px !important; font-weight: 900 !important; line-height: 1.2 !important; background: #E8F1EF !important; color: #1E5B52 !important; white-space: nowrap !important; }',
  'html body #aquaEggModal .aeg-fcard.equipped .cta { background: #1E5B52 !important; color: #FAF8F4 !important; }',
  'html body #aquaEggModal .aeg-equipbar { grid-column: 1 / -1 !important; display: flex !important; flex-wrap: wrap !important; align-items: center !important; gap: 2px 8px !important; padding: 8px 10px !important; border-radius: 14px !important; background: #FFFFFF !important; margin-bottom: 2px !important; font-size: 12px !important; font-weight: 800 !important; color: #5C6B68 !important; line-height: 1.25 !important; }',
  'html body #aquaEggModal .aeg-equipbar b { font-size: 13px !important; font-weight: 900 !important; color: #1E5B52 !important; }',
  'html body #aquaEggModal .aeg-equipbar em { font-style: normal !important; font-size: 11.5px !important; font-weight: 900 !important; color: #0F5E55 !important; white-space: normal !important; }',
  'html body #aquaEggModal .aeg-rank { background: #FFFFFF !important; }',
  'html body #aquaEggModal .aeg-rc { background: #FFFFFF !important; }',
  /* ③ 우상단 미니 순위 박스 — v135(#62763): 기본 접힘 · 펼쳤을 때는 완전 불투명 딥틸/다크 카드(후방 캔버스 글씨 비침 0) · ✕ 닫기 */
  '#aqRankMini { position: fixed; top: calc(env(safe-area-inset-top, 0px) + 144px); right: 8px; width: 126px; z-index: 95; background: #0B2A38 !important; border: 0 !important; border-radius: 12px; box-shadow: 0 4px 12px rgba(0, 0, 0, .28); padding: 3px 0 4px; font-family: \'Jalnan\', sans-serif; pointer-events: auto; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }',
  '#aqRankMini.collapsed { display: none !important; }',
  '#aqRankMini .aqrm-head { display: flex; align-items: center; justify-content: space-between; gap: 2px; padding: 1px 4px 3px 8px; }',
  '#aqRankMini .aqrm-title { flex: 1 1 auto; font: 900 10px/1.2 \'Jalnan\', sans-serif; color: #D8EEF8; text-align: left; padding: 0; letter-spacing: .2px; white-space: nowrap; }',
  '#aqRankMini .aqrm-x { flex: 0 0 auto; width: 20px; height: 20px; padding: 0; border: 0; border-radius: 50%; background: rgba(255, 255, 255, .16); color: #EAF6FF; font: 900 10.5px/20px \'Jalnan\', sans-serif; text-align: center; cursor: pointer; }',
  '#aqRankMini .aqrm-list { max-height: 150px; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; touch-action: pan-y; scrollbar-width: none; }',
  '#aqRankMini .aqrm-list::-webkit-scrollbar { display: none; }',
  '#aqRankMini .aqrm-row { display: flex; align-items: center; gap: 3px; height: 19px; padding: 0 6px 0 4px; color: #EAF6FF; font: 800 10px/1 \'Jalnan\', sans-serif; }',
  '#aqRankMini .aqrm-row b { flex: 0 0 21px; font: 900 9.5px/1 \'Jalnan\', sans-serif; color: #FFE27A; text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }',
  '#aqRankMini .aqrm-row span { flex: 1 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
  '#aqRankMini .aqrm-row em { flex: 0 0 auto; font-style: normal; color: #9FE6FF; font-variant-numeric: tabular-nums; }',
  '#aqRankMini .aqrm-row.me { background: rgba(255, 216, 74, .24); color: #FFE27A; }',
  '#aqRankMini .aqrm-row.me b { color: #FFF3B0; }',
  '#aqRankMini .aqrm-row.me em { color: #FFF3B0; }',
  '#aqRankMini .aqrm-row.fr span { color: #B8FFF0; }',
  /* v135(#62656·#62727): 입장·사망 후 물고기 선택 모달 */
  /* v141(#63419): 물고기 선택은 게임 화면(#arcadePlay z 88)·결과 모달(98)보다 위에 확실히 — z 97 */
  '#aquaFishPick { position: fixed; inset: 0; z-index: 97; display: none; align-items: center; justify-content: center; padding: 16px; background: rgba(4, 20, 36, .72); }',
  '#aquaFishPick.open { display: flex; }',
  '#aquaFishPick .aqpk-card-w { width: min(360px, 100%); max-height: 86dvh; overflow-y: auto; padding: 16px 14px 14px; box-sizing: border-box; background: #FAF8F4; border-radius: 24px; box-shadow: 0 18px 48px rgba(10, 24, 36, .36); font-family: \'Jalnan\', sans-serif; color: #232B2E; }',
  '#aquaFishPick .aqpk-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }',
  '#aquaFishPick .aqpk-head b { font-size: 17px; font-weight: 900; color: #0D7A70; }',
  '#aquaFishPick .aqpk-head span { font-size: 12px; font-weight: 800; color: #5C6B68; white-space: nowrap; }',
  '#aquaFishPick .aqpk-tip { margin: 4px 0 10px; font-size: 12px; font-weight: 700; color: #5C6B68; line-height: 1.35; }',
  '#aquaFishPick .aqpk-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }',
  '#aquaFishPick .aqpk-card { display: flex; align-items: center; gap: 7px; padding: 7px 8px; border-radius: 14px; border: 2px solid rgba(13, 122, 112, .14); background: #FFFFFF; text-align: left; cursor: pointer; font-family: inherit; min-width: 0; -webkit-tap-highlight-color: transparent; }',
  '#aquaFishPick .aqpk-card.on { border-color: #0D7A70; background: #EFFFFB; box-shadow: 0 2px 0 #0D7A70; }',
  '#aquaFishPick .aqpk-th { flex: 0 0 auto; width: 40px; height: 40px; border-radius: 12px; overflow: hidden; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at 32% 28%, #FFFFFF 0%, #EAF7FF 52%, #CFE9F5 100%); }',
  '#aquaFishPick .aqpk-th img { width: 100%; height: 100%; object-fit: contain; }',
  '#aquaFishPick .aqpk-tx { display: flex; flex-direction: column; min-width: 0; gap: 1px; }',
  '#aquaFishPick .aqpk-tx b { font-size: 12px; font-weight: 900; color: #1E3A36; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
  '#aquaFishPick .aqpk-tx small { font-size: 10px; font-weight: 800; }',
  '#aquaFishPick .aqpk-tx em { font-style: normal; font-size: 9.5px; font-weight: 800; color: #5C6B68; line-height: 1.2; }',
  '#aquaFishPick .aqpk-go { width: 100%; margin-top: 12px; min-height: 50px; border: 0; border-radius: 999px; background: #0D7A70; color: #FFFFFF; font-family: inherit; font-weight: 900; font-size: 15px; cursor: pointer; box-shadow: 0 4px 0 #085A52; }',
  /* ④ v150(#66469): 알까기 모달·물고기 선택창이 열려 있는 동안 인게임 아쿠아 HUD(먹이폭주 카운트다운·행운/XP 슬림 바·1위 칩·왕관 별·미니 순위·부스트)가 모달 위로 관통하지 않게 100% 숨김 */
  'html body.aeg-open #aqTraitsFx, html body.aeg-open #aqTraitsFx *, html body:is(#v184none.v184-h-aqua-egg-open, .v184-h-aqua-egg-open) #aqTraitsFx, html body:is(#v184none.v184-h-aqua-egg-open, .v184-h-aqua-egg-open) #aqTraitsFx * { display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important; }',
  'html body.aeg-open #aqRankMini, html body:is(#v184none.v184-h-aqua-egg-open, .v184-h-aqua-egg-open) #aqRankMini { display: none !important; }',
  'html body.aeg-open #arcadePlay #v59Hud, html body:is(#v184none.v184-h-aqua-egg-open, .v184-h-aqua-egg-open) #arcadePlay #v59Hud { display: none !important; }',
  'html body:is(#v184none.v184-h-aqua-fish-open, .v184-h-aqua-fish-open) #aqTraitsFx, html body:is(#v184none.v184-h-aqua-fish-open, .v184-h-aqua-fish-open) #aqRankMini, html body:is(#v184none.v184-h-aqua-fish-open, .v184-h-aqua-fish-open) #arcadePlay #v59Hud { display: none !important; }',
  /* ⑤ v150(#66491 · 44077): 알까기 · 내 물고기 헤더(제목·닫기) + 탭 줄을 상단 고정(sticky) — 100% 불투명 웜크림 + 얇은 하단 구분선 */
  'html body #aquaEggModal .aeg-card { padding-top: 0 !important; }',
  'html body #aquaEggModal .aeg-sticky { position: sticky !important; top: 0 !important; z-index: 7 !important; margin: 0 -12px 2px !important; padding: 10px 12px 6px !important; background: #FAF8F4 !important; background-color: #FAF8F4 !important; opacity: 1 !important; border-bottom: 1px solid rgba(30, 91, 82, .14) !important; box-shadow: 0 4px 8px -6px rgba(15, 23, 42, .18) !important; box-sizing: border-box !important; }',
  'html body #aquaEggModal .aeg-sticky .aeg-head { margin-bottom: 2px !important; }',
  'html body #aquaEggModal .aeg-sticky .aeg-tabs { margin: 4px 0 0 !important; }'
].join('\n') + '\n' + AQ_V151_EGG_CSS;
function aqInjectCss(){
  try {
    if (typeof document === 'undefined' || !document) return false;
    if (document.getElementById('aquaV116Css')) return true;
    const st = document.createElement('style'); st.id = 'aquaV116Css'; st.textContent = AQ_V116_CSS;
    const host = document.head || document.documentElement || document.body; if (!host) return false;
    host.appendChild(st); return true;
  } catch (e) { return false; }
}
/* 순위 미니 박스 — aqRanking(G).list 그대로(나 + 라이벌 + 친구), cm 내림차순 */
let _AQ_RANK_MINI = null, _AQ_RANK_MINI_LIST = null, _AQ_RANK_MINI_HTML = '';
function aqRankMiniRows(G){ try { return aqRanking(G).list.map((e, i) => ({ rank: i + 1, name: e.isPlayer ? '나' : e.name, cm: e.cm, me: !!e.isPlayer, friend: !!e.isFriend })); } catch (e) { return []; } }
function aqRankMiniHtml(G){
  const rows = aqRankMiniRows(G);
  let h = '';
  for (let i = 0; i < rows.length; i++) { const r = rows[i]; h += '<div class="aqrm-row' + (r.me ? ' me' : '') + (r.friend ? ' fr' : '') + '"><b>' + r.rank + '위</b><span>' + _aegEsc(r.name) + '</span><em>' + formatAqSize(r.cm) + '</em></div>'; }
  return h;
}
function aqRankMiniBuild(root){
  if (typeof document === 'undefined' || !document) return;
  let el = document.getElementById('aqRankMini');
  if (!el) {
    if (!root) return; el = document.createElement('div'); el.id = 'aqRankMini'; el.setAttribute('role', 'list'); el.setAttribute('aria-label', '실시간 순위');
    /* v135(#62763): 헤더 + ✕ 닫기 버튼 — 기본 접힘(aqRanksExpanded false), 상단 '랭킹 N위' 알약으로 토글 */
    el.innerHTML = '<div class="aqrm-head"><span class="aqrm-title">실시간 순위</span><button type="button" class="aqrm-x" id="aqrmClose" aria-label="실시간 순위 닫기">✕</button></div><div class="aqrm-list" id="aqrmList"></div>';
    root.appendChild(el);
  }
  _AQ_RANK_MINI = el; _AQ_RANK_MINI_LIST = null; _AQ_RANK_MINI_HTML = '';
  try { const xb = el.querySelector && el.querySelector('#aqrmClose'); if (xb && xb.addEventListener && !xb._v135x) { xb._v135x = true; xb.addEventListener('click', (ev) => { try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {} aqRankSetOpen(AQ.G, false); }); } } catch (e) {}
  aqRankMiniUpdate(AQ.G);
}
/* v135(#62763): 실시간 순위 열기/닫기 토글 — 상단 '랭킹 N위' 알약(arcade-ui) · ✕ 버튼 · 디버그에서 공용 사용 */
function aqRankSetOpen(G, open){ if (!G) return false; G.showRanks = !!open; aqRankMiniUpdate(G); return G.showRanks; }
function aqRankToggle(G){ const g = G || AQ.G; if (!g) return null; return aqRankSetOpen(g, !aqRanksExpanded(g)); }
function aqRankMiniUpdate(G){
  const el = _AQ_RANK_MINI || (typeof document !== 'undefined' && document ? document.getElementById('aqRankMini') : null); if (!el || !G) return;
  try {
    if (el.style && el.style.display !== (G.over ? 'none' : '')) el.style.display = G.over ? 'none' : '';
    try { if (el.classList && el.classList.toggle) el.classList.toggle('collapsed', !aqRanksExpanded(G)); } catch (e0) {}
    let list = _AQ_RANK_MINI_LIST; if (!list || !list.isConnected) { list = (el.querySelector && el.querySelector('#aqrmList')) || null; _AQ_RANK_MINI_LIST = list; }
    const h = aqRankMiniHtml(G);
    if (h !== _AQ_RANK_MINI_HTML) { _AQ_RANK_MINI_HTML = h; if (list) { const _st = list.scrollTop || 0; list.innerHTML = h; if (typeof list.scrollHeight === 'number' && typeof list.clientHeight === 'number') { const _mx = Math.max(0, list.scrollHeight - list.clientHeight); list.scrollTop = Math.min(_st, _mx); } else if (_st) list.scrollTop = _st; } } /* v116·v127: 갱신 중에도 손가락 스크롤 위치 유지(새 최대 스크롤로 클램프) */
  } catch (e) {}
}

function aqRoomBuild(root){
  if (!root) return;
  if (!root.querySelector('#aquaRoomBar')) {
    const bar = document.createElement('div'); bar.id = 'aquaRoomBar';
    bar.innerHTML = '<button type="button" id="aquaRoomBtn" class="aq-pill" aria-label="아쿠아 실시간 방"><img class="aqr-3d" src="assets/icons/chibi/128/users_party.png?v=184" alt="" draggable="false"><span>아쿠아 1번 · 1/8명</span></button>';
    const md = document.createElement('div'); md.id = 'aquaRoomModal'; md.setAttribute('aria-hidden', 'true');
    md.innerHTML =
      '<div class="aqr-card" role="dialog" aria-label="3D 아쿠아 실시간 8인 방">' +
        '<div class="aqr-head"><b>3D 아쿠아 · 실시간 8인 방</b><button type="button" class="aqr-x" data-aqr-close="1">닫기</button></div>' +
        '<p class="aqr-tip">들어가면 누구나 공정하게 Lv.1 · 33cm부터! 같은 방 친구는 바다에 실제 크기(cm) 물고기와 이름표로 보여요 — 초록=먹이 / 빨강=위협. 8명이 차면 2번·3번 방이 자동으로 열려요!</p>' +
        '<div class="aqr-row"><span class="aqr-code" id="aqrCode">—</span><button type="button" class="aqr-btn" id="aqrHost">다른 번호 방으로</button></div>' +
        '<div class="aqr-status" id="aqrStatus">방 연결 중…</div>' +
        '<button type="button" class="aqr-leave" id="aqrLeave">방 나가기</button>' +
      '</div>';
    root.appendChild(bar); root.appendChild(md);
    bar.addEventListener('click', (e) => { if (e.target.closest('#aquaRoomBtn')) { md.classList.add('open'); md.setAttribute('aria-hidden', 'false'); AQR._wrap(); AQR.syncUi(); try { V96.sfx('select'); } catch (er) {} } });
    md.addEventListener('click', (e) => {
      if (e.target === md || e.target.closest('[data-aqr-close]')) { md.classList.remove('open'); md.setAttribute('aria-hidden', 'true'); return; }
      if (e.target.closest('#aqrHost')) { const st = AQR.status(); AQR.autoJoin(st.idx >= 1 && st.idx < 8 ? st.idx + 1 : 1); try { UI.toast('아쿠아 ' + AQR._idx + '번 방으로 이동했어요!', 'good'); } catch (er) {} AQR.syncUi(); return; }
      if (e.target.closest('#aqrLeave')) { AQR.leaveRoom(); try { UI.toast('아쿠아 방에서 나왔어요 — 이제 혼자 즐겨요.', 'good'); } catch (er) {} return; }
    });
  }
  AQR._wrap(); AQR.syncUi();
}

/* ================================================================ 4-c) v51(#49231): 알까기(부화) 수동 UI — 플레이 코인으로 4등급 알 부화 → 스킨 획득·도감 등록·즉시 착용 */
function _aegEsc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
/* v81(#54235): 알까기 모달이 열려 있으면 게임 루프 완전 일시정지 + 무적 — '알까기 할때 오락실 들어갔을때는 공격을 안받고 멈춰줘야지 ㅡㅡ' */
function aqEggSetPause(on){
  const G = AQ.G, ar = (W.arcade = W.arcade || {});
  if (on) {
    if (G) { if (!G._eggPaused) { G._eggPrevPaused = !!ar.paused; G._eggPaused = true; } }
    ar.paused = true;
    if (G) { G.protectT = Math.max(G.protectT || 0, 1.2); } /* 모달 닫은 직후 1.2초 스폰 보호 — 복귀 순간 즉사 방지 */
  } else {
    if (G && G._eggPaused) { G._eggPaused = false; const dlg = document.getElementById('arcadePause'); if (ar.paused && !G._eggPrevPaused && !(dlg && dlg.open)) ar.paused = false; G._eggPrevPaused = false; }
  }
}
function aqEggIsOpen(){ try { const md = document.getElementById('aquaEggModal'); return !!(md && md.classList.contains('open')) || !!(document.body && document.body.classList.contains('aeg-open')); } catch (e) { return false; } }
/* v71(#52766): 알까기 모달 닫기 + 열림 클래스(body.aeg-open) 정리 — HUD·버튼이 모달 위로 새지 않게 */
function aqEggClose(){
  try { if (AQ_EGG._t1) { clearTimeout(AQ_EGG._t1); AQ_EGG._t1 = null; } } catch (e) {}
  try { if (AQ_EGG._t2) { clearTimeout(AQ_EGG._t2); AQ_EGG._t2 = null; } } catch (e) {}
  try { if (AQ_EGG._t3) { clearTimeout(AQ_EGG._t3); AQ_EGG._t3 = null; } } catch (e) {}
  AQ_EGG._burst = false; AQ_EGG._mode = 'hatch';
  try { const pl = document.getElementById('aegPlay'); if (pl) { pl.hidden = true; pl.classList.remove('reveal'); aqEggStage(pl, 'idle'); } AQ_EGG._revealed = false; } catch (e) {}
  try { const md = document.getElementById('aquaEggModal'); if (md) { md.classList.remove('open'); md.setAttribute('aria-hidden', 'true'); } } catch (e) {}
  try { document.body.classList.remove('aeg-open'); } catch (e) {}
  try { aqEggSetPause(false); } catch (e) {}
}
function aqEggAmtN(G, tier, amt){
  const T = AQ_EGG_TIERS[tier] || AQ_EGG_TIERS.normal; const can = Math.floor((G.coins || 0) / T.cost);
  if (amt === 'max') return Math.min(12, can);
  if (amt === '5') return Math.min(5, can);
  return Math.min(1, can);
}
function aqEggOpen(tab){
  const md = document.getElementById('aquaEggModal'); if (!md) return false;
  AQ_EGG.tab = (tab === 'fish' || tab === 'rank' || tab === 'merge' || tab === 'hatch') ? tab : 'hatch';
  aqEggRender();
  md.classList.add('open'); md.setAttribute('aria-hidden', 'false');
  try { document.body.classList.add('aeg-open'); } catch (e) {}
  try { aqEggSetPause(true); } catch (e) {}
  /* v93(#55026): 일시정지 중 뒤에서 떠다니던 +200 +72 FX 정리 */
  try { if (D.FX && D.FX.clearTag) D.FX.clearTag('aqua'); } catch (e) {}
  try { V96.sfx('select'); } catch (e) {}
  return true;
}
function aqEggBuild(root){
  if (!root) return;
  if (!root.querySelector('#aquaEggBar')) {
    const bar = document.createElement('div'); bar.id = 'aquaEggBar';
    bar.innerHTML = '<button type="button" id="aquaEggBtn" class="aq-pill" aria-label="알까기 부화"><span class="egg-ico"><img src="' + aqEggIcon('normal') + '" alt="" draggable="false"></span><span>알까기</span><em id="aquaEggCount">코인 0</em></button>';
    const md = document.createElement('div'); md.id = 'aquaEggModal'; md.setAttribute('aria-hidden', 'true');
    const _bt = AQ_EGG_TIERS[AQ_EGG.tier] ? AQ_EGG.tier : 'normal', _btT = AQ_EGG_TIERS[_bt];
    md.innerHTML =
      '<div class="aeg-card" role="dialog" aria-label="알까기 · 내 물고기">' +
        /* v150(#66491): 헤더 + 탭 줄을 .aeg-sticky 로 묶어 스크롤 중에도 상단 고정 */
        '<div class="aeg-sticky">' +
        '<div class="aeg-head"><b><img class="aeg-egg-hd" src="' + aqEggIcon('normal') + '" alt="" draggable="false">알까기 · 내 물고기</b><button type="button" class="aeg-x" data-aeg-close="1">닫기</button></div>' +
        /* v93(#55026): 모달 상단 상시 정보 — 보유 코인 · 알까기 가능 횟수 · 내 물고기 N/180(45종×4변종) */
        '<div class="aeg-info">' +
          '<i><span>플레이 코인</span><b id="aegCoins">0</b></i>' +
          '<i><span id="aegCanLbl">일반 알</span><b id="aegCanN">0회 가능</b></i>' +
          '<i><span>내 물고기</span><b id="aegOwnN">1/' + AQ_COLLECTION_TOTAL + '</b></i>' +
        '</div>' +
        '<div class="aeg-tabs" role="tablist" aria-label="알까기 메뉴">' +
          '<button type="button" class="aeg-tab on" role="tab" aria-selected="true" data-aeg-tab="hatch"><img src="' + aqEggIcon('normal') + '" alt="" draggable="false"><span>알까기</span></button>' +
          /* v116(#58275): 탭 잘림 완치 — '내 물고기' 1줄 라벨만(개수는 상단 정보 스트립에 그대로 표시) */
          '<button type="button" class="aeg-tab" role="tab" aria-selected="false" data-aeg-tab="fish"><img src="assets/icons/chibi/128/fish_clown.png?v=184" alt="" draggable="false"><span>내 물고기</span></button>' +
          /* v151(#66542): 중복 물고기 3→1 상위 등급 랜덤 합성 탭 */
          '<button type="button" class="aeg-tab" role="tab" aria-selected="false" data-aeg-tab="merge"><img src="assets/icons/chibi/128/upgrade_stone.png?v=184" alt="" draggable="false"><span>합치기</span></button>' +
          '<button type="button" class="aeg-tab" role="tab" aria-selected="false" data-aeg-tab="rank"><img src="' + 'assets/icons/chibi/128/star_gold.png?v=184" alt="" draggable="false"><span>랭킹</span></button>' +
        '</div>' +
        '</div>' +
        '<div class="aeg-pane" data-aeg-pane="hatch">' +
          /* v151(#66532): 대놓고 고르는 카드 목록 → 빛나는 알 캡슐 뽑기대(무대) + 등급 칩 + 투명한 확률 1줄 */
          '<div class="aeg-stage" id="aegStage" data-tier="' + _bt + '">' +
            '<span class="aeg-spark k0" aria-hidden="true"></span><span class="aeg-spark k1" aria-hidden="true"></span><span class="aeg-spark k2" aria-hidden="true"></span><span class="aeg-spark k3" aria-hidden="true"></span>' +
            '<div class="aeg-capsule"><span class="aeg-capsule-egg" id="aegCapsuleEgg">' + aqEggImg(_bt) + '</span><i class="aeg-capsule-shine" aria-hidden="true"></i></div>' +
            '<b class="aeg-stage-name" id="aegStageName">' + _aegEsc(_btT.ko) + '</b>' +
            '<small class="aeg-odds" id="aegOdds">' + _aegEsc(aqEggOddsLine(_bt)) + '</small>' +
            '<em class="aeg-stage-cost" id="aegStageCost">1회 코인 ' + _btT.cost + '</em>' +
          '</div>' +
          '<div class="aeg-grid" id="aegTierGrid">' + Object.keys(AQ_EGG_TIERS).map(k => { const t = AQ_EGG_TIERS[k]; const toks = String(t.desc).split(' · ').map((s2, i2, a2) => '<span class="aeg-odd">' + _aegEsc(s2) + (i2 < a2.length - 1 ? ' ·' : '') + '</span>').join(''); return '<button type="button" class="aeg-tier' + (k === AQ_EGG.tier ? ' on' : '') + '" data-aeg-tier="' + k + '"><span class="aeg-egg">' + aqEggImg(k) + '</span><b>' + t.ko + '</b><small>' + toks + '</small><em class="price">코인 ' + t.cost + '</em></button>'; }).join('') + '</div>' +
          '<div class="aeg-result" id="aegResult"></div>' +
          /* v135(#43840): 4개 알 카드를 컴팩트 2×2(한 화면)로 압축하고, 1× · 5× · 전체 + 딥틸 '알 까기!' 버튼을 하단 고정(스크롤 없이 항상 노출) */
          '<div class="aeg-actions" id="aegActions">' +
            '<div class="aeg-amt" role="group" aria-label="한 번에 까기">' +
              '<button type="button" data-aeg-amt="1">1×</button>' +
              '<button type="button" data-aeg-amt="5">5×</button>' +
              '<button type="button" data-aeg-amt="max">전체</button>' +
            '</div>' +
            '<button type="button" class="aeg-hatch" id="aegHatchBtn">알 까기!</button>' +
          '</div>' +
          '<div class="aeg-tip">알을 까면 실제 3D 물고기가 부화해요 — ' + AQ_SPECIES_TOTAL + '종 × 4변종(일반·희귀 실버·전설 금색·신화 무지개) = 총 ' + AQ_COLLECTION_TOTAL + '종! 처음 보는 물고기는 내 물고기 도감에 등록되고 바로 장착돼요. 같은 물고기가 또 나오면 12초 버프! 변종은 속도·XP 보너스가 더 세요.</div>' +
        '</div>' +
        '<div class="aeg-pane" data-aeg-pane="fish" hidden>' +
          '<div class="aeg-fish" id="aegFish"></div>' +
          '<div class="aeg-tip">해금한 물고기·변종 카드를 누르면 바로 출전 선택(장착)돼요 — 3D 모델과 속도·XP·성장 능력치가 즉시 적용되고 다음 판·다시 도전에도 그 물고기로 출전해요. 잠긴 물고기는 알을 까서 부화시키세요!</div>' +
        '</div>' +
        '<div class="aeg-pane" data-aeg-pane="merge" hidden>' +
          '<div class="aeg-merge" id="aegMerge"></div>' +
        '</div>' +
        '<div class="aeg-pane" data-aeg-pane="rank" hidden>' +
          '<div class="aeg-rank" id="aegRank"></div>' +
        '</div>' +
        /* v93(#55026): 알 부화 연출 + 우상단 스킵 — v151: ① 흔들림+금 ② 섬광·빛살·파편 ③ 결과 카드 */
        '<div class="aeg-play" id="aegPlay" hidden>' +
          '<div class="aeg-fx" aria-hidden="true"><i class="aeg-flash"></i><i class="aeg-rays"></i><span class="aeg-shards" id="aegShards"></span></div>' +
          '<button type="button" class="aeg-skip" id="aegSkip">' + UI.icon('play') + '스킵</button>' +
          '<div class="aeg-play-eggs" id="aegPlayEggs"></div>' +
          '<div class="aeg-play-msg" id="aegPlayMsg">알이 흔들흔들…</div>' +
          '<div class="aeg-play-fish" id="aegPlayFish" aria-hidden="true"></div>' +
          '<div class="aeg-play-res" id="aegPlayRes"></div>' +
          '<button type="button" class="aeg-play-ok" id="aegPlayOk" hidden>확인</button>' +
        '</div>' +
      '</div>';
    root.appendChild(bar); root.appendChild(md);
    bar.addEventListener('click', (e) => { if (e.target.closest('#aquaEggBtn')) aqEggOpen('hatch'); });
    md.addEventListener('click', (e) => {
      if (e.target === md || e.target.closest('[data-aeg-close]')) { aqEggClose(); return; }
      if (e.target.closest('#aegSkip')) { aqEggReveal(); return; }
      if (e.target.closest('#aegPlayOk')) { aqEggPlayClose(); return; }
      const tab = e.target.closest('[data-aeg-tab]'); if (tab) { AQ_EGG.tab = tab.getAttribute('data-aeg-tab') || 'hatch'; aqEggRender(); try { V96.sfx('select'); } catch (er) {} return; }
      const tb = e.target.closest('[data-aeg-tier]'); if (tb) { AQ_EGG.tier = tb.getAttribute('data-aeg-tier'); aqEggRender(); try { V96.sfx('select'); } catch (er) {} return; }
      const am = e.target.closest('[data-aeg-amt]'); if (am) { AQ_EGG.amt = am.getAttribute('data-aeg-amt') || '1'; aqEggRender(); try { V96.sfx('select'); } catch (er) {} return; }
      const vf = e.target.closest('[data-aeg-vf]'); if (vf) { AQ_EGG.vfilter = vf.getAttribute('data-aeg-vf') || 'all'; aqEggRender(); try { V96.sfx('select'); } catch (er) {} return; }
      if (e.target.closest('#aegHatchBtn')) { aqEggDoHatch(); return; }
      /* v151(#66542): 합치기 탭 — 자동 선택 · 비우기 · 재료 카드 · 합치기 · 전설 코인 환급 */
      if (e.target.closest('#aegMergeAuto')) { aqMergeAuto(); aqEggRender(); try { V96.sfx('select'); } catch (er) {} return; }
      if (e.target.closest('#aegMergeClear')) { AQ_EGG.mergeSel = []; aqEggRender(); return; }
      if (e.target.closest('#aegMergeBtn')) { aqEggMergeDo(); return; }
      if (e.target.closest('#aegMergeRefund')) { aqEggMergeRefund(); return; }
      const mk = e.target.closest('[data-aeg-mkey]'); if (mk) { aqMergePick(mk.getAttribute('data-aeg-mkey')); aqEggRender(); try { V96.sfx('select'); } catch (er) {} return; }
      const sb = e.target.closest('[data-aeg-equip]'); if (sb) { aqEggEquip(sb.getAttribute('data-aeg-equip')); return; }
    });
  }
  aqEggRender();
}
function aqEggRankRow(e, rank){
  const sp = (e.sp && AQ_FISH_SPECIES[e.sp]) ? e.sp : 'clownfish';
  const thumb = aqSpThumbHtml(sp, { variant: (e.isPlayer && e.var) ? e.var : null, ring: false });
  return '<div class="aeg-rank-row' + (e.isPlayer ? ' me' : '') + '"><em class="rk">' + rank + '</em>' +
    thumb +
    '<b class="nm">' + _aegEsc(e.name) + '</b><span class="fs">' + _aegEsc(e.fish || aqRankFishName(sp)) + '</span><small class="cm">' + formatAqSize(e.cm) + '</small></div>';
}
function aqRankFishName(sp){ const d = AQ_FISH_SPECIES[sp]; return d ? d.ko : '물고기'; }
/* v116(#58275·#58289): 물고기/변종 카드 — 실제 능력치 3종을 빠짐없이 표기 (속도 +N% · XP +N% · 성장 +N%) */
function aqBonusStatLine(b){ b = b || {}; return '속도 +' + (b.speed || 0) + '% · XP +' + (b.xpMul || 0) + '% · 성장 +' + (b.growth || 0) + '%'; }
function aqEquipBarHtml(G){
  const key = aqCollNorm(G && G.aquaSkin); const p = key ? aqCollParse(key) : null;
  if (!p) return '<div class="aeg-equipbar" id="aegEquipBar"><span>출전 물고기</span><b>' + _aegEsc(aqPlayerName(G ? G.lv : 1)) + '</b><em>기본 능력치</em></div>';
  const ko = aqCollLabel(key); const line = aqBonusStatLine(aqCollBonusTotals(key));
  return '<div class="aeg-equipbar" id="aegEquipBar"><span>출전 물고기</span><b>' + _aegEsc(ko) + '</b><em>속도·XP·성장: ' + _aegEsc(line) + '</em></div>';
}
function aqFishCardsHtml(G){
  const own = aqOwnedUnified(); /* v150(#66469): 물고기 선택창과 완전히 같은 단일 보유 소스 */
  const vf = AQ_VARIANTS[AQ_EGG.vfilter] ? AQ_EGG.vfilter : 'all';
  const eqKey = aqCollNorm(G.aquaSkin);
  let h = aqEquipBarHtml(G);
  h += '<div style="grid-column:1/-1;display:grid;grid-template-columns:repeat(5,1fr);gap:5px;position:sticky;top:-4px;z-index:2;background:#FAF8F4;padding:3px 0 4px">';
  h += '<button type="button" data-aeg-vf="all" style="height:30px;border-radius:999px;border:1.5px solid ' + (vf === 'all' ? '#1E5B52' : 'rgba(30,91,82,.18)') + ';background:' + (vf === 'all' ? '#1E5B52' : '#FFFFFF') + ';color:' + (vf === 'all' ? '#FAF8F4' : '#1E5B52') + ';font-family:inherit;font-weight:900;font-size:11.5px;line-height:1;padding:0;cursor:pointer">전체</button>';
  AQ_VARIANT_ORDER.forEach(vk => { const vd = AQ_VARIANTS[vk]; const on = vf === vk; const cnt = own.filter(k => aqCollVar(k) === vk).length;
    h += '<button type="button" data-aeg-vf="' + vk + '" style="height:30px;border-radius:999px;border:1.5px solid ' + (on ? vd.col : 'rgba(30,91,82,.18)') + ';background:' + (on ? vd.col : '#FFFFFF') + ';color:' + (on ? '#FFFFFF' : vd.col) + ';font-family:inherit;font-weight:900;font-size:11.5px;line-height:1;padding:0;cursor:pointer;white-space:nowrap">' + vd.ko + ' <span style="font-weight:800;opacity:.85;font-size:10.5px">' + cnt + '</span></button>'; });
  h += '</div>';
  AQ_SPECIES_ORDER.forEach(k => {
    const sp = AQ_FISH_SPECIES[k];
    AQ_VARIANT_ORDER.forEach(vk => {
      if (vf !== 'all' && vf !== vk) return;
      const vd = AQ_VARIANTS[vk]; const key = k + '_' + vk;
      const has = own.indexOf(key) >= 0; const eq = eqKey === key; const _running = !!(G && G.active && !G.over);
      const _cnt = has ? aqCountOf(key) : 0; /* v151(#66542): 보유 수량 표시(중복 뽑기 누적) */
      const statLine = aqBonusStatLine(aqCollBonusTotals(key));
      const ring = vd.ring || '#8FA29D';
      h += '<button type="button" class="aeg-fcard' + (has ? ' own' : ' locked') + (eq ? ' equipped' : '') + '"' + (has ? ' data-aeg-equip="' + key + '"' : ' disabled') + (has && vk !== 'common' ? ' style="border-color:' + ring + '"' : '') + '>' +
        aqSpThumbHtml(k, { variant: vk, locked: !has, ring: true }) +
        '<span class="tx"><b>' + (eq ? UI.icon('check') + ' ' : '') + _aegEsc(vd.prefix + sp.ko) + '</b>' +
        '<small class="gr" style="color:' + (has ? vd.col : '#8A9693') + '">' + _aegEsc(vd.ko) + (has ? (_cnt > 1 ? ' · 보유 ×' + _cnt : '') : ' · 잠김') + '</small>' +
        '<small class="st">' + _aegEsc(has ? statLine : '알에서 부화') + '</small>' +
        (has ? '<span class="cta">' + (eq ? UI.icon('check') + '출전 중' : (_running ? '다음 판에 출전' : '탭해서 출전')) + '</span>' : '') +
        '</span></button>';
    });
  });
  return h;
}
function aqEggRender(){
  const G = AQ.G; if (!G) return;
  const setT = (id, v) => { const el = document.getElementById(id); if (el && el.textContent !== String(v)) el.textContent = String(v); };
  const own = aqOwnedUnified(); const total = AQ_COLLECTION_TOTAL; /* v150(#66469): 선택창·내 물고기 탭·보유 수 N/204 단일 소스 */
  setT('aegSkinTabN', own.length + '/' + total);
  setT('aegOwnN', own.length + '/' + total);
  setT('aquaEggCount', '코인 ' + (G.coins || 0));
  const md = document.getElementById('aquaEggModal'); if (!md) return;
  const tk = AQ_EGG_TIERS[AQ_EGG.tier] ? AQ_EGG.tier : 'normal';
  const T = AQ_EGG_TIERS[tk]; const canN = Math.floor((G.coins || 0) / T.cost);
  /* v135(#43840): 선택한 알 이름 명시 — '심해 알 5회 가능' */
  setT('aegCoins', G.coins || 0); setT('aegCanLbl', T.ko || '알'); setT('aegCanN', canN + '회 가능');
  /* v103(#55892): 선택한 알 아이콘·필터를 하단 버튼·헤더에도 반영 */
  { const bi = document.querySelector('#aquaEggBtn .egg-ico img'); if (bi) { const s0 = aqEggIcon(tk); if (bi.getAttribute('src') !== s0) bi.setAttribute('src', s0); const f0 = aqEggFilter(tk); bi.style.filter = f0 ? (f0 + ' drop-shadow(0 1px 2px rgba(0,0,0,.28))') : ''; }
    const hi = document.querySelector('#aquaEggModal .aeg-egg-hd'); if (hi) { const s1 = aqEggIcon(tk); if (hi.getAttribute('src') !== s1) hi.setAttribute('src', s1); hi.style.filter = aqEggFilter(tk); } }
  /* v151(#66532): 뽑기대 무대 — 선택한 알 캡슐·확률 1줄·1회 코인 갱신 */
  { const cap = document.getElementById('aegCapsuleEgg');
    if (cap) { if (AQ_EGG._capSig !== tk) { AQ_EGG._capSig = tk; const f1 = aqEggFilter(tk); cap.innerHTML = '<img src="' + aqEggIcon(tk) + '" alt="" draggable="false"' + (f1 ? ' style="filter:' + f1 + ' drop-shadow(0 8px 12px rgba(8,60,52,.24))"' : '') + '>'; } }
    const stg = document.getElementById('aegStage'); if (stg && stg.setAttribute && stg.getAttribute('data-tier') !== tk) stg.setAttribute('data-tier', tk);
    setT('aegStageName', T.ko || '알');
    setT('aegOdds', aqEggOddsLine(tk));
    setT('aegStageCost', (T.stat && T.stat.label ? T.stat.label + ' · ' : '') + '1회 코인 ' + T.cost); }
  /* 탭 상태 반영 */
  const tab = AQ_EGG.tab || 'hatch';
  md.querySelectorAll('[data-aeg-tab]').forEach(b => { const on = (b.getAttribute('data-aeg-tab') || 'hatch') === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  md.querySelectorAll('[data-aeg-pane]').forEach(pn => { const on = (pn.getAttribute('data-aeg-pane') || 'hatch') === tab; if (on) pn.removeAttribute('hidden'); else pn.setAttribute('hidden', ''); });
  md.querySelectorAll('[data-aeg-tier]').forEach(b => { const k = b.getAttribute('data-aeg-tier'); const t = AQ_EGG_TIERS[k]; b.classList.toggle('on', k === tk); b.disabled = (G.coins || 0) < t.cost; });
  md.querySelectorAll('[data-aeg-amt]').forEach(b => { const a = b.getAttribute('data-aeg-amt'); b.classList.toggle('on', a === (AQ_EGG.amt || '1')); b.disabled = canN < 1 || (a === '5' && canN < 2); });
  const hb = document.getElementById('aegHatchBtn');
  if (hb) {
    const n = aqEggAmtN(G, tk, AQ_EGG.amt || '1');
    hb.disabled = n < 1;
    hb.textContent = n < 1 ? ('코인 부족 · 필요 ' + T.cost) : ('코인 뽑기! (코인 ' + (T.cost * n) + ' · ' + n + '개)');
  }
  const wrapF = document.getElementById('aegFish');
  if (wrapF) {
    const h = aqFishCardsHtml(G);
    if (wrapF.innerHTML !== h) wrapF.innerHTML = h;
  }
  /* v151(#66542): 합치기 탭 — 같은 등급 중복 3→1 상위 등급 랜덤 */
  const wrapM = document.getElementById('aegMerge');
  if (wrapM) {
    const hm = aqMergePaneHtml();
    if (wrapM.innerHTML !== hm) wrapM.innerHTML = hm;
  }
  const wrapR = document.getElementById('aegRank');
  if (wrapR) {
    const rk = aqRanking(G); const list = rk.list;
    let h = '<div class="aeg-rank-h"><b>실시간 순위 TOP 10</b><span>현재 ' + rk.rank + '위 / ' + rk.total + '마리</span></div>';
    h += list.slice(0, 10).map((e, i) => aqEggRankRow(e, i + 1)).join('');
    if (rk.rank > 10) { const me = list[rk.rank - 1]; h += '<div class="aeg-rank-sep"></div>' + aqEggRankRow(me, rk.rank); }
    h += '<div class="aeg-tip">내 순위는 진한 초록 줄로 강조돼요. 더 많이 먹어 순위를 올려요!</div>';
    if (wrapR.innerHTML !== h) wrapR.innerHTML = h;
  }
}
function aqEggRollSpecies(tier){
  const T = AQ_EGG_TIERS[tier] || AQ_EGG_TIERS.normal; const odds = T.odds || {};
  let roll = Math.random(), acc = 0, grade = 'common', seen = 'common';
  for (const g in odds) { seen = g; acc += odds[g]; if (roll <= acc) { grade = g; break; } grade = seen; }
  if (roll > acc) grade = seen; /* v103(#55892): 부동소수점 합 0.999999… 보정 — 마지막 등급(전설)으로 안전 귀결 */
  const pool = AQ_SPECIES_ORDER.filter(k => AQ_FISH_SPECIES[k].grade === grade);
  return pool.length ? pool[(Math.random() * pool.length) | 0] : 'clownfish';
}
/* v114(#57745·#57748): 알 등급별 변종(일반/희귀/전설/신화) 추첨 — 확률은 AQ_EGG_TIERS[tier].vodds */
function aqEggRollVariant(tier){
  const T = AQ_EGG_TIERS[tier] || AQ_EGG_TIERS.normal; const vo = T.vodds || AQ_EGG_TIERS.normal.vodds;
  let roll = Math.random(), acc = 0, last = AQ_VARIANT_ORDER[0];
  for (let i = 0; i < AQ_VARIANT_ORDER.length; i++) { const v = AQ_VARIANT_ORDER[i]; const w = vo[v] || 0; if (w <= 0) continue; last = v; acc += w; if (roll <= acc) return v; }
  return last; /* 부동소수점 합 보정 — 마지막 유효 변종(신화)으로 안전 귀결 */
}
function aqEggDoHatch(){
  const G = AQ.G; if (!G || G.over) return null;
  const tk = AQ_EGG_TIERS[AQ_EGG.tier] ? AQ_EGG.tier : 'normal'; const T = AQ_EGG_TIERS[tk]; const res = document.getElementById('aegResult');
  const n = aqEggAmtN(G, tk, AQ_EGG.amt || '1');
  if (n < 1) { try { V96.sfx('err'); } catch (e) {} if (res) res.innerHTML = '<b>코인이 부족해요!</b><span>필요 코인 ' + T.cost + ' · 보유 ' + (G.coins || 0) + ' — 진주알을 먹거나 상대를 삼키면 코인이 쌓여요.</span>'; return null; }
  G.coins -= T.cost * n;
  const skins = G.aquaSkins || (G.aquaSkins = []);
  const cts = aqCounts(); /* v151(#66542): 중복 물고기 보유 수량 카운트 — 뽑을 때마다 +1 누적 */
  const results = [];
  for (let i = 0; i < n; i++) {
    /* v93(#53175·#55037): 알 등급 실제 능력치 즉시 누적 + 등급 확률로 실제 3D 물고기 1종 부화
       v114(#57745): 종(fishId) × 변종(variant) = 컬렉션 키 fishId_variant — 45종×4등급=180종 */
    const sg = aqEggGrantTierStat(G, tk);
    const pick = aqEggRollSpecies(tk);
    const vk = aqEggRollVariant(tk);
    const key = pick + '_' + vk;
    const def = AQ_FISH_SPECIES[pick]; const vd = AQ_VARIANTS[vk] || AQ_VARIANTS.common;
    const prevCount = cts[key] | 0;
    const isNew = skins.indexOf(key) < 0 && prevCount < 1;
    if (skins.indexOf(key) < 0) skins.push(key);
    cts[key] = prevCount + 1;
    const gd = AQ_SPECIES_GRADE[def.grade] || { ko: '', col: '#5C6B68', ring: '#8FA29D' };
    G.rareN = (G.rareN || 0) + 1; /* v146(#65465): 부화 결과는 보유 목록에만 추가 — 이번 판 출전 물고기(G.aquaSkin·runSkin)는 바꾸지 않는다(크기만 성장) */
    let buffNote = '';
    if (!isNew) { const keys = ['speed', 'growth', 'xp']; const bk = keys[(Math.random() * keys.length) | 0]; G.eggBuf = G.eggBuf || { speed: 0, growth: 0, xp: 0 }; G.eggBuf[bk] = Math.max(G.eggBuf[bk] || 0, 12); buffNote = AQ_HATCH_BUFFS[bk].ko + ' 12초'; }
    results.push({ sp: pick, variant: vk, key: key, ko: def.ko, name: aqCollLabel(key), vko: vd.ko, grade: def.grade, gradeKey: def.grade, gradeKo: gd.ko, gradeCol: gd.col, gradeRing: gd.ring, col: vd.col || '#1E5B52', ring: vd.ring || '#1E5B52', isNew: isNew, count: cts[key], dup: !isNew, dupN: isNew ? 0 : Math.max(1, cts[key] - 1), buffNote: buffNote, tier: tk, tierKo: T.ko, statLine: aqEggStatLine(sg), statPct: sg.pct, statAll: !!sg.all, statKeys: sg.keys.slice(), statsAfter: Object.assign({}, G.stats), bonus: def.bonus, bonusTotals: aqCollBonusTotals(key) });
  }
  aqApplyEggStats(G); /* v146: 알 등급 누적 능력치(+pct)만 반영 — 출전 물고기(runSkin)는 그대로 */
  G.stats = G.stats || { growth: 1, speed: 1, xpMul: 1 };
  const _pvk146 = aqPlayerVisK(G) || 1; if (G.eff > 0) G.size = G.eff / _pvk146; G._pvk = _pvk146; G._pEff = G.eff; G.cm = aqCmOf(aqDispEff(G));
  try { const a = D.game.arcade; a.aquaSkins = skins.slice(); a.aquaCounts = cts; a.aquaHatched = a.aquaHatched || {}; results.forEach(r => { a.aquaHatched[r.key] = (a.aquaHatched[r.key] || 0) + 1; }); a.aquaHatchTotal = (a.aquaHatchTotal || 0) + n; if (D.save) D.save(); } catch (e) {}
  G.hatchN = (G.hatchN || 0) + n; AQ_EGG.last = results.length === 1 ? results[0] : results;
  if (res) res.innerHTML = '';
  try { V96.sfx('fever'); V96.haptic && V96.haptic([14, 26, 14]); } catch (e) {}
  aqEggPlayShow(tk, results);
  aqEggRender();
  return results.length === 1 ? results[0] : results;
}
function aqEggStage(el, st){ try { if (!el) return; if (el.dataset) el.dataset.stage = st; if (el.setAttribute) el.setAttribute('data-stage', st); } catch (e) {} }
function aqEggPlayShow(tk, results){
  const el = document.getElementById('aegPlay'); if (!el) return;
  AQ_EGG._mode = 'hatch'; AQ_EGG._burst = false;
  AQ_EGG._res = results; AQ_EGG._revealed = false; AQ_EGG._fishShown = false; AQ_EGG._fanfare = false;
  el.hidden = false; el.classList.remove('reveal'); if (el.removeAttribute) el.removeAttribute('data-fish');
  aqEggStage(el, 'shake');
  const single = results.length === 1;
  const eggs = document.getElementById('aegPlayEggs');
  if (eggs) eggs.innerHTML = results.map((r, i) => '<span class="aeg-play-egg' + (single ? ' big' : '') + ' s' + (i % 3) + '">' + aqEggImg(tk) + '<i class="aeg-crack" aria-hidden="true"></i></span>').join('');
  const msg = document.getElementById('aegPlayMsg'); if (msg) msg.textContent = results.length > 1 ? results.length + '개의 알이 흔들흔들… 금이 가고 있어요!' : '알이 흔들흔들… 금이 가고 있어요!';
  const sh = document.getElementById('aegShards'); if (sh) sh.innerHTML = '';
  const ok = document.getElementById('aegPlayOk'); if (ok) ok.hidden = true;
  const sk = document.getElementById('aegSkip'); if (sk) sk.hidden = false;
  const resEl = document.getElementById('aegPlayRes'); if (resEl) resEl.innerHTML = '';
  const fsh0 = document.getElementById('aegPlayFish'); if (fsh0) fsh0.innerHTML = '';
  if (AQ_EGG._t1) { clearTimeout(AQ_EGG._t1); AQ_EGG._t1 = null; }
  if (AQ_EGG._t2) { clearTimeout(AQ_EGG._t2); AQ_EGG._t2 = null; }
  if (AQ_EGG._t3) { clearTimeout(AQ_EGG._t3); AQ_EGG._t3 = null; }
  /* v151(#66532): 3단계 부화 연출 — ① 흔들림+금 → ② 섬광·빛살·파편 → ③ 결과 카드
     v162(#68813): ② 번쩍 피크(126ms)에 물고기 등장 → 반짝 여운 750ms → 876ms 뒤 결과 카드 */
  AQ_EGG._t1 = setTimeout(() => { AQ_EGG._t1 = null; aqEggBurst(); }, results.length > 1 ? 900 : 1050);
}
function aqEggBurst(){
  const el = document.getElementById('aegPlay'); if (!el || el.hidden) return;
  if (AQ_EGG._revealed || AQ_EGG._burst) return;
  AQ_EGG._burst = true;
  if (AQ_EGG._t1) { clearTimeout(AQ_EGG._t1); AQ_EGG._t1 = null; }
  aqEggStage(el, 'burst');
  const sh = document.getElementById('aegShards');
  if (sh) {
    let s = ''; const N = 12;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 360 + (i % 3) * 7; const d = 68 + (i % 4) * 24;
      const dx = Math.round(Math.cos(a * Math.PI / 180) * d), dy = Math.round(Math.sin(a * Math.PI / 180) * d);
      s += '<i style="--dx:' + dx + 'px;--dy:' + dy + 'px;--rot:' + ((i * 67) % 360) + 'deg;--d:' + (i % 3) + '"></i>';
    }
    sh.innerHTML = s;
  }
  const sk = document.getElementById('aegSkip'); if (sk) sk.hidden = true;
  /* v162(#68813): 번쩍 피크에 나타날 물고기 레이어를 미리 채워 둔다(CSS 가 .126s 지연으로 피크 순간에 띄운다) */
  const fsh = document.getElementById('aegPlayFish');
  if (fsh) {
    const rs = AQ_EGG._res || []; const single = rs.length === 1;
    fsh.innerHTML = rs.slice(0, 9).map(r => '<span class="aeg-pf' + (single ? ' big' : '') + '">' + aqSpThumbHtml(r.sp, { variant: r.variant || 'common', ring: true }) + '</span>').join('');
  }
  try { V96.sfx('select'); V96.haptic && V96.haptic([8, 18, 26]); } catch (e) {}
  if (AQ_EGG._t2) { clearTimeout(AQ_EGG._t2); AQ_EGG._t2 = null; }
  if (AQ_EGG._t3) { clearTimeout(AQ_EGG._t3); AQ_EGG._t3 = null; }
  AQ_EGG._t3 = setTimeout(() => { AQ_EGG._t3 = null; aqEggFishShow(); }, AQ_EGG_FLASH_PEAK_MS);
  AQ_EGG._t2 = setTimeout(() => { AQ_EGG._t2 = null; aqEggReveal(); }, AQ_EGG_REVEAL_MS);
}
/* v162(#68813): 번쩍 피크 순간 — 물고기 등장과 동시에 부화 팡파르(eggHatch)·징글·진동 */
function aqEggFishShow(){
  if (AQ_EGG._revealed || AQ_EGG._fishShown) return false;
  const el = document.getElementById('aegPlay'); if (!el || el.hidden) return false;
  AQ_EGG._fishShown = true;
  if (AQ_EGG._t3) { clearTimeout(AQ_EGG._t3); AQ_EGG._t3 = null; }
  try { if (el.setAttribute) el.setAttribute('data-fish', '1'); } catch (e) {}
  if (!AQ_EGG._fanfare) {
    AQ_EGG._fanfare = true;
    try { const S = window.GameAudio || {}; if (S.eggHatch) S.eggHatch(); } catch (e) {} /* v111: 알까기 부화 팡파르 */
    try { V96.sfx('jingle'); V96.haptic && V96.haptic([12, 20, 12]); } catch (e) {}
  }
  return true;
}
function aqEggReveal(){
  const el = document.getElementById('aegPlay'); if (!el || el.hidden) return;
  if (AQ_EGG._t1) { clearTimeout(AQ_EGG._t1); AQ_EGG._t1 = null; }
  if (AQ_EGG._t2) { clearTimeout(AQ_EGG._t2); AQ_EGG._t2 = null; }
  if (AQ_EGG._t3) { clearTimeout(AQ_EGG._t3); AQ_EGG._t3 = null; }
  if (AQ_EGG._revealed) return;
  AQ_EGG._revealed = true; AQ_EGG._burst = false; AQ_EGG._fishShown = true;
  aqEggStage(el, 'reveal');
  /* 팡파르는 번쩍 피크(aqEggFishShow)에서 울렸다 — 스킵으로 바로 결과가 뜬 경우에만 여기서 한 번 울린다 */
  if (!AQ_EGG._fanfare) { AQ_EGG._fanfare = true; try { const S = window.GameAudio || {}; if (S.eggHatch) S.eggHatch(); } catch (e) {} } /* v111: 알까기 부화 팡파르 */
  { const fsh = document.getElementById('aegPlayFish'); if (fsh) fsh.innerHTML = ''; try { if (el.removeAttribute) el.removeAttribute('data-fish'); } catch (e) {} }
  const results = AQ_EGG._res || []; const merged = AQ_EGG._mode === 'merge';
  const resEl = document.getElementById('aegPlayRes');
  if (resEl) {
    const single = results.length === 1;
    /* v95(#55293): 빈 상단 여백에 '부화 결과! (N마리)' 1줄 제목 — 기존 색·글꼴 상속 + 인라인만 사용 (arcade-play.css 무수정) */
    let h = '<div class="aeg-res-title" style="width:100%;text-align:center;font-size:16px;font-weight:900;color:#1E5B52;line-height:1.2;letter-spacing:-0.01em;white-space:nowrap;">' + (merged ? '합성 성공!' : '부화 결과!') + ' <span style="color:#B4520A;">(' + results.length + '마리)</span></div>';
    h += '<div class="aeg-resgrid' + (single ? ' single' : '') + '">';
    results.forEach(r => {
      const bn = aqBonusShort(r.bonusTotals || aqCollBonusTotals(r.key || (r.sp + '_' + (r.variant || 'common'))));
      const gko = r.gradeKo || (AQ_SPECIES_GRADE[r.grade] || {}).ko || '';
      const gcol = r.gradeCol || (AQ_SPECIES_GRADE[r.grade] || {}).col || '#5C6B68';
      h += '<div class="aeg-rc' + (r.isNew ? ' new' : '') + (single ? ' single' : '') + (r.merged ? ' merged' : '') + '"' + (r.variant && r.variant !== 'common' ? ' style="border-color:' + r.ring + '"' : '') + '>' +
        '<span class="aeg-rc-th">' + aqSpThumbHtml(r.sp, { variant: r.variant || 'common', ring: true }) + (gko ? '<em class="aeg-grade" style="background:' + gcol + '">' + _aegEsc(gko) + '</em>' : '') + '</span>' +
        '<span class="tx"><b>' + _aegEsc(r.name || r.ko) + '</b>' +
        '<small style="color:' + r.col + '">' + _aegEsc(r.vko || '') + (r.tierKo ? ' · ' + _aegEsc(r.tierKo) : '') + '</small>' +
        '<small>' + _aegEsc(bn) + '</small>' +
        (r.statLine ? '<small class="st" style="color:#0F5E55;font-weight:900">알 능력치: ' + _aegEsc(r.statLine) + '</small>' : '') +
        (r.isNew
          ? '<small class="nw new" style="color:#B4520A">' + (r.merged ? 'NEW! 새 물고기 획득! 다음 판에 출전!' : 'NEW! 새 물고기 · 다음 판에 출전!') + '</small>'
          : '<small class="nw dup" style="color:#1E5B52">중복 +1! (보유 ' + (r.count || 2) + '마리) · ' + _aegEsc(r.buffNote || '다음 판에 출전') + '</small>') +
        '</span></div>';
    });
    h += '</div>';
    resEl.innerHTML = h;
  }
  el.classList.add('reveal');
  const sk = document.getElementById('aegSkip'); if (sk) sk.hidden = true;
  const ok = document.getElementById('aegPlayOk'); if (ok) ok.hidden = false;
  try { V96.sfx('jingle'); V96.haptic && V96.haptic([12, 20, 12]); } catch (e) {}
}
function aqEggPlayClose(){
  const el = document.getElementById('aegPlay'); if (!el) return;
  if (!AQ_EGG._revealed) { aqEggReveal(); return; }
  if (AQ_EGG._t1) { clearTimeout(AQ_EGG._t1); AQ_EGG._t1 = null; }
  if (AQ_EGG._t2) { clearTimeout(AQ_EGG._t2); AQ_EGG._t2 = null; }
  if (AQ_EGG._t3) { clearTimeout(AQ_EGG._t3); AQ_EGG._t3 = null; }
  el.hidden = true; el.classList.remove('reveal'); aqEggStage(el, 'idle'); AQ_EGG._revealed = false; AQ_EGG._mode = 'hatch'; AQ_EGG._burst = false; AQ_EGG._fishShown = false;
  aqEggRender();
}
/* ================================================================ v151(#66542): 중복 물고기 3→1 상위 등급 랜덤 합성 UI·연출 */
function aqMergePaneHtml(){
  const cts = aqCounts();
  const sel = aqMergeSelValid();
  const selGrade = aqMergeSelGrade();
  const avail = {}; AQ_EGG_GRADE_ORDER.forEach(function(g){ avail[g] = aqMergeGradeAvail(g); });
  const bestAvail = Math.min(AQ_MERGE_NEED, Math.max.apply(null, AQ_EGG_GRADE_ORDER.map(function(g){ return avail[g]; })));
  const ready = sel.length === AQ_MERGE_NEED;
  const toGrade = selGrade ? (AQ_EGG_GRADE_NEXT[selGrade] || selGrade) : null;
  const legendReady = ready && selGrade === 'legendary';
  let h = '';
  h += '<div class="aeg-mhead"><b>중복 3 → 1 · 상위 등급 랜덤!</b><span>같은 등급 중복 물고기 3마리를 합치면 한 단계 위 등급 물고기 1마리를 확정 획득!</span></div>';
  h += '<div class="aeg-mgrades">';
  AQ_EGG_GRADE_ORDER.forEach(function(g){ const gd = AQ_SPECIES_GRADE[g] || { ko: g, col: '#1E5B52' }; const av = avail[g];
    h += '<i class="aeg-mgrade' + (av >= AQ_MERGE_NEED ? ' full' : '') + '" style="--gc:' + (gd.col || '#1E5B52') + '"><em>' + _aegEsc(gd.ko) + '</em><b>' + Math.min(AQ_MERGE_NEED, av) + '/' + AQ_MERGE_NEED + '</b></i>'; });
  h += '</div>';
  h += '<div class="aeg-mslots">';
  for (let i = 0; i < AQ_MERGE_NEED; i++) {
    const k = sel[i];
    if (k) { const p = aqCollParse(k); h += '<span class="aeg-mslot on">' + (p ? aqSpThumbHtml(p.fishId, { variant: p.variant, ring: false }) : '') + '</span>'; }
    else h += '<span class="aeg-mslot">+</span>';
  }
  h += '<span class="aeg-mslot arr" aria-hidden="true">→</span>';
  h += '<button type="button" class="aeg-mauto" id="aegMergeAuto">자동 선택</button>';
  h += '<button type="button" class="aeg-mclear" id="aegMergeClear">비우기</button>';
  h += '</div>';
  if (ready) {
    h += '<div class="aeg-mstatus ready" id="aegMergeStatus">준비 완료! ' + _aegEsc(aqMergeGradeKo(selGrade)) + ' 3마리 → ' + _aegEsc(aqMergeGradeKo(toGrade)) + ' 랜덤 1마리' + (legendReady ? ' (전설 재합성)' : ' 확정!') + '</div>';
  } else if (sel.length > 0) {
    h += '<div class="aeg-mstatus" id="aegMergeStatus">같은 등급 ' + sel.length + '/' + AQ_MERGE_NEED + ' 모으면 합칠 수 있어요</div>';
  } else if (bestAvail < AQ_MERGE_NEED) {
    h += '<div class="aeg-mstatus" id="aegMergeStatus">같은 등급 ' + bestAvail + '/' + AQ_MERGE_NEED + ' 모으면 합칠 수 있어요</div>';
  } else {
    h += '<div class="aeg-mstatus" id="aegMergeStatus">자동 선택을 누르거나 아래 중복 물고기 3마리를 탭해 고르세요!</div>';
  }
  h += '<button type="button" class="aeg-merge-btn" id="aegMergeBtn"' + (ready ? '' : ' disabled') + '>' + (legendReady ? '전설 재합성!' : '합치기!') + '</button>';
  h += '<button type="button" class="aeg-refund-btn" id="aegMergeRefund"' + (legendReady ? '' : ' hidden') + '>또는 코인 +' + AQ_MERGE_REFUND + ' 환급</button>';
  h += '<div class="aeg-mnote">최고 등급(전설) 중복은 전설 1마리 재합성 또는 코인 ' + AQ_MERGE_REFUND + ' 환급! · 일반→희귀→영웅→전설 순서로 승급!</div>';
  /* 재료 카드 — 보유 2마리 이상인 중복 물고기 (등급 높은 순 · 보유 많은 순) */
  const keys = Object.keys(cts).filter(function(k){ return (cts[k] | 0) >= 2 && aqCollParse(k); });
  keys.sort(function(a, b){
    const ga = AQ_SPECIES_GRADE[aqMergeGradeOf(a)] ? AQ_SPECIES_GRADE[aqMergeGradeOf(a)].order : 0, gb = AQ_SPECIES_GRADE[aqMergeGradeOf(b)] ? AQ_SPECIES_GRADE[aqMergeGradeOf(b)].order : 0;
    const d0 = ga - gb; if (d0) return d0;
    const d1 = (cts[b] | 0) - (cts[a] | 0); if (d1) return d1;
    const ia = AQ_SPECIES_ORDER.indexOf(aqCollBase(a)), ib = AQ_SPECIES_ORDER.indexOf(aqCollBase(b));
    const cv = aqCollVar(a), dv = aqCollVar(b);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || (cv < dv ? -1 : cv > dv ? 1 : 0);
  });
  h += '<div class="aeg-mgrid" id="aegMergeGrid">';
  if (!keys.length) {
    h += '<div class="aeg-mempty">아직 중복 물고기가 없어요 — 알을 뽑아서 같은 물고기가 2마리 이상 나오면 합칠 수 있어요!</div>';
  } else {
    keys.forEach(function(k){
      const p = aqCollParse(k); const sp = AQ_FISH_SPECIES[p.fishId]; const vd = AQ_VARIANTS[p.variant] || AQ_VARIANTS.common; const gd = AQ_SPECIES_GRADE[sp.grade] || {};
      const lim = aqMergeKeyLimit(k); const used = sel.filter(function(x){ return x === k; }).length;
      h += '<button type="button" class="aeg-mcard' + (used ? ' on' : '') + '" data-aeg-mkey="' + _aegEsc(k) + '"' + (lim < 1 ? ' disabled' : '') + '>' +
        aqSpThumbHtml(p.fishId, { variant: p.variant, ring: true }) +
        '<span class="tx"><b>' + _aegEsc(vd.prefix + sp.ko) + '</b>' +
        '<small style="color:' + (gd.col || '#5C6B68') + '">' + _aegEsc(gd.ko || '') + ' · 보유 ×' + (cts[k] | 0) + '</small>' +
        '<em class="' + (used ? 'sel' : '') + '">' + (used ? '선택 ' + used + '/' + lim : '선택 가능 ' + lim) + '</em></span></button>';
    });
  }
  h += '</div>';
  h += '<div class="aeg-tip">재료 3마리는 차감되고, 결과는 한 단계 위 등급(일반→희귀→영웅→전설) 중 무작위 1마리 확정! 처음 보는 물고기는 NEW! 로 도감에 등록돼요.</div>';
  return h;
}
function aqMergeConsume(sel){
  const cts = aqCounts();
  const used = {};
  for (let i = 0; i < sel.length; i++) {
    const k = sel[i]; if (!k) return false;
    used[k] = (used[k] || 0) + 1;
    if (used[k] > aqMergeKeyLimit(k)) return false; /* 한도 초과 — 차감 전에 차단 */
  }
  const a = aqArcadeFile(); const G = AQ.G;
  for (const k in used) {
    cts[k] = Math.max(0, (cts[k] | 0) - used[k]);
    if (cts[k] <= 0) {
      /* 중복 소진 — 보유 목록에서 제거(수량 0 은 aqPickOwned 가 제외 · 부화 기록은 남는다) */
      try { if (Array.isArray(a.aquaSkins)) { const i = a.aquaSkins.indexOf(k); if (i >= 0) a.aquaSkins.splice(i, 1); } } catch (e) {}
      try { if (G && Array.isArray(G.aquaSkins)) { const i = G.aquaSkins.indexOf(k); if (i >= 0) G.aquaSkins.splice(i, 1); } } catch (e) {}
    }
  }
  a.aquaCounts = cts;
  return true;
}
function aqEggMergeDo(){
  const G = AQ.G; if (!G || G.over) return null;
  const sel = aqMergeSelValid();
  if (sel.length !== AQ_MERGE_NEED) { try { V96.sfx('err'); } catch (e) {} return null; }
  const fromGrade = aqMergeGradeOf(sel[0]);
  if (!fromGrade || sel.some(function(k){ return aqMergeGradeOf(k) !== fromGrade; })) { try { V96.sfx('err'); } catch (e) {} return null; }
  if (!aqMergeConsume(sel)) { try { V96.sfx('err'); } catch (e) {} return null; }
  const cts = aqCounts(); const a = aqArcadeFile();
  const toGrade = AQ_EGG_GRADE_NEXT[fromGrade] || fromGrade;
  const pool = AQ_SPECIES_ORDER.filter(function(k){ return AQ_FISH_SPECIES[k].grade === toGrade; });
  const pick = pool.length ? pool[(Math.random() * pool.length) | 0] : 'clownfish';
  const vk = aqMergeRollVariant();
  const key = pick + '_' + vk;
  const def = AQ_FISH_SPECIES[pick]; const vd = AQ_VARIANTS[vk] || AQ_VARIANTS.common;
  const gd = AQ_SPECIES_GRADE[def.grade] || { ko: '', col: '#5C6B68', ring: '#8FA29D' };
  const prevCount = cts[key] | 0;
  const isNew = prevCount < 1;
  if (!Array.isArray(a.aquaSkins)) a.aquaSkins = Array.isArray(G.aquaSkins) ? G.aquaSkins.slice() : [];
  if (!Array.isArray(G.aquaSkins)) G.aquaSkins = a.aquaSkins.slice();
  if (a.aquaSkins.indexOf(key) < 0) a.aquaSkins.push(key);
  if (G.aquaSkins.indexOf(key) < 0) G.aquaSkins.push(key);
  cts[key] = prevCount + 1;
  a.aquaCounts = cts;
  a.aquaMergeN = (a.aquaMergeN || 0) + 1;
  if (D.save) D.save();
  const res = { sp: pick, variant: vk, key: key, ko: def.ko, name: aqCollLabel(key), vko: vd.ko, grade: def.grade, gradeKey: def.grade, gradeKo: gd.ko, gradeCol: gd.col, gradeRing: gd.ring, col: vd.col || '#1E5B52', ring: vd.ring || '#1E5B52', isNew: isNew, count: cts[key], dup: !isNew, dupN: isNew ? 0 : Math.max(1, cts[key] - 1), merged: true, tier: 'merge', tierKo: '합성', fromGrade: fromGrade, fromGradeKo: aqMergeGradeKo(fromGrade), toGrade: toGrade, toGradeKo: aqMergeGradeKo(toGrade), mats: sel.slice(), statLine: '', statPct: 0, statAll: false, statKeys: [], bonus: def.bonus, bonusTotals: aqCollBonusTotals(key), buffNote: '다음 판부터 고를 수 있어요' };
  AQ_EGG.mergeLast = res; AQ_EGG.mergeSel = [];
  try { V96.sfx('fever'); V96.haptic && V96.haptic([14, 26, 14]); } catch (e) {}
  aqMergePlayShow(sel, res);
  aqEggRender();
  return res;
}
function aqEggMergeRefund(){
  const G = AQ.G; if (!G) return null;
  const sel = aqMergeSelValid();
  if (sel.length !== AQ_MERGE_NEED) return null;
  if (aqMergeSelGrade() !== 'legendary') return null;
  if (!aqMergeConsume(sel)) return null;
  const cts = aqCounts(); const a = aqArcadeFile(); a.aquaCounts = cts;
  G.coins = (G.coins || 0) + AQ_MERGE_REFUND;
  AQ_EGG.mergeSel = [];
  if (D.save) D.save();
  try { V96.sfx('select'); } catch (e) {}
  try { aqToast(G, '전설 중복 3마리 → 코인 +' + AQ_MERGE_REFUND + ' 환급!', '#FFE066', 1.8); } catch (e) {}
  aqEggRender();
  return { refund: AQ_MERGE_REFUND, coins: G.coins, mats: sel.slice() };
}
function aqMergePlayShow(mats, res){
  const el = document.getElementById('aegPlay'); if (!el) return;
  AQ_EGG._mode = 'merge'; AQ_EGG._burst = false;
  AQ_EGG._res = [res]; AQ_EGG._revealed = false; AQ_EGG._fishShown = false; AQ_EGG._fanfare = false;
  el.hidden = false; el.classList.remove('reveal'); if (el.removeAttribute) el.removeAttribute('data-fish');
  { const fshM = document.getElementById('aegPlayFish'); if (fshM) fshM.innerHTML = ''; }
  aqEggStage(el, 'merge');
  const eggs = document.getElementById('aegPlayEggs');
  if (eggs) {
    let m = '<div class="aeg-mmerge">';
    for (let i = 0; i < mats.length; i++) { const p = aqCollParse(mats[i]); if (!p) continue; m += '<span class="aeg-mmat m' + i + '">' + aqSpThumbHtml(p.fishId, { variant: p.variant, ring: false }) + '</span>'; }
    m += '<span class="aeg-mplus" aria-hidden="true">→</span></div>';
    eggs.innerHTML = m;
  }
  const msg = document.getElementById('aegPlayMsg'); if (msg) msg.textContent = '같은 등급 3마리를 합성하는 중…';
  const sh = document.getElementById('aegShards'); if (sh) sh.innerHTML = '';
  const ok = document.getElementById('aegPlayOk'); if (ok) ok.hidden = true;
  const sk = document.getElementById('aegSkip'); if (sk) sk.hidden = false;
  const resEl = document.getElementById('aegPlayRes'); if (resEl) resEl.innerHTML = '';
  if (AQ_EGG._t1) { clearTimeout(AQ_EGG._t1); AQ_EGG._t1 = null; }
  if (AQ_EGG._t2) { clearTimeout(AQ_EGG._t2); AQ_EGG._t2 = null; }
  if (AQ_EGG._t3) { clearTimeout(AQ_EGG._t3); AQ_EGG._t3 = null; }
  AQ_EGG._t1 = setTimeout(() => { AQ_EGG._t1 = null; aqEggBurst(); }, 680);
}
function aqEggEquip(sk){
  const G = AQ.G; if (!G) return null;
  const key = aqCollNorm(sk);
  if (!key || (G.aquaSkins || []).indexOf(key) < 0) return null;
  /* v146(#65465): 판이 도는 동안에는 출전 물고기를 바꾸지 않는다 — 고른 물고기는 끝까지 고정(크기만 성장).
     이번 판 도중 모달에서 탭한 물고기는 '다음 판 출전'으로 예약 저장만 한다 */
  if (G.active && !G.over) {
    if (key === (G.runSkin || aqCollNorm(G.aquaSkin))) return key;
    try { const a = D.game.arcade; a.aquaSkin = key; a.aquaSkins = (G.aquaSkins || []).slice(); if (D.save) D.save(); } catch (e) {}
    aqToast(G, aqCollLabel(key) + ' — 다음 판에 출전! 이번 판은 ' + aqPlayerSpName(G) + ' 고정', '#FFE066', 1.7);
    try { V96.sfx('select'); } catch (e) {}
    aqEggRender(); return key;
  }
  aqSkinSet(G, key); /* v111: eff 유지 리베이스 — 스킨 장착 순간 크기 튐 0 */
  try { const a = D.game.arcade; a.aquaSkin = key; a.aquaSkins = (G.aquaSkins || []).slice(); if (D.save) D.save(); } catch (e) {}
  try { V96.sfx('select'); } catch (e) {}
  aqEggRender(); return key;
}
/* ================================================================ 5) 상태 · 테스트 API */
W.aquaState = function(){
  const G = AQ.G; if (!G) return null;
  const rk = aqRanking(G);
  return {
    active: !!G.active, over: G.over, won: G.won, stage: G.stage, t: +G.t.toFixed(2), dur: G.dur, timeLeft: +Math.max(0, G.dur - G.t).toFixed(2), infinite: true, elapsed: +G.t.toFixed(2), endReason: G.endReason || null, goalReached: !!G.goalReached, outcome: G.outcome || null, lastEnd: AQ._lastEnd ? Object.assign({}, AQ._lastEnd) : null, biome: { idx: aqBiomeIdx(G.stage), name: AQ_BIOME_NAMES[aqBiomeIdx(G.stage)], short: AQ_BIOME_SHORT[aqBiomeIdx(G.stage)] },
    coins: G.coins || 0, statLv: Object.assign({}, G.statLv), stats: Object.assign({}, G.stats), nextIntroT: +(G.nextIntroT || 0).toFixed(1), introN: G.introN || 0, intruders: G.intruders || 0, lastIntruder: G.lastIntruder || null, best: Object.assign({}, G.best || {}),
    schools: G.schools.map(s => ({ x: Math.round(s.x), y: Math.round(s.y) })), pellets: G.foods.filter(f => f.sp === 'pellet' && !f.dead).length, eggs: G.foods.filter(f => f.sp === 'egg' && !f.dead).length, chests: G.foods.filter(f => f.sp === 'chest' && !f.dead).length, smalls: G.foods.filter(f => f.small && !f.dead).length, rainbows: G.foods.filter(f => f.rainbow && !f.dead).length, chipRects: (G.chipRects || []).length,
    eggHatch: G.eggHatch ? { kind: G.eggHatch.kind, key: G.eggHatch.key, ko: G.eggHatch.ko, desc: G.eggHatch.desc, statLine: G.eggHatch.statLine || null, totalLine: G.eggHatch.totalLine || null, tier: G.eggHatch.tier || null, t: +G.eggHatch.t.toFixed(2), dur: G.eggHatch.dur } : null, eggBuf: Object.assign({}, G.eggBuf || {}), eggPct: Object.assign({}, (G.eggBuf && G.eggBuf.pct) || { growth: 0, speed: 0, xpMul: 0 }), eggTierN: Object.assign({}, (G.eggBuf && G.eggBuf.tierN) || {}), hatchN: G.hatchN || 0, rareN: G.rareN || 0,
    aquaSkin: G.aquaSkin || null, aquaSkins: (G.aquaSkins || []).slice(), variant: G.variantInfo ? Object.assign({}, G.variantInfo, { bonusPct: Object.assign({}, G.variantInfo.bonusPct) }) : null,
    speed: { lvScale: +(G.speedScale || aqSpeedScale(G.lv)).toFixed(3), curve: +(G.spdCurve || 0).toFixed(3), maxSpd: +(G.maxSpd || 0).toFixed(1) },
    eggUi: { btn: !!document.getElementById('aquaEggBtn'), modalOpen: !!(document.getElementById('aquaEggModal') && document.getElementById('aquaEggModal').classList.contains('open')), tab: AQ_EGG.tab || 'hatch', amt: AQ_EGG.amt || '1', vfilter: AQ_EGG.vfilter || 'all', bodyAegOpen: !!(document.body && document.body.classList.contains('aeg-open')), tier: AQ_EGG.tier, last: AQ_EGG.last, canN: AQ.G ? Math.floor((AQ.G.coins || 0) / ((AQ_EGG_TIERS[AQ_EGG.tier] || AQ_EGG_TIERS.normal).cost)) : 0, owned: aqSpeciesOwned(AQ.G), total: AQ_COLLECTION_TOTAL, speciesTotal: AQ_SPECIES_TOTAL, equipped: (AQ.G && AQ.G.aquaSkin) || null, play: !!(document.getElementById('aegPlay') && !document.getElementById('aegPlay').hidden), revealed: !!AQ_EGG._revealed, stage: (function(){ try { const el = document.getElementById('aegPlay'); return (el && el.dataset && el.dataset.stage) || null; } catch (e) { return null; } })(), mode: AQ_EGG._mode || 'hatch', merge: aqMergeState(), counts: (function(){ try { return Object.assign({}, aqCounts()); } catch (e) { return {}; } })(), hatched: (D.game && D.game.arcade && D.game.arcade.aquaHatched) || {}, tiers: Object.keys(AQ_EGG_TIERS).map(k => ({ k: k, ko: AQ_EGG_TIERS[k].ko, cost: AQ_EGG_TIERS[k].cost, desc: AQ_EGG_TIERS[k].desc, stat: Object.assign({}, AQ_EGG_TIERS[k].stat), odds: Object.assign({}, AQ_EGG_TIERS[k].odds), vodds: Object.assign({}, AQ_EGG_TIERS[k].vodds || {}), filter: AQ_EGG_TIERS[k].tint || '' })) }, rares: G.foods.filter(f => f.gold && !f.dead).map(f => ({ x: Math.round(f.x), y: Math.round(f.y), rainbow: !!f.rainbow, xp: f.xp })),
    lv: G.lv, prevLv: G.prevLv || 1, xp: G.xp, xpNeed: aqNeed(G.lv), size: +G.size.toFixed(1), eff: +(G._pEff || aqPlayerEff(G)).toFixed(1), cm: G.cm, cmTxt: formatAqSize(G.cm), eatCm: +(G.eatCm || 0).toFixed(1), eatEff: +(G.eatEff || 0).toFixed(3), score: G.score,
    hidden: !!G.hidden, hideId: G.hideId || null, hideKind: G.hideKind || null, hiddenOpacity: AQ_HIDDEN_OPACITY, covers: AQ_COVERS.length, coverList: AQ_COVERS.map(c => ({ id: c.id, kind: c.kind, x: c.x, y: c.y, r: c.r, safeMaxCm: c.safeMaxCm })), meshLen: +aqMeshLenOfEff(G._pEff || aqPlayerEff(G)).toFixed(3),
    /* v127(#58565): 성장 scale 팝 상태 — 3D 메시 확대 탄성 검증용 */
    growPop: { amp: +(G.growPopAmp || 0).toFixed(3), t: +(G.growPopT || 0).toFixed(3), n: G.growPopN || 0, peak: +(G.growPopPeak || 0).toFixed(3), why: G.growPopWhy || null, factor: +aqGrowPopFactor(G.growPopAmp || 0, G.growPopT || 0).toFixed(4) },
    /* v147: 포식 히트스탑 상태 — t>0 이면 그 프레임 월드 정지(25~40ms) */
    hitstop: { t: +(G.hitstopT || 0).toFixed(3), n: G.hitstopN || 0, peak: +(G.hitstopPeak || 0).toFixed(3), min: AQ_HITSTOP_MIN, max: AQ_HITSTOP_MAX },
    combo: G.combo, bestCombo: G.bestCombo, eats: G.eats, goldEats: G.goldEats, rivalEats: G.rivalEats, levelUps: G.levelUps,
    feverT: +G.feverT.toFixed(2), boostT: +G.boostT.toFixed(2), boostCd: +G.boostCd.toFixed(2), boostEnergy: +(G.boostEnergy || 0).toFixed(2), boostHold: !!G.boostHold, boostHoldId: G.boostHoldId == null ? null : G.boostHoldId, boostMinT: +(G.boostMinT || 0).toFixed(2), boostBurstMax: +(G.boostBurstMax || 0).toFixed(2), boostMax: AQ_BOOST_MAX, boostRecharge: AQ_BOOST_RECHARGE, boostDomBound: !!(_AQ_BOOST_BTN && _AQ_BOOST_BTN._aqHold),
    zoom: { autoView: +G.autoView.toFixed(0), manual: +G.zoomMul.toFixed(3), target: +(G.zoomTarget == null ? G.zoomMul : G.zoomTarget).toFixed(3), auto: +(G.autoZoom || 1).toFixed(3), eff: +(G.zoomEff || 1).toFixed(3), effZoom: +(G.zoomEff || 1).toFixed(3), scale: +G.scale.toFixed(3), viewW: Math.round(AQW / G.scale), viewH: Math.round(AQH / G.scale) },
    cam: { x: +G.camX.toFixed(1), y: +G.camY.toFixed(1) },
    /* v116(#58484·#58546): 하단 잘림·바닥 노출 검증용 — 화면 좌표(logical)로 환산한 플레이어·바닥선 */
    view: (function(){ const vhNow = G.viewH || (AQH / Math.max(0.01, G.scale || 1)); const lim = aqCamLimits(vhNow); return { AQW: AQW, AQH: AQH, scale: +G.scale.toFixed(4), viewH: Math.round(vhNow), viewMaxLog: +AQ_VIEW_MAX_LOG.toFixed(1), camMin: +lim.min.toFixed(1), camMax: +lim.max.toFixed(1), floorLineY: AQ_FLOOR_LINE_LOG, floorScreenY: +(((AQ_FLOOR_LINE_LOG - G.camY) * G.scale) + AQH / 2).toFixed(1), floorBand: +clamp((AQH - (((AQ_FLOOR_LINE_LOG - G.camY) * G.scale) + AQH / 2)) / AQH, 0, 1).toFixed(3), playerScreenY: +(((G.p.y - G.camY) * G.scale) + AQH / 2).toFixed(1), playerScreenX: +(((G.p.x - G.camX) * G.scale) + AQW / 2).toFixed(1), safeBottomCss: AQ_BOTTOM_SAFE_CSS, vp: { w: window.innerWidth || 0, h: +aqViewportH().toFixed(1) } }; })(),
    rankMini: { rows: (function(){ try { return aqRankMiniRows(G).length; } catch (e) { return 0; } })(), meRow: (function(){ try { const rs = aqRankMiniRows(G); const i = rs.findIndex(r => r.me); return i >= 0 ? rs[i] : null; } catch (e) { return null; } })() },
    world: { w: AWW, h: AWH }, player: { x: +G.p.x.toFixed(1), y: +G.p.y.toFixed(1), vx: +G.p.vx.toFixed(1), vy: +G.p.vy.toFixed(1) },
    foods: G.foods.filter(f => !f.dead).length, golds: G.foods.filter(f => f.gold && !f.dead).length, foodsGoldT: +G.goldT.toFixed(1),
    rivals: G.rivals.map((r, i) => { const rel = aqRelVis(G, r, i); return { name: r.name, art: r.art, lv: r.lv, xp: r.xp, size: +r.size.toFixed(1), sizeRaw: r.size, base: r.base, eatCm: +(r.eatCm || 0).toFixed(1), eatEff: +(r.eatEff || 0).toFixed(3), eff: +rel.rEff.toFixed(1), cm: rel.rCm, pCm: rel.pCm, alive: r.alive, x: +r.x.toFixed(0), y: +r.y.toFixed(0), intruder: !!r.intruder, kind: r.tKind || null, lastEat: r.lastEat || null, rel: +rel.ratio.toFixed(3), danger: rel.dangerous, edible: rel.canEat, dash: r.dashPhase || null, dashCd: +(r.dashCd || 0).toFixed(1), stunT: +(r.stunT || 0).toFixed(2), hidden: !!r.hidden, hideId: r.hideId || null, labelColor: rel.dangerous ? '#FF4D4F' : rel.canEat ? '#2CE574' : '#FFE169', trait: r.trait || null, traitKo: AQ_TRAIT_KO[r.trait] || null, hangT: +(r.hangT || 0).toFixed(2), evadeT: +(r.evadeT || 0).toFixed(2), stolenT: +(r.stolenT || 0).toFixed(2), chat: r.chat ? { text: r.chat.text, t: +r.chat.t.toFixed(2), dur: r.chat.dur } : null, hd: r.hdA != null ? +r.hdA.toFixed(3) : null }; }),
    rivalsAlive: G.rivals.filter(r => r.alive).length,
    human: (function(){ const h = aqHumanState(G); return { hangs: h.hangs, steals: h.steals, evades: h.evades, chats: h.chats, chatLog: h.chatLog.slice(), chatGap: +(G._chatGap || 0).toFixed(2) }; })(),
    top5: rk.top5.map((e, i) => ({ rank: i + 1, name: e.name, isPlayer: !!e.isPlayer, cm: e.cm, lv: e.lv })),
    allRanks: rk.list.map((e, i) => ({ rank: i + 1, name: e.name, isPlayer: !!e.isPlayer, cm: e.cm })), rank: rk.rank,
    rankExpanded: aqRanksExpanded(G), rankScroll: Math.round(G.rankScroll || 0), rankMaxScroll: aqRankGeom(G).maxScroll, rankViewH: aqRankGeom(G).viewH + 0, rankCount: rk.list.length, rankDrag: !!G.rankDrag, rankVel: Math.round(G.rankVel || 0), pVisK: +(G._pvk || aqPlayerVisK(G)).toFixed(2), rVisK: G.rivals.map(function(r, i){ return +(r._vk || aqVisKof(r.art, i + (G.stage | 0))).toFixed(2); }),
    protectT: +(G.protectT || 0).toFixed(2), warnCd: +(G.warnCd || 0).toFixed(2), bumpT: +(G.p.bumpT || 0).toFixed(2),
    frenzy: { active: !!G.frenzy, remain: +(G.fzRemain || 0).toFixed(1), nextIn: 0, gauge: Math.round(G.fzGauge || 0), cd: +(G.fzCd || 0).toFixed(2), t: +(G.frenzyT || 0).toFixed(2), count: G.frenzyN || 0, dur: AQ_FRENZY_DUR, goldSchool: G.foods.filter(f => f.fzGold && !f.dead).length },
    shell: { alive: G.foods.filter(f => f.sp === 'shell' && !f.dead).length, spawned: G.shellN || 0, eaten: G.shellEaten || 0, nextIn: Math.max(0, +(G.shellT || 0).toFixed(1)) },
    /* v168(44391·44393): 보물 상자 스폰 카운트다운 · 황금알 누적 · 먹이 폭주 비 */
    goldEggs: G.goldEggs || 0, goldEggN: G.goldEggN || 0,
    chestNextIn: Math.max(0, +(G.chestT == null ? 0 : G.chestT).toFixed(1)), chestN: G.chestN || 0,
    chestDrop: (G.chestDrop && !G.chestDrop.dead) ? { x: Math.round(G.chestDrop.x), y: Math.round(G.chestDrop.y), fall: !!G.chestDrop.fall, landed: !!G.chestDrop.landed, landY: Math.round(G.chestDrop.landY || 0) } : null,
    feedRain: G.feedRain ? { active: !!G.feedRain.active, t: +(G.feedRain.t || 0).toFixed(2), dur: G.feedRain.dur, spawned: G.feedRain.spawned || 0, eaten: G.feedRain.eaten || 0, cap: G.feedRain.cap } : null,
    rainPellets: G.foods.filter(f => f.sp === 'rain' && !f.dead).length,
    /* v103(#55892): 바다 특수 아이템 3종 · 콤보 체인 보상 · 천적 돌진/회피 상태 */
    specials: G.foods.filter(f => !f.dead && (f.sp === 'magnet' || f.sp === 'shield' || f.sp === 'star')).map(f => ({ kind: f.sp, name: (f.def && f.def.name) || f.sp, x: Math.round(f.x), y: Math.round(f.y), r: f.r })),
    specSpawned: G.specN || 0, specNextIn: Math.max(0, +(G.specT || 0).toFixed(1)),
    buffs: { magnetT: +(G.magnetT || 0).toFixed(2), starT: +(G.starT || 0).toFixed(2), shieldN: G.shieldN || 0, comboBoostT: +(G.comboBoostT || 0).toFixed(2) },
    comboRewards: G.comboRewards || 0,
    dodge: { count: G.dodgeN || 0, xp: G.dodgeXp || 0 },
    dash: { count: G.dashN || 0, active: G.rivals.filter(r => r.alive && r.dashPhase).map(r => ({ name: r.name, phase: r.dashPhase, t: +(r.dashT || 0).toFixed(2) })) },
    toasts: (G.toasts || []).map(q => ({ text: q.text, col: q.col, t: +q.t.toFixed(2), dur: q.dur })),
    pops: (G.pops || []).map(q => ({ text: q.text, c: q.c, t: +q.t.toFixed(2), dur: q.dur, merge: q.merge || null, y: (q.y != null ? +q.y.toFixed(1) : null), kill: !!q.kill })),
    fx: { trails: (G.trails || []).length, parts: G.parts.length, bubbles: G.bubbles.length, eatB: (G.eatB || []).length, eatS: (G.eatS || []).length, fzCd: +(G.fzCd || 0).toFixed(2), autoZoom: +(G.autoZoom || 1).toFixed(3), effTarget: +(aqSizeFor(G.lv) * ((G.stats && G.stats.growth) || 1)).toFixed(1) },
    banner: G.banner ? G.banner.text : null, bannerSub: G.banner ? (G.banner.sub || null) : null, bannerT: G.banner ? +G.banner.t.toFixed(2) : null, goalLv: G.cfg.goalLv, meName: G.meName,
    layout: { w: AQW, h: AQH, vw: window.innerWidth || 0, vh: window.innerHeight || 0 },
    room: (function(){ const s = V106.aquaRoom.status(); return { status: s.status, code: s.code, idx: s.idx, topic: s.topic, n: s.n, count: s.count, max: 8, on: !!s.on, available: !!s.available, peers: V106.aquaRoom.list().map(p => ({ id: p.id, name: p.name, lv: p.lv, cm: aqFriendCm(p), size: +(+p.size).toFixed(1), art: p.art, rel: p.rel })) }; })(),
    imgs: AQ_ART_NAMES.map(n => { const im = AQ_IMG[n]; return { n: n, ok: !!(im && im.complete && im.naturalWidth > 0) }; }),
    imgsOk: AQ_ART_NAMES.filter(n => { const im = AQ_IMG[n]; return !!(im && im.complete && im.naturalWidth > 0); }).length,
    bgOk: !!(AQ_BG && AQ_BG.complete && AQ_BG.naturalWidth > 0),
    drawing: G.draws, frames: G.frames, boostCircle: aqBoostCircle(), canvas: { w: AQW, h: AQH },
    labels: (G._labels || []).map(q => Object.assign({}, q)),
    dbg: { cv: G.cv ? (G.cv.className || 'cv') : 'no-cv', noDraw: !!G._noDraw, a3dOk: !!(G.a3d && G.a3d.ok), a3dErr: G._a3dErr || null, rootInDom: !!(G.root && G.root.isConnected) },
    drag: { dragging: !!G.dragging, steerX: +G.steerX.toFixed(2), steerY: +G.steerY.toFixed(2), ox: Math.round(G.dragOX), oy: Math.round(G.dragOY) },
    hit: { factor: +AQ_HIT_K.toFixed(3), playerR: +aqHitRadius(G._pEff || aqPlayerEff(G)).toFixed(1) },
    curtain: { off: !!G._curtainOff, el: !!document.getElementById('aquaCurtain') },
    aqua3d: (V106.aqua3D && V106.aqua3D.status ? V106.aqua3D.status() : null)
  };
};
/* v59: 초슬림 DOM HUD(v59) 연동 API — 부스트 버튼 · 성장 강화 구매 */
V106.aquaSlim = {
  /* v179: #v59Boost 는 aqBindDomBoost 가 pointerdown/up 홀드로 직접 처리 — click 폴백은 짧은 홀드(0.2초)로만 반응 */
  boost(){ const G = AQ.G; if (!G) return false; if (_AQ_BOOST_BTN && _AQ_BOOST_BTN._aqHold) return false; try { aqBindDomBoost(); } catch (e) {} return aqBoost(G); },
  buyStat(k){ return aqBuyStat(AQ.G, k); },
  statCost(lv){ return aqStatCost(lv); },
  boostInfo(){ const G = AQ.G; if (!G) return null; const v = aqBoostView(G); return { t: +v.t.toFixed(2), cd: +Math.max(0, G.boostCd || 0).toFixed(2), tMax: +v.tMax.toFixed(2), cdMax: AQ_BOOST_RECHARGE }; } /* v95(#55264): 에너지 풀 실시간 소모·자동 충전 게이지 · v97: 짧은 탭 1.15s 버스트 중엔 t/tMax = 남은 버스트/버스트 길이 */
};
/* v168(44391·44393): 오션 먹방! 로블록스 원작 감성 — 검증·HUD 모듈 공용 API (먹이 폭주 비 · 보물상자 낙하 · 황금알 부화 · 무한 크기 포맷 · 시각 상한) */
V106.aquaV168 = {
  state(){ const G = AQ.G; if (!G) return null; const s = W.aquaState(); return { goldEggs: s.goldEggs, goldEggN: s.goldEggN, chestNextIn: s.chestNextIn, chestN: s.chestN, chestDrop: s.chestDrop, feedRain: s.feedRain, rainPellets: s.rainPellets, chestT: s.chestNextIn, visCap: { capW: AQ_VIS_CAP_W, kneeW: AQ_VIS_KNEE_W }, label: { fs: +aqLabelFontSize(G.zoomEff, true).toFixed(2), zoomEff: +(G.zoomEff || 1).toFixed(3) }, cm: s.cm, cmTxt: s.cmTxt, fresnel: s.rainPellets }; },
  hatch(){ return aqHatchFromBank(AQ.G); },
  toast(t){ const G = AQ.G; if (!G || !t) return false; aqToast(G, String(t), '#7FF3FF', 1.6); return true; },
  questToast(){ const G = AQ.G; if (!G) return false; const left = Math.max(0, (G.cfg.goalLv || 30) - (G.lv || 1)); aqToast(G, '퀘스트 · 목표 Lv.' + (G.cfg.goalLv || 30) + ' — 지금 Lv.' + (G.lv || 1) + (left > 0 ? ' (남은 ' + left + ')' : ' · 달성!'), '#7FF3FF', 1.7); return true; },
  startFeedRain(){ return aqStartFeedRain(AQ.G) ? { ok: true } : { ok: false }; },
  dropChest(){ const G = AQ.G; const cf = aqDropChest(G, true); return cf ? { x: Math.round(cf.x), y: Math.round(cf.y), landY: Math.round(cf.landY), fall: !!cf.fall } : null; },
  spawnRain(dx, dy){ const G = AQ.G; if (!G) return null; const f = aqSpawnRainPellet(G, G.p.x + (dx == null ? 0 : dx), G.p.y + (dy == null ? 0 : dy)); return f ? { x: Math.round(f.x), y: Math.round(f.y), col: f.rainCol, vy: Math.round(f.vy) } : null; },
  formatSize(cm){ return formatAqSize(cm); },
  visCap(len){ return aqVisCapLen(len); }, visMeshLenOfEff(eff){ return aqVisMeshLenOfEff(eff); },
  labelFontSize(z, p){ return aqLabelFontSize(z, p); }
};
V106.aquaEggOpen = aqEggOpen; V106.aquaEggClose = aqEggClose;
/* v135(#62656·#62727·#62763): 출전 물고기 선택 · 실시간 순위 토글 API */
V106.aquaRankToggle = aqRankToggle; V106.aquaRankSetOpen = aqRankSetOpen;
V106.aquaFishPick = { show: aqFishPickShow, choose: aqFishPickChoose, start: aqFishPickStart, close: aqFishPickClose, html: aqFishPickHtml, owned: aqPickOwned, state: function(){ return { open: !!AQ_PICK.open, stage: AQ_PICK.stage, sel: AQ_PICK.sel }; } };
/* v116: 검증용 순수 함수·주입 CSS 노출 */
V106.aquaCss = AQ_V116_CSS;
V106.aquaUi = {
  injectCss: aqInjectCss, bonusStatLine: aqBonusStatLine, equipBarHtml: aqEquipBarHtml, fishCardsHtml: aqFishCardsHtml,
  rankMiniHtml: aqRankMiniHtml, rankMiniRows: aqRankMiniRows, rankMiniCss: function(){ return AQ_V116_CSS; },
  /* v151(#66532·#66542): 뽑기대·합치기 검증용 노출 */
  v151Css: function(){ return AQ_V151_EGG_CSS; }, mergePaneHtml: aqMergePaneHtml, oddsLine: aqEggOddsLine, oddsSum: aqEggOddsSum
};

/* v114(#57745·#57748): 4등급 변종 + 45종 컬렉션 단일 기준 — v108(3D 메시 변색) · 테스트 공용 */
V106.aquaVariants = {
  total: AQ_COLLECTION_TOTAL, speciesTotal: AQ_SPECIES_TOTAL, order: AQ_VARIANT_ORDER.slice(), defs: AQ_VARIANTS, mult: AQ_VARIANT_MULT, species: AQ_FISH_SPECIES, glb: AQ_SPECIES_GLB, grades: AQ_SPECIES_GRADE,
  key: aqVarKey, parse: aqCollParse, norm: aqCollNorm, base: aqCollBase, variantOf: aqCollVar, label: aqCollLabel, bonus: aqCollBonusTotals, bonusShort: aqBonusShort, all: aqCollAll, speedScale: aqSpeedScale, bottomLog: AQ_BOTTOM_LOG,
  rollVariant: aqEggRollVariant, rollSpecies: aqEggRollSpecies, thumbHtml: aqSpThumbHtml, trTotal: function(){ return AQ_COLLECTION_TOTAL; }
};
/* v101(#55767): 3D 레이어(petland-v108-aqua3d.js)도 같은 정수 cm 판정을 쓰도록 단일 기준을 노출 — 붉은 오라·심장 소리까지 이름표·포식 판정과 100% 동일 */
V106.aquaRel = {
  cmOf: aqCmOf, cmOfPlayer: aqPlayerCm, cmOfRival: aqRivalCm, cmOfFood: aqFoodCm, foodEff: aqFoodEff, seaK: aqSeaK,
  rel: function(G, r, i){ return aqRelVis(G, r, i); },
  relOf: aqRelOf, /* v160: eff 두 개 → 소수점 1자리 cm 비교(초록/노랑/빨강 판정 단일 함수) */
  eatGrowCm: aqEatGrowCm, fmtCm: aqFmtCm, /* v160: 한입 성장 공칭값(cm) · cm 소수점 1자리 포맷 */
  rivalEatK: AQ_RIVAL_EAT_K, rivalEatGrowCm: aqRivalEatGrowCm, /* v162: 라이벌 한입 성장 완화 비율 · XP → 공칭 한입 cm */
  playerCm: function(G){ return aqPlayerCm(G); },
  /* v115: cm ↔ 3D 메시 크기·화면 체감 비율 단일 함수 + 은신처 목록 */
  cmK: AQ_CM_K, worldS: AQ_WORLD_S, meshLenK: AQ_MESH_LEN_K, autoZoomMin: AQ_AUTOZOOM_MIN, autoZoomEnd: AQ_EFF_ZOOM_END,
  /* v168(69640): 무한 성장 숫자 포맷 · 3D 시각 크기 상한(Visual Scale Cap) · 줌 연동 이름표 스케일 */
  formatAqSize: formatAqSize, visCapW: AQ_VIS_CAP_W, visKneeW: AQ_VIS_KNEE_W, meshCap: aqVisCapLen, meshCapOfEff: aqVisMeshLenOfEff, visMeshLenOfEff: aqVisMeshLenOfEff, labelFontSize: aqLabelFontSize, labelFontScale: aqLabelFontScale,
  meshLenOfEff: aqMeshLenOfEff, meshLenOfCm: aqMeshLenOfCm, cmOfMeshLen: aqCmOfMeshLen, autoZoomFor: aqAutoZoomFor, screenFracOfEff: aqScreenFracOfEff,
  screenFracOfCm: function(cm, az){ const eff = (+cm || 0) / AQ_CM_K; return aqScreenFracOfEff(eff, az); },
  covers: function(){ return AQ_COVERS.map(c => Object.assign({}, c)); },
  coverOverlaps: function(){ return aqCoverOverlaps(); },
  floorLook: AQ_FLOOR_LOOK, camBias: AQ_CAM_BIAS, bottomSafeCss: AQ_BOTTOM_SAFE_CSS, floorLineY: AQ_FLOOR_LINE_LOG,
  /* v127: 은신·시야·성장 팝 단일 검증 기준 */
  perceives: aqPerceives, hiddenOpacity: AQ_HIDDEN_OPACITY, growPopFactor: aqGrowPopFactor, growPop: aqGrowPop,
  viewMaxLog: AQ_VIEW_MAX_LOG, viewMaxW: AQ_VIEW_MAX_LOG * AQ_WORLD_S, tankTopLog: AQ_TANK_TOP_LOG, camLimits: aqCamLimits,
  foodSkins: AQ_FOOD_SKINS, pickFoodSkin: aqPickFoodSkin,
  coverAt: function(x, y, cm){ const c = aqCoverAt(x, y, cm); return c ? Object.assign({}, c) : null; }
};
V106.aquaDebug = {
  /* v183 병렬 1: 2D 오버레이 프레임 할당·measureText 캐시·save/restore 검증 훅 */
  v183: { labels: function(x, G, ac){ return aqDrawLabels(x, G, ac); }, chats: function(x, G, ac){ return aqDrawChats(x, G, ac); }, anchorCtx: function(G){ return aqLabelAnchorCtx(G); }, measure: aqMeasureCached, pool: function(){ return { cand: _AQ_LBL183.candPool.length, placed: _AQ_LBL183.placedPool.length, lbl: _AQ_LBL183.lblPool.length, font: _AQ_LBL183.font.n }; } },
  /* v179 병렬3: 홀드 가속(부스트) · 2D 오버레이 DPR 1:1 단위 검증용 */
  v185: { overlayDpr: aqOverlayDprV179, caps: function(){ return { mob: _aq2dIsMob(), dpr: aqOverlayDprV179() }; } },
  v179: { holdStart: aqBoostHoldStart, holdRelease: aqBoostHoldRelease, releaseAll: aqBoostReleaseAll, boostView: aqBoostView, boost: aqBoost, apex: function(){ return { overlayDpr: aqOverlayDpr, overlayDprV179: aqOverlayDprV179 }; } },
  state(){ return W.aquaState(); },
  /* v141(#43897): 이름표 배치 로직만 실행(모의 2D ctx) — 이름표 ↔ 머리 꼭대기 픽셀 오프셋 검증용 */
  labelLayout(){ const G = AQ.G; if (!G) return null; const mc = aqMockCtx(); try { aqDrawLabels(mc, G); } catch (e) { return { err: String(e && e.message || e) }; } return (G._labels || []).map(q => Object.assign({}, q)); },
  anchors(){ try { return (V106.aqua3D && V106.aqua3D.labelAnchors) ? V106.aqua3D.labelAnchors() : null; } catch (e) { return null; } },
  /* v135: 실시간 순위 토글 · 출전 물고기 선택 · 성장/속도 커브 검증 헬퍼 */
  rankToggle(){ return aqRankToggle(); }, rankOpen(open){ return aqRankSetOpen(AQ.G, open !== false); }, killFeedY(){ return aqKillFeedY(); },
  fishPickHtml(sel){ return aqFishPickHtml(sel); }, fishPickChoose(key){ return aqFishPickChoose(key); }, fishPickStart(){ return aqFishPickStart(); }, fishPickState(){ return V106.aquaFishPick.state(); },
  sizeStep(lv){ return aqSizeStep(lv); }, speedScale(lv){ return aqSpeedScale(lv); }, autoZoomFor(eff){ return aqAutoZoomFor(eff); }, suckRadius(eff, fz){ return aqSuckRadius(eff, !!fz); }, rivalTarget(i){ const G = AQ.G; const r = G && G.rivals[i]; return r ? aqRivalTargetSize(G, r, i) : null; }, rivalGrow(rsize, lv){ return aqRivalGrow(rsize, lv); },
  /* v135(#43842): 내 이름표 배치 순수 계산 — 캔버스 없이도 vr=pnr×0.92 밀착 검증 */
  labelGeom(){ const G = AQ.G; if (!G) return null; const psc = aqScreen(G, G.p.x, G.p.y); const pnr = aqPlayerEff(G) * G.scale; const zE = clamp(G.zoomEff != null ? G.zoomEff : 1, 0.12, 1); const fs = aqLabelFontSize(zE, true); const ph = Math.max(9.5, fs * 1.76); const ty0 = Math.max(66, psc[1] - pnr * 0.92 - ph / 2 - 6); return { pnr: +pnr.toFixed(2), fs: +fs.toFixed(2), ph: +ph.toFixed(2), ty0: +ty0.toFixed(2), screenY: +psc[1].toFixed(2), gap: +(psc[1] - ty0).toFixed(2), vrK: 0.92, nm: aqPlayerLabelText(G) }; },
  /* v127: 은신·성장 팝·시야·종 순환 단위 검증 헬퍼 */
  perceives(a, bh, b){ return aqPerceives(a, bh, b); },
  /* v134: AI 인간미 검증 헬퍼 — 성향·목표 선택·말풍선·봇 동기화 */
  human(){
    const G = AQ.G; const h = G ? aqHumanState(G) : null;
    return {
      traits: AQ_TRAITS.slice(), traitKo: Object.assign({}, AQ_TRAIT_KO), spec: JSON.parse(JSON.stringify(AQ_TRAIT_SPEC)),
      chatCommon: AQ_CHAT_COMMON.slice(), chatTrait: JSON.parse(JSON.stringify(AQ_CHAT_TRAIT)), nickPool: AQ_NICK_POOL.slice(),
      stats: h ? { hangs: h.hangs, steals: h.steals, evades: h.evades, chats: h.chats, chatLog: h.chatLog.slice() } : null,
      bots: G ? G.rivals.map(r => ({ name: r.name, trait: r.trait || null, traitKo: AQ_TRAIT_KO[r.trait] || null, hangT: +(r.hangT || 0).toFixed(2), evadeT: +(r.evadeT || 0).toFixed(2), stolenT: +(r.stolenT || 0).toFixed(2), chat: r.chat ? r.chat.text : null, hd: r.hdA != null ? +r.hdA.toFixed(3) : null })) : []
    };
  },
  setRivalTrait(i, trait){ const G = AQ.G; const r = G && G.rivals[i]; if (!r || AQ_TRAITS.indexOf(trait) < 0) return null; r.trait = trait; r.think = 0; return r.trait; },
  pickFor(i){ const G = AQ.G; const r = G && G.rivals[i]; if (!r) return null; const rel = aqRelVis(G, r, i); const dp = Math.hypot(G.p.x - r.x, G.p.y - r.y) || 1; const p = aqRivalPick(G, r, rel, i, dp); return p ? { kind: p.kind, x: Math.round(p.target.x), y: Math.round(p.target.y), name: p.target.name || p.target.type || null } : null; },
  setRivalField(i, k, v){ const G = AQ.G; const r = G && G.rivals[i]; if (!r) return null; r[k] = v; return r[k]; },
  rival(i){ const G = AQ.G; const r = G && G.rivals[i]; if (!r) return null; const rel = aqRelVis(G, r, i); return { name: r.name, trait: r.trait || null, x: +r.x.toFixed(1), y: +r.y.toFixed(1), vx: +(r.vx || 0).toFixed(1), vy: +(r.vy || 0).toFixed(1), speed: +Math.hypot(r.vx || 0, r.vy || 0).toFixed(1), hd: +(r.hdX || 0).toFixed(3), hdY: +(r.hdY || 0).toFixed(3), hdA: r.hdA != null ? +r.hdA.toFixed(3) : null, hangT: +(r.hangT || 0).toFixed(2), evadeT: +(r.evadeT || 0).toFixed(2), evadeCd: +(r.evadeCd || 0).toFixed(2), stolenT: +(r.stolenT || 0).toFixed(2), tKind: r.tKind || null, chat: r.chat ? { text: r.chat.text, t: +r.chat.t.toFixed(2), dur: r.chat.dur } : null, cm: rel.rCm, lv: r.lv, xp: r.xp, eatCm: +(r.eatCm || 0).toFixed(2), eatEff: +(r.eatEff || 0).toFixed(3), alive: !!r.alive, hidden: !!r.hidden, hideId: r.hideId || null }; },
  /* v162: 라이벌 한입 성장 단위 검증 — aqRivalGainXp 직접 호출(같은 XP 를 플레이어도 먹었을 때와 비교) */
  rivalGainXp(i, amount){ const G = AQ.G; const r = G && G.rivals[i]; if (!r) return null; const up = aqRivalXpAdd(r, amount); return { lv: r.lv, xp: r.xp, eatCm: +(r.eatCm || 0).toFixed(3), eatEff: +(r.eatEff || 0).toFixed(3), up: up, target: +aqRivalTargetSize(G, r, i).toFixed(3) }; },
  syncBots(immediate){ return AQ.G ? aqSyncBots(AQ.G, immediate) : 0; },
  desiredBots(){ return AQ.G ? aqDesiredBots(AQ.G) : 0; }, countBots(){ return AQ.G ? aqCountBots(AQ.G) : 0; },
  hiddenOpacity(){ return AQ_HIDDEN_OPACITY; },
  growPopFactor(amp, t){ return aqGrowPopFactor(amp, t); },
  growPopNow(amp, why){ return aqGrowPop(AQ.G, amp, why); },
  /* v168: 무한 크기 포맷 · 시각 상한 · 이름표 줌 스케일 검증 헬퍼 */
  formatSize(cm){ return formatAqSize(cm); }, visCap(len){ return aqVisCapLen(len); }, visMeshLenOfEff(eff){ return aqVisMeshLenOfEff(eff); }, labelFs(z, p){ return aqLabelFontSize(z, !!p); }, labelGeomAt(z){ const G = AQ.G; const fs = aqLabelFontSize(z == null ? (G && G.zoomEff) || 1 : z, true); const k = fs / AQ_LABEL_FS_PLAYER; return { fs: +fs.toFixed(2), k: +k.toFixed(3), ph: +Math.max(9.5, fs * 1.76).toFixed(2) }; },
  goldEggs(n){ const G = AQ.G; if (!G) return null; if (n != null) aqAddGoldEgg(G, +n || 0); return G.goldEggs || 0; },
  foodSkins(){ try { return JSON.parse(JSON.stringify(AQ_FOOD_SKINS)); } catch (e) { return null; } },
  pickSkin(type, seedG){ return aqPickFoodSkin(type, seedG || { lv: 1 }); },
  viewMath(vh, cy){ const lim = aqCamLimits(vh); const y = clamp(cy, lim.min, lim.max); const sc = AQH / vh; const fsy = ((AQ_FLOOR_LINE_LOG - y) * sc) + AQH / 2; return { min: lim.min, max: lim.max, cy: y, floorScreenY: fsy, floorBand: clamp((AQH - fsy) / AQH, 0, 1), viewMaxLog: AQ_VIEW_MAX_LOG }; },
  skinStats(){ const G = AQ.G; if (!G) return null; return { seen: Object.keys(G._skSeen || {}), bags: Object.keys(G._skBag || {}).map(k => ({ type: k, left: (G._skBag[k] || []).length })) }; },
  /* v116: UI·레이아웃 단위 검증 헬퍼 */
  fishCardsHtml(){ return AQ.G ? aqFishCardsHtml(AQ.G) : null; },
  equipBarHtml(){ return AQ.G ? aqEquipBarHtml(AQ.G) : null; },
  rankMiniHtml(){ return AQ.G ? aqRankMiniHtml(AQ.G) : null; },
  labelBlocked(lx, rx, ty, by){ return aqLabelBlocked(AQ.G, lx, rx, ty, by); },
  fitView(){ try { const cv = AQ.G && AQ.G.cv; aqFit(cv); return cv && cv.style ? (cv.style.getPropertyValue ? cv.style.getPropertyValue('height') : cv.style.height) : null; } catch (e) { return null; } },
  viewportH(){ return aqViewportH(); },
  ownSkin(key){ try { const k = aqCollNorm(key); if (!k) return null; const G = AQ.G; if (G.aquaSkins.indexOf(k) < 0) G.aquaSkins.push(k); aqEggRender(); return G.aquaSkins.length; } catch (e) { return null; } },
  eggHtml(){ try { const md = document.getElementById('aquaEggModal'); return md ? md.innerHTML : null; } catch (e) { return null; } },
  spawn(type, dx, dy){ const G = AQ.G; if (!G) return null; const f = aqSpawnFood(G, type || 'shrimp', G.p.x + (dx || 40), G.p.y + (dy || 0)); return f ? { type: f.type, x: f.x, y: f.y } : null; },
  spawnGold(dx, dy){ return this.spawn('gold', dx == null ? 50 : dx, dy == null ? 0 : dy); },
  setT(sec){ const G = AQ.G; if (!G) return null; G.t = sec; return G.t; },
  grantXp(n){ const G = AQ.G; if (!G) return null; G.xp += (n || 0); G.score += (n || 0); aqLevelCheck(G); return W.aquaState(); },
  setZoom(m){ const G = AQ.G; if (!G) return null; G.zoomMul = G.zoomTarget = clamp(m == null ? 1 : +m || 1, AQ_ZOOM_MIN, AQ_ZOOM_MAX); return G.zoomMul; }, /* v111: 수동 배율 0.08~2.0 (자동 줌이 덮어쓰지 않음) */
  boost(){ return aqBoost(AQ.G); },
  /* v89: FRENZY/보물조개 QA — 게이지 충전 · 즉시 광란 · 조개 소환 */
  addFz(n){ const G = AQ.G; if (!G) return null; aqChargeFrenzy(G, n == null ? 100 : n); return { gauge: Math.round(G.fzGauge || 0), frenzy: !!G.frenzy, t: +(G.frenzyT || 0).toFixed(2), count: G.frenzyN || 0 }; },
  startFrenzy(){ const G = AQ.G; if (!G) return null; if (!(G.frenzyT > 0)) aqStartFrenzy(G); return { frenzy: !!G.frenzy, t: +(G.frenzyT || 0).toFixed(2), goldSchool: G.foods.filter(f => f.fzGold && !f.dead).length }; },
  spawnShell(dx, dy){ const G = AQ.G; if (!G) return null; const f = aqSpawnSpecial(G, 'shell'); if (f) { f.x = clamp(G.p.x + (dx == null ? 0 : dx), 60, AWW - 60); f.y = clamp(dy == null ? (AWH - 90) : G.p.y + dy, 60, AWH - 40); f.vx = 0; f.vy = 0; } return f ? { x: Math.round(f.x), y: Math.round(f.y) } : null; },
  moveRival(i, x, y){ const G = AQ.G; if (!G || !G.rivals[i]) return null; const r = G.rivals[i]; r.x = x; r.y = y; r.vx = 0; r.vy = 0; r.think = 99; r.tx = x; r.ty = y; r.chase = 0; return { x: r.x, y: r.y, name: r.name }; },
  movePlayer(x, y){ const G = AQ.G; if (!G) return null; G.p.x = x; G.p.y = y; G.camX = x; G.camY = y; return { x: G.p.x, y: G.p.y }; },
  eatAll(){ const G = AQ.G; if (!G) return 0; let n = 0; G.foods.forEach(f => { if (!f.dead && aqCmOf(aqFoodEff(f)) < G.cm) { aqPlayerEat(G, f); n++; } }); return n; },
  addCoins(n){ const G = AQ.G; if (!G) return null; G.coins = (G.coins || 0) + (n || 0); return G.coins; },
  buyStat(k){ return aqBuyStat(AQ.G, k); },
  grantStat(k){ const G = AQ.G; if (!G) return null; return aqGrantStat(G, k); },
  clickChip(k){ const G = AQ.G; if (!G) return null; const r = (G.chipRects || []).find(q => q.key === k); return r ? { hit: aqHitChip(G, r.x + r.w / 2, r.y + r.h / 2), coins: G.coins, statLv: Object.assign({}, G.statLv) } : null; },
  spawnIntruder(){ const G = AQ.G; if (!G) return null; aqSpawnIntruder(G); return G.lastIntruder; },
  spawnSpecial(kind){ const G = AQ.G; if (!G) return null; const f = aqSpawnSpecial(G, kind || 'chest'); return f ? { type: f.type, x: Math.round(f.x), y: Math.round(f.y) } : null; },
  /* v103(#55892): 특수 아이템 3종 결정적 QA — 지정 아이템을 플레이어 앞에 소환해 먹이거나, 즉시 획득 효과 발동 */
  giveItem(kind){ const G = AQ.G; if (!G) return null; const f = aqSpawnSpecial(G, kind); if (!f) return null; f.x = G.p.x; f.y = G.p.y; f.vx = 0; f.vy = 0; aqPlayerEat(G, f); return { kind: kind, buffs: { magnetT: +(G.magnetT || 0).toFixed(2), starT: +(G.starT || 0).toFixed(2), shieldN: G.shieldN || 0 } }; },
  forceDash(i){ const G = AQ.G; if (!G || !G.rivals[i]) return null; const r = G.rivals[i]; if (!r.alive) return null; const dx = G.p.x - r.x, dy = G.p.y - r.y, d = Math.hypot(dx, dy) || 1; r.dashPhase = 'warn'; r.dashT = AQ_DASH_WARN; r.dashX = dx / d; r.dashY = dy / d; r.dashVx = 0; r.dashVy = 0; r.dashHit = false; G.dashN = (G.dashN || 0) + 1; return { name: r.name, phase: r.dashPhase, t: AQ_DASH_WARN }; },
  setCombo(n){ const G = AQ.G; if (!G) return null; G.combo = Math.max(0, n | 0); G.comboT = AQ_COMBO_T; const hit = aqComboCheck(G, G.p.x, G.p.y); return { combo: G.combo, hit: hit, coins: G.coins, comboBoostT: +(G.comboBoostT || 0).toFixed(2), rewards: G.comboRewards || 0 }; },
  spawnRainbow(dx, dy){ const G = AQ.G; if (!G) return null; const f = aqSpawnFood(G, 'gold', G.p.x + (dx == null ? 60 : dx), G.p.y + (dy || 0)); if (f) { f.rainbow = true; f.xp = 240; f.vx = 0; f.vy = 0; } return f ? { x: Math.round(f.x), y: Math.round(f.y), rainbow: !!f.rainbow } : null; },
  /* v46(#47234): 알을 플레이어 바로 앞에 소환 / 부화 이벤트 즉시 발동 (결정적 QA) */
  spawnEggNear(dx, dy){ const G = AQ.G; if (!G) return null; const f = aqSpawnSpecial(G, 'egg'); if (f) { f.x = G.p.x + (dx == null ? 46 : dx); f.y = G.p.y + (dy || 0); f.vx = 0; f.vy = 0; } return f ? { x: Math.round(f.x), y: Math.round(f.y) } : null; },
  hatchNow(){ const G = AQ.G; if (!G) return null; aqHatchEgg(G, AQW / 2, AQH / 2, 34); return G.eggHatch ? { kind: G.eggHatch.kind, key: G.eggHatch.key, fishId: G.eggHatch.fishId || null, variant: G.eggHatch.variant || null, ko: G.eggHatch.ko } : null; },
  setEggBuf(k, sec){ const G = AQ.G; if (!G || !G.eggBuf || G.eggBuf[k] == null) return null; G.eggBuf[k] = +sec || 0; return Object.assign({}, G.eggBuf); },
  eggAmt(a){ AQ_EGG.amt = (a === '5' || a === 'max') ? a : '1'; return AQ_EGG.amt; },
  eggOpen(tab){ return aqEggOpen(tab || 'hatch'); },
  eggSkip(){ aqEggReveal(); return { revealed: !!AQ_EGG._revealed }; },
  eggOk(){ aqEggPlayClose(); return { closed: !!(document.getElementById('aegPlay') || {}).hidden }; },
  setCoins(n){ const G = AQ.G; if (!G) return null; G.coins = Math.max(0, n | 0); aqEggRender(); return G.coins; },
  species(){ const G = AQ.G; if (!G) return null; const _k = aqPlayerCollKey(G); const _p = _k ? aqCollParse(_k) : null; return { equipped: _k || null, equippedSpecies: _p ? _p.fishId : null, equippedVariant: _p ? _p.variant : null, variantInfo: G.variantInfo ? Object.assign({}, G.variantInfo) : null, owned: (G.aquaSkins || []).slice(), ownedCount: aqSpeciesOwned(G), total: AQ_COLLECTION_TOTAL, speciesTotal: AQ_SPECIES_TOTAL, stats: Object.assign({}, G.stats), variants: AQ_VARIANT_ORDER.map(v => ({ id: v, ko: AQ_VARIANTS[v].ko, speedPct: AQ_VARIANTS[v].speedPct, xpPct: AQ_VARIANTS[v].xpPct, mult: Object.assign({}, AQ_VARIANT_MULT[v]) })), list: AQ_SPECIES_ORDER.map(k => ({ key: k, ko: AQ_FISH_SPECIES[k].ko, grade: AQ_FISH_SPECIES[k].grade, gradeKo: (AQ_SPECIES_GRADE[AQ_FISH_SPECIES[k].grade] || {}).ko, bonus: AQ_FISH_SPECIES[k].bonus, img: AQ_FISH_SPECIES[k].img, fb: !!AQ_FISH_SPECIES[k].fb, fx: AQ_FISH_SPECIES[k].fx || '', glb: AQ_SPECIES_GLB[k] || null })) }; },
  collection(){ const G = AQ.G; if (!G) return null; const own = aqCollAll().filter(k => (G.aquaSkins || []).indexOf(k) >= 0); return { total: AQ_COLLECTION_TOTAL, speciesTotal: AQ_SPECIES_TOTAL, owned: own, ownedCount: own.length, equipped: G.aquaSkin || null }; },
  speedInfo(lv){ const s = aqSpeedScale(lv == null ? (AQ.G ? AQ.G.lv : 1) : lv); return { lv: lv == null ? (AQ.G ? AQ.G.lv : 1) : lv, scale: +s.toFixed(3), bottomLog: AQ_BOTTOM_LOG }; },
  /* v115: 레벨 곡선·은신 라벨 검증용 */
  sizeFor(lv){ return aqSizeFor(lv); }, need(lv){ return aqNeed(lv); }, rivalNeed(lv){ return aqRivalNeed(lv); },
  playerLabel(){ const G = AQ.G; return G ? aqPlayerLabelText(G) : null; },
  rollVariant(tier){ return aqEggRollVariant(tier || 'normal'); }, rollSpecies(tier){ return aqEggRollSpecies(tier || 'normal'); },
  eggPick(tier){ if (AQ_EGG_TIERS[tier]) AQ_EGG.tier = tier; return AQ_EGG.tier; },
  eggHatch(tier){ if (AQ_EGG_TIERS[tier]) AQ_EGG.tier = tier; return aqEggDoHatch(); },
  /* v151(#66532·#66542): 뽑기대 확률표·3단계 연출·중복 수량·3→1 상위 등급 합성 검증 헬퍼 */
  eggOdds(tier){ return aqEggOddsLine(tier || AQ_EGG.tier); },
  eggStage(){ try { const el = document.getElementById('aegPlay'); return { mode: AQ_EGG._mode || null, stage: (el && el.dataset) ? (el.dataset.stage || null) : null, revealed: !!AQ_EGG._revealed, burst: !!AQ_EGG._burst, fishShown: !!AQ_EGG._fishShown, fanfare: !!AQ_EGG._fanfare, fishHtml: (function(){ const f = document.getElementById('aegPlayFish'); return f ? (f.innerHTML || '') : ''; })() }; } catch (e) { return null; } },
  /* v162(#68813): 번쩍 피크 물고기 등장 단계를 직접 진행(타이머 하네스 없이도 검증) */
  eggFishShow(){ const r = aqEggFishShow(); return { ok: !!r, st: this.eggStage() }; },
  eggBurst(){ aqEggBurst(); return this.eggStage(); },
  counts(){ try { return Object.assign({}, aqCounts()); } catch (e) { return {}; } },
  countOf(k){ return aqCountOf(k); },
  mergePaneHtml(){ return aqMergePaneHtml(); },
  mergePick(k){ return aqMergePick(k); },
  mergeAuto(){ return aqMergeAuto(); },
  mergeClear(){ AQ_EGG.mergeSel = []; return AQ_EGG.mergeSel.slice(); },
  mergeDo(){ return aqEggMergeDo(); },
  mergeRefund(){ return aqEggMergeRefund(); },
  mergeState(){ return aqMergeState(); },
  eggEquip(sk){ return aqEggEquip(sk); },
  eggStats(){ const G = AQ.G; if (!G) return null; const eb = aqEggBufInit(G); return { pct: Object.assign({}, eb.pct), tierN: Object.assign({}, eb.tierN), stats: Object.assign({}, G.stats), base: aqBaseStats(G) }; },
  /* v73(#53201): 표시명 ↔ 3D GLB 1:1 검증 — 먹이종 이름/모델, 라이벌 이름/아트/모델, 레벨별 플레이어 이름/모델 */
  names(){ const a3 = V106.aqua3D; const mf = (a3 && a3.modelFor) ? a3.modelFor : function(){ return null; }; const foods = {}; Object.keys(AQ_FOOD).forEach(k => { foods[k] = { name: AQ_FOOD[k].name, model: mf(k, 0) }; }); foods.gold = { name: AQ_GOLD.name, model: mf('gold', 0) }; /* v75(#53490): 라이벌·난입 표시명은 스폰 때 랜덤 영문 닉네임 — 종 아트/모델 1:1 검증은 art/model, 닉네임 풀은 nickPool */ return { foods: foods, rivals: AQ_RIVAL_DEF.map(x => ({ name: null, art: x.art, spd: x.spd, model: mf(x.art, 0) })), intruders: AQ_INTRUDERS.map(x => ({ name: null, art: x.art, spd: x.spd, model: mf(x.art, 0) })), nickPool: AQ_NICK_POOL.slice(), tiers: AQ_TIER_NAME.map((nm, i) => ({ lv: i + 1, name: nm, art: AQ_TIER_ART[i], model: mf(AQ_TIER_ART[i], 0) })), fishMap: a3 && a3.fishMap ? a3.fishMap() : null }; },
  setRival(i, x, y, size){ const G = AQ.G; const r = G && G.rivals[i]; if (!r) return null; r.x = x; r.y = y; if (size) { r.size = size; r.base = size; r._szSet = true; } r.vx = 0; r.vy = 0; r.think = 0; return { name: r.name, size: +r.size.toFixed(1), x: r.x, y: r.y }; },
  /* v115: 포식·은신·크기 검증용 세계 스냅샷 + 봇 시뮬레이션 훅 */
  world(){ const G = AQ.G; if (!G) return null; const pEff = G._pEff || aqPlayerEff(G);
    return { t: G.t, lv: G.lv, xp: G.xp, size: G.size, cm: G.cm, eff: pEff, hidden: !!G.hidden, hideId: G.hideId || null,
      player: { x: G.p.x, y: G.p.y, vx: G.p.vx, vy: G.p.vy },
      foods: G.foods.filter(f => !f.dead).map((f, i) => ({ i: i, type: f.type, sk: f.sk || null, sapphire: !!f.sapphire, x: f.x, y: f.y, cm: aqCmOf(aqFoodEff(f)), eff: aqFoodEff(f), xp: f.xp, gold: !!f.gold, rainbow: !!f.rainbow, sp: f.sp || null, edge: !!f.edge })),
      rivals: G.rivals.filter(r => r.alive).map((r, i) => { const rel = aqRelVis(G, r, G.rivals.indexOf(r)); return { art: r.art, x: r.x, y: r.y, vx: r.vx, vy: r.vy, lv: r.lv, xp: r.xp, size: r.size, base: r.base, cm: rel.rCm, eff: rel.rEff, hidden: !!r.hidden, hideId: r.hideId || null, intruder: !!r.intruder, chase: r.chase || 0, tKind: r.tKind || null, dash: r.dashPhase || null, name: r.name }; }),
      covers: AQ_COVERS.map(c => Object.assign({}, c)),
      top: (function(){ const rk = aqRanking(G); return rk.list.slice(0, 6).map(e => ({ name: e.name, cm: e.cm, isPlayer: !!e.isPlayer })); })() };
  },
  wipeFoods(){ const G = AQ.G; if (!G) return 0; let n = 0; for (let i = G.foods.length - 1; i >= 0; i--) { if (!G.foods[i].dead) { n++; G.foods[i].dead = true; } } G.foods.length = 0; return n; },
  /* v142: 봇 구역 야생 먹이 검증 — 개수/상수/직접 소환 1회 결과(봇 거리 · 시야 밖 · 플레이어 거리 · 먹을 수 있는 종인가) */
  wildInfo(){ const G = AQ.G; if (!G) return null; let wild = 0, ring = 0; for (let i = 0; i < G.foods.length; i++) { const f = G.foods[i]; if (f.dead || f.sp) continue; if (f.wild) wild++; else ring++; } return { wild: wild, ring: ring, cap: AQ_WILD_CAP, near: AQ_WILD_NEAR, min: AQ_WILD_MIN, dmin: AQ_WILD_DMIN, dmax: AQ_WILD_DMAX, life: AQ_WILD_LIFE, tick: AQ_WILD_TICK, viewW: Math.round(G.viewW || 0), viewH: Math.round(G.viewH || 0) }; },
  spawnWildNear(i){ const G = AQ.G; const r = G && G.rivals[i]; if (!r) return null; const rel = aqRelVis(G, r, i); const f = aqSpawnWildFoodNear(G, r, rel.rCm); if (!f) return null; return { x: +f.x.toFixed(1), y: +f.y.toFixed(1), type: f.type, xp: f.xp, wild: !!f.wild, small: !!f.small, sch: f.sch == null ? null : f.sch, cm: aqCmOf(aqFoodEff(f)), botCm: rel.rCm, distBot: Math.round(Math.hypot(f.x - r.x, f.y - r.y)), offView: !(Math.abs(f.x - G.camX) < (G.viewW || 700) * 0.5 && Math.abs(f.y - G.camY) < (G.viewH || 1500) * 0.5), distPlayer: Math.round(Math.hypot(f.x - G.p.x, f.y - G.p.y)) }; },
  setKeys(o){ D.app = D.app || {}; D.app.keys = Object.assign({}, o || {}); return D.app.keys; },
  /* v162(#68781): 화면 가장자리 스폰 검증 헬퍼 — aqSpawnSchoolFromEdge 를 그대로 호출해 결과 위치·진행 방향 반환 */
  spawnEdge(type){ const G = AQ.G; if (!G) return null; const f = aqSpawnSchoolFromEdge(G, type || 'shrimp'); if (!f) return null; return { type: f.type, x: Math.round(f.x), y: Math.round(f.y), dx: +(+f.dx).toFixed(3), dy: +(+f.dy).toFixed(3), side: f.edgeSide || null, edge: !!f.edge }; },
  edgeSpawnPos(type){ const G = AQ.G; if (!G) return null; const def = AQ_FOOD[type || 'shrimp']; const pos = aqEdgeSpawnPos(G, def ? def.r : 16); return { x: Math.round(pos.x), y: Math.round(pos.y), dx: +pos.dx.toFixed(3), dy: +pos.dy.toFixed(3), side: pos.side }; },
  spawnAt(type, x, y, xp){ const G = AQ.G; if (!G) return null; const f = aqSpawnFood(G, type || 'shrimp', x, y); if (!f) return null; if (xp != null) f.xp = xp; f.vx = 0; f.vy = 0; return { type: f.type, x: f.x, y: f.y, xp: f.xp }; },
  setPlayerSize(size){ const G = AQ.G; if (!G) return null; G.size = size; G.eff = aqEffOf(size, aqPlayerVisK(G) || 1); return G.size; },
  setDisplayEff(e){ const G = AQ.G; if (!G) return null; if (+e > 0) G.cmEff = +e; return G.cmEff; }, /* v160: AquaTraits 가 매 rAF 게시하는 표시 eff(기본×치어배율 + 한입 성장) */
  eatEff(){ const G = AQ.G; return G ? +(G.eatEff || 0) : 0; }, /* v160: 한입 즉시 성장 누적(eff) — AquaTraits enforceSize 가 매 rAF 읽는다 */
  eatGrow(cm){ const G = AQ.G; if (!G) return null; const add = aqAddEatGrow(G, cm); return { cm: G.cm, eatCm: +(G.eatCm || 0).toFixed(1), eatEff: +(G.eatEff || 0).toFixed(3), eff: +(G.eff || 0).toFixed(2), added: add }; },
  forceTime(sec){ const G = AQ.G; if (!G) return null; G.t = sec; return G.t; },
  /* v44: 결정적 시뮬레이션 스텝(렌더 없이 aqStep n회) — 실기기 프레임과 무관하게 규칙 검증용 */
  step(n, dt, ix, iy){ const G = AQ.G; if (!G) return null; const d = dt || 1/60; const prev = G._noDraw; G._noDraw = true; try { for (let i = 0; i < (n || 1); i++) { if (G.over) break; G.t += d; aqStep(d); } } finally { G._noDraw = prev; } const rk = aqRanking(G); return { t: +G.t.toFixed(2), over: G.over, lv: G.lv, size: +G.size.toFixed(1), foods: G.foods.filter(f => !f.dead).length, rivals: G.rivals.length, rivalsAlive: G.rivals.filter(r => r.alive).length, rank: rk.rank }; }
};
try { Object.assign(V96.api, { aquaState(){ return W.aquaState ? W.aquaState() : null; } }); } catch (e) {}
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

/* v55(#50210·43309): 아쿠아 결과 카드 전용 마감 — 클리어!/아쉬워요!/기록 정산 구분 + 오락실로·광장으로 버튼 정리 */
try {
  const AUI = UI && UI.arcade;
  if (AUI && AUI.showResult) {
    const _showResult = AUI.showResult;
    AUI.showResult = function(res, gameId){
      const r = _showResult.apply(this, arguments);
      try {
        const gid = (res && res.gameId) || gameId;
        if (gid !== 'aqua' || !res) return r;
        /* v82: 결과 모달이 뜨는 순간 아쿠아 태그 FX(Lv.N 버스트) 정리 + 본문 클래스로 FX 레이어를 모달 아래로 내린다 */
        try { if (D.FX && D.FX.clearTag) D.FX.clearTag('aqua'); document.body.classList.add('fx-under-modal'); } catch (e) {}
        const el = document.getElementById('arcadeResult'); const card = el && el.querySelector('.res-card');
        if (!card) return r;
        const meta = (AQ._lastEnd && (AQ._lastEnd.outcome === 'settle' || AQ._lastEnd.outcome === 'clear' || AQ._lastEnd.outcome === 'eaten')) ? AQ._lastEnd : { outcome: (res.outcome === 'settle' || res.outcome === 'clear' || res.outcome === 'eaten') ? res.outcome : (res.win ? 'clear' : 'eaten'), lv: 0, cm: 0, rank: 0, total: 0, survival: 0, goalLv: 0, eatenBy: '', goalMet: !!res.win };
        const oc = meta.outcome;
        /* v81: 엠블럼도 결과와 1:1 — 클리어=3D 트로피 · 기록 정산=3D 기록판 · 삼켜짐=3D 깃털 */
        { const _em = el.querySelector('.res-emblem-img'); if (_em) _em.src = 'assets/artpack/' + (oc === 'clear' ? 'milestones/grand_trophy' : oc === 'settle' ? 'milestones/quest_board' : 'boosters-a/revival_feather') + '.webp?v=184'; }
        card.classList.add('aqua');
        card.classList.toggle('win', oc === 'clear'); card.classList.toggle('lose', oc !== 'clear');
        card.classList.toggle('settle', oc === 'settle'); card.classList.toggle('eaten', oc === 'eaten');
        const title = el.querySelector('#arcadeOutcome');
        if (title) title.textContent = oc === 'clear' ? ((res.stars >= 3) ? '완벽 클리어!' : '클리어!') : oc === 'settle' ? '기록 정산' : '아쉬워요!';
        /* v81: 중도 정산(목표 미달)은 클리어와 완전히 다른 카드 — 스타·로드맵·다음 단계 없이 오락실로·광장으로가 가장 또렷하게 */
        if (oc === 'settle') card.classList.remove('win', 'v96-fever-card');
        /* 정산·패배 카드에선 다음 단계/로드맵 제거 — 오락실로·광장으로가 가장 또렷하게 */
        if (oc !== 'clear') el.querySelectorAll('[data-res-next],[data-v101-res-roadmap]').forEach(b => { try { b.remove(); } catch (e) {} });
        const starsEl = el.querySelector('.res-stars'); if (starsEl) starsEl.style.display = oc === 'settle' ? 'none' : '';
        const old = el.querySelector('.res-aqua-line'); if (old) old.remove();
        const line = document.createElement('div'); line.className = 'res-aqua-line ' + oc;
        const tmm = Math.floor(meta.survival / 60) + ':' + String(Math.floor(meta.survival % 60)).padStart(2, '0');
        line.innerHTML = oc === 'eaten'
          ? '<b>' + _aegEsc(meta.eatenBy || '포식자') + '에게 삼켜졌어요</b><span>Lv.' + meta.lv + ' · ' + formatAqSize(meta.cm) + ' · ' + meta.rank + '위 / ' + meta.total + '명 · ' + tmm + ' 생존</span>'
          : oc === 'settle'
            ? '<b>여기까지의 기록을 정산했어요</b><span>Lv.' + meta.lv + ' · ' + formatAqSize(meta.cm) + ' · ' + meta.rank + '위 / ' + meta.total + '명 · ' + tmm + ' 생존 · 목표 Lv.' + meta.goalLv + '</span>'
            : '<b>목표 Lv.' + meta.goalLv + ' 달성!</b><span>Lv.' + meta.lv + ' · ' + formatAqSize(meta.cm) + ' · ' + meta.rank + '위 / ' + meta.total + '명 · ' + tmm + ' 생존</span>';
        const anchor = el.querySelector('#arcadeOutcome') || card.firstChild;
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(line, anchor.nextSibling);
        /* v103(#56184 · 43635): 패배 카드에 모순된 '목표 달성' 배지 제거 → 중립 라벨 'N장' (3D 아쿠아 · 1장) + 주 버튼 '다시 도전' */
        const kk = el.querySelector('.res-kicker'); if (kk) { const _stg = +(res.stage || meta.stage || 1); const _bi = Math.max(0, Math.ceil(_stg / 5)); kk.innerHTML = '3D 아쿠아 · ' + _bi + '장' + (res.hotMult > 1 ? ' · <em>핫타임 ×2</em>' : ''); }
        { const _ag = el.querySelector('.res-btns [data-res-again]'); if (_ag) _ag.textContent = '다시 도전'; }
      } catch (e) {}
      return r;
    };
  }
} catch (e) {}

/* v82: 아쿠아 결과 모달이 닫히면 FX 레이어 z-index 원복 */
try {
  const AUI2 = UI && UI.arcade;
  if (AUI2 && AUI2.hideResult) {
    const _hideResult = AUI2.hideResult;
    AUI2.hideResult = function(){ try { document.body.classList.remove('fx-under-modal'); } catch (e) {} return _hideResult.apply(this, arguments); };
  }
} catch (e) {}

/* 종료/상태 훅 보강 */
try {
  const _quit = W.arcadeQuit;
  W.arcadeQuit = function(){
    try { W.stopV96_aqua && W.stopV96_aqua(); } catch (e) {}
    return _quit ? _quit.apply(this, arguments) : true;
  };
  const _state = W.arcadeState;
  W.arcadeState = function(){ const s = _state ? _state.apply(this, arguments) : {}; try { s.aqua = W.aquaState ? W.aquaState() : null; } catch (e) {} return s; };
  const _hud = W.arcadeHud; let _aqHudT183 = 0, _aqHudC183 = null;
  /* v183 병렬 1: 본게임 메인 루프가 매 프레임 부르는 W.arcadeHud() 가 아쿠아 상태 객체(144키·~20KB)를 매 프레임 새로 만들던 것 → 250ms 스로틀 공유 */
  W.arcadeHud = function(){ const h = _hud ? _hud.apply(this, arguments) : {}; try { if (W.arcade && W.arcade.active === 'aqua' && W.aquaState) { const _n = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); if (!_aqHudC183 || (_n - _aqHudT183) >= 250) { _aqHudT183 = _n; _aqHudC183 = W.aquaState(); } h.aqua = _aqHudC183; } } catch (e) {} return h; };
} catch (e) {}

})(window.CPL);
